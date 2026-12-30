import QtQuick
import QtQuick.Controls
import QtQuick.Window

ApplicationWindow {
    id: desk
    title: "한 칸의 도시  ·  무대 진행"
    visible: true
    width: 1120; height: 720
    minimumWidth: 1120; minimumHeight: 720
    color: "#edf1ee"

    readonly property string gothic: "Noto Sans CJK KR"
    readonly property string mono: "DejaVu Sans Mono"
    readonly property color ink: "#132f31"
    readonly property color slate: "#4e6464"
    readonly property color line: "#bfceca"
    readonly property color teal: "#006658"
    readonly property color accent: "#7fe7c2"
    readonly property color signal: "#ff936b"
    readonly property color alert: "#a64119"
    readonly property color monitor: "#112a2d"
    readonly property bool roomy: width >= 1250 && height >= 780

    // Each row owns its working copy, its last sent copy, and its two history stacks.
    function row(person, office, note, used) {
        const original = {person, office, namePx: 166, orgPx: 51}
        return {note, used, original, person, office, past: [], future: []}
    }
    property var entries: [
        row("이현", "모퉁이책방", "사회 · 시작 인사", true),
        row("서도윤", "낮은담 건축사사무소", "발표 · 핀 마이크", false),
        row("문가람", "돌계단 극장", "발표 · 영상 먼저", false),
        row("서도연", "골목문화연구소", "발표 · 원격 연결", false),
        row("한여름", "사이정원", "대화 · 의자 추가", false)
    ]
    // Replace the whole committed slide together, including its measured sizes.
    property var live: ({slot: 0, person: "이현", office: "모퉁이책방", namePx: 166, orgPx: 51})
    property int pick: 1
    property int parked: -1
    property bool covered: false
    // Hold the pre-blackout slide for one presentation, even if F5 follows F8
    // in the same event loop turn. The editor can already queue the new slide.
    property var returning: null
    // A minimized window can remain visible to Qt. Wait for a new presentation
    // after it comes back. This is a window signal, not a projector connection.
    readonly property bool outputOpen: audience.visible && audience.visibility !== Window.Hidden
                                       && audience.visibility !== Window.Minimized
    property bool outputFrame: false
    property bool outputReady: false
    // Also present the return on the desk before accepting a new F5 or F8.
    property bool reopening: false
    onFrameSwapped: {
        if (outputFrame && !outputReady && !returnGuard.running) {
            if (reopening) returnGuard.start()
            else outputReady = true
        }
    }
    Timer {
        id: returnGuard
        interval: Qt.styleHints.mouseDoubleClickInterval
        onTriggered: if (desk.outputFrame) {
            desk.reopening = false
            desk.outputReady = true
        }
    }
    property var sending: null
    readonly property var onStage: returning || (sending ? sending.card : live)
    onOutputOpenChanged: {
        if (!outputOpen) {
            ++maskVersion
            ++version
            returnGuard.stop()
            reopening = true
            outputFrame = false
            outputReady = false
            returning = null
            sending = null
        } else {
            // A minimized window can return with unchanged content.
            audience.update()
        }
    }
    function reopen() {
        if (outputOpen) return
        audience.showNormal()
        desk.requestActivate()
    }
    property int version: 0
    property int maskVersion: 0
    readonly property var draft: entries[pick]
    readonly property bool inProgress: who.inputMethodComposing || where.inputMethodComposing
    readonly property bool samePerson: pick === live.slot
    readonly property bool revised: changed(draft)
    readonly property bool noChange: samePerson && !revised
    readonly property bool allowed: outputReady && !sending && !covered && !inProgress && !noChange && who.valid && where.valid
    readonly property int next: {
        if (parked >= 0 && parked !== pick)
            return parked
        for (let i=1; i<entries.length; ++i)
            if (i !== pick && !entries[i].used)
                return i
        return -1
    }
    function changed(item) {
        return item.person !== item.original.person || item.office !== item.original.office
    }
    function number(i) { return "0" + (i + 1) }
    function display(i) { return entries[i].original.person }
    function pendingLabel(i) {
        const r = entries[i]
        if (changed(r)) return "수정 중인 장"
        return r.person.length > 7 ? "순서" : r.person
    }
    function setDraft(item) {
        const list = entries.slice()
        list[pick] = item
        entries = list
        ++version
    }
    function reflect() {
        who.text = draft.person
        where.text = draft.office
        who.cursorPosition = who.length
        where.cursorPosition = where.length
    }
    function snapshot(r) { return {person: r.person, office: r.office} }
    function edit(person, office) {
        if (draft.person === person && draft.office === office) return
        autoGuard.stop()
        const past = draft.past.concat([snapshot(draft)]).slice(-128)
        setDraft(Object.assign({}, draft, {person, office, past, future: []}))
    }
    function capture() {
        if (!inProgress) edit(who.text, where.text)
    }
    function restore() {
        if (inProgress) return
        capture()
        edit(draft.original.person, draft.original.office)
        reflect()
    }
    function history(forward) {
        if (inProgress) return
        capture()
        const a = forward ? "future" : "past"
        const b = forward ? "past" : "future"
        if (!draft[a].length) return
        const old = draft[a][draft[a].length-1]
        const r = Object.assign({}, draft, old)
        r[a] = draft[a].slice(0,-1)
        r[b] = draft[b].concat([snapshot(draft)])
        autoGuard.stop()
        setDraft(r)
        reflect()
    }

    // Automatic advance is convenient until a host or a correction cuts in.
    // Preserve a deliberately chosen speaker even when they break running order.
    function choose(i) {
        if (i < 0 || i >= entries.length || inProgress) return
        capture()
        autoGuard.stop()
        stageDesk.forceActiveFocus()
        ++version
        if (i === pick) return
        if (i === live.slot || i === 0) {
            if (pick !== live.slot && pick !== 0) parked = pick
        } else {
            parked = -1
        }
        pick = i
        reflect()
    }
    function revise() {
        if (inProgress) return
        choose(live.slot)
        amend()
    }
    function amend() {
        if (inProgress) return
        ++version
        who.forceActiveFocus()
        who.selectAll()
    }
    function send() {
        if (!outputReady || sending || inProgress || covered || autoGuard.running) return
        capture()
        if (!allowed) return
        const card = {slot: pick, person: draft.person, office: draft.office,
                      namePx: who.px, orgPx: where.px}
        stageDesk.forceActiveFocus()
        sending = {card, then: next, revision: version}
    }
    function presented() {
        if (!outputOpen) return
        if (!outputFrame) outputFrame = true
        if (returning) {
            Qt.callLater(desk.revealed, maskVersion)
            return
        }
        if (!sending) return
        // Do not advance or clear the draft merely because F5 was pressed.
        const {card, then, revision} = sending
        const advance = revision === version && !inProgress
        const list = entries.slice()
        const item = Object.assign({}, list[card.slot], {original: card, used: true})
        if (!changed(item)) {
            item.past = []
            item.future = []
        }
        list[card.slot] = item
        live = card
        entries = list
        sending = null
        ++version
        if (!advance) return
        parked = -1
        if (then >= 0) {
            pick = then
            autoGuard.restart()
        }
        reflect()
    }
    function mask() {
        if (!outputReady || maskGuard.running) return
        if (!covered) sending = null
        returning = covered ? live : null
        covered = !covered
        ++maskVersion
        maskGuard.restart()
    }
    function revealed(stamp) {
        if (stamp === maskVersion) returning = null
    }
    Timer { id: autoGuard; interval: Qt.styleHints.mouseDoubleClickInterval }
    Timer { id: maskGuard; interval: Qt.styleHints.mouseDoubleClickInterval }
    Component.onCompleted: reflect()
    onClosing: audience.close()
    onInProgressChanged: ++version
    Shortcut { sequence: "F2"; autoRepeat: false; onActivated: desk.revise() }
    Shortcut { sequence: "F3"; autoRepeat: false; onActivated: desk.amend() }
    Shortcut { sequence: "F5"; autoRepeat: false; onActivated: desk.send() }
    Shortcut { sequence: "F6"; autoRepeat: false; onActivated: desk.reopen() }
    Shortcut { sequence: "F8"; autoRepeat: false; onActivated: desk.mask() }
    Shortcut { sequence: "Ctrl+Z"; autoRepeat: false; onActivated: desk.history(false) }
    Shortcut { sequence: "Ctrl+Shift+Z"; autoRepeat: false; onActivated: desk.history(true) }
    Shortcut { sequence: "Ctrl+Y"; autoRepeat: false; onActivated: desk.history(true) }
    Window {
        id: audience
        title: "한 칸의 도시"
        visible: true
        transientParent: null
        color: "black"
        width: 960; height: 540
        minimumWidth: 960; maximumWidth: 960
        minimumHeight: 540; maximumHeight: 540
        onFrameSwapped: desk.presented()
        Poster {
            story: desk.onStage.slot
            person: desk.onStage.person
            office: desk.onStage.office
            namePx: desk.onStage.namePx
            orgPx: desk.onStage.orgPx
        }
        Rectangle { anchors.fill: parent; color: "black"; visible: desk.covered }
    }

    component Measure: TextMetrics {
        required property int px
        required property bool largeType
        font.family: desk.gothic
        font.pixelSize: px
        font.weight: largeType ? Font.Black : Font.Bold
        font.letterSpacing: largeType ? -px*0.033 : -1.15
        font.hintingPreference: Font.PreferFullHinting
        renderType: Text.NativeRendering
    }

    component Writing: TextInput {
        id: field
        required property string heading
        required property bool isName
        required property Item across
        readonly property int normal: isName ? 166 : 51
        readonly property int limit: isName ? 456 : 449
        readonly property int smallest: isName ? 60 : 31
        leftPadding: 16; rightPadding: 16
        verticalAlignment: TextInput.AlignVCenter
        selectByMouse: true
        activeFocusOnTab: true
        clip: true
        color: desk.ink
        selectionColor: desk.teal
        selectedTextColor: "white"
        font.family: desk.gothic
        font.pixelSize: desk.roomy ? 25 : 22
        font.weight: Font.DemiBold
        renderType: Text.NativeRendering
        Accessible.name: "준비 " + desk.number(desk.pick) + " " + heading
        Accessible.description: issue
        validator: RegularExpressionValidator {
            regularExpression: /[\s\S]*(?!\p{Default_Ignorable_Code_Point}|\x{2800}|\x{FFFC}|\x{13441}|\x{13442})[\p{L}\p{N}\p{S}\p{P}][\s\S]*/
        }
        Measure { id: base; text: field.text; px: field.normal; largeType: field.isName }
        readonly property int px: base.advanceWidth <= limit ? normal :
                Math.max(smallest, Math.floor(normal*(limit-6)/base.advanceWidth))
        Measure { id: atSize; text: field.text; px: field.px; largeType: field.isName }
        readonly property rect inkBox: atSize.tightBoundingRect
        readonly property bool fits: atSize.advanceWidth <= limit && inkBox.width <= limit + 6
                                     && inkBox.height <= (isName ? 211 : 80)
        readonly property bool hasLetter: acceptableInput && inkBox.height > 0 && inkBox.width > 0
        readonly property bool single: !/[\u0000-\u001f\u007f-\u009f\u2028\u2029]/.test(text)
        readonly property bool valid: fits && hasLetter && single
        readonly property string issue: inputMethodComposing ? heading + " 입력을 마쳐 주세요."
                       : !single ? heading + "에 줄바꿈이나 제어 문자가 있습니다."
                       : !hasLetter ? heading + "에 화면에 보일 글자가 필요합니다."
                       : !fits ? heading + "이 한 줄에 들어가도록 줄여 주세요." : ""
        // Qt can delete the selection before the first preedit. It can also send
        // a committed syllable and start a new preedit in one event.
        property bool composing: false
        property var removed: null
        readonly property string stored: isName ? desk.draft.person : desk.draft.office
        onPreeditTextChanged: {
            if (preeditText && !composing && selectionEnd > selectionStart
                    && stored.slice(0,selectionStart)+stored.slice(selectionEnd) === text)
                removed = {remaining: text, start: selectionStart, end: selectionEnd}
        }
        onTextEdited: {
            if (removed && text === removed.remaining) return
            removed = null
            if (isName) desk.edit(text, desk.draft.office)
            else desk.edit(desk.draft.person, text)
        }
        onInputMethodComposingChanged: {
            composing = inputMethodComposing
            if (!composing && removed) {
                const cut = removed
                removed = null
                if (text === cut.remaining) {
                    text = stored
                    select(cut.start, cut.end)
                }
            }
        }
        Keys.onPressed: event => {
            const ctrl = !!(event.modifiers & Qt.ControlModifier)
            if (ctrl && [Qt.Key_Z,Qt.Key_Y].includes(event.key)) {
                event.accepted = true
                if (!event.isAutoRepeat)
                    desk.history(event.key === Qt.Key_Y || !!(event.modifiers & Qt.ShiftModifier))
            } else if (!inputMethodComposing) {
                if ([Qt.Key_Return,Qt.Key_Enter].includes(event.key) ||
                        isName && event.key === Qt.Key_Tab || !isName && event.key === Qt.Key_Backtab) {
                    event.accepted = true
                    across.forceActiveFocus()
                    across.selectAll()
                } else if (event.key === Qt.Key_Escape) {
                    event.accepted = true
                    stageDesk.forceActiveFocus()
                }
            }
        }
        Rectangle {
            z: -1; anchors.fill: parent; radius: 6
            color: "#ffffff"
            border.width: field.activeFocus || !field.valid ? 2 : 1
            border.color: field.activeFocus ? desk.teal : field.valid ? "#acbcb7" : desk.alert
        }
    }

    component Emblem: Canvas {
        property color ink: "#113339"
        property color shade: "#146e70"
        property color red: "#f0512e"
        onPaint: {
            const c = getContext("2d")
            c.reset()
            c.scale(width/48,height/48)
            function fill(color, points) {
                c.beginPath()
                c.moveTo(points[0],points[1])
                for (let i=2;i<points.length;i+=2) c.lineTo(points[i],points[i+1])
                c.closePath()
                c.fillStyle = color
                c.fill()
            }
            fill(shade,[0,13,23,1,23,26,0,38])
            fill(ink,[25,1,48,13,48,38,25,26])
            fill(red,[0,40,24,28,48,40,29,49,23,46,32,41,24,37,10,44])
            fill("#faf6e9",[31,16,41,21,41,36,31,31])
        }
    }

    component PrintedLine: Text {
        id: line
        textFormat: Text.PlainText
        horizontalAlignment: Text.AlignLeft
        verticalAlignment: Text.AlignVCenter
        font.family: "Noto Sans CJK KR"
        font.hintingPreference: Font.PreferFullHinting
        renderType: Text.NativeRendering
        TextMetrics { id: stroke; text: line.text; font: line.font; renderType: line.renderType }
        readonly property real firstInk: baselineOffset + stroke.tightBoundingRect.y
        readonly property real lastInk: firstInk + stroke.tightBoundingRect.height
    }

    component Poster: Rectangle {
        id: poster
        required property int story
        required property string person
        required property string office
        property int namePx: 166
        property int orgPx: 51
        width: 960
        height: 540
        color: "#faf6e9"
        clip: true
        Interior { x: 460; story: poster.story }
        Emblem { x: 53; y: 54; width: 48; height: 48 }
        Text {
            x: 118; y: 43; height: 68
            text: "한 칸의 도시"
            font.family: "Noto Sans CJK KR"
            font.hintingPreference: Font.PreferFullHinting
            renderType: Text.NativeRendering
            font.pixelSize: 40
            font.weight: Font.Black
            font.letterSpacing: -2
            color: "#0f393b"
            verticalAlignment: Text.AlignVCenter
        }
        // Keep the two lines together when a longer name has to shrink.
        readonly property int inset: Math.round((166-namePx)*0.29)
        PrintedLine {
            id: nameLine
            x: 41; width: 476; height: 223
            y: Math.round(Math.max(126-firstInk, Math.min(337-lastInk, 134+poster.inset)))
            text: poster.person
            color: "#102d31"
            font.pixelSize: poster.namePx
            font.weight: Font.Black
            font.letterSpacing: -poster.namePx*0.033
        }
        PrintedLine {
            x: 50; width: 460; height: 90
            y: Math.round(Math.max(nameLine.y+nameLine.lastInk+27-firstInk, 348-poster.inset))
            text: poster.office
            color: "#103e3c"
            font.pixelSize: poster.orgPx
            font.weight: Font.Bold
            font.letterSpacing: -1.15
        }
    }

    // Five rooms share one prepainted sheet. A handoff moves the existing sheet
    // in the same frame as the text. Typing never repaints the drawing.
    component Interior: Item {
        id: gallery
        required property int story
        width: 500
        height: 540
        clip: true
        Canvas {
            x: -gallery.story*500
            width: 2500
            height: 540
            antialiasing: true
            renderTarget: Canvas.Image
            renderStrategy: Canvas.Immediate
            onPaint: {
                const c = getContext("2d")
                c.reset()
                c.lineJoin = "round"
                c.lineCap = "round"
                const indigo = "#153f46", auburn = "#c04528"
                const white = "#fff6d8", pale = "#ffe8b5", cedar = "#c7834d"
                const deep = "#082c34", brass = "#ffc451", green = "#126761"
                const paper = [white,"#ffa823","#ef6542","#88b685","#d84428","#f2b48b","#4cb4b3"]
                let seed = 41
                function roll() {
                    seed = (seed*16807)%2147483647
                    return seed/2147483647
                }
                function p(x,y,z) { return [251+(x-y)*0.983,256+(x+y)*0.476-z] }
                function face(fill,points,outline,weight) {
                    c.beginPath()
                    c.moveTo(points[0][0],points[0][1])
                    for (let i=1;i<points.length;i++) c.lineTo(points[i][0],points[i][1])
                    if (fill) {
                        c.closePath()
                        c.fillStyle = fill
                        c.fill()
                    }
                    if (outline) {
                        c.strokeStyle = outline
                        c.lineWidth = weight || 1
                        c.stroke()
                    }
                }
                function line(a,b,color,n) { face(null,[a,b],color,n) }
                function oval(at,rx,ry,col) {
                    c.beginPath()
                    c.ellipse(at[0]-rx,at[1]-ry,rx*2,ry*2)
                    c.fillStyle = col
                    c.fill()
                }
                function ramp(at,end,a,b) {
                    let g = c.createLinearGradient(at[0],at[1],end[0],end[1])
                    g.addColorStop(0,a)
                    g.addColorStop(1,b)
                    return g
                }
                function top(x,y,z,w,d,color) {
                    face(color,[p(x,y,z),p(x+w,y,z),p(x+w,y+d,z),p(x,y+d,z)])
                }
                function box(x,y,z,w,d,h,cap,front,side) {
                    const a = p(x,y+d,z+h), b = p(x+w,y+d,z+h), t = p(x+w,y,z+h)
                    face(front,[a,b,p(x+w,y+d,z),p(x,y+d,z)])
                    face(side,[b,t,p(x+w,y,z),p(x+w,y+d,z)])
                    face(cap,[p(x,y,z+h),t,b,a])
                }
                function wall(l,u,y,z,w,h,col) {
                    const a = (s,k) => l ? p(y,s,k) : p(s,y,k)
                    face(col,[a(u,z),a(u+w,z),a(u+w,z+h),a(u,z+h)])
                }
                function timber(l,u,y,z,w,d,h,a,b,f) {
                    if (l) box(y,u,z,d,w,h,a,f,b)
                    else box(u,y,z,w,d,h,a,b,f)
                }
                function pole(x,y,z,h,col,w) { line(p(x,y,z),p(x,y,z+h),col,w) }
                function cast(x,y,w,d) {
                    face("rgba(31,18,10,0.19)",[p(x,y,0),p(x+w,y,0),p(x+w+11,y+10,0),p(x+w+11,y+d+8,0),p(x+8,y+d+8,0),p(x,y+d,0)])
                }
                function block(x,y,z,w,d,h) {
                    box(x,y,z,w,d,h,pale,"#e29050","#a44f2b")
                }

                function plinth(color,tile) {
                    let shadow = c.createRadialGradient(264,375,8,264,375,238)
                    shadow.addColorStop(0,"rgba(87,55,21,0.31)")
                    shadow.addColorStop(1,"rgba(87,55,21,0)")
                    c.save()
                    c.translate(264,381)
                    c.scale(1,0.52)
                    c.translate(-264,-381)
                    oval([264,375],238,238,shadow)
                    c.restore()
                    for (let i=7;i>=0;i--)
                        top(5-i,4-i,-28,215+i*2,215+i*2,"rgba(85,49,14,0.024)")
                    box(0,0,-27,218,218,12,"#80553d","#ab6f47","#8e4b30")
                    box(-1,-1,-24,220,220,22,color,"#e9b879","#b46b41")
                    box(-1,-1,-3,220,220,3,color,"#ffe9bd","#ffce88")
                    const stride = tile ? 22 : 11
                    for (let i=0;i<220;i+=stride) {
                        const start = tile ? 0 : i%22 ? -34 : -13
                        const span = tile ? 22 : 68
                        for (let j=start;j<220;j+=span) {
                            const a = Math.max(j,0), b = Math.min(j+span,220)
                            const tone = roll()
                            top(i-1,a-1,0,stride,b-a,tone < 0.5 ? "rgba(130,60,29,0.08)" : "rgba(255,245,202,0.19)")
                            line(p(i-1,a-1,0),p(i-1,b-1,0),"rgba(132,83,46,0.31)",0.75)
                            line(p(i-1,a-1,0),p(i+stride-1,a-1,0),"rgba(132,83,46,0.31)",0.75)
                        }
                    }
                }
                function brick(left,high,base) {
                    timber(left,0,0,0,218,10,high,white,"#802f2d","#a03425")
                    for (let j=0;j<high;j+=9) {
                        for (let i=(j%18 ? -14 : 0);i<218;i+=28) {
                            const u=Math.max(0,i)
                            wall(left,u,10,j,Math.min(218,i+27)-u,Math.min(high-j,8.3),
                                 base[Math.floor(roll()*base.length)])
                        }
                    }
                    timber(left,-1,-1,high,220,12,4,"#ffe6c1","#b95733","#833728")
                }
                function pane(l,u,z,w,h,trim,bright) {
                    timber(l,u,10,z,w,4,h,"#96512f",indigo,deep)
                    wall(l,u+4,14,z+4,w-8,h-8,ramp([0,94],[0,262],"#79c7c8","#fff3b2"))
                    const b=(q,v) => l ? p(14,u+q,z+v) : p(u+q,14,z+v)
                    for (let i=0;i<4;i++) {
                        const x=i*(w-12)/4+6, rise=(0.21+roll()*0.32)*h
                        wall(l,u+x,14,4+z,(w-12)/4,rise,["#ffdd9d","#eca565","#a9c49f","#e67d54"][i])
                        for(let j=0;j<2;j++)
                            wall(l,u+x+3+j*(w-12)/10,14,z+rise-9,(w-12)/16,9,indigo)
                    }
                    face("rgba(255,255,255,0.48)",[b(4,h-38),b(35,h-4),b(55,h-4),b(4,h-58)])
                    face("rgba(255,255,255,0.4)",[b(w-44,4),b(w-4,47),b(w-4,57),b(w-54,4)])
                    for(let v of [0,h-6,Math.round(h*0.67)])
                        timber(l,u,14,z+v,w,4,5,bright,trim,deep)
                    for(let a of [0,w/3,2*w/3,w-5])
                        timber(l,u+a,14,z,5,5,h,bright,trim,indigo)
                    timber(l,u-4,9,z-4,w+8,16,5,bright,trim,indigo)
                    timber(l,u-4,9,z+h,w+8,12,4,bright,trim,indigo)
                }

                function stalk(at,dx,dy,len,width,fill,bright) {
                    const x=at[0]+dx,y=at[1]+dy
                    c.beginPath()
                    c.moveTo(at[0],at[1])
                    c.quadraticCurveTo(x-width,y-len*0.74,x,y)
                    c.quadraticCurveTo(x+width,y+len*0.46,at[0],at[1])
                    c.fillStyle=fill; c.fill()
                    if (bright) line(at,[x,y],bright,0.7)
                }
                function leaves(x,y,z,r) {
                    const at=p(x,y,z)
                    const foliage=["#144b38","#086658","#348644","#87ab3b","#517e28"]
                    for(let j=0;j<9;j++) {
                        const d=(j-4)*0.39
                        const reach=(0.58+roll()*0.48)*r
                        const tx=at[0]+Math.sin(d)*reach, ty=at[1]-(Math.cos(d)*1.25+0.18)*reach
                        const s=[at[0]+Math.sin(d)*r*0.28,at[1]-r*0.19]
                        line(at,[tx,ty],foliage[j%5],1.3)
                        stalk(s,tx-s[0],ty-s[1],r*0.7,r*0.45,foliage[j%5],j%2?null:"#b2c952")
                    }
                }
                function pot(x,y,z,r,col) {
                    const t=p(x,y,z+r*1.4), mid=p(x,y,z+r)
                    oval(p(x+2,y,z),r+2,0.46*r,"rgba(59,40,13,0.25)")
                    oval(p(x,y,z),0.72*r,0.38*r,col)
                    face(col,[[t[0]-r,t[1]],[t[0]+r,t[1]],[t[0]+0.72*r,t[1]+1.4*r],[t[0]-0.72*r,t[1]+1.4*r]])
                    face("rgba(92,39,23,0.32)",[t,[mid[0]+r,mid[1]],[t[0]+0.72*r,t[1]+1.4*r],[t[0]-0.22*r,t[1]+1.65*r]])
                    oval(t,r+1,r*0.41,pale)
                    oval(t,r-1,r*0.33,"#492a1d")
                    leaves(x,y,z+1.32*r,r*1.45)
                }
                function pendant(x,y,z,col,diameter) {
                    const d=diameter, a=p(x,y,z), b=p(x,y,z+d*0.82)
                    pole(x,y,z+d*0.38,220-z-d*0.38,indigo,1.8)
                    oval(b,4,4,indigo)
                    face(ramp([a[0]-d,a[1]],[a[0]+d,a[1]],brass,col),
                         [[b[0]-5,b[1]],[b[0]+5,b[1]],[a[0]+d,a[1]],[a[0]-d,a[1]]])
                    oval(a,d,0.41*d,col)
                    oval(a,d-3,0.31*d,"#ffe5a0")
                    oval(p(x,y,z-1),0.29*d,0.29*d,"#ffffed")
                }
                function mat(x,y,w,d,color,trim) {
                    top(x,y,0,w,d,color)
                    top(x+3,y+3,0,w-6,d-6,trim)
                    top(x+5,y+5,0,w-10,d-10,color)
                    for (let i=8;i<w;i+=9) {
                        top(x+i,y+1,0,2,5,trim)
                        top(x+i,y+d-7,0,2,5,trim)
                    }
                }
                function table(x,y,z,w,d,cap,a,b) {
                    cast(x,y,w,d)
                    for(let i of [4,w-9]) for(let j of [4,d-9])
                        box(x+i,y+j,0,5,5,z-6,cedar,a,b)
                    box(x,y,z-7,w,d,7,cap,a,b)
                }
                function stack(x,y,z,n) {
                    for(let i=0;i<n;i++) {
                        let a=x+(i%2)*2,b=y-(i%2), k=paper[(3*i+2)%7]
                        box(a,b,z+4*i,21,14,3.9,k,white,k)
                        line(p(a,b+14,z+4*i+3.8),p(a+20,b+14,z+4*i+3.8),k,1.3)
                    }
                }

                function books(u,z,l) {
                    let j = 0
                    for(let a=0;a<l-3;j++) {
                        const w=Math.min(l-a,3+Math.floor(roll()*5)), h=13+Math.floor(roll()*11)
                        const col=paper[Math.floor(roll()*7)], side=31+Math.floor(roll()*4)
                        box(side-11,u+a,z,11,w,h,white,"#642f1b",col)
                        if (j%3!==0)
                            wall(true,u+a,side,z+(j%2===0?3:h-4),w,1.7,roll()<0.6 ? indigo : white)
                        a+=w+0.7
                    }
                }
                function shelves() {
                    box(10,16,0,22,196,181,cedar,"#9f502d",deep)
                    for(let s=0;s<5;s++) {
                        const z=31+s*29
                        box(12,15,z,24,198,3,pale,"#97411c","#da9650")
                        for(let i=0;i<3;i++) {
                            const u=19+i*64
                            if (i===1&&s===3) {
                                timber(true,u+16,33,z+4,18,2,22,white,"#ffeec6","#826345")
                                oval(p(35,u+25,z+16),6,6,"#ec5025")
                                stack(18,u+39,z+3,3)
                            } else if (i===2&&s===2) {
                                stack(18,u+2,z+3,3)
                                stack(16,u+28,z+3,5)
                            } else books(u,z+3,s===0||i===1?59:50)
                        }
                    }
                    for(let u of [15,79,143,208]) {
                        box(u===208?11:32,u,0,u===208?26:5,4,181,pale,"#a25226","#f5bf73")
                        if (u>200) break
                        box(32,u+4,0,5,59,30,"#f3b97c","#513820",green)
                        for(let v of [0,29.5]) {
                            wall(true,u+7+v,37,3,23,24,indigo)
                            oval(p(38,u+(v?38:29),21),1.7,2,brass)
                        }
                    }
                    box(10,13,178,30,201,6,pale,cedar,"#9e542c")
                }
                function armchair(x,y) {
                    cast(x,y,50,49)
                    for (let a of [5,42]) for (let b of [5,41])
                        box(x+a,y+b,0,4,4,12,cedar,"#854029","#5e2823")
                    box(x,y,10,50,48,15,"#f6a54c","#de4118","#b93120")
                    box(x+2,y+2,25,46,43,5,"#ff9e3e","#ff551f","#f15120")
                    box(x,y,18,50,11,40,"#ffc979","#f36c2c","#ab331c")
                    for (let i of [0,42])
                        box(x+i,y,17,8,48,21,"#ffab50","#e05724","#c63624")
                    for (let i=0;i<3;i++) oval(p(x+12+i*13,y+11,48),1.5,1.7,"#b33a1c")
                }
                function cat(x,y,z) {
                    const a=p(x,y,z)
                    c.save()
                    c.translate(a[0],a[1])
                    oval([4,0],17,6,"rgba(18,19,23,0.23)")
                    oval([0,-5],13,8,deep)
                    oval([-7,-14],8,7,deep)
                    face(deep,[[-15,-14],[-15,-26],[-7,-19],[0,-22],[0,-13]])
                    oval([-11,-15],1.1,1.2,brass); oval([-6,-13],1.1,1.2,brass)
                    c.beginPath()
                    c.moveTo(9,-5)
                    c.bezierCurveTo(23,-2,18,-21,15,-15)
                    c.strokeStyle=deep; c.lineWidth=4; c.stroke()
                    c.restore()
                }

                function shop() {
                    plinth("#ebb473",false)
                    timber(true,0,0,0,218,10,206,"#94bcae","#175159","#093036")
                    brick(false,206,["#d45735","#db6330","#c44d2c","#dd7144"])
                    top(11,11,0,27,207,"rgba(85,38,9,0.24)")
                    pane(false,59,65,130,104,indigo,pale)
                    face("rgba(255,253,192,0.52)",[p(77,12,0),p(195,12,0),p(165,172,0),p(47,172,0)])
                    shelves()
                    pot(23,59,184,11,white)
                    mat(76,56,117,135,"#248783","#ffeeb3")
                    table(62,22,44,127,29,pale,"#cb7642","#7d3920")
                    pot(74,37,44,12,"#cd5029")
                    stack(101,24,44,3)
                    stack(135,30,44,2)
                    pot(191,66,0,20,white)
                    armchair(96,66)
                    pendant(111,66,149,"#ea481d",23)
                    table(90,131,34,79,45,"#ffe5a1","#d78336","#985627")
                    stack(99,148,34,3)
                    face(white,[p(126,139,34),p(141,139,37),p(141,163,37),p(126,163,34)])
                    face(pale,[p(141,139,37),p(158,139,34),p(158,163,34),p(141,163,37)])
                    for(let i=0;i<4;i++)
                        line(p(129,143+3*i,35),p(138,143+3*i,37),cedar,0.9)
                    pot(59,192,0,13,"#de5527")
                    cat(192,181,0)
                }

                function canopy(x,y,z,r) {
                    const color=["#4a873f","#97bc4b","#779735","#246957","#aed160"]
                    const a=p(x,y,z)
                    for (let i=0;i<13;i++) {
                        const u=(roll()-0.5)*1.4*r, v=(roll()-0.5)*1.15*r, d=(0.35+roll()*0.38)*r
                        oval([a[0]+u,a[1]+v],d,d*0.91,color[i%5])
                    }
                }
                function tree(x,y,z,h,r) {
                    const a=p(x,y,z),b=p(x,y,z+h)
                    oval(a,r*0.92,r*0.4,"rgba(42,43,17,0.23)")
                    line(a,b,"#8c452c",5)
                    for (let i of [-1,1]) {
                        line(p(x,y,z+h*0.56),[b[0]+i*r*0.66,b[1]-3],"#93462c",3)
                        canopy(x+i*r*0.57,y,z+h+i*r*0.27,r*0.72)
                    }
                    canopy(x,y,z+h+0.47*r,r*0.86)
                }
                function sideboard(x,y,w,n,col) {
                    cast(x,y,w,33)
                    box(x+3,y+3,0,w-6,27,5,deep,"#814323",deep)
                    box(x,y,5,w,33,53,pale,col,"#784625")
                    const h=44/n
                    for(let i=0;i<3;i++) for(let j=0;j<n;j++) {
                        const a=x+3+i*(w-5)/3, z=8+j*h, k=(w-8)/3
                        wall(false,a,y+33,z,k,h-1.8,deep)
                        timber(false,a+0.5,y+33,z+1,k-1,1.8,h-3,pale,col,cedar)
                        timber(false,a+k/2-5,y+35,z+h*0.56,10,2,1.7,brass,brass,"#995833")
                    }
                    block(x-1,y-1,53,w+2,35,5)
                }
                function blueprint(l,u,y,z,w,h) {
                    wall(l,u,y,z,w,h,"#2d758e")
                    wall(l,u+3,y,z+3,w-6,h-6,"#3d93aa")
                    for(let i=0;i<3;i++)
                        wall(l,u+w*(0.14+i*0.23),y,z+8,1,h-16,white)
                    for(let j of [0.18,0.37,0.78])
                        wall(l,u+7,y,z+h*j,w-14,1,white)
                    wall(l,u+w*0.37,y,z+h*0.37,w*0.23,h*0.4,"#badfdb")
                    wall(l,u+w*0.12,y,z+h*0.58,w*0.24,2,white)
                    wall(l,u+w*0.71,y,z+h*0.3,w*0.12,3,pale)
                }
                function stool(x,y,h,col) {
                    oval(p(x+4,y,0),18,8,"rgba(50,20,0,0.17)")
                    for(let i of [-1,1]) for(let j of [-1,1])
                        line(p(x+i*9,y+j*8,0),p(x+i*6,y+j*5,h),indigo,2.6)
                    oval(p(x,y,h-2),16,8,"#813d23")
                    oval(p(x,y,h),16,8,col)
                }
                function model(x,y,z) {
                    box(x,y,z,58,41,2,white,"#b07c56","#d39f78")
                    for(let i=0;i<3;i++) {
                        const a=x+i*13+9
                        box(a,y+8,z+2,13,24,13,white,"#ede1b8","#9a9584")
                        box(a+1,y+8,z+15,13,15,10,"#fffdf2","#f9ebc9","#ae977d")
                        wall(false,a+6,y+32,z+2,3,9,indigo)
                        wall(false,a+4,y+23,z+19,7,3,green)
                    }
                    for(let i=0;i<3;i++)
                        oval(p(x+5+i*17,y+36,z+7),4,5,"#7aab68")
                }

                function studio() {
                    plinth("#dfddd1",true)
                    timber(false,0,0,0,218,9,78,white,"#abb7b4","#677573")
                    for(let i=0;i<9;i++) {
                        timber(false,i*24,7,0,23,2,79,pale,"#fffcde","#caaa85")
                        wall(false,i*24+3,9,65,17,9,"#517075")
                        wall(false,i*24+10,9,64,2,12,white)
                    }
                    timber(false,-1,-1,78,220,12,4,white,"#cebc91","#867859")
                    timber(true,0,0,0,218,11,187,white,"#61aeaa","#158081")
                    for(let k=0;k<5;k++) for(let j=0;j<8;j++) {
                        const u=k*42+3,v=j*22+5
                        wall(true,u,11,v,41,21,j===2 ? "#51948e" : "#87c9c1")
                        wall(true,u,11,v,41,2,"#afe1d0")
                    }
                    timber(true,0,0,187,218,11,4,white,green,indigo)
                    for(let u of [4,113,206])
                        timber(true,u,7,0,9,8,190,white,"#e6e3c9","#778789")
                    timber(true,23,11,76,151,5,89,white,white,cedar)
                    blueprint(true,27,16,80,101,81)
                    for(let i=0;i<3;i++) {
                        wall(true,132,16,136-i*19,34,11,["#ee663b",green,"#f9bc47"][i])
                        wall(true,132,16,84+i*3,23,1,green)
                    }
                    box(149,14,0,53,39,32,white,"#e9893f","#b14b2b")
                    top(151,16,32,49,35,"#674e29")
                    tree(169,31,32,107,38)
                    leaves(189,32,31,13)
                    sideboard(45,14,96,3,"#cc7046")
                    pot(121,31,58,11,white)
                    for (let i=0;i<5;i++) {
                        const a=58+i*9, h=26+i*3
                        box(a,24,58,9,16,h,white,i%2?indigo:green,deep)
                        wall(false,a+1,40,58+h-12,6,9,pale)
                    }
                    box(11,26,0,22,169,53,white,"#da9761","#539898")
                    for(let j=0;j<8;j++) {
                        const u=27+j*21
                        wall(true,u,33,3,20,47,"#c5d0b3")
                        wall(true,u+8,33,42,5,2,indigo)
                    }
                    box(10,24,50,28,174,6,pale,cedar,"#397476")
                    for(let i=0;i<4;i++)
                        stack(14,54+27*i,56,1+i%2)
                    pot(26,180,56,10,indigo)
                    table(53,87,53,118,65,white,cedar,"#883e2b")
                    model(59,96,53)
                    top(118,98,53,39,39,"#267a9c")
                    top(123,102,53,29,26,"#d0f2e7")
                    top(124,104,53,25,23,"#4499be")
                    top(136,101,53,1.2,31,white)
                    top(124,115,53,18,1.5,white)
                    top(109,140,54,53,3,"#ed7e27")
                    box(154,99,53,9,9,14,brass,"#f86037","#bd4a29")
                    for(let i=-1;i<=1;i++)
                        line(p(158,103,65),p(158+5*i,103,78-4*Math.abs(i)),[indigo,cedar,auburn][i+1],2.3)
                    stool(112,174,35,"#ff5a18")
                    stool(188,126,35,"#fc702a")
                    for (let u of [63,133]) pole(u,90,171,52,indigo,1.25)
                    box(43,85,166,110,9,5,white,deep,indigo)
                    wall(false,45,94,166,106,2,"#fffcc7")
                }

                function archive() {
                    plinth("#cc8a51",false)
                    timber(false,0,0,0,218,10,206,pale,"#1c605b","#083e3e")
                    timber(true,0,0,0,218,11,206,white,"#673725","#a44325")
                    for (let j=1;j<18;j++)
                        timber(false,j*12,10,0,3,3,206,green,"#347b6b","#134644")
                    pane(false,84,65,103,118,"#914023","#f9bb65")
                    timber(false,0,-1,206,220,13,5,white,cedar,"#693d2d")
                    timber(true,0,-1,206,220,13,5,white,"#c4431e","#9b331c")
                    timber(true,10,11,67,196,6,127,cedar,"#efa041","#a45a37")
                    wall(true,15,17,72,186,118,"#fff0c9")
                    for (let i=0;i<6;i++) for(let j=0;j<4;j++) {
                        const u=22+i*29,k=77+j*27
                        wall(true,u,17,k,25,22,["#a0b493","#78aba4","#e5ab69","#db9858"][(i+2*j)%4])
                        wall(true,u+3,17,k+3,10+j,9,"#fbf1cd")
                        wall(true,u+10,17,k+8,4,9,"#fbf1cd")
                    }
                    const route=[[25,117],[54,117],[54,155],[112,155],[112,102],[166,102],[166,133],[195,133]]
                    face(null,route.map(q => p(17,q[0],q[1])),white,6)
                    face(null,route.map(q => p(17,q[0],q[1])),"#d54324",3)
                    for(let j=0;j<8;j+=2) {
                        oval(p(17,route[j][0],route[j][1]),4,4,"#c63519")
                        oval(p(17,route[j][0],route[j][1]),2,2,white)
                    }
                    for(let j=0;j<3;j++) {
                        const y=76+j*37
                        wall(false,35,13,y,32,31,white)
                        wall(false,38,13,y+6,26,22,"#81bdba")
                        wall(false,41,13,y+6,16,13,["#f67b35",indigo,"#d4bd76"][j])
                        wall(false,47,13,y+6,5,9,white)
                    }
                    mat(62,71,133,119,"#a33022","#ff9c69")
                    sideboard(43,17,146,4,"#bb672d")
                    pot(171,31,58,12,brass)
                    box(71,21,58,37,25,10,indigo,deep,green)
                    oval(p(87,33,68),14,7,deep)
                    oval(p(87,33,68),5,2.8,"#ff881d")
                    line(p(96,22,69),p(99,43,69),white,1.1)
                    for(let i=0;i<6;i++)
                        box(116+6*i,23,58,6,19,20+roll()*5,white,paper[i],indigo)
                    sideboard(30,72,78,2,"#be6530")
                    for(let j=0;j<4;j++) {
                        const a=43+j*14
                        box(a,76,58,13,22,28,white,[green,brass,auburn,indigo][j],deep)
                        wall(false,a+2,98,71,9,11,white)
                    }
                    table(79,123,48,100,55,"#e7b575","#ad502b","#944228")
                    top(98,139,48,51,26,white)
                    for(let j=0;j<3;j++) top(103+14*j,142,48,10,16,["#659087","#eaba46",auburn][j])
                    stack(150,142,48,2)
                    stool(138,198,32,"#ffb430")
                    pot(35,167,0,17,"#f2ae47")
                    pendant(147,134,154,"#e93d17",21)
                }

                function playhouse() {
                    plinth("#557476",true)
                    timber(false,0,0,0,218,11,111,pale,"#265559",deep)
                    for(let i=0;i<7;i++) {
                        timber(false,68+21*i,10,0,12,5,109,brass,green,deep)
                    }
                    timber(false,0,-1,110,220,15,6,pale,brass,"#a86124")
                    for(let i=0;i<5;i++) {
                        const v=100+24*i
                        wall(false,v-2,12,60,11,11,indigo)
                        oval(p(v+3,15,66),4,4,pale)
                    }
                    timber(true,0,0,0,218,14,206,brass,deep,"#4c1924")
                    wall(true,11,14,49,196,146,ramp([0,121],[0,310],"#0a2838","#435365"))
                    box(13,10,0,46,207,39,"#9f4c28","#592028","#703239")
                    box(12,8,39,53,210,7,pale,"#83442b","#bf6a3d")
                    for (let i=0;i<5;i++) {
                        const z=36-i*9
                        box(63+9*i,85,0,11,59,z,"#bad1c6","#567570","#647373")
                    }
                    const a=p(30,110,180),b=p(43,113,46)
                    face(ramp(a,b,"rgba(255,255,202,0.02)","rgba(255,230,144,0.66)"),
                         [[a[0]-6,a[1]],[a[0]+6,a[1]],[b[0]+43,b[1]],[b[0]-43,b[1]]])
                    oval(b,43,17,"#ffe38e")
                    oval(p(44,116,46),12,4,deep)
                    pole(44,116,46,58,deep,3)
                    line(p(44,110,107),p(44,125,107),deep,4)
                    oval(p(44,124,107),4,5,indigo)
                    for(let m of [1,-1]) {
                        const t=m===1 ? 6 : 211
                        for(let i=0;i<6;i++) {
                            const u=t+6*m*i
                            const h=(s,v) => p(24,u+m*s,v)
                            face(ramp([h(2,140)[0],0],[h(8,140)[0],0],"#a01424","#fe5732"),[
                                h(0,200),h(13,200),h(-0.3*i+6,100),h(9,45),h(-2,46),h(-0.6*i-3,98)])
                        }
                        const z=p(25,t+14*m,94)
                        line(p(25,t,93),p(25,t+33*m,94),brass,4)
                        oval(z,4,6,"#ffed9a")
                    }
                    for(let i=0;i<4;i++) {
                        const u=6+52*i
                        c.beginPath()
                        c.moveTo(...p(32,u,204))
                        c.lineTo(...p(32,u+52,204))
                        c.lineTo(...p(32,u+52,180))
                        c.quadraticCurveTo(...p(32,u+26,154),...p(32,u,180))
                        c.closePath()
                        c.fillStyle="#e83820"; c.fill()
                        c.strokeStyle=brass; c.lineWidth=2.2; c.stroke()
                    }
                    timber(true,-1,-1,202,220,38,9,pale,"#992328","#64262a")
                    for (let j=0;j<14;j++) oval(p(37,7+j*15.5,206),2.5,2.5,"#ffe59c")
                    for (let d=0;d<3;d++) {
                        const x=101+39*d,z=d*10
                        box(x,16,0,39,201,z+1,"#41616a","#1c4751",indigo)
                        top(x,100,z+1,39,31,"#99382b")
                        for (let y of [22,60,138,176]) {
                            box(x+6,y,z+1,27,30,11,indigo,deep,deep)
                            box(x+4,y,z+12,25,30,7,"#fa5733","#ae2a22","#941e26")
                            box(x+25,y,z+7,7,30,29,"#ffa05a","#8a1f22","#c02a24")
                            box(x+31,y+3,z+11,2,24,18,"#e24b33",deep,"#9d2524")
                            box(x+7,y+28,z+17,24,4,5,brass,"#944025",cedar)
                        }
                    }
                }

                function garden() {
                    plinth("#cec8a1",true)
                    timber(false,0,0,0,218,10,155,pale,"#f2b779",cedar)
                    for(let i=0;i<14;i++) {
                        const u=4+15*i
                        timber(false,u,10,0,6,6,155,"#ffcf95","#bf683a","#8e4e28")
                        if (i%2) {
                            for (let j=0;j<5;j++) wall(false,u-5,10,30+22*j,5,12,"#c3854b")
                        }
                    }
                    timber(false,0,0,155,218,20,7,"#ffe7a5","#bf683a","#663520")
                    brick(true,99,["#f3814d","#e66638","#d04a2b","#e86434"])
                    box(14,17,0,42,175,26,pale,"#cc6e45","#9b4724")
                    top(17,21,26,32,168,"#53473a")
                    for (let i=0;i<12;i++)
                        leaves(31,30+i*13.5,26,15+roll()*15)
                    tree(34,61,26,115,55)
                    tree(32,143,26,83,34)
                    box(80,20,0,119,48,18,pale,"#eb9967","#c85531")
                    top(82,22,18,113,42,"#78623e")
                    for(let i=0;i<8;i++)
                        leaves(94+13*i,45,18,18+roll()*19)
                    for(let i=0;i<6;i++)
                        top(80+i*22,56,0,10,78,"rgba(71,49,28,0.105)")
                    for(let i=0;i<4;i++)
                        top(75,116+19*i,0,64,15,"#eae1bc")
                    for(let x of [94,167]) {
                        box(x,73,0,8,32,23,cedar,"#9d431f","#59321b")
                        box(x,73,0,6,6,53,cedar,"#bd6a41","#613c27")
                    }
                    for(let j=0;j<4;j++)
                        box(85,72+9*j,23,102,8,4,pale,"#c16f37","#8e4626")
                    for(let j=0;j<2;j++)
                        box(85,78,34+11*j,102,4,9,pale,"#d88947","#ad4d24")
                    for(let x of [72,198])
                        box(x,42,0,6,6,152,cedar,"#4c5d3b",indigo)
                    box(67,38,152,144,13,7,pale,"#af5725","#5a3726")
                    for(let j=0;j<7;j++) {
                        const x=70+22*j
                        box(x,3,159,7,73,7,white,cedar,"#913b23")
                        if (j>0 && j<6) {
                            const base=p(x,58,158)
                            for (let n=0;n<3;n++) {
                                const h=(j+n)%2 ? 15 : 30
                                line(base,p(x+n*4,58,158-h),green,1.4)
                                for(let t=0;t<h;t+=7)
                                    oval(p(x+n*4,59,158-t),3.8,5,["#458450","#7d9e26","#3b681d"][n])
                            }
                        }
                    }
                    leaves(153,45,20,31)
                    pot(77,101,0,15,"#dc5b31")
                    for(let i=0;i<4;i++) {
                        pot(36+15*i,181+5*i,0,11+roll()*4,i%2?auburn:pale)
                        const a=p(36+15*i,181+5*i,32)
                        for(let v=0;v<4;v++)
                            oval([a[0]+roll()*16-8,a[1]+roll()*16-8],3,3,v%2?brass:white)
                    }
                    box(153,131,0,59,69,14,pale,"#edb672","#b97649")
                    top(158,136,14,49,59,"#147870")
                    top(160,138,14,45,55,"#41ada7")
                    for(let i=0;i<8;i++) {
                        const x=168+roll()*28, y=142+roll()*45
                        line(p(x,y,14),p(x+6,y,14),"#ace2bd",1.1)
                    }
                    for (let i=0;i<4;i++) {
                        const a=p(168+i*9,175-i*6,14)
                        oval(a,9,4,green)
                        if(i%2===0) oval([a[0]-2,a[1]-2],4,3,"#ffebc4")
                    }
                    leaves(202,135,14,17)
                    cat(147,91,27)
                }

                for (let n=0;n<5;n++) {
                    c.save()
                    c.translate(n*500,0)
                    c.beginPath()
                    c.rect(0,0,500,540)
                    c.clip()
                    c.translate(24,11)
                    c.scale(0.956,0.956)
                    seed = 110+323*n
                    const build = [shop,studio,playhouse,archive,garden][n]
                    build()
                    c.restore()
                }
            }
        }
    }

    component LabelText: Text {
        color: desk.ink
        textFormat: Text.PlainText
        font.family: desk.gothic
        font.pixelSize: 16
        font.weight: Font.Medium
        font.letterSpacing: -0.25
        renderType: Text.NativeRendering
        verticalAlignment: Text.AlignVCenter
        maximumLineCount: 1
        elide: Text.ElideRight
    }
    component Stroke: Canvas {
        required property string shape
        required property color tint
        width: 22; height: 22
        antialiasing: true
        onTintChanged: requestPaint()
        onShapeChanged: requestPaint()
        onPaint: {
            const c=getContext("2d")
            c.reset()
            c.scale(width/24,height/24)
            c.strokeStyle=tint; c.fillStyle=tint
            c.lineWidth=2; c.lineCap="round"; c.lineJoin="round"
            function draw(points, fill) {
                c.beginPath()
                c.moveTo(points[0],points[1])
                for(let i=2;i<points.length;i+=2) c.lineTo(points[i],points[i+1])
                if(fill) { c.closePath(); c.fill() } else c.stroke()
            }
            switch (shape) {
            case "forward": draw([6,3,21,12,6,21],true); break
            case "screen":
            case "open":
                draw([2,4,22,4,22,17,2,17,2,4,4,4])
                draw([9,21,15,21]); draw([12,17,12,21])
                if (shape==="screen") c.fillRect(5,7,14,7)
                else { draw([8,11,12,7,16,11]); draw([12,7,12,14]) }
                break
            case "pen":
                draw([3,21,4,15,16,3,21,8,9,20,3,21])
                draw([13,6,18,11]); draw([14,21,21,21]); break
            case "undo":
            case "redo":
                if (shape==="redo") { c.translate(24,0); c.scale(-1,1) }
                draw([8,4,3,9,8,14])
                c.beginPath()
                c.moveTo(3,9); c.lineTo(15,9)
                c.bezierCurveTo(23,9,23,20,15,20)
                c.lineTo(10,20); c.stroke()
                break
            case "take":
                c.lineWidth=2.4; draw([11,5,4,12,11,19]); draw([4,12,22,12]); break
            }
        }
    }
    component Cap: Rectangle {
        id: cap
        property alias label: chars.text
        required property color ink
        color: "transparent"
        radius: 4
        border.color: Qt.rgba(ink.r,ink.g,ink.b,0.52)
        width: chars.implicitWidth + 13; height: 24
        LabelText {
            id: chars
            anchors.centerIn: parent
            font.family: desk.mono; font.pixelSize: 14; font.weight: Font.DemiBold
            color: cap.ink
        }
    }
    component Command: Button {
        id: cmd
        property string hotkey: ""
        property string symbol: ""
        property color ink: desk.slate
        property color fill: "transparent"
        property color rule: "transparent"
        property int typeSize: 16
        property int pressVersion: -1
        property int inset: 11
        // Only a change to this command's subject cancels a pending click.
        property int revision: desk.version
        signal perform()
        focusPolicy: Qt.TabFocus
        hoverEnabled: true
        Accessible.name: text + (hotkey ? "  " + hotkey : "")
        onPressed: pressVersion = revision
        onClicked: if (pressVersion === revision) perform()
        implicitWidth: content.implicitWidth + 2*inset
        implicitHeight: 38
        background: Rectangle {
            color: cmd.fill
            radius: 6
            border.color: cmd.visualFocus ? cmd.ink : cmd.rule
            border.width: cmd.visualFocus ? 2 : 1
            Rectangle {
                radius: 6; anchors.fill: parent
                color: cmd.ink
                opacity: !cmd.enabled ? 0 : cmd.down ? 0.18 : cmd.hovered ? 0.1 : 0
            }
        }
        contentItem: Item {
            implicitWidth: content.implicitWidth
            Row {
                id: content
                spacing: 9
                anchors.centerIn: parent
                opacity: cmd.enabled ? 1 : 0.48
                Stroke {
                    width: 19; height: 19
                    anchors.verticalCenter: parent.verticalCenter
                    visible: !!cmd.symbol
                    tint: cmd.ink
                    shape: cmd.symbol
                }
                LabelText {
                    text: cmd.text
                    anchors.verticalCenter: parent.verticalCenter
                    color: cmd.ink
                    font.pixelSize: cmd.typeSize
                    font.weight: Font.Bold
                }
                Cap {
                    anchors.verticalCenter: parent.verticalCenter
                    visible: !!cmd.hotkey
                    ink: cmd.ink; label: cmd.hotkey
                }
            }
        }
    }

    component Monitor: Item {
        id: pane
        required property bool stage
        readonly property bool lost: stage && !desk.outputFrame
        readonly property bool dark: stage && desk.covered
        readonly property int number: stage ? desk.onStage.slot : desk.pick
        readonly property color accentColor: stage ? desk.signal : desk.accent
        readonly property int head: desk.roomy ? 62 : 55
        readonly property int foot: desk.roomy ? 58 : 50
        readonly property int canvasH: Math.round(width*9/16)
        readonly property string name: stage ? desk.onStage.person : desk.draft.person
        readonly property string org: stage ? desk.onStage.office : desk.draft.office
        height: head + canvasH + foot

        Row {
            height: pane.head; spacing: 9
            Rectangle {
                visible: pane.stage
                anchors.verticalCenter: parent.verticalCenter
                width: 13; height: 13; radius: pane.dark ? 2 : 7; color: pane.accentColor
            }
            Stroke {
                visible: !pane.stage; anchors.verticalCenter: parent.verticalCenter
                width: 19; height: 19; shape: "forward"; tint: pane.accentColor
            }
            LabelText {
                height: parent.height
                text: pane.lost ? (desk.outputOpen ? "관객 창 확인 중" : audience.visible ? "관객 창 최소화" : "관객 창 닫힘")
                      : pane.stage && !desk.outputReady ? (desk.covered ? "가린 채 복귀" : "관객 창 복귀")
                      : pane.stage && desk.sending ? "보내는 중" : pane.dark ? "무대 가림 중" : pane.stage ? "지금 무대" : "다음 준비"
                color: pane.accentColor; font.pixelSize: desk.roomy ? 22 : 20; font.weight: Font.Bold
            }
            LabelText {
                text: desk.number(pane.number)
                height: parent.height
                color: pane.accentColor; font.family: desk.mono
                font.pixelSize: 17; font.weight: Font.Bold
            }
        }
        LabelText {
            x: pane.width-width; height: pane.head
            visible: !pane.stage && (desk.revised || desk.inProgress)
            text: desk.inProgress ? "입력 중" : "수정 중"
            color: "#ffcd8d"; font.weight: Font.Bold
        }
        Command {
            visible: pane.stage && !pane.lost
            enabled: desk.outputReady
            x: parent.width-width
            y: Math.round((pane.head-height)/2)
            fill: pane.dark ? "#ffbe7d" : "#223d40"
            rule: pane.dark ? fill : "#618284"
            ink: pane.dark ? desk.ink : "#ebf6f2"
            text: pane.dark ? "가림 해제" : "화면 가리기"
            symbol: pane.dark ? "open" : "screen"
            hotkey: "F8"
            revision: desk.maskVersion
            onPerform: desk.mask()
        }
        Rectangle {
            y: pane.head
            width: pane.width; height: pane.canvasH
            clip: true
            color: "black"
            Poster {
                visible: !pane.dark && !pane.lost
                transformOrigin: Item.TopLeft
                scale: pane.width/960
                story: pane.number
                person: pane.stage || who.valid ? pane.name : ""
                office: pane.stage || where.valid ? pane.org : ""
                namePx: pane.stage ? desk.onStage.namePx : who.px
                orgPx: pane.stage ? desk.onStage.orgPx : where.px
            }
            Rectangle {
                anchors.fill: parent
                visible: pane.lost
                color: "#1c3437"
                Column {
                    anchors.centerIn: parent
                    spacing: 13
                    Item {
                        width: pane.width - 42; height: 126
                        Rectangle {
                            width: 202; height: 115; color: "black"; y: 5
                            clip: true
                            Poster {
                                visible: !pane.dark
                                transformOrigin: Item.TopLeft
                                scale: parent.width/960
                                story: desk.live.slot; person: desk.live.person; office: desk.live.office
                                namePx: desk.live.namePx; orgPx: desk.live.orgPx
                            }
                        }
                        Column {
                            x: 220; anchors.verticalCenter: parent.verticalCenter
                            spacing: 6
                            LabelText {
                                text: desk.outputOpen ? "여는 중" : "송출 중단"
                                color: "#ffbe7d"; font.pixelSize: 18; font.weight: Font.Bold
                            }
                            LabelText {
                                text: desk.covered ? "가린 채 복귀" : "이 장으로 복귀"
                                color: "white"; font.pixelSize: 23; font.weight: Font.Bold
                            }
                            LabelText {
                                text: "준비한 장은 그대로 남습니다."
                                color: "#d5e6e4"; font.pixelSize: 16
                            }
                        }
                    }
                    Command {
                        anchors.horizontalCenter: parent.horizontalCenter
                        visible: !desk.outputOpen
                        text: "관객 창 다시 열기"
                        hotkey: "F6"
                        fill: "#ffbe7d"; ink: desk.ink
                        typeSize: 18; height: 48; inset: 15
                        revision: desk.maskVersion
                        onPerform: desk.reopen()
                    }
                }
            }
        }
        Item {
            id: caption
            width: pane.width; height: pane.foot
            y: pane.head+pane.canvasH
            readonly property bool copy: pane.lost || pane.dark || desk.samePerson
            LabelText {
                id: restoreLabel
                height: parent.height
                color: pane.dark ? "#ffce99" : caption.copy ? pane.accentColor : "#a9c2bf"
                font.weight: Font.Bold
                text: pane.lost ? "마지막 장" : pane.dark ? "복귀" : caption.copy ? pane.stage ? "무대" : "준비" : "진행 메모"
            }
            LabelText {
                x: restoreLabel.width+14
                width: pane.width-x-amend.width-6
                height: parent.height
                color: "white"
                font.pixelSize: desk.roomy ? 20 : 18
                minimumPixelSize: 14
                fontSizeMode: Text.HorizontalFit
                font.weight: Font.DemiBold
                text: !caption.copy ? desk.entries[pane.number].note
                    : (pane.stage || who.valid ? pane.name : "이름 확인") + "   "
                         + (pane.stage || where.valid ? pane.org : "소속 확인")
            }
            Command {
                id: amend
                x: parent.width-width
                y: Math.round((pane.foot-height)/2)
                fill: "transparent"
                inset: 5
                ink: "#ebf6f2"
                text: pane.lost ? "문구 수정" : pane.stage ? "무대 문구 수정" : "준비 문구 수정"
                hotkey: pane.stage ? "F2" : "F3"; symbol: "pen"
                enabled: !desk.inProgress
                onPerform: {
                    if (pane.stage) desk.revise()
                    else desk.amend()
                }
            }
        }
    }

    // The two pictures remain in fixed positions through blackout, edit and restore.
    Item {
        id: stageDesk
        anchors.fill: parent
        focus: true
        readonly property int pad: desk.roomy ? 32 : 24
        readonly property int seam: desk.roomy ? 60 : 50
        readonly property int paneW: Math.min(Math.floor((width-2*pad-seam)/2),
                                               Math.floor((height-(desk.roomy ? 463 : 425))*16/9))
        Rectangle {
            width: parent.width
            height: now.height
            color: desk.monitor
            Monitor {
                id: now
                stage: true; width: stageDesk.paneW
                x: Math.round((stageDesk.width - 2*width - stageDesk.seam)/2)
            }
            Monitor {
                id: pending
                stage: false; width: now.width
                x: now.x + width + stageDesk.seam
            }
            Stroke {
                anchors.centerIn: parent
                tint: desk.allowed ? desk.accent : "#658183"
                width: 26; height: 26
                shape: "take"
            }
        }

        Rectangle {
            id: editing
            y: now.height
            width: stageDesk.width
            height: desk.roomy ? 166 : 154
            color: "#ffffff"
            readonly property int pw: Math.round(width*0.31)
            readonly property int fieldY: desk.roomy ? 51 : 47
            readonly property int fieldH: desk.roomy ? 61 : 56
            readonly property string error: who.issue || where.issue
            LabelText {
                x: who.x; y: 6; height: 38
                text: "준비 " + desk.number(desk.pick) + "   이름"
                font.weight: Font.Bold
            }
            LabelText {
                x: where.x; y: 6; height: 38
                text: "소속"
                font.weight: Font.Bold
            }
            Row {
                visible: desk.draft.past.length + desk.draft.future.length > 0
                x: where.x+where.width-width
                y: 5
                spacing: 3
                Command {
                    text: "실행 취소"; symbol: "undo"; hotkey: "Ctrl+Z"; inset: 6
                    enabled: !desk.inProgress && desk.draft.past.length > 0
                    onPerform: desk.history(false)
                }
                Command {
                    text: "다시 실행"; symbol: "redo"; inset: 6
                    enabled: !desk.inProgress && desk.draft.future.length > 0
                    onPerform: desk.history(true)
                }
                Rectangle { width: 1; height: 17; color: desk.line; anchors.verticalCenter: parent.verticalCenter }
                Command {
                    text: desk.draft.used ? "송출본 복원" : "명단 원문 복원"
                    inset: 6
                    enabled: !desk.inProgress && desk.revised
                    onPerform: desk.restore()
                }
            }
            Writing {
                id: who
                x: stageDesk.pad; y: editing.fieldY
                width: Math.round(stageDesk.width*0.208); height: editing.fieldH
                heading: "이름"; isName: true; across: where
            }
            Writing {
                id: where
                x: who.x+who.width+16; y: who.y
                width: sendButton.x-x-24; height: editing.fieldH
                heading: "소속"; isName: false; across: who
            }
            LabelText {
                x: who.x; y: who.y+who.height+5
                width: sendButton.x-x-14
                height: 32
                text: editing.error || (desk.outputFrame && !desk.outputReady ? "관객 창이 돌아왔습니다. 곧 송출과 가림을 쓸 수 있습니다."
                               : !desk.outputReady ? "관객 창이 돌아올 때까지 송출과 가림을 쓸 수 없습니다."
                               : desk.covered ? "가림을 풀면 원래 장으로 돌아옵니다. 그 뒤에 준비한 장을 보내세요."
                               : desk.noChange ? "지금 무대와 같습니다."
                               : desk.revised ? "이름과 소속은 무대에 보낼 때 함께 저장됩니다."
                               : "")
                color: editing.error || !desk.outputReady || desk.covered ? desk.alert : desk.slate
            }
            Command {
                id: sendButton
                x: editing.width-stageDesk.pad-width; y: desk.roomy ? 23 : 20
                width: editing.pw; height: desk.roomy ? 77 : 72
                enabled: desk.allowed && !autoGuard.running
                fill: enabled ? desk.teal : "#e1e9e6"
                ink: enabled ? "white" : desk.ink
                text: desk.outputFrame && !desk.outputReady ? "잠시 뒤 보내기"
                      : !desk.outputReady ? "보내기 잠김" : desk.sending ? "보내는 중"
                      : desk.covered ? "가림 해제 후 보내기" : desk.inProgress ? "입력 중"
                      : desk.noChange ? "이미 무대에 있음" : !desk.allowed ? "무대로 보내기"
                      : (desk.draft.person.length > 6 ? desk.number(desk.pick)+"번" : desk.draft.person)+" 보내기"
                hotkey: "F5"; symbol: "take"
                typeSize: desk.roomy ? 24 : 22
                revision: desk.version + desk.maskVersion
                onPerform: desk.send()
            }
            LabelText {
                x: sendButton.x; y: sendButton.y+sendButton.height+8
                width: sendButton.width; height: 36
                horizontalAlignment: Text.AlignHCenter
                font.weight: Font.DemiBold
                color: desk.slate
                text: !desk.outputReady ? "준비와 대기 순서를 유지합니다"
                    : autoGuard.running ? "중복 방지 중 · 곧 보낼 수 있습니다"
                    : desk.noChange ? "아래에서 다음 사람을 골라 주세요" : desk.next < 0 ? "보낸 뒤에는 직접 선택하세요" :
                    "보낸 뒤  " + desk.number(desk.next) + "  " + desk.pendingLabel(desk.next)
                    + (desk.parked >= 0 ? " 다시 준비" : " 자동 준비")
            }
        }

        Item {
            id: rail
            x: stageDesk.pad
            y: editing.y+editing.height
            width: stageDesk.width-2*x
            height: stageDesk.height-y
            readonly property int step: Math.floor((width+10)/5)
            LabelText {
                id: railTitle
                height: desk.roomy ? 53 : 47
                font.pixelSize: 18; font.weight: Font.Bold
                text: "출연 순서"
            }
            LabelText {
                x: railTitle.width+16
                height: railTitle.height
                text: "클릭 또는 Ctrl + 숫자(1~5)로 준비"
                color: desk.slate
            }
            Repeater {
                model: desk.entries.length
                Button {
                    id: slot
                    required property int index
                    readonly property var item: desk.entries[index]
                    readonly property bool ready: index === desk.pick
                    readonly property bool air: index === desk.live.slot
                    readonly property color ink: ready ? "#ffffff" : desk.ink
                    readonly property color dim: ready ? "#e1fcf0" : desk.slate
                    readonly property int gutter: desk.roomy ? 17 : 13
                    x: rail.step*index
                    y: railTitle.height
                    width: rail.step-10
                    height: rail.height-y-(desk.roomy ? 23 : 20)
                    hoverEnabled: true
                    focusPolicy: Qt.TabFocus
                    Accessible.name: desk.number(index) + " " + desk.display(index) + " " + item.original.office
                                     + " " + item.note + " " + cueState.text + (desk.changed(item) ? " 수정 중" : "")
                    property int atPress: -1
                    onPressed: atPress = desk.version
                    onClicked: if (atPress === desk.version) desk.choose(index)
                    Shortcut {
                        sequence: "Ctrl+"+(slot.index+1); autoRepeat: false
                        onActivated: desk.choose(slot.index)
                    }
                    background: Rectangle {
                        radius: 7
                        border.color: slot.visualFocus ? desk.ink : slot.ready ? desk.teal
                                     : slot.air ? "#bd532c" : slot.hovered ? desk.teal : "#c4d0cc"
                        border.width: slot.visualFocus || slot.air ? 2 : 1
                        color: slot.ready ? desk.teal : slot.down ? "#c6e7db" : slot.hovered ? "#f5fcf8" : "white"
                    }
                    contentItem: Item {}
                    LabelText {
                        x: slot.gutter; y: 9; height: 28
                        text: desk.number(slot.index)
                        font.family: desk.mono; font.weight: Font.Bold; color: slot.dim
                    }
                    LabelText {
                        x: slot.gutter+31; y: 7; height: 32
                        width: cueState.x-x-5
                        text: desk.display(slot.index)
                        font.pixelSize: desk.roomy ? 23 : 21; font.weight: Font.Bold
                        color: slot.ink
                    }
                    LabelText {
                        id: cueState
                        x: slot.width-width-slot.gutter; y: 9; height: 28
                        text: slot.air ? !desk.outputReady ? "직전" : desk.covered ? "복귀" : "무대" : slot.ready ? "준비" : desk.parked===slot.index ? "대기" : ""
                        color: slot.ready ? desk.accent : slot.air ? desk.alert : desk.teal
                        font.pixelSize: 15; font.weight: Font.Bold
                    }
                    LabelText {
                        x: slot.gutter; y: 40
                        width: slot.width-2*x; height: slot.height-78
                        text: slot.item.original.office
                        color: slot.ink; font.pixelSize: desk.roomy ? 17 : 16
                    }
                    LabelText {
                        x: slot.gutter; y: slot.height-36; height: 25
                        width: slot.width-2*x
                        text: slot.item.note + (desk.changed(slot.item) ? "  ·  수정 중" : "")
                        color: slot.dim; font.pixelSize: desk.roomy ? 16 : 15
                    }
                }
            }
        }
    }
}
