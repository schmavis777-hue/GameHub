package io.github.schmavis777.gamehub;

import android.app.Activity;
import android.content.SharedPreferences;
import android.os.Bundle;
import android.os.Handler;
import android.os.Looper;
import android.text.TextUtils;
import android.view.Gravity;
import android.view.View;
import android.view.ViewGroup;
import android.widget.ImageView;
import android.widget.LinearLayout;
import android.widget.ScrollView;
import android.widget.TextView;
import android.widget.Toast;

import java.util.concurrent.ExecutorService;
import java.util.concurrent.Executors;

/** Ein Spiel: Beschreibung, Spielen, Aktualisieren, Favorit, App-Info. */
public class DetailActivity extends Activity {

    static final String EXTRA_PKG = "pkg";
    private static final int COLLAPSED_LINES = 6;

    private final ExecutorService bg = Executors.newSingleThreadExecutor();
    private final Handler ui = new Handler(Looper.getMainLooper());

    private GameRepo repo;
    private String pkg;
    private Game game;
    private boolean expanded;

    private ScrollView scroll;
    private TextView descView, descSource, moreBtn;

    @Override
    protected void onCreate(Bundle state) {
        super.onCreate(state);
        repo = new GameRepo(this);
        pkg = getIntent().getStringExtra(EXTRA_PKG);
        scroll = new ScrollView(this);
        scroll.setBackgroundColor(Ui.BG);
        scroll.setFillViewport(true);
        setContentView(scroll);
        Ui.applyInsets(this, scroll);
    }

    @Override
    protected void onResume() {
        super.onResume();
        if (pkg == null) {
            finish();
            return;
        }
        // Nach einem Update hat sich die Version geändert, darum jedes Mal neu laden
        bg.execute(() -> {
            Game g = repo.load(pkg);
            ui.post(() -> {
                if (isFinishing() || isDestroyed()) return;
                if (g == null) { // inzwischen deinstalliert
                    finish();
                    return;
                }
                game = g;
                build();
                loadDescription();
            });
        });
    }

    @Override
    protected void onDestroy() {
        bg.shutdownNow();
        super.onDestroy();
    }

