// Журнал: обложки оттаивают при появлении, категории фильтруют ленту. Без JS всё видно сразу.
(() => {
  const root = document.querySelector('.page-journal');
  const covers = [...root.querySelectorAll('.frosted')];
  if ('IntersectionObserver' in window) {
    root.classList.add('is-icy');
    const watch = new IntersectionObserver((entries) => {
      entries.filter((e) => e.isIntersecting).forEach(({ target }, i) => {
        watch.unobserve(target);
        setTimeout(() => target.classList.add('is-thawed'), 120 + i * 160); // в одном ряду по очереди
      });
    }, { threshold: 0.35 });
    covers.forEach((el) => watch.observe(el));
  }

  // Статья: в содержании отмечен раздел, который сейчас читают; на узком экране оно свёрнуто
  const toc = document.querySelector('.read__toc');
  if (toc) {
    const wide = matchMedia('(min-width: 1200px)');
    const fold = () => { toc.open = wide.matches; };
    fold();
    wide.addEventListener('change', fold);
    toc.querySelector('summary').addEventListener('click', (e) => { if (wide.matches) e.preventDefault(); }); // рядом с текстом не сворачивается
    toc.addEventListener('click', (e) => { if (e.target.closest('a') && !wide.matches) toc.open = false; });
    const links = [...toc.querySelectorAll('a')];
    const parts = links.map((a) => document.querySelector(a.hash));
    let frame = 0;
    const mark = () => {
      frame = 0;
      const now = Math.max(0, parts.findLastIndex((el) => el.getBoundingClientRect().top < innerHeight * 0.35));
      links.forEach((a, i) => (i === now ? a.setAttribute('aria-current', 'true') : a.removeAttribute('aria-current')));
    };
    addEventListener('scroll', () => { frame ||= requestAnimationFrame(mark); }, { passive: true });
    mark();
  }

  const bar = document.querySelector('.notes__tabs');
  if (!bar) return;
  const grid = document.querySelector('.notes__grid');
  const notes = [...grid.querySelectorAll('.note')];
  const status = document.querySelector('.notes [role="status"]');
  const calm = matchMedia('(prefers-reduced-motion: reduce)');
  bar.hidden = false;

  function show(cat) {
    bar.querySelectorAll('button').forEach((b) => b.setAttribute('aria-pressed', String(b.dataset.cat === cat)));
    notes.forEach((n) => { n.hidden = Boolean(cat) && n.dataset.cat !== cat; });
    window.ScrollTrigger?.refresh(); // высота страницы изменилась
    return notes.filter((n) => !n.hidden).length;
  }
  const valid = (cat) => [...bar.querySelectorAll('button')].some((b) => b.dataset.cat === cat);
  bar.addEventListener('click', (e) => {
    const button = e.target.closest('button');
    if (!button || button.getAttribute('aria-pressed') === 'true') return;
    const cat = button.dataset.cat, url = new URL(location.href);
    if (cat) url.searchParams.set('category', cat); else url.searchParams.delete('category');
    history.replaceState(null, '', url);
    const swap = () => {
      status.textContent = `${cat || 'Все статьи'}: показано ${show(cat)}`;
      grid.classList.remove('is-changing');
    };
    button.scrollIntoView({ block: 'nearest', inline: 'center', behavior: calm.matches ? 'auto' : 'smooth' });
    if (calm.matches) { swap(); return; }
    grid.classList.add('is-changing');
    setTimeout(swap, 200);
  });
  const start = new URLSearchParams(location.search).get('category') ?? '';
  show(valid(start) ? start : '');
})();
