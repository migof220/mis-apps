#!/usr/bin/env python3
"""Pasa un extracto del banco (PDF, foto o escaneo) al apartado Gastos, con el sitio exacto de cada movimiento para poder resaltarlo.

  python3 extracto.py leer <archivo>              escribe todas las líneas de texto numeradas: «3.12| texto» = página 3, línea 12
  python3 extracto.py probar <archivo> <movs>     comprueba movs.json y crea prueba/pN.png con los movimientos resaltados, para mirarlos
  GAS_TICKET=... python3 extracto.py subir <archivo> <movs>    comprueba, sube las páginas y guarda los movimientos
  GAS_TICKET=... python3 extracto.py csv <archivo.csv> <P|C>   dice qué movimientos de la lista CSV de Yuh faltan por apuntar y los deja en faltan.json
  GAS_TICKET=... python3 extracto.py csv <archivo.csv> <faltan.json>   los guarda con csv:1, cuando cada uno tenga ya su tipo (t) y su concepto (d)
  GAS_TICKET=... python3 extracto.py borrar <slug>             quita un extracto subido por error, solo si no tiene movimientos guardados

movs.json: {"slug":"2026-12-ubs-casa","n":"Extracto_UBS_2026-12.pdf","u":"<id del archivo en Drive>","c":"P"|"C",
  "ini":saldo inicial,"fin":saldo final,
  "movs":[{"f":"2026-12-05","d":"Migros","t":"casa-comida","v":-45.20,"l":["2.14","2.15"],"nota":"…","q":"…"}]}
l = líneas donde está el movimiento (de «leer»). Si el archivo no tiene texto: "y":[página, arriba, abajo] con alturas de 0 a 1.
"ya":1 en un movimiento = ya estaba guardado de otro extracto: cuenta para cuadrar, pero no se guarda.
SUBIR Y EL CSV: si un movimiento del PDF ya estaba apuntado desde el CSV (misma cuenta, mismo importe, 2 días como mucho), se completa esa fila y no se crea otra; conserva
su tipo, nota y pregunta. Si hay uno muy parecido que no llega a casar (de 3 a 5 días, 1 o 2 céntimos, o partido en varias filas), se para sin subir nada y lo dice. Entonces, en ese movimiento de movs.json:
"csv":"<id de la fila>" si es el mismo, o "csv":0 si es otro. Si está partido, pártelo igual en movs.json.
faltan.json: {"c":"P"|"C","movs":[{"i":línea del CSV,"f","d","t","v","nota","q"}],"nominas":[…]}. No cambies i ni f. Para partir uno, repítelo con el mismo i; v tiene que sumar lo mismo. Para no apuntar uno, quítalo.
En los dos, opcionales: "mm" (mes en que cuenta), "gr" (clase de gasto), "pr" (id del proyecto de ahorro), "fu" (id en Drive de su factura), "pp" y "qn" (en el dinero que entra para un proyecto en común: id del proyecto y nombre de quien lo pone; ahí no va "pr") y, en la devolución de una factura, "fc" (día en que se pagó), "fi" (importe entero) y "fq" (de quién es). f es siempre la del banco.
El pase (GAS_TICKET) es temporal: se crea con SQL en public.grab_tickets, kind 'gastos', guardando sha256('gastos:'||pase).
"""
import csv, datetime, hashlib, io, itertools, json, os, re, sys, time, urllib.error, urllib.request
from decimal import Decimal
import pymupdf
from PIL import Image, ImageDraw

API = 'https://ywrysnfdytaavzflxjxj.supabase.co/functions/v1/gastos?'
EXTRA = ('nota', 'q', 'mm', 'fc', 'fi', 'fq', 'gr', 'pr', 'fu', 'pp', 'qn', 'paso')  # lo que puede llevar cada movimiento además de lo suyo
CUENTA = re.compile(r'\b[A-Z]{2}\d{2}(?: ?[\dA-Z]{4}){3,}|\b\d(?:[ -]?\d){11,}\b')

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
        if CUENTA.search(' '.join(str(m.get(k) or '') for k in ('d', 'nota', 'q', 'fq', 'gr', 'qn'))): E.append(q + 'lleva un número de cuenta o de tarjeta')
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
        for a in EXTRA:
            if m.get(a): x[a] = m[a]
        F.append((x, m, m['f'].replace('-', '') + '-' + hashlib.md5('|'.join([j['c'], *k, str(N[k])]).encode()).hexdigest()[:12]))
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

