package ch.migof.grabadora;

import java.time.*;

/**
 * Cuánto se oscurece la pantalla de noche, de 18:00 a 7:00. Solo cuentas.
 * Sin grabar baja el brillo de la tablet. Grabando no, porque «rec» se tiene que ver como de día: se oscurece todo lo demás con un velo.
 */
final class Noche {
    static final float DIA = .3f, TENUE = .06f;              // el brillo de la pantalla
    private static final int DESDE = 18 * 3600, HASTA = 7 * 3600, TARDA = 60;      // segundos del día, y lo que tarda el cambio
    private float baja, velo;                                // de 0 a 1: cuánto manda cada manera de oscurecer
    private float noche;
    private long antes;
    private boolean puesta, cambia;

    /** de 0, de día, a 1, de noche. Sale de la hora del reloj: una corrección a mano o un cambio de hora no lo despistan */
    static float cuanto(long t, ZoneId z) {
        float s = Instant.ofEpochMilli(t).atZone(z).toLocalTime().toNanoOfDay() / 1e9f;
        return s >= DESDE ? Math.min(1, (s - DESDE) / TARDA) : s < HASTA ? 1 : Math.max(0, 1 - (s - HASTA) / TARDA);
    }
    /** ahora: milisegundos de un reloj que no salta. rec: se ve «rec» o un error del micrófono. clara: la acaban de tocar o hay algo abierto */
    void pon(long ahora, float noche, boolean rec, boolean clara) {
        float b = !rec && !clara ? 1 : 0, v = rec && !clara ? 1 : 0, paso = Math.min(60, Math.max(0, ahora - antes));
        antes = ahora; this.noche = noche;
        if (!puesta || noche == 0) { baja = b; velo = v; puesta = true; }      // recién abierta: como toca desde el principio
        else {
            baja = rec ? 0 : hacia(baja, b, paso);           // primero el brillo de «rec», y del todo; después se oscurece lo demás
            velo = hacia(velo, v, paso);
        }
        cambia = baja != b || velo != v;
    }
    /** oscurecer tarda un segundo; aclarar, un tercio */
    private static float hacia(float x, float a, float ms) { return a > x ? Math.min(a, x + ms / 1000) : Math.max(a, x - ms / 300); }
    /** la próxima vez, como si se acabara de abrir */
    void olvida() { puesta = false; }
    float brillo() { return DIA - (DIA - TENUE) * baja * noche; }
    float velo() { return velo * noche; }
    /** en cuántos milisegundos hay que volver a mirar; 0 = no está cambiando nada */
    int otra() { return cambia ? 40 : noche > 0 && noche < 1 ? 100 : 0; }
}
