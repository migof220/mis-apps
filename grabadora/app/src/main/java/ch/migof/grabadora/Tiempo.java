package ch.migof.grabadora;

import java.io.*;
import java.time.*;
import java.util.*;
import javax.xml.parsers.SAXParserFactory;
import org.json.*;
import org.xml.sax.*;
import org.xml.sax.helpers.DefaultHandler;

/** Entiende la previsión (Open-Meteo), los sitios y los avisos oficiales (MeteoAlarm). Ni baja ni pinta nada. */
final class Tiempo {
    static final long HORA = 3600_000L, VALE = 2 * HORA;      // un dato de hace más de 2 horas ya no se enseña
    static final int HORAS = 24, DIAS = 7;                     // lo que abarca el gráfico, y cuántos días se pueden mirar

    /** un sitio del que se mira el tiempo */
    static final class Sitio {
        final String nombre, donde, pais; final double lat, lon;      // donde: región y país, para distinguir los que se llaman igual; pais: CH, ES…
        Sitio(String n, String d, String p, double la, double lo) { nombre = n; donde = d; pais = p; lat = la; lon = lo; }
        boolean es(Sitio o) { return Math.abs(lat - o.lat) < .005 && Math.abs(lon - o.lon) < .005; }
        JSONObject json() throws JSONException { return new JSONObject().put("n", nombre).put("d", donde).put("p", pais).put("la", lat).put("lo", lon); }
        static Sitio de(JSONObject o) throws JSONException { return new Sitio(o.getString("n"), o.optString("d"), o.optString("p"), o.getDouble("la"), o.getDouble("lo")); }
    }
    static final Sitio ZURICH = new Sitio("Zúrich", "Zúrich, Suiza", "CH", 47.37, 8.54);
    /** lo que contesta el buscador de sitios */
    static List<Sitio> sitios(String json) throws JSONException {
        List<Sitio> L = new ArrayList<>();
        JSONArray a = new JSONObject(json).optJSONArray("results");
        for (int i = 0; a != null && i < a.length(); i++) {
            JSONObject o = a.getJSONObject(i);
            String n = o.getString("name"), r = o.optString("admin1"), p = o.optString("country");
            L.add(new Sitio(n, r.isEmpty() ? p : p.isEmpty() ? r : r + ", " + p, o.optString("country_code"), o.getDouble("latitude"), o.getDouble("longitude")));
        }
        return L;
    }

