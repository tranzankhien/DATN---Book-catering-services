"""Sinh 4 so do Use Case BanquetHub (trang den, kieu mac dinh draw.io, dong bo nhom & chuc nang con).

Chay: python gen_use_cases.py -> cap nhat drawio/, svg/, png/
"""
import os
import subprocess
from xml.sax.saxutils import escape

ROOT = os.path.dirname(os.path.abspath(__file__))
FONT = "Helvetica, Arial, sans-serif"
EDGE = r"C:\Program Files (x86)\Microsoft\Edge\Application\msedge.exe"


def build_diagram(name, width, height, boundary, groups, actors, links, relations=None, actor_arrows=None):
    relations = relations or []  # (src_id, dst_id, label, mids)
    actor_arrows = actor_arrows or []
    bx, by, bw, bh, btitle = boundary

    # ---------- SVG ----------
    svg = [
        f'<svg xmlns="http://www.w3.org/2000/svg" width="{width}" height="{height}" viewBox="0 0 {width} {height}">',
        '<defs><marker id="extArrow" viewBox="0 0 20 20" refX="19" refY="10" markerWidth="18" markerHeight="18" '
        'markerUnits="userSpaceOnUse" orient="auto"><path d="M2,3 L19,10 L2,17" fill="none" stroke="#000" stroke-width="2.5"/></marker>'
        '<marker id="actArrow" viewBox="0 0 20 20" refX="19" refY="10" markerWidth="18" markerHeight="18" '
        'markerUnits="userSpaceOnUse" orient="auto"><path d="M2,3 L19,10 L2,17 Z" fill="#000" stroke="#000" stroke-width="1.5"/></marker></defs>',
        f'<rect width="{width}" height="{height}" fill="#ffffff"/>',
        f'<rect x="{bx}" y="{by}" width="{bw}" height="{bh}" fill="#ffffff" stroke="#000000" stroke-width="3"/>',
        f'<text x="{bx + bw / 2}" y="{by + 44}" font-family="{FONT}" font-size="34" font-weight="bold" '
        f'text-anchor="middle" fill="#000000">{escape(btitle)}</text>',
    ]

    oval_centers = {}
    for g in groups:
        gx, gy, gw, gh, gtitle, ovals = g["x"], g["y"], g["w"], g["h"], g["title"], g["ovals"]
        svg.append(f'<rect x="{gx}" y="{gy}" width="{gw}" height="{gh}" fill="#ffffff" stroke="#000000" stroke-width="2.2"/>')
        svg.append(
            f'<text x="{gx + gw / 2}" y="{gy + 36}" font-family="{FONT}" font-size="25" font-weight="bold" '
            f'text-anchor="middle" fill="#000000">{escape(gtitle)}</text>'
        )
        for oid, ox, oy, ow, oh, otext in ovals:
            cx, cy = ox + ow / 2, oy + oh / 2
            oval_centers[oid] = (ox, oy, ow, oh, cx, cy)
            svg.append(f'<ellipse cx="{cx}" cy="{cy}" rx="{ow / 2}" ry="{oh / 2}" fill="#ffffff" stroke="#000000" stroke-width="2.2"/>')
            lines = otext.split("\n")
            fsize = 24 if ow >= 360 else 21
            lh = 28 if ow >= 360 else 24
            y0 = cy - (len(lines) - 1) * lh / 2
            for idx, ln in enumerate(lines):
                svg.append(
                    f'<text x="{cx}" y="{y0 + idx * lh}" font-family="{FONT}" font-size="{fsize}" font-weight="bold" '
                    f'text-anchor="middle" dominant-baseline="middle" fill="#000000">{escape(ln)}</text>'
                )

    actor_anchors = {}
    actor_boxes = {}
    for aid, ax, ay, aw, ah, alabel, side in actors:
        actor_boxes[aid] = (ax, ay, aw, ah)
        cx = ax + aw / 2
        head_r = 15
        head_cy = ay + head_r + 2
        neck_y = head_cy + head_r
        hip_y = ay + 66
        arm_y = neck_y + 15
        foot_y = ay + ah
        svg.append(f'<circle cx="{cx}" cy="{head_cy}" r="{head_r}" fill="#ffffff" stroke="#000000" stroke-width="2.5"/>')
        svg.append(f'<line x1="{cx}" y1="{neck_y}" x2="{cx}" y2="{hip_y}" stroke="#000000" stroke-width="2.5"/>')
        svg.append(f'<line x1="{cx - 24}" y1="{arm_y}" x2="{cx + 24}" y2="{arm_y}" stroke="#000000" stroke-width="2.5"/>')
        svg.append(f'<line x1="{cx}" y1="{hip_y}" x2="{cx - 22}" y2="{foot_y}" stroke="#000000" stroke-width="2.5"/>')
        svg.append(f'<line x1="{cx}" y1="{hip_y}" x2="{cx + 22}" y2="{foot_y}" stroke="#000000" stroke-width="2.5"/>')
        svg.append(
            f'<text x="{cx}" y="{foot_y + 30}" font-family="{FONT}" font-size="24" font-weight="bold" '
            f'text-anchor="middle" fill="#000000">{escape(alabel)}</text>'
        )
        px = ax + aw + 8 if side == "left" else ax - 8
        py = arm_y
        actor_anchors[aid] = (px, py, side)

    for item in links:
        aid, oid = item[0], item[1]
        mids = item[2] if len(item) > 2 else []
        px, py, side = actor_anchors[aid]
        ox, oy, ow, oh, cx, cy = oval_centers[oid]
        tx = ox if side == "left" else ox + ow
        pts = [(px, py)] + mids + [(tx, cy)]
        d = " ".join(f"{x},{y}" for x, y in pts)
        svg.append(f'<polyline points="{d}" fill="none" stroke="#000000" stroke-width="2"/>')

    for rel in relations:
        src_id, dst_id, lbl = rel[0], rel[1], rel[2]
        sx, sy, sw, sh, scx, scy = oval_centers[src_id]
        dx, dy, dw, dh, dcx, dcy = oval_centers[dst_id]
        if abs(scx - dcx) < 20:
            x1, y1, x2, y2 = (scx, sy, dcx, dy + dh) if scy > dcy else (scx, sy + sh, dcx, dy)
            ly_off = 6
        elif abs(scy - dcy) < 20:
            x1, y1, x2, y2 = (sx, scy, dx + dw, dcy) if scx > dcx else (sx + sw, scy, dx, dcy)
            ly_off = -10
        else:
            # Diagonal / staggered: connect nearest ellipse sides cleanly
            x1 = sx + 12 if scx > dcx else sx + sw - 12
            y1 = scy - 14 if scy > dcy else scy + 14
            x2 = dx + dw - 12 if scx > dcx else dx + 12
            y2 = dcy + 14 if scy > dcy else dcy - 14
            ly_off = -14
        svg.append(
            f'<line x1="{x1}" y1="{y1}" x2="{x2}" y2="{y2}" stroke="#000000" stroke-width="2" '
            f'stroke-dasharray="8,6" marker-end="url(#extArrow)"/>'
        )
        mx, my = (x1 + x2) / 2, (y1 + y2) / 2
        svg.append(
            f'<rect x="{mx - 46}" y="{my + ly_off - 15}" width="92" height="20" fill="#ffffff" stroke="none"/>'
            f'<text x="{mx}" y="{my + ly_off}" font-family="{FONT}" font-size="19" '
            f'font-weight="bold" text-anchor="middle" fill="#000000">{escape(lbl)}</text>'
        )

    for src_aid, dst_aid in actor_arrows:
        sax, say, saw, sah = actor_boxes[src_aid]
        dax, day, daw, dah = actor_boxes[dst_aid]
        cx = sax + saw / 2
        svg.append(
            f'<line x1="{cx}" y1="{say + sah + 44}" x2="{cx}" y2="{day - 12}" stroke="#000000" '
            f'stroke-width="2.2" marker-end="url(#actArrow)"/>'
        )

    svg.append("</svg>")
    svg_s = "\n".join(svg)

    # ---------- draw.io ----------
    cells = []
    nid = [10]

    def get_id():
        nid[0] += 1
        return f"c{nid[0]}"

    b_style = (
        "rounded=0;whiteSpace=wrap;html=1;fillColor=#ffffff;strokeColor=#000000;strokeWidth=3;"
        "verticalAlign=top;align=center;spacingTop=14;fontSize=34;fontStyle=1;"
        "fontColor=#000000;fontFamily=Helvetica;"
    )
    cells.append(
        f'<mxCell id="{get_id()}" value="{escape(btitle)}" style="{b_style}" vertex="1" parent="1">'
        f'<mxGeometry x="{bx}" y="{by}" width="{bw}" height="{bh}" as="geometry"/></mxCell>'
    )

    g_style = (
        "rounded=0;whiteSpace=wrap;html=1;fillColor=#ffffff;strokeColor=#000000;strokeWidth=2.2;"
        "verticalAlign=top;align=center;spacingTop=10;fontSize=25;fontStyle=1;"
        "fontColor=#000000;fontFamily=Helvetica;"
    )
    oval_cell_ids = {}
    for g in groups:
        cells.append(
            f'<mxCell id="{get_id()}" value="{escape(g["title"])}" style="{g_style}" vertex="1" parent="1">'
            f'<mxGeometry x="{g["x"]}" y="{g["y"]}" width="{g["w"]}" height="{g["h"]}" as="geometry"/></mxCell>'
        )
        for oid, ox, oy, ow, oh, otext in g["ovals"]:
            cid = get_id()
            oval_cell_ids[oid] = cid
            fsize = 24 if ow >= 360 else 21
            o_style = (
                f"ellipse;whiteSpace=wrap;html=1;fillColor=#ffffff;strokeColor=#000000;strokeWidth=2.2;"
                f"fontSize={fsize};fontStyle=1;fontColor=#000000;fontFamily=Helvetica;"
            )
            val = escape(otext.replace("\n", "<br>"), {'"': "&quot;"})
            cells.append(
                f'<mxCell id="{cid}" value="{val}" style="{o_style}" vertex="1" parent="1">'
                f'<mxGeometry x="{ox}" y="{oy}" width="{ow}" height="{oh}" as="geometry"/></mxCell>'
            )

    a_style = (
        "shape=umlActor;verticalLabelPosition=bottom;verticalAlign=top;html=1;outlineConnect=0;"
        "fillColor=#ffffff;strokeColor=#000000;strokeWidth=2.5;fontSize=24;fontStyle=1;"
        "fontColor=#000000;fontFamily=Helvetica;"
    )
    actor_cell_ids = {}
    for aid, ax, ay, aw, ah, alabel, side in actors:
        cid = get_id()
        actor_cell_ids[aid] = cid
        cells.append(
            f'<mxCell id="{cid}" value="{escape(alabel)}" style="{a_style}" vertex="1" parent="1">'
            f'<mxGeometry x="{ax}" y="{ay}" width="{aw}" height="{ah}" as="geometry"/></mxCell>'
        )

    e_style = "endArrow=none;html=1;strokeColor=#000000;strokeWidth=2;rounded=0;"
    for item in links:
        aid, oid = item[0], item[1]
        mids = item[2] if len(item) > 2 else []
        px, py, side = actor_anchors[aid]
        ox, oy, ow, oh, cx, cy = oval_centers[oid]
        tx = ox if side == "left" else ox + ow
        pts_xml = "".join(f'<mxPoint x="{mx}" y="{my}"/>' for mx, my in mids)
        arr_xml = f'<Array as="points">{pts_xml}</Array>' if mids else ""
        cells.append(
            f'<mxCell id="{get_id()}" value="" style="{e_style}" edge="1" parent="1" '
            f'source="{actor_cell_ids[aid]}" target="{oval_cell_ids[oid]}">'
            f'<mxGeometry relative="1" as="geometry">'
            f'<mxPoint x="{px}" y="{py}" as="sourcePoint"/>'
            f'<mxPoint x="{tx}" y="{cy}" as="targetPoint"/>{arr_xml}</mxGeometry></mxCell>'
        )

    ext_style = (
        "endArrow=open;endSize=14;dashed=1;html=1;strokeColor=#000000;strokeWidth=2;rounded=0;"
        "fontSize=20;fontStyle=1;fontColor=#000000;fontFamily=Helvetica;labelBackgroundColor=#ffffff;"
    )
    for rel in relations:
        src_id, dst_id, lbl = rel[0], rel[1], rel[2]
        cells.append(
            f'<mxCell id="{get_id()}" value="{escape(lbl)}" style="{ext_style}" edge="1" parent="1" '
            f'source="{oval_cell_ids[src_id]}" target="{oval_cell_ids[dst_id]}">'
            f'<mxGeometry relative="1" as="geometry"/></mxCell>'
        )

    act_arrow_style = "endArrow=block;endFill=1;endSize=14;html=1;strokeColor=#000000;strokeWidth=2.2;rounded=0;"
    for src_aid, dst_aid in actor_arrows:
        sax, say, saw, sah = actor_boxes[src_aid]
        dax, day, daw, dah = actor_boxes[dst_aid]
        cx = sax + saw / 2
        cells.append(
            f'<mxCell id="{get_id()}" value="" style="{act_arrow_style}" edge="1" parent="1" '
            f'source="{actor_cell_ids[src_aid]}" target="{actor_cell_ids[dst_aid]}">'
            f'<mxGeometry relative="1" as="geometry">'
            f'<mxPoint x="{cx}" y="{say + sah + 44}" as="sourcePoint"/>'
            f'<mxPoint x="{cx}" y="{day - 12}" as="targetPoint"/></mxGeometry></mxCell>'
        )

    drawio_s = (
        f'<?xml version="1.0" encoding="UTF-8"?>\n'
        f'<mxfile host="Electron"><diagram id="{name}" name="{name}">'
        f'<mxGraphModel dx="1400" dy="1000" grid="1" gridSize="10" guides="1" tooltips="1" connect="1" arrows="1" '
        f'fold="1" page="1" pageScale="1" pageWidth="{width}" pageHeight="{height}" math="0" shadow="0" background="#ffffff">'
        f'<root><mxCell id="0"/><mxCell id="1" parent="0"/>{"".join(cells)}</root>'
        f'</mxGraphModel></diagram></mxfile>\n'
    )

    for sub in ("drawio", "svg", "png"):
        os.makedirs(os.path.join(ROOT, sub), exist_ok=True)
    open(os.path.join(ROOT, "svg", name + ".svg"), "w", encoding="utf-8").write(svg_s)
    open(os.path.join(ROOT, "drawio", name + ".drawio"), "w", encoding="utf-8").write(drawio_s)

    tmp = os.path.join(ROOT, "_tmp_uc.html")
    open(tmp, "w", encoding="utf-8").write(f'<html><body style="margin:0">{svg_s}</body></html>')
    subprocess.run(
        [
            EDGE,
            "--headless",
            "--disable-gpu",
            "--hide-scrollbars",
            "--force-device-scale-factor=2",
            f"--window-size={width},{height}",
            f"--screenshot={os.path.join(ROOT, 'png', name + '.png')}",
            "file:///" + tmp.replace("\\", "/"),
        ],
        check=True,
        timeout=60,
    )
    os.remove(tmp)


