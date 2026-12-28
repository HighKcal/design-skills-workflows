package studio.app;

import android.app.Activity;
import android.graphics.Bitmap;
import android.graphics.Canvas;
import android.graphics.Color;
import android.graphics.Paint;
import android.graphics.Path;
import android.graphics.PorterDuff;
import android.graphics.PorterDuffXfermode;
import android.graphics.Rect;
import android.graphics.RectF;
import android.graphics.Typeface;
import android.os.Build;
import android.os.Bundle;
import android.util.TypedValue;
import android.view.MotionEvent;
import android.view.View;
import android.view.ViewGroup;
import android.view.Window;
import android.view.WindowInsets;
import android.view.WindowInsetsController;
import android.widget.Button;
import android.widget.TextView;
import java.util.Random;

public class MainActivity extends Activity {
    static final int NAVY = 0xff172f55, INDIGO = 0xff214879, FLAME = 0xffb63827;
    static final int LINEN = 0xfff8f5ed, WHITE = 0xfffffdf8, TYPE = 0xff343641;
    static final String[][] NAMES = {
        {"목욕탕 문 닫을 즈음", "막차가 건너간 자리"},
        {"옥상 붕어", "배달 가는 달"}, {"왼쪽", "오른쪽"}
    };
    static final String[] HEADINGS = {"쪽빛 풍경", "다홍 꿈", "꿈이 가는 쪽"};
    static final int SHOW = 6, EDIT = 7, AGAIN = 8;
    final int[] choice = {0, 0, 1};
    boolean handingOver;
    Workshop work;
    float density, typeScale;
    final Press press = new Press();

    @Override protected void onCreate(Bundle saved) {
        super.onCreate(saved);
        requestWindowFeature(Window.FEATURE_NO_TITLE);
        density = getResources().getDisplayMetrics().density;
        typeScale = getResources().getConfiguration().fontScale;
        if (saved != null) {
            int[] previous = saved.getIntArray("plates");
            if (previous != null) System.arraycopy(previous, 0, choice, 0, 3);
            handingOver = saved.getBoolean("counter");
        }
        work = new Workshop();
        setContentView(work);
        if (Build.VERSION.SDK_INT >= 30) {
            WindowInsetsController bars = getWindow().getInsetsController();
            if (bars != null) bars.setSystemBarsAppearance(
                WindowInsetsController.APPEARANCE_LIGHT_NAVIGATION_BARS,
                WindowInsetsController.APPEARANCE_LIGHT_NAVIGATION_BARS |
                WindowInsetsController.APPEARANCE_LIGHT_STATUS_BARS);
        }
        work.bind();
    }

    @Override protected void onSaveInstanceState(Bundle out) {
        out.putIntArray("plates", choice.clone());
        out.putBoolean("counter", handingOver);
        super.onSaveInstanceState(out);
    }

    @SuppressWarnings("deprecation")
    @Override public void onBackPressed() {
        if (handingOver) act(EDIT);
        else super.onBackPressed();
    }

    void act(int id) {
        if (id < SHOW) {
            if (handingOver || choice[id/2] == id%2) return;
            choice[id/2] = id%2;
        } else {
            if (id == AGAIN && handingOver) {
                choice[0] = choice[1] = 0;
                choice[2] = 1;
            }
            handingOver = id == SHOW;
        }
        work.bind();
    }

    static float clamp(float x) { return Math.min(1f, Math.max(0f, x)); }
    int px(float x) { return Math.round(x*density); }

    // Drawing helpers use dp except in the printing plates, where the canvas is 900 × 600.
    static Paint pen() {
        Paint p = new Paint(Paint.ANTI_ALIAS_FLAG | Paint.FILTER_BITMAP_FLAG);
        p.setStrokeCap(Paint.Cap.ROUND);
        p.setStrokeJoin(Paint.Join.ROUND);
        return p;
    }

    static void solid(Paint p, int col) {
        p.setColor(col);
        p.setStyle(Paint.Style.FILL);
    }

    static void stroke(Paint p, int col, float weight) {
        p.setColor(col);
        p.setStyle(Paint.Style.STROKE);
        p.setStrokeWidth(weight);
    }

    static void poly(Canvas c, Paint p, float... a) {
        Path s = new Path();
        s.moveTo(a[0], a[1]);
        for (int i = 2; i<a.length; i+=2) s.lineTo(a[i], a[i+1]);
        c.drawPath(s, p);
    }

    static void sparkle(Canvas c, Paint p, float x, float y, float r) {
        poly(c,p,x,y-r, x+r*.23f,y-r*.23f, x+r*.8f,y, x+r*.21f,y+r*.21f,
            x,y+r, x-r*.22f,y+r*.2f, x-r*.8f,y, x-r*.22f,y-r*.21f);
    }

    static float fit(Paint p, String s, float size, float max, boolean bold) {
        p.setTypeface(bold ? Typeface.DEFAULT_BOLD : Typeface.DEFAULT);
        p.setTextSize(size);
        float w = p.measureText(s);
        if (w>max && max>0) p.setTextSize(size*max/w);
        return p.measureText(s);
    }

    static void letters(Canvas c, Paint p, String s, float left, float centerY, int col) {
        solid(p,col);
        c.drawText(s,left,centerY-(p.ascent()+p.descent())*.5f,p);
    }

    static void arrow(Canvas c, Paint p, float x, float y, float length, float weight,
                      int col, boolean right) {
        c.save();
        c.translate(x,y);
        c.scale(right ? length : -length,length);
        stroke(p,col,weight/length);
        c.drawLine(-.5f,0,.47f,0,p);
        poly(c,p,.13f,-.34f,.5f,0,.13f,.34f);
        c.restore();
    }

    // All page measurements are shared. The proof stays put when the printer takes the phone.
    final class Workshop extends ViewGroup {
        final Paint p = pen();
        final Title title = new Title();
        final Proof proof = new Proof();
        final Caption[] captions = new Caption[3];
        final CounterLine[] ticket = new CounterLine[3];
        final Key[] keys = new Key[9];
        final Rect insets = new Rect();
        final Path edge = new Path();
        float spread;
        float deckBottom;
        long lastChange = -1000;
        float lastX, lastY;

