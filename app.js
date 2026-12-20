{
const $ = s => document.querySelector(s), $$ = s => [...document.querySelectorAll(s)];
const el = (tag, props = {}, ...kids) => { const n = Object.assign(document.createElement(tag), props); n.append(...kids); return n; };

/* ── the events, dated from today so "tomorrow" is always tomorrow ── */
const EVENTS = [[1, "תרגיל 7", "אלגברה לינארית 1"], [3, "עבודה 3: רגרסיה", "מבוא לסטטיסטיקה"], [7, "תרגיל בית 5", "מבוא למדעי המחשב"], [10, "סיכום מאמר: קונפורמיות", "פסיכולוגיה חברתית"]];
const dayFrom = n => { const d = new Date(); d.setDate(d.getDate() + n); return d; };
function card([days, name, course], hide) {
  const d = dayFrom(days);
  const li = el("div", { className: "ev " + (days <= 1 ? "red" : days <= 3 ? "yellow" : "") });
  const time = el("time", {}, el("b", { textContent: d.getDate() }), el("span", { textContent: d.toLocaleDateString("he-IL", { month: "short" }) }), el("span", { textContent: "23:59" }));
  const side = el("span", { className: "tags2" }, el("span", { className: "pill", textContent: !days ? "היום" : days === 1 ? "מחר" : `בעוד ${days} ימים` }));
  if (hide) side.append(el("button", { type: "button", textContent: "×", ariaLabel: `הסתרת ${name}`, onclick: hide }));
  li.append(time, el("strong", { textContent: name }), side, el("small", { textContent: course }));
  return li;
}
$("#hero-list").append(...EVENTS.slice(0, 3).map(e => card(e)));
$("#m-due").textContent = "עד: " + dayFrom(1).toLocaleDateString("he-IL", { weekday: "long", day: "numeric", month: "long", year: "numeric" }) + ", 11:59 PM";

const hidden = new Set(), own = [];
function drawEvents() {
  const list = $("#events"), left = [...EVENTS, ...own].filter(e => !hidden.has(e)).sort((a, b) => a[0] - b[0]);
  list.replaceChildren(...left.map(e => card(e, () => { hidden.add(e); drawEvents(); ($("#events button") || $("#restore")).focus(); })));
  if (!left.length) list.append(el("p", { textContent: "אין אירועים קרובים. הלוואי עלינו." }));
  $("#restore").hidden = !hidden.size;
}
$("#restore").onclick = () => { hidden.clear(); drawEvents(); $("#events button").focus(); };
drawEvents();
const iso = d => `${d.getFullYear()}-${String(d.getMonth() + 1).padStart(2, "0")}-${String(d.getDate()).padStart(2, "0")}`;
$("#add-date").min = iso(dayFrom(0)); $("#add-date").value = iso(dayFrom(2));
function addEvent() {
  const name = $("#add-name").value.trim(), day = $("#add-date").value;
  if (!name || !day) { (name ? $("#add-date") : $("#add-name")).focus(); return; }
  const days = Math.round((new Date(day + "T00:00") - new Date(iso(dayFrom(0)) + "T00:00")) / 864e5);
  if (days < 0) { $("#add-date").focus(); return; }
  own.push([days, name, "אירוע אישי"]); $("#add-name").value = ""; drawEvents();
}
$("#add").onclick = addEvent;
$("#add-name").onkeydown = e => { if (e.key === "Enter") addEvent(); };

/* ── the course, on its newest items ── */
const COURSE = [["שבוע 7: מכפלה פנימית", "הרצאה 7", "תרגול 7", "הקלטת ההרצאה"], ["שבוע 8: לכסון", "הרצאה 8: לכסון", "תרגול 8", "*פתרון תרגיל 6"], ["שבוע 9: ערכים עצמיים", "*הרצאה 9: ערכים עצמיים", "*תרגיל 7", "הקלטת ההרצאה"], ["מבחנים", "מבחן לדוגמה 2025", "מבחן לדוגמה 2024"]];
const clist = $("#c-list");
for (const [title, ...items] of COURSE) {
  clist.append(el("p", { className: "c-sec", textContent: title }), ...items.map(t => {
    const fresh = t[0] === "*", row = el("p", { className: fresh ? "fresh" : "" }, el("span", { textContent: t.replace("*", "") }));
    if (fresh) row.append(el("small", { textContent: "חדש" }));
    return row;
  }));
}
let at = 0;
function goTo(n, behavior = "smooth") {
  const rows = $$("#c-list .fresh"); if (!rows.length) return;
  at = n % rows.length; $("#c-at").textContent = `${at + 1}/${rows.length}`;
  rows.forEach((x, i) => x.classList.toggle("here", i === at));
  clist.scrollTo({ top: rows[at].offsetTop - clist.clientHeight / 2 + 20, behavior: matchMedia("(prefers-reduced-motion:reduce)").matches ? "instant" : behavior });
}
$("#next").onclick = () => goTo(at + 1);
$("#read").onclick = () => { $$("#c-list .fresh").forEach(x => { x.className = ""; x.querySelector("small").remove(); }); $(".c-bar").hidden = true; clist.focus({ preventScroll: true }); };
goTo(1, "instant");

/* ── the wipe: drag anywhere on the frame, or arrow keys ── */
const cmp = $("#cmp"), wipe = $("#wipe");
const setX = v => { v = Math.max(4, Math.min(96, v)); wipe.value = v; cmp.style.setProperty("--x", v + "%"); };
let sweeping = 0;
wipe.oninput = () => { cancelAnimationFrame(sweeping); setX(+wipe.value); };
const fromEvent = e => { const r = cmp.getBoundingClientRect(); setX((r.right - e.clientX) / r.width * 100); };
cmp.onpointerdown = e => { if (e.button) return; cancelAnimationFrame(sweeping); cmp.setPointerCapture(e.pointerId); if (e.pointerType === "mouse") fromEvent(e); };
cmp.onpointermove = e => { if (cmp.hasPointerCapture(e.pointerId)) fromEvent(e); };
if (!matchMedia("(prefers-reduced-motion:reduce)").matches) {
  const start = performance.now() + 1300, to = innerWidth < 640 ? 74 : 60;
  setX(4);
  const step = t => { const p = Math.max(0, Math.min(1, (t - start) / 1500)); setX(4 + (to - 4) * (1 - (1 - p) ** 4)); if (p < 1) sweeping = requestAnimationFrame(step); };
  sweeping = requestAnimationFrame(step);
}

/* ── the file check: the product's own warnings ── */
const old = dayFrom(-18).toLocaleDateString("he-IL", { day: "numeric", month: "short", year: "numeric" });
const now = () => new Date().toLocaleTimeString("he-IL");
const VERDICTS = {
  old: ["hm", "הקובץ הזה כבר הוגש ל-תרגיל 6", "Toar מזהיר, וההחלטה שלכם. אפשר להגיש בכל זאת."],
  type: ["bad", "תרגיל 7.docx: המטלה מקבלת רק ‎.pdf", "הקובץ לא נשלח."],
  stale: ["hm", `נערך לאחרונה ב-${old}. זו הגרסה האחרונה?`, "Toar מזהיר, וההחלטה שלכם. אפשר להגיש בכל זאת."],
  good: ["good", "קבלת הגשה", () => `תרגיל 7.pdf, הוגש היום בשעה ${now()}. מצב במודל: הוגש.`],
};
function judge(button) {
  $$("#files button").forEach(b => b.setAttribute("aria-pressed", b === button));
  const [kind, head, text] = VERDICTS[button.dataset.f];
  const box = $("#verdict");
  box.className = "verdict " + kind;
  box.replaceChildren(el("b", { textContent: head }), el("p", { className: "small", textContent: typeof text === "function" ? text() : text }));
}
$$("#files button").forEach(b => b.onclick = () => judge(b));
judge($('#files [data-f="old"]'));

/* ── what do I need on the exam (LemidaGradeMath.needed) ── */
const fmt = v => Number.isInteger(v) ? String(v) : v.toFixed(1).replace(/\.0$/, "");
function calc() {
  const cur = +$("#c-cur").value, w = +$("#c-w").value / 100, t = +$("#c-t").value;
  $("#o-cur").value = cur; $("#o-w").value = Math.round(w * 100) + "%"; $("#o-t").value = t;
  const need = (t - (1 - w) * cur) / w, out = $("#need");
  if (need > 100.0001) out.textContent = `גם 100 בבחינה לא יספיקו ל-${t}`;
  else if (need <= 0) out.textContent = `כבר מובטח ${t}, כל ציון בבחינה`;
  else out.replaceChildren("צריך ", el("b", { textContent: fmt(need) }), " בבחינה");
}
$$(".calc input").forEach(i => i.oninput = calc);
calc();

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
  if (on) out.replaceChildren(...("app" in b.dataset
    ? [`${name}: עובד באפליקציה לאייפון ולאייפד. התוסף לדפדפן עדיין לא תומך באתר הזה. `, el("a", { href: "https://apps.apple.com/il/app/id6767940896", textContent: "ל-App Store" })]
    : [`${name}: עובד בדפדפן, באייפון ובאייפד. מתקינים, נכנסים ל-`, el("bdi", { dir: "ltr", textContent: b.dataset.h }), " ומאשרים ל-Toar לעבוד שם. ", el("a", { href: "#get", textContent: "להתקנה" })]));
});
const fold = s => s.toLowerCase().replace(/["'״׳\-–.]/g, " ").replace(/\s+/g, " ").trim();
$("#find").oninput = e => {
  const words = fold(e.target.value).split(" ").filter(Boolean);
  let n = 0;
  schools.forEach(b => { const text = fold(`${b.textContent} ${b.dataset.a} ${b.dataset.h}`), hit = words.every(w => text.includes(w)); b.hidden = !hit; n += hit; });
  $("#none").hidden = n > 0;
};

/* ── the first button is for the visitor's own browser ── */
const ua = navigator.userAgent, cta = $("[data-cta]"), more = $("[data-cta-more]");
const ios = /iPhone|iPad|iPod/.test(ua) || (/Macintosh/.test(ua) && navigator.maxTouchPoints > 1);
if (ios) { cta.href = "https://apps.apple.com/il/app/id6767940896"; cta.textContent = "הורדה מה-App Store"; more.textContent = "יש גם תוסף ל-Chrome ול-Firefox"; }
else if (/Android/.test(ua)) { cta.href = "#get"; cta.textContent = "איך מתקינים"; more.textContent = "באנדרואיד עדיין אין אפליקציה. במחשב יש תוסף"; }
else if (/Firefox\//.test(ua)) { cta.href = "https://addons.mozilla.org/firefox/addon/lemida-lean/"; cta.textContent = "הוספה ל-Firefox"; more.textContent = "יש גם ל-Chrome, לאייפון ולאייפד"; }
}
