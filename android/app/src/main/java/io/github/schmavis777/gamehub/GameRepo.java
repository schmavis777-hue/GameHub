package io.github.schmavis777.gamehub;

import android.content.Context;
import android.content.Intent;
import android.content.SharedPreferences;
import android.content.pm.ApplicationInfo;
import android.content.pm.InstallSourceInfo;
import android.content.pm.PackageInfo;
import android.content.pm.PackageManager;
import android.content.pm.ResolveInfo;
import android.os.Build;

import java.io.File;
import java.io.IOException;
import java.text.Collator;
import java.util.ArrayList;
import java.util.Collections;
import java.util.Enumeration;
import java.util.HashSet;
import java.util.LinkedHashSet;
import java.util.List;
import java.util.Set;
import java.util.zip.ZipEntry;
import java.util.zip.ZipFile;

/**
 * Findet installierte Spiele.
 *
 * Ein Spiel ist eine startbare App, die
 *  - sich bei Android als Spiel meldet (Kategorie "game" oder isGame="true"), oder
 *  - mit einer Spiel-Engine gebaut ist (Unity, Unreal, Godot, …), erkannt an ihren Bibliotheken, oder
 *  - von Hand hinzugefügt wurde.
 * Von Hand entfernte Spiele bleiben ausgeblendet.
 */
final class GameRepo {

    static final class Scan {
        final List<Game> games = new ArrayList<>();
        final List<Game> others = new ArrayList<>();
    }

    private static final String[][] ENGINE_LIBS = {
            {"libunity.so", "Unity"},
            {"libil2cpp.so", "Unity"},
            {"libUE4.so", "Unreal Engine"},
            {"libUnreal.so", "Unreal Engine"},
            {"libgodot_android.so", "Godot"},
            {"libcocos2dcpp.so", "Cocos2d-x"},
            {"libcocos2djs.so", "Cocos2d-x"},
            {"libcocos2dlua.so", "Cocos2d-x"},
            {"libcocos.so", "Cocos"},
            {"libgdx.so", "libGDX"},
            {"libyoyo.so", "GameMaker"},
            {"libdmengine.so", "Defold"},
            {"libsolar2d.so", "Solar2D"},
            {"libcorona.so", "Solar2D"},
            {"libSDL2.so", "SDL"},
            {"libSDL3.so", "SDL"},
    };

    private final Context ctx;
    private final PackageManager pm;
    private final SharedPreferences sp;

    GameRepo(Context c) {
        ctx = c.getApplicationContext();
        pm = ctx.getPackageManager();
        sp = ctx.getSharedPreferences("gamehub", Context.MODE_PRIVATE);
    }

    SharedPreferences prefs() {
        return sp;
    }

    /** Alle startbaren Apps durchgehen. Läuft im Hintergrund. */
    Scan scan() {
        Scan r = new Scan();
        Intent main = new Intent(Intent.ACTION_MAIN).addCategory(Intent.CATEGORY_LAUNCHER);
        List<ResolveInfo> list = pm.queryIntentActivities(main, 0);
        Set<String> seen = new HashSet<>();
        SharedPreferences.Editor ed = sp.edit();
        for (ResolveInfo ri : list) {
            String pkg = ri.activityInfo.packageName;
            if (pkg.equals(ctx.getPackageName()) || !seen.add(pkg)) continue;
            Game g = build(pkg, ed);
            if (g == null) continue;
            (isShown(g) ? r.games : r.others).add(g);
        }
        ed.apply();
        Collator col = Collator.getInstance();
        Collections.sort(r.games, (a, b) -> col.compare(a.label, b.label));
        Collections.sort(r.others, (a, b) -> col.compare(a.label, b.label));
        return r;
    }

    /** Ein einzelnes Spiel laden (Detailansicht). */
    Game load(String pkg) {
        SharedPreferences.Editor ed = sp.edit();
        Game g = build(pkg, ed);
        ed.apply();
        return g;
    }

    private boolean isShown(Game g) {
        return (g.detected || g.manual) && !set("hidden").contains(g.pkg);
    }

