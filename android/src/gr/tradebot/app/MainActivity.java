package gr.tradebot.app;

import android.Manifest;
import android.app.Activity;
import android.app.AlertDialog;
import android.app.NotificationManager;
import android.app.PendingIntent;
import android.appwidget.AppWidgetManager;
import android.content.ComponentName;
import android.content.ContentValues;
import android.content.Context;
import android.content.Intent;
import android.content.pm.PackageManager;
import android.graphics.Color;
import android.hardware.biometrics.BiometricManager;
import android.hardware.biometrics.BiometricPrompt;
import android.net.Uri;
import android.os.Build;
import android.os.Bundle;
import android.os.CancellationSignal;
import android.os.SystemClock;
import android.provider.MediaStore;
import android.view.Gravity;
import android.view.View;
import android.view.ViewGroup;
import android.webkit.JavascriptInterface;
import android.webkit.WebChromeClient;
import android.webkit.WebResourceRequest;
import android.webkit.WebSettings;
import android.webkit.WebView;
import android.webkit.WebViewClient;
import android.widget.FrameLayout;
import android.widget.TextView;
import android.widget.Toast;

import org.json.JSONObject;

import java.io.OutputStream;
import java.nio.charset.StandardCharsets;

/** Shows the phone app's own pages, and adds what a web page can not do: a real lock, a widget and background checks. */
public class MainActivity extends Activity {
    static final String HOST = "pampos34.github.io", ROOT = "/trading-bot-app/", HOME = "https://" + HOST + ROOT;
    private static final long GRACE = 60000;
    private WebView web;
    private Tv tv;
    private TextView cover;
    private long leftAt = -1;
    private boolean locked, asking, loaded;
    private String wanted;

    static PendingIntent open(Context c, String view, int id) {
        Intent i = new Intent(c, MainActivity.class).setAction("open." + view).putExtra("view", view).addFlags(Intent.FLAG_ACTIVITY_NEW_TASK);
        return PendingIntent.getActivity(c, id, i, PendingIntent.FLAG_IMMUTABLE | PendingIntent.FLAG_UPDATE_CURRENT);
    }

    private static boolean ours(Uri u) {
        return u != null && "https".equals(u.getScheme()) && HOST.equals(u.getHost()) && u.getPath() != null && u.getPath().startsWith(ROOT);
    }

    @Override
    protected void onCreate(Bundle b) {
        super.onCreate(b);
        FrameLayout f = new FrameLayout(this);
        web = new WebView(this);
        web.setBackgroundColor(Color.rgb(12, 13, 16));
        WebSettings s = web.getSettings();
        s.setJavaScriptEnabled(true);
        s.setDomStorageEnabled(true);
        s.setAllowFileAccess(false);
        s.setAllowContentAccess(false);
        s.setTextZoom(100);
        tv = new Tv(this, web, HOME);
        web.addJavascriptInterface(new Bridge(), "TB");
        web.setWebChromeClient(new WebChromeClient());
        web.setWebViewClient(new WebViewClient() {
            @Override
            public boolean shouldOverrideUrlLoading(WebView v, WebResourceRequest r) {
                Uri u = r.getUrl();
                if (ours(u)) return false;
                if ("https".equals(u.getScheme()) && r.hasGesture()) {
                    try {
                        startActivity(new Intent(Intent.ACTION_VIEW, u));
                    } catch (Exception ignored) {
                        // no browser on the phone
                    }
                }
                return true;                              // no other page ever opens inside the app
            }

            @Override
            public void onPageFinished(WebView v, String url) {
                loaded = ours(Uri.parse(url));
                show();
            }

            /** Android took the page's memory away (often while the app was in the background): open it anew instead of closing the app. */
            @Override
            public boolean onRenderProcessGone(WebView v, android.webkit.RenderProcessGoneDetail d) {
                android.util.Log.w("tradebot", "the page's process ended, crash: " + d.didCrash());
                loaded = false;
                startActivity(new Intent(MainActivity.this, MainActivity.class).addFlags(Intent.FLAG_ACTIVITY_NEW_TASK | Intent.FLAG_ACTIVITY_CLEAR_TASK));
                finish();
                return true;
            }
        });
        cover = new TextView(this);
        cover.setBackgroundColor(Color.rgb(12, 13, 16));
        cover.setTextColor(Color.rgb(244, 241, 234));
        cover.setTextSize(18);
        cover.setGravity(Gravity.CENTER);
        cover.setText("🔒\n\nHelios is locked\nTap to unlock");
        cover.setVisibility(View.GONE);
        cover.setOnClickListener(v -> ask());
        ViewGroup.LayoutParams full = new ViewGroup.LayoutParams(-1, -1);
        f.addView(web, full);
        f.addView(cover, full);
        setContentView(f);
        bars(Vault.prefs(this).getBoolean("light", false));
        if (Vault.prefs(this).getBoolean("lock", false)) lock();
        take(getIntent());
        if (b == null || web.restoreState(b) == null) web.loadUrl(HOME);
        CheckJob.every15(this);
        Wake.plan(this);
    }

