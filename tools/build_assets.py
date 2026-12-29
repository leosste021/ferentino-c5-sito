"""Copia gli asset dal DS Ferentino e genera data/site-data.js. Rilanciare dopo ogni modifica ai dati del DS."""
import json, os, shutil, sys
from PIL import Image, ImageDraw, ImageFilter, ImageChops

# cartella del Design System Ferentino C5 (repo dopamina-app): si puo' indicare con la variabile FC5_DS
DS = os.environ.get('FC5_DS') or os.path.expanduser('~/dopamina/dopamina-app/ds/ferentino-c5')
OUT = os.path.dirname(os.path.dirname(os.path.abspath(__file__)))  # la cartella del sito (quella che contiene tools/)
A = lambda *p: os.path.join(OUT, 'assets', *p)
for d in ['fonts', 'logo', 'texture', 'squadre', 'sponsor', 'numeri', 'maglie']:
    os.makedirs(A(d), exist_ok=True)
os.makedirs(os.path.join(OUT, 'data'), exist_ok=True)

import hashlib
def ver(rel):
    # impronta del file nell'URL: se l'immagine cambia, il browser non usa la vecchia in cache
    h = hashlib.md5(open(os.path.join(OUT, rel.split('?')[0]), 'rb').read()).hexdigest()[:8]
    return f"{rel.split('?')[0]}?v={h}"

def cp(src, dst):
    shutil.copy2(os.path.join(DS, src), dst)

# font del DS
for f in ['Impact.ttf', 'ABCBingo-Bold-Trial.otf', 'Reey-Regular.otf', 'Gotham-Book.ttf', 'Gotham-Medium.ttf', 'Gotham-Bold.otf', 'Gotham-Black.otf', 'Gotham-BookItalic.ttf']:
    cp('assets/fonts/' + f, A('fonts', f))
# woff2 (font compressi per il web, ~meta' del peso): servono fonttools + brotli; senza, restano i ttf/otf come riserva
try:
    from fontTools.ttLib import TTFont
    for f in os.listdir(A('fonts')):
        if f.endswith(('.ttf', '.otf')):
            _ft = TTFont(A('fonts', f)); _ft.flavor = 'woff2'; _ft.save(A('fonts', f.rsplit('.', 1)[0] + '.woff2'))
except ImportError:
    print('fonttools non installato: woff2 non rigenerati')
for f in ['stemma-1400.png', 'stemma.png', 'giglio-mono-oro.png', 'lnd-calcio-a5-bianco.svg', 'favicon.png']:
    cp('assets/logo/' + f, A('logo', f))
# 3D: vettoriali UFFICIALI (dal PDF del Brand ID), non stemma.svg del DS che e' un ricalco automatico di un PNG
cp('assets/logo/stemma-vettoriale.svg', A('logo', 'stemma-ufficiale.svg'))
cp('assets/logo/giglio-vettoriale.svg', A('logo', 'giglio-ufficiale.svg'))
if os.path.exists(A('logo', 'stemma.svg')): os.remove(A('logo', 'stemma.svg'))
# grana: webp invece di png (517 KB -> molto meno), stessa resa
Image.open(os.path.join(DS, 'assets/texture/grain-top.png')).save(A('texture', 'grain-top.webp'), quality=72, method=6)
if os.path.exists(A('texture', 'grain-top.png')): os.remove(A('texture', 'grain-top.png'))
# stemma: nel sito appare al massimo ~110 px; 320 px di altezza bastano anche sugli schermi Retina (era 1064x1524)
_st = Image.open(A('logo', 'stemma.png')).convert('RGBA'); _st.thumbnail((400, 320), Image.LANCZOS); _st.save(A('logo', 'stemma.png'), optimize=True)
# texture del DS: sono basi da post con scritte (FULL TIME, fascia sponsor) -> si usa solo la parte pulita
def crop_tex(src, dst, y0, y1):
    im = Image.open(os.path.join(DS, 'assets/texture', src)).convert('RGB'); W, H = im.size
    im.crop((0, int(y0 * H), W, int(y1 * H))).save(A('texture', dst), quality=86)
crop_tex('bg-bordeaux-grunge.jpg', 'grunge-pulita.jpg', .34, 1.0)
for f in ['bg-bordeaux-grunge.jpg', 'bg-bordeaux-scuro.jpg']:
    if os.path.exists(A('texture', f)): os.remove(A('texture', f))
for i in range(10):
    cp(f'assets/maglie/numeri/{i}.png', A('numeri', f'{i}.png'))

