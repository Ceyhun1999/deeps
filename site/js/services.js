// Сцена услуг: текущее фото во всю высоту, следующие стоят за ним наклонными створками.
// Слева один список: текущая услуга раскрыта в своей строке.
// Следующая створка наезжает на текущую; линия света на её кромке показывает, когда это случится.
// Обычно створки ведёт прокрутка (about.js вызывает deepsServices). На низких экранах и без GSAP
// они листаются сами каждые 3 секунды.
// Без JS остаётся обычная лента карточек. Движутся только transform и opacity.
// На телефоне (до 600px) вместо сцены обычный слайдер: карточки листаются пальцем, стрелками и сами каждые 3 секунды.
(() => {
  const root = document.querySelector('.services');
  if (!root) return;
  const items = [...root.querySelectorAll('.service')].map((el) => ({
    panel: el.querySelector('.service__panel'),
    img: el.querySelector('img'),
    shade: el.querySelector('.service__shade'),
    led: el.querySelector('.service__led span'),
    copy: el.querySelector('.service__copy'),
    name: el.querySelector('[data-go]'),
    title: el.querySelector('.service__title span'),
    body: el.querySelector('.service__body'),
  }));
  const arrows = root.querySelector('.services__arrows');
  const all = root.querySelector('.services__all');
  const calm = matchMedia('(prefers-reduced-motion: reduce)');
  const DELAY = 3000;
  const TIME = 1100;
  const EASE = 'cubic-bezier(.7, 0, .2, 1)';
  const n = items.length;
  const narrow = matchMedia('(max-width: 600px)');
  let mobile = false;

  root.classList.add('is-carousel');
  arrows.hidden = false;

  let order = items.map((_, i) => i);      // order[0] видна целиком, дальше очередь створок
  let slots = [], busy = false, held = false, visible = false, covered = false, clock = 0, bar, next = null;
  let drive = null, spot = 0;              // drive(id) прокручивает страницу к услуге, spot: место в ленте от 0 до n - 1

  // высота раскрытой строки по самой длинной услуге
  function reserve() {
    root.style.removeProperty('--open');
    const was = items.map(({ copy }) => copy.classList.contains('is-current'));
    let open = 0;
    items.forEach(({ copy }) => {
      copy.classList.add('is-current');
      open = Math.max(open, copy.offsetHeight);
      copy.classList.remove('is-current');
    });
    items.forEach(({ copy }, i) => copy.classList.toggle('is-current', was[i]));
    root.style.setProperty('--open', `${open}px`);
  }
  function measure() {
    const vw = root.clientWidth, small = matchMedia('(max-width: 900px)').matches;
    const h = items[0].panel.offsetHeight, slant = h * Math.tan(11 * Math.PI / 180);
    // левый край каждой створки; последняя ждёт за экраном
    const edges = small ? [-slant, vw * 0.8 - slant * 0.5, vw * 0.93 - slant * 0.5, vw * 1.06, vw * 1.2]
      : [0.37, 0.7, 0.8, 0.9, 1.01].map((k) => k * vw);
    const w = Math.ceil(edges[1] - edges[0] + slant + 4);
    root.style.setProperty('--slant', `${slant}px`);
    root.style.setProperty('--w', `${w}px`);
    // в узкой створке кадр сдвинут так, чтобы была видна его середина
    slots = edges.map((x, i) => ({ x, img: i ? ((edges[i + 1] ?? x + vw * 0.1) - x + slant - w) / 2 : 0, shade: i ? 0.35 + i * 0.1 : 0 }));
  }
  const tx = (x) => `translateX(${x}px)`;
  function place() {
    if (mobile) return;
    order.forEach((id, i) => {
      const { panel, img, shade } = items[id], s = slots[i];
      panel.style.zIndex = i + 1;
      panel.style.transform = tx(s.x);
      img.style.transform = tx(s.img);
      shade.style.opacity = s.shade;
    });
  }
  // Кадр для места k: сначала на кромке следующей створки растёт свет, затем она наезжает на текущую
  const HOLD = 0.38;
  function scrub(k) {
    spot = k;
    const base = Math.min(n - 1, Math.floor(k)), u = k - base;
    const p = Math.max(0, (u - HOLD) / (1 - HOLD)), t = p * p * (3 - 2 * p);
    const mix = (a, b) => a + (b - a) * t;
    items.forEach(({ panel, img, shade, led }, id) => {
      const j = (id - base + n) % n, s = slots[j];
      const to = j ? slots[j - 1] : { x: s.x, img: -s.x * 0.1, shade: 0.5 };
      panel.style.zIndex = j + 1;
      panel.style.transform = tx(mix(s.x, to.x));
      img.style.transform = tx(mix(s.img, to.img));
      shade.style.opacity = mix(s.shade, to.shade);
      led.style.transform = `scaleY(${j === 1 ? Math.min(1, u / HOLD) : 0})`;
      led.style.opacity = j === 1 ? 1 - Math.max(0, (t - 0.6) / 0.4) : 0;
    });
    order = items.map((_, i) => (base + i) % n);
    const now = t > 0.5 ? (base + 1) % n : base;
    if (!items[now].copy.classList.contains('is-current')) show(now, 500);
  }
  const goal = (id) => drive(Math.min(n - 1, Math.max(0, id)));
  window.deepsServices = {
    count: n,
    scrub: (k) => { if (drive) scrub(k); },
    start(go) {
      drive = go;
      stop();
      bar?.cancel();
      root.classList.add('is-driven');
      items.forEach(({ copy }) => copy.setAttribute('aria-live', 'off'));
      fit();
    },
    end() {
      drive = null;
      root.classList.remove('is-driven');
      items.forEach(({ led }) => led.removeAttribute('style'));
      if (mobile) return plan();
      order = items.map((_, i) => i);
      show(0, 0);
      fit();
      plan();
    },
  };
  function slide(id, a, b, duration) {
    const { panel, img, shade } = items[id], o = { duration, easing: EASE, fill: 'forwards' };
    return [
      panel.animate([{ transform: tx(a.x) }, { transform: tx(b.x) }], o),
      img.animate([{ transform: tx(a.img) }, { transform: tx(b.img) }], o),
      shade.animate([{ opacity: a.shade }, { opacity: b.shade }], o),
    ];
  }
  function show(id, duration = TIME) {
    const rows = [...items.map((i) => i.copy), all];
    const last = items.findIndex(({ copy }) => copy.classList.contains('is-current'));
    const before = rows.map((el) => el.offsetTop);
    items.forEach(({ copy, name }, i) => {
      copy.classList.toggle('is-current', i === id);
      name.setAttribute('aria-expanded', String(i === id));
    });
    if (!duration || calm.matches) return;
    // строки переезжают на новые места сдвигом, без анимации высоты
    const move = { duration: 700, easing: EASE };
    if (arrows.offsetParent === null) {
      rows.forEach((el, i) => {
        const dy = before[i] - el.offsetTop;
        if (dy) el.animate([{ transform: `translateY(${dy}px)` }, { transform: 'none' }], move);
      });
    }
    if (last >= 0 && last !== id) items[last].title.animate([{ opacity: 0 }, { opacity: 1 }], { duration: 400, delay: 250, fill: 'backwards' });
    const delay = duration * 0.2;
    items[id].title.animate([{ transform: 'translateY(110%)' }, { transform: 'none' }], { duration: 800, delay, easing: 'cubic-bezier(.2, .7, .2, 1)', fill: 'backwards' });
    [...items[id].body.children].forEach((el) => el.animate([{ opacity: 0 }, { opacity: 1 }], { duration: 500, delay: delay + 250, fill: 'backwards' }));
  }

  async function step(dir, duration = TIME) {
    const from = [...order];
    if (dir > 0) order.push(order.shift()); else order.unshift(order.pop());
    show(order[0], duration);
    if (calm.matches) return place();
    let moves;
    if (dir > 0) {
      // уходящий кадр остаётся на месте и чуть темнеет, пока его закрывает следующий
      moves = from.flatMap((id, i) => (i ? slide(id, slots[i], slots[i - 1], duration) : slide(id, slots[0], { ...slots[0], img: -slots[0].x * 0.1, shade: 0.5 }, duration)));
    } else {
      const back = items[order[0]];
      back.panel.style.zIndex = 0;
      moves = from.flatMap((id, i) => (i < n - 1 ? slide(id, slots[i], slots[i + 1], duration) : slide(id, { ...slots[0], shade: 0.5 }, slots[0], duration)));
    }
    await Promise.allSettled(moves.map((m) => m.finished));
    if (drive) scrub(spot); else place();
    moves.forEach((m) => m.cancel());
  }
  async function travel(dir, count = 1, auto = false) {
    if (mobile) { slider.go(slider.at() + dir); return; }
    if (drive) { goal(Math.round(spot) + dir); return; }
    if (busy || !count) return;
    busy = true;
    stop();
    for (let i = 0; i < count; i++) await step(dir, count > 1 ? 520 : TIME);
    busy = false;
    const id = next;
    next = null;
    if (id !== null && id !== order[0]) jump(id); // нажали, пока створки ехали
    else plan(auto);
  }

  function stop() { clearTimeout(clock); }
  // после автосмены шаг ровно 3 секунды вместе с движением; после любого действия человека полные 3 секунды покоя
  function plan(auto) {
    if (mobile) { slider.plan(); return; }
    if (busy || drive) return;
    stop();
    bar?.cancel();
    const run = !calm.matches && !held && visible && !covered && !document.hidden;
    items.forEach(({ copy }) => copy.setAttribute('aria-live', run ? 'off' : 'polite'));
    if (!run) return;
    const wait = auto === true ? DELAY - TIME : DELAY, total = wait + TIME;
    const led = items[order[1]].led;
    bar = led.animate([
      { transform: 'scaleY(0)', opacity: 1, easing: 'linear' },
      { transform: 'scaleY(1)', opacity: 1, offset: wait / total },
      { transform: 'scaleY(1)', opacity: 1, offset: (wait + TIME * 0.6) / total },
      { transform: 'scaleY(1)', opacity: 0 },
    ], { duration: total });
    clock = setTimeout(() => travel(1, 1, true), wait);
  }

  arrows.addEventListener('click', (e) => {
    const move = e.target.closest('[data-move]');
    if (move) { bar?.cancel(); travel(Number(move.dataset.move)); }
  });
  function jump(id) {
    if (mobile) { slider.go(id); return; }
    if (drive) { goal(id); return; }
    if (busy) { next = id; return; }
    if (id === order[0]) { plan(); return; } // открытая карточка: отсчёт начинается заново
    const at = order.indexOf(id);
    bar?.cancel();
    if (at <= n / 2) travel(1, at); else travel(-1, n - at);
  }
  items.forEach(({ panel, name }, id) => [panel, name].forEach((el) => el.addEventListener('click', () => jump(id))));

  // пока человек наводит курсор на список или ходит по ним с клавиатуры, сцена стоит
  [...items.map((i) => i.copy), all, arrows].forEach((el) => {
    el.addEventListener('pointerenter', (e) => { if (e.pointerType === 'mouse') { held = true; plan(); } });
    el.addEventListener('pointerleave', (e) => { if (e.pointerType === 'mouse') { held = false; plan(); } });
  });
  root.addEventListener('focusin', (e) => { if (e.target !== root && e.target.matches(':focus-visible')) { held = true; plan(); } });
  root.addEventListener('focusout', (e) => { if (!root.contains(e.relatedTarget)) { held = false; plan(); } });
  // пока услуги закрыты блоком о компании, они не листаются
  root.addEventListener('deeps:cover', (e) => { covered = e.detail; plan(); });
  document.addEventListener('visibilitychange', plan);
  calm.addEventListener('change', plan);
  new IntersectionObserver(([e]) => { visible = e.isIntersecting; plan(); }, { threshold: 0.3 }).observe(root);

  // свайп пальцем
  let x0 = null;
  root.addEventListener('pointerdown', (e) => { x0 = e.pointerType === 'mouse' ? null : e.clientX; });
  root.addEventListener('touchend', (e) => {
    if (x0 === null || mobile) return;
    const dx = e.changedTouches[0].clientX - x0;
    x0 = null;
    if (Math.abs(dx) > 40) { bar?.cancel(); travel(dx < 0 ? 1 : -1); }
  }, { passive: true });

  const fit = () => { if (mobile) return; reserve(); measure(); if (drive) scrub(spot); else place(); };

  /* ---------- Телефон: обычный слайдер. Лента сдвигается transform, листается свайпом и стрелками, прокрутка её не трогает ---------- */
  const slider = (() => {
    const track = root.querySelector('.services__track');
    const cards = [...track.children];
    const count = document.createElement('p');
    count.className = 'services__count';
    count.setAttribute('aria-hidden', 'true');
    arrows.prepend(count);
    let i = 0, timer = 0, touching = false, x0 = 0, y0 = 0, dx = 0, lock = null, dragged = false;
    const stepW = () => (cards[1] ? cards[1].offsetLeft - cards[0].offsetLeft : track.clientWidth);
    const put = (x, smooth) => {
      track.style.transition = smooth && !calm.matches ? '' : 'none';
      track.style.transform = `translateX(${x}px)`;
    };
    const halt = () => clearTimeout(timer);
    function plan() {
      halt();
      if (!mobile || touching || calm.matches || !visible || covered || document.hidden) return;
      timer = setTimeout(() => go(i + 1), DELAY);
    }
    function go(k) {
      i = (k + n) % n;
      put(-i * stepW(), true);
      count.textContent = `${i + 1} / ${n}`;
      plan();
    }
    // палец ведёт ленту только по горизонтали; вертикальный жест остаётся прокруткой страницы
    track.addEventListener('touchstart', (e) => {
      if (!mobile) return;
      touching = true; halt();
      x0 = e.touches[0].clientX; y0 = e.touches[0].clientY; dx = 0; lock = null; dragged = false;
    }, { passive: true });
    track.addEventListener('touchmove', (e) => {
      if (!mobile || lock === 'y') return;
      dx = e.touches[0].clientX - x0;
      const dy = e.touches[0].clientY - y0;
      if (lock === null && Math.abs(dx) + Math.abs(dy) > 8) lock = Math.abs(dx) > Math.abs(dy) ? 'x' : 'y';
      if (lock !== 'x') return;
      dragged = true;
      const edge = (i === 0 && dx > 0) || (i === n - 1 && dx < 0);
      put(-i * stepW() + dx * (edge ? 0.3 : 1), false);
    }, { passive: true });
    const release = () => {
      if (!mobile) return;
      touching = false;
      if (lock === 'x' && Math.abs(dx) > 40) go(Math.max(0, Math.min(n - 1, i + (dx < 0 ? 1 : -1))));
      else go(i);
    };
    track.addEventListener('touchend', release, { passive: true });
    track.addEventListener('touchcancel', release, { passive: true });
    // после свайпа нажатие на кнопку не срабатывает
    track.addEventListener('click', (e) => { if (dragged) { e.preventDefault(); e.stopPropagation(); dragged = false; } }, true);
    // клавиатура: карточка с фокусом выезжает на место
    track.addEventListener('focusin', (e) => {
      if (!mobile) return;
      const k = cards.findIndex((c) => c.contains(e.target));
      if (k >= 0 && k !== i) { track.parentElement.scrollLeft = 0; go(k); }
    });
    window.addEventListener('resize', () => { if (mobile) put(-i * stepW(), false); });
    return {
      at: () => i, go, plan,
      // все фото ленты грузим сразу: иначе карточка въезжает пустой и фото вспыхивает
      on() { i = 0; cards.forEach((c) => { const im = c.querySelector('img'); if (im) im.loading = 'eager'; }); put(0, false); count.textContent = `1 / ${n}`; plan(); },
      off() { halt(); track.removeAttribute('style'); },
    };
  })();

  function setMode() {
    mobile = narrow.matches;
    if (mobile) {
      stop();
      bar?.cancel();
      root.classList.remove('is-carousel');
      items.forEach(({ panel, img, shade, led, copy, name }) => {
        [panel, img, shade, led].forEach((el) => el.removeAttribute('style'));
        copy.classList.remove('is-current');
        copy.removeAttribute('aria-live');
        name.removeAttribute('aria-expanded');
      });
      slider.on();
    } else {
      slider.off();
      root.classList.add('is-carousel');
      order = items.map((_, i) => i);
      show(order[0], 0);
      fit();
      plan();
    }
  }
  narrow.addEventListener('change', setMode);
  show(order[0], 0);
  setMode();
  document.fonts?.ready.then(fit);
  new ResizeObserver(fit).observe(root);
  plan();
})();
