package ch.migof.grabadora;

import android.Manifest;
import android.app.Activity;
import android.content.*;
import android.content.pm.PackageManager;
import android.graphics.*;
import android.hardware.*;
import android.net.*;
import android.os.*;
import android.text.InputType;
import android.text.format.DateFormat;
import android.view.*;
import android.view.inputmethod.EditorInfo;
import android.widget.*;
import java.util.Date;

/** Un reloj. Debajo pone «Transcribing» siempre que el micrófono está abierto, y el micrófono solo se abre con esta pantalla a la vista. */
public class MainActivity extends Activity implements SensorEventListener, Recorder.Listener {
    private final Handler ui = new Handler(Looper.getMainLooper());
    private final Motion motion = new Motion();
    private TextView clock, line, info;
    private EditText code;
    private SensorManager sm;
    private Recorder rec;
    private boolean visible = false, micErr = false;
    private boolean manual = false, off = false;   // doble toque: encendida a mano (vale en cualquier postura) o apagada a mano (hasta otro doble toque u otra mesa)
    private float lux = -1;
    private HandlerThread netT;
    private Handler net;

    @Override protected void onCreate(Bundle b) {
        super.onCreate(b);
        getWindow().addFlags(WindowManager.LayoutParams.FLAG_KEEP_SCREEN_ON);
        setShowWhenLocked(true);
        LinearLayout v = new LinearLayout(this);
        v.setOrientation(LinearLayout.VERTICAL);
        v.setGravity(Gravity.CENTER);
        v.setBackgroundColor(Color.BLACK);
        clock = tv(150, 0xFFE8E8E8, "sans-serif-thin");
        clock.setIncludeFontPadding(false);
        line = tv(22, 0xFF9A9A9A, "sans-serif-light");
        line.setLetterSpacing(0.12f);
        info = tv(14, 0xFF8A8A8A, "sans-serif");
        info.setVisibility(View.GONE);
        v.addView(clock); v.addView(line); v.addView(info);
        code = new EditText(this);
        code.setHint("Código");
        code.setTextSize(24); code.setGravity(Gravity.CENTER); code.setEms(9); code.setSingleLine();
        code.setInputType(InputType.TYPE_CLASS_TEXT | InputType.TYPE_TEXT_FLAG_CAP_CHARACTERS | InputType.TYPE_TEXT_FLAG_NO_SUGGESTIONS);
        code.setImeOptions(EditorInfo.IME_ACTION_DONE | EditorInfo.IME_FLAG_NO_EXTRACT_UI);
        code.setOnEditorActionListener((t, a, e) -> { pair(); return true; });
        v.addView(code, new LinearLayout.LayoutParams(-2, -2));
        GestureDetector g = new GestureDetector(this, new GestureDetector.SimpleOnGestureListener() {
            @Override public boolean onDown(MotionEvent e) { return true; }
            @Override public boolean onDoubleTap(MotionEvent e) { toggle(); return true; }
            @Override public void onLongPress(MotionEvent e) { info(); }
        });
        v.setOnTouchListener((x, e) -> g.onTouchEvent(e));
        setContentView(v);

        netT = new HandlerThread("net"); netT.start(); net = new Handler(netT.getLooper());
        Store.recover(this);
        UploadJob.schedule(this);
        getSystemService(ConnectivityManager.class).registerDefaultNetworkCallback(cb);
        sm = getSystemService(SensorManager.class);
        if (!mic()) requestPermissions(new String[]{Manifest.permission.RECORD_AUDIO}, 1);
        paint();
    }
    private final ConnectivityManager.NetworkCallback cb = new ConnectivityManager.NetworkCallback() {
        @Override public void onAvailable(Network n) { sealed(); }
    };
    private TextView tv(int sp, int color, String font) {
        TextView t = new TextView(this);
        t.setTextSize(sp); t.setTextColor(color); t.setGravity(Gravity.CENTER); t.setTypeface(Typeface.create(font, Typeface.NORMAL));
        return t;
    }
    private boolean mic() { return checkSelfPermission(Manifest.permission.RECORD_AUDIO) == PackageManager.PERMISSION_GRANTED; }

    private void pair() {
        String k = code.getText().toString();
        code.setEnabled(false);
        line.setText("…");
        net.post(() -> {
            String m;
            try { m = Net.pair(this, k) ? "" : "Código no válido"; } catch (Exception e) { m = "Sin conexión"; }
            String r = m;
            ui.post(() -> {
                code.setEnabled(true);
                if (r.isEmpty()) { getSystemService(android.view.inputmethod.InputMethodManager.class).hideSoftInputFromWindow(code.getWindowToken(), 0); hideBars(); paint(); arm(); }
                else line.setText(r);
            });
        });
    }

