@file:OptIn(androidx.compose.ui.text.ExperimentalTextApi::class)

import androidx.compose.foundation.*
import androidx.compose.foundation.gestures.*
import androidx.compose.foundation.interaction.*
import androidx.compose.foundation.layout.*
import androidx.compose.foundation.shape.RoundedCornerShape
import androidx.compose.foundation.text.BasicText
import androidx.compose.runtime.*
import androidx.compose.ui.*
import androidx.compose.ui.draw.clip
import androidx.compose.ui.focus.*
import androidx.compose.ui.geometry.*
import androidx.compose.ui.graphics.*
import androidx.compose.ui.graphics.drawscope.*
import androidx.compose.ui.input.key.*
import androidx.compose.ui.input.pointer.*
import androidx.compose.ui.semantics.*
import androidx.compose.ui.text.*
import androidx.compose.ui.text.font.*
import androidx.compose.ui.unit.*
import kotlin.math.*
import kotlin.random.Random

private val BlackPaper = Color(0xff110f15)
private val Night = Color(0xff1b1921)
private val Deck = Color(0xff25232c)
private val Panel = Color(0xff34323c)
private val Edge = Color(0xff524e58)
private val Ivory = Color(0xfffff6e8)
private val Ash = Color(0xffc0b9bf)
private val Gold = Color(0xffffc676)
private val Mint = Color(0xff8de2ce)
private val Typeface = FontFamily("Noto Sans CJK KR")

// 바닥의 원점은 천의 아래쪽 중앙이다. 길이 단위는 cm이고 높이는 위로 커진다.
private fun rabbit() = Path().apply {
    moveTo(-2.5f, 0f)
    cubicTo(-3.5f, 0f, -3.54f, .92f, -2.98f, 1.24f)
    cubicTo(-3.82f, 2.35f, -3.1f, 4.08f, -2.08f, 5.36f)
    cubicTo(-3.68f, 6.1f, -3.95f, 8.32f, -2.12f, 9.67f)
    cubicTo(-3.27f, 11.36f, -4.26f, 15.14f, -2.99f, 15.61f)
    cubicTo(-1.92f, 16f, -.73f, 12.8f, -.58f, 10.42f)
    cubicTo(-.2f, 10.48f, .18f, 10.48f, .6f, 10.42f)
    cubicTo(.65f, 12.65f, 1.63f, 16f, 2.64f, 16f)
    cubicTo(4.05f, 16f, 3.4f, 11.85f, 2.06f, 9.68f)
    cubicTo(3.93f, 8.42f, 3.75f, 6.12f, 2.12f, 5.36f)
    cubicTo(3.1f, 4.04f, 3.82f, 2.35f, 2.98f, 1.24f)
    cubicTo(3.54f, .92f, 3.5f, 0f, 2.5f, 0f)
    close()
}

private fun hill(x: Float) = 16.2f + 13.2f * exp(-x*x/540f) +
    .48f*sin(.27f*x) + .24f*sin(.71f*x) + max(abs(x)-36f, 0f)*.19f

private fun Path.blade(x: Float, y: Float, bend: Float, h: Float, w: Float) {
    moveTo(x-w, y)
    cubicTo(x-w*.95f, y+.32f*h, x+bend*.48f-w, y+.89f*h, x+bend, y+h)
    cubicTo(x+bend*.48f+w, y+.89f*h, x+w*.95f, y+.32f*h, x+w, y)
    close()
}

private fun Path.sprig(x: Float, bend: Float, height: Float, seed: Boolean) {
    val y = hill(x)-1f
    fun px(t: Float) = x+bend*t*t
    moveTo(x-.22f, y)
    for (i in 0..20) lineTo(px(i/20f)-.11f, y+height*i/20f)
    for (i in 20 downTo 0) lineTo(px(i/20f)+.11f, y+height*i/20f)
    close()
    for (i in 0..4) {
        val dir = if (i % 2 == 0) 1f else -1f
        val t = .14f+.094f*i
        blade(px(t), y+height*t, dir*(4.6f-.55f*i), 4.1f-i*.17f, .52f-.036f*i)
    }
    if (seed) {
        for (i in 0..8) {
            val t = .72f+i*.034f
            val spread = if (i % 2 == 0) .98f else -.98f
            blade(px(t), y+height*t, bend*.14f+spread*(1-i*.08f), 1.72f, .37f)
        }
        blade(px(1f), y+height, bend*.15f, 1.9f, .29f)
    }
}

