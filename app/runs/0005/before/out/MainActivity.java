package studio.app;

import android.app.Activity;
import android.graphics.*;
import android.graphics.drawable.GradientDrawable;
import android.graphics.drawable.StateListDrawable;
import android.os.Bundle;
import android.text.*;
import android.util.TypedValue;
import android.view.*;
import android.view.inputmethod.BaseInputConnection;
import android.view.inputmethod.EditorInfo;
import android.view.inputmethod.InputConnection;
import android.view.inputmethod.InputMethodManager;
import android.widget.*;

import java.util.Random;

public class MainActivity extends Activity {
    private static final String[] NAMES = {"토끼", "부엉이", "고슴도치", "줄무늬 베개", "찻잔", "꽃 한 송이"};
    private static final int SKY = 0xff191e4b, PAPER = 0xfffff6e4, INK = 0xff302846,
            BERRY = 0xff504386, MELON = 0xffdd7035, BUTTER = 0xffffd97a;
    private static final int FULL = ViewGroup.LayoutParams.MATCH_PARENT, AUTO = ViewGroup.LayoutParams.WRAP_CONTENT;
    private static final int BOOK = 0, PENCIL = 1, REWIND = 2, QUOTE = 3;

    // A page changes only when the group opens it. The working selections are independent.
    private record Page(int friend, int gift, String words) {}
    private Page last = new Page(0, 0, "내 꿈을 반 나눠 줄게.");
    private int friend, gift;
    private boolean reading, wide;
    private float density;
    private FrameLayout frame;
    private Story story;
    private Words words;
    private final View[] choices = new View[6];
    private final Art art = new Art();

    private int dp(float n) { return Math.round(n * density); }
    private static LinearLayout.LayoutParams size(int w, int h) { return new LinearLayout.LayoutParams(w,h); }
    private static LinearLayout.LayoutParams flex(int w, int h, float weight) {
        return new LinearLayout.LayoutParams(w,h,weight);
    }
    private LinearLayout stack(int orientation) {
        LinearLayout box = new LinearLayout(this);
        box.setOrientation(orientation);
        box.setGravity(Gravity.CENTER);
        return box;
    }
    private ScrollView scroll(View body) {
        ScrollView scroll = new ScrollView(this);
        scroll.setFillViewport(true);
        scroll.setVerticalScrollBarEnabled(false);
        scroll.addView(body, FULL, AUTO);
        return scroll;
    }
    private TextView text(String value, int sp, int color, boolean strong) {
        TextView v = new TextView(this);
        v.setText(value);
        v.setTextSize(TypedValue.COMPLEX_UNIT_SP, sp);
        v.setTextColor(color);
        v.setTypeface(Typeface.create("sans-serif", strong ? Typeface.BOLD : Typeface.NORMAL));
        v.setGravity(Gravity.CENTER);
        return v;
    }
    private GradientDrawable paper(int bg, int border, int r, float width) {
        GradientDrawable d = new GradientDrawable();
        d.setColor(bg);
        d.setCornerRadius(dp(r));
        if (width>0) d.setStroke(Math.max(1,dp(width)),border);
        return d;
    }
    private StateListDrawable tactile(int color, int edge, int pressed, int radius, float stroke) {
        StateListDrawable d = new StateListDrawable();
        d.addState(new int[]{android.R.attr.state_pressed}, paper(pressed,edge,radius,2));
        d.addState(new int[]{android.R.attr.state_focused}, paper(color,MELON,radius,3));
        d.addState(new int[]{},paper(color,edge,radius,stroke));
        return d;
    }

    @Override public void onCreate(Bundle saved) {
        super.onCreate(saved);
        density = getResources().getDisplayMetrics().density;
        wide = getResources().getConfiguration().screenWidthDp >= 680;
        frame = new FrameLayout(this) {
            @Override protected void onDraw(Canvas canvas) {
                super.onDraw(canvas);
                art.canopy(canvas,getWidth(),getPaddingTop());
            }
        };
        frame.setWillNotDraw(false);
        frame.setFocusableInTouchMode(true);
        frame.setOnApplyWindowInsetsListener((v,i) -> {
            Insets bars = i.getInsets(WindowInsets.Type.systemBars() | WindowInsets.Type.displayCutout() | WindowInsets.Type.ime());
            v.setPadding(bars.left,bars.top,bars.right,bars.bottom);
            if (words!=null && words.hasFocus()) words.post(words::bringPointIntoViewIfNeeded);
            return i;
        });
        setContentView(frame);
        if (saved!=null) {
            last = new Page(saved.getInt("seenFriend"), saved.getInt("seenGift"), saved.getString("seenWords",""));
            reading = saved.getBoolean("reading");
        }
        if (reading) show(false); else edit(saved);
    }
    @Override protected void onSaveInstanceState(Bundle out) {
        out.putBoolean("reading",reading);
        out.putInt("seenFriend",last.friend());
        out.putInt("seenGift",last.gift());
        out.putString("seenWords",last.words());
        if (!reading) {
            out.putInt("friend",friend);
            out.putInt("gift",gift);
            out.putString("words",words.getText().toString());
            out.putBoolean("focus",words.hasFocus());
            out.putInt("cursor",words.getSelectionStart());
            out.putInt("end",words.getSelectionEnd());
            out.putInt("compose",words.compositionStart());
            out.putInt("until",words.compositionEnd());
        }
        super.onSaveInstanceState(out);
    }

