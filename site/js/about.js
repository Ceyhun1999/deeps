// О компании → Услуги: блок закрепляется, камера едет на среднюю машину и сквозь лобовое стекло
// попадает в салон, там собирается вторая фраза, затем из центра открывается окно с услугами.
// Прокрутка ведёт анимацию; движутся только transform и opacity.
(() => {
  if (!window.gsap || !window.ScrollTrigger || !window.SplitText) return;
  gsap.registerPlugin(ScrollTrigger, SplitText);

  const passage = document.querySelector('.passage');
  const about = passage.querySelector('.about');
  const services = passage.querySelector('.services');
  const q = gsap.utils.selector(about);
  // в высотах экрана: дорога до услуг, шаг между услугами, пауза на последней
  const LEAD = 4, STEP = 0.7, REST = 0.3, TAIL = STEP * (deepsServices.count - 1) + REST;

  // на телефоне услуги обычный слайдер (services.js), прокрутка их не листает: сцена заканчивается, как только открылось окно
  gsap.matchMedia().add({ go: '(prefers-reduced-motion: no-preference) and (min-height: 480px)', narrow: '(max-width: 600px)' }, (ctx) => {
    if (!ctx.conditions.go) return;
    const narrow = ctx.conditions.narrow, tail = narrow ? REST : TAIL;
    passage.classList.add('is-passage');
    const off = new AbortController();
    const on = (el, type, fn) => el.addEventListener(type, fn, { signal: off.signal });

    // У каждого слова есть размытая копия: резкость меняется без анимации filter
    const splits = [];
    const split = (el) => {
      const s = SplitText.create(el, { type: 'words', aria: 'none' });
      splits.push(s);
      return s.words.map((word) => {
        const sharp = document.createElement('span');
        sharp.className = 'about__word';
        sharp.append(...word.childNodes);
        const haze = document.createElement('span');
        haze.className = 'about__haze';
        haze.setAttribute('aria-hidden', 'true');
        haze.textContent = sharp.textContent;
        word.append(sharp, haze);
        return { word, sharp, haze };
      });
    };
    const title = split(q('.about__title')[0]);
    const phrase = split(q('.about__phrase')[0]);

    // Слова растут от середины фразы, чтобы строки не налетали друг на друга
    const aim = () => {
      [...title, ...phrase].forEach(({ word }) => {
        const box = word.offsetParent;
        gsap.set(word, { transformOrigin: `${innerWidth / 2 - box.offsetLeft - word.offsetLeft}px ${box.offsetHeight / 2 - word.offsetTop}px` });
      });
      measure();
    };

    /* Камера. Машина снята с трёх расстояний: дальний план, кузов с вырезанным стеклом, салон за стеклом.
       Салон один и тот же с первого до последнего кадра, меняется только кузов вокруг него.
       z: масштаб среднего плана, остальные кадры привязаны к нему через лобовое стекло.
       Координаты ниже в пикселях исходных картинок. */
    const FAR = { w: 1536, x: 767, y: 218, k: 1.3 };          // k: во сколько раз стекло меньше, чем на среднем плане
    const NEAR = { w: 1672, h: 941, x: 836, y: 433 };
    const HOLE = { l: 252, r: 1421, t: 248, b: 630, tl: 402, tr: 1268 }; // проём стекла
    const CABIN = { w: 1672, h: 941, x: 836, y: 470, seat: 450, k: 0.705 };
    const SEAT = 317;                                            // от середины до кресла водителя
    const [car, sideL, sideR] = ['center', 'left', 'right'].map((n) => q(`.about__car--${n}`)[0]);
    const [cabin, near, glass] = ['cabin', 'near', 'glass'].map((n) => q(`.about__${n}`)[0]);
    const pane = q('.about__window img')[0];                     // салон за стеклом дальнего плана
    const cam = { p: 0 };
    let m;

    const measure = () => {
      const box = car.offsetParent;
      const rect = (el) => ({ l: box.offsetLeft + el.offsetLeft, t: box.offsetTop + el.offsetTop, w: el.offsetWidth, h: el.offsetHeight });
      const vw = innerWidth, vh = innerHeight;
      const side = vw < vh ? 1 : 0;                              // на вертикальном экране камера едет к одному креслу
      const ax = NEAR.x + SEAT * side;
      const c = rect(car), k = c.w / FAR.w;
      const from = { x: c.l + (FAR.x + (SEAT * side) / FAR.k) * k, y: c.t + FAR.y * k };
      const z0 = k / FAR.k;
      const zc = Math.max(vw / 2 / Math.min(ax, NEAR.w - ax), vh / 2 / (NEAR.h - NEAR.y)) * 1.01;
      const z1 = Math.max(vw / 2 / Math.min(ax - HOLE.tl, HOLE.tr - ax), vh / 2 / (NEAR.y - HOLE.t)) * 1.06;
      m = { vw, vh, side, ax, c, from, z0, zc: Math.max(zc, z0 * 1.3), z1, sides: [sideL, sideR].map((el) => ({ el, ...rect(el) })) };
    };

    const clamp = gsap.utils.clamp(0, 1);
    const smooth = (t) => t * t * (3 - 2 * t);
    const put = (el, x, y, sx, sy = sx) => { el.style.transform = `translate(${x}px, ${y}px) scale(${sx}, ${sy})`; };

    function render() {
      const { vw, vh, side, ax, c, from, z0, zc, z1 } = m;
      const z = z0 * (z1 / z0) ** cam.p;
      const go = smooth(clamp(Math.log(z / z0) / Math.log(zc / z0)));
      const X = from.x + (vw / 2 - from.x) * go;
      const Y = from.y + (vh / 2 - from.y) * go;
      const mix = clamp((z / zc - 1) / 0.11);                    // дальний план → средний
      const open = clamp((z / zc - 1.15) / 0.45);                // тонировка и блик стекла сходят на нет

      // дальний план немного вытягивается, средний чуть сжат: форма стекла на стыке совпадает
      const fy = 1 + 0.17 * go;
      const ny = 0.86 + 0.14 * clamp((z / zc - 1) / 0.5);
      const f = (z * FAR.k * FAR.w) / c.w, fx = FAR.x + (SEAT * side) / FAR.k;
      const ox = X - (fx * c.w / FAR.w) * f, oy = Y - (FAR.y * c.w / FAR.w) * f * fy;
      put(car, ox - c.l, oy - c.t, f, f * fy);
      car.style.visibility = mix < 1 ? '' : 'hidden';

      // боковые машины расходятся от точки схода
      const g = z / z0;
      m.sides.forEach(({ el, l, t, w, h }) => {
        const s = g ** (side ? 0.5 : 0.95), d = g ** (side ? 0.7 : 1.12);
        const cx = X + (l + w / 2 - from.x) * d, cy = Y + (t + h / 2 - from.y) * s;
        put(el, cx - (w / 2) * s - l, cy - (h / 2) * s - t, s);
        el.style.visibility = mix < 1 ? '' : 'hidden';
      });

      // салон: сначала растёт вместе с машиной, вблизи медленнее (он дальше кузова), но всегда закрывает проём
      const cx = CABIN.x + CABIN.seat * side;
      const holeT = Math.min((NEAR.y - HOLE.t) * z, vh / 2), holeB = Math.min((HOLE.b - NEAR.y) * z, vh / 2);
      const s = Math.max(CABIN.k * Math.min(z, zc * 1.35), (1 + 0.08 * cam.p) * Math.max(
        Math.min((ax - HOLE.l) * z, vw / 2) / cx,
        Math.min((HOLE.r - ax) * z, vw / 2) / (CABIN.w - cx),
        (holeT + holeB) / CABIN.h,
      ));
      const roof = gsap.utils.interpolate(139 * fy, (NEAR.y - HOLE.t) * ny, mix) + 21; // потолок салона чуть выше кромки стекла
      const sx = X - cx * s, sy = Math.max(Y - CABIN.y * s, Y - roof * z);

      // пока виден дальний план, салон стоит внутри него, затем на то же место встаёт отдельный слой
      const inside = mix === 1;
      if (!inside) {
        const g = (s * CABIN.w) / c.w / f;
        put(pane, (sx - ox) / f, (sy - oy) / (f * fy), g, g / fy);
      }
      near.parentNode.style.visibility = mix > 0 ? '' : 'hidden';
      near.style.opacity = mix;
      near.style.visibility = mix > 0 && cam.p < 1 ? '' : 'hidden';
      put(near, X - ax * z, Y - NEAR.y * z * ny, z, z * ny);
      glass.style.opacity = 1 - smooth(open);
      glass.style.visibility = inside && open < 1 ? '' : 'hidden';
      put(glass, X - (ax - 236) * z, Y - (NEAR.y - 230) * z * ny, z, z * ny);
      cabin.style.visibility = inside ? '' : 'hidden';
      put(cabin, sx, sy, s);
    }
    aim();
    render();

    const cover = (value) => services.dispatchEvent(new CustomEvent('deeps:cover', { detail: value }));
    const [top, bottom, left, right] = q('.about__curtains span');
    gsap.set([left, right], { skewX: -11 });

    let covered = null;
    function check() {
      const open = tl?.labels.open;
      if (open === undefined || !tl.scrollTrigger) return; // сцену уже разбирают
      const now = Math.max(tl.time(), tl.scrollTrigger.progress === 1 ? tl.duration() : 0) < open + 1.6;
      if (now !== covered) cover(covered = now);
    }
    let tl = null;
    tl = gsap.timeline({
      defaults: { ease: 'none' },
      scrollTrigger: {
        trigger: passage, pin: true, refreshPriority: 2, start: 'top top', end: () => `+=${innerHeight * (LEAD + tail)}`,
        scrub: deepsScroll.scrub(0.5), invalidateOnRefresh: true, onRefreshInit: aim, onRefresh: () => { render(); check(); }, onScrubComplete: () => check(),
      },
    });

    // 1. Камера едет вперёд
    tl.to(q('.about__lead span'), { yPercent: -110, duration: 0.7, ease: 'power1.in' }, 0)
      .to(cam, { p: 1, duration: 5.6, ease: 'sine.inOut', onUpdate: render }, 0)
      .fromTo(q('.about__shade'), { opacity: 0 }, { opacity: 0.5, duration: 1.1 }, 5)
      .to(q('.about__shade'), { opacity: 1, duration: 1 }, 7.1)
      .set(q('.about__dolly'), { visibility: 'hidden' });
    // слова улетают на зрителя, начиная с последнего
    [...title].reverse().forEach(({ word, sharp, haze }, i) => {
      const at = 0.25 + i * 0.3;
      tl.to(word, { scale: 2.1, duration: 1.3, ease: 'power2.in' }, at)
        .to(sharp, { opacity: 0, duration: 0.6 }, at + 0.35)
        .to(haze, { opacity: 0.8, duration: 0.4 }, at + 0.3)
        .to(haze, { opacity: 0, duration: 0.5 }, at + 0.8);
    });
    // 2. Вторая фраза выходит из глубины салона
    phrase.forEach(({ word, sharp, haze }, i) => {
      const at = 5.1 + i * 0.18;
      tl.fromTo(word, { scale: 0.3 }, { scale: 1, duration: 1.2, ease: 'power2.out' }, at)
        .fromTo(sharp, { opacity: 0 }, { opacity: 1, duration: 0.6 }, at + 0.55)
        .to(haze, { opacity: 0.6, duration: 0.5 }, at)
        .to(haze, { opacity: 0, duration: 0.4 }, at + 0.75);
    });
    // 3. Окно с услугами; запас по ширине покрывает скос
    tl.addLabel('open', 8.1)
      .to(phrase.map((w) => w.word), { scale: 1.7, duration: 1.1, ease: 'power1.in' }, 'open')
      .to(phrase.map((w) => w.sharp), { opacity: 0, duration: 0.6 }, 'open+=0.1')
      .to(phrase.map((w) => w.haze), { opacity: 0.7, duration: 0.4 }, 'open+=0.1')
      .to(phrase.map((w) => w.haze), { opacity: 0, duration: 0.5 }, 'open+=0.5')
      .to(top, { yPercent: -100, duration: 2.6, ease: 'power1.inOut' }, 'open+=0.3')
      .to(bottom, { yPercent: 100, duration: 2.6, ease: 'power1.inOut' }, '<')
      .to(left, { x: () => -innerWidth / 2 - innerHeight * 0.12, duration: 2.6, ease: 'power1.inOut' }, '<')
      .to(right, { x: () => innerWidth / 2 + innerHeight * 0.12, duration: 2.6, ease: 'power1.inOut' }, '<')
      .set(about, { visibility: 'hidden' })
      .to({}, { duration: 0.25 });

    // 4. Прокрутка ведёт по услугам; проекты появляются, когда открыта последняя
    const screen = tl.duration() / LEAD, last = deepsServices.count - 1, list = { k: 0 };
    if (narrow) tl.to({}, { duration: REST * screen });
    else {
      deepsServices.start((id) => deepsScroll.glide(Math.ceil(tl.scrollTrigger.start + innerHeight * (LEAD + id * STEP))));
      tl.to(list, { k: last, duration: last * STEP * screen, onUpdate: () => deepsServices.scrub(list.k) })
        .to({}, { duration: REST * screen });
    }

    ScrollTrigger.sort(); // после поворота экрана сцена собирается заново, но считаться должна первой
    const st = tl.scrollTrigger;
    // карусель стоит, пока окно не открылось наполовину
    // onUpdate молчит, если страницу открыли сразу ниже сцены, поэтому проверяем и после пересчёта
    tl.eventCallback('onUpdate', check);
    check();

    // Свет загорается по очереди: средняя машина, затем боковые
    gsap.from([car, q('.about__car--left')[0], q('.about__car--right')[0]], {
      opacity: 0.12, duration: 1.1, stagger: 0.25, ease: 'power2.out',
      scrollTrigger: { trigger: passage, start: 'top 55%', once: true },
    });

    // Якорь и клавиатура ведут к открытым услугам, а не под шторки
    const ready = () => st.start + innerHeight * LEAD; // шторки разошлись, открыта первая услуга
    const open = () => deepsScroll.jump(ready());
    const goals = {
      '#services': () => deepsScroll.glide(ready(), () => { services.tabIndex = -1; services.focus({ preventScroll: true }); }),
      // закреплённый блок браузер считает видимым и сам к его началу не возвращается
      '#about': () => deepsScroll.glide(st.start, () => { about.style.visibility = 'visible'; about.tabIndex = -1; about.focus({ preventScroll: true }); }),
    };
    on(document, 'click', (e) => {
      const hash = e.target.closest('a')?.getAttribute('href');
      if (!Object.hasOwn(goals, hash ?? '')) return;
      e.preventDefault();
      if (location.hash !== hash) history.pushState(null, '', hash);
      goals[hash]();
    });
    on(services, 'focusin', () => { if (scrollY < ready() - 2) open(); });
    const arrive = () => {
      if (!/^#[\w-]+$/.test(location.hash)) return;
      if (location.hash === '#services') open();
      else document.querySelector(location.hash)?.scrollIntoView({ behavior: 'instant' });
    };
    document.fonts.ready.then(() => { if (!off.signal.aborted) ScrollTrigger.refresh(); });
    if (document.readyState === 'complete') arrive();
    else on(window, 'load', () => requestAnimationFrame(() => { ScrollTrigger.refresh(); arrive(); }));

    return () => {
      off.abort();
      deepsServices.end();
      cover(false);
      splits.forEach((s) => s.revert());
      gsap.set(about, { clearProps: 'visibility' });
      [car, sideL, sideR, pane, cabin, near, glass, near.parentNode].forEach((el) => el.removeAttribute('style'));
      passage.classList.remove('is-passage');
    };
  });
})();
