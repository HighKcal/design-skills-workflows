import QtQuick
import QtQuick.Controls

ApplicationWindow {
    id: book
    title: "막간"
    width: 1120
    height: 760
    minimumWidth: 960
    minimumHeight: 680
    visible: true
    color: paper

    readonly property color paper: "#faf6ed"
    readonly property color ink: "#282520"
    readonly property color gray: "#6f685d"
    readonly property color rule: "#d9d1c3"
    readonly property color red: "#b64327"
    readonly property color pencil: "#db5a33"
    readonly property color hover: "#eee7d9"
    readonly property color focusInk: "#964228"
    readonly property string sans: "Noto Sans CJK KR"
    readonly property string serif: "Noto Serif CJK KR"

    readonly property bool small: width < 1040 || height < 720
    readonly property int margin: small ? 28 : 38
    readonly property int gutter: small ? 24 : 32
    readonly property int fold: Math.round(width * 0.514)
    readonly property int headHeight: small ? 74 : 82
    readonly property int stripHeight: small ? 86 : 96
    readonly property int bodyTop: headHeight + stripHeight + (small ? 12 : 17)
    readonly property int bodyHeight: height - bodyTop - (small ? 22 : 28)
    readonly property int titleHeight: small ? 76 : 84

    readonly property var dates: [4, 6, 8, 11, 13, 15]
    readonly property var remaining: [6, 11, 13, 15]
    readonly property string story: "유리 정원 낭독"
    readonly property string phoneName: "표지 문구 통화"
    property var starts: [840, 840, 600, 840, 840, 840]
    property int callAt: -1
    property int day: 6
    property var lastChange: null
    property bool editing: false
    property int draftDay: 0
    property int draftAt: 840
    property bool whole: true

    readonly property bool hasCall: callAt >= 0
    readonly property bool hasReading: dates.includes(day)
    readonly property int readingAt: at(day)
    readonly property var changedDays: differences()
    readonly property bool clash: changedDays.includes(11) && hasCall && overlaps(draftAt, callAt)
    readonly property int firstChanged: changedDays.length ? changedDays[0] : 0
    readonly property bool canApply: editing && changedDays.length > 0 && !clash

    function clock(minute) {
        let h = Math.floor(minute / 60)
        return (h < 10 ? "0" : "") + h + ":" + (minute % 60 === 0 ? "00" : "30")
    }
    function span(start, minutes) {
        return clock(start) + " – " + clock(start + minutes)
    }
    function dow(d) { return "월화수목금토일"[(d - 4) % 7] }
    function place(d) { return d === 8 ? "소리숲 스튜디오" : "집 녹음실" }
    function at(d) {
        let i = dates.indexOf(d)
        return i >= 0 ? starts[i] : -1
    }
    function overlaps(reading, phone) {
        return phone < reading + 60 && reading < phone + 30
    }
    function differences() {
        let days = []
        if (draftDay) {
            for (let d of remaining) {
                if ((whole || draftDay === d) && at(d) !== draftAt)
                    days.push(d)
            }
        }
        return days
    }
    function names(days) {
        return days.map(d => d + "일").join(" · ")
    }
    function jump(d) {
        if (d < 4 || d > 17) return
        editing = false
        day = d
    }
    function calendarFocus(d) {
        jump(d)
        dayButtons.itemAt(day - 4).forceActiveFocus(Qt.TabFocusReason)
    }
    function startEdit(single) {
        if (!draftDay) {
            draftDay = remaining.includes(day) ? day : remaining[0]
            draftAt = at(draftDay)
            whole = !single
        }
        day = draftDay
        editing = true
        plusHour.forceActiveFocus(Qt.OtherFocusReason)
    }
    function closeDraft() {
        editing = false
        draftDay = 0
        changeButton.forceActiveFocus(Qt.OtherFocusReason)
    }
    function keep(label, d) {
        lastChange = {label: label, starts: starts.slice(), callAt: callAt, day: d}
    }
    function applyReading() {
        if (!canApply) return
        let modified = starts.slice()
        for (let d of changedDays)
            modified[dates.indexOf(d)] = draftAt
        let selected = changedDays.includes(draftDay) ? draftDay : firstChanged
        keep("녹음 " + changedDays.length + "회 변경", selected)
        starts = modified
        day = selected
        closeDraft()
    }
    function scheduleCall(t) {
        if (editing || day !== 11 || hasCall || (t !== 870 && t !== 930) || overlaps(at(11), t)) return
        keep("통화 추가", 11)
        callAt = t
        dayButtons.itemAt(7).forceActiveFocus(Qt.OtherFocusReason)
    }
    function dropCall() {
        if (day !== 11 || !hasCall || editing) return
        keep("통화 삭제", 11)
        callAt = -1
        dayButtons.itemAt(7).forceActiveFocus(Qt.OtherFocusReason)
    }
    function undo() {
        if (!lastChange || editing) return
        let old = lastChange
        lastChange = null
        starts = old.starts.slice()
        callAt = old.callAt
        jump(old.day)
        dayButtons.itemAt(day - 4).forceActiveFocus(Qt.OtherFocusReason)
    }
    function step(minutes) {
        if (!editing) return
        let next = draftAt + minutes
        if (next >= 0 && next <= 1380) draftAt = next
    }

    Shortcut {
        sequence: "Esc"
        enabled: book.editing
        onActivated: book.closeDraft()
    }

    component Letter: Text {
        property bool literary: false
        color: book.ink
        font.family: literary ? book.serif : book.sans
        font.pixelSize: 14
        font.letterSpacing: literary ? -0.7 : -0.2
        textFormat: Text.PlainText
        verticalAlignment: Text.AlignVCenter
        renderType: Text.NativeRendering
    }
    component Rule: Rectangle {
        height: 1
        width: parent.width
        color: book.rule
    }
    component Press: AbstractButton {
        id: control
        hoverEnabled: true
        focusPolicy: Qt.StrongFocus
        Accessible.name: text
        Keys.onReturnPressed: event => { if (!event.isAutoRepeat && enabled) clicked() }
        Keys.onEnterPressed: event => { if (!event.isAutoRepeat && enabled) clicked() }
        background: Rectangle {
            radius: 4
            color: control.down ? "#e5dccb" : control.hovered ? book.hover : "transparent"
            border.width: control.visualFocus ? 2 : 0
            border.color: book.focusInk
        }
        contentItem: Item {}
    }

    component Glyph: Canvas {
        antialiasing: true
        onVisibleChanged: if (visible) requestPaint()
        id: glyph
        property string shape
        property color inkColor: book.ink
        width: 20
        height: width
        onShapeChanged: requestPaint()
        onInkColorChanged: requestPaint()
        onWidthChanged: requestPaint()
        onHeightChanged: requestPaint()
        onPaint: {
            const c = getContext("2d")
            c.reset()
            c.scale(width / 24, height / 24)
            c.lineCap = "round"
            c.lineJoin = "round"
            c.lineWidth = 1.8
            c.fillStyle = inkColor
            c.strokeStyle = inkColor
            c.beginPath()
            switch (shape) {
            case "phone":
                c.moveTo(4.1, 3.6)
                c.lineTo(7.6, 2.8)
                c.quadraticCurveTo(8.7, 2.7, 9.2, 4)
                c.lineTo(10.5, 7.5)
                c.lineTo(8.5, 10.3)
                c.quadraticCurveTo(10.1, 13.8, 13.9, 15.8)
                c.lineTo(16.8, 13.6)
                c.lineTo(20.7, 15.3)
                c.quadraticCurveTo(21.5, 15.6, 21.2, 17.3)
                c.lineTo(20.6, 20.5)
                c.quadraticCurveTo(20.3, 21.8, 17.5, 21.1)
                c.bezierCurveTo(10.5, 19.7, 3.5, 12.5, 3, 5.1)
                c.quadraticCurveTo(3.1, 4.1, 4.1, 3.6)
                break
            case "write":
                c.moveTo(3.7, 20.4)
                c.lineTo(4.9, 15.1)
                c.lineTo(16.7, 3.3)
                c.quadraticCurveTo(17.9, 2, 19.2, 3.4)
                c.lineTo(20.6, 5)
                c.quadraticCurveTo(21.9, 6.1, 20.4, 7.5)
                c.lineTo(8.7, 19.2)
                c.closePath()
                c.moveTo(14.7, 5.5)
                c.lineTo(18.5, 9.3)
                c.moveTo(4.9, 15.1)
                c.lineTo(8.7, 19.2)
                break
            case "back":
                c.moveTo(9.4, 3.9)
                c.lineTo(3.4, 9.7)
                c.lineTo(9.4, 15.4)
                c.moveTo(4.1, 9.7)
                c.lineTo(14.8, 9.7)
                c.quadraticCurveTo(20.1, 9.9, 20.1, 15.3)
                c.quadraticCurveTo(19.9, 20, 14.9, 20)
                break
            case "chevron":
                c.moveTo(9, 5.9); c.lineTo(15.1, 12); c.lineTo(9, 18.1)
                break
            case "arrow":
                c.moveTo(3, 12); c.lineTo(21, 12)
                c.moveTo(14, 5); c.lineTo(21, 12); c.lineTo(14, 19)
                break
            case "check":
                c.moveTo(4.2, 12.4); c.lineTo(9.9, 18.3); c.lineTo(20.4, 5.6)
                c.lineWidth = 2.3
                break
            case "here":
                c.arc(12, 9.5, 2.5, 0, Math.PI * 2, false)
                c.moveTo(12, 22)
                c.bezierCurveTo(8.5, 18.1, 4.5, 14.2, 4.5, 9.5)
                c.arc(12, 9.5, 7.5, Math.PI, 0, false)
                c.quadraticCurveTo(19.5, 14.3, 12, 22)
                break
            case "calendar":
                c.rect(3.2, 4.9, 17.6, 16.4)
                c.moveTo(8, 2.6); c.lineTo(8, 7.1)
                c.moveTo(16, 2.6); c.lineTo(16, 7.1)
                c.moveTo(3.2, 10); c.lineTo(20.8, 10)
                c.moveTo(8.1, 15.3); c.lineTo(15.9, 15.3)
                break
            case "plus":
                c.moveTo(4, 12); c.lineTo(20, 12)
                c.moveTo(12, 4); c.lineTo(12, 20)
                break
            }
            c.stroke()
        }
    }

    component ButtonText: Press {
        id: box
        property string symbol: ""
        property bool dark: false
        property bool flat: false
        property int size: 14
        property int space: 16
        property color writing: !enabled ? "#837c70" : dark ? book.paper : book.ink
        implicitWidth: label.implicitWidth + space * 2
        implicitHeight: 40
        background: Rectangle {
            radius: 5
            color: !box.enabled ? "#e6e1d7" :
                   box.dark ? (box.down ? "#151412" : box.hovered ? "#494236" : book.ink) :
                   box.down ? "#e7dece" : box.hovered ? book.hover : "transparent"
            border.width: box.visualFocus ? 2 : box.flat || box.dark || !box.enabled ? 0 : 1
            border.color: box.visualFocus ? book.pencil : box.hovered ? "#8b7f6e" : "#aea392"
        }
        contentItem: Item {
            Row {
                id: label
                spacing: 8
                anchors.centerIn: parent
                Glyph {
                    visible: box.symbol.length > 0
                    shape: box.symbol
                    inkColor: box.writing
                    width: box.size + 3
                    anchors.verticalCenter: parent.verticalCenter
                }
                Letter {
                    text: box.text
                    font.pixelSize: box.size
                    font.weight: Font.DemiBold
                    color: box.writing
                }
            }
        }
    }

    component Scribble: Canvas {
        antialiasing: true
        onVisibleChanged: if (visible) requestPaint()
        property bool circle: false
        onWidthChanged: requestPaint()
        onHeightChanged: requestPaint()
        onPaint: {
            const c = getContext("2d")
            c.reset()
            c.lineCap = "round"
            c.strokeStyle = book.pencil
            if (circle) {
                c.scale(width / 52, height / 46)
                for (let n = 0; n < 3; n++) {
                    c.globalAlpha = n === 0 ? 0.96 : 0.46
                    c.lineWidth = n === 0 ? 2.15 : 0.85
                    c.beginPath()
                    c.moveTo(38 - 2 * n, 5 + n)
                    c.bezierCurveTo(17, -1 + n, 1 + n, 11, 3.7 + n, 26)
                    c.bezierCurveTo(6.5 + n, 45, 39, 47 - n, 47.1 + n, 28)
                    c.bezierCurveTo(52.5, 16, 44 + n, 5, 25, 4.5 - n)
                    c.stroke()
                }
            } else {
                for (let k = 0; k < 3; k++) {
                    c.strokeStyle = book.pencil
                    c.lineWidth = k ? 0.8 : 1.9
                    c.globalAlpha = k ? 0.47 : 0.9
                    c.beginPath()
                    c.moveTo(2 + k * 2, height * 0.55 + k * 0.8)
                    c.quadraticCurveTo(width * 0.56, 1.1 + k, width - 2 - k * 3, height * 0.48 + k * 0.8)
                    c.stroke()
                }
            }
        }
    }

    component Emblem: Canvas {
        antialiasing: true
        onVisibleChanged: if (visible) requestPaint()
        onWidthChanged: requestPaint()
        onHeightChanged: requestPaint()
        onPaint: {
            const c = getContext("2d")
            c.reset()
            c.scale(width / 54, height / 46)
            c.lineCap = "round"
            c.lineJoin = "round"
            c.lineWidth = 2.1
            c.strokeStyle = book.ink
            c.beginPath()
            c.moveTo(3, 18)
            c.lineTo(3, 37)
            c.quadraticCurveTo(14, 35, 27, 42)
            c.quadraticCurveTo(38, 35, 51, 37)
            c.lineTo(51, 18)
            c.moveTo(7.2, 13.7)
            c.quadraticCurveTo(14, 14, 16.4, 16.4)
            c.moveTo(38, 16.2)
            c.quadraticCurveTo(41, 13.8, 47, 13.7)
            c.lineTo(47, 32.6)
            c.quadraticCurveTo(37, 32.2, 27, 38)
            c.quadraticCurveTo(17, 32.2, 7.2, 32.6)
            c.lineTo(7.2, 13.7)
            c.moveTo(27, 38); c.lineTo(27, 42)
            c.stroke()
            c.strokeStyle = book.pencil
            c.lineWidth = 3
            let peaks = [4, 9.5, 17, 26, 15, 10, 4]
            for (let i = 0; i < peaks.length; i++) {
                let x = 12 + i * 5, h = peaks[i]
                c.beginPath()
                c.moveTo(x + 0.2, 20.2 - h * 0.66)
                c.lineTo(x - 0.1, 20.2 + h * 0.34)
                c.stroke()
            }
        }
    }

    component Studio: Canvas {
        antialiasing: true
        onVisibleChanged: if (visible) requestPaint()
        id: art
        property bool quiet: false
        onWidthChanged: requestPaint()
        onHeightChanged: requestPaint()
        onQuietChanged: requestPaint()
        onPaint: {
            const c = getContext("2d")
            c.reset()
            c.scale(width / 176, height / 140)
            c.lineJoin = "round"
            c.lineCap = "round"
            const black = "#3b382f", tan = "#c4ac89", cream = "#fff8eb", bloom = "#cb5737"
            function line(x, y, u, v, color, w) {
                c.strokeStyle = color
                c.lineWidth = w
                c.beginPath()
                c.moveTo(x,y); c.lineTo(u,v); c.stroke()
            }
            function dot(x, y, rad, color) {
                c.fillStyle = color
                c.beginPath()
                c.arc(x,y,rad,0,2*Math.PI,false)
                c.fill()
            }
            function stem(x, y, ax, ay, bx, by, tx, ty, tone) {
                c.strokeStyle = tone
                c.lineWidth = 1.6
                c.beginPath()
                c.moveTo(x,y)
                c.bezierCurveTo(ax,ay,bx,by,tx,ty)
                c.stroke()
            }
            function leaf(x, y, angle, len, wide, color) {
                c.save()
                c.translate(x,y)
                c.rotate(angle * Math.PI / 180)
                c.strokeStyle = black
                c.fillStyle = color
                c.lineWidth = 1.2
                c.beginPath()
                c.moveTo(0,0)
                c.bezierCurveTo(-wide, -len * 0.4, -wide * 0.5, -len * 0.84, 0, -len)
                c.bezierCurveTo(wide, -len * 0.55, wide * 0.65, -len * 0.32, 0, 0)
                c.fill()
                c.stroke()
                line(0, -1, -0.8, -len * 0.74, color === black ? tan : black, 1)
                c.restore()
            }
            function star(x,y,r) {
                line(x-r, y, x+r, y, bloom, 1.8)
                line(x, y-r*1.35, x, y+r*1.35, bloom, 1.8)
            }
            dot(90,64,49, quiet ? "#f8e7d6" : "#edd8be")
            for (let i = 0; i < 8; i++)
                line(53 + i * 4, 115 + i * 0.8, 105 + i * 3, 115 + i * 0.8, "#d5c2a2", 0.8)
            stem(63,111,36,84,46,67,23,52,black)
            stem(48,93,36,90,29,75,19,78,black)
            leaf(36,68,-38,25,8,cream)
            leaf(44,83,5,23,7.5,black)
            leaf(31,83,-72,19,7,black)
            leaf(55,102,-73,23,8,cream)
            leaf(56,101,-1,19,5.5,tan)
            stem(110,112,141,96,128,66,149,38,black)
            stem(127,92,145,85,141,80,153,76,black)
            leaf(142,51,29,26,7,black)
            leaf(136,65,-19,25,8,cream)
            leaf(134,74,48,25,7,tan)
            leaf(131,84,-16,17,6,black)
            leaf(141,84,58,22,7,cream)
            leaf(119,103,61,27,8,black)
            star(45,37,4.5)
            star(123,23,3.8)
            dot(54,28,1.6,bloom)
            dot(151,65,1.7,bloom)
            if (!quiet) {
                c.lineWidth = 3
                c.strokeStyle = black
                c.beginPath()
                c.moveTo(61,55); c.lineTo(61,66)
                c.bezierCurveTo(61,99,115,99,115,66)
                c.lineTo(115,55)
                c.stroke()
                line(88,91,88,108,black,5)
                line(89,94,89,107,cream,1.25)
                dot(61,58,3.8,black); dot(115,58,3.8,black)
                line(61,58,115,58,black,2.7)
                c.strokeStyle = black
                c.fillStyle = cream
                c.lineWidth = 2.3
                c.beginPath()
                c.moveTo(68,40)
                c.bezierCurveTo(68,14,108,14,108,40)
                c.lineTo(108,61)
                c.bezierCurveTo(108,89,68,89,68,61)
                c.closePath()
                c.fill()
                c.stroke()
                for (let j=0; j<5; j++) {
                    let cut = j === 0 ? 3 : 0
                    line(69 + cut,35+j*6,81,35+j*6,black,2.4)
                    line(95,35+j*6,107 - cut,35+j*6,black,2.4)
                }
                line(88,30,88,59,black,2)
                dot(88,69,3.4,bloom)
            } else {
                stem(86,107,91,85,57,55,95,23,black)
                stem(84,89,115,71,96,58,121,49,black)
                leaf(86,34,38,29,10,cream)
                leaf(78,58,-27,35,12,black)
                leaf(80,69,21,28,9,tan)
                leaf(112,56,43,23,8,black)
                leaf(99,76,69,27,10,cream)
                leaf(85,95,-43,26,9,bloom)
            }
            c.fillStyle = cream
            c.strokeStyle = black
            c.lineWidth = 1.9
            c.beginPath()
            c.moveTo(88,112)
            c.quadraticCurveTo(66,101,44,106)
            c.lineTo(35,119)
            c.quadraticCurveTo(58,115,88,126)
            c.quadraticCurveTo(117,115,141,119)
            c.lineTo(132,106)
            c.quadraticCurveTo(110,101,88,112)
            c.closePath()
            c.fill()
            c.stroke()
            line(88,112,88,126,black,1.8)
            stem(36,123,50,120,71,124,88,130,black)
            stem(88,130,104,124,124,120,140,123,black)
            stem(51,110,58,108,71,110,80,114,tan)
            stem(126,110,111,107,102,113,95,114,tan)
            line(107,113,110,127,bloom,3.7)
        }
    }

    Item {
        id: top
        x: book.margin
        width: book.width - x * 2
        height: book.headHeight
        Emblem {
            id: badge
            width: book.small ? 43 : 48
            height: width * 46 / 54
            anchors.verticalCenter: parent.verticalCenter
        }
        Letter {
            id: brand
            x: badge.width + 11
            height: parent.height
            text: "막간"
            literary: true
            font.pixelSize: book.small ? 30 : 33
            font.letterSpacing: -2
            font.weight: Font.Black
        }
        Rectangle {
            id: breakLine
            x: brand.x + brand.width + (book.small ? 23 : 28)
            width: 1
            height: 25
            color: "#bcb2a2"
            anchors.verticalCenter: parent.verticalCenter
        }
        Letter {
            id: month
            x: breakLine.x + (book.small ? 23 : 28)
            height: parent.height
            text: "2027년 1월"
            font.pixelSize: book.small ? 21 : 23
            font.weight: Font.DemiBold
            font.letterSpacing: -0.8
        }
        ButtonText {
            id: todayButton
            x: month.x + month.width + 17
            height: 36
            anchors.verticalCenter: parent.verticalCenter
            symbol: "calendar"
            size: 13
            space: 12
            text: "오늘  5일 화요일"
            onClicked: book.jump(5)
        }
        ButtonText {
            id: undoButton
            visible: book.lastChange !== null && !book.editing
            x: phoneButton.x - width - 15
            height: 38
            anchors.verticalCenter: parent.verticalCenter
            text: book.lastChange ? book.lastChange.label + " 되돌리기" : ""
            size: 13
            symbol: "back"
            flat: true
            space: 10
            writing: book.gray
            onClicked: book.undo()
        }
        ButtonText {
            id: phoneButton
            x: parent.width - width
            height: 40
            anchors.verticalCenter: parent.verticalCenter
            text: book.hasCall ? "11일 통화 일정 보기" : "11일 통화 시간 고르기"
            symbol: "phone"
            space: 15
            onClicked: book.jump(11)
        }
        Rule { y: parent.height - 1; color: "#b4a998" }
    }

    Item {
        id: calendar
        x: book.margin
        y: book.headHeight
        width: book.width - 2 * x
        height: book.stripHeight
        readonly property real unit: width / 14
        Rectangle {
            x: Math.floor(parent.width / 2)
            width: 1
            y: 13
            height: parent.height - 26
            color: book.rule
        }
        Repeater {
            id: dayButtons
            model: 14
            delegate: Press {
                id: dayButton
                required property int index
                readonly property int d: 4 + index
                readonly property bool current: book.day === d
                readonly property bool redLetter: index % 7 === 6
                x: Math.round(index * calendar.unit) + 2
                y: 4
                width: Math.round((index + 1) * calendar.unit) - x - 2
                height: calendar.height - y * 2
                focusPolicy: current ? Qt.StrongFocus : Qt.ClickFocus
                text: "1월 " + d + "일 " + book.dow(d) + "요일" + (d === 5 ? " 오늘" : "")
                      + (book.dates.includes(d) ? " 녹음" : "") + (d === 11 && book.hasCall ? " 통화" : "")
                onClicked: book.jump(d)
                Keys.onLeftPressed: book.calendarFocus(Math.max(4,d-1))
                Keys.onRightPressed: book.calendarFocus(Math.min(17,d+1))
                Keys.onUpPressed: if (d > 10) book.calendarFocus(d-7)
                Keys.onDownPressed: if (d < 11) book.calendarFocus(d+7)
                Letter {
                    anchors.horizontalCenter: parent.horizontalCenter
                    y: book.small ? 0 : 2
                    text: dayButton.d === 5 ? "오늘" : book.dow(dayButton.d)
                    color: dayButton.d === 5 || dayButton.redLetter ? book.red : book.gray
                    font.weight: dayButton.d === 5 ? Font.Bold : Font.Medium
                    font.pixelSize: 13
                }
                Letter {
                    id: dayNumber
                    anchors.horizontalCenter: parent.horizontalCenter
                    y: book.small ? 20 : 24
                    height: book.small ? 37 : 40
                    text: dayButton.d
                    literary: true
                    color: dayButton.redLetter ? book.red : book.ink
                    font.pixelSize: book.small ? 22 : 24
                    font.weight: dayButton.current ? Font.Black : Font.DemiBold
                }
                Scribble {
                    visible: dayButton.current
                    anchors.centerIn: dayNumber
                    anchors.verticalCenterOffset: 2
                    circle: true
                    width: book.small ? 46 : 50
                    height: book.small ? 40 : 44
                }
                Row {
                    anchors.horizontalCenter: parent.horizontalCenter
                    y: parent.height - (book.small ? 11 : 13)
                    spacing: 4
                    Rectangle {
                        visible: book.dates.includes(dayButton.d)
                        width: 5; height: 5; radius: 3
                        color: dayButton.d === 4 ? "#a49a8a" : book.ink
                    }
                    Rectangle {
                        visible: dayButton.d === 11 && book.hasCall
                        width: 5; height: 5; radius: 3
                        color: book.pencil
                    }
                }
            }
        }
        Rule { y: parent.height - 1; color: "#b4a998" }
    }

    Rectangle {
        x: book.fold
        y: book.bodyTop + 8
        width: 1
        height: book.bodyHeight - 8
        color: "#cec4b4"
    }

    Item {
        id: ledger
        x: book.margin
        y: book.bodyTop
        width: book.fold - x - book.gutter
        height: book.bodyHeight
        readonly property int timeX: Math.round(width * 0.21)
        readonly property int placeX: Math.round(width * 0.54)
        readonly property int rowStart: book.titleHeight + (book.small ? 30 : 34)
        readonly property real rowHeight: (height - rowStart) / 6
        Letter {
            y: 2
            text: book.story
            literary: true
            font.pixelSize: book.small ? 24 : 27
            font.weight: Font.Bold
            font.letterSpacing: -1.2
        }
        Letter {
            y: book.small ? 43 : 49
            text: "1월 4일 – 15일   ·   매주 월·수·금"
            color: book.gray
            font.pixelSize: book.small ? 13 : 14
        }
        ButtonText {
            id: changeButton
            visible: !book.editing
            x: parent.width - width
            y: book.small ? 12 : 15
            height: book.small ? 42 : 44
            text: book.draftDay ? "변경 이어서" : "녹음 시간 변경"
            symbol: "write"
            dark: true
            onClicked: book.startEdit(false)
        }
        Letter {
            visible: book.draftDay > 0 && !book.editing
            x: changeButton.x - width - 12
            y: changeButton.y
            height: changeButton.height
            text: "미적용"
            font.pixelSize: 13
            color: book.red
            font.weight: Font.DemiBold
        }
        Letter {
            visible: book.editing
            x: parent.width - width - 5
            y: 15
            height: 40
            text: "변경 미리보기"
            color: book.red
            font.weight: Font.DemiBold
            Scribble {
                anchors.horizontalCenter: parent.horizontalCenter
                y: parent.height - 9
                width: parent.width + 8; height: 8
            }
        }
        Item {
            y: book.titleHeight
            height: ledger.rowStart - y
            width: parent.width
            Letter { x: 13; height: parent.height; color: book.gray; text: "날짜"; font.pixelSize: 13 }
            Letter { x: ledger.timeX; height: parent.height; color: book.gray; text: "녹음 시간"; font.pixelSize: 13 }
            Letter { x: ledger.placeX; height: parent.height; color: book.gray; text: "장소"; font.pixelSize: 13 }
            Rule { y: parent.height - 1; color: book.ink }
        }
        Repeater {
            id: recordRows
            model: book.dates
            delegate: Press {
                id: recordRow
                required property int index
                required property int modelData
                readonly property int date: modelData
                readonly property bool selectedDay: book.day === date && !book.editing
                readonly property bool changes: book.editing && book.changedDays.includes(date)
                readonly property int original: book.at(date)
                readonly property bool exception: date === 8
                y: ledger.rowStart + Math.round(index * ledger.rowHeight)
                width: ledger.width
                height: Math.round((index + 1) * ledger.rowHeight) - Math.round(index * ledger.rowHeight)
                text: "1월 " + date + "일 " + book.dow(date) + "요일, " + book.place(date)
                      + " " + book.span(original,60) + (changes ? "에서 " + book.span(book.draftAt,60) + "로 변경 예정" : "")
                onClicked: book.jump(date)
                background: Rectangle {
                    color: recordRow.down ? "#e9ddcb" : recordRow.hovered ? "#efe7d9" :
                           recordRow.selectedDay ? "#f7eadb" : recordRow.changes ? "#f8ede1" : "transparent"
                    border.width: recordRow.visualFocus ? 2 : 0
                    border.color: book.focusInk
                }
                Rectangle {
                    visible: recordRow.selectedDay || recordRow.changes
                    width: 3; height: parent.height - 16
                    y: 8; radius: 1.5
                    color: book.pencil
                }
                Letter {
                    x: 12
                    width: 35
                    height: parent.height
                    horizontalAlignment: Text.AlignRight
                    text: recordRow.date + "일"
                    font.pixelSize: book.small ? 16 : 17
                    font.weight: Font.DemiBold
                }
                Letter {
                    x: 55
                    height: parent.height
                    text: book.dow(recordRow.date)
                    color: book.gray
                    font.pixelSize: 14
                }
                Item {
                    x: ledger.timeX
                    width: ledger.placeX - x
                    height: recordRow.changes ? 48 : 31
                    anchors.verticalCenter: parent.verticalCenter
                    Letter {
                        visible: recordRow.changes
                        height: 20
                        text: "현재  " + book.span(recordRow.original,60)
                        font.pixelSize: book.small ? 12 : 13
                        color: book.gray
                    }
                    Letter {
                        y: recordRow.changes ? 19 : 0
                        height: 30
                        text: book.span(recordRow.changes ? book.draftAt : recordRow.original,60)
                        font.pixelSize: book.small ? 17 : 19
                        font.weight: Font.Bold
                        font.letterSpacing: 0
                    }
                }
                Letter {
                    x: ledger.placeX
                    height: parent.height
                    text: book.place(recordRow.date)
                    font.pixelSize: book.small ? 14 : 15
                    color: book.ink
                }
                Letter {
                    x: parent.width - width - 34
                    height: parent.height
                    text: book.editing ? (recordRow.changes ? "변경" : "유지") :
                          recordRow.date === 4 ? "완료" : recordRow.exception ? "합독" : ""
                    color: recordRow.changes ? book.red : book.gray
                    font.pixelSize: 13
                    font.weight: recordRow.changes ? Font.Bold : Font.Medium
                }
                Glyph {
                    shape: "chevron"
                    inkColor: recordRow.selectedDay ? book.red : book.gray
                    width: 16
                    x: parent.width - 23
                    anchors.verticalCenter: parent.verticalCenter
                }
                Rule { y: parent.height - 1 }
            }
        }
    }

    component Recording: Rectangle {
        color: "#f0e6d3"
        radius: 3
        Rectangle { width: 3; height: parent.height; color: "#504b3e"; radius: 1.5 }
        Item {
            id: note
            x: book.small ? 15 : 19
            height: parent.height < 108 ? 78 : 91
            width: parent.width - x
            anchors.verticalCenter: parent.verticalCenter
            Letter {
                y: 0
                height: parent.height * 0.35
                text: book.span(book.readingAt,60)
                font.weight: Font.Bold
                font.pixelSize: note.height > 78 ? 21 : 18
                font.letterSpacing: 0.1
            }
            Letter {
                y: parent.height * 0.35
                height: parent.height * 0.34
                text: book.story
                font.pixelSize: note.height > 78 ? 18 : 16
                font.weight: Font.DemiBold
            }
            Row {
                y: parent.height * 0.7
                height: parent.height * 0.3
                spacing: 5
                Glyph { width: 15; anchors.verticalCenter: parent.verticalCenter; shape: "here"; inkColor: "#5e5649" }
                Letter {
                    height: parent.height
                    text: book.place(book.day) + (book.day === 8 ? "  ·  합독" : book.day === 4 ? "  ·  완료" : "")
                    font.pixelSize: book.small ? 13 : 14
                    color: "#5e5649"
                }
            }
        }
        Studio {
            height: Math.min(parent.height - 5, book.small ? 116 : 138)
            width: height * 176 / 140
            x: parent.width - width - (book.small ? 9 : 15)
            anchors.verticalCenter: parent.verticalCenter
        }
    }

    component Appointment: Rectangle {
        color: "#f6dfd1"
        radius: 3
        Rectangle { width: 3; height: parent.height; color: book.pencil; radius: 1.5 }
        Letter {
            id: appointmentTime
            x: book.small ? 15 : 19
            height: parent.height
            text: book.hasCall ? book.span(book.callAt,30) : ""
            font.weight: Font.Bold
            font.pixelSize: book.small ? 16 : 17
        }
        Letter {
            x: appointmentTime.x + appointmentTime.width + (book.small ? 17 : 22)
            height: parent.height
            text: book.phoneName
            font.weight: Font.DemiBold
            font.pixelSize: book.small ? 15 : 16
        }
        Glyph {
            width: 19
            x: parent.width - width - 18
            anchors.verticalCenter: parent.verticalCenter
            shape: "phone"
            inkColor: book.red
        }
    }

    Item {
        id: detail
        x: book.fold + book.gutter
        y: book.bodyTop
        width: book.width - book.margin - x
        height: book.bodyHeight
        visible: !book.editing
        readonly property bool offered: book.day === 11
        readonly property bool called: offered && book.hasCall
        readonly property bool firstCall: called && book.callAt < book.readingAt
        readonly property bool compactList: offered && (book.readingAt < 810 || book.readingAt > 930)
        readonly property int start: offered ? (book.readingAt < 840 ? 810 : 840) :
                                     book.day === 8 ? 540 :
                                     book.readingAt === 840 || book.readingAt === 900 ? 810 :
                                     Math.max(0, Math.min(1260, book.readingAt - 60))
        readonly property int steps: offered ? 5 : 6
        readonly property int callsHeight: offered ? (book.small ? 130 : 146) : 0
        readonly property int scaleWidth: book.small ? 61 : 69

        Letter {
            id: selectedCaption
            y: 2
            literary: true
            text: "1월 " + book.day + "일 " + book.dow(book.day) + "요일"
            font.pixelSize: book.small ? 24 : 27
            font.weight: Font.Bold
            font.letterSpacing: -1.2
        }
        Letter {
            y: book.small ? 43 : 49
            color: book.gray
            font.pixelSize: book.small ? 13 : 14
            text: (book.day === 4 ? "어제   ·   " : book.day === 5 ? "오늘   ·   " : book.day === 6 ? "내일   ·   " : "")
                + (detail.called ? "일정 2개   ·   1시간 30분" : book.hasReading ? "일정 1개   ·   1시간" : "일정 없음")
        }
        ButtonText {
            visible: book.remaining.includes(book.day) && !book.draftDay
            x: parent.width - width
            y: book.small ? 14 : 17
            height: 38
            size: 13
            space: 11
            text: "이날만 변경"
            symbol: "write"
            onClicked: book.startEdit(true)
        }
        Rule { y: book.titleHeight - 1 }

        Item {
            id: timeline
            visible: book.hasReading && !detail.compactList
            y: book.titleHeight + detail.callsHeight + (book.small ? 21 : 26)
            width: parent.width
            height: parent.height - y - (book.small ? 23 : 27)
            readonly property real halfHour: height / detail.steps
            function timeY(t) { return Math.round((t - detail.start) / 30 * halfHour) }
            Repeater {
                model: detail.steps + 1
                delegate: Item {
                    id: mark
                    required property int index
                    readonly property int minute: detail.start + 30 * index
                    readonly property bool onHour: minute % 60 === 0
                    readonly property bool eventMark: minute === book.readingAt || (detail.called && minute === book.callAt)
                    y: Math.round(index * timeline.halfHour)
                    width: timeline.width
                    Letter {
                        y: -13; height: 26
                        text: book.clock(mark.minute)
                        color: mark.eventMark || mark.onHour ? book.ink : book.gray
                        font.pixelSize: book.small ? 13 : 14
                        font.weight: mark.eventMark ? Font.Bold : Font.Medium
                        font.letterSpacing: 0.1
                    }
                    Item {
                        x: detail.scaleWidth
                        width: parent.width - x
                        height: 1
                        Rule { visible: mark.onHour; color: "#cfc4b3" }
                        Row {
                            visible: !mark.onHour
                            spacing: 5
                            Repeater {
                                model: Math.floor((timeline.width - detail.scaleWidth) / 10)
                                Rectangle { width: 5; height: 1; color: book.rule }
                            }
                        }
                    }
                }
            }
            Recording {
                x: detail.scaleWidth
                y: timeline.timeY(book.readingAt)
                width: timeline.width - x
                height: timeline.timeY(book.readingAt + 60) - y
            }
            Appointment {
                visible: detail.called
                x: detail.scaleWidth
                y: timeline.timeY(book.callAt)
                width: timeline.width - x
                height: timeline.timeY(book.callAt + 30) - y
            }
        }

        Item {
            visible: detail.compactList
            y: book.titleHeight + detail.callsHeight + 20
            width: parent.width
            height: parent.height - y
            Recording {
                y: detail.firstCall ? 79 : 0
                width: parent.width
                height: 114
            }
            Appointment {
                visible: detail.called
                y: detail.firstCall ? 0 : 130
                width: parent.width
                height: 63
            }
        }

        Item {
            visible: !book.hasReading
            y: book.titleHeight
            width: parent.width
            height: parent.height - y
            Column {
                anchors.centerIn: parent
                spacing: 15
                Studio { width: 159; height: 126; quiet: true; anchors.horizontalCenter: parent.horizontalCenter }
                Letter {
                    anchors.horizontalCenter: parent.horizontalCenter
                    literary: true
                    text: "비어 있는 하루"
                    font.pixelSize: 22
                    font.weight: Font.Bold
                }
            }
        }

        Item {
            id: calls
            visible: detail.offered
            width: parent.width
            height: detail.callsHeight
            y: book.titleHeight
            Item {
                visible: !book.hasCall
                anchors.fill: parent
                Glyph {
                    x: 1; y: book.small ? 17 : 19
                    width: 20; shape: "phone"; inkColor: book.red
                }
                Letter {
                    x: 29
                    height: book.small ? 53 : 57
                    text: book.phoneName
                    font.pixelSize: book.small ? 17 : 18
                    font.weight: Font.Bold
                }
                Letter {
                    x: parent.width - width
                    height: book.small ? 53 : 57
                    text: "편집자 제안   ·   30분"
                    font.pixelSize: book.small ? 13 : 14
                    color: book.gray
                }
                Repeater {
                    model: [870, 930]
                    delegate: Press {
                        id: proposal
                        required property int index
                        required property int modelData
                        readonly property bool blocked: book.overlaps(book.at(11), modelData)
                        width: Math.floor((calls.width - 10) / 2)
                        height: calls.height - y
                        x: index === 0 ? 0 : calls.width - width
                        y: book.small ? 54 : 58
                        enabled: !blocked && !book.hasCall
                        text: book.span(modelData,30) + (blocked ? " 녹음과 겹침" : " 통화 1회 추가")
                        onClicked: book.scheduleCall(modelData)
                        background: Rectangle {
                            radius: 5
                            color: proposal.blocked ? "#eee9df" :
                                   proposal.down ? "#edd8c8" : proposal.hovered ? "#f6e6d9" : "#fffbf4"
                            border.width: proposal.visualFocus ? 3 : proposal.blocked ? 0 : 1
                            border.color: proposal.visualFocus || proposal.hovered ? book.red : book.ink
                        }
                        Column {
                            anchors.centerIn: parent
                            spacing: 2
                            Letter {
                                anchors.horizontalCenter: parent.horizontalCenter
                                font.pixelSize: book.small ? 17 : 18
                                font.weight: Font.Bold
                                text: book.span(proposal.modelData,30)
                                color: proposal.blocked ? "#635e55" : book.ink
                            }
                            Row {
                                anchors.horizontalCenter: parent.horizontalCenter
                                spacing: 4
                                Glyph {
                                    visible: !proposal.blocked
                                    shape: "plus"
                                    width: 15
                                    inkColor: book.red
                                    anchors.verticalCenter: parent.verticalCenter
                                }
                                Letter {
                                    text: proposal.blocked ? "녹음과 겹침" : "일정에 1회 추가"
                                    font.pixelSize: book.small ? 13 : 14
                                    font.weight: proposal.blocked ? Font.Medium : Font.Bold
                                    color: proposal.blocked ? "#635e55" : book.red
                                }
                            }
                        }
                    }
                }
            }
            Item {
                visible: book.hasCall
                anchors.fill: parent
                Letter {
                    y: 8; height: 37
                    text: "이날의 순서"
                    font.pixelSize: 15
                    font.weight: Font.DemiBold
                }
                ButtonText {
                    x: parent.width - width
                    y: 8
                    height: 36
                    text: "통화 일정 삭제"
                    flat: true
                    writing: book.gray
                    size: 13
                    space: 8
                    onClicked: book.dropCall()
                }
                Repeater {
                    model: 2
                    delegate: Item {
                        id: order
                        required property int index
                        readonly property bool callFirst: (index === 0) === detail.firstCall
                        x: index ? Math.ceil(calls.width / 2 + 25) : 0
                        y: book.small ? 52 : 59
                        width: Math.floor(calls.width / 2 - 25)
                        height: calls.height - y
                        Letter {
                            text: book.clock(order.callFirst ? book.callAt : book.readingAt)
                            font.pixelSize: book.small ? 22 : 24
                            font.weight: Font.Bold
                        }
                        Letter {
                            y: book.small ? 36 : 40
                            text: order.callFirst ? book.phoneName : book.story
                            font.pixelSize: book.small ? 16 : 17
                            font.weight: Font.Medium
                        }
                    }
                }
                Glyph {
                    shape: "arrow"
                    inkColor: book.red
                    width: 24
                    x: Math.round((parent.width - width) / 2) - 8
                    y: book.small ? 74 : 83
                }
            }
        }
    }

    component ScopeChoice: Press {
        id: choice
        property bool picked
        background: Rectangle {
            color: choice.down ? "#e9daca" : choice.picked ? "#f8e9dc" : choice.hovered ? book.hover : "transparent"
            radius: 5
            border.width: choice.visualFocus ? 2 : 1
            border.color: choice.picked || choice.visualFocus ? book.red : "#baaf9f"
        }
        contentItem: Item {
            Row {
                anchors.centerIn: parent
                spacing: 9
                Rectangle {
                    width: 15; height: width; radius: 8
                    anchors.verticalCenter: parent.verticalCenter
                    border.width: 1
                    border.color: choice.picked ? book.red : book.gray
                    color: "transparent"
                    Rectangle {
                        visible: choice.picked
                        anchors.centerIn: parent
                        width: 9; height: 9; radius: 5
                        color: book.red
                    }
                }
                Letter {
                    text: choice.text
                    font.pixelSize: book.small ? 14 : 15
                    font.weight: choice.picked ? Font.Bold : Font.Medium
                }
            }
        }
    }

    component Shift: ButtonText {
        property int delta
        enabled: book.draftAt + delta >= 0 && book.draftAt + delta <= 1380
        space: 0
        size: book.small ? 14 : 15
        text: (delta > 0 ? "+ " : "− ") + (Math.abs(delta) === 60 ? "1시간" : "30분")
        width: Math.floor((editor.width - 24) / 4)
        height: book.small ? 42 : 44
        onClicked: book.step(delta)
    }

    Item {
        id: editor
        visible: book.editing
        x: detail.x
        y: book.bodyTop
        width: detail.width
        height: book.bodyHeight
        readonly property int choiceTop: book.small ? 58 : 65
        readonly property int transferTop: book.small ? 133 : 148
        readonly property int adjustmentTop: book.small ? 220 : 244
        readonly property int previewTop: adjustmentTop + (book.small ? 66 : 72)
        readonly property var unaltered: book.dates.filter(d => !book.changedDays.includes(d))

        Letter {
            y: 2
            text: "집 녹음 시간 변경"
            literary: true
            font.pixelSize: book.small ? 24 : 27
            font.weight: Font.Bold
            font.letterSpacing: -1.2
        }
        ScopeChoice {
            id: allHome
            x: 0
            y: editor.choiceTop
            width: Math.floor((parent.width - 10) * 0.58)
            height: book.small ? 46 : 48
            picked: book.whole
            text: "남은 집 녹음 모두"
            onClicked: book.whole = true
        }
        ScopeChoice {
            x: allHome.width + 10
            y: editor.choiceTop
            width: parent.width - x
            height: allHome.height
            picked: !book.whole
            text: "1월 " + book.draftDay + "일만"
            onClicked: book.whole = false
        }
        Letter {
            y: editor.transferTop
            text: book.whole ? "모두 같은 시각으로" : "녹음 시각"
            color: book.gray
            font.pixelSize: book.small ? 14 : 15
            font.weight: Font.Medium
        }
        Letter {
            x: parent.width - width
            y: editor.transferTop
            text: "1시간"
            color: book.gray
            font.pixelSize: book.small ? 14 : 15
        }
        Letter {
            y: editor.transferTop + 21
            height: book.small ? 60 : 68
            text: book.span(book.draftAt,60)
            font.pixelSize: book.small ? 35 : 39
            font.letterSpacing: 0.2
            font.weight: Font.Bold
            anchors.horizontalCenter: parent.horizontalCenter
        }
        Row {
            spacing: 8
            y: editor.adjustmentTop
            Shift { delta: -60 }
            Shift { delta: -30 }
            Shift { delta: 30 }
            Shift { id: plusHour; delta: 60 }
        }
        Rule { y: editor.previewTop; color: "#b8ae9d" }
        Letter {
            y: editor.previewTop + 14
            text: "변경"
            color: book.changedDays.length ? book.red : book.gray
            font.weight: Font.Bold
            font.pixelSize: book.small ? 15 : 16
        }
        Letter {
            x: 54
            y: editor.previewTop + 14
            text: book.changedDays.length ? book.names(book.changedDays) : "바뀌는 시간 없음"
            font.weight: book.changedDays.length ? Font.Bold : Font.Medium
            font.pixelSize: book.small ? 15 : 16
        }
        Letter {
            y: editor.previewTop + (book.small ? 48 : 53)
            text: "유지"
            color: book.gray
            font.weight: Font.DemiBold
            font.pixelSize: book.small ? 14 : 15
        }
        Letter {
            x: 54
            y: editor.previewTop + (book.small ? 48 : 53)
            text: book.names(editor.unaltered)
            font.pixelSize: book.small ? 14 : 15
        }
        Letter {
            y: editor.previewTop + (book.small ? 85 : 94)
            width: parent.width
            text: book.clash ? "11일 통화 " + book.span(book.callAt,30) + "과 겹칩니다." :
                  "4일은 녹음 완료, 8일은 소리숲 스튜디오에서 합독"
            color: book.clash ? book.red : book.gray
            font.weight: book.clash ? Font.Bold : Font.Normal
            font.pixelSize: book.small ? 13 : 14
        }
        ButtonText {
            id: cancelButton
            x: 0
            y: parent.height - height
            width: Math.round(parent.width * 0.29)
            height: book.small ? 47 : 51
            text: "취소"
            size: 15
            onClicked: book.closeDraft()
        }
        ButtonText {
            x: cancelButton.width + 10
            y: cancelButton.y
            width: parent.width - x
            height: cancelButton.height
            dark: true
            enabled: book.canApply
            text: book.clash ? "통화 시간과 겹침" : book.changedDays.length ?
                  "녹음 " + book.changedDays.length + "회 변경" : "시간 변경"
            size: 15
            onClicked: book.applyReading()
        }
    }
}
