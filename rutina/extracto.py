#!/usr/bin/env python3
"""Pasa un extracto del banco (PDF, foto o escaneo) al apartado Gastos, con el sitio exacto de cada movimiento para poder resaltarlo.

  python3 extracto.py leer <archivo>              escribe todas las líneas de texto numeradas: «3.12| texto» = página 3, línea 12
  python3 extracto.py probar <archivo> <movs>     comprueba movs.json y crea prueba/pN.png con los movimientos resaltados, para mirarlos
  GAS_TICKET=... python3 extracto.py subir <archivo> <movs>    comprueba, sube las páginas y guarda los movimientos
  GAS_TICKET=... python3 extracto.py borrar <slug>             quita un extracto subido por error, solo si no tiene movimientos guardados

movs.json: {"slug":"2026-12-ubs-casa","n":"Extracto_UBS_2026-12.pdf","u":"<id del archivo en Drive>","c":"P"|"C",
  "ini":saldo inicial,"fin":saldo final,
  "movs":[{"f":"2026-12-05","d":"Migros","t":"casa-comida","v":-45.20,"l":["2.14","2.15"],"nota":"…","q":"…"}]}
l = líneas donde está el movimiento (de «leer»). Si el archivo no tiene texto: "y":[página, arriba, abajo] con alturas de 0 a 1.
"ya":1 en un movimiento = ya estaba guardado de otro extracto: cuenta para cuadrar, pero no se guarda.
El pase (GAS_TICKET) es temporal: se crea con SQL en public.grab_tickets, kind 'gastos', guardando sha256('gastos:'||pase).
"""
import hashlib, io, json, os, re, sys, time, urllib.error, urllib.request
from decimal import Decimal
import pymupdf
from PIL import Image, ImageDraw

API = 'https://ywrysnfdytaavzflxjxj.supabase.co/functions/v1/gastos?'

def abre(f):
    d = pymupdf.open(f)
    if d.needs_pass and not d.authenticate(os.environ.get('PDF_PASS', '')): raise SystemExit('El PDF tiene contraseña (PDF_PASS)')
    return d if d.is_pdf else pymupdf.open('pdf', d.convert_to_pdf())

def lineas(pg):
    """agrupa las palabras que están a la misma altura, de izquierda a derecha. Devuelve [(arriba, abajo, texto)] con alturas de 0 a 1"""
    R, H, L = pg.rect, pg.rect.height, []
    W = []
    for w in pg.get_text('words'):
        r = pymupdf.Rect(w[:4]) * pg.rotation_matrix; W.append((r.y0, r.y1, r.x0, w[4]))
    for y0, y1, x, t in sorted(W, key=lambda w: (w[0] + w[1]) / 2):
        c = (y0 + y1) / 2
        if L and abs(c - L[-1]['c']) < 0.45 * min(y1 - y0, L[-1]['h']): l = L[-1]
        else: l = {'c': c, 'h': y1 - y0, 'w': []}; L.append(l)
        l['w'].append((x, y0, y1, t))
    return [(min(w[1] for w in l['w']) / H, max(w[2] for w in l['w']) / H, ' '.join(w[3] for w in sorted(l['w']))) for l in L]

def imagen(pg, ancho=1400):
    p = pg.get_pixmap(matrix=pymupdf.Matrix(ancho / pg.rect.width, ancho / pg.rect.width), alpha=False)
    return Image.frombytes('RGB', (p.width, p.height), p.samples)

