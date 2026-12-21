/* Runs before the page is drawn. From the main address each visitor goes to the page in their own
   language: the one they chose here before, else the first of their browser's languages that Toar
   speaks, else English. A browser that puts English first but also lists Hebrew gets Hebrew: in Israel that is
   mostly a Hebrew reader whose device came in English. A link to one language's page always stays there. */
(() => {
  const page = document.documentElement, main = @@MAIN@@;
  const speaks = ["he", "en", "ar", "ru", "es", "fr", "hi", "zh"];
  const read = key => { try { return localStorage.getItem(key); } catch { return null; } };
  if (read("toar-still")) page.classList.add("still");
  /* sent here from the main address: the site the visitor came from rides in the address (nothing is
     kept in the browser), is handed to the visit counter and taken out of the address bar at once */
  const url = new URL(location.href), via = url.searchParams.get("via");
  if (via !== null) { if (/^[a-z0-9.-]{1,100}$/i.test(via)) window.toarFrom = via; url.searchParams.delete("via"); history.replaceState(history.state, "", url.pathname + url.search + url.hash); }
  if (!main) return;
  const browser = (navigator.languages?.length ? navigator.languages : [navigator.language || ""]).map(l => l.toLowerCase().split("-")[0].replace("iw", "he"));
  const chosen = read("toar-lang"), want = speaks.includes(chosen) ? chosen : (browser.includes("he") && browser[0] === "en" ? "he" : browser.find(l => speaks.includes(l)) || "en");
  if (want === "he") return;
  /* the page it goes to cannot see where the visitor came from, so it is told in the address */
  let from = ""; try { from = document.referrer && new URL(document.referrer).hostname; } catch {}
  if (from) url.searchParams.set("via", from);
  location.replace(want + "/" + url.search + location.hash);
})();
