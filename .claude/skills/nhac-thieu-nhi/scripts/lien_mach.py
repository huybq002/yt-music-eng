#!/usr/bin/env python3
"""python lien_mach.py <song.json>: video có bị khựng, đứt đoạn không. Chạy sau audio.py (và qa.py tự gọi sau khi dựng).

1. Nhạc: tiếng đưa vào video phải là MỘT đoạn liền của một bản hát (chỉ được bỏ bớt ở đầu và cuối). Chèn, cắt, nối giữa bài
   (kể cả chèn nhạc dạo cho "bé làm theo", chép câu hát) đều nghe khựng.
2. Phách: nhân vật nhún theo phách, phách dài ngắn thất thường là hình bị vấp.
3. Hình (khi đã có out/<tên>.mp4 mới hơn timeline): không được có khung hình đứng yên.
"""
import json, subprocess, sys

import numpy as np

from common import build_dir, load

SR = 8000


def doc(path):
    raw = subprocess.run(["ffmpeg", "-v", "error", "-i", str(path), "-ac", "1", "-ar", str(SR), "-f", "f32le", "-"], capture_output=True, check=True).stdout
    return np.frombuffer(raw, np.float32).astype(np.float64)


def do_tre(y, src):
    """Mốc trong src khớp nhất với đoạn y: (mẫu, độ giống 0..1)."""
    n = 1 << int(np.ceil(np.log2(len(src) + len(y))))
    c = np.fft.irfft(np.fft.rfft(src, n) * np.conj(np.fft.rfft(y, n)), n)[:len(src) - len(y) + 1]
    e = np.concatenate([[0], np.cumsum(src * src)])
    c = c / (np.sqrt((e[len(y):] - e[:-len(y)]) * (y * y).sum()) + 1e-9)
    i = int(np.argmax(c))
    return i, float(c[i])


def giong(y, src, i, du=int(.03 * SR)):
    """Độ giống cao nhất của y với src quanh mốc i."""
    a, z = max(0, i - du), min(len(src), i + len(y) + du)
    return do_tre(y, src[a:z])[1] if z - a >= len(y) else 0.0


def chon_nguon(mix, nguon):
    """Bản hát giống tiếng video nhất (thử 9 đoạn 2 giây rải đều)."""
    w = 2 * SR
    mau = np.linspace(SR, max(SR, len(mix) - w - SR), 9).astype(int)
    diem = []
    for p in nguon:
        src = doc(p)
        diem.append((np.mean([do_tre(mix[a:a + w], src)[1] for a in mau if len(src) > w]), p, src))
    return max(diem, key=lambda d: d[0])


def so_nhac(mix, src, win=SR, buoc=SR // 2):
    """Lần theo bản hát: trả (độ trễ đầu tiên, [giây có mối nối], [(đầu, cuối) đoạn tiếng không có trong bản hát])."""
    to = np.sqrt(np.median([(mix[a:a + win] ** 2).mean() for a in range(0, len(mix) - win, buoc)]))
    nho = lambda a: np.sqrt((mix[a:a + win] ** 2).mean()) < .25 * to          # gần như im lặng (mờ dần ở đầu, cuối)
    khop = lambda a, l: a + l >= 0 and giong(mix[a:a + win], src, a + l) >= .6
    dau = cur = None
    noi, la = [], []
    for a in range(0, len(mix) - win + 1, buoc):
        if nho(a) or (cur is not None and khop(a, cur)):
            continue
        i, q = do_tre(mix[a:a + win], src)
        moi = i - a
        sau = a + buoc
        if q >= .6 and (sau > len(mix) - win or nho(sau) or khop(sau, moi)):   # độ trễ mới phải giữ được ở cửa sổ kế
            if cur is None:
                dau = moi
            elif abs(moi - cur) > .03 * SR:
                noi.append(a / SR)
            cur = moi
        else:
            t0, t1 = a / SR, (a + win) / SR
            if la and t0 <= la[-1][1]:
                la[-1] = (la[-1][0], t1)
            else:
                la.append((t0, t1))
    # trước khi bản hát bắt đầu: im lặng có điểm tiếng động thì được, ghép nhạc khác vào đầu thì vẫn báo
    vao = max(0, -(dau or 0))
    if vao:
        du = SR // 20
        nho_to = [np.sqrt((mix[i:i + du] ** 2).mean()) < .1 * to for i in range(0, vao - du + 1, du)]
        if nho_to and np.mean(nho_to) > .5:
            la = [(a, z) for a, z in la if z > vao / SR + 1.0]
    return dau, noi, [(a, z) for a, z in la if z - a >= 1.4]                  # một cửa sổ lẻ: tiếng động to át nhạc, bỏ qua


def khung_dung(video):
    raw = subprocess.run(["ffmpeg", "-v", "error", "-i", str(video), "-vf", "scale=160:90,format=gray", "-f", "rawvideo", "-"], capture_output=True, check=True).stdout
    F = np.frombuffer(raw, np.uint8).reshape(-1, 90, 160).astype(np.float32)
    d = np.abs(np.diff(F, axis=0)).mean((1, 2))
    out, i = [], 0
    while i < len(d):
        j = i
        while j < len(d) and d[j] < .12:
            j += 1
        if j - i >= 6:
            out.append((i / 30, (j - i) / 30))
        i = max(j, i + 1)
    return out


def kiem(path):
    """Trả (lỗi, cảnh báo)."""
    f, song, _ = load(path)
    build, err, warn = build_dir(f), [], []
    T = json.loads((build / "timeline.json").read_text(encoding="utf-8"))
    if song.get("audio"):
        mix = doc(build / "mix.wav")
        takes = sorted((build / "takes").glob("*.wav")) if (build / "takes").is_dir() else []
        if not takes:
            warn.append("không còn bản hát gốc trong build/takes: chỉ so được với file mp3 của bài, không biết mp3 có bị cắt nối sẵn hay không")
        _, src, x = chon_nguon(mix, takes or [f.parent / song["audio"]])
        dau, noi, la = so_nhac(mix, x)
        if dau is None:
            err.append(f"nhạc: không khớp bản hát nào (giống nhất {src.name})")
        if noi:
            err.append(f"nhạc bị nối giữa bài ở giây {', '.join(f'{t:.1f}' for t in noi)} (đã chèn, cắt hoặc chép đoạn so với {src.name})")
        for a, z in la:
            err.append(f"giây {a:.1f}-{z:.1f} có tiếng không nằm trong bản hát {src.name}")
        if not err:
            print(f"Nhạc liền mạch: một đoạn của {src.name}, bắt đầu từ giây {dau / SR:.2f}")
    beats = T.get("beats") or []
    if beats:
        b = 60 / T["bpm"]
        le = [round(x, 1) for x, y in zip(beats[1:-2], beats[2:-1]) if abs((y - x) / b - 1) > .1]
        if le:
            warn.append(f"phách dài ngắn thất thường (hình nhún bị vấp) ở giây {le[:10]}")
    video = f.parent / "out" / f"{f.stem}.mp4"
    if video.exists() and video.stat().st_mtime > (build / "timeline.json").stat().st_mtime:
        for a, d in khung_dung(video):
            err.append(f"hình đứng yên {d:.2f}s ở giây {a:.1f}")
    return err, warn


if __name__ == "__main__":
    e, w = kiem(sys.argv[1])
    for x in w:
        print("CẢNH BÁO:", x)
    for x in e:
        print("LỖI:", x)
    print(f"Liền mạch: {len(e)} lỗi, {len(w)} cảnh báo")
    sys.exit(1 if e else 0)
