package ch.migof.rutina;

import android.app.AlarmManager;
import android.app.Notification;
import android.app.NotificationChannel;
import android.app.NotificationManager;
import android.app.PendingIntent;
import android.content.BroadcastReceiver;
import android.content.Context;
import android.content.Intent;
import android.content.SharedPreferences;
import android.media.AudioAttributes;
import android.media.RingtoneManager;
import android.os.Build;
import java.util.Calendar;
import java.util.GregorianCalendar;
import org.json.JSONArray;
import org.json.JSONObject;

/*
 * Avisos con hora de Tareas. La web manda la lista entera cada vez que cambia algo (RutinaPlugin.avisos) y aquí se guarda.
 * Solo hay una alarma puesta, la del primero que toca; al sonar, se pone la siguiente. Así, cambiar la lista cambia el aviso y nunca hay dos.
 * Se guardan el día y la hora, no el instante: si cambia la hora o el país, se vuelven a calcular.
 * Este receptor recibe la alarma y también: móvil encendido, app actualizada, cambio de hora o de zona y permiso de alarma exacta.
 */
public class Avisos extends BroadcastReceiver {
    static final String SUENA = "ch.migof.rutina.AVISO", TAREA = "ch.migof.rutina.TAREA", CH = "avisos";

    static SharedPreferences sp(Context c) { return c.getSharedPreferences("avisos", 0); }

    static synchronized void lista(Context c, JSONArray l, JSONArray viv) {
        sp(c).edit().putString("l", l.toString()).commit();
        // los que siguen a la vista de tareas ya hechas, borradas o movidas se quitan
        NotificationManager nm = c.getSystemService(NotificationManager.class);
        JSONArray v = leer(c, "v"), q = new JSONArray();
        for (int i = 0; i < v.length(); i++) {
            String id = v.optString(i);
            boolean esta = false;
            for (int j = 0; j < viv.length(); j++) if (base(viv.optString(j)).equals(base(id))) esta = true;
            if (esta) q.put(id); else nm.cancel(base(id), 1);
        }
        sp(c).edit().putString("v", q.toString()).commit();
        pon(c, System.currentTimeMillis());
    }

    static JSONArray leer(Context c, String k) {
        try { return new JSONArray(sp(c).getString(k, "[]")); } catch (Exception e) { return new JSONArray(); }
    }

    static String base(String id) { int i = id.indexOf('~'); return i < 0 ? id : id.substring(0, i); }

    /* el instante de «2027-03-28» a las «09:00» en la hora del móvil; -1 si no se entiende */
    static long cuando(String d, String h) {
        try {
            Calendar k = new GregorianCalendar(Integer.parseInt(d.substring(0, 4)), Integer.parseInt(d.substring(5, 7)) - 1, Integer.parseInt(d.substring(8, 10)),
                Integer.parseInt(h.substring(0, 2)), Integer.parseInt(h.substring(3, 5)));
            return k.getTimeInMillis();
        } catch (Exception e) { return -1; }
    }

    static PendingIntent alarma(Context c, long t) {
        return PendingIntent.getBroadcast(c, 1, new Intent(c, Avisos.class).setAction(SUENA).putExtra("t", t), PendingIntent.FLAG_IMMUTABLE | PendingIntent.FLAG_UPDATE_CURRENT);
    }

    static boolean exacta(Context c) {
        return Build.VERSION.SDK_INT < 31 || c.getSystemService(AlarmManager.class).canScheduleExactAlarms();
    }

    /* pone la alarma del primero que toca después de ya; si no queda ninguno, la quita */
    static synchronized void pon(Context c, long ya) {
        AlarmManager am = c.getSystemService(AlarmManager.class);
        JSONArray l = leer(c, "l");
        long t = Long.MAX_VALUE;
        for (int i = 0; i < l.length(); i++) {
            JSONObject o = l.optJSONObject(i);
            long x = o == null ? -1 : cuando(o.optString("d"), o.optString("h"));
            if (x > ya && x < t) t = x;
        }
        am.cancel(alarma(c, 0));
        if (t == Long.MAX_VALUE) return;
        try {
            if (exacta(c)) { am.setExactAndAllowWhileIdle(AlarmManager.RTC_WAKEUP, t, alarma(c, t)); return; }
        } catch (SecurityException e) { /* sin permiso de exacta: la normal */ }
        am.setAndAllowWhileIdle(AlarmManager.RTC_WAKEUP, t, alarma(c, t));
    }

