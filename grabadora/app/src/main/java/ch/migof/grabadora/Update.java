package ch.migof.grabadora;

import android.app.*;
import android.content.*;
import android.content.pm.*;
import android.os.*;
import java.io.*;
import java.net.*;
import java.time.*;
import java.util.*;
import java.util.function.Consumer;

/**
 * Las versiones nuevas. «Buscar actualización», a mano; y, si la app está a cargo de la tablet (Admin), sola: una vez cada noche, a las 3:40, y sin preguntar.
 * Solo se instala lo que esté entero, sea más nuevo y lleve la misma firma, y nunca mientras graba ni con Zuzú abierta. Si algo falla se queda la que había, y hasta la noche siguiente no se vuelve a mirar.
 */
public class Update extends BroadcastReceiver {
    private static final String BASE = "https://github.com/migof220/mis-apps/releases/download/grabadora/";
    private static final String NOCHE = "noche", RESULTADO = "resultado";
    private static final LocalTime HORA = LocalTime.of(3, 40), DESDE = LocalTime.of(3, 0), HASTA = LocalTime.of(5, 0);
    private static final int VECES = 3;                      // si Android rechaza una versión tres noches, esa no se vuelve a intentar
    private static final int NADA = -99;
    private static final Object TURNO = new Object();
    private static int estado = NADA;                        // lo que contesta Android al instalar

    private static HttpURLConnection abre(String f) throws IOException {
        HttpURLConnection u = (HttpURLConnection) new URL(BASE + f).openConnection();
        u.setConnectTimeout(20000); u.setReadTimeout(60000); u.setUseCaches(false);
        if (u.getResponseCode() != 200) throw new IOException("" + u.getResponseCode());
        return u;
    }
    private static int publicada() throws IOException {
        try (BufferedReader r = new BufferedReader(new InputStreamReader(abre("version.txt").getInputStream()))) { return Integer.parseInt(String.valueOf(r.readLine()).trim()); }
        catch (NumberFormatException e) { throw new IOException("version.txt"); }
    }
    /** la baja entera; si se corta, no vale */
    private static File baja(Context c) throws IOException {
        File f = new File(c.getCacheDir(), "nueva.apk");
        HttpURLConnection u = abre("Grabadora.apk");
        long n = 0, total = u.getContentLengthLong();
        try (InputStream i = u.getInputStream(); OutputStream o = new FileOutputStream(f)) { byte[] b = new byte[16384]; for (int k; (k = i.read(b)) > 0; n += k) o.write(b, 0, k); }
        if (n == 0 || total >= 0 && n != total) throw new IOException("a medias");
        return f;
    }
    private static Set<Signature> firmas(PackageInfo p) {
        SigningInfo s = p == null ? null : p.signingInfo;
        Signature[] L = s == null ? null : s.hasMultipleSigners() ? s.getApkContentsSigners() : s.getSigningCertificateHistory();
        return L == null ? Collections.emptySet() : new HashSet<>(Arrays.asList(L));
    }
    /** es esta app, más nueva y con la misma firma. Android lo vuelve a comprobar por su cuenta */
    private static String pega(Context c, File f) throws PackageManager.NameNotFoundException {
        PackageManager m = c.getPackageManager();
        if (Build.VERSION.SDK_INT < 28) return null;
        PackageInfo p = m.getPackageArchiveInfo(f.getPath(), PackageManager.GET_SIGNING_CERTIFICATES), y = m.getPackageInfo(c.getPackageName(), PackageManager.GET_SIGNING_CERTIFICATES);
        if (p == null) return "está mal";
        if (!c.getPackageName().equals(p.packageName)) return "es otra app";
        if (p.getLongVersionCode() <= y.getLongVersionCode()) return "no es más nueva";
        return Collections.disjoint(firmas(p), firmas(y)) ? "lleva otra firma" : null;
    }
    private static PackageInstaller.Session prepara(Context c, File f) throws IOException {
        PackageInstaller pi = c.getPackageManager().getPackageInstaller();
        for (PackageInstaller.SessionInfo i : pi.getMySessions()) try { pi.abandonSession(i.getSessionId()); } catch (RuntimeException e) { }      // las que se quedaron a medias
        PackageInstaller.SessionParams p = new PackageInstaller.SessionParams(PackageInstaller.SessionParams.MODE_FULL_INSTALL);
        p.setAppPackageName(c.getPackageName());
        PackageInstaller.Session s = pi.openSession(pi.createSession(p));
        try (InputStream i = new FileInputStream(f); OutputStream o = s.openWrite("apk", 0, f.length())) {
            byte[] b = new byte[16384];
            for (int n; (n = i.read(b)) > 0; ) o.write(b, 0, n);
            s.fsync(o);
        } catch (IOException | RuntimeException e) { s.abandon(); throw e; }
        return s;
    }
    private static IntentSender aviso(Context c) { return PendingIntent.getBroadcast(c, 0, new Intent(c, Update.class).setAction(RESULTADO), PendingIntent.FLAG_UPDATE_CURRENT).getIntentSender(); }
    /** sin preguntar. Mientras dura no se sube nada, ni se abre Zuzú, ni se empieza a grabar: si alguien lo pide, empieza en cuanto vuelve. Si sale bien, la app se cierra aquí mismo */
    private static String instala(Context c, PackageInstaller.Session s) throws InterruptedException {
        synchronized (Net.class) {
            try {
                if (!Engine.cede(true)) { s.abandon(); return "ocupada"; }
                synchronized (TURNO) {
                    estado = NADA;
                    s.commit(aviso(c));
                    for (long t = SystemClock.elapsedRealtime() + 120_000; estado == NADA && SystemClock.elapsedRealtime() < t; ) TURNO.wait(5_000);
                    return estado == PackageInstaller.STATUS_SUCCESS ? "" : "no se ha instalado (" + estado + ")";
                }
            } finally { Engine.cede(false); }
        }
    }

