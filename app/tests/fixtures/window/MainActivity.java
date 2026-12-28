package studio.app;

import android.app.Activity;
import android.graphics.drawable.ColorDrawable;
import android.os.Bundle;
import android.view.InputDevice;
import android.view.MotionEvent;
import android.view.View;

// The two left strips are owned by the activity. Only the right half reaches the view.
public class MainActivity extends Activity {
    private int activity, blocked, leaked, finger, moves, releases;
    private View surface;

    @Override protected void onCreate(Bundle state) {
        super.onCreate(state);
        getWindow().setBackgroundDrawable(new ColorDrawable(0xff694155));
        surface = new View(this) {
            @Override public boolean onTouchEvent(MotionEvent event) {
                if (event.getActionMasked() == MotionEvent.ACTION_MOVE) moves++;
                if (event.getActionMasked() == MotionEvent.ACTION_UP) {
                    releases++;
                    if (event.getX() < 180) leaked++;
                    if (event.isFromSource(InputDevice.SOURCE_TOUCHSCREEN)
                        && event.getToolType(0) == MotionEvent.TOOL_TYPE_FINGER) finger++;
                    MainActivity.this.getWindow().setBackgroundDrawable(new ColorDrawable(0xff074969));
                    report();
                }
                return true;
            }
        };
        setContentView(surface);
        report();
    }

    @Override public boolean dispatchTouchEvent(MotionEvent event) {
        if (event.getX() >= 180) return super.dispatchTouchEvent(event);
        if (event.getActionMasked() == MotionEvent.ACTION_UP) {
            if (event.getX() < 90) activity++;
            else blocked++;
            report();
        }
        return true;
    }

    private void report() {
        surface.setContentDescription(activity + "/" + blocked + "/" + leaked + "/"
            + finger + "/" + moves + "/" + releases);
    }
}
