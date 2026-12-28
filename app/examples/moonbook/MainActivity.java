package studio.app;

import android.app.Activity;
import android.graphics.*;
import android.graphics.drawable.GradientDrawable;
import android.graphics.drawable.StateListDrawable;
import android.os.Bundle;
import android.text.*;
import android.util.TypedValue;
import android.view.*;
import android.view.inputmethod.*;
import android.widget.*;
import android.window.OnBackInvokedDispatcher;

import java.util.ArrayList;
import java.util.Random;

/** A shared last page for a Korean picture-book workshop. Android 15, Java 17. */
public class MainActivity extends Activity {
    private static final String[] NAMES = {"토끼", "부엉이", "고슴도치", "줄무늬 베개", "찻잔", "꽃 한 송이"};
    private static final int SKY = 0xff191e4b, PAPER = 0xfffff6e4, INK = 0xff302846,
            BERRY = 0xff504386, MELON = 0xffdb5922, BUTTER = 0xffffd97a;
    private static final int FULL = ViewGroup.LayoutParams.MATCH_PARENT, AUTO = ViewGroup.LayoutParams.WRAP_CONTENT;
    private static final int BOOK = 0, PENCIL = 1, QUOTE = 2;
    private enum Mode { EDIT, READ, RETURN }

    private record Page(int friend, int gift, String words) {
        Page(Bundle b) {
            this(b.getInt("friend"), b.getInt("gift"), b.getString("words", ""));
        }
        Bundle pack() {
            Bundle b = new Bundle();
            b.putInt("friend", friend);
            b.putInt("gift", gift);
            b.putString("words", words);
            return b;
        }
        // Preserve the exact draft. Reading, comparison and the last readable line
        // depend on whether something besides separators or format marks remains.
        int lastSpoken() {
            for (int end = words.length(); end > 0; ) {
                int c = words.codePointBefore(end);
                end -= Character.charCount(c);
                if (!Character.isWhitespace(c) && !Character.isSpaceChar(c) &&
                        !Character.isISOControl(c) && Character.getType(c) != Character.FORMAT) return end;
            }
            return -1;
        }
        String description() {
            return NAMES[friend] + "가 달에게 " + NAMES[gift+3] + (gift == 1 ? "을" : "를") + " 건네고 있어요.";
        }
    }

    private Page last = new Page(0, 0, "내 꿈을 반 나눠 줄게.");
    private Page draft = last;
    private Mode mode = Mode.EDIT;
    private boolean wide, large, compact, shortWindow, shortSpread;
    private float density;
    private FrameLayout frame;
    private Insets controls = Insets.NONE;
    private int pageBars, fitted = -1;
    private ScrollView paperScroll, trayScroll;
    private final Art art = new Art();
    private final ArrayList<View> stops = new ArrayList<>();
    private final Tile[] choices = new Tile[6];
    private final TextView[] questions = new TextView[2];
    private LinearLayout tray;
    private Story story;
    private Words words;
    private Earlier previous;
    private View complete;
    private boolean shared;
    private int start = draft.words.length(), end = start, composing = -1, until = -1;
    private int focus = -1, pageY, trayY, editorY, readY;
    private int compareFocus = -1, copyY;
    private boolean keyboard;
    private LinearLayout strip;

    private int dp(float n) { return Math.round(n * density); }
    private static LinearLayout.LayoutParams flex(int w, int h, float weight) {
        return new LinearLayout.LayoutParams(w, h, weight);
    }
    private LinearLayout stack(int orientation) {
        LinearLayout box = new LinearLayout(this);
        box.setOrientation(orientation);
        box.setGravity(Gravity.CENTER);
        box.setBaselineAligned(false);
        return box;
    }
    private ScrollView scroll(View body) {
        ScrollView scroll = new ScrollView(this);
        scroll.setFillViewport(true);
        scroll.setVerticalScrollBarEnabled(shortSpread || mode == Mode.RETURN);
        if (scroll.isVerticalScrollBarEnabled()) {
            scroll.setScrollbarFadingEnabled(false);
            scroll.setScrollBarSize(dp(3));
            scroll.setVerticalScrollbarThumbDrawable(paper(body == story ? BUTTER : BERRY, 0, 2, 0));
        }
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
        if (width > 0) d.setStroke(Math.max(1, dp(width)), border);
        return d;
    }
    private StateListDrawable tactile(int color, int border, int pressed, int radius, float stroke) {
        StateListDrawable d = new StateListDrawable();
        d.addState(new int[]{android.R.attr.state_pressed}, paper(pressed, border, radius, 2));
        d.addState(new int[]{android.R.attr.state_focused}, paper(color, MELON, radius, 3));
        d.addState(new int[]{}, paper(color, border, radius, stroke));
        return d;
    }

