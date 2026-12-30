// DEEPS CLUB. При входе у Audi загораются фары: свет мигает, как при запуске, и остаётся гореть.
// При прокрутке кадр медленно уходит назад. Карточки «Что готовим» сдвигаются сами каждые 3 секунды,
// замирают под курсором, при фокусе и вне экрана. При «Меньше движения» всё стоит, листать можно стрелками.
// Движутся только transform и opacity.
(() => {
  const calm = matchMedia('(prefers-reduced-motion: reduce)');
  const meet = document.querySelector('.meet');

  if (meet && window.gsap && window.ScrollTrigger) {
    gsap.registerPlugin(ScrollTrigger);
    gsap.matchMedia().add('(prefers-reduced-motion: no-preference)', () => {
      const lights = meet.querySelector('.meet__lights');
      const photo = meet.querySelectorAll('.meet__photo img');
      const text = meet.querySelector('.meet__text');
      // фары: короткий двойной всплеск, затем ровный свет
      gsap.timeline({ delay: 0.5 })
        .fromTo(lights, { opacity: 0 }, { opacity: 0.9, duration: 0.08, ease: 'none' })
        .to(lights, { opacity: 0.15, duration: 0.12, ease: 'none' })
        .to(lights, { opacity: 1, duration: 0.1, ease: 'none' })
        .to(lights, { opacity: 0.75, duration: 1.4, ease: 'power2.out' });
      gsap.from([meet.querySelector('.meet__title'), ...text.children], { y: 28, opacity: 0, duration: 0.9, ease: 'power3.out', stagger: 0.08, delay: 0.25 });
      // кадр уходит назад, текст поднимается быстрее фото
      const scroll = { trigger: meet, start: 'top top', end: 'bottom top', scrub: true };
      gsap.fromTo(photo, { scale: 1.04 }, { scale: 1.12, yPercent: 6, ease: 'none', scrollTrigger: scroll });
      // на телефоне текст стоит: иначе он наезжает на заголовок
      if (!matchMedia('(max-width: 600px)').matches) gsap.to(text, { y: -60, ease: 'none', scrollTrigger: { ...scroll } });
    });
  }

  // ---------- Карточки «Что готовим» ----------
  // Лента сдвигается на одну карточку. Чтобы листать по кругу, по бокам стоят копии карточек,
  // скрытые от чтения с экрана; после перехода на копию лента без анимации встаёт на оригинал.
  const box = document.querySelector('.soon');
  if (!box) return;
  const track = box.querySelector('.soon__track');
  const view = box.querySelector('.soon__view');
  const now = box.querySelector('.soon__now');
  const own = [...track.children];
  const n = own.length;
  const copy = () => own.map((li) => { const c = li.cloneNode(true); c.setAttribute('aria-hidden', 'true'); c.inert = true; c.removeAttribute('aria-label'); c.removeAttribute('aria-roledescription'); return c; });
  track.prepend(...copy());
  track.append(...copy());
  const cards = [...track.children];
  const DELAY = 3000;
  let i = n, timer = 0, hover = false, focus = false, seen = false;

  const place = (jump) => {
    track.classList.toggle('is-jump', jump);
    track.style.transform = `translateX(${-cards[i].offsetLeft}px)`;
    cards.forEach((c, k) => c.classList.toggle('is-current', k % n === i % n && k === i));
    now.textContent = (i % n) + 1;
    if (jump) { track.offsetWidth; track.classList.remove('is-jump'); }
  };
  const go = (k) => { i = k; place(false); };
  track.addEventListener('transitionend', (e) => {
    if (e.target !== track) return;
    if (i >= 2 * n) { i -= n; place(true); } else if (i < n) { i += n; place(true); }
  });
  // при «Меньше движения» переход мгновенный, transitionend может не прийти: выравниваем сами
  const settle = () => { if (calm.matches && (i >= 2 * n || i < n)) { i = n + (i % n + n) % n; place(true); } };

  const stop = () => { clearInterval(timer); timer = 0; };
  const run = () => {
    stop();
    if (calm.matches || hover || focus || !seen || document.hidden) return;
    timer = setInterval(() => go(i + 1), DELAY);
  };
  const move = (d) => { go(i + d); settle(); run(); };

  box.querySelectorAll('[data-move]').forEach((b) => b.addEventListener('click', () => move(Number(b.dataset.move))));
  // клик по соседней карточке делает её текущей
  track.addEventListener('click', (e) => {
    const c = e.target.closest('.soon__card');
    if (c && !c.classList.contains('is-current')) { go(cards.indexOf(c)); settle(); run(); }
  });
  box.addEventListener('pointerenter', (e) => { if (e.pointerType === 'mouse') { hover = true; run(); } });
  box.addEventListener('pointerleave', () => { hover = false; run(); });
  box.addEventListener('focusin', () => { focus = true; run(); });
  box.addEventListener('focusout', (e) => { if (!box.contains(e.relatedTarget)) { focus = false; run(); } });
  document.addEventListener('visibilitychange', run);
  calm.addEventListener('change', run);
  // ширина карточек зависит от экрана: при любом изменении ленты выравниваем без анимации
  if ('ResizeObserver' in window) new ResizeObserver(() => place(true)).observe(view);
  else addEventListener('resize', () => place(true));

  // смахивание на телефоне
  let x0 = null, y0 = 0;
  view.addEventListener('pointerdown', (e) => { if (e.pointerType !== 'mouse') { x0 = e.clientX; y0 = e.clientY; } });
  view.addEventListener('pointerup', (e) => {
    if (x0 === null) return;
    const dx = e.clientX - x0, dy = e.clientY - y0; x0 = null;
    if (Math.abs(dx) > 40 && Math.abs(dx) > Math.abs(dy)) move(dx < 0 ? 1 : -1);
  });
  view.addEventListener('pointercancel', () => { x0 = null; });

  place(true);
  if ('IntersectionObserver' in window) {
    new IntersectionObserver(([e]) => { seen = e.isIntersecting; run(); }, { threshold: 0.4 }).observe(view);
  } else { seen = true; run(); }
})();
