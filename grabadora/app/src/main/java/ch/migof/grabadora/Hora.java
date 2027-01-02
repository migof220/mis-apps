package ch.migof.grabadora;

import android.content.Context;
import android.graphics.*;
import android.widget.TextView;

/** La hora, o los grados: mide justo lo que ocupan los números. El tamaño no depende de la hora que sea, así que no cambia de un minuto a otro. */
class Hora extends TextView {
    private static final float REF = 1000;
    private final Paint pt = new Paint(Paint.ANTI_ALIAS_FLAG);
    private final Rect alto = new Rect();      // un cero a tamaño REF
    private float ancho;                       // la hora más ancha a tamaño REF

    Hora(Context c, String letra) {
        super(c);
        pt.setColor(Color.WHITE);
        pt.setTypeface(Typeface.create(letra, Typeface.NORMAL));
        pt.setTextSize(REF);
        pt.getTextBounds("0", 0, 1, alto);
        for (int m = 0; m < 1440; m++) ancho = Math.max(ancho, pt.measureText(String.format(java.util.Locale.ROOT, "%d:%02d", m / 60, m % 60)));
    }
    // al medir y pintar por su cuenta, TextView no sabe que tiene que volver a hacerlo cuando cambia el minuto
    @Override protected void onTextChanged(CharSequence t, int i, int antes, int n) { requestLayout(); invalidate(); }
    void cabe(int w, int h) { talla(Math.max(1, REF * Math.min(w / ancho, h / (float) alto.height()))); }
    void talla(float s) {
        if (s == pt.getTextSize()) return;
        pt.setTextSize(s);
        forceLayout();      // si no, Android da por buena la medida de antes y lo de debajo se queda fuera de la pantalla
    }
    /** lo que ocupa un texto con esta letra, en veces su tamaño */
    float mide(CharSequence s) { return pt.measureText(s.toString()) / pt.getTextSize(); }
    /** lo que mide de alto un número */
    float alza() { return alto.height() / REF; }
    private float k() { return pt.getTextSize() / REF; }
    @Override protected void onMeasure(int w, int h) { setMeasuredDimension((int) Math.ceil(pt.measureText(getText().toString())), (int) Math.ceil(alto.height() * k())); }
    @Override protected void onDraw(Canvas c) { c.drawText(getText().toString(), 0, -alto.top * k(), pt); }
}
