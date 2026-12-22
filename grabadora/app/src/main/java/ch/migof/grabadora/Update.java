package ch.migof.grabadora;

import android.app.*;
import android.content.*;
import android.content.pm.PackageInstaller;
import java.io.*;
import java.net.*;
import java.util.function.Consumer;

/** «Buscar actualización»: mira la versión publicada y abre el instalador de Android, que comprueba que la firma es la misma. */
public class Update extends BroadcastReceiver {
    private static final String BASE = "https://github.com/migof220/mis-apps/releases/download/grabadora/";
    private static InputStream open(String f) throws IOException {
        HttpURLConnection u = (HttpURLConnection) new URL(BASE + f).openConnection();
        u.setConnectTimeout(20000); u.setReadTimeout(60000); u.setUseCaches(false);
        if (u.getResponseCode() != 200) throw new IOException("" + u.getResponseCode());
        return u.getInputStream();
    }
    /** en segundo plano; avisa con el texto que hay que enseñar */
    static void run(Context c, Consumer<String> say) {
        try {
            int v;
            try (BufferedReader r = new BufferedReader(new InputStreamReader(open("version.txt")))) { v = Integer.parseInt(r.readLine().trim()); }
            if (v <= BuildConfig.VERSION_CODE) { say.accept("Ya tienes la última versión (" + BuildConfig.VERSION_NAME + ")"); return; }
            say.accept("Descargando la 1." + v + "…");
            PackageInstaller pi = c.getPackageManager().getPackageInstaller();
            PackageInstaller.SessionParams p = new PackageInstaller.SessionParams(PackageInstaller.SessionParams.MODE_FULL_INSTALL);
            p.setAppPackageName(c.getPackageName());
            try (PackageInstaller.Session s = pi.openSession(pi.createSession(p))) {
                try (InputStream i = open("Grabadora.apk"); OutputStream o = s.openWrite("apk", 0, -1)) {
                    byte[] b = new byte[16384];
                    for (int n; (n = i.read(b)) > 0; ) o.write(b, 0, n);
                    s.fsync(o);
                }
                s.commit(PendingIntent.getBroadcast(c, 0, new Intent(c, Update.class), PendingIntent.FLAG_UPDATE_CURRENT).getIntentSender());
            }
            say.accept("Pulsa Instalar");
        } catch (Exception e) { android.util.Log.w("grab", "update", e); say.accept("No se ha podido buscar. ¿Hay wifi?"); }
    }
    @Override public void onReceive(Context c, Intent i) {
        int st = i.getIntExtra(PackageInstaller.EXTRA_STATUS, -99);
        android.util.Log.i("grab", "install " + st);
        if (st == PackageInstaller.STATUS_PENDING_USER_ACTION) {
            Intent x = i.getParcelableExtra(Intent.EXTRA_INTENT);
            if (x != null) c.startActivity(x.addFlags(Intent.FLAG_ACTIVITY_NEW_TASK));
        }
    }
}