def dias(a, b): return (datetime.date.fromisoformat(b) - datetime.date.fromisoformat(a)).days
def cent(v): return int((Decimal(str(v)) * 100).to_integral_value())

def casa(A, B, lo, hi):
    """casa uno con uno los de A con los de B: mismo importe y de lo a hi días después. Por orden de fecha, el primero con el primero. Devuelve {índice en A: índice en B}"""
    R, usados = {}, set()
    for i in sorted(range(len(A)), key=lambda i: A[i]['f']):
        for k in sorted(range(len(B)), key=lambda k: B[k]['f']):
            if k not in usados and cent(A[i]['v']) == cent(B[k]['v']) and lo <= dias(A[i]['f'], B[k]['f']) <= hi: R[i] = k; usados.add(k); break
    return R

def partes(x, L, lo, hi):
    """de 2 a 4 filas del mismo día que suman x"""
    G = {}
    for r in L:
        if lo <= dias(x['f'], r['f']) <= hi and cent(r['v']) * cent(x['v']) > 0: G.setdefault(r['f'], []).append(r)
    for g in G.values():
        for n in (2, 3, 4):
            for z in itertools.combinations(g[:14], n):
                if sum(cent(r['v']) for r in z) == cent(x['v']): return z

def ya_apuntado():
    F = manda('a=lee', b'-', 'text/plain')['filas']
    return [dict(r['data'], id=r['id']) for r in F if r['col'] == 'm'], [dict(r['data'], id=r['id']) for r in F if r['col'] == 'n']

def reparte(F, j, M):
    """de los movimientos del PDF: cuáles completan una fila del CSV y cuáles son nuevos"""
    M = [m for m in M if m['c'] == j['c']]; F = [f for f in F if not f[1].get('ya')]; hechas, E = [], []
    # los que ya están de este mismo extracto (se ha subido antes)
    mios = [m for m in M if m.get('e') == j['slug']]
    for f in F[:]:
        r = next((m for m in mios if m['f'] == f[0]['f'] and cent(m['v']) == cent(f[0]['v']) and m.get('p') == f[0]['p'] and m.get('y') == f[0]['y']), None)
        if r: mios.remove(r); F.remove(f)
    libres = [m for m in M if m.get('csv') and not m.get('e')]; une = lambda f, r: hechas.append({'col': 'm', 'id': r['id'], **{k: f[0][k] for k in 'epyaf'}})
    for f in [f for f in F if f[1].get('csv')]:
        r = next((m for m in libres if m['id'] == f[1]['csv']), None)
        if not r: E.append(f"{f[0]['f']} {f[0]['d']}: no hay ninguna fila del CSV libre con id {f[1]['csv']}"); continue
        if abs(cent(r['v']) - cent(f[0]['v'])) > 2: E.append(f"{f[0]['f']} {f[0]['d']}: la fila {r['id']} es de otro importe"); continue
        if cent(r['v']) != cent(f[0]['v']): E.append(f"{f[0]['f']} {f[0]['d']}: la fila {r['id']} difiere en céntimos ({r['v']} y {f[0]['v']}); pon en movs.json el del CSV y pasa ese céntimo a otra compra del mismo cambio"); continue
        libres.remove(r); F.remove(f); une(f, r)
    P = [f for f in F if f[1].get('csv') != 0]; Q = casa([f[0] for f in P], libres, -2, 2)
    for i, k in Q.items(): une(P[i], libres[k]); F.remove(P[i])
    sobran = [m for k, m in enumerate(libres) if k not in Q.values()]
    for f in F:
        if f[1].get('csv') == 0: continue
        x = f[0]; r = next((m for m in sobran if abs(cent(m['v']) - cent(x['v'])) <= 2 and abs(dias(m['f'], x['f'])) <= 5), None); z = None if r else partes(x, sobran, -2, 2)
        if r: E.append(f"{x['f']} {x['d']} {x['v']}: se parece a la fila del CSV {r['id']} ({r['f']} {r['d']} {r['v']})")
        elif z: E.append(f"{x['f']} {x['d']} {x['v']}: en el CSV está partido en {len(z)} filas ({', '.join(m['id'] for m in z)})")
    if E: raise SystemExit('MAL, no se ha subido nada. Mira si son el mismo (ayuda: «SUBIR Y EL CSV»):\n- ' + '\n- '.join(E))
    return hechas, F, sobran

