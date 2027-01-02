#!/bin/bash
# La abejita del reloj, que abre Zuzú de un toque (1.29), en Android 10 y a la medida de la tablet
source <(sed -n '1,/^panel()/p' prueba.sh); source <(sed -n '2,/^SV=/p' prueba_marco.sh | sed '$d'); source <(grep -E '^(zm|botones|aviso|fijada|contesta|pulsa|jugando|pet|ui_|menu|abejita|zuzu|abierta|atras|letra|inicia|quieta)\(\)|^T=' prueba_zuzu.sh); source <(grep -E '^(hay|una|nada|pin)\(\)' prueba_toques.sh)
python3 -c 'from skimage import data' 2>/dev/null || pip install -q scikit-image 2>&1 | tail -1; python3 -c 'from skimage import data; data.astronaut()'
adb root; sleep 4; adb wait-for-device; botones; : > peticiones.txt; SV=; rm -f autor.txt
adb shell settings put global auto_time 0; adb shell setprop persist.sys.timezone Europe/Zurich; adb shell svc data disable; adb shell svc wifi enable; adb shell wm size 640x1024; adb shell wm density 128
adb install -r -g prueba1.apk; pone 012010002027.00; adb shell am start -W -n $P/.MainActivity >/dev/null; sleep 5; foto a_codigo; ok "A10. sin vincular no está" 'txt | grep -q "Código" && [ -z "$(abejita)" ]'; adb shell am force-stop $P
adb shell run-as $P mkdir -p shared_prefs; echo '<?xml version="1.0" encoding="utf-8" standalone="yes" ?><map><string name="token">prueba</string></map>' | adb shell run-as $P sh -c "'cat > shared_prefs/grab.xml'"
# dónde está cada cosa, y que nada pise a nada: abejita, bloque de la hora, crédito y franja
lugar(){ for _ in 1 2 3; do ui_ > u.xml; grep -q Zúrich u.xml && break; sleep 2; done; python3 - <<'P'
import re
n = [(re.search(r'text="([^"]*)"', x)[1], re.search(r'content-desc="([^"]*)"', x)[1], tuple(map(int, re.search(r'bounds="\[(\d+),(\d+)\]\[(\d+),(\d+)\]', x).groups()))) for x in re.findall(r'<node [^>]*>', open('u.xml').read())]
f = lambda p, k=0: next((x[2] for x in n if re.fullmatch(p, x[k])), None)
z, cr, fr = f('Zuzú', 1), f('Foto: .*'), f('.* · .*', 1); b = [x for x in (f(r'\d+:\d\d'), f(r'−?\d+°'), f('rec'), f(r'\w+, \d+ de .*')) if x]; mal = []
def di(c, s):
    if not c: mal.append(s)
di(z and cr and fr and len(b) == 4, f'falta algo {z} {cr} {fr} {len(b)}')
if not mal:
    B = (min(x[0] for x in b), min(x[1] for x in b), max(x[2] for x in b), max(x[3] for x in b)); d = B[0] > 1024 - B[2]; junto = lambda a, c, m=0: a[0] < c[2] + m and c[0] < a[2] + m and a[1] < c[3] + m and c[1] < a[3] + m
    di((z[0] + z[2] < 1024) == d, 'no está al otro lado'); di(z[1] <= 142 and z[3] <= 320, 'no está arriba'); di(z[0] >= 29 and z[2] <= 995 and z[1] >= 29, 'se sale'); di(abs((z[3] - z[1]) / (z[2] - z[0]) - .9) < .02, 'deformada')
    for c, s in ((B, 'la hora'), (cr, 'el crédito'), (fr, 'la franja')): di(not junto(z, c, 8 if s == 'la hora' else 0), 'pisa ' + s)
    di(not junto(cr, B), 'el crédito pisa la hora'); di(not junto(cr, fr), 'el crédito pisa la franja'); di(cr[0] >= 20 and cr[2] <= 1004 and cr[2] - cr[0] > 60 and cr[3] - cr[1] >= 12, f'el crédito no cabe {cr}')
    e = (2 if B[1] > 100 else 0) + d; print('esquina', e, 'abejita', z, 'bloque', B, 'crédito', cr); open('esquina.txt', 'w').write(str(e))
print('; '.join(mal)); raise SystemExit(bool(mal))
P
}
inicia; zm normal; echo "== A1"; D=1; : > esquinas.txt
for e in 0 1 2 3; do for g in 7 -12; do D=$((D+1)); pone 01$(printf %02d $D)18302027.00; sirve fijo$g 16 esq$e; rec || pon; foto a_${e}_$g; lugar || { sleep 4; echo otra vez; lugar; } || NO1=1; cat esquina.txt >> esquinas.txt; echo >> esquinas.txt; ult; done; done
sort -n esquinas.txt | uniq -c; ok "A1 y A4. arriba, al otro lado, entera y sin pisar nada, también con −12° y 18:30" '[ -z "$NO1" ]'; ok "A1. vistas las cuatro posiciones" '[ "$(grep . esquinas.txt | sort -u | wc -l)" = 4 ]'
echo "== A2"; echo "Maximiliana Wolfeschlegelsteinhausen de la Santísima Trinidad y Bergerdorff-Montgomery" > autor.txt
for e in 0 1 2 3; do D=$((D+1)); pone 01$(printf %02d $D)18302027.00; sirve fijo-12 16 esq$e; rec || pon; foto a_largo$e; lugar || { sleep 4; echo otra vez; lugar; } || NO2=1; done; rm autor.txt; ok "A2. el crédito largo no pisa nada y se lee" '[ -z "$NO2" ]'
echo "== A3"; D=$((D+1)); pone 01$(printf %02d $D)10002027.00; sirve fijo7 18 cara; foto a_cara; lugar || NO3=1; ult; ok "A3. con una cara en su sitio, no la tapa" '[ -z "$NO3" ] && ult | grep -q "caras [1-9]" && ! ult | grep -q molesta'
D=$((D+1)); pone 01$(printf %02d $D)10002027.00; sirve fijo7 18 caras; foto a_caras; lugar; r=$?; ult; ok "A3. con caras por todas partes, sale y queda apuntado" '[ $r = 0 ] && ult | grep -q molesta'
echo "== A5"; D=$((D+1)); pone 01$(printf %02d $D)10002027.00; sirve fijo7 16 normal; quita; quieta; dt; sleep 2; T0=$(date +%s); ok "A5. empieza" una; zuzu 12; for j in 1 2 3 4 5 6; do ve Borrar && break; sleep 2; done; for i in 1 2 3; do letra ABCDEFGH; sleep 4; jugando && break; for j in 1 2 3 4 5 6 7 8; do toca "$(sitio Borrar)"; done; done; foto a_dentro; ok "A5. un toque la abre grabando, fijada y con rec" 'jugando && rec && fijada'
atras; sleep 2; foto a_vuelta; ok "A5. al salir, el reloj, sin fijar y grabando" '! abierta && rec && ! fijada'; zuzu 5; atras; zuzu 5; atras; quita; T1=$(date +%s); sleep 2
adb shell run-as $P sh -c "'ls -t files/rec | head -1'" | tr -d '\r' > u.dir; adb exec-out run-as $P sh -c "'cat files/rec/$(cat u.dir)/*.part files/rec/$(cat u.dir)/*.aac 2>/dev/null'" > u.aac; adb shell run-as $P ls -l files/rec/$(cat u.dir); python3 - $((T1-T0)) <<'P' && OK5=1
import sys
b = open('u.aac', 'rb').read(); i = n = malos = 0; HZ = [96000, 88200, 64000, 48000, 44100, 32000, 24000, 22050, 16000, 12000, 11025, 8000]; hz = 0
while i + 7 < len(b):
    if b[i] == 255 and b[i + 1] & 0xF6 == 0xF0: l = (b[i + 3] & 3) << 11 | b[i + 4] << 3 | b[i + 5] >> 5; hz = HZ[b[i + 2] >> 2 & 15]; n += 1; i += max(l, 7)
    else: malos += 1; i += 1
