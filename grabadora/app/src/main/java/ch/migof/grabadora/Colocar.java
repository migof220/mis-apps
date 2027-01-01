package ch.migof.grabadora;

/** Dónde van la hora y el tiempo en cada foto: donde menos tapen. Mira una miniatura de la foto; lo importante es lo que tiene más detalle, luz o color. */
final class Colocar {
    static final float W = 960, H = 600, MARGEN = 28, HORA_W = 364, HORA_H = 196, DIA_W = Cielo.ANCHO, DIA_H = Cielo.ALTO;      // medidas de la pantalla de 960 × 600
    private static final double TOPE = .88;                 // si aun en el mejor sitio se tapa casi lo mismo que poniéndolos al azar, la foto no sirve
    private static final double CLARO_HORA = .15, CLARO_REC = .165, CLARO_DIA = .09;      // lo más claro que puede quedar el fondo detrás de cada bloque: con esto el blanco pasa de 4,5 a 1

    /** esquinas: 0 arriba izquierda, 1 arriba derecha, 2 abajo izquierda, 3 abajo derecha */
    int hora, dia;
    float x, y, w, h;                                       // el trozo de la foto que se enseña, de 0 a 1
    float oscHora, oscDia;                                  // cuánto hay que oscurecer detrás de cada bloque, de 0 a 1
    double tapa;                                            // 1 = como al azar

    static float izq(int e, float ancho) { return e % 2 == 0 ? MARGEN : W - MARGEN - ancho; }
    static float alto(int e, float alto) { return e < 2 ? MARGEN : H - MARGEN - alto; }

    /** mini: una miniatura de la foto entera. amplia: cuánto se puede ampliar sin perder nitidez. null = no hay donde ponerlos sin tapar lo principal */
    static Colocar elige(int[] mini, int mw, int mh, float amplia) {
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
        double todo = suma(A, mw, 0, 0, mw, mh);
        if (todo <= 0) { I[0] = 1; A = acumula(I, mw, mh); todo = 1; }
        final double parte = (HORA_W * HORA_H + DIA_W * DIA_H) / (W * H);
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
                for (int e = 0; e < 4; e++) for (int f = 0; f < 4; f++) {
                    if (e == f) continue;
                    double t = (bloque(A, mw, cx, cy, cw, e, HORA_W, HORA_H) + bloque(A, mw, cx, cy, cw, f, DIA_W, DIA_H)) / dentro / parte;
                    // recortar lo principal también es perderlo; y a igualdad, mejor sin ampliar y centrada
                    double q = t + .9 * fuera + .12 * (z - 1) + .01 * (Math.abs(a - 3) + Math.abs(b - 3));
                    if (q >= mejor) continue;
                    mejor = q;
                    if (m == null) m = new Colocar();
                    m.hora = e; m.dia = f; m.x = cx / mw; m.y = cy / mh; m.w = cw / mw; m.h = ch / mh; m.tapa = t;
                }
            }
        }
        return m == null || m.tapa > TOPE ? null : m;
    }
    private static double bloque(double[] A, int mw, float cx, float cy, float cw, int e, float an, float al) {
        float k = cw / W;
        return suma(A, mw, cx + izq(e, an) * k, cy + alto(e, al) * k, cx + (izq(e, an) + an) * k, cy + (alto(e, al) + al) * k);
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

    /** mide la foto ya recortada y apunta cuánto hay que oscurecer para que se lea */
    void oscurece(int[] px, int w, int h) {
        oscHora = falta(px, w, h, izq(hora, HORA_W), alto(hora, HORA_H), HORA_W, HORA_H, CLARO_HORA, .985);      // casi lo más claro: un punto suelto no cuenta
        oscHora = Math.max(oscHora, falta(px, w, h, izq(hora, HORA_W), alto(hora, HORA_H) + HORA_H - 46, HORA_W, 46, CLARO_REC, 1));      // detrás de «rec» cuentan todos: se lee siempre
        oscDia = falta(px, w, h, izq(dia, DIA_W), alto(dia, DIA_H), DIA_W, DIA_H, CLARO_DIA, .985);
    }
    static final float MAX_HORA = falta(1, CLARO_HORA), MAX_DIA = falta(1, CLARO_DIA);      // lo que haría falta sobre blanco
    private static float falta(double luz, double tope) { return luz <= tope ? .12f : (float) Math.max(.12, 1 - gris(tope) / gris(luz)); }
    private static double gris(double luz) { return 1.055 * Math.pow(luz, 1 / 2.4) - .055; }      // el gris que da esa luz
    private static float falta(int[] px, int w, int h, float x, float y, float an, float al, double tope, double parte) {
        int a = (int) (x * w / W), b = (int) (y * h / H), c = Math.min(w, (int) ((x + an) * w / W) + 1), d = Math.min(h, (int) ((y + al) * h / H) + 1);
        double[] v = new double[(c - a) * (d - b)];
        int n = 0;
        for (int j = b; j < d; j++) for (int i = a; i < c; i++) v[n++] = luz(px[j * w + i]);
        java.util.Arrays.sort(v);
        return falta(v[Math.min(n - 1, (int) (n * parte))], tope);
    }
    /** luminancia, como la cuentan las normas de contraste */
    static double luz(int p) { return .2126 * lin(p >> 16 & 255) + .7152 * lin(p >> 8 & 255) + .0722 * lin(p & 255); }
    private static double lin(int v) { double x = v / 255.0; return x <= .04045 ? x / 12.92 : Math.pow((x + .055) / 1.055, 2.4); }
    /** cuánto color tiene, de 0 a 1: para dejar fuera las que son en blanco y negro */
    static double color(int[] px) { double s = 0; for (int p : px) { int r = p >> 16 & 255, g = p >> 8 & 255, b = p & 255; s += (Math.max(r, Math.max(g, b)) - Math.min(r, Math.min(g, b))) / 255.0; } return s / px.length; }
}
