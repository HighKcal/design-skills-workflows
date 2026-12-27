import QtQuick

Window {
    id: win
    width: 320
    height: 432
    color: "white"

    property var names: []
    property string strategy: "right"
    property int pixels: 16
    readonly property int gutter: 48
    readonly property int totalHeight: rows.height

    function measurements() {
        let records = []
        for (let i = 0; i < entries.count; i++) {
            const row = entries.itemAt(i)
            const t = row.label
            records.push({
                top: row.y, height: row.height, width: t.width, left: t.x,
                lines: t.lineCount, truncated: t.truncated,
                family: t.fontInfo.family, px: t.fontInfo.pixelSize,
                contentHeight: t.contentHeight, contentWidth: t.contentWidth
            })
        }
        return JSON.stringify(records)
    }

    Column {
        id: rows
        width: win.width
        Repeater {
            id: entries
            model: win.names
            delegate: Item {
                id: entry
                required property string modelData
                required property int index
                property alias label: title
                width: rows.width
                height: Math.max(48, Math.ceil(title.implicitHeight) + 18)
                Text {
                    id: title
                    objectName: "name-" + (entry.index + 1)
                    x: win.gutter
                    y: Math.floor((entry.height - height) / 2)
                    width: entry.width - 2 * win.gutter
                    color: "#17202a"
                    font.family: "Noto Sans CJK KR"
                    font.pixelSize: win.pixels
                    textFormat: Text.PlainText
                    horizontalAlignment: Text.AlignLeft
                    text: entry.modelData
                    wrapMode: win.strategy === "two" || win.strategy === "wrap"
                              ? Text.Wrap : Text.NoWrap
                    maximumLineCount: win.strategy === "two" ? 2 : 2147483647
                    elide: win.strategy === "left" ? Text.ElideLeft
                         : win.strategy === "middle" ? Text.ElideMiddle
                         : win.strategy === "wrap" ? Text.ElideNone : Text.ElideRight
                }
                Rectangle {
                    x: win.gutter
                    width: title.width
                    height: 1
                    y: entry.height - 1
                    color: "#dce2e9"
                }
            }
        }
    }
}
