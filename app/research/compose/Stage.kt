@file:OptIn(androidx.compose.ui.InternalComposeUiApi::class)

import androidx.compose.runtime.*
import androidx.compose.ui.geometry.Offset
import androidx.compose.ui.graphics.asComposeCanvas
import androidx.compose.ui.input.key.*
import androidx.compose.ui.input.pointer.PointerButton
import androidx.compose.ui.input.pointer.PointerEventType
import androidx.compose.ui.input.pointer.PointerType
import androidx.compose.ui.platform.PlatformContext
import androidx.compose.ui.platform.WindowInfo
import androidx.compose.ui.scene.CanvasLayersComposeScene
import androidx.compose.ui.semantics.*
import androidx.compose.ui.text.TextLayoutResult
import androidx.compose.ui.unit.Density
import androidx.compose.ui.unit.IntSize
import java.awt.event.KeyEvent as AwtKey
import java.io.File
import java.util.Base64
import org.jetbrains.skia.Surface

private class Viewport(initial: IntSize) : PlatformContext by PlatformContext.Empty,
    WindowInfo, PlatformContext.SemanticsOwnerListener {
    val owners = mutableListOf<SemanticsOwner>()
    override val windowInfo get() = this
    override val isWindowFocused get() = true
    override var containerSize by mutableStateOf(initial)
    override val semanticsOwnerListener get() = this
    override fun onSemanticsOwnerAppended(semanticsOwner: SemanticsOwner) { owners.add(semanticsOwner) }
    override fun onSemanticsOwnerRemoved(semanticsOwner: SemanticsOwner) { owners.remove(semanticsOwner) }
    override fun onSemanticsChange(semanticsOwner: SemanticsOwner) {}
    override fun onLayoutChange(semanticsOwner: SemanticsOwner, semanticsNodeId: Int) {}
}

// The merged tree describes groups. Unmerged labels give the local text layout.
private fun describe(node: SemanticsNode): Map<String, Any?> {
    val c = node.config
    val b = node.boundsInWindow
    val layouts = mutableListOf<TextLayoutResult>()
    val success = c.getOrNull(SemanticsActions.GetTextLayoutResult)?.action?.invoke(layouts)
    return mapOf(
        "id" to node.id, "parent" to node.parent?.id,
        "bounds" to listOf(b.left, b.top, b.right, b.bottom),
        "size" to listOf(node.size.width, node.size.height),
        "text" to c.getOrNull(SemanticsProperties.Text)?.map { it.text },
        "editable" to c.getOrNull(SemanticsProperties.EditableText)?.text,
        "selection" to c.getOrNull(SemanticsProperties.TextSelectionRange)?.let { listOf(it.start, it.end) },
        "description" to c.getOrNull(SemanticsProperties.ContentDescription),
        "role" to c.getOrNull(SemanticsProperties.Role)?.toString(),
        "state" to c.getOrNull(SemanticsProperties.StateDescription),
        "checked" to c.getOrNull(SemanticsProperties.ToggleableState)?.toString(),
        "selected" to c.getOrNull(SemanticsProperties.Selected),
        "focus" to c.getOrNull(SemanticsProperties.Focused),
        "disabled" to (SemanticsProperties.Disabled in c),
        "click" to (SemanticsActions.OnClick in c),
        "clickLabel" to c.getOrNull(SemanticsActions.OnClick)?.label,
        "layouts" to if (success == true) layouts.map { layout ->
            val last = layout.lineCount - 1
            mapOf("overflow" to layout.hasVisualOverflow, "lines" to layout.lineCount,
                "widthOverflow" to layout.didOverflowWidth, "heightOverflow" to layout.didOverflowHeight,
                "exceededLines" to layout.multiParagraph.didExceedMaxLines,
                "overflowMode" to layout.layoutInput.overflow.toString(),
                "length" to layout.layoutInput.text.length,
                "end" to if (last >= 0) layout.getLineEnd(last) else null,
                "visibleEnd" to if (last >= 0) layout.getLineEnd(last, visibleEnd = true) else null,
                "paragraph" to listOf(layout.multiParagraph.width, layout.multiParagraph.height),
                "layout" to listOf(layout.size.width, layout.size.height),
                "reportsEllipsis" to (0 until layout.lineCount).any { layout.isLineEllipsized(it) })
        } else null
    ).filterValues { it != null }
}

private fun json(value: Any?): String = when (value) {
    null -> "null"
    is String -> buildString {
        append('"')
        for (c in value) when {
            c == '\\' || c == '"' -> append('\\').append(c)
            c < ' ' || c.isSurrogate() -> append("\\u" + c.code.toString(16).padStart(4, '0'))
            else -> append(c)
        }
        append('"')
    }
    is Number -> value.toString().also { check(value.toDouble().isFinite()) }
    is Boolean -> value.toString()
    is List<*> -> value.joinToString(",", "[", "]") { json(it) }
    is Map<*, *> -> value.entries.joinToString(",", "{", "}") { json(it.key) + ":" + json(it.value) }
    else -> error("Invalid measurement")
}

