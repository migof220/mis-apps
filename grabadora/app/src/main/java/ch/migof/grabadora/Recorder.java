package ch.migof.grabadora;

import android.content.Context;
import android.media.*;
import android.os.SystemClock;
import android.util.Log;
import java.io.File;
import java.nio.charset.StandardCharsets;
import org.json.JSONObject;

/** Una sesión de micrófono: de cuando se posa la tablet a cuando se cierra la reunión. */
final class Recorder extends Thread {
    interface Listener { void mic(boolean on); void closed(String reason); void sealed(); }
    static final long PART_MS = 2 * 3600_000L;   // no es un tope: cada 2 h cierra lo grabado como una parte y sigue sin parar
    static final int CHUNK_S = 600;
    static final int PRE = 2000 / 30;              // 2 s guardados de antes de que empiece el ruido
    static final long IDLE_MS = 20 * 60_000L;     // con silencio, el trozo no espera más de 20 min para subirse
    private final Context ctx;
    private final Listener l;
    private volatile String stop = null;

    Recorder(Context c, Listener l) { super("rec"); ctx = c.getApplicationContext(); this.l = l; }
    void end(String reason) { stop = reason; }

    private File open() throws Exception {
        File d = new File(Store.root(ctx), java.util.UUID.randomUUID().toString());
        d.mkdirs();
        Store.write(new File(d, "start"), new JSONObject().put("start", System.currentTimeMillis()).toString().getBytes(StandardCharsets.UTF_8));
        return d;
    }

    @Override public void run() {
        android.os.Process.setThreadPriority(android.os.Process.THREAD_PRIORITY_URGENT_AUDIO);
        AudioRecord ar = null;
        Chunk ch = null;
        File dir = null;
        int seq = 0;
        String why = "error";
        long wall = System.currentTimeMillis();
        try {
            int min = AudioRecord.getMinBufferSize(Vad.RATE, AudioFormat.CHANNEL_IN_MONO, AudioFormat.ENCODING_PCM_16BIT);
            ar = new AudioRecord(MediaRecorder.AudioSource.VOICE_RECOGNITION, Vad.RATE, AudioFormat.CHANNEL_IN_MONO, AudioFormat.ENCODING_PCM_16BIT, Math.max(min, Vad.RATE * 2 * 4));
            if (ar.getState() != AudioRecord.STATE_INITIALIZED) throw new IllegalStateException("mic");
            ar.startRecording();
            if (ar.getRecordingState() != AudioRecord.RECORDSTATE_RECORDING) throw new IllegalStateException("mic");
            l.mic(true);
            // el micrófono escucha siempre; solo se guarda cuando hay ruido, desde 2 s antes hasta 5 s después
            Vad vad = new Vad();
            dir = open();
            long t0 = SystemClock.elapsedRealtime();
            short[][] ring = new short[PRE][Vad.FRAME];
            int held = 0, at = 0, begin = 0, k = 0;
            boolean on = false;
            while (stop == null) {
                short[] f = ring[at];
                for (int n = 0; n < f.length; ) {
                    int r = ar.read(f, n, f.length - n);
                    if (r <= 0) throw new IllegalStateException("read " + r);
                    n += r;
                }
                at = (at + 1) % PRE;
                held = Math.min(held + 1, PRE);
                wall = System.currentTimeMillis();
                boolean v = vad.feed(f);
                if (v || begin < PRE) {                          // el primer par de segundos siempre: así ninguna sesión queda sin audio
                    if (begin < PRE) begin++;
                    if (ch == null) { ch = new Chunk(dir, seq++); on = false; }
                    if (!on || k >= 2000) { ch.mark(wall - 30L * held); k = 0; }   // la hora, al reanudar y cada minuto
                    on = true;
                    for (; held > 0; held--, k++) ch.add(ring[(at - held + PRE) % PRE]);
                } else on = false;
                if (ch != null && (ch.seconds() > (v ? CHUNK_S + 60 : CHUNK_S) || !v && begin >= PRE && SystemClock.elapsedRealtime() - ch.opened > IDLE_MS)) {
                    Chunk c = ch; ch = null; c.close(); l.sealed();
                }
                if (SystemClock.elapsedRealtime() - t0 > (v ? PART_MS + 60_000 : PART_MS)) {     // espera a un silencio, un minuto como mucho
                    if (ch != null) { Chunk c = ch; ch = null; c.close(); }
                    Store.end(dir, wall, "sigue");
                    dir = open(); seq = 0; begin = 0; t0 = SystemClock.elapsedRealtime();
                    l.sealed();
                }
            }
            why = stop;
        } catch (Throwable e) {
            Log.e("grab", "rec", e);
        } finally {
            if (ar != null) { try { ar.stop(); } catch (Exception ignored) {} ar.release(); }
            l.mic(false);
            try { if (ch != null) ch.close(); } catch (Throwable e) { Log.e("grab", "close", e); }
            try { if (dir != null) Store.end(dir, wall, why); } catch (Exception e) { Log.e("grab", "end", e); }
            l.sealed();
            l.closed(why);
        }
    }
}
