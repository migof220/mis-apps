package ch.migof.grabadora;

import android.content.Context;
import android.graphics.*;
import android.net.*;
import android.net.http.SslError;
import android.os.SystemClock;
import android.util.TypedValue;
import android.view.*;
import android.webkit.*;
import android.widget.*;

/**
 * Zuzú, el juego del día: una página web a pantalla completa por encima del reloj, con «rec» encima de ella. Se crea al abrirla y se destruye al cerrarla.
 * No sabe nada de la grabación ni la toca: si la página falla o su motor se cae, solo se cierra esto.
 */
final class Zuzu extends FrameLayout {
    static final String CARPETA = "https://migof220.github.io/mis-apps/profe/";      // de aquí no sale
    private static final long SOLA = 10 * 60_000;            // sin tocar, vuelve el reloj. No menos: mientras juegan nadie la toca
    private static final long CARGA = 20_000, FRASE = 4_000;
    private static final int FONDO = 0xFF0F1012;             // el mismo de la página
    private static final float REC_W = 340, REC_H = 60;      // el hueco que deja la página para «rec», arriba a la izquierda, sobre 960 × 600
    static volatile boolean puesta;                          // está en pantalla: mientras, no se cambia de versión
    private final TextView rec, frase;
    private final Runnable cierra;
    private WebView web;
    private long tocado = SystemClock.elapsedRealtime();
    private long abierta = tocado;
    private boolean lista, falla;
    private static final int VIEJO = 78;                     // motores web anteriores a este: directamente en modo suave
    private boolean suave;                                   // la página sin animar y pintada sin la tarjeta gráfica
    private Process oye;

