package gr.tradebot.lab;

import android.app.Activity;
import android.content.Intent;
import android.graphics.Color;
import android.net.Uri;
import android.os.Bundle;
import android.view.Display;
import android.view.ViewGroup;
import android.view.WindowManager;
import android.webkit.JavascriptInterface;
import android.webkit.WebChromeClient;
import android.webkit.WebResourceRequest;
import android.webkit.WebSettings;
import android.webkit.WebView;
import android.webkit.WebViewClient;

import org.json.JSONObject;

/** The Lab on the phone: its own pages in its own app. It reads results and prices; it has no way to send an order. */
public class MainActivity extends Activity {
    private static final String HOST = "pampos34.github.io", ROOT = "/trading-bot-app/lab/";
    private WebView web;
    private Tv tv;

    private static boolean ours(Uri u) {
        return u != null && "https".equals(u.getScheme()) && HOST.equals(u.getHost()) && u.getPath() != null && u.getPath().startsWith(ROOT);
    }

    @Override
    @SuppressWarnings("deprecation")
    protected void onCreate(Bundle b) {
        super.onCreate(b);
        int bg = Color.rgb(7, 4, 18);
        getWindow().setStatusBarColor(Color.rgb(7, 4, 18));
        getWindow().setNavigationBarColor(Color.rgb(7, 4, 18));
        fast();
        web = new WebView(this);
        web.setBackgroundColor(bg);
        WebSettings s = web.getSettings();
        s.setJavaScriptEnabled(true);
        s.setDomStorageEnabled(true);
        s.setAllowFileAccess(false);
        s.setAllowContentAccess(false);
        s.setTextZoom(100);
        s.setMediaPlaybackRequiresUserGesture(false);      // the Galaxy sounds as soon as it is open
        tv = new Tv(this, web, "https://" + HOST + ROOT);
        web.addJavascriptInterface(new Bridge(), "LABAPP");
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
        });
        setContentView(web, new ViewGroup.LayoutParams(-1, -1));
        if (b == null || web.restoreState(b) == null) web.loadUrl("https://" + HOST + ROOT);
    }

    /** Asks for the fastest pictures this screen can show (120 a second on most new phones), so that everything moves evenly. */
    @SuppressWarnings("deprecation")
    private void fast() {
        Display d = getWindowManager().getDefaultDisplay();
        Display.Mode best = d.getMode();
        for (Display.Mode m : d.getSupportedModes())
            if (m.getPhysicalWidth() == best.getPhysicalWidth() && m.getPhysicalHeight() == best.getPhysicalHeight() && m.getRefreshRate() > best.getRefreshRate() + 0.5f) best = m;
        WindowManager.LayoutParams p = getWindow().getAttributes();
        p.preferredDisplayModeId = best.getModeId();
        getWindow().setAttributes(p);
    }

    @Override
    protected void onSaveInstanceState(Bundle b) {
        super.onSaveInstanceState(b);
        web.saveState(b);
    }

    @Override
    protected void onResume() {
        super.onResume();
        web.onResume();
    }

    @Override
    protected void onDestroy() {
        tv.end();
        super.onDestroy();
    }

    @Override
    protected void onStop() {
        super.onStop();
        web.onPause();
    }

    @Override
    @SuppressWarnings("deprecation")
    public void onBackPressed() {
        if (web.canGoBack()) web.goBack();
        else moveTaskToBack(true);
    }

    @Override
    protected void onActivityResult(int code, int result, Intent d) {
        String v = code == 7 && result == RESULT_OK && d != null ? d.getStringExtra("settings") : null;
        answer(v, "The Helios app did not share its connection.");
    }

    private void answer(String settings, String fault) {
        web.evaluateJavascript("window.labFromBot&&labFromBot(" + (settings == null ? "null," + JSONObject.quote(fault) : JSONObject.quote(settings)) + ")", null);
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

        /** Asks the Helios app on this phone. That app shows its own question; Android lets only apps with the same signature ask. */
        @JavascriptInterface
        @SuppressWarnings("deprecation")
        public void fromBot() {
            runOnUiThread(() -> {
                try {
                    startActivityForResult(new Intent("gr.tradebot.SHARE").setClassName("gr.tradebot.app", "gr.tradebot.app.Share"), 7);
                } catch (Exception e) {
                    answer(null, "Install the new version of the Helios app first, or use the code below.");
                }
            });
        }

        @JavascriptInterface
        public String version() {
            try {
                return getPackageManager().getPackageInfo(getPackageName(), 0).versionName;
            } catch (Exception e) {
                return "";
            }
        }
    }
}
