package ch.migof.grabadora;

import android.Manifest;
import android.content.*;
import android.content.pm.PackageManager;
import android.hardware.*;
import android.net.*;
import android.os.*;

/** Decide cuándo se graba. Vive fuera de la pantalla: una grabación en marcha no se corta porque se bloquee la tablet. */
final class Engine implements SensorEventListener, Recorder.Listener {
    private static Engine me;
    static synchronized Engine get(Context c) { if (me == null) me = new Engine(c.getApplicationContext()); return me; }

    private static final long DARK_MS = 120_000;     // si en 2 min no hay forma de encender la pantalla, se cierra: nadie vería que transcribe
    final Motion motion = new Motion();
    boolean micOn = false, micErr = false;
    Runnable onChange = () -> { };
    private final Context c;
    private final Handler ui = new Handler(Looper.getMainLooper()), net;
    private final SensorManager sm;
    private final PowerManager pm;
    private final PowerManager.WakeLock cpu, screen;
    private Recorder rec;
    private boolean visible = false, sensing = false, manual = false, off = false;
    private float lux = -1;
    private long darkSince = 0, lastOff = 0, lastToggle = -10_000;

    private Engine(Context c) {
        this.c = c;
        sm = c.getSystemService(SensorManager.class);
        pm = c.getSystemService(PowerManager.class);
        cpu = pm.newWakeLock(PowerManager.PARTIAL_WAKE_LOCK, "grab:rec");
        cpu.setReferenceCounted(false);
        screen = pm.newWakeLock(PowerManager.SCREEN_BRIGHT_WAKE_LOCK | PowerManager.ACQUIRE_CAUSES_WAKEUP | PowerManager.ON_AFTER_RELEASE, "grab:screen");
        screen.setReferenceCounted(false);
        HandlerThread t = new HandlerThread("net"); t.start(); net = new Handler(t.getLooper());
        Store.recover(c);
        UploadJob.schedule(c);
        c.getSystemService(ConnectivityManager.class).registerDefaultNetworkCallback(new ConnectivityManager.NetworkCallback() {
            @Override public void onAvailable(Network n) { flush(); }
        });
        c.registerReceiver(new BroadcastReceiver() { @Override public void onReceive(Context x, Intent i) { screenOff(); } }, new IntentFilter(Intent.ACTION_SCREEN_OFF));
    }
    boolean mic() { return c.checkSelfPermission(Manifest.permission.RECORD_AUDIO) == PackageManager.PERMISSION_GRANTED; }
    void flush() { net.post(() -> Net.flush(c)); }
    void pair(String k, java.util.function.Consumer<String> done) {
        net.post(() -> {
            String m;
            try { m = Net.pair(c, k) ? "" : "Código no válido"; } catch (Exception e) { m = "Sin conexión"; }
            String r = m;
            ui.post(() -> { done.accept(r); arm(); });
        });
    }

    // ---- pantalla ----
    void visible(boolean v) {
        visible = v;
        if (v) darkSince = 0;
        else if (rec == null) { motion.state = Motion.LIFT; manual = off = false; }
        sense();
    }
    /** alguien ha tocado el botón de encendido: vuelve a encender. Boca abajo no; y sin grabar, dos toques seguidos la dejan apagada */
    private void screenOff() {
        long now = SystemClock.elapsedRealtime();
        boolean twice = now - lastOff < 6000;
        lastOff = now;
        if (rec == null && (twice || motion.state == Motion.DOWN || Net.token(c) == null)) return;
        if (rec == null) cpu.acquire(5000);
        ui.postDelayed(this::wake, 500);
    }
    private void wake() { if (!pm.isInteractive()) screen.acquire(3000); }
    private final Runnable watch = new Runnable() {
        @Override public void run() {
            if (rec == null) return;
            if (pm.isInteractive()) darkSince = 0;
            else {
                long now = SystemClock.elapsedRealtime();
                if (darkSince == 0) darkSince = now;
                if (now - darkSince > DARK_MS) stop("pantalla"); else wake();
            }
            ui.postDelayed(this, 5000);
        }
    };

    // ---- sensores ----
    private void sense() {
        boolean want = visible || rec != null;
        if (want == sensing) return;
        sensing = want;
        if (!want) { sm.unregisterListener(this); return; }
        Sensor a = sm.getDefaultSensor(Sensor.TYPE_ACCELEROMETER), li = sm.getDefaultSensor(Sensor.TYPE_LIGHT);
        if (a != null) sm.registerListener(this, a, SensorManager.SENSOR_DELAY_UI);
        if (li != null) sm.registerListener(this, li, SensorManager.SENSOR_DELAY_NORMAL);
    }
    @Override public void onSensorChanged(SensorEvent e) {
        if (e.sensor.getType() == Sensor.TYPE_LIGHT) { lux = e.values[0]; return; }
        int s = motion.feed(e.timestamp / 1000000L, e.values[0], e.values[1], e.values[2]);
        if (s == Motion.REST) off = false;                       // otra mesa: vuelve lo automático
        if (s == Motion.DOWN) { manual = off = micErr = false; stop("boca abajo"); onChange.run(); }
        else if (s == Motion.LIFT && !manual || manual && motion.walking()) { manual = off = micErr = false; stop("levantada"); onChange.run(); }
        else arm();
    }
    @Override public void onAccuracyChanged(Sensor s, int a) { }

    // ---- grabar ----
    boolean recording() { return rec != null; }
    void toggle() {
        long now = SystemClock.elapsedRealtime();
        if (Net.token(c) == null || now - lastToggle < 1500) return;     // toques de más no la vuelven a encender ni a apagar
        lastToggle = now;
        if (rec != null) { manual = false; off = true; stop("a mano"); }
        else { manual = true; off = micErr = false; arm(); }
    }
    private void arm() {        // solo empieza con el reloj a la vista
        if (rec != null || !visible || off || micErr || !manual && motion.state != Motion.REST || motion.state == Motion.DOWN || !mic() || Net.token(c) == null) return;
        if (!manual && lux >= 0 && lux < 1) return;       // a oscuras: dentro de una mochila o un cajón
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
            ui.removeCallbacks(watch);
            KeepService.set(c, false);
            cpu.acquire(60_000);                          // un minuto para subir el final
            if (why.equals("error")) micErr = true;
            if (!visible) { motion.state = Motion.LIFT; manual = off = false; }
            sense();
            onChange.run();
        });
    }
}
