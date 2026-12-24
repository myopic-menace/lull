package com.ev.lull;

import android.app.Activity;
import android.content.Intent;
import android.content.res.AssetManager;
import android.content.res.Configuration;
import android.graphics.Color;
import android.graphics.Rect;
import android.media.AudioManager;
import android.net.Uri;
import android.os.Build;
import android.os.Bundle;
import android.os.Handler;
import android.os.Looper;
import android.view.HapticFeedbackConstants;
import android.view.View;
import android.view.ViewGroup;
import android.view.WindowInsets;
import android.view.WindowInsetsController;
import android.view.WindowManager;
import android.webkit.JavascriptInterface;
import android.webkit.RenderProcessGoneDetail;
import android.webkit.ValueCallback;
import android.webkit.WebResourceRequest;
import android.webkit.WebResourceResponse;
import android.webkit.WebSettings;
import android.webkit.WebView;
import android.webkit.WebViewClient;
import android.window.OnBackInvokedCallback;
import android.window.OnBackInvokedDispatcher;

import java.io.ByteArrayInputStream;
import java.io.IOException;
import java.io.InputStream;
import java.util.Collections;

/** One WebView showing assets/web. Nothing is ever loaded from the network. */
public class MainActivity extends Activity {
    static final String HOST = "appassets.androidplatform.net";
    static final String ORIGIN = "https://" + HOST;

    private final Handler ui = new Handler(Looper.getMainLooper());
    private WebView web;
    private boolean ready;
    private String wanted; // the game a shortcut asked for
    private int top, bottom, guardTop, guardBottom;

    @Override
    protected void onCreate(Bundle saved) {
        super.onCreate(saved);
        getWindow().setDecorFitsSystemWindows(false);
        setVolumeControlStream(AudioManager.STREAM_MUSIC); // the volume keys mean the game, also while it is quiet
        web = new WebView(this);
        web.setBackgroundColor(Color.parseColor("#04091A"));
        web.setOverScrollMode(View.OVER_SCROLL_NEVER);
        web.setVerticalScrollBarEnabled(false);
        web.setHapticFeedbackEnabled(true);
        WebSettings s = web.getSettings();
        s.setJavaScriptEnabled(true);
        s.setDomStorageEnabled(true);
        s.setAllowFileAccess(false);
        s.setAllowContentAccess(false);
        s.setSupportZoom(false);
        s.setTextZoom(100);
        s.setMediaPlaybackRequiresUserGesture(false);
        web.addJavascriptInterface(new Bridge(), "LullNative");
        web.setWebViewClient(new Client());
        web.setOnApplyWindowInsetsListener(new View.OnApplyWindowInsetsListener() {
            @Override
            public WindowInsets onApplyWindowInsets(View v, WindowInsets in) {
                // Counted as if the bars were showing, so nothing jumps when a game hides them.
                android.graphics.Insets b = in.getInsetsIgnoringVisibility(WindowInsets.Type.systemBars() | WindowInsets.Type.displayCutout());
                float d = getResources().getDisplayMetrics().density;
                top = Math.round(b.top / d);
                bottom = Math.round(b.bottom / d);
                pushInsets();
                return in;
            }
        });
        web.addOnLayoutChangeListener(new View.OnLayoutChangeListener() {
            @Override
            public void onLayoutChange(View v, int l, int t, int r, int b, int ol, int ot, int or, int ob) { edges(); }
        });
        setContentView(web);
        if (Build.VERSION.SDK_INT >= 33) {
            getOnBackInvokedDispatcher().registerOnBackInvokedCallback(OnBackInvokedDispatcher.PRIORITY_DEFAULT, new OnBackInvokedCallback() {
                @Override
                public void onBackInvoked() { back(); }
            });
        }
        if (saved == null) want(getIntent());
        web.loadUrl(ORIGIN + "/app/index.html");
    }

    @Override
    protected void onNewIntent(Intent in) {
        super.onNewIntent(in);
        want(in);
        openWanted();
    }

    /** A shortcut on the app icon names a game as "lull:sol". The page only opens games it knows. */
    private void want(Intent in) {
        Uri u = in == null || (in.getFlags() & Intent.FLAG_ACTIVITY_LAUNCHED_FROM_HISTORY) != 0 ? null : in.getData();
        String g = u != null && "lull".equals(u.getScheme()) ? u.getSchemeSpecificPart() : null;
        wanted = g != null && g.matches("[a-z]{1,12}") ? g : null;
    }

    private void openWanted() {
        if (!ready || web == null || wanted == null) return;
        web.evaluateJavascript("window.Lull&&Lull.start('" + wanted + "')", null);
        wanted = null;
    }

    private void pushInsets() {
        if (ready && web != null) web.evaluateJavascript("window.Lull&&Lull.insets(" + top + "," + bottom + ")", null);
    }

    /** The size of text chosen in Android's settings can change while the app is open. */
    @Override
    public void onConfigurationChanged(Configuration c) {
        super.onConfigurationChanged(c);
        if (ready && web != null) web.evaluateJavascript("window.Lull&&Lull.text(" + c.fontScale + ")", null);
    }

