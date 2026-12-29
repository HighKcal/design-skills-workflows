import QtQuick
import QtQuick.Controls

Window {
    id: panel
    title: "두 창 시험"
    width: 920
    height: 500
    visible: true
    color: "#e8edf0"
    readonly property color normal: "#0c7078"
    readonly property color flash: "#ffcc4d"
    property color signalColor: normal
    property int count: 0
    property string submitted: ""
    onClosing: sign.close()

    Window {
        id: sign
        title: "상태 표시"
        transientParent: null
        width: 640
        height: 360
        visible: true
        color: panel.signalColor
        Text {
            anchors.centerIn: parent
            text: panel.count + " " + panel.submitted
            color: "#132331"
            font.pixelSize: 68
        }
    }
    Window {
        id: cover
        flags: Qt.ToolTip | Qt.FramelessWindowHint | Qt.WindowDoesNotAcceptFocus
        transientParent: sign
        visible: false
        width: 140
        height: 80
        color: "#e83333"
        Timer {
            id: vanish
            interval: 100
            onTriggered: cover.hide()
        }
    }
    Button {
        x: 24
        y: 210
        text: "잠시 가리기"
        width: 150
        height: 60
        onClicked: {
            cover.x = sign.x + 40
            cover.y = sign.y + 40
            cover.show()
            vanish.restart()
        }
    }
    Item {
        focus: true
        Keys.onReleased: event => {
            if (event.key === Qt.Key_Escape)
                panel.count = 0
            if (event.key === Qt.Key_Return && event.modifiers === Qt.ControlModifier)
                panel.count += 3
        }
    }
    Row {
        x: 24
        y: 32
        spacing: 20
        Button {
            width: 150
            height: 60
            text: "넘기기"
            onClicked: panel.count++
        }
        Button {
            width: 150
            height: 60
            text: "바로 복구"
            onClicked: {
                panel.signalColor = panel.flash
                panel.signalColor = panel.normal
            }
        }
        Button {
            width: 150
            height: 60
            text: "나중에 복구"
            onClicked: {
                panel.signalColor = panel.flash
                swap.restart()
            }
        }
        TextField {
            id: field
            objectName: "phrase"
            width: 215
            height: 60
            text: "구름"
            font.pixelSize: 24
            onAccepted: panel.submitted = text
        }
    }
    Timer {
        id: swap
        interval: 120
        onTriggered: panel.signalColor = panel.normal
    }
    Shortcut {
        sequence: "F8"
        onActivated: panel.count++
    }
    Text {
        x: 24
        y: 130
        text: "진행 " + panel.count + "    확정 " + panel.submitted
        font.pixelSize: 26
    }
}