        Workshop() {
            super(MainActivity.this);
            setWillNotDraw(false);
            setBackgroundColor(LINEN);
            addView(title);
            addView(proof);
            for (int i=0; i<3; i++) {
                addView(captions[i] = new Caption(i));
                addView(keys[2*i] = new Key(2*i,NAMES[i][0]));
                addView(keys[2*i+1] = new Key(2*i+1,NAMES[i][1]));
                addView(ticket[i] = new CounterLine(i));
            }
            addView(keys[SHOW] = new Key(SHOW,"인쇄실에 보여 주기"));
            addView(keys[EDIT] = new Key(EDIT,"다시 고르기"));
            addView(keys[AGAIN] = new Key(AGAIN,"다음 손님 · 처음부터"));
        }

        @Override public WindowInsets onApplyWindowInsets(WindowInsets value) {
            if (Build.VERSION.SDK_INT >= 30) {
                android.graphics.Insets now = value.getInsets(
                    WindowInsets.Type.systemBars() | WindowInsets.Type.displayCutout());
                if (insets.left != now.left || insets.top != now.top ||
                    insets.right != now.right || insets.bottom != now.bottom) {
                    insets.set(now.left,now.top,now.right,now.bottom);
                    requestLayout();
                }
            }
            return value;
        }

        void bind() {
            title.setText(handingOver ? "이대로 찍어 주세요" : "두 번 찍는 밤");
            proof.setContentDescription("가로 15, 세로 10센티미터 엽서. "+NAMES[0][choice[0]]+
                ", "+NAMES[1][choice[1]]+", "+NAMES[2][choice[2]]+"으로");
            proof.image = press.print(choice[0],choice[1],choice[2]);
            proof.invalidate();
            for (int i=0; i<3; i++) {
                captions[i].setVisibility(handingOver ? GONE : VISIBLE);
                ticket[i].setVisibility(handingOver ? VISIBLE : GONE);
                if (handingOver) {
                    ticket[i].setText(HEADINGS[i]+"  "+NAMES[i][choice[i]]);
                    ticket[i].invalidate();
                }
            }
            for (int i=0; i<9; i++) {
                Key k = keys[i];
                k.setVisibility((i>SHOW)==handingOver ? VISIBLE : GONE);
                if (i<SHOW) {
                    k.setSelected(choice[i/2]==i%2);
                    k.setContentDescription(HEADINGS[i/2]+", "+k.getText());
                }
                k.invalidate();
            }
            requestLayout();
            invalidate();
        }

        void place(View v, float x, float y, float w, float h) {
            Rect r = new Rect(px(x)+insets.left, px(y)+insets.top,
                px(x+w)+insets.left, px(y+h)+insets.top);
            v.setTag(r);
            v.measure(MeasureSpec.makeMeasureSpec(r.width(), MeasureSpec.EXACTLY),
                MeasureSpec.makeMeasureSpec(r.height(), MeasureSpec.EXACTLY));
        }

        @Override protected void onMeasure(int ws, int hs) {
            int width = MeasureSpec.getSize(ws), height = MeasureSpec.getSize(hs);
            setMeasuredDimension(width,height);
            float w = (width-insets.left-insets.right)/density;
            float h = (height-insets.top-insets.bottom)/density;
            float spare = h - (w-32)*2/3f - 421;
            float plus = spread = clamp(spare/217);
            float minus = clamp(-spare/72);
            float side = 16+4*plus, inner = w-2*side, gutter=8+3*plus;
            float top = 60+26*plus-10*minus;
            float under = 20+17*plus-8*minus;
            float pad = 14+17*plus-6*minus;
            float label = 23+13*plus-4*minus;
            float gap = 11+15*plus-6*minus;
            float endGap = 20+22*plus-10*minus;
            float primary = 54+10*plus-6*minus;
            float last = h-(18+18*plus-9*minus)-primary;
            float paperH = Math.max(1, Math.min(inner*2/3,
                last-endGap-3*label-2*gap-144-top-under-pad));
            float paperW = paperH*1.5f;
            float y = top+paperH+under+pad;
            deckBottom = y-pad+insets.top/density;
            place(title, side, 0, inner, top);
            place(proof, (w-paperW)/2, top, paperW, paperH);
            float column = (inner-gutter)/2;
            float block = last-endGap-y;
            float row = Math.max(1,(block-3*label-2*gap)/3);
            for (int i=0; i<3; i++) {
                float ty = y+i*(label+row+gap);
                place(captions[i],side,ty,inner,label);
                place(keys[i*2],side,ty+label,column,row);
                place(keys[i*2+1],side+column+gutter,ty+label,column,row);
                place(ticket[i],side,y+i*block/3,inner,Math.max(1,block/3));
            }
            place(keys[SHOW],side,last,inner,primary);
            float first = (inner-gutter)*.41f;
            place(keys[EDIT],side,last,first,primary);
            place(keys[AGAIN],side+first+gutter,last,inner-gutter-first,primary);
            edge.reset();
            edge.moveTo(0,0);
            edge.lineTo(width/density,0);
            Random r = new Random(1521);
            for (float x=width/density; x>=-4; x-=2+r.nextFloat()*2)
                edge.lineTo(x,deckBottom+r.nextFloat()*2.7f-1.35f);
            edge.lineTo(-4,deckBottom);
            edge.close();
        }

        @Override protected void onLayout(boolean changed,int l,int t,int r,int b) {
            for (int i=0; i<getChildCount(); i++) {
                View v=getChildAt(i);
                Rect pos=(Rect)v.getTag();
                v.layout(pos.left,pos.top,pos.right,pos.bottom);
            }
        }

        @Override protected void onDraw(Canvas c) {
            c.save();
            c.scale(density,density);
            solid(p,NAVY);
            c.drawPath(edge,p);
            Rect at=(Rect)proof.getTag();
            float x=at.left/density, y=at.top/density;
            for(int a=5; a>0; a--) {
                solid(p,0x10091121);
                c.drawRect(x-a*.64f,y+2-a*.65f,at.right/density+a*.64f,at.bottom/density+2+a,p);
            }
            c.restore();
        }
    }

    abstract class PrintedText extends TextView {
        final Paint p = pen();
        PrintedText(float size) {
            super(MainActivity.this);
            setTextSize(TypedValue.COMPLEX_UNIT_SP,size);
            setIncludeFontPadding(false);
            setPadding(0,0,0,0);
            setSingleLine(true);
        }
        @Override protected final void onDraw(Canvas c) {
            c.save();
            c.translate(getScrollX(),getScrollY());
            c.scale(density,density);
            face(c,getWidth()/density,getHeight()/density);
            c.restore();
        }
        abstract void face(Canvas c,float w,float h);
    }

