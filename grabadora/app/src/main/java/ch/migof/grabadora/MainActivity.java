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
import java.text.SimpleDateFormat;
import java.util.Date;

/**
 * Un marco de fotos con reloj. Encima de la foto, la hora con «rec» debajo, donde menos tape, y abajo, a todo el ancho, el tiempo del día.
 * «rec» se ve siempre que el micrófono está abierto, y nada lo tapa. Sin vincular, solo el reloj y el código. Zuzú se abre encima de todo, con su propio «rec».
 */
public class MainActivity extends Activity {
    private static final int AVISO = 0xFF8A8A8A, ERROR = 0xFF9A9A9A;      // en la pantalla del código
    private static final long VUELVE = 30_000;      // sin tocar: del día que se mira a hoy, y se cierra la lista de sitios
    private String puesto = "";      // lo que se ha escrito debajo del reloj que no es del código de vincular
    private final Handler ui = new Handler(Looper.getMainLooper());
    private Engine en;
    private Clima clima;
    private Fotos fotos;
    private FrameLayout raiz;
    private Pantalla todo;
    private Zuzu zuzu;                      // abierta, o null
    private LinearLayout vincular, hora, caja, lista;      // el reloj con el código; el bloque de la hora; la información; los sitios
    private Hora clock, grados, debajo, grande;      // el de la foto, los grados de ahora a su lado o debajo, y el de vincular
    private TextView fecha, line, line1, info, upd, credito;
    private Fondo fondo;
    private Cielo cielo;
    private Abeja abeja;                    // abre Zuzú
    private View velo;                      // lo que oscurece la foto de noche mientras graba
    private final Noche noche = new Noche();
    private EditText code, busca;
    private GestureDetector gestos;
    private Toques cuatro;
    private Colocar sitio = Colocar.nada();
    private Fotos.Foto puesta, espera;      // espera: ha llegado con la lista abierta
    private int dia;                        // el que se mira: 0, hoy
    private long tocado = -VUELVE, desde, pedidaEn;      // tocado: nunca, aunque la tablet se acabe de encender
    private String pedida = "";
    private final java.util.Map<View, Runnable> toques = new java.util.LinkedHashMap<>(), largos = new java.util.LinkedHashMap<>();      // qué hace cada cosa al tocarla y al mantenerla pulsada

