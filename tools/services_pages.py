#!/usr/bin/env python3
"""Страницы услуг: site/services/*.html. Запуск из корня проекта: python3 tools/services_pages.py

Тексты взяты из ТЗ (разделы 6–10.2) и с главной. Цен и сроков нет: согласованной таблицы ещё нет,
поэтому стоимость везде «после осмотра или консультации», как требует ТЗ. Состав ухода за салоном
и комплекса предварительный: сверить с DEEPS перед запуском."""
from layout import ARROW, SITE, crumbs, nb, page

V = 12  # поднять после правки service-page.css/js
CHAT = '<svg class="chat" viewBox="0 0 24 24" aria-hidden="true"><path d="M4 5.5h16v10H9.5L5 19.5v-4H4z"/><path d="M8.5 10.5h.01M12 10.5h.01M15.5 10.5h.01"/></svg>'

# Схема автомобиля сбоку, нос слева. Каждая зона отдельным слоем, чтобы её можно было зажечь
ZONES = {
    'body': '<path d="M40 238C40 214 54 201 92 194L252 174C300 130 362 106 440 100L604 98C684 100 740 128 792 170L902 184C946 190 964 206 964 234V252C964 261 957 268 948 268H870A70 70 0 0 0 730 268H300A70 70 0 0 0 160 268H56C47 268 40 261 40 252Z"/><path d="M520 176V262M304 178L306 258M738 178L736 236M92 194C150 214 200 222 252 220M902 184C860 204 820 214 792 214"/>',
    'glass': '<path d="M278 172C322 135 372 117 440 114L514 113V172Z"/><path d="M530 113L598 112C662 114 710 137 752 170L530 172Z"/>',
    'wheels': '<circle cx="230" cy="272" r="52"/><circle cx="230" cy="272" r="30"/><circle cx="800" cy="272" r="52"/><circle cx="800" cy="272" r="30"/><path d="M230 242V302M200 272H260M800 242V302M770 272H830"/>',
    'arches': '<path d="M156 268A74 74 0 0 1 304 268M726 268A74 74 0 0 1 874 268"/>',
    'lights': '<path d="M58 206L124 199L118 213L62 217Z"/><path d="M930 196L962 202V216L926 212Z"/>',
    'plastic': '<path d="M300 252H730M44 248H150M884 254H962"/><path d="M284 178L262 170V184Z"/>',
    'seats': '<path d="M434 172L440 130Q444 119 455 121L462 125L456 172Z"/><path d="M418 176H476"/><path d="M604 172L609 132Q613 121 624 123L631 127L625 172Z"/><path d="M590 176H652"/>',
    'dash': '<path d="M296 178Q326 158 362 160L380 178"/><ellipse cx="350" cy="150" rx="7" ry="22" transform="rotate(-18 350 150)"/>',
}
def scheme(label):
    base = ''.join(ZONES.values())
    lit = ''.join(f'<g class="car__zone" data-zone="{k}">{v}</g>' for k, v in ZONES.items())
    return (f'<svg class="car" viewBox="20 80 970 260" role="img" aria-label="{label}">'
            f'<g class="car__base">{base}</g>{lit}<path class="car__floor" d="M60 326H950"/></svg>')

