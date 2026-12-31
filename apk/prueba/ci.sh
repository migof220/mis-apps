A=$1; K='NADA'; [ $A = 31 ] && K='TOCADO .*TAREA.*'; P=ch.migof.rutina; mal=0
sh(){ adb shell "$@" 2>/dev/null | tr -d '\r'; }
ok(){ if [ "$1" = 1 ]; then echo "OK    $2"; else echo "FALLO $2"; mal=$((mal+1)); fi; }
lista(){ adb shell "am broadcast -n $P/.Prueba --es l \"$1\" --es v \"${2:-[]}\"" >/dev/null; sleep 2; }
it(){ echo "{'id':'$1','d':'$2','h':'$3','x':'$4'}"; }
nots(){ sh dumpsys notification --noredact | sed -n '/Notification List/,/^  $/p' | grep -c "android.title=.*$1"; }
hayn(){ sh dumpsys notification --noredact | awk '/NotificationRecord\(/{n=0} /pkg=ch.migof.rutina/{n=1} n&&/android.title=/{print}' | grep -c "($1)"; }
alarmas(){ sh dumpsys alarm | awk '/^  Past-due|Top Alarms|Alarm Stats|App Alarm history/{exit} {print}' | grep -c "tag=.*AVISO"; }
esp(){ for i in $(seq 1 $2); do [ "$(hayn "$1")" -gt 0 ] && return 0; sleep 1; done; return 1; }
dh(){ sh "date -d @$1 +'%Y-%m-%d %H:%M'"; }
ya(){ sh date +%s; }
# el siguiente minuto en punto con al menos $1 segundos por delante
prox(){ local n=$(( $(ya) + $1 )); echo $(( (n/60+1)*60 )); }
borra(){ sh service call notification 1 >/dev/null; }
tz(){ sh cmd alarm set-timezone $1 >/dev/null; sh service call alarm 3 s16 $1 >/dev/null; sleep 2; echo "zona: $(sh getprop persist.sys.timezone) $(sh date +%Z)"; }
adb root; sleep 3; adb wait-for-device; sh settings put global auto_time 0; sh settings put global auto_time_zone 0; tz Europe/Zurich; sh settings put secure immersive_mode_confirmations confirmed
adb install -r -g prueba.apk; adb logcat -c
sh am start -W -n $P/.MainActivity >/dev/null; for i in $(seq 1 40); do adb logcat -d | grep -q PUENTE && break; sleep 2; done; adb logcat -d | grep -iE "chromium|Capacitor" | grep -iE "error|console" | tail -5 | cut -c1-250; adb logcat -d | grep -o "PUENTE.*\|TOQUE\[[^]]*\]" | head -3
ok "$(adb logcat -d | grep -c 'PUENTE {\"perm\":true' | sed 's/[1-9].*/1/')" "puente: la web manda la lista y contesta"
echo "exacta: $(adb logcat -d | grep -o 'exacta":[a-z]*' | head -1)"
# 1 app abierta
t=$(prox 8); set -- $(dh $t); lista "[$(it a $1 $2 Abierta),$(it p $1 00:01 Pasada)]"; echo "alarmas puestas: $(alarmas)"
esp Abierta 90 && ok 1 "suena con la app abierta (a los $(( $(ya) - t )) s)" || ok 0 "suena con la app abierta"
ok "$([ "$(hayn Pasada)" = 0 ] && echo 1)" "la hora pasada no suena"
sh dumpsys notification --noredact | grep -m2 -E "mImportance=|mSound=" ; sh dumpsys notification --noredact | grep -A3 "NotificationChannel{mId='avisos'" | grep -oE "mImportance=[0-9]|mSound=[^,]*|mVibrationEnabled=[a-z]*" | head -3
# marcada: el que está a la vista se va
lista "[]" "[]"; ok "$([ "$(hayn Abierta)" = 0 ] && echo 1)" "al marcarla se quita el aviso que está a la vista"
ok "$([ "$(alarmas)" = 0 ] && echo 1)" "sin avisos no queda alarma"
# 2 cambiar: solo la nueva, una vez
t=$(prox 8); set -- $(dh $t); set -- $1 $2 $(dh $((t+60))); lista "[$(it b $1 $2 Vieja)]"; lista "[$(it b $3 $4 Cambiada)]"; ok "$([ "$(alarmas)" = 1 ] && echo 1)" "una sola alarma al cambiarla ($(alarmas))"
esp Cambiada 150 && ok 1 "suena la cambiada" || ok 0 "suena la cambiada"; ok "$([ "$(hayn Vieja)" = 0 ] && echo 1)" "no suena la vieja"
# 3 app cerrada, y dos seguidas de una serie
t=$(prox 20); set -- $(dh $t) $(dh $((t+60))); lista "[$(it s $1 $2 Primera),$(it s~2 $3 $4 Segunda),$(it c $1 $2 Cerrada)]"; sh input keyevent HOME; sleep 2; sh am kill $P; sleep 1; echo "proceso: [$(sh pidof $P)]"
esp Cerrada 90 && ok 1 "suena con la app cerrada" || ok 0 "suena con la app cerrada"; ok "$([ "$(hayn Primera)" = 1 ] && echo 1)" "dos a la misma hora, las dos"
esp Segunda 90 && ok 1 "después suena la siguiente de la serie" || ok 0 "siguiente de la serie"; sleep 3; ok "$([ "$(hayn Primera)" = 0 ] && echo 1)" "la nueva sustituye a la anterior de la serie"
# 4 tocar
toca(){ sh cmd statusbar expand-notifications; sleep 3; sh uiautomator dump /sdcard/u.xml >/dev/null; b=$(sh cat /sdcard/u.xml | grep -o "text=\"$1\"[^>]*bounds=\"[^\"]*\"" | head -1 | grep -o '\[[0-9,]*\]\[[0-9,]*\]'); set -- $(echo "$b" | tr '[],' '   '); [ -z "$4" ] && { echo "no encuentro el aviso: $(sh cat /sdcard/u.xml | grep -o 'text="[^"]\+"' | tr '\n' ' ' | cut -c1-600)"; return; }; echo "toco en $*"; sh input tap $(( ($1+$3)/2 )) $(( ($2+$4)/2 )); sleep ${W:-12}; }
sh am kill $P; adb logcat -c; toca Cerrada; ok "$(adb logcat -d | grep -c "$K c\$\|TOQUE\[c\]" | sed 's/[1-9].*/1/')" "tocarlo con la app cerrada abre esa tarea"; adb logcat -d | grep -o "TOQUE\[[^]]*\]\|TOCADO.*"
adb logcat -c; W=4 toca Segunda; ok "$(adb logcat -d | grep -c "$K s~2\$\|TOQUE\[s~2\]" | sed 's/[1-9].*/1/')" "tocarlo con la app abierta abre esa tarea"; adb logcat -d | grep -o "TOQUE\[[^]]*\]\|TOCADO.*"
adb logcat -c; sh input keyevent HOME; sleep 1; sh am start -n $P/.MainActivity >/dev/null; sleep 3; ok "$([ "$(adb logcat -d | grep -c 'TOQUE\[[a-z]')" = 0 ] && echo 1)" "al volver a entrar no la abre otra vez"
# 5 reiniciar
t=$(prox 240); set -- $(dh $t); q=$(prox 5); set -- $1 $2 $(dh $q); lista "[$(it r $1 $2 Reinicio),$(it u $3 $4 Apagado)]"; adb reboot; sleep 25; adb wait-for-device; for i in $(seq 1 90); do [ "$(sh getprop sys.boot_completed)" = 1 ] && break; sleep 2; done; sleep 5; sh input keyevent 82; adb root >/dev/null; sleep 3; adb wait-for-device; echo "zona al encender: $(sh getprop persist.sys.timezone)"; tz Europe/Zurich; echo "encendido a falta de $(( t - $(ya) )) s"
esp Reinicio 300 && ok 1 "suena después de reiniciar, sin abrir la app" || { ok 0 "suena después de reiniciar"; sh dumpsys alarm | grep -m5 rutina; }; ok "$([ "$(hayn Apagado)" = 0 ] && echo 1)" "lo que pasó con el móvil apagado no suena"
# 6 cambio de hora de marzo
adb logcat -c; adb shell "am broadcast -n $P/.Prueba --es c 2027-03-28 --es h 09:00" >/dev/null; adb shell "am broadcast -n $P/.Prueba --es c 2027-03-28 --es h 02:30" >/dev/null; sleep 2; C=$(adb logcat -d | grep -o "CUANDO [0-9]*" | tr '\n' ' '); echo "$C"; ok "$([ "$C" = 'CUANDO 1806217200000 CUANDO 1806197400000 ' ] && echo 1)" "28/03/2027: las 9:00 son las 9:00 de verano y las 02:30 no se pierden"
sh cmd alarm set-time 1806130800000; sleep 3; echo "fecha: $(sh date)"; lista "[$(it m 2027-03-28 09:00 Marzo)]"; sh cmd alarm set-time 1806217175000; sleep 2; echo "fecha: $(sh date)"; esp Marzo 60 && ok 1 "suena el 28/03 a las $(sh date +%H:%M)" || ok 0 "suena el 28/03"
# 7 permisos
if [ $A = 31 ]; then sh appops set $P SCHEDULE_EXACT_ALARM deny; sleep 2; adb logcat -c; t=$(prox 30); set -- $(dh $t); lista "[$(it n $1 $2 Normal)]"; adb logcat -d | grep -o "exacta=[a-z]*"; ok "$(alarmas)" "sin permiso de exacta pone la normal"; esp Normal 400 && ok 1 "la normal suena a los $(( $(ya) - t )) s" || echo "la normal no ha sonado en 400 s"
else sh pm revoke $P android.permission.POST_NOTIFICATIONS; sleep 2; adb logcat -c; t=$(prox 8); set -- $(dh $t); lista "[$(it n $1 $2 Muda)]"; sleep 75; ok "$([ "$(hayn Muda)" = 0 ] && echo 1)" "sin permiso de notificaciones, no sale"; ok "$([ "$(adb logcat -d | grep -c 'FATAL EXCEPTION')" = 0 ] && echo 1)" "y no falla"; fi
echo "FALLOS $mal"
