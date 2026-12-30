#!/usr/bin/env python3
"""Собирает site/journal.html и site/journal/*.html из tools/journal_texts.py.
Шапка, подвал и кнопка связи берутся из site/team.html, поэтому на всех страницах они одинаковые.
Запуск из корня проекта: python3 tools/journal.py"""
import json
import re
from journal_texts import ARTICLES
from layout import ARROW, SITE, crumbs, nb, page
from journal_common import COMMON, FAQ

CATS = ['Детейлинг', 'Уход', 'Технологии', 'Автокультура', 'Советы']
V = 13  # поднять после правки css/js/обложек журнала
SHARED_TEXT = True  # True: во всех статьях общий текст, страницы закрыты от индексации (иначе это дубли).
                    # False: у каждой статьи свой текст из journal_texts.py, страницы открыты поисковикам
SITE_URL = ''       # адрес сайта, например https://example.ru: включает canonical, картинку для соцсетей и разметку Article

# Фото внутри текста статьи: (файл в assets, ширина, высота, alt, подпись). Своё у каждой статьи, не повторяет обложки.
# Источники и лицензии: image-masters/journal-in/SOURCES.md (Unsplash License).
FIG = {
    'winter': ('journal-winter-in', 1600, 900, 'Снег на кузове и стёклах припаркованного автомобиля', 'Зимой кузову вредит не&nbsp;снег, а&nbsp;реагенты с&nbsp;дороги'),
    'gauges': ('journal-gauges-in', 1600, 900, 'Сенсорный экран мультимедиа на центральной панели автомобиля', 'Стрелки сменились экранами, но&nbsp;задача панели прежняя: показать главное с&nbsp;одного взгляда'),
    'van': ('journal-van-in', 1600, 900, 'Классический фургон у моря на закате', 'Фургон стал символом дороги, на&nbsp;которой некуда спешить'),
    'drops': ('journal-drops-in', 1600, 900, 'Капли на автомобильном стекле на фоне ночных огней', 'Капли нужно убирать сразу: высыхая, вода оставляет минеральный след'),
    'leather': ('journal-leather-in', 1600, 900, 'Ромбовидная строчка и фактура кожаного сиденья', 'Кожу чистят мягкой щёткой и&nbsp;средством для кожи, а&nbsp;не&nbsp;универсальной химией'),
    'headlights': ('journal-headlights-in', 1600, 900, 'Прозрачный рассеиватель и световые элементы современной фары', 'Пластик фар со&nbsp;временем мутнеет от&nbsp;солнца и&nbsp;мелких царапин'),
    'night': ('journal-night-in', 1600, 900, 'Автомобиль освещает фарами тёмную загородную дорогу', 'Перед ночной дорогой стоит проверить, чисты&nbsp;ли фары и&nbsp;стёкла'),
    'wheel': ('journal-wheel-in', 1600, 900, 'Переключатель режимов движения на руле крупным планом', 'Руль и&nbsp;кнопки трогают каждый день, а&nbsp;чистят реже всего'),
    'paint': ('journal-paint-in', 1600, 900, 'Световой блик на изгибе окрашенного кузова', 'Под прозрачным лаком лежат цветной слой, грунт и&nbsp;защита металла'),
    'silhouette': ('journal-silhouette-in', 1600, 900, 'Классический Ford Mustang в профиль у светлой стены', 'Силуэт узнают по&nbsp;пропорциям, а&nbsp;не&nbsp;по&nbsp;деталям'),
    'trip': ('journal-trip-in', 1600, 900, 'Автомобиль на обочине у пустой горной дороги', 'Машину к&nbsp;дальней дороге готовят заранее, а&nbsp;не&nbsp;накануне'),
    'rain': ('journal-rain-in', 1600, 900, 'Брызги из-под колёс автомобилей на мокрой трассе', 'Дождевая вода несёт пыль, поэтому после дождя машина часто грязнее, чем до&nbsp;него'),
}

def shot(slug, eager=False):
    return (f'<span class="frosted"><img src="assets/journal-{slug}.webp?v={V}" width="1600" height="1000" alt=""'
            + (' fetchpriority="high"' if eager else ' loading="lazy"') + '><span class="frosted__ice" aria-hidden="true"></span></span>')