    @Override protected void onCreate(Bundle b) {
        super.onCreate(b);
        getWindow().addFlags(WindowManager.LayoutParams.FLAG_KEEP_SCREEN_ON);
        setShowWhenLocked(true);
        en = Engine.get(this);
        todo = new Pantalla();
        todo.addView(fondo = new Fondo(this));
        todo.addView(velo = new View(this)); velo.setBackgroundColor(Color.BLACK); velo.setAlpha(0);
        // la hora, con la fecha encima y «rec» debajo, siempre juntos. Aquí salen también la pausa y los errores del micrófono.
        // «rec»: blanco, 30 sp y letra normal es lo mínimo para leerlo de lejos sobre cualquier foto: ni más pequeño, ni más fino, ni más apagado
        hora = new LinearLayout(this); hora.setOrientation(LinearLayout.VERTICAL);
        fecha = tv(1, Color.WHITE, "sans-serif"); fecha.setSingleLine(); fecha.setIncludeFontPadding(false);
        clock = new Hora(this, "sans-serif-light");
        grados = new Hora(this, "sans-serif-light"); grados.setVisibility(View.GONE);
        debajo = new Hora(this, "sans-serif-light"); debajo.setVisibility(View.GONE);
        Colocar.cero = clock.mide("0"); Colocar.grad = clock.mide("\u221210°"); Colocar.alza = clock.alza();
        LinearLayout fila = new LinearLayout(this); fila.setBaselineAligned(false); fila.setGravity(Gravity.BOTTOM);
        fila.addView(clock, new LinearLayout.LayoutParams(-2, -2)); fila.addView(grados, new LinearLayout.LayoutParams(-2, -2));
        line = rec();
        for (TextView t : new TextView[]{fecha, line}) t.setShadowLayer(5, 0, 1, 0xB0000000);
        hora.addView(fecha, new LinearLayout.LayoutParams(-2, -2)); hora.addView(fila, new LinearLayout.LayoutParams(-2, -2)); hora.addView(debajo, new LinearLayout.LayoutParams(-2, -2)); hora.addView(line, new LinearLayout.LayoutParams(-2, -2));
        todo.addView(cielo = new Cielo(this));
        credito = tv(1, Color.WHITE, "sans-serif"); credito.setSingleLine(); credito.setPadding(6, 0, 6, 0); credito.setEllipsize(android.text.TextUtils.TruncateAt.END);
        todo.addView(credito);
        todo.addView(abeja = new Abeja(this));
        caja = new LinearLayout(this); caja.setOrientation(LinearLayout.VERTICAL); caja.setBackground(fondo(0xE0000000)); caja.setVisibility(View.GONE);
        info = tv(14, 0xFFC8C8C8, "sans-serif");
        upd = tv(16, 0xFFD0D0D0, "sans-serif");
        upd.setPadding(48, 28, 48, 28);
        toques.put(upd, this::update); largos.put(upd, this::deja);
        for (View v : new View[]{info, upd}) caja.addView(v, new LinearLayout.LayoutParams(-1, -2));
        todo.addView(caja);
        lista = new LinearLayout(this); lista.setOrientation(LinearLayout.VERTICAL); lista.setBackground(fondo(0xF2101216)); lista.setVisibility(View.GONE);
        todo.addView(lista);
        todo.addView(hora);      // la última: nada la tapa
        vincular();
        raiz = new FrameLayout(this); raiz.addView(todo, new FrameLayout.LayoutParams(-1, -1));
        setContentView(raiz);
        gestos = new GestureDetector(this, new GestureDetector.SimpleOnGestureListener() {
            @Override public boolean onDown(MotionEvent e) { return true; }
            @Override public void onLongPress(MotionEvent e) { Runnable r = de(largos, e); if (r != null) r.run(); else if (lista.getVisibility() == View.GONE) info(); }
            @Override public boolean onSingleTapConfirmed(MotionEvent e) { if (cuatro.suelto()) toca(e); return true; }      // solo cuando ya se sabe que no viene otro detrás
        });
        cuatro = new Toques(dp(24));
        clima = new Clima(getApplicationContext(), () -> ui.post(this::paint));
        fotos = new Fotos(getApplicationContext(), f -> ui.post(() -> llega(f)));
        if (!en.mic()) requestPermissions(new String[]{Manifest.permission.RECORD_AUDIO}, 1);
        paint();
    }
    /** la pantalla de la tablet sin vincular: la hora lo más grande que quepa, y debajo el código */
    private void vincular() {
        vincular = new LinearLayout(this) {
            @Override protected void onMeasure(int w, int h) {
                int an = MeasureSpec.getSize(w), al = MeasureSpec.getSize(h), otros = dp(32);
                for (int i = 1; i < getChildCount(); i++) {
                    View c = getChildAt(i);
                    LinearLayout.LayoutParams p = (LinearLayout.LayoutParams) c.getLayoutParams();
                    c.measure(getChildMeasureSpec(w, p.leftMargin + p.rightMargin, p.width), MeasureSpec.makeMeasureSpec(0, MeasureSpec.UNSPECIFIED));
                    otros += c.getMeasuredHeight() + p.topMargin + p.bottomMargin;
                }
                grande.cabe(an - dp(80), Math.min(al - otros, dp(100)));      // pequeña: el teclado se come media pantalla
                super.onMeasure(w, h);
            }
        };
        vincular.setOrientation(LinearLayout.VERTICAL);
        vincular.setGravity(Gravity.CENTER);
        vincular.setBackgroundColor(Color.BLACK);
        grande = new Hora(this, "sans-serif-medium");
        line1 = tv(30, AVISO, "sans-serif-light");
        line1.setLetterSpacing(0.12f);
        LinearLayout.LayoutParams lp = new LinearLayout.LayoutParams(-2, -2);
        lp.topMargin = dp(12);
        vincular.addView(grande, new LinearLayout.LayoutParams(-2, -2)); vincular.addView(line1, lp);
        code = new EditText(this);
        code.setHint("Código");
        code.setTextSize(24); code.setGravity(Gravity.CENTER); code.setEms(9); code.setSingleLine();
        code.setInputType(InputType.TYPE_CLASS_TEXT | InputType.TYPE_TEXT_FLAG_CAP_CHARACTERS | InputType.TYPE_TEXT_FLAG_NO_SUGGESTIONS);
        code.setImeOptions(EditorInfo.IME_ACTION_DONE | EditorInfo.IME_FLAG_NO_EXTRACT_UI);
        code.setOnEditorActionListener((t, a, e) -> { pair(); return true; });
        vincular.addView(code, new LinearLayout.LayoutParams(-2, -2));
        todo.addView(vincular, 2);      // encima de la foto y del velo
        code.addTextChangedListener(new android.text.TextWatcher() {
            @Override public void beforeTextChanged(CharSequence s, int a, int b, int c) { }
            @Override public void onTextChanged(CharSequence s, int a, int b, int c) { tocado = SystemClock.elapsedRealtime(); }
            @Override public void afterTextChanged(android.text.Editable e) { }
        });
    }
    private android.graphics.drawable.Drawable fondo(int color) { android.graphics.drawable.GradientDrawable g = new android.graphics.drawable.GradientDrawable(); g.setColor(color); g.setCornerRadius(dp(14)); return g; }

