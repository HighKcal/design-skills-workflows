package studio.app;

import android.app.Activity;
import android.content.Context;
import android.graphics.Bitmap;
import android.graphics.BitmapShader;
import android.graphics.Canvas;
import android.graphics.Color;
import android.graphics.Insets;
import android.graphics.LinearGradient;
import android.graphics.Paint;
import android.graphics.Path;
import android.graphics.RectF;
import android.graphics.Shader;
import android.graphics.Typeface;
import android.os.Bundle;
import android.util.TypedValue;
import android.view.Gravity;
import android.view.View;
import android.view.ViewGroup;
import android.view.WindowInsets;
import android.view.WindowInsetsController;
import android.view.accessibility.AccessibilityNodeInfo;
import android.widget.Button;
import android.widget.TextView;
import android.window.OnBackInvokedCallback;
import android.window.OnBackInvokedDispatcher;

/** 종이잠의 야시장 견본장. 한 장의 종이에 두 판을 겹쳐 찍는다. */
public class MainActivity extends Activity {
    private static final String[][] NAMES = {
        {"목욕탕 문 닫을 즈음", "막차가 건너간 자리"},
        {"옥상 붕어", "배달 가는 달"},
        {"왼쪽", "오른쪽"}
    };
    private static final String[] LABELS = {"쪽빛 풍경", "다홍 꿈", "가는 쪽"};
    private static final int SAMPLE = 4, SHOW = 8;
    private static final int NIGHT = 0xff18203b, CREAM = 0xfffff8e8;
    private static final int BLUE = 0xff234caa, RED = 0xffc43a24;
    private int selection;
    private Studio studio;
    private boolean backEnabled;
    private final OnBackInvokedCallback editAgain = () -> change(selection & ~SHOW);

    @Override public void onCreate(Bundle bundle) {
        super.onCreate(bundle);
        selection = bundle == null ? SAMPLE : bundle.getInt("proof", SAMPLE);
        getWindow().setNavigationBarContrastEnforced(false);
        studio = new Studio();
        studio.setOnApplyWindowInsetsListener((view, win) -> {
            Insets in = win.getInsets(WindowInsets.Type.systemBars() | WindowInsets.Type.displayCutout());
            view.setPadding(in.left, in.top, in.right, in.bottom);
            return win;
        });
        setContentView(studio);
        WindowInsetsController bars = getWindow().getInsetsController();
        if (bars != null) bars.setSystemBarsAppearance(
            WindowInsetsController.APPEARANCE_LIGHT_NAVIGATION_BARS,
            WindowInsetsController.APPEARANCE_LIGHT_NAVIGATION_BARS |
            WindowInsetsController.APPEARANCE_LIGHT_STATUS_BARS);
        change(selection);
    }

    @Override protected void onSaveInstanceState(Bundle bundle) {
        bundle.putInt("proof", selection);
        super.onSaveInstanceState(bundle);
    }

    @Override protected void onDestroy() {
        if (backEnabled) getOnBackInvokedDispatcher().unregisterOnBackInvokedCallback(editAgain);
        super.onDestroy();
    }

    private boolean showing() { return (selection & SHOW) != 0; }
    private int choice(int row) { return (selection >> row) & 1; }
    private String name(int row) { return NAMES[row][choice(row)]; }
    private void change(int next) {
        selection = next;
        if (showing() != backEnabled) {
            if (showing()) getOnBackInvokedDispatcher().registerOnBackInvokedCallback(
                OnBackInvokedDispatcher.PRIORITY_DEFAULT, editAgain);
            else getOnBackInvokedDispatcher().unregisterOnBackInvokedCallback(editAgain);
            backEnabled = showing();
        }
        studio.bind();
    }

    private static Paint brush() {
        Paint p = new Paint(Paint.ANTI_ALIAS_FLAG | Paint.FILTER_BITMAP_FLAG);
        p.setStrokeCap(Paint.Cap.ROUND);
        p.setStrokeJoin(Paint.Join.ROUND);
        return p;
    }
    private static void fill(Paint p, int color) {
        p.setStyle(Paint.Style.FILL);
        p.setColor(color);
    }
    private static void pen(Paint p, int color, float width) {
        p.setStyle(Paint.Style.STROKE);
        p.setColor(color);
        p.setStrokeWidth(width);
    }
    private static final class Curve extends Path {
        Curve(float x, float y) { moveTo(x, y); }
        Curve m(float x,float y) { moveTo(x,y); return this; }
        Curve l(float x,float y) { lineTo(x,y); return this; }
        Curve q(float x,float y,float u,float v) {
            quadTo(x,y,u,v); return this;
        }
        Curve c(float x,float y,float a,float b,float u,float v) {
            cubicTo(x,y,a,b,u,v); return this;
        }
        Curve z() { close(); return this; }
    }
    private static Curve at(float x, float y) { return new Curve(x,y); }

    private static void spark(Canvas c, Paint p, float x,float y,float size,int color) {
        fill(p,color);
        c.drawPath(at(x,y-size).q(x+size*.12f,y-size*.15f,x+size*.86f,y)
                .q(x+size*.12f,y+size*.12f,x,y+size)
                .q(x-size*.12f,y+size*.12f,x-size*.86f,y)
                .q(x-size*.12f,y-size*.15f,x,y-size),p);
    }

    private static void arrow(Canvas c, Paint p, float x, float y, float size,
                              boolean right, int color) {
        float dx = (right ? size : -size) * .5f;
        pen(p, color, size*.125f);
        c.drawLine(x-dx,y,x+dx,y,p);
        c.drawPath(at(x+.3f*dx,y-size*.35f).l(x+dx,y)
                .l(x+.3f*dx,y+size*.35f),p);
    }

    private static int hash(int x) {
        x = (x ^ (x >>> 16)) * 0x7feb352d;
        x = (x ^ (x >>> 15)) * 0x846ca68b;
        return x ^ (x >>> 16);
    }

    private static Paint grain() {
        int[] dots = new int[191*191];
        for (int i=0; i<dots.length; ++i) {
            int v = hash(i);
            dots[i] = (((v & 15)*2/3)<<24) | (v<0 ? 0xfff3d2 : 0x361404);
        }
        Paint p = new Paint();
        p.setShader(new BitmapShader(Bitmap.createBitmap(dots,191,191,Bitmap.Config.ARGB_8888),
                Shader.TileMode.REPEAT,Shader.TileMode.REPEAT));
        return p;
    }

    private static final class Sheet extends View {
        private static final Blocks BLOCKS = new Blocks();
        private final Paint p = brush();
        private final RectF bounds = new RectF();
        private int index;
        Sheet(Context context) {
            super(context);
            setImportantForAccessibility(IMPORTANT_FOR_ACCESSIBILITY_YES);
        }
        void select(int idx,String description) {
            setContentDescription(description);
            if (idx != index) {
                index = idx;
                invalidate();
            }
        }
        @Override protected void onDraw(Canvas c) {
            bounds.set(0,0,getWidth(),getHeight());
            c.drawBitmap(BLOCKS.print(index),null,bounds,p);
        }
    }

