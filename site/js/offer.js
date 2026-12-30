// Колесо: катится вслед за прокруткой, камера подходит к ступице, крышка диска становится фоном для предложения.
// Движутся только transform и opacity.
(() => {
  if (!window.gsap || !window.ScrollTrigger) return;
  gsap.registerPlugin(ScrollTrigger);
  const root = document.querySelector('.offer');
  const part = (name) => root.querySelector(`.offer__${name}`);
  const zoom = part('zoom'), wheel = part('wheel'), hub = part('hub'), detail = hub.querySelector('img'), cap = part('cap'), text = part('text');
  const CLOSE = 5.18;   // масштаб колеса, при котором крышка на снимке совпадает с .offer__cap (как в CSS)
  const TURN = 500;     // градусов за всю сцену

  // на телефоне (до 600px) блок не закрепляется: колесо стоит, пока блок не вышел на середину экрана, затем катится и подъезжает
  gsap.matchMedia().add({ motion: '(prefers-reduced-motion: no-preference)', narrow: '(max-width: 600px)' }, (ctx) => {
    if (!ctx.conditions.motion) return;
    const narrow = ctx.conditions.narrow;
    root.classList.add('is-rolling');
    const state = { p: 0 };
    let far = 0.5;
    const draw = () => {
      const s = far * (CLOSE / far) ** state.p; // равномерное приближение: каждый миг во столько же раз
      zoom.style.transform = `scale(${s})`;
      hub.style.transform = cap.style.transform = `scale(${s / CLOSE})`;
      hub.style.opacity = gsap.utils.clamp(0, 1, (state.p - 0.3) / 0.25); // подменяет снимок раньше, чем он начнёт терять резкость
    };
    const measure = () => { far = Math.min(root.clientHeight * 0.78, root.clientWidth * 0.9) / zoom.offsetWidth; draw(); };
    const length = () => innerHeight * 2;
    const tl = gsap.timeline({
      defaults: { ease: 'none' },
      scrollTrigger: narrow
        ? { trigger: root, start: 'center 72%', end: 'center 32%', scrub: deepsScroll.scrub(0.6), invalidateOnRefresh: true, onRefresh: measure }
        : { trigger: root, pin: true, start: 'top top', end: () => `+=${length()}`, scrub: deepsScroll.scrub(0.6), invalidateOnRefresh: true, onRefresh: measure },
    });
    tl.to(state, { p: 1, duration: 5.4, ease: 'power1.inOut', onUpdate: draw }, 0.5)
      .fromTo(text, { opacity: 0, y: 34 }, { opacity: 1, y: 0, duration: 1.1, ease: 'power2.out' }, 5.3)
      .to({}, { duration: 0.9 });
    // катиться колесо начинает, едва показавшись, и останавливается вместе с камерой
    const roll = gsap.fromTo([wheel, detail], { rotation: -TURN }, {
      rotation: 0, ease: 'sine.out',
      scrollTrigger: { trigger: root, start: narrow ? 'center 72%' : 'top bottom', end: () => (narrow ? 'center 32%' : `+=${innerHeight + length() * 0.82}`), scrub: deepsScroll.scrub(0.6), invalidateOnRefresh: true },
    });
    // с клавиатуры: фокус на кнопке приводит к концу сцены, где она видна
    const focus = () => { const st = tl.scrollTrigger; if (st.progress < 0.95) deepsScroll.jump(st.end - 2); };
    text.addEventListener('focusin', focus);
    measure();
    return () => {
      roll.kill();
      text.removeEventListener('focusin', focus);
      root.classList.remove('is-rolling');
      [zoom, wheel, hub, detail, cap, text].forEach((el) => el.removeAttribute('style'));
    };
  });
})();
