package ch.migof.grabadora;

import android.content.*;
import java.io.*;
import java.net.*;
import java.nio.ByteBuffer;
import java.nio.charset.StandardCharsets;
import java.util.Arrays;
import org.json.*;

/** Sube lo pendiente. Un archivo solo se borra de la tablet cuando el servidor confirma que lo tiene. */
final class Net {
    private static final String URL_ = "https://ywrysnfdytaavzflxjxj.supabase.co/functions/v1/grabadora?a=";
    static volatile String last = "";
    static SharedPreferences prefs(Context c) { return c.getSharedPreferences("grab", 0); }
    static String token(Context c) { return prefs(c).getString("token", null); }

    private static int code;
    private static synchronized String post(String a, String token, byte[] head, File body, String type) throws IOException {
        HttpURLConnection u = (HttpURLConnection) new URL(URL_ + a).openConnection();
        u.setConnectTimeout(20000); u.setReadTimeout(120000);
        u.setRequestMethod("POST"); u.setDoOutput(true);
        u.setRequestProperty("Content-Type", type);
        if (token != null) u.setRequestProperty("x-grab-token", token);
        u.setFixedLengthStreamingMode(head.length + (body == null ? 0 : body.length()));
        try (OutputStream o = u.getOutputStream()) {
            o.write(head);
            if (body != null) try (FileInputStream i = new FileInputStream(body)) { byte[] b = new byte[16384]; for (int n; (n = i.read(b)) > 0; ) o.write(b, 0, n); }
        }
        code = u.getResponseCode();
        InputStream i = code < 400 ? u.getInputStream() : u.getErrorStream();
        ByteArrayOutputStream r = new ByteArrayOutputStream();
        if (i != null) { byte[] b = new byte[4096]; for (int n; (n = i.read(b)) > 0; ) r.write(b, 0, n); i.close(); }
        return r.toString("UTF-8");
    }

    static synchronized boolean pair(Context c, String k) throws Exception {
        String r = post("pair", null, new JSONObject().put("code", k).toString().getBytes(StandardCharsets.UTF_8), null, "application/json");
        if (code == 403) return false;
        if (code != 200) throw new IOException("" + code);
        prefs(c).edit().putString("token", new JSONObject(r).getString("token")).commit();
        return true;
    }

    /** true = no queda nada por subir */
    static synchronized boolean flush(Context c) {
        String tk = token(c);
        if (tk == null) return true;
        File[] ds = Store.root(c).listFiles(File::isDirectory);
        if (ds == null) return true;
        try {
            for (File d : ds) {
                File st = new File(d, "start"), en = new File(d, "end");
                if (!st.exists()) continue;
                long start = new JSONObject(Store.text(st)).getLong("start");
                boolean closed = en.exists();
                File[] fs = d.listFiles((x, n) -> n.endsWith(".aac"));
                if (fs == null) continue;
                Arrays.sort(fs);
                for (File f : fs) {
                    String n = f.getName().substring(0, 4);
                    File ix = new File(d, n + ".idx");
                    JSONArray idx = new JSONArray();
                    if (ix.exists()) for (String s : Store.text(ix).split("\n")) {
                        String[] p = s.trim().split(" ");
                        if (p.length == 2) idx.put(new JSONArray().put(Long.parseLong(p[0])).put(Long.parseLong(p[1])));
                    }
                    byte[] m = new JSONObject().put("id", d.getName()).put("start", start).put("seq", Integer.parseInt(n)).put("idx", idx).toString().getBytes(StandardCharsets.UTF_8);
                    byte[] head = ByteBuffer.allocate(4 + m.length).putInt(m.length).put(m).array();
                    post("chunk", tk, head, f, "application/octet-stream");
                    if (code != 200) { last = "error " + code; return false; }
                    Store.write(new File(d, "sent"), n.getBytes(StandardCharsets.UTF_8));
                    f.delete(); ix.delete();
                }
                if (closed) {
                    JSONObject e = new JSONObject(Store.text(en)).put("id", d.getName()).put("start", start);
                    post("end", tk, e.toString().getBytes(StandardCharsets.UTF_8), null, "application/json");
                    if (code != 200) { last = "error " + code; return false; }
                    File[] all = d.listFiles();
                    if (all != null) for (File f : all) f.delete();
                    d.delete();
                }
            }
            last = "al día " + new java.text.SimpleDateFormat("HH:mm", java.util.Locale.ROOT).format(new java.util.Date());
            return true;
        } catch (Exception e) {
            last = "sin conexión";
            android.util.Log.w("grab", "flush", e);
            return false;
        }
    }
}