    /** el botón, en segundo plano; avisa con el texto que hay que enseñar */
    static void run(Context c, Consumer<String> say) {
        File f = null;
        try {
            int v = publicada();
            if (v <= BuildConfig.VERSION_CODE) { say.accept("Ya tienes la última versión (" + BuildConfig.VERSION_NAME + ")"); return; }
            say.accept("Descargando la 1." + v + "…");
            f = baja(c);
            String mal = pega(c, f);
            if (mal != null) { say.accept("No se instala: " + mal); return; }
            PackageInstaller.Session s = prepara(c, f);
            if (!Admin.manda(c)) { s.commit(aviso(c)); s.close(); say.accept("Pulsa Instalar"); return; }
            say.accept("Instalando la 1." + v + "…");
            say.accept("No se ha podido instalar: " + instala(c, s));
        } catch (Exception e) { android.util.Log.w("grab", "update", e); say.accept("No se ha podido buscar. ¿Hay wifi?"); }
        finally { if (f != null) f.delete(); }
    }

    // ---- sola, de noche ----
    private static PendingIntent alarma(Context c) { return PendingIntent.getBroadcast(c, 3, new Intent(c, Update.class).setAction(NOCHE), PendingIntent.FLAG_IMMUTABLE | PendingIntent.FLAG_UPDATE_CURRENT); }
    static void arma(Context c) {
        ZonedDateTime n = ZonedDateTime.now(), t = n.with(HORA);
        if (!t.isAfter(n)) t = t.plusDays(1);
        c.getSystemService(AlarmManager.class).setExactAndAllowWhileIdle(AlarmManager.RTC_WAKEUP, t.toInstant().toEpochMilli(), alarma(c));
    }
    /** si se actualiza sola, y qué pasó la última vez */
    static String dice(Context c) { return "Se actualiza sola: " + (Admin.manda(c) ? "sí" + (apunte(c).isEmpty() ? "" : "  ·  " + apunte(c)) : "no"); }
    private static String apunte(Context c) { return Net.prefs(c).getString("act", ""); }
    private static void apunta(Context c, String s) {
        LocalDateTime n = LocalDateTime.now();
        android.util.Log.i("grab", "sola: " + s);
        Net.prefs(c).edit().putString("act", String.format(Locale.ROOT, "%d/%d %d:%02d, %s", n.getDayOfMonth(), n.getMonthValue(), n.getHour(), n.getMinute(), s)).commit();
    }
    private static void sola(Context c) {
        PowerManager.WakeLock w = c.getSystemService(PowerManager.class).newWakeLock(PowerManager.PARTIAL_WAKE_LOCK, "grab:act");
        w.acquire(10 * 60_000);
        new Thread(() -> {
            File f = null;
            try {
                if (!Clima.wifi(c)) { apunta(c, "sin wifi"); return; }
                if (Engine.ocupada()) { apunta(c, "ocupada"); return; }
                int v = publicada();
                if (v <= BuildConfig.VERSION_CODE) { apunta(c, "al día"); return; }
                SharedPreferences p = Net.prefs(c);
                int n = p.getInt("actV", 0) == v ? p.getInt("actN", 0) : 0;
                if (n >= VECES) return;
                f = baja(c);
                String mal = pega(c, f);
                if (mal == null) {
                    apunta(c, "de la " + BuildConfig.VERSION_NAME + " a la 1." + v);      // antes: si sale bien, aquí no se vuelve
                    mal = instala(c, prepara(c, f));
                }
                if (mal.isEmpty()) return;
                apunta(c, "la 1." + v + ": " + mal);
                if (!mal.equals("ocupada")) p.edit().putInt("actV", v).putInt("actN", n + 1).commit();
            } catch (Exception e) { android.util.Log.w("grab", "sola", e); apunta(c, "no se ha podido bajar"); }
            finally { if (f != null) f.delete(); w.release(); }
        }, "actualiza").start();
    }
    @Override public void onReceive(Context c, Intent i) {
        String a = String.valueOf(i.getAction());
        if (a.equals(NOCHE)) {
            arma(c);
            LocalTime n = LocalTime.now();
            if (Admin.manda(c) && !n.isBefore(DESDE) && n.isBefore(HASTA)) sola(c.getApplicationContext());
        } else if (a.equals(Intent.ACTION_MY_PACKAGE_REPLACED)) {      // recién actualizada: vuelve el reloj
            arma(c);
            if (Admin.manda(c)) c.startActivity(new Intent(c, MainActivity.class).addFlags(Intent.FLAG_ACTIVITY_NEW_TASK));
        } else if (a.equals(RESULTADO)) {
            int st = i.getIntExtra(PackageInstaller.EXTRA_STATUS, NADA);
            android.util.Log.i("grab", "install " + st);
            if (st == PackageInstaller.STATUS_PENDING_USER_ACTION) {
                Intent x = i.getParcelableExtra(Intent.EXTRA_INTENT);
                if (x != null) c.startActivity(x.addFlags(Intent.FLAG_ACTIVITY_NEW_TASK));
            }
            synchronized (TURNO) { estado = st; TURNO.notifyAll(); }
        }
    }
}