# maglie senza numero sul petto (il numero si posa in CSS con le cifre del DS)
def clean_shirt(src, dst):
    im = Image.open(os.path.join(DS, src)).convert('RGBA'); W, H = im.size
    box = (int(.372 * W), int(.200 * H), int(.478 * W), int(.282 * H)); w, h = box[2] - box[0], box[3] - box[1]
    sh = int(.104 * W)
    patch = im.crop((box[0] - sh, box[1], box[0] - sh + w, box[3]))
    m = Image.new('L', (w, h), 0); ImageDraw.Draw(m).ellipse((2, 0, w - 3, h - 1), fill=255); m = m.filter(ImageFilter.GaussianBlur(w / 12))
    c = Image.new('L', (w, h), 0); ImageDraw.Draw(c).rectangle((int(w * .12), int(h * .15), int(w * .88), int(h * .85)), fill=255); c = c.filter(ImageFilter.GaussianBlur(w / 40))
    im.paste(patch, box[:2], ImageChops.lighter(m, c))
    im.thumbnail((900, 900), Image.LANCZOS)  # nella carta la maglia e' alta ~350 px: 900 bastano anche in Retina
    im.save(dst, quality=86, method=6)
clean_shirt('assets/maglie/home-fronte.png', A('maglie', 'home.webp'))
clean_shirt('assets/maglie/portiere-fronte.png', A('maglie', 'portiere.webp'))  # era un png da 2 MB
for _f in ['home.png', 'portiere.png']:
    if os.path.exists(A('maglie', _f)): os.remove(A('maglie', _f))

# merch: per ora solo la sciarpa (le maglie restano nel DS, assets/maglie)
os.makedirs(A('merch'), exist_ok=True)
# sciarpa ufficiale (foto dal profilo Instagram del club, salvata nel DS)
im = Image.open(os.path.join(DS, 'assets/merch/sciarpa-ig.jpg')).convert('RGB')
im.thumbnail((960, 1280), Image.LANCZOS)
im.save(A('merch', 'sciarpa.webp'), quality=82, method=6)

# stemmi squadre (oro, come da DS)
sq = json.load(open(os.path.join(DS, 'assets/squadre/squadre.json')))['squadre']
by_slug = {}
for t in sq: by_slug.setdefault(t['slug'], []).append(t)
def crest(slug):
    if not slug or slug.startswith('assets/'):
        return 'assets/logo/stemma.png'
    e = by_slug.get(slug)
    if not e: return None
    # oro e il default del DS (GEN-RULES 5.1): lo si cerca in tutte le cartelle (prima le «nuove»),
    # il bianco solo se l'oro non esiste da nessuna parte
    best = sorted(e, key=lambda x: x.get('set') != 'nuove')
    for f in ['oro.png', 'bianco.png']:
        for x in best:
            src = os.path.join(DS, x['cartella'], f)
            if os.path.exists(src):
                _im = Image.open(src).convert('RGBA'); _im.thumbnail((256, 256), Image.LANCZOS); _im.save(A('squadre', slug + '.webp'), quality=88, method=6)  # stemmi mostrati a ~50 px: 256 in webp bastano (png: ~70 KB l'uno)
                if os.path.exists(A('squadre', slug + '.png')): os.remove(A('squadre', slug + '.png'))
                return ver(f'assets/squadre/{slug}.webp')
    return None

d = json.load(open(os.path.join(DS, 'assets/data/campionato-2026-27.json')))
FER = 'Real Ferentino Calcio a 5'
def table(rows):
    out = []
    for r in rows:
        x = {k: r.get(k) for k in ['pos', 'squadra', 'pt', 'g', 'v', 'n', 'p', 'gf', 'gs']}
        x['stemma'] = crest(r.get('stemma')); x['campo'] = r.get('campo'); x['indirizzo'] = r.get('indirizzo')
        x['ferentino'] = r['squadra'] == FER
        out.append(x)
    return out
casa_ferentino = d['club']['campo_casa']
def matches(lst, tab):
    info = {r['squadra']: r for r in tab}
    out = []
    for m in lst:
        home = info.get(m['casa'], {}); away = info.get(m['ospite'], {})
        if m['casa'] == FER:
            campo, ind = 'ITIS Don Giuseppe Morosini', 'Via Casilina Sud 189, Ferentino (FR)'
        else:
            campo = m.get('campo') or home.get('campo') or ''
            if campo == 'non trovato': campo = ''
            ind = home.get('indirizzo') or (m.get('campo', '').split(',', 1)[1].strip() if ',' in m.get('campo', '') else '')
        out.append({'data': m['data'], 'ora': None if m['ora'] == 'non indicata' else m['ora'], 'casa': m['casa'], 'ospite': m['ospite'],
                    'stemma_casa': home.get('stemma') or crest(None), 'stemma_ospite': away.get('stemma') or crest(None),
                    'risultato': m.get('risultato'), 'campo': campo, 'indirizzo': ind})
    return out
