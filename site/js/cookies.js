// Полоса cookie. Выбор хранится в localStorage, изменить его можно из футера.
// Счётчики подключать только после согласия: window.deepsConsent?.stats или событие deeps:consent.
(() => {
  const KEY = 'deeps-cookies';
  const root = document.documentElement;
  const bar = document.querySelector('.cookies');
  const options = bar.querySelector('.cookies__options');
  const stats = bar.querySelector('[name="stats"]');
  const tune = bar.querySelector('[data-cookies="tune"]');
  const accept = bar.querySelector('[data-cookies="accept"]');
  const opener = document.querySelector('.cookies-open');
  const calm = matchMedia('(prefers-reduced-motion: reduce)');
  let saved = null, back = null;
  try { saved = JSON.parse(localStorage.getItem(KEY)); } catch {}

  let move = null, leaving = 0;
  function slide(from, to, duration) {
    move?.cancel();
    move = bar.animate([{ transform: `translateY(${from})` }, { transform: `translateY(${to})` }],
      { duration: calm.matches ? 0 : duration, easing: 'cubic-bezier(.2, .7, .2, 1)', fill: 'both' });
  }

  function unfold(open) {
    options.hidden = !open;
    tune.setAttribute('aria-expanded', String(open));
    accept.textContent = open ? 'Сохранить выбор' : 'Принять';
    root.style.scrollPaddingBottom = `${bar.offsetHeight}px`; // элемент в фокусе не прячется под полосой
  }
  function show(open) {
    stats.checked = !!saved?.stats;
    clearTimeout(leaving);
    bar.hidden = false;
    unfold(open);
    slide('100%', '0', 700);
  }
  function hide() {
    root.style.scrollPaddingBottom = '';
    if (bar.contains(document.activeElement)) back ? back.focus({ preventScroll: true }) : document.activeElement.blur();
    back = null;
    slide('0', '100%', 350);
    leaving = setTimeout(() => { bar.hidden = true; }, calm.matches ? 0 : 350);
  }
  function save(allowed) {
    saved = { stats: allowed };
    try { localStorage.setItem(KEY, JSON.stringify(saved)); } catch {}
    window.deepsConsent = saved;
    document.dispatchEvent(new CustomEvent('deeps:consent', { detail: saved }));
    hide();
  }

  tune.addEventListener('click', () => unfold(options.hidden));
  accept.addEventListener('click', () => save(options.hidden || stats.checked));
  bar.querySelector('[data-cookies="deny"]').addEventListener('click', () => save(false));
  bar.addEventListener('keydown', (e) => { if (e.key === 'Escape' && saved) hide(); });
  opener.hidden = false;
  opener.addEventListener('click', () => { back = opener; show(true); stats.focus({ preventScroll: true }); });

  if (saved) window.deepsConsent = saved;
  // на внутренних страницах прелоадера нет, там полоса просто ждёт своё время
  else Promise.resolve(window.deepsOpen).then(() => setTimeout(() => { if (bar.hidden) show(false); }, calm.matches ? 0 : 1400));
})();