private val namedKeys = mapOf(
    "TAB" to Key.Tab, "ENTER" to Key.Enter, "SPACE" to Key.Spacebar, "ESCAPE" to Key.Escape,
    "UP" to Key.DirectionUp, "LEFT" to Key.DirectionLeft, "RIGHT" to Key.DirectionRight,
    "A" to Key.A, "B" to Key.B, "C" to Key.C, "D" to Key.D, "E" to Key.E,
    "F" to Key.F, "G" to Key.G, "H" to Key.H, "I" to Key.I, "J" to Key.J,
    "K" to Key.K, "L" to Key.L, "M" to Key.M, "N" to Key.N, "O" to Key.O,
    "P" to Key.P, "Q" to Key.Q, "R" to Key.R, "S" to Key.S, "T" to Key.T,
    "U" to Key.U, "V" to Key.V, "W" to Key.W, "X" to Key.X, "Y" to Key.Y,
    "Z" to Key.Z, "0" to Key.Zero, "1" to Key.One, "2" to Key.Two, "3" to Key.Three,
    "4" to Key.Four, "5" to Key.Five, "6" to Key.Six, "7" to Key.Seven, "8" to Key.Eight,
    "9" to Key.Nine,
    "DOWN" to Key.DirectionDown, "BACKSPACE" to Key.Backspace, "DELETE" to Key.Delete,
    "HOME" to Key.MoveHome, "END" to Key.MoveEnd,
    "PAGEUP" to Key.PageUp, "PAGEDOWN" to Key.PageDown
)

fun main(args: Array<String>) {
    check(java.awt.GraphicsEnvironment.isHeadless())
    val out = File(args[1])
    val actions = File(args[0]).readLines().map { it.split('\t') }
    fun List<String>.sizeArg() = IntSize(this[1].toInt(), this[2].toInt())
    val host = Viewport(actions.first().sizeArg())
    val scene = CanvasLayersComposeScene(size = host.containerSize, platformContext = host)
    var surface = Surface.makeRasterN32Premul(host.containerSize.width, host.containerSize.height)
    var tick = 0L
    val keySource = java.awt.Canvas()
    fun draw() {
        surface.canvas.clear(0)
        scene.render(surface.canvas.asComposeCanvas(), ++tick * 16_000_000L)
    }
    fun pointer(event: PointerEventType, point: Offset, kind: PointerType, delta: Offset = Offset.Zero) {
        val changed = kind == PointerType.Mouse &&
            (event == PointerEventType.Press || event == PointerEventType.Release)
        scene.sendPointerEvent(event, point, delta, ++tick * 16L, kind,
            button = if (changed) PointerButton.Primary else null)
    }
    fun capture(name: String) {
        draw()
        surface.makeImageSnapshot().use { image ->
            checkNotNull(image.encodeToData()).use { File(out, "$name.png").writeBytes(it.bytes) }
        }
        check(host.owners.isNotEmpty()) { "No root semantics owner" }
        val layers = host.owners.map { owner ->
            mapOf("merged" to owner.getAllSemanticsNodes(mergingEnabled = true).map(::describe),
                  "unmerged" to owner.getAllSemanticsNodes(mergingEnabled = false).map(::describe))
        }
        File(out, "$name.json").writeText(json(mapOf("width" to host.containerSize.width,
            "height" to host.containerSize.height, "fontScale" to scene.density.fontScale,
            "timeMs" to tick * 16L, "layers" to layers)) + "\n")
    }
    try {
        scene.setContent { App() }
        repeat(3) { draw() }
        for (row in actions.drop(1)) {
            val op = row[0]
            fun point(i: Int) = Offset(row[i].toFloat(), row[i + 1].toFloat())
            when (op) {
                "shot" -> capture(row[1])
                "wait" -> repeat((row[1].toInt() + 15) / 16) { draw() }
                "resize" -> {
                    host.containerSize = row.sizeArg()
                    scene.size = host.containerSize
                    surface.close()
                    surface = Surface.makeRasterN32Premul(host.containerSize.width, host.containerSize.height)
                }
                "fontScale" -> scene.density = Density(1f, row[1].toFloat())
                "tap", "click", "drag", "mouseDrag", "mouseDragBeforeFrame" -> {
                    val dragging = op != "tap" && op != "click"
                    val type = if (op == "tap" || op == "drag") PointerType.Touch else PointerType.Mouse
                    val start = point(1)
                    if (type == PointerType.Mouse) pointer(PointerEventType.Move, start, type)
                    pointer(PointerEventType.Press, start, type)
                    if (op != "mouseDragBeforeFrame") draw()
                    val end = if (dragging) point(3) else start
                    if (dragging) for (i in 1..12) {
                        pointer(PointerEventType.Move, start + (end - start) * (i / 12f), type)
                        draw()
                    }
                    pointer(PointerEventType.Release, end, type)
                }
                "move" -> pointer(PointerEventType.Move, point(1), PointerType.Mouse)
                "scroll" -> pointer(PointerEventType.Scroll, point(1), PointerType.Mouse, point(3))
                "key" -> {
                    val parts = row[1].split("+")
                    val key = namedKeys.getValue(parts.last())
                    val handled = listOf(KeyEventType.KeyDown, KeyEventType.KeyUp).map { type ->
                        scene.sendKeyEvent(KeyEvent(key, type,
                            isShiftPressed = "SHIFT" in parts, isCtrlPressed = "CTRL" in parts))
                    }
                    println("key " + row[1] + " consumed=" + handled.any { it })
                }
                "text" -> {
                    val text = String(Base64.getDecoder().decode(row[1]), Charsets.UTF_8)
                    var handled = 0
                    for (c in text) {
                        val native = AwtKey(keySource, AwtKey.KEY_TYPED, ++tick * 16L, 0, AwtKey.VK_UNDEFINED, c)
                        if (scene.sendKeyEvent(KeyEvent(Key.Unknown, KeyEventType.Unknown, c.code,
                                nativeEvent = native))) handled++
                        draw()
                    }
                    println("text consumed=$handled/" + text.length)
                }
                else -> error("Unknown event $op")
            }
            if (op !in listOf("shot", "wait")) repeat(3) { draw() }
        }
    } finally {
        scene.close()
        surface.close()
    }
}
