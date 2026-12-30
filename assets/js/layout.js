// Shared anonymous counter for content and menu clicks.
window.MuseumStats = {
  record(section, slug) {
    fetch('/content-counter.php', {
      method: 'POST', body: new URLSearchParams({ section, slug }),
      credentials: 'omit', referrerPolicy: 'no-referrer', keepalive: true
    }).catch(() => {});
  }
};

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
  const menuLink = event.target.closest('#main-navigation a');
  if (event.target.closest('.nav-toggle') === btn) {
    btn.setAttribute('aria-expanded', String(nav.classList.toggle('open')));
  } else if (menuLink) {
    const labels = { program: 'programm', cars: 'fahrzeuge', calendar: 'kalender', insights: 'geschichten', visit: 'standort' };
    const slug = labels[menuLink.hash.slice(1)];
    if (typeof slug === 'string') MuseumStats.record('navigation', slug);
    nav.classList.remove('open');
    btn.setAttribute('aria-expanded', 'false');
  }
});

