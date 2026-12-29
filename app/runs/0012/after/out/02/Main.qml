import QtQuick
import QtQuick.Controls

Window {
    id: desk
    width: 1120
    height: 720
    minimumWidth: 1120
    minimumHeight: 720
    visible: true
    title: "한 칸의 도시  ·  진행 데스크"
    color: "#11151e"
    onClosing: audience.close()

    readonly property string face: "Noto Sans CJK KR"
    readonly property color primary: "#f2f4f8"
    readonly property color muted: "#a9b4c7"
    readonly property color amber: "#ffca6a"
    readonly property color liveColor: "#ff867a"
    readonly property color line: "#343f51"
    readonly property real wide: Math.min(1, Math.max(0, (width - 1120) / 240))
    readonly property real tall: Math.min(1, Math.max(0, (height - 720) / 100))
    readonly property int side: Math.round(24 + 8 * wide)
    readonly property int inner: width - side * 2
    readonly property int gutter: Math.round(20 + 4 * wide)
    readonly property int bar: Math.round(64 + 8 * tall)
    readonly property int screenTop: bar + Math.round(46 + 4 * tall)
    readonly property int screenWidth: Math.floor((inner - gutter) / 2)
    readonly property int screenHeight: Math.floor(Math.min(screenWidth * 9 / 16, 296 + 62 * tall))
    readonly property int formTop: screenTop + screenHeight + Math.round(10 + 4 * tall)
    readonly property int controlTop: formTop + 36
    readonly property int controlHeight: Math.round(52 + 4 * tall)
    readonly property int orderTop: controlTop + controlHeight + Math.round(14 + 4 * tall)
    readonly property int rowTop: orderTop + 44
    readonly property int rowHeight: height - rowTop - Math.round(24 + tall * 4)
    readonly property int rowGap: Math.round(12 + wide * 2)

    // 준비 원고는 각자 보관하고, 관객에게는 확정한 한 장만 보낸다.
    property var speakers: [
        { slot: 0, person: "이현",   org: "모퉁이책방",           memo: "사회 · 시작 인사" },
        { slot: 1, person: "서도윤", org: "낮은담 건축사사무소",  memo: "발표 · 핀 마이크" },
        { slot: 2, person: "문가람", org: "돌계단 극장",         memo: "발표 · 영상 먼저" },
        { slot: 3, person: "서도연", org: "골목문화연구소",      memo: "발표 · 원격 연결" },
        { slot: 4, person: "한여름", org: "사이정원",            memo: "대화 · 의자 추가" }
    ]
    property var unsent: [null, null, null, null, null]
    property var live: speakers[0]
    property int selected: 1
    property bool covered: false
    readonly property var original: speakers[selected]
    readonly property bool editing: nameBox.activeFocus || orgBox.activeFocus
    readonly property bool composing: nameBox.inProgress || orgBox.inProgress
    readonly property string compositionHint: (nameBox.inProgress ? "이름" : "소속") + " 입력을 먼저 마쳐 주세요"
    readonly property bool modified: nameBox.text !== original.person || orgBox.text !== original.org
    readonly property string person: cleanLine(nameBox.text)
    readonly property string affiliation: cleanLine(orgBox.text)
    readonly property var nameProof: typeset(person, true)
    readonly property var orgProof: typeset(affiliation, false)
    readonly property string nameError: !person ? "이름을 입력해 주세요" :
                                         !nameProof.fits ? "이름을 조금 줄여 주세요" : ""
    readonly property string orgError: !affiliation ? "소속을 입력해 주세요" :
                                       !orgProof.fits ? "소속을 조금 줄여 주세요" : ""
    readonly property string invalid: nameError || orgError
    readonly property bool unchanged: selected === live.slot && person === live.person && affiliation === live.org
    readonly property bool canTake: !covered && !composing && !invalid && !unchanged

    function cleanLine(raw) {
        const text = raw.replace(/[\u0000-\u001f\u007f\u2028\u2029]/g, " ").trim()
        return text.replace(/[\s\u00AD\u034F\u061C\u115F\u1160\u17B4\u17B5\u180E\u200B-\u200F\u202A-\u202E\u2060-\u206F\u2800\u3164\uFE00-\uFE0F\uFEFF\uFFA0]/g, "") ? text : ""
    }
    function storeDraft(index, value) {
        const entries = unsent.slice()
        entries[index] = value
        unsent = entries
    }
    function loadField(field, value) {
        // 같은 값의 다른 사람으로 바뀌어도 이전 입력의 실행 취소가 넘어가지 않게 한다.
        if (field.text === value && (field.canUndo || field.canRedo))
            field.text = value.length ? "" : " "
        field.text = value
        field.deselect()
        field.cursorPosition = 0
    }
    function loadSelection() {
        const draft = unsent[selected] || original
        loadField(nameBox, draft.person)
        loadField(orgBox, draft.org)
    }
    function focusSelection(keyboard) {
        const card = cards.itemAt(selected)
        if (card)
            card.forceActiveFocus(keyboard ? Qt.TabFocusReason : Qt.MouseFocusReason)
    }
    function prepare(index, keyboard) {
        if (composing || index < 0 || index >= speakers.length)
            return
        if (index !== selected) {
            storeDraft(selected, modified ? {person: nameBox.text, org: orgBox.text} : null)
            selected = index
            loadSelection()
        }
        focusSelection(keyboard)
    }
    function undoDraft() {
        if (composing)
            return
        storeDraft(selected, null)
        loadSelection()
        nameBox.forceActiveFocus()
    }
    function take() {
        if (!canTake)
            return
        const approved = {slot: selected, person: person, org: affiliation, memo: original.memo}
        const updated = speakers.slice()
        updated[selected] = approved
        live = approved
        speakers = updated
        storeDraft(selected, null)
        if (modified)
            loadSelection()
        if (!editing)
            focusSelection(false)
    }

    // 실제 글자 폭으로 한두 줄을 정한다. 읽을 수 있는 크기 아래에서는 송출을 막는다.
    FontMetrics {
        id: nameMetrics
        font.family: desk.face
        font.weight: Font.Black
        font.pixelSize: 100
    }
    FontMetrics {
        id: orgMetrics
        font.family: desk.face
        font.weight: Font.Medium
        font.pixelSize: 100
    }
    function typeset(value, heading) {
        const metric = heading ? nameMetrics : orgMetrics
        const room = heading ? 455 : 365
        const cap = heading ? 153 : 40
        const letters = Array.from(value)
        if (letters.length > 128)
            return {label: "", size: cap, fits: false}
        const extent = metric.advanceWidth(value)
        let pixels = Math.min(cap, Math.floor(room * 100 / Math.max(1, extent)))
        let label = value
        if (pixels < (heading ? 65 : 31)) {
            let chosen = Infinity
            for (let i = 1; i < letters.length; ++i) {
                const first = letters.slice(0, i).join("").trim()
                const second = letters.slice(i).join("").trim()
                if (!first || !second)
                    continue
                const widest = Math.max(metric.advanceWidth(first), metric.advanceWidth(second))
                const inside = !/\s/.test(letters[i-1] + letters[i])
                const cost = widest + (inside ? .10 * extent : 0)
                if (cost < chosen) {
                    chosen = cost
                    label = first + "\n" + second
                    pixels = Math.min(heading ? 79 : 33, Math.floor(room * 100 / Math.max(widest, 1)))
                }
            }
        }
        return {label: label, size: Math.max(1, pixels), fits: pixels >= (heading ? 24 : 17)}
    }

    Component.onCompleted: loadSelection()
    Shortcut {
        sequence: "F5"
        autoRepeat: false
        onActivated: desk.take()
    }
    Shortcut {
        sequence: "F9"
        autoRepeat: false
        onActivated: desk.covered = !desk.covered
    }

    component Copy: Text {
        color: desk.primary
        font.family: desk.face
        font.pixelSize: 15
        font.weight: Font.Medium
        textFormat: Text.PlainText
        verticalAlignment: Text.AlignVCenter
    }

    component Poster: Item {
        id: poster
        required property int slot
        required property var heading
        required property var place
        width: 960
        height: 540
        clip: true
        Night { y: -540 * poster.slot }
        Emblem { x: 64; y: 52 }
        Copy {
            x: 125; y: 42
            height: 63
            text: "한 칸의 도시"
            font.pixelSize: 34
            font.weight: Font.Bold
            color: "#ffe4a5"
        }
        Copy {
            x: poster.heading.size < 100 ? 61 : 54
            y: 145 - (poster.heading.label.indexOf("\n") >= 0 ? 11 : 0)
                   - (poster.place.label.indexOf("\n") >= 0 ? 7 : 0)
            width: 464; height: 213
            text: poster.heading.fits ? poster.heading.label : ""
            font.pixelSize: poster.heading.size
            font.weight: Font.Black
            font.letterSpacing: -0.03 * poster.heading.size
            lineHeightMode: Text.FixedHeight
            lineHeight: 1.15 * font.pixelSize
            color: "#fff5d9"
        }
        Copy {
            x: 64; y: 341
            width: 365; height: 72
            text: poster.place.fits ? poster.place.label : ""
            font.pixelSize: poster.place.size
            lineHeightMode: Text.FixedHeight
            lineHeight: 1.16 * font.pixelSize
            color: "#fff1d8"
        }
    }

    Window {
        id: audience
        transientParent: null
        visible: true
        width: 960; height: 540
        minimumWidth: 960; maximumWidth: 960
        minimumHeight: 540; maximumHeight: 540
        color: "black"
        title: "한 칸의 도시"
        Poster {
            slot: desk.live.slot
            heading: desk.typeset(desk.live.person, true)
            place: desk.typeset(desk.live.org, false)
        }
        Rectangle {
            anchors.fill: parent
            color: "black"
            visible: desk.covered
        }
    }

    component Glyph: Canvas {
        id: symbol
        property string kind: ""
        property color tint: desk.primary
        width: 20
        height: width
        antialiasing: true
        onKindChanged: requestPaint()
        onTintChanged: requestPaint()
        onPaint: {
            const c = getContext("2d")
            c.reset()
            c.scale(width / 24, height / 24)
            c.strokeStyle = tint.toString()
            c.fillStyle = tint.toString()
            c.lineWidth = 1.85
            c.lineCap = "round"
            c.lineJoin = "round"
            function path(p) {
                c.beginPath()
                c.moveTo(p[0],p[1])
                for(let i=2; i<p.length; i+=2) c.lineTo(p[i],p[i+1])
                c.stroke()
            }
            if (kind === "take") {
                path([3,12,17,12])
                path([11,6,17,12,11,18])
                path([21,5,21,19])
            } else if (kind === "cover") {
                path([3,3,21,21])
                path([3,8,3,17,13,17])
                path([9,4,21,4,21,15])
                path([12,17,12,21])
                path([8,21,16,21])
            } else if (kind === "open") {
                path([2,4,22,4,22,17,2,17,2,4])
                path([12,17,12,21])
                path([8,21,16,21])
                path([10,8,15,10.5,10,13,10,8])
            } else if (kind === "edit") {
                path([4,15,15.5,3.5,20.5,8.5,9,20,3,21,4,15])
                path([13,6,18,11])
            } else if (kind === "note") {
                path([4,3,20,3,20,15,14,21,4,21,4,3])
                path([14,21,14,15,20,15])
                path([8,8,16,8])
                path([8,12,13,12])
            } else if (kind === "undo") {
                path([8,4,3,9,8,14])
                path([4,9,15,9])
                c.beginPath()
                c.arc(15,14,5,-Math.PI/2,Math.PI/2)
                c.stroke()
                path([15,19,10,19])
            }
        }
    }

    component KeyBadge: Rectangle {
        id: key
        property string label: ""
        property color ink: desk.muted
        width: Math.max(29, caption.implicitWidth + 15)
        height: 24
        radius: 5
        color: "transparent"
        border.color: Qt.rgba(ink.r, ink.g, ink.b, 0.45)
        Copy {
            id: caption
            anchors.centerIn: parent
            text: key.label
            font.pixelSize: 13
            font.weight: Font.DemiBold
            color: key.ink
        }
    }

    component Touch: AbstractButton {
        id: touch
        focusPolicy: desk.composing ? Qt.NoFocus : Qt.TabFocus
        hoverEnabled: true
        Keys.onReturnPressed: event => {
            if (!event.isAutoRepeat)
                click()
        }
        Keys.onEnterPressed: event => {
            if (!event.isAutoRepeat)
                click()
        }
        HoverHandler { cursorShape: touch.enabled ? Qt.PointingHandCursor : Qt.ArrowCursor }
        Accessible.name: text
    }

    component DeskAction: Touch {
        id: action
        property bool highlighted: false
        property string kind
        property string shortcutKey
        readonly property color ink: !enabled ? "#8792a4" : highlighted ? "#1c2330" : desk.primary
        background: Rectangle {
            radius: 9
            color: !action.enabled ? "#252e3d"
                 : action.highlighted ? action.pressed ? "#e4a44c" : action.hovered ? "#ffd987" : desk.amber
                 : action.pressed ? "#222a36" : action.hovered ? "#39465b" : "#252f40"
            border.width: action.visualFocus ? 3 : 1
            border.color: action.visualFocus ? "#ffffff" : action.highlighted || !action.enabled ? "transparent" : "#445168"
        }
        contentItem: Item {
            Row {
                anchors.centerIn: parent
                spacing: 10
                Glyph {
                    anchors.verticalCenter: parent.verticalCenter
                    kind: action.kind
                    width: 21
                    tint: action.ink
                }
                Copy {
                    text: action.text
                    color: action.ink
                    font.pixelSize: action.kind === "take" ? 18 : 15
                    font.weight: Font.Bold
                }
                KeyBadge {
                    anchors.verticalCenter: parent.verticalCenter
                    label: action.shortcutKey
                    ink: action.ink
                }
            }
        }
    }

    component Entry: TextField {
        id: field
        property string caption
        property string error
        readonly property bool inProgress: inputMethodComposing || preeditText.length > 0
        readonly property bool waiting: desk.composing && !inProgress
        focusPolicy: waiting ? Qt.NoFocus : Qt.StrongFocus
        height: desk.controlHeight
        color: desk.primary
        font.family: desk.face
        font.pixelSize: 18
        font.weight: Font.Medium
        verticalAlignment: TextInput.AlignVCenter
        leftPadding: 76
        rightPadding: 14
        selectionColor: desk.amber
        selectedTextColor: "#151d2d"
        selectByMouse: true
        placeholderTextColor: "#8390a4"
        Accessible.name: "준비 " + caption
        Accessible.description: error
        background: Rectangle {
            radius: 9
            color: field.activeFocus ? "#182235" : "#1b2331"
            border.width: field.activeFocus || field.error ? 2 : 1
            border.color: field.error && !desk.composing ? desk.liveColor :
                          field.activeFocus ? desk.amber : field.hovered ? "#75839b" : "#414e63"
        }
        Copy {
            x: 15
            anchors.verticalCenter: parent.verticalCenter
            font.pixelSize: 14
            text: field.caption
            color: desk.muted
        }
        Rectangle {
            x: 58
            anchors.verticalCenter: parent.verticalCenter
            width: 1; height: 20
            color: "#485568"
        }
        // 입력기가 조합을 마치기 전에 다른 칸으로 커서가 건너가지 않게 한다.
        MouseArea {
            anchors.fill: parent
            enabled: field.waiting
            cursorShape: Qt.ForbiddenCursor
        }
        Keys.onPressed: event => {
            if (field.inProgress && (event.key === Qt.Key_Tab || event.key === Qt.Key_Backtab))
                event.accepted = true
        }
        Keys.onEscapePressed: event => {
            if (!desk.composing)
                desk.focusSelection(true)
            else
                event.accepted = false
        }
    }

    component Monitor: Item {
        id: monitor
        required property bool preview
        width: desk.screenWidth
        height: desk.screenTop + desk.screenHeight - desk.bar
        y: desk.bar
        readonly property bool dark: !preview && desk.covered
        readonly property bool problem: preview && !!desk.invalid
        readonly property color accent: preview ? desk.amber : dark ? desk.muted : desk.liveColor
        Item {
            width: parent.width
            height: desk.screenTop - desk.bar
            Rectangle {
                width: 10; height: 10
                radius: monitor.preview ? 2 : 5
                color: monitor.accent
                anchors.verticalCenter: parent.verticalCenter
            }
            Copy {
                x: 20
                height: parent.height
                text: monitor.preview ? "준비 화면" : monitor.dark ? "무대 가림 중" : "현재 무대"
                font.pixelSize: 17
                font.weight: Font.Bold
            }
            Row {
                anchors.right: parent.right
                anchors.verticalCenter: parent.verticalCenter
                spacing: 7
                Glyph {
                    width: 16
                    kind: "note"
                    tint: desk.muted
                    anchors.verticalCenter: parent.verticalCenter
                }
                Copy {
                    text: monitor.preview ? desk.original.memo : desk.live.memo
                    color: desk.muted
                    font.pixelSize: 14
                }
            }
        }
        Rectangle {
            width: parent.width
            height: desk.screenHeight
            anchors.bottom: parent.bottom
            color: "#090d15"
            clip: true
            Poster {
                anchors.centerIn: parent
                scale: Math.min(parent.width / width, parent.height / height)
                slot: monitor.preview ? desk.selected : desk.live.slot
                heading: monitor.preview ? desk.nameProof : desk.typeset(desk.live.person, true)
                place: monitor.preview ? desk.orgProof : desk.typeset(desk.live.org, false)
            }
            Rectangle {
                anchors.fill: parent
                visible: monitor.dark || monitor.problem
                color: monitor.dark ? "black" : "#1b2331"
                Column {
                    anchors.centerIn: parent
                    width: parent.width - 48
                    spacing: 9
                    Glyph {
                        anchors.horizontalCenter: parent.horizontalCenter
                        kind: monitor.dark ? "cover" : "edit"
                        width: 30
                        tint: monitor.dark ? desk.muted : desk.amber
                    }
                    Copy {
                        width: parent.width
                        horizontalAlignment: Text.AlignHCenter
                        text: monitor.dark ? "관객에게 검은 화면 표시 중" :
                              desk.composing ? desk.compositionHint : desk.invalid
                        font.pixelSize: 18
                        font.weight: Font.Bold
                    }
                    Copy {
                        width: parent.width
                        horizontalAlignment: Text.AlignHCenter
                        text: monitor.dark ? "가림 해제 시   " + desk.live.person + "  ·  " + desk.live.org :
                              desk.person && desk.affiliation ? "두 줄 안에 들어가도록 문구를 줄여 주세요" :
                              "이름과 소속이 모두 있어야 무대에 내보낼 수 있습니다"
                        color: desk.muted
                        font.pixelSize: 15
                        wrapMode: Text.Wrap
                    }
                }
            }
            Rectangle {
                anchors.fill: parent
                color: "transparent"
                border.color: "#354359"
            }
        }
    }

    FocusScope {
        anchors.fill: parent
        focus: true
        Keys.onPressed: event => {
            if (desk.editing || event.modifiers !== Qt.NoModifier)
                return
            if (event.key === Qt.Key_Left || event.key === Qt.Key_Right) {
                event.accepted = true
                const offset = event.key === Qt.Key_Left ? -1 : 1
                desk.prepare((desk.selected + offset + desk.speakers.length) % desk.speakers.length, true)
            }
        }
        Rectangle {
            width: parent.width
            height: desk.bar
            color: "#181f2c"
            Rectangle {
                anchors.bottom: parent.bottom
                width: parent.width
                height: 1
                color: "#293344"
            }
            Emblem {
                x: desk.side - 1
                anchors.verticalCenter: parent.verticalCenter
                scale: 0.77
                transformOrigin: Item.Left
            }
            Copy {
                id: title
                x: desk.side + 47
                height: parent.height
                text: "한 칸의 도시"
                font.pixelSize: 22
                font.weight: Font.Bold
            }
            Rectangle {
                x: title.x + title.width + 20
                anchors.verticalCenter: parent.verticalCenter
                width: 1; height: 20
                color: "#454f60"
            }
            Copy {
                x: title.x + title.width + 40
                height: parent.height
                text: "진행 데스크"
                color: desk.muted
                font.pixelSize: 16
            }
            DeskAction {
                id: curtain
                x: parent.width - desk.side - width
                anchors.verticalCenter: parent.verticalCenter
                width: 187
                height: 42
                text: desk.covered ? "가림 해제" : "무대 가리기"
                shortcutKey: "F9"
                kind: desk.covered ? "open" : "cover"
                highlighted: desk.covered
                onClicked: desk.covered = !desk.covered
            }
        }
        Monitor {
            x: desk.side
            preview: false
        }
        Monitor {
            x: desk.width - desk.side - width
            preview: true
        }
        Item {
            x: desk.side; y: desk.formTop
            width: desk.inner
            height: 36
            Glyph {
                anchors.verticalCenter: parent.verticalCenter
                kind: "edit"
                tint: desk.amber
                width: 17
            }
            Copy {
                x: 24
                height: parent.height
                text: "준비 내용"
                font.pixelSize: 15
                font.weight: Font.Bold
            }
            Copy {
                x: 107
                height: parent.height
                visible: desk.modified
                color: desk.amber
                text: "수정 중"
                font.pixelSize: 13
            }
            Touch {
                x: 165
                height: parent.height
                width: 97
                visible: desk.modified
                enabled: !desk.composing
                text: "원래대로"
                onClicked: desk.undoDraft()
                background: Rectangle {
                    anchors.fill: parent
                    anchors.margins: 2
                    radius: 5
                    border.color: parent.visualFocus ? desk.amber : "transparent"
                    color: parent.hovered ? "#283447" : "transparent"
                }
                contentItem: Row {
                    spacing: 5
                    Glyph {
                        anchors.verticalCenter: parent.verticalCenter
                        width: 16
                        tint: desk.muted
                        kind: "undo"
                    }
                    Copy {
                        anchors.verticalCenter: parent.verticalCenter
                        text: "원래대로"
                        color: desk.muted
                        font.pixelSize: 13
                    }
                }
            }
            Copy {
                anchors.right: parent.right
                height: parent.height
                font.pixelSize: 14
                color: desk.invalid && !desk.composing ? desk.liveColor :
                       desk.composing || desk.covered ? desk.amber : desk.muted
                text: desk.composing ? desk.compositionHint : desk.invalid ? desk.invalid :
                      desk.covered ? "가림을 해제한 뒤 내보낼 수 있습니다" :
                      desk.unchanged ? "현재 무대와 같은 내용입니다" :
                      desk.modified ? "내보내면 출연자 정보도 바뀝니다" : ""
            }
        }
        Entry {
            id: nameBox
            x: desk.side; y: desk.controlTop
            width: Math.floor(desk.inner * 0.235)
            caption: "이름"
            error: desk.nameError
            placeholderText: "이름 입력"
            onAccepted: if (!desk.composing) orgBox.forceActiveFocus()
        }
        Entry {
            id: orgBox
            x: nameBox.x + nameBox.width + desk.rowGap
            y: desk.controlTop
            width: send.x - x - desk.rowGap
            caption: "소속"
            error: desk.orgError
            placeholderText: "소속 입력"
            onAccepted: if (!desk.composing) desk.focusSelection(true)
        }
        DeskAction {
            id: send
            x: desk.width - desk.side - width
            y: desk.controlTop
            width: Math.round(desk.inner * 0.285)
            height: desk.controlHeight
            highlighted: true
            kind: "take"
            text: "무대에 내보내기"
            shortcutKey: "F5"
            enabled: desk.canTake
            property int armedSlot: -1
            property string armedName
            property string armedOrg
            onPressed: {
                armedSlot = desk.selected
                armedName = desk.person
                armedOrg = desk.affiliation
            }
            onClicked: {
                if (armedSlot === desk.selected && armedName === desk.person && armedOrg === desk.affiliation)
                    desk.take()
            }
        }
        Item {
            x: desk.side; y: desk.orderTop
            width: desk.inner
            height: 44
            Copy {
                height: parent.height
                text: "출연 순서"
                font.pixelSize: 17
                font.weight: Font.Bold
            }
            Row {
                anchors.right: parent.right
                anchors.verticalCenter: parent.verticalCenter
                spacing: 8
                visible: !desk.composing
                KeyBadge { label: desk.editing ? "Esc" : "←   →" }
                Copy {
                    text: desk.editing ? "편집 마치기" : "준비 이동"
                    height: 24
                    font.pixelSize: 13
                    color: desk.muted
                }
                Item { width: 7; height: 24 }
                KeyBadge { label: "Ctrl + 1–5" }
                Copy {
                    text: "바로 선택"
                    height: 24
                    font.pixelSize: 13
                    color: desk.muted
                }
            }
        }
        Repeater {
            id: cards
            model: 5
            delegate: Touch {
                id: card
                required property int index
                readonly property real pitch: (desk.inner + desk.rowGap) / 5
                readonly property var speaker: desk.speakers[index]
                readonly property bool current: index === desk.live.slot
                readonly property bool ready: index === desk.selected
                readonly property bool revised: ready ? desk.modified : desk.unsent[index] !== null
                x: desk.side + Math.round(index * pitch)
                y: desk.rowTop
                width: Math.round((index + 1) * pitch) - Math.round(index * pitch) - desk.rowGap
                height: desk.rowHeight
                enabled: !desk.composing
                text: speaker.person + "   " + speaker.org
                Accessible.description: speaker.memo
                onClicked: desk.prepare(index, visualFocus)
                Shortcut {
                    sequence: "Ctrl+" + (card.index + 1)
                    autoRepeat: false
                    onActivated: desk.prepare(card.index, true)
                }
                background: Rectangle {
                    radius: 10
                    border.width: card.ready || card.visualFocus ? 2 : 1
                    border.color: card.ready ? desk.amber : card.visualFocus ? "#d6deea" :
                                  card.hovered ? "#65738b" : desk.line
                    color: card.pressed ? "#384457" :
                           card.ready ? card.hovered ? "#39332d" : "#2c2927" :
                           card.hovered ? "#242f41" : "#1c2432"
                    Rectangle {
                        visible: card.visualFocus && card.ready
                        anchors.fill: parent
                        anchors.margins: 5
                        radius: 6
                        color: "transparent"
                        border.color: "#aa925f"
                    }
                }
                contentItem: Item {
                    Copy {
                        x: 15
                        y: Math.round(parent.height * .10)
                        height: 32
                        text: "0" + (card.index + 1)
                        color: card.ready ? desk.amber : "#96a4b9"
                        font.pixelSize: 14
                        font.weight: Font.DemiBold
                    }
                    Copy {
                        x: 43
                        y: Math.round(parent.height * .10)
                        height: 32
                        width: tag.x - x - 6
                        text: card.speaker.person
                        font.pixelSize: 20
                        font.weight: Font.Bold
                        fontSizeMode: Text.HorizontalFit
                        minimumPixelSize: 14
                        elide: Text.ElideMiddle
                    }
                    Copy {
                        id: tag
                        anchors.right: parent.right
                        anchors.rightMargin: 15
                        y: Math.round(parent.height * .10)
                        height: 32
                        text: card.current ? (desk.covered ? "복귀" : "무대") + (card.ready ? " · 준비" : "") :
                              card.ready ? "준비" : ""
                        color: card.current ? desk.covered ? desk.muted : desk.liveColor : desk.amber
                        font.pixelSize: 13
                        font.weight: Font.Bold
                    }
                    Copy {
                        x: 15
                        y: Math.round(parent.height * .39)
                        width: parent.width - 30
                        height: 24
                        text: card.speaker.org
                        font.pixelSize: 15
                        color: "#d4dce8"
                        elide: Text.ElideMiddle
                    }
                    Rectangle {
                        x: 15
                        y: Math.round(parent.height * .655)
                        width: parent.width - 30
                        height: 1
                        color: card.ready ? "#514739" : desk.line
                    }
                    Copy {
                        x: 15
                        y: Math.round(parent.height * .735)
                        height: 23
                        text: card.speaker.memo
                        font.pixelSize: 14
                        color: desk.muted
                    }
                    Copy {
                        anchors.right: parent.right
                        anchors.rightMargin: 15
                        y: Math.round(parent.height * .735)
                        height: 23
                        visible: card.revised
                        text: card.ready ? "수정 중" : "수정본"
                        font.pixelSize: 12
                        font.weight: Font.DemiBold
                        color: desk.amber
                    }
                }
            }
        }
    }

    component Emblem: Canvas {
        width: 46; height: 46
        onPaint: {
            let c = getContext("2d")
            c.lineWidth=4
            c.strokeStyle="#ffca66"
            c.beginPath()
            c.moveTo(3,40); c.lineTo(3,14); c.lineTo(22,4); c.lineTo(42,14)
            c.lineTo(42,40); c.lineTo(29,40); c.lineTo(29,25); c.lineTo(18,30); c.lineTo(18,42)
            c.stroke()
            c.fillStyle="#ffca66"; c.fillRect(10,36,7,6)
        }
    }

    // 같은 골목의 다섯 가게를 첫 표시 때 함께 그려 둔다.
    // 송출할 때는 창을 옮겨 그림과 문구를 한 번에 바꾼다.
    component Night: Canvas {
        width: 960
        height: 540 * 5
        antialiasing: true
        smooth: true
        onPaint: {
            const c = getContext("2d")
            c.reset()
            for (let i = 0; i < 5; ++i) {
                c.save()
                c.translate(0, 540*i)
                c.beginPath()
                c.rect(0, 0, 960, 540)
                c.clip()
                paintBay(c, i)
                c.restore()
            }
        }
        function paintBay(c, motif) {
            function shape(col, p) {
                c.beginPath()
                c.moveTo(p[0],p[1])
                for(let i=2; i<p.length; i+=2) c.lineTo(p[i],p[i+1])
                c.closePath()
                c.fillStyle = col
                c.fill()
            }
            function box(col,x,y,w,h) {
                c.fillStyle=col
                c.fillRect(x,y,w,h)
            }
            function disk(col,x,y,r) {
                c.fillStyle=col
                c.beginPath()
                c.arc(x,y,r,0,Math.PI*2)
                c.fill()
            }
            function glow(x,y,r,a,b) {
                const g=c.createRadialGradient(x,y,0,x,y,r)
                g.addColorStop(0,a)
                g.addColorStop(1,b)
                disk(g,x,y,r)
            }
            function stroke(col,n,p) {
                c.lineWidth=n
                c.strokeStyle=col
                c.beginPath()
                c.moveTo(p[0],p[1])
                for(let i=2; i<p.length; i+=2) c.lineTo(p[i],p[i+1])
                c.stroke()
            }
            function wire(col,n,x,y,a,b,s,t) {
                c.strokeStyle=col
                c.lineWidth=n
                c.beginPath()
                c.moveTo(x,y)
                c.quadraticCurveTo(a,b,s,t)
                c.stroke()
            }
            const dusk="#101f42", dark="#091933", edge="#162d55"
            const cream="#fff4d4", gold="#ffbf52", light="#ffdb8b", amber="#ec803f"
            const blue="#2d5085", mid="#335f98", umbra="#203764"
            const teal="#206b72", leaf="#429581"
            const facade=["#b34c33","#186579","#a34163","#365ba8","#2a7466"][motif]
            const roof=["#fc7447","#65c3c8","#ef7691","#839ef6","#9cce81"][motif]
            let seed=79
            function random() { seed=(seed*16807)%2147483647; return seed/2147483647 }
            function bush(x,y,r,col) {
                for(let i=0;i<17;i++) {
                    const a=random()*Math.PI*2, b=random()*r*0.75
                    disk(col,x+Math.cos(a)*b,y+Math.sin(a)*b,random()*r*.36+r*.13)
                }
            }
            function plant(x,y,s,pot) {
                c.save()
                c.translate(x,y)
                c.scale(s,s)
                for(let i=0;i<9;i++) {
                    c.save()
                    c.rotate((i%2 ? 1 : -1)*random()*1.1)
                    const h=13+random()*21
                    shape([dark,teal,leaf,"#6faf72"][i%4],[0,0,-4,-h*.65,-2,-h,3,-h*.7,4,-h*.4])
                    c.restore()
                }
                shape(pot,[-10,-2,10,-2,7,13,-7,13])
                box(light,-11,-3,22,3)
                shape("rgba(8,20,56,0.44)",[-10,0,-3,0,-2,13,-7,13])
                c.restore()
            }

            // 하늘과 달
            const sky=c.createLinearGradient(0,180,770,362)
            sky.addColorStop(0,"#0b1937")
            sky.addColorStop(.5,"#102650")
            sky.addColorStop(.85,"#21549b")
            sky.addColorStop(1,"#568bcc")
            box(sky,0,0,960,540)
            for(let i=0;i<54;i++) {
                const x=random()*480+480, y=random()*285
                disk(i%4===0 ? "#a6cef6" : "#729bd6",x,y,.35+random()*.78)
            }
            glow(688,111,114,"rgba(255,198,122,0.19)","rgba(255,195,122,0)")
            disk("#ffe6a2",688,111,53)
            for (let p of [[527,116],[606,48],[797,74],[917,86]]) {
                const x=p[0], y=p[1]
                shape(cream,[x-3,y,x-1,y-1,x,y-5,x+1,y-1,x+3,y,x+1,y+1,x,y+5,x-1,y+1])
            }

            // 산 능선과 먼 동네
            shape("#416aa2",[457,381,518,335,562,288,610,259,644,221,666,245,706,228,728,242,762,199,815,235,883,210,960,225,960,540,455,540])
            shape("#274f86",[445,456,548,357,592,312,654,260,705,280,727,263,776,283,860,237,960,246,960,540,430,540])
            for(let i=0;i<18;i++) {
                let x=548+i*17,y=287+random()*56
                box(i%2===0?blue:mid,x,y,32,83)
                box("#88a5c7",x-2,y,36,1.2)
                if(i%3===0) box(blue,x+6,y-10,14,10)
                for(let j=0;j<3;j++) {
                    box(random()>.65 ? gold : umbra,x+4+j*7,y+6,4.5,7)
                    box(random()>.8 ? gold : umbra,x+4+j*7,y+20,4.5,8)
                }
            }
            box(edge,720,300,66,96)
            box(light,727,311,22,12)
            box(edge,738,311,2,12)
            box(amber,727,333,9,18)
            box(mid,690,319,32,61)
            box(umbra,698,310,20,10)
            box(light,698,329,6,8)
            box(light,707,329,6,8)

            // 전신주와 느슨하게 늘어진 선
            const cable="#0b2041"
            wire(cable,1.5,606,193,737,247,872,46)
            wire(cable,1.1,606,202,740,255,873,64)
            wire(cable,1.5,606,219,741,292,918,106)
            wire(cable,1.4,607,193,842,214,985,34)
            wire(cable,1.5,868,47,920,72,985,44)
            wire(cable,1.1,868,58,920,89,986,58)
            shape(cable,[864,25,870,25,876,224,866,224])
            box(cable,843,49,53,4)
            box(cable,849,68,40,4)
            for(let x of [848,856,879,888]) box(cable,x,42,3,9)
            box(dark,877,82,14,28)
            box(dark,846,80,14,30)
            wire(cable,2,858,71,865,100,877,91)

            // 왼쪽 언덕집과 등불
            box(edge,573,266,91,105)
            shape(blue,[664,267,706,281,706,369,664,385])
            shape("#122a51",[561,264,625,241,666,260,714,280,714,284,664,270,562,270])
            shape("#80a6cb",[623,241,657,247,716,280,711,280])
            stroke("#5c89bb",2,[562,266,666,266,710,281])
            box(umbra,674,286,18,21)
            box(gold,676,288,14,16)
            box(amber,676,301,14,3)
            box(edge,682,287,2,18)
            box(mid,662,310,37,53)
            shape(umbra,[655,307,693,310,709,318,668,316])
            box("#ffd485",678,325,14,30)
            box(amber,680,330,3,26)
            box(umbra,674,340,22,2)
            stroke(dark,2,[665,294,665,319,672,325,672,375])
            box(cable,604,182,5,177)
            box(cable,588,195,36,3)
            for(let x of [591,599,614,621]) box(cable,x,189,2,7)
            stroke(cable,3,[607,245,623,231,642,231])
            glow(638,241,47,"rgba(255,183,85,0.42)","rgba(255,178,85,0)")
            disk(light,638,239,5)
            shape(cable,[628,238,633,231,643,231,648,238])
            box(cable,597,214,8,18)
            bush(596,314,42,edge)
            bush(580,312,30,blue)
            bush(626,331,47,dusk)
            bush(646,317,18,teal)
            bush(601,300,21,"#18505c")

            // 골목 바닥과 돌아 올라가는 계단
            shape("#264376",[390,540,646,362,712,351,761,348,973,525,960,540])
            shape("#c07858",[519,540,669,389,687,369,706,353,758,349,799,418,922,540])
            shape("#f0a458",[573,540,701,368,750,351,809,452,898,540])
            shape("#ffc574",[725,540,726,375,749,357,789,446,849,540])
            let priorL=700, priorR=757, priorY=353
            for(let i=1;i<=13;i++) {
                const t=i/13, v=t*t*.78+t*.22
                let l=700-199*v, r=757+124*v, y=353+187*v
                let step=(y-priorY)*.46
                const a=priorY+step
                shape(i%2===0 ? "#ef9853":"#f5a350",[priorL-4,priorY,priorR+5,priorY,r+7,y,l-5,y])
                shape("#ffca78",[priorL+7+v*84,a,priorR-38*v,a,r-42*v,y,l+12+v*73,y])
                shape(i<5?"#945150":"#854944",[priorL-2,priorY,priorR+2,priorY,priorR+2,a,priorL-2,a])
                shape(i<5?edge:"#253f70",[priorL-3,priorY,priorL+12+v*78,priorY,priorL+7+v*84,a,priorL-4,a])
                shape(dusk,[priorR-v*41,priorY,priorR+18,priorY,priorR+16,a+3,priorR-v*47,a])
                stroke("#ffcf82",1.2,[priorL+12+v*78,priorY,priorR-v*43,priorY])
                shape("#375285",[priorL-3,a,priorL+7+v*84,a,l+1+v*78,y,l-5,y])
                shape("#30446e",[priorR-v*47,a,priorR+7,a,r+15,y,r-v*45,y])
                if(i>4) {
                    stroke("#e59e5a",1.3,[priorL+100*v+(i%2)*30,a,l+108*v+(i%2)*30,y])
                    stroke("#ffe1a0",1.3,[priorL+105*v,a+1,priorR-59*v,a+1])
                }
                priorL=l;priorR=r;priorY=y
            }

            // 1층 가게 벽면
            shape(umbra,[743,175,787,192,786,414,743,354])
            shape(facade,[784,191,960,103,960,540,784,410])
            shape("#0e2040",[737,168,784,184,960,92,960,113,784,204,737,183])
            shape(roof,[738,167,784,181,960,89,960,96,784,189,738,174])
            shape(dark,[741,185,786,205,787,212,741,192])
            shape("#182949",[747,210,767,218,767,267,747,261])
            shape(gold,[749,214,765,221,765,261,749,257])
            stroke(edge,2,[756,217,756,261])
            stroke(edge,2,[749,238,767,242])
            box(edge,746,283,32,87)
            box(dark,753,293,16,57)
            box(light,755,296,11,26)
            stroke(blue,3,[775,207,775,276,770,280,770,366])
            // 윗층 창과 난간
            for(let i=0;i<3;i++) {
                const x=804+i*53, y=214-i*25
                shape(dark,[x,y,x+39,y-17,x+39,y+28+i*5,x,y+42+i*5])
                shape(i===0?blue:light,[x+3,y+2,x+35,y-12,x+35,y+25+i*5,x+3,y+37+i*5])
                stroke(dark,2.5,[x+19,y-6,x+19,y+36+i*5])
                stroke(dark,2,[x,y+12,x+39,y-5])
            }
            stroke(dark,4,[790,253,960,190])
            for(let i=0;i<17;i++) {
                const x=793+i*10, y=254-i*3.75
                stroke(dark,1.8,[x,y,x,y+27+i*.5])
            }

            // 한 칸의 창
            shape("#132642",[783,273,960,220,960,540,783,413])
            shape(roof,[791,287,960,247,960,521,791,405])
            shape(dark,[797,300,960,267,960,507,797,396])
            shape(gold,[802,306,832,301,832,407,802,393])
            shape(amber,[803,345,830,350,830,406,803,391])
            shape(dark,[814,364,826,367,826,373,814,371])
            shape("#ffdc89",[841,300,960,281,960,467,841,410])
            glow(902,352,84,"rgba(255,252,183,0.58)","rgba(255,215,105,0)")
            c.save()
            c.beginPath()
            c.moveTo(841,300);c.lineTo(960,281);c.lineTo(960,467);c.lineTo(841,410)
            c.closePath()
            c.clip()
            if(motif===0) for(let i=0;i<4;i++) {
                const y=311+i*27
                shape("#98433a",[840,y+20,970,y+23+i*19,970,y+30+i*19,840,y+25])
                for(let j=0;j<17;j++) {
                    const x=843+j*7.6, b=y+20+j*(.18+i*1.12)
                    const h=10+random()*8+j*.62
                    const k=[amber,dark,teal,blue,facade,"#f4ac48"][Math.floor(random()*6)]
                    box(k,x,b-h,4+random()*3,h+1)
                    if(j%3===0) box(cream,x,b-h+3,4,1)
                }
            }
            if(motif===1) {
                // 제도실
                shape("#f6b247",[838,385,958,343,972,434,935,466,835,421])
                shape("#ffedbb",[890,356,916,336,939,348,939,388,890,388])
                stroke(amber,2,[889,356,916,336,938,348])
                stroke(amber,2,[900,368,901,355,915,348,915,371,927,371,927,358])
                box("#d16b37",848,352,20,44)
                box(dark,854,347,3,39)
                box(teal,863,337,3,38)
                stroke(edge,4,[937,398,954,350,926,324,905,337])
                shape(edge,[891,359,898,338,907,332,916,339,911,357])
                disk(gold,901,355,6)
                shape(mid,[840,378,960,409,960,422,840,388])
                shape(dark,[839,385,960,415,960,458,839,434])
                box(blue,905,413,29,17)
                box(amber,911,418,14,2)
            }
            if(motif===2) {
                // 극장
                box("#5a3154",840,300,124,180)
                shape("#ffd785",[867,324,952,320,952,398,867,377])
                disk(cream,926,347,11)
                shape("#d27857",[872,376,892,353,905,365,918,358,954,384,954,398])
                shape("rgba(255,227,181,0.50)",[839,334,935,311,955,378])
                for(let j=0;j<2;j++) for(let i=0;i<7;i++) {
                    const x=843+i*22-j*9, y=383+i*5+j*19
                    disk(j===1 ? dusk : "#aa4658",x,y,10)
                    box(j===1 ? dusk : "#aa4658",x-10,y,20,19)
                }
            }
            if(motif===3) {
                // 골목 지도
                box("#fff1c1",840,310,120,103)
                for(let i=0;i<7;i++)for(let j=0;j<4;j++) {
                    const x=845+i*17,y=317+j*20+i
                    shape((i+j)%2===0?"#e5aa6b":"#b76c48",[x,y+3,x+9,y,x+13,y+14,x+2,y+17])
                }
                stroke(blue,4,[881,320,903,342,897,359,919,384,944,413])
                stroke(facade,3,[907,318,922,355,935,369,950,360])
                disk(dark,920,352,8)
                disk(cream,920,352,4)
                shape(amber,[840,380,960,406,960,488,840,431])
                for(let i=0;i<10;i++) box(i%2 ? dark : facade,846+i*11,389+i*3,8,27)
            }
            if(motif===4) {
                // 작은 온실
                for(let i=0;i<8;i++) {
                    const x=849+15*i, y=313+i%3*7
                    stroke(blue,1.4,[x,275,x,y])
                    bush(x,y,9,teal)
                    bush(x+4,y+11,7,leaf)
                }
                plant(862,366,.83,amber)
                plant(904,372,.85,facade)
                plant(938,372,1.1,amber)
                shape("#a75e36",[841,375,960,388,960,399,841,382])
                plant(870,414,1.1,facade)
                plant(904,439,1.73,amber)
                plant(952,458,2.03,facade)
            }
            c.restore()
            stroke(dark,5,[886,294,886,434])
            stroke(dark,5,[950,281,950,460])
            stroke(dark,4,[838,326,960,315])
            shape(dusk,[838,414,960,471,960,518,838,438])
            shape("#0b1b37",[776,269,960,211,960,280,760,321])
            shape(roof,[774,268,960,204,960,262,757,311])
            shape(facade,[757,310,960,261,960,276,757,320])
            for(let i=0;i<8;i++) {
                const t=i/8, x=774+185*t, y=268-64*t
                const a=757+202*t,b=310-49*t
                shape("rgba(255,247,201,0.83)",[x,y,x+9,y-3,a+10,b-2,a,b])
                shape("rgba(255,222,145,0.55)",[a,b,a+10,b-2,a+10,b+9,a,b+10])
            }
            shape(dusk,[790,397,838,421,838,432,790,407])
            shape("#315081",[779,402,789,397,839,421,825,428])
            shape(dark,[779,402,825,428,825,435,778,412])
            plant(791,398,.7,amber)
            plant(860,438,1.1,amber)
            plant(922,476,1.6,facade)
            plant(956,512,2.15,amber)

            // 언덕 담, 골목 화분, 고양이
            shape(edge,[337,540,553,381,682,351,682,375,545,540])
            shape(blue,[405,515,549,384,674,355,674,372,546,540,372,540])
            shape("#6586a8",[345,519,543,376,684,347,678,356,551,386,375,540])
            stroke(umbra,3,[424,507,553,394,677,361])
            stroke(dusk,3,[548,395,548,516])
            bush(543,356,39,"#164957")
            bush(576,365,26,teal)
            bush(519,375,31,edge)
            bush(634,357,11,leaf)
            bush(608,361,14,"#287770")
            bush(478,404,32,"#123354")
            bush(498,396,38,"#185663")
            bush(425,451,38,"#1d5e64")
            bush(364,472,60,"#173a53")
            bush(303,512,74,"#0d2a43")
            bush(438,491,82,"#103448")
            bush(397,531,72,dark)
            for(let i=0;i<87;i++) {
                const x=354+random()*274, y=506-(x-354)*.58+random()*24
                const k=i%3===0 ? "#2f7b79" : i%3===1 ? "#245365" : "#214665"
                shape(k,[x,y,x-8,y-9,x-6,y-10,x+1,y-7,x+3,y])
                if(i%4===0) shape(leaf,[x,y,x+2,y-8,x+8,y-9,x+6,y-5])
            }
            plant(599,446,1.17,facade)
            plant(564,477,1.22,amber)
            plant(547,501,1.56,facade)
            plant(521,526,2.03,amber)
            disk(dark,700,445,11)
            shape(dark,[688,446,696,420,705,422,712,447,708,455,687,455])
            disk(dark,700,421,8.5)
            shape(dark,[692,421,692,410,699,416,706,411,708,423])
            wire(dark,4,704,452,724,458,726,443)
            wire(dark,4,726,444,727,436,721,438)
        }
    }

}
