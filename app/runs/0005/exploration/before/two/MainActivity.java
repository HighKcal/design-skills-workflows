package studio.app;
import android.app.Activity;
import android.os.Bundle;
import android.graphics.*;
import android.view.*;
import android.widget.*;
public class MainActivity extends Activity {
    int f,g,tab;
    String[] names={"토끼","부엉이","고슴도치","줄무늬 베개","찻잔","꽃 한 송이"};
    LinearLayout shell;
    TextView text(String s,int sz,int fg,int bg){
      TextView v=new TextView(this);v.setGravity(Gravity.CENTER);v.setTextSize(sz);v.setText(s);v.setTextColor(fg);v.setBackgroundColor(bg);return v;
    }
    void add(View v,int h){shell.addView(v,-1,h);}
    class Art extends View{
      int k;
      Art(int i){super(MainActivity.this);k=i;}
      Paint p=new Paint(1);
      void oval(int c,float x,float y,float w,float h){p.setColor(c);getCanvas.drawOval(x-w,y-h,x+w,y+h,p);}
      Canvas getCanvas;
      void draw(int i,int x,int y,float scale){
        Canvas c=getCanvas;
        c.save();c.translate(x,y);c.scale(scale,scale);
        int milk=0xffffedce,brown=0xff502536,pink=0xffce5555;
        if(i<3){
          if(i==0){for(int d:new int[]{-10,10}){oval(milk,d,-20,6,18);oval(pink,d,-21,3,12);}}
          if(i==1){oval(brown,-12,-12,9,11);oval(brown,12,-12,9,11);}
          if(i==2){for(int d=0;d<12;d++){c.rotate(30);oval(brown,-17,0,11,6);}}
          oval(i==1?0xffc97546:milk,0,0,22,20);
          for(int d:new int[]{-9,9}){if(i==1)oval(milk,d,0,9,10);oval(brown,d,0,2,3);}
          oval(pink,0,7,3,2);
        } else if(i==3){p.setColor(milk);c.drawRect(-21,-14,21,14,p);p.setColor(pink);for(int d=-16;d<=16;d+=8)c.drawRect(d-2,-14,d+2,14,p);}
        else if(i==4){oval(milk,13,-5,12,10);oval(0xff99bbbb,13,-5,9,6);oval(milk,-3,-2,18,16);oval(brown,-3,-9,18,5);}
        else {p.setColor(0xff579671);c.drawRect(-2,-8,2,23,p);c.translate(0,-8);for(int j=0;j<7;j++){c.rotate(51);oval(pink,10,0,8,6);}oval(0xffffd872,0,0,8,8);}
        c.restore();
      }
      public void onDraw(Canvas c){getCanvas=c;
        if(k<0){
          c.drawColor(0xff272658);c.scale(getWidth()/360f,getHeight()/200f);oval(0xffffd878,264,76,60,60);
          oval(0xff39334c,243,75,3,5);oval(0xff39334c,267,75,3,5);
          oval(0xff5f5683,192,207,250,60);draw(f,88,118,2);draw(g+3,170,128,1.25f);
        }else{c.drawColor((k<3?f:g+3)==k?0xffffbf82:0xffe9dde0);draw(k,getWidth()/2,getHeight()/2+4,getHeight()/68f);}
      }
    }
    public void onCreate(Bundle b){super.onCreate(b);shell=new LinearLayout(this);shell.setOrientation(1);shell.setBackgroundColor(0xfffdf4e3);setContentView(shell);build();}
    EditText line;
    void build(){
      String say=line==null?"내 꿈을 반 나눠 줄게.":line.getText().toString();
      shell.removeAllViews();
      line=new EditText(this);line.setText(say);line.setGravity(Gravity.CENTER);line.setTextSize(20);
      add(text("달아, 아직 안 자?",21,0xffffdbac,0xff272658),52);

      add(new Art(-1),306);add(line,88);
      LinearLayout tabs=new LinearLayout(this);add(tabs,54);
      for(int i=0;i<2;i++){
        int ix=i;TextView t=text(i==0?"친구 고르기":"선물 고르기",17,0xff272658,i==tab?0xffffd878:0xffe9dde0);
        t.setOnClickListener(v->{tab=ix;build();});tabs.addView(t,new LinearLayout.LayoutParams(0,54,1));
      }
      row(tab,137);
      add(text("함께 보기",18,0xffffffff,0xff272658),56);
    }
    void row(int page,int h){
      LinearLayout row=new LinearLayout(this);add(row,h);
      for(int j=0;j<3;j++){
        int ix=j+3*page;LinearLayout cell=new LinearLayout(this);cell.setOrientation(1);
        cell.addView(new Art(ix),-1,h-30);cell.addView(text(names[ix],15,0xff31243e,0xfffdf4e3),-1,30);
        cell.setOnClickListener(v->{if(ix<3)f=ix;else g=ix-3;build();});
        row.addView(cell,new LinearLayout.LayoutParams(0,h,1));
      }
    }
}
