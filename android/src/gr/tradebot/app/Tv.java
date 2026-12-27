package gr.tradebot.app;

import android.app.Activity;
import android.app.Presentation;
import android.content.Context;
import android.content.Intent;
import android.graphics.Color;
import android.hardware.display.DisplayManager;
import android.os.Bundle;
import android.view.Display;
import android.view.WindowManager;
import android.webkit.WebChromeClient;
import android.webkit.WebResourceRequest;
import android.webkit.WebSettings;
import android.webkit.WebView;
import android.webkit.WebViewClient;

import org.json.JSONObject;

/**
 * The app on a television. The phone's own screen sharing (Smart View on a Samsung) makes the connection; most televisions of the last years can receive it.
 * As soon as a television is there, it gets a wide page of its own and the phone stays free. The television only shows: it has no bridge to the phone's functions.
 */
final class Tv implements DisplayManager.DisplayListener {
    private final Activity a;
    private final String home;
    private final WebView phone;
    private final DisplayManager dm;
    private Screen screen;
    private String page = "";
    private boolean wanted;

    Tv(Activity a, WebView phone, String home) {
        this.a = a;
        this.phone = phone;
        this.home = home;
        dm = (DisplayManager) a.getSystemService(Context.DISPLAY_SERVICE);
        dm.registerDisplayListener(this, null);
    }

    /** The button "Show on TV": looks for a connected television first, otherwise opens the phone's list of televisions. */
    void start() {
        wanted = true;
        if (look()) return;
        for (Intent i : new Intent[]{new Intent("com.samsung.wfd.LAUNCH_WFD_PICKER_DLG"), new Intent("android.settings.CAST_SETTINGS"), new Intent("android.settings.WIFI_DISPLAY_SETTINGS")}) {
            try {
                a.startActivity(i);
                return;
            } catch (Exception ignored) {
                // this phone does not know that list: the next one
            }
        }
        tell("none");
    }

    void stop() {
        wanted = false;
        close();
    }

    void end() {
        dm.unregisterDisplayListener(this);
        close();
    }

    /** The television follows the page that is open on the phone. */
    void show(String p) {
        page = p == null ? "" : p;
        if (screen != null) screen.go();
    }

    private boolean look() {
        if (!wanted || a.isFinishing() || a.isDestroyed()) return false;
        if (screen != null) return true;
        for (Display d : dm.getDisplays(DisplayManager.DISPLAY_CATEGORY_PRESENTATION)) {
            try {
                Screen s = new Screen(a, d);
                s.show();
                screen = s;
                a.getWindow().addFlags(WindowManager.LayoutParams.FLAG_KEEP_SCREEN_ON);
                tell("on");
                return true;
            } catch (Exception ignored) {
                // it went away again; without a page of its own the television still mirrors the phone
            }
        }
        return false;
    }

    private void close() {
        Screen s = screen;
        screen = null;
        if (s == null) return;
        try {
            s.dismiss();
        } catch (Exception ignored) {
            // the television is already gone
        }
        s.web.destroy();
        a.getWindow().clearFlags(WindowManager.LayoutParams.FLAG_KEEP_SCREEN_ON);
        tell("off");
    }

    private void tell(String what) {
        phone.evaluateJavascript("window.tvState&&tvState('" + what + "')", null);
    }

    @Override
    public void onDisplayAdded(int id) {
        look();
    }

    @Override
    public void onDisplayChanged(int id) {
        look();
    }

    @Override
    public void onDisplayRemoved(int id) {
        if (screen != null && screen.getDisplay().getDisplayId() == id) close();
    }

    private final class Screen extends Presentation {
        private final WebView web;

        Screen(Context c, Display d) {
            super(c, d, android.R.style.Theme_Material_NoActionBar_Fullscreen);
            web = new WebView(getContext());
        }

        @Override
        protected void onCreate(Bundle b) {
            super.onCreate(b);
            WebSettings s = web.getSettings();
            s.setJavaScriptEnabled(true);
            s.setDomStorageEnabled(true);
            s.setAllowFileAccess(false);
            s.setAllowContentAccess(false);
            s.setTextZoom(100);
            s.setUseWideViewPort(true);
            s.setLoadWithOverviewMode(true);
            s.setMediaPlaybackRequiresUserGesture(false);
            s.setUserAgentString(s.getUserAgentString() + " HeliosTV/1");      // the page draws itself for a television
            web.setBackgroundColor(Color.BLACK);
            web.setWebChromeClient(new WebChromeClient());
            web.setWebViewClient(new WebViewClient() {
                @Override
                public boolean shouldOverrideUrlLoading(WebView v, WebResourceRequest r) {
                    return !r.getUrl().toString().startsWith(home);
                }

                @Override
                public void onPageFinished(WebView v, String url) {
                    go();
                }

                @Override
                public boolean onRenderProcessGone(WebView v, android.webkit.RenderProcessGoneDetail d) {
                    v.post(Tv.this::close);
                    return true;
                }
            });
            setContentView(web);
            web.loadUrl(home);
        }

        void go() {
            if (!page.isEmpty()) web.evaluateJavascript("window.tvGo&&tvGo(" + JSONObject.quote(page) + ")", null);
        }
    }
}
