import gi, math
gi.require_version('Gtk','4.0')
from gi.repository import Gtk, GLib, Gdk
import cairo
sheet=dict(zip([f'{r}{c}' for r in 'ABC' for c in '1234'],(24,17,71,24,17,31,31,71,24,71,17,24)))
used=set('A1 A4 B2 C1 C4'.split())
count={17:3,71:3,31:1,24:0}
def draw(area,c,w,h,n):
    c.translate(w/2,h/2)
    c.scale(h/2,h/2)
    c.rectangle(-1,-1,2,2)
    c.set_source_rgb(*{17:(.12,.25,.45),71:(.12,.25,.45),24:(1,.56,.42),31:(.88,.67,.22)}[n])
    c.fill()
    c.set_source_rgb(1,1,.92)
    if n in (17,71):
        c.scale(1 if n==17 else -1,1)
        c.arc(-1,0,.85,-math.pi/2,math.pi/2)
        c.fill()
    if n==24:
        for _ in range(4):
            c.arc(.42,0,.32,0,2*math.pi)
            c.fill()
            c.rotate(math.pi/2)
    if n==31:
        c.set_source_rgb(.12,.25,.45)
        c.move_to(-.8,0);c.line_to(0,-.8);c.line_to(.8,0);c.line_to(0,.8);c.fill()
def swatch(label, n, action):
    btn=Gtk.Button(tooltip_text=label)
    box=Gtk.Box(spacing=6)
    surface=cairo.ImageSurface(cairo.FORMAT_ARGB32,58,58)
    draw(None,cairo.Context(surface),58,58,n)
    tex=Gdk.MemoryTexture.new(58,58,Gdk.MemoryFormat.B8G8R8A8_PREMULTIPLIED,GLib.Bytes.new(bytes(surface.get_data())),surface.get_stride())
    pic=Gtk.Picture.new_for_paintable(tex)
    pic.set_size_request(58,58)
    pic.set_valign(Gtk.Align.CENTER)
    box.append(pic)
    text=Gtk.Label(label=label)
    box.append(text)
    btn.set_child(box)
    btn.connect('clicked',action)
    btn.label_text=text
    return btn
def activate(app):
    window=Gtk.ApplicationWindow(application=app,title='작업대의 퀼트', default_width=780,default_height=560)
    root=Gtk.Box(orientation=Gtk.Orientation.VERTICAL,spacing=12)
    window.set_child(root)
    status=Gtk.Label(label='천을 고르세요')
    root.append(status)
    canvas=Gtk.Box(orientation=Gtk.Orientation.VERTICAL,spacing=12,vexpand=True)
    root.append(canvas)
    board=Gtk.Grid(column_homogeneous=True,row_homogeneous=True,hexpand=True,vexpand=True)
    basket=Gtk.Box(spacing=6,homogeneous=True)
    canvas.append(basket);canvas.append(board)
    places={};fabrics={};active=None
    def pick(btn,n):
        nonlocal active
        active=n
        status.set_text(f'{n}번 천을 놓을 자리를 고르세요')
    def choose(btn,pos):
        nonlocal active
        if active is None:return
        if sheet[pos]!=active:
            status.set_text(f'{pos}에는 {sheet[pos]}번이 필요해요. 다시 고르세요')
            return
        used.add(pos)
        count[active]-=1
        status.set_text(f'{pos}에 놓음 · {len(used)}/12')
        active=None
        refresh()
    def refresh():
        for p,b in places.items():
            b.set_sensitive(p not in used)
            b.label_text.set_text(f'{p}\n{sheet[p]}'+(' ✓' if p in used else ''))
        for n,b in fabrics.items():
            b.label_text.set_text(f'{n}번 {count[n]}장')
            b.set_sensitive(count[n]>0)
    for i,(p,n) in enumerate(sheet.items()):
        b=swatch(p,n,lambda b,p=p:choose(b,p))
        places[p]=b
        board.attach(b,i%4,i//4,1,1)
    for n in count:
        b=swatch(str(n),n,lambda b,n=n:pick(b,n))
        fabrics[n]=b
        basket.append(b)
    refresh()
    window.present()
app=Gtk.Application()
app.connect('activate',activate)
app.run(None)
