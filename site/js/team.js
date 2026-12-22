// Наша команда: кадры загораются по одному, когда карточка входит в экран. Без JS и при «Меньше движения» все видны сразу.
(() => {
  const crew = document.querySelector('.crew');
  if (!crew || !('IntersectionObserver' in window)) return;
  const cards = [...crew.querySelectorAll('.crew__card')];
  crew.classList.add('is-live');
  let queue = [], timer = 0;
  // карточки, вошедшие в экран вместе, загораются друг за другом слева направо
  const next = () => {
    const card = queue.shift();
    if (!card) { timer = 0; return; }
    card.classList.add('is-on');
    timer = setTimeout(next, 130);
  };
  const watch = new IntersectionObserver((entries) => {
    const fresh = entries.filter((e) => e.isIntersecting).map((e) => e.target);
    fresh.forEach((card) => watch.unobserve(card));
    queue = queue.concat(fresh).sort((a, b) => cards.indexOf(a) - cards.indexOf(b));
    if (!timer) next();
  }, { threshold: 0.2 });
  cards.forEach((card) => watch.observe(card));
})();
