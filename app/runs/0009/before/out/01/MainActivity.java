package studio.app;

import android.app.Activity;
import android.content.Context;
import android.graphics.Bitmap;
import android.graphics.BitmapShader;
import android.graphics.Canvas;
import android.graphics.Insets;
import android.graphics.Paint;
import android.graphics.Path;
import android.graphics.PorterDuff;
import android.graphics.PorterDuffXfermode;
import android.graphics.Rect;
import android.graphics.Shader;
import android.graphics.Typeface;
import android.graphics.drawable.ColorDrawable;
import android.os.Bundle;
import android.view.View;
import android.view.ViewGroup;
import android.view.WindowInsets;
import android.widget.Button;
import android.widget.RadioButton;
import android.widget.TextView;
import android.window.OnBackInvokedCallback;
import android.window.OnBackInvokedDispatcher;
import java.util.Random;
import java.util.StringTokenizer;

public class MainActivity extends Activity {
    private static final int NIGHT = 0xff141e30, FACE = 0xfff7edd7;
    private static final int SLATE = 0xff28344a, DIM = 0xffc5ceda;
    private static final int BLUE = 0xff234b85, RED = 0xffe3482c;
    private static final String[][] NAMES = {
        {"목욕탕 문 닫을 즈음", "막차가 건너간 자리"},
        {"옥상 붕어", "배달 가는 달"},
        {"왼쪽", "오른쪽"}
    };
    private final int[] picks = {0, 0, 1};
    private boolean proof;
    private Desk desk;
    private final OnBackInvokedCallback resumeEditing = () -> changePage(false);

    @Override public void onCreate(Bundle saved) {
        super.onCreate(saved);
        if (saved != null) {
            int code = saved.getInt("print", 4);
            for (int i = 0; i < 3; i++) picks[i] = (code >> i) & 1;
            proof = (code & 8) != 0;
        }
        getWindow().setBackgroundDrawable(new ColorDrawable(NIGHT));
        getWindow().setNavigationBarContrastEnforced(false);
        desk = new Desk(this);
        setContentView(desk);
        if (proof) backToEditor(true);
    }

    @Override protected void onSaveInstanceState(Bundle out) {
        out.putInt("print", selection() + (proof ? 8 : 0));
        super.onSaveInstanceState(out);
    }

    private void backToEditor(boolean enabled) {
        OnBackInvokedDispatcher back = getOnBackInvokedDispatcher();
        if (back == null) return;
        if (enabled) back.registerOnBackInvokedCallback(OnBackInvokedDispatcher.PRIORITY_DEFAULT, resumeEditing);
        else back.unregisterOnBackInvokedCallback(resumeEditing);
    }

    @Override protected void onDestroy() {
        if (proof) backToEditor(false);
        super.onDestroy();
    }

    private int selection() { return picks[0] + picks[1] * 2 + picks[2] * 4; }
    private String name(int row) { return NAMES[row][picks[row]]; }

    private void changePage(boolean display) {
        if (proof != display) backToEditor(display);
        proof = display;
        desk.showSelection();
        desk.announceForAccessibility(display ? "인쇄실에 보여 줄 엽서" : "엽서 고르기");
    }

    private static Paint pen() {
        Paint p = new Paint(Paint.ANTI_ALIAS_FLAG | Paint.SUBPIXEL_TEXT_FLAG);
        p.setStrokeCap(Paint.Cap.ROUND);
        p.setStrokeJoin(Paint.Join.ROUND);
        return p;
    }

    private static float letters(Paint p, String text, int color, float size, boolean bold, float max) {
        p.setStyle(Paint.Style.FILL);
        p.setTypeface(bold ? Typeface.DEFAULT_BOLD : Typeface.DEFAULT);
        p.setColor(color);
        p.setTextSize(size);
        float w = p.measureText(text);
        if (w > max) p.setTextSize(size * max / w);
        return p.measureText(text);
    }

    private static void lineText(Canvas c, Paint p, String s, float left, float mid) {
        c.drawText(s, left, mid - (p.ascent() + p.descent()) / 2, p);
    }

    private static int varied(int color, int n) {
        int r = ((color >>> 16) & 255) + n;
        int g = ((color >>> 8) & 255) + n;
        int b = (color & 255) + n;
        return 0xff000000 | (Math.max(0, Math.min(r, 255)) << 16)
            | (Math.max(0, Math.min(g, 255)) << 8) | Math.max(0, Math.min(b, 255));
    }

    private static BitmapShader grain(int base, int range) {
        int[] specks = new int[128 * 128];
        Random random = new Random(base);
        for (int i = 0; i < specks.length; i++)
            specks[i] = varied(base, random.nextInt(range) - random.nextInt(range));
        Bitmap b = Bitmap.createBitmap(specks, 128, 128, Bitmap.Config.ARGB_8888);
        return new BitmapShader(b, Shader.TileMode.REPEAT, Shader.TileMode.REPEAT);
    }

    private class Desk extends ViewGroup {
        final Paint cloth = pen(), ivory = pen(), cinnabar = pen();
        final Masthead title;
        final Postcard postcard;
        final TextView[] captions = new TextView[3];
        final Choice[][] buttons = new Choice[3][2];
        final Ticket ticket;
        final Action show, edit, next;
        Insets cuts = Insets.NONE;
        float roomy;

