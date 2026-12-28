package studio.app;

import android.app.Activity;
import android.content.Context;
import android.graphics.Bitmap;
import android.graphics.Canvas;
import android.graphics.Color;
import android.graphics.Insets;
import android.graphics.Paint;
import android.graphics.Path;
import android.graphics.RectF;
import android.graphics.Typeface;
import android.os.Bundle;
import android.util.TypedValue;
import android.view.Gravity;
import android.view.MotionEvent;
import android.view.ViewConfiguration;
import android.view.View;
import android.view.WindowInsets;
import android.view.WindowInsetsController;
import android.widget.Button;
import android.widget.FrameLayout;
import android.widget.RadioButton;
import android.widget.TextView;
import android.window.OnBackInvokedCallback;
import android.window.OnBackInvokedDispatcher;
import java.util.Random;

/** Two impressions on a 15 × 10 cm postcard. All coordinates in the plate drawings use 720 × 480. */
public class MainActivity extends Activity {
    private static final int NIGHT = 0xff16244a, TYPE = 0xff172141;
    private static final int BLUE = 0xff254697, RED = 0xffc53921, SHEET = 0xfffaf8f1;
    private static final int PALE_BLUE = 0xffedf2ff, PALE_RED = 0xffffeee5;
    private static final int RULE = 0xffcecdc4, WHITE = 0xfffffef9;
    private static final String[][] OPTIONS = {
        {"목욕탕 문 닫을 즈음", "막차가 건너간 자리"},
        {"옥상 붕어", "배달 가는 달"},
        {"왼쪽", "오른쪽"}
    };
    private final int[] picks = {0, 0, 1};
    private boolean handingOver;
    private Stage stage;
    private final OnBackInvokedCallback returnToPress = () -> present(false);

    @Override public void onCreate(Bundle saved) {
        super.onCreate(saved);
        if (saved != null) {
            for (int i = 0; i < 3; i++) picks[i] = saved.getInt("block" + i, picks[i]);
            handingOver = saved.getBoolean("proof");
        }
        getWindow().setNavigationBarContrastEnforced(false);
        stage = new Stage(this);
        setContentView(stage);
        WindowInsetsController controls = getWindow().getInsetsController();
        if (controls != null) {
            controls.setSystemBarsAppearance(WindowInsetsController.APPEARANCE_LIGHT_NAVIGATION_BARS,
                WindowInsetsController.APPEARANCE_LIGHT_NAVIGATION_BARS |
                WindowInsetsController.APPEARANCE_LIGHT_STATUS_BARS);
        }
        if (handingOver) listenForBack();
        stage.refresh();
    }

    private void listenForBack() {
        getOnBackInvokedDispatcher().registerOnBackInvokedCallback(
                OnBackInvokedDispatcher.PRIORITY_DEFAULT, returnToPress);
    }

    @Override protected void onSaveInstanceState(Bundle out) {
        for (int i = 0; i < 3; i++) out.putInt("block" + i, picks[i]);
        out.putBoolean("proof", handingOver);
        super.onSaveInstanceState(out);
    }

    // Some Activity hosts still dispatch this compatibility callback directly.
    @SuppressWarnings("deprecation")
    @Override public void onBackPressed() {
        if (handingOver) present(false);
        else super.onBackPressed();
    }

    @Override protected void onDestroy() {
        if (handingOver) getOnBackInvokedDispatcher().unregisterOnBackInvokedCallback(returnToPress);
        super.onDestroy();
    }

    private void present(boolean show) {
        if (handingOver == show) return;
        handingOver = show;
        if (show) listenForBack();
        else getOnBackInvokedDispatcher().unregisterOnBackInvokedCallback(returnToPress);
        stage.refresh();
        stage.title.sendAccessibilityEvent(android.view.accessibility.AccessibilityEvent.TYPE_WINDOW_STATE_CHANGED);
    }

    private static float bound(float a) { return Math.min(1f, Math.max(0f, a)); }

    private static final class Cut extends Path {
        Cut(float... pts) {
            moveTo(pts[0], pts[1]);
            for (int i = 2; i < pts.length; i += 2) lineTo(pts[i], pts[i + 1]);
        }
        Cut l(float x, float y) { lineTo(x,y); return this; }
        Cut q(float x1, float y1, float x2, float y2) {
            quadTo(x1, y1, x2, y2); return this;
        }
        Cut c(float x1, float y1, float x2, float y2, float x3, float y3) {
            cubicTo(x1, y1, x2, y2, x3, y3); return this;
        }
        Cut z() { close(); return this; }
    }

    /** The same simple drawing primitives are used on paper and in the small plate keys. */
    private static class Pen {
        final Canvas canvas;
        final Paint brush = new Paint(Paint.ANTI_ALIAS_FLAG);
        int ink, ground;
        Pen(Canvas c, int ink, int ground) {
            canvas = c; this.ink = ink; this.ground = ground;
            brush.setStrokeCap(Paint.Cap.ROUND);
            brush.setStrokeJoin(Paint.Join.ROUND);
        }
        void path(int color, float width, Path p) {
            brush.setStyle(width > 0 ? Paint.Style.STROKE : Paint.Style.FILL);
            brush.setColor(color);
            if (width > 0) brush.setStrokeWidth(width);
            canvas.drawPath(p, brush);
        }
        void fill(Path p) { path(ink, 0, p); }
        void remove(Path p) { path(ground, 0, p); }
        void draw(float width, Path p) { path(ink, width, p); }
        void cut(float width, Path p) { path(ground, width, p); }
        void line(float width, float... v) { draw(width, new Cut(v)); }
        void score(float width, float... v) { cut(width, new Cut(v)); }
        void solid(int color) {
            brush.setStyle(Paint.Style.FILL);
            brush.setColor(color);
        }
        void block(float x, float y, float r, float b) {
            solid(ink); canvas.drawRect(x,y,r,b,brush);
        }
        void dot(float x, float y, float radius) {
            solid(ink); canvas.drawCircle(x,y,radius,brush);
        }
        void hole(float x, float y, float radius) {
            solid(ground); canvas.drawCircle(x,y,radius,brush);
        }
        void ring(float x, float y, float radius, float weight) {
            solid(ink); brush.setStyle(Paint.Style.STROKE);
            brush.setStrokeWidth(weight); canvas.drawCircle(x,y,radius,brush);
        }
        void star(float x, float y, float r) {
            fill(new Cut(x,y-r).q(x+1,y-1,x+r*.79f,y).q(x+1,y+1,x,y+r)
                    .q(x-1,y+1,x-r*.79f,y).q(x-1,y-1,x,y-r));
        }
        void arrow(float cx, float cy, float len, float stroke, boolean right) {
            float d = right ? len / 2 : -len / 2;
            line(stroke, cx-d,cy, cx+d,cy);
            line(stroke, cx+d*.28f,cy-len*.31f, cx+d,cy, cx+d*.28f,cy+len*.31f);
        }
    }