p1 = table(d['prima_squadra']['classifica_dopo_13_giornate'])
u21 = table(d['under_21']['classifica_al_2026-12-10'])

# rosa segnaposto: da sostituire con i dati veri del club
def rosa(spec):
    out = []
    for ruolo, nums in spec:
        for n in nums:
            out.append({'numero': n, 'ruolo': ruolo, 'nome': 'Nome', 'cognome': 'Cognome', 'partite': None, 'gol': None, 'parate': None})
    return out
ROSA_P = rosa([('Portiere', [1, 12, 22]), ('Centrale', [4, 5, 6]), ('Laterale', [7, 8, 10, 11, 14]), ('Pivot', [9, 17, 19])])
ROSA_G = rosa([('Portiere', [1, 12]), ('Centrale', [3, 4, 6]), ('Laterale', [7, 8, 10, 11]), ('Pivot', [9, 15, 18])])

# sponsor (logo oro: svg se c'e', altrimenti png)
sp = json.load(open(os.path.join(DS, 'assets/sponsor/loghi/sponsor.json')))['sponsor']
sponsors = []
for s in sp:
    folder = os.path.join(DS, s['cartella'])
    for f in ['oro.svg', 'oro.png']:
        if os.path.exists(os.path.join(folder, f)):
            ext = f.split('.')[-1]; shutil.copy2(os.path.join(folder, f), A('sponsor', f"{s['slug']}.{ext}"))
            sponsors.append({'slug': s['slug'], 'nome': s['nome'], 'logo': ver(f"assets/sponsor/{s['slug']}.{ext}")}); break

site = {
    'stagione': d['stagione'], 'club': {'nome': FER, 'campo': casa_ferentino, 'storico': d['club'].get('storico', []), 'capocannoniere': d['club'].get('capocannoniere')},
    'categorie': [
        {'id': 'prima', 'label': '1° Squadra', 'campionato': 'Serie C1 · Girone A', 'aggiornata': '10/12/2026',
         'classifica': p1, 'partite': matches(d['prima_squadra']['partite_ferentino'], p1), 'rosa': ROSA_P},
        {'id': 'u21', 'label': 'Under 21', 'campionato': 'Under 21 Regionale · Girone A', 'aggiornata': '10/12/2026',
         'classifica': u21, 'partite': matches(d['under_21']['partite_ferentino'], u21), 'rosa': ROSA_G},
        {'id': 'u19', 'label': 'Under 19', 'campionato': 'Under 19 Regionale', 'aggiornata': None,
         'classifica': [], 'partite': [], 'rosa': ROSA_G},
    ],
    'sponsor': sponsors,
}
# foto dal Drive del cliente (Clients/Ferentino C5/Materiale/Foto): si salta se il Drive non e' montato
# cartella Drive condivisa del cliente (Clients/Ferentino C5): indicarla con la variabile FC5_DRIVE
DRIVE = os.environ.get('FC5_DRIVE', '')
FOTO = [('Materiale/Foto/26-06-02 Finale Scudetto Regionale/DSC08444.JPG', 'club-scudetto'),
        ('Materiale/Foto/Presentazione Ferentino 15-11-25/DSC_2733_Edit.JPG', 'club-presentazione'),
        ('Materiale/Foto/Finale Campionato Regonale - 19-04-26/DSC04078_Def.JPG', 'club-finale-regionale'),
        ('Materiale/Foto/Foto 01 09 2025/_MG_7311.jpg', 'club-allenamento')]
os.makedirs(A('foto'), exist_ok=True)
for src, name in FOTO:
    path = os.path.join(DRIVE, src)
    if not os.path.exists(path): print('foto non trovata (Drive non montato?):', src); continue
    im = Image.open(path).convert('RGB')
    for w, suf in [(2400, ''), (1200, '-m')]:
        x = im.copy(); x.thumbnail((w, w), Image.LANCZOS); x.save(A('foto', f'{name}{suf}.webp'), quality=74, method=6)
