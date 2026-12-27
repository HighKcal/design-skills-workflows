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
import androidx.compose.ui.draw.clipToBounds
import androidx.compose.ui.focus.*
import androidx.compose.ui.geometry.*
import androidx.compose.ui.graphics.*
import androidx.compose.ui.graphics.drawscope.*
import androidx.compose.ui.input.key.*
import androidx.compose.ui.input.pointer.*
import androidx.compose.ui.platform.LocalDensity
import androidx.compose.ui.semantics.*
import androidx.compose.ui.text.TextStyle
import androidx.compose.ui.text.font.*
import androidx.compose.ui.unit.*
import kotlin.math.*
import kotlin.random.Random

private val night = Color(0xFF191720)
private val deck = Color(0xFF24212D)
private val cream = Color(0xFFFFF4DB)
private val quiet = Color(0xFFC6BECA)
private val brass = Color(0xFFFFCB74)
private val aqua = Color(0xFF87E1CF)
private val paper = Color(0xFF18151C)
private val korean = FontFamily("Noto Sans CJK KR")

// 바닥의 거리는 mm로 보관한다. 광원과 겹치는 1200 mm는 제외한다.
private const val lamp = 1200
// 160 mm × 1200 / (1200 - d) == 600 mm
private const val rim = lamp - (160 * lamp / 600)
private fun cm(mm: Int) = (mm / 10).toString() + "." + (mm % 10)
private fun magnification(s: Int) = lamp.toFloat() / (lamp - s)

private fun shape(trace: Path.() -> Unit) = Path().apply { trace(); close() }

// 발 아래 가운데가 (0, 0)이고 위로 갈수록 y가 커진다. 도안의 단위는 cm다.
private val rabbit = listOf(
    shape {
        moveTo(-.24f, 9.4f)
        cubicTo(-.38f, 11.35f, -1.22f, 14.05f, -2.62f, 15.31f)
        cubicTo(-3.11f, 15.77f, -3.50f, 15.72f, -3.56f, 15.16f)
        cubicTo(-3.77f, 13.53f, -2.61f, 10.81f, -1.39f, 9.03f)
    },
    shape {
        moveTo(.22f, 9.1f)
        cubicTo(.16f, 11.45f, .79f, 14.43f, 1.87f, 15.73f)
        cubicTo(2.04f, 15.93f, 2.17f, 16f, 2.31f, 16f)
        cubicTo(3.3f, 16f, 2.91f, 12.33f, 1.56f, 9.2f)
    },
    shape {
        moveTo(-2.83f, 8.18f)
        cubicTo(-2.54f, 9.66f, -1.18f, 10.24f, -.03f, 10.24f)
        cubicTo(1.47f, 10.24f, 2.68f, 9.47f, 2.89f, 8.19f)
        cubicTo(3.04f, 7.36f, 3.43f, 7.38f, 3.32f, 6.72f)
        cubicTo(3.16f, 5.54f, 1.24f, 5.04f, .26f, 5.04f)
        cubicTo(-1.1f, 4.95f, -3.31f, 5.63f, -3.29f, 6.94f)
        cubicTo(-3.28f, 7.45f, -2.96f, 7.62f, -2.83f, 8.18f)
    },
    shape {
        moveTo(-1.19f, 6.37f)
        cubicTo(-2.44f, 5.16f, -2.23f, 4.13f, -3.16f, 3.26f)
        cubicTo(-4.47f, 2.09f, -3.83f, 1.23f, -3.37f, .84f)
        cubicTo(-4.36f, .82f, -4.42f, 0f, -3.7f, 0f)
        lineTo(3.66f, 0f)
        cubicTo(4.14f, 0f, 4.52f, .73f, 3.21f, .9f)
        cubicTo(4.04f, 1.68f, 4.02f, 2.92f, 2.82f, 3.59f)
        cubicTo(2.27f, 4.87f, 1.95f, 5.64f, .98f, 6.34f)
    },
    Path().apply { addOval(Rect(2.95f, 1.12f, 5.05f, 3.31f)) }
)