    /** coloca cada cosa en su sitio. Las medidas son las de una pantalla de 960 × 600 */
    private class Pantalla extends ViewGroup {
        private float ux, uy, u;
        Pantalla() { super(MainActivity.this); setBackgroundColor(Color.BLACK); }
        private int ex(int n) { return MeasureSpec.makeMeasureSpec(n, MeasureSpec.EXACTLY); }
        private int mx(int n) { return MeasureSpec.makeMeasureSpec(n, MeasureSpec.AT_MOST); }
        @Override protected void onMeasure(int ws, int hs) {
            int w = MeasureSpec.getSize(ws), h = MeasureSpec.getSize(hs);
            setMeasuredDimension(w, h);
            ux = w / Colocar.W; uy = h / Colocar.H; u = Math.min(ux, uy);
            fondo.measure(ex(w), ex(h)); velo.measure(ex(w), ex(h));
            if (vincular.getVisibility() != GONE) vincular.measure(ex(w), ex(h));
            int an = Math.round(Colocar.HORA_W * u);
            float s = 25 * u;
            fecha.setTextSize(android.util.TypedValue.COMPLEX_UNIT_PX, s);
            float m = fecha.getPaint().measureText(fecha.getText().toString()) + 2;
            if (m > an) fecha.setTextSize(android.util.TypedValue.COMPLEX_UNIT_PX, s * an / m);      // «miércoles, 30 de septiembre» no cabe a su tamaño
            clock.talla(Colocar.CIFRAS * u); grados.talla(sitio.talla * u); debajo.talla(sitio.talla * u);
            ((LinearLayout.LayoutParams) grados.getLayoutParams()).leftMargin = Math.round(sitio.talla * u * Colocar.cero);      // el hueco entre los dos, un número
            hora.setGravity(sitio.hora % 2 == 0 ? Gravity.START : Gravity.END);
            ((LinearLayout.LayoutParams) hora.getChildAt(1).getLayoutParams()).setMargins(0, Math.round(13 * u), 0, Math.round(Colocar.ENTRE * u)); ((LinearLayout.LayoutParams) debajo.getLayoutParams()).bottomMargin = Math.round(Colocar.ENTRE * u);
            hora.measure(mx(w - 2 * Math.round(Colocar.MARGEN * ux)), mx(h));
            cielo.measure(ex(w), ex(Math.round(Cielo.ALTO * u)));
            credito.setTextSize(android.util.TypedValue.COMPLEX_UNIT_PX, 12 * u);
            credito.measure(mx(Math.min(Math.round(400 * u), esquina() < 2 ? w : w - Math.round((2 * Colocar.MARGEN + Colocar.HUECO) * ux) - hora.getMeasuredWidth())), mx(h));      // con la hora abajo, lo que quede a su lado
            abeja.measure(ex(Math.round(sitio.aw * u)), ex(Math.round(sitio.aw * Colocar.ABEJA_ALTO * u)));
            caja.measure(ex(Math.round(520 * u)), mx(h - Math.round(40 * u)));
            lista.measure(ex(Math.round(520 * u)), mx(Math.round((busca == null ? 560 : 330) * u)));
        }
        private void en(View v, int esquina, float margen) {
            int w = v.getMeasuredWidth(), h = v.getMeasuredHeight(), mx = Math.round(margen * ux), my = Math.round(margen * uy);
            int x = esquina % 2 == 0 ? mx : getWidth() - mx - w, y = esquina < 2 ? my : getHeight() - my - h;
            v.layout(x, y, x + w, y + h);
        }
        @Override protected void onLayout(boolean c, int l, int t, int r, int b) {
            fondo.layout(0, 0, r - l, b - t); velo.layout(0, 0, r - l, b - t);
            if (vincular.getVisibility() != GONE) vincular.layout(0, 0, r - l, b - t);
            int suelo = b - t - Math.round(Colocar.ABAJO * uy);
            cielo.layout(0, suelo - cielo.getMeasuredHeight(), r - l, suelo);
            en(hora, esquina() % 2, Colocar.MARGEN);
            if (esquina() > 1) hora.offsetTopAndBottom(cielo.getTop() - Math.round(Colocar.HUECO * u) - hora.getBottom());
            // siempre al otro lado de la hora: «rec» no se tapa
            // arriba, la abejita; el crédito, justo encima de la franja
            int x = Math.round(otro() == 0 ? sitio.ax * ux : getWidth() - (Colocar.W - sitio.ax) * ux), y = Math.round(sitio.ay * uy);
            abeja.layout(x, y, x + abeja.getMeasuredWidth(), y + abeja.getMeasuredHeight());
            en(credito, otro(), Colocar.MARGEN); credito.offsetTopAndBottom(cielo.getTop() - Math.round(6 * u) - credito.getBottom());
            en(caja, otro(), 20); en(lista, otro(), 20);
        }
        @Override public boolean shouldDelayChildPressedState() { return false; }
        private float x0, y0;
        private boolean enella;      // el dedo ha empezado en la abejita
        /** los gestos valen en toda la pantalla. Deslizar solo cambia de día: no puede parar ni empezar nada */
        @Override public boolean dispatchTouchEvent(MotionEvent e) {
            // un toque en la abejita la abre al soltar; no es un toque de la pantalla: ni cuenta para grabar o parar, ni abre la información
            if (e.getActionMasked() == MotionEvent.ACTION_DOWN) enella = abeja.isShown() && dentro(abeja, e);
            if (enella) {
                tocado = SystemClock.elapsedRealtime();
                if (e.getActionMasked() == MotionEvent.ACTION_DOWN) sombra.run();
                else if (e.getActionMasked() == MotionEvent.ACTION_UP && dentro(abeja, e)) zuzu();
                return true;
            }
            gestos.onTouchEvent(e);
            if (cuatro.pasa(e.getActionMasked(), e.getX(), e.getY(), e.getEventTime())) { if (en.recording()) askStop(); else en.toggle(); }
            tocado = SystemClock.elapsedRealtime();
            if (e.getActionMasked() == MotionEvent.ACTION_DOWN) { x0 = e.getX(); y0 = e.getY(); sombra.run(); }
            if (e.getActionMasked() == MotionEvent.ACTION_UP && e.getEventTime() - e.getDownTime() < 1500) {
                float dx = e.getX() - x0, dy = e.getY() - y0;
                if (Math.abs(dx) > 40 * u && Math.abs(dx) > 1.5 * Math.abs(dy)) desliza(dx < 0 ? 1 : -1);
            }
            super.dispatchTouchEvent(e);
            return true;
        }
    }
    /** arriba, al otro lado de la hora */
    private int otro() { return 1 - sitio.hora % 2; }
    /** mientras se escribe, la hora sube: abajo está el teclado */
    private int esquina() { return busca == null ? sitio.hora : sitio.hora % 2; }

