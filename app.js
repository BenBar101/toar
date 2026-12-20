{
const $ = s => document.querySelector(s), $$ = s => [...document.querySelectorAll(s)];
const el = (tag, props = {}, ...kids) => { const n = Object.assign(document.createElement(tag), props); n.append(...kids); return n; };

/* this page's words (text/<language>.txt), and how its language writes dates */
const T = JSON.parse($("#words").textContent), LANG = document.documentElement.lang;
const LOCALE = { he: "he-IL", en: "en-GB", ar: "ar-IL-u-nu-latn", ru: "ru-RU", es: "es-ES", fr: "fr-FR", hi: "hi-IN-u-nu-latn", zh: "zh-CN" }[LANG];
const say = (line, words) => line.replace(/\{(\w+)\}/g, (_, key) => words[key]);
const store = (key, value) => { try { value === null ? localStorage.removeItem(key) : localStorage.setItem(key, value); } catch {} };

/* ── motion: off when the device asks for less of it, or with the button at the top ── */
const less = matchMedia("(prefers-reduced-motion:reduce)"), still = $("#still"), page = document.documentElement;
const calm = () => less.matches || page.classList.contains("still");
const onMotion = [];
function showStill() {
  const off = page.classList.contains("still");
  still.hidden = less.matches;
  still.querySelector("span").textContent = still.title = off ? still.dataset.play : still.dataset.stop;
}
still.onclick = () => { store("toar-still", page.classList.toggle("still") ? "1" : null); showStill(); onMotion.forEach(f => f()); };
less.addEventListener("change", () => { showStill(); onMotion.forEach(f => f()); });
showStill();

/* ── the links at the top glide to their place on this same page ── */
const eager = part => part.querySelectorAll("img[loading=lazy]").forEach(i => { i.loading = "eager"; });
const placeOf = a => document.getElementById(a.hash.slice(1));
$$('a[href^="#"]').forEach(a => a.addEventListener("pointerenter", () => { const to = placeOf(a); if (to) eager(to); }, { passive: true }));
document.addEventListener("click", e => {
  const a = e.target.closest('a[href^="#"]'), to = a && placeOf(a);
  if (!to || e.ctrlKey || e.metaKey || e.shiftKey || e.button) return;
  e.preventDefault();
  eager(to);
  if (to.tagName === "DETAILS") to.open = true;
  history.replaceState(null, "", to.id === "top" ? location.pathname + location.search : a.hash);
  to.scrollIntoView({ behavior: calm() ? "instant" : "smooth", block: "start" });
  /* the keyboard and the screen reader go there too */
  to.tabIndex = -1; to.focus({ preventScroll: true });
});
/* the pictures of the two parts most people jump to are ready before they ask */
addEventListener("load", () => { if (!navigator.connection?.saveData) (window.requestIdleCallback || setTimeout)(() => ["iphone", "ipad"].forEach(id => eager(document.getElementById(id)))); });

/* on a phone the three screens slide sideways, with the arrow keys as well */
const shots = $(".shots");
new ResizeObserver(() => { shots.tabIndex = shots.scrollWidth > shots.clientWidth + 1 ? 0 : -1; }).observe(shots);

/* ── languages: the choice is remembered on this device, and the visitor stays at the same part ── */
const langs = $("#lang");
langs.addEventListener("click", e => {
  const a = e.target.closest("a"); if (!a) return;
  store("toar-lang", a.lang);
  const here = $$("main > section[id]").filter(p => p.getBoundingClientRect().top < innerHeight / 2).pop();
  if (here && here.id !== "top") a.hash = here.id;
});
document.addEventListener("click", e => { if (!langs.contains(e.target)) langs.open = false; });
langs.addEventListener("keydown", e => { if (e.key === "Escape" && langs.open) { langs.open = false; langs.querySelector("summary").focus(); } });

$("#lk-date").textContent = new Date().toLocaleDateString(LOCALE, { weekday: "long", day: "numeric", month: "long" });

/* ── the events, dated from today so "tomorrow" is always tomorrow ── */
const EVENTS = [1, 3, 7].map((days, i) => [days, ...T["e" + (i + 1)].split(" | ")]);
const when = days => { const t = new Intl.RelativeTimeFormat(LOCALE, { numeric: "auto" }).format(days, "day"); return t[0].toLocaleUpperCase(LANG) + t.slice(1); };
const dayFrom = n => { const d = new Date(); d.setDate(d.getDate() + n); return d; };
function card([days, name, course], hide) {
  const d = dayFrom(days);
  const li = el("div", { className: "ev " + (days <= 1 ? "red" : days <= 3 ? "yellow" : "") });
  const time = el("time", {}, el("b", { textContent: d.getDate() }), el("span", { textContent: d.toLocaleDateString(LOCALE, { month: "short" }) }), el("span", { textContent: "23:59" }));
  const side = el("span", { className: "tags2" }, el("span", { className: "pill", textContent: when(days) }));
  if (hide) side.append(el("button", { type: "button", textContent: "×", ariaLabel: say(T.hide, { name }), onclick: hide }));
  li.append(time, el("strong", { textContent: name }), side, el("small", { textContent: course }));
  return li;
}
const hidden = new Set(), own = [];
const iso = d => `${d.getFullYear()}-${String(d.getMonth() + 1).padStart(2, "0")}-${String(d.getDate()).padStart(2, "0")}`;
/* the calendar beside the list: this week and the two after it, with the same events */
function drawMonth(left) {
  const start = dayFrom(-new Date().getDay()), end = new Date(start); end.setDate(end.getDate() + 20);
  const name = d => d.toLocaleDateString(LOCALE, { month: "long" });
  $("#cal-month").textContent = name(start) === name(end) ? name(start) : `${name(start)}–${name(end)}`;
  const by = {}; left.forEach(e => (by[iso(dayFrom(e[0]))] ??= []).push(e));
  $("#month").replaceChildren(...Array.from({ length: 7 }, (_, i) => { const d = new Date(2026, 1, 1 + i); return el("b", { textContent: d.toLocaleDateString(LOCALE, { weekday: LANG === "he" || LANG === "ar" || LANG === "zh" ? "narrow" : "short" }).replace(/[׳.]/g, "") }); }), ...Array.from({ length: 21 }, (_, i) => {
    const d = new Date(start); d.setDate(d.getDate() + i);
    const cell = el("div", { className: iso(d) === iso(new Date()) ? "today" : iso(d) < iso(new Date()) ? "past" : "" }, el("span", { textContent: d.getDate() }));
    (by[iso(d)] || []).forEach(e => cell.append(el("i", { className: own.includes(e) ? "mine" : "", textContent: e[1] })));
    return cell;
  }));
}
function drawEvents() {
  const list = $("#events"), left = [...EVENTS, ...own].filter(e => !hidden.has(e)).sort((a, b) => a[0] - b[0]);
  list.replaceChildren(...left.map(e => card(e, () => { hidden.add(e); drawEvents(); ($("#events button") || $("#restore")).focus(); })));
  if (!left.length) list.append(el("p", { textContent: T.empty }));
  $("#restore").hidden = !hidden.size;
  drawMonth(left);
}
$("#restore").onclick = () => { hidden.clear(); drawEvents(); $("#events button").focus(); };
drawEvents();
$("#add-date").min = iso(dayFrom(0)); $("#add-date").value = iso(dayFrom(2));
function addEvent() {
  const name = $("#add-name").value.trim(), day = $("#add-date").value;
  if (!name || !day) { (name ? $("#add-date") : $("#add-name")).focus(); return; }
  const days = Math.round((new Date(day + "T00:00") - new Date(iso(dayFrom(0)) + "T00:00")) / 864e5);
  if (days < 0) { $("#add-date").focus(); return; }
  own.push([days, name, T.own]); $("#add-name").value = ""; drawEvents();
  $("#said").textContent = `${name}, ${when(days)}`;
}
$("#add").onclick = addEvent;
$("#add-name").onkeydown = e => { if (e.key === "Enter") addEvent(); };

/* ── the Moodle home page with the extension: the same events ── */
$("#board").append(...EVENTS.map(e => card(e)));

/* ── the quiz from the material, and handing in from the iPad: the screens of each, played once when they come into view ── */
for (const box of $$(".share")) {
  const steps = [...box.querySelectorAll("ol button")], screens = [...box.querySelectorAll(".scr")];
  let playing, chosen = false;
  const show = (n, auto) => {
    clearTimeout(playing);
    box.classList.toggle("auto", !!auto);
    steps.forEach((b, i) => b.setAttribute("aria-pressed", i === n));
    screens.forEach((s, i) => s.classList.toggle("on", i === n));
    if (auto && n < steps.length - 1) playing = setTimeout(() => show(n + 1, true), 2800);
    box.dispatchEvent(new CustomEvent("step", { detail: n }));
  };
  steps.forEach((b, i) => b.onclick = () => { chosen = true; box.querySelector("figure").ariaLive = "polite"; show(i); });
  onMotion.push(() => { if (calm()) { clearTimeout(playing); box.classList.remove("auto"); chosen = true; } });
  const ready = () => Promise.allSettled([...box.querySelectorAll("img")].map(i => { i.loading = "eager"; return i.decode(); }));
  /* only for someone who stopped here, not for one gliding past to a further part */
  let stay;
  const seen = new IntersectionObserver(([e]) => {
    clearTimeout(stay);
    if (e.isIntersecting) stay = setTimeout(() => { seen.disconnect(); if (!calm()) ready().then(() => chosen || show(0, true)); }, 350);
  }, { threshold: .6 });
  seen.observe(box.querySelector("figure"));
}

/* ── the quiz, as the student's own AI runs it: one open question at a time, an answer typed,
   then right or not, why, and where in the files it is. A drawing: the answers are sample ones. ── */
const quiz = $("#quiz"), draft = $("#draft"), send = $("#send"), finger = $(".ch-tap");
let turn = 0, timers = [];
const later = (ms, f) => timers.push(setTimeout(f, ms));
const stop = () => { timers.forEach(clearTimeout); timers = []; finger.classList.remove("go"); };
const bubble = (cls, ...parts) => { const p = document.createElement("p"); p.className = cls; p.append(...parts); quiz.append(p); quiz.parentElement.scrollTop = 1e6; return p; };
function asks(n) {
  const [question] = T["q" + n].split(" | ");
  bubble("ch-ai", Object.assign(document.createElement("small"), { textContent: say(T.qn, { n }) }), question);
}
/* the box holds the sample answer, ready to send; while the quiz plays itself it starts empty and is typed */
function ready(empty) {
  const next = T["q" + (turn + 1)].split(" | ");
  draft.textContent = next[1] && !empty ? next[1] : T.qtype; draft.classList.toggle("empty", !next[1] || !!empty);
  send.textContent = next[1] ? "↑" : "↺"; send.ariaLabel = next[1] ? T.qsend : T.qagain;
}
function start(empty) { quiz.replaceChildren(); turn = 0; asks(1); ready(empty); }
function answer(empty) {
  const [, said, mark, why] = T["q" + (turn + 1)].split(" | ");
  if (!said) return start();
  bubble("ch-me", said);
  draft.textContent = ""; send.disabled = true;
  later(calm() ? 0 : 700, () => {
    bubble("ch-ai", Object.assign(document.createElement("b"), { textContent: (mark === "+" ? T.qok : T.qno) + " " }), why);
    asks(++turn + 1); ready(empty); send.disabled = false;
  });
}
send.onclick = () => { stop(); answer(); };
function play() {
  stop(); start(true);
  const round = () => {
    const said = T["q" + (turn + 1)].split(" | ")[1];
    if (!said) return ready();
    let n = 0;
    const type = () => {
      draft.classList.remove("empty"); draft.textContent = said.slice(0, ++n);
      if (n < said.length) return later(32, type);
      finger.style.left = send.offsetLeft + send.offsetWidth / 2 + "px"; finger.style.top = send.offsetTop + send.offsetHeight / 2 + "px";
      later(250, () => finger.classList.add("go"));
      later(1000, () => { finger.classList.remove("go"); answer(true); later(3600, round); });
    };
    later(1100, type);
  };
  round();
}
$("#coach .share").addEventListener("step", e => { if (e.detail === 2 && !calm()) play(); else { stop(); if (!quiz.children.length || send.disabled) start(); } });
onMotion.push(() => { if (calm()) { stop(); start(); } });
start();

/* ── institutions: the page wears the scheme Toar wears there ── */
const SCHEMES = { green: ["#0f6b55", "#0f6b55", "#e6f3ef", "#cfe6df"], navyGold: ["#002147", "#0b3a75", "#e8eef7", "#c9d4e1"], royalMint: ["#0f2d96", "#0f2d96", "#e9edfb", "#cad1e8"], orange: ["#be550c", "#b44d09", "#fdf0e5", "#eed8c9"], sky: ["#1477c9", "#0a6cc4", "#e5f2fd", "#c9dff2"], crimson: ["#b0052a", "#b0052a", "#fde8eb", "#eec8d0"], indigo: ["#3e48ce", "#3a43c4", "#eceefc", "#d4d6f2"], teal: ["#0a7880", "#0a7880", "#e2f4f5", "#c9e1e3"], blue: ["#1d4ed8", "#1d4ed8", "#e8efff", "#cdd8f6"], purple: ["#6d28d9", "#6d28d9", "#f1eaff", "#dfd0f7"] };
const schools = $$("#list button");
schools.forEach(b => b.onclick = () => {
  const on = b.getAttribute("aria-pressed") !== "true";
  schools.forEach(x => x.setAttribute("aria-pressed", on && x === b));
  const [title, accent, soft, muted] = SCHEMES[on ? b.dataset.p : "green"], root = document.documentElement.style;
  root.setProperty("--title", title); root.setProperty("--accent", accent); root.setProperty("--soft", soft); root.setProperty("--muted", muted);
  $('meta[name="theme-color"]').content = title;
  const out = $("#picked"), name = b.firstChild.textContent;
  out.hidden = !on;
  if (!on) return;
  const [before, after] = say("app" in b.dataset ? T.apponly : T.works, { name, site: "\n" }).split("\n");
  out.replaceChildren(before, ...(after === undefined
    ? [" ", el("a", { href: "https://apps.apple.com/il/app/id6767940896", textContent: "App Store" })]
    : [el("bdi", { dir: "ltr", textContent: b.dataset.h }), after + " ", el("a", { href: "#get", textContent: T.install })]));
});
const fold = s => s.toLowerCase().replace(/["'״׳\-–.]/g, " ").replace(/\s+/g, " ").trim();
$("#find").oninput = e => {
  const words = fold(e.target.value).split(" ").filter(Boolean);
  let n = 0;
  schools.forEach(b => { const text = fold(`${b.textContent} ${b.dataset.a} ${b.dataset.h}`), hit = words.every(w => text.includes(w)); b.hidden = !hit; n += hit; });
  $("#none").hidden = n > 0;
};

/* ── the price in every language Toar speaks: the coin keeps rolling down, twice around, and rests
   on ₪ in this page's own language ── */
const COINS = [["₪", T.free, LANG], ...[["₪", "בחינם", "he"], ["$", "Free", "en"], ["€", "Gratis", "es"], ["₽", "Бесплатно", "ru"], ["₹", "मुफ़्त", "hi"], ["€", "Gratuit", "fr"], ["¥", "免费", "zh"], ["د.إ", "مجانًا", "ar"]].filter(c => c[2] !== LANG)];
const reel = $(".reel"), free = $("#free");
let coin = 0, rolls = 0, timer = 0;
function roll() {
  coin = (coin + 1) % COINS.length;
  const [sign, word, lang] = COINS[coin], old = reel.lastElementChild, next = el("i", { textContent: sign, className: sign.length > 1 ? "long" : "" });
  const move = { duration: 520, easing: "cubic-bezier(.3,1.25,.5,1)", fill: "both" };
  reel.append(next);
  next.animate({ translate: ["0 -110%", "0 0"] }, move);
  old.animate({ translate: ["0 0", "0 110%"] }, { ...move, easing: "ease-in", duration: 320 }).finished.then(() => old.remove());
  free.textContent = word; free.lang = lang;
  free.animate({ translate: ["0 -60%", "0 0"], opacity: [0, 1] }, { duration: 320, easing: "ease-out" });
  if (++rolls >= COINS.length * 2) { clearInterval(timer); timer = 0; }
}
let priceSeen = false;
const rolling = () => {
  clearInterval(timer); timer = 0;
  if (priceSeen && !calm()) { rolls = coin ? coin - COINS.length : 0; timer = setInterval(roll, 1100); }
};
onMotion.push(rolling);
new IntersectionObserver(([e]) => { priceSeen = e.isIntersecting; rolling(); }, { threshold: .6 }).observe($("#zero"));

/* ── the first button is for the visitor's own browser ── */
const ua = navigator.userAgent, ctas = $$("[data-cta]"), more = $("[data-cta-more]");
const go = (href, text) => ctas.forEach(c => { c.href = href; c.textContent = text; });
const ios = /iPhone|iPad|iPod/.test(ua) || (/Macintosh/.test(ua) && navigator.maxTouchPoints > 1);
if (ios) { $("#last-cta").prepend($("#last-cta").lastChild); go("https://apps.apple.com/il/app/id6767940896", T.ios); more.textContent = T["ios.more"]; }
else if (/Android/.test(ua)) { go("#get", T.android); more.textContent = T["android.more"]; }
else if (/Firefox\//.test(ua)) { go("https://addons.mozilla.org/firefox/addon/lemida-lean/", T.firefox); Object.assign($("[data-ext]"), { href: "https://addons.mozilla.org/firefox/addon/lemida-lean/", textContent: T.firefox }); more.textContent = T["firefox.more"]; }
}
