package studio.app;

import android.app.Activity;
import android.content.ClipData;
import android.content.ContentResolver;
import android.content.Intent;
import android.graphics.Bitmap;
import android.graphics.ColorSpace;
import android.graphics.ImageDecoder;
import android.graphics.Insets;
import android.graphics.Typeface;
import android.net.Uri;
import android.os.Bundle;
import android.view.View;
import android.view.WindowInsets;
import android.view.WindowInsetsController;
import android.widget.Button;
import android.widget.LinearLayout;
import android.widget.ScrollView;
import android.widget.TextView;

import java.io.IOException;
import java.io.InputStream;
import java.nio.ByteBuffer;
import java.util.Locale;

/** Inspect only one user-picked screenshot of the companion palette. No file history. */
public class MainActivity extends Activity {
    private static final int OPEN = 1;
    private static final int LIMIT = 8 * 1024 * 1024;
    private static final int[] EXPECTED = {0xff0000, 0x00ff00, 0x0000ff, 0x28344a};
    private static final String INTRO = "시험 색판의 원본 PNG를 고르세요.\n"
            + "360×640 또는 720×1280 한 장만 읽습니다.\n\n"
            + "이 화면에 색과 위치만 표시합니다.\n파일과 결과를 저장하거나 보내지 않습니다.";
    private static final String BAD = "색판을 읽을 수 없습니다.\n"
            + "크기와 표시줄 위치를 확인한 뒤\n원본 PNG를 다시 선택하세요.";
    private Button pick, clear;
    private TextView output;
    private ScrollView scroll;

    @Override protected void onCreate(Bundle saved) {
        super.onCreate(saved);
        setRecentsScreenshotEnabled(false);
        LinearLayout sheet = new LinearLayout(this);
        sheet.setOrientation(LinearLayout.VERTICAL);
        sheet.setBackgroundColor(0xfff9f9f9);
        sheet.setOnApplyWindowInsetsListener((v, wi) -> {
            Insets bar = wi.getInsets(WindowInsets.Type.systemBars() | WindowInsets.Type.displayCutout());
            v.setPadding(bar.left+16, bar.top+10, bar.right+16, bar.bottom+8);
            return wi;
        });
        TextView title = new TextView(this);
        title.setText("색판 판독");
        title.setTextColor(0xff141414);
        title.setTextSize(24);
        title.setTypeface(Typeface.DEFAULT_BOLD);
        title.setAccessibilityHeading(true);
        sheet.addView(title);
        LinearLayout actions = new LinearLayout(this);
        pick = new Button(this);
        pick.setText("PNG 한 장 선택");
        pick.setOnClickListener(v -> open());
        actions.addView(pick, new LinearLayout.LayoutParams(0, -2, 2));
        clear = new Button(this);
        clear.setText("지우기");
        clear.setOnClickListener(v -> show(INTRO));
        actions.addView(clear, new LinearLayout.LayoutParams(0, -2, 1));
        sheet.addView(actions);
        output = new TextView(this);
        output.setTextColor(0xff161616);
        output.setTextSize(15);
        output.setLineSpacing(1, 1);
        output.setPadding(2, 10, 2, 4);
        output.setAccessibilityLiveRegion(View.ACCESSIBILITY_LIVE_REGION_POLITE);
        scroll = new ScrollView(this);
        scroll.addView(output);
        sheet.addView(scroll, new LinearLayout.LayoutParams(-1, 0, 1));
        setContentView(sheet);
        int light = WindowInsetsController.APPEARANCE_LIGHT_STATUS_BARS
                | WindowInsetsController.APPEARANCE_LIGHT_NAVIGATION_BARS;
        getWindow().getInsetsController().setSystemBarsAppearance(light, light);
        show(INTRO);
    }

    private void show(String text) {
        output.setTypeface(text.contains("sRGB") ? Typeface.MONOSPACE : Typeface.DEFAULT);
        output.setText(text);
        clear.setEnabled(!text.equals(INTRO));
        pick.setEnabled(true);
        scroll.scrollTo(0, 0);
    }

