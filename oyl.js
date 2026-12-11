(function () {
  'use strict';
  var OY = window.OYL_OYGGJAR, HEIMUR = window.OYL_HEIMUR;
  var perId = {}; OY.forEach(function (o) { perId[o.id] = o; });
  var HEIMA = perId.foroyar;
  var $ = function (id) { return document.getElementById(id); };
  var roligt = window.matchMedia('(prefers-reduced-motion: reduce)').matches;
  var RAD = Math.PI / 180;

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
    if (dagar > 1) $('dagar').textContent = dagar;
    else if (dagar === 1) { $('dagar').textContent = '1'; $('dagar-ord').textContent = 'dagur eftir'; }
    else if (nu <= endi) { $('dagar').textContent = ''; $('dagar-ord').textContent = 'Oyggjaleikirnir eru í gongd'; }
    else $('dagar').parentNode.hidden = true;
  })();

  /* ---------- Bylgjumynstur ---------- */
  (function () {
    var svg = $('bylgjur'), frae = 7, NS = 'http://www.w3.org/2000/svg';
    function tilv() { frae = (frae * 16807) % 2147483647; return frae / 2147483647; }
    [[1180, 180], [1440, 620], [900, 760], [520, 110], [160, 520], [1560, 80], [420, 980], [1150, 1020]].forEach(function (m) {
      var a = .16 + tilv() * .12, b = .08 + tilv() * .1, p = tilv() * 6, q = tilv() * 6, n3 = 2 + Math.floor(tilv() * 2);
      for (var ring = 1; ring <= 3; ring++) {
        var r0 = 64 * ring + 20, pkt = [], d = '';
        for (var i = 0; i < 48; i++) {
          var t = i / 48 * Math.PI * 2, r = r0 * (1 + a * Math.sin(n3 * t + p) + b * Math.sin(5 * t + q + ring * .5));
          pkt.push([m[0] + r * Math.cos(t) * 1.25, m[1] + r * Math.sin(t)]);
        }
        for (var j = 0; j <= pkt.length; j++) {
          var p0 = pkt[j % pkt.length], p1 = pkt[(j + 1) % pkt.length];
          d += (j ? 'Q' + p0[0].toFixed(0) + ',' + p0[1].toFixed(0) + ' ' : 'M') + ((p0[0] + p1[0]) / 2).toFixed(0) + ',' + ((p0[1] + p1[1]) / 2).toFixed(0);
        }
        var e = document.createElementNS(NS, 'path'); e.setAttribute('d', d); svg.appendChild(e);
      }
    });
  })();

  /* ---------- Rokning á kúlu ---------- */
  function vek(lon, lat) { var lo = lon * RAD, la = lat * RAD, c = Math.cos(la); return [c * Math.cos(lo), c * Math.sin(lo), Math.sin(la)]; }
  function prikk(a, b) { return a[0] * b[0] + a[1] * b[1] + a[2] * b[2]; }
  function norm(a) { var l = Math.sqrt(prikk(a, a)) || 1; return [a[0] / l, a[1] / l, a[2] / l]; }
  function slerp(a, b, t) {
    var w = Math.acos(Math.max(-1, Math.min(1, prikk(a, b))));
    if (w < 1e-6) return a;
    var A = Math.sin((1 - t) * w) / Math.sin(w), B = Math.sin(t * w) / Math.sin(w);
    return [A * a[0] + B * b[0], A * a[1] + B * b[1], A * a[2] + B * b[2]];
  }
  function km(a, b) { return Math.acos(Math.max(-1, Math.min(1, prikk(a, b)))) * 6371; }
  OY.forEach(function (o) { o.v = vek(o.lon, o.lat); });

  // landið sum eindarvektorar
  var LAND = HEIMUR.ringar.map(function (r) {
    var n = r.length / 2, f = new Float32Array(n * 3);
    for (var i = 0; i < n; i++) { var v = vek(r[2 * i] / HEIMUR.k, r[2 * i + 1] / HEIMUR.k); f[3 * i] = v[0]; f[3 * i + 1] = v[1]; f[3 * i + 2] = v[2]; }
    return f;
  });
  var NET = (function () {
    var ut = [], lo, la, l;
    for (la = -60; la <= 60; la += 30) { l = []; for (lo = -180; lo <= 180; lo += 4) l.push(vek(lo, la)); ut.push(l); }
    for (lo = -180; lo < 180; lo += 30) { l = []; for (la = -84; la <= 84; la += 4) l.push(vek(lo, la)); ut.push(l); }
    return ut;
  })();

  /* ---------- Støðan ---------- */
  var lerft = $('knottur'), ctx = lerft.getContext('2d'), rammi = $('knottur-rammi');
  var klipp = $('klipp'), bobla = $('klipp-bobla');
  var W = 600, R = 270, CX = 300, CY = 300, dpr = 1;
  var myndavel = norm(vek(-14, 50));        // hvar vit hyggja
  var E = [0, 1, 0], N = [0, 0, 1], F = myndavel;
  var fuglur = HEIMA.v, fra = HEIMA.v, til = HEIMA, flogT = 1, flogByrjan = 0, flogTid = 1, legKm = 0;
  var slodir = [];                           // farnar leiðir
  var kmTils = 0, vitjad = { foroyar: true };
  var fylg = true, vinstra = false, skitin = true;

  function setMyndavel(v) {
    var lat = Math.asin(Math.max(-1, Math.min(1, v[2]))), lon = Math.atan2(v[1], v[0]);
    lat = Math.max(-78 * RAD, Math.min(78 * RAD, lat));
    F = [Math.cos(lat) * Math.cos(lon), Math.cos(lat) * Math.sin(lon), Math.sin(lat)];
    E = [-Math.sin(lon), Math.cos(lon), 0];
    N = [-Math.sin(lat) * Math.cos(lon), -Math.sin(lat) * Math.sin(lon), Math.cos(lat)];
    myndavel = F; skitin = true;
  }
  setMyndavel(myndavel);
  function skiggi(v) { return [CX + R * prikk(v, E), CY - R * prikk(v, N), prikk(v, F)]; }

  function stodd() {
    var b = rammi.clientWidth || 600;
    dpr = Math.min(1.5, window.devicePixelRatio || 1);
    W = b; CX = CY = b / 2; R = b * .47;
    lerft.width = lerft.height = Math.round(b * dpr); skitin = true;
  }
  stodd();
  if (window.ResizeObserver) new ResizeObserver(stodd).observe(rammi); else window.addEventListener('resize', stodd);

  /* ---------- Tekning ---------- */
  function linja(pkt, byrjan, endi) {
    var penn = false;
    for (var i = byrjan; i <= endi; i++) {
      var s = skiggi(pkt[i]);
      if (s[2] > 0) { if (penn) ctx.lineTo(s[0], s[1]); else ctx.moveTo(s[0], s[1]); penn = true; } else penn = false;
    }
  }
  function leid(a, b, n) { var ut = []; for (var i = 0; i <= n; i++) ut.push(norm(slerp(a, b, i / n))); return ut; }

  function tekna(ts) {
    ctx.setTransform(dpr, 0, 0, dpr, 0, 0);
    ctx.clearRect(0, 0, W, W);
    var k = R / 300;

    // havið
    var g = ctx.createRadialGradient(CX - R * .3, CY - R * .35, R * .1, CX, CY, R);
    g.addColorStop(0, '#2f3ba0'); g.addColorStop(1, '#161b56');
    ctx.beginPath(); ctx.arc(CX, CY, R, 0, 7); ctx.fillStyle = g; ctx.fill();
    ctx.lineWidth = 6 * k; ctx.strokeStyle = 'rgba(255,255,255,.16)'; ctx.stroke();

    ctx.save(); ctx.beginPath(); ctx.arc(CX, CY, R, 0, 7); ctx.clip();
    // netið
    ctx.beginPath(); NET.forEach(function (l) { linja(l, 0, l.length - 1); });
    ctx.lineWidth = 1; ctx.strokeStyle = 'rgba(255,255,255,.09)'; ctx.stroke();

    // landið
    ctx.beginPath();
    var ex = E[0], ey = E[1], nx = N[0], ny = N[1], nz = N[2], fx = F[0], fy = F[1], fz = F[2];
    for (var r = 0; r < LAND.length; r++) {
      var f = LAND[r], n = f.length, sjonligt = false, i;
      for (i = 0; i < n; i += 3) if (f[i] * fx + f[i + 1] * fy + f[i + 2] * fz > 0) { sjonligt = true; break; }
      if (!sjonligt) continue;
      for (i = 0; i < n; i += 3) {
        var x = f[i] * ex + f[i + 1] * ey, y = f[i] * nx + f[i + 1] * ny + f[i + 2] * nz;
        if (f[i] * fx + f[i + 1] * fy + f[i + 2] * fz < 0) { var l = Math.sqrt(x * x + y * y) || 1; x /= l; y /= l; }
        if (i) ctx.lineTo(CX + R * x, CY - R * y); else ctx.moveTo(CX + R * x, CY - R * y);
      }
      ctx.closePath();
    }
    ctx.fillStyle = '#dfe5ff'; ctx.fill();

    // farnar leiðir
    ctx.lineCap = 'round';
    ctx.beginPath(); slodir.forEach(function (s) { linja(s, 0, s.length - 1); });
    ctx.lineWidth = 3 * k; ctx.strokeStyle = 'rgba(195,45,136,.55)'; ctx.stroke();
    // leiðin, sum Klipp flýgur nú
    if (flogT < 1) {
      var nu = leid(fra, til.v, 60), komid = Math.max(1, Math.round(flogT * 60));
      ctx.beginPath(); linja(nu, komid, 60); ctx.setLineDash([2 * k, 9 * k]); ctx.lineWidth = 3 * k; ctx.strokeStyle = 'rgba(29,35,86,.6)'; ctx.stroke();
      ctx.setLineDash([]); ctx.beginPath(); linja(nu, 0, komid); ctx.lineWidth = 4 * k; ctx.strokeStyle = '#c32d88'; ctx.stroke();
    }

    // oyggjarnar
    OY.forEach(function (o) {
      var s = skiggi(o.v); if (s[2] <= 0.02) return;
      var mal = o === til, r0 = (o === HEIMA ? 7 : 5.5) * Math.max(.8, k);
      ctx.beginPath(); ctx.arc(s[0], s[1], r0, 0, 7);
      ctx.fillStyle = vitjad[o.id] || mal ? '#ffd23f' : '#c32d88'; ctx.fill();
      ctx.lineWidth = 2.5; ctx.strokeStyle = vitjad[o.id] || mal ? '#1d2356' : '#fff'; ctx.stroke();
    });
    ctx.restore();

    // nøvn
    ctx.font = 'condensed 800 ' + Math.round(22 * Math.max(.75, k)) + 'px "Mona Sans", "Arial Narrow", sans-serif';
    ctx.lineJoin = 'round'; ctx.textBaseline = 'middle';
    [HEIMA, til].forEach(function (o, i) {
      if (i && o === HEIMA) return;
      var s = skiggi(o.v); if (s[2] <= 0.05) return;
      if (o === til && flogT >= 1) return;               // talubløðran sigur frá, tá ið Klipp er komið
      if (o === HEIMA && km(fuglur, HEIMA.v) < 900) return; // Klipp stendur fyri navninum
      var vm = s[0] > CX + R * .45; ctx.textAlign = vm ? 'right' : 'left';
      var x = s[0] + (vm ? -13 : 13) * k, y = s[1] + 16 * k;
      ctx.lineWidth = 5; ctx.strokeStyle = '#1d2356'; ctx.strokeText(o.navn, x, y);
      ctx.fillStyle = '#fff'; ctx.fillText(o.navn, x, y);
    });
  }

  /* ---------- Klipp ---------- */
  function setKlipp(ts) {
    var s = skiggi(fuglur), flyg = flogT < 1;
    if (s[2] <= 0) { klipp.style.opacity = 0; return; }
    var h = flyg ? Math.sin(Math.PI * flogT) : 0;
    var x = CX + (s[0] - CX) * (1 + .05 * h), y = CY + (s[1] - CY) * (1 + .05 * h) - 30 * h * (R / 300);
    klipp.style.opacity = 1;
    klipp.style.transform = 'translate(' + x.toFixed(1) + 'px,' + y.toFixed(1) + 'px) scale(' + (1 + .28 * h).toFixed(3) + ')';
    klipp.classList.toggle('flyg', flyg);
    klipp.classList.toggle('vinstra', vinstra);
    if (flyg) {                                            // skuggin á jørðini
      ctx.setTransform(dpr, 0, 0, dpr, 0, 0);
      ctx.beginPath(); ctx.ellipse(s[0], s[1] + 6, 20 * (1 - .4 * h), 7 * (1 - .4 * h), 0, 0, 7); ctx.fillStyle = 'rgba(15,18,60,.28)'; ctx.fill();
    }
  }

  function flugv(o, avBrukara) {
    if (o === til && flogT >= 1) { heilsa(); return; }
    if (flogT < 1) slodir.push(leid(fra, fuglur, 40));     // steðgað á miðari leið
    fra = fuglur; til = o; legKm = km(fra, o.v);
    var ahead = norm(slerp(fra, o.v, .08)), dx = prikk(ahead, E) - prikk(fra, E);
    if (Math.abs(dx) > .002) vinstra = dx < 0;
    bobla.classList.remove('vis');
    flogByrjan = performance.now(); flogTid = roligt ? 1 : 1500 + Math.min(4200, legKm * .55); flogT = 0; fylg = true;
    visKort(o);
    Array.prototype.forEach.call($('oyggjaval').children, function (b) { b.classList.toggle('valt', b.dataset.id === o.id); });
  }
  function komin() {
    slodir.push(leid(fra, til.v, 60)); if (slodir.length > 30) slodir.shift();
    kmTils += legKm; legKm = 0; $('km').textContent = tal(Math.round(kmTils / 10) * 10);
    vitjad[til.id] = true;
    Array.prototype.forEach.call($('oyggjaval').children, function (b) { if (vitjad[b.dataset.id]) b.classList.add('vitjad'); });
    $('vitjad').textContent = Object.keys(vitjad).length; skitin = true;
    heilsa();
  }
  function heilsa() {
    bobla.textContent = til.heilsan + '!';
    bobla.classList.remove('vis'); void bobla.offsetWidth; bobla.classList.add('vis');
  }

  function visKort(o) {
    var leidKm = Math.round(km(HEIMA.v, o.v) / 10) * 10, kort = $('oyggjakort');
    kort.innerHTML = '<div class="ok-flagg"><img src="' + flagg(o.id) + '" alt="Flaggið hjá ' + o.navn + '">' +
      (o === HEIMA ? '<p class="ok-km">2027<small>Her verða oyggjaleikirnir</small></p>' : '<p class="ok-km">' + tal(leidKm) + ' km<small>úr Føroyum</small></p>') + '</div>' +
      '<div class="ok-inni"><h2>' + o.navn + '</h2><dl class="ok-tol">' +
      '<dt>Fólkatal</dt><dd>' + tal(o.folk) + '</dd>' +
      '<dt>Stødd</dt><dd>' + tal(o.stodd) + ' km²</dd>' +
      '<dt>Gjaldoyra</dt><dd>' + o.gjaldoyra + '</dd>' +
      '<dt>Heiðursmerki í 2025</dt><dd>' + o.hm + '</dd></dl>' +
      '<p class="ok-fakta">' + o.fakta + '</p></div>';
    kort.classList.remove('nytt'); void kort.offsetWidth; kort.classList.add('nytt');
  }

  /* ---------- Flaggrondin ---------- */
  OY.forEach(function (o) {
    var b = document.createElement('button');
    b.type = 'button'; b.dataset.id = o.id;
    b.innerHTML = '<img src="' + flagg(o.id) + '" alt="">' + o.navn;
    b.addEventListener('click', function () { flugv(o, true); });
    $('oyggjaval').appendChild(b);
  });

  /* ---------- Uppgávurnar at sortera ---------- */
  (function () {
    var UPPG = window.OYL_UPPGAVUR || [], LYK = 'oyl-byti', byti = {}, valt = null;
    var NAVN = { g: 'Grunddeild', m: 'Miðdeild', h: 'Hádeild', o: 'Ikki sorterað' };
    try { byti = JSON.parse(localStorage.getItem(LYK)) || {}; } catch (e) {}
    function goym() { try { localStorage.setItem(LYK, JSON.stringify(byti)); } catch (e) {} }
    function stadur(u) { return 'gmh'.indexOf(byti[u.id]) >= 0 && byti[u.id] ? byti[u.id] : 'o'; }
    function tekna() {
      Array.prototype.forEach.call(document.querySelectorAll('.sleppa'), function (st) {
        var her = UPPG.filter(function (u) { return stadur(u) === st.dataset.stad; }), sp = st.querySelector('.spjold');
        sp.innerHTML = her.map(function (u) {
          var fila = u.einki ? 'A89695_Nam_Undirvisingartilfar_um_OYL27_korr6.pdf#page=' + u.svar : 'prent/' + u.id + '.pdf';
          return '<div class="spjald' + (valt === u.id ? ' valt' : '') + '" draggable="true" tabindex="0" data-id="' + u.id + '"><b>' + u.heiti + '</b><span>' + u.fak + '</span><a href="' + fila + '" draggable="false">PDF</a></div>';
        }).join('');
        st.classList.toggle('tomt', !her.length);
      });
    }
    function flyt(id, stad) { if (stad === 'o') delete byti[id]; else byti[id] = stad; valt = null; goym(); tekna(); }
    var tilfar = document.getElementById('tilfar');
    tilfar.addEventListener('dragstart', function (ev) { var s = ev.target.closest && ev.target.closest('.spjald'); if (s) { ev.dataTransfer.setData('text/plain', s.dataset.id); ev.dataTransfer.effectAllowed = 'move'; } });
    tilfar.addEventListener('dragover', function (ev) { var st = ev.target.closest('.sleppa'); if (st) { ev.preventDefault(); st.classList.add('yvir'); } });
    tilfar.addEventListener('dragleave', function (ev) { var st = ev.target.closest('.sleppa'); if (st && !st.contains(ev.relatedTarget)) st.classList.remove('yvir'); });
    tilfar.addEventListener('drop', function (ev) {
      var st = ev.target.closest('.sleppa'); if (!st) return;
      ev.preventDefault(); st.classList.remove('yvir');
      var id = ev.dataTransfer.getData('text/plain'); if (id) flyt(id, st.dataset.stad);
    });
    tilfar.addEventListener('click', function (ev) {
      if (ev.target.closest('a')) return;
      var s = ev.target.closest('.spjald'), st = ev.target.closest('.sleppa');
      if (s) { valt = valt === s.dataset.id ? null : s.dataset.id; tekna(); }
      else if (st && valt) flyt(valt, st.dataset.stad);
    });
    tilfar.addEventListener('keydown', function (ev) {
      var s = ev.target.closest && ev.target.closest('.spjald'); if (!s) return;
      var stad = { g: 'g', m: 'm', h: 'h', Backspace: 'o', Delete: 'o' }[ev.key];
      if (stad) { ev.preventDefault(); flyt(s.dataset.id, stad); }
    });
    $('so-domi').addEventListener('click', function () {
      UPPG.forEach(function (u) { byti[u.id] = u.deild.indexOf('g') >= 0 ? 'g' : u.deild.indexOf('h') >= 0 ? 'h' : 'm'; });
      valt = null; goym(); tekna();
    });
    $('so-byrja').addEventListener('click', function () { byti = {}; valt = null; goym(); tekna(); });
    $('so-avrita').addEventListener('click', function () {
      var k = this, t = ['g', 'm', 'h', 'o'].map(function (d) {
        var her = UPPG.filter(function (u) { return stadur(u) === d; });
        return NAVN[d] + ':\n' + (her.length ? her.map(function (u) { return '- ' + u.heiti; }).join('\n') : '-');
      }).join('\n\n');
      function lidugt() { k.textContent = 'Avritað'; setTimeout(function () { k.textContent = 'Avrita býtið'; }, 1800); }
      if (navigator.clipboard && navigator.clipboard.writeText) navigator.clipboard.writeText(t).then(lidugt, function () {});
      else { var ta = document.createElement('textarea'); ta.value = t; document.body.appendChild(ta); ta.select(); try { document.execCommand('copy'); lidugt(); } catch (e) {} ta.remove(); }
    });
    tekna();
  })();

  /* ---------- Mús og fingrar ---------- */
  (function () {
    var nidri = false, drigid = false, x0 = 0, y0 = 0;
    function stad(ev) { var r = lerft.getBoundingClientRect(); return [ev.clientX - r.left, ev.clientY - r.top]; }
    function naerm(p) {
      var best = null, bd = 24;
      OY.forEach(function (o) { var s = skiggi(o.v); if (s[2] <= 0.02) return; var d = Math.hypot(s[0] - p[0], s[1] - p[1]); if (d < bd) { bd = d; best = o; } });
      return best;
    }
    lerft.addEventListener('pointerdown', function (ev) { nidri = true; drigid = false; x0 = ev.clientX; y0 = ev.clientY; lerft.setPointerCapture(ev.pointerId); });
    lerft.addEventListener('pointermove', function (ev) {
      if (!nidri) { lerft.classList.toggle('peik', !!naerm(stad(ev))); return; }
      var dx = ev.clientX - x0, dy = ev.clientY - y0;
      if (!drigid && Math.hypot(dx, dy) < 5) return;
      drigid = true; fylg = false; lerft.classList.add('tak'); x0 = ev.clientX; y0 = ev.clientY;
      var lat = Math.asin(F[2]) + dy / R, lon = Math.atan2(F[1], F[0]) - dx / R / Math.max(.35, Math.cos(lat));
      setMyndavel([Math.cos(lat) * Math.cos(lon), Math.cos(lat) * Math.sin(lon), Math.sin(lat)]);
    });
    function upp(ev) {
      if (!nidri) return; nidri = false; lerft.classList.remove('tak');
      if (drigid) return;
      var o = naerm(stad(ev)); if (o) flugv(o, true);
    }
    lerft.addEventListener('pointerup', upp); lerft.addEventListener('pointercancel', function () { nidri = false; lerft.classList.remove('tak'); });
  })();

  /* ---------- Gongdin ---------- */
  var sjonligt = true;
  if (window.IntersectionObserver) new IntersectionObserver(function (e) { sjonligt = e[0].isIntersecting; }).observe(rammi);
  function stig(ts) {
    requestAnimationFrame(stig);
    if (!sjonligt || document.hidden) return;
    if (flogT < 1) {
      var t = Math.min(1, (performance.now() - flogByrjan) / flogTid);
      var lin = t < .5 ? 2 * t * t : 1 - Math.pow(-2 * t + 2, 2) / 2;
      fuglur = norm(slerp(fra, til.v, lin)); flogT = t >= 1 ? 1 : lin;
      $('km').textContent = tal(Math.round((kmTils + legKm * lin) / 10) * 10);
      if (t >= 1) { fuglur = til.v; komin(); }
    }
    if (fylg) {
      // hyggja eitt sindur norðan fyri Klipp, so talubløðran sæst
      var mal = norm([fuglur[0] + N[0] * .12, fuglur[1] + N[1] * .12, fuglur[2] + N[2] * .12]);
      var d = 1 - prikk(myndavel, mal);
      if (d > 1e-7) setMyndavel(norm(slerp(myndavel, mal, roligt ? 1 : .07)));
    }
    if (flogT < 1 || skitin) { skitin = false; tekna(ts); setKlipp(ts); }
  }

  if (document.fonts && document.fonts.ready) document.fonts.ready.then(function () { skitin = true; });
  visKort(HEIMA);
  $('oyggjaval').querySelector('[data-id=foroyar]').classList.add('valt', 'vitjad');
  setTimeout(heilsa, 500);
  requestAnimationFrame(stig);
})();
