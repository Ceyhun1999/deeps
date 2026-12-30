// Поведение без анимаций: меню и слайды работают и без GSAP
(() => {
  const nav = document.querySelector('.nav');
  const menu = document.querySelector('.header__menu');
  // «Услуги» — ссылка на общую страницу услуг, стрелка рядом раскрывает список услуг
  const services = nav.querySelector('.nav__toggle');
  const setOpen = (button, open) => button.setAttribute('aria-expanded', String(open));
  const isOpen = (button) => button.getAttribute('aria-expanded') === 'true';
  // открытое меню: значок становится крестиком, кнопка называется «Закрыть меню»
  const setMenu = (open) => { setOpen(menu, open); menu.setAttribute('aria-label', open ? 'Закрыть меню' : 'Меню'); nav.classList.toggle('is-open', open); };

  menu.addEventListener('click', () => setMenu(!isOpen(menu)));
  document.addEventListener('click', (e) => {
    if (!e.target.closest('.nav__group')) setOpen(services, false);
    if (e.target.closest('.nav a')) setOpen(services, false);
    if (e.target.closest('.nav a') || !e.target.closest('.header')) setMenu(false);
  });
  document.addEventListener('keydown', (e) => {
    if (e.key !== 'Escape') return;
    if (isOpen(services)) { setOpen(services, false); services.focus(); }
    else if (isOpen(menu)) { setMenu(false); menu.focus(); }
  });

  // Панель услуг: открывается наведением мыши, нажатием и с клавиатуры; фото грузятся при первом обращении
  const group = nav.querySelector('.nav__group');
  const rows = [...group.querySelectorAll('.nav__services li')];
  const wide = matchMedia('(min-width: 1180px)');
  const still = matchMedia('(prefers-reduced-motion: reduce)');
  let timer = 0, openedAt = 0;
  const load = () => group.querySelectorAll('img[data-src]').forEach((i) => { i.src = i.dataset.src; i.removeAttribute('data-src'); });
  const setServices = (open) => {
    clearTimeout(timer);
    if (open) { load(); if (!isOpen(services)) openedAt = performance.now(); }
    setOpen(services, open);
  };
  function pick(row) {
    const old = rows.find((r) => r.classList.contains('is-on'));
    if (row === old) return;
    rows.forEach((r) => { r.classList.toggle('was-on', r === old); r.classList.toggle('is-on', r === row); });
    if (!wide.matches || still.matches) return;
    // новое фото въезжает наклонным окном, сам снимок при этом стоит на месте
    const shot = row.querySelector('.nav__shot'), x = shot.offsetWidth;
    const move = { duration: 650, easing: 'cubic-bezier(.65, 0, .2, 1)' };
    shot.animate([{ transform: `translateX(${x}px) skewX(-11deg)` }, { transform: 'translateX(0) skewX(-11deg)' }], move);
    shot.firstElementChild.animate([{ transform: `skewX(11deg) translateX(${-x}px)` }, { transform: 'skewX(11deg) translateX(0)' }], move);
  }
  rows.forEach((row) => {
    row.addEventListener('pointerenter', () => pick(row));
    row.addEventListener('focusin', () => pick(row));
  });
  // сразу после открытия наведением нажатие не закрывает панель
  services.addEventListener('click', () => { if (!isOpen(services) || performance.now() - openedAt > 600) setServices(!isOpen(services)); });
  const hover = (open, delay) => (e) => {
    if (e.pointerType !== 'mouse' || !wide.matches) return;
    if (open) load();
    clearTimeout(timer);
    timer = setTimeout(setServices, delay, open);
  };
  group.addEventListener('pointerenter', hover(true, 140));
  group.addEventListener('pointerleave', hover(false, 260));
  group.addEventListener('focusout', (e) => { if (wide.matches && e.relatedTarget && !group.contains(e.relatedTarget)) setServices(false); });

  const hero = document.querySelector('.hero');
  if (!hero) return; // на внутренних страницах слайдов нет
  const slides = [...hero.querySelectorAll('.hero__slide')];
  const texts = [...hero.querySelectorAll('.hero__text')];
  const pager = hero.querySelector('.pager');
  let current = 0;

  // Высота текста не прыгает между слайдами: место держит самый высокий
  const box = hero.querySelector('.hero__texts');
  function reserve() {
    box.style.minHeight = '';
    const heights = texts.map((t) => {
      const was = t.hidden;
      t.hidden = false;
      const h = t.offsetHeight;
      t.hidden = was;
      return h;
    });
    box.style.minHeight = `${Math.max(...heights)}px`;
  }
  reserve();
  document.fonts?.ready.then(reserve);
  let width = innerWidth;
  addEventListener('resize', () => { if (innerWidth !== width) { width = innerWidth; reserve(); } });

  pager.hidden = false;
  function go(dir) {
    const previous = current;
    played = false;
    current = (current + dir + slides.length) % slides.length;
    slides.forEach((s, i) => s.classList.toggle('is-current', i === current));
    texts.forEach((t, i) => { t.hidden = i !== current; });
    hero.dispatchEvent(new CustomEvent('deeps:slide', {
      detail: { from: slides[previous], to: slides[current], text: texts[current] },
    }));
  }

  // Слайды меняются сами, когда сцена слайда доиграла (событие deeps:scene из scenes.js).
  // Без живых сцен остаётся обычный таймер. Стоят, если экран не виден, по нему ходят с клавиатуры
  // или в системе включено «Меньше движения»
  const DELAY = 5000;
  const calm = matchMedia('(prefers-reduced-motion: reduce)');
  let visible = false, clock = 0, played = false;
  function plan() {
    clearTimeout(clock);
    const run = visible && !document.hidden && !calm.matches && !hero.querySelector(':focus-visible');
    box.setAttribute('aria-live', run ? 'off' : 'polite');
    if (!run) return;
    const next = () => { go(1); plan(); };
    if (!hero.classList.contains('has-scenes')) clock = setTimeout(next, DELAY);
    else if (played) next();
  }
  hero.addEventListener('deeps:scene', (e) => { played = e.detail.played; plan(); });
  pager.addEventListener('click', (e) => {
    const button = e.target.closest('[data-step]');
    if (!button) return;
    go(Number(button.dataset.step));
    plan();
  });
  hero.addEventListener('focusin', plan);
  hero.addEventListener('focusout', () => setTimeout(plan));
  document.addEventListener('visibilitychange', plan);
  calm.addEventListener('change', plan);
  new IntersectionObserver(([e]) => { visible = e.isIntersecting; plan(); }, { threshold: 0.3 }).observe(hero);

  // Остальные кадры подгружаются заранее, чтобы смена была без задержки
  addEventListener('load', () => slides.forEach((s) => { s.loading = 'eager'; }));
})();

// Внутренние страницы: у закреплённой шапки появляется фон, как только страница сдвинулась
(() => {
  if (!document.body.classList.contains('page-inner')) return;
  const header = document.querySelector('.header');
  let frame = 0;
  const draw = () => { frame = 0; header.classList.toggle('is-solid', scrollY > 8); };
  addEventListener('scroll', () => { frame ||= requestAnimationFrame(draw); }, { passive: true });
  draw();
})();

// Линия прогресса: ширина повторяет прокрутку
(() => {
  const line = document.querySelector('.progress');
  if (!line) return; // линия прогресса только на главной
  let frame = 0;
  const draw = () => {
    frame = 0;
    const way = document.documentElement.scrollHeight - innerHeight;
    line.style.transform = `scaleX(${way > 0 ? Math.min(1, Math.max(0, scrollY / way)) : 0})`;
  };
  const plan = () => { frame ||= requestAnimationFrame(draw); };
  addEventListener('scroll', plan, { passive: true });
  addEventListener('resize', plan);
  // высота страницы меняется, когда закрепляется сцена «О компании»
  new ResizeObserver(plan).observe(document.body);
  draw();
})();
