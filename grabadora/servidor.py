# Solo para la prueba: hace de Open-Meteo, del buscador de sitios, de MeteoAlarm, de la función de las fotos y de Wikimedia, con datos y fotos inventados.
# En «modo.txt», qué tiempo contesta; en «fmodo.txt», qué hacen las fotos; en «hora.txt», la hora del emulador
import hashlib, http.server, io, json, math, random, socketserver, threading, time
from datetime import datetime, timezone
from urllib.parse import parse_qs, urlparse
from zoneinfo import ZoneInfo
from PIL import Image, ImageDraw, ImageFilter
CERCA = '47.3,8.4 47.3,8.7 47.5,8.7 47.5,8.4 47.3,8.4'; LEJOS = '46.1,7.0 46.1,7.4 46.4,7.4 46.4,7.0 46.1,7.0'
def lee(f, d):
    try: return open(f).read().strip() or d
    except OSError: return d
iso = lambda t: datetime.fromtimestamp(t, timezone.utc).isoformat()
def entrada(color, tipo, pol, t, a, b, estado='Actual', clase='Alert', enviado=-3):
    return f'<entry><title>{color} {tipo} Warning issued for Switzerland - Zona</title><cap:areaDesc>Zona</cap:areaDesc><cap:event>{tipo}</cap:event><cap:sent>{iso(t+enviado*3600)}</cap:sent><cap:expires>{iso(t+b*3600)}</cap:expires><cap:onset>{iso(t+a*3600)}</cap:onset><cap:status>{estado}</cap:status><cap:message_type>{clase}</cap:message_type><cap:polygon>{pol}</cap:polygon></entry>'
SITIOS = [('Valencia', 39.47, -0.37, 'ES', 'España', 'Comunidad Valenciana', 'Europe/Madrid'), ('Valencia', 10.16, -68.0, 'VE', 'Venezuela', 'Carabobo', 'America/Caracas'), ('Lima', -12.04, -77.03, 'PE', 'Perú', 'Lima', 'America/Lima')]
def caras(clase):
    from skimage import data
    c = Image.fromarray(data.astronaut()).crop((150, 0, 310, 180)); i = Image.new('RGB', (960, 600), (90, 110, 130))
    if clase == 'caras':
        for x in range(0, 960, 120):
            for y in range(0, 300, 135): i.paste(c.resize((120, 135)), (x, y))
    else:
        r = ImageDraw.Draw(i); [r.ellipse((x, y, x + 12, y + 12), fill=(255, 220 - x % 90, 90)) for x in range(300, 740, 16) for y in range(236, 322, 16)]      # esto lleva la hora arriba a la izquierda
        i.paste(c.resize((80, 90)), (820, 30))
    return i