private fun meadow() = Path().apply {
    // 같은 방향으로 감아 겹친 종이 사이에 구멍이 나지 않게 한다.
    moveTo(-51f, -1f)
    for (i in -204..204) lineTo(i*.25f, hill(i*.25f))
    lineTo(51f, -1f)
    close()
    val r = Random(152)
    var x = -51f
    while (x < 51f) {
        val tall = (abs(x)/17f).coerceIn(.12f, 1f)
        val angle = r.nextFloat()-.5f
        val h = 1.3f + r.nextFloat()*(1.15f+2.25f*tall)
        repeat(2+r.nextInt(3)) {
            val a = x+.7f*r.nextFloat()
            val dir = angle + r.nextFloat()-.5f
            blade(a, hill(a)-.88f, h*dir, 1f+h*r.nextFloat(), .13f+.25f*r.nextFloat())
        }
        x += .7f+r.nextFloat()*1.22f
    }
    for (a in listOf(-47f,-40f,-33f,-27f,-17f,-10f,9.6f,18f,25f,32f,39f,46f)) {
        val h = (abs(a)*.155f+2f)
        for (i in -3..3) {
            val base = a+i*.33f
            blade(base, hill(base)-1.28f, i*h*.3f, h*(.7f+.6f*r.nextFloat())-abs(i)*.46f, .29f+.22f*r.nextFloat())
        }
    }
    blade(-5.5f,hill(-5.5f)-1f,1.42f,4f,.39f)
    blade(5.3f,hill(5.3f)-1f,-1.27f,4.7f,.32f)
    sprig(-46f, 3.8f, 16.2f, true)
    sprig(-39.8f, -3.1f, 12.2f, false)
    sprig(-35.6f, 4.75f, 11.6f, true)
    sprig(-23.3f, -3.84f, 8.4f, false)
    sprig(28f, -3.5f, 11f, true)
    sprig(34.8f, 4.4f, 10f, false)
    sprig(42f, -4.8f, 17f, true)
    sprig(45.4f, 3.08f, 13.4f, true)
}

private fun DrawScope.cloth() {
    val w = size.width
    val h = size.height
    drawRect(Brush.radialGradient(
        0f to Color(0xfffff6cb), .42f to Color(0xffffe4a1),
        .69f to Color(0xfff6b570), .87f to Color(0xffd0764e), 1f to Color(0xff9e4640),
        center=Offset(w*.5f,h*.79f), radius=w*.755f
    ))
    for (i in 0..w.toInt() step 3) {
        drawLine(Color.White.copy(alpha=.025f+.012f*cos(i*.46f)), Offset(i.toFloat(),0f),Offset(i+.4f,h))
    }
    for (i in 0..h.toInt() step 3) {
        drawLine(Color(0x084c2034), Offset(0f,i.toFloat()),Offset(w,i+.6f))
    }
    drawRect(Brush.verticalGradient(0f to Color(0x24522635), .16f to Color.Transparent, 1f to Color.Transparent))
}

// 천 경계 밖의 무대막
private fun DrawScope.wing(w: Float, h: Float) {
    if (w < 1f) return
    drawRect(Color(0xff110f14), size=Size(w,h))
    for (i in 5 downTo 1) {
        val x = w*i/5f
        val width = w/5f
        val bow = x*.31f
        val fold = Path().apply {
            moveTo(-1f,0f)
            lineTo(x,0f)
            cubicTo(x-.07f*bow,h*.22f,x-.98f*bow,h*.5f,x-.98f*bow,h*.68f)
            cubicTo(x-.98f*bow,h*.78f,x-.57f*bow,h*.9f,x-.51f*bow,h)
            lineTo(-1f,h)
            close()
        }
        val light = if (i == 5) Color(0xff71343b) else Color(0xff512734)
        drawPath(fold,Brush.linearGradient(
            0f to Color(0xff241621),.54f to light,.96f to Color(0xff391b29),1f to Color(0xff261722),
            start=Offset(x-width,0f),end=Offset(x,h*.002f)
        ))
    }
    drawRect(Brush.horizontalGradient(listOf(Color(0xcd120f17),Color.Transparent),0f,w),size=Size(w,h))
    drawRect(Brush.verticalGradient(0f to Color(0x58191521),.5f to Color.Transparent,1f to Color(0xb91a1520)),size=Size(w,h))
}