    @Override public void onCreate(Bundle saved) {
        super.onCreate(saved);
        density = getResources().getDisplayMetrics().density;
        // In short landscape windows the keyboard may leave room for only one row.
        int width = getResources().getConfiguration().screenWidthDp;
        shortWindow = getResources().getConfiguration().screenHeightDp <= 480;
        shortSpread = width >= 560 && shortWindow;
        wide = width >= 680 || shortSpread;
        large = getResources().getConfiguration().fontScale >= 1.3f;
        compact = width < 355 || large || shortSpread;
        frame = new FrameLayout(this) {
            private final Paint sky = new Paint();
            @Override protected void onMeasure(int widthSpec, int heightSpec) {
                if (tray != null && !wide && MeasureSpec.getMode(heightSpec) == MeasureSpec.EXACTLY)
                    fitEditor(MeasureSpec.getSize(heightSpec) - pageBars);
                if (strip != null && !wide) {
                    // Keep a line for typing. The actions return as the keyboard closes.
                    int room = MeasureSpec.getSize(heightSpec) - getPaddingTop() - getPaddingBottom();
                    boolean enough = true;
                    if (keyboard) {
                        int width = MeasureSpec.getSize(widthSpec) - getPaddingLeft() - getPaddingRight();
                        strip.measure(MeasureSpec.makeMeasureSpec(Math.max(0, width), MeasureSpec.EXACTLY),
                                      MeasureSpec.makeMeasureSpec(0, MeasureSpec.UNSPECIFIED));
                        int line = words.getLineHeight() + words.getPaddingTop() + words.getPaddingBottom();
                        enough = room >= strip.getMeasuredHeight() + Math.max(dp(56), line);
                    }
                    strip.setVisibility(enough ? VISIBLE : GONE);
                }
                super.onMeasure(widthSpec, heightSpec);
                if (wide && tray != null) {
                    int first = choices[0].getMeasuredHeight() + questions[0].getMeasuredHeight();
                    boolean fits = !keyboard || trayScroll.getMeasuredHeight() >= first;
                    trayScroll.setVisibility(fits ? VISIBLE : INVISIBLE);
                }
            }
            @Override protected void onDraw(Canvas canvas) {
                super.onDraw(canvas);
                int w = getWidth(), h = getHeight();
                art.canopy(canvas, w, getPaddingTop());
                sky.setColor(SKY);
                canvas.drawRect(0, h-controls.bottom, w, h, sky);
                canvas.drawRect(0, 0, controls.left, h, sky);
                canvas.drawRect(w-controls.right, 0, w, h, sky);
            }
        };
        frame.setWillNotDraw(false);
        frame.setFocusableInTouchMode(true);
        // The frame only receives focus between pages. Highlight the actual controls.
        frame.setDefaultFocusHighlightEnabled(false);
        frame.setOnApplyWindowInsetsListener((v,i) -> {
            Insets edges = i.getInsets(WindowInsets.Type.systemBars() | WindowInsets.Type.displayCutout());
            if (pageBars != edges.top + edges.bottom) {
                pageBars = edges.top + edges.bottom;
                v.requestLayout();
            }
            Insets bars = Insets.max(edges, i.getInsets(WindowInsets.Type.ime()));
            keyboard = bars.bottom > edges.bottom;
            v.setPadding(bars.left, bars.top, bars.right, bars.bottom);
            // The keyboard can take far more space than the system buttons.
            Insets nav = Insets.min(i.getInsets(WindowInsets.Type.navigationBars()),
                    i.getInsets(WindowInsets.Type.tappableElement()));
            if (!controls.equals(nav)) {
                controls = nav;
                systemAppearance();
                v.invalidate();
            }
            if (words != null && words.isFocused()) words.post(words::showCaret);
            return i;
        });
        setContentView(frame);
        if (saved != null) {
            last = new Page(saved.getBundle("last"));
            shared = saved.getBoolean("shared");
            draft = new Page(saved.getBundle("draft"));
            mode = Mode.valueOf(saved.getString("mode"));
            focus = saved.getInt("focus");
            start = saved.getInt("start");
            end = saved.getInt("end");
            composing = saved.getInt("composing");
            until = saved.getInt("until");
            if (wide == saved.getBoolean("wide")) {
                pageY = saved.getInt("page");
                trayY = saved.getInt("tray");
                editorY = saved.getInt("editor");
                readY = saved.getInt("read");
                compareFocus = saved.getInt("compareFocus", -1);
                copyY = saved.getInt("copy");
            }
        }
        getOnBackInvokedDispatcher().registerOnBackInvokedCallback(
            OnBackInvokedDispatcher.PRIORITY_DEFAULT, this::back);
        display();
    }

    private void remember() {
        if (words == null) {
            readY = paperScroll.getScrollY();
            if (mode == Mode.RETURN) {
                compareFocus = stops.indexOf(frame.findFocus());
                copyY = trayScroll == null ? 0 : trayScroll.getScrollY();
            }
            return;
        }
        focus = stops.indexOf(frame.findFocus());
        start = Math.max(0, words.getSelectionStart());
        end = Math.max(0, words.getSelectionEnd());
        composing = BaseInputConnection.getComposingSpanStart(words.getText());
        until = BaseInputConnection.getComposingSpanEnd(words.getText());
        pageY = paperScroll.getScrollY();
        trayY = trayScroll == null ? 0 : trayScroll.getScrollY();
        editorY = words.getScrollY();
    }
    @Override protected void onSaveInstanceState(Bundle out) {
        remember();
        out.putBundle("last", last.pack());
        out.putBoolean("shared", shared);
        out.putBundle("draft", draft.pack());
        out.putString("mode", mode.name());
        out.putBoolean("wide", wide);
        out.putInt("focus", focus);
        out.putInt("start", start);
        out.putInt("end", end);
        out.putInt("composing", composing);
        out.putInt("until", until);
        out.putInt("page", pageY);
        out.putInt("tray", trayY);
        out.putInt("editor", editorY);
        out.putInt("read", readY);
        out.putInt("compareFocus", compareFocus);
        out.putInt("copy", copyY);
        super.onSaveInstanceState(out);
    }

