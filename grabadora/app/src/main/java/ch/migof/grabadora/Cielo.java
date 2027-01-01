package ch.migof.grabadora;

import android.content.Context;
import android.graphics.*;
import android.view.View;
import java.time.LocalDate;

/** El tiempo de un día: el sitio, los grados, si llueve, el aviso oficial y el gráfico. Medido sobre una pantalla de 960 × 600 y pintado a escala. */
class Cielo extends View {
    static final float ANCHO = 520, ALTO = 276, LINEA = 34;      // LINEA: hasta dónde llega el nombre del sitio, que se toca para cambiarlo
    private static final int AMARILLO = 0xFFFFD02B, VIVO = 0xFF3D95FF, APAGADO = 0x803D95FF, LLUVIA = 0xFF9CC8FF;
    private static final int[] NIVEL = {0, 0xFFFFD84D, 0xFFFFA733, 0xFFFF7A70};
    private final Paint p = new Paint(Paint.ANTI_ALIAS_FLAG);
    private final Typeface normal = Typeface.create("sans-serif", Typeface.NORMAL), media = Typeface.create("sans-serif-medium", Typeface.NORMAL), fina = Typeface.create("sans-serif-light", Typeface.NORMAL);
    private Tiempo.Tramo tramo;
    private int dia;                                   // 0, hoy; hasta 6
    private String nombre = "", cual = "", grados = "", lluvia = "", aviso = "", visto = "";
    private int nivel;

    Cielo(Context c) { super(c); }
    /** se llama cada segundo: solo repinta si cambia lo que se ve. false = no hay nada que enseñar */
    boolean pon(Clima k, int d, long t) {
        Tiempo.Prevision v = k.prev;
        Tiempo.Tramo r = v == null || !v.sirve(t) ? null : v.tramo(d, t);
        if (r == null) { tramo = null; visto = ""; return false; }
        Tiempo.Aviso a = Tiempo.elige(k.avisos, d == 0 ? t : r.hora(0), r.hora(r.n), t);
        String clave = v.bajada + "/" + r.i + "/" + d + "/" + k.sitio.nombre + (a == null ? "" : a.nivel + a.texto(Math.max(t, r.hora(0)), v.zona));
        if (clave.equals(visto)) return true;
        visto = clave; tramo = r; dia = d;
        LocalDate f = v.hoy(t).plusDays(d);
        String s = Tiempo.SEMANA[f.getDayOfWeek().getValue() - 1] + " " + f.getDayOfMonth();
        nombre = k.sitio.nombre;
        cual = " · " + (d == 0 ? "Hoy" : d == 1 ? "Mañana, " + s : Character.toUpperCase(s.charAt(0)) + s.substring(1));
        double[] m = v.maxmin(f);
        grados = d == 0 ? Tiempo.grados(r.temp(0)) : m == null ? "" : Tiempo.grados(m[0]) + " / " + Tiempo.grados(m[1]);
        lluvia = r.frase();
        nivel = a == null ? 0 : a.nivel;
        aviso = a == null ? "" : a.texto(d == 0 ? t : r.hora(0), v.zona);
        setContentDescription(nombre + cual + " " + grados + ". " + (lluvia.isEmpty() ? "Sin lluvia" : lluvia) + ". " + aviso);
        invalidate();
        return true;
    }
    @Override protected void onDraw(Canvas c) {
        if (tramo == null) return;
        c.save();
        c.scale(getWidth() / ANCHO, getHeight() / ALTO);
        cabecera(c);
        grafico(c);
        for (int i = 0; i < Tiempo.DIAS; i++) { letra(1, i == dia ? Color.WHITE : 0x70FFFFFF, normal, Paint.Align.CENTER); c.drawCircle(ANCHO / 2 + (i - 3) * 13, 271, i == dia ? 3.6f : 2.8f, p); }
        c.restore();
    }
    private void letra(float s, int color, Typeface t, Paint.Align a) { p.setStyle(Paint.Style.FILL); p.setTextAlign(a); p.setTypeface(t); p.setTextSize(s); p.setColor(color); }
    private void cabecera(Canvas c) {
        letra(46, Color.WHITE, fina, Paint.Align.RIGHT);
        c.drawText(grados, ANCHO, 39, p);
        float cabe = ANCHO - p.measureText(grados) - 16;
        letra(25, dia == 0 ? Color.WHITE : AMARILLO, normal, Paint.Align.LEFT);
        String n = nombre;
        while (n.length() > 3 && p.measureText(n + cual) > cabe) n = n.substring(0, n.length() - 2).trim() + "…";      // un nombre muy largo se corta; el día, no
        c.drawText(n + cual, 0, 28, p);
        String s = lluvia.isEmpty() ? "Sin lluvia" : lluvia;
        letra(20, lluvia.isEmpty() ? Color.WHITE : LLUVIA, normal, Paint.Align.LEFT);
        float a = p.measureText(s), b = p.measureText(aviso), k = Math.min(1, (ANCHO - 18) / (a + b));
        p.setTextSize(20 * k);
        c.drawText(s, 0, 66, p);
        letra(20 * k, NIVEL[nivel], normal, Paint.Align.RIGHT);
        c.drawText(aviso, ANCHO, 66, p);
    }
    private float x(float k) { return 24 + k * (ANCHO - 48) / tramo.n; }
    private void grafico(Canvas c) {
        final int n = tramo.n;
        final float suelo = 238, barra = 40, arriba = 149, abajo = 175;
        // la lluvia: una barra por hora, y encima de la más alta, cuánto
        int mas = 0;
        for (int k = 0; k < n; k++) {
            int q = tramo.lluvia(k);
            if (q > tramo.lluvia(mas)) mas = k;
            if (q == 0) continue;
            letra(1, q >= 30 ? VIVO : APAGADO, normal, Paint.Align.LEFT);
            c.drawRoundRect(x(k) + 1.5f, suelo - barra * q / 100, x(k + 1) - 1.5f, suelo, 2, 2, p);
        }
        int q = tramo.lluvia(mas);
        if (q > 0) { letra(14, LLUVIA, media, Paint.Align.CENTER); c.drawText(q + " %", x(mas + .5f), suelo - barra * q / 100 - 4, p); }
        // la temperatura: una línea suave y sin inventar picos, con pendiente 0 donde cambia de sentido
        double mn = 99, mx = -99;
        for (int k = 0; k <= n; k++) { mn = Math.min(mn, tramo.temp(k)); mx = Math.max(mx, tramo.temp(k)); }
        float[] y = new float[n + 1], d = new float[n + 1];
        for (int k = 0; k <= n; k++) y[k] = mx - mn < .05 ? (arriba + abajo) / 2 : (float) (abajo - (tramo.temp(k) - mn) / (mx - mn) * (abajo - arriba));
        for (int k = 1; k < n; k++) { float a = y[k] - y[k - 1], b = y[k + 1] - y[k]; d[k] = a * b <= 0 ? 0 : 2 * a * b / (a + b); }
        d[0] = y[1] - y[0]; d[n] = y[n] - y[n - 1];
        float paso = x(1) - x(0);
        Path l = new Path();
        l.moveTo(x(0), y[0]);
        for (int k = 1; k <= n; k++) l.cubicTo(x(k - 1) + paso / 3, y[k - 1] + d[k - 1] / 3, x(k) - paso / 3, y[k] - d[k] / 3, x(k), y[k]);
        linea(3, Color.WHITE); p.setStrokeJoin(Paint.Join.ROUND);
        c.drawPath(l, p);
        // cada cuatro horas: icono, grados y hora, cada cosa en su fila
        for (int k : tramo.columnas()) {
            float cx = x(k);
            c.save(); c.translate(cx, 98); c.scale(.82f, .82f); icono(c, tramo.icono(k), 0, 0); c.restore();
            letra(20, Color.WHITE, normal, Paint.Align.CENTER);
            c.drawText(Tiempo.grados(tramo.temp(k)), cx + 3, 137, p);
            letra(16, 0xFFE0E0E0, normal, Paint.Align.CENTER);
            c.drawText(tramo.hoy && k == 0 ? "Ahora" : Tiempo.hm(tramo.hora(k), tramo.p.zona), cx, 257, p);
        }
    }

