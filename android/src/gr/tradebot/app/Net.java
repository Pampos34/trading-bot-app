package gr.tradebot.app;

import org.json.JSONObject;

import java.io.ByteArrayOutputStream;
import java.io.InputStream;
import java.net.HttpURLConnection;
import java.net.URL;
import java.nio.charset.StandardCharsets;

/** Read-only requests: the bot's report files on GitHub. Nothing here can place an order. */
final class Net {
    static String get(String url, String... headers) throws Exception {
        HttpURLConnection h = (HttpURLConnection) new URL(url).openConnection();
        h.setConnectTimeout(10000);
        h.setReadTimeout(15000);
        h.setUseCaches(false);
        h.setInstanceFollowRedirects(false);
        h.setRequestProperty("User-Agent", "trading-bot-app");
        for (int i = 0; i + 1 < headers.length; i += 2) h.setRequestProperty(headers[i], headers[i + 1]);
        try {
            if (h.getResponseCode() == 404) return null;
            if (h.getResponseCode() != 200) throw new Exception("HTTP " + h.getResponseCode());
            try (InputStream in = h.getInputStream()) {
                ByteArrayOutputStream out = new ByteArrayOutputStream();
                byte[] b = new byte[16384];
                for (int n; (n = in.read(b)) > 0; ) out.write(b, 0, n);
                return new String(out.toByteArray(), StandardCharsets.UTF_8);
            }
        } finally {
            h.disconnect();
        }
    }

    static JSONObject file(JSONObject cfg, String path, String ref) throws Exception {
        String s = text(cfg, path, ref);
        return s == null ? null : new JSONObject(s);
    }

    static String text(JSONObject cfg, String path, String ref) throws Exception {
        String repo = cfg.optString("repo");
        if (cfg.optString("token").isEmpty() || !repo.matches("[A-Za-z0-9_.-]+/[A-Za-z0-9_.-]+")) return null;
        return get("https://api.github.com/repos/" + repo + "/contents/" + path + (ref == null ? "" : "?ref=" + ref),
                "Authorization", "Bearer " + cfg.optString("token"), "Accept", "application/vnd.github.raw+json");
    }

    private Net() { }
}
