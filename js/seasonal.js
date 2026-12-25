/*!
 * seasonal.js – Saison-/Event-Design für www.inasilja.me (modular, rein dekorativ) – Runde 4
 * -----------------------------------------------------------------------------
 * - Ermittelt das aktuelle Event anhand des Datums in Europe/Berlin.
 * - Außerhalb aller Event-Zeiträume: KEIN zusätzliches DOM, kein CSS-Effekt → 100 % Inas Standard-Look.
 * - Vorschau/Test per URL: ?season=christmas | newyear | winter | valentine | easter | birthday | halloween | karneval | none
 *   (Aliase: ?season=silvester → newyear; ?season=carnival | fasching → karneval)
 *   (optional &seasonDate=2026-12-10 um ein Datum zu simulieren)
 * - Rein dekorativ: alle Ebenen haben pointer-events:none und liegen HINTER dem Inhalt.
 * - Badge-Sprache folgt <html lang> (DE-Seite / bzw. EN-Seite /en/) → wechselt mit dem DE • EN-Umschalter.
 * - Respektiert prefers-reduced-motion (dann nur ruhende, statische Akzente).
 */
(function () {
  'use strict';

  /* Halloween-Neon-Vergleichsvariante nur per ?neon=1 (Halloween v3 bleibt Standard) */
  var HALLOWEEN_NEON = (function () { try { return new URLSearchParams(location.search).get('neon') === '1'; } catch (e) { return false; } })();

  /* ── Konfiguration: Zeiträume (Monat/Tag, inklusive) ─────────────────────
   * Reihenfolge = Priorität! Inas Geburtstag (10.12.) steht VOR Weihnachten. */
  var EVENTS = [
    { id: 'birthday',  label: 'Inas Geburtstag',     from: [12, 10], to: [12, 10], enabled: true },
    { id: 'christmas', label: 'Weihnachten',         from: [12, 1],  to: [12, 26], enabled: true },
    { id: 'newyear',   label: 'Silvester / Neujahr', from: [12, 27], to: [1, 2],   enabled: true },
    { id: 'winter',    label: 'Eisiger Winter',      from: [1, 3],   to: [1, 31],  enabled: true },
    { id: 'valentine', label: 'Valentinstag',        from: [2, 7],   to: [2, 15],  enabled: true },
    { id: 'easter',    label: 'Ostern / Frühling',   easterOffset: [-14, 7],        enabled: true },
    { id: 'halloween', label: 'Halloween',           from: [10, 24], to: [10, 31], enabled: true },
    /* Karneval / Fasching: Sessionsauftakt am 11.11. + Straßenkarneval Weiberfastnacht (Ostern − 52)
     * bis Veilchendienstag (Ostern − 47). Valentinstag (7.–15. Feb.) steht davor und hat immer Vorrang. */
    { id: 'karneval',  label: 'Karneval / Fasching', from: [11, 11], to: [11, 11], easterOffset: [-52, -47], enabled: true }
  ];

  /* Header-Badge. "short" wird auf schmalen Handys (≤ 380 px) statt "full" gezeigt. */
  var BADGES = {
    christmas: { icon: 'snowflake',
      de: { full: 'Frohe Weihnachten', short: 'Frohe Weihnachten' },
      en: { full: 'Merry Christmas',   short: 'Merry Christmas' } },
    newyear: { icon: 'sparkle', yearFromDate: true,
      de: { full: 'Frohes neues Jahr {year}', short: 'Frohes {year}' },
      en: { full: 'Happy New Year {year}',    short: 'Happy {year}' } },
    winter: { icon: 'iceCrystal',
      de: { full: 'Eisiger Winter', short: 'Eisiger Winter' },
      en: { full: 'Frosty Winter',  short: 'Frosty Winter' } },
    valentine: { icon: 'heart',
      de: { full: 'Valentinstag',    short: 'Valentinstag' },
      en: { full: "Valentine's Day", short: "Valentine's" } },
    easter: { icon: 'blossom',
      de: { full: 'Frohe Ostern', short: 'Frohe Ostern' },
      en: { full: 'Happy Easter', short: 'Happy Easter' } },
    birthday: { icon: 'crown',
      de: { full: 'Happy Birthday Ina Silja!', short: "Ina Silja's B-Day!" },
      en: { full: 'Happy Birthday Ina Silja!', short: "Ina Silja's B-Day!" } },
    halloween: { icon: 'moon',
      de: { full: 'Happy Halloween', short: 'Happy Halloween' },
      en: { full: 'Happy Halloween', short: 'Happy Halloween' } },
    karneval: { icon: 'confetti',
      de: { full: 'Kölle Alaaf!', short: 'Alaaf!' },
      en: { full: 'Kölle Alaaf!', short: 'Alaaf!' } }
  };

  var ICONS = {
    snowflake: '<svg viewBox="0 0 24 24" aria-hidden="true" focusable="false"><g fill="none" stroke="currentColor" stroke-width="1.1" stroke-linecap="round">' +
      '<path d="M12 2v20M3.34 7l17.32 10M3.34 17l17.32-10"/>' +
      '<path d="M12 5.2 10.2 3.6M12 5.2l1.8-1.6M12 18.8l-1.8 1.6M12 18.8l1.8 1.6"/>' +
      '<path d="m6.1 8.6-2.4-.4M6.1 8.6l-.6-2.3M17.9 15.4l2.4.4M17.9 15.4l.6 2.3"/>' +
      '<path d="m6.1 15.4-2.4.4M6.1 15.4l-.6 2.3M17.9 8.6l2.4-.4M17.9 8.6l.6-2.3"/></g></svg>',
    sparkle: '<svg viewBox="0 0 24 24" aria-hidden="true" focusable="false">' +
      '<path d="M12 1.5c.6 5.6 4.4 9.4 10.5 10.5C16.4 13.1 12.6 16.9 12 22.5 11.4 16.9 7.6 13.1 1.5 12 7.6 10.9 11.4 7.1 12 1.5Z" fill="currentColor"/>' +
      '<path d="M19.5 2.5c.2 1.7 1.3 2.8 3 3-1.7.2-2.8 1.3-3 3-.2-1.7-1.3-2.8-3-3 1.7-.2 2.8-1.3 3-3Z" fill="currentColor" opacity=".8"/></svg>',
    iceCrystal: '<svg viewBox="0 0 24 24" aria-hidden="true" focusable="false"><g fill="none" stroke="currentColor" stroke-width="1.25" stroke-linecap="round" stroke-linejoin="round">' +
      '<path d="M12 1.8v20.4M3.2 6.9l17.6 10.2M20.8 6.9 3.2 17.1"/>' +
      '<polygon points="12,7.2 16.1,9.6 16.1,14.4 12,16.8 7.9,14.4 7.9,9.6" fill="currentColor" fill-opacity=".18"/>' +
      '<path d="M10.2 4.1 12 5.8l1.8-1.7M10.2 19.9 12 18.2l1.8 1.7"/>' +
      '<path d="m4.5 9.8 2.2-.6-.6-2.2M19.5 14.2l-2.2.6.6 2.2"/>' +
      '<path d="m4.5 14.2 2.2.6-.6 2.2M19.5 9.8l-2.2-.6.6-2.2"/></g></svg>',
    heart: '<svg viewBox="0 0 24 24" aria-hidden="true" focusable="false">' +
      '<path d="M12 20.6c-.4 0-.8-.15-1.1-.42C6.4 16.2 3 13.1 3 9.2 3 6.3 5.25 4.2 8 4.2c1.65 0 3.15.82 4 2.1.85-1.28 2.35-2.1 4-2.1 2.75 0 5 2.1 5 5 0 3.9-3.4 7-7.9 10.98-.3.27-.7.42-1.1.42Z" fill="currentColor" fill-opacity=".26" stroke="currentColor" stroke-width="1.35" stroke-linejoin="round"/>' +
      '<path d="M18.6 3.2c.15 1.1.9 1.85 2 2-1.1.15-1.85.9-2 2-.15-1.1-.9-1.85-2-2 1.1-.15 1.85-.9 2-2Z" fill="currentColor"/></svg>',
    blossom: '<svg viewBox="0 0 24 24" aria-hidden="true" focusable="false">' +
      '<g fill="currentColor" fill-opacity=".28" stroke="currentColor" stroke-width="1.15" stroke-linejoin="round">' +
      '<path d="M12 11.5c-2.6-3.4-2.4-7.6 0-9.2 2.4 1.6 2.6 5.8 0 9.2Z"/>' +
      '<path d="M12.4 11.8c2.6-3.4 6.6-4.4 9.1-2.5-.8 2.8-4.7 4.3-9.1 2.5Z"/>' +
      '<path d="M12.2 12.4c3.9 1.4 6.1 5 5 8-2.9.1-5.6-3.2-5-8Z"/>' +
      '<path d="M11.8 12.4c.6 4.8-2.1 8.1-5 8-1.1-3 1.1-6.6 5-8Z"/>' +
      '<path d="M11.6 11.8c-4.4 1.8-8.3.3-9.1-2.5 2.5-1.9 6.5-.9 9.1 2.5Z"/></g>' +
      '<circle cx="12" cy="12" r="1.7" fill="currentColor"/></svg>',
    crown: '<svg viewBox="0 0 24 24" aria-hidden="true" focusable="false">' +
      '<path d="M3.5 17.5 5 8.5l4.2 3.8L12 6l2.8 6.3L19 8.5l1.5 9Z" fill="currentColor" fill-opacity=".25" stroke="currentColor" stroke-width="1.3" stroke-linejoin="round"/>' +
      '<line x1="4.5" y1="20" x2="19.5" y2="20" stroke="currentColor" stroke-width="1.3" stroke-linecap="round"/>' +
      '<circle cx="12" cy="4.2" r="1.1" fill="currentColor"/><circle cx="4.8" cy="6.8" r=".95" fill="currentColor"/><circle cx="19.2" cy="6.8" r=".95" fill="currentColor"/></svg>',
    moon: '<svg viewBox="0 0 24 24" aria-hidden="true" focusable="false">' +
      '<path d="M15.8 3.6a8.6 8.6 0 1 0 4.6 14.3A7.2 7.2 0 0 1 15.8 3.6Z" fill="currentColor" fill-opacity=".26" stroke="currentColor" stroke-width="1.3" stroke-linejoin="round"/>' +
      '<path d="M18.2 4.8c.2 1.4 1 2.2 2.4 2.4-1.4.2-2.2 1-2.4 2.4-.2-1.4-1-2.2-2.4-2.4 1.4-.2 2.2-1 2.4-2.4Z" fill="currentColor"/></svg>',
    /* Karneval: kleine Konfetti-Kanone mit Konfetti-Funken */
    confetti: '<svg viewBox="0 0 24 24" aria-hidden="true" focusable="false">' +
      '<path d="M3.2 20.8 8.4 9.6l6 6Z" fill="currentColor" fill-opacity=".3" stroke="currentColor" stroke-width="1.3" stroke-linejoin="round"/>' +
      '<path d="M6.6 13.6 10.4 17.4" stroke="currentColor" stroke-width="1.1" stroke-linecap="round" opacity=".8"/>' +
      '<rect x="13.2" y="3.2" width="3" height="4.2" rx=".6" transform="rotate(24 14.7 5.3)" fill="currentColor"/>' +
      '<path d="M19.2 8.2 21 10l-1.8 1.8L17.4 10Z" fill="currentColor" opacity=".9"/>' +
      '<circle cx="12.2" cy="10.4" r="1.25" fill="currentColor" opacity=".85"/>' +
      '<path d="M17.6 3.4c1.6.4 2.4 1.6 2.2 3.2" fill="none" stroke="currentColor" stroke-width="1.1" stroke-linecap="round" opacity=".8"/></svg>'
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

  /* Gregorianischer Computus (Meeus/Jones/Butcher) – berechnet Ostersonntag für jedes Jahr */
  function easterSunday(y) {
    var a = y % 19;
    var b = Math.floor(y / 100);
    var c = y % 100;
    var d = Math.floor(b / 4);
    var e = b % 4;
    var f = Math.floor((b + 8) / 25);
    var g = Math.floor((b - f + 1) / 3);
    var h = (19 * a + b - d - g + 15) % 30;
    var i = Math.floor(c / 4);
    var k = c % 4;
    var l = (32 + 2 * e + 2 * i - h - k) % 7;
    var m = Math.floor((a + 11 * h + 22 * l) / 451);
    var month = Math.floor((h + l - 7 * m + 114) / 31);
    var day = ((h + l - 7 * m + 114) % 31) + 1;
    return { y: y, m: month, d: day };
  }

  function utcDayNum(y, m, d) {
    return Math.floor(Date.UTC(y, m - 1, d) / 86400000);
  }

  function inEasterWindow(t, off) {
    var es = easterSunday(t.y);
    var diff = utcDayNum(t.y, t.m, t.d) - utcDayNum(es.y, es.m, es.d);
    return diff >= off[0] && diff <= off[1];
  }

  function inRange(t, from, to) {
    var v = t.m * 100 + t.d, a = from[0] * 100 + from[1], b = to[0] * 100 + to[1];
    return a <= b ? (v >= a && v <= b) : (v >= a || v <= b);
  }

  /* Karneval: 11.11. oder Weiberfastnacht … Veilchendienstag */
  function inKarneval(t, e) {
    if (e.from && inRange(t, e.from, e.to)) return true;
    return !!(e.easterOffset && inEasterWindow(t, e.easterOffset));
  }

  function detect(t) {
    var karneval = null;
    for (var k = 0; k < EVENTS.length; k++) {
      if (EVENTS[k].id === 'karneval' && EVENTS[k].enabled && inKarneval(t, EVENTS[k])) karneval = 'karneval';
    }
    for (var i = 0; i < EVENTS.length; i++) {
      var e = EVENTS[i];
      if (!e.enabled || e.id === 'karneval') continue;
      if (e.from && inRange(t, e.from, e.to)) {
        /* Valentinstag (7.–15. Februar) hat IMMER Vorrang vor dem Straßenkarneval (Wunsch von Christian) */
        if (karneval && e.id !== 'valentine') return karneval;
        return e.id;
      }
      if (e.easterOffset && inEasterWindow(t, e.easterOffset)) { if (karneval) return karneval; return e.id; }
      if (e.dates && e.dates[t.y]) {
        var r = e.dates[t.y], a = r[0].split('-'), b = r[1].split('-');
        if (inRange(t, [+a[0], +a[1]], [+b[0], +b[1]])) { if (karneval) return karneval; return e.id; }
      }
    }
    return karneval;
  }

  function resolve() {
    var q;
    try { q = new URLSearchParams(location.search); } catch (e) { q = { get: function () { return null; } }; }
    var forced = (q.get('season') || '').toLowerCase();
    if (forced === 'silvester') forced = 'newyear'; // Alias ?season=silvester → newyear
    if (forced === 'carnival' || forced === 'fasching') forced = 'karneval'; // Aliase → karneval
    var today = berlinToday(q.get('seasonDate'));
    if (forced) {
      if (forced === 'none' || forced === 'off' || forced === 'standard') return { id: null, today: today };
      if (EVENTS.some(function (e) { return e.id === forced; })) return { id: forced, today: today };
    }
    return { id: detect(today), today: today };
  }

  var state = resolve();
  var root = document.documentElement;
  if (!state.id) {
    // Default-Look (kein Event aktiv, auch ?season=none): nur dezentes Tipp-Easter-Egg, sonst kein zusätzliches DOM.
    var bootDefaultTap = function () { setupSeasonTapEggs('default'); };
    if (document.body) bootDefaultTap();
    else document.addEventListener('DOMContentLoaded', bootDefaultTap);
    window.InaSiljaSeasonal = { active: state.id, events: EVENTS, today: state.today };
    return;
  }
  root.setAttribute('data-season', state.id);
  if (HALLOWEEN_NEON && state.id === 'halloween') root.setAttribute('data-halloween-neon', '1');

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

    if (state.id === 'christmas' || state.id === 'newyear' || state.id === 'birthday') {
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

    if (state.id === 'halloween') {
      var moon = el('div', 'seasonal-moon');
      moon.innerHTML = halloweenMoon();
      parent.insertBefore(moon, last.nextSibling);
      last = moon;

      var pk = el('div', 'seasonal-pumpkins');
      pk.innerHTML = halloweenPumpkins();
      var pkw = window.innerWidth, pkrt;
      window.addEventListener('resize', function () { clearTimeout(pkrt); pkrt = setTimeout(function () { if (window.innerWidth !== pkw) { pkw = window.innerWidth; pk.innerHTML = halloweenPumpkins(); } }, 150); });
      parent.insertBefore(pk, last.nextSibling);
      last = pk;
    }

    if (state.id === 'karneval') {
      var ks = el('div', 'seasonal-layer seasonal-karneval-streamers');
      ks.innerHTML = karnevalStreamers();
      parent.insertBefore(ks, last.nextSibling);
      last = ks;
    }

    if (state.id === 'easter') {
      var es = el('div', 'seasonal-easter-scene');
      es.innerHTML = easterScene();
      var esw = window.innerWidth, esrt;
      window.addEventListener('resize', function () { clearTimeout(esrt); esrt = setTimeout(function () { if (window.innerWidth !== esw) { esw = window.innerWidth; es.innerHTML = easterScene(); } }, 150); });
      parent.insertBefore(es, last.nextSibling);
      last = es;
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

    watchProfileRing(); // Silvester: nur zarte funkelnde Mini-Sternchen ums Profilbild (kein Ring)

    if (state.id === 'newyear') startFireworks(canvas);
    else if (state.id === 'winter') startWinter(canvas);
    else if (state.id === 'valentine') startValentine(canvas);
    else if (state.id === 'easter') startEaster(canvas);
    else if (state.id === 'birthday') startBirthday(canvas);
    else if (state.id === 'halloween') startHalloween(canvas);
    else if (state.id === 'karneval') startKarneval(canvas);
    else startSnow(canvas);

    setupSeasonTapEggs(state.id);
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

  /* ── Karneval: glänzende, geringelte Luftschlangen in den oberen Ecken (inline SVG) ── */
  function karnevalStreamers() {
    function f(n) { return (Math.round(n * 10) / 10).toString(); }
    // Punkt auf einer Spirale, deren Radius von r0 auf r1 schrumpft
    function spiral(cx, cy, r0, r1, a0, turns, n) {
      var pts = [];
      for (var i = 0; i <= n; i++) {
        var u = i / n, a = a0 + u * turns * Math.PI * 2, r = r0 + (r1 - r0) * u;
        pts.push([cx + Math.cos(a) * r, cy + Math.sin(a) * r]);
      }
      return pts;
    }
    function pathOf(pts) {
      var d = 'M' + f(pts[0][0]) + ' ' + f(pts[0][1]);
      for (var i = 1; i < pts.length - 1; i++) {
        var mx = (pts[i][0] + pts[i + 1][0]) / 2, my = (pts[i][1] + pts[i + 1][1]) / 2;
        d += ' Q' + f(pts[i][0]) + ' ' + f(pts[i][1]) + ' ' + f(mx) + ' ' + f(my);
      }
      var l = pts[pts.length - 1];
      return d + ' L' + f(l[0]) + ' ' + f(l[1]);
    }
    // Eine Luftschlange = Band (Verlauf) + feiner Glanzstreifen + dunkle Kante für Tiefe
    function ribbon(pts, gid, w, cls, delay) {
      var d = pathOf(pts);
      return '<g class="ks-ribbon ' + cls + '" style="animation-delay:' + delay + 's">' +
        '<path d="' + d + '" fill="none" stroke="rgba(20,4,34,.45)" stroke-width="' + f(w + 1.6) + '" stroke-linecap="round" transform="translate(0.8,1.4)"/>' +
        '<path d="' + d + '" fill="none" stroke="url(#' + gid + ')" stroke-width="' + f(w) + '" stroke-linecap="round"/>' +
        '<path d="' + d + '" fill="none" stroke="rgba(255,255,255,.55)" stroke-width="' + f(w * 0.26) + '" stroke-linecap="round" transform="translate(-0.6,-0.8)"/>' +
        '</g>';
    }
    function grad(id, stops, horiz) {
      var g = '<linearGradient id="' + id + '" x1="0" y1="0" x2="' + (horiz ? '1' : '0') + '" y2="' + (horiz ? '0' : '1') + '">';
      for (var i = 0; i < stops.length; i++) g += '<stop offset="' + stops[i][0] + '" stop-color="' + stops[i][1] + '"/>';
      return g + '</linearGradient>';
    }
    var defs = '<defs>' +
      grad('ks-gold', [['0', '#fff4cf'], ['.35', '#f3cf7a'], ['.7', '#c9963a'], ['1', '#ffe9ad']], false) +
      grad('ks-pink', [['0', '#ffd3f1'], ['.4', '#ff4fc0'], ['.75', '#c4188a'], ['1', '#ff9adf']], false) +
      grad('ks-cyan', [['0', '#d8fbff'], ['.4', '#4fe3ff'], ['.75', '#1499c9'], ['1', '#a6f3ff']], false) +
      grad('ks-lav',  [['0', '#f0e2ff'], ['.45', '#b98cff'], ['.8', '#7a4ad0'], ['1', '#dcc4ff']], false) +
      '</defs>';

    // LINKS: hängt unterhalb des Saison-Badges an der linken Kante (beginnt bei y ≈ 64)
    var L = '<svg class="ks-side ks-left" viewBox="0 0 150 330" aria-hidden="true" focusable="false">' + defs + '<g transform="translate(24,0)">';
    var l1 = [[-6, 70], [10, 96], [4, 128], [16, 150]];
    l1 = l1.concat(spiral(30, 160, 17, 3.5, Math.PI * 0.95, 2.1, 44).slice(1));
    L += ribbon(l1, 'ks-gold', 5.2, 'ks-sway-a', -1.2);
    var l2 = [[-4, 128], [8, 160], [2, 196], [12, 222]];
    l2 = l2.concat(spiral(24, 232, 14, 3, Math.PI * 1.05, 1.9, 38).slice(1));
    L += ribbon(l2, 'ks-pink', 4.4, 'ks-sway-b', -3.4);
    var l3 = [[-6, 196], [6, 228], [0, 262], [8, 284]];
    l3 = l3.concat(spiral(18, 292, 11, 2.6, Math.PI * 0.9, 1.7, 32).slice(1));
    L += ribbon(l3, 'ks-cyan', 3.6, 'ks-sway-c', -0.4);
    L += '</g></svg>';

    // RECHTS: von der oberen rechten Ecke herab, unterhalb des DE • EN-Umschalters nach innen schwingend
    var R = '<svg class="ks-side ks-right" viewBox="0 0 170 360" aria-hidden="true" focusable="false">' + defs + '<g transform="translate(-20,0)">';
    var r1 = [[176, 58], [160, 84], [166, 116], [150, 138]];
    r1 = r1.concat(spiral(134, 148, 18, 3.5, Math.PI * 0.1, -2.1, 44).slice(1));
    R += ribbon(r1, 'ks-pink', 5.2, 'ks-sway-b', -2.1);
    var r2 = [[174, 118], [160, 150], [166, 186], [152, 210]];
    r2 = r2.concat(spiral(140, 220, 14, 3, Math.PI * 0.0, -1.9, 38).slice(1));
    R += ribbon(r2, 'ks-cyan', 4.4, 'ks-sway-a', -4.2);
    var r3 = [[176, 190], [164, 222], [170, 254], [160, 276]];
    r3 = r3.concat(spiral(150, 284, 11, 2.6, Math.PI * 0.1, -1.7, 32).slice(1));
    R += ribbon(r3, 'ks-gold', 3.6, 'ks-sway-c', -0.9);
    var r4 = [[120, -6], [128, 16], [118, 36], [126, 52]];
    r4 = r4.concat(spiral(134, 62, 10, 2.4, Math.PI * 1.3, 1.6, 30).slice(1));
    R += ribbon(r4, 'ks-lav', 3.2, 'ks-sway-a', -2.8);
    R += '</g></svg>';
    return L + R;
  }

  /* ── Halloween: sanft leuchtender Vollmond im oberen Eck ── */
  function halloweenMoon() {
    return '<svg viewBox="0 0 120 120" aria-hidden="true" focusable="false"><defs>' +
      '<radialGradient id="hm-halo"><stop offset="0" stop-color="#fff4d6" stop-opacity=".42"/><stop offset=".38" stop-color="#d8c4ff" stop-opacity=".18"/><stop offset="1" stop-color="#a880ff" stop-opacity="0"/></radialGradient>' +
      '<radialGradient id="hm-disc" cx=".36" cy=".34" r=".72"><stop offset="0" stop-color="#fffcf0"/><stop offset=".55" stop-color="#f5e6c4"/><stop offset=".86" stop-color="#d8c2a8"/><stop offset="1" stop-color="#baa2c4"/></radialGradient>' +
      '</defs>' +
      '<circle cx="60" cy="60" r="58" fill="url(#hm-halo)"/>' +
      '<circle cx="60" cy="60" r="24" fill="url(#hm-disc)"/>' +
      '<g fill="#8c7399" opacity=".16">' +
        '<circle cx="52" cy="52" r="4.6"/><circle cx="66" cy="49" r="3.1"/><circle cx="68" cy="64" r="5.2"/>' +
        '<circle cx="53" cy="68" r="2.8"/><circle cx="60" cy="58" r="2.1"/>' +
      '</g></svg>';
  }

  /* ── Ostern: frische Frühlingswiese mit süßen Osterhäschen, bunten Ostereiern & Blumen ── */
  function easterScene() {
    var W = Math.max(320, window.innerWidth || 390);
    var H = W < 600 ? 156 : 176;
    var s = '<svg viewBox="0 0 ' + W + ' ' + H + '" preserveAspectRatio="none" aria-hidden="true" focusable="false"><defs>' +
      '<linearGradient id="es-grass-back" x1="0" y1="0" x2="0" y2="1"><stop offset="0" stop-color="#8cf25a" stop-opacity=".82"/><stop offset="1" stop-color="#3CD668" stop-opacity=".92"/></linearGradient>' +
      '<linearGradient id="es-grass-front" x1="0" y1="0" x2="0" y2="1"><stop offset="0" stop-color="#a4f866" stop-opacity=".92"/><stop offset="1" stop-color="#46dc5e" stop-opacity=".96"/></linearGradient>' +
      '<linearGradient id="es-bunny" x1="0" y1="0" x2="0" y2="1"><stop offset="0" stop-color="#fffdf9"/><stop offset="1" stop-color="#f2e6dc"/></linearGradient>' +
      '<linearGradient id="es-ear" x1="0" y1="0" x2="0" y2="1"><stop offset="0" stop-color="#ffb8dc"/><stop offset="1" stop-color="#ff85c2"/></linearGradient>' +
      '</defs>';

    // Sanfte Gras-Hügel ganz unten (Text & Swipe-Dots bleiben komplett frei)
    s += '<path d="M0,' + (H - 22) + ' Q' + (W * 0.22).toFixed(0) + ',' + (H - 44) + ' ' + (W * 0.48).toFixed(0) + ',' + (H - 26) + ' T' + W + ',' + (H - 28) + ' L' + W + ',' + H + ' L0,' + H + ' Z" fill="url(#es-grass-back)"/>';

    // Süßes Osterhäschen links unten (schaut fröhlich aus dem Gras)
    function bunny(cx, cy, sc, flip, side) {
      var tr = 'translate(' + cx.toFixed(1) + ',' + cy.toFixed(1) + ') scale(' + (flip ? -sc : sc) + ',' + sc + ')';
      return '<g transform="' + tr + '"><g class="es-bunny es-bunny-' + side + '">' +
        // Linkes & rechtes langes Häschenohr (wackeln/knicken niedlich)
        '<g class="es-ear-l"><ellipse cx="-10" cy="-34" rx="6.5" ry="18" transform="rotate(-14 -10 -34)" fill="url(#es-bunny)" stroke="#e6d4c8" stroke-width="1"/>' +
        '<ellipse cx="-10" cy="-33" rx="3.4" ry="12.5" transform="rotate(-14 -10 -33)" fill="url(#es-ear)"/></g>' +
        '<g class="es-ear-r"><ellipse cx="10" cy="-35" rx="6.5" ry="18" transform="rotate(12 10 -35)" fill="url(#es-bunny)" stroke="#e6d4c8" stroke-width="1"/>' +
        '<ellipse cx="10" cy="-34" rx="3.4" ry="12.5" transform="rotate(12 10 -34)" fill="url(#es-ear)"/></g>' +
        // Kopf & Körperchen
        '<ellipse cx="0" cy="4" rx="19" ry="16" fill="url(#es-bunny)"/>' +
        '<circle cx="0" cy="-12" r="16.5" fill="url(#es-bunny)" stroke="#ebdacf" stroke-width=".9"/>' +
        // Süße leuchtende Äuglein + Glanzpunkte (blinzeln / zwinkern)
        '<g class="es-eye es-eye-l"><circle cx="-6" cy="-14" r="2.3" fill="#2b1e26"/><circle cx="-5.2" cy="-14.8" r=".8" fill="#fff"/></g>' +
        '<g class="es-eye es-eye-r"><circle cx="6" cy="-14" r="2.3" fill="#2b1e26"/><circle cx="6.8" cy="-14.8" r=".8" fill="#fff"/></g>' +
        '<g class="es-lid es-lid-l"><path d="M-8.8,-14 Q-6,-11.9 -3.2,-14" fill="none" stroke="#2b1e26" stroke-width="1.2" stroke-linecap="round"/></g>' +
        '<g class="es-lid es-lid-r"><path d="M3.2,-14 Q6,-11.9 8.8,-14" fill="none" stroke="#2b1e26" stroke-width="1.2" stroke-linecap="round"/></g>' +
        // Rosa Bäckchen & süßes Stupsnäschen + Lächeln
        '<ellipse cx="-10.5" cy="-10" rx="3.4" ry="2" fill="#ff99cc" opacity=".55"/>' +
        '<ellipse cx="10.5" cy="-10" rx="3.4" ry="2" fill="#ff99cc" opacity=".55"/>' +
        '<ellipse cx="0" cy="-9.5" rx="2.3" ry="1.6" fill="#ff7ab8"/>' +
        '<path d="M-3.5,-6.5 Q0,-4 3.5,-6.5" fill="none" stroke="#6b4a58" stroke-width="1.15" stroke-linecap="round"/>' +
        // Kleine Pfötchen
        '<ellipse cx="-9" cy="4" rx="4.2" ry="3.2" fill="#fffaf5" stroke="#e6d4c8" stroke-width=".8"/>' +
        '<ellipse cx="9" cy="4" rx="4.2" ry="3.2" fill="#fffaf5" stroke="#e6d4c8" stroke-width=".8"/>' +
        '</g></g>';
    }

    // Bunt angemaltes Osterei mit Streifen, Punkten oder Zickzack
    function paintedEgg(cx, cy, rx, ry, rot, baseCol, patCol1, patCol2, style) {
      var id = 'eg-' + Math.round(cx) + '-' + Math.round(cy);
      var out = '<g transform="translate(' + cx.toFixed(1) + ',' + cy.toFixed(1) + ') rotate(' + rot + ')">' +
        '<defs><clipPath id="' + id + '"><path d="M0,' + (-ry) + ' C' + (rx * 0.95) + ',' + (-ry * 0.75) + ' ' + (rx * 1.1) + ',' + (ry * 0.55) + ' 0,' + ry + ' C' + (-rx * 1.1) + ',' + (ry * 0.55) + ' ' + (-rx * 0.95) + ',' + (-ry * 0.75) + ' 0,' + (-ry) + ' Z"/></clipPath></defs>' +
        '<path d="M0,' + (-ry) + ' C' + (rx * 0.95) + ',' + (-ry * 0.75) + ' ' + (rx * 1.1) + ',' + (ry * 0.55) + ' 0,' + ry + ' C' + (-rx * 1.1) + ',' + (ry * 0.55) + ' ' + (-rx * 0.95) + ',' + (-ry * 0.75) + ' 0,' + (-ry) + ' Z" fill="' + baseCol + '"/>' +
        '<g clip-path="url(#' + id + ')">';
      if (style === 0) {
        // Zickzack & Punkte
        out += '<rect x="' + (-rx) + '" y="' + (-ry * 0.25) + '" width="' + (rx * 2) + '" height="' + (ry * 0.48) + '" fill="' + patCol1 + '" opacity=".88"/>' +
          '<path d="M' + (-rx) + ',' + (-ry * 0.02) + ' L' + (-rx * 0.5) + ',' + (-ry * 0.24) + ' L0,' + (ry * 0.14) + ' L' + (rx * 0.5) + ',' + (-ry * 0.24) + ' L' + rx + ',' + (-ry * 0.02) + '" fill="none" stroke="' + patCol2 + '" stroke-width="2" stroke-linecap="round" stroke-linejoin="round"/>' +
          '<circle cx="' + (-rx * 0.4) + '" cy="' + (-ry * 0.52) + '" r="1.8" fill="#fff" opacity=".9"/>' +
          '<circle cx="' + (rx * 0.35) + '" cy="' + (-ry * 0.52) + '" r="1.8" fill="#fff" opacity=".9"/>' +
          '<circle cx="0" cy="' + (ry * 0.55) + '" r="2" fill="' + patCol2 + '"/>';
      } else if (style === 1) {
        // Fröhliche Pastell-Streifen & Polka-Dots
        out += '<rect x="' + (-rx) + '" y="' + (-ry * 0.42) + '" width="' + (rx * 2) + '" height="' + (ry * 0.26) + '" fill="' + patCol1 + '"/>' +
          '<rect x="' + (-rx) + '" y="' + (ry * 0.14) + '" width="' + (rx * 2) + '" height="' + (ry * 0.26) + '" fill="' + patCol2 + '"/>' +
          '<circle cx="' + (-rx * 0.42) + '" cy="0" r="2.1" fill="#fff" opacity=".92"/>' +
          '<circle cx="0" cy="0" r="2.1" fill="#fff" opacity=".92"/>' +
          '<circle cx="' + (rx * 0.42) + '" cy="0" r="2.1" fill="#fff" opacity=".92"/>';
      } else {
        // Blumen-/Herzchen-Punkte
        out += '<rect x="' + (-rx) + '" y="' + (-ry * 0.15) + '" width="' + (rx * 2) + '" height="' + (ry * 0.32) + '" fill="' + patCol1 + '" opacity=".85"/>' +
          '<circle cx="-4" cy="' + (-ry * 0.45) + '" r="2.3" fill="' + patCol2 + '"/>' +
          '<circle cx="4.5" cy="' + (-ry * 0.42) + '" r="2" fill="#fff"/>' +
          '<circle cx="-3.5" cy="' + (ry * 0.48) + '" r="2" fill="#fff"/>' +
          '<circle cx="4" cy="' + (ry * 0.45) + '" r="2.3" fill="' + patCol2 + '"/>';
      }
      // Glanzlicht auf dem Ei
      out += '<ellipse cx="' + (-rx * 0.32) + '" cy="' + (-ry * 0.34) + '" rx="' + (rx * 0.2) + '" ry="' + (ry * 0.32) + '" transform="rotate(-18 ' + (-rx * 0.32) + ' ' + (-ry * 0.34) + ')" fill="#fff" opacity=".36"/>' +
        '</g>' +
        '<path d="M0,' + (-ry) + ' C' + (rx * 0.95) + ',' + (-ry * 0.75) + ' ' + (rx * 1.1) + ',' + (ry * 0.55) + ' 0,' + ry + ' C' + (-rx * 1.1) + ',' + (ry * 0.55) + ' ' + (-rx * 0.95) + ',' + (-ry * 0.75) + ' 0,' + (-ry) + ' Z" fill="none" stroke="rgba(255,255,255,.55)" stroke-width="1"/>' +
        '</g>';
      return out;
    }

    // Frühlingsblümchen
    function flower(cx, cy, r, petalCol, centerCol) {
      var out = '<g transform="translate(' + cx.toFixed(1) + ',' + cy.toFixed(1) + ')">';
      for (var k = 0; k < 5; k++) {
        var a = (k * 72) * Math.PI / 180;
        out += '<circle cx="' + (Math.cos(a) * r * 0.75).toFixed(1) + '" cy="' + (Math.sin(a) * r * 0.75).toFixed(1) + '" r="' + (r * 0.62).toFixed(1) + '" fill="' + petalCol + '"/>';
      }
      out += '<circle cx="0" cy="0" r="' + (r * 0.52).toFixed(1) + '" fill="' + centerCol + '"/></g>';
      return out;
    }

    // Zwei süße Osterhäschen an den unteren Rändern (links & rechts)
    s += bunny(34, H - 20, 0.76, false, 'left');
    s += bunny(W - 36, H - 19, 0.70, true, 'right');

    // Bunt angemalte Ostereier im Gras verteilt (links, rechts & dezent am Rand)
    s += paintedEgg(74, H - 24, 10.5, 13.5, 14, '#ff4fb8', '#ffe12e', '#ffffff', 0);
    s += paintedEgg(18, H - 19, 9.5, 12.2, -16, '#2fd0ff', '#ff62c4', '#ffe033', 1);
    s += paintedEgg(W - 76, H - 22, 10.5, 13.5, -12, '#ffd91f', '#ff4fb8', '#2fd0ff', 2);
    s += paintedEgg(W - 18, H - 18, 9.0, 11.8, 15, '#b56bff', '#3dffb0', '#ffe033', 0);
    if (W >= 360) {
      s += paintedEgg(W * 0.5, H - 14, 8.8, 11.2, 6, '#3dffb0', '#ff4fb8', '#ffe12e', 1);
    }

    // Vorderer Grassaum & kleine Frühlingsblumen
    s += '<path d="M0,' + (H - 12) + ' Q' + (W * 0.28).toFixed(0) + ',' + (H - 24) + ' ' + (W * 0.55).toFixed(0) + ',' + (H - 13) + ' T' + W + ',' + (H - 15) + ' L' + W + ',' + H + ' L0,' + H + ' Z" fill="url(#es-grass-front)"/>';
    s += flower(98, H - 16, 5.2, '#fff7fb', '#ffd633');
    s += flower(56, H - 11, 4.4, '#ff6fc4', '#ffe033');
    s += flower(W - 100, H - 15, 5.2, '#ffe23a', '#ff4fb8');
    s += flower(W - 56, H - 10, 4.4, '#ffffff', '#ffd633');
    s += flower(W * 0.36, H - 12, 4.0, '#ffd0ec', '#ffe866');
    s += flower(W * 0.65, H - 11, 4.2, '#fff9e6', '#ff99cc');

    return s + '</svg>';
  }

  /* ── Halloween: süße, warm leuchtende Kürbisse in den unteren Ecken ── */
  function halloweenPumpkins() {
    var W = Math.max(320, window.innerWidth || 390);
    var H = 118;
    var s = '<svg viewBox="0 0 ' + W + ' ' + H + '" preserveAspectRatio="none" aria-hidden="true" focusable="false"><defs>' +
      '<radialGradient id="pk-aura-orange"><stop offset="0" stop-color="#ff8c1a" stop-opacity=".55"/><stop offset=".55" stop-color="#ff5500" stop-opacity=".18"/><stop offset="1" stop-color="#ff5500" stop-opacity="0"/></radialGradient>' +
      '<radialGradient id="pk-aura-green"><stop offset="0" stop-color="#39ff14" stop-opacity=".35"/><stop offset="1" stop-color="#39ff14" stop-opacity="0"/></radialGradient>' +
      '<linearGradient id="pk-body" x1="0" y1="0" x2="0" y2="1"><stop offset="0" stop-color="#ff9a2e"/><stop offset=".55" stop-color="#f2670a"/><stop offset="1" stop-color="#a83600"/></linearGradient>' +
      '<linearGradient id="pk-glow-face" x1="0" y1="0" x2="0" y2="1"><stop offset="0" stop-color="#fff8b0"/><stop offset="1" stop-color="#ffb700"/></linearGradient>' +
      '</defs>';

    function pumpkin(cx, cy, sc, tilt) {
      return '<g transform="translate(' + cx.toFixed(1) + ',' + cy.toFixed(1) + ') rotate(' + tilt + ') scale(' + sc + ')">' +
        '<circle class="pk-glow" cx="0" cy="2" r="44" fill="url(#pk-aura-orange)"/>' +
        // Grüner Stiel
        '<path d="M-2,-20 Q0,-31 7,-32 Q4,-25 3,-20 Z" fill="#46c93a" stroke="#1e6618" stroke-width="1"/>' +
        // Kürbis-Rippen
        '<ellipse cx="-14" cy="0" rx="13" ry="20" fill="#d95404"/>' +
        '<ellipse cx="14" cy="0" rx="13" ry="20" fill="#d95404"/>' +
        '<ellipse cx="-7" cy="0" rx="13" ry="21" fill="url(#pk-body)"/>' +
        '<ellipse cx="7" cy="0" rx="13" ry="21" fill="url(#pk-body)"/>' +
        '<ellipse cx="0" cy="0" rx="11" ry="21.5" fill="url(#pk-body)" stroke="rgba(255,190,110,.28)" stroke-width=".8"/>' +
        // Leuchtendes süßes Kürbis-Gesicht
        '<g class="pk-glow" fill="url(#pk-glow-face)">' +
          '<polygon points="-12,-5 -5,-9 -4,-2"/>' +
          '<polygon points="12,-5 5,-9 4,-2"/>' +
          '<polygon points="0,-2 -2.2,2 2.2,2"/>' +
          '<path d="M-12,6 Q-6,13 0,11 Q6,13 12,6 Q8,10 5,8 L3,11 L0,8 L-3,11 L-5,8 Q-8,10 -12,6 Z"/>' +
        '</g></g>';
    }

    // Dezenter Neon-Grün-Bodenschimmer + 3 süße Kürbisse in den unteren Ecken
    s += '<ellipse cx="44" cy="' + (H - 8) + '" rx="56" ry="20" fill="url(#pk-aura-green)"/>';
    s += '<ellipse cx="' + (W - 44) + '" cy="' + (H - 8) + '" rx="56" ry="20" fill="url(#pk-aura-green)"/>';
    s += pumpkin(36, H - 26, 0.92, -6);
    s += pumpkin(74, H - 17, 0.56, 9);
    s += pumpkin(W - 38, H - 25, 0.88, 7);

    return s + '</svg>';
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


  /* ── Runde 4: event-eigene Profilbild-Rahmen statt des gleichen Leuchtrings ── */
  function avatarDecor(id) {
    var cx = 150, cy = 150, R0 = 103; // Bildkante (inkl. weißem Rand) im 300er-Viewbox
    function pol(deg, r) { var a = deg * Math.PI / 180; return [cx + Math.cos(a) * r, cy + Math.sin(a) * r]; }
    function f(n) { return n.toFixed(1); }
    var head = '<svg class="seasonal-wreath seasonal-adecor seasonal-adecor-' + id + '" viewBox="0 0 300 300" aria-hidden="true" focusable="false">';
    var out = '';
    var rnd = seeded(id.length * 131 + 7);
    if (id === 'easter') {
      // Fröhliche, strahlende Sonnenstrahlen rund ums Profilbild
      out += '<defs><linearGradient id="ad-ray" gradientUnits="userSpaceOnUse" x1="0" y1="' + (150 - R0) + '" x2="0" y2="' + (150 - R0 - 40) + '"><stop offset="0" stop-color="#fffbe0" stop-opacity="1"/><stop offset=".55" stop-color="#ffe14a" stop-opacity=".92"/><stop offset="1" stop-color="#ffcf1f" stop-opacity=".25"/></linearGradient>' +
        '<radialGradient id="ad-sunhalo"><stop offset=".72" stop-color="#fff3a0" stop-opacity="0"/><stop offset=".8" stop-color="#ffe873" stop-opacity=".55"/><stop offset="1" stop-color="#ffd633" stop-opacity="0"/></radialGradient></defs>';
      out += '<circle class="seasonal-sunhalo" cx="150" cy="150" r="' + (R0 + 34) + '" fill="url(#ad-sunhalo)"/>';
      out += '<g class="seasonal-sunrays">';
      var NR = 24;
      for (var d = 0; d < NR; d++) {
        var ang = d * (360 / NR) - 90;
        var long = d % 2 === 0;
        var len = long ? 40 : 25, hw = long ? 6.4 : 3.8;
        out += '<path d="M' + f(-hw) + ' ' + f(-(R0 + 3)) + ' L' + f(hw) + ' ' + f(-(R0 + 3)) + ' L' + f(hw * 0.25) + ' ' + f(-(R0 + 3 + len)) + ' L' + f(-hw * 0.25) + ' ' + f(-(R0 + 3 + len)) + ' Z" transform="translate(150,150) rotate(' + f(ang) + ')" fill="url(#ad-ray)"/>';
      }
      out += '</g>';
      // sonniger, schmaler Goldrand direkt am Bild
      out += '<circle cx="150" cy="150" r="' + (R0 + 2) + '" fill="none" stroke="#ffe680" stroke-width="2.2" opacity=".95"/>';
      // kleine Frühlings-Glitzer
      for (var e = 0; e < 12; e++) {
        var Pe = pol(e * 30 + 15, R0 + 24 + (e % 2) * 6);
        out += '<circle cx="' + f(Pe[0]) + '" cy="' + f(Pe[1]) + '" r="' + (e % 3 === 0 ? 1.8 : 1.2) + '" fill="' + (e % 2 ? '#ffffff' : '#fff3a8') + '" opacity=".9"/>';
      }
    } else if (id === 'winter') {
      // Klarer, frostiger Kristallrand mit Eis-Glitzer & winzigen Froststernen
      out += '<defs><linearGradient id="ad-frost" x1="0" y1="0" x2="1" y2="1"><stop offset="0" stop-color="#ffffff"/><stop offset=".5" stop-color="#b8f4ff"/><stop offset="1" stop-color="#e6fbff"/></linearGradient></defs>';
      // Winter v6: schimmerndes Polarlicht (Aurora Borealis) ums Profilbild – Grün, Eis-Cyan, Violett im sanften Wechsel
      function aurora(cls, col, a1, a2) {
        return '<defs><radialGradient id="ad-aur-' + cls + '"><stop offset=".70" stop-color="' + col + '" stop-opacity="0"/><stop offset=".755" stop-color="' + col + '" stop-opacity="' + a1 + '"/><stop offset=".86" stop-color="' + col + '" stop-opacity="' + a2 + '"/><stop offset="1" stop-color="' + col + '" stop-opacity="0"/></radialGradient></defs>' +
          '<circle class="seasonal-aurora seasonal-aurora-' + cls + '" cx="150" cy="150" r="' + (R0 + 44) + '" fill="url(#ad-aur-' + cls + ')"/>';
      }
      out += aurora('green', '#2ee89e', '1', '.7');
      out += aurora('cyan', '#4cf0ff', '1', '.68');
      out += aurora('violet', '#b06bff', '1', '.72');
      // zarte Polarlicht-Schleier-Bögen (leicht versetzt, drehen sich langsam)
      out += '<g class="seasonal-aurora-veil seasonal-aurora-veil-a"><circle cx="150" cy="150" r="' + (R0 + 12) + '" fill="none" stroke="#2ee89e" stroke-width="5" stroke-linecap="round" stroke-dasharray="' + f((R0 + 12) * 1.5) + ' ' + f((R0 + 12) * 4.8) + '" opacity=".55"/></g>';
      out += '<g class="seasonal-aurora-veil seasonal-aurora-veil-b"><circle cx="150" cy="150" r="' + (R0 + 15) + '" fill="none" stroke="#c46bff" stroke-width="4.5" stroke-linecap="round" stroke-dasharray="' + f((R0 + 15) * 1.3) + ' ' + f((R0 + 15) * 5) + '" opacity=".5"/></g>';
      // Winter v7: fließende, wogende Polarlicht-Bänder rund ums Profilbild (Wellen laufen sichtbar um den Rand)
      out += '<defs>' +
        '<linearGradient id="ad-aw-g" gradientUnits="userSpaceOnUse" x1="20" y1="20" x2="280" y2="280"><stop offset="0" stop-color="#38f5a8"/><stop offset=".5" stop-color="#7dffd0"/><stop offset="1" stop-color="#2ee89e"/></linearGradient>' +
        '<linearGradient id="ad-aw-c" gradientUnits="userSpaceOnUse" x1="280" y1="20" x2="20" y2="280"><stop offset="0" stop-color="#4cf0ff"/><stop offset=".5" stop-color="#b8fbff"/><stop offset="1" stop-color="#4cf0ff"/></linearGradient>' +
        '<linearGradient id="ad-aw-v" gradientUnits="userSpaceOnUse" x1="20" y1="280" x2="280" y2="20"><stop offset="0" stop-color="#b06cff"/><stop offset=".5" stop-color="#d9b3ff"/><stop offset="1" stop-color="#c46bff"/></linearGradient>' +
        '<filter id="ad-aw-blur" x="-25%" y="-25%" width="150%" height="150%"><feGaussianBlur stdDeviation="2.6"/></filter>' +
        '<linearGradient id="ad-aw-gc" gradientUnits="userSpaceOnUse" x1="20" y1="150" x2="280" y2="150"><stop offset="0" stop-color="#38f5a8"/><stop offset=".5" stop-color="#4cf0ff"/><stop offset="1" stop-color="#b06cff"/></linearGradient>' +
        '<linearGradient id="ad-aw-cv" gradientUnits="userSpaceOnUse" x1="150" y1="20" x2="150" y2="280"><stop offset="0" stop-color="#b06cff"/><stop offset=".5" stop-color="#4cf0ff"/><stop offset="1" stop-color="#38f5a8"/></linearGradient>' +
        '</defs>';
      function awave(base, amp, k, ph, amp2) {
        var d = '';
        for (var i = 0; i <= 180; i++) {
          var a = i / 180 * Math.PI * 2;
          var r = base + amp * Math.sin(k * a + ph) + amp2 * Math.sin((k + 3) * a - ph * 1.7);
          d += (i ? ' L' : 'M') + f(150 + Math.cos(a) * r) + ' ' + f(150 + Math.sin(a) * r);
        }
        return d + ' Z';
      }
      function arib(cls, grad, base, amp, k, ph, amp2, wdt, op) {
        var d = awave(base, amp, k, ph, amp2);
        return '<g class="seasonal-awave ' + cls + '">' +
          '<path d="' + d + '" fill="none" stroke="url(#' + grad + ')" stroke-width="' + f(wdt * 2.6) + '" opacity="' + f(op * 0.38) + '" filter="url(#ad-aw-blur)"/>' +
          '<path pathLength="1000" class="seasonal-awave-core" d="' + d + '" fill="none" stroke="url(#' + grad + ')" stroke-width="' + f(wdt) + '" stroke-linecap="round" opacity="' + f(op) + '"/>' +
          '</g>';
      }
      out += arib('seasonal-awave-g1', 'ad-aw-g', R0 + 16, 8.5, 4, 0.0, 3.0, 5.2, 1);
      out += arib('seasonal-awave-c1', 'ad-aw-c', R0 + 22, 9.5, 3, 1.3, 3.4, 5.0, .98);
      out += arib('seasonal-awave-v1', 'ad-aw-v', R0 + 28, 9.0, 5, 2.6, 3.0, 4.6, .96);
      out += arib('seasonal-awave-gc', 'ad-aw-gc', R0 + 19, 10.0, 3, 3.4, 3.0, 3.4, .9);
      out += arib('seasonal-awave-cv', 'ad-aw-cv', R0 + 25, 9.0, 4, 0.4, 3.2, 3.2, .88);
      out += arib('seasonal-awave-v2', 'ad-aw-v', R0 + 12, 5.0, 6, 2.0, 1.8, 2.4, .75);
      out += '<circle cx="150" cy="150" r="' + (R0 + 3) + '" fill="none" stroke="url(#ad-frost)" stroke-width="2.2" opacity=".95"/>';
      out += '<circle cx="150" cy="150" r="' + (R0 + 6.5) + '" fill="none" stroke="#d8faff" stroke-width=".8" stroke-dasharray="1.5 5" opacity=".7"/>';
      // kleine Eiskristall-Zacken am Rand
      for (var w = 0; w < 36; w++) {
        var a1 = pol(w * 10, R0 + 3), a2 = pol(w * 10, R0 + 7 + (w % 3 === 0 ? 3 : 0));
        out += '<line x1="' + f(a1[0]) + '" y1="' + f(a1[1]) + '" x2="' + f(a2[0]) + '" y2="' + f(a2[1]) + '" stroke="#e8fdff" stroke-width="' + (w % 3 === 0 ? 1.3 : 0.8) + '" stroke-linecap="round" opacity=".85"/>';
      }
      function star4(x, y, r, col, op) {
        return '<path d="M' + f(x) + ' ' + f(y - r) + ' Q' + f(x + r * 0.18) + ' ' + f(y - r * 0.18) + ' ' + f(x + r) + ' ' + f(y) + ' Q' + f(x + r * 0.18) + ' ' + f(y + r * 0.18) + ' ' + f(x) + ' ' + f(y + r) + ' Q' + f(x - r * 0.18) + ' ' + f(y + r * 0.18) + ' ' + f(x - r) + ' ' + f(y) + ' Q' + f(x - r * 0.18) + ' ' + f(y - r * 0.18) + ' ' + f(x) + ' ' + f(y - r) + ' Z" fill="' + col + '" opacity="' + op + '"/>';
      }
      for (var q = 0; q < 14; q++) {
        var Ps = pol(q * (360 / 14) + 6, R0 + 9 + rnd() * 6);
        out += star4(Ps[0], Ps[1], 2.4 + rnd() * 3, q % 3 ? '#ffffff' : '#c8f8ff', 0.95);
      }
      function flake(x, y, r, rot) {
        var o = '<g transform="translate(' + f(x) + ',' + f(y) + ') rotate(' + f(rot) + ')" stroke="#f2feff" stroke-width="' + f(Math.max(0.8, r * 0.11)) + '" stroke-linecap="round" fill="none" opacity=".95">';
        for (var k = 0; k < 6; k++) {
          o += '<g transform="rotate(' + (k * 60) + ')"><line x1="0" y1="0" x2="0" y2="' + f(-r) + '"/>' +
            '<path d="M' + f(-r * 0.26) + ' ' + f(-r * 0.36 - r * 0.22) + ' L0 ' + f(-r * 0.36) + ' L' + f(r * 0.26) + ' ' + f(-r * 0.36 - r * 0.22) + '"/>' +
            '<path d="M' + f(-r * 0.22) + ' ' + f(-r * 0.66 - r * 0.18) + ' L0 ' + f(-r * 0.66) + ' L' + f(r * 0.22) + ' ' + f(-r * 0.66 - r * 0.18) + '"/></g>';
        }
        return o + '<circle r="' + f(r * 0.12) + '" fill="#ffffff" stroke="none"/></g>';
      }
      var fl = [[-38, 13, 8], [32, 11, 6.5], [150, 12, 7.5], [212, 12, 6], [98, 14, 5.5], [262, 13, 6.5]];
      for (var fi = 0; fi < fl.length; fi++) {
        var Pfl = pol(fl[fi][0], R0 + fl[fi][1]);
        out += flake(Pfl[0], Pfl[1], fl[fi][2], rnd() * 60);
      }
      for (q = 0; q < 26; q++) {
        var Pg = pol(rnd() * 360, R0 + 4 + rnd() * 12);
        out += '<circle cx="' + f(Pg[0]) + '" cy="' + f(Pg[1]) + '" r="' + f(0.6 + rnd() * 0.9) + '" fill="#ffffff" opacity="' + f(0.5 + rnd() * 0.45) + '"/>';
      }
    } else if (id === 'valentine') {
      // Schlanker rosiger Rand mit feinen Herz-Funken, die den Rand umschmeicheln
      out += '<defs><linearGradient id="ad-rose" x1="0" y1="0" x2="1" y2="1"><stop offset="0" stop-color="#ffd6ee"/><stop offset=".5" stop-color="#ff5fb8"/><stop offset="1" stop-color="#ffe6b8"/></linearGradient></defs>';
      out += '<circle cx="150" cy="150" r="' + (R0 + 2.5) + '" fill="none" stroke="url(#ad-rose)" stroke-width="2" opacity=".95"/>';
      function heart(x, y, sc, rot, col, op) {
        return '<path transform="translate(' + f(x) + ',' + f(y) + ') rotate(' + f(rot) + ') scale(' + sc.toFixed(2) + ')" d="M0 3.2 C-4.6 -0.4 -3.4 -4.6 0 -2.2 C3.4 -4.6 4.6 -0.4 0 3.2 Z" fill="' + col + '" opacity="' + op + '"/>';
      }
      var hcols = ['#ff6fc0', '#ffffff', '#ffb3e0', '#ffe3a8', '#ff3fa6'];
      for (var h = 0; h < 15; h++) {
        var Ph = pol(h * 24 + (rnd() - 0.5) * 8, R0 + 8 + rnd() * 7);
        out += '<g class="vl-float vl-f' + (h % 3) + '" style="animation-duration:' + (2.4 + rnd() * 1.0).toFixed(2) + 's;animation-delay:' + (-rnd() * 3).toFixed(2) + 's"><g class="vl-beat" style="transform-origin:' + f(Ph[0]) + 'px ' + f(Ph[1]) + 'px;animation-duration:' + (2.4 + rnd() * 1.2).toFixed(2) + 's;animation-delay:' + (-rnd() * 3).toFixed(2) + 's">' +
          heart(Ph[0], Ph[1], 0.75 + rnd() * 0.75, (rnd() - 0.5) * 50, hcols[h % 5], 0.95) + '</g></g>';
      }
      for (h = 0; h < 18; h++) {
        var Pf2 = pol(rnd() * 360, R0 + 5 + rnd() * 13);
        out += '<g class="vl-spark" style="transform-origin:' + f(Pf2[0]) + 'px ' + f(Pf2[1]) + 'px;animation-duration:' + (1.8 + rnd() * 1.2).toFixed(2) + 's;animation-delay:' + (-rnd() * 3).toFixed(2) + 's"><circle cx="' + f(Pf2[0]) + '" cy="' + f(Pf2[1]) + '" r="' + f(1.1 + rnd() * 1.1) + '" fill="' + (h % 2 ? '#fff' : '#ffd0ec') + '" opacity=".85"/></g>';
      }
    } else if (id === 'birthday') {
      // Leuchtender Party-Glanz + funkelnde Glitzersternchen rund ums Profilbild
      out += '<defs><radialGradient id="ad-pglow"><stop offset=".74" stop-color="#ff5fc4" stop-opacity="0"/><stop offset=".82" stop-color="#ff4fbe" stop-opacity=".55"/><stop offset=".92" stop-color="#c07bff" stop-opacity=".28"/><stop offset="1" stop-color="#ffe08a" stop-opacity="0"/></radialGradient>' +
        '<linearGradient id="ad-party" x1="0" y1="0" x2="1" y2="1"><stop offset="0" stop-color="#ffe38a"/><stop offset=".35" stop-color="#ff3fb4"/><stop offset=".7" stop-color="#c07bff"/><stop offset="1" stop-color="#ffe9a8"/></linearGradient></defs>';
      out += '<circle cx="150" cy="150" r="' + (R0 + 34) + '" fill="url(#ad-pglow)"/>';
      // kein harter Ring mehr: nur frei funkelnde Glitzersternchen in verschiedenen Größen
      function gstar(x, y, r, col, op, rot, spiky) {
        var pts = '';
        for (var k = 0; k < 10; k++) {
          var rr = k % 2 ? r * (spiky ? 0.34 : 0.45) : r, a = k * Math.PI / 5 - Math.PI / 2 + rot;
          pts += (k ? ' L' : 'M') + f(x + Math.cos(a) * rr) + ' ' + f(y + Math.sin(a) * rr);
        }
        return '<path d="' + pts + ' Z" fill="' + col + '" opacity="' + op + '"/>';
      }
      function twk(x, y, inner, dur) {
        return '<g class="bd-float bd-f' + (Math.floor((x + y) % 3)) + '" style="animation-duration:' + (1.9 + rnd() * 1.0).toFixed(2) + 's;animation-delay:' + (-rnd() * 3).toFixed(2) + 's"><g class="bd-twinkle" style="animation-duration:' + (1.8 + rnd() * 1.2).toFixed(2) + 's;animation-delay:' + f(-rnd() * 6) + 's;transform-origin:' + f(x) + 'px ' + f(y) + 'px">' + inner + '</g></g>';
      }
      var scols = ['#fff3b8', '#ffffff', '#ffd0f2', '#ffe07a', '#e6c8ff', '#ff9fe0'];
      // Tiefe: ferne, kleine, weichere Sternchen weiter außen
      for (var q = 0; q < 12; q++) {
        var Pq = pol(q * 30 + 10 + (rnd() - 0.5) * 18, R0 + 26 + rnd() * 12);
        out += twk(Pq[0], Pq[1], gstar(Pq[0], Pq[1], 2.4 + rnd() * 2.2, scols[(q + 2) % 6], f(0.5 + rnd() * 0.25), rnd() * 0.6, false), 3.4 + rnd() * 2.2);
      }
      // mittlere Glitzersternchen
      for (var c = 0; c < 16; c++) {
        var Pc = pol(c * 22.5 + (rnd() - 0.5) * 10, R0 + 8 + rnd() * 12);
        out += twk(Pc[0], Pc[1], gstar(Pc[0], Pc[1], 4.2 + rnd() * 3.4, scols[c % 6], f(0.88 + rnd() * 0.12), rnd() * 0.6, false), 2.6 + rnd() * 2.0);
      }
      // große, strahlende Hero-Sternchen mit feinen 4-Punkt-Glanzstrahlen
      for (var b = 0; b < 6; b++) {
        var Pb = pol(b * 60 + 28 + (rnd() - 0.5) * 14, R0 + 14 + rnd() * 8);
        var bs = 8.5 + rnd() * 3, sp = bs * 1.75;
        var shine = '<path d="M' + f(Pb[0]) + ' ' + f(Pb[1] - sp) + ' Q' + f(Pb[0] + .6) + ' ' + f(Pb[1] - .6) + ' ' + f(Pb[0] + sp) + ' ' + f(Pb[1]) + ' Q' + f(Pb[0] + .6) + ' ' + f(Pb[1] + .6) + ' ' + f(Pb[0]) + ' ' + f(Pb[1] + sp) + ' Q' + f(Pb[0] - .6) + ' ' + f(Pb[1] + .6) + ' ' + f(Pb[0] - sp) + ' ' + f(Pb[1]) + ' Q' + f(Pb[0] - .6) + ' ' + f(Pb[1] - .6) + ' ' + f(Pb[0]) + ' ' + f(Pb[1] - sp) + ' Z" fill="#ffffff" opacity=".55"/>';
        out += twk(Pb[0], Pb[1], shine + gstar(Pb[0], Pb[1], bs, b % 2 ? '#fff6c8' : '#ffffff', '1', rnd() * 0.5, true), 2.2 + rnd() * 1.6);
      }
      for (c = 0; c < 22; c++) {
        var Pd = pol(rnd() * 360, R0 + 6 + rnd() * 26);
        out += twk(Pd[0], Pd[1], '<circle cx="' + f(Pd[0]) + '" cy="' + f(Pd[1]) + '" r="' + f(0.6 + rnd() * 0.9) + '" fill="' + (c % 2 ? '#ffffff' : '#ffe9a8') + '" opacity=".85"/>', 2.0 + rnd() * 2.4);
      }
    } else if (id === 'halloween') {
      // Halloween v5: warmer Violett-/Champagner-Mondlicht-Schimmer + winzige Fledermäuse, Sternchen & Mondsicheln
      out += '<defs>' +
        '<radialGradient id="ad-moonhalo"><stop offset=".72" stop-color="#c79bff" stop-opacity="0"/><stop offset=".80" stop-color="#b98cff" stop-opacity=".42"/><stop offset=".90" stop-color="#ffe2b0" stop-opacity=".20"/><stop offset="1" stop-color="#ffe2b0" stop-opacity="0"/></radialGradient>' +
        '<linearGradient id="ad-moonrim" x1="0" y1="0" x2="1" y2="1"><stop offset="0" stop-color="#fff1d2"/><stop offset=".35" stop-color="#d8b4ff"/><stop offset=".7" stop-color="#b98cff"/><stop offset="1" stop-color="#ffe6bd"/></linearGradient>' +
        '<linearGradient id="ad-cres" x1="0" y1="0" x2="0" y2="1"><stop offset="0" stop-color="#fff6df"/><stop offset="1" stop-color="#ffd98a"/></linearGradient>' +
        '</defs>';
      // Halloween v6: mehrschichtige, sanft atmende mystische Aura (Mitternachtsviolett, Mondlicht-Gold/Silber, Magenta-/Bernstein-Hauch)
      function haura(cls, stops) {
        return '<radialGradient id="ad-ha-' + cls + '">' + stops + '</radialGradient>' +
          '<circle class="seasonal-haura seasonal-haura-' + cls + '" cx="150" cy="150" r="' + (R0 + 46) + '" fill="url(#ad-ha-' + cls + ')"/>';
      }
      out += '<defs>' +
        haura('night', '<stop offset=".68" stop-color="#3b1570" stop-opacity="0"/><stop offset=".80" stop-color="#4a1c8a" stop-opacity=".55"/><stop offset=".92" stop-color="#2a0d52" stop-opacity=".30"/><stop offset="1" stop-color="#2a0d52" stop-opacity="0"/>') +
        haura('moon', '<stop offset=".70" stop-color="#fff3d6" stop-opacity="0"/><stop offset=".79" stop-color="#ffe6b8" stop-opacity=".62"/><stop offset=".86" stop-color="#e9e4f5" stop-opacity=".30"/><stop offset="1" stop-color="#e9e4f5" stop-opacity="0"/>') +
        haura('magic', '<stop offset=".70" stop-color="#ff7ad9" stop-opacity="0"/><stop offset=".80" stop-color="#f06ad0" stop-opacity=".34"/><stop offset=".88" stop-color="#ffb15a" stop-opacity=".30"/><stop offset="1" stop-color="#ffb15a" stop-opacity="0"/>') +
        '</defs>';
      out += '<circle cx="150" cy="150" r="' + (R0 + 36) + '" fill="url(#ad-moonhalo)" opacity=".7"/>';
      // schmaler, warmer Mondlicht-Saum direkt am Bildrand (kein dicker Ring)
      out += '<circle cx="150" cy="150" r="' + (R0 + 2.2) + '" fill="none" stroke="url(#ad-moonrim)" stroke-width="1.3" opacity=".95"/>';
      out += '<circle cx="150" cy="150" r="' + (R0 + 5.2) + '" fill="none" stroke="#ffe9c8" stroke-width=".6" stroke-dasharray="1.2 4.5" opacity=".55"/>';
      function hstar(x, y, r, col, op) {
        return '<path d="M' + f(x) + ' ' + f(y - r) + ' Q' + f(x + r * 0.18) + ' ' + f(y - r * 0.18) + ' ' + f(x + r) + ' ' + f(y) + ' Q' + f(x + r * 0.18) + ' ' + f(y + r * 0.18) + ' ' + f(x) + ' ' + f(y + r) + ' Q' + f(x - r * 0.18) + ' ' + f(y + r * 0.18) + ' ' + f(x - r) + ' ' + f(y) + ' Q' + f(x - r * 0.18) + ' ' + f(y - r * 0.18) + ' ' + f(x) + ' ' + f(y - r) + ' Z" fill="' + col + '" opacity="' + op + '"/>';
      }
      function crescent(x, y, r, rot) {
        return '<path transform="translate(' + f(x) + ',' + f(y) + ') rotate(' + f(rot) + ')" d="M0 ' + f(-r) + ' A' + f(r) + ' ' + f(r) + ' 0 1 0 0 ' + f(r) + ' A' + f(r) + ' ' + f(r) + ' 0 1 0 0 ' + f(-r) + ' Z M' + f(r * 0.42) + ' ' + f(-r * 0.62) + ' A' + f(r * 0.62) + ' ' + f(r * 0.62) + ' 0 1 0 ' + f(r * 0.42) + ' ' + f(r * 0.62) + ' A' + f(r * 0.62) + ' ' + f(r * 0.62) + ' 0 1 0 ' + f(r * 0.42) + ' ' + f(-r * 0.62) + ' Z" fill-rule="evenodd" fill="url(#ad-cres)" opacity=".96"/>';
      }
      function bat(x, y, sc, rot) {
        return '<g transform="translate(' + f(x) + ',' + f(y) + ') rotate(' + f(rot) + ') scale(' + sc.toFixed(2) + ')">' +
          '<path d="M0,-2.2 C-1.2,-3.4 -2.2,-3.2 -2.6,-4.4 C-3.2,-2.6 -4.2,-3.4 -5.2,-3.2 C-8,-3.6 -11.5,-2.2 -14,-0.2 C-11.6,0.2 -10.4,1.2 -9.6,2.8 C-8.4,1.2 -7.2,1.4 -6,2.6 C-5.2,1.2 -4,1.4 -3,2.8 C-2.2,1.6 -1.2,2.4 0,4.2 C1.2,2.4 2.2,1.6 3,2.8 C4,1.4 5.2,1.2 6,2.6 C7.2,1.4 8.4,1.2 9.6,2.8 C10.4,1.2 11.6,0.2 14,-0.2 C11.5,-2.2 8,-3.6 5.2,-3.2 C4.2,-3.4 3.2,-2.6 2.6,-4.4 C2.2,-3.2 1.2,-3.4 0,-2.2 Z" fill="#160826" stroke="#e6d0ff" stroke-width=".7" stroke-linejoin="round"/>' +
          '<circle cx="-0.9" cy="-1.6" r=".45" fill="#ffe6bd"/><circle cx="0.9" cy="-1.6" r=".45" fill="#ffe6bd"/></g>';
      }
      // Mondsicheln: oben rechts, links, unten links
      var cr = [[-62, 14, 8.4, -35], [172, 14, 7.6, 145], [118, 14, 7.2, 100]];
      for (var ci = 0; ci < cr.length; ci++) {
        var Pc = pol(cr[ci][0], R0 + cr[ci][1]);
        out += '<g class="hw-orbit"><g class="hw-upright" style="transform-origin:' + f(Pc[0]) + 'px ' + f(Pc[1]) + 'px"><g class="hw-drift" style="animation-duration:' + (2.6 + ci * 0.3).toFixed(2) + 's;animation-delay:' + (-ci * 0.9).toFixed(2) + 's"><g class="hw-moon" style="transform-origin:' + f(Pc[0]) + 'px ' + f(Pc[1]) + 'px;animation-duration:' + (2.2 + ci * 0.4).toFixed(2) + 's;animation-delay:' + (-ci * 0.7).toFixed(2) + 's">' +
          crescent(Pc[0], Pc[1], cr[ci][2], cr[ci][3]) + '</g></g></g></g>';
      }
      // winzige Fledermäuse: oben links, rechts, unten rechts – leicht tangential geneigt
      var bt = [[-128, 15, 0.8, -22], [8, 16, 0.88, 12], [58, 15, 0.72, 28], [196, 14, 0.66, -14]];
      for (var bi = 0; bi < bt.length; bi++) {
        var Pb = pol(bt[bi][0], R0 + bt[bi][1]);
        out += '<g class="hw-swoop hw-s' + (bi % 2) + '" style="transform-origin:' + f(Pb[0]) + 'px ' + f(Pb[1]) + 'px;animation-duration:' + (2.0 + bi * 0.35).toFixed(2) + 's;animation-delay:' + (-bi * 0.55).toFixed(2) + 's"><g class="hw-flap" style="transform-origin:' + f(Pb[0]) + 'px ' + f(Pb[1]) + 'px;animation-delay:' + (-bi * 0.12).toFixed(2) + 's">' +
          bat(Pb[0], Pb[1], bt[bi][2] * 1.15, bt[bi][3]) + '</g></g>';
      }
      // funkelnde Sternchen
      var stc = ['#fff4dc', '#ffffff', '#e2c8ff', '#ffe0a6'];
      for (var si = 0; si < 16; si++) {
        var Ps = pol(si * 22.5 + 11 + (rnd() - 0.5) * 8, R0 + 8 + rnd() * 12);
        out += '<g class="hw-drift" style="animation-duration:' + (2.2 + rnd() * 1.0).toFixed(2) + 's;animation-delay:' + (-rnd() * 3).toFixed(2) + 's"><g class="hw-star" style="animation-duration:' + (1.8 + rnd() * 1.0).toFixed(2) + 's;animation-delay:' + f(-rnd() * 3) + 's;transform-origin:' + f(Ps[0]) + 'px ' + f(Ps[1]) + 'px">' + hstar(Ps[0], Ps[1], 2.4 + rnd() * 2.6, stc[si % 4], f(0.8 + rnd() * 0.2)) + '</g></g>';
      }
      for (si = 0; si < 22; si++) {
        var Pg = pol(rnd() * 360, R0 + 5 + rnd() * 20);
        out += '<g class="hw-star" style="transform-origin:' + f(Pg[0]) + 'px ' + f(Pg[1]) + 'px;animation-duration:' + (1.6 + rnd() * 1.2).toFixed(2) + 's;animation-delay:' + (-rnd() * 3).toFixed(2) + 's"><circle cx="' + f(Pg[0]) + '" cy="' + f(Pg[1]) + '" r="' + f(0.9 + rnd() * 1.0) + '" fill="' + (si % 2 ? '#fff6e4' : '#e6d0ff') + '" opacity=".8"/></g>';
      }
    } else if (id === 'karneval') {
      // Karneval: kein Halo – der lebendige Funkelrand (Prisma-Rand + Glitzer) wird auf dem Seasonal-Canvas gezeichnet
      out += '<defs>' +
        '<linearGradient id="ad-karnrim" x1="0" y1="0" x2="1" y2="1"><stop offset="0" stop-color="#fff1c9"/><stop offset=".35" stop-color="#ff6fcd"/><stop offset=".7" stop-color="#5fe6ff"/><stop offset="1" stop-color="#ffe2a0"/></linearGradient>' +
        '</defs>';
      out += '<circle cx="150" cy="150" r="' + (R0 + 2.4) + '" fill="none" stroke="url(#ad-karnrim)" stroke-width="1.8" opacity=".95"/>';
      var kcols = [['#f2cf7e', '#fff6d8'], ['#ff4fc0', '#ffd0f0'], ['#4fe3ff', '#dcfbff'], ['#f0395a', '#ffc2cd'], ['#c3a0ff', '#f1e6ff']];
      for (var kc = 0; kc < 22; kc++) {
        var Pk = pol(kc * (360 / 22) + (rnd() - 0.5) * 9, R0 + 9 + rnd() * 14);
        var kw = 2.6 + rnd() * 2.2, kh = kw * (1.5 + rnd() * 0.5), kr = rnd() * 180;
        var kk = kc % 3, kcol = kcols[kc % 5];
        var shape;
        if (kk === 0) shape = '<rect x="' + f(-kw / 2) + '" y="' + f(-kh / 2) + '" width="' + f(kw) + '" height="' + f(kh) + '" rx=".5" fill="' + kcol[0] + '"/>';
        else if (kk === 1) shape = '<path d="M0 ' + f(-kh * 0.6) + ' L' + f(kw * 0.62) + ' 0 L0 ' + f(kh * 0.6) + ' L' + f(-kw * 0.62) + ' 0 Z" fill="' + kcol[0] + '"/>';
        else shape = '<circle cx="0" cy="0" r="' + f(kw * 0.62) + '" fill="' + kcol[0] + '"/>';
        out += '<g class="seasonal-ktwinkle" style="animation-delay:' + f(-rnd() * 4) + 's;transform-origin:' + f(Pk[0]) + 'px ' + f(Pk[1]) + 'px">' +
          '<g transform="translate(' + f(Pk[0]) + ',' + f(Pk[1]) + ') rotate(' + f(kr) + ')">' + shape +
          '<rect x="' + f(-kw * 0.3) + '" y="' + f(-kh * 0.36) + '" width="' + f(kw * 0.2) + '" height="' + f(kh * 0.7) + '" fill="' + kcol[1] + '" opacity=".8"/></g></g>';
      }
      for (kc = 0; kc < 16; kc++) {
        var Pk2 = pol(rnd() * 360, R0 + 6 + rnd() * 22);
        out += '<circle cx="' + f(Pk2[0]) + '" cy="' + f(Pk2[1]) + '" r="' + f(0.6 + rnd() * 0.8) + '" fill="' + (kc % 2 ? '#ffffff' : '#ffe9b8') + '" opacity=".85"/>';
      }
    } else if (id === 'halloween-neon') {
      // Ringlos: nur ein dezenter gespenstischer Neongrün-/Violett-Randschimmer
      out += '<defs><radialGradient id="ad-haunt"><stop offset=".76" stop-color="#39ff14" stop-opacity="0"/><stop offset=".84" stop-color="#39ff14" stop-opacity=".26"/><stop offset=".92" stop-color="#a060ff" stop-opacity=".18"/><stop offset="1" stop-color="#a060ff" stop-opacity="0"/></radialGradient></defs>';
      out += '<circle cx="150" cy="150" r="' + (R0 + 30) + '" fill="url(#ad-haunt)"/>';
    }
    if (id === 'valentine') {
      // 6 zarte Mini-Herzchen & Funkelsternchen steigen an den Seiten auf und verblassen (Endlosschleife)
      var vr = [[24, 214, 'heart', '#ff6fc0'], [18, 150, 'star', '#ffe3a8'], [34, 92, 'heart', '#ffb3e0'],
        [276, 210, 'heart', '#ff3fa6'], [282, 146, 'star', '#ffffff'], [266, 88, 'heart', '#ffe3a8']];
      for (var vi = 0; vi < vr.length; vi++) {
        var v = vr[vi];
        var vshape = v[2] === 'heart'
          ? '<path d="M0 4.4 C-6.4 -0.6 -4.7 -6.4 0 -3.1 C4.7 -6.4 6.4 -0.6 0 4.4 Z" fill="' + v[3] + '"/>'
          : '<path d="M0 -7 Q1.2 -1.2 7 0 Q1.2 1.2 0 7 Q-1.2 1.2 -7 0 Q-1.2 -1.2 0 -7 Z" fill="' + v[3] + '"/>';
        out += '<g transform="translate(' + v[0] + ',' + v[1] + ')"><g class="vl-rise vl-r' + (vi % 2) + '" style="animation-delay:' + (-vi * 0.62).toFixed(2) + 's">' + vshape + '</g></g>';
      }
    } else if (id === 'birthday') {
      // buntes Konfetti & Funkelsterne, die rund ums Profilbild nach außen/oben poppen und davonschweben
      var bc = ['#ffe07a', '#ff4fbe', '#7ee7ff', '#ffffff', '#c07bff', '#ff9f43', '#ffe07a', '#ff7ad0'];
      var bp = [[30, 120, -1], [22, 176, -1], [46, 232, -1], [270, 118, 1], [280, 174, 1], [254, 232, 1], [96, 36, -1], [206, 34, 1]];
      for (var bi2 = 0; bi2 < bp.length; bi2++) {
        var bq = bp[bi2], bcol = bc[bi2 % bc.length];
        var bshape = bi2 % 2
          ? '<rect x="-3.2" y="-5" width="6.4" height="10" rx="1.2" fill="' + bcol + '"/>'
          : '<path d="M0 -7.5 Q1.3 -1.3 7.5 0 Q1.3 1.3 0 7.5 Q-1.3 1.3 -7.5 0 Q-1.3 -1.3 0 -7.5 Z" fill="' + bcol + '"/>';
        out += '<g transform="translate(' + bq[0] + ',' + bq[1] + ')"><g class="bd-pop ' + (bq[2] < 0 ? 'bd-pl' : 'bd-pr') + '" style="animation-delay:' + (-bi2 * 0.41).toFixed(2) + 's;animation-duration:' + (2.4 + (bi2 % 3) * 0.3).toFixed(2) + 's">' + bshape + '</g></g>';
      }
    } else if (id === 'halloween') {
      // 8 geisterhafte violette & bernsteinfarbene Glühwürmchen-Irrlichter, die ums Profilbild nach oben kringeln
      var wf = [[26, 206, '#c79bff'], [16, 150, '#ffb15a'], [30, 98, '#d8b4ff'], [48, 250, '#ffc46b'],
        [274, 204, '#ffb15a'], [284, 148, '#c79bff'], [268, 96, '#ffe0a6'], [252, 250, '#d8b4ff']];
      for (var wi = 0; wi < wf.length; wi++) {
        var w = wf[wi];
        out += '<g transform="translate(' + w[0] + ',' + w[1] + ')"><g class="hw-wisp hw-w' + (wi % 2) + '" style="animation-delay:' + (-wi * 0.48).toFixed(2) + 's;animation-duration:' + (3.0 + (wi % 3) * 0.4).toFixed(2) + 's">' +
          '<circle r="7.5" fill="' + w[2] + '" opacity=".28"/><circle r="4.2" fill="' + w[2] + '" opacity=".6"/><circle r="2.1" fill="#fffaf0"/></g></g>';
      }
    }
    return head + out + '</svg>';
  }

  /* ── Schimmer-Ring um Inas Profilbild ── */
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
      var presets = {
        christmas: [[50, 2, 16, 'gold'], [98, 50, 12, 'white'], [50, 98, 14, 'gold'], [2, 50, 12, 'pink'], [84, 16, 9, 'white'], [16, 84, 9, 'gold']],
        winter:    [[50, 2, 15, 'cyan'], [98, 50, 11, 'white'], [50, 98, 13, 'cyan'], [2, 50, 11, 'white'], [84, 16, 9, 'cyan'], [16, 84, 9, 'white']],
        valentine: [[50, 2, 15, 'rose'], [98, 50, 11, 'gold'],  [50, 98, 13, 'pink'], [2, 50, 11, 'white'], [84, 16, 9, 'gold'], [16, 84, 9, 'rose']],
        easter:    [[50, 2, 15, 'rose'], [98, 50, 11, 'mint'],  [50, 98, 13, 'white'],[2, 50, 11, 'rose'],  [84, 16, 9, 'gold'], [16, 84, 9, 'mint']],
        birthday:  [[50, 2, 17, 'gold'], [98, 50, 13, 'pink'],  [50, 98, 15, 'gold'], [2, 50, 13, 'cyan'],  [84, 16, 10, 'white'], [16, 84, 10, 'gold']],
        halloween: [[50, 2, 14, 'neon'], [98, 50, 11, 'gold'], [50, 98, 13, 'violet'], [2, 50, 11, 'neon'], [84, 16, 9, 'violet'], [16, 84, 9, 'gold']]
      };
      var g = presets[state.id] || presets.christmas;
      var glints = '';
      for (var k = 0; k < g.length; k++) {
        glints += '<span class="rg rg-' + g[k][3] + '" style="left:' + g[k][0] + '%;top:' + g[k][1] + '%;width:' + g[k][2] + 'px;height:' + g[k][2] + 'px;animation-delay:' + (k * 0.5).toFixed(2) + 's">' +
          '<svg viewBox="0 0 24 24"><path d="' + starPath(12, 12, 11, 4) + '"/></svg></span>';
      }
      if (state.id === 'newyear') {
        // Silvester: dezente Champagner-Gold- & Silber-Mini-Sternchen, funkeln & schweben sanft an Ort und Stelle
        var nyStars = [[-38, 20, 13, 'silver'], [-16, 26, 16, 'gold'], [8, 19, 12, 'silver'], [32, 25, 15, 'gold'], [56, 19, 12, 'silver'],
          [80, 26, 15, 'gold'], [104, 19, 12, 'silver'], [128, 25, 16, 'gold'], [152, 19, 12, 'silver'], [176, 26, 15, 'gold'], [200, 20, 13, 'silver'], [222, 24, 12, 'gold']];
        var ny = '';
        for (var n = 0; n < nyStars.length; n++) {
          var ns = nyStars[n], na = ns[0] * Math.PI / 180, nr = 50 + ns[1] * 0.5;
          var nx = 50 + Math.cos(na) * nr, nyy = 50 + Math.sin(na) * nr;
          ny += '<span class="gm-nyfloat" style="left:' + nx.toFixed(2) + '%;top:' + nyy.toFixed(2) + '%;animation-delay:' + (-n * 0.37).toFixed(2) + 's">' +
            '<span class="rg rg-' + ns[3] + ' gm-nytw" style="left:0;top:0;width:' + ns[2] + 'px;height:' + ns[2] + 'px;animation-delay:' + (-n * 0.41).toFixed(2) + 's">' +
            '<svg viewBox="0 0 24 24"><path d="' + starPath(12, 12, 11, 4) + '"/></svg></span></span>';
        }
        ring.innerHTML = ny;
        img.parentNode.insertBefore(ring, img);
        place(ring, img);
        var replaceNy = function () { place(ring, img); };
        window.addEventListener('resize', replaceNy);
        if (img.complete) setTimeout(replaceNy, 50); else img.addEventListener('load', replaceNy);
        if (window.ResizeObserver) { try { new ResizeObserver(replaceNy).observe(img); } catch (e) {} }
        return true;
      }
      var extra = state.id === 'christmas' ? avatarWreath() : '';
      if (['winter', 'valentine', 'easter', 'birthday', 'karneval'].indexOf(state.id) >= 0) { extra = avatarDecor(state.id); glints = ''; }
      else if (state.id === 'halloween' && HALLOWEEN_NEON) { extra = avatarDecor('halloween-neon'); glints = ''; }
      else if (state.id === 'halloween') { extra = avatarDecor('halloween'); glints = ''; }
      ring.innerHTML = '<span class="seasonal-ring-glow"></span>' + extra + glints;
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

  /* ── Weihnachts-Engelchen: illustriertes blondes Engelchen (Sprite), Fluegel schlagen ── */
  var angelSprites = null;
  function loadAngelSprites() {
    if (angelSprites) return angelSprites;
    function load(src) {
      var im = new Image();
      im.decoding = 'async';
      im.src = src;
      return im;
    }
    angelSprites = {
      open: load('/assets/images/seasonal-angel-open.webp'),
      wink: load('/assets/images/seasonal-angel-wink.webp'),
      wingL: load('/assets/images/seasonal-angel-wing-l.webp'),
      wingR: load('/assets/images/seasonal-angel-wing-r.webp')
    };
    return angelSprites;
  }
  function angelReady(im) { return im && im.complete && im.naturalWidth > 0; }

  // Fluegel hinter dem Koerper: Spitze hebt/senkt sich, Wurzel bleibt an der Schulter.
  function drawFlappingWing(ctx, img, side, lift, dx, dy, dw, dh) {
    var sw = img.naturalWidth, sh = img.naturalHeight;
    var slices = 28;
    // Sprite-Koordinaten der Schulterwurzel und Fluegelspitze (320er Sprite)
    var root = side < 0 ? 0.40 : 0.60;
    var tip = side < 0 ? 0.08 : 0.92;
    for (var i = 0; i < slices; i++) {
      var sx0 = (i / slices) * sw;
      var sx1 = ((i + 1) / slices) * sw;
      var cx = ((i + 0.5) / slices);
      var t;
      if (side < 0) t = (root - cx) / (root - tip);
      else t = (cx - root) / (tip - root);
      if (t < 0) t = 0; if (t > 1) t = 1;
      t = t * t * (3 - 2 * t);
      var oy = -lift * t * dh;
      var pad = 0.6 / slices; // kleine Ueberlappung gegen Nahtlinien
      var a0 = Math.max(0, sx0 - pad * sw);
      var a1 = Math.min(sw, sx1 + pad * sw);
      ctx.drawImage(img, a0, 0, a1 - a0, sh,
        dx + (a0 / sw) * dw, dy + oy, ((a1 - a0) / sw) * dw, dh);
    }
  }

  function paintChristmasAngel(ctx, s, flap, alpha, dir, wink) {
    var spr = loadAngelSprites();
    if (!angelReady(spr.open) || !angelReady(spr.wingL) || !angelReady(spr.wingR)) return;
    var d = dir || 1;
    var beat = Math.sin(flap);
    // s ist die bisherige Engel-Groesse; Sprite ist quadratisch inkl. Fluegel
    var size = s * 3.15;
    var lift = beat * 0.092; // Anteil der Sprite-Hoehe
    ctx.save();
    ctx.scale(d, 1);
    ctx.globalAlpha = alpha;
    ctx.imageSmoothingEnabled = true;
    if (ctx.imageSmoothingQuality) ctx.imageSmoothingQuality = 'high';

    var glow = ctx.createRadialGradient(0, 0, size * 0.08, 0, 0, size * 0.62);
    glow.addColorStop(0, 'rgba(255,236,180,.28)');
    glow.addColorStop(0.6, 'rgba(255,226,150,.08)');
    glow.addColorStop(1, 'rgba(255,220,140,0)');
    ctx.fillStyle = glow;
    ctx.beginPath(); ctx.arc(0, 0, size * 0.62, 0, Math.PI * 2); ctx.fill();

    var dx = -size / 2, dy = -size / 2;
    drawFlappingWing(ctx, spr.wingL, -1, lift, dx, dy, size, size);
    drawFlappingWing(ctx, spr.wingR, 1, lift, dx, dy, size, size);

    var wk = wink || 0;
    ctx.drawImage(spr.open, dx, dy, size, size);
    if (wk > 0.02 && angelReady(spr.wink)) {
      ctx.globalAlpha = alpha * Math.min(1, wk);
      ctx.drawImage(spr.wink, dx, dy, size, size);
    }
    ctx.restore();
    ctx.globalAlpha = 1;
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
    // Weihnachten: 3 kleine blonde Engelchen gleiten gemaechlich durch den oberen Himmel
    var engels = [];
    if (rich) {
      for (var ei = 0; ei < 3; ei++) {
        engels.push({ dir: ei % 2 ? -1 : 1, x: (ei + 0.3) * c.W / 3 + Math.random() * 40,
          yf: 0.075 + ei * 0.055 + Math.random() * 0.015,
          s: (mobile ? 18 : 21) + Math.random() * 2, v: (15 + Math.random() * 6) * (ei % 2 ? -1 : 1),
          ph: Math.random() * 6.28, bob: 5 + Math.random() * 2 });
      }
    }
    var engelTime = 0;
    function drawEngels(t) {
      for (var i = 0; i < engels.length; i++) {
        var e = engels[i];
        var y = c.H * e.yf + Math.sin(t * 0.8 + e.ph) * e.bob;
        var fx = e.x + Math.sin(t * 1.6 + e.ph) * e.bob * 0.7;   // sanfte Achter-/Sinusdrift
        for (var k = 1; k <= 5; k++) {
          var tx = fx - e.dir * (e.s * 1.6 + k * e.s * 0.5);
          var ty = y + e.s * 0.5 + Math.sin(t * 2 + k + e.ph) * 2.5;
          ctx.globalAlpha = 0.7 * (1 - k / 6) * (0.6 + 0.4 * Math.sin(t * 3 + k));
          ctx.fillStyle = k % 2 ? '#FFE7A0' : '#FFF8E6';
          ctx.beginPath(); ctx.arc(tx, ty, Math.max(0.9, e.s * 0.1 * (1 - k / 7)), 0, Math.PI * 2); ctx.fill();
        }
        ctx.save();
        ctx.translate(fx, y);
        ctx.rotate(e.dir * (0.07 + Math.cos(t * 0.8 + e.ph) * 0.05));  // leicht in den Gleitflug geneigt
        var wper = 2.2 + (e.ph % 0.6);            // Zwinkern alle ~2.2-2.8 s, je Engel versetzt
        var wp = ((t + e.ph * 0.37) % wper + wper) % wper;
        var wink = wp < 0.35 ? Math.sin(Math.PI * wp / 0.35) : 0;
        paintChristmasAngel(ctx, e.s, t * 4.2 + e.ph, 0.96, e.dir, wink);
        ctx.restore();
      }
      ctx.globalAlpha = 1;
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
      if (rich) drawEngels(engelTime);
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
      engelTime += dt;
      for (var e2 = 0; e2 < engels.length; e2++) {
        var eg = engels[e2];
        eg.x += eg.v * dt;
        if (eg.v > 0 && eg.x > c.W + eg.s * 3) eg.x = -eg.s * 3;
        if (eg.v < 0 && eg.x < -eg.s * 3) eg.x = c.W + eg.s * 3;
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

    // ── Interaktives Tap-Feuerwerk: Tippen auf freie Fläche → Rakete steigt auf → funkelnde Explosion ──
    var tapRockets = [], tapSparks = [], tapFlashes = [];
    var TAP_MAX_ROCKETS = 6, TAP_MAX_SPARKS = 300;
    var tapPalIdx = Math.floor(Math.random() * 5);
    // Paletten: [Kern hell, Leuchtfarbe] – Champagner/Weiß, Rosenpink/Gold, Eis-Cyan/Silber, Lavendel/Gold, Koralle/Champagner
    var TAP_PALETTES = [
      [['#FFF6DC', '#FFD56B'], ['#FFFFFF', '#FFF1CC']],
      [['#FF8ADC', '#FF4FBE'], ['#FFE08A', '#FFD05A'], ['#FFD1F0', '#FF74D4']],
      [['#8CF7FF', '#4FE3F5'], ['#FFFFFF', '#DDF6FF'], ['#C9F4FF', '#9FE8FF']],
      [['#C9A6FF', '#A874FF'], ['#FFE08A', '#FFD05A'], ['#E6D6FF', '#C4A0FF']],
      [['#FF9E8A', '#FF7A66'], ['#FFE9B8', '#FFD98A'], ['#FFCDBF', '#FFAA96']]
    ];
    function launchTapRocket(tx, tyTap) {
      if (reduceMotion) return;
      if (tapRockets.length >= TAP_MAX_ROCKETS) tapRockets.shift();
      var ty = tyTap < c.H * 0.68 ? tyTap : Math.min(tyTap, c.H * 0.58);
      ty = Math.max(ty, c.H * 0.08);
      var sx = Math.max(8, Math.min(c.W - 8, tx + (Math.random() - 0.5) * 26));
      var y0 = c.H + 10;
      var T = Math.max(0.55, Math.min(1.25, 0.45 + (y0 - ty) / c.H * 0.95));
      var pal = TAP_PALETTES[tapPalIdx % TAP_PALETTES.length]; tapPalIdx++;
      tapRockets.push({ x: sx, y: y0, sx: sx, tx: tx, ty: ty, T: T, t: 0,
        vx: (tx - sx) / T, vy: (ty - y0) / T - 0.5 * 90 * T,
        swayPh: Math.random() * Math.PI * 2, pal: pal, hx: [sx], hy: [y0], emit: 0, dots: [] });
    }
    function moveTapRocket(rk, dt) {
      rk.t += dt;
      var prog = Math.min(1, rk.t / rk.T);
      // sanft geschwungene Bahn: kleine seitliche Welle, die zum Ziel hin ausläuft
      var sway = Math.sin(rk.t * 7 + rk.swayPh) * 14 * (1 - prog);
      rk.x += rk.vx * dt + sway * dt;
      rk.y += rk.vy * dt;
      rk.vy += 90 * dt;
      rk.hx.push(rk.x); rk.hy.push(rk.y);
      if (rk.hx.length > 24) { rk.hx.shift(); rk.hy.shift(); }
      rk.emit -= dt;
      if (rk.emit <= 0) {
        rk.emit = 0.022;
        rk.dots.push({ x: rk.x + (Math.random() - 0.5) * 3, y: rk.y + 3, vy: 16 + Math.random() * 18, vx: (Math.random() - 0.5) * 12, age: 0, life: 0.5 + Math.random() * 0.35, fl: Math.random() * 6 });
      }
      for (var i = rk.dots.length - 1; i >= 0; i--) {
        var p = rk.dots[i];
        p.age += dt; p.x += p.vx * dt; p.y += p.vy * dt; p.fl += dt * 18;
        if (p.age > p.life) rk.dots.splice(i, 1);
      }
    }
    function tapBurst(x, y, pal) {
      var n = 36 + Math.floor(Math.random() * 17);            // 36–52 Funken
      var R = mobile ? 118 : 170;
      var k = -Math.log(0.975) * 60;
      var v0 = R * k;
      for (var i = 0; i < n; i++) {
        if (tapSparks.length >= TAP_MAX_SPARKS) tapSparks.shift();
        var a = (Math.PI * 2 * i) / n + (Math.random() - 0.5) * (Math.PI * 2 / n) * 0.8;
        var sp = v0 * (0.5 + Math.random() * 0.55);
        var pc = pal[i % pal.length];
        tapSparks.push({ x: x, y: y, vx: Math.cos(a) * sp, vy: Math.sin(a) * sp,
          life: 1.7 + Math.random() * 0.9, age: 0, core: pc[0], glow: pc[1],
          r: 2.6 + Math.random() * 1.2, tw: Math.random() * Math.PI * 2, tws: 8 + Math.random() * 7,
          white: Math.random() < 0.18 });
      }
      tapFlashes.push({ x: x, y: y, age: 0, col: pal[0][1] });
    }
    function stepTap(dt) {
      for (var r = tapRockets.length - 1; r >= 0; r--) {
        var rk = tapRockets[r];
        moveTapRocket(rk, dt);
        if (rk.t >= rk.T || rk.y <= rk.ty || rk.vy >= -10) {
          tapBurst(rk.x, rk.y, rk.pal);
          tapRockets.splice(r, 1);
        }
      }
      var drag = Math.pow(0.975, dt * 60);
      for (var i = tapSparks.length - 1; i >= 0; i--) {
        var s = tapSparks[i];
        s.x += s.vx * dt; s.y += s.vy * dt;
        s.vx *= drag; s.vy *= drag;
        s.vy += 46 * dt;
        s.age += dt; s.tw += dt * s.tws;
        if (s.age >= s.life || s.y > c.H + 20) tapSparks.splice(i, 1);
      }
      for (var f = tapFlashes.length - 1; f >= 0; f--) { tapFlashes[f].age += dt; if (tapFlashes[f].age > 0.32) tapFlashes.splice(f, 1); }
    }
    function drawTap() {
      for (var f = 0; f < tapFlashes.length; f++) {
        var fl = tapFlashes[f], k = fl.age / 0.32, a = Math.max(0, 1 - k);
        var rr = 10 + k * 46;
        var g = ctx.createRadialGradient(fl.x, fl.y, 0, fl.x, fl.y, rr);
        g.addColorStop(0, hexA('#FFFFFF', 0.75 * a));
        g.addColorStop(0.35, hexA(fl.col, 0.38 * a));
        g.addColorStop(1, hexA(fl.col, 0));
        ctx.fillStyle = g;
        ctx.beginPath(); ctx.arc(fl.x, fl.y, rr, 0, Math.PI * 2); ctx.fill();
      }
      for (var r = 0; r < tapRockets.length; r++) {
        var rk = tapRockets[r];
        for (var d = 0; d < rk.dots.length; d++) {
          var p = rk.dots[d];
          var pa = Math.min(1, (1 - p.age / p.life) * 1.3) * (0.6 + 0.4 * Math.sin(p.fl)) ;
          ctx.fillStyle = hexA(d % 3 ? '#FFC766' : '#FFF4D6', Math.max(0, pa));
          ctx.beginPath(); ctx.arc(p.x, p.y, d % 3 ? 1.2 : 1.5, 0, Math.PI * 2); ctx.fill();
        }
        drawSparkTrail(rk, '#FFB84D', 2.6, 0.35, 80);
        drawSparkTrail(rk, '#FFE0A0', 1.5, 0.98, 74);
        var hg = ctx.createRadialGradient(rk.x, rk.y, 0, rk.x, rk.y, 8);
        hg.addColorStop(0, 'rgba(255,255,255,1)');
        hg.addColorStop(0.3, 'rgba(255,226,150,.7)');
        hg.addColorStop(1, 'rgba(255,190,80,0)');
        ctx.fillStyle = hg;
        ctx.beginPath(); ctx.arc(rk.x, rk.y, 8, 0, Math.PI * 2); ctx.fill();
        ctx.fillStyle = '#FFFFFF';
        ctx.beginPath(); ctx.arc(rk.x, rk.y, 2.3, 0, Math.PI * 2); ctx.fill();
      }
      ctx.lineCap = 'round';
      for (var i = 0; i < tapSparks.length; i++) {
        var s = tapSparks[i];
        var left = 1 - s.age / s.life;
        if (left <= 0) continue;
        var flick = left < 0.55 ? (0.4 + 0.6 * (0.5 + 0.5 * Math.sin(s.tw))) : 1;
        var a = Math.min(1, left * 2.6) * flick * Math.min(1, s.age * 10 + 0.5);
        var vm = Math.sqrt(s.vx * s.vx + s.vy * s.vy) || 1;
        var tl = Math.min(30, 8 + vm * 0.11);            // kurzer, spitz zulaufender Schweif entlang der Flugrichtung
        var ux = s.vx / vm, uy = s.vy / vm;
        var glow = s.white ? '#FFFFFF' : s.glow, core = s.white ? '#FFFFFF' : s.core;
        for (var q = 0; q < 3; q++) {
          var d0 = tl * q / 3, d1 = tl * (q + 1) / 3, mid = (q + 0.5) / 3;
          ctx.strokeStyle = hexA(q === 0 ? core : glow, a * 0.85 * Math.pow(1 - mid, 1.3));
          ctx.lineWidth = (s.r * 1.5) * (1 - 0.75 * mid) + 0.25;
          ctx.beginPath();
          ctx.moveTo(s.x - ux * d0, s.y - uy * d0);
          ctx.lineTo(s.x - ux * d1, s.y - uy * d1);
          ctx.stroke();
        }
        
        ctx.globalAlpha = a * 0.7;
        ctx.fillStyle = hexA(glow, 1);
        ctx.beginPath(); ctx.arc(s.x, s.y, s.r * 2.2, 0, Math.PI * 2); ctx.fill();
        ctx.globalAlpha = a;
        ctx.fillStyle = '#FFFFFF';
        ctx.beginPath(); ctx.arc(s.x, s.y, s.r * 0.85, 0, Math.PI * 2); ctx.fill();
        ctx.globalAlpha = 1;
      }
    }
    function onTapFirework(e) {
      if (state.id !== 'newyear' || reduceMotion) return;
      if (e.isPrimary === false) return;
      var tg = e.target;
      if (tg && tg.nodeType !== 1) tg = tg.parentElement;
      if (tg && tg.closest && tg.closest('a, button, input, textarea, select, label, summary, [role="button"], [role="link"], [onclick], .link-card, .btn, .social-link, .social-links, .lang-switch, .language-switch')) return;
      var rect = canvas.getBoundingClientRect();
      launchTapRocket(e.clientX - rect.left, e.clientY - rect.top);
    }
    window.addEventListener('pointerdown', onTapFirework, { passive: true });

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
      stepTap(dt);
      draw();
      drawTap();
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


  /* ══ 1) Eisiger Winter (v2): Disney-Elsa Eisblau, Frost-Glitzer & strahlende Eiskristalle ══ */

  /* ══ Runde 3: eigene Event-Hintergründe (decken die Standard-Sterne/-Sternschnuppen des #starfield ab) ══ */
  function bgRand(seed) {
    var s = seed >>> 0;
    return function () { s = (s * 1664525 + 1013904223) >>> 0; return s / 4294967296; };
  }
  var BG_SCENES = ['winter', 'valentine', 'easter', 'birthday', 'halloween'];
  function hasBgScene() { return BG_SCENES.indexOf(state.id) >= 0; }

  var bgCache = { key: '', cv: null };

  function bgGlow(ctx, x, y, r, col, a) {
    var g = ctx.createRadialGradient(x, y, 0, x, y, r);
    g.addColorStop(0, 'rgba(' + col + ',' + a + ')');
    g.addColorStop(0.55, 'rgba(' + col + ',' + (a * 0.38).toFixed(3) + ')');
    g.addColorStop(1, 'rgba(' + col + ',0)');
    ctx.fillStyle = g;
    ctx.beginPath(); ctx.arc(x, y, r, 0, Math.PI * 2); ctx.fill();
  }
  function bgStar4(ctx, x, y, r, col) {
    ctx.fillStyle = col;
    ctx.beginPath();
    ctx.moveTo(x, y - r); ctx.quadraticCurveTo(x + r * 0.12, y - r * 0.12, x + r, y);
    ctx.quadraticCurveTo(x + r * 0.12, y + r * 0.12, x, y + r);
    ctx.quadraticCurveTo(x - r * 0.12, y + r * 0.12, x - r, y);
    ctx.quadraticCurveTo(x - r * 0.12, y - r * 0.12, x, y - r);
    ctx.closePath(); ctx.fill();
  }
  function bgHeart(ctx, x, y, s, rot) {
    ctx.save(); ctx.translate(x, y); ctx.rotate(rot || 0);
    ctx.beginPath();
    ctx.moveTo(0, s * 0.32);
    ctx.bezierCurveTo(-s * 0.05, -s * 0.32, -s * 0.98, -s * 0.38, -s * 0.98, s * 0.22);
    ctx.bezierCurveTo(-s * 0.98, s * 0.68, -s * 0.28, s * 0.98, 0, s * 1.18);
    ctx.bezierCurveTo(s * 0.28, s * 0.98, s * 0.98, s * 0.68, s * 0.98, s * 0.22);
    ctx.bezierCurveTo(s * 0.98, -s * 0.38, s * 0.05, -s * 0.32, 0, s * 0.32);
    ctx.closePath();
    ctx.restore();
  }
  /* Runde 4: echte zarte dendritische Schneeflocke – 6 schlanke Arme mit V-förmigen Feder-Ästchen,
     die zur Armspitze zeigen; KEINE Ringe/Verbindungen zwischen den Armen (keine Spinnennetz-Optik). */
  function bgSnowflake6(ctx, x, y, r, rot, col, lw) {
    ctx.save(); ctx.translate(x, y); ctx.rotate(rot);
    ctx.strokeStyle = col; ctx.lineWidth = lw; ctx.lineCap = 'round'; ctx.lineJoin = 'round';
    var pairs = [[0.34, 0.24], [0.55, 0.22], [0.74, 0.16]];
    var ca = Math.cos(0.87), sa = Math.sin(0.87); // ~50° zur Armachse, Richtung Spitze
    for (var i = 0; i < 6; i++) {
      ctx.rotate(Math.PI / 3);
      ctx.beginPath(); ctx.moveTo(0, -r * 0.06); ctx.lineTo(0, -r); ctx.stroke();
      for (var k = 0; k < pairs.length; k++) {
        var by = -r * pairs[k][0], bl = r * pairs[k][1];
        ctx.beginPath();
        ctx.moveTo(-sa * bl, by - ca * bl); ctx.lineTo(0, by); ctx.lineTo(sa * bl, by - ca * bl);
        ctx.stroke();
        if (k === 1) {
          // feine Seiten-Federchen am mittleren Ästchen
          var mx = sa * bl * 0.55, my = by - ca * bl * 0.55, tl = bl * 0.42;
          ctx.beginPath();
          ctx.moveTo(mx, my); ctx.lineTo(mx + sa * tl * 0.2 + tl * 0.55, my - ca * tl * 0.9);
          ctx.moveTo(-mx, my); ctx.lineTo(-mx - sa * tl * 0.2 - tl * 0.55, my - ca * tl * 0.9);
          ctx.stroke();
        }
      }
      // zarte Diamant-Spitze
      var d = r * 0.07;
      ctx.beginPath(); ctx.moveTo(0, -r - d * 0.2); ctx.lineTo(d * 0.6, -r + d * 0.9); ctx.lineTo(0, -r + d * 2.0); ctx.lineTo(-d * 0.6, -r + d * 0.9); ctx.closePath(); ctx.stroke();
    }
    // winziger heller Mittelstern
    ctx.fillStyle = col;
    ctx.beginPath();
    for (var q = 0; q < 12; q++) {
      var rr = q % 2 ? r * 0.045 : r * 0.11, an = q * Math.PI / 6 - Math.PI / 2;
      if (q === 0) ctx.moveTo(Math.cos(an) * rr, Math.sin(an) * rr); else ctx.lineTo(Math.cos(an) * rr, Math.sin(an) * rr);
    }
    ctx.closePath(); ctx.fill();
    ctx.restore();
  }

  /* ── Runde 5 (Winter): echter Schneeengel-Abdruck im Schnee (unten links) + süßer Schneemann (unten rechts) ── */
  function drawWinterHorizon(ctx, W, H) {
    var wide = W >= 600;
    ctx.save();
    // Schneeengel-Abdruck, liegend in der Schneefläche, leicht perspektivisch verkürzt
    (function imprint() {
      var s = wide ? 1.25 : 0.80;
      var cx = wide ? W - 150 : W - 41, cy = wide ? H - 40 : H - 20;
      ctx.save(); ctx.translate(cx, cy); ctx.rotate(wide ? -0.05 : -0.06); ctx.scale(s, s * (wide ? 0.6 : 0.52));
      // Körper + ausgebreitete Arm-Schwünge (Flügelfächer) + Bein-/Rockfächer als EIN Abdruck
      function shape() {
        ctx.beginPath();
        ctx.moveTo(-6, -31);
        ctx.bezierCurveTo(-5, -35.5, 5, -35.5, 6, -31);            // Schultern/Hals
        ctx.bezierCurveTo(14, -34, 25, -39.5, 34, -38);            // rechter Arm nach oben außen
        ctx.bezierCurveTo(42, -36.5, 45.5, -29, 42.5, -22.5);      // runde Flügelspitze oben
        ctx.bezierCurveTo(40, -16.5, 35, -12.5, 29.5, -10);        // Außenkante herunter
        ctx.bezierCurveTo(23, -7.2, 15, -6.5, 9.5, -8);            // untere Flügelkante zur Taille
        ctx.bezierCurveTo(9, -1, 10.5, 4, 13.5, 9);                // Hüfte
        ctx.bezierCurveTo(17.5, 15, 22.5, 22, 25, 30);             // Rockfächer rechts außen
        ctx.quadraticCurveTo(18.5, 34.5, 12.5, 32.5);
        ctx.quadraticCurveTo(6.5, 36, 0, 33.2);                   // Saum mit kleinen Wellen
        ctx.quadraticCurveTo(-6.5, 36, -12.5, 32.5);
        ctx.quadraticCurveTo(-18.5, 34.5, -25, 30);
        ctx.bezierCurveTo(-22.5, 22, -17.5, 15, -13.5, 9);
        ctx.bezierCurveTo(-10.5, 4, -9, -1, -9.5, -8);
        ctx.bezierCurveTo(-15, -6.5, -23, -7.2, -29.5, -10);
        ctx.bezierCurveTo(-35, -12.5, -40, -16.5, -42.5, -22.5);
        ctx.bezierCurveTo(-45.5, -29, -42, -36.5, -34, -38);
        ctx.bezierCurveTo(-25, -39.5, -14, -34, -6, -31);
        ctx.closePath();
      }
      function head() { ctx.beginPath(); ctx.ellipse(0, -43.5, 9.2, 9.6, 0, 0, Math.PI * 2); }
      // aufgeschobener, heller Schneewall rund um den Abdruck
      ctx.save();
      ctx.shadowColor = 'rgba(255,255,255,1)'; ctx.shadowBlur = 6;
      ctx.fillStyle = 'rgba(255,255,255,0.72)';
      shape(); ctx.fill(); head(); ctx.fill();
      ctx.restore();
      // Vertiefung: kühler eisblauer Innenschatten
      var dep = ctx.createLinearGradient(0, -36, 0, 34);
      dep.addColorStop(0, 'rgba(28,108,192,0.74)');
      dep.addColorStop(0.5, 'rgba(38,122,200,0.68)');
      dep.addColorStop(1, 'rgba(52,136,208,0.62)');
      ctx.fillStyle = dep; shape(); ctx.fill();
      var hg = ctx.createRadialGradient(-2.5, -46.5, 1, 0, -43.5, 10);
      hg.addColorStop(0, 'rgba(58,136,210,0.60)'); hg.addColorStop(1, 'rgba(26,104,190,0.76)');
      ctx.fillStyle = hg; head(); ctx.fill();
      // Tiefe: Schatten an der oberen Innenkante, Lichtreflex an der unteren Innenkante
      ctx.save(); shape(); ctx.clip();
      ctx.save(); ctx.translate(0, 2.2); ctx.strokeStyle = 'rgba(14,78,160,0.42)'; ctx.lineWidth = 4; shape(); ctx.stroke(); ctx.restore();
      ctx.save(); ctx.translate(0, -1.6); ctx.strokeStyle = 'rgba(225,248,255,0.40)'; ctx.lineWidth = 2.2; shape(); ctx.stroke(); ctx.restore();
      // zarte radiale Schwung-Rillen der Arme im Flügelfächer
      ctx.lineCap = 'round';
      for (var side = -1; side <= 1; side += 2) {
        var grooves = [[-36, -33.5, -22, -36], [-40.5, -25, -26, -31.5], [-37.5, -17.5, -25, -26.5], [-31, -11.5, -21, -23]];
        for (var k = 0; k < grooves.length; k++) {
          var G = grooves[k];
          ctx.beginPath(); ctx.moveTo(side * 7, -30.5);
          ctx.quadraticCurveTo(side * G[2], G[3], side * G[0], G[1]);
          ctx.strokeStyle = 'rgba(16,84,168,0.40)'; ctx.lineWidth = 1.5; ctx.stroke();
          ctx.beginPath(); ctx.moveTo(side * 7, -29.4);
          ctx.quadraticCurveTo(side * G[2], G[3] + 1.1, side * G[0], G[1] + 1.1);
          ctx.strokeStyle = 'rgba(235,251,255,0.45)'; ctx.lineWidth = 0.7; ctx.stroke();
        }
        // Bein-Schwungrillen im Rockfächer
        ctx.beginPath(); ctx.moveTo(side * 3.2, -2); ctx.quadraticCurveTo(side * 7.5, 15, side * 12.5, 31);
        ctx.strokeStyle = 'rgba(16,84,168,0.36)'; ctx.lineWidth = 1.4; ctx.stroke();
        ctx.beginPath(); ctx.moveTo(side * 4.2, -2); ctx.quadraticCurveTo(side * 8.5, 15, side * 13.5, 31);
        ctx.strokeStyle = 'rgba(235,251,255,0.40)'; ctx.lineWidth = 0.7; ctx.stroke();
      }
      ctx.restore();
      // heller, sonnenbeschienener Schneerand an den Kanten
      ctx.lineJoin = 'round';
      ctx.strokeStyle = 'rgba(255,255,255,0.95)'; ctx.lineWidth = 1.7;
      shape(); ctx.stroke(); head(); ctx.stroke();
      // Glitzer auf dem Schneerand
      var sp = [[-46, -33, 2.3], [46, -18, 2.0], [-27, 35, 1.8], [28, 35, 2.2], [13, -41, 1.6], [-14, -40.5, 1.7], [0, -56, 1.5]];
      for (var q = 0; q < sp.length; q++) { ctx.globalAlpha = 0.92; bgStar4(ctx, sp[q][0], sp[q][1], sp[q][2], '#ffffff'); }
      ctx.globalAlpha = 1;
      ctx.restore();
    })();

    // Süßer kleiner Schneemann unten rechts
    (function snowman() {
      var s = wide ? 1.05 : 0.74;
      var cx = wide ? 110 : 27, cy = wide ? H - 12 : H - 6;
      ctx.save(); ctx.translate(cx, cy); ctx.scale(s, s);
      ctx.lineJoin = 'round'; ctx.lineCap = 'round';
      // Schatten im Schnee
      ctx.fillStyle = 'rgba(60,140,205,0.22)';
      ctx.beginPath(); ctx.ellipse(1, 0.5, 22, 3.6, 0, 0, Math.PI * 2); ctx.fill();
      // Ärmchen aus Zweigen
      ctx.strokeStyle = '#8a6246'; ctx.lineWidth = 1.7;
      ctx.beginPath(); ctx.moveTo(-13, -27); ctx.lineTo(-25, -35); ctx.moveTo(-21, -32.3); ctx.lineTo(-23.5, -38); ctx.moveTo(-21, -32.3); ctx.lineTo(-27.5, -32);
      ctx.moveTo(13, -27); ctx.lineTo(25, -36); ctx.moveTo(21, -33.2); ctx.lineTo(23.5, -39); ctx.moveTo(21, -33.2); ctx.lineTo(27.5, -33.5);
      ctx.stroke();
      function ball(x, y, r) {
        var g = ctx.createRadialGradient(x - r * 0.35, y - r * 0.4, r * 0.1, x, y, r * 1.05);
        g.addColorStop(0, '#ffffff'); g.addColorStop(0.62, '#f2fbff'); g.addColorStop(1, '#b9e2f7');
        ctx.beginPath(); ctx.arc(x, y, r, 0, Math.PI * 2); ctx.fillStyle = g; ctx.fill();
        ctx.strokeStyle = 'rgba(120,185,225,0.75)'; ctx.lineWidth = 0.9; ctx.stroke();
      }
      ball(0, -15, 15.5);
      ball(0, -37.5, 11.5);
      // Knöpfe
      ctx.fillStyle = '#2b3a55';
      ctx.beginPath(); ctx.arc(0, -20, 1.5, 0, Math.PI * 2); ctx.fill();
      ctx.beginPath(); ctx.arc(0, -13, 1.5, 0, Math.PI * 2); ctx.fill();
      // Gesicht
      ctx.fillStyle = '#22304a';
      ctx.beginPath(); ctx.arc(-4.2, -40, 1.6, 0, Math.PI * 2); ctx.fill();
      ctx.beginPath(); ctx.arc(4.2, -40, 1.6, 0, Math.PI * 2); ctx.fill();
      ctx.fillStyle = '#ffffff';
      ctx.beginPath(); ctx.arc(-3.7, -40.5, 0.55, 0, Math.PI * 2); ctx.fill();
      ctx.beginPath(); ctx.arc(4.7, -40.5, 0.55, 0, Math.PI * 2); ctx.fill();
      ctx.fillStyle = 'rgba(255,140,175,0.72)';
      ctx.beginPath(); ctx.ellipse(-7.2, -36.2, 2.6, 1.6, 0, 0, Math.PI * 2); ctx.fill();
      ctx.beginPath(); ctx.ellipse(7.2, -36.2, 2.6, 1.6, 0, 0, Math.PI * 2); ctx.fill();
      // Möhrennase
      ctx.beginPath(); ctx.moveTo(-1.2, -38.6); ctx.lineTo(8.5, -36.8); ctx.lineTo(-1.2, -35.6); ctx.closePath();
      ctx.fillStyle = '#ff9a3c'; ctx.fill();
      // Lächeln aus kleinen Kohlestückchen
      ctx.fillStyle = '#22304a';
      [[-3.6, -33.6], [-1.8, -32.6], [0, -32.3], [1.8, -32.6], [3.6, -33.6]].forEach(function (p) {
        ctx.beginPath(); ctx.arc(p[0], p[1], 0.75, 0, Math.PI * 2); ctx.fill();
      });
      // Kuscheliger eiscyanfarbener Schal
      var sc = ctx.createLinearGradient(-12, 0, 12, 0);
      sc.addColorStop(0, '#7fe6f7'); sc.addColorStop(0.5, '#a8f1fb'); sc.addColorStop(1, '#62d4ee');
      ctx.fillStyle = sc;
      ctx.beginPath(); ctx.moveTo(-10.5, -30.5); ctx.quadraticCurveTo(0, -26.5, 10.5, -30.5); ctx.lineTo(10, -26.2); ctx.quadraticCurveTo(0, -22.2, -10, -26.2); ctx.closePath(); ctx.fill();
      ctx.strokeStyle = 'rgba(70,170,210,0.6)'; ctx.lineWidth = 0.7; ctx.stroke();
      // Schalende hängt herunter
      ctx.beginPath(); ctx.moveTo(3.2, -26.2); ctx.lineTo(8.2, -25.4); ctx.lineTo(9.6, -13.5); ctx.lineTo(6.6, -15.2); ctx.lineTo(4.2, -13.2); ctx.closePath();
      ctx.fillStyle = '#86e8f8'; ctx.fill(); ctx.stroke();
      ctx.strokeStyle = 'rgba(255,255,255,0.7)'; ctx.lineWidth = 0.6;
      ctx.beginPath(); ctx.moveTo(6.2, -23.5); ctx.lineTo(7.2, -16); ctx.stroke();
      ctx.restore();
    })();
    ctx.restore();
  }

  /* Statische Kulisse je Event – einmal pro Größe gerendert */
  function bgStatic(id, W, H) {
    var key = id + '|' + W + 'x' + H + (HALLOWEEN_NEON ? '|neon' : '');
    if (bgCache.key === key && bgCache.cv) return bgCache.cv;
    var dpr = Math.min(window.devicePixelRatio || 1, 2);
    var cv = document.createElement('canvas');
    cv.width = Math.round(W * dpr); cv.height = Math.round(H * dpr);
    var g = cv.getContext('2d');
    g.setTransform(dpr, 0, 0, dpr, 0, 0);
    var R = bgRand(id.length * 7919 + Math.round(W) * 31 + Math.round(H));
    var i, x, y, grd;
    var wide = W >= 600;

    if (id === 'winter') {
      // Tiefer Polarhimmel: eisiges Leuchten oben, saphirblaue Tiefe unten
      grd = g.createLinearGradient(0, 0, 0, H);
      grd.addColorStop(0, '#05224f');
      grd.addColorStop(0.22, '#0a4a8c');
      grd.addColorStop(0.48, '#1487cf');
      grd.addColorStop(0.72, '#1fabe2');
      grd.addColorStop(1, '#0a4d8c');
      g.fillStyle = grd; g.fillRect(0, 0, W, H);
      bgGlow(g, W * 0.5, -H * 0.04, W * 0.95, '200,250,255', 0.55);
      bgGlow(g, W * 0.12, H * 0.62, W * 0.55, '120,235,255', 0.18);
      bgGlow(g, W * 0.9, H * 0.78, W * 0.6, '150,240,255', 0.18);
      // Feine Polar-Sterne
      for (i = 0; i < (wide ? 90 : 55); i++) {
        x = R() * W; y = R() * H * 0.7;
        g.globalAlpha = 0.25 + R() * 0.6;
        g.fillStyle = R() < 0.3 ? '#c8fbff' : '#ffffff';
        g.beginPath(); g.arc(x, y, 0.5 + R() * 0.9, 0, Math.PI * 2); g.fill();
      }
      g.globalAlpha = 1;
      for (i = 0; i < 7; i++) {
        g.globalAlpha = 0.55 + R() * 0.35;
        bgStar4(g, R() * W, R() * H * 0.55, 3 + R() * 3.5, '#e6feff');
      }
      g.globalAlpha = 1;
      // Riesige, hauchzarte Mandala-Schneekristalle als Eispalast-Ornamente
      var mand = wide ? [[0.08, 0.50, 150], [0.95, 0.36, 120], [0.85, 0.86, 170], [0.12, 0.9, 110]]
                      : [[0.02, 0.47, 92], [0.99, 0.40, 78], [0.88, 0.84, 104], [0.08, 0.93, 70]];
      for (i = 0; i < mand.length; i++) {
        bgSnowflake6(g, mand[i][0] * W, mand[i][1] * H, mand[i][2], R() * 1.0, 'rgba(214,252,255,0.13)', Math.max(1.2, mand[i][2] * 0.018));
        bgSnowflake6(g, mand[i][0] * W, mand[i][1] * H, mand[i][2] * 0.62, R() * 1.0 + 0.5, 'rgba(214,252,255,0.10)', Math.max(1, mand[i][2] * 0.014));
      }
      // Gefrorener Horizont: ferne Eisberge & Schneeflächen ganz unten
      function ridge(base, amp, col, seedPh) {
        g.beginPath(); g.moveTo(0, H);
        for (var xx = 0; xx <= W; xx += 6) {
          var yy = base + Math.sin(xx * 0.013 + seedPh) * amp + Math.sin(xx * 0.031 + seedPh * 2.1) * amp * 0.45 + Math.abs(Math.sin(xx * 0.021 + seedPh)) * amp * 0.5;
          g.lineTo(xx, yy);
        }
        g.lineTo(W, H); g.closePath(); g.fillStyle = col; g.fill();
      }
      ridge(H * 0.905, H * 0.018, 'rgba(190,240,255,0.16)', 0.7);
      ridge(H * 0.945, H * 0.014, 'rgba(215,248,255,0.22)', 2.3);
      ridge(H * 0.975, H * 0.010, 'rgba(235,253,255,0.30)', 4.1);

    }

    else if (id === 'valentine') {
      // Samtiges Rosen-Abendrot: tiefes Magenta, leuchtendes Pink, Satin-Glanz
      grd = g.createLinearGradient(0, 0, W * 0.3, H);
      grd.addColorStop(0, '#7a0a45');
      grd.addColorStop(0.25, '#c4156c');
      grd.addColorStop(0.5, '#ef3a97');
      grd.addColorStop(0.75, '#d61f7e');
      grd.addColorStop(1, '#7c0a44');
      g.fillStyle = grd; g.fillRect(0, 0, W, H);
      bgGlow(g, W * 0.5, H * 0.12, W * 0.9, '255,190,230', 0.42);
      bgGlow(g, W * 0.85, H * 0.55, W * 0.6, '255,120,200', 0.22);
      bgGlow(g, W * 0.1, H * 0.85, W * 0.6, '255,205,160', 0.16);
      // Satin-Lichtbahnen: weiche diagonale Seidenschleier
      for (i = 0; i < 5; i++) {
        g.save();
        g.translate(W * (0.05 + i * 0.24), H * 0.5);
        g.rotate(-0.55);
        var bw = W * (0.07 + (i % 3) * 0.035);
        var lg = g.createLinearGradient(-bw, 0, bw, 0);
        var tint = i % 2 ? '255,220,240' : '255,200,170';
        lg.addColorStop(0, 'rgba(' + tint + ',0)');
        lg.addColorStop(0.5, 'rgba(' + tint + ',' + (0.10 + (i % 2) * 0.04) + ')');
        lg.addColorStop(1, 'rgba(' + tint + ',0)');
        g.fillStyle = lg;
        g.fillRect(-bw, -H * 1.2, bw * 2, H * 2.4);
        g.restore();
      }
      // Hauchzarte große Herz-Silhouetten (Satin-Wasserzeichen)
      var heartsBg = wide ? [[0.08, 0.22, 120, -0.3], [0.93, 0.30, 100, 0.25], [0.12, 0.80, 140, 0.2], [0.88, 0.86, 120, -0.2], [0.5, 0.62, 200, 0]]
                          : [[0.06, 0.20, 70, -0.3], [0.95, 0.30, 62, 0.25], [0.10, 0.80, 84, 0.2], [0.92, 0.86, 74, -0.2], [0.5, 0.64, 130, 0]];
      for (i = 0; i < heartsBg.length; i++) {
        var hb = heartsBg[i];
        bgHeart(g, hb[0] * W, hb[1] * H, hb[2], hb[3]);
        g.fillStyle = 'rgba(255,225,242,' + (i === 4 ? 0.055 : 0.09) + ')';
        g.fill();
        g.strokeStyle = 'rgba(255,235,246,' + (i === 4 ? 0.10 : 0.16) + ')';
        g.lineWidth = 1.4; g.stroke();
      }
      // Feiner Rosenstaub
      for (i = 0; i < (wide ? 70 : 44); i++) {
        g.globalAlpha = 0.2 + R() * 0.5;
        g.fillStyle = R() < 0.35 ? '#ffe3c4' : '#ffe6f6';
        g.beginPath(); g.arc(R() * W, R() * H, 0.5 + R() * 0.9, 0, Math.PI * 2); g.fill();
      }
      g.globalAlpha = 1;
    }

    else if (id === 'easter') {
      var hz = H * 0.40; // Horizontlinie
      // Sonniger Frühlingshimmel
      grd = g.createLinearGradient(0, 0, 0, hz * 1.15);
      grd.addColorStop(0, '#1f9bf2');
      grd.addColorStop(0.45, '#55c2f8');
      grd.addColorStop(0.8, '#9fe2fb');
      grd.addColorStop(1, '#ecfbdc');
      g.fillStyle = grd; g.fillRect(0, 0, W, hz * 1.2);
      // Wiesenland
      grd = g.createLinearGradient(0, hz, 0, H);
      grd.addColorStop(0, '#b4f76a');
      grd.addColorStop(0.16, '#8cf25a');
      grd.addColorStop(0.45, '#5BE852');
      grd.addColorStop(0.75, '#46dc5e');
      grd.addColorStop(1, '#3CD668');
      g.fillStyle = grd; g.fillRect(0, hz * 1.0, W, H - hz);
      // Sonne oben links mit weichem Schein
      bgGlow(g, W * 0.16, H * 0.045, W * 0.85, '255,244,150', 0.95);
      bgGlow(g, W * 0.16, H * 0.045, W * 0.26, '255,254,230', 1.0);
      // Sonnenstrahlen als zarte Fächer
      g.save();
      g.translate(W * 0.16, H * 0.045);
      for (i = 0; i < 9; i++) {
        var a0 = 0.18 + i * 0.14;
        g.beginPath(); g.moveTo(0, 0);
        g.lineTo(Math.cos(a0) * H, Math.sin(a0) * H);
        g.lineTo(Math.cos(a0 + 0.055) * H, Math.sin(a0 + 0.055) * H);
        g.closePath();
        var rg = g.createRadialGradient(0, 0, 0, 0, 0, H * 0.8);
        rg.addColorStop(0, 'rgba(255,250,190,' + (i % 2 ? 0.24 : 0.15) + ')');
        rg.addColorStop(1, 'rgba(255,250,205,0)');
        g.fillStyle = rg; g.fill();
      }
      g.restore();
      // Zarte, sonnenbeschienene Frühlings-Schleierwolken (eigene, luftige Wischer – keine Standard-Wolken)
      function wisp(cx, cy, len, th, a) {
        g.save(); g.translate(cx, cy);
        var wg = g.createLinearGradient(-len / 2, 0, len / 2, 0);
        wg.addColorStop(0, 'rgba(255,255,255,0)');
        wg.addColorStop(0.5, 'rgba(255,255,255,' + a + ')');
        wg.addColorStop(1, 'rgba(255,255,255,0)');
        g.fillStyle = wg;
        g.beginPath();
        g.moveTo(-len / 2, 0);
        g.quadraticCurveTo(-len * 0.2, -th, len * 0.1, -th * 0.6);
        g.quadraticCurveTo(len * 0.35, -th * 0.2, len / 2, 0);
        g.quadraticCurveTo(len * 0.2, th * 0.7, -len * 0.15, th * 0.55);
        g.quadraticCurveTo(-len * 0.35, th * 0.4, -len / 2, 0);
        g.fill(); g.restore();
      }
      wisp(W * 0.70, H * 0.07, W * 0.62, H * 0.012, 0.55);
      wisp(W * 0.52, H * 0.13, W * 0.48, H * 0.009, 0.40);
      wisp(W * 0.86, H * 0.19, W * 0.40, H * 0.008, 0.42);
      wisp(W * 0.30, H * 0.24, W * 0.44, H * 0.007, 0.30);
      // Ferne Hügel am Horizont (bläulich-grün, duftig)
      g.beginPath(); g.moveTo(0, hz + H * 0.02);
      g.bezierCurveTo(W * 0.18, hz - H * 0.035, W * 0.34, hz - H * 0.02, W * 0.5, hz + H * 0.005);
      g.bezierCurveTo(W * 0.66, hz + H * 0.03, W * 0.82, hz - H * 0.045, W, hz - H * 0.005);
      g.lineTo(W, hz + H * 0.08); g.lineTo(0, hz + H * 0.08); g.closePath();
      g.fillStyle = 'rgba(150,232,150,0.50)'; g.fill();
      g.beginPath(); g.moveTo(0, hz + H * 0.045);
      g.bezierCurveTo(W * 0.25, hz + H * 0.005, W * 0.42, hz + H * 0.06, W * 0.62, hz + H * 0.035);
      g.bezierCurveTo(W * 0.8, hz + H * 0.015, W * 0.9, hz + H * 0.05, W, hz + H * 0.03);
      g.lineTo(W, hz + H * 0.1); g.lineTo(0, hz + H * 0.1); g.closePath();
      g.fillStyle = 'rgba(104,226,104,0.55)'; g.fill();
      // Warmer Horizont-Dunst
      grd = g.createLinearGradient(0, hz - H * 0.06, 0, hz + H * 0.07);
      grd.addColorStop(0, 'rgba(255,246,190,0)');
      grd.addColorStop(0.5, 'rgba(255,248,170,0.42)');
      grd.addColorStop(1, 'rgba(255,246,190,0)');
      g.fillStyle = grd; g.fillRect(0, hz - H * 0.06, W, H * 0.13);
      // Blütenbaum-Silhouetten links & rechts am Horizont
      function blossomTree(tx, ty, sc, flip) {
        g.save(); g.translate(tx, ty); g.scale(flip * sc, sc);
        g.strokeStyle = 'rgba(96,62,48,0.55)'; g.lineCap = 'round';
        g.lineWidth = 5; g.beginPath(); g.moveTo(0, 0); g.quadraticCurveTo(2, -26, -2, -52); g.stroke();
        g.lineWidth = 2.6;
        g.beginPath(); g.moveTo(-1, -30); g.quadraticCurveTo(-14, -40, -24, -56); g.stroke();
        g.beginPath(); g.moveTo(-1, -40); g.quadraticCurveTo(12, -48, 22, -64); g.stroke();
        g.beginPath(); g.moveTo(-2, -50); g.quadraticCurveTo(-4, -62, 4, -74); g.stroke();
        var blobs = [[-26, -60, 17], [-12, -68, 16], [4, -76, 18], [22, -66, 16], [12, -54, 15], [-8, -52, 15], [-30, -48, 11], [30, -56, 10]];
        for (var b = 0; b < blobs.length; b++) {
          bgGlow(g, blobs[b][0], blobs[b][1], blobs[b][2] * 1.35, '255,120,200', 0.7);
          g.fillStyle = b % 2 ? 'rgba(255,118,196,0.90)' : 'rgba(255,160,216,0.92)';
          g.beginPath(); g.arc(blobs[b][0], blobs[b][1], blobs[b][2], 0, Math.PI * 2); g.fill();
        }
        g.fillStyle = 'rgba(255,240,248,0.75)';
        for (b = 0; b < 14; b++) { g.beginPath(); g.arc(-34 + R() * 68, -84 + R() * 38, 1.3 + R() * 1.2, 0, Math.PI * 2); g.fill(); }
        g.restore();
      }
      blossomTree(W * 0.07, hz + H * 0.055, wide ? 1.5 : 0.95, 1);
      blossomTree(W * 0.94, hz + H * 0.06, wide ? 1.7 : 1.05, -1);
      // Sanfte Wiesenwellen
      for (i = 0; i < 4; i++) {
        var wy0 = hz + H * (0.12 + i * 0.13);
        g.beginPath(); g.moveTo(0, wy0);
        g.bezierCurveTo(W * 0.3, wy0 - H * 0.035, W * 0.6, wy0 + H * 0.035, W, wy0 - H * 0.01);
        g.lineTo(W, wy0 + H * 0.05);
        g.bezierCurveTo(W * 0.6, wy0 + H * 0.085, W * 0.3, wy0 + H * 0.015, 0, wy0 + H * 0.05);
        g.closePath();
        g.fillStyle = 'rgba(255,255,210,' + (0.07 - i * 0.012).toFixed(3) + ')'; g.fill();
      }
      // Kleine Wiesenblümchen verstreut (dezent, damit Text klar bleibt)
      var fcols = ['rgba(255,255,255,0.75)', 'rgba(255,232,80,0.78)', 'rgba(255,130,205,0.78)', 'rgba(205,170,255,0.7)'];
      for (i = 0; i < (wide ? 70 : 40); i++) {
        x = R() * W; y = hz + H * 0.08 + R() * (H * 0.92 - hz - H * 0.08);
        var fr = 1.6 + R() * 1.6;
        g.fillStyle = fcols[i % 4];
        for (var p = 0; p < 5; p++) {
          var pa = p * Math.PI * 2 / 5;
          g.beginPath(); g.arc(x + Math.cos(pa) * fr, y + Math.sin(pa) * fr, fr * 0.62, 0, Math.PI * 2); g.fill();
        }
        g.fillStyle = 'rgba(255,214,30,0.9)';
        g.beginPath(); g.arc(x, y, fr * 0.45, 0, Math.PI * 2); g.fill();
      }
    }

    else if (id === 'birthday') {
      // Girly-Party: Zuckerwatte-Pink, Flieder & Champagner
      grd = g.createLinearGradient(0, 0, W * 0.25, H);
      grd.addColorStop(0, '#a8167a');
      grd.addColorStop(0.28, '#e63aa4');
      grd.addColorStop(0.52, '#f768c8');
      grd.addColorStop(0.78, '#b950e0');
      grd.addColorStop(1, '#7d1c9a');
      g.fillStyle = grd; g.fillRect(0, 0, W, H);
      bgGlow(g, W * 0.5, H * 0.05, W * 0.95, '255,226,170', 0.42);
      bgGlow(g, W * 0.1, H * 0.9, W * 0.55, '140,235,255', 0.16);
      bgGlow(g, W * 0.92, H * 0.6, W * 0.55, '230,160,255', 0.22);
      // Strahlenkranz (Spotlight) von oben Mitte
      g.save(); g.translate(W * 0.5, -H * 0.02);
      var rays = 18;
      for (i = 0; i < rays; i++) {
        var ra = Math.PI * 0.12 + (Math.PI * 0.76) * (i / rays);
        var rw = (Math.PI * 0.76) / rays * 0.48;
        g.beginPath(); g.moveTo(0, 0);
        g.lineTo(Math.cos(ra - rw) * H * 1.1, Math.sin(ra - rw) * H * 1.1);
        g.lineTo(Math.cos(ra + rw) * H * 1.1, Math.sin(ra + rw) * H * 1.1);
        g.closePath();
        var rrg = g.createRadialGradient(0, 0, 0, 0, 0, H * 0.85);
        rrg.addColorStop(0, 'rgba(255,236,190,' + (i % 2 ? 0.24 : 0.12) + ')');
        rrg.addColorStop(1, 'rgba(255,200,240,0)');
        g.fillStyle = rrg; g.fill();
      }
      g.restore();
      // Glitzer-Sternchen im Hintergrund
      for (i = 0; i < (wide ? 60 : 36); i++) {
        g.globalAlpha = 0.25 + R() * 0.5;
        var sr = 1.6 + R() * 2.8;
        bgStar4(g, R() * W, R() * H, sr, i % 3 === 0 ? '#ffe7a8' : (i % 3 === 1 ? '#ffffff' : '#ffd1f3'));
      }
      g.globalAlpha = 1;
      // Wimpelgirlanden an den Seiten (Party-Deko), dezent
      function bunting(x0, y0, x1, y1, sag, n) {
        g.strokeStyle = 'rgba(255,236,190,0.55)'; g.lineWidth = 1.1;
        g.beginPath(); g.moveTo(x0, y0); g.quadraticCurveTo((x0 + x1) / 2, (y0 + y1) / 2 + sag, x1, y1); g.stroke();
        var cols = ['rgba(255,214,120,0.70)', 'rgba(255,170,230,0.70)', 'rgba(190,240,255,0.66)', 'rgba(220,180,255,0.70)', 'rgba(255,240,250,0.70)'];
        for (var k = 1; k < n; k++) {
          var t = k / n;
          var px = (1 - t) * (1 - t) * x0 + 2 * (1 - t) * t * ((x0 + x1) / 2) + t * t * x1;
          var py = (1 - t) * (1 - t) * y0 + 2 * (1 - t) * t * ((y0 + y1) / 2 + sag) + t * t * y1;
          var fw = wide ? 16 : 12, fh = wide ? 24 : 18;
          g.fillStyle = cols[k % cols.length];
          g.beginPath(); g.moveTo(px - fw / 2, py); g.lineTo(px + fw / 2, py); g.lineTo(px, py + fh); g.closePath(); g.fill();
        }
      }
      bunting(-10, H * 0.40, W * 0.30, H * 0.47, H * 0.035, 6);
      bunting(W * 0.70, H * 0.47, W + 10, H * 0.40, H * 0.035, 6);
      bunting(-10, H * 0.80, W * 0.26, H * 0.86, H * 0.03, 5);
      bunting(W * 0.74, H * 0.86, W + 10, H * 0.80, H * 0.03, 5);
    }

    else if (id === 'halloween') {
      // Magische Halloween-Nacht
      grd = g.createLinearGradient(0, 0, 0, H);
      grd.addColorStop(0, '#07031a');
      grd.addColorStop(0.3, '#1a0740');
      grd.addColorStop(0.6, '#2c0b52');
      grd.addColorStop(0.85, '#1f0838');
      grd.addColorStop(1, '#0c0418');
      g.fillStyle = grd; g.fillRect(0, 0, W, H);
      bgGlow(g, W * 0.88, H * 0.10, W * 0.6, '255,225,170', 0.20);
      bgGlow(g, W * 0.08, H * 0.40, W * 0.6, '70,255,40', 0.16);
      bgGlow(g, W * 0.92, H * 0.80, W * 0.6, '255,120,10', 0.24);
      bgGlow(g, W * 0.15, H * 0.95, W * 0.6, '150,40,240', 0.30);
      if (HALLOWEEN_NEON) {
        bgGlow(g, W * 0.5, H * 0.93, W * 0.85, '57,255,20', 0.22);
        bgGlow(g, W * 0.25, H * 0.90, W * 0.45, '76,255,76', 0.16);
        bgGlow(g, W * 0.78, H * 0.90, W * 0.42, '0,255,106', 0.14);
      }
      // Milchstraßen-Band
      g.save(); g.translate(W * 0.5, H * 0.45); g.rotate(-0.6);
      var mw = g.createLinearGradient(0, -H * 0.12, 0, H * 0.12);
      mw.addColorStop(0, 'rgba(190,150,255,0)');
      mw.addColorStop(0.5, 'rgba(200,170,255,0.12)');
      mw.addColorStop(1, 'rgba(190,150,255,0)');
      g.fillStyle = mw; g.fillRect(-W * 1.2, -H * 0.12, W * 2.4, H * 0.24);
      for (i = 0; i < (wide ? 160 : 100); i++) {
        g.globalAlpha = 0.2 + R() * 0.5;
        g.fillStyle = R() < 0.5 ? '#efe6ff' : '#ffffff';
        g.beginPath(); g.arc((R() - 0.5) * W * 2.2, (R() - 0.5) * H * 0.16, 0.4 + R() * 0.6, 0, Math.PI * 2); g.fill();
      }
      g.restore(); g.globalAlpha = 1;
      // Sternenhimmel
      for (i = 0; i < (wide ? 150 : 95); i++) {
        x = R() * W; y = R() * H * 0.92;
        g.globalAlpha = 0.3 + R() * 0.65;
        g.fillStyle = R() < 0.15 ? '#d8b8ff' : (R() < 0.25 ? '#c8ffd0' : '#ffffff');
        g.beginPath(); g.arc(x, y, 0.45 + R() * 0.95, 0, Math.PI * 2); g.fill();
      }
      g.globalAlpha = 1;
      for (i = 0; i < 9; i++) {
        g.globalAlpha = 0.6 + R() * 0.35;
        bgStar4(g, R() * W, R() * H * 0.6, 2.6 + R() * 3, i % 3 === 0 ? '#e8d0ff' : '#ffffff');
      }
      g.globalAlpha = 1;
      // Silhouetten: Hügel, kahle Bäume, Zaun – ganz unten & an den Rändern
      var gy = H * 0.955;
      g.beginPath(); g.moveTo(0, H);
      g.lineTo(0, H * 0.93);
      g.bezierCurveTo(W * 0.2, H * 0.90, W * 0.38, H * 0.955, W * 0.55, H * 0.935);
      g.bezierCurveTo(W * 0.72, H * 0.915, W * 0.86, H * 0.95, W, H * 0.925);
      g.lineTo(W, H); g.closePath();
      g.fillStyle = 'rgba(8,3,18,0.82)'; g.fill();
      function deadTree(tx, ty, sc, flip) {
        g.save(); g.translate(tx, ty); g.scale(flip * sc, sc);
        g.strokeStyle = 'rgba(6,2,14,0.88)'; g.lineCap = 'round';
        function br(x0, y0, ang, len, lw, depth) {
          var x1 = x0 + Math.cos(ang) * len, y1 = y0 + Math.sin(ang) * len;
          g.lineWidth = lw; g.beginPath(); g.moveTo(x0, y0);
          g.quadraticCurveTo((x0 + x1) / 2 + Math.sin(ang) * 3, (y0 + y1) / 2, x1, y1); g.stroke();
          if (depth <= 0) return;
          br(x1, y1, ang - 0.45 - R() * 0.2, len * 0.68, lw * 0.62, depth - 1);
          br(x1, y1, ang + 0.38 + R() * 0.2, len * 0.62, lw * 0.6, depth - 1);
          if (depth > 1) br(x0 + (x1 - x0) * 0.55, y0 + (y1 - y0) * 0.55, ang + (R() < 0.5 ? -0.8 : 0.8), len * 0.42, lw * 0.45, depth - 2);
        }
        br(0, 0, -Math.PI / 2 + 0.05, 46, 5, 4);
        g.restore();
      }
      deadTree(W * 0.035, H * 0.935, wide ? 1.6 : 1.0, 1);
      deadTree(W * 0.965, H * 0.93, wide ? 1.8 : 1.1, -1);
      // Kleiner Lattenzaun
      g.fillStyle = 'rgba(6,2,14,0.8)';
      var fz = H * 0.945;
      for (i = 0; i < 7; i++) {
        var fx = W * 0.40 + i * (wide ? 14 : 10);
        g.fillRect(fx, fz - (wide ? 22 : 16), wide ? 4 : 3, wide ? 26 : 20);
        g.beginPath(); g.moveTo(fx, fz - (wide ? 22 : 16)); g.lineTo(fx + (wide ? 2 : 1.5), fz - (wide ? 27 : 20)); g.lineTo(fx + (wide ? 4 : 3), fz - (wide ? 22 : 16)); g.fill();
      }
      g.fillRect(W * 0.40, fz - (wide ? 17 : 12), (wide ? 14 : 10) * 6 + 4, 2);
    }

    bgCache.key = key; bgCache.cv = cv;
    return cv;
  }

  /* Animierte Hintergrund-Schichten je Event (leichtgewichtig) */
  var bgAnim = {};
  function bgAnimInit(id, W, H) {
    var R = bgRand(4242 + id.length);
    var o = { id: id, W: W, H: H };
    if (id === 'easter') {
      o.flies = [];
      for (var i = 0; i < (W < 600 ? 12 : 20); i++) o.flies.push({ x: R() * W, y: H * 0.45 + R() * H * 0.5, ph: R() * 6.28, sp: 0.6 + R() * 0.8, r: 1.2 + R() * 1.4 });
    }
    bgAnim = o;
  }

  function drawBgScene(ctx, W, H, time) {
    var id = state.id;
    if (!hasBgScene()) return;
    if (bgAnim.id !== id || bgAnim.W !== W || bgAnim.H !== H) bgAnimInit(id, W, H);
    ctx.drawImage(bgStatic(id, W, H), 0, 0, W, H);
    var i, t = time || 0;

    if (id === 'winter') {
      // Polarlicht-Vorhänge: mehrere wehende Bänder in Cyan, Mint, Eisblau & Lavendel
      var bands = [
        [0.10, '90,255,220', 0.30, 0.0, 0.34],
        [0.26, '120,240,255', 0.34, 1.7, 0.40],
        [0.46, '170,200,255', 0.22, 3.1, 0.32],
        [0.64, '110,255,235', 0.24, 4.4, 0.30],
        [0.84, '150,225,255', 0.30, 5.6, 0.38]
      ];
      ctx.save();
      ctx.globalCompositeOperation = 'lighter';
      for (i = 0; i < bands.length; i++) {
        var bd = bands[i];
        var cx = bd[0] * W + Math.sin(t * 0.18 + bd[3]) * W * 0.05;
        var bw = W * (W < 600 ? 0.16 : 0.11);
        var len = H * bd[4];
        ctx.save();
        ctx.translate(cx, 0);
        ctx.transform(1, 0, -0.18, 1, 0, 0);
        // wellige Unterkante
        ctx.beginPath();
        ctx.moveTo(-bw, -10);
        ctx.lineTo(bw, -10);
        for (var xx = bw; xx >= -bw; xx -= 8) {
          var yb = len + Math.sin(xx * 0.03 + t * 0.7 + bd[3]) * H * 0.035 + Math.sin(xx * 0.011 - t * 0.4) * H * 0.03;
          ctx.lineTo(xx, yb);
        }
        ctx.closePath();
        var ag = ctx.createLinearGradient(0, 0, 0, len + H * 0.06);
        ag.addColorStop(0, 'rgba(' + bd[1] + ',' + (bd[2] * 0.55).toFixed(3) + ')');
        ag.addColorStop(0.35, 'rgba(' + bd[1] + ',' + bd[2] + ')');
        ag.addColorStop(0.8, 'rgba(' + bd[1] + ',' + (bd[2] * 0.35).toFixed(3) + ')');
        ag.addColorStop(1, 'rgba(' + bd[1] + ',0)');
        ctx.fillStyle = ag; ctx.fill();
        // feine vertikale Lichtfäden im Vorhang
        ctx.strokeStyle = 'rgba(230,255,255,0.10)'; ctx.lineWidth = 1;
        for (var f = -bw + 4; f < bw; f += 7) {
          var sway = Math.sin(f * 0.05 + t * 0.9 + bd[3]) * 3;
          ctx.beginPath(); ctx.moveTo(f + sway, 0); ctx.lineTo(f - sway, len * 0.9); ctx.stroke();
        }
        ctx.restore();
      }
      // Leuchtende Aurora-Grundlinie
      ctx.beginPath();
      ctx.moveTo(0, 0);
      for (var ax = 0; ax <= W; ax += 16) ctx.lineTo(ax, H * 0.30 + Math.sin(ax * 0.010 + t * 0.35) * 26 + Math.cos(ax * 0.023 - t * 0.22) * 12);
      ctx.lineTo(W, 0); ctx.closePath();
      var tg = ctx.createLinearGradient(0, 0, 0, H * 0.36);
      tg.addColorStop(0, 'rgba(170,250,255,0.20)');
      tg.addColorStop(1, 'rgba(120,240,255,0)');
      ctx.fillStyle = tg; ctx.fill();
      ctx.restore();
    }

    else if (id === 'valentine') {
      // Verträumte, weiche Herz-Lichtreflexe (Bokeh in Herzform) statt runder Flecken
      ctx.save();
      var nh = W < 600 ? 9 : 15;
      for (i = 0; i < nh; i++) {
        var sd = i * 2.399;
        var hx = ((i * 0.137 + 0.05) % 1) * W + Math.sin(t * 0.25 + sd) * 16;
        var hy = ((i * 0.293 + 0.08) % 1) * H + ((t * (6 + (i % 3) * 3)) % (H + 120)) * -1;
        hy = ((hy % (H + 120)) + (H + 120)) % (H + 120) - 60;
        var hs = (W < 600 ? 18 : 26) + (i % 4) * (W < 600 ? 9 : 12);
        var pulse = 0.7 + 0.3 * Math.sin(t * 0.9 + sd);
        ctx.save();
        ctx.globalAlpha = (0.16 + (i % 3) * 0.05) * pulse + 0.06;
        bgHeart(ctx, hx, hy, hs, Math.sin(t * 0.4 + sd) * 0.25);
        var hg = ctx.createRadialGradient(hx, hy, 0, hx, hy, hs * 1.3);
        var hc = i % 3 === 0 ? '255,225,190' : (i % 3 === 1 ? '255,200,236' : '255,240,250');
        hg.addColorStop(0, 'rgba(' + hc + ',0.95)');
        hg.addColorStop(0.7, 'rgba(' + hc + ',0.45)');
        hg.addColorStop(1, 'rgba(' + hc + ',0.05)');
        ctx.fillStyle = hg; ctx.fill();
        ctx.restore();
      }
      ctx.restore();
    }

    else if (id === 'easter') {
      // Glühwürmchen / Sonnenstaub über der Wiese
      for (i = 0; i < bgAnim.flies.length; i++) {
        var fl = bgAnim.flies[i];
        var fx = fl.x + Math.sin(t * 0.4 + fl.ph) * 22;
        var fy = fl.y + Math.cos(t * 0.33 + fl.ph * 1.3) * 16;
        var fa = 0.25 + 0.75 * Math.max(0, Math.sin(t * fl.sp + fl.ph));
        ctx.save();
        ctx.globalAlpha = fa * 0.9;
        bgGlow(ctx, fx, fy, fl.r * 6, '255,244,150', 0.55);
        ctx.fillStyle = '#fffbd0';
        ctx.beginPath(); ctx.arc(fx, fy, fl.r * 0.8, 0, Math.PI * 2); ctx.fill();
        ctx.restore();
      }
    }

    else if (id === 'birthday') {
      // Schimmernde Party-Lichtpunkte (kleine, funkelnde Lichter – keine Wolken)
      ctx.save();
      ctx.globalCompositeOperation = 'lighter';
      var nb = W < 600 ? 16 : 26;
      for (i = 0; i < nb; i++) {
        var bs = i * 1.713;
        var bx = ((i * 0.171 + 0.03) % 1) * W + Math.sin(t * 0.3 + bs) * 10;
        var span = H + 80;
        var by = (((i * 0.317 + 0.1) % 1) * span - t * (5 + (i % 4) * 2)) % span;
        by = (by + span) % span - 40;
        var br = (W < 600 ? 7 : 10) + (i % 3) * (W < 600 ? 4 : 6);
        var tw = 0.55 + 0.45 * Math.sin(t * 1.4 + bs);
        var bc = i % 4 === 0 ? '255,220,140' : (i % 4 === 1 ? '255,170,235' : (i % 4 === 2 ? '170,240,255' : '220,180,255'));
        ctx.globalAlpha = 0.35 * tw + 0.1;
        bgGlow(ctx, bx, by, br * 2.2, bc, 0.7);
        ctx.globalAlpha = 0.8 * tw;
        bgStar4(ctx, bx, by, br * 0.55, 'rgba(255,255,255,0.95)');
      }
      ctx.restore();
    }

    else if (id === 'halloween') {
      // Wabernde Nebelschwaden in Violett, Geister-Grün & Kürbis-Orange
      ctx.save();
      var fogs = HALLOWEEN_NEON ? [
        [0.70, '120,50,200', 0.20, 9, 0.0],
        [0.78, '57,255,20', 0.26, -7, 2.0],
        [0.86, '76,255,76', 0.22, 5, 1.1],
        [0.88, '255,120,20', 0.13, 6, 3.5],
        [0.95, '150,70,230', 0.22, -5, 5.0]
      ] : [
        [0.70, '120,50,200', 0.20, 9, 0.0],
        [0.80, '60,220,70', 0.10, -7, 2.0],
        [0.88, '255,120,20', 0.13, 6, 3.5],
        [0.95, '150,70,230', 0.22, -5, 5.0]
      ];
      for (i = 0; i < fogs.length; i++) {
        var fg = fogs[i];
        var fy0 = fg[0] * H;
        var off = Math.sin(t * 0.12 + fg[4]) * W * 0.08 + t * fg[3] * 0.6;
        off = ((off % (W * 1.5)) + W * 1.5) % (W * 1.5) - W * 0.75;
        ctx.beginPath();
        ctx.moveTo(-W, H);
        ctx.lineTo(-W, fy0);
        for (var fx2 = -W; fx2 <= W * 2; fx2 += 14) {
          var yy2 = fy0 + Math.sin((fx2 + off) * 0.012 + fg[4]) * H * 0.022 + Math.sin((fx2 - off * 0.6) * 0.027 + t * 0.3) * H * 0.012;
          ctx.lineTo(fx2, yy2);
        }
        ctx.lineTo(W * 2, H); ctx.closePath();
        var fgr = ctx.createLinearGradient(0, fy0 - H * 0.04, 0, Math.min(H, fy0 + H * 0.14));
        fgr.addColorStop(0, 'rgba(' + fg[1] + ',0)');
        fgr.addColorStop(0.45, 'rgba(' + fg[1] + ',' + fg[2] + ')');
        fgr.addColorStop(1, 'rgba(' + fg[1] + ',' + (fg[2] * 0.5).toFixed(3) + ')');
        ctx.fillStyle = fgr; ctx.fill();
      }
      // Hochziehender Bodennebel
      var botg = ctx.createLinearGradient(0, H * 0.86, 0, H);
      botg.addColorStop(0, 'rgba(200,180,255,0)');
      botg.addColorStop(1, HALLOWEEN_NEON ? 'rgba(80,255,60,0.20)' : 'rgba(190,170,240,0.16)');
      ctx.fillStyle = botg; ctx.fillRect(0, H * 0.86, W, H * 0.14);
      // Aufsteigende gespenstische Neongrün-Sporen (nur Neon-Vergleichsvariante)
      if (HALLOWEEN_NEON) {
      ctx.save(); ctx.globalCompositeOperation = 'lighter';
      var nsp = W < 600 ? 16 : 26;
      for (i = 0; i < nsp; i++) {
        var sx = ((i * 0.618034) % 1) * W + Math.sin(t * 0.5 + i) * 10;
        var sy = H * 0.98 - (((t * (9 + (i % 5) * 3) + i * 53) % (H * 0.30)));
        var sa = 0.25 + 0.35 * (0.5 + 0.5 * Math.sin(t * 1.7 + i * 1.3));
        var sr = 1.2 + (i % 3) * 0.6;
        var sg = ctx.createRadialGradient(sx, sy, 0, sx, sy, sr * 4);
        sg.addColorStop(0, 'rgba(150,255,110,' + sa.toFixed(3) + ')');
        sg.addColorStop(0.35, 'rgba(57,255,20,' + (sa * 0.55).toFixed(3) + ')');
        sg.addColorStop(1, 'rgba(57,255,20,0)');
        ctx.fillStyle = sg; ctx.beginPath(); ctx.arc(sx, sy, sr * 4, 0, Math.PI * 2); ctx.fill();
      }
      ctx.restore();
      }
      ctx.restore();
    }
  }

  function startWinter(canvas) {
    var c = setupCanvas(canvas);
    if (!c) return;
    var ctx = c.ctx;
    var mobile = Math.min(c.W, c.H) < 600;

    /* Runde 4: zarte dendritische 6er-Schneeflocke ohne Ringe/Netzlinien */
    function iceCrystalSprite(g, r, tint) {
      g.strokeStyle = tint;
      g.lineWidth = Math.max(0.9, r * 0.075);
      g.lineCap = 'round';
      g.lineJoin = 'round';
      g.shadowColor = 'rgba(135, 245, 255, 1)';
      g.shadowBlur = r * 0.6;
      var pairs = [[0.36, 0.25], [0.57, 0.23], [0.75, 0.16]];
      var ca = Math.cos(0.87), sa = Math.sin(0.87);
      for (var i = 0; i < 6; i++) {
        g.save();
        g.rotate((Math.PI / 3) * i);
        g.beginPath(); g.moveTo(0, -r * 0.06); g.lineTo(0, -r); g.stroke();
        for (var k = 0; k < pairs.length; k++) {
          var by = -r * pairs[k][0], bl = r * pairs[k][1];
          g.beginPath();
          g.moveTo(-sa * bl, by - ca * bl); g.lineTo(0, by); g.lineTo(sa * bl, by - ca * bl);
          g.stroke();
          if (k === 1 && r > 12) {
            var mx = sa * bl * 0.55, my = by - ca * bl * 0.55, tl = bl * 0.42;
            g.beginPath();
            g.moveTo(mx, my); g.lineTo(mx + tl * 0.62, my - ca * tl * 0.9);
            g.moveTo(-mx, my); g.lineTo(-mx - tl * 0.62, my - ca * tl * 0.9);
            g.stroke();
          }
        }
        var d = r * 0.075;
        g.beginPath(); g.moveTo(0, -r - d * 0.2); g.lineTo(d * 0.6, -r + d * 0.9); g.lineTo(0, -r + d * 2.0); g.lineTo(-d * 0.6, -r + d * 0.9); g.closePath(); g.stroke();
        g.restore();
      }
      g.fillStyle = '#ffffff';
      g.beginPath();
      for (var q = 0; q < 12; q++) {
        var rr = q % 2 ? r * 0.05 : Math.max(1.4, r * 0.13), an = q * Math.PI / 6 - Math.PI / 2;
        if (q === 0) g.moveTo(Math.cos(an) * rr, Math.sin(an) * rr); else g.lineTo(Math.cos(an) * rr, Math.sin(an) * rr);
      }
      g.closePath();
      g.fill();
    }

    var spCyan  = sprite(function (g, r) { iceCrystalSprite(g, r, 'rgba(195, 252, 255, .98)'); }, 24);
    var spWhite = sprite(function (g, r) { iceCrystalSprite(g, r, 'rgba(255, 255, 255, .98)'); }, 20);

    var flakes = [];
    var nFlakes = mobile ? 56 : 92;
    for (var i = 0; i < nFlakes; i++) {
      var isCrystal = i < (mobile ? 18 : 30);
      flakes.push({
        x: Math.random() * c.W,
        y: Math.random() * c.H,
        r: isCrystal ? (8 + Math.random() * 12) : (1.2 + Math.random() * 2.4),
        vy: isCrystal ? (12 + Math.random() * 16) : (15 + Math.random() * 24),
        vx: (Math.random() - 0.5) * 11,
        ph: Math.random() * Math.PI * 2,
        sway: 7 + Math.random() * 16,
        rot: Math.random() * Math.PI * 2,
        vrot: (Math.random() - 0.5) * 0.48,
        op: isCrystal ? (0.58 + Math.random() * 0.38) : (0.45 + Math.random() * 0.50),
        crystal: isCrystal,
        sp: (i % 2 === 0) ? spWhite : spCyan,
        cyan: i % 2 === 0
      });
    }

    // Elsa Frost-Glitzer-Sterne
    var glitters = [];
    var nGlit = mobile ? 36 : 60;
    for (var j = 0; j < nGlit; j++) {
      glitters.push({
        x: Math.random() * c.W,
        y: Math.random() * c.H,
        r: 1.4 + Math.random() * 2.8,
        ph: Math.random() * Math.PI * 2,
        spd: 1.8 + Math.random() * 2.6,
        star: j % 3 === 0
      });
    }

    var time = 0;
    function draw() {
      ctx.clearRect(0, 0, c.W, c.H);
      drawBgScene(ctx, c.W, c.H, time);
      // Leuchtende Disney-Elsa Eis-Aurora-Bänder im oberen Himmel
      ctx.save();
      var g1 = ctx.createLinearGradient(0, 0, c.W, c.H * 0.48);
      g1.addColorStop(0, 'rgba(130, 245, 255, 0)');
      g1.addColorStop(0.3, 'rgba(175, 252, 255, 0.20)');
      g1.addColorStop(0.6, 'rgba(110, 240, 255, 0.16)');
      g1.addColorStop(1, 'rgba(130, 245, 255, 0)');
      ctx.fillStyle = g1;
      ctx.beginPath();
      ctx.moveTo(0, 0);
      for (var x = 0; x <= c.W; x += 28) {
        var wy = c.H * 0.26 + Math.sin(x * 0.012 + time * 0.45) * 30 + Math.cos(x * 0.024 - time * 0.3) * 16;
        ctx.lineTo(x, wy);
      }
      ctx.lineTo(c.W, 0);
      ctx.closePath();
      ctx.fill();
      ctx.restore();

      // Strahlender Frost-Glitzer
      for (var j = 0; j < glitters.length; j++) {
        var gt = glitters[j];
        var tw = 0.2 + 0.8 * (0.5 + 0.5 * Math.sin(time * gt.spd + gt.ph));
        ctx.save();
        ctx.globalAlpha = tw * 0.92;
        ctx.fillStyle = j % 2 === 0 ? '#ffffff' : '#ccffff';
        ctx.shadowColor = '#80f0ff';
        ctx.shadowBlur = 7;
        if (gt.star) {
          var sr = gt.r * 2.2;
          ctx.beginPath();
          ctx.moveTo(gt.x, gt.y - sr); ctx.lineTo(gt.x + sr * 0.24, gt.y - sr * 0.24);
          ctx.lineTo(gt.x + sr, gt.y); ctx.lineTo(gt.x + sr * 0.24, gt.y + sr * 0.24);
          ctx.lineTo(gt.x, gt.y + sr); ctx.lineTo(gt.x - sr * 0.24, gt.y + sr * 0.24);
          ctx.lineTo(gt.x - sr, gt.y); ctx.lineTo(gt.x - sr * 0.24, gt.y - sr * 0.24);
          ctx.closePath();
          ctx.fill();
        } else {
          ctx.beginPath();
          ctx.arc(gt.x, gt.y, gt.r * 0.65, 0, Math.PI * 2);
          ctx.fill();
        }
        ctx.restore();
      }

      // Eiskristalle & Diamant-Schnee
      for (var i = 0; i < flakes.length; i++) {
        var f = flakes[i];
        var sx = f.x + Math.sin(time * 0.8 + f.ph) * f.sway;
        ctx.save();
        ctx.globalAlpha = f.op;
        if (f.crystal) {
          ctx.translate(sx, f.y);
          ctx.rotate(f.rot);
          ctx.drawImage(f.sp, -f.r, -f.r, f.r * 2, f.r * 2);
        } else {
          ctx.fillStyle = f.cyan ? 'rgba(204, 255, 255, .98)' : 'rgba(255, 255, 255, .98)';
          ctx.shadowColor = 'rgba(130, 242, 255, .95)';
          ctx.shadowBlur = f.r * 2.8;
          ctx.beginPath();
          ctx.arc(sx, f.y, f.r, 0, Math.PI * 2);
          ctx.fill();
        }
        ctx.restore();
      }
      // Abdruck & Schneemann zuletzt zeichnen, damit keine Schneeflocke sie verdeckt
      drawWinterHorizon(ctx, c.W, c.H);
    }

    function step(dt) {
      time += dt;
      for (var i = 0; i < flakes.length; i++) {
        var f = flakes[i];
        f.y += f.vy * dt;
        f.x += f.vx * dt;
        f.rot += f.vrot * dt;
        if (f.y > c.H + f.r + 14) { f.y = -f.r - 14; f.x = Math.random() * c.W; }
        if (f.x < -30) f.x = c.W + 30;
        if (f.x > c.W + 30) f.x = -30;
      }
      draw();
    }

    loop(step, draw);
    var rt;
    window.addEventListener('resize', function () { clearTimeout(rt); rt = setTimeout(function () { c.resize(); draw(); }, 150); });
  }

  /* ══ 2) Valentinstag (v2): viel leuchtendes Pink, reichlich organisch aufsteigende Herzen & liebevoller Kitsch ══ */
  function startValentine(canvas) {
    var c = setupCanvas(canvas);
    if (!c) return;
    var ctx = c.ctx;
    var mobile = Math.min(c.W, c.H) < 600;

    function drawHeartPath(g, s) {
      g.beginPath();
      g.moveTo(0, s * 0.30);
      g.bezierCurveTo(-s * 0.05, -s * 0.34, -s * 0.96, -s * 0.40, -s * 0.96, s * 0.22);
      g.bezierCurveTo(-s * 0.96, s * 0.70, -s * 0.28, s * 1.0, 0, s * 1.20);
      g.bezierCurveTo(s * 0.28, s * 1.0, s * 0.96, s * 0.70, s * 0.96, s * 0.22);
      g.bezierCurveTo(s * 0.96, -s * 0.40, s * 0.05, -s * 0.34, 0, s * 0.30);
      g.closePath();
    }

    function heartSprite(c1, c2, stroke, glow) {
      return sprite(function (g, r) {
        g.translate(0, -r * 0.14);
        g.shadowColor = glow;
        g.shadowBlur = r * 0.55;
        drawHeartPath(g, r * 0.74);
        if (c1) {
          var grd = g.createLinearGradient(0, -r * 0.5, 0, r * 0.9);
          grd.addColorStop(0, c1);
          grd.addColorStop(1, c2);
          g.fillStyle = grd;
          g.fill();
        }
        if (stroke) { g.strokeStyle = stroke; g.lineWidth = Math.max(0.95, r * 0.085); g.stroke(); }
        // Süßer Glanzpunkt auf dem Herz
        if (c1) {
          g.shadowBlur = 0;
          g.fillStyle = 'rgba(255, 255, 255, .48)';
          g.beginPath();
          g.ellipse(-r * 0.28, r * 0.08, r * 0.14, r * 0.08, -0.5, 0, Math.PI * 2);
          g.fill();
        }
      }, 20);
    }

    var heartSprites = [
      heartSprite('rgba(255, 195, 236, .92)', 'rgba(255, 65, 170, .82)', 'rgba(255, 235, 248, .98)', 'rgba(255, 70, 175, .95)'),
      heartSprite('rgba(255, 240, 252, .92)', 'rgba(255, 130, 212, .78)', 'rgba(255, 255, 255, .98)', 'rgba(255, 145, 220, .95)'),
      heartSprite('rgba(255, 235, 200, .88)', 'rgba(255, 165, 205, .76)', 'rgba(255, 246, 225, .96)', 'rgba(255, 195, 155, .92)'),
      heartSprite('rgba(255, 110, 195, .72)', 'rgba(235, 20, 135, .68)', 'rgba(255, 215, 242, .95)', 'rgba(255, 50, 160, .9)'),
      heartSprite(null, null, 'rgba(255, 225, 245, .92)', 'rgba(255, 130, 210, .9)')
    ];

    var hearts = [];
    var nHearts = mobile ? 54 : 86;
    for (var i = 0; i < nHearts; i++) {
      var big = i < (mobile ? 12 : 20);
      hearts.push({
        x: Math.random() * c.W,
        y: Math.random() * c.H,
        r: big ? (10 + Math.random() * 7.5) : (4.8 + Math.random() * 6.2),
        vy: big ? (16 + Math.random() * 14) : (20 + Math.random() * 24),
        sway: 10 + Math.random() * 22,
        swaySpd: 0.75 + Math.random() * 0.9,
        ph: Math.random() * Math.PI * 2,
        tilt: (Math.random() - 0.5) * 0.48,
        op: big ? (0.62 + Math.random() * 0.30) : (0.50 + Math.random() * 0.42),
        sp: heartSprites[i % heartSprites.length]
      });
    }

    var sparkles = [];
    var nSp = mobile ? 44 : 74;
    for (var j = 0; j < nSp; j++) {
      sparkles.push({
        x: Math.random() * c.W,
        y: Math.random() * c.H,
        r: 1.0 + Math.random() * 2.1,
        vy: 8 + Math.random() * 13,
        ph: Math.random() * Math.PI * 2,
        spd: 1.8 + Math.random() * 2.6,
        col: j % 3 === 0 ? '#ffe8c2' : (j % 3 === 1 ? '#ffd6f5' : '#ffffff'),
        star: j % 3 === 0
      });
    }

    var bokeh = [];
    for (var b = 0; b < (mobile ? 8 : 14); b++) {
      bokeh.push({
        x: Math.random() * c.W,
        y: Math.random() * c.H,
        r: 22 + Math.random() * 38,
        ph: Math.random() * Math.PI * 2,
        col: b % 2 === 0 ? 'rgba(255, 195, 238, 0.14)' : 'rgba(255, 230, 200, 0.12)'
      });
    }

    var time = 0;
    function draw() {
      ctx.clearRect(0, 0, c.W, c.H);
      drawBgScene(ctx, c.W, c.H, time);
      for (var b = 0; b < 0; b++) { /* Runde 3: runde Bokeh-Flecken durch Herz-Lichtreflexe im Hintergrund ersetzt */
        var bk = bokeh[b];
        var bx = bk.x + Math.sin(time * 0.35 + bk.ph) * 14;
        var by = bk.y + Math.cos(time * 0.28 + bk.ph) * 10;
        var grd = ctx.createRadialGradient(bx, by, 0, bx, by, bk.r);
        grd.addColorStop(0, bk.col);
        grd.addColorStop(1, 'rgba(255, 160, 220, 0)');
        ctx.fillStyle = grd;
        ctx.beginPath();
        ctx.arc(bx, by, bk.r, 0, Math.PI * 2);
        ctx.fill();
      }

      for (var j = 0; j < sparkles.length; j++) {
        var sp = sparkles[j];
        var tw = 0.25 + 0.75 * (0.5 + 0.5 * Math.sin(time * sp.spd + sp.ph));
        ctx.save();
        ctx.globalAlpha = tw * 0.9;
        ctx.fillStyle = sp.col;
        ctx.shadowColor = sp.col;
        ctx.shadowBlur = 6;
        if (sp.star) {
          var sr = sp.r * 2.3;
          ctx.beginPath();
          ctx.moveTo(sp.x, sp.y - sr); ctx.lineTo(sp.x + sr * 0.25, sp.y - sr * 0.25);
          ctx.lineTo(sp.x + sr, sp.y); ctx.lineTo(sp.x + sr * 0.25, sp.y + sr * 0.25);
          ctx.lineTo(sp.x, sp.y + sr); ctx.lineTo(sp.x - sr * 0.25, sp.y + sr * 0.25);
          ctx.lineTo(sp.x - sr, sp.y); ctx.lineTo(sp.x - sr * 0.25, sp.y - sr * 0.25);
          ctx.closePath();
          ctx.fill();
        } else {
          ctx.beginPath();
          ctx.arc(sp.x, sp.y, sp.r, 0, Math.PI * 2);
          ctx.fill();
        }
        ctx.restore();
      }

      for (var i = 0; i < hearts.length; i++) {
        var h = hearts[i];
        var hx = h.x + Math.sin(time * h.swaySpd + h.ph) * h.sway;
        var pulse = 1 + Math.sin(time * 2.2 + h.ph) * 0.06;
        var edgeFade = Math.min(1, h.y / 70, (c.H - h.y) / 50);
        ctx.save();
        ctx.globalAlpha = Math.max(0.08, h.op * edgeFade);
        ctx.translate(hx, h.y);
        ctx.rotate(h.tilt + Math.sin(time * 1.3 + h.ph) * 0.16);
        ctx.scale(pulse, pulse);
        ctx.drawImage(h.sp, -h.r, -h.r, h.r * 2, h.r * 2);
        ctx.restore();
      }
    }

    function step(dt) {
      time += dt;
      for (var i = 0; i < hearts.length; i++) {
        var h = hearts[i];
        h.y -= h.vy * dt;
        if (h.y < -h.r - 16) { h.y = c.H + h.r + 16; h.x = Math.random() * c.W; }
      }
      for (var j = 0; j < sparkles.length; j++) {
        var sp = sparkles[j];
        sp.y -= sp.vy * dt;
        if (sp.y < -10) { sp.y = c.H + 10; sp.x = Math.random() * c.W; }
      }
      draw();
    }

    loop(step, draw);
    var rt;
    window.addEventListener('resize', function () { clearTimeout(rt); rt = setTimeout(function () { c.resize(); draw(); }, 150); });
  }

  /* ══ 3) Ostern / Frühling (v2): blühende Frühlingsblüten, Sonnenstrahlen & lebendiger Frühlingszauber ══ */
  function startEaster(canvas) {
    var c = setupCanvas(canvas);
    if (!c) return;
    var ctx = c.ctx;
    var mobile = Math.min(c.W, c.H) < 600;

    function blossomSprite(petalCol, centerCol, glow) {
      return sprite(function (g, r) {
        g.shadowColor = glow;
        g.shadowBlur = r * 0.35;
        for (var k = 0; k < 5; k++) {
          g.save();
          g.rotate((Math.PI * 2 / 5) * k);
          g.fillStyle = petalCol;
          g.beginPath();
          g.ellipse(0, -r * 0.48, r * 0.28, r * 0.44, 0, 0, Math.PI * 2);
          g.fill();
          g.restore();
        }
        g.fillStyle = centerCol;
        g.beginPath();
        g.arc(0, 0, r * 0.24, 0, Math.PI * 2);
        g.fill();
      }, 15);
    }

    function petalSprite(c1, c2) {
      return sprite(function (g, r) {
        var grd = g.createLinearGradient(0, -r, 0, r);
        grd.addColorStop(0, c1);
        grd.addColorStop(1, c2);
        g.fillStyle = grd;
        g.beginPath();
        g.moveTo(0, r * 0.85);
        g.bezierCurveTo(-r * 0.65, r * 0.4, -r * 0.68, -r * 0.45, -r * 0.2, -r * 0.85);
        g.lineTo(0, -r * 0.62);
        g.lineTo(r * 0.2, -r * 0.85);
        g.bezierCurveTo(r * 0.68, -r * 0.45, r * 0.65, r * 0.4, 0, r * 0.85);
        g.closePath();
        g.fill();
      }, 14);
    }

    var sprites = [
      blossomSprite('rgba(255, 224, 242, .95)', '#ffe066', 'rgba(255, 195, 232, .75)'),
      blossomSprite('rgba(255, 244, 150, .95)', '#ff85c8', 'rgba(255, 232, 110, .75)'),
      blossomSprite('rgba(255, 255, 255, .95)', '#ffd43b', 'rgba(255, 245, 180, .75)'),
      petalSprite('rgba(255, 220, 242, .95)', 'rgba(255, 148, 208, .85)'),
      petalSprite('rgba(255, 248, 175, .95)', 'rgba(255, 215, 85, .82)')
    ];

    var items = [];
    var nItems = mobile ? 36 : 60;
    for (var i = 0; i < nItems; i++) {
      var isFlower = i < (mobile ? 14 : 24);
      items.push({
        x: Math.random() * c.W,
        y: Math.random() * (c.H - 60),
        r: isFlower ? (6.5 + Math.random() * 5.5) : (5.5 + Math.random() * 5.5),
        vy: 14 + Math.random() * 18,
        vx: 8 + Math.random() * 14,
        sway: 12 + Math.random() * 20,
        ph: Math.random() * Math.PI * 2,
        rot: Math.random() * Math.PI * 2,
        vrot: (Math.random() - 0.5) * 1.1,
        flutPh: Math.random() * Math.PI * 2,
        flutSpd: 1.3 + Math.random() * 1.5,
        op: 0.65 + Math.random() * 0.32,
        flower: isFlower,
        sp: isFlower ? sprites[i % 3] : sprites[3 + (i % 2)]
      });
    }

    var motes = [];
    var nMotes = mobile ? 32 : 54;
    for (var j = 0; j < nMotes; j++) {
      motes.push({
        x: Math.random() * c.W,
        y: Math.random() * c.H,
        r: 1.2 + Math.random() * 2.2,
        ph: Math.random() * Math.PI * 2,
        spd: 1.5 + Math.random() * 2.2,
        col: j % 3 === 0 ? '#fff49e' : (j % 3 === 1 ? '#ffffff' : '#ffd4ee')
      });
    }

    // Frühlings-Vögelchen im Hintergrund: zarte Silhouetten mit sanftem Flügelschlag, gleiten gemächlich durch den oberen Himmel
    var birds = [];
    var birdCols = ['rgba(214,146,28,.82)', 'rgba(236,170,52,.80)', 'rgba(255,250,232,.92)', 'rgba(222,156,40,.80)'];
    var nBirds = mobile ? 3 : 4;
    for (var bi = 0; bi < nBirds; bi++) {
      birds.push({
        dir: bi % 2 ? -1 : 1,
        x: Math.random() * c.W,
        yf: 0.07 + bi * 0.075 + Math.random() * 0.03,   // Anteil der Höhe (oberer Himmel)
        s: (mobile ? 12 : 15) + Math.random() * 4,
        v: (14 + Math.random() * 9) * (bi % 2 ? -1 : 1),
        flap: 5.2 + Math.random() * 1.6,
        ph: Math.random() * 6.28,
        bob: 3 + Math.random() * 3,
        col: birdCols[bi % birdCols.length]
      });
    }
    function drawBird(b, x, y, t) {
      var s = b.s, w = Math.sin(t * b.flap + b.ph);          // -1..1 Flügelschlag
      var tipY = -s * (0.15 + 0.62 * w), midY = -s * (0.05 + 0.22 * w);
      ctx.save();
      ctx.translate(x, y);
      ctx.scale(b.dir, 1);
      ctx.rotate(Math.sin(t * 0.7 + b.ph) * 0.06);
      ctx.strokeStyle = b.col;
      ctx.lineWidth = Math.max(1.6, s * 0.17);
      ctx.lineCap = 'round';
      ctx.lineJoin = 'round';
      // zwei geschwungene Flügel
      ctx.beginPath();
      ctx.moveTo(-s * 1.35, tipY);
      ctx.quadraticCurveTo(-s * 0.62, midY - s * 0.12, 0, s * 0.05);
      ctx.quadraticCurveTo(s * 0.62, midY - s * 0.12, s * 1.35, tipY);
      ctx.stroke();
      // kleiner Körper + Schwänzchen
      ctx.fillStyle = b.col;
      ctx.beginPath();
      ctx.ellipse(s * 0.05, s * 0.08, s * 0.34, s * 0.13, -0.1, 0, Math.PI * 2);
      ctx.fill();
      ctx.beginPath();
      ctx.moveTo(-s * 0.22, s * 0.06); ctx.lineTo(-s * 0.62, s * 0.2); ctx.lineTo(-s * 0.2, s * 0.16);
      ctx.closePath();
      ctx.fill();
      ctx.restore();
    }
    function drawBirds(t) {
      for (var i = 0; i < birds.length; i++) {
        var b = birds[i];
        var y = c.H * b.yf + Math.sin(t * 0.9 + b.ph) * b.bob;
        drawBird(b, b.x, y, t);
      }
    }

    var time = 0;
    function draw() {
      ctx.clearRect(0, 0, c.W, c.H);
      drawBgScene(ctx, c.W, c.H, time);
      drawBirds(time);
      // Sanfte goldene Frühlingssonnen-Strahlen von oben links
      ctx.save();
      var sun = ctx.createRadialGradient(c.W * 0.18, -10, 10, c.W * 0.18, -10, c.W * 0.95);
      sun.addColorStop(0, 'rgba(255, 248, 175, 0.28)');
      sun.addColorStop(0.5, 'rgba(255, 234, 125, 0.08)');
      sun.addColorStop(1, 'rgba(255, 234, 125, 0)');
      ctx.fillStyle = sun;
      ctx.fillRect(0, 0, c.W, c.H * 0.65);
      ctx.restore();

      // Sonniger Blütenstaub / Glanzpunkte
      for (var j = 0; j < motes.length; j++) {
        var m = motes[j];
        var tw = 0.25 + 0.75 * (0.5 + 0.5 * Math.sin(time * m.spd + m.ph));
        ctx.save();
        ctx.globalAlpha = tw * 0.88;
        ctx.fillStyle = m.col;
        ctx.shadowColor = m.col;
        ctx.shadowBlur = 6;
        ctx.beginPath();
        ctx.arc(m.x + Math.sin(time * 0.6 + m.ph) * 8, m.y, m.r, 0, Math.PI * 2);
        ctx.fill();
        ctx.restore();
      }

      // Frühlingsblüten & Blütenblätter
      for (var i = 0; i < items.length; i++) {
        var p = items[i];
        var px = p.x + Math.sin(time * 0.85 + p.ph) * p.sway;
        var fx = p.flower ? 1 : (0.48 + 0.52 * Math.abs(Math.cos(time * p.flutSpd + p.flutPh)));
        ctx.save();
        ctx.globalAlpha = p.op;
        ctx.translate(px, p.y);
        ctx.rotate(p.rot);
        ctx.scale(fx, 1);
        ctx.drawImage(p.sp, -p.r, -p.r, p.r * 2, p.r * 2);
        ctx.restore();
      }
    }

    function step(dt) {
      time += dt;
      for (var bi2 = 0; bi2 < birds.length; bi2++) {
        var bd = birds[bi2];
        bd.x += bd.v * dt;
        if (bd.v > 0 && bd.x > c.W + bd.s * 2) bd.x = -bd.s * 2;
        if (bd.v < 0 && bd.x < -bd.s * 2) bd.x = c.W + bd.s * 2;
      }
      for (var i = 0; i < items.length; i++) {
        var p = items[i];
        p.y += p.vy * dt;
        p.x += p.vx * dt;
        p.rot += p.vrot * dt;
        if (p.y > c.H + p.r + 14) { p.y = -p.r - 14; p.x = Math.random() * c.W - 40; }
        if (p.x > c.W + 36) p.x = -36;
      }
      draw();
    }

    loop(step, draw);
    var rt;
    window.addEventListener('resize', function () { clearTimeout(rt); rt = setTimeout(function () { c.resize(); draw(); }, 150); });
  }

  /* ══ 4) Inas Geburtstag (v2 – 10.12.): Girly-Pink Luftballons, glitzerndes Konfetti & Sternen-Party ══ */
  function startBirthday(canvas) {
    var c = setupCanvas(canvas);
    if (!c) return;
    var ctx = c.ctx;
    var mobile = Math.min(c.W, c.H) < 600;

    // Sanft aufsteigende Rosa-/Pastell-Luftballons mit Glanz & feiner Schnur
    var balloonCols = [
      ['#ffb8e8', '#ff47b8'],
      ['#ffe8a3', '#ffb838'],
      ['#e5c2ff', '#b25cff'],
      ['#b8f8ff', '#38d6f5'],
      ['#ffd6ee', '#ff70cc']
    ];
    var balloons = [];
    var nBal = mobile ? 9 : 15;
    for (var b = 0; b < nBal; b++) {
      // Seitenränder leicht bevorzugen, damit Mitte & Gesicht schön luftig bleiben
      var side = (b % 2 === 0) ? (0.04 + Math.random() * 0.24) : (0.72 + Math.random() * 0.24);
      if (b % 4 === 3) side = 0.22 + Math.random() * 0.56;
      balloons.push({
        x: side * c.W,
        y: Math.random() * c.H,
        rx: 12 + Math.random() * 7,
        vy: 16 + Math.random() * 14,
        sway: 10 + Math.random() * 16,
        ph: Math.random() * Math.PI * 2,
        col: balloonCols[b % balloonCols.length],
        op: 0.62 + Math.random() * 0.26
      });
    }

    // Geburtstags-Easter-Egg: Ballon antippen → platzt mit kleinem Pop-Ring + Konfetti-Burst
    var burst = [], pops = [], poppedCount = 0;
    var burstCols = ['#ffe89e', '#ff66cc', '#ffd1f0', '#99f6ff', '#ffffff', '#ffd050', '#e0a8ff', '#ff9ad8'];
    function popBalloon(bl, bx) {
      bl.popped = true;
      bl.respawn = 2.6 + Math.random() * 1.8;
      poppedCount++;
      pops.push({ x: bx, y: bl.y, r: bl.rx, age: 0, col: bl.col[1] });
      var n = 18 + Math.floor(Math.random() * 9);
      for (var k = 0; k < n; k++) {
        var a = Math.random() * Math.PI * 2, sp = 70 + Math.random() * 150;
        burst.push({
          x: bx, y: bl.y,
          vx: Math.cos(a) * sp, vy: Math.sin(a) * sp - 60,
          w: 2.4 + Math.random() * 2.6, h: 4.5 + Math.random() * 3.5,
          rot: Math.random() * Math.PI * 2, vrot: (Math.random() - 0.5) * 9,
          flip: Math.random() * Math.PI * 2, vflip: 5 + Math.random() * 5,
          sway: 4 + Math.random() * 8, ph: Math.random() * Math.PI * 2,
          col: burstCols[k % burstCols.length], age: 0, life: 1.8 + Math.random() * 0.8,
          kind: k % 3
        });
      }
      if (burst.length > 220) burst.splice(0, burst.length - 220);
    }
    function onBirthdayPointer(e) {
      if (state.id !== 'birthday') return;
      if (e.isPrimary === false) return;
      var tg = e.target;
      if (tg && tg.closest && tg.closest('a, button, input, textarea, select, label, [role="button"]')) return;
      var rect = canvas.getBoundingClientRect();
      var px = e.clientX - rect.left, py = e.clientY - rect.top;
      var best = null, bestD = Infinity, bestX = 0;
      for (var b = 0; b < balloons.length; b++) {
        var bl = balloons[b];
        if (bl.popped) continue;
        var bx = bl.x + Math.sin(time * 0.8 + bl.ph) * bl.sway;
        var rx = bl.rx * 1.25, ry = bl.rx * 1.24 * 1.25;
        var dx = (px - bx) / rx, dy = (py - bl.y) / ry;
        var d = dx * dx + dy * dy;
        if (d <= 1 && d < bestD) { best = bl; bestD = d; bestX = bx; }
      }
      if (best) { popBalloon(best, bestX); if (reduceMotion) draw(); }
    }
    window.addEventListener('pointerdown', onBirthdayPointer, { passive: true });

    function drawPops() {
      for (var q = 0; q < pops.length; q++) {
        var pp = pops[q], k = pp.age / 0.38;
        if (k >= 1) continue;
        ctx.save();
        ctx.globalAlpha = (1 - k) * 0.9;
        ctx.strokeStyle = '#ffffff';
        ctx.lineWidth = 2.2 * (1 - k) + 0.4;
        ctx.beginPath();
        ctx.arc(pp.x, pp.y, pp.r * (0.5 + k * 1.3), 0, Math.PI * 2);
        ctx.stroke();
        ctx.globalAlpha = (1 - k) * 0.55;
        ctx.fillStyle = '#ffffff';
        ctx.beginPath();
        ctx.arc(pp.x, pp.y, pp.r * 0.55 * (1 - k), 0, Math.PI * 2);
        ctx.fill();
        ctx.restore();
      }
      for (var i = 0; i < burst.length; i++) {
        var p = burst[i];
        var fade = Math.max(0, Math.min(1, (p.life - p.age) / 0.5));
        ctx.save();
        ctx.globalAlpha = 0.95 * fade;
        ctx.translate(p.x + Math.sin(p.age * 6 + p.ph) * p.sway, p.y);
        ctx.rotate(p.rot);
        ctx.scale(Math.cos(p.flip), 1);
        ctx.fillStyle = p.col;
        if (p.kind === 0) ctx.fillRect(-p.w / 2, -p.h / 2, p.w, p.h);
        else if (p.kind === 1) {
          ctx.beginPath();
          ctx.moveTo(0, -p.h * 0.6); ctx.lineTo(p.w * 0.6, 0); ctx.lineTo(0, p.h * 0.6); ctx.lineTo(-p.w * 0.6, 0);
          ctx.closePath(); ctx.fill();
        } else { ctx.beginPath(); ctx.arc(0, 0, p.w * 0.6, 0, Math.PI * 2); ctx.fill(); }
        ctx.restore();
      }
    }

    function drawBalloon(bl, t) {
      if (bl.popped) return;
      var bx = bl.x + Math.sin(t * 0.8 + bl.ph) * bl.sway;
      var rx = bl.rx, ry = rx * 1.24;
      ctx.save();
      ctx.globalAlpha = bl.op;
      ctx.translate(bx, bl.y);
      ctx.rotate(Math.sin(t * 0.9 + bl.ph) * 0.08);
      // Zarte gewellte Schnur
      ctx.strokeStyle = 'rgba(255, 240, 250, .68)';
      ctx.lineWidth = 1.05;
      ctx.beginPath();
      ctx.moveTo(0, ry + 2);
      ctx.bezierCurveTo(-5, ry + 14, 5, ry + 24, Math.sin(t * 1.6 + bl.ph) * 4, ry + 38);
      ctx.stroke();
      // Ballon-Körper
      var grd = ctx.createRadialGradient(-rx * 0.3, -ry * 0.35, rx * 0.1, 0, 0, ry * 1.15);
      grd.addColorStop(0, '#ffffff');
      grd.addColorStop(0.22, bl.col[0]);
      grd.addColorStop(1, bl.col[1]);
      ctx.fillStyle = grd;
      ctx.shadowColor = bl.col[1];
      ctx.shadowBlur = 10;
      ctx.beginPath();
      ctx.ellipse(0, 0, rx, ry, 0, 0, Math.PI * 2);
      ctx.fill();
      // Kleiner Knoten unten
      ctx.shadowBlur = 0;
      ctx.fillStyle = bl.col[1];
      ctx.beginPath();
      ctx.moveTo(-2.5, ry + 2.5); ctx.lineTo(2.5, ry + 2.5); ctx.lineTo(0, ry - 1); ctx.closePath();
      ctx.fill();
      // Glanzlicht
      ctx.fillStyle = 'rgba(255, 255, 255, .52)';
      ctx.beginPath();
      ctx.ellipse(-rx * 0.34, -ry * 0.34, rx * 0.20, ry * 0.30, -0.35, 0, Math.PI * 2);
      ctx.fill();
      ctx.restore();
    }

    var palette = ['#ffe89e', '#ff66cc', '#ffd1f0', '#99f6ff', '#ffffff', '#ffd050', '#e0a8ff'];
    var confetti = [];
    var nConf = mobile ? 72 : 112;
    for (var i = 0; i < nConf; i++) {
      var kind = i % 3;
      confetti.push({
        x: Math.random() * c.W,
        y: Math.random() * c.H,
        w: kind === 0 ? (2.4 + Math.random() * 2.5) : (2.5 + Math.random() * 2.8),
        h: kind === 0 ? (5.4 + Math.random() * 4.8) : (2.5 + Math.random() * 2.8),
        vy: 18 + Math.random() * 26,
        vx: (Math.random() - 0.5) * 15,
        sway: 9 + Math.random() * 14,
        ph: Math.random() * Math.PI * 2,
        rot: Math.random() * Math.PI * 2,
        vrot: (Math.random() - 0.5) * 2.8,
        flip: Math.random() * Math.PI * 2,
        vflip: 2.4 + Math.random() * 3.4,
        col: palette[i % palette.length],
        kind: kind,
        op: 0.72 + Math.random() * 0.26
      });
    }

    var glints = [];
    var nGlints = mobile ? 32 : 52;
    for (var j = 0; j < nGlints; j++) {
      glints.push({
        x: Math.random() * c.W,
        y: Math.random() * c.H,
        r: 2.8 + Math.random() * 4.6,
        vy: 7 + Math.random() * 11,
        ph: Math.random() * Math.PI * 2,
        spd: 2.2 + Math.random() * 2.4,
        col: j % 3 === 0 ? '#ffe8a3' : (j % 3 === 1 ? '#ffd0f4' : '#ffffff')
      });
    }

    var time = 0;
    function draw() {
      ctx.clearRect(0, 0, c.W, c.H);
      drawBgScene(ctx, c.W, c.H, time);
      // Aufsteigende Pastell-Luftballons hinten
      for (var b = 0; b < balloons.length; b++) drawBalloon(balloons[b], time);

      // Funkelnde Sternen-Glints
      for (var j = 0; j < glints.length; j++) {
        var g = glints[j];
        var tw = 0.22 + 0.78 * (0.5 + 0.5 * Math.sin(time * g.spd + g.ph));
        ctx.save();
        ctx.globalAlpha = tw * 0.95;
        ctx.fillStyle = g.col;
        ctx.shadowColor = g.col;
        ctx.shadowBlur = 8;
        var r = g.r * (0.7 + 0.4 * tw);
        ctx.beginPath();
        ctx.moveTo(g.x, g.y - r); ctx.lineTo(g.x + r * 0.24, g.y - r * 0.24);
        ctx.lineTo(g.x + r, g.y); ctx.lineTo(g.x + r * 0.24, g.y + r * 0.24);
        ctx.lineTo(g.x, g.y + r); ctx.lineTo(g.x - r * 0.24, g.y + r * 0.24);
        ctx.lineTo(g.x - r, g.y); ctx.lineTo(g.x - r * 0.24, g.y - r * 0.24);
        ctx.closePath();
        ctx.fill();
        ctx.restore();
      }

      // Glitzerndes Party-Konfetti
      drawPops();

      for (var i = 0; i < confetti.length; i++) {
        var p = confetti[i];
        var px = p.x + Math.sin(time * 1.1 + p.ph) * p.sway;
        var shimmer = Math.cos(time * p.vflip + p.flip);
        var scaleX = 0.22 + 0.78 * Math.abs(shimmer);
        ctx.save();
        ctx.globalAlpha = p.op * (0.68 + 0.32 * Math.abs(shimmer));
        ctx.translate(px, p.y);
        ctx.rotate(p.rot);
        ctx.scale(scaleX, 1);
        ctx.fillStyle = p.col;
        ctx.shadowColor = p.col;
        ctx.shadowBlur = 6;
        if (p.kind === 0) {
          ctx.fillRect(-p.w / 2, -p.h / 2, p.w, p.h);
        } else if (p.kind === 1) {
          ctx.beginPath();
          ctx.moveTo(0, -p.h); ctx.lineTo(p.w * 0.7, 0);
          ctx.lineTo(0, p.h); ctx.lineTo(-p.w * 0.7, 0);
          ctx.closePath();
          ctx.fill();
        } else {
          ctx.beginPath();
          ctx.arc(0, 0, p.w * 0.62, 0, Math.PI * 2);
          ctx.fill();
        }
        ctx.restore();
      }
    }

    function step(dt) {
      time += dt;
      for (var b = 0; b < balloons.length; b++) {
        var bl = balloons[b];
        if (bl.popped) {
          bl.respawn -= dt;
          if (bl.respawn <= 0) {
            bl.popped = false;
            bl.y = c.H + bl.rx * 2 + 20;
            var sd = Math.random();
            bl.x = (sd < 0.4 ? 0.04 + Math.random() * 0.24 : (sd < 0.8 ? 0.72 + Math.random() * 0.24 : 0.22 + Math.random() * 0.56)) * c.W;
          }
          continue;
        }
        bl.y -= bl.vy * dt;
        if (bl.y < -bl.rx * 2 - 48) { bl.y = c.H + bl.rx * 2 + 20; }
      }
      for (var q = pops.length - 1; q >= 0; q--) { pops[q].age += dt; if (pops[q].age > 0.4) pops.splice(q, 1); }
      for (var u = burst.length - 1; u >= 0; u--) {
        var bp = burst[u];
        bp.age += dt;
        if (bp.age > bp.life || bp.y > c.H + 20) { burst.splice(u, 1); continue; }
        bp.vy += 230 * dt;
        bp.vx *= Math.pow(0.25, dt);
        bp.vy *= Math.pow(0.45, dt) < 1 && bp.vy < 0 ? Math.pow(0.3, dt) : 1;
        bp.x += bp.vx * dt;
        bp.y += bp.vy * dt;
        bp.rot += bp.vrot * dt;
        bp.flip += bp.vflip * dt;
      }
      for (var i = 0; i < confetti.length; i++) {
        var p = confetti[i];
        p.y += p.vy * dt;
        p.x += p.vx * dt;
        p.rot += p.vrot * dt;
        if (p.y > c.H + 14) { p.y = -14; p.x = Math.random() * c.W; }
        if (p.x < -24) p.x = c.W + 24;
        if (p.x > c.W + 24) p.x = -24;
      }
      for (var j = 0; j < glints.length; j++) {
        var g = glints[j];
        g.y -= g.vy * dt;
        if (g.y < -12) { g.y = c.H + 12; g.x = Math.random() * c.W; }
      }
      draw();
    }

    loop(step, draw);
    var rt;
    window.addEventListener('resize', function () { clearTimeout(rt); rt = setTimeout(function () { c.resize(); draw(); }, 150); });
  }

  /* ══ 5) Halloween (v2): Neon-Grün, Lila & Orange + fliegende süße Geister, Fledermäuse & Glühpartikel ══ */
  /* ══ Karneval / Fasching: metallisch glitzerndes Konfetti + Konfetti-Kanone per Tipp ══ */
  function startKarneval(canvas) {
    var c = setupCanvas(canvas);
    if (!c) return;
    var ctx = c.ctx;
    var mobile = Math.min(c.W, c.H) < 600;
    var time = 0;

    // Champagner-Gold, Ina-Pink, Cyan, Rubinrot, Lavendel
    var COLS = [
      { base: '#f2cf7e', hi: '#fff6d8', lo: '#a8761f' },
      { base: '#ff4fc0', hi: '#ffd0f0', lo: '#a8127a' },
      { base: '#4fe3ff', hi: '#dcfbff', lo: '#1287b5' },
      { base: '#f0395a', hi: '#ffc2cd', lo: '#9c1230' },
      { base: '#c3a0ff', hi: '#f1e6ff', lo: '#7444c4' },
      { base: '#ffe3a6', hi: '#fffaf0', lo: '#c49a45' }
    ];

    function mkPiece(i) {
      var depth = Math.random();                 // 0 = fern/klein, 1 = nah/groß
      var sz = (mobile ? 4.2 : 5) + depth * (mobile ? 4.6 : 6);
      return {
        x: Math.random() * c.W,
        y: Math.random() * c.H,
        w: sz * (0.55 + Math.random() * 0.25),
        h: sz * (1.15 + Math.random() * 0.35),
        vy: (mobile ? 16 : 18) + depth * 22 + Math.random() * 6,
        vx: (Math.random() - 0.5) * 8,
        sway: 8 + Math.random() * 16,
        swf: 0.5 + Math.random() * 0.7,
        rot: Math.random() * Math.PI * 2,
        vrot: (Math.random() - 0.5) * 1.6,
        flip: Math.random() * Math.PI * 2,
        vflip: (2.2 + Math.random() * 3.2) * (Math.random() < 0.5 ? -1 : 1),
        ph: Math.random() * Math.PI * 2,
        kind: i % 3,                              // 0 Rechteck, 1 Raute, 2 Kreis
        col: COLS[i % COLS.length],
        op: 0.62 + depth * 0.34
      };
    }
    var confetti = [];
    var N = mobile ? 46 : 96;
    for (var i = 0; i < N; i++) confetti.push(mkPiece(i));

    // Zeichnet ein Konfetti-Stück mit 3D-Taumeln (Flip) + metallischem Glanz
    function drawPiece(p, x, y, alpha) {
      var fx = Math.cos(p.flip), fy = Math.cos(p.flip * 0.5 + p.ph);
      var sx = Math.abs(fx) < 0.08 ? (fx < 0 ? -0.08 : 0.08) : fx;
      ctx.save();
      ctx.globalAlpha = alpha;
      ctx.translate(x, y);
      ctx.rotate(p.rot);
      ctx.scale(sx, 0.72 + 0.28 * Math.abs(fy));
      var col = fx < 0 ? p.col.lo : p.col.base;   // Rückseite etwas dunkler → metallischer Eindruck
      ctx.fillStyle = col;
      var w = p.w, h = p.h;
      if (p.kind === 0) {
        ctx.fillRect(-w / 2, -h / 2, w, h);
      } else if (p.kind === 1) {
        ctx.beginPath();
        ctx.moveTo(0, -h * 0.58); ctx.lineTo(w * 0.62, 0); ctx.lineTo(0, h * 0.58); ctx.lineTo(-w * 0.62, 0);
        ctx.closePath(); ctx.fill();
      } else {
        ctx.beginPath(); ctx.ellipse(0, 0, w * 0.62, w * 0.62, 0, 0, Math.PI * 2); ctx.fill();
      }
      // Glanzstreifen, wenn die Vorderseite zum Licht zeigt
      var glint = Math.max(0, fx) * Math.max(0, fy);
      if (glint > 0.35) {
        ctx.globalAlpha = alpha * (glint - 0.35) * 1.35;
        ctx.fillStyle = p.col.hi;
        if (p.kind === 2) { ctx.beginPath(); ctx.arc(-w * 0.18, -w * 0.18, w * 0.24, 0, Math.PI * 2); ctx.fill(); }
        else ctx.fillRect(-w * 0.32, -h * 0.42, w * 0.22, h * 0.84);
      }
      ctx.restore();
    }

    /* ── Easter Egg: Tipp auf freie Fläche → Konfetti-Kanone ── */
    var shots = [], ribbons = [], flashes = [];
    var SHOT_COLS = COLS;
    function fireCannon(x, y) {
      var n = mobile ? 42 : 64;
      for (var k = 0; k < n; k++) {
        var a = -Math.PI / 2 + (Math.random() - 0.5) * Math.PI * 1.15;
        var sp = (mobile ? 230 : 300) * (0.45 + Math.random() * 0.75);
        var sz = (mobile ? 4.5 : 5.5) + Math.random() * 4.5;
        shots.push({
          x: x, y: y,
          vx: Math.cos(a) * sp, vy: Math.sin(a) * sp - 40,
          w: sz * 0.62, h: sz * 1.25,
          rot: Math.random() * Math.PI * 2, vrot: (Math.random() - 0.5) * 10,
          flip: Math.random() * Math.PI * 2, vflip: (5 + Math.random() * 7) * (Math.random() < 0.5 ? -1 : 1),
          ph: Math.random() * Math.PI * 2,
          kind: k % 3, col: SHOT_COLS[(k + Math.floor(Math.random() * 3)) % SHOT_COLS.length],
          age: 0, life: 2.2 + Math.random() * 0.9
        });
      }
      var nr = mobile ? 5 : 7;
      var rcols = ['#f2cf7e', '#ff4fc0', '#4fe3ff', '#c3a0ff', '#f0395a'];
      for (var r = 0; r < nr; r++) {
        var ra = -Math.PI / 2 + (Math.random() - 0.5) * Math.PI * 0.9;
        var rsp = (mobile ? 260 : 330) * (0.55 + Math.random() * 0.5);
        ribbons.push({
          x: x, y: y, vx: Math.cos(ra) * rsp, vy: Math.sin(ra) * rsp - 60,
          rot: Math.random() * Math.PI * 2, vrot: (Math.random() - 0.5) * 5,
          len: (mobile ? 26 : 32) + Math.random() * 16,
          curl: 3.2 + Math.random() * 1.4,
          dir: Math.random() < 0.5 ? -1 : 1,
          col: rcols[r % rcols.length],
          age: 0, life: 2.6 + Math.random() * 0.8,
          ph: Math.random() * Math.PI * 2
        });
      }
      flashes.push({ x: x, y: y, age: 0 });
      if (shots.length > 260) shots.splice(0, shots.length - 260);
      if (ribbons.length > 28) ribbons.splice(0, ribbons.length - 28);
      if (flashes.length > 6) flashes.shift();
    }
    function onKarnevalTap(e) {
      if (state.id !== 'karneval' || reduceMotion) return;
      if (e.isPrimary === false) return;
      var tg = e.target;
      if (tg && tg.nodeType !== 1) tg = tg.parentElement;
      if (tg && tg.closest && tg.closest('a, button, input, textarea, select, label, summary, [role="button"], [role="link"], [onclick], .link-card, .btn, .social-link, .social-links, .lang-switch, .language-switch')) return;
      var rect = canvas.getBoundingClientRect();
      fireCannon(e.clientX - rect.left, e.clientY - rect.top);
    }
    window.addEventListener('pointerdown', onKarnevalTap, { passive: true });

    function drawRibbon(rb, alpha) {
      // kleine geringelte Luftschlange: kurzes Band, das in einen Ringel ausläuft
      ctx.save();
      ctx.globalAlpha = alpha;
      ctx.translate(rb.x, rb.y);
      ctx.rotate(rb.rot);
      var L = rb.len, segs = 30;
      var sway = Math.sin(rb.age * 7 + rb.ph) * 0.22;
      var endY = -L * 0.5, R0 = L * 0.2;
      var ccx = rb.dir * R0, ccy = endY;
      ctx.beginPath();
      ctx.moveTo(0, 0);
      ctx.quadraticCurveTo(rb.dir * L * 0.1, endY * 0.5, 0, endY);
      for (var s2 = 1; s2 <= segs; s2++) {
        var v2 = s2 / segs;
        var ang2 = Math.PI - rb.dir * v2 * rb.curl * Math.PI + sway;
        var rr2 = R0 * (1 - v2 * 0.72);
        ctx.lineTo(ccx + Math.cos(ang2) * rr2, ccy + Math.sin(ang2) * rr2);
      }
      ctx.lineCap = 'round';
      ctx.lineJoin = 'round';
      ctx.strokeStyle = 'rgba(20,4,34,.35)';
      ctx.lineWidth = 4.2;
      ctx.stroke();
      ctx.strokeStyle = rb.col;
      ctx.lineWidth = 3;
      ctx.stroke();
      ctx.strokeStyle = 'rgba(255,255,255,.5)';
      ctx.lineWidth = 0.9;
      ctx.stroke();
      ctx.restore();
    }

    /* ── Karneval: knackiger, lebendiger Funkelrand um Inas Profilbild (statt verschwommenem Lichtring) ── */
    var portrait = null;
    function portraitCircle() {
      if (!portrait || !portrait.isConnected) portrait = document.querySelector('#home img.profile-img');
      if (!portrait) return null;
      var r = portrait.getBoundingClientRect();
      if (r.width < 20) return null;
      var cv = canvas.getBoundingClientRect();
      return { x: r.left - cv.left + r.width / 2, y: r.top - cv.top + r.height / 2, r: r.width / 2 };
    }
    var PRISM = ['#fff1c4', '#f2cf7e', '#ff4fc0', '#ff8fd8', '#5cecff', '#b8f6ff', '#f0395a', '#ff7a90', '#c3a0ff'];
    function prismColor(u) {
      u = u - Math.floor(u);
      var n = PRISM.length, fpos = u * n, i = Math.floor(fpos), t = fpos - i;
      var a = PRISM[i % n], b = PRISM[(i + 1) % n];
      function h(c, k) { return parseInt(c.substr(1 + k * 2, 2), 16); }
      var rr = Math.round(h(a, 0) + (h(b, 0) - h(a, 0)) * t), gg = Math.round(h(a, 1) + (h(b, 1) - h(a, 1)) * t), bb = Math.round(h(a, 2) + (h(b, 2) - h(a, 2)) * t);
      return 'rgb(' + rr + ',' + gg + ',' + bb + ')';
    }
    function drawPrismRim(pc) {
      var R = pc.r + 2.2, segs = mobile ? 60 : 90;
      var rot = reduceMotion ? 0.08 : time * 0.11;          // langsame, elegante Drehung
      ctx.save();
      ctx.lineCap = 'butt';
      // feine dunkle Kontur direkt außen, damit der Prisma-Rand auf jedem Hintergrund gestochen scharf steht
      ctx.strokeStyle = 'rgba(14, 3, 26, .55)';
      ctx.lineWidth = 4.2;
      ctx.beginPath(); ctx.arc(pc.x, pc.y, R, 0, Math.PI * 2); ctx.stroke();
      ctx.lineWidth = 2.4;
      for (var i = 0; i < segs; i++) {
        var a0 = (i / segs) * Math.PI * 2, a1 = ((i + 1.08) / segs) * Math.PI * 2;
        ctx.strokeStyle = prismColor(i / segs + rot);
        ctx.beginPath(); ctx.arc(pc.x, pc.y, R, a0, a1); ctx.stroke();
      }
      // wandernde Glanzlichter auf dem Metallrand
      var shineN = 3;
      for (var sN = 0; sN < shineN; sN++) {
        var sa = (reduceMotion ? 0.6 : time * 0.9) + sN * (Math.PI * 2 / shineN);
        var span = 0.22;
        ctx.strokeStyle = 'rgba(255,255,255,.92)';
        ctx.lineWidth = 1.3;
        ctx.beginPath(); ctx.arc(pc.x, pc.y, R - 0.2, sa - span, sa + span); ctx.stroke();
      }
      // hauchfeine weiße Innenlinie zwischen Bildrand und Prisma
      ctx.strokeStyle = 'rgba(255,255,255,.5)';
      ctx.lineWidth = 0.6;
      ctx.beginPath(); ctx.arc(pc.x, pc.y, pc.r + 0.5, 0, Math.PI * 2); ctx.stroke();
      ctx.restore();
    }

    var SPARK_COLS = ['#fff4cf', '#ffffff', '#ffd0f0', '#bff6ff', '#ffc2cd', '#e6d4ff', '#f2cf7e'];
    var rimSparks = [], rimTrails = [];
    var nSparks = mobile ? 18 : 28;
    for (var rs = 0; rs < nSparks; rs++) {
      rimSparks.push({
        a: (rs / nSparks) * Math.PI * 2 + Math.random() * 0.2,
        va: (0.16 + Math.random() * 0.14) * (rs % 5 === 0 ? -1 : 1),
        d: 7 + Math.random() * 13,                         // Abstand außerhalb des Prisma-Rands
        bob: 1.5 + Math.random() * 2.5, bobf: 0.8 + Math.random() * 0.9,
        size: (mobile ? 3.6 : 4.2) + Math.random() * (mobile ? 3.0 : 3.8),
        tw: Math.random() * Math.PI * 2, twf: 2.2 + Math.random() * 2.6,
        rot: Math.random() * Math.PI,
        kind: rs % 4,                                      // 0/3 Glitzerstern, 1 Konfetti-Fleck, 2 Schimmer-Burst
        col: SPARK_COLS[rs % SPARK_COLS.length],
        drift: 0, driftLife: 0
      });
    }
    function star4Path(r) {
      ctx.beginPath();
      for (var k = 0; k < 8; k++) {
        var rr = k % 2 ? r * 0.3 : r, an = k * Math.PI / 4 - Math.PI / 2;
        var px = Math.cos(an) * rr, py = Math.sin(an) * rr;
        if (k) ctx.lineTo(px, py); else ctx.moveTo(px, py);
      }
      ctx.closePath();
    }
    function drawRimSparkles(pc) {
      var base = pc.r + 3.6;
      // kleine Funkelspuren, die sanft nach außen wegdriften
      for (var t = 0; t < rimTrails.length; t++) {
        var tr = rimTrails[t], tl = 1 - tr.age / tr.life;
        if (tl <= 0) continue;
        ctx.save();
        ctx.globalAlpha = tl * 0.85;
        ctx.translate(tr.x, tr.y);
        ctx.rotate(tr.rot);
        ctx.fillStyle = tr.col;
        star4Path(tr.size * (0.4 + 0.6 * tl));
        ctx.fill();
        ctx.restore();
      }
      for (var i = 0; i < rimSparks.length; i++) {
        var sp = rimSparks[i];
        var twk = reduceMotion ? 0.85 : 0.5 + 0.5 * Math.sin(time * sp.twf + sp.tw);
        var dd = base + sp.d + (reduceMotion ? 0 : Math.sin(time * sp.bobf + sp.tw) * sp.bob) + sp.drift;
        // nie über Inas Gesicht: Mindestabstand außerhalb des Bildrands
        if (dd < pc.r + 5) dd = pc.r + 5;
        var x = pc.x + Math.cos(sp.a) * dd, y = pc.y + Math.sin(sp.a) * dd;
        var sz = sp.size * (0.55 + 0.45 * twk);
        ctx.save();
        ctx.globalAlpha = 0.35 + 0.65 * twk;
        ctx.translate(x, y);
        ctx.rotate(sp.rot + (reduceMotion ? 0 : time * 0.6));
        if (sp.kind === 1) {
          // knackiger Konfetti-Fleck mit hellem Glanzstreifen
          ctx.fillStyle = sp.col;
          ctx.fillRect(-sz * 0.42, -sz * 0.72, sz * 0.84, sz * 1.44);
          ctx.fillStyle = 'rgba(255,255,255,.75)';
          ctx.fillRect(-sz * 0.26, -sz * 0.6, sz * 0.16, sz * 1.2);
        } else if (sp.kind === 2) {
          // winziger glänzender Schimmer-Burst: heller Kern + feine Strahlen
          ctx.strokeStyle = sp.col;
          ctx.lineWidth = 0.9;
          ctx.lineCap = 'round';
          for (var q = 0; q < 8; q++) {
            var an = q * Math.PI / 4, l0 = sz * 0.45, l1 = sz * (q % 2 ? 1.05 : 1.6);
            ctx.beginPath(); ctx.moveTo(Math.cos(an) * l0, Math.sin(an) * l0); ctx.lineTo(Math.cos(an) * l1, Math.sin(an) * l1); ctx.stroke();
          }
          ctx.fillStyle = '#ffffff';
          ctx.beginPath(); ctx.arc(0, 0, sz * 0.36, 0, Math.PI * 2); ctx.fill();
        } else {
          // 4-zackiger Glitzerstern mit weißem Kern
          ctx.fillStyle = sp.col;
          star4Path(sz * 1.35);
          ctx.fill();
          ctx.fillStyle = 'rgba(255,255,255,.95)';
          ctx.beginPath(); ctx.arc(0, 0, sz * 0.26, 0, Math.PI * 2); ctx.fill();
        }
        ctx.restore();
        sp._x = x; sp._y = y; sp._sz = sz;
      }
    }
    var trailTimer = 0;
    function stepRim(dt) {
      for (var i = 0; i < rimSparks.length; i++) {
        var sp = rimSparks[i];
        sp.a += sp.va * dt;
        if (sp.driftLife > 0) {
          sp.driftLife -= dt;
          sp.drift += 14 * dt;
          if (sp.driftLife <= 0) sp.drift = 0;
        }
      }
      trailTimer -= dt;
      if (trailTimer <= 0) {
        trailTimer = 0.16 + Math.random() * 0.14;
        var src = rimSparks[Math.floor(Math.random() * rimSparks.length)];
        if (src && src._x !== undefined) {
          rimTrails.push({ x: src._x, y: src._y, vx: (src._x - lastPc.x) * 0.22, vy: (src._y - lastPc.y) * 0.22, size: src._sz, rot: src.rot, col: src.col, age: 0, life: 0.9 + Math.random() * 0.5 });
          if (src.driftLife <= 0 && Math.random() < 0.35) { src.driftLife = 1.2; src.drift = 0; }
        }
        if (rimTrails.length > 26) rimTrails.splice(0, rimTrails.length - 26);
      }
      for (var t = rimTrails.length - 1; t >= 0; t--) {
        var tr = rimTrails[t];
        tr.age += dt;
        if (tr.age >= tr.life) { rimTrails.splice(t, 1); continue; }
        tr.x += tr.vx * dt; tr.y += tr.vy * dt;
        tr.rot += 1.5 * dt;
      }
    }
    var lastPc = { x: 0, y: 0 };
    function drawRim() {
      var pc = portraitCircle();
      if (!pc) return;
      lastPc = pc;
      drawPrismRim(pc);
      drawRimSparkles(pc);
    }

    function draw() {
      ctx.clearRect(0, 0, c.W, c.H);
      for (var i = 0; i < confetti.length; i++) {
        var p = confetti[i];
        var x = p.x + Math.sin(time * p.swf + p.ph) * p.sway;
        drawPiece(p, x, p.y, p.op);
      }
      drawRim();
      for (var q = 0; q < flashes.length; q++) {
        var fl = flashes[q], kk = fl.age / 0.45;
        if (kk >= 1) continue;
        ctx.save();
        ctx.globalAlpha = (1 - kk) * 0.75;
        ctx.strokeStyle = '#fff1cf';
        ctx.lineWidth = 2.4 * (1 - kk) + 0.4;
        ctx.beginPath(); ctx.arc(fl.x, fl.y, 6 + kk * 34, 0, Math.PI * 2); ctx.stroke();
        ctx.globalAlpha = (1 - kk) * 0.35;
        ctx.fillStyle = '#ffd6f2';
        ctx.beginPath(); ctx.arc(fl.x, fl.y, 16 * (1 - kk), 0, Math.PI * 2); ctx.fill();
        ctx.restore();
      }
      for (var b = 0; b < ribbons.length; b++) {
        var rb = ribbons[b];
        drawRibbon(rb, Math.max(0, Math.min(1, (rb.life - rb.age) / 0.7)));
      }
      for (var u = 0; u < shots.length; u++) {
        var sp = shots[u];
        drawPiece(sp, sp.x, sp.y, 0.96 * Math.max(0, Math.min(1, (sp.life - sp.age) / 0.6)));
      }
    }

    function step(dt) {
      time += dt;
      for (var i = 0; i < confetti.length; i++) {
        var p = confetti[i];
        p.y += p.vy * dt;
        p.x += p.vx * dt;
        p.rot += p.vrot * dt;
        p.flip += p.vflip * dt;
        if (p.y > c.H + 16) { p.y = -16; p.x = Math.random() * c.W; }
        if (p.x < -24) p.x = c.W + 24;
        if (p.x > c.W + 24) p.x = -24;
      }
      for (var u = shots.length - 1; u >= 0; u--) {
        var s = shots[u];
        s.age += dt;
        if (s.age > s.life || s.y > c.H + 24) { shots.splice(u, 1); continue; }
        s.vy += 330 * dt;                                   // Schwerkraft
        var drag = Math.pow(0.22, dt);                       // Luftwiderstand → sanftes Flattern
        s.vx *= drag;
        if (s.vy > 0) s.vy *= Math.pow(0.5, dt);
        s.x += (s.vx + Math.sin(s.age * 6 + s.ph) * 22) * dt;
        s.y += s.vy * dt;
        s.rot += s.vrot * dt;
        s.flip += s.vflip * dt;
      }
      for (var b = ribbons.length - 1; b >= 0; b--) {
        var rb = ribbons[b];
        rb.age += dt;
        if (rb.age > rb.life || rb.y > c.H + 40) { ribbons.splice(b, 1); continue; }
        rb.vy += 260 * dt;
        rb.vx *= Math.pow(0.25, dt);
        if (rb.vy > 0) rb.vy *= Math.pow(0.42, dt);
        rb.x += rb.vx * dt;
        rb.y += rb.vy * dt;
        rb.rot += rb.vrot * dt;
      }
      for (var q = flashes.length - 1; q >= 0; q--) { flashes[q].age += dt; if (flashes[q].age > 0.45) flashes.splice(q, 1); }
      stepRim(dt);
      draw();
    }

    if (reduceMotion) {
      // ruhende, statische Konfetti-Akzente
      for (var m = 0; m < confetti.length; m++) { confetti[m].flip = 0.3; }
    }
    loop(step, draw);
    var pimg = document.querySelector('#home img.profile-img');
    if (pimg && !pimg.complete) pimg.addEventListener('load', function () { draw(); });
    setTimeout(function () { if (reduceMotion) draw(); }, 400);
    var rt;
    window.addEventListener('resize', function () { clearTimeout(rt); rt = setTimeout(function () { c.resize(); draw(); }, 150); });
    window.addEventListener('scroll', function () { if (reduceMotion) draw(); }, { passive: true });
  }

  function startHalloween(canvas) {
    var c = setupCanvas(canvas);
    if (!c) return;
    var ctx = c.ctx;
    var mobile = Math.min(c.W, c.H) < 600;

    var stars = [];
    for (var s = 0; s < (mobile ? 38 : 68); s++) {
      stars.push({
        x: Math.random() * c.W,
        y: Math.random() * c.H * 0.85,
        r: 0.6 + Math.random() * 1.15,
        ph: Math.random() * Math.PI * 2,
        spd: 1.0 + Math.random() * 2.0
      });
    }

    // Neon-Grün, Kürbis-Orange & Violett Glühpartikel mit Schweif
    // Glut-Funken: warmes Kürbis-Orange, Goldglut & sanftes mystisches Violett (kein Grün)
    var emberCols = [
      ['#ffb347', 'rgba(255, 140, 30, .95)', 'rgba(255, 110, 10, 0)'],
      ['#ffd98a', 'rgba(255, 190, 70, .95)', 'rgba(255, 160, 40, 0)'],
      ['#d59aff', 'rgba(185, 100, 255, .95)', 'rgba(160, 80, 240, 0)'],
      ['#ff9a2e', 'rgba(255, 120, 20, .95)', 'rgba(255, 100, 10, 0)']
    ];
    var embers = [];
    var nEmbers = mobile ? 42 : 70;
    for (var i = 0; i < nEmbers; i++) {
      var ec = emberCols[i % 4];
      embers.push({
        x: Math.random() * c.W,
        y: Math.random() * c.H,
        r: 0.6 + Math.random() * 0.5,
        tail: 11 + Math.random() * 12,
        curl: 0.7 + Math.random() * 0.9,
        cph: Math.random() * Math.PI * 2,
        flick: 7 + Math.random() * 9,
        hx: [], hy: [],
        vy: 9 + Math.random() * 15,
        vx: (Math.random() - 0.5) * 12,
        sway: 10 + Math.random() * 18,
        ph: Math.random() * Math.PI * 2,
        spd: 1.8 + Math.random() * 2.6,
        col: ec[0],
        glow: ec[1],
        fade: ec[2]
      });
    }

    // Süße, durchscheinend leuchtende Geister, die hinten durchs Bild fliegen
    var ghosts = [];
    var ghostSeeds = mobile
      ? [[0.14, 0.34, 17, 24, 0.4, 0.56], [0.85, 0.46, 15, -20, 2.1, 0.52], [0.16, 0.68, 16, 18, 3.8, 0.54], [0.84, 0.24, 13, -16, 5.2, 0.48], [0.82, 0.72, 14, -19, 1.3, 0.50]]
      : [[0.14, 0.30, 20, 28, 0.4, 0.58], [0.86, 0.42, 18, -24, 2.1, 0.54], [0.18, 0.66, 18, 22, 3.8, 0.54], [0.82, 0.22, 15, -18, 5.2, 0.48], [0.76, 0.70, 16, -22, 1.4, 0.52], [0.30, 0.20, 14, 20, 2.9, 0.46]];
    for (var g = 0; g < ghostSeeds.length; g++) {
      var gs = ghostSeeds[g];
      ghosts.push({ x: gs[0] * c.W, y: gs[1] * c.H, sz: gs[2], vx: gs[3], ph: gs[4], op: gs[5] });
    }

    function drawGhost(gh, t) {
      var gy = gh.y + Math.sin(t * 2.1 + gh.ph) * 9;
      var r = gh.sz;
      var dir = gh.vx >= 0 ? 1 : -1;
      var wag = Math.sin(t * 4.2 + gh.ph) * 2.2;
      ctx.save();
      ctx.translate(gh.x, gy);
      ctx.scale(dir, 1);
      ctx.rotate(Math.sin(t * 1.8 + gh.ph) * 0.08);
      ctx.globalAlpha = gh.op;
      // Gespenstische Neongrün-Aura um den Geist (nur Neon-Vergleichsvariante)
      if (HALLOWEEN_NEON) {
      var aura = ctx.createRadialGradient(0, 0, r * 0.4, 0, 0, r * 1.9);
      aura.addColorStop(0, 'rgba(76, 255, 76, .34)');
      aura.addColorStop(0.55, 'rgba(57, 255, 20, .16)');
      aura.addColorStop(1, 'rgba(57, 255, 20, 0)');
      ctx.fillStyle = aura;
      ctx.beginPath(); ctx.arc(0, 0, r * 1.9, 0, Math.PI * 2); ctx.fill();
      }
      // Zarter leuchtender Geister-Körper
      var grd = ctx.createLinearGradient(0, -r, 0, r * 1.2);
      grd.addColorStop(0, 'rgba(255, 255, 255, .95)');
      grd.addColorStop(0.65, 'rgba(225, 240, 255, .72)');
      grd.addColorStop(1, HALLOWEEN_NEON ? 'rgba(120, 255, 110, .30)' : 'rgba(185, 255, 200, .18)');
      ctx.fillStyle = grd;
      ctx.shadowColor = HALLOWEEN_NEON ? 'rgba(90, 255, 80, .95)' : 'rgba(180, 255, 210, .85)';
      ctx.shadowBlur = 12;
      ctx.beginPath();
      ctx.arc(0, -r * 0.22, r * 0.68, Math.PI, 0, false);
      ctx.lineTo(r * 0.68, r * 0.72);
      ctx.quadraticCurveTo(r * 0.45, r * 1.05 + wag, r * 0.22, r * 0.78);
      ctx.quadraticCurveTo(0, r * 1.08 - wag, -r * 0.22, r * 0.78);
      ctx.quadraticCurveTo(-r * 0.45, r * 1.05 + wag, -r * 0.68, r * 0.72);
      ctx.closePath();
      ctx.fill();
      // Süße kleine Ärmchen
      ctx.shadowBlur = 0;
      ctx.beginPath();
      ctx.ellipse(r * 0.56, r * 0.12, r * 0.26, r * 0.14, -0.35, 0, Math.PI * 2);
      ctx.fill();
      // Süße Geister-Äuglein & kleines "O"-Mündchen
      ctx.fillStyle = '#1b0833';
      ctx.beginPath();
      ctx.ellipse(r * 0.04, -r * 0.24, r * 0.11, r * 0.15, 0, 0, Math.PI * 2);
      ctx.ellipse(r * 0.34, -r * 0.24, r * 0.11, r * 0.15, 0, 0, Math.PI * 2);
      ctx.fill();
      ctx.beginPath();
      ctx.ellipse(r * 0.20, -r * 0.02, r * 0.09, r * 0.12, 0, 0, Math.PI * 2);
      ctx.fill();
      ctx.restore();
    }

    var bats = [];
    var batSeeds = mobile
      ? [[0.08, 0.12, 13, 18, 0.4], [0.88, 0.19, 11, -15, 1.9], [0.16, 0.28, 10, 14, 3.5], [0.86, 0.32, 9, -13, 5.0]]
      : [[0.15, 0.12, 15, 24, 0.3], [0.82, 0.17, 12, -20, 1.8], [0.22, 0.26, 11, 18, 3.2], [0.88, 0.11, 10, -16, 4.7], [0.74, 0.28, 9, -14, 2.4]];
    for (var b = 0; b < batSeeds.length; b++) {
      var bs = batSeeds[b];
      bats.push({ x: bs[0] * c.W, y: bs[1] * c.H, size: bs[2], vx: bs[3], ph: bs[4], flapSpd: 6.2 + (b % 3) * 1.1, op: 0.56 + (b % 2) * 0.18 });
    }

    function drawBat(x, y, sz, flap, dir, op) {
      var lift = Math.sin(flap) * sz * 0.36;
      ctx.save();
      ctx.translate(x, y);
      if (dir < 0) ctx.scale(-1, 1);
      ctx.globalAlpha = Math.min(1, op + 0.2);
      ctx.fillStyle = '#120726';
      ctx.strokeStyle = 'rgba(235, 200, 255, .68)';
      ctx.lineWidth = 0.85;
      ctx.beginPath();
      ctx.moveTo(0, -sz * 0.12);
      ctx.quadraticCurveTo(sz * 0.42, -sz * 0.55 - lift, sz * 1.0, -sz * 0.18 - lift * 0.85);
      ctx.quadraticCurveTo(sz * 0.68, sz * 0.08 - lift * 0.2, sz * 0.48, sz * 0.16);
      ctx.quadraticCurveTo(sz * 0.24, sz * 0.06, 0, sz * 0.22);
      ctx.quadraticCurveTo(-sz * 0.24, sz * 0.06, -sz * 0.48, sz * 0.16);
      ctx.quadraticCurveTo(-sz * 0.68, sz * 0.08 - lift * 0.2, -sz * 1.0, -sz * 0.18 - lift * 0.85);
      ctx.quadraticCurveTo(-sz * 0.42, -sz * 0.55 - lift, 0, -sz * 0.12);
      ctx.closePath();
      ctx.fill();
      ctx.stroke();
      ctx.restore();
    }

    var time = 0;
    function draw() {
      ctx.clearRect(0, 0, c.W, c.H);
      drawBgScene(ctx, c.W, c.H, time);
      for (var s = 0; s < stars.length; s++) {
        var st = stars[s];
        var tw = 0.2 + 0.8 * (0.5 + 0.5 * Math.sin(time * st.spd + st.ph));
        ctx.globalAlpha = tw * 0.68;
        ctx.fillStyle = s % 3 === 0 ? '#d8ffbe' : (s % 3 === 1 ? '#e6ccff' : '#ffe4b5');
        ctx.beginPath();
        ctx.arc(st.x, st.y, st.r, 0, Math.PI * 2);
        ctx.fill();
      }
      ctx.globalAlpha = 1;

      // Fliegende Geister im Hintergrund
      for (var g = 0; g < ghosts.length; g++) drawGhost(ghosts[g], time);

      // Fledermäuse im oberen Nachthimmel
      for (var b = 0; b < bats.length; b++) {
        var bt = bats[b];
        var by = bt.y + Math.sin(time * 1.4 + bt.ph) * 6;
        drawBat(bt.x, by, bt.size, time * bt.flapSpd + bt.ph, bt.vx, bt.op);
      }

      // Glut-Funken: scharfer kleiner Leuchtkern + spitz zulaufender Schweif entlang der Flugbahn
      for (var i = 0; i < embers.length; i++) {
        var e = embers[i];
        var n = e.hx.length;
        if (n < 2) continue;
        var flick = 0.55 + 0.45 * (0.5 + 0.5 * Math.sin(time * e.flick + e.ph)) * (0.6 + 0.4 * Math.sin(time * e.flick * 1.7 + e.cph));
        var hx0 = e.hx[n - 1], hy0 = e.hy[n - 1];
        ctx.save();
        ctx.lineCap = 'round';
        var segs = n - 1;
        for (var k = 0; k < segs; k++) {
          var t0 = k / segs, t1 = (k + 1) / segs; // 0 = Schwanzspitze, 1 = Kopf
          ctx.strokeStyle = e.col;
          ctx.globalAlpha = flick * 0.85 * t1 * t1;
          ctx.lineWidth = Math.max(0.25, e.r * 1.5 * t1);
          ctx.beginPath();
          ctx.moveTo(e.hx[k], e.hy[k]);
          ctx.lineTo(e.hx[k + 1], e.hy[k + 1]);
          ctx.stroke();
        }
        // weicher warmer Glow um den Kern
        var gr = e.r * 4.2;
        var gg = ctx.createRadialGradient(hx0, hy0, 0, hx0, hy0, gr);
        gg.addColorStop(0, e.glow);
        gg.addColorStop(0.35, e.glow.replace('.95', '.35'));
        gg.addColorStop(1, e.fade);
        ctx.globalAlpha = flick * 0.9;
        ctx.fillStyle = gg;
        ctx.beginPath(); ctx.arc(hx0, hy0, gr, 0, Math.PI * 2); ctx.fill();
        // scharfer, kleiner, fast weißer Glutkern
        ctx.globalAlpha = Math.min(1, flick + 0.15);
        ctx.fillStyle = '#fff6e2';
        ctx.beginPath(); ctx.arc(hx0, hy0, e.r, 0, Math.PI * 2); ctx.fill();
        ctx.restore();
      }
    }

    function step(dt) {
      time += dt;
      for (var i = 0; i < embers.length; i++) {
        var e = embers[i];
        e.y -= e.vy * dt;
        // lebendiger, unregelmäßiger Wirbel-/Schlingflug
        var curlV = Math.sin(time * e.curl + e.cph) * 16 + Math.sin(time * e.curl * 2.3 + e.ph) * 7;
        e.x += (e.vx + curlV) * dt;
        if (e.y < -30) { e.y = c.H + 30; e.x = Math.random() * c.W; e.hx.length = 0; e.hy.length = 0; }
        var px = e.x + Math.sin(time * 0.9 + e.ph) * e.sway * 0.35;
        e.hx.push(px); e.hy.push(e.y);
        var maxH = Math.round(e.tail);
        if (e.hx.length > maxH) { e.hx.shift(); e.hy.shift(); }
        if (e.x < -24) e.x = c.W + 24;
        if (e.x > c.W + 24) e.x = -24;
      }
      for (var g = 0; g < ghosts.length; g++) {
        var gh = ghosts[g];
        gh.x += gh.vx * dt;
        if (gh.vx > 0 && gh.x > c.W + 34) gh.x = -34;
        if (gh.vx < 0 && gh.x < -34) gh.x = c.W + 34;
      }
      for (var b = 0; b < bats.length; b++) {
        var bt = bats[b];
        bt.x += bt.vx * dt;
        if (bt.vx > 0 && bt.x > c.W + 30) bt.x = -30;
        if (bt.vx < 0 && bt.x < -30) bt.x = c.W + 30;
      }
      draw();
    }

    loop(step, draw);
    var rt;
    window.addEventListener('resize', function () { clearTimeout(rt); rt = setTimeout(function () { c.resize(); draw(); }, 150); });
  }

  /* ── Tipp-Easter-Eggs: Weihnachten, Valentinstag, Halloween, Winter, Ostern & Default ──
   * Eigene, leichte Overlay-Canvas (pointer-events:none), wird erst beim ersten Tipp erzeugt
   * und die Animation läuft nur, solange Effekte aktiv sind → im Leerlauf ~0 % CPU.
   * Gleiche Schutzregeln wie onKarnevalTap / onTapFirework. */
  function setupSeasonTapEggs(theme) {
    var TAP_THEMES = ['christmas', 'valentine', 'halloween', 'winter', 'easter', 'default'];
    if (reduceMotion || TAP_THEMES.indexOf(theme) < 0) return;
    if (window.__inaTapEggs) return;
    window.__inaTapEggs = true;

    var GUARD = 'a, button, input, textarea, select, label, summary, [role="button"], [role="link"], [onclick], .link-card, .btn, .social-link, .social-links, .lang-switch, .language-switch';
    var canvas = null, ctx = null, W = 0, H = 0, dpr = 1, mobile = true;
    var items = [];          // aktive Effekt-Objekte
    var raf = 0, last = 0;
    var MAX_ITEMS = 220;

    function resize() {
      if (!canvas) return;
      dpr = Math.min(window.devicePixelRatio || 1, 2);
      W = window.innerWidth; H = window.innerHeight;
      mobile = Math.min(W, H) < 600;
      canvas.width = Math.round(W * dpr); canvas.height = Math.round(H * dpr);
      ctx.setTransform(dpr, 0, 0, dpr, 0, 0);
    }
    function ensureCanvas() {
      if (canvas) return true;
      canvas = document.createElement('canvas');
      canvas.className = 'seasonal-tap-layer';
      canvas.setAttribute('aria-hidden', 'true');
      canvas.style.cssText = 'position:fixed;inset:0;width:100%;height:100%;pointer-events:none;z-index:3;';
      ctx = canvas.getContext && canvas.getContext('2d');
      if (!ctx) { canvas = null; return false; }
      (document.body || document.documentElement).appendChild(canvas);
      resize();
      return true;
    }

    function rnd(a, b) { return a + Math.random() * (b - a); }
    function pick(a) { return a[Math.floor(Math.random() * a.length)]; }
    function easeOut(u) { return 1 - Math.pow(1 - u, 3); }
    function push(o) { if (items.length >= MAX_ITEMS) items.shift(); items.push(o); }

    /* ── Formen ── */
    function star4Path(r, inner) {
      ctx.beginPath();
      for (var i = 0; i < 8; i++) {
        var a = (Math.PI / 4) * i - Math.PI / 2;
        var rr = i % 2 ? r * (inner || 0.24) : r;
        if (i) ctx.lineTo(Math.cos(a) * rr, Math.sin(a) * rr); else ctx.moveTo(Math.cos(a) * rr, Math.sin(a) * rr);
      }
      ctx.closePath();
    }
    // Weihnachts-Tap: gestochen scharfe, geometrische 6-armige Eiskristall-Schneeflocke
    // (dünne gerade Linien, 60°-V-Eisnadeln, kantige Spitzen – keine runden Blüten/Blobs)
    function flake6(r, col, lw) {
      ctx.strokeStyle = col; ctx.lineWidth = lw; ctx.lineCap = 'butt'; ctx.lineJoin = 'miter';
      var barb = Math.PI / 3; // 60°
      ctx.beginPath();
      for (var i = 0; i < 6; i++) {
        ctx.save();
        ctx.rotate((Math.PI / 3) * i);
        // Hauptachse
        ctx.moveTo(0, 0); ctx.lineTo(0, -r);
        // zwei Paare 60°-Eisnadeln (V-förmig nach außen)
        var b1 = r * 0.40, l1 = r * 0.36;
        ctx.moveTo(0, -b1); ctx.lineTo(Math.sin(barb) * l1, -b1 - Math.cos(barb) * l1);
        ctx.moveTo(0, -b1); ctx.lineTo(-Math.sin(barb) * l1, -b1 - Math.cos(barb) * l1);
        var b2 = r * 0.70, l2 = r * 0.24;
        ctx.moveTo(0, -b2); ctx.lineTo(Math.sin(barb) * l2, -b2 - Math.cos(barb) * l2);
        ctx.moveTo(0, -b2); ctx.lineTo(-Math.sin(barb) * l2, -b2 - Math.cos(barb) * l2);
        ctx.restore();
      }
      // kleines kantiges Hexagon in der Mitte
      var h = r * 0.17;
      for (var k = 0; k <= 6; k++) {
        var a = (Math.PI / 3) * k - Math.PI / 2;
        if (k) ctx.lineTo(Math.cos(a) * h, Math.sin(a) * h); else ctx.moveTo(Math.cos(a) * h, Math.sin(a) * h);
      }
      ctx.stroke();
    }
    function heartPath(s) {
      ctx.beginPath();
      ctx.moveTo(0, s * 0.95);
      ctx.bezierCurveTo(-s * 1.25, s * 0.05, -s * 0.72, -s * 1.0, 0, -s * 0.38);
      ctx.bezierCurveTo(s * 0.72, -s * 1.0, s * 1.25, s * 0.05, 0, s * 0.95);
      ctx.closePath();
    }
    // Gleicher Farbton mit Alpha 0, damit der Glow nicht ins Schwarze ausläuft (kein dunkler Hof).
    var fadeCache = {};
    function fadeToTransparent(col) {
      if (fadeCache[col]) return fadeCache[col];
      var out = 'rgba(255,255,255,0)';
      var m = /^#([0-9a-f]{6})$/i.exec(col);
      if (m) {
        var n = parseInt(m[1], 16);
        out = 'rgba(' + (n >> 16) + ',' + ((n >> 8) & 255) + ',' + (n & 255) + ',0)';
      } else {
        m = /^rgba?\(\s*(\d+)\s*,\s*(\d+)\s*,\s*(\d+)/i.exec(col);
        if (m) out = 'rgba(' + m[1] + ',' + m[2] + ',' + m[3] + ',0)';
      }
      fadeCache[col] = out;
      return out;
    }
    function glowDot(x, y, r, col, a) {
      var g = ctx.createRadialGradient(x, y, 0, x, y, r);
      g.addColorStop(0, col); g.addColorStop(1, fadeToTransparent(col));
      ctx.globalAlpha = a; ctx.fillStyle = g;
      ctx.beginPath(); ctx.arc(x, y, r, 0, Math.PI * 2); ctx.fill();
      ctx.globalAlpha = 1;
    }
    var BAT_PATH = null;
    function batPath() {
      if (!BAT_PATH && window.Path2D) BAT_PATH = new Path2D('M0,-2.2 C-1.2,-3.4 -2.2,-3.2 -2.6,-4.4 C-3.2,-2.6 -4.2,-3.4 -5.2,-3.2 C-8,-3.6 -11.5,-2.2 -14,-0.2 C-11.6,0.2 -10.4,1.2 -9.6,2.8 C-8.4,1.2 -7.2,1.4 -6,2.6 C-5.2,1.2 -4,1.4 -3,2.8 C-2.2,1.6 -1.2,2.4 0,4.2 C1.2,2.4 2.2,1.6 3,2.8 C4,1.4 5.2,1.2 6,2.6 C7.2,1.4 8.4,1.2 9.6,2.8 C10.4,1.2 11.6,0.2 14,-0.2 C11.5,-2.2 8,-3.6 5.2,-3.2 C4.2,-3.4 3.2,-2.6 2.6,-4.4 C2.2,-3.2 1.2,-3.4 0,-2.2 Z');
      return BAT_PATH;
    }

    function drawAngel(s, flap, alpha, dir, wink) { paintChristmasAngel(ctx, s, flap, alpha, dir, wink); }

    /* ── 1. Weihnachten: goldener Sternenstaub ── */
    function spawnChristmas(x, y) {
      if (Math.random() >= 0.5) { spawnAngel(x, y); return; }
      var golds = ['#FFE58F', '#FFD166', '#FFF8DC'];
      push({ k: 'flash', x: x, y: y, age: 0, life: 0.45, r: mobile ? 34 : 46, col: 'rgba(255,226,150,.75)' });
      var ns = mobile ? 7 : 9;
      for (var i = 0; i < ns; i++) {
        var a = (Math.PI * 2 * i) / ns + rnd(-0.3, 0.3);
        var sp = rnd(55, 120);
        push({ k: 'star', x: x, y: y, vx: Math.cos(a) * sp, vy: Math.sin(a) * sp - 20,
          r: rnd(4.5, 8.5), rot: rnd(0, 6.28), vr: rnd(-2.5, 2.5), col: i % 5 === 4 ? '#FF8FA3' : pick(golds),
          age: 0, life: rnd(1.3, 1.9), tw: rnd(0, 6.28), rise: rnd(18, 34) });
      }
      var nf = mobile ? 5 : 7;
      for (var f = 0; f < nf; f++) {
        var fa = -Math.PI / 2 + rnd(-1.3, 1.3);
        var fs = rnd(40, 95);
        push({ k: 'flake', x: x, y: y, vx: Math.cos(fa) * fs, vy: Math.sin(fa) * fs,
          r: rnd(7, 10.5), rot: rnd(0, 6.28), vr: rnd(-1.2, 1.2), col: f % 3 === 2 ? '#FFE7A0' : '#FFFFFF',
          age: 0, life: rnd(1.6, 2.3), rise: rnd(14, 26), sway: rnd(4, 9), ph: rnd(0, 6.28) });
      }
      for (var d = 0; d < (mobile ? 12 : 16); d++) {
        var da = rnd(0, 6.283), ds = rnd(30, 130);
        push({ k: 'dust', x: x, y: y, vx: Math.cos(da) * ds, vy: Math.sin(da) * ds - 10,
          r: rnd(0.9, 2.0), col: d % 6 === 5 ? '#FF8FA3' : pick(golds), age: 0, life: rnd(0.9, 1.6), rise: rnd(16, 30), tw: rnd(0, 6.28) });
      }
    }

    /* ── 1b. Weihnachten B: Engelchen steigt auf + gold-weisser Sternenstaub ── */
    function spawnAngel(x, y) {
      var golds = ['#FFE58F', '#FFD166', '#FFF8DC'];
      push({ k: 'flash', x: x, y: y, age: 0, life: 0.45, r: mobile ? 38 : 50, col: 'rgba(255,230,160,.7)' });
      var n = mobile ? 16 : 22;
      for (var i = 0; i < n; i++) {
        var a = (Math.PI * 2 * i) / n + rnd(-0.15, 0.15);
        var sp = rnd(40, 120);
        push({ k: 'puff', x: x, y: y, vx: Math.cos(a) * sp, vy: Math.sin(a) * sp - 10,
          r: rnd(1.1, 2.4), col: i % 4 === 3 ? '#FFFFFF' : golds[i % 3], age: 0, life: rnd(0.7, 1.2), tw: rnd(0, 6.28) });
      }
      push({ k: 'angel', x: x, y: y + 4, s: mobile ? 27 : 31, age: 0, life: 2.8, ph: rnd(0, 6.28), dir: Math.random() < 0.5 ? -1 : 1, emit: 0 });
    }

    /* ── 2. Valentinstag: Herz-Fontäne ── */
    function spawnValentine(x, y) {
      var hc = ['#FF6B9D', '#FF9EBB', '#FF477E', '#FFD1E0'];
      push({ k: 'flash', x: x, y: y, age: 0, life: 0.4, r: mobile ? 30 : 42, col: 'rgba(255,150,190,.6)' });
      var nh = mobile ? 9 : 12;
      for (var i = 0; i < nh; i++) {
        push({ k: 'heart', x: x + rnd(-6, 6), y: y + rnd(-4, 4),
          vx: rnd(-46, 46), vy: -rnd(70, 150),
          s: rnd(6.5, 11), rot: rnd(-0.4, 0.4), vr: rnd(-1.2, 1.2), col: pick(hc),
          age: 0, life: rnd(1.6, 2.3), sway: rnd(6, 14), swf: rnd(3, 5), ph: rnd(0, 6.28) });
      }
      for (var s = 0; s < (mobile ? 12 : 16); s++) {
        push({ k: 'spark', x: x + rnd(-4, 4), y: y + rnd(-3, 3), vx: rnd(-40, 40), vy: -rnd(50, 130),
          r: rnd(0.9, 1.9), col: s % 2 ? '#F7D6BF' : '#FFE8D6', age: 0, life: rnd(1.0, 1.7),
          sway: rnd(3, 8), swf: rnd(4, 7), ph: rnd(0, 6.28), tw: rnd(0, 6.28) });
      }
    }

    /* ── 3. Halloween A: Mini-Fledermaus-Schwarm ── */
    function spawnBats(x, y) {
      push({ k: 'flash', x: x, y: y, age: 0, life: 0.4, r: mobile ? 32 : 44, col: 'rgba(168,110,255,.55)' });
      var n = 5 + Math.floor(Math.random() * 3);          // 5–7
      var base = -Math.PI / 2;
      for (var i = 0; i < n; i++) {
        var a = base + (i - (n - 1) / 2) * (2.3 / n) + rnd(-0.12, 0.12);
        push({ k: 'bat', x: x, y: y, a: a, sp: rnd(70, 115), curve: rnd(-1.1, 1.1),
          s: rnd(mobile ? 1.0 : 1.2, mobile ? 1.35 : 1.6), flap: rnd(0, 6.28), flapf: rnd(13, 18),
          age: 0, life: rnd(1.6, 2.1), emit: 0, tilt: rnd(-0.25, 0.25) });
      }
    }
    /* ── 3. Halloween B: Geist + Funken-Puff ── */
    function spawnGhost(x, y) {
      var pc = ['#A855F7', '#FF8C24', '#FDE047'];
      push({ k: 'flash', x: x, y: y, age: 0, life: 0.45, r: mobile ? 40 : 54, col: 'rgba(200,120,255,.6)' });
      var n = mobile ? 22 : 30;
      for (var i = 0; i < n; i++) {
        var a = (Math.PI * 2 * i) / n + rnd(-0.15, 0.15);
        var sp = rnd(60, 150);
        push({ k: 'puff', x: x, y: y, vx: Math.cos(a) * sp, vy: Math.sin(a) * sp,
          r: rnd(1.3, 2.8), col: pc[i % 3], age: 0, life: rnd(0.7, 1.15), tw: rnd(0, 6.28) });
      }
      push({ k: 'ghost', x: x, y: y + 4, s: mobile ? 17 : 21, age: 0, life: 2.2, ph: rnd(0, 6.28), dir: Math.random() < 0.5 ? -1 : 1 });
    }

    /* ── 4. Winter: Eiskristall-Stern, der aufblüht und zerfällt ── */
    function spawnWinter(x, y) {
      push({ k: 'ice', x: x, y: y, age: 0, life: 1.55, R: mobile ? 30 : 40, rot: rnd(-0.3, 0.3), burst: false });
    }
    function shatterIce(o) {
      var cols = ['#E0F7FF', '#7DD3FC', '#FFFFFF', '#BAE6FD'];
      for (var i = 0; i < (mobile ? 26 : 34); i++) {
        var a = rnd(0, 6.283);
        var sp = rnd(35, 120);
        push({ k: 'frost', x: o.x + Math.cos(a) * rnd(2, o.R * 0.6), y: o.y + Math.sin(a) * rnd(2, o.R * 0.6),
          vx: Math.cos(a) * sp, vy: Math.sin(a) * sp * 0.6 + rnd(5, 30),
          r: rnd(1.0, 2.4), col: pick(cols), age: 0, life: rnd(0.9, 1.5), tw: rnd(0, 6.28), star: Math.random() < 0.35 });
      }
    }

    /* ── 5. Ostern A: Kirschblüten-Blätter ── */
    function spawnPetals(x, y) {
      var pc = ['#FFB7D5', '#FFD6E8', '#FFF0F6'];
      push({ k: 'flash', x: x, y: y, age: 0, life: 0.4, r: mobile ? 30 : 42, col: 'rgba(255,200,225,.55)' });
      var n = (mobile ? 10 : 12) + Math.floor(Math.random() * 3);   // 10–14
      for (var i = 0; i < n; i++) {
        var a = (Math.PI * 2 * i) / n + rnd(-0.25, 0.25);
        var sp = rnd(60, 140);
        push({ k: 'petal', x: x, y: y, vx: Math.cos(a) * sp, vy: Math.sin(a) * sp - 15,
          s: rnd(5, 8.5), rot: rnd(0, 6.28), vr: rnd(-3, 3), flip: rnd(0, 6.28), flipf: rnd(3, 6),
          col: pick(pc), age: 0, life: rnd(1.8, 2.5), breeze: rnd(14, 30), ph: rnd(0, 6.28) });
      }
      for (var p = 0; p < 7; p++) {
        var pa = rnd(0, 6.283), ps = rnd(30, 90);
        push({ k: 'dust', x: x, y: y, vx: Math.cos(pa) * ps, vy: Math.sin(pa) * ps, r: rnd(0.9, 1.6),
          col: '#FDE68A', age: 0, life: rnd(0.9, 1.5), rise: -6, tw: rnd(0, 6.28) });
      }
    }
    /* ── 5. Ostern B: Pastell-Schmetterlinge ── */
    function spawnButterflies(x, y) {
      var bc = [['#C4B5FD', '#DDD6FE'], ['#F9A8D4', '#FBCFE8'], ['#A7F3D0', '#BAE6FD']];
      push({ k: 'flash', x: x, y: y, age: 0, life: 0.35, r: mobile ? 26 : 36, col: 'rgba(230,220,255,.5)' });
      var n = 2 + (Math.random() < 0.5 ? 1 : 0);       // 2–3
      for (var i = 0; i < n; i++) {
        var dir = i === 1 ? 1 : -1;
        if (n === 2 && i === 1) dir = 1;
        if (n === 3 && i === 2) dir = Math.random() < 0.5 ? -1 : 1;
        push({ k: 'bfly', x: x + rnd(-4, 4), y: y + rnd(-3, 3), dir: dir,
          vx: dir * rnd(38, 62), vy: -rnd(55, 85), s: rnd(mobile ? 11 : 13, mobile ? 14.5 : 17),
          cols: bc[i % 3], flap: rnd(0, 6.28), flapf: rnd(15, 19), ph: rnd(0, 6.28),
          age: 0, life: rnd(2.0, 2.5), emit: 0 });
      }
    }

    /* ── Default A: Signature-Sternenfunken ── */
    function spawnDefaultStars(x, y) {
      var cols = ['#FF6BB5', '#FF92C2', '#38E8FF', '#67F3FF', '#FFFFFF'];
      push({ k: 'flash', x: x, y: y, age: 0, life: 0.35, r: mobile ? 24 : 34, col: 'rgba(255,170,220,.45)' });
      var n = 6 + Math.floor(Math.random() * 4);       // 6–9
      for (var i = 0; i < n; i++) {
        var a = -Math.PI / 2 + rnd(-1.5, 1.5);
        var sp = rnd(30, 80);
        push({ k: 'star', x: x + rnd(-5, 5), y: y + rnd(-4, 4), vx: Math.cos(a) * sp, vy: Math.sin(a) * sp,
          r: rnd(5.5, 9.5), rot: rnd(0, 6.28), vr: rnd(-1.8, 1.8), col: cols[i % cols.length],
          age: 0, life: rnd(1.0, 1.5), tw: rnd(0, 6.28), rise: rnd(14, 26) });
      }
      for (var d = 0; d < 8; d++) {
        var da = rnd(0, 6.283), ds = rnd(20, 70);
        push({ k: 'dust', x: x, y: y, vx: Math.cos(da) * ds, vy: Math.sin(da) * ds, r: rnd(0.8, 1.6),
          col: cols[(d + 2) % cols.length], age: 0, life: rnd(0.7, 1.2), rise: rnd(12, 22), tw: rnd(0, 6.28) });
      }
    }
    /* ── Default B: Soft Neon-Ripple ── */
    function spawnRipple(x, y) {
      push({ k: 'ripple', x: x, y: y, age: 0, life: 1.15, R: mobile ? 62 : 84 });
      var cols = ['#FF6BB5', '#38E8FF', '#FFFFFF', '#FF92C2'];
      var n = 3 + (Math.random() < 0.5 ? 1 : 0);
      for (var i = 0; i < n; i++) {
        var a = rnd(0, 6.283);
        push({ k: 'dust', x: x, y: y, vx: Math.cos(a) * rnd(30, 55), vy: Math.sin(a) * rnd(30, 55) - 8,
          r: rnd(1.0, 1.8), col: cols[i % 4], age: 0, life: rnd(0.7, 1.0), rise: 6, tw: rnd(0, 6.28), delay: 0.12 });
      }
    }

    function spawn(x, y) {
      if (theme === 'christmas') spawnChristmas(x, y);
      else if (theme === 'valentine') spawnValentine(x, y);
      else if (theme === 'halloween') { if (Math.random() < 0.5) spawnBats(x, y); else spawnGhost(x, y); }
      else if (theme === 'winter') spawnWinter(x, y);
      else if (theme === 'easter') { if (Math.random() < 0.5) spawnPetals(x, y); else spawnButterflies(x, y); }
      else if (theme === 'default') { if (Math.random() < 0.5) spawnDefaultStars(x, y); else spawnRipple(x, y); }
    }

    /* ── Physik ── */
    function step(dt) {
      for (var i = items.length - 1; i >= 0; i--) {
        var o = items[i];
        o.age += dt;
        if (o.age >= o.life) {
          if (o.k === 'ice' && !o.burst) { o.burst = true; shatterIce(o); }
          items.splice(i, 1);
          continue;
        }
        var drag = Math.exp(-dt * 2.6);
        switch (o.k) {
          case 'star': case 'dust': case 'flake':
            o.x += o.vx * dt; o.y += o.vy * dt;
            o.vx *= drag; o.vy = o.vy * drag - (o.rise || 0) * dt;
            if (o.k === 'flake') { o.x += Math.sin(o.age * 3 + o.ph) * o.sway * dt; o.rot += o.vr * dt; }
            if (o.k === 'star') o.rot += o.vr * dt;
            break;
          case 'heart': case 'spark':
            o.x += (o.vx + Math.cos(o.age * o.swf + o.ph) * o.sway) * dt;
            o.y += o.vy * dt;
            o.vx *= Math.exp(-dt * 1.6); o.vy = o.vy * Math.exp(-dt * 1.3) - 14 * dt;
            if (o.k === 'heart') o.rot += o.vr * dt;
            break;
          case 'puff':
            o.x += o.vx * dt; o.y += o.vy * dt;
            o.vx *= Math.exp(-dt * 3.2); o.vy = o.vy * Math.exp(-dt * 3.2) - 10 * dt;
            break;
          case 'bat': {
            var t = o.age;
            var ang = o.a + o.curve * t * 0.9;
            var v = o.sp * (1 - 0.35 * Math.min(1, t / o.life));
            o.x += Math.cos(ang) * v * dt;
            o.y += Math.sin(ang) * v * dt - 14 * dt;
            o.heading = ang;
            o.flap += o.flapf * dt;
            o.emit -= dt;
            if (o.emit <= 0 && t < o.life * 0.7) {
              o.emit = 0.07;
              push({ k: 'mote', x: o.x + rnd(-2, 2), y: o.y + rnd(1, 4), vx: rnd(-4, 4), vy: rnd(4, 12), r: rnd(0.7, 1.4), age: 0, life: rnd(0.45, 0.7) });
            }
            break;
          }
          case 'mote':
            o.x += o.vx * dt; o.y += o.vy * dt;
            break;
          case 'angel':
            o.y -= 36 * dt;
            o.x += Math.sin(o.age * 2.6 + o.ph) * 12 * dt * o.dir;
            o.emit -= dt;
            if (o.emit <= 0 && o.age < o.life * 0.75) {
              o.emit = 0.08;
              push({ k: 'dust', x: o.x + rnd(-5, 5), y: o.y + o.s * 1.1, vx: rnd(-6, 6), vy: rnd(6, 16), r: rnd(0.8, 1.7),
                col: Math.random() < 0.5 ? '#FFE58F' : '#FFF8DC', age: 0, life: rnd(0.5, 0.9), rise: -4, tw: rnd(0, 6.28) });
            }
            break;
          case 'ghost':
            o.y -= 34 * dt;
            o.x += Math.sin(o.age * 3.2 + o.ph) * 10 * dt * o.dir;
            break;
          case 'ice':
            if (!o.burst && o.age >= 0.62) { o.burst = true; shatterIce(o); }
            break;
          case 'frost':
            o.x += o.vx * dt; o.y += o.vy * dt;
            o.vx *= Math.exp(-dt * 1.8); o.vy = o.vy * Math.exp(-dt * 1.8) + 26 * dt;
            break;
          case 'petal':
            o.x += (o.vx + o.breeze + Math.sin(o.age * 3.4 + o.ph) * 16) * dt;
            o.y += (o.vy + 22) * dt;
            o.vx *= Math.exp(-dt * 1.9); o.vy *= Math.exp(-dt * 1.9);
            o.rot += o.vr * dt; o.flip += o.flipf * dt;
            break;
          case 'bfly':
            o.x += (o.vx + Math.sin(o.age * 4.2 + o.ph) * 22 * o.dir) * dt;
            o.y += (o.vy + Math.cos(o.age * 5 + o.ph) * 10) * dt;
            o.vy *= Math.exp(-dt * 0.5);
            o.flap += o.flapf * dt;
            o.emit -= dt;
            if (o.emit <= 0 && o.age < o.life * 0.7) {
              o.emit = 0.09;
              push({ k: 'mote', x: o.x + rnd(-2, 2), y: o.y + rnd(2, 5), vx: rnd(-3, 3), vy: rnd(3, 9), r: rnd(0.6, 1.2), age: 0, life: rnd(0.4, 0.65), col: '#FFF7D6' });
            }
            break;
        }
      }
    }

    function fade(o, inFrac, outStart) {
      var u = o.age / o.life;
      var a = 1;
      if (inFrac && u < inFrac) a = u / inFrac;
      if (u > outStart) a *= 1 - (u - outStart) / (1 - outStart);
      return Math.max(0, Math.min(1, a));
    }

    /* ── Zeichnen ── */
    function draw() {
      ctx.clearRect(0, 0, W, H);
      for (var i = 0; i < items.length; i++) {
        var o = items[i], u = o.age / o.life, a;
        ctx.save();
        switch (o.k) {
          case 'flash': {
            a = (1 - u) * (1 - u);
            glowDot(o.x, o.y, o.r * (0.6 + 0.6 * easeOut(u)), o.col, a);
            break;
          }
          case 'star': {
            a = fade(o, 0.08, 0.55) * (0.7 + 0.3 * Math.sin(o.age * 14 + o.tw));
            var sc = u < 0.12 ? 0.4 + 0.6 * (u / 0.12) : 1 - 0.35 * Math.max(0, (u - 0.55) / 0.45);
            ctx.translate(o.x, o.y); ctx.rotate(o.rot);
            glowDot(0, 0, o.r * 2.2, o.col, a * 0.45);
            ctx.globalAlpha = a; ctx.fillStyle = o.col;
            star4Path(o.r * sc, 0.22); ctx.fill();
            ctx.globalAlpha = a * 0.9; ctx.fillStyle = '#FFFFFF';
            ctx.beginPath(); ctx.arc(0, 0, o.r * 0.16 * sc, 0, Math.PI * 2); ctx.fill();
            break;
          }
          case 'dust': {
            if (o.delay && o.age < o.delay) break;
            a = fade(o, 0.1, 0.5) * (0.65 + 0.35 * Math.sin(o.age * 16 + o.tw));
            glowDot(o.x, o.y, o.r * 3, o.col, a * 0.5);
            ctx.globalAlpha = a; ctx.fillStyle = o.col;
            ctx.beginPath(); ctx.arc(o.x, o.y, o.r, 0, Math.PI * 2); ctx.fill();
            break;
          }
          case 'flake': {
            a = fade(o, 0.1, 0.6);
            ctx.translate(o.x, o.y); ctx.rotate(o.rot);
            ctx.shadowBlur = 0;
            ctx.globalAlpha = a;
            flake6(o.r, o.col, Math.max(0.9, o.r * 0.085));
            break;
          }
          case 'heart': {
            a = fade(o, 0.08, 0.6);
            var hs = u < 0.1 ? 0.5 + 0.5 * (u / 0.1) : 1;
            ctx.translate(o.x, o.y); ctx.rotate(o.rot + Math.sin(o.age * o.swf + o.ph) * 0.18);
            glowDot(0, 0, o.s * 2.4, o.col, a * 0.35);
            ctx.globalAlpha = a; ctx.fillStyle = o.col;
            heartPath(o.s * hs); ctx.fill();
            ctx.globalAlpha = a * 0.7; ctx.strokeStyle = '#FFF0F6'; ctx.lineWidth = 0.8; ctx.stroke();
            ctx.globalAlpha = a * 0.55; ctx.fillStyle = '#FFFFFF';
            ctx.beginPath(); ctx.ellipse(-o.s * 0.38 * hs, -o.s * 0.32 * hs, o.s * 0.2 * hs, o.s * 0.12 * hs, -0.6, 0, Math.PI * 2); ctx.fill();
            break;
          }
          case 'spark': {
            a = fade(o, 0.08, 0.5) * (0.6 + 0.4 * Math.sin(o.age * 18 + o.tw));
            glowDot(o.x, o.y, o.r * 3.2, o.col, a * 0.55);
            ctx.globalAlpha = a; ctx.fillStyle = '#FFF6EC';
            ctx.beginPath(); ctx.arc(o.x, o.y, o.r, 0, Math.PI * 2); ctx.fill();
            break;
          }
          case 'puff': {
            a = fade(o, 0.05, 0.45) * (0.7 + 0.3 * Math.sin(o.age * 20 + o.tw));
            glowDot(o.x, o.y, o.r * 3, o.col, a * 0.6);
            ctx.globalAlpha = a; ctx.fillStyle = o.col;
            ctx.beginPath(); ctx.arc(o.x, o.y, o.r, 0, Math.PI * 2); ctx.fill();
            break;
          }
          case 'mote': {
            a = (1 - u) * 0.7;
            ctx.globalAlpha = a; ctx.fillStyle = o.col || '#C4A0FF';
            ctx.beginPath(); ctx.arc(o.x, o.y, o.r, 0, Math.PI * 2); ctx.fill();
            break;
          }
          case 'bat': {
            a = fade(o, 0.1, 0.7);
            var bp = batPath();
            var flapY = 0.45 + 0.55 * Math.abs(Math.cos(o.flap));
            ctx.translate(o.x, o.y);
            ctx.rotate(Math.max(-0.5, Math.min(0.5, (o.heading || -1.57) + Math.PI / 2)) * 0.6 + o.tilt);
            ctx.scale(o.s * (0.75 + 0.25 * flapY), o.s * flapY);
            ctx.globalAlpha = a;
            if (bp) {
              ctx.shadowColor = 'rgba(190,140,255,.8)'; ctx.shadowBlur = 6;
              ctx.fillStyle = '#3a1763'; ctx.fill(bp);
              ctx.shadowBlur = 0;
              ctx.strokeStyle = 'rgba(230,208,255,.95)'; ctx.lineWidth = 0.8; ctx.stroke(bp);
              ctx.fillStyle = '#ffe6bd';
              ctx.beginPath(); ctx.arc(-0.9, -1.6, 0.5, 0, Math.PI * 2); ctx.fill();
              ctx.beginPath(); ctx.arc(0.9, -1.6, 0.5, 0, Math.PI * 2); ctx.fill();
            }
            break;
          }
          case 'angel': {
            a = fade(o, 0.12, 0.66);
            var asc = u < 0.15 ? 0.6 + 0.4 * easeOut(u / 0.15) : 1;
            ctx.translate(o.x, o.y);
            var tw0 = 0.85, twd = 0.38;          // ein suesses Zwinkern mitten im Aufschweben
            var twk = (o.age > tw0 && o.age < tw0 + twd) ? Math.sin(Math.PI * (o.age - tw0) / twd) : 0;
            drawAngel(o.s * asc, o.age * 9 + o.ph, a, o.dir, twk);
            break;
          }
          case 'ghost': {
            a = fade(o, 0.12, 0.68) * 0.9;
            var s = o.s * (u < 0.15 ? 0.6 + 0.4 * easeOut(u / 0.15) : 1);
            var bob = Math.sin(o.age * 5 + o.ph) * 2.2;
            ctx.translate(o.x, o.y + bob);
            glowDot(0, 0, s * 1.9, 'rgba(190,140,255,.55)', a * 0.8);
            ctx.globalAlpha = a;
            var gg = ctx.createLinearGradient(0, -s, 0, s);
            gg.addColorStop(0, 'rgba(255,255,255,.96)');
            gg.addColorStop(0.7, 'rgba(236,226,255,.88)');
            gg.addColorStop(1, 'rgba(216,190,255,.7)');
            ctx.fillStyle = gg;
            var wv = Math.sin(o.age * 7 + o.ph) * s * 0.08;
            ctx.beginPath();
            ctx.moveTo(-s * 0.72, s * 0.2);
            ctx.bezierCurveTo(-s * 0.78, -s * 0.95, s * 0.78, -s * 0.95, s * 0.72, s * 0.2);
            ctx.lineTo(s * 0.72, s * 0.62);
            ctx.quadraticCurveTo(s * 0.48, s * 0.98 + wv, s * 0.24, s * 0.62);
            ctx.quadraticCurveTo(0, s * 0.98 - wv, -s * 0.24, s * 0.62);
            ctx.quadraticCurveTo(-s * 0.48, s * 0.98 + wv, -s * 0.72, s * 0.62);
            ctx.closePath();
            ctx.fill();
            // Ärmchen
            ctx.beginPath(); ctx.ellipse(-s * 0.78, s * 0.12, s * 0.2, s * 0.12, -0.5, 0, Math.PI * 2); ctx.fill();
            ctx.beginPath(); ctx.ellipse(s * 0.78, s * 0.12, s * 0.2, s * 0.12, 0.5, 0, Math.PI * 2); ctx.fill();
            // Augen (frech zur Seite blickend)
            var look = s * 0.06 * o.dir;
            ctx.fillStyle = '#2e1065';
            ctx.beginPath(); ctx.ellipse(-s * 0.25 + look, -s * 0.14, s * 0.11, s * 0.16, 0, 0, Math.PI * 2); ctx.fill();
            ctx.beginPath(); ctx.ellipse(s * 0.25 + look, -s * 0.14, s * 0.11, s * 0.16, 0, 0, Math.PI * 2); ctx.fill();
            ctx.fillStyle = '#FFFFFF';
            ctx.beginPath(); ctx.arc(-s * 0.22 + look, -s * 0.19, s * 0.045, 0, Math.PI * 2); ctx.fill();
            ctx.beginPath(); ctx.arc(s * 0.28 + look, -s * 0.19, s * 0.045, 0, Math.PI * 2); ctx.fill();
            // schiefes Grinsen
            ctx.strokeStyle = '#5b21b6'; ctx.lineWidth = Math.max(1, s * 0.06); ctx.lineCap = 'round';
            ctx.beginPath(); ctx.moveTo(-s * 0.14, s * 0.12); ctx.quadraticCurveTo(s * 0.04, s * 0.26, s * 0.2, s * 0.08); ctx.stroke();
            // Bäckchen
            ctx.fillStyle = 'rgba(255,140,190,.5)';
            ctx.beginPath(); ctx.ellipse(-s * 0.44, s * 0.04, s * 0.1, s * 0.06, 0, 0, Math.PI * 2); ctx.fill();
            ctx.beginPath(); ctx.ellipse(s * 0.44, s * 0.04, s * 0.1, s * 0.06, 0, 0, Math.PI * 2); ctx.fill();
            break;
          }
          case 'ice': {
            var bloom = Math.min(1, o.age / 0.34);
            var bs = 0.15 + 0.85 * easeOut(bloom) + 0.06 * Math.sin(Math.min(1, bloom) * Math.PI);
            var fadeOut = o.burst ? Math.max(0, 1 - (o.age - 0.62) / 0.45) : 1;
            var R = o.R * bs;
            ctx.translate(o.x, o.y); ctx.rotate(o.rot);
            glowDot(0, 0, R * 1.5, 'rgba(150,220,255,.55)', fadeOut * 0.8 * bloom);
            ctx.globalAlpha = fadeOut;
            ctx.lineCap = 'round';
            for (var b = 0; b < 6; b++) {
              ctx.save();
              ctx.rotate(b * Math.PI / 3);
              ctx.shadowColor = 'rgba(125,211,252,.95)'; ctx.shadowBlur = 7;
              ctx.strokeStyle = '#E0F7FF'; ctx.lineWidth = 1.8;
              ctx.beginPath(); ctx.moveTo(0, 0); ctx.lineTo(0, -R); ctx.stroke();
              ctx.strokeStyle = '#BAE6FD'; ctx.lineWidth = 1.3;
              ctx.beginPath();
              ctx.moveTo(0, -R * 0.42); ctx.lineTo(R * 0.24, -R * 0.62);
              ctx.moveTo(0, -R * 0.42); ctx.lineTo(-R * 0.24, -R * 0.62);
              ctx.moveTo(0, -R * 0.68); ctx.lineTo(R * 0.2, -R * 0.86);
              ctx.moveTo(0, -R * 0.68); ctx.lineTo(-R * 0.2, -R * 0.86);
              ctx.stroke();
              // kleine Raute an der Spitze
              ctx.fillStyle = '#FFFFFF';
              ctx.beginPath(); ctx.moveTo(0, -R * 1.08); ctx.lineTo(R * 0.07, -R); ctx.lineTo(0, -R * 0.92); ctx.lineTo(-R * 0.07, -R); ctx.closePath(); ctx.fill();
              ctx.restore();
            }
            // inneres Sechseck
            ctx.shadowColor = 'rgba(186,230,253,.9)'; ctx.shadowBlur = 5;
            ctx.strokeStyle = '#7DD3FC'; ctx.lineWidth = 1.2;
            ctx.beginPath();
            for (var h = 0; h < 6; h++) {
              var ha = h * Math.PI / 3 - Math.PI / 2;
              if (h) ctx.lineTo(Math.cos(ha) * R * 0.26, Math.sin(ha) * R * 0.26); else ctx.moveTo(Math.cos(ha) * R * 0.26, Math.sin(ha) * R * 0.26);
            }
            ctx.closePath(); ctx.stroke();
            ctx.shadowBlur = 0;
            ctx.fillStyle = '#FFFFFF';
            ctx.beginPath(); ctx.arc(0, 0, 1.8, 0, Math.PI * 2); ctx.fill();
            break;
          }
          case 'frost': {
            a = fade(o, 0.05, 0.5) * (0.6 + 0.4 * Math.sin(o.age * 18 + o.tw));
            glowDot(o.x, o.y, o.r * 3, o.col, a * 0.5);
            ctx.globalAlpha = a; ctx.fillStyle = o.col;
            if (o.star) { ctx.translate(o.x, o.y); star4Path(o.r * 2.2, 0.3); ctx.fill(); }
            else { ctx.beginPath(); ctx.arc(o.x, o.y, o.r, 0, Math.PI * 2); ctx.fill(); }
            break;
          }
          case 'petal': {
            a = fade(o, 0.08, 0.65);
            var fl = Math.cos(o.flip);
            ctx.translate(o.x, o.y); ctx.rotate(o.rot); ctx.scale(Math.max(0.25, Math.abs(fl)) * (fl < 0 ? -1 : 1), 1);
            var s2 = o.s;
            ctx.globalAlpha = a;
            ctx.fillStyle = o.col;
            ctx.beginPath();
            ctx.moveTo(0, s2);
            ctx.bezierCurveTo(-s2 * 1.0, s2 * 0.35, -s2 * 0.85, -s2 * 0.65, -s2 * 0.22, -s2 * 0.8);
            ctx.quadraticCurveTo(0, -s2 * 0.5, s2 * 0.22, -s2 * 0.8);
            ctx.bezierCurveTo(s2 * 0.85, -s2 * 0.65, s2, s2 * 0.35, 0, s2);
            ctx.closePath(); ctx.fill();
            ctx.strokeStyle = 'rgba(236,120,170,.45)'; ctx.lineWidth = 0.6; ctx.stroke();
            ctx.strokeStyle = 'rgba(255,255,255,.55)'; ctx.lineWidth = 0.6;
            ctx.beginPath(); ctx.moveTo(0, s2 * 0.8); ctx.lineTo(0, -s2 * 0.4); ctx.stroke();
            break;
          }
          case 'bfly': {
            a = fade(o, 0.1, 0.72);
            var s3 = o.s;
            var open = 0.3 + 0.7 * Math.abs(Math.cos(o.flap));
            ctx.translate(o.x, o.y);
            ctx.rotate(o.dir * 0.18 + Math.sin(o.age * 4.2 + o.ph) * 0.12);
            ctx.globalAlpha = a;
            for (var side = -1; side <= 1; side += 2) {
              ctx.save();
              ctx.scale(side * open, 1);
              ctx.fillStyle = o.cols[0];
              ctx.beginPath();
              ctx.moveTo(0, -s3 * 0.05);
              ctx.bezierCurveTo(s3 * 0.25, -s3 * 1.05, s3 * 1.25, -s3 * 0.95, s3 * 1.0, -s3 * 0.2);
              ctx.bezierCurveTo(s3 * 0.85, s3 * 0.12, s3 * 0.3, s3 * 0.08, 0, -s3 * 0.05);
              ctx.closePath(); ctx.fill();
              ctx.fillStyle = o.cols[1];
              ctx.beginPath();
              ctx.moveTo(0, s3 * 0.02);
              ctx.bezierCurveTo(s3 * 0.95, s3 * 0.0, s3 * 0.95, s3 * 0.85, s3 * 0.3, s3 * 0.78);
              ctx.bezierCurveTo(s3 * 0.08, s3 * 0.62, 0, s3 * 0.35, 0, s3 * 0.02);
              ctx.closePath(); ctx.fill();
              ctx.fillStyle = 'rgba(255,255,255,.55)';
              ctx.beginPath(); ctx.arc(s3 * 0.62, -s3 * 0.45, s3 * 0.14, 0, Math.PI * 2); ctx.fill();
              ctx.restore();
            }
            ctx.fillStyle = '#6b4a6e';
            ctx.beginPath(); ctx.ellipse(0, s3 * 0.02, s3 * 0.09, s3 * 0.46, 0, 0, Math.PI * 2); ctx.fill();
            ctx.strokeStyle = '#6b4a6e'; ctx.lineWidth = 0.7; ctx.lineCap = 'round';
            ctx.beginPath(); ctx.moveTo(0, -s3 * 0.38); ctx.quadraticCurveTo(-s3 * 0.2, -s3 * 0.7, -s3 * 0.34, -s3 * 0.78);
            ctx.moveTo(0, -s3 * 0.38); ctx.quadraticCurveTo(s3 * 0.2, -s3 * 0.7, s3 * 0.34, -s3 * 0.78); ctx.stroke();
            break;
          }
          case 'ripple': {
            var e1 = easeOut(u);
            var rr = 4 + o.R * e1;
            a = (1 - u) * (1 - u * 0.3);
            ctx.lineCap = 'round';
            // äußerer Pink-Ring
            ctx.globalAlpha = Math.min(1, a * 1.15);
            ctx.shadowColor = 'rgba(255,107,181,.95)'; ctx.shadowBlur = 10;
            ctx.strokeStyle = '#FF6BB5'; ctx.lineWidth = 2.4 * (1 - u * 0.55);
            ctx.beginPath(); ctx.arc(o.x, o.y, rr, 0, Math.PI * 2); ctx.stroke();
            // innerer Cyan-Ring
            var u2 = Math.max(0, (o.age - 0.1) / (o.life - 0.1));
            var rr2 = 3 + o.R * 0.68 * easeOut(u2);
            ctx.globalAlpha = a * 0.85 * (o.age > 0.1 ? 1 : 0);
            ctx.shadowColor = 'rgba(103,243,255,.95)';
            ctx.strokeStyle = '#C8FBFF'; ctx.lineWidth = 2.0 * (1 - u * 0.55);
            ctx.beginPath(); ctx.arc(o.x, o.y, rr2, 0, Math.PI * 2); ctx.stroke();
            ctx.shadowBlur = 0;
            // feiner weißer Kernblitz am Anfang
            if (u < 0.3) glowDot(o.x, o.y, 14 * (1 - u / 0.3) + 4, 'rgba(255,255,255,.8)', (1 - u / 0.3) * 0.7);
            break;
          }
        }
        ctx.restore();
      }
      ctx.globalAlpha = 1;
    }

    function frame(ts) {
      raf = 0;
      var dt = last ? Math.min(0.05, (ts - last) / 1000) : 0.016;
      last = ts;
      step(dt);
      draw();
      if (items.length) raf = requestAnimationFrame(frame);
      else { last = 0; if (ctx) ctx.clearRect(0, 0, W, H); }
    }
    function kick() {
      if (!raf && !document.hidden) { last = 0; raf = requestAnimationFrame(frame); }
    }

    function onTapEgg(e) {
      if (reduceMotion) return;
      if (e.isPrimary === false) return;
      var tg = e.target;
      if (tg && tg.nodeType !== 1) tg = tg.parentElement;
      if (tg && tg.closest && tg.closest(GUARD)) return;
      if (!ensureCanvas()) return;
      var rect = canvas.getBoundingClientRect();
      spawn(e.clientX - rect.left, e.clientY - rect.top);
      kick();
    }
    var rt;
    function onResize() { clearTimeout(rt); rt = setTimeout(resize, 150); }
    function onVis() {
      if (document.hidden) { if (raf) cancelAnimationFrame(raf); raf = 0; }
      else if (items.length) kick();
    }
    function teardownTapEggs(e) {
      if (e && e.persisted) return;
      window.removeEventListener('pointerdown', onTapEgg);
      window.removeEventListener('resize', onResize);
      document.removeEventListener('visibilitychange', onVis);
      window.removeEventListener('pagehide', teardownTapEggs);
      if (raf) cancelAnimationFrame(raf);
      raf = 0; last = 0;
      items.length = 0;
      if (canvas && canvas.parentNode) canvas.parentNode.removeChild(canvas);
      canvas = null; ctx = null;
      window.__inaTapEggs = false;
    }
    window.addEventListener('pointerdown', onTapEgg, { passive: true });
    window.addEventListener('resize', onResize);
    document.addEventListener('visibilitychange', onVis);
    window.addEventListener('pagehide', teardownTapEggs);
  }

  // Vorschau-Parameter (?season=…, &seasonDate=…) beim DE • EN-Wechsel mitnehmen,
  // damit die Vorschau nach dem Sprachwechsel im selben Saison-Modus bleibt.
  function keepPreviewParams() {
    var keep;
    try {
      var q = new URLSearchParams(location.search);
      keep = new URLSearchParams();
      ['season', 'seasonDate', 'neon'].forEach(function (k) { if (q.has(k)) keep.set(k, q.get(k)); });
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
