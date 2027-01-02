# El marco de fotos con el tiempo. Lo llama prueba.sh, con sus mismas funciones. Hasta aquí el servidor de mentira está apagado: sin fotos y sin tiempo, fondo negro
RELOJ='[0-9]{1,2}:[0-9]{2}'; ANA='[^"]*Añadir otro'
pone(){ adb shell "date $1 >/dev/null; am broadcast -a android.intent.action.TIME_SET >/dev/null"; adb shell date +%s | tr -d '\r' > hora.txt; }      # MMDDhhmmAAAA.ss
sirve(){ echo "$1" > modo.txt; echo "${3:-normal}" > fmodo.txt; adb shell date +%s | tr -d '\r' > hora.txt; [ -n "$SV" ] || { PYTHONHASHSEED=0 python3 servidor.py 2>>servidor.log & SV=$!; }; sleep ${2:-35}; }
calla(){ [ -n "$SV" ] && kill $SV && wait $SV 2>/dev/null; SV=; }
pon(){ local n=1; while ! rec && [ $n -lt 4 ]; do dt; sleep 3; n=$((n+1)); done; }
quita(){ local n=1; while rec && [ $n -lt 4 ]; do dt; sleep 3; n=$((n+1)); done; }
abre(){ adb shell am force-stop $P; adb install -r -d -g $1 >/dev/null; adb shell am start -W -n $P/.MainActivity >/dev/null; sleep 5; }
fl(){ adb logcat -d | grep -o "foto: .*" | tr -d '\r'; }      # las fotos que han salido
ult(){ fl | tail -1; }
crece(){ local a=$(size); sleep 6; [ "$(size)" -gt "$a" ]; }
sale(){ for n in $(seq 12); do ult | grep -q "$1" && return 0; sleep 2; done; ult; return 1; }      # hasta 24 s
olvida(){ adb logcat -c; }
bloque(){ adb shell uiautomator dump /sdcard/u.xml >/dev/null 2>&1; adb shell cat /sdcard/u.xml | grep -oE 'content-desc="[^"]* · [^"]*"[^>]*' | head -1; }      # la franja del tiempo: lo que dice y dónde está
donde(){ bloque | grep -o 'bounds=.*' | grep -oE '[0-9]+' | paste -sd' '; }
toca(){ read a b c d _ <<<"$1"; [ -n "$d" ] && adb shell input tap $(((a+c)/2)) $(((b+d)/2)); }
nombre(){ read a b c d < <(donde); adb shell input tap $((a+60)) $((b+16)); sleep 2; }      # toca el nombre del sitio
desliza(){ [ $1 = izq ] && adb shell input swipe 700 320 300 330 200 || adb shell input swipe 300 320 700 330 200; sleep 1.2; }
reserva(){ adb shell run-as $P ls files/fotos 2>/dev/null | grep -c "jpg$"; }
mem(){ adb shell dumpsys meminfo $P | grep -m1 "TOTAL" | awk '{print $2}'; }
lee_rec(){ foto $1; python3 - foto_$1.png $(sitio rec) <<'P'
# «rec»: cuánto contraste hay con lo más claro que tiene alrededor, y si las letras son blancas del todo
import sys
from PIL import Image
i = Image.open(sys.argv[1]).convert('RGB'); a, b, c, d = map(int, sys.argv[2:6])
l = lambda v: v / 12.92 if v <= .04045 else ((v + .055) / 1.055) ** 2.4
L = lambda p: .2126 * l(p[0] / 255) + .7152 * l(p[1] / 255) + .0722 * l(p[2] / 255)
m = [L(i.getpixel((x, y))) for x in range(max(0, a - 6), min(i.width, c + 6)) for y in list(range(max(0, b - 5), b)) + list(range(d, min(i.height, d + 5)))]
t = [i.getpixel((x, y)) for x in range(a, c) for y in range(b, d)]; n = sum(min(p) > 245 for p in t) / len(t)
print(f'{1.05 / (max(m) + .05):.1f} {n * 100:.0f}', end=' '); sys.exit(0 if 1.05 / (max(m) + .05) >= 4.5 and n > .05 else 1)
P
}
SV=; adb logcat -G 8M; : > peticiones.txt; adb shell settings put global auto_time 0; adb shell settings put global auto_time_zone 0; adb shell settings put global time_zone Europe/Zurich; adb shell setprop persist.sys.timezone Europe/Zurich; adb shell am broadcast -a android.intent.action.TIMEZONE_CHANGED >/dev/null
adb shell svc data disable; adb shell svc wifi enable; adb shell df /data | tail -1
adb shell wm size 640x1024; adb shell wm density 128; pone 011209322027.00; echo "zona: $(adb shell date)"; olvida
abre prueba1.apk; quita; sleep 15; foto m_negro; ok "sin ninguna foto todavía: reloj y fecha sobre negro" 'txt | grep -q "Martes, 12 de enero de 2027" && [ -z "$(fl)" ] && [ -z "$(bloque)" ]'
echo "== 1. rec se lee"; for f in nieve playa normal; do N=; for h in 10 11 12 13 14 15; do pone 0112${h}022027.00; sirve sol 7 $f; pon; sleep 3; N="$N $(ult | grep -oE 'hora [0-3]')"; lee_rec m_rec_${f}_$h || NO1=1; done; echo " $f:$N"; done; ok "1. rec con contraste de 4,5 o más, y blanco, sobre nieve, playa y luces" '[ -z "$NO1" ]'
pone 011220022027.00; sirve sol 12; lee_rec m_noche || NO1=1; echo; ok "1. y de noche" '[ -z "$NO1" ]'; ult
read a b c d _ < <(sitio "$RELOJ"); read _ _ G _ < <(sitio '−?[0-9]+°'); c=${G:-$c}; read e f g h < <(sitio rec); echo "reloj $a $b $c $d, rec $e $f $g $h, tiempo $(donde)"; read i j k l < <(donde); ok "la franja, abajo y a todo el ancho, y rec por encima" '[ "$i" = 0 ] && [ "$k" = 1024 ] && [ "$l" -ge 620 ] && [ "$h" -le "$((j-12))" ]'; ok "1. rec debajo de la hora y pegado a su lado" '[ "$f" -ge "$d" ] && [ "$((f-d))" -le 30 ] && { [ "$((e-a))" -le 6 -a "$((a-e))" -le 6 ] || [ "$((g-c))" -le 8 -a "$((c-g))" -le 8 ]; }'
tapa(){ read i j k l < <(sitio rec); read a b c d <<<"$1"; [ -n "$l" ] && [ -n "$d" ] && { [ $k -le $a ] || [ $i -ge $c ] || [ $l -le $b ] || [ $j -ge $d ]; }; }
nombre; foto m_lista; echo "lista: $(txt)"; ok "1. con la lista de sitios, rec a la vista y sin tapar" 'txt | grep -q "Añadir otro" && tapa "$(sitio "$ANA")" && lee_rec m_lista'
toca "$(sitio "$ANA")"; sleep 3; ok "1. con el teclado, rec a la vista" 'adb shell dumpsys input_method | grep -q mInputShown=true && lee_rec m_teclado'
echo "== buscador"; adb shell input text xyzq; sleep 3; ok "B. uno que no existe" 'txt | grep -q "No lo encuentro"'; for i in 1 2 3 4; do adb shell input keyevent 67; done; adb shell input text valen; sleep 3; foto m_busca; echo "$(txt)"; ok "B. dos que se llaman igual se distinguen" 'txt | grep -q "Comunidad Valenciana, España" && txt | grep -q "Carabobo, Venezuela"'
adb shell svc wifi disable; sleep 4; adb shell input text cia; sleep 5; ok "B. sin wifi" 'txt | grep -q "Sin wifi no puedo buscar"'; adb shell svc wifi enable; sleep 9; 
sleep 32; ok "B. se cierra sola y rec sigue" 'rec && ! txt | grep -q "Busca un sitio"'
nombre; toca "$(sitio "$ANA")"; sleep 2; adb shell input text lim; sleep 3; toca "$(sitio 'Lima [^"]*')"; sleep 14; bloque; foto m_lima; ok "B. otro sitio, con su hora" 'bloque | grep -q "Lima · Hoy"'; ok "B. y el reloj, con la de la tablet" 'txt | grep -qE "text=\"20:0[0-9]\""'
adb shell am force-stop $P; adb shell am start -W -n $P/.MainActivity >/dev/null; sleep 12; ok "B. se acuerda del último" 'bloque | grep -q "Lima · Hoy"'; pon
nombre; read a b c d _ < <(sitio 'Lima [^"]*'); adb shell input swipe $((a+80)) $((b+20)) $((a+80)) $((b+20)) 1200; sleep 2; ok "B. el puesto no se borra" 'txt | grep -q "Lima "'; toca "$(sitio 'Zúrich [^"]*')"; sleep 14
nombre; read a b c d _ < <(sitio 'Lima [^"]*'); adb shell input swipe $((a+80)) $((b+20)) $((a+80)) $((b+20)) 1200; sleep 2; ok "B. otro sí, manteniendo pulsado" '! txt | grep -q "Lima " && rec'; adb shell input tap 20 20; sleep 2
echo "== 9. deslizar"; bloque; ok "9. hoy" 'bloque | grep -q "Zúrich · Hoy"'; desliza izq; foto m_manana; ok "9. mañana" 'bloque | grep -q "Zúrich · Mañana, mié. 13"'; for i in 1 2 3 4 5 6 7; do desliza izq; done; foto m_ultimo; ok "9. el sexto, y no pasa de ahí" 'bloque | grep -q "Zúrich · Lun. 18"'; for i in 1 2 3 4 5 6 7 8; do desliza der; done; ok "9. y vuelve a hoy sin pasarse" 'bloque | grep -q "Zúrich · Hoy" && rec'
desliza izq; sleep 33; ok "9. a los 30 s vuelve a hoy" 'bloque | grep -q "Zúrich · Hoy"'
echo "== 8. avisos"; sirve frio 50; bloque; foto m_aviso; ok "8. el más grave y el que empieza antes; los de otra zona, no" 'bloque | grep -q "Hielo en la carretera hasta las 23:0"'
for m in rota vacia html error; do sirve $m 24; bloque | grep -q "Zúrich · Hoy" && txt | grep -q 'text="−[0-9]*°"' || NO5=1; done; ok "5. tiempo con respuesta rota, vacía o con error: sigue el último dato" '[ -z "$NO5" ]'
calla; adb shell svc wifi disable; pone 011221302027.00; sleep 5; bloque; ok "8. sin wifi 1 h y media: sigue el gráfico" 'bloque | grep -q "Zúrich · Hoy"'; pone 011223202027.00; sleep 5; ok "8. caduca sin wifi, y a las 2 h se va el tiempo" '[ -z "$(bloque)" ] && rec'; adb shell svc wifi enable; sleep 6
adb shell input swipe 300 300 300 300 1200; sleep 1.5; foto m_info; echo "info: $(txt)"; ok "los créditos, al mantener pulsado, y rec sin tapar" 'txt | grep -q "Open-Meteo, CC BY 4.0" && txt | grep -q "unsplash.com/photos\|commons.wikimedia" && rec'; sleep 11; ok "y se van solos" '! txt | grep -q Open-Meteo'; quita
ok "sin grabar, la información con el botón entero" 'panel m_panel 640'; sleep 11
echo "== el tiempo"; pone 011216202027.00; for m in tormenta lluvia sol alterna igual; do sirve $m 24; foto t_$m; echo "$m: $(bloque | cut -c1-110)"; done; sirve tormenta 24; ok "una hora de tormenta" 'bloque | grep -q "Tormenta de 20:00 a 21:00"'; sirve igual 24; ok "nieva todo el día" 'bloque | grep -q "Nieva todo el día"'
pon; A=$(size); calla; adb shell svc wifi disable; for i in 1 2 3 4 5 6; do desliza izq; bloque | grep -q " · " || NO10=1; done; foto t_dia6; for i in 1 2 3 4 5 6; do desliza der; done; ok "sin internet, los 7 días y vuelta, grabando" '[ -z "$NO10" ] && bloque | grep -q "Zúrich · Hoy" && rec && [ "$(size)" -gt "$A" ]'; quita; adb shell svc wifi enable; sleep 6
echo "== 6. la foto pega"; pone 012213002027.00; sirve sol 25; ult; ok "6. sol y de día" 'ult | grep -q "despejado dia"'; sirve lluvia 30; ult; foto m_lluvia; ok "6. empieza a llover: cambia" 'ult | grep -q "lluvia dia"'; pone 012217002027.00; ok "6. atardece" 'sale "lluvia atardecer"'; pone 012219002027.00; ok "6. y anochece" 'sale "lluvia noche"'; sirve sol 30; ult; ok "6. noche despejada con luna llena: la luna" 'grep FOTOS peticiones.txt | grep despejado | tail -1 | grep -q "\"luna\": true"'
pone 011521002027.00; sirve sol 25; ok "6. y sin luna llena, no" 'grep FOTOS peticiones.txt | grep despejado | tail -1 | grep -q "\"luna\": false"'
ok "Unsplash sabe de cada foto puesta" '[ "$(grep -c aviso peticiones.txt)" -ge 15 ]'; ok "la imagen se pide con su ixid y al ancho de la pantalla" 'grep IMAGEN peticiones.txt | grep -q "ixid=1&w="'
echo "== 10. la reserva a medias"; adb shell am force-stop $P; adb shell run-as $P rm -rf files/fotos; adb shell am start -W -n $P/.MainActivity >/dev/null; sirve sol 30; A=$(reserva); sirve sol 2 cortada; A=$(reserva); sleep 20; B=$(reserva); echo "cortada: $A $B, a medias: $(adb shell run-as $P ls files/fotos | grep -c tmp)"; ok "10. las cortadas no se guardan" '[ "$B" -le "$((A+1))" ] && [ "$B" -lt 200 ] && [ "$A" -gt 5 ]'; sirve sol 30; C=$(reserva); echo "$C"; ok "10. y luego sigue donde iba" '[ "$C" -gt "$B" ]'
for i in $(seq 70); do [ "$(reserva)" -ge "$(grep -vc "^#" app/src/main/assets/reserva.txt)" ] && break; sleep 10; done; T=$(reserva); echo "reserva: $T, $(adb shell run-as $P du -sh files/fotos)"; ok "10. la reserva entera" '[ "$T" = "$(grep -vc "^#" app/src/main/assets/reserva.txt)" ]'; ok "la reserva se pide diciendo quién es" 'grep RESERVA peticiones.txt | tail -1 | grep -q Grabadora/'; PED=$(grep -c RESERVA peticiones.txt); sleep 10; ok "y ya no se pide nada más" '[ "$(grep -c RESERVA peticiones.txt)" = "$PED" ]'
UNA=$(adb shell run-as $P ls files/fotos | grep -m1 "jpg$" | tr -d "\r"); adb shell run-as $P mv files/fotos/$UNA files/fotos/${UNA%.jpg}_21_30_40.jpg; adb shell am force-stop $P; adb shell am start -W -n $P/.MainActivity >/dev/null; sleep 20; ok "las fotos ya bajadas con la versión de antes siguen valiendo" '[ "$(reserva)" = "$T" ] && [ "$(grep -c RESERVA peticiones.txt)" = "$PED" ]'
echo "== 5. Unsplash falla"; H=10; for f in clave limite vacia rota lenta; do H=$((H+1)); olvida; echo $f > fmodo.txt; pone 0116${H}012027.00; sirve sol 16 $f; [ $f = lenta ] && sleep 20; echo "$f: $(ult)"; ult | grep -q "CC\|Dominio" || NO6=1; txt | grep -qi "error\|límite" && NO6=1; done; ok "5. clave mala, límite, sin resultados, rota y lenta: entra la reserva" '[ -z "$NO6" ]'
echo "== 4. tres días sin wifi"; adb shell svc wifi disable; calla; olvida; adb shell log -t grab '"foto: EMPIEZA"'; for d in 18 19 20; do for h in $(seq -w 0 23); do pone 01$d${h}302027.00; echo "foto: HORA $h" | adb shell 'read x; log -t grab "$x"'; sleep 4; done; done; fl > tres.txt; cat > tres.py <<'P'
import re
def jh(s):
    h = 0
    for c in s: h = (h * 31 + ord(c)) & 0xffffffff
    return '%08x' % h
R = {jh(l.split('|')[0]): l.split('|') for l in open('app/src/main/assets/reserva.txt') if l[0] != '#'}
h = None; V = []; mal = []
L = open('tres.txt').read().split('\n'); L = L[max(i for i, l in enumerate(L) if 'EMPIEZA' in l) + 1:]
for l in filter(None, L):
    if 'HORA' in l: h = int(l.split()[-1]); continue      # se apunta después de cambiar la hora: la foto puede salir justo antes
    V.append((h, l.split()[1]))
if V and V[0][1][0] == 'u': V = V[1:]      # una que estaba a medio llegar al quitar el wifi
ids = [i for _, i in V]; print([(a, b) for a, b in V][:100] if len(V) != 72 else ''); print('fotos', len(ids), 'distintas', len(set(ids)))
from datetime import datetime
import subprocess
N = {**{x: 'n' for x in list(range(0, 7)) + list(range(19, 24))}, **{x: 'd' for x in range(10, 16)}}
i = -1
for n, (h, f) in enumerate(V):
    H = n % 24 if len(V) == 72 else -1
    if H in N and N[H] not in R[f][4]: mal.append((H, f, R[f][4]))
t = [R[f][5] for f in ids]; print('no pegan con la hora:', mal, '; dos seguidas del mismo tipo:', sum(a == b for a, b in zip(t, t[1:])))
raise SystemExit(0 if len(ids) == 72 and len(set(ids)) == 72 and not mal else 1)
P
ok "4. 72 horas: 72 fotos, ninguna repetida y todas pegan con la hora" 'python3 tres.py'
olvida; adb shell am force-stop $P; adb shell am start -W -n $P/.MainActivity >/dev/null; for n in 1 2 3 4 5; do sleep 2; txt | grep -q Foto: && break; done; echo "vuelta $n"; sleep 2; foto m_sin_wifi; ok "4. encendida sin wifi: también hay foto" 'txt | grep -q "Foto:"'; adb shell svc wifi enable; sirve sol 75; ult; pone 012100302027.00; sleep 12; ult; ok "4. vuelve el wifi: otra vez nuevas" 'ult | grep -q Unsplash'
echo "== 3 y 2. 24 cambios seguidos grabando"; abre prueba2.apk; quita; adb shell run-as $P sh -c "'rm -rf files/rec'"; pon; sleep 5; M0=$(mem); A=$(size); for h in $(seq -w 0 23); do pone 0123${h}102027.00; sleep 3; [ $h = 12 ] && M1=$(mem); done; sleep 8; M2=$(mem); echo "memoria: $M0 $M1 $M2 kB"; ok "3. la memoria no crece" '[ "$M2" -lt "$((M1+M1/5))" ]'; ok "3. y sigue grabando" 'rec || txt | grep -q Paused'
pone 012410002027.00; quita; adb shell run-as $P sh -c "'rm -rf files/rec'"; sirve lento 3; pon; for i in 1 2 3; do desliza izq; adb shell input tap 500 400; sleep 1; nombre; toca "$(sitio "$ANA")"; sleep 1; adb shell input text val; sleep 2; toca "$(sitio 'Valencia [^"]*')"; sleep 3; desliza der; pone 01241$((i+1))002027.00; sleep 2; pone 012410$((i*2+10))2027.00; nombre; toca "$(sitio 'Zúrich [^"]*')"; sleep 4; done; ok "2. tocar, deslizar y cambiar de sitio: sigue grabando" 'rec && crece'
echo "2. trozos: $(adb shell run-as $P ls files/rec | wc -l)"; ok "2. y es la misma grabación, sin cortes" '! adb shell run-as $P sh -c "\"cat files/rec/*/end\"" | grep -qv sigue'
quita; adb shell run-as $P sh -c "'rm -rf files/rec'"; pon; echo cortado > modo.txt; for i in 1 2 3 4 5 6; do desliza izq; adb shell input tap 500 400; sleep 8; adb shell input swipe 300 300 300 300 1200; sleep 12; done; quita; adb exec-out run-as $P tar cf - -C files rec > rec_m.tar; ok "2. ni un hueco en el audio" 'python3 partes.py rec_m.tar'
adb shell locksettings set-pin 4826; pon; nombre; dt; sleep 3; ok "2. cuatro toques sobre la lista: pide el PIN" 'txt | grep -q "text=.PIN."'; sleep 14; adb shell locksettings clear --old 4826; quita
echo "== 10. casi sin espacio"; sirve sol 3; pon; libre(){ adb shell df -k /data | tail -1 | awk '{print $4}'; }; L=$(libre); A=$(reserva); adb shell "fallocate -l $(((L-600000)*1024)) /data/local/tmp/lleno"; echo "libre: $L -> $(libre) kB"; adb shell am force-stop $P; adb shell am start -W -n $P/.MainActivity >/dev/null; sleep 14; B=$(reserva); ok "10. sin espacio: suelta fotos" '[ "$B" -lt "$A" ] && [ "$B" -gt 100 ]'; echo "fotos $A -> $B"; pon; ok "10. y graba, con foto puesta" 'rec && crece && [ -n "$(ult)" ]'; adb shell rm /data/local/tmp/lleno; quita
adb shell run-as $P mv shared_prefs/grab.xml shared_prefs/grab.bak; adb shell am force-stop $P; adb shell am start -W -n $P/.MainActivity >/dev/null; sleep 12; foto m_codigo; ok "con el código de vincular, ni foto ni tiempo" 'txt | grep -q "text=.Código." && [ -z "$(bloque)" ] && ! txt | grep -q "Foto:"'
adb shell am force-stop $P; adb shell run-as $P mv shared_prefs/grab.bak shared_prefs/grab.xml; calla
. ./prueba_noche.sh
# con las direcciones de verdad. La llave de prueba no vale para las nuevas: tiene que entrar la reserva
adb shell "date $(TZ=Europe/Zurich date +%m%d%H%M%Y.%S) >/dev/null; am broadcast -a android.intent.action.TIME_SET >/dev/null"; adb shell run-as $P rm -rf files/fotos; olvida; abre prueba4.apk; sleep 75; adb logcat -d | grep " grab " | tail -12 | cut -c1-220; echo "de verdad: $(reserva) fotos; $(bloque | cut -c1-90)"; ok "Open-Meteo de verdad" 'bloque | grep -q "Zúrich · Hoy"'; ok "Wikimedia de verdad: se bajan y sale una" '[ "$(reserva)" -ge 5 ] && ult | grep -q "CC\|Dominio"'; ok "y los avisos de verdad se leen sin fallo" '! adb logcat -d --pid=$(adb shell pidof $P | tr -d "\r") | grep -q "grab.*avisos:"'
abre prueba3.apk; sleep 15; foto t_vertical; ok "en vertical, la franja al ancho que hay" 'read i j k l < <(donde); [ "$i" = 0 ] && [ "$k" = 640 ]'
adb logcat -d | grep -E "pantalla: |tiempo: |FATAL" | sort | uniq -c | head; adb shell wm size reset; adb shell wm density reset; abre prueba1.apk
