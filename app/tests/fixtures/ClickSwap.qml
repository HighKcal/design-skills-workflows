import QtQuick

Window {
    id: root
    width: 900; height: 620; visible: true
    color: "#eaf3f4"
    property bool replace: false
    property bool reveal: false
    property string receipt: ""
    Shortcut { sequence: "F4"; onActivated: root.replace = true }
    Shortcut { sequence: "F6"; onActivated: root.reveal = true }

    Text { anchors.centerIn: parent; text: "한 장 넘기기"; font.pixelSize: 32 }
    MouseArea {
        id: first
        anchors.fill: parent
        visible: !root.replace || root.receipt.length === 0
        onClicked: root.receipt += "A1"
        onDoubleClicked: root.receipt += "A2"
    }
    MouseArea {
        anchors.fill: parent
        visible: !first.visible
        onClicked: root.receipt += "B1"
        onDoubleClicked: root.receipt += "B2"
    }
    Window {
        transientParent: null; width: 640; height: 360; visible: true
        color: "#173c45"
        Text {
            anchors.centerIn: parent
            color: "white"; font.pixelSize: 52
            text: root.reveal ? root.receipt : root.receipt.replace(/[AB]/g, "")
        }
    }
}
