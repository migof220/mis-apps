#!/bin/bash
# Prueba en emulador Android 10: la grabación aguanta el botón de apagar y salir de la app
P=ch.migof.grabadora; F=0
ADB=$(command -v adb); adb(){ timeout 60 "$ADB" "$@"; local r=$?; [ $r = 124 ] || return $r; echo "adb atascado: $*" >&2; "$ADB" kill-server; sleep 3; timeout 60 "$ADB" "$@"; }   # el emulador a veces deja de contestar: se reconecta
ok(){ if eval "$2"; then echo "$(date +%T) OK    $1"; else echo "$(date +%T) FALLO $1"; F=1; fi; }
txt(){ adb shell uiautomator dump /sdcard/u.xml >/dev/null 2>&1; adb shell cat /sdcard/u.xml | grep -o 'text="[^"]*"' | tr '\n' ' '; }
rec(){ txt | grep -q 'text="rec"'; }      # el texto exacto de la pantalla
foto(){ adb exec-out screencap -p > foto_$1.png; }
sitio(){ adb shell uiautomator dump /sdcard/u.xml >/dev/null 2>&1; adb shell cat /sdcard/u.xml | grep -oE "text=\"$1\"[^>]*" | grep -o 'bounds=.*' | grep -oE '[0-9]+' | paste -sd' '; }      # izquierda arriba derecha abajo
size(){ adb shell run-as $P sh -c "'cat files/rec/*/*.part files/rec/*/*.aac 2>/dev/null | wc -c'" | tr -d '\r '; }
wake(){ adb shell dumpsys power | grep -m1 mWakefulness= | tr -d '\r '; }
# una tanda de toques con sus tiempos exactos: tanda "Tap(300,300,40)" 120 …
tanda(){ { echo "start data >>"; local z; for z in "$@"; do case $z in [0-9]*) echo "UserWait($z)";; *) echo "$z";; esac; done; } > tanda.txt; adb push tanda.txt /data/local/tmp/tanda >/dev/null 2>&1; adb shell monkey -f /data/local/tmp/tanda 1 >tanda.log 2>&1 || cat tanda.log; }
t_(){ local L=() i; for ((i=0;i<$1;i++)); do L+=("Tap(${3:-300},${4:-300},40)" ${2:-120}); done; tanda "${L[@]}"; }      # cuántos, cada cuánto, dónde
dt(){ t_ 4; }
micr(){ adb shell dumpsys audio | grep -A12 -i "RecordActivityMonitor" | grep -c "$P\|src:VOICE" ; }
panel(){ adb shell input swipe 300 300 300 300 1200; sleep 1.5; foto $1; read i j k m < <(sitio "Buscar actualización"); echo "botón: $i $j $k $m"; [ -n "$m" ] && [ "$((m-j))" -ge 70 ] && [ "$m" -le "$2" ]; }
adb install -r -g prueba1.apk
adb shell run-as $P mkdir -p shared_prefs
echo '<?xml version="1.0" encoding="utf-8" standalone="yes" ?><map><string name="token">prueba</string></map>' | adb shell run-as $P sh -c "'cat > shared_prefs/grab.xml'"
adb logcat -c
adb shell am start -W -n $P/.MainActivity; sleep 4
ok "arranca sin grabar" '! rec'
mov(){ adb emu sensor set acceleration $1 >/dev/null; }
mov 3:6:7; sleep 2; mov 0:0:9.8; sleep 9
ok "posada boca arriba no empieza sola" '! rec'
PARADA=$(sitio '[0-9]{1,2}:[0-9]{2}' | cut -d' ' -f2,4); foto parada
for i in 1 2 3; do dt; sleep 3; rec && break; done
ok "cuatro toques: pone rec" 'rec'
A=$(size); sleep 10; B=$(size); echo "bytes $A -> $B"
ok "graba" '[ "$B" -gt "$A" ]'
RELOJ='[0-9]{1,2}:[0-9]{2}'; read a b c d < <(sitio "$RELOJ"); read e f g h < <(sitio rec); echo "sitio: pantalla $(adb shell wm size | tr -d '\r'), reloj $a $b $c $d, rec $e $f $g $h, parada $PARADA"; foto grabando
ok "rec debajo de la hora, cerca y a su lado" '[ "$f" -ge "$((d-4))" ] && [ "$((f-d))" -lt "$((d-b))" ] && [ "$((e-a))" -le 6 ] && [ "$((a-e))" -le 6 ]'
ok "el reloj no se mueve al empezar" '[ "$b $d" = "$PARADA" ]'
T0=$(date +%s)
echo "sensor: $(adb emu sensor get acceleration | head -1)"
for i in $(seq 1 12); do mov 0:9.8:0; sleep 0.4; mov 6:3:7; sleep 0.4; done     # en la mano, andando
mov 0:0:-9.8; sleep 4; mov 0:9.8:0; sleep 7                                    # boca abajo y de pie
A=$(size); sleep 8; B=$(size); echo "bytes $A -> $B"; ok "andar, boca abajo y de pie: sigue grabando" '[ "$B" -gt "$A" ] && rec'
adb shell input keyevent KEYCODE_POWER; sleep 0.2; echo "tras el botón: $(wake)"; sleep 6
ok "la pantalla se vuelve a encender" 'wake | grep -q Awake'
ok "con el reloj y rec a la vista" 'rec'
A=$(size); sleep 8; B=$(size); echo "bytes $A -> $B"; ok "sigue grabando tras bloquear" '[ "$B" -gt "$A" ]'
adb shell input keyevent KEYCODE_POWER; sleep 6; adb shell input keyevent KEYCODE_POWER; sleep 6
ok "aguanta dos bloqueos más" 'wake | grep -q Awake'
adb shell am start -a android.settings.SETTINGS >/dev/null; sleep 12
A=$(size); sleep 10; B=$(size); echo "bytes $A -> $B"; ok "sigue grabando con otra app delante" '[ "$B" -gt "$A" ]'
ok "aviso Recording en las notificaciones" 'adb shell dumpsys notification --noredact | grep -q "android.title=String (Recording)"'
ok "el canal se llama Recording" 'adb shell dumpsys notification --noredact | grep -q "mName=Recording"'
adb shell input keyevent KEYCODE_POWER; sleep 7
ok "otra app + bloqueo: pantalla encendida" 'wake | grep -q Awake'
A=$(size); sleep 8; B=$(size); ok "otra app + bloqueo: sigue grabando" '[ "$B" -gt "$A" ]'
adb shell am start -W -n $P/.MainActivity >/dev/null; sleep 3
ok "al volver sigue rec" 'rec'
D=$(adb shell run-as $P ls files/rec | tr -d '\r' | head -1)
# con PIN en la tablet, parar lo pide
crece(){ local a=$(size); sleep 6; [ "$(size)" -gt "$a" ]; }
adb shell locksettings set-pin 4826
dt; sleep 3; echo "pide: $(txt)"; ok "PIN: los cuatro toques lo piden" 'txt | grep -q "text=.PIN."'
ok "PIN: mientras lo pide sigue grabando" crece
adb shell input text 1111; adb shell input keyevent 66; sleep 2; ok "PIN malo: sigue grabando" crece
sleep 10; ok "PIN: si nadie lo pone vuelve el reloj solo" 'rec'
for k in 1 2 3 4 5 6; do dt; sleep 1; adb shell input tap 500 500; adb shell input tap 700 600; done; ok "toques de niño: sigue grabando" crece
sleep 18; adb shell input keyevent KEYCODE_POWER; sleep 7
ok "bloqueada con PIN: reloj y rec" 'wake | grep -q Awake && rec'
dt; sleep 3; echo "bloqueada pide: $(txt)"; ok "bloqueada: los cuatro toques piden el PIN" 'txt | grep -q PQRS'
ok "bloqueada: sigue grabando" crece
sleep 16; echo "a los 25 s: $(wake) $(txt)"; ok "bloqueada: si nadie lo pone vuelve el reloj" 'rec'
dt; sleep 3; adb shell input text 4826; adb shell input keyevent 66; sleep 4
echo "tras el PIN: $(txt)"; ok "bloqueada: con el PIN bueno para" '! adb shell dumpsys activity services $P | grep -q KeepService'
adb shell am start -W -n $P/.MainActivity >/dev/null; sleep 3
dt; sleep 3; ok "vuelve a encender sin PIN" 'rec'
dt; sleep 3; adb shell input text 4826; adb shell input keyevent 66; sleep 4
ok "desbloqueada: con el PIN bueno para" '! adb shell dumpsys activity services $P | grep -q KeepService'
adb shell locksettings clear --old 4826
dt; sleep 3; ok "sin PIN en la tablet: enciende" 'rec'
for i in 1 2 3; do dt; sleep 3; rec || break; done
ok "cuatro toques: para" '! rec'
mov 3:6:7; sleep 6; mov 0:0:9.8; sleep 8
ok "posada en otra mesa sigue parada" '! rec'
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
para(){ for i in 1 2 3; do dt; sleep 3; rec || break; done; }
# como la tablet de verdad, 1280 × 800 dp (0,8 píxeles por dp; el emulador no deja más píxeles): la hora entera y siempre del mismo tamaño
adb shell wm size 640x1024; adb shell wm density 128; adb shell am force-stop $P; adb shell am start -W -n $P/.MainActivity >/dev/null; sleep 4; AL=; AN=; NO=
cabe(){ adb shell input tap 512 90; sleep 1.5; foto $2; read i j k m < <(sitio "$1"); read l t r b w h2 < <(python3 tinta.py foto_$2.png $i $j $k $m); AL="$AL $((m-j))"; AN="$AN $((r-l))"; echo "$1: blanco $l $t $r $b en $w x $h2, sitio $i $j $k $m"; [ "$l" -ge "$((i-1))" ] && [ "$r" -le "$((k+1))" ] && [ "$t" -ge "$((j-2))" ] && [ "$b" -le "$((m+2))" ] && [ "$i" -ge 15 ] && [ "$k" -le "$((w-15))" ] && [ "$j" -gt 8 ] && [ "$m" -lt "$((h2-8))" ] || NO=1; }
for x in 0805 1111 2008; do hora 0110${x}2027.00; sleep 3; cabe "$(echo $x | sed -E 's/^0?([0-9]+)([0-9]{2})$/\1:\2/')" $x; done
ok "20:08, 8:05 y 11:11 caben enteras" '[ -z "$NO" ]'; echo "altos:$AL"
ok "y con el mismo tamaño de letra" '[ "$(echo $AL | tr " " "\n" | sort -u | wc -l)" = 1 ]'
echo "anchos:$AN"; ok "y cada hora pinta la suya" '[ "$(echo $AN | tr " " "\n" | sort -u | wc -l)" = 3 ]'
ok "la hora, a 146 sobre 600" '[ "$((m-j))" -ge 104 ] && [ "$((m-j))" -le 122 ]'
ok "mantener pulsado sobre los números: el botón entero" 'panel actualizar 640'
sleep 10; dt; sleep 4; foto tablet_grabando; read l t r b < <(sitio "$RELOJ"); read i j k m < <(sitio rec); echo "rec: $i $j $k $m"
ok "rec entero y sin pisar la hora" '[ "$((m-j))" -ge 28 ] && [ "$m" -le 640 ] && [ "$j" -ge "$b" ] && [ "$((j-b))" -le 30 ]'
para; adb install -r -g prueba3.apk >/dev/null
for i in 1 2 3; do sleep 3; adb shell am start -W -n $P/.MainActivity; sleep 4; [ -n "$(sitio '20:0[0-9]')" ] && break; echo "no está en pantalla: $(adb shell dumpsys activity activities | grep -m1 mResumedActivity)"; done      # recién instalada, a veces no llega a abrirse
dt; sleep 4; NO=; cabe "20:0[0-9]" vertical; read i j k m < <(sitio rec); echo "rec: $i $j $k $m"
ok "en vertical también cabe, con rec" '[ -z "$NO" ] && [ "$w" -lt "$h2" ] && [ "$((m-j))" -ge 28 ] && [ "$j" -ge "$b" ]'
para; ok "en vertical, el botón entero" 'panel vertical_actualizar 1024'
adb install -r -g prueba1.apk >/dev/null
hora 011023502027.00; adb shell am start -W -n $P/.MainActivity >/dev/null; sleep 3
rec || dt; sleep 4; ok "noche: grabando a las 23:50" 'rec'
read e f g h < <(sitio rec)
hora 011023592027.50; sleep 25; echo "noche: $(adb shell date) $(txt)"
ok "noche: pasada medianoche se para" '! adb shell dumpsys activity services $P | grep -q KeepService'
foto noche; read i j k l < <(sitio 'Paused until 8:00'); echo "pausa: $i $j $k $l"; ok "noche: en el mismo sitio que rec" '[ -n "$j" ] && [ "$j $l" = "$f $h" ] && [ "$k" -le 1280 ]'
adb shell wm size reset; adb shell wm density reset; sleep 3
ok "noche: pone Paused until 8:00 y no rec" 'txt | grep -q "Paused until 8:00" && ! rec'
ok "noche: cierra lo grabado" 'adb shell run-as $P sh -c "\"cat files/rec/*/end\"" | grep -q noche'
adb shell "kill $(adb shell pidof $P | tr -d '\r')"; sleep 3; adb shell am start -W -n $P/.MainActivity >/dev/null; sleep 3
ok "noche: si la app se cierra no se olvida" 'txt | grep -q "Paused until 8:00"'
hora 011103002027.00; sleep 6; ok "noche: a las 3 sigue parada" '! rec'
adb shell input keyevent KEYCODE_POWER; sleep 3; echo "pantalla: $(wake)"
hora 011107592027.45; sleep 30; echo "mañana: $(adb shell date) $(wake) $(txt)"
ok "mañana: a las 8 enciende la pantalla y sigue, con rec" 'wake | grep -q Awake && rec'
A=$(size); sleep 8; ok "mañana: graba" '[ "$(size)" -gt "$A" ]'
para; ok "mañana: se para a mano" '! rec'
hora 011123592027.50; sleep 25; hora 011207592027.50; sleep 25; echo "parada a mano: $(txt)"
ok "parada a mano: ni pausa ni sigue sola" '! txt | grep -qE "text=\"rec\"|Paused"'
hora 011300302027.00; sleep 2; dt; sleep 4; hora 011307592027.50; sleep 25
ok "encendida a mano a las 0:30: no se corta" 'rec'
hora 011323592027.50; sleep 25; ok "y a la medianoche siguiente se pausa" 'txt | grep -q "Paused until 8:00"'
# apagarla de golpe y volver a encenderla: sigue sola si estaba grabando o en pausa
apaga(){ adb shell am force-stop $P; sleep 2; }
enciende(){ adb shell input keyevent KEYCODE_WAKEUP; adb shell am start -W -n $P/.MainActivity >/dev/null; sleep 5; }
nuevo(){ adb shell run-as $P sh -c "'cat files/rec/*/start'" | grep -oE '[0-9]{13}' | sort -n | tail -1; }
graba(){ rec && crece; }
apaga; hora 011413002027.00; enciende; echo "a las 13: $(txt)"; ok "en pausa, apagada a las 8 y encendida a las 13: sigue sola" graba
hora 011415002027.00; sleep 6; ok "a las 15 graba" graba
apaga; hora 011419002027.00; enciende; echo "a las 19: $(txt)"; ok "apagada grabando a las 15 y encendida a las 19: sigue sola" graba
ok "lo de antes queda cerrado y sin trozos a medias" 'adb shell run-as $P sh -c "\"cat files/rec/*/end\"" | grep -q apagada && [ "$(adb shell run-as $P sh -c "\"ls files/rec/*/*.part\"" | grep -c part)" = 1 ]'
para; apaga; enciende; echo "parada: $(txt)"; ok "parada a mano, apagada y encendida: no arranca" '! txt | grep -qE "text=\"rec\"|Paused"'
dt; sleep 4; apaga; hora 011503002027.00; enciende; echo "a las 3: $(txt)"
ok "apagada grabando y encendida a las 3: espera a las 8" 'txt | grep -q "Paused until 8:00" && ! rec'
hora 011507592027.45; sleep 30; ok "y a las 8 sigue sola" graba
adb shell locksettings set-pin 4826; dt; sleep 3; apaga; enciende; ok "pide el PIN, nadie lo pone, apagada y encendida: sigue" graba
dt; sleep 3; adb shell input text 4826; adb shell input keyevent 66; sleep 4; apaga; enciende; echo "con PIN: $(txt)"; ok "parada con el PIN, apagada y encendida: no arranca" '! txt | grep -qE "text=\"rec\"|Paused"'
adb shell locksettings clear --old 4826
dt; sleep 4; apaga; hora 010100012020.00; enciende; echo "reloj a cero: $(txt)"; ok "reloj a cero (0:01 de 2020): no graba todavía" '! rec'
hora 011615002027.00; sleep 8; echo "en hora: $(nuevo)"; ok "al ponerse en hora sigue, con la fecha buena" 'graba && [ "$(nuevo)" -gt 1800000000000 ]'
apaga; hora 010110002020.00; enciende; hora 011615302027.00; sleep 20; echo "en hora: $(nuevo)"; ok "reloj a cero (10:00 de 2020): también acaba con la fecha buena" 'graba && [ "$(nuevo)" -gt 1800000000000 ]'
# las partes: con una copia de prueba que corta cada 30 s, entre una y otra no falta audio
para; apaga; adb install -r -g prueba2.apk; adb shell run-as $P sh -c "'rm -rf files/rec'"; enciende; dt; sleep 135; para
adb shell run-as $P sh -c "'cd files && tar cf - rec'" > /dev/null; adb exec-out run-as $P tar cf - -C files rec > rec.tar; ok "partes seguidas, sin huecos" 'python3 partes.py rec.tar'
adb install -r -g prueba1.apk; enciende
. ./prueba_marco.sh
# reinicio de verdad
adb shell cmd package set-home-activity $P/.MainActivity; rec || dt; sleep 5; echo "antes de reiniciar: $(txt) $(size)"; ok "antes de reiniciar graba" graba
N=$(adb shell run-as $P ls files/rec | wc -l); adb reboot; sleep 20; adb wait-for-device || { "$ADB" kill-server; adb wait-for-device; }; for i in $(seq 1 60); do [ "$(adb shell getprop sys.boot_completed | tr -d '\r')" = 1 ] && break; sleep 3; done; sleep 25
echo "tras reiniciar: $(adb shell date) $(wake) $(txt)"; H=$(adb shell date +%H | tr -d '\r'); sigue_(){ if [ $((10#$H)) -lt 8 ]; then txt | grep -q "Paused until 8:00"; else graba; fi; }      # el reinicio pone la hora de verdad: de 0:00 a 8:00 espera
ok "reinicio de Android grabando: sigue sola, o espera a las 8:00" sigue_
[ $((10#$H)) -lt 8 ] || ok "en una grabación nueva" '[ "$(adb shell run-as $P ls files/rec | wc -l)" -gt "$N" ]'
# lo último, porque negar el permiso deja el micrófono del emulador sin funcionar hasta reiniciar. Sin permiso y sin vincular: lo que dice se lee, sin rec
para; apaga; adb shell pm revoke $P android.permission.RECORD_AUDIO; enciende; read a b c d < <(sitio DENY); adb shell input tap $(((a+c)/2)) $(((b+d)/2)); sleep 3; foto permiso; echo "sin permiso: $(txt)"
adb root; sleep 4; adb wait-for-device      # el reinicio lo quita, y sin él no se puede cambiar la hora
M='Falta el permiso del micr[^"]*'; hora 012012002027.00; sleep 6; foto sin_dia; M1=$(sitio "$M"); hora 012021002027.00; sleep 34; foto sin_noche; M2=$(sitio "$M"); adb shell date; B=$(adb shell dumpsys window windows | grep -c "sbrt=0.3"); python3 - $M1 $M2 <<'P' && [ "$B" -gt 0 ] && RB=1 || RB=
import sys
from PIL import Image
# el palo de la F: en las demás letras el borde cambia de un píxel a otro si la frase pasa al otro lado
def palo(i): c = [sum(i.getpixel((x, y)) == (255, 255, 255) for y in range(i.height)) for x in range(i.width)]; k = next(x for x in range(len(c)) if c[x] >= 15); return sum(c[k:k + 3])
v = list(map(int, sys.argv[1:9])); n = [palo(Image.open(f'foto_sin_{f}.png').convert('RGB').crop(tuple(q))) for f, q in (('dia', v[:4]), ('noche', v[4:]))]
print('error, a las 12:00 y a las 21:00:', n); sys.exit(0 if min(n) > 40 and abs(n[0] - n[1]) <= .01 * n[0] else 1)
P
ok "N10. de noche, el error del micrófono se lee igual" '[ -n "$RB" ]'
ok "sin permiso del micrófono: lo dice, sin rec" 'txt | grep -q "Falta el permiso del micrófono" && ! rec'
adb shell pm grant $P android.permission.RECORD_AUDIO; adb shell run-as $P mv shared_prefs/grab.xml shared_prefs/grab.bak; apaga; enciende;      # antes de apagar: como es la pantalla de inicio, Android la vuelve a abrir enseguida
 sleep 2; foto codigo; echo "sin vincular: $(txt)"
ok "sin vincular: pide el código, sin rec" 'txt | grep -q "text=.Código." && ! rec'
adb logcat -d | grep -E "FATAL|E AndroidRuntime| grab " | grep -v "	at " | tail -8
exit $F
