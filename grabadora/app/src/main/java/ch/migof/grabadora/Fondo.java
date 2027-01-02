package ch.migof.grabadora;

import android.content.Context;
import android.graphics.*;
import android.os.SystemClock;
import android.view.View;

/** La foto de fondo y lo oscuro detrás de la hora y de la franja del tiempo. Una foto pasa a la otra en 2 segundos y la hora salta de sitio a la mitad, con los dos sitios ya oscuros: «rec» se lee también entonces. */
class Fondo extends View {
    private static final long DURA = 2000;
    private static final int E = 8, MW = 120, MH = 75;       // lo oscuro se pinta 8 veces más pequeño que 960 × 600: así sale difuminado
    private static final float BORDE = 150, SUBE = 230;      // en cuánto se deshace alrededor de la hora y por encima de la franja
    private final Paint p = new Paint(Paint.FILTER_BITMAP_FLAG);
    private final Bitmap mascara = Bitmap.createBitmap(MW, MH, Bitmap.Config.ARGB_8888);
    private final float[] m = new float[MW * MH];
    private final int[] px = new int[MW * MH];
    private final RectF r = new RectF();
    private Fotos.Foto antes, foto;
    private long empezo;
    private boolean saltado = true;
    private Runnable salta = () -> { };
    private double tope;                                     // lo más claro que puede quedar el fondo de la franja; 0 = no está a la vista
    int sube = -1;                                           // la esquina a la que ha subido la hora mientras se escribe, o -1

    Fondo(Context c) { super(c); }
    /** salta: se llama a mitad del cambio, para mover la hora */
    void pon(Fotos.Foto f, Runnable salta) {
        if (!saltado) this.salta.run();
        suelta(antes);
        antes = foto; foto = f; empezo = SystemClock.uptimeMillis(); saltado = false; this.salta = salta;
        invalidate();
    }
    /** falta memoria: fuera la foto */
    void suelta() { if (!saltado) { saltado = true; salta.run(); } suelta(antes); suelta(foto); antes = foto = null; invalidate(); }
    private static void suelta(Fotos.Foto f) { if (f != null) f.bm.recycle(); }
    boolean hay() { return foto != null; }

    /** apunta en la máscara lo oscuro de un bloque: entero detrás y deshecho poco a poco alrededor. Donde se juntan dos, manda el más oscuro: no se suman */
    private void oscuro(float x, float y, float w, float h, float fuerza) {
        if (fuerza <= 0) return;
        for (int j = 0; j < MH; j++) for (int i = 0; i < MW; i++) {
            float a = (i + .5f) * E, b = (j + .5f) * E, dx = Math.max(0, Math.max(x - 6 - a, a - x - w - 6)), dy = Math.max(0, Math.max(y - 6 - b, b - y - h - 6));
            float d = (float) Math.hypot(dx, dy) / BORDE;
            if (d < 1) m[j * MW + i] = Math.max(m[j * MW + i], fuerza * (1 - d * d * (3 - 2 * d)));
        }
    }
    private void hora(Colocar q, float fuerza) { oscuro(Colocar.izq(q.hora, q.ancho), Colocar.cima(q.hora, q.alto), q.ancho, q.alto, fuerza); }
    /** desde abajo: entero en la franja y cada vez menos hacia arriba, sin borde */
    private void abajo(float fuerza) {
        for (int j = 0; j < MH; j++) {
            float d = Math.max(0, Colocar.SUELO - 8 - (j + .5f) * E) / SUBE;
            if (d < 1) for (int i = 0; i < MW; i++) m[j * MW + i] = Math.max(m[j * MW + i], fuerza * (1 - d * d * (3 - 2 * d)));
        }
    }
    void franja(double tope) { if (this.tope != tope) { this.tope = tope; invalidate(); } }
    private static float mezcla(float a, float b, float f) { return a + (b - a) * Math.max(0, Math.min(1, f)); }
    @Override protected void onDraw(Canvas c) {
        c.drawColor(Color.BLACK);
        if (foto == null) return;
        float f = Math.min(1, (SystemClock.uptimeMillis() - empezo) / (float) DURA);
        r.set(0, 0, getWidth(), getHeight());
        if (antes != null && f < 1) { p.setAlpha(255); c.drawBitmap(antes.bm, null, r, p); }
        p.setAlpha(Math.round(255 * f));
        c.drawBitmap(foto.bm, null, r, p);
        // mientras se mezclan, detrás de la hora lo más oscuro que haga falta con cualquiera de las dos
        java.util.Arrays.fill(m, 0);
        float mh = Colocar.MAX_HORA;
        if (f < 1 && antes != null) hora(antes.sitio, f < .5 ? mezcla(antes.sitio.oscHora, mh, f * 4) : mezcla(mh, 0, f * 2 - 1));
        hora(foto.sitio, f < .5 ? mezcla(0, mh, f * 2.2f) : mezcla(mh, foto.sitio.oscHora, f * 2 - 1));
        if (sube >= 0) oscuro(Colocar.izq(sube, Colocar.HORA_W), Colocar.cima(sube, Colocar.HORA_H), Colocar.HORA_W, Colocar.HORA_H, mh);
        if (tope > 0) {
            float ya = Colocar.falta(foto.sitio.claro, tope), era = antes == null ? 0 : Colocar.falta(antes.sitio.claro, tope);
            abajo(f < 1 ? Math.max(mezcla(era, ya, f), Math.min(ya, era + f * 2)) : ya);
        }
        for (int i = 0; i < px.length; i++) px[i] = Math.round(255 * m[i]) << 24;
        mascara.setPixels(px, 0, MW, 0, 0, MW, MH);
        p.setAlpha(255);
        c.drawBitmap(mascara, null, r, p);
        if (f >= .5 && !saltado) { saltado = true; post(salta); }
        if (f < 1) postInvalidateOnAnimation(); else if (antes != null) { Fotos.Foto a = antes; antes = null; post(() -> suelta(a)); }
    }
}