SERVICES = {
    'wash': dict(
        name='Мойка', title='Комплексная мойка', menu='Мойка',
        meta='Комплексная мойка в DEEPS: бережная очистка кузова, колёс, арок, проёмов и стёкол. Стоимость после осмотра или консультации.',
        lead='Чистый автомобиль — основа ухода и&nbsp;стиля. Бережно очищаем кузов, колёса, проёмы и&nbsp;стёкла, не&nbsp;пропуская деталей.',
        photo=('service-wash', '50% 40%'),
        incl=[
            ('body', 'Предварительная бесконтактная очистка', 'Снимаем песок и&nbsp;грязь до&nbsp;касания кузова, чтобы не&nbsp;тереть ими лак.'),
            ('body', 'Контактная мойка кузова', 'Мягкой губкой и&nbsp;шампунем, от&nbsp;крыши вниз.'),
            ('wheels', 'Очистка колёс и&nbsp;дисков', 'Тормозная пыль и&nbsp;дорожная грязь уходят отдельным средством.'),
            ('arches', 'Очистка арок и&nbsp;проёмов', 'Места, куда летит больше всего грязи и&nbsp;реагентов.'),
            ('glass', 'Очистка внешних стёкол', 'Чистые стёкла без&nbsp;разводов: это ещё и&nbsp;видимость на&nbsp;дороге.'),
            ('body', 'Сушка и&nbsp;финишная обработка', 'Убираем воду, пока она не&nbsp;оставила минеральный след.'),
            ('body wheels arches glass', 'Контроль качества', 'Проверяем результат при&nbsp;хорошем свете перед&nbsp;выдачей.'),
        ],
        steps=[('Предварительная мойка', 'Размягчаем и&nbsp;смываем основную грязь.'), ('Основная очистка кузова', 'Контактная мойка и&nbsp;проёмы.'), ('Уход за&nbsp;дисками и&nbsp;шинами', 'Колёса и&nbsp;арки отдельно.'), ('Сушка и&nbsp;финальный контроль', 'Без разводов и&nbsp;следов воды.')],
        read=['rain', 'drops', 'winter'],
    ),
    'polish': dict(
        name='Полировка', title='Полировка кузова', menu='Полировка кузова',
        meta='Полировка кузова в DEEPS: осмотр покрытия, одноэтапная или многоэтапная полировка. Результат и стоимость называем после осмотра.',
        lead='Возвращаем блеск и&nbsp;убираем мелкие дефекты лака. Начинаем с&nbsp;осмотра покрытия: результат зависит от&nbsp;его состояния.',
        photo=('service-polish', '50% 50%'),
        steps=[('Осмотр и&nbsp;диагностика покрытия', 'Смотрим лак при&nbsp;ярком свете и&nbsp;решаем, какая полировка нужна.'), ('Подготовка поверхности', 'Мойка и&nbsp;очистка, чтобы грязь не&nbsp;попала под&nbsp;круг.'), ('Полировка', 'В&nbsp;один или несколько этапов, по&nbsp;состоянию лака.'), ('Контроль результата', 'Проверяем поверхность при&nbsp;правильном свете.')],
        read=['paint', 'headlights', 'drops'],
    ),
    'interior': dict(
        name='Уход за&nbsp;салоном', title='Уход за&nbsp;салоном', menu='Уход за салоном',
        meta='Уход за салоном в DEEPS: чистка и уход за кожей, тканью, пластиком и стёклами. Состав и стоимость после осмотра.',
        lead='Чистка и&nbsp;уход за&nbsp;материалами салона. Для кожи, ткани и&nbsp;пластика свои средства: универсальная химия им&nbsp;не&nbsp;подходит.',
        photo=('service-interior', '50% 50%'),
        incl=[
            ('seats', 'Кожа сидений', 'Мягкая очистка и&nbsp;уход, чтобы кожа не&nbsp;пересыхала и&nbsp;не&nbsp;трескалась.'),
            ('seats', 'Ткань и&nbsp;ковровое покрытие', 'Химчистка сидений, ковриков и&nbsp;пола.'),
            ('dash', 'Пластик и&nbsp;панель приборов', 'Очистка без&nbsp;жирного блеска и&nbsp;бликов на&nbsp;стекле.'),
            ('dash', 'Руль, селектор и&nbsp;кнопки', 'То, к&nbsp;чему прикасаются каждый день.'),
            ('glass', 'Стёкла изнутри', 'Налёт изнутри мешает видеть ночью и&nbsp;в&nbsp;дождь.'),
        ],
        steps=[('Осмотр салона', 'Смотрим материалы и&nbsp;загрязнения.'), ('Согласование состава', 'Говорим, что сделаем, до&nbsp;начала работ.'), ('Чистка и&nbsp;уход', 'Для каждого материала своё средство.'), ('Проверка результата', 'Вместе с&nbsp;вами при&nbsp;выдаче.')],
        read=['leather', 'wheel', 'night'],
    ),
    'complex': dict(
        name='Комплексный детейлинг', title='Комплексный детейлинг', menu='Комплексный детейлинг',
        meta='Комплексный детейлинг в DEEPS: мойка, уход за салоном и полировка за один визит. Состав и стоимость согласуем после осмотра.',
        lead='Полный уход за&nbsp;автомобилем в&nbsp;одном решении. Состав работ подбираем под&nbsp;состояние машины и&nbsp;согласуем до&nbsp;начала.',
        photo=('service-complex', '50% 62%'),
        incl=[
            ('body wheels arches glass', 'Комплексная мойка и&nbsp;очистка', 'Кузов, колёса, арки, проёмы и&nbsp;стёкла.', 'wash'),
            ('seats dash', 'Уход за&nbsp;салоном', 'Кожа, ткань, пластик и&nbsp;стёкла изнутри.', 'interior'),
            ('body lights', 'Полировка кузова', 'Блеск и&nbsp;мелкие дефекты лака, после осмотра покрытия.', 'polish'),
            ('plastic', 'Пластик и&nbsp;резина снаружи', 'Бамперы, пороги, молдинги и&nbsp;уплотнители.', ''),
        ],
        steps=[('Заявка и&nbsp;консультация', 'Расскажите о&nbsp;машине и&nbsp;задаче.'), ('Осмотр автомобиля', 'Смотрим кузов, салон и&nbsp;детали.'), ('Согласование состава и&nbsp;стоимости', 'До начала работ, без&nbsp;сюрпризов.'), ('Выполнение работ', 'По&nbsp;единому плану.'), ('Проверка результата и&nbsp;выдача', 'Показываем, что сделано.')],
        read=['trip', 'winter', 'leather'],
    ),
}
ARTICLES = {  # статьи журнала: заголовок и категория
    'rain': ('Дождь не&nbsp;моет машину', 'Уход'), 'drops': ('Почему вода собирается в&nbsp;капли', 'Детейлинг'),
    'winter': ('Как правильно ухаживать за&nbsp;автомобилем зимой', 'Уход'), 'paint': ('Из&nbsp;чего состоит краска автомобиля', 'Технологии'),
    'headlights': ('Почему мутнеют фары', 'Советы'), 'leather': ('Кожа в&nbsp;салоне: чем чистить и&nbsp;чего избегать', 'Уход'),
    'wheel': ('Руль, селектор, кнопки: что чистят реже всего', 'Советы'), 'night': ('Как подготовить машину к&nbsp;ночной дороге', 'Советы'),
    'trip': ('Готовим машину к&nbsp;дальней дороге', 'Советы'),
    'gauges': ('От&nbsp;стрелок к&nbsp;экранам: как менялась панель приборов', 'Технологии'),
    'silhouette': ('Силуэт: почему классику узнают с&nbsp;первого взгляда', 'Автокультура'),
    'van': ('Фургон, который стал символом путешествий', 'Автокультура'),
}

