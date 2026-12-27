#!/usr/bin/env python3
"""작업대의 퀼트 — 천 조각을 대조하고 놓은 순서를 보관한다."""

from collections import Counter
from functools import lru_cache
import json
import math
import os
from pathlib import Path
import random
import tempfile

import cairo
import gi

gi.require_version("Gtk", "4.0")
gi.require_version("Gdk", "4.0")
from gi.repository import Gdk, GLib, Gtk


PATTERN = dict(zip(
    (f"{row}{col}" for row in "ABC" for col in "1234"),
    (24, 17, 71, 24, 17, 31, 31, 71, 24, 71, 17, 24)
))
EXISTING = {"A1", "A4", "B2", "C1", "C4"}
FABRICS = {
    17: ("쪽달", "곧은 쪽이 왼쪽"),
    71: ("쪽달", "곧은 쪽이 오른쪽"),
    31: ("겨자별", "쪽빛 마름모"),
    24: ("살구꽃", "흰 꽃잎 네 장"),
}
HOME = Path(os.getenv("XDG_DATA_HOME") or Path.home() / ".local" / "share")
PROGRESS = HOME / "quilt-workbench" / "progress.json"


def load_order():
    try:
        order = json.loads(PROGRESS.read_text(encoding="utf-8"))
    except FileNotFoundError:
        return []
    if (not isinstance(order, list)
            or any(not isinstance(p, str) or p not in PATTERN or p in EXISTING for p in order)
            or len(set(order)) != len(order)):
        raise ValueError("저장된 자리 목록을 확인하세요.")
    return order


def save_order(order):
    PROGRESS.parent.mkdir(mode=0o700, parents=True, exist_ok=True)
    tmp = tempfile.NamedTemporaryFile(mode="w", encoding="utf-8", dir=PROGRESS.parent, delete=False)
    try:
        with tmp:
            json.dump(order, tmp)
            tmp.flush()
            os.fsync(tmp.fileno())
        os.replace(tmp.name, PROGRESS)
    finally:
        Path(tmp.name).unlink(missing_ok=True)


def color(ctx, value, alpha=1.0):
    ctx.set_source_rgba(*(v / 255 for v in bytes.fromhex(value)), alpha)


@lru_cache(maxsize=None)
def cloth(number, ghost=False):
    """실물과 빈칸의 견본에 똑같은 재단선을 쓴다."""
    size = 288
    surface = cairo.ImageSurface(cairo.FORMAT_ARGB32, size, size)
    c = cairo.Context(surface)
    c.scale(size, size)
    ink = "233e68"
    color(c, {17: ink, 71: ink, 24: "eb977a", 31: "dfa52b"}[number])
    c.paint()
    if number in (17, 71):
        color(c, "ffedc7")
        edge = 0 if number == 17 else 1
        c.arc(edge, .5, .394, 0, math.tau)
        c.fill()
    elif number == 24:
        color(c, "fffdf7")
        c.save()
        c.translate(.5, .46)
        for _ in range(4):
            c.save()
            c.translate(0, -.17)
            c.scale(.107, .14)
            c.arc(0, 0, 1, 0, math.tau)
            c.fill()
            c.restore()
            c.rotate(math.pi / 2)
        c.restore()
    else:
        color(c, ink)
        c.move_to(.5, .15)
        c.line_to(.81, .46)
        c.line_to(.5, .77)
        c.line_to(.19, .46)
        c.close_path()
        c.fill()
    if ghost:
        color(c, "fcf8ee", .59)
        c.paint()

    # 가는 날실과 씨실, 눌린 솔기와 시침질
    rng = random.Random(182)
    c.set_line_width(.004)
    for i in range(144):
        for x, y, dx, dy in ((i/144, 0, 0, 1), (0, i/144, 1, 0)):
            color(c, rng.choice(("fff9da", "131d35")), rng.uniform(.025, .115))
            c.move_to(x, y)
            c.rel_line_to(dx, dy)
            c.stroke()
    for _ in range(500):
        color(c, rng.choice(("fffdf0", "192138")), rng.uniform(.03, .12))
        c.move_to(rng.random(), rng.random())
        c.rel_line_to(rng.uniform(.01, .08), 0)
        c.stroke()
    color(c, "112846", .23)
    c.rectangle(0, 0, 1, 1)
    c.set_line_width(.018)
    c.stroke()
    color(c, "425576" if ghost else "fff8db", .78 if ghost else .68)
    c.set_dash([.044, .035])
    c.set_line_width(.011 if ghost else .007)
    c.rectangle(.049, .049, .902, .902)
    c.stroke()
    surface.flush()
    return Gdk.MemoryTexture.new(size, size, Gdk.MemoryFormat.B8G8R8A8_PREMULTIPLIED,
                                 GLib.Bytes.new(bytes(surface.get_data())), surface.get_stride())


