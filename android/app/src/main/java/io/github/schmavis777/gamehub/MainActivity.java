package io.github.schmavis777.gamehub;

import android.app.Activity;
import android.app.AlertDialog;
import android.content.Intent;
import android.os.Bundle;
import android.os.Handler;
import android.os.Looper;
import android.text.Editable;
import android.text.TextWatcher;
import android.view.Gravity;
import android.view.View;
import android.view.ViewGroup;
import android.view.inputmethod.EditorInfo;
import android.widget.BaseAdapter;
import android.widget.EditText;
import android.widget.FrameLayout;
import android.widget.HorizontalScrollView;
import android.widget.ImageView;
import android.widget.LinearLayout;
import android.widget.ProgressBar;
import android.widget.ScrollView;
import android.widget.TextView;
import android.widget.Toast;

import java.util.ArrayList;
import java.util.Collections;
import java.util.EnumMap;
import java.util.List;
import java.util.Locale;
import java.util.Map;
import java.util.concurrent.ExecutorService;
import java.util.concurrent.Executors;

/** Die Bibliothek: Weiterspielen, Suche, Filter und alle Spiele nach Herkunft geordnet. */
public class MainActivity extends Activity {

    private static final int SORT_AZ = 0, SORT_PLAYED = 1, SORT_UPDATED = 2;

    private final ExecutorService bg = Executors.newSingleThreadExecutor();
    private final Handler ui = new Handler(Looper.getMainLooper());

    private GameRepo repo;
    private List<Game> games = new ArrayList<>();
    private List<Game> others = new ArrayList<>();
    private boolean loaded;
    private boolean loading;
    private boolean favOnly;
    private int sort;

    private LinearLayout content;
    private EditText search;
    private TextView countView, segAll, segFav, sortBtn;

    @Override
    protected void onCreate(Bundle state) {
        super.onCreate(state);
        repo = new GameRepo(this);
        sort = repo.prefs().getInt("sort", SORT_AZ);
        View root = buildLayout();
        setContentView(root);
        Ui.applyInsets(this, root);
        render();
    }

    @Override
    protected void onResume() {
        super.onResume();
        reload(false); // Spiele könnten installiert, entfernt oder aktualisiert worden sein
    }

    @Override
    protected void onDestroy() {
        bg.shutdownNow();
        super.onDestroy();
    }

    private void reload(boolean announce) {
        if (loading) return;
        loading = true;
        bg.execute(() -> {
            GameRepo.Scan s = repo.scan();
            ui.post(() -> {
                if (isFinishing() || isDestroyed()) return;
                loading = false;
                loaded = true;
                games = s.games;
                others = s.others;
                render();
                if (announce) Toast.makeText(this, R.string.refreshed, Toast.LENGTH_SHORT).show();
            });
        });
    }

    // ---------------------------------------------------------------- Aufbau

