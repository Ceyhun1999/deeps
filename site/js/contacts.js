// Контакты: ночной план города с линией света, сутки с часами работы и форма заявки.
// План рисуется кодом и каждый раз одинаковый: это не карта настоящего места, адреса у ателье пока нет.
// Движутся только transform и opacity.
(() => {
  const calm = matchMedia('(prefers-reduced-motion: reduce)');
  const fine = matchMedia('(hover: hover) and (pointer: fine)');

  /* ---------- План города ---------- */
  const reach = document.querySelector('.reach');
  const dim = reach.querySelector('.reach__streets');
  const lit = reach.querySelector('.reach__lit canvas');
  const lamp = reach.querySelector('.reach__lamp');
  const litBox = reach.querySelector('.reach__lit');
  const pin = reach.querySelector('.reach__pin');

  const random = (seed) => () => { // одинаковый план при каждом показе
    seed = (seed + 0x6d2b79f5) | 0;
    let t = Math.imul(seed ^ (seed >>> 15), 1 | seed);
    t = (t + Math.imul(t ^ (t >>> 7), 61 | t)) ^ t;
    return ((t ^ (t >>> 14)) >>> 0) / 4294967296;
  };

  function plan(W, H) {
    const rnd = random(11), k = Math.max(W, H) / 1600;
    const major = new Path2D(), water = new Path2D(), parks = new Path2D();
    // кварталы: три района с разным наклоном сетки, границы между ними неровные
    const split = (y) => W * (0.36 + 0.05 * Math.sin(y / H * 3.1));
    const split2 = (y) => W * (0.72 + 0.04 * Math.cos(y / H * 2.3));
    const districts = [
      { angle: -0.05, from: () => -W, to: split },
      { angle: 0.19, from: split, to: split2 },
      { angle: -0.42, from: split2, to: () => W * 2 },
    ];
    const R = Math.hypot(W, H);
    districts.forEach(({ angle, from, to }) => {
      const clip = new Path2D();
      clip.moveTo(from(0), 0);
      for (let y = 0; y <= H; y += 20) clip.lineTo(from(y), y);
      for (let y = H; y >= 0; y -= 20) clip.lineTo(to(y), y);
      clip.closePath();
      const lines = new Path2D();
      [angle, angle + Math.PI / 2 + (rnd() - 0.5) * 0.12].forEach((a) => {
        const dx = Math.cos(a), dy = Math.sin(a), nx = -dy, ny = dx;
        for (let o = -R; o < R; o += (26 + rnd() * 58) * k) {
          // улица из отрезков: иногда обрывается тупиком
          for (let s = -R; s < R;) {
            const len = (60 + rnd() * 260) * k, gap = rnd() < 0.22 ? (30 + rnd() * 90) * k : 0;
            const x1 = W / 2 + nx * o + dx * s, y1 = H / 2 + ny * o + dy * s;
            lines.moveTo(x1, y1);
            lines.lineTo(x1 + dx * len, y1 + dy * len);
            s += len + gap;
          }
        }
      });
      districts.clip ??= [];
      districts.clip.push([clip, lines]);
    });
    // проспекты по границам районов и одна дуга через весь город
    const avenue = (f) => { major.moveTo(f(0), 0); for (let y = 0; y <= H; y += 12) major.lineTo(f(y), y); };
    avenue(split);
    avenue(split2);
    major.moveTo(0, H * 0.86);
    major.bezierCurveTo(W * 0.3, H * 0.6, W * 0.62, H * 0.92, W, H * 0.38);
    // река
    const river = (t, side) => {
      const x = t * W, y = H * (0.18 + 0.1 * Math.sin(t * 4.2) + 0.06 * t) + side * 22 * k;
      return [x, y];
    };
    water.moveTo(...river(0, -1));
    for (let t = 0; t <= 1.001; t += 0.01) water.lineTo(...river(t, -1));
    for (let t = 1; t >= -0.001; t -= 0.01) water.lineTo(...river(t, 1));
    water.closePath();
    // парки: пустые пятна без улиц
    for (let i = 0; i < 5; i++) {
      const cx = W * (0.15 + rnd() * 0.75), cy = H * (0.35 + rnd() * 0.6), r = (40 + rnd() * 70) * k;
      parks.ellipse(cx, cy, r * (1 + rnd()), r, rnd() * 3, 0, Math.PI * 2);
    }
    return { clips: districts.clip, major, water, parks, k };
  }

  function paint(canvas, map, W, H, tone) {
    const dpr = Math.min(devicePixelRatio || 1, 2);
    canvas.width = Math.round(W * dpr);
    canvas.height = Math.round(H * dpr);
    const c = canvas.getContext('2d');
    c.setTransform(dpr, 0, 0, dpr, 0, 0);
    c.lineCap = 'round';
    c.strokeStyle = tone.minor;
    c.lineWidth = Math.max(0.7, 1 * map.k);
    map.clips.forEach(([clip, lines]) => { c.save(); c.clip(clip); c.stroke(lines); c.restore(); });
    c.fillStyle = '#0a0a0b';
    c.fill(map.parks);
    c.fill(map.water);
    c.strokeStyle = tone.edge;
    c.setLineDash([2, 5]);
    c.stroke(map.parks);
    c.setLineDash([]);
    c.stroke(map.water);
    c.strokeStyle = tone.major;
    c.lineWidth = Math.max(1.6, 2.6 * map.k);
    c.stroke(map.major);
  }

  let rest = 0, now = 0, goal = 0, frame = 0, W = 0;
  const put = (x) => {
    now = x;
    lamp.style.transform = `translateX(${x}px) skewX(-11deg)`;
    litBox.style.transform = `skewX(11deg) translateX(${-x}px)`;
  };
  function draw() {
    W = reach.clientWidth;
    const H = reach.clientHeight, map = plan(W, H);
    paint(dim, map, W, H, { minor: 'rgb(170 176 184 / .16)', major: 'rgb(190 196 204 / .3)', edge: 'rgb(170 176 184 / .22)' });
    paint(lit, map, W, H, { minor: 'rgb(236 241 248 / .62)', major: 'rgb(255 255 255 / .95)', edge: 'rgb(236 241 248 / .7)' });
    litBox.style.width = `${W}px`;
    const p = pin.getBoundingClientRect(), box = reach.getBoundingClientRect();
    rest = p.left + p.width / 2 - box.left - lamp.offsetWidth * 0.66; // линия света останавливается у монограммы
  }

  // свет догоняет цель плавно и засыпает, когда дошёл
  const follow = () => {
    const d = goal - now;
    put(Math.abs(d) < 0.5 ? goal : now + d * 0.09);
    frame = Math.abs(d) < 0.5 ? 0 : requestAnimationFrame(follow);
  };
  const aim = (x) => { goal = x; frame ||= requestAnimationFrame(follow); };

  function sweep() {
    if (calm.matches) { put(rest); goal = rest; return; }
    const from = -lamp.offsetWidth * 1.4, start = performance.now(), time = 2600;
    const ease = (t) => (t < 0.5 ? 4 * t ** 3 : 1 - (-2 * t + 2) ** 3 / 2);
    const step = (t) => {
      const p = Math.min(1, (t - start) / time);
      put(from + (rest - from) * ease(p));
      if (p < 1) frame = requestAnimationFrame(step);
      else { frame = 0; goal = rest; }
    };
    frame = requestAnimationFrame(step);
  }

  draw();
  put(-lamp.offsetWidth * 1.4);
  (document.fonts?.ready ?? Promise.resolve()).then(() => { draw(); sweep(); });
  let width = innerWidth;
  addEventListener('resize', () => {
    if (innerWidth === width) return; // на телефоне высота меняется от панели браузера, план не перерисовываем
    width = innerWidth;
    cancelAnimationFrame(frame);
    frame = 0;
    draw();
    put(goal = rest);
  });
  // курсор ведёт свет по плану
  reach.addEventListener('pointermove', (e) => {
    if (!fine.matches || calm.matches || e.pointerType !== 'mouse') return;
    aim(e.clientX - reach.getBoundingClientRect().left - lamp.offsetWidth * 0.9);
  });
  reach.addEventListener('pointerleave', () => { if (!calm.matches) aim(rest); });

  /* ---------- Сутки: время работы загорается, когда шкала видна ---------- */
  const open = document.querySelector('.hours__open');
  if (open && !calm.matches && 'IntersectionObserver' in window) {
    open.style.transform = 'scaleX(0)';
    const seen = new IntersectionObserver(([e]) => {
      if (!e.isIntersecting) return;
      seen.disconnect();
      open.animate([{ transform: 'scaleX(0)' }, { transform: 'scaleX(1)' }], { duration: 1400, easing: 'cubic-bezier(.65, 0, .2, 1)', fill: 'forwards' })
        .finished.then(() => { open.style.transform = ''; });
    }, { threshold: 0.8 });
    seen.observe(open);
  }

  /* ---------- Заявка ---------- */
  // Телефон с выбором страны (intl-tel-input, как в окне записи): библиотека грузится, когда форма близко или поле в фокусе.
  // На сервер уходит полный международный номер (phone_full) и страна (phone_country).
  const form = document.querySelector('.ask__form');
  const state = form.querySelector('.ask__state');
  const submit = form.querySelector('[type="submit"]');
  const phoneEl = form.elements.phone;
  const ITI = 'https://cdn.jsdelivr.net/npm/intl-tel-input@29.5.13/dist/';
  const loadUtils = () => import(`${ITI}js/utils.js`);
  let iti = null, lib = null, wanted = '';
  const load = () => lib ||= new Promise((resolve, reject) => {
    if (window.intlTelInput) { resolve(); return; }
    if (!document.querySelector(`link[href="${ITI}css/intlTelInput.min.css"]`)) {
      const css = document.createElement('link');
      css.rel = 'stylesheet';
      css.href = `${ITI}css/intlTelInput.min.css`;
      document.head.append(css);
    }
    const js = document.createElement('script');
    js.src = `${ITI}js/intlTelInput.min.js`;
    js.onload = () => (window.intlTelInput ? resolve() : reject(new Error('intl-tel-input')));
    js.onerror = reject;
    document.head.append(js);
    setTimeout(() => reject(new Error('timeout')), 8000);
  }).catch(() => null); // CDN недоступен: остаётся обычное поле, проверка по числу цифр
  async function phone() {
    await load();
    if (iti || !window.intlTelInput) return;
    iti = window.intlTelInput(phoneEl, {
      initialCountry: 'ru',
      countryOrder: ['ru', 'by', 'kz', 'uz', 'am', 'az', 'kg', 'tj'],
      countryNameLocale: 'ru',
      uiTranslations: {
        selectedCountryAriaLabel: 'Страна для номера: ${countryName} (${dialCode}). Изменить',
        noCountrySelected: 'Выберите страну',
        countryListAriaLabel: 'Список стран',
        searchPlaceholder: 'Поиск страны',
        clearSearchAriaLabel: 'Очистить поиск',
        closeCountrySelectorAriaLabel: 'Закрыть',
        searchEmptyState: 'Ничего не нашлось',
        searchSummaryAria: (n) => (n ? `Найдено стран: ${n}` : 'Ничего не нашлось'),
      },
      countrySearch: true,
      separateDialCode: true,
      strictMode: true,
      loadUtils,
      hiddenInputs: () => ({ phone: 'phone_full', country: 'phone_country' }),
      fullscreenParent: form, // список стран на телефоне внутри формы: там его цвета
      containerClass: 'ask__iti',
    });
    phoneEl.addEventListener('countrychange', () => { if (tried) check(phoneEl); });
    if (wanted) { iti.setNumber(wanted); wanted = ''; }
  }
  if ('IntersectionObserver' in window) {
    const soon = new IntersectionObserver(([e]) => { if (e.isIntersecting) { soon.disconnect(); phone(); } }, { rootMargin: '600px 0px' });
    soon.observe(form);
  }
  phoneEl.addEventListener('focus', phone, { once: true });

  const say = (field, text) => {
    const box = document.getElementById(`${field.id}-error`);
    if (box) box.textContent = text;
    field.setAttribute('aria-invalid', String(Boolean(text)));
    return !text;
  };
  const PHONE = {
    TOO_SHORT: 'В номере не хватает цифр.',
    TOO_LONG: 'В номере лишние цифры.',
    INVALID_COUNTRY_CODE: 'Проверьте код страны.',
  };
  const rules = {
    name: (v) => (v.trim() ? '' : 'Напишите, как к вам обращаться.'),
    phone: (v) => {
      if (!v.trim()) return 'Укажите телефон, чтобы мы могли ответить.';
      const valid = iti?.isValidNumber();
      if (valid === true) return '';
      if (valid === false) return PHONE[iti.getValidationError()] ?? 'Проверьте номер: для выбранной страны он не подходит.';
      const digits = v.replace(/\D/g, '').length; // проверка номера ещё не загрузилась
      return digits >= 10 && digits <= 15 ? '' : 'Проверьте номер: в нём должно быть от 10 до 15 цифр.';
    },
    agree: (_, el) => (el.checked ? '' : 'Без согласия мы не сможем принять заявку.'),
  };
  const check = (el) => say(el, rules[el.name](el.value, el));
  let tried = false;
  Object.keys(rules).forEach((name) => {
    const el = form.elements[name];
    el.addEventListener(el.type === 'checkbox' ? 'change' : 'blur', () => { if (tried) check(el); });
    el.addEventListener('input', () => { if (tried && el.getAttribute('aria-invalid') === 'true') check(el); });
  });
  const full = () => iti?.getNumber() || phoneEl.value.trim();

  // Итог показывают отдельные страницы. При ошибке поля сохраняются до конца визита, чтобы не вводить их снова.
  // В черновике contact — полный номер (так его оставляет и окно записи), nick — ник в мессенджере
  const DRAFT = 'deeps-request';
  const keep = (key, value) => { try { if (value === null) sessionStorage.removeItem(key); else sessionStorage.setItem(key, value); return true; } catch { return false; } };
  try {
    const draft = JSON.parse(sessionStorage.getItem(DRAFT));
    if (draft) {
      form.elements.name.value = draft.name ?? '';
      form.elements.task.value = draft.task ?? '';
      form.elements.nick.value = draft.nick ?? '';
      const number = draft.contact ?? '';
      if (/^\+?[\d\s()-]+$/.test(number)) { phoneEl.value = number; wanted = number; }
      else if (number && !draft.nick) form.elements.nick.value = number; // старый черновик: там мог быть ник
    }
  } catch {}
  const done = () => {
    keep(DRAFT, null);
    keep('deeps-sent', '1');
    location.href = 'request-sent.html';
  };
  const fail = () => {
    const v = (n) => form.elements[n].value.trim();
    const saved = keep(DRAFT, JSON.stringify({ name: v('name'), contact: full(), nick: v('nick'), task: form.elements.task.value }));
    if (saved && navigator.onLine) { location.href = 'request-error.html'; return; }
    // без интернета другая страница не откроется, поэтому сообщаем здесь
    state.innerHTML = navigator.onLine
      ? 'Заявка не&nbsp;отправилась. Попробуйте ещё раз чуть позже или <a href="#telegram">напишите нам в&nbsp;Telegram</a>.'
      : 'Похоже, нет интернета. Проверьте связь и&nbsp;отправьте заявку ещё раз: всё введённое на&nbsp;месте.';
  };

  let sending = false;
  form.addEventListener('submit', async (e) => {
    e.preventDefault();
    if (sending) return;
    tried = true;
    state.textContent = '';
    const bad = Object.keys(rules).map((name) => form.elements[name]).filter((el) => !check(el));
    if (bad.length) { bad[0].focus(); return; }
    if (form.elements.company.value) { done(); return; } // заполнил робот: делаем вид, что всё в порядке
    const endpoint = form.dataset.endpoint;
    if (!endpoint) { fail(); return; }
    const data = new FormData(form);
    data.set('phone_full', full());
    data.set('phone_country', iti?.getSelectedCountry()?.iso2 ?? '');
    sending = true;
    submit.setAttribute('aria-disabled', 'true');
    state.textContent = 'Отправляем…';
    try {
      const answer = await fetch(endpoint, { method: 'POST', body: data, headers: { Accept: 'application/json' } });
      if (!answer.ok) throw new Error(answer.status);
      done();
    } catch {
      fail();
    } finally {
      sending = false;
      submit.removeAttribute('aria-disabled');
    }
  });
})();
