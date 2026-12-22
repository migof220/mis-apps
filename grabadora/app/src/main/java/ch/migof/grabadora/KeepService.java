package ch.migof.grabadora;

import android.app.*;
import android.content.*;
import android.os.IBinder;

/** Mantiene viva la grabación aunque se bloquee la tablet o se abra otra app. El aviso «Transcribing» queda siempre a la vista. */
public class KeepService extends Service {
    static void set(Context c, boolean on) {
        try {
            Intent i = new Intent(c, KeepService.class);
            if (on) c.startForegroundService(i); else c.stopService(i);
        } catch (Exception e) { android.util.Log.w("grab", "service", e); }
    }
    @Override public void onCreate() {
        super.onCreate();
        NotificationManager nm = getSystemService(NotificationManager.class);
        nm.createNotificationChannel(new NotificationChannel("rec", "Transcribing", NotificationManager.IMPORTANCE_LOW));
        PendingIntent p = PendingIntent.getActivity(this, 0, new Intent(this, MainActivity.class), PendingIntent.FLAG_IMMUTABLE | PendingIntent.FLAG_UPDATE_CURRENT);
        startForeground(1, new Notification.Builder(this, "rec").setSmallIcon(android.R.drawable.ic_btn_speak_now).setContentTitle("Transcribing · 正在录音转写")
                .setVisibility(Notification.VISIBILITY_PUBLIC).setOngoing(true).setContentIntent(p).build());
    }
    @Override public int onStartCommand(Intent i, int f, int id) { return START_NOT_STICKY; }
    @Override public IBinder onBind(Intent i) { return null; }
}
