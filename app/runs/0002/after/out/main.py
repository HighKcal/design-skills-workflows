import json
import math
import os
import tempfile
from collections import Counter
from pathlib import Path

import cairo
import gi

gi.require_version("Gtk", "4.0")
gi.require_version("Gdk", "4.0")
gi.require_version("Graphene", "1.0")
from gi.repository import Gdk, GLib, Graphene, Gtk


PLAN = dict(zip((r + c for r in "ABC" for c in "1234"),
                (24, 17, 71, 24, 17, 31, 31, 71, 24, 71, 17, 24)))
SEWN = frozenset(("A1", "A4", "B2", "C1", "C4"))
FABRICS = {
    17: ("쪽달", "곧은 변 왼쪽"),
    71: ("쪽달", "곧은 변 오른쪽"),
    31: ("겨자별", "쪽빛 마름모"),
    24: ("살구꽃", "하얀 꽃잎 네 장"),
}
FILE = Path(GLib.get_user_data_dir()) / "quilt-workbench" / "progress.json"


def load_steps():
    try:
        steps = json.loads(FILE.read_text(encoding="utf-8"))["placements"]
        if not isinstance(steps, list) or not all(
                isinstance(pos, str) and pos in PLAN and pos not in SEWN for pos in steps):
            raise ValueError()
        if len(set(steps)) != len(steps):
            raise ValueError()
        return steps, False
    except FileNotFoundError:
        return [], False
    except (OSError, TypeError, ValueError, KeyError):
        return [], True


def write_steps(steps, preserve):
    FILE.parent.mkdir(parents=True, exist_ok=True)
    tmp = None
    try:
        with tempfile.NamedTemporaryFile(mode="w", dir=FILE.parent, delete=False,
                                         encoding="utf-8") as stream:
            tmp = Path(stream.name)
            json.dump({"placements": steps}, stream)
            stream.flush()
            os.fsync(stream.fileno())
        if preserve and FILE.exists():
            with tempfile.NamedTemporaryFile(prefix="previous-", dir=FILE.parent,
                                             delete=False) as backup:
                backup.write(FILE.read_bytes())
        os.replace(tmp, FILE)
    finally:
        if tmp is not None:
            tmp.unlink(missing_ok=True)


CSS = """
window, headerbar { background: #f8f5ed; color: #243452; }
headerbar {
    min-height: 52px;
    padding: 0 12px;
    box-shadow: none;
    border: none;
    border-bottom: 1px solid #dcd8cd;
}
.big headerbar { min-height: 58px; padding: 0 22px; }
.brand { font-size: 1.34rem; font-weight: 800; }
.big .brand { font-size: 1.6rem; }
.count { font-size: 1.1rem; font-weight: 800; }
.saved { color: #476960; font-weight: 600; }
.body { margin: 14px 20px 16px; }
.big .body { margin: 18px 28px 20px; }
.section { margin-bottom: 10px; }
.big .section { margin-bottom: 12px; }
.left { margin-right: 12px; }
.right { margin-left: 12px; }
.big .left { margin-right: 15px; }
.big .right { margin-left: 15px; }
.title { font-size: 1.27rem; font-weight: 800; }
.big .title { font-size: 1.55rem; }
.hint { font-size: 1rem; color: #526073; font-weight: 500; }
.big .hint, .big .count { font-size: 1.2rem; }
button.tile, button.fabric {
    background: none;
    box-shadow: none;
    border: none;
    padding: 0;
    min-height: 0;
    min-width: 0;
    color: #1a2f4d;
    opacity: 1;
    outline-offset: -4px;
    border-radius: 5px;
}
button.tile:focus-visible, button.fabric:focus-visible {
    outline: 3px solid #0b686a;
}
button.tile:hover:not(:disabled) { box-shadow: 0 0 0 2px #9b552e; }
button.tile:active:not(:disabled) { opacity: 0.86; }
.code { font-weight: 800; font-size: 1.01rem; padding: 0 0 7px; }
.big .code { font-size: 1.24rem; padding-bottom: 12px; }
.dark .code { color: #fff9e9; }
button.fabric {
    background: #fffcf5;
    border: 1px solid #d8d4c9;
    padding: 6px 13px 6px 8px;
    border-radius: 10px;
}
.big button.fabric { padding: 6px 19px 6px 12px; }
button.fabric:hover:not(:disabled) { background: #fffbeb; border-color: #445c78; }
button.fabric:active:not(:disabled) { background: #f3ead4; }
button.fabric.out { background: #f0ede5; color: #64645e; border-color: #e2ddd1; }
button.fabric.bad { border-color: #b94826; box-shadow: inset 0 0 0 1px #b94826; background: #fcebe2; }
button.fabric.match { border-color: #236a5e; box-shadow: inset 0 0 0 1px #236a5e; }
.name { font-size: 1.16rem; font-weight: 800; }
.big .name { font-size: 1.48rem; }
.number { font-size: 1.24rem; font-weight: 800; }
.big .number { font-size: 1.58rem; }
.footer {
    margin-top: 15px;
    padding: 12px 14px;
    background: #e9edf1;
    border-radius: 12px;
}
.big .footer { margin-top: 19px; padding: 12px 20px; }
.footer.done { background: #e1eee5; }
.footer.error { background: #fae5d8; }
.footer.error .name { color: #963817; }
button.undo, button.retry {
    min-height: 36px;
    background: #243e60;
    color: #fffcf5;
    padding: 2px 14px;
    border: none;
    box-shadow: none;
    border-radius: 8px;
    font-size: 1.04rem;
    font-weight: bold;
    outline-offset: -4px;
}
.big button.undo { min-height: 45px; font-size: 1.2rem; }
button.undo:hover { background: #345579; }
button.undo:disabled { color: #687587; background: #d9dfe6; }
button.retry { background: #984522; min-height: 28px; }
"""