    @Override
    protected void onSaveInstanceState(Bundle b) {
        super.onSaveInstanceState(b);
        web.saveState(b);
    }

    @Override
    protected void onNewIntent(Intent i) {
        super.onNewIntent(i);
        take(i);
        show();
    }

    private void take(Intent i) {
        if (i == null) return;
        String v = i.getStringExtra("view");
        if (v != null && v.matches("[A-Za-z0-9:.]{1,40}")) wanted = v;
        if (Intent.ACTION_VIEW.equals(i.getAction()) && i.getData() != null && "tradebot".equals(i.getData().getScheme())) {
            String d = i.getStringExtra("d");
            i.removeExtra("d");
            if (d != null && d.length() < 6000) incoming = d;
        }
        setIntent(new Intent(this, MainActivity.class));
    }

    private String incoming;

    /** Opens the wanted page, or offers the settings that came from the browser app. Waits for the page and for the lock. */
    private void show() {
        if (!loaded || locked) return;
        if (wanted != null) {
            web.evaluateJavascript("window.go&&go(" + JSONObject.quote(wanted) + ")", null);
            wanted = null;
        }
        if (incoming != null) {
            String d = incoming;
            incoming = null;
            new AlertDialog.Builder(this).setTitle("Copy your settings into this app?")
                    .setMessage("Say yes only if you just pressed \"Move my settings\" in your own Helios web app.")
                    .setPositiveButton("Yes, copy", (x, y) -> web.evaluateJavascript("window.tbImport&&tbImport(" + JSONObject.quote(d) + ")", null))
                    .setNegativeButton("No", null).show();
        }
    }

    // ---- lock
    private void lock() {
        locked = true;
        cover.setVisibility(View.VISIBLE);
        web.setVisibility(View.INVISIBLE);
    }

    private void ask() {
        if (!locked || asking) return;
        asking = true;
        prompt("Unlock Helios", () -> {
            locked = false;
            cover.setVisibility(View.GONE);
            web.setVisibility(View.VISIBLE);
            show();
        });
    }

    private void prompt(String title, Runnable ok) {
        BiometricPrompt.Builder p = new BiometricPrompt.Builder(this).setTitle(title);
        if (Build.VERSION.SDK_INT >= 30) p.setAllowedAuthenticators(BiometricManager.Authenticators.BIOMETRIC_STRONG | BiometricManager.Authenticators.DEVICE_CREDENTIAL);
        else p.setDeviceCredentialAllowed(true);
        p.build().authenticate(new CancellationSignal(), getMainExecutor(), new BiometricPrompt.AuthenticationCallback() {
            @Override
            public void onAuthenticationSucceeded(BiometricPrompt.AuthenticationResult r) {
                asking = false;
                ok.run();
            }

            @Override
            public void onAuthenticationError(int code, CharSequence msg) {
                asking = false;
                if (code == BiometricPrompt.BIOMETRIC_ERROR_NO_DEVICE_CREDENTIAL)
                    Toast.makeText(MainActivity.this, "Set a screen lock on your phone first.", Toast.LENGTH_LONG).show();
            }
        });
    }

    @Override
    protected void onResume() {
        super.onResume();
        web.onResume();
        if (Vault.prefs(this).getBoolean("lock", false) && leftAt >= 0 && SystemClock.elapsedRealtime() - leftAt > GRACE) lock();
        privacy();
        ask();
    }

    @Override
    protected void onDestroy() {
        tv.end();
        super.onDestroy();
    }

    @Override
    protected void onStop() {
        super.onStop();
        if (!locked) leftAt = SystemClock.elapsedRealtime();
        web.onPause();
    }

    private void privacy() {      // with the lock on, the list of recent apps does not show the balance
        if (Build.VERSION.SDK_INT >= 33) setRecentsScreenshotEnabled(!Vault.prefs(this).getBoolean("lock", false));
    }

    @Override
    @SuppressWarnings("deprecation")
    public void onBackPressed() {
        if (!locked && web.canGoBack()) web.goBack();
        else moveTaskToBack(true);
    }

    /** The phone's own bars take the colour of the page: black, or paper white in the light look. */
    @SuppressWarnings("deprecation")
    private void bars(boolean light) {
        int c = light ? Color.rgb(245, 244, 240) : Color.rgb(12, 13, 16);
        getWindow().setStatusBarColor(c);
        getWindow().setNavigationBarColor(c);
        web.setBackgroundColor(c);
        getWindow().getDecorView().setSystemUiVisibility(light ? View.SYSTEM_UI_FLAG_LIGHT_STATUS_BAR | View.SYSTEM_UI_FLAG_LIGHT_NAVIGATION_BAR : 0);
    }

    private void tell() {
        web.evaluateJavascript("window.render&&render()", null);
    }

