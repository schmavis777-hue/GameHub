package io.github.schmavis777.gamehub;

import android.content.SharedPreferences;
import android.text.Html;

import java.io.ByteArrayOutputStream;
import java.io.IOException;
import java.io.InputStream;
import java.net.HttpURLConnection;
import java.net.URL;
import java.net.URLEncoder;
import java.nio.charset.StandardCharsets;
import java.util.Locale;
import java.util.regex.Matcher;
import java.util.regex.Pattern;

/**
 * Kurzbeschreibungen der Spiele. Android selbst kennt keine Store-Texte, darum liest GameHub
 * die öffentliche Google-Play-Seite des Spiels (nur die Meta-Beschreibung) und speichert sie.
 */
final class Descriptions {

    static final class Result {
        final String text;
        final boolean fromPlay;

        Result(String text, boolean fromPlay) {
            this.text = text;
            this.fromPlay = fromPlay;
        }
    }

    private static final long FRESH_MS = 14L * 24 * 60 * 60 * 1000;
    private static final long RETRY_MS = 24L * 60 * 60 * 1000;
    private static final Pattern META = Pattern.compile("<meta\\s[^>]*>", Pattern.CASE_INSENSITIVE);

    private Descriptions() {
    }

    static String lang() {
        return "de".equals(Locale.getDefault().getLanguage()) ? "de" : "en";
    }

    /** Gespeicherte Beschreibung, oder null wenn noch nie geladen. "" heisst: es gibt keine. */
    static String cached(SharedPreferences sp, String pkg) {
        return sp.getString("desc_" + lang() + "_" + pkg, null);
    }

    static boolean isStale(SharedPreferences sp, String pkg) {
        String text = cached(sp, pkg);
        long at = sp.getLong("desc_at_" + lang() + "_" + pkg, 0);
        long age = System.currentTimeMillis() - at;
        if (text == null) return true;
        return age > (text.isEmpty() ? RETRY_MS : FRESH_MS);
    }

    /** Lädt die Beschreibung aus Google Play und speichert sie. Läuft im Hintergrund. */
    static String fetchAndStore(SharedPreferences sp, String pkg) {
        String text;
        try {
            text = fetch(pkg, lang());
        } catch (IOException | RuntimeException e) {
            // Offline: alte Beschreibung behalten, später erneut versuchen
            String old = cached(sp, pkg);
            return old != null ? old : "";
        }
        if (text == null) text = "";
        sp.edit()
                .putString("desc_" + lang() + "_" + pkg, text)
                .putLong("desc_at_" + lang() + "_" + pkg, System.currentTimeMillis())
                .apply();
        return text;
    }

    static String fetch(String pkg, String lang) throws IOException {
        URL url = new URL("https://play.google.com/store/apps/details?id="
                + URLEncoder.encode(pkg, "UTF-8") + "&hl=" + lang);
        HttpURLConnection c = (HttpURLConnection) url.openConnection();
        c.setConnectTimeout(8000);
        c.setReadTimeout(12000);
        c.setRequestProperty("User-Agent",
                "Mozilla/5.0 (Linux; Android 14) AppleWebKit/537.36 (KHTML, like Gecko) Chrome/126.0 Mobile Safari/537.36");
        c.setRequestProperty("Accept-Language", lang);
        try {
            if (c.getResponseCode() != 200) return null; // nicht in Google Play
            String html = read(c.getInputStream(), 3 * 1024 * 1024);
            return parse(html);
        } finally {
            c.disconnect();
        }
    }

    static String parse(String html) {
        String best = null;
        Matcher m = META.matcher(html);
        while (m.find()) {
            String tag = m.group();
            String key = attr(tag, "name");
            if (key == null) key = attr(tag, "property");
            if (key == null) continue;
            if (key.equalsIgnoreCase("description") || key.equalsIgnoreCase("og:description")) {
                String v = attr(tag, "content");
                if (v != null && (best == null || v.length() > best.length())) best = v;
            }
        }
        if (best == null) return null;
        String text = Html.fromHtml(best, Html.FROM_HTML_MODE_LEGACY).toString().trim();
        return text.isEmpty() ? null : text;
    }

    private static String attr(String tag, String name) {
        Matcher m = Pattern.compile("\\s" + name + "\\s*=\\s*\"([^\"]*)\"", Pattern.CASE_INSENSITIVE).matcher(tag);
        return m.find() ? m.group(1) : null;
    }

    private static String read(InputStream in, int max) throws IOException {
        try (InputStream is = in) {
            ByteArrayOutputStream out = new ByteArrayOutputStream();
            byte[] buf = new byte[16384];
            int n;
            while ((n = is.read(buf)) > 0 && out.size() < max) out.write(buf, 0, n);
            return new String(out.toByteArray(), StandardCharsets.UTF_8);
        }
    }
}
