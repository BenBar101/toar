/* Counts visits, so we know which part makes people leave or go and install. One opening of the page
   gets a made-up number that is never saved; nothing typed here is sent; nobody is counted whose
   browser asks not to be tracked. What may be sent is listed again on the server (server/lib/site.js),
   and told to visitors in the privacy part (q5 in text/): change them together. */
(() => {
  const SEND_TO = "https://toar-insights.vercel.app/api/site";
  if (location.hostname !== "benbar101.github.io" || navigator.webdriver || navigator.globalPrivacyControl || navigator.doNotTrack === "1" || !crypto.randomUUID) return;

  const ua = navigator.userAgent, touch = navigator.maxTouchPoints > 1;
  const system = /iPhone|iPad|iPod/.test(ua) || (/Macintosh/.test(ua) && touch) ? "ios" : /Android/.test(ua) ? "android" : /Mac/.test(ua) ? "mac" : /Windows/.test(ua) ? "windows" : "other";
  const device = /iPhone|iPod/.test(ua) || (system === "android" && /Mobile/.test(ua)) ? "phone" : system === "ios" || system === "android" ? "tablet" : "computer";
  const browser = /Edg/.test(ua) ? "edge" : /Firefox|FxiOS/.test(ua) ? "firefox" : /Chrome|CriOS/.test(ua) ? "chrome" : /Safari/.test(ua) ? "safari" : "other";
  const first = (navigator.language || "").toLowerCase().split("-")[0].replace("iw", "he");

  /* the kind of site, never its address; ?from=whatsapp in a link we share says it outright */
  const KINDS = { search: /google\.|bing\.|duckduckgo|yahoo|yandex|ecosia/, whatsapp: /whatsapp|wa\.me/, instagram: /instagram/, facebook: /facebook|fb\./, telegram: /telegram|^t\.me/, reddit: /reddit/, store: /apps\.apple|play\.google|chromewebstore|addons\.mozilla/, github: /github\.com/ };
  let host = "";
  try { host = sessionStorage.getItem("toar-from") || ""; sessionStorage.removeItem("toar-from"); } catch {}
  try { host ||= document.referrer && new URL(document.referrer).hostname; } catch {}
  const told = new URLSearchParams(location.search).get("from");
  const kind = told in KINDS ? told : !host || host === location.hostname ? "direct" : ["store", ...Object.keys(KINDS)].find(k => KINDS[k].test(host)) || "other";

  const about = { language: document.documentElement.lang, browser_language: ["he", "en", "ar", "ru", "es", "fr", "hi", "zh"].includes(first) ? first : "other", device, system, browser, came_from: kind };
  const visit = crypto.randomUUID();
  let queue = [], shown = 0, since = document.hidden ? 0 : performance.now(), started = false, toStore = false;
  const seconds = () => Math.min(7200, Math.round((shown + (since ? performance.now() - since : 0)) / 1000));
  const add = (name, facts = {}) => queue.push({ id: crypto.randomUUID(), name, at: Date.now(), ...facts });
  function send() {
    if (!queue.length) return;
    const now = Date.now(), events = queue.splice(0, 40).map(({ at, ...event }) => ({ ...event, ago: Math.min(3.6e6, now - at) }));
    navigator.sendBeacon(SEND_TO, JSON.stringify({ visit, about, events }));
  }

  /* a part is seen when it stays at the middle of the screen for a second */
  const parts = [...document.querySelectorAll("main > section")], seen = new Set(), nameOf = p => p.id || p.dataset.part;
  let part = "top", dwell;
  function reach(name) {
    if (seen.has(name)) return;
    seen.add(name); add("site_part_seen", { part: name, order: seen.size, seconds: seconds() });
  }
  const watch = new IntersectionObserver(all => {
    const at = all.filter(e => e.isIntersecting).pop(); if (!at) return;
    clearTimeout(dwell);
    const name = nameOf(at.target);
    dwell = setTimeout(() => { part = name; if (started) reach(name); }, 1000);
  }, { rootMargin: "-50% 0px -50% 0px" });
  parts.forEach(p => watch.observe(p));

  const start = () => { if (started || document.hidden) return; started = true; add("site_opened"); reach(part); setTimeout(send, 1500); };
  setTimeout(start, 1000);
  setInterval(send, 10000);

  const STORES = { chrome: "chromewebstore.google.com", firefox: "addons.mozilla.org", appstore: "apps.apple.com" }, pressed = new Set();
  document.addEventListener("click", e => {
    const on = e.target.closest("a, button, summary"); if (!on) return;
    const where = on.closest("main > section"), from = where ? nameOf(where) : part;
    const shop = on.hostname && Object.keys(STORES).find(s => STORES[s] === on.hostname);
    if (shop) {
      toStore = true;
      add("site_store", { store: shop === "appstore" && on.textContent.trim() === "Safari" ? "safari" : shop, part: from, seconds: seconds() });
      return send();
    }
    const hash = on.hash && on.getAttribute("href").startsWith("#") ? on.hash.slice(1) : "";
    const target = on.closest(".jump") ? "jump" : on.closest("#lang") ? (on.lang ? "language" : "") : on.closest(".top nav") ? "menu" : on.closest("#list") ? "school"
      : on.protocol === "mailto:" ? "mail" : /privacy/.test(on.pathname || "") ? "policy" : hash === "get" ? "install" : on.closest(".share") ? "steps" : on.closest(".demo") ? "demo" : "";
    const key = [target, from, hash, on.lang].join();
    if (!target || pressed.has(key)) return;
    pressed.add(key); add("site_clicked", { target, part: from, to: target === "language" ? on.lang : hash });
  }, true);

  document.addEventListener("visibilitychange", () => {
    if (!document.hidden) { since = performance.now(); start(); return; }
    if (since) { shown += performance.now() - since; since = 0; }
    if (!started) return;
    add("site_left", { part, parts_seen: seen.size, seconds: seconds(), to_store: toStore });
    send();
  });
})();