        Desk(Context context) {
            super(context);
            setWillNotDraw(false);
            cloth.setShader(grain(NIGHT, 6));
            ivory.setShader(grain(FACE, 7));
            cinnabar.setShader(grain(0xffc93828, 6));
            addView(title = new Masthead(context));
            addView(postcard = new Postcard(context));
            String[] titles = {"쪽빛 풍경", "다홍 꿈", "꿈이 가는 쪽"};
            for (int row = 0; row < 3; row++) {
                final int index = row;
                TextView heading = new TextView(context) {
                    final Paint type = pen();
                    @Override protected void onDraw(Canvas c) {
                        float y = getHeight() * .5f;
                        if (index < 2) {
                            type.setColor(index == 0 ? 0xff80aefd : 0xffff7658);
                            c.drawCircle(6, y, 5, type);
                            type.setColor(index == 0 ? 0xff527dc5 : 0xffda4129);
                            c.drawCircle(8, y + .6f, 3.1f, type);
                        } else {
                            type.setColor(0xfffa8264);
                            type.setStyle(Paint.Style.STROKE);
                            type.setStrokeWidth(1.7f);
                            c.drawLine(1,y,12,y,type);
                            c.drawLine(1,y,4,y-3,type);
                            c.drawLine(1,y,4,y+3,type);
                            c.drawLine(12,y,9,y-3,type);
                            c.drawLine(12,y,9,y+3,type);
                        }
                        String s = getText().toString();
                        letters(type, s, FACE, 14 + roomy, true, getWidth() - 20);
                        lineText(c, type, s, 19, y - .2f);
                    }
                };
                captions[row] = heading;
                heading.setText(titles[row]);
                heading.setAccessibilityHeading(true);
                addView(heading);
                for (int item = 0; item < 2; item++)
                    addView(buttons[row][item] = new Choice(context, row, item));
            }
            addView(ticket = new Ticket(context));
            addView(show = new Action(context, "인쇄실에 보여 주기", 0));
            addView(edit = new Action(context, "다시 고르기", 1));
            addView(next = new Action(context, "다음 손님", 2));
            show.setOnClickListener(v -> changePage(true));
            edit.setOnClickListener(v -> changePage(false));
            next.setOnClickListener(v -> {
                picks[0] = picks[1] = 0;
                picks[2] = 1;
                changePage(false);
            });
            showSelection();
        }

        void updateChoices() {
            String desc = "미색 엽서, 쪽빛 풍경 " + name(0) + ", 다홍 꿈 " + name(1) + ", " + name(2) + "으로";
            postcard.setContentDescription(desc);
            postcard.invalidate();
            for (int i = 0; i < 3; i++) {
                for (int j = 0; j < 2; j++) {
                    Choice choice = buttons[i][j];
                    choice.setChecked(j == picks[i]);
                    choice.setSelected(j == picks[i]);
                    choice.invalidate();
                }
            }
        }

        void showSelection() {
            int work = proof ? GONE : VISIBLE;
            int ready = proof ? VISIBLE : GONE;
            updateChoices();
            for (int i = 0; i < 3; i++) {
                captions[i].setVisibility(work);
                for (int j = 0; j < 2; j++) buttons[i][j].setVisibility(work);
            }
            ticket.setVisibility(ready);
            ticket.setText("한 장 찍어 주세요. 미색지 15 × 10 cm. 쪽빛 판 " + name(0) + ". 다홍 판 " + name(1) + ". 가는 쪽 " + name(2));
            show.setVisibility(work);
            edit.setVisibility(ready);
            next.setVisibility(ready);
            invalidate();
        }

        @Override public WindowInsets onApplyWindowInsets(WindowInsets windowInsets) {
            Insets i = windowInsets.getInsets(WindowInsets.Type.systemBars() | WindowInsets.Type.displayCutout());
            if (!i.equals(cuts)) {
                cuts = i;
                requestLayout();
            }
            return windowInsets;
        }

        @Override protected void onMeasure(int w, int h) {
            setMeasuredDimension(MeasureSpec.getSize(w), MeasureSpec.getSize(h));
        }

        void put(View v, int x, int y, int width, int height) {
            if (v.getVisibility() == GONE) return;
            v.measure(MeasureSpec.makeMeasureSpec(width, MeasureSpec.EXACTLY),
                MeasureSpec.makeMeasureSpec(height, MeasureSpec.EXACTLY));
            v.layout(x, y, x + width, y + height);
        }

        @Override protected void onLayout(boolean changed, int l, int t, int r, int b) {
            int w = r - l - cuts.left - cuts.right, h = b - t - cuts.top - cuts.bottom;
            int width = ((w - Math.round(w * .096f)) / 6) * 6;
            int height = width * 2 / 3;
            int x = cuts.left + (w - width) / 2;
            int room = h - height;
            roomy = Math.max(0f, Math.min(1, (room - 365f) / 235f));
            int head = Math.round(55 + (room - 349) * .163f);
            int gap = Math.round(7 + (room - 349) * .081f);
            int tail = Math.round(11 + (room - 349) * .093f);
            int action = Math.round(48 + 12 * roomy);
            int free = room - head - tail - action - gap * 2;
            int y = cuts.top + head;
            int cta = cuts.top + h - tail - action;
            put(title, x, cuts.top, width, head);
            put(postcard, x, y, width, height);
            y += height + gap;
            put(ticket, x, y, width, free);
            int inset = Math.round(4 + 9 * roomy);
            for (int i = 0; i < 3; i++) {
                int top = y + (free * i / 3);
                int end = y + (free * (i + 1) / 3) - (i < 2 ? inset : 0);
                int cell = Math.round(48 + 16 * roomy);
                int label = end - top - cell;
                put(captions[i], x + 1, top, width - 1, label);
                put(buttons[i][0], x, top + label, width / 2, cell);
                put(buttons[i][1], x + width / 2, top + label, width / 2, cell);
            }
            put(show, x, cta, width, action);
            int small = Math.round(width * .44f);
            put(edit, x, cta, small, action);
            put(next, x + small + 10, cta, width - small - 10, action);
        }

        @Override protected void onDraw(Canvas c) {
            c.drawPaint(cloth);
            Paint bg = pen();
            int l = postcard.getLeft(), top = postcard.getTop(), end = postcard.getRight();
            for (int i = 1; i <= 6; i++) {
                bg.setColor(0x0b000000);
                c.drawRoundRect(l-i, top + 3 - i, end+i, postcard.getBottom()+3+i, i, i, bg);
            }
            if (!proof) {
                bg.setColor(SLATE);
                for (int i = 0; i < 3; i++)
                    c.drawRoundRect(l, buttons[i][0].getTop(), end, buttons[i][0].getBottom(), 10, 10, bg);
            }
        }