    final class Title extends PrintedText {
        Title() { super(24); }
        @Override void face(Canvas c,float w,float h) {
            float mid=h/2, s=1+work.spread*.16f;
            c.save();
            c.translate(18*s,mid);
            c.scale(s,s);
            solid(p,0xffff8059);
            c.drawCircle(-1,-1,12,p);
            solid(p,NAVY);
            c.drawRect(-16,0,16,17,p);
            stroke(p,0xffffeed2,1.85f);
            for(int i=0;i<3;i++) {
                Path line=new Path();
                float y=2+4*i;
                line.moveTo(-16+i*2,y);
                line.cubicTo(-7,y-4,3,y+4,16-i*2,y-1);
                c.drawPath(line,p);
            }
            solid(p,0xffffeed2);
            sparkle(c,p,13,-11,3.6f);
            sparkle(c,p,-14,-7,2.6f);
            c.restore();

            String line=getText().toString();
            float tx=44*s;
            fit(p,line,(handingOver ? 21:24)*s*typeScale,w-tx-74*s,true);
            letters(c,p,line,tx,mid-.4f,WHITE);

            c.save();
            c.translate(w-31*s,mid);
            c.scale(s,s);
            c.rotate(-4);
            int ink=0xffff9673;
            stroke(p,ink,1.5f);
            poly(c,p,-28,-12,-14,-12.4f,8,-12,27,-12.3f,28,10.8f,26,12,-27,12,-28,-12);
            float tw=fit(p,"종이잠",14,46,true);
            letters(c,p,"종이잠",-tw/2,-.35f,ink);
            c.restore();
        }
    }

    final class Proof extends View {
        final Paint p=pen();
        Bitmap image;
        Proof() {
            super(MainActivity.this);
            setImportantForAccessibility(IMPORTANT_FOR_ACCESSIBILITY_YES);
        }
        @Override protected void onDraw(Canvas c) {
            if(image!=null) c.drawBitmap(image,null,new Rect(0,0,getWidth(),getHeight()),p);
        }
    }

    final class Caption extends PrintedText {
        final int i;
        Caption(int index) {
            super(14);
            i=index;
            setText(HEADINGS[i]);
        }
        @Override void face(Canvas c,float w,float h) {
            int col=i==0 ? INDIGO : FLAME;
            float y=h*.4f, s=1+work.spread*.13f;
            c.save();
            c.translate(8*s,y);
            c.scale(s,s);
            if(i<2) {
                solid(p,col);
                poly(c,p,-8,-2,-6,-4,6,-5,8,-3,7,3,4,4,-6,5,-8,3);
                stroke(p,LINEN,.75f);
                c.drawLine(-8,3,-3,2.3f,p);
                c.drawLine(5,-3,9,-4,p);
            } else {
                stroke(p,col,1.8f);
                poly(c,p,-3,-3.8f,-7.3f,0,-3,3.8f);
                poly(c,p,3,-3.8f,7.3f,0,3,3.8f);
                c.drawLine(-6,0,6,0,p);
            }
            c.restore();
            fit(p,HEADINGS[i],Math.min(h*.72f,14*s*typeScale),w-26,true);
            letters(c,p,HEADINGS[i],23*s,y-.3f,col);
        }
    }

    final class CounterLine extends PrintedText {
        final int i;
        CounterLine(int index) { super(20); i=index; }

        @Override void face(Canvas c,float w,float h) {
            int col=i==0 ? INDIGO : FLAME;
            float tile=Math.min(w*.263f,(h-16)*1.5f);
            float mid=h*.5f, tx=tile+18;
            if(i<2) {
                RectF box=new RectF(0,mid-tile/3,tile,mid+tile/3);
                solid(p,0xfff4e8ce);
                c.drawRect(box,p);
                c.save();
                if(i==1 && choice[2]==0) c.scale(-1,1,tile/2,mid);
                c.drawBitmap(press.sample(i*2+choice[i]),null,box,p);
                c.restore();
                stroke(p,0x24393221,1);
                c.drawRect(box,p);
            } else {
                arrow(c,p,tile/2,mid,tile*.56f,4.4f,col,choice[2]==1);
            }
            float s=1+work.spread*.12f;
            fit(p,HEADINGS[i],Math.min(h*.23f,14*s*typeScale),w-tx,true);
            letters(c,p,HEADINGS[i],tx,mid-14*s,col);
            String name=NAMES[i][choice[i]];
            fit(p,name,Math.min(h*.32f,21*s*typeScale),w-tx,true);
            letters(c,p,name,tx,mid+10*s,NAVY);
            if(i<2) {
                stroke(p,0xffc7beaf,1);
                for(float t=1;t<w;t+=7)c.drawLine(t,h-1,t+3,h-1,p);
            }
        }
    }

    final class Key extends Button {
        final int id;
        final Paint p=pen();
        boolean discard;
        float downX, downY;
        long downTime;
        Key(int code,String text) {
            super(MainActivity.this);
            id=code;
            setBackground(null);
            setStateListAnimator(null);
            setAllCaps(false);
            setPadding(0,0,0,0);
            setMinHeight(0);
            setMinWidth(0);
            setSingleLine(true);
            setGravity(android.view.Gravity.START | android.view.Gravity.CENTER_VERTICAL);
            setEllipsize(null);
            setIncludeFontPadding(false);
            setText(text);
            setTextSize(TypedValue.COMPLEX_UNIT_SP,id==SHOW ? 17 : 15);
            setOnClickListener(v -> {
                if (id>=SHOW) {
                    work.lastChange=downTime;
                    work.lastX=downX;
                    work.lastY=downY;
                }
                act(id);
            });
        }

        // A second tap on the same bit of glass cannot roll straight into the next guest.
        @Override public boolean onTouchEvent(MotionEvent e) {
            if(e.getActionMasked()==MotionEvent.ACTION_DOWN) {
                downX=e.getRawX();
                downY=e.getRawY();
                downTime=e.getEventTime();
                discard = id>=SHOW && downTime-work.lastChange < 360 &&
                    Math.abs(downX-work.lastX)<px(30) && Math.abs(downY-work.lastY)<px(30);
            }
            if(discard) return true;
            return super.onTouchEvent(e);
        }

