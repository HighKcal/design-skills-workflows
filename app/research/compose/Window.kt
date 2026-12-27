import androidx.compose.runtime.LaunchedEffect
import androidx.compose.runtime.withFrameNanos
import androidx.compose.ui.unit.dp
import androidx.compose.ui.window.Window
import androidx.compose.ui.window.application
import androidx.compose.ui.window.rememberWindowState
import java.io.File

/** A single ordinary Compose Desktop window. No input injection in this launcher. */
fun main(args: Array<String>) = application {
    val state = rememberWindowState(width = args[0].toInt().dp, height = args[1].toInt().dp)
    Window(onCloseRequest = ::exitApplication, title = args[2], state = state) {
        App()
        if (args.size == 4) {
            LaunchedEffect(window) {
                repeat(3) { withFrameNanos { } }
                File(args[3]).writeText(window.renderApi.toString())
            }
        }
    }
}