    private void mount(View tree) {
        frame.removeAllViews();
        frame.setBackgroundColor(reading || wide ? SKY : PAPER);
        frame.addView(tree,FULL,FULL);
        frame.requestFocus();
        WindowInsetsController bars = getWindow().getInsetsController();
        if (bars!=null) {
            int light = WindowInsetsController.APPEARANCE_LIGHT_NAVIGATION_BARS;
            bars.setSystemBarsAppearance(reading || wide ? 0 : light, light|WindowInsetsController.APPEARANCE_LIGHT_STATUS_BARS);
        }
    }
    private void edit(Bundle restore) {
        reading = false;
        friend = restore==null ? last.friend() : restore.getInt("friend");
        gift = restore==null ? last.gift() : restore.getInt("gift");
        words = new Words();
        words.setText(restore==null ? last.words() : restore.getString("words",""));
        story = new Story();
        LinearLayout tools = controls();
        if (wide) {
            LinearLayout panes = stack(LinearLayout.HORIZONTAL);
            panes.setBackgroundColor(PAPER);
            panes.addView(scroll(story),flex(0,FULL,54));
            panes.addView(scroll(tools),flex(0,FULL,46));
            mount(panes);
        } else {
            LinearLayout sheet = stack(LinearLayout.VERTICAL);
            sheet.setBackgroundColor(PAPER);
            sheet.addView(story,flex(FULL,AUTO,1));
            sheet.addView(tools,FULL,AUTO);
            mount(scroll(sheet));
        }
        updatePicture();
        if (restore!=null) {
            int left = restore.getInt("cursor"), right = restore.getInt("end");
            if (left>=0 && right>=0 && Math.max(left,right)<=words.length()) words.setSelection(left,right);
            if (restore.getBoolean("focus")) {
                words.start = restore.getInt("compose",-1);
                words.end = restore.getInt("until",-1);
                words.requestFocus();
                words.post(words::bringPointIntoViewIfNeeded);
            }
        }
    }
    private void show(boolean finishPage) {
        if (words!=null) {
            if (finishPage) {
                last = new Page(friend,gift,words.getText().toString());
            }
            getSystemService(InputMethodManager.class).hideSoftInputFromWindow(words.getWindowToken(),0);
            words.clearFocus();
            words = null;
        }
        reading = true;
        friend = last.friend();
        gift = last.gift();
        story = new Story();
        mount(scroll(story));
        updatePicture();
    }
    private void updatePicture() {
        String animal = NAMES[friend] + "가";
        story.picture.setContentDescription(animal+" 달에게 "+NAMES[gift+3]+(gift==1 ? "을" : "를")+" 건네요.");
        story.invalidate();
        if (reading) return;
        for (int i=0;i<choices.length;i++) {
            View tile = choices[i];
            boolean picked = (i<3 ? friend : gift+3)==i;
            tile.setSelected(picked);
            tile.setBackground(picked
                    ? tactile(0xffffeab5,0xffe98d3b,0xffffd68a,17,2)
                    : tactile(0xfffffcf4,0xffeadcca,0xfff8e6cd,17,1));
            tile.invalidate();
        }
    }
    private LinearLayout controls() {
        LinearLayout box = stack(LinearLayout.VERTICAL);
        box.setBackgroundColor(PAPER);
        box.setPadding(dp(16),dp(wide?18:9),dp(16),dp(wide?24:13));
        for (int category=0;category<2;category++) {
            TextView heading = text(category==0?"누가 갈까?":"무슨 선물을 줄까?",wide?19:17,INK,true);
            heading.setGravity(Gravity.START|Gravity.CENTER_VERTICAL);
            heading.setPadding(dp(2),dp(category==0?0:wide?22:9),0,dp(wide?12:5));
            box.addView(heading,FULL,AUTO);
            LinearLayout row = stack(LinearLayout.HORIZONTAL);
            row.setBaselineAligned(false);
            for (int i=0;i<3;i++) {
                int n = category*3+i;
                LinearLayout.LayoutParams lp = flex(0,FULL,1);
                if (i!=0) lp.leftMargin=dp(8);
                choices[n] = new Tile(n);
                row.addView(choices[n],lp);
            }
            box.addView(row,flex(FULL,AUTO,wide?.45f:0f));
        }
        LinearLayout actions = stack(LinearLayout.HORIZONTAL);
        actions.setBaselineAligned(false);
        actions.setPadding(0,dp(wide?26:13),0,0);
        actions.addView(button("이전 장면",REWIND,v->show(false)),flex(0,FULL,43));
        LinearLayout.LayoutParams lp = flex(0,FULL,57);
        lp.leftMargin = dp(10);
        actions.addView(button("함께 보기",BOOK,v->{
            if (words.getText().toString().isBlank()) {focusWords(); return;}
            show(true);
        }),lp);
        box.addView(actions,FULL,AUTO);
        return box;
    }
    private void focusWords() {
        words.requestFocus();
        words.setSelection(words.length());
        words.bringPointIntoViewIfNeeded();
        getSystemService(InputMethodManager.class).showSoftInput(words,InputMethodManager.SHOW_IMPLICIT);
    }
    private LinearLayout button(String label,int icon,View.OnClickListener action) {
        boolean dark = icon==BOOK, sheet = icon==PENCIL;
        LinearLayout b = stack(LinearLayout.HORIZONTAL);
        b.setMinimumHeight(dp(sheet?50:wide?55:52));
        b.setPadding(dp(9),dp(10),dp(9),dp(10));
        int color = dark || sheet ? PAPER : BERRY;
        b.setBackground(dark ? tactile(BERRY,INK,0xff382e6c,19,0)
            : sheet ? tactile(0xff302f63,0xff847fa1,BERRY,25,1)
            : tactile(0xfff8efde,0xffe0cfb5,0xffeddaba,19,1));
        b.addView(new Mark(icon,dark||sheet?BUTTER:color),dp(dark?25:21),dp(24));
        TextView title = text(label,dark?18:15,color,true);
        title.setPadding(dp(7),0,0,0);
        title.setImportantForAccessibility(View.IMPORTANT_FOR_ACCESSIBILITY_NO);
        b.addView(title,AUTO,AUTO);
        b.setContentDescription(label);
        b.setOnClickListener(action);
        b.setFocusable(true);
        return b;
    }