def label(text, style, expand=False):
    return Gtk.Label(label=text, css_classes=[style], xalign=0, hexpand=expand)


def line(style, gap=0, **kwargs):
    return Gtk.Box(css_classes=[style], spacing=gap, **kwargs)


def column(style, gap=0, **kwargs):
    return line(style, gap, orientation=Gtk.Orientation.VERTICAL, **kwargs)


def image_box(style, number):
    frame = Gtk.Overlay(css_classes=[style])
    frame.set_child(Gtk.Box())
    image = Gtk.Picture.new_for_paintable(cloth(number))
    image.set_content_fit(Gtk.ContentFit.FILL)
    image.set_can_target(False)
    frame.add_overlay(image)
    return frame, image


def name_control(widget, description):
    widget.set_tooltip_text(description)
    widget.update_property([Gtk.AccessibleProperty.LABEL], [description])


def mark(widget, cls, active):
    if active:
        widget.add_css_class(cls)
    else:
        widget.remove_css_class(cls)


CSS = b"""
window, headerbar {
  color: #20354d;
  background: #f6f4ed;
  font-size: 14px;
}
headerbar {
  background: #fffef9;
  border-bottom: 1px solid #d9d9cf;
  box-shadow: none;
  padding: 2px 10px;
}
.brand { font-weight: 800; font-size: 16px; margin-left: 5px; }
.emblem { min-width: 27px; min-height: 27px; }
.heading { font-size: 19px; font-weight: 800; }
.total { font-size: 14px; color: #536074; font-weight: 600; }
.workspace { padding: 16px 22px 20px 16px; }
.cabinet {
  min-width: 244px;
  padding: 16px 18px 18px;
  background: #fffdf7;
  border-left: 1px solid #dadbd1;
}
.bar { min-height: 34px; }
.workspace .bar, .progress { margin-left: 7px; }
button.action {
  min-height: 24px;
  padding: 3px 11px;
  border: 1px solid #c2c7c5;
  border-radius: 7px;
  background: #fffef9;
  color: #244362;
  box-shadow: none;
  text-shadow: none;
  font-size: 13px;
  font-weight: 600;
}
button.action:hover { background: #edf0f2; border-color: #7890a3; }
button.action:disabled { border-color: #e1e1d9; color: #909488; }
button.action.on { color: #ffffff; background: #284569; border-color: #284569; }
.binding {
  padding: 5px;
  background-color: #1e3451;
  border-radius: 4px;
  box-shadow: 0 4px 7px rgba(57,42,18,.16);
}
.axis { color: #495971; font-size: 14px; font-weight: 700; }
.rows { min-width: 24px; }
.cols { min-height: 26px; }
button.tile, button.swatch {
  min-width: 0;
  min-height: 0;
  padding: 0;
  border: 0;
  border-radius: 0;
  background: none;
  box-shadow: none;
  text-shadow: none;
  transition: none;
  outline-offset: 1px;
}
button.tile { outline: none; }
.square { min-width: 64px; min-height: 64px; }
.rim { border: 4px solid transparent; }
.tile:hover .rim { border-color: #fffdf6; }
.tile:focus-visible .rim, .tile.selected .rim {
  border-color: #182e47;
  box-shadow: inset 0 0 0 3px #ffdc78;
}
.tag {
  min-height: 21px;
  min-width: 38px;
  padding: 0 5px;
  margin-bottom: 5px;
  border-radius: 5px;
  font-weight: 800;
  font-size: 14px;
  color: #233b5c;
  background: #fffdf4;
  box-shadow: 0 1px 3px rgba(0,0,0,.14);
}
.tag.placed { color: #ffffff; background: #1c4650; }
.tag.selected { color: #162d43; background: #ffdc78; }
.progress { min-height: 25px; }
.legend { font-weight: 600; color: #355165; font-size: 13px; }
.stitch { min-height: 7px; background: #d7d9d4; border-radius: 2px; }
.stitch.used { background: #1c5660; }
button.swatch {
  padding: 6px 10px;
  background: #ffffff;
  border: 1px solid #d9dbd7;
  border-radius: 9px;
  color: #20354d;
}
button.swatch:hover { border-color: #577793; background: #f7faff; }
button.swatch.selected { border-color: #294868; background: #e9eff6; box-shadow: inset 0 0 0 1px #294868; }
button.swatch.wrong { border-color: #b74324; background: #ffede6; }
button.swatch:disabled { color: #69706f; background: #f5f4ef; }
.sample { min-width: 54px; }
.fabric-name { font-size: 15px; font-weight: 700; }
.detail { color: #566478; font-size: 12px; }
.qty { font-size: 15px; font-weight: 700; }
.note { min-height: 68px; border-radius: 9px; padding: 10px 13px; background: #e8eef4; color: #233e60; }
.note.good { background: #e1eee5; color: #1b5349; }
.note.bad { background: #fbe4d9; color: #8b3015; }
.lead { font-size: 15px; font-weight: 800; }
.hint { font-size: 13px; }
.roomy .workspace { padding: 30px 38px 32px 28px; }
.roomy .cabinet { min-width: 313px; padding: 30px; }
.roomy .bar { min-height: 44px; }
.roomy .heading { font-size: 24px; }
.roomy .total, .roomy .axis { font-size: 17px; }
.roomy .rows { min-width: 36px; }
.roomy .cols { min-height: 34px; }
.roomy .binding { padding: 8px; }
.roomy .tag { min-width: 51px; min-height: 29px; font-size: 18px; margin-bottom: 13px; }
.roomy .legend, .roomy .detail, .roomy .hint { font-size: 15px; }
.roomy .sample { min-width: 78px; margin-right: 5px; }
.roomy button.swatch { padding: 10px 14px; }
.roomy .fabric-name, .roomy .qty, .roomy .lead { font-size: 19px; }
.roomy .note { min-height: 86px; padding: 14px 18px; }
.roomy .action { padding: 5px 14px; font-size: 15px; }
"""


