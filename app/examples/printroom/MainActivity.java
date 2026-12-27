package studio.app;

import android.app.Activity;
import android.graphics.Bitmap;
import android.graphics.Canvas;
import android.graphics.Color;
import android.graphics.LinearGradient;
import android.graphics.Paint;
import android.graphics.Path;
import android.graphics.RadialGradient;
import android.graphics.Shader;
import android.graphics.Typeface;
import android.graphics.drawable.GradientDrawable;
import android.graphics.drawable.RippleDrawable;
import android.graphics.drawable.ColorDrawable;
import android.content.res.ColorStateList;
import android.os.Bundle;
import android.text.SpannableString;
import android.text.Spanned;
import android.text.style.BackgroundColorSpan;
import android.text.style.ForegroundColorSpan;
import android.text.style.StyleSpan;
import android.util.TypedValue;
import android.view.Gravity;
import android.view.View;
import android.view.ViewGroup;
import android.view.WindowInsets;
import android.window.OnBackInvokedDispatcher;
import android.widget.Button;
import android.widget.CheckBox;
import android.widget.FrameLayout;
import android.widget.ImageView;
import android.widget.LinearLayout;
import android.widget.ScrollView;
import android.widget.TextView;
import java.util.ArrayList;
import java.util.Arrays;
import java.util.List;
import java.util.Random;

public class MainActivity extends Activity {
    // Position in the negative strip identifies the artwork, never the filename cue.
    private static final String[] FILES = {
        "첫차_새벽기차를기다리는사람들_청리역_흐린아침_색상교정_무광_16x20_최종.tif",
        "202612_한낮의기억_소나기지난골목_촬영원본_북쪽_빛조절_인화검토_장지_16x20.tif",
        "202612_해질녘의수평선_시골역너머로_장노출_인화승인_무광_교정완료_07.tif",
        "막차_새벽기차를기다리는사람들_청리역_흐린아침_색상교정_무광_16x20_최종.tif",
        "202612_한낮의기억_소나기지난골목_촬영원본_남쪽_빛조절_인화검토_장지_16x20.tif",
        "202612_해질녘의수평선_시골역너머로_장노출_인화승인_무광_교정완료_08.tif"
    };
    private static class Caption {
        String title;
        String cue;
        final List<int[]> marks = new ArrayList<>();

        private static String[] parts(String name) {
            int dot = name.lastIndexOf('.');
            if (dot < 1) dot = name.length();
            String[] tokens = name.substring(0, dot).split("_", -1);
            String[] withSuffix = Arrays.copyOf(tokens, tokens.length + 1);
            withSuffix[tokens.length] = name.substring(dot);
            return withSuffix;
        }
        private Caption(String name, String[] family) {
            String[] words = parts(name);
            boolean[] changed = new boolean[words.length];
            // Compare like-shaped filenames. Collect every varying field, including extensions.
            for (String sibling : family) {
                if (sibling.equals(name)) continue;
                String[] other = parts(sibling);
                if (other.length != words.length) continue;
                int common = 0;
                for (int k = 0; k < words.length-1; k++)
                    if (words[k].equals(other[k]) && !words[k].isEmpty()) common++;
                if (common == 0 || common * 2 < words.length-1) continue;
                for (int k = 0; k < words.length; k++)
                    changed[k] |= !words[k].equals(other[k]);
            }
            StringBuilder differences = new StringBuilder();
            int start = 0;
            for (int k=0; k<words.length; k++) {
                String token = words[k];
                if (changed[k] && !token.isEmpty()) {
                    if (differences.length() > 0) differences.append('_');
                    differences.append(token);
                    marks.add(new int[] {start, start + token.length()});
                } else if (title == null && k < words.length-1 && !token.isEmpty()
                        && Character.isLetter(token.codePointAt(0))
                        && token.codePointCount(0, token.length()) <= 8) {
                    title = token;
                }
                start += token.length() + (k < words.length-2 ? 1 : 0);
            }
            cue = differences.toString();
            if (title == null || cue.isEmpty()) full(name);
        }
        private void full(String name) {
            title = "";
            cue = name;
        }
        static Caption[] make(String[] names) {
            Caption[] out = new Caption[names.length];
            for (int i=0; i<out.length; i++) out[i] = new Caption(names[i], names);
            // Never rely on a shortened caption if it identifies more than one file.
            boolean[] duplicate = new boolean[out.length];
            for (int i=0; i<out.length; i++) {
                for (int j=0; j<i; j++) {
                    if (out[i].title.equals(out[j].title) && out[i].cue.equals(out[j].cue))
                        duplicate[i] = duplicate[j] = true;
                }
            }
            for (int i=0; i<out.length; i++) if (duplicate[i]) out[i].full(names[i]);
            return out;
        }
    }

    private static final Caption[] LABELS = Caption.make(FILES);
    private static final int PAPER = 0xfffcfaf5, INK = 0xff202723, MUTED = 0xff515a56,
        RED = 0xffb43721, SIGNAL = 0xffd94226, LINE = 0xffdeded6, FAINT = 0xffedede7;
    private static final int FILL = ViewGroup.LayoutParams.MATCH_PARENT,
        AUTO = ViewGroup.LayoutParams.WRAP_CONTENT, LIMIT = 3;
    private final Bitmap[] plates = new Bitmap[3];
    private final ArrayList<Integer> envelope = new ArrayList<>();
    private final Toggle[] toggles = new Toggle[FILES.length];
    private final View[] rows = new View[FILES.length];
    private final View[] openings = new View[FILES.length];
    private LinearLayout root, footer;
    private ScrollView scroll;
    private int columns, margin;
    private enum Page { ROLL, PROOF, CHANGE, SEALED }
    private Page page = Page.ROLL;
    private int active, first, offset, pageScroll, focus = -1;
    private boolean index, fromProof;

