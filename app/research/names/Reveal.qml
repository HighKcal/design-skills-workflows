import QtQuick

// A separate experiment. Every route presents the same two rows in exactly the same position.
Names {
    id: win
    property string route: ""
    property int selected: -1
    readonly property bool fits: !full.truncated && full.contentWidth <= full.width
                                 && full.y + full.height < height
    strategy: "middle"
    pixels: 16
    Repeater {
        model: win.names.length
        delegate: MouseArea {
            required property int index
            width: win.width
            height: 48
            y: index * height
            hoverEnabled: win.route === "hover"
            pressAndHoldInterval: 360
            onEntered: if (hoverEnabled) win.selected = index
            onExited: if (hoverEnabled) win.selected = -1
            onPressAndHold: if (win.route === "hold") win.selected = index
            onReleased: if (win.route === "hold") win.selected = -1
            onClicked: if (win.route === "detail") win.selected = win.selected === index ? -1 : index
        }
    }
    Text {
        id: full
        objectName: "detail"
        visible: win.selected >= 0
        x: win.gutter
        y: win.totalHeight + 24
        width: win.width - 2 * win.gutter
        text: visible ? win.names[win.selected] : ""
        textFormat: Text.PlainText
        wrapMode: Text.Wrap
        font.family: "Noto Sans CJK KR"
        font.pixelSize: win.pixels
        color: "#17202a"
    }
}