    // ---- tocar ----
    private static Runnable de(java.util.Map<View, Runnable> L, MotionEvent e) {
        for (java.util.Map.Entry<View, Runnable> v : L.entrySet()) { Rect r = new Rect(); if (v.getKey().isShown() && v.getKey().getGlobalVisibleRect(r) && r.contains((int) e.getRawX(), (int) e.getRawY())) return v.getValue(); }
        return null;
    }
    private void toca(MotionEvent e) {
        Runnable r = de(toques, e);
        if (r != null) { r.run(); return; }
        if (lista.getVisibility() == View.VISIBLE) { if (!dentro(lista, e)) cierra(); return; }
        if (cielo.getVisibility() == View.VISIBLE && cielo.esNombre(e.getX(), e.getY() - cielo.getTop())) abre();
    }
    private static boolean dentro(View v, MotionEvent e) { return e.getX() >= v.getLeft() && e.getX() < v.getRight() && e.getY() >= v.getTop() && e.getY() < v.getBottom(); }
    private void desliza(int d) {
        if (cielo.getVisibility() != View.VISIBLE || lista.getVisibility() == View.VISIBLE) return;
        int n = Math.max(0, Math.min(Tiempo.DIAS - 1, dia + d));
        if (n != dia) { dia = n; paint(); }
    }