def buttons(k):
    return (f'<div class="sv-hero__actions">'
            f'<a class="button" href="contacts.html#request" data-book="{k}" data-book-mode="request"><span>Оставить заявку</span>{ARROW}</a>'
            f'<a class="button button--line" href="contacts.html#request" data-book="{k}" data-book-mode="consult">{CHAT}<span>Получить консультацию</span></a></div>')

def hero(k, s):
    pic, pos = s['photo']
    return f'''    <section class="sv-hero" aria-labelledby="sv-title">
      <div class="sv-hero__text">
        {crumbs(('Главная', './'), ('Услуги', 'services.html'), (s['name'], None))}
        <h1 class="sv-hero__title" id="sv-title">{s['title']}</h1>
        <p class="sv-hero__lead">{s['lead']}</p>
        {buttons(k)}
        <p class="sv-hero__price">Стоимость называем после осмотра или&nbsp;консультации: она зависит от&nbsp;состояния и&nbsp;размера автомобиля.</p>
      </div>
      <div class="sv-hero__frame" aria-hidden="true"><span class="sv-hero__photo"><img src="assets/{pic}.webp?v=3" width="1122" height="1402" alt="" fetchpriority="high" style="object-position:{pos}"></span><span class="sv-hero__beam"></span></div>
    </section>
'''