s = n * 1024 / hz if hz else 0; t = int(sys.argv[1]); print(f'{len(b)} bytes, {n} trozos a {hz}: {s:.1f} s de audio; por el reloj {t} s; bytes sueltos {malos}'); raise SystemExit(not (malos == 0 and abs(s - t) <= 6))
P
ok "A5. una sola grabación, y el audio dura lo mismo que el rato, abriéndola tres veces" '[ -n "$OK5" ] && [ "$(hay)" = "$((N0+1))" ]'
echo "== A6"; seis(){ read a b c d < <(abejita); t_ 6 90 $(((a+c)/2)) $(((b+d)/2)); sleep 1; contesta 641; sleep 5; }
quieta; seis; foto a_seis; ok "A6. seis toques rápidos, sin grabar: abierta, y ni empieza" 'abierta && [ "$(hay)" = "$N0" ] && ! pin'; atras; ok "A6. y una sola vez: al salir, el reloj" '! abierta'; pon; quieta; seis; ok "A6. grabando: ni para ni pide el PIN" 'abierta && ! pin && igual_'; atras; ok "A6. y se sale igual" '! abierta && rec'
echo "== A7"; quieta; read a b c d < <(abejita); fx=300; [ $a -lt 400 ] && fx=700; tanda "Tap($fx,300,40)" 120 "Tap($fx,300,40)" 120 "Tap($fx,300,40)" 120 "Tap($(((a+c)/2)),$(((b+d)/2)),40)"; sleep 1; contesta 641; sleep 4; ok "A7. tres fuera y uno en ella: ni para" 'abierta && igual_ && ! pin'; atras
for q in "$((a+(c-a)*3/10)) $((b+(d-b)*12/100))" "$((a+(c-a)*16/100)) $((b+(d-b)*42/100))" "$((a+2)) $((d-3))"; do adb shell input tap $q; contesta 641; sleep 4; abierta || { NO7=1; echo "no abre en $q"; }; atras; done; ok "A7. en una antena, en un ala y en el borde, también" '[ -z "$NO7" ]'
echo "== A10"; menu; foto a_info; ok "A10. dejar pulsado: la información sin Zuzú, y la abejita se quita" 'txt | grep -q Open-Meteo && ! ui_ | grep -q "Zuzú"'; sleep 11; ok "A10. y vuelve" '[ -n "$(abejita)" ]'
nombre; ok "A10. con la lista de sitios, tampoco está" 'txt | grep -q "Añadir otro" && [ -z "$(abejita)" ]'; adb shell input tap $fx 620; sleep 2; txt | grep -q "Añadir otro" && { adb shell input keyevent 4; sleep 31; }; ok "A10. y vuelve" '[ -n "$(abejita)" ]'
A=$(bloque); desliza izq; ok "A10. deslizar cambia de día, y ella sigue" '[ "$(bloque)" != "$A" ] && [ -n "$(abejita)" ] && rec'; desliza der; read a b c d < <(abejita); adb shell input swipe $(((a+c)/2)) $(((b+d)/2)) $(((a+c)/2)) $(((b+d)/2)) 1200; contesta 641; sleep 4; ok "A10. dejar pulsada la abejita: la abre, sin la información" 'abierta && ! txt | grep -q Open-Meteo'; atras; ok "A10. y no queda fijada" '! fijada && rec'
echo "== A9"; quieta; adb shell locksettings set-pin 4826; dt; sleep 3; ok "A9. grabando, cuatro toques fuera: pide el PIN" pin; adb shell input text 4826; adb shell input keyevent 66; sleep 4; ok "A9. y con él, para" '! rec'; quieta; t_ 4 120 $fx 300; sleep 3; ok "A9. parada, cuatro toques fuera: empieza" una; adb shell locksettings clear --old 4826
echo "== A8"; brilla(){ read a b c d < <(abejita); python3 - foto_$1.png $a $b $c $d <<'P'
import sys
from PIL import Image
a, b, c, d = map(int, sys.argv[2:6]); i = Image.open(sys.argv[1]).convert('RGB'); print(max(min(p) for p in i.crop((a, b, c, d)).getdata()))
P
}
pone 012410002027.00; sirve fijo5 16 normal; foto a_dia; X=$(brilla a_dia); pone 012421002027.00; sirve fijo5 34 normal; rec || pon; sleep 33; foto a_noche; Y=$(brilla a_noche); read a b c d < <(sitio "$RELOJ" | cut -d' ' -f1-4); H=$(python3 -c "from PIL import Image; print(max(min(p) for p in Image.open('foto_a_noche.png').convert('RGB').crop(($a,$b,$c,$d)).getdata()))"); echo "blanco de día $X, de noche $Y; la hora $H"; ok "A8. de noche se apaga como la hora" '[ "$X" -ge 250 ] && [ $((Y-H)) -le 12 ] && [ $((H-Y)) -le 12 ]'
quieta; zuzu 6; ok "A8. y el toque la abre" 'abierta && igual_'; atras; ok "A8. y se sale" '! abierta && rec'
# ---- los grados sin perder fotos: con cada forma, dónde queda cada cosa. $1, la forma; $2, los grados que tienen que salir (o «no») ----
forma(){ for _ in 1 2 3; do ui_ > u.xml; grep -q Zúrich u.xml && break; sleep 2; done; python3 - "$@" <<'P'
import re, sys
n = [(re.search(r'text="([^"]*)"', x)[1], re.search(r'content-desc="([^"]*)"', x)[1], tuple(map(int, re.search(r'bounds="\[(\d+),(\d+)\]\[(\d+),(\d+)\]', x).groups()))) for x in re.findall(r'<node [^>]*>', open('u.xml').read())]
f = lambda p, k=0: next((x[2] for x in n if re.fullmatch(p, x[k])), None)
q, g = int(sys.argv[1]), sys.argv[2]; h, r, fe, fr, G = f(r'\d+:\d\d'), f('rec'), f(r'\w+, \d+ de .*'), f('.* · .*', 1), [x for x in n if re.fullmatch(r'−?\d+°', x[0])]; cab = next((x[1] for x in n if ' · ' in x[1]), ''); mal = []
def di(c, s):
    if not c: mal.append(s)
di(h and r and fe, 'falta algo')
if g == 'no': di(not G and '°' not in cab, 'hay grados')
elif q == 4: di(not G, 'también con la hora'); di(' ' + g.replace('−', '-') + '.' in cab, 'no están en la franja ' + cab)
else:
    di(len(G) == 1 and G[0][0] == g, f'grados {[x[0] for x in G]}'); di('°' not in cab, 'dos veces ' + cab)
    if not mal:
        b = G[0][2]; a = b[3] - b[1]; print('grados', b, 'hora', h, 'rec', r)
        if q == 2: di(b[1] >= h[3] + 8 and b[3] + 6 <= r[1], 'no van entre la hora y rec'); di(a >= 30, f'pequeños {a}')
        else: di(b[3] == h[3] and (b[0] >= h[2] + 10 if q != 2 else 1), 'no están en la línea'); di(a == h[3] - h[1] if q == 1 else 30 <= a < h[3] - h[1], f'alto {a}')
B = [x for x in (h, r, fe) if x] + [x[2] for x in G]
if h: di(min(x[0] for x in B) >= 29 and max(x[2] for x in B) <= 995 and min(x[1] for x in B) >= 29, 'se sale'); di(not fr or max(x[3] for x in B) <= fr[1], 'pisa la franja')
if h: open('hora.xy', 'w').write(f"{(h[2] if h[0] > 1024 - h[2] else h[0])} {h[1]}" if q in (2, 4) else f"{'d' if max(x[2] for x in B) > 990 else 'i'} {h[1]}")
print('; '.join(mal)); raise SystemExit(bool(mal))
P
}
echo "== B1"; : > formas.txt
for q in 1 2 3 4; do D=$((D+1)); [ $D -gt 28 ] && D=2; pone 02$(printf %02d $D)10002027.00; sirve fijo7 18 forma$q; rec || pon; foto b_forma$q; ult | grep -o "forma.*" | tee -a formas.txt; ult | grep -q "forma $q " || NB1=1; forma $q 7° && lugar || NB1=1; lee_rec b_forma$q || NB1=1; echo
 pone 02$(printf %02d $D)20002027.00; sirve fijo-12 18 forma$q; rec || pon; foto b_frio$q; ult | grep -q "forma $q " || { echo "salió: $(ult)"; NB2=1; }; forma $q −12° && lugar || NB2=1; done