        class Choice extends RadioButton {
            final int row, item;
            final Paint p = pen();
            Choice(Context context, int i, int j) {
                super(context);
                row = i;
                item = j;
                setButtonDrawable(null);
                setBackground(null);
                setText(NAMES[i][j]);
                setAllCaps(false);
                setPadding(0,0,0,0);
                setOnClickListener(v -> {
                    picks[row] = item;
                    updateChoices();
                });
            }
            @Override protected void onDraw(Canvas c) {
                boolean active = isChecked();
                float w = getWidth(), h = getHeight(), half = h / 2;
                if (active) c.drawRoundRect(3,3,w-3,h-3,7,7,ivory);
                if (isPressed() || isFocused()) {
                    p.setColor(active ? 0x22000000 : 0x2affffff);
                    c.drawRoundRect(3,3,w-3,h-3,7,7,p);
                }
                String s = NAMES[row][item];
                float icon = row == 0 ? 21 + 3 * roomy : 25 + 3 * roomy;
                float gutter = row == 0 ? 6 : 8;
                float len = letters(p, s, active ? NIGHT : DIM,
                    (row == 0 ? 14 : 15) + roomy, active, w - icon - gutter - 24);
                float left = (w - len - icon - gutter) / 2;
                mark(c, row * 2 + item, left + icon * .5f, half, icon,
                    active ? (row == 0 ? BLUE : 0xffc83f29) : 0xffa7b3c6, active ? FACE : SLATE);
                lineText(c, p, s, left + icon + gutter, half - .5f);
            }
        }

        class Action extends Button {
            final Paint p = pen();
            final int mode;
            Action(Context context, String caption, int mode) {
                super(context);
                setBackground(null);
                setAllCaps(false);
                setStateListAnimator(null);
                setPadding(0,0,0,0);
                setText(caption);
                this.mode = mode;
            }
            @Override protected void onDraw(Canvas c) {
                float w = getWidth(), h = getHeight();
                if (mode == 1) {
                    p.setColor(0xff738096);
                    p.setStyle(Paint.Style.STROKE);
                    p.setStrokeWidth(1.2f);
                    c.drawRoundRect(1,1,w-1,h-1,9,9,p);
                } else c.drawRoundRect(0,0,w,h,9,9,cinnabar);
                if (isPressed() || isFocused()) {
                    p.setStyle(Paint.Style.FILL);
                    p.setColor(0x30000000);
                    c.drawRoundRect(1,1,w-1,h-1,9,9,p);
                }
                String s = getText().toString();
                float len = letters(p, s, 0xfffff7e5, (mode == 0 ? 17 : 16) + roomy, true, w - 42);
                float x = (w - len - 30) * .5f;
                mark(c, 6 + mode, x + 10, h * .5f, 21, 0xfffff7e5, NIGHT);
                lineText(c, p, s, x + 30, h * .5f - .5f);
            }
        }

        class Ticket extends TextView {
            final Paint p = pen();
            Ticket(Context c) { super(c); }
            @Override protected void onDraw(Canvas c) {
                int w = getWidth(), h = getHeight();
                c.drawRoundRect(0,0,w,h,5,5,ivory);
                float margin = 17 + roomy * 5;
                float head = h * .239f;
                letters(p, "한 장 찍어 주세요", NIGHT, 17 + roomy * 2, true, w * .58f);
                lineText(c,p,"한 장 찍어 주세요",margin,head / 2);
                String spec = "미색지  15 × 10 cm";
                float n = letters(p,spec,0xff5e574e,12 + roomy,true,w * .36f);
                lineText(c,p,spec,w-margin-n,head / 2);
                p.setColor(NIGHT);
                c.drawCircle(0,head,5,p);
                c.drawCircle(w,head,5,p);
                p.setColor(0xffa19481);
                for (float x=11; x<w-11; x+=7) c.drawRect(x,head,x+3.6f,head+1,p);
                String[] names = {"쪽빛 판", "다홍 판", "가는 쪽"};
                float row = (h - head - 6) / 3;
                for (int i = 0; i < 3; i++) {
                    float y = head + row * (i + .5f) + 1;
                    int ink = i == 0 ? BLUE : 0xffbd3c25;
                    mark(c,i*2+picks[i],margin+14,y,27+4*roomy,ink,FACE);
                    letters(p,names[i],ink,14+roomy,true,60);
                    lineText(c,p,names[i],margin+37,y);
                    float len = letters(p,name(i),NIGHT,18+2*roomy,true,w-margin*2-93);
                    lineText(c,p,name(i),w-margin-len,y);
                    if (i<2) {
                        p.setColor(0x2a625642);
                        c.drawRect(margin,y+row/2,w-margin,y+row/2+1,p);
                    }
                }
            }
        }

        class Masthead extends TextView {
            final Paint p = pen();
            Masthead(Context c) {
                super(c);
                setText("두 번 찍는 밤 · 종이잠");
                setAccessibilityHeading(true);
            }
            @Override protected void onDraw(Canvas c) {
                int w = getWidth();
                float y = getHeight() * .512f;
                float scale = .97f + .15f * roomy;
                c.save();
                c.translate(0,y - 14 * scale);
                c.scale(scale,scale);
                titleCut(c);
                c.restore();
                float len = letters(p,"종이잠",FACE,15+roomy,true,60);
                lineText(c,p,"종이잠",w-len-1,y-.3f);
                mark(c,9,w-len-22,y,27+roomy*3,0xffef5a40,NIGHT);
            }
        }
    }

    private class Postcard extends View {
        private final Press press = new Press();
        private final Paint p = new Paint(Paint.FILTER_BITMAP_FLAG);
        private final Rect box = new Rect();
        Postcard(Context c) {
            super(c);
            setImportantForAccessibility(IMPORTANT_FOR_ACCESSIBILITY_YES);
        }
        @Override protected void onDraw(Canvas c) {
            box.set(0, 0, getWidth(), getHeight());
            c.drawBitmap(press.print(selection()),null,box,p);
        }
    }


    /* Shared drawing vocabulary for small engraved symbols and the four large plates. */
    private static class Cut {
        final Canvas c;
        final Paint p = pen();
        static final PorterDuffXfermode ERASER = new PorterDuffXfermode(PorterDuff.Mode.CLEAR);

