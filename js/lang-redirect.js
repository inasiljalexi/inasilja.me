/* lang-redirect.js (v008b)
 * Beim ersten Besuch: Browser-Hauptsprache Englisch + deutsche Seite + keine gespeicherte Wahl
 * → passende englische Seite (Abschnitt/#hash bleibt erhalten).
 * Klick auf DE/EN speichert die Wahl lokal ('lang-choice'); danach wird nie mehr dagegen umgeleitet.
 * Keine Umleitung für Bots/Crawler, nie von /en/ nach DE, keine Schleifen. Keine Cookies, kein Tracking.
 */
(function () {
    var KEY = 'lang-choice';
    var MAP = { '/': '/en/', '/index.html': '/en/', '/impressum': '/en/imprint', '/impressum.html': '/en/imprint', '/datenschutz': '/en/privacy', '/datenschutz.html': '/en/privacy' };

    function getChoice() { try { return window.localStorage.getItem(KEY); } catch (e) { return null; } }
    function setChoice(v) { try { window.localStorage.setItem(KEY, v); } catch (e) { /* z. B. privater Modus */ } }

    // 1. Wahl über den Umschalter merken (alle Seiten, DE + EN)
    document.addEventListener('click', function (ev) {
        var a = ev.target && ev.target.closest ? ev.target.closest('.lang-switch a[hreflang]') : null;
        if (!a) return;
        var l = a.getAttribute('hreflang');
        if (l === 'de' || l === 'en') setChoice(l);
    }, true);

    // 2. Erstbesuch-Umleitung (nur auf deutschen Seiten)
    try {
        if ((document.documentElement.lang || '').toLowerCase().indexOf('de') !== 0) return;
        var target = MAP[window.location.pathname];
        if (!target) return;
        if (getChoice()) return;
        var nav = window.navigator || {};
        if (nav.webdriver) return;
        if (/bot|crawl|spider|slurp|mediapartners|lighthouse|headless|facebookexternalhit|embedly|bingpreview|yandex|baidu|petalsearch|semrush|ahrefs/i.test(nav.userAgent || '')) return;
        var first = (nav.languages && nav.languages.length ? nav.languages[0] : nav.language) || '';
        if (first.toLowerCase().indexOf('en') !== 0) return;
        window.location.replace(target + window.location.search + window.location.hash);
    } catch (e) { /* im Zweifel nichts tun */ }
})();