    // ---- pantalla ----
    private boolean micOn = false;
    private void paint() {
        clock.setText(DateFormat.format("H:mm", new Date()));
        boolean paired = Net.token(this) != null;
        code.setVisibility(paired ? View.GONE : View.VISIBLE);
        if (paired) line.setText(micOn ? "Transcribing" : !mic() ? "Falta el permiso del micrófono" : micErr ? "Micrófono no disponible" : " ");
        WindowManager.LayoutParams p = getWindow().getAttributes();
        float br = motion.state == Motion.DOWN ? 0.01f : 0.3f;
        if (p.screenBrightness != br) { p.screenBrightness = br; getWindow().setAttributes(p); }
    }
    private final Runnable tick = new Runnable() { @Override public void run() { paint(); ui.postDelayed(this, 1000); } };
    private void info() {
        BatteryManager bm = getSystemService(BatteryManager.class);
        info.setText("\nPor subir: " + Store.pending(this) + "  ·  Subida: " + (Net.last.isEmpty() ? "—" : Net.last)
                + "\nBatería: " + bm.getIntProperty(BatteryManager.BATTERY_PROPERTY_CAPACITY) + " %  ·  Versión " + BuildConfig.VERSION_NAME);
        info.setVisibility(View.VISIBLE);
        ui.postDelayed(() -> info.setVisibility(View.GONE), 8000);
        sealed();
    }
    private void hideBars() {
        getWindow().getDecorView().setSystemUiVisibility(View.SYSTEM_UI_FLAG_IMMERSIVE_STICKY | View.SYSTEM_UI_FLAG_FULLSCREEN | View.SYSTEM_UI_FLAG_HIDE_NAVIGATION
                | View.SYSTEM_UI_FLAG_LAYOUT_STABLE | View.SYSTEM_UI_FLAG_LAYOUT_FULLSCREEN | View.SYSTEM_UI_FLAG_LAYOUT_HIDE_NAVIGATION);
    }
    @Override public void onWindowFocusChanged(boolean f) { super.onWindowFocusChanged(f); if (f) hideBars(); }
    @Override public void onBackPressed() { }

    // ---- cuándo escucha ----
    @Override protected void onStart() {
        super.onStart();
        visible = true;
        Sensor a = sm.getDefaultSensor(Sensor.TYPE_ACCELEROMETER), li = sm.getDefaultSensor(Sensor.TYPE_LIGHT);
        if (a != null) sm.registerListener(this, a, SensorManager.SENSOR_DELAY_UI);
        if (li != null) sm.registerListener(this, li, SensorManager.SENSOR_DELAY_NORMAL);
        ui.post(tick);
    }
    @Override protected void onStop() {
        super.onStop();
        visible = false;
        manual = off = false;
        sm.unregisterListener(this);
        ui.removeCallbacks(tick);
        stopRec("pantalla");       // sin la pantalla a la vista no se graba
        motion.state = Motion.LIFT;
    }
    @Override protected void onDestroy() {
        stopRec("cerrada");
        try { getSystemService(ConnectivityManager.class).unregisterNetworkCallback(cb); } catch (Exception ignored) {}
        netT.quitSafely();
        super.onDestroy();
    }
    @Override public void onSensorChanged(SensorEvent e) {
        if (e.sensor.getType() == Sensor.TYPE_LIGHT) { lux = e.values[0]; return; }
        int s = motion.feed(e.timestamp / 1000000L, e.values[0], e.values[1], e.values[2]);
        if (s == Motion.REST) off = false;                       // otra mesa: vuelve lo automático
        if (s == Motion.DOWN) { manual = off = micErr = false; stopRec("boca abajo"); paint(); }
        else if (s == Motion.LIFT && !manual || manual && motion.walking()) { manual = off = micErr = false; stopRec("levantada"); paint(); }
        else arm();
    }
    @Override public void onAccuracyChanged(Sensor s, int a) { }

    private void toggle() {
        if (Net.token(this) == null) return;
        if (rec != null) { manual = false; off = true; stopRec("a mano"); }
        else { manual = true; off = micErr = false; arm(); }
    }
    private void arm() {
        if (rec != null || !visible || off || micErr || !manual && motion.state != Motion.REST || motion.state == Motion.DOWN || !mic() || Net.token(this) == null) return;
        if (!manual && lux >= 0 && lux < 1) return;       // a oscuras: dentro de una mochila o un cajón
        rec = new Recorder(this, this);
        rec.start();
    }
    private void stopRec(String why) { if (rec != null) rec.end(why); }

    // ---- avisos del grabador (otro hilo) ----
    @Override public void mic(boolean on) { ui.post(() -> { micOn = on; paint(); }); }
    @Override public void closed(String why) {
        ui.post(() -> { rec = null; if (why.equals("error")) micErr = true; paint(); });
    }
    @Override public void sealed() { if (netT.isAlive()) net.post(() -> Net.flush(getApplicationContext())); }

    @Override public void onRequestPermissionsResult(int r, String[] p, int[] g) { paint(); hideBars(); }
}
