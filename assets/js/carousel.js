// Shared, native scrolling card carousel. No auto-play or external dependencies.
window.CardCarousel = (() => {
  function mount(container, { label, cards, moreUrl, moreLabel }) {
    const region = document.createElement('div');
    region.className = 'card-carousel';
    region.setAttribute('role', 'region');
    region.setAttribute('aria-label', label);
    const track = document.createElement('div');
    track.className = 'card-carousel__track';
    track.id = `${container.id}-track`;
    track.append(...cards);
    region.append(track);

    const nav = document.createElement('div');
    nav.className = 'card-carousel__nav';
    function arrow(text, name) {
      const button = document.createElement('button');
      button.type = 'button';
      button.className = 'card-carousel__arrow';
      button.textContent = text;
      button.setAttribute('aria-label', `${label}: ${name}`);
      button.setAttribute('aria-controls', track.id);
      return button;
    }
    const prev = arrow('‹', 'Zurück');
    const next = arrow('›', 'Weiter');
    const dots = document.createElement('div');
    dots.className = 'card-carousel__dots';
    nav.append(prev, dots, next);
    region.append(nav);
    const more = document.createElement('a');
    more.className = 'overview-link';
    more.href = moreUrl;
    more.textContent = `${moreLabel} →`;
    region.append(more);
    container.classList.remove('grid');
    container.replaceChildren(region);

    let positions = [0];
    let active = 0;
    const behavior = () => matchMedia('(prefers-reduced-motion: reduce)').matches ? 'instant' : 'smooth';
    const nearest = () => positions.reduce((best, pos, i) =>
      Math.abs(pos - track.scrollLeft) < Math.abs(positions[best] - track.scrollLeft) ? i : best, 0);
    function go(index) {
      active = Math.max(0, Math.min(index, positions.length - 1));
      track.scrollTo({ left: positions[active], behavior: behavior() });
      update();
    }
    function update() {
      prev.disabled = active === 0;
      next.disabled = active === positions.length - 1;
      [...dots.children].forEach((dot, i) => {
        dot.classList.toggle('is-active', i === active);
        if (i === active) dot.setAttribute('aria-current', 'true');
        else dot.removeAttribute('aria-current');
      });
    }
    function measure() {
      const max = Math.max(0, track.scrollWidth - track.clientWidth);
      const perPage = Number(getComputedStyle(track).getPropertyValue('--per-page')) || 1;
      const start = cards[0].offsetLeft;
      positions = [0];
      for (let i = perPage; i < cards.length; i += perPage) {
        const pos = Math.min(max, cards[i].offsetLeft - start);
        if (pos - positions.at(-1) > 2) positions.push(pos);
      }
      if (max - positions.at(-1) > 2) positions.push(max);
      nav.hidden = positions.length < 2;
      if (dots.children.length !== positions.length) {
        dots.replaceChildren(...positions.map((_, i) => {
          const dot = document.createElement('button');
          dot.type = 'button';
          dot.className = 'card-carousel__dot';
          dot.setAttribute('aria-label', `${label}: Seite ${i + 1}`);
          dot.addEventListener('click', () => go(i));
          return dot;
        }));
      }
      active = nearest();
      update();
    }
    prev.addEventListener('click', () => go(active - 1));
    next.addEventListener('click', () => go(active + 1));
    track.addEventListener('scroll', () => { active = nearest(); update(); }, { passive: true });
    new ResizeObserver(measure).observe(track);
    measure();
  }
  return { mount };
})();