    @Override public void onCreate(Bundle saved) {
        super.onCreate(saved);
        requestWindowFeature(android.view.Window.FEATURE_NO_TITLE);
        if (saved != null) {
            envelope.addAll(saved.getIntegerArrayList("envelope"));
            page = Page.valueOf(saved.getString("page"));
            first = saved.getInt("first");
            offset = saved.getInt("offset");
            active = saved.getInt("active");
            focus = saved.getInt("focus");
            index = saved.getBoolean("index");
            fromProof = saved.getBoolean("fromProof");
            pageScroll = saved.getInt("pageScroll");
        }
        root = stack(true);
        root.setBackgroundColor(PAPER);
        root.setOnApplyWindowInsetsListener((v, window) -> {
            android.graphics.Insets safe = window.getInsets(
                WindowInsets.Type.systemBars() | WindowInsets.Type.displayCutout());
            root.setPadding(safe.left, safe.top, safe.right, safe.bottom);
            return window;
        });
        setContentView(root);
        render();
    }

    private int dp(float n) { return Math.round(n * getResources().getDisplayMetrics().density); }
    private float sp(float n) {
        return TypedValue.applyDimension(TypedValue.COMPLEX_UNIT_SP, n,
            getResources().getDisplayMetrics());
    }
    private LinearLayout stack(boolean vertical) {
        LinearLayout v = new LinearLayout(this);
        v.setOrientation(vertical ? LinearLayout.VERTICAL : LinearLayout.HORIZONTAL);
        if (!vertical) v.setGravity(Gravity.CENTER_VERTICAL);
        return v;
    }
    private void add(LinearLayout parent, View child, int w, int h) {
        parent.addView(child, new LinearLayout.LayoutParams(w,h));
    }
    private void stretch(LinearLayout parent, View child) {
        if (parent.getOrientation() == LinearLayout.VERTICAL)
            parent.addView(child, new LinearLayout.LayoutParams(FILL, 0, 1));
        else parent.addView(child, new LinearLayout.LayoutParams(0, AUTO, 1));
    }
    private TextView text(CharSequence value, float size, int color, boolean bold) {
        TextView t = new TextView(this);
        t.setTextSize(TypedValue.COMPLEX_UNIT_SP, size);
        t.setTextColor(color);
        t.setText(value);
        t.setTypeface(Typeface.create("sans-serif", bold ? Typeface.BOLD : Typeface.NORMAL));
        t.setIncludeFontPadding(false);
        t.setBreakStrategy(android.text.Layout.BREAK_STRATEGY_SIMPLE);
        t.setHyphenationFrequency(android.text.Layout.HYPHENATION_FREQUENCY_NONE);
        return t;
    }
    private void action(View v, String description, Runnable callback) {
        if (description != null) v.setContentDescription(description);
        v.setOnClickListener(button -> callback.run());
        v.setFocusable(true);
        v.setForeground(new RippleDrawable(ColorStateList.valueOf(0x2023201d),
            null, new ColorDrawable(Color.WHITE)));
    }
    private GradientDrawable tile(int color, int corner, int edge) {
        GradientDrawable background = new GradientDrawable();
        background.setColor(color);
        background.setCornerRadius(dp(corner));
        if (edge != 0) background.setStroke(dp(1),edge);
        return background;
    }
    private Button button(String name, int fill, int color, Runnable callback) {
        Button v = new Button(this);
        v.setAllCaps(false);
        v.setText(name);
        v.setGravity(Gravity.CENTER);
        v.setTextSize(16);
        v.setTypeface(Typeface.DEFAULT_BOLD);
        v.setTextColor(color);
        v.setStateListAnimator(null);
        v.setElevation(0);
        v.setLetterSpacing(0);
        v.setIncludeFontPadding(false);
        v.setMinWidth(0);
        v.setMinHeight(dp(52));
        v.setPadding(dp(12),dp(10),dp(12),dp(10));
        v.setBackground(tile(fill,9,0));
        action(v,null,callback);
        return v;
    }
    private void rule(LinearLayout parent) {
        View v = new View(this);
        v.setBackgroundColor(LINE);
        add(parent,v,FILL,dp(1));
    }

    private enum Mark { SEAL, LIST, GRID, BACK, POUCH }
    private class Symbol extends View {
        private final Mark mark;
        private final Paint p = new Paint(Paint.ANTI_ALIAS_FLAG);
        Symbol(Mark mark) { super(MainActivity.this); this.mark = mark; }
        @Override protected void onDraw(Canvas c) {
            c.save();
            float k = Math.min(getWidth(),getHeight())/(mark==Mark.BACK?48f:32f);
            c.translate(getWidth()/2f-16*k,getHeight()/2f-16*k);
            c.scale(k,k);
            p.setColor(INK);
            p.setStrokeWidth(2.2f);
            p.setStyle(Paint.Style.STROKE);
            p.setStrokeCap(Paint.Cap.ROUND);
            p.setStrokeJoin(Paint.Join.ROUND);
            if (mark == Mark.SEAL) {
                p.setStyle(Paint.Style.FILL);
                p.setColor(SIGNAL);
                c.drawCircle(16,16,16,p);
                p.setColor(PAPER);
                Path mountain = new Path();
                mountain.moveTo(-1,11);
                mountain.lineTo(16,21);
                mountain.lineTo(33,11);
                mountain.lineTo(33,15);
                mountain.lineTo(16,25);
                mountain.lineTo(-1,15);
                mountain.close();
                c.drawPath(mountain,p);
                c.drawCircle(16,10.6f,4.4f,p);
            } else if (mark == Mark.GRID) {
                for(int i=0;i<4;i++) {
                    int x=4+14*(i%2), y=4+14*(i/2);
                    c.drawRoundRect(x,y,x+10,y+10,1,1,p);
                }
            } else if (mark == Mark.LIST) {
                for (int i=7;i<=25;i+=9) {
                    c.drawLine(11,i,28,i,p);
                    c.drawCircle(5,i,0.95f,p);
                }
            } else if (mark == Mark.BACK) {
                c.drawLine(26,16,5,16,p);
                c.drawLine(5,16,15,6,p);
                c.drawLine(5,16,15,26,p);
            } else {
                c.drawRoundRect(2,7,30,26,2,2,p);
                c.drawLine(3,9,16,18,p);
                c.drawLine(29,9,16,18,p);
            }
            c.restore();
        }
    }
    private Bitmap plate(int i) {
        int image = i % plates.length;
        if (plates[image] == null) plates[image] = Press.print(image);
        return plates[image];
    }