private fun distance(mm: Int) = "${mm / 10}.${mm % 10}"

@Composable
private fun Theatre(mm: Int, rabbit: Path, modifier: Modifier) {
    val field = remember { meadow() }
    Canvas(modifier.background(BlackPaper).semantics {
        contentDescription = "객석에서 본 천 전체. 천에서 토끼 발까지 ${distance(mm)} cm"
    }) {
        val w = size.width
        val h = size.height
        val unit = min(w/100f,h/60f)
        val left = (w-100f*unit)*.5f
        val top = (h-60f*unit)*.5f
        wing(left,h)
        withTransform({ translate(w,0f); scale(-1f,1f,Offset.Zero) }) { wing(left,h) }
        inset(left, top, left, top) {
            clipRect {
                cloth()
                withTransform({
                    translate(size.width*.5f,size.height)
                    scale(unit,-unit,Offset.Zero)
                }) {
                    // 점광원에서 토끼까지의 거리로 투영 배율을 정한다. 받침은 바닥에 고정된다.
                    val factor = 1200f / (1200-mm)
                    scale(factor, factor, Offset.Zero) { drawPath(rabbit, BlackPaper) }
                    drawPath(field, BlackPaper)
                }
            }
        }
    }
}

@Composable
private fun Word(text: String, size: Int, color: Color = Ivory, weight: Int = 400) {
    BasicText(text, style=TextStyle(color=color, fontFamily=Typeface,
        fontSize=size.sp, fontWeight=FontWeight(weight)), maxLines=1, softWrap=false)
}

@Composable
private fun Title(bunny: Path, wide: Boolean, modifier: Modifier) {
    Row(modifier, verticalAlignment = Alignment.CenterVertically) {
        Canvas(Modifier.size(if (wide) 34.dp else 29.dp)) {
            drawCircle(Gold)
            val k = size.width/15.6f
            val mask = Path().apply { addOval(Rect(Offset.Zero,size)) }
            clipPath(mask) {
                withTransform({
                    translate(center.x, size.height*1.17f)
                    scale(k,-k,Offset.Zero)
                }) { drawPath(bunny,Night) }
            }
        }
        Spacer(Modifier.width(10.dp))
        Word("풀숲의 토끼",if (wide) 22 else 19,Ivory,700)
        Spacer(Modifier.weight(1f))
        val n = if(wide) 15 else 13
        Word("객석 시점",n,Gold,600)
        Spacer(Modifier.width(18.dp))
        Box(Modifier.width(1.dp).height(14.dp).background(Edge))
        Spacer(Modifier.width(18.dp))
        Word("천 100 × 60 cm",n,Ash)
        Spacer(Modifier.width(18.dp))
        Word("종이 토끼 16 cm",n,Ash)
    }
}

private enum class Symbol { Minus, Plus, Undo, Pin, Clear }

@Composable
private fun Icon(symbol: Symbol, color: Color, length: Int = 18) {
    Canvas(Modifier.size(length.dp)) {
        val scale = size.width/20f
        scale(scale,scale,Offset.Zero) {
            fun line(x: Float,y: Float,u: Float,v: Float) =
                drawLine(color,Offset(x,y),Offset(u,v),1.85f,StrokeCap.Round)
            when (symbol) {
                Symbol.Minus, Symbol.Plus -> {
                    line(3.5f,10f,16.5f,10f)
                    if (symbol == Symbol.Plus) line(10f,3.5f,10f,16.5f)
                }
                Symbol.Undo -> {
                    drawArc(color,230f,260f,false,Offset(3f,3f),Size(14f,14f),
                        style=Stroke(1.85f,cap=StrokeCap.Round))
                    line(2.7f,2f,2.7f,7f)
                    line(2.7f,7f,7.7f,7f)
                }
                Symbol.Pin -> {
                    val flag = Path().apply {
                        moveTo(4f,18f)
                        lineTo(4f,2.5f)
                        lineTo(17f,2.5f)
                        lineTo(13.8f,7f)
                        lineTo(17f,11.5f)
                        lineTo(4f,11.5f)
                    }
                    drawPath(flag,color,style=Stroke(1.9f,cap=StrokeCap.Round,join=StrokeJoin.Round))
                }
                Symbol.Clear -> {
                    line(4.7f,4.7f,15.3f,15.3f)
                    line(4.7f,15.3f,15.3f,4.7f)
                }
            }
        }
    }
}

