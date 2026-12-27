@file:OptIn(androidx.compose.ui.text.ExperimentalTextApi::class)
import androidx.compose.foundation.*
import androidx.compose.foundation.layout.*
import androidx.compose.foundation.gestures.*
import androidx.compose.foundation.shape.RoundedCornerShape
import androidx.compose.foundation.text.BasicText
import androidx.compose.runtime.*
import androidx.compose.ui.*
import androidx.compose.ui.draw.*
import androidx.compose.ui.focus.*
import androidx.compose.ui.geometry.*
import androidx.compose.ui.graphics.*
import androidx.compose.ui.graphics.drawscope.*
import androidx.compose.ui.input.key.*
import androidx.compose.ui.input.pointer.*
import androidx.compose.ui.semantics.*
import androidx.compose.ui.text.TextStyle
import androidx.compose.ui.text.font.*
import androidx.compose.ui.unit.*
import kotlin.math.*

private val navy=Color(0xff19202A)
private val white=Color(0xffF3EEE5)
private val yellow=Color(0xffF6B652)
private val ink=Color(0xff211C23)
private val face=FontFamily("Noto Sans CJK KR")
@Composable private fun Label(s:String, large:Boolean=false) = BasicText(s, style=TextStyle(
    color=white, fontSize=if(large) 21.sp else 14.sp, fontFamily=face,
    fontWeight=if(large) FontWeight.Bold else FontWeight.Medium))
@Composable private fun Button(s:String,action:()->Unit){
    Box(Modifier.background(Color(0xff35404C), RoundedCornerShape(6.dp))
       .clickable(role=Role.Button,onClick=action).padding(14.dp,10.dp)){Label(s)}
}
@Composable private fun Stage(d:Int){
    Canvas(Modifier.aspectRatio(5/3f)){
        drawRect(Brush.radialGradient(listOf(Color(0xfffff5d4),Color(0xffD48958)),
            Offset(size.width/2,size.height),size.width*.8f))
        clipRect {
            val k = size.width/100
            translate(size.width/2,size.height) {
                scale(k,-k,Offset.Zero) {
                    val m=1200f/(1200-d)
                    scale(m,m,Offset.Zero){
                        drawCircle(ink,3.1f,Offset(0f,7.4f))
                        drawCircle(ink,4f,Offset(0f,3.5f))
                        for (side in listOf(-1f,1f)) scale(side,1f,Offset.Zero){
                            drawPath(Path().apply{
                                moveTo(.4f,9f); cubicTo(.33f,11f,1.2f,16f,2.15f,16f)
                                cubicTo(3.35f,16f,3.2f,12f,1.95f,9f);close()
                            },ink)
                        }
                    }
                    drawPath(Path().apply { moveTo(-50f,0f); lineTo(-50f,13f)
                        cubicTo(-28f,13f,-13f,30f,0f,30f)
                        cubicTo(18f,30f,28f,11f,50f,11f)
                        lineTo(50f,0f);close()
                    },ink)
                    for((x,y,h) in listOf(Triple(-7f,29f,5f),Triple(-9f,28f,3f),Triple(3f,29f,2f),Triple(9f,29f,4f))){
                        drawPath(Path().apply{moveTo(x-1,y-1);lineTo(x+1,y+h);lineTo(x+1,y-1);close()},ink)
                    }
                }
            }
        }
    }
}
@Composable private fun Track(d:Int,mark:Int?,vert:Boolean,move:(Int)->Unit){
    val last by rememberUpdatedState(move)
    Canvas(Modifier.fillMaxSize().pointerInput(vert){
        awaitEachGesture {
            val down=awaitFirstDown(requireUnconsumed=false)
            down.consume()
            fun pick(pt:Offset){
                val r=(if(vert) size.height-pt.y else pt.x)-14f
                val length=(if(vert) size.height else size.width)-28f
                last((r/length*1200).roundToInt().coerceIn(0,1199))
            }
            pick(down.position)
            do {
                val e=awaitPointerEvent()
                val p=e.changes.first()
                p.consume()
                pick(p.position)
            } while (p.pressed)
        }
    }){
        fun pt(v:Int,dy:Float=0f):Offset {
            val f=v/1200f
            return if(vert) Offset(size.width/2-dy,size.height-14-(size.height-28)*f)
            else Offset(14+(size.width-28)*f,size.height/2+dy)
        }
        for(i in 0..1200 step 10) drawLine(Color(0xff8d939b),pt(i,5f),pt(i,if(i%100==0)22f else 13f),1f)
        drawLine(white,pt(0),pt(1200),3f)
        drawLine(yellow,pt(0),pt(d),3f)
        if(mark!=null) drawLine(Color(0xffAAE2D4),pt(mark,-22f),pt(mark,20f),4f)
        drawCircle(yellow,10f,pt(d))
    }
}
@Composable fun App() {
    var d by remember {mutableIntStateOf(0)}
    var tape by remember {mutableStateOf<Int?>(null)}
    val fr=remember { FocusRequester() }
    LaunchedEffect(Unit){ fr.requestFocus() }
    val move:(Int)->Unit={d=it.coerceIn(0,1199)}
    val control=Modifier.fillMaxSize().background(navy).onPreviewKeyEvent{
        if(it.type!=KeyEventType.KeyDown) false else when(it.key){
            Key.DirectionRight, Key.DirectionUp->{move(d+1);true}
            Key.DirectionLeft, Key.DirectionDown->{move(d-1);true}
            Key.MoveHome->{move(0);true}
            Key.MoveEnd->{move(1199);true}
            Key.M->{tape=d;true}
            Key.R->{tape?.let(move);true}
            else->false
        }
    }.focusRequester(fr).focusable().padding(20.dp)
    Column(control, verticalArrangement=Arrangement.spacedBy(8.dp)){
        Row(Modifier.fillMaxWidth(), horizontalArrangement=Arrangement.SpaceBetween){
            Label("풀숲의 토끼",true)
            Label("객석에서 보는 천     100 × 60 cm")
        }
        Box(Modifier.fillMaxWidth().weight(1f),contentAlignment=Alignment.Center){ Stage(d) }
        Row(Modifier.fillMaxWidth(),verticalAlignment=Alignment.CenterVertically,horizontalArrangement=Arrangement.spacedBy(14.dp)){
            Label("천에서 "+d/10+"."+d%10+" cm",true)
            Spacer(Modifier.weight(1f))
            Button("처음"){move(0)}
            Button("여기에 표시"){tape=d}
            Button(tape?.let{ "표시로   "+it/10+"."+it%10 }?:"표시 없음"){tape?.let(move)}
        }
        Row(Modifier.fillMaxWidth().height(48.dp),verticalAlignment=Alignment.CenterVertically){
            Label("천  0")
            Box(Modifier.weight(1f)){Track(d,tape,false,move)}
            Label("120  등불")
        }
    }
}

