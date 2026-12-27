"""A test fixture for Broadway input and label updates."""
from pathlib import Path
import os

import gi

gi.require_version("Gtk", "4.0")
from gi.repository import Gtk, GLib

loop = GLib.MainLoop()
window = Gtk.Window(title="터치 시험")
window.set_decorated(False)
window.set_default_size(360, 200)
window.connect("close-request", lambda *_: loop.quit())
box = Gtk.Box(orientation=Gtk.Orientation.VERTICAL, spacing=18)
box.set_halign(Gtk.Align.CENTER)
box.set_valign(Gtk.Align.CENTER)
record = Path(os.environ["XDG_DATA_HOME"]) / "counter.txt"
label = Gtk.Label(label=record.read_text() if record.exists() else "시작")
button = Gtk.Button(label="더하기")


def increment(*_):
    label.set_label("1개")
    record.write_text("1개")


button.connect("clicked", increment)
box.append(label)
box.append(button)
window.set_child(box)
window.present()
loop.run()
