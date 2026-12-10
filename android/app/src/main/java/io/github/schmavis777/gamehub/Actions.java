package io.github.schmavis777.gamehub;

import android.app.Activity;
import android.content.ActivityNotFoundException;
import android.content.Intent;
import android.content.pm.PackageManager;
import android.net.Uri;
import android.provider.Settings;
import android.widget.Toast;

import java.util.ArrayList;
import java.util.List;

/** Starten, Aktualisieren und App-Info. */
final class Actions {

    private Actions() {
    }

    static boolean launch(Activity a, Game g, GameRepo repo) {
        Intent i = a.getPackageManager().getLaunchIntentForPackage(g.pkg);
        if (i == null) {
            Toast.makeText(a, R.string.cannot_launch, Toast.LENGTH_SHORT).show();
            return false;
        }
        i.addFlags(Intent.FLAG_ACTIVITY_NEW_TASK);
        try {
            a.startActivity(i);
        } catch (ActivityNotFoundException | SecurityException e) {
            Toast.makeText(a, R.string.cannot_launch, Toast.LENGTH_SHORT).show();
            return false;
        }
        repo.markPlayed(g.pkg);
        g.lastPlayed = System.currentTimeMillis();
        return true;
    }

    /** Öffnet das Spiel in dem Store, aus dem es installiert wurde. Dort steht dann "Aktualisieren". */
    static void update(Activity a, Game g) {
        PackageManager pm = a.getPackageManager();
        String pkg = g.pkg;
        List<Intent> tries = new ArrayList<>();
        switch (g.store) {
            case GALAXY:
                tries.add(view("samsungapps://ProductDetail/" + pkg));
                break;
            case AMAZON:
                tries.add(view("amzn://apps/android?p=" + pkg));
                break;
            case HUAWEI:
                tries.add(view("appmarket://details?id=" + pkg).setPackage(Store.HUAWEI.installer));
                break;
            case FDROID:
                tries.add(view("market://details?id=" + pkg).setPackage(g.installer));
                break;
            case EPIC:
                Intent epic = pm.getLaunchIntentForPackage(Store.EPIC.installer);
                if (epic != null) tries.add(epic);
                break;
            default:
                break;
        }
        tries.add(view("market://details?id=" + pkg).setPackage(Store.PLAY.installer));
        tries.add(view("market://details?id=" + pkg));
        tries.add(view("https://play.google.com/store/apps/details?id=" + pkg));
        for (Intent t : tries) {
            try {
                t.addFlags(Intent.FLAG_ACTIVITY_NEW_TASK);
                a.startActivity(t);
                return;
            } catch (ActivityNotFoundException | SecurityException ignored) {
                // nächsten Weg probieren
            }
        }
        Toast.makeText(a, R.string.no_store, Toast.LENGTH_SHORT).show();
    }

    static void appInfo(Activity a, Game g) {
        Intent i = new Intent(Settings.ACTION_APPLICATION_DETAILS_SETTINGS, Uri.fromParts("package", g.pkg, null));
        try {
            a.startActivity(i);
        } catch (ActivityNotFoundException ignored) {
            // sehr ungewöhnlich, dann passiert eben nichts
        }
    }

    private static Intent view(String uri) {
        return new Intent(Intent.ACTION_VIEW, Uri.parse(uri));
    }
}
