#!/usr/bin/env python3
"""Собирает служебные страницы: 404, итог отправки заявки, политику конфиденциальности.
Запуск из корня проекта, после journal.py: python3 tools/service.py"""
from layout import ARROW, SITE, crumbs, nb, page

V = 16  # поднять после правки service.css / service.js
CSS, JS = [f'service.css?v={V}'], [f'service.js?v={V}']
NOINDEX = '  <meta name="robots" content="noindex, follow">\n'
TG = '<svg class="brand" aria-hidden="true"><use href="#i-telegram"/></svg>'
def save(name, html): (SITE / name).write_text(html)

# ---------- 404: пути от корня сайта, потому что сервер показывает её по любому адресу.
# Нажатие «На главную» или «Контакты»: грязная машина проезжает под лампой, становится чистой и въезжает в ворота,
# за которыми видна нужная страница (js/lost.js). Снимки: assets/lost-home*.webp (без текста слайда) и lost-contacts*.webp (без лампы), по четыре раскладки.
# Если первый экран этих страниц изменится, снимки нужно переснять
def view(name): return (f'<picture data-view="{name}">' + ''.join(f'<source media="{m}" srcset="/assets/lost-{name}{k}.webp?v=2">' for m, k in (
    ('(orientation: portrait) and (min-width: 600px)', '-tp'), ('(orientation: portrait)', '-m'), ('(max-width: 1179px)', '-tl'))) + f'<img src="assets/lost-{name}.webp?v=2" width="1600" height="1000" alt=""></picture>')
def car(k): return (f'<img src="assets/lost-{k}.webp?v=3" width="1110" height="650" alt="">'
    f'<span class="rim rim--rear"><i><img src="assets/lost-rim-{k}.webp?v=2" width="192" height="192" alt=""></i></span><span class="rim rim--front"><i><img src="assets/lost-rim-{k}.webp?v=2" width="192" height="192" alt=""></i></span>')
save('404.html', page('Страница не найдена — DEEPS', 'Такой страницы нет. Вернитесь на главную или откройте контакты.', f'''<main>
    <section class="lost" aria-labelledby="lost-title">
      <div class="lost__scene" aria-hidden="true">
        <div class="lost__posts">{'<span></span>' * 12}</div>
        <div class="lost__gate"><div class="lost__frame">{view('home')}{view('contacts')}</div><i></i><i></i></div>
        <div class="lost__car"><div class="lost__flip">
          <span class="lost__shadow"></span>
          <div class="lost__layer">{car('dirty')}</div>
          <div class="lost__wash"><div class="lost__layer">{car('clean')}</div></div>
          <span class="lost__lamp"></span>
          <span class="lost__stop"></span>
        </div></div>
      </div>
      <div class="lost__text">
        <p class="lost__code">404</p>
        <h1 class="lost__title" id="lost-title">Такой страницы нет</h1>
        <p class="lost__lead">Возвращайтесь на&nbsp;главную. Машину по&nbsp;дороге помоем.</p>
        <div class="lost__links"><a class="button lost__go" data-view="home" href="./"><span>На&nbsp;главную</span>{ARROW}</a><a class="button button--line lost__go" data-view="contacts" href="contacts.html"><span>Контакты</span></a></div>
      </div>
    </section>
''', CSS, JS + [f'lost.js?v={V}'], 'page-lost', up='/', extra=NOINDEX + '  <link rel="prefetch" href="/">\n  <link rel="prefetch" href="/contacts.html">\n'))

# ---------- Итог отправки ----------
def result(cls, car, title, text, actions):
    return f'''<main>
    <section class="reply {cls}" aria-labelledby="reply-title">
      <div class="reply__text">
        <h1 class="reply__title" id="reply-title" tabindex="-1">{title}</h1>
        {text}
        <div class="reply__actions">{actions}</div>
      </div>
      <div class="reply__car" aria-hidden="true"><img class="reply__body" src="assets/lights-{car}.webp?v=2" width="1200" height="266" alt=""><img class="reply__beam" src="assets/beam-{car}.webp?v=2" width="1125" height="440" alt=""></div>
      <span class="reply__flood" aria-hidden="true"></span>
    </section>
'''
save('request-sent.html', page('Заявка отправлена — DEEPS', 'Мы получили вашу заявку.', result('reply--sent', 'sedan', 'Заявка отправлена!',
    '<p>Спасибо за&nbsp;обращение. Мы&nbsp;получили вашу заявку и&nbsp;свяжемся с&nbsp;вами в&nbsp;ближайшее время.</p>',
    f'<a class="button reply__go" href="./"><span>На&nbsp;главную</span>{ARROW}</a><a class="button button--line" href="#telegram">{TG}<span>Telegram DEEPS</span></a>'),
    CSS, JS, 'page-reply', extra=NOINDEX + '''  <script>
    // Страница открывается только после принятой заявки. По прямой ссылке отправляем к форме (на локальном сервере можно посмотреть так)
    (() => { let sent; try { sent = sessionStorage.getItem('deeps-sent'); } catch { sent = '1'; } if (!sent && !/^(localhost|127\\.0\\.0\\.1)$/.test(location.hostname)) location.replace('contacts.html#request'); })();
  </script>
'''))
save('request-error.html', page('Заявка не отправлена — DEEPS', 'Заявку не удалось отправить.', result('reply--error', 'crossover', 'Заявка не&nbsp;отправлена',
    '<p>Мы&nbsp;её&nbsp;не&nbsp;получили. Попробуйте отправить ещё раз: всё, что вы&nbsp;ввели, сохранилось в&nbsp;форме.</p><p>Если не&nbsp;получится снова, напишите нам в&nbsp;Telegram.</p>',
    f'<a class="button reply__go" href="contacts.html#request"><span>Попробовать снова</span>{ARROW}</a><a class="button button--line" href="#telegram">{TG}<span>Написать в&nbsp;Telegram</span></a>'),
    CSS, JS, 'page-reply', extra=NOINDEX))