    private ImageView image(int i) {
        ImageView v = new ImageView(this) {
            @Override protected void onMeasure(int width, int height) {
                int w=MeasureSpec.getSize(width);
                setMeasuredDimension(w, resolveSize(Math.round(w*0.7f), height));
            }
        };
        v.setScaleType(ImageView.ScaleType.FIT_CENTER);
        v.setImageBitmap(plate(i));
        v.setImportantForAccessibility(View.IMPORTANT_FOR_ACCESSIBILITY_NO);
        return v;
    }

    private final class Toggle extends CheckBox {
        private final int item;
        private final Paint p = new Paint(Paint.ANTI_ALIAS_FLAG);

        Toggle(int i) {
            super(MainActivity.this);
            item = i;
            setButtonDrawable(null);
            setBackground(null);
            setMinWidth(dp(48));
            setMinHeight(dp(48));
            setPadding(0,0,0,0);
            setOnClickListener(v -> pick(i));
            setFocusable(true);
            setForeground(new RippleDrawable(ColorStateList.valueOf(0x2023201d), null, tile(Color.WHITE,24,0)));
            sync();
        }
        void sync() {
            boolean inside = envelope.contains(item);
            setChecked(inside);
            setSelected(inside);
            setContentDescription((inside ? "봉투에서 빼기, " :
                envelope.size() < LIMIT ? "봉투에 담기, " : "교체할 사진 고르기, ") + FILES[item]);
            invalidate();
        }
        @Override public void toggle() {
            // The envelope changes atomically inside pick(), even for a fourth tap.
        }
        @Override protected void onDraw(Canvas c) {
            c.save();
            c.translate(getWidth() - dp(17), getHeight()/2f);
            float density=getResources().getDisplayMetrics().density;
            c.scale(density,density);
            p.setStyle(Paint.Style.FILL);
            p.setColor(isChecked()? RED : 0xffeaeae2);
            c.drawCircle(0,0,16,p);
            p.setStyle(Paint.Style.STROKE);
            p.setColor(isChecked()? Color.WHITE : INK);
            p.setStrokeWidth(2.2f);
            p.setStrokeCap(Paint.Cap.ROUND);
            p.setStrokeJoin(Paint.Join.ROUND);
            if (isChecked()) {
                Path tick = new Path();
                tick.moveTo(-6,0);
                tick.lineTo(-2,4.5f);
                tick.lineTo(6.5f,-4.5f);
                c.drawPath(tick,p);
            } else {
                c.drawLine(-6,0,6,0,p);
                c.drawLine(0,-6,0,6,p);
            }
            c.restore();
        }
    }

    private int width() { return getResources().getConfiguration().screenWidthDp; }
    private boolean wide() { return width() >= 590; }
    private boolean large() { return sp(16) > dp(20); }

    private void header() {
        boolean home = page == Page.ROLL;
        LinearLayout top = stack(false);
        int h = wide() ? dp(4) : dp(14);
        top.setPadding(home || page==Page.SEALED ? margin : margin-dp(9), h, margin, h);
        if (home || page == Page.SEALED) {
            add(top, new Symbol(Mark.SEAL),dp(34),dp(34));
        } else {
            Symbol back = new Symbol(Mark.BACK);
            back.setPadding(dp(9), dp(9), dp(9), dp(9));
            action(back,"뒤로",this::goBack);
            add(top, back, dp(48), dp(48));
        }
        String caption = switch (page) {
            case ROLL -> "인화 봉투";
            case PROOF -> "인화본 보기";
            case SEALED -> "선택 완료";
            case CHANGE -> "사진 교체";
        };
        TextView heading = text(caption,large()?22:26,INK,true);
        heading.setAccessibilityHeading(true);
        heading.setMinHeight(dp(48));
        heading.setGravity(Gravity.CENTER_VERTICAL);
        heading.setPadding(home || page==Page.SEALED ? dp(10) : dp(4),0,0,0);
        heading.setLetterSpacing(-0.025f);
        stretch(top, heading);
        if (home) {
            LinearLayout mode = stack(false);
            mode.setMinimumWidth(dp(72));
            mode.setMinimumHeight(dp(48));
            mode.setGravity(Gravity.END|Gravity.CENTER_VERTICAL);
            add(mode,new Symbol(index ? Mark.GRID : Mark.LIST),dp(21),dp(21));
            TextView title = text(index ? "사진" : "파일명",15,INK,true);
            title.setPadding(dp(6),0,0,0);
            add(mode,title,AUTO,AUTO);
            action(mode,index ? "사진으로 보기" : "전체 파일명으로 보기", () -> {
                remember();
                index = !index;
                offset = 0;
                render();
            });
            add(top,mode,AUTO,AUTO);
        }
        add(root,top,FILL,AUTO);
    }

    private CharSequence spelled(int i) {
        SpannableString s=new SpannableString(FILES[i]);
        for (int[] part: LABELS[i].marks) {
            s.setSpan(new BackgroundColorSpan(0xffffe0ca),part[0],part[1],Spanned.SPAN_EXCLUSIVE_EXCLUSIVE);
            s.setSpan(new ForegroundColorSpan(0xff8d2615),part[0],part[1],Spanned.SPAN_EXCLUSIVE_EXCLUSIVE);
            s.setSpan(new StyleSpan(Typeface.BOLD),part[0],part[1],Spanned.SPAN_EXCLUSIVE_EXCLUSIVE);
        }
        return s;
    }

    private TextView filename(int i, float size) {
        TextView name = text(spelled(i),size,INK,false);
        name.setLineSpacing(dp(3),1.08f);
        return name;
    }

    private LinearLayout caption(int i) {
        LinearLayout pair = stack(true);
        Caption value = LABELS[i];
        if (!value.title.isEmpty()) add(pair,text(value.title,14,MUTED,false),FILL,AUTO);
        TextView cue = text(value.cue,17,INK,true);
        cue.setPadding(0,dp(1),0,0);
        add(pair,cue,FILL,AUTO);
        return pair;
    }

