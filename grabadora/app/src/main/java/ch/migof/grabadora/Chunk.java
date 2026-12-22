package ch.migof.grabadora;

import android.media.*;
import java.io.*;
import java.nio.ByteBuffer;
import java.nio.charset.StandardCharsets;

/** Un trozo de audio AAC (ADTS, 16 kHz mono) y su índice: cada línea dice «desde esta muestra, eran estas horas». */
final class Chunk {
    final long opened = android.os.SystemClock.elapsedRealtime();
    private final MediaCodec codec;
    private final FileOutputStream out;
    private final FileWriter idx;
    private final File part;
    private long samples = 0;

    Chunk(File dir, int seq) throws IOException {
        String n = String.format(java.util.Locale.ROOT, "%04d", seq);
        MediaFormat f = MediaFormat.createAudioFormat(MediaFormat.MIMETYPE_AUDIO_AAC, Vad.RATE, 1);
        f.setInteger(MediaFormat.KEY_AAC_PROFILE, MediaCodecInfo.CodecProfileLevel.AACObjectLC);
        f.setInteger(MediaFormat.KEY_BIT_RATE, 32000);
        f.setInteger(MediaFormat.KEY_MAX_INPUT_SIZE, 8192);
        codec = MediaCodec.createEncoderByType(MediaFormat.MIMETYPE_AUDIO_AAC);
        codec.configure(f, null, null, MediaCodec.CONFIGURE_FLAG_ENCODE);
        codec.start();
        part = new File(dir, n + ".part");
        out = new FileOutputStream(part);
        idx = new FileWriter(new File(dir, n + ".idx"));
    }
    void mark(long wall) throws IOException { idx.write(samples + " " + wall + "\n"); idx.flush(); }
    double seconds() { return samples / (double) Vad.RATE; }

    void add(short[] pcm) throws IOException { feed(pcm, false); drain(false); }

    private void feed(short[] pcm, boolean eos) throws IOException {
        for (int tries = 0; tries < 200; tries++) {
            int i = codec.dequeueInputBuffer(10000);
            if (i < 0) { drain(false); continue; }
            ByteBuffer b = codec.getInputBuffer(i);
            b.clear();
            b.order(java.nio.ByteOrder.nativeOrder());
            for (short s : pcm) b.putShort(s);
            codec.queueInputBuffer(i, 0, pcm.length * 2, samples * 1000000L / Vad.RATE, eos ? MediaCodec.BUFFER_FLAG_END_OF_STREAM : 0);
            samples += pcm.length;
            return;
        }
        throw new IOException("codec");
    }
    private void drain(boolean end) throws IOException {
        MediaCodec.BufferInfo bi = new MediaCodec.BufferInfo();
        for (int idle = 0; idle < 100; ) {
            int o = codec.dequeueOutputBuffer(bi, end ? 10000 : 0);
            if (o == MediaCodec.INFO_TRY_AGAIN_LATER) { if (!end) return; idle++; continue; }
            if (o < 0) continue;
            if (bi.size > 0 && (bi.flags & MediaCodec.BUFFER_FLAG_CODEC_CONFIG) == 0) {
                byte[] d = new byte[bi.size + 7];
                ByteBuffer b = codec.getOutputBuffer(o);
                b.position(bi.offset); b.get(d, 7, bi.size);
                adts(d);
                out.write(d);
            }
            codec.releaseOutputBuffer(o, false);
            if ((bi.flags & MediaCodec.BUFFER_FLAG_END_OF_STREAM) != 0) return;
        }
    }
    private static void adts(byte[] p) {   // AAC-LC, 16 kHz (índice 8), 1 canal
        int n = p.length;
        p[0] = (byte) 0xFF; p[1] = (byte) 0xF1; p[2] = (byte) ((1 << 6) | (8 << 2)); p[3] = (byte) ((1 << 6) | (n >> 11));
        p[4] = (byte) ((n & 0x7FF) >> 3); p[5] = (byte) (((n & 7) << 5) | 0x1F); p[6] = (byte) 0xFC;
    }
    void close() throws IOException {
        try { feed(new short[0], true); drain(true); }
        finally {
            try { codec.stop(); } catch (Exception ignored) {}
            codec.release();
            idx.close();
            out.getFD().sync();
            out.close();
            part.renameTo(new File(part.getPath().replace(".part", ".aac")));
        }
    }
}
