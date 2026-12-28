package studio.app;

import android.app.Activity;
import android.graphics.Canvas;
import android.graphics.Insets;
import android.graphics.Paint;
import android.graphics.Typeface;
import android.os.Bundle;
import android.view.View;
import android.view.WindowInsets;
import android.view.WindowInsetsController;

import java.util.Locale;

/** Greyscale comparison. A returned appearance bit is not the actual SystemUI paint. */
public final class MainActivity extends Activity {
    private static final int NAV = WindowInsetsController.APPEARANCE_LIGHT_NAVIGATION_BARS;
    private static final int TOP = WindowInsetsController.APPEARANCE_LIGHT_STATUS_BARS;
    private Sample card;
    private int scene;

    @Override protected void onCreate(Bundle bundle) {
        super.onCreate(bundle);
        card = new Sample();
        setContentView(card);
        apply(0);
    }

    private void apply(int index) {
        scene = index % 16;
        getWindow().setNavigationBarContrastEnforced((scene & 8) != 0);
        int flags = ((scene & 1) != 0 ? NAV : 0) | ((scene & 2) != 0 ? TOP : 0);
        getWindow().getInsetsController().setSystemBarsAppearance(flags, NAV | TOP);
        card.setContentDescription("시험 " + scene + " 다음 조합 보기");
        card.invalidate();
        card.postDelayed(card::invalidate, 450);
    }

    final class Sample extends View {
        final Paint paint = new Paint(Paint.ANTI_ALIAS_FLAG);

        Sample() {
            super(MainActivity.this);
            paint.setTypeface(Typeface.MONOSPACE);
            setOnClickListener(view -> apply(scene + 1));
        }

        @Override public void onWindowFocusChanged(boolean focus) {
            super.onWindowFocusChanged(focus);
            if (focus) postDelayed(this::invalidate, 350);
        }

        @Override public WindowInsets onApplyWindowInsets(WindowInsets insets) {
            invalidate();
            return insets;
        }

        @Override protected void onDraw(Canvas c) {
            boolean dark = (scene & 4) != 0;
            int returned = MainActivity.this.getWindow().getInsetsController().getSystemBarsAppearance();
            boolean contrast = MainActivity.this.getWindow().isNavigationBarContrastEnforced();
            int actual = ((returned & NAV) != 0 ? 1 : 0) | ((returned & TOP) != 0 ? 2 : 0)
                    | (contrast ? 8 : 0);
            WindowInsets info = getRootWindowInsets();
            Insets bars = info == null ? Insets.NONE : info.getInsets(WindowInsets.Type.systemBars());
            int w = getWidth(), h = getHeight();
            int bg = dark ? 0xff191919 : 0xfff4f4f4, fg = dark ? 0xfff4f4f4 : 0xff191919;
            c.drawColor(bg);
            float unit = Math.max(1, Math.min(w/12f, (h-bars.top-bars.bottom)/18f));
            float left = .74f * unit;
            paint.setColor(fg);
            paint.setTextSize(unit*.79f);
            c.drawText("두 표시줄  " + String.format(Locale.ROOT,"%02d",scene),left,bars.top+2*unit,paint);
            paint.setTextSize(unit*.57f);
            String[] lines = {
                "위 " + bars.top + "   아래 " + bars.bottom + "  px",
                "대상        요청     응답",
                "상단          " + (scene>>1 & 1) + "        " + (actual>>1 & 1),
                "하단          " + (scene & 1) + "        " + (actual & 1),
                "대비 보정      " + (scene>>3) + "        " + (actual>>3),
                "1 = 밝은 바탕 요청 또는 보정 켬",
                dark ? "창 배경  191919" : "창 배경  F4F4F4",
                "화면을 눌러 다음 조합 보기"
            };
            for (int i=0; i<lines.length; ++i)
                c.drawText(lines[i],left,bars.top+unit*(3.6f+i*1.44f),paint);

            // Four bits for the pressed sequence, four for readback. Bit 2 in
            // the latter is reserved (no system property for our test background).
            for (int i=0;i<8;i++) {
                int n = i<4 ? scene : actual;
                paint.setColor((n & (1 << (i%4))) != 0 ? 0xffffffff : 0xff000000);
                float x = w*(i+1)/9f;
                c.drawRect(x-7,h*.8f-7,x+7,h*.8f+7,paint);
            }
        }
    }
}
