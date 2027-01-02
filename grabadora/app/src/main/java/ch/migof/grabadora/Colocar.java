package ch.migof.grabadora;

/** Dónde va la hora en cada foto: donde menos tape, por encima de la franja del tiempo, que va siempre abajo y cuenta como tapada. Mira una miniatura de la foto; lo importante es lo que tiene más detalle, luz o color. */
final class Colocar {
    static final float W = 960, H = 600, MARGEN = 28, HORA_W = 364, HORA_H = 196;      // medidas de la pantalla de 960 × 600
    static final float ABAJO = 12, SUELO = H - ABAJO - Cielo.ALTO, HUECO = 14;      // la franja del tiempo va de SUELO hasta ABAJO del borde, y la hora acaba al menos HUECO antes
    private static final double TOPE = 1.3;                 // por encima, casi todo lo importante queda debajo de la franja o de la hora: la foto no sirve
    private static final double CLARO_HORA = .15, CLARO_REC = .165;      // lo más claro que puede quedar el fondo detrás de la hora y de «rec»: con esto el blanco pasa de 4,5 a 1

    /** 0 arriba izquierda, 1 arriba derecha, 2 abajo izquierda, 3 abajo derecha; abajo es justo encima de la franja */
    int hora;
    float x, y, w, h;                                       // el trozo de la foto que se enseña, de 0 a 1
    float ancho = HORA_W;                                   // lo que ocupa de ancho el bloque de la hora, con los grados al lado; nunca menos de HORA_W
    float oscHora;                                          // cuánto hay que oscurecer detrás de la hora, de 0 a 1
    double claro;                                           // lo más claro que hay debajo de la franja
    double tapa;                                            // 1 = como al azar

    static float izq(int e, float ancho) { return e % 2 == 0 ? MARGEN : W - MARGEN - ancho; }
    static float alto(int e) { return e < 2 ? MARGEN : SUELO - HUECO - HORA_H; }
    boolean sirve() { return tapa <= TOPE; }

