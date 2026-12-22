package ch.migof.rutina;

import android.app.Notification;
import android.app.NotificationChannel;
import android.app.NotificationManager;
import android.app.PendingIntent;
import android.app.Service;
import android.content.Context;
import android.content.Intent;
import android.content.pm.ServiceInfo;
import android.media.AudioAttributes;
import android.media.AudioFormat;
import android.media.AudioTrack;
import android.os.Build;
import android.os.Handler;
import android.os.IBinder;
import android.os.Looper;
import android.os.PowerManager;
import android.os.SystemClock;
import android.widget.RemoteViews;
import android.os.VibrationEffect;
import android.os.Vibrator;
import org.json.JSONArray;
import org.json.JSONObject;

/*
 * Temporizador del entreno en primer plano: notificación fija con la cuenta atrás de la fase
 * (como la de Spotify) y los pitidos programados por la web, que suenan solo cuando la app no se ve.
 */
public class TimerService extends Service {
    static final String CH = "timer";
    static final int NID = 7;
    static volatile TimerService inst;

    final Handler h = new Handler(Looper.getMainLooper());
    JSONArray beeps = new JSONArray(), phs = new JSONArray();
    String title = "Entreno";
    int bi = 0;
    PowerManager.WakeLock wl;

    static void update(Context c, String plan) throws Exception {
        TimerService s = inst;
        if (s != null) {
            final JSONObject p = new JSONObject(plan);
            s.h.post(() -> { s.load(p); s.notifyNow(); });
            return;
        }
        Intent i = new Intent(c, TimerService.class);
        i.putExtra("plan", plan);
        if (Build.VERSION.SDK_INT >= 26) c.startForegroundService(i); else c.startService(i);
    }

    static void stopIt(Context c) {
        c.stopService(new Intent(c, TimerService.class));
    }

    @Override
    public IBinder onBind(Intent i) { return null; }

    @Override
    public void onCreate() {
        super.onCreate();
        inst = this;
        if (Build.VERSION.SDK_INT >= 26) {
            NotificationChannel ch = new NotificationChannel(CH, "Temporizador", NotificationManager.IMPORTANCE_LOW);
            ch.setSound(null, null);
            ch.enableVibration(false);
            ch.setShowBadge(false);
            getSystemService(NotificationManager.class).createNotificationChannel(ch);
        }
        PowerManager pm = (PowerManager) getSystemService(POWER_SERVICE);
        wl = pm.newWakeLock(PowerManager.PARTIAL_WAKE_LOCK, "rutina:timer");
        wl.setReferenceCounted(false);
        wl.acquire(4 * 3600 * 1000L);
    }

    @Override
    public int onStartCommand(Intent it, int flags, int id) {
        try {
            if (it != null && it.hasExtra("plan")) load(new JSONObject(it.getStringExtra("plan")));
        } catch (Exception e) { /* plan vacío */ }
        Notification n = build();
        if (Build.VERSION.SDK_INT >= 34) startForeground(NID, n, ServiceInfo.FOREGROUND_SERVICE_TYPE_SPECIAL_USE);
        else startForeground(NID, n);
        return START_NOT_STICKY;
    }

    void load(JSONObject p) {
        beeps = p.optJSONArray("beeps");
        if (beeps == null) beeps = new JSONArray();
        phs = p.optJSONArray("phs");
        if (phs == null) phs = new JSONArray();
        title = p.optString("title", "Entreno");
        long now = System.currentTimeMillis();
        bi = 0;
        while (bi < beeps.length() && beeps.optJSONObject(bi).optLong("t") < now - 200) bi++;
        schedule();
    }

    /** Fase actual: la primera que aún no ha terminado (end > ahora) o la abierta/final (end = 0). */
    JSONObject current() {
        long now = System.currentTimeMillis();
        for (int k = 0; k < phs.length(); k++) {
            JSONObject o = phs.optJSONObject(k);
            if (o == null) continue;
            long e = o.optLong("end", 0);
            if (e == 0 || e > now) return o;
        }
        return null;
    }

    void schedule() {
        h.removeCallbacksAndMessages(null);
        long now = System.currentTimeMillis(), next = Long.MAX_VALUE;
        if (bi < beeps.length()) next = beeps.optJSONObject(bi).optLong("t");
        for (int k = 0; k < phs.length(); k++) {
            long e = phs.optJSONObject(k).optLong("end", 0);
            if (e > now) { next = Math.min(next, e); break; }
        }
        if (next == Long.MAX_VALUE) {
            JSONObject c = current();
            if (c == null || c.optBoolean("fin")) h.postDelayed(this::stopSelf, 4000);
            return;
        }
        h.postDelayed(this::tick, Math.max(0, next - now));
    }

    void tick() {
        long now = System.currentTimeMillis();
        while (bi < beeps.length() && beeps.optJSONObject(bi).optLong("t") <= now + 30) {
            JSONObject b = beeps.optJSONObject(bi++);
            if (now - b.optLong("t") < 1500) play(b);
        }
        notifyNow();
        schedule();
    }