def color(cr, hex_value, alpha=1):
    cr.set_source_rgba(*(int(hex_value[i:i + 2], 16) / 255 for i in (0, 2, 4)), alpha)


def rounded(cr, x, y, w, h, radius):
    cr.new_sub_path()
    for i, (cx, cy) in enumerate(((x + w - radius, y + radius),
                                  (x + w - radius, y + h - radius),
                                  (x + radius, y + h - radius),
                                  (x + radius, y + radius))):
        cr.arc(cx, cy, radius, (i - 1) * math.pi / 2, i * math.pi / 2)
    cr.close_path()


def stitch(cr, stroke, width, dash):
    cr.set_line_width(width)
    cr.set_dash(dash)
    cr.set_line_cap(cairo.LINE_CAP_ROUND)
    color(cr, *stroke)
    cr.stroke()
    cr.set_dash([])


def patch(cr, w, h, number, on_board=False, placed=False, selected=False):
    """Draw a complete fabric or a lighter placement guide with the same grain."""
    unit = min(w, h)
    guide = on_board and not placed
    moon = number in (17, 71)
    if moon:
        cloth = "aebfd4" if guide else "233e68"
        ink = "fff3d2"
    elif number == 31:
        cloth = "f4dc9e" if guide else "e5b34b"
        ink = "536782" if guide else "233e68"
    else:
        cloth, ink = "f3a882", "fffdf4"
    cr.save()
    rounded(cr, 0, 0, w, h, 4 if on_board else 6)
    cr.clip()
    color(cr, cloth)
    cr.paint()
    cy = h * (.406 if on_board else .5)
    size = min(h * (.31 if on_board else .397), w * .425)
    if moon:
        cr.save()
        if number == 71:
            cr.translate(w, 0)
            cr.scale(-1, 1)
        cr.arc(0, cy, size, -math.pi / 2, math.pi / 2)
        color(cr, ink)
        cr.fill()
        cr.arc(0, cy, size * .88, -math.pi / 2, math.pi / 2)
        stitch(cr, ("ac8758", .70), .92, [2, 3])
        cr.restore()
    elif number == 31:
        for scale in (1, .79):
            cr.move_to(w / 2, cy - size * scale)
            cr.line_to(w / 2 + size * scale * .84, cy)
            cr.line_to(w / 2, cy + size * scale)
            cr.line_to(w / 2 - size * scale * .84, cy)
            cr.close_path()
            if scale == 1:
                color(cr, ink)
                cr.fill()
            else:
                stitch(cr, ("ffecb6", .9), 1, [2, 3])
    else:
        cr.save()
        cr.translate(w / 2, cy)
        cr.rotate(math.pi / 4)
        for i in range(4):
            cr.move_to(0, 0)
            cr.curve_to(-size * .95, -size * 1.39, size * .95, -size * 1.39, 0, 0)
            color(cr, ink)
            cr.fill()
            cr.move_to(0, -size * .18)
            cr.line_to(0, -size * .78)
            stitch(cr, ("d78463", .75), 1, [2, 3])
            cr.rotate(math.pi / 2)
        cr.restore()
    # Fine warp and weft, then a thread around the edge.
    for i in range(1, int(max(w, h)), 3):
        cr.move_to(i + .5, 0)
        cr.line_to(i + .5, h)
        cr.move_to(0, i + .5)
        cr.line_to(w, i + .5)
    stitch(cr, ("ffffff", .085), .72, [])
    for i in range(1, int(h), 4):
        cr.move_to(0, i + .5)
        cr.line_to(w, i + .5)
    stitch(cr, ("292443", .055), .82, [])
    inset = max(3, unit * .036)
    rounded(cr, inset, inset, w - 2 * inset, h - 2 * inset, 3)
    stitch(cr, ("324660", .8) if guide else ("fff6dd", .84),
           1.38 if guide else 1, [4, 4] if guide else [2, 3])
    if on_board and placed:
        r = max(9, unit * .084)
        y = r + inset + 4
        cx = y if number == 71 else w - y
        cr.arc(cx, y, r, 0, math.tau)
        color(cr, "fffcf0")
        cr.fill()
        cr.move_to(cx - r * .48, y)
        cr.line_to(cx - r * .13, y + r * .33)
        cr.line_to(cx + r * .46, y - r * .35)
        stitch(cr, ("1c554e", 1), max(2, r * .21), [])
    if selected:
        rounded(cr, 3, 3, w - 6, h - 6, 3)
        stitch(cr, ("fff9ed", 1), 6, [])
        rounded(cr, 2, 2, w - 4, h - 4, 3)
        stitch(cr, ("ac431d", 1), 4, [])
    cr.restore()