    @Override
    public void onReceive(Context c, Intent i) {
        long ya = System.currentTimeMillis();
        if (SUENA.equals(i.getAction())) {
            long t = i.getLongExtra("t", ya);
            // los de la hora de la alarma y, si ha llegado tarde, los que hayan pasado mientras tanto
            if (t <= ya) {
                JSONArray l = leer(c, "l");
                for (int k = 0; k < l.length(); k++) {
                    JSONObject o = l.optJSONObject(k);
                    long x = o == null ? -1 : cuando(o.optString("d"), o.optString("h"));
                    if (x >= t && x <= ya) ensena(c, o.optString("id"), o.optString("x"), o.optString("h"));
                }
            }
        }
        // al encender el móvil o cambiar la hora, los que ya han pasado no suenan
        pon(c, ya);
    }

    static synchronized void ensena(Context c, String id, String x, String h) {
        NotificationManager nm = c.getSystemService(NotificationManager.class);
        Notification.Builder b;
        if (Build.VERSION.SDK_INT >= 26) {
            NotificationChannel ch = new NotificationChannel(CH, "Tareas con hora", NotificationManager.IMPORTANCE_HIGH);
            ch.enableVibration(true);
            ch.setSound(RingtoneManager.getDefaultUri(RingtoneManager.TYPE_NOTIFICATION), new AudioAttributes.Builder().setUsage(AudioAttributes.USAGE_NOTIFICATION_EVENT).build());
            nm.createNotificationChannel(ch);
            b = new Notification.Builder(c, CH);
        } else b = new Notification.Builder(c).setPriority(Notification.PRIORITY_HIGH).setDefaults(Notification.DEFAULT_ALL);
        Intent oi = new Intent(c, MainActivity.class).setAction(TAREA).putExtra("tarea", id).addFlags(Intent.FLAG_ACTIVITY_NEW_TASK | Intent.FLAG_ACTIVITY_SINGLE_TOP);
        // un hueco por serie: el aviso nuevo de la misma tarea sustituye al anterior. Cada una en su grupo: si Android las junta, tocar una no diría cuál es
        nm.notify(base(id), 1, b.setGroup(base(id)).setSmallIcon(android.R.drawable.ic_popup_reminder).setContentTitle(x).setContentText(h).setCategory(Notification.CATEGORY_REMINDER)
            .setVisibility(Notification.VISIBILITY_PRIVATE).setShowWhen(true).setAutoCancel(true)
            .setContentIntent(PendingIntent.getActivity(c, base(id).hashCode(), oi, PendingIntent.FLAG_IMMUTABLE | PendingIntent.FLAG_UPDATE_CURRENT)).build());
        JSONArray v = leer(c, "v"), q = new JSONArray();
        for (int i = 0; i < v.length(); i++) if (!base(v.optString(i)).equals(base(id))) q.put(v.optString(i));
        q.put(id);
        sp(c).edit().putString("v", q.toString()).commit();
    }

    /* la tarea del aviso que se ha tocado; se lee una vez (RutinaPlugin.toque) */
    static boolean tocado(Context c, Intent i) {
        if (i == null || !TAREA.equals(i.getAction()) || (i.getFlags() & Intent.FLAG_ACTIVITY_LAUNCHED_FROM_HISTORY) != 0) return false;
        String id = i.getStringExtra("tarea");
        i.setAction(Intent.ACTION_MAIN);
        if (id == null) return false;
        sp(c).edit().putString("toque", id).commit();
        return true;
    }
}
