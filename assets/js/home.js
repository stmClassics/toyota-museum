// One shared renderer for program, cars and insights on the home page.
(() => {
  const esc = Utils.escapeHtml;
  const whatsapp = document.getElementById('museum-whatsapp');
  if (whatsapp?.querySelector('a')?.getAttribute('href')?.trim()) whatsapp.hidden = false;
  const imagesOf = item => String(item.images || '').split(',').map(s => s.trim()).filter(Boolean);
  const shuffle = items => {
    for (let i = items.length - 1; i > 0; i--) {
      const j = Math.floor(Math.random() * (i + 1));
      [items[i], items[j]] = [items[j], items[i]];
    }
    return items;
  };
  // One-off events first; offers spanning more than 30 calendar days last.
  const isLongRunning = item => Math.round((item._end - item._start) / 86400000) + 1 > 30;
  const sortProgramForHome = (a, b) =>
    Number(isLongRunning(a)) - Number(isLongRunning(b)) || sortByStartDate(a, b);
  const sections = [
    { key: 'program', id: 'program-list', label: 'Programm', more: 'Zur Programmübersicht', select: items => items.map(normalizeDateRange).filter(i => isOngoingOrUpcoming(i)).sort(sortProgramForHome), limit: 6, meta: i => formatDateRange(i.start, i.end) },
    { key: 'cars', id: 'cars-teaser', label: 'Fahrzeuge', more: 'Alle Fahrzeuge', select: items => shuffle(items), limit: 6, meta: i => i.year || '' },
    { key: 'insights', id: 'insights-list', label: 'Geschichten', more: 'Alle Geschichten', select: items => items.filter(i => isPublishedByDate(i, todayISOZurich())).sort((a,b) => (b.date || '').localeCompare(a.date || '')), limit: 6, meta: i => CMS.formatDate(i.date) }
  ];
  const contentByKey = new Map();
  const initialOpen = new URLSearchParams(location.search).get('open');

  function openItem(item, section, trigger) {
    const meta = section.meta(item);
    const summary = (item.summary || '').trim();
    const body = (item.body || '').trim();
    const action = (url, label) => url ? `<div class="overlay__actions"><a class="btn" href="${esc(url)}" target="_blank" rel="noopener">${esc(label)}</a></div>` : '';
    Overlay.open({
      title: item.title || item.name || '',
      metaHtml: meta ? `<div class="muted">${esc(meta)}</div>` : '',
      bodyHtml: `${summary ? `<p class="lead">${esc(summary)}</p>` : ''}${body ? CMS.bodyToHTML(body) : ''}${action(item.link, item.linktext || 'Link öffnen')}${action(item.pdf, 'Infos im PDF-Format')}`,
      images: imagesOf(item),
      slug: `${section.key}:${item.slug}`,
      onClose: () => { if (trigger) trigger.focus({ preventScroll: true }); }
    });
    document.querySelector('.overlay__close')?.focus({ preventScroll: true });
  }

  function makeCard(item, section) {
    const card = document.createElement('a');
    card.className = 'card';
    // Existing detailed links still work e.g. when opened in a new tab.
    card.href = `/${section.key}.html?open=${encodeURIComponent(item.slug)}`;
    const title = item.title || item.name || '';
    const img = imagesOf(item)[0];
    const text = String(item.summary || item.body || '').trim().replace(/\s+/g, ' ');
    const excerpt = text.length > 180 ? text.slice(0, 180).replace(/\s+\S*$/, '') + '…' : text;
    const meta = section.meta(item);
    card.innerHTML = `${img ? `<div class="card-carousel__image"><img loading="lazy" src="${esc(img)}" alt="${esc(title)}"></div>` : ''}<div class="card__body"><h3>${esc(title)}</h3>${meta ? `<div class="muted">${esc(meta)}</div>` : ''}${excerpt ? `<p>${esc(excerpt)}</p>` : ''}</div>`;
    card.querySelector('img')?.addEventListener('error', e => e.target.closest('.card-carousel__image').remove());
    card.addEventListener('click', event => {
      if (event.ctrlKey || event.metaKey || event.shiftKey || event.altKey || event.button !== 0) return;
      event.preventDefault();
      openItem(item, section, card);
    });
    return card;
  }

  async function init(section) {
    const container = document.getElementById(section.id);
    if (!container) return;
    try {
      let items = await CMS.loadCollection(`/content/${section.key}`);
      items = section.select(items.map(i => ({ ...i, slug: Utils.slugify(i.slug || i.title || i.name) })).filter(i => i.slug));
      for (const item of items) contentByKey.set(`${section.key}:${item.slug}`, { item, section });
      if (!items.length) {
        container.innerHTML = '<article class="card"><div class="card__body"><p>Zurzeit sind keine Einträge vorhanden.</p></div></article>';
        return;
      }
      const shown = section.limit ? items.slice(0, section.limit) : items;
      const cards = shown.map(i => makeCard(i, section));
      CardCarousel.mount(container, { label: section.label, cards, moreUrl: `/${section.key}.html`, moreLabel: section.more });
      const requested = items.find(i => `${section.key}:${i.slug}` === initialOpen);
      if (requested) openItem(requested, section, cards[shown.indexOf(requested)]);
    } catch (err) {
      console.error(`Fehler beim Laden: ${section.label}`, err);
      container.innerHTML = '<article class="card"><div class="card__body"><p>Die Inhalte konnten nicht geladen werden.</p></div></article>';
    }
  }
  window.MuseumHomeReady = Promise.allSettled(sections.map(init));

  // Text links can open the same overlays as the carousel cards.
  document.addEventListener('click', async event => {
    const link = event.target.closest('a[data-open-content]');
    if (!link || event.defaultPrevented || event.ctrlKey || event.metaKey || event.shiftKey || event.altKey || event.button !== 0) return;
    event.preventDefault();
    await window.MuseumHomeReady;
    const entry = contentByKey.get(link.dataset.openContent);
    if (entry) openItem(entry.item, entry.section, link);
    else location.assign(link.href);
  });
})();
