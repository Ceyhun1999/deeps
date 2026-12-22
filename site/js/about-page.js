// О нас: путь развития. Экран закрепляется, прокрутка ведёт этапы влево, по рельсу идёт свет.
// На телефоне, низком экране и при «Меньше движения» этапы стоят столбиком.
(() => {
  const path = document.querySelector('.path');
  if (!path) return;
  const list = path.querySelector('.path__list');
  const beam = path.querySelector('.path__beam');
  path.classList.add('is-list');
  if (!window.gsap || !window.ScrollTrigger) return;
  gsap.registerPlugin(ScrollTrigger);

  gsap.matchMedia().add('(prefers-reduced-motion: no-preference) and (min-width: 900px) and (min-height: 560px)', () => {
    path.classList.remove('is-list');
    const travel = () => Math.max(0, list.scrollWidth - innerWidth);
    const tl = gsap.timeline({
      defaults: { ease: 'none' },
      scrollTrigger: {
        trigger: path, pin: true, start: 'top top', end: () => `+=${travel() + innerHeight * 0.6}`,
        scrub: deepsScroll.scrub(0.5), invalidateOnRefresh: true,
      },
    });
    tl.fromTo(list, { x: 0 }, { x: () => -travel(), duration: 1 }, 0.12)
      .fromTo(beam, { '--lit': 0.22 }, { '--lit': 1, duration: 1 }, 0.12)
      .to({}, { duration: 0.18 });
    return () => { path.classList.add('is-list'); list.removeAttribute('style'); beam.removeAttribute('style'); };
  });
})();