    private void open() {
        pick.setEnabled(false);
        clear.setEnabled(false);
        scroll.scrollTo(0, 0);
        output.setText("선택을 기다립니다.");
        Intent request = new Intent(Intent.ACTION_OPEN_DOCUMENT)
                .addCategory(Intent.CATEGORY_OPENABLE).setType("image/png")
                .putExtra(Intent.EXTRA_ALLOW_MULTIPLE, false)
                .putExtra(Intent.EXTRA_LOCAL_ONLY, true);
        try {
            startActivityForResult(request, OPEN);
        } catch (android.content.ActivityNotFoundException | SecurityException error) {
            show("시스템 파일 선택기를 열지 못했습니다.");
        }
    }

    static Uri single(Intent result) {
        if (result == null) return null;
        Uri uri = result.getData();
        if (uri == null || !"content".equals(uri.getScheme()) || uri.getAuthority() == null) return null;
        ClipData items = result.getClipData();
        if (items != null && (items.getItemCount() != 1 || !uri.equals(items.getItemAt(0).getUri())))
            return null;
        return uri;
    }

    @Override protected void onActivityResult(int request, int result, Intent data) {
        super.onActivityResult(request, result, data);
        if (request != OPEN) return;
        if (result != RESULT_OK) {
            show("선택을 취소했습니다.");
            return;
        }
        Uri file = single(data);
        if (file == null) {
            show("이 기기의 PNG 한 장만 골라 주세요.");
            return;
        }
        pick.setEnabled(false);
        clear.setEnabled(false);
        output.setText("색판을 읽고 있습니다.");
        ContentResolver resolver = getContentResolver();
        new Thread(() -> {
            String report;
            try (InputStream input = resolver.openInputStream(file)) {
                report = input == null ? BAD : read(input);
            } catch (IOException | RuntimeException error) {
                report = BAD;
            }
            String text = report;
            runOnUiThread(() -> {
                if (!isDestroyed() && !isFinishing()) show(text);
            });
        }).start();
    }

    // Some decoders can return only the first frame of an animated PNG.
    static boolean stillPng(byte[] data) {
        ByteBuffer in = ByteBuffer.wrap(data);
        if (in.remaining() < 33 || in.getLong() != 0x89504e470d0a1a0aL) return false;
        if (in.getInt(8) != 13 || in.getInt(12) != 0x49484452) return false; // IHDR
        if (!supported(in.getInt(16), in.getInt(20))) return false;
        while (in.remaining() >= 12) {
            int size = in.getInt(), type = in.getInt();
            if (size < 0 || size > in.remaining()-4) return false;
            if (type == 0x6163544c) return false; // acTL
            in.position(in.position() + size + 4);
            if (type == 0x49454e44) return size == 0 && !in.hasRemaining(); // IEND
        }
        return false;
    }

    static boolean supported(int w, int h) {
        return (w == 360 && h == 640) || (w == 720 && h == 1280);
    }

    static String read(InputStream input) throws IOException {
        byte[] data = input.readNBytes(LIMIT + 1);
        if (data.length > LIMIT || !stillPng(data)) throw new IOException();
        Bitmap image = ImageDecoder.decodeBitmap(ImageDecoder.createSource(ByteBuffer.wrap(data)),
                (decoder, info, source) -> {
                    int w = info.getSize().getWidth(), h = info.getSize().getHeight();
                    if (!"image/png".equals(info.getMimeType()) || info.isAnimated()
                            || !supported(w, h))
                        throw new IllegalArgumentException();
                    decoder.setAllocator(ImageDecoder.ALLOCATOR_SOFTWARE);
                    decoder.setTargetColorSpace(ColorSpace.get(ColorSpace.Named.SRGB));
                });
        try {
            return inspect(image);
        } finally {
            image.recycle();
        }
    }

    static int rgb(Bitmap b, int x, int y) {
        int raw = b.getPixel(x, y);
        if ((raw >>> 24) != 255) throw new IllegalArgumentException();
        return raw & 0xffffff;
    }

