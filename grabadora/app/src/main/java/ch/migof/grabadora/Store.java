package ch.migof.grabadora;

import android.content.Context;
import java.io.*;
import java.nio.charset.StandardCharsets;
import org.json.JSONObject;

/** Cola en disco: rec/<reunión>/{start, 0000.aac, 0000.idx, end}. Lo que está a medias acaba en .part */
final class Store {
    static File root(Context c) { File f = new File(c.getFilesDir(), "rec"); f.mkdirs(); return f; }

    static void write(File f, byte[] b) throws IOException {
        File t = new File(f.getPath() + ".tmp");
        try (FileOutputStream o = new FileOutputStream(t)) { o.write(b); o.getFD().sync(); }
        if (!t.renameTo(f)) throw new IOException("rename " + f);
    }
    static String text(File f) throws IOException { return new String(bytes(f), StandardCharsets.UTF_8); }
    static byte[] bytes(File f) throws IOException {
        byte[] b = new byte[(int) f.length()];
        try (DataInputStream i = new DataInputStream(new FileInputStream(f))) { i.readFully(b); }
        return b;
    }

    static void end(File dir, long when, String reason) throws Exception {
        int n = 0;
        File[] fs = dir.listFiles();
        if (fs != null) for (File f : fs) if (f.getName().endsWith(".aac")) n = Math.max(n, Integer.parseInt(f.getName().substring(0, 4)) + 1);
        File sent = new File(dir, "sent");           // trozos ya subidos y borrados
        if (sent.exists()) n = Math.max(n, Integer.parseInt(text(sent).trim()) + 1);
        write(new File(dir, "end"), new JSONObject().put("end", when).put("chunks", n).put("reason", reason).toString().getBytes(StandardCharsets.UTF_8));
    }

    /** al arrancar: si se apagó a mitad de una reunión, rescata lo grabado y la cierra */
    private static boolean done = false;
    static synchronized void recover(Context c) {
        if (done) return;      // una vez por proceso: no tocar una grabación en marcha
        done = true;
        File[] ds = root(c).listFiles(File::isDirectory);
        if (ds == null) return;
        for (File d : ds) try {
            if (new File(d, "end").exists()) continue;
            long last = 0;
            File[] fs = d.listFiles();
            if (fs != null) for (File f : fs) {
                last = Math.max(last, f.lastModified());
                if (f.getName().endsWith(".part")) f.renameTo(new File(d, f.getName().replace(".part", ".aac")));
            }
            if (last == 0) last = System.currentTimeMillis();
            end(d, last, "apagada");
        } catch (Exception e) { android.util.Log.w("grab", "recover", e); }
    }

    static int pending(Context c) {
        int n = 0;
        File[] ds = root(c).listFiles(File::isDirectory);
        if (ds != null) for (File d : ds) { File[] fs = d.listFiles(); if (fs != null) for (File f : fs) if (f.getName().endsWith(".aac")) n++; }
        return n;
    }
}
