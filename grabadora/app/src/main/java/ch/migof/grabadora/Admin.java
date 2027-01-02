package ch.migof.grabadora;

import android.app.admin.*;
import android.content.*;
import android.util.Log;

/**
 * La tablet se puede poner a cargo de esta app («device owner»), una vez y por cable: adb shell dpm set-device-owner ch.migof.grabadora/.Admin (sin ninguna cuenta en la tablet).
 * Solo se usa para dos cosas: actualizarse sin preguntar (Update) y que de Zuzú no se salga con los botones. Sin ello, todo lo demás va igual.
 */
public class Admin extends DeviceAdminReceiver {
    private static DevicePolicyManager dpm(Context c) { return c.getSystemService(DevicePolicyManager.class); }
    private static ComponentName yo(Context c) { return new ComponentName(c, Admin.class); }
    static boolean manda(Context c) { try { return dpm(c).isDeviceOwnerApp(c.getPackageName()); } catch (RuntimeException e) { return false; } }
    private static boolean puesto = true;                    // si queda algo que quitar; al arrancar no se sabe
    /** antes de fijar la pantalla: así Android no pregunta, y no hay Inicio, ni Recientes, ni avisos, ni menú de apagar */
    static void fija(Context c) {
        if (!manda(c)) return;
        try { dpm(c).setLockTaskPackages(yo(c), new String[]{c.getPackageName()}); dpm(c).setLockTaskFeatures(yo(c), DevicePolicyManager.LOCK_TASK_FEATURE_NONE); puesto = true; }
        catch (RuntimeException e) { Log.i("grab", "admin: " + e); }
    }
    /** ya suelta: fuera de Zuzú no queda nada puesto */
    static void suelta(Context c) {
        if (!puesto) return;
        puesto = false;
        if (manda(c)) try { dpm(c).setLockTaskPackages(yo(c), new String[0]); } catch (RuntimeException e) { Log.i("grab", "admin: " + e); }
    }
    /** deja de estar a cargo, sin restaurar la tablet ni perder nada */
    @SuppressWarnings("deprecation")
    static void deja(Context c) { puesto = true; suelta(c); try { dpm(c).clearDeviceOwnerApp(c.getPackageName()); } catch (RuntimeException e) { Log.i("grab", "admin: " + e); } }
}
