import QtQuick

Window {
    id: sheet
    width: 360
    height: 240
    visible: true
    color: "#fff6e9"
    property int number: 0
    Rectangle {
        x: 20
        y: 20
        width: 140
        height: 110
        color: sheet.number % 2 ? "#0c7078" : "#213441"
        Text {
            anchors.centerIn: parent
            text: sheet.number
            font.pixelSize: 48
            color: "white"
        }
        MouseArea {
            anchors.fill: parent
            onClicked: sheet.number++
        }
    }
    Timer {
        id: deferred
        interval: 130
        onTriggered: sheet.number++
    }
    Item {
        focus: true
        Keys.onSpacePressed: deferred.restart()
    }
}