    /** Ink is white in a mask. A carved line removes only the current impression. */
    private static final class Block extends Pen {
        final Random grain = new Random(791);
        Block(Canvas c) { super(c, Color.WHITE, Color.BLACK); }

        void sky() {
            star(46,108,10);  star(214,66,14); star(416,42,8);
            star(661,180,10); star(299,215,11); star(575,50,8);
            dot(43,170,3); dot(61,190,2.5f); dot(257,39,3);
            dot(325,65,2); dot(465,54,3); dot(192,123,2.5f);
            dot(614,158,2.7f); dot(681,121,2.5f); dot(318,130,3);
            dot(276,187,2.5f); dot(228,218,3); dot(568,198,2.5f);
        }

        void chimney() {
            fill(new Cut(70,105, 117,105, 127,311, 61,311).z());
            for (int i=0;i<4;i++) {
                float y=132+46*i, x=68-i*2.3f;
                remove(new Cut(x,y).q(94,y+4,187-x,y-1).l(188-x,y+18)
                        .q(94,y+22,x-1,y+18).z());
                score(1.6f,x+9,y+24,108,y+23);
            }
            fill(new Cut(60,102, 125,101, 124,117, 63,118).z());
            score(3,69,112,115,111);
            score(2.7f,76,123,69,277);
            for (int y=121; y<270; y+=46) {
                score(2,99,y,99,y+6); score(1.6f,94,y+7,111,y+7);
            }
            fill(new Cut(94,96).c(78,82,46,102,29,79)
                    .c(51,91,77,70,94,96));
            fill(new Cut(83,80).c(67,72,50,85,37,73)
                    .c(52,77,68,64,83,80));
        }

        void shutters(float x, float y, int count, float width, float height) {
            for (int i=0; i<count; i++) {
                float a=x+i*(width+8);
                score(2.4f,a,y+height,a,y,a+width,y,a+width,y+height);
                for (float t=a+6; t<a+width-2; t+=6)
                    score(1.4f,t,y+5,t,y+height-1);
                score(2.8f,a-2,y+height+2,a+width+2,y+height+2);
            }
        }

        void gable(float x, float y, float w, float h, int tiles) {
            float l=x-w/2, r=x+w/2;
            cut(9,new Cut(l,y+h,x,y,r,y+h));
            fill(new Cut(l,y+h,x,y,r,y+h,r-13,y+h+7,r-13,445,l+13,445,l+13,y+h+7));
            score(3.4f,l+12,y+h+3,x,y+10,r-12,y+h+3);
            for (int i=1;i<tiles;i++) {
                float t=(float)i/tiles, a=w*.5f*t, b=y+h*t;
                score(2.2f,x-a+1,b+3,x-a+2,b+8);
                score(2.2f,x+a-2,b+3,x+a-1,b+8);
            }
        }

        void bath() {
            sky(); chimney();
            // A TV aerial and winding lines between the evening roofs.
            line(4,245,281,245,218); line(4,221,230,277,218);
            line(3,224,222,228,236); line(3,237,220,241,234);
            line(3,253,215,257,230); line(3,268,214,272,226);
            fill(new Cut(639,171,646,171,654,318,638,318));
            line(5,612,188,673,188); line(4,621,209,662,209);
            for (int i=620;i<=664;i+=22) { line(4,i,187,i,178); dot(i,178,4.5f); }
            draw(3.3f,new Cut(29,227).q(194,285,295,248).q(482,287,620,178)
                    .q(663,197,691,174));
            draw(2.5f,new Cut(116,210).q(379,328,664,178).q(681,187,691,199));
            // The street behind the bath.
            fill(new Cut(28,308,53,308,53,270,94,270,94,279,206,275,
                    206,265,264,265,264,310,440,310,440,278,472,277,
                    472,252,524,252,524,264,575,264,575,287,660,287,660,266,692,266,692,448,28,448));
            line(6,47,268,103,268); line(5,474,249,529,249);
            block(490,229,508,250); block(662,248,673,268);
            score(2.5f,170,286,246,286); score(3,453,284,528,284);
            shutters(174,294,2,28,22);
            gable(582,247,245,68,12); shutters(548,316,3,33,39);
            score(3,566,283,602,283); score(2.5f,566,290,602,290);
            gable(113,272,185,54,8);
            shutters(61,333,3,31,43);
            score(2.8f,96,306,132,306); score(2,96,313,132,313);
            // Front elevation. There is one round, illuminated window.
            gable(353,227,366,85,17);
            score(3.5f,202,317,282,317); score(3.5f,423,317,501,317);
            score(2.8f,211,323,211,432); score(2.2f,490,323,490,423);
            for (int i=0;i<3;i++) {
                float x=329+i*23;
                cut(4.5f,new Cut(x,283).c(x-16,272,x+11,267,x,256));
            }
            cut(4,new Cut(317,284).q(351,300,388,284));
            hole(353,357,44); dot(353,357,40); hole(353,357,33);
            line(4.2f,353,323,353,391); line(4.2f,320,357,386,357);
            for (int i=0; i<16; i++) {
                double theta=i*Math.PI/8;
                float x=(float)Math.sin(theta), y=(float)Math.cos(theta), length=i%2==0?61:56;
                score(2.8f,353+x*49,357+y*49,353+x*length,357+y*length);
            }
            shutters(231,340,1,44,61); shutters(433,340,1,42,61);
            score(3,229,368,277,368); score(3,431,368,477,368);
            for (int i=0;i<3;i++) score(2,304-i*8,422+7*i,402+i*8,422+7*i);
            // Nearest tiled roofs, cut through with streaks of paper.
            fill(new Cut(28,398,167,361,271,418,271,451,28,451));
            score(6,31,392,167,356,277,417);
            score(3,33,402,166,368,259,419);
            score(7,445,409,582,348,689,382);
            score(3,451,418,583,361,689,394);
            for (int i=0;i<12;i++) {
                float x=54+i*15;
                float y=x<166?412-(x-54)*.25f:384+(x-166)*.56f;
                score(2.5f,x,y,x-15,y+20);
                float a=486+i*16;
                float b=a<582?410-(a-486)*.43f:369+(a-582)*.30f;
                score(2.4f,a,b,a+13,b+17);
            }
            for (int i=0;i<41;i++) {
                int x=32+grain.nextInt(627), y=439+grain.nextInt(10);
                score(grain.nextBoolean()?1.4f:2,x,y,x+4+grain.nextInt(17),y-1);
            }
        }

