// Служебные страницы: сцены заявки и политики. Движутся только transform и opacity.
// При «Меньше движения» сцены стоят в конечном виде, ссылки открываются сразу.

// ---------- Итог заявки: машина отвечает на кнопку и проезжает мимо ----------
(() => {
  const root = document.querySelector('.reply');
  if (!root) return;
  root.querySelector('.reply__title').focus({ preventScroll: true }); // итог сразу слышно в программе чтения с экрана
  const link = root.querySelector('.reply__go');
  const calm = matchMedia('(prefers-reduced-motion: reduce)');
  if (!window.gsap) return;
  const $ = (name) => root.querySelector(`.reply__${name}`);
  let tl = null;
  const leave = () => {
    if (link.getAttribute('href') === './') try { sessionStorage.setItem('deeps-seen', '1'); } catch {} // сцена уже была, прелоадер не нужен
    location.assign(link.href);
  };
  addEventListener('pageshow', (e) => { // вернулись кнопкой «Назад»
    if (!e.persisted) return;
    tl?.kill();
    tl = null;
    root.classList.remove('is-leaving');
    gsap.set([$('car'), $('beam'), $('body'), $('text'), $('flood')], { clearProps: 'all' });
  });
  link.addEventListener('click', (e) => {
    if (tl || calm.matches || e.metaKey || e.ctrlKey || e.shiftKey || e.altKey || e.button) return;
    e.preventDefault();
    const failed = root.classList.contains('reply--error'), beam = $('beam'), car = $('car');
    const glow = +getComputedStyle(beam).opacity;
    gsap.set(beam, { opacity: glow });
    root.classList.add('is-leaving');
    tl = gsap.timeline({ onComplete: leave });
    if (failed) {
      // стартер крутит, фары моргают, со второй попытки мотор схватывает
      tl.to(car, { x: 3, duration: 0.05, repeat: 9, yoyo: true, ease: 'none' }, 0.05)
        .to(beam, { opacity: 0.45, duration: 0.08 }, 0.05).to(beam, { opacity: 0.08, duration: 0.14 }, 0.16)
        .to(beam, { opacity: 0.5, duration: 0.08 }, 0.34).to(beam, { opacity: 0.05, duration: 0.16 }, 0.46)
        .set(car, { x: 0 }, 0.62)
        .to(beam, { opacity: 1, duration: 0.18 }, 0.78)
        .to($('body'), { opacity: 1, duration: 0.45 }, 0.78);
    } else {
      tl.to(beam, { opacity: 0.1, duration: 0.1 }, 0).to(beam, { opacity: 1, duration: 0.1 }, 0.14)
        .to(beam, { opacity: 0.1, duration: 0.1 }, 0.28).to(beam, { opacity: 1, duration: 0.12 }, 0.42);
    }
    const go = failed ? 1.05 : 0.5, grow = innerWidth > innerHeight ? 3.1 : 6;
    tl.to($('text'), { opacity: 0, y: -50, duration: 0.5, ease: 'power2.in' }, go - 0.1)
      .set(car, { transformOrigin: '50% 60%' }, go)
      // едет на нас: растёт и поднимается к середине экрана, нижний край кадра при этом остаётся за экраном
      .to(car, { scale: grow, y: -0.38 * car.offsetHeight * (grow - 1), duration: 1.15, ease: 'power2.in' }, go)
      .to($('flood'), { opacity: 1, duration: 0.55, ease: 'power2.in' }, go + 0.6)
      .set(car, { opacity: 0 }, go + 1.15)
      .to($('flood'), { scaleY: 1.5, opacity: 0, duration: 0.4, ease: 'power2.out' }, go + 1.15);
  });
  const skip = (e) => { if (tl && tl.time() > 0.2 && (e.type !== 'keydown' || ['Enter', ' ', 'Escape'].includes(e.key))) { tl.kill(); leave(); } };
  addEventListener('pointerdown', skip);
  addEventListener('keydown', skip);
})();

// Общий помощник: значение догоняет цель и засыпает, когда дошло
const deepsFollow = (put, speed = 0.12) => {
  let now = null, goal = null, frame = 0;
  const step = () => {
    let rest = true;
    now = now.map((v, i) => { const d = goal[i] - v; if (Math.abs(d) < 0.3) return goal[i]; rest = false; return v + d * speed; });
    put(...now);
    frame = rest ? 0 : requestAnimationFrame(step);
  };
  return {
    to(...next) { goal = next; now ??= next; frame ||= requestAnimationFrame(step); },
    set(...next) { cancelAnimationFrame(frame); frame = 0; now = goal = next; put(...next); },
  };
};

// ---------- Политика: лампа открывает данные слева направо ----------
(() => {
  const root = document.querySelector('.veil');
  if (!root) return;
  const shut = root.querySelector('.veil__shut'), rows = shut.firstElementChild, lamp = root.querySelector('.veil__lamp');
  const calm = matchMedia('(prefers-reduced-motion: reduce)');
  const END = 1.16; // лампа правее строк, всё открыто и читается
  const W = () => root.clientWidth;
  const light = deepsFollow((x) => { // слева от лампы открыто, справа закрыто: читаем как обычно, слева направо
    const t = x + W() * 0.3; // левый край шторки (она шире строк на 30%) идёт за лампой
    shut.style.transform = `translateX(${t}px) skewX(-11deg)`;
    rows.style.transform = `skewX(11deg) translateX(${-t}px)`;
    lamp.style.transform = `translateX(${x}px) skewX(-11deg)`;
    lamp.style.opacity = x > W() * 1.14 ? 0 : 1;
  });
  if (calm.matches) { light.set(W() * END); return; }
  light.set(W() * -0.16);
  let held = false, done = false;
  const start = performance.now() + 900, time = 2100;
  const sweep = (t) => {
    const p = Math.min(1, Math.max(0, (t - start) / time));
    if (held) { done = true; return; }
    light.set(W() * (-0.16 + (END + 0.16) * (p < 0.5 ? 2 * p * p : 1 - (-2 * p + 2) ** 2 / 2)));
    if (p < 1) requestAnimationFrame(sweep); else done = true;
  };
  requestAnimationFrame(sweep);
  root.addEventListener('pointermove', (e) => { held = true; light.to(e.clientX - root.getBoundingClientRect().left); });
  for (const type of ['pointerleave', 'pointercancel', 'pointerup']) root.addEventListener(type, (e) => { if (type === 'pointerup' && e.pointerType === 'mouse') return; held = true; light.to(W() * END); });
  addEventListener('resize', () => { if (done) light.set(W() * END); });
})();
