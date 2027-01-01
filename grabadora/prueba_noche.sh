# De 18:00 a 7:00 la pantalla se oscurece sola (1.25). Lo llama prueba_marco.sh, con sus funciones
brillo(){ adb shell dumpsys window windows | grep -A30 "Window{.*$P/" | grep -oE "sbrt=[0-9.]+" | head -1 | cut -d= -f2; }
clara(){ adb shell input tap 512 90; sleep ${1:-1.5}; }      # un toque donde no hay nada
compara(){ python3 - $1.png $2.png $3 $4 $5 $6 <<'P'
# «rec» en dos capturas: los mismos puntos blancos del todo; y cuánto más oscuro está lo demás
import sys
from PIL import Image, ImageStat
a, b = (Image.open('foto_' + x).convert('RGB') for x in sys.argv[1:3]); q = tuple(map(int, sys.argv[3:7]))
n = [sum(p == (255, 255, 255) for p in i.crop(q).getdata()) for i in (a, b)]
L = [ImageStat.Stat(i.convert('L')).mean[0] for i in (a, b)]
print(f'rec {n[0]} y {n[1]} puntos blancos, pantalla {L[0]:.1f} y {L[1]:.1f}')
raise SystemExit(0 if n[0] > 40 and n[0] == n[1] and L[1] < .5 * L[0] else 1)
P
}
echo "== noche"; adb shell wm size 640x1024; adb shell wm density 128; adb shell svc wifi enable; abre prueba1.apk; quita; pone 012012002027.00; sirve sol 20; B=$(brillo); echo "de día: $B"; ok "N. de día, como siempre" '[ "$B" = 0.3 ]'
mira(){ pone $1; sleep $2; local b=$(brillo); echo "$1 + $2 s: $b"; [ "$b" = "$3" ]; }      # a esa hora, pasados unos segundos
sleep 31; ok "N1. 17:59, aún de día" 'mira 012017592027.00 4 0.3'; ok "N1. 18:01, oscura" 'mira 012018012027.00 4 0.06'; ok "N1. 6:59, oscura" 'mira 012106592027.00 4 0.06'; ok "N1. 7:01, de día" 'mira 012107012027.00 4 0.3'
pone 012017592027.55; sleep 30; B=$(brillo); echo "a mitad: $B"; ok "N1. y el cambio, poco a poco" 'python3 -c "import sys; sys.exit(not .1 < float(\"$B\") < .26)"'
ok "N3. a las 21:00 sin grabar" 'mira 012021002027.00 4 0.06'
echo "== N2"; pon; sleep 33; foto n_oscura; R=$(sitio rec); B=$(brillo); clara 2; foto n_clara; echo "brillo $B, $(compara n_clara n_oscura $R)"; ok "N2. grabando: el brillo no baja, rec igual y lo demás oscuro" '[ "$B" = 0.3 ] && compara n_clara n_oscura $R'
pone 012112002027.00; sleep 12; foto n_dia; RD=$(sitio rec); python3 - $R $RD <<'P' && RB=1 || RB=
import sys
from PIL import Image
# todo lo que es blanco del todo a las 21:00 lo es también a las 12:00, en el mismo punto de la letra; de día, el fondo claro puede redondear a blanco algún punto más del borde
v = list(map(int, sys.argv[1:])); a, b = ([p == (255, 255, 255) for p in Image.open(f).convert('RGB').crop(tuple(q)).getdata()] for f, q in (('foto_n_oscura.png', v[:4]), ('foto_n_dia.png', v[4:])))
print('a las 21:00 y a las 12:00:', sum(a), sum(b)); sys.exit(0 if len(a) == len(b) and sum(a) > 40 and all(y for x, y in zip(a, b) if x) and sum(b) - sum(a) <= 3 else 1)
P
ok "N2. rec, igual que a las 12:00" '[ -n "$RB" ]'
echo "== N4"; quita; pone 012122002027.00; sleep 33; ok "N4. parada, oscura" '[ "$(brillo)" = 0.06 ]'; B=; dt; for i in 1 2 3 4 5 6 7 8; do adb exec-out screencap -p > foto_n4_$i.png; B="$B $(brillo)"; done; echo "al empezar: $B"; ok "N4. al empezar, brillo de día en todo momento" 'rec && ! echo "$B" | grep -q "0\.[012]"'
R=$(sitio rec); python3 - $R <<'P' && RB=1 || RB=
import sys
from PIL import Image
q = tuple(map(int, sys.argv[1:5])); n = [sum(p == (255, 255, 255) for p in Image.open(f'foto_n4_{i}.png').convert('RGB').crop(q).getdata()) for i in range(1, 9)]
print('blancos de rec:', n); sys.exit(0 if len(set(x for x in n if x)) == 1 and n[-1] > 40 else 1)
P
ok "N4. y rec, blanco desde que sale" '[ -n "$RB" ]'; rm -f foto_n4_*; sleep 28; ok "N4. pasado el rato sigue a 0,3" '[ "$(brillo)" = 0.3 ]'; quita; sleep 33; ok "N4. al parar, baja" '[ "$(brillo)" = 0.06 ]'
echo "== N5"; pon; pone 012123592027.40; sleep 34; echo "$(txt | tail -c 120) $(brillo)"; ok "N5. medianoche: en pausa y a 0,06" 'txt | grep -q "Paused until 8:00" && [ "$(brillo)" = 0.06 ]'; pone 012207592027.50; sleep 18; ok "N5. a las 8 sigue sola, de día" 'rec && [ "$(brillo)" = 0.3 ]'; quita
echo "== N6"; pone 012303002027.00; sleep 33; ok "N6. a las 3:00, oscura" '[ "$(brillo)" = 0.06 ]'; clara; ok "N6. un toque la aclara" '[ "$(brillo)" = 0.3 ]'; sleep 20; ok "N6. sigue clara" '[ "$(brillo)" = 0.3 ]'; sleep 12; ok "N6. y a los 30 s, oscura" '[ "$(brillo)" = 0.06 ]'
echo "== N7"; sirve sol 25; nombre; ok "N7. ese toque abre la lista" 'txt | grep -q "Añadir otro"'; toca "$(sitio "$ANA")"; sleep 2; for i in 1 2 3; do adb shell input text a; sleep 14; [ "$(brillo)" = 0.3 ] || NON7=1; done; ok "N7. escribiendo, 45 s clara" '[ -z "$NON7" ] && txt | grep -q "text=\"[Aa]aa"'; sleep 34; ok "N7. al cerrarse, oscura" '! txt | grep -q "text=\"[Aa]aa" && [ "$(brillo)" = 0.06 ]'
echo "== N8"; quita; adb shell am force-stop $P; pone 012402002027.00; adb shell am start -W -n $P/.MainActivity >/dev/null; B=$(brillo); echo "$B"; ok "N8. encendida a las 2:00: oscura desde el principio" '[ "$B" = 0.06 ]'; quita
echo "== N9"; ok "N9. corregida a mano, al día" 'mira 012415002027.00 3 0.3'; ok "N9. y a la noche" 'sleep 30; mira 012423002027.00 3 0.06'; ok "N9. domingo de marzo, 6:58 y 7:02" 'mira 032806582027.00 3 0.06 && mira 032807022027.00 3 0.3'; ok "N9. y a las 17:58 y 18:02" 'mira 032817582027.00 3 0.3 && mira 032818022027.00 3 0.06'; ok "N9. domingo de octubre" 'mira 103106582027.00 3 0.06 && mira 103107022027.00 3 0.3 && mira 103117582027.00 3 0.3 && mira 103118022027.00 3 0.06'
pone 012712002027.00; calla
