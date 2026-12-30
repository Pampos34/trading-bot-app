package gr.tradebot.app;

import android.app.Notification;
import android.app.NotificationChannel;
import android.app.NotificationManager;
import android.app.job.JobInfo;
import android.app.job.JobParameters;
import android.app.job.JobScheduler;
import android.app.job.JobService;
import android.content.ComponentName;
import android.content.Context;
import android.content.SharedPreferences;

import org.json.JSONArray;
import org.json.JSONObject;

import java.text.SimpleDateFormat;
import java.util.Date;
import java.util.List;
import java.util.Locale;

/** The only work in the background: refresh the widget and tell the owner what the bot did. */
public class CheckJob extends JobService {
    private static final int NOW = 1, OFTEN = 2;
    static final String CHANNEL = "bot";

    private static JobInfo.Builder job(Context c, int id) {
        return new JobInfo.Builder(id, new ComponentName(c, CheckJob.class)).setRequiredNetworkType(JobInfo.NETWORK_TYPE_ANY);
    }

    static void now(Context c) {
        c.getSystemService(JobScheduler.class).schedule(job(c, NOW).setMinimumLatency(0).setOverrideDeadline(3000).build());
    }

    static void every15(Context c) {
        JobScheduler s = c.getSystemService(JobScheduler.class);
        if (s.getPendingJob(OFTEN) == null) s.schedule(job(c, OFTEN).setPeriodic(15 * 60 * 1000L).setPersisted(true).build());
    }

    @Override
    public boolean onStartJob(JobParameters p) {
        new Thread(() -> {
            try {
                check(this);
            } catch (RuntimeException e) {
                android.util.Log.e("tradebot", "check", e);              // a check that fails must not close the app
            } finally {
                jobFinished(p, false);
            }
        }).start();
        return true;
    }

    @Override
    public boolean onStopJob(JobParameters p) {
        return false;
    }

    static synchronized void check(Context c) {
        JSONObject cfg = Vault.load(c), two = null;
        SharedPreferences sp = Vault.prefs(c);
        String note = null;
        if (!cfg.optString("token").isEmpty()) {
            try {
                two = Net.file(cfg, "two.json", "bot2-live");
                Figures f = two != null ? Figures.two(two) : old(cfg);
                if (f != null) BalanceWidget.keep(c, f);
            } catch (Exception e) {
                note = "no connection, figures from " + new SimpleDateFormat("EEE HH:mm", Locale.UK).format(new Date(sp.getLong("w_at", 0)));
            }
        }
        BalanceWidget.draw(c, note);
        if (!sp.getBoolean("notif", false)) return;
        if (two != null) {
            messages(c, sp, two, cfg);
            alarm(c, sp, two);
            ahead(c, sp, two);
        }
        else if (note == null) try {
            run(c, sp, Net.file(cfg, "live_run.json", "live-view"));
        } catch (Exception ignored) {
            // offline: the next check tries again
        }
    }

    /** Until Bot 2.0 is switched on: the last report of the bot that runs once a day. */
    private static Figures old(JSONObject cfg) throws Exception {
        JSONObject last = Net.file(cfg, "state/last_run.json", null);
        boolean real = last != null && "live".equals(last.optString("mode"));
        JSONObject r = Net.file(cfg, "state/app_stocks_" + (real ? "live" : "paper") + ".json", null);
        long at = 0;
        try {
            at = java.time.OffsetDateTime.parse(r == null ? "" : r.optString("updated")).toInstant().toEpochMilli();
        } catch (Exception ignored) {
            // the widget then shows no time
        }
        return Figures.old(r, real, at);
    }

    /** What Bot 2.0 wrote for him: every trade, and once per stock that it is within 10% of its sale. Each message is shown once. */
    private static void messages(Context c, SharedPreferences sp, JSONObject two, JSONObject cfg) {
        long t = sp.getLong("msg_t", -1), id = sp.getLong("msg_id", 0);
        List<JSONObject> m = Figures.fresh(two, t, id);
        if (t < 0 && m.isEmpty()) sp.edit().putLong("msg_t", 0).apply();
        if (m.isEmpty()) return;
        JSONObject end = m.get(m.size() - 1);
        sp.edit().putLong("msg_t", end.optLong("t")).putLong("msg_id", end.optLong("id")).apply();
        if (t < 0) return;                                               // the first time only remembers where we are
        if (m.size() <= 3) {
            for (JSONObject x : m) {
                String text = x.optString("text"), s = Figures.symbol(text);
                show(c, 1000 + (int) (x.optLong("id") % 100000), Figures.title(text), text, new String[]{s == null ? "Open" : "Open " + s}, new String[]{s == null ? "live" : "stock:" + s});
            }
            return;
        }
        int b = 0, s = 0, n = 0;
        StringBuilder all = new StringBuilder();
        for (JSONObject x : m) {
            String text = x.optString("text");
            if (text.startsWith("Bought ")) b++;
            else if (text.startsWith("Sold ")) s++;
            else n++;
            all.append(text).append("\n");
        }
        if (m.size() >= two.optJSONArray("messages").length()) try {      // the list is full: older messages are no longer in it
            int[] k = Figures.count(Net.text(cfg, "trades/" + two.optString("mode") + "-" + java.time.Instant.ofEpochSecond(end.optLong("t")).toString().substring(0, 7) + ".jsonl", "bot2-live"), t);
            if (k[0] + k[1] > b + s) {
                all.append(k[0] + k[1] - b - s).append(" earlier ones: see the orders");
                b = k[0];
                s = k[1];
            }
        } catch (Exception ignored) {
            // then only the newest ones are counted
        }
        show(c, 3, b + " bought, " + s + " sold" + (n > 0 ? ", " + n + " more" : ""), all.toString().trim(), new String[]{"See the orders"}, new String[]{"orders"});
    }

