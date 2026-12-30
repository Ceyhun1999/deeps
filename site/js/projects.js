// Реальные проекты: лампа проходит по машине и показывает её до и после. Линию можно тянуть, двигать стрелками
// или поставить щелчком. Движутся только transform; без JS видно фото «после».
(() => {
  const root = document.querySelector('.work');
  const photo = root.querySelector('.work__photo');
  const cut = root.querySelector('.work__cut');
  const fill = root.querySelector('.work__fill');
  const lamp = root.querySelector('.work__lamp');
  const grip = root.querySelector('.work__grip');
  const SLANT = 11, LEAN = Math.tan(SLANT * Math.PI / 180);
  const REST = 0.6, MIN = 0.06, MAX = 0.94;
  const calm = matchMedia('(prefers-reduced-motion: reduce)');

  root.classList.add('is-live');
  let W, gripY, reach;
  const measure = () => {
    W = photo.clientWidth;
    gripY = grip.offsetTop + grip.offsetHeight / 2 - photo.clientHeight / 2;
    reach = grip.offsetWidth / 2 + 12;
  };
  const state = { at: calm.matches ? REST : 1.12 };
  function draw() {
    const x = state.at * W, d = x - W;
    cut.style.transform = `translateX(${d}px) skewX(${-SLANT}deg)`;
    fill.style.transform = `skewX(${SLANT}deg) translateX(${-d}px)`;
    lamp.style.transform = `translateX(${x}px) skewX(${-SLANT}deg)`;
    // ручка идёт по наклонной линии и не выходит за край экрана
    const g = x - gripY * LEAN;
    grip.style.transform = `translateX(${state.at > 1 ? g : Math.min(W - reach, Math.max(reach, g))}px) translateX(-50%)`;
  }
  function say() {
    const before = Math.round(Math.min(1, state.at) * 100);
    grip.setAttribute('aria-valuenow', before);
    grip.setAttribute('aria-valuetext', `${before}% кадра до, ${100 - before}% после`);
  }

  let frame = 0, grab = null;
  function glide(to, time, ease = (t) => 1 - (1 - t) ** 3) {
    cancelAnimationFrame(frame);
    if (calm.matches) time = 0;
    const from = state.at, start = performance.now();
    const step = (now) => {
      const t = time ? Math.min(1, (now - start) / time) : 1;
      state.at = from + (to - from) * ease(Math.max(0, t));
      draw();
      if (t < 1) frame = requestAnimationFrame(step);
      else say();
    };
    step(start);
  }
  const clamp = (v) => Math.min(MAX, Math.max(MIN, v));

  // Прокрутка ведёт свет по кузову, экран стоит, пока машина не станет чистой.
  // Если линию сдвинули рукой, при следующей прокрутке она плавно возвращается на свой путь
  const START = innerWidth < 1024 ? 1.34 : 1.12; // лампа и ручка ждут за краем экрана
  let driven = false, want = START, shift = 0;
  if (window.gsap && window.ScrollTrigger) {
    // на телефоне (до 600px) блок не закрепляется: сравнение двигают пальцем, без пустого экрана вокруг кадра
    // компьютер: блок закреплён, пока свет проходит по машине; телефон: без закрепления, свет идёт, пока кадр проезжает экран
    gsap.matchMedia().add({ go: '(prefers-reduced-motion: no-preference) and (min-height: 480px)', narrow: '(max-width: 600px)' }, ({ conditions: { go, narrow } }) => {
      if (!go) return;
      driven = true;
      root.classList.add('is-driven');
      const path = { at: START };
      state.at = want = START;
      draw();
      let was = 0;
      const tl = gsap.timeline({
        scrollTrigger: narrow
          ? { trigger: photo, refreshPriority: 1, start: 'top 80%', end: 'bottom 30%', scrub: deepsScroll.scrub(0.5), invalidateOnRefresh: true }
          : { trigger: root, pin: true, refreshPriority: 1, start: 'top top', end: () => `+=${innerHeight * 1.5}`, scrub: deepsScroll.scrub(0.5), invalidateOnRefresh: true },
      });
      tl.to(path, {
        at: MIN, duration: 1.25, ease: 'sine.inOut',
        onUpdate: () => {
          const p = tl.progress();
          if (p === was) return;
          cancelAnimationFrame(frame);
          shift = grab ? 0 : (state.at - want) * Math.max(0, 1 - Math.abs(p - was) * 8);
          was = p;
          want = path.at;
          if (grab?.moved) return;
          state.at = want + shift;
          draw();
          say();
        },
      }).to({}, { duration: 0.25 });
      ScrollTrigger.sort();
      return () => { driven = false; root.classList.remove('is-driven'); state.at = REST; measure(); draw(); say(); };
    });
  }

  // Без прокрутки первый показ идёт сам: свет заходит справа и открывает чистый кузов
  let shown = calm.matches || driven;
  const show = () => { shown = true; watch.disconnect(); };
  const watch = new IntersectionObserver(([e]) => {
    if (!e.isIntersecting || shown || driven) return;
    show();
    glide(REST, 2600, (t) => t < 0.5 ? 4 * t ** 3 : 1 - (2 - 2 * t) ** 3 / 2);
  }, { threshold: 0.45 });
  watch.observe(photo);

  // Указатель: щелчок ставит линию, движение ведёт её за собой
  const place = (e) => {
    const r = photo.getBoundingClientRect();
    return (e.clientX - r.left + (e.clientY - r.top - r.height / 2) * LEAN) / W;
  };
  photo.addEventListener('pointerdown', (e) => {
    if (e.button) return;
    show();
    const onGrip = grip.contains(e.target);
    grab = { id: e.pointerId, x: e.clientX, shift: onGrip ? state.at - place(e) : 0, moved: onGrip };
    if (onGrip) { cancelAnimationFrame(frame); photo.setPointerCapture(e.pointerId); }
  });
  photo.addEventListener('pointermove', (e) => {
    if (!grab || grab.id !== e.pointerId) return;
    if (!grab.moved) {
      if (Math.abs(e.clientX - grab.x) < 6) return;
      grab.moved = true;
      cancelAnimationFrame(frame);
      photo.setPointerCapture(e.pointerId);
    }
    root.classList.add('is-dragging');
    state.at = clamp(place(e) + grab.shift);
    draw();
  });
  const drop = (e) => {
    if (!grab || grab.id !== e.pointerId) return;
    if (!grab.moved && e.type === 'pointerup') glide(clamp(place(e)), 700);
    else say();
    grab = null;
    root.classList.remove('is-dragging');
  };
  photo.addEventListener('pointerup', drop);
  photo.addEventListener('pointercancel', drop);

  grip.addEventListener('keydown', (e) => {
    const step = { ArrowLeft: -0.05, ArrowDown: -0.05, ArrowRight: 0.05, ArrowUp: 0.05, PageDown: -0.2, PageUp: 0.2 }[e.key];
    const to = e.key === 'Home' ? MIN : e.key === 'End' ? MAX : step ? clamp(state.at + step) : null;
    if (to === null) return;
    e.preventDefault();
    show();
    glide(to, 200);
  });

  new ResizeObserver(() => { measure(); draw(); }).observe(photo);
  document.fonts.ready.then(() => { measure(); draw(); });
  measure();
  draw();
  say();
})();