    /** Between these two heights a swipe from the side belongs to the game, not to Android's back gesture. */
    private void edges() {
        if (web == null) return;
        float d = getResources().getDisplayMetrics().density;
        web.setSystemGestureExclusionRects(guardBottom > guardTop ? Collections.singletonList(new Rect(0, Math.round(guardTop * d), web.getWidth(), Math.round(guardBottom * d))) : Collections.<Rect>emptyList());
    }

    private void back() {
        if (!ready || web == null) { finish(); return; }
        web.evaluateJavascript("window.Lull?Lull.back():false", new ValueCallback<String>() {
            @Override
            public void onReceiveValue(String v) { if (!"true".equals(v)) moveTaskToBack(true); }
        });
    }

    @SuppressWarnings("deprecation")
    @Override
    public void onBackPressed() { back(); }

    @Override
    protected void onPause() {
        if (ready && web != null) web.evaluateJavascript("window.Lull&&Lull.sleep()", null);
        super.onPause();
    }

    @Override
    protected void onDestroy() {
        if (web != null) { web.destroy(); web = null; }
        super.onDestroy();
    }

    private class Bridge {
        /** Vibration through the phone's own touch feedback, which needs no permission. */
        @JavascriptInterface
        public void buzz(final String kind) {
            ui.post(new Runnable() {
                @Override
                public void run() {
                    if (web != null) web.performHapticFeedback("win".equals(kind) ? HapticFeedbackConstants.CONFIRM : "tap".equals(kind) ? HapticFeedbackConstants.VIRTUAL_KEY : "tick".equals(kind) ? HapticFeedbackConstants.CLOCK_TICK : HapticFeedbackConstants.REJECT);
                }
            });
        }

        @JavascriptInterface
        public void guard(final int from, final int to) {
            ui.post(new Runnable() {
                @Override
                public void run() { guardTop = from; guardBottom = to; edges(); }
            });
        }

        /** Hides Android's bars for the flyer and the runner. */
        @JavascriptInterface
        public void play(final boolean on) {
            ui.post(new Runnable() {
                @Override
                public void run() {
                    if (web == null) return;
                    WindowInsetsController c = getWindow().getInsetsController();
                    if (c == null) return;
                    c.setSystemBarsBehavior(WindowInsetsController.BEHAVIOR_SHOW_TRANSIENT_BARS_BY_SWIPE);
                    if (on) c.hide(WindowInsets.Type.systemBars()); else c.show(WindowInsets.Type.systemBars());
                }
            });
        }

        /** Keeps the screen on while a game is being thought over. The page says when that ends. */
        @JavascriptInterface
        public void awake(final boolean on) {
            ui.post(new Runnable() {
                @Override
                public void run() {
                    if (on) getWindow().addFlags(WindowManager.LayoutParams.FLAG_KEEP_SCREEN_ON); else getWindow().clearFlags(WindowManager.LayoutParams.FLAG_KEEP_SCREEN_ON);
                }
            });
        }

        /** How large text is set in Android, 1 is usual. The page makes its own text larger where there is room. */
        @JavascriptInterface
        public float text() { return getResources().getConfiguration().fontScale; }

        @JavascriptInterface
        public String version() { return BuildConfig.VERSION; }
    }

    private class Client extends WebViewClient {
        @Override
        public WebResourceResponse shouldInterceptRequest(WebView view, WebResourceRequest req) {
            Uri u = req.getUrl();
            String p = u.getPath();
            if (!"https".equals(u.getScheme())) return null; // data: pictures
            if (HOST.equals(u.getHost()) && p != null && p.startsWith("/app/") && !p.contains("..")) {
                try {
                    InputStream in = getAssets().open("web/" + p.substring(5), AssetManager.ACCESS_STREAMING);
                    String m = mime(p);
                    return new WebResourceResponse(m, m.startsWith("text/") ? "utf-8" : null, in);
                } catch (IOException e) { /* not there */ }
            }
            return new WebResourceResponse("text/plain", "utf-8", 404, "Not found", null, new ByteArrayInputStream(new byte[0]));
        }

        @Override
        public boolean shouldOverrideUrlLoading(WebView view, WebResourceRequest req) { return !HOST.equals(req.getUrl().getHost()); }

        @Override
        public void onPageFinished(WebView view, String url) {
            ready = true;
            pushInsets();
            openWanted();
        }

        @Override
        public boolean onRenderProcessGone(WebView view, RenderProcessGoneDetail detail) {
            // Android took the page's memory back. Start it again: the game was saved after every move.
            if (web == view) {
                ((ViewGroup) view.getParent()).removeView(view);
                view.destroy();
                web = null;
                recreate();
            }
            return true;
        }
    }

    private static String mime(String p) {
        if (p.endsWith(".html")) return "text/html";
        if (p.endsWith(".js")) return "text/javascript";
        if (p.endsWith(".css")) return "text/css";
        if (p.endsWith(".ttf")) return "font/ttf";
        return "application/octet-stream";
    }
}