# ==============================================================================
# 1. uc_overview (Tai khoan so le tren-duoi gon gang, 2 cot ben duoi can doi)
# ==============================================================================
ov_groups = [
    {
        "x": 310, "y": 110, "w": 1140, "h": 240, "title": "Tài khoản",
        "ovals": [
            ("ov_login", 620, 165, 370, 72, "Đăng nhập / Đăng xuất"),
            ("ov_reg", 345, 255, 340, 72, "Đăng ký tài khoản"),
            ("ov_prof", 1075, 255, 340, 72, "Quản lý hồ sơ"),
        ],
    },
    {
        "x": 310, "y": 375, "w": 540, "h": 1365, "title": "Đặt tiệc",
        "ovals": [
            ("ov_dish", 345, 460, 470, 76, "Xem món ăn"),
            ("ov_menu", 345, 600, 470, 76, "Xem thực đơn mẫu"),
            ("ov_build", 345, 740, 470, 76, "Tạo thực đơn"),
            ("ov_bot", 345, 880, 470, 76, "ChatBot"),
            ("ov_book", 345, 1020, 470, 76, "Đặt tiệc trực tuyến"),
            ("ov_voucher", 345, 1160, 470, 76, "Áp dụng Voucher"),
            ("ov_pay", 345, 1300, 470, 76, "Thanh toán trực tuyến"),
            ("ov_track", 345, 1440, 470, 76, "Theo dõi đơn tiệc"),
            ("ov_cancel", 345, 1580, 470, 76, "Hủy đơn"),
        ],
    },
    {
        "x": 910, "y": 375, "w": 540, "h": 385, "title": "Thực hiện tiệc",
        "ovals": [
            ("ov_emp_order", 945, 430, 470, 72, "Xử lý đơn tiệc"),
            ("ov_emp_stock", 945, 512, 470, 72, "Yêu cầu xuất kho"),
            ("ov_emp_att", 945, 594, 470, 72, "Tra cứu chấm công"),
            ("ov_emp_pay", 945, 676, 470, 72, "Tra cứu phiếu lương"),
        ],
    },
    {
        "x": 910, "y": 785, "w": 540, "h": 955, "title": "Quản trị",
        "ovals": [
            ("ov_adm_user", 945, 838, 470, 70, "Quản trị người dùng"),
            ("ov_adm_mail", 945, 918, 470, 70, "Quản trị thông báo"),
            ("ov_adm_menu", 945, 998, 470, 70, "Quản lý món & thực đơn"),
            ("ov_adm_voucher", 945, 1078, 470, 70, "Quản lý Voucher"),
            ("ov_adm_inv", 945, 1158, 470, 70, "Quản lý kho"),
            ("ov_adm_order", 945, 1238, 470, 70, "Quản lý đơn tiệc"),
            ("ov_adm_hr", 945, 1318, 470, 70, "Quản lý nhân sự"),
            ("ov_adm_att", 945, 1398, 470, 70, "Quản lý chấm công"),
            ("ov_adm_sal", 945, 1478, 470, 70, "Quản lý bảng lương"),
            ("ov_adm_exp", 945, 1558, 470, 70, "Quản lý chi phí"),
            ("ov_adm_rep", 945, 1638, 470, 70, "Báo cáo tài chính"),
        ],
    },
]
ov_actors = [
    ("guest", 45, 420, 58, 100, "Khách vãng lai", "left"),
    ("customer", 45, 1240, 58, 100, "Khách hàng", "left"),
    ("employee", 1655, 500, 58, 100, "Nhân viên", "right"),
    ("admin", 1655, 1200, 58, 100, "Quản trị viên", "right"),
]
ov_links = [
    ("guest", "ov_reg"),
    ("guest", "ov_login"),
    ("guest", "ov_dish"),
    ("guest", "ov_menu"),
    ("guest", "ov_build"),
    ("guest", "ov_bot"),
    ("customer", "ov_login", [(285, 1284), (285, 201)]),
    ("customer", "ov_book"),
    ("customer", "ov_voucher"),
    ("customer", "ov_pay"),
    ("customer", "ov_track"),
    ("customer", "ov_cancel"),
    ("employee", "ov_login", [(1475, 544), (1475, 201)]),
    ("employee", "ov_prof", [(1475, 544), (1475, 291)]),
    ("employee", "ov_emp_order"),
    ("employee", "ov_emp_stock"),
    ("employee", "ov_emp_att"),
    ("employee", "ov_emp_pay"),
    ("admin", "ov_login", [(1495, 1244), (1495, 201)]),
    ("admin", "ov_prof", [(1495, 1244), (1495, 291)]),
    ("admin", "ov_adm_user"),
    ("admin", "ov_adm_mail"),
    ("admin", "ov_adm_menu"),
    ("admin", "ov_adm_voucher"),
    ("admin", "ov_adm_inv"),
    ("admin", "ov_adm_order"),
    ("admin", "ov_adm_hr"),
    ("admin", "ov_adm_att"),
    ("admin", "ov_adm_sal"),
    ("admin", "ov_adm_exp"),
    ("admin", "ov_adm_rep"),
]
ov_rels = [("ov_prof", "ov_login", "«extend»")]
build_diagram(
    "uc_overview", 1775, 1815,
    (255, 30, 1270, 1750, "Nền tảng đặt tiệc"),
    ov_groups, ov_actors, ov_links, ov_rels,
    actor_arrows=[("guest", "customer")],
)