    /** rec: la misma letra que debajo de la hora. cierra: vuelve el reloj */
    Zuzu(Context c, int ancho, TextView rec, TextView frase, Runnable cierra) {
        super(c);
        this.rec = rec; this.frase = frase; this.cierra = cierra;
        setBackgroundColor(FONDO);
        float u = ancho / Colocar.W;
        frase.setTextSize(TypedValue.COMPLEX_UNIT_PX, 30 * u); frase.setBackgroundColor(FONDO); frase.setPadding(Math.round(40 * u), 0, Math.round(40 * u), 0);
        frase.setText("Abriendo Zuzú…");
        addView(frase, new LayoutParams(-1, -1));
        rec.setBackgroundColor(FONDO); rec.setGravity(Gravity.START | Gravity.CENTER_VERTICAL); rec.setPadding(Math.round(Colocar.MARGEN * u), 0, 0, 0);
        addView(rec, new LayoutParams(Math.round(REC_W * u), Math.round(REC_H * u)));      // la última: nada la tapa
        if (!wifi(c)) { falla("Sin wifi no se puede abrir Zuzú"); return; }
        try {
            web = web(c, ancho); addView(web, 0, new LayoutParams(-1, -1));
            suave = suave(c);
            if (!suave) escucha();
            carga(); mira();
        }
        catch (RuntimeException e) { android.util.Log.i("grab", "zuzu: " + e); falla(MAL); }      // tablet sin motor web, o actualizándose
    }
    private static final String MAL = "Zuzú no se puede abrir ahora";
    private static boolean wifi(Context c) {
        ConnectivityManager m = c.getSystemService(ConnectivityManager.class);
        NetworkCapabilities n = m.getNetworkCapabilities(m.getActiveNetwork());
        return n != null && n.hasCapability(NetworkCapabilities.NET_CAPABILITY_INTERNET);
    }
    private void carga() { if (suave) web.setLayerType(LAYER_TYPE_SOFTWARE, null); web.loadUrl(CARPETA + "tablet.html" + (suave ? "?calma" : "")); }
    // ---- algunos motores web antiguos (visto en el 74, el de Android 10) no pintan parte de las letras con la tarjeta gráfica, y solo lo dicen en su registro.
    // Con eso se pasa al modo suave, y se recuerda hasta que cambie de motor ----
    private static String motor() { android.content.pm.PackageInfo p = WebView.getCurrentWebViewPackage(); return p == null ? "" : "" + p.versionName; }
    private static boolean suave(Context c) {
        String m = motor();
        try { if (Integer.parseInt(m.split("\\.")[0]) < VIEJO) return true; } catch (NumberFormatException e) { }
        return m.equals(Net.prefs(c).getString("zuzu_suave", null));
    }
    private void escucha() {
        new Thread(() -> {
            try {
                Process p = oye = new ProcessBuilder("logcat", "-T", "1", "--pid=" + android.os.Process.myPid(), "-s", "chromium:E").start();
                try (java.io.BufferedReader r = new java.io.BufferedReader(new java.io.InputStreamReader(p.getInputStream()))) {
                    for (String l; (l = r.readLine()) != null; ) if (l.contains("RasterCHROMIUM")) { post(this::suaviza); break; }
                }
                p.destroy();
            } catch (java.io.IOException e) { android.util.Log.i("grab", "zuzu: " + e); }
        }, "zuzu").start();
    }
    private void suaviza() {
        if (web == null || falla || suave) return;
        suave = true; lista = false; abierta = SystemClock.elapsedRealtime();
        Net.prefs(getContext()).edit().putString("zuzu_suave", motor()).apply();
        android.util.Log.i("grab", "zuzu: modo suave");
        frase.setVisibility(VISIBLE);
        carga(); mira();
    }
    private WebView web(Context c, int ancho) {
        WebView w = new WebView(c);
        w.setBackgroundColor(FONDO);
        WebSettings s = w.getSettings();
        s.setJavaScriptEnabled(true);
        s.setDomStorageEnabled(true);      // aquí guarda que ya se puso el código
        s.setAllowFileAccess(false); s.setAllowContentAccess(false); s.setGeolocationEnabled(false);
        s.setTextZoom(100); s.setSupportZoom(false);
        s.setMediaPlaybackRequiresUserGesture(false);      // suena desde que se abre, sin esperar a un toque
        w.setInitialScale(Math.round(100 * ancho / Colocar.W));      // la página está hecha para 960 de ancho: así se ve entera y a su tamaño
        w.setOverScrollMode(OVER_SCROLL_NEVER);
        w.setLongClickable(false); w.setHapticFeedbackEnabled(false); w.setOnLongClickListener(v -> true);
        w.setRendererPriorityPolicy(WebView.RENDERER_PRIORITY_BOUND, true);      // si falta memoria, antes se va el juego que la grabación
        w.setWebViewClient(new WebViewClient() {
            @Override public boolean shouldOverrideUrlLoading(WebView v, WebResourceRequest r) { return !dentro(r.getUrl()); }      // true: no se abre
            @Override public void onPageStarted(WebView v, String u, Bitmap b) { if (!dentro(Uri.parse(u))) falla(MAL); }
            @Override public void onReceivedError(WebView v, WebResourceRequest r, WebResourceError e) { if (r.isForMainFrame()) falla(MAL); }
            @Override public void onReceivedHttpError(WebView v, WebResourceRequest r, WebResourceResponse e) { if (r.isForMainFrame()) falla(MAL); }
            @Override public void onReceivedSslError(WebView v, SslErrorHandler h, SslError e) { h.cancel(); falla(MAL); }
            /** se ha caído el motor de la página. Sin contestar true, Android cerraría la app entera, con la grabación */
            @Override public boolean onRenderProcessGone(WebView v, RenderProcessGoneDetail d) { falla(MAL); return true; }
        });
        w.setWebChromeClient(new WebChromeClient() {
            @Override public void onReceivedTitle(WebView v, String t) { if ("hecho".equals(t) && !falla) post(cierra); }
            @Override public void onPermissionRequest(PermissionRequest r) { r.deny(); }      // ni micrófono ni cámara
        });
        return w;
    }
    private static boolean dentro(Uri u) { return u.toString().startsWith(CARPETA); }
    /** la página se enseña cuando ya ha pintado algo; si no llega a pintar, se dice y vuelve el reloj */
    private void mira() {
        if (web == null || lista || falla) return;
        if (SystemClock.elapsedRealtime() - abierta > CARGA) { falla(MAL); return; }
        web.evaluateJavascript("document.getElementById('app')&&document.getElementById('app').innerText.length>9", r -> {
            if (web == null || lista || falla || !"true".equals(r)) return;
            lista = true;
            web.postVisualStateCallback(0, new WebView.VisualStateCallback() { @Override public void onComplete(long n) { if (!falla && lista) frase.setVisibility(GONE); } });
        });
        postDelayed(this::mira, 250);
    }
    private void falla(String s) {
        if (falla) return;
        falla = true;
        frase.setText(s); frase.setVisibility(VISIBLE);
        postDelayed(this::suelta, 1);      // no dentro de un aviso de la propia página
        postDelayed(cierra, FRASE);
    }
    private void suelta() { if (oye != null) oye.destroy(); if (web == null) return; WebView w = web; web = null; removeView(w); w.destroy(); }
    void fin() { removeCallbacks(cierra); falla = true; suelta(); }
    void pausa(boolean si) { if (web != null) { if (si) web.onPause(); else web.onResume(); } }
    /** «rec», siempre a su tamaño; un error largo del micrófono, al que quepa */
    void rec(String s) {
        if (s.contentEquals(rec.getText())) return;
        rec.setTextSize(30);
        float cabe = rec.getLayoutParams().width - 2 * rec.getPaddingLeft(), m = rec.getPaint().measureText(s);
        if (m > cabe) rec.setTextSize(TypedValue.COMPLEX_UNIT_PX, rec.getTextSize() * cabe / m);
        rec.setText(s);
    }
    /** no ha fallado nada más abrirla */
    boolean bien() { return !falla; }
    boolean sola() { return SystemClock.elapsedRealtime() - tocado >= SOLA; }
    @Override public boolean dispatchTouchEvent(MotionEvent e) { tocado = SystemClock.elapsedRealtime(); super.dispatchTouchEvent(e); return true; }
}