private fun meadow(): List<Path> = buildList {
    val rng = Random(31)
    fun ridge(x: Float) = 8.4f + 21.2f * exp(-x*x / 780f) +
        .72f * sin(.23f*x) + .17f * sin(.87f*x)
    fun leaf(x: Float, y: Float, dx: Float, dy: Float, width: Float, curve: Float = .28f) {
        val norm = sqrt(dx*dx + dy*dy).coerceAtLeast(.01f)
        val nx = dy * width / norm
        val ny = -dx * width / norm
        val bend = dx * curve
        add(shape {
            moveTo(x, y)
            cubicTo(x + dx*.3f - bend - nx, y + dy*.29f - ny,
                x + dx*.62f - bend - nx*.46f, y + dy*.87f - ny*.55f, x + dx, y + dy)
            cubicTo(x + dx*.59f - bend + nx, y + dy*.69f + ny,
                x + dx*.35f - bend + nx, y + dy*.31f + ny, x, y)
        })
    }
    add(shape {
        moveTo(-51f, -1f)
        for (n in -255..255) {
            val x = n * .2f
            lineTo(x, ridge(x) + rng.nextFloat()*.17f)
        }
        lineTo(51f, -1f)
    })
    // 풀 포기와 그 사이의 가는 잎.
    for (j in -59..59) {
        val x = j * .87f + rng.nextFloat()*.43f
        val y = ridge(x) - .58f
        val edge = ((abs(x) - 8f) / 19f).coerceIn(0f, 1f)
        val rise = (.83f + rng.nextFloat()*.82f) * (1f + edge * 1.6f)
        leaf(x, y, (rng.nextFloat() - .45f) * rise * 1.6f, rise, .32f + edge*.22f)
        if (abs(x) > 10f) leaf(x, y, -rise*.48f, rise*.85f, .49f, .15f)
    }
    fun tuft(x: Float, h: Float, wind: Float) {
        val y = ridge(x) - .76f
        for (i in -2..2) {
            val t = .64f + .44f * rng.nextFloat() - abs(i)*.08f
            leaf(x + i*.43f, y, h * (i*.21f + wind), h * t, h*.095f, .23f)
        }
    }
    tuft(-47f, 12f, -.27f)
    tuft(-41f, 8.6f, .12f)
    tuft(-34f, 5.8f, -.14f)
    tuft(-27f, 7.4f, -.3f)
    tuft(-20.6f, 4.9f, .22f)
    tuft(-14f, 4.1f, .1f)
    tuft(-8.5f, 4.2f, .32f)
    tuft(.4f, 2.4f, -.07f)
    tuft(7.3f, 3.8f, -.35f)
    tuft(12.6f, 5.2f, .24f)
    tuft(18.4f, 3.9f, -.28f)
    tuft(24.4f, 5.9f, .19f)
    tuft(33.5f, 9.6f, .31f)
    tuft(39.5f, 6.3f, -.33f)
    tuft(46.4f, 10.2f, -.24f)
    fun sprig(x: Float, h: Float, lean: Float, flower: Boolean) {
        val y = ridge(x) - .72f
        fun center(t: Float) = x + lean * t*t
        add(shape {
            moveTo(x-.24f, y)
            cubicTo(x-.2f, y+h/3f, x+lean/3f-.14f, y+2*h/3f, x+lean-.09f, y+h)
            lineTo(x+lean+.1f, y+h)
            cubicTo(x+lean/3f+.14f, y+2*h/3f, x+.23f, y+h/3f, x+.24f, y)
        })
        for (i in 0..4) {
            val t = .17f + i*.14f
            val sign = if (i%2 == 0) 1f else -1f
            val length = h * (.34f - t*.21f)
            leaf(center(t), y + h*t, length*sign + lean*.11f, length*.87f,
                length*.46f, .08f)
        }
        if (flower) {
            for (n in 0..6) {
                val a = n * 2f * PI.toFloat()/7f
                leaf(x+lean, y+h, 1.37f * sin(a), 1.37f * cos(a), .56f, 0f)
            }
            add(Path().apply { addOval(Rect(x+lean-.62f,y+h-.62f,x+lean+.62f,y+h+.62f)) })
        } else {
            leaf(x+lean*.73f, y+h*.85f, lean*.51f, h*.34f, h*.078f, .09f)
        }
    }
    sprig(-46f, 17.8f, 4.7f, false)
    sprig(-39f, 13.4f, 1.4f, true)
    sprig(-31.5f, 8.8f, -1.5f, true)
    sprig(-23f, 9f, -1.55f, false)
    sprig(21f, 6.9f, 2.54f, true)
    sprig(29.6f, 10.8f, 2.2f, false)
    sprig(40.9f, 15.4f, -4.7f, false)
    sprig(46.7f, 12.5f, -2.4f, true)
}