def revisa(d, j):
    """devuelve las filas de los movimientos; se para si algo no cuadra"""
    E, T, N, F, suma = [], [lineas(p) for p in d], {}, [], Decimal(0)
    if not re.fullmatch(r'[a-z0-9][a-z0-9-]{2,79}', j['slug']): E.append('slug: solo minúsculas, números y guiones')
    if j['c'] not in ('P', 'C'): E.append('c tiene que ser P o C')
    for i, m in enumerate(j['movs'], 1):
        q = f"mov {i} ({m.get('f')} {m.get('d')}): "
        v = Decimal(str(m['v'])); suma += v
        if v != v.quantize(Decimal('0.01')) or v == 0: E.append(q + 'importe raro')
        if not re.fullmatch(r'20\d\d-[01]\d-[0-3]\d', m['f']): E.append(q + 'fecha')
        if not m.get('d', '').strip(): E.append(q + 'falta el concepto')
        if m.get('t') not in ('sin', 'no') and not re.fullmatch(r'[\w-]{3,60}', m.get('t') or ''): E.append(q + 'falta el tipo')
        if m.get('t') == 'sin' and not m.get('q'): E.append(q + 'sin clasificar y sin pregunta')
        if re.search(r'\b[A-Z]{2}\d{2}(?: ?[\dA-Z]{4}){3,}|\b\d(?:[ -]?\d){11,}\b', ' '.join(str(m.get(k) or '') for k in ('d', 'nota', 'q'))): E.append(q + 'lleva un número de cuenta o de tarjeta')
        if m.get('l'):
            try:
                P = [tuple(map(int, x.split('.'))) for x in m['l']]; p = P[0][0]
                B = [T[a - 1][b - 1] for a, b in P if a == p]; y0, y1 = min(b[0] for b in B), max(b[1] for b in B)
                if min(b for _, b in P) < 1: raise IndexError
                txt = re.sub(r"[\s'’.,]", '', ' '.join(T[a - 1][b - 1][2] for a, b in P)); n = str(abs(v).quantize(Decimal('0.01'))).replace('.', '')
                if n not in txt and not (n.endswith('00') and n[:-2] in txt): E.append(q + f"el importe no está en las líneas {m['l']}")
            except (IndexError, ValueError): E.append(q + 'línea que no existe'); continue
        elif m.get('y'): p, y0, y1 = m['y']; p = int(p)
        else: E.append(q + 'falta dónde está (l o y)'); continue
        if not (1 <= p <= len(d) and 0 <= y0 < y1 <= 1 and y1 - y0 < .4): E.append(q + 'sitio raro'); continue
        k = (m['f'], str(v.quantize(Decimal('0.01'))), m['d']); N[k] = N.get(k, 0) + 1
        x = {'f': m['f'], 'd': m['d'].strip(), 'c': j['c'], 't': m['t'], 'v': float(v), 'a': j['n'], 'e': j['slug'], 'p': p, 'y': [round(max(0, y0 - .003), 4), round(min(1, y1 + .003), 4)]}
        for a in ('nota', 'q'):
            if m.get(a): x[a] = m[a]
        F.append((x, m.get('ya'), m['f'].replace('-', '') + '-' + hashlib.md5('|'.join([j['c'], *k, str(N[k])]).encode()).hexdigest()[:12]))
    dif = Decimal(str(j['fin'])) - Decimal(str(j['ini'])) - suma
    if dif: E.append(f'No cuadra: faltan o sobran {dif} (suma {suma}, saldos {j["ini"]} -> {j["fin"]})')
    if E: raise SystemExit('MAL, no se ha subido nada:\n- ' + '\n- '.join(E))
    return F

def manda(q, b, tipo):
    for i in range(4):
        try:
            r = urllib.request.Request(API + q, b, {'Content-Type': tipo, 'x-gas-ticket': os.environ['GAS_TICKET']})
            with urllib.request.urlopen(r, timeout=120) as x: return json.loads(x.read())
        except urllib.error.HTTPError as e:
            if e.code < 500 or i == 3: raise SystemExit(f'{q}: HTTP {e.code} {e.read()[:200]}')
        except OSError:
            if i == 3: raise
        time.sleep(2 * (i + 1))

def main():
    if len(sys.argv) < 3: raise SystemExit(__doc__)
    if sys.argv[1] == 'borrar': print(manda('a=borra&e=' + sys.argv[2], b'-', 'text/plain')); return
    o, d = sys.argv[1], abre(sys.argv[2])
    if o == 'leer':
        n = 0
        for i, p in enumerate(d, 1):
            for k, l in enumerate(lineas(p), 1): print(f'{i}.{k}| {l[2]}'); n += 1
        if not n: print(f'SIN TEXTO ({len(d)} páginas): es una foto o un escaneo; mira las páginas y usa "y"')
        return
    j = json.load(open(sys.argv[3])); F = revisa(d, j)
    if o == 'probar':
        os.makedirs('prueba', exist_ok=True)
        for i, p in enumerate(d, 1):
            im = imagen(p, 1000).convert('RGBA'); z = Image.new('RGBA', im.size); g = ImageDraw.Draw(z)
            for k, (x, _, _) in enumerate(F):
                if x['p'] == i: g.rectangle([0, x['y'][0] * im.height, im.width, x['y'][1] * im.height], fill=((255, 214, 0, 95), (90, 200, 120, 95))[k % 2])
            Image.alpha_composite(im, z).convert('RGB').save(f'prueba/p{i}.png')
        print(f'OK, cuadra: {len(F)} movimientos. Mira prueba/p1.png … p{len(d)}.png'); return
    if o != 'subir': raise SystemExit(__doc__)
    for i, p in enumerate(d, 1):
        b = io.BytesIO(); imagen(p).save(b, 'WEBP', quality=72, method=4); manda(f'a=pagina&e={j["slug"]}&p={i}', b.getvalue(), 'image/webp')
    R = [{'col': 'e', 'id': j['slug'], 'data': {'n': j['n'], 'u': j.get('u'), 'c': j['c'], 'h': [round(p.rect.height / p.rect.width, 4) for p in d]}}]
    R += [{'col': 'm', 'id': i, 'data': x} for x, ya, i in F if not ya]; nv = 0
    for i in range(0, len(R), 500): nv += manda('a=filas', json.dumps(R[i:i + 500]).encode(), 'application/json')['nuevas']
    print(f'OK: {len(d)} páginas; {len(R) - 1} movimientos enviados; {nv} filas nuevas (contando la del extracto)')

if __name__ == '__main__': main()