        void willowShoot(float x, float y, float xEnd, float yEnd, int leaves) {
            float a=x, b=y;
            for (int i=1;i<=leaves;i++) {
                float t=(float)i/leaves;
                float u=x+(xEnd-x)*t-6*(float)Math.sin(t*Math.PI*2);
                float v=y+(yEnd-y)*t;
                line(2.6f,a,b,u,v);
                float dx=i%2==0?1:-1;
                fill(new Cut(a,b).q(a+dx*13,b+7,a+dx*9,b+22).q(a+dx*3,b+17,a,b));
                a=u; b=v;
            }
        }

        void willow() {
            fill(new Cut(674,341).c(694,253,673,170,629,149)
                    .q(664,152,682,196).q(682,143,658,103)
                    .q(694,120,692,208).l(692,342).z());
            draw(7,new Cut(685,173).c(665,103,624,116,612,150));
            draw(6,new Cut(686,199).q(645,137,608,180));
            cut(2.7f,new Cut(686,317).q(693,193,667,166));
            willowShoot(614,146,605,209,4);
            willowShoot(628,129,620,263,7);
            willowShoot(643,125,634,333,11);
            willowShoot(660,128,653,271,8);
            willowShoot(675,143,662,341,11);
            score(3,619,346,650,346); score(2,652,353,685,353);
        }

        void bridge() {
            sky();
            star(542,79,9);
            // Masonry and its reflection share the same three circular openings.
            block(27,228,692,447);
            score(3,28,238,691,238); score(3,28,246,691,246);
            for (int x=47;x<690;x+=47) score(2.2f,x,231,x-1,236);
            for (int cx=133;cx<=533;cx+=200) {
                hole(cx,339,90); dot(cx,339,86); hole(cx,339,72);
                for (int a=1;a<16;a++) {
                    float x=(float)Math.cos(a*Math.PI/16), y=(float)Math.sin(a*Math.PI/16);
                    score(2.3f,cx+75*x,339-75*y,cx+x*85,339-85*y);
                }
            }
            for (int x=33;x<=633;x+=200) {
                score(3,x-5,260,x+12,260);
                score(3,x-6,268,x+11,268);
                score(2.5f,x-3,277,x-3,320);
                score(3,x-10,322,x+12,322);
                score(3,x-12,329,x+14,329);
            }
            // Wavering water and broken ink in the reflection.
            for (int i=0;i<84;i++) {
                int x=28+grain.nextInt(648), y=342+grain.nextInt(101);
                float dx=8+grain.nextInt(34);
                score(1.6f+(i%4)*.6f,x,y,x+dx,y-grain.nextInt(2));
            }
            for (int y=427;y<448;y+=6)
                for (int x=29;x<690;x+=40+grain.nextInt(29))
                    score(2.4f+(y-424)*.09f,x,y,x+20+grain.nextInt(31),y);
            score(3,28,339,692,339); score(3,29,346,692,346);
            // Narrow horizontal ripples cross only the reflected halves of the arches.
            for (int cx=133;cx<=533;cx+=200) {
                line(3.6f,cx-67,340,cx-21,340);
                line(2.4f,cx-15,343,cx+15,343);
                line(3.2f,cx+22,340,cx+65,340);
                for(int i=0;i<9;i++) {
                    float x=cx-51+grain.nextInt(80),y=353+grain.nextInt(43);
                    line(i%2==0?2.7f:1.8f,x,y,x+9+grain.nextInt(19),y);
                }
                line(3,cx-26,402,cx+5,402);
            }
            // One low lamp on the near bank leaves both directions of travel clear.
            line(5,29,212,689,212);
            for (int x=34;x<675;x+=20) line(3.5f,x,212,x,230);
            for (int x=33;x<=633;x+=100) {
                block(x-6,206,x+6,229); line(4,x-7,206,x+7,206);
            }
            block(40,167,47,229);
            fill(new Cut(34,166,29,142,58,142,53,166));
            remove(new Cut(38,159,36,147,51,147,49,159));
            fill(new Cut(25,142,44,126,62,142));
            dot(44,127,3.7f);
            block(37,166,50,171);
            willow();
        }

