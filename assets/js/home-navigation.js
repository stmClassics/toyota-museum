// Home anchors must be aligned after asynchronous content changes the layout.
(() => {
  const sections = new Set(['home', 'program', 'cars', 'calendar', 'insights', 'visit']);
  const pageLoaded = document.readyState === 'complete' ? Promise.resolve() :
    new Promise(resolve => window.addEventListener('load', resolve, { once: true }));
  const ready = Promise.allSettled([
    window.MuseumLayoutReady, window.MuseumCalendarReady, window.MuseumHomeReady,
    document.fonts?.ready, pageLoaded
  ]);
  let request = 0;
  const preferredBehavior = () => matchMedia('(prefers-reduced-motion: reduce)').matches ? 'instant' : 'smooth';

  async function scrollToSection(hash, behavior = 'instant') {
    const id = hash.slice(1);
    const current = ++request;
    if (!sections.has(id)) return;
    await ready;
    // Let the DOM finish layout/ResizeObserver callbacks after the final renderer.
    await new Promise(resolve => requestAnimationFrame(() => requestAnimationFrame(resolve)));
    if (current !== request || location.hash !== hash) return;
    document.getElementById(id)?.scrollIntoView({ block: 'start', behavior });
  }

  // Same-page clicks (including a second click on the same hash) work independently
  // of native hashchange. Modified clicks preserve normal browser behavior.
  document.addEventListener('click', event => {
    const link = event.target.closest('a[href]');
    if (!link || event.defaultPrevented || event.button !== 0 || event.ctrlKey || event.metaKey || event.shiftKey || event.altKey || link.target === '_blank') return;
    const url = new URL(link.href, location.href);
    if (url.origin !== location.origin || !['/', '/index.html'].includes(url.pathname) || url.search !== location.search || !sections.has(url.hash.slice(1))) return;
    event.preventDefault();
    if (location.hash !== url.hash) history.pushState(null, '', url.hash);
    scrollToSection(url.hash, preferredBehavior());
  });

  // Handle direct entry from an overview page and the browser's Back/Forward.
  window.addEventListener('hashchange', () => scrollToSection(location.hash));
  if (location.hash) scrollToSection(location.hash);
})();
