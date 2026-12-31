package gr.tradebot.app;

import org.json.JSONArray;
import org.json.JSONObject;

import java.util.ArrayList;
import java.util.List;
import java.util.Locale;

/** The same sums as in the app, from the bot's own record: money now, today and all time without deposits, and the stocks closest to a sale.
 *  Nothing here needs Android, so it can be tested on any computer. */
final class Figures {
    double total, today, base, put;
    boolean hasToday, real;
    long at;                                                              // milliseconds
    final List<String[]> near = new ArrayList<>();                        // {"ALFA", "13.1% to sale"}, the closest first

    double all() {
        return total - put;
    }

    static double pct(double v, double of) {
        return of > 0 ? v / of * 100 : 0;
    }

    static String money(double v, boolean sign) {
        double c = Math.round(v * 100) / 100.0;
        return (c < 0 ? "\u2212" : sign && c > 0 ? "+" : "") + String.format(Locale.US, "$%,.2f", Math.abs(c));
    }

    static String change(double v, double of) {
        double p = Math.round(pct(v, of) * 10) / 10.0;
        return money(v, true) + "  " + (p < 0 ? "\u2212" : p > 0 ? "+" : "") + String.format(Locale.US, "%.1f%%", Math.abs(p));
    }

    private static double worth(JSONArray h) {
        double v = 0;
        for (int i = 0; h != null && i < h.length(); i++) v += h.optJSONObject(i).optDouble("qty") * h.optJSONObject(i).optDouble("price");
        return v;
    }

    /** Bot 2.0's record (two.json). A day counts from the last finished day; money that came in since then is not a profit. */
    static Figures two(JSONObject r) {
        JSONObject a = r == null ? null : r.optJSONObject("account");
        if (a == null || !(a.optDouble("equity", 0) > 0)) return null;
        Figures f = new Figures();
        double books = 0, cash = a.optDouble("cash");
        for (int i = 0; r.optJSONArray("strategies") != null && i < r.optJSONArray("strategies").length(); i++) books += r.optJSONArray("strategies").optJSONObject(i).optDouble("cash", 0);
        if (Math.abs(books - cash) > .02) cash = books;                   // the books know a sale a moment before Alpaca's cash is asked again
        f.total = cash + worth(r.optJSONArray("old"));                    // like the app: cash and every stock at its price
        for (int i = 0; r.optJSONArray("strategies") != null && i < r.optJSONArray("strategies").length(); i++) f.total += worth(r.optJSONArray("strategies").optJSONObject(i).optJSONArray("hold"));
        if (!(f.total > 0)) f.total = a.optDouble("equity");      // a stock without a price: Alpaca's own total
        f.real = "live".equals(r.optString("mode"));
        f.at = r.optLong("t") * 1000;
        String day = r.optString("day"), last = "";
        JSONArray D = r.optJSONArray("days"), F = r.optJSONArray("flows"), S = r.optJSONArray("strategies");
        for (int i = 0; D != null && i < D.length(); i++) {
            JSONObject d = D.optJSONObject(i);
            // after the close: the official closing value of the day, as at Alpaca and in the app; the last trades of the small free source can differ by some cents
            if (d != null && d.optString("day").equals(day) && d.optBoolean("official") && d.optDouble("equity", 0) > 0 && d.has("cash")) f.total = d.optDouble("equity") + cash - d.optDouble("cash");
            if (d == null || d.optString("day").compareTo(day) >= 0 || d.optString("day").compareTo(last) <= 0 || !(d.optDouble("equity", 0) > 0)) continue;
            last = d.optString("day");
            f.base = d.optDouble("equity");
        }
        for (int i = 0; F != null && i < F.length(); i++) {
            JSONObject x = F.optJSONObject(i);
            if (x == null || !x.optBoolean("money")) continue;
            f.put += x.optDouble("usd", 0);
            if (x.optString("date").compareTo(last) > 0) f.base += x.optDouble("usd", 0);
        }
        f.today = f.total - f.base;
        f.hasToday = f.base > 0;
        List<Object[]> n = new ArrayList<>();
        for (int i = 0; S != null && i < S.length(); i++) {
            JSONArray H = S.optJSONObject(i).optJSONArray("hold");
            for (int k = 0; H != null && k < H.length(); k++) {
                JSONObject h = H.optJSONObject(k), e = h == null ? null : h.optJSONObject("exit");
                if (e != null && !e.isNull("away_pct")) n.add(new Object[]{h.optString("sym"), Math.max(0, e.optDouble("away_pct"))});
            }
        }
        n.sort((x, y) -> Double.compare((Double) x[1], (Double) y[1]));
        for (Object[] x : n) {
            if (f.near.size() == 3) break;
            boolean twice = false;
            for (String[] y : f.near) twice |= y[0].equals(x[0]);
            if (!twice) f.near.add(new String[]{(String) x[0], (Double) x[1] > 0 ? String.format(Locale.US, "%.1f%% to sale", (Double) x[1]) : "selling"});
        }
        return f;
    }

