pragma ComponentBehavior: Bound

import QtQuick
import QtQuick.Controls

Window {
    id: win
    width: 1120
    height: 760
    minimumWidth: 960
    minimumHeight: 680
    visible: true
    title: "막간"
    color: "#F7F2E6"

    readonly property color ink: "#27251F"
    readonly property color quiet: "#6F6656"
    readonly property color rule: "#D9D0BD"
    readonly property color accent: "#B34229"
    readonly property color page: "#FFFBF1"
    readonly property color tint: "#F2E5D1"
    readonly property bool small: width < 1040 || height < 755
    readonly property int margin: small ? 25 : 34
    readonly property int top: small ? 62 : 71
    readonly property int stripHeight: small ? 78 : 86
    readonly property int spreadTop: top + stripHeight + (small ? 17 : 22)
    readonly property int leafWidth: Math.round((width - 2 * margin) * 0.425)

    readonly property var recordingDays: [4, 6, 8, 11, 13, 15]
    readonly property var offers: [870, 930]
    property var recordingTimes: [840, 840, 600, 840, 840, 840]
    property int chosenDay: 6
    property int callAt: -1
    property int selectedOffer: -1
    property var history: []
    property string result: ""
    property var updated: []

    property int editDay: 0
    property int editStart: 0
    property bool future: false
    property bool editing: false

    readonly property var entries: allEntries()
    readonly property var dayEntries: entries.filter(e => e.day === chosenDay)
    readonly property var homeDays: recordingDays.filter(d => d >= editDay && editable(d))
    readonly property var changeDays: editDay === 0 ? [] : (future ? homeDays : [editDay])
    readonly property var different: changeDays.filter(d => startOf(d) !== editStart)
    readonly property bool conflict: different.includes(11) && overlapsCall(editStart, callAt)
    readonly property int followingDay: recordingDays.find(d => d > chosenDay) || 0

    function dayName(day) { return "월화수목금토일"[(day - 4) % 7] }
    function dated(day) { return "1월 " + day + "일 " + dayName(day) + "요일" }
    function clock(m) {
        const h = Math.floor(m / 60)
        return (h < 10 ? "0" : "") + h + (m % 60 === 0 ? ":00" : ":30")
    }
    function period(start, length) { return clock(start) + " – " + clock(start + length) }
    function editable(day) { return day > 5 && day !== 8 && recordingDays.includes(day) }
    function startOf(day) { return recordingTimes[recordingDays.indexOf(day)] }
    function overlapsCall(start, call) { return call >= 0 && start < call + 30 && call < start + 60 }
    function available(t) { return offers.includes(t) && !overlapsCall(startOf(11), t) }
    function allEntries() {
        const list = []
        for (let i = 0; i < recordingDays.length; i++) {
            const d = recordingDays[i]
            list.push({day: d, start: recordingTimes[i], length: 60, call: false,
                       name: "유리 정원 낭독", place: d === 8 ? "소리숲 스튜디오" : "집 녹음실",
                       mark: d === 8 ? "mic" : "house"})
        }
        if (callAt >= 0)
            list.push({day: 11, start: callAt, length: 30, call: true,
                       name: "표지 문구 통화", place: "편집자", mark: "phone"})
        return list.sort((a, b) => a.day - b.day || a.start - b.start)
    }
    function openDay(d) {
        if (d < 4 || d > 17) return
        editing = false
        chosenDay = d
    }
    function beginEdit() {
        if (!editDay) {
            if (!editable(chosenDay)) return
            editDay = chosenDay
            editStart = startOf(editDay)
            future = false
        }
        chosenDay = editDay
        editing = true
    }
    function discardEdit() {
        editing = false
        editDay = 0
        future = false
    }
    function remember() {
        history = history.concat([{day: chosenDay, times: recordingTimes.slice(), call: callAt}])
    }
    function undo() {
        if (!history.length || editDay) return
        const last = history[history.length - 1]
        history = history.slice(0, -1)
        recordingTimes = last.times
        callAt = last.call
        selectedOffer = -1
        chosenDay = last.day
        result = "변경을 되돌렸어요"
        updated = []
    }
    function confirmEdit() {
        if (!editing || !different.length || conflict) return
        const days = different.slice()
        const next = recordingTimes.slice()
        for (const d of days) next[recordingDays.indexOf(d)] = editStart
        remember()
        recordingTimes = next
        if (!available(selectedOffer)) selectedOffer = -1
        updated = days
        result = "낭독 " + days.length + "건 변경"
        discardEdit()
    }
    function addCall() {
        if (callAt >= 0 || chosenDay !== 11 || !available(selectedOffer)) return
        remember()
        callAt = selectedOffer
        selectedOffer = -1
        result = "통화 1건 추가"
        updated = []
    }
    function removeCall() {
        if (callAt < 0) return
        remember()
        callAt = -1
        selectedOffer = -1
        result = "통화 삭제"
        updated = []
    }

    Shortcut { sequence: "Ctrl+Z"; enabled: !win.editDay && win.history.length > 0; onActivated: win.undo() }
    Shortcut { sequence: "Esc"; enabled: win.editing; onActivated: win.discardEdit() }

    component Ink: Text {
        color: win.ink
        font.family: "Noto Sans CJK KR"
        font.pixelSize: 15
        font.letterSpacing: -0.25
        verticalAlignment: Text.AlignVCenter
        textFormat: Text.PlainText
        renderType: Text.NativeRendering
    }
    component Print: Ink {
        font.family: "Noto Serif CJK KR"
        font.weight: Font.Bold
        font.pixelSize: 22
        font.letterSpacing: -0.65
    }
    component Rule: Rectangle {
        height: 1
        color: win.rule
    }
    component Glyph: Canvas {
        id: glyph
        property string shape: ""
        property color tone: win.ink
        width: 18
        height: width
        antialiasing: true
        onShapeChanged: requestPaint()
        onToneChanged: requestPaint()
        onPaint: {
            const c = getContext("2d")
            c.reset()
            c.scale(width / 24, height / 24)
            c.lineCap = "round"
            c.lineJoin = "round"
            c.lineWidth = 1.8
            c.strokeStyle = tone
            c.beginPath()
            switch (shape) {
            case "house":
                c.moveTo(2,11); c.lineTo(12,3); c.lineTo(22,11)
                c.moveTo(5,9); c.lineTo(5,21); c.lineTo(10,21); c.lineTo(10,14)
                c.lineTo(14,14); c.lineTo(14,21); c.lineTo(19,21); c.lineTo(19,9)
                break
            case "mic":
                c.moveTo(8.5,6); c.bezierCurveTo(8.5,1,15.5,1,15.5,6)
                c.lineTo(15.5,11); c.bezierCurveTo(15.5,16,8.5,16,8.5,11); c.closePath()
                c.moveTo(5,10); c.bezierCurveTo(5,20,19,20,19,10)
                c.moveTo(12,18); c.lineTo(12,22); c.moveTo(8,22); c.lineTo(16,22)
                break
            case "phone":
                c.moveTo(6,3); c.lineTo(9,7.5); c.lineTo(7,10)
                c.quadraticCurveTo(9,15,14,17); c.lineTo(16.5,14.5); c.lineTo(21.5,18)
                c.quadraticCurveTo(21,23,15,21); c.quadraticCurveTo(5,17,2.8,8)
                c.quadraticCurveTo(2,4,6,3)
                break
            case "pen":
                c.moveTo(3,21); c.lineTo(4.5,15.5); c.lineTo(17.5,2.5)
                c.lineTo(21.5,6.5); c.lineTo(8.5,19.5); c.closePath()
                c.moveTo(14.5,5.5); c.lineTo(18.5,9.5); c.moveTo(5,15.5); c.lineTo(8.5,19)
                break
            case "calendar":
                c.rect(3,5,18,16)
                c.moveTo(3,10); c.lineTo(21,10)
                c.moveTo(8,3); c.lineTo(8,7); c.moveTo(16,3); c.lineTo(16,7)
                c.moveTo(8,15); c.lineTo(11,15); c.lineTo(11,17); c.lineTo(8,17); c.closePath()
                break
            case "check":
                c.lineWidth = 2.4
                c.moveTo(4,12); c.lineTo(9,17); c.lineTo(20,6)
                break
            case "undo":
                c.moveTo(8,4); c.lineTo(3,9); c.lineTo(8,14)
                c.moveTo(3,9); c.lineTo(15,9); c.bezierCurveTo(23,9,23,20,15,20); c.lineTo(10,20)
                break
            case "next":
                c.moveTo(9,5); c.lineTo(16,12); c.lineTo(9,19)
                break
            case "prev":
                c.moveTo(15,5); c.lineTo(8,12); c.lineTo(15,19)
                break
            case "arrow":
                c.moveTo(3,12); c.lineTo(21,12)
                c.moveTo(15,6); c.lineTo(21,12); c.lineTo(15,18)
                break
            case "clip":
                c.moveTo(8,8); c.lineTo(8,16); c.bezierCurveTo(8,21,14,21,14,16)
                c.lineTo(14,5); c.bezierCurveTo(14,1,9.5,1,9.5,5)
                c.lineTo(9.5,14); c.bezierCurveTo(9.5,17,12,17,12,14); c.lineTo(12,7)
                break
            }
            c.stroke()
        }
    }
    component Pencil: Canvas {
        property string shape: "underline"
        onPaint: {
            const c = getContext("2d")
            c.reset()
            c.lineCap = "round"
            c.lineJoin = "round"
            for (let n = 0; n < 3; n++) {
                c.strokeStyle = n === 0 ? "#BC4B2E" : "rgba(191,69,39,0.43)"
                c.lineWidth = n === 0 ? 1.75 : 0.85
                c.beginPath()
                if (shape === "circle") {
                    c.moveTo(width*.62,3+n)
                    c.bezierCurveTo(width*.13,-1+n,1+n,height*.36,3+n,height*.62)
                    c.bezierCurveTo(5+n,height+3-n,width-5,height-1-n,width-3,height*.45)
                    c.quadraticCurveTo(width-1-n,n,width*.38,4+n)
                } else if (shape === "edge") {
                    c.moveTo(2+n,2+n*2)
                    c.quadraticCurveTo(3+n*.7,height*.75,2+n,height-3-n)
                } else {
                    c.moveTo(2+n*3,4+n)
                    c.quadraticCurveTo(width*.45,1+n,width-2-n*5,3+n)
                }
                c.stroke()
            }
        }
    }

    component Tap: AbstractButton {
        id: tap
        property bool strong: false
        property bool light: false
        property bool vermilion: false
        property string mark: ""
        property int size: 14
        property int symbolSize: 17
        readonly property color pen: !enabled ? "#867D6D" : strong ? win.page :
                                      vermilion ? win.accent : win.ink
        implicitWidth: 110
        implicitHeight: 40
        hoverEnabled: true
        HoverHandler { cursorShape: tap.enabled ? Qt.PointingHandCursor : Qt.ArrowCursor }
        contentItem: Item {
            Row {
                anchors.centerIn: parent
                spacing: 7
                Glyph {
                    visible: tap.mark !== ""
                    anchors.verticalCenter: parent.verticalCenter
                    shape: tap.mark
                    width: tap.symbolSize
                    tone: tap.pen
                }
                Ink {
                    visible: tap.text !== ""
                    text: tap.text
                    color: tap.pen
                    font.pixelSize: tap.size
                    font.weight: Font.DemiBold
                    anchors.verticalCenter: parent.verticalCenter
                }
            }
        }
        background: Rectangle {
            radius: 4
            color: !tap.enabled ? (tap.strong ? "#E7E0D2" : "transparent") :
                   tap.strong ? (tap.down ? "#161612" : tap.hovered ? "#494639" : win.ink) :
                   tap.down ? "#E4D6C0" : tap.hovered ? "#EFE4D1" : "transparent"
            border.width: tap.visualFocus ? 2 : tap.light || tap.strong ? 0 : 1
            border.color: tap.visualFocus ? win.accent : tap.enabled ? "#B9AF9A" : win.rule
        }
    }

    component Drawing: Canvas {
        property bool handset: false
        onHandsetChanged: requestPaint()
        onPaint: {
            const c = getContext("2d")
            c.reset()
            c.scale(width / 132, height / 110)
            c.lineJoin = "round"
            c.lineCap = "round"
            c.lineWidth = 1.6
            c.strokeStyle = "#564939"
            c.fillStyle = "#EBDEC3"
            c.beginPath()
            c.moveTo(6,94)
            c.bezierCurveTo(27,88,90,92,117,97)
            c.bezierCurveTo(133,103,40,108,7,98)
            c.fill()
            c.fillStyle = "#FFFCF3"
            c.beginPath()
            c.moveTo(5,91); c.lineTo(17,58)
            c.quadraticCurveTo(41,51,64,64)
            c.quadraticCurveTo(85,51,111,58)
            c.lineTo(120,91)
            c.quadraticCurveTo(92,88,64,99)
            c.quadraticCurveTo(39,89,5,91)
            c.closePath(); c.fill(); c.stroke()
            c.beginPath()
            c.moveTo(7,85); c.quadraticCurveTo(32,82,64,94)
            c.quadraticCurveTo(92,82,118,86)
            c.moveTo(64,64); c.lineTo(64,94)
            c.stroke()
            c.lineWidth = 1
            for (let i = 0; i < 4; i++) {
                c.beginPath()
                c.moveTo(29-i,65+i*4.4)
                c.quadraticCurveTo(43,65+i*4.5,56,71+i*4.5)
                c.moveTo(73,71+i*4.5)
                c.quadraticCurveTo(83,66+i*4.5,92+i,66+i*4.4)
                c.stroke()
            }
            c.fillStyle = "#C55135"
            c.beginPath()
            c.moveTo(78,91); c.lineTo(85,89); c.lineTo(88,104)
            c.lineTo(84,101); c.lineTo(81,105); c.closePath(); c.fill()
            c.lineWidth = 2
            if (handset) {
                c.save()
                c.translate(11,8)
                c.rotate(-0.07)
                c.fillStyle = "#F8F0DD"
                c.beginPath()
                c.moveTo(9,43)
                c.bezierCurveTo(0,9,93,5,96,38)
                c.lineTo(96,48)
                c.quadraticCurveTo(87,53,72,49)
                c.lineTo(70,36)
                c.quadraticCurveTo(53,28,34,36)
                c.lineTo(32,48)
                c.quadraticCurveTo(15,52,9,48)
                c.closePath(); c.fill(); c.stroke()
                c.beginPath()
                c.moveTo(9,43); c.lineTo(32,43)
                c.moveTo(72,43); c.lineTo(96,42)
                c.stroke()
                c.strokeStyle = "#BC4B2E"
                c.beginPath()
                c.moveTo(97,41); c.bezierCurveTo(125,33,114,66,94,60)
                c.bezierCurveTo(79,53,78,66,98,70)
                c.stroke()
                c.restore()
            } else {
                c.fillStyle = "#EFE1C4"
                c.beginPath()
                c.moveTo(21,57)
                c.bezierCurveTo(13,-12,112,-13,105,56)
                c.lineTo(100,56)
                c.bezierCurveTo(104,-3,22,-2,26,57)
                c.closePath(); c.fill(); c.stroke()
                for (let i = 0; i < 2; i++) {
                    c.save()
                    c.translate(i ? 102 : 24,56)
                    c.scale(i ? -1 : 1,1)
                    c.rotate(-0.23)
                    c.beginPath()
                    c.moveTo(0,-12); c.bezierCurveTo(-18,-9,-17,16,0,14)
                    c.lineTo(7,14); c.lineTo(7,-12); c.closePath()
                    c.fillStyle = "#D3BD94"; c.fill(); c.stroke()
                    c.beginPath()
                    c.moveTo(4,-15); c.lineTo(9,-15); c.quadraticCurveTo(13,-14,13,-9)
                    c.lineTo(13,10); c.quadraticCurveTo(13,17,9,17)
                    c.lineTo(4,17); c.quadraticCurveTo(1,17,1,13)
                    c.lineTo(1,-9); c.quadraticCurveTo(1,-15,4,-15)
                    c.fillStyle = "#F9EED6"; c.fill(); c.stroke()
                    c.beginPath()
                    c.moveTo(5,-11); c.lineTo(5,13)
                    c.lineWidth = 1; c.stroke()
                    c.restore()
                }
                c.strokeStyle = "#BC4B2E"
                c.beginPath()
                c.moveTo(105,70)
                c.bezierCurveTo(109,90,135,72,127,63)
                c.bezierCurveTo(118,53,111,85,128,92)
                c.stroke()
            }
        }
    }

    Canvas {
        anchors.fill: parent
        onPaint: {
            const c = getContext("2d")
            c.reset()
            let seed = 1405
            function sample() { seed = (seed * 16807) % 2147483647; return seed / 2147483647 }
            c.fillStyle = "rgba(95,65,24,0.057)"
            for (let i = 0; i < width * height / 140; ++i)
                c.fillRect(sample()*width, sample()*height, 1 + sample()*1.5, .8)
        }
    }

    Item {
        id: mast
        x: win.margin
        width: win.width - 2 * x
        height: win.top
        Canvas {
            width: 43
            height: 40
            anchors.verticalCenter: parent.verticalCenter
            onPaint: {
                const c = getContext("2d")
                c.reset()
                c.lineJoin = "round"
                c.lineCap = "round"
                c.strokeStyle = win.ink
                c.lineWidth = 1.9
                c.beginPath()
                c.moveTo(3,13); c.lineTo(3,31); c.quadraticCurveTo(12,30,21,35)
                c.quadraticCurveTo(30,30,39,31); c.lineTo(39,13)
                c.moveTo(21,32); c.quadraticCurveTo(16,27,7,27); c.lineTo(7,9)
                c.quadraticCurveTo(15,9,21,15); c.lineTo(21,32)
                c.quadraticCurveTo(26,27,35,27); c.lineTo(35,9)
                c.quadraticCurveTo(27,9,21,15); c.stroke()
                c.strokeStyle = "#C24F2F"
                c.lineWidth = 2.4
                c.beginPath()
                c.moveTo(16,7); c.lineTo(15,4)
                c.moveTo(21,8); c.lineTo(21,2)
                c.moveTo(26,7); c.lineTo(27,4); c.stroke()
            }
        }
        Print {
            x: 52
            height: parent.height
            text: "막간"
            font.pixelSize: 30
            font.letterSpacing: 1
        }
        Print {
            anchors.centerIn: parent
            text: "2027년  1월"
            font.pixelSize: 24
        }
        Tap {
            anchors.right: parent.right
            anchors.verticalCenter: parent.verticalCenter
            width: 166
            height: 38
            light: true
            mark: "calendar"
            text: "오늘   1월 5일 화요일"
            onClicked: win.openDay(5)
        }
    }

    Item {
        id: dates
        x: win.margin
        y: win.top
        width: mast.width
        height: win.stripHeight
        Rule { width: parent.width; color: "#978B74" }
        Rule { width: parent.width; anchors.bottom: parent.bottom; color: "#BBAF98" }
        Rule { width: 1; height: parent.height - 30; anchors.centerIn: parent }
        Repeater {
            model: 14
            delegate: AbstractButton {
                id: cell
                required property int index
                readonly property int day: index + 4
                readonly property bool current: day === win.chosenDay
                readonly property bool marked: win.recordingDays.includes(day)
                readonly property bool extra: day === 11 && win.callAt >= 0
                x: Math.round(index * dates.width / 14)
                width: Math.round((index+1) * dates.width / 14) - x
                height: dates.height
                hoverEnabled: true
                Accessible.name: win.dated(day) + (current ? " 선택됨" : "")
                HoverHandler { cursorShape: Qt.PointingHandCursor }
                onClicked: win.openDay(day)
                background: Rectangle {
                    anchors.centerIn: parent
                    width: parent.width - 8
                    height: parent.height - 10
                    radius: 3
                    color: cell.current ? win.tint : cell.hovered ? "#F0EADB" : "transparent"
                    border.width: cell.visualFocus ? 2 : 0
                    border.color: win.accent
                }
                contentItem: Item {
                    Ink {
                        width: parent.width
                        height: 21
                        y: win.small ? 6 : 8
                        text: win.dayName(cell.day)
                        font.pixelSize: 13
                        font.weight: cell.current ? Font.Bold : Font.Normal
                        horizontalAlignment: Text.AlignHCenter
                        color: cell.current ? win.ink : win.quiet
                    }
                    Print {
                        id: number
                        width: parent.width
                        height: 31
                        y: win.small ? 25 : 29
                        text: cell.day
                        font.pixelSize: 21
                        horizontalAlignment: Text.AlignHCenter
                        color: cell.current ? win.accent : win.ink
                        Pencil {
                            visible: cell.day === 5
                            width: 38; height: 33
                            anchors.centerIn: parent
                            shape: "circle"
                        }
                    }
                    Row {
                        visible: cell.marked
                        anchors.horizontalCenter: parent.horizontalCenter
                        y: number.y + number.height + 5
                        spacing: 3
                        Rectangle {
                            width: 5; height: 5; radius: 3
                            color: cell.current ? win.accent : cell.day === 4 ? "#AFA38E" : "#524D41"
                        }
                        Rectangle { visible: cell.extra; width: 5; height: 5; radius: 3; color: win.accent }
                    }
                }
            }
        }
    }

    Item {
        id: ledger
        x: win.margin
        y: win.spreadTop
        width: mast.width - win.leafWidth - (win.small ? 22 : 30)
        height: win.height - y - (win.small ? 22 : 28)
        readonly property int heading: win.small ? 50 : 55
        readonly property real rowHeight: (height-heading) / win.entries.length

        Row {
            height: ledger.heading - 7
            spacing: 12
            Print {
                height: parent.height
                text: win.editing ? "변경 미리보기" : "두 주의 일정"
                font.pixelSize: win.small ? 20 : 22
            }
            Ink {
                height: parent.height
                font.pixelSize: 14
                color: win.quiet
                text: win.editing ? "" : win.entries.length + "건"
            }
        }
        Ink {
            visible: win.editing || (!win.history.length && !win.editDay)
            anchors.right: parent.right
            anchors.rightMargin: 4
            height: ledger.heading - 7
            font.pixelSize: 14
            font.weight: Font.Medium
            color: win.editing && win.different.length ? win.accent : win.quiet
            text: win.editing ? win.different.length + "건 변경   ·   " +
                      (win.entries.length - win.different.length) + "건 유지" :
                      "매주 월 · 수 · 금 낭독"
        }
        Row {
            visible: !win.editing && win.history.length > 0 && !win.editDay
            anchors.right: parent.right
            height: ledger.heading - 7
            spacing: 8
            Ink {
                height: parent.height
                font.pixelSize: 13
                color: win.quiet
                text: win.result
            }
            Tap {
                width: 102
                height: 35
                anchors.verticalCenter: parent.verticalCenter
                mark: "undo"
                text: "되돌리기"
                size: 13
                onClicked: win.undo()
            }
        }
        Tap {
            visible: win.editDay > 0 && !win.editing
            width: 190
            height: 36
            y: 2
            anchors.right: parent.right
            mark: "pen"
            text: win.editDay + "일 변경안 이어서 편집"
            vermilion: true
            onClicked: win.beginEdit()
        }
        Rule { width: parent.width; y: ledger.heading - 1; color: "#978B74" }

        Repeater {
            model: win.entries
            delegate: AbstractButton {
                id: line
                required property int index
                required property var modelData
                readonly property var entry: modelData
                readonly property bool current: entry.day === win.chosenDay
                readonly property bool changing: win.editing && !entry.call && win.different.includes(entry.day)
                readonly property bool fresh: !win.editing && !entry.call && win.updated.includes(entry.day)
                readonly property int begin: changing ? win.editStart : entry.start
                readonly property int timeX: win.small ? 86 : 100
                readonly property int titleX: win.small ? 235 : 267
                y: ledger.heading + Math.round(index * ledger.rowHeight)
                width: ledger.width
                height: Math.round((index + 1) * ledger.rowHeight) - Math.round(index * ledger.rowHeight)
                hoverEnabled: true
                Accessible.name: win.dated(entry.day) + " " + entry.name + " " + win.period(begin, entry.length)
                HoverHandler { cursorShape: Qt.PointingHandCursor }
                onClicked: win.openDay(entry.day)
                background: Rectangle {
                    color: line.down ? "#E9DBC4" : (win.editing ? line.changing : line.current) ?
                           win.tint : line.hovered ? "#F1ECDF" : "transparent"
                    border.width: line.visualFocus ? 2 : 0
                    border.color: win.accent
                }
                contentItem: Item {
                    Rule {
                        width: parent.width
                        anchors.bottom: parent.bottom
                        color: line.entry.day === 8 ? "#ADA08B" : win.rule
                    }
                    Pencil {
                        visible: win.editing ? line.changing : line.current
                        x: 1; y: 9; width: 7; height: parent.height - 18
                        shape: "edge"
                    }
                    Print {
                        x: 9
                        width: 34
                        height: parent.height
                        font.pixelSize: 23
                        horizontalAlignment: Text.AlignHCenter
                        text: line.entry.day
                    }
                    Ink {
                        x: 49
                        height: parent.height
                        text: win.dayName(line.entry.day)
                        font.pixelSize: 14
                        color: win.quiet
                    }
                    Ink {
                        id: hour
                        x: line.timeX
                        y: Math.round((parent.height-height)/2) - (line.changing ? 11 : 0)
                        height: 29
                        text: win.period(line.begin, line.entry.length)
                        font.pixelSize: win.small ? 17 : 19
                        font.weight: Font.Bold
                        font.letterSpacing: 0.15
                        Pencil {
                            visible: line.fresh
                            width: parent.width + 3
                            height: 8
                            y: parent.height - 3
                        }
                    }
                    Ink {
                        visible: line.changing
                        x: line.timeX
                        y: hour.y + 28
                        height: 19
                        text: "기존  " + win.period(line.entry.start, line.entry.length)
                        color: win.quiet
                        font.pixelSize: 12
                    }
                    Ink {
                        x: line.titleX
                        y: Math.round(parent.height / 2) - 25
                        height: 25
                        text: line.entry.name
                        font.pixelSize: win.small ? 15 : 16
                        font.weight: Font.DemiBold
                    }
                    Row {
                        x: line.titleX
                        y: Math.round(parent.height / 2) + 2
                        height: 21
                        spacing: 6
                        Glyph {
                            anchors.verticalCenter: parent.verticalCenter
                            width: 15
                            shape: line.entry.mark
                            tone: win.quiet
                        }
                        Ink {
                            height: parent.height
                            font.pixelSize: 13
                            text: line.entry.place
                            color: win.quiet
                        }
                    }
                    Ink {
                        anchors.right: parent.right
                        anchors.rightMargin: win.editing ? 20 : 39
                        height: parent.height
                        color: line.changing ? win.accent : win.quiet
                        font.weight: line.changing ? Font.Bold : Font.Normal
                        font.pixelSize: 13
                        text: win.editing ? (line.changing ? "변경" : "유지") :
                               line.entry.day === 4 ? "완료" : line.entry.day === 8 ? "함께" : ""
                    }
                    Glyph {
                        visible: !win.editing
                        anchors.right: parent.right
                        anchors.rightMargin: 10
                        anchors.verticalCenter: parent.verticalCenter
                        shape: "next"
                        tone: line.current ? win.accent : "#8F826D"
                        width: 17
                    }
                }
            }
        }
    }

    Item {
        id: leaf
        x: win.width - win.margin - width
        y: win.spreadTop
        width: win.leafWidth
        height: ledger.height
        readonly property int pad: win.small ? 20 : 25
        readonly property int inside: width - 2 * pad
        readonly property int heading: win.small ? 66 : 76
        readonly property int noteHeight: win.small ? 192 : 208
        Rectangle {
            x: 3; y: 4; width: parent.width; height: parent.height
            color: "#E6DECC"; border.color: "#DED3BA"
        }
        Rectangle {
            x: 1; y: 2; width: parent.width; height: parent.height
            color: "#FAF5E9"; border.color: "#DBD1BB"
        }
        Rectangle {
            anchors.fill: parent
            color: win.page
            border.color: "#D5CAB2"
        }
        Canvas {
            x: leaf.pad
            width: 15
            height: leaf.heading - 20
            onPaint: {
                const c = getContext("2d")
                c.reset()
                c.beginPath()
                c.moveTo(0,0); c.lineTo(15,0); c.lineTo(15,height)
                c.lineTo(7.5,height-6); c.lineTo(0,height); c.closePath()
                c.fillStyle = "#BC4C30"; c.fill()
                c.lineWidth = .8
                c.strokeStyle = "rgba(255,249,240,.48)"
                c.beginPath(); c.moveTo(2,1); c.lineTo(2,height-6); c.stroke()
            }
        }
        Rule { x: leaf.pad; y: leaf.heading; width: leaf.inside; color: "#C9BDA6" }

        Item {
            id: dayView
            visible: !win.editing
            x: leaf.pad
            width: leaf.inside
            height: leaf.height
            readonly property bool full: win.dayEntries.length > 1
            readonly property int bodyBottom: full ? height - leaf.pad : memo.y - 15

            Row {
                x: 29
                height: leaf.heading
                spacing: win.small ? 8 : 11
                Print {
                    text: "1월 " + win.chosenDay + "일"
                    font.pixelSize: win.small ? 23 : 25
                    height: parent.height
                }
                Ink {
                    text: win.dayName(win.chosenDay) + "요일"
                    height: parent.height
                    font.pixelSize: 16
                    font.weight: Font.Medium
                }
                Ink {
                    text: win.chosenDay === 5 ? "오늘" : win.chosenDay === 6 ? "내일" :
                          win.chosenDay === 4 ? "어제" : ""
                    height: parent.height
                    font.pixelSize: 13
                    font.weight: Font.DemiBold
                    color: win.accent
                }
            }
            Row {
                anchors.right: parent.right
                height: leaf.heading
                spacing: 3
                Repeater {
                    model: [-1, 1]
                    delegate: Tap {
                        required property int modelData
                        anchors.verticalCenter: parent.verticalCenter
                        width: 36; height: 36
                        enabled: win.chosenDay + modelData >= 4 && win.chosenDay + modelData <= 17
                        mark: modelData < 0 ? "prev" : "next"
                        Accessible.name: modelData < 0 ? "전날" : "다음 날"
                        light: true
                        symbolSize: 20
                        onClicked: win.openDay(win.chosenDay + modelData)
                    }
                }
            }
            Item {
                visible: !win.dayEntries.length
                y: leaf.heading
                width: parent.width
                height: dayView.bodyBottom - y
                Drawing {
                    anchors.horizontalCenter: parent.horizontalCenter
                    y: 11
                    width: win.small ? 99 : 111
                    height: width * 5/6
                }
                Print {
                    width: parent.width
                    y: win.small ? 97 : 112
                    horizontalAlignment: Text.AlignHCenter
                    font.pixelSize: 18
                    text: "예정된 일이 없어요"
                }
                Tap {
                    visible: win.followingDay > 0
                    width: parent.width
                    height: 39
                    anchors.bottom: parent.bottom
                    light: true
                    mark: "next"
                    text: "다음 낭독   1월 " + win.followingDay + "일  " + win.clock(win.startOf(win.followingDay) || 0)
                    onClicked: win.openDay(win.followingDay)
                }
            }
            Repeater {
                model: win.dayEntries
                delegate: Item {
                    id: eventBlock
                    required property int index
                    required property var modelData
                    readonly property var entry: modelData
                    readonly property int descriptionX: win.small ? 99 : 108
                    readonly property int spine: descriptionX - 19
                    readonly property int eventMidpoint: Math.round((height - 45) * 0.48)
                    x: 0
                    y: leaf.heading + index * height
                    width: dayView.width
                    height: (dayView.bodyBottom - leaf.heading) / (dayView.full ? 2 : 1)
                    Rule { visible: eventBlock.index > 0; width: parent.width }
                    Drawing {
                        width: win.small ? 90 : 104
                        height: width * 5 / 6
                        handset: eventBlock.entry.call
                        anchors.right: parent.right
                        y: eventBlock.eventMidpoint - Math.round(height/2)
                    }
                    Ink {
                        y: eventBlock.eventMidpoint - 38
                        height: 33
                        text: win.clock(eventBlock.entry.start)
                        font.pixelSize: win.small ? 21 : 23
                        font.weight: Font.Bold
                        font.letterSpacing: 0.25
                    }
                    Ink {
                        y: eventBlock.eventMidpoint + 3
                        height: 33
                        text: win.clock(eventBlock.entry.start + eventBlock.entry.length)
                        font.pixelSize: win.small ? 21 : 23
                        font.weight: Font.Bold
                        font.letterSpacing: 0.25
                    }
                    Rectangle {
                        x: eventBlock.spine
                        y: eventBlock.eventMidpoint - 22
                        width: 1; height: 41
                        color: "#95856B"
                    }
                    Repeater {
                        model: 2
                        delegate: Rectangle {
                            required property int index
                            x: eventBlock.spine - 4
                            y: eventBlock.eventMidpoint - 26 + index * 41
                            width: 9; height: 9; radius: 5
                            color: index ? win.page : win.ink
                            border.width: 1
                            border.color: win.ink
                        }
                    }
                    Ink {
                        x: eventBlock.descriptionX
                        y: eventBlock.eventMidpoint - 38
                        height: 33
                        text: eventBlock.entry.name
                        font.pixelSize: win.small ? 17 : 18
                        font.weight: Font.Bold
                    }
                    Ink {
                        x: eventBlock.descriptionX
                        y: eventBlock.eventMidpoint + 3
                        height: 33
                        color: win.quiet
                        text: eventBlock.entry.place
                        font.pixelSize: 15
                    }
                    Tap {
                        visible: eventBlock.entry.call || win.editable(eventBlock.entry.day)
                        anchors.bottom: parent.bottom
                        anchors.bottomMargin: dayView.full ? 14 : 7
                        width: parent.width
                        height: win.small ? 41 : 45
                        strong: !eventBlock.entry.call
                        mark: eventBlock.entry.call ? "" : "pen"
                        text: eventBlock.entry.call ? "통화 삭제" :
                              win.editDay ? win.editDay + "일 변경안 이어서 편집" : "낭독 시간 변경"
                        onClicked: eventBlock.entry.call ? win.removeCall() : win.beginEdit()
                    }
                    Ink {
                        visible: !eventBlock.entry.call && !win.editable(eventBlock.entry.day)
                        anchors.bottom: parent.bottom
                        anchors.bottomMargin: 9
                        width: parent.width
                        height: 40
                        horizontalAlignment: Text.AlignHCenter
                        font.pixelSize: 14
                        color: win.quiet
                        text: eventBlock.entry.day === 4 ? "어제 마친 낭독이에요" :
                                                          "함께 읽는 날이라 따로 잡은 약속이에요"
                    }
                }
            }

            Rectangle {
                id: memo
                visible: !dayView.full
                width: parent.width
                height: leaf.noteHeight
                y: parent.height - leaf.pad - height
                color: "#F5ECD6"
                readonly property bool picking: win.chosenDay === 11 && win.callAt < 0
                readonly property int inset: win.small ? 14 : 17
                readonly property int usable: width - 2 * inset
                Canvas {
                    width: 19
                    height: 19
                    anchors.right: parent.right
                    anchors.bottom: parent.bottom
                    onPaint: {
                        const c = getContext("2d")
                        c.reset()
                        c.fillStyle = win.page
                        c.fillRect(0,0,width,height)
                        c.fillStyle = "#DDCEAA"
                        c.beginPath(); c.moveTo(0,0); c.lineTo(width,0); c.lineTo(0,height)
                        c.closePath(); c.fill()
                    }
                }
                Glyph {
                    x: parent.width - 39
                    y: -13
                    width: 38
                    shape: "clip"
                    tone: "#AE472D"
                    rotation: 14
                }
                Ink {
                    x: memo.inset
                    y: win.small ? 12 : 16
                    height: 28
                    font.pixelSize: 17
                    font.weight: Font.Bold
                    text: "표지 문구 통화"
                }
                Ink {
                    anchors.right: parent.right
                    anchors.rightMargin: 39
                    y: win.small ? 13 : 17
                    height: 28
                    font.pixelSize: 13
                    color: win.quiet
                    text: win.callAt >= 0 ? "일정에 추가됨" : "편집자 제안  ·  30분"
                }
                Item {
                    visible: !memo.picking
                    x: memo.inset
                    y: win.small ? 53 : 61
                    width: memo.usable
                    height: 68
                    Ink {
                        height: 25
                        text: "1월 11일 월요일"
                        color: win.quiet
                        font.pixelSize: 14
                    }
                    Ink {
                        y: 25
                        height: 37
                        text: win.callAt >= 0 ? win.period(win.callAt, 30) :
                              win.selectedOffer >= 0 ? win.period(win.selectedOffer, 30) + "  선택 중" :
                              "14:30  또는  15:30"
                        font.weight: Font.DemiBold
                        font.pixelSize: 19
                    }
                }
                Row {
                    visible: memo.picking
                    x: memo.inset
                    y: win.small ? 52 : 59
                    spacing: 8
                    Repeater {
                        model: win.offers
                        delegate: AbstractButton {
                            id: offer
                            required property int modelData
                            readonly property bool chosen: modelData === win.selectedOffer
                            width: (memo.usable - 8) / 2
                            height: win.small ? 69 : 73
                            enabled: win.available(modelData)
                            hoverEnabled: true
                            Accessible.name: win.period(modelData, 30) + (!enabled ? " 낭독과 겹침" : chosen ? " 선택됨" : " 가능")
                            HoverHandler { cursorShape: offer.enabled ? Qt.PointingHandCursor : Qt.ArrowCursor }
                            onClicked: win.selectedOffer = chosen ? -1 : modelData
                            background: Rectangle {
                                radius: 4
                                color: !offer.enabled ? "transparent" : offer.hovered || offer.chosen ? "#FFF9EB" : "#FCF6E7"
                                border.color: offer.chosen || offer.visualFocus ? win.accent :
                                              offer.enabled ? "#BBAF92" : "#D5C8A9"
                                border.width: offer.chosen || offer.visualFocus ? 2 : 1
                            }
                            contentItem: Item {
                                Ink {
                                    y: 7
                                    width: parent.width
                                    height: 27
                                    text: win.period(offer.modelData, 30)
                                    horizontalAlignment: Text.AlignHCenter
                                    font.pixelSize: 15
                                    font.weight: Font.Bold
                                    color: offer.enabled ? win.ink : "#665D4E"
                                }
                                Row {
                                    y: 35
                                    anchors.horizontalCenter: parent.horizontalCenter
                                    spacing: 5
                                    Glyph {
                                        visible: offer.chosen
                                        anchors.verticalCenter: parent.verticalCenter
                                        tone: win.accent
                                        shape: "check"
                                        width: 15
                                    }
                                    Ink {
                                        height: 24
                                        text: !offer.enabled ? "낭독과 겹침" : offer.chosen ? "선택함" : "통화 가능"
                                        color: !offer.enabled || offer.chosen ? win.accent : win.quiet
                                        font.pixelSize: 13
                                        font.weight: Font.Medium
                                    }
                                }
                            }
                        }
                    }
                }
                Tap {
                    x: memo.inset
                    width: memo.usable
                    anchors.bottom: parent.bottom
                    anchors.bottomMargin: win.small ? 16 : 18
                    height: win.small ? 40 : 43
                    strong: memo.picking
                    enabled: !memo.picking || win.available(win.selectedOffer)
                    text: memo.picking ? (!enabled ? "통화할 시간을 골라 주세요" :
                          win.clock(win.selectedOffer) + " 통화 추가") :
                          win.callAt >= 0 ? "11일 일정 보기" : "11일 일정과 비교"
                    mark: memo.picking ? "" : "arrow"
                    onClicked: memo.picking ? win.addCall() : win.openDay(11)
                }
            }
        }

        Item {
            id: editor
            visible: win.editing
            x: leaf.pad
            width: leaf.inside
            height: leaf.height
            readonly property int stepsTop: win.small ? 155 : 175
            readonly property int scopeTop: win.small ? 252 : 284
            Print {
                x: 29
                text: "낭독 시간 변경"
                font.pixelSize: win.small ? 20 : 22
                height: leaf.heading
            }
            Tap {
                y: Math.round((leaf.heading - 37) / 2)
                anchors.right: parent.right
                width: 84; height: 37
                light: true
                size: 13
                text: "잠시 접기"
                onClicked: win.editing = false
            }
            Ink {
                y: leaf.heading + (win.small ? 11 : 17)
                width: parent.width
                height: 25
                horizontalAlignment: Text.AlignHCenter
                text: win.dated(win.editDay || win.chosenDay) + "   ·   집 녹음실"
                font.pixelSize: 14
                color: win.quiet
            }
            Ink {
                anchors.horizontalCenter: parent.horizontalCenter
                y: editor.stepsTop - 54
                height: 43
                font.pixelSize: 27
                font.letterSpacing: .3
                font.weight: Font.Bold
                text: win.period(win.editStart, 60)
                Pencil { visible: win.different.length > 0; width: parent.width; y: 40; height: 7 }
            }
            Row {
                y: editor.stepsTop
                width: parent.width
                spacing: 6
                Repeater {
                    model: [-60, -30, 30, 60]
                    delegate: Tap {
                        required property int modelData
                        width: (editor.width - 18) / 4
                        height: 39
                        size: win.small ? 13 : 14
                        text: (modelData < 0 ? "− " : "+ ") + (Math.abs(modelData) === 60 ? "1시간" : "30분")
                        enabled: win.editStart + modelData >= 0 && win.editStart + modelData <= 1380
                        onClicked: win.editStart += modelData
                    }
                }
            }
            Rule { width: parent.width; y: editor.stepsTop + (win.small ? 55 : 60) }
            Ink {
                y: editor.scopeTop - 34
                height: 26
                text: "이 시각으로 맞출 일정"
                font.weight: Font.DemiBold
                font.pixelSize: 15
            }
            Column {
                y: editor.scopeTop
                spacing: 6
                Repeater {
                    model: 2
                    delegate: AbstractButton {
                        id: choice
                        required property int index
                        readonly property bool multi: index === 1
                        readonly property bool active: win.future === multi
                        readonly property string titleText: win.editDay + (multi ? "일부터 집 녹음 모두" : "일만")
                        visible: !multi || win.homeDays.length > 1
                        width: editor.width
                        height: multi ? (win.small ? 65 : 70) : (win.small ? 44 : 48)
                        hoverEnabled: true
                        Accessible.name: titleText + (active ? " 선택됨" : "")
                        HoverHandler { cursorShape: Qt.PointingHandCursor }
                        onClicked: win.future = multi
                        background: Rectangle {
                            radius: 4
                            color: choice.active ? "#F8EFDD" : choice.hovered ? "#F6F1E7" : "transparent"
                            border.width: choice.visualFocus ? 2 : 1
                            border.color: choice.visualFocus ? win.accent : choice.active ? "#AC926D" : win.rule
                        }
                        contentItem: Item {
                            Rectangle {
                                x: 13
                                y: Math.round((parent.height - height) / 2)
                                width: 17; height: 17; radius: 9
                                border.width: 1
                                border.color: choice.active ? win.accent : "#978974"
                                color: win.page
                                Rectangle {
                                    anchors.centerIn: parent
                                    visible: choice.active
                                    width: 9; height: 9; radius: 5
                                    color: win.accent
                                }
                            }
                            Ink {
                                x: 43
                                y: choice.multi ? 7 : 0
                                height: choice.multi ? 26 : parent.height
                                text: choice.titleText
                                font.pixelSize: 15
                                font.weight: choice.active ? Font.DemiBold : Font.Normal
                            }
                            Ink {
                                visible: choice.multi
                                x: 43
                                y: 33
                                height: 23
                                text: win.homeDays.map(d => d + "일").join("  ·  ")
                                color: win.quiet
                                font.pixelSize: 13
                            }
                        }
                    }
                }
                Ink {
                    visible: win.homeDays.length === 1
                    width: editor.width
                    height: 62
                    text: "이번 책의 마지막 집 녹음이에요"
                    horizontalAlignment: Text.AlignHCenter
                    color: win.quiet
                    font.pixelSize: 14
                }
            }
            Ink {
                visible: !win.conflict
                width: parent.width
                y: actions.y - (win.small ? 56 : 63)
                height: 40
                horizontalAlignment: Text.AlignHCenter
                text: "4일 녹음과 8일 소리숲 약속은 그대로예요"
                color: win.quiet
                font.pixelSize: 13
            }
            Tap {
                visible: win.conflict
                width: parent.width
                y: actions.y - (win.small ? 56 : 63)
                height: 40
                vermilion: true
                light: true
                mark: "next"
                text: "11일 " + win.clock(Math.max(0, win.callAt)) + " 통화와 겹쳐요   ·   확인"
                onClicked: win.openDay(11)
            }
            Row {
                id: actions
                y: parent.height - leaf.pad - height
                height: win.small ? 44 : 47
                spacing: 10
                Tap {
                    width: 88
                    height: parent.height
                    text: "취소"
                    onClicked: win.discardEdit()
                }
                Tap {
                    width: editor.width - 98
                    height: parent.height
                    strong: true
                    text: win.conflict ? "시간을 조정해 주세요" :
                          win.different.length ? win.different.length + "건 시간 변경" : "달라지는 일정 없음"
                    enabled: win.different.length > 0 && !win.conflict
                    onClicked: win.confirmEdit()
                }
            }
        }
    }
}
