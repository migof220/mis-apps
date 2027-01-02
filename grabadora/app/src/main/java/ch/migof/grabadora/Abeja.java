package ch.migof.grabadora;

import android.content.Context;
import android.graphics.*;
import android.view.View;

/** Zuzú, suelta sobre la foto y quieta: la abre un toque. Es el dibujo ZUZU de profe/jardin.js, en su cuadro de 200 × 180: si cambia allí, aquí también. */
final class Abeja extends View {
    private static final int NEGRO = 0xFF1B1D21, AMARILLO = 0xFFFFD02B, NARANJA = 0xFFFF8A5C;
    private final Paint p = new Paint(Paint.ANTI_ALIAS_FLAG);
    Abeja(Context c) { super(c); setContentDescription("Zuzú"); }
    private void rellena(int color) { p.setStyle(Paint.Style.FILL); p.setColor(color); }
    private void traza(float g, Paint.Cap f) { p.setStyle(Paint.Style.STROKE); p.setStrokeWidth(g); p.setStrokeCap(f); p.setColor(NEGRO); }
    private void ovalo(Canvas c, float x, float y, float a, float b) { c.drawOval(x - a, y - b, x + a, y + b, p); }
    private void curva(Canvas c, float... v) { Path r = new Path(); r.moveTo(v[0], v[1]); r.quadTo(v[2], v[3], v[4], v[5]); c.drawPath(r, p); }
    private void mejilla(Canvas c, float x) { Path r = new Path(); r.moveTo(x - 8, 104); r.lineTo(x, 99); r.lineTo(x + 8, 104); r.lineTo(x + 8, 113); r.lineTo(x, 118); r.lineTo(x - 8, 113); r.close(); c.drawPath(r, p); }
    @Override protected void onDraw(Canvas c) {
        c.scale(getWidth() / 200f, getHeight() / 180f);
        for (int s = -1; s <= 1; s += 2) {      // las alas
            c.save(); c.rotate(-28 * s, 100 + 66 * s, 76);
            rellena(Color.WHITE); ovalo(c, 100 + 66 * s, 76, 33, 22); traza(5, Paint.Cap.BUTT); ovalo(c, 100 + 66 * s, 76, 33, 22);
            c.restore();
        }
        traza(6, Paint.Cap.ROUND); curva(c, 82, 50, 78, 28, 62, 24); curva(c, 118, 50, 122, 28, 138, 24);
        for (int x = 59; x <= 141; x += 82) { rellena(AMARILLO); c.drawCircle(x, 22, 9, p); traza(5, Paint.Cap.BUTT); c.drawCircle(x, 22, 9, p); }
        rellena(NEGRO); ovalo(c, 80, 164, 12, 9); ovalo(c, 120, 164, 12, 9);
        rellena(AMARILLO); ovalo(c, 100, 104, 62, 58);
        Path cuerpo = new Path(); cuerpo.addOval(38, 46, 162, 162, Path.Direction.CW);
        c.save(); c.clipPath(cuerpo); traza(12, Paint.Cap.BUTT); curva(c, 30, 129, 100, 151, 170, 129); curva(c, 30, 151, 100, 173, 170, 151); c.restore();
        traza(5, Paint.Cap.BUTT); ovalo(c, 100, 104, 62, 58);
        rellena(NARANJA); mejilla(c, 56); mejilla(c, 144);
        for (int x = 76; x <= 124; x += 48) { rellena(Color.WHITE); c.drawCircle(x, 86, 21, p); traza(4, Paint.Cap.BUTT); c.drawCircle(x, 86, 21, p); }
        rellena(NEGRO); c.drawCircle(79, 88, 14, p); c.drawCircle(121, 88, 14, p);
        rellena(Color.WHITE); c.drawCircle(84, 82, 5.5f, p); c.drawCircle(126, 82, 5.5f, p); c.drawCircle(75, 94, 2.8f, p); c.drawCircle(117, 94, 2.8f, p);
        traza(5, Paint.Cap.ROUND); curva(c, 87, 112, 100, 127, 113, 112);
    }
}
