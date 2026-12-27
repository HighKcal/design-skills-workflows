import QtQuick
import QtQuick.Controls

ApplicationWindow {
    visible: true
    width: 360
    height: 720
    property int total: 0
    color: "#faf7ee"
    FocusScope {
        anchors.fill: parent
        focus: true
        objectName: "scope"
        Button {
            id: action
            objectName: "add"
            anchors.centerIn: parent
            width: 160
            height: 54
            focus: true
            text: "한 장 추가"
            onClicked: total++
        }
        Rectangle {
            anchors.bottom: action.top
            anchors.horizontalCenter: parent.horizontalCenter
            width: 160
            height: 90
            color: total % 2 ? "#fe8000" : "#2458ab"
            Text {
                anchors.centerIn: parent
                text: total + "장"
                color: "#ffffff"
            }
        }
        MouseArea {
            anchors.fill: action
            enabled: total === 2
        }
    }
}