def includes(k, s, title='Что входит'):
    items = ''
    for row in s['incl']:
        zone, t, d = row[:3]
        link = row[3] if len(row) > 3 else ''
        more = f'<a class="sv-incl__more" href="services/{link}.html">Подробнее<span class="visually-hidden">: {t}</span>{ARROW}</a>' if link else ''
        items += f'<li class="sv-incl__item" data-zone="{zone}"><h3>{t}</h3><p>{d}</p>{more}</li>'
    return f'''    <section class="sv-incl" aria-labelledby="incl-title">
      <h2 class="sv-h2" id="incl-title">{title}</h2>
      <div class="sv-incl__stage">{scheme('Схема автомобиля: подсвечена зона, о которой идёт речь')}</div>
      <ol class="sv-incl__list" role="list">{items}</ol>
    </section>
'''

def steps(k, s):
    li = ''.join(f'<li class="sv-steps__step"><h3>{t}</h3><p>{d}</p></li>' for t, d in s['steps'])
    return f'''    <section class="sv-steps" aria-labelledby="steps-title" style="--n:{len(s['steps'])}">
      <h2 class="sv-h2" id="steps-title">Как проходит работа</h2>
      <ol class="sv-steps__list">{li}</ol>
      <span class="sv-steps__rail" aria-hidden="true"><span></span></span>
      <div class="sv-steps__go"><a class="button" href="contacts.html#request" data-book="{k}" data-book-mode="request"><span>Начать с&nbsp;заявки</span>{ARROW}</a><p>Перезвоним в&nbsp;рабочее время: ежедневно с&nbsp;08:00 до&nbsp;00:00.</p></div>
    </section>
'''

def polish_extra():
    can = ['Вернуть лаку блеск и&nbsp;глубину цвета', 'Убрать мелкие царапины и&nbsp;потёртости в&nbsp;верхнем слое лака', 'Освежить кузов после зимы или перед продажей']
    cant = ['Убрать царапины, которые прошли лак до&nbsp;грунта или металла', 'Пообещать одинаковый результат любой машине без&nbsp;осмотра', 'Полировать бесконечно: каждый раз снимается тонкий слой лака']
    ul = lambda xs: ''.join(f'<li>{x}</li>' for x in xs)
    return f'''    <section class="sv-gloss" aria-labelledby="gloss-title">
      <div class="sv-gloss__pic" aria-hidden="true"><img src="assets/journal-paint-in.webp?v=11" width="1600" height="900" alt="" loading="lazy"><span class="sv-gloss__shine"></span></div>
      <div class="sv-gloss__text">
        <h2 class="sv-h2" id="gloss-title">Чего ждать от&nbsp;полировки</h2>
        <div class="sv-gloss__cols">
          <div><h3>Поможет</h3><ul>{ul(can)}</ul></div>
          <div class="sv-gloss__no"><h3>Не&nbsp;поможет</h3><ul>{ul(cant)}</ul></div>
        </div>
      </div>
    </section>
    <section class="sv-kinds" aria-labelledby="kinds-title">
      <h2 class="sv-h2" id="kinds-title">Какая полировка нужна</h2>
      <p class="sv-kinds__note">Выбираем после осмотра. Можно прийти и&nbsp;спросить, не&nbsp;записываясь на&nbsp;работу.</p>
      <dl class="sv-kinds__list">
        <div><dt>Одноэтапная</dt><dd>Когда лак в&nbsp;хорошем состоянии: вернуть блеск и&nbsp;убрать лёгкую паутинку.</dd></div>
        <div><dt>Многоэтапная</dt><dd>Когда дефектов больше: несколько проходов от&nbsp;грубой коррекции к&nbsp;финишу.</dd></div>
      </dl>
    </section>
'''

