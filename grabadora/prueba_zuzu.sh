#!/bin/bash
# Zuzú dentro de la app (1.26), en Android 10 con su motor web de fábrica y a la medida de la tablet. Va aparte de prueba.sh: tarda unos 50 minutos
source <(sed -n '1,/^panel()/p' prueba.sh); source <(sed -n '2,/^SV=/p' prueba_marco.sh | sed '$d')
adb root; sleep 4; adb wait-for-device; adb logcat -G 8M; : > peticiones.txt; SV=
zm(){ echo "$1" > zmodo.txt; }; zm normal; : > zuzu.txt
pet(){ grep -c "ZUZU .*$1" peticiones.txt; }
brillo(){ adb shell dumpsys window windows | grep -A30 "Window{.*$P/" | grep -oE "sbrt=[0-9.]+" | head -1 | cut -d= -f2; }
ui_(){ adb shell uiautomator dump /sdcard/u.xml >/dev/null 2>&1; adb shell cat /sdcard/u.xml; }
T=$(mktemp); ve(){ txt > $T; grep -q "$1" $T; }
menu(){ adb shell input swipe 300 300 300 300 1200; sleep 1.5; }
zuzu(){ menu; toca "$(sitio 'Zuzú' | cut -d' ' -f1-4)"; sleep ${1:-9}; }      # la abre desde el menú
abierta(){ ui_ | grep -q 'class="android.webkit.WebView"'; }
atras(){ adb shell input keyevent 4; sleep 2; }
letra(){ for l in $(echo $1 | grep -o .); do toca "$(sitio $l)"; done; }
boton(){ toca "$(sitio "$1")"; }
# «rec» dentro de Zuzú: en su hueco, blanco, del mismo tamaño que debajo de la hora (foto_reloj) y sin nada más ahí
negra(){ python3 -c "from PIL import Image; raise SystemExit(Image.open('foto_$1.png').convert('RGB').getpixel((1000, 20)) != (15, 16, 18))"; }
mismo(){ [ "$2" = x ] && set -- $1 || foto $1; python3 - foto_$1.png $REC $2 <<'P'
import sys
from PIL import Image
q = list(map(int, sys.argv[2:6]))
def caja(f, r, lim=250):
    i = Image.open(f).convert('RGB').crop(r); W = i.width; L = list(i.getdata()); B = [k for k, p in enumerate(L) if min(p) >= lim]
    return (max(k % W for k in B) - min(k % W for k in B), max(k // W for k in B) - min(k // W for k in B), len(B), max(max(p) - min(p) for p in L), min(k % W for k in B), min(k // W for k in B)) if B else None
a = caja('foto_reloj.png', q); b = caja(sys.argv[1], (0, 0, 362, 64)); print(sys.argv[1], 'reloj', a, 'zuzú', b)
luz = lambda f, r: sum(sum(p) for p in Image.open(f).convert('RGB').crop(r).getdata())
if len(sys.argv) > 6:
    n = luz(sys.argv[1], (20, 15, 80, 45)); m = luz(sys.argv[6], (20, 15, 80, 45)); print('luz', n, m); sys.exit(0 if b and a and abs(a[0] - b[0]) <= 1 and abs(a[1] - b[1]) <= 1 and abs(n - m) < m * .01 else 1)
sys.exit(0 if a and b and abs(a[0] - b[0]) <= 1 and abs(a[1] - b[1]) <= 1 and abs(a[2] - b[2]) <= 6 and b[3] <= 14 else 1)
P
}
inicia(){ for i in 1 2 3; do adb shell am start -W -n $P/.MainActivity >/dev/null; sleep ${1:-5}; adb shell dumpsys activity activities | grep -m1 mResumedActivity | grep -q $P && return; echo 'no está en pantalla'; sleep 3; done; }
# los tres botones y el texto del juego, pintados de verdad
pinta_(){ python3 - foto_$1.png <<'P'
import sys
from PIL import Image
I = Image.open(sys.argv[1]).convert('RGB'); b = [sum(min(p) > 220 for p in I.crop((380 + 215 * k, 550, 380 + 215 * k + 205, 625)).getdata()) for k in range(3)]; t = [sum(min(p) > 180 for p in I.crop((370, y, 1020, y + 130)).getdata()) for y in (10, 150, 290)]
print('botones', b, 'texto', t); raise SystemExit(not (min(b) > 100 and min(t) > 200))
P
}
quieta(){ N0=$(adb shell run-as $P ls files/rec | wc -l); }; igual_(){ [ "$(adb shell run-as $P ls files/rec | wc -l)" = "$N0" ] && crece; }      # la misma grabación, y sigue creciendo
adb shell settings put global auto_time 0; adb shell settings put global auto_time_zone 0; adb shell settings put global time_zone Europe/Zurich; adb shell setprop persist.sys.timezone Europe/Zurich; adb shell am broadcast -a android.intent.action.TIMEZONE_CHANGED >/dev/null
adb shell svc data disable; adb shell svc wifi enable; adb shell wm size 640x1024; adb shell wm density 128; adb shell dumpsys webviewupdate | grep -i "current webview"
echo "== Z10 encima de la 1.25"; pone 012010002027.00; adb install -r -g prueba0.apk; adb shell run-as $P mkdir -p shared_prefs
echo '<?xml version="1.0" encoding="utf-8" standalone="yes" ?><map><string name="token">prueba</string></map>' | adb shell run-as $P sh -c "'cat > shared_prefs/grab.xml'"
inicia; sirve sol 30; pon; nombre; toca "$(sitio "$ANA")"; sleep 2; adb shell input text lima; sleep 3; toca "$(sitio 'Lima.*')"; sleep 20
lo(){ adb shell run-as $P sh -c "'cat shared_prefs/*.xml'" | tr -d '\r' | grep -v 'name="\(on\|resume\)"' | sort; }; ult
A=$(lo); N=$(adb shell run-as $P ls files/rec | wc -l); B=$(size); R=$(reserva); adb install -r -g prueba1.apk; inicia 8; foto z_actualizada; echo "antes $N grabaciones, $B bytes, $R fotos; después $(adb shell run-as $P ls files/rec | wc -l), $(size), $(reserva)"
ok "Z10. la grabación de antes sigue, y continúa sola" 'rec && [ "$(size)" -ge "$B" ] && [ "$(adb shell run-as $P ls files/rec | wc -l)" -ge "$((N+1))" ]'
ok "Z10. y el sitio, la vinculación y las fotos" 'echo "$A" | grep -q prueba && echo "$A" | grep -q Lima && lo | grep -q Lima && lo | grep -q ">prueba<" && [ "$R" -gt 0 ] && [ "$(reserva)" -ge "$R" ]'
ok "Z1. se llama Tablet, y por dentro igual" '$(ls $ANDROID_HOME/build-tools/*/aapt2 | tail -1) dump badging prueba1.apk | tee badging.txt | grep -q "application-label:.Tablet." && grep -q "package: name=.ch.migof.grabadora." badging.txt'
echo "== Z1"; foto reloj; REC=$(sitio rec); echo "rec: $REC"; menu; foto z_menu; read i j k m < <(sitio 'Zuzú'); echo "opción: $i $j $k $m"; ok "Z1. grabando, el menú trae Zuzú entero y no Buscar actualización" '[ -n "$m" ] && [ "$((m-j))" -ge 44 ] && [ "$m" -le 640 ] && ! txt | grep -q "Buscar act"'
sleep 11; quita; menu; foto z_menu2; ok "Z1. sin grabar, las dos" 'ui_ | grep -q "text=\"Zuzú\"" && read i j k m < <(sitio "Buscar actualización") && [ "$m" -le 640 ]'; sleep 11; ok "Z1. fuera del menú no hay nada nuevo" '! txt | grep -q Zuz'; pon
echo "== Z5"; quieta; zuzu 0.1; n=0; for i in 1 2 3 4 5 6; do foto z_abre$i; negra z_abre$i || continue; n=$((n+1)); mismo z_abre$i x || NO3=1; done; echo "$n fotos abriéndose"; ok "Z3. rec mientras se abre" '[ -z "$NO3" ] && [ $n -ge 2 ]'; sleep 8; sleep 4; mismo z_codigo || NO3=1; adb logcat -d | grep "zuzu: modo"; for i in 1 2 3 4 5; do ui_ > z.xml; grep -q Borrar z.xml && break; sleep 1; done; cat z.xml | grep -o 'text="[^"]*"[^>]*bounds="[^"]*"' | sed 's/ resource.*bounds/ /' > z.txt; cat z.txt | tr '\n' ' ' | cut -c1-2500
python3 - <<'P' && C=1 || C=
import re
L = [(t, tuple(map(int, re.findall(r'\d+', b)))) for t, b in re.findall(r'text="([^"]*)".*?(\[\d+,\d+\]\[\d+,\d+\])', open('z.txt').read())]
K = [(t, b) for t, b in L if re.fullmatch('[A-Z]|Borrar', t)]; print(len(K), 'teclas', K[:2], K[-1:])
cruza = lambda a, b: a[0] < b[2] - 3 and b[0] < a[2] - 3 and a[1] < b[3] - 3 and b[1] < a[3] - 3      # el motor y Android redondean cada lado hacia fuera
m = [b for t, b in L if t.startswith('Pon el c')]
from PIL import Image
I = Image.open('foto_z_codigo.png').convert('RGB'); mal = [t for t, b in K if not (max(min(p) for p in I.crop(b).getdata()) > 220 and sum(p == (42, 45, 51) for p in I.crop(b).getdata()) > 500)]; print('sin pintar:', mal)
ok = len(K) == 25 and not mal and m and all(b[0] >= 362 and b[2] <= 1024 and b[3] <= 640 and b[2] - b[0] > 60 and b[3] - b[1] > 50 for t, b in K) and not any(cruza(b, (0, 0, 362, 64)) for t, b in K) and not any(cruza(K[i][1], K[j][1]) for i in range(25) for j in range(i)) and not any(cruza(b, m[0]) for t, b in K)
raise SystemExit(not ok)
P
ok "Z5. las 24 letras y Borrar, enteras y sin tapar nada" '[ -n "$C" ]'; letra ABC; ok "Z5. sin el teclado de Android" '! adb shell dumpsys input_method | grep -q mInputShown=true'; foto z_letras; letra DEFGH; sleep 4; mismo z_juego || NO3=1; ok "Z5. con el código, el juego" 've "Le encantó" && ve "Aún no" && pinta_ z_juego'
echo "== Z6"; boton 'Le encantó'; sleep 1; mismo z_fiesta || NO3=1; sleep 5; foto z_vuelta; ok "Z6. hecho: guardado y el reloj solo" '! abierta && rec && [ "$(cat zuzu.txt)" = si ]'; : > zuzu.txt; ok "Z3. rec igual en todas: abriendo, código, juego y fiesta" '[ -z "$NO3" ]'
E0=$(pet tablet_entrar); zuzu; ok "Z5. la segunda vez no pide el código" 've "Le encantó"'; atras; ok "Z6. con Atrás, el reloj" '! abierta && rec'
ok "Z3. todo esto, en la misma grabación y sin parar" igual_
adb shell am force-stop $P; inicia 5; zuzu; for i in 1 2 3 4; do ve "Le encantó" && break; sleep 2; done; ok "Z5. cerrada la app del todo, tampoco lo pide" 've "Le encantó" && [ "$(pet tablet_entrar)" = "$E0" ]'
quieta; for i in 1 2 3; do adb shell "input tap 200 400 & sleep 0.12; input tap 200 400"; sleep 2; done; adb shell input swipe 200 400 200 400 1500; sleep 1; ok "Z3. dobles toques y dedo pulsado jugando: sigue abierta y graba lo mismo" 'abierta && igual_'; atras; quita; sleep 2
quieta; zuzu; for i in 1 2 3; do adb shell "input tap 200 400 & sleep 0.12; input tap 200 400"; sleep 2; done; foto z_parada; ok "Z3. y parada, no empieza a grabar" '! rec && [ "$(adb shell run-as $P ls files/rec | wc -l)" = "$N0" ]'; atras; pon
echo "== Z4"; quieta; adb shell svc wifi disable; sleep 5; zuzu 1; mismo z_sinwifi; A=$?; echo "$(txt)"; ok "Z4. sin wifi: lo dice, con rec" '[ $A = 0 ] && ve "Sin wifi no se puede abrir"'; sleep 4; ok "Z4. y vuelve el reloj" '! ve "Sin wifi no se" && ve "[0-9]:[0-9][0-9]\"" && rec'
adb shell svc wifi enable; sleep 12
for x in error:3 sinjs:20 lenta:20; do zm ${x%%:*}; zuzu ${x##*:}; for i in 1 2 3 4 5; do ve "no se puede abrir ahora" && break; sleep 1; done; cp $T t4; mismo z_${x%%:*}; A=$?; ok "Z4. ${x%%:*}: lo dice, con rec" '[ $A = 0 ] && grep -q "no se puede abrir ahora" t4'; sleep 5; ok "Z4. ${x%%:*}: y el reloj" '! ve "no se puede abrir" && rec'; done; zm normal; sleep 20
adb shell svc wifi disable; sleep 3; adb shell svc wifi enable; sleep 12; zuzu; PA=$(adb shell pidof $P | tr -d '\r'); K=$(adb shell ps -A | grep -i "webview.*sandboxed\|sandboxed_process" | awk '{print $2}'); echo "motor: $K"; adb shell kill -9 $K; sleep 1.5; ve "no se puede abrir ahora"; A=$?; foto z_motor; sleep 5; ok "Z4. se cae el motor de la página: lo dice, vuelve el reloj y la app sigue" '[ -n "$K" ] && [ $A = 0 ] && ! abierta && rec && [ "$(adb shell pidof $P | tr -d "\r")" = "$PA" ]'
ok "Z4. y todo en la misma grabación" igual_; zuzu; ok "Z4. después se abre otra vez" 've "Le encantó"'; atras
zm fuera; zuzu 12; foto z_fuera; ok "Z10. otra dirección: no sale de la carpeta" 've "Le encantó" && [ "$(grep -c otra.html peticiones.txt)" = 0 ] && ! adb shell dumpsys activity activities | grep mResumedActivity | grep -qv $P'; zm normal; atras
echo "== Z9"; zuzu; quieta; G=$(pet tablet.html); gira(){ adb emu sensor set acceleration $1 >/dev/null; sleep 4; adb shell dumpsys window | grep -oE "mRotation=(ROTATION_)?[0-9]+" | head -1; }; adb shell settings put system accelerometer_rotation 1; R1=$(gira 9.8:0:0); foto z_gira1; R2=$(gira -9.8:0:0); mismo z_gira2 foto_z_gira1.png; A=$?; echo "giro: $R1 $R2"; ok "Z9. girada: sigue abierta, sin volver a cargar y con rec" '[ "$R1" != "$R2" ] && [ $A = 0 ] && ve "Le encantó" && [ "$(pet tablet.html)" = "$G" ]'; gira 9.8:0:0
adb shell input keyevent KEYCODE_POWER; sleep 7; mismo z_bloqueo; A=$?; ok "Z9. grabando, apagar la pantalla: se enciende sola, con Zuzú y rec" 'wake | grep -q Awake && [ $A = 0 ] && ve "Le encantó" && igual_'; atras; quita
zuzu; G=$(pet tablet.html); adb shell input keyevent KEYCODE_POWER; sleep 6; W=$(wake); adb shell input keyevent KEYCODE_WAKEUP; sleep 5; foto z_despierta; echo "apagada: $W"; ok "Z9. sin grabar se apaga, y al encenderla sigue" 'echo "$W" | grep -qv Awake && ve "Le encantó" && [ "$(pet tablet.html)" = "$G" ]'; atras
echo "== Z8"; pone 012022002027.00; sleep 33; A=$(brillo); zuzu; B=$(brillo); sleep 33; C=$(brillo); foto z_noche; atras; sleep 3; D=$(brillo); echo "reloj $A, abierta $B y $C, cerrada $D"; ok "Z8. a las 22:00: brillo normal abierta, y al cerrarla vuelve a oscurecerse" '[ "$A" = 0.06 ] && [ "$B" = 0.3 ] && [ "$C" = 0.3 ] && { [ "$D" = 0.06 ] || { sleep 32; [ "$(brillo)" = 0.06 ]; }; }'
pone 012212002027.00; sleep 3; pon
echo "== Z7"; quieta; zuzu; sleep 290; adb shell input tap 200 400; t0=$(date +%s); while [ $(($(date +%s)-t0)) -lt 560 ]; do sleep 5; done; ok "Z7. un toque a los 5 minutos y 9 más sin tocar: sigue abierta" 'abierta && ve "Le encantó"'; while [ $(($(date +%s)-t0)) -lt 608 ]; do sleep 2; done; foto z_diez; ok "Z7. a los 10, el reloj" '! abierta && rec'; ok "Z7. y la grabación, la misma" igual_; quita
echo "== Z2"; adb shell am force-stop $P; adb install -r -g prueba2.apk; adb shell run-as $P sh -c "'rm -rf files/rec'"; inicia 5; rec || dt; sleep 4; t0=$(date +%s); n=0
while [ $(($(date +%s)-t0)) -lt 900 ]; do n=$((n+1)); zuzu 6; adb shell "input tap 200 400 & sleep 0.1; input tap 200 400"; case $((n%4)) in 0) : > zuzu.txt; sleep 3; boton 'Pasó'; sleep 6;; 3) zm error; atras; zuzu 7; zm normal;; *) atras;; esac; abierta && atras; rec || NO2=1; done
echo "abierta $n veces en $(($(date +%s)-t0)) s"; ok "Z2. rec en todas las vueltas" '[ -z "$NO2" ] && [ $n -ge 12 ]'; quita; sleep 3
adb exec-out run-as $P tar cf - -C files rec > rec.tar; python3 partes.py rec.tar > z2.txt; A=$?; cat z2.txt; ok "Z2. 15 minutos abriendo y cerrando, sin cortes ni huecos" '[ $A = 0 ] && python3 -c "
import ast; L = ast.literal_eval(open(\"z2.txt\").readline()); s = sum(x[0] for x in L); print(round(s), \"s grabados en\", len(L), \"partes\"); raise SystemExit(not s > 900)"'
echo "== de verdad"; calla; adb shell am force-stop $P; adb install -r -g prueba4.apk; adb shell pm clear $P >/dev/null; adb shell pm grant $P android.permission.RECORD_AUDIO; adb shell run-as $P mkdir -p shared_prefs
echo '<?xml version="1.0" encoding="utf-8" standalone="yes" ?><map><string name="token">prueba</string></map>' | adb shell run-as $P sh -c "'cat > shared_prefs/grab.xml'"; adb shell "date $(date -u +%m%d%H%M%Y.%S) >/dev/null" ; adb shell date
inicia 6; zuzu 15; foto z_verdad; echo "$(txt)"; ok "Z10. la página de verdad se abre en el motor de Android 10 y pide el código" 've "Pon el código de 8 letras" && ve "text=\"Borrar\"" && python3 -c "
from PIL import Image
n = sum(min(p) > 220 for p in Image.open(\"foto_z_verdad.png\").convert(\"RGB\").crop((370, 250, 1020, 640)).getdata()); print(\"letras pintadas:\", n); raise SystemExit(n < 1500)"'
atras; zuzu 12; ok "Z10. y la segunda vez también" 've "Pon el código de 8 letras"'; atras
adb logcat -d | grep -E "FATAL|E AndroidRuntime| zuzu" | grep -v "	at " | tail -8; tail -4 servidor.log
exit $F
