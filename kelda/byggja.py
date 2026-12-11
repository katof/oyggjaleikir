# Byggir hjálparfílur til oyggjaleikasíðuna úr PDF-fíluni frá Námi.
# Koyr: python -I kelda/byggja.py <pdf> <ne_50m_admin_0_countries.geojson>
import sys, json, math, re, io, os
import pymupdf
UT = os.path.dirname(os.path.dirname(os.path.abspath(__file__)))
pdf = pymupdf.open(sys.argv[1])

# ---- 1. Fløgg úr oyggjatrumfunum (s. 43–45) ----
KORT = {43: ['alderney','aland','bermuda','cayman','falkland','froya','foroyar','gibraltar'],
        44: ['gotland','gozo','gronland','guernsey','hetland','hitra','man','wight'],
        45: ['jersey','menorca','orknoyggjar','saaremaa','helena','sark','hebridur','ynysmon']}
XS = [57, 355, 653, 951]
for pn, ids in KORT.items():
    p = pdf[pn-1]
    for i, oid in enumerate(ids):
        x = XS[i % 4]; y = 172 if i < 4 else 172 + 419
        clip = pymupdf.Rect(x-4, y, x+172, y+116)
        pm = p.get_pixmap(clip=clip, dpi=200, alpha=False)
        # skera hvítt burtur
        w, h, n, s = pm.width, pm.height, pm.n, pm.samples
        def hvit(px): return all(c > 244 for c in px)
        def px(xx, yy):
            o = (yy*w + xx)*n; return s[o:o+3]
        x0, x1, y0, y1 = w, 0, h, 0
        for yy in range(0, h, 2):
            for xx in range(0, w, 2):
                if not hvit(px(xx, yy)):
                    x0 = min(x0, xx); x1 = max(x1, xx); y0 = min(y0, yy); y1 = max(y1, yy)
        k = 200/72
        r = pymupdf.Rect(clip.x0 + x0/k - .6, clip.y0 + y0/k - .6, clip.x0 + (x1+2)/k + .6, clip.y0 + (y1+2)/k + .6)
        p.get_pixmap(clip=r, dpi=170).save(f'{UT}/myndir/flogg/{oid}.png')
print('fløgg liðug')

# ---- 2. Klipp-myndir ----
for pn, navn in ((83, 'klipp-1'), (85, 'klipp-2'), (87, 'klipp-3')):
    p = pdf[pn-1]
    im = max((i for i in p.get_image_info(xrefs=True) if i['bbox'][1] > 100), key=lambda i: i['width'])
    pm = pymupdf.Pixmap(pdf, im['xref'])
    if pm.n - pm.alpha > 3: pm = pymupdf.Pixmap(pymupdf.csRGB, pm)
    if pm.width > 760:
        f = 760/pm.width
        r = pymupdf.Rect(im['bbox'])
        pm = p.get_pixmap(clip=r, dpi=int(72*760/r.width))
    pm.save(f'{UT}/myndir/{navn}.png')
    print(navn, pm.width, pm.height, 'alpha', pm.alpha)

# ---- 3. Søgan um Klipp (s. 83–87) ----
soga = []
for pn in range(83, 88):
    p = pdf[pn-1]
    for b in sorted(p.get_text('blocks'), key=lambda b: (round(b[0]/300), b[1])):
        t = b[4].replace('\u00ad\n', '').replace('\u00ad', '').replace('-\n', '').replace('\n', ' ')
        t = re.sub(r'\s+', ' ', t).strip()
        if not t or t.isdigit() or t.startswith('Klipp droymir stórar'): continue
        soga.append({'s': pn, 't': t})
json.dump(soga, open(f'{UT}/kelda/soga-ra.json', 'w', encoding='utf-8'), ensure_ascii=False, indent=1)
print('søga:', len(soga), 'brot')

# ---- 4. Næmingaørk uttan svar ----
PRENT = {'hey': [(5, 16)], 'hey-abendingar': [(4, 4)], 'finn-flaggid': [(19, 21)], 'finn-flaggid-abendingar': [(18, 18)],
         'naer-voru-leikirnir': [(23, 24)], 'git-itrottargreinina': [(26, 28)], 'git-gjaldoyrad': [(31, 32)],
         'orvitisoyggjar': [(34, 34)], 'rokna-vid-heidursmerkjum': [(36, 37)], 'finn-duldu-oyggjarnar': [(39, 39)],
         'lita-flaggid': [(41, 41)], 'oyggjatrumfar': [(43, 45)], 'krosstol': [(47, 47)], 'oyggjabingo': [(50, 50)],
         'rokna-heidursmerki': [(52, 53)], 'oyggjakrossord': [(56, 56)], 'gita-rottu-oynna': [(58, 80)],
         'tekna-heidursmerki': [(82, 82)], 'klipp-sogan': [(83, 87)]}
