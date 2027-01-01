#!/bin/bash
./${1:-prueba.sh} 2>&1 | tee salida.txt; R=${PIPESTATUS[0]}
# en un solo aviso, para leerlo sin iniciar sesión
echo "::notice::$(grep -vE '^\s*$' salida.txt | tail -c 5000 | tr -d '\r' | sed 's/%/%25/g' | awk '{printf "%s%%0A",$0}')"
exit $R
