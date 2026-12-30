#!/usr/bin/env python3
"""Transcribe en local las reuniones de la Grabadora (Parakeet v3, 25 idiomas europeos; sin servicios externos).

  GRAB_TICKET=... python3 transcribir.py lista            qué hay pendiente
  GRAB_TICKET=... python3 transcribir.py una <id>         baja, transcribe, guarda las líneas y deja el texto en txt/<id>.txt;
                                                          si no sale ninguna frase, borra la grabación
  GRAB_TICKET=... python3 transcribir.py borrar <id>       borra una ya transcrita sin ninguna frase
  GRAB_TICKET=... python3 transcribir.py aligerar [<id>]   cambia los audios ya transcritos por una copia ligera, solo con las partes con voz
  GRAB_TICKET=... python3 transcribir.py purgar           borra los audios de hace más de 15 días ya transcritos (y los más antiguos si pasan de 800 MB)

El pase (GRAB_TICKET) es temporal: se crea con SQL en public.grab_tickets, guardando sha256('worker:'||pase).
"""
import json, os, re, subprocess, sys, tarfile, time, urllib.request
from datetime import datetime
from zoneinfo import ZoneInfo

API = 'https://ywrysnfdytaavzflxjxj.supabase.co/functions/v1/grabadora?a='
REL = 'https://github.com/k2-fsa/sherpa-onnx/releases/download/'
H = os.path.expanduser(os.environ.get('GRAB_DIR', '~/grabadora-datos'))
M = H + '/modelos'
ASR = M + '/sherpa-onnx-nemo-parakeet-tdt-0.6b-v3-int8'
EMB = '3dspeaker_speech_campplus_sv_en_voxceleb_16k.onnx'
SR = 16000
TZ = ZoneInfo('Europe/Zurich')

def api(a, body, raw=False):
    for i in range(4):
        try:
            r = urllib.request.Request(API + a, body if isinstance(body, bytes) else json.dumps(body).encode(), {'Content-Type': 'application/json', 'x-grab-ticket': os.environ['GRAB_TICKET']})
            with urllib.request.urlopen(r, timeout=180) as x:
                b = x.read()
            return b if raw else json.loads(b)
        except urllib.error.HTTPError as e:
            if e.code < 500 or i == 3: raise SystemExit(f'{a}: HTTP {e.code} {e.read()[:200]}')
        except OSError:
            if i == 3: raise
        time.sleep(3 * (i + 1))

def models():
    os.makedirs(M, exist_ok=True)
    def get(url, dst):
        if not os.path.exists(dst):
            subprocess.run(['curl', '-fsSL', '--retry', '3', '-o', dst + '.tmp', url], check=True); os.rename(dst + '.tmp', dst)
    get(REL + 'asr-models/silero_vad.onnx', M + '/silero_vad.onnx')
    get(REL + 'speaker-recongition-models/' + EMB, M + '/' + EMB)
    if not os.path.exists(ASR + '/tokens.txt'):
        t = M + '/asr.tar.bz2'
        get(REL + 'asr-models/' + os.path.basename(ASR) + '.tar.bz2', t)
        with tarfile.open(t) as f: f.extractall(M, filter='data')
        os.remove(t)

def pcm(path):
    import numpy as np
    b = subprocess.run(['ffmpeg', '-v', 'error', '-i', path, '-ac', '1', '-ar', str(SR), '-f', 's16le', '-'], check=True, capture_output=True).stdout
    return np.frombuffer(b, '<i2').astype('float32') / 32768

class Voices:
    """agrupa las voces por parecido; orientativo, falla más con gente lejos o hablando a la vez"""
    def __init__(s, sx):
        s.e = sx.SpeakerEmbeddingExtractor(sx.SpeakerEmbeddingExtractorConfig(model=M + '/' + EMB, num_threads=2)); s.c = []
    def who(s, x):
        import numpy as np
        if len(x) < 1.2 * SR: return None
        st = s.e.create_stream(); st.accept_waveform(SR, x); st.input_finished()
        v = np.array(s.e.compute(st)); v /= np.linalg.norm(v) + 1e-9
        sims = [float(c @ v / np.linalg.norm(c)) for c in s.c]
        if sims and max(sims) > 0.45: k = sims.index(max(sims)); s.c[k] = s.c[k] + v
        elif len(x) < 2.5 * SR and s.c: return None        # muy corto para abrir una voz nueva
        else: s.c.append(v); k = len(s.c) - 1
        return f'Persona {k + 1}'

