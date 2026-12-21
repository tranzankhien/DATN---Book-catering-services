"""Sinh luoc do CSDL day du 41 bang BanquetHub (phong cach trang den giong bao cao mau Bui Van Quoc).

Tao ra:
- drawio/luoc_do_csdl_ngang.drawio
- svg/luoc_do_csdl_ngang.svg
- png/luoc_do_csdl_ngang.png (ban nam ngang ~1.41:1)
- png/luoc_do_csdl_a4_xoay_doc.png (ban xoay 90 do nguoc chieu kim dong ho de chen trang A4 doc)
"""
import os
import re
import subprocess
from xml.sax.saxutils import escape
from PIL import Image

ROOT = os.path.dirname(os.path.abspath(__file__))
DDL_PATH = r"C:\Users\Lenovo\.gemini\antigravity\brain\ea02edc7-07c5-45f4-b531-10f33f52cb2f\scratch\banquethub_schema_for_dbdiagram.sql"
EDGE = r"C:\Program Files (x86)\Microsoft\Edge\Application\msedge.exe"
FONT = "Helvetica, Arial, sans-serif"

# ==============================================================================
# 1. Parse DDL
# ==============================================================================
raw = open(DDL_PATH, encoding="utf-8").read()
tables = {}  # name -> {"cols": [(name, type, is_pk, is_fk, nullable)], "fks": [(col, ref_table, ref_col)]}


def split_top_level(s):
    parts, cur, depth = [], [], 0
    for ch in s:
        if ch == "(":
            depth += 1
        elif ch == ")":
            depth -= 1
        if ch == "," and depth == 0:
            parts.append("".join(cur).strip())
            cur = []
        else:
            cur.append(ch)
    if cur:
        parts.append("".join(cur).strip())
    return parts


for stmt in raw.split(";"):
    st = stmt.strip()
    if not st:
        continue
    m = re.match(r"CREATE\s+TABLE\s+(?:IF\s+NOT\s+EXISTS\s+)?(\w+)\s*\((.*)\)$", st, re.S | re.I)
    if m:
        tname, body = m.group(1).lower(), m.group(2)
        t = tables.setdefault(tname, {"cols": [], "fks": []})
        pk_cols = set()
        fk_cols = {}
        raw_cols = []
        for item in split_top_level(body):
            item_u = item.upper()
            if item_u.startswith(("CONSTRAINT ", "PRIMARY KEY", "FOREIGN KEY", "UNIQUE ", "CHECK ")):
                pm = re.search(r"PRIMARY\s+KEY\s*\(([^)]+)\)", item, re.I)
                if pm:
                    pk_cols.update(c.strip().lower() for c in pm.group(1).split(","))
                fm = re.search(r"FOREIGN\s+KEY\s*\(([^)]+)\)\s*REFERENCES\s+(\w+)\s*\(([^)]+)\)", item, re.I)
                if fm:
                    c = fm.group(1).strip().lower()
                    fk_cols[c] = (fm.group(2).lower(), fm.group(3).strip().lower())
                continue
            cm = re.match(r'^"?(\w+)"?\s+([A-Za-z0-9_]+(?:\s*\([^)]+\))?(?:\s+PRECISION)?)', item, re.I)
            if cm:
                cname = cm.group(1).lower()
                ctype = re.sub(r"\s+", " ", cm.group(2).upper())
                is_pk = "PRIMARY KEY" in item_u
                nullable = "NOT NULL" not in item_u and not is_pk
                rm = re.search(r"REFERENCES\s+(\w+)\s*\(([^)]+)\)", item, re.I)
                if rm:
                    fk_cols[cname] = (rm.group(1).lower(), rm.group(2).strip().lower())
                raw_cols.append([cname, ctype, is_pk, False, nullable])
        for c in raw_cols:
            if c[0] in pk_cols:
                c[2] = True
                c[4] = False
            if c[0] in fk_cols:
                c[3] = True
                t["fks"].append((c[0], fk_cols[c[0]][0], fk_cols[c[0]][1]))
        t["cols"] = raw_cols
        continue

    am = re.match(r"ALTER\s+TABLE\s+(?:IF\s+EXISTS\s+)?(\w+)\s+(.*)$", st, re.S | re.I)
    if am:
        tname, rest = am.group(1).lower(), am.group(2)
        if tname not in tables:
            continue
        t = tables[tname]
        for part in split_top_level(rest):
            ac = re.match(r"ADD\s+(?:COLUMN\s+)?(?:IF\s+NOT\s+EXISTS\s+)?(\w+)\s+([A-Za-z0-9_]+(?:\s*\([^)]+\))?)", part, re.I)
            if ac and not re.match(r"ADD\s+(?:CONSTRAINT|FOREIGN|PRIMARY|UNIQUE|CHECK)\b", part, re.I):
                cname = ac.group(1).lower()
                ctype = re.sub(r"\s+", " ", ac.group(2).upper())
                nullable = "NOT NULL" not in part.upper()
                if not any(c[0] == cname for c in t["cols"]):
                    t["cols"].append([cname, ctype, False, False, nullable])
            fm = re.search(r"FOREIGN\s+KEY\s*\(([^)]+)\)\s*REFERENCES\s+(\w+)\s*\(([^)]+)\)", part, re.I)
            if fm:
                c = fm.group(1).strip().lower()
                rt, rc = fm.group(2).lower(), fm.group(3).strip().lower()
                if not any(x[0] == c for x in t["fks"]):
                    t["fks"].append((c, rt, rc))
                for col in t["cols"]:
                    if col[0] == c:
                        col[3] = True

