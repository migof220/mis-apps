package ch.migof.grabadora;

import android.content.Context;
import android.graphics.*;
import android.view.View;
import java.time.LocalDate;

/**
 * El tiempo de un día, en una franja a todo el ancho: una línea de texto y debajo la temperatura, con el color de lo que hace a cada hora.
 * Medido sobre una pantalla de 960 × 600. Se pinta una vez en una imagen y se reutiliza: nada se mueve.
 */
class Cielo extends View {
    static final float ALTO = 255, TEXTO = 34;               // TEXTO: lo que ocupa la línea de arriba, donde se toca el sitio para cambiarlo
    private static final float LADO = 30, GRAFICO = TEXTO + 14, LUZ = 146;      // margen a los lados, dónde empieza el gráfico y hasta dónde baja la luz
    private static final int AMARILLO = 0xFFFFD02B, FRASE = 0xFFA9D2FF, SOMBRA = 0xB0000000;
    private static final int[] NIVEL = {0, 0xFFFFD84D, 0xFFFFA733, 0xFFFF7A70};
    private final Paint p = new Paint(Paint.ANTI_ALIAS_FLAG | Paint.FILTER_BITMAP_FLAG);
    private final Typeface normal = Typeface.create("sans-serif", Typeface.NORMAL), negrita = Typeface.create("sans-serif", Typeface.BOLD), fina = Typeface.create("sans-serif-light", Typeface.NORMAL);
    private Tiempo.Tramo tramo;
    private int dia;                                   // 0, hoy; hasta 6
    private String nombre = "", cual = "", grados = "", frase = "", aviso = "", visto = "";
    private int nivel;
    private boolean fuerte;                            // hay lluvia fuerte: su azul es el color más oscuro de la línea
    private float hastaNombre;                         // dónde acaba el nombre del sitio, de 0 a 960
    private Bitmap hecho;
    private boolean vale;                              // la imagen es la de ahora

    Cielo(Context c) { super(c); }
    /** ahora: los grados de ahora van aquí, y no con la hora. Se llama cada segundo: solo se vuelve a pintar si cambia lo que se ve. false = no hay nada que enseñar */
    boolean pon(Clima k, int d, long t, boolean ahora) {
        Tiempo.Prevision v = k.prev;
        Tiempo.Tramo r = v == null || !v.sirve(t) ? null : v.tramo(d, t);
        if (r == null) { tramo = null; visto = ""; return false; }
        Tiempo.Aviso a = Tiempo.elige(k.avisos, d == 0 ? t : r.hora(0), r.hora(r.n), t);
        String clave = v.bajada + "/" + r.i + "/" + d + "/" + ahora + "/" + k.sitio.nombre + (a == null ? "" : a.nivel + a.texto(Math.max(t, r.hora(0)), v.zona));
        if (clave.equals(visto)) return true;
        visto = clave; tramo = r; dia = d;
        LocalDate f = v.hoy(t).plusDays(d);
        String s = Tiempo.SEMANA[f.getDayOfWeek().getValue() - 1] + " " + f.getDayOfMonth();
        nombre = k.sitio.nombre;
        cual = " · " + (d == 0 ? "Hoy" : d == 1 ? "Mañana, " + s : Character.toUpperCase(s.charAt(0)) + s.substring(1));
        double mx = r.temp(0), mn = mx;
        for (int i = 1; i <= r.n; i++) { mx = Math.max(mx, r.temp(i)); mn = Math.min(mn, r.temp(i)); }
        grados = d == 0 ? ahora ? Tiempo.grados(r.temp(0)) : "" : Tiempo.grados(mx) + " / " + Tiempo.grados(mn);
        frase = r.frase().isEmpty() ? "Sin lluvia" : r.frase();
        nivel = a == null ? 0 : a.nivel;
        fuerte = false;
        for (int i = 0; i < r.n; i++) fuerte |= r.que(i) == Tiempo.Que.FUERTE;
        aviso = a == null ? "" : a.texto(d == 0 ? t : r.hora(0), v.zona);
        setContentDescription(nombre + cual + (grados.isEmpty() ? "" : " " + grados) + ". " + frase + ". " + aviso);
        vale = false;
        invalidate();
        return true;
    }
    /** lo más claro que puede ser el fondo para que se lea todo: el rojo de un aviso y el azul de la lluvia fuerte piden más oscuro */
    double tope() { return fuerte ? .039 : nivel == 3 ? .042 : .068; }
    /** ¿se ha tocado el sitio? x, y: desde la esquina de la franja; vale también un poco por encima */
    boolean esNombre(float x, float y) { float e = getHeight() / ALTO; return x / e < hastaNombre + 12 && y / e > -12 && y / e < TEXTO + 10; }