        void goldfish() {
            // The caudal fin is one scalloped fan, splayed across the chimney.
            fill(new Cut(250,140).c(191,131,201,80,95,48)
                    .q(101,60,89,76).q(101,89,89,104)
                    .q(103,113,96,131).q(116,154,97,177)
                    .q(104,192,92,205).q(101,222,92,240)
                    .q(102,250,96,265)
                    .c(184,245,193,197,252,179).z());
            for (int i=0;i<=10;i++) {
                float v=(i-5)/5f, x=110+Math.abs(i-5)*1.2f;
                float y=156+v*90;
                cut(i%2==0?3.8f:2.5f,new Cut(220,158+v*22)
                        .c(180,159+v*31,159,158+v*74,x,y));
            }
            // Dorsal and ventral fins.
            fill(new Cut(249,140).q(284,114,280,76).q(316,80,340,43)
                    .q(389,30,446,88).l(310,146).z());
            for(int i=0;i<8;i++) {
                float x=291+i*15, y=(i<4?88-i*10:45+(i-4)*6);
                cut(3,new Cut(x,y).q(x+2,y+20,x+27,y+36));
            }
            fill(new Cut(280,179).q(291,226,254,252).q(340,265,360,210).z());
            cut(3.5f,new Cut(285,242).q(313,229,322,215));
            cut(3,new Cut(306,242).q(326,234,333,220));
            fill(new Cut(380,208).q(404,261,370,283).q(439,291,461,219).z());
            cut(3.5f,new Cut(400,273).q(419,255,418,233));
            cut(3,new Cut(416,271).q(431,251,432,234));
            // A rounded carp with a short, upturned mouth.
            Cut body=new Cut(223,132).c(292,133,311,74,402,73)
                    .c(479,69,523,100,552,135).q(563,135,570,144)
                    .q(567,154,551,161).q(567,161,566,170)
                    .c(549,205,499,239,432,244)
                    .c(329,253,291,183,219,183)
                    .q(209,160,223,132).z();
            cut(7,body); fill(body);
            cut(4.5f,new Cut(249,148).c(309,139,325,89,411,88));
            cut(3.7f,new Cut(247,169).c(309,178,333,228,402,229));
            // Overlapping rows of rounded scales.
            for (int i=0;i<7;i++) {
                float x=263+i*31, edge=21+Math.min(3,i)*11;
                for (int j=-3;j<=3;j++) {
                    float y=157+j*25+(i%2==0?0:12.5f);
                    if (Math.abs(y-157)>edge-10 || (x>=384 && y>175)) continue;
                    cut(3.6f,new Cut(x+12,y-9).c(x-3,y-7,x-3,y+7,x+12,y+9));
                    if ((i+j)%3==0) cut(2.2f,new Cut(x+17,y-5).q(x+10,y,x+17,y+5));
                }
            }
            cut(5,new Cut(469,103).c(443,134,456,194,493,207));
            cut(3,new Cut(477,123).q(468,154,485,172));
            Cut fin=new Cut(450,172).q(390,157,346,201)
                    .q(389,229,439,192);
            fill(fin); cut(4,fin);
            cut(3,new Cut(372,201).q(404,181,431,181));
            cut(2.6f,new Cut(392,205).q(416,191,431,190));
            hole(507,135,18); dot(508,135,11); hole(512,131,3.8f);
            cut(4,new Cut(535,158).q(541,163,553,161));
            line(3,531,126,531,126.5f);
            // Three bubbles, with the smallest nearest the mouth.
            ring(589,129,7,4.4f);
            ring(610,86,11,5.4f);
            ring(657,49,16,6.4f);
        }

        void letterMoon() {
            fill(new Cut(493,35).c(583,72,603,183,512,230)
                    .c(445,266,372,225,349,156)
                    .c(389,210,462,218,506,173)
                    .c(544,132,540,76,493,35));
            cut(3.4f,new Cut(526,73).c(576,142,538,216,471,229));
            cut(2.7f,new Cut(455,231).q(423,233,398,213));
            for (int i=0;i<9;i++) {
                float t=i*.136f+.14f;
                float x=452+92*(float)Math.cos(t), y=132+88*(float)Math.sin(t);
                score(2.3f,x-5,y-2,x+2,y+2);
            }
            // Thread secured to the trailing horn, in one loose travelling loop.
            draw(3.9f,new Cut(351,158).c(309,199,234,165,262,137)
                    .c(293,108,303,188,235,158)
                    .q(217,134,203,149));
            dot(354,160,5);
            canvas.save();
            canvas.translate(15,-24);
            canvas.save();
            canvas.rotate(-16,188,173);
            fill(new Cut(78,173,188,173,188,242,78,242).z());
            score(4,84,180,133,214,182,180);
            score(3.6f,85,236,118,208); score(3.6f,181,236,149,208);
            cut(2.2f,new Cut(107,234,158,234));
            canvas.restore();
            draw(3.4f,new Cut(189,174).q(162,163,169,155).q(178,149,189,174)
                    .q(183,143,195,149).q(204,158,189,174));
            line(3,53,188,101,176); line(4,38,177,68,169);
            line(2.7f,53,156,91,150);
            canvas.restore();
        }
    }

    /** Fixed ink masks avoid geometric drift between previews, handoff and a mirrored pair. */
    private static final class Press {
        static final int W=1080, H=720;
        static final int STOCK=0xfffff2d7, INDIGO=0xff214294, VERMILION=0xffe64425, OVERLAP=0xff561451;
        final byte[][] plates = new byte[4][];
        final int[] pixels = new int[W*H];
        final Bitmap result = Bitmap.createBitmap(W,H,Bitmap.Config.ARGB_8888);
        int printed = -1;