private fun DrawScope.curtain(w: Float, h: Float) {
    // 벨벳의 골을 따라 모이는 양 옆의 커튼.
    fun Path.fold(u: Float) {
        moveTo(w*u, -1f)
        cubicTo(w*u*.96f, h*.26f, w*u*.69f, h*.57f, w*u*.41f, h*.636f)
        cubicTo(w*u*.53f, h*.76f, w*u*.83f, h*.9f, w*u*.8f, h+1f)
    }
    val edge = shape { fold(1f); lineTo(-1f,h+1f); lineTo(-1f,-1f) }
    drawPath(edge, Color(0xFF391E32))
    for (n in 0..4) {
        val right = 1f - n*.216f
        val left = right-.22f
        val panel = shape {
            fold(right)
            lineTo(w*left*.8f, h+1f)
            cubicTo(w*left*.83f, h*.9f, w*left*.53f, h*.76f, w*left*.41f, h*.636f)
            cubicTo(w*left*.69f, h*.57f, w*left*.96f, h*.26f, w*left, -1f)
        }
        drawPath(panel, Brush.linearGradient(listOf(
            Color(0xFF321B30),Color(0xFF7C384B),Color(0xFF492135)
        ), Offset(w*left,0f), Offset(w*right,h*.022f*right)))
        drawPath(Path().apply { fold(right-.05f) }, Color(0xFFA96067).copy(alpha=.27f),
            style=Stroke(w*.033f))
        drawPath(Path().apply { fold(right-.19f) }, Color(0xFF2D172A).copy(alpha=.54f),
            style=Stroke(w*.037f))
    }
    drawPath(edge, Brush.verticalGradient(listOf(Color(0x33200F1B),Color.Transparent,
        Color(0x66200F1B),Color(0x11200F1B),Color(0xAA1A121D)),0f,h))
    drawPath(Path().apply { fold(.98f) }, Color(0xFFA86949),style=Stroke(1.3f))
    val gold = Color(0xFFDB9C52)
    for (n in 0..2) {
        val v = h*.62f + n*2.3f
        drawPath(Path().apply {
            moveTo(0f,v+h*.025f)
            cubicTo(w*.19f,v+h*.026f,w*.35f,v+h*.015f,w*.44f,v)
        },if(n==1) Color(0xFF916238) else gold,style=Stroke(2.1f))
    }
    drawPath(Path().apply {
        moveTo(w*.42f,h*.627f)
        cubicTo(w*.58f,h*.641f,w*.64f,h*.648f,w*.63f,h*.70f)
    }, gold,style=Stroke(1.65f))
    val knot = Offset(w*.63f,h*.699f)
    drawCircle(gold,w*.04f,knot)
    drawPath(shape {
        moveTo(knot.x,knot.y)
        lineTo(knot.x-w*.061f,knot.y+h*.044f)
        lineTo(knot.x+w*.061f,knot.y+h*.044f)
    }, gold)
}

