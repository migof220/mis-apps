package ch.migof.grabadora;

/** Detecta voz por nivel sobre el ruido de fondo. Java puro, para poder probarlo fuera de la tablet.
 *  Prefiere grabar de más: el transcriptor vuelve a filtrar después. */
final class Vad {
    static final int RATE = 16000, FRAME = 480;                    // 30 ms
    private static final double MARGIN = 6, ABS_MIN = -66;         // dB
    private static final int HANG = 4000 / 30, BUCKET = 1000 / 30, NB = 20;
    private final double[] mins = new double[NB];
    private int bi = 0, bn = 0, hang = 0, hist = 0;
    private double cur = 0, px = 0, py = 0, sm = 0;
    private int warm = 0;
    double level = -90, floor = -90;

    Vad() { java.util.Arrays.fill(mins, 0); }

    /** true mientras haya que guardar audio */
    boolean feed(short[] f) {
        double e = 0;
        for (short v : f) { double x = v / 32768.0, y = x - px + 0.96 * py; px = x; py = y; e += y * y; }
        level = 10 * Math.log10(e / f.length + 1e-10);
        if (warm < 10) { warm++; sm = level; return false; }   // deja asentarse el micrófono
        sm += 0.35 * (level - sm);
        cur = bn == 0 ? sm : Math.min(cur, sm);
        if (++bn >= BUCKET) { mins[bi] = cur; bi = (bi + 1) % NB; bn = 0; }
        double m = bn > 5 ? cur : 0;
        for (double v : mins) m = Math.min(m, v);
        floor = m;
        boolean on = level > floor + MARGIN && level > ABS_MIN;
        hist = ((hist << 1) | (on ? 1 : 0)) & 0x3FF;
        if (Integer.bitCount(hist) >= 3) hang = HANG; else if (hang > 0) hang--;
        return hang > 0;
    }
}