# Normalize FK flag from fk list + infer implicit *_id FKs where needed
for tname, t in tables.items():
    fk_set = {c for c, _, _ in t["fks"]}
    for col in t["cols"]:
        if col[0] in fk_set:
            col[3] = True

total_cols = sum(len(t["cols"]) for t in tables.values())
total_fks = sum(len(t["fks"]) for t in tables.values())

# ==============================================================================
# 2. Layout in 6 balanced horizontal columns
# ==============================================================================
COLUMNS = [
    ["dish_categories", "dishes", "recipe_items", "menus", "menu_items", "customer_saved_menus", "customer_saved_menu_items"],
    ["ingredients", "suppliers", "stock_receipts", "stock_receipt_items", "supplier_payments"],
    ["stock_adjustments", "stock_movements", "stock_reservations", "stock_reservation_items", "stock_export_batches", "stock_export_batch_items"],
    ["stock_export_requests", "stock_export_request_items", "users", "catering_booking_settings", "order_cancellation_requests"],
    ["orders", "order_items", "order_status_histories", "order_ingredient_consumptions"],
    ["vouchers", "voucher_usages", "payment_transactions", "payment_notification_logs", "email_outbox", "ai_recommendation_usage", "operating_expenses"],
    ["employees", "attendances", "payroll_periods", "payrolls", "payroll_adjustments", "payroll_adjustment_audits", "salary_payments"],
]

CARD_W = 570
COL_GAP = 110
ROW_GAP = 38
HDR_H = 46
ROW_H = 30
PAD_BOT = 10
MARGIN_X = 75
TOP_Y = 150

col_heights = []
boxes = {}  # tname -> (x, y, w, h, col_idx)
col_row_y = {}  # (tname, col_name) -> y_center

for ci, tlist in enumerate(COLUMNS):
    x = MARGIN_X + ci * (CARD_W + COL_GAP)
    y = TOP_Y
    for tname in tlist:
        t = tables[tname]
        h = HDR_H + len(t["cols"]) * ROW_H + PAD_BOT
        boxes[tname] = (x, y, CARD_W, h, ci)
        for ri, (cname, ctype, is_pk, is_fk, nullable) in enumerate(t["cols"]):
            col_row_y[(tname, cname)] = y + HDR_H + ri * ROW_H + ROW_H / 2
        y += h + ROW_GAP
    col_heights.append(y)

W = MARGIN_X * 2 + len(COLUMNS) * CARD_W + (len(COLUMNS) - 1) * COL_GAP
H = max(col_heights) + 70

# ==============================================================================
# 3. Build SVG & draw.io
# ==============================================================================
svg = [
    f'<svg xmlns="http://www.w3.org/2000/svg" width="{W}" height="{H}" viewBox="0 0 {W} {H}">',
    '<defs><marker id="fkArrow" viewBox="0 0 12 12" refX="11" refY="6" markerWidth="10" markerHeight="10" '
    'markerUnits="userSpaceOnUse" orient="auto"><path d="M1,2 L11,6 L1,10" fill="none" stroke="#000" stroke-width="1.6"/></marker></defs>',
    f'<rect width="{W}" height="{H}" fill="#ffffff"/>',
    f'<text x="{W / 2}" y="56" font-family="{FONT}" font-size="46" font-weight="bold" text-anchor="middle" fill="#000000">LƯỢC ĐỒ CƠ SỞ DỮ LIỆU</text>',
    f'<text x="{W / 2}" y="102" font-family="{FONT}" font-size="26" text-anchor="middle" fill="#000000">'
    f'PostgreSQL 17  ·  {len(tables)} bảng nghiệp vụ  ·  {total_cols} cột  ·  {total_fks} khóa ngoại</text>',
]