    // ---- los sitios ----
    private TextView fila(String s, int color, int alto, Runnable toque, Runnable largo) {
        TextView t = tv(1, color, "sans-serif");
        t.setText(s); t.setSingleLine(); t.setEllipsize(android.text.TextUtils.TruncateAt.END); t.setGravity(Gravity.CENTER_VERTICAL);
        t.setTextSize(android.util.TypedValue.COMPLEX_UNIT_PX, 22 * todo.u);
        int m = Math.round(20 * todo.u);
        t.setPadding(m, 0, m, 0);
        if (toque != null) toques.put(t, toque);
        if (largo != null) largos.put(t, largo);
        lista.addView(t, new LinearLayout.LayoutParams(-1, Math.round(alto * todo.u)));
        return t;
    }
    /** el nombre y, más apagado, de dónde es */
    private static CharSequence nombre(Tiempo.Sitio s) {
        if (s.donde.isEmpty()) return s.nombre;
        android.text.SpannableString t = new android.text.SpannableString(s.nombre + "   " + s.donde);
        t.setSpan(new android.text.style.ForegroundColorSpan(0xFF9AA0A8), s.nombre.length(), t.length(), 0);
        t.setSpan(new android.text.style.RelativeSizeSpan(.75f), s.nombre.length(), t.length(), 0);
        return t;
    }
    private void vacia() { for (int i = 0; i < lista.getChildCount(); i++) { toques.remove(lista.getChildAt(i)); largos.remove(lista.getChildAt(i)); } lista.removeAllViews(); }
    private void abre() {
        hide.run();
        vacia();
        for (Tiempo.Sitio s : clima.sitios) fila("", s == clima.sitio ? 0xFFFFD02B : Color.WHITE, 54, () -> { clima.elige(s); dia = 0; cierra(); }, () -> { if (s != clima.sitio) { clima.quita(s); abre(); } }).setText(nombre(s));
        if (!clima.llena()) fila("+  Añadir otro", 0xFF9CC8FF, 54, this::buscar, null);
        fila("Mantén pulsado uno para quitarlo", 0xFF9AA0A8, 34, null, null).setTextSize(android.util.TypedValue.COMPLEX_UNIT_PX, 14 * todo.u);
        lista.setVisibility(View.VISIBLE);
        paint();
    }
    private void buscar() {
        vacia();
        getWindow().setSoftInputMode(WindowManager.LayoutParams.SOFT_INPUT_ADJUST_NOTHING);
        busca = new EditText(this);
        busca.setHint("Busca un sitio"); busca.setSingleLine(); busca.setTextSize(android.util.TypedValue.COMPLEX_UNIT_PX, 24 * todo.u);
        busca.setTextColor(Color.WHITE); busca.setHintTextColor(0xFF9AA0A8);
        busca.setInputType(InputType.TYPE_CLASS_TEXT | InputType.TYPE_TEXT_FLAG_CAP_WORDS | InputType.TYPE_TEXT_FLAG_NO_SUGGESTIONS);
        busca.setImeOptions(EditorInfo.IME_ACTION_SEARCH | EditorInfo.IME_FLAG_NO_EXTRACT_UI | EditorInfo.IME_FLAG_NO_FULLSCREEN);
        busca.setOnEditorActionListener((t, a, e) -> true);
        LinearLayout.LayoutParams p = new LinearLayout.LayoutParams(-1, Math.round(60 * todo.u));
        p.leftMargin = p.rightMargin = Math.round(14 * todo.u);
        lista.addView(busca, p);
        busca.addTextChangedListener(new android.text.TextWatcher() {
            @Override public void beforeTextChanged(CharSequence s, int a, int b, int c) { }
            @Override public void onTextChanged(CharSequence s, int a, int b, int c) { tocado = SystemClock.elapsedRealtime(); ui.removeCallbacks(pregunta); ui.postDelayed(pregunta, 400); }
            @Override public void afterTextChanged(android.text.Editable e) { }
        });
        busca.requestFocus();
        ui.postDelayed(() -> { if (busca != null) getSystemService(InputMethodManager.class).showSoftInput(busca, 0); }, 150);
        paint();
    }
    private final Runnable pregunta = () -> {
        EditText b = busca;
        if (b == null) return;
        String q = b.getText().toString().trim();
        if (q.length() < 2) { resultados(java.util.Collections.emptyList(), ""); return; }
        Clima.busca(q, L -> ui.post(() -> { if (busca == b && q.equals(b.getText().toString().trim())) resultados(L, L == null ? "Sin wifi no puedo buscar" : "No lo encuentro"); }));
    };
    private void resultados(java.util.List<Tiempo.Sitio> L, String nada) {
        while (lista.getChildCount() > 1) { toques.remove(lista.getChildAt(1)); lista.removeViewAt(1); }
        if (L == null || L.isEmpty()) { fila(nada, 0xFFC8C8C8, 44, null, null); return; }
        for (Tiempo.Sitio s : L) fila("", Color.WHITE, 44, () -> { clima.elige(s); dia = 0; cierra(); }, null).setText(nombre(s));
    }
    private void cierra() {
        if (lista.getVisibility() == View.GONE) return;
        ui.removeCallbacks(pregunta);
        if (busca != null) {
            getSystemService(InputMethodManager.class).hideSoftInputFromWindow(busca.getWindowToken(), 0);
            getWindow().setSoftInputMode(WindowManager.LayoutParams.SOFT_INPUT_ADJUST_UNSPECIFIED);
            busca = null;
        }
        vacia();
        lista.setVisibility(View.GONE);
        hideBars();
        paint();
        Fotos.Foto f = espera; espera = null;
        if (f != null) llega(f);
    }

