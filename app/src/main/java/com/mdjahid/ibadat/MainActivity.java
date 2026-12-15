package com.mdjahid.ibadat;

import android.Manifest;
import android.app.Activity;
import android.content.Intent;
import android.content.pm.PackageManager;
import android.graphics.Color;
import android.location.Location;
import android.location.LocationListener;
import android.location.LocationManager;
import android.net.Uri;
import android.os.Build;
import android.os.Bundle;
import android.os.Handler;
import android.os.Looper;
import android.view.Window;
import android.webkit.ConsoleMessage;
import android.webkit.WebChromeClient;
import android.webkit.WebResourceRequest;
import android.webkit.WebResourceResponse;
import java.io.InputStream;
import android.webkit.WebSettings;
import android.webkit.WebView;
import android.webkit.WebViewClient;

public class MainActivity extends Activity {
    WebView web;
    String pendingLocCb;
    static final int REQ_LOC = 11, REQ_NOTI = 12;
    static final String HOST = "appassets.androidplatform.net";
    static String mime(String p) {
        if (p.endsWith(".html")) return "text/html";
        if (p.endsWith(".js")) return "application/javascript";
        if (p.endsWith(".css")) return "text/css";
        if (p.endsWith(".svg")) return "image/svg+xml";
        if (p.endsWith(".png")) return "image/png";
        if (p.endsWith(".json") || p.endsWith(".webmanifest")) return "application/json";
        return "application/octet-stream";
    }

    @Override
    protected void onCreate(Bundle b) {
        super.onCreate(b);
        Window w = getWindow();
        w.setStatusBarColor(Color.parseColor("#053a27"));
        w.setNavigationBarColor(Color.parseColor("#021a11"));
        Alarms.createChannel(this);
        web = new WebView(this);
        web.setBackgroundColor(Color.parseColor("#021a11"));
        WebSettings s = web.getSettings();
        s.setJavaScriptEnabled(true);
        s.setDomStorageEnabled(true);
        s.setDatabaseEnabled(true);
        s.setAllowFileAccess(false);
        s.setMediaPlaybackRequiresUserGesture(false);
        s.setTextZoom(100);
        web.addJavascriptInterface(new Bridge(this), "IbadatNative");
        web.setWebChromeClient(new WebChromeClient() {
            @Override public boolean onConsoleMessage(ConsoleMessage m) { return true; }
        });
        web.setWebViewClient(new WebViewClient() {
            @Override
            public WebResourceResponse shouldInterceptRequest(WebView v, WebResourceRequest r) {
                Uri u = r.getUrl();
                if (!HOST.equals(u.getHost())) return null;
                String path = u.getPath();
                if (path == null || path.equals("/") || path.isEmpty()) path = "/index.html";
                try {
                    InputStream in = getAssets().open(path.substring(1));
                    return new WebResourceResponse(mime(path), mime(path).startsWith("text") || path.endsWith(".js") ? "utf-8" : null, in);
                } catch (Exception e) { return new WebResourceResponse("text/plain", "utf-8", 404, "Not Found", null, null); }
            }
            @Override
            public boolean shouldOverrideUrlLoading(WebView v, WebResourceRequest r) {
                Uri u = r.getUrl();
                if (HOST.equals(u.getHost())) return false;
                try { startActivity(new Intent(Intent.ACTION_VIEW, u)); } catch (Exception e) { }
                return true;
            }
        });
        String hash = "";
        Intent in = getIntent();
        if (in != null && in.getStringExtra("hash") != null) hash = "#" + in.getStringExtra("hash");
        web.loadUrl("https://" + HOST + "/index.html" + hash);
        setContentView(web);
        if (Build.VERSION.SDK_INT >= 33 && checkSelfPermission(Manifest.permission.POST_NOTIFICATIONS) != PackageManager.PERMISSION_GRANTED) {
            requestPermissions(new String[]{Manifest.permission.POST_NOTIFICATIONS}, REQ_NOTI);
        }
    }

    @Override
    public void onBackPressed() {
        if (web != null && web.canGoBack()) web.goBack();
        else super.onBackPressed();
    }

    void js(final String code) {
        new Handler(Looper.getMainLooper()).post(new Runnable() { public void run() { web.evaluateJavascript(code, null); } });
    }

    void getLocation(String cb) {
        pendingLocCb = cb;
        if (checkSelfPermission(Manifest.permission.ACCESS_FINE_LOCATION) != PackageManager.PERMISSION_GRANTED) {
            requestPermissions(new String[]{Manifest.permission.ACCESS_FINE_LOCATION, Manifest.permission.ACCESS_COARSE_LOCATION}, REQ_LOC);
            return;
        }
        fetchLocation();
    }

    @SuppressWarnings("deprecation")
    void fetchLocation() {
        final String cb = pendingLocCb;
        if (cb == null) return;
        pendingLocCb = null;
        final LocationManager lm = (LocationManager) getSystemService(LOCATION_SERVICE);
        Location best = null;
        try {
            for (String p : lm.getProviders(true)) {
                Location l = lm.getLastKnownLocation(p);
                if (l != null && (best == null || l.getTime() > best.getTime())) best = l;
            }
        } catch (SecurityException e) { }
        if (best != null && System.currentTimeMillis() - best.getTime() < 10 * 60 * 1000) {
            send(cb, best);
            return;
        }
        final Location fallback = best;
        final boolean[] done = {false};
        final LocationListener ll = new LocationListener() {
            public void onLocationChanged(Location l) { if (!done[0]) { done[0] = true; lm.removeUpdates(this); send(cb, l); } }
            public void onStatusChanged(String p, int s, Bundle e) { }
            public void onProviderEnabled(String p) { }
            public void onProviderDisabled(String p) { }
        };
        try {
            if (lm.isProviderEnabled(LocationManager.NETWORK_PROVIDER)) lm.requestLocationUpdates(LocationManager.NETWORK_PROVIDER, 0, 0, ll, Looper.getMainLooper());
            if (lm.isProviderEnabled(LocationManager.GPS_PROVIDER)) lm.requestLocationUpdates(LocationManager.GPS_PROVIDER, 0, 0, ll, Looper.getMainLooper());
        } catch (SecurityException e) { }
        new Handler(Looper.getMainLooper()).postDelayed(new Runnable() {
            public void run() {
                if (done[0]) return;
                done[0] = true;
                lm.removeUpdates(ll);
                if (fallback != null) send(cb, fallback);
                else js(cb + "(null,null)");
            }
        }, 20000);
    }

    void send(String cb, Location l) { js(cb + "(" + l.getLatitude() + "," + l.getLongitude() + ")"); }

    @Override
    public void onRequestPermissionsResult(int code, String[] perms, int[] res) {
        if (code == REQ_LOC) {
            if (res.length > 0 && res[0] == PackageManager.PERMISSION_GRANTED) fetchLocation();
            else if (pendingLocCb != null) { js(pendingLocCb + "(null,null)"); pendingLocCb = null; }
        }
    }
}
