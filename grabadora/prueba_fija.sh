#!/bin/bash
# Zuzú con la pantalla fijada (1.28), en Android 10, con los tres botones de Android y a la medida de la tablet
source <(sed -n '1,/^panel()/p' prueba.sh); source <(sed -n '2,/^SV=/p' prueba_marco.sh | sed '$d'); source <(grep -E '^(zm|botones|aviso|fijada|contesta|pulsa|jugando|sale_x|toques_|pet|ui_|menu|abejita|zuzu|abierta|atras|letra|inicia|quieta)\(\)|^T=' prueba_zuzu.sh)
adb root; sleep 4; adb wait-for-device; botones; : > peticiones.txt; SV=; zm normal
adb shell settings put global auto_time 0; adb shell setprop persist.sys.timezone Europe/Zurich; adb shell svc data disable; adb shell svc wifi enable; adb shell wm size 640x1024; adb shell wm density 128
adb install -r -g prueba1.apk; adb shell run-as $P mkdir -p shared_prefs; pone 012010002027.00
echo '<?xml version="1.0" encoding="utf-8" standalone="yes" ?><map><string name="token">prueba</string></map>' | adb shell run-as $P sh -c "'cat > shared_prefs/grab.xml'"
inicia; sirve sol 25
delante(){ adb shell dumpsys activity activities | grep -m1 mResumedActivity | grep -q "$1"; }
barra(){ adb shell input swipe 500 639 500 420 150; sleep .4; }      # saca los botones de Android
firme(){ fijada && abierta && delante $P; }
echo "== F1"; pon; zuzu 12; for i in 1 2 3; do for j in 1 2 3 4 5 6; do ve Borrar && break; sleep 2; done; letra ABCDEFGH; sleep 4; jugando && break; for j in 1 2 3 4 5 6 7 8; do toca "$(sitio Borrar)"; done; done; foto f_dentro; ok "F2. se acepta y queda fijada" 'firme && jugando'; N=$(pet tablet.html)
quieta; barra; foto f_barra; adb shell input tap 407 622; sleep 1; ok "F1. Atrás, un toque en su botón: sigue" firme; barra; t_ 20 90 407 622; sleep 1; ok "F1. veinte seguidos en el botón: sigue" firme
for i in $(seq 20); do echo 4; done | xargs adb shell input keyevent; sleep 1; ok "F1. y veinte de la tecla: sigue" firme
barra; adb shell input swipe 407 622 407 622 2000; sleep 1; ok "F1. mantenido 2 segundos: sigue" firme; pulsa 2000; ok "F1. 2 segundos de la tecla: sigue" firme; sleep 3; ok "F1. y no se acuerda después" firme
barra; adb shell input swipe 407 622 407 622 3600 & sleep 2.9; foto f_boton; wait $!; sleep 1.5; foto f_reloj; ok "F1. mantenido 3 segundos en el botón: el reloj, sin fijar" '! abierta && ! fijada && rec'; ok "F1. todo en la misma grabación" igual_
zuzu 6; pulsa 3200; ok "F1. 3 segundos de la tecla: el reloj, sin fijar" '! abierta && ! fijada && rec'
echo "== F2"; zuzu 6; adb shell input keyevent 3; sleep 2; ok "F2. Inicio: sigue" firme; barra; adb shell input tap 512 622; sleep 2; ok "F2. Inicio en su botón: sigue" firme; adb shell input keyevent 187; sleep 2; ok "F2. Recientes: sigue" firme; barra; adb shell input tap 618 622; sleep 2; ok "F2. Recientes en su botón: sigue" firme
adb shell input swipe 500 1 500 500 300; sleep 1.5; foto f_arriba; adb shell input swipe 500 1 500 500 300; sleep 1.5; foto f_arriba2; ok "F2. deslizar desde arriba, dos veces: sin panel" 'firme && adb shell dumpsys window | grep -m1 mCurrentFocus | grep -q $P'
echo "== F3"; sale_x; sleep 5; ok "F3. hecho: el reloj, sin fijar" '! abierta && ! fijada && rec'; adb shell input keyevent 3; sleep 2; ok "F3. e Inicio vuelve a funcionar" '! delante $P'; inicia 4      # los 10 minutos, en prueba_zuzu.sh
echo "== F4"; quieta; zuzu 6 565; foto f_no; ok "F4. no: abierta y sin fijar" 'abierta && jugando && ! fijada && ! aviso'; adb shell input keyevent 4 4 4; sleep 1; ok "F4. Atrás sigue sin hacer nada" 'abierta && delante $P'; sleep 20; ok "F4. y no se vuelve a pedir" '! aviso && ! fijada && abierta'; atras; ok "F4. Atrás mantenido, el reloj" '! abierta && rec && igual_'
echo "== F8"; for k in 1 2 3; do menu; toca "$(sitio 'Zuzú' | cut -d' ' -f1-4)"; sleep 2; aviso && ! fijada || NO8=1; contesta 641; sleep 4; firme && ! aviso || NO8=1; atras; ! fijada && ! aviso && ! abierta || NO8=1; done; ok "F8. tres veces: lo pide una vez cada vez, y no queda de la anterior" '[ -z "$NO8" ]'
echo "== F6"; zuzu 6; quieta; adb shell input keyevent KEYCODE_POWER; sleep 7; foto f_apaga; ok "F6. grabando, apagar: se enciende sola, con Zuzú y fijada" 'wake | grep -q Awake && firme && rec && igual_'; atras; ok "F6. y se sale igual" '! abierta && ! fijada && rec'; quita
zuzu 6; N=$(pet tablet.html); adb shell input keyevent KEYCODE_POWER; sleep 6; W=$(wake); adb shell input keyevent KEYCODE_WAKEUP; sleep 5; foto f_enciende; echo "apagada: $W"; ok "F6. sin grabar se apaga, y al encenderla sigue Zuzú" 'echo "$W" | grep -qv Awake && firme && [ "$(pet tablet.html)" = "$N" ]'; atras; pon
echo "== F7"; adb shell svc wifi disable; sleep 5; quieta; menu; toca "$(sitio 'Zuzú' | cut -d' ' -f1-4)"; sleep 1; ok "F7. sin wifi: la frase, y ni lo pide" '! aviso && ve "Sin wifi no se puede abrir"'; sleep 6; ok "F7. y el reloj, sin fijar" '! abierta && ! fijada && rec'; adb shell svc wifi enable; sleep 12
zm error; zuzu 7; ok "F7. la página falla, ya fijada: el reloj, sin fijar" '! ve "no se puede abrir" && ! fijada && rec'
menu; toca "$(sitio 'Zuzú' | cut -d' ' -f1-4)"; sleep 9; aviso && A=si || A=no; foto f_tarde; contesta 641; sleep 3; foto f_tarde2; echo "el aviso seguía: $A"; ok "F7. aceptar el aviso cuando ya ha vuelto el reloj: no se queda fijada" '[ $A = si ] && ! fijada && ! aviso && rec && igual_'; zm normal
echo "== F10"; zuzu 6; adb shell am task lock stop; sleep 3; foto f_mano; ok "F10. soltada a mano: Zuzú sigue" '! fijada && abierta && jugando'; sleep 5; ok "F10. y no lo vuelve a pedir" '! aviso && abierta'; atras; ok "F10. se sale igual" '! abierta && rec'
quita; echo "== F9 con PIN"; adb shell locksettings set-pin 4826; adb shell input keyevent KEYCODE_POWER; sleep 2; adb shell input keyevent KEYCODE_WAKEUP; sleep 3
bloq(){ adb shell dumpsys window policy | grep -E "showing=|mKeyguardDrawn|showingAndNotOccluded|isKeyguardLocked" | tr -d '\r' | tr '\n' ' '; adb shell dumpsys trust | grep -m1 -i "deviceLocked" | cut -c1-160; }
pin_(){ dt; sleep 3; foto $1; txt | grep -qE 'text="PIN"|PQRS|text="0"'; }; pone_(){ adb shell input text 4826; adb shell input keyevent 66; sleep 4; }
# con la tablet bloqueada (el reloj se ve por encima del bloqueo) Android no deja fijar, y no pregunta
pon; bloq; zuzu 6; ok "F9. bloqueada: se abre igual, sin fijar" '! fijada && ! aviso && abierta && jugando'; atras; ok "F9. y se sale igual" '! abierta && rec'; for i in 1 2 3; do dt; sleep 3; adb shell input text 4826; adb shell input keyevent 66; sleep 4; rec || break; done
pon; bloq; zuzu 6; ok "F9. con PIN y sin bloquear, se fija" firme; atras; sleep 2; foto f_trasPIN; bloq; ok "F9. al salir, el reloj a la vista y rec" '! abierta && ! fijada && rec'; quieta; A=; pin_ f_pin && A=1; ok "F9. cuatro toques: pide el PIN" '[ -n "$A" ]'; ok "F9. y mientras, graba" crece; sleep 20; ok "F9. nadie lo pone: el reloj y sigue grabando" 'rec && igual_'; pin_ f_pin2; pone_; ok "F9. con el PIN, para" '! rec'
echo "== F10 actualizar"; for v in antes despues; do [ $v = despues ] && { zuzu 6; fijada && echo fijada; atras; }; adb shell appops set $P REQUEST_INSTALL_PACKAGES allow; bloq; menu; toca "$(sitio 'Buscar actualización') 0"; for i in $(seq 20); do sleep 2; delante "[iI]nstall" && break; done; sleep 2; foto f_instala_$v; adb shell dumpsys activity activities | grep -m1 mResumedActivity; adb shell dumpsys window | grep -m1 mCurrentFocus; txt; echo; ok "F10. Buscar actualización abre el instalador ($v)" 'txt | grep -qiE "INSTALL|UPDATE"'; bloq; adb shell input keyevent 4; sleep 2; inicia 4; done
adb shell locksettings clear --old 4826
adb logcat -d | grep -E "FATAL|E AndroidRuntime|fijar:|soltar:" | grep -v "	at " | tail -12
calla; exit $F
