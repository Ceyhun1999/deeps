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

  /* ---------- Журнал: слайдер статей ---------- */
  const read = document.querySelector('.sv-read');
  if (read) {
    const view = read.querySelector('.sv-read__view');
    const track = read.querySelector('.sv-read__track');
    const cards = [...track.children];
    const nav = read.querySelector('.sv-read__nav');
    const count = read.querySelector('.sv-read__count');
    const calm = window.matchMedia('(prefers-reduced-motion: reduce)');
    let index = 0, timer = 0, hover = false, focus = false, seen = false;

    // крайний сдвиг: последняя карточка доходит до правого края, дальше не едем
    const left = (c) => c.offsetLeft - cards[0].offsetLeft; // положение внутри ленты
    const limit = () => Math.max(0, track.scrollWidth - view.clientWidth);
    const last = () => { const max = limit(); const i = cards.findIndex((c) => left(c) >= max - 2); return i < 0 ? cards.length - 1 : i; };
    const shift = (i) => Math.min(left(cards[i]), limit());

    const go = (i) => {
      const end = last();
      index = i > end ? 0 : i < 0 ? end : i;
      track.style.transform = `translateX(${-shift(index)}px)`;
      count.textContent = `${index + 1} / ${end + 1}`;
      cards.forEach((c) => {
        const r = left(c) - shift(index);
        const off = r < -2 || r + c.offsetWidth > view.clientWidth + 2;
        c.querySelector('a').tabIndex = off ? -1 : 0;
      });
    };
    const fit = () => { nav.hidden = last() === 0; go(Math.min(index, last())); };

    // автосмена каждые 3 секунды, пока блок на экране и его не трогают
    const stop = () => { clearInterval(timer); timer = 0; };
    const run = () => {
      stop();
      if (calm.matches || hover || focus || !seen || document.hidden || last() === 0) return;
      timer = setInterval(() => go(index + 1), 3000);
    };

    nav.addEventListener('click', (e) => {
      const b = e.target.closest('[data-move]');
      if (!b) return;
      go(index + Number(b.dataset.move));
      run();
    });
    read.addEventListener('pointerenter', (e) => { if (e.pointerType === 'mouse') { hover = true; stop(); } });
    read.addEventListener('pointerleave', () => { hover = false; run(); });
    read.addEventListener('focusin', () => { focus = true; stop(); });
    read.addEventListener('focusout', (e) => { if (!read.contains(e.relatedTarget)) { focus = false; run(); } });
    document.addEventListener('visibilitychange', run);
    calm.addEventListener('change', run);

    // свайп: горизонтальное движение листает, вертикальное остаётся прокруткой страницы
    let x0 = 0, y0 = 0, dx = 0, axis = '', id = null;
    view.addEventListener('pointerdown', (e) => {
      if (e.pointerType === 'mouse' && e.button !== 0) return;
      x0 = e.clientX; y0 = e.clientY; dx = 0; axis = ''; id = e.pointerId;
    });
    view.addEventListener('pointermove', (e) => {
      if (e.pointerId !== id) return;
      const mx = e.clientX - x0, my = e.clientY - y0;
      if (!axis && Math.hypot(mx, my) > 8) {
        axis = Math.abs(mx) > Math.abs(my) ? 'x' : 'y';
        if (axis === 'x') { view.classList.add('is-drag'); view.setPointerCapture(id); stop(); }
      }
      if (axis !== 'x') return;
      dx = mx;
      const edge = (index === 0 && dx > 0) || (index === last() && dx < 0) ? 0.3 : 1;
      track.style.transform = `translateX(${-shift(index) + dx * edge}px)`;
    });
    const up = (e) => {
      if (e.pointerId !== id) return;
      id = null;
      if (axis !== 'x') return;
      view.classList.remove('is-drag');
      const step = Math.abs(dx) > 48 ? (dx < 0 ? 1 : -1) : 0;
      const next = Math.max(0, Math.min(last(), index + step));
      go(next);
      run();
    };
    view.addEventListener('pointerup', up);
    view.addEventListener('pointercancel', up);
    // после перетаскивания мышью клик по карточке не открывает статью
    view.addEventListener('click', (e) => { if (Math.abs(dx) > 8) { e.preventDefault(); dx = 0; } }, true);

    if ('IntersectionObserver' in window) {
      new IntersectionObserver((entries) => { seen = entries[0].isIntersecting; run(); }, { threshold: 0.3 }).observe(view);
    } else { seen = true; }
    window.addEventListener('resize', fit);
    fit();
    run();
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
