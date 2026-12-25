#!/usr/bin/env python3
"""python trung_lap.py <song.json>: so bài này với mọi bài khác trong songs/ để tránh video "thay được cho nhau"
(chính sách nội dung không chân thực / lặp lại của YouTube). Ngưỡng là của riêng ta, không phải của YouTube."""
import json, re, sys
from difflib import SequenceMatcher
from pathlib import Path

BRAND = re.compile(r"\b(boo boo (&|and) friends|with boo boo|song)\b", re.I)
STYLE_DEFAULT = "mac-dinh"


def norm(s):
    return re.sub(r"[^a-z' ]+", " ", BRAND.sub(" ", s.lower())).split()


def load(f):
    d = json.loads(Path(f).read_text(encoding="utf-8"))
    by_id, secs = {}, []
    for s in d["sections"]:
        s = by_id[s["use"]] if "use" in s else by_id.setdefault(s.get("id"), s)
        secs.append(s)
    lines = [(s, l) for s in secs for l in s.get("lines", [])]
    texts = [" ".join(norm(l["text"])) for _, l in lines if l.get("text")]
    tri = {tuple(w[i:i + 3]) for w in (t.split() for t in texts) for i in range(len(w) - 2)}
    shots = [json.dumps([l.get("bg", s.get("bg")), l.get("cam"), l.get("act"), l.get("cast")], sort_keys=True) for s, l in lines]
    # khung kể chuyện: từng đoạn là (loại, số câu hát), bỏ tên riêng của đoạn
    shape = [("nghi" if s.get("id") == "turn" else s.get("kind") or "doan", sum(bool(l.get("text")) for l in s.get("lines", []))) for s in secs]
    return dict(lines=set(texts), tri=tri, shots=shots, shape=shape, title=set(norm(d.get("title", ""))),
                bg={l.get("bg", s.get("bg")) for s, l in lines}, bpm=d.get("bpm", 112), key=d.get("key", "C"),
                style=d.get("style", STYLE_DEFAULT))


def compare(a, b):
    return dict(
        cau=len(a["lines"] & b["lines"]),                                   # câu trùng nguyên văn
        cum=len(a["tri"] & b["tri"]) / max(1, len(a["tri"])),              # cụm 3 tiếng của bài này đã có ở bài kia
        khung=SequenceMatcher(None, a["shape"], b["shape"]).ratio(),        # trình tự đoạn
        nen=len(a["bg"] & b["bg"]) / len(a["bg"]),                          # bối cảnh dùng lại
        canh=sum(x in set(b["shots"]) for x in a["shots"]) / len(a["shots"]),  # cảnh cùng nền, cỡ cảnh, động tác, người
        nhac=(a["bpm"] == b["bpm"]) + (a["key"] == b["key"]) + (a["style"] == b["style"]))


LIMIT = dict(cau=0, cum=.10, khung=.60, nen=.50, canh=.15, nhac=1)
NAME = dict(cau="câu trùng", cum="cụm từ trùng", khung="khung bài giống", nen="bối cảnh dùng lại", canh="cảnh quay giống", nhac="nhạc giống (nhịp, giọng, kiểu)")


def main():
    me = Path(sys.argv[1]).resolve()
    a, bad = load(me), 0
    print(f"{'so với':<14}" + "".join(f"{k:>8}" for k in LIMIT))
    for f in sorted(me.parent.parent.glob("*/*.json")):
        if f == me or f.stem != f.parent.name:
            continue
        r = compare(a, load(f))
        over = [k for k in LIMIT if r[k] > LIMIT[k]]
        bad += len(over)
        print(f"{f.stem:<14}" + "".join(f"{r[k]:>8}" if k in ("cau", "nhac") else f"{r[k]:>8.0%}" for k in LIMIT)
              + (f"   <- {', '.join(NAME[k] for k in over)}" if over else ""))
    print("ĐẠT" if not bad else f"CHƯA ĐẠT: {bad} chỗ vượt ngưỡng")
    sys.exit(1 if bad else 0)


if __name__ == "__main__":
    main()