    private class Tile extends LinearLayout {
        Tile(int number) {
            super(MainActivity.this);
            setOrientation(VERTICAL);
            setGravity(Gravity.CENTER);
            setPadding(dp(3),dp(4),dp(3),dp(6));
            setContentDescription(NAMES[number]);
            setFocusable(true);
            setOnClickListener(v->{
                if (number<3) friend=number; else gift=number-3;
                updatePicture();
            });
            View icon = new View(MainActivity.this) {
                @Override public void onDraw(Canvas canvas) {
                    art.icon(canvas,getWidth(),getHeight(),number);
                }
            };
            addView(icon,flex(FULL,dp(wide?93:58),1));
            TextView label = text(NAMES[number],14,INK,true);
            label.setImportantForAccessibility(IMPORTANT_FOR_ACCESSIBILITY_NO);
            addView(label,FULL,AUTO);
        }
        @Override protected void dispatchDraw(Canvas c) {
            super.dispatchDraw(c);
            if (isSelected()) art.check(c,getWidth()-dp(14),dp(14),density);
        }
    }

    // Keep text, caret and any unfinished Korean syllable through a new input connection.
    private class Words extends EditText {
        int start=-1,end=-1;
        Words() {
            super(MainActivity.this);
            setSaveEnabled(false);
            setTextSize(TypedValue.COMPLEX_UNIT_SP,wide?20:18);
            setTypeface(Typeface.create("sans-serif-medium",Typeface.NORMAL));
            setInputType(InputType.TYPE_CLASS_TEXT|InputType.TYPE_TEXT_FLAG_MULTI_LINE);
            setImeOptions(EditorInfo.IME_FLAG_NO_EXTRACT_UI|EditorInfo.IME_FLAG_NO_FULLSCREEN);
            setMinHeight(dp(wide?82:64));
            setMaxLines(wide?7:4);
            setGravity(Gravity.CENTER);
            setLineSpacing(dp(2),1f);
            setBackground(null);
            setHint("친구의 말을 적어 주세요");
            setContentDescription("친구가 달에게 하는 말");
            setHintTextColor(0xff766684);
            setTextColor(INK);
            setHighlightColor(0xffded3ff);
            setPadding(0,dp(5),0,dp(5));
            setVerticalScrollBarEnabled(true);
        }
        void bringPointIntoViewIfNeeded() {
            if (isAttachedToWindow() && hasFocus() && getSelectionEnd()>=0) bringPointIntoView(getSelectionEnd());
        }
        int compositionStart() {
            return start>=0 ? start : BaseInputConnection.getComposingSpanStart(getText());
        }
        int compositionEnd() {
            return end>=0 ? end : BaseInputConnection.getComposingSpanEnd(getText());
        }
        @Override public InputConnection onCreateInputConnection(EditorInfo info) {
            InputConnection connection = super.onCreateInputConnection(info);
            if (connection!=null && start>=0 && end>start && end<=length()) {
                connection.setComposingRegion(start,end);
                start=end=-1;
            }
            return connection;
        }
    }
    private View speech() {
        LinearLayout slip = stack(LinearLayout.HORIZONTAL);
        slip.setBackground(paper(0xfffffcf0,0xffd9c8a7,21,1));
        Mark opening = new Mark(QUOTE,0xffc58444);
        opening.setOnClickListener(v->focusWords());
        opening.setImportantForAccessibility(View.IMPORTANT_FOR_ACCESSIBILITY_NO);
        slip.addView(opening,dp(42),FULL);
        slip.addView(words,flex(0,AUTO,1));
        Mark pencil = new Mark(PENCIL,BERRY);
        pencil.setContentDescription("말 고치기");
        pencil.setFocusable(true);
        pencil.setOnClickListener(v->focusWords());
        slip.addView(pencil,dp(48),FULL);
        words.setOnFocusChangeListener((v,focused)->slip.setBackground(
                paper(0xfffffcf2,focused?0xffefa44f:0xffd9c8a7,21,focused?3:1)));
        return slip;
    }
    private class Story extends LinearLayout {
        final View picture;
        Story() {
            super(MainActivity.this);
            setOrientation(VERTICAL);
            setGravity(Gravity.CENTER_HORIZONTAL);
            setWillNotDraw(false);
            TextView title = text("달아, 아직 안 자?",reading?24:wide?25:22,PAPER,true);
            title.setLetterSpacing(.02f);
            title.setPadding(dp(8),dp(wide||reading?21:11),dp(8),dp(4));
            addView(title,FULL,AUTO);
            picture = new View(MainActivity.this);
            addView(picture,flex(FULL,dp(reading?(wide?255:224):(wide?230:154)),1));
            if (reading) {
                TextView line = text(last.words(),wide?28:24,0xffffebbb,true);
                line.setLineSpacing(dp(6),1f);
                line.setPadding(dp(wide?52:22),dp(10),dp(wide?52:22),dp(25));
                addView(line,FULL,AUTO);
                LinearLayout.LayoutParams lp = size(AUTO,AUTO);
                lp.bottomMargin = dp(22);
                View again=button("다른 장면 만들기",PENCIL,v->edit(null));
                again.setPadding(dp(20),dp(10),dp(20),dp(10));
                addView(again,lp);
            } else {
                LinearLayout.LayoutParams lp = size(FULL,AUTO);
                lp.leftMargin=lp.rightMargin=dp(wide?22:16);
                lp.topMargin=dp(4);
                lp.bottomMargin=dp(wide?32:9);
                addView(speech(),lp);
            }
        }
        @Override protected void onDraw(Canvas canvas) {
            art.scene(canvas,getWidth(),getHeight(),picture.getTop(),picture.getHeight(),friend,gift,reading);
        }
    }
    private class Mark extends View {
        final int icon,color;
        Mark(int i,int ink) { super(MainActivity.this);icon=i;color=ink; }
        @Override protected void onDraw(Canvas c) {
            art.mark(c,getWidth()*.5f,getHeight()*.5f,density,icon,color);
        }
    }

