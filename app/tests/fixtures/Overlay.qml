import QtQuick
import QtQuick.Controls

ApplicationWindow {
    id: stage
    visible: true
    width: 360
    height: 720
    Button {
        anchors.centerIn: parent
        text: "서랍 열기"
        objectName: "open"
        onClicked: panel.open()
    }
    Popup {
        id: panel
        parent: Overlay.overlay
        anchors.centerIn: parent
        width: 220
        height: 180
        modal: true
        focus: true
        closePolicy: Popup.CloseOnEscape
        Overlay.modal: Rectangle { color: "#80000000" }
        onOpened: rows.itemAt(1).forceActiveFocus(Qt.PopupFocusReason)
        contentItem: Column {
            Repeater {
                id: rows
                model: 3
                Button {
                    required property int index
                    width: parent.width
                    height: 50
                    objectName: "slot" + index
                    text: (index + 1) + "번 서랍"
                    onClicked: panel.close()
                }
            }
        }
    }
}