# ==============================================================================
# 2. uc_customer (Quan ly ho so song song tren-duoi voi Dang nhap / Dang xuat)
# ==============================================================================
cu_groups = [
    {
        "x": 340, "y": 110, "w": 860, "h": 385, "title": "Tài khoản",
        "ovals": [
            ("cu_reg", 385, 165, 400, 78, "Đăng ký tài khoản"),
            ("cu_verify", 915, 165, 240, 78, "Xác thực email"),
            ("cu_login", 385, 260, 400, 78, "Đăng nhập / Đăng xuất"),
            ("cu_reset", 915, 260, 240, 78, "Đặt lại mật khẩu"),
            ("cu_prof", 385, 390, 400, 78, "Quản lý hồ sơ"),
            ("cu_pwd", 915, 390, 240, 78, "Đổi mật khẩu"),
        ],
    },
    {
        "x": 340, "y": 520, "w": 860, "h": 940, "title": "Đặt tiệc",
        "ovals": [
            ("cu_dish", 385, 580, 400, 78, "Xem món ăn"),
            ("cu_menu", 385, 675, 400, 78, "Xem thực đơn mẫu"),
            ("cu_build", 385, 770, 400, 78, "Tạo thực đơn"),
            ("cu_save", 915, 770, 240, 78, "Lưu thực đơn"),
            ("cu_bot", 385, 865, 400, 78, "ChatBot"),
            ("cu_book", 385, 960, 400, 78, "Đặt tiệc trực tuyến"),
            ("cu_apply_v", 915, 960, 240, 78, "Áp dụng Voucher"),
            ("cu_pay", 385, 1055, 400, 78, "Thanh toán trực tuyến"),
            ("cu_track", 385, 1150, 400, 78, "Theo dõi đơn tiệc"),
            ("cu_cancel", 385, 1245, 400, 78, "Hủy đơn"),
            ("cu_refund", 915, 1245, 240, 78, "Yêu cầu hoàn tiền"),
            ("cu_vouchers", 385, 1340, 400, 78, "Xem kho Voucher"),
        ],
    },
]
cu_actors = [
    ("guest", 60, 595, 58, 100, "Khách vãng lai", "left"),
    ("customer", 60, 1080, 58, 100, "Khách hàng", "left"),
    ("mail", 1365, 210, 58, 100, "SMTP Email", "right"),
    ("gemini", 1365, 860, 58, 100, "Gemini", "right"),
    ("sepay", 1365, 1050, 58, 100, "SePay Sandbox", "right"),
]
cu_links = [
    ("guest", "cu_reg"),
    ("guest", "cu_login"),
    ("guest", "cu_dish"),
    ("guest", "cu_menu"),
    ("guest", "cu_build"),
    ("guest", "cu_bot"),
    ("customer", "cu_login", [(290, 1124), (290, 299)]),
    ("customer", "cu_prof", [(290, 1124), (290, 429)]),
    ("customer", "cu_book"),
    ("customer", "cu_pay"),
    ("customer", "cu_track"),
    ("customer", "cu_cancel"),
    ("customer", "cu_vouchers"),
    ("mail", "cu_verify"),
    ("mail", "cu_reset"),
    ("gemini", "cu_bot"),
    ("sepay", "cu_pay"),
]
cu_rels = [
    ("cu_reg", "cu_verify", "«include»"),
    ("cu_reset", "cu_login", "«extend»"),
    ("cu_prof", "cu_login", "«extend»"),
    ("cu_pwd", "cu_prof", "«extend»"),
    ("cu_save", "cu_build", "«extend»"),
    ("cu_apply_v", "cu_book", "«extend»"),
    ("cu_refund", "cu_cancel", "«extend»"),
]
build_diagram(
    "uc_customer", 1525, 1530,
    (315, 30, 910, 1465, "Nền tảng đặt tiệc"),
    cu_groups, cu_actors, cu_links, cu_rels,
    actor_arrows=[("guest", "customer")],
)


