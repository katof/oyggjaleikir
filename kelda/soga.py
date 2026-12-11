# Søgan um Klipp (s. 83–87) sum reglubrot -> soga.js
import sys, json, re, os, pymupdf
UT = os.path.dirname(os.path.dirname(os.path.abspath(__file__)))
pdf = pymupdf.open(sys.argv[1])
brot = []; nu = ''; fyrr_y = None; fyrr_s = None
for pn in range(83, 88):
    lin = []
    for b in pdf[pn-1].get_text('dict')['blocks']:
        for l in b.get('lines', []):
            t = ''.join(s['text'] for s in l['spans'])
            if l['bbox'][1] < 130 and pn == 83: continue
            if t.strip().isdigit() or not t.strip(): continue
            lin.append((round(l['bbox'][0] / 400), l['bbox'][1], t))
    for sula, y, t in sorted(lin):
        nytt = fyrr_y is not None and fyrr_s == (pn, sula) and y - fyrr_y > 40
        if nytt:
            if nu.strip(): brot.append(nu.strip())
            nu = ''
        if nu.endswith('\u00ad') or nu.endswith('-') and not nu.endswith(' -'): nu = nu.rstrip('\u00ad-') if nu.endswith('\u00ad') else nu
        elif nu: nu += ' '
        nu += t.strip(' ')
        fyrr_y, fyrr_s = y, (pn, sula)
    # síðuskift: halda fram í sama broti, um setningurin ikki er liðugur
    if nu.strip() and re.search(r'[.!?”]$', nu.strip()):
        brot.append(nu.strip()); nu = ''
if nu.strip(): brot.append(nu.strip())
brot = [re.sub(r'\s+', ' ', b.replace('\u00ad', '')).replace('“', '„').replace('”', '“') for b in brot]
brot = [re.sub(r'^- ', '– ', b) for b in brot]
open(f'{UT}/soga.js', 'w', encoding='utf-8').write('window.OYL_SOGA=' + json.dumps(brot, ensure_ascii=False, indent=1) + ';\n')
print(len(brot))