    private void openPage(Mode next) {
        if (next == Mode.READ) shared = true;
        draft = last;
        focus = composing = until = -1;
        start = end = last.words.length();
        readY = pageY = trayY = editorY = 0;
        mode = next;
        display();
    }
    private void ask() {
        if (draft.equals(last)) return;
        remember();
        readY = copyY = 0;
        compareFocus = -1;
        mode = Mode.RETURN;
        display();
    }
    private void resumeDraft() {
        mode = Mode.EDIT;
        readY = 0;
        display();
    }
    private void back() {
        if (mode == Mode.RETURN) resumeDraft();
        else if (mode == Mode.READ) openPage(Mode.EDIT);
        else if (!last.equals(draft)) ask();
        else finish();
    }
    private boolean canFocus(View target) {
        if (!target.isShown() || !target.isEnabled()) return false;
        if (target instanceof ScrollView)
            return target.canScrollVertically(-1) || target.canScrollVertically(1);
        if (target instanceof Tile)
            return target.getHeight() <= (wide ? trayScroll : paperScroll).getHeight();
        return true;
    }
    @Override public boolean dispatchKeyEvent(KeyEvent e) {
        if (e.getKeyCode() == KeyEvent.KEYCODE_ESCAPE && e.hasNoModifiers()) {
            if (e.getAction() == KeyEvent.ACTION_UP) back();
            return true;
        }
        if (e.getKeyCode() == KeyEvent.KEYCODE_TAB && (e.hasNoModifiers() ||
                e.hasModifiers(KeyEvent.META_SHIFT_ON)) && !stops.isEmpty()) {
            if (e.getAction() == KeyEvent.ACTION_DOWN) {
                int step = e.isShiftPressed() ? -1 : 1;
                int at = stops.indexOf(frame.findFocus());
                if (at < 0 && step < 0) at = 0;
                for (int i = 0; i < stops.size(); i++) {
                    at = (at + step + stops.size()) % stops.size();
                    View target = stops.get(at);
                    if (canFocus(target) && target.requestFocusFromTouch()) {
                        if (!(target instanceof ScrollView))
                            target.requestRectangleOnScreen(new Rect(0, 0, target.getWidth(), target.getHeight()), true);
                        break;
                    }
                }
            }
            return true;
        }
        // On the comparison page each column may scroll independently.
        if (mode == Mode.RETURN && e.hasNoModifiers() &&
                (e.getKeyCode() == KeyEvent.KEYCODE_PAGE_DOWN || e.getKeyCode() == KeyEvent.KEYCODE_PAGE_UP)) {
            if (e.getAction() == KeyEvent.ACTION_DOWN) {
                ScrollView panel = trayScroll != null && frame.findFocus() == trayScroll ? trayScroll : paperScroll;
                int direction = e.getKeyCode() == KeyEvent.KEYCODE_PAGE_DOWN ? 1 : -1;
                panel.scrollBy(0, direction * Math.max(1, 3 * panel.getHeight() / 4));
            }
            return true;
        }
        return super.dispatchKeyEvent(e);
    }

    private void display() {
        if (words != null) {
            getSystemService(InputMethodManager.class).hideSoftInputFromWindow(words.getWindowToken(), 0);
            words.clearFocus();
        }
        frame.removeAllViews();
        frame.requestFocus();
        stops.clear();
        java.util.Arrays.fill(choices, null);
        java.util.Arrays.fill(questions, null);
        tray = strip = null;
        fitted = -1;
        words = null;
        previous = null;
        complete = null;
        trayScroll = null;
        boolean editing = mode == Mode.EDIT;
        boolean dark = mode == Mode.READ;
        frame.setBackgroundColor(dark ? SKY : PAPER);
        int left = shortSpread ? (large ? 45 : 49) : 54;
        LinearLayout book = stack(LinearLayout.VERTICAL);
        frame.addView(book, FULL, FULL);
        if (editing) {
            words = new Words();
            words.setText(draft.words);
            story = new Story(draft);
            tray = choices();
            stops.add(words);
            strip = editActions();
            if (wide) {
                LinearLayout spread = stack(LinearLayout.HORIZONTAL);
                book.addView(spread, FULL, FULL);
                paperScroll = scroll(story);
                spread.addView(paperScroll, flex(0, FULL, left));
                LinearLayout right = stack(LinearLayout.VERTICAL);
                spread.addView(right, flex(0, FULL, 100 - left));
                trayScroll = scroll(tray);
                right.addView(trayScroll, flex(FULL, 0, 1));
                right.addView(strip, FULL, AUTO);
            } else {
                LinearLayout column = stack(LinearLayout.VERTICAL);
                column.addView(story, flex(FULL, AUTO, 1));
                column.addView(tray, FULL, AUTO);
                paperScroll = scroll(column);
                book.addView(paperScroll, flex(FULL, 0, 1));
                book.addView(strip, FULL, AUTO);
            }
            updatePage();
            words.addTextChangedListener(new TextWatcher() {
                @Override public void beforeTextChanged(CharSequence s, int p, int n, int m) {}
                @Override public void onTextChanged(CharSequence s, int p, int n, int m) {}
                @Override public void afterTextChanged(Editable s) {
                    draft = new Page(draft.friend, draft.gift, s.toString());
                    refreshActions();
                }
            });
            if (focus >= 0 && focus < stops.size()) {
                View v = stops.get(focus);
                if (v.isEnabled()) v.requestFocusFromTouch();
            }
            words.setSelection(Math.min(start, words.length()), Math.min(end, words.length()));
            words.restoring = words.isFocused() && start > end;
            if (words.isFocused() && composing >= 0 && composing < until && until <= words.length()) {
                InputConnection c = words.onCreateInputConnection(new EditorInfo());
                if (c != null) c.setComposingRegion(composing, until);
            }
        } else {
            story = new Story(last);
            paperScroll = scroll(story);
            if (!dark) stops.add(paperScroll);
            if (wide && !dark) {
                book.setOrientation(LinearLayout.HORIZONTAL);
                book.addView(paperScroll, flex(0, FULL, left));
                book.addView(confirmActions(), flex(0, FULL, 100 - left));
            } else {
                book.addView(paperScroll, flex(FULL, 0, 1));
                book.addView(dark ? readActions() : confirmActions(), FULL, AUTO);
            }
        }
        book.getViewTreeObserver().addOnPreDrawListener(new ViewTreeObserver.OnPreDrawListener() {
            @Override public boolean onPreDraw() {
                book.getViewTreeObserver().removeOnPreDrawListener(this);
                if (book.getParent() != frame) return true;
                restorePage(paperScroll, editing ? pageY : readY);
                if (trayScroll != null) restorePage(trayScroll, editing ? trayY : copyY);
                if (mode == Mode.RETURN && compareFocus >= 0 && compareFocus < stops.size()) {
                    View target = stops.get(compareFocus);
                    if (canFocus(target)) target.requestFocusFromTouch();
                }
                if (words != null) {
                    words.scrollTo(0, editorY);
                    // If the last line was already visible, revealing the whole bubble
                    // would put a different animal under a just-tapped gift.
                    if (!words.caretVisible()) words.showCaret();
                }
                return true;
            }
        });
        systemAppearance();
    }
    private void restorePage(ScrollView pane, int target) {
        pane.scrollTo(0, target);
        if (pane.getScrollY() >= target) return;
        // The first layout can be taller while system bars are being attached.
        // Retry a clamped offset only if the reader hasn't since moved elsewhere.
        pane.addOnLayoutChangeListener(new View.OnLayoutChangeListener() {
            int placed = pane.getScrollY();
            @Override public void onLayoutChange(View v, int l, int t, int r, int b,
                                                  int ol, int ot, int or, int ob) {
                pane.removeOnLayoutChangeListener(this);
                if (pane.getScrollY() == placed && b - t < ob - ot) pane.scrollTo(0, target);
            }
        });
    }

