#!/bin/bash
# Prueba en emulador Android 10: la grabación aguanta el botón de apagar y salir de la app
P=ch.migof.grabadora; F=0
ADB=$(command -v adb); adb(){ timeout 60 "$ADB" "$@"; local r=$?; [ $r = 124 ] || return $r; echo "adb atascado: $*" >&2; "$ADB" kill-server; sleep 3; timeout 60 "$ADB" "$@"; }   # el emulador a veces deja de contestar: se reconecta
ok(){ if eval "$2"; then echo "$(date +%T) OK    $1"; else echo "$(date +%T) FALLO $1"; F=1; fi; }
txt(){ adb shell uiautomator dump /sdcard/u.xml >/dev/null 2>&1; adb shell cat /sdcard/u.xml | grep -o 'text="[^"]*"' | tr '\n' ' '; }
size(){ adb shell run-as $P sh -c "'cat files/rec/*/*.part files/rec/*/*.aac 2>/dev/null | wc -c'" | tr -d '\r '; }
wake(){ adb shell dumpsys power | grep -m1 mWakefulness= | tr -d '\r '; }
dt(){ adb shell "input tap 300 300 & sleep 0.12; input tap 300 300"; }
micr(){ adb shell dumpsys audio | grep -A12 -i "RecordActivityMonitor" | grep -c "$P\|src:VOICE" ; }
adb install -r -g prueba1.apk
adb shell run-as $P mkdir -p shared_prefs
echo '<?xml version="1.0" encoding="utf-8" standalone="yes" ?><map><string name="token">prueba</string></map>' | adb shell run-as $P sh -c "'cat > shared_prefs/grab.xml'"
adb logcat -c
adb shell am start -W -n $P/.MainActivity; sleep 4
ok "arranca sin grabar" '! txt | grep -q Transcribing'
mov(){ adb emu sensor set acceleration $1 >/dev/null; }
mov 3:6:7; sleep 2; mov 0:0:9.8; sleep 9
ok "posada boca arriba no empieza sola" '! txt | grep -q Transcribing'
for i in 1 2 3; do dt; sleep 3; txt | grep -q Transcribing && break; done
ok "doble toque: pone Transcribing" 'txt | grep -q Transcribing'
A=$(size); sleep 10; B=$(size); echo "bytes $A -> $B"; adb shell uiautomator dump /sdcard/u.xml >/dev/null 2>&1; echo "sitio: $(adb shell wm size | tr -d "\r") $(adb shell cat /sdcard/u.xml | grep -o 'text="Transcribing"[^>]*' | grep -o "bounds=.*")"
ok "graba" '[ "$B" -gt "$A" ]'
T0=$(date +%s)
echo "sensor: $(adb emu sensor get acceleration | head -1)"
for i in $(seq 1 12); do mov 0:9.8:0; sleep 0.4; mov 6:3:7; sleep 0.4; done     # en la mano, andando
mov 0:0:-9.8; sleep 4; mov 0:9.8:0; sleep 7                                    # boca abajo y de pie
A=$(size); sleep 8; B=$(size); echo "bytes $A -> $B"; ok "andar, boca abajo y de pie: sigue grabando" '[ "$B" -gt "$A" ] && txt | grep -q Transcribing'
adb shell input keyevent KEYCODE_POWER; sleep 0.2; echo "tras el botón: $(wake)"; sleep 6
ok "la pantalla se vuelve a encender" 'wake | grep -q Awake'
ok "con el reloj y Transcribing a la vista" 'txt | grep -q Transcribing'
A=$(size); sleep 8; B=$(size); echo "bytes $A -> $B"; ok "sigue grabando tras bloquear" '[ "$B" -gt "$A" ]'
adb shell input keyevent KEYCODE_POWER; sleep 6; adb shell input keyevent KEYCODE_POWER; sleep 6
ok "aguanta dos bloqueos más" 'wake | grep -q Awake'
adb shell am start -a android.settings.SETTINGS >/dev/null; sleep 12
A=$(size); sleep 10; B=$(size); echo "bytes $A -> $B"; ok "sigue grabando con otra app delante" '[ "$B" -gt "$A" ]'
ok "aviso Transcribing en las notificaciones" 'adb shell dumpsys notification --noredact | grep -q "Transcribing"'
adb shell input keyevent KEYCODE_POWER; sleep 7
ok "otra app + bloqueo: pantalla encendida" 'wake | grep -q Awake'
A=$(size); sleep 8; B=$(size); ok "otra app + bloqueo: sigue grabando" '[ "$B" -gt "$A" ]'
adb shell am start -W -n $P/.MainActivity >/dev/null; sleep 3
ok "al volver sigue Transcribing" 'txt | grep -q Transcribing'
D=$(adb shell run-as $P ls files/rec | tr -d '\r' | head -1)
# con PIN en la tablet, parar lo pide
crece(){ local a=$(size); sleep 6; [ "$(size)" -gt "$a" ]; }
adb shell locksettings set-pin 4826
dt; sleep 3; echo "pide: $(txt)"; ok "PIN: el doble toque lo pide" 'txt | grep -q "text=.PIN."'
ok "PIN: mientras lo pide sigue grabando" crece
adb shell input text 1111; adb shell input keyevent 66; sleep 2; ok "PIN malo: sigue grabando" crece
sleep 10; ok "PIN: si nadie lo pone vuelve el reloj solo" 'txt | grep -q Transcribing'
for k in 1 2 3 4 5 6; do dt; sleep 1; adb shell input tap 500 500; adb shell input tap 700 600; done; ok "toques de niño: sigue grabando" crece
sleep 18; adb shell input keyevent KEYCODE_POWER; sleep 7
ok "bloqueada con PIN: reloj y Transcribing" 'wake | grep -q Awake && txt | grep -q Transcribing'
dt; sleep 3; echo "bloqueada pide: $(txt)"; ok "bloqueada: el doble toque pide el PIN" 'txt | grep -q PQRS'
ok "bloqueada: sigue grabando" crece
sleep 16; echo "a los 25 s: $(wake) $(txt)"; ok "bloqueada: si nadie lo pone vuelve el reloj" 'txt | grep -q Transcribing'
dt; sleep 3; adb shell input text 4826; adb shell input keyevent 66; sleep 4
echo "tras el PIN: $(txt)"; ok "bloqueada: con el PIN bueno para" '! adb shell dumpsys activity services $P | grep -q KeepService'
adb shell am start -W -n $P/.MainActivity >/dev/null; sleep 3
dt; sleep 3; ok "vuelve a encender sin PIN" 'txt | grep -q Transcribing'
dt; sleep 3; adb shell input text 4826; adb shell input keyevent 66; sleep 4
ok "desbloqueada: con el PIN bueno para" '! adb shell dumpsys activity services $P | grep -q KeepService'
adb shell locksettings clear --old 4826
dt; sleep 3; ok "sin PIN en la tablet: enciende" 'txt | grep -q Transcribing'
for i in 1 2 3; do dt; sleep 3; txt | grep -q Transcribing || break; done
ok "doble toque: para" '! txt | grep -q Transcribing'
mov 3:6:7; sleep 6; mov 0:0:9.8; sleep 8
ok "posada en otra mesa sigue parada" '! txt | grep -q Transcribing'
T1=$(date +%s)
ok "se quita el aviso" '! adb shell dumpsys activity services $P | grep -q KeepService'
adb shell run-as $P ls -lR files/rec
ok "tres reuniones, ni una más" '[ "$(adb shell run-as $P ls files/rec | wc -l)" = 3 ]'
adb exec-out run-as $P cat files/rec/$D/0000.aac > a.aac; adb shell run-as $P cat files/rec/$D/end; echo; adb shell run-as $P cat files/rec/$D/0000.idx
S=$(ffmpeg -i a.aac -f null - 2>&1 | grep -o 'time=[0-9:.]*' | tail -1); echo "audio $S; reloj desde el primer bloqueo: $((T1-T0)) s"
# actualizar: la copia de prueba es la versión 1, así que tiene que descargar la publicada
adb shell appops set $P REQUEST_INSTALL_PACKAGES allow
adb shell input swipe 300 300 300 300 1200; sleep 1.5
echo "panel: $(txt)"; ok "mantener pulsado: Buscar actualización" 'txt | grep -q "Buscar actualización"'
adb shell uiautomator dump /sdcard/u.xml >/dev/null 2>&1
read X Y < <(adb shell cat /sdcard/u.xml | grep -o 'text="Buscar[^>]*bounds="[^"]*"' | grep -o 'bounds=.*' | grep -oE '[0-9]+' | paste -sd' ' | awk '{print int(($1+$3)/2), int(($2+$4)/2)}')
adb shell input tap $X $Y; sleep 12
echo "tras pulsar: $(txt)"; ok "descarga y llega al instalador" 'adb logcat -d | grep -q "grab.*install -1"'
# la noche: a las 0:00 se pausa y a las 8:00 sigue sola, solo si estaba grabando
adb shell am force-stop com.android.packageinstaller; adb shell am force-stop com.google.android.packageinstaller; adb shell input keyevent 4
adb root; sleep 4; adb wait-for-device; adb shell settings put global auto_time 0;
hora(){ adb shell "date $1 >/dev/null; am broadcast -a android.intent.action.TIME_SET >/dev/null"; }
para(){ for i in 1 2 3; do dt; sleep 3; txt | grep -q Transcribing || break; done; }
hora 011023502027.00; adb shell am start -W -n $P/.MainActivity >/dev/null; sleep 3
txt | grep -q Transcribing || dt; sleep 4; ok "noche: grabando a las 23:50" 'txt | grep -q Transcribing'
hora 011023592027.50; sleep 25; echo "noche: $(adb shell date) $(txt)"
ok "noche: pasada medianoche se para" '! adb shell dumpsys activity services $P | grep -q KeepService'
ok "noche: pone Paused until 8:00 y no Transcribing" 'txt | grep -q "Paused until 8:00" && ! txt | grep -q Transcribing'
ok "noche: cierra lo grabado" 'adb shell run-as $P sh -c "\"cat files/rec/*/end\"" | grep -q noche'
adb shell "kill $(adb shell pidof $P | tr -d '\r')"; sleep 3; adb shell am start -W -n $P/.MainActivity >/dev/null; sleep 3
ok "noche: si la app se cierra no se olvida" 'txt | grep -q "Paused until 8:00"'
hora 011103002027.00; sleep 6; ok "noche: a las 3 sigue parada" '! txt | grep -q Transcribing'
adb shell input keyevent KEYCODE_POWER; sleep 3; echo "pantalla: $(wake)"
hora 011107592027.45; sleep 30; echo "mañana: $(adb shell date) $(wake) $(txt)"
ok "mañana: a las 8 enciende la pantalla y sigue, con Transcribing" 'wake | grep -q Awake && txt | grep -q Transcribing'
A=$(size); sleep 8; ok "mañana: graba" '[ "$(size)" -gt "$A" ]'
para; ok "mañana: se para a mano" '! txt | grep -q Transcribing'
hora 011123592027.50; sleep 25; hora 011207592027.50; sleep 25; echo "parada a mano: $(txt)"
ok "parada a mano: ni pausa ni sigue sola" '! txt | grep -qE "Transcribing|Paused"'
hora 011300302027.00; sleep 2; dt; sleep 4; hora 011307592027.50; sleep 25
ok "encendida a mano a las 0:30: no se corta" 'txt | grep -q Transcribing'
hora 011323592027.50; sleep 25; ok "y a la medianoche siguiente se pausa" 'txt | grep -q "Paused until 8:00"'
# apagarla de golpe y volver a encenderla: sigue sola si estaba grabando o en pausa
apaga(){ adb shell am force-stop $P; sleep 2; }
enciende(){ adb shell input keyevent KEYCODE_WAKEUP; adb shell am start -W -n $P/.MainActivity >/dev/null; sleep 5; }
nuevo(){ adb shell run-as $P sh -c "'cat files/rec/*/start'" | grep -oE '[0-9]{13}' | sort -n | tail -1; }
graba(){ txt | grep -q Transcribing && crece; }
apaga; hora 011413002027.00; enciende; echo "a las 13: $(txt)"; ok "en pausa, apagada a las 8 y encendida a las 13: sigue sola" graba
hora 011415002027.00; sleep 6; ok "a las 15 graba" graba
apaga; hora 011419002027.00; enciende; echo "a las 19: $(txt)"; ok "apagada grabando a las 15 y encendida a las 19: sigue sola" graba
ok "lo de antes queda cerrado y sin trozos a medias" 'adb shell run-as $P sh -c "\"cat files/rec/*/end\"" | grep -q apagada && [ "$(adb shell run-as $P sh -c "\"ls files/rec/*/*.part\"" | grep -c part)" = 1 ]'
para; apaga; enciende; echo "parada: $(txt)"; ok "parada a mano, apagada y encendida: no arranca" '! txt | grep -qE "Transcribing|Paused"'
dt; sleep 4; apaga; hora 011503002027.00; enciende; echo "a las 3: $(txt)"
ok "apagada grabando y encendida a las 3: espera a las 8" 'txt | grep -q "Paused until 8:00" && ! txt | grep -q Transcribing'
hora 011507592027.45; sleep 30; ok "y a las 8 sigue sola" graba
adb shell locksettings set-pin 4826; dt; sleep 3; apaga; enciende; ok "pide el PIN, nadie lo pone, apagada y encendida: sigue" graba
dt; sleep 3; adb shell input text 4826; adb shell input keyevent 66; sleep 4; apaga; enciende; echo "con PIN: $(txt)"; ok "parada con el PIN, apagada y encendida: no arranca" '! txt | grep -qE "Transcribing|Paused"'
adb shell locksettings clear --old 4826
dt; sleep 4; apaga; hora 010100012020.00; enciende; echo "reloj a cero: $(txt)"; ok "reloj a cero (0:01 de 2020): no graba todavía" '! txt | grep -q Transcribing'
hora 011615002027.00; sleep 8; echo "en hora: $(nuevo)"; ok "al ponerse en hora sigue, con la fecha buena" 'graba && [ "$(nuevo)" -gt 1800000000000 ]'
apaga; hora 010110002020.00; enciende; hora 011615302027.00; sleep 20; echo "en hora: $(nuevo)"; ok "reloj a cero (10:00 de 2020): también acaba con la fecha buena" 'graba && [ "$(nuevo)" -gt 1800000000000 ]'
# las partes: con una copia de prueba que corta cada 30 s, entre una y otra no falta audio
para; apaga; adb install -r -g prueba2.apk; adb shell run-as $P sh -c "'rm -rf files/rec'"; enciende; dt; sleep 135; para
adb shell run-as $P sh -c "'cd files && tar cf - rec'" > /dev/null; adb exec-out run-as $P tar cf - -C files rec > rec.tar; ok "partes seguidas, sin huecos" 'python3 partes.py rec.tar'
adb install -r -g prueba1.apk; enciende
# reinicio de verdad
adb shell cmd package set-home-activity $P/.MainActivity; txt | grep -q Transcribing || dt; sleep 5; ok "antes de reiniciar graba" graba
N=$(adb shell run-as $P ls files/rec | wc -l); adb reboot; sleep 20; adb wait-for-device || { "$ADB" kill-server; adb wait-for-device; }; for i in $(seq 1 60); do [ "$(adb shell getprop sys.boot_completed | tr -d '\r')" = 1 ] && break; sleep 3; done; sleep 25
echo "tras reiniciar: $(adb shell date) $(wake) $(txt)"; ok "reinicio de Android grabando: sigue sola" graba
ok "en una grabación nueva" '[ "$(adb shell run-as $P ls files/rec | wc -l)" -gt "$N" ]'
adb logcat -d | grep -E "FATAL|E AndroidRuntime| grab " | grep -v "	at " | tail -8
exit $F
