import QtQuick
Window {
    id: scene
    width: 220; height: 72; color: "white"
    property string mode: "full"
    readonly property int edge: Math.ceil(prefix.advanceWidth)
    TextMetrics { id: prefix; font: label.font; text: "한가" }
    Item {
        x: 12; y: 8; height: 56
        width: scene.mode === "parent" ? scene.edge : 196
        clip: scene.mode === "parent"
        Text {
            id: label
            text: scene.mode === "short" ? "한가" : scene.mode === "other" ? "한가온" : "한가람"
            textFormat: Text.PlainText
            font.family: "Noto Sans CJK KR"; font.pixelSize: 32
            color: "black"
            width: ["narrow", "clip", "elide"].includes(scene.mode) ? scene.edge : 196
            clip: scene.mode === "clip"
            elide: scene.mode === "elide" ? Text.ElideRight : Text.ElideNone
        }
        Rectangle {
            visible: ["cover", "half", "copy"].includes(scene.mode)
            x: scene.edge + (scene.mode === "half" ? 16 : 0)
            width: 112; height: 56; color: "white"; clip: true
            Text {
                visible: scene.mode === "copy"
                x: -parent.x; text: label.text; font: label.font; color: "black"
            }
        }
    }
}
