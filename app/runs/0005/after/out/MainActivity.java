package studio.app;

import android.app.Activity;
import android.graphics.*;
import android.graphics.drawable.*;
import android.os.Bundle;
import android.text.*;
import android.view.*;
import android.view.inputmethod.*;
import android.widget.*;
import android.window.OnBackInvokedCallback;
import android.window.OnBackInvokedDispatcher;
import java.util.Random;

/** 달아, 아직 안 자? */
public class MainActivity extends Activity {
    private static final int PAPER=0xfffff9eb, INK=0xff282443, SKY=0xff212451, GOLD=0xffffd575,
            BLUE=0xff43459a, DIM=0xff5d5670, HAIRLINE=0xffdfd3c2, WHITE=0xffffffff;
    private static final int MAKE=0, READ=1, RETURN=2;
    private static final String[] FRIEND={"토끼","부엉이","고슴도치"};
    private static final String[] GIFT={"줄무늬 베개","찻잔","꽃 한 송이"};
    private static final int MATCH=-1, FIT=-2;

    private static final class Scene {
        final int animal, gift;
        final String line;
        Scene(int animal,int gift,String line) {
            this.animal=animal;
            this.gift=gift;
            this.line=line;
        }
        Scene(Bundle data) {
            this(data.getInt("animal"),data.getInt("gift"),data.getString("line",""));
        }
        Bundle pack() {
            Bundle b=new Bundle();
            b.putInt("animal",animal);
            b.putInt("gift",gift);
            b.putString("line",line);
            return b;
        }
        boolean same(Scene other) {
            return animal==other.animal && gift==other.gift && line.equals(other.line);
        }
        String description() {
            String what=GIFT[gift]+(gift==1?"을":"를");
            return FRIEND[animal]+"가 달에게 "+what+" 건네고 있어요.";
        }
    }

    private Scene last=new Scene(0,0,"내 꿈을 반 나눠 줄게."), draft=last;
    private int mode=MAKE;
    private boolean wide, hadFocus;
    private int anchor=draft.line.length(), edge=anchor, compStart=-1, compEnd=-1;
    private int editorY, toolsY, storyY, choiceFocus=-1;
    private final LinearLayout[][] options=new LinearLayout[2][3];
    private int pausedAnchor=-1, pausedEdge=-1;
    private final java.util.ArrayList<View> stops=new java.util.ArrayList<>();
    private FrameLayout root;
    private ScrollView tools, story;
    private TextView caption, readButton, previous;
    private EditText line;
    private Painting illustration;
    private final OnBackInvokedCallback back=this::back;

    @Override protected void onCreate(Bundle state) {
        super.onCreate(state);
        wide=getResources().getConfiguration().screenWidthDp>=680;
        if(state!=null) {
            last=new Scene(state.getBundle("last"));
            draft=new Scene(state.getBundle("draft"));
            mode=state.getInt("mode");
            anchor=state.getInt("anchor");
            edge=state.getInt("edge");
            hadFocus=state.getBoolean("hadFocus");
            compStart=state.getInt("compStart",-1);
            compEnd=state.getInt("compEnd",-1);
            choiceFocus=state.getInt("choiceFocus",-1);
            if(state.getBoolean("wide")==wide) {
                editorY=state.getInt("editorY");
                toolsY=state.getInt("toolsY");
                storyY=state.getInt("storyY");
            }
        }
        root=new FrameLayout(this){
            @Override protected void onDraw(Canvas canvas) {
                super.onDraw(canvas);
                int height=getPaddingTop(), width=getWidth();
                if(height<px(9))return;
                Brush b=new Brush(canvas);
                Random seed=new Random(95);
                for(int i=0;i<width/px(10);i++){
                    float x=seed.nextFloat()*width, y=seed.nextFloat()*height;
                    b.dot(x,y,px(1),0x7ae2cfbd);
                }
                for(int i=1;i<=4;i++)
                    b.star(width*(i-.6f)/4,height*(i%2==0?.37f:.65f),px(i==1||i==4?5:3),0xc3ffe6a7);
            }
        };
        root.setWillNotDraw(false);
        root.setBackgroundColor(SKY);
        root.setFocusableInTouchMode(true);
        root.setOnApplyWindowInsetsListener((v,insets)->{
            Insets visible=insets.getInsets(WindowInsets.Type.systemBars() | WindowInsets.Type.displayCutout()
                    | WindowInsets.Type.ime());
            v.setPadding(visible.left,visible.top,visible.right,visible.bottom);
            return WindowInsets.CONSUMED;
        });
        setContentView(root);
        getWindow().getInsetsController().setSystemBarsAppearance(0,
                WindowInsetsController.APPEARANCE_LIGHT_STATUS_BARS |
                WindowInsetsController.APPEARANCE_LIGHT_NAVIGATION_BARS);
        getOnBackInvokedDispatcher().registerOnBackInvokedCallback(OnBackInvokedDispatcher.PRIORITY_DEFAULT,back);
        display();
    }
    @Override protected void onDestroy() {
        getOnBackInvokedDispatcher().unregisterOnBackInvokedCallback(back);
        super.onDestroy();
    }
    @Override public boolean dispatchKeyEvent(KeyEvent key) {
        if(key.getKeyCode()==KeyEvent.KEYCODE_TAB && (key.hasNoModifiers() ||
                key.hasModifiers(KeyEvent.META_SHIFT_ON)) && !stops.isEmpty()) {
            if(key.getAction()==KeyEvent.ACTION_DOWN) {
                int count=stops.size(),step=key.isShiftPressed()?-1:1;
                int at=stops.indexOf(root.findFocus());
                if(at<0 && step<0)at=0;
                for(int i=0;i<count;i++) {
                    at=(at+step+count)%count;
                    View next=stops.get(at);
                    if(next.isShown() && next.isEnabled() && next.requestFocusFromTouch()){
                        next.requestRectangleOnScreen(new Rect(0,0,next.getWidth(),next.getHeight()),true);
                        break;
                    }
                }
            }
            return true;
        }
        return super.dispatchKeyEvent(key);
    }
    private void rememberDirection() {
        if(line!=null && line.isFocused() && line.getSelectionStart()>line.getSelectionEnd()) {
            pausedAnchor=line.getSelectionStart();
            pausedEdge=line.getSelectionEnd();
        }
    }
    @Override protected void onPause() {
        rememberDirection();
        super.onPause();
    }
    @Override protected void onResume() {
        super.onResume();
        pausedAnchor=pausedEdge=-1;
    }
    @Override public void onWindowFocusChanged(boolean focused) {
        if(!focused) rememberDirection();
        super.onWindowFocusChanged(focused);
    }
    private void remember() {
        if(story!=null) storyY=story.getScrollY();
        if(mode!=MAKE || line==null) return;
        anchor=Math.max(0,line.getSelectionStart());
        edge=Math.max(0,line.getSelectionEnd());
        hadFocus=line.isFocused();
        // The system selection toolbar may order the two endpoints when it closes.
        if(anchor==pausedEdge && edge==pausedAnchor) {
            anchor=pausedAnchor;
            edge=pausedEdge;
        }
        compStart=BaseInputConnection.getComposingSpanStart(line.getText());
        compEnd=BaseInputConnection.getComposingSpanEnd(line.getText());
        editorY=line.getScrollY();
        toolsY=tools.getScrollY();
        choiceFocus=-1;
        for(int i=0;i<6;i++)
            if(options[i/3][i%3].isFocused()) choiceFocus=i;
    }
    @Override protected void onSaveInstanceState(Bundle state) {
        remember();
        state.putBundle("last",last.pack());
        state.putBundle("draft",draft.pack());
        state.putInt("mode",mode);
        state.putBoolean("wide",wide);
        state.putBoolean("hadFocus",hadFocus);
        state.putInt("anchor",anchor);
        state.putInt("edge",edge);
        state.putInt("compStart",compStart);
        state.putInt("compEnd",compEnd);
        state.putInt("choiceFocus",choiceFocus);
        state.putInt("editorY",editorY);
        state.putInt("toolsY",toolsY);
        state.putInt("storyY",storyY);
        super.onSaveInstanceState(state);
    }
    private void back() {
        if(mode==RETURN) resumeDraft();
        else if(mode==MAKE && !draft.same(last)) ask();
        else if(mode==READ) edit();
        else finish();
    }
    private void ask() {
        if(draft.same(last)) {
            read();
            return;
        }
        remember();
        mode=RETURN;
        storyY=0;
        display();
    }
    private void resumeDraft() {
        mode=MAKE;
        storyY=0;
        display();
    }
    private void edit() {
        draft=last;
        mode=MAKE;
        resetPosition();
        display();
    }
    private void read() {
        draft=last;
        mode=READ;
        resetPosition();
        display();
    }
    private void resetPosition() {
        hadFocus=false;
        anchor=edge=draft.line.length();
        editorY=toolsY=storyY=0;
        compStart=compEnd=choiceFocus=-1;
    }