    @Override protected void onDraw(Canvas c) {
        if (tramo == null || getWidth() == 0) return;
        if (hecho == null || hecho.getWidth() != getWidth() || hecho.getHeight() != getHeight()) {
            if (hecho != null) hecho.recycle();
            hecho = null; vale = false;
            try { hecho = Bitmap.createBitmap(getWidth(), getHeight(), Bitmap.Config.ARGB_8888); } catch (OutOfMemoryError e) { return; }
        }
        if (!vale) {
            hecho.eraseColor(0);
            try { pinta(hecho); } catch (OutOfMemoryError e) { android.util.Log.i("grab", "tiempo: sin memoria"); }
            vale = true;
        }
        limpia();
        c.drawBitmap(hecho, 0, 0, p);
    }
    private void pinta(Bitmap b) {
        float e = b.getHeight() / ALTO, w = b.getWidth() / e, an = w - 2 * LADO;
        Linea l = new Linea(tramo, an, (s, f) -> mide(19, f ? negrita : normal, s), (s, f) -> mide(27, negrita, s));
        luz(b, l, e);
        Canvas c = new Canvas(b);
        c.scale(e, e);
        cabecera(c, w);
        for (int i = 0; i < Tiempo.DIAS; i++) { limpia(); p.setColor(i == dia ? Color.WHITE : 0x70FFFFFF); c.drawCircle(w / 2 + (i - 3) * 13, ALTO - 4, i == dia ? 3.6f : 2.8f, p); }
        c.translate(LADO, GRAFICO);
        for (Linea.Dibujo d : l.dibujos) dibujo(c, d.q, d.x, d.q.cae() ? 129 : 124, d.q.cae() ? 1.98f : 1.65f, e, d.por);
        linea(c, l);
        for (Linea.Marca m : l.marcas) letra(c, m.s, m.x, 190, 19, m.fuerte ? negrita : normal, m.fuerte || m.k == 0 && m.s.equals("Ahora") ? Color.WHITE : 0xB3FFFFFF, Paint.Align.CENTER);
        for (Linea.Punto q : l.puntos) {
            limpia(); p.setColor(Color.WHITE); p.setShadowLayer(4, 0, 1, SOMBRA);
            c.drawCircle(q.x, q.y, 7, p);
            letra(c, q.s, q.tx, q.y - 16, 27, negrita, Color.WHITE, Paint.Align.CENTER);
        }
    }
    private void limpia() { p.setShader(null); p.setMaskFilter(null); p.clearShadowLayer(); p.setStyle(Paint.Style.FILL); p.setColor(Color.BLACK); p.setAlpha(255); }
    private float mide(float s, Typeface t, String x) { p.setTypeface(t); p.setTextSize(s); return p.measureText(x); }
    private void letra(Canvas c, String x, float a, float b, float s, Typeface t, int color, Paint.Align al) {
        limpia(); p.setTypeface(t); p.setTextSize(s); p.setColor(color); p.setTextAlign(al);
        p.setShadowLayer(5, 0, 1, SOMBRA);
        c.drawText(x, a, b, p);
    }