    @Override
    public void onRequestPermissionsResult(int code, String[] p, int[] r) {
        boolean ok = r.length > 0 && r[0] == PackageManager.PERMISSION_GRANTED;
        Vault.prefs(this).edit().putBoolean("notif", ok).apply();
        if (!ok) Toast.makeText(this, "Android did not allow notifications. You can allow them in the phone's settings for this app.", Toast.LENGTH_LONG).show();
        else CheckJob.now(this);
        tell();
    }

    /** What the page may ask the phone to do. Only our own page is ever loaded here. */
    private final class Bridge {
        /** Shows the app on a television, and tells it which page is open here. */
        @JavascriptInterface
        public void tv(boolean on) {
            runOnUiThread(() -> {
                if (on) tv.start();
                else tv.stop();
            });
        }

        @JavascriptInterface
        public void tvShow(String page) {
            runOnUiThread(() -> tv.show(page));
        }

        @JavascriptInterface
        public String state() {
            try {
                Context c = MainActivity.this;
                return new JSONObject().put("lock", Vault.prefs(c).getBoolean("lock", false))
                        .put("notif", Vault.prefs(c).getBoolean("notif", false) && getSystemService(NotificationManager.class).areNotificationsEnabled())
                        .put("widget", AppWidgetManager.getInstance(c).getAppWidgetIds(new ComponentName(c, BalanceWidget.class)).length > 0)
                        .put("version", getPackageManager().getPackageInfo(getPackageName(), 0).versionName).toString();
            } catch (Exception e) {
                return "{}";
            }
        }

        /** The read-only GitHub token and the paper keys, for the widget and the notifications. Live keys are refused. */
        @JavascriptInterface
        public void config(String json) {
            try {
                JSONObject in = new JSONObject(json), old = Vault.load(MainActivity.this), o = new JSONObject();
                String k = in.optString("akid");
                boolean paper = k.startsWith("PK") && "paper".equals(in.optString("mode", "paper"));
                o.put("token", in.optString("token")).put("repo", in.optString("repo")).put("akid", paper ? k : "").put("asec", paper ? in.optString("asec") : "");
                if (o.toString().equals(old.toString())) return;
                Vault.save(MainActivity.this, o);
                CheckJob.now(MainActivity.this);
            } catch (Exception ignored) {
                // the page itself still works
            }
        }

        @JavascriptInterface
        public void bars(boolean light) {
            Vault.prefs(MainActivity.this).edit().putBoolean("light", light).apply();
            runOnUiThread(() -> MainActivity.this.bars(light));
        }

        @JavascriptInterface
        public void lock(boolean on) {
            runOnUiThread(() -> prompt(on ? "Turn the lock on" : "Turn the lock off", () -> {
                Vault.prefs(MainActivity.this).edit().putBoolean("lock", on).apply();
                privacy();
                tell();
            }));
        }

        @JavascriptInterface
        public void notifications(boolean on) {
            runOnUiThread(() -> {
                if (on && Build.VERSION.SDK_INT >= 33 && checkSelfPermission(Manifest.permission.POST_NOTIFICATIONS) != PackageManager.PERMISSION_GRANTED) {
                    requestPermissions(new String[]{Manifest.permission.POST_NOTIFICATIONS}, 1);
                    return;
                }
                Vault.prefs(MainActivity.this).edit().putBoolean("notif", on).apply();
                if (on) CheckJob.now(MainActivity.this);
                tell();
            });
        }

        @JavascriptInterface
        public void test() {
            CheckJob.show(MainActivity.this, 2, "Notifications work", "You will see every trade here, and when a stock is within 10% of its sale.", new String[]{"See the orders"}, new String[]{"orders"});
        }

        @JavascriptInterface
        public void addWidget() {
            runOnUiThread(() -> {
                AppWidgetManager m = getSystemService(AppWidgetManager.class);
                if (!m.isRequestPinAppWidgetSupported() || !m.requestPinAppWidget(new ComponentName(MainActivity.this, BalanceWidget.class), null, null))
                    Toast.makeText(MainActivity.this, "Hold your finger on the home screen, then Widgets, then Helios.", Toast.LENGTH_LONG).show();
            });
        }

        @JavascriptInterface
        public void save(String name, String text) {
            String msg = "The file could not be saved.";
            try {
                ContentValues v = new ContentValues();
                v.put(MediaStore.MediaColumns.DISPLAY_NAME, name.replaceAll("[^A-Za-z0-9._-]", "_"));
                v.put(MediaStore.MediaColumns.MIME_TYPE, "text/csv");
                Uri u = getContentResolver().insert(MediaStore.Downloads.EXTERNAL_CONTENT_URI, v);
                try (OutputStream o = getContentResolver().openOutputStream(u)) {
                    o.write(text.getBytes(StandardCharsets.UTF_8));
                }
                msg = "Saved in Downloads: " + name;
            } catch (Exception ignored) {
                // msg says it
            }
            String m = msg;
            runOnUiThread(() -> Toast.makeText(MainActivity.this, m, Toast.LENGTH_LONG).show());
        }
    }
}