@Composable
private fun KeyTag(name: String, color: Color) {
    Box(Modifier.height(21.dp).widthIn(min=21.dp).border(1.dp,color.copy(alpha=.42f),RoundedCornerShape(5.dp))
        .padding(horizontal=5.dp),contentAlignment=Alignment.Center) {
        Word(name,12,color,500)
    }
}

@Composable
private fun Control(
    description: String, modifier: Modifier, bg: Color = Panel, fg: Color = Ivory,
    enabled: Boolean = true, onClick: () -> Unit, inside: @Composable RowScope.(Color) -> Unit
) {
    val interaction = remember { MutableInteractionSource() }
    val hover by interaction.collectIsHoveredAsState()
    val pressed by interaction.collectIsPressedAsState()
    var focused by remember { mutableStateOf(false) }
    val border = if (focused) Ivory else if (hover && enabled) Ash else Color.Transparent
    val fill = when {
        pressed -> lerp(bg,BlackPaper,.18f)
        hover && enabled -> lerp(bg,Color.White,.08f)
        else -> bg
    }
    val shape = RoundedCornerShape(9.dp)
    Row(modifier.clip(shape).background(fill).border(if(focused)2.dp else 1.dp,border,shape)
        .onFocusChanged { focused=it.isFocused }
        .semantics { contentDescription=description }
        .pointerHoverIcon(if(enabled) PointerIcon.Hand else PointerIcon.Default)
        .clickable(interactionSource=interaction,indication=null,enabled=enabled,role=Role.Button,onClick=onClick),
        horizontalArrangement=Arrangement.spacedBy(7.dp,Alignment.CenterHorizontally),
        verticalAlignment=Alignment.CenterVertically) {
        inside(if(enabled) fg else Ash)
    }
}

