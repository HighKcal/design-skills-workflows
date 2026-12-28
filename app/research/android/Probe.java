import static org.junit.Assert.*;

import android.graphics.Bitmap;
import android.graphics.Canvas;
import android.graphics.Rect;
import android.os.Build;
import android.os.Looper;
import android.os.SystemClock;
import android.text.Layout;
import android.view.InputDevice;
import android.view.KeyEvent;
import android.view.MotionEvent;
import android.view.View;
import android.view.ViewGroup;
import android.view.Window;
import android.view.WindowInsets;
import android.view.inputmethod.BaseInputConnection;
import android.view.inputmethod.EditorInfo;
import android.view.inputmethod.InputConnection;
import android.widget.EditText;
import android.widget.TextView;

import java.io.OutputStream;
import java.nio.file.Files;
import java.nio.file.Path;
import java.time.Duration;
import java.util.HashSet;
import java.util.Set;

import org.json.JSONArray;
import org.json.JSONObject;
import org.junit.Test;
import org.junit.runner.RunWith;
import org.robolectric.Robolectric;
import org.robolectric.RobolectricTestRunner;
import org.robolectric.RuntimeEnvironment;
import org.robolectric.Shadows;
import org.robolectric.android.controller.ActivityController;
import org.robolectric.annotation.Config;
import org.robolectric.annotation.GraphicsMode;

import studio.app.MainActivity;

/** Exercise the content of one Android activity on the JVM. For synthetic data only. */
@RunWith(RobolectricTestRunner.class)
@Config(sdk=35, qualifiers="ko-rKR-w360dp-h720dp-port-mdpi")
@GraphicsMode(GraphicsMode.Mode.NATIVE)
public class Probe {
    private ActivityController<MainActivity> controller;
    private Path output;
    private final Set<String> snapshots = new HashSet<>();
    private int width, height;
    private int generation, preDraws;
    private boolean archiveContent;
    private long startedAt;
    private float fontScale = 1f;
    private EditText editor;
    private InputConnection input;

    private View root() {
        return controller.get().findViewById(android.R.id.content);
    }

    private void observe() {
        preDraws = 0;
        root().getViewTreeObserver().addOnPreDrawListener(() -> {
            preDraws++;
            return true;
        });
    }

    private void idle(int ms) {
        assertTrue("Invalid wait", ms >= 0 && ms <= 60000);
        Shadows.shadowOf(Looper.getMainLooper()).idleFor(Duration.ofMillis(ms));
    }

    private void dimensions(int w, int h) {
        assertTrue("Invalid viewport", w >= 100 && h >= 100 && w <= 2048 && h <= 2048);
        width = w;
        height = h;
        RuntimeEnvironment.setQualifiers("ko-rKR-w" + w + "dp-h" + h + "dp-"
                + (w > h ? "land" : "port") + "-mdpi");
    }

    private void point(int x, int y) {
        assertTrue("Touch outside content", x >= 0 && x < root().getWidth()
                && y >= 0 && y < root().getHeight());
    }

    private void event(long down, int action, float x, float y) {
        if (archiveContent) {
            // Replay the picture-book study exactly, including its limited input path.
            MotionEvent e = MotionEvent.obtain(down, SystemClock.uptimeMillis(), action, x, y, 0);
            try {
                root().dispatchTouchEvent(e);
            } finally {
                e.recycle();
            }
            return;
        }
        // The script and PNG share content coordinates. Activity dispatch uses the window.
        int[] offset = new int[2];
        root().getLocationInWindow(offset);
        MotionEvent.PointerProperties pointer = new MotionEvent.PointerProperties();
        pointer.id = 0;
        pointer.toolType = MotionEvent.TOOL_TYPE_FINGER;
        MotionEvent.PointerCoords point = new MotionEvent.PointerCoords();
        point.x = x + offset[0];
        point.y = y + offset[1];
        point.pressure = action == MotionEvent.ACTION_UP ? 0f : 1f;
        point.size = 1f;
        MotionEvent e = MotionEvent.obtain(down, SystemClock.uptimeMillis(), action, 1,
                new MotionEvent.PointerProperties[]{pointer}, new MotionEvent.PointerCoords[]{point},
                0, 0, 1f, 1f, 0, 0, InputDevice.SOURCE_TOUCHSCREEN, 0);
        try {
            controller.get().dispatchTouchEvent(e);
        } finally {
            e.recycle();
        }
    }