        @Override protected void onDraw(Canvas c) {
            c.save();
            // The button face is drawn in viewport coordinates, independent of TextView scrolling.
            c.translate(getScrollX(),getScrollY());
            c.scale(density,density);
            float w=getWidth()/density, h=getHeight()/density, mid=h/2;
            boolean selected=isSelected();
            boolean call=id==SHOW || id==AGAIN;
            int accent=id<=1 ? INDIGO : FLAME;
            int base=call ? NAVY : selected ? (id<2 ? 0xffe4edf6 : 0xffffeae0) : WHITE;
            int fg=call ? WHITE : selected ? accent : id==EDIT ? NAVY : TYPE;
            int line=call ? NAVY : selected ? accent : id==EDIT ? NAVY : 0xffd5d1c6;
            float weight=selected ? 1.7f : 1.1f;
            float inset=weight/2;
            RectF rect=new RectF(inset,inset,w-inset,h-inset);
            solid(p,base);
            c.drawRoundRect(rect,9,9,p);
            stroke(p,line,weight);
            c.drawRoundRect(rect,9,9,p);
            if(isPressed()) {
                solid(p,call ? 0x29ffffff : 0x1716334a);
                c.drawRoundRect(rect,9,9,p);
                c.translate(0,1);
            }
            if(isFocused() && !isInTouchMode()) {
                stroke(p,call ? WHITE : NAVY,1.5f);
                rect.inset(3,3);
                c.drawRoundRect(rect,6,6,p);
            }
            float s=1+work.spread*.1f;
            boolean arrowKey=id==4 || id==5;
            float size=(id==SHOW ? 17 : id==AGAIN ? 14.5f : 15)*s*typeScale;
            float extra=(id==SHOW ? 33 : id>=EDIT ? 24 : arrowKey ? 30 : selected ? 22 : 0)*s;
            String name=getText().toString();
            float x;
            if(id<2 && typeScale>=1.15f) {
                int space=name.indexOf(' ');
                String top=name.substring(0,space), bottom=name.substring(space+1);
                float tw=fit(p,bottom,Math.min(h*.375f,size),w-extra-16,selected);
                float center=(w+extra)/2;
                x=(w-tw-extra)/2;
                letters(c,p,top,center-p.measureText(top)/2,mid-p.getTextSize()*.58f,fg);
                letters(c,p,bottom,center-tw/2,mid+p.getTextSize()*.55f,fg);
            } else {
                float tw=fit(p,name,Math.min(h*.46f,size),w-extra-16,selected || id>=SHOW);
                x=(w-tw-extra)/2;
                letters(c,p,name,x+(id==5 ? 0 : extra),mid-.3f,fg);
            }
            if(arrowKey) {
                float iconX=id==4 ? x+10*s : w-x-10*s;
                if(selected) {
                    solid(p,accent);
                    c.drawCircle(iconX,mid,10.4f*s,p);
                }
                arrow(c,p,iconX,mid,(selected?11:15)*s,1.9f*s,selected?WHITE:TYPE,id==5);
            } else if(id<SHOW && selected) {
                solid(p,accent);
                c.drawCircle(x+7.5f*s,mid,7.5f*s,p);
                stroke(p,WHITE,1.85f*s);
                poly(c,p,x+4*s,mid,x+6.5f*s,mid+2.6f*s,x+11.3f*s,mid-2.7f*s);
            } else if(id>=SHOW) {
                c.save();
                c.translate(x+(id==SHOW ? 11 : 8)*s,mid);
                c.scale(s,s);
                stroke(p,fg,1.7f);
                if(id==SHOW) {
                    c.drawRoundRect(-10,-7.5f,10,7.5f,1.5f,1.5f,p);
                    c.drawLine(1,-4,1,4,p);
                    c.drawLine(-6,-1,-3,-1,p);
                    c.drawLine(-6,2,-3,2,p);
                    c.drawRect(4,-4,6.5f,-1,p);
                } else if(id==EDIT) {
                    poly(c,p,-7,7,-6,2.5f,3.8f,-7.1f,7.2f,-3.7f,-2.9f,6.1f,-7,7);
                    c.drawLine(1,-4,4.3f,-.6f,p);
                } else {
                    c.drawArc(-6.9f,-6.8f,6.9f,7,145,295,false,p);
                    poly(c,p,-7,-6,-6.8f,-1.5f,-2.2f,-1.8f);
                }
                c.restore();
            }
            c.restore();
        }
    }

    /* Four independent impressions. The red printing block flips, never the blue one.
       A carved-out line exposes the other ink, or the stock if neither ink is present. */
    static final class Press {
        static final int W=900, H=600;
        static final int PAPER=0xfff9efd6, BLUE=0xff193e75, RED=0xffe7482c, PLUM=0xff571b4d;
        final Bitmap[] plates=new Bitmap[4];
        final Bitmap[] samples=new Bitmap[4];
        final byte[][] masks=new byte[4][];
        final Bitmap[] proofs=new Bitmap[8];
        final int[] blend=new int[256*256];

        Press() {
            for (int b=0; b<256; b++) {
                int plain=mix(PAPER,BLUE,b), red=mix(RED,PLUM,b);
                for (int r=0; r<256; r++) blend[(b<<8)+r]=mix(plain,red,r);
            }
        }

        static int mix(int a,int b,int alpha) {
            int t=255-alpha;
            return Color.rgb((Color.red(a)*t+Color.red(b)*alpha+127)/255,
                (Color.green(a)*t+Color.green(b)*alpha+127)/255,
                (Color.blue(a)*t+Color.blue(b)*alpha+127)/255);
        }

        Bitmap plate(int i) {
            if (plates[i]==null) {
                Bitmap plate=Bitmap.createBitmap(W,H,Bitmap.Config.ARGB_8888);
                Carver artist=new Carver(new Canvas(plate),i<2?BLUE:RED);
                switch(i) {
                    case 0: artist.bathhouse(); break;
                    case 1: artist.river(); break;
                    case 2: artist.carp(); break;
                    case 3: artist.crescent(); break;
                }
                artist.wear(i);
                int[] argb=new int[W*H];
                plate.getPixels(argb,0,W,0,0,W,H);
                masks[i]=new byte[W*H];
                for(int j=0;j<argb.length;j++) masks[i][j]=(byte)(argb[j]>>>24);
                plate.setHasMipMap(true);
                plates[i]=plate;
            }
            return plates[i];
        }