    private void display() {
        if(line!=null) {
            getWindow().getInsetsController().hide(WindowInsets.Type.ime());
            line.clearFocus();
        }
        root.removeAllViews();
        stops.clear();
        pausedAnchor=pausedEdge=-1;
        root.requestFocus();
        caption=null;
        tools=story=null;
        line=null;
        illustration=null;
        readButton=previous=null;
        for(LinearLayout[] row:options) java.util.Arrays.fill(row,null);
        LinearLayout spread=stack(mode!=MAKE || !wide);
        spread.setBackgroundColor(PAPER);
        root.addView(spread,MATCH,MATCH);
        if(mode==MAKE) {
            if(wide) spread.addView(page(draft),new LinearLayout.LayoutParams(0,MATCH,0.98f));
            LinearLayout panel=stack(true);
            spread.addView(panel,wide ? new LinearLayout.LayoutParams(0,MATCH,1.06f) :
                    new LinearLayout.LayoutParams(MATCH,MATCH));
            editor(panel);
            refresh();
        } else {
            spread.addView(page(last),new LinearLayout.LayoutParams(MATCH,0,1));
            if(mode==READ) {
                LinearLayout bar=bar();
                TextView edit=action("장면 고치기",false,3,this::edit);
                bar.addView(edit,FIT,FIT);
                spread.addView(bar,MATCH,FIT);
            } else {
                TextView question=text("지금 고친 내용만 버리고\n이 장면으로 돌아갈까요?",17,INK,true);
                question.setGravity(Gravity.CENTER);
                inset(question,12,10,12,4);
                question.setBackgroundColor(0xfff5ead6);
                spread.addView(question,MATCH,FIT);
                LinearLayout bar=bar();
                bar.setBackgroundColor(0xfff5ead6);
                pair(bar, action("계속 고치기",false,0,this::resumeDraft),
                        action("버리고 돌아가기",true,0,this::read));
                spread.addView(bar,MATCH,FIT);
            }
        }
        restorePosition(spread);
    }