    private Game build(String pkg, SharedPreferences.Editor ed) {
        PackageInfo pi;
        try {
            pi = pm.getPackageInfo(pkg, 0);
        } catch (PackageManager.NameNotFoundException e) {
            return null;
        }
        ApplicationInfo ai = pi.applicationInfo;
        if (ai == null) return null;
        Game g = new Game();
        g.pkg = pkg;
        g.label = String.valueOf(ai.loadLabel(pm)).trim();
        g.versionName = pi.versionName;
        g.firstInstall = pi.firstInstallTime;
        g.lastUpdate = pi.lastUpdateTime;
        g.installer = installerOf(pkg);
        g.store = Store.of(g.installer);
        g.system = (ai.flags & ApplicationInfo.FLAG_SYSTEM) != 0
                && (ai.flags & ApplicationInfo.FLAG_UPDATED_SYSTEM_APP) == 0;
        g.engine = engineOf(ai, pi.lastUpdateTime, g.system, ed);
        @SuppressWarnings("deprecation")
        boolean flagged = ai.category == ApplicationInfo.CATEGORY_GAME
                || (ai.flags & ApplicationInfo.FLAG_IS_GAME) != 0;
        g.detected = flagged || g.engine != null;
        g.manual = set("added").contains(pkg);
        g.favorite = set("favorites").contains(pkg);
        g.lastPlayed = sp.getLong("played_" + pkg, 0);
        try {
            g.icon = ai.loadIcon(pm);
        } catch (RuntimeException e) {
            g.icon = pm.getDefaultActivityIcon();
        }
        return g;
    }

    @SuppressWarnings("deprecation")
    private String installerOf(String pkg) {
        try {
            if (Build.VERSION.SDK_INT >= 30) {
                InstallSourceInfo s = pm.getInstallSourceInfo(pkg);
                String n = s.getInstallingPackageName();
                return n != null ? n : s.getInitiatingPackageName();
            }
            return pm.getInstallerPackageName(pkg);
        } catch (Exception e) {
            return null;
        }
    }

    // ---- Engine-Erkennung (zwischengespeichert, bis die App aktualisiert wird) ----

    private String engineOf(ApplicationInfo ai, long stamp, boolean system, SharedPreferences.Editor ed) {
        String key = "engine_" + ai.packageName;
        String cached = sp.getString(key, null);
        if (cached != null) {
            int c = cached.indexOf(':');
            if (c > 0 && cached.substring(0, c).equals(String.valueOf(stamp))) {
                String v = cached.substring(c + 1);
                return v.isEmpty() ? null : v;
            }
        }
        // Vorinstallierte System-Apps sind keine Spiele mit Engine; spart Zeit beim ersten Start
        String found = system ? null : detectEngine(ai);
        ed.putString(key, stamp + ":" + (found == null ? "" : found));
        return found;
    }

    private static String engineForLib(String file) {
        for (String[] e : ENGINE_LIBS) {
            if (e[0].equals(file)) return e[1];
        }
        return null;
    }

    private static String detectEngine(ApplicationInfo ai) {
        if (ai.nativeLibraryDir != null) {
            File[] files = new File(ai.nativeLibraryDir).listFiles();
            if (files != null) {
                for (File f : files) {
                    String e = engineForLib(f.getName());
                    if (e != null) return e;
                }
            }
        }
        List<String> apks = new ArrayList<>();
        if (ai.sourceDir != null) apks.add(ai.sourceDir);
        if (ai.splitSourceDirs != null) Collections.addAll(apks, ai.splitSourceDirs);
        for (String path : apks) {
            try (ZipFile zip = new ZipFile(path)) {
                Enumeration<? extends ZipEntry> en = zip.entries();
                while (en.hasMoreElements()) {
                    String n = en.nextElement().getName();
                    if (n.startsWith("lib/")) {
                        String e = engineForLib(n.substring(n.lastIndexOf('/') + 1));
                        if (e != null) return e;
                    } else if (n.startsWith("assets/bin/Data/")) {
                        return "Unity";
                    }
                }
            } catch (IOException | SecurityException ignored) {
                // APK nicht lesbar: dann eben ohne Engine
            }
        }
        return null;
    }

    // ---- Favoriten, Hinzufügen, Entfernen, zuletzt gespielt ----

    private Set<String> set(String name) {
        return new LinkedHashSet<>(sp.getStringSet(name, Collections.emptySet()));
    }

    private void edit(String name, String pkg, boolean add) {
        Set<String> s = set(name);
        if (add) s.add(pkg); else s.remove(pkg);
        sp.edit().putStringSet(name, s).apply();
    }

    boolean toggleFavorite(String pkg) {
        boolean now = !set("favorites").contains(pkg);
        edit("favorites", pkg, now);
        return now;
    }

    void addManually(String pkg) {
        edit("hidden", pkg, false);
        edit("added", pkg, true);
    }

    void remove(String pkg) {
        edit("added", pkg, false);
        edit("favorites", pkg, false);
        edit("hidden", pkg, true);
    }

    void markPlayed(String pkg) {
        sp.edit().putLong("played_" + pkg, System.currentTimeMillis()).apply();
    }
}
