package com.mdjahid.ibadat;

import android.app.AlarmManager;
import android.app.Notification;
import android.app.NotificationChannel;
import android.app.NotificationManager;
import android.app.PendingIntent;
import android.content.Context;
import android.content.Intent;
import android.content.SharedPreferences;
import android.media.AudioAttributes;
import android.media.RingtoneManager;
import android.net.Uri;
import android.os.Build;
import org.json.JSONArray;
import org.json.JSONObject;

public class Alarms {
    static final String CH = "ibadat_alarm", CH_LOUD = "ibadat_alarm_loud", PREF = "ibadat";
    static final int MAXN = 200;

    static void createChannel(Context c) {
        if (Build.VERSION.SDK_INT < 26) return;
        NotificationManager nm = c.getSystemService(NotificationManager.class);
        AudioAttributes aa = new AudioAttributes.Builder().setUsage(AudioAttributes.USAGE_ALARM).setContentType(AudioAttributes.CONTENT_TYPE_SONIFICATION).build();
        NotificationChannel loud = new NotificationChannel(CH_LOUD, "সেহরির জাগানোর অ্যালার্ম", NotificationManager.IMPORTANCE_HIGH);
        loud.setSound(RingtoneManager.getDefaultUri(RingtoneManager.TYPE_ALARM), aa);
        loud.enableVibration(true);
        loud.setVibrationPattern(new long[]{0, 600, 300, 600, 300, 900});
        nm.createNotificationChannel(loud);
        NotificationChannel ch = new NotificationChannel(CH, "সেহরি, ইফতার ও নামাজ", NotificationManager.IMPORTANCE_HIGH);
        ch.setSound(RingtoneManager.getDefaultUri(RingtoneManager.TYPE_NOTIFICATION), new AudioAttributes.Builder().setUsage(AudioAttributes.USAGE_NOTIFICATION).build());
        ch.enableVibration(true);
        nm.createNotificationChannel(ch);
    }

    static PendingIntent pi(Context c, int n, JSONObject o) {
        Intent i = new Intent(c, AlarmReceiver.class);
        i.setAction("com.mdjahid.ibadat.ALARM." + n);
        if (o != null) {
            i.putExtra("title", o.optString("title"));
            i.putExtra("body", o.optString("body"));
            i.putExtra("loud", o.optBoolean("loud"));
            i.putExtra("n", n);
        }
        return PendingIntent.getBroadcast(c, n, i, PendingIntent.FLAG_UPDATE_CURRENT | PendingIntent.FLAG_IMMUTABLE);
    }

    static void scheduleAll(Context c, String json) {
        c.getSharedPreferences(PREF, 0).edit().putString("events", json).apply();
        apply(c);
    }

    static void apply(Context c) {
        SharedPreferences p = c.getSharedPreferences(PREF, 0);
        AlarmManager am = (AlarmManager) c.getSystemService(Context.ALARM_SERVICE);
        int old = p.getInt("count", 0);
        for (int n = 0; n < old; n++) am.cancel(pi(c, n, null));
        int k = 0;
        try {
            JSONArray arr = new JSONArray(p.getString("events", "[]"));
            long now = System.currentTimeMillis();
            for (int j = 0; j < arr.length() && k < MAXN; j++) {
                JSONObject o = arr.getJSONObject(j);
                long at = o.getLong("at");
                if (at <= now) continue;
                PendingIntent pi = pi(c, k, o);
                boolean exact = Build.VERSION.SDK_INT < 31 || am.canScheduleExactAlarms();
                if (exact && o.optBoolean("loud")) {
                    Intent open = new Intent(c, MainActivity.class);
                    PendingIntent show = PendingIntent.getActivity(c, 5000 + k, open, PendingIntent.FLAG_IMMUTABLE);
                    am.setAlarmClock(new AlarmManager.AlarmClockInfo(at, show), pi);
                } else if (exact) {
                    am.setExactAndAllowWhileIdle(AlarmManager.RTC_WAKEUP, at, pi);
                } else {
                    am.setAndAllowWhileIdle(AlarmManager.RTC_WAKEUP, at, pi);
                }
                k++;
            }
        } catch (Exception e) { }
        p.edit().putInt("count", k).apply();
    }

    static void show(Context c, int id, String title, String body, boolean loud) {
        createChannel(c);
        Intent open = new Intent(c, MainActivity.class);
        open.setFlags(Intent.FLAG_ACTIVITY_NEW_TASK | Intent.FLAG_ACTIVITY_CLEAR_TOP);
        PendingIntent cp = PendingIntent.getActivity(c, 7000 + id, open, PendingIntent.FLAG_IMMUTABLE | PendingIntent.FLAG_UPDATE_CURRENT);
        Intent stop = new Intent(c, AlarmReceiver.class);
        stop.setAction("com.mdjahid.ibadat.STOP");
        stop.putExtra("id", id);
        PendingIntent sp = PendingIntent.getBroadcast(c, 8000 + id, stop, PendingIntent.FLAG_IMMUTABLE | PendingIntent.FLAG_UPDATE_CURRENT);
        Intent snz = new Intent(c, AlarmReceiver.class);
        snz.setAction("com.mdjahid.ibadat.SNOOZE");
        snz.putExtra("id", id); snz.putExtra("title", title); snz.putExtra("body", body); snz.putExtra("loud", loud);
        PendingIntent zp = PendingIntent.getBroadcast(c, 9000 + id, snz, PendingIntent.FLAG_IMMUTABLE | PendingIntent.FLAG_UPDATE_CURRENT);
        Notification.Builder b = Build.VERSION.SDK_INT >= 26 ? new Notification.Builder(c, loud ? CH_LOUD : CH) : new Notification.Builder(c);
        b.setSmallIcon(R_ICON).setContentTitle(title).setContentText(body)
         .setStyle(new Notification.BigTextStyle().bigText(body))
         .setContentIntent(cp).setAutoCancel(true)
         .setCategory(Notification.CATEGORY_ALARM)
         .setPriority(Notification.PRIORITY_MAX)
         .addAction(new Notification.Action.Builder(null, "বন্ধ করুন", sp).build())
         .addAction(new Notification.Action.Builder(null, "৫ মিনিট পরে", zp).build());
        if (Build.VERSION.SDK_INT < 26) b.setDefaults(Notification.DEFAULT_ALL);
        Notification n = b.build();
        if (loud) n.flags |= Notification.FLAG_INSISTENT;
        try { ((NotificationManager) c.getSystemService(Context.NOTIFICATION_SERVICE)).notify(id, n); } catch (SecurityException e) { }
    }

    /* ছোট সাদা আইকন: অ্যাপের আইকন রিসোর্স */
    static final int R_ICON = R.drawable.ic_stat;
}
