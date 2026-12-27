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
position = None
def choose(_, pos):
    global position
    position = pos
    status.set_label(f'{pos}에 {tiles[pos]}번 {names[tiles[pos]]} 놓기')
    for i, card in cards.items():
        card.set_sensitive(stock[i] > 0)
def put(_, number):
    target = tiles[position]
    if number != target:
        status.set_label(f'{position}은 {target}번 {names[target]}이에요. 다시 골라 주세요.')
        return
    done.add(position)
    stock[number] -= 1
    status.set_label(f'{position}에 {number}번 놓음 · 빈칸 {12 - len(done)}개')
    refresh()
def refresh():
    for pos, button in cells.items():
        button.set_label(f"{pos}  {tiles[pos]}번\n" + ('✓' if pos in done else names[tiles[pos]]))
        button.set_sensitive(pos not in done)
    for number, button in cards.items():
        button.set_label(f"{number}번 {names[number]}    {stock[number]}장")
        button.set_sensitive(False)
def start(app):
    global status
    win = Gtk.ApplicationWindow(application=app, title='퀼트', default_width=780, default_height=560)
    column = Gtk.Box(orientation=Gtk.Orientation.VERTICAL, spacing=10)
    win.set_child(column)
    row = Gtk.Box(spacing=15, vexpand=True)
    column.append(row)
    paper = Gtk.Grid(column_homogeneous=True, row_homogeneous=True, hexpand=True)
    row.append(paper)
    for i, pos in enumerate(tiles):
        button = cells[pos] = Gtk.Button()
        button.connect('clicked', choose, pos)
        paper.attach(button, i%4, i//4, 1, 1)
    basket = Gtk.Box(orientation=Gtk.Orientation.VERTICAL, homogeneous=True)
    row.append(basket)
    for number in stock:
        button = cards[number] = Gtk.Button()
        button.connect('clicked', put, number)
        basket.append(button)
    status = Gtk.Label(label='빈칸을 고르세요', height_request=60)
    column.append(status)
    refresh()
    win.present()
app = Gtk.Application()
app.connect('activate', start)
app.run()
