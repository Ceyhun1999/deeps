// Плавная прокрутка (Lenis): колесо мыши и переходы по якорям. На касаниях прокрутка остаётся родной.
// При «Меньше движения» и без CDN Lenis не создаётся, переходы мгновенные.
(() => {
  const calm = matchMedia('(prefers-reduced-motion: reduce)');
  const mouse = matchMedia('(hover: hover) and (pointer: fine)');
  const gsapReady = Boolean(window.gsap && window.ScrollTrigger);
  if (gsapReady) gsap.registerPlugin(ScrollTrigger);
  let lenis = null;
  const tick = (time) => lenis.raf(time * 1000);
  const measure = () => lenis?.resize(); // закреплённые сцены меняют высоту страницы

  function sync() {
    if (lenis) {
      if (gsapReady) { gsap.ticker.remove(tick); ScrollTrigger.removeEventListener('refresh', measure); }
      lenis.destroy();
      lenis = null;
    }
    if (calm.matches || !window.Lenis) return;
    lenis = new Lenis({
      autoRaf: !gsapReady,
      prevent: (node) => node.classList?.contains('nav') && node.classList.contains('is-open'), // у мобильного меню своя прокрутка
    });
    if (!gsapReady) return;
    lenis.on('scroll', ScrollTrigger.update);
    gsap.ticker.add(tick);
    ScrollTrigger.addEventListener('refresh', measure);
  }
  calm.addEventListener('change', sync);
  sync();

  const jump = (top) => (lenis ? lenis.scrollTo(top, { immediate: true, force: true }) : scrollTo({ top, behavior: 'instant' }));
  const glide = (top, done) => {
    const screens = Math.abs(top - scrollY) / innerHeight;
    if (!lenis || screens < 0.01) { jump(top); done?.(); return; }
    lenis.scrollTo(top, {
      duration: Math.min(2.2, 0.8 + screens * 0.12), // дальний путь дольше, но не бесконечно
      easing: (t) => (t < 0.5 ? 4 * t ** 3 : 1 - (-2 * t + 2) ** 3 / 2),
      onComplete: () => done?.(),
    });
  };
  window.deepsScroll = {
    jump, glide,
    // колесо уже сглажено, поэтому сцены почти не запаздывают; на касаниях сглаживают сами
    scrub: (seconds) => (lenis && mouse.matches ? 0.15 : seconds),
    // окно записи: страница под ним стоит на месте
    lock: () => lenis?.stop(),
    unlock: () => lenis?.start(),
  };

  // Якоря. Слушаем window, чтобы about.js успел раньше забрать свои ссылки
  addEventListener('click', (e) => {
    if (e.defaultPrevented || e.button || e.metaKey || e.ctrlKey || e.shiftKey || e.altKey) return;
    const hash = e.target.closest?.('a[href^="#"]')?.hash;
    if (!hash || hash.length < 2) return;
    const target = document.getElementById(decodeURIComponent(hash.slice(1)));
    if (!target && hash !== '#top') return;
    e.preventDefault();
    if (location.hash !== hash) history.pushState(null, '', hash);
    if (!target) { glide(0, () => document.querySelector('.header a')?.focus({ preventScroll: true })); return; }
    const pinned = gsapReady && ScrollTrigger.getAll().find((t) => t.pin === target); // закреплённый блок начинается со своей сцены
    const pad = parseFloat(getComputedStyle(document.documentElement).scrollPaddingTop) || 0; // закреплённая шапка не закрывает начало блока
    glide(pinned ? pinned.start : target.getBoundingClientRect().top + scrollY - pad, () => {
      if (!target.matches('a, button, input, [tabindex]')) target.tabIndex = -1;
      target.focus({ preventScroll: true });
    });
  });
})();