    private void systemAppearance() {
        boolean covered = controls.left > 0 || controls.right > 0 || controls.bottom > 0;
        Window window = getWindow();
        if (window.isNavigationBarContrastEnforced() == covered)
            window.setNavigationBarContrastEnforced(!covered);
        WindowInsetsController bars = window.getInsetsController();
        if (bars != null) {
            int light = WindowInsetsController.APPEARANCE_LIGHT_NAVIGATION_BARS;
            bars.setSystemBarsAppearance(covered || mode == Mode.READ ? 0 : light,
                    light | WindowInsetsController.APPEARANCE_LIGHT_STATUS_BARS);
        }
    }
    private void updatePage() {
        story.picture.setContentDescription(draft.description());
        story.invalidate();
        for (int i = 0; i < choices.length; i++) {
            boolean picked = i < 3 ? draft.friend == i : draft.gift == i - 3;
            View tile = choices[i];
            tile.setSelected(picked);
            tile.setBackground(picked ? tactile(0xffffeab5, 0xffe88237, 0xffffd68a, 17, 2)
                : tactile(0xfffffcf4, 0xffeadcca, 0xffffedcc, 17, 1));
        }
        refreshActions();
    }
    private void refreshActions() {
        previous.refresh();
        complete.setEnabled(draft.lastSpoken() >= 0);
        complete.setAlpha(complete.isEnabled() ? 1f : .59f);
    }
    // Compress the single column over the last 60dp of room. Keep both read-aloud
    // questions, text sizes and actions. Longer speech, large type and the IME scroll.
    private void fitEditor(int room) {
        int height = Math.min(dp(624), Math.max(dp(564), room));
        if (height == fitted) return;
        fitted = height;
        float t = (dp(624) - height) / (float) dp(60);
        story.title.setPadding(dp(8), dp(9 - 2*t), dp(8), dp(4));
        int floor = getResources().getConfiguration().fontScale > 1f ? 118 : 142;
        story.picture.getLayoutParams().height = dp(156 + (floor - 156)*t);
        words.setMinHeight(dp(64 - 8*t));
        tray.setPadding(dp(16), dp(9 - 2*t), dp(16), dp(4));
        questions[0].setPadding(dp(2), 0, 0, dp(5 - t));
        questions[1].setPadding(dp(2), dp(9 - 2*t), 0, dp(5 - t));
        for (Tile tile : choices) {
            tile.setPadding(dp(3), dp(4 - t), dp(3), dp(6 - 2*t));
            tile.icon.getLayoutParams().height = dp(58 - 10*t);
        }
    }
    private LinearLayout choices() {
        LinearLayout box = stack(LinearLayout.VERTICAL);
        box.setBackgroundColor(PAPER);
        box.setPadding(dp(shortSpread ? 6 : 16), dp(shortSpread ? 3 : wide ? 18 : 9), dp(shortSpread ? 6 : 16), dp(4));
        for (int group = 0; group < 2; group++) {
            TextView heading = text(group == 0 ? "누가 달에게 갈까?" : "무엇을 건넬까?",
                    wide && !shortSpread ? 19 : 17, INK, true);
            heading.setGravity(Gravity.START | Gravity.CENTER_VERTICAL);
            heading.setPadding(dp(2), dp(group == 0 ? 0 : shortSpread ? 4 : wide ? 22 : 9), 0, dp(shortSpread ? 2 : wide ? 12 : 5));
            questions[group] = heading;
            box.addView(heading, FULL, AUTO);
            ChoiceRow row = new ChoiceRow();
            for (int i = 0; i < 3; i++) {
                int n = group * 3 + i;
                LinearLayout.LayoutParams lp = flex(0, FULL, 1);
                if (i != 0) lp.leftMargin = dp(8);
                choices[n] = new Tile(n);
                stops.add(choices[n]);
                row.addView(choices[n], lp);
            }
            box.addView(row, flex(FULL, AUTO, wide ? 1 : 0));
        }
        return box;
    }
    private class ChoiceRow extends LinearLayout {
        ChoiceRow() {
            super(MainActivity.this);
            setOrientation(HORIZONTAL);
            setBaselineAligned(false);
        }
        @Override protected void onMeasure(int widthSpec, int heightSpec) {
            // Keep both rows aligned. Give the longest single word a little more
            // space if needed, never more than two fifths of the three tiles.
            Tile last = (Tile) getChildAt(2);
            LayoutParams lp = (LayoutParams) last.getLayoutParams();
            int room = MeasureSpec.getSize(widthSpec) - 2*dp(8);
            int word = (int) Math.ceil(Layout.getDesiredWidth(NAMES[2], last.label.getPaint()));
            int need = Math.min(2*room/5, word + last.getPaddingLeft() + last.getPaddingRight());
            lp.weight = need*3 > room && room > 0 ? 2f*need/(room - need) : 1f;
            super.onMeasure(widthSpec, heightSpec);
        }
    }
    private class Tile extends LinearLayout {
        final View icon;
        final TextView label;
        final int option;
        Tile(int number) {
            super(MainActivity.this);
            setOrientation(VERTICAL);
            setGravity(Gravity.CENTER);
            setPadding(dp(3), dp(shortSpread ? 2 : 4), dp(3), dp(shortSpread ? 2 : 6));
            option = number;
            setContentDescription(NAMES[number]);
            setFocusable(true);
            setOnClickListener(v -> {
                draft = new Page(number < 3 ? number : draft.friend,
                    number >= 3 ? number - 3 : draft.gift, draft.words);
                updatePage();
            });
            icon = new View(MainActivity.this) {
                @Override public void onDraw(Canvas canvas) {
                    art.icon(canvas, getWidth(), getHeight(), number);
                }
            };
            addView(icon, flex(FULL, dp(shortSpread ? (large ? 45 : 34) : wide ? 93 : 58), 1));
            label = text(NAMES[number], 14, INK, true);
            label.setImportantForAccessibility(IMPORTANT_FOR_ACCESSIBILITY_NO);
            addView(label, FULL, AUTO);
        }
        @Override protected void onMeasure(int widthSpec, int heightSpec) {
            // Keep the gifts on one line when the longest name fits. On two
            // lines, keep "한 송이" together and align the two long labels.
            if ((option == 3 || option == 5) && MeasureSpec.getMode(widthSpec) == MeasureSpec.EXACTLY) {
                int space = MeasureSpec.getSize(widthSpec) - getPaddingLeft() - getPaddingRight();
                String name = NAMES[option];
                if (Layout.getDesiredWidth(NAMES[3], label.getPaint()) > space)
                    name = option == 3 ? "줄무늬\n베개" : "꽃\n한 송이";
                if (!TextUtils.equals(label.getText(), name)) label.setText(name);
            }
            super.onMeasure(widthSpec, heightSpec);
        }
        @Override protected void dispatchDraw(Canvas c) {
            super.dispatchDraw(c);
            if (isSelected()) art.check(c, getWidth()-dp(14), dp(14), density);
        }
        @Override public CharSequence getAccessibilityClassName() { return RadioButton.class.getName(); }
        @Override public void onInitializeAccessibilityNodeInfo(android.view.accessibility.AccessibilityNodeInfo info) {
            super.onInitializeAccessibilityNodeInfo(info);
            info.setCheckable(true);
            info.setChecked(isSelected());
        }
    }