    /** mini: una miniatura de la foto entera. amplia: cuánto se puede ampliar sin perder nitidez. ancho: el del bloque de la hora. fija: solo esa esquina, o -1. Si ni así se ve lo principal, no sirve() */
    static Colocar elige(int[] mini, int mw, int mh, float amplia, float ancho, int fija) { return elige(mapa(mini, mw, mh), mw, mh, amplia, ancho, fija); }
    /** cuánto hay de importante en cada punto, sumado para poder mirar cualquier trozo de una vez */
    private static double[] mapa(int[] mini, int mw, int mh) {
        double[] L = new double[mw * mh], S = new double[mw * mh];
        for (int i = 0; i < L.length; i++) {
            double r = (mini[i] >> 16 & 255) / 255.0, g = (mini[i] >> 8 & 255) / 255.0, b = (mini[i] & 255) / 255.0;
            L[i] = .3 * r + .59 * g + .11 * b;
            S[i] = Math.max(r, Math.max(g, b)) - Math.min(r, Math.min(g, b));
        }
        double[] orden = L.clone(); java.util.Arrays.sort(orden);
        double medio = orden[orden.length / 2];
        double[] D = new double[L.length];
        for (int j = 1; j < mh - 1; j++) for (int i = 1; i < mw - 1; i++) {
            int k = j * mw + i;
            D[k] = Math.min(.5, Math.abs(L[k + 1] - L[k - 1]) + Math.abs(L[k + mw] - L[k - mw]));
        }
        double[] I = new double[L.length];
        norma(D); norma(S);
        double[] C = new double[L.length];
        for (int k = 0; k < L.length; k++) C[k] = Math.pow(Math.abs(L[k] - medio), 1.5);
        norma(C);
        for (int k = 0; k < I.length; k++) I[k] = .55 * D[k] + .2 * S[k] + .25 * C[k];
        suaviza(I, mw, mh, Math.max(1, mw / 40));
        // lo que hay en todas partes por igual no cuenta: un cielo con ruido está vacío
        double[] o = I.clone(); java.util.Arrays.sort(o);
        double suelo = o[o.length / 5];
        for (int k = 0; k < I.length; k++) I[k] = Math.max(0, I[k] - suelo);
        double[] A = acumula(I, mw, mh);
        if (suma(A, mw, 0, 0, mw, mh) <= 0) { I[0] = 1; A = acumula(I, mw, mh); }
        return A;
    }
    private static Colocar elige(double[] A, int mw, int mh, float amplia, float ancho, int fija) {
        double todo = suma(A, mw, 0, 0, mw, mh);
        // el mismo tope para todos los anchos: cuanto más ocupa la hora, menos fotos valen
        final double parte = (HORA_W * HORA_H + W * (H - SUELO)) / (W * H);
        float r = W / H, mr = mw / (float) mh, bw = mr > r ? mh * r : mw, bh = mr > r ? mh : mw / r;      // el trozo más grande que cabe
        Colocar m = null; double mejor = 9;
        for (float z : new float[]{1, 1.12f, 1.25f}) {
            if (z > amplia) break;
            float cw = bw / z, ch = bh / z;
            for (int a = 0; a <= 6; a++) for (int b = 0; b <= 6; b++) {
                if (mw - cw < .5 && a > 0 || mh - ch < .5 && b > 0) continue;
                float cx = (mw - cw) * a / 6, cy = (mh - ch) * b / 6;
                double dentro = suma(A, mw, cx, cy, cx + cw, cy + ch), fuera = (todo - dentro) / todo;
                if (dentro <= 0) continue;
                double franja = suma(A, mw, cx, cy + SUELO * cw / W, cx + cw, cy + ch);
                for (int e = 0; e < 4; e++) if (fija < 0 || e == fija) {
                    float k = cw / W;
                    double t = (suma(A, mw, cx + izq(e, ancho) * k, cy + alto(e) * k, cx + (izq(e, ancho) + ancho) * k, cy + (alto(e) + HORA_H) * k) + franja) / dentro / parte;
                    // recortar lo principal también es perderlo; y a igualdad, mejor sin ampliar y centrada
                    double q = t + .9 * fuera + .12 * (z - 1) + .01 * (Math.abs(a - 3) + Math.abs(b - 3));
                    if (q >= mejor) continue;
                    mejor = q;
                    if (m == null) m = new Colocar();
                    m.hora = e; m.ancho = ancho; m.x = cx / mw; m.y = cy / mh; m.w = cw / mw; m.h = ch / mh; m.tapa = t;
                }
            }
        }
        return m;
    }
    private static void norma(double[] V) { double s = 0; for (double v : V) s += v; if (s > 0) for (int i = 0; i < V.length; i++) V[i] /= s / V.length; }
    private static void suaviza(double[] V, int w, int h, int r) {
        double[] A = acumula(V, w, h);
        for (int j = 0; j < h; j++) for (int i = 0; i < w; i++) {
            int a = Math.max(0, i - r), b = Math.max(0, j - r), c = Math.min(w, i + r + 1), d = Math.min(h, j + r + 1);
            V[j * w + i] = suma(A, w, a, b, c, d) / ((c - a) * (d - b));
        }
    }
    private static double[] acumula(double[] V, int w, int h) {
        double[] A = new double[(w + 1) * (h + 1)];
        for (int j = 0; j < h; j++) for (int i = 0; i < w; i++) A[(j + 1) * (w + 1) + i + 1] = V[j * w + i] + A[j * (w + 1) + i + 1] + A[(j + 1) * (w + 1) + i] - A[j * (w + 1) + i];
        return A;
    }
    private static double suma(double[] A, int w, float a, float b, float c, float d) {
        int i = Math.round(a), j = Math.round(b), k = Math.round(c), l = Math.round(d);
        return A[l * (w + 1) + k] - A[j * (w + 1) + k] - A[l * (w + 1) + i] + A[j * (w + 1) + i];
    }

    // ---- Zuzú, la abejita: arriba, al otro lado de la hora. Entera y en la esquina si puede; si ahí taparía una cara o lo principal, lo que menos la mueva o la encoja ----
    static final float ABEJA = 176, ABEJA_ALTO = .9f;        // de ancho, y cuánto mide de alto por cada punto de ancho
    private static final double TAPA = 2.5;                  // tantas veces más de lo que le tocaría por su tamaño: debajo está lo principal
    float ax = W - MARGEN - ABEJA, ay = MARGEN, aw = ABEJA;                                // sobre 960 × 600
    double at;                                               // lo que tapa, 1 = como al azar
    boolean molesta;                                         // no hay manera: tapa una cara o lo principal
    private float[] caras = {};                              // izquierda, arriba, derecha y abajo de cada una, sobre 960 × 600
    String zuzu() { return " abejita " + Math.round(ax) + "," + Math.round(ay) + "," + Math.round(aw) + (molesta ? " molesta" : "") + " caras " + caras.length / 4; }
    private void abeja(double[] A) {
        double mejor = 1e9, todo = suma(A, mw, 0, 0, mw, mh);
        float hx = izq(hora, ancho), hy = alto(hora);
        for (float z : new float[]{1, .85f, .7f, .55f}) for (int i = 0; i <= 6; i++) for (int j = 0; j <= 5; j++) {
            float w = ABEJA * z, h = w * ABEJA_ALTO, y = MARGEN + 20 * j, x = hora % 2 == 0 ? W - MARGEN - w - 30 * i : MARGEN + 30 * i;
            if (x < hx + ancho + HUECO && x + w > hx - HUECO && y < hy + HORA_H + HUECO && y + h > hy - HUECO) continue;
            double cara = 0;
            for (int k = 0; k < caras.length; k += 4) cara += Math.max(0, Math.min(x + w, caras[k + 2]) - Math.max(x, caras[k])) * Math.max(0, Math.min(y + h, caras[k + 3]) - Math.max(y, caras[k + 1]));
            double t = suma(A, mw, x * mw / W, y * mh / H, (x + w) * mw / W, (y + h) * mh / H) / todo / (w * h / (W * H));
            boolean mal = cara > 0 || t > TAPA;
            double q = mal ? 100 + cara + t : 1 - z + Math.hypot(30 * i, 20 * j) / 400;
            if (q < mejor) { mejor = q; ax = x; ay = y; aw = w; at = t; molesta = mal; }
        }
    }

