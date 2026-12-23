#!/bin/bash
./prueba.sh > salida.txt 2>&1; R=$?
cat salida.txt
# en un solo aviso, para leerlo sin iniciar sesión
echo "::notice::$(grep -vE '^\s*$' salida.txt | tail -c 5000 | tr -d '\r' | sed 's/%/%25/g' | awk '{printf "%s%%0A",$0}')"
exit $R
