package ch.migof.grabadora;

import android.Manifest;
import android.content.*;
import android.content.pm.PackageManager;
import android.net.*;
import android.os.*;
import java.time.*;

/** Graba con cuatro toques seguidos: empiezan y, otra vez, paran. De 0:00 a 8:00 se pausa sola y a las 8:00 sigue. Si se apaga grabando o en pausa, al encenderla sigue sola; si la paró él, no. Vive fuera de la pantalla: una grabación en marcha no se corta porque se bloquee la tablet. */
final class Engine implements Recorder.Listener {
    private static Engine me;
    static synchronized Engine get(Context c) { if (me == null) me = new Engine(c.getApplicationContext()); return me; }

    private static final long DARK_MS = 120_000;     // si en 2 min no hay forma de encender la pantalla, se cierra: nadie vería que transcribe
    boolean micOn = false, micErr = false;
    Runnable onChange = () -> { };
    private final Context c;
    private final Handler ui = new Handler(Looper.getMainLooper()), net;
    private final PowerManager pm;
    private final PowerManager.WakeLock cpu, screen;
    private Recorder rec;
    private boolean visible = false;
    private long darkSince = 0, lastToggle = -10_000;
    private static final int WAKE_H = 8;
    private static final long YA = 2;                // en resumeAt: en cuanto se pueda, también de noche
    private volatile boolean instalando = false;     // se está cambiando de versión: nada empieza
    private LocalDate day;                           // día en que empezó lo que se está grabando
    private long resumeAt;                           // 0 = no hay nada que reanudar

    private Engine(Context c) {
        this.c = c;
        pm = c.getSystemService(PowerManager.class);
        cpu = pm.newWakeLock(PowerManager.PARTIAL_WAKE_LOCK, "grab:rec");
        cpu.setReferenceCounted(false);
        screen = pm.newWakeLock(PowerManager.SCREEN_BRIGHT_WAKE_LOCK | PowerManager.ACQUIRE_CAUSES_WAKEUP | PowerManager.ON_AFTER_RELEASE, "grab:screen");
        screen.setReferenceCounted(false);
        HandlerThread t = new HandlerThread("net"); t.start(); net = new Handler(t.getLooper());
        resumeAt = Net.prefs(c).getLong("resume", 0);
        if (resumeAt == 0 && Net.prefs(c).getBoolean("on", false)) resumeAt = 1;     // se apagó grabando: en cuanto se pueda
        if (resumeAt > 0) arm();
        Store.recover(c);
        UploadJob.schedule(c);
        Update.arma(c);
        c.getSystemService(ConnectivityManager.class).registerDefaultNetworkCallback(new ConnectivityManager.NetworkCallback() {
            @Override public void onAvailable(Network n) { flush(); }
        });
        c.registerReceiver(new BroadcastReceiver() { @Override public void onReceive(Context x, Intent i) { screenOff(); } }, new IntentFilter(Intent.ACTION_SCREEN_OFF));
    }
    // ---- para Update: sin crear nada, que puede haberse abierto la app solo para eso ----
    /** graba o está Zuzú */
    static boolean ocupada() { Engine e; synchronized (Engine.class) { e = me; } return Zuzu.puesta || e != null && e.rec != null; }
    /** si: pide que no empiece nada, y dice si se puede; no: todo como siempre. Se decide en el hilo de la pantalla, el mismo que empieza a grabar */
    static boolean cede(boolean si) throws InterruptedException {
        Engine e; synchronized (Engine.class) { e = me; }
        if (e == null) return !Zuzu.puesta;
        boolean[] r = {false};
        java.util.concurrent.CountDownLatch t = new java.util.concurrent.CountDownLatch(1);
        e.ui.post(() -> { r[0] = si && !ocupada(); e.instalando = r[0]; t.countDown(); if (!si) e.due(); });
        return t.await(10, java.util.concurrent.TimeUnit.SECONDS) && r[0];
    }
    boolean instalando() { return instalando; }
    boolean mic() { return c.checkSelfPermission(Manifest.permission.RECORD_AUDIO) == PackageManager.PERMISSION_GRANTED; }
    void flush() { net.post(() -> Net.flush(c)); }
    void pair(String k, java.util.function.Consumer<String> done) {
        net.post(() -> {
            String m;
            try { m = Net.pair(c, k) ? "" : "Código no válido"; } catch (Exception e) { m = "Sin conexión"; }
            String r = m;
            ui.post(() -> done.accept(r));
        });
    }