# ---------- Политика ----------
POLICY = [
 ('О чём этот документ', ['Здесь описано, какие данные получает автомобильное ателье DEEPS, когда вы пользуетесь сайтом, зачем они нужны и как ими распорядиться. Мы обрабатываем персональные данные по закону № 152-ФЗ «О персональных данных».']),
 ('Какие данные мы получаем', ['Только то, что вы сами указали в форме заявки:', ['имя или обращение;', 'телефон или ник в мессенджере;', 'описание задачи, если вы его заполнили.'],
   'Не указывайте в описании лишнего: паспортные данные, номера карт и сведения о здоровье нам не нужны.', 'Если вы пишете нам в Telegram, MAX или VK, мы видим ваше сообщение и открытые данные профиля. Сами эти сервисы работают по своим правилам.']),
 ('Зачем они нужны', [['связаться с вами и ответить на вопрос;', 'согласовать осмотр автомобиля и состав работ;', 'выполнить договорённости по заявке.'], 'Основание для обработки: ваше согласие, которое вы даёте отметкой в форме. Мы не рассылаем рекламу по этим контактам без отдельного согласия.']),
 ('Что мы делаем с данными', ['Мы получаем, храним, уточняем, используем и удаляем данные. Доступ к ним есть только у сотрудников, которые занимаются вашей заявкой. Мы не продаём данные и не публикуем их.', 'Передать данные другим мы можем только по требованию закона или техническому исполнителю, который помогает принимать заявки и обязан соблюдать конфиденциальность.']),
 ('Сколько храним', ['Столько, сколько нужно для работы с заявкой и выполнения договорённостей. Если вы отзовёте согласие, мы удалим данные в срок, который установлен законом, кроме тех, что обязаны сохранить по закону.']),
 ('Cookie и память браузера', ['<b>Необходимые.</b> Сайт запоминает ваш выбор в окне cookie. Если заявка не отправилась, её поля сохраняются в вашем браузере до закрытия вкладки, чтобы не вводить их снова.', '<b>Статистика.</b> Счётчики посещений включаются только с вашего разрешения. Изменить выбор можно в любой момент кнопкой «Настройки cookie» внизу страницы.']),
 ('Сторонние сервисы', ['Часть элементов сайта загружается с других серверов. При этом они получают технические данные: IP-адрес, тип браузера и адрес страницы.', ['Яндекс Карты на странице контактов. Карта может ставить свои cookie.', 'Google Fonts: шрифты сайта.', 'jsDelivr: библиотеки для анимаций и поля телефона с выбором страны.'], 'Данные из формы заявки этим сервисам не передаются.']),
 ('Ваши права', ['Вы можете узнать, какие ваши данные у нас есть, исправить их, отозвать согласие или попросить удалить. Для этого напишите нам любым способом со <a href="contacts.html">страницы контактов</a> и укажите телефон или ник, который оставляли в заявке.', 'Если вы считаете, что мы нарушили ваши права, вы можете обратиться в Роскомнадзор или в суд.']),
 ('Изменения', ['Мы можем обновлять этот документ, если изменится сайт или закон. Актуальная версия всегда находится на этой странице.', 'Редакция от 20 декабря 2026 года.']),
]
def block(b): return '<ul>' + ''.join(f'<li>{nb(x)}</li>' for x in b) + '</ul>' if isinstance(b, list) else f'<p>{nb(b)}</p>'
text = ''.join(f'          <section id="p{n}">\n            <h2>{nb(h)}</h2>\n' + ''.join(f'            {block(b)}\n' for b in bl) + '          </section>\n' for n, (h, bl) in enumerate(POLICY, 1))
rows = (('Имя', 'Имя Фамилия', 58), ('Телефон или ник', '+7 900 000-00-00', 74), ('Задача', 'Полировка кузова', 66))
def lines(shut): return ''.join(f'<p><span>{nb(a)}</span>' + (f'<i style="width:{w}%"></i>' if shut else f'<b>{nb(b)}</b>') + '</p>' for a, b, w in rows)
toc = ''.join(f'<li><a href="#p{n}">{nb(h)}</a></li>' for n, (h, _) in enumerate(POLICY, 1))
save('privacy.html', page('Политика конфиденциальности — DEEPS', 'Какие данные получает DEEPS через сайт, зачем они нужны и как их удалить.', f'''<main>
    <article class="read read--plain">
      <header class="read__head">
        <div>
          {crumbs(('Главная', './'), ('Политика конфиденциальности', ''))}
          <h1 class="read__title">Политика конфиденциаль&shy;ности</h1>
          <p class="read__lead">Коротко: мы&nbsp;получаем только то, что вы&nbsp;написали в&nbsp;заявке, и&nbsp;используем это, чтобы ответить вам.</p>
        </div>
        <div class="veil" aria-hidden="true"><div class="veil__rows">{lines(False)}</div><div class="veil__shut"><div class="veil__rows">{lines(True)}</div></div><span class="veil__lamp"></span></div>
      </header>
      <div class="read__body">
        <details class="read__toc" open>
          <summary>Содержание</summary>
          <nav aria-label="Содержание документа"><ol>{toc}</ol></nav>
        </details>
        <div class="read__text">
{text}        </div>
      </div>
    </article>
''', ['journal.css?v=9'] + CSS, ['journal-page.js?v=9'] + JS, 'page-journal page-legal'))
print('Готово: 404, две страницы заявки и политика')