    private LinearLayout photoCard(int i) {
        LinearLayout card = stack(true);
        ImageView photo = image(i);
        add(card,photo,FILL,AUTO);
        LinearLayout base = stack(false);
        base.setPadding(0,dp(wide()?2:6),0,0);
        LinearLayout name = caption(i);
        stretch(base,name);
        Toggle toggle = new Toggle(i);
        add(base,toggle,dp(48),dp(48));
        add(card,base,FILL,AUTO);
        // Keep the check box independent of the tap area for a larger proof.
        action(card,"크게 보기, " + FILES[i],() -> open(i));
        openings[i] = card;
        toggles[i] = toggle;
        return card;
    }

    private LinearLayout indexRow(int i, boolean sealed) {
        LinearLayout line=stack(false);
        line.setPadding(0,dp(12),0,dp(12));
        LinearLayout names=stack(true);
        LinearLayout label=stack(false);
        int thumb=dp(wide()?84:65);
        add(label,image(i),thumb,Math.round(thumb*0.7f));
        if(!LABELS[i].title.isEmpty()) {
            TextView token=text(LABELS[i].title+"  "+LABELS[i].cue,16,INK,true);
            token.setPadding(dp(12),0,0,0);
            stretch(label,token);
        }
        if (!sealed) {
            Toggle check = new Toggle(i);
            toggles[i]=check;
            add(label,check,dp(48),dp(48));
            action(line,"크게 보기, "+FILES[i], () -> open(i));
            openings[i]=line;
        }
        add(names,label,FILL,AUTO);
        TextView full=filename(i,16);
        full.setPadding(0,dp(7),0,0);
        add(names,full,FILL,AUTO);
        stretch(line,names);
        return line;
    }

    private void contactSheet(LinearLayout body) {
        boolean tall = !wide() && !large() && getResources().getConfiguration().screenHeightDp >= 720;
        if (tall && !index) {
            TextView hint=text("사진을 누르면 전체 파일명이 보여요.",15,MUTED,false);
            hint.setPadding(0,0,0,dp(18));
            add(body,hint,FILL,AUTO);
        }
        int spacing = dp(14);
        columns = index ? 1 : Math.max(1, Math.min(3,
            (dp(width()) - margin*2 + spacing) / (Math.round(sp(14)*7) + dp(49) + spacing)));
        for (int i=0; i<FILES.length; i+=columns) {
            LinearLayout row = stack(false);
            row.setGravity(Gravity.TOP);
            if (index && i>0) rule(body);
            add(body,row,FILL,AUTO);
            for (int j=0;j<columns;j++) {
                int n=i+j;
                if (j>0) add(row,new View(this),spacing,dp(1));
                if (n<FILES.length) {
                    rows[n]=row;
                    stretch(row,index ? indexRow(n,false) : photoCard(n));
                } else stretch(row,new View(this));
            }
            if (!index && i+columns<FILES.length) row.setPadding(0,0,0,dp(wide()?8:tall?21:14));
        }
    }

    private void refresh() {
        for (int i = 0; i < FILES.length; i++) {
            if (toggles[i]==null) continue;
            toggles[i].sync();
            openings[i].setSelected(envelope.contains(i));
        }
        footer.removeAllViews();
        int n = envelope.size();
        LinearLayout count=stack(false);
        count.setAccessibilityLiveRegion(View.ACCESSIBILITY_LIVE_REGION_POLITE);
        count.setContentDescription("3장 중 " + n + "장 담음");
        add(count,new Symbol(Mark.POUCH),dp(29),dp(29));
        TextView number = text(Integer.toString(n),21,n==0?INK:RED,true);
        number.setPadding(dp(10),0,0,0);
        add(count,number,AUTO,AUTO);
        add(count,text(" / 3장",16,MUTED,false),AUTO,AUTO);
        stretch(footer,count);
        Button done=button("선택 확정", n==0?FAINT:INK, n==0?MUTED:PAPER, this::seal);
        done.setEnabled(n>0);
        done.setMinWidth(dp(large()?130:wide()?203:154));
        add(footer,done,AUTO,AUTO);
    }
    private void remember() {
        if (page!=Page.ROLL || scroll==null) return;
        int top=scroll.getScrollY();
        first=0;
        for (int i=0; i<rows.length; i+=columns) {
            if (rows[i].getTop() <= top) first=i;
        }
        offset=top-rows[first].getTop();
    }

    @Override protected void onSaveInstanceState(Bundle out) {
        remember();
        out.putString("page",page.name());
        out.putIntegerArrayList("envelope", new ArrayList<>(envelope));
        out.putBoolean("index",index);
        out.putBoolean("fromProof",fromProof);
        out.putInt("first",first);
        out.putInt("offset",offset);
        out.putInt("active",active);
        out.putInt("focus",focus);
        out.putInt("pageScroll",scroll.getScrollY());
        super.onSaveInstanceState(out);
    }

    private final android.window.OnBackInvokedCallback back = this::goBack;
    private void render() {
        getOnBackInvokedDispatcher().unregisterOnBackInvokedCallback(back);
        if (page != Page.ROLL)
            getOnBackInvokedDispatcher().registerOnBackInvokedCallback(
                OnBackInvokedDispatcher.PRIORITY_DEFAULT,back);
        root.removeAllViews();
        Arrays.fill(toggles,null);
        Arrays.fill(rows,null);
        Arrays.fill(openings,null);
        margin=dp(wide()?48:18);
        header();
        scroll=new ScrollView(this);
        scroll.setVerticalScrollBarEnabled(false);
        scroll.setFillViewport(true);
        stretch(root,scroll);
        LinearLayout body=stack(true);
        body.setPadding(margin,0,margin,0);
        scroll.addView(body, new FrameLayout.LayoutParams(FILL,AUTO));
        rule(root);
        footer=stack(false);
        footer.setPadding(margin,dp(wide()?8:12),margin,dp(wide()?8:14));
        add(root,footer,FILL,AUTO);
        switch(page) {
            case ROLL:
                contactSheet(body);
                refresh();
                break;
            case PROOF:
                proof(body);
                break;
            case CHANGE:
                exchange(body);
                break;
            case SEALED:
                finished(body);
                break;
        }
        scroll.addOnLayoutChangeListener(new View.OnLayoutChangeListener() {
            @Override public void onLayoutChange(View target,int l,int t,int r,int b,
                    int previousLeft,int previousTop,int previousRight,int previousBottom) {
                target.removeOnLayoutChangeListener(this);
                if (target!=scroll) return;
                if (page==Page.ROLL) {
                    int top = first==0 && offset<=0 ? 0 : rows[first].getTop()+Math.min(offset,rows[first].getHeight()-1);
                    scroll.scrollTo(0,Math.max(0,top));
                    if (focus>=0 && !scroll.isInTouchMode()) toggles[focus].requestFocus();
                } else scroll.scrollTo(0,pageScroll);
            }
        });
    }

