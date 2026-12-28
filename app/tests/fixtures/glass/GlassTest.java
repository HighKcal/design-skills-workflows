package studio.app;

import static org.junit.Assert.*;

import android.app.Activity;
import android.content.ClipData;
import android.content.Intent;
import android.graphics.Insets;
import android.net.Uri;
import android.os.Looper;
import android.os.SystemClock;
import android.view.InputDevice;
import android.view.MotionEvent;
import android.view.ViewGroup;
import android.view.WindowInsets;
import android.widget.Button;
import android.widget.LinearLayout;
import android.widget.ScrollView;
import android.widget.TextView;

import java.io.ByteArrayInputStream;
import java.io.IOException;
import java.nio.file.Files;
import java.nio.file.Path;
import java.time.Duration;
import java.util.concurrent.atomic.AtomicInteger;

import org.junit.Test;
import org.junit.runner.RunWith;
import org.robolectric.Robolectric;
import org.robolectric.RobolectricTestRunner;
import org.robolectric.RuntimeEnvironment;
import org.robolectric.Shadows;
import org.robolectric.annotation.Config;
import org.robolectric.annotation.GraphicsMode;

@RunWith(RobolectricTestRunner.class)
@Config(sdk=35, qualifiers="ko-rKR-w360dp-h640dp-port-mdpi")
@GraphicsMode(GraphicsMode.Mode.NATIVE)
public class GlassTest {
    private final Path inputs = Path.of(System.getProperty("glass.dir"));
    private static final Uri FILE = Uri.parse("content://test.invalid/hidden.png");
    private MainActivity activity;
    private Button pick, clear;
    private ScrollView scroll;
    private TextView output;

    private void idle() {
        Shadows.shadowOf(Looper.getMainLooper()).idleFor(Duration.ofMillis(200));
    }

    private void attach(MainActivity instance, int width, int height, int bottom) {
        activity = instance;
        idle();
        ViewGroup root = activity.findViewById(android.R.id.content);
        assertEquals(width, root.getWidth());
        assertEquals(height, root.getHeight());
        LinearLayout sheet = (LinearLayout) root.getChildAt(0);
        LinearLayout actions = (LinearLayout) sheet.getChildAt(1);
        pick = (Button) actions.getChildAt(0);
        clear = (Button) actions.getChildAt(1);
        scroll = (ScrollView) sheet.getChildAt(2);
        output = (TextView) scroll.getChildAt(0);
        sheet.dispatchApplyWindowInsets(new WindowInsets.Builder()
                .setInsets(WindowInsets.Type.systemBars(), Insets.of(0, 28, 0, bottom)).build());
        idle();
        assertEquals(28 + 10, sheet.getPaddingTop());
        assertEquals(bottom + 8, sheet.getPaddingBottom());
    }

    private void tap(Button button) {
        int[] p = new int[2];
        button.getLocationInWindow(p);
        long t = SystemClock.uptimeMillis();
        for (int action : new int[]{MotionEvent.ACTION_DOWN, MotionEvent.ACTION_UP}) {
            MotionEvent event = MotionEvent.obtain(t, SystemClock.uptimeMillis(), action,
                    p[0] + button.getWidth()/2f, p[1] + button.getHeight()/2f, 0);
            try {
                event.setSource(InputDevice.SOURCE_TOUCHSCREEN);
                assertTrue(activity.dispatchTouchEvent(event));
            } finally {
                event.recycle();
            }
            Shadows.shadowOf(Looper.getMainLooper()).idleFor(Duration.ofMillis(32));
        }
        idle();
    }

    private int choose() {
        tap(pick);
        var next = Shadows.shadowOf(activity).getNextStartedActivityForResult();
        assertNotNull(next);
        assertFalse(pick.isEnabled());
        assertFalse(clear.isEnabled());
        assertEquals(Intent.ACTION_OPEN_DOCUMENT, next.intent.getAction());
        assertTrue(next.intent.hasCategory(Intent.CATEGORY_OPENABLE));
        assertEquals("image/png", next.intent.getType());
        assertTrue(next.intent.getBooleanExtra(Intent.EXTRA_LOCAL_ONLY, false));
        assertFalse(next.intent.getBooleanExtra(Intent.EXTRA_ALLOW_MULTIPLE, true));
        return next.requestCode;
    }

    private String load(String name) throws Exception {
        byte[] bytes = Files.readAllBytes(inputs.resolve(name + ".png"));
        AtomicInteger reads = new AtomicInteger();
        Shadows.shadowOf(activity.getContentResolver()).registerInputStreamSupplier(FILE, () -> {
            reads.incrementAndGet();
            return new ByteArrayInputStream(bytes);
        });
        activity.onActivityResult(choose(), Activity.RESULT_OK, new Intent().setData(FILE));
        long until = System.nanoTime() + 5_000_000_000L;
        while (!pick.isEnabled() && System.nanoTime() < until) {
            Thread.sleep(5);
            Shadows.shadowOf(Looper.getMainLooper()).idle();
        }
        idle();
        assertTrue(pick.isEnabled());
        assertTrue(clear.isEnabled());
        assertEquals(1, reads.get());
        String text = output.getText().toString();
        assertFalse(text.contains("hidden"));
        assertFalse(text.contains("content://"));
        return text;
    }