    /** Today's bot (one run a day), until Bot 2.0 is switched on: the figures of its last report. */
    static Figures old(JSONObject r, boolean real, long at) {
        JSONObject a = r == null ? null : r.optJSONObject("account");
        if (a == null || !(a.optDouble("equity", 0) > 0)) return null;
        Figures f = new Figures();
        f.total = a.optDouble("equity");
        f.real = real;
        f.at = at;
        JSONArray F = r.optJSONArray("flows");
        for (int i = 0; F != null && i < F.length(); i++) f.put += F.optJSONObject(i).optDouble("amount", 0);
        return f;
    }

    /** A short title for one of the bot's sentences: "Sold ALFA: profit $2.00 (+10.0%)". */
    static String title(String t) {
        int res = t.indexOf("): "), at = t.indexOf(" at $"), par = t.indexOf(" (");
        String[] w = t.split(" ");
        if (t.startsWith("Sold ") && res > 0 && w.length > 1) return w[0] + " " + w[1] + ": " + t.substring(res + 3);
        if ((t.startsWith("Bought ") || t.startsWith("Sold ")) && at > 0) return t.substring(0, at);
        if (t.contains("away from its sale") && par > 0) return t.substring(0, par);
        return t.contains(":") ? t.substring(0, t.indexOf(":")) : "Helios";
    }

    /** The stock a sentence is about, or null. */
    static String symbol(String t) {
        String[] w = t.split(" ");
        String s = w.length > 1 && (w[0].equals("Bought") || w[0].equals("Sold")) ? w[1] : t.contains("away from its sale") ? w[0] : "";
        return s.matches("[A-Z][A-Z0-9.]{0,9}") ? s : null;
    }

    /** The messages after (t, id), oldest first. The bot's clock decides; the number decides within one second. */
    static List<JSONObject> fresh(JSONObject r, long t, long id) {
        List<JSONObject> out = new ArrayList<>();
        JSONArray m = r == null ? null : r.optJSONArray("messages");
        for (int i = 0; m != null && i < m.length(); i++) {
            JSONObject x = m.optJSONObject(i);
            if (x != null && (x.optLong("t") > t || x.optLong("t") == t && x.optLong("id") > id)) out.add(x);
        }
        out.sort((x, y) -> x.optLong("t") != y.optLong("t") ? Long.compare(x.optLong("t"), y.optLong("t")) : Long.compare(x.optLong("id"), y.optLong("id")));
        return out;
    }

    /** {bought, sold} after a moment, from the file of all trades: at the opening there are more than the bot's list of messages can hold. */
    static int[] count(String lines, long after) {
        int[] n = {0, 0};
        for (String l : (lines == null ? "" : lines).split("\n")) {
            try {
                JSONObject x = new JSONObject(l);
                if (x.optDouble("qty", 0) > 0 && x.optDouble("end", 0) > after) n["buy".equals(x.optString("side")) ? 0 : 1]++;
            } catch (Exception ignored) {
                // an empty or half written line
            }
        }
        return n;
    }

    // days on which the exchange in New York is closed, and those on which it closes at 13:00
    private static final String FREE = "2027-01-01 2027-01-18 2027-02-15 2027-03-26 2027-05-31 2027-06-18 2027-07-05 2027-09-06 2027-11-25 2027-12-24 2028-01-17 2028-02-21 2028-04-14 2028-05-29 2028-06-19 2028-07-04 2028-09-04 2028-11-23 2028-12-25",
            HALF = "2027-11-26 2028-07-03 2028-11-24";
    static final int EARLY = 8 * 60 + 45, SILENT = 20 * 60;               // from 45 minutes before the opening; seconds without a sign (after a break that GitHub asks for, the bot writes again within 15 minutes)

    static boolean hours(long now) {
        java.time.ZonedDateTime t = java.time.Instant.ofEpochMilli(now).atZone(java.time.ZoneId.of("America/New_York"));
        String day = t.toLocalDate().toString();
        int m = t.getHour() * 60 + t.getMinute();
        return t.getDayOfWeek().getValue() < 6 && !FREE.contains(day) && m >= EARLY && m < (HALF.contains(day) ? 13 : 16) * 60;
    }

    /** {what to remember, title, text}: once when something is wrong and once when it is well again; title null = nothing to tell. A problem that the bot itself
     *  reports is often gone after a few seconds, so it is told only if the next look sees it too. */
    static String[] next(String was, JSONObject r, long now) {
        String[] a = alarm(r, now);
        String kind = a == null ? "" : a[0];
        if (kind.equals("trouble") && !was.equals("trouble") && !was.equals("maybe")) return new String[]{was.isEmpty() ? "maybe" : was, null, null};
        if (kind.equals(was)) return new String[]{was, null, null};
        if (a != null) return new String[]{kind, a[1], a[2]};
        return !was.equals("maybe") && hours(now) ? new String[]{"", "The bot is back", "It works again."} : new String[]{"", null, null};
    }

