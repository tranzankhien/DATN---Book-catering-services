"""Sinh so do kien truc tong quan BanquetHub (trang den) ra drawio, svg, png."""
import os, subprocess
from xml.sax.saxutils import escape

OUT = os.path.dirname(os.path.abspath(__file__))
NAME = "kien_truc_tong_quan"
W, H = 2000, 1080
FONT = "Arial"

# (id, x, y, w, h, header, body_lines, header_h)
boxes = [
    ("browser", 680, 130, 620, 120, "TRÌNH DUYỆT WEB", ["React SPA · Khách và nội bộ"], 0),
    ("db", 60, 570, 410, 220, "POSTGRESQL 17", ["Dữ liệu nghiệp vụ", "Flyway V1–V25"], 70),
    ("sepay", 1510, 360, 420, 210, "SEPAY SANDBOX", ["Checkout qua form", "IPN · Truy vấn đối soát"], 70),
    ("gemini", 1510, 620, 420, 190, "GEMINI", ["Gợi ý thực đơn", "Chatbot"], 70),
    ("smtp", 1510, 860, 420, 170, "SMTP", ["OTP · Email đơn tiệc"], 70),
    ("map", 60, 340, 410, 170, "DỊCH VỤ BẢN ĐỒ", ["Mapbox · Photon", "OpenFreeMap"], 70),
]
API = (680, 360, 620, 560)
modules = [
    (720, 520, 260, 86, "Danh mục · Thực đơn"),
    (1000, 520, 260, 86, "Đơn tiệc · Voucher"),
    (720, 630, 260, 86, "Kho · Nhà cung cấp"),
    (1000, 630, 260, 86, "Nhân sự · Tiền lương"),
]
# edges: (points, label, label_xy, dashed)
edges = [
    ([(990, 250), (990, 360)], "REST JSON / JWT", (1010, 312), False),
    ([(680, 680), (470, 680)], "JPA / SQL", (575, 660), False),
    ([(1300, 440), (1510, 440)], "Truy vấn", (1405, 422), False),
    ([(1510, 510), (1300, 510)], "IPN", (1405, 540), False),
    ([(1300, 715), (1510, 715)], "HTTPS", (1405, 697), False),
    ([(1300, 880), (1380, 880), (1380, 960), (1510, 960)], "SMTP", (1445, 942), False),
    ([(1300, 190), (1720, 190), (1720, 360)], "Form thanh toán", (1510, 170), True),
    ([(680, 190), (265, 190), (265, 340)], "Bản đồ", (470, 170), True),
]

# ---------------- SVG ----------------
def t(x, y, s, size=26, bold=False, anchor="middle"):
    w = ' font-weight="bold"' if bold else ""
    return f'<text x="{x}" y="{y}" font-family="{FONT}" font-size="{size}"{w} text-anchor="{anchor}" dominant-baseline="middle" fill="#000">{escape(s)}</text>'

svg = [f'<svg xmlns="http://www.w3.org/2000/svg" width="{W}" height="{H}" viewBox="0 0 {W} {H}">',
       '<defs><marker id="a" viewBox="0 0 20 20" refX="19" refY="10" markerWidth="20" markerHeight="20" markerUnits="userSpaceOnUse" orient="auto">'
       '<path d="M2,3 L19,10 L2,17" fill="none" stroke="#000" stroke-width="2.5"/></marker></defs>',
       f'<rect width="{W}" height="{H}" fill="#fff"/>',
       t(W / 2, 70, "Kiến trúc tổng quan BanquetHub", 40, True)]
for _, x, y, w, h, head, body, hh in boxes:
    svg.append(f'<rect x="{x}" y="{y}" width="{w}" height="{h}" fill="#fff" stroke="#000" stroke-width="2"/>')
    if hh:
        svg.append(f'<line x1="{x}" y1="{y+hh}" x2="{x+w}" y2="{y+hh}" stroke="#000" stroke-width="2"/>')
        svg.append(t(x + w / 2, y + hh / 2, head, 30, True))
        cy0 = y + hh + (h - hh) / 2 - (len(body) - 1) * 20
    else:
        svg.append(t(x + w / 2, y + 42, head, 30, True))
        cy0 = y + 86
    for i, line in enumerate(body):
        svg.append(t(x + w / 2, cy0 + i * 40, line, 28))
ax, ay, aw, ah = API
svg.append(f'<rect x="{ax}" y="{ay}" width="{aw}" height="{ah}" fill="#fff" stroke="#000" stroke-width="3"/>')
svg.append(f'<line x1="{ax}" y1="{ay+70}" x2="{ax+aw}" y2="{ay+70}" stroke="#000" stroke-width="3"/>')
svg.append(t(ax + aw / 2, ay + 35, "SPRING BOOT API", 32, True))
svg.append(t(ax + aw / 2, ay + 120, "Modular Monolith", 32, True))
for x, y, w, h, s in modules:
    svg.append(f'<rect x="{x}" y="{y}" width="{w}" height="{h}" fill="#fff" stroke="#000" stroke-width="1.5"/>')
    svg.append(t(x + w / 2, y + h / 2, s, 24))
