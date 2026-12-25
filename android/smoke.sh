#!/usr/bin/env bash
# Runs the app on a virtual phone: it must start, show its page, survive its buttons, widget check and notification.
set -uo pipefail
cd "$(dirname "$0")"; mkdir -p shots
shot() { adb exec-out screencap -p > "shots/$1.png"; }
ok() { echo "OK: $1"; }
# taps the text on the screen (the N-th one if given)
tap() {
  rm -f shots/u.xml; adb shell rm -f /sdcard/u.xml
  adb shell uiautomator dump /sdcard/u.xml >/dev/null 2>&1; adb pull /sdcard/u.xml shots/u.xml >/dev/null 2>&1
  local xy; xy=$(python3 - "$1" "${2:-1}" "${BOTTOM:-2150}" <<'P'
import re, sys
import os
t = open('shots/u.xml', encoding='utf-8').read() if os.path.exists('shots/u.xml') else ''
m = [x for x in re.findall(r'(?:text|content-desc)="([^"]+)"[^>]*?bounds="\[(\d+),(\d+)\]\[(\d+),(\d+)\]"', t) if x[0].strip().lower().startswith(sys.argv[1].lower()) and int(x[4]) < int(sys.argv[3]) and int(x[4]) > int(x[2])]
n = int(sys.argv[2])
print(*((int(m[n - 1][1]) + int(m[n - 1][3])) // 2, (int(m[n - 1][2]) + int(m[n - 1][4])) // 2) if len(m) >= n else "", sep=" ")
P
)
  [ -n "$xy" ] && adb shell input tap $xy
}
find_tap() { for _ in 1 2 3 4 5; do tap "$1" "${2:-1}" && return 0; [ -n "${BOTTOM:-}" ] || adb shell input swipe 500 1600 500 900 300; sleep 1; done; echo "NOT FOUND: $1"; return 1; }
adb install -r build/tradebot.apk || exit 1
adb logcat -c
adb shell pm grant gr.tradebot.app android.permission.POST_NOTIFICATIONS
adb shell am start -W -n gr.tradebot.app/.MainActivity; sleep 15; shot 1_start
adb shell am start -n gr.tradebot.app/.MainActivity --es view set; sleep 3; shot 2_settings
adb shell am start -a android.intent.action.VIEW -d tradebot://import --es d eyJ0Yl90aGVtZSI6ImxpZ2h0In0= -n gr.tradebot.app/.MainActivity; sleep 3; shot 3_import
tap "Yes, copy" && ok "settings copied"; sleep 7; shot 4_after_import

adb shell locksettings set-pin 1111 >/dev/null
adb shell am start -n gr.tradebot.app/.MainActivity --es view set >/dev/null; sleep 2
find_tap "Messages"; sleep 2; find_tap "Try a message" && sleep 2 && adb shell cmd statusbar expand-notifications && sleep 2 && shot 5_notification
adb shell dumpsys notification --noredact | grep -q "Notifications work" && ok "notification shown"
adb shell cmd statusbar collapse; sleep 1
find_tap "Widget"; sleep 3; shot 6_widget_question; BOTTOM=2400 find_tap "Add to home screen"; sleep 4
adb shell input keyevent KEYCODE_HOME; sleep 3; adb shell input keyevent KEYCODE_HOME; sleep 3; shot 7_home_screen
adb shell dumpsys appwidget | grep -A40 "^Widgets:" | grep -q "gr.tradebot.app" && { ok "widget is on the home screen"; W=1; }
# invented figures, to see the widget the way he does
P=/data/data/gr.tradebot.app/shared_prefs/app.xml; adb root >/dev/null; sleep 3; adb wait-for-device; adb shell am force-stop gr.tradebot.app; adb shell cat $P > shots/p.xml
python3 - <<'PY'
t = open('shots/p.xml', encoding='utf-8').read()
new = ('<string name="w_total">$1,472.10</string><string name="w_today">+$14.35  +0.9%</string><string name="w_all">\u2212$31.21  \u22122.1%</string><string name="w_near">ALFA  1.4% to sale&#10;BRVO  7.1% to sale&#10;CHRL  12.5% to sale</string>'
       '<int name="w_t" value="1" /><int name="w_a" value="-1" /><boolean name="w_real" value="true" /><long name="w_at" value="1798700000000" />')
open('shots/p.xml', 'w', encoding='utf-8').write(t.replace('</map>', new + '</map>'))
PY
adb push shots/p.xml /data/local/tmp/p.xml >/dev/null; adb shell "cat /data/local/tmp/p.xml > $P"; rm -f shots/p.xml
adb shell am broadcast -f 32 -a gr.tradebot.app.REFRESH -n gr.tradebot.app/.BalanceWidget >/dev/null; sleep 5
# the launcher puts a new widget on the next page when the first has no room
adb shell input swipe 950 1000 100 1000 250; sleep 3; shot 7_widget_figures
adb shell uiautomator dump /sdcard/w.xml >/dev/null; for t in '1,472.10' '14.35' '31.21' 'ALFA' 'CHRL'; do adb shell cat /sdcard/w.xml | grep -qF "$t" && ok "the widget shows $t" || echo "NOT FOUND ON THE WIDGET: $t"; done
adb shell input keyevent KEYCODE_HOME; sleep 2
adb shell am start -n gr.tradebot.app/.MainActivity --es view set >/dev/null; sleep 5; find_tap "Widget It is on" && ok "the settings know the widget"
for i in 1 2 3; do adb shell input swipe 500 700 500 1700 200; done; sleep 1
find_tap "Lock"; sleep 3; shot 8_lock_question; adb shell input text 1111; adb shell input keyevent 66; sleep 3; shot 9_lock_on
adb shell am force-stop gr.tradebot.app; adb shell am start -n gr.tradebot.app/.MainActivity >/dev/null; sleep 5; shot 10_locked
adb shell input text 1111; adb shell input keyevent 66; sleep 8; shot 11_unlocked
sleep 5; adb shell dumpsys jobscheduler gr.tradebot.app | grep -E "JOB #.*gr.tradebot" | sort -u | head; adb shell dumpsys jobscheduler gr.tradebot.app | grep -E "JOB #.*/2" | grep -q tradebot && { ok "the 15-minute check is planned"; J=1; }
adb shell dumpsys jobscheduler | grep -c "gr.tradebot.app" 
adb shell dumpsys alarm | grep -m2 "gr.tradebot.app"
adb shell input keyevent KEYCODE_HOME; sleep 1; adb shell am start -n gr.tradebot.app/.MainActivity; sleep 3; shot 5_back
adb logcat -d | grep -E "AndroidRuntime|gr.tradebot|chromium.*(Error|error)" | tail -40 | tee shots/log.txt
[ "${W:-0}${J:-0}" = 11 ] || { echo "WIDGET OR CHECK MISSING"; exit 1; }
adb shell pidof gr.tradebot.app || { echo "APP IS NOT RUNNING"; exit 1; }
! grep -q "FATAL EXCEPTION" shots/log.txt