        Cut(Canvas canvas, int ink) {
            c = canvas;
            p.setColor(ink);
        }
        void ink(int color) { p.setColor(color); }
        void cut() { p.setXfermode(ERASER); }
        void roll() { p.setXfermode(null); }

        private static float n(StringTokenizer tokens) { return Float.parseFloat(tokens.nextToken()); }
        private static Path outline(String description) {
            StringTokenizer tokens = new StringTokenizer(description);
            Path path = new Path();
            while (tokens.hasMoreTokens()) {
                switch (tokens.nextToken()) {
                    case "M": path.moveTo(n(tokens),n(tokens)); break;
                    case "L": path.lineTo(n(tokens),n(tokens)); break;
                    case "Q": path.quadTo(n(tokens),n(tokens),n(tokens),n(tokens)); break;
                    case "C": path.cubicTo(n(tokens),n(tokens),n(tokens),n(tokens),n(tokens),n(tokens)); break;
                    case "Z": path.close(); break;
                    default: throw new IllegalArgumentException(description);
                }
            }
            return path;
        }
        void shape(String description) {
            p.setStyle(Paint.Style.FILL);
            c.drawPath(outline(description),p);
        }
        void curve(float weight, String description) {
            p.setStyle(Paint.Style.STROKE);
            p.setStrokeWidth(weight);
            c.drawPath(outline(description),p);
        }
        void poly(float... a) {
            Path path = new Path();
            path.moveTo(a[0],a[1]);
            for (int i=2;i<a.length;i+=2) path.lineTo(a[i],a[i+1]);
            path.close();
            p.setStyle(Paint.Style.FILL);
            c.drawPath(path,p);
        }
        void line(float weight, float... a) {
            p.setStyle(Paint.Style.STROKE);
            p.setStrokeWidth(weight);
            Path path = new Path();
            path.moveTo(a[0],a[1]);
            for (int i=2;i<a.length;i+=2) path.lineTo(a[i],a[i+1]);
            c.drawPath(path,p);
        }
        void disk(float x,float y,float r) {
            p.setStyle(Paint.Style.FILL);
            c.drawCircle(x,y,r,p);
        }
        void ring(float x,float y,float r,float thickness) {
            p.setStyle(Paint.Style.STROKE);
            p.setStrokeWidth(thickness);
            c.drawCircle(x,y,r,p);
        }
        void bar(float l,float t,float r,float b) {
            p.setStyle(Paint.Style.FILL);
            c.drawRect(l,t,r,b,p);
        }
        void gleam(float x,float y,float r) {
            poly(x,y-r,x+r*.23f,y-r*.24f,x+r*.76f,y,x+r*.23f,y+r*.24f,
                 x,y+r,x-r*.23f,y+r*.24f,x-r*.76f,y,x-r*.23f,y-r*.24f);
        }
    }

    private static void titleCut(Canvas c) {
        Cut d = new Cut(c,FACE);
        d.poly(3,2,21,1,20.5f,4.5f,7,5,7,11,21,10,21,14,3,14.6f);
        d.poly(0,17,24,16.3f,24,20,14,20.4f,13.4f,28.5f,9.5f,28,9.8f,20.6f,0,21);
        c.translate(33,0);
        d.poly(0,1.8f,3.7f,2,4,7,10,6.7f,10,.9f,14,1,13.7f,16,0,16.5f);
        d.ink(NIGHT);
        d.poly(4,10,10,9.6f,10,13,4,13.5f);
        d.ink(FACE);
        d.poly(15,7,19,6.8f,19,.7f,23,0,22.6f,20,19,20,19,10.4f,15,10.4f);
        d.poly(4,19,8,18.7f,8,24.5f,23,23.8f,23.5f,27.5f,4,28);
        c.translate(33,0);
        d.poly(0,2,9,1,9,4,6.2f,4.5f,6,7,10,13,8,16,4.6f,11.3f,1.2f,16.5f,-1,14.6f,2.6f,7,2.8f,5,0,5.3f);
        d.poly(10.5f,2,19,1,19,4,16.2f,4.5f,16,7,20,13,18,16,14.6f,11.3f,11.2f,16.5f,9,14.6f,12.6f,7,12.8f,5,10.5f,5.3f);
        d.poly(21,.5f,25,0,24.6f,16.7f,21,17);
        d.poly(4,19,24.8f,18.5f,24.3f,28.4f,20.3f,28,20.5f,22,4,22.6f);
        c.translate(29,0);
        d.poly(3,1.5f,7,1,7.2f,7,21,6.5f,21,10,3.3f,10.4f);
        d.poly(0,13.5f,24,12.7f,24,16.4f,.6f,17.2f);
        d.poly(3,19.5f,7,19,7,24.5f,21,24,21.6f,27.5f,3.2f,28);
        c.translate(33,0);
        d.poly(0,1.6f,3.8f,2,4,7,10,6.6f,10,.9f,14,1,13.6f,15.5f,0,16);
        d.poly(17,.3f,21,0,21,6.2f,25.5f,5.8f,25.5f,9.5f,21,10,21,16.2f,17.2f,16.5f);
        d.poly(3,18.4f,21,17.8f,21,28,3.2f,28.4f);
        d.ink(NIGHT);
        d.poly(4,10,10,9.6f,10,12.7f,4,13);
        d.poly(7,21.5f,17,21.1f,17,24.8f,7,25.1f);
    }

