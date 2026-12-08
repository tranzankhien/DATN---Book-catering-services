"""Sinh 3 so do thiet ke giao dien BanquetHub (trang den, theo mau GreenFarm).

Chay: python gen_thiet_ke_giao_dien.py  -> tao drawio/, svg/, png/
"""
import os, subprocess
from xml.sax.saxutils import escape

ROOT = os.path.dirname(os.path.abspath(__file__))
FONT = "Arial"
EDGE = r"C:\Program Files (x86)\Microsoft\Edge\Application\msedge.exe"
NOTE = "Bố cục thiết kế minh họa; không phải ảnh chụp triển khai thực tế"


# Mot khoi: (x, y, w, h, lines, stroke) ; lines = [(text, size, bold), ...]
def B(x, y, w, h, *lines, sw=2.5):
    return (x, y, w, h, list(lines), sw)


def L(text, size=28, bold=False):
    return (text, size, bold)


def H(text, size=30):
    return (text, size, True)


GAP = ("", 14, False)  # dong trong

# ---------------------------------------------------------------- Hinh 1
nav_boxes = [
    B(750, 40, 500, 150, H("BANQUETHUB", 40)),
    B(40, 330, 600, 220, H("KHU KHÁCH"), L("Trang chủ → Món tiệc → Thực đơn mẫu", 26, True),
      L("Tự phối thực đơn • Gợi ý AI", 26, True)),
    B(700, 330, 600, 220, H("TÀI KHOẢN KHÁCH"), L("Đơn đặt tiệc • Thực đơn đã lưu", 26, True),
      L("Kho mã ưu đãi • Hồ sơ", 26, True)),
    B(1360, 330, 600, 220, H("KHU NỘI BỘ"), L("Đăng nhập nội bộ theo vai trò", 26, True),
      L("Quản trị viên • Nhân viên", 26, True)),
    B(40, 760, 600, 300, L("ĐẶT TIỆC", 28), L("Phối thực đơn → Xác nhận đặt tiệc", 26),
      L("Chọn ngày, giờ, ca phục vụ", 26), L("Thanh toán SePay → Kết quả", 26), L("Xác nhận đơn tiệc", 26)),
    B(700, 760, 600, 300, L("QUẢN TRỊ VIÊN", 28), L("Đơn tiệc • Thực đơn • Kho", 26),
      L("Nhà cung cấp • Voucher • Thanh toán", 26), L("Nhân sự • Tiền lương", 26), L("Báo cáo theo quyền", 26)),
    B(1360, 760, 600, 300, L("NHÂN VIÊN", 28), L("Lịch điều phối bếp", 26),
      L("Yêu cầu xuất kho", 26), L("Chấm công • Phiếu lương", 26)),
]
nav_edges = [
    [(1000, 190), (1000, 260), (340, 260), (340, 330)],
    [(1000, 190), (1000, 330)],
    [(1000, 190), (1000, 260), (1660, 260), (1660, 330)],
    [(340, 550), (340, 760)],
    [(1660, 550), (1660, 660), (1000, 660), (1000, 760)],
    [(1660, 550), (1660, 760)],
]

# ---------------------------------------------------------------- Hinh 2
shop_boxes = [
    B(40, 40, 1920, 110, L("Logo BanquetHub    Trang chủ    Món tiệc    Thực đơn mẫu    "
                           "Tự phối thực đơn    Gợi ý AI    Tài khoản", 28)),
    B(40, 200, 400, 900, H("DANH MỤC MÓN"), GAP, L("Tìm món", 28, True), L("Lọc theo danh mục", 28, True),
      L("Tất cả / từng nhóm món", 28, True)),
    B(490, 200, 310, 380, L("Ảnh món", 28), GAP, L("Tên món", 26), L("Giá / phần", 26), L("[ Chọn món ]", 26)),
    B(825, 200, 310, 380, L("Ảnh món", 28), GAP, L("Tên món", 26), L("Giá / phần", 26), L("[ Chọn món ]", 26)),
    B(1160, 200, 310, 380, L("Ảnh món", 28), GAP, L("Tên món", 26), L("Giá / phần", 26), L("[ Chọn món ]", 26)),
    B(1510, 200, 450, 380, H("TÓM TẮT THỰC ĐƠN", 28), GAP, L("Quy mô số bàn", 26), L("Món đã chọn", 26),
      L("Cảnh báo tồn kho", 26), L("Tổng tiền tạm tính", 26), L("[ Tiếp tục đặt tiệc ]", 26, True)),
    B(490, 630, 760, 470, H("XÁC NHẬN ĐẶT TIỆC"), GAP, L("Người đặt tiệc / Người liên hệ", 28, True),
      L("Ngày tiệc • Giờ đón khách", 28, True), L("Chọn ca phục vụ khả dụng", 28, True),
      L("Số bàn • Số khách • Ghi chú", 28, True), L("Thanh toán qua SePay", 28, True)),
    B(1300, 630, 660, 470, H("TỔNG TIỀN TỪ MÁY CHỦ", 28), L("Đơn giá 01 bàn × Số bàn", 28, True),
      L("− Mã ưu đãi", 28, True), GAP, L("Tổng thanh toán (100%)", 28, True), L("[ Xác nhận đặt tiệc ]", 28, True),
      GAP, L("Giữ nguyên liệu 15 phút", 26)),
]

