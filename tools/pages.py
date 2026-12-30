#!/usr/bin/env python3
"""Собирает страницы клуба и магазина. Запуск из корня проекта: python3 tools/pages.py"""
from layout import ARROW, SITE, crumbs, nb, page

V = 28  # поднять после правки club.css/js и store.css/js
TG = '<svg class="brand" aria-hidden="true"><use href="#i-telegram"/></svg>'
DOWN = '<svg class="arrow arrow--down" viewBox="0 0 12 20" aria-hidden="true"><path d="M6 0v18M1 13l5 5 5-5"/></svg>'
MARK = '<img src="assets/deeps-wordmark.webp?v=2" width="1400" height="187" alt="DEEPS" translate="no">'

# ---------- Клуб ----------
CLUB_TG = '#club-telegram'  # ссылка на Telegram клуба
join = f'<a class="button" href="{CLUB_TG}">{TG}<span>Присоединиться в&nbsp;Telegram</span></a>'
# линейные значки 32×32 той же толщины, что стрелки сайта
ICON = {
    'people': '<circle cx="11" cy="11" r="4.5"/><circle cx="22.5" cy="12.5" r="3.5"/><path d="M3 26c.6-5 3.8-8 8-8s7.4 3 8 8M19.5 19.6c.9-.4 1.9-.6 3-.6 3.4 0 5.9 2.4 6.5 6.5"/>',
    'tool': '<path d="M19.5 4.5a6.5 6.5 0 0 0-6 8.9L4.6 22.3a2.6 2.6 0 0 0 3.7 3.7l8.9-8.9a6.5 6.5 0 0 0 8.6-7.9l-4 4-3.6-.9-.9-3.6 4-4a6.5 6.5 0 0 0-1.8-.2z"/>',
    'news': '<path d="M4 13v6h4l9 6V7l-9 6H4zM22 11.5a6 6 0 0 1 0 9M25.5 8a11 11 0 0 1 0 16"/>',
    'route': '<circle cx="7" cy="24" r="3"/><path d="M10 24h9a4.5 4.5 0 0 0 0-9h-6a4.5 4.5 0 0 1 0-9h7"/><path d="M24 3v10M24 3.5h5l-1.4 2.2L29 8h-5"/>',
    'tag': '<path d="M4 6v9.6L16.4 28 28 16.4 15.6 4H6a2 2 0 0 0-2 2z"/><circle cx="10" cy="10" r="1.8"/><path d="M13.5 21l7.5-7.5"/>',
    'shirt': '<path d="M11.5 4 4 8.5l3 6 3-1.5V28h12V13l3 1.5 3-6L20.5 4a4.5 4.5 0 0 1-9 0z"/>',
}
PERKS = [
    ('people', 'Сообщество', 'Владельцы разных машин в&nbsp;одном чате.', 1),
    ('tool', 'Экспертность', 'Советы мастеров ателье по&nbsp;уходу и&nbsp;деталям.', 1),
    ('news', 'Новости ателье', 'Что происходит в&nbsp;DEEPS, из&nbsp;первых рук.', 1),
    ('route', 'Встречи и&nbsp;выезды', 'Объявим, когда подтвердим даты.', 0),
    ('tag', 'Условия для&nbsp;участников', 'Предложения на&nbsp;услуги ателье.', 0),
    ('shirt', 'Мерч', 'Одежда и&nbsp;аксессуары клуба.', 0),
]
def perk(k, t, d, now): return f'<li class="perk{" is-now" if now else ""}"><svg viewBox="0 0 32 32" aria-hidden="true">{ICON[k]}</svg><h3>{t}</h3><p>{d}</p></li>'
perks_now = ''.join(perk(*x) for x in PERKS if x[3])
perks_soon = ''.join(perk(*x) for x in PERKS if not x[3])
SLIDES = [
    ('club-meet.webp', 1600, 790, 'Автомобильные встречи', 'Соберёмся вживую, как только подтвердим первую дату. Анонс придёт в&nbsp;Telegram.', '50% 60%'),
    ('club-trip.webp', 1600, 1068, 'Выезды за&nbsp;город', 'Маршруты для&nbsp;участников клуба. Даты и&nbsp;места объявим заранее.', '40% 62%'),
    ('store-apparel.webp', 1000, 1000, 'Мерч DEEPS CLUB', 'Одежда и&nbsp;аксессуары клуба. Участники увидят их&nbsp;первыми.', '50% 45%'),
]
def slide(i, f, w, h, t, d, pos):
    return (f'          <li class="soon__card{" is-current" if i == 0 else ""}" aria-roledescription="слайд" aria-label="{i + 1} из {len(SLIDES)}">\n'
            f'            <div class="soon__pic"><img src="assets/{f}?v={V}" width="{w}" height="{h}" alt="" loading="lazy" style="object-position:{pos}"></div>\n'
            f'            <h3>{t}</h3><p>{d}</p>\n'
            f'          </li>\n')
