pragma ComponentBehavior: Bound
import QtQuick
import QtQuick.Controls.Basic

ApplicationWindow {
    id: app
    visible: true
    width: 1280; height: 800
    minimumWidth: 980; minimumHeight: 650
    title: "산란  ·  입자 성능 기록"
    color: "#10151d"
    font.family: "Noto Sans CJK KR"

    readonly property color snow: "#eff5f9"
    readonly property color silver: "#a6b4c4"
    readonly property color edge: "#2b3542"
    readonly property color mint: "#77e6cf"
    readonly property color orange: "#ff9879"
    readonly property color repeatTint: "#b5a7f3"
    readonly property bool compact: height < 730
    readonly property bool narrow: width < 1150
    readonly property int limit: 16
    readonly property var scenes: [
        {name: "나선 기둥", series: [11,12,12,15,17,20,17,15,12,14,19,22,21,20,19,16,14,15,19,20,17,16,13,11], previous: [10,11,13,14,16,18,16,16,13,17,18,16,15,14,16,13,13,12,13,15,14,14,12,11]},
        {name: "파동 고리", series: [17,19,20,18,16,13,15,14,13,14,18,19,16,14,12,11,18,18,17,19,20,21,20,18], previous: [15,16,16,15,14,13,16,18,14,16,15,15,17,15,14,12,17,18,18,16,14,15,13,14]},
        {name: "분수 격자", series: [12,13,13,11,10,11,12,15,17,22,23,19,16,14,14,13,17,21,22,18,16,12,12,10], previous: [10,11,12,11,11,14,15,16,18,19,20,17,17,13,12,15,19,18,17,17,15,19,14,13]}
    ]
    readonly property var comparisons: scenes.map(data => {
        const runs = []
        let count = 0
        for (let i = 0; i < data.series.length; ++i) {
            if (data.previous[i] > limit || data.series[i] <= limit) continue
            const tail = runs[runs.length - 1]
            if (tail && tail.last === i) tail.last = i + 1
            else runs.push({ first: i + 1, last: i + 1 })
            ++count
        }
        return { runs: runs, count: count }
    })
    property int scene: 0
    property int second: 14
    readonly property var series: scenes[scene].series
    readonly property int value: series[second - 1]
    readonly property int overCount: series.filter(v => v > limit).length
    readonly property int savedIndex: markIndex(scene, second)
    property var bookmarks: [{scene:0, second:14}, {scene:2, second:10}, {scene:1, second:23}]
    readonly property var previous: scenes[scene].previous
    readonly property var comparison: comparisons[scene]
    // A deliberate choice on the range row survives inspecting neighbouring points.
    property int heldStart: 0
    readonly property var atCursor: comparison.runs.find(r => r.first <= second && second <= r.last) || null
    readonly property var selectedRun: heldStart === 0 ? atCursor
        : comparison.runs.find(r => r.first === heldStart) || null
    readonly property bool outside: !!selectedRun && (second < selectedRun.first || second > selectedRun.last)
    readonly property bool onSample: !!activeFocusItem && activeFocusItem.objectName === "sample" + second
    onSceneChanged: heldStart = 0
    function pickRange(start) {
        heldStart = start
        second = start
    }
    function releaseRange(fromKeyboard) {
        const restorePoint = outside && (lock.activeFocus || saveRange.activeFocus || summary.activeFocus)
        heldStart = 0
        if (restorePoint) {
            samples.itemAt(second - 1).forceActiveFocus(fromKeyboard ? Qt.ShortcutFocusReason : Qt.MouseFocusReason)
        }
    }
    function markIndex(s, t) {
        return bookmarks.findIndex(p => p.scene === s && p.second === t)
    }
    readonly property int runLength: selectedRun ? selectedRun.last - selectedRun.first + 1 : 0
    readonly property var pending: {
        const additions = []
        if (selectedRun) {
            for (let t = selectedRun.first; t <= selectedRun.last; ++t) {
                if (markIndex(scene, t) < 0)
                    additions.push({scene: scene, second: t})
            }
        }
        return additions
    }
    function span(run) {
        return (run.first === run.last ? run.first : run.first + "–" + run.last) + "초"
    }
    function tintFor(current, prior) {
        return current <= limit ? mint : prior <= limit ? orange : repeatTint
    }
    function prepend(points) {
        bookmarks = points.concat(bookmarks)
        savedList.currentIndex = 0
        savedList.positionViewAtBeginning()
    }
    function saveRun() {
        if (!pending.length) return
        const keyboard = saveRange.visualFocus
        prepend(pending)
        // A second Space/Return must not toggle a different bookmark.
        if (keyboard) summary.forceActiveFocus(Qt.TabFocusReason)
        else samples.itemAt(second - 1).forceActiveFocus(Qt.MouseFocusReason)
    }
    function selectPoint(s, t) {
        // Reopening a saved point starts a fresh inspection, even in the same scene.
        scene = s
        heldStart = 0
        second = t
    }
    function togglePoint() {
        if (savedIndex >= 0) {
            bookmarks = bookmarks.filter((point, index) => index !== savedIndex)
        } else {
            prepend([{scene: scene, second: second}])
        }
    }
    function step(by, fromKey, keyboard) {
        const next = second + by
        if (next < 1 || next > series.length) return
        if (fromKey || next === 1 || next === series.length) {
            samples.itemAt(next - 1).forceActiveFocus(keyboard ? Qt.ShortcutFocusReason : Qt.MouseFocusReason)
        }
        second = next
    }
    Shortcut { sequence: "Left"; enabled: app.second > 1; onActivated: app.step(-1, true, true) }
    Shortcut { sequence: "Right"; enabled: app.second < app.series.length; onActivated: app.step(1, true, true) }
    Shortcut { sequence: "Esc"; enabled: app.heldStart > 0; onActivated: app.releaseRange(true) }

    component Ink: Text {
        font.family: app.font.family
        font.pixelSize: 14
        color: app.snow
        verticalAlignment: Text.AlignVCenter
    }
    component Pressable: Button {
        Keys.onReturnPressed: click()
        Keys.onEnterPressed: click()
    }
    component Action: Pressable {
        id: act
        property bool accent: false
        property bool primary: false
        property bool done: false
        height: 42
        hoverEnabled: true
        opacity: enabled || done ? 1 : 0.65
        background: Rectangle {
            radius: 7
            color: act.done ? "#213637" : act.down ? "#395563" : act.primary ? (act.hovered ? "#ffb79e" : app.orange) : act.accent ? (act.hovered ? "#a0f1e1" : app.mint) :
                   act.hovered ? "#303e4c" : "#202a36"
            border.color: act.visualFocus ? app.snow : act.primary || act.accent ? "transparent" : "#3c4958"
            border.width: act.visualFocus ? 2 : 1
        }
        contentItem: Ink {
            text: act.text; font.weight: Font.DemiBold
            color: act.done ? app.mint : act.primary && !act.down ? "#2a1813" : act.accent && !act.down ? "#0a2422" : app.snow
            horizontalAlignment: Text.AlignHCenter
        }
    }
    component SavedMark: Canvas {
        width: 9; height: 11
        onPaint: {
            const ctx = getContext("2d")
            ctx.reset()
            ctx.fillStyle = app.mint
            ctx.beginPath()
            ctx.moveTo(0,0)
            ctx.lineTo(width,0)
            ctx.lineTo(width,height)
            ctx.lineTo(width/2,height-3)
            ctx.lineTo(0,height)
            ctx.closePath()
            ctx.fill()
        }
    }

    component Pinned: Canvas {
        property bool active: false
        width: 15; height: 17
        onActiveChanged: requestPaint()
        onPaint: {
            const ctx = getContext("2d")
            ctx.reset()
            ctx.save()
            ctx.translate(width / 2, height / 2)
            if (!active) ctx.rotate(0.58)
            ctx.strokeStyle = active ? app.orange : app.silver
            ctx.lineWidth = 1.4
            ctx.lineJoin = "round"
            ctx.lineCap = "round"
            ctx.beginPath()
            ctx.moveTo(-3.8,-6); ctx.lineTo(3.8,-6)
            ctx.moveTo(-2.6,-6); ctx.lineTo(-2.6,-1.5)
            ctx.lineTo(-5,1.4); ctx.lineTo(5,1.4)
            ctx.lineTo(2.6,-1.5); ctx.lineTo(2.6,-6)
            ctx.moveTo(0,1.4); ctx.lineTo(0,6)
            ctx.stroke()
            ctx.restore()
        }
    }
    component Particles: Canvas {
        id: art
        required property int kind
        onPaint: {
            const c = getContext("2d")
            c.reset()
            for (let i = 0; i < 240; ++i) {
                const u = (i % 60) / 59, k = Math.floor(i / 60), a = 6.283 * u
                let x, y
                if (kind === 3) {
                    const angle = i * 2.39996323
                    const radius = 0.12 + Math.sqrt(i/239)*0.36
                    x = 0.5 + radius * Math.cos(angle)
                    y = 0.5 + radius * Math.sin(angle)
                } else if (kind === 0) {
                    x = 0.5 + 0.33 * Math.sin(1.55*a + k*1.57)
                    y = 0.08 + 0.8*u + 0.06*Math.cos(1.55*a + k*1.57)
                } else if (kind === 1) {
                    x = 0.5 + (0.22+0.068*k)*Math.cos(a)
                    y = 0.5 + (0.11+0.059*k)*Math.sin(a) + 0.11*Math.sin(3*a + 0.5*k)
                } else {
                    x = 0.5 + (u-0.5)*(0.42+k*0.14)
                    y = 0.12 + k*0.13 + (u-0.5)*(u-0.5)*(2.8-0.56*k)
                }
                c.fillStyle = ["#77e6cf", "#bbacff", "#ff9879", "#77e6cf"][kind]
                c.globalAlpha = 0.4 + (i%5)*0.15
                c.fillRect(Math.round(x*(width-2)), Math.round(y*(height-2)), i%3 ? 1 : 2, 2)
            }
        }
    }

    Rectangle {
        id: bar
        width: parent.width; height: app.compact ? 58 : 66
        color: "#151d27"
        Row {
            x: 24; anchors.verticalCenter: parent.verticalCenter; spacing: 12
            Particles { width: 36; height: 36; kind: 3 }
            Ink { height: 36; text: "산란"; font.pixelSize: 21; font.bold: true; font.letterSpacing: 2 }
            Ink { height: 36; text: "  /  "; color: "#627485"; font.pixelSize: 17 }
            Ink { height: 36; text: "입자 성능 기록"; color: app.silver }
        }
        Ink {
            anchors { right: parent.right; rightMargin: 32; verticalCenter: parent.verticalCenter }
            text: "지난 측정  07    →    이번 측정  08        ·        장면마다 24초        ·        1초 간격"
            color: app.silver; font.pixelSize: 13
        }
        Rectangle { width: parent.width; height: 1; y: parent.height - 1; color: app.edge }
    }
    Rectangle {
        id: side
        y: bar.height; height: parent.height - y; width: app.narrow ? 216 : 252
        color: "#151d27"
        Rectangle { x: parent.width - 1; width: 1; height: parent.height; color: app.edge }
        Ink { x: 24; y: app.compact ? 15 : 22; text: "측정 장면"; font.weight: Font.DemiBold; color: app.silver }
        Column {
            id: gallery
            x: 12; y: app.compact ? 46 : 56; width: parent.width - 24; spacing: 6
            Repeater {
                model: app.scenes
                delegate: Pressable {
                    id: tile
                    required property int index
                    required property var modelData
                    objectName: "scene" + index
                    width: gallery.width; height: app.compact ? 62 : 78
                    checked: app.scene === index
                    Accessible.name: modelData.name + ", 이번에만 초과 " + app.comparisons[index].runs.length + "구간"
                    onClicked: app.scene = index
                    background: Rectangle {
                        radius: 8
                        color: tile.checked ? "#263644" : tile.hovered ? "#1e2a36" : "transparent"
                        border.color: tile.visualFocus ? app.snow : tile.checked ? "#466070" : "transparent"
                    }
                    contentItem: Item {
                        Particles { x: 8; anchors.verticalCenter: parent.verticalCenter; width: 48; height: 46; kind: tile.index }
                        Ink { x: 68; y: parent.height/2 - 24; text: "0" + (tile.index+1); font.pixelSize: 12; color: app.silver }
                        Ink {
                            x: 94; y: parent.height/2 - 24
                            readonly property int total: app.comparisons[tile.index].runs.length
                            text: total ? "신규 초과 " + total + "구간" : "신규 초과 없음"
                            font.pixelSize: 12; color: total ? app.orange : app.silver
                        }
                        Ink { x: 68; y: parent.height/2 - 6; text: tile.modelData.name; font.pixelSize: 16; font.weight: Font.DemiBold }
                    }
                }
            }
        }
        Rectangle {
            id: divider
            y: gallery.y + gallery.height + (app.compact ? 14 : 20); width: parent.width; height: 1; color: app.edge
        }
        Ink { x: 24; y: divider.y + (app.compact ? 14 : 20); text: "저장한 지점"; font.weight: Font.DemiBold }
        Ink {
            x: side.width - 30 - width; y: divider.y + (app.compact ? 14 : 20)
            text: app.bookmarks.length; color: app.mint; font.bold: true
        }
        ListView {
            id: savedList
            objectName: "points"
            x: 12; width: parent.width - 18; y: divider.y + (app.compact ? 46 : 56)
            readonly property int stride: app.compact ? 44 : 48
            height: stride * Math.floor((parent.height - y - 4) / stride) - 4
            activeFocusOnTab: count > 0
            keyNavigationEnabled: true
            function showFocusedPoint() {
                if (activeFocus && currentIndex >= 0) positionViewAtIndex(currentIndex, ListView.Contain)
            }
            onActiveFocusChanged: showFocusedPoint()
            onCurrentIndexChanged: showFocusedPoint()
            onHeightChanged: Qt.callLater(showFocusedPoint)
            onStrideChanged: Qt.callLater(showFocusedPoint)
            function openCurrentPoint() {
                const point = app.bookmarks[currentIndex]
                if (point) app.selectPoint(point.scene, point.second)
            }
            Keys.onReturnPressed: openCurrentPoint()
            Keys.onEnterPressed: openCurrentPoint()
            Keys.onSpacePressed: openCurrentPoint()
            clip: true; spacing: 4
            model: app.bookmarks
            ScrollBar.vertical: ScrollBar { policy: savedList.contentHeight > savedList.height ? ScrollBar.AlwaysOn : ScrollBar.AlwaysOff }
            Ink { x: 12; y: 10; visible: !savedList.count; text: "저장한 지점이 없습니다."; color: app.silver; font.pixelSize: 13 }
            delegate: Button {
                id: saved
                required property var modelData
                required property int index
                objectName: "saved" + index
                width: savedList.width - 8; height: savedList.stride - 4
                focusPolicy: Qt.NoFocus
                highlighted: app.savedIndex === index
                Accessible.name: app.scenes[modelData.scene].name + " " + modelData.second + "초"
                onClicked: {
                    savedList.currentIndex = index
                    savedList.forceActiveFocus(Qt.MouseFocusReason)
                    app.selectPoint(modelData.scene, modelData.second)
                }
                background: Rectangle {
                    radius: 6; color: saved.highlighted ? "#23393e" : saved.hovered ? "#202c37" : "transparent"
                    border.color: savedList.activeFocus && saved.ListView.isCurrentItem ? app.snow : "transparent"
                }
                contentItem: Item {
                    Ink { x: 6; height: parent.height; text: app.scenes[saved.modelData.scene].name; color: saved.highlighted ? app.mint : app.snow }
                    Ink { anchors.right: parent.right; anchors.rightMargin: 12; height: parent.height; text: saved.modelData.second + "초"; color: saved.highlighted ? app.mint : app.silver }
                }
            }
        }
    }

    Item {
        id: main
        anchors {
            top: bar.bottom; left: side.right; right: parent.right; bottom: parent.bottom
            leftMargin: app.narrow ? 24 : 32; rightMargin: app.narrow ? 24 : 32
        }
        Ink { y: app.compact ? 11 : 20; text: "장면 0" + (app.scene+1); color: app.silver; font.pixelSize: 13 }
        Ink { y: app.compact ? 30 : 40; text: app.scenes[app.scene].name; font.bold: true; font.pixelSize: 28 }
        Row {
            y: app.compact ? 32 : 42; anchors.right: parent.right; spacing: app.narrow ? 20 : 26
            Repeater {
                model: ["이번 평균  " + (app.series.reduce((a,b) => a+b, 0) / app.series.length).toFixed(1) + " ms",
                        "최대  " + Math.max(...app.series) + " ms",
                        "기준 초과  " + app.overCount + "초"]
                Ink { required property string modelData; text: modelData; height: 42; color: app.silver }
            }
        }
        Rectangle { id: line; y: app.compact ? 80 : 100; width: parent.width; height: 1; color: app.edge }
        Ink { y: line.y + (app.compact ? 10 : 18); text: "초별 평균 프레임 시간   ·   08"; font.pixelSize: 16; font.weight: Font.DemiBold }
        Row {
            y: line.y + (app.compact ? 11 : 19); spacing: app.narrow ? 16 : 22; anchors.right: parent.right
            Repeater {
                model: ["16 ms 이하", "두 번 모두 초과", "이번에만 초과"]
                Row {
                    required property int index
                    required property string modelData
                    spacing: 7
                    Rectangle { y: 7; width: 10; height: 10; radius: 2; color: [app.mint,app.repeatTint,app.orange][index] }
                    Ink { height: 24; text: modelData; font.pixelSize: 13; color: app.silver }
                }
            }
        }
        Item {
            id: plot
            anchors {
                top: line.bottom; topMargin: app.compact ? 57 : 74
                bottom: runStrip.top; bottomMargin: app.compact ? 43 : 50
                left: parent.left; leftMargin: 46; right: parent.right
            }
            function boundary(i) { return Math.round(width * i / app.series.length) }
            Rectangle {
                visible: !!app.selectedRun
                x: app.selectedRun ? plot.boundary(app.selectedRun.first - 1) : 0
                width: app.selectedRun ? plot.boundary(app.selectedRun.last) - x : 0
                y: -8; height: runStrip.y - plot.y + 14
                radius: 5; color: "#13ff9879"
            }
            Repeater {
                model: [24,16,8,0]
                delegate: Rectangle {
                    required property int modelData
                    width: plot.width; y: Math.round(plot.height * (1-modelData/24)); height: 1
                    color: modelData === app.limit ? "#8b99aa" : app.edge
                    Ink {
                        x: -46; anchors.verticalCenter: parent.verticalCenter
                        text: modelData + (modelData === 24 ? " ms" : ""); font.pixelSize: 12
                        color: modelData === app.limit ? app.snow : app.silver
                    }
                }
            }
            Repeater {
                id: samples
                model: app.series
                delegate: Pressable {
                    id: sample
                    required property int index
                    required property int modelData
                    readonly property color tint: app.tintFor(modelData, app.previous[index])
                    readonly property bool stored: app.markIndex(app.scene, index+1) >= 0
                    objectName: "sample" + (index+1)
                    focusPolicy: checked || activeFocus ? Qt.StrongFocus : Qt.ClickFocus
                    x: plot.boundary(index)
                    width: plot.boundary(index+1) - x
                    height: runStrip.y - plot.y
                    checked: app.second === index + 1
                    hoverEnabled: true
                    Accessible.name: (index+1) + "초, 이번 " + modelData + "밀리초, 지난번 " + app.previous[index] + "밀리초" + (stored ? ", 저장됨" : "")
                    onClicked: {
                        app.second = index + 1
                        if (!activeFocus) forceActiveFocus(Qt.MouseFocusReason)
                    }
                    Keys.onSpacePressed: event => {
                        if (!event.isAutoRepeat) app.togglePoint()
                    }
                    background: Rectangle {
                        radius: 4; y: -8; width: sample.width; height: sample.height + 6
                        color: sample.checked ? "#29edf5ff" : sample.hovered ? "#13edf5ff" : "transparent"
                        border.color: sample.visualFocus ? app.snow : "transparent"
                        border.width: sample.visualFocus ? 2 : 0
                    }
                    contentItem: Item {}
                    Rectangle {
                        width: Math.round(parent.width*0.62); height: Math.round(plot.height*sample.modelData/24)
                        y: plot.height - height; anchors.horizontalCenter: parent.horizontalCenter
                        radius: 3; color: sample.tint; opacity: sample.checked || sample.hovered ? 1 : 0.8
                        border.width: sample.checked ? 2 : 0; border.color: app.snow
                    }
                    SavedMark {
                        y: plot.height + 26
                        anchors.horizontalCenter: parent.horizontalCenter
                        visible: sample.stored
                    }
                    Ink {
                        y: plot.height + 3; anchors.horizontalCenter: parent.horizontalCenter
                        text: sample.index+1; font.pixelSize: 13; font.bold: sample.checked
                        color: sample.checked ? app.snow : app.silver
                    }
                }
            }
            Ink { x: -19; y: plot.height + 5; text: "초"; color: app.silver; font.pixelSize: 13 }
        }
        Item {
            id: runStrip
            anchors { left: plot.left; right: plot.right; bottom: readout.top; bottomMargin: app.compact ? 14 : 20 }
            height: app.compact ? 38 : 42
            Ink { x: -46; height: parent.height; text: "구간"; color: app.silver; font.pixelSize: 13 }
            Rectangle {
                width: parent.width; height: parent.height; radius: 5; color: "#151d27"
                visible: app.comparison.count === 0
                Ink { anchors.centerIn: parent; text: "이번에만 초과한 구간이 없습니다."; font.pixelSize: 13; color: app.silver }
            }
            Repeater {
                id: bands
                model: app.comparison.runs
                delegate: Pressable {
                    id: band
                    required property var modelData
                    objectName: "range" + modelData.first
                    readonly property int leftEdge: plot.boundary(modelData.first-1)
                    readonly property int rightEdge: plot.boundary(modelData.last)
                    width: Math.max(modelData.first === modelData.last ? 44 : 68, rightEdge - leftEdge)
                    x: Math.round((leftEdge + rightEdge - width)/2)
                    height: runStrip.height
                    checked: !!app.selectedRun && app.selectedRun.first === modelData.first
                    hoverEnabled: true
                    padding: 0
                    Accessible.name: app.span(modelData) + " 구간 선택 및 고정"
                    onClicked: app.pickRange(modelData.first)
                    background: Rectangle {
                        radius: 5
                        color: band.checked ? app.orange : band.hovered ? "#573b38" : "#34282a"
                        border.color: band.visualFocus ? app.snow : band.checked || band.hovered ? app.orange : "#b27160"
                        border.width: band.visualFocus ? 2 : 1
                    }
                    contentItem: Ink {
                        text: app.span(band.modelData)
                        color: band.checked ? "#281611" : "#ffb097"
                        font.weight: Font.DemiBold; font.pixelSize: app.narrow ? 13 : 14
                        horizontalAlignment: Text.AlignHCenter
                    }
                }
            }
        }
        Rectangle {
            id: readout
            anchors { bottom: parent.bottom; bottomMargin: app.compact ? 36 : 46 }
            width: parent.width; height: app.compact ? 140 : 160
            radius: 10; color: "#1a232f"; border.color: app.edge
            readonly property int split: app.narrow ? 212 : 252
            readonly property int inset: app.narrow ? 16 : 22
            readonly property int actionWidth: app.narrow ? 177 : 194
            Rectangle { y: parent.height/2; width: parent.width; height: 1; color: "#344150" }
            Repeater {
                model: 2
                Rectangle {
                    required property int index
                    x: readout.split; y: readout.height/2*index+14
                    width: 1; height: readout.height/2-28; color: "#384455"
                }
            }
            Item {
                height: parent.height/2; width: parent.width
                Row {
                    x: readout.inset; y: parent.height/2 - 23; spacing: 10
                    Ink { text: "신규 초과"; color: app.orange; font.weight: Font.DemiBold }
                    Ink { text: app.comparison.runs.length + "구간 · " + app.comparison.count + "초"; font.weight: Font.DemiBold }
                }
                Ink {
                    x: readout.inset; y: parent.height/2 + 2; text: "07은 16 ms 이하, 08은 초과"
                    font.pixelSize: 13; color: app.silver
                }
                Rectangle {
                    visible: summary.visible && summary.activeFocus
                    x: summary.x - 8; y: summary.y - 4
                    width: summary.width + 16; height: summary.height + 8
                    radius: 6; color: "transparent"; border.color: app.snow; border.width: 2
                }
                Column {
                    id: summary
                    objectName: "rangeStatus"
                    x: readout.split + readout.inset
                    anchors.verticalCenter: parent.verticalCenter
                    visible: !!app.selectedRun
                    Keys.onTabPressed: lock.forceActiveFocus(Qt.TabFocusReason)
                    Keys.onBacktabPressed: bands.itemAt(bands.count - 1).forceActiveFocus(Qt.BacktabFocusReason)
                    Accessible.role: Accessible.StaticText
                    Accessible.name: currentSpan.text + ", " + savedTotal.text
                    Ink {
                        id: currentSpan
                        height: 27
                        text: app.selectedRun ? app.span(app.selectedRun) + " 구간" : ""
                        font.pixelSize: 18; font.bold: true
                    }
                    Ink {
                        id: savedTotal
                        height: 22; color: app.silver; font.pixelSize: 13
                        text: app.runLength + "개 중 " + (app.runLength - app.pending.length) + "개 저장됨"
                    }
                }
                Pressable {
                    id: lock
                    objectName: "lock"
                    visible: !!app.selectedRun
                    checked: app.heldStart !== 0
                    text: checked ? "고정 해제" : "구간 고정"
                    Accessible.name: text
                    anchors {
                        right: saveRange.left
                        rightMargin: readout.inset
                        verticalCenter: parent.verticalCenter
                    }
                    width: 102; height: 40; padding: 0
                    onClicked: {
                        if (app.heldStart) app.releaseRange(visualFocus)
                        else if (app.selectedRun) app.heldStart = app.selectedRun.first
                    }
                    background: Rectangle {
                        radius: 6
                        color: lock.down ? "#394755" : lock.hovered ? "#303e4c" : lock.checked ? "#3b2c2b" : "#202a36"
                        border.color: lock.visualFocus ? app.snow : lock.checked ? "#ae7865" : "#3c4958"
                        border.width: lock.visualFocus ? 2 : 1
                    }
                    contentItem: Item {
                        Row {
                            anchors.centerIn: parent; spacing: 7
                            Pinned { active: lock.checked; anchors.verticalCenter: parent.verticalCenter }
                            Ink {
                                text: lock.text; font.pixelSize: 13; font.weight: Font.DemiBold
                                color: lock.checked ? "#ffb299" : app.snow
                            }
                        }
                    }
                }
                Ink {
                    visible: !app.selectedRun
                    x: readout.split + readout.inset; anchors.verticalCenter: parent.verticalCenter
                    text: app.comparison.count ? "시간축 아래에서 구간을 선택하세요."
                          : app.overCount ? "이번에 초과한 " + app.overCount + "초는 지난번에도 초과했습니다."
                          : "이번 측정은 모두 기준 이내입니다."
                    color: app.silver
                }
                Action {
                    id: saveRange
                    objectName: "saveRange"
                    anchors { right: parent.right; rightMargin: readout.inset; verticalCenter: parent.verticalCenter }
                    width: readout.actionWidth
                    enabled: app.pending.length > 0
                    primary: enabled
                    done: !!app.selectedRun && !enabled
                    text: enabled ? app.span(app.selectedRun) + "  " + app.pending.length + "개 추가 저장"
                          : done ? app.span(app.selectedRun) + "  저장 완료" : "구간 저장"
                    Accessible.name: "구간  " + text
                    onClicked: app.saveRun()
                }
            }
            Item {
                y: parent.height/2; height: parent.height/2; width: parent.width
                Row {
                    x: (readout.split - width)/2; spacing: 10; anchors.verticalCenter: parent.verticalCenter
                    Action { objectName: "back"; width: 40; text: "←"; Accessible.name: "이전 초"; enabled: app.second > 1; onClicked: app.step(-1, false, visualFocus) }
                    Ink { width: 60; height: 42; text: app.second + "초"; horizontalAlignment: Text.AlignHCenter; font.pixelSize: 18; font.bold: true }
                    Action { objectName: "forward"; width: 40; text: "→"; Accessible.name: "다음 초"; enabled: app.second < app.series.length; onClicked: app.step(1, false, visualFocus) }
                }
                Row {
                    x: readout.split + readout.inset; spacing: app.narrow ? 10 : 19; anchors.verticalCenter: parent.verticalCenter
                    Column {
                        Ink { height: 18; text: "측정 07"; color: app.silver; font.pixelSize: 12 }
                        Ink { height: 30; text: app.previous[app.second-1] + " ms"; font.pixelSize: 18; color: app.silver }
                    }
                    Ink { height: 48; text: "→"; font.pixelSize: 19; color: app.silver }
                    Column {
                        Ink { height: 18; text: "측정 08"; color: app.silver; font.pixelSize: 12 }
                        Ink { height: 30; text: app.value + " ms"; font.pixelSize: 22; font.bold: true }
                    }
                    Column {
                        Ink {
                            height: 23; color: app.tintFor(app.value, app.previous[app.second-1])
                            text: app.value <= app.limit ? "기준 이내"
                                  : app.previous[app.second - 1] <= app.limit ? "신규 초과" : "두 번 모두 초과"
                            font.weight: Font.DemiBold
                        }
                        Ink {
                            height: 23; color: app.silver; font.pixelSize: 13
                            text: app.value === app.limit ? "기준과 같음" :
                                  "기준보다 " + Math.abs(app.value-app.limit) + (app.value > app.limit ? " ms 높음" : " ms 낮음")
                        }
                    }
                }
                Action {
                    objectName: "toggle"; width: readout.actionWidth
                    anchors { right: parent.right; rightMargin: readout.inset; verticalCenter: parent.verticalCenter }
                    accent: app.savedIndex < 0
                    text: app.second + (accent ? "초  지점 저장" : "초  저장 해제")
                    onClicked: app.togglePoint()
                }
            }
        }
        Row {
            y: readout.y + readout.height + (app.compact ? 7 : 10)
            spacing: 9
            SavedMark { y: 4 }
            Ink { text: "저장한 지점"; color: app.silver; font.pixelSize: 12 }
            Ink {
                visible: app.onSample; font.pixelSize: 12; color: app.snow
                text: "     Space   " + app.second + (app.savedIndex >= 0 ? "초 저장 해제" : "초 지점 저장")
            }
        }
        Ink {
            anchors.right: parent.right
            y: readout.y + readout.height + (app.compact ? 7 : 10)
            text: app.outside ? app.second + "초는 고정한 " + app.span(app.selectedRun) + " 구간 밖입니다.     Esc  고정 해제"
                  : app.heldStart ? "막대·방향키로 이동해도 고정됩니다.     Esc  고정 해제"
                  : "막대나 ← → 키로 한 초씩 이동하세요." + (app.comparison.count ? "    구간을 누르면 고정됩니다." : "")
            color: app.silver; font.pixelSize: 12
        }
    }
}