@Composable
private fun Theatre(position: Int, modifier: Modifier) {
    val grasses = remember { meadow() }
    Canvas(modifier.clipToBounds().background(Color(0xFF100F17)).semantics {
        contentDescription = "객석에서 보는 그림자극. 천 밑에서 " + cm(position) + " cm"
    }) {
        val w = min(size.width, size.height * (5f/3f))
        val h = w*.6f
        val wing = (size.width-w)/2
        val top = (size.height-h)/2
        if (wing > 8f) {
            curtain(wing-5f, size.height)
            translate(size.width, 0f) {
                scale(-1f,1f,Offset.Zero) { curtain(wing-5f, size.height) }
            }
        }
        val base = Offset(wing + w/2, top+h)
        clipRect(wing, top, wing+w, top+h) {
            drawRect(Brush.radialGradient(
                0f to Color(0xFFFFF6D3), .43f to Color(0xFFFFEBB6),
                .76f to Color(0xFFF7C27C), 1f to Color(0xFFD58B57),
                center=Offset(base.x,top+h*.87f), radius=w*.76f))
            val fleck = Random(424)
            for (n in 0..2200) {
                val x = wing + fleck.nextFloat()*w
                val y = top + fleck.nextFloat()*h
                drawLine(if (n%2==0) Color(0x0E662C1B) else Color(0x20FFFDDC),
                    Offset(x,y),Offset(x+fleck.nextFloat()*3f,y+.26f),.7f)
            }
            val unit = w / 100f
            translate(base.x, base.y) {
                scale(unit,-unit,Offset.Zero) {
                    val ratio = magnification(position)
                    scale(ratio,ratio,Offset.Zero) { rabbit.forEach { drawPath(it, paper) } }
                    grasses.forEach { drawPath(it,paper) }
                }
            }
        }
        drawRect(Color(0x99674837), Offset(wing,top), Size(w,h),style=Stroke(1.25f))
    }
}

@Composable
private fun Words(value: String, size: Int, color: Color = cream,
                  weight: FontWeight = FontWeight.Medium) {
    BasicText(value, maxLines=1, softWrap=false, style=TextStyle(
        fontSize=size.sp,fontFamily=korean,color=color,fontWeight=weight))
}

private enum class Motif { Moon, Previous, Flag, Remove, Minus, Plus, Return }

@Composable
private fun Icon(motif: Motif, color: Color, edge: Int = 18) {
    Canvas(Modifier.size(edge.dp)) {
        val k = size.width/24
        scale(k,k,Offset.Zero) {
            fun segment(x:Float,y:Float,x2:Float,y2:Float) =
                drawLine(color,Offset(x,y),Offset(x2,y2),2f,StrokeCap.Round)
            when (motif) {
                Motif.Moon -> {
                    drawCircle(color,10.9f,Offset(12f,12f))
                    clipRect(0f,0f,24f,22.9f) {
                        translate(11.4f,22.6f) {
                            scale(1.15f,-1.15f,Offset.Zero) { rabbit.forEach { drawPath(it,night) } }
                        }
                    }
                    drawCircle(color,1.25f,Offset(21.8f,3f))
                }
                Motif.Minus, Motif.Plus -> {
                    segment(5f,12f,19f,12f)
                    if(motif == Motif.Plus) segment(12f,5f,12f,19f)
                }
                Motif.Previous -> {
                    segment(4f,4.5f,4f,19.5f)
                    drawPath(shape { moveTo(19f,4f); lineTo(7f,12f); lineTo(19f,20f) },color)
                }
                Motif.Flag -> {
                    segment(5f,3f,5f,21f)
                    drawPath(shape {
                        moveTo(5f,4f); lineTo(21f,4f); lineTo(17f,9f)
                        lineTo(21f,14f); lineTo(5f,14f)
                    },color)
                }
                Motif.Remove -> {
                    segment(6f,6f,18f,18f); segment(6f,18f,18f,6f)
                }
                Motif.Return -> {
                    drawPath(Path().apply {
                        moveTo(6f,7f); lineTo(14f,7f)
                        cubicTo(22f,7f,22f,19f,14f,19f)
                        lineTo(9f,19f)
                    },color,style=Stroke(2f,cap=StrokeCap.Round))
                    segment(5f,7f,10f,2.2f); segment(5f,7f,10f,11.8f)
                }
            }
        }
    }
}

