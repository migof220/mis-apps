package ch.migof.rutina;

import android.content.SharedPreferences;
import android.os.Build;
import androidx.biometric.BiometricManager;
import androidx.biometric.BiometricPrompt;
import androidx.core.content.ContextCompat;
import androidx.fragment.app.FragmentActivity;
import com.getcapacitor.JSObject;
import com.getcapacitor.PermissionState;
import com.getcapacitor.Plugin;
import com.getcapacitor.PluginCall;
import com.getcapacitor.PluginMethod;
import com.getcapacitor.annotation.CapacitorPlugin;
import com.getcapacitor.annotation.Permission;
import com.getcapacitor.annotation.PermissionCallback;

/*
 * Puente entre la web de Mi rutina y Android.
 *  timer({beeps:[{t,f,ms,sq}], phs:[{t,end,st,fin}], title}) → notificación fija con cuenta atrás y pitidos en segundo plano
 *  timerStop() → la quita
 *  bioOk() / bio({reason}) → huella o PIN del móvil
 */
@CapacitorPlugin(
    name = "Rutina",
    permissions = { @Permission(alias = "notif", strings = { "android.permission.POST_NOTIFICATIONS" }) }
)
public class RutinaPlugin extends Plugin {

    @PluginMethod
    public void timer(PluginCall call) {
        SharedPreferences sp = getContext().getSharedPreferences("rutina", 0);
        if (Build.VERSION.SDK_INT >= 33 && getPermissionState("notif") != PermissionState.GRANTED && !sp.getBoolean("notifAsked", false)) {
            sp.edit().putBoolean("notifAsked", true).apply();
            requestPermissionForAlias("notif", call, "notifCb");
            return;
        }
        go(call);
    }

    @PermissionCallback
    private void notifCb(PluginCall call) {
        go(call);
    }

    private void go(PluginCall call) {
        try {
            TimerService.update(getContext(), call.getData().toString());
            call.resolve();
        } catch (Exception e) {
            call.reject(String.valueOf(e));
        }
    }

    @PluginMethod
    public void timerStop(PluginCall call) {
        TimerService.stopIt(getContext());
        call.resolve();
    }

    @PluginMethod
    public void bioOk(PluginCall call) {
        int r = BiometricManager.from(getContext()).canAuthenticate(
            BiometricManager.Authenticators.BIOMETRIC_WEAK | BiometricManager.Authenticators.DEVICE_CREDENTIAL);
        JSObject o = new JSObject();
        o.put("ok", r == BiometricManager.BIOMETRIC_SUCCESS);
        call.resolve(o);
    }

    @PluginMethod
    public void bio(PluginCall call) {
        final String reason = call.getString("reason", "Desbloquear Mi rutina");
        getActivity().runOnUiThread(() -> {
            try {
                BiometricPrompt.PromptInfo info = new BiometricPrompt.PromptInfo.Builder()
                    .setTitle("Mi rutina")
                    .setSubtitle(reason)
                    .setAllowedAuthenticators(BiometricManager.Authenticators.BIOMETRIC_WEAK | BiometricManager.Authenticators.DEVICE_CREDENTIAL)
                    .build();
                BiometricPrompt bp = new BiometricPrompt((FragmentActivity) getActivity(), ContextCompat.getMainExecutor(getContext()),
                    new BiometricPrompt.AuthenticationCallback() {
                        @Override
                        public void onAuthenticationSucceeded(BiometricPrompt.AuthenticationResult result) {
                            JSObject o = new JSObject();
                            o.put("ok", true);
                            call.resolve(o);
                        }

                        @Override
                        public void onAuthenticationError(int code, CharSequence msg) {
                            JSObject o = new JSObject();
                            o.put("ok", false);
                            o.put("err", String.valueOf(msg));
                            call.resolve(o);
                        }
                    });
                bp.authenticate(info);
            } catch (Exception e) {
                JSObject o = new JSObject();
                o.put("ok", false);
                o.put("err", String.valueOf(e));
                call.resolve(o);
            }
        });
    }

    @PluginMethod
    public void info(PluginCall call) {
        JSObject o = new JSObject();
        try {
            android.content.pm.PackageInfo pi = getContext().getPackageManager().getPackageInfo(getContext().getPackageName(), 0);
            o.put("version", pi.versionName);
        } catch (Exception e) {
            o.put("version", "?");
        }
        call.resolve(o);
    }
}
