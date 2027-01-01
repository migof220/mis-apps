package ch.migof.grabadora;

/** Cuatro toques seguidos de un solo dedo: así se empieza y se para de grabar, para que un niño que toca la pantalla no lo haga sin querer. Solo cuentas. */
final class Toques {
    static final int BAJA = 0, SUBE = 1, MUEVE = 2, OTRO_DEDO = 5;      // los números de MotionEvent; cualquier otro lo anula
    private static final int SON = 4, ENTRE = 500, LARGO = 500, QUIETA = 1500;
    private final float margen;                                          // lo que puede moverse un toque
    private float x0, y0;
    private long baja = -ENTRE, primero, hecho = -QUIETA;
    private boolean vale;
    private int van;

    Toques(float margen) { this.margen = margen; }
    /** true, una vez, al levantar el dedo del cuarto toque. Los de más de una misma tanda no cuentan, ni una tanda que empieza antes de 1,5 s */
    boolean pasa(int accion, float x, float y, long t) {
        if (accion == BAJA) {
            if (t - baja >= ENTRE) van = 0;
            if (van == 0) primero = t;
            baja = t; x0 = x; y0 = y; vale = true;
        } else if (accion == MUEVE || accion == SUBE) {
            if (vale && (Math.abs(x - x0) > margen || Math.abs(y - y0) > margen || t - baja >= LARGO)) anula();
            if (accion == SUBE && vale && ++van == SON && primero - hecho >= QUIETA) { hecho = t; return true; }
        } else anula();
        return false;
    }
    /** el toque que se acaba de dar va suelto: no es el segundo ni el tercero de una tanda */
    boolean suelto() { return van < 2; }
    private void anula() { vale = false; van = 0; }
}
