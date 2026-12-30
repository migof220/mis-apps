"""Prueba: las partes de una grabación, una detrás de otra, sin huecos. partes.py <rec.tar>"""
import json, sys, tarfile
t = tarfile.open(sys.argv[1]); F = {n.name: t.extractfile(n).read() for n in t.getmembers() if n.isfile()}; P = []
for d in sorted({n.rsplit('/', 1)[0] for n in F if n.endswith('/end')}, key=lambda d: json.loads(F[d + '/start'])['start']):
    a = b = 0
    for n in sorted(x for x in F if x.startswith(d) and x.endswith('.aac')):
        x = F[n]; i = k = 0
        while i < len(x): i += ((x[i + 3] & 3) << 11) | (x[i + 4] << 3) | (x[i + 5] >> 5); k += 1
        L = [tuple(map(int, l.split())) for l in F[n[:-3] + 'idx'].decode().split('\n') if l]
        a = a or L[0][1]; b = L[-1][1] + (k * 1024 - L[-1][0]) / 16
    P.append((a, b, json.loads(F[d + '/end'])['reason']))
print([(round((b - a) / 1000, 2), r) for a, b, r in P]); H = [round(q[0] - p[1]) for p, q in zip(P, P[1:])]; print('hueco entre partes, ms (negativo = relleno del formato):', H)
sys.exit(0 if len(P) >= 4 and all(abs(h) <= 250 for h in H) and all(p[2] == 'sigue' for p in P[:-1]) else 1)
