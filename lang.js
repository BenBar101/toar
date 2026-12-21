/* Runs before the page is drawn. The main address is the Hebrew page, for everyone (the user's choice,
   2026-12-21): the browser's languages are not looked at. Only a visitor who picked another language
   in the menu before is sent back to that one. A link to one language's page always stays there. */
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
  const want = read("toar-lang");
  if (!speaks.includes(want) || want === "he") return;
  /* the page it goes to cannot see where the visitor came from, so it is told in the address */
  let from = ""; try { from = document.referrer && new URL(document.referrer).hostname; } catch {}
  if (from) url.searchParams.set("via", from);
  location.replace(want + "/" + url.search + location.hash);
})();