    private class Action extends LinearLayout {
        final TextView caption;
        Action(String label, int mark, boolean primary, boolean dark, OnClickListener click) {
            super(MainActivity.this);
            setOrientation(HORIZONTAL);
            setGravity(Gravity.CENTER);
            setMinimumHeight(dp(52));
            setPadding(dp(dark ? 18 : 7), dp(9), dp(dark ? 18 : 7), dp(9));
            int ink = dark || primary ? PAPER : BERRY;
            setBackground(primary ? tactile(BERRY, INK, 0xff382e6c, 18, 0)
                : dark ? tactile(0xff302f63, 0xff938db3, BERRY, 25, 1)
                : tactile(0xfff8efde, 0xffd5c4ac, 0xffeddaba, 18, 1));
            boolean icon = mark >= 0 && (!compact || dark);
            if (icon) addView(new Mark(mark, dark || primary ? BUTTER : ink), dp(primary ? 25 : 21), dp(24));
            caption = text(label, primary && mode == Mode.EDIT ? 18 : 15, ink, true);
            if (icon) caption.setPadding(dp(7), 0, 0, 0);
            caption.setImportantForAccessibility(IMPORTANT_FOR_ACCESSIBILITY_NO);
            addView(caption, AUTO, AUTO);
            setContentDescription(label);
            setOnClickListener(click);
            setFocusable(true);
            stops.add(this);
        }
        @Override public CharSequence getAccessibilityClassName() { return Button.class.getName(); }
    }
    // The starting page is available even before anyone has read a page together.
    // Keep one focus target, with a visual clue only when it fits at the user's size.
    private class Earlier extends Action {
        private final View preview;
        private final String pageName = shared ? "아까 본 장" : "처음 장면";
        private final String speechName = shared ? "아까 한 말" : "처음 대사";
        private final String quote;
        private final int quoteWidth;
        private boolean speechOnly;

        Earlier() {
            super("", -1, false, false, v -> ask());
            // Measure the whole two-line label once, including actual font padding.
            // An abbreviated quote might be mistaken for the other child's exact words.
            String line = last.words;
            boolean simple = line.length() <= 60 && line.equals(line.strip()) && line.codePoints()
                .noneMatch(c -> Character.isISOControl(c) || c == 0x2028 || c == 0x2029);
            quote = simple ? speechName + "\n“" + line + "”" : null;
            if (simple) {
                caption.setText(quote);
                int free = MeasureSpec.makeMeasureSpec(0, MeasureSpec.UNSPECIFIED);
                caption.measure(free, free);
            }
            quoteWidth = simple && caption.getLineCount() == 2 && caption.getMeasuredHeight() <= dp(46)
                ? caption.getMeasuredWidth() : Integer.MAX_VALUE;
            preview = new View(MainActivity.this) {
                private final Paint sky = new Paint(Paint.ANTI_ALIAS_FLAG);
                @Override protected void onDraw(Canvas c) {
                    sky.setColor(0xff292853);
                    c.drawRoundRect(0, 0, getWidth(), getHeight(), dp(8), dp(8), sky);
                    c.save();
                    c.translate(dp(1), dp(2));
                    art.icon(c, dp(29), dp(26), last.friend);
                    c.translate(dp(21), dp(6));
                    art.icon(c, dp(25), dp(24), last.gift + 3);
                    c.restore();
                }
            };
            preview.setImportantForAccessibility(IMPORTANT_FOR_ACCESSIBILITY_NO);
            addView(preview, 0, new LinearLayout.LayoutParams(dp(49), dp(33)));
        }

