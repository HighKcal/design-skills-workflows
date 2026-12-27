package studio.app;
import android.app.Activity;
import android.graphics.*;
import android.os.Bundle;
import android.view.*;
import android.widget.*;
public class MainActivity extends Activity {
    String[][] words = {{"토끼","부엉이","고슴도치"},{"줄무늬 베개","찻잔","꽃 한 송이"}};
    int[] shared={0,0},trial={0,0};
    String old="내 꿈을 반 나눠 줄게.", saying=old;
    LinearLayout page;
    EditText phrase;
    protected void onCreate(Bundle b) {
        super.onCreate(b);
        page=new LinearLayout(this);page.setOrientation(1);page.setBackgroundColor(0xff2d2850);setContentView(page);step(0);
    }
    void act(int height, String name, Runnable next){
        TextView v = new TextView(this);v.setTextSize(19);v.setGravity(17);v.setText(name);v.setTextColor(0xffffdb9b);
        if(next!=null)v.setOnClickListener(o -> next.run());
        page.addView(v,-1,height);
    }
    void step(int s) {
        page.removeAllViews();
        String scene=words[0][trial[0]]+"  "+words[1][trial[1]]+"   →   달";
        if(s==3) {
            act(425,scene+"\n\n“"+saying+"”",null);
            act(72,"다시 만들기",()->step(0));return;
        }
        act(145,scene+"\n\n"+new String[]{"누가 갈까?","무엇을 줄까?","뭐라고 말할까?"}[s],null);
        if(s<2){
            for(int n=0;n<3;n++){
                int j=n;
                act(110,(j==trial[s]?"✓   ":"")+words[s][j],()->{trial[s]=j;step(s+1);});
            }
        }else{
            phrase = new EditText(this);phrase.setTextColor(Color.WHITE);phrase.setText(saying);page.addView(phrase,-1,205);
            act(125,"함께 보기",()->{old=saying=phrase.getText().toString();shared=trial.clone();step(3);});
        }
        act(65,s>0?"앞으로":"",()->{if(s==2)saying=phrase.getText().toString();step(Math.max(0,s-1));});
        act(65,"고친 것 버리기",()->{trial=shared.clone();saying=old;step(3);});
    }
}