    /** Once when the bot goes silent or reports a problem during the trading day, and once when it is back. */
    private static void alarm(Context c, SharedPreferences sp, JSONObject two) {
        String was = sp.getString("alarm", "");
        String[] a = Figures.next(was, two, System.currentTimeMillis());
        if (!a[0].equals(was)) sp.edit().putString("alarm", a[0]).apply();
        if (a[1] != null) show(c, 4, a[1], a[2], new String[]{"Open Engine"}, new String[]{"engine"});
    }

    /** What comes: results of a held company (once, from noon of the day before) and the end of the PC's GitHub code (14, 7, 3 and 1 days before). */
    private static void ahead(Context c, SharedPreferences sp, JSONObject two) {
        long now = System.currentTimeMillis(), days = Figures.codeDays(two, now);
        int step = Figures.codeStep(days);
        if (step != sp.getInt("code_step", 0)) {
            sp.edit().putInt("code_step", step).apply();
            if (step > 0) show(c, 5, days == 0 ? "The PC's GitHub code ends today" : "Renew the PC's GitHub code: " + days + (days == 1 ? " day" : " days") + " left", "Without it this app gets no news from the bot and its buttons stop working.", new String[]{"See how"}, new String[]{"renew"});
        }
        if (java.time.LocalTime.now().getHour() < 12 || now - sp.getLong("res_at", 0) < 3 * 3600000L) return;
        try {
            String s = Net.get("https://raw.githubusercontent.com/pampos34/trading-bot-app/data/results.json");
            sp.edit().putLong("res_at", now).apply();
            java.util.Set<String> told = new java.util.HashSet<>(sp.getStringSet("res_told", new java.util.HashSet<>())), keep = new java.util.HashSet<>();
            for (String[] x : Figures.results(two, s == null ? null : new JSONObject(s), now)) {
                keep.add(x[0]);
                String sym = x[0].split(" ")[0];
                if (!told.contains(x[0])) show(c, 200000 + (sym.hashCode() & 0xffff), x[1], x[2], new String[]{"Open " + sym}, new String[]{"stock:" + sym});
            }
            sp.edit().putStringSet("res_told", keep).apply();
        } catch (Exception ignored) {
            // no connection: the next check tries again
        }
    }

    private static void run(Context c, SharedPreferences sp, JSONObject r) {
        if (r == null || !r.optBoolean("done")) return;
        String id = r.optString("started"), seen = sp.getString("seen_run", null);
        if (id.equals(seen)) return;
        sp.edit().putString("seen_run", id).apply();
        if (seen == null || r.optBoolean("dry_run")) return;             // the first time only remembers where we are
        JSONArray o = r.optJSONArray("orders");
        int b = 0, s = 0;
        StringBuilder t = new StringBuilder();
        for (int i = 0; o != null && i < o.length(); i++) {
            JSONObject x = o.optJSONObject(i);
            if (x == null || x.optDouble("filled", 0) <= 0) continue;
            boolean buy = "buy".equals(x.optString("side"));
            if (buy) b++; else s++;
            t.append(String.format(Locale.US, "%s %s $%,.0f at $%,.2f\n", buy ? "Bought" : "Sold", x.optString("sym"), x.optDouble("filled") * x.optDouble("price"), x.optDouble("price")));
        }
        boolean ok = r.optBoolean("ok", true);
        JSONArray st = r.optJSONArray("steps");
        JSONObject end = st == null || st.length() == 0 ? null : st.optJSONObject(st.length() - 1);
        String title = !ok ? "The bot stopped" : b + s == 0 ? "The bot ran: no trades needed" : "The bot traded: " + b + " bought, " + s + " sold";
        if (!ok || b + s == 0) t.insert(0, (end == null ? "" : end.optString("detail")) + "\n");
        show(c, 1, title, t.toString().trim(), new String[]{"See the orders"}, new String[]{"orders"});
    }

    static void channel(Context c) {
        c.getSystemService(NotificationManager.class).createNotificationChannel(new NotificationChannel(CHANNEL, "Trades, sales that come close, and a silent bot", NotificationManager.IMPORTANCE_HIGH));
    }

    static void show(Context c, int id, String title, String text, String[] buttons, String[] views) {
        channel(c);
        Notification.Builder n = new Notification.Builder(c, CHANNEL).setSmallIcon(R.drawable.ic_note).setColor(0xFFFFA23A).setContentTitle(title)
                .setContentText(text.split("\n")[0]).setStyle(new Notification.BigTextStyle().bigText(text)).setAutoCancel(true)
                .setContentIntent(MainActivity.open(c, views[0], id * 10));
        for (int i = 0; i < buttons.length; i++)
            n.addAction(new Notification.Action.Builder(null, buttons[i], MainActivity.open(c, views[i], id * 10 + i + 1)).build());
        c.getSystemService(NotificationManager.class).notify(id, n.build());
    }
}