# Draw orthogonal FK -> PK edges behind/around cards in vertical gutters
# Assign small horizontal gutter offsets so parallel lines don't merge
gutter_used = {}
for tname, t in tables.items():
    if tname not in boxes:
        continue
    sx, sy, sw, sh, sci = boxes[tname]
    for cname, rt, rc in t["fks"]:
        if rt not in boxes:
            continue
        dx, dy, dw, dh, dci = boxes[rt]
        y1 = col_row_y.get((tname, cname), sy + HDR_H / 2)
        y2 = col_row_y.get((rt, rc), dy + HDR_H / 2)
        if sci == dci:
            # Same column: route in left gutter of that column
            gkey = ("L", sci)
            off = gutter_used.get(gkey, 0)
            gutter_used[gkey] = (off + 1) % 6
            gx = sx - 16 - off * 7
            pts = [(sx, y1), (gx, y1), (gx, y2), (dx, y2)]
        elif sci < dci:
            # Target is to the right: exit right edge of source, enter left edge of target
            gkey = ("R", sci)
            off = gutter_used.get(gkey, 0)
            gutter_used[gkey] = (off + 1) % 8
            gx = sx + sw + 18 + off * 8
            pts = [(sx + sw, y1), (gx, y1), (gx, y2), (dx, y2)]
        else:
            # Target is to the left: exit left edge of source, enter right edge of target
            gkey = ("L2", sci)
            off = gutter_used.get(gkey, 0)
            gutter_used[gkey] = (off + 1) % 8
            gx = sx - 18 - off * 8
            pts = [(sx, y1), (gx, y1), (gx, y2), (dx + dw, y2)]
        d = " ".join(f"{px},{py}" for px, py in pts)
        svg.append(f'<polyline points="{d}" fill="none" stroke="#333333" stroke-width="1.2" marker-end="url(#fkArrow)"/>')

# Draw table cards on top (white background masks passing lines cleanly)
cells = []
nid = [10]
def gid():
    nid[0] += 1
    return f"c{nid[0]}"

cells.append(
    f'<mxCell id="{gid()}" value="LƯỢC ĐỒ CƠ SỞ DỮ LIỆU" style="text;html=1;align=center;verticalAlign=middle;'
    f'fontFamily=Helvetica;fontSize=36;fontStyle=1;fontColor=#000000;" vertex="1" parent="1">'
    f'<mxGeometry x="0" y="20" width="{W}" height="48" as="geometry"/></mxCell>'
)
cells.append(
    f'<mxCell id="{gid()}" value="PostgreSQL 17 · {len(tables)} bảng nghiệp vụ · {total_cols} cột · {total_fks} khóa ngoại" '
    f'style="text;html=1;align=center;verticalAlign=middle;fontFamily=Helvetica;fontSize=22;fontColor=#000000;" vertex="1" parent="1">'
    f'<mxGeometry x="0" y="72" width="{W}" height="32" as="geometry"/></mxCell>'
)

