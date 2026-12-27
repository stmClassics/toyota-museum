window.MuseumLayoutReady = (async function () {
  const headerEl = document.getElementById("site-header");
  const isIndex = headerEl?.dataset.header === "index";

  const headerUrl = "/partials/header.html";
  const footerUrl = "/partials/footer.html"

  async function inject(id, url) {
    const el = document.getElementById(id);
    if (!el) return;

    try {
      const res = await fetch(url, { cache: "no-store" });
      el.innerHTML = await res.text();
    } catch (err) {
      console.error("Fehler beim Laden von", url);
    }
  }

  await Promise.all([
    inject("site-header", headerUrl),
    inject("site-footer", footerUrl)
  ]);
})();

// Schatten einblenden, wenn gescrollt wird
document.addEventListener("scroll", () => {
  const header = document.querySelector(".site-header");
  if (!header) return;

  if (window.scrollY > 10) {
    header.classList.add("scrolled");
  } else {
    header.classList.remove("scrolled");
  }
});

// Burger-Menü öffnen/schließen
document.addEventListener("click", (event) => {
  const btn = document.querySelector(".nav-toggle");
  const nav = document.querySelector(".nav");
  if (!btn || !nav) return;

  // Klick auf den Button -> Menü togglen
  if (event.target.closest('.nav-toggle') === btn) {
    btn.setAttribute('aria-expanded', String(nav.classList.toggle('open')));
  } else if (event.target.closest('.nav a')) {
    nav.classList.remove('open');
    btn.setAttribute('aria-expanded', 'false');
  }
});

