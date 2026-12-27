#!/usr/bin/env python3
"""달꽃 퀼트 · 자리와 천을 대조한 뒤 한 장씩 기록하는 오프라인 작업판."""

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


PLAN = dict(zip((r + c for r in "ABC" for c in "1234"),
                (24, 17, 71, 24, 17, 31, 31, 71, 24, 71, 17, 24)))
BASE = frozenset(("A1", "A4", "B2", "C1", "C4"))
FABRICS = {
    17: ("쪽달", "곧은 변 왼쪽"),
    71: ("쪽달", "곧은 변 오른쪽"),
    31: ("겨자별", "쪽빛 마름모"),
    24: ("살구꽃", "흰 꽃잎 네 장"),
}
FILE = Path(GLib.get_user_data_dir()) / "dalkkot-quilt" / "board.json"


def read_order():
    try:
        raw = FILE.read_bytes()
    except FileNotFoundError:
        return ()
    try:
        record = json.loads(raw.decode("utf-8"))
    except RecursionError as error:
        raise ValueError from error
    if (type(record) is not dict or set(record) != {"version", "placements"}
            or type(record["version"]) is not int or record["version"] != 1):
        raise ValueError
    steps = record["placements"]
    if (type(steps) is not list
            or not all(type(p) is str and p in PLAN and p not in BASE for p in steps)
            or len(steps) != len(set(steps))):
        raise ValueError
    return tuple(steps)


def save_order(previous, new):
    """Record the whole order in one replacement. Never overwrite an unexpected record."""
    FILE.parent.mkdir(parents=True, mode=0o700, exist_ok=True)
    if read_order() != previous:
        raise ValueError
    tmp = tempfile.NamedTemporaryFile("w", encoding="utf-8", dir=FILE.parent, delete=False)
    try:
        with tmp:
            json.dump({"version": 1, "placements": new}, tmp)
            tmp.flush()
            os.fsync(tmp.fileno())
        os.replace(tmp.name, FILE)
    except OSError:
        Path(tmp.name).unlink(missing_ok=True)
        raise


def tint(ctx, value, alpha=1.0):
    ctx.set_source_rgba(*(v / 255 for v in bytes.fromhex(value)), alpha)


def seam(ctx, ink, width, dash, opacity=1.0):
    ctx.set_line_width(width)
    ctx.set_line_cap(cairo.LINE_CAP_ROUND)
    ctx.set_dash(dash)
    tint(ctx, ink, opacity)
    ctx.stroke()
    ctx.set_dash([])


def motif(c, number, tagged):
    """Allow room for the bottom label on the working pattern."""
    indigo = "213e65"
    tint(c, {17: indigo, 71: indigo, 24: "e89172", 31: "e9ae3b"}[number])
    c.paint()
    c.save()
    c.translate(.5, .421 if tagged else .5)
    radius = .346 if tagged else .385
    if number in (17, 71):
        if number == 71:
            c.scale(-1, 1)
        c.arc(-.5, 0, radius, -math.pi / 2, math.pi / 2)
        tint(c, "fff0cd")
        c.fill()
        c.arc(-.5, 0, radius - .035, -math.pi / 2, math.pi / 2)
        seam(c, "ad7948", .0065, [.024, .021], .85)
    elif number == 24:
        c.rotate(math.pi / 4)
        c.scale(radius * 1.06, radius * 1.06)
        for _ in range(4):
            c.move_to(0, 0)
            c.curve_to(-.46, -.40, -.41, -1.01, 0, -1.01)
            c.curve_to(.41, -1.01, .46, -.40, 0, 0)
            tint(c, "fffef4")
            c.fill()
            c.move_to(0, -.16)
            c.line_to(0, -.79)
            seam(c, "d98968", .02, [.065, .058], .85)
            c.rotate(math.pi / 2)
        c.arc(0, 0, .08, 0, math.tau)
        tint(c, "df9e36")
        c.fill()
    else:
        for scale in (.91, .78):
            r = radius * scale
            c.move_to(0, -r)
            c.line_to(r, 0)
            c.line_to(0, r)
            c.line_to(-r, 0)
            c.close_path()
            if scale == .91:
                tint(c, indigo)
                c.fill()
            else:
                seam(c, "fff1c6", .007, [.021, .019])
    c.restore()