    private final class Studio extends ViewGroup {
        private final Paint p = brush(), fiber = grain();
        private final TextView title,brand;
        private final TextView[] captions = new TextView[3], result = new TextView[3];
        private final Key[] plates = new Key[6];
        private final Sheet picture;
        private final Key show,edit,reset;

        private float u,w,h,margin,span,top,endArt,tear,bottomY;
        private float group1,group2,labelH,arrowY;

        Studio() {
            super(MainActivity.this);
            setWillNotDraw(false);
            title = label("",CREAM,800);
            title.setAccessibilityHeading(true);
            brand = label("종이잠",CREAM,700);
            brand.setGravity(Gravity.CENTER_VERTICAL | Gravity.RIGHT);
            picture = new Sheet(getContext());
            picture.setAccessibilityLiveRegion(ACCESSIBILITY_LIVE_REGION_POLITE);
            addView(picture);
            for (int i=0; i<3; i++) {
                captions[i] = label(LABELS[i],i==0 ? BLUE : i==1 ? RED : NIGHT,750);
                result[i] = label("",NIGHT,800);
                for (int j=0; j<2; j++) {
                    int row=i, col=j;
                    plates[2*i+j] = key(2*i+j,NAMES[i][j],() ->
                            change((selection & ~(1<<row)) | (col<<row)));
                }
            }
            show = key(6,"인쇄실에 보여 주기",() -> change(selection | SHOW));
            edit = key(7,"다시 고르기",() -> change(selection & ~SHOW));
            reset = key(8,"다음 손님 · 처음부터",() -> change(SAMPLE));
        }

        private TextView label(String text,int color,int weight) {
            TextView v = new TextView(getContext());
            v.setText(text);
            v.setTextColor(color);
            v.setTypeface(Typeface.create(Typeface.SANS_SERIF,weight,false));
            v.setGravity(Gravity.LEFT|Gravity.CENTER_VERTICAL);
            v.setIncludeFontPadding(false);
            v.setSingleLine();
            v.setHorizontallyScrolling(false);
            v.setPadding(0,0,0,0);
            addView(v);
            return v;
        }
        private Key key(int type,String text,Runnable onTap) {
            Key k = new Key(getContext(),type,text);
            k.setOnClickListener(v -> onTap.run());
            addView(k);
            return k;
        }

        void bind() {
            boolean hand = showing();
            title.setText(hand ? "인쇄할 엽서" : "두 번 찍는 밤");
            picture.select(selection & 7, "엽서 미리보기. " + name(0) + ", " +
                    name(1) + ", " + name(2) + "으로 이동");
            for (int i=0;i<6;i++) {
                Key k = plates[i];
                k.setVisibility(hand ? GONE : VISIBLE);
                k.checked(choice(i/2)==i%2);
            }
            for (int i=0;i<3;i++) {
                result[i].setText(name(i));
                result[i].setVisibility(hand ? VISIBLE : GONE);
            }
            show.setVisibility(hand ? GONE : VISIBLE);
            reset.setVisibility(hand ? VISIBLE : GONE);
            edit.setVisibility(hand ? VISIBLE : GONE);
            requestLayout();
            invalidate();
        }

        @Override protected void onMeasure(int widthSpec,int heightSpec) {
            setMeasuredDimension(MeasureSpec.getSize(widthSpec),MeasureSpec.getSize(heightSpec));
            float aw = getMeasuredWidth()-getPaddingLeft()-getPaddingRight();
            float ah = getMeasuredHeight()-getPaddingTop()-getPaddingBottom();
            u = Math.min(getResources().getDisplayMetrics().density,
                    Math.min(aw/348f,ah/550f));
            if (u<=0) return;
            w=aw/u; h=ah/u;
            margin = Math.max(18,Math.min(26,20+(w-360)*.085f));
            span = Math.min(w-2*margin,1.5f*(h-355));
            margin = (w-span)*.5f;
            float artHeight = span*(2f/3f);
            float spare = Math.max(0,h-artHeight-355);
            float s = Math.min(1,spare/270f);
            top = 50+.15f*spare;
            endArt = top+artHeight;
            float space = 21+.14f*spare;
            tear = endArt+.52f*space;
            labelH = 20+.02f*spare;
            float gap = 4+.02f*spare;
            float row = 48+.165f*spare;
            float between = 10+.065f*spare;
            float inset = 8+.04f*spare;
            float dirH = 48+.04f*spare;
            float footerGap = 10+.075f*spare;
            float buttonH = 50+.05f*spare;
            bottomY = h-(14+.03f*spare)-buttonH;
            float start=endArt+space;
            float offset=26+4*s;
            float horizontalGap=9+3*s;
            float half=(span-horizontalGap)*.5f;
            float headline=23+4*s;
            place(title,margin,0,span-100,top,headline);
            place(brand,w-margin-98,0,98,top,14+2*s);
            place(picture,margin,top,span,artHeight,0);
            if (!showing()) {
                group1=start;
                group2=start+labelH+gap+row+between;
                float dirY=group2+labelH+gap+row+inset;
                for (int i=0;i<2;i++) {
                    float y=i==0 ? group1 : group2;
                    place(captions[i],margin+offset,y-4,span-offset,labelH+8,15.5f+2*s);
                    for (int j=0;j<2;j++)
                        place(plates[2*i+j],margin+j*(half+horizontalGap),y+labelH+gap,
                                half,row,(i==0?14.1f:15.1f)+1.5f*s);
                }
                float lead=span*.235f;
                float segment=(span-lead-horizontalGap)*.5f;
                place(captions[2],margin,dirY,lead,dirH,14.5f+s);
                for (int j=0;j<2;j++) place(plates[4+j],margin+lead+j*(segment+horizontalGap),
                        dirY,segment,dirH,14.5f+s);
                place(show,margin,bottomY,span,buttonH,16.5f+1.8f*s);
            } else {
                float editY=bottomY-buttonH-inset;
                float lineH=(editY-footerGap-start)*.5f;
                float size=23+5*s, valueH=40+11*s;
                float offsetY=Math.max(0,(lineH-(labelH+valueH+gap))*.42f);
                group1=start+offsetY;
                group2=group1+lineH;
                for (int i=0;i<2;i++) {
                    float y=i==0 ? group1 : group2;
                    float captionW=(i==0 ? span : span*.55f)-offset;
                    place(captions[i],margin+offset,y-4,captionW,labelH+8,15+2*s);
                    place(result[i],margin,y+labelH+gap,i==0 ? span : span*.55f,valueH,size);
                }
                float pos=margin+span*.615f;
                place(captions[2],pos,group2-4,span*.36f,labelH+8,15+2*s);
                place(result[2],pos,group2+labelH+gap,span*.36f,valueH,size);
                arrowY=group2+labelH+gap+valueH*.5f;
                place(edit,margin,editY,span,buttonH,16+2*s);
                place(reset,margin,bottomY,span,buttonH,16.5f+1.8f*s);
            }
        }

