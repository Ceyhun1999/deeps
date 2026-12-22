// Подвал, одинаковый на всех страницах: размытый кадр проясняется, фонари на миг вспыхивают, по рамке кнопки проходит свет
(() => {
  if (!window.gsap || !window.ScrollTrigger) return;
  gsap.registerPlugin(ScrollTrigger);
  if (window.SplitText) gsap.registerPlugin(SplitText);

  gsap.matchMedia().add('(prefers-reduced-motion: no-preference)', () => {
    const finale = document.querySelector('.finale');
    if (finale && window.ScrollTrigger) {
      const part = gsap.utils.selector(finale);
      gsap.timeline({ scrollTrigger: { trigger: finale, start: 'top 45%', once: true } })
        .fromTo(part('.finale__blur'), { opacity: 1 }, { opacity: 0, duration: 2.2, ease: 'power2.inOut' }, 0)
        .from(part('.finale__car'), { scale: 1.07, duration: 2.8, ease: 'power3.out' }, 0)
        .add(() => finale.classList.add('is-lit'), 0.9);
      if (window.SplitText) {
        SplitText.create(part('.finale__title'), {
          type: 'lines', mask: 'lines', autoSplit: true,
          onSplit: (self) => gsap.from(self.lines, {
            yPercent: 115, duration: 1.2, ease: 'power3.out', stagger: 0.12,
            scrollTrigger: { trigger: finale, start: 'top 55%', once: true },
          }),
        });
      }
    }
  });
})();
