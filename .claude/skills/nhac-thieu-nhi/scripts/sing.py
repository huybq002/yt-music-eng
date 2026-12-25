#!/usr/bin/env python3
"""Tạo bài hát có người hát bằng ACE-Step 1.5 (mã mở, chạy trên máy), chấm theo lời, tự lấy mốc giờ từng chữ.
python sing.py <song.json> [--takes 3] [--seed 1]    tạo bản hát, chọn bản đúng lời nhất
python sing.py <song.json> --instrumental            chỉ tạo nhạc nền không lời, cho giọng đọc theo nhịp ("music" trong song.json)
python sing.py <song.json> --file bai.mp3            chỉ lấy mốc giờ cho bài hát có sẵn (Gemini, Suno...)
Ghi <tên>.mp3 + <tên>.lrc cạnh song.json và điền "audio", "lrc" vào song.json. Mọi bản nằm trong build/<tên>/takes.
Cần: pip install torch torchaudio diffusers transformers accelerate soundfile faster-whisper; 16 GB RAM, 15 GB đĩa."""
import argparse, difflib, json, os, re, subprocess, sys, unicodedata

import numpy as np

from audio import SR, beat_times, read_audio
from common import build_dir, die, load
from prompt import lyric_text

os.environ.setdefault("HF_HUB_DISABLE_XET", "1")
MODEL = os.environ.get("ACE_MODEL", "ACE-Step/acestep-v15-xl-turbo-diffusers")   # giấy phép MIT; ACE_MODEL = thư mục đã tải sẵn
STYLE = ("cheerful children's nursery rhyme, preschool sing-along, warm bright young female lead vocal with clear diction, group of kids "
         "singing along on the chorus, ukulele, marimba, glockenspiel, hand claps, light drums, round bass, bouncy, playful, simple catchy melody, clean mix")


def words(s):
    s = unicodedata.normalize("NFC", s).lower().replace("-", " ").replace("’", "'")
    return re.findall(r"[^\W_]+(?:'[^\W_]+)?", s)


BACKING = ("cheerful instrumental children's nursery rhyme backing track, no vocals, ukulele, marimba, glockenspiel, hand claps, light drums, "
           "round bass, bouncy, playful, steady beat, simple and sparse so a child's voice can sit on top, clean mix")


def generate(song, lines, folder, takes, seed, instrumental=False):
    import soundfile as sf
    import torch
    from diffusers import AceStepPipeline
    beats = sum(l["beats"] for l in lines)
    dur = round(beats * 60 / song.get("bpm", 112)) + 2
    p = AceStepPipeline.from_pretrained(MODEL, torch_dtype=torch.bfloat16)
    p.vae.to(torch.float32)
    p.vae.enable_tiling()
    raw = p.vae.decode
    p.vae.decode = lambda z, *a, **k: raw(z.float(), *a, **k)
    if torch.cuda.is_available():
        p.to("cuda")
    out = []
    for s in range(seed, seed + takes):
        o = p(prompt=song.get("music_style", BACKING) if instrumental else song.get("style", STYLE),
              lyrics="[Instrumental]" if instrumental else lyric_text(lines, "Intro"), audio_duration=float(dur), bpm=song.get("bpm", 112),
              keyscale=f"{song.get('key', 'C')} major", timesignature="4", vocal_language=song.get("lang", "vi"),
              generator=torch.Generator().manual_seed(s))
        f = folder / f"{'nhac' if instrumental else 'take'}{s}.wav"
        sf.write(f, o.audios[0].T.cpu().float().numpy(), 48000)
        out.append(f)
    return out


_asr = None


