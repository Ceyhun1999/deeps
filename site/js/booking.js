// Запись на сервис: окно открывают все ссылки с data-book. Без скрипта они ведут на форму в контактах.
// Телефон с выбором страны (intl-tel-input): библиотека и стили грузятся, когда к кнопке подводят курсор,
// касаются её или открывают окно; модуль проверки номера подгружается лениво тогда же.
// На сервер уходит полный международный номер (скрытые поля phone_full и phone_country).
(() => {
  const ENDPOINT = ''; // адрес приёма заявок; пока его нет, заявка ведёт на страницу «Заявка не отправлена»
  const ITI = 'https://cdn.jsdelivr.net/npm/intl-tel-input@29.5.13/dist/';
  const root = new URL('../', document.currentScript.src); // корень сайта: скрипт лежит в js/
  const calm = matchMedia('(prefers-reduced-motion: reduce)');
  const fine = matchMedia('(hover: hover) and (pointer: fine)');
  const SERVICES = [
    ['wash', 'Мойка'], ['polish', 'Полировка'], ['interior', 'Уход за салоном'],
    ['complex', 'Комплексный детейлинг'], ['unsure', 'Пока не знаю'],
  ];
  // Что выбрал человек: заголовок, пояснение и кнопка отправки называют одно и то же действие
  const MODES = {
    book: { title: 'Запись на&nbsp;сервис', lead: 'Оставьте номер, и мы перезвоним, чтобы подобрать день и время. Работаем ежедневно с 08:00 до 00:00.', legend: 'Что нужно сделать', send: 'Записаться', topic: 'Запись на сервис' },
    request: { title: 'Заявка на&nbsp;сервис', lead: 'Оставьте номер, и мы перезвоним, чтобы обсудить работу и подобрать время. Работаем ежедневно с 08:00 до 00:00.', legend: 'Что нужно сделать', send: 'Оставить заявку', topic: 'Заявка' },
    consult: { title: 'Бесплатная консультация', lead: 'Оставьте номер, и мы перезвоним: подскажем, какой уход нужен вашему автомобилю, и ответим на вопросы. Работаем ежедневно с 08:00 до 00:00.', legend: 'Что интересует', send: 'Получить консультацию', topic: 'Консультация' },
  };
  let mode = MODES.book;
  const nb = (t) => t.replace(/(^|\s)([а-яё]{1,2}) /gi, '$1$2\u00a0');

  /* ---------- Библиотека телефона ---------- */
  let lib = null;
  const loadUtils = () => import(`${ITI}js/utils.js`);
  const load = () => lib ||= new Promise((resolve, reject) => {
    const css = document.createElement('link');
    css.rel = 'stylesheet';
    css.href = `${ITI}css/intlTelInput.min.css`;
    document.head.append(css);
    const js = document.createElement('script');
    js.src = `${ITI}js/intlTelInput.min.js`;
    js.onload = () => {
      if (!window.intlTelInput) { reject(new Error('intl-tel-input')); return; }
      window.intlTelInput.attachUtils(loadUtils).catch(() => {}); // проверка номера подгрузится в фоне
      css.sheet ? resolve() : css.addEventListener('load', () => resolve(), { once: true });
    };
    js.onerror = reject;
    document.head.append(js);
    setTimeout(() => reject(new Error('timeout')), 8000);
  }).catch(() => null); // CDN недоступен: остаётся обычное поле телефона
  const near = (e) => { if (e.target.closest?.('[data-book]')) load(); };
  ['pointerover', 'focusin', 'touchstart'].forEach((type) => document.addEventListener(type, near, { passive: true }));

  /* ---------- Окно ---------- */
  let box = null, form = null, iti = null, opener = null, closing = 0;
  const html = String.raw;

  function build() {
    box = document.createElement('dialog');
    box.className = 'book';
    box.setAttribute('aria-labelledby', 'book-title');
    box.setAttribute('data-lenis-prevent', '');
    box.innerHTML = html`
      <div class="book__panel">
        <span class="book__beam" aria-hidden="true"></span>
        <button class="icon-button book__close" type="button" aria-label="Закрыть"><svg viewBox="0 0 24 24" aria-hidden="true"><path d="M6 6l12 12M18 6L6 18"/></svg></button>
        <form class="book__form" novalidate>
          <h2 class="book__title" id="book-title">Запись на&nbsp;сервис</h2>
          <p class="book__lead"></p>
          <div class="field">
            <label for="b-name">Как к&nbsp;вам обращаться</label>
            <input id="b-name" name="name" type="text" autocomplete="name" required aria-describedby="b-name-error">
            <p class="field__error" id="b-name-error" aria-live="polite"></p>
          </div>
          <div class="field book__phone">
            <label for="b-phone">Телефон</label>
            <input id="b-phone" name="phone" type="tel" autocomplete="tel" inputmode="tel" required aria-describedby="b-phone-error">
            <p class="field__error" id="b-phone-error" aria-live="polite"></p>
          </div>
          <fieldset class="book__services">
            <legend><span class="book__legend"></span> <small>по&nbsp;желанию</small></legend>
            <div class="book__choice">
              ${SERVICES.map(([id, name]) => html`<label><input type="radio" name="service" value="${name}" data-id="${id}"><span>${nb(name)}</span></label>`).join('')}
            </div>
          </fieldset>
          <div class="field">
            <label for="b-car">Автомобиль <small>по&nbsp;желанию</small></label>
            <input id="b-car" name="car" type="text" autocomplete="off" maxlength="120" placeholder="Например, Toyota Camry">
          </div>
          <div class="field field--trap" aria-hidden="true"><label for="b-company">Компания</label><input id="b-company" name="company" type="text" tabindex="-1" autocomplete="off"></div>
          <div class="field field--check">
            <input id="b-agree" name="agree" type="checkbox" required aria-describedby="b-agree-error">
            <label for="b-agree">Согласен на&nbsp;обработку персональных данных по&nbsp;<a href="${new URL('privacy.html', root)}">политике конфиденциальности</a></label>
            <p class="field__error" id="b-agree-error" aria-live="polite"></p>
          </div>
          <div class="book__end">
            <button class="button" type="submit"><span class="book__send"></span><svg class="arrow" viewBox="0 0 20 12" aria-hidden="true"><path d="M0 6h18M13 1l5 5-5 5"/></svg></button>
            <p class="book__state" role="status" aria-live="polite"></p>
          </div>
        </form>
      </div>`;
    document.body.append(box);
    form = box.querySelector('form');

    box.querySelector('.book__close').addEventListener('click', () => hide());
    box.addEventListener('cancel', (e) => { e.preventDefault(); hide(); }); // Esc закрывает с анимацией
    box.addEventListener('click', (e) => { if (e.target === box) hide(); }); // щелчок по затемнению
    wire();
  }

  async function phone() {
    if (iti) return;
    const ok = await Promise.race([load(), new Promise((r) => setTimeout(r, 2500))]);
    if (!ok && !window.intlTelInput) return; // без библиотеки: обычное поле, проверка по числу цифр
    iti = window.intlTelInput(form.elements.phone, {
      initialCountry: 'ru',
      countryOrder: ['ru', 'by', 'kz', 'uz', 'am', 'az', 'kg', 'tj'],
      countryNameLocale: 'ru',
      uiTranslations: {
        selectedCountryAriaLabel: 'Страна для номера: ${countryName} (${dialCode}). Изменить',
        noCountrySelected: 'Выберите страну',
        countryListAriaLabel: 'Список стран',
        searchPlaceholder: 'Поиск страны',
        clearSearchAriaLabel: 'Очистить поиск',
        closeCountrySelectorAriaLabel: 'Закрыть',
        searchEmptyState: 'Ничего не нашлось',
        searchSummaryAria: (n) => (n ? `Найдено стран: ${n}` : 'Ничего не нашлось'),
      },
      countrySearch: true,
      separateDialCode: true,
      strictMode: true,
      loadUtils,
      hiddenInputs: () => ({ phone: 'phone_full', country: 'phone_country' }),
      fullscreenParent: box, // окно в верхнем слое: список стран на телефоне должен быть внутри него
      dropdownParent: box,
      containerClass: 'book__iti',
    });
  }

  /* ---------- Проверка и отправка ---------- */
  function wire() {
    const state = form.querySelector('.book__state');
    const submit = form.querySelector('[type="submit"]');
    const say = (field, text) => {
      const out = document.getElementById(`${field.id}-error`);
      if (out) out.textContent = text;
      field.setAttribute('aria-invalid', String(Boolean(text)));
      return !text;
    };
    const PHONE = {
      TOO_SHORT: 'В номере не хватает цифр.',
      TOO_LONG: 'В номере лишние цифры.',
      INVALID_COUNTRY_CODE: 'Проверьте код страны.',
    };
    const rules = {
      name: (v) => (v.trim() ? '' : 'Напишите, как к вам обращаться.'),
      phone: (v) => {
        if (!v.trim()) return 'Укажите телефон, чтобы мы могли перезвонить.';
        const valid = iti?.isValidNumber();
        if (valid === true) return '';
        if (valid === false) return PHONE[iti.getValidationError()] ?? 'Проверьте номер: для выбранной страны он не подходит.';
        const digits = v.replace(/\D/g, '').length; // проверка ещё не загрузилась
        return digits >= 10 && digits <= 15 ? '' : 'Проверьте номер: в нём должно быть от 10 до 15 цифр.';
      },
      agree: (_, el) => (el.checked ? '' : 'Без согласия мы не сможем принять заявку.'),
    };
    const check = (el) => say(el, rules[el.name](el.value, el));
    let tried = false;
    Object.keys(rules).forEach((name) => {
      const el = form.elements[name];
      el.addEventListener(el.type === 'checkbox' ? 'change' : 'blur', () => { if (tried) check(el); });
      el.addEventListener('input', () => { if (tried && el.getAttribute('aria-invalid') === 'true') check(el); });
    });
    form.elements.phone.addEventListener('countrychange', () => { if (tried) check(form.elements.phone); });

    const keep = (key, value) => { try { value === null ? sessionStorage.removeItem(key) : sessionStorage.setItem(key, value); return true; } catch { return false; } };
    const full = () => iti?.getNumber() || form.elements.phone.value.trim();
    const done = () => { keep('deeps-sent', '1'); location.href = new URL('request-sent.html', root); };
    const fail = () => {
      // «Попробовать снова» на странице ошибки ведёт к форме в контактах: переносим туда введённое
      const v = (n) => form.elements[n].value.trim();
      const task = [mode.topic, form.elements.service.value, v('car')].filter(Boolean).join('. ');
      const saved = keep('deeps-request', JSON.stringify({ name: v('name'), contact: full(), task }));
      if (saved && navigator.onLine) { location.href = new URL('request-error.html', root); return; }
      state.innerHTML = navigator.onLine
        ? 'Заявка не&nbsp;отправилась. Попробуйте ещё раз чуть позже или напишите нам в&nbsp;Telegram.'
        : 'Похоже, нет интернета. Проверьте связь и&nbsp;отправьте заявку ещё раз: всё введённое на&nbsp;месте.';
    };

    let sending = false;
    form.addEventListener('submit', async (e) => {
      e.preventDefault();
      if (sending) return;
      tried = true;
      state.textContent = '';
      const bad = Object.keys(rules).map((n) => form.elements[n]).filter((el) => !check(el));
      if (bad.length) { bad[0].focus(); return; }
      if (form.elements.company.value) { done(); return; } // заполнил робот
      if (!ENDPOINT) { fail(); return; }
      const data = new FormData(form);
      data.set('phone_full', full());
      data.set('phone_country', iti?.getSelectedCountry()?.iso2 ?? '');
      data.set('form', 'booking');
      data.set('topic', mode.topic);
      sending = true;
      submit.setAttribute('aria-disabled', 'true');
      state.textContent = 'Отправляем…';
      try {
        const answer = await fetch(ENDPOINT, { method: 'POST', body: data, headers: { Accept: 'application/json' } });
        if (!answer.ok) throw new Error(answer.status);
        done();
      } catch {
        fail();
      } finally {
        sending = false;
        submit.removeAttribute('aria-disabled');
      }
    });
  }

  /* ---------- Открыть и закрыть ---------- */
  function show(from) {
    if (!box) build();
    if (box.open) return;
    clearTimeout(closing);
    opener = from;
    mode = MODES[from?.dataset.bookMode] ?? MODES.book;
    box.querySelector('.book__title').innerHTML = mode.title;
    box.querySelector('.book__lead').textContent = nb(mode.lead);
    box.querySelector('.book__legend').textContent = mode.legend;
    box.querySelector('.book__send').textContent = mode.send;
    const pick = form.querySelector(`[data-id="${from?.dataset.book}"]`);
    if (pick) pick.checked = true;
    document.documentElement.classList.add('is-booking');
    window.deepsScroll?.lock?.();
    box.showModal();
    requestAnimationFrame(() => box.classList.add('is-in'));
    (fine.matches ? form.elements.name : box.querySelector('.book__close')).focus({ preventScroll: true });
    phone();
  }
  function hide() {
    if (!box?.open || !box.classList.contains('is-in')) return;
    iti?.closeCountrySelector?.();
    box.classList.remove('is-in');
    const end = () => {
      box.close();
      document.documentElement.classList.remove('is-booking');
      window.deepsScroll?.unlock?.();
      // кнопка из закрытого мобильного меню не видна: фокус возвращается на кнопку меню
      const back = opener?.closest('.nav') && !opener.closest('.nav.is-open') ? document.querySelector('.header__menu') : opener;
      back?.focus({ preventScroll: true });
    };
    closing = setTimeout(end, calm.matches ? 120 : 420);
  }

  document.addEventListener('click', (e) => {
    if (e.defaultPrevented || e.button || e.metaKey || e.ctrlKey || e.shiftKey || e.altKey) return;
    const link = e.target.closest('[data-book]');
    if (!link) return;
    e.preventDefault();
    e.stopPropagation();
    document.querySelector('.nav.is-open') && document.querySelector('.header__menu')?.click(); // мобильное меню закрываем
    show(link);
  }, true);
})();
