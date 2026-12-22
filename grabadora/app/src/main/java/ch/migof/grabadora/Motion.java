package ch.migof.grabadora;

/** Decide por el acelerómetro si la tablet está posada boca arriba, en la mano o boca abajo. Java puro. */
final class Motion {
    static final int NONE = 0, REST = 1, LIFT = 2, DOWN = 3;
    private static final long REST_MS = 3000, LIFT_MS = 5000, DOWN_MS = 1000;
    private double gx, gy, gz, dev;
    private long last = 0, rest = 0, away = 0, down = 0, walk = 0;
    private boolean init = false;
    int state = LIFT;

    /** se la están llevando, en cualquier postura */
    boolean walking() { return walk >= LIFT_MS; }

    /** devuelve el estado nuevo si acaba de cambiar; si no, NONE */
    int feed(long t, double x, double y, double z) {
        if (!init) { gx = x; gy = y; gz = z; init = true; last = t; }
        long dt = Math.max(0, Math.min(500, t - last)); last = t;
        double k = 1 - Math.exp(-dt / 400.0);
        double d = Math.sqrt((x - gx) * (x - gx) + (y - gy) * (y - gy) + (z - gz) * (z - gz));
        gx += k * (x - gx); gy += k * (y - gy); gz += k * (z - gz); dev += k * (d - dev);
        boolean flat = gz > 9.0;
        rest = flat && dev < 0.35 ? rest + dt : 0;
        away = !flat || dev > 0.7 ? away + dt : Math.max(0, away - 2 * dt);
        walk = dev > 0.7 ? walk + dt : Math.max(0, walk - 2 * dt);
        down = gz < -8.5 ? down + dt : 0;
        int s = state;
        if (down >= DOWN_MS) s = DOWN;
        else if (state != REST && rest >= REST_MS) { s = REST; away = 0; }
        else if (state == REST && away >= LIFT_MS) s = LIFT;
        else if (state == DOWN && down == 0 && gz > -5) s = LIFT;
        if (s == state) return NONE;
        state = s;
        return s;
    }
}
