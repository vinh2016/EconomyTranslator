"""Đọc file .xlsx chỉ bằng thư viện chuẩn của Python."""
import posixpath
import re
import zipfile
import xml.etree.ElementTree as ET

M = "{http://schemas.openxmlformats.org/spreadsheetml/2006/main}"
R = "{http://schemas.openxmlformats.org/officeDocument/2006/relationships}"


def _text(node):
    # Bỏ qua phần phiên âm (rPh), chỉ lấy chữ hiển thị trong ô.
    parts = [t.text or "" for t in node.findall(M + "t")]
    parts += [t.text or "" for r in node.findall(M + "r") for t in r.findall(M + "t")]
    return "".join(parts)


def read_xlsx(path):
    """Trả về [(tên sheet, [(số dòng, {cột: chữ})])]."""
    with zipfile.ZipFile(path) as z:
        shared = []
        if "xl/sharedStrings.xml" in z.namelist():
            shared = [_text(si) for si in ET.fromstring(z.read("xl/sharedStrings.xml"))]
        rels = {r.get("Id"): r.get("Target")
                for r in ET.fromstring(z.read("xl/_rels/workbook.xml.rels"))}
        sheets = []
        for s in ET.fromstring(z.read("xl/workbook.xml")).find(M + "sheets"):
            part = posixpath.normpath(posixpath.join("/xl", rels[s.get(R + "id")])).lstrip("/")
            rows = []
            for row in ET.fromstring(z.read(part)).iter(M + "row"):
                cells = {}
                for c in row.findall(M + "c"):
                    v, inline = c.find(M + "v"), c.find(M + "is")
                    if inline is not None:
                        value = _text(inline)
                    elif v is None:
                        continue
                    else:
                        value = shared[int(v.text)] if c.get("t") == "s" else v.text or ""
                    if value.strip():
                        cells[re.match(r"[A-Z]+", c.get("r")).group()] = value
                if cells:
                    rows.append((int(row.get("r")), cells))
            sheets.append((s.get("name"), rows))
        return sheets