    private void gesture(JSONArray points, boolean swipe) throws Exception {
        assertEquals(swipe ? 4 : 2, points.length());
        int x = points.getInt(0), y = points.getInt(1);
        int endX = swipe ? points.getInt(2) : x;
        int endY = swipe ? points.getInt(3) : y;
        point(x, y);
        point(endX, endY);
        long down = SystemClock.uptimeMillis();
        event(down, MotionEvent.ACTION_DOWN, x, y);
        if (swipe) {
            for (int i=1; i<=16; i++) {
                idle(18);
                event(down, MotionEvent.ACTION_MOVE,
                        x + (endX - x) * i / 16f, y + (endY - y) * i / 16f);
            }
            idle(140);
        }
        idle(32);
        event(down, MotionEvent.ACTION_UP, endX, endY);
    }

    private InputConnection connection() {
        View focus = root().findFocus();
        assertTrue("Focus an EditText before composing", focus instanceof EditText);
        if (focus != editor || input == null) {
            editor = (EditText) focus;
            input = editor.onCreateInputConnection(new EditorInfo());
            assertNotNull(input);
        }
        return input;
    }

    private void walk(View v, JSONArray nodes, int[] offset) throws Exception {
        if (!v.isShown() || v.getAlpha() <= 0) return;
        int[] xy = new int[2];
        v.getLocationInWindow(xy);
        Rect clip = new Rect();
        boolean intersects = v.getGlobalVisibleRect(clip);
        JSONObject n = new JSONObject()
            .put("class", v.getClass().getSimpleName())
            .put("rect", new JSONArray(new int[]{xy[0]-offset[0], xy[1]-offset[1],
                                                v.getWidth(), v.getHeight()}))
            .put("padding", new JSONArray(new int[]{v.getPaddingLeft(), v.getPaddingTop(),
                                                   v.getPaddingRight(), v.getPaddingBottom()}))
            .put("intersects", intersects)
            .put("enabled", v.isEnabled()).put("focus", v.isFocused())
            .put("selected", v.isSelected()).put("clickable", v.isClickable());
        if (v.getContentDescription() != null) n.put("label", v.getContentDescription().toString());
        if (v instanceof TextView t) {
            n.put("text", t.getText().toString());
            if (t.getHint() != null) n.put("hint", t.getHint().toString());
            if (t instanceof EditText field) {
                n.put("selection", new JSONArray(new int[]{t.getSelectionStart(), t.getSelectionEnd()}));
                n.put("composing", new JSONArray(new int[]{
                        BaseInputConnection.getComposingSpanStart(field.getText()),
                        BaseInputConnection.getComposingSpanEnd(field.getText())}));
            }
            Layout layout = t.getLayout();
            if (layout != null) {
                int ellipsis = 0;
                JSONArray ends = new JSONArray();
                for (int i=0; i<layout.getLineCount(); i++) {
                    ellipsis += layout.getEllipsisCount(i);
                    ends.put(layout.getLineEnd(i));
                }
                n.put("lineEnds", ends).put("locale", t.getTextLocale().toLanguageTag());
                n.put("lines", layout.getLineCount()).put("ellipsis", ellipsis)
                        .put("textSizePx", t.getTextSize());
                int last = layout.getLineCount() - 1;
                if (last >= 0) {
                    Rect local = new Rect(), row = new Rect();
                    boolean any = t.getLocalVisibleRect(local);
                    int baseline = t.getLineBounds(last, row);
                    n.put("layoutEnd", layout.getLineEnd(last))
                        .put("lastBaseline", baseline)
                        .put("lastBaselineInView", any && local.top <= baseline && baseline < local.bottom)
                        .put("lastLineInView", any && local.top <= row.top && row.bottom <= local.bottom);
                }
            }
        }
        nodes.put(n);
        if (v instanceof ViewGroup group) {
            for (int i=0; i<group.getChildCount(); i++) walk(group.getChildAt(i), nodes, offset);
        }
    }