# ==============================================================================
# 3. uc_admin (Tai khoan so le + Quan tri 2 cot can doi)
# ==============================================================================
ad_groups = [
    {
        "x": 310, "y": 110, "w": 1140, "h": 245, "title": "Tài khoản",
        "ovals": [
            ("ad_login", 355, 165, 350, 74, "Đăng nhập / Đăng xuất"),
            ("ad_prof", 785, 260, 290, 74, "Quản lý hồ sơ"),
            ("ad_pwd", 1190, 165, 220, 74, "Đổi mật khẩu"),
        ],
    },
    {
        "x": 310, "y": 380, "w": 550, "h": 910, "title": "Danh mục, Đơn & Kho",
        "ovals": [
            ("ad_users", 350, 445, 470, 74, "Quản trị người dùng"),
            ("ad_dish", 350, 545, 470, 74, "Quản lý món ăn"),
            ("ad_menu", 350, 645, 470, 74, "Quản lý thực đơn"),
            ("ad_voucher", 350, 745, 470, 74, "Quản lý Voucher"),
            ("ad_order", 350, 845, 470, 74, "Quản lý đơn tiệc"),
            ("ad_schedule", 350, 945, 470, 74, "Cấu hình lịch phục vụ"),
            ("ad_inv", 350, 1045, 470, 74, "Quản lý kho (Nhập / Xuất)"),
            ("ad_sup", 350, 1145, 470, 74, "Quản lý nhà cung cấp"),
        ],
    },
    {
        "x": 900, "y": 380, "w": 550, "h": 910, "title": "Thanh toán, Nhân sự & Báo cáo",
        "ovals": [
            ("ad_reconcile", 940, 440, 470, 72, "Đối soát thanh toán"),
            ("ad_sepay", 940, 532, 470, 72, "Tra cứu thanh toán SePay"),
            ("ad_mail_track", 940, 624, 470, 72, "Theo dõi email thông báo"),
            ("ad_mail_retry", 940, 716, 470, 72, "Gửi lại email lỗi"),
            ("ad_hr", 940, 808, 470, 72, "Quản lý nhân sự"),
            ("ad_att", 940, 900, 470, 72, "Quản lý chấm công"),
            ("ad_sal", 940, 992, 470, 72, "Quản lý bảng lương"),
            ("ad_exp", 940, 1084, 470, 72, "Quản lý chi phí"),
            ("ad_rep", 940, 1176, 470, 72, "Báo cáo tài chính"),
        ],
    },
]
ad_actors = [
    ("admin", 45, 645, 58, 100, "Quản trị viên", "left"),
    ("sepay", 1620, 523, 58, 100, "SePay Sandbox", "right"),
    ("mail", 1620, 707, 58, 100, "SMTP Email", "right"),
]
CH_Y = 367
CH_X = 880
BUS = [(285, 689), (285, CH_Y), (CH_X, CH_Y)]
ad_links = [
    ("admin", "ad_login"),
    ("admin", "ad_prof", [(285, 689), (285, 297)]),
    ("admin", "ad_users"),
    ("admin", "ad_dish"),
    ("admin", "ad_menu"),
    ("admin", "ad_voucher"),
    ("admin", "ad_order"),
    ("admin", "ad_schedule"),
    ("admin", "ad_inv"),
    ("admin", "ad_sup"),
    ("admin", "ad_reconcile", BUS + [(CH_X, 476)]),
    ("admin", "ad_sepay", BUS + [(CH_X, 568)]),
    ("admin", "ad_mail_track", BUS + [(CH_X, 660)]),
    ("admin", "ad_mail_retry", BUS + [(CH_X, 752)]),
    ("admin", "ad_hr", BUS + [(CH_X, 844)]),
    ("admin", "ad_att", BUS + [(CH_X, 936)]),
    ("admin", "ad_sal", BUS + [(CH_X, 1028)]),
    ("admin", "ad_exp", BUS + [(CH_X, 1120)]),
    ("admin", "ad_rep", BUS + [(CH_X, 1212)]),
    ("sepay", "ad_sepay"),
    ("mail", "ad_mail_retry"),
]
ad_rels = [
    ("ad_prof", "ad_login", "«extend»"),
    ("ad_pwd", "ad_prof", "«extend»"),
]
build_diagram(
    "uc_admin", 1775, 1360,
    (265, 30, 1230, 1295, "Nền tảng đặt tiệc"),
    ad_groups, ad_actors, ad_links, ad_rels,
)


