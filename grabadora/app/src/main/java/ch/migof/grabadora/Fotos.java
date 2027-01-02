package ch.migof.grabadora;

import android.content.Context;
import android.graphics.*;
import android.os.*;
import java.io.*;
import java.net.*;
import java.nio.charset.StandardCharsets;
import java.time.LocalDate;
import java.util.*;
import org.json.*;

/**
 * Las fotos de fondo. Con wifi, nuevas de Unsplash; si no hay, tarda o falla, una de la reserva: las de assets/reserva.txt, que se bajan una sola vez de Wikimedia Commons y se quedan en la tablet.
 * Todo va en un hilo de la menor prioridad y ningún fallo sale de aquí: la grabación no se entera.
 */
final class Fotos {
    private static final String NUEVAS = "https://ywrysnfdytaavzflxjxj.supabase.co/functions/v1/fotos", COMMONS = "https://thumb.wikimedia.org/wikipedia/commons/thumb/", PAGINA = "https://commons.wikimedia.org/wiki/File:";
    private static final String QUIEN = "Grabadora/" + BuildConfig.VERSION_NAME + " (https://github.com/migof220/mis-apps)";      // Wikimedia pide saber quién baja y cómo encontrarlo
    private static final long ENTRE = 6_000, CASTIGO = 20 * 60_000;      // entre una foto de la reserva y la siguiente; y lo que se espera si Wikimedia dice que vas muy deprisa
    private static final long LIBRE = 1_500_000_000L, POCO = 700_000_000L;      // las grabaciones van primero: con menos de LIBRE no se baja más, y con menos de POCO se borran fotos
    private static final int REPETIR = 60, TOPE = 25_000_000;      // días sin repetir, y lo más que puede pesar una

    /** una foto lista para poner: del tamaño de la pantalla y con el sitio de la hora */
    static final class Foto { Bitmap bm; Colocar sitio; String id, tipo, credito, enlace, aviso; }
    private static final class Ficha { String id, ruta, autor, licencia, tiempos, momentos, tipo; boolean luna, mala; int ancho; File f; }

    private final Context c;
    private final Handler h;
    private final java.util.function.Consumer<Foto> lista;
    private final File dir;
    private final List<Ficha> reserva = new ArrayList<>();
    private final JSONObject vistas;                       // foto → día en que salió
    private final Random azar = new Random();
    private int w, al;
    private float hora = Colocar.HORA_W;                   // lo que ocupa ahora el bloque de la hora
    private String ultimo = "", pedida = "";
    private volatile boolean activa;
    private boolean leida;
    private long castigo;

