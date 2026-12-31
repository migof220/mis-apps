package ch.migof.rutina;

import android.content.Intent;
import android.graphics.Color;
import android.os.Bundle;
import android.view.View;
import android.webkit.WebView;
import androidx.activity.OnBackPressedCallback;
import androidx.core.graphics.Insets;
import androidx.core.view.ViewCompat;
import androidx.core.view.WindowCompat;
import androidx.core.view.WindowInsetsCompat;
import androidx.core.view.WindowInsetsControllerCompat;
import com.getcapacitor.BridgeActivity;

public class MainActivity extends BridgeActivity {
    // true mientras la app se ve en pantalla: entonces pita la web; si no, pita el servicio nativo
    public static volatile boolean visible = false;

    @Override
    public void onCreate(Bundle savedInstanceState) {
        registerPlugin(RutinaPlugin.class);
        super.onCreate(savedInstanceState);
        Avisos.tocado(this, getIntent());
        // La web no se mete debajo de la barra de estado (hora, batería) ni de la barra de navegación
        try {
            View wv = getBridge().getWebView();
            final View box = (View) wv.getParent();
            box.setBackgroundColor(Color.parseColor("#111827"));
            getWindow().getDecorView().setBackgroundColor(Color.parseColor("#111827"));
            ViewCompat.setOnApplyWindowInsetsListener(box, (v, ins) -> {
                Insets s = ins.getInsets(WindowInsetsCompat.Type.systemBars() | WindowInsetsCompat.Type.displayCutout());
                v.setPadding(s.left, s.top, s.right, s.bottom);
                return ins;
            });
            WindowInsetsControllerCompat c = WindowCompat.getInsetsController(getWindow(), getWindow().getDecorView());
            c.setAppearanceLightStatusBars(false);
            c.setAppearanceLightNavigationBars(false);
            ViewCompat.requestApplyInsets(box);
            box.post(() -> ViewCompat.requestApplyInsets(box));
        } catch (Exception e) { /* sin ajuste */ }
        // Botón Atrás: primero lo intenta la web (cerrar ventanas, volver a la pestaña anterior); si no queda nada, la app se minimiza
        getOnBackPressedDispatcher().addCallback(this, new OnBackPressedCallback(true) {
            @Override
            public void handleOnBackPressed() {
                try {
                    WebView w = getBridge().getWebView();
                    w.evaluateJavascript("(function(){try{return !!(window.rutBack&&window.rutBack())}catch(e){return false}})()", v -> {
                        if (!"true".equals(v)) moveTaskToBack(true);
                    });
                } catch (Exception e) { moveTaskToBack(true); }
            }
        });
    }

    /* se ha tocado un aviso con la app ya abierta */
    @Override
    protected void onNewIntent(Intent i) {
        super.onNewIntent(i);
        if (!Avisos.tocado(this, i)) return;
        try { getBridge().getWebView().evaluateJavascript("window.tareaAbre&&window.tareaAbre()", null); } catch (Exception e) { /* lo leerá al cargar */ }
    }

    @Override
    public void onStart() {
        super.onStart();
        visible = true;
    }

    @Override
    public void onStop() {
        visible = false;
        super.onStop();
    }
}
