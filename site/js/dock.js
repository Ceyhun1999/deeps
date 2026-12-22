// Кнопка связи в углу: раскрывает каналы, закрывается по Esc, щелчку мимо и после выбора канала.
// Поднимается над полосой cookie и прячется, когда виден подвал с теми же ссылками.
(() => {
  const dock = document.querySelector('.dock');
  if (!dock) return;
  const button = dock.querySelector('.dock__button');
  const list = dock.querySelector('.dock__list');
  const label = dock.querySelector('.dock__label');
  dock.hidden = false;

  const set = (open) => {
    dock.classList.toggle('is-open', open);
    button.setAttribute('aria-expanded', String(open));
    label.textContent = open ? 'Закрыть' : 'Связаться';
  };
  button.addEventListener('click', () => set(!dock.classList.contains('is-open')));
  list.addEventListener('click', (e) => { if (e.target.closest('a')) set(false); });
  document.addEventListener('click', (e) => { if (!dock.contains(e.target)) set(false); });
  document.addEventListener('keydown', (e) => {
    if (e.key !== 'Escape' || !dock.classList.contains('is-open')) return;
    set(false);
    button.focus();
  });
  dock.addEventListener('focusout', (e) => { if (e.relatedTarget && !dock.contains(e.relatedTarget)) set(false); });

  // полоса cookie: кнопка стоит над ней
  const bar = document.querySelector('.cookies');
  const lift = () => dock.style.setProperty('--lift', bar && !bar.hidden ? `${bar.offsetHeight}px` : '0px');
  if (bar) {
    new MutationObserver(lift).observe(bar, { attributes: true, attributeFilter: ['hidden'] });
    new ResizeObserver(lift).observe(bar);
  }
  lift();

  // появление: кнопка выезжает, по ней проходит свет (CSS, класс is-arrive снимается после анимации)
  let clear = 0;
  const arrive = () => {
    dock.classList.remove('is-arrive');
    void dock.offsetWidth; // перезапуск анимации
    dock.classList.add('is-arrive');
    clearTimeout(clear);
    clear = setTimeout(() => dock.classList.remove('is-arrive'), 3200);
  };
  dock.classList.add('is-away');

  // на первом экране свои кнопки связи, в подвале те же ссылки: там кнопка уходит
  const away = new Set();
  const spots = [document.querySelector('.hero, .reach, .cover, .reply, .lost, .meet, .shop'), document.querySelector('.finale__end')].filter(Boolean);
  if ('IntersectionObserver' in window) {
    const watch = new IntersectionObserver((entries) => {
      entries.forEach((e) => (e.isIntersecting ? away.add(e.target) : away.delete(e.target)));
      const was = dock.classList.contains('is-away');
      dock.classList.toggle('is-away', away.size > 0);
      if (away.size) set(false);
      else if (was) arrive();
    }, { threshold: 0.35 });
    spots.forEach((el) => watch.observe(el));
  } else dock.classList.remove('is-away');
})();
