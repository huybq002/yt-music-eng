"""Tài liệu đăng cho Shorts: python shorts_doc.py songs/x/x.json
Đọc "shorts_video" (mỗi mục thêm "title", "desc") và khối "publish"; cần out/<bài>_short_N.mp4 đã dựng.
Ghi out/<bài>_shorts.md và ảnh bìa out/<bài>_short_N_cover.jpg."""
import json, subprocess, sys
from pathlib import Path

f = Path(sys.argv[1]).resolve()
song = json.loads(f.read_text(encoding="utf-8"))
out, name, pub = f.parent / "out", f.stem, song["publish"]
md = [f"# Shorts cho: {song['title']}", "",
      "Đăng video dài trước. Sau đó đăng các Short, cách nhau ít nhất một ngày.", "",
      "Cài đặt cho mỗi Short:",
      "- Đối tượng: **Nội dung dành cho trẻ em**.",
      f"- Trong YouTube Studio, mở Short, mục **Video liên quan** (Related video), chọn video dài \"{song['title']}\".",
      "  Mục này cần tài khoản đã mở tính năng nâng cao. Chưa chắc YouTube cho gắn vào video trẻ em: nếu không thấy mục này thì để nguyên,",
      "  chữ trên Short đã ghi tên bài, và xếp video dài vào danh sách phát của kênh.", ""]
for i, s in enumerate(song["shorts_video"], 1):
    v = out / f"{name}_short_{i}.mp4"
    if not v.exists():
        sys.exit(f"thiếu {v.name}: chạy render.cjs --short trước")
    assert len(s["title"]) <= 100, f"tiêu đề Short {i} dài {len(s['title'])} ký tự"
    cover = out / f"{name}_short_{i}_cover.jpg"
    subprocess.run(["ffmpeg", "-v", "error", "-y", "-ss", "1", "-i", str(v), "-frames:v", "1", "-q:v", "3", "-update", "1", str(cover)], check=True)
    md += [f"## Short {i}: `{v.name}`", "", "**Tiêu đề**", "", "```", s["title"], "```", "", "**Mô tả**", "", "```", s["desc"],
           f"Full song: \"{song['title']}\" on the Boo Boo & Friends channel.", "",
           " ".join("#" + h for h in ["Shorts", *pub["hashtags"][:2]]), "```", "", "**Tag**", "", "```",
           ", ".join([*pub["tags"][:6], "boo boo and friends shorts"]), "```", "",
           f"**Ảnh bìa:** `{cover.name}` (chính là khung hình giây đầu, chọn khung này khi đăng).", "", f"![Bìa {i}]({cover.name})", ""]
(out / f"{name}_shorts.md").write_text("\n".join(md), encoding="utf-8")
print("XONG:", out / f"{name}_shorts.md")
