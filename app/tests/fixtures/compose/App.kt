@file:OptIn(androidx.compose.ui.text.ExperimentalTextApi::class)

import androidx.compose.foundation.*
import androidx.compose.foundation.layout.*
import androidx.compose.foundation.text.BasicText
import androidx.compose.foundation.text.BasicTextField
import androidx.compose.runtime.*
import androidx.compose.ui.Alignment
import androidx.compose.ui.Modifier
import androidx.compose.ui.graphics.Color
import androidx.compose.ui.platform.LocalWindowInfo
import androidx.compose.ui.semantics.Role
import androidx.compose.ui.text.TextStyle
import androidx.compose.ui.text.font.FontFamily
import androidx.compose.ui.text.style.TextOverflow
import androidx.compose.ui.unit.dp
import androidx.compose.ui.unit.sp

@Composable
fun App() {
    var name by remember { mutableStateOf("") }
    var count by remember { mutableIntStateOf(0) }
    val style = TextStyle(color = Color(0xff1d333b), fontSize = 17.sp,
                          fontFamily = FontFamily("Noto Sans CJK KR"))
    Column(Modifier.fillMaxSize().background(Color(0xffefeadd)).padding(16.dp)) {
        Box(Modifier.fillMaxWidth().height(56.dp).background(Color(0xff1e5a56))
            .clickable(role = Role.Button, onClickLabel = "한 장 더") { count++ },
            contentAlignment = Alignment.Center) {
            BasicText("사진 $count 장", style = style.copy(color = Color.White))
        }
        Spacer(Modifier.height(12.dp))
        BasicTextField(name, { name = it },
            Modifier.fillMaxWidth().height(56.dp).background(Color.White).padding(8.dp),
            singleLine = true, textStyle = style)
        val width = LocalWindowInfo.current.containerSize.width
        BasicText("폭 $width", style = style)
        BasicText("말줄임 확인을 위해 긴 이름을 넣은 앨범 $count", Modifier.width(96.dp),
            style = style, maxLines = 1, overflow = TextOverflow.Ellipsis)
        Column(Modifier.weight(1f).fillMaxWidth().verticalScroll(rememberScrollState())) {
            repeat(18) {
                BasicText("장면 " + (it + 1), Modifier.fillMaxWidth().height(44.dp), style = style)
            }
        }
    }
}
