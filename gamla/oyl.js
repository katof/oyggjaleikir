(function () {
  'use strict';
  var OY = window.OYL_OYGGJAR, KORT = window.OYL_KORT, VERTIR = window.OYL_VERTIR, UPPG = window.OYL_UPPGAVUR;
  var NS = 'http://www.w3.org/2000/svg';
  var HEIMA = OY.filter(function (o) { return o.id === 'foroyar'; })[0];
  var perId = {}; OY.forEach(function (o) { perId[o.id] = o; });
  var $ = function (id) { return document.getElementById(id); };
  var rad = function (g) { return g * Math.PI / 180; };
  var roligt = window.matchMedia('(prefers-reduced-motion: reduce)').matches;

  function el(navn, eginl, foreldur) {
    var e = document.createElementNS(NS, navn);
    for (var k in eginl) e.setAttribute(k, eginl[k]);
    if (foreldur) foreldur.appendChild(e);
    return e;
  }
  function tal(n) {
    var heilt = Math.floor(n), brot = Math.round((n - heilt) * 10);
    var s = String(heilt).replace(/\B(?=(\d{3})+(?!\d))/g, ' ');
    return brot ? s + ',' + brot : s;
  }
  function flagg(id) { return 'myndir/flogg/' + id + '.png'; }

  /* ---------- Niðurteljing ---------- */
  (function () {
    var nu = new Date(), byrjan = new Date(2027, 6, 3), endi = new Date(2027, 6, 9, 23, 59);
    var dagar = Math.ceil((byrjan - new Date(nu.getFullYear(), nu.getMonth(), nu.getDate())) / 864e5);
    if (dagar > 1) { $('dagar').textContent = dagar; }
    else if (dagar === 1) { $('dagar').textContent = '1'; $('dagar-ord').textContent = 'dagur eftir'; }
    else if (nu <= endi) { $('dagar').textContent = ''; $('dagar-ord').textContent = 'Oyggjaleikirnir eru í gongd'; }
    else { $('dagar').parentNode.hidden = true; }
  })();

  /* ---------- Bylgjumynstur í høvdinum ---------- */
  (function () {
    var svg = $('bylgjur'), frae = 7;
    function tilv() { frae = (frae * 16807) % 2147483647; return frae / 2147483647; }
    var midjur = [[1080, 150], [1260, 470], [820, 520], [520, 90], [180, 420], [1420, 60]];
    midjur.forEach(function (m) {
      var a = .16 + tilv() * .12, b = .08 + tilv() * .1, p = tilv() * 6, q = tilv() * 6, n3 = 2 + Math.floor(tilv() * 2);
      for (var ring = 1; ring <= 3; ring++) {
        var r0 = 60 * ring + 20, pkt = [];
        for (var i = 0; i < 48; i++) {
          var t = i / 48 * Math.PI * 2;
          var r = r0 * (1 + a * Math.sin(n3 * t + p) + b * Math.sin(5 * t + q + ring * .5));
          pkt.push([m[0] + r * Math.cos(t) * 1.25, m[1] + r * Math.sin(t)]);
        }
        var d = '';
        for (var j = 0; j < pkt.length; j++) {
          var p0 = pkt[j], p1 = pkt[(j + 1) % pkt.length];
          var mx = (p0[0] + p1[0]) / 2, my = (p0[1] + p1[1]) / 2;
          d += (j ? 'Q' + p0[0].toFixed(0) + ',' + p0[1].toFixed(0) + ' ' : 'M') + mx.toFixed(0) + ',' + my.toFixed(0);
        }
        var f = pkt[0], f1 = pkt[1];
        d += 'Q' + f[0].toFixed(0) + ',' + f[1].toFixed(0) + ' ' + ((f[0] + f1[0]) / 2).toFixed(0) + ',' + ((f[1] + f1[1]) / 2).toFixed(0);
        el('path', { d: d }, svg);
      }
    });
  })();

  /* ---------- Kort ---------- */
  var K = KORT.K, E = KORT.E, M = KORT.M;
  function kula(lon, lat) {
    var f0 = rad(K.f0), la = rad(lat), lo = rad(lon - K.l0);
    var cosc = Math.sin(f0) * Math.sin(la) + Math.cos(f0) * Math.cos(la) * Math.cos(lo);
    var x = Math.cos(la) * Math.sin(lo), y = Math.cos(f0) * Math.sin(la) - Math.sin(f0) * Math.cos(la) * Math.cos(lo);
    return cosc < 0 ? null : [K.C + K.R * x, K.C - K.R * y];
  }
  function evr(lon, lat) { return [(lon - E.lon0) * E.k * E.s, (E.lat1 - lat) * E.s]; }
  var INN = { x: 12, y: 440, b: 170, h: 160 };   // innfelt kort av Ermasundi á Evropakortinum
  function erm(lon, lat) { return [INN.x + (lon - M.lon0) * M.k * M.s, INN.y + (M.lat1 - lat) * M.s]; }
  function iEvr(o) { return o.lon > E.lon0 && o.lon < E.lon1 && o.lat > E.lat0 && o.lat < E.lat1; }
  function iErm(o) { return o.lon > M.lon0 && o.lon < M.lon1 && o.lat > M.lat0 && o.lat < M.lat1; }

  // Stórringur ímillum tvey støð (longd, breidd)
  function storringur(a, b, n) {
    var f1 = rad(a.lat), l1 = rad(a.lon), f2 = rad(b.lat), l2 = rad(b.lon);
    var d = 2 * Math.asin(Math.sqrt(Math.pow(Math.sin((f2 - f1) / 2), 2) + Math.cos(f1) * Math.cos(f2) * Math.pow(Math.sin((l2 - l1) / 2), 2)));
    var ut = [];
    if (!d) return { km: 0, pkt: ut };
    for (var i = 0; i <= n; i++) {
      var t = i / n, A = Math.sin((1 - t) * d) / Math.sin(d), B = Math.sin(t * d) / Math.sin(d);
      var x = A * Math.cos(f1) * Math.cos(l1) + B * Math.cos(f2) * Math.cos(l2);
      var y = A * Math.cos(f1) * Math.sin(l1) + B * Math.cos(f2) * Math.sin(l2);
      var z = A * Math.sin(f1) + B * Math.sin(f2);
      ut.push([Math.atan2(y, x) * 180 / Math.PI, Math.atan2(z, Math.sqrt(x * x + y * y)) * 180 / Math.PI]);
    }
    return { km: d * 6371, pkt: ut };
  }

  var svgK = $('kort-kula'), svgE = $('kort-evropa');
  var lagK = {}, lagE = {}, prikkar = [];

  (function teknaKort() {
    // heimskúlan
    el('circle', { cx: K.C, cy: K.C, r: K.R, 'class': 'hav' }, svgK);
    var klipp = el('clipPath', { id: 'kula-klipp' }, el('defs', {}, svgK));
    el('circle', { cx: K.C, cy: K.C, r: K.R }, klipp);
    var gK = el('g', { 'clip-path': 'url(#kula-klipp)' }, svgK);
    // breiddar- og longdarstrikur
    var net = '';
    for (var la = -60; la <= 60; la += 30) net += strika(function (t) { return [-180 + t * 360, la]; });
    for (var lo = -180; lo < 180; lo += 30) net += strika(function (t) { return [lo, -80 + t * 160]; });
    function strika(f) {
      var d = '', penn = false;
      for (var i = 0; i <= 90; i++) { var q = f(i / 90), p = kula(q[0], q[1]); if (p) { d += (penn ? 'L' : 'M') + p[0].toFixed(1) + ',' + p[1].toFixed(1); penn = true; } else penn = false; }
      return d;
    }
    el('path', { d: net, 'class': 'net' }, gK);
    el('path', { d: KORT.kula, 'class': 'land' }, gK);
    lagK.leid = el('g', {}, gK); lagK.prikkar = el('g', {}, svgK); lagK.fuglur = el('g', {}, svgK); lagK.navn = el('g', {}, svgK);

    // Norðurevropa
    el('path', { d: KORT.evropa, 'class': 'land' }, svgE);
    lagE.leid = el('g', {}, svgE); lagE.prikkar = el('g', {}, svgE);
    // innfelt kort av Ermasundi
    var b = evr(M.lon0, M.lat1), c = evr(M.lon1, M.lat0);
    el('rect', { x: b[0], y: b[1], width: c[0] - b[0], height: c[1] - b[1], 'class': 'innfelt-leid' }, svgE);
    el('path', { d: 'M' + b[0] + ',' + c[1] + 'L' + (INN.x + INN.b) + ',' + INN.y, 'class': 'innfelt-leid' }, svgE);
    var klE = el('clipPath', { id: 'erm-klipp' }, el('defs', {}, svgE));
    el('rect', { x: INN.x, y: INN.y, width: INN.b, height: INN.h }, klE);
    el('rect', { x: INN.x, y: INN.y, width: INN.b, height: INN.h, 'class': 'innfelt-rammi' }, svgE);
    el('path', { d: KORT.ermasund, 'class': 'land', transform: 'translate(' + INN.x + ',' + INN.y + ')', 'clip-path': 'url(#erm-klipp-0)' }, svgE);
    var klE0 = el('clipPath', { id: 'erm-klipp-0' }, svgE.querySelector('defs'));
    el('rect', { x: 0, y: 0, width: INN.b, height: INN.h }, klE0);
    el('text', { x: INN.x + 8, y: INN.y + INN.h - 8, 'class': 'innfelt-heiti' }, svgE).textContent = 'Ermasund';
    lagE.innfelt = el('g', {}, svgE); lagE.fuglur = el('g', {}, svgE); lagE.navn = el('g', {}, svgE);

    OY.forEach(function (o) {
      var heima = o === HEIMA;
      var p = kula(o.lon, o.lat);
      if (p) prikkur(lagK.prikkar, p, iEvr(o) && !heima ? 3.2 : 5.5, o);
      if (iEvr(o)) prikkur(lagE.prikkar, evr(o.lon, o.lat), iErm(o) ? 2.6 : 6.5, o);
      if (iErm(o)) prikkur(lagE.innfelt, erm(o.lon, o.lat), 6.5, o);
    });
    function prikkur(lag, p, r, o) {
      var c = el('circle', { cx: p[0].toFixed(1), cy: p[1].toFixed(1), r: r, 'class': 'prikkur' + (o === HEIMA ? ' heima' : ''), tabindex: 0, role: 'button' }, lag);
      el('title', {}, c).textContent = o.navn;
      c.addEventListener('click', function () { vel(o.id); });
      c.addEventListener('keydown', function (ev) { if (ev.key === 'Enter' || ev.key === ' ') { ev.preventDefault(); vel(o.id); } });
      prikkar.push({ id: o.id, c: c });
    }
  })();

  function tom(g) { while (g.firstChild) g.removeChild(g.firstChild); }
  function slod(pkt) { return pkt.map(function (p, i) { return (i ? 'L' : 'M') + p[0].toFixed(1) + ',' + p[1].toFixed(1); }).join(''); }
  function navn(lag, p, tekst, breidd) {
    var hogra = p[0] < breidd * .6;
    el('text', { x: p[0] + (hogra ? 12 : -12), y: p[1] + 6, 'text-anchor': hogra ? 'start' : 'end', 'class': 'kortnavn' }, lag).textContent = tekst;
  }
  var flogNr = 0;
  function fuglur(lag, pkt, stodd) {
    if (pkt.length < 2) return;
    var u = el('use', { href: '#tjaldur', width: stodd, height: stodd * 2 / 3 }, lag), mitt = ++flogNr, byrjan = null;
    function set(t) {
      var i = Math.min(pkt.length - 2, Math.floor(t * (pkt.length - 1))), a = pkt[i], b = pkt[i + 1];
      var k = t * (pkt.length - 1) - i, x = a[0] + (b[0] - a[0]) * k, y = a[1] + (b[1] - a[1]) * k;
      var vinstra = pkt[pkt.length - 1][0] < pkt[0][0];
      u.setAttribute('transform', 'translate(' + x.toFixed(1) + ',' + y.toFixed(1) + ') scale(' + (vinstra ? -1 : 1) + ',1) translate(' + (-stodd / 2) + ',' + (-stodd / 3) + ')');
    }
    if (roligt) { set(1); return; }
    function stig(ts) {
      if (mitt !== flogNr && mitt !== flogNr - 1) return;
      if (byrjan === null) byrjan = ts;
      var t = Math.min(1, (ts - byrjan) / 1800);
      set(t < .5 ? 2 * t * t : 1 - Math.pow(-2 * t + 2, 2) / 2);
      if (t < 1) requestAnimationFrame(stig);
    }
    set(0); requestAnimationFrame(stig);
  }

  var valt = null;
  function vel(id) {
    valt = id;
    var o = perId[id], heima = o === HEIMA;
    Array.prototype.forEach.call($('oyggjaval').children, function (b) { b.classList.toggle('valt', b.dataset.id === id); b.setAttribute('aria-pressed', b.dataset.id === id); });
    prikkar.forEach(function (p) { p.c.classList.toggle('valt', p.id === id && !heima); });
    [lagK, lagE].forEach(function (l) { tom(l.leid); tom(l.fuglur); tom(l.navn); });
    var leid = storringur(HEIMA, o, 60);

    // heimskúlan
    var pK = leid.pkt.map(function (q) { return kula(q[0], q[1]); }).filter(Boolean);
    if (pK.length > 1) el('path', { d: slod(pK), 'class': 'flogleid' }, lagK.leid);
    navn(lagK.navn, kula(HEIMA.lon, HEIMA.lat), 'Føroyar', 620);
    var pk = kula(o.lon, o.lat);
    if (!heima && pk && !iEvr(o)) { navn(lagK.navn, pk, o.navn, 620); }
    if (!heima && !iEvr(o)) fuglur(lagK.fuglur, pK, 46);

    // Norðurevropa
    var pE = leid.pkt.map(function (q) { return evr(q[0], q[1]); });
    if (!heima) el('path', { d: slod(pE), 'class': 'flogleid' }, lagE.leid);
    navn(lagE.navn, evr(HEIMA.lon, HEIMA.lat), 'Føroyar', 760);
    if (!heima && iEvr(o)) {
      navn(lagE.navn, iErm(o) ? erm(o.lon, o.lat) : evr(o.lon, o.lat), o.navn, iErm(o) ? 100 : 760);
      fuglur(lagE.fuglur, pE, 50);
    }
    visKort(o, leid.km);
  }

  function visKort(o, km) {
    var heima = o === HEIMA, hmfolk = o.hm / o.folk * 10000;
    var kmRund = Math.round(km / 10) * 10, timar = km / 50;
    var tid = timar < 48 ? 'Umleið ' + tal(Math.round(timar)) + ' tímar' : 'Umleið ' + tal(Math.round(timar)) + ' tímar – tað eru ' + tal(Math.round(timar / 24)) + ' samdøgur';
    var h = '<div class="ok-flagg"><img src="' + flagg(o.id) + '" alt="Flaggið hjá ' + o.navn + '"></div><div class="ok-inni">' +
      '<h3>' + o.navn + '</h3>' +
      '<p class="ok-heilsan">' + o.heilsan + '!<small>Soleiðis heilsa tey á ' + malOrd(o.mal) + '</small></p>' +
      '<dl class="ok-tol">' +
      '<dt data-deildir="mh">Gjaldoyra</dt><dd data-deildir="mh">' + o.gjaldoyra + '</dd>' +
      '<dt>Fólkatal</dt><dd>' + tal(o.folk) + '</dd>' +
      '<dt>Stødd</dt><dd>' + tal(o.stodd) + ' km²</dd>' +
      '<dt>Heiðursmerki í 2025</dt><dd>' + o.hm + '</dd>' +
      '<dt data-deildir="h">Fyri hvørjar 10 000 íbúgvar</dt><dd data-deildir="h">' + tal(Math.round(hmfolk * 10) / 10) + ' heiðursmerki</dd>' +
      '<dt data-deildir="mh">Limur síðan</dt><dd data-deildir="mh">' + o.limur + '</dd>' +
      '</dl><p class="ok-fakta">' + o.fakta + '</p>';
    if (heima) h += '<div class="ok-flog"><p><strong>Her verða oyggjaleikirnir í 2027.</strong></p></div>';
    else h += '<div class="ok-flog"><p><strong>' + tal(kmRund) + ' km</strong> úr Føroyum, beina leið.</p>' +
      '<p data-deildir="mh">Klipp flýgur umleið 50 km um tíman. Hvussu leingi er Klipp um at flúgva hagar?</p>' +
      '<button type="button" class="knottur" data-deildir="mh" id="ok-svar-knottur">Vís svarið</button>' +
      '<p id="ok-svar" hidden><strong>' + tid + '</strong></p></div>';
    $('oyggjakort').innerHTML = h + '</div>';
    var k = $('ok-svar-knottur');
    if (k) k.addEventListener('click', function () { $('ok-svar').hidden = false; k.hidden = true; });
  }
  function malOrd(m) {
    return { 'enskt': 'enskum', 'svenskt': 'svenskum', 'norskt bókmál': 'norskum', 'føroyskt': 'føroyskum', 'maltiskt': 'maltiskum', 'grønlendskt': 'grønlendskum',
      'spanskt': 'sponskum', 'estiskt': 'estiskum', 'skotskt gæliskt': 'skotskum gæliskum', 'walisiskt': 'walisiskum' }[m] || m;
  }

  (function () {
    var val = $('oyggjaval');
    OY.forEach(function (o) {
      var b = document.createElement('button');
      b.type = 'button'; b.dataset.id = o.id;
      b.innerHTML = '<img src="' + flagg(o.id) + '" alt="">' + o.navn;
      b.addEventListener('click', function () { vel(o.id); });
      val.appendChild(b);
    });
  })();

  /* ---------- Uppgávur ---------- */
  var IMYND = {
    'hey': '<path class="im-h" d="M8 12h40v28H26l-10 9v-9H8z"/><text class="im-t" x="28" y="33" font-size="17" text-anchor="middle">Hey</text><circle class="im-f" cx="52" cy="14" r="6"/>',
    'finn-flaggid': '<path class="im-l" d="M14 56V8"/><path class="im-h" d="M14 10h36v24H14z"/><path class="im-f" d="M24 10h7v24h-7z"/><path class="im-f" d="M14 18.5h36v7H14z"/>',
    'lita-flaggid': '<path class="im-h" d="M6 16h34v24H6z"/><path class="im-l" d="M16 16v24M22 16v24M6 25h34M6 31h34"/><path class="im-f" d="M38 50l14-30 8 4-14 30-9 4z"/><path class="im-n" d="M37 54l1-8 8 4z"/>',
    'klipp-sogan': '<use href="#tjaldur" x="2" y="10" width="60" height="40"/>',
    'tekna-heidursmerki': '<path class="im-b" d="M18 4h10l6 20h-8z"/><path class="im-f" d="M46 4H36l-6 20h8z"/><circle class="im-h" cx="32" cy="40" r="17"/><circle class="im-l" cx="32" cy="40" r="10" stroke-dasharray="3 5"/>',
    'git-utgerdina': '<path class="im-h" d="M8 26h48v30H8z"/><path class="im-l" d="M8 26l8-12h32l8 12"/><text class="im-t" x="32" y="50" font-size="24" text-anchor="middle" fill="#c32d88" style="fill:#c32d88">?</text>',
    'rokna-vid-heidursmerkjum': '<circle cx="14" cy="24" r="10" fill="#b9713a"/><circle cx="32" cy="24" r="10" fill="#a9b0bd"/><circle cx="50" cy="24" r="10" fill="#e0a81c"/><path class="im-l" d="M20 46h8M24 42v8M36 44h8M36 49h8"/>',
    'naer-voru-leikirnir': '<path class="im-l" d="M4 32h56"/><circle class="im-n" cx="12" cy="32" r="5"/><circle class="im-n" cx="26" cy="32" r="5"/><circle class="im-h" cx="40" cy="32" r="5"/><circle class="im-f" cx="54" cy="32" r="6"/><text class="im-t" x="12" y="20" font-size="11" text-anchor="middle">1985</text><text class="im-t" x="52" y="54" font-size="11" text-anchor="middle">2027</text>',
    'git-itrottargreinina': '<circle class="im-h" cx="24" cy="26" r="16"/><path class="im-l" d="M12 15q10 11 0 22M36 15q-10 11 0 22"/><path class="im-l" d="M40 40l16 16"/><circle class="im-f" cx="50" cy="16" r="7"/>',
    'orvitisoyggjar': '<g transform="rotate(-12 16 28)"><path class="im-h" d="M6 18h20v20H6z"/><text class="im-t" x="16" y="34" font-size="17" text-anchor="middle">K</text></g><g transform="rotate(9 34 36)"><path class="im-h" d="M24 26h20v20H24z"/><text class="im-t" x="34" y="42" font-size="17" text-anchor="middle">A</text></g><g transform="rotate(-6 50 24)"><path class="im-h" d="M40 14h20v20H40z"/><text class="im-t" x="50" y="30" font-size="17" text-anchor="middle" style="fill:#c32d88">S</text></g>',
    'finn-duldu-oyggjarnar': '<path class="im-h" d="M6 6h36v36H6z"/><path class="im-l" d="M18 6v36M30 6v36M6 18h36M6 30h36" stroke-width="1.5"/><path class="im-f" d="M6 18h36v12H6z" opacity=".35"/><circle class="im-h" cx="42" cy="42" r="11"/><path class="im-l" d="M50 50l9 9" stroke-width="5"/>',
    'krosstol': '<path class="im-l" d="M10 6v48h48"/><path class="im-l" d="M10 42h48M10 30h48M10 18h48M22 6v48M34 6v48M46 6v48" stroke-width="1.2"/><circle class="im-f" cx="34" cy="18" r="6"/>',
    'rokna-heidursmerki': '<path class="im-b" d="M16 4h9l5 14h-8z"/><path class="im-f" d="M42 4h-9l-5 14h8z"/><circle cx="29" cy="30" r="13" fill="#e0a81c"/><path class="im-l" d="M8 52h12M14 46v12M44 50h14M44 56h14"/>',
    'git-gjaldoyrad': '<ellipse class="im-h" cx="24" cy="46" rx="18" ry="7"/><ellipse class="im-h" cx="24" cy="38" rx="18" ry="7"/><ellipse class="im-h" cx="24" cy="30" rx="18" ry="7"/><circle class="im-f" cx="46" cy="20" r="13"/><text x="46" y="26" font-size="17" text-anchor="middle" font-weight="800" fill="#fff" font-family="sans-serif">£</text>',
    'oyggjatrumfar': '<g transform="rotate(-10 22 34)"><path class="im-h" d="M8 12h28v42H8z"/></g><g transform="rotate(8 40 32)"><path class="im-h" d="M26 10h28v42H26z"/><path class="im-f" d="M31 15h18v11H31z"/><path class="im-l" d="M31 34h18M31 40h18M31 46h12" stroke-width="2"/></g>',
    'oyggjabingo': '<path class="im-h" d="M6 12h52v40H6z"/><path class="im-l" d="M19 12v40M32 12v40M45 12v40M6 25.300h52M6 38.700h52" stroke-width="1.6"/><path class="im-l" d="M9 15l7 7M16 15l-7 7M35 28l7 8M42 28l-7 8M48 42l7 7M55 42l-7 7" stroke="#c32d88" style="stroke:#c32d88"/>',
    'oyggjakrossord': '<path class="im-h" d="M6 22h52v14H6z"/><path class="im-h" d="M26 6h14v52H26z"/><path class="im-l" d="M19 22v14M45 22v14M26 22h14M26 36h14M26 46h14" stroke-width="1.6"/><text class="im-t" x="33" y="34" font-size="14" text-anchor="middle" style="fill:#c32d88">Ø</text>',
    'gita-rottu-oynna': '<path class="im-b" d="M14 30c-2-10 6-20 16-18 6-8 20-2 18 8 8 4 8 16-2 20 0 10-14 14-20 6-8 4-16-6-12-16z"/><text x="31" y="42" font-size="26" text-anchor="middle" font-weight="800" fill="#fff" font-family="sans-serif">?</text>'
  };
  var DEILDANAVN = { g: 'Grunddeild', m: 'Miðdeild', h: 'Hádeild' };
  (function () {
    var net = $('uppgavunet');
    UPPG.forEach(function (u) {
      var a = document.createElement('article');
      a.className = 'uppgava'; a.dataset.deildir = u.deild;
      var deildir = u.deild.split('').map(function (d) { return DEILDANAVN[d]; }).join(' · ');
      var h = '<svg class="imynd" viewBox="0 0 64 64" aria-hidden="true">' + (IMYND[u.id] || '') + '</svg>' +
        '<h3>' + u.heiti + '</h3><p class="hvat">' + u.hvat + '</p>' +
        '<p class="merki"><b>' + u.fak + '</b> · ' + deildir + '</p><div class="leinkir">';
      if (u.sidur) h += '<a href="prent/' + u.id + '.pdf">PDF til prent <span>s. ' + u.sidur + '</span></a>';
      if (u.eyka) h += '<a href="prent/' + u.eyka[0] + '.pdf">' + u.eyka[1] + ' <span>PDF</span></a>';
      if (u.talva) h += '<a class="talva" href="#' + u.talva[0] + '">' + u.talva[1] + '</a>';
      h += '</div>';
      if (u.einki) h += '<p class="svar">Einki at prenta. Vegleiðingin stendur á s. ' + u.svar + ' í lærarafíluni.</p>';
      else if (u.svar) h += '<p class="svar">Svar: s. ' + u.svar + ' í lærarafíluni</p>';
      a.innerHTML = h;
      net.appendChild(a);
    });
  })();

  /* ---------- Deildir ---------- */
  (function () {
    var knottar = document.querySelectorAll('.deildir button');
    function set(d, goym) {
      document.body.dataset.deild = d;
      Array.prototype.forEach.call(knottar, function (b) { b.classList.toggle('valt', b.dataset.deild === d); b.setAttribute('aria-pressed', b.dataset.deild === d); });
      if (goym) { try { localStorage.setItem('oyl-deild', d); } catch (e) {} }
      var valdur = document.querySelector('#sm-val button.valt');
      if (valdur && getComputedStyle(valdur).display === 'none') document.querySelector('#sm-val button').click();
    }
    Array.prototype.forEach.call(knottar, function (b) { b.addEventListener('click', function () { set(b.dataset.deild, true); }); });
    var fyrr = null; try { fyrr = localStorage.getItem('oyl-deild'); } catch (e) {}
    window.OYL_setDeild = set;
    if (fyrr && 'gmha'.indexOf(fyrr) >= 0) document.addEventListener('DOMContentLoaded', function () { set(fyrr); });
  })();

  /* ---------- Tíðarlinja ---------- */
  (function () {
    var tl = $('tl'), oll = false;
    VERTIR.forEach(function (v, i) {
      var o = perId[v[1]], li = document.createElement('li'), b = document.createElement('button');
      b.type = 'button';
      if (v[0] === 2023) li.className = 'glopp';
      if (v[0] === 2027) li.className = 'heima';
      b.innerHTML = '<span class="tl-flagg">' + (o ? '<img src="' + flagg(o.id) + '" alt="">' : '<span>' + v[1] + '</span>') + '</span>' +
        '<span class="tl-navn">' + (o ? o.navn : v[1]) + '</span><span class="tl-ar">????</span>';
      b.addEventListener('click', function () { vis(b, v[0], !b.classList.contains('vist')); });
      li.appendChild(b); tl.appendChild(li);
      if (i === 0 || v[0] === 2027) vis(b, v[0], true);
    });
    function vis(b, ar, ja) { b.classList.toggle('vist', ja); b.querySelector('.tl-ar').textContent = ja ? ar : '????'; }
    $('tl-skift').addEventListener('click', function () {
      oll = !oll;
      Array.prototype.forEach.call(tl.querySelectorAll('button'), function (b, i) { vis(b, VERTIR[i][0], oll || i === 0 || i === VERTIR.length - 1); });
      this.textContent = oll ? 'Goym árstølini' : 'Vís árstølini';
    });
    $('tl-svar-knottur').addEventListener('click', function () { $('tl-svar').hidden = false; this.hidden = true; });
  })();

  /* ---------- Sammeting ---------- */
  (function () {
    var MAT = {
      folk: { f: function (o) { return o.folk; }, eind: '', sp: 'Hvør oyggj hevur hægsta fólkatalið? Og hvør hevur tað lægsta?' },
      stodd: { f: function (o) { return o.stodd; }, eind: ' km²', sp: 'Hvør oyggj er størst? Royn eisini uttan Grønland.' },
      hm: { f: function (o) { return o.hm; }, eind: '', sp: 'Hvør oyggj vann flest heiðursmerki í Orknoyggjum í 2025?' },
      hmfolk: { f: function (o) { return Math.round(o.hm / o.folk * 100000) / 10; }, eind: '', sp: 'Hvør vann flest heiðursmerki, tá ið vit taka fólkatalið við? Hví broytist raðfylgjan?' }
    };
    var nu = 'folk', sulur = $('sm-sulur'), gron = $('sm-gron');
    function tekna() {
      var m = MAT[nu], listi = OY.filter(function (o) { return !(nu === 'stodd' && gron.checked && o.id === 'gronland'); })
        .map(function (o) { return { o: o, v: m.f(o) }; }).sort(function (a, b) { return b.v - a.v; });
      var mest = listi[0].v || 1;
      $('sm-gron-label').hidden = nu !== 'stodd';
      $('sm-spurningur').textContent = m.sp;
      sulur.innerHTML = listi.map(function (r) {
        return '<div class="sm-rad' + (r.o === HEIMA ? ' heima' : '') + '"><img src="' + flagg(r.o.id) + '" alt=""><span class="sm-navn">' + r.o.navn + '</span>' +
          '<span class="sm-braut"><span class="sm-sula" style="width:' + (r.v / mest * 78).toFixed(2) + '%"></span><span class="sm-tal">' + tal(r.v) + m.eind + '</span></span></div>';
      }).join('');
    }
    Array.prototype.forEach.call(document.querySelectorAll('#sm-val button'), function (b) {
      b.addEventListener('click', function () {
        nu = b.dataset.mat;
        Array.prototype.forEach.call(document.querySelectorAll('#sm-val button'), function (x) { x.classList.toggle('valt', x === b); x.setAttribute('aria-pressed', x === b); });
        tekna();
      });
    });
    gron.addEventListener('change', tekna);
    tekna();
  })();

  /* ---------- Floksleikir ---------- */
  (function () {
    var lid = [], LYK = 'oyl-floksleikir';
    try { lid = JSON.parse(localStorage.getItem(LYK)) || []; } catch (e) {}
    lid = lid.filter(function (l) { return perId[l.id]; });
    var sel = $('fl-oyggj'), kropp = $('fl-kropp');
    function goym() { try { localStorage.setItem(LYK, JSON.stringify(lid)); } catch (e) {} }
    function tekna() {
      sel.innerHTML = OY.filter(function (o) { return !lid.some(function (l) { return l.id === o.id; }); })
        .map(function (o) { return '<option value="' + o.id + '">' + o.navn + '</option>'; }).join('');
      $('fl-legg').disabled = !sel.options.length;
      var rada = lid.slice().sort(function (a, b) { return b.g - a.g || b.s - a.s || b.b - a.b; });
      kropp.innerHTML = rada.map(function (l, i) {
        var o = perId[l.id];
        function tel(slag, navn) {
          return '<td><span class="fl-tel"><button type="button" data-id="' + l.id + '" data-slag="' + slag + '" data-d="-1" aria-label="Tak eitt ' + navn + ' frá ' + o.navn + '">−</button>' +
            '<output>' + l[slag] + '</output><button type="button" data-id="' + l.id + '" data-slag="' + slag + '" data-d="1" aria-label="Gev ' + o.navn + ' eitt ' + navn + '">+</button></span></td>';
        }
        return '<tr><td class="fl-nr">' + (i + 1) + '</td><td class="fl-lid"><span><img src="' + flagg(o.id) + '" alt="">' + o.navn + '</span></td>' +
          tel('g', 'gullheiðursmerki') + tel('s', 'silvurheiðursmerki') + tel('b', 'bronsuheiðursmerki') +
          '<td>' + (l.g + l.s + l.b) + '</td><td><button type="button" class="fl-burtur" data-burtur="' + l.id + '" aria-label="Tak ' + o.navn + ' av talvuni">×</button></td></tr>';
      }).join('');
      $('fl-tomt').hidden = lid.length > 0;
    }
    $('fl-legg').addEventListener('click', function () { if (sel.value) { lid.push({ id: sel.value, g: 0, s: 0, b: 0 }); goym(); tekna(); } });
    $('fl-byrja').addEventListener('click', function () { lid = []; goym(); tekna(); });
    kropp.addEventListener('click', function (ev) {
      var b = ev.target.closest('button'); if (!b) return;
      if (b.dataset.burtur) lid = lid.filter(function (l) { return l.id !== b.dataset.burtur; });
      else { var l = lid.filter(function (x) { return x.id === b.dataset.id; })[0]; l[b.dataset.slag] = Math.max(0, l[b.dataset.slag] + Number(b.dataset.d)); }
      goym(); tekna();
    });
    tekna();
  })();

  /* ---------- Søgan ---------- */
  (function () {
    var s = window.OYL_SOGA || [];
    $('soga-inni').innerHTML = '<div class="soga-tekstur">' + s.map(function (b) { return '<p>' + b + '</p>'; }).join('') + '</div>' +
      '<div class="soga-myndir"><img src="myndir/klipp-2.png" alt="Klipp á flogi"><img src="myndir/klipp-3.png" alt="Klipp heilsar við báðum veingjum"></div>';
  })();

  vel('foroyar');
})();
