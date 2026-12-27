pragma ComponentBehavior: Bound
import QtQuick
import QtQuick.Controls

ApplicationWindow {
    id: app
    width: 360
    height: 720
    visible: true
    title: "항구의 모양 · 판 맞추기"

    readonly property color ink: "#152932"
    readonly property color vermilion: "#ee4423"
    readonly property color accent: "#bd341c"
    readonly property color quiet: "#536268"
    readonly property color line: "#d8dcd9"
    readonly property color surface: "#fffefa"
    readonly property color paper: "#fffdf4"
    readonly property bool wide: width >= 760
    readonly property int headingHeight: wide ? 68 : 60
    color: surface
    font.family: "Noto Sans CJK KR"

    readonly property var plates: [
        { folio:6, name:"등대", hint:"원을 등실 한가운데에 맞추세요.", x:4, y:-2 },
        { folio:12, name:"기중기", hint:"두 줄을 컨테이너 윗변 양 끝에 맞추세요.", x:-3, y:5 },
        { folio:18, name:"해", hint:"반원의 밑변을 수평선 중앙에 맞추세요.", x:0, y:-4 },
        { folio:24, name:"배", hint:"깃발의 왼쪽 위를 돛대 끝에 맞추세요.", x:2, y:3 }
    ]
    property int page: 0
    property var drafts: [{x:0,y:0}, {x:0,y:0}, {x:0,y:0}, {x:0,y:0}]
    property var confirmed: [null, null, null, null]
    readonly property var plate: plates[page]
    readonly property var currentDraft: drafts[page]
    readonly property var last: confirmed[page]
    readonly property int count: confirmed.filter(item => item !== null).length
    readonly property bool dirty: modified(page)
    readonly property bool canConfirm: dirty || last === null

    function mm(n) {
        return (n < 0 ? "−" : n > 0 ? "+" : "") + (Math.abs(n) / 10).toFixed(1)
    }
    function modified(i) {
        let before = confirmed[i] || {x:0,y:0}
        return drafts[i].x !== before.x || drafts[i].y !== before.y
    }
    function stateName(i) {
        return modified(i) ? "수정 중" : (confirmed[i] ? "확정됨" : "첫 교정쇄")
    }
    function updateDraft(x,y) {
        let next = drafts.slice()
        next[page] = { x:x, y:y }
        drafts = next
    }
    function movePlate(dx, dy) {
        updateDraft(currentDraft.x + dx, currentDraft.y + dy)
    }
    function commitPage() {
        let next = confirmed.slice()
        next[page] = { x:currentDraft.x, y:currentDraft.y }
        confirmed = next
    }
    function revertPage() {
        updateDraft(last ? last.x : 0, last ? last.y : 0)
    }

    Shortcut { sequence: "Left"; enabled: !table.visible; onActivated: app.movePlate(-1,0) }
    Shortcut { sequence: "Right"; enabled: !table.visible; onActivated: app.movePlate(1,0) }
    Shortcut { sequence: "Up"; enabled: !table.visible; onActivated: app.movePlate(0,-1) }
    Shortcut { sequence: "Down"; enabled: !table.visible; onActivated: app.movePlate(0,1) }
    Shortcut { sequence: "Escape"; enabled: !table.visible && app.dirty; onActivated: app.revertPage() }

    component LabelText: Text {
        font.family: "Noto Sans CJK KR"
        font.pixelSize: 14
        font.letterSpacing: -0.25
        verticalAlignment: Text.AlignVCenter
        color: app.ink
        textFormat: Text.PlainText
    }
    component PressKey: AbstractButton {
        id: control
        property color fill: app.surface
        property color stroke: "transparent"
        property color textColor: app.ink
        property int rounding: 7
        font.family: "Noto Sans CJK KR"
        font.pixelSize: 15
        font.weight: Font.DemiBold
        padding: 0
        hoverEnabled: true
        background: Rectangle {
            radius: control.rounding
            color: control.down ? Qt.darker(control.fill, 1.13)
                                : control.hovered && control.enabled ? Qt.darker(control.fill, 1.035) : control.fill
            border.width: control.visualFocus ? 2 : 1
            border.color: control.visualFocus ? app.accent : control.stroke
        }
        contentItem: LabelText {
            text: control.text
            font: control.font
            color: control.textColor
            horizontalAlignment: Text.AlignHCenter
        }
    }

    Item {
        id: heading
        width: parent.width
        height: app.headingHeight
        readonly property int edge: app.wide ? 24 : 16
        Row {
            x: heading.edge
            anchors.verticalCenter: parent.verticalCenter
            spacing: app.wide ? 13 : 9
            Item {
                width: 26; height: 27
                anchors.verticalCenter: parent.verticalCenter
                Rectangle { y: 6; width: 21; height: 21; color: app.ink }
                Rectangle { x: 7; width: 19; height: 19; radius: 10; color: app.vermilion }
            }
            LabelText {
                text: "항구의 모양"
                font.pixelSize: app.wide ? 22 : 19
                font.weight: Font.Bold
                anchors.verticalCenter: parent.verticalCenter
            }
            Rectangle { width: 1; height: 15; color: "#c5cbc8"; anchors.verticalCenter: parent.verticalCenter }
            LabelText {
                text: "판 맞추기"; color: app.quiet
                font.pixelSize: app.wide ? 15 : 13
                anchors.verticalCenter: parent.verticalCenter
            }
        }
        PressKey {
            id: openTable
            objectName: "openTable"
            width: app.wide ? 130 : 105; height: 44
            anchors.right: parent.right; anchors.rightMargin: heading.edge
            anchors.verticalCenter: parent.verticalCenter
            stroke: "#c7cdca"
            Accessible.name: "확정표 열기, 네 쪽 중 " + app.count + "쪽 확정"
            onClicked: table.open()
            contentItem: Item {
                Row {
                    anchors.centerIn: parent; spacing: 7
                    Column {
                        spacing: 3
                        anchors.verticalCenter: parent.verticalCenter
                        Repeater { model: 3; Rectangle { width: 13; height: 2; color: app.ink } }
                    }
                    LabelText { text: "확정표"; font.pixelSize: 14; font.weight: Font.DemiBold }
                    LabelText { text: app.count + "/4"; font.pixelSize: 14; color: app.quiet }
                }
            }
        }
        Rectangle { width: parent.width; height: 1; color: app.line; anchors.bottom: parent.bottom }
    }

    Item {
        id: workspace
        y: app.headingHeight
        width: app.wide ? app.width - panel.width : app.width
        height: app.height - y - (app.wide ? 0 : panel.height)
        Row {
            id: tabs
            width: parent.width
            height: app.wide ? 56 : 52
            Repeater {
                model: app.plates
                PressKey {
                    id: tab
                    required property int index
                    required property var modelData
                    readonly property bool selected: app.page === index
                    readonly property bool edited: app.modified(index)
                    readonly property bool signedOff: app.confirmed[index] !== null
                    objectName: "p" + modelData.folio
                    width: tabs.width / 4; height: tabs.height; rounding: 0
                    Accessible.name: modelData.folio + "쪽 " + modelData.name + ", " + app.stateName(index)
                    Accessible.role: Accessible.PageTab
                    Accessible.selected: selected
                    onClicked: app.page = index
                    contentItem: Item {
                        Row {
                            anchors.centerIn: parent; spacing: 6
                            LabelText {
                                anchors.verticalCenter: parent.verticalCenter
                                text: tab.modelData.folio + "쪽" + (app.wide ? "  " + tab.modelData.name : "")
                                font.pixelSize: 15
                                font.weight: tab.selected ? Font.Bold : Font.Medium
                                color: tab.selected ? app.ink : app.quiet
                            }
                            Item {
                                width: tab.edited || tab.signedOff ? 14 : 0
                                height: 18; visible: width > 0; anchors.verticalCenter: parent.verticalCenter
                                Rectangle {
                                    visible: tab.edited
                                    width: 7; height: 7; radius: 4
                                    anchors.centerIn: parent; color: app.vermilion
                                }
                                LabelText {
                                    anchors.centerIn: parent; visible: !tab.edited
                                    text: "✓"; font.weight: Font.Bold; font.pixelSize: 15
                                }
                            }
                        }
                        Rectangle {
                            height: tab.selected ? 3 : 1; width: parent.width
                            anchors.bottom: parent.bottom
                            color: tab.selected ? app.vermilion : app.line
                        }
                    }
                }
            }
        }

        Rectangle {
            id: bench
            y: tabs.height; width: parent.width; height: parent.height - y
            color: "#e5e6de"
            Canvas {
                anchors.fill: parent
                onPaint: {
                    const g = getContext("2d")
                    g.clearRect(0,0,width,height)
                    g.fillStyle = "#c3c8bf"
                    for (let j = 6; j < height; j += 12)
                        for (let i = 6; i < width; i += 12)
                            g.fillRect(i,j,1,1)
                }
            }
            Rectangle {
                x: sheet.x; y: sheet.y + 3
                width: sheet.width; height: sheet.height
                color: "#180b1717"
            }
            Rectangle {
                id: sheet
                anchors.centerIn: parent
                width: Math.min(parent.width - (app.wide ? 48 : 32), height * 1.4)
                height: Math.min(parent.height - (app.wide ? 44 : 32), parent.width * 0.95)
                color: app.paper
                border.color: "#ced0c7"
                readonly property int inset: app.wide ? 24 : 15
                readonly property int footer: app.wide ? 62 : 48
                Item {
                    id: printArea
                    x: 1; y: 1; width: sheet.width-2; height: sheet.height - sheet.footer - 1
                    clip: true
                    Accessible.role: Accessible.Graphic
                    Accessible.name: app.plate.name + " 교정쇄와 십자 맞춤표"
                    Canvas {
                        id: drawing
                        objectName: "proof"
                        anchors.fill: parent
                        readonly property int folio: app.plate.folio
                        readonly property int dx: app.plate.x + app.currentDraft.x
                        readonly property int dy: app.plate.y + app.currentDraft.y
                        onFolioChanged: requestPaint()
                        onDxChanged: requestPaint()
                        onDyChanged: requestPaint()
                        onPaint: {
                            const c = getContext("2d")
                            c.reset()
                            c.clearRect(0, 0, width, height)
                            const s = Math.min(width/300, height/210)
                            c.save()
                            c.translate((width - 300*s)/2, (height - 210*s)/2)
                            c.scale(s,s)
                            const k = app.ink, r = app.vermilion, p = app.paper
                            function rect(x,y,w,h,color) {
                                c.fillStyle = color || k
                                c.fillRect(x,y,w,h)
                            }
                            function disc(x,y,radius,color) {
                                c.beginPath()
                                c.arc(x,y,radius,0,2*Math.PI)
                                c.fillStyle = color || k
                                c.fill()
                            }
                            function path(points) {
                                c.beginPath()
                                c.moveTo(points[0],points[1])
                                for (let i=2; i<points.length; i+=2)
                                    c.lineTo(points[i],points[i+1])
                            }
                            function shape(points,color) {
                                path(points)
                                c.closePath()
                                c.fillStyle = color || k
                                c.fill()
                            }
                            function line(points,weight,color) {
                                path(points)
                                c.lineWidth = weight
                                c.strokeStyle = color || k
                                c.stroke()
                            }
                            function gull(x,y,z) {
                                shape([x,y,x+6*z,y-1*z,x+11*z,y+2*z,x+17*z,y-3*z,x+23*z,y-3*z,x+17*z,y-1*z,x+11*z,y+6*z,x+6*z,y+2*z])
                            }
                            function water(y) {
                                rect(48,y,61,2); rect(120,y,82,2); rect(210,y,36,2)
                                rect(85,y+7,52,2); rect(150,y+7,66,2)
                                rect(123,y+14,36,2)
                            }
                            function cross(color,w) {
                                rect(249-w/2,34,w,38,color)
                                rect(230,53-w/2,38,w,color)
                            }
                            if (folio === 6) {
                                gull(43,78,1); gull(70,62,0.67)
                                rect(138,14,3,16)
                                disc(139.5,14,3)
                                shape([103,44,139.5,22,176,44])
                                rect(113,47,53,39)
                                rect(98,87,83,6)
                                for (let a=0; a<6; ++a) rect(99+16*a,75,1.8,12)
                                rect(98,74,83,2)
                                shape([118,93,161,93,172,166,107,166])
                                shape([120,103,157,103,160,123,117,123],p)
                                rect(133,142,13,22,p)
                                disc(139.5,142,6.5,p)
                                shape([41,170,75,150,88,156,108,146,129,164,158,160,182,147,210,159,224,157,258,170])
                                rect(26,170,246,3)
                                water(179)
                            } else if (folio === 12) {
                                line([25,53,77,14,211,53],2.5)
                                rect(72,12,9,44)
                                rect(22,49,192,10)
                                rect(31,58,22,17)
                                rect(64,59,7,104); rect(84,59,7,104)
                                for (let j=0;j<4;++j)
                                    line([68,60+25*j,88,72+25*j,68,85+25*j],3)
                                rect(62,59,39,24)
                                rect(85,64,11,9,p)
                                rect(119,59,4,46); rect(205,59,4,46)
                                rect(115,57,12,8); rect(201,57,12,8)
                                shape([52,165,60,149,95,149,103,165])
                                rect(30,163,74,10); rect(40,170,7,11); rect(92,170,7,11)
                                water(182)
                            } else if (folio === 18) {
                                gull(47,61,1.1); gull(76,43,0.7)
                                rect(26,141,248,4)
                                rect(56,152,64,3); rect(129,152,48,3); rect(191,152,58,3)
                                rect(80,161,72,3); rect(162,161,45,3)
                                rect(101,171,34,2); rect(148,171,42,2)
                                rect(124,180,46,2)
                            } else {
                                gull(49,67,0.95); gull(76,50,0.65)
                                rect(138,30,5,110)
                                line([63,135,140,68,222,131],2)
                                rect(120,78,42,5)
                                rect(91,96,25,18)
                                rect(80,108,78,30)
                                rect(74,104,90,5)
                                for (let k=0;k<4;++k) rect(88+17*k,115,12,9,p)
                                rect(189,118,6,19); rect(186,118,12,4)
                                shape([39,134,188,134,245,119,216,170,68,170])
                                for (let j=0;j<4;++j) disc(84+j*20,148,3,p)
                                shape([58,156,219,156,217,159,60,159],p)
                                water(178)
                            }
                            c.beginPath()
                            c.arc(249,53,26,0,Math.PI*2)
                            c.strokeStyle = "#a4aca7"; c.lineWidth = 0.8; c.stroke()
                            cross(k,1.8)
                            c.translate(dx*4,dy*4)
                            if (folio === 6) {
                                disc(139.5,66.5,13,r)
                            } else if (folio === 12) {
                                rect(121,105,86,7,r); rect(121,143,86,7,r)
                                rect(121,111,10,33,r); rect(199,111,8,33,r)
                                for (let rib=0; rib<6; rib++) rect(133+11*rib,111,9,33,r)
                            } else if (folio === 18) {
                                c.beginPath()
                                c.arc(150,141,77,Math.PI,2*Math.PI)
                                c.closePath(); c.fillStyle = r; c.fill()
                            } else {
                                shape([143,30,203,47,143,64],r)
                            }
                            cross(r,1.35)
                            c.restore()
                        }
                    }
                    Repeater {
                        model: 4
                        Item {
                            required property int index
                            x: index % 2 ? printArea.width - 21 : 11
                            y: index > 1 ? printArea.height - 19 : 11
                            width: 10; height: 10
                            Rectangle { y: index > 1 ? 9 : 0; width: 10; height: 1; color: "#a1a89f" }
                            Rectangle { x: index % 2 ? 9 : 0; width: 1; height: 10; color: "#a1a89f" }
                        }
                    }
                }
                Item {
                    x: sheet.inset; y: sheet.height - height; width: sheet.width - 2*x; height: sheet.footer
                    Rectangle { width: parent.width; height: 1; color: "#cfd3ca" }
                    LabelText {
                        id: subject
                        anchors.verticalCenter: parent.verticalCenter
                        text: app.plate.name; font.weight: Font.Bold; font.pixelSize: app.wide ? 18 : 15
                    }
                    Rectangle {
                        x: subject.width + (app.wide ? 14 : 10)
                        height: 14; width: 1; color: "#b5bdb6"; anchors.verticalCenter: parent.verticalCenter
                    }
                    LabelText {
                        x: subject.width + (app.wide ? 29 : 21)
                        width: parent.width - x; height: parent.height
                        text: app.plate.hint
                        font.pixelSize: app.wide ? 15 : 13
                        minimumPixelSize: 11; fontSizeMode: Text.HorizontalFit
                        color: "#405254"
                    }
                }
            }
        }
    }

    component StepKey: PressKey {
        id: step
        required property bool vertical
        required property int sign
        readonly property string direction: vertical ? (sign > 0 ? "아래" : "위") : (sign > 0 ? "오른쪽" : "왼쪽")
        objectName: (vertical ? "y" : "x") + (sign > 0 ? "Plus" : "Minus")
        Accessible.name: direction + " 0.1 mm"
        stroke: "#b9c5c5"
        fill: "#f6f8f6"
        onClicked: app.movePlate(vertical ? 0 : sign, vertical ? sign : 0)
        contentItem: Item {
            Row {
                anchors.centerIn: parent
                layoutDirection: step.sign > 0 ? Qt.RightToLeft : Qt.LeftToRight
                spacing: 6
                Item {
                    anchors.verticalCenter: parent.verticalCenter
                    width: 17; height: 18
                    rotation: (step.vertical ? 90 : 0) + (step.sign > 0 ? 0 : 180)
                    Rectangle { x: 1; y: 8; height: 2; width: 15; color: app.ink }
                    Rectangle { x: 8; y: 5; width: 9; height: 2; rotation: 45; antialiasing: true; color: app.ink }
                    Rectangle { x: 8; y: 11; width: 9; height: 2; rotation: -45; antialiasing: true; color: app.ink }
                }
                LabelText {
                    anchors.verticalCenter: parent.verticalCenter
                    text: step.sign > 0 ? "+0.1" : "−0.1"
                    font.pixelSize: 14; font.weight: Font.DemiBold
                }
            }
        }
    }

    component Axis: Item {
        id: axis
        required property bool vertical
        readonly property int buttonWidth: app.wide ? 80 : 76
        LabelText {
            height: parent.height
            text: axis.vertical ? "세로" : "가로"
            font.pixelSize: 15; font.weight: Font.Medium
        }
        StepKey {
            id: negative
            width: axis.buttonWidth; height: axis.height
            x: 42; vertical: axis.vertical; sign: -1
        }
        LabelText {
            objectName: axis.vertical ? "yTotal" : "xTotal"
            x: negative.x + negative.width; width: positive.x - x; height: parent.height
            horizontalAlignment: Text.AlignHCenter
            text: app.mm(axis.vertical ? app.currentDraft.y : app.currentDraft.x)
            font.weight: Font.Bold; font.pixelSize: app.wide ? 28 : 25
            fontSizeMode: Text.HorizontalFit; minimumPixelSize: 14
        }
        StepKey {
            id: positive
            width: axis.buttonWidth; height: axis.height
            anchors.right: parent.right; vertical: axis.vertical; sign: 1
        }
    }

    Rectangle {
        id: panel
        width: app.wide ? Math.round(app.width*0.40) : app.width
        height: app.wide ? app.height - app.headingHeight : 300
        anchors.right: parent.right; anchors.bottom: parent.bottom
        color: app.surface
        Rectangle {
            width: app.wide ? 1 : parent.width; height: app.wide ? parent.height : 1
            color: "#c8ceca"
        }
        Item {
            id: inner
            x: app.wide ? 24 : 18
            width: parent.width - 2*x; height: parent.height
            readonly property int axisHeight: app.wide ? 62 : 50
            Item {
                y: app.wide ? 27 : 13; width: parent.width; height: 30
                Rectangle {
                    width: 11; height: 11; radius: 2; color: app.vermilion
                    anchors.verticalCenter: parent.verticalCenter
                }
                LabelText {
                    x: 19; height: parent.height
                    text: "주홍판 보정량"; font.pixelSize: app.wide ? 22 : 19; font.weight: Font.Bold
                }
                LabelText {
                    objectName: "pageStatus"
                    anchors.right: parent.right; height: parent.height
                    text: app.stateName(app.page)
                    font.pixelSize: 14; font.weight: Font.DemiBold
                    color: app.dirty ? app.accent : (app.last ? app.ink : app.quiet)
                }
            }
            LabelText {
                y: app.wide ? 66 : 44
                text: "첫 교정쇄에서 옮긴 총량 (mm)"
                color: app.quiet; font.pixelSize: app.wide ? 15 : 13
            }

            Axis {
                id: horizontal
                y: app.wide ? Math.round(parent.height*0.235) : 74
                height: inner.axisHeight; width: parent.width; vertical: false
            }
            Axis {
                id: verticalAxis
                y: horizontal.y + horizontal.height + (app.wide ? 16 : 9)
                height: inner.axisHeight; width: parent.width; vertical: true
            }
            Rectangle {
                id: divider
                y: verticalAxis.y + verticalAxis.height + (app.wide ? 29 : 12)
                height: 1; width: parent.width; color: app.line
            }
            Item {
                y: divider.y + (app.wide ? 16 : 4); width: parent.width; height: 31
                LabelText {
                    height: parent.height; text: "마지막 확정"
                    color: app.quiet; font.pixelSize: app.wide ? 14 : 13
                }
                LabelText {
                    objectName: "savedTotals"
                    height: parent.height; anchors.right: parent.right
                    text: app.last ? "가로  " + app.mm(app.last.x) + "    세로  " + app.mm(app.last.y) + " mm" : "미확정"
                    color: app.last ? app.ink : app.quiet; font.pixelSize: app.wide ? 15 : 14
                    font.weight: Font.Medium
                }
            }

            LabelText {
                visible: app.wide
                anchors.bottom: actions.top; anchors.bottomMargin: 32
                text: "방향키로도 0.1 mm씩 옮길 수 있습니다."
                font.pixelSize: 14; color: app.quiet
            }

            Item {
                id: actions
                anchors.bottom: parent.bottom; anchors.bottomMargin: app.wide ? 26 : 14
                width: parent.width; height: app.wide ? 58 : 52
                PressKey {
                    id: cancel
                    objectName: "cancel"
                    width: Math.round(parent.width*0.33); height: parent.height
                    text: "취소"; enabled: app.dirty
                    stroke: enabled ? "#8d9a9c" : app.line
                    textColor: enabled ? app.ink : "#849094"
                    Accessible.description: app.last ? "마지막 확정값으로 복귀" : "첫 교정쇄로 복귀"
                    onClicked: app.revertPage()
                }
                PressKey {
                    objectName: "confirm"
                    x: cancel.width + 10; width: parent.width - x; height: parent.height
                    enabled: app.canConfirm
                    text: app.plate.folio + "쪽 " + (enabled ? "확정" : "확정됨")
                    fill: enabled ? app.ink : "#dde4e2"
                    textColor: enabled ? "white" : app.quiet
                    font.pixelSize: 16
                    onClicked: app.commitPage()
                }
            }
        }
    }

    Popup {
        id: table
        anchors.centerIn: Overlay.overlay
        width: Math.min(app.width - 28, 442); height: 412
        padding: 0
        modal: true
        focus: true
        closePolicy: Popup.CloseOnEscape | Popup.CloseOnPressOutside
        Overlay.modal: Rectangle { color: "#78132127" }
        background: Rectangle { radius: 12; color: app.surface }
        contentItem: Item {
            Item {
                id: tableBody
                x: 16; width: parent.width - 2*x; height: parent.height
                LabelText {
                    y: 15; height: 33; text: "확정표"
                    font.pixelSize: 21; font.weight: Font.Bold
                }
                PressKey {
                    objectName: "closeTable"
                    anchors.right: parent.right; y: 9
                    width: 58; height: 44; text: "닫기"; stroke: app.line
                    onClicked: table.close()
                }
                LabelText {
                    y: 58; text: "첫 교정쇄 기준 총 보정량 (mm)"
                    font.pixelSize: 14; color: app.quiet
                }
                Item {
                    y: 95; height: 32; width: parent.width
                    LabelText { x: 9; text: "쪽"; color: app.quiet; font.pixelSize: 13 }
                    LabelText { x: parent.width*0.37 - width; text: "가로"; color: app.quiet; font.pixelSize: 13 }
                    LabelText { x: parent.width*0.60 - width; text: "세로"; color: app.quiet; font.pixelSize: 13 }
                    LabelText { x: parent.width*0.80-width/2; text: "상태"; color: app.quiet; font.pixelSize: 13 }
                    Rectangle { width: parent.width; height: 1; color: app.ink; anchors.bottom: parent.bottom }
                }
                Column {
                    y: 127; width: parent.width
                    Repeater {
                        model: app.plates
                        PressKey {
                            id: jump
                            required property int index
                            required property var modelData
                            readonly property var saved: app.confirmed[index]
                            readonly property bool edited: app.modified(index)
                            objectName: "table" + modelData.folio
                            width: tableBody.width; height: 55; rounding: 0
                            fill: app.page === index ? "#edf1ee" : app.surface
                            Accessible.name: modelData.folio + "쪽 열기"
                            onClicked: { app.page = index; table.close() }
                            contentItem: Item {
                                LabelText {
                                    x: 9; height: parent.height; text: jump.modelData.folio + "쪽"
                                    font.pixelSize: 15; font.weight: Font.DemiBold
                                }
                                LabelText {
                                    x: parent.width*0.37 - width; height: parent.height
                                    text: jump.saved ? app.mm(jump.saved.x) : "—"; font.pixelSize: 16
                                }
                                LabelText {
                                    x: parent.width*0.60 - width; height: parent.height
                                    text: jump.saved ? app.mm(jump.saved.y) : "—"; font.pixelSize: 16
                                }
                                LabelText {
                                    x: parent.width*0.80 - width/2; height: parent.height
                                    text: jump.edited ? "수정 중" : (jump.saved ? "확정됨" : "미확정")
                                    color: jump.edited ? app.accent : app.quiet; font.pixelSize: 13
                                }
                                Item {
                                    x: parent.width - 14; anchors.verticalCenter: parent.verticalCenter
                                    width: 8; height: 8; rotation: 45
                                    Rectangle { width: 8; height: 1.5; color: app.quiet }
                                    Rectangle { x: 6.5; width: 1.5; height: 8; color: app.quiet }
                                }
                                Rectangle { width: parent.width; height: 1; color: app.line; anchors.bottom: parent.bottom }
                            }
                        }
                    }
                }
                LabelText {
                    y: 365; width: parent.width
                    text: "수정 중인 쪽도 마지막 확정값만 표시합니다."
                    font.pixelSize: 13; color: app.quiet
                }
            }
        }
    }
}