@lru_cache(maxsize=None)
def cloth(number, tagged=False, empty=False):
    size = 360
    surface = cairo.ImageSurface(cairo.FORMAT_ARGB32, size, size)
    c = cairo.Context(surface)
    c.scale(size, size)
    motif(c, number, tagged)
    if empty:
        tint(c, "faf8ef", .64)
        c.paint()
    # 날실과 씨실의 굵기를 조금씩 다르게 준다.
    rng = random.Random(73 + number)
    for i in range(120):
        for vertical in (True, False):
            c.set_line_width(rng.uniform(.002, .006))
            tint(c, rng.choice(("fff6df", "192438")), rng.uniform(.018, .090))
            if vertical:
                c.move_to(i / 120, 0)
                c.line_to(i / 120, 1)
            else:
                c.move_to(0, i / 120)
                c.line_to(1, i / 120)
            c.stroke()
    for _ in range(620):
        tint(c, rng.choice(("fffae9", "22283e")), rng.uniform(.025, .120))
        c.move_to(rng.random(), rng.random())
        c.rel_line_to(rng.uniform(.01, .06), 0)
        c.stroke()
    c.rectangle(0, 0, 1, 1)
    seam(c, "10213a", .017, [], .27)
    c.rectangle(.044, .044, .912, .912)
    if empty:
        seam(c, "455a70", .011, [.037, .038], .82)
    else:
        seam(c, "fff7d8", .007, [.023, .025], .80)
    return texture(surface)


def texture(surface):
    size = surface.get_width()
    surface.flush()
    return Gdk.MemoryTexture.new(size, size, Gdk.MemoryFormat.B8G8R8A8_PREMULTIPLIED,
                                 GLib.Bytes.new(bytes(surface.get_data())), surface.get_stride())


def row(style, spacing=0, **kw):
    return Gtk.Box(css_classes=[style], spacing=spacing, **kw)


def column(style, spacing=0, **kw):
    return row(style, spacing, orientation=Gtk.Orientation.VERTICAL, **kw)


def text(value, style, expand=False):
    return Gtk.Label(label=value, css_classes=[style], hexpand=expand, xalign=0)


def button(title, style, callback, *args):
    b = Gtk.Button(css_classes=[style], cursor=Gdk.Cursor.new_from_name("pointer"))
    if title:
        b.set_label(title)
    b.connect("clicked", callback, *args)
    return b


def mark(widget, style, active):
    if active:
        widget.add_css_class(style)
    else:
        widget.remove_css_class(style)


def describe(widget, description):
    widget.set_tooltip_text(description)
    widget.update_property([Gtk.AccessibleProperty.LABEL], [description])


def sample(n):
    mount = Gtk.Overlay()
    mount.set_child(Gtk.Box())
    image = Gtk.Picture.new_for_paintable(cloth(n))
    image.set_content_fit(Gtk.ContentFit.FILL)
    image.set_can_target(False)
    mount.add_overlay(image)
    return mount, image