@Composable
private fun Press(label: String, width: Int, height: Int, enabled: Boolean=true,
                  fill: Color=Color(0xFF37333F), content: Color=cream,
                  action: () -> Unit, body: @Composable (Color) -> Unit) {
    val source = remember { MutableInteractionSource() }
    val hover by source.collectIsHoveredAsState()
    val pressed by source.collectIsPressedAsState()
    var focus by remember { mutableStateOf(false) }
    val shape = RoundedCornerShape(9.dp)
    val surface = when {
        !enabled -> Color(0xFF2E2B37)
        pressed -> lerp(fill,Color.Black,.14f)
        hover -> lerp(fill,Color.White,.10f)
        else -> fill
    }
    Box(Modifier.size(width.dp,height.dp).clip(shape).background(surface)
        .border(if(focus) 2.dp else 1.dp, if (focus) Color.White else Color(0x16FFFFFF),shape)
        .onFocusChanged { focus=it.isFocused }
        .pointerHoverIcon(if(enabled) PointerIcon.Hand else PointerIcon.Default)
        .clickable(interactionSource=source,indication=null,enabled=enabled,role=Role.Button,
            onClickLabel=label,onClick=action)
        .semantics { contentDescription=label }, contentAlignment=Alignment.Center) {
        body(if(enabled) content else Color(0xFFA49DAE))
    }
}

private fun DrawScope.endpoints(left: Float, right: Float, y: Float) {
    val u = 1.dp.toPx()
    translate(left,y) {
        scale(u,u,Offset.Zero) {
            drawRect(cream,Offset(-10f,-8f),Size(20f,15f),style=Stroke(1.6f))
            drawLine(cream,Offset(-12f,-10f),Offset(12f,-10f),2f,StrokeCap.Round)
            drawLine(cream,Offset(-12f,9f),Offset(12f,9f),1.6f,StrokeCap.Round)
        }
    }
    translate(right,y) {
        scale(u,u,Offset.Zero) {
            drawCircle(brass,5.6f,Offset(0f,0f))
            for (i in 0..7) {
                val a = PI.toFloat() * i *.25f
                val dir = Offset(sin(a),cos(a))
                drawLine(brass,dir*8.5f,dir*11.5f,1.5f,StrokeCap.Round)
            }
        }
    }
}