    private View buildLayout() {
        LinearLayout root = new LinearLayout(this);
        root.setOrientation(LinearLayout.VERTICAL);
        root.setBackgroundColor(Ui.BG);

        // Kopfzeile: Zeichen, Name, Anzahl, + und Neu laden
        LinearLayout head = new LinearLayout(this);
        head.setOrientation(LinearLayout.HORIZONTAL);
        head.setGravity(Gravity.CENTER_VERTICAL);
        head.setPadding(dp(18), dp(14), dp(12), dp(10));
        head.addView(Ui.brandMark(this, 24));
        TextView title = Ui.text(this, getString(R.string.app_name), 21, Ui.TEXT, true);
        title.setPadding(dp(10), 0, dp(8), 0);
        head.addView(title);
        countView = Ui.text(this, "", 13, Ui.MUTED, false);
        head.addView(countView, new LinearLayout.LayoutParams(0, ViewGroup.LayoutParams.WRAP_CONTENT, 1));
        head.addView(iconButton("+", getString(R.string.add), v -> showAddDialog()));
        View gap = new View(this);
        head.addView(gap, new LinearLayout.LayoutParams(dp(8), 1));
        head.addView(iconButton("↻", getString(R.string.refresh), v -> reload(true)));
        root.addView(head);

        // Suche
        search = new EditText(this);
        search.setHint(R.string.search_hint);
        search.setHintTextColor(Ui.MUTED);
        search.setTextColor(Ui.TEXT);
        search.setTextSize(15);
        search.setSingleLine(true);
        search.setImeOptions(EditorInfo.IME_ACTION_SEARCH);
        search.setBackground(Ui.rounded(this, Ui.PANEL2, 9, Ui.LINE));
        search.setPadding(dp(14), dp(11), dp(14), dp(11));
        search.addTextChangedListener(new TextWatcher() {
            @Override public void beforeTextChanged(CharSequence s, int a, int b, int c) { }
            @Override public void onTextChanged(CharSequence s, int a, int b, int c) { }
            @Override public void afterTextChanged(Editable s) { render(); }
        });
        LinearLayout.LayoutParams slp = new LinearLayout.LayoutParams(ViewGroup.LayoutParams.MATCH_PARENT, ViewGroup.LayoutParams.WRAP_CONTENT);
        slp.setMargins(dp(16), 0, dp(16), dp(10));
        root.addView(search, slp);

        // Filter (wie "Alle / Installiert / Nicht installiert" am PC) und Sortierung
        LinearLayout bar = new LinearLayout(this);
        bar.setOrientation(LinearLayout.HORIZONTAL);
        bar.setGravity(Gravity.CENTER_VERTICAL);
        bar.setPadding(dp(16), 0, dp(16), dp(12));
        LinearLayout seg = new LinearLayout(this);
        seg.setBackground(Ui.rounded(this, Ui.PANEL2, 9, Ui.LINE));
        seg.setPadding(dp(3), dp(3), dp(3), dp(3));
        segAll = segment(getString(R.string.filter_all), v -> { favOnly = false; render(); });
        segFav = segment(getString(R.string.filter_fav), v -> { favOnly = true; render(); });
        seg.addView(segAll);
        seg.addView(segFav);
        bar.addView(seg);
        bar.addView(new View(this), new LinearLayout.LayoutParams(0, 1, 1));
        sortBtn = Ui.text(this, "", 14, Ui.TEXT, false);
        sortBtn.setBackground(Ui.pressable(Ui.rounded(this, Ui.PANEL2, 9, Ui.LINE)));
        sortBtn.setPadding(dp(12), dp(8), dp(12), dp(8));
        sortBtn.setOnClickListener(v -> {
            sort = (sort + 1) % 3;
            repo.prefs().edit().putInt("sort", sort).apply();
            render();
        });
        bar.addView(sortBtn);
        root.addView(bar);

        View line = new View(this);
        line.setBackgroundColor(Ui.LINE);
        root.addView(line, new LinearLayout.LayoutParams(ViewGroup.LayoutParams.MATCH_PARENT, dp(1)));

        ScrollView scroll = new ScrollView(this);
        scroll.setFillViewport(true);
        content = new LinearLayout(this);
        content.setOrientation(LinearLayout.VERTICAL);
        content.setPadding(dp(16), dp(18), dp(16), dp(40));
        scroll.addView(content);
        root.addView(scroll, new LinearLayout.LayoutParams(ViewGroup.LayoutParams.MATCH_PARENT, 0, 1));
        return root;
    }

    private TextView iconButton(String glyph, String description, View.OnClickListener l) {
        TextView b = Ui.text(this, glyph, 20, Ui.TEXT, false);
        b.setGravity(Gravity.CENTER);
        b.setContentDescription(description);
        b.setBackground(Ui.pressable(Ui.rounded(this, Ui.PANEL2, 9, Ui.LINE)));
        b.setOnClickListener(l);
        b.setLayoutParams(new LinearLayout.LayoutParams(dp(40), dp(40)));
        return b;
    }