    private void mark(Canvas c,int icon,float x,float y,float size,int ink,int ground) {
        c.save();
        c.translate(x,y);
        c.scale(size/32f,size/32f);
        if (icon == 4 || ((icon==2 || icon==3) && picks[2] == 0)) c.scale(-1,1);
        c.translate(-16,-16);
        Cut d = new Cut(c,ink);
        switch(icon) {
            case 0:
                d.poly(5,4,11,4,12,25,4,25);
                d.bar(4,3,12,6);
                d.ink(ground);
                d.bar(4,8,12,11);
                d.bar(4,14,12,17);
                d.ink(ink);
                d.poly(1,19,10,17,18,12,31,21,29,22,29,28,2,28);
                d.ink(ground);
                d.disk(18,21,3);
                break;
            case 1:
                d.bar(1,12,31,23);
                d.line(2,1,8,31,8);
                for (int i=2;i<32;i+=7) d.bar(i,6,i+2,13);
                d.ink(ground);
                for (int i=6;i<30;i+=10) d.disk(i,22,3.8f);
                d.ink(ink);
                d.curve(1.7f,"M 2 26 Q 6 23 10 26 Q 14 29 18 26 Q 22 23 26 26 L 29 27");
                break;
            case 2:
                d.shape("M 8 16 Q 20 3 31 15 Q 22 28 8 18 L 1 24 Q 3 17 1 10 Z");
                d.poly(11,13,13,7,21,10,20,24,16,26,15,20);
                d.ink(ground);
                d.disk(25,15,1.8f);
                d.curve(1.5f,"M 22 10 Q 18 16 22 21");
                break;
            case 3:
                d.shape("M 17 3 C 34 1 35 25 19 25 Q 11 25 9 17 C 20 28 33 8 17 3 Z");
                c.rotate(-13,8,24);
                d.bar(1,21,14,29);
                d.ink(ground);
                d.line(1.5f,2,21,7.5f,25,13,21);
                break;
            case 4: case 5:
                d.line(3.1f,4,16,28,16);
                d.line(3.1f,18,7,28,16,18,25);
                break;
            case 6:
                d.curve(2.3f,"M 3 7 L 28 7 L 28 24 L 3 24 Z M 3 19 L 11 12 L 18 19 L 22 16 L 27 21");
                d.disk(21,12,2.2f);
                d.line(2,7,28,24,28);
                break;
            case 7:
                d.curve(2.7f,"M 13 5 L 4 13 L 13 21 M 5 13 L 19 13 Q 28 13 28 21 L 28 25");
                break;
            case 8:
                d.disk(12,10,5);
                d.curve(2.6f,"M 3 26 C 3 15 21 15 21 26 M 23 14 L 30 14 M 26.5 10.5 L 26.5 17.5");
                break;
            case 9:
                c.rotate(-5,16,16);
                d.poly(2,2,29,1,31,29,2,31);
                d.ink(ground);
                d.shape("M 17 6 C 8 13 16 24 25 18 C 20 31 3 24 7 12 Q 9 7 17 6 Z");
                d.gleam(22,10,5);
                break;
        }
        c.restore();
    }

    private static class Press {
        final int width = 900, height = 600;
        final byte[][] plates = new byte[4][];
        final Bitmap[] cards = new Bitmap[8];

        byte[] mask(int plate) {
            if (plates[plate] != null) return plates[plate];
            Bitmap b = Bitmap.createBitmap(width,height,Bitmap.Config.ARGB_8888);
            Canvas c = new Canvas(b);
            Printmaker d = new Printmaker(c);
            c.clipRect(29,25,871,575);
            switch(plate) {
                case 0: d.bath(); break;
                case 1: d.bridge(); break;
                case 2: d.fish(); break;
                case 3: d.moon(); break;
            }
            int[] data = new int[width * height];
            b.getPixels(data,0,width,0,0,width,height);
            b.recycle();
            byte[] m = new byte[data.length];
            int state = 77233 + plate * 983;
            for (int i=0;i<data.length;i++) {
                int a = data[i] >>> 24;
                if (i > width * 2 && i < data.length - width * 2) {
                    state = noise(state);
                    int j = i + (state&1) - ((state>>1)&1) + width * (((state>>2)&1) - ((state>>3)&1));
                    a = (a + (data[j] >>> 24)) / 2;
                    if ((state & 0xff00) < 0x0400) a /= 2;
                }
                m[i] = (byte)a;
            }
            plates[plate] = m;
            return m;
        }

        static int noise(int x) {
            x ^= x << 13;
            x ^= x >>> 17;
            return x ^ (x << 5);
        }

        static int interpolate(int a,int b,int fraction) {
            if (fraction == 0) return a;
            if (fraction == 255) return b;
            int r = 256-fraction;
            int rb = (((a & 0x00ff00ff)*r + (b & 0x00ff00ff)*fraction) >>> 8) & 0x00ff00ff;
            int g = (((a & 0x0000ff00)*r + (b & 0x0000ff00)*fraction) >>> 8) & 0x0000ff00;
            return 0xff000000 | rb | g;
        }

        Bitmap print(int key) {
            if (cards[key] != null) return cards[key];
            byte[] base = mask(key & 1);
            byte[] top = mask(2 + ((key>>1) & 1));
            boolean left = (key & 4) == 0;
            int[] pixels = new int[width * height];
            final int paper = 0xfffaebcb, indigo = 0xff20477f, red = RED, overprint = 0xff681846;
            int state = 1376009;
            for (int y=0; y<height; y++) {
                for (int x=0; x<width; x++) {
                    state = noise(state);
                    int index = width*y + x;
                    int a = base[index] & 255;
                    int b = top[width*y + (left ? width-x-1 : x)] & 255;
                    int ink = interpolate(interpolate(paper,indigo,a),interpolate(red,overprint,a),b);
                    int texture = (state >>> 24) - 128;
                    pixels[index] = varied(ink, texture >> (a+b == 0 ? 4 : 3));
                }
            }
            Bitmap out = Bitmap.createBitmap(width,height,Bitmap.Config.ARGB_8888);
            out.setPixels(pixels,0,width,0,0,width,height);
            Canvas c = new Canvas(out);
            Paint fibre = pen();
            Random rng = new Random(2943);
            for (int i=0;i<3900;i++) {
                float x = rng.nextInt(width), y = rng.nextInt(height);
                fibre.setColor(i%6 == 0 ? 0x36905a31 : i%7 == 0 ? 0xa0fbeccf : 0x38ffedcd);
                fibre.setStrokeWidth(.7f+rng.nextFloat()*2.2f);
                c.drawLine(x,y,x + rng.nextFloat()*3.8f,y+rng.nextFloat()*2-1,fibre);
            }
            cards[key] = out;
            return out;
        }
    }


    private static class Printmaker extends Cut {
        Printmaker(Canvas c) { super(c, 0xff101010); }