        void refresh() {
            boolean edited = !last.equals(draft);
            boolean samePicture = last.friend == draft.friend && last.gift == draft.gift;
            boolean wordsOnly = edited && samePicture;
            if (!TextUtils.isEmpty(getContentDescription()) && edited == isEnabled() && speechOnly == wordsOnly) return;
            setEnabled(edited);
            setAlpha(edited ? 1f : .64f);
            speechOnly = wordsOnly;
            setContentDescription(wordsOnly ? speechName : pageName);
            requestLayout();
        }

        @Override protected void onMeasure(int widthSpec, int heightSpec) {
            int room = MeasureSpec.getSize(widthSpec) - getPaddingLeft() - getPaddingRight();
            String label = speechOnly ? speechName : pageName;
            int width = (int) Math.ceil(Layout.getDesiredWidth(label, caption.getPaint()));
            boolean available = MeasureSpec.getMode(widthSpec) != MeasureSpec.UNSPECIFIED;
            boolean picture = available && isEnabled() && !speechOnly && room >= dp(49) + dp(3) + width;
            boolean inline = available && speechOnly && room >= quoteWidth;
            int pad = dp(inline ? 3 : 9);
            setPadding(dp(7), pad, dp(7), pad);
            preview.setVisibility(picture ? VISIBLE : GONE);
            caption.setPadding(picture ? dp(3) : 0, 0, 0, 0);
            if (available && width > room && shared && speechOnly) label = "아까\n한 말";
            String value = inline ? quote : label;
            if (!TextUtils.equals(value, caption.getText())) caption.setText(value);
            String hint = speechOnly ? (inline ? last.words : "대사만 바뀌었어요.")
                                     : NAMES[last.friend] + ", " + NAMES[last.gift + 3];
            if (!TextUtils.equals(hint, getStateDescription())) setStateDescription(hint);
            super.onMeasure(widthSpec, heightSpec);
        }
    }
    // Keep the destructive action out of the opening button's column, even
    // when a larger font needs several lines or the keyboard is moving away.
    private LinearLayout pair(View left, View right) {
        LinearLayout row = stack(LinearLayout.HORIZONTAL);
        boolean close = (wide && large) || shortWindow;
        int margin = dp(shortWindow ? 4 : 16);
        row.setPadding(margin, dp(close ? 4 : wide ? 14 : 9), margin, dp(close ? 4 : 13));
        int share = shortSpread ? 49 : compact ? 46 : 44;
        row.addView(left, flex(0, FULL, share));
        LinearLayout.LayoutParams lp = flex(0, FULL, 100 - share);
        lp.leftMargin = dp(shortSpread ? 7 : 10);
        row.addView(right, lp);
        return row;
    }
    private LinearLayout editActions() {
        previous = new Earlier();
        complete = new Action("함께 보기", BOOK, true, false, v -> {
            if (draft.lastSpoken() < 0) return;
            last = draft;
            openPage(Mode.READ);
        });
        return pair(previous, complete);
    }
    private LinearLayout readActions() {
        LinearLayout row = new LinearLayout(this) {
            @Override protected void onDraw(Canvas canvas) {
                super.onDraw(canvas);
                canvas.drawColor(0xff1c224c);
                canvas.drawRect(0, 0, getWidth(), getHeight(), art.grain);
            }
        };
        row.setWillNotDraw(false);
        row.setGravity(Gravity.CENTER);
        row.setPadding(0, dp(7), 0, dp(19));
        ScrollView page = paperScroll;
        Story reading = story;
        Action more = new Action("더 읽기", -1, false, true, v -> {
            if (reading.hasTextBelow(page)) {
                page.scrollBy(0, Math.max(1, page.getHeight() * 3 / 4));
            } else {
                page.scrollTo(0, 0);
            }
        });
        more.setVisibility(View.GONE);
        LinearLayout.LayoutParams lp = flex(AUTO, AUTO, 0);
        lp.rightMargin = dp(9);
        row.addView(more, lp);
        row.addView(new Action("장면 고치기", PENCIL, false, true, v -> openPage(Mode.EDIT)), AUTO, AUTO);
        Runnable describe = () -> {
            boolean below = reading.hasTextBelow(page);
            boolean scrollable = below || page.canScrollVertically(-1);
            more.setVisibility(scrollable ? View.VISIBLE : View.GONE);
            String label = below ? "더 읽기" : "맨 위로";
            if (!label.contentEquals(more.caption.getText())) {
                more.caption.setText(label);
                more.setContentDescription(label);
            }
        };
        page.setOnScrollChangeListener((v, x, y, oldX, oldY) -> describe.run());
        page.addOnLayoutChangeListener((v, l, t, r, b, l0, t0, r0, b0) -> page.post(describe));
        return row;
    }
    private LinearLayout workingCopy() {
        LinearLayout panel = stack(LinearLayout.VERTICAL);
        panel.setPadding(dp(16), dp(16), dp(16), dp(6));
        panel.addView(text("지금 쓰던 장면", 22, INK, true), FULL, AUTO);
        View artView = new View(this) {
            @Override public void onDraw(Canvas c) {
                int size = Math.min(dp(136), Math.min(getWidth() / 2, getHeight()));
                c.save();
                c.translate(getWidth() / 2f - size, (getHeight() - size) / 2f);
                art.icon(c, size, size, draft.friend);
                c.translate(size, 0);
                art.icon(c, size, size, draft.gift + 3);
                c.restore();
            }
        };
        artView.setContentDescription(NAMES[draft.friend] + ", " + NAMES[draft.gift + 3]);
        panel.addView(artView, flex(FULL, dp(46), 1));
        TextView notes = text(draft.lastSpoken() < 0 ? "아직 대사가 없어요." : draft.words, 18, BERRY, true);
        notes.setTextLocale(java.util.Locale.KOREA);
        notes.setLineBreakWordStyle(android.graphics.text.LineBreakConfig.LINE_BREAK_WORD_STYLE_PHRASE);
        notes.setBreakStrategy(Layout.BREAK_STRATEGY_BALANCED);
        notes.setBackground(paper(0xfffffcf4, 0xffe6c8a9, 16, 1));
        notes.setPadding(dp(10), dp(10), dp(10), dp(10));
        panel.addView(notes, FULL, AUTO);
        return panel;
    }
    private LinearLayout confirmActions() {
        LinearLayout column = stack(LinearLayout.VERTICAL);
        if (wide) {
            trayScroll = scroll(workingCopy());
            stops.add(trayScroll);
            column.addView(trayScroll, flex(FULL, 0, 1));
        } else {
            TextView notice = text(shortWindow ? "수정한 건 남아 있어요." : "지금 고친 내용은 그대로 있어요.",
                    shortWindow ? 14 : 17, INK, true);
            notice.setPadding(dp(12), dp(shortWindow ? 2 : 13), dp(12), 0);
            column.addView(notice, FULL, AUTO);
        }
        View cancel = new Action("계속 쓰기", -1, true, false, v -> resumeDraft());
        Action discard = new Action("수정만 버리기", -1, false, false, v -> openPage(Mode.READ));
        discard.caption.setTextColor(0xff883429);
        discard.caption.setBreakStrategy(Layout.BREAK_STRATEGY_BALANCED);
        discard.setBackground(tactile(PAPER, 0xffce9577, 0xffffded1, 18, 1));
        column.addView(pair(cancel, discard), FULL, AUTO);
        return column;
    }