def complex_extra():
    pts = ['Единый план работ вместо нескольких визитов', 'Задачи и&nbsp;стоимость согласуем до&nbsp;начала', 'Объём работ подбираем под&nbsp;состояние автомобиля', 'Внимательно относимся к&nbsp;деталям']
    return f'''    <section class="sv-why" aria-labelledby="why-title">
      <h2 class="sv-h2" id="why-title">Почему одним комплексом</h2>
      <ul>{''.join(f'<li>{p}</li>' for p in pts)}</ul>
    </section>
'''

def reading(s):
    # слайдер: сначала статьи по этой услуге, затем остальные статьи журнала
    order = s['read'] + [a for a in ARTICLES if a not in s['read']]
    li = ''.join(f'<li class="sv-read__item"><a href="journal/{a}.html" draggable="false"><span class="sv-read__pic"><img src="assets/journal-{a}.webp?v=13" width="1600" height="1000" alt="" loading="lazy" draggable="false"></span><small>{ARTICLES[a][1]}</small><span class="sv-read__name">{ARTICLES[a][0]}</span></a></li>' for a in order)
    return f'''    <section class="sv-read" aria-labelledby="read-title">
      <div class="sv-read__top">
        <h2 class="sv-h2" id="read-title">Почитать в&nbsp;журнале</h2>
        <div class="sv-read__nav" hidden>
          <p class="sv-read__count" aria-live="polite"></p>
          <button class="icon-button" type="button" data-move="-1" aria-label="Предыдущие статьи"><svg viewBox="0 0 24 24" aria-hidden="true"><path d="M14 7l-5 5 5 5"/></svg></button>
          <button class="icon-button" type="button" data-move="1" aria-label="Следующие статьи"><svg viewBox="0 0 24 24" aria-hidden="true"><path d="M10 7l5 5-5 5"/></svg></button>
        </div>
      </div>
      <div class="sv-read__view"><ul class="sv-read__track" role="list">{li}</ul></div>
    </section>
'''

def others(k):
    li = ''
    for o, s in SERVICES.items():
        if o == k: continue
        li += f'<li><a href="services/{o}.html"><span class="sv-more__shot"><span><img src="assets/menu-{o}.webp?v=3" width="1557" height="865" alt="" loading="lazy"></span></span><span class="sv-more__name">{s["title"]}</span>{ARROW}</a></li>'
    li += '<li class="is-soon"><span class="sv-more__shot"><span><img src="assets/menu-styling.webp?v=3" width="1557" height="865" alt="" loading="lazy"></span></span><span class="sv-more__name">Стайлинг <small>Скоро</small></span></li>'
    return f'''    <section class="sv-more" aria-labelledby="more-title">
      <h2 class="sv-h2" id="more-title">Другие услуги</h2>
      <ul>{li}</ul>
    </section>
'''

out = SITE / 'services'
out.mkdir(exist_ok=True)
for k, s in SERVICES.items():
    main = '<main>\n' + hero(k, s)
    if k == 'polish': main += polish_extra()
    else: main += includes(k, s, 'Что входит в&nbsp;комплекс' if k == 'complex' else 'Что входит')
    if k == 'complex': main += complex_extra()
    main += steps(k, s) + reading(s) + others(k)
    html = page(f'{s["menu"]} — DEEPS', s['meta'], main, [f'service-page.css?v={V}'], [f'service-page.js?v={V}'], 'page-service', ('services.html', 'true'), up='../')
    (out / f'{k}.html').write_text(html)

