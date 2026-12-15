package com.mdjahid.ibadat;

import android.content.ContentValues;
import android.content.Intent;
import android.net.Uri;
import android.os.Build;
import android.provider.MediaStore;
import android.util.Base64;
import android.webkit.JavascriptInterface;
import android.widget.Toast;
import java.io.OutputStream;

public class Bridge {
    final MainActivity a;
    Bridge(MainActivity a) { this.a = a; }

    @JavascriptInterface public String version() { return "1"; }

    /* JSON: [{"id":..,"at":ms,"title":..,"body":..,"loud":bool}] */
    @JavascriptInterface public void schedule(String json) { Alarms.scheduleAll(a, json); }

    @JavascriptInterface public void test() { Alarms.show(a, 999, "পরীক্ষা অ্যালার্ম", "এভাবেই সেহরি-ইফতারে অ্যালার্ম বাজবে", false); }

    @JavascriptInterface public void getLocation(final String cb) {
        a.runOnUiThread(new Runnable() { public void run() { a.getLocation(cb); } });
    }

    Uri saveImg(String dataUrl) throws Exception {
        String b64 = dataUrl.substring(dataUrl.indexOf(',') + 1);
        byte[] png = Base64.decode(b64, Base64.DEFAULT);
        ContentValues v = new ContentValues();
        v.put(MediaStore.Images.Media.DISPLAY_NAME, "ibadat-" + System.currentTimeMillis() + ".png");
        v.put(MediaStore.Images.Media.MIME_TYPE, "image/png");
        if (Build.VERSION.SDK_INT >= 29) v.put(MediaStore.Images.Media.RELATIVE_PATH, "Pictures/Ibadat");
        Uri u = a.getContentResolver().insert(MediaStore.Images.Media.EXTERNAL_CONTENT_URI, v);
        OutputStream o = a.getContentResolver().openOutputStream(u);
        o.write(png);
        o.close();
        return u;
    }

    @JavascriptInterface public void saveImage(final String dataUrl) {
        a.runOnUiThread(new Runnable() { public void run() {
            try { saveImg(dataUrl); Toast.makeText(a, "ছবি গ্যালারিতে সেভ হয়েছে", Toast.LENGTH_SHORT).show(); }
            catch (Exception e) { Toast.makeText(a, "ছবি সেভ করা গেল না", Toast.LENGTH_SHORT).show(); }
        }});
    }

    @JavascriptInterface public void shareImage(final String dataUrl) {
        a.runOnUiThread(new Runnable() { public void run() {
            try {
                Uri u = saveImg(dataUrl);
                Intent i = new Intent(Intent.ACTION_SEND);
                i.setType("image/png");
                i.putExtra(Intent.EXTRA_STREAM, u);
                i.putExtra(Intent.EXTRA_TEXT, "ইবাদত");
                i.addFlags(Intent.FLAG_GRANT_READ_URI_PERMISSION);
                a.startActivity(Intent.createChooser(i, "শেয়ার করুন"));
            } catch (Exception e) { Toast.makeText(a, "শেয়ার করা গেল না", Toast.LENGTH_SHORT).show(); }
        }});
    }
}
