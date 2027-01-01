package ch.migof.grabadora;

import java.util.*;

/** Qué se dibuja en la línea del tiempo y dónde: los dibujos, las horas, y la máxima y la mínima. Solo cuentas, en un gráfico de «ancho» × 194; no pinta nada. */
final class Linea {
    /** medida: la mitad de lo que ocupa a lo ancho el dibujo ya a su tamaño */
    static final float MITAD_CAE = 36.5f, MITAD_CIELO = 30.5f;
    static final int SEPARA = 10;                           // lo menos que queda entre dos horas
    static final float ALTA = 34, BAJA = 80;                // dónde van la máxima y la mínima

    /** un dibujo centrado en x. a, b: de qué hora a qué hora es. por: el porcentaje más alto, si cae algo */
    static final class Dibujo { Tiempo.Que q; int a, b, por; float x; Dibujo(Tiempo.Que q, int a, int b, int por) { this.q = q; this.a = a; this.b = b; this.por = por; } float mitad() { return q.cae() ? MITAD_CAE : MITAD_CIELO; } }
    /** una hora escrita abajo. fuerte: aquí empieza, para o cambia lo que cae */
    static final class Marca { String s; float x, w; int k; boolean fuerte; double peso; }
    /** la máxima o la mínima: el punto y, encima, el número, que puede ir corrido para no salirse ni pisar al otro */
    static final class Punto { String s; float x, y, tx, w; }

    final Tiempo.Tramo t; final float ancho, hora;
    final Tiempo.Que[] q;
    final float[] y, d;                                     // la curva: altura y pendiente en cada hora
    final List<Dibujo> dibujos = new ArrayList<>();
    final List<Marca> marcas = new ArrayList<>();
    final List<Punto> puntos = new ArrayList<>();

    interface Mide { float ancho(String s, boolean fuerte); }
    /** horas: lo que ocupa una hora escrita; numeros: lo que ocupan la máxima y la mínima */
    Linea(Tiempo.Tramo t, float ancho, Mide horas, Mide numeros) {
        this.t = t; this.ancho = ancho; hora = ancho / t.n;
        q = new Tiempo.Que[t.n];
        for (int k = 0; k < t.n; k++) q[k] = t.que(k);
        y = new float[t.n + 1]; d = new float[t.n + 1];
        curva(numeros); dibujos(); marcas(horas);
    }

    // ---- la temperatura ----
    private void curva(Mide mide) {
        int a = 0, b = 0;
        for (int k = 1; k <= t.n; k++) { if (t.temp(k) > t.temp(a)) a = k; if (t.temp(k) < t.temp(b)) b = k; }
        double va = t.temp(a) - t.temp(b), alto = (BAJA - ALTA) * Math.min(1, va / 4);      // si se llevan menos de 4 grados, más plana
        for (int k = 0; k <= t.n; k++) y[k] = (float) ((ALTA + BAJA) / 2 + alto / 2 - (va == 0 ? 0 : (t.temp(k) - t.temp(b)) / va * alto));
        // suave y sin inventar picos: pendiente 0 donde cambia de sentido
        for (int k = 1; k < t.n; k++) { float m = y[k] - y[k - 1], n = y[k + 1] - y[k]; d[k] = m * n <= 0 ? 0 : 2 * m * n / (m + n); }
        d[0] = y[1] - y[0]; d[t.n] = y[t.n] - y[t.n - 1];
        punto(a, mide);
        if (Tiempo.grados(t.temp(a)).equals(Tiempo.grados(t.temp(b)))) return;
        punto(b, mide);
        Punto p = puntos.get(0), r = puntos.get(1);
        if (p.x > r.x) { Punto s = p; p = r; r = s; }
        float falta = (p.w + r.w) / 2 + 8 - (r.tx - p.tx);
        if (falta <= 0 || Math.abs(p.y - r.y) >= 24) return;
        p.tx = Math.max(p.w / 2, p.tx - falta / 2); r.tx = Math.min(ancho - r.w / 2, Math.max(r.tx, p.tx + (p.w + r.w) / 2 + 8));
        p.tx = Math.min(p.tx, r.tx - (p.w + r.w) / 2 - 8);
    }
    private void punto(int k, Mide mide) {
        Punto p = new Punto();
        p.s = Tiempo.grados(t.temp(k)); p.x = k * hora; p.y = y[k]; p.w = mide.ancho(p.s, true);
        p.tx = Math.max(p.w / 2, Math.min(ancho - p.w / 2, p.x));
        puntos.add(p);
    }
    /** la altura de la línea en x */
    float alto(float x) {
        int k = Math.max(0, Math.min(t.n - 1, (int) (x / hora)));
        float s = x / hora - k, r = 1 - s;
        return r * r * r * y[k] + 3 * r * r * s * (y[k] + d[k] / 3) + 3 * r * s * s * (y[k + 1] - d[k + 1] / 3) + s * s * s * y[k + 1];
    }
    private static final float PASO = 25 / 60f;              // de un color a otro, 25 minutos a cada lado del cambio
    /** el color de la línea en x */
    int color(float x) {
        float h = Math.max(0, Math.min(t.n, x / hora));
        int k = Math.round(h);                               // el cambio de hora más cercano
        if (k < 1 || k >= t.n) return q[k < 1 ? 0 : t.n - 1].color;
        float f = Math.max(0, Math.min(1, (h - k + PASO) / (2 * PASO)));
        int a = q[k - 1].color, b = q[k].color, r = 0xFF;
        for (int s = 16; s >= 0; s -= 8) r = r << 8 | Math.round((a >> s & 255) * (1 - f) + (b >> s & 255) * f);
        return r;
    }

