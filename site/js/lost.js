// 404, «На главную» и «Контакты»: грязная машина едет к воротам, за которыми видна нужная страница, по пути проезжает под лампой
// и становится чистой, въезжает, ворота раскрываются на весь экран, и страница открывается. Второе нажатие, Enter или Esc пропускают сцену.
// Без GSAP и при «Меньше движения» это обычная ссылка.
(() => {
  const root = document.querySelector('.lost');
  if (!root || !window.gsap) return;
  let link = null; // куда едем
  const $ = (name) => root.querySelector(`.lost__${name}`);
  const car = $('car'), wash = $('wash'), clean = wash.firstElementChild, lamp = $('lamp'), gate = $('gate');
  const calm = matchMedia('(prefers-reduced-motion: reduce)');
  const LEAN = Math.tan(11 * Math.PI / 180);
  let tl = null;

  // место лампы в координатах снимка (он развёрнут): 1.1 перед машиной, -0.1 позади. Чистое то, что лампу уже прошло
  const light = { at: 1.1 };
  function draw() {
    const W = car.clientWidth, d = light.at * W;
    wash.style.transform = `translateX(${d}px) skewX(11deg)`;
    clean.style.transform = `skewX(-11deg) translateX(${-d}px)`;
    lamp.style.transform = `translateX(${d}px) skewX(11deg)`;
  }
  draw();
  addEventListener('resize', draw);

  function reset() { // вернулись кнопкой «Назад»
    tl?.kill();
    tl = null;
    root.classList.remove('is-leaving');
    gsap.set(['.header', car, $('posts'), $('text'), gate, $('stop'), lamp, root.querySelectorAll('picture'), root.querySelectorAll('.rim, .rim i')], { clearProps: 'all' });
    light.at = 1.1;
    draw();
  }
  addEventListener('pageshow', (e) => { if (e.persisted) reset(); });

  root.querySelectorAll('.lost__go').forEach((button) => button.addEventListener('click', (e) => {
    if (calm.matches || e.metaKey || e.ctrlKey || e.shiftKey || e.altKey || e.button) return;
    if (tl) return; // второе нажатие: обычный переход сразу
    e.preventDefault();
    link = button;
    if (scrollY) scrollTo({ top: 0, behavior: 'instant' });
    root.classList.add('is-leaving');
    const vw = innerWidth / 100, tall = innerHeight > innerWidth;
    // ворота встают на место текста, на уровне пола студии
    const open = tall ? 0.34 : 0.33, gateH = innerHeight * open, floor = innerHeight * (tall ? 0.56 : 0.65), gateX = innerWidth * (tall ? 0.3 : 0.22);
    const gateY = floor - gateH / 2 - innerHeight / 2;
    // машина въезжает в них: уменьшается до ширины проёма
    const box = car.getBoundingClientRect(), far = (innerWidth * open * (tall ? 0.6 : 0.34)) / box.width;
    const goX = gateX - (box.left + box.width / 2), goY = floor + 4 - (box.top + box.height * 0.92);

    const view = gate.querySelector(`picture[data-view="${button.dataset.view}"]`), wide = (gate.offsetWidth + 8) / innerWidth;

    tl = gsap.timeline({ onComplete: leave });
    tl.to($('text'), { opacity: 0, x: -40, duration: 0.4, ease: 'power2.in' }, 0)
      // впереди зажигаются ворота
      .set(gate, { visibility: 'visible', x: gateX - innerWidth / 2, y: gateY, scale: open, skewX: -11 }, 0.3)
      // у наклонных ворот края шире экрана: пока они закрыты, снимок чуть крупнее, чтобы заполнить их целиком
      .set(view, { visibility: 'visible', scale: wide }, 0)
      .to(gate, { opacity: 1, duration: 0.5, ease: 'power1.out' }, 0.32)
      // стоп-сигналы гаснут, корма чуть приседает
      .set($('stop'), { opacity: 0 }, 0.12)
      .to(car, { rotation: 0.7, duration: 0.28, ease: 'power2.out' }, 0.1)
      .to(car, { rotation: 0, duration: 0.7, ease: 'power2.inOut' }, 0.5)
      .to(root.querySelectorAll('.rim'), { opacity: 1, duration: 0.25 }, 0.2)
      .to(root.querySelectorAll('.rim i'), { rotation: 1750, duration: 2.5, ease: 'power1.in' }, 0.12)
      // машина едет вперёд, лампы студии уносятся назад
      .to(car, { x: goX * 0.2, duration: 1.3, ease: 'power1.in' }, 0.15)
      .to($('posts'), { x: 150 * vw, duration: 2.4, ease: 'power2.in' }, 0.15)
      // проходит под лампой
      .set(lamp, { opacity: 1 }, 0.5)
      .to(light, { at: -0.1 - LEAN * 0.3, duration: 1.1, ease: 'sine.inOut', onUpdate: draw }, 0.5)
      .to(lamp, { opacity: 0, duration: 0.2 }, 1.5)
      // чистая въезжает в ворота
      .to(car, { x: goX, duration: 0.95, ease: 'sine.out' }, 1.45)
      .to(car, { y: goY, scale: far, duration: 0.95, ease: 'power1.inOut' }, 1.45)
      .to(car, { opacity: 0, duration: 0.28 }, 2.3)
      // мы следом: главная раскрывается на весь экран
      .to(gate, { x: 0, y: 0, scale: 1, duration: 0.8, ease: 'power3.in' }, 2.22)
      .to(view, { scale: 1, duration: 0.8, ease: 'power3.in' }, 2.22)
      .to($('posts'), { opacity: 0, duration: 0.35 }, 2.05)
      .to('.header', { opacity: 0, duration: 0.25 }, 2.45) // в снимке страницы своя шапка
      .to({}, { duration: 0.06 });
    tl.timeScale(1.12);
  }));
  function leave() {
    // главная уже на экране, прелоадер поверх неё не нужен
    if (link.dataset.view === 'home') try { sessionStorage.setItem('deeps-seen', '1'); } catch {}
    location.assign(link.href);
  }
  // клавиатура и нажатие в любом месте во время сцены: не ждать
  const skip = (e) => { if (tl && tl.time() > 0.2 && (e.type !== 'keydown' || ['Enter', ' ', 'Escape'].includes(e.key))) { tl.kill(); leave(); } };
  addEventListener('pointerdown', skip);
  addEventListener('keydown', skip);
})();
