package ch.migof.rutina;

import android.app.Activity;
import android.content.Intent;
import android.content.SharedPreferences;
import android.os.Build;
import android.os.Bundle;
import android.speech.RecognitionListener;
import android.speech.RecognizerIntent;
import android.speech.SpeechRecognizer;
import androidx.activity.result.ActivityResult;
import androidx.biometric.BiometricManager;
import androidx.biometric.BiometricPrompt;
import androidx.core.content.ContextCompat;
import androidx.fragment.app.FragmentActivity;
import com.getcapacitor.JSArray;
import com.getcapacitor.JSObject;
import com.getcapacitor.PermissionState;
import com.getcapacitor.Plugin;
import com.getcapacitor.PluginCall;
import com.getcapacitor.PluginMethod;
import com.getcapacitor.annotation.ActivityCallback;
import com.getcapacitor.annotation.CapacitorPlugin;
import com.getcapacitor.annotation.Permission;
import com.getcapacitor.annotation.PermissionCallback;
import java.util.ArrayList;

/*
 * Puente entre la web de Mi rutina y Android.
 *  timer({beeps:[{t,f,ms,sq}], phs:[{t,end,st,fin}], title}) → notificación fija con cuenta atrás y pitidos en segundo plano
 *  timerStop() → la quita
 *  voz({n}) → escucha con el dictado del móvil; lo que oye llega a window.vozNat({n, k, txt, cod}):
 *      k = listo | parcial | calla | fin | error (cod = código de SpeechRecognizer). n = número de escucha, lo pone la web
 *  vozPara() → deja de escuchar y da el final; vozFuera() → lo corta sin dar nada
 *  vozVentana() → ventana de voz de Google, por si el móvil no deja escuchar desde la app
 *  avisos({l:[{id,d,h,x}], viv:[id]}) → la lista entera de avisos con hora de Tareas (Avisos.java); contesta {perm, exacta}
 *  toque() → {id} de la tarea cuyo aviso se ha tocado, una vez; después de tocarlo se llama a window.tareaAbre()
 *  bioOk() / bio({reason}) → huella o PIN del móvil
 */
