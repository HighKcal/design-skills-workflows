pragma ComponentBehavior: Bound
import QtQuick
import QtQuick.Controls.Basic

ApplicationWindow {
    id: book
    width: 360
    height: 720
    minimumWidth: 320
    minimumHeight: 540
    visible: true
    title: "항구의 모양 · 판 맞추기"
    font.family: "Noto Sans CJK KR"
    color: desk

    readonly property color desk: "#16292d"
    readonly property color ink: "#12262a"
    readonly property color paper: "#fff9ea"
    readonly property color red: "#f54824"
    readonly property color panel: "#f8f8f4"
    readonly property color muted: "#5f6766"
    readonly property color line: "#ced2cc"
    readonly property bool wide: width >= 720
    readonly property bool compact: !wide && height < 660
    readonly property int pad: wide ? (width < 846 ? 18 : 26) : 16
    readonly property int panelW: wide ? Math.max(360, Math.min(430, Math.round(width * 0.421))) : width
    readonly property int panelH: wide ? height : compact ? 261 : 300
    readonly property var sheets: [
        {p: 6, name: "등대", dx: 4, dy: -2, guide: "등실 한가운데에 주홍빛 원을 맞추세요"},
        {p: 12, name: "기중기", dx: -3, dy: 5, guide: "컨테이너 윗변 양 끝에 줄을 맞추세요"},
        {p: 18, name: "해", dx: 0, dy: -4, guide: "반원의 밑변 중앙을 수평선 중앙에 맞추세요"},
        {p: 24, name: "배", dx: 2, dy: 3, guide: "깃발의 왼쪽 위를 돛대 끝에 맞추세요"}
    ]
    property int current: 0
    readonly property var sheet: sheets[current]
    // All four proofs use tenths of a millimetre throughout.
    property var values: [[0,0], [0,0], [0,0], [0,0]]
    property var confirmed: [null, null, null, null]
    readonly property int count: confirmed.filter(v => v !== null).length
    readonly property var previous: confirmed[current]
    readonly property bool dirty: changed(current)
    function changed(i) {
        const base = confirmed[i] || [0,0]
        return values[i][0] !== base[0] || values[i][1] !== base[1]
    }
    function stateOf(i) {
        if (changed(i)) return confirmed[i] ? "재조정 중" : "조정 중"
        return confirmed[i] ? "확정" : "첫 교정쇄"
    }
    function number(v) {
        return (v < 0 ? "−" : v > 0 ? "+" : "") + (Math.abs(v) / 10).toFixed(1)
    }
    function adjust(axis, delta) {
        const copy = values.slice(), pair = values[current].slice()
        pair[axis] += delta
        copy[current] = pair
        values = copy
    }
    function select(i, keyboard) {
        current = i
        resumeEditing(keyboard)
    }
    function resumeEditing(keyboard) {
        if (keyboard) pageButtons.itemAt(current).forceActiveFocus(Qt.TabFocusReason)
        else editor.forceActiveFocus(Qt.MouseFocusReason)
    }
    function apply() {
        const copy = confirmed.slice()
        copy[current] = values[current].slice()
        confirmed = copy
    }
    function cancel() {
        const copy = values.slice()
        copy[current] = previous ? previous.slice() : [0,0]
        values = copy
    }

    component Type: Text {
        font.family: "Noto Sans CJK KR"
        font.pixelSize: 14
        font.letterSpacing: -0.3
        color: book.ink
        verticalAlignment: Text.AlignVCenter
        renderType: Text.NativeRendering
    }
    component Symbol: Canvas {
        id: icon
        property string shape
        property color tone: book.ink
        onShapeChanged: requestPaint()
        onToneChanged: requestPaint()
        onWidthChanged: requestPaint()
        onHeightChanged: requestPaint()
        onPaint: {
            const c = getContext("2d")
            c.reset()
            c.clearRect(0, 0, width, height)
            c.scale(width/24, height/24)
            c.lineWidth = 2
            c.lineCap = "round"
            c.lineJoin = "round"
            c.strokeStyle = tone
            c.fillStyle = tone
            function stroke(points) {
                c.beginPath()
                c.moveTo(points[0],points[1])
                for (let i=2; i<points.length; i+=2) c.lineTo(points[i],points[i+1])
                c.stroke()
            }
            if (shape === "harbor") {
                c.fillStyle = book.red
                c.beginPath()
                c.arc(12, 12, 9.8, Math.PI, 2*Math.PI)
                c.fill()
                c.fillStyle = tone
                c.fillRect(0, 14, 24, 2)
                c.fillRect(4, 18, 16, 2)
                c.fillRect(8, 22, 8, 1.8)
            } else if (shape === "table") {
                c.strokeRect(2,3,20,18)
                stroke([2,9,22,9])
                stroke([2,15,22,15])
                stroke([9,3,9,21])
            } else if (shape === "tick") {
                c.lineWidth = 2.6
                stroke([3.5,12,9.5,18,20.5,6.5])
            } else if (shape === "next") {
                stroke([9,5,16,12,9,19])
            } else if (shape === "undo") {
                stroke([4,9,14,9,17.2,10,19.4,12.4,20,15.2,19,18,16.7,20,13.7,20.5,9,20.5])
                stroke([9,3.5,3.5,9,9,14.5])
            } else if (shape === "pencil") {
                stroke([4,20,5.6,14.5,17,3,21,7,9.5,18.5,4,20])
                stroke([14,6,18,10])
            } else {
                c.translate(12,12)
                c.rotate(shape === "left" ? Math.PI : shape === "up" ? -Math.PI/2 : shape === "down" ? Math.PI/2 : 0)
                stroke([-9,0,9,0])
                stroke([2,-7,9,0,2,7])
            }
        }
    }
    component Touch: Button {
        id: touch
        property bool dark: false
        property bool solid: false
        property bool flatFace: false
        property int roundness: 8
        hoverEnabled: true
        focusPolicy: Qt.StrongFocus
        padding: 0
        leftInset: 0
        rightInset: 0
        topInset: 0
        bottomInset: 0
        Keys.onReturnPressed: click()
        Keys.onEnterPressed: click()
        background: Rectangle {
            radius: touch.roundness
            border.width: touch.visualFocus ? 2 : touch.flatFace || touch.solid ? 0 : 1
            border.color: touch.visualFocus ? (touch.dark ? "#ff927b" : "#d73312") : touch.dark ? "#585f5d" : book.line
            color: {
                if (!touch.enabled) return touch.solid ? "#dce2dd" : "#edeee9"
                if (touch.solid) return touch.down ? "#404a49" : touch.hovered ? "#2b3332" : book.ink
                if (touch.dark) return touch.down ? "#4b5353" : touch.hovered ? "#343a39" : "transparent"
                if (touch.down) return "#ffdacf"
                if (touch.hovered) return "#f0f1eb"
                if (touch.highlighted) return "#e1eae4"
                return touch.flatFace ? "transparent" : "#ffffff"
            }
        }
        contentItem: Type {
            text: touch.text
            color: !touch.enabled ? book.muted : touch.solid || touch.dark ? "white" : book.ink
            font.pixelSize: 16
            font.weight: Font.DemiBold
            horizontalAlignment: Text.AlignHCenter
        }
    }

    Item {
        id: editor
        objectName: "editor"
        anchors.fill: parent
        focus: true
        Keys.onPressed: event => {
            if (ledger.visible || event.modifiers !== Qt.NoModifier) return
            switch (event.key) {
                case Qt.Key_Left: book.adjust(0,-1); break
                case Qt.Key_Right: book.adjust(0,1); break
                case Qt.Key_Up: book.adjust(1,-1); break
                case Qt.Key_Down: book.adjust(1,1); break
                case Qt.Key_Escape: if (book.dirty) book.cancel(); break
                case Qt.Key_PageUp: book.select(Math.max(0,book.current-1), true); break
                case Qt.Key_PageDown: book.select(Math.min(3,book.current+1), true); break
                default: return
            }
            event.accepted = true
        }

        Item {
            id: work
            width: book.wide ? parent.width - book.panelW : parent.width
            height: book.wide ? parent.height : parent.height - book.panelH
            Item {
                id: masthead
                width: parent.width - 2 * book.pad
                height: book.wide ? 78 : book.compact ? 51 : 64
                x: book.pad
                Symbol {
                    id: emblem
                    shape: "harbor"
                    tone: book.paper
                    width: book.wide ? 33 : 28
                    height: width
                    anchors.verticalCenter: parent.verticalCenter
                    anchors.verticalCenterOffset: -2
                }
                Type {
                    anchors.left: emblem.right
                    anchors.leftMargin: 10
                    height: parent.height
                    text: "항구의 모양"
                    color: book.paper
                    font.pixelSize: book.wide ? 24 : 21
                    font.weight: Font.Bold
                    font.letterSpacing: -0.8
                }
                Touch {
                    id: openLedger
                    objectName: "ledger"
                    anchors.right: parent.right
                    anchors.verticalCenter: parent.verticalCenter
                    width: book.wide ? 130 : 116
                    height: 44
                    dark: true
                    text: "확정표 " + book.count + "/4"
                    onClicked: ledger.open()
                    contentItem: Item {
                        Row {
                            anchors.centerIn: parent
                            spacing: 8
                            Symbol {
                                shape: "table"
                                width: 16; height: 16
                                tone: book.paper
                                anchors.verticalCenter: parent.verticalCenter
                            }
                            Type {
                                text: "확정표"
                                font.weight: Font.Medium
                                color: book.paper
                                font.pixelSize: book.wide ? 16 : 14
                            }
                            Type {
                                text: book.count + "/4"
                                font.weight: Font.Medium
                                color: "#ccd2cf"
                                font.pixelSize: book.wide ? 16 : 14
                            }
                        }
                    }
                }
            }
            Row {
                id: navigation
                x: book.pad
                y: masthead.height
                width: masthead.width
                height: book.wide ? 50 : 44
                Repeater {
                    id: pageButtons
                    model: 4
                    Touch {
                        id: pageButton
                        required property int index
                        readonly property bool currentPage: index === book.current
                        readonly property bool edited: book.changed(index)
                        readonly property bool hasMark: edited || !!book.confirmed[index]
                        height: navigation.height
                        width: navigation.width / 4
                        flatFace: true
                        dark: true
                        roundness: 3
                        objectName: "page" + book.sheets[index].p
                        text: book.sheets[index].p + "쪽"
                        Accessible.name: text + " " + book.sheets[index].name + " " + book.stateOf(index)
                        Accessible.selected: currentPage
                        onClicked: book.select(index, visualFocus)
                        contentItem: Item {
                            Type {
                                id: pageLabel
                                anchors.centerIn: parent
                                anchors.verticalCenterOffset: -3
                                font.pixelSize: navigation.width >= 500 ? 17 : 16
                                font.weight: pageButton.currentPage ? Font.Bold : Font.Medium
                                color: pageButton.currentPage ? "#ffffff" : "#b1bab7"
                                text: pageButton.text + (navigation.width >= 454 ? " " + book.sheets[pageButton.index].name : "")
                                anchors.horizontalCenterOffset: navigation.width >= 454 ? -7 : 0
                            }
                            Symbol {
                                visible: pageButton.hasMark
                                shape: pageButton.edited ? "pencil" : "tick"
                                tone: pageButton.edited ? "#ff8062" : book.paper
                                width: 14; height: 14
                                anchors.left: pageLabel.right
                                anchors.leftMargin: 4
                                anchors.verticalCenter: pageLabel.verticalCenter
                            }
                            Rectangle {
                                width: parent.width
                                anchors.bottom: parent.bottom
                                height: pageButton.currentPage ? 3 : 1
                                color: pageButton.currentPage ? book.red : "#4f5755"
                            }
                        }
                    }
                }
            }
            Rectangle {
                id: proof
                x: book.pad
                y: navigation.y + navigation.height + (book.wide ? 22 : book.compact ? 10 : 16)
                width: masthead.width
                height: Math.max(1, caption.y - y)
                color: book.paper
                clip: true
                objectName: "proof"
                Accessible.role: Accessible.Graphic
                Accessible.name: book.sheet.p + "쪽 " + book.sheet.name + " 그림과 두 판의 십자 맞춤표"
                Repeater {
                    model: 4
                    Item {
                        required property int index
                        x: index % 2 === 0 ? 12 : proof.width - 12
                        y: index < 2 ? 12 : proof.height - 12
                        Rectangle {
                            x: parent.index % 2 === 0 ? 0 : -12
                            width: 13; height: 1
                            color: "#968f80"
                        }
                        Rectangle {
                            y: parent.index < 2 ? 0 : -12
                            width: 1; height: 13
                            color: "#968f80"
                        }
                    }
                }

                Canvas {
                    id: plates
                    anchors.fill: parent
                    readonly property int page: book.current
                    readonly property int shiftX: book.sheet.dx + book.values[page][0]
                    readonly property int shiftY: book.sheet.dy + book.values[page][1]
                    onPageChanged: requestPaint()
                    onShiftXChanged: requestPaint()
                    onShiftYChanged: requestPaint()
                    onWidthChanged: requestPaint()
                    onHeightChanged: requestPaint()
                    onPaint: {
                        const c = getContext("2d")
                        c.reset()
                        c.clearRect(0, 0, width, height)
                        const k = Math.min(width/320, height/240)
                        c.translate((width-320*k)/2, (height-240*k)/2)
                        c.scale(k,k)
                        const ink = book.ink, white = book.paper, red = book.red
                        function poly(points, col=ink) {
                            c.fillStyle = col
                            c.beginPath()
                            c.moveTo(points[0],points[1])
                            for (let i=2; i<points.length; i+=2) c.lineTo(points[i],points[i+1])
                            c.closePath()
                            c.fill()
                        }
                        function bar(x,y,w,h,col=ink) {
                            c.fillStyle = col
                            c.fillRect(x,y,w,h)
                        }
                        function line(x1,y1,x2,y2,t=2,col=ink) {
                            c.strokeStyle = col
                            c.lineWidth = t
                            c.beginPath()
                            c.moveTo(x1,y1)
                            c.lineTo(x2,y2)
                            c.stroke()
                        }
                        function dot(x,y,r,col=ink) {
                            c.fillStyle = col
                            c.beginPath()
                            c.arc(x,y,r,0,Math.PI*2)
                            c.fill()
                        }
                        function gull(x,y,k) {
                            c.save()
                            c.translate(x,y)
                            c.scale(k,k)
                            c.beginPath()
                            c.moveTo(-13,-4)
                            c.quadraticCurveTo(-4,-6,0,-1)
                            c.quadraticCurveTo(5,-9,14,-7)
                            c.quadraticCurveTo(5,-4,0,4)
                            c.quadraticCurveTo(-5,-2,-13,-4)
                            c.fillStyle = ink
                            c.fill()
                            c.restore()
                        }
                        function sea() {
                            bar(20,198,183,4)
                            bar(30,208,34,2)
                            bar(72,208,68,2)
                            bar(149,208,35,2)
                            bar(56,216,48,2)
                            bar(115,216,37,2)
                        }
                        function mark(col, thickness, radius) {
                            bar(255-thickness/2, 120-radius, thickness, 2*radius, col)
                            bar(255-radius, 120-thickness/2, 2*radius, thickness, col)
                        }

                        if (page === 0) {
                            // Lantern opening centred at (110,80).
                            bar(109,20,2,15)
                            dot(110,21,3)
                            poly([66,54,110,29,154,54])
                            bar(67,53,86,3)
                            bar(71,55,78,50)
                            bar(55,104,110,6)
                            bar(58,94,15,2)
                            bar(147,94,15,2)
                            for (const x of [58,65,153,160]) bar(x,94,2,10)
                            poly([75,110,145,110,138,118,82,118])
                            poly([85,117,135,117,150,199,70,199])
                            poly([82,133,135,118,138.5,137,79,154],white)
                            poly([75.5,174,142,155,145.5,174,72,195],white)
                            poly([23,199,44,184,60,188,76,173,91,199])
                            poly([125,198,149,181,160,187,172,183,195,199])
                            sea()
                            gull(36,75,0.82)
                            gull(49,61,0.52)
                            gull(184,48,0.8)
                        } else if (page === 1) {
                            line(26,55,57,25,2.5)
                            line(57,25,200,55,2.5)
                            bar(54,24,6,42)
                            poly([51,65,64,65,83,195,70,195,57,95,42,195,29,195])
                            for (let i=0; i<5; ++i) {
                                const a = 83+i*21
                                line(56-i*3,a,61+i*3,a+21,3)
                                line(61+i*3,a+21,52-i*3,a+21,3)
                            }
                            bar(24,54,180,15)
                            for (let x=27; x<193; x+=16) poly([x,57,x+12,57,x+6,66],white)
                            bar(24,69,20,23)
                            bar(64,69,21,17)
                            bar(69,71,12,8,white)
                            bar(22,190,68,9)
                            bar(96,69,94,8)
                            bar(100.5,77,3,54)
                            bar(182.5,77,3,54)
                            sea()
                            gull(164,28,0.79)
                            gull(184,38,0.54)
                        } else if (page === 2) {
                            bar(22,132,180,4)
                            for (const w of [[36,146,47],[91,146,54],[152,146,38],
                                [52,157,85],[144,157,31],[62,168,27],[96,168,52],
                                [74,179,58],[98,190,24],[101,201,13]]) bar(w[0],w[1],w[2],3)
                            gull(35,70,0.86)
                            gull(52,54,0.55)
                            gull(175,42,1.01)
                            gull(195,61,0.62)
                        } else {
                            bar(100,43,5,109)
                            line(103,65,186,150,2)
                            line(102,82,31,150,2)
                            bar(61,120,63,34)
                            bar(56,116,73,5)
                            for (let w=0; w<4; ++w) bar(68+w*13,126,8,12,white)
                            bar(132,138,32,15)
                            bar(33,144,28,8)
                            poly([16,149,209,149,175,191,41,191])
                            poly([30,158,189,158,186,162,33,162],white)
                            for (let w=0; w<3; ++w) dot(136+w*13,176,3.3,white)
                            sea()
                            gull(49,70,0.88)
                            gull(67,55,0.6)
                        }
                        // Keep the fixed endpoints visible even when both axes coincide.
                        mark(ink, 1.75, 28)

                        // Translate the entire vermilion plate, including its register.
                        c.translate(5*shiftX, 5*shiftY)
                        if (page === 0) {
                            dot(110,80,16,red)
                        } else if (page === 1) {
                            bar(102,131,82,41,red)
                            for (let i=0; i<6; ++i) bar(111+i*12,138,2.2,27,white)
                        } else if (page === 2) {
                            c.fillStyle = red
                            c.beginPath()
                            c.arc(112,132,64,Math.PI,Math.PI*2)
                            c.closePath()
                            c.fill()
                        } else {
                            poly([105,43,173,63,105,84],red)
                        }
                        mark(red, 1.55, 24)
                    }
                }
            }

            Item {
                id: caption
                x: book.pad
                width: masthead.width
                height: book.wide ? 65 : book.compact ? 44 : 56
                anchors.bottom: parent.bottom
                Type {
                    id: sceneName
                    height: parent.height
                    text: book.sheet.name
                    font.weight: Font.Bold
                    font.pixelSize: book.wide ? 18 : 15
                    color: book.paper
                }
                Rectangle {
                    id: divider
                    x: sceneName.width + 13
                    anchors.verticalCenter: parent.verticalCenter
                    width: 1
                    height: 14
                    color: "#707978"
                }
                Type {
                    x: divider.x + 14
                    width: parent.width - x
                    height: parent.height
                    color: "#e0e5e2"
                    font.pixelSize: book.wide ? 16 : 13
                    wrapMode: Text.WordWrap
                    text: book.sheet.guide
                }
            }
        }

        Rectangle {
            id: controls
            width: book.panelW
            height: book.panelH
            anchors.right: parent.right
            anchors.bottom: parent.bottom
            color: book.panel
            Item {
                id: inside
                anchors.left: parent.left
                anchors.right: parent.right
                anchors.verticalCenter: parent.verticalCenter
                height: Math.min(parent.height, 740)
                anchors.leftMargin: book.wide ? 24 : 18
                anchors.rightMargin: anchors.leftMargin
                readonly property int headingY: book.wide ? Math.round(height * 0.191) : book.compact ? 7 : 13
                readonly property int rowH: book.wide ? Math.max(54, Math.min(68, Math.round(height * 0.116))) : book.compact ? 46 : 54
                readonly property int firstRow: book.wide ? Math.round(height * 0.365) : book.compact ? 66 : 79
                readonly property int rowsGap: book.wide ? 16 : book.compact ? 7 : 9
                Item {
                    visible: book.wide
                    height: inside.headingY - 22
                    width: parent.width
                    Type {
                        height: parent.height
                        text: book.sheet.p + "쪽   /   " + book.sheet.name
                        font.pixelSize: 22
                        font.weight: Font.Bold
                        font.letterSpacing: -0.7
                    }
                    Rectangle {
                        anchors.bottom: parent.bottom
                        width: parent.width
                        height: 1
                        color: book.line
                    }
                }
                Rectangle {
                    id: swatch
                    x: 0
                    y: inside.headingY + (book.wide ? 13 : 11)
                    width: book.wide ? 16 : 14
                    height: width
                    color: book.red
                }
                Type {
                    x: swatch.width + 9
                    y: inside.headingY
                    height: book.wide ? 42 : 36
                    text: "주홍판 보정"
                    font.pixelSize: book.wide ? 25 : 20
                    font.weight: Font.Bold
                    font.letterSpacing: -0.8
                }
                Rectangle {
                    anchors.right: parent.right
                    y: book.wide ? Math.floor((inside.headingY-22-height)/2) : inside.headingY + 4
                    width: stateText.width + 20
                    height: book.wide ? 34 : 28
                    radius: 5
                    color: book.dirty ? "#ffe1d6" : book.previous ? book.ink : "#e8eae4"
                    Type {
                        id: stateText
                        anchors.centerIn: parent
                        text: book.stateOf(book.current)
                        font.pixelSize: book.wide ? 15 : 13
                        font.weight: Font.DemiBold
                        color: book.dirty ? "#9d260f" : book.previous ? "#ffffff" : "#454d49"
                    }
                }
                Type {
                    id: basis
                    y: inside.headingY + (book.wide ? 49 : 35)
                    color: book.muted
                    font.pixelSize: book.wide ? 15 : 13
                    text: "첫 교정쇄에서 옮긴 총량"
                }
                Type {
                    anchors.right: parent.right
                    y: basis.y
                    font.pixelSize: basis.font.pixelSize
                    font.weight: Font.Medium
                    color: book.muted
                    text: book.wide ? "방향키로 0.1 mm씩" : "한 번에 0.1 mm"
                }
                Repeater {
                    model: 2
                    Item {
                        id: axis
                        required property int index
                        readonly property int value: book.values[book.current][index]
                        readonly property string axisName: index === 0 ? "가로" : "세로"
                        readonly property int buttonW: Math.floor((width-164)/2)
                        y: inside.firstRow + index * (inside.rowsGap + height)
                        height: inside.rowH
                        width: inside.width
                        Type {
                            height: parent.height
                            text: axis.axisName
                            font.pixelSize: book.wide ? 18 : 16
                            font.weight: Font.Medium
                        }
                        Type {
                            x: 34
                            width: 76
                            height: parent.height
                            text: book.number(axis.value)
                            objectName: axis.index === 0 ? "horizontal" : "vertical"
                            font.pixelSize: book.wide ? 29 : 26
                            font.weight: Font.Bold
                            font.letterSpacing: -0.45
                            fontSizeMode: Text.HorizontalFit
                            minimumPixelSize: 14
                            horizontalAlignment: Text.AlignRight
                        }
                        Type {
                            x: 116
                            y: 3
                            height: parent.height
                            text: "mm"
                            font.pixelSize: 14
                            color: book.muted
                        }
                        Repeater {
                            model: 2
                            Touch {
                                id: moveButton
                                required property int index
                                property string direction: axis.index ? (index ? "down" : "up") : (index ? "right" : "left")
                                width: axis.buttonW
                                height: axis.height
                                x: axis.width - width - (1-index) * (width+8)
                                objectName: direction
                                text: (axis.index ? (index ? "아래로" : "위로") : (index ? "오른쪽으로" : "왼쪽으로")) + " 0.1 mm"
                                onClicked: book.adjust(axis.index, index ? 1 : -1)
                                contentItem: Item {
                                    Row {
                                        anchors.centerIn: parent
                                        spacing: 4
                                        layoutDirection: moveButton.index ? Qt.RightToLeft : Qt.LeftToRight
                                        Symbol {
                                            anchors.verticalCenter: parent.verticalCenter
                                            shape: moveButton.direction
                                            width: moveButton.width >= 68 ? 19 : 16
                                            height: width
                                        }
                                        Type {
                                            anchors.verticalCenter: parent.verticalCenter
                                            text: moveButton.index ? "+0.1" : "−0.1"
                                            font.weight: Font.Medium
                                            font.pixelSize: moveButton.width >= 68 ? 14 : 12
                                        }
                                    }
                                }
                            }
                        }
                    }
                }
                Item {
                    id: note
                    y: inside.firstRow + inside.rowH * 2 + inside.rowsGap
                    width: parent.width
                    height: actions.y - y
                    Type {
                        height: parent.height
                        width: parent.width
                        color: book.muted
                        wrapMode: Text.WordWrap
                        font.pixelSize: book.wide ? 15 : 13
                        text: book.previous
                            ? (book.dirty ? "취소 시 복귀" : "확정값") + "    가로 " + book.number(book.previous[0])
                              + "  ·  세로 " + book.number(book.previous[1]) + " mm"
                            : book.dirty ? "취소하면 첫 교정쇄로 돌아갑니다" : "오른쪽과 아래쪽이 + 방향입니다"
                    }
                }
                Item {
                    id: actions
                    anchors.bottom: parent.bottom
                    anchors.bottomMargin: book.wide ? 30 : book.compact ? 10 : 17
                    width: parent.width
                    height: book.wide ? 60 : book.compact ? 48 : 52
                    Touch {
                        id: undoButton
                        objectName: "cancel"
                        width: Math.round(parent.width * 0.35)
                        height: parent.height
                        text: "취소"
                        enabled: book.dirty
                        onClicked: {
                            const keyboard = visualFocus
                            book.cancel()
                            book.resumeEditing(keyboard)
                        }
                        contentItem: Item {
                            Row {
                                anchors.centerIn: parent
                                spacing: 7
                                Symbol {
                                    shape: "undo"
                                    width: 19; height: 19
                                    tone: undoButton.enabled ? book.ink : "#8b918d"
                                    anchors.verticalCenter: parent.verticalCenter
                                }
                                Type {
                                    text: undoButton.text
                                    font.weight: Font.DemiBold
                                    font.pixelSize: 16
                                    color: undoButton.enabled ? book.ink : book.muted
                                }
                            }
                        }
                    }
                    Touch {
                        id: saveButton
                        objectName: "save"
                        width: parent.width - undoButton.width - 10
                        height: parent.height
                        anchors.right: parent.right
                        solid: true
                        enabled: book.dirty || !book.previous
                        text: book.sheet.p + (enabled ? "쪽 확정" : "쪽 확정됨")
                        onClicked: {
                            const keyboard = visualFocus
                            book.apply()
                            book.resumeEditing(keyboard)
                        }
                        contentItem: Item {
                            Row {
                                anchors.centerIn: parent
                                spacing: 8
                                Symbol {
                                    shape: "tick"
                                    width: 20; height: 20
                                    tone: saveButton.enabled ? "white" : book.ink
                                    anchors.verticalCenter: parent.verticalCenter
                                }
                                Type {
                                    text: saveButton.text
                                    font.weight: Font.Bold
                                    font.pixelSize: 16
                                    color: saveButton.enabled ? "white" : book.ink
                                }
                            }
                        }
                    }
                }
            }
        }
    }

    Popup {
        id: ledger
        parent: Overlay.overlay
        anchors.centerIn: parent
        width: Math.min(book.width - 32, 458)
        height: 450
        padding: 18
        modal: true
        focus: true
        closePolicy: Popup.CloseOnEscape | Popup.CloseOnPressOutside
        Overlay.modal: Rectangle { color: "#990b1011" }
        background: Rectangle { color: book.panel; radius: 15 }
        onOpened: ledgerRows.itemAt(book.current).forceActiveFocus(Qt.PopupFocusReason)
        onClosed: {
            if (targetPage >= 0) book.select(targetPage, keyboardExit)
            else openLedger.forceActiveFocus(keyboardExit ? Qt.TabFocusReason : Qt.PopupFocusReason)
            targetPage = -1
            keyboardExit = false
        }
        property int targetPage: -1
        property bool keyboardExit: false
        contentItem: Item {
            id: table
            readonly property int axisW: Math.floor((width-136)/2)
            Type {
                text: "보정량 확정표"
                font.pixelSize: 21
                font.weight: Font.Bold
                font.letterSpacing: -0.7
            }
            Type {
                anchors.right: parent.right
                y: 4
                text: book.count + " / 4"
                color: book.muted
                font.pixelSize: 16
                font.weight: Font.Medium
            }
            Type {
                y: 37
                text: "첫 교정쇄에서 주홍판을 옮긴 총량 (mm)"
                color: book.muted
                font.pixelSize: 14
            }
            Repeater {
                model: ["쪽","상태","가로","세로"]
                Type {
                    required property int index
                    required property string modelData
                    y: 77
                    x: index === 0 ? 4 : index === 1 ? 49 : 111 + (index-2) * table.axisW
                    width: index < 2 ? 52 : table.axisW
                    text: modelData
                    font.pixelSize: 13
                    color: book.muted
                    horizontalAlignment: index < 2 ? Text.AlignLeft : Text.AlignRight
                }
            }
            Rectangle { y: 103; width: parent.width; height: 1; color: book.ink }
            Repeater {
                id: ledgerRows
                model: 4
                Touch {
                    id: rowButton
                    required property int index
                    property var entry: book.confirmed[index]
                    property bool editing: book.changed(index)
                    y: 104 + 52 * index
                    width: table.width
                    height: 52
                    flatFace: true
                    roundness: 4
                    objectName: "row" + book.sheets[index].p
                    highlighted: index === book.current
                    text: book.sheets[index].p + "쪽 열기"
                    Accessible.name: text + " " + book.sheets[index].name + " " + book.stateOf(index)
                                     + (entry ? " 확정값 가로 " + book.number(entry[0])
                                     + " 세로 " + book.number(entry[1]) + " 밀리미터" : " 미확정")
                    onClicked: {
                        ledger.targetPage = index
                        ledger.keyboardExit = visualFocus
                        ledger.close()
                    }
                    contentItem: Item {
                        Type {
                            x: 4
                            height: parent.height
                            text: book.sheets[rowButton.index].p + "쪽"
                            font.weight: Font.Medium
                            font.pixelSize: 15
                        }
                        Type {
                            x: 49
                            height: parent.height
                            text: rowButton.editing ? book.stateOf(rowButton.index) : rowButton.entry ? "확정" : "미확정"
                            color: rowButton.editing ? "#b82e11" : book.muted
                            font.pixelSize: 13
                        }
                        Repeater {
                            model: 2
                            Type {
                                required property int index
                                objectName: rowButton.objectName + (index ? "Y" : "X")
                                x: 111 + index * table.axisW
                                width: table.axisW
                                height: parent.height
                                text: rowButton.entry ? book.number(rowButton.entry[index]) : "—"
                                font.pixelSize: 17
                                font.weight: Font.DemiBold
                                color: rowButton.entry ? book.ink : book.muted
                                horizontalAlignment: Text.AlignRight
                            }
                        }
                        Symbol {
                            width: 15; height: 15
                            anchors.right: parent.right
                            anchors.verticalCenter: parent.verticalCenter
                            shape: "next"
                            tone: book.muted
                        }
                        Rectangle {
                            anchors.bottom: parent.bottom
                            width: parent.width; height: 1
                            color: book.line
                        }
                    }
                }
            }
            Type {
                y: 313
                height: 51
                width: table.width
                wrapMode: Text.WordWrap
                font.pixelSize: 13
                color: book.muted
                text: book.confirmed.some((v,i) => v && book.changed(i))
                    ? "재조정 중인 쪽은 직전 확정값을 표시합니다."
                    : "오른쪽과 아래쪽이 + 방향입니다."
            }
            Touch {
                anchors.bottom: parent.bottom
                width: parent.width
                height: 48
                objectName: "close"
                text: "닫기"
                solid: true
                onClicked: {
                    ledger.keyboardExit = visualFocus
                    ledger.close()
                }
            }
        }
    }
}