ok "B1. las cuatro formas: en su sitio, sin pisar nada, una sola vez y rec con 4,5 o más" '[ -z "$NB1" ]'; ok "B2. y con −12° a las 20:00" '[ -z "$NB2" ]'
# con la misma foto cambian los grados: se pasa a otro sitio donde también es de día y hace el mismo tiempo
echo "== B4"; otro_=Lima; nombre; toca "$(sitio "$ANA")"; sleep 2; adb shell input text lima; sleep 3; toca "$(sitio 'Lima.*')"; sleep 8; nombre; toca "$(sitio 'Zúrich.*')"; sleep 8
for q in 1 2 3 4; do D=$((D+1)); [ $D -gt 28 ] && D=2; d=02$(printf %02d $D); pone ${d}15002027.00; sirve fijo3 20 forma$q; rec || pon; forma $q 3° || NB4=1; cp hora.xy uno.xy; A=$(ult); echo "$A"
 for m in 1511 1559; do pone $d${m}2027.00; sleep 4; forma $q 3° || NB4=1; cmp hora.xy uno.xy || NB4=1; done; pone ${d}15102027.00; sirve fijo-12 1 forma$q; nombre; toca "$(sitio "$otro_.*")"; sleep 9; foto b_cambia$q; forma $q −12° || NB4=1; cmp hora.xy uno.xy || NB4=1; [ "$(ult)" = "$A" ] || { echo "ha cambiado la foto: $(ult)"; NB4=1; }; [ $otro_ = Lima ] && otro_=Zúrich || otro_=Lima; done
ok "B4. la misma foto: ni la forma ni la esquina cambian con los minutos ni con los grados" '[ -z "$NB4" ]'
echo "== B3"; quita; adb shell svc wifi disable; calla; D=$((D+3)); [ $D -gt 28 ] && D=2; pone 03$(printf %02d $D)10002027.00; sleep 25; foto b_sin; ok "B3. sin dato del tiempo: la hora sola" '[ -z "$(bloque)" ] && ! txt | grep -q "°"'; adb shell svc wifi enable; sleep 6; sirve fijo9 25 forma1; foto b_con; ok "B3. y al volver, los grados" 'txt | grep -q "text=\"9°\"" || bloque | grep -q " 9°\."'
adb logcat -d | grep -E "FATAL|E AndroidRuntime|pantalla: |caras: " | grep -v "	at " | tail -5; calla; exit $F