    static int delta(int a, int b) {
        int max = 0;
        for (int shift = 0; shift < 24; shift += 8)
            max = Math.max(max, Math.abs(((a >> shift) & 255) - ((b >> shift) & 255)));
        return max;
    }

    static int same(Bitmap b, int x, int y) {
        int value = rgb(b, x, y), n = 0;
        for (int j = y-2; j <= y+2; j++)
            for (int i = x-2; i <= x+2; i++)
                if (rgb(b, i, j) == value) n++;
        return n;
    }

    static int worst(Bitmap b, int x, int y, int expected) {
        int max = 0;
        for (int j = y-2; j <= y+2; j++)
            for (int i = x-2; i <= x+2; i++)
                max = Math.max(max, delta(rgb(b, i, j), expected));
        return max;
    }

    // Test the shape separately from the center and RGB order.
    static void edges(Bitmap b, int x, int y, int step) {
        int left = Math.round(.6f * step), right = Math.round(.28f * b.getWidth());
        int radius = Math.round(.72f * step);
        int bg = rgb(b, 4, y), ink = rgb(b, left+3, y);
        if (ink == bg || rgb(b, right-3, y) != ink || rgb(b, left-3, y) != bg
                || rgb(b, right+3, y) != bg) throw new IllegalArgumentException();
        for (int sign : new int[]{-1, 1})
            if (rgb(b, x, y + sign*(radius-3)) != ink || rgb(b, x, y + sign*(radius+3)) != bg)
                throw new IllegalArgumentException();
    }

    static void point(StringBuilder out, Bitmap b, String label, int x, int y) {
        out.append(String.format(Locale.ROOT, "%s  %3d,%4d  %06X  %2d/25\n",
                label, x, y, rgb(b, x, y), same(b, x, y)));
    }

    static String inspect(Bitmap b) {
        int w = b.getWidth(), h = b.getHeight(), x = w / 6;
        boolean small = w == 360;
        int top = 28, bottom = small ? 48 : 56;
        int step = Math.min(w/12, (h-top-bottom)/18);
        StringBuilder out = new StringBuilder();
        out.append(w).append("×").append(h).append("  ·  위/아래 ").append(top).append("/")
                .append(bottom).append(" 가정\n\n색판 x=").append(x).append("  ·  sRGB\n")
                .append(" y    기준      중심     일치   오차\n");
        for (int i = 0; i < 4; i++) {
            int y = (int)(top + (5.8f + i*2) * step);
            edges(b, x, y, step);
            int value = rgb(b, x, y);
            out.append(String.format(Locale.ROOT, "%3d  %06X  %06X  %2d/25 %3d/%d\n",
                    y, EXPECTED[i], value, same(b, x, y), delta(value, EXPECTED[i]),
                    worst(b, x, y, EXPECTED[i])));
        }

        int sx = small ? 3 : 27, sy = 6, bg = rgb(b, 2, 4);
        for (int j = 6; j <= 20; j++)
            for (int i = small ? 3 : 27; i <= (small ? 31 : 55); i++)
                if (delta(rgb(b, i, j), bg) > delta(rgb(b, sx, sy), bg)) { sx = i; sy = j; }
        out.append("\n후보     x,   y    중심    일치\n");
        if (rgb(b, sx, sy) == bg) out.append("시계  구별 안 됨\n");
        else point(out, b, "시계", sx, sy);
        point(out, b, "위쪽", 2, 4);
        if (small) {
            point(out, b, "뒤로", 74, 616);
            point(out, b, "홈  ", 179, 616);
            point(out, b, "최근", 281, 616);
            point(out, b, "아래", 134, 619);
        } else {
            point(out, b, "뒤로", 48, 1252);
            point(out, b, "홈  ", 128, 1252);
            point(out, b, "목록", 334, 1245);
            point(out, b, "아래", 219, 1252);
        }
        return out.append("\n일치  중심과 같은 수 (5×5)\n오차  최대 채널 차이 (중심/5×5)")
                .append("\n위쪽·아래는 배경 표본입니다.").toString();
    }
}