        private void place(View child,float x,float y,float width,float height,float text) {
            int left=Math.round(x*u), topPx=Math.round(y*u);
            int widthPx=Math.round((x+width)*u)-left;
            int heightPx=Math.round((y+height)*u)-topPx;
            if (child instanceof TextView) {
                TextView t=(TextView)child;
                float requested=TypedValue.applyDimension(TypedValue.COMPLEX_UNIT_SP,text,
                        getResources().getDisplayMetrics())*u/getResources().getDisplayMetrics().density;
                float size=Math.min(Math.min(text*u*1.3f,requested),(heightPx-1)/1.52f);
                if (t instanceof Key) ((Key)t).prepare(u,widthPx,heightPx,size);
                else if (Math.abs(t.getTextSize()-size)>.01f)
                    t.setTextSize(TypedValue.COMPLEX_UNIT_PX,size);
            }
            child.setTag(new int[]{left+getPaddingLeft(),topPx+getPaddingTop()});
            child.measure(MeasureSpec.makeMeasureSpec(widthPx,MeasureSpec.EXACTLY),
                          MeasureSpec.makeMeasureSpec(heightPx,MeasureSpec.EXACTLY));
        }

        @Override protected void onLayout(boolean changed,int l,int t,int r,int b) {
            for (int i=0;i<getChildCount();i++) {
                View child=getChildAt(i);
                if (child.getVisibility()==GONE) continue;
                int[] xy=(int[])child.getTag();
                if (xy!=null) child.layout(xy[0],xy[1],xy[0]+child.getMeasuredWidth(),
                        xy[1]+child.getMeasuredHeight());
            }
        }

        private void number(Canvas c,int n,float y) {
            float radius=labelH*.45f;
            c.save();
            c.translate(margin+radius,y+labelH*.5f);
            c.scale(radius/10,radius/10);
            fill(p,n==1 ? BLUE : RED);
            c.drawCircle(0,0,10,p);
            pen(p,CREAM,2.15f);
            if (n==1) c.drawPath(at(-2.2f,-2.8f).l(.7f,-5).l(.7f,5),p);
            else c.drawPath(at(-3.1f,-2.5f).c(-2,-6,3,-5.3f,3,-2)
                    .q(3,0,-3.1f,4.5f).l(3.3f,4.5f),p);
            c.restore();
        }

        private void mark(Canvas c) {
            float x=w-margin-brand.getPaint().measureText("종이잠")/u-19;
            float y=top*.5f;
            c.save();
            c.translate(x,y);
            c.rotate(-9);
            pen(p,CREAM,1.5f);
            c.drawPath(at(-7,-6).l(-11,-6).l(-11,10).l(5,10).l(5,6),p);
            fill(p,0xffff7950);
            c.drawRoundRect(-7,-10,9,6,1.3f,1.3f,p);
            spark(c,p,1,-2,6,NIGHT);
            c.restore();
            float starX=margin+title.getPaint().measureText(title.getText().toString())/u+17;
            spark(c,p,starX,y-4,8,0xffff8257);
            spark(c,p,starX+10,y+4,3.7f,CREAM);
        }
        private void perforation(Canvas c,float start,float y,float stop) {
            pen(p,0x555b4733,1.1f);
            for (float x=start; x<stop-3; x+=7) c.drawLine(x,y,x+3,y,p);
        }

        @Override protected void onDraw(Canvas c) {
            if (u<=0) return;
            c.drawColor(NIGHT);
            int save=c.save();
            c.translate(getPaddingLeft(),getPaddingTop());
            c.scale(u,u);
            float bx=-getPaddingLeft()/u, by=-getPaddingTop()/u;
            float right=w+getPaddingRight()/u, bottom=h+getPaddingBottom()/u;
            fill(p,NIGHT);
            p.setShader(new LinearGradient(0,by,0,tear,0xff151f3a,0xff283765,Shader.TileMode.CLAMP));
            c.drawRect(bx,by,right,tear+3,p);
            p.setShader(null);
            Curve edge=at(bx,bottom).l(bx,tear);
            for (float x=bx; x<right+4; x+=6) edge.l(x+3,tear+2.4f).l(x+6,tear);
            edge.l(right+6,bottom).z();
            fill(p,0xfffaf4e7);
            c.drawPath(edge,p);
            c.drawRect(bx,by,right,bottom,fiber);
            mark(c);
            for (int i=0;i<5;i++) {
                fill(p,0x0e030717);
                c.drawRect(margin-i*.6f,top+1-i*.5f,w-margin+i*.6f,endArt+3+i*.75f,p);
            }
            pen(p,0x90e7dfbb,1);
            for (int i=0;i<4;i++) {
                float dx=(i&1)==0 ? -1 : 1;
                float dy=i<2 ? -1 : 1;
                float x=dx<0 ? margin : w-margin;
                float y=dy<0 ? top : endArt;
                c.drawLine(x+dx*4,y,x+dx*10,y,p);
                c.drawLine(x,y+dy*4,x,y+dy*9,p);
            }
            number(c,1,group1);
            number(c,2,group2);
            if (showing()) {
                float baseline=(group2+result[0].getBottom()/u-getPaddingTop()/u)*.5f;
                perforation(c,margin,baseline,w-margin);
                float split=margin+span*.552f;
                pen(p,0x505b4733,1.2f);
                c.drawLine(split,group2+3,split,arrowY+14,p);
                arrow(c,p,w-margin-14,arrowY,22,choice(2)==1,RED);
            } else {
                for (int i=0;i<2;i++) {
                    float x=(captions[i].getLeft()-getPaddingLeft()
                          +captions[i].getPaint().measureText(LABELS[i]))/u+12;
                    float y=(i==0 ? group1 : group2)+labelH*.5f;
                    pen(p,0x355b4733,1);
                    c.drawLine(x,y,w-margin,y,p);
                }
            }
            c.restoreToCount(save);
            // 중앙 정렬된 단일 행 글자의 내부 스크롤과 무관하게 판의 실제 자리를 쓴다.
            for (int i=0;i<getChildCount();i++) {
                View v=getChildAt(i);
                if (v instanceof Key && v.getVisibility()==VISIBLE)
                    ((Key)v).drawFace(c,fiber);
            }
        }
    }

    /** 판 선택과 전달 버튼. 넓은 주문지에서는 새길 그림도 직접 그려 넣는다. */
    private final class Key extends Button {
        private final int kind;
        private final Paint p=brush();
        private float unit,iconX,iconY;
        private boolean active,thumbnail;
        Key(Context context,int type,String text) {
            super(context);
            kind=type;
            setText(text);
            setAllCaps(false);
            setGravity(Gravity.CENTER);
            setSingleLine();
            setHorizontallyScrolling(false);
            setIncludeFontPadding(false);
            setTypeface(Typeface.create(Typeface.SANS_SERIF,type>=6?780:680,false));
            setStateListAnimator(null);
            setBackground(null);
            setMinWidth(0);
            setMinHeight(0);
            setMinimumWidth(0);
            setMinimumHeight(0);
            setPadding(0,0,0,0);
            setSoundEffectsEnabled(true);
            setClickable(true);
            setFocusable(true);
        }

