import QtQuick
import QtQuick.Controls

Window {
    id: root
    visible: true
    width: 360; height: 720
    color: "#f1efe7"
    property int page: -1
    property var offsets: [0,0,0,0]
    readonly property var plates: ["6쪽  등대", "12쪽  부두", "18쪽  해", "24쪽  배"]
    function nudge(d) { let next = offsets.slice(); next[page] += d; offsets = next }
    Grid {
        x: 12; y: 64; columns: 2; spacing: 12
        visible: root.page < 0
        Repeater {
            model: root.plates
            Button {
                required property int index
                required property string modelData
                width: 162; height: 260
                text: modelData + "\n\n가로  " + (root.offsets[index]/10).toFixed(1) + " mm"
                onClicked: root.page = index
            }
        }
    }
    Text { x: 12; y: 14; visible: root.page < 0; font.pixelSize: 21; text: "항구의 모양  ·  보정표" }
    Column {
        x: 12; y: 14; spacing: 14
        visible: root.page >= 0
        Button { width: 200; height: 50; text: "‹  보정표      " + (root.plates[root.page] || ""); onClicked: root.page = -1 }
        Rectangle {
            width: 336; height: 340
            Rectangle { x: 100; y: 169; width: 136; height: 2; color: "black" }
            Rectangle { x: 167; y: 102; width: 2; height: 136; color: "black" }
            Rectangle { x: 168 + 6*([4,-3,0,2][Math.max(root.page,0)]+root.offsets[Math.max(root.page,0)]); y: 170 + 6*[-2,5,-4,3][Math.max(root.page,0)]
                Rectangle { x: -68; y: -1; width: 136; height: 2; color: "tomato" }
                Rectangle { x: -1; y: -68; width: 2; height: 136; color: "tomato" }
            }
        }
        Text { text: "가로  " + (root.offsets[Math.max(root.page,0)]/10).toFixed(1) + " mm"; font.pixelSize: 22 }
        Row {
            spacing: 12
            Button { width: 162; height: 60; text: "←"; onClicked: root.nudge(-1) }
            Button { width: 162; height: 60; text: "→"; onClicked: root.nudge(1) }
        }
    }
}
