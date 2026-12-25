package gr.tradebot.app;

import android.app.AlarmManager;
import android.app.PendingIntent;
import android.content.BroadcastReceiver;
import android.content.Context;
import android.content.Intent;

import java.util.Calendar;
import java.util.TimeZone;

/** Wakes the check at the moments that count on a trading day (New York time): 45 and 10 minutes before the opening, a few times right after it,
 *  and after the close. The normal check comes only every 15 minutes, and later when the phone sleeps. */
public class Wake extends BroadcastReceiver {
    private static final int[] MINUTES = {8 * 60 + 46, 9 * 60 + 20, 9 * 60 + 34, 9 * 60 + 44, 9 * 60 + 54, 10 * 60 + 10, 16 * 60 + 5};

    @Override
    public void onReceive(Context c, Intent i) {
        CheckJob.every15(c);
        plan(c);
        if (i.getAction() != null) return;
        PendingResult r = goAsync();                                     // right now: a sleeping phone gives the internet only for a few seconds
        new Thread(() -> {
            try {
                CheckJob.check(c);
            } catch (RuntimeException e) {
                android.util.Log.e("tradebot", "check", e);
            } finally {
                r.finish();
            }
        }).start();
    }

    static void plan(Context c) {
        TimeZone ny = TimeZone.getTimeZone("America/New_York");
        Calendar t = Calendar.getInstance(ny);
        long now = System.currentTimeMillis();
        for (int day = 0; day < 5; day++, t.add(Calendar.DATE, 1)) {
            int wd = t.get(Calendar.DAY_OF_WEEK);
            if (wd == Calendar.SATURDAY || wd == Calendar.SUNDAY) continue;
            for (int m : MINUTES) {
                Calendar x = (Calendar) t.clone();
                x.set(Calendar.HOUR_OF_DAY, m / 60);
                x.set(Calendar.MINUTE, m % 60);
                x.set(Calendar.SECOND, 0);
                if (x.getTimeInMillis() > now + 30000) {
                    PendingIntent p = PendingIntent.getBroadcast(c, 9, new Intent(c, Wake.class), PendingIntent.FLAG_IMMUTABLE | PendingIntent.FLAG_UPDATE_CURRENT);
                    c.getSystemService(AlarmManager.class).setAndAllowWhileIdle(AlarmManager.RTC_WAKEUP, x.getTimeInMillis(), p);
                    return;
                }
            }
        }
    }
}