        void checked(boolean selected) {
            active=selected;
            setSelected(selected);
            invalidate();
        }
        @Override public void onInitializeAccessibilityNodeInfo(AccessibilityNodeInfo info) {
            super.onInitializeAccessibilityNodeInfo(info);
            if (kind<6) {
                info.setClassName("android.widget.RadioButton");
                info.setCheckable(true);
                info.setChecked(active);
            }
        }
        private int ink() { return kind<2 ? BLUE : kind<6 ? RED : NIGHT; }
        private boolean solid() { return kind==6 || kind==8 || active; }
        private int letters() { return solid() ? CREAM : NIGHT; }

        void prepare(float u,int width,int height,float size) {
            unit=u;
            float w=width/u,h=height/u;
            thumbnail=kind<4 && h>=70;
            float iconWidth = kind==5 ? -24 : kind>=6 ? 29 : kind==4 ? 24 :
                    active && !thumbnail ? 20 : 0;
            float reserve=kind<4 && !thumbnail ? 20 : Math.abs(iconWidth);
            float available=width-u*(reserve+12);
            String text=getText().toString();
            Paint probe=new Paint(getPaint());
            probe.setTextSize(size);
            float natural=kind<6
                    ? Math.max(probe.measureText(NAMES[kind/2][0]),probe.measureText(NAMES[kind/2][1]))
                    : probe.measureText(text);
            if (natural>available && available>0) size*=available/natural;
            if (Math.abs(getTextSize()-size)>.01f) setTextSize(TypedValue.COMPLEX_UNIT_PX,size);
            float textWidth=getPaint().measureText(text)/u;
            iconX=w*.5f+(iconWidth>0 ? -1 : 1)*(textWidth+6)*.5f;
            iconY=(h-2)*.5f;
            setPadding(Math.max(0,Math.round(u*iconWidth)),thumbnail ? Math.round(u*h*.405f) : 0,
                    Math.max(0,Math.round(-u*iconWidth)),Math.round(u*2));
            setTextColor(letters());
        }

        @Override protected void drawableStateChanged() {
            super.drawableStateChanged();
            if (getParent() instanceof Studio) ((Studio)getParent()).invalidate();
        }

        void drawFace(Canvas c,Paint fiber) {
            if (unit<=0) return;
            int restore=c.save();
            c.translate(getLeft(),getTop());
            c.scale(unit,unit);
            float w=getWidth()/unit,h=getHeight()/unit, radius=kind>=6 ? 10 : 7;
            boolean filled=solid();
            int color=filled ? ink() : 0xfffffbf1;
            int outline=filled ? (kind<2 ? 0xff153472 : kind<6 ? 0xff91291d : 0xff0e1223) :
                    kind==7 ? 0xff263354 : 0xffa79a84;
            fill(p,outline);
            c.drawRoundRect(.25f,1.5f,w-.25f,h,radius,radius,p);
            fill(p,color);
            c.drawRoundRect(.55f,.6f,w-.55f,h-2,radius,radius,p);
            if (!filled) {
                pen(p,outline,kind==7 ? 1.5f : 1.15f);
                c.drawRoundRect(.85f,.8f,w-.85f,h-2.25f,radius,radius,p);
            }
            if (filled) c.drawRoundRect(1,1,w-1,h-2,radius,radius,fiber);
            if (isPressed() || isFocused()) {
                fill(p,isPressed() ? 0x25000000 : 0x22ffb230);
                c.drawRoundRect(1,1,w-1,h-2,radius,radius,p);
                if (isFocused()) {
                    pen(p,0xffffaf44,2);
                    c.drawRoundRect(2,2,w-2,h-4,radius,radius,p);
                }
            }
            if (thumbnail) {
                c.save();
                c.translate(w*.5f,h*.325f);
                float z=Math.min(1.18f,h/84);
                c.scale(kind>=2 && choice(2)==0 ? -z : z,z);
                vignette(c,active ? CREAM : ink(),color);
                c.restore();
            }
            if (kind<4 && active) {
                float x=thumbnail ? w-15 : iconX;
                float y=thumbnail ? 14 : iconY;
                pen(p,letters(),2.3f);
                c.drawPath(at(x-5.4f,y+.1f).l(x-1.8f,y+3.7f).l(x+5.6f,y-4.1f),p);
            }
            if (kind==4 || kind==5 || kind==7)
                arrow(c,p,iconX,iconY,16,kind==5,letters());
            if (kind==6) {
                pen(p,letters(),1.8f);
                c.drawRoundRect(iconX-10,iconY-7.2f,iconX+10,iconY+7.2f,1.8f,1.8f,p);
                spark(c,p,iconX,iconY,5.6f,letters());
            }
            if (kind==8) {
                pen(p,letters(),2);
                c.drawArc(iconX-7.7f,iconY-7.7f,iconX+7.7f,iconY+7.7f,
                        -143,286,false,p);
                c.drawPath(at(iconX-6.8f,iconY-9.6f).l(iconX-6.8f,iconY-3.8f)
                        .l(iconX-1,iconY-4.6f),p);
            }
            c.restoreToCount(restore);
        }

        private void vignette(Canvas c,int fg,int bg) {
            fill(p,fg);
            if (kind==0) {
                c.drawPath(at(-24,11).l(-24,3).l(-18,0).l(-17,-13).l(-11,-13)
                        .l(-10,0).l(1,-6).l(15,2).l(23,1).l(23,11).z(),p);
                c.drawRect(-18,-15,-10,-13,p);
                fill(p,bg);
                c.drawRect(-18,-11,-10,-9,p);
                c.drawRect(-18,-5,-10,-3,p);
                c.drawCircle(1,3,3.2f,p);
                pen(p,bg,1.35f);
                c.drawPath(at(-10,3).l(1,-3.5f).l(15,4),p);
                spark(c,p,8,-10,4,fg);
            } else if (kind==1) {
                c.drawRect(-25,-4,25,6,p);
                for (int i=-1;i<=1;i++) {
                    fill(p,fg);
                    c.drawRect(-25,-4,25,-2,p);
                    fill(p,bg);
                    c.drawCircle(i*15,6,6.1f,p);
                }
                pen(p,fg,1.6f);
                c.drawLine(-25,-7,25,-7,p);
                for (int i=-3;i<=3;i++) c.drawLine(i*7.5f,-9,i*7.5f,-4,p);
                c.drawLine(-24,9,-3,9,p);
                c.drawLine(0,9,20,9,p);
                c.drawLine(7,12,24,12,p);
                spark(c,p,17,-13,4.3f,fg);
            } else if (kind==2) {
                c.drawPath(at(-10,-1).q(-19,-10,-26,-10).q(-21,-1,-26,10)
                        .q(-16,8,-10,2).q(8,15,19,0).q(12,-9,4,-9)
                        .l(1,-13).q(-6,-12,-8,-4).z(),p);
                fill(p,bg);
                c.drawCircle(12,-2,1.9f,p);
                pen(p,bg,1.6f);
                c.drawPath(at(5,-7).q(-1,0,5,6),p);
                pen(p,fg,1.5f);
                c.drawCircle(21,-4,1.2f,p);
                c.drawCircle(25,-9,2.2f,p);
            } else {
                c.drawPath(at(4,-13).c(27,-16,26,16,3,13)
                        .c(15,8,16,-7,4,-13).z(),p);
                pen(p,fg,1.8f);
                c.drawPath(at(5,-12).q(-5,-12,-9,-1),p);
                c.rotate(-15,-14,3);
                c.drawRoundRect(-23,-2,-7,9,1,1,p);
                c.drawPath(at(-23,-2).l(-15,4).l(-7,-2),p);
                spark(c,p,25,-5,4,fg);
            }
        }
    }

