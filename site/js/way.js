// Путь: прокрутка ведёт линию света от монограммы по полу, линия рисует силуэт машины, затем проявляется кузов.
// Движутся только transform и opacity: линию открывает окно, которое едет вправо, а картинка внутри стоит на месте.
(() => {
  if (!window.gsap || !window.ScrollTrigger) return;
  gsap.registerPlugin(ScrollTrigger);
  const root = document.querySelector('.way');
  const part = (name) => root.querySelector(`.way__${name}`);
  const road = part('road'), cut = part('cut'), line = part('line'), spark = part('spark'), car = part('car');

  // высота линии каждые 40 px исходного кадра 3000 × 740
  const Y = [540, 540, 540, 540, 540, 540, 540, 540, 540, 540, 540, 540, 540, 540, 540, 540, 540, 540, 540, 540, 540, 540, 540, 540, 540, 540, 540, 540, 538, 530, 510, 455, 283, 276, 267, 255, 241, 226, 210, 196, 182, 170, 160, 152, 146, 142, 140, 141, 145, 153, 164, 178, 196, 216, 237, 260, 268, 269, 268, 267, 268, 270, 274, 279, 287, 296, 309, 326, 353, 468, 513, 530, 537, 540, 540, 540];
  const START = 0.16;    // линия выходит из-под монограммы
  const heightAt = (p) => {
    const i = Math.min(Y.length - 1.001, Math.max(0, p * 75)), n = Math.floor(i);
    return (Y[n] + (Y[n + 1] - Y[n]) * (i - n)) / 740;
  };

  // на телефоне (до 600px) короткий блок встаёт в центре экрана, соседи видны; линия рисуется за 1,2 экрана прокрутки
  gsap.matchMedia().add({ motion: '(prefers-reduced-motion: no-preference)', narrow: '(max-width: 600px)' }, (ctx) => {
    if (!ctx.conditions.motion) return;
    const narrow = ctx.conditions.narrow;
    root.classList.add('is-drawn');
    const state = { p: START };
    let W, H, view, rest;
    const measure = () => {
      W = road.offsetWidth; H = road.offsetHeight; view = root.clientWidth;
      rest = matchMedia('(orientation: portrait)').matches ? view / 2 - W * 0.667 : view - W;
      draw();
    };
    function draw() {
      const x = state.p * W;
      cut.style.transform = `translateX(${x - W}px)`;
      line.style.transform = `translateX(${W - x}px)`;
      spark.style.transform = `translate(${x}px, ${heightAt(state.p) * H}px)`;
      // камера держит огонёк в кадре и останавливается, когда машина видна целиком
      road.style.transform = `translateX(${Math.max(rest, Math.min(0, view * 0.6 - x))}px)`;
    }
    const tl = gsap.timeline({
      defaults: { ease: 'none' },
      scrollTrigger: narrow
        ? { trigger: root, pin: true, anticipatePin: 1, start: 'center center', end: () => `+=${innerHeight * 1.2}`, scrub: deepsScroll.scrub(0.6), invalidateOnRefresh: true, onRefresh: measure }
        : { trigger: root, pin: true, start: 'top top', end: () => `+=${innerHeight * 1.5}`, scrub: deepsScroll.scrub(0.6), invalidateOnRefresh: true, onRefresh: measure },
    });
    tl.to(state, { p: 1, duration: 5, ease: 'sine.inOut', onUpdate: draw }, 0)
      .fromTo(spark, { opacity: 1 }, { opacity: 0, duration: 0.5 }, 4.5)
      .fromTo(car, { opacity: 0 }, { opacity: 1, duration: 2.4, ease: 'power1.inOut' }, 3.4)
      .to(line, { opacity: 0.42, duration: 1.6 }, 4.6)
      .fromTo('.way__text', { opacity: 0 }, { opacity: 1, duration: 1.2 }, 3.2)
      .to({}, { duration: 0.6 });
    measure();
    return () => {
      root.classList.remove('is-drawn');
      [road, cut, line, spark].forEach((el) => el.removeAttribute('style'));
    };
  });
})();
