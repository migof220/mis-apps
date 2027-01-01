package ch.migof.grabadora;

/** Dónde está el sol en un sitio y qué luna hay. Se calcula aquí: así las fotos pegan con la hora también sin conexión. */
final class Sol {
    enum Momento { AMANECER, DIA, ATARDECER, NOCHE }
    /** altura del sol sobre el horizonte, en grados, con un error de medio grado como mucho */
    static double altura(long t, double lat, double lon) {
        double d = t / 86400_000.0 + 2440587.5 - 2451545, g = Math.toRadians(357.529 + 0.98560028 * d), q = 280.459 + 0.98564736 * d;
        double l = Math.toRadians(q + 1.915 * Math.sin(g) + 0.020 * Math.sin(2 * g)), e = Math.toRadians(23.439 - 0.00000036 * d);
        double ra = Math.atan2(Math.cos(e) * Math.sin(l), Math.cos(l)), de = Math.asin(Math.sin(e) * Math.sin(l));
        double h = Math.toRadians((18.697374558 + 24.06570982441908 * d) * 15 + lon) - ra, f = Math.toRadians(lat);
        return Math.toDegrees(Math.asin(Math.sin(f) * Math.sin(de) + Math.cos(f) * Math.cos(de) * Math.cos(h)));
    }
    /** con el sol entre 6 grados por debajo y 6 por encima del horizonte, amanece o atardece según suba o baje */
    static Momento momento(long t, double lat, double lon) {
        double a = altura(t, lat, lon);
        return a > 6 ? Momento.DIA : a < -6 ? Momento.NOCHE : altura(t + 600_000, lat, lon) > a ? Momento.AMANECER : Momento.ATARDECER;
    }
    /** luna llena o casi: a menos de dos días de estarlo */
    static boolean llena(long t) {
        final double MES = 29.530588853;
        double e = (t / 86400_000.0 - 10962.7597) % MES;      // desde la luna nueva del 6 de enero de 2000
        return Math.abs(e - MES / 2) < 2;
    }
}