@Composable
private fun Ruler(mm: Int, taped: Int?, wide: Boolean, request: FocusRequester, focused: Boolean, move: (Int) -> Unit) {
    val shift by rememberUpdatedState(move)
    val margin = 26.dp
    BoxWithConstraints(Modifier.fillMaxWidth().height(if(wide) 69.dp else 60.dp)
        .semantics {
            contentDescription = "천에서 등불 방향으로 잰 토끼 발의 위치"
            stateDescription = "${distance(mm)} cm"
            progressBarRangeInfo = ProgressBarRangeInfo(mm/10f, 0f..119.9f, 1198)
            setProgress { shift((it*10).roundToInt()); true }
        }
        .pointerHoverIcon(PointerIcon.Hand)
        .pointerInput(request) {
            awaitEachGesture {
                val press=awaitFirstDown(requireUnconsumed=false)
                request.requestFocus()
                fun dragTo(x: Float) {
                    val start=margin.toPx()
                    shift(((x-start)*1200f/(size.width-2*start)).roundToInt())
                }
                dragTo(press.position.x)
                press.consume()
                while (true) {
                    val change=awaitPointerEvent().changes.firstOrNull { it.id==press.id } ?: break
                    if (!change.pressed) break
                    dragTo(change.position.x)
                    change.consume()
                }
            }
        }) {
        val span=maxWidth-margin*2
        val railY = if (wide) 20.dp else 17.dp
        Canvas(Modifier.fillMaxSize()) {
            val dp=1.dp.toPx()
            val y=railY.toPx()
            val x0=margin.toPx()
            val step=(size.width-x0*2)/1200f
            val x=x0+mm*step
            val end=size.width-x0
            drawLine(Color(0xff655e68), Offset(x0,y),Offset(end,y),3*dp,StrokeCap.Round)
            drawLine(Gold,Offset(x0,y),Offset(x,y),3*dp,StrokeCap.Round)
            for (i in 0..120) {
                val tick=x0+step*i*10
                val major=i%10==0
                val color=when {
                    i*10<=mm && major -> Gold
                    i*10<=mm -> Gold.copy(alpha=.57f)
                    major -> Ash
                    else -> Color(0xff79727e)
                }
                val height = if(major) 16 else if(i%5==0) 11 else 6
                drawLine(color,Offset(tick,y+5*dp),Offset(tick,y+(5+height)*dp),if(major) 1.65f*dp else dp)
            }
            val hw=8*dp
            val r=CornerRadius(4.5f*dp)
            drawRoundRect(Deck,Offset(x-hw-2*dp,y-12*dp),Size(2*hw+4*dp,29*dp),r)
            drawRoundRect(Gold,Offset(x-hw,y-10*dp),Size(2*hw,25*dp),r)
            if(focused) drawRoundRect(Ivory,Offset(x-hw,y-10*dp),Size(2*hw,25*dp),r,style=Stroke(1.5f*dp))
            drawLine(BlackPaper,Offset(x,y-4*dp),Offset(x,y+9*dp),1.8f*dp,StrokeCap.Round)
            taped?.let {
                val pin=x0+it*step
                drawLine(Deck,Offset(pin,y-7*dp),Offset(pin,y+21*dp),4*dp)
                drawLine(Mint,Offset(pin,y-7*dp),Offset(pin,y+21*dp),2*dp)
                val triangle=Path().apply {
                    moveTo(pin-7*dp,y-16*dp)
                    lineTo(pin+7*dp,y-16*dp)
                    lineTo(pin,y-6*dp)
                    close()
                }
                drawPath(triangle,Mint)
            }
        }
        for(i in 0..6) {
            val pos=span*i/6
            val half=if(i==0 || i==6) 30.dp else 25.dp
            Box(Modifier.offset(x=margin+pos-half,y=railY+21.dp).width(half*2),
                contentAlignment=Alignment.Center) {
                when (i) {
                    0 -> Word("천  0",if(wide) 15 else 13,Ivory,600)
                    6 -> Word("120  등불",if(wide) 13 else 12,Ivory,600)
                    else -> Word("${20*i}",if(wide) 14 else 13,Ash)
                }
            }
        }
    }
}

@Composable
private fun Controls(
    mm: Int, taped: Int?, wide: Boolean, move: (Int) -> Unit,
    mark: () -> Unit, recall: () -> Unit, clear: () -> Unit
) {
    val button=if (wide) 46.dp else 40.dp
    val text=if (wide) 16 else 14
    val gap=if (wide) 12.dp else 8.dp
    Row(Modifier.fillMaxWidth().height(if(wide) 78.dp else 64.dp),verticalAlignment=Alignment.CenterVertically) {
        Row(Modifier.width(if(wide) 203.dp else 174.dp),
            verticalAlignment=Alignment.CenterVertically,horizontalArrangement=Arrangement.spacedBy(7.dp)) {
            Word("천에서",text,Ash,500)
            Word(distance(mm),if(wide) 36 else 31,Gold,700)
            Word("cm",text+2,Gold,600)
        }
        Control("천 쪽으로 0.1 cm",Modifier.size(button),onClick={ move(mm-1) }) { Icon(Symbol.Minus,it) }
        Spacer(Modifier.width(6.dp))
        Control("등불 쪽으로 0.1 cm",Modifier.size(button),onClick={ move(mm+1) }) { Icon(Symbol.Plus,it) }
        Spacer(Modifier.weight(1f))
        Control("천에서 다시 시작",Modifier.width(if(wide) 169.dp else 150.dp).height(button),
            onClick={move(0)}) {
            Icon(Symbol.Undo,it)
            Word("처음으로",text,it,500)
            KeyTag("Home",Ash)
        }
        Spacer(Modifier.width(gap))
        Control("천에서 ${distance(mm)} cm에 위치 표시", Modifier.width(if(wide) 154.dp else 134.dp).height(button),
            Gold,Night,onClick=mark) {
            Icon(Symbol.Pin,it)
            Word(if(taped==null) "위치 표시" else if(taped==mm) "표시 완료" else "표시 변경",text,it,700)
            KeyTag("M",Night)
        }
        Spacer(Modifier.width(gap))
        val area=if(wide) 198.dp else 179.dp
        if(taped==null) {
            Box(Modifier.width(area).height(button),contentAlignment=Alignment.Center) {
                Row(verticalAlignment=Alignment.CenterVertically,horizontalArrangement=Arrangement.spacedBy(7.dp)) {
                    Icon(Symbol.Pin,Ash,16)
                    Word("표시한 위치 없음",text-1,Ash)
                }
            }
        } else {
            Control("표시한 ${distance(taped)} cm로 이동",Modifier.width(area-button-4.dp).height(button),
                Color(0xff263e3e),Mint,onClick=recall) {
                Word("${distance(taped)} cm로",text,it,600)
                KeyTag("G",it)
            }
            Spacer(Modifier.width(4.dp))
            Control("위치 표시 지우기",Modifier.size(button),Deck,Ash,onClick=clear) {
                Icon(Symbol.Clear,it)
            }
        }
    }
}