    private void restorePosition(View current) {
        if(line!=null) {
            int n=line.length();
            if(hadFocus) {
                line.requestFocus();
                if(compStart>=0 && compStart<compEnd && compEnd<=n) {
                    InputConnection connection=line.onCreateInputConnection(new EditorInfo());
                    if(connection!=null) connection.setComposingRegion(compStart,compEnd);
                }
            } else if(choiceFocus>=0 && choiceFocus<6) {
                options[choiceFocus/3][choiceFocus%3].requestFocus();
            }
            line.setSelection(Math.min(n,anchor),Math.min(n,edge));
        }
        current.getViewTreeObserver().addOnPreDrawListener(new ViewTreeObserver.OnPreDrawListener(){
            @Override public boolean onPreDraw() {
                current.getViewTreeObserver().removeOnPreDrawListener(this);
                if(current.getParent()!=root) return true;
                if(story!=null) story.scrollTo(0,storyY);
                if(tools!=null) tools.scrollTo(0,toolsY);
                if(line!=null && line.getLayout()!=null) {
                    line.scrollTo(0,editorY);
                    if(line.isFocused()) {
                        if(anchor>edge) {
                            EditText field=line;
                            int from=anchor,to=edge;
                            field.postOnAnimation(()->{
                                if(line==field && field.isFocused() && field.getSelectionStart()==to
                                        && field.getSelectionEnd()==from)
                                    field.setSelection(from,to);
                            });
                        }
                        int caret=Math.max(0,line.getSelectionEnd());
                        line.bringPointIntoView(caret);
                        Layout layout=line.getLayout();
                        int row=layout.getLineForOffset(caret);
                        int top=layout.getLineTop(row)+line.getTotalPaddingTop();
                        int bottom=layout.getLineBottom(row)+line.getTotalPaddingTop();
                        line.requestRectangleOnScreen(new Rect(0,top,line.getWidth(),bottom),true);
                    }
                }
                return true;
            }
        });
    }

    private void editor(LinearLayout panel) {
        tools=scroll();
        panel.addView(tools,new LinearLayout.LayoutParams(MATCH,0,1));
        LinearLayout body=stack(true);
        body.setGravity(Gravity.CENTER_VERTICAL);
        tools.addView(body,MATCH,FIT);
        if(!wide) body.addView(cover(draft,true),new LinearLayout.LayoutParams(MATCH,FIT,1));
        LinearLayout form=stack(true);
        inset(form,wide?24:18,wide?10:0,wide?24:18,7);
        body.addView(form,MATCH,FIT);
        for(int group=0;group<2;group++) {
            form.addView(question(group==0?"누가 달에게 갈까?":"무엇을 건넬까?"),MATCH,FIT);
            LinearLayout row=stack(false);
            row.setBaselineAligned(false);
            for(int index=0;index<3;index++) {
                LinearLayout.LayoutParams lp=new LinearLayout.LayoutParams(0,MATCH,1);
                lp.leftMargin=index==0?0:px(9);
                options[group][index]=option(group,index);
                row.addView(options[group][index],lp);
            }
            form.addView(row,MATCH,FIT);
        }
        TextView ask=question("뭐라고 말할까?");
        form.addView(ask,MATCH,FIT);
        line=new EditText(this);
        line.setId(View.generateViewId());
        ask.setLabelFor(line.getId());
        line.setSaveEnabled(false);
        line.setGravity(Gravity.TOP|Gravity.START);
        line.setInputType(InputType.TYPE_CLASS_TEXT | InputType.TYPE_TEXT_FLAG_MULTI_LINE
                | InputType.TYPE_TEXT_FLAG_CAP_SENTENCES);
        line.setImeOptions(EditorInfo.IME_FLAG_NO_EXTRACT_UI);
        line.setTextSize(18);
        line.setTextColor(INK);
        line.setHintTextColor(DIM);
        line.setHint("달에게 할 말을 적어 주세요");
        line.setLineSpacing(px(3),1);
        line.setMinLines(wide?3:2);
        line.setMaxLines(5);
        line.setVerticalScrollBarEnabled(true);
        line.setBackground(focusBox(0xfffffef9,HAIRLINE));
        inset(line,14,10,14,10);
        line.setText(draft.line);
        line.addTextChangedListener(new TextWatcher(){
            @Override public void beforeTextChanged(CharSequence s,int start,int count,int after) {}
            @Override public void onTextChanged(CharSequence s,int start,int before,int count) {}
            @Override public void afterTextChanged(Editable value) {
                draft=new Scene(draft.animal,draft.gift,value.toString());
                speech();
            }
        });
        line.setOnTouchListener((v,event)->{
            if(line.getLineCount()>5) {
                int action=event.getActionMasked();
                v.getParent().requestDisallowInterceptTouchEvent(
                        action!=MotionEvent.ACTION_UP && action!=MotionEvent.ACTION_CANCEL);
            }
            return false;
        });
        form.addView(line,MATCH,FIT);
        stops.add(line);
        LinearLayout bar=bar();
        previous=action("이전 장면",false,1,this::ask);
        readButton=action("함께 보기",true,2,()->{
            if(!draft.line.trim().isEmpty()) {
                last=draft;
                read();
            }
        });
        pair(bar,previous,readButton);
        panel.addView(bar,MATCH,FIT);
    }

    private LinearLayout option(int group,int index) {
        String name=(group==0?FRIEND:GIFT)[index];
        LinearLayout tile=new LinearLayout(this) {
            @Override public CharSequence getAccessibilityClassName(){return "android.widget.RadioButton";}
            @Override public void onInitializeAccessibilityNodeInfo(android.view.accessibility.AccessibilityNodeInfo info){
                super.onInitializeAccessibilityNodeInfo(info);
                info.setCheckable(true);
                info.setChecked(isSelected());
            }
        };
        stops.add(tile);
        tile.setOrientation(LinearLayout.VERTICAL);
        tile.setGravity(Gravity.CENTER);
        tile.setFocusable(true);
        tile.setContentDescription(name);
        tile.setOnClickListener(v->{
            draft=group==0? new Scene(index,draft.gift,draft.line) : new Scene(draft.animal,index,draft.line);
            if(line.isFocused()) getWindow().getInsetsController().hide(WindowInsets.Type.ime());
            refresh();
        });
        inset(tile,3,3,3,7);
        Painting drawing=new Painting(group,index);
        drawing.setImportantForAccessibility(View.IMPORTANT_FOR_ACCESSIBILITY_NO);
        tile.addView(drawing,MATCH,px(wide?77:58));
        TextView label=text(name,14,INK,true);
        label.setGravity(Gravity.CENTER);
        label.setBreakStrategy(Layout.BREAK_STRATEGY_BALANCED);
        label.setImportantForAccessibility(View.IMPORTANT_FOR_ACCESSIBILITY_NO);
        tile.addView(label,MATCH,FIT);
        return tile;
    }