# ---------- Общая страница: все услуги сеткой разной ширины ----------
CARDS = [  # ключ, текст, снимок
    ('wash', 'Бережная очистка кузова и&nbsp;внимание к&nbsp;деталям.', 'service-wash'),
    ('polish', 'Начинаем с&nbsp;осмотра покрытия: результат зависит от&nbsp;состояния автомобиля.', 'service-polish'),
    ('interior', 'Чистка и&nbsp;уход за&nbsp;материалами салона.', 'service-interior'),
    ('complex', 'Мойка, полировка и&nbsp;уход за&nbsp;салоном за&nbsp;один визит. Состав согласуем заранее.', 'service-complex'),
]
SIZE = {'menu': (1557, 865), 'service': (1122, 1402), 'slide': (1800, 828)}
def pic(name, pos='center'):
    w, h = SIZE[name.split('-')[0]]
    return (f'<span class="svl__pic"><img src="assets/{name}.webp?v=3" width="{w}" height="{h}" alt="" loading="lazy" style="object-position:{pos}"></span>'
            '<span class="svl__beam" aria-hidden="true"></span>')
def card(k, text, name):
    return (f'<li class="svl__item"><a class="svl__card" href="services/{k}.html">{pic(name)}'
            f'<span class="svl__body"><h2 class="svl__name">{SERVICES[k]["name"]}</h2><span class="svl__text">{text}</span>'
            f'<span class="svl__more">Подробнее{ARROW}</span></span></a></li>')
grid = ''.join(card(*c) for c in CARDS)
grid += ('<li class="svl__item svl__item--soon"><div class="svl__card">' + pic('service-styling') +
         '<span class="svl__body"><h2 class="svl__name">Стайлинг <small>Скоро</small></h2><span class="svl__text">Индивидуальные решения для&nbsp;внешнего вида автомобиля.</span></span></div></li>')
grid += ('<li class="svl__item svl__item--own"><a class="svl__card" href="contacts.html#request" data-book="unsure" data-book-mode="request">' + pic('slide-atelier', '30% center') +
         '<span class="svl__body"><h2 class="svl__name">Под ваш запрос</h2><span class="svl__text">Не&nbsp;нашли нужное в&nbsp;списке? Опишите задачу, и&nbsp;мы обсудим индивидуальную работу для&nbsp;вашего автомобиля.</span>'
         f'<span class="svl__more">Обсудить задачу{ARROW}</span></span></a></li>')
listing = f"""<main>
    <section class="svl" aria-labelledby="svl-title">
      <div class="svl__head">
        {crumbs(('Главная', './'), ('Услуги', None))}
        <h1 class="svl__title" id="svl-title">Услуги</h1>
        <div class="svl__lead">
          <p>Уход за&nbsp;кузовом и&nbsp;салоном для&nbsp;автомобилей любых марок и&nbsp;классов. Работаем ежедневно с&nbsp;08:00 до&nbsp;00:00.</p>
          <p class="svl__price">Стоимость называем после осмотра или&nbsp;консультации.</p>
        </div>
      </div>
      <ul class="svl__grid" role="list">{grid}</ul>
      <div class="svl__ask">
        <p><strong>Не знаете, что выбрать?</strong> Расскажите о&nbsp;машине, и&nbsp;мы подскажем, с&nbsp;чего начать.</p>
        <a class="button button--line" href="contacts.html#request" data-book="unsure" data-book-mode="consult">{CHAT}<span>Получить консультацию</span></a>
      </div>
    </section>
"""
(SITE / 'services.html').write_text(page('Услуги — DEEPS', 'Услуги DEEPS: мойка, полировка кузова, уход за салоном и комплексный детейлинг. Стоимость после осмотра или консультации.', listing, [f'service-page.css?v={V}'], [], 'page-service page-services', ('services.html', 'page')))
print('Готово: страницы услуг', ', '.join(SERVICES), 'и общая страница services.html')
