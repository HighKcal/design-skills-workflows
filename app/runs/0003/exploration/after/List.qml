import QtQuick
import QtQuick.Controls
ApplicationWindow {
    id: root
    width: 360; height: 720; visible: true; color: "#F2F1EC"
    font.family: "Noto Sans CJK KR"
    property int page: 0
    property bool editor: false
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
        const a=saved.slice(); a[page]=work[page]; saved=a; editor=false
    }
    function undo() {
        const a=work.slice(); a[page]=saved[page]||[0,0]; work=a
    }
    Column {
        visible: !root.editor
        x: 12; y: 20; spacing: 10
        Label {text:"항구의 모양"; font.pixelSize:25}
        Label {text:"쪽                       가로          세로          확정량 (mm)"}
        Repeater {
            model: 4
            Button {
                required property int index
                width: 336; height: 90
                text: root.titles[index]+"     "+(root.saved[index] ? root.mm(root.saved[index][0])+"       "+root.mm(root.saved[index][1]) : "—            —")+"       "+(root.saved[index]===root.work[index]?"확정":(root.work[index][0]||root.work[index][1])?"조정 중":"첫 교정")
                onClicked:{root.page=index;root.editor=true}
            }
        }
    }
    Column {
        visible: root.editor
        x:12; y:14; spacing:12
        Row {
            Button {width:116; height:50; text:"‹ 목록"; onClicked:root.editor=false}
            Label {width:200; height:50; text:root.titles[root.page]; verticalAlignment:Text.AlignVCenter; horizontalAlignment:Text.AlignHCenter; font.pixelSize:20}
        }
        Rectangle {
            width:336; height:245; color:"white"
            Repeater {
                model:2
                Item {
                    required property int index
                    x: 168+index*(root.proof[root.page][0]+root.work[root.page][0])*10
                    y: 123+index*(root.proof[root.page][1]+root.work[root.page][1])*10
                    Rectangle {x:-40; width:80; height:2; color:parent.index?"#F33D1A":"black"}
                    Rectangle {y:-40; width:2; height:80; color:parent.index?"#F33D1A":"black"}
                }
            }
        }
        Label {text:"가로   "+root.mm(root.work[root.page][0])+"        세로   "+root.mm(root.work[root.page][1])+" mm"; font.pixelSize:21}
        Item {
            width:336; height:190
            Button {x:130; y:0; width:76; height:62; text:"↑"; onClicked:root.move(1,-1)}
            Button {x:52; y:64; width:76; height:62; text:"←"; onClicked:root.move(0,-1)}
            Button {x:130; y:128; width:76; height:62; text:"↓"; onClicked:root.move(1,1)}
            Button {x:208; y:64; width:76; height:62; text:"→"; onClicked:root.move(0,1)}
        }
        Row {
            Button {width:130; height:58; text:"취소"; onClicked:root.undo()}
            Button {width:206; height:58; text:"확정 후 목록"; onClicked:root.record()}
        }
    }
}
