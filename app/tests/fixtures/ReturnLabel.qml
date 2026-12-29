import QtQuick
import QtQuick.Window

Window {
    id: host
    width: 1120; height: 720
    visible: true
    property string nameValue: "이현"
    property string origin: "모퉁이책방"
    property bool blackout: false
    // Set in a fresh copy before the first frame.
    readonly property string mode: "normal"
    readonly property bool both: mode === "both"
    function record() { return [caption.text, line.text, blackout].join("/") }

    Item {
        focus: true
        Keys.onPressed: event => {
            if (event.key === Qt.Key_A) host.nameValue = "이현"
            if (event.key === Qt.Key_B) host.nameValue = "서도윤"
            if (event.key === Qt.Key_C) host.origin = "모퉁이책상"
            if (event.key === Qt.Key_D) host.origin = "모퉁이책방"
            if (event.key === Qt.Key_K) host.blackout = !host.blackout
            event.accepted = true
        }
    }
    Window {
        width: 960; height: 540
        visible: true
        color: "#faf6e9"
        Text {
            x: 118; y: 43; height: 68
            text: "한 칸의 도시"
            font.family: "Noto Sans CJK KR"
            font.pixelSize: 40
            font.weight: Font.Black
            font.letterSpacing: -2
            color: "#0f393b"
            visible: host.mode !== "alone"
            z: host.mode === "later" ? 2 : 0
            renderType: host.both ? Text.NativeRendering : Text.QtRendering
            font.hintingPreference: host.both ? Font.PreferFullHinting : Font.PreferDefaultHinting
            verticalAlignment: Text.AlignVCenter
        }
        Text {
            id: caption
            readonly property bool hinted: host.both || host.mode === "name"
            layer.enabled: host.mode === "layer"
            renderType: hinted ? Text.NativeRendering : Text.QtRendering
            font.hintingPreference: hinted ? Font.PreferFullHinting : Font.PreferDefaultHinting
            x: 43; y: 135; width: 447; height: 213
            textFormat: Text.PlainText
            text: host.nameValue
            font.family: "Noto Sans CJK KR"
            font.weight: Font.Black
            font.pixelSize: 148
            font.letterSpacing: -6.956
            verticalAlignment: Text.AlignVCenter
            color: "#102d31"
        }
        Text {
            id: line
            x: 51; y: 344; height: 90
            text: host.origin
            textFormat: Text.PlainText
            font.family: "Noto Sans CJK KR"
            font.weight: Font.Bold
            font.pixelSize: 47
            font.letterSpacing: -1.15
            verticalAlignment: Text.AlignVCenter
            color: "#126164"
        }
        Rectangle { anchors.fill: parent; z: 3; color: "black"; visible: host.blackout }
    }
}