# ---------------------------------------------------------------- Hinh 3
admin_boxes = [
    B(40, 40, 1920, 110, L("BanquetHub Quản trị tiệc    Xem trang khách    Tài liệu API    Tài khoản", 30, True)),
    B(40, 200, 400, 980, H("ĐIỀU HƯỚNG", 28), GAP, L("Tổng quan kho & giá vốn", 24, True),
      L("Thực đơn & công thức", 24, True), L("Nguyên liệu & tồn kho", 24, True), L("Nhập hàng", 24, True),
      L("Xuất kho theo đợt", 24, True), L("Sổ biến động kho", 24, True), L("Nhà cung cấp", 24, True),
      L("Đơn đặt tiệc", 24, True), L("Thanh toán & đối soát", 24, True), L("Nhân sự & Tiền lương", 24, True),
      L("Báo cáo & Phân tích", 24, True), L("Quản lý tài khoản", 24, True)),
    B(490, 200, 345, 160, L("Tổng mặt hàng kho", 26, True)),
    B(860, 200, 345, 160, L("Tồn kho an toàn", 26, True)),
    B(1230, 200, 345, 160, L("Cảnh báo tồn thấp", 26, True)),
    B(1600, 200, 360, 160, L("Tổng giá trị kho", 26, True)),
    B(490, 410, 1470, 140, L("Tìm kiếm    Lọc trạng thái    [ Thêm nguyên liệu mới ]", 28)),
    B(490, 600, 1470, 390, H("DANH SÁCH NGUYÊN LIỆU"), GAP,
      L("Mã    Tên    Đơn vị    Tồn hiện tại    Ngưỡng tối thiểu    Giá vốn bình quân    Trạng thái", 28, True),
      GAP, L("[ Chi tiết ]  •  [ Điều chỉnh tồn kho ]", 28, True)),
    B(490, 1040, 1470, 140, L("Chi tiết: Món dùng nguyên liệu | Lịch sử biến động | "
                              "Điều chỉnh kiểm kê (số lượng ±, lý do)", 28)),
]

DIAGRAMS = [
    ("ui_01_so_do_dieu_huong", 2000, 1110, nav_boxes, nav_edges, None),
    ("ui_02_bo_cuc_phoi_thuc_don_va_dat_tiec", 2000, 1220, shop_boxes, [], NOTE),
    ("ui_03_bo_cuc_quan_tri_kho", 2000, 1280, admin_boxes, [], NOTE),
]


def line_layout(y, h, lines):
    lh = [s * 1.45 for _, s, _ in lines]
    cy = y + (h - sum(lh)) / 2
    out = []
    for (t, s, b), d in zip(lines, lh):
        out.append((t, s, b, cy + d / 2))
        cy += d
    return out