    private void build() {
        Game g = game;
        LinearLayout page = new LinearLayout(this);
        page.setOrientation(LinearLayout.VERTICAL);

        // Kopf mit Verlauf in der Farbe der Herkunft
        LinearLayout head = new LinearLayout(this);
        head.setOrientation(LinearLayout.VERTICAL);
        head.setPadding(dp(16), dp(8), dp(16), dp(22));
        head.setBackground(new android.graphics.drawable.GradientDrawable(
                android.graphics.drawable.GradientDrawable.Orientation.TOP_BOTTOM,
                new int[]{Ui.mix(g.store.color, Ui.BG, 0.72f), Ui.BG}));

        TextView back = Ui.text(this, "←", 24, Ui.TEXT, false);
        back.setContentDescription(getString(R.string.back));
        back.setGravity(Gravity.CENTER);
        back.setBackground(Ui.pressable(Ui.rounded(this, 0x55000000, 20, 0)));
        back.setOnClickListener(v -> finish());
        head.addView(back, new LinearLayout.LayoutParams(dp(40), dp(40)));

        LinearLayout top = new LinearLayout(this);
        top.setGravity(Gravity.CENTER_VERTICAL);
        top.setPadding(0, dp(16), 0, 0);
        ImageView icon = new ImageView(this);
        icon.setImageDrawable(g.icon);
        top.addView(icon, new LinearLayout.LayoutParams(dp(88), dp(88)));
        LinearLayout names = new LinearLayout(this);
        names.setOrientation(LinearLayout.VERTICAL);
        names.setPadding(dp(16), 0, 0, 0);
        TextView title = Ui.text(this, g.label, 25, Ui.TEXT, true);
        title.setMaxLines(3);
        title.setEllipsize(TextUtils.TruncateAt.END);
        names.addView(title);
        LinearLayout src = new LinearLayout(this);
        src.setGravity(Gravity.CENTER_VERTICAL);
        src.setPadding(0, dp(6), 0, 0);
        src.addView(Ui.dot(this, g.store.color, 8));
        String srcText = g.store.label(this) + (g.engine != null ? " · " + g.engine : "");
        TextView st = Ui.text(this, srcText, 14, Ui.MUTED, false);
        st.setPadding(dp(8), 0, 0, 0);
        src.addView(st);
        names.addView(src);
        top.addView(names, new LinearLayout.LayoutParams(0, ViewGroup.LayoutParams.WRAP_CONTENT, 1));
        head.addView(top);
        page.addView(head);

        LinearLayout body = new LinearLayout(this);
        body.setOrientation(LinearLayout.VERTICAL);
        body.setPadding(dp(16), 0, dp(16), dp(32));

        // Knöpfe: Spielen (grün wie am PC), Aktualisieren, Favorit
        LinearLayout actions = new LinearLayout(this);
        actions.setOrientation(LinearLayout.HORIZONTAL);
        TextView play = button(getString(R.string.play), Ui.OK, Ui.BG);
        play.setTextSize(17);
        play.setOnClickListener(v -> Actions.launch(this, g, repo));
        actions.addView(play, new LinearLayout.LayoutParams(0, dp(52), 1.25f));
        TextView update = button("↻  " + getString(R.string.update), Ui.PANEL2, Ui.TEXT);
        update.setOnClickListener(v -> Actions.update(this, g));
        LinearLayout.LayoutParams ulp = new LinearLayout.LayoutParams(0, dp(52), 1f);
        ulp.leftMargin = dp(10);
        actions.addView(update, ulp);
        TextView fav = button(g.favorite ? "★" : "☆", Ui.PANEL2, g.favorite ? Ui.FAV : Ui.TEXT);
        fav.setTextSize(22);
        fav.setPadding(0, 0, 0, 0);
        fav.setContentDescription(getString(R.string.favorite));
        fav.setOnClickListener(v -> {
            g.favorite = repo.toggleFavorite(g.pkg);
            fav.setText(g.favorite ? "★" : "☆");
            fav.setTextColor(g.favorite ? Ui.FAV : Ui.TEXT);
        });
        LinearLayout.LayoutParams flp = new LinearLayout.LayoutParams(dp(52), dp(52));
        flp.leftMargin = dp(10);
        actions.addView(fav, flp);
        body.addView(actions);

        String hint;
        if (g.store == Store.OTHER) hint = getString(R.string.update_hint_other);
        else if (g.store == Store.EPIC) hint = getString(R.string.update_hint_epic);
        else hint = getString(R.string.update_hint, g.store.label(this));
        TextView hintView = Ui.text(this, hint, 13, Ui.MUTED, false);
        hintView.setPadding(0, dp(10), 0, dp(20));
        body.addView(hintView);

        // Infos in zwei Spalten
        String version = g.versionName != null ? g.versionName : "–";
        body.addView(infoRow(getString(R.string.info_version), version,
                getString(R.string.info_updated), Ui.date(this, g.lastUpdate)));
        body.addView(infoRow(getString(R.string.info_installed), Ui.date(this, g.firstInstall),
                getString(R.string.info_engine), g.engine != null ? g.engine : getString(R.string.info_engine_unknown)));

        // Beschreibung
        TextView dh = Ui.text(this, getString(R.string.description), 18, Ui.TEXT, true);
        dh.setPadding(0, dp(18), 0, dp(8));
        body.addView(dh);
        descView = Ui.text(this, getString(R.string.desc_loading), 15, 0xFFC9CCD6, false);
        descView.setLineSpacing(0, 1.3f);
        descView.setMaxLines(COLLAPSED_LINES);
        descView.setEllipsize(TextUtils.TruncateAt.END);
        body.addView(descView);
        moreBtn = Ui.text(this, getString(R.string.more), 14, Ui.ACCENT, true);
        moreBtn.setPadding(0, dp(8), 0, dp(4));
        moreBtn.setVisibility(View.GONE);
        moreBtn.setOnClickListener(v -> {
            expanded = !expanded;
            descView.setMaxLines(expanded ? Integer.MAX_VALUE : COLLAPSED_LINES);
            moreBtn.setText(expanded ? R.string.less : R.string.more);
        });
        body.addView(moreBtn);
        descSource = Ui.text(this, "", 12, Ui.MUTED, false);
        descSource.setPadding(0, dp(6), 0, 0);
        body.addView(descSource);

        // Weitere Aktionen
        View line = new View(this);
        line.setBackgroundColor(Ui.LINE);
        LinearLayout.LayoutParams llp = new LinearLayout.LayoutParams(ViewGroup.LayoutParams.MATCH_PARENT, dp(1));
        llp.setMargins(0, dp(24), 0, dp(8));
        body.addView(line, llp);
        body.addView(linkRow(getString(R.string.app_info), Ui.TEXT, v -> Actions.appInfo(this, g)));
        body.addView(linkRow(getString(R.string.remove), 0xFFFF7A7F, v -> {
            repo.remove(g.pkg);
            Toast.makeText(this, getString(R.string.removed, g.label), Toast.LENGTH_LONG).show();
            finish();
        }));

        page.addView(body);
        scroll.removeAllViews();
        scroll.addView(page);
    }

