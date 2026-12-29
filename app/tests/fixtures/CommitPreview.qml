import QtQuick
import QtQuick.Controls

// Intentionally wrong. Compare the preview and button *before* the shortcut.
ApplicationWindow {
    id: panel
    visible: true
    width: 640; height: 240
    property string sent: "이현"
    property string draft: "이현"
    readonly property bool composing: name.inputMethodComposing
    property alias input: name.text
    property alias ready: take.enabled
    property alias caption: take.text
    onClosing: sign.close()

    function readBack() {
        if (!composing) draft = name.text
    }
    function send() {
        if (composing) return
        readBack()
        sent = draft
    }

    TextField {
        id: name
        x: 20; y: 20; width: 300; height: 60
        font.pixelSize: 24
        text: "이현"
        onTextEdited: if (!inputMethodComposing) panel.readBack()
        onInputMethodComposingChanged: if (!inputMethodComposing) panel.readBack()
    }
    Text {
        x: 20; y: 110
        text: "준비   " + panel.draft
        font.pixelSize: 24
    }
    Button {
        id: take
        x: 360; y: 20; width: 250; height: 60
        font.pixelSize: 21
        text: panel.draft + " 보내기    F5"
        enabled: !panel.composing && panel.draft !== panel.sent
        onClicked: panel.send()
    }
    Shortcut { sequence: "F5"; onActivated: panel.send() }

    Window {
        id: sign
        width: 450; height: 220
        visible: true
        transientParent: null
        Text {
            anchors.centerIn: parent
            font.pixelSize: 60
            text: panel.sent
        }
    }
}
