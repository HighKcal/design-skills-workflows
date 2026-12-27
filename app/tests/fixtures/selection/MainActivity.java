package studio.app;

import android.app.Activity;
import android.os.Bundle;
import android.view.Gravity;
import android.widget.EditText;
import android.widget.LinearLayout;

/** Negative controls and a narrow Android 15 host comparison. Never ship the timer. */
public class MainActivity extends Activity {
    private EditText delayed;
    private Guarded guarded;

    private class Guarded extends EditText {
        boolean restoring;

        Guarded() { super(MainActivity.this); }

        private void checkSwap(int anchor, int end) {
            if (restoring && isFocused() && anchor > end && end >= 0
                    && getSelectionStart() == end && getSelectionEnd() == anchor) {
                restoring = false;
                setSelection(anchor, end);
            }
        }
        @Override public boolean onPreDraw() {
            int a = getSelectionStart(), b = getSelectionEnd();
            boolean draw = super.onPreDraw();
            checkSwap(a, b);
            return draw;
        }
        @Override public void onWindowFocusChanged(boolean focus) {
            int a = getSelectionStart(), b = getSelectionEnd();
            super.onWindowFocusChanged(focus);
            if (focus) checkSwap(a, b);
            restoring = false;
        }
    }

    private void add(LinearLayout box, EditText field, int id, String label) {
        field.setId(id);
        field.setContentDescription(label);
        field.setHint(label);
        field.setGravity(Gravity.TOP);
        box.addView(field, new LinearLayout.LayoutParams(-1, 0, 1));
    }

    @Override public void onCreate(Bundle saved) {
        super.onCreate(saved);
        LinearLayout box = new LinearLayout(this);
        box.setOrientation(LinearLayout.VERTICAL);
        add(box, new EditText(this), 101, "기본");
        add(box, delayed = new EditText(this), 102, "지연");
        add(box, guarded = new Guarded(), 103, "교환 확인");
        setContentView(box);
    }

    @Override protected void onRestoreInstanceState(Bundle state) {
        super.onRestoreInstanceState(state);
        guarded.restoring = true;
        int a = delayed.getSelectionStart(), b = delayed.getSelectionEnd();
        if (a > b && b >= 0) {
            // Intentionally wrong. A new tap or edit may occur during this wait.
            delayed.postDelayed(() -> delayed.setSelection(
                    Math.min(a, delayed.length()), Math.min(b, delayed.length())), 500);
        }
    }
}