    /** el sitio y la frase a la izquierda, los demás días con su máxima y su mínima delante; el aviso, a la derecha. Los grados de ahora van con la hora; aquí, solo si la foto no deja sitio */
    private void cabecera(Canvas c, float w) {
        final float base = 30, g = grados.isEmpty() ? 0 : mide(40, fina, grados) + 14, libre = w - 2 * LADO - g - 18 - (aviso.isEmpty() ? 0 : 24);
        String n = nombre;
        float t = 22;
        while (n.length() > 4 && mide(t, normal, n + cual) + mide(t, normal, frase) + mide(t, normal, aviso) > libre) n = n.substring(0, n.length() - 2).trim() + "…";      // se acorta el sitio; lo demás, no
        float todo = mide(t, normal, n + cual) + mide(t, normal, frase) + mide(t, normal, aviso);
        if (todo > libre) t *= libre / todo;
        letra(c, grados, LADO, base, 40, fina, Color.WHITE, Paint.Align.LEFT);
        float x = LADO + g;
        letra(c, n + cual, x, base, t, normal, dia == 0 ? Color.WHITE : AMARILLO, Paint.Align.LEFT);
        hastaNombre = x + mide(t, normal, n + cual);
        letra(c, frase, hastaNombre + 18, base, t, normal, FRASE, Paint.Align.LEFT);
        letra(c, aviso, w - LADO, base, t, normal, NIVEL[nivel], Paint.Align.RIGHT);
    }

    /** la luz de debajo de la línea: sus mismos colores, del 66 % a nada, y deshecha también a los lados */
    private void luz(Bitmap b, Linea l, float e) {
        float mas = 999;
        for (float y : l.y) mas = Math.min(mas, y);
        int w = b.getWidth(), y0 = (int) ((GRAFICO + mas) * e), h = (int) ((GRAFICO + LUZ) * e) - y0;
        int[] px = new int[w * h];
        for (int i = 0; i < w; i++) {
            float x = (i + .5f) / e - LADO, lado = Math.min(1, Math.min(x, l.ancho - x) / 30);
            if (lado <= 0) continue;
            int color = l.color(x) & 0xFFFFFF;
            float arriba = (GRAFICO + l.alto(x)) * e - y0;
            for (int j = Math.max(0, (int) arriba); j < h; j++) px[j * w + i] = Math.round(255 * .66f * lado * (1 - j / (float) h)) << 24 | color;
        }
        b.setPixels(px, 0, w, 0, y0, w, h);
    }
    private void linea(Canvas c, Linea l) {
        // los colores, con su paso de uno a otro a cada lado de cada cambio de hora
        int[] co = new int[2 * l.t.n]; float[] en = new float[2 * l.t.n];
        int n = 0;
        for (int k = 0; k < l.t.n; k++) for (int s = 0; s < 2; s++) {
            float x = (k + (s == 0 ? k == 0 ? 0 : 26 / 60f : k == l.t.n - 1 ? 1 : 34 / 60f)) * l.hora;
            co[n] = l.color(x); en[n++] = x / l.ancho;
        }
        Path r = new Path();
        r.moveTo(0, l.y[0]);
        for (int k = 1; k <= l.t.n; k++) r.cubicTo((k - 1) * l.hora + l.hora / 3, l.y[k - 1] + l.d[k - 1] / 3, k * l.hora - l.hora / 3, l.y[k] - l.d[k] / 3, k * l.hora, l.y[k]);
        limpia();
        p.setStyle(Paint.Style.STROKE); p.setStrokeCap(Paint.Cap.ROUND); p.setStrokeJoin(Paint.Join.ROUND);
        p.setShader(new LinearGradient(0, 0, l.ancho, 0, co, en, Shader.TileMode.CLAMP));
        p.setStrokeWidth(9); p.setAlpha(191); p.setMaskFilter(new BlurMaskFilter(11, BlurMaskFilter.Blur.NORMAL));
        c.drawPath(r, p);
        p.setStrokeWidth(5); p.setAlpha(255); p.setMaskFilter(null);
        c.drawPath(r, p);
    }

