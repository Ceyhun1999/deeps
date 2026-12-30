// Страница услуги: пункт «Что входит», который сейчас читают, зажигает свою зону на схеме машины;
// этапы работы проходит линия света; у полировки блик бежит по лаку вместе с прокруткой.
(() => {
  /* ---------- Схема и список ---------- */
  const incl = document.querySelector('.sv-incl');
  if (incl) {
    const items = [...incl.querySelectorAll('.sv-incl__item')];
    const stage = incl.querySelector('.sv-incl__stage');
    const zones = [...incl.querySelectorAll('.car__zone')];
    const narrow = window.matchMedia('(max-width: 1023px)');
    let current = null, held = null, frame = 0;

    const light = (item) => {
      if (item === current) return;
      current = item;
      items.forEach((el) => el.classList.toggle('is-on', el === item));
      const want = (item.dataset.zone || '').split(' ');
      zones.forEach((z) => z.classList.toggle('is-lit', want.includes(z.dataset.zone)));
    };
    // текущий пункт тот, что ближе всего к линии чтения: середина экрана или, когда схема сверху, место под ней
    const pick = () => {
      frame = 0;
      if (held) return;
      const vh = window.innerHeight;
      const top = narrow.matches ? stage.getBoundingClientRect().bottom : 0;
      const line = top + (vh - top) * 0.42;
      let best = items[0], gap = Infinity;
      items.forEach((el) => {
        const r = el.getBoundingClientRect();
        const d = Math.abs(r.top + r.height / 2 - line);
        if (d < gap) { gap = d; best = el; }
      });
      light(best);
    };
    const ask = () => { if (!frame) frame = requestAnimationFrame(pick); };
    items.forEach((el) => {
      el.addEventListener('pointerenter', (e) => { if (e.pointerType === 'mouse') { held = el; light(el); } });
      el.addEventListener('pointerleave', () => { held = null; });
      el.addEventListener('focusin', () => { held = el; light(el); });
      el.addEventListener('focusout', () => { held = null; ask(); });
    });
    window.addEventListener('scroll', ask, { passive: true });
    window.addEventListener('resize', ask);
    light(items[0]);
    ask();
  }

  /* ---------- Этапы: линия под номерами ---------- */
  const steps = document.querySelector('.sv-steps');
  if (steps) {
    const list = steps.querySelector('.sv-steps__list');
    const rail = steps.querySelector('.sv-steps__rail');
    const lis = [...list.children];
    lis.forEach((li, i) => li.style.setProperty('--i', i));
    // линия ложится ровно под номера: на компьютере поперёк, на телефоне вдоль
    const place = () => {
      const first = lis[0], last = lis[lis.length - 1];
      const vertical = first.offsetLeft === last.offsetLeft;
      if (vertical) {
        rail.style.setProperty('--rail-top', `${list.offsetTop + 10}px`);
        rail.style.setProperty('--rail-h', `${last.offsetTop - first.offsetTop}px`);
      } else {
        rail.style.setProperty('--rail-top', `${list.offsetTop + 26}px`);
        rail.style.removeProperty('--rail-h');
      }
    };
    place();
    window.addEventListener('resize', place);
    document.fonts?.ready.then(place);
    if ('IntersectionObserver' in window) {
      steps.classList.add('is-ready');
      const watch = new IntersectionObserver((entries) => {
        if (!entries.some((e) => e.isIntersecting)) return;
        steps.classList.add('is-run');
        watch.disconnect();
      }, { threshold: 0.35 });
      watch.observe(list);
    }
  }

  /* ---------- Полировка: блик по лаку ---------- */
  const shine = document.querySelector('.sv-gloss__shine');
  if (shine && window.gsap && window.ScrollTrigger) {
    gsap.registerPlugin(ScrollTrigger);
    gsap.matchMedia().add('(prefers-reduced-motion: no-preference)', () => {
      gsap.fromTo(shine, { xPercent: -120, skewX: -11 }, {
        xPercent: 460, skewX: -11, ease: 'none',
        scrollTrigger: { trigger: shine.parentElement, start: 'top 85%', end: 'bottom 20%', scrub: 0.6 },
      });
    });
  }
})();