def card(a):
    slug, cat, title, lead, _ = a
    return (f'        <li class="note" data-cat="{cat}"><a href="journal/{slug}.html">{shot(slug)}'
            f'<span class="note__cat">{cat}</span><h2 class="note__title">{nb(title)}</h2><p class="note__lead">{nb(lead)}</p></a></li>\n')

first = ARTICLES[0]
tabs = '<button type="button" aria-pressed="true" data-cat="">Все статьи</button>' + ''.join(
    f'<button type="button" aria-pressed="false" data-cat="{c}">{c}</button>' for c in CATS)
listing = f'''<main>
    <section class="cover" aria-labelledby="cover-title">
      <div class="cover__photo" aria-hidden="true">{shot(first[0], True)}</div>
      <div class="cover__head">
        {crumbs(('Главная', './'), ('Журнал', ''))}
        <h1 class="cover__title" id="cover-title">Журнал</h1>
        <p class="cover__lead">Полезные материалы, экспертные советы и&nbsp;вдохновение из&nbsp;мира автомобилей.</p>
      </div>
      <div class="cover__main">
        <h2>{nb(first[2])}</h2>
        <p>{nb(first[3])}</p>
        <a class="button" href="journal/{first[0]}.html"><span>Читать статью</span>{ARROW}</a>
      </div>
      <div class="cover__follow">
        <h2>Подписка на&nbsp;журнал</h2>
        <p>Новые статьи выходят в&nbsp;нашем Telegram.</p>
        <a class="button button--line" href="#telegram"><svg class="brand" aria-hidden="true"><use href="#i-telegram"/></svg><span>Подписаться в&nbsp;Telegram</span></a>
      </div>
    </section>

    <section class="notes" aria-label="Статьи">
      <div class="notes__tabs" role="group" aria-label="Категория" hidden>{tabs}</div>
      <p class="visually-hidden" role="status"></p>
      <ul class="notes__grid">
{''.join(map(card, ARTICLES))}      </ul>
    </section>
'''
(SITE / 'journal.html').write_text(page('Журнал — DEEPS', 'Журнал DEEPS: детейлинг, уход за автомобилем, технологии, автокультура и советы.', listing, [f'journal.css?v={V}'], [f'journal-page.js?v={V}'], 'page-journal', ('journal.html', 'page')))

def table(rows):
    head = ''.join(f'<th scope="col">{nb(c)}</th>' for c in rows[0])
    body = ''.join('<tr><th scope="row">' + nb(r[0]) + '</th>' + ''.join(f'<td data-label="{h}">{nb(c)}</td>' for h, c in zip(rows[0][1:], r[1:])) + '</tr>' for r in rows[1:])
    return f'<table><thead><tr>{head}</tr></thead><tbody>{body}</tbody></table>'

def block(b, slug):
    if isinstance(b, str): return f'<p>{nb(b)}</p>'
    if isinstance(b, list): return '<ul>' + ''.join(f'<li>{nb(x)}</li>' for x in b) + '</ul>'
    kind, x = b
    if kind == 'ol': return '<ol>' + ''.join(f'<li>{nb(t)}</li>' for t in x) + '</ol>'
    if kind == 'h3': return f'<h3>{nb(x)}</h3>'
    if kind == 'note': return f'<p class="read__note">{nb(x)}</p>'
    if kind == 'table': return table(x)
    fig = FIG.get(slug)  # у каждой статьи своё фото по теме; нет подходящего — фото в тексте нет
    if not fig: return ''
    pic, w, h, alt, cap = fig
    return f'<figure><img src="assets/{pic}.webp?v={V}" width="{w}" height="{h}" alt="{alt}" loading="lazy"><figcaption>{nb(cap)}</figcaption></figure>'