    private void refresh() {
        for(int g=0;g<2;g++) for(int j=0;j<3;j++) {
            LinearLayout option=options[g][j];
            boolean checked=(g==0?draft.animal:draft.gift)==j;
            option.setSelected(checked);
            option.setBackground(focusBox(checked?0xffffe9aa:0xfff5eddb,checked?0xffbe792f:0));
            option.getChildAt(0).setSelected(checked);
            option.getChildAt(0).invalidate();
        }
        illustration.setContentDescription(draft.description());
        illustration.invalidate();
        speech();
    }

    private void speech() {
        if(caption!=null) caption.setText(draft.line);
        if(readButton!=null) {
            boolean canRead=!draft.line.trim().isEmpty();
            readButton.setEnabled(canRead);
            readButton.setAlpha(canRead?1f:.52f);
            previous.setEnabled(!draft.same(last));
            previous.setAlpha(previous.isEnabled()?1f:.6f);
        }
    }
    private ScrollView page(Scene scene) {
        story=scroll();
        LinearLayout paper=stack(true);
        story.addView(paper,MATCH,FIT);
        paper.addView(cover(scene,false),new LinearLayout.LayoutParams(MATCH,FIT,1));
        View quote=new View(this) {
            @Override protected void onDraw(Canvas canvas) {
                canvas.save();
                canvas.translate(getWidth()*.5f,getHeight()*.51f);
                float unit=getResources().getDisplayMetrics().density;
                canvas.scale(unit,unit);
                Brush b=new Brush(canvas);
                for(int x:new int[]{-5,4}) {
                    b.dot(x,3,3.6f,0xffb96b24);
                    b.stroke(0xffb96b24,2.5f,b.path(x-2,2).q(x-3,-3,x+3,-6));
                }
                b.star(-23,0,3.5f,0xffdcaa5e);
                b.star(23,0,3.5f,0xffdcaa5e);
                canvas.restore();
            }
        };
        quote.setImportantForAccessibility(View.IMPORTANT_FOR_ACCESSIBILITY_NO);
        paper.addView(quote,MATCH,px(31));
        caption=text(scene.line,mode==RETURN?20:(wide && mode==READ?27:23),INK,true);
        caption.setGravity(Gravity.CENTER);
        caption.setLineSpacing(px(4),1.06f);
        caption.setBreakStrategy(Layout.BREAK_STRATEGY_BALANCED);
        inset(caption,wide && mode!=MAKE?54:24,0,wide && mode!=MAKE?54:24,mode==RETURN?10:30);
        paper.addView(caption,MATCH,FIT);
        return story;
    }
    private LinearLayout cover(Scene scene, boolean small) {
        LinearLayout sky=stack(true);
        sky.setBackgroundColor(SKY);
        TextView title=text(mode==RETURN?"이전 장면":"달아, 아직 안 자?",small?21:24,0xffffefc4,true);
        title.setGravity(Gravity.CENTER);
        title.setIncludeFontPadding(false);
        inset(title,14,small?9:17,14,6);
        sky.addView(title,MATCH,FIT);
        illustration=new Painting(-1,-1);
        illustration.setContentDescription(scene.description());
        illustration.setMinimumHeight(px(small?166:mode==RETURN?192:234));
        sky.addView(illustration,new LinearLayout.LayoutParams(MATCH,FIT,1));
        return sky;
    }
    private ScrollView scroll() {
        ScrollView s=new ScrollView(this);
        s.setFillViewport(true);
        s.setOverScrollMode(View.OVER_SCROLL_IF_CONTENT_SCROLLS);
        return s;
    }
    private LinearLayout stack(boolean vertical) {
        LinearLayout box=new LinearLayout(this);
        box.setOrientation(vertical?LinearLayout.VERTICAL:LinearLayout.HORIZONTAL);
        return box;
    }
    private int px(float dp){return Math.round(dp*getResources().getDisplayMetrics().density);}
    private void inset(View v,int left,int top,int right,int bottom){
        v.setPadding(px(left),px(top),px(right),px(bottom));
    }
    private TextView text(String label,int size,int color,boolean bold) {
        TextView t=new TextView(this);
        t.setText(label);
        t.setTextSize(size);
        t.setTextColor(color);
        if(bold)t.setTypeface(Typeface.DEFAULT_BOLD);
        return t;
    }
    private TextView question(String title) {
        TextView v=text(title,wide?19:17,INK,true);
        v.setAccessibilityHeading(true);
        v.setIncludeFontPadding(false);
        inset(v,1,wide?16:10,1,wide?9:6);
        return v;
    }
    private GradientDrawable shape(int fill,int edge,int border) {
        GradientDrawable g=new GradientDrawable();
        g.setShape(GradientDrawable.RECTANGLE);
        g.setCornerRadius(px(17));
        g.setColor(fill);
        if(edge!=0)g.setStroke(px(border),edge);
        return g;
    }
    private StateListDrawable focusBox(int fill,int edge) {
        StateListDrawable bg=new StateListDrawable();
        bg.addState(new int[]{android.R.attr.state_pressed},shape(0xffffdf91,INK,2));
        bg.addState(new int[]{android.R.attr.state_focused},shape(fill,BLUE,3));
        bg.addState(new int[0],shape(fill,edge,edge==HAIRLINE?1:2));
        return bg;
    }
    private LinearLayout bar() {
        LinearLayout row=stack(false);
        row.setGravity(Gravity.CENTER);
        row.setBaselineAligned(false);
        inset(row,18,6,18,14);
        return row;
    }
    private void pair(LinearLayout row,View a,View b) {
        LinearLayout.LayoutParams left=new LinearLayout.LayoutParams(0,MATCH,.91f);
        left.rightMargin=px(9);
        row.addView(a,left);
        row.addView(b,new LinearLayout.LayoutParams(0,MATCH,1.09f));
    }
    private TextView action(String label,boolean main,int icon,Runnable run) {
        TextView button=new TextView(this){
            @Override public CharSequence getAccessibilityClassName(){return "android.widget.Button";}
        };
        stops.add(button);
        button.setText(label);
        button.setBreakStrategy(Layout.BREAK_STRATEGY_BALANCED);
        button.setGravity(Gravity.CENTER);
        int ink=main?WHITE:INK;
        button.setTextColor(ink);
        button.setTextSize(main?17:16);
        button.setTypeface(Typeface.DEFAULT_BOLD);
        button.setFocusable(true);
        button.setMinHeight(px(54));
        button.setOnClickListener(v->run.run());
        StateListDrawable surface=new StateListDrawable();
        surface.addState(new int[]{android.R.attr.state_pressed},shape(main?INK:0xfff3e1be,0,0));
        surface.addState(new int[]{android.R.attr.state_focused},shape(main?INK:PAPER,main?GOLD:BLUE,3));
        surface.addState(new int[0],shape(main?BLUE:0,main?0:HAIRLINE,1));
        button.setBackground(surface);
        boolean compact=getResources().getConfiguration().fontScale>1.3f;
        inset(button,compact?7:16,10,compact?7:16,10);
        if(icon!=0 && !compact) {
            button.setCompoundDrawablePadding(px(6));
            button.setCompoundDrawables(new Drawable() {
                {setBounds(0,0,px(22),px(22));}
                @Override public void setAlpha(int a){}
                @Override public void setColorFilter(ColorFilter f){}
                @Override public int getOpacity(){return PixelFormat.TRANSLUCENT;}
                @Override public void draw(Canvas c) {
                    c.save();
                    c.scale(getBounds().width()/22f,getBounds().height()/22f);
                    Brush b=new Brush(c);
                    if(icon==1) {
                        b.line(ink,1.9f,7,3,2,8,7,13);
                        b.stroke(ink,1.9f,b.path(3,8).to(13,8).curve(22,8,22,19,13,19).to(9,19));
                    } else if(icon==2) {
                        b.stroke(ink,1.7f,b.path(11,6).q(6,2,1,4).to(1,17).q(6,15,11,19)
                                .q(16,15,21,17).to(21,4).q(16,2,11,6).to(11,19));
                    } else {
                        b.line(ink,1.8f,3,19,4,14,15,3,19,7,8,18,3,19);
                        b.line(ink,1.8f,12,6,16,10);
                    }
                    c.restore();
                }
            },null,null,null);
        }
        return button;
    }

