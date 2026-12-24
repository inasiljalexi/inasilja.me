/*!
 * seasonal.js – Saison-/Event-Design für www.inasilja.me (modular, rein dekorativ) – Runde 2
 * -----------------------------------------------------------------------------
 * - Ermittelt das aktuelle Event anhand des Datums in Europe/Berlin.
 * - Außerhalb aller Event-Zeiträume: KEIN zusätzliches DOM, kein CSS-Effekt → 100 % Inas Standard-Look.
 * - Vorschau/Test per URL: ?season=christmas | newyear | valentine | easter | halloween | none
 *   (optional &seasonDate=2026-12-31 um ein Datum zu simulieren)
 * - Rein dekorativ: alle Ebenen haben pointer-events:none und liegen HINTER dem Inhalt.
 * - Badge-Sprache folgt <html lang> (DE-Seite / bzw. EN-Seite /en/) → wechselt mit dem DE • EN-Umschalter.
 * - Respektiert prefers-reduced-motion (dann nur ruhende, statische Akzente).
 */
(function () {
  'use strict';

  /* ── Konfiguration: Zeiträume (Monat/Tag, inklusive) ───────────────────── */
  var EVENTS = [
    { id: 'christmas', label: 'Weihnachten',        from: [12, 1],  to: [12, 26], enabled: true },
    { id: 'newyear',   label: 'Silvester / Neujahr', from: [12, 27], to: [1, 2],   enabled: true },
    { id: 'valentine', label: 'Valentinstag',        from: [2, 10],  to: [2, 15],  enabled: false },
    { id: 'easter',    label: 'Ostern',              dates: {},                    enabled: false },
    /* Ostern: pro Jahr ['MM-TT','MM-TT'] eintragen, z. B. dates: { 2027: ['03-22', '03-29'] } */
    { id: 'halloween', label: 'Halloween',           from: [10, 25], to: [10, 31], enabled: false }
  ];

  /* Header-Badge. "short" wird auf schmalen Handys (≤ 380 px) statt "full" gezeigt. */
  var BADGES = {
    christmas: { icon: 'snowflake',
      de: { full: 'Frohe Weihnachten', short: 'Frohe Weihnachten' },
      en: { full: 'Merry Christmas',   short: 'Merry Christmas' } },
    newyear: { icon: 'sparkle', yearFromDate: true,
      de: { full: 'Frohes neues Jahr {year}', short: 'Frohes {year}' },
      en: { full: 'Happy New Year {year}',    short: 'Happy {year}' } }
  };

  var ICONS = {
    snowflake: '<svg viewBox="0 0 24 24" aria-hidden="true" focusable="false"><g fill="none" stroke="currentColor" stroke-width="1.1" stroke-linecap="round">' +
      '<path d="M12 2v20M3.34 7l17.32 10M3.34 17l17.32-10"/>' +
      '<path d="M12 5.2 10.2 3.6M12 5.2l1.8-1.6M12 18.8l-1.8 1.6M12 18.8l1.8 1.6"/>' +
      '<path d="m6.1 8.6-2.4-.4M6.1 8.6l-.6-2.3M17.9 15.4l2.4.4M17.9 15.4l.6 2.3"/>' +
      '<path d="m6.1 15.4-2.4.4M6.1 15.4l-.6 2.3M17.9 8.6l2.4-.4M17.9 8.6l.6-2.3"/></g></svg>',
    sparkle: '<svg viewBox="0 0 24 24" aria-hidden="true" focusable="false">' +
      '<path d="M12 1.5c.6 5.6 4.4 9.4 10.5 10.5C16.4 13.1 12.6 16.9 12 22.5 11.4 16.9 7.6 13.1 1.5 12 7.6 10.9 11.4 7.1 12 1.5Z" fill="currentColor"/>' +
      '<path d="M19.5 2.5c.2 1.7 1.3 2.8 3 3-1.7.2-2.8 1.3-3 3-.2-1.7-1.3-2.8-3-3 1.7-.2 2.8-1.3 3-3Z" fill="currentColor" opacity=".8"/></svg>'
  };

  var TZ = 'Europe/Berlin';
  var reduceMotion = !!(window.matchMedia && window.matchMedia('(prefers-reduced-motion: reduce)').matches);

  function berlinToday(override) {
    if (override && /^\d{4}-\d{2}-\d{2}$/.test(override)) {
      var p = override.split('-');
      return { y: +p[0], m: +p[1], d: +p[2] };
    }
    try {
      var parts = new Intl.DateTimeFormat('en-CA', { timeZone: TZ, year: 'numeric', month: '2-digit', day: '2-digit' }).formatToParts(new Date());
      var o = {};
      parts.forEach(function (x) { o[x.type] = x.value; });
      return { y: +o.year, m: +o.month, d: +o.day };
    } catch (e) {
      var n = new Date();
      return { y: n.getFullYear(), m: n.getMonth() + 1, d: n.getDate() };
    }
  }

  function inRange(t, from, to) {
    var v = t.m * 100 + t.d, a = from[0] * 100 + from[1], b = to[0] * 100 + to[1];
    return a <= b ? (v >= a && v <= b) : (v >= a || v <= b);
  }

  function detect(t) {
    for (var i = 0; i < EVENTS.length; i++) {
      var e = EVENTS[i];
      if (!e.enabled) continue;
      if (e.from && inRange(t, e.from, e.to)) return e.id;
      if (e.dates && e.dates[t.y]) {
        var r = e.dates[t.y], a = r[0].split('-'), b = r[1].split('-');
        if (inRange(t, [+a[0], +a[1]], [+b[0], +b[1]])) return e.id;
      }
    }
    return null;
  }

  function resolve() {
    var q;
    try { q = new URLSearchParams(location.search); } catch (e) { q = { get: function () { return null; } }; }
    var forced = (q.get('season') || '').toLowerCase();
    var today = berlinToday(q.get('seasonDate'));
    if (forced) {
      if (forced === 'none' || forced === 'off' || forced === 'standard') return { id: null, today: today };
      if (EVENTS.some(function (e) { return e.id === forced; })) return { id: forced, today: today };
    }
    return { id: detect(today), today: today };
  }

  var state = resolve();
  var root = document.documentElement;
  if (!state.id) return;
  root.setAttribute('data-season', state.id);

  function lang() { return (root.lang || 'de').toLowerCase().indexOf('en') === 0 ? 'en' : 'de'; }
  function esc(s) { return String(s).replace(/[&<>"]/g, function (c) { return { '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;' }[c]; }); }

  function el(tag, cls) {
    var n = document.createElement(tag);
    n.className = cls;
    n.setAttribute('data-seasonal', '');
    n.setAttribute('aria-hidden', 'true');
    return n;
  }

  /* ── Dekorative Ebenen ── */
  function buildDecor() {
    if (document.querySelector('[data-seasonal]')) return;
    var glow = el('div', 'seasonal-layer seasonal-glow');
    var canvas = el('canvas', 'seasonal-layer seasonal-canvas');

    var anchor = document.getElementById('starfield');
    var parent = anchor && anchor.parentNode ? anchor.parentNode : document.body;
    var after = anchor ? anchor.nextSibling : parent.firstChild;
    parent.insertBefore(glow, after);
    parent.insertBefore(canvas, glow.nextSibling);
    var last = canvas;

    if (state.id === 'christmas' || state.id === 'newyear') {
      var lights = el('div', 'seasonal-layer seasonal-lights' + (state.id === 'christmas' ? ' seasonal-garland' : ''));
      var lightsHtml = function () { return state.id === 'christmas' ? pineGarland() : fairyLights(); };
      lights.innerHTML = lightsHtml();
      var lw = window.innerWidth, lrt;
      window.addEventListener('resize', function () { clearTimeout(lrt); lrt = setTimeout(function () { if (window.innerWidth !== lw) { lw = window.innerWidth; lights.innerHTML = lightsHtml(); } }, 150); });
      parent.insertBefore(lights, last.nextSibling);
      last = lights;
    }

    if (state.id === 'christmas') {
      var stars = el('div', 'seasonal-layer seasonal-stars');
      stars.innerHTML = headerStars();
      parent.insertBefore(stars, last.nextSibling);
      last = stars;
    }

    var badgeCfg = BADGES[state.id];
    if (badgeCfg) {
      var badge = document.createElement('div');
      badge.className = 'seasonal-badge';
      badge.setAttribute('data-seasonal', '');
      parent.insertBefore(badge, last.nextSibling);
      fillBadge(badge, badgeCfg);
      // Falls sich die Sprache des Dokuments ändert, Badge-Text nachziehen
      try {
        new MutationObserver(function () { fillBadge(badge, badgeCfg); })
          .observe(root, { attributes: true, attributeFilter: ['lang'] });
      } catch (e) { /* egal */ }
    }

    if (state.id === 'christmas') watchProfileRing();

    if (state.id === 'newyear') startFireworks(canvas);
    else startSnow(canvas);
  }

  function fillBadge(badge, cfg) {
    var t = cfg[lang()] || cfg.de;
    var yr = state.today.m === 12 ? state.today.y + 1 : state.today.y;
    var full = t.full.replace('{year}', String(yr));
    var short = t.short.replace('{year}', String(yr));
    badge.innerHTML = '<span class="seasonal-badge-icon">' + ICONS[cfg.icon] + '</span>' +
      '<span class="seasonal-badge-text seasonal-badge-full">' + esc(full) + '</span>' +
      '<span class="seasonal-badge-text seasonal-badge-short">' + esc(short) + '</span>' +
      '<span class="seasonal-badge-icon seasonal-badge-icon-sm">' + ICONS.sparkle + '</span>';
  }

  /* ── Weihnachten: üppige Tannengirlande mit warm leuchtenden Lämpchen ── */
  function seeded(seed) { var s = seed >>> 0; return function () { s = (s * 1664525 + 1013904223) >>> 0; return s / 4294967296; }; }
  function qbez(p0, p1, p2, u) { var v = 1 - u; return [v * v * p0[0] + 2 * v * u * p1[0] + u * u * p2[0], v * v * p0[1] + 2 * v * u * p1[1] + u * u * p2[1]]; }
  function pineGarland() {
    var W = Math.max(320, window.innerWidth || 390);
    var mobile = W < 600;
    var H = mobile ? 150 : 124;
    var rnd = seeded(20261224);
    var s = '<svg viewBox="0 0 ' + W + ' ' + H + '" preserveAspectRatio="none" aria-hidden="true" focusable="false"><defs>' +
      '<linearGradient id="pg-branch" x1="0" y1="0" x2="0" y2="1"><stop offset="0" stop-color="#2f8050"/><stop offset="1" stop-color="#143f29"/></linearGradient>' +
      '<radialGradient id="pg-halo-gold"><stop offset="0" stop-color="#ffd98a" stop-opacity=".95"/><stop offset=".4" stop-color="#ffbf4d" stop-opacity=".5"/><stop offset="1" stop-color="#ffb238" stop-opacity="0"/></radialGradient>' +
      '<radialGradient id="pg-halo-ruby"><stop offset="0" stop-color="#ffb3c4" stop-opacity=".95"/><stop offset=".4" stop-color="#ff4f7a" stop-opacity=".5"/><stop offset="1" stop-color="#e0245a" stop-opacity="0"/></radialGradient>' +
      '<radialGradient id="pg-halo-white"><stop offset="0" stop-color="#fffbe8" stop-opacity=".98"/><stop offset=".4" stop-color="#ffe7a8" stop-opacity=".5"/><stop offset="1" stop-color="#ffd98a" stop-opacity="0"/></radialGradient>' +
      '<radialGradient id="pg-core-gold" cx=".38" cy=".32" r=".75"><stop offset="0" stop-color="#fffbe8"/><stop offset=".35" stop-color="#ffd77a"/><stop offset="1" stop-color="#e89a12"/></radialGradient>' +
      '<radialGradient id="pg-core-ruby" cx=".38" cy=".32" r=".75"><stop offset="0" stop-color="#ffe3ea"/><stop offset=".35" stop-color="#ff6b8f"/><stop offset="1" stop-color="#c2184a"/></radialGradient>' +
      '<radialGradient id="pg-core-white" cx=".38" cy=".32" r=".75"><stop offset="0" stop-color="#ffffff"/><stop offset=".4" stop-color="#fff6dc"/><stop offset="1" stop-color="#f6cf7a"/></radialGradient>' +
      '<radialGradient id="pg-berry" cx=".35" cy=".3" r=".8"><stop offset="0" stop-color="#ff8a9c"/><stop offset=".45" stop-color="#d81f45"/><stop offset="1" stop-color="#7a0b26"/></radialGradient>' +
      '</defs>';
    var dark = ['#1b5a38', '#216a42', '#174f31'];
    var mid = ['#2f8a55', '#3a9c62', '#2a7d4d', '#46a86c'];
    var lite = ['#4fb477', '#5cc085', '#3fa368'];
    var frost = ['#bfe8d0', '#dcf5e6', '#a9dcc0'];
    function needle(x, y, ang, len, w, col, op) {
      return '<line x1="' + x.toFixed(1) + '" y1="' + y.toFixed(1) + '" x2="' + (x + Math.cos(ang) * len).toFixed(1) + '" y2="' + (y + Math.sin(ang) * len).toFixed(1) + '" stroke="' + col + '" stroke-width="' + w.toFixed(2) + '" stroke-linecap="round" opacity="' + op.toFixed(2) + '"/>';
    }
    function pick(a) { return a[Math.floor(rnd() * a.length)]; }

    // 1) Dichter Tannensaum entlang des oberen Bildrands
    var hemBase = mobile ? 20 : 18;
    function hemY(x) { return hemBase + Math.sin(x / 37) * 3 + Math.sin(x / 13) * 1.5; }
    var hemBack = '', hemMid = '', hemFront = '';
    s += '<rect x="0" y="0" width="' + W + '" height="' + (hemBase + 2) + '" fill="url(#pg-branch)"/>';
    for (var x = -4; x < W + 4; x += 2.6) {
      var yb = hemY(x);
      // hängende Nadelbüschel
      for (var m = 0; m < 3; m++) {
        var ang = Math.PI / 2 + (rnd() - 0.5) * 1.5;
        var len = 9 + rnd() * 14;
        hemBack += needle(x + rnd() * 2, yb - 8 - rnd() * 6, ang, len + 4, 1.7, pick(dark), 0.95);
      }
      for (var m2 = 0; m2 < 3; m2++) {
        var ang2 = Math.PI / 2 + (rnd() - 0.5) * 1.9;
        var len2 = 7 + rnd() * 12;
        hemMid += needle(x + rnd() * 2, yb - 4 - rnd() * 4, ang2, len2, 1.45, pick(mid), 0.96);
      }
      if (rnd() > 0.35) hemFront += needle(x, yb - 2, Math.PI / 2 + (rnd() - 0.5) * 1.6, 6 + rnd() * 8, 1.2, pick(lite), 0.9);
      if (rnd() > 0.55) hemFront += needle(x + 1, yb - 1, Math.PI / 2 + (rnd() - 0.5) * 1.4, 5 + rnd() * 7, 0.9, pick(frost), 0.6);
    }
    s += hemBack + hemMid + hemFront;

    // 2) Geschwungene Girlanden-Bögen (mobil: links & rechts neben Badge / DE•EN tief herabhängend)
    var A, sag;
    if (mobile) {
      var k = W / 390;
      A = [[0, 10], [62 * k, 96], [W / 2, 16], [328 * k, 96], [W, 10]];
      sag = [10, 6, 6, 10];
    } else {
      A = [];
      var n = Math.max(4, Math.round(W / 240));
      for (var q = 0; q <= n; q++) A.push([q * W / n, 10]);
      sag = [];
      for (var q2 = 0; q2 < n; q2++) sag.push(44);
    }
    var segs = [];
    for (var i = 0; i < A.length - 1; i++) {
      var p0 = A[i], p2 = A[i + 1];
      segs.push([p0, [(p0[0] + p2[0]) / 2, Math.max(p0[1], p2[1]) + sag[i] * 2], p2]);
    }
    function pathOf(list) {
      var d = 'M' + list[0][0][0].toFixed(1) + ' ' + list[0][0][1].toFixed(1);
      for (var j = 0; j < list.length; j++) d += ' Q' + list[j][1][0].toFixed(1) + ' ' + list[j][1][1].toFixed(1) + ' ' + list[j][2][0].toFixed(1) + ' ' + list[j][2][1].toFixed(1);
      return d;
    }
    var pts = [];
    for (var g = 0; g < segs.length; g++) {
      for (var u = 0; u <= 90; u++) {
        if (g > 0 && u === 0) continue;
        var P = qbez(segs[g][0], segs[g][1], segs[g][2], u / 90);
        var P2 = qbez(segs[g][0], segs[g][1], segs[g][2], Math.min(1, u / 90 + 0.01));
        pts.push({ x: P[0], y: P[1], ang: Math.atan2(P2[1] - P[1], P2[0] - P[0]) });
      }
    }
    // Girlanden-Schnur als dunkler Zweigkern
    s += '<path d="' + pathOf(segs) + '" fill="none" stroke="#174f31" stroke-width="7" stroke-linecap="round" opacity=".9"/>';
    var b1 = '', b2 = '', b3 = '';
    for (var pi = 0; pi < pts.length; pi++) {
      var p = pts[pi];
      var lean = Math.cos(p.ang) * 0.55;       // Nadeln neigen sich in Wuchsrichtung
      // hintere, dunkle Lage
      for (var a1 = 0; a1 < 2; a1++) {
        var an = Math.PI / 2 + lean + (rnd() - 0.5) * 2.6;
        b1 += needle(p.x, p.y - 2 + rnd() * 3, an, 12 + rnd() * 10, 1.8, pick(dark), 0.95);
      }
      // mittlere Lage
      for (var a2 = 0; a2 < 2; a2++) {
        var am = Math.PI / 2 + lean + (rnd() - 0.5) * 2.4;
        var lm = 9 + rnd() * 10;
        b2 += needle(p.x, p.y - 1 + rnd() * 3, am, lm, 1.5, pick(mid), 0.97);
      }
      // helle Spitzen / Frost
      if (pi % 2 === 0) b3 += needle(p.x, p.y + rnd() * 2, Math.PI / 2 + lean + (rnd() - 0.5) * 2.2, 7 + rnd() * 8, 1.15, pick(lite), 0.9);
      if (rnd() > 0.6) b3 += needle(p.x, p.y, Math.PI / 2 + lean + (rnd() - 0.5) * 2.0, 6 + rnd() * 7, 0.85, pick(frost), 0.6);
    }
    s += b1 + b2 + b3;

    // 3) kleine rubinrote Beeren
    var berries = '';
    function berryCluster(bx, by, r) {
      return '<circle cx="' + (bx - r).toFixed(1) + '" cy="' + by.toFixed(1) + '" r="' + (r * 1.05).toFixed(2) + '" fill="url(#pg-berry)"/>' +
             '<circle cx="' + (bx + r * 0.9).toFixed(1) + '" cy="' + (by + r * 0.45).toFixed(1) + '" r="' + r.toFixed(2) + '" fill="url(#pg-berry)"/>' +
             '<circle cx="' + bx.toFixed(1) + '" cy="' + (by + r * 1.6).toFixed(1) + '" r="' + (r * 0.95).toFixed(2) + '" fill="url(#pg-berry)"/>' +
             '<circle cx="' + (bx - r * 1.3).toFixed(1) + '" cy="' + (by - r * 0.35).toFixed(1) + '" r="' + (r * 0.32).toFixed(2) + '" fill="#fff" opacity=".65"/>';
    }
    var nb = mobile ? 7 : 18;
    for (var bi = 1; bi <= nb; bi++) {
      var bp = pts[Math.floor(pts.length * bi / (nb + 1))];
      berries += berryCluster(bp.x + (rnd() - 0.5) * 6, bp.y + 5 + rnd() * 6, 2.6);
    }
    // Beeren im oberen Saum
    var nh = mobile ? 5 : 12;
    for (var hi = 0; hi < nh; hi++) {
      var hx = W * (hi + 0.5) / nh + (rnd() - 0.5) * 20;
      berries += berryCluster(hx, hemY(hx) + 8 + rnd() * 5, 2.4);
    }
    s += berries;

    // 4) Lichterkette entlang der Bögen, Lämpchen hängen leicht darunter
    var bulbs = [];
    var per = mobile ? [3, 2, 2, 3] : [];
    if (!mobile) for (var z = 0; z < segs.length; z++) per.push(4);
    for (var sg = 0; sg < segs.length; sg++) {
      for (var j = 1; j <= per[sg]; j++) {
        var uu = j / (per[sg] + 1);
        if (mobile && (sg === 0 || sg === segs.length - 1)) uu = 0.3 + 0.6 * (j / (per[sg] + 1));
        bulbs.push(qbez(segs[sg][0], segs[sg][1], segs[sg][2], uu));
      }
    }
    var kinds = ['gold', 'ruby', 'white'];
    for (var b = 0; b < bulbs.length; b++) {
      var kind = kinds[b % 3];
      var lx = bulbs[b][0], ly = bulbs[b][1] + 9, cy = ly + 11;
      s += '<g class="bulb bulb-' + kind + '" style="animation-delay:' + (b * 0.31).toFixed(2) + 's">' +
        '<circle class="halo" cx="' + lx.toFixed(1) + '" cy="' + cy.toFixed(1) + '" r="24" fill="url(#pg-halo-' + kind + ')"/>' +
        '<line x1="' + lx.toFixed(1) + '" y1="' + (ly - 4).toFixed(1) + '" x2="' + lx.toFixed(1) + '" y2="' + (ly + 5).toFixed(1) + '" stroke="rgba(30,50,35,.85)" stroke-width="1.3"/>' +
        '<rect x="' + (lx - 2.2).toFixed(1) + '" y="' + (ly + 4).toFixed(1) + '" width="4.4" height="3.2" rx="1" fill="#8a6a2a"/>' +
        '<ellipse class="core" cx="' + lx.toFixed(1) + '" cy="' + (cy + 1).toFixed(1) + '" rx="5.6" ry="7.4" fill="url(#pg-core-' + kind + ')"/>' +
        '</g>';
    }
    return s + '</svg>';
  }

  /* ── Lichterkette: girlandenartig durchhängende Bögen mit leuchtenden Birnchen ── */
  function fairyLights() {
    var W = Math.max(320, window.innerWidth || 390);
    var mobile = W < 600;
    var H = mobile ? 118 : 92;
    var s = '<svg viewBox="0 0 ' + W + ' ' + H + '" preserveAspectRatio="none" aria-hidden="true" focusable="false"><defs>' +
      '<radialGradient id="sl-halo-gold"><stop offset="0" stop-color="#ffd98a" stop-opacity=".95"/><stop offset=".4" stop-color="#ffbf4d" stop-opacity=".55"/><stop offset="1" stop-color="#ffb238" stop-opacity="0"/></radialGradient>' +
      '<radialGradient id="sl-halo-pink"><stop offset="0" stop-color="#ffb3ea" stop-opacity=".95"/><stop offset=".4" stop-color="#ff5fd0" stop-opacity=".55"/><stop offset="1" stop-color="#ff3cc4" stop-opacity="0"/></radialGradient>' +
      '<radialGradient id="sl-halo-white"><stop offset="0" stop-color="#fffbe8" stop-opacity=".98"/><stop offset=".4" stop-color="#ffe7a8" stop-opacity=".55"/><stop offset="1" stop-color="#ffd98a" stop-opacity="0"/></radialGradient>' +
      '<radialGradient id="sl-core-gold" cx=".38" cy=".32" r=".75"><stop offset="0" stop-color="#fffbe8"/><stop offset=".35" stop-color="#ffd77a"/><stop offset="1" stop-color="#f2a51d"/></radialGradient>' +
      '<radialGradient id="sl-core-pink" cx=".38" cy=".32" r=".75"><stop offset="0" stop-color="#fff0fb"/><stop offset=".35" stop-color="#ff9ae2"/><stop offset="1" stop-color="#f03cb8"/></radialGradient>' +
      '<radialGradient id="sl-core-white" cx=".38" cy=".32" r=".75"><stop offset="0" stop-color="#ffffff"/><stop offset=".4" stop-color="#fff6dc"/><stop offset="1" stop-color="#f6cf7a"/></radialGradient>' +
      '</defs>';
    // Ankerpunkte der Girlande: [x, y] – mobil hängt sie links & rechts neben Badge/Profilbild tiefer,
    // damit die Birnchen nicht hinter Badge, DE•EN-Umschalter oder Profilbild verschwinden.
    var A;
    if (mobile) {
      var k = W / 390;
      A = [[0, 4], [46 * k, 80], [118 * k, 8], [272 * k, 8], [344 * k, 80], [W, 4]];
    } else {
      A = [];
      var n = Math.max(4, Math.round(W / 230));
      for (var q = 0; q <= n; q++) A.push([q * W / n, 4]);
    }
    var d = 'M' + A[0][0].toFixed(1) + ' ' + A[0][1];
    var bulbs = [];
    for (var i = 0; i < A.length - 1; i++) {
      var x0 = A[i][0], y0 = A[i][1], x1 = A[i + 1][0], y1 = A[i + 1][1];
      var sag = mobile ? 10 : 40;
      var cxq = (x0 + x1) / 2, cyq = Math.max(y0, y1) + sag * (mobile ? 1 : 1);
      if (mobile && i !== 0 && i !== A.length - 2) cyq = Math.max(y0, y1) + 30; // Mittelteil: sanfter Bogen unter dem oberen Rand
      d += ' Q' + cxq.toFixed(1) + ' ' + cyq.toFixed(1) + ' ' + x1.toFixed(1) + ' ' + y1.toFixed(1);
      var per = mobile ? ((i === 0 || i === A.length - 2) ? 3 : 3) : 4;
      for (var j = 1; j <= per; j++) {
        var u = j / (per + 1);
        var x = (1 - u) * (1 - u) * x0 + 2 * (1 - u) * u * cxq + u * u * x1;
        var y = (1 - u) * (1 - u) * y0 + 2 * (1 - u) * u * cyq + u * u * y1;
        bulbs.push([x, y]);
      }
    }
    s += '<path d="' + d + '" fill="none" stroke="rgba(120,70,20,.28)" stroke-width="3"/>';
    s += '<path d="' + d + '" fill="none" stroke="rgba(255,236,196,.95)" stroke-width="1.5"/>';
    for (var b = 0; b < bulbs.length; b++) {
      var bx = bulbs[b][0], by = bulbs[b][1];
      var kind = b % 3 === 0 ? 'gold' : (b % 3 === 1 ? 'pink' : 'white');
      var cy = by + 10;
      s += '<g class="bulb bulb-' + kind + '" style="animation-delay:' + (b * 0.29).toFixed(2) + 's">' +
        '<circle class="halo" cx="' + bx.toFixed(1) + '" cy="' + cy.toFixed(1) + '" r="22" fill="url(#sl-halo-' + kind + ')"/>' +
        '<line x1="' + bx.toFixed(1) + '" y1="' + by.toFixed(1) + '" x2="' + bx.toFixed(1) + '" y2="' + (by + 5).toFixed(1) + '" stroke="rgba(120,80,30,.55)" stroke-width="1.4"/>' +
        '<rect x="' + (bx - 2.2).toFixed(1) + '" y="' + (by + 4).toFixed(1) + '" width="4.4" height="3.2" rx="1" fill="#b8863a" opacity=".9"/>' +
        '<ellipse class="core" cx="' + bx.toFixed(1) + '" cy="' + cy.toFixed(1) + '" rx="5.8" ry="7.6" fill="url(#sl-core-' + kind + ')"/>' +
        '</g>';
    }
    return s + '</svg>';
  }

  /* ── Feine Weihnachtssterne / Glitzer oben im Header-Bereich ── */
  function starPath(cx, cy, r, points) {
    var d = '', n = (points || 4) * 2;
    for (var i = 0; i < n; i++) {
      var a = (Math.PI / (n / 2)) * i - Math.PI / 2;
      var rr = i % 2 ? r * 0.24 : r;
      d += (i ? 'L' : 'M') + (cx + Math.cos(a) * rr).toFixed(2) + ' ' + (cy + Math.sin(a) * rr).toFixed(2);
    }
    return d + 'Z';
  }
  function headerStars() {
    var stars = [
      [6, 62, 9, 'gold'], [14, 84, 5, 'white'], [3, 30, 4, 'pink'],
      [94, 60, 9, 'gold'], [86, 86, 5, 'white'], [97, 32, 4, 'pink'],
      [22, 14, 4, 'gold'], [78, 14, 4, 'gold']
    ];
    var s = '<svg viewBox="0 0 100 100" preserveAspectRatio="none" aria-hidden="true" focusable="false">';
    // preserveAspectRatio none würde Sterne verzerren → einzelne Sterne als positionierte HTML-SVGs
    s = '';
    for (var i = 0; i < stars.length; i++) {
      var st = stars[i];
      s += '<span class="hs hs-' + st[3] + '" style="left:' + st[0] + '%;top:' + st[1] + 'vh;width:' + (st[2] * 2) + 'px;height:' + (st[2] * 2) + 'px;animation-delay:' + (i * 0.45).toFixed(2) + 's">' +
        '<svg viewBox="0 0 24 24"><path d="' + starPath(12, 12, 11, 4) + '"/></svg></span>';
    }
    return s;
  }


  /* ── Weihnachten: feiner Tannen-Halbkranz mit Beeren & Goldsternchen um Inas Profilbild ── */
  function avatarWreath() {
    var rnd = seeded(77);
    var cx = 150, cy = 150;
    var out = '<svg class="seasonal-wreath" viewBox="0 0 300 300" aria-hidden="true" focusable="false"><defs>' +
      '<radialGradient id="wr-berry" cx=".35" cy=".3" r=".8"><stop offset="0" stop-color="#ff8a9c"/><stop offset=".45" stop-color="#d81f45"/><stop offset="1" stop-color="#7a0b26"/></radialGradient>' +
      '</defs>';
    var cols = ['#236b41', '#2c7f4e', '#36915a', '#43a368', '#1d5a37'];
    var frost = ['#bfe8d0', '#d6f2e2'];
    function pick(a) { return a[Math.floor(rnd() * a.length)]; }
    function line(x1, y1, x2, y2, w, col, op) {
      return '<line x1="' + x1.toFixed(1) + '" y1="' + y1.toFixed(1) + '" x2="' + x2.toFixed(1) + '" y2="' + y2.toFixed(1) + '" stroke="' + col + '" stroke-width="' + w + '" stroke-linecap="round"' + (op ? ' opacity="' + op + '"' : '') + '/>';
    }
    // Punkt auf dem Ring
    function pol(deg, r) { var a = deg * Math.PI / 180; return [cx + Math.cos(a) * r, cy + Math.sin(a) * r]; }
    var back = '', front = '';
    // Halbkranz von ~112° über unten (180°) bis ~428° (=68°): Zweige tangential, dicht benadelt
    var start = 104, end = 436;
    // Zweig-Kern: dezenter Bogen
    var a0 = pol(start, 117), a1 = pol(end, 117);
    out += '<path d="M' + a0[0].toFixed(1) + ' ' + a0[1].toFixed(1) + ' A117 117 0 1 1 ' + a1[0].toFixed(1) + ' ' + a1[1].toFixed(1) + '" fill="none" stroke="#1d5a37" stroke-width="4" stroke-linecap="round" opacity=".85"/>';
    for (var d = start; d <= end; d += 2.2) {
      var dir = (d > 270 ? 1 : 1); // Wuchsrichtung entlang des Bogens
      var tang = (d + 90) * Math.PI / 180;
      for (var m = 0; m < 3; m++) {
        var rr = 112 + rnd() * 8;
        var P = pol(d + rnd() * 2, rr);
        // Nadeln: schräg nach außen-vorne und nach innen-vorne (Tannenzweig-Fischgrät)
        var side = m % 2 ? 1 : -1;
        var an = tang + side * (0.62 + rnd() * 0.35);
        var len = 9 + rnd() * 8;
        var ex = P[0] + Math.cos(an) * len, ey = P[1] + Math.sin(an) * len;
        // nur außerhalb des Bildkreises zeichnen lassen: Startpunkt bereits außen
        back += line(P[0], P[1], ex, ey, 1.7, pick(cols), 0.96);
        var an2 = tang + Math.PI - side * (0.62 + rnd() * 0.3);
        var P2 = pol(d + 1 + rnd() * 2, 113 + rnd() * 6);
        front += line(P2[0], P2[1], P2[0] + Math.cos(an2) * len * 0.7, P2[1] + Math.sin(an2) * len * 0.7, 1.4, pick(cols), 0.9);
      }
      if (rnd() > 0.62) {
        var Pf = pol(d, 118 + rnd() * 8);
        var af = tang + (rnd() - 0.5) * 1.6;
        front += line(Pf[0], Pf[1], Pf[0] + Math.cos(af) * (6 + rnd() * 6), Pf[1] + Math.sin(af) * (6 + rnd() * 6), 0.9, pick(frost), 0.55);
      }
    }
    out += back + front;
    // Beeren-Grüppchen
    var berries = '';
    [124, 156, 190, 222, 250, 290, 326, 352, 386, 416].forEach(function (dg, idx) {
      var P = pol(dg, 121 + (idx % 2) * 5);
      var x = P[0], y = P[1], r = 3;
      berries += '<circle cx="' + (x - r).toFixed(1) + '" cy="' + y.toFixed(1) + '" r="' + (r * 1.05).toFixed(2) + '" fill="url(#wr-berry)"/>' +
        '<circle cx="' + (x + r * 0.9).toFixed(1) + '" cy="' + (y + r * 0.45).toFixed(1) + '" r="' + r.toFixed(2) + '" fill="url(#wr-berry)"/>' +
        '<circle cx="' + x.toFixed(1) + '" cy="' + (y + r * 1.6).toFixed(1) + '" r="' + (r * 0.95).toFixed(2) + '" fill="url(#wr-berry)"/>' +
        '<circle cx="' + (x - r * 1.3).toFixed(1) + '" cy="' + (y - r * 0.35).toFixed(1) + '" r="' + (r * 0.32).toFixed(2) + '" fill="#fff" opacity=".7"/>';
    });
    out += berries;
    return out + '</svg>';
  }

  /* ── Schimmer-Ring um Inas Profilbild (Weihnachten) ── */
  function watchProfileRing() {
    var home = document.getElementById('home');
    if (!home) return;
    function tryAdd() {
      var img = home.querySelector('img.profile-img');
      if (!img || home.querySelector('.seasonal-ring')) return !!img;
      var ring = document.createElement('span');
      ring.className = 'seasonal-ring';
      ring.setAttribute('data-seasonal', '');
      ring.setAttribute('aria-hidden', 'true');
      var dots = '';
      var n = 14;
      for (var i = 0; i < n; i++) {
        var a = (Math.PI * 2 * i) / n - Math.PI / 2;
        var x = 50 + Math.cos(a) * 48, y = 50 + Math.sin(a) * 48;
        var kind = i % 3 === 0 ? 'gold' : (i % 3 === 1 ? 'pink' : 'white');
        dots += '<span class="rd rd-' + kind + '" style="left:' + x.toFixed(2) + '%;top:' + y.toFixed(2) + '%;animation-delay:' + (i * 0.22).toFixed(2) + 's"></span>';
      }
      var glints = '';
      var g = [[50, 2, 16, 'gold'], [98, 50, 12, 'white'], [50, 98, 14, 'gold'], [2, 50, 12, 'pink'], [84, 16, 9, 'white'], [16, 84, 9, 'gold']];
      for (var k = 0; k < g.length; k++) {
        glints += '<span class="rg rg-' + g[k][3] + '" style="left:' + g[k][0] + '%;top:' + g[k][1] + '%;width:' + g[k][2] + 'px;height:' + g[k][2] + 'px;animation-delay:' + (k * 0.5).toFixed(2) + 's">' +
          '<svg viewBox="0 0 24 24"><path d="' + starPath(12, 12, 11, 4) + '"/></svg></span>';
      }
      ring.innerHTML = '<span class="seasonal-ring-glow"></span>' + avatarWreath() + glints;
      img.parentNode.insertBefore(ring, img);
      place(ring, img);
      var replace = function () { place(ring, img); };
      window.addEventListener('resize', replace);
      if (img.complete) setTimeout(replace, 50); else img.addEventListener('load', replace);
      if (window.ResizeObserver) { try { new ResizeObserver(replace).observe(img); } catch (e) {} }
      return true;
    }
    function place(ring, img) {
      ring.style.left = (img.offsetLeft + img.offsetWidth / 2) + 'px';
      ring.style.top = (img.offsetTop + img.offsetHeight / 2) + 'px';
      ring.style.width = img.offsetWidth + 'px';
      ring.style.height = img.offsetHeight + 'px';
    }
    if (tryAdd()) return;
    var mo = new MutationObserver(function () { if (tryAdd()) mo.disconnect(); });
    mo.observe(home, { childList: true, subtree: true });
  }

  /* ── Canvas-Helfer ── */
  function setupCanvas(canvas) {
    var ctx = canvas.getContext && canvas.getContext('2d');
    if (!ctx) return null;
    var o = { ctx: ctx, W: 0, H: 0, dpr: 1 };
    o.resize = function () {
      o.dpr = Math.min(window.devicePixelRatio || 1, 2);
      o.W = window.innerWidth; o.H = window.innerHeight;
      canvas.width = Math.round(o.W * o.dpr); canvas.height = Math.round(o.H * o.dpr);
      ctx.setTransform(o.dpr, 0, 0, o.dpr, 0, 0);
    };
    o.resize();
    return o;
  }
  function sprite(draw, size) {
    var c = document.createElement('canvas');
    c.width = c.height = Math.ceil(size * 2);
    var g = c.getContext('2d');
    g.translate(size, size);
    draw(g, size * 0.82);
    return c;
  }
  function loop(stepFn, drawFn) {
    var raf = 0, last = 0;
    function frame(ts) {
      var dt = last ? Math.min(0.05, (ts - last) / 1000) : 0.016;
      last = ts;
      stepFn(dt, ts);
      raf = requestAnimationFrame(frame);
    }
    if (reduceMotion) { drawFn(true); return; }
    raf = requestAnimationFrame(frame);
    document.addEventListener('visibilitychange', function () {
      if (document.hidden) { cancelAnimationFrame(raf); raf = 0; }
      else if (!raf) { last = 0; raf = requestAnimationFrame(frame); }
    });
  }

  /* ── Weihnachten: Schneefall mit feinen Schneekristallen ── */
  function startSnow(canvas) {
    var c = setupCanvas(canvas);
    if (!c) return;
    var ctx = c.ctx;
    var mobile = Math.min(c.W, c.H) < 600;
    var rich = state.id === 'christmas';

    function crystal(g, r) {
      g.strokeStyle = 'rgba(255,255,255,.98)';
      g.lineWidth = Math.max(0.9, r * 0.085);
      g.lineCap = 'round';
      g.shadowColor = 'rgba(235,245,255,.95)';
      g.shadowBlur = r * 0.55;
      for (var i = 0; i < 6; i++) {
        g.save();
        g.rotate((Math.PI / 3) * i);
        g.beginPath();
        g.moveTo(0, 0); g.lineTo(0, -r);
        g.moveTo(0, -r * 0.42); g.lineTo(r * 0.24, -r * 0.62);
        g.moveTo(0, -r * 0.42); g.lineTo(-r * 0.24, -r * 0.62);
        g.moveTo(0, -r * 0.7); g.lineTo(r * 0.2, -r * 0.9);
        g.moveTo(0, -r * 0.7); g.lineTo(-r * 0.2, -r * 0.9);
        g.stroke();
        g.restore();
      }
    }
    function star4(g, r) {
      g.fillStyle = 'rgba(255,244,214,.98)';
      g.shadowColor = 'rgba(255,214,140,.95)';
      g.shadowBlur = r * 1.1;
      g.beginPath();
      for (var i = 0; i < 8; i++) {
        var a = (Math.PI / 4) * i - Math.PI / 2;
        var rr = i % 2 ? r * 0.22 : r;
        g.lineTo(Math.cos(a) * rr, Math.sin(a) * rr);
      }
      g.closePath(); g.fill();
    }
    function dot(g, r) {
      var grd = g.createRadialGradient(0, 0, 0, 0, 0, r);
      grd.addColorStop(0, 'rgba(255,255,255,.95)');
      grd.addColorStop(0.5, 'rgba(240,246,255,.45)');
      grd.addColorStop(1, 'rgba(240,246,255,0)');
      g.fillStyle = grd;
      g.beginPath(); g.arc(0, 0, r, 0, Math.PI * 2); g.fill();
    }
    var sprites = { crystal: sprite(crystal, 48), star: sprite(star4, 24), dot: sprite(dot, 16) };

    var parts = [];
    function spawn() {
      parts = [];
      var count = rich ? (mobile ? 46 : 80) : (mobile ? 18 : 30);
      for (var i = 0; i < count; i++) {
        var m = i % 6;
        var kind = m === 0 ? 'star' : (m === 1 || m === 4 ? 'dot' : 'crystal');
        var depth = Math.random(); // 0 = fern/klein, 1 = nah/groß
        var size = kind === 'crystal' ? 4 + depth * 11 : (kind === 'star' ? 3 + depth * 4 : 1.5 + depth * 3);
        parts.push({
          kind: kind,
          x: Math.random() * c.W,
          y: Math.random() * c.H,
          size: size,
          vy: (kind === 'dot' ? 10 : 12) + depth * 20,
          sway: Math.random() * Math.PI * 2,
          swaySpeed: 0.3 + Math.random() * 0.5,
          swayAmp: 6 + Math.random() * 14,
          rot: Math.random() * Math.PI,
          vr: (Math.random() - 0.5) * 0.35,
          alpha: (kind === 'dot' ? 0.55 : 0.62) + depth * 0.36,
          tw: Math.random() * Math.PI * 2
        });
      }
    }
    function draw() {
      ctx.clearRect(0, 0, c.W, c.H);
      for (var i = 0; i < parts.length; i++) {
        var p = parts[i];
        var sx = p.x + Math.sin(p.sway) * p.swayAmp;
        var tw = p.kind === 'star' ? 0.65 + 0.35 * Math.sin(p.tw) : 1;
        ctx.globalAlpha = Math.max(0, Math.min(1, p.alpha * tw));
        var s = p.size * 2.45;
        ctx.save();
        ctx.translate(sx, p.y);
        ctx.rotate(p.rot);
        ctx.drawImage(sprites[p.kind], -s / 2, -s / 2, s, s);
        ctx.restore();
      }
      ctx.globalAlpha = 1;
    }
    function step(dt) {
      for (var i = 0; i < parts.length; i++) {
        var p = parts[i];
        p.y += p.vy * dt;
        p.sway += p.swaySpeed * dt;
        p.rot += p.vr * dt;
        p.tw += dt * 1.6;
        if (p.y > c.H + 30) { p.y = -24; p.x = Math.random() * c.W; }
      }
      draw();
    }
    spawn();
    loop(step, draw);
    var rt;
    window.addEventListener('resize', function () { clearTimeout(rt); rt = setTimeout(function () { c.resize(); draw(); }, 150); });
  }

  /* ── Silvester: echtes Partikel-Feuerwerk (Raketen + feine Funken) ── */
  function startFireworks(canvas) {
    var c = setupCanvas(canvas);
    if (!c) return;
    var ctx = c.ctx;
    var mobile = Math.min(c.W, c.H) < 600;
    var DRAG = 0.978;

    // Champagner-Gold, reines Weiß, Pastell-Rosa, Eis-Cyan
    var PALETTE = [
      { core: '#FFE48F', glow: '#FFD56B' },
      { core: '#FFD98A', glow: '#FFE48F' },
      { core: '#FFFFFF', glow: '#FFF4DC' },
      { core: '#FF74D4', glow: '#FF74D4' },
      { core: '#FF8ADC', glow: '#FF74D4' },
      { core: '#6CF5FF', glow: '#6CF5FF' },
      { core: '#8CF7FF', glow: '#6CF5FF' }
    ];
    function hexA(hex, a) {
      var n = parseInt(hex.slice(1), 16);
      return 'rgba(' + ((n >> 16) & 255) + ',' + ((n >> 8) & 255) + ',' + (n & 255) + ',' + a + ')';
    }
    // Winziges Leucht-Sprite: scharfer heller Kern, sehr leichter Schein
    function sparkSprite(col) {
      return sprite(function (g, r) {
        var grd = g.createRadialGradient(0, 0, 0, 0, 0, r);
        grd.addColorStop(0, '#ffffff');
        grd.addColorStop(0.30, '#ffffff');
        grd.addColorStop(0.40, col.core);
        grd.addColorStop(0.62, hexA(col.glow, 0.85));
        grd.addColorStop(0.82, hexA(col.glow, 0.22));
        grd.addColorStop(1, hexA(col.glow, 0));
        g.fillStyle = grd;
        g.beginPath(); g.arc(0, 0, r, 0, Math.PI * 2); g.fill();
      }, 14);
    }
    var sprites = PALETTE.map(sparkSprite);

    var sparks = [];
    var rockets = [];
    var glints = [];   // kurzer, kleiner Lichtblitz direkt beim Zerplatzen
    var MAX_SPARKS = mobile ? 260 : 460;
    var MAX_ROCKETS = mobile ? 3 : 4;
    var HIST = 30;      // Länge der Positions-Historie für den Schweif

    // Zielpunkte (Anteile von Breite/Höhe) – seitlich neben Inas Profilbild, nie über ihrem Gesicht
    var SPOTS = mobile
      ? [[0.12, 0.21], [0.885, 0.20], [0.12, 0.455], [0.885, 0.45], [0.10, 0.33], [0.90, 0.33]]
      : [[0.14, 0.20], [0.86, 0.18], [0.07, 0.50], [0.93, 0.50], [0.22, 0.10], [0.78, 0.09]];
    var spotIdx = 0;
    function nextSpot() {
      var s = SPOTS[spotIdx % SPOTS.length];
      spotIdx++;
      return [s[0] * c.W + (Math.random() - 0.5) * c.W * 0.05, s[1] * c.H + (Math.random() - 0.5) * c.H * 0.03];
    }

    function pushHist(o) {
      o.hx.push(o.x); o.hy.push(o.y);
      if (o.hx.length > HIST) { o.hx.shift(); o.hy.shift(); }
    }

    function burst(x, y, age, palIdx, scale) {
      var n = mobile ? 38 + Math.floor(Math.random() * 10) : 46 + Math.floor(Math.random() * 10); // 38–47 mobil, 46–55 sonst
      var R = (mobile ? 104 : 160) * (scale || 1);          // Zielradius der Explosion
      var k = -Math.log(DRAG) * 60;                          // Luftwiderstand
      var v0 = R * k;                                         // damit die Funken etwa R weit fliegen
      var vy0b = 0;
      var second = (palIdx + 2 + Math.floor(Math.random() * 3)) % PALETTE.length;
      for (var i = 0; i < n; i++) {
        if (sparks.length >= MAX_SPARKS) break;
        var a = (Math.PI * 2 * i) / n + (Math.random() - 0.5) * (Math.PI * 2 / n) * 0.9;
        var sp = v0 * (0.55 + Math.random() * 0.5);
        vy0b = Math.sin(a) * sp; if (vy0b > 0) vy0b *= 0.6;          // unterschiedliche Geschwindigkeiten → luftige Staffelung
        sparks.push({
          x: x, y: y, hx: [x], hy: [y],
          vx: Math.cos(a) * sp, vy: vy0b,
          life: 2.5 + Math.random() * 0.7, age: 0,
          pal: (i % 4 === 0) ? second : palIdx,
          r: 1.5 + Math.random() * 1.0,                       // Kernradius 1.5–2.5 px
          tw: Math.random() * Math.PI * 2,
          tws: 7 + Math.random() * 6
        });
      }
      if (age) {
        var t = 0;
        while (t < age) { var d = Math.min(1 / 60, age - t); stepParticles(d, true); t += d; }
      }
    }

    function integrate(s, dt) {
      s.x += s.vx * dt; s.y += s.vy * dt;
      var drag = Math.pow(DRAG, dt * 60);
      s.vx *= drag; s.vy *= drag;
      s.vy += 40 * dt;                                       // sanfte Schwerkraft → Funken regnen in Bögen herab
      s.vx += Math.sin(s.tw * 0.7) * 1.2 * dt;                // minimales Flirren
      s.age += dt;
      s.tw += dt * s.tws;
      pushHist(s);
    }
    function stepParticles(dt, quiet) {
      for (var i = sparks.length - 1; i >= 0; i--) {
        integrate(sparks[i], dt);
        if (sparks[i].age >= sparks[i].life || sparks[i].y > c.H + 20) sparks.splice(i, 1);
      }
      for (var g = glints.length - 1; g >= 0; g--) { glints[g].age += dt; if (glints[g].age > 0.28) glints.splice(g, 1); }
    }

    function launch(progress) {
      if (rockets.length >= MAX_ROCKETS) return;
      var tgt = nextSpot();
      var sx = tgt[0] + (Math.random() - 0.5) * 36;
      var T = 1.15 + Math.random() * 0.25;                   // Flugzeit bis zum Scheitel
      var y0 = c.H + 12;
      var vy0 = (tgt[1] - y0) / T - 0.5 * 120 * T;           // Startgeschwindigkeit mit leichter Abbremsung
      var rk = { x: sx, y: y0, sx: sx, tx: tgt[0], ty: tgt[1], vy: vy0, vx: (tgt[0] - sx) / T,
                 pal: Math.floor(Math.random() * PALETTE.length), hx: [sx], hy: [y0], t: 0, T: T, emit: 0, dots: [] };
      rockets.push(rk);
      if (progress) { var t = 0, goal = progress * T; while (t < goal) { var d = Math.min(1 / 60, goal - t); moveRocket(rk, d); t += d; } }
    }
    function moveRocket(rk, dt) {
      rk.t += dt;
      rk.x += rk.vx * dt;
      rk.y += rk.vy * dt;
      rk.vy += 120 * dt;
      pushHist(rk);
      // zarte Funkenpunkte, die hinter der Rakete zurückbleiben und verglimmen
      rk.emit -= dt;
      if (rk.emit <= 0) {
        rk.emit = 0.028;
        rk.dots.push({ x: rk.x + (Math.random() - 0.5) * 2.5, y: rk.y + 3, vy: 12 + Math.random() * 14, vx: (Math.random() - 0.5) * 8, age: 0, life: 0.95 + Math.random() * 0.35 });
      }
      for (var i = rk.dots.length - 1; i >= 0; i--) {
        var p = rk.dots[i];
        p.age += dt; p.x += p.vx * dt; p.y += p.vy * dt;
        if (p.age > p.life) rk.dots.splice(i, 1);
      }
    }

    function drawTrail(o, col, width, alpha, segs) {
      var n = o.hx.length;
      if (n < 2) return;
      var start = Math.max(1, n - segs);
      ctx.lineCap = 'round';
      for (var i = start; i < n; i++) {
        var f = (i - start + 1) / (n - start);               // 0 = hinten, 1 = vorne
        ctx.strokeStyle = hexA(col, alpha * f * f);
        ctx.lineWidth = width * (0.45 + 0.55 * f);
        ctx.beginPath();
        ctx.moveTo(o.hx[i - 1], o.hy[i - 1]);
        ctx.lineTo(o.hx[i], o.hy[i]);
        ctx.stroke();
      }
    }

    // Schweif mit fester Maximallänge in Pixeln (unabhängig von der Geschwindigkeit)
    function drawSparkTrail(o, col, width, alpha, maxLen) {
      var n = o.hx.length;
      if (n < 2) return;
      var pts = [[o.x, o.y]], len = 0, px = o.x, py = o.y;
      for (var i = n - 1; i >= 0 && len < maxLen; i--) {
        var dx = o.hx[i] - px, dy = o.hy[i] - py, d = Math.sqrt(dx * dx + dy * dy);
        if (d < 0.01) continue;
        if (len + d > maxLen) { var f = (maxLen - len) / d; pts.push([px + dx * f, py + dy * f]); len = maxLen; break; }
        pts.push([o.hx[i], o.hy[i]]); len += d; px = o.hx[i]; py = o.hy[i];
      }
      if (pts.length < 2) return;
      ctx.lineCap = 'round';
      var total = 0, seg = [];
      for (var k = 1; k < pts.length; k++) { var LL = Math.hypot(pts[k][0] - pts[k - 1][0], pts[k][1] - pts[k - 1][1]); seg.push(LL); total += LL; }
      var acc = 0;
      for (var m = 1; m < pts.length; m++) {
        var mid = (acc + seg[m - 1] / 2) / (total || 1);
        ctx.strokeStyle = hexA(col, alpha * Math.pow(1 - mid, 1.6));
        ctx.lineWidth = width * (1 - 0.6 * mid);
        ctx.beginPath(); ctx.moveTo(pts[m - 1][0], pts[m - 1][1]); ctx.lineTo(pts[m][0], pts[m][1]); ctx.stroke();
        acc += seg[m - 1];
      }
    }

    function drawFallingTrail(o, col, width, alpha, maxLen) {
      var n = o.hx.length;
      if (n < 2) return;
      var pts = [[o.x, o.y]], len = 0, px = o.x, py = o.y;
      for (var i = n - 1; i >= 0 && len < maxLen; i--) {
        if (o.hy[i] > py + 0.05) break;                 // Scheitelpunkt erreicht: davor ging es noch aufwärts
        var dx = o.hx[i] - px, dy = o.hy[i] - py, d = Math.sqrt(dx * dx + dy * dy);
        if (d < 0.01) continue;
        if (len + d > maxLen) { var f = (maxLen - len) / d; pts.push([px + dx * f, py + dy * f]); len = maxLen; break; }
        pts.push([o.hx[i], o.hy[i]]); len += d; px = o.hx[i]; py = o.hy[i];
      }
      if (pts.length < 2) return;
      ctx.lineCap = 'round';
      var total = 0, seg = [];
      for (var k = 1; k < pts.length; k++) { var LL = Math.hypot(pts[k][0] - pts[k - 1][0], pts[k][1] - pts[k - 1][1]); seg.push(LL); total += LL; }
      var acc = 0;
      for (var m = 1; m < pts.length; m++) {
        var mid = (acc + seg[m - 1] / 2) / (total || 1);
        ctx.strokeStyle = hexA(col, alpha * Math.pow(1 - mid, 1.4));
        ctx.lineWidth = width * (1 - 0.55 * mid);
        ctx.beginPath(); ctx.moveTo(pts[m - 1][0], pts[m - 1][1]); ctx.lineTo(pts[m][0], pts[m][1]); ctx.stroke();
        acc += seg[m - 1];
      }
    }

    // Schlanker Schweif in Fallrichtung, aber hoechstens ~22 Grad von der Senkrechten geneigt
    // → Funken regnen sichtbar herab, ohne radiale Strahlen/Rosette zum Explosionszentrum
    function drawRainTrail(s, col, width, alpha, maxLen) {
      var vx = 0, vy = Math.max(s.vy, 1);   // senkrechter Fallschweif → keine Strahlen zum Zentrum
      var lim = vy * 0.40;
      if (vx > lim) vx = lim; else if (vx < -lim) vx = -lim;
      var m = Math.sqrt(vx * vx + vy * vy);
      var ux = vx / m, uy = vy / m;
      var segs = 4;
      ctx.lineCap = 'round';
      for (var k = 0; k < segs; k++) {
        var d0 = maxLen * k / segs, d1 = maxLen * (k + 1) / segs;
        var mid = (k + 0.5) / segs;
        ctx.strokeStyle = hexA(col, alpha * Math.pow(1 - mid, 1.3));
        ctx.lineWidth = width * (1 - 0.55 * mid);
        ctx.beginPath();
        ctx.moveTo(s.x - ux * d0, s.y - uy * d0);
        ctx.lineTo(s.x - ux * d1, s.y - uy * d1);
        ctx.stroke();
      }
    }

    function draw() {
      ctx.clearRect(0, 0, c.W, c.H);
      ctx.globalCompositeOperation = 'source-over';

      // kleiner, kurzer Lichtblitz beim Zerplatzen (kein Halo-Kreis)
      for (var g = 0; g < glints.length; g++) {
        var gl = glints[g];
        var ga = Math.max(0, 1 - gl.age / 0.28);
        var gr = 7 + gl.age * 26;
        var gg = ctx.createRadialGradient(gl.x, gl.y, 0, gl.x, gl.y, gr);
        gg.addColorStop(0, hexA('#FFFFFF', 0.55 * ga));
        gg.addColorStop(0.5, hexA(PALETTE[gl.pal].glow, 0.18 * ga));
        gg.addColorStop(1, hexA(PALETTE[gl.pal].glow, 0));
        ctx.fillStyle = gg;
        ctx.beginPath(); ctx.arc(gl.x, gl.y, gr, 0, Math.PI * 2); ctx.fill();
      }

      // Raketen: zurückgelassene Funkenpunkte, dünner Schweif, heller Kopf
      for (var r = 0; r < rockets.length; r++) {
        var rk = rockets[r];
        for (var d = 0; d < rk.dots.length; d++) {
          var p = rk.dots[d];
          var pa = Math.min(1, (1 - p.age / p.life) * 1.3) * 0.95;
          ctx.fillStyle = hexA(d % 2 ? '#FFE48F' : '#FFFFFF', pa);
          ctx.beginPath(); ctx.arc(p.x, p.y, 1.15, 0, Math.PI * 2); ctx.fill();
        }
        drawSparkTrail(rk, '#FFE0A0', 1.2, 0.95, 62);   // schlanker goldener Schweif ~45–70 px
        var hg = ctx.createRadialGradient(rk.x, rk.y, 0, rk.x, rk.y, 6.5);
        hg.addColorStop(0, 'rgba(255,255,255,.95)');
        hg.addColorStop(0.35, 'rgba(255,228,158,.55)');
        hg.addColorStop(1, 'rgba(255,213,107,0)');
        ctx.fillStyle = hg;
        ctx.beginPath(); ctx.arc(rk.x, rk.y, 6.5, 0, Math.PI * 2); ctx.fill();
        ctx.fillStyle = '#FFFFFF';
        ctx.beginPath(); ctx.arc(rk.x, rk.y, 2.0, 0, Math.PI * 2); ctx.fill();
      }

      // Funken: dünner, verblassender Bewegungsschweif + winziger scharfer Leuchtpunkt
      for (var i = 0; i < sparks.length; i++) {
        var s = sparks[i];
        var left = 1 - s.age / s.life;
        if (left <= 0) continue;
        var flick = left < 0.45 ? (0.45 + 0.55 * (0.5 + 0.5 * Math.sin(s.tw))) : 1;   // Verglimmen mit Funkeln
        var a = Math.min(1, left * 3.2) * flick * Math.min(1, s.age * 8 + 0.45);
        var col = PALETTE[s.pal];
        // Schweif nur in Bewegungsrichtung, max ~16–22 px; in der Ausdehnungsphase (radial nach außen) kein Schweif → nie Rosette
        // Schweif erst, wenn der Funke wirklich nach unten fällt, und nur über den fallenden Teil der Bahn
        // (endet am Scheitelpunkt) → nie radiale Strahlen zurück zum Zentrum, nie Rosette
        if (s.vy > 12 && s.age > 0.3) {
          var fall = Math.min(1, (s.vy - 12) / 45);
          drawRainTrail(s, col.core, 1.0, 0.95 * a * (0.45 + 0.55 * fall), 16 + fall * (4 + s.r * 1.6));   // ~16–22 px, fast senkrecht
        }
        var sz = s.r * 2.9;                                   // weißglühender Kern 1.5–2.5 px + farbiger Leuchtpunkt                                   // kleiner, scharfer Kern mit sehr leichtem Schein
        ctx.globalAlpha = a;
        ctx.drawImage(sprites[s.pal], s.x - sz / 2, s.y - sz / 2, sz, sz);
        ctx.globalAlpha = 1;
      }
      ctx.globalCompositeOperation = 'source-over';
    }

    var launchTimer = 0;
    function step(dt) {
      stepParticles(dt);
      for (var r = rockets.length - 1; r >= 0; r--) {
        var rk = rockets[r];
        moveRocket(rk, dt);
        if (rk.t >= rk.T || rk.vy >= -15 || rk.y <= rk.ty) {
          burst(rk.x, rk.y, 0, rk.pal, 0.9 + Math.random() * 0.2);
          rockets.splice(r, 1);
        }
      }
      launchTimer -= dt;
      if (launchTimer <= 0) { launch(0); launchTimer = 0.75 + Math.random() * 0.7; }
      draw();
    }

    if (reduceMotion) {
      // Ruhende, statische Funken-Rosetten (eingefroren kurz nach dem Zerplatzen)
      var picks = mobile ? [0, 1, 3] : [0, 1, 2, 3];
      for (var q = 0; q < picks.length; q++) {
        var sp = SPOTS[picks[q]];
        burst(sp[0] * c.W, sp[1] * c.H, 0.75, q % PALETTE.length, 1);
      }
      glints.length = 0;
      draw();
    } else {
      // Beim Laden: bereits entfaltete Bursts + Raketen im Aufstieg → sofort Silvester-Stimmung
      var shot = false;
      try { shot = new URLSearchParams(location.search).get('seasonShot') === '1'; } catch (e) {}
      if (shot && mobile) {
        // Feste Vorschau-Komposition: 3 luftige Bursts (oben links, oben rechts, unten rechts) + 2 aufsteigende Raketen
        // Vor-Altern wirkt auf ALLE vorhandenen Funken → aelteste zuerst, jeweils nur die Differenz voraltern
        burst(c.W * 0.80, c.H * 0.50, 0.55, 3, 1);     // unten rechts: Endalter ~1.45
        burst(c.W * 0.885, c.H * 0.235, 0.35, 5, 1);   // oben rechts: Endalter ~0.90
        burst(c.W * 0.12, c.H * 0.40, 1.0, 0, 1.0);   // links: Endalter 0.55
        var shotRocket = function (x, prog, ty) {
          var before = rockets.length;
          launch(0);
          var rk = rockets[rockets.length - 1];
          if (!rk || rockets.length === before) return;
          rk.sx = rk.x = rk.tx = x; rk.vx = 0; rk.ty = ty;
          rk.T = 1.3; rk.vy = (ty - (c.H + 12)) / rk.T - 0.5 * 120 * rk.T;
          var tt = 0, goal = prog * rk.T;
          while (tt < goal) { var dd = Math.min(1 / 60, goal - tt); moveRocket(rk, dd); tt += dd; }
        };
        shotRocket(c.W * 0.065, 0.50, c.H * 0.44);
        shotRocket(c.W * 0.47, 0.42, c.H * 0.57);
        draw();
        return;
      }
      var init = mobile ? [[0, 0.95, 0], [1, 0.72, 5], [2, 1.2, 3]]
                        : [[0, 0.95, 0], [1, 0.62, 3], [3, 1.35, 2], [2, 0.4, 5]];
      for (var z = 0; z < init.length; z++) {
        var s0 = SPOTS[init[z][0]];
        burst(s0[0] * c.W, s0[1] * c.H, init[z][1], init[z][2], 1);
      }
      spotIdx = 3;
      launch(0.5);
      var rkA = rockets[rockets.length - 1];
      if (rkA) { rkA.sx = rkA.x = rkA.tx = c.W * 0.86; rkA.vx = 0; }
      setTimeout(function () {
        if (reduceMotion) return;
        spotIdx = 5; launch(0.62);
        var rkB = rockets[rockets.length - 1];
        if (rkB) { rkB.sx = rkB.x = rkB.tx = c.W * 0.30; rkB.vx = 0; }
      }, 250);
      launchTimer = 1.6;
      loop(step, draw);
    }
    var rt;
    window.addEventListener('resize', function () { clearTimeout(rt); rt = setTimeout(function () { c.resize(); draw(); }, 150); });
  }

  // Vorschau-Parameter (?season=…, &seasonDate=…) beim DE • EN-Wechsel mitnehmen,
  // damit die Vorschau nach dem Sprachwechsel im selben Saison-Modus bleibt.
  function keepPreviewParams() {
    var keep;
    try {
      var q = new URLSearchParams(location.search);
      keep = new URLSearchParams();
      ['season', 'seasonDate'].forEach(function (k) { if (q.has(k)) keep.set(k, q.get(k)); });
    } catch (e) { return; }
    if (!keep.toString()) return;
    function apply() {
      var links = document.querySelectorAll('.lang-switch a[href]');
      for (var i = 0; i < links.length; i++) {
        try {
          var u = new URL(links[i].getAttribute('href'), location.href);
          if (u.origin !== location.origin) continue;
          keep.forEach(function (v, k) { u.searchParams.set(k, v); });
          links[i].setAttribute('href', u.pathname + u.search + u.hash);
        } catch (e) { /* egal */ }
      }
    }
    apply();
    document.addEventListener('click', apply, true);
  }
  keepPreviewParams();

  if (document.body) buildDecor();
  else document.addEventListener('DOMContentLoaded', buildDecor);

  window.InaSiljaSeasonal = { active: state.id, events: EVENTS, today: state.today };
})();