    private void goTo(Page destination) {
        remember();
        page=destination;
        pageScroll=0;
        render();
    }
    private void goBack() {
        goTo(page==Page.CHANGE && fromProof ? Page.PROOF : Page.ROLL);
    }
    private void open(int i) {
        active=i;
        focus=i;
        goTo(Page.PROOF);
    }
    private void pick(int i) {
        active=i;
        focus=i;
        if (!envelope.remove(Integer.valueOf(i))) {
            if (envelope.size()==LIMIT) {
                fromProof=page==Page.PROOF;
                goTo(Page.CHANGE);
                return;
            }
            envelope.add(i);
        }
        if (page==Page.ROLL) refresh();
        else goTo(Page.ROLL);
    }

    private void seal() {
        if (!envelope.isEmpty()) goTo(Page.SEALED);
    }

    private void proof(LinearLayout body) {
        LinearLayout contents = stack(!wide());
        if (wide()) {
            stretch(contents,image(active));
            add(contents,new View(this),dp(24),dp(1));
        } else add(contents,image(active),FILL,AUTO);
        LinearLayout metadata=stack(true);
        if(!LABELS[active].title.isEmpty()) {
            TextView title=text(LABELS[active].title+"  "+LABELS[active].cue,22,INK,true);
            title.setPadding(0,dp(wide()?2:23),0,dp(18));
            add(metadata,title,FILL,AUTO);
        }
        TextView kicker=text("전체 파일명",14,MUTED,true);
        kicker.setPadding(0,dp(6),0,dp(6));
        add(metadata,kicker,FILL,AUTO);
        add(metadata,filename(active,18),FILL,AUTO);
        if (wide()) stretch(contents,metadata);
        else add(contents,metadata,FILL,AUTO);
        add(body,contents,FILL,AUTO);
        String command = envelope.contains(active) ? "봉투에서 빼기"
            : envelope.size() == LIMIT ? "교체할 사진 고르기" : "봉투에 담기";
        add(footer,button(command,INK,PAPER,() -> pick(active)),FILL,AUTO);
    }

    private void exchange(LinearLayout body) {
        TextView intro=text("봉투에는 3장까지 담을 수 있어요.",16,MUTED,false);
        intro.setPadding(0,dp(5),0,dp(14));
        add(body,intro,FILL,AUTO);
        add(body,text("새로 담을 사진",14,RED,true),FILL,AUTO);
        add(body,indexRow(active,true),FILL,AUTO);
        TextView question=text("대신 뺄 사진을 고르세요.",19,INK,true);
        question.setPadding(0,dp(9),0,dp(10));
        add(body,question,FILL,AUTO);
        for (int previous : envelope) {
            rule(body);
            LinearLayout row=stack(false);
            stretch(row,indexRow(previous,true));
            Button swap = button("교체",FAINT,INK, () -> {
                envelope.set(envelope.indexOf(previous),active);
                goTo(Page.ROLL);
            });
            swap.setContentDescription(FILES[previous] + " 빼고 새 사진 담기");
            add(row,swap,AUTO,AUTO);
            add(body,row,FILL,AUTO);
        }
        add(footer,button("취소",INK,PAPER,this::goBack),FILL,AUTO);
    }

    private void finished(LinearLayout body) {
        TextView receipt=text("인화 봉투에 " + envelope.size() + "장을 담았어요.",18,INK,true);
        receipt.setPadding(0,dp(7),0,dp(16));
        add(body,receipt,FILL,AUTO);
        for (int chosen:envelope) {
            rule(body);
            add(body,indexRow(chosen,true),FILL,AUTO);
        }
        add(footer,button("선택 수정",INK,PAPER,() -> goTo(Page.ROLL)),FILL,AUTO);
    }
    /** Original screen prints, all in the same 720 × 504 coordinate system. */
    private static class Press {
        private final Random random;
        private final Bitmap paper = Bitmap.createBitmap(720, 504, Bitmap.Config.ARGB_8888);
        private final Canvas canvas = new Canvas(paper);
        private final Paint ink = new Paint(Paint.ANTI_ALIAS_FLAG);