def align(f, lines, lang):
    """Nghe lại bằng Whisper; trả về (tỉ lệ khớp lời, mốc [đầu, cuối] của từng chữ theo từng câu, số giây, các câu gần như không nghe thấy)."""
    global _asr
    from faster_whisper import WhisperModel
    _asr = _asr or WhisperModel("small.en" if lang == "en" else "medium", compute_type="int8")
    pcm = subprocess.run(["ffmpeg", "-v", "error", "-i", str(f), "-ac", "1", "-ar", "16000", "-f", "f32le", "-"], capture_output=True, check=True).stdout
    x = np.frombuffer(pcm, np.float32).copy()
    seg, _ = _asr.transcribe(x, language=lang, word_timestamps=True, beam_size=5, condition_on_previous_text=False)
    heard = [(t, w.start, w.end) for s in seg for w in s.words for t in words(w.word)]
    ref = [(i, j, t) for i, l in enumerate(lines) for j, w in enumerate(l["text"].split()) for t in (words(w) or [""])]
    blocks = difflib.SequenceMatcher(None, [r[2] for r in ref], [h[0] for h in heard], autojunk=False).get_matching_blocks()
    at, hit = {}, 0
    for a, b, n in blocks:
        for k in range(n):
            i, j, _ = ref[a + k]
            s, e = heard[b + k][1:]
            at[i, j] = (min(s, at.get((i, j), (s, e))[0]), e)
            hit += 1
    keys = [(i, j) for i, l in enumerate(lines) for j in range(len(l["text"].split()))]
    known = [k for k, key in enumerate(keys) if key in at]
    if hit < .5 * len(ref):
        return hit / len(ref), None, len(x) / 16000, []
    lost = [i for i, l in enumerate(lines) if l["text"] and sum((i, j) in at for j in range(len(l["text"].split()))) <= .5 * len(l["text"].split())]
    beat = .3
    for k, key in enumerate(keys):                         # chữ máy nghe sót: chia đều giữa hai chữ gần nhất
        if key not in at:
            p = max((q for q in known if q < k), default=None)
            n = min((q for q in known if q > k), default=None)
            a = at[keys[p]][1] if p is not None else at[keys[n]][0] - beat * (n + 1)
            z = at[keys[n]][0] if n is not None else a + beat * (len(keys) - p)
            lo, cnt = (p if p is not None else -1), ((n if n is not None else len(keys)) - (p if p is not None else -1) - 1)
            s = a + (z - a) * (k - lo - 1) / cnt
            at[key] = (max(0, s), max(0, s + (z - a) / cnt))
    k = 0                                                  # các chữ dính cùng một mốc ("scrub scrub scrub"): giãn đều tới chữ kế tiếp
    while k < len(keys):
        n = k + 1
        while n < len(keys) and keys[n][0] == keys[k][0] and at[keys[n]][0] - at[keys[k]][0] < .08 * (n - k):
            n += 1
        if n - k > 1:
            s = at[keys[k]][0]
            end = at[keys[n]][0] if n < len(keys) and keys[n][0] == keys[k][0] else max(at[keys[n - 1]][1], s + beat * (n - k))
            for m in range(k, n):
                at[keys[m]] = (s + (end - s) * (m - k) / (n - k), s + (end - s) * (m - k + 1) / (n - k))
        k = n
    return hit / len(ref), at, len(x) / 16000, lost


ALIGNER = os.environ.get("ALIGN_MODEL", "facebook/wav2vec2-large-960h-lv60-self")


