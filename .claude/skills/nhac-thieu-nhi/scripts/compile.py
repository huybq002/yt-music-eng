#!/usr/bin/env python3
"""Ghép nhiều bài thành tuyển tập: python compile.py out.mp4 bai1.mp4 bai2.mp4 ... [--minutes 30]
In sẵn mốc chương để dán vào mô tả. --minutes: lặp danh sách (thứ tự xoay vòng) cho tới khi đủ số phút."""
import argparse, json, subprocess, tempfile
from pathlib import Path

ap = argparse.ArgumentParser()
ap.add_argument("out"); ap.add_argument("videos", nargs="+"); ap.add_argument("--minutes", type=float, default=0)
a = ap.parse_args()
info = {}
for v in a.videos:
    p = json.loads(subprocess.check_output(["ffprobe", "-v", "error", "-show_entries", "format=duration:stream=codec_name,width,height,r_frame_rate,sample_rate",
                                            "-of", "json", v]))
    info[v] = float(p["format"]["duration"]), str(p["streams"])
if len({s for _, s in info.values()}) > 1:
    raise SystemExit("LỖI: các video khác cỡ/codec, chỉ ghép video do render.cjs xuất ra")
order, total, k = list(a.videos), sum(info[v][0] for v in a.videos), 0
while total < a.minutes * 60:
    k += 1
    turn = a.videos[k % len(a.videos):] + a.videos[:k % len(a.videos)]
    order += turn
    total += sum(info[v][0] for v in turn)
if k:
    print(f"CẢNH BÁO: mỗi bài lặp {k + 1} lần. Tuyển tập lặp nhiều dễ bị YouTube coi là nội dung lặp lại; nên có thêm bài mới.")


def title(v):
    song = Path(v).resolve().parent.parent / (Path(v).stem + ".json")
    return json.loads(song.read_text(encoding="utf-8"))["title"] if song.exists() else Path(v).stem


with tempfile.NamedTemporaryFile("w", suffix=".txt", encoding="utf-8") as lst:
    for v in order:
        lst.write("file '%s'\n" % str(Path(v).resolve()).replace("'", "'\\''"))
    lst.flush()
    subprocess.run(["ffmpeg", "-y", "-v", "error", "-f", "concat", "-safe", "0", "-i", lst.name, "-c", "copy", "-movflags", "+faststart", a.out], check=True)
t = 0
for v in order:
    print(f"{int(t // 3600):02d}:{int(t % 3600 // 60):02d}:{int(t % 60):02d} {title(v)}")
    t += info[v][0]
print(f"XONG: {a.out} ({t / 60:.1f} phút)")