    private class Words extends EditText {
        boolean restoring;
        Words() {
            super(MainActivity.this);
            setSaveEnabled(false);
            setTextSize(TypedValue.COMPLEX_UNIT_SP, wide && !shortSpread ? 20 : 18);
            setTypeface(Typeface.create("sans-serif-medium", Typeface.NORMAL));
            setInputType(InputType.TYPE_CLASS_TEXT | InputType.TYPE_TEXT_FLAG_MULTI_LINE);
            if (shortSpread) {
                setTextLocale(java.util.Locale.KOREA);
                setLineBreakWordStyle(android.graphics.text.LineBreakConfig.LINE_BREAK_WORD_STYLE_PHRASE);
                setBreakStrategy(Layout.BREAK_STRATEGY_BALANCED);
            }
            setImeOptions(EditorInfo.IME_FLAG_NO_FULLSCREEN);
            setMinHeight(dp(shortSpread ? 52 : wide ? 82 : 64));
            setMaxLines(wide ? 7 : 4);
            setGravity(Gravity.CENTER);
            setLineSpacing(dp(2), 1f);
            setBackground(null);
            setHint("친구가 할 말을 적어요");
            setContentDescription("친구가 달에게 하는 말");
            setHintTextColor(0xff766684);
            setTextColor(INK);
            setHighlightColor(0xffded3ff);
            setPadding(dp(compact ? 9 : 0), dp(5), dp(compact ? 9 : 0), dp(5));
            setVerticalScrollBarEnabled(true);
        }
        boolean caretVisible() {
            if (getLayout() == null || getSelectionEnd() < 0) return false;
            Rect line = new Rect(), visible = new Rect();
            getLineBounds(getLayout().getLineForOffset(getSelectionEnd()), line);
            return getLocalVisibleRect(visible) && visible.top <= line.top && line.bottom <= visible.bottom;
        }
        void showCaret() {
            if (!isAttachedToWindow() || !isFocused() || getLayout() == null || getSelectionEnd() < 0) return;
            int caret = getSelectionEnd();
            bringPointIntoView(caret);
            // Keep the bubble and pencil together when the visible page has room.
            // A very small window still needs to reveal the current line first.
            if (getHeight() > 0 && getHeight() <= paperScroll.getHeight()) {
                int y = getScrollY();
                requestRectangleOnScreen(new Rect(0, y, getWidth(), y + getHeight()), true);
                return;
            }
            int line = getLayout().getLineForOffset(caret);
            requestRectangleOnScreen(new Rect(0, getLayout().getLineTop(line) + getTotalPaddingTop(),
                getWidth(), getLayout().getLineBottom(line) + getTotalPaddingTop()), true);
        }
        // Restore only an exact swap during the framework's first selection setup.
        // A delayed setSelection here can undo a user's next tap or replacement.
        private void keepDirection(int a, int b) {
            if (restoring && isFocused() && a > b && b >= 0 &&
                    getSelectionStart() == b && getSelectionEnd() == a) {
                restoring = false;
                setSelection(a, b);
            }
        }
        @Override public boolean onPreDraw() {
            int a = getSelectionStart(), b = getSelectionEnd();
            boolean draw = super.onPreDraw();
            keepDirection(a, b);
            return draw;
        }
        @Override public void onWindowFocusChanged(boolean hasFocus) {
            int a = getSelectionStart(), b = getSelectionEnd();
            super.onWindowFocusChanged(hasFocus);
            if (hasFocus) keepDirection(a, b);
            restoring = false;
        }
    }
    private void focusWords() {
        words.requestFocus();
        words.setSelection(words.length());
        words.showCaret();
        getSystemService(InputMethodManager.class).showSoftInput(words, InputMethodManager.SHOW_IMPLICIT);
    }
    private View speech() {
        LinearLayout slip = stack(LinearLayout.HORIZONTAL);
        slip.setBackground(paper(0xfffffcf0, 0xffd9c8a7, 21, 1));
        if (!compact) {
            Mark quote = new Mark(QUOTE, 0xffb7722d);
            quote.setOnClickListener(v -> focusWords());
            quote.setImportantForAccessibility(View.IMPORTANT_FOR_ACCESSIBILITY_NO);
            slip.addView(quote, dp(42), FULL);
        }
        slip.addView(words, flex(0, AUTO, 1));
        Mark pencil = new Mark(PENCIL, BERRY);
        pencil.setContentDescription("말 고치기");
        pencil.setOnClickListener(v -> focusWords());
        pencil.setImportantForAccessibility(View.IMPORTANT_FOR_ACCESSIBILITY_NO);
        slip.addView(pencil, dp(48), FULL);
        words.setOnFocusChangeListener((v, focused) -> slip.setBackground(
                paper(0xfffffcf2, focused ? 0xffefa44f : 0xffd9c8a7, 21, focused ? 3 : 1)));
        return slip;
    }

