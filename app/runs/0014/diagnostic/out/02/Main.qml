pragma ComponentBehavior: Bound

import QtQuick
import QtQuick.Controls

ApplicationWindow {
    id: book
    visible: true
    title: "막간"
    width: 1120; height: 760
    minimumWidth: 960; minimumHeight: 680
    color: paper

    readonly property color paper: "#f8f4e9"
    readonly property color leaf: "#fffbf2"
    readonly property color ink: "#26251f"
    readonly property color quiet: "#6f695c"
    readonly property color rule: "#d6cebb"
    readonly property color pencil: "#c2492a"
    readonly property color brick: "#a63b20"
    readonly property color tint: "#f5e5d7"
    readonly property string serif: "Noto Serif CJK KR"
    readonly property string sans: "Noto Sans CJK KR"
    readonly property bool narrow: width < 1030
    readonly property int margin: Math.round(Math.min(42, 24 + (width - 960) / 16))
    readonly property int fold: Math.round(width * 0.544)
    readonly property int mast: Math.round(Math.min(120, 84 + (height - 680) / 6))

    // Dates are January day numbers. All times are minutes since midnight.
    readonly property var readings: [4, 6, 8, 11, 13, 15]
    readonly property var homes: [6, 11, 13, 15]
    readonly property var offers: [870, 930]
    property int day: 6
    property var entries: [{times: [840, 840, 600, 840, 840, 840], phone: -1, label: ""}]
    property int cursor: 0
    readonly property var saved: entries[cursor]
    readonly property int phone: saved.phone
    readonly property bool booked: phone >= 0
    property int proposed: -1
    property bool revising: false
    readonly property bool comparing: day === 11 && (!booked || revising)
    property bool drafting: false
    property bool editorOpen: false
    property var marked: []
    property int shift: 0
    readonly property bool outOfDay: marked.some(d => time(d) + shift < 0 || time(d) + shift > 1380)
    readonly property bool collides: marked.includes(11) && booked && overlaps(phone, time(11) + shift)
    readonly property bool canApply: drafting && shift !== 0 && marked.length > 0 && !outOfDay && !collides
    readonly property bool canBook: proposed >= 0 && proposed !== phone && !overlaps(proposed, time(11))

    function weekday(d) { return "월화수목금토일"[(d - 4) % 7] }
    function locationOf(d) { return d === 8 ? "소리숲 스튜디오" : "집 녹음실" }
    function time(d) { return saved.times[readings.indexOf(d)] }
    function clock(t) {
        return ("0" + Math.floor(t / 60)).slice(-2) + ":" + ("0" + (t % 60)).slice(-2)
    }
    function span(t, duration, airy) {
        return clock(t) + (airy ? " – " : "–") + clock(t + duration)
    }
    function overlaps(t, reading) { return t < reading + 60 && t + 30 > reading }
    function events(d) {
        let list = []
        if (readings.includes(d))
            list.push({start: time(d), minutes: 60, name: "유리 정원 낭독", place: locationOf(d), call: false})
        if (d === 11 && booked)
            list.push({start: phone, minutes: 30, name: "표지 문구 통화", place: "편집자", call: true})
        return list.sort((a, b) => a.start - b.start)
    }
    function visit(d) {
        if (d < 4 || d > 15) return
        day = d
        editorOpen = false
        dateRows.itemAt(d - 4).forceActiveFocus(Qt.OtherFocusReason)
    }
    function edit() {
        if (!drafting) {
            marked = homes.slice()
            shift = 0
            drafting = true
        }
        editorOpen = true
        closeShift.forceActiveFocus(Qt.OtherFocusReason)
    }
    function cancel() {
        drafting = false
        marked = []
        shift = 0
        visit(day)
    }
    function toggleDay(d) {
        marked = marked.includes(d) ? marked.filter(n => n !== d) : marked.concat([d])
    }
    function store(times, call, label) {
        entries = entries.slice(0, cursor + 1).concat([{times: times, phone: call, label: label}])
        cursor++
    }
    function applyTimes() {
        if (!canApply) return
        const times = saved.times.map((t, i) => marked.includes(readings[i]) ? t + shift : t)
        const dates = homes.filter(d => marked.includes(d)).join("·")
        const amount = Math.abs(shift) === 60 ? "1시간" : "30분"
        store(times, phone, dates + "일  ·  집 녹음 " + amount + (shift > 0 ? " 늦춤" : " 앞당김"))
        if (proposed >= 0 && overlaps(proposed, time(11))) proposed = phone
        cancel()
    }
    function saveCall(t) {
        if (t >= 0 && (!offers.includes(t) || overlaps(t, time(11)))) return
        if (t === phone) return
        store(saved.times, t, t < 0 ? "11일 통화 삭제" : booked ? "11일 통화 시간 변경" : "11일 통화 추가")
        revising = false
        proposed = -1
        visit(11)
    }
    function recall(n) {
        if (drafting || cursor + n < 0 || cursor + n >= entries.length) return
        const last = phone
        cursor += n
        proposed = -1
        revising = false
        visit(phone === last ? day : 11)
    }
    function choose(t) {
        if (overlaps(t, time(11))) return
        proposed = t
    }

    Shortcut { sequence: "Left"; onActivated: book.visit(book.day - 1) }
    Shortcut { sequence: "Right"; onActivated: book.visit(book.day + 1) }
    Shortcut { sequence: "Up"; onActivated: book.visit(book.day - 1) }
    Shortcut { sequence: "Down"; onActivated: book.visit(book.day + 1) }
    Shortcut { sequence: "Ctrl+Z"; enabled: !book.drafting; onActivated: book.recall(-1) }
    Shortcut { sequence: "Ctrl+Shift+Z"; enabled: !book.drafting; onActivated: book.recall(1) }
    Shortcut {
        sequence: "Escape"
        onActivated: {
            if (book.editorOpen) book.cancel()
            else if (book.day === 11) { book.revising = false; book.proposed = -1 }
        }
    }

    // A second press in a disappearing button must not activate the page behind it.
    function turn(button) {
        const radius = Qt.styleHints.startDragDistance
        const p = button.mapToItem(book.contentItem, button.pressX, button.pressY)
        repeatGuard.x = p.x - radius
        repeatGuard.y = p.y - radius
        repeatGuard.width = repeatGuard.height = 2 * radius + 1
        doublePress.restart()
    }
    Timer { id: doublePress; interval: Qt.styleHints.mouseDoubleClickInterval }
    MouseArea { id: repeatGuard; z: 100; visible: doublePress.running }

    component Type: Text {
        font.family: book.sans
        font.pixelSize: 15
        color: book.ink
        verticalAlignment: Text.AlignVCenter
        textFormat: Text.PlainText
        renderType: Text.NativeRendering
    }
    component Small: Type {
        font.pixelSize: 13
        font.weight: Font.Medium
        color: book.quiet
    }
    component Title: Type {
        font.family: book.serif
        font.weight: Font.Bold
        font.pixelSize: 28
    }
    component Line: Rectangle {
        width: parent.width; height: 1
        color: book.rule
    }
    component Mark: Canvas {
        property bool ring: false
        property color hue: book.pencil
        onWidthChanged: requestPaint()
        onHeightChanged: requestPaint()
        onPaint: {
            let c = getContext("2d")
            c.reset()
            c.lineCap = "round"; c.strokeStyle = hue; c.lineWidth = 1.7
            if (ring) {
                c.translate(width / 2, height / 2)
                c.rotate(-0.16)
                c.scale((width - 5) / (height - 5), 1)
                c.beginPath(); c.arc(0,0,(height-6)/2,-1.25,4.79); c.stroke()
                c.globalAlpha = 0.48; c.lineWidth = 1
                c.beginPath(); c.arc(0,1,(height-5)/2,-3.9,-0.75); c.stroke()
            } else {
                c.beginPath(); c.moveTo(2,4.5); c.bezierCurveTo(width*.26,1,width*.6,3,width-2,2); c.stroke()
                c.globalAlpha = 0.48; c.lineWidth = 1
                c.beginPath(); c.moveTo(7,5.6); c.quadraticCurveTo(width*.52,2.7,width-7,4); c.stroke()
            }
        }
    }
    component Icon: Canvas {
        required property string shape
        property color hue: book.ink
        width: 20; height: width
        onWidthChanged: requestPaint()
        onHeightChanged: requestPaint()
        onShapeChanged: requestPaint()
        onHueChanged: requestPaint()
        onPaint: {
            let c = getContext("2d")
            c.reset()
            c.scale(width/24,height/24); c.lineCap = "round"; c.lineJoin = "round"
            c.strokeStyle = hue; c.fillStyle = hue; c.lineWidth = 1.7
            function line(points) {
                c.beginPath(); c.moveTo(points[0],points[1])
                for (let i=2; i<points.length; i+=2) c.lineTo(points[i],points[i+1])
                c.stroke()
            }
            if (shape === "logo") {
                c.lineWidth = 1.55
                line([2,9,2,18,8,19,12,21,16,19,22,18,22,9])
                line([5.5,6,5.5,15]); line([8.8,3.4,8.8,15.8])
                line([12,7.5,12,17]); line([15.2,4.5,15.2,15.8]); line([18.5,7,18.5,15])
            } else if (shape === "pencil") {
                line([3,21,4.3,15.7,17.2,2.8,21.2,6.8,8.3,19.7,3,21])
                line([14.7,5.3,18.7,9.3]); line([4.3,15.7,8.3,19.7]); line([13,21,22,21])
            } else if (shape === "calendar") {
                c.strokeRect(3.5,5,17,16)
                line([7.5,3,7.5,7]); line([16.5,3,16.5,7]); line([4,10,20,10])
                c.fillRect(7,13,4,4)
            } else if (shape === "check") line([4,12,9,17,20,6])
            else if (shape === "close") { line([5,5,19,19]); line([5,19,19,5]) }
            else if (shape === "next") line([9,5,16,12,9,19])
            else if (shape === "prev") line([15,5,8,12,15,19])
            else if (shape === "arrow") { line([3,12,21,12]); line([14,5,21,12,14,19]) }
            else if (shape === "house") {
                line([2,11,12,3,22,11]); line([5,9,5,21,19,21,19,9]); line([10,21,10,14,14,14,14,21])
            } else if (shape === "studio") {
                c.strokeRect(4,5,16,16); line([9,21,9,16,15,16,15,21])
                for(let i=0;i<3;i++) line([8+i*4,9,8+i*4,12])
            } else if (shape === "undo" || shape === "redo") {
                if (shape === "redo") {c.translate(24,0); c.scale(-1,1)}
                line([9,4,3,10,9,16]); c.beginPath(); c.moveTo(3,10)
                c.bezierCurveTo(13,10,20,8,20,20); c.stroke()
            } else if (shape === "clip") {
                c.beginPath(); c.moveTo(10,8); c.lineTo(10,17)
                c.bezierCurveTo(10,20,14,20,14,17); c.lineTo(14,5)
                c.bezierCurveTo(14,0,6,0,6,5); c.lineTo(6,17)
                c.bezierCurveTo(6,24,18,24,18,17); c.lineTo(18,7); c.stroke()
            }
        }
    }
    component Tap: AbstractButton {
        id: tap
        onPressed: doublePress.stop()
        hoverEnabled: true
        focusPolicy: Qt.StrongFocus
        padding: 0
        HoverHandler { cursorShape: tap.enabled ? Qt.PointingHandCursor : Qt.ArrowCursor }
        Keys.onReturnPressed: event => { if (!event.isAutoRepeat) tap.click() }
        Keys.onEnterPressed: event => { if (!event.isAutoRepeat) tap.click() }
        Rectangle {
            z: 5; anchors.fill: parent; anchors.margins: -2
            radius: 6; color: "transparent"
            border.width: 2; border.color: book.pencil; visible: tap.visualFocus
        }
    }
    component Action: Tap {
        id: action
        property string glyph: ""
        property bool primary: false
        property bool plain: false
        property bool warn: false
        property int size: 14
        readonly property color foreground: !enabled ? "#797467" : primary ? book.leaf : warn ? book.brick : book.ink
        implicitHeight: 42; implicitWidth: caption.width + (plain ? 12 : 32)
        background: Rectangle {
            radius: 6
            color: !action.enabled ? (action.primary ? "#e7e1d4" : "transparent")
                 : action.primary ? (action.down ? "#10100d" : action.hovered ? "#423f34" : book.ink)
                 : action.down ? "#e8decb" : action.hovered ? "#efe8d9" : "transparent"
            border.width: action.plain || action.primary ? 0 : 1
            border.color: action.enabled ? "#b8ad98" : book.rule
        }
        Row {
            id: caption
            anchors.centerIn: parent; spacing: action.text ? 8 : 0
            Icon {
                visible: action.glyph !== ""
                anchors.verticalCenter: parent.verticalCenter
                shape: action.glyph; hue: action.foreground
                width: action.size + 4
            }
            Type {
                visible: action.text !== ""
                text: action.text; font.pixelSize: action.size; color: action.foreground
                font.weight: Font.DemiBold
            }
        }
    }

    component Studio: Canvas {
        // Desk microphone, leaves and a single unbroken cord.
        height: Math.round(width * 1.1)
        onWidthChanged: requestPaint()
        onHeightChanged: requestPaint()
        onPaint: {
            let c = getContext("2d")
            c.reset(); c.scale(width / 216, height / 238)
            c.lineCap = "round"; c.lineJoin = "round"
            const black = "#39382f", shade = "#cfc4a9", bone = "#f5eedc", red = "#c55332"
            function begin(x, y) { c.beginPath(); c.moveTo(x, y) }
            function to(x, y) { c.lineTo(x, y) }
            function curve(a,b,d,e,f,g) { c.bezierCurveTo(a,b,d,e,f,g) }
            function stroke(w,hue) { c.lineWidth = w; c.strokeStyle = hue || black; c.stroke() }
            function fill(hue) { c.fillStyle = hue; c.fill() }
            function segment(x,y,u,v,w,hue) { begin(x,y); to(u,v); stroke(w || 1.5,hue) }
            function oval(x,y,w,h,hue,outline) {
                c.beginPath(); c.ellipse(x,y,w,h)
                fill(hue)
                if (outline) stroke(outline)
            }
            function sprig(x,y,angle,s) {
                c.save(); c.translate(x,y); c.rotate(angle); c.scale(s,s)
                begin(0,0); curve(-12,-13,-5,-25,2,-36); curve(12,-21,9,-8,0,0)
                fill("#e8e2c8"); stroke(1.5)
                begin(0,1); curve(1,-8,-1,-16,2,-32); stroke(1.1)
                for(let i=0;i<5;i++) segment(0,-5-i*4,5.5,-12-i*3.4,.85)
                c.restore()
            }
            begin(111,209); curve(165,184,174,160,188,64); stroke(1.7)
            sprig(186,78,.28,.95); sprig(181,105,-.35,1.22)
            sprig(179,114,.82,1.1); sprig(169,145,1.12,1.15)
            sprig(150,172,.67,.86); sprig(160,163,1.33,1.14)
            begin(80,210); curve(6,222,5,163,41,179)
            curve(69,192,5,208,22,165); curve(40,122,92,183,103,143); stroke(2.4)
            oval(52,205,112,21,black,1.7)
            oval(52,199,112,20,bone,2.3)
            oval(64,201,88,14,shade,1.2)
            for(let j=0;j<10;j++) segment(96+j*4,206,102+j*4,211,.9)
            begin(91,209); to(91,202); to(100,197); to(100,161); to(116,161); to(116,197)
            to(125,202); to(125,209); curve(120,214,96,214,91,209); fill(bone); stroke(2.2)
            c.fillStyle = black; c.fillRect(111,164,5,34); c.fillRect(100,172,16,6)
            segment(101,192,114,192,1.3)
            for(let j=0;j<7;j++) segment(96+j*4,203,96+j*4,208,1)
            begin(51,106); to(51,124); curve(51,191,164,191,164,124); to(164,106)
            stroke(11); stroke(6.4,bone)
            c.save(); c.translate(107,107); c.rotate(-.14)
            c.beginPath(); c.roundedRect(-43,-84,86,128,38,38); fill(shade); stroke(2.5)
            c.beginPath(); c.roundedRect(-43,-84,78,125,35,35); fill(bone); stroke(1.4)
            for(let j=0;j<15;j++) {
                const y = -77 + j*8
                const x = Math.min(9,Math.abs(y + 22)*.09)
                segment(35-x,y,39-x,y+2,.95)
            }
            for(let j=0;j<6;j++) {
                const y = -71 + j*9, w = [20,29,32,34,34,34][j]
                segment(-w-3,y,-10,y,5.5)
                segment(2,y,w-5,y,5.5)
            }
            segment(-42,-16,41,-16,1.6); segment(-42,-7,41,-7,1.6)
            segment(-37,-12,29,-12,3,red)
            oval(-15,-22,22,22,bone,1.7); oval(-10,-17,12,12,red,0)
            for(let j=0;j<7;j++) {
                const x = -31 + j*9
                segment(x,4,x,30-Math.abs(j-3)*4,5)
            }
            c.restore()
            for(const x of [51,164]) {
                oval(x-10,96,20,20,bone,2)
                oval(x-6,100,12,12,shade,1.3)
                segment(x-3,109,x+3,103,1.9)
            }
            segment(27,56,44,62,2.5,red); segment(33,34,48,47,2.5,red)
            segment(55,20,61,35,2.5,red)
            begin(33,229); curve(82,226,131,228,171,226); stroke(1.1,shade)
        }
    }

    // The left leaf shows committed events only.
    Item {
        id: agenda
        x: book.margin
        width: book.fold - x * 2; height: book.height
        readonly property int whenX: Math.round(width * 0.173)
        readonly property int nameX: Math.round(width * 0.43)
        readonly property int whereX: Math.round(width * 0.697)
        readonly property int tail: Math.round(Math.min(112, 88 + (height - 680) / 9))
        readonly property int namesH: 34
        readonly property int doubleExtra: book.booked ? 27 : 0
        readonly property real rowH: (height - book.mast - namesH - tail - doubleExtra - 8) / 12
        function rowOffset(i) { return Math.round(i * rowH) + (i >= 7 ? 8 : 0) + (i > 7 ? doubleExtra : 0) }

        Item {
            width: parent.width; height: book.mast
            Icon { x: 0; anchors.verticalCenter: parent.verticalCenter; shape: "logo"; hue: book.pencil; width: 36 }
            Title { x: 44; height: parent.height; text: "막간"; font.pixelSize: 31; font.weight: Font.Black }
            Rectangle { x: 122; anchors.verticalCenter: parent.verticalCenter; width: 1; height: 24; color: book.rule }
            Type { x: 143; height: parent.height; text: "2027년 1월"; font.pixelSize: 20; font.weight: Font.DemiBold }
            Action {
                anchors.right: parent.right; anchors.verticalCenter: parent.verticalCenter
                text: "오늘  5일 화"; glyph: "calendar"; height: 36
                onClicked: book.visit(5)
            }
        }
        Item {
            y: book.mast; width: parent.width; height: agenda.namesH
            Line { color: book.ink }
            Small { x: 12; height: parent.height; text: "날짜" }
            Small { x: agenda.whenX; height: parent.height; text: "시간" }
            Small { x: agenda.nameX; height: parent.height; text: "일정" }
            Small { x: agenda.whereX; height: parent.height; text: "장소 · 상대" }
            Line { y: parent.height - 1 }
        }
        Item {
            id: dates
            width: parent.width
            y: book.mast + agenda.namesH
            height: agenda.rowOffset(12)
            Repeater {
                id: dateRows
                model: 12
                delegate: Tap {
                    id: date
                    required property int index
                    readonly property int d: index + 4
                    readonly property bool selected: book.day === d
                    readonly property var list: book.events(d)
                    y: agenda.rowOffset(index)
                    width: dates.width
                    height: agenda.rowOffset(index + 1) - y - (index === 6 ? 8 : 0)
                    text: "1월 " + d + "일 " + book.weekday(d) + "요일, " +
                          (list.length ? list.map(e => book.span(e.start,e.minutes,false) + " " + e.name + " " + e.place).join(", ") : "일정 없음")
                    onClicked: book.visit(d)
                    background: Rectangle {
                        color: date.down ? "#efddc5" : date.selected ? book.tint : date.hovered ? "#f0eadd" : "transparent"
                        Rectangle {
                            visible: date.selected; width: 3; height: parent.height; color: book.pencil
                        }
                        Line { y: parent.height - 1; color: date.d === 10 || date.d === 15 ? "#b7ae9a" : book.rule }
                        Line { visible: date.d === 11; y: -1; color: "#b7ae9a" }
                    }
                    Mark {
                        x: 5; width: 34; height: 30
                        anchors.verticalCenter: parent.verticalCenter; ring: true; visible: date.d === 5
                    }
                    Type {
                        x: 9; width: 25; height: parent.height
                        horizontalAlignment: Text.AlignHCenter
                        text: date.d; font.pixelSize: book.narrow ? 17 : 18
                        font.weight: date.selected ? Font.Bold : Font.Medium
                        color: date.d === 5 ? book.brick : book.ink
                    }
                    Type {
                        x: 43; height: parent.height
                        text: book.weekday(date.d); font.pixelSize: 14
                        color: date.d === 5 ? book.brick : book.quiet
                    }
                    Icon {
                        x: 60; width: 15; anchors.verticalCenter: parent.verticalCenter
                        shape: "check"; hue: book.quiet; visible: date.d === 4
                    }
                    Small {
                        visible: !date.list.length; x: agenda.whenX; height: parent.height
                        text: date.d === 5 ? "오늘" : "—"
                        color: date.d === 5 ? book.brick : "#a09783"
                    }
                    Repeater {
                        model: date.list
                        delegate: Item {
                            id: eventRow
                            required property int index
                            required property var modelData
                            width: date.width; height: 27
                            y: Math.round((date.height - 27 * date.list.length)/2) + 27 * index
                            Type {
                                x: agenda.whenX; height: parent.height
                                font.pixelSize: book.narrow ? 15 : 16; font.weight: Font.DemiBold
                                text: book.span(eventRow.modelData.start, eventRow.modelData.minutes, false)
                            }
                            Type {
                                x: agenda.nameX; height: parent.height
                                text: eventRow.modelData.name; font.pixelSize: book.narrow ? 14 : 15
                                color: eventRow.modelData.call ? book.brick : book.ink
                                font.weight: eventRow.modelData.call ? Font.DemiBold : Font.Medium
                            }
                            Type {
                                id: place
                                x: agenda.whereX; height: parent.height; text: eventRow.modelData.place
                                color: date.d === 8 ? book.ink : book.quiet
                                font.pixelSize: book.narrow ? 13 : 14
                            }
                            Mark { x: place.x - 4; y: 22; width: place.width + 9; height: 7; visible: date.d === 8 }
                        }
                    }
                    Icon {
                        x: parent.width - 17; anchors.verticalCenter: parent.verticalCenter
                        width: 15; hue: date.selected ? book.brick : book.quiet
                        visible: date.selected || date.hovered; shape: "next"
                    }
                }
            }
        }
        Item {
            y: parent.height - height; height: agenda.tail; width: parent.width
            Item {
                visible: !book.drafting && book.entries.length === 1
                width: 245; height: 47; anchors.verticalCenter: parent.verticalCenter
                Type { text: "유리 정원 낭독"; font.weight: Font.DemiBold }
                Small { y: 25; text: "매주 월 · 수 · 금    /    총 6회" }
            }
            Item {
                visible: !book.drafting && book.entries.length > 1
                width: 245; height: 57; anchors.verticalCenter: parent.verticalCenter
                Type {
                    text: book.cursor ? book.saved.label : "처음 일정"
                    font.pixelSize: 14; font.weight: Font.DemiBold
                }
                Row {
                    x: -5; y: 23; spacing: 10
                    Action {
                        text: "되돌리기"; glyph: "undo"; plain: true; size: 13; height: 32
                        enabled: book.cursor > 0
                        onClicked: book.recall(-1)
                    }
                    Action {
                        text: "다시 실행"; glyph: "redo"; plain: true; size: 13; height: 32
                        visible: book.cursor + 1 < book.entries.length
                        onClicked: book.recall(1)
                    }
                }
            }
            Item {
                visible: book.drafting
                width: 220; height: 47; anchors.verticalCenter: parent.verticalCenter
                Type {
                    text: "집 녹음 " + book.marked.length + "회 선택"
                    font.weight: Font.DemiBold
                }
                Small { y: 25; text: "왼쪽은 변경 전 일정입니다" }
            }
            Action {
                id: startChange
                anchors.right: parent.right; anchors.verticalCenter: parent.verticalCenter
                text: book.editorOpen ? "집 녹음 편집 중" : book.drafting ? "이어서 편집" : "집 녹음 시간 바꾸기"
                glyph: "pencil"; size: 15; height: 46; width: book.narrow ? 196 : 210
                primary: true; enabled: !book.editorOpen
                onClicked: book.edit()
            }
        }
    }

    Rectangle {
        x: book.fold; width: book.width - x; height: book.height; color: book.leaf
        Rectangle { width: 1; height: parent.height; color: "#cfc4ac" }
        Rectangle {
            x: 1; width: 14; height: parent.height
            gradient: Gradient {
                orientation: Gradient.Horizontal
                GradientStop { position: 0; color: "#13644927" }
                GradientStop { position: 1; color: "#00644927" }
            }
        }
    }

    Item {
        id: sheet
        x: book.fold + book.margin + 6
        width: book.width - x - book.margin - 4; height: book.height

        Item {
            id: page
            anchors.fill: parent; visible: !book.editorOpen
            Item {
                width: parent.width; height: book.mast
                Title {
                    id: dayText
                    height: parent.height
                    text: "1월 " + book.day + "일"
                    font.pixelSize: book.narrow ? 26 : 29
                }
                Title {
                    id: dayName
                    x: dayText.width + 10; y: 3
                    height: parent.height; font.pixelSize: 20
                    text: book.weekday(book.day) + "요일"
                }
                Small {
                    x: dayName.x + dayName.width + 13; y: 5; height: parent.height
                    text: book.day === 4 ? "어제" : book.day === 5 ? "오늘" : book.day === 6 ? "내일" : ""
                    color: book.brick; font.weight: Font.Bold
                }
                Row {
                    anchors.right: parent.right; anchors.verticalCenter: parent.verticalCenter; spacing: 6
                    Action {
                        glyph: "prev"; width: 36; height: 36; enabled: book.day > 4
                        Accessible.name: "하루 전"; onClicked: book.visit(book.day - 1)
                    }
                    Action {
                        glyph: "next"; width: 36; height: 36; enabled: book.day < 15
                        Accessible.name: "다음 날"; onClicked: book.visit(book.day + 1)
                    }
                }
                Line { y: parent.height; color: book.ink }
            }

            Item {
                id: daily
                y: book.mast; width: parent.width; height: parent.height - y; visible: book.day !== 11
                readonly property bool hasReading: book.readings.includes(book.day)
                readonly property int nextDay: book.readings.find(d => d > book.day) || 15
                Item {
                    width: parent.width; height: memo.y
                    Studio {
                        width: Math.round(Math.min(226, parent.width * 0.405))
                        anchors.right: parent.right; anchors.verticalCenter: parent.verticalCenter
                    }
                    Column {
                        anchors.verticalCenter: parent.verticalCenter; spacing: 8; visible: daily.hasReading
                        Small {
                            text: book.day === 4 ? "낭독 완료   ·   60분" : book.day === 8 ? "함께 낭독   ·   60분" : "정기 낭독   ·   60분"
                        }
                        Title {
                            text: daily.hasReading ? book.span(book.time(book.day), 60, true) : ""
                            font.pixelSize: book.narrow ? 28 : 32
                        }
                        Item { width: 1; height: 3 }
                        Type {
                            text: "유리 정원 낭독"; font.pixelSize: book.narrow ? 19 : 21
                            font.weight: Font.DemiBold
                        }
                        Row {
                            spacing: 7
                            Icon {
                                width: 17; hue: book.quiet
                                anchors.verticalCenter: parent.verticalCenter
                                shape: book.day === 8 ? "studio" : "house"
                            }
                            Type { text: book.locationOf(book.day); color: book.quiet; font.pixelSize: 15 }
                        }
                    }
                    Column {
                        anchors.verticalCenter: parent.verticalCenter; spacing: 8; visible: !daily.hasReading
                        Title { text: "일정이 없어요"; font.pixelSize: book.narrow ? 23 : 26 }
                        Item { width: 1; height: 7 }
                        Small { text: "다음 낭독" }
                        Action {
                            x: -5; plain: true; height: 36
                            text: daily.nextDay + "일 " + book.weekday(daily.nextDay) + "요일   " + book.clock(book.time(daily.nextDay))
                            onClicked: book.visit(daily.nextDay)
                            Icon { x: parent.width + 3; width: 17; anchors.verticalCenter: parent.verticalCenter; shape: "arrow" }
                        }
                    }
                }
                Rectangle {
                    id: memo
                    y: parent.height - height - Math.round(parent.height * .08)
                    width: parent.width; height: Math.round(Math.min(288, parent.height * .401))
                    color: "#f4edda"; radius: 2
                    readonly property int pad: book.narrow ? 23 : 29
                    Rectangle { y: parent.height; width: parent.width; height: 2; color: "#1c8b7751" }
                    Icon { x: parent.width - 55; y: -12; width: 35; shape: "clip"; hue: book.pencil; rotation: 9 }
                    Small {
                        x: memo.pad; y: Math.round(memo.height * .11); color: book.brick
                        text: book.booked ? "편집자와 통화   ·   일정에 추가됨" : "편집자가 제안한 시간   ·   30분"
                        font.weight: Font.DemiBold
                    }
                    Title {
                        x: memo.pad; y: Math.round(memo.height * .272); font.pixelSize: book.narrow ? 21 : 23
                        text: "표지 문구 통화"
                    }
                    Row {
                        x: memo.pad; y: Math.round(memo.height * .455); spacing: 12
                        Type { text: "1월 11일 월요일"; font.pixelSize: 15 }
                        Type {
                            text: book.booked ? book.span(book.phone, 30, false) : "14:30  또는  15:30"
                            font.weight: Font.DemiBold; font.pixelSize: 15
                        }
                    }
                    Line { x: memo.pad; width: parent.width - 2*x; y: Math.round(memo.height * .655); color: "#d9cdb2" }
                    Tap {
                        id: compareLink
                        x: memo.pad - 7; y: Math.round(memo.height * .705)
                        width: memo.width - 2*x; height: 47
                        text: book.booked ? "11일 일정 보기" : "11일 일정과 비교하기"
                        onClicked: { book.turn(this); book.visit(11) }
                        background: Rectangle { color: compareLink.down ? "#dfd2b3" : compareLink.hovered ? "#ebdfc5" : "transparent"; radius: 5 }
                        Type {
                            id: compareText
                            x: 7; anchors.verticalCenter: parent.verticalCenter
                            text: compareLink.text; font.weight: Font.DemiBold
                        }
                        Mark { x: 3; y: 34; width: compareText.width + 12; height: 7 }
                        Icon {
                            x: parent.width - 31; width: 23
                            anchors.verticalCenter: parent.verticalCenter
                            shape: "arrow"
                        }
                    }
                }
            }

            Item {
                id: monday
                visible: book.day === 11
                y: book.mast + 1; width: parent.width; height: parent.height - y
                readonly property int start: book.time(11)
                Item {
                    visible: book.comparing
                    width: parent.width; height: Math.round(monday.height * .214)
                    Column {
                        anchors.verticalCenter: parent.verticalCenter; spacing: 5
                        Title {
                            text: book.span(monday.start, 60, true)
                            font.pixelSize: book.narrow ? 26 : 29
                        }
                        Type {
                            text: "유리 정원 낭독   ·   집 녹음실"
                            font.pixelSize: 16; font.weight: Font.Medium
                        }
                    }
                    Studio { width: Math.round(parent.height * .68); anchors.right: parent.right; anchors.verticalCenter: parent.verticalCenter }
                }
                Item {
                    id: sequence
                    visible: !book.comparing; width: parent.width
                    height: Math.round(monday.height * .504)
                    Rectangle { x: 16; y: parent.height * .25 - 20; width: 1; height: parent.height * .5; color: book.rule }
                    Repeater {
                        model: book.booked ? book.events(11) : []
                        delegate: Item {
                            id: detail
                            required property int index
                            required property var modelData
                            width: sequence.width; height: Math.floor(sequence.height / 2); y: index * height
                            Rectangle {
                                y: Math.round(detail.height/2 - 36)
                                width: 33; height: 33; radius: 17; color: book.leaf
                                border.width: 1; border.color: detail.modelData.call ? book.pencil : book.ink
                                Type {
                                    anchors.centerIn: parent; text: detail.index + 1
                                    color: detail.modelData.call ? book.brick : book.ink; font.weight: Font.DemiBold
                                }
                            }
                            Column {
                                x: 52; spacing: 5; anchors.verticalCenter: parent.verticalCenter
                                Title { text: book.span(detail.modelData.start, detail.modelData.minutes, true); font.pixelSize: 25 }
                                Type {
                                    text: detail.modelData.name + "   ·   " + detail.modelData.place
                                    font.pixelSize: 16; font.weight: Font.Medium
                                }
                            }
                            Action {
                                anchors.verticalCenter: parent.verticalCenter; anchors.right: parent.right
                                enabled: visible; visible: detail.modelData.call
                                glyph: "pencil"; size: 13; height: 36; width: 85; text: "수정"
                                onClicked: {
                                    book.turn(this)
                                    book.proposed = book.phone
                                    book.revising = true
                                }
                            }
                        }
                    }
                }
                Item {
                    id: ruler
                    y: book.comparing ? Math.round(monday.height * .213) : sequence.height + 10
                    width: parent.width; height: Math.round(monday.height * .216)
                    readonly property int gutter: 56
                    readonly property int firstTick: monday.start === 810 ? 810 : 840
                    readonly property int lastTick: monday.start === 930 ? 990 : 960
                    readonly property int divisions: (lastTick - firstTick) / 30
                    readonly property real step: (width - gutter - 18) / divisions
                    readonly property int lineH: Math.round((height - 40) / 2)
                    readonly property int start: Math.max(firstTick, monday.start)
                    readonly property int end: Math.min(lastTick, monday.start + 60)
                    function point(t) { return Math.round(gutter + step * ((t - firstTick) / 30)) }
                    Repeater {
                        model: ruler.divisions + 1
                        delegate: Item {
                            required property int index
                            x: ruler.point(ruler.firstTick + index*30); height: ruler.height
                            Small { x: -21; width: 42; horizontalAlignment: Text.AlignHCenter; text: book.clock(ruler.firstTick + index*30); font.pixelSize: 12 }
                            Rectangle { y: 24; width: 1; height: parent.height - 24; color: book.rule }
                        }
                    }
                    Small { y: 25; height: ruler.lineH; text: "낭독" }
                    Small { y: 32 + ruler.lineH; height: ruler.lineH; text: book.comparing ? "통화 후보" : "통화"; font.pixelSize: 12 }
                    Rectangle {
                        id: readingBar
                        y: 26; x: ruler.point(ruler.start); height: ruler.lineH
                        width: Math.max(0, ruler.point(ruler.end) - x)
                        visible: width > 0; color: book.ink; radius: 3
                        Row {
                            spacing: 3; height: 20; anchors.centerIn: parent
                            Repeater {
                                model: Math.max(0, Math.floor((readingBar.width - 14) / 5))
                                delegate: Rectangle {
                                    required property int index
                                    width: 2; radius: 1
                                    height: [6,10,20,14,8,6,13,19,10,6,11,4][index%12]
                                    y: Math.round((20-height)/2); color: "#eee4ce"
                                }
                            }
                        }
                    }
                    Rectangle {
                        x: ruler.gutter + 6; y: 26; height: ruler.lineH
                        width: outside.width + 12; color: book.leaf
                        visible: ruler.end <= ruler.start
                        Small { id: outside; anchors.centerIn: parent; text: "이 시간대에 낭독 없음" }
                    }
                    Repeater {
                        model: book.offers
                        delegate: Tap {
                            id: slotBlock
                            required property int modelData
                            readonly property bool clash: book.overlaps(modelData,monday.start)
                            readonly property bool chosen: book.comparing ? book.proposed === modelData : book.phone === modelData
                            x: ruler.point(modelData); width: ruler.point(modelData + 30) - x
                            y: 33 + ruler.lineH; height: ruler.lineH
                            visible: book.comparing || chosen; enabled: book.comparing && !clash
                            text: !book.comparing ? "통화" : clash ? "겹침" : chosen ? "선택" : "가능"
                            Accessible.name: book.clock(modelData) + " " + text
                            onClicked: book.choose(modelData)
                            background: Rectangle {
                                color: slotBlock.clash ? "#e7e1d4" : slotBlock.chosen ? book.brick : slotBlock.hovered ? "#f0cebb" : book.tint
                                border.width: slotBlock.clash || slotBlock.chosen ? 0 : 1
                                border.color: book.pencil; radius: 3
                            }
                            Type {
                                anchors.centerIn: parent; text: slotBlock.text
                                color: slotBlock.clash ? book.quiet : slotBlock.chosen ? book.leaf : book.brick
                                font.pixelSize: 13; font.weight: Font.Bold
                            }
                        }
                    }
                }

                Item {
                    visible: !book.comparing
                    width: parent.width; y: ruler.y + ruler.height + 15; height: parent.height - y
                    readonly property int gap: monday.start > book.phone ? monday.start - book.phone - 30 : book.phone - monday.start - 60
                    Column {
                        anchors.verticalCenter: parent.verticalCenter; spacing: 6
                        Small { text: "1월 11일   ·   일정 2건" }
                        Title {
                            text: (book.phone < monday.start ? "통화 후 " : "낭독 후 ") +
                               (parent.parent.gap === 0 ? "바로 " : parent.parent.gap + "분 뒤 ") +
                               (book.phone < monday.start ? "낭독" : "통화")
                            font.pixelSize: 21
                            Mark { x: -2; y: parent.height + 1; width: parent.width + 5; height: 7 }
                        }
                    }
                }

                Item {
                    id: invitation
                    visible: book.comparing
                    y: Math.round(monday.height * .476); width: parent.width
                    height: parent.height - y - book.margin
                    Line {}
                    Small {
                        y: 16; text: "편집자 제안   ·   30분   ·   한 번"; color: book.brick
                    }
                    Title { y: 41; text: "표지 문구 통화"; font.pixelSize: 22 }
                    Repeater {
                        model: book.offers
                        delegate: Tap {
                            id: option
                            required property int modelData
                            required property int index
                            readonly property bool conflict: book.overlaps(modelData,monday.start)
                            readonly property bool picked: book.proposed === modelData
                            width: invitation.width; height: Math.floor((invitation.height - 153) / 2)
                            y: 83 + (height + 7) * index
                            enabled: !conflict
                            text: book.span(modelData,30,true) + " " + stateText.text
                            onClicked: book.choose(modelData)
                            background: Rectangle {
                                radius: 5
                                color: option.conflict ? "#efeadf" : option.picked ? book.tint : option.hovered ? book.paper : "transparent"
                                border.width: option.conflict ? 0 : 1
                                border.color: option.picked ? book.brick : "#b9af9b"
                            }
                            Rectangle {
                                x: 15; anchors.verticalCenter: parent.verticalCenter; radius: 10; width: 18; height: 18
                                visible: !option.conflict
                                color: "transparent"; border.color: option.picked ? book.brick : book.quiet
                                Rectangle { width: 10; height: 10; radius: 5; color: book.brick; anchors.centerIn: parent; visible: option.picked }
                            }
                            Icon { x: 15; width: 18; anchors.verticalCenter: parent.verticalCenter; shape: "close"; hue: book.quiet; visible: option.conflict }
                            Type {
                                x: 48; height: parent.height; text: book.span(option.modelData,30,true)
                                font.pixelSize: 17; font.weight: Font.DemiBold
                            }
                            Small {
                                id: stateText
                                anchors.right: parent.right; anchors.rightMargin: 16; height: parent.height
                                text: option.conflict ? "낭독과 겹침" : option.modelData === book.phone ? "현재 일정" : option.picked ? "선택함" : "가능"
                                color: option.conflict ? book.quiet : book.brick
                            }
                        }
                    }
                    Row {
                        y: parent.height - 46; width: parent.width; spacing: 8
                        Action {
                            visible: book.revising; text: "통화 삭제"; plain: true; warn: true
                            width: 91; height: 46
                            onClicked: { book.turn(this); book.saveCall(-1) }
                        }
                        Action {
                            visible: book.revising; text: "취소"; width: 74; height: 46
                            onClicked: { book.turn(this); book.proposed = -1; book.revising = false }
                        }
                        Action {
                            width: invitation.width - (book.revising ? 181 : 0); height: 46
                            primary: true; enabled: book.canBook
                            text: book.revising ? "통화 시간 변경" : book.canBook ? book.clock(book.proposed) + "  통화 일정 추가" : "통화 일정 추가"
                            onClicked: { book.turn(this); book.saveCall(book.proposed) }
                        }
                    }
                }
            }
        }

        Item {
            id: changes
            anchors.fill: parent; visible: book.editorOpen
            readonly property int beforeX: Math.round(width * .30)
            readonly property int afterX: Math.round(width * .71)
            readonly property int tableY: book.mast + 111
            readonly property int footY: height - 46 - book.margin
            readonly property int rowH: Math.floor((footY - tableY - 199) / 4)
            Title {
                height: book.mast; text: "집 녹음 시간 바꾸기"
                font.pixelSize: book.narrow ? 24 : 27
            }
            Action {
                anchors.right: parent.right; y: Math.round((book.mast-height)/2)
                id: closeShift
                plain: true; width: 38; height: 38; glyph: "close"
                Accessible.name: "편집 취소"
                onClicked: { book.turn(this); book.cancel() }
            }
            Small { y: book.mast - 5; text: "유리 정원 낭독   ·   집 녹음실   ·   매회 60분" }
            Row {
                y: book.mast + 35; spacing: 6
                Repeater {
                    model: [-60, -30, 30, 60]
                    delegate: Tap {
                        id: movement
                        required property int modelData
                        readonly property bool chosen: book.shift === modelData
                        width: Math.floor((changes.width - 18) / 4); height: 47
                        text: (Math.abs(modelData) === 60 ? "1시간" : "30분") + (modelData < 0 ? " 일찍" : " 늦게")
                        Accessible.checkable: true; Accessible.checked: chosen
                        onClicked: book.shift = modelData
                        background: Rectangle {
                            radius: 5
                            color: movement.chosen ? book.ink : movement.down ? "#e8decb" : movement.hovered ? book.paper : "transparent"
                            border.width: movement.chosen ? 0 : 1
                            border.color: "#b9af9b"
                        }
                        Type {
                            anchors.centerIn: parent; text: movement.text
                            color: movement.chosen ? book.leaf : book.ink
                            font.pixelSize: book.narrow ? 13 : 14; font.weight: Font.DemiBold
                        }
                    }
                }
            }
            Item {
                y: changes.tableY; width: parent.width; height: 32
                Small { text: "변경할 날" }
                Small { x: changes.beforeX; text: "현재" }
                Small { x: changes.afterX; text: "변경 후"; color: book.brick }
                Line { y: 30; color: "#a49a85" }
            }
            Repeater {
                model: book.homes
                delegate: Tap {
                    id: occurrence
                    required property int modelData
                    required property int index
                    readonly property bool chosen: book.marked.includes(modelData)
                    readonly property int before: book.time(modelData)
                    readonly property int after: before + book.shift
                    readonly property bool problem: chosen && (after < 0 || after > 1380 || (modelData === 11 && book.collides))
                    y: changes.tableY + 31 + index * height
                    width: changes.width; height: changes.rowH
                    text: modelData + "일 " + book.weekday(modelData) + "요일, " + book.span(before,60,false) + " " + afterText.text
                    Accessible.checkable: true; Accessible.checked: chosen
                    onClicked: book.toggleDay(modelData)
                    background: Rectangle {
                        color: occurrence.problem ? "#f8decc" : occurrence.down ? "#eee2cd" : occurrence.hovered ? book.paper : "transparent"
                        Line { y: parent.height - 1 }
                    }
                    Rectangle {
                        x: 4; anchors.verticalCenter: parent.verticalCenter
                        width: 19; height: 19; radius: 4
                        border.width: occurrence.chosen ? 0 : 1; border.color: book.quiet
                        color: occurrence.chosen ? book.ink : "transparent"
                        Icon { anchors.centerIn: parent; visible: occurrence.chosen; shape: "check"; width: 17; hue: book.leaf }
                    }
                    Type {
                        x: 34; height: parent.height; text: occurrence.modelData + "일 " + book.weekday(occurrence.modelData)
                        font.weight: Font.Medium
                    }
                    Type {
                        x: changes.beforeX; height: parent.height
                        font.pixelSize: book.narrow ? 14 : 15
                        text: book.span(occurrence.before,60,false)
                    }
                    Icon {
                        x: Math.round(changes.width * .61); anchors.verticalCenter: parent.verticalCenter
                        width: 18; shape: "arrow"; hue: book.quiet
                        visible: occurrence.chosen && book.shift !== 0
                    }
                    Type {
                        id: afterText
                        x: changes.afterX; height: parent.height
                        font.pixelSize: book.narrow ? 14 : 15
                        text: !occurrence.chosen ? "그대로" : !book.shift ? "—" :
                              occurrence.after < 0 || occurrence.after > 1380 ? "날짜 벗어남" : book.span(occurrence.after,60,false)
                        font.weight: occurrence.chosen ? Font.DemiBold : Font.Normal
                        color: occurrence.chosen && book.shift ? book.brick : book.quiet
                    }
                }
            }
            Item {
                y: changes.tableY + 4 * changes.rowH + 48; width: parent.width
                Small { text: "그대로 두는 낭독" }
                Repeater {
                    model: [4, 8]
                    delegate: Item {
                        id: excluded
                        required property int index
                        required property int modelData
                        y: 29 + index * 32; height: 30; width: changes.width
                        Type { x: 3; height: parent.height; text: excluded.modelData + "일 " + book.weekday(excluded.modelData); font.pixelSize: 14 }
                        Type { x: 65; height: parent.height; text: book.span(book.time(excluded.modelData),60,false); font.pixelSize: 14; font.weight: Font.Medium }
                        Type {
                            x: 175; height: parent.height
                            text: book.locationOf(excluded.modelData) + (excluded.modelData === 4 ? " · 완료" : " · 함께 낭독")
                            font.pixelSize: book.narrow ? 13 : 14
                        }
                    }
                }
            }
            Line { y: changes.footY - 58 }
            Type {
                y: changes.footY - 58; height: 54
                color: book.outOfDay || book.collides ? book.brick : book.quiet
                font.pixelSize: book.narrow ? 13 : 14; font.weight: Font.Medium
                text: book.outOfDay ? "날짜를 넘길 수 없어요. 다른 시간을 고르세요." :
                      book.collides ? "11일 표지 문구 통화(" + book.span(book.phone,30,false) + ")와 겹쳐요." :
                      !book.marked.length ? "시간을 바꿀 날을 선택하세요." :
                      !book.shift ? "위에서 얼마나 옮길지 고르세요." :
                      "집 녹음 " + book.marked.length + "회의 시간만 " +
                      (Math.abs(book.shift) === 60 ? "1시간" : "30분") + (book.shift > 0 ? " 늦춥니다." : " 앞당깁니다.")
            }
            Row {
                y: changes.footY; spacing: 12
                Action {
                    text: "취소"; height: 46; width: 104
                    onClicked: { book.turn(this); book.cancel() }
                }
                Action {
                    height: 46; width: changes.width - 116; primary: true
                    text: "집 녹음 " + book.marked.length + "회 변경"; enabled: book.canApply; size: 15
                    onClicked: { book.turn(this); book.applyTimes() }
                }
            }
        }
    }
}