    Fotos(Context c, java.util.function.Consumer<Foto> lista) {
        this.c = c; this.lista = lista;
        dir = new File(c.getFilesDir(), "fotos");
        JSONObject v;
        try { v = new JSONObject(Net.prefs(c).getString("vistas", "{}")); } catch (JSONException e) { v = new JSONObject(); }
        vistas = v;
        HandlerThread t = new HandlerThread("fotos", android.os.Process.THREAD_PRIORITY_LOWEST); t.start();
        h = new Handler(t.getLooper());
    }
    void empieza(int w, int al) { activa = true; h.post(() -> { this.w = w; this.al = al; }); h.removeCallbacks(baja); h.postDelayed(baja, 3000); }
    void para() { activa = false; h.removeCallbacks(baja); }
    /** hace falta una foto para este tiempo y este momento. vacia: no hay ninguna puesta. pronto: solo de las guardadas, sin esperar */
    void pide(Tiempo.Icono i, Sol.Momento m, boolean luna, boolean vacia, boolean pronto, float ancho) {
        h.postAtFrontOfQueue(() -> seguro(() -> {
            hora = ancho;
            lee();
            if (vacia) pon(deReserva(i, m, luna));         // primero lo que hay en la tablet: que no espere en negro
            if (pronto) return;
            Foto f = Clima.wifi(c) ? nueva(i, m, luna) : null;
            if (f != null || !vacia) pon(f != null ? f : deReserva(i, m, luna));
        }));
    }
    private interface Cosa { void haz() throws Exception; }
    private void seguro(Cosa x) { try { x.haz(); } catch (OutOfMemoryError e) { android.util.Log.i("grab", "fotos: sin memoria"); } catch (Throwable e) { android.util.Log.i("grab", "fotos: " + e); } }
    private void pon(Foto f) throws JSONException {
        if (f == null || !activa) { if (f != null) f.bm.recycle(); return; }
        long hoy = LocalDate.now().toEpochDay();
        for (Iterator<String> k = vistas.keys(); k.hasNext(); ) { long d = vistas.optLong(k.next()); if (d < hoy - REPETIR || d > hoy + 1) k.remove(); }
        vistas.put(f.id, hoy);
        Net.prefs(c).edit().putString("vistas", vistas.toString()).apply();
        ultimo = f.tipo;
        android.util.Log.i("grab", "foto: " + f.id + " " + f.tipo + " " + f.credito + " hora " + f.sitio.hora + f.sitio.zuzu());
        lista.accept(f);
        if (f.aviso != null) seguro(() -> pregunta(new JSONObject().put("aviso", f.aviso)));      // lo piden las normas de Unsplash al usar una foto
    }

    // ---- nuevas, de Unsplash ----
    static String tiempo(Tiempo.Icono i) {
        if (i == null) return "nubes";
        switch (i) { case SOL: case LUNA: return "despejado"; case NIEBLA: return "niebla"; case LLUVIA: return "lluvia"; case NIEVE: return "nieve"; case TORMENTA: return "tormenta"; default: return "nubes"; }
    }
    private String pregunta(JSONObject o) throws Exception {
        HttpURLConnection k = (HttpURLConnection) new URL(NUEVAS).openConnection();
        try {
            k.setConnectTimeout(8_000); k.setReadTimeout(20_000); k.setDoOutput(true);
            k.setRequestProperty("Content-Type", "application/json"); k.setRequestProperty("x-grab-token", Net.token(c));
            try (OutputStream s = k.getOutputStream()) { s.write(o.toString().getBytes(StandardCharsets.UTF_8)); }
            if (k.getResponseCode() != 200) throw new IOException("unsplash " + k.getResponseCode());
            return new String(todo(k.getInputStream()), StandardCharsets.UTF_8);
        } finally { k.disconnect(); }
    }
    private Foto nueva(Tiempo.Icono i, Sol.Momento m, boolean luna) {
        try {
            JSONArray a = new JSONObject(pregunta(new JSONObject().put("tiempo", tiempo(i)).put("momento", m.name().toLowerCase(Locale.ROOT)).put("luna", luna).put("tipo", ultimo))).getJSONArray("fotos");
            int van = 0;
            for (int n = 0; n < a.length() && van < 4; n++) {
                JSONObject o = a.getJSONObject(n);
                String id = "u" + o.getString("id");
                if (vistas.has(id)) continue;
                van++;
                float r = o.getInt("ancho") / (float) o.getInt("alto");
                int an = Math.round(Math.max(w, al * r) * 1.25f);      // con esto se puede ampliar sin perder nitidez
                Foto f = prepara(baja(o.getString("url") + "&w=" + an + "&q=82&fm=jpg", 12_000), true, hora);
                if (f == null) continue;
                f.id = id; f.tipo = o.optString("tipo"); f.credito = "Foto: " + o.getString("autor") + " / Unsplash"; f.enlace = o.optString("pagina"); f.aviso = o.getString("aviso");
                return f;
            }
            android.util.Log.i("grab", "fotos: ninguna nueva de " + a.length());
        } catch (OutOfMemoryError | Exception e) { android.util.Log.i("grab", "fotos: " + e); }
        return null;
    }