    Notification build() {
        long now = System.currentTimeMillis(), when = now;
        String lab = "";
        boolean down = false, fin = false;
        JSONObject c = current();
        if (c != null) {
            lab = c.optString("t", "");
            long e = c.optLong("end", 0);
            if (e > now) { when = e; down = true; }
            else { fin = c.optBoolean("fin"); when = c.optLong("st", now); }
        } else fin = true;
        Intent oi = new Intent(this, MainActivity.class).addFlags(Intent.FLAG_ACTIVITY_SINGLE_TOP);
        PendingIntent pi = PendingIntent.getActivity(this, 0, oi, PendingIntent.FLAG_IMMUTABLE | PendingIntent.FLAG_UPDATE_CURRENT);
        Notification.Builder b = Build.VERSION.SDK_INT >= 26 ? new Notification.Builder(this, CH) : new Notification.Builder(this);
        b.setSmallIcon(android.R.drawable.ic_lock_idle_alarm)
            .setContentTitle(fin ? "Entreno terminado" : (lab.isEmpty() ? title : lab))
            .setContentText(title)
            .setContentIntent(pi)
            .setOngoing(!fin)
            .setOnlyAlertOnce(true)
            .setShowWhen(true)
            .setWhen(when)
            .setUsesChronometer(!fin)
            .setCategory(Notification.CATEGORY_STOPWATCH)
            .setVisibility(Notification.VISIBILITY_PUBLIC);
        if (Build.VERSION.SDK_INT >= 24) b.setChronometerCountDown(down);
        // v2: cuenta atrás grande en un diseño propio
        if (Build.VERSION.SDK_INT >= 24) {
            try {
                RemoteViews rv = new RemoteViews(getPackageName(), R.layout.notif_timer);
                rv.setTextViewText(R.id.nt_title, fin ? "Entreno terminado" : (lab.isEmpty() ? title : lab));
                rv.setTextViewText(R.id.nt_text, title);
                long base = SystemClock.elapsedRealtime() + (when - now);
                rv.setChronometer(R.id.nt_chrono, base, null, !fin);
                rv.setChronometerCountDown(R.id.nt_chrono, down);
                b.setCustomContentView(rv).setCustomBigContentView(rv).setStyle(new Notification.DecoratedCustomViewStyle()).setUsesChronometer(false).setShowWhen(false);
            } catch (Exception e) { /* diseño estándar */ }
        }
        return b.build();
    }

    void notifyNow() {
        try { getSystemService(NotificationManager.class).notify(NID, build()); } catch (Exception e) { /* sin permiso */ }
    }

    void play(JSONObject b) {
        if (MainActivity.visible) return; // con la app delante pita la web
        final int f = b.optInt("f", 880), ms = b.optInt("ms", 200);
        final boolean sq = b.optInt("sq", 0) == 1;
        new Thread(() -> {
            try {
                int sr = 44100, n = sr * ms / 1000, att = sr / 200;
                short[] buf = new short[n];
                for (int i = 0; i < n; i++) {
                    double t = (double) i / sr, v = Math.sin(2 * Math.PI * f * t);
                    if (sq) v = v >= 0 ? 0.55 : -0.55;
                    double env = Math.exp(-6.9 * i / n) * Math.min(1.0, (double) i / att);
                    buf[i] = (short) (v * env * 0.8 * 32767);
                }
                AudioTrack at = new AudioTrack.Builder()
                    .setAudioAttributes(new AudioAttributes.Builder()
                        .setUsage(AudioAttributes.USAGE_MEDIA)
                        .setContentType(AudioAttributes.CONTENT_TYPE_SONIFICATION).build())
                    .setAudioFormat(new AudioFormat.Builder()
                        .setEncoding(AudioFormat.ENCODING_PCM_16BIT)
                        .setSampleRate(sr)
                        .setChannelMask(AudioFormat.CHANNEL_OUT_MONO).build())
                    .setBufferSizeInBytes(n * 2)
                    .setTransferMode(AudioTrack.MODE_STATIC)
                    .build();
                at.write(buf, 0, n);
                at.play();
                Thread.sleep(ms + 150);
                at.release();
            } catch (Exception e) { /* sin audio */ }
        }).start();
        try {
            Vibrator v = (Vibrator) getSystemService(VIBRATOR_SERVICE);
            long d = ms >= 400 ? 300 : 80;
            if (Build.VERSION.SDK_INT >= 26) v.vibrate(VibrationEffect.createOneShot(d, VibrationEffect.DEFAULT_AMPLITUDE));
            else v.vibrate(d);
        } catch (Exception e) { /* sin vibración */ }
    }

    @Override
    public void onDestroy() {
        h.removeCallbacksAndMessages(null);
        try { if (wl != null && wl.isHeld()) wl.release(); } catch (Exception e) { }
        inst = null;
        super.onDestroy();
    }
}
