# Oyggjaleikir 2027 – heimasíða til skúlatilfarið

Fyrsta skitsa til eina heimasíðu til «Skúlatilfar um oyggjaleikir» (Nám og Ítróttasamband Føroya, 2027). Síðan er ikki liðug, og tekstirnir eru ikki rættlisnir.

## Soleiðis sært tú síðuna

Lat `index.html` upp í einum kaga, ella koyr ein lítlan ambætara í mappuni:

```
python -m http.server 8855
```

og far til `http://localhost:8855`.

## Hvat er á síðuni

- **Jarðarknøtturin.** Vel eina oyggj á knøttinum ella í flaggrondini, so flýgur Klipp hagar úr Føroyum. Kortið við síðuna av vísir flagg, tøl og ein fakta um oynna.
- **Undirvísingartilfar.** Allar 18 uppgávurnar liggja í «Ikki sorterað». Dragið tær í Grunddeild, Miðdeild ella Hádeild. Býtið verður goymt í kaganum. «Vís eitt dømi» leggur eitt uppskot út, og «Avrita býtið» tekur býtið sum tekst.

## Fílurnar

| Fíla | Innihald |
|---|---|
| `index.html`, `stilur.css`, `oyl.js` | Síðan, útsjóndin og kotan |
| `data.js` | Oyggjarnar (tøl, heilsan, gjaldoyra, fakta) og uppgávurnar (heiti, lærugrein, síðutøl, uppskot til deild) |
| `heimur.js` | Landalinjur til jarðarknøttin (Natural Earth, public domain) |
| `myndir/` | Klipp og fløggini, tikin úr PDF-fíluni |
| `prent/` | Næmingaørkini til hvørja uppgávu, uttan svar |
| `A89695_…_korr6.pdf` | Lærarafílan við svarum (korrektur 6) |
| `kelda/` | Python-skriptini, sum taka myndir, ørk og kort úr PDF-fíluni |
| `gamla/` | Fyrsta útgávan av síðuni (uppgávukort, tíðarlinja, súlur, floksleikir) |

Tølini í `data.js` eru úr oyggjatrumfunum (s. 43–45) og oyggjabingo (s. 49). Tvær villur í korr6 eru rættaðar í dátunum: Áland hevur evru og Alderney bretskt pund, og grønlendska heilsanin er «Aluu».

## Tá ið ein nýggj korrektur kemur

Síðutølini í `data.js` og í `kelda/byggja.py` fylgja korr6. Koyr hetta av nýggjum og kanna síðutølini:

```
python kelda/byggja.py <PDF-fílan> <ne_50m_admin_0_countries.geojson>
python kelda/heimur.py <ne_50m_admin_0_countries.geojson>
```

Skriptini krevja PyMuPDF (`pip install pymupdf`). Kortfílan er `ne_50m_admin_0_countries.geojson` frá Natural Earth.

## Eftir at gera

- Skriftirnar (Mona Sans og Source Serif 4) verða heintaðar frá Google Fonts. Tær eiga at liggja saman við síðuni, áðrenn hon verður almenn.
- Deildabýtið er eitt uppskot.
- Hvør uppgáva kann bert liggja í einari deild í senn.