    // ---- la reserva ----
    /** reserva.txt: ruta|autor|licencia|tiempos|momentos|tipo|luna|ancho. Las letras, en el orden de la primera línea del archivo */
    private void lee() throws Exception {
        if (leida) return;
        leida = true;
        dir.mkdirs();
        Map<String, File> hay = new HashMap<>();
        File[] L = dir.listFiles();
        if (L != null) for (File f : L) { if (f.getName().endsWith(".tmp")) f.delete(); else hay.put(f.getName().split("[_.]")[0], f); }
        try (BufferedReader r = new BufferedReader(new InputStreamReader(c.getAssets().open("reserva.txt"), StandardCharsets.UTF_8))) {
            for (String s; (s = r.readLine()) != null; ) {
                String[] p = s.split("\\|");
                if (s.startsWith("#") || p.length < 8) continue;
                Ficha x = new Ficha();
                x.ruta = p[0]; x.autor = p[1]; x.licencia = p[2]; x.tiempos = p[3]; x.momentos = p[4]; x.tipo = p[5]; x.luna = p[6].equals("1"); x.ancho = Integer.parseInt(p[7]);
                x.id = String.format(Locale.ROOT, "%08x", x.ruta.hashCode());
                File f = hay.remove(x.id);
                x.mala = f != null && f.getName().endsWith(".no");
                x.f = x.mala ? null : f;
                reserva.add(x);
            }
        }
        for (File f : hay.values()) f.delete();      // las que ya no están en la lista
    }
    /** que pegue con la hora, que no haya salido, que pegue con el tiempo y que no sea del mismo tipo que la última: en ese orden. De las que ya han salido, la más antigua */
    private Foto deReserva(Tiempo.Icono i, Sol.Momento m, boolean luna) {
        String t = i == null ? "dn" : tiempo(i).equals("niebla") ? "b" : tiempo(i).equals("nieve") ? "s" : tiempo(i).substring(0, 1);
        String mm = m == Sol.Momento.ATARDECER ? "t" : m.name().substring(0, 1).toLowerCase(Locale.ROOT);
        List<Ficha> L = new ArrayList<>();
        Map<Ficha, Double> nota = new HashMap<>();
        for (Ficha x : reserva) {
            if (x.f == null) continue;
            boolean pega = false;
            for (char k : t.toCharArray()) if (x.tiempos.indexOf(k) >= 0) pega = true;
            long vista = vistas.optLong(x.id, 0);
            nota.put(x, (x.momentos.contains(mm) ? 1000 : 0) + (vista == 0 ? 500 : 0) + (pega ? 100 : 0) + (luna == x.luna ? 40 : 0) + (x.tipo.equals(ultimo) ? 0 : 20) + (vista == 0 ? 0 : (LocalDate.now().toEpochDay() - vista)) + azar.nextDouble() * 9);
            L.add(x);
        }
        L.sort((a, b) -> Double.compare(nota.get(b), nota.get(a)));
        Foto peor = null;                                  // con la hora más ancha alguna tapa lo principal: solo si no hay otra
        for (Ficha x : L.subList(0, Math.min(5, L.size()))) try {
            Foto f = new Foto();
            f.bm = BitmapFactory.decodeFile(x.f.getPath());
            if (f.bm == null) { x.f.delete(); x.f = null; continue; }
            f.sitio = coloca(f.bm, hora);
            f.id = x.id; f.tipo = x.tipo; f.credito = "Foto: " + x.autor + " / " + x.licencia; f.enlace = URLDecoder.decode(PAGINA + x.ruta.substring(5), "UTF-8");
            if (f.sitio.sirve()) { if (peor != null) peor.bm.recycle(); return f; }
            if (peor == null) peor = f; else f.bm.recycle();
        } catch (OutOfMemoryError | Exception e) { android.util.Log.i("grab", "fotos: " + e); }
        return peor;
    }
    /** baja una y deja puesta la siguiente para dentro de un rato. Lo bajado, bajado queda: si se corta, sigue por donde iba */
    private final Runnable baja = new Runnable() {
        @Override public void run() {
            long espera = ENTRE;
            try {
                lee();
                long libre = dir.getUsableSpace();
                if (libre < POCO) { borraAlgunas(); espera = 10 * 60_000; }
                else if (libre < LIBRE || !Clima.wifi(c) || SystemClock.elapsedRealtime() < castigo || w == 0) espera = 60_000;
                else {
                    Ficha x = null;
                    for (Ficha y : reserva) if (y.f == null && !y.mala) { x = y; break; }
                    if (x == null) return;             // ya están todas
                    guarda(x);
                }
            } catch (Limite e) { castigo = SystemClock.elapsedRealtime() + CASTIGO; }
            catch (OutOfMemoryError | Exception e) { android.util.Log.i("grab", "reserva: " + e); espera = 60_000; }
            if (activa) h.postDelayed(this, espera);
        }
    };
    private static final class Limite extends IOException { }
    private void guarda(Ficha x) throws Exception {
        byte[] b;
        try { b = baja(COMMONS + x.ruta + "/" + x.ancho + "px-" + x.ruta.substring(5), 20_000); }
        catch (FileNotFoundException e) { x.mala = true; return; }      // la han quitado: esta vez se salta
        Foto f = prepara(b, false, Colocar.HORA_W);      // vale para cualquier día: se recorta con lo mínimo, y la hora se coloca al ponerla
        if (f == null) { x.mala = true; Store.write(new File(dir, x.id + ".no"), new byte[0]); return; }
        File d = new File(dir, x.id + ".jpg"), t = new File(d.getPath() + ".tmp");
        try (FileOutputStream o = new FileOutputStream(t)) { if (!f.bm.compress(Bitmap.CompressFormat.JPEG, 90, o)) throw new IOException("no se guarda"); o.getFD().sync(); }
        catch (IOException e) { t.delete(); throw e; }
        finally { f.bm.recycle(); }
        if (t.renameTo(d)) x.f = d;
    }
    private void borraAlgunas() {
        int n = 20;
        for (int i = reserva.size() - 1; i >= 0 && n > 0; i--) { Ficha x = reserva.get(i); if (x.f != null) { x.f.delete(); x.f = null; n--; } }
    }
    /** para la información: cuántas hay guardadas */
    int guardadas() { int n = 0; for (Ficha x : reserva) if (x.f != null) n++; return n; }