slides = ''.join(slide(i, *x) for i, x in enumerate(SLIDES))
CLUB = f'''<main>
    <section class="meet" aria-labelledby="meet-title">
      <div class="meet__photo" aria-hidden="true">
        <img src="assets/club-hero.webp?v={V}" width="2400" height="1279" alt="" fetchpriority="high">
        <img class="meet__lights" src="assets/club-hero-lights.webp?v={V}" width="2400" height="1279" alt="">
      </div>
      {crumbs(('Главная', './'), ('DEEPS CLUB', ''))}
      <h1 class="meet__title" id="meet-title">Сообщество единомышленников</h1>
      <div class="meet__text">
        <p>DEEPS CLUB&nbsp;— открытый клуб для&nbsp;владельцев любых автомобилей. Участие бесплатное, всё начинается в&nbsp;Telegram.</p>
        {join}
      </div>
    </section>

    <section class="perks" aria-labelledby="perks-title">
      <h2 class="perks__title" id="perks-title">Что даёт клуб</h2>
      <div class="perks__group">
        <p class="perks__when">С&nbsp;первого дня</p>
        <ul>{perks_now}</ul>
      </div>
      <div class="perks__group perks__group--soon">
        <p class="perks__when">Скоро</p>
        <ul>{perks_soon}</ul>
      </div>
    </section>

    <section class="soon" aria-labelledby="soon-title">
      <div class="soon__head">
        <h2 class="soon__title" id="soon-title">Что готовим</h2>
        <div class="soon__nav">
          <p class="soon__count"><span class="soon__now">1</span>&nbsp;/&nbsp;{len(SLIDES)}</p>
          <button class="icon-button" type="button" data-move="-1" aria-label="Предыдущий слайд"><svg viewBox="0 0 24 24" aria-hidden="true"><path d="M14 7l-5 5 5 5"/></svg></button>
          <button class="icon-button" type="button" data-move="1" aria-label="Следующий слайд"><svg viewBox="0 0 24 24" aria-hidden="true"><path d="M10 7l5 5-5 5"/></svg></button>
        </div>
      </div>
      <div class="soon__view" aria-roledescription="карусель" aria-label="Что готовим в клубе">
        <ul class="soon__track">
{slides}        </ul>
      </div>
    </section>
'''
(SITE / 'club.html').write_text(page('DEEPS CLUB — сообщество владельцев любых автомобилей', 'DEEPS CLUB: открытое бесплатное сообщество владельцев любых автомобилей в Telegram.', CLUB, [f'club.css?v={V}'], [f'club-page.js?v={V}'], 'page-club', ('club.html', 'page')))

# ---------- Магазин: презентация, без цен, корзины и покупки ----------
BAYS = [('apparel', 'Apparel', 'Одежда и аксессуары'), ('care', 'Care', 'Средства для ухода'), ('accessories', 'Accessories', 'Стильные детали'), ('components', 'Components', 'Компоненты и решения'), ('collection', 'Collection', 'Лимитированные серии')]
bays = ''.join(f'''        <li class="bay">
          <button class="bay__box" type="button" aria-pressed="false" aria-label="Заглянуть: {nb(d)}">
            <span class="bay__in"><img src="assets/store-{k}.webp?v={V}" width="1000" height="1000" alt=""></span>
            <span class="bay__door"><span></span></span>
          </button>
          <span class="bay__spill" aria-hidden="true"></span>
          <h2 translate="no">{t}</h2>
          <p>{nb(d)}</p>
        </li>
''' for k, t, d in BAYS)
(SITE / 'store.html').write_text(page('DEEPS STORE — скоро', 'Магазин DEEPS скоро откроется: одежда, средства для ухода, аксессуары, компоненты и лимитированные серии.', f'''<main>
    <section class="shop" aria-labelledby="shop-title">
      <div class="shop__head">
        <div>
          {crumbs(('Главная', './'), ('Магазин', ''))}
          <h1 class="shop__title" id="shop-title">{MARK} <span translate="no">Store</span></h1>
        </div>
        <div class="shop__soon">
          <p class="shop__when">Скоро</p>
          <p>Мы&nbsp;готовим пространство, в&nbsp;котором соберём фирменные продукты, аксессуары и&nbsp;решения DEEPS. А&nbsp;пока можно заглянуть.</p>
        </div>
      </div>
      <ul class="shop__bays">
{bays}      </ul>
    </section>

    <section class="base" aria-labelledby="base-title">
      <div class="base__text">
        <h2 class="base__title" id="base-title">Начинаем с&nbsp;фундамента</h2>
        <p>В&nbsp;будущем здесь появятся фирменные товары, продукты для&nbsp;ухода и&nbsp;собственные разработки DEEPS.</p>
        <a class="button" href="#telegram">{TG}<span>Следить за&nbsp;обновлениями</span></a>
      </div>
      <div class="base__mark" aria-hidden="true"><img src="assets/deeps-d.webp?v=2" width="720" height="320" alt="" loading="lazy"><div class="base__light"><img src="assets/deeps-d.webp?v=2" width="720" height="320" alt="" loading="lazy"></div><span class="base__lamp"></span></div>
    </section>
''', [f'store.css?v={V}'], [f'store.js?v={V}'], 'page-store', ('store.html', 'page')))
print('Готово: клуб и магазин')
