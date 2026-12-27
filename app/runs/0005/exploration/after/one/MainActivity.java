package studio.app;
import android.app.Activity;
import android.graphics.*;
import android.os.Bundle;
import android.view.*;
import android.widget.*;

public class MainActivity extends Activity {
    String[][] words = {{"토끼","부엉이","고슴도치"},{"줄무늬 베개","찻잔","꽃 한 송이"}};
    int[] shared = {0,0}, trial = {0,0};
    String old = "내 꿈을 반 나눠 줄게.";
    TextView title;
    EditText phrase;
    TextView[][] choices = new TextView[2][3];
    LinearLayout line;
    LinearLayout row() {
        LinearLayout r = new LinearLayout(this);
        line.addView(r,-1,-2); return r;
    }
    TextView control(LinearLayout parent, int h, String txt, Runnable go) {
        TextView v = new TextView(this);
        v.setTextColor(0xff302652);v.setTextSize(17);v.setGravity(17);v.setText(txt);
        if(go!=null)v.setOnClickListener(t -> go.run());
        parent.addView(v,new LinearLayout.LayoutParams(-1,h,1));return v;
    }
    protected void onCreate(Bundle in) {
        super.onCreate(in);
        line = new LinearLayout(this);line.setOrientation(1);line.setBackgroundColor(0xfffff5df);
        setContentView(line);
        edit();
    }
    void edit(){
        line.removeAllViews();
        title = control(row(),150,"",null);
        title.setBackgroundColor(0xff262856);title.setTextColor(0xffffdf9e);
        for(int g=0;g<2;g++) {
            LinearLayout r = row();
            for(int n=0;n<3;n++) {
                int k=g,j=n;
                choices[g][n] = control(r,100,words[g][n],() -> {trial[k]=j;refresh();});
            }
        }
        phrase = new EditText(this);phrase.setText(old);line.addView(phrase,-1,130);
        LinearLayout r=row();
        control(r,64,"고친 것 버리기",() -> {trial=shared.clone();show();});
        control(r,64,"함께 보기",() -> {shared=trial.clone();old=phrase.getText().toString();show();});
        refresh();
    }
    void refresh(){
        title.setText(words[0][trial[0]]+"  "+words[1][trial[1]]+"   →   달");
        for(int g=0;g<2;g++)for(int n=0;n<3;n++)choices[g][n].setBackgroundColor(n==trial[g]?0xfff8c783:0);
    }
    void show(){
        line.removeAllViews();
        control(row(),400,words[0][shared[0]]+"  "+words[1][shared[1]]+"   →   달\n\n“"+old+"”",null);
        control(row(),80,"다시 만들기",this::edit);
    }
}