        void night() {
            gleam(49,142,12);
            gleam(232,63,17);
            gleam(432,39,11);
            gleam(673,55,13);
            gleam(835,213,11);
            gleam(373,242,12);
            disk(75,164,3.5f);
            disk(332,69,4);
            disk(464,207,3.5f);
            disk(701,102,3.5f);
            disk(591,249,3.7f);
            disk(317,115,3);
            disk(57,297,3.2f);
            disk(834,90,4);
        }

        void mist(float x,float y,float f) {
            c.save();
            c.translate(x,y);
            c.scale(f,Math.abs(f));
            shape("M 0 3 C 29 -1 44 0 56 -11 C 70 -25 87 -14 92 -17 C 109 -46 139 -48 158 -23 C 174 -26 180 -17 191 -12 L 242 -8 L 221 -5 L 156 -1 Z");
            poly(36,13,169,6,217,10,101,15);
            poly(158,24,269,16,268,21);
            cut();
            curve(3.8f,"M 102 -15 Q 121 -43 143 -23 M 121 -9 L 186 -9");
            roll();
            c.restore();
        }

        void bath() {
            night();
            mist(612,259,.92f);
            mist(286,259,-.73f);

            // Brick stack. It catches the fan, but misses the face and all three bubbles.
            shape("M 83 103 C 79 92 56 99 38 82 Q 51 86 67 83 Q 97 81 102 103 Z");
            curve(3.5f,"M 70 105 Q 58 97 36 101");
            poly(65,112,121,112,146,380,40,380);
            bar(55,108,131,124);
            cut();
            for (int y=145;y<344;y+=66) {
                int w = (y-111)/11;
                poly(65-w,y,121+w,y+1,124+w,y+28,62-w,y+29);
                line(3,65-w,y-7,120+w,y-6);
                line(3,64-w,y+34,120+w,y+35);
            }
            line(4,59,119,127,119);
            line(3,74,130,61,301);
            roll();
            line(4,124,135,144,324);
            line(3,132,135,152,324);
            for(int y=140;y<320;y+=14) line(3,122+(y-130)*.10f,y,134+(y-130)*.1f,y-1);

            // Cables, rooftops and ventilators behind the tiled eaves.
            line(9,798,293,805,475);
            line(6,767,310,827,308);
            line(4,778,297,778,313);
            line(4,818,295,818,312);
            curve(4,"M 483 323 Q 643 371 778 300 M 491 336 Q 680 379 819 300 Q 867 331 927 335");
            curve(3,"M 28 257 Q 135 339 276 307 Q 347 325 450 322");
            line(5,277,274,277,381);
            line(4,249,282,310,294);
            line(4,258,297,295,304);
            bar(709,337,750,391);
            poly(698,339,729,317,761,339);
            cut();
            line(4,711,344,747,344);
            roll();
            poly(22,367,121,314,249,367,292,366,335,400,402,397,441,567,11,566);
            poly(566,390,663,350,790,363,850,346,891,369,884,596,591,582);
            cut();
            line(5,30,377,119,330,240,380);
            line(5,632,375,664,361,794,374,849,358,882,374);
            for (int i=0;i<8;i++) {
                int x = 44 + i*22;
                float y = 335+Math.abs(x-119)*.48f;
                line(3.5f,x,y,x-1,381);
            }
            for (int i=0;i<9;i++) line(3.5f,674+19*i,375+i,665+19*i,402);
            line(5,28,390,186,390,215,409);
            line(4,646,409,821,410,888,392);
            bar(104,406,108,471);
            bar(732,415,737,469);
            for(int i=0;i<6;i++) {
                line(3.4f,45,405+7*i,89,405+7*i);
                line(3.4f,121,405+7*i,179,405+7*i);
                line(3.4f,747,422+7*i,804,422+7*i);
            }

            // Bright edge keeps the main gable distinct from the houses behind it.
            poly(188,402,433,291,468,291,708,402,699,430,195,430);
            roll();
            poly(199,400,431,300,468,300,696,402,691,417,667,420,655,582,235,582,232,420,208,417);
            poly(429,293,469,293,482,308,415,308);
            cut();
            line(5,210,402,450,306,686,403);
            line(5,225,411,450,321,675,411);
            line(3,265,413,450,340,632,412);
            for(int i=0;i<9;i++) {
                float x = 267+16*i;
                float y = 418-(x-267)*.394f;
                line(3.7f,x,y,x,y+10+(i%3)*5);
                line(3.7f,900-x,y,900-x,y+10+((i+2)%3)*5);
            }
            for (int i=0;i<6;i++) {
                float x=258+21*i;
                bar(x,449,x+4,471);
                bar(896-x,449,900-x,471);
            }
            // Only the circular bath window is lit.
            disk(450,415,46);
            ring(450,415,54,4.5f);
            roll();
            shape("M 418 423 Q 449 430 482 422 C 476 456 426 456 418 423 Z");
            for(int i=-1;i<2;i++) {
                c.save();
                c.translate(450+17*i,410+(i==0?-3:0));
                shape("M 0 9 C -19 -6 5 -14 1 -25 C 17 -10 -6 -8 0 9 Z");
                c.restore();
            }
            cut();
            line(3,429,434,449,438);
            line(5,250,479,646,479);
            line(3.4f,262,490,639,490);
            poly(367,497,533,497,533,571,526,571,524,503,374,503,374,573,367,573);
            line(4,450,504,450,577);
            for (int i=0;i<8;i++) {
                int x=383+17*i;
                if (i!=4) line(3,x,508,x,564);
            }
            for(int i=0;i<9;i++) {
                int y=503+i*7;
                line(3,264,y,344,y);
                line(3,551,y,629,y);
            }
            poly(0,463,225,442,277,490,238,589,7,590);
            poly(618,485,706,444,900,469,886,596,633,595);
            roll();
            poly(0,474,221,451,267,485,248,497,247,581,0,581);
            poly(635,484,708,452,889,478,887,588,647,585);
            cut();
            line(5,30,486,215,465,253,485);
            line(5,649,485,709,467,884,492);
            line(4,30,497,218,480);
            line(4,670,488,709,480,884,504);
            for (int i=0;i<9;i++) {
                line(4,47+20*i,508-i*1.7f,47+20*i,558-i*.65f);
                line(4,691+20*i,496+i*2,691+20*i,557+i);
            }
            line(5,239,570,423,570);
            line(5,493,571,645,571);
            roll();
        }