    /** What he must know at once: {kind, title, text}, or null if all is well or the exchange is closed. */
    static String[] alarm(JSONObject r, long now) {
        if (r == null || !hours(now)) return null;
        String want = r.optString("want", r.optString("mode"));
        if ("off".equals(want)) return null;                              // he switched it off himself
        if (now / 1000 - r.optLong("t") > SILENT)
            return new String[]{"silent", "No sign of life from the bot", "The last one was on " + java.time.Instant.ofEpochSecond(r.optLong("t")).atZone(java.time.ZoneId.systemDefault()).format(java.time.format.DateTimeFormatter.ofPattern("EEE HH:mm", Locale.UK))
                    + ". Is the test PC awake, online and signed in to Windows? If not, nothing is bought or sold."};
        if ("off".equals(r.optString("mode"))) return new String[]{"off", "The bot does not trade", r.isNull("why") || r.optString("why").isEmpty() ? "It could not start." : r.optString("why")};
        if (!r.isNull("trouble") && !r.optString("trouble").isEmpty()) return new String[]{"trouble", "The bot reports a problem", r.optString("trouble")};
        return null;
    }

    private static boolean trading(java.time.LocalDate d) {
        return d.getDayOfWeek().getValue() < 6 && !FREE.contains(d.toString());
    }

    /** Held companies that publish their results today or on the next trading day: {"FIVE 2027-01-07", "FIVE: company results tomorrow", text}. cal = results.json. */
    static List<String[]> results(JSONObject r, JSONObject cal, long now) {
        List<String[]> out = new ArrayList<>();
        JSONObject days = cal == null ? null : cal.optJSONObject("days"), when = cal == null ? null : cal.optJSONObject("when");
        java.util.TreeSet<String> held = new java.util.TreeSet<>();
        JSONArray S = r == null ? null : r.optJSONArray("strategies");
        for (int i = 0; S != null && i < S.length(); i++) {
            JSONArray H = S.optJSONObject(i).optJSONArray("hold");
            for (int k = 0; H != null && k < H.length(); k++) held.add(H.optJSONObject(k).optString("sym"));
        }
        if (days == null || held.isEmpty()) return out;
        java.time.LocalDate today = java.time.Instant.ofEpochMilli(now).atZone(java.time.ZoneId.of("America/New_York")).toLocalDate(), next = today.plusDays(1);
        while (!trading(next)) next = next.plusDays(1);
        for (java.time.LocalDate d : new java.time.LocalDate[]{today, next}) {
            JSONArray L = days.optJSONArray(d.toString());
            JSONObject W = when == null ? null : when.optJSONObject(d.toString());
            for (int i = 0; L != null && i < L.length(); i++) {
                String s = L.optString(i), w = W == null ? "" : W.optString(s);
                if (!held.contains(s) || d.equals(today) && w.equals("pre")) continue;
                String on = d.equals(today) ? "today" : d.equals(today.plusDays(1)) ? "tomorrow" : "on " + d.format(java.time.format.DateTimeFormatter.ofPattern("EEEE", Locale.UK));
                out.add(new String[]{s + " " + d, s + ": company results " + on, (w.equals("pre") ? "Before the opening. " : w.equals("after") ? "After the close. " : "") + "The price can move sharply. The bot keeps to its rules."});
            }
        }
        return out;
    }

    /** The days until the PC's GitHub code ends, or -1 if it is not known. */
    static long codeDays(JSONObject r, long now) {
        JSONArray H = r == null ? null : r.optJSONArray("health");
        for (int i = 0; H != null && i < H.length(); i++) {
            JSONObject h = H.optJSONObject(i);
            if (h == null || !"key".equals(h.optString("k"))) continue;
            java.util.regex.Matcher m = java.util.regex.Pattern.compile("until (\\d{1,2} \\w+ \\d{4})").matcher(h.optString("text"));
            if (m.find()) try {
                java.time.LocalDate d = java.time.LocalDate.parse(m.group(1), java.time.format.DateTimeFormatter.ofPattern("d MMMM yyyy", Locale.ENGLISH));
                return Math.max(0, java.time.temporal.ChronoUnit.DAYS.between(java.time.Instant.ofEpochMilli(now).atZone(java.time.ZoneOffset.UTC).toLocalDate(), d));
            } catch (Exception ignored) {
                // written in another way: the app itself still shows it
            }
        }
        return -1;
    }

    /** Which reminder is due: 14, 7, 3 or 1 days before the end, 0 = none. */
    static int codeStep(long days) {
        return days < 0 || days > 14 ? 0 : days <= 1 ? 1 : days <= 3 ? 3 : days <= 7 ? 7 : 14;
    }

    private Figures() { }
}
