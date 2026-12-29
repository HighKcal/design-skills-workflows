import QtQuick
import QtQuick.Controls

Window {
    id: app
    visible: true
    title: "한 칸의 도시 — 무대 진행"
    width: 1120
    height: 720
    minimumWidth: 1120
    minimumHeight: 720
    color: "#f5f6f9"
    onClosing: stageOutput.close()

    readonly property var list: [
        { name: "이현", org: "모퉁이책방", note: "사회 · 시작 인사" },
        { name: "서도윤", org: "낮은담 건축사사무소", note: "발표 · 핀 마이크" },
        { name: "문가람", org: "돌계단 극장", note: "발표 · 영상 먼저" },
        { name: "서도연", org: "골목문화연구소", note: "발표 · 원격 연결" },
        { name: "한여름", org: "사이정원", note: "대화 · 의자 추가" }
    ]

    // 명단과 미완성 원고, 무대에 고정된 한 장을 독립적으로 교체한다.
    property var roster: list.slice()
    property var drafts: list.slice()
    property var live: ({ row: 0, name: list[0].name, org: list[0].org })
    property int cue: 1
    property bool covered: false
    readonly property string who: nameField.text.trim()
    readonly property string where: orgField.text.trim()
    readonly property bool composing: nameField.inputMethodComposing || orgField.inputMethodComposing
                                      || nameField.preeditText.length > 0 || orgField.preeditText.length > 0
    readonly property bool changed: nameField.text !== roster[cue].name || orgField.text !== roster[cue].org
    readonly property bool isLive: cue === live.row && who === live.name && where === live.org
    readonly property string nameProblem: problem(who, true)
    readonly property string orgProblem: problem(where, false)
    readonly property bool valid: !composing && !nameProblem && !orgProblem
    readonly property bool ready: !covered && valid && !isLive

    function problem(value, isName) {
        if (!value.replace(/[\s\u00ad\u034f\u061c\u115f\u1160\u180e\u200b-\u200f\u202a-\u202e\u2060-\u206f\u2800\u3164\ufeff\uffa0]/g, ""))
            return isName ? "이름을 입력해 주세요." : "소속을 입력해 주세요."
        if (/[\r\n\u2028\u2029]/.test(value))
            return isName ? "이름을 한 줄로 입력해 주세요." : "소속을 한 줄로 입력해 주세요."
        if (value.length > (isName ? 15 : 36))
            return isName ? "이름은 15자 이내로 줄여 주세요." : "소속은 36자 이내로 줄여 주세요."
        return ""
    }
    function keep() {
        let next = drafts.slice()
        next[cue] = { name: nameField.text, org: orgField.text }
        drafts = next
        notice.stop()
    }
    function pick(row) {
        if (composing || row < 0 || row >= list.length) return
        desk.forceActiveFocus()
        cue = row
        nameField.text = drafts[row].name
        orgField.text = drafts[row].org
        notice.stop()
    }
    function undo() {
        if (composing) return
        desk.forceActiveFocus()
        nameField.text = roster[cue].name
        orgField.text = roster[cue].org
        keep()
    }
    function take() {
        if (!ready) return
        const row = cue
        const page = { row: row, name: who, org: where }
        const record = { name: page.name, org: page.org }
        let saved = roster.slice()
        let pending = drafts.slice()
        saved[row] = record
        pending[row] = record
        roster = saved
        drafts = pending
        live = page
        pick(Math.min(row + 1, list.length - 1))
        notice.restart()
    }
    function mask() {
        covered = !covered
        notice.stop()
    }
    Timer { id: notice; interval: 750 }
    Shortcut {
        sequence: "F2"
        autoRepeat: false
        onActivated: {
            if (app.composing) return
            nameField.forceActiveFocus()
            nameField.selectAll()
        }
    }
    Shortcut { sequence: "F5"; autoRepeat: false; onActivated: app.take() }
    Shortcut { sequence: "F8"; autoRepeat: false; onActivated: app.mask() }
    Shortcut { sequence: "Ctrl+1"; autoRepeat: false; onActivated: app.pick(0) }
    Shortcut { sequence: "Ctrl+2"; autoRepeat: false; onActivated: app.pick(1) }
    Shortcut { sequence: "Ctrl+3"; autoRepeat: false; onActivated: app.pick(2) }
    Shortcut { sequence: "Ctrl+4"; autoRepeat: false; onActivated: app.pick(3) }
    Shortcut { sequence: "Ctrl+5"; autoRepeat: false; onActivated: app.pick(4) }

    component Type: Text {
        font.family: "Noto Sans CJK KR"
        font.pixelSize: 15
        font.weight: Font.Medium
        color: "#15223b"
        verticalAlignment: Text.AlignVCenter
        textFormat: Text.PlainText
        renderType: Text.NativeRendering
    }

    // 해와 층계, 아치가 한 칸에 놓인 행사 인장.
    component Stamp: Canvas {
        antialiasing: true
        onPaint: {
            let c = getContext("2d")
            c.reset()
            c.scale(width / 48, height / 48)
            c.fillStyle = "#153484"
            c.beginPath()
            c.moveTo(0,48)
            c.lineTo(0,32)
            c.lineTo(9,32)
            c.lineTo(9,24)
            c.lineTo(18,24)
            c.lineTo(18,15)
            c.arc(33,15,15,Math.PI,2*Math.PI)
            c.lineTo(48,48)
            c.lineTo(39,48)
            c.lineTo(39,23)
            c.arc(33,23,6,0,Math.PI,true)
            c.lineTo(27,48)
            c.closePath()
            c.fill()
            c.fillStyle = "#fa5330"
            c.beginPath()
            c.arc(7.5,10,7.5,0,2*Math.PI)
            c.fill()
        }
    }

    component Alley: Canvas {
        width: 960
        height: 540
        antialiasing: true
        onPaint: {
            const c = getContext("2d")
            c.reset()
            const ink = "#10234b", blue = "#183e9b", light = "#75abd5", haze = "#bad8de"
            const milk = "#fff5d8", cream = "#ffebbb", peach = "#ffcb85"
            const red = "#fa5430", deep = "#bc3525", sun = "#ff6036"
            const leaf = "#126958", lime = "#5f9b58"
            function rect(x,y,w,h,col) {
                c.fillStyle = col
                c.fillRect(x,y,w,h)
            }
            function path(p) {
                c.beginPath()
                c.moveTo(p[0],p[1])
                for (let i=2; i < p.length; i+=2) c.lineTo(p[i],p[i+1])
            }
            function poly(p,col) {
                path(p)
                c.closePath()
                c.fillStyle = col
                c.fill()
            }
            function wire(p,col,w) {
                path(p)
                c.lineCap = "round"
                c.lineJoin = "round"
                c.lineWidth = w
                c.strokeStyle = col
                c.stroke()
            }
            function round(x,y,r,col) {
                c.beginPath()
                c.arc(x,y,r,0,Math.PI*2)
                c.fillStyle = col
                c.fill()
            }
            function curve(p,col,w) {
                c.beginPath()
                c.moveTo(p[0],p[1])
                c.bezierCurveTo(p[2],p[3],p[4],p[5],p[6],p[7])
                c.lineWidth = w
                c.lineCap = "round"
                c.strokeStyle = col
                c.stroke()
            }
            function ellipse(x,y,rx,ry,angle,col) {
                c.save()
                c.translate(x,y)
                c.rotate(angle)
                c.scale(rx,ry)
                round(0,0,1,col)
                c.restore()
            }
            function shade(edge,x,y,w,h,col) {
                c.save()
                path(edge)
                c.clip()
                for (let j=0; j < h; j+=5)
                    for (let i=(j % 10 ? 2.5 : 0); i < w; i+=5)
                        round(x+i,y+j,0.9,col)
                c.restore()
            }
            function sprig(x,y,s,base,tip) {
                c.save()
                c.translate(x,y)
                c.scale(s,s)
                for (let i=0; i<7; ++i) {
                    const a = (i-3)*0.38, v = 22 - Math.abs(i-3)*3 + (i%2)*6
                    const dx = Math.sin(a)*v, dy = -Math.cos(a)*v
                    wire([0,0,dx,dy],base,1.9)
                    ellipse(dx,dy,4.5,v*0.52,a,i%2 ? tip : base)
                }
                c.restore()
            }
            function pot(x,y,s,base,tip,col) {
                sprig(x,y-16*s,s,base,tip)
                c.save()
                c.translate(x,y)
                c.scale(s,s)
                poly([-12,-15,12,-15,9,0,-9,0],col)
                poly([4,-15,12,-15,9,0,3,0],ink)
                rect(-13,-18,26,4,col)
                c.restore()
            }

            // 노을과 멀리 보이는 옥상들
            round(699,179,126,sun)
            c.save()
            c.clip()
            shade([571,197,829,197,821,303,596,303],574,198,239,98,"#ff9260")
            c.restore()
            poly([509,373,543,337,543,307,564,307,564,274,589,274,589,263,610,263,610,231,658,219,692,219,692,405,509,405],haze)
            poly([544,373,544,310,593,292,612,298,612,396],light)
            poly([566,279,566,258,581,253,581,273],light)
            rect(577,312,16,31,blue)
            rect(552,322,9,19,blue)
            poly([586,287,586,244,636,224,670,232,670,383,586,384],light)
            poly([586,244,636,224,636,382,586,384],cream)
            wire([582,245,636,223,673,232],blue,3)
            for (let j=0; j<3; ++j) {
                const x = 593+j*15, y=254-j*5
                poly([x,y,x+9,y-3,x+9,y+20,x,y+22],blue)
                wire([x+4,y,x+4,y+20],milk,1)
            }
            poly([573,296,655,273,652,281,573,302],blue)
            poly([587,298,638,285,638,308,587,309],peach)
            wire([586,291,586,278,635,263],blue,1.7)
            for (let j=0; j<6; ++j) wire([596+j*8,276-j*2.5,596+j*8,288-j*2.5],blue,1.1)
            poly([624,253,625,220,651,208,655,253],blue)
            rect(598,215,6,24,blue)
            rect(596,213,10,3,blue)
            rect(628,170,4,62,ink)
            wire([613,182,647,169],ink,3)
            wire([615,192,648,180],ink,2)
            for (let j=0; j<4; ++j) {
                rect(615+9*j,174-3.4*j,3,7,ink)
                round(616+9*j,174-3.4*j,2.2,ink)
            }
            curve([616,175,669,144,756,162,976,-12],ink,1.5)
            curve([631,185,712,166,805,129,979,22],ink,1.5)
            curve([641,167,711,167,880,116,982,87],ink,1.7)
            curve([624,179,584,216,567,238,558,307],blue,1.25)
            for (let j=0; j<3; ++j) {
                c.save()
                c.translate([539,553,509][j],[116,94,107][j])
                c.rotate([-0.34,0.14,-0.08][j])
                const a = [1.02,0.72,0.52][j]
                c.scale(a,a)
                poly([-15,-6,-6,-5,0,-1,7,-7,16,-9,7,-4,0,4,-7,-2],ink)
                c.restore()
            }

            // 골목 끝 낮은 담과 그 너머 느티나무
            poly([553,354,634,313,708,313,710,422,544,419],blue)
            for (let j=0; j<25; ++j) {
                const x=567+Math.sin(j*14)*26 + j*3.7
                const y=346+Math.cos(j*31)*20-j*2
                round(x,y,9+j%7,j%3 ? leaf : lime)
            }
            wire([591,370,596,335,612,318],ink,4)
            wire([594,350,578,328],ink,2.5)
            wire([595,346,620,332],ink,2.3)
            poly([531,384,633,346,696,344,708,429,531,436],cream)
            poly([528,383,632,345,699,343,699,349,632,351,528,389],blue)
            poly([631,350,698,349,698,410,631,398],light)
            for (let j=0; j<6; ++j) rect(640+j*9,357,5,9,blue)
            poly([511,408,594,381,694,383,759,509,958,547,454,551],peach)

            // 계단의 디딤판과 챌면
            poly([452,540,565,397,623,383,650,384,729,540],milk)
            function step(n) {
                const t=n/9, f=t*(0.6+0.4*t)
                return [583-155*f,390+155*f,646+17*f,390+155*f]
            }
            for (let j=0; j<9; ++j) {
                const a=step(j), b=step(j+1)
                const rise = (b[1]-a[1])*0.69
                poly([a[0],a[1],a[2],a[3],a[2],a[3]+rise,a[0],a[1]+rise],blue)
                poly([a[0],a[1]+rise,a[2],a[3]+rise,b[2],b[3],b[0],b[1]],cream)
                poly([a[0],a[1],a[0]+20+j*3,a[1],a[0]+19+j*3,a[1]+rise,a[0],a[1]+rise],ink)
            }
            poly([366,540,552,382,584,389,454,540],peach)
            poly([352,540,548,377,559,377,579,388,419,540],cream)
            poly([397,540,566,382,578,386,431,540],red)
            poly([424,540,578,386,583,388,449,540],deep)
            wire([421,500,421,464,559,359,559,384],blue,5)
            wire([386,526,386,491,421,464],blue,5)
            wire([482,418,482,450],blue,4.5)
            wire([531,382,531,409],blue,3.5)
            wire([559,359,589,359,589,388],blue,3)
            poly([646,392,698,392,883,500,973,461,973,549,660,549],cream)
            poly([660,412,772,448,940,471,960,536,701,540],light)
            poly([645,393,663,398,705,540,657,540],red)
            poly([643,397,658,407,681,540,656,540],deep)

            // 모서리 가게. 각 면에서 너비와 높이의 비율로 창호를 잡는다.
            function front(u,v) { return [674+176*u,213-113*u+(187+198*u)*v] }
            function side(u,v) { return [850+160*u,100+53*u+(385-96*u)*v] }
            function panel(map,a,b,d,e,col) {
                poly(map(a,b).concat(map(d,b),map(d,e),map(a,e)),col)
            }
            function edge(map,a,b,d,e,col,w) {
                wire(map(a,b).concat(map(d,e)),col,w)
            }
            panel(side,0,0,1,1,blue)
            panel(front,0,0,1,1,peach)
            panel(front,0,0,1,0.49,milk)
            panel(front,0,0,1,0.06,peach)
            poly([850,100,870,107,867,482,850,486],ink)
            panel(side,0.09,0.09,0.99,0.45,ink)
            panel(side,0.13,0.11,0.98,0.43,light)
            for (let j=0; j<4; ++j) {
                const u=0.14+0.19*j
                panel(side,u,0.12,u+0.16,0.42,ink)
                panel(side,u+0.035,0.13,u+0.16,0.4,j%2 ? light : blue)
                panel(side,u+0.05,0.13,u+0.073,0.3,j%2 ? cream : peach)
            }
            panel(side,0.12,0.21,0.98,0.224,ink)
            panel(side,0,0.46,1,0.54,ink)
            panel(side,0.12,0.59,0.95,0.97,ink)
            panel(side,0.17,0.61,0.94,0.9,blue)
            for (let j=0; j<3; ++j) {
                const u = 0.19+j*0.18
                panel(side,u,0.61,u+0.145,0.90,ink)
                panel(side,u+0.023,0.61,u+0.145,0.754,light)
                panel(side,u+0.023,0.61,u+0.086,0.754,cream)
            }
            panel(side,0.15,0.73,0.84,0.75,ink)
            panel(side,0,0.97,1,1,ink)

            // 옥상 난간과 안테나
            wire([689,207,689,177,849,67,990,116],ink,4)
            wire([689,190,849,83,990,131],ink,2.2)
            for (let j=0; j<=9; ++j) {
                const f=j/9
                wire([689+160*f,177-110*f,689+160*f,207-106*f],ink,j===9?4:2.2)
            }
            for (let j=1; j<=6; ++j) wire([849+j*21,67+j*7.3,849+j*21,103+j*7.1],ink,2.6)
            wire([906,116,906,11],ink,3)
            wire([882,37,935,17],ink,2.7)
            wire([887,49,930,33],ink,2.7)
            wire([895,111,906,73,935,131],ink,2.5)
            sprig(795,132,1.28,leaf,lime)
            sprig(764,149,1.05,leaf,blue)
            sprig(738,171,0.82,leaf,lime)
            poly([663,211,849,89,975,130,975,145,849,106,663,222],ink)
            poly([663,209,849,87,849,98,663,218],red)
            poly([849,87,976,128,976,139,849,98],deep)

            // 이층 창과 볕 받는 베란다
            for (let j=0; j<3; ++j) {
                const u=0.067+j*0.315, d=u+0.243
                panel(front,u-0.015,0.12,d+0.015,0.454,peach)
                panel(front,u,0.108,d,0.442,ink)
                panel(front,u+0.023,0.118,d-0.025,0.423,blue)
                panel(front,u+0.027,0.126,d-0.035,0.319,light)
                panel(front,u+0.027,0.126,u+0.068,0.319,milk)
                panel(front,u+0.105,0.11,u+0.129,0.435,ink)
                panel(front,u,0.214,d,0.23,ink)
                panel(front,u,0.321,d,0.335,ink)
                poly(front(u+0.065,0.126).concat(front(d-0.022,0.126),front(d-0.022,0.296)),blue)
            }
            poly([661,291,823,257,868,268,876,288,674,314],ink)
            poly([661,291,824,258,824,278,661,302],milk)
            poly([824,258,864,270,864,287,824,278],light)
            pot(714,278,0.85,leaf,lime,red)
            pot(757,269,0.94,leaf,blue,red)
            pot(800,261,1.48,leaf,lime,red)
            wire([661,291,661,268,825,222,862,239,862,271],ink,4)
            wire([663,281,825,238,862,254],ink,2)
            for (let j=0; j<=11; ++j) {
                const f=j/11
                wire([661+164*f,268-46*f,661+164*f,292-33*f],ink,j===11 ? 4 : 2.4)
            }
            wire([847,232,847,265],ink,3)
            wire([660,292,825,258,866,270],ink,3)
            poly([674,305,824,280,850,289,850,302,674,324],red)

            // 책방 진열장
            panel(front,0.029,0.56,0.972,0.97,ink)
            panel(front,0.052,0.577,0.32,1,red)
            panel(front,0.079,0.602,0.29,0.86,ink)
            panel(front,0.102,0.636,0.267,0.848,light)
            panel(front,0.099,0.683,0.26,0.715,blue)
            panel(front,0.09,0.89,0.288,0.965,deep)
            round(726,386,3.9,cream)
            panel(front,0.355,0.566,0.946,0.909,blue)
            panel(front,0.386,0.588,0.923,0.89,ink)
            for (let j=0; j<3; ++j) {
                const v=0.756+j*0.061
                panel(front,0.435,v,0.908,v+0.012,peach)
                for (let k=0; k<13; ++k) {
                    const u=0.442+k*0.035
                    const colors=[red,cream,light,blue,peach]
                    panel(front,u,v-0.028-((k*7+j*5)%4)*0.005,u+0.023,v,colors[(k+3*j)%5])
                }
            }
            wire([785,326,785,345],peach,2)
            round(785,353,6.6,cream)
            poly([772,352,780,343,790,343,800,352],red)
            poly([745,330,768,333,738,410,738,351],"#613f87bf")
            panel(front,0.404,0.66,0.94,0.675,blue)
            panel(front,0.642,0.575,0.67,0.909,blue)
            panel(front,0.355,0.914,0.946,0.963,blue)
            panel(front,0.335,0.914,0.966,0.925,red)
            poly([672,397,729,423,720,430,664,403],milk)
            poly([664,403,720,430,720,438,664,410],blue)
            poly([664,410,720,438,715,445,656,415],milk)
            poly([656,415,715,445,715,454,656,422],ink)

            // 줄무늬 차양과 작은 돌출 간판
            poly([640,325,817,325,851,302,849,324,814,339,642,337],ink)
            for (let j=0; j<11; ++j) {
                const u=j/11, v=(j+1)/11
                const a=669+u*184, b=669+v*184
                const d=641+u*175, e=641+v*175
                const y=323+4*u, h=323+4*v
                poly([a,305-u*10,b+0.65,305-v*10,e+0.8,h,d,y],j%2 ? milk : red)
                poly([d,y,e+0.5,h,e+0.5,h+10+u*5,(d+e)/2,y+14+u*5,d,y+10+u*5],j%2 ? peach : deep)
            }
            poly([816,327,853,295,853,315,816,341],deep)
            wire([680,289,622,282,622,291],ink,4)
            wire([677,305,654,286],ink,3.5)
            wire([644,286,644,292],ink,2.5)
            poly([609,287,650,291,650,331,609,327],ink)
            poly([606,284,646,288,646,327,606,323],red)
            poly([614,297,622,298,625,301,625,316,622,313,614,312],milk)
            poly([627,301,632,299,639,299,639,314,632,314,627,317],milk)

            // 해가 내려앉은 길, 화분과 고양이
            poly([706,443,850,484,970,451,970,540,896,540],blue)
            poly([671,464,802,514,966,493,966,540,850,540],ink)
            poly([666,474,784,536,795,536,671,471],milk)
            wire([786,456,894,501],ink,3)
            wire([847,491,824,506],blue,2)
            pot(716,461,1.22,leaf,lime,red)
            pot(740,469,0.73,leaf,blue,peach)
            pot(873,486,1.4,leaf,lime,red)
            pot(937,516,2.55,leaf,lime,red)
            round(906,431,5.1,red)
            round(930,409,6.6,red)
            round(954,417,5.8,red)
            ellipse(593,480,40,4,0,ink)
            curve([585,476,555,482,554,453,542,463],ink,7.5)
            ellipse(591,461,16,19,-0.19,ink)
            ellipse(601,453,10,24,0.1,ink)
            ellipse(604,433,13,11,-0.1,ink)
            poly([592,432,592,417,601,426,611,424,617,416,616,434],ink)
            round(603,432,1.75,peach)
            round(612,431,1.75,peach)
            wire([605,454,607,477,611,477],ink,5)
            wire([600,461,602,477],cream,1.5)
        }
    }

    component Poster: Rectangle {
        id: card
        width: 960
        height: 540
        color: "#fff5d8"
        clip: true
        required property string person
        required property string affiliation
        function lines(value,limit) {
            if (value.length <= limit) return value
            let middle = Math.floor(value.length / 2)
            for (let n=0; n<=Math.round(value.length/7); ++n) {
                if (value[middle+n] === " ") { middle += n; break }
                if (value[middle-n] === " ") { middle -= n; break }
            }
            if ((value.charCodeAt(middle) & 0xfc00) === 0xdc00) middle++
            return value.substring(0,middle).trim() + "\n" + value.substring(middle).trim()
        }
        Alley {}
        Stamp { x: 58; y: 52; width: 48; height: 48 }
        Type {
            x: 122; y: 42; height: 68
            text: "한 칸의 도시"
            font.pixelSize: 34
            font.weight: Font.Black
            font.letterSpacing: -1
            color: "#10234b"
        }
        Type {
            x: 48; y: card.affiliation.length > 13 ? 105 : 119
            width: 478; height: 249
            text: card.lines(card.person,8)
            font.pixelSize: text.length <= 2 ? 178 : text.length > 8 ? 76 : 163
            font.weight: Font.Black
            font.letterSpacing: text.length <= 4 ? -6.5 : -1.2
            fontSizeMode: Text.HorizontalFit
            minimumPixelSize: 20
            color: "#10234b"
        }
        Type {
            x: 56; y: 336; width: card.affiliation.length > 13 ? 390 : 415; height: 98
            text: card.lines(card.affiliation,13)
            font.pixelSize: card.affiliation.length > 13 ? 35 : 46
            font.weight: Font.Bold
            font.letterSpacing: -1.2
            fontSizeMode: Text.HorizontalFit
            minimumPixelSize: 16
            color: "#153484"
        }
    }

    Window {
        id: stageOutput
        transientParent: null
        title: "한 칸의 도시"
        width: 960; minimumWidth: 960; maximumWidth: 960
        height: 540; minimumHeight: 540; maximumHeight: 540
        color: "black"
        visible: true
        Poster {
            person: app.live.name
            affiliation: app.live.org
        }
        Rectangle { anchors.fill: parent; visible: app.covered; color: "#000000" }
    }

    component Glyph: Canvas {
        id: glyph
        width: 20
        height: 20
        property string kind
        property color tint: "#15223b"
        antialiasing: true
        onKindChanged: requestPaint()
        onTintChanged: requestPaint()
        onPaint: {
            const c=getContext("2d")
            c.reset()
            c.scale(width/24,height/24)
            c.strokeStyle=tint
            c.fillStyle=tint
            c.lineWidth=2
            c.lineCap="round"
            c.lineJoin="round"
            function draw(p) {
                c.beginPath()
                c.moveTo(p[0],p[1])
                for (let i=2; i<p.length; i+=2) c.lineTo(p[i],p[i+1])
                c.stroke()
            }
            function dot(x,y,r) {
                c.beginPath()
                c.arc(x,y,r,0,2*Math.PI)
                c.fill()
            }
            if (kind === "hide" || kind === "show") {
                c.beginPath()
                c.moveTo(1.6,12)
                c.bezierCurveTo(7,-0.2,17,-0.2,22.4,12)
                c.bezierCurveTo(17,24.2,7,24.2,1.6,12)
                c.stroke()
                dot(12,12,3.3)
                if (kind === "hide") {
                    c.globalCompositeOperation="destination-out"
                    c.lineWidth=5.5
                    draw([3,2,21,22])
                    c.globalCompositeOperation="source-over"
                    c.lineWidth=2.1
                    draw([3,2,21,22])
                }
            } else if (kind === "send") {
                draw([3,12,21,12])
                draw([13,4,21,12,13,20])
            } else if (kind === "undo") {
                draw([8,3,3,8,8,13])
                c.beginPath()
                c.moveTo(3,8)
                c.lineTo(15,8)
                c.bezierCurveTo(23.5,8,23.5,20,15,20)
                c.lineTo(9,20)
                c.stroke()
            } else if (kind === "memo") {
                draw([4,3,20,3,20,15,14,21,4,21,4,3])
                draw([14,21,14,15,20,15])
                draw([8,8,16,8])
                draw([8,12,12,12])
            } else if (kind === "pencil") {
                draw([3,21,8,20,21,7,17,3,4,16,3,21])
                draw([14,6,18,10])
            } else if (kind === "lock") {
                c.strokeRect(4,10,16,11)
                c.beginPath()
                c.moveTo(7,10)
                c.lineTo(7,7)
                c.arc(12,7,5,Math.PI,2*Math.PI)
                c.lineTo(17,10)
                c.stroke()
                dot(12,15,1.6)
            } else if (kind === "ok") {
                draw([3,12,9,18,21,6])
            } else if (kind === "next") {
                draw([4,5,11,12,4,19])
                draw([12,5,19,12,12,19])
            } else {
                c.beginPath()
                c.arc(12,12,9.6,0,Math.PI*2)
                c.stroke()
                draw([12,7,12,12.5])
                dot(12,16.5,1.2)
            }
        }
    }
    component KeyCap: Rectangle {
        property string shortcut
        property color stroke: "#71ffffff"
        property color caption: "white"
        implicitHeight: 25
        implicitWidth: Math.max(33,keyText.implicitWidth+12)
        radius: 5
        color: "transparent"
        border.color: stroke
        Type {
            id: keyText
            anchors.centerIn: parent
            text: parent.shortcut
            font.pixelSize: 13
            font.weight: Font.Bold
            color: parent.caption
        }
    }

    component Command: AbstractButton {
        id: cmd
        required property string shortcutLabel
        required property string symbol
        property bool major: false
        property bool restore: false
        focusPolicy: Qt.TabFocus
        hoverEnabled: true
        Accessible.name: text + " " + shortcutLabel
        Keys.onReturnPressed: event => { if (!event.isAutoRepeat) click() }
        background: Rectangle {
            radius: 9
            color: !cmd.enabled ? "#dce1e9" :
                   cmd.restore ? (cmd.down ? "#edaa34" : cmd.hovered ? "#ffd985" : "#ffca60") :
                   cmd.major ? (cmd.down ? "#14369e" : cmd.hovered ? "#1642cc" : "#234fe1") :
                   cmd.down ? "#071023" : cmd.hovered ? "#33425f" : "#18243b"
            border.width: cmd.visualFocus ? 3 : 0
            border.color: "#55bdfd"
        }
        contentItem: Item {
            Row {
                anchors.centerIn: parent
                spacing: cmd.major ? 14 : 10
                readonly property color fg: !cmd.enabled ? "#79859b" : cmd.restore ? "#1b263d" : "#ffffff"
                Glyph {
                    anchors.verticalCenter: parent.verticalCenter
                    width: cmd.major ? 24 : 20
                    height: width
                    kind: cmd.symbol
                    tint: parent.fg
                }
                Type {
                    anchors.verticalCenter: parent.verticalCenter
                    text: cmd.text
                    font.pixelSize: cmd.major ? 20 : 16
                    font.weight: Font.Bold
                    color: parent.fg
                }
                KeyCap {
                    anchors.verticalCenter: parent.verticalCenter
                    shortcut: cmd.shortcutLabel
                    caption: parent.fg
                    stroke: !cmd.enabled || cmd.restore ? "#5518243b" : "#75ffffff"
                }
            }
        }
    }

    readonly property real wide: Math.max(0,Math.min(1,(width-1120)/240))
    readonly property real tall: Math.max(0,Math.min(1,(height-720)/100))
    readonly property int head: 78 + 8*tall
    readonly property int sideWidth: 304 + 46*wide
    readonly property int pad: 28 + 8*wide
    readonly property int separation: 22 + 4*wide
    readonly property int upper: 60 + 8*tall
    readonly property int lower: 62 + 6*tall
    readonly property int slideWidth: Math.floor(Math.min((width-sideWidth-2*pad-separation)/2,
                                                          (height-head-upper-lower-266)*16/9))
    readonly property int slideHeight: Math.floor(slideWidth*9/16)
    readonly property color azure: "#224edc"
    readonly property color muted: "#5f6e84"
    readonly property color danger: "#bf381f"

    component Display: Item {
        id: display
        required property bool current
        readonly property bool black: current && app.covered
        readonly property string person: current ? app.live.name : app.who
        readonly property string affiliation: current ? app.live.org : app.where
        width: app.slideWidth
        height: app.upper+app.slideHeight+app.lower
        Rectangle {
            x: 1; y: Math.round((app.upper-height)/2)
            width: 12; height: 12; radius: 6
            color: display.black ? "#ffc662" : display.current ? "#ff795d" : "#6d9dff"
        }
        Type {
            x: 24; height: app.upper
            text: display.black ? "무대 가림 중" : display.current ? "현재 무대" : "준비 화면"
            font.weight: Font.Bold
            font.pixelSize: 19
            color: display.black ? "#ffd184" : "#ffffff"
        }
        Type {
            anchors.right: parent.right
            height: app.upper
            text: "0" + (1 + (display.current ? app.live.row : app.cue))
            font.pixelSize: 16
            font.weight: Font.Bold
            color: "#acbbd3"
        }
        Rectangle {
            id: shot
            y: app.upper
            width: parent.width; height: app.slideHeight
            color: display.black ? "#000000" : "#fff5d8"
            clip: true
            Poster {
                visible: !display.black
                scale: shot.width/960
                transformOrigin: Item.TopLeft
                person: !display.current && app.nameProblem ? "" : display.person
                affiliation: !display.current && app.orgProblem ? "" : display.affiliation
            }
        }
        Item {
            id: legend
            anchors.top: shot.bottom
            width: parent.width; height: app.lower
            clip: true
            readonly property bool stacked: display.person.length*19 + display.affiliation.length*16
                                            + (display.black ? 65 : 13) > width
            readonly property int line: stacked ? Math.round(height/2) : height
            Type {
                id: restoreLabel
                visible: display.black
                color: "#ffcb6c"
                text: "복귀"
                font.pixelSize: 16
                font.weight: Font.Bold
                y: legend.stacked ? 3 : 0
                height: legend.line
            }
            Type {
                id: captionName
                x: display.black ? restoreLabel.width + 12 : 0
                y: legend.stacked ? 3 : 0
                height: legend.line
                width: legend.stacked ? parent.width-x : Math.min(implicitWidth, parent.width*0.37)
                fontSizeMode: Text.HorizontalFit
                minimumPixelSize: 13
                text: display.person || "이름 미입력"
                font.weight: Font.Bold
                font.pixelSize: 19
                elide: Text.ElideRight
                color: "white"
            }
            Type {
                x: legend.stacked ? 0 : captionName.x + captionName.width + 13
                y: legend.stacked ? legend.line - 3 : 0
                width: parent.width - x
                height: legend.line
                text: display.affiliation || "소속 미입력"
                elide: Text.ElideRight
                font.pixelSize: legend.stacked ? 15 : 16
                fontSizeMode: Text.HorizontalFit
                minimumPixelSize: 10
                color: "#c2cde0"
            }
        }
    }

    component Editor: TextField {
        id: field
        required property string caption
        required property string issue
        selectByMouse: true
        leftPadding: 16
        rightPadding: 16
        font.family: "Noto Sans CJK KR"
        font.weight: Font.Medium
        font.pixelSize: 19
        color: "#13223d"
        selectionColor: app.azure
        selectedTextColor: "white"
        placeholderText: caption + " 입력"
        placeholderTextColor: "#8895a9"
        Accessible.name: caption
        background: Rectangle {
            radius: 8
            color: "white"
            border.width: field.activeFocus || (field.issue && !app.composing) ? 2 : 1
            border.color: field.issue && !app.composing ? app.danger : field.activeFocus ? app.azure :
                          field.hovered ? "#7e8eaa" : "#b8c2d1"
        }
        Type {
            anchors.left: parent.left
            anchors.bottom: parent.top
            anchors.bottomMargin: 8
            text: field.caption
            font.weight: Font.Bold
            color: field.issue && !app.composing ? app.danger : "#485a76"
        }
        onTextEdited: app.keep()
    }

    Item {
        id: desk
        anchors.fill: parent
        focus: true
        Keys.onPressed: event => {
            if (nameField.activeFocus || orgField.activeFocus || app.composing) return
            if (event.key === Qt.Key_Down || event.key === Qt.Key_Up) {
                app.pick(app.cue + (event.key === Qt.Key_Down ? 1 : -1))
                event.accepted = true
            }
        }

        Rectangle {
            width: parent.width
            height: app.head
            color: "white"
            Stamp {
                id: mast
                x: app.pad
                anchors.verticalCenter: parent.verticalCenter
                width: 39; height: 39
            }
            Type {
                id: eventTitle
                anchors.left: mast.right
                anchors.leftMargin: 13
                height: parent.height
                text: "한 칸의 도시"
                font.pixelSize: 24
                font.weight: Font.Black
                font.letterSpacing: -0.6
            }
            Rectangle {
                id: divider
                anchors.verticalCenter: parent.verticalCenter
                anchors.left: eventTitle.right
                anchors.leftMargin: 22
                width: 1; height: 23
                color: "#d0d7e1"
            }
            Type {
                anchors.left: divider.right
                anchors.leftMargin: 22
                height: parent.height
                text: "무대 진행"
                color: app.muted
                font.pixelSize: 18
            }
            Command {
                anchors.right: parent.right
                anchors.rightMargin: app.pad
                anchors.verticalCenter: parent.verticalCenter
                width: 196; height: 46
                text: app.covered ? "가림 해제" : "무대 가리기"
                symbol: app.covered ? "show" : "hide"
                restore: app.covered
                shortcutLabel: "F8"
                onClicked: app.mask()
            }
            Rectangle {
                anchors.bottom: parent.bottom
                width: parent.width; height: 1
                color: "#dfe3ea"
            }
        }

        Rectangle {
            id: lineup
            y: app.head
            width: app.sideWidth
            height: parent.height-y
            color: "white"
            readonly property int heading: 68 + 6*app.tall
            readonly property real slot: (height-heading-16)/5
            Rectangle {
                anchors.right: parent.right
                width: 1; height: parent.height
                color: "#dfe3ea"
            }
            Type {
                x: app.pad; height: lineup.heading
                font.pixelSize: 19
                font.weight: Font.Bold
                text: "출연 순서"
            }
            KeyCap {
                anchors.right: parent.right
                anchors.rightMargin: app.pad
                y: Math.round((lineup.heading-height)/2)
                shortcut: "Ctrl + 1–5"
                caption: "#596985"
                stroke: "#d0d7e1"
            }

            Repeater {
                model: app.list.length
                delegate: AbstractButton {
                    id: guest
                    required property int index
                    readonly property bool selected: app.cue === index
                    readonly property bool here: app.live.row === index
                    readonly property var person: app.roster[index]
                    readonly property bool edited: app.drafts[index].name !== person.name || app.drafts[index].org !== person.org
                    x: app.pad-14
                    y: lineup.heading + Math.round(index*lineup.slot)
                    width: lineup.width-x*2
                    height: Math.floor(lineup.slot)-4
                    padding: 0
                    hoverEnabled: true
                    focusPolicy: Qt.TabFocus
                    Accessible.name: person.name + " " + person.org + " " + app.list[index].note + " 준비"
                    Keys.onReturnPressed: event => { if (!event.isAutoRepeat) app.pick(index) }
                    onClicked: app.pick(index)
                    background: Rectangle {
                        radius: 10
                        color: guest.down ? "#dce7ff" : guest.selected ? "#ebf1ff" : guest.hovered ? "#f2f5f9" : "transparent"
                        border.width: guest.visualFocus ? 2 : guest.selected ? 1 : 0
                        border.color: guest.visualFocus ? app.azure : "#b6cbfd"
                    }
                    contentItem: Item {
                        readonly property int start: Math.round((height-79)/2)
                        Type {
                            x: 14; y: parent.start
                            height: 29
                            text: "0" + (guest.index + 1)
                            font.pixelSize: 15
                            font.weight: Font.Bold
                            color: guest.selected ? app.azure : "#79869c"
                        }
                        Glyph {
                            visible: guest.edited
                            x: 14; y: parent.start+36
                            width: 17; height: 17
                            kind: "pencil"; tint: app.azure
                        }
                        Type {
                            x: 50; y: parent.start
                            width: tag.x-x-7
                            height: 29
                            text: guest.person.name
                            elide: Text.ElideRight
                            font.weight: Font.Bold
                            font.pixelSize: 20
                            color: guest.selected ? "#153aaa" : "#15223b"
                        }
                        Type {
                            id: tag
                            anchors.right: parent.right
                            anchors.rightMargin: 15
                            y: parent.start; height: 29
                            text: guest.here && guest.selected ? (app.covered ? "복귀 · 준비" : "무대 · 준비") :
                                  guest.here ? (app.covered ? "복귀" : "무대") : guest.selected ? "준비" : ""
                            font.pixelSize: 14
                            font.weight: Font.Bold
                            color: guest.selected ? app.azure : app.covered ? "#895600" : "#c6402a"
                        }
                        Type {
                            x: 50; y: parent.start+31
                            width: parent.width-x-12
                            height: 23
                            text: guest.person.org
                            font.pixelSize: 15
                            elide: Text.ElideRight
                            color: "#34445f"
                        }
                        Glyph {
                            x: 50; y: parent.start+61
                            width: 15; height: 15
                            kind: "memo"; tint: app.muted
                        }
                        Type {
                            x: 72; y: parent.start+57
                            height: 23
                            text: app.list[guest.index].note
                            font.pixelSize: 14
                            color: app.muted
                        }
                        Rectangle {
                            x: 14
                            width: parent.width-2*x
                            y: parent.height+1
                            height: 1
                            color: "#e9edf3"
                            visible: guest.index < 4 && !guest.selected && app.cue !== guest.index+1
                        }
                    }
                }
            }
        }

        Rectangle {
            id: displays
            x: app.sideWidth; y: app.head
            width: parent.width-x
            height: app.upper+app.slideHeight+app.lower
            color: "#17233b"
            Display {
                x: Math.floor((parent.width-2*app.slideWidth-app.separation)/2)
                current: true
            }
            Display {
                x: Math.floor((parent.width+app.separation)/2)
                current: false
            }
        }

        Item {
            id: panel
            x: app.sideWidth+app.pad
            y: displays.y+displays.height
            width: parent.width-x-app.pad
            height: parent.height-y
            readonly property int topSpace: Math.round((height-246)/3)
            readonly property int inputTop: topSpace+87
            readonly property int fieldHeight: 55+5*app.tall

            Type {
                id: editTitle
                y: panel.topSpace; height: 34
                font.pixelSize: 21
                font.weight: Font.Bold
                text: "준비 화면 편집"
            }
            KeyCap {
                id: editKey
                anchors.left: editTitle.right
                anchors.leftMargin: 12
                anchors.verticalCenter: editTitle.verticalCenter
                shortcut: "F2"
                caption: "#596985"
                stroke: "#bbc5d4"
            }
            Type {
                visible: app.changed && !app.composing
                anchors.left: editKey.right
                anchors.leftMargin: 14
                y: panel.topSpace; height: 34
                text: "수정 중"
                font.pixelSize: 14
                font.weight: Font.Bold
                color: app.azure
            }
            AbstractButton {
                id: restore
                anchors.right: parent.right
                y: panel.topSpace-3
                width: 110; height: 40
                padding: 0
                enabled: app.changed && !app.composing
                focusPolicy: Qt.TabFocus
                hoverEnabled: true
                text: "수정 취소"
                Keys.onReturnPressed: event => { if (!event.isAutoRepeat) app.undo() }
                onClicked: app.undo()
                background: Rectangle {
                    radius: 7
                    color: restore.down ? "#d4defc" : restore.enabled && restore.hovered ? "#e4eaff" : "transparent"
                    border.width: restore.visualFocus ? 2 : 0
                    border.color: app.azure
                }
                contentItem: Row {
                    spacing: 7
                    leftPadding: 10
                    Glyph {
                        anchors.verticalCenter: parent.verticalCenter
                        kind: "undo"; tint: restore.enabled ? app.azure : "#8591a5"
                        width: 18; height: 18
                    }
                    Type {
                        anchors.verticalCenter: parent.verticalCenter
                        text: restore.text
                        font.pixelSize: 15
                        font.weight: Font.Bold
                        color: restore.enabled ? app.azure : "#8591a5"
                    }
                }
            }
            Editor {
                id: nameField
                y: panel.inputTop
                width: Math.round(parent.width*0.319)
                height: panel.fieldHeight
                caption: "이름"
                issue: app.nameProblem
                text: app.list[1].name
                onAccepted: {
                    if (app.composing) return
                    orgField.forceActiveFocus()
                    orgField.selectAll()
                }
            }
            Editor {
                id: orgField
                x: nameField.width+18; y: panel.inputTop
                width: parent.width-x
                height: panel.fieldHeight
                caption: "소속"
                issue: app.orgProblem
                text: app.list[1].org
                onAccepted: if (!app.composing) desk.forceActiveFocus()
            }
            Rectangle {
                width: parent.width
                y: Math.round((orgField.y+orgField.height+send.y)/2)
                height: 1
                color: "#d9e0ea"
            }
            Item {
                anchors.verticalCenter: send.verticalCenter
                anchors.right: send.left
                anchors.rightMargin: 12
                anchors.left: parent.left
                height: send.height
                readonly property bool error: !app.valid && !app.composing
                readonly property color tone: error ? app.danger : app.covered ? "#8b5806" :
                                              app.composing || app.changed || notice.running ? app.azure : app.muted
                Glyph {
                    anchors.verticalCenter: parent.verticalCenter
                    kind: parent.error ? "warn" : app.covered ? "lock" : app.composing ? "pencil" :
                          app.isLive || notice.running ? "ok" : app.changed ? "pencil" : "next"
                    tint: parent.tone
                }
                Type {
                    x: 30
                    width: parent.width-x
                    height: parent.height
                    text: app.composing ? "입력 중인 글자를 먼저 완성해 주세요." :
                          app.nameProblem || app.orgProblem ||
                          (app.covered ? "가림을 풀면 이전 무대가 돌아옵니다." :
                           notice.running ? "무대로 보냈습니다." :
                           app.isLive ? "현재 무대와 같은 내용입니다." :
                           app.changed ? "내보내면 명단에도 수정 내용이 반영됩니다." :
                           app.cue === 4 ? "순서표의 마지막 출연자입니다." :
                           "내보낸 뒤 다음 순서를 자동으로 준비합니다.")
                    font.pixelSize: 15
                    color: parent.tone
                    wrapMode: Text.Wrap
                }
            }
            Command {
                id: send
                anchors.right: parent.right
                anchors.bottom: parent.bottom
                anchors.bottomMargin: panel.topSpace+4
                width: Math.round(parent.width*0.405)
                height: 64+4*app.tall
                text: "무대로 보내기"
                symbol: app.covered ? "lock" : "send"
                shortcutLabel: "F5"
                major: true
                enabled: app.ready
                Timer { id: tapGuard; interval: 165 }
                onClicked: {
                    if (tapGuard.running) return
                    app.take()
                    tapGuard.restart()
                }
            }
        }
    }
}
