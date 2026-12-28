package studio.app;

import static org.junit.Assert.*;

import android.graphics.Bitmap;
import android.graphics.Canvas;
import android.graphics.Insets;
import android.graphics.Rect;
import android.os.Looper;
import android.os.SystemClock;
import android.view.InputDevice;
import android.view.MotionEvent;
import android.view.View;
import android.view.ViewGroup;
import android.view.Window;
import android.view.WindowInsets;
import android.view.WindowInsetsController;
import android.view.inputmethod.BaseInputConnection;
import android.view.inputmethod.EditorInfo;
import android.widget.EditText;
import android.widget.FrameLayout;
import android.widget.TextView;

import java.time.Duration;

import org.junit.Test;
import org.junit.runner.RunWith;
import org.robolectric.Robolectric;
import org.robolectric.RobolectricTestRunner;
import org.robolectric.Shadows;
import org.robolectric.RuntimeEnvironment;
import org.robolectric.annotation.Config;
import org.robolectric.annotation.GraphicsMode;

@RunWith(RobolectricTestRunner.class)
@Config(sdk=35, qualifiers="ko-rKR-w360dp-h640dp-port-mdpi")
@GraphicsMode(GraphicsMode.Mode.NATIVE)
public class MoonTest {
    private static final int SKY = 0xff191e4b, PAPER = 0xfffff6e4;
    private static final String[] CHOICES = {"토끼", "부엉이", "고슴도치", "줄무늬 베개", "찻잔", "꽃 한 송이"};
    private MainActivity activity;
    private FrameLayout frame;

    private void idle() {
        Shadows.shadowOf(Looper.getMainLooper()).idleFor(Duration.ofMillis(120));
    }

    private void attach(MainActivity app) {
        attach(app, 360, 640);
    }

    private void attach(MainActivity app, int w, int h) {
        activity = app;
        idle();
        ViewGroup content = activity.findViewById(android.R.id.content);
        frame = (FrameLayout) content.getChildAt(0);
        assertEquals(w, frame.getWidth());
        assertEquals(h, frame.getHeight());
    }

    private void edges(int top, Insets nav, Insets touch, int ime) {
        frame.dispatchApplyWindowInsets(new WindowInsets.Builder()
                .setInsets(WindowInsets.Type.statusBars(), Insets.of(0, top, 0, 0))
                .setInsets(WindowInsets.Type.navigationBars(), nav)
                .setInsets(WindowInsets.Type.tappableElement(), touch)
                .setInsets(WindowInsets.Type.ime(), Insets.of(0, 0, 0, ime)).build());
        idle();
        assertEquals(top, frame.getPaddingTop());
        assertEquals(Math.max(nav.bottom, ime), frame.getPaddingBottom());
        assertEquals(nav.left, frame.getPaddingLeft());
        assertEquals(nav.right, frame.getPaddingRight());
    }

    private void buttons(int ime) {
        edges(28, Insets.of(0, 0, 0, 48), Insets.of(0, 28, 0, 48), ime);
    }

    private View find(View node, String label) {
        if (label.equals(node.getContentDescription())) return node;
        if (node instanceof ViewGroup group) {
            for (int i = 0; i < group.getChildCount(); i++) {
                View match = find(group.getChildAt(i), label);
                if (match != null) return match;
            }
        }
        return null;
    }

    private View get(String label) {
        View node = find(frame, label);
        assertNotNull(label, node);
        return node;
    }

    private Rect visible(View node) {
        Rect rect = new Rect();
        String name = String.valueOf(node.getContentDescription());
        assertTrue(name, node.getGlobalVisibleRect(rect));
        assertEquals(name, node.getWidth(), rect.width());
        assertEquals(name, node.getHeight(), rect.height());
        return rect;
    }

    private void dispatch(long t, int action, float x, float y) {
        MotionEvent event = MotionEvent.obtain(t, SystemClock.uptimeMillis(), action, x, y, 0);
        try {
            event.setSource(InputDevice.SOURCE_TOUCHSCREEN);
            assertTrue(activity.dispatchTouchEvent(event));
        } finally {
            event.recycle();
        }
        Shadows.shadowOf(Looper.getMainLooper()).idleFor(Duration.ofMillis(24));
    }

    private void tap(String label) {
        View node = get(label);
        visible(node);
        int[] p = new int[2];
        node.getLocationInWindow(p);
        float x = p[0] + node.getWidth()/2f, y = p[1] + node.getHeight()/2f;
        long t = SystemClock.uptimeMillis();
        dispatch(t, MotionEvent.ACTION_DOWN, x, y);
        dispatch(t, MotionEvent.ACTION_UP, x, y);
        idle();
    }

