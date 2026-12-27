import QtQuick
import QtQuick.Controls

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
    readonly property color previousOver: "#ae9dd6"
    readonly property int limit: 16
    readonly property bool compact: height < 730
    readonly property bool narrow: width < 1150
    readonly property var scenes: [
        {name: "나선 기둥", series: [11,12,12,15,17,20,17,15,12,14,19,22,21,20,19,16,14,15,19,20,17,16,13,11]},
        {name: "파동 고리", series: [17,19,20,18,16,13,15,14,13,14,18,19,16,14,12,11,18,18,17,19,20,21,20,18]},
        {name: "분수 격자", series: [12,13,13,11,10,11,12,15,17,22,23,19,16,14,14,13,17,21,22,18,16,12,12,10]}
    ]
    readonly property var previous: [
        [10, 11, 13, 14, 16, 18, 16, 16, 13, 17, 18, 16, 15, 14, 16, 13, 13, 12, 13, 15, 14, 14, 12, 11],
        [15, 16, 16, 15, 14, 13, 16, 18, 14, 16, 15, 15, 17, 15, 14, 12, 17, 18, 18, 16, 14, 15, 13, 14],
        [10, 11, 12, 11, 11, 14, 15, 16, 18, 19, 20, 17, 17, 13, 12, 15, 19, 18, 17, 17, 15, 19, 14, 13]
    ]
    property int scene: 0
    property int second: 14
    property var bookmarks: [{scene:0, second:14}, {scene:2, second:10}, {scene:1, second:23}]
    readonly property var series: scenes[scene].series
    readonly property int value: series[second - 1]
    readonly property int oldValue: previous[scene][second - 1]
    readonly property int savedIndex: indexOfPoint(scene, second)
    readonly property int overCount: series.filter(v => v > limit).length

    function indexOfPoint(s, t) {
        return bookmarks.findIndex(p => p.scene === s && p.second === t)
    }
    function selectPoint(s, t) {
        scene = s
        second = t
    }
    function togglePoint() {
        const i = savedIndex
        if (i >= 0) bookmarks = bookmarks.filter((p,j) => j !== i)
        else addPoints([{scene: scene, second: second}])
    }
    function addPoints(points) {
        if (!points.length) return
        bookmarks = points.concat(bookmarks)
        savedList.currentIndex = 0
        savedList.positionViewAtBeginning()
    }

    function newlyOver(t) {
        return previous[scene][t-1] <= limit && series[t-1] > limit
    }
    readonly property var spans: {
        const runs = []
        for (let t = 1; t <= series.length; ++t) {
            if (!newlyOver(t)) continue
            const last = runs[runs.length - 1]
            if (last && last.end === t-1) last.end = t
            else runs.push({start:t, end:t})
        }
        return runs
    }
    function spanLabel(run) {
        return (run.start === run.end ? run.start : run.start + "–" + run.end) + "초"
    }
    function missing(run) {
        const points = []
        if (run) {
            for (let t = run.start; t <= run.end; ++t) {
                if (indexOfPoint(scene, t) < 0) points.push({scene:scene, second:t})
            }
        }
        return points
    }
    property int chosen: -1
    onSceneChanged: chosen = -1
    readonly property var selectedRun: spans[chosen]
    readonly property var unsaved: missing(selectedRun)
    readonly property int runSize: selectedRun ? selectedRun.end - selectedRun.start + 1 : 0
    function chooseRun(i) {
        chosen = i
        second = spans[i].start
    }
    function saveRun() {
        if (!unsaved.length) return
        const reason = saveRange.visualFocus ? Qt.TabFocusReason : Qt.MouseFocusReason
        addPoints(unsaved)
        rangeButtons.itemAt(chosen).forceActiveFocus(reason)
    }

    function step(delta) {
        const next = second + delta
        if (next < 1 || next > series.length) return
        const fromPlot = samples.itemAt(second-1).activeFocus
        const atEnd = (next === 1 && back.activeFocus) || (next === series.length && forward.activeFocus)
        if (fromPlot || atEnd) {
            const pointer = atEnd && !back.visualFocus && !forward.visualFocus
            samples.itemAt(next-1).forceActiveFocus(pointer ? Qt.MouseFocusReason : Qt.ShortcutFocusReason)
        }
        second = next
    }
    Shortcut { sequence: "Left"; enabled: app.second > 1; onActivated: app.step(-1) }
    Shortcut { sequence: "Right"; enabled: app.second < app.series.length; onActivated: app.step(1) }

    component Ink: Text {
        font.family: app.font.family
        font.pixelSize: 14
        color: app.snow
        verticalAlignment: Text.AlignVCenter
    }
    component Action: Button {
        id: act
        property bool accent: false
        height: 42
        hoverEnabled: true
        property bool complete: false
        Keys.onReturnPressed: if (enabled) click()
        Keys.onEnterPressed: if (enabled) click()
        background: Rectangle {
            radius: 7
            color: !act.enabled ? (act.complete ? "#213b40" : "#212a35") : act.down ? "#395563" : act.accent ? (act.hovered ? "#a0f1e1" : app.mint) :
                   act.hovered ? "#303e4c" : "#202a36"
            border.color: act.visualFocus ? app.snow : !act.enabled ? app.edge : act.accent ? "transparent" : "#3c4958"
            border.width: act.visualFocus ? 2 : 1
        }
        contentItem: Ink {
            text: act.text; font.weight: Font.DemiBold
            color: !act.enabled ? (act.complete ? app.mint : "#96a5b6") : act.accent && !act.down ? "#0a2422" : app.snow
            horizontalAlignment: Text.AlignHCenter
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
                if (kind === 0) {
                    x = 0.5 + 0.33 * Math.sin(1.55*a + k*1.57)
                    y = 0.08 + 0.8*u + 0.06*Math.cos(1.55*a + k*1.57)
                } else if (kind === 1) {
                    x = 0.5 + (0.22+0.068*k)*Math.cos(a)
                    y = 0.5 + (0.11+0.059*k)*Math.sin(a) + 0.11*Math.sin(3*a + 0.5*k)
                } else {
                    x = 0.5 + (u-0.5)*(0.42+k*0.14)
                    y = 0.12 + k*0.13 + (u-0.5)*(u-0.5)*(2.8-0.56*k)
                }
                c.fillStyle = ["#77e6cf", "#bbacff", "#ff9879"][kind]
                c.globalAlpha = 0.4 + (i%5)*0.15
                c.fillRect(Math.round(x*(width-2)), Math.round(y*(height-2)), i%3 ? 1 : 2, 2)
            }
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

    Rectangle {
        id: bar
        width: parent.width; height: app.compact ? 56 : 66
        color: "#151d27"
        Row {
            x: 24; anchors.verticalCenter: parent.verticalCenter; spacing: 12
            Particles { width: 35; height: 36; kind: 0 }
            Ink { height: 36; text: "산란"; font.pixelSize: 21; font.bold: true; font.letterSpacing: 2 }
            Ink { height: 36; text: "  /  "; color: "#627485"; font.pixelSize: 17 }
            Ink { height: 36; text: "입자 성능 기록"; color: app.silver }
        }
        Ink {
            anchors { right: parent.right; rightMargin: 32; verticalCenter: parent.verticalCenter }
            text: "이번 측정 08     ·     지난 측정 07     ·     장면마다 24초     ·     1초 간격"
            color: app.silver; font.pixelSize: 13
        }
        Rectangle { width: parent.width; height: 1; y: parent.height - 1; color: app.edge }
    }
    Rectangle {
        id: side
        y: bar.height; height: parent.height - y; width: app.narrow ? 222 : 252
        color: "#151d27"
        Rectangle { x: parent.width - 1; width: 1; height: parent.height; color: app.edge }
        Ink { x: 24; y: app.compact ? 14 : 22; text: "측정 장면"; font.weight: Font.DemiBold; color: app.silver }
        Column {
            id: gallery
            x: 12; y: app.compact ? 44 : 56; width: parent.width - 24; spacing: 6
            Repeater {
                model: app.scenes
                delegate: Button {
                    id: tile
                    required property int index
                    required property var modelData
                    objectName: "scene" + index
                    width: gallery.width; height: app.compact ? 64 : 84
                    checked: app.scene === index
                    Accessible.name: modelData.name
                    Keys.onReturnPressed: click()
                    Keys.onEnterPressed: click()
                    onClicked: app.scene = index
                    background: Rectangle {
                        radius: 8
                        color: tile.checked ? "#263644" : tile.hovered ? "#1e2a36" : "transparent"
                        border.color: tile.visualFocus ? app.snow : tile.checked ? "#466070" : "transparent"
                    }
                    contentItem: Item {
                        Particles { x: 8; anchors.verticalCenter: parent.verticalCenter; width: 48; height: 46; kind: tile.index }
                        Ink { x: 72; y: parent.height/2 - 24; text: "0" + (tile.index+1); font.pixelSize: 12; color: app.silver }
                        Ink { x: 72; y: parent.height/2 - 6; text: tile.modelData.name; font.pixelSize: 16; font.weight: Font.DemiBold }
                    }
                }
            }
        }
        Rectangle {
            id: divider
            y: gallery.y + gallery.height + (app.compact ? 14 : 22); width: parent.width; height: 1; color: app.edge
        }
        Ink { x: 24; y: divider.y + (app.compact ? 13 : 20); text: "저장한 지점"; font.weight: Font.DemiBold }
        Ink {
            x: side.width - 30 - width; y: divider.y + (app.compact ? 13 : 20)
            text: app.bookmarks.length; color: app.mint; font.bold: true
        }
        ListView {
            id: savedList
            x: 12; width: parent.width - 18; y: divider.y + (app.compact ? 46 : 56)
            readonly property int stride: app.compact ? 44 : 48
            height: stride * Math.floor((parent.height - y - 4) / stride) - 4
            activeFocusOnTab: count > 0
            keyNavigationEnabled: true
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
        anchors { top: bar.bottom; left: side.right; right: parent.right; bottom: parent.bottom; leftMargin: 32; rightMargin: 32 }
        Ink { y: app.compact ? 12 : 22; text: "장면 0" + (app.scene+1); color: app.silver; font.pixelSize: 13 }
        Ink { y: app.compact ? 31 : 42; text: app.scenes[app.scene].name; font.bold: true; font.pixelSize: 28 }
        Row {
            y: app.compact ? 33 : 44; anchors.right: parent.right; spacing: 26
            Repeater {
                model: ["평균  " + (app.series.reduce((a,b) => a+b, 0) / app.series.length).toFixed(1) + " ms",
                        "최대  " + Math.max(...app.series) + " ms",
                        "기준 초과  " + app.overCount + "초"]
                Ink { required property string modelData; text: modelData; height: 42; color: app.silver }
            }
        }

        Rectangle {
            id: comparison
            y: app.compact ? 84 : 103
            width: parent.width; height: app.compact ? 104 : 114
            readonly property int inset: app.narrow ? 16 : 20
            radius: 10; color: "#191f29"; border.color: "#323b49"

            Row {
                x: comparison.inset; y: app.compact ? 12 : 16; spacing: app.narrow ? 12 : 18
                Ink {
                    text: "새로 초과한 구간  " + app.spans.length + "개"
                    height: 24; font.pixelSize: 16; font.weight: Font.DemiBold
                    color: app.spans.length ? app.orange : app.snow
                }
                Ink {
                    text: "측정 07에서 16 ms 이하  →  측정 08에서 16 ms 초과"
                    height: 24; font.pixelSize: 13; color: app.silver
                }
            }

            Ink {
                visible: !app.spans.length
                x: comparison.inset; height: 42
                anchors.verticalCenter: saveRange.verticalCenter
                text: app.overCount ? "이번에 기준을 넘은 " + app.overCount + "개 지점은 지난번에도 모두 16 ms를 넘었습니다."
                                    : "이번 측정에서는 모든 지점이 16 ms 이내입니다."
            }

            Row {
                id: choices
                x: comparison.inset
                anchors.verticalCenter: saveRange.verticalCenter
                spacing: app.narrow ? 8 : 10
                Repeater {
                    id: rangeButtons
                    model: app.spans
                    delegate: Button {
                        id: range
                        required property int index
                        required property var modelData
                        readonly property bool complete: !app.missing(modelData).length
                        objectName: "range" + index
                        text: app.spanLabel(modelData)
                        Accessible.name: text + " 구간 선택" + (complete ? ", 모두 저장됨" : "")
                        checked: app.chosen === index
                        width: Math.min(168, Math.floor((saveRange.x - choices.x - 22 - choices.spacing*(app.spans.length-1))/Math.max(1,app.spans.length)))
                        height: 42
                        hoverEnabled: true
                        onClicked: app.chooseRun(index)
                        Keys.onReturnPressed: click()
                        Keys.onEnterPressed: click()
                        background: Rectangle {
                            radius: 7
                            color: range.down ? "#5c3f3b" : range.checked ? "#493331" : range.hovered ? "#354253" : "#242e3a"
                            border.width: range.visualFocus || range.checked ? 2 : 1
                            border.color: range.visualFocus ? app.snow : range.checked ? app.orange : "#435064"
                        }
                        contentItem: Item {
                            Ink {
                                anchors.centerIn: parent
                                text: range.text
                                font.weight: Font.DemiBold
                                color: range.checked ? "#ffb195" : app.snow
                            }
                            SavedMark {
                                anchors { right: parent.right; rightMargin: 4; verticalCenter: parent.verticalCenter }
                                visible: range.complete
                            }
                        }
                    }
                }
            }
            Ink {
                anchors.horizontalCenter: saveRange.horizontalCenter
                visible: app.spans.length > 0
                height: 24; y: app.compact ? 12 : 16
                text: !app.selectedRun ? "저장할 구간을 선택하세요" :
                      saveRange.complete ? "저장한 지점  총 " + app.bookmarks.length + "개" :
                      app.runSize + "개 지점 중 " + (app.runSize-app.unsaved.length) + "개 저장됨"
                color: app.silver; font.pixelSize: 13
            }
            Action {
                id: saveRange
                objectName: "saveRange"
                visible: app.spans.length > 0
                anchors { right: parent.right; rightMargin: comparison.inset; bottom: parent.bottom; bottomMargin: app.compact ? 16 : 20 }
                width: app.narrow ? 180 : 208
                complete: !!app.selectedRun && app.unsaved.length === 0
                enabled: app.unsaved.length > 0
                accent: enabled
                text: !app.selectedRun ? "구간 저장" :
                      app.spanLabel(app.selectedRun) + (complete ? "   저장 완료" : "   " + app.unsaved.length + "개 추가 저장")
                Accessible.name: text + (enabled ? ", 저장한 지점에 추가" : "")
                onClicked: app.saveRun()
            }
        }

        Item {
            id: chartHeader
            y: comparison.y + comparison.height + (app.compact ? 15 : 22)
            height: 26; width: parent.width
            Ink {
                height: 26; text: "측정 08  ·  초별 평균 프레임 시간"
                font.pixelSize: 16; font.weight: Font.DemiBold
            }
            Row {
                spacing: app.narrow ? 15 : 22; anchors.right: parent.right
                Repeater {
                    model: ["16 ms 이하", "두 번 모두 초과", "새로 초과"]
                    Row {
                        required property int index
                        required property string modelData
                        spacing: 7
                        Rectangle { y: 8; width: 10; height: 10; radius: 2; color: [app.mint, app.previousOver, app.orange][index] }
                        Ink { height: 26; text: modelData; font.pixelSize: 13; color: app.silver }
                    }
                }
            }
        }
        Item {
            id: plot
            anchors {
                top: chartHeader.bottom; topMargin: app.compact ? 26 : 34
                bottom: readout.top; bottomMargin: app.compact ? 53 : 63
                left: parent.left; leftMargin: 46; right: parent.right
            }
            function edgeAt(i) { return Math.round(width * i / app.series.length) }
            Repeater {
                model: app.spans
                delegate: Item {
                    id: band
                    required property int index
                    required property var modelData
                    readonly property bool selected: app.chosen === index
                    x: plot.edgeAt(modelData.start - 1)
                    width: plot.edgeAt(modelData.end) - x
                    y: -11
                    height: plot.height + 44 - y
                    Rectangle {
                        visible: band.selected
                        width: parent.width; height: parent.height
                        radius: 4; color: "#2d2326"
                    }
                    Rectangle {
                        x: 3; width: parent.width-6; height: band.selected ? 4 : 2
                        color: app.orange; radius: 1
                    }
                    Rectangle { x: 3; width: 2; height: 6; color: app.orange }
                    Rectangle { x: parent.width-5; width: 2; height: 6; color: app.orange }
                }
            }
            Repeater {
                model: [24,16,8,0]
                delegate: Rectangle {
                    required property int modelData
                    width: plot.width; y: Math.round(plot.height * (1-modelData/24)); height: 1
                    color: modelData === app.limit ? "#758291" : app.edge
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
                delegate: Button {
                    id: sample
                    required property int index
                    required property int modelData
                    readonly property color tint: modelData <= app.limit ? app.mint : app.newlyOver(index+1) ? app.orange : app.previousOver
                    readonly property bool stored: app.indexOfPoint(app.scene,index+1) >= 0
                    objectName: "sample" + (index+1)
                    x: plot.edgeAt(index)
                    width: plot.edgeAt(index+1) - x
                    height: plot.height + 44
                    checked: app.second === index + 1
                    focusPolicy: checked || activeFocus ? Qt.StrongFocus : Qt.ClickFocus
                    Accessible.name: (index+1) + "초 " + modelData + "밀리초, 지난 측정 " + app.previous[app.scene][index] + "밀리초" + (stored ? ", 저장됨" : "")
                    onClicked: app.second = index + 1
                    background: Rectangle {
                        radius: 4
                        color: sample.checked ? "#25edf5ff" : sample.hovered ? "#13edf5ff" : "transparent"
                        border.color: sample.visualFocus ? app.snow : "transparent"
                    }
                    contentItem: Item {}
                    Rectangle {
                        width: Math.round(parent.width*0.62); height: Math.round(plot.height*sample.modelData/24)
                        y: plot.height - height; anchors.horizontalCenter: parent.horizontalCenter
                        radius: 3; color: sample.tint; opacity: sample.checked || sample.hovered ? 1 : 0.84
                        border.width: sample.checked ? 2 : 0; border.color: app.snow
                    }
                    Ink {
                        y: plot.height + 5; anchors.horizontalCenter: parent.horizontalCenter
                        text: sample.index+1; font.pixelSize: 13; font.bold: sample.checked
                        color: sample.checked ? app.snow : app.silver
                    }
                    SavedMark {
                        y: plot.height + 28; anchors.horizontalCenter: parent.horizontalCenter
                        visible: sample.stored
                    }
                }
            }
            Ink { x: -19; y: plot.height + 5; text: "초"; color: app.silver; font.pixelSize: 13 }
        }
        Rectangle {
            id: readout
            anchors { bottom: parent.bottom; bottomMargin: app.compact ? 39 : 46 }
            width: parent.width; height: app.compact ? 78 : 90; radius: 10; color: "#1a232f"; border.color: app.edge
            Row {
                x: app.narrow ? 14 : 20; spacing: app.narrow ? 6 : 10; anchors.verticalCenter: parent.verticalCenter
                Action { id: back; objectName: "back"; width: 40; text: "←"; Accessible.name: "이전 초"; enabled: app.second > 1; onClicked: app.step(-1) }
                Ink { width: 60; height: 42; text: app.second + "초"; horizontalAlignment: Text.AlignHCenter; font.pixelSize: 18; font.bold: true }
                Action { id: forward; objectName: "forward"; width: 40; text: "→"; Accessible.name: "다음 초"; enabled: app.second < app.series.length; onClicked: app.step(1) }
            }
            Rectangle { x: app.narrow ? 181 : 203; anchors.verticalCenter: parent.verticalCenter; height: 46; width: 1; color: "#384455" }
            Row {
                x: app.narrow ? 200 : 233
                spacing: app.narrow ? 12 : 20
                anchors.verticalCenter: parent.verticalCenter
                Column {
                    width: 67
                    Ink { height: 21; text: "측정 07"; color: app.silver; font.pixelSize: 12 }
                    Ink { height: 30; text: app.oldValue + " ms"; color: app.silver; font.pixelSize: 19; font.weight: Font.DemiBold }
                }
                Ink { height: 51; text: "→"; color: app.silver; font.pixelSize: 17 }
                Column {
                    width: 80
                    Ink { height: 21; text: "측정 08"; color: app.silver; font.pixelSize: 12 }
                    Ink { height: 30; text: app.value + " ms"; font.pixelSize: 23; font.bold: true }
                }
                Column {
                    Ink {
                        height: 21
                        text: app.value <= app.limit ? "기준 이내" : app.oldValue > app.limit ? "두 번 모두 초과" : "새로 초과"
                        color: app.value <= app.limit ? app.mint : app.oldValue > app.limit ? app.previousOver : app.orange
                        font.weight: Font.DemiBold
                    }
                    Ink {
                        height: 30; color: app.silver; font.pixelSize: 13
                        text: app.value === app.limit ? "기준과 같음" : "기준보다 " + Math.abs(app.value-app.limit) + (app.value > app.limit ? " ms 높음" : " ms 낮음")
                    }
                }
            }
            Action {
                objectName: "toggle"; width: app.narrow ? 120 : 130
                anchors { right: parent.right; rightMargin: app.narrow ? 14 : 20; verticalCenter: parent.verticalCenter }
                accent: app.savedIndex < 0 && !saveRange.enabled
                text: app.savedIndex < 0 ? "＋  지점 저장" : "저장 해제"
                Accessible.name: app.second + "초 " + text
                onClicked: app.togglePoint()
            }
        }
        Ink {
            y: readout.y + readout.height + 9; text: "막대를 선택하거나 ← → 키로 한 초씩 이동하세요."
            font.pixelSize: 12; color: app.silver
        }
        Row {
            anchors.right: parent.right
            y: readout.y + readout.height + 9; spacing: 7
            SavedMark { y: 4 }
            Ink { text: "저장한 지점"; font.pixelSize: 12; color: app.silver }
        }
    }
}
