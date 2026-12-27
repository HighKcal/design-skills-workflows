@file:OptIn(androidx.compose.ui.text.ExperimentalTextApi::class)
import androidx.compose.foundation.*
import androidx.compose.foundation.layout.*
import androidx.compose.foundation.gestures.*
import androidx.compose.foundation.text.BasicText
import androidx.compose.foundation.shape.RoundedCornerShape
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
import androidx.compose.ui.semantics.Role
import kotlin.math.*

private val ink=Color(0xff22252c)
private val clay=Color(0xffa5341a)
private val paper=Color(0xfffaf4e8)
@Composable private fun Label(s:String,c:Color=ink,n:Int=16) = BasicText(s,style=TextStyle(color=c,fontFamily=FontFamily("Noto Sans CJK KR"),fontSize=n.sp))
@Composable private fun Button(s:String,act:()->Unit){
    val interactions=remember{androidx.compose.foundation.interaction.MutableInteractionSource()}
    var focused by remember{mutableStateOf(false)}
    Box(Modifier.fillMaxWidth().height(42.dp).onFocusChanged{focused=it.isFocused}.background(if(focused)clay else ink,RoundedCornerShape(8.dp)).clickable(interactionSource=interactions,indication=null,role=Role.Button,onClick=act),contentAlignment=Alignment.Center){Label(s,paper)}
}
@Composable fun App() {
    var d by remember { mutableIntStateOf(0) }
    var mark by remember { mutableStateOf<Int?>(null) }
    var crop by remember {mutableStateOf(false)}
    val focus = remember { FocusRequester() }
    fun slide(i:Int) {d=i.coerceIn(0,1190)}
    val tab=Modifier.onPreviewKeyEvent {e->
        if(e.type!=KeyEventType.KeyDown) false else when(e.key){
            Key.DirectionUp -> {slide(d+if(e.isShiftPressed)10 else 1);true}
            Key.DirectionDown -> {slide(d-if(e.isShiftPressed)10 else 1);true}
            Key.Spacebar -> {crop=!crop;true}
            else -> false
        }
    }.focusRequester(focus).focusable()
    LaunchedEffect(Unit) {focus.requestFocus()}
    Row(tab.fillMaxSize().background(paper).padding(20.dp),verticalAlignment=Alignment.CenterVertically,horizontalArrangement=Arrangement.spacedBy(20.dp)) {
        Column(Modifier.weight(1f),verticalArrangement=Arrangement.spacedBy(16.dp)){
            Label("토끼와 풀숲",ink,23)
            Canvas(Modifier.fillMaxWidth().aspectRatio(5f/3f).clickable {crop=!crop}){
                drawRect(Brush.radialGradient(listOf(Color(0xfffff2b8),Color(0xffef9852)),center=center,radius=size.width*.62f))
                val unit=size.width/100f*(if(crop)2.5f else 1f)
                val s=1200f/(1200-d)*unit
                val x=size.width/2;val y=size.height/2+unit*30
                clipRect {
                    drawCircle(ink,3.2f*s,Offset(x,y-8*s))
                    for (i in listOf(-1,1)) rotate(10f*i,Offset(x,y-9*s)) {drawOval(ink,Offset(x+i*.85f*s-.95f*s,y-16*s),Size(1.9f*s,7*s))}
                    drawOval(ink,Offset(x-unit*65,y-unit*30),Size(130*unit,75*unit))
                    for(i in -14..14) {
                        val b=x+i*unit*3.6f
                        val v=y-unit*(27-.05f*i*i)
                        val path=Path().apply{ moveTo(b,v+unit*4);lineTo(b-unit*1.5f,v-unit*(4f+sin(i*1.5f)*1.8f));lineTo(b+unit*3,v+unit*4);close() }
                        drawPath(path,ink)
                    }
                }
            }
            Label(if(crop)"전체 보기   Space" else "가운데 확대   Space",clay)
        }
        Column(Modifier.fillMaxHeight().width(60.dp),horizontalAlignment=Alignment.CenterHorizontally){
            Label("등불")
            Canvas(Modifier.weight(1f).fillMaxWidth().pointerInput(Unit) {
                awaitEachGesture {
                    val down=awaitFirstDown(false)
                    fun choose(y:Float) { slide(((size.height-y-16)*1200/(size.height-32)).roundToInt()) }
                    choose(down.position.y);down.consume()
                    while(true) {
                        val c=awaitPointerEvent().changes.firstOrNull {it.id==down.id}?:break
                        if(!c.pressed)break
                        choose(c.position.y);c.consume()
                    }
                }
            }) {
                val unit=(size.height-32)/120
                for(i in 0..120)drawLine(if(i*10<=d)clay else Color.Gray,Offset(16f,16+(120-i)*unit),Offset(if(i%10==0)44f else 28f,16+(120-i)*unit),2f)
                mark?.let {drawCircle(ink,5f,Offset(50f,16+(120-it/10f)*unit))}
                drawCircle(clay,10f,Offset(24f,16+(120-d/10f)*unit))
            }
            Label("천")
        }
        Column(Modifier.width(150.dp),verticalArrangement=Arrangement.spacedBy(14.dp)) {
            Label("천에서")
            Label("${d/10}.${d%10} cm",clay,28)
            Button("+ 0.1 cm"){slide(d+1)}
            Button("− 0.1 cm"){slide(d-1)}
            Button("표시하기"){mark=d}
            Button("처음부터"){d=0}
            mark?.let{v->Button("${v/10}.${v%10} cm로"){slide(v)}}
        }
    }
}
