"""Tạo data.js từ data/Phiendich16T.xlsx. Chạy: python tools/build_data.py"""
import json
import sys
from pathlib import Path

from read_xlsx import read_xlsx

ROOT = Path(__file__).resolve().parent.parent
IDS = ["anh-viet", "viet-anh", "tu-vung"]


def clean(s):
    return " ".join(s.split())


def is_english(header):
    return clean(header).lower() in ("tiếng anh", "english")


def is_vietnamese(header):
    return clean(header).lower() in ("tiếng việt", "vietnamese")


def build():
    sheets = read_xlsx(ROOT / "data" / "Phiendich16T.xlsx")
    if len(sheets) != len(IDS):
        sys.exit(f"Cần đúng {len(IDS)} sheet, file có {len(sheets)}.")
    out = []
    for sid, (name, rows) in zip(IDS, sheets):
        en = vi = None
        items = []
        for number, cells in rows:
            if en is None:
                e = [c for c, v in cells.items() if is_english(v)]
                v = [c for c, t in cells.items() if is_vietnamese(t)]
                if e and v:
                    en, vi = e[0], v[0]
                continue
            if en in cells and vi in cells:
                items.append({"en": clean(cells[en]), "vi": clean(cells[vi])})
            else:
                print(f"Bỏ qua {name}, dòng {number}: thiếu tiếng Anh hoặc tiếng Việt")
        if not items:
            sys.exit(f"Sheet {name}: không tìm thấy cột Tiếng Anh / Tiếng Việt.")
        out.append({"id": sid, "name": clean(name), "items": items})
        print(f"{name}: {len(items)} mục")
    text = json.dumps(out, ensure_ascii=False, indent=1)
    (ROOT / "data.js").write_text(
        f"// Tạo tự động bởi tools/build_data.py, đừng sửa tay.\nwindow.SECTIONS = {text};\n",
        encoding="utf-8")


if __name__ == "__main__":
    sys.stdout.reconfigure(encoding="utf-8")
    build()