    private View infoRow(String l1, String v1, String l2, String v2) {
        LinearLayout row = new LinearLayout(this);
        row.setOrientation(LinearLayout.HORIZONTAL);
        LinearLayout.LayoutParams a = new LinearLayout.LayoutParams(0, ViewGroup.LayoutParams.WRAP_CONTENT, 1);
        LinearLayout.LayoutParams b = new LinearLayout.LayoutParams(0, ViewGroup.LayoutParams.WRAP_CONTENT, 1);
        b.leftMargin = dp(10);
        row.addView(infoCell(l1, v1), a);
        row.addView(infoCell(l2, v2), b);
        LinearLayout.LayoutParams rlp = new LinearLayout.LayoutParams(ViewGroup.LayoutParams.MATCH_PARENT, ViewGroup.LayoutParams.WRAP_CONTENT);
        rlp.bottomMargin = dp(10);
        row.setLayoutParams(rlp);
        return row;
    }

    private View infoCell(String label, String value) {
        LinearLayout c = new LinearLayout(this);
        c.setOrientation(LinearLayout.VERTICAL);
        c.setBackground(Ui.rounded(this, Ui.PANEL, 10, Ui.LINE));
        c.setPadding(dp(14), dp(11), dp(14), dp(12));
        TextView l = Ui.text(this, label.toUpperCase(), 11, Ui.MUTED, false);
        l.setLetterSpacing(0.08f);
        c.addView(l);
        TextView v = Ui.oneLine(Ui.text(this, value, 15, Ui.TEXT, false));
        v.setPadding(0, dp(3), 0, 0);
        c.addView(v);
        return c;
    }

    private View linkRow(String label, int color, View.OnClickListener l) {
        TextView t = Ui.text(this, label, 15, color, false);
        t.setPadding(dp(4), dp(14), dp(4), dp(14));
        t.setBackground(Ui.pressable(Ui.rounded(this, Ui.BG, 8, 0)));
        t.setOnClickListener(l);
        return t;
    }

    private TextView button(String label, int bgColor, int fg) {
        TextView b = Ui.text(this, label, 15, fg, true);
        b.setGravity(Gravity.CENTER);
        b.setPadding(dp(12), 0, dp(12), 0);
        b.setSingleLine(true);
        b.setBackground(Ui.pressable(Ui.rounded(this, bgColor, 10, bgColor == Ui.PANEL2 ? Ui.LINE : 0)));
        return b;
    }

    // ---------------------------------------------------------------- Beschreibung

    private void loadDescription() {
        final Game g = game;
        SharedPreferences sp = repo.prefs();
        String cached = Descriptions.cached(sp, g.pkg);
        if (cached != null) showDescription(cached);
        if (!Descriptions.isStale(sp, g.pkg)) return;
        bg.execute(() -> {
            String text = Descriptions.fetchAndStore(sp, g.pkg);
            ui.post(() -> {
                if (isFinishing() || isDestroyed() || game != g) return;
                showDescription(text);
            });
        });
    }

    private void showDescription(String fromPlay) {
        if (descView == null) return;
        String text = fromPlay;
        boolean play = text != null && !text.isEmpty();
        if (!play) {
            // Manche Apps bringen selbst eine kurze Beschreibung mit
            CharSequence own = null;
            try {
                own = getPackageManager().getApplicationInfo(game.pkg, 0).loadDescription(getPackageManager());
            } catch (Exception ignored) {
                // keine
            }
            text = own != null ? own.toString().trim() : "";
        }
        if (text.isEmpty()) {
            descView.setText(R.string.desc_none);
            descView.setTextColor(Ui.MUTED);
            descSource.setText("");
            moreBtn.setVisibility(View.GONE);
            return;
        }
        descView.setText(text);
        descView.setTextColor(0xFFC9CCD6);
        descSource.setText(play ? R.string.desc_source_play : R.string.desc_source_app);
        descView.post(() -> {
            android.text.Layout layout = descView.getLayout();
            boolean cut = layout != null && layout.getLineCount() > 0
                    && layout.getEllipsisCount(layout.getLineCount() - 1) > 0;
            moreBtn.setVisibility(cut || expanded ? View.VISIBLE : View.GONE);
        });
    }

    private int dp(float v) {
        return Ui.dp(this, v);
    }
}
