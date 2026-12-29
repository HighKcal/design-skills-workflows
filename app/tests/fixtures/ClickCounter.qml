import QtQuick

Window {
    id: root
    width: 900; height: 620; visible: true
    property int singles: 0
    property int doubles: 0
    Text {
        anchors.centerIn: parent
        text: "클릭 " + root.singles + "    더블 클릭 " + root.doubles
        font.pixelSize: 32
    }
    Row {
        anchors.fill: parent
        MouseArea {
            width: parent.width / 3; height: parent.height
            onClicked: root.singles++
            Text { x: 32; y: 48; text: "클릭만 연결"; font.pixelSize: 22 }
        }
        MouseArea {
            width: parent.width / 3; height: parent.height
            onClicked: root.singles++
            onDoubleClicked: event => { root.doubles++; event.accepted = true }
            Text { x: 32; y: 48; text: "더블 클릭 수락"; font.pixelSize: 22 }
        }
        MouseArea {
            width: parent.width / 3; height: parent.height
            onClicked: root.singles++
            onDoubleClicked: event => { root.doubles++; event.accepted = false }
            Text { x: 32; y: 48; text: "더블 클릭 거부"; font.pixelSize: 22 }
        }
    }
    Window {
        transientParent: null; width: 640; height: 360; visible: true
        color: root.doubles === 1 && root.singles === 1 ? "blue"
               : root.doubles ? "red" : root.singles === 2 ? "orange"
               : root.singles === 1 ? "teal" : root.singles ? "red" : "white"
        Text { anchors.centerIn: parent; text: root.singles + " · " + root.doubles; font.pixelSize: 32 }
    }
}