        // Integrate the whole patch of ink so that the fine thread survives at ticket size.
        Bitmap sample(int i) {
            if(samples[i]==null) {
                plate(i);
                int[] pixels=new int[90*60];
                int pigment=(i<2 ? BLUE : RED)&0x00ffffff;
                for(int y=0;y<60;y++) {
                    for(int x=0;x<90;x++) {
                        int sum=0;
                        for(int v=y*10;v<y*10+10;v++)
                            for(int u=x*10;u<x*10+10;u++) sum+=masks[i][v*W+u]&255;
                        pixels[90*y+x]=(Math.min(255,(sum+37)/75)<<24)|pigment;
                    }
                }
                samples[i]=Bitmap.createBitmap(pixels,90,60,Bitmap.Config.ARGB_8888);
            }
            return samples[i];
        }

        Bitmap print(int place, int dream, int toward) {
            int code=4*place+2*dream+toward;
            if(proofs[code]!=null) return proofs[code];
            plate(place);
            plate(2+dream);
            byte[] blue=masks[place], red=masks[2+dream];
            int[] sheet=new int[W*H];
            int grain=194935;
            for (int y=0; y<H; y++) {
                int i=y*W, j=i+(toward==1?0:W-1);
                for(int x=0; x<W; x++,i++,j+=(toward==1?1:-1)) {
                    int key=((blue[i]&255)<<8)+(red[j]&255);
                    grain=1664525*grain+1013904223;
                    int shade=key==0 ? (grain>>28)-2 : grain>>27;
                    int color=blend[key];
                    if(key!=0 && ((grain>>>13)&255)<9) color=mix(color,PAPER,126);
                    if (Color.red(color)>239) shade=Math.min(shade,5);
                    sheet[i]=color+shade*0x010101;
                }
            }
            Bitmap full=Bitmap.createBitmap(sheet,W,H,Bitmap.Config.ARGB_8888);
            proofs[code]=Bitmap.createScaledBitmap(full,W/2,H/2,true);
            full.recycle();
            return proofs[code];
        }
    }

    static final class Curve {
        final Path p=new Path();
        Curve(float x,float y) { p.moveTo(x,y); }
        Curve l(float x,float y) { p.lineTo(x,y); return this; }
        Curve q(float x,float y,float a,float b) { p.quadTo(x,y,a,b); return this; }
        Curve c(float x,float y,float a,float b,float i,float j) {
            p.cubicTo(x,y,a,b,i,j); return this;
        }
    }

    static final class Carver {
        final Canvas c;
        final Paint p=pen();
        final PorterDuffXfermode clear=new PorterDuffXfermode(PorterDuff.Mode.CLEAR);
        Carver(Canvas target,int color) {
            c=target;
            p.setColor(color);
            c.clipRect(25,24,875,576);
        }
        void ink() { p.setXfermode(null); }
        void cut() { p.setXfermode(clear); }
        void flat() { p.setStyle(Paint.Style.FILL); }
        void point(float weight) {
            p.setStyle(Paint.Style.STROKE);
            p.setStrokeWidth(weight);
        }
        Curve at(float x,float y) { return new Curve(x,y); }
        void shape(Curve a) { flat(); c.drawPath(a.p,p); }
        void mark(float w,Curve a) { point(w); c.drawPath(a.p,p); }
        void slab(float l,float t,float r,float b) { flat(); c.drawRect(l,t,r,b,p); }
        void ring(float x,float y,float r,float width) { point(width); c.drawCircle(x,y,r,p); }
        void dot(float x,float y,float r) { flat(); c.drawCircle(x,y,r,p); }
        void oval(float x,float y,float a,float b) { flat(); c.drawOval(x-a,y-b,x+a,y+b,p); }
        void area(float... xy) { flat(); poly(c,p,xy); }
        void line(float w,float... xy) { point(w); poly(c,p,xy); }
        void star(float x,float y,float r) { flat(); sparkle(c,p,x,y,r); }
        void arc(float x,float y,float rx,float ry,float a,float b,float width) {
            point(width);
            c.drawArc(x-rx,y-ry,x+rx,y+ry,a,b,false,p);
        }

        // One pointed gouge mark, broad in the middle.
        void sliver(float x,float y,float a,float b,float t) {
            float dx=a-x, dy=b-y, len=(float)Math.hypot(dx,dy);
            if(len<1) return;
            float u=dy*t/len, v=-dx*t/len, mx=(x+a)/2, my=(y+b)/2;
            shape(at(x,y).q(mx+u,my+v,a,b).q(mx-u*.74f,my-v*.74f,x,y));
        }

        void wear(int i) {
            cut();
            Random rnd=new Random(5678+i);
            for (int j=0;j<3100;j++) {
                float x=rnd.nextInt(900), y=rnd.nextInt(600);
                float rad=.24f+rnd.nextFloat()*1.1f;
                if(j%9==0) sliver(x,y,x+2+rnd.nextFloat()*8,y-2-rnd.nextFloat()*2,rad);
                else oval(x,y,rad*1.28f,rad*.82f);
            }
            if(i<2) {
                for(int x=25;x<876;x+=3) oval(x,576,3,rnd.nextFloat()*2.9f);
                for(int y=25;y<577;y+=3) {
                    oval(25,y,rnd.nextFloat()*3,3);
                    oval(875,y,rnd.nextFloat()*2.8f,3);
                }
            }
            ink();
        }

        void sky(boolean bath) {
            ink();
            star(67,61,15);
            dot(89,47,3.6f);
            star(291,67,11);
            star(578,54,9);
            star(824,74,15);
            dot(785,39,4);
            dot(326,96,3);
            dot(704,48,3.8f);
            if(bath) {
                star(60,269,14);
                star(798,234,17);
                star(832,251,7);
                star(708,305,10);
                star(263,265,9);
                dot(746,273,3);
                dot(353,309,4);
                dot(115,216,3.5f);
                cloud(24,226,101,1);
                cloud(728,260,158,.84f);
                cloud(575,330,103,.54f);
                cloud(178,299,118,.63f);
            } else {
                cloud(25,196,115,.86f);
                star(753,227,9);
                star(73,150,10);
                dot(189,71,3.7f);
                star(277,209,9);
                dot(316,254,4);
            }
        }

        void cloud(float x,float y,float w,float factor) {
            c.save();
            c.translate(x,y);
            c.scale(w/140,factor);
            shape(at(0,0).q(18,-9,34,-9).c(45,-31,71,-24,81,-15)
                .q(96,-19,103,-8).l(143,-3).q(100,1,0,0));
            sliver(22,8,103,5,4);
            c.restore();
        }