    // ---- pantalla ----
    void visible(boolean v) {
        visible = v;
        if (v) { darkSince = 0; due(); }
    }
    /** alguien ha tocado el botón de encendido: si está grabando, vuelve a encender; si no, se queda apagada */
    private void screenOff() { if (rec != null) ui.postDelayed(this::wake, 500); }
    private void wake() { if (!pm.isInteractive()) screen.acquire(3000); }
    private final Runnable watch = new Runnable() {
        @Override public void run() {
            if (rec == null) return;
            if (!LocalDate.now().equals(day)) { night(); return; }
            if (pm.isInteractive()) darkSince = 0;
            else {
                long now = SystemClock.elapsedRealtime();
                if (darkSince == 0) darkSince = now;
                if (now - darkSince > DARK_MS) stop("pantalla"); else wake();
            }
            ui.postDelayed(this, 5000);
        }
    };

    // ---- noche ----
    /** hora a la que seguirá sola, o 0 */
    long resumeAt() { return rec == null ? resumeAt : 0; }
    private void night() { setResume(wakeTime()); stop("noche"); }
    private static long wakeTime() { return LocalDate.now().atTime(WAKE_H, 0).atZone(ZoneId.systemDefault()).toInstant().toEpochMilli(); }
    /** queda apuntado mientras graba: si se apaga de golpe, al encenderla se sabe que tiene que seguir */
    private void setOn(boolean v) { Net.prefs(c).edit().putBoolean("on", v).commit(); }
    private void setResume(long t) {
        if (t == resumeAt) return;
        resumeAt = t;
        Net.prefs(c).edit().putLong("resume", t).commit();
        if (t > 0) arm(); else c.getSystemService(android.app.AlarmManager.class).cancel(alarm());
    }
    private android.app.PendingIntent alarm() {
        return android.app.PendingIntent.getBroadcast(c, 2, new Intent(c, Morning.class), android.app.PendingIntent.FLAG_IMMUTABLE | android.app.PendingIntent.FLAG_UPDATE_CURRENT);
    }
    private void arm() { c.getSystemService(android.app.AlarmManager.class).setExactAndAllowWhileIdle(android.app.AlarmManager.RTC_WAKEUP, resumeAt, alarm()); }
    /** la alarma de las 8:00: enciende la pantalla y trae el reloj; se graba cuando ya está a la vista, con su aviso */
    void morning() {
        if (resumeAt == 0 || rec != null) return;
        cpu.acquire(60_000);
        wake();
        if (!visible) try { c.startActivity(new Intent(c, MainActivity.class).addFlags(Intent.FLAG_ACTIVITY_NEW_TASK)); } catch (Exception e) { android.util.Log.w("grab", "morning", e); }
        ui.postDelayed(this::due, 1500);
    }
    /** con el reloj a la vista: si le toca seguir, sigue; de 0:00 a 8:00 espera a las 8:00 */
    void due() {
        if (resumeAt == 0 || rec != null || instalando || System.currentTimeMillis() < resumeAt) return;
        if (LocalTime.now().getHour() < WAKE_H && resumeAt != YA) { setResume(wakeTime()); return; }
        if (!visible || !pm.isInteractive() || !mic()) return;
        micErr = false;
        start();
    }

    // ---- grabar ----
    boolean recording() { return rec != null; }
    void toggle() {
        long now = SystemClock.elapsedRealtime();
        if (Net.token(c) == null || now - lastToggle < 1500) return;     // toques de más no la vuelven a encender ni a apagar
        lastToggle = now;
        if (rec != null) byHand();
        else { micErr = false; start(); }
    }
    /** ya ha puesto el PIN */
    void stopNow() { lastToggle = SystemClock.elapsedRealtime(); setResume(0); byHand(); }
    private void byHand() { if (rec != null) { setOn(false); stop("a mano"); } }
    private void start() {        // solo con el reloj a la vista
        if (!visible || !mic()) return;
        if (instalando) { setResume(YA); return; }      // no se pierde: empieza al volver
        setOn(true);
        setResume(0);
        day = LocalDate.now();
        rec = new Recorder(c, this);
        cpu.acquire();
        KeepService.set(c, true);
        darkSince = 0;
        ui.postDelayed(watch, 5000);
        rec.start();
    }
    private void stop(String why) { if (rec != null) rec.end(why); }

    // avisos del grabador (otro hilo)
    @Override public void mic(boolean on) { ui.post(() -> { micOn = on; onChange.run(); }); }
    @Override public void sealed() { flush(); }
    @Override public void closed(String why) {
        ui.post(() -> {
            rec = null;
            if (!why.equals("error")) setOn(false);       // al apagarse Android, el micrófono falla antes de que se cierre la app: tiene que seguir al encenderla
            ui.removeCallbacks(watch);
            KeepService.set(c, false);
            cpu.acquire(60_000);                          // un minuto para subir el final
            if (why.equals("error")) micErr = true;
            onChange.run();
        });
    }
}
