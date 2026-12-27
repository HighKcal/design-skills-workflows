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
    readonly property int limit: 16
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
    readonly property var spans: {
        let result = []
        for (let i = 0; i < series.length; ++i) {
            if (series[i] <= limit || previous[scene][i] > limit) continue
            const last = result[result.length - 1]
            if (last && last.hi === i) last.hi = i+1
            else result.push({lo:i+1,hi:i+1})
        }
        return result
    }
    function label(r) { return r.lo === r.hi ? r.lo + "초" : r.lo+"–"+r.hi+"초" }
    function spanFor(t) { return spans.findIndex(r=>r.lo<=t && r.hi>=t) }
    readonly property var selectedSpan: spans[pick]
    readonly property var pending: {
        let points=[]
        if (selectedSpan) {
            for (let i = selectedSpan.lo; i <= selectedSpan.hi; ++i)
                if (!bookmarks.some(p=>p.scene===scene && p.second===i)) points.push({scene:scene,second:i})
        }
        return points
    }
    function saveSpan() {
        if (!pending.length) return
        bookmarks=pending.concat(bookmarks)
        savedList.positionViewAtBeginning()
    }
    property int pick: -1
    onSceneChanged: pick=-1
    property int scene: 0
    property int second: 14
    readonly property var series: scenes[scene].series
    readonly property int value: series[second - 1]
    readonly property int savedIndex: bookmarks.findIndex(p => p.scene === scene && p.second === second)
    property var bookmarks: [{scene:0, second:14}, {scene:2, second:10}, {scene:1, second:23}]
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
        height: 42
        hoverEnabled: true
        opacity: enabled ? 1 : 0.4
        background: Rectangle {
            radius: 7
            color: act.down ? "#395563" : act.accent ? (act.hovered ? "#a0f1e1" : app.mint) :
                   act.hovered ? "#303e4c" : "#202a36"
            border.color: act.visualFocus ? app.snow : act.accent ? "transparent" : "#3c4958"
            border.width: act.visualFocus ? 2 : 1
        }
        contentItem: Ink {
            text: act.text; font.weight: Font.DemiBold
            color: act.accent && !act.down ? "#0a2422" : app.snow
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
        width: parent.width; height: 66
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
            text: "측정  07  →  08     ·     장면마다 24초     ·     1초 간격"
            color: app.silver; font.pixelSize: 13
        }
        Rectangle { width: parent.width; height: 1; y: parent.height - 1; color: app.edge }
    }
    Rectangle {
        id: side
        y: bar.height; height: parent.height - y; width: app.width >= 1150 ? 252 : 222
        color: "#151d27"
        Rectangle { x: parent.width - 1; width: 1; height: parent.height; color: app.edge }
        Ink { x: 24; y: 22; text: "측정 장면"; font.weight: Font.DemiBold; color: app.silver }
        Column {
            id: gallery
            x: 12; y: 56; width: parent.width - 24; spacing: 6
            Repeater {
                model: app.scenes
                delegate: Button {
                    id: tile
                    required property int index
                    required property var modelData
                    objectName: "scene" + index
                    width: gallery.width; height: app.height >= 730 ? 84 : 68
                    checked: app.scene === index
                    Accessible.name: modelData.name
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
            y: gallery.y + gallery.height + 22; width: parent.width; height: 1; color: app.edge
        }
        Ink { x: 24; y: divider.y + 20; text: "저장한 지점"; font.weight: Font.DemiBold }
        Ink {
            x: side.width - 30 - width; y: divider.y + 20
            text: app.bookmarks.length; color: app.mint; font.bold: true
        }
        ListView {
            id: savedList
            x: 12; width: parent.width - 18; y: divider.y + 56; height: 48 * Math.floor((parent.height - y - 6) / 48) - 4
            clip: true; spacing: 4
            model: app.bookmarks
            ScrollBar.vertical: ScrollBar { policy: savedList.contentHeight > savedList.height ? ScrollBar.AlwaysOn : ScrollBar.AlwaysOff }
            Ink { x: 12; y: 10; visible: !savedList.count; text: "저장한 지점이 없습니다."; color: app.silver; font.pixelSize: 13 }
            delegate: Button {
                id: saved
                required property var modelData
                required property int index
                objectName: "saved" + index
                width: savedList.width - 8; height: 44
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
        anchors { top: bar.bottom; left: side.right; right: parent.right; bottom: parent.bottom; leftMargin: 32; rightMargin: 32 }
        Ink { y: 22; text: "장면 0" + (app.scene+1); color: app.silver; font.pixelSize: 13 }
        Ink { y: 42; text: app.scenes[app.scene].name; font.bold: true; font.pixelSize: 28 }
        Row {
            y: 44; anchors.right: parent.right; spacing: 26
            Repeater {
                model: ["평균  " + (app.series.reduce((a,b) => a+b, 0) / app.series.length).toFixed(1) + " ms",
                        "최대  " + Math.max(...app.series) + " ms",
                        "기준 초과  " + app.series.filter(v => v > app.limit).length + "초"]
                Ink { required property string modelData; text: modelData; height: 42; color: app.silver }
            }
        }
        Rectangle { y: 104; width: parent.width; height: 1; color: app.edge }
        Ink { y: 124; text: "초별 평균 프레임 시간"; font.pixelSize: 16; font.weight: Font.DemiBold }
        Row {
            y: 125; spacing: 20; anchors.right: parent.right
            Repeater {
                model: ["16 ms 이하", "연속 초과", "새로 초과"]
                Row {
                    required property int index
                    required property string modelData
                    spacing: 7
                    Rectangle { y: 7; width: 10; height: 10; radius: 2; color: [app.mint, "#ab94d3", app.orange][index] }
                    Ink { height: 24; text: modelData; font.pixelSize: 13; color: app.silver }
                }
            }
        }

        Item {
            y: 165; width: parent.width; height: 56
            Row {
                spacing: 8
                Ink { height: 42; text: app.spans.length ? "새로 초과한 구간   " : "새로 초과한 구간이 없습니다." }
                Repeater {
                    model: app.spans
                    delegate: Action {
                        required property int index
                        required property var modelData
                        width: modelData.lo===modelData.hi ? 60 : 96
                        objectName: "span"+index
                        text: app.label(modelData)
                        accent: index===app.pick
                        onClicked: {
                            app.pick=index
                            app.second=modelData.lo
                        }
                    }
                }
            }

            Action {
                objectName: "saveSpan"
                anchors.right: parent.right; width: 170
                enabled: app.pending.length>0
                text: !app.selectedSpan ? "구간 선택" : app.pending.length ? app.label(app.selectedSpan)+"  "+app.pending.length+"개 저장" : "모두 저장됨"
                accent: true
                onClicked: app.saveSpan()
            }
        }
        Item {
            id: plot
            anchors { top: parent.top; topMargin: 256; bottom: readout.top; bottomMargin: 60; left: parent.left; leftMargin: 46; right: parent.right }

            Rectangle {
                visible: !!app.selectedSpan
                x: app.selectedSpan ? plot.width*(app.selectedSpan.lo-1)/24 : 0
                width: app.selectedSpan ? plot.width*(app.selectedSpan.hi-app.selectedSpan.lo+1)/24 : 0
                height: parent.height + 35; color: "#352828"
            }
            Repeater {
                model: [24,16,8,0]
                delegate: Rectangle {
                    required property int modelData
                    width: plot.width; y: Math.round(plot.height * (1-modelData/24)); height: 1
                    color: modelData === app.limit ? "#758291" : app.edge
                    Ink {
                        x: -46; anchors.verticalCenter: parent.verticalCenter
                        text: modelData + (modelData === 24 ? " ms" : ""); font.pixelSize: 12; color: app.silver
                    }
                }
            }
            Repeater {
                model: app.series
                delegate: Button {
                    id: sample
                    required property int index
                    required property int modelData
                    readonly property color tint: modelData > app.limit ? (app.spanFor(index+1)>=0 ? app.orange : "#ab94d3") : app.mint
                    objectName: "sample" + (index+1)
                    x: Math.round(plot.width * index / app.series.length)
                    width: Math.round(plot.width * (index+1) / app.series.length) - x
                    height: plot.height + 36
                    checked: app.second === index + 1
                    Accessible.name: (index+1) + "초 " + modelData + "밀리초"
                    onClicked: app.second = index + 1
                    background: Rectangle {
                        radius: 4; y: -8
                        color: sample.checked ? "#25edf5ff" : sample.hovered ? "#13edf5ff" : "transparent"
                        border.color: sample.visualFocus ? app.snow : "transparent"
                    }
                    contentItem: Item {}
                    Rectangle {
                        width: Math.round(parent.width*0.62); height: Math.round(plot.height*sample.modelData/24)
                        y: plot.height - height; anchors.horizontalCenter: parent.horizontalCenter
                        radius: 3; color: sample.tint; opacity: sample.checked || sample.hovered ? 1 : 0.78
                        border.width: sample.checked ? 2 : 0; border.color: app.snow
                    }
                    Ink {
                        y: plot.height + 6; anchors.horizontalCenter: parent.horizontalCenter
                        text: sample.index+1; font.pixelSize: 13; font.bold: sample.checked
                        color: sample.checked ? app.snow : app.silver
                    }
                }
            }
            Ink { x: -19; y: plot.height + 6; text: "초"; color: app.silver; font.pixelSize: 13 }
        }
        Rectangle {
            id: readout
            anchors { bottom: parent.bottom; bottomMargin: 46 }
            width: parent.width; height: 90; radius: 10; color: "#1a232f"; border.color: app.edge
            Row {
                x: 18; spacing: 10; anchors.verticalCenter: parent.verticalCenter
                Action { objectName: "back"; width: 40; text: "←"; Accessible.name: "이전 초"; enabled: app.second > 1; onClicked: --app.second }
                Ink { width: 60; height: 42; text: app.second + "초"; horizontalAlignment: Text.AlignHCenter; font.pixelSize: 18; font.bold: true }
                Action { objectName: "forward"; width: 40; text: "→"; Accessible.name: "다음 초"; enabled: app.second < app.series.length; onClicked: ++app.second }
            }
            Rectangle { x: 203; y: 22; height: 46; width: 1; color: "#384455" }
            Row {
                x: 229; spacing: 14; anchors.verticalCenter: parent.verticalCenter
                Ink { height: 44; text: app.value + " ms"; font.pixelSize: 25; font.bold: true }
                Ink {
                    height: 44; color: app.value > app.limit ? app.orange : app.mint
                    text: app.value > app.limit ? "기준 " + (app.value-app.limit) + " ms 초과" : "기준 이내"
                }
            }
            Action {
                objectName: "toggle"; width: 130
                anchors { right: parent.right; rightMargin: 20; verticalCenter: parent.verticalCenter }
                accent: app.savedIndex < 0
                text: accent ? "＋  지점 저장" : "저장 해제"
                onClicked: app.togglePoint()
            }
        }
        Ink {
            y: readout.y + readout.height + 10; text: "막대를 선택하거나 ← → 키로 한 초씩 이동하세요."
            font.pixelSize: 12; color: app.silver
        }
    }
}