        private byte[] impression(int plate) {
            if (plates[plate] != null) return plates[plate];
            Bitmap sheet=Bitmap.createBitmap(W,H,Bitmap.Config.ARGB_8888);
            Canvas c=new Canvas(sheet);
            c.drawColor(Color.BLACK);
            c.scale(W/720f,H/480f);
            Block b=new Block(c);
            switch (plate) {
                case 0: b.bath(); break;
                case 1: b.bridge(); break;
                case 2: b.goldfish(); break;
                case 3: b.letterMoon(); break;
            }
            sheet.getPixels(pixels,0,W,0,0,W,H);
            sheet.recycle();
            byte[] alpha=new byte[W*H];
            for (int i=0;i<alpha.length;i++) alpha[i]=(byte)pixels[i];
            return plates[plate]=alpha;
        }

        private static int mix(int a,int b,int t) {
            if (t==0) return a;
            if (t==255) return b;
            int r=((a>>16 & 255)*(255-t)+(b>>16 & 255)*t)/255;
            int g=((a>>8 & 255)*(255-t)+(b>>8 & 255)*t)/255;
            int f=((a & 255)*(255-t)+(b & 255)*t)/255;
            return 0xff000000 | r<<16 | g<<8 | f;
        }

        private static int shade(int rgb, int n) {
            return Color.rgb(Math.max(0,Math.min(255,(rgb>>16 & 255)+n)),
                             Math.max(0,Math.min(255,(rgb>>8 & 255)+n)),
                             Math.max(0,Math.min(255,(rgb & 255)+n)));
        }

        void compose(int scene, int dream, int direction) {
            int key=scene*4+dream*2+direction;
            if (key==printed) return;
            byte[] first=impression(scene), second=impression(dream+2);
            int seed=74138;
            for (int y=0;y<H;y++) {
                int row=W*y;
                for (int x=0;x<W;x++) {
                    int pos=row+x;
                    int a=first[pos] & 255;
                    int b=second[row + (direction==1 ? x : W-1-x)] & 255;
                    int both=mix(mix(STOCK,INDIGO,a),mix(VERMILION,OVERLAP,a),b);
                    // The paper tooth is anchored on the sheet, independent of the plates.
                    seed=seed*1664525+1013904223;
                    int tooth=(seed>>>24)-128;
                    int v=tooth>>(a+b>0?3:4);
                    if (a+b>0 && (seed & 255)<4) v+=80;
                    if ((seed & 2047)==23) v-=48;
                    pixels[pos]=shade(both,v);
                }
            }
            result.setPixels(pixels,0,W,0,0,W,H);
            printed=key;
        }
    }

    /** Cut-down keys are redrawn at small size so the chimney, three arches and envelope stay clear. */
    private static void key(Canvas c, int plate, int direction, float x, float y,
                            float height, int ink, int paper) {
        c.save();
        c.translate(x,y);
        c.scale(plate>=2 && direction==0 ? -height/34 : height/34,height/34);
        c.translate(-31,-17);
        Pen p=new Pen(c,ink,paper);
        if (plate==0) {
            p.fill(new Cut(9,7,16,7,18,29,8,29).z());
            p.block(8,6,17,9); p.score(2,9,12,16,12); p.score(2,8,17,17,17);
            p.fill(new Cut(13,4).q(10,0,2,3).q(5,5,13,4));
            p.fill(new Cut(1,30,1,23,9,19,18,23,34,11,49,22,56,18,62,22,62,30).z());
            p.score(1.8f,14,25,34,12,52,25); p.score(1.4f,4,24,9,22,14,25);
            p.hole(34,23.5f,4); p.line(1,34,19,34,28);
            p.line(1,30,23.5f,38,23.5f);
            p.line(1.4f,48,15,48,8); p.line(1.4f,44,10,52,10);
        } else if (plate==1) {
            p.block(1,12,61,27);
            for (int cx=12;cx<=50;cx+=19) { p.hole(cx,23,7); p.line(1.2f,cx-3,25,cx+2,25); }
            p.score(1.5f,1,23,61,23); p.score(1.3f,4,14,58,14);
            p.line(1.8f,1,9,61,9);
            for (int i=5;i<60;i+=6) p.line(1,i,9,i,12);
            p.line(1.6f,22,12,22,5); p.dot(22,4,2.2f);
            p.line(1.6f,41,12,41,5); p.dot(41,4,2.2f);
            p.line(1.4f,7,29,16,29); p.line(1.4f,26,29,35,29); p.line(1.4f,45,29,54,29);
        } else if (plate==2) {
            p.fill(new Cut(3,5).q(9,5,17,15).q(39,-2,53,15)
                    .l(50,17).l(53,18).q(42,33,17,20).q(9,28,3,28)
                    .q(7,17,3,5));
            p.fill(new Cut(20,15,28,4,39,8,32,13));
            p.fill(new Cut(27,23,23,30,36,25));
            p.hole(44,14,2.2f); p.cut(1.6f,new Cut(38,11).q(34,17,40,22));
            p.score(1.5f,8,12,14,16); p.score(1.5f,8,22,14,18);
            p.cut(1.5f,new Cut(24,15).q(20,17,24,19));
            p.cut(1.5f,new Cut(30,12).q(25,14,30,16));
            p.cut(1.5f,new Cut(31,18).q(27,20,31,22));
            p.dot(56,13,1.3f); p.ring(59,8,1.6f,1.4f); p.ring(62,2,2,1.5f);
        } else {
            p.fill(new Cut(43,2).c(65,7,52,40,31,23).q(28,20,28,17)
                    .c(37,27,55,16,43,2));
            p.draw(1.6f,new Cut(12,20).c(27,5,20,25,29,18));
            c.save(); c.rotate(-17,12,23);
            p.block(3,18,20,30); p.score(1.6f,5,20,11.5f,25,18,20); c.restore();
            p.star(32,7,4);
        }
        c.restore();
    }