def seo(slug, title, lead, cat):
    """Метатеги статьи. Без адреса сайта относительные ссылки поисковикам и соцсетям не подходят, поэтому часть ждёт SITE_URL"""
    out = ['<meta property="og:type" content="article">', f'<meta property="og:title" content="{title}">', f'<meta property="og:description" content="{lead}">',
           '<meta property="og:locale" content="ru_RU">', '<meta property="og:site_name" content="DEEPS">', f'<meta property="article:section" content="{cat}">']
    if SHARED_TEXT: out.append('<meta name="robots" content="noindex, follow">')
    if SITE_URL:
        url, img = f'{SITE_URL}/journal/{slug}.html', f'{SITE_URL}/assets/journal-{slug}.webp'
        data = {'@context': 'https://schema.org', '@graph': [
            {'@type': 'Article', 'headline': title, 'description': lead, 'image': img, 'articleSection': cat, 'inLanguage': 'ru', 'mainEntityOfPage': url,
             'author': {'@type': 'Organization', 'name': 'DEEPS'}, 'publisher': {'@type': 'Organization', 'name': 'DEEPS'}},
            {'@type': 'BreadcrumbList', 'itemListElement': [{'@type': 'ListItem', 'position': n, 'name': t, 'item': u} for n, (t, u) in enumerate(
                (('Главная', SITE_URL + '/'), ('Журнал', SITE_URL + '/journal.html'), (title, url)), 1)]}]}
        out += [f'<link rel="canonical" href="{url}">', f'<meta property="og:url" content="{url}">', f'<meta property="og:image" content="{img}">',
                '<meta name="twitter:card" content="summary_large_image">', f'<script type="application/ld+json">{json.dumps(data, ensure_ascii=False)}</script>']
    return '  ' + '\n  '.join(out) + '\n'

(SITE / 'journal').mkdir(exist_ok=True)
for i, a in enumerate(ARTICLES):
    slug, cat, title, lead, own = a
    body = COMMON if SHARED_TEXT else own
    faq = FAQ if SHARED_TEXT else []
    order = ARTICLES[i + 1:] + ARTICLES[:i]
    more = ([x for x in order if x[1] == cat] + [x for x in order if x[1] != cat])[:3]
    text = ''.join(f'          <section id="s{n}">\n            <h2>{nb(h)}</h2>\n' + ''.join(f'            {block(b, slug)}\n' for b in bl) + '          </section>\n' for n, (h, bl) in enumerate(body, 1))
    if faq:
        text += '          <section id="faq">\n            <h2>Вопросы и&nbsp;ответы</h2>\n' + ''.join(f'            <details><summary>{nb(q)}</summary><p>{nb(t)}</p></details>\n' for q, t in faq) + '          </section>\n'
    toc = ''.join(f'<li><a href="#s{n}">{nb(h)}</a></li>' for n, (h, _) in enumerate(body, 1)) + ('<li><a href="#faq">Вопросы и&nbsp;ответы</a></li>' if faq else '')
    minutes = max(1, round(len(re.findall(r'[^\W\d_]+', re.sub(r'<[^>]+>|&nbsp;', ' ', text))) / 180))
    side = ''.join(f'<li><a href="journal/{x[0]}.html">{shot(x[0])}<span class="note__cat">{x[1]}</span><b>{nb(x[2])}</b></a></li>' for x in more)
    main = f'''<main>
    <article class="read">
      <header class="read__head">
        <div>
          {crumbs(('Главная', './'), ('Журнал', 'journal.html'), (nb(title), ''))}
          <h1 class="read__title">{nb(title)}</h1>
          <p class="read__lead">{nb(lead)}</p>
          <p class="read__meta">{cat}<span>{minutes}&nbsp;мин чтения</span></p>
        </div>
        <div class="read__cover">{shot(slug, True)}</div>
      </header>
      <div class="read__body">
        <details class="read__toc" open>
          <summary>В&nbsp;статье</summary>
          <nav aria-label="Содержание статьи"><ol>{toc}</ol></nav>
        </details>
        <div class="read__text">
{text}        </div>
        <aside class="read__side" aria-labelledby="more-title">
          <h2 id="more-title">Похожие статьи</h2>
          <ul>{side}</ul>
          <div class="read__follow">
            <p>Новые статьи выходят в&nbsp;нашем Telegram.</p>
            <a class="button button--line" href="#telegram"><svg class="brand" aria-hidden="true"><use href="#i-telegram"/></svg><span>Подписаться</span></a>
          </div>
        </aside>
      </div>
    </article>
'''
    (SITE / 'journal' / f'{slug}.html').write_text(page(f'{title} — Журнал DEEPS', lead, main, [f'journal.css?v={V}'], [f'journal-page.js?v={V}'], 'page-journal', ('journal.html', 'true'), '../', seo(slug, title, lead, cat)))
print('Готово: список и', len(ARTICLES), 'статей;', 'общий текст, закрыты от индексации' if SHARED_TEXT else 'свои тексты, открыты поисковикам')