# cinta (fascia con il giglio dei post, DS stile-nuovo/elementi): centro + due mattonelle laterali
# ottenute specchiando i bordi (si ripetono senza giunte) -> fascia larga quanto lo schermo in CSS
cin = Image.open(os.path.join(DS, 'assets/stile-nuovo/elementi/cinta-ferentino.png')).convert('RGBA'); CW, CH = cin.size
seg = 520
L = cin.crop((0, 0, seg, CH)); R = cin.crop((CW - seg, 0, CW, CH))
tl = Image.new('RGBA', (seg * 2, CH)); tl.paste(L, (0, 0)); tl.paste(L.transpose(Image.FLIP_LEFT_RIGHT), (seg, 0))
tr = Image.new('RGBA', (seg * 2, CH)); tr.paste(R.transpose(Image.FLIP_LEFT_RIGHT), (0, 0)); tr.paste(R, (seg, 0))
cin.save(A('texture', 'cinta-centro.webp'), quality=86); tl.save(A('texture', 'cinta-sx.webp'), quality=86); tr.save(A('texture', 'cinta-dx.webp'), quality=86)
# tessuto delle maglie (pantaloncino: damascato pulito, senza loghi), specchiato per averlo largo
for kit in ['home', 'portiere']:
    im = Image.open(os.path.join(DS, f'assets/maglie/scomposte/{kit}/pantaloncino-sx.jpg')).convert('RGB')
    w, h = im.size; piece = im.crop((0, 0, int(w * .43), h))
    big = Image.new('RGB', (piece.width * 2, h)); big.paste(piece, (0, 0)); big.paste(piece.transpose(Image.FLIP_LEFT_RIGHT), (piece.width, 0))
    big.thumbnail((1800, 1800), Image.LANCZOS); big.save(A('texture', f'tessuto-{kit}.webp'), quality=78)
# mura chiare (DS stile-nuovo/sfondi/muro-pietre-beige) per la pagina calendario: 2x2 specchiato = mattonella senza giunte
mu = Image.open(os.path.join(DS, 'assets/stile-nuovo/sfondi/muro-pietre-beige.jpg')).convert('RGB')
mu = mu.crop((0, 0, mu.width, int(mu.height * .55)))  # solo la parte chiara: in basso l'originale ha una sfumatura scura
mw, mh = mu.size
tile = Image.new('RGB', (mw * 2, mh * 2))
tile.paste(mu, (0, 0)); tile.paste(mu.transpose(Image.FLIP_LEFT_RIGHT), (mw, 0))
tile.paste(mu.transpose(Image.FLIP_TOP_BOTTOM), (0, mh)); tile.paste(mu.transpose(Image.ROTATE_180), (mw, mh))
tile.thumbnail((1600, 2000), Image.LANCZOS); tile.save(A('texture', 'mura-chiare.webp'), quality=74)
# motivo a gigli (DS stile-nuovo/elementi/pattern-gigli): versione oro piu' marcata per lo sfondo delle carte giocatore
pg = Image.open(os.path.join(DS, 'assets/stile-nuovo/elementi/pattern-gigli.png')).convert('RGBA')
pg.thumbnail((1080, 1350), Image.LANCZOS)
al = pg.getchannel('A').point(lambda v: min(255, int(v * 2.6)))
oro = Image.new('RGBA', pg.size, (200, 173, 100, 0)); oro.putalpha(al)
oro.save(A('texture', 'pattern-gigli-oro.webp'), quality=82)
# mura per l'apertura dell'hero: foto originale delle mura (fornita dal cliente, 4295x5331) ricolorata con i toni del DS
# mura realistiche scure dei post (Drive Brand ID/Sfondi/Varianti/Sfondo base 4.jpg ricolorata con
# tools/recolor_mura_scure.py, salvata nel DS come muro-realistico-scuro.webp); UNA sola immagine, niente ripetizioni.
# Le mura disegnate chiare (muro-pietre-hd.webp) restano come alternativa in mura-hero-chiare.webp
shutil.copy2(os.path.join(DS, 'assets/stile-nuovo/sfondi/muro-realistico-scuro.webp'), A('texture', 'mura-hero.webp'))
shutil.copy2(os.path.join(DS, 'assets/stile-nuovo/sfondi/muro-pietre-hd.webp'), A('texture', 'mura-hero-chiare.webp'))
open(os.path.join(OUT, 'data', 'site-data.js'), 'w').write('window.FC5 = ' + json.dumps(site, ensure_ascii=False, indent=1) + ';\n')
missing = [m for c in site['categorie'] for m in c['partite'] if not m['campo']]
print('sponsor', len(sponsors), '| partite', sum(len(c['partite']) for c in site['categorie']), '| senza campo', len(missing))
