# Landalinjur sum longd/breidd til snarandi jarðarknøttin -> heimur.js
# Koyr: python -I kelda/heimur.py <ne_50m_admin_0_countries.geojson>
import sys, json, os
UT = os.path.dirname(os.path.dirname(os.path.abspath(__file__)))
geo = json.load(open(sys.argv[1], encoding='utf-8'))
K = 3  # 1/3 stig
ut = []; n = 0
for f in geo['features']:
    g = f['geometry']
    for po in (g['coordinates'] if g['type'] == 'MultiPolygon' else [g['coordinates']]):
        r = []; fyrr = None
        for lo, la in po[0]:
            q = (round(lo*K), round(la*K))
            if q != fyrr: r.append(q); fyrr = q
        if len(r) > 1 and r[0] == r[-1]: r.pop()
        if len(r) < 3: continue
        ut.append([c for q in r for c in q]); n += len(r)
open(f'{UT}/heimur.js', 'w', encoding='utf-8').write('// Natural Earth (public domain), gjørt av kelda/heimur.py\nwindow.OYL_HEIMUR=' + json.dumps({'k': K, 'ringar': ut}, separators=(',', ':')) + ';\n')
print(len(ut), 'ringar', n, 'punkt')
