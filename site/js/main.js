// Поведение без анимаций: меню и слайды работают и без GSAP
(() => {
  const nav = document.querySelector('.nav');
  const menu = document.querySelector('.header__menu');
  const services = nav.querySelector('button.nav__link');
  const setOpen = (button, open) => button.setAttribute('aria-expanded', String(open));
  const isOpen = (button) => button.getAttribute('aria-expanded') === 'true';
  const setMenu = (open) => { setOpen(menu, open); nav.classList.toggle('is-open', open); };

  menu.addEventListener('click', () => setMenu(!isOpen(menu)));
  services.addEventListener('click', () => setOpen(services, !isOpen(services)));
  document.addEventListener('click', (e) => {
    if (!e.target.closest('.nav__group')) setOpen(services, false);
    if (e.target.closest('.nav a') || !e.target.closest('.header')) setMenu(false);
  });
  document.addEventListener('keydown', (e) => {
    if (e.key !== 'Escape') return;
    if (isOpen(services)) { setOpen(services, false); services.focus(); }
    else if (isOpen(menu)) { setMenu(false); menu.focus(); }
  });

  const hero = document.querySelector('.hero');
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

// Линия прогресса: ширина повторяет прокрутку
(() => {
  const line = document.querySelector('.progress');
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