    private static final class Curve extends Path {
        Curve(float x,float y) {moveTo(x,y);}
        Curve l(float x,float y) {lineTo(x,y);return this;}
        Curve q(float ax,float ay,float x,float y) {quadTo(ax,ay,x,y);return this;}
        Curve b(float ax,float ay,float bx,float by,float x,float y) {
            cubicTo(ax,ay,bx,by,x,y);return this;
        }
        Curve closeShape() {close();return this;}
    }

    /** All the pictures, including the six small portraits, share this drawing vocabulary. */
    private static final class Art {
        static final int COCOA=0xff502e35, CREAM=0xfffff0ce, ROSE=0xffe75c53,
                MILK=0xfffff7df, PEACH=0xffffad91, OCHRE=0xffefad50, HONEY=0xffffd167,
                TEAL=0xff409693, HAZEL=0xffac5733, UMBER=0xff81422e;
        final Paint p = new Paint(Paint.ANTI_ALIAS_FLAG);
        final Paint grain = new Paint();
        Canvas c;
        Art() {
            p.setStrokeCap(Paint.Cap.ROUND);
            p.setStrokeJoin(Paint.Join.ROUND);
            Random r = new Random(39);
            int[] speckles = new int[128*128];
            for (int n=0;n<speckles.length;n++)
                speckles[n]=(r.nextInt(18)<<24)|(r.nextBoolean()?0x00fff5c3:0x00240928);
            Bitmap b = Bitmap.createBitmap(speckles,128,128,Bitmap.Config.ARGB_8888);
            grain.setShader(new BitmapShader(b,Shader.TileMode.REPEAT,Shader.TileMode.REPEAT));
        }
        void at(float x,float y,float zoom,float tilt) {
            c.save(); c.translate(x,y); c.scale(zoom,zoom); c.rotate(tilt);
        }
        void back(){c.restore();}
        void pen(int color) {
            p.setColor(color);
            p.setStyle(Paint.Style.FILL);
            p.setShader(null);
        }
        void tint(int a,int b,float y1,float y2) {
            pen(0xffffffff);
            p.setShader(new LinearGradient(0,y1,0,y2,a,b,Shader.TileMode.CLAMP));
        }
        void oval(float x,float y,float rx,float ry,int color) {
            pen(color); c.drawOval(x-rx,y-ry,x+rx,y+ry,p);
        }
        void dot(float x,float y,float radius,int color) {oval(x,y,radius,radius,color);}
        void fill(Path shape,int color){pen(color);c.drawPath(shape,p);}
        void stroke(Path shape,float width,int color) {
            pen(color);p.setStyle(Paint.Style.STROKE);p.setStrokeWidth(width);c.drawPath(shape,p);
        }
        void moonStar(float x,float y,float r,int color) {
            at(x,y,r,9);
            fill(new Curve(0,-1).q(.1f,-.1f,.76f,0).q(.1f,.08f,0,1)
                    .q(-.1f,.1f,-.76f,0).q(-.1f,-.1f,0,-1),color);
            back();
        }
        void check(Canvas canvas,float x,float y,float s) {
            c=canvas;at(x,y,s,0);
            dot(0,0,10,0xffcf5b2a);
            stroke(new Curve(-4,0).l(-1,3).l(4.5f,-3),2.3f,0xfffffcf1);
            back();
        }
        void mark(Canvas canvas,float x,float y,float scale,int i,int color) {
            c=canvas;at(x,y,scale,0);
            switch(i) {
                case REWIND -> {
                    stroke(new Curve(-3,-9).l(-9,-3).l(-3,3),2,color);
                    stroke(new Curve(-8,-3).l(3,-3).b(11,-3,11,8,4,8).l(-1,8),2,color);
                }
                case BOOK -> {
                    stroke(new Curve(-11,-7).q(-5,-9,0,-5).q(6,-9,11,-7).l(11,7).q(6,5,0,9)
                            .q(-5,5,-11,7).closeShape(),1.8f,color);
                    stroke(new Curve(0,-5).l(0,9),1.7f,color);
                    moonStar(0,-9,3,0xfffff3d4);
                }
                case PENCIL -> {
                    if (color==BERRY) dot(0,0,16,0xffede7fc);
                    c.rotate(42);
                    fill(new Curve(-3,-8).q(0,-11,3,-8).l(3,5).l(0,10).l(-3,5).closeShape(),color);
                    stroke(new Curve(-3,-5).l(3,-5),1.4f,color==BERRY?PAPER:BERRY);
                    stroke(new Curve(-2,5).l(2,5),1.4f,color==BERRY?PAPER:BERRY);
                }
                case QUOTE -> {
                    for (int j : new int[]{-5,4}) {
                        dot(j,2,3.3f,color);
                        stroke(new Curve(j-2,2).q(j-3,-4,j+2,-7),2.4f,color);
                    }
                }
            }
            back();
        }

