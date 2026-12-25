package gr.tradebot.app;

import android.app.PendingIntent;
import android.appwidget.AppWidgetManager;
import android.appwidget.AppWidgetProvider;
import android.content.ComponentName;
import android.content.Context;
import android.content.Intent;
import android.content.SharedPreferences;
import android.os.Bundle;
import android.widget.RemoteViews;

import java.text.SimpleDateFormat;
import java.util.Date;
import java.util.Locale;

/** Home-screen widget: all the money, today, all time and the stocks closest to a sale. */
public class BalanceWidget extends AppWidgetProvider {
    static final String REFRESH = "gr.tradebot.app.REFRESH";

    @Override
    public void onUpdate(Context c, AppWidgetManager m, int[] ids) {
        draw(c, null);
        CheckJob.now(c);
    }

    @Override
    public void onReceive(Context c, Intent i) {
        super.onReceive(c, i);
        if (REFRESH.equals(i.getAction())) {
            draw(c, "updating");
            CheckJob.now(c);
        }
    }

    /** Remembers the figures as text, so the widget can be drawn again at once. */
    static void keep(Context c, Figures f) {
        StringBuilder n = new StringBuilder();
        for (String[] x : f.near) n.append(n.length() > 0 ? "\n" : "").append(x[0]).append("  ").append(x[1]);
        Vault.prefs(c).edit().putLong("w_at", f.at).putString("w_total", Figures.money(f.total, false)).putString("w_today", f.hasToday ? Figures.change(f.today, f.base) : "").putInt("w_t", (int) Math.signum(Math.round(f.today * 100)))
                .putString("w_all", f.put > 0 ? Figures.change(f.all(), f.put) : "").putInt("w_a", (int) Math.signum(Math.round(f.all() * 100))).putString("w_near", n.toString()).putBoolean("w_real", f.real).apply();
    }

    private static int colour(int sign) {
        return sign < 0 ? 0xFFFF8578 : sign > 0 ? 0xFF4CD6A0 : 0xFFA0A6B1;
    }

    private static RemoteViews view(Context c, SharedPreferences p, String note, int layout) {
        RemoteViews v = new RemoteViews(c.getPackageName(), layout);
        String total = p.getString("w_total", null), today = p.getString("w_today", ""), all = p.getString("w_all", ""), near = p.getString("w_near", "");
        long at = p.getLong("w_at", 0);
        boolean day = !today.isEmpty(), big = layout == R.layout.widget_big;
        v.setTextViewText(R.id.value, total == null ? "Trading Bot" : total);
        v.setTextViewText(R.id.change, total == null ? "Open the app once" : day ? "today  " + today : "all time  " + all);
        v.setTextColor(R.id.change, total == null ? 0xFFA0A6B1 : colour(p.getInt(day ? "w_t" : "w_a", 0)));
        v.setTextViewText(R.id.when, note != null ? note : total == null ? "" : (p.getBoolean("w_real", false) ? "Real money" : "Practice") + (at > 0 ? ", " + new SimpleDateFormat("EEE HH:mm", Locale.UK).format(new Date(at)) : ""));
        if (big) {
            v.setTextViewText(R.id.all, day && total != null ? "all time  " + all : "");
            v.setTextColor(R.id.all, colour(p.getInt("w_a", 0)));
            v.setTextViewText(R.id.near, near.isEmpty() ? "No stock has a price for its sale yet" : near);
        }
        v.setOnClickPendingIntent(R.id.root, MainActivity.open(c, "money", 1));
        v.setOnClickPendingIntent(R.id.refresh, PendingIntent.getBroadcast(c, 2, new Intent(c, BalanceWidget.class).setAction(REFRESH),
                PendingIntent.FLAG_IMMUTABLE | PendingIntent.FLAG_UPDATE_CURRENT));
        return v;
    }

    @Override
    public void onAppWidgetOptionsChanged(Context c, AppWidgetManager m, int id, Bundle o) {
        draw(c, null);
    }

    static void draw(Context c, String note) {
        AppWidgetManager m = AppWidgetManager.getInstance(c);
        SharedPreferences p = Vault.prefs(c);
        for (int id : m.getAppWidgetIds(new ComponentName(c, BalanceWidget.class))) {      // a widget of one line keeps the short form
            boolean low = m.getAppWidgetOptions(id).getInt(AppWidgetManager.OPTION_APPWIDGET_MAX_HEIGHT, 200) < 130;
            m.updateAppWidget(id, view(c, p, note, low ? R.layout.widget : R.layout.widget_big));
        }
    }
}