@CapacitorPlugin(
    name = "Rutina",
    permissions = {
        @Permission(alias = "notif", strings = { "android.permission.POST_NOTIFICATIONS" }),
        @Permission(alias = "mic", strings = { "android.permission.RECORD_AUDIO" })
    }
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
    public void avisos(PluginCall call) {
        try {
            Avisos.lista(getContext(), call.getArray("l", new JSArray()), call.getArray("viv", new JSArray()));
        } catch (Exception e) {
            call.reject(String.valueOf(e));
            return;
        }
        SharedPreferences sp = Avisos.sp(getContext());
        if (Build.VERSION.SDK_INT >= 33 && call.getArray("l", new JSArray()).length() > 0 && getPermissionState("notif") != PermissionState.GRANTED && !sp.getBoolean("pedido", false)) {
            sp.edit().putBoolean("pedido", true).apply();
            requestPermissionForAlias("notif", call, "avisosCb");
            return;
        }
        avisosCb(call);
    }

    @PermissionCallback
    private void avisosCb(PluginCall call) {
        JSObject o = new JSObject();
        o.put("perm", androidx.core.app.NotificationManagerCompat.from(getContext()).areNotificationsEnabled());
        o.put("exacta", Avisos.exacta(getContext()));
        call.resolve(o);
    }

    @PluginMethod
    public void toque(PluginCall call) {
        SharedPreferences sp = Avisos.sp(getContext());
        JSObject o = new JSObject();
        o.put("id", sp.getString("toque", ""));
        sp.edit().remove("toque").commit();
        call.resolve(o);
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
        o.put("voz", true);
        call.resolve(o);
    }

    /* ---- dictado (Plato) ---- */
    private SpeechRecognizer sr = null;

    private Intent pedir() {
        Intent i = new Intent(RecognizerIntent.ACTION_RECOGNIZE_SPEECH);
        i.putExtra(RecognizerIntent.EXTRA_LANGUAGE_MODEL, RecognizerIntent.LANGUAGE_MODEL_FREE_FORM);
        i.putExtra(RecognizerIntent.EXTRA_LANGUAGE, "es-ES");
        i.putExtra(RecognizerIntent.EXTRA_LANGUAGE_PREFERENCE, "es-ES");
        i.putExtra(RecognizerIntent.EXTRA_CALLING_PACKAGE, getContext().getPackageName());
        i.putExtra(RecognizerIntent.EXTRA_PARTIAL_RESULTS, true);
        i.putExtra(RecognizerIntent.EXTRA_MAX_RESULTS, 1);
        i.putExtra(RecognizerIntent.EXTRA_SPEECH_INPUT_COMPLETE_SILENCE_LENGTH_MILLIS, 2500L);
        i.putExtra(RecognizerIntent.EXTRA_SPEECH_INPUT_POSSIBLY_COMPLETE_SILENCE_LENGTH_MILLIS, 2500L);
        return i;
    }

    private void suelta() {
        SpeechRecognizer x = sr;
        sr = null;
        if (x != null) {
            try { x.cancel(); } catch (Exception e) { /* ya estaba parado */ }
            try { x.destroy(); } catch (Exception e) { /* ya estaba cerrado */ }
        }
    }

    private void aviso(int n, String k, String txt, int cod) {
        JSObject o = new JSObject();
        o.put("n", n);
        o.put("k", k);
        o.put("txt", txt == null ? "" : txt);
        o.put("cod", cod);
        final String js = "window.vozNat&&window.vozNat(" + o.toString() + ")";
        getActivity().runOnUiThread(() -> {
            try { getBridge().getWebView().evaluateJavascript(js, null); } catch (Exception e) { /* la web ya no está */ }
        });
    }

    private static String primero(Bundle b) {
        ArrayList<String> l = b == null ? null : b.getStringArrayList(SpeechRecognizer.RESULTS_RECOGNITION);
        return l == null || l.isEmpty() || l.get(0) == null ? "" : l.get(0);
    }

    private void no(PluginCall call, String err) {
        JSObject o = new JSObject();
        o.put("ok", false);
        o.put("err", err);
        call.resolve(o);
    }

    @PluginMethod
    public void voz(PluginCall call) {
        if (getPermissionState("mic") != PermissionState.GRANTED) {
            requestPermissionForAlias("mic", call, "micCb");
            return;
        }
        escucha(call);
    }

    @PermissionCallback
    private void micCb(PluginCall call) {
        if (getPermissionState("mic") == PermissionState.GRANTED) escucha(call);
        else no(call, "permiso");
    }

    private void escucha(PluginCall call) {
        final int n = call.getInt("n", 0);
        getActivity().runOnUiThread(() -> {
            try {
                suelta();
                if (!SpeechRecognizer.isRecognitionAvailable(getContext())) {
                    no(call, "sinvoz");
                    return;
                }
                final SpeechRecognizer x = SpeechRecognizer.createSpeechRecognizer(getContext());
                sr = x;
                x.setRecognitionListener(new RecognitionListener() {
                    @Override public void onReadyForSpeech(Bundle b) { if (sr == x) aviso(n, "listo", "", 0); }
                    @Override public void onBeginningOfSpeech() { }
                    @Override public void onRmsChanged(float v) { }
                    @Override public void onBufferReceived(byte[] b) { }
                    @Override public void onEndOfSpeech() { if (sr == x) aviso(n, "calla", "", 0); }
                    @Override public void onEvent(int t, Bundle b) { }
                    @Override public void onPartialResults(Bundle b) {
                        String t = primero(b);
                        if (sr == x && !t.isEmpty()) aviso(n, "parcial", t, 0);
                    }
                    @Override public void onResults(Bundle b) {
                        if (sr != x) return;
                        aviso(n, "fin", primero(b), 0);
                        suelta();
                    }
                    @Override public void onError(int cod) {
                        if (sr != x) return;
                        aviso(n, "error", "", cod);
                        suelta();
                    }
                });
                x.startListening(pedir());
                JSObject o = new JSObject();
                o.put("ok", true);
                call.resolve(o);
            } catch (Exception e) {
                suelta();
                no(call, "sinvoz");
            }
        });
    }

    @PluginMethod
    public void vozPara(PluginCall call) {
        getActivity().runOnUiThread(() -> {
            try { if (sr != null) sr.stopListening(); } catch (Exception e) { suelta(); }
            call.resolve();
        });
    }

    @PluginMethod
    public void vozFuera(PluginCall call) {
        getActivity().runOnUiThread(() -> {
            suelta();
            call.resolve();
        });
    }

    @PluginMethod
    public void vozVentana(PluginCall call) {
        try {
            Intent i = pedir();
            i.putExtra(RecognizerIntent.EXTRA_PROMPT, "¿Qué has comido?");
            startActivityForResult(call, i, "ventanaCb");
        } catch (Exception e) {
            no(call, "sinvoz");
        }
    }

    @ActivityCallback
    private void ventanaCb(PluginCall call, ActivityResult r) {
        if (call == null) return;
        String t = "";
        if (r.getResultCode() == Activity.RESULT_OK && r.getData() != null) {
            ArrayList<String> l = r.getData().getStringArrayListExtra(RecognizerIntent.EXTRA_RESULTS);
            if (l != null && !l.isEmpty() && l.get(0) != null) t = l.get(0);
        }
        JSObject o = new JSObject();
        o.put("ok", true);
        o.put("txt", t);
        call.resolve(o);
    }

    @Override
    protected void handleOnDestroy() {
        suelta();
        super.handleOnDestroy();
    }
}
