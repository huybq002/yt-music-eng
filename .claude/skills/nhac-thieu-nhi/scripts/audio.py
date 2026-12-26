#!/usr/bin/env python3
"""Làm tiếng và mốc giờ: python audio.py <song.json>  ->  build/<tên>/mix.wav + timeline.json

Hai chế độ:
- song.json có "audio": "bai.mp3"  -> dùng bài hát thật (Suno, phòng thu...). Cần "lrc": "bai.lrc",
  mỗi câu trong song.json một dòng [mm:ss.xx], kể cả câu không lời. BPM và phách đầu tự dò nếu không ghi.
- không có "audio"                 -> giọng đọc theo nhịp, từng cụm rơi đúng phách. Nền là "music": "nhac.mp3" (không lời),
  không ghi thì tự tổng hợp nhạc nháp.
"""
import asyncio, hashlib, json, math, os, re, subprocess, sys, wave
from concurrent.futures import ThreadPoolExecutor

import numpy as np

from common import VOICES, build_dir, die, load

SR = 48000
KEYS = {k: i for i, k in enumerate("C C# D D# E F F# G G# A A# B".split())}
CHORDS = {"doan": [0, 9, 5, 7], "dk": [5, 7, 0, 9], "intro": [0, 5, 0, 7], "outro": [5, 7, 0, 0]}  # bậc gốc mỗi ô nhịp
MINOR = {9, 2, 4}


def read_audio(path):
    raw = subprocess.run(["ffmpeg", "-v", "error", "-i", str(path), "-ac", "1", "-ar", str(SR), "-f", "f32le", "-"],
                         capture_output=True)
    if raw.returncode:
        die(raw.stderr.decode()[:300])
    return np.frombuffer(raw.stdout, np.float32).copy()