@Composable
private fun Ruler(d: Int, mark: Int?, large: Boolean, move: (Int) -> Unit) {
    val enlarged = LocalDensity.current.fontScale > 1.05f
    val pad = (if (large) 62 else 48) + when {
        LocalDensity.current.fontScale > 1.3f -> 16
        enlarged -> 8
        else -> 0
    }
    val latest by rememberUpdatedState(move)
    val saved by rememberUpdatedState(mark)
    var focus by remember { mutableStateOf(false) }
    BoxWithConstraints(Modifier.fillMaxWidth().height(if(large) 76.dp else 68.dp)
        .border(1.dp,if(focus) brass else Color.Transparent,RoundedCornerShape(7.dp))
        .semantics {
            contentDescription="토끼의 바닥 위치"
            stateDescription="천 밑에서 " + cm(d) + " cm"
            progressBarRangeInfo=ProgressBarRangeInfo(d/10f, 0f..119.9f, steps=lamp-2)
            setProgress { latest((it*10f).roundToInt()); true }
        }
        .onFocusChanged { focus=it.isFocused }.focusable()
        .pointerHoverIcon(PointerIcon.Hand)
        .pointerInput(pad, large) {
            awaitEachGesture {
                val down=awaitFirstDown(requireUnconsumed=false)
                val inset=pad.dp.toPx()
                val length=(size.width-2*inset).coerceAtLeast(1f)
                fun pick(x: Float) = latest(((x-inset)/length*lamp).roundToInt())
                val axis = (if(large) 27 else 23).dp.toPx()
                val at = saved?.takeIf {
                    val dx = abs(down.position.x - (inset + length*it/lamp))
                    val dy = down.position.y - axis
                    // 깃발 머리는 여유 있게, 세로선은 그려진 폭만 선택한다.
                    (dy <= -8.dp.toPx() && dx <= 10.dp.toPx()) ||
                        (dy <= 18.dp.toPx() && dx <= 1.dp.toPx())
                }
                down.consume()
                var pending = at != null
                if (!pending) pick(down.position.x)
                do {
                    val event=awaitPointerEvent()
                    val p=event.changes.firstOrNull { it.id == down.id } ?: break
                    p.consume()
                    if (pending && abs(p.position.x - down.position.x) > 2.dp.toPx()) pending = false
                    if (!pending) pick(p.position.x)
                    else if (!p.pressed && at != null) latest(at)
                } while(p.pressed)
            }
        }) {
        val span = maxWidth - pad.dp*2
        Canvas(Modifier.fillMaxSize()) {
            val u = 1.dp.toPx()
            val inset=pad*u
            val len=size.width-2*inset
            val axis = (if(large) 27f else 23f)*u
            fun point(at: Int, delta: Float=0f) =
                Offset(inset + len*at/lamp,axis+delta*u)
            val center = (if(enlarged) 21 else 16) * u
            endpoints(center,size.width-center,axis)
            drawLine(Color(0xFF696473),point(0),point(lamp),3.5f*u,StrokeCap.Round)
            drawLine(brass,point(0),point(d),3.5f*u,StrokeCap.Round)
            for(i in 0..120) {
                val height = when {
                    i%10==0 -> 17f
                    i%5==0 -> 13f
                    else -> 9f
                }
                drawLine(if(i%10==0) Color(0xFFC7BFCC) else Color(0xFF756F80),
                    point(i*10,5f),point(i*10,height),if(i%10==0) 1.6f*u else u)
            }
            if(mark!=null) {
                drawLine(aqua,point(mark,-15f),point(mark,18f),2f*u)
                val origin=point(mark,-22f)
                drawPath(shape {
                    moveTo(origin.x-8*u,origin.y)
                    lineTo(origin.x+8*u,origin.y)
                    lineTo(origin.x+8*u,origin.y+5*u)
                    lineTo(origin.x,origin.y+10*u)
                    lineTo(origin.x-8*u,origin.y+5*u)
                },aqua)
            }
            drawCircle(deck,12f*u,point(d))
            drawCircle(brass,10f*u,point(d))
            drawLine(night,point(d,-4f),point(d,4f),2f*u,StrokeCap.Round)
        }
        val top = if(large) 47.dp else 42.dp
        for(i in 0..12) {
            val x=pad.dp+span*(i/12f)
            Box(Modifier.offset(x-20.dp,top).width(40.dp),contentAlignment=Alignment.Center) {
                Words((i*10).toString(),if(large) 14 else 12,quiet)
            }
        }
        val endWidth = if(enlarged) 42.dp else 32.dp
        Box(Modifier.offset(0.dp,top).width(endWidth),contentAlignment=Alignment.Center) {
            Words("천",if(large) 14 else 12)
        }
        Box(Modifier.offset(maxWidth-endWidth,top).width(endWidth),contentAlignment=Alignment.Center) {
            Words("등불",if(large) 14 else 12,brass)
        }
    }
}

@Composable
private fun Shortcut(keys: String, caption: String, size: Int) {
    Row(verticalAlignment=Alignment.CenterVertically,horizontalArrangement=Arrangement.spacedBy(6.dp)) {
        Box(Modifier.background(Color(0xFF393542),RoundedCornerShape(4.dp))
            .padding(horizontal=6.dp,vertical=1.dp)) { Words(keys,size,cream) }
        Words(caption,size,quiet)
    }
}