    /** la previsión, hora a hora desde las 0:00 de hoy en el sitio. bajada: cuándo llegó */
    static final class Prevision {
        final long bajada, desde; final ZoneId zona;
        final double[] temp; final int[] lluvia, codigo; final boolean[] dia;
        private final Map<LocalDate, double[]> dias = new HashMap<>();      // máxima y mínima
        Prevision(long b, long d, int n, ZoneId z) { bajada = b; desde = d; zona = z; temp = new double[n]; lluvia = new int[n]; codigo = new int[n]; dia = new boolean[n]; }
        boolean sirve(long t) { long e = t - bajada; return e >= -5 * 60_000 && e <= VALE && ahora(t) >= 0 && ahora(t) + HORAS < temp.length; }
        int ahora(long t) { return (int) (Math.floorDiv(t, HORA) - Math.floorDiv(desde, HORA)); }
        LocalDate hoy(long t) { return Instant.ofEpochMilli(t).atZone(zona).toLocalDate(); }
        /** lo que se enseña de hoy (0) o de un día de los seis siguientes. null si no lo hay */
        Tramo tramo(int d, long t) {
            if (d == 0) return new Tramo(this, ahora(t), HORAS, true);
            LocalDate f = hoy(t).plusDays(d);
            long a = f.atStartOfDay(zona).toInstant().toEpochMilli(), b = f.plusDays(1).atStartOfDay(zona).toInstant().toEpochMilli();      // 23 o 25 horas cuando cambia la hora
            int i = (int) ((a - desde) / HORA), n = (int) ((b - a) / HORA);
            return i < 0 || i + n >= temp.length ? null : new Tramo(this, i, n, false);
        }
        double[] maxmin(LocalDate f) { return dias.get(f); }
    }
    /** un trozo de la previsión: n horas desde la posición i (con la del final, n + 1 puntos) */
    static final class Tramo {
        final Prevision p; final int i, n; final boolean hoy;
        Tramo(Prevision p, int i, int n, boolean hoy) { this.p = p; this.i = i; this.n = n; this.hoy = hoy; }
        long hora(int k) { return p.desde + (i + k) * HORA; }
        double temp(int k) { return p.temp[i + k]; }
        /** la probabilidad que da Open-Meteo es la de la hora que acaba: la de las 15:00 a las 16:00 viene con las 16:00 */
        int lluvia(int k) { return p.lluvia[i + k + 1]; }
        Icono icono(int k) { return Tiempo.icono(p.codigo[i + k], p.dia[i + k]); }
        /** las columnas con icono, grados y hora: cada 4 horas y la del final */
        int[] columnas() { List<Integer> L = new ArrayList<>(); for (int k = 0; k <= n - 3; k += 4) L.add(k); L.add(n); return L.stream().mapToInt(x -> x).toArray(); }
        /** «Lluvia de 19:00 a 23:00»: el primer rato de 30 % o más que llegue en algún momento al 50 %. Vacía si no lo hay */
        String frase() {
            for (int a = 0; a < n; a++) {
                if (lluvia(a) < 30) continue;
                int b = a, mx = 0, nieve = 0;
                for (; b < n && lluvia(b) >= 30; b++) { mx = Math.max(mx, lluvia(b)); if (icono(b) == Icono.NIEVE || icono(b + 1) == Icono.NIEVE) nieve++; }
                if (mx >= 50) {
                    boolean nv = nieve * 2 > b - a;
                    if (a == 0 && b == n) return nv ? "Nieva todo el día" : "Llueve todo el día";
                    if (a == 0 && hoy) return (nv ? "Nieva" : "Llueve") + " hasta " + las(hora(b));
                    return (nv ? "Nieve" : "Lluvia") + (b == n ? " desde " + las(hora(a)) : " de " + hm(hora(a), p.zona) + " a " + hm(hora(b), p.zona));
                }
                a = b;
            }
            return "";
        }
        private String las(long x) { String h = hm(x, p.zona); return (h.startsWith("1:") ? "la " : "las ") + h; }
    }
    /** si falta algo o no cuadra, falla: se queda lo último bueno */
    static Prevision prevision(String json, long t) throws JSONException {
        JSONObject o = new JSONObject(json), h = o.getJSONObject("hourly"), d = o.getJSONObject("daily");
        ZoneId z;
        try { z = ZoneId.of(o.optString("timezone")); } catch (DateTimeException e) { z = ZoneOffset.ofTotalSeconds(o.optInt("utc_offset_seconds")); }
        JSONArray a = h.getJSONArray("time"), te = h.getJSONArray("temperature_2m"), ll = h.getJSONArray("precipitation_probability"), co = h.getJSONArray("weather_code"), di = h.getJSONArray("is_day");
        int n = a.length();
        if (n <= HORAS) throw new JSONException("horas: " + n);
        Prevision p = new Prevision(t, a.getLong(0) * 1000, n, z);
        for (int i = 0; i < n; i++) {
            if (a.getLong(i) * 1000 != p.desde + i * HORA) throw new JSONException("horas sueltas");
            p.temp[i] = te.getDouble(i);
            if (Double.isNaN(p.temp[i]) || Math.abs(p.temp[i]) > 70) throw new JSONException("temperatura");
            p.lluvia[i] = ll.isNull(i) ? 0 : Math.max(0, Math.min(100, ll.getInt(i)));
            p.codigo[i] = co.getInt(i);
            p.dia[i] = di.getInt(i) == 1;
        }
        JSONArray dt = d.getJSONArray("time"), mx = d.getJSONArray("temperature_2m_max"), mn = d.getJSONArray("temperature_2m_min");
        for (int i = 0; i < dt.length(); i++) p.dias.put(p.hoy(dt.getLong(i) * 1000 + 12 * HORA), new double[]{mx.getDouble(i), mn.getDouble(i)});
        if (!p.sirve(t)) throw new JSONException("no es de ahora");
        return p;
    }