    /** 960×640 두 흑백 판의 점유율을 합성한다. 왼쪽 판은 다홍의 열 순서만 뒤집는다. */
    private static final class Blocks {
        static final int WIDTH=960, HEIGHT=640;
        private static final int PAPER=0xfffcf0d5, INDIGO=0xff224aa5;
        private static final int CINNABAR=0xfff34c28, PLUM=0xff641957;
        private final byte[][] plates=new byte[4][];
        private final Bitmap[] images=new Bitmap[8];
        private byte[] plate(int id) {
            if (plates[id]!=null) return plates[id];
            Bitmap b=Bitmap.createBitmap(WIDTH,HEIGHT,Bitmap.Config.ARGB_8888);
            Canvas canvas=new Canvas(b);
            canvas.drawColor(Color.WHITE);
            Woodcut block=new Woodcut(canvas);
            if (id==0) block.bath();
            if (id==1) block.bridge();
            if (id==2) block.carp();
            if (id==3) block.moon();
            int[] row=new int[WIDTH];
            byte[] mask=new byte[WIDTH*HEIGHT];
            for (int y=0;y<HEIGHT;y++) {
                b.getPixels(row,0,WIDTH,0,y,WIDTH,1);
                for (int x=0;x<WIDTH;x++) mask[y*WIDTH+x]=(byte)(255-(row[x]&255));
            }
            b.recycle();
            plates[id]=mask;
            return mask;
        }

        private static int mix(int a,int b,int f) {
            if (f==0) return a;
            if (f==255) return b;
            int inv=255-f;
            int red=((a>>16&255)*inv+(b>>16&255)*f+127)/255;
            int green=((a>>8&255)*inv+(b>>8&255)*f+127)/255;
            int blue=((a&255)*inv+(b&255)*f+127)/255;
            return 0xff000000 | red<<16 | green<<8 | blue;
        }
        private static int tone(int color,int delta) {
            int r=Math.min(255,Math.max(0,(color>>16&255)+delta));
            int g=Math.min(255,Math.max(0,(color>>8&255)+delta));
            int b=Math.min(255,Math.max(0,(color&255)+delta));
            return 0xff000000 | r<<16 | g<<8 | b;
        }

        Bitmap print(int index) {
            if (images[index]!=null) return images[index];
            byte[] blue=plate(index&1);
            byte[] red=plate(2+((index>>1)&1));
            boolean right=(index&4)!=0;
            int[] pixels=new int[WIDTH*HEIGHT];
            for (int y=0;y<HEIGHT;y++) {
                int i=y*WIDTH,j=i+(right?0:WIDTH-1);
                for (int x=0;x<WIDTH;x++,i++,j+=right?1:-1) {
                    int a=blue[i]&255, b=red[j]&255;
                    int h=hash(i+237);
                    int grain=(h>>>27)-16;
                    int paper=(hash((x/7)+(y/7)*211)>>>29)-4;
                    if ((h&255)<6) a=(a*(h>>>16&127))>>7;
                    if ((h>>8&255)<6) b=(b*(h>>>17&127))>>7;
                    int color=mix(mix(PAPER,INDIGO,a),mix(CINNABAR,PLUM,a),b);
                    pixels[i]=tone(color,(a+b==0 ? grain/2 : grain*3/4)+paper);
                }
            }
            Bitmap out=Bitmap.createBitmap(pixels,WIDTH,HEIGHT,Bitmap.Config.ARGB_8888);
            out.setHasMipMap(true);
            images[index]=out;
            return out;
        }
    }

    /** 닫힌 면을 양각으로 남기고 밝은 획과 쐐기 모양을 파낸다. */
    private static final class Woodcut {
        private static final int INK=Color.BLACK, VOID=Color.WHITE;
        private final Canvas c;
        private final Paint p=brush();
        Woodcut(Canvas canvas) { c=canvas; }
        private void ink(Path shape) { fill(p,INK); c.drawPath(shape,p); }
        private void carve(Path shape) { fill(p,VOID); c.drawPath(shape,p); }
        private void line(Path shape,float width) { pen(p,INK,width); c.drawPath(shape,p); }
        private void groove(Path shape,float width) { pen(p,VOID,width); c.drawPath(shape,p); }
        private void bar(float x,float y,float r,float b) { fill(p,INK); c.drawRect(x,y,r,b,p); }
        private void gap(float x,float y,float r,float b) { fill(p,VOID); c.drawRect(x,y,r,b,p); }
        private void dot(float x,float y,float r) { fill(p,INK); c.drawCircle(x,y,r,p); }
        private void hollow(float x,float y,float r) { fill(p,VOID); c.drawCircle(x,y,r,p); }
        private void skies(float... points) {
            for (int i=0;i<points.length;i+=3)
                spark(c,p,points[i],points[i+1],points[i+2],INK);
        }
        private void star(float x,float y,float r) {
            c.save();
            c.translate(x,y);
            for (int i=0;i<4;i++) {
                ink(at(0,-r).l(r*.14f,0).l(0,r).l(-r*.14f,0).z());
                c.rotate(45);
            }
            c.restore();
        }
        private void blade(float x,float y,float dx,float dy,float thick,boolean print) {
            Curve sh=at(x,y).q(x+dx*.48f,y+dy*.48f-thick,x+dx,y+dy)
                    .q(x+dx*.36f,y+dy*.4f+thick,x,y).z();
            if (print) ink(sh); else carve(sh);
        }
        private void weather(int seed,int number) {
            for (int i=0;i<number;i++) {
                int k=hash(i+seed), v=hash(k);
                float x=24+(k&1023)*.891f;
                float y=24+(k>>>10&1023)*.576f;
                float w=1+(v&7)*.56f;
                float h=.5f+(v>>3&7)*.21f;
                blade(x,y,w,(v>>8&7)*.26f-.8f,h,false);
            }
        }