def lee_csv(a):
    """líneas de la lista de Yuh que mueven dinero, en CHF y con el signo de la cuenta: [{i, f, d, v, nota}]. Y las que aún no tienen cambio"""
    T = open(a, encoding='utf-8-sig').read(); R = list(csv.DictReader(io.StringIO(T), delimiter=';'))
    if not R or not {'DATE', 'ACTIVITY TYPE', 'ACTIVITY NAME', 'DEBIT', 'DEBIT CURRENCY', 'CREDIT', 'CREDIT CURRENCY'} <= set(R[0]): raise SystemExit('No es la lista CSV de Yuh: faltan columnas')
    n = lambda s: Decimal(re.sub(r"[\s'’]", '', s)) if (s or '').strip() else Decimal(0)
    L, espera, raras = [], {}, []
    for i, r in enumerate(R, 2):
        ti, d = r['ACTIVITY TYPE'].strip(), re.sub(r'\s+', ' ', r['ACTIVITY NAME'].replace('"', '')).strip(); sale, entra = n(r['DEBIT']), n(r['CREDIT']); ms, me = (r['DEBIT CURRENCY'] or '').strip(), (r['CREDIT CURRENCY'] or '').strip()
        if not sale and not entra: continue  # premios y avisos, sin dinero
        f = datetime.datetime.strptime(r['DATE'].strip(), '%d/%m/%Y').date().isoformat()
        if 'ORDER_EXECUTED' in ti and (ms and me or d.startswith('Exchange')):
            # cambio de moneda: no es un movimiento; da el valor en CHF de las compras o cobros que cubre
            if ms == 'CHF' or me == 'CHF' and ms: mon, ext, chf = (me, -entra, -abs(sale)) if ms == 'CHF' else (ms, abs(sale), entra)
            elif me == 'CHF': mon = next((m for m, E in espera.items() if sum(x['o'] for x in E) > 0), None); ext, chf = sum((x['o'] for x in espera.get(mon, [])), Decimal(0)), entra
            else: raras.append((i, f, d, 'cambio entre dos monedas')); continue
            E = espera.get(mon, []); k = next((k for k in range(1, len(E) + 1) if sum(x['o'] for x in E[:k]) == ext), 0)
            if not k: raras.append((i, f, d, f'cambio de {abs(ext)} {mon} por {abs(chf)} CHF sin compras que sumen eso')); continue
            G, espera[mon] = E[:k], E[k:]; q = Decimal(0)
            for x in G: x['v'] = (x['o'] * chf / ext).quantize(Decimal('0.01')); q += x['v']
            max(G, key=lambda x: abs(x['o']))['v'] += chf - q
            for x in G: x['nota'] = f"{abs(x['o']):.2f} {mon}, al cambio del banco".replace('.', ','); L.append(x)
            continue
        if sale and entra: raras.append((i, f, d, f'{ti}: sale y entra en la misma línea')); continue
        v = (-abs(sale) if sale else entra) * (-1 if ti.startswith('GOAL_') else 1); mon = ms or me  # en los proyectos de ahorro, el signo viene al revés que en la cuenta
        x = {'i': i, 'f': f, 'd': d, 'v': v}
        if mon == 'CHF': L.append(x)
        else: x['o'] = v; espera.setdefault(mon, []).append(x)
        if n(r.get('FEES/COMMISSION')): raras.append((i, f, d, f"lleva una comisión de {r['FEES/COMMISSION']}: mira si va aparte"))
    return sorted(L, key=lambda x: (x['f'], x['i'])), [(x, m) for m, E in espera.items() for x in E], raras