    private static void textStyle(TextView t, int color, boolean bold, int alignment) {
        t.setBackground(null);
        t.setAllCaps(false);
        t.setTextColor(color);
        t.setSingleLine();
        // Keep the drawing origin at the visible left edge of centred single-line controls.
        t.setHorizontallyScrolling(false);
        t.setIncludeFontPadding(false);
        t.setTypeface(Typeface.create("sans-serif", bold?Typeface.BOLD:Typeface.NORMAL));
        t.setGravity(Gravity.CENTER_VERTICAL | alignment);
        t.setPadding(0,0,0,0);
        t.setLetterSpacing(-.022f);
        t.setMinHeight(0); t.setMinWidth(0);
        t.setSaveEnabled(false);
    }

    /** Native text, with a font-scale allowance up to the actual room in this row. */
    private static void fit(TextView t,float size,int width,float maxHeight) {
        float font=t.getResources().getConfiguration().fontScale;
        float px=Math.min(maxHeight,size*font);
        Paint test=new Paint(t.getPaint());
        test.setTextSize(px);
        float actual=test.measureText(t.getText().toString());
        if (t instanceof Choice) {
            String[] pair=OPTIONS[((Choice)t).row];
            actual=Math.max(test.measureText(pair[0]),test.measureText(pair[1]));
        }
        width=Math.max(1,width-3);
        if (actual>width && actual>0) px*=width/actual;
        t.setTextSize(TypedValue.COMPLEX_UNIT_PX,Math.max(1f,px));
    }

    private static void panel(Canvas c, View v, float d, int surface, int border, float line) {
        float w=v.getWidth(), h=v.getHeight(), half=line*.5f, radius=9*d;
        Paint p=new Paint(Paint.ANTI_ALIAS_FLAG);
        p.setColor(surface);
        c.drawRoundRect(half,half,w-half,h-half,radius,radius,p);
        if (line>0) {
            p.setColor(border);
            p.setStyle(Paint.Style.STROKE); p.setStrokeWidth(line);
            c.drawRoundRect(half,half,w-half,h-half,radius,radius,p);
        }
        if (v.isPressed()) {
            p.setStyle(Paint.Style.FILL); p.setColor(0x221b2640);
            c.drawRoundRect(half,half,w-half,h-half,radius,radius,p);
        }
        if (v.isFocused() && !v.isInTouchMode()) {
            p.setColor(0xffe39a13); p.setStyle(Paint.Style.STROKE); p.setStrokeWidth(3*d);
            c.drawRoundRect(3*d,3*d,w-3*d,h-3*d,radius,radius,p);
        }
    }

    private final class Choice extends RadioButton {
        final int row, side, color;
        final float d;
        float iconH, labelW;
        Choice(Context context, int row, int side, float d) {
            super(context);
            this.row=row; this.side=side; this.d=d;
            color=row==0 ? BLUE : RED;
            setButtonDrawable(null);
            textStyle(this, TYPE, true, Gravity.CENTER_HORIZONTAL);
            setText(OPTIONS[row][side]);
            setContentDescription(new String[]{"풍경, ","꿈, ","꿈의 방향, "}[row]+getText());
            setOnClickListener(v -> {
                if (picks[row]!=side) {
                    picks[row]=side;
                    stage.refresh();
                }
            });
        }
        void size(int w, int h, float u) {
            if (row<2) {
                fit(this,(14.5f+2*u)*d,w-Math.round(12*d),(h*.31f));
                float textBox=getTextSize()*1.32f;
                iconH=Math.min((h-textBox)*.76f, w*.35f);
                setPadding(0,Math.round(iconH+4*d),0,0);
            } else {
                fit(this,(15f+2*u)*d,w-Math.round(50*d),h*.44f);
                labelW=getPaint().measureText(getText().toString());
                int indent=Math.round(27*d);
                setPadding(side==0?indent:0,0,side==1?indent:0,0);
            }
        }
        @Override protected void onDraw(Canvas c) {
            boolean on=isChecked();
            float w=getWidth(), h=getHeight();
            if(row<2) {
                int paper=on?(row==0?PALE_BLUE:PALE_RED):WHITE;
                panel(c,this,d,paper,on?color:RULE,(on?2f:1.25f)*d);
                key(c,row*2+side,picks[2],w/2,iconH*.5f+(h-iconH-getTextSize()*1.32f)*.46f,
                        iconH,color,paper);
                if (on) {
                    Pen check=new Pen(c,color,WHITE);
                    float x=w-16*d,y=16*d;
                    check.dot(x,y,8.6f*d);
                    check.score(2*d,x-3.8f*d,y,x-1.3f*d,y+2.5f*d,x+4*d,y-3.1f*d);
                }
            } else {
                panel(c,this,d,on?color:WHITE,RULE,on?0:1.25f*d);
                Pen pen=new Pen(c,on?WHITE:TYPE,SHEET);
                pen.arrow(w*.5f+(side==0?-1:1)*(labelW*.5f+4*d),h*.5f,17*d,2.2f*d,side==1);
            }
            super.onDraw(c);
        }
    }

    private static final class Action extends Button {
        final boolean edit;
        final float d;
        Action(Context c, String label, boolean edit, float d) {
            super(c); this.edit=edit; this.d=d;
            textStyle(this,edit?NIGHT:WHITE,true,Gravity.CENTER_HORIZONTAL);
            setText(label);
            setStateListAnimator(null);
            setElevation(0);
        }
        @Override protected void onDraw(Canvas c) {
            panel(c,this,d,edit?WHITE:NIGHT,NIGHT,edit?1.5f*d:0);
            if (!edit) {
                Pen p=new Pen(c,WHITE,NIGHT);
                p.arrow(getWidth()-26*d,getHeight()*.5f,18*d,2.1f*d,true);
            }
            super.onDraw(c);
        }
    }