        void bathhouse() {
            sky(true);
            // Far roofs and the zig-zag silhouette of the riverside street.
            ink();
            shape(at(24,357).q(66,304,128,322).q(210,345,249,331)
                .q(320,314,383,364).l(497,377).q(584,350,612,360)
                .q(686,302,755,328).q(830,282,883,298).l(881,580).l(22,577));
            cut();
            for(int i=0;i<42;i++) {
                float x=26+21*i;
                float t=i<15 ? 350+(i%4)*4 : 361-(i%5)*4;
                sliver(x,t,x+17,t-12,3);
            }
            // A narrow banded chimney. The ladder stops below the passing carp.
            c.save();
            c.translate(5,0);
            ink();
            area(160,114,209,112,222,398,142,396);
            slab(152,99,218,114);
            oval(185,99,33,6);
            line(4,146,206,133,378);
            cut();
            sliver(158,109,211,108,5);
            for(int n=0;n<4;n++) {
                int y=142+61*n;
                area(162-4*n,y,206+3*n,y-1,207+3*n,y+24,160-4*n,y+26);
                sliver(167-4*n,y+30,205+3*n,y+29,2);
            }
            ink();
            for(int k=5;k<16;k++) line(2.6f,152-k,135+k*15,163-k,134+k*15);
            line(3,147,204,217,202);
            line(3,141,326,224,324);
            c.restore();
            // Power lines and antennae keep the depth of the low roofline readable.
            mark(3.6f,at(22,262).q(171,348,315,311).q(424,364,536,325));
            mark(3,at(20,274).q(184,363,315,316));
            line(5,312,302,320,387);
            line(4,295,311,333,309);
            line(6,299,305,299,310);
            line(6,329,304,329,309);
            line(6,732,278,736,394);
            line(4,712,292,755,288);
            line(3,722,278,748,276);
            mark(3.4f,at(596,301).q(672,331,733,288).q(822,347,876,259));

            // Shopfront on the left with roof tiles cut out of the dark ink.
            cut();
            shape(at(21,357).l(148,358).l(192,389).l(317,359).l(345,423)
                .l(346,573).l(23,573));
            ink();
            area(16,380,121,368,173,404,14,411);
            slab(23,410,159,571);
            area(137,398,289,355,365,406,361,576,123,576);
            cut();
            line(5,129,405,287,361,326,390);
            line(3,145,409,283,371,317,398);
            line(4,27,405,127,393);
            for(int x=32;x<121;x+=16) sliver(x,379,x+18,399,3);
            line(3.5f,42,458,42,427,83,425,83,458);
            line(3,60,427,60,454);
            line(4,171,462,171,422,226,408,226,437);
            for(int n=0;n<4;n++) sliver(179+10*n,424-2*n,182+10*n,455-3*n,3.2f);
            line(5,25,485,103,455,209,499,303,475);
            ink();
            area(19,514,104,474,228,510,317,488,317,579,19,579);
            cut();
            line(4,25,504,75,484,200,520);
            line(4,25,517,71,500,193,535);
            for(int x=80;x<182;x+=17) sliver(x,482+(x-80)*.32f,x-21,505+(x-80)*.32f,3.4f);
            for(int x=38;x<196;x+=20) sliver(x,535,x,579,3);

            // The right side is built from overlapping roofs at different angles.
            ink();
            area(553,402,685,350,775,368,839,331,889,340,885,580,563,580);
            cut();
            line(6,593,388,695,343,772,373,839,336,879,346);
            line(4,722,414,831,356,878,368);
            for(int i=0;i<6;i++) sliver(761+i*16,412-i*7,776+i*16,431-i*7,3.5f);
            line(3,786,429,786,400,825,391,825,418);
            line(3,805,395,805,424);
            line(5,610,449,799,424,879,452);
            line(3,603,459,799,434,879,463);
            line(3,641,479,796,455,875,486);
            for(int i=0;i<10;i++) sliver(655+i*16,449-i*2,640+i*16,475-i*2,3.4f);
            line(3.5f,737,485,798,477,798,518,737,531,737,485);
            for(int x=749;x<796;x+=13) sliver(x,484,x,524,3);
            line(4.6f,593,549,796,525,881,564);
            line(3,652,557,792,536,860,563);

            // Main bathhouse and its one light. Dark windows elsewhere are left solid.
            ink();
            area(214,446,462,318,681,443,661,450,664,581,248,581,248,451);
            cut();
            mark(8,at(192,442).q(303,404,461,319).q(597,401,706,432));
            ink();
            shape(at(192,450).q(300,412,460,327).q(596,406,708,440)
                .q(661,455,630,449).l(462,363).l(280,452).q(234,464,192,450));
            cut();
            mark(4.8f,at(220,453).q(302,433,461,344).q(594,419,685,445));
            mark(3,at(276,459).q(352,422,461,363).q(552,415,645,456));
            for(int j=0;j<10;j++) {
                int x=278+17*j;
                sliver(x,435-9*j,x-3,448-9*j,3.6f);
                sliver(635-16*j,432-9*j,639-16*j,447-9*j,3.5f);
            }
            line(5,248,461,248,581);
            line(4,267,463,267,577);
            line(4,646,465,646,574);
            line(5,665,453,665,574);
            for(int k=0;k<5;k++) {
                sliver(284,462+21*k,379,460+21*k,3);
                sliver(544,461+21*k,629,460+21*k,3);
            }
            ring(460,457,56,4.8f);
            dot(460,457,45);
            ink();
            line(6,459,411,460,501);
            line(5,412,456,506,456);
            cut();
            for(int x=402;x<522;x+=15) sliver(x,532,x-1,573,3.5f);
            line(4,390,576,390,524,530,524,530,576);
            // A small upright steam sign, hand cut like a bath curtain.
            ink();
            slab(563,440,622,544);
            cut();
            line(3.6f,563,441,620,440,620,544,563,544,563,441);
            mark(4,at(572,502).q(591,522,610,502));
            for(int k=0;k<3;k++) {
                int x=578+k*12;
                mark(3.7f,at(x,495).c(x+8,485,x-8,478,x,469));
            }
            ink();
        }

