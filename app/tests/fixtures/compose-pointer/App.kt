@file:OptIn(androidx.compose.ui.ExperimentalComposeUiApi::class)
import androidx.compose.foundation.focusable
import androidx.compose.foundation.background
import androidx.compose.ui.focus.FocusRequester
import androidx.compose.ui.focus.focusRequester
import androidx.compose.ui.input.key.*
import androidx.compose.foundation.layout.*
import androidx.compose.runtime.*
import androidx.compose.ui.Modifier
import androidx.compose.ui.graphics.Color
import androidx.compose.ui.input.pointer.*
import androidx.compose.ui.semantics.*

@Composable
fun App() {
    var log by remember { mutableStateOf("") }
    var drops by remember { mutableIntStateOf(0) }
    var keys by remember { mutableStateOf("") }
    val here = remember { FocusRequester() }
    LaunchedEffect(Unit) { here.requestFocus() }
    Box(Modifier.fillMaxSize().background(if (drops == 0) Color.White else Color.Green)
        .focusRequester(here)
        .onPreviewKeyEvent { e ->
            if (e.type == KeyEventType.KeyDown) {
                if (e.key == Key.R && e.isShiftPressed) keys += "R"
                if (e.key == Key.Nine && !e.isShiftPressed) keys += "9"
                if (e.key == Key.M && e.isCtrlPressed) keys += "M"
            }
            true
        }
        .focusable()
        .semantics {
            stateDescription = "drops=$drops keys=$keys"
            contentDescription = log
        }
        .pointerInput(Unit) {
            awaitPointerEventScope {
                var moves = 0
                var armed = false
                while (true) {
                    val e = awaitPointerEvent(PointerEventPass.Initial)
                    val c = e.changes.single()
                    val primary = e.buttons.isPrimaryPressed
                    val button = when (e.button) {
                        PointerButton.Primary -> "Primary"
                        null -> "-"
                        else -> e.button.toString()
                    }
                    log += listOf(e.type, c.type, button, primary, c.previousPressed, c.pressed,
                        c.position.x, c.position.y, c.uptimeMillis).joinToString(" ") + "\n"
                    if (e.type == PointerEventType.Press) {
                        armed = c.type == PointerType.Mouse && primary && e.button == PointerButton.Primary && c.pressed
                        moves = 0
                    }
                    if (e.type == PointerEventType.Move && armed && c.pressed && primary) moves++
                    if (e.type == PointerEventType.Release) {
                        if (armed && moves == 12 && e.button == PointerButton.Primary && !primary && !c.pressed &&
                            c.position.x == 156f && c.position.y == 96f) drops++
                        armed = false
                    }
                }
            }
        })
}