for navn, bil in PRENT.items():
    d = pymupdf.open()
    for a, b in bil: d.insert_pdf(pdf, from_page=a-1, to_page=b-1)
    d.save(f'{UT}/prent/{navn}.pdf', garbage=4, deflate=True)
print('prent liðugt')

# ---- 5. Kort ----
geo = json.load(open(sys.argv[2], encoding='utf-8'))
ringar = []
for f in geo['features']:
    g = f['geometry']
    pol = g['coordinates'] if g['type'] == 'MultiPolygon' else [g['coordinates']]
    for po in pol: ringar.append(po[0])
rad = math.radians
# heimskúla (ortografisk)
F0, L0, R, C = rad(18), rad(-25), 300, 310
def kula(lon, lat):
    la, lo = rad(lat), rad(lon) - L0
    cosc = math.sin(F0)*math.sin(la) + math.cos(F0)*math.cos(la)*math.cos(lo)
    x = math.cos(la)*math.sin(lo); y = math.cos(F0)*math.sin(la) - math.sin(F0)*math.cos(la)*math.cos(lo)
    if cosc < 0:
        n = math.hypot(x, y) or 1; x, y = x/n, y/n
    return C + R*x, C - R*y, cosc
def slod(pkt, nd=1):
    ut = []; fyrr = None
    for x, y in pkt:
        q = (round(x, nd), round(y, nd))
        if q != fyrr: ut.append(q); fyrr = q
    if len(ut) < 3: return ''
    return 'M' + 'L'.join(f'{x:g},{y:g}' for x, y in ut) + 'Z'
d1 = []
for r in ringar:
    pr = [kula(lo, la) for lo, la in r]
    if all(c < 0 for _, _, c in pr): continue
    s = slod([(x, y) for x, y, _ in pr], 0)
    if s: d1.append(s)
# Norðurevropa (javnt býtt)
E = dict(lon0=-14, lon1=27, lat0=47.5, lat1=65.5, s=34, k=math.cos(rad(57)))
def evr(lon, lat): return (lon - E['lon0'])*E['k']*E['s'], (E['lat1'] - lat)*E['s']
d2 = []
for r in ringar:
    if not any(E['lon0']-3 < lo < E['lon1']+3 and E['lat0']-3 < la < E['lat1']+3 for lo, la in r): continue
    s = slod([evr(lo, la) for lo, la in r], 1)
    if s: d2.append(s)
# Ermasund
M = dict(lon0=-3.05, lon1=-1.75, lat0=49.05, lat1=49.85, s=200, k=math.cos(rad(49.4)))
def erm(lon, lat): return (lon - M['lon0'])*M['k']*M['s'], (M['lat1'] - lat)*M['s']
d3 = []
for r in ringar:
    if not any(M['lon0']-.5 < lo < M['lon1']+.5 and M['lat0']-.5 < la < M['lat1']+.5 for lo, la in r): continue
    s = slod([evr2 for evr2 in (erm(lo, la) for lo, la in r)], 1)
    if s: d3.append(s)
open(f'{UT}/kort.js', 'w', encoding='utf-8').write(
    '// Gjørt av kelda/byggja.py – landalinjur: Natural Earth (public domain)\n'
    'window.OYL_KORT=' + json.dumps({'kula': ''.join(d1), 'evropa': ''.join(d2), 'ermasund': ''.join(d3),
        'E': E, 'M': M, 'K': dict(f0=18, l0=-25, R=R, C=C)}) + ';\n')
print('kort', len(''.join(d1)), len(''.join(d2)), len(''.join(d3)))

# ---- 6. Litir ----
pm = pdf[0].get_pixmap(dpi=30)
def lit(x, y): return '#%02x%02x%02x' % tuple(pm.pixel(int(x*pm.width), int(y*pm.height))[:3])
print('navy', lit(.2, .2), 'magenta', lit(.8, .97), 'ovast', lit(.8, .02))
pm = pdf[2].get_pixmap(dpi=30); print('ljósablátt', lit(.6, .5))