    private final class Painting extends View {
        final int group, item;
        Painting(int group,int item) {
            super(MainActivity.this);
            this.group=group; this.item=item;
        }
        @Override protected void onDraw(Canvas canvas) {
            float w=getWidth(),h=getHeight();
            if(w==0 || h==0)return;
            Brush b=new Brush(canvas);
            if(group==-1) {
                Scene here=mode==MAKE?draft:last;
                b.night(w,h,here.animal,here.gift);
                return;
            }
            canvas.save();
            canvas.translate(w*.5f,h*.5f);
            if(group==0) {
                float size=item==0?157:item==1?121:117;
                float scale=Math.min((h-2)/size,w/(item==2?146:132));
                canvas.scale(scale,scale);
                canvas.translate(item==2?-94:-100,item==0?-90:item==1?-107:-111);
                b.friend(item);
                b.offer(item);
            } else {
                float scale=Math.min((h-5)/(item==0?76:item==1?88:98),w/103);
                canvas.scale(scale,scale);
                canvas.translate(-179,item==0?-106:-98);
                b.present(item);
            }
            canvas.restore();
            if(isSelected()) {
                float x=w-px(10), y=px(10);
                b.dot(x,y,px(11),PAPER);
                b.dot(x,y,px(9.5f),INK);
                b.line(WHITE,px(2), x-px(4),y,x-px(1),y+px(3),x+px(4),y-px(3));
            }
        }
    }