def faltan(L, c, M, N):
    """quita del CSV lo que ya está apuntado. El PDF apunta hasta 5 días después (fines de semana y fiestas)"""
    def resta(L, c):
        T = [m for m in M if m['c'] == c]; ex = [m for m in T if m.get('csv') and not m.get('e')]; ot = [m for m in T if m not in ex]
        a = casa(L, ex, 0, 0); L = [x for i, x in enumerate(L) if i not in a]; ex = [m for k, m in enumerate(ex) if k not in a.values()]
        a = casa(L, ot, -1, 5); q = [x for i, x in enumerate(L) if i not in a]; ot = [m for k, m in enumerate(ot) if k not in a.values()]
        o = []
        for x in q:
            z = partes(x, ex, 0, 0) or partes(x, ot, -1, 5)
            if z: ex = [m for m in ex if m not in z]; ot = [m for m in ot if m not in z]
            else: o.append(x)
        return o
    nom = []
    if c == 'P':
        a = casa([{'f': n['f'], 'v': n['v']} for n in N if n.get('f')], L, -3, 3); K = [n for n in N if n.get('f')]
        nom = [K[i] for i in a]; L = [x for k, x in enumerate(L) if k not in a.values()]
    o = resta(L, c)
    if len(L) - len(o) < len(L) - len(resta(L, 'PC'[c == 'P'])): raise SystemExit(f'Parece la lista de la otra cuenta, no la {c}: no se ha hecho nada')
    return o, nom

