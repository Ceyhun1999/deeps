// Лёгкий режим, только для устройств, которые не тянут анимации.
// Все сцены сайта (GSAP matchMedia, Lenis, слайдеры) уже выключаются при «Меньше движения».
// Здесь мы подменяем ответ на этот вопрос: если компьютер не справляется, сайт считает, что движение нужно уменьшить.
// Что включает режим:
//   1. Замер кадров во время прокрутки: два окна подряд с частотой ниже ~25 кадров в секунду.
//   2. Режим «Экономия трафика» или 2 ГБ памяти и меньше.
//   3. Уже найденный раньше результат (хранится 7 дней, чтобы следующие страницы не начинали с рывков).
// На нормальном железе ничего не меняется. Проверка вручную: ?lite=1 включить, ?lite=0 выключить и забыть.
// Скрипт стоит в <head> первым, до GSAP и остальных скриптов.
(() => {
  const KEY = 'deeps-lite';
  const WEEK = 7 * 24 * 3600 * 1000;
  const root = document.documentElement;
  const nativeMatch = window.matchMedia.bind(window);
  const lists = new Map(); // запрос → обёртка, GSAP спрашивает один и тот же запрос много раз
  let lite = false;

  const read = () => { try { const v = JSON.parse(localStorage.getItem(KEY)); return v && Date.now() - v.t < WEEK; } catch { return false; } };
  const save = (on) => { try { on ? localStorage.setItem(KEY, JSON.stringify({ t: Date.now() })) : localStorage.removeItem(KEY); } catch {} };

  const param = new URLSearchParams(location.search).get('lite');
  if (param === '0') save(false);
  const net = navigator.connection;
  lite = param === '1' || (param !== '0' && (read() || Boolean(net && net.saveData) || (navigator.deviceMemory > 0 && navigator.deviceMemory <= 2)));
  if (lite) root.classList.add('is-lite');

  // В лёгком режиме «no-preference» никогда не совпадает, а «reduce» совпадает всегда.
  const NEVER = '(min-width: 100000px)', ALWAYS = '(min-width: 0px)';
  const liteQuery = (q) => q.replace(/\(\s*prefers-reduced-motion\s*:\s*no-preference\s*\)/g, NEVER).replace(/\(\s*prefers-reduced-motion\s*:\s*reduce\s*\)/g, ALWAYS).replace(/\(\s*prefers-reduced-motion\s*\)/g, NEVER);

  window.matchMedia = (query) => {
    if (!/prefers-reduced-motion/.test(query)) return nativeMatch(query);
    if (lists.has(query)) return lists.get(query);
    const real = nativeMatch(query), alt = nativeMatch(liteQuery(query));
    const subs = new Set();
    let last = null;
    const list = {
      media: query,
      onchange: null,
      get matches() { return lite ? alt.matches : real.matches; },
      addEventListener(type, fn) { if (type === 'change' && fn) subs.add(fn); },
      removeEventListener(type, fn) { if (type === 'change') subs.delete(fn); },
      addListener(fn) { if (fn) subs.add(fn); },
      removeListener(fn) { subs.delete(fn); },
      dispatchEvent() { return true; },
      _emit() {
        const now = list.matches;
        if (now === last) return;
        last = now;
        const event = { matches: now, media: query, type: 'change', target: list, currentTarget: list };
        subs.forEach((fn) => fn.call(list, event));
        if (typeof list.onchange === 'function') list.onchange.call(list, event);
      },
    };
    last = list.matches;
    real.addEventListener('change', () => list._emit());
    alt.addEventListener('change', () => list._emit());
    lists.set(query, list);
    return list;
  };

  // Включение на ходу: сцены откатываются, закрепления снимаются. Держим на месте блок, который был вверху экрана.
  function goLite() {
    if (lite) return;
    const at = document.elementFromPoint(innerWidth / 2, Math.min(innerHeight - 1, 120));
    const anchor = at && at.closest('main section, footer');
    const shift = anchor ? anchor.getBoundingClientRect().top : 0;
    lite = true;
    save(true);
    root.classList.add('is-lite');
    lists.forEach((l) => l._emit());
    requestAnimationFrame(() => {
      window.ScrollTrigger?.refresh();
      if (anchor) scrollTo({ top: scrollY + anchor.getBoundingClientRect().top - shift, behavior: 'instant' });
    });
  }
  window.deepsLite = { get on() { return lite; }, enable: goLite };
  if (lite) return;

  // Замер: считаем только кадры во время прокрутки, когда вкладка видна (на месте и в фоне браузер сам притормаживает).
  let lastFrame = 0, lastScroll = -1e9, bad = 0, gaps = [];
  addEventListener('scroll', () => { lastScroll = performance.now(); }, { passive: true });
  addEventListener('wheel', () => { lastScroll = performance.now(); }, { passive: true });
  const median = (a) => { const s = [...a].sort((x, y) => x - y); return s[s.length >> 1]; };
  function frame(now) {
    if (lite) return;
    const gap = now - lastFrame;
    lastFrame = now;
    if (document.visibilityState === 'visible' && now - lastScroll < 250 && gap > 0 && gap < 1000) {
      gaps.push(gap);
      if (gaps.length >= 50) {
        const slow = median(gaps) > 40 || gaps.filter((g) => g > 66).length / gaps.length > 0.2;
        bad = slow ? bad + 1 : 0;
        gaps = [];
        if (bad >= 2) { goLite(); return; }
      }
    }
    requestAnimationFrame(frame);
  }
  // первые секунды после загрузки не в счёт: браузер распаковывает картинки
  addEventListener('load', () => setTimeout(() => requestAnimationFrame((t) => { lastFrame = t; requestAnimationFrame(frame); }), 1500));
})();
