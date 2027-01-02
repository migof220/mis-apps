#!/bin/bash
# Empezar y parar con cuatro toques (1.27), en Android 10 y a la medida de la tablet
source <(sed -n '1,/^panel()/p' prueba.sh); source <(sed -n '2,/^SV=/p' prueba_marco.sh | sed '$d'); source <(grep -E '^(zm|botones|aviso|fijada|contesta|pulsa|jugando|pet|ui_|menu|abejita|zuzu|abierta|atras|letra|inicia|quieta)\(\)|^T=' prueba_zuzu.sh)
adb root; sleep 4; adb wait-for-device; botones; : > peticiones.txt; SV=
hay(){ adb shell run-as $P ls files/rec | wc -l; }
una(){ rec && [ "$(hay)" = "$((N0+1))" ]; }          # ha empezado, y una sola vez
nada(){ ! rec && [ "$(hay)" = "$N0" ] && ! pin; }
pin(){ txt | grep -qE 'text="PIN"|PQRS'; }
dos_(){ local L=() i; for ((i=0;i<$1;i++)); do L+=("PinchZoom(300,300,300,300,500,300,500,300,1)" 120); done; tanda "${L[@]}"; }
adb shell settings put global auto_time 0; adb shell setprop persist.sys.timezone Europe/Zurich; adb shell svc data disable; adb shell svc wifi enable; adb shell wm size 640x1024; adb shell wm density 128
adb install -r -g prueba1.apk; adb shell run-as $P mkdir -p shared_prefs; pone 012010002027.00
echo '<?xml version="1.0" encoding="utf-8" standalone="yes" ?><map><string name="token">prueba</string></map>' | adb shell run-as $P sh -c "'cat > shared_prefs/grab.xml'"
inicia; sirve sol 30; sleep 15; adb shell locksettings set-pin 4826
echo "== C1"; quieta; dt; sleep 2; cat tanda.log | tail -3; foto c_rec; ok "C1. cuatro toques: empieza una vez, con rec" una
echo "== C2 grabando"; quieta; t_ 2; sleep 2; A=$(txt); t_ 3; sleep 2; echo "$A $(txt)"; ok "C2. grabando, dos y tres toques: ni para ni pide nada" 'rec && ! pin && igual_'
echo "== C5"; quieta; dt; sleep 2; ok "C5. grabando, cuatro: pide el PIN" pin; ok "C5. y mientras, graba" crece; sleep 12; ok "C5. a los 15 s, el reloj y la misma grabación" 'rec && igual_'
dt; sleep 3; adb shell input text 4826; adb shell input keyevent 66; sleep 4; ok "C5. con el PIN, para" '! rec && ! pin'
echo "== C2 parada"; quieta; t_ 2; sleep 2; t_ 3; sleep 2; ok "C2. parada, dos y tres toques: nada" nada
lista_(){ ui_ | grep -q "$ANA"; }
echo "== C3"; quieta; t_ 4 1000; sleep 2; ok "C3. cuatro a uno por segundo: nada" nada
echo "== C4"; quieta; t_ 12 80; sleep 3; ok "C4. doce muy rápidos: empieza una vez y no pide parar" 'una && ! pin'; quita_(){ dt; sleep 3; adb shell input text 4826; adb shell input keyevent 66; sleep 4; }; quita_
quieta; t_ 12 260; sleep 3; ok "C4. doce más despacio, unos 4 s: también una vez" 'una && ! pin'; quita_
echo "== C6"; quieta; dos_ 10; sleep 2; tail -2 tanda.log; ok "C6. diez golpes con dos dedos: nada" nada
quieta; tanda "Tap(300,300,40)" 120 "Tap(300,300,40)" 120 "Tap(300,300,40)" 120 "PinchZoom(300,300,300,300,500,300,500,300,1)"; sleep 2; ok "C6. tres, y el cuarto con dos dedos: nada" nada
echo "== C7"; quieta; tanda "Tap(14,14,40)" 150 "Tap(1010,14,40)" 150 "Tap(60,600,40)" 150 "Tap(960,590,40)"; sleep 3; ok "C7. en las cuatro esquinas, en horizontal" una; quita_
echo "== C9"; quieta; X=$(nombre >/dev/null; sleep 1; lista_ && echo si); foto c_lista; ok "C9. un toque en el nombre abre los sitios" '[ "$X" = si ]'; dt; sleep 3; ok "C9. cuatro sobre la lista: empieza" una; quita_; adb shell input tap 800 420; sleep 2; ok "C9. y un toque fuera la cierra" '! lista_'
foto c_dia0; desliza izq; sleep 1; foto c_dia1; txt | tr '"' '\n' | grep -i "mañana\|jue" | head -3; ok "C9. deslizar cambia de día y no empieza" '! cmp -s foto_c_dia0.png foto_c_dia1.png && ! rec'; menu; ok "C9. dejar pulsado abre el cuadro" 've "Buscar act"'; sleep 16
echo "== C8"; zuzu 12; for i in 1 2 3 4 5 6; do ve Borrar && break; sleep 2; done; letra ABCDEFGH; sleep 6; foto c_zuzu; ok "C8. Zuzú, abierta" jugando; quieta; t_ 20 120 150 450; sleep 2; ok "C8. parada, veinte toques: ni empieza" 'abierta && [ "$(hay)" = "$N0" ]'; atras; dt; sleep 3; ok "C8. al volver, cuatro: empieza" 'una'
quieta; zuzu 12; t_ 20 120 150 450; sleep 2; ok "C8. grabando, veinte toques: ni para ni pide el PIN" 'abierta && ! pin && igual_'; atras; dt; sleep 2; ok "C8. y al volver, cuatro: pide el PIN" pin; adb shell input text 4826; adb shell input keyevent 66; sleep 4; ok "C8. y para" '! rec'
echo "== C7 vertical"; adb shell locksettings clear --old 4826; adb shell am force-stop $P; adb install -r -g prueba3.apk; inicia 6; foto c_vertical; quieta; tanda "Tap(14,14,40)" 150 "Tap(626,14,40)" 150 "Tap(60,980,40)" 150 "Tap(600,960,40)"; sleep 3; foto c_vertical2; ok "C7. en las cuatro esquinas, en vertical" una; dt; sleep 3; ok "C5. sin PIN en la tablet, cuatro: para" '! rec'
calla; exit $F
