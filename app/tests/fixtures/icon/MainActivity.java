package studio.app;

import android.app.Activity;
import android.graphics.Bitmap;
import android.graphics.Canvas;
import android.graphics.drawable.AdaptiveIconDrawable;
import android.graphics.drawable.ColorDrawable;
import android.graphics.drawable.Drawable;
import android.os.Bundle;
import android.widget.ImageView;

/** Use the APK's actual manifest entry, not a preview copied into the fixture. */
public class MainActivity extends Activity {
    @Override protected void onCreate(Bundle state) {
        super.onCreate(state);
        String name = "io.github.highkcal.designlab.moonbook:mipmap/launcher";
        int entry = getApplicationInfo().icon;
        if (entry == 0 || !getResources().getResourceName(entry).equals(name))
            throw new AssertionError("Missing manifest icon");
        Bitmap sheet = render(getResources().getDrawable(entry, null));
        if (!sheet.sameAs(render(getApplicationInfo().loadIcon(getPackageManager()))))
            throw new AssertionError("Package icon differs");
        ImageView preview = new ImageView(this);
        preview.setImageBitmap(sheet);
        preview.setContentDescription(name);
        setContentView(preview);
    }

    private Bitmap render(Drawable base) {
        Bitmap sheet = Bitmap.createBitmap(576, 232, Bitmap.Config.ARGB_8888);
        Canvas canvas = new Canvas(sheet);
        canvas.drawColor(0xfffaf7f1);
        for (int i = 0; i < 3; i++) {
            AdaptiveIconDrawable icon = (AdaptiveIconDrawable) base.getConstantState()
                .newDrawable(getResources()).mutate();
            Drawable layer = icon.getMonochrome();
            if (layer == null) throw new AssertionError("Missing monochrome drawing");
            if (i != 0) {
                layer = layer.mutate();
                layer.setTint(i == 1 ? 0xff312557 : 0xffe2daff);
                icon = new AdaptiveIconDrawable(
                    new ColorDrawable(i == 1 ? 0xffddd5fa : 0xff42386b), layer);
            }
            int x = 96 + i*192;
            icon.setBounds(x-72, 16, x+72, 160);
            icon.draw(canvas);
            icon.setBounds(x-23, 173, x+23, 219);
            icon.draw(canvas);
        }
        return sheet;
    }
}
