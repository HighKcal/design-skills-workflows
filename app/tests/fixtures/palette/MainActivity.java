package studio.app;

import android.app.Activity;
import android.graphics.Bitmap;
import android.graphics.Canvas;
import android.graphics.Insets;
import android.graphics.Paint;
import android.graphics.Typeface;
import android.os.Build;
import android.os.Bundle;
import android.os.Handler;
import android.os.Looper;
import android.view.InputDevice;
import android.view.MotionEvent;
import android.view.PixelCopy;
import android.view.View;
import android.view.WindowInsets;

import java.util.Locale;

/** Read back only this test window. The text survives a channel swap in the display path. */
public class MainActivity extends Activity {
    private static final int[] PATCH = {0xffff0000, 0xff00ff00, 0xff0000ff, 0xff28344a};

    @Override protected void onCreate(Bundle saved) {
        super.onCreate(saved);
        setContentView(new Sheet());
    }

    static String rgb(int value) {
        return String.format(Locale.ROOT, "%06X", value & 0xffffff);
    }

    final class Sheet extends View {
        final Paint paint = new Paint(Paint.ANTI_ALIAS_FLAG);
        final Handler handler = new Handler(Looper.getMainLooper());
        final String[] got = {"—", "—", "—", "—"};
        String result = "누르면 이 창의 색을 다시 읽습니다";
        String touch = "입력 대기";
        int epoch;
        float step, top;

        Sheet() {
            super(MainActivity.this);
            paint.setTypeface(Typeface.MONOSPACE);
            setClickable(true);
            setOnClickListener(v -> sample());
            setContentDescription(result);
        }

        @Override public WindowInsets onApplyWindowInsets(WindowInsets value) {
            invalidate();
            return value;
        }

        @Override protected void onSizeChanged(int w, int h, int oldw, int oldh) {
            epoch++;
        }

        @Override public boolean onTouchEvent(MotionEvent event) {
            if (event.getActionMasked() == MotionEvent.ACTION_UP) {
                String source = event.isFromSource(InputDevice.SOURCE_TOUCHSCREEN) ? "터치" : "기타";
                touch = source + "  " + (int)event.getX() + ", " + (int)event.getY()
                        + "   tool " + event.getToolType(0);
                invalidate();
            }
            return super.onTouchEvent(event);
        }

        void sample() {
            int w = getWidth(), h = getHeight(), id = ++epoch;
            if (w == 0 || h == 0 || step <= 0) return;
            int[] pos = new int[2];
            getLocationInWindow(pos);
            int[] ys = new int[4];
            for (int i=0; i<4; i++) ys[i] = (int)(top + (5.8f + i * 2) * step);
            Bitmap frame = Bitmap.createBitmap(w, h, Bitmap.Config.ARGB_8888);
            try {
                PixelCopy.request(getWindow(), new android.graphics.Rect(pos[0], pos[1],
                        pos[0] + w, pos[1] + h), frame, status -> {
                    try {
                        if (id != epoch || !isAttachedToWindow()) return;
                        result = status == PixelCopy.SUCCESS ? "이 창에서 읽은 값" : "PixelCopy " + status;
                        for (int i=0; i<4; i++) {
                            got[i] = status == PixelCopy.SUCCESS ? rgb(frame.getPixel(w / 6, ys[i])) : "—";
                        }
                        describe();
                    } finally {
                        frame.recycle();
                    }
                }, handler);
            } catch (IllegalArgumentException | IllegalStateException failure) {
                frame.recycle();
                result = failure.getClass().getSimpleName();
                for (int i=0; i<4; i++) got[i] = "—";
                describe();
            }
        }

        void describe() {
            setContentDescription(touch + " " + result + " " + String.join(" ", got));
            invalidate();
        }

        String vertical(Insets insets) {
            return insets.top + "/" + insets.bottom;
        }

        void line(Canvas c, float row, float x, String value) {
            paint.setColor(0xfff4f4f4);
            c.drawText(value, x, top + step * row, paint);
        }

        @Override protected void onDraw(Canvas c) {
            int w = getWidth(), h = getHeight();
            c.drawColor(0xff191919);
            WindowInsets wi = getRootWindowInsets();
            Insets system = wi == null ? Insets.NONE : wi.getInsets(WindowInsets.Type.systemBars());
            Insets gestures = wi == null ? Insets.NONE : wi.getInsets(WindowInsets.Type.systemGestures());
            top = system.top;
            step = Math.max(1f, Math.min(w / 12f, (h - system.top - system.bottom) / 18f));
            paint.setTextSize(.57f * step);
            float margin = .6f * step;
            line(c, 1.4f, margin, "Android " + Build.VERSION.RELEASE + "  SDK " + Build.VERSION.SDK_INT
                    + "  target " + getApplicationInfo().targetSdkVersion);
            line(c, 2.4f, margin, w + " × " + h + "  " + getResources().getDisplayMetrics().densityDpi
                    + " dpi  " + (c.isHardwareAccelerated() ? "HW" : "SW"));
            line(c, 3.4f, margin, "bar " + vertical(system) + "  gesture " + vertical(gestures));
            line(c, 4.6f, w*.33f, "설정한 값");
            line(c, 4.6f, w*.66f, "창에서 읽음");
            for (int i=0; i<4; i++) {
                float mid = top + step*(5.8f + 2*i);
                paint.setColor(PATCH[i]);
                c.drawRect(margin, mid-.72f*step, w*.28f, mid+.72f*step, paint);
                line(c, 6f+2*i, w*.33f, rgb(PATCH[i]));
                line(c, 6f+2*i, w*.66f, got[i]);
            }
            line(c, 14, margin, touch);
            line(c, 15.3f, margin, result);
        }
    }
}