    private void scrollToGifts() {
        long t = SystemClock.uptimeMillis();
        dispatch(t, MotionEvent.ACTION_DOWN, 155, 440);
        for (int i = 1; i <= 16; i++) dispatch(t, MotionEvent.ACTION_MOVE, 155, 440 - 20*i);
        idle();
        dispatch(t, MotionEvent.ACTION_UP, 155, 120);
        idle();
    }

    @Test public void readableAfterScrollingWithLargeType() {
        for (int w : new int[]{320, 360}) {
            RuntimeEnvironment.setQualifiers("ko-rKR-w" + w + "dp-h640dp-port-mdpi");
            for (float scale : new float[]{1.15f, 1.25f, 1.3f, 1.5f, 1.7f, 2f}) {
                RuntimeEnvironment.setFontScale(scale);
                try (var controller = Robolectric.buildActivity(MainActivity.class).setup()) {
                    attach(controller.get(), w, 640);
                    buttons(0);
                    draw();
                    if (w == 360 && scale <= 1.3f)
                        for (String name : CHOICES) readable(name);
                    scrollToGifts();
                    draw();
                    for (String name : CHOICES) readable(name);
                    assertEquals("고슴도치", 1, caption("고슴도치").getLineCount());
                    assertTrue(get("토끼").isSelected());
                    assertTrue(get("줄무늬 베개").isSelected());
                    tap("꽃 한 송이");
                    assertTrue(get("꽃 한 송이").isSelected());
                }
            }
        }
    }

    private Bitmap draw() {
        Bitmap current = Bitmap.createBitmap(frame.getWidth(), frame.getHeight(), Bitmap.Config.ARGB_8888);
        frame.draw(new Canvas(current));
        return current;
    }

    private void checkBars(boolean systemContrast, boolean light) {
        Window w = activity.getWindow();
        assertEquals(systemContrast, w.isNavigationBarContrastEnforced());
        int mask = WindowInsetsController.APPEARANCE_LIGHT_NAVIGATION_BARS;
        assertEquals(light, (w.getInsetsController().getSystemBarsAppearance() & mask) != 0);
    }

    @Test public void buttonsAndGestureAcrossPages() {
        try (var controller = Robolectric.buildActivity(MainActivity.class).setup()) {
            attach(controller.get());
            buttons(0);
            checkBars(false, false);
            Bitmap page = draw();
            assertEquals(PAPER, page.getPixel(134, 591));
            assertEquals(SKY, page.getPixel(134, 592));
            assertEquals(SKY, page.getPixel(134, 639));
            tap("부엉이");
            tap("찻잔");
            tap("함께 보기");
            checkBars(false, false);
            edges(28, Insets.of(0, 0, 0, 24), Insets.of(0, 28, 0, 0), 0);
            checkBars(true, false);
            assertEquals(SKY, draw().getPixel(134, 620));
            tap("장면 고치기");
            checkBars(true, true);
            assertEquals(PAPER, draw().getPixel(134, 620));
            assertTrue(get("부엉이").isSelected());
            assertTrue(get("찻잔").isSelected());
            tap("꽃 한 송이");
            tap("이전 장면");
            buttons(0);
            checkBars(false, false);
            assertEquals(SKY, draw().getPixel(134, 620));
            tap("계속 쓰기");
            assertTrue(get("꽃 한 송이").isSelected());
        }
    }

    @Test public void onlyPaintTheIntersection() {
        try (var controller = Robolectric.buildActivity(MainActivity.class).setup()) {
            attach(controller.get());
            edges(28, Insets.of(24, 0, 32, 0), Insets.of(8, 28, 36, 0), 260);
            checkBars(false, false);
            Bitmap page = draw();
            assertEquals(SKY, page.getPixel(7, 600));
            assertEquals(PAPER, page.getPixel(8, 600));
            assertEquals(PAPER, page.getPixel(327, 600));
            assertEquals(SKY, page.getPixel(328, 600));
            buttons(260);
            page = draw();
            assertEquals(PAPER, page.getPixel(134, 400));
            assertEquals(PAPER, page.getPixel(134, 591));
            assertEquals(SKY, page.getPixel(134, 592));
        }
    }

    private TextView caption(String label) {
        ViewGroup button = (ViewGroup) get(label);
        return (TextView) button.getChildAt(button.getChildCount() - 1);
    }

    private void readable(String label) {
        TextView text = caption(label);
        visible(get(label));
        visible(text);
        Rect last = new Rect();
        text.getLineBounds(text.getLineCount() - 1, last);
        assertTrue(label + " clipped inside its control", last.bottom <= text.getHeight());
        assertEquals(label, text.getText().toString().replace('\n', ' '));
    }

