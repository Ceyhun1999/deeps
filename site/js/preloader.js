// Прелоадер: свет лампы проходит по монограмме вслед за настоящей загрузкой, затем чёрное раздвигается
// по этой же линии и открывает первый экран. Показывается раз за визит и при обновлении страницы (условие в <head>).
// window.deepsOpen выполняется, когда первый экран начинает открываться: сцены и заголовок ждут его.
(() => {
  const root = document.documentElement;
  const box = document.querySelector('.preloader');
  if (!root.classList.contains('is-loading')) {
    box.remove();
    window.deepsOpen = Promise.resolve();
    return;
  }
  let open;
  window.deepsOpen = new Promise((resolve) => { open = resolve; });

  const find = (name) => box.querySelector(`.preloader__${name}`);
  const [mark, lit, full, line] = ['mark', 'lit', 'full', 'line'].map(find);
  const SWEEP = 1200, LIMIT = 4000;   // свет идёт не быстрее, ждём загрузку не дольше, мс
  const SLANT = 11;                   // тот же наклон, что у шторок и створок услуг

  // Что загружаем: доли прогресса
  let loaded = 0, hurry = false;
  const part = (share, ready) => Promise.resolve(ready).catch(() => {}).then(() => { loaded += share; });
  const picture = (src) => { const i = new Image(); i.src = src; return i.decode(); };
  part(0.3, picture('assets/slide-atelier.webp'));
  part(0.1, picture('assets/deeps-wordmark.webp?v=2'));
  part(0.2, new Promise((r) => addEventListener('DOMContentLoaded', () => document.fonts.ready.then(r))));
  part(0.4, new Promise((r) => document.addEventListener('deeps:scene', r, { once: true, capture: true })));

  // Любое действие посетителя ускоряет открытие
  const off = new AbortController();
  for (const type of ['pointerdown', 'keydown', 'wheel', 'touchstart']) {
    addEventListener(type, () => { hurry = true; }, { passive: true, signal: off.signal });
  }

  const draw = (p) => {
    const w = lit.offsetWidth;
    lit.style.transform = `translateX(${(p - 1) * 100}%) skewX(${-SLANT}deg)`;
    full.style.transform = `skewX(${SLANT}deg) translateX(${(1 - p) * 100}%)`;
    line.style.transform = `translateX(${p * w}px) skewX(${-SLANT}deg) scaleY(${(lit.offsetHeight / line.offsetHeight).toFixed(4)})`;
  };

  let start = 0, last = 0, p = 0;
  function tick(now) {
    start ||= now;
    const dt = Math.min(now - (last || now), 50);
    last = now;
    const ready = hurry || now - start > LIMIT ? 1 : loaded;
    // у неполной загрузки свет замедляется, но не замирает рывком
    const left = Math.max(0, ready - p);
    p = Math.min(1, p + Math.min(dt / (hurry ? 350 : SWEEP), left * dt / 140 + (ready >= 0.999 ? dt / 4000 : 0)));
    draw(p);
    if (p < 1) requestAnimationFrame(tick);
    else leave();
  }

  async function leave() {
    off.abort();
    const still = { fill: 'forwards' };
    const from = line.style.transform;
    const tall = from.replace(/scaleY\([^)]*\)/, 'scaleY(1)');
    // лампа вытягивается во весь экран
    await line.animate([{ transform: from }, { transform: tall }], { duration: 420, delay: 160, easing: 'cubic-bezier(.7, 0, .2, 1)', ...still }).finished;
    box.classList.add('is-open');
    const seam = innerWidth / 2 + mark.offsetWidth * 0.62, lean = innerHeight * 0.2 + 40;
    const move = { duration: 1150, easing: 'cubic-bezier(.76, 0, .2, 1)', ...still };
    const go = (el, x, rest = '') => el.animate([{ transform: `translateX(0) ${rest}` }, { transform: `translateX(${x}px) ${rest}` }], move);
    const skew = `skewX(${-SLANT}deg)`;
    const left = go(find('half--left'), -seam - lean, skew);
    go(find('half--right'), innerWidth - seam + lean, skew);
    go(mark, -seam - lean);
    line.animate([{ opacity: 1 }, { opacity: 0 }], { duration: 260, ...still });
    setTimeout(open, 260);
    await left.finished;
    root.classList.remove('is-loading');
    box.remove();
  }

  const begin = () => { draw(0); box.classList.add('is-ready'); requestAnimationFrame(tick); };
  full.querySelector('img').decode().then(begin, begin);
})();