def build(name, W, Hh, boxes, edges, note):
    # SVG
    svg = [f'<svg xmlns="http://www.w3.org/2000/svg" width="{W}" height="{Hh}" viewBox="0 0 {W} {Hh}">',
           '<defs><marker id="a" viewBox="0 0 20 20" refX="19" refY="10" markerWidth="20" markerHeight="20" '
           'markerUnits="userSpaceOnUse" orient="auto"><path d="M1,3 L19,10 L1,17 Z" fill="#000"/></marker></defs>',
           f'<rect width="{W}" height="{Hh}" fill="#fff"/>']
    for x, y, w, h, lines, sw in boxes:
        svg.append(f'<rect x="{x}" y="{y}" width="{w}" height="{h}" fill="#fff" stroke="#000" stroke-width="{sw}"/>')
        for t, s, b, cy in line_layout(y, h, lines):
            if t:
                fw = ' font-weight="bold"' if b else ""
                svg.append(f'<text x="{x + w / 2}" y="{cy}" font-family="{FONT}" font-size="{s}"{fw} '
                           f'text-anchor="middle" dominant-baseline="middle" fill="#000" xml:space="preserve">{escape(t)}</text>')
    for pts in edges:
        d = " ".join(f"{a},{b}" for a, b in pts)
        svg.append(f'<polyline points="{d}" fill="none" stroke="#000" stroke-width="2" marker-end="url(#a)"/>')
    if note:
        svg.append(f'<text x="{W / 2}" y="{Hh - 30}" font-family="{FONT}" font-size="24" text-anchor="middle" '
                   f'dominant-baseline="middle" fill="#000">{escape(note)}</text>')
    svg.append("</svg>")
    svg_s = "\n".join(svg)

    # draw.io
    cells, k = [], 10
    for x, y, w, h, lines, sw in boxes:
        k += 1
        html = "<br>".join(
            (f"<b>{escape(t)}</b>" if b else escape(t)) if t else "" for t, s, b in lines)
        html = f'<div style="font-size:{lines[0][1]}px;line-height:1.45">{html}</div>'
        val = escape(html, {'"': "&quot;"})
        st = (f"rounded=0;whiteSpace=wrap;html=1;fillColor=#FFFFFF;strokeColor=#000000;fontColor=#000000;"
              f"fontFamily={FONT};strokeWidth={sw};")
        cells.append(f'<mxCell id="c{k}" value="{val}" style="{st}" vertex="1" parent="1">'
                     f'<mxGeometry x="{x}" y="{y}" width="{w}" height="{h}" as="geometry"/></mxCell>')
    for pts in edges:
        k += 1
        mids = "".join(f'<mxPoint x="{a}" y="{b}"/>' for a, b in pts[1:-1])
        arr = f'<Array as="points">{mids}</Array>' if mids else ""
        cells.append(f'<mxCell id="c{k}" style="endArrow=block;endFill=1;html=1;strokeColor=#000000;strokeWidth=2;rounded=0;" '
                     f'edge="1" parent="1"><mxGeometry relative="1" as="geometry">'
                     f'<mxPoint x="{pts[0][0]}" y="{pts[0][1]}" as="sourcePoint"/>'
                     f'<mxPoint x="{pts[-1][0]}" y="{pts[-1][1]}" as="targetPoint"/>{arr}</mxGeometry></mxCell>')
    if note:
        k += 1
        cells.append(f'<mxCell id="c{k}" value="{escape(note)}" style="text;html=1;align=center;verticalAlign=middle;'
                     f'fontFamily={FONT};fontSize=24;fontColor=#000000;" vertex="1" parent="1">'
                     f'<mxGeometry x="0" y="{Hh - 50}" width="{W}" height="40" as="geometry"/></mxCell>')
    drawio = (f'<?xml version="1.0" encoding="UTF-8"?>\n<mxfile host="Electron"><diagram id="{name}" name="{name}">'
              f'<mxGraphModel grid="1" gridSize="10" page="1" pageScale="1" pageWidth="{W}" pageHeight="{Hh}" '
              f'background="#FFFFFF"><root><mxCell id="0"/><mxCell id="1" parent="0"/>{"".join(cells)}'
              f'</root></mxGraphModel></diagram></mxfile>\n')

    for sub in ("drawio", "svg", "png"):
        os.makedirs(os.path.join(ROOT, sub), exist_ok=True)
    open(os.path.join(ROOT, "svg", name + ".svg"), "w", encoding="utf-8").write(svg_s)
    open(os.path.join(ROOT, "drawio", name + ".drawio"), "w", encoding="utf-8").write(drawio)
    tmp = os.path.join(ROOT, "_tmp.html")
    open(tmp, "w", encoding="utf-8").write(f'<html><body style="margin:0">{svg_s}</body></html>')
    subprocess.run([EDGE, "--headless", "--disable-gpu", "--hide-scrollbars", "--force-device-scale-factor=2",
                    f"--window-size={W},{Hh}", f"--screenshot={os.path.join(ROOT, 'png', name + '.png')}",
                    "file:///" + tmp.replace("\\", "/")], check=True, timeout=60)
    os.remove(tmp)


for d in DIAGRAMS:
    build(*d)
print("done")