# ==============================================================================
# 4. uc_employee (Tai khoan so le, 2 nhom bang chieu rong)
# ==============================================================================
em_groups = [
    {
        "x": 340, "y": 110, "w": 840, "h": 245, "title": "Tài khoản",
        "ovals": [
            ("em_login", 370, 165, 315, 74, "Đăng nhập / Đăng xuất"),
            ("em_prof", 745, 260, 230, 74, "Quản lý hồ sơ"),
            ("em_pwd", 965, 165, 195, 74, "Đổi mật khẩu"),
        ],
    },
    {
        "x": 340, "y": 385, "w": 840, "h": 545, "title": "Thực hiện tiệc",
        "ovals": [
            ("em_order", 385, 475, 400, 78, "Xử lý đơn tiệc"),
            ("em_paid", 910, 425, 235, 74, "Xem đơn đã\nthanh toán"),
            ("em_status", 910, 530, 235, 74, "Cập nhật\ntiến độ tiệc"),
            ("em_export", 385, 640, 400, 78, "Yêu cầu xuất kho"),
            ("em_receive", 910, 640, 235, 78, "Xác nhận\nnhận nguyên liệu"),
            ("em_att", 385, 735, 400, 78, "Tra cứu chấm công"),
            ("em_pay", 385, 830, 400, 78, "Tra cứu phiếu lương"),
        ],
    },
]
em_actors = [
    ("employee", 80, 485, 58, 100, "Nhân viên", "left"),
]
em_links = [
    ("employee", "em_login"),
    ("employee", "em_prof"),
    ("employee", "em_order"),
    ("employee", "em_export"),
    ("employee", "em_att"),
    ("employee", "em_pay"),
]
em_rels = [
    ("em_prof", "em_login", "«extend»"),
    ("em_pwd", "em_prof", "«extend»"),
    ("em_order", "em_paid", "«include»"),
    ("em_order", "em_status", "«include»"),
    ("em_receive", "em_export", "«extend»"),
]
build_diagram(
    "uc_employee", 1280, 1000,
    (295, 30, 930, 935, "Nền tảng đặt tiệc"),
    em_groups, em_actors, em_links, em_rels,
)

print("done")
