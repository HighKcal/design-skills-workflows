import gi
gi.require_version("Gtk", "4.0")
from gi.repository import Gtk

tiles = dict(zip((a + b for a in 'ABC' for b in '1234'),
                 (24, 17, 71, 24, 17, 31, 31, 71, 24, 71, 17, 24)))
stock = {17:3, 71:3, 31:1, 24:0}
names = {17:'쪽달 · 왼쪽 변', 71:'쪽달 · 오른쪽 변', 31:'겨자별', 24:'살구꽃'}
done = set("A1 A4 B2 C1 C4".split())
cells = {}
cards = {}
piece = None
def choose(_, number):
    global piece
    piece = number
    status.set_label(f'{piece}번 {names[piece]}을 놓을 빈칸을 고르세요')
    for pos, button in cells.items():
        button.set_sensitive(pos not in done)
def put(_, pos):
    target = tiles[pos]
    if piece != target:
        status.set_label(f'{pos}은 {target}번 {names[target]}이에요. 다시 골라 주세요.')
        return
    done.add(pos)
    stock[piece] -= 1
    status.set_label(f'{pos}에 {piece}번 놓음 · 빈칸 {12 - len(done)}개')
    refresh()
def refresh():
    for pos, button in cells.items():
        button.set_label(f"{pos}  {tiles[pos]}번\n" + ('✓' if pos in done else names[tiles[pos]]))
        button.set_sensitive(False)
    for number, button in cards.items():
        button.set_label(f"{number}번 {names[number]}    {stock[number]}장")
        button.set_sensitive(stock[number] > 0)
def start(app):
    global status
    win = Gtk.ApplicationWindow(application=app, title='퀼트', default_width=780, default_height=560)
    column = Gtk.Box(orientation=Gtk.Orientation.VERTICAL, spacing=10)
    win.set_child(column)
    basket = Gtk.Box(homogeneous=True, height_request=96)
    column.append(basket)
    for number in stock:
        button = cards[number] = Gtk.Button()
        button.connect('clicked', choose, number)
        basket.append(button)
    status = Gtk.Label(label='조각을 고르세요', height_request=60)
    column.append(status)
    paper = Gtk.Grid(column_homogeneous=True, row_homogeneous=True, hexpand=True, vexpand=True)
    column.append(paper)
    for i, pos in enumerate(tiles):
        button = cells[pos] = Gtk.Button()
        button.connect('clicked', put, pos)
        paper.attach(button, i%4, i//4, 1, 1)
    refresh()
    win.present()
app = Gtk.Application()
app.connect('activate', start)
app.run()
