#!/usr/bin/env python3
"""python prompt.py <song.json> -> prompt-nhac-<tên>.md cạnh song.json: prompt tạo nhạc bằng Gemini/Suno và prompt lấy mốc giờ.
Lời lấy thẳng từ song.json nên khớp từng câu với cảnh. Đổi phong cách: thêm "style" vào song.json."""
import sys

from common import BRANDS, die, load

TAGS = {"dk": "Chorus", "outro": "Outro", "intro": "Intro"}


def lyric_text(lines, intro="Instrumental Intro"):
    out, verse = [], 0
    for i, l in enumerate(lines):
        if i == 0 or l["wipe"]:
            verse += l["kind"] not in TAGS
            # không ghi chú trong ngoặc tròn: Gemini coi đó là lời hát bè
            out.append(f"\n[{intro if l['kind'] == 'intro' and not l['text'] else TAGS.get(l['kind'], f'Verse {verse}')}]")
        if l["text"]:
            out.append(l["text"])
    return "\n".join(out).strip()


def main(path):
    f, song, lines = load(path)
    vi = song.get("lang", "vi") == "vi"
    for t in [song["title"], song.get("style", ""), *(l["text"] for l in lines)]:
        if BRANDS.search(t):
            die(f"có tên thương hiệu của kênh khác: '{t}'")
    lyrics = lyric_text(lines)
    style = song.get("style", "playful and bouncy, ukulele, marimba, hand claps, light drums and round bass")
    music = f"""Create a full-length, original children's song in {'Vietnamese' if vi else 'English'}, titled "{song['title']}".

Style: {style}. {song.get('bpm', 120)} BPM, 4/4, {song.get('key', 'C')} major, steady tempo from start to end.
Vocals: one warm, cheerful young female lead singer{', native Vietnamese with a clear accent' if vi else ''}. Every word must be easy to understand. A small group of children joins in on the chorus.
Melody: very simple, narrow range, easy for a 3-year-old to copy. All verses use the same melody. All choruses use the same melody and are the catchiest part.
Structure: short 4-second intro, then singing starts right away. No long solos, no spoken parts, no fade-out; finish on a clear final note.
Sing the lyrics exactly as written, in this order, one line at a time with a short breath between lines. Do not add, skip, translate or change any words. Words in square brackets are section labels, do not sing them.

Lyrics:
{lyrics}"""
    rows = "\n".join(f"{i}. {l['text'] or '(nhạc không lời)'}" for i, l in enumerate(lines, 1))
    timing = f"""Nghe file nhạc đính kèm và ghi thời điểm bắt đầu hát của từng câu.
Dưới đây là {len(lines)} dòng theo đúng thứ tự. Trả về đúng {len(lines)} dòng, mỗi dòng dạng [mm:ss.xx]lời, trong một khối mã, không giải thích.
- Dòng 1 luôn là [00:00.00]. Dòng nhạc không lời thì chỉ ghi mốc giờ, để trống phần lời.
- Mốc giờ là lúc ca sĩ bật ra tiếng đầu tiên của câu, chính xác tới 0,1 giây, tăng dần.
- Nếu bài hát bỏ sót, thêm hoặc hát khác câu nào thì vẫn trả đủ {len(lines)} dòng, rồi ghi khác biệt bên dưới khối mã.

{rows}"""
    dst = f.parent / f"prompt-nhac-{f.stem}.md"
    dst.write_text(f"# Prompt nhạc: {song['title']}\n\n## 1. Tạo bài hát (Gemini → Tạo nhạc → bản đầy đủ)\n\n```\n{music}\n```\n\n"
                   f"## 2. Lấy mốc giờ (chat Gemini mới, đính kèm MP3)\n\n```\n{timing}\n```\n", encoding="utf-8")
    print(f"XONG: {dst} ({len(lines)} câu, prompt nhạc {len(music)} ký tự)")


if __name__ == "__main__":
    main(sys.argv[1])