    // ---- los dibujos ----
    private void dibujos() {
        List<Dibujo> L = new ArrayList<>();
        for (int k = 0; k < t.n; k++) {
            Dibujo u = L.isEmpty() ? null : L.get(L.size() - 1);
            int p = q[k].cae() ? t.lluvia(k) : 0;
            if (u != null && u.q == q[k]) { u.b = k + 1; u.por = Math.max(u.por, p); } else L.add(new Dibujo(q[k], k, k + 1, p));
        }
        // un rato de cielo de una hora no lleva dibujo propio: se junta con el cielo de al lado, el más largo
        for (boolean otra = true; otra; ) {
            otra = false;
            for (int i = 0; i < L.size() && !otra; i++) {
                Dibujo x = L.get(i);
                if (x.q.cae() || x.b - x.a > 1) continue;
                Dibujo m = null;
                for (int j = i - 1; j <= i + 1; j += 2) if (j >= 0 && j < L.size() && !L.get(j).q.cae() && (m == null || L.get(j).b - L.get(j).a > m.b - m.a)) m = L.get(j);
                if (m == null) continue;
                m.a = Math.min(m.a, x.a); m.b = Math.max(m.b, x.b);
                L.remove(i);
                for (int j = 1; j < L.size(); j++) if (L.get(j).q == L.get(j - 1).q) { L.get(j - 1).b = L.get(j).b; L.remove(j--); }
                otra = true;
            }
        }
        List<Dibujo> cae = new ArrayList<>(), cielo = new ArrayList<>();
        for (Dibujo x : L) { centra(x); (x.q.cae() ? cae : cielo).add(x); }
        // dos de lluvia que se tocan se quedan en uno: el más grave, con el porcentaje más alto
        for (int i = 1; i < cae.size(); i++) {
            Dibujo a = cae.get(i - 1), b = cae.get(i);
            if (b.x - a.x >= 2 * MITAD_CAE) continue;
            if (b.q.compareTo(a.q) > 0) a.q = b.q;
            a.b = b.b; a.por = Math.max(a.por, b.por); centra(a);
            cae.remove(i); i = Math.max(0, i - 2);
        }
        dibujos.addAll(cae);
        // los de cielo, donde quede sitio dentro de sus horas; primero los ratos más largos
        cielo.sort((a, b) -> (b.b - b.a) - (a.b - a.a));
        for (Dibujo x : cielo) {
            float a = 0, b = ancho;                          // el hueco libre alrededor de su centro
            for (Dibujo o : dibujos) if (o.x <= x.x) a = Math.max(a, o.x + o.mitad()); else b = Math.min(b, o.x - o.mitad());
            if (b - a < 2 * MITAD_CIELO) continue;
            x.x = Math.max(a + MITAD_CIELO, Math.min(b - MITAD_CIELO, x.x));
            if (x.x >= x.a * hora && x.x <= x.b * hora) dibujos.add(x);
        }
        dibujos.sort((a, b) -> Float.compare(a.x, b.x));
    }
    private void centra(Dibujo x) { x.x = Math.max(x.mitad(), Math.min(ancho - x.mitad(), (x.a + x.b) / 2f * hora)); }

    // ---- las horas ----
    private void marcas(Mide mide) {
        int[] f = t.rato();
        List<Marca> L = new ArrayList<>();
        for (int k = 1; k < t.n; k++) {
            if (q[k] == q[k - 1] || !q[k].cae() && !q[k - 1].cae()) continue;
            Marca m = marca(Tiempo.hm(t.hora(k), t.p.zona), k, true, mide);
            m.peso = (q[k].compareTo(q[k - 1]) > 0 ? q[k] : q[k - 1]).ordinal() + (f != null && (k == f[0] || k == f[1]) ? .5 : 0);      // las de la frase, antes que otras iguales
            L.add(m);
        }
        L.sort((a, b) -> Double.compare(b.peso, a.peso));      // si no caben, queda la del cambio más grave
        for (Marca m : L) if (libre(m)) marcas.add(m);
        List<Marca> flojas = new ArrayList<>();
        for (int k = 0; k <= t.n; k++) {
            java.time.ZonedDateTime z = java.time.Instant.ofEpochMilli(t.hora(k)).atZone(t.p.zona);
            int h = z.getHour();
            if (h % 6 != 0 || h == 0 && k > 0 && java.time.Instant.ofEpochMilli(t.hora(k - 1)).atZone(t.p.zona).getHour() == 0) continue;
            boolean cerca = false;
            for (Marca m : marcas) if (Math.abs(m.k - k) < 3) cerca = true;
            if (!cerca) flojas.add(marca(h == 0 ? Tiempo.SEMANA[z.getDayOfWeek().getValue() - 1] : h + ":00", k, false, mide));
        }
        for (Marca m : flojas) if (libre(m)) marcas.add(m);
        if (t.hoy) { Marca m = marca("Ahora", 0, false, mide); if (libre(m)) marcas.add(m); }
    }
    private Marca marca(String s, int k, boolean fuerte, Mide mide) {
        Marca m = new Marca();
        m.s = s; m.k = k; m.fuerte = fuerte; m.w = mide.ancho(s, fuerte);
        m.x = Math.max(m.w / 2, Math.min(ancho - m.w / 2, k * hora));
        return m;
    }
    private boolean libre(Marca m) { for (Marca o : marcas) if (Math.abs(o.x - m.x) < (o.w + m.w) / 2 + SEPARA) return false; return true; }
}
