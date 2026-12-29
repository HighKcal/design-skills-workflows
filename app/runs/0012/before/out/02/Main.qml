pragma ComponentBehavior: Bound
import QtQuick
import QtQuick.Controls

Window {
    id: desk
    title: "한 칸의 도시 · 무대 진행"
    visible: true
    width: 1120
    height: 720
    minimumWidth: 1120
    minimumHeight: 720
    color: "#151a22"
    onClosing: stage.close()

    readonly property color chalk: "#f5f6f7"
    readonly property color dim: "#aeb8c6"
    readonly property color line: "#343d49"
    readonly property color mint: "#62e4c3"
    readonly property color coral: "#ff8572"
    readonly property color honey: "#ffcd76"
    readonly property string sans: "Noto Sans CJK KR"

    // The running order, unsent edits and displayed slide have separate lifetimes.
    property var people: [
        { person: "이현",  place: "모퉁이책방", memo: "사회 · 시작 인사" },
        { person: "서도윤", place: "낮은담 건축사사무소", memo: "발표 · 핀 마이크" },
        { person: "문가람", place: "돌계단 극장", memo: "발표 · 영상 먼저" },
        { person: "서도연", place: "골목문화연구소", memo: "발표 · 원격 연결" },
        { person: "한여름", place: "사이정원", memo: "대화 · 의자 추가" }
    ]
    property var drafts: [null, null, null, null, null]
    property var live: ({ slot: 0, person: "이현", place: "모퉁이책방" })
    property int cue: 1
    property int resumeSlot: 1
    property bool covered: false
    readonly property var selected: people[cue]
    readonly property string nameLine: clean(personEdit.text)
    readonly property string placeLine: clean(placeEdit.text)
    readonly property bool composing: personEdit.inputMethodComposing || placeEdit.inputMethodComposing
                                      || personEdit.preeditText.length > 0 || placeEdit.preeditText.length > 0
    readonly property bool modified: personEdit.text !== selected.person || placeEdit.text !== selected.place
    readonly property bool repeated: cue === live.slot && nameLine === live.person && placeLine === live.place
    readonly property string nameError: !nameLine ? "이름을 입력해 주세요." :
                                              nameMeasure.advanceWidth > 442 ? "이름이 너무 깁니다. 짧게 입력해 주세요." : ""
    readonly property string placeError: !placeLine ? "소속을 입력해 주세요." :
                                               placeMeasure.advanceWidth > 808 ? "소속이 너무 깁니다. 짧게 입력해 주세요." : ""
    readonly property string errorText: nameError || placeError
    readonly property bool ready: !covered && !repeated && !composing && !errorText
    readonly property int following: ((cue === live.slot || cue === 0) && resumeSlot !== cue)
                                    ? resumeSlot : (cue + 1) % people.length

    TextMetrics {
        id: nameMeasure
        font.family: desk.sans
        font.weight: Font.Black
        font.pixelSize: 56
        text: desk.nameLine
    }
    TextMetrics {
        id: placeMeasure
        font.family: desk.sans
        font.weight: Font.Bold
        font.pixelSize: 31
        text: desk.placeLine
    }

    function clean(value) {
        return value.replace(/[\u0000-\u001F\u007F-\u009F\u00AD\u034F\u061C\u115F\u1160\u180E\u200B-\u200F\u2028-\u202E\u2060-\u206F\u2800\u3164\uFE00-\uFE0F\uFEFF\uFFA0]/g, "").trim()
    }
    function number(i) { return "0" + (i + 1) }
    function leaveFields() {
        if (composing)
            Qt.inputMethod.reset()
        board.forceActiveFocus(Qt.OtherFocusReason)
    }
    function fill(i) {
        cue = i
        const copy = drafts[i] || people[i]
        personEdit.text = copy.person
        placeEdit.text = copy.place
        personEdit.cursorPosition = 0
        placeEdit.cursorPosition = 0
    }
    function prepare(i) {
        if (i === cue)
            return
        leaveFields()
        const pending = drafts.slice()
        pending[cue] = modified ? { person: personEdit.text, place: placeEdit.text } : null
        drafts = pending
        if (i !== live.slot && i !== 0)
            resumeSlot = i
        fill(i)
    }
    function resetEdits() {
        leaveFields()
        const pending = drafts.slice()
        pending[cue] = null
        drafts = pending
        fill(cue)
    }
    function startEdit() {
        personEdit.forceActiveFocus(Qt.ShortcutFocusReason)
        personEdit.selectAll()
    }
    function send() {
        if (!ready || personEdit.inputMethodComposing || placeEdit.inputMethodComposing)
            return

        const next = following
        const snapshot = { slot: cue, person: nameLine, place: placeLine }
        const saved = people.slice()
        saved[cue] = { person: snapshot.person, place: snapshot.place, memo: selected.memo }
        const pending = drafts.slice()
        pending[cue] = null

        leaveFields()
        live = snapshot
        people = saved
        drafts = pending
        resumeSlot = next
        fill(next)
    }
    function cover() { covered = !covered }

    Shortcut { sequence: "Ctrl+1"; autoRepeat: false; onActivated: desk.prepare(0) }
    Shortcut { sequence: "Ctrl+2"; autoRepeat: false; onActivated: desk.prepare(1) }
    Shortcut { sequence: "Ctrl+3"; autoRepeat: false; onActivated: desk.prepare(2) }
    Shortcut { sequence: "Ctrl+4"; autoRepeat: false; onActivated: desk.prepare(3) }
    Shortcut { sequence: "Ctrl+5"; autoRepeat: false; onActivated: desk.prepare(4) }
    Shortcut { sequence: "F2"; autoRepeat: false; onActivated: desk.startEdit() }
    Shortcut { sequence: "F5"; autoRepeat: false; onActivated: desk.send() }
    Shortcut { sequence: "F9"; autoRepeat: false; onActivated: desk.cover() }

    component Letter: Text {
        font.family: "Noto Sans CJK KR"
        font.pixelSize: 16
        font.weight: Font.Medium
        textFormat: Text.PlainText
        color: "#f5f6f7"
        verticalAlignment: Text.AlignVCenter
        elide: Text.ElideRight
        maximumLineCount: 1
    }

    component Emblem: Canvas {
        property color face: "#142742"
        property color roof: "#f15936"
        antialiasing: true
        onFaceChanged: requestPaint()
        onRoofChanged: requestPaint()
        onPaint: {
            const c = getContext("2d")
            c.reset()
            c.clearRect(0, 0, width, height)
            c.scale(width / 48, height / 48)
            function shape(points, tint) {
                c.beginPath()
                c.moveTo(points[0], points[1])
                for (let j = 2; j < points.length; j += 2)
                    c.lineTo(points[j], points[j+1])
                c.closePath()
                c.fillStyle = tint
                c.fill()
            }
            shape([2,12,24,1,46,12,24,23], roof)
            shape([2,15,22.5,25.25,22.5,47,15,43.3,15,32,9.5,29.25,9.5,40.5,2,36.75], face)
            shape([25.5,25.25,46,15,46,36.75,25.5,47], face)
        }
    }

    // The street is laid out on two 1:2 axes. Heights are measured from the pavement.
    component Lane: Canvas {
        property int shop: 0
        width: 960
        height: 540
        antialiasing: true
        smooth: true
        onShopChanged: requestPaint()
        onPaint: {
            const c = getContext("2d")
            c.reset()
            c.clearRect(0, 0, width, height)
            c.lineCap = "round"
            c.lineJoin = "round"

            const ink = "#172b45", deep = "#24416b", blue = "#3278ad", sky = "#abd5dc"
            const paper = "#fff6df", cream = "#ffdda7", sand = "#f2b375", gold = "#ffbd39"
            const red = "#f35a34", pine = "#126862", leaf = "#52a46e", lime = "#b7cf66"
            const paint = [red, "#2b68cd", "#dc3e45", "#098887", "#4e913f"][shop]
            const shade = ["#c83a29", "#1d4788", "#a3253b", "#096068", "#206449"][shop]
            const wash = ["#ffc49a", "#94c9ef", "#ffcb72", "#a0dfc7", "#d6e888"][shop]
            const paleInk = "#85b6bd", back = "#c6dddd", fog = "#e0e7da"

            function path(points, fill, edge, lineWidth) {
                c.beginPath()
                c.moveTo(points[0][0], points[0][1])
                for (let j = 1; j < points.length; ++j)
                    c.lineTo(points[j][0], points[j][1])
                if (fill) {
                    c.closePath()
                    c.fillStyle = fill
                    c.fill()
                }
                if (edge) {
                    c.strokeStyle = edge
                    c.lineWidth = lineWidth || 1.5
                    c.stroke()
                }
            }
            function dot(x, y, r, color, edge, size) {
                c.beginPath()
                c.arc(x, y, r, 0, 2 * Math.PI)
                c.fillStyle = color
                c.fill()
                if (edge) {
                    c.strokeStyle = edge
                    c.lineWidth = size || 1.5
                    c.stroke()
                }
            }
            function line(a, b, s, t) { path([a,b], null, s || ink, t) }
            function p(x,y,z) { return [766+x-y, 422+0.5*(x+y)-z] }
            function bar(x,y,z, X,Y,Z, color, size) {
                line(p(x,y,z),p(X,Y,Z),color,size)
            }
            function front(x,y,z,w,h,fill,stroke,t) {
                path([p(x,y,z),p(x+w,y,z),p(x+w,y,z+h),p(x,y,z+h)],fill,stroke,t)
            }
            function side(x,y,z,d,h,fill,stroke,t) {
                path([p(x,y,z),p(x,y+d,z),p(x,y+d,z+h),p(x,y,z+h)],fill,stroke,t)
            }
            function floor(x,y,z,w,d,fill,stroke,t) {
                path([p(x,y,z),p(x+w,y,z),p(x+w,y+d,z),p(x,y+d,z)],fill,stroke,t)
            }
            function box(x,y,z,w,d,h,south,east,lid,edge,t) {
                front(x,y+d,z,w,h,south,edge,t)
                side(x+w,y,z,d,h,east,edge,t)
                floor(x,y,z+h,w,d,lid,edge,t)
            }
            function local(x,y,s) {
                c.save()
                c.translate(x,y)
                c.scale(s,s)
            }
            function at(x,y,z,s) {
                const a=p(x,y,z)
                local(a[0],a[1],s)
            }
            function swift(x,y,s) {
                local(x,y,s)
                path([[-13,-5],[-5,-4],[0,-1],[6,-6],[14,-7],[6,-3],[0,3],[-6,-2]],ink)
                c.restore()
            }
            function tree(x,y,z,s) {
                at(x,y,z,s)
                path([[-20,1],[1,-8],[31,-4],[9,6]],"#8cb1b1")
                path([[-3,0],[-2,-28],[-16,-52],[-14,-55],[0,-36],[5,-67],[8,-66],
                      [4,-44],[17,-55],[19,-52],[4,-35],[3,1]],sand,ink,1.8)
                const parts = [[-22,-55,13],[-24,-69,12],[-10,-75,18],[-6,-92,13],
                               [8,-71,22],[15,-87,12],[24,-61,14],[10,-52,14],[-9,-54,14]]
                for (let pass=0;pass<2;++pass)
                    for (const a of parts)
                        dot(a[0],a[1],a[2]+(pass?0:1.8),pass?pine:ink)
                for (const a of parts)
                    dot(a[0]-2,a[1]-4,a[2]*0.78,a[0]<8?leaf:"#2a8666")
                for (let i=0;i<16;++i) {
                    const xx=-26+((i*19)%46), yy=-88+((i*29)%31)
                    path([[xx,yy],[xx+2,yy-4],[xx+6,yy-6],[xx+4,yy-2]],i%3?lime:pine)
                }
                path([[0,-32],[0,-58],[-10,-70]],null,ink,1.8)
                line([0,-48],[15,-68],ink,1.7)
                line([0,-54],[3,-81],ink,1.6)
                c.restore()
            }
            function plant(x,y,z,s,flowers) {
                at(x,y,z,s)
                path([[-7,0],[-10,-16],[10,-16],[7,0],[0,2]],red,ink,1.3)
                path([[2,1],[4,-15],[9,-15],[6,0]],"#b8432c")
                path([[-11,-14],[-11,-18],[11,-18],[11,-14]],cream,ink,1.3)
                for (let i=-3;i<4;++i) {
                    const tip=[i*5,-41+Math.abs(i)*6]
                    path([[0,-18],[tip[0]-4,tip[1]+7],tip,[tip[0]+4,tip[1]+7]],i%2?leaf:pine,ink,1)
                    if (flowers && i%2===0) dot(tip[0],tip[1],3,i?gold:red,ink,0.8)
                }
                c.restore()
            }

            // Far roofs against the afternoon sun.
            dot(860,120,69,"#ff8052")
            swift(563,110,0.68)
            swift(597,87,0.99)
            swift(626,108,0.56)
            path([[534,269],[973,154],[1090,480],[1009,605],[309,605],[568,475],[568,437],
                  [521,414],[521,335],[534,328]],"#c1d9db")
            box(-270,-158,-6,96,120,105,fog,back,paper,paleInk,1)
            box(-256,-145,99,59,49,32,fog,back,paper,paleInk,1)
            for(let i=0;i<4;++i) {
                front(-259+i*21,-38,61,11,21,paleInk)
                front(-259+i*21,-38,25,11,21,back)
            }
            bar(-245,-115,131,-245,-115,170,paleInk,1.4)
            bar(-257,-115,161,-233,-115,161,paleInk,1.4)
            box(-92,-302,-8,155,141,126,fog,back,paper,paleInk,1)
            box(-71,-279,118,78,100,31,fog,back,paper,paleInk,1)
            for(let i=0;i<6;++i)
                front(-83+i*24,-161,76,14,23,paleInk)

            // Sloping street, raised foundation and the opening between two houses.
            path([[520,338],[765,461],[979,354],[1012,405],[756,528],[520,410]],"#dfe6d8")
            path([[526,352],[764,471],[991,357]],null,paper,2)
            path([[533,410],[733,510],[989,382]],null,"#9cbcc6",1.1)
            box(-204,-148,-9,230,180,9,"#b0b9b3",blue,paper,ink,1.6)
            for(let i=0;i<17;++i)
                bar(-202+i*14,32,0,-202+i*14,32,-7,deep,0.8)
            for(let i=0;i<11;++i)
                bar(26,-140+i*16,0,26,-140+i*16,-8,deep,0.8)
            floor(-188,0,0,206,21,"#efd3aa")
            path([p(-160,0,0),p(-70,0,0),p(-36,24,0),p(-132,24,0)],"#b5bfb6")
            box(47,-196,-7,126,130,119,cream,deep,paper,ink)
            box(45,-198,112,130,134,5,paper,deep,cream,ink)
            for(let i=0;i<4;++i)
                front(54+i*26,-66,66,15,25,blue,ink)
            front(52,-65,6,111,42,deep,ink)
            for(let i=0;i<9;++i)
                bar(55+i*12,-64,6,55+i*12,-64,47,sky,1.3)
            box(45,-68,50,130,15,6,red,ink,gold,ink)

            // Recessed ground floor. Each tenant has a separate shop window.
            box(-166,-120,0,166,120,100,cream,blue,paper,ink,2)
            front(-161,0,7,151,77,deep,ink,2)
            front(-158,0,13,101,60,shop===2?ink:sky,ink)
            front(-49,0,3,34,71,paint,ink)
            front(-44,0,18,24,49,ink,ink)
            front(-42,0,21,20,43,sky)
            path([p(-42,0,64),p(-23,0,64),p(-42,0,31)],paper)
            bar(-22,0,26,-22,0,41,gold,2.1)
            if (shop === 0) {
                for(let j=0;j<3;++j) {
                    front(-158,0,14+17*j,101,4,sand,ink,1.2)
                    const covers=[red,cream,deep,gold,leaf,paper,paint,sky]
                    for(let i=0;i<17;++i) {
                        const a=-156+i*5.7
                        const h=7+((i*13+j*7)%7)
                        front(a,0,18+17*j,4.7,h,covers[(i*7+j*13)%8],ink,0.65)
                    }
                }
                front(-158,0,65,101,3,cream,ink,1)
            } else if (shop === 1) {
                front(-157,0,17,99,53,"#275394")
                for (let k=0;k<9;++k)
                    bar(-150+k*11,0,18,-150+k*11,0,69,blue,0.8)
                for (let k=0;k<5;++k)
                    bar(-156,0,19+11*k,-58,0,19+11*k,blue,0.8)
                path([p(-152,0,26),p(-152,0,46),p(-134,0,56),p(-116,0,46),
                      p(-116,0,26),p(-152,0,26)],null,paper,1.6)
                front(-141,0,26,9,14,red,paper,1)
                front(-99,0,21,35,28,paper,ink)
                front(-94,0,34,16,12,deep,ink)
                front(-74,0,21,7,18,sand)
            } else if (shop === 2) {
                for(let i=0;i<5;++i) {
                    const xx=-156+i*4
                    front(xx,0,15,4,55,i%2?shade:paint)
                    front(-62-i*4,0,15,4,55,i%2?paint:shade)
                }
                front(-131,0,22,45,43,gold,ink)
                const sun=p(-108,0,44)
                dot(sun[0],sun[1],12,paint,ink,1)
                path([p(-130,0,23),p(-108,0,40),p(-87,0,23)],deep)
            } else if (shop === 3) {
                front(-156,0,15,96,55,paper)
                for(let j=0;j<2;++j) {
                    for(let i=0;i<4;++i) {
                        const x=-153+23*i, z=17+24*j
                        front(x,0,z,20,21,ink,ink,1)
                        front(x+1,0,z+3,18,15,(i+j)%3?wash:gold)
                        path([p(x+1,0,z+3),p(x+8,0,z+14),p(x+18,0,z+3)],(i+j)%2?paint:deep)
                        const a=p(x+13,0,z+13)
                        dot(a[0],a[1],2.6,red)
                    }
                }
            } else {
                front(-157,0,14,98,58,pine)
                for(let i=0;i<7;++i) {
                    const x=-147+i*13
                    plant(x,0,15,0.9+0.17*(i%3),i%2===0)
                }
            }
            if (shop!==2) {
                for(let i=0;i<3;++i)
                    bar(-157+i*49,0,15,-157+i*49,0,73,ink,2.6)
            }
            box(-55,0,0,46,9,4,deep,ink,paper,ink,1)
            side(0,-120,0,120,95,deep,ink)
            side(0,-118,67,32,26,ink,paper)
            side(0,-113,69,21,19,sky)
            for(let i=0;i<11;++i)
                box(0,-117+i*10,0,28,10,66-6*i,"#86bacb",blue,paper,ink,1.25)
            for(let i=0;i<=10;i+=2)
                bar(28,-115+i*10,66-i*6,28,-115+i*10,83-i*6,ink,2.4)
            bar(28,-115,83,28,-15,23,ink,2.6)
            bar(28,-115,85,28,-15,25,cream,1)

            // Balcony, upper windows and their cast shadows.
            box(-170,-124,97,174,128,6,paper,sky,cream,ink,1.8)
            box(-166,-120,103,166,120,91,paper,sky,paper,ink,2)
            front(-166,0,181,166,12,cream)
            side(0,-120,181,120,12,blue)
            for(let j=0;j<2;++j) {
                const x=-155+j*79
                front(x+4,0,115,61,55,cream)
                front(x,0,122,60,51,deep,ink,2)
                for(let i=0;i<3;++i) {
                    const w=x+3+i*19
                    front(w,0,125,16,45,i===1?sky:blue,ink,1)
                    if(i===1)
                        path([p(w,0,170),p(w+16,0,170),p(w,0,131)],paper)
                    else
                        path([p(w,0,170),p(w+16,0,170),p(w,0,147)],sky)
                    bar(w,0,155,w+16,0,155,ink,2)
                }
                box(x-3,0,118,66,5,5,paint,shade,wash,ink,1.4)
            }
            for(let i=0;i<3;++i) {
                const y=-110+i*35
                side(0,y,120,22,51,deep,ink)
                side(0,y+3,123,16,45,i===1?ink:blue)
                side(0,y+4,128,5,36,i===1?gold:sky)
                bar(0,y,153,0,y+22,153,ink,2)
                box(0,y-2,118,5,26,5,cream,deep,paper,ink,1)
            }
            box(-172,-125,193,178,131,6,cream,blue,paper,ink,2)
            floor(-164,-117,199,162,115,wash,ink,1)
            box(-155,-109,199,71,59,40,paper,blue,cream,ink,1.7)
            front(-148,-50,203,53,26,deep,ink)
            for(let i=0;i<4;++i) front(-146+i*13,-50,205,10,22,i===1?cream:sky,ink,1)
            side(-84,-100,200,21,33,deep,ink)
            side(-84,-97,212,15,17,sky)
            box(-159,-113,239,79,67,5,paint,shade,paper,ink)
            floor(-153,-107,244,67,55,wash)
            // A small roof terrace, handrails and a shaded table.
            for(let i=0;i<5;++i)
                bar(-4,-117+28*i,199,-4,-117+28*i,216,ink,1.6)
            bar(-4,-117,216,-4,-5,216,ink,2)
            if (shop===4) {
                tree(-46,-66,199,0.77)
                plant(-88,-20,199,1.08,true)
                plant(-103,-21,199,0.72,false)
                plant(-26,-24,199,0.81,true)
            } else {
                box(-59,-64,199,20,18,14,cream,deep,paper,ink,1.3)
                bar(-49,-54,213,-49,-54,252,ink,2.2)
                const a=p(-49,-54,251)
                const b=[[-34,0],[-26,-10],[0,-14],[26,-10],[34,0],[25,10],[0,15],[-25,10]]
                local(a[0],a[1],1)
                for(let i=0;i<8;++i)
                    path([b[i],b[(i+1)%8],[0,-19]],i%2?paper:paint,ink,1)
                dot(0,-19,2.3,ink)
                c.restore()
                plant(-124,-18,199,0.76,true)
                plant(-101,-19,199,0.57,false)
            }
            for(let i=0;i<7;++i)
                bar(-163+i*27,-3,199,-163+i*27,-3,216,ink,1.6)
            bar(-163,-3,216,-1,-3,216,ink,2)
            bar(-163,-3,206,-1,-3,206,ink,1)

            // The shop canopy folds down over the display.
            if (shop===2) {
                box(-166,0,69,165,19,19,paint,shade,wash,ink,2)
                for(let j=0;j<2;++j)
                    for(let i=0;i<17;++i) {
                        const a=p(-159+i*9.5,19,73+j*11)
                        dot(a[0],a[1],2,cream)
                    }
            } else {
                for(let i=0;i<11;++i) {
                    const x=-166+15*i
                    const light=i%2 && shop!==1
                    path([p(x,0,89),p(x+15,0,89),p(x+15,24,73),p(x,24,73)],
                         light?paper:paint,ink,1.1)
                    front(x,24,66,15,7,light?cream:shade,ink,1.1)
                }
                if (shop===1) bar(-166,24,68,-1,24,68,paper,1.5)
            }
            // Projecting enamel sign with a non-verbal tenant symbol.
            bar(0,-21,150,44,-21,150,ink,3.6)
            bar(10,-21,151,10,-21,139,ink,2)
            bar(36,-21,151,36,-21,139,ink,2)
            box(6,-24,97,36,6,43,paint,ink,wash,ink,1.8)
            at(24,-18,118,1)
            c.transform(1,0.5,0,1,0,0)
            if (shop===0) {
                path([[-12,-9],[-4,-9],[0,-6],[4,-9],[12,-9],[12,8],[4,8],[0,11],[-4,8],[-12,8]],paper)
                line([0,-6],[0,11],paint,1.5)
            } else if(shop===1) {
                path([[-11,9],[-11,-3],[0,-12],[11,-3],[11,9],[-11,9]],null,paper,2.2)
                line([0,-12],[0,9],paper,1.5)
            } else if(shop===2) {
                path([[0,-14],[4,-4],[13,-4],[6,2],[8,12],[0,6],[-8,12],[-6,2],[-13,-4],[-4,-4]],cream)
            } else if(shop===3) {
                path([[-12,-7],[-4,-11],[5,-6],[12,-10],[12,7],[4,11],[-5,6],[-12,10]],paper)
                line([-4,-10],[-4,8],paint,1.5)
                line([5,-7],[5,11],paint,1.5)
            } else {
                path([[0,8],[-11,-1],[-12,-10],[-3,-6],[0,2],[4,-8],[12,-12],[10,0]],paper)
                line([0,5],[0,13],paper,2)
            }
            c.restore()

            // Pocket gardens, an A-frame and a bicycle at the corner.
            tree(-194,4,0,0.91)
            plant(-169,16,0,0.7,true)
            plant(-11,16,0,shop===4?1.17:0.75,true)
            tree(70,-77,-8,1.16)
            plant(83,-42,-8,0.83,false)
            at(-59,23,0,1)
            path([[-8,-31],[11,-23],[19,3],[2,-2]],cream,ink,1.6)
            path([[-8,-31],[11,-23],[7,8],[-13,0]],sand,ink,1.6)
            path([[-6,-26],[8,-20],[5,2],[-9,-4]],pine,ink,1)
            line([-4,-19],[4,-16],paper,1.4)
            line([-5,-14],[1,-12],paper,1.4)
            c.restore()

            at(-118,52,6,1)
            c.transform(1,0.5,0,1,0,0)
            for (let x of [-21,22]) {
                dot(x,0,14,paper,ink,2.9)
                line([x,-11],[x,11],sky,1)
                line([x-11,0],[x+11,0],sky,1)
                line([x-8,-8],[x+8,8],sky,1)
                line([x-8,8],[x+8,-8],sky,1)
            }
            path([[-21,0],[-7,-17],[15,-17],[1,0],[-21,0]],null,ink,3)
            path([[-21,0],[-7,-17],[15,-17],[1,0],[-21,0]],null,red,1.8)
            line([-9,-22],[1,0],ink,2.1)
            line([-14,-22],[-5,-22],ink,3)
            path([[22,0],[12,-25],[17,-27]],null,ink,2.2)
            dot(1,0,3.7,ink)
            path([[17,-24],[31,-24],[29,-15],[20,-15]],gold,ink,1.5)
            c.restore()

            // Foreground wall and a glimpse into the next lane.
            path([[513,445],[742,560],[430,560],[430,489]],"#86b9bd",ink,1.5)
            box(-78,159,-71,168,14,92,cream,blue,paper,ink,1.6)
            for (let i=0;i<13;++i)
                front(-73+i*12.5,173,4,6,10,deep,ink,1)
            box(-80,157,19,172,18,5,paint,shade,wash,ink,1.7)
            box(150,124,-40,145,11,74,deep,blue,sky,ink,1.7)
            box(148,122,34,149,15,4,blue,deep,paper,ink,1.6)
            tree(13,224,-14,1.10)
            tree(203,38,-47,1.08)
            at(66,65,-9,1)
            c.scale(1,0.5)
            dot(0,0,14,"#a3bbc1",deep,1.3)
            for(let i=-2;i<=2;++i) line([i*3.5,-8],[i*3.5,8],deep,0.9)
            c.restore()
        }
    }

    component Slide: Rectangle {
        id: slide
        required property int shop
        required property string person
        required property string place
        width: 960
        height: 540
        color: "#fff6df"
        clip: true
        transformOrigin: Item.TopLeft
        Lane { shop: slide.shop }
        Emblem { x: 54; y: 50; width: 52; height: 52 }
        Letter {
            x: 120; y: 47; height: 55
            color: "#172b45"
            text: "한 칸의 도시"
            font.pixelSize: 34
            font.weight: Font.Black
            font.letterSpacing: -1
        }
        Text {
            x: text.length <= 2 ? 45 : 50; y: 142; width: 457; height: 197
            text: slide.person
            textFormat: Text.PlainText
            color: "#14263f"
            font.family: "Noto Sans CJK KR"
            font.pixelSize: text.length <= 2 ? 161 : 149
            font.weight: Font.Black
            font.letterSpacing: text.length <= 2 ? 2 : -4
            fontSizeMode: Text.HorizontalFit
            minimumPixelSize: 50
            verticalAlignment: Text.AlignVCenter
        }
        TextMetrics {
            id: measure
            font.family: "Noto Sans CJK KR"
            font.pixelSize: 37
            font.weight: Font.Bold
            text: slide.place
        }
        Text {
            x: 56; y: 342; width: 448; height: 114
            text: slide.place
            textFormat: Text.PlainText
            color: "#193350"
            font.family: "Noto Sans CJK KR"
            font.pixelSize: measure.advanceWidth > 445 ? 38 : 47
            font.weight: Font.Bold
            font.letterSpacing: -1
            fontSizeMode: Text.Fit
            minimumPixelSize: 26
            wrapMode: measure.advanceWidth > 445 ? Text.WrapAnywhere : Text.NoWrap
            maximumLineCount: 2
        }
    }

    Window {
        id: stage
        transientParent: null
        visible: true
        title: "한 칸의 도시"
        width: 960
        height: 540
        minimumWidth: 960
        maximumWidth: 960
        minimumHeight: 540
        maximumHeight: 540
        color: "black"
        Slide {
            shop: desk.live.slot
            person: desk.live.person
            place: desk.live.place
        }
        Rectangle { anchors.fill: parent; color: "black"; visible: desk.covered }
    }

    component Glyph: Canvas {
        id: glyph
        required property string symbol
        property color tint: "#f5f6f7"
        width: 20
        height: width
        antialiasing: true
        onSymbolChanged: requestPaint()
        onTintChanged: requestPaint()
        onPaint: {
            const c = getContext("2d")
            c.reset()
            c.clearRect(0,0,width,height)
            c.scale(width/24,height/24)
            c.strokeStyle = tint
            c.fillStyle = tint
            c.lineWidth = 2
            c.lineCap = "round"
            c.lineJoin = "round"
            function stroke(a) {
                c.beginPath()
                c.moveTo(a[0],a[1])
                for(let i=2;i<a.length;i+=2) c.lineTo(a[i],a[i+1])
                c.stroke()
            }
            function circle(x,y,r) {
                c.beginPath()
                c.arc(x,y,r,0,Math.PI*2)
                c.stroke()
            }
            switch (symbol) {
            case "hide":
                stroke([2,2,22,22])
                c.beginPath()
                c.moveTo(5,7)
                c.quadraticCurveTo(3,9,1,12)
                c.quadraticCurveTo(8,22,16,18)
                c.moveTo(9,5)
                c.quadraticCurveTo(16,3,23,12)
                c.quadraticCurveTo(22,14,20,16)
                c.stroke()
                stroke([9,10,9,13,11,15,14,15])
                break
            case "show":
                c.beginPath()
                c.moveTo(1,12)
                c.quadraticCurveTo(12,-3,23,12)
                c.quadraticCurveTo(12,27,1,12)
                c.stroke()
                circle(12,12,3)
                break
            case "edit":
                stroke([4,16,16,4,20,8,8,20,3,21,4,16])
                stroke([13,7,17,11])
                break
            case "undo":
                stroke([8,3,3,8,8,13])
                c.beginPath()
                c.moveTo(3,8)
                c.lineTo(14,8)
                c.bezierCurveTo(23,8,23,20,14,20)
                c.lineTo(9,20)
                c.stroke()
                break
            case "send":
                stroke([5,11,12,4,19,11])
                stroke([12,4,12,20])
                break
            case "cue":
                stroke([4,5,11,12,4,19])
                stroke([12,5,19,12,12,19])
                break
            case "next":
                stroke([4,4,4,15,20,15])
                stroke([15,10,20,15,15,20])
                break
            case "alert":
                circle(12,12,9)
                stroke([12,7,12,13])
                stroke([12,17,12,17])
                break
            }
        }
    }

    component KeyTag: Rectangle {
        required property string keyName
        property color ink: "#c1cbd8"
        color: "transparent"
        border.width: 1
        border.color: Qt.alpha(ink, 0.47)
        radius: 5
        width: caption.implicitWidth + 14
        height: 23
        Letter {
            id: caption
            anchors.centerIn: parent
            text: parent.keyName
            font.pixelSize: 13
            font.weight: Font.DemiBold
            color: parent.ink
        }
    }

    component Tool: Button {
        id: tool
        property string symbol: ""
        property string keyName: ""
        property bool strong: false
        property bool warning: false
        property bool outline: false
        property color textInk: !enabled ? "#8994a4" : strong ? "#0c2926" :
                                     warning ? "#302410" : outline ? desk.chalk : "#c8d3df"
        hoverEnabled: true
        focusPolicy: Qt.TabFocus
        padding: 0
        implicitWidth: group.implicitWidth + (outline ? 38 : 18)
        implicitHeight: strong ? 62 : (outline ? 42 : 34)
        background: Rectangle {
            radius: tool.strong ? 10 : 8
            color: !tool.enabled ? (tool.strong ? "#2a3441" : "transparent") :
                   tool.warning ? (tool.down ? "#dcaa60" : tool.hovered ? "#ffdfa0" : desk.honey) :
                   tool.strong ? (tool.down ? "#43ba9a" : tool.hovered ? "#87eed3" : desk.mint) :
                   tool.down ? "#364555" : tool.hovered ? "#2b3543" : tool.outline ? "#202832" : "transparent"
            border.width: tool.visualFocus ? 2 : tool.outline ? 1 : 0
            border.color: tool.visualFocus ? "#ffffff" : tool.warning ? desk.honey : "#556071"
        }
        contentItem: Item {
            Row {
                id: group
                anchors.centerIn: parent
                spacing: tool.strong ? 11 : tool.outline ? 9 : 6
                Glyph {
                    anchors.verticalCenter: parent.verticalCenter
                    visible: !!tool.symbol
                    symbol: tool.symbol
                    width: tool.strong ? 24 : tool.outline ? 20 : 16
                    tint: tool.textInk
                }
                Letter {
                    anchors.verticalCenter: parent.verticalCenter
                    text: tool.text
                    font.pixelSize: tool.strong ? 21 : tool.outline ? 16 : 14
                    font.weight: tool.strong ? Font.Bold : Font.DemiBold
                    color: tool.textInk
                }
                KeyTag {
                    anchors.verticalCenter: parent.verticalCenter
                    visible: !!tool.keyName
                    keyName: tool.keyName
                    ink: tool.textInk
                }
            }
        }
        HoverHandler { cursorShape: tool.enabled ? Qt.PointingHandCursor : Qt.ArrowCursor }
    }

    component Entry: TextField {
        id: field
        property bool invalid: false
        padding: 0
        leftPadding: 14
        rightPadding: 14
        selectByMouse: true
        font.family: desk.sans
        font.pixelSize: 19
        font.weight: Font.Medium
        color: desk.chalk
        placeholderTextColor: "#8f99a8"
        selectionColor: desk.mint
        selectedTextColor: "#132b29"
        verticalAlignment: TextInput.AlignVCenter
        background: Rectangle {
            color: field.activeFocus ? "#202d36" : "#1e2631"
            border.width: field.activeFocus ? 2 : 1
            border.color: field.invalid ? desk.honey : field.activeFocus ? desk.mint
                        : field.hovered ? "#738397" : "#435061"
            radius: 8
        }
    }

    Item {
        id: board
        anchors.fill: parent
        focus: true
        readonly property bool roomy: height >= 790 && width >= 1260
        readonly property int padding: roomy ? 34 : 26
        readonly property int topHeight: roomy ? 77 : 68
        readonly property int gap: roomy ? 30 : 24
        readonly property int col: Math.floor(Math.min((width - 2 * padding - gap) / 2,
                                                       (height - 419) * 16 / 9))
        readonly property int leftX: Math.floor((width - 2 * col - gap) / 2)
        readonly property int rightX: leftX + col + gap
        readonly property int previewTop: topHeight + (roomy ? 57 : 51)
        readonly property int previewHeight: Math.round(col * 9 / 16)
        readonly property int lowerTop: previewTop + previewHeight + (roomy ? 15 : 11)
        readonly property int rowTop: lowerTop + (roomy ? 48 : 44)
        readonly property int base: height - (roomy ? 29 : 24)
        readonly property int panelHeight: base - rowTop

        Item {
            x: board.leftX
            width: board.rightX + board.col - board.leftX
            height: board.topHeight
            Row {
                spacing: 12
                anchors.verticalCenter: parent.verticalCenter
                Emblem {
                    width: 34
                    height: 34
                    face: "#f7f0dc"
                    roof: "#ff795a"
                    anchors.verticalCenter: parent.verticalCenter
                }
                Letter {
                    text: "한 칸의 도시"
                    font.weight: Font.Bold
                    font.pixelSize: 22
                    font.letterSpacing: -0.6
                    anchors.verticalCenter: parent.verticalCenter
                }
                Item {
                    width: 12
                    height: 20
                    anchors.verticalCenter: parent.verticalCenter
                    Rectangle { width: 1; height: parent.height; anchors.centerIn: parent; color: "#47515e" }
                }
                Letter {
                    text: "무대 진행"
                    color: desk.dim
                    font.pixelSize: 16
                    anchors.verticalCenter: parent.verticalCenter
                }
            }
            Tool {
                anchors.right: parent.right
                anchors.verticalCenter: parent.verticalCenter
                text: desk.covered ? "가림 풀기" : "무대 가리기"
                symbol: desk.covered ? "show" : "hide"
                keyName: "F9"
                outline: true
                warning: desk.covered
                onClicked: desk.cover()
            }
        }
        Rectangle { y: board.topHeight; width: parent.width; height: 1; color: desk.line }

        Item {
            x: board.leftX; y: board.topHeight
            width: board.col; height: board.previewTop - y
            Row {
                anchors.verticalCenter: parent.verticalCenter
                spacing: 9
                Rectangle {
                    width: 10; height: 10; radius: 5
                    color: desk.covered ? desk.honey : desk.coral
                    anchors.verticalCenter: parent.verticalCenter
                }
                Letter {
                    text: desk.covered ? "무대 가림 중" : "현재 무대"
                    font.pixelSize: 18
                    font.weight: Font.Bold
                    color: desk.covered ? desk.honey : desk.coral
                    anchors.verticalCenter: parent.verticalCenter
                }
                Letter {
                    width: board.col - 287
                    text: desk.number(desk.live.slot) + "   " + desk.live.person
                    color: desk.chalk
                    font.pixelSize: 17
                    leftPadding: 7
                    anchors.verticalCenter: parent.verticalCenter
                }
            }
            Tool {
                text: "현재 발표자 수정"
                symbol: "edit"
                anchors.verticalCenter: parent.verticalCenter
                anchors.right: parent.right
                onClicked: {
                    desk.prepare(desk.live.slot)
                    desk.startEdit()
                }
            }
        }
        Item {
            x: board.rightX; y: board.topHeight
            width: board.col; height: board.previewTop - y
            Row {
                anchors.verticalCenter: parent.verticalCenter
                spacing: 7
                Glyph {
                    width: 19; symbol: "cue"; tint: desk.mint
                    anchors.verticalCenter: parent.verticalCenter
                }
                Letter {
                    text: "다음 화면"
                    font.pixelSize: 18
                    font.weight: Font.Bold
                    color: desk.mint
                    anchors.verticalCenter: parent.verticalCenter
                }
                Letter {
                    width: board.col - 251
                    text: desk.number(desk.cue) + "   " + (desk.nameError ? desk.selected.person : desk.nameLine)
                    font.pixelSize: 17
                    leftPadding: 9
                    anchors.verticalCenter: parent.verticalCenter
                }
            }
            Letter {
                anchors.verticalCenter: parent.verticalCenter
                anchors.right: parent.right
                font.pixelSize: 14
                color: desk.composing || desk.errorText ? desk.honey : desk.dim
                text: desk.composing ? "입력 중" : desk.errorText ? "입력 확인" :
                      desk.modified ? "수정안" : desk.repeated ? "무대와 동일" : "준비됨"
            }
        }

        Rectangle {
            x: board.leftX; y: board.previewTop; width: board.col; height: board.previewHeight
            color: "black"
            clip: true
            Slide {
                visible: !desk.covered
                scale: parent.width / width
                shop: desk.live.slot
                person: desk.live.person
                place: desk.live.place
            }
            Column {
                visible: desk.covered
                anchors.centerIn: parent
                spacing: 13
                Glyph {
                    width: 35
                    anchors.horizontalCenter: parent.horizontalCenter
                    tint: desk.honey
                    symbol: "hide"
                }
                Letter {
                    text: "가림을 풀면 돌아올 화면"
                    anchors.horizontalCenter: parent.horizontalCenter
                    font.pixelSize: 15
                    color: desk.dim
                }
                Letter {
                    width: board.col - 42
                    horizontalAlignment: Text.AlignHCenter
                    font.pixelSize: 20
                    font.weight: Font.Bold
                    text: desk.live.person + "  ·  " + desk.live.place
                }
            }
        }
        Rectangle {
            x: board.rightX; y: board.previewTop; width: board.col; height: board.previewHeight
            clip: true
            color: "#fff6df"
            Slide {
                scale: parent.width / width
                shop: desk.cue
                person: desk.nameError ? "—" : desk.nameLine
                place: desk.placeError ? "—" : desk.placeLine
            }
        }

        Item {
            x: board.leftX; y: board.lowerTop
            width: board.col; height: board.rowTop - y
            Letter {
                anchors.verticalCenter: parent.verticalCenter
                text: "진행 순서"
                font.pixelSize: 18
                font.weight: Font.Bold
            }
            Row {
                spacing: 7
                anchors.verticalCenter: parent.verticalCenter
                anchors.right: parent.right
                KeyTag { keyName: "Ctrl + 1–5"; anchors.verticalCenter: parent.verticalCenter }
                Letter { text: "바로 준비"; color: desk.dim; font.pixelSize: 14; anchors.verticalCenter: parent.verticalCenter }
            }
        }

        Item {
            x: board.leftX; y: board.rowTop
            width: board.col; height: board.panelHeight
            Rectangle { width: parent.width; height: 1; color: desk.line }
            Repeater {
                model: 5
                delegate: Button {
                    id: guest
                    required property int index
                    readonly property bool cued: index === desk.cue
                    readonly property bool current: index === desk.live.slot
                    readonly property var dataRow: desk.people[index]
                    readonly property bool unsent: cued ? desk.modified : desk.drafts[index] !== null
                    readonly property int personX: board.roomy ? 57 : 46
                    readonly property int orgX: Math.floor(width * 0.244)
                    readonly property int memoX: Math.floor(width * 0.557)
                    y: Math.round(parent.height * index / 5)
                    height: Math.round(parent.height * (index + 1) / 5) - y
                    width: parent.width
                    focusPolicy: Qt.TabFocus
                    hoverEnabled: true
                    text: desk.number(index) + " " + dataRow.person + " " + dataRow.place + " " + dataRow.memo
                    padding: 0
                    background: Rectangle {
                        radius: 7
                        color: guest.down ? "#314453" : guest.cued ? "#1b3c3c" :
                               guest.hovered ? "#242f3b" : "transparent"
                        border.width: guest.visualFocus ? 2 : guest.cued ? 1 : 0
                        border.color: guest.visualFocus ? desk.chalk : "#429d88"
                        Rectangle {
                            visible: !guest.cued && guest.index + 1 !== desk.cue
                            width: parent.width
                            y: parent.height - 1
                            height: 1
                            color: desk.line
                        }
                    }
                    contentItem: Item {
                        Letter {
                            x: 12; height: parent.height
                            text: desk.number(guest.index)
                            color: guest.cued ? desk.mint : "#9ba8ba"
                            font.pixelSize: 14
                            font.weight: Font.DemiBold
                        }
                        Letter {
                            x: guest.personX; width: guest.orgX - x - 4; height: parent.height
                            text: guest.dataRow.person
                            font.pixelSize: board.roomy ? 18 : 17
                            font.weight: Font.Bold
                        }
                        Letter {
                            x: guest.orgX; width: guest.memoX - x - 10; height: parent.height
                            text: guest.dataRow.place
                            font.pixelSize: board.roomy ? 16 : 15
                            color: "#d5dce4"
                        }
                        Letter {
                            x: guest.memoX; width: parent.width - x - 83; height: parent.height
                            text: guest.dataRow.memo
                            color: guest.cued ? "#c6dedb" : desk.dim
                            font.pixelSize: board.roomy ? 15 : 14
                        }
                        Letter {
                            anchors.verticalCenter: parent.verticalCenter
                            anchors.right: parent.right
                            anchors.rightMargin: 12
                            font.pixelSize: 14
                            font.weight: Font.Bold
                            color: guest.cued ? desk.mint : guest.current
                                   ? desk.covered ? desk.honey : desk.coral : desk.honey
                            text: guest.current ? (desk.covered ? "복귀" : "무대") + (guest.cued ? "·준비" : "")
                                 : guest.cued ? "준비" : guest.unsent ? "수정안" : ""
                        }
                    }
                    onClicked: desk.prepare(index)
                    HoverHandler { cursorShape: Qt.PointingHandCursor }
                }
            }
        }

        Item {
            x: board.rightX; y: board.lowerTop
            width: board.col; height: board.rowTop - y
            Row {
                spacing: 9
                anchors.verticalCenter: parent.verticalCenter
                Letter {
                    text: "준비 내용 수정"
                    font.pixelSize: 18
                    font.weight: Font.Bold
                    anchors.verticalCenter: parent.verticalCenter
                }
                KeyTag { keyName: "F2"; anchors.verticalCenter: parent.verticalCenter }
            }
            Tool {
                text: "되돌리기"
                symbol: "undo"
                enabled: desk.modified || desk.composing
                anchors.right: parent.right
                anchors.verticalCenter: parent.verticalCenter
                onClicked: desk.resetEdits()
            }
        }
        Item {
            id: form
            x: board.rightX; y: board.rowTop
            width: board.col; height: board.panelHeight
            readonly property int fieldHeight: Math.round(height * 0.222)
            readonly property int labelWidth: board.roomy ? 66 : 56
            Letter {
                height: form.fieldHeight
                text: "이름"
                color: personEdit.activeFocus ? desk.mint : "#c8d3df"
            }
            Entry {
                id: personEdit
                height: form.fieldHeight
                x: form.labelWidth; width: parent.width - x
                text: "서도윤"
                placeholderText: "이름 입력"
                Accessible.name: "준비 중인 이름"
                invalid: !!desk.nameError && !inputMethodComposing
                onAccepted: {
                    placeEdit.forceActiveFocus()
                    placeEdit.selectAll()
                }
            }
            Letter {
                height: form.fieldHeight
                y: placeEdit.y
                text: "소속"
                color: placeEdit.activeFocus ? desk.mint : "#c8d3df"
            }
            Entry {
                id: placeEdit
                x: form.labelWidth; width: parent.width - x
                y: form.fieldHeight + (board.roomy ? 13 : 10)
                height: form.fieldHeight
                text: "낮은담 건축사사무소"
                placeholderText: "소속 입력"
                Accessible.name: "준비 중인 소속"
                invalid: !!desk.placeError && !inputMethodComposing
                onAccepted: board.forceActiveFocus()
            }
            Row {
                id: hint
                readonly property bool caution: desk.covered || !!desk.errorText || desk.composing
                spacing: 7
                y: placeEdit.y + placeEdit.height
                height: sendButton.y - y
                Glyph {
                    width: 17
                    anchors.verticalCenter: parent.verticalCenter
                    tint: hint.caution ? desk.honey : desk.dim
                    symbol: hint.caution ? "alert" : "next"
                }
                Letter {
                    anchors.verticalCenter: parent.verticalCenter
                    color: hint.caution ? desk.honey : desk.dim
                    font.pixelSize: 14
                    width: form.width - 25
                    text: desk.composing ? "한글 조합을 마친 뒤 띄울 수 있습니다." :
                          desk.errorText ? desk.errorText :
                          desk.covered ? "가림을 풀기 전까지 무대에 띄울 수 없습니다." :
                          desk.repeated ? "현재 무대와 같습니다. 내용을 수정하거나 다른 사람을 고르세요." :
                          "띄운 뒤 자동 준비    " + desk.number(desk.following) + "   " + desk.people[desk.following].person
                }
            }
            Tool {
                id: sendButton
                width: parent.width
                height: board.roomy ? 68 : 62
                anchors.bottom: parent.bottom
                strong: true
                symbol: "send"
                keyName: "F5"
                text: "무대에 띄우기"
                enabled: desk.ready
                onClicked: desk.send()
            }
        }
    }
}
