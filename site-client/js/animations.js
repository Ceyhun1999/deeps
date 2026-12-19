(() => {
  if (!window.gsap) return;
  if (window.SplitText) gsap.registerPlugin(SplitText);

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

      // Полосы под баннером: по скосам сверху вниз проходит свет, за ним проступают фото
      document.querySelectorAll('.directions, .strip').forEach((row) => {
        const tl = gsap.timeline({ paused: true })
          .from(row.querySelectorAll('.edge'), { scaleY: 0, duration: 0.9, ease: 'power2.inOut', stagger: 0.12 })
          .from(row.querySelectorAll('img:not(.strip__mark)'), { opacity: 0, scale: 1.08, duration: 1.4, ease: 'power2.out', stagger: 0.12, clearProps: 'opacity,transform' }, 0.25);
        const seen = new IntersectionObserver(([e]) => {
          if (!e.isIntersecting) return;
          seen.disconnect();
          Promise.resolve(window.deepsOpen).then(() => tl.delay(0.3).play());
        }, { threshold: 0.15 });
        seen.observe(row);
        off.signal.addEventListener('abort', () => seen.disconnect());
      });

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