    // ---- la foto ----
    private void llega(Fotos.Foto f) {
        if (isDestroyed() || Net.token(this) == null) { f.bm.recycle(); return; }
        if (lista.getVisibility() == View.VISIBLE) { if (espera != null) espera.bm.recycle(); espera = f; return; }      // con la lista abierta no se mueve nada
        fondo.pon(f, () -> { puesta = f; sitio = f.sitio; credito.setText(f.credito); firma(f.bm); todo.requestLayout(); paint(); });
    }
    /** el crédito: con la franja, en blanco, porque va en lo que ella oscurece; sin ella, en blanco o en negro según lo claro que sea ese sitio */
    private void firma(Bitmap b) {
        int w = b.getWidth() / 4, h = b.getHeight() / 24;
        int[] px = new int[w * h];
        b.getPixels(px, 0, w, otro() == 0 ? 0 : b.getWidth() - w, Math.round(b.getHeight() * Colocar.SUELO / Colocar.H) - h, w, h);
        double l = 0;
        for (int p : px) l += Colocar.luz(p);
        boolean clara = l / px.length > .25 && cielo.getVisibility() != View.VISIBLE;
        credito.setTextColor(clara ? 0xE6000000 : 0xE6FFFFFF);
        credito.setShadowLayer(4, 0, 0, clara ? 0xA0FFFFFF : Color.BLACK);
    }
    /** una cada hora, y al cambiar el tiempo o el momento del día */
    private void foto(long t) {
        long a = SystemClock.elapsedRealtime();
        Tiempo.Sitio s = clima.sitio;
        Tiempo.Prevision v = clima.prev;
        Tiempo.Icono i = v != null && v.sirve(t) ? v.tramo(0, t).icono(0) : null;
        boolean pronto = i == null && a - desde < 15_000;      // recién abierta: mientras se sabe qué tiempo hace, una de la reserva
        if (pronto && (fondo.hay() || pedidaEn > 0 && a - pedidaEn < 3_000)) return;
        Sol.Momento m = Sol.momento(t, s.lat, s.lon);
        boolean luna = Sol.llena(t) && m == Sol.Momento.NOCHE && (i == Tiempo.Icono.LUNA || i == null);
        String k = t / Tiempo.HORA + Fotos.tiempo(i) + m + luna;
        if (k.equals(pedida) && (fondo.hay() || a - pedidaEn < 15_000)) return;
        pedida = pronto ? "" : k; pedidaEn = a;
        fotos.pide(i, m, luna, !fondo.hay(), pronto);
    }
    /** si falta memoria, lo primero que se suelta es la foto; se vuelve a pedir pasado un rato */
    @Override public void onTrimMemory(int n) {
        super.onTrimMemory(n);
        if (n < TRIM_MEMORY_RUNNING_LOW || n == TRIM_MEMORY_UI_HIDDEN || !fondo.hay()) return;
        if (espera != null) { espera.bm.recycle(); espera = null; }
        fondo.suelta(); puesta = null; credito.setText("");
        pedidaEn = SystemClock.elapsedRealtime() + 9 * 60_000;
    }