        static Bitmap print(int scene) {
            Press p = new Press(93120 + scene);
            switch (scene) {
                case 0: p.platform(); break;
                case 1: p.alley(); break;
                default: p.sunset();
            }
            return p.grain();
        }
        Press(int seed) { random = new Random(seed); }
        private float jitter(float amount) {
            return (random.nextFloat() * 2 - 1) * amount;
        }
        private Paint fill(int rgb) {
            ink.setStyle(Paint.Style.FILL);
            ink.setColor(rgb | 0xff000000);
            return ink;
        }
        private void rect(int rgb, float x, float y, float w, float h) {
            canvas.drawRect(x, y, x + w, y + h, fill(rgb));
        }
        private void dot(int rgb, float x, float y, float radius) {
            canvas.drawCircle(x, y, radius, fill(rgb));
        }
        private void stroke(int rgb, float width, float... coords) {
            Path p = shape(coords);
            fill(rgb).setStyle(Paint.Style.STROKE);
            ink.setStrokeWidth(width);
            ink.setStrokeJoin(Paint.Join.ROUND);
            ink.setStrokeCap(Paint.Cap.ROUND);
            canvas.drawPath(p, ink);
        }
        private Path shape(float... xy) {
            Path p = new Path();
            p.moveTo(xy[0], xy[1]);
            for (int i = 2; i < xy.length; i += 2) p.lineTo(xy[i], xy[i+1]);
            return p;
        }
        private void block(int rgb, float... xy) {
            Path p = shape(xy);
            p.close();
            canvas.drawPath(p, fill(rgb));
        }
        private void wash(int top, int mid, int base, float from, float to) {
            fill(0).setShader(new LinearGradient(0, from, 0, to, new int[]{
                top | 0xff000000, mid | 0xff000000, base | 0xff000000
            }, null, Shader.TileMode.CLAMP));
            canvas.drawRect(0, from, 720, to, ink);
            ink.setShader(null);
        }
        private void light(int rgb, float x, float y, float radius, int alpha) {
            fill(0).setShader(new RadialGradient(x, y, radius,
                (alpha << 24) | rgb, rgb, Shader.TileMode.CLAMP));
            canvas.drawRect(0, 0, 720, 504, ink);
            ink.setShader(null);
        }
        private void wire(int rgb, float weight, float x1, float y1, float x2, float y2, float sag) {
            Path p = new Path();
            p.moveTo(x1, y1);
            p.quadTo((x1 + x2) / 2, (y1 + y2) / 2 + sag, x2, y2);
            fill(rgb).setStyle(Paint.Style.STROKE);
            ink.setStrokeWidth(weight);
            canvas.drawPath(p, ink);
        }
        private void ridge(int rgb, float rough, float... heights) {
            Path p = new Path();
            p.moveTo(0, 504);
            for (int i = 0; i < heights.length - 1; i++) {
                for (int j = 0; j < 24; j++) {
                    float t = j / 24f;
                    p.lineTo((i + t) * 720 / (heights.length - 1),
                        heights[i] + (heights[i + 1] - heights[i]) * (t*t*(3 - 2*t)) + jitter(rough));
                }
            }
            p.lineTo(720, heights[heights.length - 1]);
            p.lineTo(720, 504);
            canvas.drawPath(p, fill(rgb));
        }
        private void flock(int color, int x, int y, int n) {
            for (int i = 0; i < n; i++) {
                float bx = x + 30*i, by = y + jitter(20), r = 8 + jitter(4);
                stroke(color, 2, bx-r, by-3, bx, by+2, bx+r*0.7f, by-4);
            }
        }
        private void tree(int dark, int bright, float x, float y, float size) {
            rect(dark, x-size*0.05f, y, size*0.1f, size*1.7f);
            for (int i = 0; i < 48; i++) {
                float px = jitter(0.73f), py = jitter(1 - px*px);
                dot(py < -0.4f ? bright : dark, x + px*size, y + py*size, size*(0.23f+jitter(0.1f)));
            }
        }
        private void poles(int rgb, int x, int y, int h, int w) {
            rect(rgb, x - w/2f, y, w, h);
            rect(rgb, x - w*4, y + w, w*8, w*0.55f);
            for (int i = -3; i <= 3; i += 2) rect(rgb, x + i*w, y, w*0.5f, w*1.1f);
        }

