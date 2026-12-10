package io.github.schmavis777.gamehub;

import android.content.Context;

/** Woher ein Spiel installiert wurde. Die Farben passen zu den Launcher-Farben von GameHub für Windows. */
enum Store {
    PLAY("com.android.vending", "Google Play", "Play", 0xFF5AA9E6),
    GALAXY("com.sec.android.app.samsungapps", "Galaxy Store", "Galaxy", 0xFF9D7BFF),
    EPIC("com.epicgames.portal", "Epic Games", "Epic", 0xFFD4D4D8),
    AMAZON("com.amazon.venezia", "Amazon Appstore", "Amazon", 0xFFF5B942),
    HUAWEI("com.huawei.appmarket", "AppGallery", "AppGallery", 0xFFFF5A5F),
    FDROID("org.fdroid.fdroid", "F-Droid", "F-Droid", 0xFF2DD4BF),
    OTHER(null, null, null, 0xFF8A91A2);

    final String installer;
    private final String name;
    private final String shortName;
    final int color;

    Store(String installer, String name, String shortName, int color) {
        this.installer = installer;
        this.name = name;
        this.shortName = shortName;
        this.color = color;
    }

    String label(Context c) {
        return name != null ? name : c.getString(R.string.store_other);
    }

    String shortLabel(Context c) {
        return shortName != null ? shortName : c.getString(R.string.store_other_short);
    }

    static Store of(String installer) {
        if (installer == null) return OTHER;
        for (Store s : values()) {
            if (installer.equals(s.installer)) return s;
        }
        if (installer.startsWith("com.google.android.feedback")) return PLAY;
        if (installer.equals("org.fdroid.basic") || installer.equals("com.looker.droidify")) return FDROID;
        return OTHER;
    }
}
