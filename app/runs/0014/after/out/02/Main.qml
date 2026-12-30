import QtQuick
import QtQuick.Controls

Window {
    id: app
    title: "막간"
    width: 1120
    height: 760
    minimumWidth: 960
    minimumHeight: 680
    visible: true
    color: paper

    readonly property color paper: "#faf6eb"
    readonly property color leaf: "#fffaf1"
    readonly property color ink: "#27241f"
    readonly property color sub: "#695f53"
    readonly property color rule: "#dbd1c0"
    readonly property color rust: "#aa3c22"
    readonly property color coral: "#da5534"
    readonly property color tint: "#f9e7d8"
    readonly property string serif: "Noto Serif CJK KR"
    readonly property string sans: "Noto Sans CJK KR"
    readonly property bool narrow: width < 1040
    readonly property bool low: height < 724
    readonly property int spine: Math.round(width * .55)
    readonly property int margin: narrow ? 28 : 37
    readonly property int foot: low ? 24 : 32
    readonly property int head: low ? 120 : 139

    readonly property var days: [4, 6, 8, 11, 13, 15]
    readonly property string book: "유리 정원 낭독"
    readonly property string phoneTitle: "표지 문구 통화"
    readonly property var proposals: [870, 930]
    property var starts: ({4:840, 6:840, 8:600, 11:840, 13:840, 15:840})
    property int day: 6
    property int callTime: -1
    property int choice: -1
    property bool removing: false
    readonly property bool booked: callTime >= 0
    readonly property bool callFirst: booked && callTime < starts[11]
    readonly property int gap: callFirst ? starts[11] - callTime - 30 : callTime - starts[11] - 60

    // The open page and the reading being changed can be different.
    property int origin: 0
    property int targetTime: 840
    property bool following: true
    readonly property bool editing: origin === day
    readonly property bool aside: origin !== 0 && !editing
    readonly property var changes: days.filter(d => affected(d) && starts[d] !== targetTime)
    readonly property bool clash: booked && changes.includes(11) && overlaps(targetTime, callTime)
    property var latest: []
    property int lastOrigin: 0
    property int lastTime: 0

    function dow(d) { return "월화수목금토일"[(d-4)%7] }
    function two(n) { return n < 10 ? "0" + n : "" + n }
    function clock(t) { return two(Math.floor(t / 60)) + ":" + two(t % 60) }
    function interval(t, length) { return clock(t) + " – " + clock(t + length) }
    function place(d) { return d === 8 ? "소리숲 스튜디오" : "집 녹음실" }
    function movable(d) { return d > 5 && d !== 8 }
    function overlaps(reading, call) { return reading < call + 30 && call < reading + 60 }
    function affected(d) {
        return origin > 0 && movable(d) && (following ? d >= origin : d === origin)
    }
    function stays(d) {
        if (d === 4) return "유지 · 지난 녹음"
        if (d === 8) return "유지 · 소리숲"
        return affected(d) ? "유지 · 같은 시각" : "유지 · 범위 밖"
    }
    function selectDay(d, keyboard) {
        day = d
        removing = false
        const row = agenda.itemAt(days.indexOf(d))
        if (row) row.forceActiveFocus(keyboard ? Qt.TabFocusReason : Qt.OtherFocusReason)
    }
    function shift(minutes, keyboard) {
        if (aside || !movable(day)) return
        const opening = !editing
        if (opening) {
            following = day !== 15
            targetTime = starts[day]
            origin = day
            removing = false
        }
        targetTime = Math.max(0, Math.min(1380, targetTime + minutes))
        if (opening) reviewTools.focusStep(minutes, keyboard)
    }
    function cancelChange() {
        origin = 0
        selectDay(day, false)
    }
    function applyChange() {
        if (!editing || !changes.length || clash) return
        const next = Object.assign({}, starts)
        const touched = changes.slice()
        for (const d of touched) next[d] = targetTime
        latest = touched
        lastOrigin = origin
        lastTime = targetTime
        starts = next
        if (choice >= 0 && overlaps(starts[11], choice)) choice = -1
        cancelChange()
    }
    function bookCall() {
        if (day !== 11 || origin || booked || !proposals.includes(choice)
                || overlaps(starts[11], choice)) return
        callTime = choice
        choice = -1
        selectDay(11, false)
    }
    function removeCall() {
        if (!removing || day !== 11 || origin) return
        choice = -1
        callTime = -1
        selectDay(11, false)
    }
    Shortcut {
        sequence: "Escape"
        onActivated: {
            if (app.editing) app.cancelChange()
            else if (app.removing) app.removing = false
            else if (app.aside) app.selectDay(app.origin, false)
            else if (app.day === 11) app.choice = -1
        }
    }
    Component.onCompleted: selectDay(day, false)

    component Ink: Text {
        textFormat: Text.PlainText
        font.family: app.sans
        font.pixelSize: 15
        font.weight: Font.Medium
        color: app.ink
        verticalAlignment: Text.AlignVCenter
    }
    component Fine: Rectangle {
        width: parent.width
        height: 1
        color: app.rule
    }
    component PaperButton: AbstractButton {
        id: paperButton
        property bool solid: false
        property bool chosen: false
        property bool quiet: false
        property bool warning: false
        property int typeSize: 15
        hoverEnabled: true
        implicitHeight: 44
        implicitWidth: 112
        Keys.onReturnPressed: event => { if (!event.isAutoRepeat) click() }
        HoverHandler { cursorShape: paperButton.enabled ? Qt.PointingHandCursor : Qt.ArrowCursor }
        background: Rectangle {
            radius: 5
            color: !paperButton.enabled ? "#ece7dd"
                 : paperButton.solid ? (paperButton.down ? "#583526" : paperButton.hovered ? "#484137" : app.ink)
                 : paperButton.down ? "#edd5c1"
                 : paperButton.chosen ? app.tint
                 : paperButton.hovered ? "#f6ecdc" : paperButton.quiet ? "transparent" : "#fffdf7"
            border.color: paperButton.visualFocus ? app.coral : paperButton.chosen ? app.rust
                        : paperButton.hovered ? app.sub : "#cfc3b1"
            border.width: paperButton.visualFocus ? 2
                        : paperButton.solid || !paperButton.enabled || paperButton.quiet ? 0 : 1
        }
        contentItem: Ink {
            text: paperButton.text
            horizontalAlignment: Text.AlignHCenter
            color: !paperButton.enabled ? "#766e63"
                 : paperButton.solid ? app.leaf
                 : paperButton.chosen || paperButton.warning ? app.rust : app.ink
            font.pixelSize: paperButton.typeSize
            font.weight: paperButton.solid || paperButton.chosen ? Font.Bold : Font.Medium
        }
    }

    // Small pencil and ink cuts, drawn at the dimensions used on the page.
    component Cut: Canvas {
        id: cut
        property string motif
        property color stroke: app.ink
        onWidthChanged: requestPaint()
        onHeightChanged: requestPaint()
        onMotifChanged: requestPaint()
        onStrokeChanged: requestPaint()
        onPaint: {
            const c = getContext("2d")
            c.reset()
            c.clearRect(0, 0, width, height)
            c.lineCap = "round"
            c.lineJoin = "round"
            function path(a, w, color, fill) {
                c.beginPath()
                c.moveTo(a[0], a[1])
                for (let i=2; i<a.length; i+=2) c.lineTo(a[i], a[i+1])
                c.lineWidth=w
                c.strokeStyle=color || cut.stroke
                if (fill) { c.closePath(); c.fillStyle=fill; c.fill() }
                c.stroke()
            }
            function curve(a, w, color) {
                c.beginPath()
                c.moveTo(a[0],a[1])
                for (let i=2; i<a.length; i+=6)
                    c.bezierCurveTo(a[i],a[i+1],a[i+2],a[i+3],a[i+4],a[i+5])
                c.strokeStyle = color || cut.stroke
                c.lineWidth = w
                c.stroke()
            }
            function dot(x,y,r,w,color,fill) {
                c.beginPath(); c.arc(x,y,r,0,Math.PI*2)
                c.lineWidth=w; c.strokeStyle=color || cut.stroke
                if(fill) { c.fillStyle=fill; c.fill() }
                c.stroke()
            }
            function units(w,h) { c.scale(width/w, height/h) }
            const red = "#db5030", black = "#302b23", pale = "#fffaef"
            switch (motif) {
            case "mark":
                units(32,38)
                for (let i of [0,12]) {
                    path([4+i,32,8+i,17,13+i,5,16+i,4,10+i,24,7+i,32],1.3,red,red)
                    path([2+i,32,7+i,15,11+i,6],.9,"#da5d3b")
                }
                break
            case "ring":
                units(58,48)
                curve([47,8,33,1,8,9,5,25,1,46,43,46,52,27,59,12,42,4,25,8],2.1,red)
                curve([24,5,3,8,-6,34,17,41,29,45,43,40,49,34],.9,"#cf6443")
                break
            case "line":
                units(100,9)
                curve([2,6,22,3,65,2,97,4],2,red)
                curve([9,7,50,5,58,3,88,6],.85,"#e27952")
                break
            case "sun":
                units(24,24)
                dot(12,12,4.7,1.5)
                for (let a=0; a<8; a++) {
                    c.save(); c.translate(12,12); c.rotate(a*Math.PI/4)
                    path([0,8,0,10.5],1.6); c.restore()
                }
                break
            case "home":
                units(20,20)
                path([2,9,10,2,18,9],1.6)
                path([4,8,4,17,8,17,8,12,12,12,12,17,16,17,16,8],1.5)
                break
            case "people":
                units(20,20)
                dot(7,6.7,3.2,1.55)
                curve([1,17,1,10,13,10,13,17],1.55)
                curve([13,4,17,4,17,9,13,10],1.55)
                curve([14,12,17,12,18,15,18,17],1.55)
                break
            case "phone":
                units(20,20)
                path([3,3,6,2,9,7,6.7,9.2,8,12,11,13.7,13.6,11.5,18,14,17.2,17.3,
                      14.8,18,11,17,6,14,3,9,2,5,3,3],1.6)
                break
            case "arrow":
                units(16,20); path([5,4,11,10,5,16],1.7)
                break
            case "check":
                units(24,22); path([2,11,9,19,21,3],2.4,red); path([8,20,18,6],.8,red)
                break
            case "pencil":
                units(28,28)
                path([3,25,5,18,21,2,26,7,10,23,3,25],1.7)
                path([6,17,11,22,24,9,19,4,6,17],1.2,red,"#e5825f")
                path([8,19,21,6],1.2,pale); path([4,22,6,24,3,25],1,black,black)
                break
            case "mic":
                units(154,126)
                // Cord, weighted base and shaft
                curve([89,86,96,110,125,85,127,103,129,115,96,118,102,106,
                       107,96,119,121,151,107],1.8,black)
                curve([130,111,140,111,144,110,149,108],.8,black)
                curve([42,115,66,110,90,111,112,115],1.1,"#b5a58d")
                curve([40,117,53,117,68,116,99,117],.7,"#b5a58d")
                path([72,84,78,84,78,104,72,104],1.7,black,pale)
                path([76,88,76,103],1,black)
                path([53,110,55,106,65,104,86,104,95,106,97,110,96,113,55,113,53,110],
                     1.7,black,pale)
                path([54,110,95,110,96,112,55,112],1.3,black,black)
                path([68,104,69,100,81,100,82,104],1.3,black,pale)
                for(let j=0;j<5;j++) path([82+j*2,106,84+j*2,108],.8,black)
                // Hinged yoke
                path([45,51,45,69,49,78,56,84,65,87,85,87,96,84,103,75,105,69,105,51,
                      101,51,101,68,98,75,92,80,84,82,66,82,58,80,51,74,49,68,49,51],
                     1.7,black,"#e8dfcd")
                path([51,79,58,84,66,86,84,86,94,83],1.5,black)
                for(let k of [47,103]) {
                    dot(k,53,5.3,1.6,black,pale)
                    path([k-2,54,k+2,52],1.55,black)
                }
                // Enamel housing and grille
                c.save(); c.translate(75,53); c.rotate(-.17); c.translate(-75,-53)
                c.beginPath(); c.moveTo(54,33)
                c.bezierCurveTo(54,8,96,7,96,33)
                c.lineTo(96,60); c.bezierCurveTo(96,82,54,82,54,60)
                c.closePath(); c.fillStyle=pale; c.fill(); c.strokeStyle=black
                c.lineWidth=2.35; c.stroke()
                curve([56,32,58,13,90,12,94,32],1,black)
                for (let j=0; j<8; j++) {
                    const y=31+j*4.9
                    const x=(j===0||j===7)?60:58
                    path([x,y,70,y+.2],2.5,black); path([80,y,150-x,y-.2],2.5,black)
                }
                for(let k=0;k<5;k++) path([67+k*3.7,25,68+k*3.7,21.7],1.65,black)
                path([74,28,74,68],1.45,black); path([77,28,77,68],1,black)
                curve([56,63,58,76,90,78,94,60],1.1,black)
                for(let j=0;j<6;j++) path([81+j*2,70-j,83+j*2,68-j],.9,black)
                dot(75,50,4.8,1.2,black,pale); dot(75,50,2.5,1,red,red)
                c.restore()
                path([31,21,40,29],2.45,red); path([22,37,38,40],2.2,red)
                path([27,54,37,51],2.25,red)
                path([108,32,116,24],2,red); path([111,42,125,40],2.2,red)
                break
            }
        }
    }


    // The two facing pages share a narrow shaded fold.
    Rectangle {
        x: app.spine
        width: app.width - x
        height: app.height
        color: app.leaf
    }
    Rectangle {
        x: app.spine - 17
        width: 35
        height: app.height
        gradient: Gradient {
            orientation: Gradient.Horizontal
            GradientStop { position: 0; color: "#00b89c74" }
            GradientStop { position: .42; color: "#18a78a66" }
            GradientStop { position: .49; color: "#35836c4c" }
            GradientStop { position: .53; color: "#20c6ac83" }
            GradientStop { position: 1; color: "#00c6ac83" }
        }
    }
    Rectangle { x: app.spine; width: 1; height: app.height; color: "#cfc1ad" }

    component LedgerLine: Item {
        id: scheduleLine
        property int date
        property bool phone: false
        readonly property int tx: app.narrow ? 210 : 239
        readonly property int start: phone ? app.callTime : app.starts[date]
        Ink {
            id: when
            x: app.narrow ? 82 : 91
            anchors.verticalCenter: parent.verticalCenter
            font.pixelSize: app.narrow ? 17 : 19
            font.weight: Font.DemiBold
            text: app.interval(scheduleLine.start, scheduleLine.phone ? 30 : 60)
        }
        Cut {
            visible: !app.origin && !scheduleLine.phone && app.latest.includes(scheduleLine.date)
            motif: "line"
            x: when.x - 1
            y: when.y + when.height - 2
            width: when.width * .43
            height: 6
        }
        Ink {
            x: scheduleLine.tx
            anchors.verticalCenter: parent.verticalCenter
            anchors.verticalCenterOffset: -12
            text: scheduleLine.phone ? app.phoneTitle : app.book
            font.pixelSize: app.narrow ? 15 : 17
            font.weight: Font.DemiBold
        }
        Cut {
            x: scheduleLine.tx
            anchors.verticalCenter: parent.verticalCenter
            anchors.verticalCenterOffset: 14
            width: 16; height: 16
            motif: scheduleLine.phone ? "phone" : scheduleLine.date === 8 ? "people" : "home"
            stroke: scheduleLine.phone || scheduleLine.date === 8 ? app.rust : app.sub
        }
        Ink {
            x: scheduleLine.tx + 22
            anchors.verticalCenter: parent.verticalCenter
            anchors.verticalCenterOffset: 13
            font.pixelSize: 14
            color: app.sub
            text: scheduleLine.phone ? "편집자" : app.place(scheduleLine.date)
        }
        Ink {
            visible: text !== ""
            anchors.right: parent.right
            anchors.rightMargin: 23
            anchors.verticalCenter: parent.verticalCenter
            font.pixelSize: 13
            color: scheduleLine.date === 4 ? app.sub : app.rust
            text: scheduleLine.phone ? ""
                : app.origin === scheduleLine.date ? "편집 중"
                : scheduleLine.date === 8 ? "함께"
                : scheduleLine.date === 4 ? "마침"
                : scheduleLine.date === 11 && !app.booked ? (app.choice < 0 ? "통화 제안" : "통화 미확정")
                : scheduleLine.date === 6 ? "내일" : ""
        }
    }

    Item {
        id: weekBook
        x: app.margin
        width: app.spine - 2 * x
        height: app.height
        readonly property int mast: app.low ? 86 : 97
        readonly property int section: app.low ? 46 : 52
        readonly property real row: (height - mast - section*2 - app.foot) / (app.booked ? 7 : 6)

        Item {
            width: parent.width; height: weekBook.mast
            Cut {
                x: -2; width: 30; height: 36
                anchors.verticalCenter: parent.verticalCenter
                motif: "mark"
            }
            Ink {
                x: 37; height: parent.height
                text: app.title
                font.family: app.serif
                font.pixelSize: 34
                font.weight: Font.Black
                font.letterSpacing: 1
            }
            Rectangle {
                x: 127; height: 21; width: 1
                anchors.verticalCenter: parent.verticalCenter
                color: "#b6a892"
            }
            Ink {
                x: 149; height: parent.height
                text: "2027년 1월"
                font.pixelSize: 18
                font.weight: Font.DemiBold
            }
            Row {
                anchors.right: parent.right
                anchors.verticalCenter: parent.verticalCenter
                spacing: 7
                Cut { motif: "sun"; stroke: app.rust; width: 19; height: 19; anchors.verticalCenter: parent.verticalCenter }
                Ink { text: "오늘"; color: app.rust; font.pixelSize: 14 }
                Ink { text: "5일 화요일"; font.pixelSize: 14 }
            }
            Fine { y: parent.height-2; height: 2; color: app.ink }
        }

        Repeater {
            model: 2
            delegate: Item {
                required property int index
                y: weekBook.mast + (index === 0 ? 0 : weekBook.section + weekBook.row*3)
                width: weekBook.width
                height: weekBook.section
                Ink {
                    height: parent.height
                    text: parent.index === 0 ? "이번 주" : "다음 주"
                    font.family: app.serif
                    font.weight: Font.Bold
                    font.pixelSize: 17
                }
                Ink {
                    height: parent.height
                    anchors.right: parent.right
                    text: parent.index === 0 ? "1월 4일 – 10일" : "1월 11일 – 17일"
                    font.pixelSize: 13
                    color: app.sub
                }
                Fine { y: parent.height-1; color: "#b7a993" }
            }
        }
        Repeater {
            id: agenda
            model: app.days
            delegate: AbstractButton {
                id: entry
                required property int index
                required property int modelData
                readonly property int d: modelData
                readonly property bool current: app.day === d
                readonly property bool doubleLine: app.booked && d === 11
                objectName: "day-" + d
                text: {
                    const reading = app.book + " " + app.interval(app.starts[d],60) + " " + app.place(d)
                    const phone = app.phoneTitle + " " + app.interval(app.callTime,30)
                    return "1월 " + d + "일 " + app.dow(d) + "요일, "
                         + (!doubleLine ? reading : app.callFirst ? phone + ", " + reading : reading + ", " + phone)
                }
                hoverEnabled: true
                y: weekBook.mast + (index < 3 ? 1 : 2) * weekBook.section
                   + weekBook.row * (index + (app.booked && index > 3 ? 1 : 0))
                height: weekBook.row * (doubleLine ? 2 : 1)
                width: weekBook.width
                onClicked: app.selectDay(d, false)
                Keys.onUpPressed: app.selectDay(app.days[Math.max(0, index - 1)], true)
                Keys.onDownPressed: app.selectDay(app.days[Math.min(app.days.length - 1, index + 1)], true)
                Keys.onReturnPressed: app.selectDay(d, true)
                Keys.onTabPressed: event => {
                    if (index === app.days.length - 1 && entryTools.visible)
                        entryTools.focusStep(-60, true)
                    else event.accepted = false
                }
                HoverHandler { cursorShape: Qt.PointingHandCursor }
                background: Rectangle {
                    color: entry.down ? "#f3d7c4" : entry.current ? app.tint
                         : entry.hovered ? "#f1e9db" : "transparent"
                    border.width: entry.visualFocus ? 2 : 0
                    border.color: app.rust
                }
                contentItem: Item {
                    Cut {
                        visible: entry.current
                        motif: "ring"; x: 0
                        anchors.verticalCenter: parent.verticalCenter
                        width: 52; height: 44
                    }
                    Ink {
                        x: 0; width: 52; height: parent.height
                        horizontalAlignment: Text.AlignHCenter
                        font.family: app.serif
                        font.weight: Font.Bold
                        font.pixelSize: 25
                        text: entry.d
                    }
                    Ink {
                        x: 54; height: parent.height
                        text: app.dow(entry.d)
                        font.pixelSize: 14
                        color: app.sub
                    }
                    LedgerLine {
                        width: parent.width; height: weekBook.row
                        date: entry.d
                        phone: entry.doubleLine && app.callFirst
                    }
                    Fine {
                        x: app.narrow ? 82 : 91
                        width: parent.width - x - 24
                        visible: entry.doubleLine
                        y: weekBook.row
                    }
                    LedgerLine {
                        visible: entry.doubleLine
                        y: weekBook.row
                        width: parent.width; height: weekBook.row
                        date: entry.d
                        phone: entry.doubleLine && !app.callFirst
                    }
                    Cut {
                        width: 13; height: 16; motif: "arrow"
                        stroke: entry.current || entry.hovered ? app.rust : "#958979"
                        anchors.right: parent.right
                        anchors.rightMargin: 4
                        anchors.verticalCenter: parent.verticalCenter
                    }
                    Fine {
                        y: parent.height-1
                        color: entry.index === 2 || entry.index === 5 ? "#ad9f88" : app.rule
                    }
                }
            }
        }
    }

    component Nudge: PaperButton {
        required property int minutes
        width: (parent.width-21)/4
        height: parent.height
        typeSize: app.narrow ? 14 : 15
        text: (minutes < 0 ? "− " : "+ ") + (Math.abs(minutes) === 60 ? "1시간" : "30분")
        enabled: {
            const t = (app.editing ? app.targetTime : app.starts[app.day]) + minutes
            return t >= 0 && t <= 1380
        }
        onClicked: app.shift(minutes, visualFocus)
    }

    component TimeTools: Row {
        spacing: 7
        height: 44
        function focusStep(n, keyboard) {
            const item = n === -60 ? backHour : n === -30 ? backHalf : n === 60 ? aheadHour : aheadHalf
            const next = item.enabled ? item : aheadHalf.enabled ? aheadHalf : backHalf
            next.forceActiveFocus(keyboard ? Qt.TabFocusReason : Qt.OtherFocusReason)
        }
        Nudge { id: backHour; minutes: -60 }
        Nudge { id: backHalf; minutes: -30 }
        Nudge { id: aheadHalf; minutes: 30 }
        Nudge { id: aheadHour; minutes: 60 }
    }

    component Memo: Item {
        id: memo
        property string heading
        property string first
        property string second
        property bool marked: false
        Cut {
            motif: memo.marked ? "check" : "pencil"
            width: 21; height: 21
            x: 0; y: 4
        }
        Ink {
            x: 30; height: 26; color: app.rust
            font.weight: Font.Bold
            text: memo.heading
        }
        Fine { y: 39 }
        Ink {
            x: 3; y: 39
            height: (parent.height-40)/2
            text: memo.first
            font.pixelSize: app.narrow ? 16 : 17
            font.family: app.serif
            font.weight: Font.DemiBold
        }
        Fine { y: 39+(parent.height-40)/2 }
        Ink {
            x: 3; y: 39+(parent.height-40)/2
            height: (parent.height-40)/2
            text: memo.second
            font.pixelSize: app.narrow ? 15 : 16
            font.family: app.serif
            color: app.sub
        }
        Fine { y: parent.height-1 }
    }

    Item {
        id: page
        x: app.spine + app.margin
        width: app.width - x - app.margin
        height: app.height
        Item {
            id: dateHeading
            width: parent.width
            height: app.head
            Row {
                y: app.low ? 19 : 27
                spacing: 10
                Rectangle {
                    width: 23; height: 2; color: app.coral
                    anchors.verticalCenter: parent.verticalCenter
                }
                Ink {
                    color: app.rust; font.pixelSize: 14; font.weight: Font.Bold
                    text: app.editing ? "녹음 시간 변경안" : app.aside ? "변경 전 일정"
                        : app.day === 4 ? "어제" : app.day === 6 ? "내일"
                        : app.day === 8 ? "이번 주" : "다음 주"
                }
            }
            Ink {
                id: monthDay
                y: app.low ? 41 : 49
                text: "1월 " + app.day + "일"
                font.family: app.serif
                font.pixelSize: app.narrow ? 35 : 39
                font.weight: Font.Bold
            }
            Ink {
                x: monthDay.width + 12
                anchors.baseline: monthDay.baseline
                text: app.dow(app.day) + "요일"
                font.family: app.serif
                font.weight: Font.DemiBold
                font.pixelSize: app.narrow ? 20 : 23
            }
            Cut {
                anchors.right: parent.right
                anchors.verticalCenter: parent.verticalCenter
                width: app.low ? 136 : 152
                height: width * .818
                motif: "mic"
            }
            Fine { y: parent.height-1; color: app.ink }
        }

        Item {
            id: body
            y: app.head
            width: parent.width
            height: parent.height - y - app.foot

            // The day view always reads the committed list, even with an edit set aside.
            Item {
                id: daily
                anchors.fill: parent
                visible: !app.editing && !(app.day === 11 && app.booked)
                readonly property bool eleven: app.day === 11
                readonly property bool summary: app.day === app.lastOrigin && !app.aside
                readonly property int ruleY: app.low ? 162 : 181

                Ink {
                    y: app.low ? 19 : 25
                    text: app.book
                    font.family: app.serif
                    font.pixelSize: app.narrow ? 21 : 23
                    font.weight: Font.Bold
                }
                Ink {
                    visible: !daily.eleven
                    y: app.low ? 26 : 33
                    anchors.right: parent.right
                    color: app.sub
                    text: "1월 4일–15일  ·  월·수·금"
                    font.pixelSize: 14
                }
                PaperButton {
                    anchors.right: parent.right
                    y: app.low ? 18 : 24
                    width: 98; height: 38
                    visible: daily.eleven && !app.aside
                    typeSize: 14
                    text: "시간 변경"
                    onClicked: app.shift(0)
                }
                Ink {
                    y: app.low ? 53 : 63
                    text: app.interval(app.starts[app.day], 60)
                    font.weight: Font.DemiBold
                    font.pixelSize: app.narrow ? 32 : 36
                }
                Row {
                    y: app.low ? 111 : 125
                    spacing: 8
                    Cut {
                        motif: app.day === 8 ? "people" : "home"
                        width: 18; height: 18
                        stroke: app.sub
                        anchors.verticalCenter: parent.verticalCenter
                    }
                    Ink {
                        text: app.place(app.day) + "    ·    1시간"
                        font.pixelSize: 16
                        color: app.sub
                    }
                }
                Fine { y: daily.ruleY }

                Item {
                    y: daily.ruleY + (app.low ? 26 : 33)
                    width: parent.width
                    height: parent.height - y
                    visible: !daily.eleven
                    Ink {
                        visible: !app.aside
                        text: app.day === 4 ? "마친 녹음" : app.day === 8 ? "따로 잡은 약속" : "녹음 시간 옮기기"
                        font.weight: Font.Bold
                        font.pixelSize: 17
                    }
                    Ink {
                        anchors.right: parent.right
                        visible: !app.aside && app.movable(app.day)
                        text: "변경 전 미리보기"
                        color: app.sub
                        font.pixelSize: 13
                        y: 4
                    }
                    TimeTools {
                        id: entryTools
                        width: parent.width
                        y: 43; height: app.low ? 45 : 48
                        visible: !app.aside && app.movable(app.day)
                    }
                    Ink {
                        visible: !app.aside && !app.movable(app.day)
                        y: 44
                        text: app.day === 4 ? "첫 낭독을 15:00에 마쳤어요." : "두 사람이 함께 읽는 날이에요."
                        color: app.sub
                        font.pixelSize: 16
                    }
                    Ink {
                        visible: app.aside
                        text: app.origin + "일에 시작한 변경안이 있어요."
                        font.weight: Font.DemiBold
                        font.pixelSize: 16
                    }
                    PaperButton {
                        visible: app.aside
                        text: app.origin + "일 변경안으로 돌아가기"
                        y: 43; height: 46
                        width: parent.width
                        onClicked: app.selectDay(app.origin,false)
                    }
                    Memo {
                        y: parent.height - height - (app.low ? 15 : 22)
                        width: parent.width; height: app.low ? 131 : 145
                        marked: daily.summary
                        heading: daily.summary ? "집 녹음 " + app.latest.length + "회 변경 완료" : "녹음 메모"
                        first: daily.summary ? app.latest.join("·") + "일    " + app.interval(app.lastTime,60)
                                             : "아랫집 공사, 오후 3시까지."
                        second: daily.summary ? app.days.filter(d => !app.latest.includes(d)).join("·") + "일 녹음은 그대로예요."
                                              : "8일은 소리숲 스튜디오에서 함께 읽기."
                    }
                }


                Item {
                    id: offered
                    visible: daily.eleven
                    width: parent.width
                    y: daily.ruleY + (app.low ? 20 : 27)
                    height: parent.height - y
                    readonly property int slot: app.low ? 62 : 70
                    Ink {
                        text: app.phoneTitle
                        font.family: app.serif
                        font.pixelSize: 21
                        font.weight: Font.Bold
                    }
                    Ink {
                        y: 38
                        text: "편집자가 제안한 시간    ·    30분, 한 번만"
                        color: app.sub
                        font.pixelSize: 14
                    }
                    Repeater {
                        model: app.proposals
                        delegate: AbstractButton {
                            id: option
                            required property int index
                            required property int modelData
                            readonly property bool busy: app.overlaps(app.starts[11], modelData)
                            readonly property bool picked: app.choice === modelData && !busy
                            y: (app.low ? 80 : 92) + (offered.slot + 11)*index
                            width: parent.width
                            height: offered.slot
                            hoverEnabled: true
                            enabled: !busy && !app.aside
                            text: app.interval(modelData,30) + (busy ? " 녹음과 겹침" : " 가능")
                            onClicked: app.choice = modelData
                            Keys.onReturnPressed: click()
                            HoverHandler { cursorShape: option.enabled ? Qt.PointingHandCursor : Qt.ArrowCursor }
                            background: Rectangle {
                                color: option.picked ? app.tint : option.busy ? "#f0ece3"
                                     : option.hovered ? "#fbefdf" : "#fffdf8"
                                radius: 5
                                border.width: option.visualFocus ? 2 : 1
                                border.color: option.picked || option.visualFocus ? app.rust : "#d4c9b8"
                            }
                            contentItem: Item {
                                Rectangle {
                                    x: 17; width: 18; height: 18; radius: 9
                                    anchors.verticalCenter: parent.verticalCenter
                                    color: "transparent"
                                    border.width: 1.5
                                    border.color: option.picked ? app.rust : app.sub
                                    Rectangle {
                                        width: option.busy ? 15 : 10
                                        height: option.busy ? 1.5 : 10
                                        radius: 5
                                        visible: option.busy || option.picked
                                        rotation: option.busy ? -45 : 0
                                        anchors.centerIn: parent
                                        color: option.busy ? app.sub : app.rust
                                    }
                                }
                                Ink {
                                    x: 50; height: parent.height
                                    font.pixelSize: app.narrow ? 18 : 20
                                    font.weight: Font.DemiBold
                                    text: app.interval(option.modelData,30)
                                    color: option.busy ? app.sub : app.ink
                                }
                                Ink {
                                    anchors.right: parent.right
                                    anchors.rightMargin: 18
                                    height: parent.height
                                    text: option.busy ? "녹음과 겹침" : option.picked ? "선택함" : "가능"
                                    font.pixelSize: 14
                                    color: option.busy ? app.sub : app.rust
                                }
                            }
                        }
                    }
                    PaperButton {
                        visible: !app.aside
                        solid: true
                        text: app.choice < 0 ? "통화 일정 추가" : app.clock(app.choice) + " 통화 한 번 추가"
                        enabled: app.choice >= 0 && !app.overlaps(app.starts[11], app.choice)
                        width: parent.width
                        height: 48
                        y: (app.low ? 80 : 92) + (offered.slot+11)*2 + 10
                        onClicked: app.bookCall()
                    }
                    PaperButton {
                        visible: app.aside
                        text: app.origin + "일 변경안으로 돌아가기"
                        width: parent.width; height: 48
                        y: (app.low ? 80 : 92) + (offered.slot+11)*2 + 10
                        onClicked: app.selectDay(app.origin, false)
                    }
                    Ink {
                        anchors.horizontalCenter: parent.horizontalCenter
                        anchors.bottom: parent.bottom
                        color: app.sub
                        font.pixelSize: 14
                        text: app.aside ? "변경 전 일정이에요. 녹음 시간을 먼저 확정하세요."
                            : app.choice < 0 ? "겹치지 않는 시간을 골라 주세요."
                            : app.choice + 30 === app.starts[11] ? "통화가 끝나면 바로 녹음이 시작돼요."
                            : app.starts[11]+60 === app.choice ? "녹음이 끝나면 바로 통화가 시작돼요."
                            : "선택한 시간은 녹음과 겹치지 않아요."
                    }
                }
            }

            Item {
                id: sequence
                anchors.fill: parent
                visible: app.day === 11 && app.booked && !app.editing
                readonly property int segment: app.low ? 146 : 161
                Repeater {
                    model: 2
                    delegate: Item {
                        id: run
                        required property int index
                        readonly property bool phone: index === 0 ? app.callFirst : !app.callFirst
                        y: index * sequence.segment
                        width: parent.width; height: sequence.segment
                        Ink {
                            x: 0; y: 25; width: 34
                            horizontalAlignment: Text.AlignHCenter
                            text: "0" + (run.index+1)
                            font.family: app.serif; font.pixelSize: 19; font.weight: Font.Bold
                            color: app.rust
                        }
                        Cut { x: 2; y: 53; width: 30; height: 6; motif: "line" }
                        Ink {
                            x: 54; y: 17
                            text: app.interval(run.phone ? app.callTime : app.starts[11], run.phone ? 30 : 60)
                            font.pixelSize: app.narrow ? 24 : 27
                            font.weight: Font.DemiBold
                        }
                        Ink {
                            x: 54; y: 62
                            text: run.phone ? app.phoneTitle : app.book
                            font.family: app.serif
                            font.weight: Font.Bold
                            font.pixelSize: 19
                        }
                        Ink {
                            x: 54; y: 98
                            text: run.phone ? "편집자    ·    30분" : "집 녹음실    ·    1시간"
                            color: app.sub
                            font.pixelSize: 15
                        }
                        PaperButton {
                            visible: !app.aside && !app.removing
                            anchors.right: parent.right; y: 62
                            width: 94; height: 39; typeSize: 14
                            text: run.phone ? "통화 삭제" : "시간 변경"
                            onClicked: {
                                if (run.phone) app.removing = true
                                else app.shift(0)
                            }
                        }
                        Fine { y: parent.height-1 }
                    }
                }
                Memo {
                    visible: !app.removing && !app.aside
                    width: parent.width; height: app.low ? 132 : 142
                    y: parent.height - height - (app.low ? 20 : 30)
                    marked: true
                    heading: "11일 일정 두 건"
                    first: app.callFirst ? "편집자와 통화하고, 이어서 낭독." : "낭독을 마치고, 편집자와 통화."
                    second: app.gap === 0 ? "두 일정은 빈틈 없이 이어져요."
                          : "두 일정 사이에 " + app.gap + "분이 비어요."
                }
                Item {
                    visible: app.removing
                    y: sequence.segment*2 + 34
                    width: parent.width; height: 135
                    Ink { text: "11일 통화만 일정에서 뺄까요?"; font.pixelSize: 18; font.weight: Font.Bold }
                    Ink { text: "녹음 시간은 그대로예요."; y: 37; color: app.sub }
                    PaperButton { y: 85; width: parent.width*.4; text: "취소"; onClicked: app.removing = false }
                    PaperButton {
                        y: 85; anchors.right: parent.right
                        width: parent.width*.6 - 10
                        text: "통화 일정 삭제"; solid: true
                        onClicked: app.removeCall()
                    }
                }
                PaperButton {
                    visible: app.aside
                    y: sequence.segment*2 + 47
                    text: app.origin + "일 변경안으로 돌아가기"
                    width: parent.width
                    onClicked: app.selectDay(app.origin,false)
                }
            }

            Item {
                id: review
                anchors.fill: parent
                visible: app.editing
                readonly property int scopeY: app.low ? 111 : 120
                readonly property int tableY: scopeY + 55
                readonly property int column: app.narrow ? 74 : 89
                readonly property int resultX: width - (app.narrow ? 128 : 142)
                readonly property int labelHeight: 32
                readonly property real row: (height-tableY-labelHeight-89) / 6
                Ink {
                    y: 6
                    font.weight: Font.Bold
                    font.pixelSize: app.narrow ? 26 : 29
                    text: app.interval(app.targetTime,60)
                }
                Ink {
                    y: 15; anchors.right: parent.right
                    text: app.book + "  ·  집 녹음실"
                    font.pixelSize: app.narrow ? 13 : 14
                    color: app.sub
                }
                TimeTools {
                    id: reviewTools
                    y: app.low ? 55 : 62
                    height: app.low ? 42 : 44
                    width: parent.width
                }
                PaperButton {
                    y: review.scopeY; height: 41
                    width: parent.width * .33
                    text: app.origin + "일만"
                    chosen: !app.following
                    onClicked: app.following = false
                }
                PaperButton {
                    y: review.scopeY; height: 41
                    width: parent.width * .67 - 8
                    anchors.right: parent.right
                    text: app.origin + "일부터 집 녹음 모두"
                    chosen: app.following
                    onClicked: app.following = true
                }
                Item {
                    y: review.tableY
                    width: parent.width; height: review.labelHeight
                    Ink { x: 3; height: parent.height; font.pixelSize: 13; text: "날짜"; color: app.sub }
                    Ink { x: review.column; height: parent.height; font.pixelSize: 13; text: "현재"; color: app.sub }
                    Ink { x: review.resultX; height: parent.height; font.pixelSize: 13; text: "변경 후"; color: app.sub }
                    Fine { y: parent.height-1; color: "#a69a85" }
                }
                Repeater {
                    model: app.days
                    delegate: Item {
                        id: comparison
                        required property int index
                        required property int modelData
                        readonly property bool active: app.changes.includes(modelData)
                        y: review.tableY + review.labelHeight + index*review.row
                        width: parent.width; height: review.row
                        Ink {
                            x: 3; height: parent.height
                            text: comparison.modelData + "일 " + app.dow(comparison.modelData)
                            font.pixelSize: 15
                            color: comparison.active ? app.ink : app.sub
                        }
                        Ink {
                            x: review.column; height: parent.height
                            text: app.interval(app.starts[comparison.modelData],60)
                            font.pixelSize: app.narrow ? 15 : 16
                            color: comparison.active ? app.ink : app.sub
                        }
                        Ink {
                            x: review.resultX - 37; height: parent.height
                            text: "→"
                            visible: comparison.active
                            color: app.rust
                            font.pixelSize: 17
                        }
                        Ink {
                            x: review.resultX; height: parent.height
                            font.weight: comparison.active ? Font.Bold : Font.Medium
                            font.pixelSize: comparison.active ? (app.narrow ? 15 : 16) : 14
                            color: comparison.active ? app.ink : app.sub
                            text: comparison.active ? app.interval(app.targetTime,60) : app.stays(comparison.modelData)
                        }
                        Fine { y: parent.height-1 }
                    }
                }
                Ink {
                    y: parent.height-89
                    height: 40
                    text: app.clash ? "11일 " + app.interval(app.callTime,30) + " 통화와 겹쳐요."
                        : app.booked ? "11일 통화 " + app.interval(app.callTime,30) + " 유지"
                        : "장소와 녹음 길이는 그대로예요."
                    color: app.clash ? app.rust : app.sub
                    font.pixelSize: 14
                }
                PaperButton {
                    y: parent.height-height
                    width: parent.width*.31
                    height: 47
                    text: "취소"
                    onClicked: app.cancelChange()
                }
                PaperButton {
                    anchors.right: parent.right
                    y: parent.height-height
                    width: parent.width*.69 - 11
                    height: 47
                    solid: true
                    enabled: app.changes.length > 0 && !app.clash
                    text: app.clash ? "다른 시간 선택 필요" : !app.changes.length ? "변경 없음"
                        : "집 녹음 " + app.changes.length + "회 변경"
                    onClicked: app.applyChange()
                }
            }
        }
    }
}