    // ---- los iconos, de 44 de ancho y centrados en x, y ----
    private void lleno(int color) { p.setStyle(Paint.Style.FILL); p.setColor(color); }
    private void linea(float g, int color) { p.setStyle(Paint.Style.STROKE); p.setStrokeWidth(g); p.setStrokeCap(Paint.Cap.ROUND); p.setColor(color); }
    private void sol(Canvas c, float x, float y, float r) {
        lleno(AMARILLO);
        c.drawCircle(x, y, r, p);
        linea(r * .28f, AMARILLO);
        for (int i = 0; i < 8; i++) { double a = Math.PI * i / 4; float s = (float) Math.sin(a), o = (float) Math.cos(a); c.drawLine(x + o * r * 1.45f, y + s * r * 1.45f, x + o * r * 1.85f, y + s * r * 1.85f, p); }
    }
    private void nube(Canvas c, float x, float y, int color) {
        lleno(color);
        c.drawCircle(x - 10, y + 2, 8, p);
        c.drawCircle(x + 1, y - 4, 11, p);
        c.drawCircle(x + 12, y + 3, 7, p);
        c.drawRoundRect(x - 18, y + 1, x + 19, y + 10, 5, 5, p);
    }
    private void icono(Canvas c, Tiempo.Icono i, float x, float y) {
        final int CLARA = 0xFFE4E7EC, OSCURA = 0xFF9AA3B0;
        switch (i) {
            case SOL: sol(c, x, y, 9.5f); break;
            case LUNA: {
                lleno(0xFFE9E3C4);
                Path a = new Path(), b = new Path();
                a.addCircle(x, y, 14, Path.Direction.CW); b.addCircle(x + 8, y - 5, 12, Path.Direction.CW);
                a.op(b, Path.Op.DIFFERENCE);
                c.drawPath(a, p); break;
            }
            case NUBE: nube(c, x, y, CLARA); break;
            case NUBE_SOL: sol(c, x + 9, y - 6, 7); nube(c, x - 3, y + 4, CLARA); break;
            case NIEBLA: linea(3.5f, OSCURA); c.drawLine(x - 15, y - 9, x + 11, y - 9, p); c.drawLine(x - 11, y - 1, x + 16, y - 1, p); c.drawLine(x - 16, y + 7, x + 9, y + 7, p); break;
            case LLUVIA: nube(c, x, y - 5, CLARA); linea(3.5f, VIVO); for (int j = -1; j < 2; j++) c.drawLine(x + j * 10 + 2, y + 9, x + j * 10 - 2, y + 16, p); break;
            case NIEVE: nube(c, x, y - 5, CLARA); lleno(Color.WHITE); for (int j = -1; j < 2; j++) c.drawCircle(x + j * 10, y + (j == 0 ? 15 : 11), 2.6f, p); break;
            default: {
                nube(c, x, y - 5, OSCURA);
                lleno(AMARILLO);
                Path r = new Path();
                r.moveTo(x + 3, y + 2); r.lineTo(x - 6, y + 11); r.lineTo(x - 1, y + 11); r.lineTo(x - 4, y + 19); r.lineTo(x + 7, y + 8); r.lineTo(x + 1, y + 8); r.close();
                c.drawPath(r, p);
            }
        }
    }
}