        void river() {
            sky(false);
            ink();
            // Railing and low lamps on an empty bridge. The flat waterline bisects all three arches.
            line(6,23,290,799,290);
            line(3,25,298,792,298);
            for(int x=27;x<792;x+=18) {
                line(3.8f,x,289,x,310);
            }
            for(int k=0;k<4;k++) {
                int x=25+248*k;
                slab(x-7,278,x+7,310);
                slab(x-10,274,x+10,281);
                if(k==0||k==3) continue;
                line(5,x,276,x,255);
                area(x-6,255,x-8,242,x+8,242,x+6,255);
                area(x-11,241,x,232,x+11,241);
                cut();
                sliver(x,244,x,254,6);
                ink();
            }
            slab(24,307,801,577);
            cut();
            line(4,24,317,803,318);
            line(2.4f,24,324,800,325);
            for(int k=0;k<3;k++) {
                int x=149+248*k;
                cut();
                dot(x,445,105);
                arc(x,445,115,115,182,176,4.4f);
                arc(x,445,111,111,188,60,2);
                arc(x,445,111,111,285,70,2);
                for(int a=0; a<=180; a+=12) {
                    c.save();
                    c.rotate(-a,x,445);
                    sliver(x+104,445,x+118,445,3);
                    c.restore();
                }
                // Individual keystones and chiseled masonry.
                line(3,x-11,330,x-7,346,x+7,346,x+11,330);
                for(int j=0; j<5;j++) {
                    int t=331+j*14;
                    float dx=65+j*11;
                    sliver(x+dx,t,x+116,t+1,3.4f);
                    sliver(x-115,t,x-dx,t-1,3.4f);
                }
                ink();
                line(4.4f,x-107,444,x-47,444);
                line(3.5f,x+14,445,x+106,445);
                sliver(x-88,456,x+34,454,4);
                sliver(x+50,464,x+98,464,5);
                sliver(x-109,480,x-51,482,4.5f);
                sliver(x-84,491,x-30,489,3.4f);
                sliver(x+36,502,x+89,501,5);
                sliver(x-31,527,x+45,525,3);
                sliver(x-60,537,x+19,537,3);
                cut();
                sliver(x-83,548,x-5,548,4.3f);
                sliver(x+12,553,x+91,551,4);
                arc(x,445,117,116,40,51,3.7f);
                arc(x,445,115,114,104,24,3);
            }

            for (int k=0;k<4;k++) {
                int x=25+248*k;
                ink();
                slab(x-12,331,x+12,445);
                slab(x-19,418,x+19,448);
                slab(x-23,435,x+22,449);
                cut();
                sliver(x-12,358,x-11,421,3);
                sliver(x+10,352,x+12,415,3);
                line(3,x-17,419,x+17,419);
                line(4,x-18,435,x+18,435);
                sliver(x-8,342,x+7,342,3);
                sliver(x-16,446,x+16,445,3);
                sliver(x-39,458,x+39,456,6);
                sliver(x-30,478,x+17,479,4);
                sliver(x+11,495,x+56,493,6);
                sliver(x-56,518,x-9,517,5.4f);
                sliver(x-28,538,x+32,537,3.8f);
                sliver(x-48,560,x+65,562,5);
            }
            ink();
            shape(at(765,520).q(795,493,779,449).q(844,426,878,400)
                .l(878,578).l(750,578));
            cut();
            for(int y=449;y<575;y+=12) sliver(765+(y%19),y,872-(y%31),y-1,4.5f);
            ink();
            // The willow grows out of the right bank, beyond the last pier.
            shape(at(846,443).q(872,359,851,260).c(839,161,824,102,740,64)
                .q(788,66,826,112).q(864,165,879,230).l(879,429));
            mark(7,at(873,239).q(859,125,812,78).q(777,42,732,53));
            mark(5,at(867,186).q(859,104,838,75));
            mark(5,at(856,219).q(810,123,781,186));
            mark(4,at(859,207).q(830,163,827,113));
            mark(7,at(875,173).q(838,71,783,76));
            cut();
            mark(3.5f,at(864,396).q(876,277,846,193));
            mark(3.3f,at(856,265).q(850,214,841,206));
            ink();
            willow(817,104,237,10,7);
            willow(829,133,322,9,9);
            willow(796,169,352,12,10);
            willow(786,184,453,11,14);
            willow(814,170,466,11,15);
            willow(844,208,449,14,13);
            willow(865,195,389,8,11);
            willow(865,148,261,10,8);
            willow(842,78,139,8,4);
            cut();
            sliver(781,461,836,461,4);
            sliver(810,470,866,469,4);
            ink();
        }

        void willow(float x,float y,float bottom,float drift,int leaves) {
            float span=bottom-y;
            mark(3.1f,at(x,y).c(x-drift*2,y+span*.4f,x+drift*.3f,bottom-span*.3f,x-drift,bottom));
            for(int j=1;j<=leaves;j++) {
                float t=j/(leaves+1f), a=1-t;
                float wx=x-drift*(6*t*a*a-.9f*t*t*a+t*t*t);
                float wy=y+span*(1.2f*t*a*a+2.1f*t*t*a+t*t*t);
                float side=(j%2==0 ? 1:-1) * (10+(j*5)%9);
                float length=22+(j*7)%11;
                shape(at(wx,wy-3).q(wx+side,wy+8,wx+side*.84f,wy+length)
                    .q(wx+side*.68f,wy+18,wx,wy-3));
            }
        }

