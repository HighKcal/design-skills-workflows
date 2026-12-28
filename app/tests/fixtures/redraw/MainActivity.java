package studio.app;

import android.app.Activity;
import android.graphics.Canvas;
import android.os.Bundle;
import android.view.MotionEvent;
import android.view.View;

// Left and right taps both change state. Only the right one requests a repaint.
public class MainActivity extends Activity {
    private View panel;

    @Override protected void onCreate(Bundle state) {
        super.onCreate(state);
        panel = new View(this) {
            private int value;
            @Override public boolean onTouchEvent(MotionEvent e) {
                if (e.getActionMasked() == MotionEvent.ACTION_UP) {
                    value++;
                    if (e.getX() >= 180) invalidate();
                }
                return true;
            }
            @Override protected void onDraw(Canvas c) {
                c.drawColor(value % 2 == 0 ? 0xff81212b : 0xff145181);
            }
        };
        panel.setContentDescription(state == null ? "start" : state.getString("size"));
        setContentView(panel);
    }

    @Override protected void onSaveInstanceState(Bundle out) {
        var metrics = getResources().getDisplayMetrics();
        out.putString("size", panel.getWidth() + "x" + panel.getHeight() + " "
            + metrics.widthPixels + "x" + metrics.heightPixels);
        super.onSaveInstanceState(out);
    }
}
