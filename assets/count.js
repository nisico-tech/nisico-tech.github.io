/* global window, document, location, navigator, URLSearchParams, URL, fetch, crypto, addEventListener, removeEventListener */
// The one visit counter of nisico.eu (owner, 11 Dec 2026: "how many visit, click to enrol, drop off"; 22 Dec 2026: count
// the whole site and keep our own tests out). Inlined into the partner pages by their build.mjs, and served as
// /assets/count.js for every other counted page (build.py here). PostHog EU, our shared NISICO project, with the public
// client key (not a secret). No cookies, no PostHog script, no person profiles, no field values: only the event name, the
// step, the language, the UTM tags and code of our emails, and the name of the site the visitor came from. A random visit
// id lives in memory and travels to the form in the join link (?v=). Nothing is stored on a visitor's device; the only
// thing read is the mark our own team puts on its own devices at /echipa/, so that we can be left out of the numbers.
// Off with Do Not Track, Global Privacy Control, ?notrack=1, and anywhere but nisico.eu (local builds).
(function () {
  const KEY = "phc_o2WNA6fD5cdziXQKShLePBB7hks4zf89K3nF94uW3wpz", APP = "nisico_site", HOST = "https://eu.i.posthog.com";
  const q = new URLSearchParams(location.search);
  const off = !KEY || !/^(www\.)?nisico\.eu$/.test(location.hostname) || navigator.doNotTrack === "1" || window.doNotTrack === "1" || navigator.globalPrivacyControl === true || q.get("notrack") === "1";
  const rand = function () { const a = new Uint8Array(9); crypto.getRandomValues(a); return Array.from(a, function (b) { return (b % 36).toString(36); }).join("") + Date.now().toString(36); };
  const v = /^[a-z0-9]{12,24}$/.test(q.get("v") || "") ? q.get("v") : rand();
  const carry = {};
  ["utm_source", "utm_medium", "utm_campaign", "utm_content"].forEach(function (k) { const x = q.get(k); if (x && /^[\w.-]{1,40}$/.test(x)) carry[k] = x; });
  if (/^[a-z0-9]{4,6}$/.test(q.get("r") || "")) carry.r = q.get("r");
  /** person, team (our own devices and test codes) or auto (a robot or our automated checks). The browser name itself is never sent. */
  function traffic() {
    let mark = false;
    try { mark = window.localStorage.getItem("nisico-team") === "1"; } catch { /* no storage: not ours */ }
    if (mark || /^(t\d|test)/.test(q.get("r") || "")) return "team";
    return navigator.webdriver || /bot|crawl|spider|slurp|lighthouse|preview|headless/i.test(navigator.userAgent || "bot") ? "auto" : "person";
  }
  /** Only the name of the site the visitor came from ("google.com"), never the address. */
  function from() {
    try { const h = new URL(document.referrer).hostname.replace(/^www\./, ""); return h === "nisico.eu" ? "" : h.slice(0, 60); } catch { return ""; }
  }
  const who = traffic(), came = from();
  function track(event, props) {
    if (off) return;
    const p = { app: APP, traffic: who, lang: document.documentElement.lang, page: location.pathname, $current_url: location.origin + location.pathname, $process_person_profile: false };
    if (document.documentElement.dataset.line) p.line = document.documentElement.dataset.line;
    if (came) p.came_from = came;
    Object.keys(carry).forEach(function (k) { p[k === "r" ? "ref" : k] = carry[k]; });
    Object.keys(props || {}).forEach(function (k) { p[k] = props[k]; });
    try {
      fetch(HOST + "/i/v0/e/", { method: "POST", keepalive: true, mode: "no-cors", headers: { "content-type": "text/plain" }, body: JSON.stringify({ api_key: KEY, event: event, distinct_id: v, properties: p, timestamp: new Date().toISOString() }) }).catch(function () {});
    } catch { /* never break the page */ }
  }
  /** The join link keeps the visit id and the email's tags, so one funnel spans page and form. */
  function link(href) {
    const u = new URL(href, location.href);
    u.searchParams.set("v", v);
    Object.keys(carry).forEach(function (k) { u.searchParams.set(k, carry[k]); });
    return u.pathname + u.search;
  }
  // The first scroll, tap or key: email scanners open links but never use the page, so "used" is the honest visit count.
  const USE = ["pointerdown", "keydown", "wheel", "touchmove"];
  function used(e) {
    if (!e.isTrusted) return;
    USE.forEach(function (k) { removeEventListener(k, used, true); });
    track("page_used");
  }
  USE.forEach(function (k) { addEventListener(k, used, { capture: true, passive: true }); });
  // A tap on a store link: which store and which app.
  addEventListener("click", function (e) {
    const a = e.target && e.target.closest ? e.target.closest("a[href]") : null;
    const store = a && { "play.google.com": "play", "apps.apple.com": "apple" }[a.hostname];
    if (store) track("store_click", { store: store, to: (a.search.match(/[?&]id=([\w.]+)/) || a.pathname.match(/(id\d+)/) || ["", ""])[1] });
  }, true);
  window.ppTrack = { track: track, link: link, off: off };
})();
/* global window, document */
// Added after track.js in /assets/count.js: one page_view, and a link to what we count at the end of the page.
(function () {
  window.ppTrack.track("page_view");
  const ro = document.documentElement.lang === "ro";
  const a = document.createElement("a");
  a.href = ro ? "/ce-masuram/" : "/what-we-count/";
  a.textContent = ro ? "Ce măsurăm pe site" : "What we count on this site";
  a.style.cssText = "color:inherit;font-size:13px;text-decoration:underline;display:inline-block;padding:12px 0";
  function put() {
    const all = document.querySelectorAll("footer"), last = all[all.length - 1];
    if (last) return (last.querySelector(".fl") || last).append(" ", a);
    const links = document.querySelector("p.links"); // Pastil Pets home: a row of links instead of a footer
    if (links) return links.append(" · ", a);
    const p = document.createElement("p");
    p.style.cssText = "text-align:center;margin:0;opacity:.75";
    p.append(a);
    document.body.append(p);
  }
  if (document.readyState === "loading") document.addEventListener("DOMContentLoaded", put); else put();
})();
