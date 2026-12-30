import QtQuick
import QtQuick.Controls

ApplicationWindow {
    id: book
    title: "막간"
    width: 1120
    height: 760
    minimumWidth: 960
    minimumHeight: 680
    visible: true
    color: "#faf5ea"
    font.family: sans
    font.pixelSize: 15

    readonly property string sans: "Noto Sans CJK KR"
    readonly property string serif: "Noto Serif CJK KR"
    readonly property color ink: "#28251f"
    readonly property color soft: "#6b6459"
    readonly property color rule: "#ded5c4"
    readonly property color rust: "#aa3922"
    readonly property color stain: "#f6e1d2"
    readonly property color paper: "#fffaf1"
    readonly property bool compact: width < 1040
    readonly property bool shortPage: height < 720
    readonly property int binding: Math.round(width * .494)
    readonly property int margin: compact ? 25 : 34
    readonly property int dayCount: 14
    readonly property string reading: "유리 정원 낭독"
    readonly property string home: "집 녹음실"
    readonly property string studio: "소리숲 스튜디오"
    readonly property int today: 5

    // Time is counted in half-hour intervals. Endpoints that touch never overlap.
    property var events: [4, 6, 8, 11, 13, 15].map(d => ({
        uid:d, day:d, start:d===8 ? 20 : 28, span:2,
        name:reading, place:d===8 ? studio : home, recording:true
    }))
    property int nextId: 100
    property int day: 6
    property int topSlot: 26
    property var history: []
    property string notice: ""
    readonly property var sessions: events.filter(e => e.recording)
    readonly property var daily: onDay(day)
    readonly property var expanded: {
        const days=[]
        for (let d=4;d<4+dayCount;d++)
            if (onDay(d).length>1) days.push(d)
        return days.slice(0,2)
    }

    // A draft stays on the originating date when another page is consulted.
    property int pending: 0
    property int editingId: -1
    property int storedTop: 26
    property int amount: 0
    property bool remaining: false
    property int startSlot: -1
    property int duration: 1
    property bool deleting: false
    property bool nameHadFocus: false
    property var caret: [0,0]
    readonly property var origin: events.find(e => e.uid===editingId) || null
    readonly property bool moving: day===pending && !!origin && origin.recording
    readonly property bool writing: day===pending && !moving
    readonly property bool browsing: pending!==0 && day!==pending
    readonly property bool futureScope: !!origin && origin.place===home && later.length>1
    readonly property var later: sessions.filter(e => e.day>=pending && e.place===home)
    readonly property var planned: sessions.filter(e => e.uid===editingId ||
        (remaining && futureScope && e.day>=pending && e.place===home))
    readonly property var shifting: amount===0 ? [] : planned
    readonly property var block: shifting.find(e => overlaps(e.day,e.start+amount,e.span,e.uid)) || null
    readonly property var outside: shifting.find(e => !fits(e,amount)) || null
    readonly property var clash: block ? overlaps(block.day,block.start+amount,block.span,block.uid) : null
    readonly property var collision: startSlot<0 ? null : overlaps(day,startSlot,duration,editingId)
    readonly property var agenda: daily.filter(e => !writing || e.uid!==editingId)
    readonly property bool changedName: !origin || origin.name!==subject.displayText.trim()
                        || origin.start!==startSlot || origin.span!==duration
    readonly property bool canAdd: writing && subject.displayText.trim().length>0 && startSlot>=0
                        && startSlot+duration<=48 && !collision && changedName

    function z(n) { return (n<10 ? "0" : "") + n }
    function time(s) { return z(Math.floor(s/2)) + (s%2 ? ":30" : ":00") }
    function spanText(s,n) { return time(s) + " – " + time(s+n) }
    function clock(e) { return spanText(e.start,e.span) }
    function weekday(d) { return "월화수목금토일"[(d-4)%7] }
    function date(d) { return "1월 " + d + "일 " + weekday(d) + "요일" }
    function lengthText(n) { return (n>=2 ? Math.floor(n/2)+"시간" : "") + (n%2 ? (n>1?" ":"")+"30분" : "") }
    function onDay(d) { return events.filter(e => e.day===d).sort((a,b) => a.start-b.start) }
    function overlaps(d,s,n,skip) {
        return events.find(e => e.day===d && e.uid!==skip && e.start<s+n && e.start+e.span>s) || null
    }
    function covering(slot) { return agenda.find(e => e.start<=slot && slot<e.start+e.span) || null }
    function match(list,e) { return list.some(row => row.uid===e.uid) }
    function reasonableTop(d,focus) {
        const list=onDay(d)
        const target = focus>=0 ? focus : (list.length ? list[0].start : 28)
        if (target>=26 && target<=32) return 26
        return Math.max(0,Math.min(40,target-2))
    }
    function focusDay() {
        const row=dates.itemAt(day-4)
        if (row) row.forceActiveFocus(Qt.OtherFocusReason)
    }
    function finishInput() {
        if (!subject.inputMethodComposing) return
        const before=subject.text
        const visibleName=subject.displayText
        const end=subject.cursorPosition+subject.preeditText.length
        Qt.inputMethod.commit()
        // Some input contexts leave a visible syllable uncommitted until focus moves.
        if (subject.text===before && before!==visibleName) {
            focusDay()
            if (subject.text===before) {
                subject.text=visibleName
                subject.cursorPosition=Math.min(subject.length,end)
            }
        }
    }
    function turn(d) {
        if (d<4 || d>=4+dayCount || d===day) return
        if (!history.length) notice=""
        if (pending===day) {
            storedTop=topSlot
            if (writing) {
                nameHadFocus=subject.activeFocus
                finishInput()
                caret=[subject.cursorPosition===subject.selectionStart ? subject.selectionEnd : subject.selectionStart,
                       subject.cursorPosition]
            }
        }
        day=d
        topSlot = d===pending ? storedTop : reasonableTop(d,-1)
        if (writing && nameHadFocus) {
            subject.forceActiveFocus(Qt.OtherFocusReason)
            subject.select(caret[0],caret[1])
        } else focusDay()
    }
    function startMove(e) {
        if (pending || e.day<today) return
        editingId=e.uid
        storedTop=topSlot
        remaining=false
        amount=0
        pending=day
        focusDay()
    }
    function startNote(s,e) {
        if (pending || day<today) return
        editingId=e ? e.uid : -1
        startSlot=s
        duration=e ? e.span : 1
        subject.text=e ? e.name : ""
        storedTop=topSlot
        deleting=false
        pending=day
        subject.forceActiveFocus(Qt.OtherFocusReason)
        subject.cursorPosition=subject.text.length
    }
    function choose(slot) {
        if (browsing || day<today) return
        if (writing) {
            deleting=false
            startSlot=slot
            return
        }
        const e=covering(slot)
        if (!e) startNote(slot,null)
        else if (e.recording) startMove(e)
        else startNote(e.start,e)
    }
    function closeDraft() {
        pending=0
        editingId=-1
        amount=0
        remaining=false
        startSlot=-1
        deleting=false
        focusDay()
    }
    function save(next,message,s) {
        history=history.concat([{source:events,day:day,top:storedTop,message:message}])
        closeDraft()
        events=next
        notice=message
        topSlot=reasonableTop(day,s)
    }
    function back() {
        if (pending || !history.length) return
        const a=history[history.length-1]
        history=history.slice(0,-1)
        events=a.source
        day=a.day
        topSlot=a.top
        notice=history.length ? history[history.length-1].message : "변경 전 일정으로 되돌렸어요."
        focusDay()
    }
    function fits(e,delta) { return e.start+delta>=0 && e.start+delta+e.span<=48 }
    function shiftPossible(delta) { return planned.every(e => fits(e,delta)) }
    function stepAllowed(delta) {
        return shiftPossible(amount+delta) || Math.abs(amount+delta)<Math.abs(amount)
    }
    function moveBy(delta) {
        if (moving && stepAllowed(delta)) amount+=delta
    }
    function applyMove() {
        if (!moving || !amount || block || !shiftPossible(amount)) return
        const next=events.map(e => match(shifting,e) ? Object.assign({},e,{start:e.start+amount}) : e)
        const who=shifting.length===1 ? day+"일 녹음" : day+"일부터 집 녹음 "+shifting.length+"건"
        save(next,who+" · "+lengthText(Math.abs(amount))+(amount>0?" 늦춤":" 앞당김"),origin.start+amount)
    }
    function applyNote() {
        if (!writing) return
        finishInput()
        if (!canAdd || !subject.text.trim()) return
        const note={uid:origin ? origin.uid : nextId++, day:day, start:startSlot,
                    span:duration, name:subject.text.trim(), place:"", recording:false}
        const next=events.filter(e => e.uid!==note.uid).concat([note])
        save(next,day+"일 "+clock(note)+(origin ? " 일정 수정" : " 일정 한 번 추가"),note.start)
    }
    function removeNote() {
        if (!writing || !origin || !deleting) return
        save(events.filter(e => e.uid!==editingId),day+"일 "+clock(origin)+" 일정 삭제",origin.start)
    }

    Shortcut {
        sequence: "Escape"
        enabled: book.pending!==0 && !subject.inputMethodComposing
        onActivated: {
            if (book.browsing) book.turn(book.pending)
            else if (book.deleting) book.deleting=false
            else book.closeDraft()
        }
    }
    Shortcut { sequence:"Ctrl+Z"; enabled: !book.pending && book.history.length>0; onActivated: book.back() }

    component Ink: Text {
        color: book.ink
        font.family: book.sans
        font.pixelSize: 15
        verticalAlignment: Text.AlignVCenter
        elide: Text.ElideRight
    }
    component Display: Ink {
        font.family: book.serif
        font.weight: Font.Bold
        font.pixelSize: 28
    }
    component Stroke: Rectangle { height:1; color: book.rule }
    component Mark: Canvas {
        implicitHeight: 9
        onPaint: {
            const c=getContext("2d")
            c.reset()
            c.strokeStyle="#c84a2d"
            c.lineCap="round"
            c.lineWidth=2.2
            c.beginPath(); c.moveTo(3,5); c.quadraticCurveTo(width*.57,.6,width-2,3.8); c.stroke()
            c.strokeStyle="#d77553"
            c.lineWidth=1
            c.beginPath(); c.moveTo(5,7.1); c.quadraticCurveTo(width*.45,2.4,width*.89,5); c.stroke()
        }
    }
    component Press: AbstractButton {
        id: key
        property bool strong: false
        property bool quiet: false
        property bool selected: false
        property bool danger: false
        property int pixels: 14
        property color accent: book.rust
        implicitHeight: 40
        implicitWidth: Math.ceil(contentItem.implicitWidth)+28
        hoverEnabled: true
        focusPolicy: Qt.TabFocus
        Accessible.name: text
        Keys.onReturnPressed: click()
        background: Rectangle {
            radius: 5
            color: !key.enabled ? (key.quiet ? "transparent" : "#ece5d8")
                    : key.strong ? (key.down ? "#100e0b" : key.hovered ? "#483f34" : book.ink)
                    : key.down ? "#ead4c2" : key.selected ? book.stain
                    : key.hovered ? "#efe4d1" : key.quiet ? "transparent" : book.paper
            border.width: key.visualFocus ? 2 : key.quiet || key.strong ? 0 : 1
            border.color: key.visualFocus || key.selected ? key.accent : "#c9bdab"
        }
        contentItem: Ink {
            text: key.text
            horizontalAlignment: Text.AlignHCenter
            color: !key.enabled ? "#8a8174" : key.strong ? book.paper
                    : key.selected || key.danger ? key.accent : book.ink
            font.pixelSize: key.pixels
            font.weight: key.strong || key.selected ? Font.Bold : Font.Medium
        }
        HoverHandler { cursorShape: key.enabled ? Qt.PointingHandCursor : Qt.ArrowCursor }
    }


    component Sketch: Canvas {
        implicitWidth: 204
        implicitHeight: 130
        onPaint: {
            const c = getContext("2d")
            c.reset()
            c.scale(width / 218, height / 139)
            c.lineCap = "round"
            c.lineJoin = "round"
            const k = "#373127", r = "#c04b31", p = "#fffaf0", t = "#eadbc2"
            function line(a, w, ink, fill) {
                c.beginPath()
                c.moveTo(a[0], a[1])
                for (let b=2; b<a.length; b+=2) c.lineTo(a[b], a[b+1])
                if (fill) { c.closePath(); c.fillStyle=fill; c.fill() }
                if (w) { c.strokeStyle=ink || k; c.lineWidth=w; c.stroke() }
            }
            function arc(x,y,w,h,ink,fill,lw) {
                c.beginPath()
                c.ellipse(x,y,w,h)
                if (fill) { c.fillStyle=fill; c.fill() }
                c.lineWidth=lw || 1.6
                c.strokeStyle=ink
                c.stroke()
            }
            for(let n=0;n<6;n++) line([8+n*3,116+n*2,95+13*n,112+n*1.9],.8,"#cabb9f")
            c.beginPath()
            c.moveTo(134,87)
            c.bezierCurveTo(174,139,214,96,198,80)
            c.bezierCurveTo(183,64,166,89,194,104)
            c.quadraticCurveTo(201,108,212,108)
            c.lineWidth=2.1; c.strokeStyle=k; c.stroke()
            line([147,66,147,83,148,89,154,89,154,63],1.7,k,t)
            arc(126,87,50,10,k,k,1.5)
            arc(126,84,50,10,k,t,1.5)
            line([139,87,146,86,147,65,154,65,154,86,160,87],1.7,k,p)
            c.save()
            c.translate(148,39)
            c.rotate(-.18)
            c.beginPath()
            c.moveTo(-24,-6)
            c.lineTo(-24,7)
            c.bezierCurveTo(-23,39,23,38,24,7)
            c.lineTo(24,-7)
            c.lineWidth=2.8; c.strokeStyle=k; c.stroke()
            c.beginPath()
            c.moveTo(-17,5)
            c.lineTo(-17,-10)
            c.bezierCurveTo(-17,-33,16,-32,17,-10)
            c.lineTo(17,6)
            c.bezierCurveTo(16,28,-17,28,-17,5)
            c.closePath()
            c.fillStyle=p; c.fill()
            c.strokeStyle=k; c.lineWidth=2; c.stroke()
            for(let n=0;n<9;n++) {
                const end = Math.abs(n-4)>3 ? 8 : 11
                line([-end,4*n-18,end,n*4-18.5],1.2)
            }
            for(let n=-1;n<=3;n++) line([n*3,-20,n*3+.5,14],.85,"#6b614f")
            arc(-27,-7,6,8,k,r,1.6)
            arc(21,-7,6,8,k,r,1.6)
            c.restore()
            line([99,28,87,26],2.3,r)
            line([104,15,96,9],2,r)
            line([100,39,93,41],1.8,r)
            line([5,107,47,67,86,73,142,72,111,123,61,122],1.6,k,k)
            line([9,106,46,66,88,76,139,73,111,120,61,118],1.3,k,p)
            line([12,108,42,68,83,79,134,73,110,117,60,115],1.1,k,t)
            line([11,103,45,64,62,66,75,69,85,77,98,70,115,68,137,71,109,114,92,111,76,111,61,115,52,109,32,104,11,103],1.65,k,p)
            line([61,114,85,77,81,89,68,109,62,114],.9,k,t)
            for(let n=0;n<6;n++) {
                let x = 47-4*n, y = 72+5*n
                line([x,y,x+12,y+1.4,x+24-(n===5?11:0),y+5],1.1,"#857562")
                x=92-3.4*n; y=80+n*5
                line([x,y,x+12,y-2.5,x+29-(n===3?10:0),y-2.2],.9,"#857562")
            }
            line([42,83,58,86,68,89],1.9,r)
            line([90,90,104,87,115,87],1.45,r)
            line([36,108,49,76,53,77,40,110,37,115,36,108],1.15,k,r)
            line([36,108,40,110,37,115],1.1,k,p)
            line([44,125,53,121,73,119,88,121,100,125],.9,"#b6a384")
        }
    }

    // Two leaves, a sewn spine and the date index.
    Rectangle { width: book.binding; height: parent.height; color: "#fbf7ed" }
    Canvas {
        anchors.fill: parent
        onPaint: {
            const c=getContext("2d")
            c.reset()
            let a=113
            function rand() { a=(a*16807)%2147483647; return a/2147483647 }
            c.fillStyle="rgba(116,88,47,.065)"
            for (let n=0;n<width*height/75;n++)
                c.fillRect(rand()*width,rand()*height,rand()*1.6+.2,.65)
        }
    }
    Rectangle {
        x: book.binding-17; width:34; height:parent.height
        gradient: Gradient {
            orientation: Gradient.Horizontal
            GradientStop { position:0; color:"#0065421f" }
            GradientStop { position:.44; color:"#0f65421f" }
            GradientStop { position:.50; color:"#2765421f" }
            GradientStop { position:.53; color:"#45fffdf5" }
            GradientStop { position:.6; color:"#0c65421f" }
            GradientStop { position:1; color:"#0065421f" }
        }
    }

    Item {
        id: indexPage
        x: book.margin
        width: book.binding-2*book.margin
        height: parent.height
        readonly property int mast: book.shortPage ? 85 : 97
        readonly property int chapter: book.shortPage ? 36 : 41
        readonly property int extra: book.shortPage ? 26 : 29
        readonly property real line: (height-mast-28-2*chapter-10-book.expanded.length*extra)/book.dayCount
        readonly property int tCol: book.compact ? 65 : 75
        readonly property int nameCol: tCol+(book.compact ? 111 : 121)
        readonly property int whereCol: width-(book.compact ? 122 : 132)

        Canvas {
            width: 27; height: indexPage.mast-18
            onPaint: {
                const c=getContext("2d")
                c.reset()
                c.fillStyle="#b23f28"
                c.beginPath()
                c.moveTo(1,-1); c.lineTo(width-1,-1); c.lineTo(width-1,height)
                c.lineTo(width/2,height-10); c.lineTo(1,height); c.fill()
                c.fillStyle="#e99673"
                for (let y=4;y<height-7;y+=6) { c.fillRect(4,y,.8,3); c.fillRect(width-5,y,.8,3) }
            }
        }
        Display {
            id: masthead
            x: 42; y: (indexPage.mast-height)*.5-2
            text: "막간"
            font.pixelSize: book.shortPage ? 36 : 40
            font.letterSpacing: 2
            font.weight: Font.Black
            Mark { x:-3; width: parent.width+7; y:parent.height-3 }
        }
        Display {
            anchors.right: todayKey.left
            anchors.rightMargin: 17
            anchors.verticalCenter: masthead.verticalCenter
            text:"2027년 1월"
            font.pixelSize: book.compact ? 20 : 22
        }
        Press {
            id: todayKey
            anchors.right: parent.right
            anchors.verticalCenter: masthead.verticalCenter
            width:58; height:34
            text:"오늘"
            onClicked: book.turn(book.today)
        }

        component Chapter: Item {
            property string title
            property string range
            width: indexPage.width
            height: indexPage.chapter
            Ink {
                id: chTitle
                text: parent.title
                height: parent.height
                color: book.rust
                font.weight: Font.Bold
                font.pixelSize: 14
            }
            Stroke {
                height:1
                anchors.left: chTitle.right
                anchors.right: chRange.left
                anchors.leftMargin:14
                anchors.rightMargin:14
                anchors.verticalCenter:parent.verticalCenter
                color:"#cdbfa8"
            }
            Ink {
                id: chRange
                anchors.right:parent.right
                height:parent.height
                text: parent.range
                font.pixelSize:13
                color:book.soft
            }
        }
        Chapter { y:indexPage.mast; title:"이번 주"; range:"1월 4일 – 10일" }
        Chapter {
            y: indexPage.mast+indexPage.chapter+7*indexPage.line+10
                +book.expanded.filter(d=>d<11).length*indexPage.extra
            title:"다음 주"
            range:"1월 11일 – 17일"
        }
        Repeater {
            id: dates
            model: book.dayCount
            delegate: AbstractButton {
                id: dateRow
                required property int index
                readonly property int d: index+4
                readonly property bool chosen: book.day===d
                readonly property bool paused: book.pending===d && !chosen
                readonly property var list: book.onDay(d)
                readonly property int shown: book.expanded.includes(d) ? 2 : 1
                readonly property bool past: d<book.today
                readonly property bool todayDate: d===book.today
                readonly property bool weekend: index%7>=5
                readonly property bool preview: book.moving && book.shifting.some(e=>e.day===d)
                readonly property color fg: past ? "#777064" : book.ink
                y: Math.round(indexPage.mast+indexPage.chapter+index*indexPage.line
                    +(index>=7 ? indexPage.chapter+10 : 0)
                    +book.expanded.filter(n=>n<d).length*indexPage.extra)
                width: parent.width
                height: Math.round(indexPage.line)+(shown-1)*indexPage.extra
                hoverEnabled: true
                focusPolicy: chosen ? Qt.TabFocus : Qt.NoFocus
                Accessible.name: book.date(d)+"  "+list.map(e=>book.clock(e)+" "+e.name+" "+e.place).join(", ")
                onClicked: book.turn(d)
                Keys.onReturnPressed: click()
                Keys.onDownPressed: book.turn(d+1)
                Keys.onUpPressed: book.turn(d-1)
                HoverHandler { cursorShape: Qt.PointingHandCursor }
                background: Rectangle {
                    x:-8; width:dateRow.width+16; height:dateRow.height
                    radius:3
                    color: dateRow.down ? "#edd7c3" : dateRow.chosen ? "#f6e3d3"
                        : dateRow.hovered ? "#f4ecde" : "transparent"
                    border.width: dateRow.visualFocus ? 1 : 0
                    border.color: book.rust
                    Rectangle {
                        visible: dateRow.chosen || dateRow.paused || dateRow.preview
                        x:0; y:4; height:parent.height-8; width: dateRow.chosen ? 3 : 2
                        color:book.rust
                        radius:1
                        rotation:dateRow.chosen ? 2.5 : 0
                    }
                }
                contentItem: Item {
                    Canvas {
                        x:-2; y:(height-parent.height)*-.5
                        width:32; height:29
                        visible:dateRow.todayDate
                        onPaint: {
                            const c=getContext("2d")
                            c.reset(); c.strokeStyle="#c74c34"; c.lineCap="round"; c.lineWidth=1.6
                            c.beginPath(); c.moveTo(21,3)
                            c.bezierCurveTo(6,-1,-3,18,9,24)
                            c.bezierCurveTo(24,31,36,12,22,4)
                            c.quadraticCurveTo(17,1,10,4); c.stroke()
                        }
                    }
                    Ink {
                        width:27; height:parent.height
                        horizontalAlignment:Text.AlignHCenter
                        text:dateRow.d
                        color:dateRow.chosen ? book.rust : dateRow.weekend ? book.soft : dateRow.fg
                        font.pixelSize:book.compact ? 17 : 18
                        font.weight: Font.Bold
                    }
                    Ink {
                        x:book.compact ? 34 : 37; height:parent.height
                        text:book.weekday(dateRow.d)
                        color:dateRow.chosen ? book.rust : book.soft
                        font.pixelSize:14
                    }
                    Ink {
                        visible: dateRow.todayDate && !dateRow.list.length
                        x:indexPage.tCol; height:parent.height
                        text:"오늘"; color:book.rust
                        font.weight:Font.Medium
                        font.pixelSize:13
                    }
                    Ink {
                        x:indexPage.tCol
                        visible: !dateRow.list.length && !dateRow.todayDate && dateRow.hovered
                        height:parent.height
                        text:book.browsing || book.pending ? "일정 보기" : "빈 날"
                        font.pixelSize:13; color:book.soft
                    }
                    Repeater {
                        model:Math.min(dateRow.shown,dateRow.list.length)
                        delegate: Item {
                            id: lineItem
                            required property int index
                            readonly property var e: dateRow.list[index] || null
                            readonly property bool more: index===dateRow.shown-1 && dateRow.list.length>dateRow.shown
                            width:dateRow.width; height:dateRow.height/dateRow.shown
                            y:height*index
                            Ink {
                                x:indexPage.tCol; height:parent.height
                                text:lineItem.e ? book.clock(lineItem.e) : ""
                                font.weight:Font.DemiBold
                                font.pixelSize:book.compact ? 14 : 15
                                color:dateRow.fg
                            }
                            Ink {
                                x:indexPage.nameCol; height:parent.height
                                width:indexPage.whereCol-x-8
                                text:lineItem.e ? lineItem.e.name : ""
                                font.pixelSize:book.compact ? 14 : 15
                                font.weight:dateRow.chosen ? Font.DemiBold : Font.Normal
                                color:dateRow.fg
                            }
                            Ink {
                                x:indexPage.whereCol; height:parent.height
                                width:parent.width-x-14
                                text:lineItem.more ? "외 "+(dateRow.list.length-dateRow.shown)+"건"
                                    : !lineItem.e ? "" : lineItem.e.recording ? lineItem.e.place : "한 번"
                                font.pixelSize:book.compact ? 13 : 14
                                color:lineItem.e && lineItem.e.place===book.studio ? book.rust : book.soft
                                font.weight:lineItem.e && lineItem.e.place===book.studio ? Font.Medium : Font.Normal
                            }
                        }
                    }
                    Ink {
                        anchors.right:parent.right
                        height:parent.height
                        text:dateRow.paused ? "✎" : "›"
                        visible:dateRow.chosen || dateRow.hovered || dateRow.paused
                        font.pixelSize:dateRow.paused ? 15 : 22
                        color:book.rust
                    }
                    Stroke {
                        anchors.bottom: parent.bottom
                        width:parent.width
                        color:dateRow.chosen ? "transparent" : "#e6dece"
                    }
                }
            }
        }
    }

    Item {
        id: leaf
        x:book.binding+book.margin
        width:book.width-book.binding-2*book.margin
        height:parent.height
        readonly property int headingEnd: book.shortPage ? 158 : 177
        readonly property bool locked: book.browsing || book.day<book.today
        readonly property string period: book.day<book.today ? "어제" : book.day===book.today ? "오늘"
                        : book.day===book.today+1 ? "내일" : book.day<11 ? "이번 주" : "다음 주"
        readonly property int minutes: book.daily.reduce((total,e)=>total+e.span,0)
        readonly property color gridLine: "#d8cebd"

        Item {
            id: dayHead
            width:parent.width
            height:leaf.headingEnd
            visible:!book.writing && !book.moving
            Ink {
                y:book.shortPage ? 19 : 25
                text:leaf.period
                color:book.rust
                font.weight:Font.Bold
                font.pixelSize:15
                Mark { width:parent.width+4; x:-2; y:parent.height-1; height:7 }
            }
            Display {
                y:book.shortPage ? 46 : 55
                text:book.date(book.day)
                font.pixelSize:book.compact ? 29 : 32
            }
            Sketch {
                anchors.right:parent.right
                anchors.verticalCenter:parent.verticalCenter
                width: book.compact ? 168 : 202
                height: Math.round(width*139/218)
            }
            Press {
                y:book.shortPage ? 102 : 118
                width:book.browsing ? 156 : 129; height:38
                visible:book.day>=book.today || book.browsing
                text:book.browsing ? book.pending+"일 편집 계속" : "＋  일정 추가"
                strong: true
                onClicked: book.browsing ? book.turn(book.pending) : book.startNote(-1,null)
            }
            Ink {
                visible:book.day<book.today && !book.browsing
                y:book.shortPage ? 105 : 122
                text:"이미 지난 일정이에요."
                color:book.soft
                font.pixelSize:14
            }
        }
        Item {
            id: writeHead
            width:parent.width; height:leaf.headingEnd
            visible:book.writing
            Display {
                y:book.shortPage ? 17 : 23
                text:book.date(book.day)
                font.pixelSize:23
            }
            Ink {
                anchors.right:parent.right
                y:book.shortPage ? 25 : 31
                text:book.origin ? "일정 수정" : "한 번만 추가"
                color:book.rust
                font.pixelSize:15; font.weight:Font.Bold
            }
            TextField {
                id: subject
                y:book.shortPage ? 59 : 68
                width:parent.width-151; height:43
                placeholderText:"일정 이름"
                placeholderTextColor:"#84786a"
                persistentSelection:true
                selectByMouse:true
                leftPadding:12; rightPadding:12
                maximumLength:60
                color:book.ink
                selectionColor:"#d27a5e"
                selectedTextColor:book.paper
                font.family:book.sans
                font.pixelSize:17
                Accessible.name:"일정 이름"
                background: Rectangle {
                    radius:4; color:book.paper
                    border.color:subject.activeFocus ? book.rust : "#baae99"
                    border.width:subject.activeFocus ? 2 : 1
                }
                onTextEdited: book.deleting=false
                onAccepted: if (book.canAdd && !book.deleting) book.applyNote()
            }
            Ink {
                y:subject.y+subject.height+6
                width:parent.width
                height:37
                text:book.deleting && book.origin ? book.day+"일 "+book.clock(book.origin)+" 일정 하나를 삭제할까요?"
                    : book.startSlot<0 ? "시간표에서 시작할 시간을 누르세요."
                    : book.startSlot+book.duration>48 ? "자정 전에 끝나는 시간을 선택하세요."
                    : book.collision ? "시간 겹침   ·   "+book.clock(book.collision)+"   "+book.collision.name
                    : !subject.displayText.trim() ? "일정 이름을 적어 주세요."
                    : !book.changedName ? "이름이나 시작 시각, 길이를 바꿀 수 있어요."
                    : book.day+"일에 "+book.lengthText(book.duration)+" 동안 비어 있는 시간이에요."
                font.pixelSize:14
                color:book.deleting || book.collision || book.startSlot+book.duration>48 ? book.rust : book.soft
                font.weight:book.collision ? Font.DemiBold : Font.Medium
            }
            Repeater {
                model:["30분","1시간"]
                delegate: Press {
                    required property int index
                    required property string modelData
                    x:writeHead.width-139+index*72
                    y:subject.y; height:subject.height
                    width:67
                    text:modelData
                    selected:book.duration===index+1
                    onClicked: { book.duration=index+1; book.deleting=false }
                }
            }
        }

        Item {
            id: hours
            visible:!book.moving
            width:parent.width
            y:leaf.headingEnd
            height:parent.height-y-89
            readonly property int axis: book.compact ? 64 : 72
            readonly property int bar: 47
            readonly property real step:(height-bar)/8
            readonly property int before: book.agenda.filter(e=>e.start<book.topSlot).length
            readonly property int after: book.agenda.filter(e=>e.start+e.span>book.topSlot+8).length
            function offset(slot) { return Math.round((slot-book.topSlot)*step) }
            function jump(delta) { book.topSlot=Math.max(0,Math.min(40,book.topSlot+delta)) }
            function focusTime(index) {
                if (index<0) jump(-1)
                if (index>7) jump(1)
                slots.itemAt(Math.max(0,Math.min(7,index))).forceActiveFocus(Qt.TabFocusReason)
            }
            Ink {
                width:parent.width-212
                height:38
                text:book.writing ? (book.startSlot<0 ? "시작 시각 선택" :
                     book.startSlot+book.duration>48 ? book.time(book.startSlot)+" 시작" : book.spanText(book.startSlot,book.duration))
                     : book.daily.length ? "일정 "+book.daily.length+"건   ·   "+book.lengthText(leaf.minutes) : "일정 없음"
                font.pixelSize:book.writing && book.startSlot>=0 ? 18 : 15
                font.weight:Font.DemiBold
                color:book.writing && book.startSlot>=0 ? book.rust : book.ink
            }
            Press {
                x:parent.width-204; width:99; height:37
                quiet:true; pixels:14
                enabled:book.topSlot>0
                text:hours.before ? "↑ 앞에 "+hours.before+"건" : "↑ 이전 시간"
                Accessible.name:"이전 시간 보기"
                onClicked: hours.jump(-4)
            }
            Press {
                x:parent.width-99; width:99; height:37
                quiet:true; pixels:14
                enabled:book.topSlot<40
                text:hours.after ? "↓ 뒤에 "+hours.after+"건" : "↓ 다음 시간"
                Accessible.name:"다음 시간 보기"
                onClicked: hours.jump(4)
            }
            Item {
                id: lanes
                y:hours.bar
                width:parent.width
                height:parent.height-y
                Repeater {
                    id: slots
                    model:8
                    delegate: AbstractButton {
                        id: cell
                        required property int index
                        readonly property int slot: book.topSlot+index
                        readonly property var occupied: book.covering(slot)
                        readonly property bool picked: book.writing && book.startSlot>=0
                                && slot>=book.startSlot && slot<book.startSlot+book.duration
                        readonly property bool showPlus: !occupied && !picked && (hovered || visualFocus)
                        y:hours.offset(slot)
                        height:hours.offset(slot+1)-y
                        width:lanes.width
                        enabled:!leaf.locked
                        hoverEnabled:true
                        focusPolicy:Qt.TabFocus
                        Accessible.name:book.time(slot)+" "+(occupied ? occupied.name : "빈 시간")
                        onClicked: book.choose(slot)
                        Keys.onReturnPressed: click()
                        Keys.onUpPressed: hours.focusTime(index-1)
                        Keys.onDownPressed: hours.focusTime(index+1)
                        HoverHandler { cursorShape: cell.enabled ? Qt.PointingHandCursor : Qt.ArrowCursor }
                        background: Rectangle {
                            color:cell.picked ? book.stain : cell.down ? "#f0e2d3"
                                      : cell.showPlus ? "#f1ebde" : "transparent"
                        }
                        contentItem: Item {
                            Stroke {
                                width:parent.width
                                color:cell.index===0 ? "#968b79" : cell.slot%2 ? "#e6ddce" : leaf.gridLine
                            }
                            Ink {
                                y:4
                                text:book.time(cell.slot)
                                color:cell.picked ? book.rust : cell.slot%2 ? "#5f594d" : book.ink
                                font.weight:cell.slot%2 && !cell.picked ? Font.Medium : Font.Bold
                                font.pixelSize:cell.slot%2 ? 14 : 16
                            }
                            Ink {
                                visible:cell.showPlus
                                x:hours.axis+12
                                height:parent.height
                                text:book.writing ? book.time(cell.slot)+" 시작" : "＋  일정 추가"
                                font.pixelSize:14
                                color:book.rust
                                font.weight:Font.Medium
                            }
                        }
                    }
                }

                Rectangle {
                    x:hours.axis-3
                    width:1; height:parent.height
                    color:"#ddd1bc"
                }
                Repeater {
                    model:book.agenda.length
                    delegate: Item {
                        id: appointment
                        required property int index
                        readonly property var e: book.agenda[index] || null
                        readonly property int first: e ? Math.max(e.start,book.topSlot) : 0
                        readonly property int end: e ? Math.min(e.start+e.span,book.topSlot+8) : 0
                        readonly property bool rec: !!e && e.recording
                        readonly property bool big: height>=81
                        readonly property bool active: over.hovered && !leaf.locked && !book.writing
                        readonly property bool editable: !leaf.locked && !book.writing
                        readonly property int inset: 15
                        visible:end>first
                        x:hours.axis+3; y:hours.offset(first)+1
                        width:lanes.width-x
                        height:Math.max(0,hours.offset(end)-y-1)
                        HoverHandler { id:over; cursorShape:leaf.locked ? Qt.ArrowCursor : Qt.PointingHandCursor }
                        Rectangle {
                            anchors.fill:parent
                            color:appointment.rec ? appointment.active ? "#e9dbc2" : "#f0e6d3"
                                                  : appointment.active ? "#f1d1bd" : "#f6dfcf"
                            radius:3
                            Rectangle {
                                x:0; y:2; width:4; height:parent.height-4; radius:1
                                color:appointment.rec ? "#484031" : book.rust
                            }
                        }
                        Ink {
                            id: eventName
                            x:appointment.inset
                            y:appointment.big ? (parent.height-77)/2 : 0
                            height:appointment.big ? 29 : parent.height
                            width:appointment.big ? parent.width-x-(appointment.editable ? 111 : 14)
                                                : shortClock.x-x-8
                            text:appointment.e ? appointment.e.name : ""
                            font.family:appointment.big ? book.serif : book.sans
                            font.pixelSize:appointment.big ? 20 : 15
                            font.weight:Font.Bold
                        }
                        Ink {
                            x:appointment.inset
                            visible:appointment.big
                            y:eventName.y+33
                            width:parent.width-x-10
                            text:!appointment.e ? "" : book.clock(appointment.e)
                                    +(appointment.rec ? "    ·    "+appointment.e.place : "    ·    한 번만")
                            font.pixelSize:15
                            font.weight:Font.DemiBold
                        }
                        Ink {
                            x:appointment.inset
                            visible:appointment.big && appointment.rec
                            y:eventName.y+56
                            width:parent.width-x-8
                            text:appointment.e && appointment.e.place===book.studio ? "함께 읽는 날  ·  따로 잡은 약속" : "매주 월 · 수 · 금"
                            color:book.soft
                            font.pixelSize:13
                        }
                        Ink {
                            id: shortClock
                            visible:!appointment.big
                            x:parent.width-width-(appointment.editable ? 66 : 15)
                            height:parent.height
                            text:appointment.e ? book.clock(appointment.e) : ""
                            font.pixelSize:14; font.weight:Font.Medium
                        }
                        Rectangle {
                            visible:appointment.editable
                            width:appointment.big ? 85 : 42
                            height:appointment.big ? 33 : 28
                            x:parent.width-width-12
                            y:appointment.big ? eventName.y+2 : (parent.height-height)/2
                            color:appointment.active ? book.paper : "#66fffaf1"
                            radius:4
                            border.color:"#bdae96"
                            Ink {
                                anchors.centerIn:parent
                                text:appointment.rec && appointment.big ? "시간 변경" : "편집"
                                font.pixelSize:13
                                font.weight:Font.DemiBold
                            }
                        }
                    }
                }

                Item {
                    id: proposedNote
                    visible:book.writing && book.startSlot>=0 &&
                            book.startSlot<book.topSlot+8 && book.startSlot+book.duration>book.topSlot
                    x:hours.axis+3; y:Math.max(0,hours.offset(book.startSlot))+1
                    width:parent.width-x
                    height:Math.max(0,Math.min(lanes.height,hours.offset(book.startSlot+book.duration))-y-1)
                    Rectangle {
                        anchors.fill:parent
                        color:book.collision ? "#19ba401e" : "#f7e1d1"
                        border.width:book.collision ? 0 : 2
                        border.color:book.rust
                        radius:3
                        Rectangle {
                            visible:!!book.collision
                            anchors.right:parent.right
                            width:4; height:parent.height
                            color:book.rust; radius:1
                        }
                    }
                    Ink {
                        visible:!book.collision
                        x:12; height:parent.height; width:parent.width-x-12
                        text:subject.displayText.trim() || "선택한 시간"
                        font.weight:Font.DemiBold; font.pixelSize:15
                        color:book.rust
                    }
                }
                Repeater {
                    model:8
                    delegate: Rectangle {
                        required property int index
                        readonly property var button: slots.itemAt(index)
                        visible:!!button && button.visualFocus
                        y:button ? button.y : 0; height:button ? button.height : 0
                        width:button && (button.occupied || button.picked) ? hours.axis-5 : lanes.width
                        border.width:2; border.color:book.rust
                        color:"transparent"
                    }
                }
                Stroke { width:parent.width; y:parent.height; color:"#bdb09a" }
                Ink {
                    y:parent.height+4
                    text:book.time(book.topSlot+8)
                    font.pixelSize:(book.topSlot%2 ? 14 : 16)
                    font.weight:Font.DemiBold
                    color:book.soft
                }
            }
        }

        Item {
            visible:!book.writing && !book.moving
            y:parent.height-52; height:35
            width:parent.width
            Press {
                id: undo
                text:"되돌리기"
                height:34; width:93
                visible:!book.pending && book.history.length>0
                pixels:13
                onClicked:book.back()
            }
            Ink {
                x:undo.visible ? 108 : hours.axis+3
                width:parent.width-x
                height:parent.height
                text:book.browsing ? book.pending+"일의 편집 내용이 남아 있어요."
                     : book.history.length ? "최근   ·   "+book.notice
                     : book.notice ? book.notice : book.day<book.today ? "지난 날은 열람만 할 수 있어요."
                     : "빈 시간을 누르면 일정을 쓸 수 있어요."
                font.pixelSize:14
                font.weight:undo.visible ? Font.Medium : Font.Normal
                color:undo.visible ? book.ink : book.soft
            }
        }
        Item {
            id: noteActions
            visible:book.writing
            y:parent.height-112
            width:parent.width
            height:112
            Press {
                visible:!!book.origin && !book.deleting
                y:46; width:66; height:44
                text:"삭제"; danger:true; quiet:true
                onClicked:book.deleting=true
            }
            Press {
                x:parent.width-273; y:46; height:44; width:88
                text:book.deleting ? "삭제 취소" : "취소"
                onClicked:book.deleting ? book.deleting=false : book.closeDraft()
            }
            Press {
                x:parent.width-175; y:46; height:44; width:175
                strong:true
                text:book.deleting ? "이 일정 삭제" : book.origin ? "일정 수정" : "한 번만 추가"
                enabled:book.deleting || book.canAdd
                onClicked:book.deleting ? book.removeNote() : book.applyNote()
            }
        }

        Item {
            id: shifts
            anchors.fill:parent
            visible:book.moving
            readonly property var anchorEvent: book.moving ? book.origin : null
            readonly property int timeY:book.shortPage ? 130 : 148
            readonly property int scopeY:timeY+(book.shortPage ? 94 : 103)
            readonly property int previewY:scopeY+(book.shortPage ? 94 : 110)
            readonly property int count:book.shifting.length
            readonly property int nextTime:anchorEvent ? anchorEvent.start+book.amount : 0
            readonly property int nudge:book.compact ? 59 : 66
            readonly property string delayText:book.amount ?
                                book.lengthText(Math.abs(book.amount))+(book.amount>0 ? " 늦춤" : " 앞당김") : "현재 시간"
            Sketch {
                anchors.right:parent.right
                y:14
                width:book.shortPage ? 145 : 170
                height:Math.round(width*139/218)
            }
            Ink {
                y:book.shortPage ? 18 : 26
                text:"시간 변경"
                font.pixelSize:15
                font.weight:Font.Bold
                color:book.rust
            }
            Display {
                y:book.shortPage ? 43 : 52
                text:book.reading
                font.pixelSize:book.compact ? 26 : 29
            }
            Ink {
                y:book.shortPage ? 88 : 102
                text:shifts.anchorEvent ? book.date(book.day)+"   ·   "+shifts.anchorEvent.place : ""
                font.pixelSize:14; color:book.soft
            }
            Stroke { width:parent.width; y:shifts.timeY-8; color:"#bcad95" }
            Item {
                y:shifts.timeY
                width:parent.width
                Ink {
                    text:book.day+"일 녹음 시간"
                    font.weight:Font.Bold; font.pixelSize:15
                }
                Ink {
                    anchors.right:parent.right
                    text:shifts.delayText
                    font.weight:Font.Medium
                    color:book.amount ? book.rust : book.soft
                    font.pixelSize:14
                }
                Repeater {
                    model:[-2,-1,1,2]
                    delegate: Press {
                        required property int index
                        required property int modelData
                        x:index<2 ? index*(width+5) : shifts.width-(4-index)*width-(3-index)*5
                        y:32; width:shifts.nudge; height:42
                        pixels:13
                        text:(modelData>0 ? "+" : "−")+book.lengthText(Math.abs(modelData))
                        enabled:book.stepAllowed(modelData)
                        onClicked:book.moveBy(modelData)
                    }
                }
                Ink {
                    x:2*shifts.nudge+6; y:32; height:42
                    width:parent.width-2*x
                    text:book.spanText(shifts.nextTime,2)
                    horizontalAlignment:Text.AlignHCenter
                    font.weight:Font.Bold
                    font.pixelSize:book.compact ? 20 : 22
                }
            }
            Item {
                y:shifts.scopeY
                width:parent.width
                Ink { text:"변경할 날"; font.pixelSize:15; font.weight:Font.Bold }
                Press {
                    id: oneKey
                    y:32; height:42
                    width:Math.round(shifts.width*.32)
                    text:book.day+"일만"
                    selected:!book.remaining
                    onClicked:book.remaining=false
                }
                Press {
                    x:oneKey.width+8; y:32; height:42
                    width:parent.width-x
                    visible:book.futureScope
                    text:book.day+"일부터 집 녹음 모두  ·  "+book.later.length+"건"
                    selected:book.remaining
                    onClicked:book.remaining=true
                }
                Ink {
                    visible:!book.futureScope
                    x:oneKey.width+22; y:32; height:42
                    text:shifts.anchorEvent && shifts.anchorEvent.place===book.studio
                        ? "따로 잡은 스튜디오 약속" : "마지막 집 녹음"
                    font.pixelSize:14; color:book.soft
                }
            }
            Item {
                id: preview
                y:shifts.previewY
                width:parent.width
                height:parent.height-y-110
                readonly property real lineHeight:(height-32)/6
                Ink {
                    text:"변경 "+shifts.count+"건"
                    color:shifts.count ? book.rust : book.ink
                    font.weight:Font.Bold; font.pixelSize:15
                }
                Ink {
                    anchors.right:parent.right
                    text:"그대로 "+(book.sessions.length-shifts.count)+"건"
                    color:book.soft; font.pixelSize:14
                }
                Repeater {
                    model:book.sessions.length
                    delegate: Item {
                        id: changeLine
                        required property int index
                        readonly property var e:book.sessions[index]
                        readonly property bool willMove:book.match(book.shifting,e)
                        readonly property bool invalid:willMove && !book.fits(e,book.amount)
                        readonly property bool problem:invalid || (willMove && !!book.overlaps(e.day,e.start+book.amount,e.span,e.uid))
                        readonly property int resultX:book.compact ? 205 : 230
                        width:preview.width
                        height:Math.round(preview.lineHeight)
                        y:32+Math.round(index*preview.lineHeight)
                        Rectangle {
                            x:-4; width:parent.width+8; height:parent.height
                            color:changeLine.problem ? "#f3d6c7" : changeLine.willMove ? "#f7eadb" : "transparent"
                        }
                        Stroke { width:parent.width; color:changeLine.index===0 ? "#b5a88f" : book.rule }
                        Ink {
                            height:parent.height; width:32
                            horizontalAlignment:Text.AlignRight
                            text:changeLine.e.day+"일"
                            font.pixelSize:14; font.weight:Font.DemiBold
                        }
                        Ink {
                            x:39; height:parent.height
                            text:book.weekday(changeLine.e.day)
                            color:book.soft; font.pixelSize:13
                        }
                        Ink {
                            x:book.compact ? 71 : 82
                            height:parent.height
                            text:book.clock(changeLine.e)
                            font.pixelSize:14
                            color:changeLine.willMove ? book.soft : book.ink
                            font.weight:Font.Medium
                        }
                        Ink {
                            visible:changeLine.willMove
                            x:changeLine.resultX-27
                            height:parent.height
                            text:"→"; font.pixelSize:16
                            color:book.rust
                        }
                        Ink {
                            x:changeLine.resultX
                            height:parent.height
                            text:changeLine.invalid ? "날짜 범위 밖" : changeLine.willMove ? book.spanText(changeLine.e.start+book.amount,2)
                                      : changeLine.e.day<book.today ? "그대로  ·  지난 녹음"
                                      : changeLine.e.place===book.studio ? "그대로  ·  소리숲 스튜디오"
                                      : "그대로  ·  집 녹음실"
                            font.pixelSize:changeLine.willMove ? 15 : 13
                            font.weight:changeLine.willMove ? Font.Bold : Font.Normal
                            color:changeLine.willMove ? book.ink : book.soft
                        }
                        Ink {
                            anchors.right:parent.right
                            anchors.rightMargin:4
                            height:parent.height
                            visible:changeLine.willMove
                            text:changeLine.invalid ? "조절 필요" : changeLine.problem ? "겹침" : "변경"
                            color:book.rust; font.weight:Font.DemiBold; font.pixelSize:13
                        }
                    }
                }
                Stroke { y:parent.height; width:parent.width }
            }
            Ink {
                y:parent.height-108; height:34; width:parent.width
                text:book.outside ? book.outside.day+"일을 벗어나지 않게 시간을 조절하세요."
                    : book.clash ? "시간 겹침   ·   "+book.clash.day+"일  "+book.clock(book.clash)+"   "+book.clash.name
                    : !book.amount ? "앞당기거나 늦출 시간을 선택하세요."
                    : (book.remaining ? "집 녹음 "+shifts.count+"건" : book.day+"일 녹음")+"   ·   "+shifts.delayText
                color:book.block || book.outside ? book.rust : book.soft
                font.pixelSize:14
                font.weight:book.block || book.outside ? Font.Bold : Font.Normal
            }
            Press {
                x:parent.width-273; y:parent.height-66
                width:88; height:44
                text:"취소"
                onClicked:book.closeDraft()
            }
            Press {
                x:parent.width-175; y:parent.height-66
                width:175; height:44
                text:!shifts.count ? "시간 변경" : "녹음 "+shifts.count+"건 변경"
                enabled:!!book.amount && !book.block && book.shiftPossible(book.amount)
                strong:true
                onClicked:book.applyMove()
            }
        }
    }
}