        private void platform() {
            wash(0x50889c, 0xb2d2cf, 0xffdda0, 0, 295);
            light(0xffd696, 490, 136, 250, 151);
            dot(0xffefb7, 487, 142, 41);
            for (int i = 0; i < 26; i++) {
                float x = 450 + jitter(300), y = 168 + jitter(21);
                rect(0xffe5b5, x, y, 78 + jitter(72), 2 + jitter(1));
            }
            flock(0x305058, 332, 70, 4);
            ridge(0x93ada9, 1, 248,232,175,229,214,244,186,174,155);
            ridge(0x557d83, 3, 219,187,213,241,230,255,225,208);
            ridge(0x335760, 4, 254,229,251,262,264,245,240);
            for (int i = 0; i < 10; i++) {
                float x = 15 + jitter(28) + 76*i;
                rect(0xdabfa2, x, 249, 43, 21);
                block(0x233e4c, x-10,249,x+8,238,x+32,238,x+51,249);
            }
            rect(0x668686, 0, 266, 720, 238);
            block(0x20414a, 0,272,720,272,720,504,0,504);
            // Parallel rails converge at a small station on the right.
            for (int i = 0; i < 19; i++) {
                float k = (i/18f)*(i/18f), y = 277 + k*228;
                stroke(0x805d47, 2 + k*15, 527-558*k, y, 538-174*k, y);
            }
            for (int i : new int[]{-80, 266, 489, 637}) {
                block(0x142c37, 531,274,i,504,i+25,504,534,274);
                block(0xefd09a, 531,274,i,504,i+9,504,534,274);
            }
            block(0xb88f67, 538,269,720,251,720,504,642,504);
            block(0xe3c28c, 538,269,549,269,707,504,642,504);
            for (int i = 0; i < 4; i++)
                poles(0x273a40, 631 - 24*i, 155 + i*28, 133 - i*29, 5 - i);
            wire(0x233948, 3, 774,0,630,160,44);
            wire(0x233948, 2, 774,18,644,155,50);
            wire(0x233948, 2, 630,160,552,241,24);
            tree(0x1e4144,0x326160,708,181,66);
            // Vermilion carriage pulled in beneath the platform roof.
            block(0x213c49, 27,126,451,218,451,290,29,417);
            block(0x89362c, 31,142,439,225,439,282,31,403);
            block(0xe3552e, 32,233,449,256,449,281,32,391);
            block(0xffbc69, 32,277,449,262,449,269,32,303);
            for (int i=0; i<7; i++) {
                float t = 1 - (float)Math.pow(0.75, i);
                float x = 31 + t*475, y = 150 + t*93, h = 92*(1-t), w = 93*(1-t);
                block(0x142d37, x,y,x+w,y+h*0.19f,x+w,y+h,x,y+h);
                block(0xb2c5ae,x+2,y+5,x+w-3,y+h*0.23f,x+w-3,y+h*0.82f,x+2,y+h*0.82f);
            }
            rect(0xa63b27, 441,223,53,62);
            block(0xd95533,435,223,446,213,486,213,497,224,497,284,435,284);
            rect(0x243942,440,228,52,26);
            rect(0xaac4b9,443,231,19,17);
            rect(0x87aaac,467,231,20,17);
            rect(0xffd385,435,259,62,5);
            dot(0xfff5a6, 447,273,4);
            dot(0xfff5a6, 484,273,4);
            block(0x163544,0,411,440,284,133,504,0,504);
            block(0x71928b,0,336,441,282,64,504,0,504);
            block(0xffc963,0,443,433,282,60,458,0,477);
            // Canopy and waiting passengers.
            block(0x102733,0,0,110,0,384,181,0,117);
            block(0x284852,0,63,370,175,0,105);
            block(0x101f2f,0,93,384,177,384,188,0,128);
            rect(0x192e35,42,74,21,307);
            rect(0x192e35,292,162,9,143);
            stroke(0x192e35,9,44,201,136,128);
            rect(0xf9dfae, 93, 133, 104, 45);
            rect(0x20323c, 93, 167, 104, 11);
            fill(0x253541).setTextSize(24);
            ink.setTypeface(Typeface.DEFAULT_BOLD);
            canvas.drawText("청리역", 109, 160, ink);
            person(157,371,104,0x122637,0x203943);
            person(219,347,75,0xc7542e,0x1c2c32);
            person(336,298,42,0x203839,0x203839);
            block(0x172c33,0,396,46,371,77,389,0,413);
            light(0xffbc64,489,205,85,45);
        }
        private void person(float x,float y,float size,int coat,int legs) {
            canvas.save();
            canvas.translate(x,y);
            canvas.scale(size/100f,size/100f);
            dot(legs,0,-93,9);
            stroke(legs,8,-6,-39,-8,0);
            stroke(legs,8,6,-40,10,0);
            block(coat,-13,-79,0,-86,11,-78,20,-24,-18,-24);
            rect(legs,15,-51,16,25);
            canvas.restore();
        }
        private void alley() {
            wash(0x247cae, 0x78c8d7, 0xf8e79e, 0, 326);
            for (int i=0; i < 35; i++) {
                float x = 344+jitter(165), y=121+jitter(31);
                dot(i < 16 ? 0xcfdfd9 : 0xfff9da, x,y,40+jitter(22));
            }
            ridge(0x588c8d, 1, 197,164,211,194,162,132);
            ridge(0x375c60, 3, 199,186,273,192,206);
            for (int i=0; i<9; i++) {
                int x = 210 + i*36, y = 222 + (int)jitter(18);
                rect(0xffdda3,x,y,43,120);
                rect(0x24515a,x+7,y+6,14,18);
                rect(0xba5336,x-4,y-5,52,7);
            }
            tree(0x23595b,0x609649,332,259,25);
            tree(0x254543,0x83a43d,417,253,31);
            wash(0x9db6a4,0x538994,0x275369,301,504);
            block(0xe0d9af,346,297,381,301,582,504,148,504);
            block(0x89beb8,362,304,381,304,456,504,215,504);
            for (int i=0;i<135;i++) {
                float z=random.nextFloat(), y=307+z*193;
                float x=360+jitter(210*z+17);
                rect(i%4==0 ? 0x367186: i%4==1?0xfee2a0:0xe6e4c5,
                    x,y,random.nextFloat()*(z*69+8),random.nextFloat()*4);
            }
            // Wet eaves and stairs step back towards the bend in the alley.
            block(0x254759,0,86,225,154,225,342,0,474);
            block(0x235062,0,414,292,315,234,379,0,495);
            block(0x508781,190,162,313,239,313,314,190,393);
            block(0xe6aa6e,190,162,296,232,296,324,190,384);
            block(0xf4c079,266,237,319,259,319,316,266,350);
            block(0x9c3e2f,203,174,314,215,332,253,186,210);
            block(0x193647,185,199,338,251,335,259,172,225);
            block(0x154250,210,229,252,241,252,323,210,345);
            block(0x5d9593,209,231,230,235,230,333,209,345);
            block(0x23615d,264,274,290,274,290,330,264,342);
            block(0x1c3441,0,119,170,161,218,212,0,172);
            block(0x233440,0,0,100,0,236,170,0,112);
            block(0xbd5234,0,41,120,99,213,153,228,166,0,95);
            block(0x192e39,0,87,247,164,238,177,0,110);
            block(0x1f484b,0,147,176,213,176,311,0,370);
            block(0x346970,20,156,138,202,138,287,20,320);
            for (int i=0; i<4; i++) rect(0x132e3e, 30+i*31,159+i*11,8,161-i*11);
            rect(0x194253, 158,158,27,213);
            stroke(0xe2b365,4,185,147,189,375);
            tree(0x123c3c,0x548037,49,321,90);
            tree(0x1e4e40,0x709934,130,328,43);
            for(int i=0;i<5;i++) {
                float x=17+40*i, y=422-16*i;
                block(0xa85536,x-13,y-33,x+18,y-33,x+13,y,x-11,y);
                rect(0xe98a4b,x-17,y-35,40,6);
                for(int j=0;j<9;j++) dot(0x689839,x+jitter(18),y-47+jitter(7),10);
            }
            // Sunlit walls and tiled roofs.
            block(0xf0cd89,419,208,720,83,720,451,419,311);
            block(0x687e72,419,207,570,150,570,191,419,222);
            block(0x976446,454,220,720,117,720,375,454,328);
            block(0xfcdda0,462,219,720,121,720,383,462,333);
            block(0x263e48,407,209,452,167,630,92,640,152);
            stroke(0x9d593e,10,416,204,651,132);
            block(0xad422d,460,176,536,91,720,19,720,121);
            for (int i=0;i<9;i++) stroke(0xe7703e,6,475+32*i,173-7*i,549+30*i,91-12*i);
            block(0x203543,439,184,720,106,720,129,442,196);
            rect(0x825b45,498,204,12,143);
            block(0x326269,521,220,599,202,599,392,521,359);
            block(0x173746,529,223,548,218,548,359,529,354);
            block(0x214d57,628,191,720,169,720,319,628,300);
            stroke(0x487676,12,657,199,657,301);
            block(0x498387,451,307,720,370,720,457,451,322);
            tree(0x143739,0x598137,699,60,96);
            tree(0x205547,0x86a72e,610,24,43);
            tree(0x1a4d41,0x80993b,636,323,67);
            tree(0x194237,0x648d37,696,377,66);
            block(0x153440,575,367,720,413,720,478,582,400);
            stroke(0xdd844b,10,583,370,720,412);
            poles(0x183646,241,50,293,10);
            poles(0x34504f,428,132,175,6);
            wire(0x214359,3,247,51,425,135,65);
            wire(0x214359,2,221,54,416,135,91);
            wire(0x214359,2,278,52,441,135,55);
            wire(0x143948,4,-10,-13,247,51,41);
            wire(0x143948,2,218,51,400,-25,86);
            wire(0x214359,3,465,136,747,-50,44);
            wire(0x214359,2,424,139,687,-30,88);
            // A coral umbrella and its reflection in the puddle.
            person(364,346,74,0x234550,0x1a3841);
            stroke(0x192e39,3,358,257,358,310);
            dot(0xb02f28,357,245,4);
            Path umbrella = new Path();
            umbrella.moveTo(302,280);
            umbrella.cubicTo(316,237,391,230,411,274);
            umbrella.quadTo(399,271,387,280);
            umbrella.quadTo(369,273,356,282);
            umbrella.quadTo(337,273,325,283);
            umbrella.quadTo(314,276,302,280);
            canvas.drawPath(umbrella,fill(0xef3d29));
            block(0xff7c43,328,276,344,253,365,246,386,275,365,272);
            for (int i=0;i<30;i++)
                rect(i%3==0?0xf2aa69:0xd54e2e,353+jitter(24),407+jitter(14),22+jitter(19),3);
            light(0xffdc79,332,216,148,25);
        }
        private void sunset() {
            wash(0x753857, 0xef6844, 0xffb757, 0, 280);
            light(0xffb254,394,191,288,182);
            dot(0xffec9c,404,190,83);
            flock(0x753c42,241,90,3);
            flock(0x673343,466,46,2);
            for (int i=0; i<36; i++) {
                float x=348+jitter(340), y=202+jitter(31);
                rect(i<15?0xffca68:0xffb954,x,y,99+jitter(93),2+jitter(1));
            }
            ridge(0xce5345,1,173,184,216,209,234,259,260,254,206,219,211);
            ridge(0x87394c,1,214,249,243,264,278,269,233,229,198);
            ridge(0x57334b,2,230,238,262,278,283,274,264,249,216);
            wash(0xffae57,0xd05441,0x8f3545,282,405);
            for (int i=0;i<330;i++) {
                float y=284+random.nextFloat()*100;
                float x=360+jitter(368);
                boolean gold = Math.abs(x-402)<(y-270)*0.8+jitter(13);
                rect(gold?0xffde77:(i%2==0?0xff9461:0xcc5a49),x,y,7+random.nextFloat()*84,0.6f+random.nextFloat()*2);
            }
            ridge(0x3a2942,2,270,287,290,356,369,361,334,318,267);
            rect(0x191e33,0,373,720,140);
            // One train crossing the causeway.
            rect(0x23223a,0,330,720,10);
            for (int i=0; i<10; i++) {
                rect(0x262037,i*81,340,15,56);
                block(0x25233b,i*81-6,336,i*81+21,336,i*81+12,350,i*81+2,350);
            }
            for(int i=0; i<4; i++) {
                int x=57+i*111;
                rect(0x26233b,x,283,107,47);
                rect(0x26233b,x+5,279,87,7);
                for (int j=0;j<6;j++) rect(0xffbe62,x+5+17*j,292,12,13);
                rect(0xa63c3f,x,309,107,6);
            }
            block(0x252036,486,283,504,283,525,306,527,326,485,326);
            block(0xffdf87,495,293,506,293,517,304,495,304);
            dot(0xffe27c,523,316,5);
            light(0xffbc61,527,315,50,122);
            for (int i=0; i<4; i++) {
                int x=85+i*187;
                poles(0x352039,x,217,118,4);
                wire(0x352039,2,x,220,x+187,220,23);
                wire(0x352039,1,x,225,x+187,225,16);
            }
            wire(0x352039,2,-106,220,85,220,23);
            // Nearest platform sign and the thin reeds along the bank.
            poles(0x191e33,109,70,332,13);
            wire(0x191e33,4,110,73,762,-28,160);
            wire(0x191e33,3,145,72,762,-4,167);
            wire(0x191e33,4,70,70,-80,42,8);
            rect(0x191c32,73,169,69,30);
            rect(0x191c32,589,258,10,90);
            stroke(0x191c32,9,570,255,616,211);
            stroke(0x191c32,9,570,211,616,255);
            tree(0x211d33,0x292037,702,251,70);
            for (int i=0;i<124;i++) {
                float x = 360+jitter(366), height=24+jitter(19);
                wire(0x191e33,2,x,387,x+17,387-height,-10);
                dot(0x191e33,x+17,387-height,2);
            }
            for (int i=0;i<25;i++) {
                float x=60+jitter(70), h=71+jitter(51);
                wire(0x131c2c,4,x,450,x+68,450-h,-32);
                stroke(0x131c2c,7,x+68,450-h,x+91,443-h);
            }
            for (int i=0;i<120;i++) {
                float x=360+jitter(366), y=411+jitter(32);
                rect(i%2==0?0x293045:0x13192b,x,y,random.nextFloat()*90,random.nextFloat()*7);
            }
        }

        private Bitmap grain() {
            int[] line = new int[720];
            for(int y=0;y<504;y++) {
                paper.getPixels(line,0,720,0,y,720,1);
                for(int x=0;x<720;x++) {
                    int c=line[x];
                    int n=(int)(jitter(12)+jitter(10));
                    line[x]=Color.rgb(limit(Color.red(c)+n),limit(Color.green(c)+n),limit(Color.blue(c)+n));
                }
                paper.setPixels(line,0,720,0,y,720,1);
            }
            return paper;
        }
        private int limit(int n) { return Math.min(255,Math.max(0,n)); }
    }
}