def pasa_csv(a, q):
    L, sin, raras = lee_csv(a); M, N = ya_apuntado()
    if q in ('P', 'C'):
        o, nom = faltan(L, q, M, N); nv = [n['id'] for n in nom if not n.get('csv')]
        json.dump({'c': q, 'movs': [{'i': x['i'], 'f': x['f'], 'd': x['d'], 't': '', 'v': float(x['v']), **({'nota': x['nota']} if x.get('nota') else {})} for x in o], 'nominas': nv}, open('faltan.json', 'w'), ensure_ascii=False, indent=1)
        for x in o: print(f"{x['i']}| {x['f']} | {x['d']} | {x['v']}" + (f" | {x['nota']}" if x.get('nota') else ''))
        for x, m in sin: print(f"AÚN NO: {x['f']} {x['d']} {x['o']} {m}. El banco no ha hecho el cambio a CHF; saldrá en otra lista")
        for i, f, d, p in raras: print(f'MIRA la línea {i}: {f} {d}: {p}')
        print(f'{len(L)} con dinero; faltan {len(o)}; nóminas vistas sin marcar: {len(nv)}. Están en faltan.json'); return
    j = json.load(open(q)); c = j['c']; E = []; K = {x['i']: x for x in faltan(L, c, M, N)[0]}; T = {x['i'] for x in L}; S = {}; R = []; n = {}
    for m in j['movs']: S.setdefault(m['i'], []).append(m)
    ya = [i for i in S if i in T and i not in K]
    for i, G in S.items():
        if i in ya: continue
        x = K.get(i)
        if not x: E.append(f'línea {i}: no está en este CSV'); continue
        if sum(Decimal(str(m['v'])) for m in G) != x['v'] or any(not cent(m['v']) for m in G): E.append(f"línea {i}: no suma {x['v']}")
        for m in G:
            p = f"línea {i} ({m.get('f')} {m.get('d')}): "
            if m.get('f') != x['f']: E.append(p + 'la fecha no es la del CSV')
            if not (m.get('d') or '').strip(): E.append(p + 'falta el concepto')
            if m.get('t') not in ('sin', 'no') and not re.fullmatch(r'[\w-]{3,60}', m.get('t') or ''): E.append(p + 'falta el tipo')
            if m.get('t') == 'sin' and not m.get('q'): E.append(p + 'sin clasificar y sin pregunta')
            if CUENTA.search(' '.join(str(m.get(k) or '') for k in ('d', 'nota', 'q', 'fq', 'gr', 'qn'))): E.append(p + 'lleva un número de cuenta o de tarjeta')
    if E: raise SystemExit('MAL, no se ha guardado nada:\n- ' + '\n- '.join(E))
    ids = {m['id'] for m in M}
    for i, G in sorted(S.items()):
        if i in ya: continue
        for m in G:
            d = {'f': m['f'], 'd': m['d'].strip(), 'c': c, 't': m['t'], 'v': float(m['v']), 'csv': 1, **{k: m[k] for k in EXTRA if m.get(k)}}
            # el id sale de la línea del banco, no del concepto; k distingue dos iguales el mismo día
            h = (K[i]['f'], K[i]['d'], str(Decimal(str(m['v'])).quantize(Decimal('0.01'))))
            while True:
                n[h] = n.get(h, 0) + 1; y = m['f'].replace('-', '') + '-c' + hashlib.md5('|'.join([c, *h, str(n[h])]).encode()).hexdigest()[:11]
                if y not in ids: break
            R.append({'col': 'm', 'id': y, 'data': d})
    nv = 0
    for i in range(0, len(R), 500): nv += manda('a=filas', json.dumps(R[i:i + 500]).encode(), 'application/json')['nuevas']
    no = [x['id'] for x in N if x['id'] in j.get('nominas', []) and not x.get('csv')]
    if no: manda('a=completa', json.dumps([{'col': 'n', 'id': x} for x in no]).encode(), 'application/json')
    print(f'OK: {nv} movimientos nuevos del CSV; {len(ya)} ya estaban; {len(no)} nóminas marcadas')

def main():
    if len(sys.argv) < 3: raise SystemExit(__doc__)
    if sys.argv[1] == 'borrar': print(manda('a=borra&e=' + sys.argv[2], b'-', 'text/plain')); return
    if sys.argv[1] == 'csv':
        if len(sys.argv) < 4: raise SystemExit(__doc__)
        pasa_csv(sys.argv[2], sys.argv[3]); return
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
    hechas, nuevos, sobran = reparte(F, j, ya_apuntado()[0])
    for i, p in enumerate(d, 1):
        b = io.BytesIO(); imagen(p).save(b, 'WEBP', quality=72, method=4); manda(f'a=pagina&e={j["slug"]}&p={i}', b.getvalue(), 'image/webp')
    R = [{'col': 'e', 'id': j['slug'], 'data': {'n': j['n'], 'u': j.get('u'), 'c': j['c'], 'h': [round(p.rect.height / p.rect.width, 4) for p in d]}}]
    if hechas:
        r = manda('a=completa', json.dumps(hechas).encode(), 'application/json')
        if r['no']: raise SystemExit(f"Sin terminar: estas filas del CSV han cambiado mientras tanto: {r['no']}. Repite «subir»")
    R += [{'col': 'm', 'id': i, 'data': x} for x, _, i in nuevos]; nv = 0
    for i in range(0, len(R), 500): nv += manda('a=filas', json.dumps(R[i:i + 500]).encode(), 'application/json')['nuevas']
    print(f'OK: {len(d)} páginas; {len(R) - 1} movimientos enviados; {nv} filas nuevas (contando la del extracto); {len(hechas)} completadas del CSV')
    fin = max((x['f'] for x, _, _ in F), default='')
    for m in sobran:
        if m['f'] <= fin: print(f"SIGUE SIN PDF: {m['id']} {m['f']} {m['d']} {m['v']}. Puede salir en el extracto siguiente")

if __name__ == '__main__': main()