    private void checkReport(String name) throws Exception {
        assertEquals(Files.readString(inputs.resolve(name + ".txt")), load(name));
        assertEquals(output.getText().toString().lines().count(), output.getLineCount());
        assertFalse(scroll.canScrollVertically(1));
        assertFalse(scroll.canScrollVertically(-1));
        for (int i = 0; i < output.getLineCount(); i++) {
            assertEquals(0, output.getLayout().getEllipsisCount(i));
            assertTrue(output.getLayout().getLineRight(i) <= output.getLayout().getWidth());
        }
    }

    @Test public void geometry() throws Exception {
        for (String file : new String[]{"small", "large", "small-swap", "large-swap", "noise", "no-clock"}) {
            byte[] bytes = Files.readAllBytes(inputs.resolve(file + ".png"));
            assertEquals(file, Files.readString(inputs.resolve(file + ".txt")),
                    MainActivity.read(new ByteArrayInputStream(bytes)));
        }
    }

    @Test public void rejections() throws Exception {
        byte[] limit = Files.readAllBytes(inputs.resolve("limit.png"));
        assertEquals(8 * 1024 * 1024, limit.length);
        assertEquals(Files.readString(inputs.resolve("small.txt")),
                MainActivity.read(new ByteArrayInputStream(limit)));
        byte[] oversized = Files.readAllBytes(inputs.resolve("oversize.png"));
        assertEquals(limit.length + 1, oversized.length);
        assertTrue(MainActivity.stillPng(oversized));
        assertThrows(IOException.class, () -> MainActivity.read(new ByteArrayInputStream(oversized)));

        for (String file : new String[]{"wrong-size.png", "truncated.png", "wrong-format.jpg", "animation.png"}) {
            byte[] bytes = Files.readAllBytes(inputs.resolve(file));
            assertFalse(file, MainActivity.stillPng(bytes));
            assertThrows(file, IOException.class, () -> MainActivity.read(new ByteArrayInputStream(bytes)));
        }
        for (String file : new String[]{"blank.png", "bad-edge.png", "transparent.png"}) {
            byte[] bytes = Files.readAllBytes(inputs.resolve(file));
            assertTrue(file, MainActivity.stillPng(bytes));
            assertThrows(file, IllegalArgumentException.class,
                    () -> MainActivity.read(new ByteArrayInputStream(bytes)));
        }
    }

    @Test public void picker() throws Exception {
        try (var controller = Robolectric.buildActivity(MainActivity.class).setup()) {
            attach(controller.get(), 360, 640, 48);
            var info = activity.getApplicationInfo();
            assertEquals("studio.palette.glass", activity.getPackageName());
            assertEquals("색판 판독", activity.getString(info.labelRes));
            assertEquals(35, info.minSdkVersion);
            assertEquals(35, info.targetSdkVersion);
            String intro = output.getText().toString();
            assertTrue(intro.contains("원본 PNG"));
            assertFalse(clear.isEnabled());
            checkReport("small-swap");
            activity.onActivityResult(choose(), Activity.RESULT_CANCELED, null);
            assertEquals("선택을 취소했습니다.", output.getText().toString());
            assertTrue(pick.isEnabled());

            ClipData many = ClipData.newRawUri("test", FILE);
            Intent result = new Intent().setData(FILE);
            result.setClipData(many);
            assertEquals(FILE, MainActivity.single(result));
            assertNull(MainActivity.single(new Intent(result).setData(Uri.parse("content://test.invalid/other"))));
            many.addItem(new ClipData.Item(FILE));
            assertNull(MainActivity.single(result));
            activity.onActivityResult(choose(), Activity.RESULT_OK, result);
            assertTrue(output.getText().toString().contains("한 장만"));
            assertNull(MainActivity.single(null));
            assertNull(MainActivity.single(new Intent().setData(Uri.parse("file:///hidden.png"))));
            assertNull(MainActivity.single(new Intent().setData(Uri.parse("https://test.invalid"))));

            assertTrue(load("wrong-size").contains("읽을 수 없습니다"));
            checkReport("small");
            tap(clear);
            assertEquals(intro, output.getText().toString());
            assertFalse(clear.isEnabled());
            checkReport("noise");
            controller.recreate();
            attach(controller.get(), 360, 640, 48);
            assertEquals(intro, output.getText().toString());
            assertFalse(clear.isEnabled());
            RuntimeEnvironment.setQualifiers("ko-rKR-w720dp-h1280dp-port-mdpi");
            controller.recreate();
            attach(controller.get(), 720, 1280, 56);
            checkReport("large");
        }
    }
}