    private TextView segment(String label, View.OnClickListener l) {
        TextView t = Ui.text(this, label, 14, Ui.MUTED, false);
        t.setPadding(dp(14), dp(6), dp(14), dp(6));
        t.setOnClickListener(l);
        return t;
    }

    // ---------------------------------------------------------------- Anzeige

    private void render() {
        if (content == null) return;
        segAll.setBackground(favOnly ? null : Ui.rounded(this, Ui.LINE, 7, 0));
        segAll.setTextColor(favOnly ? Ui.MUTED : Ui.TEXT);
        segFav.setBackground(favOnly ? Ui.rounded(this, Ui.LINE, 7, 0) : null);
        segFav.setTextColor(favOnly ? Ui.TEXT : Ui.MUTED);
        int[] sortLabels = {R.string.sort_az, R.string.sort_played, R.string.sort_updated};
        sortBtn.setText(getString(sortLabels[sort]) + "  ▾");
        countView.setText(loaded ? getResources().getQuantityString(R.plurals.games_count, games.size(), games.size()) : "");

        content.removeAllViews();
        if (!loaded) {
            showLoading();
            return;
        }

        String q = search.getText().toString().trim().toLowerCase(Locale.ROOT);
        List<Game> list = new ArrayList<>();
        for (Game g : games) {
            if (favOnly && !g.favorite) continue;
            if (!q.isEmpty() && !g.label.toLowerCase(Locale.ROOT).contains(q) && !g.pkg.toLowerCase(Locale.ROOT).contains(q)) continue;
            list.add(g);
        }

        if (q.isEmpty() && !favOnly) addContinueRow();

        content.addView(sectionTitle(getString(favOnly ? R.string.title_fav : R.string.title_all)));

        if (list.isEmpty()) {
            int msg = games.isEmpty() ? R.string.empty_text : !q.isEmpty() ? R.string.empty_search : R.string.empty_fav;
            showEmpty(games.isEmpty() ? getString(R.string.empty_title) : null, getString(msg));
            return;
        }

        if (sort == SORT_AZ) {
            // Wie am PC: nach Herkunft gruppiert
            Map<Store, List<Game>> groups = new EnumMap<>(Store.class);
            for (Game g : list) {
                List<Game> l = groups.get(g.store);
                if (l == null) groups.put(g.store, l = new ArrayList<>());
                l.add(g);
            }
            for (Map.Entry<Store, List<Game>> e : groups.entrySet()) {
                content.addView(groupHead(e.getKey(), e.getValue().size()));
                addGrid(e.getValue());
            }
        } else {
            if (sort == SORT_PLAYED) {
                Collections.sort(list, (a, b) -> Long.compare(b.lastPlayed, a.lastPlayed));
            } else {
                Collections.sort(list, (a, b) -> Long.compare(b.lastUpdate, a.lastUpdate));
            }
            addGrid(list);
        }
    }

    private void showLoading() {
        LinearLayout box = new LinearLayout(this);
        box.setOrientation(LinearLayout.VERTICAL);
        box.setGravity(Gravity.CENTER_HORIZONTAL);
        box.setPadding(0, dp(80), 0, 0);
        box.addView(new ProgressBar(this));
        TextView t = Ui.text(this, getString(R.string.scanning), 15, Ui.MUTED, false);
        t.setPadding(0, dp(12), 0, 0);
        box.addView(t);
        content.addView(box);
    }

