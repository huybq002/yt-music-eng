#!/usr/bin/env python3
"""python publish.py <song.json>: từ khối "publish" viết out/<tên>_youtube.md (tiêu đề, mô tả, tag, thumbnail để dán lên YouTube).
Lời bài hát và mốc chương lấy thẳng từ dòng thời gian nên luôn khớp video."""
import json, re, sys
from collections import Counter

from common import BRANDS, build_dir, load

NEED = ("titles", "main_keyword", "hook", "summary", "learn", "tags", "hashtags", "chapters", "cta", "shorts")
SPAM = re.compile(r"\b(free|click here|must watch|sub4sub|viral|100% ?real)\b", re.I)


def tag_len(tags):
    return sum(len(t) + (2 if " " in t else 0) for t in tags) + len(tags) - 1   # tag có dấu cách được tính thêm hai dấu nháy


def parts(f, song):
    """Trả (tiêu đề, mô tả, tag, danh sách lỗi)."""
    p = song.get("publish")
    if not p:
        return None, None, None, ["thiếu khối \"publish\" trong json (xem references/dang-video.md)"]
    miss = [k for k in NEED if not p.get(k)]
    if miss:
        return None, None, None, [f"khối publish thiếu: {', '.join(miss)}"]
    T = json.loads((build_dir(f) / "timeline.json").read_text(encoding="utf-8"))
    L, err = T["lines"], []
    chap, seen, lyr = [], set(), []
    for l in L:
        if l["section"] not in seen:
            seen.add(l["section"])
            if l["text"]:
                lyr.append("")
            name = p["chapters"].get(l["section"])
            if name:
                s = int(l["start"])
                chap.append((s, f"{s // 60}:{s % 60:02d} {name}"))
        if l["text"]:
            lyr.append(l["text"])
    ends = [c[0] for c in chap[1:]] + [int(T["dur"])]
    if len(chap) < 3 or chap[0][0] != 0 or any(b - a[0] < 10 for a, b in zip(chap, ends)):
        err.append("chương cần từ 3 mốc, mốc đầu 0:00, mỗi chương ít nhất 10 giây")
    vi = song.get("lang") != "en"
    lab = ("Bé học được", "Lời bài hát", "Chương") if vi else ("What kids learn", "Lyrics", "Chapters")
    tags_h = " ".join("#" + h for h in p["hashtags"])
    desc = "\n".join([p["hook"], "", p["summary"], "", f"{lab[0]}:", *("• " + x for x in p["learn"]), "", p["cta"], "", f"{lab[2]}:",
                      *(c[1] for c in chap), "", f"{lab[1]}:", *lyr[1:], "", tags_h])
    kw = p["main_keyword"].lower()
    if len(p["titles"]) < 3:
        err.append("cần 3 tiêu đề để chọn")
    for t in p["titles"]:
        if len(t) > 100:
            err.append(f"tiêu đề dài {len(t)} ký tự, tối đa 100: {t}")
        if kw not in t[:60].lower():
            err.append(f"60 ký tự đầu của tiêu đề thiếu từ khóa '{kw}': {t}")
    if kw not in p["hook"].lower():
        err.append("câu mở đầu mô tả thiếu từ khóa chính")
    if len(desc) > 5000:
        err.append(f"mô tả dài {len(desc)} ký tự, tối đa 5000")
    if tag_len(p["tags"]) > 500:
        err.append(f"tag dài {tag_len(p['tags'])} ký tự, tối đa 500")
    if [t for t, n in Counter(t.lower() for t in p["tags"]).items() if n > 1]:
        err.append("tag bị trùng")
    if len(p["hashtags"]) != 3:
        err.append("dùng đúng 3 hashtag")
    for s in [*p["titles"], desc, *p["tags"]]:
        if re.search(r"[<>]", s):
            err.append("YouTube không nhận ký tự < >: " + s[:60])
        if BRANDS.search(s):
            err.append("dùng tên thương hiệu của kênh khác: " + s[:60])
        if SPAM.search(s):
            err.append(f"từ câu khách '{SPAM.search(s)[0]}': " + s[:60])
    return p, desc, tag_len(p["tags"]), err


def thumbs(f, song):
    n = 1 + len(song.get("thumbnail_more", []))
    return [f.parent / "out" / (f.stem + "_thumb" + (f"_{i + 1}" if i else "") + ".jpg") for i in range(n)]


def write(f, song):
    p, desc, tl, err = parts(f, song)
    err += [f"chưa có ảnh {t.name}: chạy render.cjs --thumb" for t in thumbs(f, song) if not t.exists()]
    if len(thumbs(f, song)) < 3:
        err.append("cần 3 thumbnail: thumbnail + 2 mẫu trong thumbnail_more")
    if err:
        return None, err
    sets = [song["thumbnail"], *song.get("thumbnail_more", [])]
    md = [f"# Tài liệu đăng YouTube: {song['title']}", "", f"Video: `{f.stem}.mp4`", "", "## Tiêu đề", "",
          *(f"{i + 1}. {'**Nên dùng.** ' if not i else ''}({len(t)} ký tự)\n\n   ```text\n   {t}\n   ```" for i, t in enumerate(p["titles"])),
          "", f"## Mô tả ({len(desc)}/5000 ký tự)", "", "```text", desc, "```", "", f"## Tag ({tl}/500 ký tự)", "", "```text", ", ".join(p["tags"]), "```", "",
          "## Thumbnail", ""]
    for i, (t, s) in enumerate(zip(thumbs(f, song), sets)):
        md += [f"{i + 1}. {'**Nên dùng.** ' if not i else ''}{s.get('why', '')}", "", f"![Thumbnail {i + 1}]({t.name})", ""]
    md += ["## Video ngắn (Shorts) cắt từ bài", "", *(f"- {x}" for x in p["shorts"]), "",
           "## Cài đặt khi đăng", "", "- Đối tượng: **Nội dung dành cho trẻ em**.", f"- Ngôn ngữ video: {'tiếng Việt' if song.get('lang') != 'en' else 'tiếng Anh'}.",
           "- Danh mục: Giáo dục hoặc Âm nhạc. Thêm vào danh sách phát cùng chủ đề.", "- YouTube hỏi về nội dung AI thì khai đúng: nhạc và giọng hát tạo bằng AI (ACE-Step).",
           "", "## Theo dõi sau khi đăng", "", "- Tỷ lệ nhấp (CTR) thấp hơn mức quen của kênh sau khoảng 48 giờ: đổi sang thumbnail 2, rồi 3. Mỗi lần chỉ đổi một thứ.",
           "- Nhiều người bỏ xem trong 30 giây đầu: vấn đề nằm ở đoạn mở, đổi tiêu đề không chữa được.", "- Tài liệu này giúp video dễ được tìm và bấm vào hơn, không bảo đảm lên xu hướng.", ""]
    o = f.parent / "out" / f"{f.stem}_youtube.md"
    o.write_text("\n".join(md), encoding="utf-8")
    return o, []


if __name__ == "__main__":
    f, song, _ = load(sys.argv[1])
    o, err = write(f, song)
    for e in err:
        print("LỖI:", e)
    if err:
        sys.exit(1)
    print("XONG:", o)
