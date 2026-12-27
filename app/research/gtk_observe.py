"""Read mapped GTK widget geometry for isolated synthetic test apps only."""
import json
import runpy
import sys
from pathlib import Path

import gi

gi.require_version("Gtk", "4.0")
from gi.repository import GLib, Gtk


def tree(root):
    """Coordinates are relative to the GTK toplevel, not the browser window."""
    items = []

    def walk(widget, parent=None):
        if not widget.get_mapped():
            return
        valid, bounds = widget.compute_bounds(root)
        if not valid:
            return
        item = dict(type=widget.__gtype__.name, parent=parent, focus=widget.has_focus(),
                    enabled=widget.is_sensitive(), rect=[
                        bounds.get_x(), bounds.get_y(), bounds.get_width(), bounds.get_height()])
        if isinstance(widget, Gtk.Label):
            item.update(text=widget.get_text(), ellipsized=widget.get_layout().is_ellipsized())
        elif isinstance(widget, (Gtk.Button, Gtk.CheckButton)):
            item["label"] = widget.get_label()
        if isinstance(widget, (Gtk.ToggleButton, Gtk.CheckButton, Gtk.Switch)):
            item["active"] = widget.get_active()
        if widget.get_tooltip_text():
            item["tip"] = widget.get_tooltip_text()
        index = len(items)
        items.append(item)
        child = widget.get_first_child()
        while child:
            walk(child, index)
            child = child.get_next_sibling()

    walk(root)
    return items


def observe(_source, condition):
    if condition & GLib.IO_HUP:
        return GLib.SOURCE_REMOVE
    request = sys.stdin.readline()
    if not request:
        return GLib.SOURCE_REMOVE
    try:
        windows = [w for w in Gtk.Window.get_toplevels() if w.get_mapped()]
        if request.startswith("size "):
            width, height = (int(value) for value in request.split()[1:])
            if len(windows) != 1:
                raise ValueError("size expects one window")
            windows[0].set_default_size(width, height)
        payload = [tree(w) for w in windows]
    except Exception as exc:
        payload = {"error": str(exc)}
    print("GTK_VIEW " + json.dumps(payload, ensure_ascii=False), flush=True)
    return GLib.SOURCE_CONTINUE


if __name__ == "__main__":
    source = Path(sys.argv[1]).resolve(strict=True)
    if not source.is_relative_to(Path.cwd()) or source.suffix != ".py":
        sys.exit("Expected an app-local Python prototype")
    sys.argv = sys.argv[1:]
    GLib.io_add_watch(sys.stdin, GLib.PRIORITY_DEFAULT, GLib.IO_IN | GLib.IO_HUP, observe)
    runpy.run_path(str(source), run_name="__main__")