    private int[] px; private int mw, mh;                    // la miniatura de la foto ya recortada, por si cambia el ancho con ella puesta
    /** dónde va la hora en una foto ya recortada, y cuánto hay que oscurecerla */
    static Colocar en(int[] px, int w, int h, float ancho, float[] caras) { return en(px, w, h, ancho, caras, -1); }
    private static Colocar en(int[] px, int w, int h, float ancho, float[] caras, int fija) {
        double[] A = mapa(px, w, h);
        Colocar q = elige(A, w, h, 1, ancho, fija);
        q.px = px; q.mw = w; q.mh = h; q.caras = caras;
        q.abeja(A);
        q.oscurece(px, w, h);
        return q;
    }
    /** la misma foto con otro ancho (cambian los grados): la hora no se mueve, si en su esquina sigue sin tapar lo principal */
    Colocar con(float ancho) {
        if (px == null) return this;
        Colocar q = en(px, mw, mh, ancho, caras, hora);
        return q.sirve() ? q : en(px, mw, mh, ancho, caras, -1);
    }

    /** mide la foto ya recortada y apunta cuánto hay que oscurecer para que se lea */
    void oscurece(int[] px, int w, int h) {
        oscHora = falta(claro(px, w, h, izq(hora, ancho), alto(hora), ancho, HORA_H, .985), CLARO_HORA);      // casi lo más claro: un punto suelto no cuenta
        oscHora = Math.max(oscHora, falta(claro(px, w, h, izq(hora, ancho), alto(hora) + HORA_H - 46, ancho, 46, 1), CLARO_REC));      // detrás de «rec» cuentan todos: se lee siempre
        claro = claro(px, w, h, 0, SUELO, W, H - SUELO, .985);
    }
    static final float MAX_HORA = falta(1, CLARO_HORA);      // lo que haría falta sobre blanco
    /** cuánto hay que oscurecer algo con esa luz para que no pase del tope */
    static float falta(double luz, double tope) { return luz <= tope ? .12f : (float) Math.max(.12, 1 - gris(tope) / gris(luz)); }
    private static double gris(double luz) { return 1.055 * Math.pow(luz, 1 / 2.4) - .055; }      // el gris que da esa luz
    /** lo más claro de un trozo; parte: sin contar los puntos sueltos, 1 = todos */
    private static double claro(int[] px, int w, int h, float x, float y, float an, float al, double parte) {
        int a = (int) (x * w / W), b = (int) (y * h / H), c = Math.min(w, (int) ((x + an) * w / W) + 1), d = Math.min(h, (int) ((y + al) * h / H) + 1);
        double[] v = new double[(c - a) * (d - b)];
        int n = 0;
        for (int j = b; j < d; j++) for (int i = a; i < c; i++) v[n++] = luz(px[j * w + i]);
        java.util.Arrays.sort(v);
        return v[Math.min(n - 1, (int) (n * parte))];
    }
    /** luminancia, como la cuentan las normas de contraste */
    static double luz(int p) { return .2126 * lin(p >> 16 & 255) + .7152 * lin(p >> 8 & 255) + .0722 * lin(p & 255); }
    private static double lin(int v) { double x = v / 255.0; return x <= .04045 ? x / 12.92 : Math.pow((x + .055) / 1.055, 2.4); }
    /** cuánto color tiene, de 0 a 1: para dejar fuera las que son en blanco y negro */
    static double color(int[] px) { double s = 0; for (int p : px) { int r = p >> 16 & 255, g = p >> 8 & 255, b = p & 255; s += (Math.max(r, Math.max(g, b)) - Math.min(r, Math.min(g, b))) / 255.0; } return s / px.length; }
}
