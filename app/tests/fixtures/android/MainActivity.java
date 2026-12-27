package studio.app;

import android.app.Activity;
import android.graphics.Color;
import android.os.Bundle;
import android.view.Gravity;
import android.widget.Button;
import android.widget.EditText;
import android.widget.FrameLayout;
import android.widget.TextView;

// Tiny calibration example. An opaque sibling can intercept taps on an enabled button.
public class MainActivity extends Activity {
    private int count;
    private TextView counter;
    private void update() {
        counter.setText(count + "장 기록");
        counter.setBackgroundColor(count == 0 ? 0xff2458ab : 0xffb03724);
    }

    @Override public void onCreate(Bundle state) {
        super.onCreate(state);
        count = state == null ? 0 : state.getInt("count");
        FrameLayout frame = new FrameLayout(this);
        frame.setBackgroundColor(0xfffaf7ee);
        counter = new TextView(this);
        counter.setTextColor(Color.WHITE);
        counter.setGravity(Gravity.CENTER);
        update();
        frame.addView(counter, new FrameLayout.LayoutParams(-1, 70));

        EditText edit = new EditText(this);
        edit.setSingleLine();
        edit.setId(101);
        edit.setHint("짧은 제목");
        FrameLayout.LayoutParams title = new FrameLayout.LayoutParams(-1, 64);
        title.setMargins(20, 84, 20, 0);
        frame.addView(edit, title);

        Button add = new Button(this);
        add.setText("한 장 추가");
        add.setOnClickListener(v -> { count++; update(); });
        frame.addView(add, new FrameLayout.LayoutParams(260, 66, Gravity.CENTER));
        TextView shield = new TextView(this);
        shield.setBackgroundColor(0xff222222);
        shield.setText("덮임");
        shield.setTextColor(Color.WHITE);
        shield.setGravity(Gravity.CENTER);
        shield.setClickable(true);
        shield.setElevation(32);
        FrameLayout.LayoutParams cover = new FrameLayout.LayoutParams(90, 60, Gravity.CENTER);
        cover.leftMargin = 86;
        frame.addView(shield, cover);
        // Both text values are complete. The second view clips the final lines.
        for (int i = 0; i < 2; i++) {
            TextView poem = new TextView(this);
            poem.setText("새벽에\n\n파도는\n조용히.");
            poem.setTextSize(15);
            poem.setGravity(Gravity.TOP);
            FrameLayout.LayoutParams verse = new FrameLayout.LayoutParams(148, i == 0 ? 200 : 42);
            verse.setMargins(22 + i * 168, 408, 0, 0);
            frame.addView(poem, verse);
        }
        setContentView(frame);
    }

    @Override protected void onSaveInstanceState(Bundle out) {
        out.putInt("count", count);
        super.onSaveInstanceState(out);
    }
}
