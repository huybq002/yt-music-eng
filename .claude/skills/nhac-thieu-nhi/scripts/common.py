import json, re, sys
from pathlib import Path

VOICES = {"vi": "vi-VN-HoaiMyNeural", "en": "en-US-AnaNeural"}
# tên thương hiệu của người khác: dùng trong lời, tiêu đề, nhân vật là vi phạm nhãn hiệu/bản quyền
BRANDS = re.compile(r"pinkfong|baby ?shark|cá mập con|bebefinn|cocomelon|babybus|wolfoo|peppa|doo doo", re.I)


def die(msg):
    sys.exit("LỖI: " + msg)


def load(path):
    """Đọc song.json, bung các đoạn lặp {"use": id}; trả về (đường dẫn, bài, danh sách câu)."""
    f = Path(path).resolve()
    if not f.exists():
        die(f"không thấy {f}")
    song = json.loads(f.read_text(encoding="utf-8"))
    by_id, lines = {}, []
    for sec in song["sections"]:
        if "use" in sec:
            if sec["use"] not in by_id:
                die(f"đoạn '{sec['use']}' chưa có mà đã dùng lại")
            sec = {**by_id[sec["use"]], **{k: v for k, v in sec.items() if k != "use"}}
        else:
            by_id[sec["id"]] = sec
        for i, ln in enumerate(sec["lines"]):
            one = {"text": "", "beats": 8, "cast": ["nghe"], "act": "nhay", "cam": "toan", "bg": sec.get("bg", "san_khau"),
                   "kind": sec.get("kind", "doan"), "section": sec["id"], "wipe": i == 0 and bool(lines), **ln}
            if i == 0 and sec.get("card"):
                one["card"] = sec["card"]
            one["act"] = [one["act"]] if isinstance(one["act"], str) else one["act"]
            if one["beats"] % 4:
                die(f"câu '{one['text']}': beats phải chia hết cho 4")
            lines.append(one)
    return f, song, lines


def build_dir(f):
    d = f.parent / "build" / f.stem
    d.mkdir(parents=True, exist_ok=True)
    return d