CACHE = {}; CERROJO = threading.Lock()
def imagen(clave, clase, w, h):
    """luces desenfocadas a un lado, sobre un cielo del color de la hora; o una toda blanca, una playa…"""
    r = random.Random(clave); n = (r.randrange(8), clase, w, h)
    with CERROJO:
        if n in CACHE: return CACHE[n]
        r = random.Random(n[0]); i = Image.new('RGB', (240, 150)); d = ImageDraw.Draw(i)
        if clase == 'nieve': d.rectangle((0, 0, 240, 150), fill=(238, 248, 255))
        elif clase.startswith('esq'):      # con detalle en todas partes menos en una esquina: ahí tiene que ir la hora
            e = int(clase[3]); d.rectangle((0, 0, 240, 150), fill=(40, 60, 90))
            for _ in range(700):
                x = r.uniform(0, 240); y = r.uniform(0, 150)
                if y > 88 or (x < 192 if e % 2 == 0 else x > 48) and (y < 60 if e < 2 else 28 < y): continue
                d.ellipse((x - 3, y - 3, x + 3, y + 3), fill=r.choice([(255, 230, 120), (20, 200, 255), (255, 80, 120)]))
        elif clase.startswith('forma'):      # lisa, con lo principal donde estorba a todas las formas de poner los grados menos a la que se dice (1 a 4); la mitad de las veces, del revés
            d.rectangle((0, 0, 240, 150), fill=(60, 80, 110)); bajo = [(40, 100, 200, 130)]; baja = [(12, 59, 92, 66), (148, 59, 228, 66)]
            for a, b, c, e in {'1': [(204, 18, 230, 46)], '2': [(106, 30, 134, 58)], '3': bajo + baja + [(140, 14, 172, 40)], '4': [(34, 100, 206, 132)] + baja + [(102, 16, 138, 44)]}[clase[5]]:
                for _ in range((c - a) * (e - b) // 3): x = r.uniform(a, c); y = r.uniform(b, e); d.ellipse((x - 1, y - 1, x + 1, y + 1), fill=r.choice([(255, 230, 120), (20, 200, 255), (255, 80, 120)]))
            if n[0] % 2: i = i.transpose(Image.FLIP_LEFT_RIGHT)
        elif clase.startswith('cara'):      # una cara de verdad (la foto libre de scikit-image) donde iría la abejita, arriba a la derecha, o por todas partes
            i = caras(clase)
        elif clase == 'playa':
            for y in range(150): d.line((0, y, 240, y), fill=(255, 238, 194) if y > 100 else (150 + y, 215 + y // 3, 255))
        else:
            a, b = {'noche': ((6, 8, 22), (18, 22, 46)), 'dia': ((70, 130, 200), (190, 215, 235)), 'amanecer': ((60, 60, 110), (240, 170, 130)), 'atardecer': ((40, 30, 80), (240, 120, 60))}.get(clase, ((20, 24, 40), (40, 48, 70)))
            for y in range(150): d.line((0, y, 240, y), fill=tuple(int(p + (q - p) * y / 150) for p, q in zip(a, b)))
            cx = 45 if n[0] % 2 else 195
            for _ in range(90): x = cx + r.gauss(0, 20); y = r.gauss(75, 34); q = r.uniform(1, 5); d.ellipse((x - q, y - q, x + q, y + q), fill=tuple(r.choice([(255, 60, 120), (60, 220, 255), (255, 190, 60), (150, 90, 255)])))
        o = io.BytesIO(); i.resize((w, h), Image.BICUBIC).save(o, 'JPEG', quality=80); CACHE[n] = o.getvalue()
        return CACHE[n]
class H(http.server.BaseHTTPRequestHandler):
    def log_message(s, *a): pass
    def apunta(s, x): open('peticiones.txt', 'a').write(f'{time.time():.0f} {lee("modo.txt", "")} {x}\n')
    def manda(s, b, tipo, lento=0, corta=False, r=200):
        s.send_response(r); s.send_header('Content-Type', tipo); s.send_header('Content-Length', str(len(b))); s.send_header('ETag', '"%d"' % (hash(b) % 10**9)); s.end_headers()
        if corta: b = b[:len(b) // 2]
        for i in range(0, len(b), 65536): s.wfile.write(b[i:i + 65536]); time.sleep(lento)
    # Zuzú: la página de verdad (../profe) con una base de datos de mentira. En «zmodo.txt»: normal, error, sinjs, lenta o fuera
    def zuzu(s, u):
        z = lee('zmodo.txt', 'normal'); f = u.path.split('/')[-1]; s.apunta('ZUZU ' + u.path)
        if z == 'lenta': time.sleep(40)
        if z == 'error': return s.manda(b'mal', 'text/html', r=500)
        if z == 'sinjs' and f.endswith('.js'): return s.manda(b'', 'text/javascript', r=404)
        try: b = open('../profe/' + f, 'rb').read()
        except OSError: return s.manda(b'', 'text/plain', r=404)
        if f == 'tablet.js': b = b.replace(b'https://yfunwszqwtrdozrvobut.supabase.co', b'') + (b';setTimeout(()=>{location="/mis-apps/otra.html"},1500);setTimeout(()=>{window.open("https://example.com/")},2500)' if z == 'fuera' else b'')
        # cada segundo cuenta si está sonando (el AudioContext, en marcha) y cuántas veces se ha tocado. Con «si» en zsale.txt, hace lo que la ✕: el título pasa a «hecho»
        if f == 'tablet.js': b += b';(()=>{let n=0;addEventListener("pointerdown",()=>n++,true);setInterval(()=>{const S=window.Sonido;fetch("/rpc/sonido",{method:"POST",body:JSON.stringify({m:{suena:!!S&&S.vivo()&&!S.parado(),toques:n}})}).then(r=>r.json()).then(r=>{if(r.sale)document.title="hecho"}).catch(()=>{})},1000)})()'
        s.manda(b, {'html': 'text/html', 'js': 'text/javascript', 'css': 'text/css', 'png': 'image/png'}.get(f.split('.')[-1], 'application/octet-stream'))
    def do_POST(s):
        o = json.loads(s.rfile.read(int(s.headers['Content-Length'])))
        if '/rpc/' in s.path:
            s.apunta('ZUZU ' + s.path + ' ' + json.dumps(o.get('m')))
            if s.path.endswith('tablet_entrar'): return s.manda(json.dumps(dict(ok=o['c'] == 'ABCDEFGH')).encode(), 'application/json')
            if s.path.endswith('sonido') and lee('zsale.txt', '') == 'si': open('zsale.txt', 'w').close(); return s.manda(b'{"sale":1}', 'application/json')
            return s.manda(b'{"nombre":"","voz":""}', 'application/json')
        f = lee('fmodo.txt', 'normal'); s.apunta('FOTOS ' + f + ' ' + json.dumps(o))
        if 'aviso' in o: return s.manda(b'{}', 'application/json')
        if f == 'clave': return s.manda(b'{"error":"clave"}', 'application/json', r=503)
        if f == 'limite': return s.manda(b'{"error":"limite"}', 'application/json', r=429)
        if f == 'vacia': return s.manda(b'{"fotos":[]}', 'application/json')
        if f == 'rota': return s.manda(b'{"fotos":[{"id":"x","url":"ht', 'application/json')
        if f == 'lenta': time.sleep(40)
        L = [dict(id=hashlib.md5(f'{time.time()} {i}'.encode()).hexdigest()[:11], ancho=6000, alto=3750, autor=lee('autor.txt', '') or f'{o["tiempo"]} {o["momento"]}', perfil='x', pagina='https://unsplash.com/photos/prueba?utm_source=grabadora', aviso='https://api.unsplash.com/photos/x/download?ixid=1', tipo=f'tipo{i % 5}') for i in range(20)]
        for x in L: x['url'] = f'http://10.0.2.2:8099/raw/{x["id"]}/{f if f in ("nieve", "playa") or f.startswith(("esq", "cara", "forma")) else o["momento"]}?ixid=1'
        s.manda(json.dumps(dict(fotos=L)).encode(), 'application/json')
    def do_GET(s):
        # las versiones nuevas: el número, en «apkver.txt»; cuál se da, en «apkcual.txt»; en «apkmodo.txt», «cortada» para que se corte a la mitad
        if s.path.startswith('/apk/'):
            s.apunta('APK ' + s.path)
            if s.path.endswith('version.txt'): return s.manda(lee('apkver.txt', '0').encode(), 'text/plain')
            return s.manda(open(lee('apkcual.txt', ''), 'rb').read(), 'application/octet-stream', corta=lee('apkmodo.txt', '') == 'cortada')
        m = lee('modo.txt', 'normal'); t = int(lee('hora.txt', '0') or 0) or int(time.time()); u = urlparse(s.path); q = {k: v[0] for k, v in parse_qs(u.query).items()}
        if u.path.startswith('/mis-apps/'): return s.zuzu(u)
        if u.path.startswith('/raw/'):
            s.apunta('IMAGEN ' + s.path); w = 1024 if '/forma' in u.path else int(q['w']); return s.manda(imagen(u.path.split('/')[2], u.path.split('/')[3], w, round(w / 1.6)), 'image/jpeg')
        if '/thumb/' in u.path:
            s.apunta('RESERVA ' + lee('fmodo.txt', '') + ' ' + (s.headers.get('User-Agent') or '')[:20]); return s.manda(imagen(u.path, 'noche', 1920, 1280), 'image/jpeg', corta=lee('fmodo.txt', '') == 'cortada')
        s.apunta(s.path[:60] + ' ' + str(s.headers.get('If-None-Match')))
        if m == 'error': s.send_response(500); s.end_headers(); return
        if 'search' in u.path:
            return s.manda(json.dumps(dict(results=[dict(name=a, latitude=b, longitude=c, country_code=d, country=e, admin1=f) for a, b, c, d, e, f, g in SITIOS if a.lower().startswith(q['name'].lower())] or None)).encode(), 'application/json')
        if 'forecast' in u.path:
            if m == 'vacia': return s.manda(b'', 'application/json')
            if m == 'rota': return s.manda(b'{"hourly":{"time":[1,2', 'application/json')
            if m == 'html': return s.manda(b'<html>mantenimiento</html>', 'text/html')
            z = next((x[6] for x in SITIOS if abs(x[1] - float(q['latitude'])) < .01), 'Europe/Zurich'); a = datetime.fromtimestamp(t, ZoneInfo(z)).replace(hour=0, minute=0, second=0); h = int(a.timestamp()); r = range(192)
            te = [-9.6 - 5 * math.sin(i / 4) if m in ('frio', 'nieve') else 6.2 + 5 * math.sin(i / 4) for i in r]
            ll = [100 if m == 'lluvia' else 0 if m == 'sol' else max(0, round(70 * math.sin(i / 3.2))) for i in r]
            co = [dict(lluvia=65, sol=0, nieve=75).get(m, [0, 2, 3, 45, 61, 71, 95, 1, 80][i // 3 % 9]) for i in r]
            # una sola hora de tormenta, dentro de 4; lluvia que entra y sale cada hora; la misma temperatura siempre
            k = int((t - h) // 3600)
            if m == 'tormenta': ll = [80 if i == k + 5 else 0 for i in r]; co = [95 if i == k + 5 else 0 for i in r]
            if m == 'alterna': ll = [60 * (i % 2) for i in r]; co = [[61, 65, 95, 71, 66][i // 2 % 5] for i in r]
            if m.startswith('fijo'): te = [int(m[4:]) + (0 if i == k else 2 + i % 3) for i in r]; ll = [0] * 192; co = [0] * 192      # ahora, justo esos grados
            if m == 'igual': te = [-12] * 192; ll = [75] * 192; co = [73] * 192
            return s.manda(json.dumps(dict(timezone=z, utc_offset_seconds=0, hourly=dict(time=[h + i * 3600 for i in r], temperature_2m=[round(x, 1) for x in te], precipitation_probability=ll, weather_code=co, is_day=[int(8 <= i % 24 < 17) for i in r]))).encode(), 'application/json')
        E = [entrada('Red', 'Wind', LEJOS, t, -1, 9), entrada('Red', 'Wind', CERCA, t, -1, 9, 'Test'), entrada('Red', 'Wind', CERCA, t, 90, 99)]
        if m == 'frio': E += [entrada('Yellow', 'Rain', CERCA, t, -1, 9), entrada('Orange', 'Danger of road icing', CERCA, t, -1, 3), entrada('Orange', 'Snow', CERCA, t, 2, 20)]
        if m in ('lento', 'cortado'): E = [entrada('Yellow', 'Wind', ' '.join(f'46.{i:04d},7.1234' for i in range(1000)) + ' 46.0,7.1', t, -1, 9) for _ in range(150)] + E
        b = ('<?xml version="1.0" encoding="utf-8"?><feed xmlns="http://www.w3.org/2005/Atom" xmlns:cap="urn:oasis:names:tc:emergency:cap:1.2"><title>MeteoAlarm</title>' + ''.join(E) + '</feed>').encode()
        if s.headers.get('If-None-Match') == '"%d"' % (hash(b) % 10**9): s.send_response(304); s.end_headers(); return
        s.manda(b, 'application/atom+xml', .35 if m in ('lento', 'cortado') else 0, m == 'cortado')
class S(socketserver.ThreadingMixIn, http.server.HTTPServer): daemon_threads = True; allow_reuse_address = True
S(('0.0.0.0', 8099), H).serve_forever()