    private void capture(String name) throws Exception {
        assertTrue("Invalid frame name", name.matches("[a-zA-Z0-9_-]{1,60}"));
        assertTrue("Repeated frame name", snapshots.add(name));
        View v = root();
        assertEquals("content width", width, v.getWidth());
        assertEquals("content height", height, v.getHeight());
        int[] offset = new int[2];
        v.getLocationInWindow(offset);
        View decor = controller.get().getWindow().getDecorView();
        assertTrue("Content outside window", offset[0] >= 0 && offset[1] >= 0
                && offset[0] + width <= decor.getWidth() && offset[1] + height <= decor.getHeight());
        Bitmap bitmap = Bitmap.createBitmap(width, height, Bitmap.Config.ARGB_8888);
        try (OutputStream stream = Files.newOutputStream(output.resolve(name + ".png"))) {
            Canvas canvas = new Canvas(bitmap);
            if (archiveContent) {
                v.draw(canvas);
            } else {
                canvas.translate(-offset[0], -offset[1]);
                decor.draw(canvas);
            }
            assertTrue(bitmap.compress(Bitmap.CompressFormat.PNG, 100, stream));
        } finally {
            bitmap.recycle();
        }
        JSONArray nodes = new JSONArray();
        walk(v, nodes, offset);
        var activity = controller.get();
        var info = activity.getApplicationInfo();
        var host = new JSONObject().put("package", activity.getPackageName())
            .put("archiveContent", archiveContent).put("startUptimeMs", startedAt)
            .put("contentOffset", new JSONArray(offset)).put("preDraws", preDraws)
            .put("theme", info.theme).put("minSdk", info.minSdkVersion)
            .put("actionBar", activity.getWindow().hasFeature(Window.FEATURE_ACTION_BAR));
        var insets = v.getRootWindowInsets();
        if (insets != null) {
            var bars = insets.getInsets(WindowInsets.Type.systemBars());
            host.put("rootSystemBars", new JSONArray(new int[]{bars.left, bars.top, bars.right, bars.bottom}));
        }
        JSONObject data = new JSONObject().put("width", width).put("height", height)
            .put("host", host)
            .put("generation", generation).put("sdk", Build.VERSION.SDK_INT)
            .put("target", controller.get().getApplicationInfo().targetSdkVersion)
            .put("fontScale", v.getResources().getConfiguration().fontScale)
            .put("views", nodes);
        Files.writeString(output.resolve(name + ".json"), data.toString(2));
        System.out.println(name + " " + width + "x" + height + " · " + nodes.length() + " views");
    }

    private void action(JSONObject step) throws Exception {
        assertEquals("One operation per step", 1, step.length());
        String key = step.keys().next();
        switch (key) {
            case "tap", "swipe" -> gesture(step.getJSONArray(key), key.equals("swipe"));
            case "shot" -> { capture(step.getString(key)); return; }
            case "wait" -> { idle(step.getInt(key)); return; }
            case "key" -> {
                int code = KeyEvent.keyCodeFromString("KEYCODE_" + step.getString(key));
                assertNotEquals(KeyEvent.KEYCODE_UNKNOWN, code);
                for (int action : new int[]{KeyEvent.ACTION_DOWN, KeyEvent.ACTION_UP}) {
                    controller.get().dispatchKeyEvent(new KeyEvent(action, code));
                }
            }
            case "compose" -> assertTrue(connection().setComposingText(step.getString(key), 1));
            case "commit" -> assertTrue(connection().commitText(step.getString(key), 1));
            case "select" -> {
                JSONArray range = step.getJSONArray(key);
                assertEquals("Expected two selection endpoints", 2, range.length());
                InputConnection field = connection();
                for (int i=0; i<2; ++i) {
                    Object item = range.get(i);
                    assertTrue("Selection outside the current text", item instanceof Integer offset
                            && offset >= 0 && offset <= editor.length());
                }
                assertTrue(field.setSelection(range.getInt(0), range.getInt(1)));
            }
            case "resize", "recreate", "fontScale" -> {
                if (key.equals("resize")) {
                    JSONArray size = step.getJSONArray(key);
                    dimensions(size.getInt(0), size.getInt(1));
                } else if (key.equals("fontScale")) {
                    fontScale = (float) step.getDouble(key);
                    assertTrue("Invalid font scale", fontScale >= .5f && fontScale <= 3f);
                } else {
                    assertTrue(step.getBoolean(key));
                }
                if (RuntimeEnvironment.getFontScale() != fontScale) RuntimeEnvironment.setFontScale(fontScale);
                MainActivity prior = controller.get();
                controller.recreate();
                assertNotSame(prior, controller.get());
                generation++;
                observe();
                editor = null;
                input = null;
            }
            default -> fail("Unknown operation " + key);
        }
        idle(200);
    }

    @Test public void runScenario() throws Exception {
        JSONObject job = new JSONObject(Files.readString(Path.of(System.getProperty("studio.job"))));
        output = Path.of(job.getString("output"));
        archiveContent = job.optBoolean("archiveContent", false);
        dimensions(job.getInt("width"), job.getInt("height"));
        controller = Robolectric.buildActivity(MainActivity.class);
        try {
            // A zero cut/copy timestamp still looks recent during the first 15s of uptime.
            if (!archiveContent && !job.optBoolean("freshBoot", false)) idle(15000);
            startedAt = SystemClock.uptimeMillis();
            controller.setup();
            observe();
            idle(250);
            assertEquals(35, Build.VERSION.SDK_INT);
            assertEquals(35, controller.get().getApplicationInfo().targetSdkVersion);
            JSONArray steps = job.getJSONArray("actions");
            for (int i=0; i<steps.length(); i++) action(steps.getJSONObject(i));
            if (snapshots.isEmpty()) capture("view");
        } finally {
            controller.close();
        }
    }
}
