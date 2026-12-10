package io.github.schmavis777.gamehub;

import android.app.Activity;
import android.content.Context;
import android.graphics.Color;
import android.graphics.Typeface;
import android.graphics.drawable.Drawable;
import android.graphics.drawable.GradientDrawable;
import android.graphics.drawable.RippleDrawable;
import android.content.res.ColorStateList;
import android.os.Build;
import android.text.TextUtils;
import android.text.format.DateUtils;
import android.util.TypedValue;
import android.view.Gravity;
import android.view.View;
import android.view.WindowInsets;
import android.widget.LinearLayout;
import android.widget.TextView;

/** Kleine Helfer für die Oberfläche. Farben wie GameHub für Windows. */
final class Ui {
    static final int BG = 0xFF0D0F14;
    static final int PANEL = 0xFF13161D;
    static final int PANEL2 = 0xFF1A1E27;
    static final int LINE = 0xFF252A35;
    static final int TEXT = 0xFFE8EAF0;
    static final int MUTED = 0xFF8A91A2;
    static final int ACCENT = 0xFF4F8CFF;
    static final int OK = 0xFF3ECF8E;
    static final int FAV = 0xFFF5B942;

    private Ui() {
    }

    static int dp(Context c, float v) {
        return Math.round(TypedValue.applyDimension(TypedValue.COMPLEX_UNIT_DIP, v, c.getResources().getDisplayMetrics()));
    }

    static GradientDrawable rounded(Context c, int color, float radiusDp, int strokeColor) {
        GradientDrawable d = new GradientDrawable();
        d.setColor(color);
        d.setCornerRadius(dp(c, radiusDp));
        if (strokeColor != 0) d.setStroke(dp(c, 1), strokeColor);
        return d;
    }

    static GradientDrawable gradient(Context c, int top, int bottom, float radiusDp, int strokeColor) {
        GradientDrawable d = new GradientDrawable(GradientDrawable.Orientation.TL_BR, new int[]{top, bottom});
        d.setCornerRadius(dp(c, radiusDp));
        if (strokeColor != 0) d.setStroke(dp(c, 1), strokeColor);
        return d;
    }

    /** Hintergrund mit Berührungs-Effekt. */
    static Drawable pressable(Drawable base) {
        return new RippleDrawable(ColorStateList.valueOf(0x33FFFFFF), base, base);
    }

    /** Mischt zwei Farben, t = 0 gibt a, t = 1 gibt b. */
    static int mix(int a, int b, float t) {
        int r = Math.round(Color.red(a) + (Color.red(b) - Color.red(a)) * t);
        int g = Math.round(Color.green(a) + (Color.green(b) - Color.green(a)) * t);
        int bl = Math.round(Color.blue(a) + (Color.blue(b) - Color.blue(a)) * t);
        return Color.rgb(r, g, bl);
    }

    static TextView text(Context c, CharSequence s, float sp, int color, boolean bold) {
        TextView t = new TextView(c);
        t.setText(s);
        t.setTextSize(TypedValue.COMPLEX_UNIT_SP, sp);
        t.setTextColor(color);
        if (bold) t.setTypeface(Typeface.create("sans-serif-medium", Typeface.BOLD));
        return t;
    }

    static TextView oneLine(TextView t) {
        t.setSingleLine(true);
        t.setEllipsize(TextUtils.TruncateAt.END);
        return t;
    }

    /** Runder Punkt in Launcher-Farbe, wie in der Seitenleiste am PC. */
    static View dot(Context c, int color, int sizeDp) {
        View v = new View(c);
        GradientDrawable d = new GradientDrawable();
        d.setShape(GradientDrawable.OVAL);
        d.setColor(color);
        v.setBackground(d);
        LinearLayout.LayoutParams lp = new LinearLayout.LayoutParams(dp(c, sizeDp), dp(c, sizeDp));
        lp.gravity = Gravity.CENTER_VERTICAL;
        v.setLayoutParams(lp);
        return v;
    }

    /** Das bunte GameHub-Zeichen aus der App am PC (conic-gradient). */
    static View brandMark(Context c, int sizeDp) {
        View v = new View(c);
        GradientDrawable d = new GradientDrawable();
        d.setGradientType(GradientDrawable.SWEEP_GRADIENT);
        d.setColors(new int[]{0xFF5AA9E6, 0xFF2DD4BF, 0xFF9D7BFF, 0xFFFF5A5F, 0xFFD4D4D8, 0xFF5AA9E6});
        d.setCornerRadius(dp(c, sizeDp * 0.28f));
        v.setBackground(d);
        LinearLayout.LayoutParams lp = new LinearLayout.LayoutParams(dp(c, sizeDp), dp(c, sizeDp));
        lp.gravity = Gravity.CENTER_VERTICAL;
        v.setLayoutParams(lp);
        return v;
    }

    /** "Vor 2 Tagen", "Gestern", … in der Sprache des Handys. */
    static CharSequence ago(long when) {
        if (when <= 0) return "";
        return DateUtils.getRelativeTimeSpanString(when, System.currentTimeMillis(), DateUtils.MINUTE_IN_MILLIS,
                DateUtils.FORMAT_ABBREV_RELATIVE);
    }

    static String date(Context c, long when) {
        return DateUtils.formatDateTime(c, when, DateUtils.FORMAT_SHOW_DATE | DateUtils.FORMAT_SHOW_YEAR | DateUtils.FORMAT_NUMERIC_DATE);
    }

    /** Ab Android 15 zeichnen Apps bis unter die Statusleiste: Abstand dafür einbauen. */
    @SuppressWarnings("deprecation")
    static void applyInsets(Activity a, View root) {
        // Auf allen Versionen gleich: randlos zeichnen und selbst Abstand halten
        if (Build.VERSION.SDK_INT >= 30) {
            a.getWindow().setDecorFitsSystemWindows(false);
        } else {
            root.setSystemUiVisibility(View.SYSTEM_UI_FLAG_LAYOUT_STABLE
                    | View.SYSTEM_UI_FLAG_LAYOUT_FULLSCREEN | View.SYSTEM_UI_FLAG_LAYOUT_HIDE_NAVIGATION);
        }
        final int l = root.getPaddingLeft(), t = root.getPaddingTop(), r = root.getPaddingRight(), b = root.getPaddingBottom();
        root.setOnApplyWindowInsetsListener((v, insets) -> {
            int il, it, ir, ib;
            if (Build.VERSION.SDK_INT >= 30) {
                android.graphics.Insets s = insets.getInsets(WindowInsets.Type.systemBars() | WindowInsets.Type.ime()
                        | WindowInsets.Type.displayCutout());
                il = s.left;
                it = s.top;
                ir = s.right;
                ib = s.bottom;
            } else {
                il = insets.getSystemWindowInsetLeft();
                it = insets.getSystemWindowInsetTop();
                ir = insets.getSystemWindowInsetRight();
                ib = insets.getSystemWindowInsetBottom();
            }
            v.setPadding(l + il, t + it, r + ir, b + ib);
            return insets;
        });
        root.requestApplyInsets();
    }
}