        /** 첫 풍경. 낮은 처마들을 겹치고 굴뚝 왼쪽으로 김이 흘러간다. */
        void bath() {
            c.save();
            c.clipRect(22,21,938,618);
            skies(39,129,11, 126,284,10, 287,76,14, 351,155,9, 465,43,11,
                    625,77,22, 719,48,9, 775,118,12, 906,279,15, 581,252,8,
                    75,237,9, 309,255,13);
            star(875,56,18);
            star(51,191,16);

            // 굴뚝에서 풍경 왼쪽 끝까지 이어지는 김
            c.save();
            c.translate(-12,-7);
            ink(at(202,79).c(184,37,142,62,120,45).q(-1,31,39,59)
                    .c(78,75,152,43,202,79).z());
            ink(at(159,76).c(121,70,85,94,52,76).q(74,100,124,84).z());
            blade(82,32,75,3,6,true);
            c.restore();

            // 먼 집과 전깃줄
            ink(at(11,339).l(55,339).l(57,329).l(84,327).l(84,363)
                    .l(106,363).l(106,346).l(159,347).l(159,432)
                    .l(277,434).l(278,339).l(306,340).l(306,323)
                    .l(359,323).l(359,409).l(655,402).l(678,341)
                    .l(699,340).l(698,316).l(746,318).l(747,331).l(754,331)
                    .l(752,360).l(784,360).l(784,326).l(809,328).l(812,307)
                    .l(857,300).l(858,327).l(912,333).l(913,318).l(960,318)
                    .l(960,617).l(12,620).z());
            gap(698,325,727,331);
            gap(787,337,804,343);
            gap(821,312,852,318);
            gap(890,350,927,356);
            gap(45,350,72,356);
            gap(49,363,72,368);
            gap(298,349,338,354);
            gap(311,333,335,339);
            line(at(46,347).l(45,266).m(27,278).l(64,278),6);
            line(at(12,267).q(103,313,188,309).m(12,282).q(89,327,184,323),3.7f);
            line(at(854,373).l(865,240).m(831,257).l(894,262)
                    .m(852,244).l(851,256).m(881,247).l(881,261),7);
            line(at(685,286).q(778,313,851,245).m(665,296).q(797,336,881,247)
                    .m(879,248).q(921,275,964,269),4);

            // 흰 띠를 파낸 벽돌 굴뚝
            c.save();
            c.translate(-16,0);
            c.scale(.89f,1,210,210);
            ink(at(161,432).l(175,96).l(246,96).l(261,430).z());
            for (int i=0;i<6;i++) {
                float y=115+i*47, l=182-i*2, r=238+i*2;
                carve(at(l,y).q(210,y+6,r,y+1).l(r+1,y+26)
                        .q(209,y+33,l-1,y+25).z());
                blade(l+6,y+33,r-l-10,1,2.1f,false);
                blade(l+7,y+40,16,0,2.8f,false);
            }
            ink(at(168,88).q(209,81,251,87).l(252,108).q(206,117,168,109).z());
            groove(at(178,95).q(210,92,241,95),4);
            groove(at(178,113).q(209,117,246,112),4);
            groove(at(172,377).l(176,270),3);
            c.restore();

            // 왼쪽 이웃집의 비스듬한 기와
            carve(at(-4,401).l(109,362).l(249,385).l(313,518).l(0,510).z());
            ink(at(-2,414).l(103,370).l(231,391).l(295,506).l(-2,514).z());
            groove(at(16,425).l(115,386).l(243,409),6);
            for (int i=0;i<7;i++) {
                float x=104+19*i;
                groove(at(x,394+i*3).q(x-29,422+i*2,x-73,442+i*2),4);
            }
            carve(at(13,455).l(245,428).l(277,452).l(245,476).l(10,489).z());
            ink(at(7,463).l(222,440).l(278,460).l(247,483).l(9,491).z());
            groove(at(32,474).l(207,455),5);
            for (int i=0;i<8;i++)
                groove(at(44+i*21,496-i*2).l(45+i*21,548-i*2),i%4==0?7:3);
            groove(at(35,489).l(198,473),4.2f);
            groove(at(24,557).l(239,525),7);
            groove(at(23,574).l(233,543),4);

            // 앞쪽 박공과 오른쪽으로 깊게 이어지는 지붕
            carve(at(148,456).l(421,277).l(657,287).l(840,445).l(613,533).z());
            ink(at(154,461).l(422,284).l(655,295).l(837,449).l(585,512).z());
            groove(at(430,296).l(652,306),6);
            for (int i=0;i<10;i++) {
                float x=457+20*i;
                float y=311+i*.9f;
                carve(at(x,y).q(x+57,y+35,x+154,y+123-i*1.3f)
                        .q(x+50,y+48,x,y+4).z());
            }
            groove(at(656,432).l(802,421),5);
            ink(at(194,455).l(405,307).l(633,449).l(631,621).l(195,621).z());
            carve(at(153,449).l(420,277).l(674,437).l(668,459)
                    .l(417,320).l(170,486).z());
            ink(at(152,451).l(417,277).l(689,440).l(678,456).l(418,307)
                    .l(166,478).z());
            groove(at(173,454).l(418,294).l(662,439),5);
            groove(at(201,470).l(418,327).l(617,449),8);
            groove(at(378,363).l(418,337).l(465,365),4);
            for (int i=0;i<8;i++) {
                float x=224+i*16, y=468-i*10;
                carve(at(x,y).l(x+2,y+36).l(x+5,y+1).z());
                x=594-i*16; y=450-i*9;
                carve(at(x,y).l(x+1,y+53).l(x+5,y+1).z());
            }

            // 둥근 창 하나와 창살. 나머지 문은 모두 닫혔다.
            hollow(416,429,56);
            dot(416,429,51);
            hollow(416,429,43);
            line(at(415,384).l(415,474).m(371,428).l(461,428),6.3f);
            line(at(389,394).l(389,465).m(442,394).l(442,465),3.8f);
            for (int i=0;i<3;i++) {
                blade(330,414+i*18,18,-2+i*2,4.5f,false);
                blade(483,414+i*18,19,2-i*2,4.3f,false);
            }
            groove(at(226,503).l(598,499),9);
            groove(at(295,516).l(535,513),4);
            for (int i=0;i<5;i++) {
                float x=251+i*14;
                groove(at(x,524).l(x,582),i==0?6:3.5f);
                groove(at(x+273,524).l(x+273,578),i==4?6:3.5f);
            }
            groove(at(334,613).l(334,524).l(500,523).l(501,612),6);
            groove(at(338,587).l(363,588).l(365,554).l(367,588)
                   .q(423,592,465,586).l(467,550).l(469,586).l(497,585),4);
            // 노렌의 온천 표식
            groove(at(395,567).c(384,574,396,579,417,579)
                    .c(438,579,446,573,436,567),4.8f);
            for (int i=0;i<3;i++) {
                float x=403+i*13;
                groove(at(x,566).c(x+7,558,x-10,553,x+2,541),4.7f);
            }
            for (int i=0;i<10;i++)
                blade(185+i*22,597+i%3*4,28,-1,3.8f,false);

            // 오른편의 벽과 처마, 마지막 기와 그림자
            carve(at(544,474).l(793,364).l(955,421).l(955,527).l(563,525).z());
            ink(at(553,479).l(795,371).l(969,431).l(973,615).l(601,617).z());
            groove(at(584,477).l(794,386).l(964,445),6.2f);
            groove(at(602,493).l(794,410).l(954,467),9);
            groove(at(620,491).l(793,426).l(958,485),4.2f);
            for (int i=0;i<6;i++) {
                blade(640+i*20,483-i*8,30,-1,4,false);
                blade(810+i*20,440+i*7,31,0,3.5f,false);
            }
            groove(at(637,512).l(948,499),7);
            groove(at(663,587).l(663,531).l(839,522).l(839,580),6);
            for (int i=0;i<6;i++)
                groove(at(677,540+i*9).l(826,533+i*9),3.2f);
            line(at(750,528).l(750,584),9);
            groove(at(869,525).l(869,574).m(880,523).l(880,573)
                    .m(917,522).l(917,569),4.5f);
            groove(at(572,601).l(943,567),7);
            for (int i=0;i<12;i++) {
                float x=608+i*30;
                blade(x,609-i*2.6f,19,-2,5,false);
            }
            weather(321,2100);
            c.restore();
        }