    private static final class Proof extends View {
        final Press press = new Press();
        final Paint paint = new Paint(Paint.FILTER_BITMAP_FLAG | Paint.ANTI_ALIAS_FLAG);
        final RectF destination = new RectF();
        Proof(Context ctx) {
            super(ctx);
            setImportantForAccessibility(IMPORTANT_FOR_ACCESSIBILITY_YES);
        }
        @Override protected void onDraw(Canvas c) {
            destination.set(0,0,getWidth(),getHeight());
            c.drawBitmap(press.result,null,destination,paint);
        }
    }

    private final class Stage extends FrameLayout {
        final float d=getResources().getDisplayMetrics().density;
        final TextView title, brand;
        final Proof preview;
        final Choice[][] options = new Choice[3][2];
        final TextView[] labels = new TextView[3];
        final TextView[] values = new TextView[3];
        final Action hand, edit, next;
        final int[] keyY = new int[3];
        final int[] lineY = new int[2];
        int margin, header, paperX, paperY, paperW, paperH, apron, stamp, top, left, right;
        float extra;
        Insets system=Insets.NONE;
        Stage(Context c) {
            super(c);
            setWillNotDraw(false);
            setBackgroundColor(SHEET);
            setOnApplyWindowInsetsListener((v,insets) -> {
                Insets safe=insets.getInsets(WindowInsets.Type.systemBars() | WindowInsets.Type.displayCutout());
                if (!system.equals(safe)) { system=safe; requestLayout(); }
                return insets;
            });
            title=label(WHITE,true,Gravity.LEFT);
            title.setAccessibilityHeading(true);
            title.setLetterSpacing(-.036f);
            brand=label(0xffffead1,true,Gravity.RIGHT);
            brand.setText("종이잠");
            preview=new Proof(c); addView(preview);
            for (int row=0;row<3;row++) {
                labels[row]=label(TYPE,true,Gravity.LEFT);
                labels[row].setAccessibilityHeading(true);
                for (int side=0;side<2;side++) {
                    options[row][side]=new Choice(c,row,side,d);
                    addView(options[row][side]);
                }
                values[row]=label(TYPE,true,Gravity.LEFT);
            }
            hand=new Action(c,"인쇄실에 보여주기",false,d);
            hand.setOnClickListener(v -> present(true)); addView(hand);
            edit=new Action(c,"다시 손보기",true,d);
            edit.setOnClickListener(v -> present(false)); addView(edit);
            next=new Action(c,"다음 손님으로",false,d);
            next.setOnClickListener(v -> {
                picks[0]=0; picks[1]=0; picks[2]=1;
                present(false);
            });
            addView(next);
        }

        TextView label(int color, boolean bold, int alignment) {
            TextView t=new TextView(getContext());
            textStyle(t,color,bold,alignment);
            addView(t);
            return t;
        }

        void refresh() {
            title.setText(handingOver ? "인쇄할 엽서" : "두 번 찍는 밤");
            preview.press.compose(picks[0],picks[1],picks[2]);
            preview.setContentDescription("가로 15센티미터, 세로 10센티미터 엽서, "+OPTIONS[0][picks[0]]+
                    " 위에 "+OPTIONS[1][picks[1]]+", "+OPTIONS[2][picks[2]]+"으로");
            preview.invalidate();
            String[] legend=handingOver ?
                    new String[]{"첫 판 · 쪽빛 풍경","둘째 판 · 다홍 꿈","다홍 판의 방향"} :
                    new String[]{"쪽빛 풍경","다홍 꿈","꿈의 방향"};
            for (int row=0;row<3;row++) {
                int ink=row==0?BLUE:RED;
                labels[row].setText(legend[row]);
                labels[row].setTextColor(handingOver?ink:TYPE);
                values[row].setVisibility(handingOver?VISIBLE:GONE);
                values[row].setText(OPTIONS[row][picks[row]]);
                values[row].setTextColor(row==2?RED:TYPE);
                for (int side=0;side<2;side++) {
                    Choice item=options[row][side];
                    item.setVisibility(handingOver?GONE:VISIBLE);
                    item.setChecked(picks[row]==side);
                    item.setSelected(item.isChecked());
                    item.setTextColor(item.isChecked()?(row==2?WHITE:ink):TYPE);
                    item.invalidate();
                }
            }
            hand.setVisibility(handingOver?GONE:VISIBLE);
            edit.setVisibility(handingOver?VISIBLE:GONE);
            next.setVisibility(handingOver?VISIBLE:GONE);
            requestLayout();
            invalidate();
        }

        // A second tap in the same spot must never operate the next screen's reset button.
        private long previousUp=-1;
        private boolean wasProof, swallow;
        private float upX, upY;
        @Override public boolean dispatchTouchEvent(MotionEvent e) {
            if (e.getActionMasked()==MotionEvent.ACTION_DOWN) {
                swallow=previousUp>=0 && wasProof!=handingOver &&
                        e.getEventTime()-previousUp<=ViewConfiguration.getDoubleTapTimeout() &&
                        Math.abs(e.getX()-upX)<px(24) && Math.abs(e.getY()-upY)<px(24);
            }
            if (swallow) return true;
            if (e.getActionMasked()==MotionEvent.ACTION_UP) {
                previousUp=e.getEventTime(); wasProof=handingOver; upX=e.getX(); upY=e.getY();
            }
            return super.dispatchTouchEvent(e);
        }

        private int px(float n) { return Math.round(n*d); }
        private void place(View v,int x,int y,int width,int height) {
            LayoutParams p=(LayoutParams)v.getLayoutParams();
            p.gravity=Gravity.LEFT|Gravity.TOP; p.width=width; p.height=height;
            p.leftMargin=x; p.topMargin=y;
        }
        private void put(TextView t,int x,int y,int width,int height,float size) {
            fit(t, size*d, width, height*.80f);
            place(t,x,y,width,height);
        }

