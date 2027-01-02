#!/bin/bash
# Los grados al lado de la hora, en Android 10 y a la medida de la tablet
source <(sed -n '1,/^panel()/p' prueba.sh); source <(sed -n '2,/^SV=/p' prueba_marco.sh | sed '$d'); source <(grep -E '^(inicia|ui_)\(\)' prueba_zuzu.sh)
adb root; sleep 4; adb wait-for-device; : > peticiones.txt; SV=
adb shell settings put global auto_time 0; adb shell setprop persist.sys.timezone Europe/Zurich; adb shell svc data disable; adb shell svc wifi enable; adb shell wm size 640x1024; adb shell wm density 128
adb install -r -g prueba1.apk; adb shell run-as $P mkdir -p shared_prefs; pone 012009302027.00
echo '<?xml version="1.0" encoding="utf-8" standalone="yes" ?><map><string name="token">prueba</string></map>' | adb shell run-as $P sh -c "'cat > shared_prefs/grab.xml'"
GR='−?[0-9]+°'
# dónde está cada cosa: [hora, grados, rec, fecha, crédito, franja]
cosas(){ for _ in 1 2 3; do ui_ > u.xml; grep -q Zúrich u.xml && break; sleep 1; done; python3 - "$@" <<'P'
import re, sys
n = [(re.search(r'text="([^"]*)"', x)[1], re.search(r'content-desc="([^"]*)"', x)[1], tuple(map(int, re.search(r'bounds="\[(\d+),(\d+)\]\[(\d+),(\d+)\]', x).groups()))) for x in re.findall(r'<node [^>]*>', open('u.xml').read())]
f = lambda p, k=0: next((x[2] for x in n if re.fullmatch(p, x[k])), None)
h, g, rec, fe, cr, fr = f(r'\d+:\d\d'), f(r'−?\d+°'), f('rec'), f(r'\w+, \d+ de .*'), f('Foto: .*'), f('.* · .*', 1)
t = next((x[0] for x in n if re.fullmatch(r'−?\d+°', x[0])), None); mal = []
def di(c, s):
    if not c: mal.append(s)
di(h and rec and fe and fr, 'falta algo'); di(t == (sys.argv[1] if sys.argv[1] != 'no' else None), f'grados {t}')
if h and fr and rec:
    b = [x for x in (h, g, rec, fe) if x]; B = (min(x[0] for x in b), min(x[1] for x in b), max(x[2] for x in b), max(x[3] for x in b)); d = B[0] > 1024 - B[2]
    di(B[0] >= 29 and B[2] <= 995 and B[1] >= 29, f'se sale {B}'); di(B[3] <= fr[1], 'pisa la franja')
    di(abs((rec[2] - B[2]) if d else (rec[0] - B[0])) <= 8, f'rec no está a su lado {rec} {B}'); di(0 <= rec[1] - h[3] <= 30, 'rec no está debajo'); di(h[3] - h[1] == 117, f'alto {h[3] - h[1]}')      # lo que mide hoy
    if g: di(g[1] == h[1] and g[3] == h[3], 'no están en la misma línea'); di(83 <= g[0] - h[2] <= 91, f'hueco {g[0] - h[2]}')
    if cr: di(cr[2] <= B[0] or cr[0] >= B[2] or cr[1] >= B[3] or cr[3] <= B[1], f'pisa el crédito {cr} {B}'); di(cr[2] - cr[0] > 60, 'crédito sin sitio')
    e = (2 if B[1] > 100 else 0) + d; open('esquina.txt', 'w').write(str(e)); print('esquina', e, 'bloque', B, 'grados', t, 'crédito', cr)
print('; '.join(mal)); raise SystemExit(bool(mal))
P
}
esta(){ for _ in 1 2 3 4 5 6 7 8; do [ -n "$(sitio "$GR")" ] && return; sleep 3; done; }      # al saltar de día, la previsión tarda en llegar
# contraste de los grados y de la hora con lo más claro que tienen alrededor
lee_(){ python3 - foto_$1.png $(sitio "$RELOJ" | cut -d' ' -f1-4) $(sitio "$GR" | cut -d' ' -f1-4) <<'P'
import sys
from PIL import Image
i = Image.open(sys.argv[1]).convert('RGB'); v = list(map(int, sys.argv[2:])); l = lambda v: v / 12.92 if v <= .04045 else ((v + .055) / 1.055) ** 2.4; L = lambda p: .2126 * l(p[0] / 255) + .7152 * l(p[1] / 255) + .0722 * l(p[2] / 255)
r = []
for a, b, c, d in (v[:4], v[4:8]): r.append(1.05 / (max(L(i.getpixel((x, y))) for x in range(a, c) for y in list(range(b - 6, b - 1)) + list(range(d + 1, d + 6))) + .05))
w = [max(min(p) for p in i.crop(tuple(q)).getdata()) for q in (v[:4], v[4:8])]; print('contraste de la hora y de los grados: %.1f y %.1f; blanco' % tuple(r), w); raise SystemExit(0 if min(r) >= 4.5 and min(w) == 255 else 1)
P
}
inicia; echo "== G1"; sirve fijo3 30; pon; D=16
for g in 3 23 -3 -12; do for e in 0 1 2 3; do D=$((D+1)); [ $D -gt 28 ] && D=2; for h in 09:43 23:59; do pone 01$(printf %02d $D)${h/:/}2027.00; sirve fijo$g 14 esq$e; rec || pon; esta; foto g_${g}_${e}_${h%:*}; N=${g/-/−}; cosas "$N°" || { sleep 3; echo otra vez; cosas "$N°"; } || NO1=1; echo "$e $(cat esquina.txt)" >> esquinas.txt; done; done; done
sort esquinas.txt | uniq -c; ok "G1. 3°, 23°, −3° y −12°, a las 9:43 y a las 23:59: en la línea de la hora, sin salirse ni pisar nada" '[ -z "$NO1" ]'; ok "G1. y se han visto las cuatro esquinas" '[ "$(cut -d" " -f2 esquinas.txt | sort -u | wc -l)" = 4 ]'
echo "== G3"; for h in 10 11 12 13; do pone 0122${h}022027.00; sirve fijo$((h*2-10)) 14 nieve; rec || pon; esta; foto g_nieve$h; lee_ g_nieve$h || NO3=1; lee_rec g_nieve$h || NO3=1; echo; done; ok "G3. sobre una foto blanca: la hora y los grados, 4,5 o más, y rec también" '[ -z "$NO3" ]'
echo "== G4"; sirve fijo7 20; bloque; ok "G4. la franja de hoy empieza por el sitio" 'bloque | grep -q "content-desc=\"Zúrich · Hoy\. "'; desliza izq; bloque; foto g_manana; ok "G4. la de mañana, con máxima y mínima, y el número grande no cambia" 'bloque | grep -qE "Mañana, [^\"]* -?[0-9]+° / -?[0-9]+°\. " && cosas "7°"'; desliza der
nombre; foto g_lista; ok "G4. tocar el sitio abre la lista, con rec sin tapar y sin los grados" 'txt | grep -q "Añadir otro" && rec && ! txt | grep -q "text=\"7°\""'; adb shell input tap 800 420; sleep 2; adb shell input tap 300 400; sleep 2; txt | grep -q "Añadir otro" && { adb shell input tap 980 620; sleep 2; }; ok "G4. y al cerrarla vuelven" 'cosas "7°"'
echo "== G5"; A=; for m in 09:09 09:10 09:59 10:00 10:01 11:11; do pone 0123${m/:/}2027.20; sleep 4; A="$A $(sitio "$RELOJ" | awk '{print $4-$2}')"; done; echo "altos: $A"; ok "G5. la hora no cambia de tamaño" '[ "$(echo $A | tr " " "\n" | sort -u | wc -l)" = 1 ]'
pone 092312002027.00; sirve fijo-12 14; esta; foto g_fecha; ok "G5. la fecha más larga cabe" 'txt | grep -q "de septiembre de 2027" && cosas "−12°"'
pone 012421002027.00; sirve fijo5 34; rec || pon; sleep 33; foto g_noche; python3 - $(sitio "$RELOJ" | cut -d' ' -f1-4) $(sitio '5°' | cut -d' ' -f1-4) $(sitio rec | cut -d' ' -f1-4) <<'P' && N5=1
import sys
from PIL import Image
v = list(map(int, sys.argv[1:])); i = Image.open('foto_g_noche.png').convert('RGB'); m = [max(min(p) for p in i.crop(tuple(v[k:k + 4])).getdata()) for k in (0, 4, 8)]; print('hora, grados y rec, de noche:', m); raise SystemExit(0 if abs(m[0] - m[1]) <= 6 and m[0] < 190 and m[2] == 255 else 1)
P
ok "G5. de noche los grados se apagan como la hora, y rec no" '[ -n "$N5" ]'
echo "== G2"; quita; calla; adb shell svc wifi disable; pone 012500102027.00; sleep 20; foto g_sin; ok "G2. sin previsión: la hora sola" '[ -z "$(bloque)" ] && ! txt | grep -qE "text=\"$GR\""'
adb shell svc wifi enable; sleep 6; sirve fijo9 20; ok "G2. y al volver, los grados" 'txt | grep -q "text=\"9°\""'
adb logcat -d | grep -E "FATAL|E AndroidRuntime|pantalla: " | grep -v "	at " | tail -5; calla; exit $F