class Workbench(Gtk.ApplicationWindow):
    def __init__(self, app):
        super().__init__(application=app, title="작업대의 퀼트", default_width=980, default_height=680)
        self.unreadable = False
        try:
            self.order = load_order()
        except (ValueError, OSError):
            self.order = []
            self.unreadable = True
        self.target = self.piece = self.wrong = None
        self.preview = False
        self.cells, self.stock = {}, {}
        self.set_titlebar(self.build_header())
        self.body = line("body")
        self.body.append(self.build_table())
        self.body.append(self.build_basket())
        frame = Gtk.Overlay()
        # 창을 줄일 때 큰 글씨의 최소 크기가 작은 배치로 돌아가는 것을 막지 않게 한다.
        measure = Gtk.DrawingArea(content_width=732, content_height=493, can_target=False)
        measure.connect("resize", self.resize_panels)
        frame.set_child(measure)
        frame.add_overlay(self.body)
        frame.set_clip_overlay(self.body, True)
        self.set_child(frame)
        keys = Gtk.EventControllerKey()
        keys.connect("key-pressed", self.on_key)
        self.add_controller(keys)
        self.display()

    def build_header(self):
        bar = Gtk.HeaderBar(title_widget=Gtk.Box())
        brand = line("brand", 9, valign=Gtk.Align.CENTER)
        emblem = Gtk.Grid(column_homogeneous=True, row_homogeneous=True, css_classes=["emblem"])
        for i, n in enumerate((24, 71, 17, 31)):
            emblem.attach(image_box("patch", n)[0], i % 2, i // 2, 1, 1)
        brand.append(emblem)
        brand.append(Gtk.Label(label="작업대의 퀼트"))
        bar.pack_start(brand)
        self.undo_button = Gtk.Button(css_classes=["action"])
        undo_content = line("undo", 5)
        undo_content.append(Gtk.Image.new_from_icon_name("edit-undo-symbolic"))
        self.undo_text = Gtk.Label()
        undo_content.append(self.undo_text)
        self.undo_button.set_child(undo_content)
        self.undo_button.connect("clicked", self.undo)
        bar.pack_end(self.undo_button)
        return bar

    def build_table(self):
        table = column("workspace", 9, hexpand=True)
        top = line("bar", 10)
        self.table_name = label("작업판", "heading")
        self.score = label("", "total", True)
        self.switch_view = Gtk.Button(label="완성 견본 보기", css_classes=["action"])
        self.switch_view.connect("clicked", self.toggle_preview)
        top.append(self.table_name)
        top.append(self.score)
        top.append(self.switch_view)
        table.append(top)

        mat = Gtk.Grid()
        rows = column("rows", homogeneous=True)
        cols = line("cols", homogeneous=True)
        for name in "ABC":
            rows.append(Gtk.Label(label=name, css_classes=["axis"]))
        for name in "1234":
            cols.append(Gtk.Label(label=name, css_classes=["axis"]))
        mat.attach(cols, 1, 0, 1, 1)
        mat.attach(rows, 0, 1, 1, 1)
        quilt = Gtk.Grid(column_homogeneous=True, row_homogeneous=True,
                         vexpand=True, hexpand=True, css_classes=["binding"])
        for i, (pos, n) in enumerate(PATTERN.items()):
            tile = Gtk.Button(css_classes=["tile"])
            picture, image = image_box("square", n)
            rim = line("rim", can_target=False)
            # 놓은 칸의 버튼만 비활성화해 천의 원래 색은 그대로 보여 준다.
            tile.set_child(rim)
            picture.add_overlay(tile)
            tag = Gtk.Label(css_classes=["tag"], halign=Gtk.Align.CENTER,
                            valign=Gtk.Align.END, can_target=False)
            picture.add_overlay(tag)
            tile.connect("clicked", self.select_spot, pos)
            quilt.attach(picture, i % 4, i // 4, 1, 1)
            self.cells[pos] = tile, image, tag
        mat.attach(quilt, 1, 1, 1, 1)
        mount = Gtk.AspectFrame(ratio=1.304, obey_child=False, vexpand=True, hexpand=True)
        mount.set_child(mat)
        table.append(mount)

        progress = line("progress", 12)
        self.done_text, self.left_text = label("", "legend"), label("", "legend")
        progress.append(self.done_text)
        meter = line("meter", 4, homogeneous=True, hexpand=True, valign=Gtk.Align.CENTER)
        self.stitches = [line("stitch") for _ in PATTERN]
        for stitch in self.stitches:
            meter.append(stitch)
        progress.append(meter)
        progress.append(self.left_text)
        table.append(progress)
        return table

    def build_basket(self):
        panel = column("cabinet", 12)
        top = line("bar")
        top.append(label("조각 바구니", "heading", True))
        self.total = label("", "total")
        top.append(self.total)
        panel.append(top)
        self.listing = column("listing", 8, homogeneous=True, vexpand=True)
        for n, (name, detail) in FABRICS.items():
            button = Gtk.Button(css_classes=["swatch"])
            row = line("entry-body", 10)
            holder = Gtk.AspectFrame(ratio=1.0, obey_child=False, css_classes=["sample"])
            holder.set_child(image_box("patch", n)[0])
            row.append(holder)
            description = column("description", 3, hexpand=True, valign=Gtk.Align.CENTER)
            description.append(label(f"{n}번  {name}", "fabric-name"))
            description.append(label(detail, "detail"))
            row.append(description)
            remaining = label("", "qty")
            row.append(remaining)
            button.set_child(row)
            button.connect("clicked", self.select_piece, n)
            self.stock[n] = button, remaining
            self.listing.append(button)
        panel.append(self.listing)
        self.note = column("note", 4)
        self.headline = label("", "lead")
        self.hint = label("", "hint")
        self.detail = label("", "hint")
        self.note.append(self.headline)
        self.note.append(self.hint)
        self.note.append(self.detail)
        panel.append(self.note)
        return panel

    def resize_panels(self, _area, width, height):
        roomy = width >= 1050 and height >= 665
        if self.body.has_css_class("roomy") != roomy:
            GLib.idle_add(self.apply_size, roomy)

    def apply_size(self, roomy):
        mark(self.body, "roomy", roomy)
        self.listing.set_spacing(13 if roomy else 8)

    def on_key(self, _controller, keyval, _keycode, mods):
        if keyval in (Gdk.KEY_z, Gdk.KEY_Z) and mods & Gdk.ModifierType.CONTROL_MASK:
            self.undo()
        elif keyval == Gdk.KEY_Escape:
            self.preview = False
            self.clear()
            self.display()
        else:
            return False
        return True

    def clear(self):
        self.target = self.piece = self.wrong = None

    def toggle_preview(self, _button):
        self.preview = not self.preview
        self.display()

    def select_spot(self, _tile, pos):
        self.wrong = None
        self.target = None if self.target == pos else pos
        self.compare()

    def select_piece(self, _button, n):
        self.wrong = None
        self.piece = None if self.piece == n else n
        self.compare()

    def compare(self):
        if self.target is None or self.piece is None:
            self.display()
        elif PATTERN[self.target] == self.piece:
            self.commit(self.order + [self.target], self.target, False)
        else:
            self.wrong, self.piece = self.piece, None
            self.display()

    def undo(self, *_):
        if self.order and not self.preview:
            self.commit(self.order[:-1], self.order[-1], True)

    def commit(self, order, pos, undo):
        self.clear()
        try:
            save_order(order)
        except OSError:
            self.display(("저장할 수 없어요", "기존 수량과 자리를 유지했어요.",
                          "저장 공간과 권한을 확인하세요.", "bad"))
            return
        self.order = order
        if undo:
            self.display((f"{pos}에서 한 장을 뺐어요", f"{PATTERN[pos]}번을 바구니에 돌려놨어요.",
                          "다음 빈칸을 골라 주세요.", "good"))
        else:
            self.display((f"{pos}에 {PATTERN[pos]}번을 놓았어요", "진행 상황을 저장했어요.",
                          "이어서 빈칸을 골라 주세요.", "good"))

    def message(self, remaining, result):
        if self.unreadable:
            return ("기록을 열 수 없어요", "원본을 보존하려고 작업을 멈췄어요.",
                    "저장 파일을 확인하고 다시 여세요.", "bad")
        if self.preview:
            return ("완성 견본을 보는 중이에요", "번호와 반원의 위치를 대조하세요.",
                    "작업판으로 돌아가면 계속할 수 있어요.", "")
        if not remaining:
            return ("벽걸이 퀼트 완성!", "열두 칸을 모두 채웠어요.",
                    "마지막 조각은 되돌릴 수 있어요.", "good")
        if result:
            return result
        if self.target:
            p, n = self.target, PATTERN[self.target]
            if self.wrong:
                wrong = self.wrong
                heading = "곧은 쪽이 달라요" if {n, wrong} == {17, 71} else "무늬가 달라요"
                return (f"{p} · {heading}", f"고른 {wrong}번  ·  {FABRICS[wrong][1]}",
                        f"다시 고를 {n}번  ·  {FABRICS[n][1]}", "bad")
            return (f"{p}에 놓을 천을 골라 주세요", f"{n}번 {FABRICS[n][0]}  ·  {FABRICS[n][1]}",
                    "바구니에서 누르면 바로 놓여요.", "")
        if self.piece:
            n = self.piece
            return (f"{n}번 {FABRICS[n][0]} 선택", FABRICS[n][1],
                    "놓을 빈칸을 눌러 주세요.", "")
        if self.order:
            last = self.order[-1]
            return ("이어서 작업하세요", f"마지막 조각은 {last}의 {PATTERN[last]}번이에요.",
                    "놓을 빈칸을 골라 주세요.", "")
        return ("빈칸을 골라 주세요", "‘+’ 표시가 있는 곳이 빈칸이에요.",
                "자리를 누른 뒤 맞는 천을 고르세요.", "")

    def display(self, result=None):
        done = EXISTING.union(self.order)
        inventory = Counter(n for p, n in PATTERN.items() if p not in done)
        remaining = len(PATTERN) - len(done)
        enabled = not self.preview and not self.unreadable
        self.table_name.set_text("완성 견본" if self.preview else "작업판")
        self.switch_view.set_label("작업판으로" if self.preview else "완성 견본 보기")
        mark(self.switch_view, "on", self.preview)
        self.score.set_text(f"{len(done)} / 12칸")
        self.total.set_text(f"{remaining}장 남음")
        self.done_text.set_text(f"✓  놓은 칸 {len(done)}")
        self.left_text.set_text(f"빈칸 {remaining}")
        self.undo_button.set_sensitive(enabled and bool(self.order))
        self.undo_text.set_text(f"{self.order[-1]} 되돌리기" if self.order else "되돌리기")
        name_control(self.undo_button, f"{self.undo_text.get_text()} (Ctrl+Z)")
        for index, stitch in enumerate(self.stitches):
            mark(stitch, "used", index < len(done))
        for pos, (button, image, tag) in self.cells.items():
            n = PATTERN[pos]
            filled = pos in done
            chosen = pos == self.target and not self.preview
            prefix = "" if self.preview else ("✓  " if filled else "+  ")
            tag.set_text(f"{prefix}{n}")
            mark(tag, "placed", filled and not self.preview)
            mark(tag, "selected", chosen)
            mark(button, "selected", chosen)
            image.set_paintable(cloth(n, not filled and not self.preview))
            button.set_sensitive(enabled and not filled)
            button.set_cursor_from_name("pointer" if button.is_sensitive() else "default")
            status = "견본" if self.preview else ("놓음" if filled else ("선택" if chosen else "빈칸"))
            name_control(button, f"{pos} · {status} · {n}번 {FABRICS[n][0]} · {FABRICS[n][1]}")
        for n, (button, quantity) in self.stock.items():
            count = inventory[n]
            quantity.set_text(f"{count}장")
            mark(button, "selected", self.piece == n and enabled)
            mark(button, "wrong", self.wrong == n and enabled)
            button.set_sensitive(enabled and count > 0)
            button.set_cursor_from_name("pointer" if button.is_sensitive() else "default")
            name_control(button, f"{n}번 {FABRICS[n][0]} · {FABRICS[n][1]} · 남은 천 {count}장")
        lead, first, second, tone = self.message(remaining, result)
        self.headline.set_text(lead)
        self.hint.set_text(first)
        self.detail.set_text(second)
        mark(self.note, "bad", tone == "bad")
        mark(self.note, "good", tone == "good")


def activate(app):
    if app.get_active_window():
        app.get_active_window().present()
        return
    css = Gtk.CssProvider()
    css.load_from_data(CSS)
    Gtk.StyleContext.add_provider_for_display(Gdk.Display.get_default(), css,
                                              Gtk.STYLE_PROVIDER_PRIORITY_APPLICATION)
    Workbench(app).present()


if __name__ == "__main__":
    application = Gtk.Application(application_id="io.github.quiltworkbench.Desktop")
    application.connect("activate", activate)
    raise SystemExit(application.run(None))
