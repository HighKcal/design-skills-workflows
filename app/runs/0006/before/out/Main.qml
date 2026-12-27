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
    readonly property int savedIndex: bookmarks.findIndex(p => p.scene === scene && p.second === second)
    property var bookmarks: [{scene:0, second:14}, {scene:2, second:10}, {scene:1, second:23}]
    readonly property var previous: scenes[scene].previous
    readonly property var comparison: comparisons[scene]
    readonly property var selectedRun: comparison.runs.find(r => r.first <= second && second <= r.last) || null
    readonly property int runLength: selectedRun ? selectedRun.last - selectedRun.first + 1 : 0
    readonly property var pending: {
        const additions = []
        if (selectedRun) {
            for (let t = selectedRun.first; t <= selectedRun.last; ++t) {
                if (!bookmarks.some(p => p.scene === scene && p.second === t))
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
    function saveRun() {
        if (!pending.length) return
        bookmarks = pending.concat(bookmarks)
        savedList.positionViewAtBeginning()
    }
    function selectPoint(s, t) { scene = s; second = t }
    function removePoint(i) { bookmarks = bookmarks.filter((p,j) => j !== i) }
    function togglePoint() {
        if (savedIndex >= 0) removePoint(savedIndex)
        else {
            bookmarks = [{scene: scene, second: second}].concat(bookmarks)
            savedList.positionViewAtBeginning()
        }
    }
    Shortcut { sequence: "Left"; enabled: app.second > 1; onActivated: --app.second }
    Shortcut { sequence: "Right"; enabled: app.second < app.series.length; onActivated: ++app.second }

    component Ink: Text {
        font.family: app.font.family
        font.pixelSize: 14
        color: app.snow
        verticalAlignment: Text.AlignVCenter
    }
    component Action: Button {
        id: act
        property bool accent: false
        property bool primary: false
        height: 42
        hoverEnabled: true
        opacity: enabled ? 1 : 0.68
        background: Rectangle {
            radius: 7
            color: act.down ? "#395563" : act.primary ? (act.hovered ? "#ffb79e" : app.orange) : act.accent ? (act.hovered ? "#a0f1e1" : app.mint) :
                   act.hovered ? "#303e4c" : "#202a36"
            border.color: act.visualFocus ? app.snow : act.primary || act.accent ? "transparent" : "#3c4958"
            border.width: act.visualFocus ? 2 : 1
        }
        contentItem: Ink {
            text: act.text; font.weight: Font.DemiBold
            color: act.primary && !act.down ? "#2a1813" : act.accent && !act.down ? "#0a2422" : app.snow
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

    Rectangle {
        id: bar
        width: parent.width; height: app.compact ? 58 : 66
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
                delegate: Button {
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
            readonly property int pitch: app.compact ? 42 : 46
            x: 12; width: parent.width - 18; y: divider.y + (app.compact ? 48 : 54)
            height: pitch * Math.floor((parent.height - y - 4) / pitch) - 4
            clip: true; spacing: 4
            model: app.bookmarks
            ScrollBar.vertical: ScrollBar { policy: savedList.contentHeight > savedList.height ? ScrollBar.AlwaysOn : ScrollBar.AlwaysOff }
            Ink { x: 12; y: 10; visible: !savedList.count; text: "저장한 지점이 없습니다."; color: app.silver; font.pixelSize: 13 }
            delegate: Button {
                id: saved
                required property var modelData
                required property int index
                objectName: "saved" + index
                width: savedList.width - 10; height: savedList.pitch - 4
                highlighted: app.savedIndex === index
                Accessible.name: app.scenes[modelData.scene].name + " " + modelData.second + "초"
                onClicked: app.selectPoint(modelData.scene, modelData.second)
                background: Rectangle {
                    radius: 6; color: saved.highlighted ? "#23393e" : saved.hovered ? "#202c37" : "transparent"
                    border.color: saved.visualFocus ? app.snow : "transparent"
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
                bottom: runStrip.top; bottomMargin: app.compact ? 32 : 38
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
                model: app.series
                delegate: Button {
                    id: sample
                    required property int index
                    required property int modelData
                    readonly property color tint: app.tintFor(modelData, app.previous[index])
                    objectName: "sample" + (index+1)
                    x: plot.boundary(index)
                    width: plot.boundary(index+1) - x
                    height: runStrip.y - plot.y
                    checked: app.second === index + 1
                    hoverEnabled: true
                    Accessible.name: (index+1) + "초, 이번 " + modelData + "밀리초, 지난번 " + app.previous[index] + "밀리초"
                    onClicked: app.second = index + 1
                    background: Rectangle {
                        radius: 4; y: -8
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
                    Ink {
                        y: plot.height + 5; anchors.horizontalCenter: parent.horizontalCenter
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
            height: app.compact ? 32 : 36
            Ink { x: -46; height: parent.height; text: "구간"; color: app.silver; font.pixelSize: 13 }
            Rectangle {
                width: parent.width; height: parent.height; radius: 5; color: "#151d27"
                visible: app.comparison.count === 0
                Ink { anchors.centerIn: parent; text: "이번에만 초과한 구간이 없습니다."; font.pixelSize: 13; color: app.silver }
            }
            Repeater {
                model: app.comparison.runs
                delegate: Button {
                    id: band
                    required property var modelData
                    objectName: "range" + modelData.first
                    x: plot.boundary(modelData.first-1)
                    width: plot.boundary(modelData.last) - x
                    height: runStrip.height
                    checked: app.second >= modelData.first && app.second <= modelData.last
                    hoverEnabled: true
                    padding: 0
                    Accessible.name: app.span(modelData) + " 구간 선택"
                    onClicked: app.second = modelData.first
                    background: Rectangle {
                        radius: 5
                        color: band.checked ? app.orange : band.hovered ? "#573b38" : "#34282a"
                        border.color: band.visualFocus ? app.snow : band.checked || band.hovered ? app.orange : "#b27160"
                        border.width: band.visualFocus ? 2 : 1
                    }
                    contentItem: Ink {
                        text: app.span(band.modelData)
                        color: band.checked ? "#281611" : "#ffb097"
                        font.weight: Font.DemiBold; font.pixelSize: app.narrow ? 12 : 13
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
            readonly property int split: app.narrow ? 218 : 250
            readonly property int inset: app.narrow ? 16 : 22
            readonly property int actionWidth: app.narrow ? 146 : 162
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
                    Ink { text: "이번에만 초과"; color: app.orange; font.weight: Font.DemiBold }
                    Ink { text: app.comparison.runs.length + "구간 · " + app.comparison.count + "초"; font.weight: Font.DemiBold }
                }
                Ink {
                    x: readout.inset; y: parent.height/2 + 2; text: "07은 16 ms 이하, 08은 초과"
                    font.pixelSize: 13; color: app.silver
                }
                Row {
                    x: readout.split + readout.inset; anchors.verticalCenter: parent.verticalCenter; spacing: 18
                    visible: !!app.selectedRun
                    Ink { height: 42; text: app.selectedRun ? app.span(app.selectedRun) : ""; font.pixelSize: 21; font.bold: true }
                    Ink {
                        height: 42; color: app.silver
                        text: app.runLength + "개 중 " + (app.runLength - app.pending.length) + "개 저장됨"
                    }
                }
                Ink {
                    visible: !app.selectedRun
                    x: readout.split + readout.inset; anchors.verticalCenter: parent.verticalCenter
                    text: app.comparison.count ? "시간축 아래에서 구간을 선택하세요."
                          : app.overCount ? "이번에 초과한 " + app.overCount + "초 모두 지난번에도 초과했습니다."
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
                    text: enabled ? "구간 저장   +" + app.pending.length + "개" : app.selectedRun ? "구간 저장 완료" : "구간 저장"
                    Accessible.name: app.selectedRun ? app.span(app.selectedRun) + " " + text : text
                    onClicked: app.saveRun()
                }
            }
            Item {
                y: parent.height/2; height: parent.height/2; width: parent.width
                Row {
                    x: (readout.split - width)/2; spacing: 10; anchors.verticalCenter: parent.verticalCenter
                    Action { objectName: "back"; width: 40; text: "←"; Accessible.name: "이전 초"; enabled: app.second > 1; onClicked: --app.second }
                    Ink { width: 60; height: 42; text: app.second + "초"; horizontalAlignment: Text.AlignHCenter; font.pixelSize: 18; font.bold: true }
                    Action { objectName: "forward"; width: 40; text: "→"; Accessible.name: "다음 초"; enabled: app.second < app.series.length; onClicked: ++app.second }
                }
                Row {
                    x: readout.split + readout.inset; spacing: 18; anchors.verticalCenter: parent.verticalCenter
                    Ink { height: 46; text: app.value + " ms"; font.pixelSize: 24; font.bold: true }
                    Column {
                        Ink {
                            height: 24; color: app.tintFor(app.value, app.previous[app.second-1])
                            text: app.value > app.limit ? "기준 " + (app.value-app.limit) + " ms 초과" : "기준 이내"
                        }
                        Ink { height: 22; text: "지난 측정 07    " + app.previous[app.second-1] + " ms"; color: app.silver; font.pixelSize: 13 }
                    }
                }
                Action {
                    objectName: "toggle"; width: readout.actionWidth
                    anchors { right: parent.right; rightMargin: readout.inset; verticalCenter: parent.verticalCenter }
                    accent: app.savedIndex < 0
                    text: accent ? "＋  지점 저장" : "지점 저장 해제"
                    onClicked: app.togglePoint()
                }
            }
        }
        Ink {
            y: readout.y + readout.height + (app.compact ? 6 : 10)
            text: (app.comparison.count ? "구간을 선택하면 첫 초로 이동합니다.   " : "")
                  + "막대를 선택하거나 ← → 키로 한 초씩 이동하세요."
            font.pixelSize: 12; color: app.silver
        }
    }
}