        void arch(boolean water) {
            c.save();
            if (water) {
                c.translate(0,880);
                c.scale(1,-1);
            }
            c.clipRect(0,282,800,440);
            bar(19,311,753,443);
            poly(751,402,766,417,769,445,744,445);
            cut();
            for(int i=0;i<3;i++) {
                float x=165+i*237;
                disk(x,440,95);
                ring(x,440,105,4);
                if (!water) {
                    for(int j=-6;j<=6;j++) {
                        c.save();
                        c.rotate(j*13,x,440);
                        bar(x-1.5f,334,x+1.5f,346);
                        c.restore();
                    }
                }
            }
            if (!water) {
                bar(30,320,755,325);
                for (int x=51;x<758;x+=235) {
                    line(3.5f,x-9,391,x-9,434);
                    line(3.5f,x+9,392,x+9,434);
                    line(3.5f,x-15,401,x+14,401);
                    line(3.5f,x-17,423,x+13,423);
                    disk(x,369,10);
                    roll();
                    disk(x,369,5);
                    cut();
                }
            } else {
                Random rng = new Random(656);
                for(int j=0;j<110;j++) {
                    int x=rng.nextInt(770);
                    int y=310+rng.nextInt(129);
                    line(1+rng.nextInt(5),x,y,x+rng.nextInt(45),y);
                }
            }
            roll();
            c.restore();
        }

        void willow(int startX,int startY,int offset,int length,int count) {
            Path branch = new Path();
            branch.moveTo(startX,startY);
            for(int i=0;i<count;i++) {
                float t=(i+1f)/count;
                float x=startX+offset*t+(float)Math.sin(t*5.8)*7;
                float y=startY+length*t;
                branch.lineTo(x,y);
                c.save();
                c.translate(x,y);
                c.scale((i%2==0?1:-1)*.95f,1);
                c.rotate((i%4)*3);
                shape("M 0 0 C 6 9 20 11 15 45 C 12 29 1 29 0 0 Z");
                c.restore();
            }
            p.setStyle(Paint.Style.STROKE);
            p.setStrokeWidth(4.2f);
            c.drawPath(branch,p);
        }

        void bridge() {
            night();
            shape("M 15 270 Q 24 244 65 245 Q 79 215 123 254 Q 150 252 163 275 L 227 287 L 271 304 L 260 316 L 12 320 Z");
            cut();
            curve(4,"M 26 264 Q 56 238 73 261 Q 100 256 109 273 M 75 246 Q 88 238 102 248");
            roll();
            shape("M 530 308 L 607 281 L 628 285 Q 655 264 678 280 L 711 268 L 748 284 L 759 313 Z");
            arch(false);
            arch(true);
            bar(23,300,752,313);
            line(7,28,267,752,267);
            line(4,33,273,747,273);
            for(int x=46;x<750;x+=27) bar(x,266,x+6,303);
            for(int x=47;x<752;x+=118) {
                bar(x-8,252,x+8,304);
                poly(x-14,257,x-13,249,x,242,x+13,249,x+14,257);
                bar(x-13,291,x+13,304);
            }
            // One old lamp marks the entrance to the bridge.
            c.save();
            c.translate(48,237);
            bar(-4,-18,4,16);
            poly(-10,-16,-14,-43,14,-43,10,-16);
            poly(-20,-42,0,-59,20,-42);
            cut();
            poly(-8,-39,8,-39,6,-22,-6,-22);
            roll();
            c.restore();
            cut();
            line(5,32,307,751,307);
            for(int i=0;i<3;i++) {
                float x=166+237*i;
                line(4,x-32,432,x+37,432);
            }
            roll();
            // Middle of each reflected ring is kept open except for a few ripples.
            for (int i=0;i<3;i++) {
                int x=165+237*i;
                poly(x-114,437,x-24,437,x+8,440,x+117,438,x+109,445,x+60,442,x-29,446,x-99,443);
                line(4.5f,x-102,455,x-55,455);
                line(3,x+30,463,x+111,463);
                line(4.5f,x-42,482,x-20,482);
                line(4,x+33,504,x+83,504);
                line(3,x-84,498,x-54,498);
                line(3,x-5,513,x+13,513);
                gleam(x+11,463,11);
            }
            bar(15,568,900,582);
            // Willow bending from the right bank. Last shoot touches the current.
            shape("M 899 94 C 809 128 858 230 830 301 Q 832 379 802 445 L 892 451 Z");
            shape("M 892 96 C 826 98 780 148 733 205 C 792 160 847 138 894 155 Z");
            cut();
            curve(5,"M 815 439 C 880 299 801 245 877 128 M 834 447 Q 857 385 852 310");
            curve(4,"M 860 118 Q 826 119 781 161 M 848 420 L 873 364");
            roll();
            willow(767,175,-6,226,10);
            willow(791,151,10,229,10);
            willow(815,135,-2,146,7);
            willow(842,128,-5,96,5);
            for(int i=0;i<10;i++) {
                float y=457+12*i;
                float x=728+(i%4)*24;
                poly(x,y,x+74,y-4,x+180,y+3,x+6,y+4);
            }
            line(5,742,439,878,439);
            line(4,751,449,840,449);
            line(4,706,543,879,543);
        }

