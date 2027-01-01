package ch.migof.grabadora;

import android.content.*;
import android.net.*;
import android.os.*;
import java.io.*;
import java.net.*;
import java.nio.charset.StandardCharsets;
import java.util.*;
import org.json.*;

/** Los sitios guardados y su tiempo. Baja la previsión y los avisos cada 30 minutos, en su propio hilo y con menos prioridad que nada: si falla, se queda lo último bueno y no se entera nadie. */
final class Clima {
    private static final String PREVISION = "https://api.open-meteo.com/v1/forecast?hourly=temperature_2m,precipitation_probability,weather_code,is_day&daily=temperature_2m_max,temperature_2m_min&forecast_days=8&timeformat=unixtime&timezone=auto";
    private static final String AVISOS = "https://feeds.meteoalarm.org/feeds/meteoalarm-legacy-atom-switzerland";
    private static final String BUSCA = "https://geocoding-api.open-meteo.com/v1/search?count=6&language=es&format=json&name=";
    private static final long CADA = 30 * 60_000, OTRA = 5 * 60_000;      // si no ha podido, lo intenta antes
    private static final int TOPE = 20_000_000, MAX = 8;
    volatile Tiempo.Prevision prev;
    volatile List<Tiempo.Aviso> avisos = new ArrayList<>();
    final List<Tiempo.Sitio> sitios = new ArrayList<>();      // solo lo toca la pantalla
    volatile Tiempo.Sitio sitio;
    private final Context c;
    private final Handler h;
    private final Runnable listo;
    private final File guardado;               // la última previsión: al encender sin wifi, sirve si es de hace poco
    private long tocaP, tocaA;                 // cuándo toca bajar cada cosa (reloj de la tablet encendida)
    private Tiempo.Sitio de;                   // de qué sitio es lo que hay
    private String etag, fecha;                // para no volver a bajar los avisos si no han cambiado

    Clima(Context c, Runnable listo) {
        this.c = c; this.listo = listo;
        guardado = new File(c.getFilesDir(), "tiempo.json");
        try {
            JSONObject o = new JSONObject(Net.prefs(c).getString("sitios", "{}"));
            JSONArray a = o.getJSONArray("l");
            for (int i = 0; i < a.length(); i++) sitios.add(Tiempo.Sitio.de(a.getJSONObject(i)));
            sitio = sitios.get(o.getInt("i"));
        } catch (JSONException | RuntimeException e) { sitios.clear(); sitios.add(Tiempo.ZURICH); sitio = Tiempo.ZURICH; }
        HandlerThread t = new HandlerThread("tiempo", android.os.Process.THREAD_PRIORITY_LOWEST); t.start();
        h = new Handler(t.getLooper());
        h.post(this::recupera);
    }
    void empieza() { h.removeCallbacks(vuelta); h.post(vuelta); }
    void para() { h.removeCallbacks(vuelta); }

    // ---- los sitios ----
    void elige(Tiempo.Sitio s) {
        Tiempo.Sitio ya = null;
        for (Tiempo.Sitio x : sitios) if (x.es(s)) ya = x;
        if (ya == null) { if (sitios.size() >= MAX) return; sitios.add(ya = s); }
        if (ya != sitio) { sitio = ya; prev = null; avisos = new ArrayList<>(); empieza(); }
        guarda();
        listo.run();
    }
    boolean llena() { return sitios.size() >= MAX; }
    void quita(Tiempo.Sitio s) { if (s != sitio) { sitios.remove(s); guarda(); } }
    private void guarda() {
        try {
            JSONArray a = new JSONArray();
            for (Tiempo.Sitio s : sitios) a.put(s.json());
            Net.prefs(c).edit().putString("sitios", new JSONObject().put("l", a).put("i", sitios.indexOf(sitio)).toString()).apply();
        } catch (JSONException e) { /* no pasa */ }
    }
    /** busca en otro hilo. null = no hay conexión */
    static void busca(String q, java.util.function.Consumer<List<Tiempo.Sitio>> dice) {
        new Thread(() -> {
            List<Tiempo.Sitio> L = null;
            try { L = Tiempo.sitios(baja(BUSCA + URLEncoder.encode(q, "UTF-8"))); } catch (Throwable e) { android.util.Log.i("grab", "sitios: " + e); }
            dice.accept(L);
        }).start();
    }