def emblem(empty=False):
    surface = cairo.ImageSurface(cairo.FORMAT_ARGB32, 180, 180)
    c = cairo.Context(surface)
    c.scale(180, 180)
    if empty:
        c.rectangle(.05, .05, .90, .90)
        tint(c, "fffef9")
        c.fill_preserve()
        seam(c, "36546a", .032, [.07, .06])
        c.move_to(.5, .29)
        c.line_to(.5, .71)
        c.move_to(.29, .5)
        c.line_to(.71, .5)
        seam(c, "214360", .064, [])
    else:
        c.translate(.5, .5)
        for shade in ("25456b", "dd9d2d", "194f56", "e28567"):
            c.move_to(.025, -.025)
            c.curve_to(.025, -.4, .08, -.49, .47, -.47)
            c.curve_to(.49, -.08, .4, -.025, .025, -.025)
            tint(c, shade)
            c.fill()
            c.move_to(.105, -.105)
            c.line_to(.39, -.39)
            seam(c, "fff5d9", .026, [.058, .05])
            c.rotate(math.pi / 2)
    mount = Gtk.Overlay(css_classes=["emblem"], child=Gtk.Box())
    mount.add_overlay(Gtk.Picture.new_for_paintable(texture(surface)))
    return mount


CSS = b"""
window, headerbar {
  color: #20334c;
  background: #f8f6ef;
  font-size: 14px;
}
headerbar {
  background: #fffef9;
  min-height: 50px;
  padding: 7px 10px;
  border: 0;
  border-bottom: 1px solid #d9d9cf;
  box-shadow: none;
}
.brand { font-size: 18px; font-weight: 800; margin-left: 8px; }
.emblem { min-width: 30px; min-height: 30px; }
.meter { min-width: 134px; }
.stitch { min-height: 7px; background: #d9ddd9; border-radius: 2px; }
.stitch.filled { background: #207162; }
.total { font-size: 15px; font-weight: 800; }
.status { color: #41695d; font-size: 13px; font-weight: 600; margin-right: 8px; }
.status.fault { color: #a03915; }
.surface { padding: 13px 20px 14px; }
.table { margin-right: 22px; }
.basket { min-width: 264px; }
.sectionbar { min-height: 34px; margin-bottom: 10px; }
.title { font-size: 19px; font-weight: 800; }
.count { font-size: 14px; font-weight: 600; color: #516173; }
button.tile, button.swatch, button.tool, button.undo, button.retry {
  padding: 0;
  min-width: 0;
  min-height: 0;
  background: none;
  box-shadow: none;
  border: none;
  color: #213957;
  opacity: 1;
  border-radius: 0;
  outline: none;
  text-shadow: none;
  transition: none;
}
button.tool, button.undo, button.retry {
  min-height: 32px;
  padding: 0 13px;
  border: 1px solid #bcc4c6;
  background: #fffefa;
  border-radius: 7px;
  font-weight: 700;
  font-size: 13px;
}
button.tool:hover { border-color: #284861; background: #eef4f6; }
button.undo, button.retry {
  min-height: 38px;
  background: #253f61;
  color: #fffdf6;
  border-color: transparent;
  font-size: 14px;
}
button.undo:hover { background: #355a83; }
button.undo:disabled { background: #dbe1e2; color: #647382; }
button.retry { background: #933819; }
button.retry:hover { background: #76250a; }
button.tool:focus-visible, button.undo:focus-visible, button.retry:focus-visible {
  outline: 3px solid #00615c;
  outline-offset: 2px;
}
.binding {
  padding: 5px;
  background: #1a314c;
  border-radius: 4px;
  box-shadow: 0 3px 6px rgba(55,39,13,.19);
}
.rim { border: 3px solid transparent; }
.tile:hover:not(:disabled) .rim { border-color: #fffdf6; }
.tile.chosen .rim { border-color: #142f49; box-shadow: inset 0 0 0 4px #ffdc72; }
.tile:focus-visible .rim { border-color: #003a37; box-shadow: inset 0 0 0 4px #63ffdf; }
.tag {
  min-height: 21px;
  padding: 0 6px;
  margin-bottom: 6px;
  font-weight: 800;
  font-size: 13px;
  border-radius: 4px;
  background: #fffef9;
  color: #1f3758;
  box-shadow: 0 1px 3px rgba(0,0,0,.15);
}
.tag.filled { color: #fffef5; background: #174954; }
.tag.chosen { color: #142f49; background: #ffdc72; }
.tag.match { background: #9af5d6; color: #0c433c; }
button.swatch {
  border: 1px solid #d9d9d0;
  border-radius: 8px;
  padding: 6px 13px 6px 8px;
  background: #fffefa;
}
button.swatch:hover:not(:disabled) { border-color: #345275; }
button.swatch.out { background: #efeee7; border-color: #e2e1d9; color: #626962; }
button.swatch.match { border-color: #237662; background: #e6f3ec; box-shadow: inset 0 0 0 1px #237662; }
button.swatch.chosen { border-color: #a06a16; background: #fff3c9; box-shadow: inset 0 0 0 1px #a06a16; }
button.swatch.wrong { border-color: #b0421f; background: #ffede5; box-shadow: inset 0 0 0 1px #b0421f; }
button.swatch:focus-visible { outline: 2px solid #003f3d; outline-offset: 1px; }
.sample { min-width: 66px; }
.name, .qty { font-size: 16px; font-weight: 800; }
.description { font-size: 13px; color: #4d6073; }
.footer {
  margin-top: 15px;
  padding: 11px 14px;
  border-radius: 9px;
  background: #e9eef2;
}
.footer.success { background: #e4efe7; }
.footer.error { background: #fae8da; }
.footer.error .lead { color: #933d1e; }
.lead { font-size: 16px; font-weight: 800; }
.hint { font-size: 13px; color: #415267; }
.info { min-width: 44px; min-height: 44px; }
.info image { -gtk-icon-size: 24px; color: #254563; }
.recovery { padding: 24px; }
.file { font-family: monospace; color: #46596b; }
.roomy.surface { padding: 22px 32px 24px; }
.roomy .table { margin-right: 34px; }
.roomy .basket { min-width: 367px; }
.roomy .sectionbar { min-height: 42px; margin-bottom: 14px; }
.roomy .title { font-size: 24px; }
.roomy .count { font-size: 17px; }
.roomy .tag { min-height: 30px; font-size: 18px; margin-bottom: 12px; padding: 0 10px; }
.roomy .sample { min-width: 105px; margin-right: 4px; }
.roomy .name, .roomy .qty { font-size: 20px; }
.roomy .description, .roomy .hint { font-size: 16px; }
.roomy .binding { padding: 8px; }
.roomy button.swatch { padding: 10px 19px 10px 13px; }
.roomy .footer { margin-top: 22px; padding: 15px 20px; }
.roomy .info { min-width: 55px; min-height: 55px; }
.roomy .lead { font-size: 20px; }
.roomy button.tool { font-size: 16px; min-height: 37px; }
.roomy button.undo, .roomy button.retry { font-size: 17px; min-height: 45px; }
"""