def add_style(widget, name, enabled=True):
    if enabled:
        widget.add_css_class(name)
    else:
        widget.remove_css_class(name)
    return widget


def text(value, style, expand=False, align=0):
    return add_style(Gtk.Label(label=value, xalign=align, hexpand=expand), style)


class Artwork(Gtk.Widget):
    """Keep Cairo rendering independent of the PyGObject Cairo bridge."""
    def __init__(self, width, height, painter, flexible=False):
        super().__init__()
        self.natural_width = width
        self.minimum_width = 44 if flexible else width
        self.minimum_height = height
        self.painter = painter
        self.flexible = flexible
        self.set_can_target(False)

    def do_measure(self, orientation, for_size):
        if orientation == Gtk.Orientation.HORIZONTAL:
            return self.minimum_width, self.natural_width, -1, -1
        return self.minimum_height, self.minimum_height, -1, -1

    def set_content_width(self, width):
        if width != self.natural_width:
            self.natural_width = width
            self.queue_resize()

    def do_snapshot(self, snapshot):
        area_w, area_h = self.get_width(), self.get_height()
        w, h = area_w, area_h
        if self.flexible:
            w = h = min(w, h)
        if w < 1 or h < 1:
            return
        scale = self.get_scale_factor()
        surface = cairo.ImageSurface(cairo.FORMAT_ARGB32, w * scale, h * scale)
        cr = cairo.Context(surface)
        cr.scale(scale, scale)
        self.painter(self, cr, w, h)
        surface.flush()
        data = GLib.Bytes.new(bytes(surface.get_data()))
        texture = Gdk.MemoryTexture.new(
            w * scale, h * scale, Gdk.MemoryFormat.B8G8R8A8_PREMULTIPLIED,
            data, surface.get_stride())
        bounds = Graphene.Rect()
        bounds.init((area_w - w) / 2, (area_h - h) / 2, w, h)
        snapshot.append_texture(texture, bounds)