    private void showEmpty(String title, String text) {
        LinearLayout box = new LinearLayout(this);
        box.setOrientation(LinearLayout.VERTICAL);
        box.setBackground(Ui.rounded(this, Ui.PANEL, 12, Ui.LINE));
        box.setPadding(dp(18), dp(18), dp(18), dp(18));
        if (title != null) {
            TextView h = Ui.text(this, title, 17, Ui.TEXT, true);
            h.setPadding(0, 0, 0, dp(6));
            box.addView(h);
        }
        box.addView(Ui.text(this, text, 15, Ui.MUTED, false));
        if (title != null) {
            TextView add = button(getString(R.string.add), Ui.PANEL2, Ui.TEXT);
            LinearLayout.LayoutParams lp = new LinearLayout.LayoutParams(ViewGroup.LayoutParams.WRAP_CONTENT, dp(44));
            lp.topMargin = dp(14);
            add.setOnClickListener(v -> showAddDialog());
            box.addView(add, lp);
        }
        content.addView(box);
    }

    private TextView sectionTitle(String s) {
        TextView t = Ui.text(this, s, 24, Ui.TEXT, true);
        t.setPadding(0, 0, 0, dp(14));
        return t;
    }

    private View groupHead(Store store, int n) {
        LinearLayout h = new LinearLayout(this);
        h.setOrientation(LinearLayout.HORIZONTAL);
        h.setGravity(Gravity.CENTER_VERTICAL);
        h.setPadding(0, dp(6), 0, dp(12));
        h.addView(Ui.dot(this, store.color, 8));
        TextView name = Ui.text(this, store.label(this), 17, Ui.TEXT, true);
        name.setPadding(dp(10), 0, dp(8), 0);
        h.addView(name);
        h.addView(Ui.text(this, getResources().getQuantityString(R.plurals.games_count, n, n), 13, Ui.MUTED, false));
        return h;
    }

    // Weiterspielen: die zuletzt aus GameHub gestarteten Spiele
    private void addContinueRow() {
        List<Game> recent = new ArrayList<>();
        for (Game g : games) if (g.lastPlayed > 0) recent.add(g);
        if (recent.isEmpty()) return;
        Collections.sort(recent, (a, b) -> Long.compare(b.lastPlayed, a.lastPlayed));
        if (recent.size() > 6) recent = recent.subList(0, 6);

        TextView h = Ui.text(this, getString(R.string.continue_playing), 17, Ui.TEXT, true);
        h.setPadding(0, 0, 0, dp(12));
        content.addView(h);
        HorizontalScrollView hs = new HorizontalScrollView(this);
        hs.setHorizontalScrollBarEnabled(false);
        hs.setClipToPadding(false);
        LinearLayout row = new LinearLayout(this);
        row.setOrientation(LinearLayout.HORIZONTAL);
        for (Game g : recent) {
            View card = continueCard(g);
            LinearLayout.LayoutParams lp = new LinearLayout.LayoutParams(dp(270), ViewGroup.LayoutParams.WRAP_CONTENT);
            lp.rightMargin = dp(12);
            row.addView(card, lp);
        }
        hs.addView(row);
        LinearLayout.LayoutParams lp = new LinearLayout.LayoutParams(ViewGroup.LayoutParams.MATCH_PARENT, ViewGroup.LayoutParams.WRAP_CONTENT);
        lp.bottomMargin = dp(28);
        content.addView(hs, lp);
    }