    private static final class Curve {
        final Path p=new Path();
        Curve(float x,float y){p.moveTo(x,y);}
        Curve to(float x,float y){p.lineTo(x,y);return this;}
        Curve q(float x,float y,float u,float v){p.quadTo(x,y,u,v);return this;}
        Curve curve(float x,float y,float u,float v,float a,float b){p.cubicTo(x,y,u,v,a,b);return this;}
        Curve close(){p.close();return this;}
    }
    /** Coordinates in the illustration stay the same when the page is opened. */
    private static final class Brush {
        final Canvas c;
        final Paint p=new Paint(Paint.ANTI_ALIAS_FLAG);
        static final int OUT=0xff402a41, CREAM=0xfffff3d6, BLUSH=0xfff48c79,
                FUR=0xfffff7df, RED=0xffde4e43, SAND=0xfff5ad56;
        Brush(Canvas canvas) {
            c=canvas;
            p.setStrokeCap(Paint.Cap.ROUND);
            p.setStrokeJoin(Paint.Join.ROUND);
        }
        Curve path(float x,float y){return new Curve(x,y);}
        void color(int value) {
            p.setShader(null);
            p.setStyle(Paint.Style.FILL);
            p.setColor(value);
        }
        void dot(float x,float y,float r,int fill) {
            color(fill); c.drawCircle(x,y,r,p);
        }
        void egg(float x,float y,float rx,float ry,int fill) {
            color(fill);c.drawOval(x-rx,y-ry,x+rx,y+ry,p);
        }
        void egg(float x,float y,float rx,float ry,int fill,int outline,float width) {
            egg(x,y,rx,ry,fill);pen(outline,width);
            c.drawOval(x-rx,y-ry,x+rx,y+ry,p);
        }
        void pen(int shade,float width) {
            color(shade);p.setStyle(Paint.Style.STROKE);p.setStrokeWidth(width);
        }
        void fill(int shade,Curve shape) {
            color(shade);c.drawPath(shape.p,p);
        }
        void stroke(int shade,float width,Curve shape) {
            pen(shade,width);c.drawPath(shape.p,p);
        }
        void edge(int shade,Curve shape) {
            shape.close();
            fill(shade,shape);stroke(OUT,2.3f,shape);
        }
        void line(int ink,float width,float...xy) {
            Curve shape=path(xy[0],xy[1]);
            for(int i=2;i<xy.length;i+=2) shape.to(xy[i],xy[i+1]);
            stroke(ink,width,shape);
        }
        void star(float x,float y,float r,int fill) {
            fill(fill,path(x,y-r).q(x+r*.15f,y-1,x+r*.78f,y).q(x+r*.15f,y+1,x,y+r)
                    .q(x-r*.15f,y+1,x-r*.78f,y).q(x-r*.15f,y-1,x,y-r));
        }
        void cloud(float x,float y,float scale,int fill) {
            c.save();c.translate(x,y);c.scale(scale,scale);
            fill(fill,path(-56,0).q(-47,-14,-32,-11).curve(-27,-38,9,-37,15,-16)
                    .q(34,-20,39,-6).q(56,-7,67,1).q(18,7,-56,0));
            c.restore();
        }
        void night(float w,float h,int animal,int gift) {
            c.save();
            float scale=Math.min(w/341f,h/179f);
            float above=(h/scale-179)*.61f, bottom=h/scale-above, half=w/scale/2;
            float l=180-half,r=180+half;
            c.translate(w/2-180*scale,above*scale);
            c.scale(scale,scale);
            color(WHITE);
            p.setShader(new LinearGradient(0,-above,0,168,
                    new int[]{SKY,0xff3d4284,0xff817bb1,0xfff4b996},
                    new float[]{0,.5f,.84f,1},Shader.TileMode.CLAMP));
            c.drawRect(l-1,-above-1,r+1,bottom+1,p);
            Random rand=new Random(381);
            for(int i=0;i<185;i++) {
                float x=l+rand.nextFloat()*(r-l), y=-above+rand.nextFloat()*(above+147);
                dot(x,y,rand.nextFloat()*1.08f+.25f,i%4==0?0xc8ffe5ae:0x89faf0e3);
            }
            float[] xs={28,142,207,316,42,170,333,87,194};
            float[] ys={35,20,6,19,79,48,95,8,138};
            for(int j=0;j<9;j++) {
                star(xs[j],ys[j],j%3==0?7:4.3f,j%2==1?CREAM:GOLD);
            }
            if(above>34) {
                float height=above*.65f;
                star(59,-height,6,GOLD);
                star(290,-height*.83f,4,CREAM);
                star(212,-height*.12f,6,CREAM);
                stroke(0x8dfff1c4,1.6f,path(135,-height*.38f).q(161,-height*.82f,200,-height));
                stroke(0x75ffd89f,.9f,path(154,-height*.48f).q(173,-height*.81f,198,-height*.89f));
                star(135,-height*.38f,8.8f,GOLD);
                cloud(339,-height*.14f,1.15f,0x244b78cf);
                cloud(6,-height*.34f,.8f,0x274c71b6);
            }
            cloud(322,122,1.12f,0x56efb2d2);
            cloud(0,112,1.25f,0x77c5b9f0);
            cloud(205,141,.84f,0x7bddbae6);
            cloud(121,123,.7f,0x4b908fd8);

            fill(0xff535793,path(l-2,138).q(62,116,144,151).q(272,166,r+2,104)
                    .to(r+2,bottom+3).to(l-2,bottom+3));
            fill(0xff373f76,path(l-2,156).curve(76,136,173,173,267,141).q(318,125,r+2,151)
                    .to(r+2,bottom+3).to(l-2,bottom+3));
            for(int j=0;j<55;j++) {
                float x=l+rand.nextFloat()*(r-l), y=167+rand.nextFloat()*(bottom-167);
                line(0x7c8c9bcf,1.5f,x,y,x+rand.nextFloat()*5+1,y-2);
            }
            egg(101,161,69,7,0x70201d44);
            branch(25,172,-28,53,0xff568da4);
            branch(12,177,24,44,0xff8dbba9);
            branch(319,171,32,70,0xff448198);
            branch(338,178,-20,49,0xff87b89f);
            branch(291,171,-43,45,0xff6b9fb0);
            branch(264,173,30,31,0xff4f759b);
            flowerBed(235,162,.8f);
            flowerBed(294,149,1);
            flowerBed(34,142,.83f);
            if(bottom>207) {
                branch(1,bottom,-3,93,0xff214978);
                branch(34,bottom,-22,71,0xff2c627a);
                branch(292,bottom,45,76,0xff2d5b82);
                branch(343,bottom,-13,89,0xff315985);
                flowerBed(70,bottom-14,1.2f);
                flowerBed(266,bottom-25,1);
                flowerBed(303,bottom-11,.84f);
            }
            moon(above);
            friend(animal);
            present(gift);
            offer(animal);
            // Small specks give the paper its tooth.
            for(int n=0;n<1650;n++){
                float x=l+rand.nextFloat()*(r-l), y=-above+rand.nextFloat()*(bottom+above);
                dot(x,y,.23f+rand.nextFloat()*.68f,n%2==0?0x14fff8de:0x0e261d4f);
            }
            fill(PAPER,path(l-2,bottom-12).curve(72,bottom-24,135,bottom+3,209,bottom-9)
                    .q(284,bottom-20,r+2,bottom-10).to(r+2,bottom+3).to(l-2,bottom+3));
            c.restore();
        }