        /** 둘째 풍경. 아치의 아래 절반은 잔물결로 깎아 낸다. */
        void bridge() {
            c.save();
            c.clipRect(22,21,938,618);
            skies(47,183,12, 198,58,17, 145,65,8, 260,85,15, 376,49,10,
                    559,64,13, 742,42,8, 634,199,14, 100,236,10, 364,132,7);
            star(324,168,17);
            star(914,39,14);

            // 왼쪽 먼 강둑과 떠 있는 가는 구름
            ink(at(12,241).l(52,256).l(61,253).l(116,269).l(160,269)
                    .q(221,279,299,280).l(10,281).z());
            bar(37,225,67,273);
            bar(66,243,85,269);
            bar(114,249,143,280);
            bar(157,257,175,279);
            gap(42,233,61,238);
            gap(42,246,61,251);
            line(at(61,233).l(61,213),4);
            blade(144,108,118,1,7,true);
            blade(167,121,58,-2,4,true);
            blade(302,260,189,2,6,true);
            blade(587,232,113,1,7,true);

            // 길과 난간, 받침
            bar(12,299,895,451);
            line(at(13,284).q(462,282,891,285),7);
            for (int x=31;x<890;x+=26)
                line(at(x,285).l(x,302),5);
            for (int x=51;x<890;x+=260) {
                bar(x-8,274,x+8,307);
                bar(x-12,270,x+12,277);
            }
            groove(at(22,307).q(448,309,885,307),6);
            groove(at(34,318).l(815,318),3.5f);

            // 같은 원의 위는 돌, 아래는 물
            bar(12,453,913,603);
            for (int i=0;i<3;i++) {
                float center=181+260*i;
                hollow(center,450,105);
                pen(p,VOID,5.2f);
                c.drawArc(center-123,327,center+123,573,187,166,false,p);
                for (int k=0;k<13;k++) {
                    double theta=Math.PI*(k+1)/14;
                    float dx=(float)Math.cos(theta),dy=(float)Math.sin(theta);
                    groove(at(center+111*dx,450-111*dy)
                            .l(center+123*dx,450-123*dy),3.2f);
                }
                carve(at(center-9,323).l(center+9,323).l(center+6,339)
                        .l(center-6,339).z());
                blade(center-95,445,88,0,4,true);
                blade(center+8,446,96,0,4.2f,true);
                blade(center-63,461,85,-2,4.5f,true);
                blade(center+37,458,45,-1,3.8f,true);
                blade(center-16,482,51,-2,5.5f,true);

                pen(p,VOID,5);
                c.drawArc(center-122,329,center+122,569,30,119,false,p);
                blade(center-138,477,49,0,6,false);
                blade(center+95,486,58,-1,9,false);
                blade(center-129,507,55,2,7,false);
                blade(center+73,516,64,-1,8,false);
                blade(center-105,530,79,1,5.5f,false);
                blade(center+39,545,78,0,5,false);
                blade(center-94,556,69,-1,6,false);
                blade(center-57,565,114,-3,5.2f,false);
                blade(center-74,546,48,-1,6,true);
                blade(center+53,533,34,-2,4,true);
            }
            for (int i=0;i<4;i++) {
                int x=51+260*i;
                groove(at(x-14,360).l(x+16,360).m(x-12,376).l(x+4,376)
                        .m(x-8,393).l(x+8,393),4);
                bar(x-32,424,x+32,449);
                gap(x-24,431,x+24,437);
                bar(x-33,452,x+32,469);
                blade(x-54,457,108,0,5,false);
                blade(x-47,471,79,-.5f,4,true);
            }
            for (int i=0;i<14;i++) {
                float x=15+i*66;
                blade(x,573+i%3*7,73+i%5*9,-3,5+i%4,false);
                blade(x-18,590+i%3*3,42+i%4*12,-1,6,false);
                blade(x+13,611-i%4,32+i%3*19,0,4+i%4,true);
            }
            for (int i=0;i<7;i++) {
                float x=25+i*131;
                blade(x,566+i%3*4,73+i*5,0,6.5f,false);
                blade(x-21,600-i%3*2,108+i*4,2,6,false);
            }

            // 다리 오른쪽, 굽은 나무 끝에서 강물에 닿는 버들가지
            ink(at(839,443).q(890,417,888,346)
                    .c(881,269,933,190,910,125)
                    .q(897,72,814,61)
                    .c(770,56,723,37,642,54)
                    .q(693,24,788,41)
                    .q(888,51,916,94)
                    .q(940,113,952,78)
                    .l(953,197).q(915,239,928,301)
                    .q(910,402,958,425).l(953,458).l(824,457).z());
            line(at(931,128).q(928,70,854,40),7);
            line(at(910,259).q(865,211,782,260),9);
            line(at(899,270).q(862,247,833,256),6);
            groove(at(867,434).q(909,380,900,306).m(909,282)
                    .q(938,193,925,128),6);
            groove(at(907,378).q(897,430,879,438),4);
            twig(658,50,62,25,4);
            twig(697,42,61,23,4);
            twig(736,46,71,27,5);
            twig(777,51,76,28,5);
            twig(805,57,61,22,4);
            twig(834,59,43,19,3);
            twig(790,256,115,17,6);
            twig(821,242,173,18,9);
            twig(849,237,188,21,9);
            twig(876,239,196,25,10);
            twig(901,251,176,19,8);
            for (int i=0;i<7;i++)
                blade(834+i%3*19,463+i*12,98-i%4*12,2,7,true);
            blade(835,469,96,0,5,false);
            blade(861,490,66,1,5,false);
            blade(825,516,94,-1,7,false);
            weather(7594,2000);
            c.restore();
        }

        private void twig(float x,float y,float length,float bend,int count) {
            line(at(x,y).q(x-bend,y+length*.45f,x-bend*.42f,y+length),3.5f);
            for (int i=0;i<count;i++) {
                float t=(i+.8f)/count;
                float px=x-bend*(2*t*(1-t)+.42f*t*t);
                float py=y+length*(.9f*t+.1f*t*t);
                float lean=(i%2==0?-1:1)*(11+i%3*3);
                float tip=21+i%4*6;
                ink(at(px,py).q(px+lean*1.5f,py+10,px+lean,py+tip)
                        .q(px+lean*.46f,py+tip*.43f,px,py).z());
            }
        }

