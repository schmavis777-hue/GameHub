package io.github.schmavis777.gamehub;

import android.graphics.drawable.Drawable;

/** Ein installiertes Spiel (oder eine App, die man als Spiel hinzufügen kann). */
final class Game {
    String pkg;
    String label;
    String versionName;
    String installer;
    String engine;
    Store store = Store.OTHER;
    long firstInstall;
    long lastUpdate;
    long lastPlayed;
    boolean favorite;
    boolean manual;
    boolean detected;
    boolean system;
    Drawable icon;
}
