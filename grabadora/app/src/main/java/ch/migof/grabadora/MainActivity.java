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

/** Un reloj. Justo debajo pone «rec» siempre que el micrófono está abierto. */
public class MainActivity extends Activity {
    private static final int AVISO = 0xFF8A8A8A, ERROR = 0xFF9A9A9A;
    private String puesto = "";      // lo que se ha escrito aquí debajo del reloj que no es del código de vincular
    private final Handler ui = new Handler(Looper.getMainLooper());
    private Engine en;
    private Hora clock;
    private TextView line, info, upd;
    private EditText code;

    @Override protected void onCreate(Bundle b) {
        super.onCreate(b);
        getWindow().addFlags(WindowManager.LayoutParams.FLAG_KEEP_SCREEN_ON);
        setShowWhenLocked(true);
        // la hora, lo más grande que quepa con todo lo demás entero: si falta sitio, encoge ella
        LinearLayout v = new LinearLayout(this) {
            @Override protected void onMeasure(int w, int h) {
                int an = MeasureSpec.getSize(w), al = MeasureSpec.getSize(h), otros = dp(32);
                for (int i = 1; i < getChildCount(); i++) {
                    View c = getChildAt(i);
                    if (c.getVisibility() == GONE) continue;
                    measureChildWithMargins(c, w, 0, MeasureSpec.makeMeasureSpec(0, MeasureSpec.UNSPECIFIED), 0);
                    LayoutParams p = (LayoutParams) c.getLayoutParams();
                    otros += c.getMeasuredHeight() + p.topMargin + p.bottomMargin;
                }
                // con el código a la vista, pequeña: el teclado se come media pantalla
                clock.cabe(an - dp(80), Math.min(al - otros, code.getVisibility() == GONE ? al : dp(100)));
                super.onMeasure(w, h);
            }
        };
        v.setOrientation(LinearLayout.VERTICAL);
        v.setGravity(Gravity.CENTER);
        v.setBackgroundColor(Color.BLACK);
        clock = new Hora(this);
        // aquí salen «rec», la pausa, los errores y el código, de uno en uno: no se pisan y el reloj no se mueve.
        // 30 sp y este gris son lo mínimo para leer «rec» junto a una hora tan grande: ni más pequeño, ni más oscuro, ni más fino
        line = tv(30, AVISO, "sans-serif-light");
        line.setLetterSpacing(0.12f);
        info = tv(14, 0xFF8A8A8A, "sans-serif");
        info.setVisibility(View.GONE);
        upd = tv(16, 0xFFD0D0D0, "sans-serif");
        upd.setPadding(48, 28, 48, 28);
        upd.setVisibility(View.GONE);
        upd.setOnClickListener(x -> update());
        LinearLayout.LayoutParams lp = new LinearLayout.LayoutParams(-2, -2);
        lp.topMargin = dp(12);
        v.addView(clock, new LinearLayout.LayoutParams(-2, -2)); v.addView(line, lp); v.addView(info); v.addView(upd);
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
        setContentView(v);
        if (!en.mic()) requestPermissions(new String[]{Manifest.permission.RECORD_AUDIO}, 1);
        paint();
    }
    private int dp(int n) { return Math.round(n * getResources().getDisplayMetrics().density); }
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
        en.due();
        // lo primero, que el micrófono está abierto: eso se ve siempre
        String err = en.micOn || !paired ? "" : !en.mic() ? "Falta el permiso del micrófono" : en.micErr ? "Micrófono no disponible" : "";
        String s = en.micOn ? "rec" : !err.isEmpty() ? err : en.resumeAt() > 0 ? "Paused until " + DateFormat.format("H:mm", new Date(en.resumeAt())) : "";
        if (!s.isEmpty() || paired || puesto.contentEquals(line.getText())) {      // sin vincular y sin nada que decir, se deja lo del código
            line.setTextColor(err.isEmpty() ? AVISO : ERROR);
            puesto = s.isEmpty() ? " " : s;
            put(line, puesto);
        }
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
