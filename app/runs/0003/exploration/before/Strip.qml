import QtQuick
import QtQuick.Controls

Window {
    id: root
    visible: true
    width: 360; height: 720
    color: "#f1efe7"
    property int page: 0
    property var offsets: [0,0,0,0]
    readonly property var plates: ["6쪽  등대", "12쪽  부두", "18쪽  해", "24쪽  배"]
    function nudge(d) { let next = offsets.slice(); next[page] += d; offsets = next }
    Column {
        x: 12; y: 18; spacing: 14
        Text { text: "항구의 모양    ·    주홍판"; font.pixelSize: 20 }
        Row {
            spacing: 4
            Repeater {
                model: root.plates
                Button {
                    required property int index
                    required property string modelData
                    width: 81; height: 52
                    text: modelData
                    highlighted: index === root.page
                    onClicked: root.page = index
                }
            }
        }
        Rectangle {
            width: 336; height: 340
            Text { x: 14; y: 12; text: root.plates[root.page] }
            Rectangle { x: 100; y: 169; width: 136; height: 2; color: "black" }
            Rectangle { x: 167; y: 102; width: 2; height: 136; color: "black" }
            Rectangle { x: 168 + 6*([4,-3,0,2][root.page]+root.offsets[root.page]); y: 170 + 6*[-2,5,-4,3][root.page]
                Rectangle { x: -68; y: -1; width: 136; height: 2; color: "tomato" }
                Rectangle { x: -1; y: -68; width: 2; height: 136; color: "tomato" }
            }
        }
        Row {
            Button { width: 68; height: 60; text: "−"; onClicked: root.nudge(-1) }
            Text { width: 200; height: 60; horizontalAlignment: Text.AlignHCenter; verticalAlignment: Text.AlignVCenter
                text: "가로  " + (root.offsets[root.page]/10).toFixed(1) + " mm"; font.pixelSize: 20 }
            Button { width: 68; height: 60; text: "+"; onClicked: root.nudge(1) }
        }
    }
}