    // ---- el tiempo ----
    private final Runnable vuelta = new Runnable() {
        @Override public void run() {
            long a = SystemClock.elapsedRealtime();
            Tiempo.Sitio s = sitio;
            if (s != de) { de = s; tocaP = tocaA = 0; etag = fecha = null; }
            if (a >= tocaP) { tocaP = a + (previsionNueva(s) ? CADA : OTRA); listo.run(); }
            if (a >= tocaA && s.pais.equals("CH") && wifi(c)) { tocaA = a + (avisosNuevos(s) ? CADA : OTRA); listo.run(); }      // la lista de avisos es la de Suiza
            h.postDelayed(this, 60_000);
        }
    };
    static boolean wifi(Context c) {
        try {
            ConnectivityManager m = c.getSystemService(ConnectivityManager.class);
            NetworkCapabilities n = m.getNetworkCapabilities(m.getActiveNetwork());
            return n != null && n.hasTransport(NetworkCapabilities.TRANSPORT_WIFI);
        } catch (Throwable e) { return false; }
    }
    private static HttpURLConnection abre(String u) throws IOException {
        HttpURLConnection k = (HttpURLConnection) new URL(u).openConnection();
        k.setConnectTimeout(15_000); k.setReadTimeout(20_000);
        return k;
    }
    private static String baja(String u) throws IOException {
        HttpURLConnection k = abre(u);
        try {
            if (k.getResponseCode() != 200) throw new IOException("" + k.getResponseCode());
            ByteArrayOutputStream r = new ByteArrayOutputStream();
            try (InputStream i = k.getInputStream()) { byte[] b = new byte[4096]; for (int n; (n = i.read(b)) > 0; ) { r.write(b, 0, n); if (r.size() > 400_000) throw new IOException("demasiado largo"); } }
            return r.toString("UTF-8");
        } finally { k.disconnect(); }
    }
    private static String clave(Tiempo.Sitio s) { return s.lat + " " + s.lon; }
    private boolean previsionNueva(Tiempo.Sitio s) {
        try {
            String j = baja(PREVISION + "&latitude=" + s.lat + "&longitude=" + s.lon);
            Tiempo.Prevision p = Tiempo.prevision(j, System.currentTimeMillis());
            if (s != sitio) return false;      // ha cambiado de sitio mientras tanto
            prev = p;
            Store.write(guardado, (p.bajada + "\n" + clave(s) + "\n" + j).getBytes(StandardCharsets.UTF_8));
            return true;
        } catch (Throwable e) { android.util.Log.i("grab", "tiempo: " + e); return false; }
    }
    private void recupera() {
        try {
            String[] p = Store.text(guardado).split("\n", 3);
            if (prev == null && p[1].equals(clave(sitio)) && System.currentTimeMillis() - Long.parseLong(p[0]) < Tiempo.VALE) { prev = Tiempo.prevision(p[2], Long.parseLong(p[0])); listo.run(); }
        } catch (Throwable e) { /* no la hay, o no sirve */ }
    }
    private boolean avisosNuevos(Tiempo.Sitio s) {
        HttpURLConnection k = null;
        try {
            k = abre(AVISOS);
            if (etag != null) k.setRequestProperty("If-None-Match", etag);
            if (fecha != null) k.setRequestProperty("If-Modified-Since", fecha);
            int r = k.getResponseCode();
            if (r == 304) return true;
            if (r != 200) return false;
            List<Tiempo.Aviso> L;
            try (InputStream i = new FilterInputStream(k.getInputStream()) {
                private int van;
                private int cuenta(int n) throws IOException { if (n > 0 && (van += n) > TOPE) throw new IOException("demasiado largo"); return n; }
                @Override public int read() throws IOException { int b = super.read(); cuenta(b < 0 ? 0 : 1); return b; }
                @Override public int read(byte[] b, int o, int n) throws IOException { return cuenta(super.read(b, o, n)); }
            }) { L = Tiempo.avisos(i, s, System.currentTimeMillis()); }
            if (s != sitio) return false;
            avisos = L;
            etag = k.getHeaderField("ETag"); fecha = k.getHeaderField("Last-Modified");
            return true;
        } catch (Throwable e) { android.util.Log.i("grab", "avisos: " + e); return false; }
        finally { if (k != null) k.disconnect(); }
    }
}
