// Заявка: проверка полей на месте. Приёма заявок пока нет, поэтому данные остаются в форме и никуда не уходят
(() => {
  const form = document.querySelector('.form');
  const state = form.querySelector('.form__state');
  const button = form.querySelector('[type="submit"]');
  const text = { name: 'Укажите имя', contact: 'Укажите телефон или ник в мессенджере', agree: 'Нужно согласие на обработку данных' };
  form.noValidate = true;
  button.disabled = false;

  function check(input) {
    const bad = input.type === 'checkbox' ? !input.checked : !input.value.trim();
    const id = `${input.id}-error`;
    let note = document.getElementById(id);
    if (bad && !note) {
      note = document.createElement('p');
      note.className = 'field__error';
      note.id = id;
      note.textContent = text[input.name];
      input.closest('.field').append(note);
    }
    if (!bad) note?.remove();
    input.toggleAttribute('aria-invalid', false);
    if (bad) { input.setAttribute('aria-invalid', 'true'); input.setAttribute('aria-describedby', id); }
    else input.removeAttribute('aria-describedby');
    return !bad;
  }
  const required = [...form.querySelectorAll('[required]')];
  required.forEach((input) => input.addEventListener(input.type === 'checkbox' ? 'change' : 'input', () => {
    if (input.hasAttribute('aria-invalid')) check(input);
  }));
  form.addEventListener('submit', (e) => {
    e.preventDefault();
    state.textContent = '';
    const wrong = required.filter((input) => !check(input));
    if (wrong.length) { wrong[0].focus(); return; }
    state.textContent = 'Заявка не отправлена: приём через сайт пока не работает. Напишите нам в Telegram, ваш текст остался в форме.';
  });

  // Кнопка у услуги сразу выбирает её в форме
  document.addEventListener('click', (e) => {
    const link = e.target.closest('[data-service]');
    if (link) form.elements.service.value = link.dataset.service;
  });
})();