        /** 첫 꿈. 부챗살 방향으로 긴 홈을 파고 몸통만 짧은 비늘로 채운다. */
        void carp() {
            c.save();
            // 펼친 꼬리
            ink(at(342,205).c(286,231,252,138,177,126)
                    .q(130,118,91,90).q(92,136,129,174)
                    .q(95,168,78,156).q(84,203,121,231)
                    .q(97,241,81,254).q(102,272,130,279)
                    .q(95,320,95,350).q(130,351,171,333)
                    .q(144,364,141,392).q(181,389,221,352)
                    .q(220,375,208,392).c(283,362,283,286,349,270).z());
            carve(at(117,126).c(200,183,236,217,311,226)
                    .c(238,226,170,194,117,126).z());
            carve(at(123,190).q(226,232,293,234).q(202,247,123,190).z());
            carve(at(107,252).q(213,250,305,245).q(219,263,107,252).z());
            carve(at(115,331).q(216,259,310,252).q(222,277,115,331).z());
            carve(at(168,372).q(257,272,319,259).q(249,290,168,372).z());
            carve(at(230,359).q(273,289,313,269).q(291,286,230,359).z());
            groove(at(148,183).q(187,208,215,215),4);
            groove(at(144,291).q(180,275,205,271),4);
            groove(at(168,324).q(200,300,224,291),4);

            // 등지느러미
            ink(at(338,193).q(372,157,372,103).q(387,111,396,101)
                    .q(411,87,411,75).q(442,88,466,59)
                    .q(489,61,508,41).q(575,62,625,136)
                    .l(484,148).z());
            for (int i=0;i<6;i++) {
                float x=391+i*24, y=115-i*10;
                carve(at(x,y).q(x+8,y+8,x+19+i*4,y+49)
                        .q(x+23+i*4,y+29,x,y).z());
            }

            // 아래쪽 지느러미
            ink(at(365,287).q(376,329,351,373).q(418,368,457,318).z());
            carve(at(376,352).l(416,311).l(401,313).z());
            ink(at(511,311).q(483,373,437,405).q(504,401,555,377)
                    .q(602,359,607,307).z());
            carve(at(475,390).q(541,355,552,325).q(555,350,475,390).z());
            carve(at(504,386).q(568,350,571,323).q(583,354,504,386).z());

            // 몸통, 두툼한 입술
            ink(at(298,221).c(368,200,395,108,507,107)
                    .c(603,105,704,123,749,191)
                    .q(758,204,775,206).q(793,211,772,224)
                    .q(787,232,768,241).q(753,245,745,261)
                    .c(674,359,512,376,411,319)
                    .c(372,297,342,262,295,256).z());
            carve(at(341,211).c(394,151,449,94,562,111)
                    .c(447,102,419,186,341,211).z());
            carve(at(371,286).q(476,355,574,340)
                    .q(500,369,371,286).z());
            carve(at(572,332).q(622,328,688,303)
                    .q(625,340,572,332).z());
            for (int k=0;k<5;k++) {
                int count=k==0 ? 4 : k==1 ? 5 : k==2 ? 6 : k==3 ? 5 : 3;
                for (int i=0;i<count;i++) {
                    float x=(k==0 ? 461 : k==1 ? 411 : k==2 ? 364 : k==3 ? 397 : 440)+i*44;
                    float y=158+35*k+(i%2)*1.7f-(k==2 ? i : 0);
                    float d=17+(i+k)%3;
                    groove(at(x,y-15).q(x-d*1.9f,y,x,y+16),5.5f);
                    if ((i+k)%3==0)
                        carve(at(x-10,y-4).q(x+1,y,x+8,y-5)
                                .q(x+6,y+8,x-10,y-4).z());
                }
            }
            // 얼굴과 아가미
            carve(at(649,145).c(579,196,589,272,654,293)
                    .c(602,252,614,192,649,145).z());
            carve(at(653,161).q(602,221,651,270).q(619,226,653,161).z());
            carve(at(723,164).q(669,135,599,129).q(665,132,723,164).z());
            hollow(690,200,28);
            dot(695,200,16.7f);
            hollow(701,194,5);
            carve(at(779,223).q(749,226,726,217).q(747,235,779,223).z());
            groove(at(689,253).q(707,262,726,250),4.5f);
            hollow(665,246,3.6f);
            hollow(672,256,3.1f);
            hollow(661,261,2.6f);

            // 가까운 가슴지느러미의 윤곽은 비늘보다 앞으로
            Curve fin=at(596,258).q(561,243,507,272)
                    .q(519,280,495,308).q(549,330,598,271);
            ink(fin);
            groove(fin,6);
            carve(at(576,260).q(554,256,524,278).q(544,272,576,260).z());
            carve(at(580,266).q(555,268,517,298).q(536,292,580,266).z());
            carve(at(576,276).q(552,294,525,304).q(545,308,576,276).z());

            // 맨 앞의 기포 세 개
            bubble(818,216,11,6.5f);
            bubble(848,175,18,8);
            bubble(874,118,26,9);
            weather(1300,1600);
            c.restore();
        }

        private void bubble(float x,float y,float r,float stroke) {
            pen(p,INK,stroke);
            c.drawCircle(x,y,r,p);
            if (r>=18) {
                pen(p,INK,3.3f);
                c.drawArc(x-r*.54f,y-r*.54f,x+r*.54f,y+r*.54f,202,52,false,p);
            }
        }

        /** 둘째 꿈. 초승달 위쪽 뿔에 묶인 실의 끝에 편지 한 통이 매달린다. */
        void moon() {
            c.save();
            ink(at(472,63).c(623,-21,793,71,797,211)
                    .c(801,357,612,465,462,350)
                    .c(593,394,715,312,714,211)
                    .c(713,102,592,31,472,63).z());
            carve(at(556,40).c(681,29,779,108,782,195)
                    .c(760,108,672,44,556,40).z());
            carve(at(774,243).q(763,338,623,382).q(749,334,774,243).z());
            carve(at(690,308).q(725,265,724,219).q(738,264,690,308).z());
            carve(at(703,134).q(723,154,722,190).q(719,156,703,134).z());
            for (int i=0;i<5;i++) {
                float x=737+i*8, y=201+i*7;
                carve(at(x,y).l(x+2,y-11).l(x+5,y-2).l(x+2,y+9).z());
            }
            // 휜 실과 매듭
            line(at(500,55).c(438,28,357,53,351,98)
                    .c(345,145,411,128,387,98)
                    .c(359,64,324,136,382,175),6);
            ink(at(493,51).q(464,33,450,53).q(467,51,485,64).z());
            c.save();
            c.translate(103,-35);
            line(at(279,210).c(235,196,291,165,280,210)
                    .c(298,174,330,210,279,210),5);
            // 176 × 103의 편지, 들뜬 모서리
            ink(at(106,247).l(281,206).l(305,309).l(131,351).z());
            groove(at(118,253).l(215,294).l(275,219),8);
            groove(at(139,338).l(181,281).m(239,268).l(292,302),7);
            blade(50,276,43,-10,7,true);
            blade(57,298,41,-9,5,true);
            c.restore();
            // 안쪽 빈 하늘에 남은 빛
            star(560,190,35);
            skies(498,259,13, 622,243,14, 477,160,9, 435,191,14, 829,132,18);
            blade(810,206,65,-8,7,true);
            blade(813,230,39,2,5,true);
            weather(334,1000);
            c.restore();
        }
    }
}
