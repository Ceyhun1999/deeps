// DEEPS STORE: ставни. Наведение поднимает одну, соседние приоткрываются. На телефоне открывается та, до которой долистали.
// Нажатие и клавиатура тоже работают. Движется только transform и opacity.
(() => {
  const bays = [...document.querySelectorAll('.bay')].map((el) => ({ el, box: el.querySelector('.bay__box'), door: el.querySelector('.bay__door'), spill: el.querySelector('.bay__spill') }));
  const calm = matchMedia('(prefers-reduced-motion: reduce)');
  const SHUT = 8, PEEK = 24, OPEN = 97; // насколько поднята ставня, %
  const lift = ({ box, door, spill }, to, time = 0.75) => {
    box.setAttribute('aria-pressed', String(to === OPEN));
    const light = 0.35 + to / 100 * 0.65;
    if (!window.gsap || calm.matches) { door.style.transform = `translateY(${-to}%)`; spill.style.opacity = light; return; }
    gsap.to(door, { yPercent: -to, y: 0, duration: time, ease: to === OPEN ? 'power3.out' : 'power2.inOut', overwrite: true });
    gsap.to(spill, { opacity: light, duration: time, overwrite: true });
  };
  if (window.gsap) bays.forEach(({ door }) => gsap.set(door, { yPercent: -SHUT, y: 0 })); // дальше сдвиг ведёт GSAP

  let now = -1, busy = false;
  const show = (i) => {
    if (i === now) return;
    now = i;
    bays.forEach((b, k) => lift(b, k === i ? OPEN : i >= 0 && Math.abs(k - i) === 1 ? PEEK : SHUT, k === i ? 0.75 : 0.6));
  };
  bays.forEach(({ box }, i) => {
    box.addEventListener('pointerenter', (e) => { if (e.pointerType === 'mouse') { busy = true; show(i); } });
    box.addEventListener('focus', () => { if (box.matches(':focus-visible')) { busy = true; show(i); } });
    box.addEventListener('click', (e) => { busy = true; if (e.pointerType !== 'mouse') show(now === i ? -1 : i); });
  });
  const list = document.querySelector('.shop__bays');
  list.addEventListener('pointerleave', (e) => { if (e.pointerType === 'mouse') show(-1); });
  list.addEventListener('focusout', (e) => { if (!list.contains(e.relatedTarget)) show(-1); });

  const stacked = matchMedia('(max-width: 1023px)');
  if (!calm.matches && window.gsap) {
    // вход: ставни волной приподнимаются и опускаются, оставляя щель
    if (!stacked.matches) bays.forEach((b, i) => gsap.delayedCall(0.6 + i * 0.13, () => { if (!busy) lift(b, 46, 0.55); }) && gsap.delayedCall(1.35 + i * 0.13, () => { if (!busy) lift(b, SHUT, 0.8); }));
  }
  // без мыши открыта та ставня, что в середине экрана
  if ('IntersectionObserver' in window) {
    const watch = new IntersectionObserver((entries) => {
      if (!stacked.matches) return;
      entries.forEach((e) => { const b = bays.find((x) => x.box === e.target); lift(b, e.isIntersecting ? OPEN : SHUT, 0.9); });
    }, { rootMargin: '-22% 0px -30%', threshold: 0.35 });
    bays.forEach(({ box }) => watch.observe(box));
  }

  // ---------- Знак D под лампой ----------
  const mark = document.querySelector('.base__mark'), light = mark.querySelector('.base__light'), img = light.firstElementChild, lamp = mark.querySelector('.base__lamp');
  const put = (x) => {
    const W = mark.clientWidth, t = x - W * 0.46; // светлый край окна у лампы
    light.style.transform = `translateX(${t}px) skewX(-11deg)`;
    img.style.transform = `skewX(11deg) translateX(${-t + W * 0.06}px)`;
    lamp.style.transform = `translateX(${x}px) skewX(-11deg)`;
  };
  const fit = () => { const base = mark.firstElementChild; img.style.width = `${base.clientWidth}px`; img.style.top = `${base.offsetTop}px`; };
  let at = 0, goal = 0, frame = 0;
  const step = () => { const d = goal - at; at = Math.abs(d) < 0.4 ? goal : at + d * 0.09; put(at); frame = at === goal ? 0 : requestAnimationFrame(step); };
  const to = (x) => { goal = x; frame ||= requestAnimationFrame(step); };
  const REST = () => mark.clientWidth * 0.72;
  const start = () => { fit(); at = goal = calm.matches ? REST() : 0; put(at); };
  start();
  addEventListener('resize', () => { fit(); at = goal = REST(); put(at); });
  mark.firstElementChild.addEventListener('load', fit);
  if (calm.matches) return;
  new IntersectionObserver(([e], o) => { if (e.isIntersecting) { o.disconnect(); fit(); to(REST()); } }, { threshold: 0.5 }).observe(mark);
  mark.addEventListener('pointermove', (e) => to(e.clientX - mark.getBoundingClientRect().left));
  mark.addEventListener('pointerleave', () => to(REST()));
})();
