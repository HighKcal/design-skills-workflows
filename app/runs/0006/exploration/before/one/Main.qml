import QtQuick
import QtQuick.Controls

ApplicationWindow {
    id: win
    visible: true
    width: 980; height: 650
    color: "#10151d"
    font.family: "Noto Sans CJK KR"
    property int point: 14
    property var saved: [14]
    readonly property var current: [11,12,12,15,17,20,17,15,12,14,19,22,21,20,19,16,14,15,19,20,17,16,13,11]
    readonly property var runs: [[5], [7], [12,13,14,15], [19,20,21]]
    readonly property var pick: runs.find(r => r.includes(point)) || []
    function label(points) { return points.length === 1 ? points[0]+"초" : points[0]+"–"+points[points.length-1]+"초" }
    Shortcut { sequence: "Right"; onActivated: win.point=Math.min(24,win.point+1) }
    Shortcut { sequence: "Left"; onActivated: win.point=Math.max(1,win.point-1) }
    component Ink: Text { color: "#eff5f9"; font.pixelSize: 16; font.family: win.font.family }
    Ink { x: 58; y: 66; text: "나선 기둥    /    새로 초과한 4구간" }
    Item {
        id: plot
        x: 58; y: 130; width: 864; height: 240
        Rectangle { y: 80; height: 1; width: parent.width; color: "#8391a2" }
        Repeater {
            model: win.current
            Button {
                id: sample
                required property int index
                required property int modelData
                x: 36*index; width: 36; height: 274
                checked: win.point === index+1
                background: Rectangle { radius:4; color: sample.checked?"#293641":"transparent" }
                onClicked: win.point = index+1
                Rectangle {
                    y:240-height; height:sample.modelData*10; x:7; width:22; radius:2
                    color: sample.modelData<=16?"#77e6cf":win.runs.some(r=>r.includes(sample.index+1))?"#ff9879":"#b7a6f1"
                }
                Ink { anchors.horizontalCenter: parent.horizontalCenter; y: 245; text: sample.index+1; font.pixelSize: 13 }
            }
        }
        Repeater {
            model: win.runs
            Button {
                id: ribbon
                required property var modelData
                x: 36*(modelData[0]-1); y: 275; width: 36*modelData.length; height:40
                checked: modelData.includes(win.point)
                background: Rectangle { color: ribbon.checked?"#ff9879":"#392a2b"; radius: 5; border.color: "#ff9879" }
                contentItem: Ink { text: win.label(ribbon.modelData); horizontalAlignment: Text.AlignHCenter; verticalAlignment: Text.AlignVCenter; color:ribbon.checked?"#251a16":"#ff9879";font.pixelSize:13 }
                onClicked: win.point=modelData[0]
            }
        }
    }
    Ink { x: 58; y: 480; text: win.point+"초  ·  "+win.current[win.point-1]+" ms" }
    Button { x:650; y:465; width:272; height:50; enabled:win.pick.some(t=>!win.saved.includes(t)); text: win.pick.length ? win.label(win.pick)+" 구간 저장" : "선택한 구간 없음"; onClicked:win.saved=win.pick.filter(t=>!win.saved.includes(t)).concat(win.saved) }
    Ink { x: 58; y: 552; text: "저장한 지점    "+win.saved.join(", ") }
}