    @Test public void measureTheGiftInsteadOfBreakingAt355() {
        for (int w : new int[]{320, 340, 354, 355, 360}) {
            RuntimeEnvironment.setQualifiers("ko-rKR-w" + w + "dp-h640dp-port-mdpi");
            try (var controller = Robolectric.buildActivity(MainActivity.class).setup()) {
                attach(controller.get(), w, 640);
                for (int bottom : new int[]{48, 24}) {
                    Insets nav = Insets.of(0, 0, 0, bottom);
                    edges(28, nav, bottom == 48 ? nav : Insets.NONE, 0);
                    draw();
                    for (String name : CHOICES) {
                        readable(name);
                        assertEquals(name, 1, caption(name).getLineCount());
                    }
                    tap("찻잔");
                    assertTrue(get("찻잔").isSelected());
                    tap("줄무늬 베개");
                    assertTrue(get("줄무늬 베개").isSelected());
                }
            }
        }
    }

    @Test public void largeLabelsInsideFixedActions() {
        for (int w : new int[]{680, 720, 760}) {
            RuntimeEnvironment.setQualifiers("ko-rKR-w" + w + "dp-h320dp-land-mdpi");
            RuntimeEnvironment.setFontScale(2f);
            try (var controller = Robolectric.buildActivity(MainActivity.class).setup()) {
                attach(controller.get(), w, 320);
                EditText words = (EditText) get("친구가 달에게 하는 말");
                words.requestFocusFromTouch();
                assertTrue(words.onCreateInputConnection(new EditorInfo()).commitText("!", 1));
                for (int ime : new int[]{0, 160, 180, 200, 220, 0}) {
                    buttons(ime);
                    draw();
                    assertTrue(get("이전 장면").isEnabled());
                    readable("이전 장면");
                    readable("함께 보기");
                }
                assertEquals("고슴도치", 1, caption("고슴도치").getLineCount());
            }
        }
    }

    @Test public void keepEachLabelAboveTheBar() {
        try (var controller = Robolectric.buildActivity(MainActivity.class).setup()) {
            attach(controller.get());
            int last = 0;
            for (int room = 564; room <= 640; room++) {
                edges(640 - room, Insets.NONE, Insets.NONE, 0);
                Rect action = visible(get("함께 보기"));
                for (String label : CHOICES) {
                    readable(label);
                    Rect tile = visible(get(label));
                    assertTrue(label + " at " + room, tile.bottom <= action.top);
                    assertTrue(tile.height() >= 77);
                    assertTrue(tile.height() >= last);
                }
                last = get("토끼").getHeight();
            }
            assertEquals(90, last);
            buttons(0);
            assertEquals(77, get("토끼").getHeight());
            for (String label : CHOICES) {
                tap(label);
                assertTrue(get(label).isSelected());
            }
            controller.recreate();
            attach(controller.get());
            buttons(0);
            for (String label : CHOICES) visible(get(label));
            assertTrue(get("고슴도치").isSelected());
            assertTrue(get("꽃 한 송이").isSelected());
        }
    }

    @Test public void keyboardDoesNotChangeScaleOrReplaceTheEditor() {
        try (var controller = Robolectric.buildActivity(MainActivity.class).setup()) {
            attach(controller.get());
            Insets handle = Insets.of(0, 0, 0, 24);
            edges(28, handle, Insets.NONE, 0);
            tap("부엉이");
            int size = get("부엉이").getHeight();
            tap("말 고치기");
            EditText words = (EditText) get("친구가 달에게 하는 말");
            var connection = words.onCreateInputConnection(new EditorInfo());
            assertTrue(connection.setComposingRegion(1, 3));
            // The host normalizes the first highlighted range. Move its active end
            // after selection mode has begun, then verify the pre-inset direction.
            assertTrue(connection.setSelection(1, 3));
            idle();
            assertTrue(connection.setSelection(3, 1));
            idle();
            assertEquals("before the IME inset", 3, words.getSelectionStart());
            assertEquals(1, words.getSelectionEnd());
            for (int ime : new int[]{228, 320, 0}) {
                edges(28, handle, Insets.NONE, ime);
                assertEquals(size, get("부엉이").getHeight());
                assertSame(words, get("친구가 달에게 하는 말"));
                assertTrue(words.isFocused());
                assertTrue(get("부엉이").isSelected());
                assertEquals(3, words.getSelectionStart());
                assertEquals(1, words.getSelectionEnd());
                assertEquals(1, BaseInputConnection.getComposingSpanStart(words.getText()));
                assertEquals(3, BaseInputConnection.getComposingSpanEnd(words.getText()));
                assertTrue(visible(words).bottom <= 640 - ime);
            }
            buttons(0);
            assertTrue(size > get("부엉이").getHeight());
            assertSame(words, get("친구가 달에게 하는 말"));
            assertTrue(words.isFocused());
            assertEquals(1, words.getSelectionEnd());
        }
    }
}