    private class Story extends LinearLayout {
        final View picture;
        final TextView title;
        final boolean editing;
        private TextView caption;
        private int lastLetter;

        boolean hasTextBelow(ScrollView page) {
            if (!page.canScrollVertically(1) || lastLetter < 0) return false;
            Layout layout = caption.getLayout();
            if (layout == null) return true;
            // Bottom padding and trailing blank lines are not another line to read.
            int line = layout.getLineForOffset(lastLetter);
            Rect bounds = new Rect();
            caption.getLineBounds(line, bounds);
            return getTop() + caption.getTop() + bounds.bottom >
                page.getScrollY() + page.getHeight() - page.getPaddingBottom();
        }

        Story(Page page) {
            super(MainActivity.this);
            editing = mode == Mode.EDIT;
            boolean confirm = mode == Mode.RETURN;
            setOrientation(VERTICAL);
            setGravity(Gravity.CENTER_HORIZONTAL);
            setWillNotDraw(false);
            String previousTitle = shared ? (shortWindow ? "아까 본 장" : "직전에 함께 본 장면") : "처음 장면";
            boolean shortTitle = (shortSpread && editing) || (shortWindow && confirm);
            title = text(confirm ? previousTitle : "달아, 아직 안 자?",
                shortTitle ? (wide ? 20 : 16) : !editing ? 24 : wide ? 25 : 22, PAPER, true);
            title.setLetterSpacing(.02f);
            boolean tight = shortWindow && !wide && confirm;
            title.setPadding(dp(8), dp(tight ? 0 : shortTitle ? 5 : wide || !editing ? 18 : 9), dp(8), dp(tight ? 0 : 4));
            addView(title, FULL, AUTO);
            picture = new View(MainActivity.this);
            picture.setContentDescription(page.description());
            picture.setImportantForAccessibility(View.IMPORTANT_FOR_ACCESSIBILITY_YES);
            int minimum = editing ? (shortSpread ? 112 : wide ? 204 : 156)
                    : confirm ? (shortSpread ? 92 : wide ? 108 : 157) : 212;
            addView(picture, flex(FULL, dp(minimum), 1));
            if (editing) {
                LinearLayout.LayoutParams lp = flex(FULL, AUTO, 0);
                lp.leftMargin = lp.rightMargin = dp(shortSpread ? 7 : wide ? 22 : 16);
                lp.topMargin = dp(5);
                lp.bottomMargin = dp(shortSpread ? 7 : wide ? 32 : 9);
                addView(speech(), lp);
            } else {
                TextView line = text(page.words, confirm ? 20 : wide ? 28 : 24, 0xffffebbb, true);
                caption = line;
                lastLetter = page.lastSpoken();
                line.setLineSpacing(dp(5), 1f);
                line.setBreakStrategy(Layout.BREAK_STRATEGY_BALANCED);
                line.setTextLocale(java.util.Locale.KOREA);
                line.setLineBreakWordStyle(android.graphics.text.LineBreakConfig.LINE_BREAK_WORD_STYLE_PHRASE);
                line.setPadding(dp(wide && !confirm ? 46 : 18), dp(10), dp(wide && !confirm ? 46 : 18), dp(confirm ? 17 : 21));
                if (tight) {
                    line.setPadding(dp(12), 0, dp(12), dp(7));
                    addView(line, 1, new LayoutParams(FULL, AUTO));
                }
                else addView(line, FULL, AUTO);
            }
        }
        @Override protected void onDraw(Canvas canvas) {
            Page page = editing ? draft : last;
            art.scene(canvas, getWidth(), getHeight(), picture.getTop(), picture.getHeight(),
                      page.friend, page.gift, !editing);
        }
    }
    private class Mark extends View {
        final int icon, color;
        Mark(int icon, int color) { super(MainActivity.this); this.icon = icon; this.color = color; }
        @Override protected void onDraw(Canvas c) { art.mark(c, getWidth()*.5f, getHeight()*.5f, density, icon, color); }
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
            if (available<=0 || width<=0) return;
            float s=Math.min(width/(reading?340f:360f),available/(reading?220f:204f));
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
            moon(present);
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
        void moon(int gift) {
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
            if (gift==0) {
                stroke(new Curve(-42,-1).q(-36,8,-29,0),2.9f,COCOA);
                stroke(new Curve(-5,5).q(3,14,11,5),3,COCOA);
            } else {
                for (int i=0;i<2;i++) {
                    float x=i==0?-36:2,y=i==0?0:5;
                    oval(x,y,4.4f,5.8f,COCOA);
                    dot(x-1,y-2,1.6f,CREAM);
                    dot(x+1.7f,y+1.8f,.8f,PEACH);
                }
            }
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