        void fish() {
            c.save();
            c.translate(56.25f,9);
            c.scale(.875f,.875f);
            // Broad, fluted fan tail with a scalloped outer edge.
            shape("M 329 182 C 245 223 226 94 69 82 Q 111 122 66 149 Q 100 170 48 209 Q 103 222 56 263 Q 116 268 68 331 C 191 348 244 242 321 241 Z");
            cut();
            shape("M 104 103 C 171 108 217 190 265 196 C 194 193 181 131 104 103 Z");
            shape("M 96 141 C 151 145 204 198 263 205 C 188 206 163 163 96 141 Z");
            shape("M 94 175 Q 154 196 228 211 Q 140 210 94 175 Z");
            shape("M 84 207 Q 171 228 267 215 Q 170 242 84 207 Z");
            shape("M 93 251 C 161 246 189 239 242 227 Q 150 266 93 251 Z");
            shape("M 95 306 C 160 292 206 249 269 231 C 200 262 173 304 95 306 Z");
            curve(4,"M 117 284 Q 159 273 196 254 M 125 129 Q 151 143 164 156 M 110 196 L 145 207");
            roll();

            // Flowing dorsal sail and the two lower fins.
            shape("M 314 175 C 389 122 351 92 302 77 Q 362 80 423 53 Q 449 62 471 42 Q 501 63 541 51 Q 522 88 566 129 Z");
            cut();
            shape("M 353 89 C 389 95 389 118 366 146 Q 390 100 353 89 Z");
            shape("M 388 78 Q 433 84 403 135 Q 414 91 388 78 Z");
            shape("M 423 69 Q 458 85 444 120 Q 442 84 423 69 Z");
            shape("M 470 57 Q 500 79 484 115 Q 483 82 470 57 Z");
            line(4,511,69,514,108);
            roll();
            shape("M 324 245 C 329 278 297 302 251 313 Q 318 322 358 309 Q 348 323 333 336 Q 399 323 413 278 Z");
            cut();
            shape("M 290 310 Q 347 295 353 261 Q 362 300 290 310 Z");
            shape("M 352 311 Q 376 289 376 273 Q 388 298 352 311 Z");
            roll();

            // Raised forehead, short mouth and deep belly of a crucian carp.
            String body = "M 254 194 C 323 193 356 104 509 93 C 613 86 653 98 698 135 Q 713 149 731 148 C 746 150 748 162 730 170 Q 749 182 724 189 C 702 267 594 324 478 315 C 365 307 315 241 252 237 Z";
            shape(body);
            cut();
            shape("M 276 193 C 323 185 378 88 550 94 Q 382 112 276 201 Z");
            shape("M 284 241 C 373 271 419 330 543 301 C 449 342 362 278 284 241 Z");

            // Hand cut arcs are staggered along the body's bend.
            c.save();
            c.clipPath(outlineFish());
            c.rotate(-7,448,208);
            int[] starts = {423,368,335,307,336,389};
            int[] depths = {4,6,7,8,7,5};
            for(int i=0;i<6;i++) {
                for(int j=0;j<depths[i];j++) {
                    c.save();
                    c.translate(starts[i] + j*34,137+i*28);
                    c.rotate((j-3)*2.4f);
                    shape("M 6 -15 C -13 -9 -13 7 5 15 C -23 12 -23 -9 6 -15 Z");
                    if ((i+j)%3 == 0) disk(-1,0,3.3f);
                    c.restore();
                }
            }
            c.restore();
            shape("M 594 124 C 550 171 562 240 623 251 C 548 258 528 171 594 124 Z");
            curve(4,"M 584 178 Q 578 205 605 227 M 611 234 L 624 239");
            shape("M 675 161 Q 696 176 732 165 L 733 173 Q 692 184 675 161 Z");
            curve(5,"M 684 194 Q 702 200 716 189");
            disk(644,155,25);
            roll();
            disk(648,154,15);
            cut();
            disk(653,148,5);
            line(4,660,207,674,199);
            line(4,665,215,681,207);
            line(4,671,223,683,217);
            shape("M 538 252 Q 477 219 438 226 Q 485 247 472 289 Q 494 268 538 252 Z");
            roll();

            // A long trailing pectoral reaches into the roof or the bridge.
            shape("M 572 242 C 503 219 492 283 482 314 Q 467 354 418 376 Q 474 376 507 344 L 497 376 Q 531 368 556 330 Q 561 342 547 363 Q 602 325 572 242 Z");
            cut();
            shape("M 574 239 C 507 218 487 291 481 313 Q 516 233 574 249 Z");
            shape("M 537 259 C 495 300 529 323 455 366 C 513 325 488 293 537 259 Z");
            shape("M 555 258 Q 553 325 511 356 Q 542 321 555 258 Z");
            curve(4,"M 568 270 Q 578 298 567 320");
            roll();

            ring(766,138,12,7);
            ring(799,97,17,7);
            ring(841,53,22,8);
            c.restore();
        }

        private Path outlineFish() {
            Path p = new Path();
            p.moveTo(271,210);
            p.cubicTo(354,174,377,108,569,110);
            p.quadTo(509,173,568,242);
            p.cubicTo(519,332,355,267,271,210);
            p.close();
            return p;
        }

        void moon() {
            // A long sagging loop ties the upper horn to the high corner of the envelope.
            curve(6.3f,"M 555 50 C 494 65 467 200 376 176 C 332 164 355 107 386 134 C 422 167 336 183 298 125");
            c.save();
            c.translate(232,185);
            c.rotate(-9);
            poly(-75,-49,75,-49,75,49,-75,49);
            cut();
            line(8,-65,-39,0,9,65,-39);
            line(6,-65,39,-13,0);
            line(6,65,39,13,0);
            roll();
            disk(0,8,13);
            cut();
            disk(0,8,6);
            roll();
            c.restore();
            disk(298,125,7);
            curve(4,"M 298 125 Q 294 113 282 110");
            c.save();
            c.translate(-23,0);
            // A crescent, left open all the way to both fine tips.
            shape("M 576 50 C 691 18 794 131 753 249 C 706 383 530 377 477 235 C 574 342 730 259 706 148 C 692 84 639 58 576 50 Z");
            cut();
            shape("M 629 54 C 748 68 801 230 695 307 C 793 218 733 80 629 54 Z");
            shape("M 512 279 C 581 329 683 296 707 213 C 693 301 583 343 512 279 Z");
            curve(4,"M 560 319 Q 611 344 683 312 M 709 168 Q 715 144 703 121");
            gleam(725,217,18);
            disk(717,242,4);
            disk(739,198,4);
            roll();
            disk(579,50,6);
            c.restore();
        }
    }
}
