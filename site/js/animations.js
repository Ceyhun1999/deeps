(() => {
  if (!window.gsap) return;
  if (window.SplitText) gsap.registerPlugin(SplitText);
  if (window.ScrollTrigger) gsap.registerPlugin(ScrollTrigger);

  const hero = document.querySelector('.hero');
  const media = hero.querySelector('.hero__media');
  const slides = hero.querySelectorAll('.hero__slide');
  const sweep = hero.querySelector('.hero__sweep');

  gsap.matchMedia().add(
    { motion: '(prefers-reduced-motion: no-preference)', calm: '(prefers-reduced-motion: reduce)', fine: '(hover: hover) and (pointer: fine)' },
    (context) => {
      const { motion, fine } = context.conditions;
      const off = new AbortController();
      const listen = (el, type, fn) => el.addEventListener(type, fn, { signal: off.signal });
      const clean = () => off.abort();

      if (!motion) {
        listen(hero, 'deeps:slide', ({ detail }) =>
          gsap.fromTo([detail.to, detail.text], { opacity: 0 }, { opacity: 1, duration: 0.2, clearProps: 'opacity' }));
        return clean;
      }

      // Запасной вариант без WebGL: полоса света проходит по кузову (сцены слайдов живут в scenes.js)
      const pass = () => hero.classList.contains('has-scenes') ? null :
        gsap.timeline()
          .set(sweep, { xPercent: -120, skewX: -25, opacity: 1 })
          .to(sweep, { xPercent: 430, duration: 2.4, ease: 'power1.inOut' })
          .set(sweep, { opacity: 0 });

      // Заголовок построчно из-под маски
      let split;
      const reveal = (text, delay = 0) => {
        split?.revert();
        const title = text.querySelector('.hero__title');
        const tl = gsap.timeline({ delay });
        if (window.SplitText) {
          split = SplitText.create(title, { type: 'lines', mask: 'lines' });
          tl.from(split.lines, { yPercent: 110, duration: 0.8, stagger: 0.1, ease: 'power3.out' })
            .add(() => { split?.revert(); split = null; }); // дальше строки переносятся сами
        }
        tl.from(text.querySelector('p'), { opacity: 0, duration: 0.6 }, 0.25);
        return tl;
      };

      let scene = null;
      const enter = (slide) => gsap.fromTo(slide, { scale: 1.06 }, { scale: 1, duration: 2.6, ease: 'power2.out', transformOrigin: '70% 80%' });

      // Первый показ начинается, когда прелоадер открывает экран
      let words = null, first = null;
      Promise.resolve(window.deepsOpen).then(() => { if (!off.signal.aborted) context.add(() => {
        enter(slides[0]);
        first = gsap.delayedCall(1.2, () => { scene = pass(); });
        gsap.from('.hero__wordmark', { opacity: 0, duration: 0.9 });
      }); });
      Promise.all([window.deepsOpen, document.fonts.ready]).then(() => { if (!off.signal.aborted && !words) context.add(() => { words = reveal(hero.querySelector('.hero__text:not([hidden])'), 0.1); }); });

      listen(hero, 'deeps:slide', ({ detail }) => context.add(() => {
        first?.kill();
        scene?.kill();
        words?.progress(1).kill();
        gsap.killTweensOf(slides);
        gsap.set(slides, { clearProps: 'opacity' });
        gsap.fromTo(detail.from, { opacity: 1 }, { opacity: 0, duration: 0.7, clearProps: 'opacity' });
        gsap.fromTo(detail.to, { opacity: 0 }, { opacity: 1, duration: 0.7, clearProps: 'opacity' });
        enter(detail.to);
        scene = pass();
        words = reveal(detail.text);
      }));

      // Проекты: заголовок выходит из-под маски (сцена «до и после» живёт в projects.js)
      const title = document.querySelector('.work__title');
      if (title && window.ScrollTrigger && window.SplitText) {
        SplitText.create(title, {
          type: 'lines', mask: 'lines', autoSplit: true,
          onSplit: (self) => gsap.from(self.lines, {
            yPercent: 110, duration: 1.1, ease: 'power3.out', stagger: 0.1,
            scrollTrigger: { trigger: title, start: 'top 96%', once: true },
          }),
        });
      }

      // Клуб: фары загораются по одной машине, полосы разъезжаются с места
      const lights = document.querySelector('.club__lights');
      if (lights && window.ScrollTrigger) {
        gsap.utils.toArray('img', lights).forEach((img, i) => {
          gsap.fromTo(img, { opacity: 0.1, xPercent: i % 2 ? -5 : 5, scale: 1.1 }, {
            opacity: 1, xPercent: 0, scale: 1, duration: 1.5, delay: i * 0.38, ease: 'power3.out',
            scrollTrigger: { trigger: lights, start: 'top 70%', once: true },
          });
        });
      }

      // Финал: размытый кадр проясняется, фонари на миг вспыхивают, по рамке кнопки проходит свет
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

      if (fine) {
        // Кадр чуть смещается за курсором, запас по краям даёт scale
        const x = gsap.quickTo(media, 'x', { duration: 1, ease: 'power3' });
        listen(hero, 'pointermove', (e) => x((0.5 - e.clientX / innerWidth) * 10));
        listen(hero, 'pointerleave', () => x(0));

        hero.querySelectorAll('.hero__actions .button').forEach((button) => {
          const bx = gsap.quickTo(button, 'x', { duration: 0.5, ease: 'power3' });
          const by = gsap.quickTo(button, 'y', { duration: 0.5, ease: 'power3' });
          listen(button, 'pointermove', (e) => {
            const r = button.getBoundingClientRect();
            bx((e.clientX - r.left - r.width / 2) * 0.1);
            by((e.clientY - r.top - r.height / 2) * 0.15);
          });
          listen(button, 'pointerleave', () => { bx(0); by(0); });
        });
      }
      return clean;
    }
  );
})();