    // ---- los dibujos, en un cuadro de 48 con el 0 en el centro ----
    private static final int CLARA = 0, MEDIA = 1, OSCURA = 2;
    private static final int[][] NUBES = {{0xFFFFFFFF, 0xFFC3D1E8}, {0xFFE3E9F4, 0xFF94A3BF}, {0xFF8592B0, 0xFF434F6E}};
    /** uno entero, con su sombra y su porcentaje. s: a cuánto de su tamaño; e: píxeles por punto */
    private void dibujo(Canvas c, Tiempo.Que q, float x, float y, float s, float e, int por) {
        int lado = (int) Math.ceil(60 * s * e);
        Bitmap b = Bitmap.createBitmap(lado, lado, Bitmap.Config.ARGB_8888);
        Canvas k = new Canvas(b);
        k.translate(lado / 2f, lado / 2f); k.scale(s * e, s * e);
        formas(k, q);
        c.save();
        c.translate(x, y);
        if (q == Tiempo.Que.SOL) halo(c, 0, 0, 1.25f * s); else if (q == Tiempo.Que.SOL_NUBES) halo(c, 8 * s, -8 * s, s);
        c.scale(1 / e, 1 / e);
        limpia();
        p.setMaskFilter(new BlurMaskFilter(4 * s * e, BlurMaskFilter.Blur.NORMAL));
        int[] d = new int[2];
        Bitmap a = b.extractAlpha(p, d);
        limpia(); p.setColor(0x59000000);
        c.drawBitmap(a, d[0] - lado / 2f, d[1] - lado / 2f + 2 * s * e, p);
        limpia();
        c.drawBitmap(b, -lado / 2f, -lado / 2f, p);
        c.restore();
        a.recycle(); b.recycle();
        if (!q.cae()) return;
        boolean oscura = q == Tiempo.Que.FUERTE || q == Tiempo.Que.TORMENTA;
        limpia(); p.setTypeface(negrita); p.setTextSize(20); p.setTextAlign(Paint.Align.CENTER); p.setColor(oscura ? Color.WHITE : 0xFF14203C);
        c.drawText(por + "%", x, 130, p);
    }
    private void formas(Canvas c, Tiempo.Que q) {
        if (q.cae()) c.translate(0, -4);
        switch (q) {
            case SOL: sol(c, 0, 0, 1.25f); break;
            case SOL_NUBES: sol(c, 8, -8, 1); nube(c, CLARA, -3, 5, .9f); break;
            case NUBLADO: nube(c, MEDIA, 0, 0, 1); break;
            case NIEBLA: nube(c, MEDIA, 0, -6, 1); raya(c, -12, 9, 7); raya(c, -8, 13, 12.5f); raya(c, -12, 5, 18); break;
            case NOCHE: luna(c, 0, 0, 1); break;
            case NOCHE_NUBES: luna(c, 10, -8, .75f); nube(c, MEDIA, -3, 5, .9f); break;
            case LEVE: nube(c, CLARA, 0, 0, 1); gotas(c, 4, -3, 5); break;
            case LLUVIA: nube(c, MEDIA, 0, 0, 1); gotas(c, 6, -5, 1.5f, 8); break;
            case FUERTE: nube(c, OSCURA, 0, 0, 1); gotas(c, 8, -7, -1.5f, 4, 9.5f); break;
            case TORMENTA: nube(c, OSCURA, 0, 0, 1); gotas(c, 6, -7, 10.5f); rayo(c); break;
            case NIEVE: nube(c, CLARA, 0, 0, 1); copo(c, -8, 14); copo(c, 0, 15.5f); copo(c, 8, 14); break;
            case HELADA: nube(c, MEDIA, 0, 0, 1); gotas(c, 6, -5, 1); copo(c, 8, 14.5f); break;
        }
    }
    private void degradado(float x0, float y0, float x1, float y1, int a, int b) { limpia(); p.setShader(new LinearGradient(x0, y0, x1, y1, a, b, Shader.TileMode.CLAMP)); }
    private void nube(Canvas c, int cual, float x, float y, float s) {
        c.save(); c.translate(x, y); c.scale(s, s);
        Path r = new Path();
        r.moveTo(-10.5f, 8);
        arco(r, -10.5f, 8, 7.8f, false, true, -11.1f, -7.6f); arco(r, -11.1f, -7.6f, 11, false, true, 9.6f, -8.2f); arco(r, 9.6f, -8.2f, 8.2f, false, true, 10, 8);
        r.close();
        degradado(0, -15, 0, 8, NUBES[cual][0], NUBES[cual][1]);
        c.drawPath(r, p);
        c.restore();
    }
    private void sol(Canvas c, float x, float y, float s) {
        limpia(); p.setShader(new RadialGradient(x, y, 9.5f * s, new int[]{0xFFFFF0A8, 0xFFFFC93C, 0xFFFF9F1C}, new float[]{0, .6f, 1}, Shader.TileMode.CLAMP));
        c.drawCircle(x, y, 9.5f * s, p);
    }
    private void halo(Canvas c, float x, float y, float s) {
        limpia(); p.setShader(new RadialGradient(x, y, 19 * s, new int[]{0x8CFFCF4D, 0x00FFCF4D}, new float[]{0, 1}, Shader.TileMode.CLAMP));
        c.drawCircle(x, y, 19 * s, p);
    }
    private void luna(Canvas c, float x, float y, float s) {
        c.save(); c.translate(x, y); c.scale(s, s);
        Path r = new Path();
        r.moveTo(3, -12);
        arco(r, 3, -12, 12, true, false, 12, 5); arco(r, 12, 5, 10, false, true, 3, -12);
        r.close();
        degradado(-12, -12, 12, 12, 0xFFFFFBE6, 0xFFD9D3B4);
        c.drawPath(r, p);
        c.restore();
    }
    private void trazo(float g) { p.setStyle(Paint.Style.STROKE); p.setStrokeCap(Paint.Cap.ROUND); p.setStrokeWidth(g); }
    private void raya(Canvas c, float a, float b, float y) { limpia(); trazo(2.6f); p.setColor(0xFFE8EEF8); c.drawLine(a, y, b, y, p); }
    private void gotas(Canvas c, float l, float... xs) {
        for (float x : xs) {
            float dx = -l * .309f, dy = l * .951f;             // 18 grados hacia la izquierda
            degradado(x, 11.5f, x + dx, 11.5f + dy, 0xFFD4EDFF, 0xFF5DB7FF);
            trazo(3);
            c.drawLine(x, 11.5f, x + dx, 11.5f + dy, p);
        }
    }
    private void copo(Canvas c, float x, float y) {
        limpia(); trazo(1.8f); p.setColor(Color.WHITE);
        for (int i = 0; i < 3; i++) { double a = Math.PI / 2 + i * Math.PI / 3; float dx = (float) (3.6 * Math.cos(a)), dy = (float) (3.6 * Math.sin(a)); c.drawLine(x - dx, y - dy, x + dx, y + dy, p); }
    }
    private void rayo(Canvas c) {
        float[] v = {5, 9, -2.5f, 15.5f, 1.5f, 15.5f, -.5f, 21.5f, 7, 13.5f, 3, 13.5f, 6.5f, 9};
        Path r = new Path();
        r.moveTo(v[0], v[1]);
        for (int i = 2; i < v.length; i += 2) r.lineTo(v[i], v[i + 1]);
        r.close();
        degradado(0, 9, 0, 21.5f, 0xFFFFF3A0, 0xFFFFB81C);
        c.drawPath(r, p);
    }
    /** un trozo de círculo de radio r entre dos puntos, como el arco de SVG: grande = el trozo largo; reloj = hacia donde giran las agujas */
    private static void arco(Path c, float x0, float y0, float r, boolean grande, boolean reloj, float x1, float y1) {
        double dx = (x1 - x0) / 2.0, dy = (y1 - y0) / 2.0, q = Math.hypot(dx, dy), m = Math.sqrt(Math.max(0, r * r - q * q)) / q * (grande == reloj ? -1 : 1);
        double cx = x0 + dx - m * dy, cy = y0 + dy + m * dx;
        double a = Math.toDegrees(Math.atan2(y0 - cy, x0 - cx)), b = Math.toDegrees(Math.atan2(y1 - cy, x1 - cx)) - a;
        if (reloj && b < 0) b += 360; else if (!reloj && b > 0) b -= 360;
        float s = (float) Math.max(r, q);
        c.arcTo((float) cx - s, (float) cy - s, (float) cx + s, (float) cy + s, (float) a, (float) b, false);
    }
}