    // ---- bajar y preparar ----
    private static byte[] todo(InputStream i) throws IOException {
        ByteArrayOutputStream r = new ByteArrayOutputStream(65536);
        try (InputStream x = i) { byte[] b = new byte[16384]; for (int n; (n = x.read(b)) > 0; ) { r.write(b, 0, n); if (r.size() > TOPE) throw new IOException("demasiado grande"); } }
        return r.toByteArray();
    }
    private static byte[] baja(String u, int ms) throws IOException {
        HttpURLConnection k = (HttpURLConnection) new URL(u).openConnection();
        try {
            k.setConnectTimeout(ms); k.setReadTimeout(ms); k.setRequestProperty("User-Agent", QUIEN);
            int r = k.getResponseCode();
            if (r == 429 || r == 503) throw new Limite();
            if (r == 404 || r == 410) throw new FileNotFoundException(u);
            if (r != 200) throw new IOException("" + r);
            byte[] b = todo(k.getInputStream());
            if (k.getContentLength() > b.length) throw new IOException("a medias");
            return b;
        } finally { k.disconnect(); }
    }
    /** recorta la foto al tamaño de la pantalla donde mejor queden los bloques. null = no sirve. nueva: se comprueba que no sea en blanco y negro */
    private Foto prepara(byte[] b, boolean nueva, float ancho) throws IOException {
        BitmapFactory.Options o = new BitmapFactory.Options();
        o.inJustDecodeBounds = true;
        BitmapFactory.decodeByteArray(b, 0, b.length, o);
        int sw = o.outWidth, sh = o.outHeight;
        if (sw <= 0 || sh <= 0) throw new IOException("no es una imagen");
        Bitmap g = null, m = null;
        try {
            o = new BitmapFactory.Options();
            g = BitmapFactory.decodeByteArray(b, 0, b.length, o);
            if (g == null) throw new IOException("imagen rota");
            int mw = 192, mh = Math.max(40, Math.round(192f * sh / sw));
            m = reduce(g, mw, mh);
            int[] px = new int[mw * mh];
            m.getPixels(px, 0, mw, 0, 0, mw, mh);
            if (nueva && Colocar.color(px) < .035) return null;
            Colocar q = Colocar.elige(px, mw, mh, Math.max(1, Math.min(sw, sh * w / (float) al) / w * 1.02f), ancho, -1);
            if (q == null || !q.sirve()) return null;
            Foto f = new Foto();
            f.bm = Bitmap.createBitmap(w, al, Bitmap.Config.ARGB_8888);
            Rect de = new Rect(Math.round(q.x * sw), Math.round(q.y * sh), Math.round((q.x + q.w) * sw), Math.round((q.y + q.h) * sh));
            new Canvas(f.bm).drawBitmap(g, de, new Rect(0, 0, w, al), new Paint(Paint.FILTER_BITMAP_FLAG));
            f.sitio = coloca(f.bm, ancho);
            return f;
        } finally { for (Bitmap x : new Bitmap[]{g, m}) if (x != null) x.recycle(); }
    }
    private static Colocar coloca(Bitmap b, float ancho) {
        Bitmap s = reduce(b, 320, 200);
        int[] px = new int[320 * 200];
        s.getPixels(px, 0, 320, 0, 0, 320, 200);
        s.recycle();
        return Colocar.en(px, 320, 200, ancho, caras(b));
    }
    /** las caras de personas que encuentra Android en la foto ya recortada, sobre 960 × 600 */
    private static float[] caras(Bitmap b) {
        final int w = 640, h = 400, n = 8;
        Bitmap s = reduce(b, w, h), g = null;
        try {
            g = s.copy(Bitmap.Config.RGB_565, false);
            android.media.FaceDetector.Face[] v = new android.media.FaceDetector.Face[n];
            int k = new android.media.FaceDetector(w, h, n).findFaces(g, v);
            float[] r = new float[4 * k];
            PointF p = new PointF();
            for (int i = 0; i < k; i++) {
                v[i].getMidPoint(p);
                float d = v[i].eyesDistance(), e = Colocar.W / w;
                r[4 * i] = (p.x - 1.3f * d) * e; r[4 * i + 1] = (p.y - 1.3f * d) * e; r[4 * i + 2] = (p.x + 1.3f * d) * e; r[4 * i + 3] = (p.y + 2 * d) * e;
            }
            return r;
        } catch (RuntimeException | LinkageError e) { android.util.Log.i("grab", "caras: " + e); return new float[0]; }      // sin ellas también se coloca
        finally { s.recycle(); if (g != null) g.recycle(); }
    }
    /** a la mitad cada vez: cada punto sale de todos los que cubre, no de unos pocos */
    private static Bitmap reduce(Bitmap g, int w, int h) {
        Bitmap a = g;
        while (a.getWidth() > 2 * w && a.getHeight() > 2 * h) { Bitmap n = Bitmap.createScaledBitmap(a, a.getWidth() / 2, a.getHeight() / 2, true); if (a != g) a.recycle(); a = n; }
        Bitmap n = Bitmap.createScaledBitmap(a, w, h, true);
        if (a != g && a != n) a.recycle();
        return n;
    }
}