        void branch(float x,float y,float turn,float length,int tint) {
            c.save();c.translate(x,y);c.rotate(turn);
            float s=length/50;c.scale(s,s);
            stroke(tint,2,path(0,0).q(-9,-18,0,-43));
            fill(tint,path(-1,-36).q(-6,-45,4,-54).q(7,-43,-1,-36));
            for(int i=0;i<3;i++) {
                int z=-11-i*9;
                fill(tint,path(-3,z).q(-17,z-4,-15,z-13).q(-5,z-10,-3,z));
                fill(tint,path(-3,z+4).q(2,z-8,12,z-8).q(9,z+2,-3,z+4));
            }
            c.restore();
        }
        void flowerBed(float x,float y,float scale) {
            c.save();c.translate(x,y);c.scale(scale,scale);
            line(0xff9ec5ab,1.4f,0,5,-2,-13);
            line(0xff9ec5ab,1.4f,0,3,9,-8);
            dot(-2,-14,3,GOLD);dot(9,-9,2.3f,0xfff19277);dot(-8,-6,1.6f,CREAM);
            c.restore();
        }
        void moon(float above) {
            float glow=Math.min(87,65+above);
            color(WHITE);
            p.setShader(new RadialGradient(258,65,glow,
                    new int[]{0x8fffe589,0x4bffcd6d,0x00ffd272},new float[]{0,51f/glow,1},Shader.TileMode.CLAMP));
            c.drawCircle(258,65,glow,p);
            color(WHITE);
            p.setShader(new LinearGradient(247,18,277,117,0xfffff1a0,0xffffbb55,Shader.TileMode.CLAMP));
            c.drawCircle(258,65,54,p);
            pen(0xffffed98,2.3f);c.drawCircle(258,65,54,p);
            stroke(0xaafffbd6,3,path(223,33).q(245,9,278,22));
            egg(290,41,7,8,0x56d68543);
            dot(279,32,3,0x49d68543);
            dot(292,52,2,0x70df9940);
            egg(277,96,6,4.4f,0x45e68c3a);
            dot(282,89,2.6f,0x56dc8439);
            dot(236,30,3,0x75fff4b8);
            egg(218,79,6.3f,4.5f,0xfff89960);
            egg(261,81,9,5.5f,0xfff9995c);
            stroke(OUT,2.1f,path(219,55).q(223,51,228,53));
            stroke(OUT,2.1f,path(249,54).q(256,51,261,57));
            eye(223,68,4);
            eye(251,69,4.5f);
            stroke(OUT,2.3f,path(231,82).q(235,88,242,82));
            // The moon reaches under the far side of the present.
            fill(0xffffca60,path(244,104).q(231,121,213,118)
                    .curve(203,112,191,117,196,124).curve(198,133,229,140,248,109));
            stroke(0xffba6b38,1.8f,path(237,110).q(226,120,211,117).q(204,114,201,118));
            stroke(0xffba6b38,1.8f,path(200,126).q(223,143,246,112));
            line(0xffdb8336,1.6f,204,122,211,125);
        }
        void eye(float x,float y,float size) {
            egg(x,y,size*.86f,size*1.28f,OUT);
            dot(x+.8f,y-1.7f,size*.33f,WHITE);
        }
        void friend(int which) {
            if(which==0) rabbit();
            if(which==1) owl();
            if(which==2) hedgehog();
        }
        void rabbit() {
            edge(FUR,path(75,138).curve(55,120,39,144,55,155).q(69,164,80,149));
            edge(FUR,path(81,100).curve(58,126,59,159,85,161).to(135,162)
                    .curve(151,160,143,149,128,148).q(128,122,113,97));
            egg(112,135,13,17,0xfff7dab5);
            edge(FUR,path(76,138).q(91,132,98,150).curve(122,148,125,163,109,164)
                    .to(83,164).q(67,156,76,138));
            line(0xffba8d70,1.3f,108,163,107,159);
            line(0xffba8d70,1.3f,113,163,112,158);
            edge(RED,path(82,106).curve(69,110,63,100,43,113).to(54,119).to(47,129)
                    .q(74,127,86,112));
            line(0xffffad74,3,58,109,65,123);
            line(0xffffad74,2,65,108,72,120);
            edge(RED,path(79,95).q(93,103,122,100).q(129,108,122,116)
                    .q(98,122,77,110).q(73,103,79,95));
            stroke(0xffffae7a,2,path(80,106).q(99,114,111,110));
            edge(FUR,path(83,58).curve(68,48,48,19,63,15).curve(80,10,89,41,94,53)
                    .curve(91,40,94,10,105,13).curve(119,16,110,48,109,51)
                    .curve(130,50,137,65,139,76).curve(160,89,132,109,106,105)
                    .curve(67,105,60,75,83,58));
            fill(0xfff3a088,path(85,53).curve(76,46,61,24,68,23).q(78,24,89,52));
            fill(0xfff3a088,path(99,50).q(96,24,104,21).q(110,23,104,49));
            eye(116,76,4.7f);
            egg(101,88,9,6,0xfff89a83);
            line(0xffdd785f,1.4f,95,87,97,84);
            line(0xffdd785f,1.4f,100,87,102,84);
            egg(140,81,4,3.4f,OUT);
            stroke(OUT,2,path(130,87).q(133,93,139,88));
            stroke(OUT,1.5f,path(110,64).q(114,61,120,63));
            line(0xffbc947d,1.3f,84,76,80,78);
            line(0xffbc947d,1.3f,87,79,83,82);
        }
        void owl() {
            edge(SAND,path(89,148).q(64,164,83,164).to(99,163).q(104,156,97,149));
            edge(SAND,path(114,148).q(98,164,112,164).to(130,163).q(135,156,125,149));
            edge(0xffbe623e,path(65,96).q(42,140,61,154).to(72,147)
                    .q(108,166,134,145).q(147,126,131,96));
            egg(108,127,29,26,0xffffd891);
            for(int row=0;row<3;row++) for(int j=0;j<3;j++) {
                int x=89+13*j+(row%2)*4,y=121+11*row;
                stroke(0xffcd8053,2.5f,path(x,y).q(x+4,y+8,x+8,y));
            }
            edge(0xffb35b42,path(57,71).q(52,51,57,47).q(72,49,79,57)
                    .q(100,49,123,58).q(132,48,145,48).q(146,60,139,70)
                    .curve(168,127,54,130,52,87).q(51,77,57,71));
            egg(87,87,28,23,0xffffd094);
            egg(126,86,20,22,0xffffd094);
            egg(88,84,19,20,0xfffff3d8,OUT,2.3f);
            egg(126,84,17,19,0xfffff3d8,OUT,2.3f);
            eye(94,85,11);eye(131,85,10);
            dot(98,82,2.4f,WHITE);dot(134,82,2.4f,WHITE);
            edge(SAND,path(101,97).q(108,89,115,97).to(108,108));
            egg(77,103,8,4,BLUSH);
            egg(137,102,5,3,BLUSH);
            line(0xffffd8a4,2,94,59,98,64,102,59);
            line(0xffffd8a4,2,106,59,110,64,113,59);
            line(OUT,1.8f,84,164,85,158);
            line(OUT,1.8f,116,164,117,158);
        }
        void hedgehog() {
            edge(0xff824341,path(70,156).to(44,155).to(49,146).to(28,140).to(40,129)
                    .to(23,121).to(38,110).to(26,99).to(43,94).to(36,80).to(54,81)
                    .to(53,65).to(70,69).to(76,53).to(89,63).to(104,53).to(109,66)
                    .q(124,67,129,85).to(118,148));
            for(int i=0;i<4;i++){
                float x=46+i*6, y=125-i*14;
                line(0xffe68f5b,3,x,y,x+11,y+6);
                line(0xffffba78,2.5f,x+12,y-7,x+19,y);
            }
            edge(0xfff5bd80,path(81,84).curve(82,68,66,70,69,84).q(70,94,84,93));
            dot(78,84,5,BLUSH);
            edge(0xffffd49a,path(95,77).q(110,60,125,79).q(137,90,149,89)
                    .q(151,102,128,112).q(141,147,119,157)
                    .curve(75,171,47,137,71,105).q(80,96,95,77));
            egg(106,133,23,22,0xffffe8bc);
            eye(119,87,4.4f);
            egg(148,89,6,5,OUT);
            dot(149,87,1.6f,WHITE);
            egg(104,99,9,5.8f,BLUSH);
            stroke(OUT,1.9f,path(125,100).q(129,105,135,100));
            egg(87,157,13,7,0xffb76648,OUT,2.2f);
            egg(122,157,13,7,0xffb76648,OUT,2.2f);
        }
        void offer(int which) {
            if(which==1) {
                edge(0xffab543a,path(83,115).curve(65,140,104,157,158,127)
                        .q(171,116,148,120).q(148,109,131,118).q(112,125,99,116));
                stroke(0xffe89b5c,3,path(87,128).q(99,143,118,135));
                stroke(0xffe89b5c,2,path(101,130).q(107,134,116,130));
            } else {
                int fur=which==0?FUR:0xffffd49a;
                Curve arm=path(104,117).q(119,125,143,119).curve(158,113,168,129,153,134)
                        .q(119,145,99,132).q(93,126,97,123);
                fill(fur,arm);stroke(OUT,2.3f,arm);
                line(0xffb27b64,1.5f,154,126,159,124);
                line(0xffb27b64,1.5f,154,130,158,129);
            }
        }
        void present(int item) {
            if(item==0) {
                c.save();
                c.rotate(-11,179,106);
                Curve cushion=path(143,81).q(148,76,155,83).q(180,75,202,84)
                        .q(216,75,215,89).q(207,103,214,121).q(220,136,203,128)
                        .q(179,136,154,128).q(136,137,142,120).q(148,104,143,95)
                        .q(137,84,143,81).close();
                fill(CREAM,cushion);
                c.save();c.clipPath(cushion.p);
                for(int i=0;i<5;i++) {
                    int x=148+i*15;
                    stroke(0xffe9584e,7,path(x,76).q(x+6,107,x,137));
                }
                fill(0x35b34353,path(134,118).q(185,132,222,113).to(220,141).to(134,139));
                c.restore();
                stroke(OUT,2.4f,cushion);
                line(OUT,1.7f,146,87,151,92);
                line(OUT,1.7f,205,119,211,124);
                stroke(0x8efff8cb,2,path(158,87).q(176,82,194,87));
                c.restore();
            } else if(item==1) {
                stroke(0xffffd675,3,path(172,84).curve(182,77,163,71,174,62));
                stroke(0xffef9e52,2.5f,path(187,81).curve(197,72,177,67,190,54));
                egg(179,129,38,6.5f,0xff92d8c1,OUT,2.5f);
                stroke(OUT,12,path(198,99).curve(224,80,227,120,194,118));
                stroke(0xff76cfba,7,path(198,99).curve(224,80,227,120,194,118));
                edge(0xff60baa9,path(146,94).q(145,127,168,129).to(187,129)
                        .q(207,127,207,94));
                egg(176.5f,94,30.5f,7.2f,0xffcef1d6,OUT,2.4f);
                egg(176,95,25,4.4f,0xffb4613e);
                stroke(0xffffdda0,2,path(148,101).q(168,108,205,102));
                star(179,115,9,0xffffeb87);
                star(164,112,4,0xffffebb2);
                star(193,113,4,CREAM);
            } else {
                Curve stem=path(147,137).q(176,127,189,79);
                stroke(OUT,7,stem);
                stroke(0xff8fc665,4,stem);
                edge(0xff92ce71,path(168,118).q(135,115,142,88).q(168,90,168,118));
                line(0xff518a65,2,149,98,166,116);
                edge(0xff98ca62,path(173,118).q(187,93,214,105).q(203,130,173,118));
                line(0xff518a65,2,196,110,176,118);
                c.save();c.translate(190,78);
                for(int i=0;i<7;i++) {
                    c.rotate(360f/7);
                    egg(0,-14,10.6f,14.4f,0xfff35e61,OUT,2.1f);
                }
                dot(0,0,16,0xfff56363);
                egg(0,0,12,12,GOLD,OUT,2.4f);
                dot(-3,-3,1.6f,0xffdb7f31);dot(5,-2,1.6f,0xffdb7f31);
                dot(1,5,1.6f,0xffdb7f31);
                c.restore();
            }
        }
    }
}