svg.append(t(ax + aw / 2, 790, "JWT · Phân quyền · Nghiệp vụ", 28, True))
svg.append(t(ax + aw / 2, 835, "Báo cáo · Tác vụ nền", 28, True))
for pts, label, (lx, ly), dashed in edges:
    d = " ".join(f"{px},{py}" for px, py in pts)
    da = ' stroke-dasharray="10,8"' if dashed else ""
    svg.append(f'<polyline points="{d}" fill="none" stroke="#000" stroke-width="2"{da} marker-end="url(#a)"/>')
    svg.append(t(lx, ly, label, 24, anchor="start" if label == "REST JSON / JWT" else "middle"))
svg.append("</svg>")
svg_path = os.path.join(OUT, NAME + ".svg")
open(svg_path, "w", encoding="utf-8").write("\n".join(svg))

# ---------------- draw.io ----------------
cells, nid = [], [10]
def new_id():
    nid[0] += 1
    return f"c{nid[0]}"
def vtx(x, y, w, h, value, style):
    cells.append(f'<mxCell id="{new_id()}" value="{escape(value, {chr(34): "&quot;"})}" style="{style}" vertex="1" parent="1">'
                 f'<mxGeometry x="{x}" y="{y}" width="{w}" height="{h}" as="geometry"/></mxCell>')
BOX = f"rounded=0;whiteSpace=wrap;html=1;fillColor=#FFFFFF;strokeColor=#000000;fontColor=#000000;fontFamily={FONT};"
TXT = f"text;html=1;align=center;verticalAlign=middle;strokeColor=none;fillColor=none;fontColor=#000000;fontFamily={FONT};"
vtx(0, 40, W, 60, "Kiến trúc tổng quan BanquetHub", TXT + "fontSize=40;fontStyle=1;")
for _, x, y, w, h, head, body, hh in boxes:
    if hh:
        vtx(x, y, w, hh, head, BOX + "strokeWidth=2;fontSize=30;fontStyle=1;")
        vtx(x, y + hh, w, h - hh, "<br>".join(body), BOX + "strokeWidth=2;fontSize=28;")
    else:
        vtx(x, y, w, h, f"<b style='font-size:30px'>{head}</b><br>" + "<br>".join(body), BOX + "strokeWidth=2;fontSize=28;")
vtx(ax, ay, aw, 70, "SPRING BOOT API", BOX + "strokeWidth=3;fontSize=32;fontStyle=1;")
vtx(ax, ay + 70, aw, ah - 70, "", BOX + "strokeWidth=3;")
vtx(ax, ay + 90, aw, 60, "Modular Monolith", TXT + "fontSize=32;fontStyle=1;")
for x, y, w, h, s in modules:
    vtx(x, y, w, h, s, BOX + "strokeWidth=1.5;fontSize=24;")
vtx(ax, 760, aw, 100, "JWT · Phân quyền · Nghiệp vụ<br>Báo cáo · Tác vụ nền", TXT + "fontSize=28;fontStyle=1;")
for pts, label, (lx, ly), dashed in edges:
    (sx, sy), (tx, ty) = pts[0], pts[-1]
    mids = "".join(f'<mxPoint x="{px}" y="{py}"/>' for px, py in pts[1:-1])
    arr = f'<Array as="points">{mids}</Array>' if mids else ""
    st = "endArrow=open;endSize=16;html=1;strokeColor=#000000;strokeWidth=2;rounded=0;" + ("dashed=1;" if dashed else "")
    cells.append(f'<mxCell id="{new_id()}" style="{st}" edge="1" parent="1"><mxGeometry relative="1" as="geometry">'
                 f'<mxPoint x="{sx}" y="{sy}" as="sourcePoint"/><mxPoint x="{tx}" y="{ty}" as="targetPoint"/>{arr}</mxGeometry></mxCell>')
    lw = 200
    lxx = lx if label == "REST JSON / JWT" else lx - lw / 2
    align = "align=left;" if label == "REST JSON / JWT" else ""
    vtx(lxx, ly - 16, lw, 32, label, TXT + "fontSize=24;" + align)
drawio = (f'<?xml version="1.0" encoding="UTF-8"?>\n<mxfile host="Electron"><diagram id="{NAME}" name="{NAME}">'
          f'<mxGraphModel dx="1400" dy="1000" grid="1" gridSize="10" page="1" pageScale="1" pageWidth="{W}" pageHeight="{H}" background="#FFFFFF">'
          f'<root><mxCell id="0"/><mxCell id="1" parent="0"/>{"".join(cells)}</root></mxGraphModel></diagram></mxfile>\n')
open(os.path.join(OUT, NAME + ".drawio"), "w", encoding="utf-8").write(drawio)

# ---------------- PNG (Edge headless) ----------------
html = os.path.join(OUT, "_tmp_render.html")
open(html, "w", encoding="utf-8").write(
    f'<html><body style="margin:0">{open(svg_path, encoding="utf-8").read()}</body></html>')
edge = r"C:\Program Files (x86)\Microsoft\Edge\Application\msedge.exe"
subprocess.run([edge, "--headless", "--disable-gpu", "--hide-scrollbars", "--force-device-scale-factor=2",
                f"--window-size={W},{H}", f"--screenshot={os.path.join(OUT, NAME + '.png')}", "file:///" + html.replace("\\", "/")],
               check=True, timeout=60)
os.remove(html)
print("done")