    private View continueCard(Game g) {
        LinearLayout card = new LinearLayout(this);
        card.setOrientation(LinearLayout.HORIZONTAL);
        card.setGravity(Gravity.CENTER_VERTICAL);
        card.setPadding(dp(12), dp(14), dp(12), dp(14));
        card.setBackground(Ui.pressable(Ui.gradient(this, Ui.mix(g.store.color, Ui.BG, 0.8f), Ui.PANEL, 12, Ui.LINE)));
        card.setOnClickListener(v -> openDetail(g));

        ImageView icon = new ImageView(this);
        icon.setImageDrawable(g.icon);
        card.addView(icon, new LinearLayout.LayoutParams(dp(46), dp(46)));

        LinearLayout col = new LinearLayout(this);
        col.setOrientation(LinearLayout.VERTICAL);
        col.setPadding(dp(10), 0, dp(8), 0);
        col.addView(Ui.oneLine(Ui.text(this, g.label, 15, Ui.TEXT, true)));
        LinearLayout meta = new LinearLayout(this);
        meta.setGravity(Gravity.CENTER_VERTICAL);
        meta.addView(Ui.dot(this, g.store.color, 6));
        TextView when = Ui.oneLine(Ui.text(this, g.store.shortLabel(this) + " · " + Ui.ago(g.lastPlayed), 12, Ui.MUTED, false));
        when.setPadding(dp(6), 0, 0, 0);
        meta.addView(when);
        col.addView(meta);
        card.addView(col, new LinearLayout.LayoutParams(0, ViewGroup.LayoutParams.WRAP_CONTENT, 1));

        TextView play = button(getString(R.string.play), Ui.OK, Ui.BG);
        play.setTextSize(14);
        play.setPadding(dp(12), 0, dp(12), 0);
        play.setOnClickListener(v -> Actions.launch(this, g, repo));
        card.addView(play, new LinearLayout.LayoutParams(ViewGroup.LayoutParams.WRAP_CONTENT, dp(38)));
        return card;
    }

    private void addGrid(List<Game> list) {
        int widthDp = getResources().getConfiguration().screenWidthDp;
        int cols = Math.max(2, Math.min(6, (widthDp - 32) / 112));
        int gap = dp(10);
        int tileW = (getResources().getDisplayMetrics().widthPixels - dp(32) - gap * (cols - 1)) / cols;
        for (int i = 0; i < list.size(); i += cols) {
            LinearLayout row = new LinearLayout(this);
            row.setOrientation(LinearLayout.HORIZONTAL);
            for (int c = 0; c < cols; c++) {
                LinearLayout.LayoutParams lp = new LinearLayout.LayoutParams(0, ViewGroup.LayoutParams.WRAP_CONTENT, 1);
                if (c > 0) lp.leftMargin = gap;
                View cell = i + c < list.size() ? tile(list.get(i + c), tileW) : new View(this);
                row.addView(cell, lp);
            }
            LinearLayout.LayoutParams rlp = new LinearLayout.LayoutParams(ViewGroup.LayoutParams.MATCH_PARENT, ViewGroup.LayoutParams.WRAP_CONTENT);
            rlp.bottomMargin = dp(16);
            content.addView(row, rlp);
        }
        View spacer = new View(this);
        content.addView(spacer, new LinearLayout.LayoutParams(1, dp(14)));
    }

    /** Kachel wie in der Bibliothek am PC: Cover-Fläche mit Herkunfts-Schild, darunter Name und Info. */
    private View tile(Game g, int tileW) {
        LinearLayout col = new LinearLayout(this);
        col.setOrientation(LinearLayout.VERTICAL);

        FrameLayout cover = new FrameLayout(this);
        cover.setBackground(Ui.pressable(Ui.gradient(this, Ui.mix(g.store.color, Ui.BG, 0.62f), Ui.mix(g.store.color, Ui.BG, 0.9f), 12, Ui.LINE)));
        cover.setOnClickListener(v -> openDetail(g));
        cover.setOnLongClickListener(v -> Actions.launch(this, g, repo));

        ImageView icon = new ImageView(this);
        icon.setImageDrawable(g.icon);
        int iconSize = Math.round(tileW * 0.56f);
        FrameLayout.LayoutParams ilp = new FrameLayout.LayoutParams(iconSize, iconSize, Gravity.CENTER);
        ilp.topMargin = dp(8);
        cover.addView(icon, ilp);

        LinearLayout badge = new LinearLayout(this);
        badge.setGravity(Gravity.CENTER_VERTICAL);
        badge.setBackground(Ui.rounded(this, 0xD90D0F14, 6, 0));
        badge.setPadding(dp(6), dp(3), dp(7), dp(3));
        badge.addView(Ui.dot(this, g.store.color, 6));
        TextView bt = Ui.text(this, g.store.shortLabel(this), 10, Ui.TEXT, true);
        bt.setPadding(dp(5), 0, 0, 0);
        badge.addView(bt);
        FrameLayout.LayoutParams blp = new FrameLayout.LayoutParams(ViewGroup.LayoutParams.WRAP_CONTENT, ViewGroup.LayoutParams.WRAP_CONTENT, Gravity.TOP | Gravity.START);
        blp.setMargins(dp(7), dp(7), 0, 0);
        cover.addView(badge, blp);

        if (g.favorite) {
            TextView star = Ui.text(this, "★", 15, Ui.FAV, false);
            FrameLayout.LayoutParams flp = new FrameLayout.LayoutParams(ViewGroup.LayoutParams.WRAP_CONTENT, ViewGroup.LayoutParams.WRAP_CONTENT, Gravity.TOP | Gravity.END);
            flp.setMargins(0, dp(4), dp(8), 0);
            cover.addView(star, flp);
        }
        col.addView(cover, new LinearLayout.LayoutParams(ViewGroup.LayoutParams.MATCH_PARENT, Math.round(tileW * 1.18f)));

        TextView name = Ui.oneLine(Ui.text(this, g.label, 13, Ui.TEXT, false));
        name.setPadding(0, dp(7), 0, 0);
        col.addView(name);
        String sub = g.engine != null ? g.engine : (g.versionName != null ? "v" + g.versionName : "");
        col.addView(Ui.oneLine(Ui.text(this, sub, 11, Ui.MUTED, false)));
        return col;
    }

