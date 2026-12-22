package ch.migof.grabadora;

import android.content.Context;
import android.media.*;
import android.os.SystemClock;
import android.util.Log;
import java.io.File;
import java.nio.charset.StandardCharsets;
import java.util.ArrayDeque;
import org.json.JSONObject;

/** Una sesión de micrófono: de cuando se posa la tablet a cuando se cierra la reunión. */
final class Recorder extends Thread {
    interface Listener { void mic(boolean on); void closed(String reason); void sealed(); }
    static final long MAX_MS = 12 * 3600_000L, QUIET_MS = 90 * 60_000L, CHUNK_WALL = 15 * 60_000L;
    static final int CHUNK_S = 600, PRE = 2500 / 30;
    private final Context ctx;
    private final Listener l;
    private volatile String stop = null;

    Recorder(Context c, Listener l) { super("rec"); ctx = c.getApplicationContext(); this.l = l; }
    void end(String reason) { stop = reason; }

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
            Vad vad = new Vad();
            ArrayDeque<short[]> pre = new ArrayDeque<>();
            long t0 = SystemClock.elapsedRealtime(), lastVoice = t0;
            boolean was = false;
            while (stop == null) {
                short[] f = new short[Vad.FRAME];
                for (int n = 0; n < f.length; ) {
                    int r = ar.read(f, n, f.length - n);
                    if (r <= 0) throw new IllegalStateException("read " + r);
                    n += r;
                }
                long now = SystemClock.elapsedRealtime();
                wall = System.currentTimeMillis();
                boolean v = vad.feed(f);
                if (v) {
                    lastVoice = now;
                    if (dir == null) {
                        dir = new File(Store.root(ctx), java.util.UUID.randomUUID().toString());
                        dir.mkdirs();
                        Store.write(new File(dir, "start"), new JSONObject().put("start", wall - (pre.size() + 1) * 30L).toString().getBytes(StandardCharsets.UTF_8));
                    }
                    if (ch == null) { ch = new Chunk(dir, seq++); was = false; }
                    if (!was) {
                        ch.mark(wall - (pre.size() + 1) * 30L);
                        while (!pre.isEmpty()) ch.add(pre.poll());
                    }
                    ch.add(f);
                } else { pre.add(f); if (pre.size() > PRE) pre.poll(); }
                // corta en una pausa si puede; si no, a los 11 minutos
                if (ch != null && ((!v && (ch.seconds() > CHUNK_S || now - ch.opened > CHUNK_WALL)) || ch.seconds() > CHUNK_S + 60)) {
                    Chunk c = ch; ch = null; c.close(); l.sealed();
                    if (v) was = false;
                }
                was = v && ch != null;
                if (now - t0 > MAX_MS) stop = "12h";
                else if (now - lastVoice > QUIET_MS) stop = "silencio";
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