def find_beat(x, bpm=None):
    """Dò BPM (70-180) và thời điểm phách đầu bằng độ tăng năng lượng phổ."""
    hop, n = 480, 2048                                    # 10 ms
    k = min((len(x) - n) // hop, 12000)
    if k < 500:
        die("bài hát ngắn hơn 5 giây")
    win = np.hanning(n)
    mag = np.log1p(20 * np.abs(np.fft.rfft(np.stack([x[i * hop:i * hop + n] * win for i in range(k)]), axis=1)[:, :400]))

    def onsets(m):
        y = np.maximum(0, np.diff(m, axis=0)).sum(1)
        return np.maximum(0, y - np.convolve(y, np.ones(50) / 50, "same"))
    full, low = onsets(mag), onsets(mag[:, :7])            # low: trống/bass dưới 150 Hz, thường nằm đúng phách
    idx = np.arange(len(full))

    def fit(b, flux=full):
        z = (flux * np.exp(-2j * math.pi * idx * 0.01 * b / 60)).sum()
        return abs(z), (-np.angle(z) / (2 * math.pi) % 1) * 60 / b
    if not bpm:
        grid = np.arange(70, 180, 0.1)
        score = [fit(b)[0] * math.exp(-0.5 * (math.log2(b / 118) / 0.5) ** 2) for b in grid]
        bpm = round(float(grid[int(np.argmax(score))]), 1)
    return bpm, (fit(bpm, low)[1] + n / 2 / SR) % (60 / bpm)                  # khung phân tích lấy tâm ở giữa cửa sổ


def beat_times(x, bpm):
    """Giây của từng phách, bám theo nhạc: bài do máy hát nhanh chậm chút ít chứ không đều tăm tắp như bpm đã đặt."""
    hop, n = 480, 2048
    k = (len(x) - n) // hop
    win = np.hanning(n)
    mag = np.log1p(20 * np.abs(np.fft.rfft(np.stack([x[i * hop:i * hop + n] * win for i in range(k)]), axis=1)[:, :400]))
    env = 0
    for m in (mag, mag[:, :7]):
        y = np.maximum(0, np.diff(m, axis=0)).sum(1)
        y = np.maximum(0, y - np.convolve(y, np.ones(50) / 50, "same"))
        env = env + y / (y.std() or 1)
    p = 6000 / bpm                                          # số khung 10 ms mỗi phách
    score, back = env.copy(), np.full(len(env), -1)
    for t in range(int(p / 2) + 1, len(env)):
        r = np.arange(max(0, t - int(2 * p)), t - int(p / 2))
        v = score[r] - 100 * np.log((t - r) / p) ** 2
        j = int(np.argmax(v))
        score[t] += v[j]
        back[t] = r[j]
    i = len(env) - int(p) + int(np.argmax(score[-int(p):]))
    out = []
    while i >= 0:
        out.append(round(i * .01 + n / 2 / SR, 3))
        i = back[i]
    out = out[::-1]
    n = np.arange(len(out))                                  # làm mượt: hồi quy 17 phách quanh mỗi phách, không thì nhân vật nhún vấp
    out = [round(float(np.polyval(np.polyfit(n[a:z], out[a:z], 1), i)), 3) for i in range(len(out)) for a, z in [(max(0, i - 8), min(len(out), i + 9))]]
    step = float(np.median(np.diff(out)))
    while out[0] - step > 0:
        out.insert(0, round(out[0] - step, 3))
    while out[-1] + step < len(x) / SR + step:
        out.append(round(out[-1] + step, 3))
    return out


def read_lrc(path):
    rows = [(int(m) * 60 + float(s), t.strip()) for m, s, t in
            re.findall(r"^\[(\d+):(\d+(?:\.\d+)?)\](.*)$", path.read_text(encoding="utf-8"), re.M)]
    if not rows:
        die(f"{path.name} không có dòng [mm:ss.xx] nào")
    return rows


def spread(text, start, end):
    ws = text.split()
    step = (end - start) / max(1, len(ws))
    return [[w, round(start + i * step, 3), round(start + (i + 1) * step, 3)] for i, w in enumerate(ws)]


# ---------- nhạc nền tự tổng hợp ----------
def tone(freq, dur, kind):
    t = np.arange(int(dur * SR)) / SR
    if kind == "marimba":
        y = np.sin(2 * math.pi * freq * t) * np.exp(-6 * t) + .35 * np.sin(2 * math.pi * freq * 4 * t) * np.exp(-16 * t)
    elif kind == "uke":
        y = sum(np.sin(2 * math.pi * freq * h * t + h) / h ** 1.3 * np.exp(-(5 + 2 * h) * t) for h in range(1, 7))
    elif kind == "bass":
        y = np.tanh(1.6 * np.sin(2 * math.pi * freq * t)) * np.exp(-3 * t)
    else:
        die("nhạc cụ lạ")
    y[:240] *= np.linspace(0, 1, 240)
    fade = min(960, len(y))
    y[-fade:] *= np.linspace(1, 0, fade)
    return y


def drum(kind, rng):
    n = {"kick": .22, "clap": .16, "hat": .05}[kind]
    t = np.arange(int(n * SR)) / SR
    if kind == "kick":
        return np.sin(2 * math.pi * (52 * t + 9 * (1 - np.exp(-28 * t)))) * np.exp(-14 * t)
    noise = np.diff(rng.standard_normal(len(t) + 1))
    return noise * np.exp(-(26 if kind == "clap" else 90) * t) * (.5 if kind == "clap" else .22)


def backing(song, lines, bpm, starts, total):
    rng = np.random.default_rng(int(hashlib.sha1(song["title"].encode()).hexdigest()[:8], 16))
    beat, buf = 60 / bpm, np.zeros(int((total + 1) * SR))

    def put(y, t, g):
        i = int(t * SR)
        y = y[:max(0, len(buf) - i)]
        buf[i:i + len(y)] += y * g
    hz = lambda semi, octave: 261.63 * 2 ** ((KEYS[song.get("key", "C")] + semi) / 12 + octave)
    scale = [0, 2, 4, 7, 9, 12]
    motif = {}                                             # mỗi loại đoạn một nét nhạc riêng, lặp lại để bé nhớ
    kits = {k: drum(k, rng) for k in ("kick", "clap", "hat")}
    bar = 0
    for ln, t0 in zip(lines, starts):
        kind = ln["kind"] if ln["kind"] in CHORDS else "doan"
        if kind not in motif:
            steps = np.clip(np.cumsum(rng.integers(-1, 2, 8)) + (3 if kind == "dk" else 1), 0, 5)
            motif[kind] = [scale[s] for s in steps], rng.random(8) < .75
        notes, on = motif[kind]
        for m in range(ln["beats"] // 4):
            t, root = t0 + m * 4 * beat, CHORDS[kind][bar % 4]
            third = 3 if root in MINOR else 4
            for b in range(4):
                put(kits["kick" if b % 2 == 0 else "clap"], t + b * beat, .55 if b % 2 == 0 else .16)
                put(kits["hat"], t + (b + .5) * beat, .5)
                put(tone(hz(root if b % 2 == 0 else root + 7, -2), beat * .9, "bass"), t + b * beat, .26)
                for s in (0, third, 7):
                    put(tone(hz(root + s, 0), beat * .5, "uke"), t + (b + .5) * beat, .05)
            quiet = .5 if ln["text"] else 1                 # có lời thì giai điệu lùi lại
            for e in range(8):
                if on[e] or e == 0:
                    put(tone(hz(notes[e], 1 if kind == "dk" else 0), beat * .9, "marimba"), t + e * beat / 2, .2 * quiet)
            bar += 1
    return buf[:int(total * SR)]


# ---------- tiếng động ----------
def sfx_sound(kind, rng):
    """Một tiếng động ngắn, tự tổng hợp nên không vướng bản quyền."""
    def t(d):
        return np.arange(int(d * SR)) / SR

    def noise(n, lo, hi):
        z = np.fft.rfft(rng.standard_normal(n))
        f = np.fft.rfftfreq(n, 1 / SR)
        y = np.fft.irfft(z * ((f > lo) & (f < hi)), n)
        return y / (np.abs(y).max() or 1)
    if kind == "crunch":                                   # cắn bánh: mấy tiếng rạo rạo
        x = t(.32)
        return noise(len(x), 900, 6000) * sum(np.exp(-60 * np.maximum(0, x - a)) * (x >= a) for a in (0, .08, .17)) * .9
    if kind == "brush":                                    # xoẹt của bàn chải
        x = t(.16)
        return noise(len(x), 2500, 7500) * np.sin(math.pi * x / .16) ** 2 * .45
    if kind == "scrub":                                    # xoa xà phòng: tiếng lép nhép mềm + bọt tí tách
        x = t(.22)
        return noise(len(x), 700, 3200) * np.sin(math.pi * x / .22) ** 2 * (.6 + .4 * np.sin(2 * math.pi * 28 * x)) * .42
    if kind == "pat":                                      # thấm khăn: tiếng bộp nhẹ
        x = t(.14)
        return noise(len(x), 150, 1400) * np.exp(-30 * x) * np.minimum(1, x * 300) * .5
    if kind == "kiss":                                     # chụt
        x = t(.13)
        return np.sin(2 * math.pi * (900 * x + 5200 * x * x)) * np.sin(math.pi * x / .13) ** 3 * .55
    if kind == "water":
        x = t(1.4)
        return noise(len(x), 500, 4500) * np.minimum(1, x * 8) * np.minimum(1, (1.4 - x) * 3) * (.75 + .25 * np.sin(2 * math.pi * 11 * x)) * .4
    if kind == "pop":                                      # bong bóng nổ
        x = t(.11)
        return np.sin(2 * math.pi * (380 * x + 3800 * x * x)) * np.exp(-28 * x)
    if kind == "splat":
        x = t(.3)
        return (noise(len(x), 60, 900) + np.sin(2 * math.pi * 90 * x)) * np.exp(-14 * x) * .7
    if kind == "ting":
        x = t(.6)
        return (np.sin(2 * math.pi * 1568 * x) + .5 * np.sin(2 * math.pi * 2352 * x)) * np.exp(-7 * x) * np.minimum(1, x * 400) * .6
    if kind == "sparkle":
        x = t(.9)
        return sum(np.sin(2 * math.pi * f * x) * np.exp(-9 * np.maximum(0, x - a)) * (x >= a) for a, f in ((0, 1319), (.09, 1568), (.18, 2093), (.27, 2637))) * .28
    if kind == "boing":                                    # bóng nảy: tiếng tưng trầm dần
        x = t(.24)
        return np.sin(2 * math.pi * (330 * x - 520 * x * x)) * np.exp(-12 * x) * np.minimum(1, x * 300) * .8
    if kind == "clack":                                    # khối gỗ đặt xuống
        x = t(.09)
        return (noise(len(x), 700, 2600) * .6 + np.sin(2 * math.pi * 620 * x)) * np.exp(-55 * x) * .7
    if kind == "splash":                                   # té nước
        x = t(.35)
        return noise(len(x), 600, 5000) * np.exp(-11 * x) * np.minimum(1, x * 120) * .6
    if kind == "quack":                                    # vịt đồ chơi: hai tiếng quạc
        x = t(.36)
        y = sum(np.sin(2 * math.pi * 420 * k * x) / k for k in (1, 2, 3, 5))
        return y * (np.sin(math.pi * np.clip(x / .16, 0, 1)) + np.sin(math.pi * np.clip((x - .19) / .16, 0, 1))) * .3
    if kind == "toot":                                     # còi thuyền
        x = t(.45)
        return (np.sin(2 * math.pi * 311 * x) + .7 * np.sin(2 * math.pi * 392 * x)) * np.minimum(1, x * 40) * np.minimum(1, (.45 - x) * 25) * .35
    die(f"không có tiếng động '{kind}'")


def sfx_events(lines, times, bpm):
    """(giây, loại, độ to) suy ra từ cảnh; thêm riêng cho một câu bằng "sfx": [["splat", phách], ...]."""
    b, out = 60 / bpm, []
    for ln, (a, z, _) in zip(lines, times):
        acts = " ".join(ln["act"] + ln.get("seq", []))
        n = int((z - a) / b)
        if "chai_" in acts:
            out += [(a + i * b, "brush", 1.0 if ln.get("break") else .7) for i in range(n)]
        if "xoa_" in acts:
            out += [(a + i * b, "scrub", 1.0 if ln.get("break") else .75) for i in range(n)]
        if "vun_bun" in ln.get("fx", []):
            out += [(a + .05 + 2 * i * b, "splat", .3 if ln.get("text") else .9) for i in range(max(1, n // 2))]
        if ln.get("nuoc") or ln.get("nuoc_tay"):
            out.append((a + .2, "water", .8))
        if ln.get("trung_troi"):
            out += [(a + b * (1 + .75 * i), "pop", .9) for i in range(4)]
        if ln.get("buoc") or ln.get("break"):
            out.append((a + .02, "ting", .8))
        if "an" in ln["act"]:
            out += [(a + .1, "crunch", 1.0), (a + .1 + 2 * b, "crunch", .8)]
        if "phao_giay" in ln.get("fx", []):
            out.append((a + .05, "sparkle", .9))
        out += [(a + k * b, name, 1.0) for name, k in ln.get("sfx", [])]
    return out


def add_sfx(mix, lines, times, bpm):
    rng = np.random.default_rng(7)
    bus = np.zeros(len(mix))
    for at, kind, g in sfx_events(lines, times, bpm):
        y = sfx_sound(kind, rng) * g
        i = int(at * SR)
        y = y[:max(0, len(bus) - i)]
        bus[i:i + len(y)] += y
    level = .42 * np.percentile(np.abs(mix), 99.5)          # tiếng động nằm dưới giọng hát
    print(f"Tiếng động: {len(sfx_events(lines, times, bpm))} lần, to nhất bằng {level * np.abs(bus).max() / (np.abs(mix).max() or 1):.0%} đỉnh nhạc")
    return mix + bus[:, None] * level


# ---------- sắp lại bài hát: rút mở đầu, chèn khoảng cho bé làm theo ----------
def arrange(song, lines, x, rows_at, bpm, beats):
    """x: tiếng stereo gốc; rows_at: (đầu, cuối, chữ) của các câu hát theo giờ gốc. Trả (tiếng mới, mốc của mọi câu)."""
    b = 60 / bpm
    words = [l["text"] for l in lines if not l.get("break")]
    first = next((ws[0][1] for _, _, ws in rows_at if ws), 0)
    early = sum(t <= first - 2 for t in beats)              # cắt nguyên ô nhịp, hát vào sau 2 giây trở lên
    cut = beats[(early - 1) // 4 * 4] - beats[0] if song.get("short_intro") and early else 0
    pieces, times, pos, added, j = [], [], cut, 0.0, -1
    fade, sang = int(.012 * SR), 0.0          # sang: giây (gốc) chữ cuối cùng đã hát

    def take(a, z):
        y = x[int(round(a * SR)):int(round(z * SR))].copy()
        if len(y) > 2 * fade:
            ramp = np.linspace(0, 1, fade)[:, None]
            y[:fade] *= ramp
            y[-fade:] *= ramp[::-1]
        return y
    pending = None
    for ln in lines:
        if ln.get("break"):
            pending = pending or []
            pending.append(ln)
            continue
        j += 1
        a, z, ws = rows_at[j]
        if ln.get("copy") == "thay":   # hát dở câu này: bỏ đoạn hát dở, thay bằng cả cảnh cùng lời đã hát đủ (không thì nghe lặp, vấp)
            a0, z0, ws0 = rows_at[words.index(ln["text"])]
            start = a - cut + added
            times[-1] = (times[-1][0], start, times[-1][2])
            pieces += [take(pos, a), take(a0, z0)]
            pos = rows_at[j + 1][0]
            n = len(pieces[-1]) / SR
            added = start + n - pos + cut
            times.append((start, start + n, [[w, round(t - a0 + start, 3), round(e - a0 + start, 3)] for w, t, e in ws0]))
            continue
        if ln.get("copy"):       # máy hát sót câu này: chép cả cảnh cùng lời đã hát rõ ở trên, chèn đúng chỗ cắt cảnh trước câu kế
            a0, z0, ws0 = rows_at[words.index(ln["text"])]
            after_a = rows_at[j + 1][0]
            start = after_a - cut + added
            times[-1] = (times[-1][0], start, times[-1][2])
            i0 = min(range(len(beats)), key=lambda i: abs(beats[i] - a0))     # chép đúng số phách của câu, không thì nhạc lệch ô nhịp
            z1 = a0 + beats[min(i0 + ln.get("beats", 8), len(beats) - 1)] - beats[i0]
            pieces += [take(pos, after_a), take(a0, z1 if not ws0 or z1 >= ws0[-1][2] + .05 else z0)]
            pos, added = after_a, added + len(pieces[-1]) / SR
            times.append((start, after_a - cut + added, [[w, round(t - a0 + start, 3), round(e - a0 + start, 3)] for w, t, e in ws0]))
            continue
        if pending:
            p = a                                            # chỗ cắt cảnh: đúng phách và sau chữ cuối của câu trước
            start = p - cut + added
            if times:
                times[-1] = (times[-1][0], start, times[-1][2])
            pieces.append(take(pos, p))
            pos = p
            for br in pending:
                k = br["beats"]                              # mượn đoạn nhạc dạo ngay trước câu hát đầu
                m = max([i for i in range(len(beats) - k) if beats[i + k] <= first - .1], default=0)
                seg = take(beats[m], beats[m + k])
                pieces.append(seg)
                times.append((start, start + len(seg) / SR, []))
                start += len(seg) / SR
                added += len(seg) / SR
            pending = None
            a_new = start
        else:
            a_new = max(0, a - cut + added)
        sang = ws[-1][2] if ws else sang
        times.append((a_new, z - cut + added, [[w, round(s - cut + added, 3), round(e - cut + added, 3)] for w, s, e in ws]))
    pieces.append(take(pos, len(x) / SR))
    return np.concatenate(pieces), times


def read_stereo(path):
    raw = subprocess.run(["ffmpeg", "-v", "error", "-i", str(path), "-ac", "2", "-ar", str(SR), "-f", "f32le", "-"], capture_output=True)
    if raw.returncode:
        die(raw.stderr.decode()[:300])
    return np.frombuffer(raw.stdout, np.float32).reshape(-1, 2).copy()


# ---------- giọng đọc theo nhịp ----------
async def _tts(text, voice, rate, pitch, mp3):
    import certifi
    if os.environ.get("SSL_CERT_FILE"):                    # máy sau proxy có CA riêng
        certifi.where = lambda: os.environ["SSL_CERT_FILE"]
    import edge_tts
    com, words = edge_tts.Communicate(text, voice, rate=rate, pitch=pitch, boundary="WordBoundary",
                                      proxy=os.environ.get("HTTPS_PROXY")), []
    with open(mp3, "wb") as f:
        async for m in com.stream():
            if m["type"] == "audio":
                f.write(m["data"])
            elif m["type"] == "WordBoundary":
                words.append([m["offset"] / 1e7, (m["offset"] + m["duration"]) / 1e7])
    return words


def speak(text, song, ln, build):
    voice = ln.get("voice") or song.get("voice") or VOICES[song.get("lang", "vi")]
    rate, pitch = song.get("voice_rate", "+5%"), song.get("voice_pitch", "+20Hz")
    key = hashlib.sha1(f"{voice}|{rate}|{pitch}|{text}".encode()).hexdigest()[:16]
    mp3, meta = build / f"tts_{key}.mp3", build / f"tts_{key}.json"
    if not meta.exists():                                  # câu lặp lại chỉ đọc một lần
        for attempt in range(4):
            try:
                words = asyncio.run(asyncio.wait_for(_tts(text, voice, rate, pitch, mp3), 60))
                break
            except Exception as e:
                if attempt == 3:
                    die(f"không gọi được giọng đọc ({type(e).__name__}): {e}")
        meta.write_text(json.dumps(words))
    words = json.loads(meta.read_text())
    a, z = max(0, words[0][0] - .02), words[-1][1] + .08
    return mp3, a, z, [[p - a, q - a] for p, q in words]


def phrases(text):
    """Tách câu ở dấu phẩy, chấm than... để từng cụm rơi đúng phách."""
    return [p.strip() for p in re.findall(r"[^,!?.;]+[,!?.;]*", text) if p.strip()]


def pcm(mp3, a, z, tempo=1.0):
    raw = subprocess.run(["ffmpeg", "-v", "error", "-i", str(mp3), "-af", f"atrim={a}:{z},atempo={tempo:.4f}", "-ac", "1", "-ar", str(SR),
                          "-f", "f32le", "-"], capture_output=True, check=True).stdout
    return np.frombuffer(raw, np.float32).copy()


def synth(song, lines, build, src):
    """Giọng đọc theo nhịp. Nền: "music" (nhạc không lời) nếu có, không thì tự tổng hợp."""
    bpm, off, bed = song.get("bpm", 120), 0.0, None
    if song.get("music"):
        bed = read_audio(src.parent / song["music"])
        bpm, off = find_beat(bed, song.get("bpm"))
        off = song.get("offset", off)
        print(f"Nhịp nhạc nền: {bpm} BPM, phách đầu {off:.2f}s")
    beat, starts, t = 60 / bpm, [], off
    for ln in lines:
        starts.append(t)
        t += ln["beats"] * beat
    jobs = {(p, ln.get("voice")): ln for ln in lines for p in phrases(ln["text"])}   # tải song song, mỗi cụm khác nhau một lần
    with ThreadPoolExecutor(6) as pool:
        list(pool.map(lambda kv: speak(kv[0][0], song, kv[1], build), jobs.items()))
    total, out = t, []
    voice = np.zeros(int((t + 2) * SR))
    for ln, s in zip(lines, starts):
        ws = []
        ps = [(p, *speak(p, song, ln, build)) for p in phrases(ln["text"])]
        need = [(z - a) / beat for _, _, a, z, _ in ps]                    # độ dài từng cụm, tính bằng phách
        slot = [1 if n <= 1.65 else round(n + .1) for n in need]               # tiếng đơn ("splash,") gọn trong một phách, đuôi được lấn chút
        if len(ps) > 1:                                                    # cụm chốt vào giữa câu (đầu ô nhịp 2) nếu đủ chỗ
            head = sum(slot[:-1])
            half = ln["beats"] // 2
            if head < half and half + need[-1] <= ln["beats"] - .25:
                slot[-2] += half - head
        room = ln["beats"] - .25 - sum(slot[:-1]) if ps else 1
        squeeze = max(1.0, need[-1] / max(.5, room)) if ps else 1.0
        if squeeze > 1.3:
            die(f"câu quá dài cho {ln['beats']} phách (phải đọc nhanh {squeeze:.2f} lần): '{ln['text']}'. Rút lời hoặc tăng beats.")
        at = s
        for k, ((p, mp3, a, z, marks), sl) in enumerate(zip(ps, slot)):
            tempo = max(squeeze if k == len(ps) - 1 else 1.0, min(1.35, need[k] / (sl + .15)) if k < len(ps) - 1 else 1.0)
            y = pcm(mp3, a, z, tempo)
            lead = min(at, marks[0][0] / tempo)                            # tiếng đầu tiên bật đúng phách, không phải khoảng lặng trước nó
            i = int((at - lead) * SR)
            voice[i:i + len(y)] += y[:len(voice) - i]
            toks = p.split()
            if len(toks) == len(marks):
                ws += [[w, round(at - lead + m / tempo, 3), round(at - lead + n / tempo, 3)] for w, (m, n) in zip(toks, marks)]
            else:
                ws += spread(p, at, at - lead + (z - a) / tempo)
            at += sl * beat
        out.append((s if s > off else 0.0, s + ln["beats"] * beat, ws))
    voice = voice[:int(total * SR)]
    env = np.convolve(np.abs(voice), np.ones(4800) / 4800, "same")
    if bed is None:
        return bpm, off, total, out, backing(song, lines, bpm, starts, total) * .55 * (1 - .45 * np.clip(env / .03, 0, 1)) + voice * 1.5
    if len(bed) < len(voice) - SR:
        die(f"nhạc nền {len(bed) / SR:.0f}s ngắn hơn bài {total:.0f}s")
    n = int(total * SR)
    bed = np.pad(bed, (0, max(0, n - len(bed))))[:n] * np.clip((n - np.arange(n)) / (1.5 * SR), 0, 1)
    rms = lambda x: float(np.sqrt(np.mean(x ** 2)) or 1)
    loud = voice[env > .01]
    mix = voice / rms(loud) + bed / rms(bed) * .42 * (1 - .35 * np.clip(env / .03, 0, 1))      # giọng nổi trên nhạc khoảng 8-10 dB
    return bpm, off, total, out, mix


def from_file(song, lines, f):
    src = f.parent / song["audio"]
    if not src.exists():
        die(f"không thấy {src}")
    if not song.get("lrc"):
        die('dùng bài hát có sẵn thì cần "lrc": file mốc giờ từng câu [mm:ss.xx]')
    x = read_audio(src)
    rows = read_lrc(f.parent / song["lrc"])
    every, lines = lines, [l for l in lines if not l.get("break")]
    if len(rows) != len(lines):
        die(f"lrc có {len(rows)} dòng nhưng song.json có {len(lines)} câu (đã tính đoạn lặp và câu không lời)")
    total = len(x) / SR
    ts = [r[0] for r in rows] + [total]
    if ts[0] > .05:
        die("dòng lrc đầu phải là [00:00.00] (câu mở đầu không lời)")
    if any(b <= a for a, b in zip(ts, ts[1:])):
        die("mốc giờ trong lrc phải tăng dần và ngắn hơn độ dài bài hát")
    bpm, off = find_beat(x, song.get("bpm"))
    if song.get("offset") is not None:
        off = song["offset"]
    print(f"Nhịp: {bpm} BPM, phách đầu {off:.2f}s (sai thì ghi bpm/offset vào song.json)")
    out = []
    for ln, a, z, row in zip(lines, ts, ts[1:], (r[1] for r in rows)):
        marks = [(int(m) * 60 + float(s), w) for m, s, w in re.findall(r"<(\d+):([\d.]+)>(\S+)", row)]    # lrc do sing.py ghi: giờ từng chữ
        if marks and [w for _, w in marks] == ln["text"].split():
            last = re.search(r">\S+ <(\d+):([\d.]+)>\s*$", row)          # sing.py ghi thêm giây chữ cuối hát xong
            ends = [t for t, _ in marks[1:]] + [int(last[1]) * 60 + float(last[2]) if last else min(z, marks[-1][0] + 1.2)]
            out.append((a, z, [[w, round(t, 3), round(min(e, t + 1.2), 3)] for (t, w), e in zip(marks, ends)]))
            continue
        sung = min(z - .1, a + max(2.0, .75 * len(ln["text"].split()) * 60 / bpm))
        out.append((a, z, spread(ln["text"], a, sung) if ln["text"] else []))
    if not (song.get("short_intro") or song.get("sfx") or len(every) != len(lines)):
        return bpm, off, total, out, x
    y, out = arrange(song, every, read_stereo(src), out, bpm, beat_times(x, bpm))
    out[-1] = (out[-1][0], len(y) / SR, out[-1][2])
    if song.get("sfx"):
        y = add_sfx(y, every, out, bpm)
    return bpm, off, len(y) / SR, out, y


def main(path):
    f, song, lines = load(path)
    build = build_dir(f)
    bpm, off, total, times, mix = from_file(song, lines, f) if song.get("audio") else synth(song, lines, build, f)
    raw = build / "raw.wav"
    peak = float(np.abs(mix).max()) or 1
    with wave.open(str(raw), "wb") as w:
        w.setnchannels(mix.ndim); w.setsampwidth(2); w.setframerate(SR)
        w.writeframes((mix / peak * 32000).astype("<i2").tobytes())
    src = str(f.parent / song["audio"]) if song.get("audio") and mix.ndim == 1 else str(raw)   # giữ stereo của bài hát gốc
    subprocess.run(["ffmpeg", "-y", "-v", "error", "-i", src, "-af", "loudnorm=I=-14:TP=-1.5:LRA=11", "-ar", str(SR), "-ac", "2",
                    str(build / "mix.wav")], check=True)
    beats = beat_times(read_audio(build / "mix.wav"), bpm) if song.get("audio") else None
    for ln, (a, z, ws) in zip(lines, times):
        ln.update(start=round(a, 3), end=round(z, 3), words=ws)
    (build / "timeline.json").write_text(json.dumps(
        {"title": song["title"], "logo": song.get("logo", ""), "bpm": bpm, "offset": off, "dur": round(total, 3),
         "beats": beats, "draft_voice": not (song.get("audio") or song.get("music")), "lines": lines}, ensure_ascii=False, indent=1), encoding="utf-8")
    print(f"XONG: {len(lines)} câu, {total:.1f} giây, {bpm} BPM")
    from lien_mach import kiem                              # báo khựng, đứt đoạn ngay, trước khi tốn công dựng hình
    err, warn = kiem(path)
    for x in warn:
        print("CẢNH BÁO:", x)
    for x in err:
        print("LỖI:", x)


if __name__ == "__main__":
    main(sys.argv[1])
