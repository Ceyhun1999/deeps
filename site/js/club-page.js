// DEEPS CLUB: прокрутка выводит четвёртую машину из темноты на свободное место, остальные по очереди мигают ей фарами, она отвечает.
// Наведение или нажатие на любую машину: она отвечает светом. Без GSAP и при «Меньше движения» все уже стоят на местах.
(() => {
  const root = document.querySelector('.meet');
  const calm = matchMedia('(prefers-reduced-motion: reduce)');
  const cars = [...root.querySelectorAll('.meet__car')];
  const REST = 0.3;

  if (window.gsap) {
    const hello = (car, rest = REST) => {
      const beam = car.querySelector('.meet__beam');
      if (calm.matches) return;
      gsap.killTweensOf(beam);
      gsap.timeline()
        .to(beam, { opacity: 1, duration: 0.1 }).to(beam, { opacity: 0.08, duration: 0.14 }, 0.16)
        .to(beam, { opacity: 1, duration: 0.1 }, 0.34).to(beam, { opacity: rest, duration: 0.7 }, 0.62);
    };
    cars.forEach((car) => {
      car.addEventListener('pointerenter', (e) => { if (e.pointerType === 'mouse') hello(car, rest()); });
      car.addEventListener('click', () => hello(car, rest()));
    });
    let parked = false;
    const rest = () => (parked ? 0.75 : REST);

    if (window.ScrollTrigger) {
      gsap.registerPlugin(ScrollTrigger);
      gsap.matchMedia().add('(prefers-reduced-motion: no-preference) and (min-height: 480px)', () => {
        root.classList.add('is-live');
        const $ = (s) => root.querySelector(s);
        const you = $('.meet__you'), order = [$('.meet__car--1'), $('.meet__car--3'), $('.meet__car--4')]; // слева направо
        const lamp = you.querySelector('.meet__beam');
        const u = () => root.querySelector('.meet__row').offsetWidth / 100;

        // вход: машины проступают из темноты и здороваются
        const intro = gsap.timeline({ delay: 0.25 });
        order.forEach((car, i) => intro
          .fromTo(car, { opacity: 0, scale: 0.94 }, { opacity: 1, scale: 1, duration: 1.1, ease: 'power2.out' }, i * 0.22)
          .set(car.querySelector('.meet__beam'), { opacity: 0 }, 0)
          .call(hello, [car], 0.75 + i * 0.28));
        gsap.set(lamp, { opacity: 1 });
        intro.fromTo($('.meet__slot'), { opacity: 0 }, { opacity: 1, duration: 0.8 }, 1.3);

        const greet = [0.64, 0.71, 0.78, 0.86], all = [...order, you];
        let said = 0;
        const tl = gsap.timeline({
          defaults: { ease: 'none' },
          scrollTrigger: {
            trigger: root, pin: true, start: () => (root.offsetHeight > innerHeight + 2 ? 'bottom bottom' : 'top top'), end: () => `+=${innerHeight * 1.7}`,
            scrub: deepsScroll.scrub(0.5), invalidateOnRefresh: true,
            onUpdate: ({ progress }) => {
              while (said < greet.length && progress > greet[said]) hello(all[said++], 0.75);
              parked = said === greet.length;
              if (progress < 0.5 && said) { said = 0; parked = false; order.forEach((c) => gsap.to(c.querySelector('.meet__beam'), { opacity: REST, duration: 0.4 })); }
            },
          },
        });
        // выезжает из темноты лицом к зрителю: сначала видны только фары, потом вся машина
        tl.fromTo(you, { x: () => u() * 4, y: () => -u() * 9, scale: 0.34 }, { x: 0, y: 0, scale: 1, duration: 0.52, ease: 'power1.inOut' }, 0.04)
          .fromTo(you.firstElementChild, { opacity: 0 }, { opacity: 1, duration: 0.3, ease: 'power1.in' }, 0.14)
          .fromTo(you, { opacity: 0 }, { opacity: 1, duration: 0.06 }, 0.04)
          .fromTo(lamp, { opacity: 1 }, { opacity: 0.45, duration: 0.14, immediateRender: false }, 0.44)
          .to($('.meet__slot'), { opacity: 0, duration: 0.12 }, 0.44)
          .to($('.meet__first'), { autoAlpha: 0, y: -26, duration: 0.09 }, 0.24)
          .fromTo($('.meet__second'), { autoAlpha: 0, y: 26 }, { autoAlpha: 1, y: 0, duration: 0.11 }, 0.31)
          .to({}, { duration: 0.1 }, 0.9);
        return () => {
          intro.kill();
          root.classList.remove('is-live');
          root.querySelectorAll('.meet__slot, .meet__first, .meet__second, .meet__car, .meet__car > img').forEach((el) => el.removeAttribute('style'));
        };
      });
    }
  }

  // метки загораются по очереди; у будущего только пробуют
  const perks = document.querySelector('.perks');
  if (!perks || calm.matches || !('IntersectionObserver' in window)) return;
  perks.classList.add('is-dark');
  const watch = new IntersectionObserver((entries) => entries.filter((e) => e.isIntersecting).forEach((e, i) => {
    watch.unobserve(e.target);
    setTimeout(() => e.target.classList.add('is-lit'), 150 + i * 160);
  }), { threshold: 0.6 });
  perks.querySelectorAll('.perks__row').forEach((el) => watch.observe(el));
})();