@Composable
fun App() {
    var distance by remember { mutableIntStateOf(0) }
    var mark by remember { mutableStateOf<Int?>(null) }
    val home = remember { FocusRequester() }
    LaunchedEffect(Unit) { home.requestFocus() }
    val move: (Int) -> Unit = { distance=it.coerceIn(0,lamp-1) }
    val rememberHere: () -> Unit = { mark=distance }
    val recall: () -> Unit = { mark?.let(move) }

    BoxWithConstraints(Modifier.fillMaxSize().background(night)
        .onPreviewKeyEvent { e ->
            val step = if(e.isShiftPressed) 10 else 1
            if(e.type!=KeyEventType.KeyDown || e.isCtrlPressed || e.isAltPressed || e.isMetaPressed) false
            else when(e.key) {
                Key.DirectionRight, Key.DirectionUp -> { move(distance+step); true }
                Key.DirectionLeft, Key.DirectionDown -> { move(distance-step); true }
                Key.PageUp -> { move(distance+100); true }
                Key.PageDown -> { move(distance-100); true }
                Key.MoveHome -> { move(0); true }
                Key.MoveEnd -> { move(lamp-1); true }
                Key.M -> { rememberHere(); true }
                Key.R -> { recall(); true }
                Key.Delete -> { home.requestFocus(); mark=null; true }
                else -> false
            }
        }
        .focusRequester(home).focusable()) {
        val large = maxWidth >= 1000.dp && maxHeight >= 700.dp
        val margin = if(large) 40.dp else 24.dp
        val gap = if(large) 12.dp else 8.dp
        val enlarged = LocalDensity.current.fontScale > 1.05f
        val buttonWidth = if(large) 46 else 40
        val extra = if(enlarged) 20 else 0
        val b = buttonWidth + extra
        val font = if(large) 16 else 14
        val mini = if(large) 14 else 12
        val here = mark==distance
        val shortHeader = !large && LocalDensity.current.fontScale > 1.25f
        Column(Modifier.fillMaxSize()) {
            Row(Modifier.fillMaxWidth().height(if(large) 64.dp else 54.dp)
                .padding(horizontal=margin),verticalAlignment=Alignment.CenterVertically) {
                Icon(Motif.Moon,brass,if(large) 37 else 31)
                Spacer(Modifier.width(10.dp))
                Words("풀숲의 토끼",if(large) 22 else 19,cream,FontWeight.Bold)
                Spacer(Modifier.width(15.dp))
                Box(Modifier.width(1.dp).height(16.dp).background(Color(0xFF514B59)))
                Spacer(Modifier.width(15.dp))
                when {
                    distance == lamp-1 -> Words(if(shortHeader) "등불 바로 앞 ←" else "등불 바로 앞   ← 천 쪽으로",font,brass)
                    distance > rim -> Words(if(shortHeader) "귀 끝이 잘려요 ←" else "귀 끝이 잘려요   ← 천 쪽으로",font,brass)
                    distance == rim -> Words(if(shortHeader) "귀 끝이 닿아요" else "귀 끝이 천 윗단에 닿아요",font,brass)
                    else -> Words("그림자극 연습",font,quiet)
                }
                Spacer(Modifier.weight(1f))
                Words("객석 시점",font,brass)
                Spacer(Modifier.width(15.dp))
                Words(if(shortHeader) "천 100×60 cm · 토끼 16 cm"
                      else "천 100 × 60 cm     ·     토끼 16 cm",font,quiet)
            }
            Theatre(distance,Modifier.fillMaxWidth().weight(1f))
            Column(Modifier.fillMaxWidth().height(((if(large) 188 else 170) + extra).dp)
                .background(deck).padding(horizontal=margin)) {
                Spacer(Modifier.height(if(large) 18.dp else 15.dp))
                Row(Modifier.fillMaxWidth().height(b.dp),verticalAlignment=Alignment.CenterVertically) {
                    Words("천 밑에서",if(enlarged && !large) 13 else font,quiet)
                    Spacer(Modifier.width(if(enlarged) 10.dp else 14.dp))
                    Press("0.1 cm 줄이기",buttonWidth,b,enabled=distance > 0,action={move(distance-1)}) {
                        Icon(Motif.Minus,it)
                    }
                    val reading = (if(large) 158 else 120) + if(enlarged) 18 else 0
                    Box(Modifier.width(reading.dp),contentAlignment=Alignment.Center) {
                        Row(verticalAlignment=Alignment.CenterVertically,
                            horizontalArrangement=Arrangement.spacedBy(5.dp)) {
                            Words(cm(distance),if(large) 30 else if(enlarged) 23 else 26,brass,FontWeight.Bold)
                            Words("cm",font,brass)
                        }
                    }
                    Press("0.1 cm 늘리기",buttonWidth,b,enabled=distance < lamp-1,action={move(distance+1)}) {
                        Icon(Motif.Plus,it)
                    }
                    Spacer(Modifier.weight(1f))
                    Press("처음으로",if(large) 129 else if(enlarged) 88 else 104,b,action={move(0)}) { color ->
                        Row(verticalAlignment=Alignment.CenterVertically,
                            horizontalArrangement=Arrangement.spacedBy(6.dp)) {
                            Icon(Motif.Previous,color,16)
                            Words(if(enlarged) "처음" else "처음으로",font,color)
                        }
                    }
                    Spacer(Modifier.width(gap))
                    val saveLabel=when {
                        here -> "표시됨"
                        mark==null -> if(enlarged) "표시하기" else "여기에 표시"
                        enlarged -> "표시 이동"
                        else -> "표시 옮기기"
                    }
                    Press(saveLabel,if(large) 157 else 127,b,
                        fill=if(here) Color(0xFF27423F) else brass,
                        content=if(here) aqua else night, action=rememberHere) { color ->
                        Row(verticalAlignment=Alignment.CenterVertically,
                            horizontalArrangement=Arrangement.spacedBy(6.dp)) {
                            Icon(Motif.Flag,color)
                            Words(saveLabel,font,color,FontWeight.Bold)
                        }
                    }
                    Spacer(Modifier.width(gap))
                    val label=mark?.let { "표시로  " + cm(it) + " cm" } ?: "표시 없음"
                    val recallWidth = if(large) {
                        if(enlarged) 220 else 197
                    } else if(enlarged) 178 else 162
                    Press(label,recallWidth,b,enabled=mark!=null,
                        fill=Color(0xFF263C3B),content=aqua,action=recall) { color ->
                        Row(verticalAlignment=Alignment.CenterVertically,
                            horizontalArrangement=Arrangement.spacedBy(6.dp)) {
                            if(large || !enlarged) Icon(Motif.Return,color,17)
                            Words(label,font,color)
                        }
                    }
                    Spacer(Modifier.width(4.dp))
                    Press("표시 지우기",buttonWidth,b,enabled=mark!=null,action={
                        home.requestFocus()
                        mark=null
                    }) { Icon(Motif.Remove,it) }
                }
                Spacer(Modifier.height(5.dp))
                Ruler(distance,mark,large) { move(it); home.requestFocus() }
                Row(Modifier.fillMaxWidth().weight(1f),verticalAlignment=Alignment.CenterVertically,
                    horizontalArrangement=Arrangement.SpaceBetween) {
                    Words(if(enlarged) "줄자를 끌어 보세요" else "줄자를 끌어 토끼를 움직여 보세요",mini,quiet)
                    Shortcut("← →","0.1 cm",mini)
                    Shortcut("Shift + ← →","1 cm",mini)
                    Shortcut("Home","처음",mini)
                    Shortcut("M","표시",mini)
                    Shortcut("R","표시로",mini)
                }
                Spacer(Modifier.height(6.dp))
            }
        }
    }
}
