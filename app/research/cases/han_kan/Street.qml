import QtQuick
import QtQuick.Window

Window {
    id: desk
    visible: true
    width: 1120
    height: 720
    title: "F1 – F6"
    color: "#17192d"
    property int scene: 0
    readonly property var cast: [
        ["이현","모퉁이책방"], ["서도윤","낮은담 건축사사무소"],
        ["문가람","돌계단 극장"], ["서도연","골목문화연구소"],
        ["한여름","사이정원"], ["이현우","모퉁이 독립책방"]
    ]

    Item {
        anchors.fill: parent
        focus: true
        Keys.onPressed: event => {
            if (event.key >= Qt.Key_F1 && event.key <= Qt.Key_F6) {
                desk.scene = event.key - Qt.Key_F1
                event.accepted = true
            }
        }
    }

    Window {
        width: 960
        height: 540
        visible: true
        transientParent: null
        color: "#fcf1d6"
        Print {
            person: desk.cast[desk.scene][0]
            home: desk.cast[desk.scene][1]
            address: desk.scene % 5
        }
    }

    component Print: Item {
        id: art
        width: 960
        height: 540
        required property string person
        required property string home
        required property int address
        readonly property string paper: "#fcf1d6"
        readonly property string ink: "#151a35"
        readonly property string gothic: "Noto Sans CJK KR"
        readonly property string red: "#f34a30"

        Rectangle { anchors.fill: parent; color: art.paper }
        Text {
            x: 124
            y: 38
            text: "한 칸의 도시"
            color: art.ink
            textFormat: Text.PlainText
            font.family: art.gothic
            font.weight: Font.Black
            font.pixelSize: 36
            font.letterSpacing: -1.8
        }
        Text {
            x: 55
            y: 139
            width: 497
            height: 220
            verticalAlignment: Text.AlignVCenter
            // Keep name edges stable when a guest returns in the software renderer.
            layer.enabled: true
            text: art.person
            color: art.ink
            textFormat: Text.PlainText
            font.family: art.gothic
            font.weight: Font.Black
            font.pixelSize: 168
            fontSizeMode: Text.HorizontalFit
            minimumPixelSize: 72
        }
        Text {
            x: 63
            y: 355
            width: 490
            text: art.home
            color: art.ink
            textFormat: Text.PlainText
            font.family: art.gothic
            font.weight: Font.Bold
            font.pixelSize: 51
            font.letterSpacing: -1.8
            fontSizeMode: Text.HorizontalFit
            minimumPixelSize: 30
        }

        Canvas {
            x: 412
            width: 548
            height: 540
            onPaint: {
                const layer = getContext("2d")
                layer.reset()
                let n = 48271
                function rnd() {
                    n = n * 48271 % 2147483647
                    return n/2147483647
                }
                // A single light ink. Specks disappear into the unprinted paper.
                layer.fillStyle = "#15fcf1d6"
                for (let i=0;i<7600;i++)
                    layer.fillRect(115 + rnd()*433, rnd()*541, rnd()*1.5+.55, 1)
                for (let j=0;j<300;j++)
                    layer.fillRect(rnd()*115, 472+rnd()*68, rnd()*1.5+.55, 1)
            }
            z: 1
        }
        Canvas {
            anchors.fill: parent
            antialiasing: true
            property int address: art.address
            onAddressChanged: requestPaint()
            onPaint: {
                const c = getContext("2d")
                c.reset()
                const k = art.ink, p = art.paper, r = art.red
                const b = "#264cc4", g = "#007857", o = "#ffb729", m = "#93c6bd"
                function rect(t,x,y,w,h) {
                    c.fillStyle=t
                    c.fillRect(x,y,w,h)
                }
                function path(a) {
                    c.beginPath()
                    c.moveTo(a[0],a[1])
                    for (let i=2;i<a.length;i+=2)
                        c.lineTo(a[i],a[i+1])
                }
                function fill(t) {
                    c.fillStyle=t
                    c.fill()
                }
                function poly(t,a) { path(a); c.closePath(); fill(t) }
                function line(t,w,a) {
                    path(a)
                    c.lineWidth=w
                    c.strokeStyle=t
                    c.stroke()
                }
                function dot(t,x,y,d) {
                    c.beginPath()
                    c.arc(x,y,d,0,2*Math.PI)
                    fill(t)
                }
                function ring(t,x,y,d,w) {
                    c.beginPath()
                    c.arc(x,y,d,0,2*Math.PI)
                    c.lineWidth=w
                    c.strokeStyle=t
                    c.stroke()
                }
                function inside(a) {
                    c.save()
                    path(a)
                    c.closePath()
                    c.clip()
                }
                function shade(t,a,gap,pen) {
                    inside(a)
                    let lo=1e4,hi=-1e4,y=1e4,h=-1e4
                    for (let i=0;i<a.length;i+=2) {
                        lo=Math.min(lo,a[i]); hi=Math.max(hi,a[i])
                        y=Math.min(y,a[i+1]); h=Math.max(h,a[i+1])
                    }
                    for (let x=lo-(h-y);x<hi;x+=gap)
                        line(t,pen,[x,h,x+h-y,y])
                    c.restore()
                }
                function spot(t,a,gap,d) {
                    inside(a)
                    let lo=1e4,hi=-1e4,y=1e4,h=-1e4
                    for (let i=0;i<a.length;i+=2) {
                        lo=Math.min(lo,a[i]); hi=Math.max(hi,a[i])
                        y=Math.min(y,a[i+1]); h=Math.max(h,a[i+1])
                    }
                    c.beginPath()
                    for (let j=0;j<(h-y)/gap;j++) {
                        for (let x=lo+(j%2)*gap/2;x<hi;x+=gap) {
                            c.moveTo(x+d,j*gap+y)
                            c.arc(x,j*gap+y,d,0,Math.PI*2)
                        }
                    }
                    fill(t)
                    c.restore()
                }

                // Forum mark, a recessed doorway.
                poly(r,[64,91,64,51,86,40,111,40,111,82,93,91,93,63,82,69,82,91])
                poly(k,[64,51,89,51,111,40,86,40])
                poly(k,[89,51,111,40,111,82,89,93])
                poly(p,[96,89,96,67,103,63,103,85])

                c.translate(535,0)
                function flag(bg,fg,h) {
                    rect(k,6,h-24,125,6)
                    rect(k,111,h-34,9,70)
                    rect(k,23,h-24,5,28)
                    rect(k,81,h-24,5,28)
                    rect(fg,7,h+6,95,76)
                    rect(bg,2,h,95,76)
                }
                function leaf(t,x,y,ex,ey,w) {
                    const dx=ex-x, dy=ey-y
                    const f=w/Math.sqrt(dx*dx+dy*dy)
                    c.beginPath()
                    c.moveTo(x,y)
                    c.quadraticCurveTo(x+dx*.45-dy*f,y+dy*.45+dx*f,ex,ey)
                    c.quadraticCurveTo(x+dx*.55+dy*f,y+dy*.55-dx*f,x,y)
                    fill(t)
                }
                function pot(x,y,s,t,foliage,shadow) {
                    c.save()
                    c.translate(x,y)
                    c.scale(s,s)
                    for (let j=0;j<8;j++) {
                        const a=(j-3.4)*.43
                        const d=34+((j*13)%19)
                        leaf(j%3===1?shadow:foliage,0,-32,d*Math.sin(a),-32-d*Math.cos(a),14)
                    }
                    poly(t,[-19,-32,19,-32,14,0,-14,0])
                    poly(shadow,[1,-32,19,-32,14,0,-8,0])
                    rect(t,-21,-36,42,7)
                    rect(k,0,-36,21,7)
                    c.restore()
                }
                function lamp(x,y,s,t) {
                    line(k,3,[x,y-65*s,x,y])
                    dot(o,x,y+11*s,9*s)
                    poly(t,[x-24*s,y+12*s,x-7*s,y-7*s,x+7*s,y-7*s,x+24*s,y+12*s])
                    rect(t,x-5*s,y-12*s,10*s,12*s)
                }
                function book(x,y,w,h,t) {
                    rect(t,x,y-h,w,h)
                    rect(k,x+1,y-h+6,w-2,2)
                    rect(p,x+2,y-10,w-4,4)
                }
                function books(x,y,idx) {
                    const a=[r,p,b,o,p,m,r,b,r,p,o]
                    let dx=0
                    for (let i=0;i<9;i++) {
                        const j=(i+idx)%a.length
                        const w=7+j*5%8
                        book(x+dx,y,w,30+j*11%17,a[j])
                        dx+=w+1
                    }
                }
                function bookshop() {
                    // Flat-roof corner, two recessed windows above the awning.
                    rect(r,107,-2,330,475)
                    rect(k,142,-2,108,103)
                    rect(k,296,-2,111,103)
                    for (const x of [142,296]) {
                        rect(b,x,-2,98,95)
                        poly(k,[x,70,x+74,-2,x+106,-2,x+106,100,x,100])
                        rect(p,x+43,-2,5,97)
                        rect(p,x,-2,4,97)
                        rect(p,x+91,-2,4,97)
                        rect(p,x,50,96,4)
                        rect(p,x-5,93,114,8)
                        poly(k,[x-5,101,x+109,101,x+110,109,x+17,109])
                    }
                    poly(k,[107,-2,126,-2,126,471,107,479])
                    shade(p,[107,0,126,0,126,471,107,479],6,2)
                    rect(k,128,178,300,298)
                    rect(o,138,194,270,264)
                    poly(r,[138,197,409,197,409,290,138,243])
                    rect(k,148,250,122,204)
                    for (let i=0;i<3;i++) {
                        const y=306+i*59
                        books(153,y,i*3)
                        rect(p,148,y,122,5)
                    }
                    spot(k,[260,2,288,2,288,100,260,100],6,1.2)
                    rect(k,279,198,12,262)
                    rect(b,291,197,119,260)
                    rect(p,302,219,95,145)
                    rect(m,309,224,86,139)
                    poly(b,[309,283,356,224,396,224,396,362,309,362])
                    spot(k,[309,224,356,224,309,283],6,1.3)
                    poly(k,[309,362,395,249,395,362])
                    poly(p,[309,315,374,224,385,224,319,315])
                    rect(k,304,378,93,65)
                    rect(b,310,383,86,58)
                    shade(k,[310,441,396,383,396,441],6,1.4)
                    rect(k,294,310,19,40)
                    rect(p,296,310,8,36)
                    lamp(208,232,1,p)
                    rect(r,128,439,149,23)
                    rect(k,128,457,149,14)
                    // Projected scallops on the striped awning.
                    rect(k,62,181,377,26)
                    for (let j=0;j<9;j++) {
                        const x=61+j*46, t=j%2===0?r:p
                        poly(t,[x+48,125,x+94,125,x+46,186,x,186])
                        rect(t,x,185,46,13)
                        c.beginPath(); c.arc(x+23,197,23,0,Math.PI); fill(t)
                        if (j%2===0)
                            spot(k,[x,185,x+46,185,x+46,200,x,200],5,1)
                    }
                    rect(k,106,118,341,8)
                    // Hanging book device.
                    flag(b,k,51)
                    poly(p,[18,71,44,83,44,112,18,100])
                    poly(p,[49,83,81,71,81,100,49,112])
                    poly(p,[26,62,45,72,45,77,26,67])
                    poly(p,[49,72,70,62,70,67,49,77])
                    // Pavement, chalkboard and pot.
                    poly(b,[-121,543,122,471,440,471,442,543])
                    poly(k,[-63,529,143,473,418,473,303,492,143,492,80,529])
                    line(k,5,[24,500,145,500])
                    shade(p,[-8,528,126,528,204,507,74,507],7,2)
                    poly(r,[169,487,201,378,279,378,251,487])
                    poly(k,[251,487,279,378,298,467,281,467,274,433,262,487])
                    poly(p,[185,466,207,390,263,390,244,466])
                    for(let j=0;j<2;j++) {
                        const x=199-j*10, y=395+j*35
                        rect(b,x+6,y,21,27)
                        rect(r,x+30,y+4,20,23)
                        rect(k,x,y+22,56,7)
                    }
                    pot(109,483,1.62,r,g,k)
                }
                function studio() {
                    const a="#00705f", u="#a5d7ba", z="#f56331"
                    // Ribbon window, a slab that overhangs the work space.
                    rect(u,117,-1,310,472)
                    rect(k,120,25,330,103)
                    for (let j=0;j<4;j++) {
                        const x=151+j*82
                        rect(a,x,37,72,82)
                        poly(u,[x,37,x+46,37,x,83])
                        line(p,3,[x+68,38,x+68,117])
                        rect(p,x,95,72,3)
                    }
                    rect(k,99,127,330,37)
                    poly(k,[53,152,170,190,440,190,440,152])
                    rect(z,53,127,397,25)
                    rect(p,117,152,10,306)
                    rect(a,127,152,19,306)
                    rect(k,146,163,280,294)
                    rect(p,168,180,257,240)
                    poly(u,[168,170,425,170,425,296,309,296,209,211,168,211])
                    poly(a,[167,164,426,164,426,200,277,200,257,188,168,188])
                    shade(k,[226,192,426,193,426,214,262,214],6,2)
                    spot(a,[168,208,425,208,425,296,309,296],6,1.2)
                    rect(z,178,217,83,61)
                    poly(p,[189,264,189,242,213,229,213,243,236,232,236,264])
                    rect(z,202,246,11,19)
                    rect(a,275,224,61,44)
                    line(p,2,[282,253,282,232,303,232,303,242,324,242,324,260,294,260,294,246])
                    line(p,2,[314,254,314,234,328,234])
                    rect(p,269,285,75,18)
                    rect(k,158,176,8,230)
                    rect(k,350,179,10,281)
                    rect(z,361,181,74,280)
                    rect(k,374,197,54,191)
                    rect(a,379,201,51,187)
                    poly(p,[379,205,427,205,426,238,379,315])
                    poly(u,[379,336,425,255,425,278,379,353])
                    rect(k,366,270,9,62)
                    // Folding arm lamp and a stepped maquette.
                    line(k,5,[315,339,335,305,312,280])
                    dot(z,335,305,6); dot(k,310,335,10)
                    poly(a,[316,269,323,286,291,296,280,277])
                    dot(z,288,293,6)
                    rect(a,215,324,75,16)
                    poly(k,[217,323,229,312,278,312,289,323])
                    rect(a,248,297,16,25)
                    rect(p,244,330,20,8)
                    rect(z,181,337,166,14)
                    rect(k,183,351,164,6)
                    rect(a,194,357,35,66)
                    line(k,7,[322,351,339,426]); line(k,7,[322,351,289,424])
                    rect(k,294,386,50,12)
                    // Forecourt. Each cutout in this wall exposes one dark reveal.
                    poly(a,[-114,544,125,463,437,463,438,544])
                    poly(k,[-57,539,106,474,440,472,364,487,232,487,51,539])
                    rect(z,70,365,221,108)
                    rect(z,57,355,240,12)
                    poly(k,[291,364,302,358,302,468,291,473])
                    rect(k,70,459,222,15)
                    for (let i=0;i<6;i++) {
                        for (let j=0;j<2;j++) {
                            const x=76+i*36, y=370+j*43
                            poly(k,[x,y+33,x,y,x+31,y,x+31,y+33])
                            poly(p,[x,y+33,x+31,y,x+31,y+33])
                            poly(u,[x+9,y+33,x+31,y+10,x+31,y+33])
                        }
                    }
                    shade(k,[-6,542,180,496,333,496,135,542],7,2)
                    // A slim garden pine crossing the parapet.
                    line(k,8,[124,355,111,316,142,282,128,226])
                    line(k,5,[136,262,178,285]); line(k,6,[132,293,102,258])
                    line(k,5,[111,317,64,288])
                    for (const d of [[127,227,33],[98,257,31],[180,284,24],[67,288,24]]) {
                        const x=d[0],y=d[1],w=d[2]
                        c.beginPath()
                        c.arc(x,y,w,Math.PI,2*Math.PI)
                        fill(a)
                        c.beginPath()
                        c.arc(x+w*.55,y,w*.66,Math.PI,2*Math.PI)
                        fill(k)
                        rect(k,x-w+6,y-4,2*w-12,7)
                    }
                    flag(a,k,50)
                    poly(p,[24,60,24,110,78,110])
                    poly(a,[34,82,34,101,55,101])
                    for(let i=0;i<6;i++) rect(a,24,76+i*6,4,2)
                }
                function theater() {
                    const a="#be1941", u="#5936a1", l="#ffb72a"
                    // Grooved brick, deep doorway and a comb of stage fins.
                    rect(a,122,-1,312,479)
                    for (let i=0;i<7;i++) {
                        const x=152+i*42
                        rect(k,x,-1,29,110)
                        rect(r,x+7,-1,22,110)
                        rect(l,x+7,-1,4,110)
                    }
                    rect(k,112,78,340,382)
                    rect(u,129,172,286,272)
                    rect(k,150,186,237,251)
                    rect(l,158,201,223,185)
                    rect(p,158,201,223,93)
                    // A beam between the folds, seen through the foyer.
                    poly(u,[149,201,257,201,339,307,149,307])
                    poly(k,[150,202,217,202,256,252,150,291])
                    for (let i=0;i<2;i++) {
                        c.save()
                        if(i) {c.translate(539,0);c.scale(-1,1)}
                        c.beginPath()
                        c.moveTo(158,199); c.lineTo(233,199)
                        c.bezierCurveTo(228,256,210,289,182,299)
                        c.quadraticCurveTo(200,318,204,423)
                        c.lineTo(150,423); c.lineTo(150,199)
                        fill(a)
                        c.beginPath()
                        c.moveTo(166,201); c.lineTo(201,201)
                        c.quadraticCurveTo(201,262,162,294)
                        c.lineTo(174,330); c.lineTo(189,423); c.lineTo(165,423)
                        fill(r)
                        c.beginPath()
                        c.moveTo(219,205)
                        c.quadraticCurveTo(212,259,177,294)
                        c.quadraticCurveTo(190,318,193,423)
                        c.lineWidth=4; c.strokeStyle=k;c.stroke()
                        line(l,7,[151,294,185,300])
                        rect(l,181,301,4,20); dot(l,183,323,4)
                        c.restore()
                    }
                    rect(k,201,355,137,83)
                    for(let j=0;j<3;j++) {
                        for (let i=0;i<3;i++) {
                            const x=222+i*47-j*6, y=342+j*30
                            dot(k,x,y,22)
                            dot(j===1?a:r,x,y,18)
                            rect(j===1?a:r,x-18,y,36,20)
                            rect(k,x-18,y+4,36,7)
                        }
                    }
                    rect(r,391,208,36,218)
                    rect(l,391,208,10,218)
                    for(let i=0;i<7;i++) dot(k,414,226+i*30,6)
                    // A projecting marquee with a repeated light border.
                    poly(k,[42,151,207,218,441,218,441,152])
                    spot(u,[63,163,221,212,435,212,435,160],7,1.4)
                    rect(l,32,80,420,87)
                    rect(a,32,91,420,65)
                    rect(k,40,98,401,51)
                    rect(u,34,101,400,45)
                    rect(k,44,108,394,32)
                    rect(r,46,114,391,20)
                    for(let j=0;j<2;j++) {
                        for(let i=0;i<20;i++) dot(p,51+i*20,123+(j?1:-1)*21,4.3)
                    }
                    poly(a,[144,81,204,42,322,42,381,81,325,159,203,159])
                    poly(l,[156,81,209,49,318,49,369,81,319,151,208,151])
                    poly(k,[168,81,214,56,313,56,357,81,314,144,213,144])
                    for(let i=0;i<9;i++) {
                        const x=202+i*15
                        poly(i%2?u:a,[263,137,x,82-Math.sin(i/8*Math.PI)*17,x+15,82-Math.sin((i+1)/8*Math.PI)*17])
                    }
                    dot(l,262,132,12)
                    // Side sign with the silhouette of a movie camera.
                    rect(k,9,29,147,7)
                    rect(k,20,24,8,43)
                    rect(k,82,24,8,43)
                    rect(k,18,61,77,79)
                    dot(k,52,101,47)
                    dot(l,49,99,45)
                    dot(a,49,99,38)
                    rect(p,25,97,34,22)
                    dot(p,35,87,9);dot(p,54,87,9)
                    poly(p,[62,101,75,94,75,120,62,114])
                    poly(u,[-110,545,141,461,430,461,438,545])
                    poly(k,[-39,533,146,463,416,467,290,490,221,485,103,534])
                    for(let j=0;j<3;j++) {
                        rect(l,116-j*9,425+j*18,326+j*9,6)
                        rect(r,116-j*9,431+j*18,326+j*9,14)
                        rect(k,116-j*9,431+j*18,326+j*9,8)
                    }
                    // Ticket kiosk.
                    rect(k,72,254,89,224)
                    rect(a,59,255,90,225)
                    rect(l,69,271,68,112)
                    rect(k,76,280,55,96)
                    rect(u,81,282,44,87)
                    dot(k,103,339,13)
                    c.beginPath(); c.arc(103,375,22,Math.PI,2*Math.PI); fill(k)
                    dot(k,95,330,8)
                    poly(p,[78,281,120,281,78,346])
                    rect(k,49,241,127,13)
                    rect(r,49,241,111,11)
                    rect(k,42,379,118,13)
                    rect(r,42,379,104,6)
                    rect(r,68,400,68,65)
                    for(let i=0;i<5;i++) rect(a,68+i*13,400,7,65)
                    // Low velvet rope.
                    for(let i=0;i<2;i++) {
                        const x=197+i*159
                        rect(k,x-5,375,10,121)
                        dot(k,x,373,12)
                        dot(l,x-2,370,9)
                        rect(k,x-18,491,36,8)
                    }
                    c.beginPath(); c.moveTo(197,395)
                    c.quadraticCurveTo(277,487,356,395)
                    c.lineWidth=10; c.strokeStyle=a; c.stroke()
                    shade(p,[-7,540,116,515,281,515,152,540],8,2)
                }
                function lab() {
                    const a="#13519b", f="#ee5830", u="#80c9cd", y="#f8b72f"
                    // Brick wall and balcony over the field office.
                    rect(f,115,-1,320,474)
                    rect(k,135,-1,289,85)
                    rect(a,150,-1,280,85)
                    poly(u,[150,62,288,-1,432,-1,432,62])
                    for(let i=0;i<5;i++) rect(k,154+i*70,-1,6,87)
                    rect(p,150,23,285,5)
                    rect(p,134,45,302,5)
                    rect(k,90,39,345,7)
                    for(let i=0;i<15;i++) rect(k,90+i*24,46,5,53)
                    rect(k,89,85,340,23)
                    rect(u,84,81,352,16)
                    for (let j=0;j<12;j++) {
                        const top=115+j*29
                        rect(k,115,top,302,2)
                        for(let i=0;i<5;i++) rect(k,130+i*74+(j%2)*34,top,2,29)
                    }
                    poly(a,[115,106,425,106,425,158,176,158])
                    spot(u,[115,106,425,106,425,158,176,158],6,1.3)
                    rect(k,146,138,297,316)
                    rect(y,159,150,280,298)
                    rect(k,172,167,95,215)
                    rect(a,178,174,80,201)
                    poly(u,[178,174,258,174,258,222,178,320])
                    rect(k,158,218,285,9)
                    spot(a,[178,192,258,192,258,222,178,320],6,1.2)
                    rect(k,159,270,9,67)
                    rect(k,172,397,93,38)
                    rect(y,177,401,87,34)
                    rect(k,278,146,12,313)
                    rect(p,176,182,79,5)
                    // Reading room map under a glass awning.
                    rect(k,291,168,139,208)
                    rect(u,302,176,128,192)
                    rect(a,302,190,135,179)
                    rect(p,312,199,110,155)
                    poly(f,[312,199,379,199,339,257,312,246])
                    poly(y,[372,230,392,199,425,199,425,227,396,245])
                    poly(u,[312,253,330,261,312,284])
                    poly(a,[402,253,424,239,424,264])
                    poly(y,[312,293,364,292,349,350,312,350])
                    poly(f,[375,297,422,330,422,354,355,354])
                    poly(u,[385,293,397,275,426,285,426,321])
                    poly(a,[322,283,367,242,392,257,372,286])
                    line(k,4,[316,291,371,288,382,266,425,272])
                    line(k,3,[366,288,359,314,408,350])
                    dot(k,375,261,13)
                    poly(k,[363,266,387,266,375,284])
                    dot(p,375,261,5)
                    rect(k,297,392,145,7)
                    for (let j=0;j<3;j++)
                        rect(a,304,411+j*11,124,6)
                    rect(k,138,445,315,31)
                    rect(a,138,458,311,10)
                    // Stripes of green glass.
                    for(let j=0;j<5;j++) {
                        const x=102+68*j
                        poly(j%2===0?u:a,[x+35,130,x+103,130,x+68,184,x,184])
                        rect(k,x+1,184,68,8)
                    }
                    rect(k,134,128,313,7)
                    flag(a,k,46)
                    poly(p,[15,74,35,63,35,92,15,102])
                    poly(p,[63,73,82,63,82,92,63,103])
                    poly(y,[40,63,58,73,58,103,40,92])
                    poly(u,[-94,542,120,470,440,470,440,542])
                    poly(k,[-33,532,118,476,377,470,225,503,104,511])
                    shade(a,[-20,541,145,493,249,493,56,541],7,2)
                    // Survey bicycle with a front carrier.
                    for (const x of [89,233]) {
                        ring(k,x,441,47,9)
                        ring(p,x,441,40,3)
                        for (let j=0;j<7;j++)
                            line(k,1.4,[x+Math.cos(j*.9)*42,441+Math.sin(j*.9)*42,x,441])
                        dot(k,x,441,7)
                    }
                    line(k,6,[89,441,147,450,200,378,119,378,89,441])
                    line(k,8,[147,450,113,358])
                    line(k,7,[233,441,189,345,208,336])
                    line(k,6,[201,336,221,336])
                    line(p,4,[120,378,197,378,147,450,120,378])
                    rect(k,95,350,40,10)
                    dot(k,146,447,13)
                    dot(p,146,447,6)
                    line(k,4,[138,431,159,465,169,465])
                    poly(k,[204,349,261,349,253,381,213,381])
                    poly(a,[208,353,257,353,250,372,213,372])
                    pot(377,473,1.5,f,a,k)
                }
                function garden() {
                    const a="#007450", u="#9ac859", h="#a1d4bb", f="#f64736"
                    // Walled pocket garden cut into an arch.
                    rect(h,116,-1,323,480)
                    rect(a,137,165,266,293)
                    c.beginPath(); c.arc(270,165,133,Math.PI,Math.PI*2); fill(a)
                    rect(k,166,165,236,297)
                    c.beginPath(); c.arc(284,165,118,Math.PI,Math.PI*2); fill(k)
                    rect(u,179,161,222,295)
                    c.beginPath(); c.arc(290,161,111,Math.PI,Math.PI*2); fill(u)
                    poly(a,[179,241,402,116,402,437,179,437])
                    spot(a,[179,241,402,116,365,64,197,155],7,1.5)
                    shade(k,[179,322,396,198,396,399,179,399],8,3)
                    // A trellis wrapping the left wall.
                    for (let j=0;j<5;j++) rect(k,78+j*24,21,7,399)
                    for (let j=0;j<12;j++) rect(k,78,33+j*33,100,6)
                    rect(k,403,8,8,427)
                    line(k,9,[78,22,424,22])
                    for(let j=0;j<8;j++) rect(k,73+j*51,0,25,34)
                    // A trained vine and little coral flowers.
                    function vine(x,y,d) {
                        line(a,5,[x,y,x+4,y+d])
                        for(let j=0;j<d/23;j++) {
                            const z=y+8+j*23
                            leaf(j%3===0?k:a,x,z,x-37+(j%3)*4,z+20,19)
                            leaf(j%3===1?u:a,x,z-6,x+32,z+14,23)
                            if(j%4===1) {
                                dot(f,x-13,z+4,10)
                                dot(f,x-3,z+12,10)
                                dot(f,x-17,z+17,10)
                                dot(p,x-11,z+11,4)
                            }
                        }
                    }
                    vine(109,118,232); vine(142,85,193)
                    for (let j=0;j<6;j++) vine(154+j*53,-9-(j*31)%26,63+(j*37)%62)
                    // A bench for two in the shade.
                    rect(k,214,331,202,108)
                    rect(p,220,332,194,16)
                    rect(p,220,353,194,16)
                    rect(p,216,389,209,16)
                    rect(k,228,403,13,50)
                    rect(k,390,403,13,50)
                    rect(a,247,412,138,28)
                    poly(k,[196,454,429,454,436,478,139,478])
                    function frond(x,y,dx,dy,w,t) {
                        leaf(t,x,y,x+dx,y+dy,w)
                        line(p,1.65,[x,y,x+dx*.8,y+dy*.8])
                    }
                    frond(239,359,-30,-168,46,a)
                    frond(236,352,69,-186,44,k)
                    frond(231,356,27,-173,38,h)
                    frond(232,359,94,-98,33,a)
                    frond(234,357,-59,-119,35,k)
                    frond(226,357,34,-78,34,u)
                    // Watering can.
                    ring(f,370,334,24,8)
                    line(f,9,[350,346,309,316])
                    line(f,12,[303,324,315,307])
                    rect(f,337,327,49,61)
                    rect(k,339,325,51,7)
                    dot(a,391,356,14)
                    ring(f,390,356,16,7)
                    flag(f,k,52)
                    leaf(p,50,110,76,70,23)
                    leaf(p,45,109,21,81,18)
                    poly(u,[-100,541,125,468,431,468,433,541])
                    poly(k,[-51,533,104,478,433,467,317,504,84,533])
                    shade(a,[41,539,167,504,375,504,286,539],8,3)
                    for(let j=0;j<4;j++) {
                        const x=72+56*j
                        poly(j%2===0?f:h,[x+24,352,x+80,352,x+56,470,x,470])
                    }
                    rect(k,70,461,214,10)
                    rect(f,65,347,222,20)
                    rect(k,65,364,223,8)
                    pot(92,493,1.65,f,a,k)
                    pot(200,485,1.27,p,a,k)
                    pot(383,480,1.25,f,a,k)
                }
                if(address===1) studio()
                else if(address===2) theater()
                else if(address===3) lab()
                else if(address===4) garden()
                else bookshop()
            }
        }
    }
}