        @Override protected void onMeasure(int widthSpec,int heightSpec) {
            int w=MeasureSpec.getSize(widthSpec)-system.left-system.right;
            int h=MeasureSpec.getSize(heightSpec)-system.top-system.bottom;
            extra=bound((h/d-640f)/252);
            float tight=bound((640-h/d)/76);
            margin=px(18+3*extra);
            left=system.left+margin;
            right=system.left+w-margin;
            top=system.top;
            int span=right-left, gap=px(10+2*extra);
            header=px(56+22*extra-7*tight);
            paperW=3*(Math.min(span,Math.max(px(213),Math.round(
                    (h-header-px(14+8*extra)-px(300))*1.5f)))/3);
            paperH=paperW*2/3;
            paperX=system.left+(w-paperW)/2;
            paperY=top+header;
            apron=paperY+paperH+px(15+10*extra-3*tight);
            stamp=px(26+5*extra);
            put(title,left,top,span-px(106),header,23+3*extra);
            put(brand,right-px(58),top,px(58),header,14+2*extra);
            place(preview,paperX,paperY,paperW,paperH);

            int actionH=px(53+10*extra-4*tight);
            int actionY=top+h-px(15+11*extra-4*tight)-actionH;
            if (!handingOver) {
                int directionH=px(48+11*extra);
                int directionY=actionY-px(16+10*extra-4*tight)-directionH;
                int listH=directionY-px(14+11*extra-4*tight)-apron;
                int col=(span-gap)/2;
                for (int i=0;i<2;i++) {
                    int y=apron+listH*i/2, bottom=apron+listH*(i+1)/2;
                    int titleH=px(35+20*extra-6*tight);
                    put(labels[i],left+px(18),y,span-px(18),titleH,15+2*extra);
                    keyY[i]=y+titleH/2;
                    for (int j=0;j<2;j++) {
                        int height=bottom-y-titleH;
                        options[i][j].size(col,height,extra);
                        place(options[i][j],j==0?left:right-col,y+titleH,col,height);
                    }
                }
                int dirW=(span-px(89+10*extra)-gap)/2;
                put(labels[2],left,directionY,span-2*dirW-gap-px(7),directionH,15+2*extra);
                for(int j=0;j<2;j++) {
                    options[2][j].size(dirW,directionH,extra);
                    place(options[2][j],j==0?right-dirW*2-gap:right-dirW,directionY,dirW,directionH);
                }
                fit(hand,(17+2*extra)*d,span-px(84),actionH*.66f);
                place(hand,left,actionY,span,actionH);
            } else {
                int listH=actionY-apron-px(9+7*extra);
                int nameX=left+px(84+15*extra);
                for (int i=0;i<3;i++) {
                    int y=apron+listH*i/3, bottom=apron+listH*(i+1)/3;
                    int center=(y+bottom)/2;
                    keyY[i]=center;
                    if (i<2) lineY[i]=bottom;
                    put(labels[i],nameX,center-px(27+6*extra),right-nameX,px(21+4*extra),14+2*extra);
                    put(values[i],nameX,center-px(4+2*extra),right-nameX,px(32+10*extra),21+3*extra);
                }
                int editW=(span-gap)/2;
                next.setPadding(0,0,px(24),0);
                fit(next,(16+2*extra)*d,span-gap-editW-px(56),actionH*.62f);
                edit.setTextSize(TypedValue.COMPLEX_UNIT_PX,next.getTextSize());
                place(edit,left,actionY,editW,actionH);
                place(next,left+editW+gap,actionY,span-editW-gap,actionH);
            }
            super.onMeasure(widthSpec,heightSpec);
        }

        @Override protected void onDraw(Canvas c) {
            super.onDraw(c);
            Pen p=new Pen(c,NIGHT,SHEET);
            p.block(0,0,getWidth(),apron);
            p.ink=0x54060918;
            p.block(paperX+px(3),paperY+px(4),paperX+paperW+px(3),paperY+paperH+px(4));
            // Four registration corners are on the press bed, outside the paper.
            p.ink=0xff8792ad;
            for (int sx : new int[]{-1,1}) for (int sy : new int[]{-1,1}) {
                float x=paperX+(sx>0?paperW:0),y=paperY+(sy>0?paperH:0);
                p.line(d,x+sx*10*d,y,x+sx*4*d,y);
                p.line(d,x,y+sy*4*d,x,y+sy*9*d);
            }
            // The studio mark is a double impression of a crescent on two paper slips.
            float markX=right-brand.getPaint().measureText(brand.getText().toString())-stamp*.83f;
            c.save();
            c.translate(markX,top+header*.5f); c.scale(stamp/28f,stamp/28f);
            c.rotate(-12); p.ink=0xff829ff5; p.block(-11,-12,8,10);
            c.rotate(22); p.ink=0xffef5b38; p.block(-7,-10,13,12);
            p.ink=0xffffeed0;
            p.fill(new Cut(5,-6).c(16,1,5,14,-3,4).q(-4,2,-4,1)
                    .c(1,7,10,1,5,-6)); p.star(-1,-4,2.6f);
            c.restore();
            if (!handingOver) {
                for(int i=0;i<2;i++) {
                    p.ink=i==0?BLUE:RED;
                    p.dot(left+5.5f*d,keyY[i],5.3f*d);
                }
            } else {
                p.ink=RULE;
                for (int y : lineY) p.line(d,left,y,right,y);
                float cx=left+px(35+6*extra);
                for (int i=0;i<2;i++)
                    key(c,i*2+picks[i],picks[2],cx,keyY[i],px(35+8*extra),i==0?BLUE:RED,SHEET);
                p.ink=RED;
                p.arrow(cx,keyY[2],px(40+6*extra),px(4),picks[2]==1);
            }
        }
    }
}
