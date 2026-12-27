@file:OptIn(androidx.compose.ui.text.ExperimentalTextApi::class)
import androidx.compose.foundation.*
import androidx.compose.foundation.layout.*
import androidx.compose.foundation.gestures.*
import androidx.compose.foundation.text.BasicText
import androidx.compose.runtime.*
import androidx.compose.ui.*
import androidx.compose.ui.geometry.*
import androidx.compose.ui.graphics.*
import androidx.compose.ui.graphics.drawscope.*
import androidx.compose.ui.input.pointer.*
import androidx.compose.ui.input.key.*
import androidx.compose.ui.focus.*
import androidx.compose.ui.text.*
import androidx.compose.ui.text.font.*
import androidx.compose.ui.unit.*
import kotlin.math.*

private val base= Color(0xff20232a)
private val beam= Color(0xffffc572)
@Composable private fun Label(s:String,c:Color=Color.White) = BasicText(s,style=TextStyle(color=c,fontFamily=FontFamily("Noto Sans CJK KR"),fontSize=16.sp))
@Composable fun App() {
    var d by remember { mutableIntStateOf(0) }
    var mark by remember { mutableStateOf<Int?>(null) }
    val focus = remember { FocusRequester() }
    fun slide(i:Int) { d = i.coerceIn(0,119) }
    val stepper=Modifier.onPreviewKeyEvent { e ->
        if (e.type!=KeyEventType.KeyDown) false else when (e.key) {
            Key.DirectionRight -> {slide(d+1);true}
            Key.DirectionLeft -> {slide(d-1);true}
            Key.MoveHome -> {slide(0);true}
            Key.MoveEnd -> {slide(119);true}
            Key.M -> {mark=d;true}
            Key.G -> {mark?.let {slide(it)};true}
            Key.Delete -> {mark=null;true}
            else -> false
        }
    }.focusRequester(focus).focusable()
    LaunchedEffect(Unit) {focus.requestFocus()}
    Column(stepper.fillMaxSize().background(base).padding(20.dp),horizontalAlignment=Alignment.CenterHorizontally) {
        Row(Modifier.fillMaxWidth().height(36.dp),verticalAlignment=Alignment.CenterVertically,horizontalArrangement=Arrangement.SpaceBetween) {
            Label("풀숲의 토끼   /   객석")
            Label("100 × 60 cm",beam)
        }
        BoxWithConstraints(Modifier.fillMaxWidth().weight(1f),contentAlignment=Alignment.Center) {
            Canvas(Modifier.width(minOf(maxWidth,maxHeight*5/3)).aspectRatio(5f/3f)) {
                drawRect(Brush.radialGradient(listOf(Color(0xffffefc6),Color(0xffd18850)),center=Offset(size.width/2,size.height*.66f),radius=size.width*.68f))
                val unit=size.width/100f
                val s=120f/(120-d)*unit
                val x=size.width/2;val y=size.height
                clipRect {
                    drawCircle(base,3.2f*s,Offset(x,y-8*s))
                    for (i in listOf(-1,1)) drawOval(base,Offset(x+i*1.7f*s-.9f*s,y-16*s),Size(1.8f*s,7*s))
                    drawOval(base,Offset(-unit*15,unit*30),Size(130*unit,75*unit))
                }
            }
        }
        Row(Modifier.fillMaxWidth().height(48.dp),verticalAlignment=Alignment.CenterVertically,horizontalArrangement=Arrangement.SpaceBetween) {
            Label("천에서   $d cm",beam)
            Box(Modifier.clickable {mark=d}.padding(8.dp)){ Label("위치 표시   M") }
            Box(Modifier.clickable {d=0}.padding(8.dp)){ Label("처음") }
            Box(Modifier.clickable {mark?.let { slide(it) }}.padding(8.dp)){ Label(mark?.let {"표시 $it cm   G"}?:"표시 없음") }
        }
        Canvas(Modifier.fillMaxWidth().height(56.dp).pointerInput(Unit) {
            awaitEachGesture {
                val down=awaitFirstDown(requireUnconsumed=false)
                fun choose(x:Float) { slide(((x-16)*120/(size.width-32)).roundToInt()) }
                choose(down.position.x);down.consume()
                while(true) {
                    val c=awaitPointerEvent().changes.firstOrNull {it.id==down.id}?:break
                    if(!c.pressed)break
                    choose(c.position.x);c.consume()
                }
            }
        }) {
            val unit=(size.width-32)/120
            for(i in 0..120)drawLine(if(i<=d)beam else Color.Gray,Offset(16+i*unit,12f),Offset(16+i*unit,if(i%10==0)44f else 28f),2f)
            mark?.let {drawCircle(Color.White,5f,Offset(16+it*unit,50f))}
            drawCircle(beam,10f,Offset(16+d*unit,24f))
        }
        Row(Modifier.fillMaxWidth(),horizontalArrangement=Arrangement.SpaceBetween){Label("천");Label("등불")}
    }
}
