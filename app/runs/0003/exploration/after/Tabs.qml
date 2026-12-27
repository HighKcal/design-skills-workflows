import QtQuick
import QtQuick.Controls
ApplicationWindow {
    id: root
    width: 360
    height: 720
    visible: true
    color: "#F2F1EC"
    font.family: "Noto Sans CJK KR"
    property int page: 0
    property var work: [[0,0],[0,0],[0,0],[0,0]]
    property var saved: [null,null,null,null]
    readonly property var proof: [[4,-2],[-3,5],[0,-4],[2,3]]
    readonly property var titles: ["6쪽 등대","12쪽 기중기","18쪽 해","24쪽 배"]
    function mm(i) {return (i>0?"+":"")+(i/10).toFixed(1)}
    function move(axis,i) {
        const a=work.slice(), b=a[page].slice()
        b[axis]+=i; a[page]=b; work=a
    }
    function record() {
        const a=saved.slice(); a[page]=work[page]; saved=a
    }
    function undo() {
        const a=work.slice(); a[page]=saved[page]||[0,0]; work=a
    }
    Column {
        x: 12; y: 16; spacing: 14
        Label {text: "항구의 모양    /    두 판 맞추기"; font.pixelSize: 20}
        Row {
            Repeater {
                model: 4
                Button {
                    required property int index
                    checked: root.page===index
                    width: 84; height: 65
                    text: root.titles[index]+"\n"+(root.saved[index]===root.work[index]?"확정":(root.work[index][0]||root.work[index][1])?"조정 중":"첫 교정")
                    onClicked: root.page=index
                }
            }
        }
        Rectangle {
            width: 336; height: 265; color: "white"
            Repeater {
                model: 2
                Item {
                    required property int index
                    x: 168+index*(root.proof[root.page][0]+root.work[root.page][0])*10
                    y: 132+index*(root.proof[root.page][1]+root.work[root.page][1])*10
                    Rectangle {x:-40; width:80; height:2; color:parent.index?"#F33D1A":"black"}
                    Rectangle {y:-40; width:2; height:80; color:parent.index?"#F33D1A":"black"}
                }
            }
        }
        Label {text: "첫 교정쇄에서 옮긴 총량 (mm)"; font.pixelSize: 16}
        Repeater {
            model: 2
            Row {
                id: axis
                required property int index
                Label {text:axis.index?"세로":"가로"; width:60; height:62; verticalAlignment:Text.AlignVCenter}
                Button {width:82; height:62; text:axis.index?"↑":"←"; onClicked:root.move(axis.index,-1)}
                Label {text:root.mm(root.work[root.page][axis.index]); width:112; height:62; horizontalAlignment: Text.AlignHCenter; verticalAlignment:Text.AlignVCenter; font.pixelSize:24}
                Button {width:82; height:62; text:axis.index?"↓":"→"; onClicked:root.move(axis.index,1)}
            }
        }
        Row {
            Button {width:130; height:58; text:"취소";onClicked:root.undo()}
            Button {width:206; height:58; text:"이 쪽 확정";onClicked:root.record()}
        }
    }
}