        void carp() {
            c.save();
            c.scale(.95f,1,450,0);
            ink();
            // A broad, scalloped fan. The cut rays turn with the separate lobes.
            shape(at(324,169).c(248,175,219,65,94,40)
                .q(111,64,92,82).q(107,100,87,116).q(102,133,94,146)
                .q(125,160,144,195).q(128,215,102,224).q(115,244,93,262)
                .q(106,279,81,297).q(97,319,67,355)
                .c(201,343,242,241,320,233).q(370,200,324,169));
            cut();
            shape(at(106,53).c(173,78,198,140,267,173)
                .c(206,154,157,85,106,53));
            mark(5,at(110,83).q(145,91,199,150).q(229,177,285,188));
            shape(at(103,113).q(137,120,191,161).q(223,183,270,193)
                .c(194,186,158,138,103,113));
            mark(4.5f,at(108,142).q(155,155,175,176).q(217,199,255,200));
            mark(4.8f,at(147,199).q(196,205,229,204));
            shape(at(113,228).q(172,218,266,212).q(158,231,113,228));
            shape(at(102,261).q(162,230,287,217).q(208,222,188,230)
                .q(180,241,102,261));
            mark(5.2f,at(100,295).q(147,278,186,251).q(227,229,277,224));
            shape(at(83,343).c(144,320,173,273,240,242)
                .c(167,285,158,321,83,343));
            sliver(104,323,172,280,4);
            sliver(137,267,191,242,4);
            sliver(119,108,172,147,3);
            sliver(141,145,182,166,3);
            sliver(213,207,304,206,4);
            ink();

            // Dorsal, pelvic and anal fins are below the carved scales.
            shape(at(340,163).q(377,98,312,65).q(339,53,371,67)
                .q(387,48,408,58).q(439,39,467,49).q(495,31,509,43)
                .q(520,65,566,85).l(425,128));
            shape(at(338,241).q(349,285,291,306).q(332,322,369,303)
                .q(401,313,428,271));
            shape(at(504,277).q(506,311,449,329).q(470,339,490,335)
                .q(543,343,579,281));
            cut();
            for(int i=0;i<6;i++) {
                int x=341+28*i;
                int y=69-i*4;
                shape(at(x,y).q(x+43,y+18,x+44,130-i*8).q(x+29,y+18,x,y));
            }
            mark(4.5f,at(319,305).q(361,293,374,260));
            mark(4,at(355,301).q(380,284,386,266));
            sliver(342,303,371,282,4);
            mark(4.3f,at(477,329).q(524,316,531,281));
            mark(4,at(514,327).q(543,311,551,285));
            ink();

            Curve body=at(251,185).c(332,173,357,126,433,103)
                .c(536,66,631,67,697,112).q(724,128,740,155)
                .q(755,148,757,158).q(758,164,744,174)
                .q(753,182,744,191).q(717,243,646,270)
                .c(564,305,468,308,378,261).q(305,223,251,231)
                .q(227,212,251,185);
            shape(body);
            cut();
            mark(5,at(340,151).q(434,86,559,81));
            shape(at(370,135).q(507,52,649,106).q(525,68,370,135));
            shape(at(354,248).q(512,328,633,266).q(507,342,354,248));
            mark(4.8f,at(347,252).q(386,271,421,281));
            mark(4.7f,at(500,297).q(538,301,579,293));
            // Staggered crescents tighten towards the tail, leaving the head clear.
            c.save();
            c.clipPath(at(267,191).q(370,152,421,127).q(524,89,603,102)
                .q(557,182,612,265).q(490,305,366,246).l(269,219).p);
            for(int i=0; i<9; i++) {
                float x=581-i*38;
                float y=178+2*i;
                float s=1-i*.055f;
                for (int j=-3;j<=3;j++) {
                    c.save();
                    c.translate(x,y+(j+(i%2)*.5f)*36*s);
                    c.scale(s,s);
                    mark(4.6f,at(13,-19).c(-17,-15,-17,12,13,18));
                    if((i+j)%3==0) sliver(-1,2,10,10,4.1f);
                    if((i+2*j)%4==0) dot(5,-2,2.4f);
                    c.restore();
                }
            }
            c.restore();
            // Near pectoral fin overlays the scales.
            Curve fin=at(555,197).q(489,193,424,267).q(446,268,459,263)
                .q(475,278,490,264).q(527,272,555,218).q(561,207,555,197);
            mark(10,fin);
            ink();
            shape(fin);
            cut();
            sliver(445,260,519,216,5);
            shape(at(467,265).q(493,237,544,211).q(508,240,467,265));
            mark(3.3f,at(501,257).q(521,243,536,226));

            // Gill, cheek, bright eye, pursed mouth and exactly three bubbles.
            shape(at(625,105).c(558,183,607,247,650,251)
                .c(581,253,553,160,625,105));
            mark(4.4f,at(596,153).q(583,212,626,233));
            for(int i=0; i<3; i++) sliver(632+13*i,198,623+12*i,214,4.2f);
            dot(657,147,26);
            ink();
            dot(658,147,19.5f);
            cut();
            dot(664,141,6.5f);
            arc(655,146,14,14,98,63,3.6f);
            dot(714,149,3.5f);
            mark(6.5f,at(758,168).q(728,185,696,183));
            mark(4.8f,at(699,177).q(692,183,695,190));
            shape(at(677,233).q(702,213,731,197).q(716,218,677,233));
            ink();
            ring(780,155,10,5);
            ring(795,117,15,6);
            ring(760,86,7,4.5f);
            dot(790,112,3.7f);
            c.restore();
        }

        void crescent() {
            ink();
            // A thin waxing moon. Its upper horn tows the letter on a single looped thread.
            shape(at(510,43).c(636,3,775,81,751,211)
                .c(728,344,580,394,473,284)
                .c(573,338,685,273,687,180)
                .c(689,99,610,40,510,43));
            cut();
            shape(at(587,39).c(689,39,775,143,719,250)
                .c(759,149,681,56,587,39));
            mark(4.7f,at(515,309).c(584,349,674,312,703,245));
            shape(at(614,336).c(686,312,715,263,734,213)
                .q(719,307,614,336));
            shape(at(651,78).q(716,111,697,213).q(704,117,651,78));
            star(716,172,14);
            star(664,285,9);
            dot(709,198,3.4f);
            dot(676,84,3.5f);
            dot(677,269,3);
            sliver(676,109,689,130,4);
            ink();
            mark(5.5f,at(513,43).c(470,61,487,154,422,170)
                .c(350,187,341,108,381,97)
                .c(417,87,419,148,375,138)
                .q(339,127,318,140));
            mark(3.8f,at(520,42).q(487,36,496,61).q(516,57,520,42));

            // The envelope hangs from its upper corner with the flap facing out.
            c.save();
            c.translate(314,139);
            c.scale(.90f,.90f);
            c.translate(-222,-208);
            c.save();
            c.translate(222,208);
            c.rotate(-17);
            area(-145,-3,7,-3,8,89,-144,91);
            cut();
            line(6,-139,5,-70,54,1,4);
            line(5.2f,-136,84,-87,43);
            line(5.2f,-1,83,-53,43);
            sliver(-135,82,-131,24,3.3f);
            ink();
            dot(-70,51,12);
            cut();
            ring(-70,51,10,3);
            ink();
            c.restore();
            mark(4.2f,at(227,209).q(188,157,187,184).q(188,201,227,209)
                .q(212,164,227,166).q(242,168,227,209));
            c.restore();
            sliver(150,211,183,200,5.3f);
            sliver(163,230,198,218,4.4f);
            star(346,240,17);
            star(372,246,6.7f);
            star(533,227,12);
            star(586,143,23);
            dot(608,163,3.4f);
            dot(412,74,3.8f);
            star(791,156,12);
        }
    }
}
