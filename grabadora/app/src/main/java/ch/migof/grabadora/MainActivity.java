package ch.migof.grabadora;

import android.Manifest;
import android.app.*;
import android.content.Intent;
import android.graphics.*;
import android.os.*;
import android.text.InputType;
import android.text.format.DateFormat;
import android.view.*;
import android.view.inputmethod.*;
import android.widget.*;
import java.util.Date;

/** Un reloj. Debajo pone «Transcribing» siempre que el micrófono está abierto. */
public class MainActivity extends Activity {
    private final Handler ui = new Handler(Looper.getMainLooper());
    private Engine en;
    private TextView clock, line, rec, info, upd;
    private EditText code;

    @Override protected void onCreate(Bundle b) {
        super.onCreate(b);
        getWindow().addFlags(WindowManager.LayoutParams.FLAG_KEEP_SCREEN_ON);
        setShowWhenLocked(true);
        LinearLayout v = new LinearLayout(this);
        v.setOrientation(LinearLayout.VERTICAL);
        v.setGravity(Gravity.CENTER);
        v.setBackgroundColor(Color.BLACK);
        clock = tv(150, 0xFFFFFFFF, "sans-serif-medium");
        clock.setIncludeFontPadding(false);
        line = tv(22, 0xFF9A9A9A, "sans-serif-light");
        line.setLetterSpacing(0.12f);
        info = tv(14, 0xFF8A8A8A, "sans-serif");
        info.setVisibility(View.GONE);
        upd = tv(16, 0xFFD0D0D0, "sans-serif");
        upd.setPadding(48, 28, 48, 28);
        upd.setVisibility(View.GONE);
        upd.setOnClickListener(x -> update());
        v.addView(clock); v.addView(line); v.addView(info); v.addView(upd);
        code = new EditText(this);
        code.setHint("Código");
        code.setTextSize(24); code.setGravity(Gravity.CENTER); code.setEms(9); code.setSingleLine();
        code.setInputType(InputType.TYPE_CLASS_TEXT | InputType.TYPE_TEXT_FLAG_CAP_CHARACTERS | InputType.TYPE_TEXT_FLAG_NO_SUGGESTIONS);
        code.setImeOptions(EditorInfo.IME_ACTION_DONE | EditorInfo.IME_FLAG_NO_EXTRACT_UI);
        code.setOnEditorActionListener((t, a, e) -> { pair(); return true; });
        v.addView(code, new LinearLayout.LayoutParams(-2, -2));
        en = Engine.get(this);
        GestureDetector g = new GestureDetector(this, new GestureDetector.SimpleOnGestureListener() {
            @Override public boolean onDown(MotionEvent e) { return true; }
            @Override public boolean onDoubleTap(MotionEvent e) { if (en.recording()) askStop(); else en.toggle(); return true; }
            @Override public void onLongPress(MotionEvent e) { info(); }
        });
        v.setOnTouchListener((x, e) -> g.onTouchEvent(e));
        // el aviso va aparte, abajo del todo; el reloj se queda solo en el centro
        rec = tv(15, 0xFF8A8A8A, "sans-serif-light");
        rec.setLetterSpacing(0.14f);
        FrameLayout root = new FrameLayout(this);
        root.setBackgroundColor(Color.BLACK);
        root.addView(v);
        FrameLayout.LayoutParams rp = new FrameLayout.LayoutParams(-2, -2, Gravity.BOTTOM | Gravity.CENTER_HORIZONTAL);
        rp.bottomMargin = (int) (28 * getResources().getDisplayMetrics().density);
        root.addView(rec, rp);
        setContentView(root);
        if (!en.mic()) requestPermissions(new String[]{Manifest.permission.RECORD_AUDIO}, 1);
        paint();
    }
    private TextView tv(int sp, int color, String font) {
        TextView t = new TextView(this);
        t.setTextSize(sp); t.setTextColor(color); t.setGravity(Gravity.CENTER); t.setTypeface(Typeface.create(font, Typeface.NORMAL));
        return t;
    }
    private void pair() {
        code.setEnabled(false);
        line.setText("…");
        en.pair(code.getText().toString(), r -> {
            code.setEnabled(true);
            if (r.isEmpty()) { getSystemService(InputMethodManager.class).hideSoftInputFromWindow(code.getWindowToken(), 0); hideBars(); paint(); }
            else line.setText(r);
        });
    }
    private static void put(TextView t, String s) { if (!s.contentEquals(t.getText())) t.setText(s); }   // solo repinta si cambia
    private void paint() {
        put(clock, DateFormat.format("H:mm", new Date()).toString());
        boolean paired = Net.token(this) != null;
        int cv = paired ? View.GONE : View.VISIBLE;
        if (code.getVisibility() != cv) code.setVisibility(cv);
        if (paired) put(line, en.micOn ? " " : !en.mic() ? "Falta el permiso del micrófono" : en.micErr ? "Micrófono no disponible" : " ");
        en.due();
        put(rec, en.micOn ? "Transcribing" : en.resumeAt() > 0 ? "Paused until " + DateFormat.format("H:mm", new Date(en.resumeAt())) : "");
        WindowManager.LayoutParams p = getWindow().getAttributes();
        float br = 0.3f;
        if (p.screenBrightness != br) { p.screenBrightness = br; getWindow().setAttributes(p); }
    }
    private final Runnable tick = new Runnable() { @Override public void run() { paint(); ui.postDelayed(this, 1000); } };
    // ---- parar pide el PIN de la tablet: lo comprueba Android, la app no lo ve. Mientras tanto sigue grabando ----
    private static final int PIN = 7;
    private long asked = -60_000;
    private final Runnable noPin = () -> finishActivity(PIN);      // nadie lo pone: vuelve el reloj
    private void askStop() {
        long now = SystemClock.elapsedRealtime();
        if (now - asked < 1500) return;
        asked = now;
        KeyguardManager km = getSystemService(KeyguardManager.class);
        if (!km.isDeviceSecure()) { en.toggle(); return; }         // tablet sin PIN: como siempre
        if (km.isKeyguardLocked()) {       // bloqueada: el teclado de desbloqueo de Android
            km.requestDismissKeyguard(this, new KeyguardManager.KeyguardDismissCallback() { @Override public void onDismissSucceeded() { en.stopNow(); } });
            // nadie lo pone: el reloj deja de tapar el bloqueo un momento y lo vuelve a tapar; con eso Android retira el teclado
            ui.postDelayed(() -> {
                if (!km.isKeyguardLocked() || !en.recording()) return;
                setShowWhenLocked(false);
                ui.postDelayed(() -> setShowWhenLocked(true), 500);
            }, 20_000);
            return;
        }
        Intent i = km.createConfirmDeviceCredentialIntent("PIN", " ");
        if (i == null) { en.toggle(); return; }
        startActivityForResult(i, PIN);
        ui.removeCallbacks(noPin);
        ui.postDelayed(noPin, 15_000);
    }
    @Override protected void onActivityResult(int q, int r, Intent d) {
        super.onActivityResult(q, r, d);
        if (q != PIN) return;
        ui.removeCallbacks(noPin);
        asked = SystemClock.elapsedRealtime();
        if (r == RESULT_OK) en.stopNow();
    }
    private void info() {
        BatteryManager bm = getSystemService(BatteryManager.class);
        info.setText("\nPor subir: " + Store.pending(this) + "  ·  Subida: " + (Net.last.isEmpty() ? "—" : Net.last)
                + "\nBatería: " + bm.getIntProperty(BatteryManager.BATTERY_PROPERTY_CAPACITY) + " %  ·  Versión " + BuildConfig.VERSION_NAME);
        upd.setText("Buscar actualización");
        show(10000);
        en.flush();
    }
    private final Runnable hide = () -> { info.setVisibility(View.GONE); upd.setVisibility(View.GONE); };
    private void show(long ms) { info.setVisibility(View.VISIBLE); upd.setVisibility(en.recording() ? View.GONE : View.VISIBLE); ui.removeCallbacks(hide); ui.postDelayed(hide, ms); }
    private void update() {
        if (en.recording()) { hide.run(); return; }      // grabando no se actualiza
        show(60000);
        upd.setText("Buscando…");
        new Thread(() -> Update.run(getApplicationContext(), t -> ui.post(() -> { upd.setText(t); show(15000); }))).start();
    }
    private void hideBars() {
        getWindow().getDecorView().setSystemUiVisibility(View.SYSTEM_UI_FLAG_IMMERSIVE_STICKY | View.SYSTEM_UI_FLAG_FULLSCREEN | View.SYSTEM_UI_FLAG_HIDE_NAVIGATION
                | View.SYSTEM_UI_FLAG_LAYOUT_STABLE | View.SYSTEM_UI_FLAG_LAYOUT_FULLSCREEN | View.SYSTEM_UI_FLAG_LAYOUT_HIDE_NAVIGATION);
    }
    @Override public void onWindowFocusChanged(boolean f) { super.onWindowFocusChanged(f); if (f) hideBars(); }
    @Override public void onBackPressed() { }
    @Override protected void onStart() { super.onStart(); en.onChange = this::paint; en.visible(true); ui.post(tick); }
    @Override protected void onStop() { super.onStop(); ui.removeCallbacks(tick); en.onChange = () -> { }; en.visible(false); }
    @Override public void onRequestPermissionsResult(int r, String[] p, int[] g) { paint(); hideBars(); }
}