@Composable
fun App() {
    // 정수 mm로 보관하므로 미세 조절과 표시 위치 복귀에서 반올림 오차가 누적되지 않는다.
    var mm by remember { mutableIntStateOf(0) }
    var tape by remember { mutableStateOf<Int?>(null) }
    val focus = remember { FocusRequester() }
    var rulerFocused by remember { mutableStateOf(false) }
    val bunny = remember { rabbit() }
    val move: (Int) -> Unit = { mm=it.coerceIn(0,1199) }
    val mark: () -> Unit = { tape=mm }
    val recall: () -> Unit = { tape?.let { move(it) } }
    val clear: () -> Unit = { focus.requestFocus(); tape=null }
    LaunchedEffect(Unit) { focus.requestFocus() }
    BoxWithConstraints(Modifier.fillMaxSize().background(Night).onPreviewKeyEvent { event ->
        if (event.type != KeyEventType.KeyDown) false else {
            val step=if(event.isShiftPressed) 10 else 1
            when(event.key) {
                Key.DirectionLeft -> { move(mm-step); true }
                Key.DirectionRight -> { move(mm+step); true }
                Key.MoveHome -> { move(0); true }
                Key.MoveEnd -> { move(1199); true }
                Key.M -> { mark(); true }
                Key.G -> { recall(); true }
                Key.Delete -> { clear(); true }
                else -> false
            }
        }
    }.focusRequester(focus).onFocusChanged { rulerFocused=it.isFocused }.focusable()) {
        val wide=maxWidth>=980.dp && maxHeight>=705.dp
        val width=minOf(maxWidth-(if(wide) 100.dp else 56.dp),1080.dp)
        val head=if(wide) 64.dp else 51.dp
        Column(Modifier.fillMaxSize(),horizontalAlignment=Alignment.CenterHorizontally) {
            Title(bunny,wide,Modifier.width(width).height(head))
            Theatre(mm,bunny,Modifier.fillMaxWidth().weight(1f))
            Box(Modifier.fillMaxWidth().height(1.dp).background(Edge))
            Box(Modifier.fillMaxWidth().background(Deck),contentAlignment=Alignment.Center) {
                Column(Modifier.width(width)) {
                    Controls(mm,tape,wide,move,mark,recall,clear)
                    Ruler(mm,tape,wide,focus,rulerFocused,move)
                    Row(Modifier.fillMaxWidth().height(if(wide) 47.dp else 39.dp),
                        verticalAlignment=Alignment.CenterVertically,
                        horizontalArrangement=Arrangement.spacedBy(7.dp)) {
                        val n = if(wide) 14 else 13
                        val message=when {
                            mm==1199 -> "등불 바로 앞이에요. 천 쪽으로 돌아가세요."
                            mm>880 -> "귀 끝이 천 위로 벗어났어요."
                            else -> "눈금을 끌어 토끼를 움직이세요."
                        }
                        Word(message,n,if(mm>880) Gold else Ash)
                        Spacer(Modifier.weight(1f))
                        KeyTag("←",Ash)
                        KeyTag("→",Ash)
                        Word("0.1 cm",n,Ash)
                        Spacer(Modifier.width(10.dp))
                        KeyTag("Shift",Ash)
                        Word("+",n,Ash)
                        KeyTag("←",Ash)
                        KeyTag("→",Ash)
                        Word("1 cm",n,Ash)
                    }
                }
            }
        }
    }
}