    private TextView button(String label, int bgColor, int fg) {
        TextView b = Ui.text(this, label, 15, fg, true);
        b.setGravity(Gravity.CENTER);
        b.setPadding(dp(18), 0, dp(18), 0);
        b.setBackground(Ui.pressable(Ui.rounded(this, bgColor, 9, bgColor == Ui.PANEL2 ? Ui.LINE : 0)));
        return b;
    }

    private void openDetail(Game g) {
        startActivity(new Intent(this, DetailActivity.class).putExtra(DetailActivity.EXTRA_PKG, g.pkg));
    }

    // ---------------------------------------------------------------- Spiel hinzufügen

    private void showAddDialog() {
        if (!loaded) return;
        if (others.isEmpty()) {
            Toast.makeText(this, R.string.add_none, Toast.LENGTH_SHORT).show();
            return;
        }
        final List<Game> items = new ArrayList<>(others);
        BaseAdapter adapter = new BaseAdapter() {
            @Override public int getCount() { return items.size(); }
            @Override public Object getItem(int i) { return items.get(i); }
            @Override public long getItemId(int i) { return i; }
            @Override public View getView(int i, View convert, ViewGroup parent) {
                Game g = items.get(i);
                LinearLayout row = new LinearLayout(MainActivity.this);
                row.setGravity(Gravity.CENTER_VERTICAL);
                row.setPadding(dp(20), dp(10), dp(20), dp(10));
                ImageView icon = new ImageView(MainActivity.this);
                icon.setImageDrawable(g.icon);
                row.addView(icon, new LinearLayout.LayoutParams(dp(36), dp(36)));
                TextView t = Ui.oneLine(Ui.text(MainActivity.this, g.label, 16, Ui.TEXT, false));
                t.setPadding(dp(14), 0, 0, 0);
                row.addView(t);
                return row;
            }
        };
        new AlertDialog.Builder(this, android.R.style.Theme_DeviceDefault_Dialog_Alert)
                .setTitle(R.string.add_title)
                .setAdapter(adapter, (d, which) -> {
                    Game g = items.get(which);
                    repo.addManually(g.pkg);
                    Toast.makeText(this, getString(R.string.added, g.label), Toast.LENGTH_SHORT).show();
                    reload(false);
                })
                .setNegativeButton(android.R.string.cancel, null)
                .show();
    }

    private int dp(float v) {
        return Ui.dp(this, v);
    }
}
