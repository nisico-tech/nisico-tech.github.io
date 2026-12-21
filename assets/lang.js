/* nisico.eu: show every page in the visitor's language (owner, 21 Dec 2026).
   Order: the language the visitor picked on a language link, then the language of the visitor's country (from the time
   zone), then the browser's languages, then English. Only pages that declare their translations with
   <link rel="alternate" hreflang> are switched; a page without a translation stays as it is. Crawlers are never
   redirected, and ?stay keeps the page. Loaded in <head> on every page with translations: /assets/lang.js. */
(function () {
  var KEY = "nisico-lang";
  // Time zone -> the country's language (only where one language is clear).
  var TZ = {
    "Europe/Bucharest": "ro", "Europe/Chisinau": "ro", "Europe/Berlin": "de", "Europe/Vienna": "de", "Europe/Busingen": "de",
    "Europe/Paris": "fr", "Europe/Monaco": "fr", "Europe/Madrid": "es", "Atlantic/Canary": "es", "Europe/Rome": "it",
    "Europe/Vatican": "it", "Europe/San_Marino": "it", "Europe/Warsaw": "pl", "Europe/Amsterdam": "nl", "Europe/Lisbon": "pt",
    "Atlantic/Madeira": "pt", "Atlantic/Azores": "pt", "Europe/Athens": "el", "Europe/Budapest": "hu", "Europe/Prague": "cs",
    "Europe/Bratislava": "sk", "Europe/Sofia": "bg", "Europe/Zagreb": "hr", "Europe/Ljubljana": "sl", "Europe/Stockholm": "sv",
    "Europe/Copenhagen": "da", "Europe/Oslo": "nb", "Europe/Helsinki": "fi", "Europe/Tallinn": "et", "Europe/Riga": "lv",
    "Europe/Vilnius": "lt", "Europe/Kyiv": "uk", "Europe/Kiev": "uk", "Europe/Istanbul": "tr", "Europe/Belgrade": "sr",
    "Europe/London": "en", "Europe/Dublin": "en", "Asia/Tokyo": "ja", "Asia/Seoul": "ko", "America/Sao_Paulo": "pt-BR",
    "America/Mexico_City": "es", "America/Bogota": "es", "America/Argentina/Buenos_Aires": "es", "America/Lima": "es",
    "America/Santiago": "es"
  };
  function norm(l) { return String(l || "").toLowerCase().replace("_", "-"); }
  // The best of the languages a page has: exact match first (pt-br), then the main language (pt-br -> pt, pt -> pt-br).
  function matcher(avail) {
    return function (l) {
      l = norm(l); if (!l) return null;
      if (avail.indexOf(l) >= 0) return l;
      var base = l.split("-")[0];
      if (avail.indexOf(base) >= 0) return base;
      for (var i = 0; i < avail.length; i++) if (avail[i].split("-")[0] === base) return avail[i];
      return null;
    };
  }
  function saved() { try { return localStorage.getItem(KEY) || localStorage.getItem("pastil-ph-lang"); } catch { return null; } }
  // Picked language, then the country's, then the browser's, then English, then the page's first language.
  function pick(avail) {
    avail = avail.map(norm);
    var find = matcher(avail), want = find(saved()), tz = "";
    try { tz = Intl.DateTimeFormat().resolvedOptions().timeZone; } catch { /* no storage or time zone: skip that step */ }
    if (!want) want = find(TZ[tz]);
    var nl = navigator.languages || [navigator.language];
    for (var j = 0; j < nl.length && !want; j++) want = find(nl[j]);
    return want || find("en") || avail[0];
  }
  // For pages that swap their words in place instead of having one URL per language.
  window.nisicoLang = pick;
  try {
    if (/bot|crawl|spider|slurp|lighthouse|preview|headless/i.test(navigator.userAgent)) return;
    var alts = {}, list = document.querySelectorAll('link[rel="alternate"][hreflang]');
    for (var i = 0; i < list.length; i++) {
      var h = norm(list[i].getAttribute("hreflang"));
      if (h !== "x-default") alts[h] = new URL(list[i].getAttribute("href"), location.href);
    }
    var hereUrl = location.origin + location.pathname, urlLangs = {};
    for (var k in alts) urlLangs[alts[k].origin + alts[k].pathname] = k;
    // Remember a language the visitor picks on a link to one of this page's translations.
    document.addEventListener("click", function (e) {
      var a = e.target && e.target.closest ? e.target.closest("a[href]") : null;
      if (!a) return;
      var u = new URL(a.getAttribute("href"), location.href), l = urlLangs[u.origin + u.pathname] || norm(a.getAttribute("hreflang"));
      if (l && l !== "x-default") try { localStorage.setItem(KEY, l); } catch { /* no storage or time zone: skip that step */ }
    }, true);
    var here = urlLangs[hereUrl] || norm(document.documentElement.lang), langs = Object.keys(alts);
    if (!here || langs.length < 2 || new URLSearchParams(location.search).has("stay")) return;
    var want = pick(langs);
    if (want && want !== matcher(langs)(here) && alts[want].origin + alts[want].pathname !== hereUrl)
      location.replace(alts[want].pathname + location.search + location.hash);
  } catch {
    /* an old browser keeps the page as it is */
  }
})();
