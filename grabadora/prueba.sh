#!/bin/bash
# Prueba en emulador Android 10: la grabación aguanta el botón de apagar y salir de la app
P=ch.migof.grabadora; F=0
ok(){ if eval "$2"; then echo "OK    $1"; else echo "FALLO $1"; F=1; fi; }
txt(){ adb shell uiautomator dump /sdcard/u.xml >/dev/null 2>&1; adb shell cat /sdcard/u.xml | grep -o 'text="[^"]*"' | tr '\n' ' '; }
size(){ adb shell run-as $P sh -c "'cat files/rec/*/*.part files/rec/*/*.aac 2>/dev/null | wc -c'" | tr -d '\r '; }
wake(){ adb shell dumpsys power | grep -m1 mWakefulness= | tr -d '\r '; }
dt(){ adb shell "input tap 300 300 & sleep 0.12; input tap 300 300"; }
micr(){ adb shell dumpsys audio | grep -A12 -i "RecordActivityMonitor" | grep -c "$P\|src:VOICE" ; }
adb install -r -g app/build/outputs/apk/debug/app-debug.apk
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
dt; sleep 3; echo "pide: $(txt)"; ok "PIN: el doble toque lo pide" 'txt | grep -q "Parar la grabación"'
ok "PIN: mientras lo pide sigue grabando" crece
adb shell input text 1111; adb shell input keyevent 66; sleep 2; ok "PIN malo: sigue grabando" crece
sleep 10; ok "PIN: si nadie lo pone vuelve el reloj solo" 'txt | grep -q Transcribing'
for k in 1 2 3 4 5 6; do dt; sleep 1; adb shell input tap 500 500; adb shell input tap 700 600; done; ok "toques de niño: sigue grabando" crece
sleep 18; adb shell input keyevent KEYCODE_POWER; sleep 7
ok "bloqueada con PIN: reloj y Transcribing" 'wake | grep -q Awake && txt | grep -q Transcribing'
dt; sleep 3; echo "bloqueada pide: $(txt)"; ok "bloqueada: el doble toque pide el PIN" 'txt | grep -q "Parar la grabación"'
ok "bloqueada: sigue grabando" crece
sleep 12; echo "a los 20 s: $(wake) $(txt)"; ok "bloqueada: si nadie lo pone vuelve el reloj" 'txt | grep -q Transcribing'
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
adb logcat -d | grep -E "FATAL|E AndroidRuntime| grab " | tail -30
exit $F
