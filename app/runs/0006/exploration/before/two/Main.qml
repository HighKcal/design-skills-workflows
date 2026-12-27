import QtQuick
import QtQuick.Controls

ApplicationWindow {
    id: win
    visible: true
    width: 980; height:650
    color: "#10151d"
    font.family: "Noto Sans CJK KR"
    property int point: 14
    property int selected: -1
    property var saved: [14]
    readonly property var runs: [[5], [7], [12,13,14,15], [19,20,21]]
    readonly property var current: [11,12,12,15,17,20,17,15,12,14,19,22,21,20,19,16,14,15,19,20,17,16,13,11]
    function label(points) { return points.length === 1 ? points[0]+"초" : points[0]+"–"+points[points.length-1]+"초" }
    Shortcut { sequence: "Right"; onActivated: win.point=Math.min(24,win.point+1) }
    Shortcut { sequence: "Left"; onActivated: win.point=Math.max(1,win.point-1) }
    component Ink: Text { color: "#eff5f9"; font.pixelSize: 16; font.family: win.font.family }
    Ink { x: 58; y: 66; text: "나선 기둥    /    "+win.point+"초" }
    Item {
        x: 58; y: 130; width: 504; height: 240
        Rectangle { y: 80; height: 1; width: parent.width; color: "#8391a2" }
        Repeater {
            model: win.current
            Button {
                id: sample
                required property int index
                required property int modelData
                x: 21*index; width: 21; height: 274
                checked: win.point === index+1
                background: Rectangle { radius:4; color: sample.checked?"#384554":"transparent" }
                onClicked: win.point = index+1
                Rectangle {
                    y:240-height; height:sample.modelData*10; x:4; width:13; radius:2
                    color: sample.modelData<=16?"#77e6cf":"#ff9879"
                    opacity: win.selected === -1 || win.runs[win.selected].includes(sample.index+1) ? 1 : 0.33
                }
                Ink { anchors.horizontalCenter: parent.horizontalCenter; y: 245; text: sample.index+1; font.pixelSize: 11 }
            }
        }
    }
    Ink { x: 620; y: 66; text: "새로 초과한 4구간" }
    Column {
        x: 620; y: 124; spacing: 10
        Repeater {
            model: win.runs
            Row {
                id: row
                required property var modelData
                required property int index
                property var pending: modelData.filter(t=>!win.saved.includes(t))
                spacing: 8
                Button { width: 164; height:64; text:win.label(row.modelData)+"   "+(row.modelData.length-row.pending.length)+" / "+row.modelData.length; checked:row.index===win.selected; onClicked:win.selected=row.index }
                Button { width:120; height:64; enabled:row.pending.length>0; text:enabled?"구간 저장":"저장됨"; onClicked:{win.selected=row.index;win.saved=row.pending.concat(win.saved)} }
            }
        }
    }
    Ink { x: 58; y: 493; text: "저장한 지점    "+win.saved.join(", ") }
}
