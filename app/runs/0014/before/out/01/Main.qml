import QtQuick
import QtQuick.Controls

Window {
    id: desk
    width: 1120
    height: 760
    minimumWidth: 960
    minimumHeight: 680
    title: "막간"
    visible: true
    color: paper

    readonly property color ink: "#252521"
    readonly property color soft: "#706757"
    readonly property color faint: "#978c7a"
    readonly property color red: "#ad4027"
    readonly property color lead: "#cb4c2b"
    readonly property color line: "#d6ccbb"
    readonly property color paper: "#f7f2e6"
    readonly property color ivory: "#fcf9f0"
    readonly property color tint: "#f5e4d4"
    readonly property bool narrow: width < 1030
    readonly property bool low: height < 720
    readonly property int barH: low ? 76 : 86
    readonly property int spine: Math.round(width * .568)
    readonly property int gutter: narrow ? 30 : 39
    readonly property int marginR: narrow ? 32 : 42
    readonly property string book: "유리 정원 낭독"
    readonly property string talk: "표지 문구 통화"
    readonly property var dates: [4, 6, 8, 11, 13, 15]
    readonly property var days: ["월", "수", "금", "월", "수", "금"]
    readonly property int monday: 3
    readonly property int studio: 2
    readonly property int finished: 0

    // 한 장에 모든 확정 일정을 둔다. 편집 중 값은 별도로 둔다.
    property var pages: [{starts: [840, 840, 600, 840, 840, 840], phone: 0, change: ""}]
    property int page: 0
    readonly property var saved: pages[page]
    property int todayIndex: 1
    property string notice: ""
    property int origin: -1
    property bool looking: false
    property bool remaining: true
    property int displacement: 60
    property bool reviseCall: false
    property int choice: 0

    readonly property bool drafting: origin >= 0
    readonly property bool preview: drafting && !looking
    readonly property bool pendingCall: choice > 0 || reviseCall
    readonly property bool consulting: (drafting && looking) || (pendingCall && todayIndex !== monday)
    readonly property bool busy: drafting || pendingCall
    readonly property bool atCall: todayIndex === monday
    readonly property bool callSet: saved.phone !== 0
    readonly property bool callFirst: saved.phone < saved.starts[monday]
    readonly property bool canUndo: !busy && page > 0
    readonly property bool canRedo: !busy && page + 1 < pages.length
    readonly property var changes: {
        let rows = []
        if (origin >= 0) {
            for (let i = origin; i < dates.length; i++)
                if (editable(i) && (remaining || i === origin)) rows.push(i)
        }
        return rows
    }
    readonly property var shifted: {
        let t = saved.starts.slice()
        for (let i of changes) t[i] += displacement
        return t
    }
    readonly property bool outside: shifted.some(t => t < 0 || t > 1380)
    readonly property bool conflict: callSet && overlaps(saved.phone, shifted[monday])
    readonly property bool possible: !conflict && !outside && changes.length > 0
    readonly property int anchorDay: Math.max(origin, 0)
    readonly property int currentStart: saved.starts[todayIndex]
    readonly property bool canAdd: choice > 0 && choice !== saved.phone && !overlaps(choice, saved.starts[monday])

    function two(n) { return (n < 10 ? "0" : "") + n }
    function time(t) { return two(Math.floor(t / 60)) + ":" + two(t % 60) }
    function span(t, duration) {
        return t < 0 || t + duration > 1440 ? "날짜 범위 밖" : time(t) + " – " + time(t + duration)
    }
    function dateName(i) { return dates[i] + "일 " + days[i] + "요일" }
    function editable(i) { return i > finished && i !== studio }
    function locationName(i) { return i === studio ? "소리숲 스튜디오" : "집 녹음실" }
    function overlaps(c, t) { return c < t + 60 && c + 30 > t }
    function willMove(i) { return preview && changes.indexOf(i) !== -1 }
    function startAt(i) { return willMove(i) ? shifted[i] : saved.starts[i] }
    function selectedDays() { return changes.map(i => dates[i] + "일").join(" · ") }
    function visit(i) {
        if (i < 0 || i >= dates.length) return
        todayIndex = i
        if (drafting) looking = true
    }
    function beginMove() {
        if (busy || !editable(todayIndex)) return
        displacement = 60
        remaining = todayIndex < dates.length - 1
        looking = false
        origin = todayIndex
    }
    function backToDraft() {
        if (!busy) return
        todayIndex = drafting ? origin : monday
        looking = false
    }
    function cancel() {
        if (drafting) todayIndex = origin
        origin = -1
        looking = false
        choice = 0
        reviseCall = false
    }
    function record(starts, phone, message) {
        let changed = pages.slice(0, page + 1)
        changed.push({starts: starts, phone: phone, change: message})
        pages = changed
        page++
        notice = message
        cancel()
    }
    function applyMove() {
        if (preview && possible) record(shifted.slice(), saved.phone, "집 녹음 " + changes.length + "건 변경")
    }
    function saveCall() {
        if (!atCall || drafting || !canAdd) return
        record(saved.starts.slice(), choice, time(choice) + " 통화 " + (callSet ? "변경" : "추가"))
    }
    function takeOut() {
        if (atCall && reviseCall && callSet)
            record(saved.starts.slice(), 0, "11일 통화 삭제")
    }
    function undo() {
        if (!canUndo) return
        notice = saved.change + " 취소"
        page--
    }
    function redo() {
        if (!canRedo) return
        page++
        notice = saved.change + " 다시 실행"
    }

    Shortcut { sequence: "Ctrl+Z"; enabled: desk.canUndo; onActivated: desk.undo() }
    Shortcut { sequence: "Ctrl+Shift+Z"; enabled: desk.canRedo; onActivated: desk.redo() }
    Shortcut { sequence: "Ctrl+Y"; enabled: desk.canRedo; onActivated: desk.redo() }
    Shortcut { sequence: "Escape"; enabled: desk.busy; onActivated: desk.consulting ? desk.backToDraft() : desk.cancel() }
    Shortcut { sequence: "Left"; enabled: !desk.preview; onActivated: desk.visit(desk.todayIndex - 1) }
    Shortcut { sequence: "Right"; enabled: !desk.preview; onActivated: desk.visit(desk.todayIndex + 1) }

    component Type: Text {
        property bool serif: false
        color: desk.ink
        font.family: serif ? "Noto Serif CJK KR" : "Noto Sans CJK KR"
        font.pixelSize: 15
        font.weight: Font.Medium
        font.letterSpacing: serif ? -0.55 : -0.24
        verticalAlignment: Text.AlignVCenter
        textFormat: Text.PlainText
    }
    component Rule: Rectangle {
        width: parent.width
        height: 1
        color: desk.line
    }
    component Stroke: Canvas {
        property bool circle: false
        property color pencil: desk.lead
        onWidthChanged: requestPaint()
        onHeightChanged: requestPaint()
        onPaint: {
            let c = getContext("2d"), w = width, h = height
            c.reset()
            c.strokeStyle = pencil
            c.lineCap = "round"
            c.lineJoin = "round"
            c.lineWidth = 1.65
            c.beginPath()
            if (circle) {
                c.moveTo(w*.70, 3)
                c.bezierCurveTo(w*.42, -1, 2, h*.22, 2.3, h*.58)
                c.bezierCurveTo(3, h*1.15, w*.86, h*1.05, w-2.3, h*.51)
                c.bezierCurveTo(w+1, h*.16, w*.65, 0, w*.36, 5)
            } else {
                c.moveTo(2, h*.62)
                c.bezierCurveTo(w*.33, h*.14, w*.8, h*.52, w-2, h*.29)
            }
            c.stroke()
            c.globalAlpha = .53
            c.lineWidth = .8
            c.beginPath()
            if (circle) {
                c.moveTo(w*.25, 6)
                c.bezierCurveTo(-3, h*.43, 1, h*.92, w*.46, h-1.4)
                c.bezierCurveTo(w*.76, h, w*.97, h*.73, w-1, h*.48)
            } else {
                c.moveTo(6, h*.81)
                c.quadraticCurveTo(w*.4, h*.38, w*.81, h*.61)
            }
            c.stroke()
        }
    }

    component Glyph: Canvas {
        id: glyph
        property string kind: ""
        property color pen: desk.ink
        implicitWidth: 20
        implicitHeight: 20
        onKindChanged: requestPaint()
        onPenChanged: requestPaint()
        onWidthChanged: requestPaint()
        onHeightChanged: requestPaint()
        onPaint: {
            let c = getContext("2d")
            c.reset()
            c.scale(width/24, height/24)
            c.strokeStyle = pen
            c.fillStyle = pen
            c.lineCap = "round"
            c.lineJoin = "round"
            c.lineWidth = 1.7
            function path(a) {
                c.beginPath()
                c.moveTo(a[0], a[1])
                for (let i = 2; i < a.length; i += 2) c.lineTo(a[i], a[i+1])
                c.stroke()
            }
            switch (kind) {
            case "home":
                path([2.4,10.7, 12,2.9, 21.6,10.7])
                path([5,9, 5,20.5, 10,20.5, 10,14, 14,14, 14,20.5, 19,20.5, 19,9])
                break
            case "studio":
                c.beginPath()
                c.moveTo(8,6)
                c.bezierCurveTo(8,1,16,1,16,6)
                c.lineTo(16,11)
                c.bezierCurveTo(16,16,8,16,8,11)
                c.closePath(); c.stroke()
                c.beginPath(); c.arc(12,10.7,7.2,0,Math.PI); c.stroke()
                path([12,18,12,21.5]); path([8,21.5,16,21.5])
                break
            case "edit":
                path([3.1,20.8, 4.4,15.3, 16.7,3, 21,7.3, 8.7,19.6, 3.1,20.8])
                path([14.1,5.6,18.4,9.9]); path([4.4,15.3,8.7,19.6])
                break
            case "phone":
                c.beginPath()
                c.moveTo(3,5)
                c.quadraticCurveTo(3,3,5,3)
                c.lineTo(8,3); c.lineTo(10,8.5); c.lineTo(7.7,10.4)
                c.quadraticCurveTo(9.3,14.3,13.6,16.3)
                c.lineTo(15.5,14); c.lineTo(21,16); c.lineTo(21,19)
                c.quadraticCurveTo(21,21,19,21)
                c.bezierCurveTo(11,21,3,13,3,5)
                c.closePath(); c.stroke()
                break
            case "undo":
            case "redo":
                if (kind === "redo") { c.translate(24,0); c.scale(-1,1) }
                path([8.7,3,3,8.3,8.7,13.6])
                c.beginPath()
                c.moveTo(3,8.3); c.lineTo(14,8.3)
                c.bezierCurveTo(22.7,8.3,22.7,20,14,20)
                c.lineTo(9.4,20); c.stroke()
                break
            case "back": path([15,5,8,12,15,19]); break
            case "next": path([9,5,16,12,9,19]); break
            case "arrow": path([2,12,21,12]); path([14,5,21,12,14,19]); break
            case "return": path([21,6,21,13,3,13]); path([9,7,3,13,9,19]); break
            case "check": path([3.7,12.6,9.4,18,20.6,5.6]); break
            case "close": path([5,5,19,19]); path([5,19,19,5]); break
            case "no":
                c.beginPath(); c.arc(12,12,9,0,Math.PI*2); c.stroke()
                path([5.7,18.3,18.3,5.7]); break
            }
        }
    }

    component Touch: AbstractButton {
        id: hit
        hoverEnabled: true
        focusPolicy: Qt.StrongFocus
        Accessible.name: text
        HoverHandler { enabled: hit.enabled; cursorShape: Qt.PointingHandCursor }
        background: Rectangle {
            color: hit.down ? "#15000000" : hit.hovered && hit.enabled ? "#0b281200" : "transparent"
            radius: 4
        }
        Rectangle {
            z: 5
            visible: hit.visualFocus
            anchors.fill: parent
            color: "transparent"
            radius: 5
            border.width: 2
            border.color: desk.lead
        }
    }

    component PaperButton: Touch {
        id: action
        property bool major: false
        property bool flat: false
        property bool marked: false
        property bool danger: false
        property string iconName: ""
        property int size: 15
        property color fg: !enabled ? (major ? "#675f53" : desk.faint)
                                    : major ? desk.ivory : marked || danger ? desk.red : desk.ink
        implicitHeight: 44
        implicitWidth: words.implicitWidth + 32
        padding: 0
        background: Rectangle {
            radius: 5
            color: action.major ? (!action.enabled ? "#e2dccf" : action.down ? "#161611" : action.hovered ? "#434238" : desk.ink)
                 : action.marked ? desk.tint
                 : action.enabled && action.down ? "#e8ddcb"
                 : action.enabled && action.hovered ? "#ede6d8" : "transparent"
            border.width: action.major || action.flat ? 0 : 1
            border.color: action.marked ? desk.red : action.hovered ? desk.soft : "#bdb29f"
        }
        contentItem: Item {
            Row {
                id: words
                anchors.centerIn: parent
                spacing: action.iconName && action.text ? 8 : 0
                Glyph {
                    anchors.verticalCenter: parent.verticalCenter
                    visible: action.iconName !== ""
                    kind: action.iconName
                    width: action.text ? action.size+3 : 20
                    height: width
                    pen: action.fg
                }
                Type {
                    anchors.verticalCenter: parent.verticalCenter
                    visible: action.text !== ""
                    text: action.text
                    font.pixelSize: action.size
                    color: action.fg
                    font.weight: action.major || action.marked ? Font.Bold : Font.Medium
                }
            }
        }
    }
    component Dot: Rectangle {
        property bool picked: false
        width: 18
        height: 18
        radius: 9
        color: "transparent"
        border.color: picked ? desk.red : desk.faint
        border.width: picked ? 2 : 1
        Rectangle { visible: parent.picked; anchors.centerIn: parent; width: 8; height: 8; radius: 4; color: desk.red }
    }

    // 펼쳐 둔 대본과 녹음 자리
    component StillLife: Canvas {
        onWidthChanged: requestPaint()
        onHeightChanged: requestPaint()
        onPaint: {
            let c = getContext("2d")
            c.reset()
            let s = Math.min(width / 360, height / 172)
            c.translate((width-360*s)/2, (height-172*s)/2)
            c.scale(s,s)
            c.lineCap = "round"
            c.lineJoin = "round"
            let graphite = "#4e493e", dark = "#36342e", grey = "#867b65"
            let cream = "#fffdf4", shade = "#dfd5c0", brick = "#c24b2d"
            function stroke(col, width) {
                c.strokeStyle = col || graphite
                c.lineWidth = width || 1.3
                c.stroke()
            }
            function fill(col) { c.fillStyle = col; c.fill() }
            function begin(x,y) { c.beginPath(); c.moveTo(x,y) }
            function line(x,y) { c.lineTo(x,y) }
            function q(x,y,u,v) { c.quadraticCurveTo(x,y,u,v) }
            function curve(x,y,u,v,a,b) { c.bezierCurveTo(x,y,u,v,a,b) }
            function bar(x,y,u,v,col,w) { begin(x,y); line(u,v); stroke(col,w) }
            function ellipse(x,y,a,b,bg,edge,w) {
                c.beginPath()
                c.ellipse(x-a,y-b,2*a,2*b)
                if (bg) fill(bg)
                if (edge) stroke(edge,w)
            }

            // 책상의 결
            for (let i=0; i<34; i++) {
                let a = 9 + (i*73)%307, b = 105 + (i*17)%41
                bar(a,b,a+8+(13*i)%24,b-.6,"#d9cfb9",.75)
            }
            // 잔과 김
            begin(54,48); curve(62,40,42,33,55,22); stroke(grey,1.2)
            begin(65,49); curve(72,43,60,39,67,32); stroke(grey,.95)
            ellipse(56,105,30,5,shade)
            begin(35,67); curve(9,57,12,94,38,93); line(38,86)
            curve(19,85,21,65,36,73); c.closePath(); fill(cream); stroke()
            begin(31,62); line(35,96); curve(37,109,75,107,78,96); line(81,62)
            c.closePath(); fill(cream); stroke(graphite,1.6)
            begin(31,62); q(33,70,43,70); q(35,92,46,103); line(35,98)
            c.closePath(); fill(shade)
            for (let i=0;i<7;i++) bar(36,76+3*i,42,72+3*i,grey,.75)
            ellipse(56,62,25,7,cream,graphite,1.5)
            ellipse(56,63.5,20,4,"#6f5942")
            begin(44,64); q(54,61,62,63); stroke("#d7b78d",.9)
            begin(55,84); q(62,87,71,82); stroke(brick,1.5)
            begin(57,87); q(62,90,67,87); stroke(brick,.7)

            // 대본의 가장자리와 맞쪽
            begin(24,123); line(109,92); line(208,85); line(239,132); line(135,158)
            line(35,151); c.closePath(); fill(shade)
            begin(29,112); q(77,94,113,95); q(153,76,201,84); line(238,128)
            q(179,130,136,154); q(77,139,37,149); c.closePath()
            fill("#ece3d1"); stroke(graphite,1.4)
            begin(29,112); line(36,145); q(85,134,136,151); q(171,129,236,125); stroke(grey,.9)
            begin(25,101); q(72,80,113,94); q(145,73,207,77)
            line(232,121); q(176,123,135,148); q(85,129,34,141)
            c.closePath(); fill(cream); stroke(graphite,1.5)
            begin(113,94); q(123,115,135,148); q(131,113,117,94); c.closePath(); fill(shade)
            begin(113,94); q(118,107,135,148); stroke(graphite,1.3)
            begin(107,94); q(122,128,126,142); stroke("#c4b89f",.75)
            for (let i=0;i<7;i++) {
                let x=52+i*1.3, y=103+i*4.4
                begin(x,y); q(x+23,y-6,x+41+(i*8)%11,y-2); stroke(grey,.9)
                x=132+i*1.94; y=95+i*5
                begin(x,y); q(x+19,y-8,x+38+(13*i)%22,y-9); stroke(grey,.9)
            }
            begin(53,115.8); q(79,108,99,113); stroke(brick,1.7)
            begin(142,115); q(163,106,195,105.5); stroke(brick,1.3)
            begin(45,106); line(49,122); stroke(brick,1.1)

            // 주홍 연필
            c.save()
            c.translate(156,138); c.rotate(-.46)
            begin(0,0); line(13,-4.2); line(83,-4.2); line(85,3.6); line(13,3.6)
            c.closePath(); fill("#edd5b6"); stroke(dark,1)
            begin(13,-4); line(78,-4); line(78,3.2); line(13,3.2); line(16,0); c.closePath(); fill(brick)
            bar(18,-1,76,-1,"#f6b092",1)
            bar(79,-3.7,79,3.1,dark,1)
            bar(0,0,5,0,dark,1.6)
            c.restore()

            // 전선, 받침, 마이크
            begin(283,80); curve(306,95,270,110,302,117)
            curve(340,125,354,145,310,145); curve(284,145,293,155,314,158)
            stroke(graphite,1.6)
            ellipse(278,144,42,5,shade)
            ellipse(276,139,33,8,"#b6ac99",dark,1.6)
            ellipse(276,136,33,8,"#e3dcca",dark,1.5)
            ellipse(276,134,12,4,grey,dark,1.2)
            begin(271,98); line(270,133); q(275,137,281,133); line(281,98)
            c.closePath(); fill(cream); stroke(dark,1.5)
            bar(278,104,278,133,grey,2.3)
            bar(272,118,280,118,dark,1.3)
            begin(238,65); curve(238,127,311,115,311,62); line(306,62)
            curve(306,106,243,117,243,65); c.closePath(); fill(shade); stroke(dark,1.7)
            ellipse(240,65,6,5,cream,dark,1.5)
            ellipse(309,61,6,5,cream,dark,1.5)
            c.save()
            c.translate(272,55)
            c.rotate(-.24)
            begin(-26,-17); curve(-26,-47,26,-47,26,-17); line(26,15)
            curve(26,48,-26,48,-26,15); c.closePath()
            fill("#e7dfcf"); stroke(dark,2)
            begin(11,-35); q(25,-29,25,-17); line(25,15)
            q(25,30,8,37); q(19,21,18,11); line(18,-15); q(17,-28,11,-35)
            fill("#aea48e")
            for (let k=0;k<6;k++) {
                let x=6*k-16, y=-31+Math.abs(x)*.3
                bar(x,y,x-1,-15,dark,2.6)
            }
            for (let k=0;k<5;k++) {
                let y=k*7-9
                bar(-24,y,-5,y+.3,dark,3.25)
                bar(4,y,24,y,dark,3.25)
            }
            for (let k=0;k<4;k++)
                bar(k*6-10,25,k*6-10,32,graphite,2.5)
            ellipse(0,4,3.7,6.5,brick,dark,1)
            c.restore()
            ellipse(241,65,2.5,2.5,graphite)
            ellipse(308,61,2.5,2.5,graphite)
            bar(230,28,216,17,brick,1.9)
            bar(224,40,204,36,brick,1.6)
            bar(227,52,215,56,brick,1.7)
        }
    }

    Rectangle {
        x: desk.spine
        y: desk.barH
        width: desk.width-x
        height: desk.height-y
        color: desk.ivory
    }
    Canvas {
        anchors.fill: parent
        onWidthChanged: requestPaint()
        onHeightChanged: requestPaint()
        onPaint: {
            let c = getContext("2d")
            c.reset()
            let seed = 1097
            function next() { seed = (seed * 16807) % 2147483647; return seed / 2147483647 }
            c.fillStyle = "rgba(92,62,23,0.055)"
            for (let i = 0; i < width * height / 54; i++)
                c.fillRect(next()*width, next()*height, .4+next()*2, .4+next()*.6)
        }
    }
    Rectangle {
        x: desk.spine-1
        y: desk.barH
        height: desk.height-y
        width: 11
        gradient: Gradient {
            orientation: Gradient.Horizontal
            GradientStop { position: 0; color: "#29a68c68" }
            GradientStop { position: 1; color: "#00a68c68" }
        }
        Rectangle { height: parent.height; width: 1; color: desk.line }
    }
    Item {
        id: mast
        width: parent.width
        height: desk.barH
        Canvas {
            id: sign
            x: desk.gutter
            width: 46
            height: 46
            anchors.verticalCenter: parent.verticalCenter
            onPaint: {
                let c = getContext("2d")
                c.reset()
                c.lineCap = "round"
                c.strokeStyle = desk.lead
                let lengths = [3,8,14,8,3]
                for (let i=0;i<5;i++) {
                    c.beginPath()
                    c.lineWidth = i===2 ? 3.8 : 3
                    c.moveTo(3+10*i,23-lengths[i]+.8)
                    c.lineTo(4+10*i,23+lengths[i]-.8)
                    c.stroke()
                }
                c.lineWidth = 2.7
                c.beginPath(); c.moveTo(23,4); c.lineTo(24,42); c.stroke()
            }
        }
        Type {
            id: brand
            x: sign.x + sign.width + 13
            anchors.verticalCenter: parent.verticalCenter
            anchors.verticalCenterOffset: -2
            text: "막간"
            serif: true
            font.pixelSize: desk.low ? 32 : 35
            font.weight: Font.Black
            font.letterSpacing: 1
        }
        Rectangle {
            id: divider
            x: brand.x + brand.width + 24
            width: 1
            height: 25
            color: "#bcb19c"
            anchors.verticalCenter: parent.verticalCenter
        }
        Type {
            x: divider.x+23
            anchors.verticalCenter: parent.verticalCenter
            text: "2027년 1월"
            font.pixelSize: 20
            font.weight: Font.DemiBold
        }
        Row {
            anchors.right: parent.right
            anchors.rightMargin: desk.marginR
            anchors.verticalCenter: parent.verticalCenter
            spacing: 12
            Type {
                anchors.verticalCenter: parent.verticalCenter
                text: "오늘"
                font.pixelSize: 15
                font.weight: Font.Bold
                color: desk.red
                Stroke { x: -4; y: parent.height-1; width: parent.width+9; height: 7 }
            }
            Type {
                anchors.verticalCenter: parent.verticalCenter
                text: "5일 화요일"
                font.pixelSize: 17
            }
        }
        Rule { y: parent.height-1; color: "#a89d88" }
    }

    component Entry: Item {
        id: entry
        required property int idx
        required property bool phone
        required property bool pair
        readonly property bool moved: !phone && desk.willMove(idx)
        readonly property bool stacked: moved && !pair
        readonly property bool clash: idx === desk.monday && desk.preview && desk.conflict
        readonly property string tag: {
            if (phone) return desk.preview ? "유지" : ""
            if (desk.preview) return moved ? (clash ? "겹침" : "변경") : "유지"
            if (idx === desk.finished) return "마침"
            if (idx === 1) return "내일"
            if (idx === desk.studio) return "함께"
            if (idx === desk.monday && !desk.callSet) return "통화 미정"
            return ""
        }
        Type {
            x: clock.x
            y: parent.height/2 - 24
            visible: entry.stacked
            text: desk.span(desk.saved.starts[entry.idx],60)
            font.pixelSize: 13
            font.strikeout: true
            color: desk.soft
        }
        Type {
            id: clock
            x: Math.round(parent.width*.18)
            anchors.verticalCenter: parent.verticalCenter
            anchors.verticalCenterOffset: entry.stacked ? 10 : 0
            text: entry.phone ? desk.span(desk.saved.phone,30)
                              : desk.span(desk.startAt(entry.idx),60)
            font.pixelSize: desk.narrow ? 17 : 19
            font.weight: Font.DemiBold
            font.letterSpacing: -.25
            color: entry.clash ? desk.red : desk.ink
        }
        Row {
            x: Math.round(parent.width*.481)
            anchors.verticalCenter: parent.verticalCenter
            spacing: desk.narrow ? 6 : 8
            Glyph {
                anchors.verticalCenter: parent.verticalCenter
                width: 18
                height: 18
                kind: entry.phone ? "phone" : entry.idx === desk.studio ? "studio" : "home"
                pen: entry.phone ? desk.red : desk.soft
            }
            Type {
                anchors.verticalCenter: parent.verticalCenter
                text: entry.phone ? desk.talk : desk.locationName(entry.idx)
                font.pixelSize: desk.narrow ? 14 : 15
                color: desk.ink
                font.weight: Font.Normal
            }
        }
        Row {
            anchors.right: parent.right
            anchors.rightMargin: 33
            anchors.verticalCenter: parent.verticalCenter
            spacing: 4
            Glyph {
                visible: !entry.phone && !desk.preview && entry.idx === desk.finished
                kind: "check"
                width: 16
                height: 16
                pen: desk.soft
                anchors.verticalCenter: parent.verticalCenter
            }
            Type {
                anchors.verticalCenter: parent.verticalCenter
                text: entry.tag
                font.pixelSize: 13
                color: entry.moved || (entry.idx===1 && !desk.preview) ? desk.red : desk.soft
                font.weight: entry.moved ? Font.Bold : Font.Medium
            }
        }
    }

    component LedgerRow: Touch {
        id: ledgerRow
        required property int idx
        readonly property bool doubleEntry: idx === desk.monday && desk.callSet
        readonly property bool focusDay: !desk.preview && desk.todayIndex === idx
        readonly property bool relevant: desk.willMove(idx) || focusDay
        readonly property bool firstPhone: doubleEntry && desk.saved.phone < desk.startAt(idx)
        text: desk.dateName(idx) + "  " + desk.span(desk.startAt(idx),60) + "  " + desk.locationName(idx)
              + (doubleEntry ? "  " + desk.talk + " " + desk.span(desk.saved.phone,30) : "")
        onClicked: desk.visit(idx)
        background: Rectangle {
            radius: 4
            color: ledgerRow.relevant ? (ledgerRow.hovered ? "#f2dcc7" : desk.tint)
                   : ledgerRow.hovered ? "#eee6d6" : "transparent"
        }
        Item {
            x: 3
            width: 46
            height: 44
            anchors.verticalCenter: parent.verticalCenter
            Type {
                anchors.centerIn: parent
                anchors.verticalCenterOffset: -1
                text: desk.two(desk.dates[ledgerRow.idx])
                font.pixelSize: desk.narrow ? 23 : 25
                serif: true
                font.weight: Font.Bold
            }
            Stroke {
                anchors.fill: parent
                circle: true
                visible: ledgerRow.focusDay
            }
        }
        Type {
            x: 54
            anchors.verticalCenter: parent.verticalCenter
            text: desk.days[ledgerRow.idx]
            color: desk.soft
            font.pixelSize: 14
        }
        Entry {
            idx: ledgerRow.idx
            width: parent.width
            height: ledgerRow.doubleEntry ? parent.height/2-2 : parent.height
            y: ledgerRow.doubleEntry ? 2 : 0
            pair: ledgerRow.doubleEntry
            phone: ledgerRow.firstPhone
        }
        Entry {
            visible: ledgerRow.doubleEntry
            idx: ledgerRow.idx
            y: parent.height/2
            width: parent.width
            height: parent.height/2-2
            pair: true
            phone: !ledgerRow.firstPhone
        }
        Glyph {
            anchors.verticalCenter: parent.verticalCenter
            anchors.right: parent.right
            anchors.rightMargin: 6
            width: 17
            height: 17
            kind: "next"
            pen: ledgerRow.relevant || ledgerRow.hovered ? desk.red : desk.faint
        }
        Rule { y: parent.height; color: "#e0d6c4" }
    }

    Item {
        id: ledger
        x: desk.gutter
        y: desk.barH+(desk.low ? 19 : 25)
        width: desk.spine - 2*desk.gutter
        height: desk.height - y - (desk.low ? 12 : 17)
        readonly property int headingH: desk.low ? 47 : 53
        readonly property int footH: desk.low ? 54 : 59
        readonly property int weekH: Math.floor((height-headingH-footH)/2)

        Type {
            text: desk.book
            serif: true
            font.pixelSize: desk.narrow ? 25 : 28
            font.weight: Font.Bold
        }
        Type {
            anchors.right: parent.right
            y: desk.narrow ? 8 : 11
            text: desk.preview ? "변경 미리보기  ·  미적용" : "매주 월 · 수 · 금"
            color: desk.preview ? desk.red : desk.soft
            font.pixelSize: 14
            font.weight: desk.preview ? Font.Bold : Font.Medium
        }
        Repeater {
            model: 2
            Item {
                id: week
                required property int index
                x: 0
                y: ledger.headingH + index * ledger.weekH
                width: ledger.width
                height: ledger.weekH
                readonly property int labelH: desk.low ? 34 : 39
                readonly property real rowH: (height-labelH)/3
                Row {
                    y: week.index === 0 ? 1 : 7
                    spacing: 12
                    Type {
                        text: week.index === 0 ? "이번 주" : "다음 주"
                        font.pixelSize: 14
                        font.weight: Font.Bold
                    }
                    Type {
                        anchors.verticalCenter: parent.verticalCenter
                        text: week.index === 0 ? "1. 4 – 1. 10" : "1. 11 – 1. 17"
                        font.pixelSize: 13
                        color: desk.soft
                    }
                }
                Rule { y: week.labelH-1; color: "#9b8e79" }
                Repeater {
                    model: 3
                    LedgerRow {
                        required property int index
                        idx: index + 3*week.index
                        y: week.labelH + Math.round(week.rowH*index)
                        width: week.width
                        height: Math.round(week.rowH*(index+1))-Math.round(week.rowH*index)-1
                    }
                }
            }
        }
        Item {
            id: lower
            y: parent.height-parent.footH
            height: parent.footH
            width: parent.width
            Type {
                x: 1
                anchors.verticalCenter: parent.verticalCenter
                text: desk.preview ? "변경 전 일정은 날짜를 눌러 확인하세요."
                    : desk.drafting ? desk.dates[desk.origin]+"일 녹음 변경 중  ·  미적용"
                    : desk.pendingCall ? "11일 통화 시간 선택 중  ·  미적용"
                    : desk.notice || ("녹음 6회  ·  6시간" + (desk.callSet ? "     통화 1건" : ""))
                color: desk.busy || desk.notice ? desk.red : desk.soft
                font.pixelSize: desk.narrow ? 13 : 14
            }
            Row {
                visible: !desk.busy
                anchors.verticalCenter: parent.verticalCenter
                anchors.right: parent.right
                spacing: 5
                PaperButton {
                    width: desk.narrow ? 94 : 102
                    height: 38
                    iconName: "undo"
                    text: "되돌리기"
                    flat: true
                    size: 14
                    enabled: desk.canUndo
                    onClicked: desk.undo()
                }
                PaperButton {
                    width: desk.narrow ? 94 : 102
                    height: 38
                    iconName: "redo"
                    text: "다시 실행"
                    flat: true
                    size: 14
                    enabled: desk.canRedo
                    onClicked: desk.redo()
                }
            }
            PaperButton {
                visible: desk.preview || desk.consulting
                anchors.verticalCenter: parent.verticalCenter
                anchors.right: parent.right
                text: desk.preview ? "원래 일정 보기" : "이어서 편집"
                size: 14
                height: 38
                iconName: desk.preview ? "" : "return"
                flat: true
                onClicked: desk.preview ? desk.visit(desk.origin) : desk.backToDraft()
            }
        }
    }

    Item {
        id: leaf
        x: desk.spine + desk.marginR
        width: desk.width - desk.spine - 2*desk.marginR
        y: ledger.y
        height: desk.height - y - (desk.low ? 26 : 32)
        readonly property int headH: desk.low ? 57 : 63

        Item {
            id: dayHeading
            visible: !desk.preview
            width: parent.width
            height: leaf.headH
            Type {
                id: heading
                text: "1월 " + desk.dateName(desk.todayIndex)
                serif: true
                font.weight: Font.Bold
                font.pixelSize: desk.narrow ? 24 : 27
                Stroke { x: -2; y: parent.height-4; width: parent.width+8; height: 8 }
            }
            Row {
                anchors.right: parent.right
                spacing: 2
                PaperButton {
                    Accessible.name: "이전 녹음일"
                    iconName: "back"
                    width: 39; height: 39
                    flat: true
                    enabled: desk.todayIndex > 0
                    onClicked: desk.visit(desk.todayIndex-1)
                }
                PaperButton {
                    Accessible.name: "다음 녹음일"
                    iconName: "next"
                    width: 39; height: 39
                    flat: true
                    enabled: desk.todayIndex < desk.dates.length-1
                    onClicked: desk.visit(desk.todayIndex+1)
                }
            }
        }

        Item {
            id: view
            visible: !desk.preview
            y: leaf.headH + 8
            width: parent.width
            height: parent.height - y

            Item {
                id: one
                anchors.fill: parent
                visible: !desk.atCall || (desk.consulting && !desk.callSet)
                StillLife {
                    id: drawing
                    width: parent.width
                    height: parent.height-(desk.low ? 317 : 348)
                }
                Type {
                    y: drawing.height + 3
                    text: desk.span(desk.currentStart,60)
                    font.pixelSize: desk.narrow ? 33 : 37
                    font.weight: Font.Bold
                    font.letterSpacing: -1
                }
                Type {
                    y: drawing.height + (desk.low ? 61 : 66)
                    text: desk.book
                    font.pixelSize: desk.narrow ? 20 : 22
                    font.weight: Font.DemiBold
                }
                Row {
                    y: drawing.height + (desk.low ? 98 : 106)
                    spacing: 8
                    Glyph {
                        anchors.verticalCenter: parent.verticalCenter
                        kind: desk.todayIndex === desk.studio ? "studio" : "home"
                        pen: desk.soft
                    }
                    Type {
                        color: desk.soft
                        font.pixelSize: desk.narrow ? 15 : 16
                        text: desk.locationName(desk.todayIndex) + "  ·  1시간"
                    }
                }
                Item {
                    id: editBar
                    y: parent.height - (desk.low ? 166 : 182)
                    width: parent.width
                    height: desk.low ? 49 : 53
                    PaperButton {
                        visible: desk.editable(desk.todayIndex) && !desk.consulting
                        anchors.fill: parent
                        text: "녹음 시간 변경"
                        iconName: "edit"
                        size: 16
                        major: true
                        onClicked: desk.beginMove()
                    }
                    Row {
                        visible: !desk.editable(desk.todayIndex) || desk.consulting
                        anchors.verticalCenter: parent.verticalCenter
                        spacing: 8
                        Glyph {
                            anchors.verticalCenter: parent.verticalCenter
                            kind: desk.todayIndex === desk.finished ? "check"
                                : desk.todayIndex === desk.studio ? "studio" : "home"
                            pen: desk.red
                        }
                        Type {
                            text: desk.todayIndex === desk.finished ? "녹음을 마쳤어요."
                                : desk.todayIndex === desk.studio ? "두 사람이 함께 읽는 별도 약속"
                                : desk.drafting ? "변경 전 일정" : "현재 일정"
                            color: desk.red
                            font.pixelSize: 15
                        }
                    }
                }

                Touch {
                    id: callLink
                    anchors.bottom: parent.bottom
                    width: parent.width
                    height: desk.low ? 88 : 98
                    text: desk.consulting ? "편집으로 돌아가기" : "11일 표지 문구 통화 " + (desk.callSet ? "일정 보기" : "시간 고르기")
                    onClicked: desk.consulting ? desk.backToDraft() : desk.visit(desk.monday)
                    Rule {}
                    Glyph {
                        x: 2; y: 23
                        kind: desk.consulting ? "return" : "phone"
                        pen: desk.red
                    }
                    Type {
                        x: 34; y: 20
                        text: desk.consulting ? (desk.drafting ? "녹음 변경안" : "통화 시간 선택") : desk.talk
                        font.pixelSize: 16
                        font.weight: Font.Bold
                    }
                    Type {
                        x: 34; y: 51
                        text: desk.consulting ? (desk.drafting ? "아직 적용하지 않았어요."
                              : "11일 " + desk.time(desk.choice) + " 선택  ·  미적용")
                             : desk.callSet ? "11일 월요일  ·  " + desk.span(desk.saved.phone,30)
                             : "11일 월요일  ·  편집자 제안"
                        color: desk.soft
                        font.pixelSize: 14
                    }
                    Row {
                        anchors.right: parent.right
                        anchors.rightMargin: 4
                        y: 21
                        spacing: 6
                        Type {
                            text: desk.consulting ? "이어서 편집" : desk.callSet ? "일정 보기" : "시간 고르기"
                            font.pixelSize: 14
                            color: desk.red
                            font.weight: Font.Bold
                        }
                        Glyph {
                            anchors.verticalCenter: parent.verticalCenter
                            kind: "arrow"; pen: desk.red; width: 17; height: 17
                        }
                    }
                }
            }

            Item {
                id: offers
                anchors.fill: parent
                visible: desk.atCall && !desk.consulting && (!desk.callSet || desk.reviseCall)
                readonly property int gap: desk.low ? 141 : 160
                Type {
                    y: 1
                    text: desk.span(desk.currentStart,60)
                    font.pixelSize: desk.narrow ? 28 : 31
                    font.weight: Font.Bold
                    font.letterSpacing: -.8
                }
                Type {
                    y: desk.low ? 52 : 59
                    text: desk.book
                    font.pixelSize: 18
                    font.weight: Font.DemiBold
                }
                Type {
                    y: desk.low ? 84 : 95
                    text: "집 녹음실  ·  1시간"
                    font.pixelSize: 14
                    color: desk.soft
                }
                PaperButton {
                    anchors.right: parent.right
                    y: desk.low ? 58 : 67
                    text: "녹음 시간 변경"
                    iconName: "edit"
                    size: 14
                    enabled: !desk.pendingCall
                    height: 42
                    onClicked: desk.beginMove()
                }
                Rule { y: offers.gap-12 }
                Item {
                    id: callOptions
                    width: parent.width
                    y: offers.gap
                    height: parent.height-y
                    Type {
                        y: 7
                        text: desk.talk
                        font.pixelSize: desk.narrow ? 20 : 22
                        font.weight: Font.Bold
                    }
                    Type {
                        y: 45
                        text: "편집자가 제안한 시간  ·  30분"
                        color: desk.soft
                        font.pixelSize: 14
                    }
                    PaperButton {
                        visible: desk.reviseCall
                        anchors.right: parent.right
                        y: 2
                        flat: true
                        danger: true
                        size: 14
                        text: "통화 삭제"
                        onClicked: desk.takeOut()
                    }

                    Column {
                        id: options
                        y: desk.low ? 85 : 94
                        width: parent.width
                        spacing: 9
                        Repeater {
                            model: [870, 930]
                            Touch {
                                id: slot
                                required property int modelData
                                readonly property bool blocked: desk.overlaps(modelData,desk.saved.starts[desk.monday])
                                readonly property bool picked: desk.choice === modelData
                                readonly property bool held: desk.saved.phone === modelData
                                width: options.width
                                height: desk.low ? 57 : 63
                                text: desk.span(modelData,30) + (blocked ? " 녹음과 겹침" : " 가능")
                                enabled: !blocked
                                onClicked: desk.choice = modelData
                                background: Rectangle {
                                    radius: 5
                                    border.color: slot.picked ? desk.red : slot.blocked ? desk.line :
                                                  slot.hovered ? desk.soft : "#bfb4a1"
                                    border.width: slot.picked ? 2 : 1
                                    color: slot.picked ? desk.tint : slot.blocked ? "#f2eee4" :
                                           slot.hovered ? "#f9f1e4" : "transparent"
                                }
                                Dot {
                                    x: 15
                                    anchors.verticalCenter: parent.verticalCenter
                                    visible: !slot.blocked
                                    picked: slot.picked
                                }
                                Glyph {
                                    x: 14
                                    anchors.verticalCenter: parent.verticalCenter
                                    visible: slot.blocked
                                    kind: "no"
                                    pen: desk.soft
                                }
                                Type {
                                    x: 49
                                    anchors.verticalCenter: parent.verticalCenter
                                    text: desk.span(slot.modelData,30)
                                    font.pixelSize: desk.narrow ? 17 : 19
                                    font.weight: Font.DemiBold
                                    color: slot.blocked ? desk.soft : desk.ink
                                }
                                Type {
                                    anchors.verticalCenter: parent.verticalCenter
                                    anchors.right: parent.right
                                    anchors.rightMargin: 16
                                    text: slot.blocked ? "녹음과 겹침" : slot.held ? "현재 일정" : slot.picked ? "선택" : "가능"
                                    color: slot.blocked ? desk.soft : desk.red
                                    font.pixelSize: 14
                                }
                            }
                        }
                    }
                    Type {
                        y: options.y + options.height + (desk.low ? 14 : 19)
                        text: {
                            if (!desk.choice) return "11일에 한 번만 추가해요."
                            if (desk.choice + 30 === desk.currentStart)
                                return "통화가 끝나면 바로 녹음을 시작해요."
                            if (desk.currentStart + 60 === desk.choice)
                                return "녹음을 마치면 바로 통화를 시작해요."
                            return desk.choice < desk.currentStart ? "통화가 먼저예요." : "녹음을 마친 뒤 통화해요."
                        }
                        color: desk.soft
                        font.pixelSize: 14
                    }
                    Row {
                        anchors.bottom: parent.bottom
                        width: parent.width
                        spacing: 10
                        PaperButton {
                            id: noCall
                            visible: desk.pendingCall
                            width: 83
                            height: desk.low ? 49 : 53
                            text: "취소"
                            onClicked: desk.cancel()
                        }
                        PaperButton {
                            width: parent.width - (noCall.visible ? noCall.width+10 : 0)
                            height: desk.low ? 49 : 53
                            major: true
                            text: desk.reviseCall && desk.choice === desk.saved.phone ? "현재 통화 시간"
                                 : (desk.choice ? desk.time(desk.choice) + " " : "") + (desk.reviseCall ? "통화 변경" : "통화 추가")
                            size: 16
                            enabled: desk.canAdd
                            onClicked: desk.saveCall()
                        }
                    }
                }
            }

            Item {
                id: order
                anchors.fill: parent
                visible: desk.atCall && desk.callSet && !desk.reviseCall
                readonly property int stride: Math.floor((height - (desk.consulting ? 83 : 44))/2)
                Type {
                    y: 3
                    text: "이날의 순서  ·  2건"
                    font.pixelSize: 15
                    color: desk.soft
                }
                Rectangle {
                    x: 16
                    y: 63
                    width: 1
                    height: order.stride
                    color: "#c5bba8"
                }
                Repeater {
                    model: 2
                    Item {
                        id: stop
                        required property int index
                        readonly property bool phone: (index === 0) === desk.callFirst
                        x: 0
                        y: 44 + index*order.stride
                        width: order.width
                        height: order.stride
                        Rectangle {
                            y: 7
                            width: 33
                            height: 33
                            radius: 17
                            color: desk.ivory
                            Stroke { anchors.fill: parent; circle: true }
                            Type {
                                anchors.centerIn: parent
                                text: stop.index+1
                                font.pixelSize: 16
                                font.weight: Font.Bold
                            }
                        }
                        Type {
                            x: 52
                            text: stop.phone ? desk.span(desk.saved.phone,30) : desk.span(desk.currentStart,60)
                            font.pixelSize: desk.narrow ? 27 : 30
                            font.weight: Font.Bold
                            font.letterSpacing: -.7
                        }
                        Type {
                            x: 52
                            y: desk.low ? 51 : 56
                            text: stop.phone ? desk.talk : desk.book
                            font.pixelSize: 19
                            font.weight: Font.DemiBold
                        }
                        Row {
                            x: 52
                            y: desk.low ? 87 : 96
                            spacing: 7
                            Glyph {
                                kind: stop.phone ? "phone" : "home"
                                anchors.verticalCenter: parent.verticalCenter
                                pen: desk.soft
                                width: 18
                                height: 18
                            }
                            Type {
                                text: stop.phone ? "편집자  ·  30분" : "집 녹음실  ·  1시간"
                                color: desk.soft
                                font.pixelSize: 15
                            }
                        }
                        PaperButton {
                            x: 52
                            y: desk.low ? 130 : 142
                            visible: !desk.consulting
                            text: stop.phone ? "통화 수정" : "녹음 시간 변경"
                            iconName: "edit"
                            size: 14
                            onClicked: {
                                if (stop.phone) {
                                    desk.choice = desk.saved.phone
                                    desk.reviseCall = true
                                } else desk.beginMove()
                            }
                        }
                    }
                }
                PaperButton {
                    visible: desk.consulting
                    anchors.bottom: parent.bottom
                    width: parent.width
                    height: 48
                    text: "녹음 변경 이어서 편집"
                    iconName: "return"
                    onClicked: desk.backToDraft()
                }
            }
        }

        Item {
            id: move
            anchors.fill: parent
            visible: desk.preview
            readonly property int topLine: desk.low ? 87 : 95
            readonly property int scopeY: desk.low ? 255 : 284
            Type {
                text: "녹음 시간 변경"
                serif: true
                font.pixelSize: desk.narrow ? 24 : 27
                font.weight: Font.Bold
                Stroke { x: -2; y: parent.height-4; width: parent.width+8; height: 8 }
            }
            PaperButton {
                anchors.right: parent.right
                iconName: "close"
                Accessible.name: "변경 취소"
                width: 40; height: 40
                flat: true
                onClicked: desk.cancel()
            }
            Type {
                y: desk.low ? 51 : 55
                text: "1월 " + desk.dateName(desk.anchorDay) + "  ·  집 녹음실  ·  1시간"
                color: desk.soft
                font.pixelSize: 15
            }
            Rule { y: move.topLine }
            Type {
                y: move.topLine + (desk.low ? 14 : 19)
                text: desk.dates[desk.anchorDay] + "일 녹음"
                font.pixelSize: 15
                font.weight: Font.Bold
            }
            Row {
                y: move.topLine + (desk.low ? 47 : 55)
                spacing: desk.narrow ? 14 : 19
                Type {
                    text: desk.span(desk.saved.starts[desk.anchorDay],60)
                    font.pixelSize: desk.narrow ? 18 : 20
                    anchors.verticalCenter: parent.verticalCenter
                    color: desk.soft
                }
                Glyph {
                    anchors.verticalCenter: parent.verticalCenter
                    kind: "arrow"; pen: desk.red
                }
                Type {
                    text: desk.span(desk.shifted[desk.anchorDay],60)
                    font.pixelSize: desk.narrow ? 20 : 22
                    font.weight: Font.Bold
                    anchors.verticalCenter: parent.verticalCenter
                }
            }
            Row {
                y: move.topLine + (desk.low ? 96 : 109)
                width: parent.width
                spacing: 6
                PaperButton {
                    width: (move.width-18)/4
                    height: desk.low ? 43 : 46
                    text: "1시간 일찍"
                    marked: desk.displacement === -60
                    size: desk.narrow ? 13 : 14
                    onClicked: desk.displacement = -60
                }
                PaperButton {
                    width: (move.width-18)/4
                    height: desk.low ? 43 : 46
                    text: "30분 일찍"
                    marked: desk.displacement === -30
                    size: desk.narrow ? 13 : 14
                    onClicked: desk.displacement = -30
                }
                PaperButton {
                    width: (move.width-18)/4
                    height: desk.low ? 43 : 46
                    text: "30분 늦게"
                    marked: desk.displacement === 30
                    size: desk.narrow ? 13 : 14
                    onClicked: desk.displacement = 30
                }
                PaperButton {
                    width: (move.width-18)/4
                    height: desk.low ? 43 : 46
                    text: "1시간 늦게"
                    marked: desk.displacement === 60
                    size: desk.narrow ? 13 : 14
                    onClicked: desk.displacement = 60
                }
            }
            Rule { y: move.scopeY-8 }
            Type {
                y: move.scopeY + 8
                text: "어느 날을 옮길까요?"
                font.pixelSize: 15
                font.weight: Font.Bold
            }
            Column {
                y: move.scopeY + 42
                width: parent.width
                spacing: 1
                Repeater {
                    model: 2
                    Touch {
                        id: range
                        required property int index
                        readonly property bool several: index === 0
                        readonly property bool chosen: several === desk.remaining
                        width: move.width
                        height: desk.low ? 45 : 49
                        visible: !several || desk.origin < desk.dates.length-1
                        text: desk.dates[desk.anchorDay] + (several ? "일부터 남은 집 녹음" : "일 하루만")
                        onClicked: desk.remaining = several
                        Dot { x: 3; anchors.verticalCenter: parent.verticalCenter; picked: range.chosen }
                        Type {
                            x: 34
                            anchors.verticalCenter: parent.verticalCenter
                            text: range.text
                            font.pixelSize: 16
                            font.weight: range.chosen ? Font.Bold : Font.Medium
                        }
                        Type {
                            anchors.verticalCenter: parent.verticalCenter
                            anchors.right: parent.right
                            anchors.rightMargin: 4
                            text: (range.several ? desk.dates.filter((d,i) => i >= desk.origin && desk.editable(i)).length : 1) + "건"
                            color: range.chosen ? desk.red : desk.soft
                            font.pixelSize: 15
                        }
                    }
                }
            }
            Item {
                y: parent.height - (desk.low ? 156 : 173)
                width: parent.width
                height: desk.low ? 95 : 105
                Rule {}
                Type {
                    y: 14
                    text: desk.outside ? "녹음이 자정을 넘어요."
                        : desk.conflict ? "11일 " + desk.span(desk.saved.phone,30) + " 통화와 겹쳐요."
                        : "변경  " + desk.selectedDays()
                    color: desk.red
                    font.weight: Font.Bold
                    font.pixelSize: desk.narrow ? 15 : 16
                }
                Type {
                    y: 48
                    text: desk.conflict || desk.outside ? "다른 시간이나 날짜를 선택하세요."
                        : "4일 녹음과 8일 소리숲 약속은 그대로예요."
                    font.pixelSize: 14
                    color: desk.soft
                }
            }
            Row {
                anchors.bottom: parent.bottom
                width: parent.width
                spacing: 10
                PaperButton {
                    width: 88
                    height: desk.low ? 49 : 53
                    text: "취소"
                    onClicked: desk.cancel()
                }
                PaperButton {
                    width: parent.width-98
                    height: desk.low ? 49 : 53
                    major: true
                    text: "집 녹음 " + desk.changes.length + "건 옮기기"
                    size: 16
                    enabled: desk.possible
                    onClicked: desk.applyMove()
                }
            }
        }
    }
}