class Studio(Gtk.ApplicationWindow):
    def __init__(self, app):
        super().__init__(application=app, title="달꽃 퀼트", default_width=990, default_height=690)
        self.cells, self.stock = {}, {}
        self.order = ()
        self.pending = self.resume_focus = None
        self.preview = self.locked = False
        self.clear()
        self.set_titlebar(self.header())
        self.surface = column("surface")
        workspace = row("work", vexpand=True)
        workspace.append(self.board())
        workspace.append(self.basket())
        self.surface.append(workspace)
        self.panel = self.footer()
        self.surface.append(self.panel)
        # 큰 창에서 확대한 글씨의 최소 너비가 작은 창으로 복귀하는 것을 막지 않게 한다.
        sizing = Gtk.DrawingArea(content_width=740, content_height=482, can_target=False)
        sizing.connect("resize", self.resize)
        frame = Gtk.Overlay(child=sizing)
        frame.add_overlay(self.surface)
        frame.set_clip_overlay(self.surface, True)
        self.pages = Gtk.Stack()
        self.pages.add_named(frame, "board")
        self.pages.add_named(self.recovery(), "recovery")
        self.set_child(self.pages)
        keys = Gtk.EventControllerKey()
        keys.connect("key-pressed", self.key)
        self.add_controller(keys)
        self.load()

    def header(self):
        head = Gtk.HeaderBar()
        brand = row("brand", 9, valign=Gtk.Align.CENTER)
        brand.append(emblem())
        brand.append(Gtk.Label(label="달꽃 퀼트"))
        head.pack_start(brand)
        self.progress = row("progress", 12)
        meter = row("meter", 3, homogeneous=True, valign=Gtk.Align.CENTER)
        self.stitches = [row("stitch") for _ in PLAN]
        for stitch in self.stitches:
            meter.append(stitch)
        self.total = text("", "total")
        self.progress.append(meter)
        self.progress.append(self.total)
        head.set_title_widget(self.progress)
        self.status = text("", "status")
        head.pack_end(self.status)
        return head

    def board(self):
        table = column("table", hexpand=True)
        bar = row("sectionbar", 12)
        self.title_text = text("작업판", "title")
        self.empty = text("", "count", True)
        self.switch = button("완성 견본", "tool", self.toggle)
        bar.append(self.title_text)
        bar.append(self.empty)
        bar.append(self.switch)
        table.append(bar)
        grid = Gtk.Grid(column_homogeneous=True, row_homogeneous=True,
                        vexpand=True, hexpand=True, css_classes=["binding"])
        for index, (pos, n) in enumerate(PLAN.items()):
            mount, image = sample(n)
            tile = button(None, "tile", self.pick, pos)
            tile.set_child(row("rim", can_target=False))
            mount.add_overlay(tile)
            tag = Gtk.Label(css_classes=["tag"], halign=Gtk.Align.CENTER,
                            valign=Gtk.Align.END, can_target=False)
            mount.add_overlay(tag)
            grid.attach(mount, index % 4, index // 4, 1, 1)
            self.cells[pos] = tile, image, tag
        frame = Gtk.AspectFrame(ratio=4/3, obey_child=False, vexpand=True, hexpand=True)
        frame.set_child(grid)
        table.append(frame)
        return table

    def basket(self):
        basket = column("basket")
        bar = row("sectionbar")
        bar.append(text("천 바구니", "title", True))
        self.left = text("", "count")
        bar.append(self.left)
        basket.append(bar)
        self.listing = column("listing", 8, homogeneous=True, vexpand=True)
        for n, (name, detail) in FABRICS.items():
            swatch = button(None, "swatch", self.pick, n)
            content = row("entry", 12)
            holder = Gtk.AspectFrame(ratio=1., obey_child=False, css_classes=["sample"])
            holder.set_child(sample(n)[0])
            content.append(holder)
            names = column("names", 3, hexpand=True, valign=Gtk.Align.CENTER)
            names.append(text(f"{n}번  {name}", "name"))
            names.append(text(detail, "description"))
            content.append(names)
            qty = text("", "qty")
            content.append(qty)
            swatch.set_child(content)
            self.stock[n] = swatch, qty
            self.listing.append(swatch)
        basket.append(self.listing)
        return basket

    def footer(self):
        panel = row("footer", 12)
        self.detail = Gtk.Stack(css_classes=["info"], valign=Gtk.Align.CENTER)
        self.detail.add_named(emblem(empty=True), "base")
        self.detail.add_named(Gtk.Image.new_from_icon_name("dialog-warning-symbolic"), "alert")
        self.detail.add_named(emblem(), "whole")
        for n in FABRICS:
            self.detail.add_named(sample(n)[0], str(n))
        panel.append(self.detail)
        note = column("note", 3, hexpand=True, valign=Gtk.Align.CENTER)
        self.lead = text("", "lead")
        self.hint = text("", "hint")
        note.append(self.lead)
        note.append(self.hint)
        panel.append(note)
        self.cancel = button("선택 해제", "tool", self.cancel_action)
        self.retry = button("다시 저장", "retry", self.retry_save)
        self.undo = button("되돌리기", "undo", self.rewind)
        for item in (self.cancel, self.retry, self.undo):
            item.set_valign(Gtk.Align.CENTER)
            panel.append(item)
        return panel

    def recovery(self):
        pane = column("recovery", 12, halign=Gtk.Align.CENTER, valign=Gtk.Align.CENTER)
        self.problem = text("", "title")
        pane.append(self.problem)
        pane.append(text("원본을 그대로 두었습니다. 파일을 확인한 뒤 다시 읽어 주세요.", "hint"))
        path = text("$XDG_DATA_HOME/dalkkot-quilt/board.json", "file")
        path.set_max_width_chars(62)
        path.set_wrap(True)
        path.set_selectable(True)
        pane.append(path)
        self.reload = button("다시 읽기", "retry", self.load)
        self.reload.set_halign(Gtk.Align.START)
        pane.append(self.reload)
        return pane

    def resize(self, _area, width, height):
        GLib.idle_add(self.adjust_size, width >= 1060 and height >= 660)

    def adjust_size(self, roomy):
        if self.surface.has_css_class("roomy") != roomy:
            mark(self.surface, "roomy", roomy)
            self.listing.set_spacing(14 if roomy else 8)

    def block(self, reason):
        self.locked = True
        self.status.set_text("기록 확인 필요")
        mark(self.status, "fault", True)
        self.progress.set_visible(False)
        self.problem.set_text(reason)
        self.pages.set_visible_child_name("recovery")
        self.reload.grab_focus()

    def load(self, *_):
        try:
            self.order = read_order()
        except (OSError, ValueError):
            self.block("작업 기록을 읽을 수 없어요")
            return
        self.locked = self.preview = False
        self.pending = None
        self.clear()
        self.progress.set_visible(True)
        self.pages.set_visible_child_name("board")
        self.refresh()
        self.next_empty().grab_focus()

    def clear(self):
        self.place = self.piece = self.wrong = self.event = None

    def next_empty(self, after=None, match=None):
        positions = list(PLAN)
        if after:
            i = positions.index(after) + 1
            positions = positions[i:] + positions[:i]
        for p in positions:
            if p not in BASE and p not in self.order and (not match or PLAN[p] == match):
                return self.cells[p][0]
        return self.switch

    def key(self, _controller, key, _code, mods):
        if self.locked:
            return False
        if key == Gdk.KEY_Escape:
            if self.preview:
                self.toggle()
            elif self.pending or self.place or self.piece:
                self.cancel_action()
            else:
                return False
        elif key == Gdk.KEY_F2:
            self.toggle()
        elif (key in (Gdk.KEY_z, Gdk.KEY_Z) and mods & Gdk.ModifierType.CONTROL_MASK
              and not mods & (Gdk.ModifierType.SHIFT_MASK | Gdk.ModifierType.ALT_MASK)):
            self.rewind()
        else:
            return False
        return True

    def toggle(self, *_):
        if self.pending or self.locked:
            return
        if self.preview:
            self.preview = False
            self.refresh()
            self.resume_focus.grab_focus()
        else:
            self.resume_focus = self.get_focus()
            if self.resume_focus in (None, self.switch):
                self.resume_focus = (self.stock[PLAN[self.place]][0] if self.place
                                     else self.next_empty(match=self.piece))
            self.preview = True
            self.refresh()
            self.switch.grab_focus()

    def cancel_action(self, *_):
        if self.locked or self.preview or not (self.pending or self.place or self.piece):
            return
        if self.pending:
            focus = self.undo if self.pending[1] else self.stock[PLAN[self.place]][0]
            self.pending = None
        else:
            focus = self.cells[self.place][0] if self.place else self.stock[self.piece][0]
            self.place = self.piece = self.wrong = None
        self.refresh()
        focus.grab_focus()

    def pick(self, widget, key):
        if self.locked or self.preview or self.pending or not widget.is_sensitive():
            return
        self.wrong = None
        if key in PLAN:
            self.place = key if key != self.place else None
        else:
            self.piece = key if key != self.piece else None
        if self.place and self.piece:
            if PLAN[self.place] == self.piece:
                self.commit(self.place, False)
                return
            self.wrong, self.piece = self.piece, None
        self.refresh()
        if self.place:
            self.stock[PLAN[self.place]][0].grab_focus()
        elif self.piece:
            self.next_empty(match=self.piece).grab_focus()

    def rewind(self, *_):
        if not (self.locked or self.preview or self.pending) and self.order:
            self.commit(self.order[-1], True)

    def retry_save(self, *_):
        if self.pending:
            self.commit(*self.pending)

    def commit(self, pos, undo):
        candidate = self.order[:-1] if undo else self.order + (pos,)
        try:
            save_order(self.order, candidate)
        except ValueError:
            self.block("작업 기록이 바뀌었거나 손상됐어요")
            return
        except OSError:
            self.pending = pos, undo
            if not undo:
                self.piece = self.wrong = None
            self.refresh()
            self.retry.grab_focus()
            return
        self.order = candidate
        self.pending = None
        self.clear()
        self.event = pos, undo
        self.refresh()
        destination = self.cells[pos][0] if undo else self.next_empty(pos)
        destination.grab_focus()

    def feedback(self, left):
        if self.pending:
            pos, undo = self.pending
            action = "되돌리기" if undo else "놓기"
            return ("alert", f"저장 실패 · {pos}의 {PLAN[pos]}번 {action}를 보류했어요",
                    f"놓은 {12-left}칸과 남은 {left}장을 유지했어요. 저장 위치를 확인하세요.", "error")
        if self.preview:
            return ("whole", "완성 견본을 보고 있어요",
                    "작업판으로 돌아가려면 위 버튼이나 Esc를 누르세요.", "")
        if not left:
            pos = self.order[-1]
            return (PLAN[pos], "열두 칸을 모두 채웠어요",
                    f"마지막 조각은 {pos}의 {PLAN[pos]}번입니다. 완성 견본에서 전체 무늬를 보세요.", "success")
        if self.place:
            p, n = self.place, PLAN[self.place]
            name, side = FABRICS[n]
            if self.wrong:
                wrong = self.wrong
                parts = f"고른 {wrong}번  ·  {FABRICS[wrong][1]}     다시 고를 {n}번  ·  {side}"
                return (n, f"{p}에는 {n}번 {name}이 맞아요", parts, "error")
            return (n, f"{p}에 놓을 {n}번 {name}을 고르세요",
                    f"{side}  ·  바구니에서 조각을 누르면 바로 놓입니다.", "")
        if self.piece:
            n = self.piece
            return (n, f"{n}번 {FABRICS[n][0]}을 놓을 자리를 고르세요",
                    f"{FABRICS[n][1]}  ·  같은 번호가 적힌 빈칸을 누르세요.", "")
        if self.event:
            pos, undo = self.event
            n = PLAN[pos]
            lead = f"{pos}에서 {n}번을 뺐어요" if undo else f"{pos}에 {n}번 {FABRICS[n][0]}을 놓았어요"
            hint = f"{n}번 한 장을 바구니에 돌려놨어요." if undo else "이어서 놓을 자리를 고르세요."
            return (n, lead, hint, "success")
        if self.order:
            pos = self.order[-1]
            return (PLAN[pos], "이어서 작업하세요",
                    f"마지막 조각은 {pos}의 {PLAN[pos]}번입니다. 남은 빈칸은 {left}개예요.", "")
        return ("base", "놓을 자리를 고르세요", "＋는 빈칸, ✓는 놓은 자리예요. 천부터 골라도 됩니다.", "")

    def refresh(self):
        done = BASE.union(self.order)
        counts = Counter(n for p, n in PLAN.items() if p not in done)
        left = sum(counts.values())
        active = not self.preview and self.pending is None
        self.status.set_text("저장 실패" if self.pending else "저장됨" if self.order or self.event else "자동 저장")
        mark(self.status, "fault", bool(self.pending))
        self.total.set_text(f"{len(done)} / 12칸")
        self.empty.set_text(f"{'실제 ' if self.preview else ''}빈칸 {left}개")
        self.left.set_text(f"{left}장 남음")
        self.title_text.set_text("완성 견본" if self.preview else "작업판")
        self.switch.set_label("작업판으로" if self.preview else "완성 견본 보기")
        self.switch.set_sensitive(not self.pending)
        describe(self.switch, self.switch.get_label() + " (F2)")
        for index, stitch in enumerate(self.stitches):
            mark(stitch, "filled", index < len(done))
        for p, (tile, image, tag) in self.cells.items():
            n, filled = PLAN[p], p in done
            chosen = p == self.place and not self.preview
            tag.set_text(f"{'✓' if filled else '+'} {p} · {n}번")
            tag.set_visible(not self.preview)
            mark(tag, "filled", filled)
            mark(tag, "chosen", chosen)
            mark(tag, "match", self.piece == n and not filled and active)
            mark(tile, "chosen", chosen)
            image.set_paintable(cloth(n, not self.preview, not filled and not self.preview))
            tile.set_sensitive(active and not filled)
            tile.set_cursor_from_name("pointer" if tile.is_sensitive() else "default")
            state = "놓음" if filled else ("선택" if chosen else "빈칸")
            describe(tile, f"{p} · {n}번 {FABRICS[n][0]} · {FABRICS[n][1]} · {state}")
        for n, (swatch, qty) in self.stock.items():
            qty.set_text(f"{counts[n]}장")
            mark(swatch, "out", counts[n] == 0)
            mark(swatch, "wrong", active and self.wrong == n)
            mark(swatch, "match", active and PLAN.get(self.place) == n)
            mark(swatch, "chosen", active and self.piece == n)
            swatch.set_sensitive(active and counts[n] > 0)
            swatch.set_cursor_from_name("pointer" if swatch.is_sensitive() else "default")
            describe(swatch, f"{n}번 {FABRICS[n][0]} · {FABRICS[n][1]} · 남은 천 {counts[n]}장")
        icon, title, hint, tone = self.feedback(left)
        self.detail.set_visible_child_name(str(icon))
        self.lead.set_text(title)
        self.hint.set_text(hint)
        for style in ("error", "success"):
            mark(self.panel, style, tone == style)
        self.undo.set_visible(not self.pending)
        self.undo.set_sensitive(active and bool(self.order))
        self.undo.set_label(f"↶  {self.order[-1]} 되돌리기" if self.order else "↶  되돌리기")
        describe(self.undo, self.undo.get_label() + " (Ctrl+Z)")
        self.retry.set_visible(bool(self.pending))
        self.cancel.set_visible(not self.preview and bool(self.pending or self.place or self.piece))
        self.cancel.set_label("취소" if self.pending else "선택 해제")
        describe(self.cancel, self.cancel.get_label() + " (Esc)")


def activate(app):
    if not app.get_active_window():
        css = Gtk.CssProvider()
        css.load_from_data(CSS)
        Gtk.StyleContext.add_provider_for_display(Gdk.Display.get_default(), css,
                                                  Gtk.STYLE_PROVIDER_PRIORITY_APPLICATION)
        Studio(app).present()
    else:
        app.get_active_window().present()


if __name__ == "__main__":
    application = Gtk.Application(application_id="org.dalkkot.Quilt")
    application.connect("activate", activate)
    raise SystemExit(application.run(None))