    private int dp(int n) { return Math.round(n * getResources().getDisplayMetrics().density); }
    private TextView tv(int sp, int color, String font) {
        TextView t = new TextView(this);
        t.setTextSize(sp); t.setTextColor(color); t.setGravity(Gravity.CENTER); t.setTypeface(Typeface.create(font, Typeface.NORMAL));
        return t;
    }
    private TextView rec() { TextView t = tv(30, Color.WHITE, "sans-serif"); t.setLetterSpacing(0.06f); t.setIncludeFontPadding(false); t.setSingleLine(); return t; }
    private void pair() {
        code.setEnabled(false);
        line1.setText("…");
        en.pair(code.getText().toString(), r -> {
            code.setEnabled(true);
            if (r.isEmpty()) { getSystemService(InputMethodManager.class).hideSoftInputFromWindow(code.getWindowToken(), 0); hideBars(); paint(); }
            else line1.setText(r);
        });
    }
    private static void put(TextView t, String s) { if (!s.contentEquals(t.getText())) t.setText(s); }   // solo repinta si cambia
    private static void ve(View v, boolean si) { int x = si ? View.VISIBLE : View.GONE; if (v.getVisibility() != x) v.setVisibility(x); }
    private void paint() {
        long t = System.currentTimeMillis(), a = SystemClock.elapsedRealtime();
        String h = DateFormat.format("H:mm", new Date(t)).toString();
        boolean paired = Net.token(this) != null;
        ve(vincular, !paired); ve(hora, paired); ve(credito, paired && lista.getVisibility() == View.GONE && caja.getVisibility() == View.GONE && fondo.hay()); ve(abeja, paired && lista.getVisibility() == View.GONE && caja.getVisibility() == View.GONE);
        put(paired ? clock : grande, h);
        en.due();
        // lo primero, que el micrófono está abierto: eso se ve siempre
        String err = en.micOn || !paired ? "" : !en.mic() ? "Falta el permiso del micrófono" : en.micErr ? "Micrófono no disponible" : "";
        String s = en.micOn ? "rec" : !err.isEmpty() ? err : en.resumeAt() > 0 ? "Paused until " + DateFormat.format("H:mm", new Date(en.resumeAt())) : "";
        if (zuzu != null) zuzu.rec(s);
        if (paired) put(line, s.isEmpty() ? " " : s);
        else if (!s.isEmpty() || puesto.contentEquals(line1.getText())) {      // sin vincular y sin nada que decir, se deja lo del código
            line1.setTextColor(err.isEmpty() ? AVISO : ERROR);
            puesto = s.isEmpty() ? " " : s;
            put(line1, puesto);
        }
        if (paired) try { resto(t, a); } catch (RuntimeException e) { android.util.Log.i("grab", "pantalla: " + e); ve(cielo, false); }      // el tiempo y la foto nunca pueden estropear el reloj ni la grabación
        if (zuzu != null && zuzu.sola()) reloj();
        if (zuzu == null) suelta();
        sombra.run();
    }
    /** lo oscuro de la noche. «rec» y los errores del micrófono no se tocan nunca: con ellos a la vista el brillo es el de día */
    private final Runnable sombra = () -> {
        long a = SystemClock.elapsedRealtime();
        boolean rec = Net.token(this) != null && (en.recording() || en.micOn || en.micErr || !en.mic());
        noche.pon(a, Noche.cuanto(System.currentTimeMillis(), java.time.ZoneId.systemDefault()), rec, zuzu != null || a - tocado < VUELVE || lista.getVisibility() == View.VISIBLE || caja.getVisibility() == View.VISIBLE);
        WindowManager.LayoutParams p = getWindow().getAttributes();
        float b = Math.round(noche.brillo() * 250) / 250f, v = noche.velo();
        if (p.screenBrightness != b) { p.screenBrightness = b; getWindow().setAttributes(p); }
        if (velo.getAlpha() != .75f * v) { velo.setAlpha(.75f * v); for (View x : new View[]{fecha, clock, grados, debajo, credito, cielo, abeja}) x.setAlpha(1 - .45f * v); }
        ui.removeCallbacks(this.sombra);
        if (noche.otra() > 0) ui.postDelayed(this.sombra, noche.otra());
    };
    private final SimpleDateFormat largo = new SimpleDateFormat("EEEE, d 'de' MMMM 'de' yyyy", new java.util.Locale("es", "ES"));
    private void resto(long t, long a) {
        String f = largo.format(new Date(t));
        put(fecha, Character.toUpperCase(f.charAt(0)) + f.substring(1));
        if (a - tocado > VUELVE) { dia = 0; cierra(); }
        boolean v = cielo.pon(clima, dia, t, sitio.forma == Colocar.FRANJA);
        if (!v && dia != 0) { dia = 0; v = cielo.pon(clima, 0, t, sitio.forma == Colocar.FRANJA); }
        boolean habia = cielo.getVisibility() == View.VISIBLE;
        ve(cielo, v && lista.getVisibility() == View.GONE);
        if (habia != (cielo.getVisibility() == View.VISIBLE) && puesta != null) firma(puesta.bm);
        // los de ahora, mire el día que mire, donde diga la foto. Con la lista o la información abiertas se quitan: no caben al lado
        boolean g = v && lista.getVisibility() == View.GONE && caja.getVisibility() == View.GONE;
        for (Hora x : new Hora[]{grados, debajo}) {
            if (v) put(x, Tiempo.grados(clima.prev.tramo(0, t).temp(0)).replace('-', '\u2212'));
            ve(x, g && (x == debajo ? sitio.forma == Colocar.DEBAJO : sitio.forma == Colocar.LADO || sitio.forma == Colocar.LADO_MENOR));
        }
        fondo.franja(cielo.getVisibility() == View.VISIBLE ? cielo.tope() : 0);
        int e = esquina() == sitio.hora ? -1 : esquina();
        if (fondo.sube != e) { fondo.sube = e; fondo.invalidate(); todo.requestLayout(); }
        foto(t);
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
        int q = Math.round(18 * todo.u);
        caja.setPadding(q, q, q, q / 2);
        info.setText("Por subir: " + Store.pending(this) + "  ·  Subida: " + (Net.last.isEmpty() ? "—" : Net.last)
                + "\nBatería: " + bm.getIntProperty(BatteryManager.BATTERY_PROPERTY_CAPACITY) + " %  ·  Versión " + BuildConfig.VERSION_NAME + "  ·  Reserva: " + fotos.guardadas() + " fotos"
                + "\n" + Update.dice(this)
                + "\n\nTiempo: Open-Meteo, CC BY 4.0" + (clima.prev == null ? "" : " · " + DateFormat.format("H:mm", new Date(clima.prev.bajada))) + "\nAvisos: MeteoAlarm, MeteoSwiss"
                + (puesta == null ? "" : "\n\n" + puesta.credito + (puesta.aviso == null ? " (recortada)" : "") + "\n" + puesta.enlace.replace("https://", "").split("\\?")[0]));
        upd.setText("Buscar actualización"); seguro = false;
        show(10000);
        en.flush();
    }
    // ---- Zuzú: la grabación no se entera; con ella abierta, los toques son del juego y ni paran ni empiezan nada ----
    private void zuzu() {
        if (zuzu != null || en.instalando()) return;
        Zuzu.puesta = true;
        hide.run();
        zuzu = new Zuzu(this, todo.getWidth(), rec(), tv(1, Color.WHITE, "sans-serif"), this::reloj);
        raiz.addView(zuzu, new FrameLayout.LayoutParams(-1, -1));
        if (zuzu.bien()) fija();
        paint();
    }
    private void reloj() {
        if (zuzu == null) return;
        Zuzu z = zuzu; zuzu = null; Zuzu.puesta = false;
        ui.removeCallbacks(sale); suelta();
        raiz.removeView(z); z.fin();
        if (!fondo.hay()) pedidaEn = 0;      // se soltó la foto para dejarle memoria: se pide otra ya
        hideBars();
        paint();
    }
    // ---- con Zuzú abierta la pantalla va fijada: ni Inicio, ni Recientes, ni el panel de avisos sacan de ella. Android lo pregunta cada vez; si se dice que no, se abre igual.
    // Con el reloj a la vista, nunca: se mira cada segundo, por si el aviso se acepta cuando Zuzú ya se ha cerrado ----
    private static final long SALIR = 3_000;      // Atrás no hace nada; mantenido esto, vuelve el reloj
    private boolean antes;                        // si estaba fijada al empezar a pulsar Atrás
    private final Runnable sale = () -> { if (fijada() == antes) reloj(); };      // Atrás y Recientes a la vez la sueltan: es cosa de Android, y Zuzú sigue
    private boolean fijada() { return getSystemService(ActivityManager.class).getLockTaskModeState() != ActivityManager.LOCK_TASK_MODE_NONE; }
    private void fija() { Admin.fija(this); try { startLockTask(); } catch (RuntimeException e) { android.util.Log.i("grab", "fijar: " + e); } }
    private void suelta() { try { if (fijada()) stopLockTask(); else Admin.suelta(this); } catch (RuntimeException e) { android.util.Log.i("grab", "soltar: " + e); } }
    @Override public boolean dispatchKeyEvent(KeyEvent e) {
        if (zuzu == null || e.getKeyCode() != KeyEvent.KEYCODE_BACK) return super.dispatchKeyEvent(e);
        if (e.getAction() == KeyEvent.ACTION_UP) { ui.removeCallbacks(sale); hideBars(); }
        else if (e.getRepeatCount() == 0) {
            antes = fijada();
            ui.removeCallbacks(sale); ui.postDelayed(sale, SALIR);
            getWindow().getDecorView().setSystemUiVisibility(QUIETO);      // los botones de Android se esconden solos a los 2 segundos, y con ellos se soltaría
        }
        return true;
    }
    private final Runnable hide = () -> { caja.setVisibility(View.GONE); paint(); };
    private void show(long ms) { caja.setVisibility(View.VISIBLE); upd.setVisibility(en.recording() ? View.GONE : View.VISIBLE); paint(); ui.removeCallbacks(hide); ui.postDelayed(hide, ms); }
    /** dejar pulsado «Buscar actualización»: para que deje de actualizarse sola. Pide otro toque */
    private boolean seguro;
    private void deja() {
        if (!Admin.manda(this)) return;
        seguro = true;
        upd.setText("Toca otra vez para que deje de actualizarse sola");
        show(10_000);
    }
    private void update() {
        if (seguro) { seguro = false; Admin.deja(this); info(); return; }
        if (en.recording()) { hide.run(); return; }      // grabando no se actualiza
        show(60000);
        upd.setText("Buscando…");
        new Thread(() -> Update.run(getApplicationContext(), t -> ui.post(() -> { upd.setText(t); show(15000); }))).start();
    }
    private static final int QUIETO = View.SYSTEM_UI_FLAG_FULLSCREEN | View.SYSTEM_UI_FLAG_LAYOUT_STABLE | View.SYSTEM_UI_FLAG_LAYOUT_FULLSCREEN | View.SYSTEM_UI_FLAG_LAYOUT_HIDE_NAVIGATION;      // sin mover nada de sitio
    private void hideBars() {
        getWindow().getDecorView().setSystemUiVisibility(View.SYSTEM_UI_FLAG_IMMERSIVE_STICKY | View.SYSTEM_UI_FLAG_HIDE_NAVIGATION | QUIETO);
    }
    @Override public void onWindowFocusChanged(boolean f) { super.onWindowFocusChanged(f); if (f) hideBars(); else ui.removeCallbacks(sale); }
    @Override public void onBackPressed() { }
    @Override protected void onDestroy() { ui.removeCallbacks(sale); suelta(); if (zuzu != null) { zuzu.fin(); zuzu = null; Zuzu.puesta = false; } super.onDestroy(); }
    @Override protected void onStart() { super.onStart(); en.onChange = this::paint; en.visible(true); desde = SystemClock.elapsedRealtime(); if (zuzu != null) zuzu.pausa(false); sombra.run(); ui.post(tick); clima.empieza();
        todo.post(() -> { if (todo.getWidth() > 0) fotos.empieza(todo.getWidth(), todo.getHeight()); });
    }
    @Override protected void onStop() { super.onStop(); if (zuzu != null) zuzu.pausa(true); ui.removeCallbacks(tick); ui.removeCallbacks(sombra); noche.olvida(); clima.para(); fotos.para(); en.onChange = () -> { }; en.visible(false); }
    @Override public void onRequestPermissionsResult(int r, String[] p, int[] g) { paint(); hideBars(); }
}