    enum Icono { SOL, LUNA, NUBE, NUBE_SOL, NIEBLA, LLUVIA, NIEVE, TORMENTA }
    static Icono icono(int c, boolean dia) {
        if (c <= 1) return dia ? Icono.SOL : Icono.LUNA;
        if (c == 2) return dia ? Icono.NUBE_SOL : Icono.NUBE;
        if (c == 45 || c == 48) return Icono.NIEBLA;
        if (c >= 95) return Icono.TORMENTA;
        if (c >= 71 && c <= 77 || c == 85 || c == 86) return Icono.NIEVE;
        return c >= 51 ? Icono.LLUVIA : Icono.NUBE;
    }
    static String grados(double t) { return Math.round(t) + "°"; }
    static String hm(long t, ZoneId z) { ZonedDateTime x = Instant.ofEpochMilli(t).atZone(z); return String.format(Locale.ROOT, "%d:%02d", x.getHour(), x.getMinute()); }

    // ---- avisos oficiales ----
    static final class Aviso {
        int nivel;                                   // 1 amarillo, 2 naranja, 3 rojo
        String tipo = "", zona = "";
        long desde, hasta, enviado;
        boolean cancela;
        /** «Viento hasta sáb. 8:00», o «Viento desde las 12:00» si en t aún no ha empezado */
        String texto(long t, ZoneId z) { return nombre(tipo) + (desde > t ? " desde " + cuando(desde, t, z) : " hasta " + cuando(hasta, t, z)); }
    }
    static final String[] SEMANA = {"lun.", "mar.", "mié.", "jue.", "vie.", "sáb.", "dom."};
    /** «las 12:00» si es el mismo día que t; si no, «sáb. 8:00» */
    static String cuando(long x, long t, ZoneId zona) {
        ZonedDateTime z = Instant.ofEpochMilli(x).atZone(zona);
        boolean hoy = z.toLocalDate().equals(Instant.ofEpochMilli(t).atZone(zona).toLocalDate());
        return (hoy ? z.getHour() == 1 ? "la" : "las" : SEMANA[z.getDayOfWeek().getValue() - 1]) + " " + hm(x, zona);
    }
    /** el orden importa: «thunderstorm» antes que «storm», «snow» antes que «ice» */
    private static final String[][] TIPOS = {{"thunder", "Tormentas"}, {"avalanche", "Aludes"}, {"fire", "Incendios"}, {"flood", "Inundaciones"}, {"fog", "Niebla"}, {"icing", "Hielo en la carretera"}, {"slipper", "Hielo en la carretera"},
        {"snow", "Nieve"}, {" ice", "Hielo en la carretera"}, {"frost", "Heladas"}, {"cold", "Heladas"}, {"low temp", "Heladas"}, {"heat", "Calor"}, {"high temp", "Calor"}, {"wind", "Viento"}, {"gale", "Viento"}, {"storm", "Viento"}, {"rain", "Lluvia"}};
    static String nombre(String e) {
        String x = " " + e.toLowerCase(Locale.ROOT).replace('-', ' ');
        for (String[] p : TIPOS) if (x.contains(p[0])) return p[1];
        return "Aviso oficial";
    }
    /** el que se enseña entre a y b: el más grave y, a igualdad, el que empiece antes. null = ninguno. Los que han acabado en t ya no cuentan */
    static Aviso elige(List<Aviso> L, long a, long b, long t) {
        Aviso m = null;
        for (Aviso x : L) if (x.hasta > Math.max(a, t) && x.desde < b && (m == null || x.nivel > m.nivel || x.nivel == m.nivel && x.desde < m.desde)) m = x;
        return m;
    }
    /** «47.1,8.5 47.2,8.6 …»: ¿tiene dentro el punto? */
    static boolean dentro(String poligono, double lat, double lon) {
        String[] P = poligono.trim().split("\\s+");
        boolean d = false;
        double y0 = 0, x0 = 0;
        for (int i = -1; i < P.length; i++) {
            String[] q = P[i < 0 ? P.length - 1 : i].split(",");
            double y = Double.parseDouble(q[0]), x = Double.parseDouble(q[1]);
            if (i >= 0 && y > lat != y0 > lat && lon < (x0 - x) * (lat - y) / (y0 - y) + x) d = !d;
            y0 = y; x0 = x;
        }
        return d;
    }
    /** lee la lista poco a poco, sin tenerla entera en memoria, y se queda con los del sitio. Si se corta a medias, falla */
    static List<Aviso> avisos(InputStream in, Sitio aca, long t) throws Exception {
        List<Aviso> L = new ArrayList<>();
        SAXParserFactory.newInstance().newSAXParser().parse(in, new DefaultHandler() {
            Map<String, String> e;                   // los datos de la entrada que se está leyendo
            boolean aqui;
            StringBuilder s;
            private String k(String l, String q) { String n = q == null || q.isEmpty() ? l : q; return n.substring(n.indexOf(':') + 1); }
            @Override public void startElement(String u, String l, String q, Attributes a) {
                String n = k(l, q);
                if (n.equals("entry")) { e = new HashMap<>(); aqui = false; }
                s = e == null ? null : new StringBuilder();
            }
            @Override public void characters(char[] c, int i, int n) { if (s != null) s.append(c, i, n); }
            @Override public void endElement(String u, String l, String q) {
                String n = k(l, q);
                if (e == null) return;
                if (n.equals("entry")) { Aviso a = aqui ? aviso(e) : null; if (a != null && a.hasta > t) L.add(a); e = null; }
                else if (n.equals("polygon")) { try { if (!aqui && s != null) aqui = dentro(s.toString(), aca.lat, aca.lon); } catch (RuntimeException x) { /* polígono mal escrito: no es el nuestro */ } }
                else if (s != null && !e.containsKey(n)) e.put(n, s.toString().trim());
                s = null;
            }
        });
        // uno posterior del mismo tipo y zona que cubre las mismas horas sustituye al anterior; si es una cancelación, lo quita
        List<Aviso> R = new ArrayList<>();
        for (Aviso a : L) {
            boolean fuera = a.cancela;
            for (Aviso b : L) if (b.enviado > a.enviado && b.tipo.equals(a.tipo) && b.zona.equals(a.zona) && b.desde < a.hasta && a.desde < b.hasta) fuera = true;
            if (!fuera) R.add(a);
        }
        return R;
    }
    private static Aviso aviso(Map<String, String> e) {
        try {
            if (!"Actual".equals(e.get("status"))) return null;
            Aviso a = new Aviso();
            String c = e.getOrDefault("title", "").trim().toLowerCase(Locale.ROOT);       // «Yellow Wind Warning issued for …»
            a.nivel = c.startsWith("red") ? 3 : c.startsWith("orange") ? 2 : c.startsWith("yellow") ? 1 : 0;
            a.cancela = "Cancel".equals(e.get("message_type"));
            if (a.nivel == 0 && !a.cancela) return null;
            a.tipo = e.getOrDefault("event", "");
            a.zona = e.getOrDefault("areaDesc", "");
            a.hasta = ms(e.get("expires"));
            a.enviado = e.containsKey("sent") ? ms(e.get("sent")) : 0;
            a.desde = ms(e.getOrDefault("onset", e.getOrDefault("effective", e.get("sent"))));
            return a;
        } catch (RuntimeException x) { return null; }     // una entrada rota no estropea las demás
    }
    private static long ms(String s) { return OffsetDateTime.parse(s).toInstant().toEpochMilli(); }
}
