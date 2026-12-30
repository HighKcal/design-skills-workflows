pragma ComponentBehavior: Bound
import QtQuick
import QtQuick.Controls.Basic

ApplicationWindow {
    id: studio
    visible: true
    title: "막간 · 유리 정원"
    width: 1120
    height: 760
    minimumWidth: 960
    minimumHeight: 680
    color: "#ab9378"

    // A snapshot contains only appointments. Visiting a page never enters the history.
    readonly property var dates: [4, 6, 8, 11, 13, 15]
    readonly property string story: "유리 정원 낭독"
    readonly property string callTitle: "표지 문구 통화"
    readonly property int monday: 3
    property var journal: ({
        past: [{ starts: [840, 840, 600, 840, 840, 840], call: 0, note: "" }],
        future: []
    })
    readonly property var saved: journal.past[journal.past.length - 1]
    readonly property int booked: saved.call
    property int page: 1
    readonly property int day: dates[page]
    readonly property int start: saved.starts[page]
    readonly property bool callPage: page === monday
    readonly property bool canUndo: !draft && journal.past.length > 1
    readonly property bool canRedo: !draft && journal.future.length > 0
    readonly property string nextNote: canRedo ? journal.future[0].note : ""

    function weekday(i) { return "월수금"[i % 3] }
    function place(i) { return i === 2 ? "소리숲 스튜디오" : "집 녹음실" }
    function home(i) { return i === 1 || (i >= monday && i < dates.length) }
    function time(t) { return (t < 600 ? "0" : "") + Math.floor(t / 60) + (t % 60 ? ":30" : ":00") }
    function span(t, length = 60) { return time(t) + " – " + time(t + length) }
    function overlaps(t, phone) { return phone > 0 && phone < t + 60 && t < phone + 30 }
    function duration(minutes) {
        return (minutes >= 60 ? Math.floor(minutes / 60) + "시간" : "") +
               (minutes % 60 ? "30분" : "")
    }
    function gapText(minutes) {
        return minutes % 60 ? minutes + "분" : duration(minutes)
    }
    function space(t, phone) {
        if (overlaps(t, phone)) return "녹음과 겹침"
        const first = t < phone
        const gap = first ? phone - t - 60 : t - phone - 30
        const rest = gap ? gapText(gap) + " 뒤 " : "바로 "
        return first ? "녹음 후 " + rest + "통화" : "통화 후 " + rest + "녹음"
    }

    function commit(starts, call, note) {
        const next = { starts, call, note }
        journal = { past: journal.past.concat([next]), future: [] }
        settle()
    }
    function history(forward) {
        if (!(forward ? canRedo : canUndo)) return
        // Finish a held Space on the old command before swapping its target.
        settle()
        const a = journal.past, b = journal.future
        journal = forward ? { past: a.concat(b[0]), future: b.slice(1) }
                          : { past: a.slice(0, -1), future: [saved].concat(b) }
    }
    function setCall(t) {
        if (draft || !callPage) return
        if (t === 0 ? !booked : (booked || (t !== 870 && t !== 930) || overlaps(start, t))) return
        commit(saved.starts, t, "11일 " + time(t || booked) + (t ? " 통화 추가" : " 통화 삭제"))
    }

    // A draft is attached to its starting page. Reading a neighbour leaves it intact.
    property int origin: -1
    property bool group: false
    property bool align: false
    property int delta: 60
    readonly property bool draft: origin >= 0
    readonly property bool editing: draft && page === origin
    readonly property bool mixed: group && draft &&
        saved.starts.some((t, i) => i > origin && home(i) && t !== saved.starts[origin])
    readonly property int anchorStart: draft ? saved.starts[origin] + delta : 0
    readonly property var proposed: saved.starts.map((t, i) =>
        !included(i) ? t : mixed && align ? anchorStart : t + delta)
    readonly property int count: proposed.filter((t, i) => t !== saved.starts[i]).length
    readonly property bool conflict: overlaps(proposed[monday], booked)
    readonly property bool inRange: proposed.every((t, i) => !home(i) || (t >= 780 && t <= 1020))
    readonly property bool ready: editing && inRange && !conflict && count > 0
    function included(i) { return draft && (i === origin || (group && i > origin && home(i))) }
    function begin() {
        if (draft || !home(page)) return
        group = page === 1
        align = false
        delta = start > 960 ? -60 : 60
        origin = page
        settle()
    }
    function finish(apply) {
        if (!draft || (apply && !ready)) return
        const result = proposed
        const note = count === 1 ? dates[result.findIndex((t, i) => t !== saved.starts[i])] + "일 녹음 변경"
                                 : "집 녹음 " + count + "회 변경"
        origin = -1
        if (apply) commit(result, booked, note)
        else settle()
    }
    function visit(i) {
        if (i < 0 || i >= dates.length) return
        page = i
    }
    function settle() { restPoint.forceActiveFocus(Qt.OtherFocusReason) }
    function detailFocus() {
        const target = editing ? rangeOptions.itemAt(0) : editPage.visible ? editPage : toCall
        target.forceActiveFocus(Qt.TabFocusReason)
    }
    function turn(step) {
        const target = page + step
        if (target < 0 || target >= dates.length) return
        visit(target)
        days.itemAt(target).forceActiveFocus(Qt.TabFocusReason)
    }

    Shortcut { sequence: "Ctrl+Z"; enabled: studio.canUndo; onActivated: studio.history(false) }
    Shortcut { sequences: ["Ctrl+Shift+Z", "Ctrl+Y"]; enabled: studio.canRedo; onActivated: studio.history(true) }
    Shortcut { sequence: "Escape"; enabled: studio.draft; onActivated: studio.finish(false) }
    Shortcut { sequence: "Left"; onActivated: studio.turn(-1) }
    Shortcut { sequence: "Right"; onActivated: studio.turn(1) }

    readonly property color ink: "#26261f"
    readonly property color minor: "#675f4e"
    readonly property color accent: "#b33617"
    readonly property color pencil: "#e04c22"
    readonly property color sage: "#445549"
    readonly property color line: "#d7cbb4"
    readonly property color rule: "#9f957f"
    readonly property color paper: "#fcf7e9"
    readonly property color warm: "#f6efdd"
    readonly property color selection: "#f8e0c9"
    readonly property string sans: "Noto Sans CJK KR"
    readonly property string serif: "Noto Serif CJK KR"
    property bool large: false
    Shortcut { sequences: ["Ctrl++", "Ctrl+="]; onActivated: studio.large = true }
    Shortcut { sequences: ["Ctrl+-", "Ctrl+0"]; onActivated: studio.large = false }
    readonly property bool tight: pages.width < 1010
    readonly property bool low: pages.height < 700
    readonly property int inset: Math.round(pages.width * .034)
    readonly property int cap: low ? 75 : 88

    component Type: Text {
        property bool literary: false
        property int px: 16
        property bool emph: false
        font.family: literary ? studio.serif : studio.sans
        font.weight: emph ? Font.Bold : Font.Medium
        font.pixelSize: px + (studio.large ? 3 : 0)
        color: studio.ink
        textFormat: Text.PlainText
        renderType: Text.NativeRendering
        verticalAlignment: Text.AlignVCenter
    }
    component Rule: Rectangle { width: parent.width; height: 1; color: studio.line }
    component Touch: AbstractButton {
        id: surface
        hoverEnabled: true
        focusPolicy: Qt.StrongFocus
        Accessible.name: text
        background: Item {}
        contentItem: Item {}
        Keys.onReturnPressed: (e) => { if (!e.isAutoRepeat) click() }
        Keys.onEnterPressed: (e) => { if (!e.isAutoRepeat) click() }
        HoverHandler { cursorShape: surface.enabled ? Qt.PointingHandCursor : Qt.ArrowCursor }
        Rectangle {
            anchors.fill: parent
            anchors.margins: -2
            radius: 4
            color: "transparent"
            border.width: 2
            border.color: "#235f83"
            visible: surface.visualFocus
            z: 10
        }
    }
    component Command: Touch {
        id: action
        property bool solid: false
        property bool red: false
        property bool plain: false
        property string mark: ""
        property int px: 15
        readonly property color tone: !enabled ? "#807765" : solid ? studio.paper :
                                      red ? studio.accent : studio.ink
        height: 44
        width: label.implicitWidth + (mark ? 48 : 28)
        background: Rectangle {
            color: !action.enabled ? (action.plain ? "transparent" : "#e6dfcd")
                   : action.solid ? (action.down ? "#181813" : action.hovered ? studio.sage : studio.ink)
                   : action.down ? "#e0cfb3" : action.hovered ? "#efe2cc" : "transparent"
            radius: 5
            border.width: action.plain || action.solid || !action.enabled ? 0 : 1
            border.color: action.red ? "#c47a55" : studio.rule
        }
        contentItem: Item {
            Row {
                anchors.centerIn: parent
                spacing: 7
                Mark {
                    kind: action.mark
                    width: 18; height: 18
                    anchors.verticalCenter: parent.verticalCenter
                    tone: action.tone
                    visible: action.mark !== ""
                }
                Type {
                    id: label
                    anchors.verticalCenter: parent.verticalCenter
                    text: action.text
                    px: action.px
                    emph: true
                    color: action.tone
                }
            }
        }
    }

    component Plate: Canvas {
        id: block
        property real unitX: 24
        property real unitY: 24
        property color tone: studio.ink
        property string kind: ""
        property var ctx
        onKindChanged: requestPaint()
        onToneChanged: requestPaint()
        onVisibleChanged: if (visible) requestPaint()
        onWidthChanged: requestPaint()
        onHeightChanged: requestPaint()
        function path(points, stroke, thickness = 1.7, fill = "") {
            const c = ctx
            c.beginPath()
            c.moveTo(points[0], points[1])
            for (let j = 2; j < points.length;) {
                const p = points[j++]
                if (typeof p !== "number") {
                    if (p.length === 4) c.quadraticCurveTo(p[0],p[1],p[2],p[3])
                    else c.bezierCurveTo(p[0],p[1],p[2],p[3],p[4],p[5])
                } else c.lineTo(p, points[j++])
            }
            if (fill) { c.fillStyle = fill; c.fill() }
            if (thickness) { c.strokeStyle = stroke; c.lineWidth = thickness; c.stroke() }
        }
        function oval(x,y,rx,ry,stroke,thickness = 1.7,fill = "") {
            const u = rx*.5523, v = ry*.5523
            path([x+rx,y, [x+rx,y+v,x+u,y+ry,x,y+ry], [x-u,y+ry,x-rx,y+v,x-rx,y],
                  [x-rx,y-v,x-u,y-ry,x,y-ry], [x+u,y-ry,x+rx,y-v,x+rx,y]],stroke,thickness,fill)
        }
        function draw() {}
        onPaint: {
            ctx = getContext("2d")
            ctx.reset()
            ctx.clearRect(0,0,width,height)
            ctx.save()
            ctx.scale(width / unitX, height / unitY)
            ctx.lineCap = "round"
            ctx.lineJoin = "round"
            draw()
            ctx.restore()
        }
    }

    component Mark: Plate {
        function draw() {
            switch (kind) {
            case "home":
                path([2,11,12,2,22,11],tone)
                path([5,9,5,21,10,21,10,15,14,15,14,21,19,21,19,9],tone)
                break
            case "studio":
                path([7.6,11, 7.6,7, [7.6,1,16.4,1,16.4,7],16.4,11,[16.4,17,7.6,17,7.6,11]],tone)
                path([3.5,10, [3.5,21,20.5,21,20.5,10]],tone)
                path([12,18.5,12,22,8,22,16,22],tone)
                break
            case "phone":
                path([4,2.8,8.1,2.8,10,8.2,7.4,10.5,[9,14.5,14,16.6],16.2,14,21.3,16,
                      21.3,20,[21.1,23,12.8,21,7.9,16.1],[2.5,10.8,1.5,3,4,2.8]],tone)
                break
            case "sun":
                oval(12,12,5,5,tone)
                for (let k = 0; k < 8; k++) {
                    const a = Math.PI * k / 4, x = Math.cos(a), y = Math.sin(a)
                    path([12+8*x,12+8*y,12+10.8*x,12+10.8*y],tone,1.55)
                }
                break
            case "check": path([3,12,9,18,21,5],tone,2.3); break
            case "undo":
            case "redo":
                if (kind === "redo") { ctx.translate(24,0); ctx.scale(-1,1) }
                path([8,3.5,3,8.5,8,13.5],tone)
                path([3,8.5,15,8.5,[23,8.5,23,20,15,20],9,20],tone)
                break
            case "right": path([9,5,16,12,9,19],tone,1.9); break
            case "pen":
                path([3,21,4.4,15.6,17,3,[18,2,19,2,21,5],[22,6,20,7.5],8,19.8,3,21],tone)
                path([14,6,18,10],tone)
                break
            case "bin":
                path([3,6,21,6,15,6,15,3,9,3,9,6],tone)
                path([5,6,6.5,21,17.5,21,19,6],tone)
                path([10,10,10,17],tone)
                path([14,10,14,17],tone)
                break
            case "circle":
                path([19,2,[7,-.2,2,6,1,13],[0,25,18,25,22,16],[27,5,15,-1,7,5]],tone,.95)
                path([8,21,[16,25,22,18,22.4,15]],tone,.45)
                break
            case "arrow":
                path([2,12,21,12,15,6,21,12,15,18],tone,1.7)
                break
            case "brand":
                path([12,21, [9,17.2,4,17,1.5,17],1.5,8,[5,8,9,10,12,14],
                      [15,10,19,8,22.5,8],22.5,17,[17,17,14,19,12,21]],tone,1.5)
                path([4.3,12.5, [9,13,12,17], [15,13,19.7,12.5]],studio.sage,1)
                path([8.6,7,8.6,4.8],studio.pencil,1.8)
                path([12,9.7,12,1.2],studio.pencil,2.0)
                path([15.4,7,15.4,3.2],studio.pencil,1.8)
                break
            }
        }
    }
    component Underline: Plate {
        unitX: 120
        unitY: 7
        height: 7
        function draw() {
            path([2,5.5,[27,1,66,1.4,118,3.8]],studio.pencil,1.8)
            path([10,6.3,[55,3.4,70,2.2,104,5.1]],studio.pencil,.9)
        }
    }

    component Paper: Rectangle {
        color: studio.paper
        Rectangle {
            anchors.fill: parent
            anchors.topMargin: 1
            anchors.bottomMargin: 1
            opacity: .38
            gradient: Gradient {
                orientation: Gradient.Horizontal
                GradientStop { position: 0; color: "#f2e6ce" }
                GradientStop { position: .07; color: "#fcf6e7" }
                GradientStop { position: .47; color: "#faf4e2" }
                GradientStop { position: .494; color: "#e6d6b8" }
                GradientStop { position: .499; color: "#a68e70" }
                GradientStop { position: .502; color: "#d0b891" }
                GradientStop { position: .53; color: "#fffbed" }
                GradientStop { position: .98; color: "#fffaee" }
                GradientStop { position: 1; color: "#f3e8d1" }
            }
        }
        Canvas {
            anchors.fill: parent
            onPaint: {
                const c = getContext("2d")
                c.reset()
                let state = 489
                function next() { state = state * 16807 % 2147483647; return state / 2147483647 }
                c.fillStyle = "#887043"
                for (let i = 0; i < width * height / 32; i++) {
                    c.globalAlpha = next() * .085
                    c.fillRect(Math.floor(next()*width), Math.floor(next()*height), i%7 ? 1 : 2, 1)
                }
            }
        }
    }

    Rectangle {
        id: cover
        anchors.centerIn: parent
        width: Math.min(studio.width - 10, 1320)
        height: Math.min(studio.height - 10, 870)
        color: "#534b39"
        radius: 9
        Rectangle {
            anchors.fill: parent
            anchors.margins: 5
            color: "#d6c6a7"; radius: 5
            border.width: 1
            border.color: "#847558"
        }
        Paper {
            id: pages
            anchors.fill: parent
            anchors.margins: 8
            anchors.bottomMargin: 11
            radius: 4
        }
    }

    Item {
        id: ledger
        x: cover.x + pages.x + studio.inset
        y: cover.y + pages.y
        height: pages.height
        width: Math.floor(pages.width / 2) - 2 * studio.inset
        readonly property int historyHeight: studio.low ? 62 : 74
        readonly property int weekHeight: studio.low ? 38 : 46
        readonly property int extra: studio.low ? 28 : 32
        readonly property int rowsTop: studio.cap + (studio.low ? 49 : 62)
        readonly property real pitch: (height - historyHeight - rowsTop - weekHeight*2 - extra) / 6
        function at(i) {
            return Math.round(rowsTop + weekHeight + pitch*i +
                              (i >= 3 ? weekHeight : 0) + (i > 3 ? extra : 0))
        }

        Item {
            width: parent.width; height: studio.cap
            Mark {
                id: logo
                kind: "brand"
                width: 38; height: width
                anchors.verticalCenter: parent.verticalCenter
            }
            Type {
                id: nameplate
                x: 46; height: parent.height
                text: "막간"; literary: true; emph: true; px: 34
            }
            Rule {
                x: nameplate.x + nameplate.width + 18; y: (parent.height - height) / 2
                color: studio.rule
                width: 1; height: 24
            }
            Type {
                x: nameplate.x + nameplate.width + 36; height: parent.height
                text: "2027년 1월"; literary: true; px: 21; emph: true
            }
            Mark {
                x: today.x - 26; y: (parent.height - height) / 2
                width: 19; height: width
                kind: "sun"; tone: studio.pencil
            }
            Type {
                id: today
                anchors.right: parent.right; height: parent.height
                text: studio.tight ? "오늘 5일 화" : "오늘 5일 화요일"
                px: 15
            }
        }
        Rule { y: studio.cap; color: studio.ink }
        Type {
            y: studio.cap + 7
            height: ledger.rowsTop - studio.cap
            text: studio.story; literary: true; emph: true; px: 24
        }
        Type {
            y: studio.cap + 8
            anchors.right: typeSize.left; anchors.rightMargin: 14
            height: ledger.rowsTop - studio.cap
            text: "녹음 6회" + (studio.booked ? " · 통화 1회" : "")
            px: 14; color: studio.minor
        }
        Command {
            id: typeSize
            objectName: "typeSize"
            y: studio.cap + Math.round((ledger.rowsTop - studio.cap - height) / 2) + 7
            anchors.right: parent.right
            height: 36; width: 56
            text: studio.large ? "가−" : "가+"
            Accessible.name: studio.large ? "기본 글자 크기로" : "글자 크게"
            onClicked: studio.large = !studio.large
        }
        Repeater {
            model: 2
            Item {
                required property int index
                y: ledger.at(index*3) - ledger.weekHeight
                height: ledger.weekHeight
                width: ledger.width
                Type {
                    id: week
                    text: parent.index === 0 ? "이번 주" : "다음 주"
                    height: parent.height; emph: true; px: 15; color: studio.sage
                }
                Rule {
                    x: week.width + 12; width: parent.width - x
                    y: Math.floor(parent.height / 2); color: studio.rule
                }
            }
        }
        Repeater {
            id: days
            model: studio.dates
            Touch {
                id: entry
                required property int index
                required property int modelData
                readonly property int i: index
                readonly property bool current: studio.page === i
                readonly property bool monday: i === studio.monday
                readonly property int call: monday ? studio.booked : 0
                readonly property bool first: call > 0 && call < studio.saved.starts[i]
                readonly property int pad: studio.tight ? 6 : 10
                readonly property int clockX: pad + (studio.tight ? 62 : 76)
                readonly property int placeX: clockX + (studio.tight ? 128 : 145)
                objectName: "day" + modelData
                text: modelData + "일 " + studio.weekday(i) + "요일 · " + studio.story + " " +
                      studio.span(studio.saved.starts[i]) + " " + studio.place(i) +
                      (call ? " · " + studio.callTitle + " " + studio.span(call, 30)
                            : monday ? " · 편집자 통화 제안" : "")
                Accessible.selected: current
                x: -pad; y: ledger.at(i)
                width: ledger.width + pad*2
                height: Math.round(ledger.pitch) + (monday ? ledger.extra : 0)
                onClicked: studio.visit(i)
                Keys.onDownPressed: studio.turn(1)
                Keys.onUpPressed: studio.turn(-1)
                focusPolicy: current || activeFocus ? Qt.StrongFocus : Qt.ClickFocus
                background: Rectangle {
                    color: entry.down ? "#f3d7b8" : entry.current ? studio.selection :
                           entry.hovered ? "#eee6d3" : "transparent"
                    radius: 4
                }
                Rule {
                    x: entry.pad; width: ledger.width
                    visible: entry.i % 3 !== 2
                    y: parent.height - 1
                }
                Mark {
                    x: entry.pad - 2; y: (parent.height - height)/2
                    visible: entry.current
                    width: 40; height: 38; kind: "circle"; tone: studio.pencil
                }
                Type {
                    x: entry.pad; width: 36; height: parent.height
                    horizontalAlignment: Text.AlignHCenter
                    text: (entry.modelData < 10 ? "0" : "") + entry.modelData
                    literary: true; px: 22; emph: true
                }
                Type {
                    x: entry.pad + 40; height: parent.height; text: studio.weekday(entry.i)
                    px: 15; color: studio.minor
                }
                Item {
                    y: Math.round((entry.height - height) / 2
                                + (entry.monday ? (entry.first ? 1 : -1)*ledger.extra / 2 : 0))
                    width: entry.width; height: ledger.extra
                    Type {
                        x: entry.clockX; height: parent.height
                        objectName: "reading" + entry.modelData
                        text: studio.span(studio.saved.starts[entry.i])
                        px: studio.tight ? 16 : 18; emph: true
                    }
                    Mark {
                        x: entry.placeX; y: (parent.height - height)/2
                        width: 17; height: 17; tone: studio.minor
                        kind: entry.i === 2 ? "studio" : "home"
                    }
                    Type {
                        x: entry.placeX + 23; height: parent.height
                        text: studio.place(entry.i)
                        px: studio.tight ? 14 : 15
                    }
                    Type {
                        anchors.right: parent.right; anchors.rightMargin: entry.pad + 20
                        height: parent.height
                        text: studio.origin === entry.i ? "수정 중" :
                              ["마침", "내일", "합독", "", "", ""][entry.i]
                        px: 14; emph: true
                        color: studio.origin === entry.i || entry.i === 1 ? studio.accent : studio.minor
                    }
                }
                Item {
                    visible: entry.monday
                    y: Math.round((entry.height - height) / 2 + (entry.first ? -1 : 1)*ledger.extra/2)
                    width: entry.width; height: ledger.extra
                    Type {
                        objectName: "phone11"
                        x: entry.clockX; height: parent.height
                        text: entry.call ? studio.span(entry.call, 30) : "편집자 제안"
                        px: entry.call ? (studio.tight ? 16 : 18) : 14
                        emph: true; color: studio.accent
                    }
                    Mark {
                        x: entry.placeX; y: (parent.height - height)/2
                        width: 17; height: 17; tone: studio.accent; kind: "phone"
                    }
                    Type {
                        x: entry.placeX + 23; height: parent.height
                        text: entry.call ? studio.callTitle : "통화 시간 고르기"
                        color: studio.accent; px: studio.tight ? 14 : 15
                    }
                }
                Mark {
                    x: entry.width - entry.pad - 15
                    y: (entry.height - height) / 2
                    width: 17; height: width
                    kind: "right"; tone: entry.current ? studio.accent : studio.rule
                }
            }
        }

        Item {
            y: ledger.height - ledger.historyHeight
            height: ledger.historyHeight
            width: parent.width
            Rule { color: studio.ink }
            Type {
                height: parent.height
                objectName: "history"
                text: studio.draft ? studio.dates[studio.origin] + "일 수정안" + (studio.count ? " · 미적용" : " · 변경 없음") :
                      studio.canUndo ? studio.saved.note : studio.canRedo ? "처음 일정" : "매주 월 · 수 · 금"
                color: studio.draft ? studio.accent : studio.minor
                px: studio.tight ? 13 : 14
            }
            Command {
                id: undo
                anchors.right: redo.left; anchors.rightMargin: 3
                anchors.verticalCenter: parent.verticalCenter
                objectName: "undo"
                text: "되돌리기"; plain: true; mark: "undo"
                px: 14; width: 106
                enabled: studio.canUndo
                onClicked: studio.history(false)
                Accessible.name: studio.saved.note + " 되돌리기"
                ToolTip.visible: enabled && (hovered || visualFocus)
                ToolTip.text: studio.saved.note + " 되돌리기  Ctrl+Z"
            }
            Command {
                id: redo
                anchors.right: parent.right
                anchors.verticalCenter: parent.verticalCenter
                objectName: "redo"
                text: "다시 실행"; plain: true; mark: "redo"
                px: 14; width: 106
                enabled: studio.canRedo
                onClicked: studio.history(true)
                Accessible.name: studio.nextNote + " 다시 실행"
                ToolTip.visible: enabled && (hovered || visualFocus)
                ToolTip.text: studio.nextNote + " 다시 실행  Ctrl+Shift+Z"
            }
        }
    }

    // All of the drawings share a small pen palette, including the shadows.
    component Print: Plate {
        readonly property string black: "#373626"
        readonly property string sepia: "#776850"
        readonly property string fog: "#c8bca1"
        readonly property string clay: "#ded2b3"
        readonly property string sheet: "#fffaf0"
        readonly property string green: "#465541"
        readonly property string sage: "#95a183"
        readonly property string pale: "#ced2b7"
        readonly property string red: "#d94826"

        function sprig(x, y, u, v, angle, color) {
            ctx.save()
            ctx.translate(x,y)
            ctx.rotate(angle)
            path([0,0, [-u*.3,-v*.2,-u,-v*.83,0,-v],
                       [u*.75,-v*.67,u*.28,-v*.2,0,0]],black,1.05,color)
            path([0,0, [-u*.1,-v*.38,0,-v*.82]],color === green ? clay : green,.85)
            for (let j=1; j<=3; j++) {
                const p = -v*(.17+.12*j)
                path([0,p,u*.21,p-6],color === green ? clay : green,.75)
            }
            ctx.restore()
        }
        function plant() {
            path([95,159, [95,133,94,77,61,55]],green,2)
            path([92,129,[81,107,53,110,42,83]],green,1.6)
            path([98,150, [107,88,116,60,150,45]],green,1.7)
            path([112,98,[121,96,140,78,152,83]],green,1.5)
            sprig(66,61,26,48,-.84,sage)
            sprig(85,95,22,40,.04,green)
            sprig(78,83,24,47,-1.1,pale)
            sprig(54,101,23,37,-1.31,green)
            sprig(91,126,27,49,-1.22,sage)
            sprig(90,143,23,46,-1.67,pale)
            sprig(125,63,25,47,-.14,sage)
            sprig(138,53,27,44,.79,green)
            sprig(119,73,24,44,1.13,pale)
            sprig(135,88,18,37,1.25,sage)
            sprig(104,119,23,47,.88,green)
            path([96,140,[109,95,99,46,85,39]],sepia,1.4)
            for (const f of [[85,40],[104,61],[91,50],[101,86],[44,84]]) {
                oval(f[0],f[1],3.1,3.8,red,1.1,"#ed6640")
            }
            oval(92,198,51,5,fog,0,clay)
            path([64,155, 73,195,[94,203,114,196],123,155],black,2,clay)
            path([64,154, 72,191,[82,196,106,192],110,154],sheet,0,"#f3ebd6")
            for (let j=0; j<8; j++) path([69+j,165+j*3,75+j,176+j*2],sepia,.85)
            path([60,145, [69,142,112,142,125,145],124,157,[102,161,61,158],60,145],
                 black,1.9,sheet)
            path([61,145, [71,149,106,149,124,145]],sepia,1.05)
            path([62,151, [82,154,103,155,123,151]],red,2)
        }

        function windowPane() {
            oval(228,87,66,66,clay,0,"#f5e3bf")
            path([153,131,153,81,[153,0,290,-5,290,81],290,132],sepia,1.65)
            path([158,132,158,81,[158,6,285,2,285,81],285,132],sepia,.85)
            path([159,80,285,80],sepia,1.2)
            path([221,14,221,124],sepia,1.35)
            path([182,31,221,80,261,31],sepia,1)
            path([185,81,185,120],sepia,1.15)
            path([258,81,258,123],sepia,1.15)
            for (let j=0; j<3; j++) path([239+j*5,52,259+j*5,25],sheet,2)
            for (let j=0; j<3; j++) path([165+j*5,113,183+j*5,89],sheet,1.75)
            path([286,122, [300,98,321,98,314,55]],green,1.38)
            sprig(309,90,22,40,.57,sage)
            sprig(297,106,18,31,-.44,pale)
            sprig(308,93,15,26,-.72,green)
        }
        function microphone(x, y, scale, angle) {
            ctx.save()
            ctx.translate(x,y)
            ctx.scale(scale,scale)
            oval(4,126,58,8,fog,0,clay)
            oval(0,122,46,9,black,2,sepia)
            oval(0,118,46,9,black,1.9,sheet)
            oval(2,118,35,6,sepia,1,clay)
            oval(0,116,12,4,black,1.5,green)
            path([-6,116,-6,64,6,64,6,116,[-1,119,-6,116]],black,1.7,sheet)
            path([2,116,2,72],sepia,3.2)
            path([-10,85,-10,76,10,76,10,85,[0,88,-10,85]],black,2,green)
            path([-49,3,[-49,53,-36,79,1,79],[40,79,50,52,50,3],43,3,
                  [43,46,36,71,0,71],[-33,71,-42,51,-42,3],-49,3],black,2,sheet)
            path([45,20,[44,53,30,72,10,74]],sepia,1.8)
            path([-44,15, [-45,54,-32,66,-15,72]],sepia,1)
            path([-48,12,48,12],black,9)
            ctx.save()
            ctx.rotate(angle)
            path([-37,-20,[-37,-73,37,-73,37,-20],37,19,
                  [37,75,-37,75,-37,19],-37,-20],black,2.8,sheet)
            path([-17,-49,[22,-63,34,-37,34,-17],34,19,
                  [34,49,8,69,-18,48],[12,57,22,43,23,18],23,-24,
                  [21,-44,1,-50,-17,-49]],black,0,"#c6c5a8")
            path([-32,-20,[-32,-66,32,-66,32,-20],32,19,
                  [32,67,-32,67,-32,19],-32,-20],sepia,1.25)
            for (let j=0;j<9;j++) {
                const t = j*7-28, u = Math.abs(t) - 19, len = 27 - Math.max(0,u)*.42
                path([-len,t,[-19,t+1,-8,t+1]],black,4)
                path([len,t,[21,t+1,8,t+1]],black,4)
            }
            for (let j=-3; j<4; j++) {
                const t = j*5.3, stop = 44 - j*j*.74
                path([t,-34,t,-stop],black,2.8)
                path([t,34,t,stop],black,2.8)
            }
            path([-4,-29,-4,30],sepia,1)
            path([4,-29,4,30],sepia,1)
            oval(0,0,7.8,8.6,black,1.3,red)
            oval(-1,-1,3.9,4,sheet,1)
            ctx.restore()
            for (const t of [-46,46]) {
                oval(t,9,8,8,black,2,sheet)
                oval(t,9,3,3,black,1.8,sepia)
            }
            path([45,-44,62,-58],red,2.5)
            path([52,-34,75,-40],red,2.5)
            path([56,-21,65,-20],red,2.2)
            ctx.restore()
        }
        function volume() {
            path([71,227,[154,215,205,250],[269,224,350,215],309,187,81,195],sepia,0,"#d7c8a9")
            path([75,219,120,131,293,124,344,207,[251,211,215,239],
                  [208,243,197,240],[156,220,75,219]],black,2.2,green)
            path([79,215,118,133,293,120,338,202,[245,207,212,235],
                  [204,239,196,235],[140,216,79,215]],black,1.8,clay)
            path([81,210,[141,210,197,231]],sepia,1)
            path([213,230,[275,201,335,199]],sepia,1)
            path([115,121, [151,113,184,121,209,137],[230,116,263,104,298,105],
                  333,196,[272,193,207,229],[142,202,80,205],115,121],black,2.2,sheet)
            path([198,131,[206,153,198,189,197,224],207,229,219,129,209,137],
                  sepia,0,"#eee3cb")
            path([209,137, [206,170,211,201,207,229]],sepia,1.55)
            path([117,126, [145,119,175,125,193,134]],sepia,.9)
            for (let j=0; j<9; j++) {
                const a = 126-j*3.15, b = 136+j*7.3, c = 224+j*1.4, d = 141+j*7.75
                if (j!==3) path([a,b,[146,b-3,175,b+4,j === 2 || j===8 ? 177:190,b+9]],sepia,1.2)
                if (j<4) path([c,d,[243,d-13,269,d-18,292+j*2.5,d-17]],sepia,1.13)
            }
            path([118,156,[140,154,175,159,184,165]],red,2.25)
            path([225,145,[247,132,278,128,288,129]],red,2.2)
            path([228,145,[250,132,263,131,277,130]],red,.9)
            path([143,216,140,240,151,234,160,242,163,219,143,216],red,1.3,red)
            path([147,220,145,233],clay,1)
            path([253,199,[269,172,304,167,298,137]],green,1.7)
            sprig(275,178,16,28,-.76,sage)
            sprig(291,164,15,23,-.58,green)
            sprig(294,159,15,19,1.02,pale)
            sprig(277,178,16,26,1.35,sage)
            sprig(256,195,12,23,-.45,green)
            path([296,145,[304,143,306,136,299,137],[303,127,294,128,294,136],
                  [284,135,286,145,296,145]],red,1.1,"#e87747")
            ctx.save()
            ctx.translate(254,225)
            ctx.rotate(-.145)
            path([0,10,19,2,155,4,155,11,22,12],fog,0,fog)
            path([0,6,19,0,156,0,156,10,19,10,0,6],black,1.6,red)
            path([0,6,20,.6,18,4,21,6,19,10,0,6],black,1.15,clay)
            path([0,6,8,3.7,9,7.5,0,6],black,1,black)
            path([20,3,139,3],sheet,1.3)
            path([20,8,141,8],"#a64026",1)
            path([138,0,138,10,146,10,146,0,138,0],black,1,sheet)
            path([141,1,141,8.5],sepia,1)
            ctx.restore()
        }
    }

    component StudioPrint: Print {
        unitX: 500
        unitY: 266
        function draw() {
            path([24,200, [137,198,264,196,462,207]],sepia,1.4)
            for (let j=0; j<9; j++) {
                const a = 51 + (j*31%105), b = 205 + (j*4)
                path([a,b, a+67-j*3,b+1],fog,1)
                path([280+j*12,b,458-j*6,b+.5],fog,1)
            }
            windowPane()
            if (kind === "duet") {
                ctx.save()
                ctx.translate(500,0)
                ctx.scale(-1,1)
                microphone(414,86,.9,-.15)
                ctx.restore()
            } else plant()
            path([397,131, [394,172,467,141,474,175],[482,221,380,215,400,236],
                  [423,258,491,229,440,217],[421,212,389,225,346,222]],red,2.8)
            microphone(380,77,1,-.126)
            volume()
        }
    }
    component Receiver: Print {
        unitX: 200
        unitY: 124
        function draw() {
            oval(98,99,72,7,clay,0,clay)
            path([58,47,[43,48,2,49,12,79],[16,96,57,79,79,105],
                  [104,127,174,114,181,94],[187,72,127,77,129,96],
                  [132,119,192,95,191,82]],red,2.2)
            path([55,44,65,15,79,15,80,38,119,38,119,15,133,15,137,45],
                  black,1.8,green)
            path([54,42,[62,38,133,37,141,42],155,85,[156,98,145,98],
                  [104,104,50,98],[39,96,41,85],54,42],black,2.3,sage)
            path([54,42,[84,46,141,42],154,84,[100,94,42,85],54,42],sepia,1.3,pale)
            path([58,46,[76,50,137,46],142,61,[88,55,53,66]],black,0,"#b7c0a5")
            path([43,90,[71,97,153,89]],green,1)
            oval(98,65,32,20,black,2,sheet)
            oval(98,65,27,16,sepia,1)
            for (let j=0; j<10; j++) {
                const a = (j+1.5)*.51
                oval(98+Math.cos(a)*22,65+Math.sin(a)*12.4,3.1,2.4,black,1,green)
            }
            oval(98,65,13,8,sepia,1.5,clay)
            oval(98,65,9,5,black,1,red)
            for (let k=0; k<6; k++) path([52+k*2.5,65,50+k*2.5,78],sepia,.9)
            path([35,29, [35,4,159,4,160,29],164,42,[151,49,126,45],
                  123,33, [114,29,82,29,74,33],72,45,[49,49,32,42],35,29],
                 black,2.2,green)
            path([39,27, [49,7,146,8,156,27]],pale,2.1)
            path([34,34,[45,40,72,38]],sheet,1.35)
            path([125,38,[145,42,162,35]],sheet,1.35)
            for (let i=0; i<4; i++) path([42+i*4,24,39+i*4,32],black,1.1)
            path([24,12,33,20],red,2.4)
            path([14,24,27,28],red,2.4)
            path([169,19,180,9],red,2.3)
            path([174,29,190,23],red,2.3)
        }
    }

    Item {
        id: leaf
        x: cover.x + pages.x + pages.width - studio.inset - width
        y: ledger.y
        width: ledger.width
        height: pages.height

        Item {
            width: parent.width; height: studio.cap
            Type {
                id: dayTitle
                height: parent.height
                text: "1월 " + studio.day + "일"
                literary: true; emph: true; px: studio.tight ? 28 : 31
            }
            Type {
                x: dayTitle.width + 13; height: parent.height
                text: studio.weekday(studio.page) + "요일"
                literary: true; px: 20
            }
            Underline {
                y: (parent.height + dayTitle.px) / 2 + 5
                width: dayTitle.width
            }
            Command {
                id: editPage
                visible: !studio.editing && (studio.home(studio.page) || studio.draft)
                anchors.right: parent.right
                anchors.verticalCenter: parent.verticalCenter
                mark: studio.draft ? "undo" : "pen"
                objectName: studio.draft ? "resume" : "edit"
                text: studio.draft ? studio.dates[studio.origin] + "일 수정안으로" : "녹음 시간 변경"
                solid: true
                onClicked: {
                    if (!studio.draft) studio.begin()
                    else {
                        studio.visit(studio.origin)
                        studio.settle()
                    }
                }
            }
            Type {
                visible: studio.editing
                anchors.right: parent.right
                height: parent.height; text: "녹음 시간 수정안"
                color: studio.accent; emph: true
            }
        }
        Rule { y: studio.cap; color: studio.ink }
        // Enter and Space leave a finished action alone. Tab starts in the updated page.
        Item {
            id: restPoint
            objectName: "pageHeading"
            focus: true
            Keys.onTabPressed: (event) => {
                if (event.modifiers & Qt.ShiftModifier)
                    days.itemAt(studio.page).forceActiveFocus(Qt.BacktabFocusReason)
                else studio.detailFocus()
            }
            Keys.onBacktabPressed: days.itemAt(studio.page).forceActiveFocus(Qt.BacktabFocusReason)
        }
        Item {
            id: desk
            visible: !studio.editing && !studio.callPage
            y: studio.cap
            height: leaf.height - y
            width: leaf.width
            readonly property int spot: pieceName.y + pieceName.height + (studio.low ? 10 : 14)
            readonly property int noteY: height - (studio.low ? 182 : 190)

            Type {
                id: hours
                y: studio.low ? 11 : 19
                text: studio.span(studio.start)
                objectName: "currentTime"
                px: studio.tight ? 37 : 42; emph: true
            }
            Type {
                x: hours.width + 18; y: hours.y + 6
                height: hours.height
                text: studio.page === 0 ? "마침" : studio.page === 1 ? "내일" : studio.page === 2 ? "합독" : ""
                px: 17; color: studio.accent; emph: true
            }
            Type {
                id: pieceName
                y: hours.y + hours.height + 4
                text: studio.story
                literary: true; emph: true; px: 21
            }
            Mark {
                kind: studio.page === 2 ? "studio" : "home"
                x: pieceName.width + 20; y: pieceName.y + 8
                width: 17; height: width; tone: studio.minor
            }
            Type {
                x: pieceName.width + 44; y: pieceName.y + 3; height: pieceName.height
                text: studio.place(studio.page) + "  ·  1시간"
                color: studio.minor; px: studio.tight ? 14 : 16
            }

            Mark {
                kind: "pen"; tone: studio.accent
                x: 1; y: desk.spot + 6
                width: 18; height: 18
            }
            Type {
                x: 28; y: desk.spot
                height: 30
                text: studio.page === 0 ? "1월 4일에 마친 첫 녹음이에요." :
                      studio.page === 2 ? "두 사람이 함께 읽는 날이에요." :
                      studio.page === 1 ? "아랫집 공사는 오후 3시까지예요." :
                      studio.page === 4 ? "이번 책의 마지막 수요일 녹음이에요." : "이날이 마지막 녹음이에요."
                literary: true; px: studio.tight ? 16 : 17
            }
            Rule { y: desk.spot + 37 }
            StudioPrint {
                y: desk.spot + 37 + (desk.noteY - desk.spot - 37 - height) / 2
                width: Math.round(Math.min(desk.width * .67, (desk.noteY - desk.spot - 50) * 1.83))
                height: Math.round(width * .532)
                anchors.horizontalCenter: parent.horizontalCenter
                kind: studio.page === 2 ? "duet" : "home"
            }
            Rule { y: desk.noteY; color: studio.ink }

            Mark {
                kind: "phone"; tone: studio.accent
                width: 20; height: width
                x: 2; y: desk.noteY + 27
            }
            Type {
                x: 31; y: desk.noteY + 21; height: 32
                text: studio.callTitle
                literary: true; emph: true; px: 20
            }
            Type {
                anchors.right: parent.right
                y: desk.noteY + 21; height: 32
                text: studio.booked ? "편집자  ·  내 일정에 추가됨" : "편집자 제안  ·  30분"
                px: 15; color: studio.minor
            }
            Command {
                id: toCall
                objectName: "toCall"
                text: "11일 월요일 시간표"
                mark: "arrow"; red: true
                height: 44
                width: studio.tight ? 184 : 192
                y: desk.height - (studio.low ? 119 : 127)
                onClicked: { studio.visit(studio.monday); studio.settle() }
            }
            Type {
                anchors.right: parent.right
                y: desk.height - (studio.low ? 119 : 127); height: 44
                text: studio.booked ? studio.span(studio.booked,30) : "14:30  또는  15:30"
                px: studio.tight ? 20 : 22; emph: true
            }
            Type {
                y: desk.height - 65; height: 48
                text: "11일 녹음  " + studio.span(studio.saved.starts[studio.monday]) +
                      (studio.booked ? "  ·  " + studio.space(studio.saved.starts[studio.monday], studio.booked) : "")
                px: 15; color: studio.minor
            }
        }
        Item {
            id: calls
            visible: !studio.editing && studio.callPage
            y: studio.cap
            height: leaf.height - y
            width: leaf.width
            readonly property int reading: studio.saved.starts[studio.monday]
            readonly property int from: Math.min(840, reading)
            readonly property int until: Math.max(960, reading+60)
            readonly property int ticks: (until - from) / 30
            readonly property int names: studio.tight ? 62 : 72
            readonly property int lane: Math.max(287, Math.round(width * .675))
            readonly property int optionsY: height - 246
            readonly property int topTick: studio.low ? 48 : 58
            readonly property real step: (optionsY - topTick - 29) / ticks
            function lineAt(t) { return topTick + Math.round((t - from) * step / 30) }

            Type {
                x: calls.names; height: calls.topTick - 3
                text: studio.booked ? "확정 일정 2건" : "확정 일정"
                color: studio.minor; px: 14
            }
            Type {
                visible: !studio.booked
                x: calls.lane; height: calls.topTick - 3
                text: "편집자 제안"; color: studio.accent; px: 14
            }
            Repeater {
                model: calls.ticks + 1
                Item {
                    required property int index
                    readonly property int at: calls.from + index*30
                    objectName: "tick" + at
                    width: calls.width; y: calls.lineAt(at)
                    Type {
                        text: studio.time(parent.at); y: -height/2
                        color: parent.at%60 === 0 ? studio.ink : studio.minor
                        emph: parent.at%60 === 0; px: 15
                    }
                    Rule {
                        x: calls.names - 7; width: parent.width - x
                        color: parent.at%60 ? studio.line : studio.rule
                    }
                }
            }
            Item {
                id: session
                objectName: "readingBlock"
                x: calls.names; y: calls.lineAt(calls.reading) + 2
                width: (studio.booked ? calls.width : calls.lane - 12) - x
                height: calls.lineAt(calls.reading+60) - y - 2
                Rectangle {
                    anchors.fill: parent; color: "#e8e6d2"
                    Rectangle { width: 4; height: parent.height; color: studio.sage }
                }
                Column {
                    x: 12
                    anchors.verticalCenter: parent.verticalCenter
                    spacing: session.height < 98 ? 0 : 3
                    Type {
                        objectName: "bookTime"
                        text: studio.span(calls.reading)
                        px: session.height < 100 ? 16 : 20; emph: true
                    }
                    Type {
                        text: studio.story + (session.height < 85 ? " · 집 녹음실" : "")
                        px: session.height < 85 ? 14 : studio.tight ? 17 : 18
                        literary: session.height >= 85; emph: true
                    }
                    Type {
                        visible: session.height >= 85
                        text: studio.place(studio.monday)
                        color: studio.minor; px: 14
                    }
                }
            }
            Repeater {
                model: [870, 930]
                Item {
                    id: slot
                    required property int modelData
                    readonly property bool used: studio.booked === modelData
                    readonly property bool blocked: studio.overlaps(calls.reading, modelData)
                    visible: !studio.booked || used
                    x: used ? calls.names : calls.lane
                    y: calls.lineAt(modelData) + 2
                    width: calls.width - x
                    height: calls.lineAt(modelData + 30) - y - 2
                    Rectangle {
                        anchors.fill: parent
                        color: slot.used ? studio.selection : slot.blocked ? "#f2ead7" : "#faeada"
                        Rectangle {
                            width: slot.used ? 4 : 2; height: parent.height
                            color: slot.blocked ? studio.rule : studio.pencil
                        }
                    }
                    Row {
                        anchors.verticalCenter: parent.verticalCenter
                        x: slot.used ? 15 : 10
                        spacing: studio.tight ? 9 : 12
                        Type {
                            anchors.verticalCenter: parent.verticalCenter
                            text: slot.used ? studio.span(slot.modelData, 30) : studio.time(slot.modelData)
                            px: slot.used && !studio.tight ? 18 : 15
                            emph: true; color: slot.blocked ? studio.minor : studio.accent
                        }
                        Type {
                            anchors.verticalCenter: parent.verticalCenter
                            text: slot.used ? studio.callTitle : slot.blocked ? "겹침" : "가능"
                            px: slot.used ? 16 : 14
                            literary: slot.used; emph: slot.used
                            color: slot.blocked ? studio.minor : studio.accent
                        }
                    }
                }
            }
            Type {
                readonly property int a: Math.min(calls.reading + 60, studio.booked + 30)
                readonly property int b: Math.max(calls.reading, studio.booked)
                visible: studio.booked > 0 && b > a
                x: calls.names + 13; y: calls.lineAt(a)
                // Keep even an hour-long gap's label between two half-hour lines.
                objectName: "pause"
                height: visible ? calls.lineAt(a + 30) - y : 0
                text: "빈 시간 " + studio.gapText(b-a)
                color: studio.minor; px: 14
            }

            Rule { y: calls.optionsY; color: studio.ink }
            Mark {
                x: 1; y: calls.optionsY + 22
                width: 20; height: width; kind: "phone"; tone: studio.accent
            }
            Type {
                id: talk
                x: 30; y: calls.optionsY; height: 63
                text: studio.callTitle
                literary: true; emph: true; px: 20
            }
            Type {
                x: talk.x + talk.width + 12; y: calls.optionsY + 1; height: 63
                text: studio.booked ? "편집자" : "편집자 · 30분"
                px: 14; color: studio.minor
            }
            Command {
                visible: !!studio.booked && !studio.draft
                anchors.right: parent.right
                y: calls.optionsY + 10
                objectName: "remove"
                text: "통화 삭제"
                height: 42; mark: "bin"; red: true
                onClicked: studio.setCall(0)
            }
            Item {
                visible: !!studio.booked
                y: calls.optionsY + 60
                width: parent.width; height: 134
                Type {
                    id: when
                    y: 7
                    objectName: "committedCall"
                    text: studio.span(studio.booked, 30)
                    px: 30; emph: true
                }
                Underline { width: when.width; y: when.y + when.height - 1 }
                Type {
                    y: 66
                    objectName: "order"
                    text: studio.space(calls.reading, studio.booked)
                    px: 19; literary: true; emph: true
                }
                Receiver {
                    width: Math.min(parent.width - (studio.large ? 242 : 221),205); height: Math.round(width * .62)
                    anchors.verticalCenter: parent.verticalCenter
                    anchors.right: parent.right
                }
            }
            Repeater {
                model: [870,930]
                Item {
                    id: offer
                    required property int modelData
                    required property int index
                    visible: !studio.booked
                    readonly property bool blocked: studio.overlaps(calls.reading,modelData)
                    width: calls.width; height: 52
                    y: calls.optionsY + 61 + index * 57
                    Type {
                        text: studio.span(offer.modelData,30)
                        px: studio.tight ? 17 : 19
                        height: parent.height; emph: true
                    }
                    Type {
                        x: studio.tight ? 135 : 151
                        height: parent.height
                        objectName: "gap" + offer.index
                        text: studio.space(calls.reading, offer.modelData)
                        color: studio.minor; px: 14
                    }
                    Command {
                        anchors.right: parent.right
                        anchors.verticalCenter: parent.verticalCenter
                        objectName: "add" + offer.index
                        text: offer.blocked ? "겹침" : "통화 추가"
                        Accessible.name: studio.time(offer.modelData) + " " + studio.callTitle + " 추가"
                        width: studio.tight ? 110 : 130
                        enabled: !offer.blocked && !studio.draft
                        solid: true
                        onClicked: studio.setCall(offer.modelData)
                    }
                }
            }
            Type {
                y: parent.height - 68
                height: 46
                color: studio.draft ? studio.accent : studio.minor
                text: studio.draft ? studio.dates[studio.origin] + "일 수정안을 마치면 통화를 바꿀 수 있어요." :
                      studio.booked ? "내 일정에 추가됨" : "가능한 시각 하나를 내 일정에 추가하세요."
                px: 14
            }
        }
        Item {
            id: draftPage
            visible: studio.editing
            y: studio.cap
            height: leaf.height - y
            width: leaf.width
            readonly property int blockAt: studio.low ? 56 : 65
            readonly property int modeAt: studio.low ? 108 : 128
            readonly property int tableAt: studio.low ? 150 : 174
            readonly property int oldX: Math.round(width * .21)
            readonly property int newX: Math.round(width * .61)
            readonly property int footer: height - (studio.low ? 107 : 118)
            readonly property real rowHeight: (footer - tableAt - 33) / 6
            readonly property int target: studio.draft ? studio.dates[studio.origin] : 0
            readonly property string change: {
                if (!studio.delta) return "이동 없음"
                const d = Math.abs(studio.delta)
                return studio.duration(d) +
                        (studio.delta < 0 ? " 일찍" : " 늦게")
            }

            function adjust(minutes) {
                // Move focus before disabling the last pressed control. Repeated
                // activation must neither reverse the step nor apply the draft.
                const next = studio.anchorStart + minutes
                if (next === 780 || next === 1020)
                    clockValue.forceActiveFocus(Qt.OtherFocusReason)
                studio.delta += minutes
            }

            Repeater {
                id: rangeOptions
                model: 2
                Command {
                    required property int index
                    readonly property bool set: index === 1
                    readonly property bool chosen: studio.group === set
                    y: studio.low ? 12 : 17
                    height: 40
                    x: set ? Math.round(draftPage.width*.35) : 0
                    width: set ? draftPage.width - x : Math.round(draftPage.width*.35) - 8
                    objectName: set ? "group" : "single"
                    text: draftPage.target + (set ? "일부터 집 녹음 모두" : "일만")
                    enabled: !set || studio.origin !== studio.dates.length - 1
                    mark: chosen ? "check" : ""
                    red: chosen
                    Accessible.checked: chosen
                    onClicked: studio.group = set
                }
            }
            Command {
                id: earlier
                y: draftPage.blockAt + 9
                objectName: "earlier"
                text: "− 30분"
                width: 92
                enabled: studio.anchorStart > 780
                onClicked: draftPage.adjust(-30)
            }
            Type {
                id: clockValue
                y: earlier.y
                height: earlier.height
                anchors.horizontalCenter: parent.horizontalCenter
                objectName: "step"
                text: studio.mixed && !studio.align ? draftPage.change : studio.span(studio.anchorStart)
                px: studio.tight ? 21 : 24; emph: true
                Keys.onTabPressed: (earlier.enabled ? earlier : later).forceActiveFocus(Qt.TabFocusReason)
                Keys.onBacktabPressed: (earlier.enabled ? earlier : later).forceActiveFocus(Qt.BacktabFocusReason)
                Rectangle {
                    anchors.fill: parent; anchors.margins: -2
                    visible: clockValue.activeFocus
                    color: "transparent"; border.color: "#235f83"; border.width: 2
                    radius: 4
                }
            }
            Command {
                id: later
                y: earlier.y
                anchors.right: parent.right
                objectName: "later"
                text: "+ 30분"
                width: 92
                enabled: studio.anchorStart < 1020
                onClicked: draftPage.adjust(30)
            }

            Type {
                y: draftPage.modeAt
                height: draftPage.tableAt - y
                visible: !studio.mixed
                objectName: "direction"
                text: draftPage.change + "  ·  집 녹음 시작은 13:00 – 17:00"
                px: 14; color: studio.minor
                anchors.horizontalCenter: parent.horizontalCenter
            }
            Repeater {
                model: 2
                Command {
                    required property int index
                    visible: studio.mixed
                    readonly property bool chosen: studio.align === (index === 1)
                    x: index ? draftPage.width / 2 + 4 : 0
                    width: draftPage.width / 2 - 4
                    y: draftPage.modeAt + 3
                    height: 36
                    objectName: index ? "align" : "relative"
                    text: index ? "모두 " + studio.time(studio.anchorStart) + " 시작" :
                          studio.delta ? "각각 " + draftPage.change : "각 시각 유지"
                    mark: chosen ? "check" : ""
                    red: chosen; px: 14
                    Accessible.checked: chosen
                    onClicked: studio.align = index === 1
                }
            }
            Repeater {
                model: ["날짜", "현재 녹음", "변경 후"]
                Type {
                    required property int index
                    required property string modelData
                    x: [0, draftPage.oldX, draftPage.newX][index]
                    y: draftPage.tableAt
                    height: 33
                    text: modelData; px: 14; color: studio.minor
                }
            }
            Rule { y: draftPage.tableAt + 33; color: studio.ink }
            Repeater {
                model: studio.dates
                Item {
                    id: comparison
                    required property int modelData
                    required property int index
                    width: draftPage.width
                    y: draftPage.tableAt + 33 + Math.round(draftPage.rowHeight * index)
                    height: Math.round(draftPage.rowHeight)
                    readonly property int old: studio.saved.starts[index]
                    readonly property int fresh: studio.proposed[index]
                    readonly property bool changed: old !== fresh
                    readonly property bool blocked: (studio.conflict && index === studio.monday) ||
                                (studio.home(index) && (fresh < 780 || fresh > 1020))
                    readonly property string same: index === 0 ? "완료 · 유지" : index === 2 ? "합독 · 유지" :
                            studio.included(index) ? "이미 같은 시각" : "유지"
                    Type {
                        height: parent.height
                        text: comparison.modelData + "일 " + studio.weekday(comparison.index)
                        emph: comparison.changed; color: comparison.changed ? studio.ink : studio.minor
                    }
                    Type {
                        x: draftPage.oldX; height: parent.height
                        text: studio.span(comparison.old); color: studio.minor
                    }
                    Mark {
                        visible: comparison.changed
                        x: draftPage.newX - 35; y: (parent.height - height)/2
                        width: 20; height: width
                        kind: "arrow"; tone: studio.pencil
                    }
                    Type {
                        objectName: "proposal" + comparison.modelData
                        x: draftPage.newX; height: parent.height
                        text: comparison.changed ? studio.span(comparison.fresh) : comparison.same
                        px: comparison.changed ? 17 : 15
                        color: comparison.blocked ? studio.accent : comparison.changed ? studio.ink : studio.minor
                        emph: comparison.changed
                    }
                    Rule { y: parent.height - 1; color: comparison.index === 5 ? studio.ink : studio.line }
                }
            }
            Type {
                y: draftPage.footer
                height: parent.height - y - 70
                objectName: "caution"
                text: !studio.inRange ? "집 녹음은 13:00 – 17:00 사이에 시작해 주세요."
                      : studio.conflict ? "11일 " + studio.span(studio.booked,30) + " 통화와 겹쳐요."
                      : !studio.count ? "현재 일정과 같아요."
                      : "녹음 길이와 장소" + (studio.booked ? ", 11일 통화" : "") + "는 그대로예요."
                color: studio.conflict || !studio.inRange ? studio.accent : studio.minor
                emph: studio.conflict || !studio.inRange
                px: 15
            }
            Command {
                id: cancel
                objectName: "cancel"
                y: parent.height - 69; height: 46
                width: 128
                text: "취소"
                onClicked: studio.finish(false)
            }
            Command {
                objectName: "apply"
                x: cancel.width + 10; y: cancel.y
                width: parent.width - x; height: cancel.height
                solid: true
                enabled: studio.ready
                text: !studio.count ? "변경 없음" : "집 녹음 " + studio.count + "회 변경"
                onClicked: studio.finish(true)
            }
        }
    }
}