def logo(_, cr, w, h):
    cr.translate((w - 30) / 2, (h - 30) / 2)
    for i, fill in enumerate(("25456c", "ee9e79", "e2af49", "25456c")):
        cr.save()
        cr.translate((i % 2) * 16, (i // 2) * 16)
        rounded(cr, 0, 0, 14, 14, 2)
        color(cr, fill)
        cr.fill()
        cr.arc(14 if i % 2 == 0 else 0, 7, 5,
               math.pi / 2 if i % 2 == 0 else -math.pi / 2,
               1.5 * math.pi if i % 2 == 0 else math.pi / 2)
        color(cr, "fff1cf")
        cr.fill()
        cr.restore()


def describe(button, value):
    button.set_tooltip_text(value)
    button.update_property([Gtk.AccessibleProperty.LABEL], [value])


class Workbench:
    def __init__(self, app):
        self.steps, self.unreadable = load_steps()
        self.selected = self.wrong = self.last = None
        self.cells, self.cards = {}, {}
        self.preview = None
        self.window = Gtk.ApplicationWindow(application=app, title="작업대의 퀼트",
                                            default_width=1000, default_height=700)
        sheet = Gtk.CssProvider()
        sheet.load_from_data(CSS.encode())
        Gtk.StyleContext.add_provider_for_display(self.window.get_display(), sheet,
                                                  Gtk.STYLE_PROVIDER_PRIORITY_APPLICATION)
        self.header()
        body = add_style(Gtk.Box(orientation=Gtk.Orientation.VERTICAL), "body")
        self.window.set_child(body)
        columns = Gtk.Grid(column_homogeneous=True, vexpand=True)
        body.append(columns)
        self.left_count = self.heading(columns, "배치도", "left", 0, 3)
        self.right_count = self.heading(columns, "천 바구니", "right", 3, 2)
        self.board(columns)
        self.basket(columns)
        self.feedback(body)
        keys = Gtk.EventControllerKey()
        keys.connect("key-pressed", self.on_key)
        self.window.add_controller(keys)
        self.window.connect("realize", lambda window:
                            window.get_surface().connect("layout", self.on_size))
        self.refresh()
        self.window.present()

    def header(self):
        bar = Gtk.HeaderBar()
        self.window.set_titlebar(bar)
        brand = Gtk.Box(spacing=10)
        brand.append(Artwork(30, 30, logo))
        brand.append(text("작업대의 퀼트", "brand"))
        bar.pack_start(brand)
        progress = Gtk.Box(spacing=10)
        self.gauge = Artwork(120, 10, self.paint_progress)
        self.completed = text("", "count")
        progress.append(self.gauge)
        progress.append(self.completed)
        bar.set_title_widget(progress)
        self.save_info = text("저장 기록 확인 필요" if self.unreadable else "자동 저장", "saved")
        self.retry = add_style(Gtk.Button(label="다시 저장", visible=False), "retry")
        self.retry.connect("clicked", lambda *_: self.save())
        bar.pack_end(self.save_info)
        bar.pack_end(self.retry)

    def paint_progress(self, _, cr, width, height):
        for i in range(12):
            rounded(cr, i * width / 12, (height - 9) / 2, width / 12 - 2, 9, 2)
            color(cr, "27675d" if i < len(SEWN) + len(self.steps) else "d4d7cf")
            cr.fill()

    def heading(self, columns, title, side, col, span):
        box = add_style(add_style(Gtk.Box(spacing=8), side), "section")
        box.append(text(title, "title", expand=True))
        label = text("", "hint")
        box.append(label)
        columns.attach(box, col, 0, span, 1)
        return label

    def board(self, columns):
        grid = add_style(Gtk.Grid(column_spacing=3, row_spacing=3, vexpand=True,
                                  column_homogeneous=True, row_homogeneous=True), "left")
        columns.attach(grid, 0, 1, 3, 1)
        for index, (pos, number) in enumerate(PLAN.items()):
            btn = add_style(Gtk.Button(hexpand=True, vexpand=True), "tile")
            overlay = Gtk.Overlay()
            area = Artwork(76, 87, lambda _, cr, w, h, p=pos, n=number:
                           patch(cr, w, h, n, True, self.placed(p), p == self.selected))
            overlay.set_child(area)
            caption = text(f"{pos}  ·  {number}번", "code", align=.5)
            caption.set_valign(Gtk.Align.END)
            caption.set_can_target(False)
            overlay.add_overlay(caption)
            overlay.set_measure_overlay(caption, True)
            btn.set_child(overlay)
            btn.connect("clicked", self.select, pos)
            self.cells[pos] = (btn, area)
            grid.attach(btn, index % 4, index // 4, 1, 1)

    def basket(self, columns):
        grid = add_style(Gtk.Box(orientation=Gtk.Orientation.VERTICAL,
                                 homogeneous=True, spacing=8), "right")
        columns.attach(grid, 3, 1, 2, 1)
        for number, (name, detail) in FABRICS.items():
            btn = add_style(Gtk.Button(vexpand=True), "fabric")
            box = Gtk.Box(spacing=12)
            swatch = Artwork(54, 44, lambda _, cr, w, h, n=number: patch(cr, w, h, n),
                             flexible=True)
            box.append(swatch)
            labels = Gtk.Box(orientation=Gtk.Orientation.VERTICAL, valign=Gtk.Align.CENTER,
                             spacing=2, hexpand=True)
            labels.append(text(f"{number}번 {name}", "name"))
            labels.append(text(detail, "hint"))
            box.append(labels)
            count = text("", "number")
            box.append(count)
            btn.set_child(box)
            btn.connect("clicked", self.place, number)
            self.cards[number] = (btn, count, swatch)
            grid.append(btn)

    def feedback(self, body):
        self.footer = add_style(Gtk.Box(spacing=14), "footer")
        body.append(self.footer)
        self.image = Artwork(48, 48, self.paint_detail)
        self.image.set_valign(Gtk.Align.CENTER)
        self.footer.append(self.image)
        info = Gtk.Box(orientation=Gtk.Orientation.VERTICAL, spacing=3,
                       valign=Gtk.Align.CENTER, hexpand=True)
        self.message, self.detail = text("", "name"), text("", "hint")
        info.append(self.message)
        info.append(self.detail)
        self.footer.append(info)
        self.undo = add_style(Gtk.Button(valign=Gtk.Align.CENTER), "undo")
        self.undo.connect("clicked", self.rewind)
        self.footer.append(self.undo)

    def paint_detail(self, _, cr, width, height):
        if self.preview:
            patch(cr, width, height, self.preview)
        else:
            for i, n in enumerate((24, 17, 71, 31)):
                cr.save()
                cr.translate((i % 2) * 25, (i // 2) * 25)
                patch(cr, 23, 23, n)
                cr.restore()

    def on_size(self, surface, width, height):
        large = width >= 1050 and height >= 700
        add_style(self.window, "big", large)
        side = max(50, min(115, round((height - (265 if large else 239)) / 4 - 15),
                           round(width * .087)))
        for _, _, swatch in self.cards.values():
            swatch.set_content_width(side)

    def on_key(self, controller, key, code, state):
        if key == Gdk.KEY_Escape and self.selected:
            pos = self.selected
            self.select(None, pos)
            self.cells[pos][0].grab_focus()
            return True
        if (key in (Gdk.KEY_z, Gdk.KEY_Z) and state & Gdk.ModifierType.CONTROL_MASK
                and not state & (Gdk.ModifierType.SHIFT_MASK | Gdk.ModifierType.ALT_MASK)):
            self.rewind()
            return True
        return False

    def placed(self, pos):
        return pos in SEWN or pos in self.steps

    def stock(self):
        return Counter(n for pos, n in PLAN.items() if not self.placed(pos))

    def select(self, button, pos):
        if self.placed(pos):
            return
        self.selected = None if self.selected == pos else pos
        self.last = self.wrong = None
        self.refresh()
        if self.selected and self.window.get_focus_visible():
            next(btn for btn, _, _ in self.cards.values() if btn.is_sensitive()).grab_focus()

    def place(self, button, number):
        pos = self.selected
        if not pos or self.placed(pos) or not self.stock()[number]:
            return
        if PLAN[pos] != number:
            self.wrong = number
            self.refresh()
            return
        self.steps.append(pos)
        self.selected = self.wrong = None
        self.last = ("placed", pos)
        self.save()
        self.refresh()
        if self.window.get_focus_visible():
            next((btn for btn, _ in self.cells.values() if btn.is_sensitive()),
                 self.undo).grab_focus()

    def rewind(self, *_):
        if not self.steps:
            return
        pos = self.steps.pop()
        self.selected = self.wrong = None
        self.last = ("undo", pos)
        self.save()
        self.refresh()
        if self.window.get_focus_visible():
            self.cells[pos][0].grab_focus()

    def save(self):
        try:
            write_steps(self.steps, self.unreadable)
        except OSError:
            self.save_info.set_label("저장 실패")
            self.retry.set_visible(True)
        else:
            self.unreadable = False
            self.save_info.set_label("저장됨")
            self.retry.set_visible(False)

    def refresh(self):
        stock = self.stock()
        left = sum(stock.values())
        target = PLAN.get(self.selected)
        self.completed.set_label(f"{12 - left} / 12")
        self.gauge.queue_draw()
        self.left_count.set_label(f"놓음 {12 - left}칸    ·    빈칸 {left}개")
        self.right_count.set_label(f"남은 조각 {left}장")
        for pos, (btn, area) in self.cells.items():
            done = self.placed(pos)
            n = PLAN[pos]
            state = "놓음" if done else ("선택됨" if self.selected == pos else "빈칸")
            btn.set_sensitive(not done)
            add_style(btn, "dark", done and n in (17, 71))
            describe(btn, f"{pos} · {n}번 {FABRICS[n][0]} · {FABRICS[n][1]} · {state}")
            area.queue_draw()
        for n, (btn, count, _) in self.cards.items():
            count.set_label(f"{stock[n]}장")
            add_style(btn, "out", not stock[n])
            add_style(btn, "bad", n == self.wrong)
            add_style(btn, "match", bool(self.wrong and n == target))
            btn.set_sensitive(bool(self.selected and stock[n]))
            describe(btn, f"{n}번 {FABRICS[n][0]} · {FABRICS[n][1]} · {stock[n]}장")
        self.undo.set_sensitive(bool(self.steps))
        self.undo.set_label(f"↶  {self.steps[-1]} 되돌리기" if self.steps else "↶  되돌리기")
        self.undo.set_tooltip_text("마지막 조각을 바구니에 돌려놓기 (Ctrl+Z)")
        self.preview = target
        add_style(self.footer, "error", bool(self.wrong))
        add_style(self.footer, "done", not left or bool(self.last and self.last[0] == "placed"))
        if target:
            name, side = FABRICS[target]
            top = f"{self.selected}에는 {target}번 {name}  ·  {side}"
            if self.wrong:
                if {target, self.wrong} == {17, 71}:
                    edge = "왼쪽" if self.wrong == 17 else "오른쪽"
                    bottom = f"고른 {self.wrong}번은 곧은 변이 {edge}이에요. {target}번을 다시 골라 주세요."
                else:
                    bottom = f"고른 {self.wrong}번은 {FABRICS[self.wrong][0]}이에요. {target}번 {name}을 골라 주세요."
            else:
                bottom = "바구니에서 조각을 고르세요. 같은 칸을 다시 누르면 취소돼요."
        elif not left:
            top = "열두 칸을 모두 채웠어요"
            bottom = f"마지막 조각은 {self.steps[-1]}의 {PLAN[self.steps[-1]]}번입니다."
        elif self.last and self.last[0] == "undo":
            pos = self.last[1]
            self.preview = PLAN[pos]
            top = f"{pos}에서 {self.preview}번을 바구니로 돌려놓았어요"
            bottom = f"{self.preview}번은 이제 {stock[self.preview]}장입니다. 빈칸을 골라 주세요."
        elif self.steps:
            pos = self.steps[-1]
            self.preview = PLAN[pos]
            top = f"{pos}에 {self.preview}번 {FABRICS[self.preview][0]}을 놓았어요"
            bottom = f"빈칸이 {left}개 남았어요. 다음에 놓을 자리를 골라 주세요."
        else:
            top = "먼저 빈칸을 골라 주세요"
            bottom = "점선 안의 견본과 번호를 보고 바구니에서 같은 조각을 고르세요."
        self.message.set_label(top)
        self.detail.set_label(bottom)
        self.image.queue_draw()


def activate(app):
    if not app.get_active_window():
        Workbench(app)
    else:
        app.get_active_window().present()


if __name__ == "__main__":
    application = Gtk.Application(application_id="io.github.quilt.Workbench")
    application.connect("activate", activate)
    application.run()