table_cell_ids = {}
for tname, (x, y, w, h, ci) in boxes.items():
    t = tables[tname]
    svg.append(f'<rect x="{x}" y="{y}" width="{w}" height="{h}" fill="#ffffff" stroke="#000000" stroke-width="2"/>')
    svg.append(f'<line x1="{x}" y1="{y + HDR_H}" x2="{x + w}" y2="{y + HDR_H}" stroke="#000000" stroke-width="2"/>')
    svg.append(
        f'<text x="{x + w / 2}" y="{y + HDR_H / 2 + 1}" font-family="{FONT}" font-size="25" font-weight="bold" '
        f'text-anchor="middle" dominant-baseline="middle" fill="#000000">{escape(tname)}</text>'
    )
    rows_html = []
    for ri, (cname, ctype, is_pk, is_fk, nullable) in enumerate(t["cols"]):
        ry = y + HDR_H + ri * ROW_H + ROW_H / 2 + 1
        badge = "PK" if is_pk else ("FK" if is_fk else "")
        disp = f"{cname} ?" if nullable else cname
        if badge:
            svg.append(
                f'<text x="{x + 12}" y="{ry}" font-family="{FONT}" font-size="18" font-weight="bold" '
                f'dominant-baseline="middle" fill="#000000">{badge}</text>'
            )
        svg.append(
            f'<text x="{x + 52}" y="{ry}" font-family="{FONT}" font-size="20" '
            f'{"font-weight=\"bold\"" if is_pk else ""} dominant-baseline="middle" fill="#000000">{escape(disp)}</text>'
        )
        svg.append(
            f'<text x="{x + w - 12}" y="{ry}" font-family="{FONT}" font-size="17" text-anchor="end" '
            f'dominant-baseline="middle" fill="#222222">{escape(ctype)}</text>'
        )
        rows_html.append(f"<tr><td><b>{badge}</b></td><td>{escape(disp)}</td><td align='right'>{escape(ctype)}</td></tr>")

    tid = gid()
    table_cell_ids[tname] = tid
    cells.append(
        f'<mxCell id="{tid}" value="{escape(tname)}" style="swimlane;fontStyle=1;align=center;verticalAlign=top;'
        f'childLayout=stackLayout;horizontal=1;startSize={HDR_H};horizontalStack=0;resizeParent=1;resizeParentMax=0;'
        f'resizeLast=0;collapsible=0;marginBottom=0;fillColor=#ffffff;strokeColor=#000000;strokeWidth=2;'
        f'fontFamily=Helvetica;fontSize=24;fontColor=#000000;" vertex="1" parent="1">'
        f'<mxGeometry x="{x}" y="{y}" width="{w}" height="{h}" as="geometry"/></mxCell>'
    )
    for cname, ctype, is_pk, is_fk, nullable in t["cols"]:
        badge = "PK" if is_pk else ("FK" if is_fk else "  ")
        disp = f"{cname} ?" if nullable else cname
        cells.append(
            f'<mxCell id="{gid()}" value="{escape(badge)}   {escape(disp)}   [{escape(ctype)}]" '
            f'style="text;strokeColor=none;fillColor=none;align=left;verticalAlign=middle;spacingLeft=10;'
            f'fontFamily=Helvetica;fontSize=18;fontColor=#000000;{"fontStyle=1;" if is_pk else ""}" '
            f'vertex="1" parent="{tid}"><mxGeometry y="{HDR_H}" width="{w}" height="{ROW_H}" as="geometry"/></mxCell>'
        )

# Footer legend
legend = "PK: khóa chính   ·   FK: khóa ngoại   ·   ?: cột cho phép NULL   ·   Mũi tên đi từ khóa ngoại đến cột được tham chiếu"
svg.append(
    f'<text x="{W / 2}" y="{H - 28}" font-family="{FONT}" font-size="24" text-anchor="middle" fill="#000000">{escape(legend)}</text>'
)
svg.append("</svg>")
svg_s = "\n".join(svg)

drawio_s = (
    f'<?xml version="1.0" encoding="UTF-8"?>\n<mxfile host="Electron"><diagram id="erd_full" name="erd_full">'
    f'<mxGraphModel dx="1400" dy="1000" grid="1" gridSize="10" page="1" pageScale="1" pageWidth="{W}" pageHeight="{H}" '
    f'background="#FFFFFF"><root><mxCell id="0"/><mxCell id="1" parent="0"/>{"".join(cells)}</root>'
    f'</mxGraphModel></diagram></mxfile>\n'
)

for sub in ("drawio", "svg", "png"):
    os.makedirs(os.path.join(ROOT, sub), exist_ok=True)
open(os.path.join(ROOT, "svg", "luoc_do_csdl_ngang.svg"), "w", encoding="utf-8").write(svg_s)
open(os.path.join(ROOT, "drawio", "luoc_do_csdl_ngang.drawio"), "w", encoding="utf-8").write(drawio_s)

tmp = os.path.join(ROOT, "_tmp_erd.html")
open(tmp, "w", encoding="utf-8").write(f'<html><body style="margin:0">{svg_s}</body></html>')
png_ngang = os.path.join(ROOT, "png", "luoc_do_csdl_ngang.png")
subprocess.run(
    [
        EDGE,
        "--headless",
        "--disable-gpu",
        "--hide-scrollbars",
        "--force-device-scale-factor=2",
        f"--window-size={W},{H}",
        f"--screenshot={png_ngang}",
        "file:///" + tmp.replace("\\", "/"),
    ],
    check=True,
    timeout=90,
)
os.remove(tmp)

# Also create 90-degree counterclockwise rotated version for portrait A4 page (matching Bui Van Quoc's report)
im = Image.open(png_ngang)
im_rot = im.rotate(90, expand=True)
im_rot.save(os.path.join(ROOT, "png", "luoc_do_csdl_a4_xoay_doc.png"))

print(f"done: W={W}, H={H}, tables={len(tables)}, cols={total_cols}, fks={total_fks}")