        // Continue the paper grain behind the status area without putting controls in it.
        void canopy(Canvas canvas,int w,int h) {
            if (h<=0 || w<=0) return;
            c=canvas;
            pen(SKY);c.drawRect(0,0,w,h,p);
            Random r = new Random(701);
            for(int i=0;i<18;i++) {
                dot(r.nextFloat()*w,r.nextFloat()*h,(.2f+r.nextFloat())*w/460f,0x80fce4c8);
            }
            c.drawRect(0,0,w,h,grain);
        }
        void scene(Canvas canvas,int width,int height,int top,int available,int friend,int present,boolean reading) {
            c=canvas;
            float s=Math.min(width/(reading?340f:360f),available/204f);
            float y0=top+(available-204*s)*.58f;
            float yGround=y0+174*s;
            pen(0xffffffff);
            p.setShader(new LinearGradient(0,0,0,Math.max(1,yGround),
                new int[]{SKY,0xff30346d,0xff695b9d,0xffce859c},
                new float[]{0,.43f,.76f,1},Shader.TileMode.CLAMP));
            c.drawRect(0,0,width,height,p);
            Random rand = new Random(130);
            for(int k=0;k<155;k++) {
                float x=rand.nextFloat()*width,y=rand.nextFloat()*yGround;
                if (y<top && Math.abs(x-width*.5f)<110*s) continue;
                if(k%12==0) moonStar(x,y,(3+rand.nextFloat()*3)*s,0xaaffdf92);
                else dot(x,y,s*(.3f+rand.nextFloat()*.82f),k%4==0?0xeaffd991:0x91e9e7f9);
            }
            at(width*.5f,y0,s,0);
            float edge=width/(2*s), floor=(height-y0)/s;
            stroke(new Curve(-177,30).q(-136,10,-112,13),1,0x75989bda);
            moonStar(-113,13,5,0xfffadd88);
            moonStar(-147,50,6,0xffffd89a);
            moonStar(-16,22,7,0xffffd879);
            moonStar(-47,59,3.8f,0xffffeda9);
            moonStar(152,114,6.5f,0xffffe682);
            cloud(-edge+2,109,1.3f,0x6daca1d1);
            cloud(edge+11,144,1.8f,0x89b9aadb);
            cloud(-5,117,.85f,0x5cbbb1da);
            for (int j=0;j<10;j++) {
                float x=-edge+2*edge*j/9f;
                float y=149+rand.nextFloat()*13;
                oval(x,y+23,60,35,0xff70629e);
                if(j%2==0) sprig(x,y+11,34,.75f,0xff565b96);
            }
            fill(new Curve(-edge,128).q(-100,173,-37,162).q(88,149,edge,139)
                    .l(edge,floor).l(-edge,floor).closeShape(),0xff514878);
            Curve ground = new Curve(-edge,168).b(-117,142,-79,183,4,174).q(97,153,edge,172)
                    .l(edge,floor+2).l(-edge,floor+2).closeShape();
            tint(0xff344679,0xff1c224c,153,Math.min(floor,275));
            c.drawPath(ground,p);
            for(int j=0;j<26;j++) {
                float x=-edge+rand.nextFloat()*edge*2;
                float y=180+rand.nextFloat()*32;
                stroke(new Curve(x,y).l(x-2,y-5),1.5f,0x91627ca4);
                stroke(new Curve(x,y).l(x+2,y-3),1.3f,0x91627ca4);
            }
            moon();
            visitor(friend,present);
            for(int side:new int[]{-1,1}) {
                at(side*(edge-4),197,1,0);
                if(side>0)c.scale(-1,1);
                sprig(8,8,20,1.06f,0xff32727e);
                sprig(24,4,-18,.82f,0xff478f98);
                sprig(38,6,29,.60f,0xff256485);
                bloom(26,-19,4);
                bloom(8,-35,3);
                bloom(51,-3,2.7f);
                back();
            }
            for (int n=0;n<8;n++) {
                float x=rand.nextFloat()*110+9, y=171+rand.nextFloat()*22;
                bloom(x,y,1.2f+(n%3)*.6f);
            }
            for (int i=0;i<5;i++) {
                float x=54+17*i, y=139+i%3*6;
                dot(x,y,3.6f,0x26ffeb84);dot(x,y,1.1f,0xfffadd8c);
            }
            if (reading) {
                moonStar(-30,206,3.4f,BUTTER);
                moonStar(0,207,6,BUTTER);
                moonStar(30,206,3.4f,BUTTER);
            }
            back();
            c.drawRect(0,0,width,height,grain);
        }
        void cloud(float x,float y,float z,int tint) {
            at(x,y,z,0);
            fill(new Curve(-51,3).q(-49,-5,-34,-6).b(-29,-25,0,-25,5,-9)
                    .q(24,-16,31,-4).q(51,-3,54,2).q(1,6,-51,3),tint);
            back();
        }
        void sprig(float x,float y,float tilt,float z,int color) {
            at(x,y,z,tilt);
            stroke(new Curve(0,0).q(-5,-31,1,-59),2,color);
            for(int j=0;j<5;j++) {
                at(-2,-10-j*10,1-j*.1f,j%2==0?-43:41);
                fill(new Curve(0,0).q(-13,-12,0,-25).q(12,-11,0,0),color);
                stroke(new Curve(0,-1).l(0,-14),1,0x55c4deba);
                back();
            }
            back();
        }
        void bloom(float x,float y,float r) {
            at(x,y,r,0);
            for(int i=0;i<5;i++) {
                oval(.62f,0,.55f,.35f,0xffffd786);c.rotate(72);
            }
            dot(0,0,.38f,0xffef8556);
            back();
        }
        void moon() {
            at(82,76,1,-12);
            pen(0xffffffff);
            p.setShader(new RadialGradient(0,0,100,new int[]{0x80ffc85e,0x70ffc55d,0x00ffdb92},
                    new float[]{0,.58f,1},Shader.TileMode.CLAMP));
            c.drawCircle(0,0,100,p);
            dot(0,0,66,0x40ffe292);
            dot(0,0,61,0xffffe992);
            tint(0xffffefab,0xffffbd5a,-55,61);
            c.drawCircle(0,1,59,p);
            oval(2,-7,53,49,0x64ffffbe);
            for(int[] a:new int[][]{{26,-37,7},{38,-26,4},{-40,-26,5},{-31,-30,2},
                    {39,22,7},{33,31,3},{11,44,5},{-43,24,3}}) {
                dot(a[0],a[1]+1,a[2],0x75fff8aa);
                dot(a[0],a[1],a[2],0x66eb9d42);
            }
            oval(-43,8,10,6,0xfff89c70);oval(16,16,12,7,0xfff89c70);
            stroke(new Curve(-42,-1).q(-36,8,-29,0),2.9f,COCOA);
            stroke(new Curve(-5,5).q(3,14,11,5),3,COCOA);
            stroke(new Curve(-40,-10).q(-35,-13,-31,-11),1.6f,0xffab6332);
            stroke(new Curve(0,-5).q(5,-6,10,-2),1.6f,0xffab6332);
            stroke(new Curve(-26,17).q(-21,24,-14,18),2.4f,COCOA);
            for(int i=0;i<3;i++) {
                stroke(new Curve(-46+i*4,8).l(-47+i*4,10),1,0xfff8bd8b);
                stroke(new Curve(13+i*4,16).l(12+i*4,18),1,0xfff8bd8b);
            }
            // Tucked sleeping cap, stitched band and tassel.
            Curve cap = new Curve(-15,-54).b(18,-72,52,-59,66,-29).q(71,-18,70,-6)
                    .q(61,-24,48,-19).q(15,-48,-15,-54);
            fill(cap,0xff6757aa);stroke(cap,1.6f,0xff49467d);
            stroke(new Curve(-12,-54).q(28,-49,49,-17),10,0xffc7b7ec);
            for(int j=0;j<7;j++)stroke(new Curve(-8+j*9,-55+j*j*.85f).l(-10+j*9,-51+j*j*.85f),1.7f,0xff9984cf);
            moonStar(33,-43,5,BUTTER);moonStar(55,-32,3.5f,0xfffff1c8);
            dot(71,-6,8,0xffffdb85);dot(69,-8,5.6f,0xffffedb4);
            back();
        }
        void visitor(int who,int object) {
            boolean bird=who==1, bunny=who==0, flower=object==2;
            int fur=bunny?CREAM:bird?HAZEL:0xffefbd81;
            int body=bunny?0xff619897:bird?HAZEL:0xff9e482f;
            oval(-92,182,65,11,0x730f1638);
            at(-93,151,1,0);
            if(bunny) {
                dot(-39,8,12,MILK);dot(-43,3,6,CREAM);dot(-34,6,8,MILK);
            } else if (!bird) {
                oval(-10,-14,47,42,UMBER);
            }
            oval(-3,-5,39,38,body);
            oval(8,0,25,29,bird?0xffe9a35b:bunny?0xff408586:0xfffcce93);
            if (bird) {
                for(int j=0;j<3;j++)for(int i=0;i<3;i++) {
                    int x=i*10-5,y=j*9-8;
                    stroke(new Curve(x,y).q(x+3,y+6,x+6,y),1.8f,0xffb56636);
                }
            } else {
                stroke(new Curve(-14,27).q(-9,11,-4,4),1.7f,0x80fff6e9);
                dot(-7,12,2,0xfff9bc62);
            }
            oval(-17,29,14,6,bird?OCHRE:fur);
            oval(21,29,13,6,bird?OCHRE:fur);
            if (bird) {
                for(int x : new int[]{-23,-17,16,22})stroke(new Curve(x,31).l(x+1,34),1.3f,UMBER);
            }
            int scarf=bird?TEAL:ROSE;
            fill(new Curve(-10,-22).q(-18,-3,-42,-7).l(-36,-13).l(-47,-17)
                    .q(-25,-16,-19,-28).closeShape(),scarf);
            stroke(new Curve(-28,-13).l(-30,-18),2,0xffffce83);
            stroke(new Curve(-26,-22).q(2,-10,32,-22),12,scarf);
            stroke(new Curve(-9,-15).q(6,-12,24,-18),1.4f,0x80fff0be);
            back();

            at(-90,102,1,-10);
            face(who);
            back();

            float a=flower?-17:-37, b=flower?8:31;
            Curve arm = new Curve(70,122).q(62,151,b,147);
            stroke(arm,15,0xffeba04c);
            stroke(arm,12,0xffffcc65);
            stroke(new Curve(65,131).q(57,145,b+3,144),2,0x75ffffb7);
            Curve reach = new Curve(-85,148).q(-66,166,a,150);
            stroke(reach,19,bird?UMBER:bunny?0xff2d6368:0xffaa5732);
            stroke(reach,15,bird?HAZEL:bunny?0xff74aeaa:0xffe8ae69);
            if (bird) {
                stroke(new Curve(-85,151).q(-72,158,-62,157),2,0xffe19451);
                stroke(new Curve(-80,146).q(-73,151,-68,150),1.7f,0xffe19451);
            }
            at(-4,135,1,object==0?-10:0);
            gift(object);back();
            at(a,149,1,19);
            oval(0,1,12,8,bird?0xffa65a32:0xffe59b66);
            oval(0,0,11,7.3f,bird?0xffca7a40:fur);
            stroke(new Curve(3,-2).q(6,-4,9,-3),1.6f,bird?UMBER:0xffd6996a);
            back();
            at(b+1,146,1,-22);
            oval(0,1,11,8,0xffed9d48);oval(0,-1,11,7,0xffffd573);
            stroke(new Curve(-9,-2).l(-4,-2),1.6f,0xffed9d48);
            back();
        }
        void face(int who) {
            if(who==0) rabbit();
            if(who==1) owl();
            if(who==2) hedgehog();
        }
        void eye(float x,float y,float radius) {
            oval(x,y,radius,radius*1.2f,0xff442735);
            dot(x+radius*.24f,y-radius*.41f,radius*.36f,0xfffffae7);
        }
        void cheeks(float x,float y,float distance) {
            for(int j=0;j<2;j++) {
                oval(x+j*distance,y,8.6f,4.9f,0xffffa18c);
                for(int k=0;k<3;k++) stroke(new Curve(x+j*distance-3+3*k,y+1).l(x+j*distance-2+3*k,y-1),.9f,0xffffcf9b);
            }
        }
        void rabbit() {
            for(int i=0;i<2;i++) {
                at(-14+i*26,-20,1,i==0?-10:15);
                oval(0,-29,14,36,0xffdea070);
                oval(0,-29,13,35,CREAM);
                oval(-.5f,-28,11.5f,35,MILK);
                oval(.5f,-28,6.5f,26,PEACH);
                oval(-1,-31,4,19,0xffffb6a0);
                back();
            }
            Curve head = new Curve(-40,0).b(-40,-23,-24,-36,-1,-35)
                .b(22,-35,35,-25,39,-7).b(48,10,42,23,26,29)
                .b(8,36,-18,33,-32,24).q(-44,15,-40,0);
            fill(head,0xfff2cca1);at(0,-2,1,0);fill(head,MILK);
            stroke(head,1.3f,0xffd59871);back();
            cheeks(-15,10,49);
            eye(-9,0,4.3f);eye(28,-4,4.2f);
            fill(new Curve(8,4).q(12,1,16,3).q(15,8,12,8).q(10,7,8,4),0xffaf5548);
            stroke(new Curve(6,10).q(9,13,12,8).q(15,12,18,8),1.8f,COCOA);
            stroke(new Curve(-33,-7).l(-30,-11),1.4f,0xffebc08f);
            stroke(new Curve(-29,-6).l(-26,-10),1.4f,0xffebc08f);
            stroke(new Curve(-26,-2).l(-24,-5),1.3f,0xffebc08f);
        }
        void owl(){
            Curve outline = new Curve(-40,-3).q(-44,-22,-42,-42)
                .q(-27,-39,-17,-32).q(0,-39,19,-33).q(31,-41,42,-43)
                .q(45,-16,42,-5).b(50,18,31,34,4,34)
                .b(-25,34,-47,24,-40,-3);
            fill(outline,UMBER);
            at(1,-1,.94f,0);fill(outline,0xffbd653a);back();
            for(int i=0;i<2;i++) {
                int x=i==0?-15:23;
                oval(x,0,22,24,0xffffce7c);
                oval(x,1,19,20,MILK);
                eye(x+4,-3,10);
                stroke(new Curve(x-13,-13).q(x,-21,x+10,-16),1.8f,0xffdc8f4a);
            }
            fill(new Curve(-2,5).q(4,-2,12,4).l(5,16).closeShape(),0xffe8792f);
            fill(new Curve(-2,5).q(4,-1,12,4).q(5,9,-2,5),0xffffb645);
            cheeks(-23,12,53);
            for(int i=0;i<3;i++) {
                int x=-11+i*11;
                stroke(new Curve(x,-28).l(x+4,-23).l(x+7,-28),2,0xffffb16a);
            }
        }
        void hedgehog() {
            at(-5,-4,1,0);
            Curve spikes = new Curve(-47,18).l(-56,11).l(-49,5).l(-57,-8).l(-48,-11)
                .l(-51,-25).l(-42,-24).l(-39,-39).l(-30,-34).l(-23,-49)
                .l(-13,-42).l(-3,-52).l(5,-44).l(20,-47).l(21,-39).l(34,-40)
                .l(32,-31).l(43,-26).l(37,-18).q(40,35,10,39)
                .q(-38,45,-48,29).l(-56,25).closeShape();
            fill(spikes,0xff773d33);at(-1,-2,.93f,0);fill(spikes,0xff99502f);back();
            for(int j=0;j<10;j++) {
                at(0,1,1,-117+17*j);
                stroke(new Curve(-1,-42).l(1,-34),2.9f,0xffd28a4c);
                stroke(new Curve(-6,-36).l(-4,-30),2.2f,0xffba683a);
                back();
            }
            back();
            dot(-16,-18,11,0xffd38b58);dot(-16,-18,7,0xfff79975);
            Curve face = new Curve(-24,0).b(-21,-18,-5,-21,4,-16)
                .b(12,-27,32,-20,34,-10).q(37,-2,47,-1)
                .q(50,20,22,27).b(-7,36,-35,26,-24,0);
            fill(face,0xffffd598);
            at(5,1,.86f,0);fill(face,CREAM);back();
            eye(1,-1,4.3f);eye(30,-5,3.8f);
            oval(-3,11,9,5,PEACH);
            oval(44,1,7,5.5f,COCOA);dot(46,-1,1.8f,0xffffe8c7);
            stroke(new Curve(20,12).q(24,17,30,11),1.8f,COCOA);
        }
        void gift(int item){
            if(item==0)pillow();
            if(item==1)teacup();
            if(item==2)flower();
        }
        void pillow(){
            Curve outline = new Curve(-39,-25).q(0,-19,38,-26).q(43,-26,39,-18)
                    .q(35,0,40,21).q(43,28,35,25).q(0,19,-36,25)
                    .q(-43,28,-40,21).q(-34,0,-40,-20).q(-43,-28,-39,-25);
            fill(outline,MILK);c.save();c.clipPath(outline);
            for(int x=-34;x<=33;x+=13)
                stroke(new Curve(x,-29).q(x+7,0,x+2,29),6.6f,ROSE);
            fill(new Curve(-45,-16).q(-34,23,-5,15).q(29,17,44,6).l(44,29).l(-45,29),0x42c35743);
            back();
            stroke(outline,2,0xffffe7ad);
            for(int side:new int[]{-1,1}) {
                stroke(new Curve(side*36,-22).l(side*29,-15),1.7f,0xffe3a571);
                stroke(new Curve(side*36,21).l(side*30,16),1.7f,0xffe3a571);
                dot(side*40,24,3.3f,0xffffc974);dot(side*40,-25,3.3f,0xffffc974);
            }
        }
        void teacup(){
            for(int x : new int[]{-13,3}) {
                stroke(new Curve(x,-25).b(x+12,-34,x-8,-37,x+1,-46),2.6f,0xccfff5d6);
            }
            oval(0,22,38,7,0xff5faba9);oval(0,20,38,5,MILK);
            Curve handle = new Curve(23,-9).b(50,-23,43,13,21,10);
            stroke(handle,8,0xffd29754);stroke(handle,5,CREAM);
            Curve cup = new Curve(-30,-14).q(0,-7,28,-14)
                .q(28,17,10,20).l(-11,20).q(-29,14,-30,-14);
            fill(cup,0xff73cec0);
            stroke(new Curve(-27,-10).q(-26,11,-10,17),2.6f,0xffb3efcd);
            oval(-1,-14,31,9,0xffd6a268);oval(-1,-14,30,8,CREAM);oval(-1,-14,26,5.5f,0xff9b462d);
            oval(-1,-12,23,3.5f,0xffc87136);
            stroke(new Curve(-17,-12).l(-8,-14),1.6f,0xffffb064);
            bloom(-2,5,7);
            dot(-17,3,1.5f,MILK);dot(13,3,1.5f,MILK);
        }
        void flower(){
            stroke(new Curve(0,-17).q(-3,4,2,24),4.8f,0xff31756a);
            stroke(new Curve(0,-17).q(-3,4,2,24),2.4f,0xff8ac57a);
            for(int i=0;i<2;i++){
                at(0,i==0?11:16,1,i==0?-64:58);
                fill(new Curve(0,0).q(-14,-19,1,-31).q(14,-16,0,0),i==0?0xff66b46e:0xff86c37a);
                stroke(new Curve(0,-1).l(0,-23),1.4f,0xff407f60);
                back();
            }
            at(0,-23,1,-10);
            for(int i=0;i<8;i++) {
                oval(0,-16,10,15,i%2==0?0xfffa6963:0xffff8976);
                stroke(new Curve(0,-7).l(0,-19),1.8f,0xffef594f);
                c.rotate(45);
            }
            dot(0,0,13,0xffec7942);dot(0,-1,12,HONEY);
            for(int x:new int[]{-5,0,5})dot(x,x==-5?1:-3,1.6f,0xfff8a135);
            dot(2,4,1.8f,0xfff8a135);dot(-4,-5,2.2f,0xfffff0aa);
            back();
        }
        void icon(Canvas canvas,int w,int h,int n) {
            c=canvas;
            float s=Math.min(w/84f,h/69f);
            switch(n) {
                case 0 -> at(w*.5f,h*.5f+14*s,.55f*s,-5);
                case 1 -> at(w*.5f,h*.5f+3*s,.76f*s,0);
                case 2 -> at(w*.54f,h*.5f+7*s,.67f*s,-5);
                case 3 -> at(w*.5f,h*.5f,.80f*s,-10);
                case 4 -> at(w*.5f,h*.5f+7*s,.81f*s,0);
                default -> at(w*.5f,h*.5f+11*s,.83f*s,8);
            }
            if (n<3) face(n);else gift(n-3);
            back();
        }
    }
}
