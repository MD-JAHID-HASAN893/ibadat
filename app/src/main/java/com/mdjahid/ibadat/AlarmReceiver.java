package com.mdjahid.ibadat;

import android.app.AlarmManager;
import android.app.NotificationManager;
import android.app.PendingIntent;
import android.content.BroadcastReceiver;
import android.content.Context;
import android.content.Intent;
import android.os.Build;

public class AlarmReceiver extends BroadcastReceiver {
    @Override
    public void onReceive(Context c, Intent i) {
        String a = i.getAction();
        if (a == null) return;
        if (a.equals(Intent.ACTION_BOOT_COMPLETED) || a.equals("android.intent.action.MY_PACKAGE_REPLACED") || a.equals("android.intent.action.TIME_SET") || a.equals("android.intent.action.TIMEZONE_CHANGED")) {
            Alarms.apply(c);
            return;
        }
        if (a.equals("com.mdjahid.ibadat.STOP")) {
            ((NotificationManager) c.getSystemService(Context.NOTIFICATION_SERVICE)).cancel(i.getIntExtra("id", 0));
            return;
        }
        if (a.equals("com.mdjahid.ibadat.SNOOZE")) {
            int id = i.getIntExtra("id", 0);
            ((NotificationManager) c.getSystemService(Context.NOTIFICATION_SERVICE)).cancel(id);
            Intent again = new Intent(c, AlarmReceiver.class);
            again.setAction("com.mdjahid.ibadat.ALARM.snooze");
            again.putExtra("title", i.getStringExtra("title"));
            again.putExtra("body", "স্নুজ শেষ · " + i.getStringExtra("body"));
            again.putExtra("loud", i.getBooleanExtra("loud", false));
            again.putExtra("n", 600);
            PendingIntent p = PendingIntent.getBroadcast(c, 600, again, PendingIntent.FLAG_UPDATE_CURRENT | PendingIntent.FLAG_IMMUTABLE);
            AlarmManager am = (AlarmManager) c.getSystemService(Context.ALARM_SERVICE);
            long at = System.currentTimeMillis() + 5 * 60 * 1000;
            if (Build.VERSION.SDK_INT < 31 || am.canScheduleExactAlarms()) am.setExactAndAllowWhileIdle(AlarmManager.RTC_WAKEUP, at, p);
            else am.setAndAllowWhileIdle(AlarmManager.RTC_WAKEUP, at, p);
            return;
        }
        if (a.startsWith("com.mdjahid.ibadat.ALARM")) {
            Alarms.show(c, 100 + i.getIntExtra("n", 0), i.getStringExtra("title"), i.getStringExtra("body"), i.getBooleanExtra("loud", false));
        }
    }
}
