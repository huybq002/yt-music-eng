#!/usr/bin/env python3
"""python qa.py <song.json>: kiểm tra lời, nhịp cắt, tiếng, hình của out/<tên>.mp4 và xuất contact sheet từ video."""
import json, re, subprocess, sys
from collections import Counter

from common import BRANDS, build_dir, load
from lien_mach import kiem
from publish import write

f, song, lines = load(sys.argv[1])
build, video = build_dir(f), f.parent / "out" / f"{f.stem}.mp4"
T = json.loads((build / "timeline.json").read_text(encoding="utf-8"))
err, warn = [], []
texts = [l["text"] for l in lines if l["text"]]
for s in [song["title"], song.get("logo", ""), *texts]:
    if BRANDS.search(s):
        err.append(f"dùng tên thương hiệu của kênh khác: '{s}'")
for t in texts:
    if len(t.split()) > 10:
        warn.append(f"câu dài {len(t.split())} tiếng, bé khó hát theo: '{t}'")
if not any(n >= 3 for n in Counter(t.lower() for t in texts).values()):
    err.append("không câu nào lặp từ 3 lần: bài thiếu điệp khúc để bé nhớ")
first = next((l["start"] for l in T["lines"] if l["words"]), 99)
if first > 8:
    err.append(f"lời đầu tiên ở giây {first:.1f}, cần trước giây 8")
sang = 0.0                                        # cắt cảnh phải nằm giữa hai câu hát, không xa tiếng hát kế
for l in T["lines"]:
    if T.get("beats") and l["words"]:
        cho = l["words"][0][1] - l["start"]
        if l["start"] < sang - .02:
            err.append(f"cắt cảnh khi đang hát, giây {l['start']:.1f} (trước '{l['text']}')")
        if cho < 0 or cho > 1.2:
            warn.append(f"'{l['text']}': chữ đầu cách lúc đổi cảnh {cho:.1f}s, xem lại mốc giờ")
        sang = l["words"][-1][2]
for l in T["lines"]:
    if l["end"] - l["start"] > 8.1:
        warn.append(f"cảnh '{l['text'] or l['section']}' dài {l['end'] - l['start']:.1f}s, nên đổi cảnh trong 8s")
for a, b in zip(lines, lines[1:]):
    if all(a[k] == b[k] for k in ("bg", "cam", "cast", "act")):
        warn.append(f"hai cảnh liền giống hệt nhau: '{a['text']}' → '{b['text']}'")
if len({l["bg"] for l in lines}) < 3:
    warn.append("dưới 3 nền khác nhau")
if T["dur"] < 60:
    warn.append(f"video {T['dur']:.0f}s: dưới 1 phút, hợp Shorts hơn video dài")
probe = json.loads(subprocess.check_output(["ffprobe", "-v", "error", "-show_entries", "format=duration:stream=codec_type,width,height",
                                            "-of", "json", str(video)]))
dur = float(probe["format"]["duration"])
kinds = {s["codec_type"] for s in probe["streams"]}
if kinds != {"video", "audio"}:
    err.append(f"file thiếu hình hoặc tiếng: {kinds}")
if abs(dur - T["dur"]) > .3:
    err.append(f"video {dur:.1f}s, nhạc {T['dur']:.1f}s: render lại")
log = subprocess.run(["ffmpeg", "-hide_banner", "-i", str(video), "-af", "ebur128", "-vf", "scale=320:-2,blackdetect=d=0.2", "-f", "null", "-"],
                     capture_output=True, text=True).stderr
lufs = float(re.findall(r"I:\s+(-?[\d.]+) LUFS", log)[-1])
if abs(lufs + 14) > 2:
    err.append(f"âm lượng {lufs} LUFS, cần khoảng -14")
if "black_start" in log:
    err.append("có khung hình đen")
if T["draft_voice"]:
    warn.append("tiếng là giọng đọc máy trên nhạc tổng hợp (bản nháp). Thay bằng bài hát thật trước khi đăng")
e, w = kiem(f)                                    # khựng, đứt đoạn: nhạc bị nối giữa bài, phách vấp, hình đứng
err += e
warn += w
_, perr = write(f, song)   # tài liệu đăng là phần bắt buộc của mỗi video
err += ["tài liệu đăng: " + e for e in perr]
tmp = build / "contact"
tmp.mkdir(exist_ok=True)
for old in tmp.glob("*.jpg"):
    old.unlink()
for i, l in enumerate(T["lines"]):
    subprocess.run(["ffmpeg", "-y", "-v", "error", "-ss", f"{(l['start'] + l['end']) / 2:.3f}", "-i", str(video), "-frames:v", "1",
                    "-vf", "scale=480:270", str(tmp / f"{i:04d}.jpg")], check=True)
sheet = f.parent / "out" / f"{f.stem}_contact.jpg"
rows = -(-len(T["lines"]) // 4)
subprocess.run(["ffmpeg", "-y", "-v", "error", "-i", str(tmp / "%04d.jpg"), "-vf", f"tile=4x{rows}", "-frames:v", "1", "-update", "1",
                str(sheet)], check=True)
for w in warn:
    print("CẢNH BÁO:", w)
for e in err:
    print("LỖI:", e)
print(f"{dur:.1f}s · {len(lines)} cảnh · {lufs} LUFS · {len(err)} lỗi, {len(warn)} cảnh báo · xem {sheet}")
sys.exit(1 if err else 0)
