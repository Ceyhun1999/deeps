// Клуб: блок закреплён, прокрутка по очереди зажигает машины. Каждая дважды мигает дальним и остаётся гореть,
// в конце все три светят вместе. При прокрутке назад фары гаснут.
(() => {
  if (!window.gsap || !window.ScrollTrigger) return;
  gsap.registerPlugin(ScrollTrigger);
  const root = document.querySelector('.club');
  const cars = [...root.querySelectorAll('.club__car')].map((car) => ({ body: car.querySelector('span img'), beam: car.querySelector('.club__beam') }));

  gsap.matchMedia().add('(prefers-reduced-motion: no-preference)', () => {
    const tl = gsap.timeline({
      defaults: { ease: 'none' },
      scrollTrigger: {
        trigger: root, pin: true, scrub: deepsScroll.scrub(0.4), invalidateOnRefresh: true,
        start: () => (root.offsetHeight > innerHeight + 2 ? 'bottom bottom' : 'top top'),
        end: () => `+=${innerHeight * 1.5}`,
      },
    });
    cars.forEach(({ body, beam }, i) => {
      const at = i * 1.7;
      // машина проступает из темноты и встаёт на место
      tl.fromTo(body, { opacity: 0.1, xPercent: i % 2 ? -5 : 5, scale: 1.08 }, { opacity: 1, xPercent: 0, scale: 1, duration: 1.1, ease: 'power2.out' }, at)
        .fromTo(beam, { opacity: 0 }, { opacity: 1, duration: 0.2 }, at + 0.8)
        .to(beam, { opacity: 0.06, duration: 0.2 }, at + 1.15)
        .to(beam, { opacity: 1, duration: 0.2 }, at + 1.45)
        .to(beam, { opacity: 0.45, duration: 0.35 }, at + 1.95);
    });
    const beams = cars.map((c) => c.beam);
    tl.to(beams, { opacity: 1, duration: 0.3 }, 5.9).to({}, { duration: 0.9 });
  });
})();
