package studio.app;

import android.app.Activity;
import android.graphics.Canvas;
import android.graphics.Paint;
import android.os.Bundle;
import android.view.Gravity;
import android.widget.Button;
import android.widget.LinearLayout;
import android.widget.TextView;

// The same string and touch bounds can produce four readable buttons and one blank.
public class MainActivity extends Activity {
    private TextView report;

    @Override protected void onCreate(Bundle state) {
        super.onCreate(state);
        LinearLayout page = new LinearLayout(this);
        page.setOrientation(LinearLayout.VERTICAL);
        page.setBackgroundColor(0xfffcf4d4);
        report = new TextView(this);
        report.setText("0");
        report.setTextColor(0xff132355);
        report.setGravity(Gravity.CENTER);
        page.addView(report, -1, 64);
        for (int i = 0; i < 5; i++) page.addView(new Tile(i), -1, 64);
        setContentView(page);
    }

    private final class Tile extends Button {
        final int mode;
        final Paint paint = new Paint(Paint.ANTI_ALIAS_FLAG);

        Tile(int index) {
            super(MainActivity.this);
            mode = index;
            setBackground(null);
            setStateListAnimator(null);
            setPadding(0, 0, 0, 0);
            setAllCaps(false);
            setGravity(Gravity.CENTER);
            setIncludeFontPadding(false);
            setTextColor(0xff132355);
            setTextSize(16);
            if (mode == 3) setMaxLines(1);
            else setSingleLine(true);
            if (mode == 2) setHorizontallyScrolling(false);
            setText("한 장 고르기");
            setOnClickListener(v -> report.setText(Integer.toString(mode + 1)));
            paint.setColor(getCurrentTextColor());
            paint.setTextSize(getTextSize());
            paint.setTextAlign(Paint.Align.CENTER);
        }

        @Override protected void onDraw(Canvas c) {
            setContentDescription(mode + "/" + getLayout().getWidth() + "/" + getScrollX());
            if (mode == 0) {
                super.onDraw(c);
                return;
            }
            c.save();
            if (mode == 4) c.translate(getScrollX(), getScrollY());
            float y = (getHeight() - paint.ascent() - paint.descent()) * .5f;
            c.drawText(getText().toString(), getWidth() * .5f, y, paint);
            c.restore();
        }
    }
}