def force_align(f, lines):
    """Ép khớp lời vào âm thanh (CTC, tiếng Anh): mốc đầu, cuối từng chữ. Whisper chỉ dùng để chấm bản hát: với giọng hát
    nó đặt chữ sớm hơn thật cả giây. Câu "copy" (bài không hát) để ngoài. Trả ({(câu, chữ): (đầu, cuối)}, {câu: độ tin})."""
    import torch
    import torchaudio
    from transformers import Wav2Vec2ForCTC, Wav2Vec2Processor
    proc, model = Wav2Vec2Processor.from_pretrained(ALIGNER), Wav2Vec2ForCTC.from_pretrained(ALIGNER).eval()
    vocab, blank = proc.tokenizer.get_vocab(), proc.tokenizer.pad_token_id
    pcm = subprocess.run(["ffmpeg", "-v", "error", "-i", str(f), "-ac", "1", "-ar", "16000", "-f", "f32le", "-"], capture_output=True, check=True).stdout
    x = np.frombuffer(pcm, np.float32).copy()
    x = (x - x.mean()) / x.std()
    size, pad, chunks = 16000 * 20, 16000 * 2, []
    for i in range(0, len(x), size):
        a = max(0, i - pad)
        with torch.no_grad():
            e = model(torch.from_numpy(x[a:i + size + pad])[None]).logits[0].log_softmax(-1)
        lo = (i - a) // 320
        chunks.append(e[lo:lo + min(size, len(x) - i) // 320])
    e = torch.cat(chunks)
    keys = [(i, j, w) for i, l in enumerate(lines) if l.get("copy") is not True for j, w in enumerate(l["text"].split())]
    toks, own = [], []
    for k, (_, _, w) in enumerate(keys):
        c = [vocab[ch] for ch in re.sub(r"[^A-Z']", "", w.upper().replace("’", "'"))]
        if not c:
            die(f"chữ '{w}' không có chữ cái nào để khớp: viết số thành chữ")
        if k:
            toks.append(vocab["|"])
            own.append(-1)
        toks += c
        own += [k] * len(c)
    path, scores = torchaudio.functional.forced_align(e[None], torch.tensor([toks]), blank=blank)
    step, found = len(x) / 16000 / len(e), {}
    for k, s in zip(own, torchaudio.functional.merge_tokens(path[0], scores[0].exp(), blank=blank)):
        if k >= 0:
            a, _, q = found.get(k, (s.start * step, 0, []))
            found[k] = a, s.end * step, q + [s.score]
    at, sure = {}, {}
    for k, (i, j, _) in enumerate(keys):
        at[i, j] = found[k][:2]
        sure.setdefault(i, []).extend(found[k][2])
    for (i, j), (a, _) in list(at.items()):              # chữ đầu câu bị đặt lạc vào đoạn nhạc trống: kéo về sát chữ kế
        if j == 0 and (i, 1) in at and at[i, 1][0] - a > 3:
            at[i, 0] = at[i, 1][0] - .8, at[i, 1][0] - .05
    return at, {i: float(np.mean(q)) for i, q in sure.items()}


def write_lrc(path, lines, at, dur, beats):
    fmt = lambda t: f"{int(t // 60):02d}:{t % 60:05.2f}"
    rows, chep, prev, sang = [], [], -1.0, 0.0             # sang: giây chữ gần nhất hát xong
    for i, l in enumerate(lines):
        ws = l["text"].split()
        sung = ws and (i, 0) in at
        if l.get("copy") is True and not sung:             # câu sẽ chép từ chỗ khác: chỉ giữ chỗ, không đẩy mốc câu kế
            chep.append((len(rows), prev, ws))
            rows.append(None)
            continue
        if i == 0:
            t = 0.0
        elif sung:                                         # đổi cảnh ở phách cuối cùng trước tiếng hát, không cắt chữ câu trước
            first = at[i, 0][0]
            t = max([b for b in beats if sang + .02 <= b <= first - .08 and b > prev + .4], default=max(sang + .02, first - .12, prev + .5))
        else:                                              # câu không lời
            t = next((b for b in beats if b >= max(sang + .2, prev + .5)), max(sang + .2, prev + .5))
        prev = t
        marks = [at[i, j] if sung else (t + .1 + .2 * j, t + .3 + .2 * j) for j in range(len(ws))]
        rows.append((t, marks, ws))
        if sung:
            sang = marks[-1][1]
    for k, truoc, ws in chep:                              # mốc giữ chỗ nằm giữa hai câu hát thật
        t = (truoc + (rows[k + 1][0] if k + 1 < len(rows) and rows[k + 1] else dur - .5)) / 2
        rows[k] = t, [(t + .1 + .2 * j, t + .3 + .2 * j) for j in range(len(ws))], ws
    rows = [f"[{fmt(t)}]" + " ".join(f"<{fmt(m[0])}>{w}" for m, w in zip(marks, ws)) + (f" <{fmt(marks[-1][1])}>" if ws else "") for t, marks, ws in rows]
    if prev > dur - .5:
        die("mốc giờ vượt quá độ dài bài hát")
    path.write_text("\n".join(rows) + "\n", encoding="utf-8")


def retime(f, song, lines, audio):
    x = read_audio(audio)
    at, sure = force_align(audio, lines)
    write_lrc(f.with_suffix(".lrc"), lines, at, len(x) / SR, beat_times(x, song.get("bpm", 112)))
    weak = [f"{i + 1} (giây {at[i, 0][0]:.0f})" for i, q in sure.items() if q < .15]
    print(f"XONG: {f.with_suffix('.lrc')}" + (f"; câu máy đo kém chắc, xem lại trên video: {', '.join(weak)}" if weak else ""))


if __name__ == "__main__":
    ap = argparse.ArgumentParser()
    ap.add_argument("song"); ap.add_argument("--takes", type=int, default=3); ap.add_argument("--seed", type=int, default=1); ap.add_argument("--file", nargs="+")
    ap.add_argument("--instrumental", action="store_true"); ap.add_argument("--retime", action="store_true")
    a = ap.parse_args()
    f, song, lines = load(a.song)
    lines = [l for l in lines if not l.get("break")]      # khoảng nghỉ cho bé làm theo được chèn sau, ở audio.py
    if lines[0]["text"]:
        die("câu đầu phải là câu không lời (mở đầu)")
    folder = build_dir(f) / "takes"
    folder.mkdir(exist_ok=True)
    if a.instrumental:
        t = generate(song, lines, folder, 1, a.seed, True)[0]
        dst = f.with_name(f.stem + "-nhac.mp3")
        subprocess.run(["ffmpeg", "-y", "-v", "error", "-i", str(t), "-b:a", "256k", str(dst)], check=True)
        if not song.get("music"):
            f.write_text(f.read_text(encoding="utf-8").replace("{", f'{{\n "music": "{dst.name}",', 1), encoding="utf-8")
        print(f"XONG: {dst}")
        sys.exit()
    if a.retime:                                          # giữ bài hát, chỉ đo lại mốc giờ
        at, dur, t = None, None, f.with_suffix(".mp3")
        retime(f, song, lines, t)
        sys.exit()
    files = a.file if a.file else generate(song, lines, folder, a.takes, a.seed)
    best = None
    for t in files:
        score, at, dur, lost = align(t, lines, song.get("lang", "vi"))
        print(f"{t}: khớp lời {score:.0%}" + "".join(f"\n   không nghe thấy câu {i + 1}: '{lines[i]['text']}' (khoảng giây {at[i, 0][0]:.0f})" for i in lost))
        if at and (not best or (-len(lost), score) > best[0]):     # thiếu cả câu tệ hơn sai vài chữ
            best = (-len(lost), score), at, dur, t
    if not best:
        die("không bản nào hát đúng quá nửa lời: đổi --seed hoặc rút gọn lời")
    (_, score), at, dur, t = best
    subprocess.run(["ffmpeg", "-y", "-v", "error", "-i", str(t), "-b:a", "256k", str(f.with_suffix(".tmp.mp3"))], check=True)
    f.with_suffix(".tmp.mp3").replace(f.with_suffix(".mp3"))
    if song.get("lang", "vi") == "en":
        retime(f, song, lines, t)
    else:
        write_lrc(f.with_suffix(".lrc"), lines, at, dur, beat_times(read_audio(t), song.get("bpm", 112)))
    s = f.read_text(encoding="utf-8")
    if not song.get("audio"):
        s = s.replace("{", f'{{\n "audio": "{f.stem}.mp3",\n "lrc": "{f.stem}.lrc",', 1)
        json.loads(s)
        f.write_text(s, encoding="utf-8")
    print(f"XONG: chọn {t} ({score:.0%}). Nghe thử trước khi dựng; chạy tiếp audio.py rồi render.cjs")