def seguidas(mt):
    """una grabación larga llega en partes de 2 h: si esta es la continuación de la última transcrita, las voces conservan su número"""
    import numpy as np
    try: v = np.load(H + '/voces.npz')
    except OSError: return []
    hueco = datetime.fromisoformat(mt['started_at']) - datetime.fromisoformat(str(v['fin']))
    return list(v['c']) if v['sigue'] and abs(hueco.total_seconds()) < 10 else []

def listen(rec, y, off=0, depth=0):
    """Transcribe y revisa los huecos: si en un mismo tramo cambia el idioma, el modelo puede saltarse el segundo."""
    st = rec.create_stream(); st.accept_waveform(SR, y); rec.decode_stream(st)
    r = st.result; txt = r.text.strip()
    if not txt:
        # a veces devuelve vacío un tramo largo con voz: lo parte por el punto más silencioso y reintenta
        if len(y) < 3 * SR or depth >= 3: return []
        import numpy as np
        lo, hi = len(y) // 4, 3 * len(y) // 4; w = SR // 5
        e = [float(np.sum(y[i:i + w] ** 2)) for i in range(lo, hi - w, w // 2)]
        c = lo + e.index(min(e)) * (w // 2) + w // 2
        return listen(rec, y[:c], off, depth + 1) + listen(rec, y[c:], off + c, depth + 1)
    ts = [int(t * SR) for t in r.timestamps]; G = int(1.3 * SR)
    # corta el tramo donde pasan más de 1,3 s sin palabras
    cuts = [0] + [i + 1 for i in range(len(ts) - 1) if ts[i + 1] - ts[i] > G] + [len(ts)]
    out = []; pos = 0
    for a, b in zip(cuts, cuts[1:]):
        if ts[a] - pos > G and depth < 4: out += listen(rec, y[pos:ts[a]], off + pos, depth + 1)
        end = min(len(y), ts[b - 1] + SR // 2)
        ws = []        # [palabra, muestra en que empieza]
        for k, p in zip(r.tokens[a:b], ts[a:b]):
            for j, x in enumerate(k.replace('\u2581', ' ').split(' ')):
                if j and ws and ws[-1][0]: ws.append(['', p])
                if x:
                    if not ws: ws.append(['', p])
                    if not ws[-1][0]: ws[-1][1] = p
                    ws[-1][0] += x
        ws = [q for q in ws if q[0]]; t = ' '.join(q[0] for q in ws)
        if re.search(r'\w', t): out.append((off + max(0, ts[a] - SR // 10), off + end, t, [off + q[1] for q in ws]))
        pos = end
    if len(y) - pos > G and depth < 4: out += listen(rec, y[pos:], off + pos, depth + 1)
    return out

def one(mid):
    import numpy as np, sherpa_onnx as sx
    mt = next((m for m in api('list', {}) if m['id'] == mid), None)
    if not mt: raise SystemExit('esa reunión no está pendiente')
    cs = sorted(mt['grab_chunks'], key=lambda c: c['seq'])
    if [c['seq'] for c in cs] != list(range(mt['chunks'])): raise SystemExit(f"faltan trozos: {[c['seq'] for c in cs]} de {mt['chunks']}")
    models()
    rec = sx.OfflineRecognizer.from_transducer(encoder=ASR + '/encoder.int8.onnx', decoder=ASR + '/decoder.int8.onnx', joiner=ASR + '/joiner.int8.onnx', tokens=ASR + '/tokens.txt', num_threads=2, model_type='nemo_transducer')
    voz = Voices(sx); voz.c = seguidas(mt); lines = []; t0 = time.time(); total = 0
    d = f'{H}/audio/{mid}'; os.makedirs(d, exist_ok=True)
    for c in cs:
        f = f"{d}/{c['seq']:04d}.aac"
        b = api('get', {'id': mid, 'seq': c['seq']}, raw=True)
        if len(b) != c['bytes']: raise SystemExit(f"trozo {c['seq']} incompleto")
        open(f, 'wb').write(b)
        if not b: continue
        x = pcm(f); total += len(x) / SR
        idx = c['idx'] or [[0, int(datetime.fromisoformat(mt['started_at']).timestamp() * 1000)]]
        def wall(s):
            k = max((i for i, p in enumerate(idx) if p[0] <= s), default=0)
            return int(idx[k][1] + (s - idx[k][0]) * 1000 / SR)
        # sube el volumen de lo que se oye lejos, por ventanas
        w = SR * 5; g = np.ones(len(x), 'float32')
        for i in range(0, len(x), w):
            p = np.percentile(np.abs(x[i:i + w]), 99) + 1e-6; g[i:i + w] = min(12, max(1, 0.35 / p))
        x = np.clip(x * np.convolve(np.pad(g, SR // 4, 'edge'), np.ones(SR // 2 + 1, 'float32') / (SR // 2 + 1), 'valid')[:len(x)], -1, 1).astype('float32')
        cfg = sx.VadModelConfig(); cfg.silero_vad.model = M + '/silero_vad.onnx'; cfg.silero_vad.threshold = 0.4
        cfg.silero_vad.min_silence_duration = 0.45; cfg.silero_vad.min_speech_duration = 0.2; cfg.silero_vad.max_speech_duration = 18; cfg.sample_rate = SR
        vad = sx.VoiceActivityDetector(cfg, buffer_size_in_seconds=60)
        def take():
            while not vad.empty():
                s = vad.front.start; y = np.array(vad.front.samples, 'float32'); vad.pop()
                a = max(0, s - SR // 5); y = x[a:min(len(x), s + len(y) + SR // 5)]
                for q, z, txt, ws in listen(rec, y):
                    t = wall(max(s, a + q)); lines.append({'t': t, 's': voz.who(y[q:z]), 'x': txt, 'd': (z - q) * 1000 // SR, 'w': [max(0, wall(a + p) - t) for p in ws]})
        for i in range(0, len(x) - 511, 512):
            vad.accept_waveform(x[i:i + 512]); take()
        vad.flush(); take()
        print(f"trozo {c['seq'] + 1}/{len(cs)} · {total / 60:.0f} min de audio · {time.time() - t0:.0f} s", flush=True)
    np.savez(H + '/voces.npz', fin=mt['ended_at'], sigue=mt['end_reason'] == 'sigue', c=np.array(voz.c))
    r = api('lines', {'id': mid, 'lines': lines})
    assert r['count'] == len(lines)
    if not lines:       # Miguel: lo que no se consigue transcribir se borra directamente
        api('drop', {'id': mid})
        print(f'OK sin texto: grabación borrada ({total / 60:.1f} min de audio)')
        return
    os.makedirs(H + '/txt', exist_ok=True); out = f'{H}/txt/{mid}.txt'; prev = None
    with open(out, 'w') as f:
        for l in lines:
            if prev and l['t'] - prev > 10 * 60000: f.write(f"--- pausa de {(l['t'] - prev) // 60000} min ---\n")
            prev = l['t']
            f.write(f"[{datetime.fromtimestamp(l['t'] / 1000, TZ):%H:%M:%S}] {l['s'] or '?'}: {l['x']}\n")
    print(f'OK {len(lines)} frases, {len(voz.c)} voces, {total / 60:.1f} min de audio -> {out}')

def tramos(idx, n, voz):
    """voz: [desde, hasta] en hora (ms), en orden. Devuelve los tramos que se guardan: [muestra desde, muestra hasta, hora]"""
    out = []
    for i, (s0, w0) in enumerate(idx):
        s1 = min(n, idx[i + 1][0]) if i + 1 < len(idx) else n
        for a, b in voz:
            x = max(s0, s0 + round((a - w0) * SR / 1000)); y = min(s1, s0 + round((b - w0) * SR / 1000))
            if y <= x: continue
            w = w0 + (x - s0) * 1000 / SR
            if out and out[-1][1] >= x and abs(out[-1][2] + (x - out[-1][0]) * 1000 / SR - w) < 40: out[-1][1] = max(out[-1][1], y)
            else: out.append([x, y, w])
    return out

def aligerar(solo=None):
    """Copia ligera: solo las frases, con 1 s antes y 1,2 s después, en Opus. El original se borra al guardarla."""
    import struct
    tot = [0, 0, 0]
    for m in api('heavy', {}):
        if solo and m['id'] != solo: continue
        voz = []
        for t, d in sorted(api('voz', {'id': m['id']})):
            a, b = t - 1000, t + d + 1200
            if voz and a - voz[-1][1] < 2000: voz[-1][1] = max(voz[-1][1], b)
            else: voz.append([a, b])
        if not voz: print(m['id'], 'sin frases: no se toca'); continue
        for c in sorted(m['grab_chunks'], key=lambda c: c['seq']):
            f = f"{H}/audio/{m['id']}/{c['seq']:04d}.aac"; os.makedirs(os.path.dirname(f), exist_ok=True)
            if not os.path.exists(f) or os.path.getsize(f) != c['bytes']:
                b = api('get', {'id': m['id'], 'seq': c['seq']}, raw=True)
                if len(b) != c['bytes']: raise SystemExit(f"trozo {c['seq']} incompleto")
                open(f, 'wb').write(b)
            x = (pcm(f) * 32768).astype('<i2') if c['bytes'] else []
            idx = c['idx'] or [[0, int(datetime.fromisoformat(m['started_at']).timestamp() * 1000)]]
            T = tramos(idx, len(x), voz); nuevo = []; o = b''; k = 0
            for a, b, w in T: nuevo.append([k, round(w)]); k += b - a
            if k:
                y = b''.join(x[a:b].tobytes() for a, b, _ in T)
                o = subprocess.run(['ffmpeg', '-v', 'error', '-f', 's16le', '-ar', str(SR), '-ac', '1', '-i', '-', '-c:a', 'libopus', '-b:a', '16k', '-application', 'voip', '-frame_duration', '60', '-f', 'ogg', '-'], input=y, check=True, capture_output=True).stdout
                g = f + '.ogg'; open(g, 'wb').write(o); n = len(pcm(g)); os.remove(g)
                if abs(n - k) > SR // 10: raise SystemExit(f"trozo {c['seq']}: la copia dura {n / SR:.2f} s y debería durar {k / SR:.2f} s; no se toca nada")
            j = json.dumps({'id': m['id'], 'seq': c['seq'], 'old': c['bytes'], 'idx': nuevo}).encode()
            api('light', struct.pack('>I', len(j)) + j + o); os.remove(f)
            tot[0] += 1; tot[1] += c['bytes']; tot[2] += len(o)
        print(f"{m['id']} · {len(m['grab_chunks'])} trozos · van {tot[1] / 1e6:.0f} MB -> {tot[2] / 1e6:.1f} MB", flush=True)
    print(f'OK aligerados {tot[0]} trozos: {tot[1] / 1e6:.0f} MB -> {tot[2] / 1e6:.1f} MB')

if __name__ == '__main__':
    c = sys.argv[1] if len(sys.argv) > 1 else ''
    if c == 'lista':
        for m in api('list', {}):
            a, b = (datetime.fromisoformat(m[k]).astimezone(TZ) for k in ('started_at', 'ended_at'))
            print(m['id'], f'{a:%Y-%m-%d %H:%M}-{b:%H:%M}', m['status'], f"{m['chunks']} trozos, {sum(x['bytes'] for x in m['grab_chunks']) / 1e6:.1f} MB")
    elif c == 'una' and re.fullmatch(r'[0-9a-f-]{36}', sys.argv[2]): one(sys.argv[2])
    elif c == 'borrar' and re.fullmatch(r'[0-9a-f-]{36}', sys.argv[2]): print(api('drop', {'id': sys.argv[2]}))
    elif c == 'aligerar': aligerar(sys.argv[2] if len(sys.argv) > 2 else None)
    elif c == 'purgar': print(api('purge', {}))
    else: print(__doc__)
