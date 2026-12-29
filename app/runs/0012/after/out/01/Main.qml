import QtQuick
import QtQuick.Controls

Window {
    id: desk
    title: "한 칸의 도시 · 진행"
    width: 1120
    height: 720
    minimumWidth: 1080
    minimumHeight: 708
    visible: true
    color: "#10191f"
    onClosing: audience.close()
    Component.onCompleted: roster.forceActiveFocus(Qt.OtherFocusReason)

    readonly property var cast: [
        {slot: 0, name: "이현",   house: "모퉁이책방",         note: "사회 · 시작 인사"},
        {slot: 1, name: "서도윤", house: "낮은담 건축사사무소", note: "발표 · 핀 마이크"},
        {slot: 2, name: "문가람", house: "돌계단 극장",         note: "발표 · 영상 먼저"},
        {slot: 3, name: "서도연", house: "골목문화연구소",      note: "발표 · 원격 연결"},
        {slot: 4, name: "한여름", house: "사이정원",           note: "대화 · 의자 추가"}
    ]
    // 출연 순번은 바뀌지 않는다. 명단, 개인별 원고, 무대에 보낸 장은 각각 교체한다.
    property var saved: cast.slice()
    property var drafts: cast.slice()
    property var stageCard: cast[0]
    property int prepared: 1
    property int returnSlot: -1
    property int revision: 0
    property bool curtain: false
    readonly property bool absent: !audience.visible || audience.visibility === Window.Minimized
    readonly property int following: prepared === stageCard.slot && returnSlot >= 0
                                     ? returnSlot : (prepared + 1) % cast.length
    readonly property string nameValue: printable(personField.text)
    readonly property string houseValue: printable(houseField.text)
    readonly property string houseLines: wrapHouse(houseValue)
    readonly property bool composing: personField.assembling || houseField.assembling
    readonly property bool invalidName: !nameValue || nameMeasure.advanceWidth(nameValue) > 452
    readonly property bool invalidHouse: !houseValue || !houseLines
    readonly property bool canTake: !absent && !curtain && !composing && !invalidName && !invalidHouse
    readonly property bool changed: edited(prepared)
    readonly property color activeColor: "#ff8969"
    readonly property color cueColor: "#6ce3c2"
    readonly property color textColor: "#f7f7f1"
    readonly property color subColor: "#acbcc2"
    readonly property color ruling: "#334148"
    readonly property color alertColor: "#ffbc78"
    readonly property real tall: Math.max(0, Math.min(1, (height - 720) / 100))
    readonly property real wide: Math.max(0, Math.min(1, (width - 1120) / 240))
    readonly property int gutter: 26 + Math.round(7 * wide)
    readonly property int headerH: 76 + Math.round(8 * tall)
    readonly property int sidebarW: 326 + Math.round(44 * wide)
    readonly property int upper: headerH + 17 + Math.round(3 * tall)
    readonly property int screenTop: upper + 43 + Math.round(4 * tall)
    readonly property int panelW: width - sidebarW - 2 * gutter
    readonly property int gap: 20 + Math.round(4 * wide)
    readonly property int screenW: Math.floor((panelW - gap) / 2)
    readonly property int screenH: Math.min(Math.round(screenW * 9 / 16), 205 + Math.round(50 * tall))
    readonly property int memoH: 49 + Math.round(5 * tall)
    readonly property int editTop: screenTop + screenH + memoH + 22 + Math.round(4 * tall)
    readonly property int bottomPad: 25 + Math.round(6 * tall)
    readonly property int commandH: 66 + Math.round(8 * tall)
    readonly property int commandY: height - bottomPad - commandH

    FontMetrics {
        id: nameMeasure
        font.family: "Noto Sans CJK KR"
        font.weight: Font.Black
        font.pixelSize: 27
    }
    FontMetrics {
        id: houseMeasure
        font.family: "Noto Sans CJK KR"
        font.weight: Font.Bold
        font.pixelSize: 25
    }

    function number(slot) {
        return "0" + (slot + 1)
    }
    function printable(raw) {
        const value = raw.replace(/[\x00-\x1f\x7f-\x9f\u2028\u2029]/g, " ").trim()
        return value.replace(/[\s\u00ad\u034f\u061c\u115f\u1160\u17b4\u17b5\u180e\u200b-\u200f\u202a-\u202e\u2060-\u206f\u2800\u3164\ufe00-\ufe0f\ufeff\uffa0]/g, "")
            ? value : ""
    }
    function wrapHouse(value) {
        const total = houseMeasure.advanceWidth(value)
        if (total < 439)
            return value
        if (total > 890)
            return ""
        // 가까운 낱말 경계를 우선해 두 줄의 폭을 맞춘다.
        const glyphs = Array.from(value)
        let answer = "", best = Infinity
        for (let i = 1; i < glyphs.length; ++i) {
            let a = glyphs.slice(0, i).join("").trim()
            let b = glyphs.slice(i).join("").trim()
            if (!a || !b) continue
            let left = houseMeasure.advanceWidth(a), right = houseMeasure.advanceWidth(b)
            if (Math.max(left, right) > 438) continue
            let cost = Math.abs(left - right) + (/\s/.test(glyphs[i - 1] + glyphs[i]) ? 0 : 100)
            if (cost < best) {
                best = cost
                answer = a + "\n" + b
            }
        }
        return answer
    }
    function edited(i) {
        return drafts[i].name !== saved[i].name || drafts[i].house !== saved[i].house
    }
    function revise() {
        const list = drafts.slice()
        list[prepared] = {slot: prepared, name: personField.text, house: houseField.text}
        drafts = list
        revision++
    }
    function loadSlot(slot, fromPointer) {
        prepared = slot
        personField.text = drafts[slot].name
        houseField.text = drafts[slot].house
        personField.cursorPosition = 0
        houseField.cursorPosition = 0
        roster.forceActiveFocus(fromPointer ? Qt.MouseFocusReason : Qt.OtherFocusReason)
        revision++
    }
    function choose(slot, fromPointer) {
        if (composing) return
        if (slot === stageCard.slot && prepared !== slot)
            returnSlot = prepared
        if (slot !== stageCard.slot)
            returnSlot = -1
        loadSlot(slot, fromPointer)
    }
    function revertDraft() {
        if (composing || !changed) return
        const list = drafts.slice()
        list[prepared] = saved[prepared]
        drafts = list
        loadSlot(prepared, false)
    }
    function take() {
        if (!canTake) return
        const next = following
        const page = {slot: prepared, name: nameValue, house: houseValue,
                      note: cast[prepared].note, lines: houseLines}
        const names = saved.slice(), work = drafts.slice()
        names[prepared] = page
        work[prepared] = page
        saved = names
        drafts = work
        stageCard = page
        returnSlot = -1
        loadSlot(next, false)
    }
    function cover() {
        if (absent) {
            audience.showNormal()
            desk.requestActivate()
        } else {
            curtain = !curtain
        }
        revision++
    }
    function startEdit() {
        if (composing) return
        personField.forceActiveFocus(Qt.ShortcutFocusReason)
        personField.selectAll()
    }
    function instruction() {
        if (composing) return (personField.assembling ? "이름" : "소속") +
                              "을 입력 중입니다. 글자 조합을 마친 뒤 이동하거나 보내세요."
        if (!nameValue && !houseValue) return "이름과 소속을 모두 입력하세요."
        if (!nameValue) return "이름을 입력하세요. 공백만으로는 보낼 수 없습니다."
        if (!houseValue) return "소속을 입력하세요. 공백만으로는 보낼 수 없습니다."
        if (invalidName) return "이름이 한 줄에 들어가도록 줄여 주세요."
        if (invalidHouse) return "소속이 두 줄에 들어가도록 줄여 주세요."
        if (absent) return "관객 창을 열면 마지막 무대 화면으로 돌아옵니다."
        if (curtain) return "가림을 풀면 직전 장이 돌아옵니다. 준비한 장은 따로 보내세요."
        if (changed) return "수정 중입니다. 무대로 보내면 이 출연자의 정보가 명단에 저장됩니다."
        if (prepared === stageCard.slot) return "지금 무대에 있는 사람입니다. 문구를 고쳐서 다시 보낼 수 있습니다."
        return "수정한 내용은 무대로 보낼 때 출연자 명단에 반영됩니다."
    }

    Shortcut { sequence: "F5"; autoRepeat: false; onActivated: desk.take() }
    Shortcut { sequence: "F8"; autoRepeat: false; onActivated: desk.cover() }
    Shortcut { sequence: "F2"; autoRepeat: false; onActivated: desk.startEdit() }
    Shortcut { sequence: "Ctrl+1"; autoRepeat: false; onActivated: desk.choose(0, false) }
    Shortcut { sequence: "Ctrl+2"; autoRepeat: false; onActivated: desk.choose(1, false) }
    Shortcut { sequence: "Ctrl+3"; autoRepeat: false; onActivated: desk.choose(2, false) }
    Shortcut { sequence: "Ctrl+4"; autoRepeat: false; onActivated: desk.choose(3, false) }
    Shortcut { sequence: "Ctrl+5"; autoRepeat: false; onActivated: desk.choose(4, false) }


    component Mark: Canvas {
        property color ink: "#142d35"
        property color accent: "#ef522f"
        antialiasing: true
        onPaint: {
            let p = getContext("2d")
            p.reset()
            p.scale(width/48, height/48)
            p.fillStyle = accent
            p.beginPath()
            p.moveTo(0,12); p.lineTo(25,0); p.lineTo(25,14)
            p.lineTo(14,20); p.lineTo(14,48); p.lineTo(0,48)
            p.closePath(); p.fill()
            p.fillStyle = ink
            p.beginPath()
            p.moveTo(29,10); p.lineTo(48,20); p.lineTo(48,48)
            p.lineTo(33,48); p.lineTo(33,28); p.lineTo(29,26)
            p.closePath(); p.fill()
            p.fillRect(18,43,11,5); p.fillRect(22,36,7,5)
        }
    }

    component Print: Rectangle {
        id: poster
        property string guest
        property string house
        property bool needName: false
        property bool needHouse: false
        width: 960
        height: 540
        color: "#fbefcf"
        transformOrigin: Item.TopLeft
        Canvas {
            anchors.fill: parent
            antialiasing: true
            onPaint: {
                let g = getContext("2d")
                g.reset()
                const ink="#132c34", rust="#a13125", red="#ed522e", yellow="#f6b543",
                      teal="#276566", leaf="#1c4a46", blue="#538c7e", apricot="#f9ac69",
                      straw="#fad48d", snow="#fff3d5", paper="#fbefcf"
                function fill(c,a) {
                    g.fillStyle=c; g.beginPath(); g.moveTo(a[0],a[1])
                    for(let i=2; i<a.length; i+=2) g.lineTo(a[i],a[i+1])
                    g.closePath(); g.fill()
                }
                function line(c,w,a) {
                    g.strokeStyle=c; g.lineWidth=w; g.beginPath(); g.moveTo(a[0],a[1])
                    for(let i=2; i<a.length; i+=2) g.lineTo(a[i],a[i+1])
                    g.stroke()
                }
                function wire(c,w,a) {
                    g.strokeStyle=c; g.lineWidth=w; g.beginPath(); g.moveTo(a[0],a[1])
                    g.bezierCurveTo(a[2],a[3],a[4],a[5],a[6],a[7]); g.stroke()
                }
                function box(c,x,y,w,h) {g.fillStyle=c;g.fillRect(x,y,w,h)}
                function dot(c,x,y,r) {
                    g.fillStyle=c; g.beginPath(); g.arc(x,y,r,0,Math.PI*2); g.fill()
                }
                function plane(c,x,y,w,h,d) {fill(c,[x,y,x+w,y+d,x+w,y+d+h,x,y+h])}
                function pane(x,y,w,h,d,frame,glass) {
                    plane(frame,x,y,w,h,d)
                    plane(glass,x+3,y+3+d*3/w,w-6,h-6,d*(w-6)/w)
                    plane(frame,x,y+h*0.33,w,2,d)
                    box(frame,x+w/2-1,y+d/2,2,h)
                }
                function shrub(x,y,s) {
                    g.save(); g.translate(x,y); g.scale(s,s)
                    line(ink,3,[-9,-9,0,9,0,18])
                    line(ink,3,[12,-12,0,10])
                    dot(leaf,10,-9,9);dot(leaf,4,-17,10);dot(leaf,-8,-7,11)
                    dot(teal,-2,-21,8);dot(teal,-11,-11,7);dot(teal,11,-14,4)
                    fill(red,[-14,14,14,14,10,38,-10,38])
                    fill(rust,[2,14,14,14,10,38,2,38])
                    box(red,-16,14,32,5); box(ink,-11,38,22,3)
                    g.restore()
                }

                function cactus(x,y,s) {
                    g.save(); g.translate(x,y); g.scale(s,s)
                    fill(leaf,[-7,3,-19,-21,-8,-17,-3,-6,-7,-31,1,-25,4,-8,10,-24,18,-30,10,-2])
                    fill(blue,[0,1,-8,-5,-18,-10,-15,-13,-4,-11,0,-7,1,-20,6,-32,8,-12,4,2])
                    fill(teal,[2,4,6,-8,19,-16,23,-16,12,-5,7,3])
                    fill(yellow,[-13,0,13,0,10,18,-10,18])
                    fill(red,[4,0,13,0,10,18,4,18])
                    box(straw,-15,0,30,4)
                    g.restore()
                }

                // 지붕 위의 늦은 햇살과 전선
                dot(red,687,127,79)
                wire(ink,2,[469,-15,555,68,710,122,827,134])
                wire(ink,1.4,[499,-6,601,88,709,131,826,135])
                wire(ink,2,[568,-7,634,28,739,57,999,33])
                wire(ink,1.3,[604,-6,689,39,825,48,986,28])
                wire(ink,2,[1041,7,962,94,849,121,796,134])
                line(ink,6,[799,107,802,333]);line(ink,4,[770,129,822,138])
                for (let j=0;j<3;j++)box(ink,775+j*13,121+j*2,5,9)
                line(ink,2,[773,130,799,153,818,138])
                // 골목 끝, 멀리 호박색 옥상
                fill(straw,[553,252,568,243,568,216,598,210,598,196,628,189,665,201,665,219,
                            687,222,687,250,710,250,710,235,747,230,758,240,758,190,795,183,815,192,815,432,569,432])
                line(apricot,3,[732,244,732,197]); line(apricot,2,[717,201,747,196])
                line(apricot,2,[721,209,741,206])
                for (let j=0;j<3;j++)box(apricot,767+j*9,214-j*2,5,16)
                fill(apricot,[671,309,710,267,736,267,736,280,756,280,756,260,800,254,800,421,671,421])
                for(let j=0;j<3;j++)box(paper,711+j*9,300,5,10)
                plane(yellow,746,294,52,100,-12)
                for(let j=0;j<3;j++)plane(rust,753+14*j,309-3*j,8,18,-2)
                fill(yellow,[683,335,740,320,740,398,682,398])
                plane(red,715,335,25,58,-4)
                plane(ink,721,354,10,39,-1)
                plane(teal,741,352,34,37,-5)
                box(snow,746,358,9,13)
                dot(teal,773,341,13);dot(teal,785,350,17);dot(leaf,771,364,13)
                box(ink,772,354,3,39)
                wire(ink,1.4,[647,199,704,248,789,246,839,207])
                wire(ink,1.2,[692,246,742,295,798,259,819,228])
                // 햇빛을 받는 계단, 챌판의 간격은 가까울수록 넓어진다.
                fill(straw,[410,540,720,389,785,389,979,540])
                const levels=[390,396,404,414,426,441,460,483,511,543]
                for(let j=0;j<levels.length-1;j++){
                    let y=levels[j], h=levels[j+1]-y
                    let left=721-(y-390)*1.67, right=765+(y-390)*1.05
                    box(j<3?apricot:red,left-8,y,right-left+20,h*.54)
                    box(snow,left-8,y+h*.54,right-left+20,h*.46)
                    fill(ink,[right-6-(y-390)*.47,y,right+15,y,right+17,y+h,right-(y-390)*.6,y+h])
                }
                // 왼쪽 모퉁이 가게
                line(ink,2,[550,250,550,227,633,187,692,226,692,261])
                for(let j=0;j<7;j++)box(ink,561+12*j,222-5.8*j,2,38)
                for(let j=0;j<4;j++)box(ink,639+14*j,190+9.3*j,2,38)
                plane(red,539,257,90,211,-45)
                plane(apricot,629,212,82,125,68)
                plane(apricot,629,330,82,86,-17)
                fill(apricot,[629,380,712,354,712,393,629,433])
                plane(ink,535,252,94,8,-48);plane(ink,629,204,87,8,72)
                plane(paper,539,261,90,3,-46);plane(paper,629,215,82,3,68)
                fill(rust,[539,266,629,221,629,237,539,277])
                fill(red,[629,222,711,289,711,296,629,243])
                pane(553,290,59,53,-21,ink,straw)
                pane(644,267,29,52,16,ink,teal)
                pane(681,288,19,46,12,ink,teal)
                plane(ink,549,343,67,6,-23)
                plane(ink,641,320,64,4,22)
                line(ink,2,[643,319,643,305,704,332,704,341])
                for(let j=0;j<7;j++)box(ink,650+8*j,308+j*3.5,2,15)
                plane(rust,539,364,90,108,-21)
                plane(ink,546,378,77,86,-16)
                plane(teal,551,382,37,51,-8)
                plane(blue,551,382,37,15,-8)
                box(ink,568,378,3,55);box(ink,548,397,44,3)
                plane(blue,595,374,22,75,-4)
                box(yellow,598,411,3,8)
                plane(ink,644,358,54,47,4)
                plane(teal,652,366,41,38,2)
                box(ink,671,366,4,39)
                fill(ink,[627,347,715,355,708,366,635,366])
                for(let j=0;j<7;j++) {
                    let x=539+13*j, y=357-3.2*j
                    fill(j%2===0?red:snow,[x,y,x+13,y-3.2,x+1,y+14,x-12,y+17])
                    plane(j%2===0?rust:apricot,x-12,y+17,13,8,-3.2)
                }
                fill(red,[630,335,714,352,721,364,618,352]);plane(rust,618,352,103,8,12)
                for(let j=0;j<6;j++)plane(ink,626+14*j,354+j*1.6,5,5,1)
                // 계단 옆 낮은 담
                fill(red,[354,540,552,445,632,419,716,389,719,391,525,540])
                fill(ink,[393,540,570,459,650,424,716,392,518,540])
                fill(apricot,[354,540,541,446,584,436,399,540])
                fill(straw,[396,540,573,439,711,388,718,390,517,540])
                fill(ink,[425,540,584,452,711,391,719,391,520,540])
                fill(teal,[465,540,586,474,643,441,533,540])
                shrub(565,411,.84);cactus(598,423,.62);cactus(680,384,.91)
                // 맞은편 집과 차양
                fill(ink,[789,198,911,92,969,120,969,540,907,540,789,395])
                fill(teal,[796,203,906,110,906,450,796,390])
                fill(red,[906,92,967,116,967,540,906,451])
                fill(ink,[778,188,908,73,978,99,978,121,908,94,778,202])
                fill(red,[778,185,908,65,977,91,977,103,908,77,778,196])
                plane(straw,908,77,67,3,25)
                pane(811,227,25,58,-16,ink,straw)
                pane(850,202,36,70,-24,ink,apricot)
                pane(923,152,65,90,19,ink,teal)
                plane(ink,800,284,117,12,-32)
                plane(ink,917,252,58,12,10)
                line(ink,3,[802,282,802,254,919,206,977,222])
                for(let j=0;j<8;j++)box(ink,812+14*j,250-j*5.7,3,41)
                for(let j=0;j<4;j++)box(ink,922+14*j,207+j*4,3,50)
                fill(ink,[793,323,924,288,924,487,793,412])
                plane(red,814,342,27,87,-3);plane(yellow,818,351,19,39,-2)
                plane(blue,856,344,45,79,-2)
                box(ink,874,344,4,83);box(ink,852,377,51,5)
                fill(red,[784,328,806,300,903,273,922,318])
                fill(rust,[903,273,971,289,975,330,922,318])
                fill(ink,[784,328,922,318,977,330,977,340,922,327,784,336])
                line(straw,3,[784,327,923,317,971,327])
                // 돌출 간판 한 칸
                line(ink,4,[826,213,774,213,774,244])
                line(ink,3,[823,212,788,213,772,234])
                plane(ink,758,227,38,55,-5)
                plane(yellow,761,229,31,48,-4)
                plane(ink,769,242,14,24,-2)
                plane(straw,775,251,8,15,-1)
                fill(ink,[764,392,802,383,935,437,971,432,972,540,880,540])
                fill(blue,[764,392,797,387,966,466,969,491])
                fill(teal,[764,392,803,407,940,501,972,503,972,540,907,540])
                shrub(844,364,1.04);cactus(889,398,1.45);shrub(947,350,2.07)
                // 고양이가 앉은 돌턱
                fill(ink,[329,540,461,482,568,482,568,505,500,540])
                fill(red,[329,540,461,482,535,482,408,540])
                fill(apricot,[329,540,454,476,578,476,566,484,460,484,352,540])
                dot(ink,513,465,14)
                fill(ink,[503,469,509,449,513,441,509,430,516,433,523,433,529,427,530,440,
                          526,448,527,476,519,476,517,459,512,477,499,477])
                wire(ink,6,[507,471,481,486,491,459,469,466])
                dot(ink,469,466,3)
            }
        }
        Mark { x: 69; y: 69; width: 49; height: 49 }
        Text {
            x: 131; y: 56; height: 70
            verticalAlignment: Text.AlignVCenter
            text: "한 칸의 도시"
            font.family: "Noto Sans CJK KR"
            font.pixelSize: 36; font.weight: Font.Bold; font.letterSpacing: -1.4
            color: "#132c34"
        }
        Text {
            x: 59; y: 136; width: 458; height: 206
            verticalAlignment: Text.AlignVCenter
            text: poster.guest
            textFormat: Text.PlainText
            font.family: "Noto Sans CJK KR"
            font.pixelSize: poster.needName ? 74 : 150
            font.weight: Font.Black; font.letterSpacing: poster.guest.length > 4 ? -1 : -5
            fontSizeMode: Text.HorizontalFit; minimumPixelSize: 20
            color: poster.needName ? "#786d5e" : "#132c34"
        }
        Text {
            x: 67; y: 317; width: 443; height: 106
            verticalAlignment: Text.AlignVCenter
            text: poster.house
            textFormat: Text.PlainText
            font.family: "Noto Sans CJK KR"
            font.pixelSize: poster.house.indexOf("\n") >= 0 ? 32 : 44; font.weight: Font.Bold; font.letterSpacing: -1.5
            fontSizeMode: Text.HorizontalFit; minimumPixelSize: 18
            color: poster.needHouse ? "#786d5e" : "#132c34"
        }
    }

    component Words: Text {
        font.family: "Noto Sans CJK KR"
        font.pixelSize: 16
        font.letterSpacing: -0.3
        color: desk.textColor
        textFormat: Text.PlainText
        verticalAlignment: Text.AlignVCenter
    }

    component Glyph: Canvas {
        id: icon
        property color tint: desk.textColor
        property string symbol
        width: 20
        height: width
        antialiasing: true
        onTintChanged: requestPaint()
        onSymbolChanged: requestPaint()
        onPaint: {
            let pen = getContext("2d")
            pen.reset()
            pen.lineJoin = "round"
            pen.lineCap = "round"
            pen.lineWidth = 1.85
            pen.fillStyle = icon.tint
            pen.strokeStyle = icon.tint
            pen.scale(width / 24, height / 24)
            function stroke(a, solid) {
                pen.beginPath()
                pen.moveTo(a[0], a[1])
                for (let i=2; i<a.length; i+=2)
                    pen.lineTo(a[i], a[i+1])
                if (solid) { pen.closePath(); pen.fill() }
                else pen.stroke()
            }
            switch (symbol) {
            case "cover":
                stroke([3,3,21,21])
                stroke([8,4,22,4,22,17])
                stroke([2,7,2,18,16,18])
                stroke([9,21,15,21])
                break
            case "open":
                stroke([2,4,22,4,22,18,2,18,2,4])
                stroke([8,21,16,21])
                stroke([12,8,12,14])
                stroke([9,11,15,11])
                break
            case "memo":
                stroke([4,3,20,3,20,15,14,21,4,21,4,3])
                stroke([14,20,14,15,19,15])
                stroke([8,8,16,8]); stroke([8,12,13,12])
                break
            case "next":
                stroke([6,3,21,12,6,21],true)
                break
            case "air":
                pen.beginPath(); pen.arc(12,12,7.5,0,Math.PI*2); pen.fill()
                break
            case "pen":
                stroke([3,20,4,15,16,3,21,8,9,20,3,21,3,20])
                stroke([13,6,18,11])
                break
            case "reset":
                stroke([3,4,3,10,9,10])
                pen.beginPath(); pen.arc(12,12,8.5,-2.77,2.56); pen.stroke()
                break
            case "take":
                stroke([11,5,4,12,11,19])
                stroke([4,12,21,12])
                break
            case "following":
                stroke([4,6,4,14,20,14])
                stroke([15,9,20,14,15,19])
                break
            case "alert":
                pen.beginPath(); pen.arc(12,12,9,0,Math.PI*2); pen.stroke()
                stroke([12,7.5,12,12.5]);stroke([12,16,12,16.3])
                break
            }
        }
    }

    component KeyCap: Rectangle {
        property string value
        property color ink: desk.subColor
        width: Math.max(32, key.implicitWidth + 14)
        height: 24
        radius: 5
        color: "transparent"
        border.width: 1
        border.color: Qt.rgba(ink.r,ink.g,ink.b,0.47)
        Words {
            id: key
            anchors.centerIn: parent
            text: parent.value
            color: parent.ink
            font.pixelSize: 13
            font.weight: Font.DemiBold
        }
    }

    component Press: Rectangle {
        id: button
        property string caption
        property string shortcut
        property string symbol
        property int size: 16
        property color ink: desk.textColor
        property color fill: "#22313a"
        property color edge: desk.ruling
        property bool preventDouble: false
        property int pressedAt: 0
        property int completedAt: -1
        readonly property color labelColor: enabled ? ink : "#899aa2"
        signal invoked()
        radius: 9
        activeFocusOnTab: enabled
        border.width: activeFocus ? 2 : 1
        border.color: activeFocus ? "#fff3ca" : (enabled && mouse.containsMouse ? ink : edge)
        color: !enabled ? "#233139" : mouse.pressed && mouse.containsMouse
               ? Qt.darker(fill, 1.2) : mouse.containsMouse ? Qt.lighter(fill, 1.12) : fill
        Accessible.role: Accessible.Button
        Accessible.name: caption
        Accessible.onPressAction: if (enabled) invoked()
        Keys.onPressed: event => {
            if (event.modifiers === Qt.NoModifier &&
                    (event.key === Qt.Key_Return || event.key === Qt.Key_Enter || event.key === Qt.Key_Space)) {
                event.accepted = true
                if (!event.isAutoRepeat && enabled) invoked()
            }
        }
        Row {
            anchors.centerIn: parent
            spacing: button.size >= 19 ? 12 : 9
            height: button.height
            Glyph {
                visible: !!button.symbol
                symbol: button.symbol
                tint: button.labelColor
                width: button.size + 4
                anchors.verticalCenter: parent.verticalCenter
            }
            Words {
                height: parent.height
                text: button.caption
                color: button.labelColor
                font.pixelSize: button.size
                font.weight: Font.Bold
            }
            KeyCap {
                anchors.verticalCenter: parent.verticalCenter
                value: button.shortcut
                visible: !!button.shortcut
                ink: button.labelColor
            }
        }
        MouseArea {
            id: mouse
            anchors.fill: parent
            hoverEnabled: true
            cursorShape: Qt.PointingHandCursor
            onPressed: button.pressedAt = desk.revision
            onClicked: {
                if (button.pressedAt !== desk.revision) return
                button.invoked()
                button.completedAt = desk.revision
            }
            onDoubleClicked: event => {
                // 송출 직후의 두 번째 클릭만 막고 새로 고른 원고는 곧바로 보낸다.
                event.accepted = button.preventDouble && button.completedAt === desk.revision
                if (!event.accepted) button.pressedAt = desk.revision
            }
        }
    }

    component ScriptField: TextField {
        id: field
        required property string titleText
        required property bool invalid
        readonly property bool assembling: inputMethodComposing || preeditText.length > 0
        // 아직 확정되지 않은 조합은 그 글자를 받은 입력란에서 끝낸다.
        enabled: !desk.composing || assembling
        Keys.onPressed: event => {
            if (assembling && (event.key === Qt.Key_Tab || event.key === Qt.Key_Backtab))
                event.accepted = true
        }
        font.family: "Noto Sans CJK KR"
        font.pixelSize: 19 + Math.round(desk.tall)
        font.weight: Font.Medium
        verticalAlignment: TextInput.AlignVCenter
        leftPadding: 15; rightPadding: 15
        topPadding: 0; bottomPadding: 1
        color: desk.textColor
        placeholderText: titleText + " 입력"
        placeholderTextColor: "#899ca6"
        selectionColor: desk.cueColor
        selectedTextColor: "#10201f"
        selectByMouse: true
        hoverEnabled: true
        clip: true
        Accessible.name: titleText
        onTextEdited: desk.revise()
        Keys.onEscapePressed: event => {
            if (desk.composing) event.accepted = false
            else roster.forceActiveFocus(Qt.ShortcutFocusReason)
        }
        background: Rectangle {
            color: field.activeFocus ? "#192c31" : "#19262e"
            radius: 8
            border.width: field.activeFocus || field.invalid ? 2 : 1
            border.color: field.invalid && !desk.composing ? desk.activeColor : field.activeFocus
                          ? desk.cueColor : field.hovered ? "#85979e" : "#45555e"
        }
    }

    component Monitor: Item {
        id: monitor
        required property bool program
        readonly property int slot: program ? desk.stageCard.slot : desk.prepared
        readonly property bool blank: program && (desk.curtain || desk.absent)
        readonly property color signalColor: program ? desk.activeColor : desk.cueColor
        readonly property string guest: program ? desk.stageCard.name : desk.nameValue
        y: desk.upper
        width: desk.screenW
        height: desk.screenTop - y + desk.screenH + desk.memoH

        Row {
            height: 33
            spacing: 7
            Glyph {
                width: 18; anchors.verticalCenter: parent.verticalCenter
                symbol: monitor.program ? "air" : "next"
                tint: monitor.signalColor
            }
            Words {
                height: parent.height
                text: !monitor.program ? "다음 준비" : desk.absent ? "관객 창 닫힘"
                      : desk.curtain ? "무대 가림 중" : "현재 무대"
                color: monitor.signalColor
                font.pixelSize: 18 + Math.round(desk.tall)
                font.weight: Font.Bold
            }
        }
        Words {
            anchors.right: parent.right
            horizontalAlignment: Text.AlignRight
            width: parent.width - 158
            height: 33
            font.pixelSize: 16 + Math.round(desk.tall)
            font.weight: Font.DemiBold
            color: "#dbe4e5"
            text: desk.number(monitor.slot) + "   " + (monitor.guest || desk.saved[monitor.slot].name)
            fontSizeMode: Text.HorizontalFit
            minimumPixelSize: 12
            elide: Text.ElideRight
        }

        Rectangle {
            y: desk.screenTop - desk.upper
            width: parent.width
            height: desk.screenH
            color: "black"
            clip: true
            Print {
                scale: Math.min(parent.width / width, parent.height / height)
                x: (parent.width - width * scale) / 2
                y: (parent.height - height * scale) / 2
                visible: !monitor.blank
                needName: !monitor.program && desk.invalidName
                needHouse: !monitor.program && desk.invalidHouse
                guest: needName ? (desk.nameValue ? "이름 확인" : "이름 입력") : monitor.guest
                house: monitor.program ? (desk.stageCard.lines || desk.stageCard.house)
                                       : needHouse ? (desk.houseValue ? "소속 확인" : "소속 입력") : desk.houseLines
            }
        }
        Rectangle {
            anchors.bottom: parent.bottom
            width: parent.width
            height: desk.memoH
            color: monitor.blank ? "#372d2a" : "#1e2c34"
            bottomLeftRadius: 8
            bottomRightRadius: 8
            Glyph {
                x: 15; anchors.verticalCenter: parent.verticalCenter
                width: 18; symbol: monitor.blank ? "open" : "memo"
                tint: monitor.blank ? desk.activeColor : desk.subColor
            }
            Words {
                id: memoTitle
                x: 41; height: parent.height
                text: monitor.blank ? "복귀" : "진행 메모"
                color: monitor.blank ? desk.activeColor : desk.subColor
                font.pixelSize: 14
            }
            Rectangle {
                x: memoTitle.x + memoTitle.width + 12
                anchors.verticalCenter: parent.verticalCenter
                width: 1; height: 15; color: "#51616a"
            }
            Words {
                x: memoTitle.x + memoTitle.width + 25
                height: parent.height
                width: parent.width - x - 12
                text: monitor.blank ? desk.stageCard.name + " · " + desk.stageCard.house
                                    : desk.cast[monitor.slot].note
                fontSizeMode: monitor.blank ? Text.Fit : Text.FixedSize
                wrapMode: monitor.blank ? Text.WrapAnywhere : Text.NoWrap
                maximumLineCount: 2
                minimumPixelSize: 11
                elide: Text.ElideRight
                font.weight: Font.Medium
                font.pixelSize: 16 + Math.round(desk.tall)
            }
        }
    }

    Rectangle {
        width: desk.width
        height: desk.headerH
        color: "#152128"
        Mark {
            x: desk.gutter
            anchors.verticalCenter: parent.verticalCenter
            width: 34; height: 34
            ink: "#f9edce"; accent: "#ff805a"
        }
        Words {
            id: eventTitle
            x: desk.gutter + 47
            height: parent.height
            font.pixelSize: 23
            font.letterSpacing: -1.1
            font.weight: Font.Black
            color: "#faf2de"
            text: "한 칸의 도시"
        }
        Rectangle {
            id: titleRule
            x: eventTitle.x + eventTitle.width + 21
            anchors.verticalCenter: parent.verticalCenter
            width: 1; height: 23
            color: "#43535a"
        }
        Words {
            x: titleRule.x + 20
            height: parent.height
            text: "무대 진행"
            color: desk.subColor
            font.weight: Font.Medium
        }
        Press {
            id: curtainButton
            anchors.right: parent.right
            anchors.rightMargin: desk.gutter
            anchors.verticalCenter: parent.verticalCenter
            width: 195
            height: 46 + Math.round(3 * desk.tall)
            caption: desk.absent ? "관객 창 열기" : desk.curtain ? "가림 해제" : "무대 가리기"
            shortcut: "F8"
            ink: desk.curtain || desk.absent ? "#281911" : desk.textColor
            fill: desk.curtain || desk.absent ? "#ffac79" : "#223038"
            edge: desk.curtain || desk.absent ? fill : "#52616a"
            symbol: desk.curtain || desk.absent ? "open" : "cover"
            onInvoked: desk.cover()
        }
        Rectangle { anchors.bottom: parent.bottom; width: parent.width; height: 1; color: desk.ruling }
    }

    Item {
        id: body
        y: 0
        width: desk.width
        height: desk.height
        Keys.onPressed: event => {
            if (personField.activeFocus || houseField.activeFocus || event.modifiers !== Qt.NoModifier) return
            if (event.key === Qt.Key_Up || event.key === Qt.Key_Down) {
                event.accepted = true
                const d = event.key === Qt.Key_Up ? -1 : 1
                desk.choose((desk.prepared + desk.cast.length + d) % desk.cast.length, false)
            }
        }
        Rectangle {
            y: desk.headerH
            width: desk.sidebarW
            height: parent.height - y
            color: "#152128"
            Rectangle { anchors.right: parent.right; width: 1; height: parent.height; color: desk.ruling }
        }
        Words {
            x: desk.gutter
            y: desk.upper
            height: 33
            text: "출연 순서"
            font.pixelSize: 18 + Math.round(desk.tall)
            font.weight: Font.Bold
        }
        Words {
            y: desk.upper
            height: 33
            anchors.right: roster.right
            anchors.rightMargin: 12
            text: "↑ ↓    /    Ctrl + 1–5"
            color: desk.subColor
            font.pixelSize: 14
        }

        Item {
            id: roster
            x: 14 + Math.round(5 * desk.wide)
            y: desk.screenTop - 1
            width: desk.sidebarW - x * 2
            height: desk.height - y - desk.bottomPad
            focus: true
            activeFocusOnTab: true
            Accessible.role: Accessible.List
            Accessible.name: "출연 순서"
            Repeater {
                model: desk.cast.length
                delegate: Rectangle {
                    id: entry
                    required property int index
                    readonly property bool live: index === desk.stageCard.slot
                    readonly property bool ready: index === desk.prepared
                    readonly property bool draft: desk.edited(index)
                    readonly property int inset: 13
                    readonly property int textX: inset + 38
                    readonly property int nameY: Math.round((height - 83) / 2)
                    x: 0
                    y: Math.round(index * (roster.height + 5) / desk.cast.length)
                    width: roster.width
                    height: Math.round((roster.height + 5) / desk.cast.length) - 5
                    radius: 9
                    color: ready ? (rowMouse.containsMouse ? "#22423f" : "#1c3938")
                                 : rowMouse.containsMouse ? "#23333b" : "transparent"
                    border.color: ready ? desk.cueColor : "transparent"
                    border.width: ready && roster.activeFocus ? 2 : 1
                    Accessible.role: Accessible.ListItem
                    Accessible.name: desk.saved[index].name + ", " + desk.saved[index].house + ", " + desk.cast[index].note
                    Accessible.selected: ready
                    Accessible.onPressAction: desk.choose(index, false)
                    Words {
                        x: entry.inset
                        y: entry.nameY + 2
                        height: 29
                        text: desk.number(entry.index)
                        color: entry.ready ? desk.cueColor : entry.live ? desk.activeColor : "#95a8b1"
                        font.pixelSize: 15
                        font.weight: Font.DemiBold
                    }
                    Words {
                        x: entry.textX
                        y: entry.nameY
                        height: 31
                        width: tags.x - x - 8
                        text: desk.saved[entry.index].name
                        font.pixelSize: 21 + Math.round(desk.tall)
                        font.weight: Font.Bold
                        elide: Text.ElideRight
                    }
                    Row {
                        id: tags
                        x: parent.width - entry.inset - width
                        y: entry.nameY + 4
                        spacing: 5
                        Rectangle {
                            visible: entry.live
                            width: 43; height: 25
                            radius: 5
                            color: "#4a302b"
                            Words {
                                anchors.centerIn: parent
                                text: desk.curtain || desk.absent ? "직전" : "무대"
                                font.pixelSize: 13; font.weight: Font.Bold; color: desk.activeColor
                            }
                        }
                        Rectangle {
                            visible: entry.ready
                            width: 43; height: 25
                            radius: 5
                            color: "#2b5249"
                            Words {
                                anchors.centerIn: parent
                                text: "준비"
                                font.pixelSize: 13; font.weight: Font.Bold; color: desk.cueColor
                            }
                        }
                    }
                    Words {
                        x: entry.textX
                        y: entry.nameY + 32
                        width: parent.width - x - entry.inset
                        height: 25
                        text: desk.saved[entry.index].house
                        color: "#d2dfe2"
                        font.pixelSize: 16
                        elide: Text.ElideRight
                    }
                    Words {
                        x: entry.textX
                        y: entry.nameY + 59
                        height: 23
                        text: desk.cast[entry.index].note
                        color: desk.subColor
                        font.pixelSize: 14
                    }
                    Row {
                        visible: entry.draft
                        anchors.right: parent.right
                        anchors.rightMargin: entry.inset
                        y: entry.nameY + 59
                        spacing: 5
                        Glyph { width: 15; anchors.verticalCenter: parent.verticalCenter; symbol: "pen"; tint: desk.alertColor }
                        Words { height: 23; text: "수정"; font.pixelSize: 13; color: desk.alertColor }
                    }
                    Rectangle {
                        visible: entry.index < desk.cast.length-1 && !entry.ready && entry.index+1 !== desk.prepared
                        x: entry.inset; y: parent.height + 2
                        width: parent.width - x * 2
                        height: 1; color: "#2a3840"
                    }
                    MouseArea {
                        id: rowMouse
                        anchors.fill: parent
                        hoverEnabled: true
                        cursorShape: desk.composing ? Qt.ForbiddenCursor : Qt.PointingHandCursor
                        onClicked: desk.choose(entry.index, true)
                    }
                }
            }
        }
        Item {
            id: deck
            x: desk.sidebarW + desk.gutter
            width: desk.panelW
            height: desk.height

            Monitor { x: 0; program: true }
            Monitor { x: parent.width - width; program: false }

            Item {
                id: edit
                y: desk.editTop
                width: parent.width
                height: desk.commandY - y - 16

                Row {
                    height: 37
                    spacing: 10
                    Words {
                        height: parent.height
                        text: "준비 문구 수정"
                        font.pixelSize: 18 + Math.round(desk.tall)
                        font.weight: Font.Bold
                    }
                    KeyCap { anchors.verticalCenter: parent.verticalCenter; value: "F2" }
                }
                Press {
                    anchors.right: parent.right
                    width: 118; height: 36
                    symbol: "reset"
                    size: 14
                    caption: "수정 취소"
                    enabled: desk.changed && !desk.composing
                    onInvoked: desk.revertDraft()
                }
                Words {
                    x: personField.x
                    y: personField.y - 31
                    height: 25
                    color: personField.invalid && !desk.composing ? desk.activeColor : "#d7e2e4"
                    text: "이름"
                    font.pixelSize: 15; font.weight: Font.DemiBold
                }
                Words {
                    x: houseField.x
                    y: houseField.y - 31
                    height: 25
                    color: houseField.invalid && !desk.composing ? desk.activeColor : "#d7e2e4"
                    text: "소속"
                    font.pixelSize: 15; font.weight: Font.DemiBold
                }
                ScriptField {
                    id: personField
                    y: 80 + Math.round(7 * desk.tall)
                    width: Math.round(parent.width * 0.345)
                    height: 52 + Math.round(5 * desk.tall)
                    text: desk.cast[1].name
                    titleText: "이름"
                    invalid: desk.invalidName
                    onAccepted: if (!desk.composing) houseField.forceActiveFocus(Qt.TabFocusReason)
                }
                ScriptField {
                    id: houseField
                    x: personField.width + 16
                    y: personField.y
                    width: parent.width - x
                    height: personField.height
                    text: desk.cast[1].house
                    titleText: "소속"
                    invalid: desk.invalidHouse
                    onAccepted: if (!desk.composing) roster.forceActiveFocus(Qt.OtherFocusReason)
                }
                Row {
                    y: personField.y + personField.height + 11 + Math.round(2 * desk.tall)
                    height: 25
                    spacing: 7
                    readonly property bool error: desk.invalidName || desk.invalidHouse
                    readonly property color hint: !desk.composing && error ? desk.activeColor
                                                   : desk.composing || desk.changed || desk.curtain || desk.absent
                                                     ? desk.alertColor : desk.subColor
                    Glyph {
                        width: 17; anchors.verticalCenter: parent.verticalCenter
                        tint: parent.hint
                        symbol: parent.error || desk.composing ? "alert" : "pen"
                    }
                    Words {
                        height: parent.height
                        color: parent.hint
                        text: desk.instruction()
                        font.pixelSize: 14 + Math.round(desk.tall)
                    }
                }
            }

            Rectangle {
                width: parent.width
                y: desk.commandY - 17 - Math.round(2 * desk.tall)
                height: 1
                color: desk.ruling
            }
            Item {
                y: desk.commandY
                width: desk.screenW
                height: desk.commandH
                Glyph {
                    x: 1; width: 23
                    anchors.verticalCenter: parent.verticalCenter
                    symbol: "following"
                    tint: desk.subColor
                }
                Words {
                    x: 36
                    y: Math.floor(parent.height / 2) - 27
                    height: 24
                    text: "보낸 뒤 자동 준비"
                    color: desk.subColor
                    font.pixelSize: 14
                }
                Words {
                    x: 36
                    y: Math.floor(parent.height / 2) - 2
                    width: parent.width - x
                    height: 29
                    text: desk.number(desk.following) + "   "
                          + (desk.printable(desk.drafts[desk.following].name) || desk.saved[desk.following].name)
                          + (desk.edited(desk.following) ? "  ·  수정 중" : "")
                    font.pixelSize: 17 + Math.round(desk.tall)
                    font.weight: Font.DemiBold
                    elide: Text.ElideRight
                }
            }
            Press {
                x: parent.width - width
                y: desk.commandY
                width: desk.screenW
                height: desk.commandH
                enabled: desk.canTake
                preventDouble: true
                caption: desk.absent ? "관객 창을 열어 주세요" : desk.curtain ? "가림 해제 후 보내기" : "무대로 보내기"
                shortcut: "F5"
                symbol: "take"
                size: 20 + Math.round(desk.tall)
                ink: "#0f3029"
                edge: enabled ? fill : desk.ruling
                fill: desk.cueColor
                onInvoked: desk.take()
            }
        }
    }

    Window {
        id: audience
        visible: true
        transientParent: null
        title: "한 칸의 도시"
        width: 960
        height: 540
        color: "black"
        Print {
            scale: Math.min(parent.width / width, parent.height / height)
            x: (parent.width - width * scale) / 2
            y: (parent.height - height * scale) / 2
            guest: desk.stageCard.name
            house: desk.stageCard.lines || desk.stageCard.house
        }
        Rectangle { anchors.fill: parent; color: "black"; visible: desk.curtain }
    }
}
