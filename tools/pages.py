#!/usr/bin/env python3
"""Собирает страницы клуба и магазина. Запуск из корня проекта: python3 tools/pages.py"""
from layout import ARROW, SITE, crumbs, nb, page

V = 8  # поднять после правки club.css/js и store.css/js
TG = '<svg class="brand" aria-hidden="true"><use href="#i-telegram"/></svg>'
DOWN = '<svg class="arrow arrow--down" viewBox="0 0 12 20" aria-hidden="true"><path d="M6 0v18M1 13l5 5 5-5"/></svg>'
MARK = '<img src="assets/deeps-wordmark.webp" width="1400" height="187" alt="DEEPS" translate="no">'

# ---------- Клуб ----------
CLUB_TG = '#club-telegram'  # ссылка на Telegram клуба
join = f'<a class="button" href="{CLUB_TG}">{TG}<span>Присоединиться в&nbsp;Telegram</span></a>'
def car(n, cls): return (f'<div class="meet__car {cls}"><img src="assets/club-{n}.webp?v={V}" width="950" height="1070" alt="">'
    f'<img class="meet__beam" src="assets/club-{n}-beam.webp?v={V}" width="665" height="749" alt=""></div>')
NOW = [('Общение', 'Владельцы разных машин в одном сообществе.'), ('Знания', 'Полезные советы и опыт профессионалов.'), ('Новости ателье', 'Что происходит в DEEPS, из первых рук.')]
SOON = [('Встречи и выезды', 'Объявим, когда подтвердим первые даты.'), ('Специальные предложения', 'Условия на услуги ателье для участников.'), ('Мерч', 'Фирменная одежда и аксессуары.')]
def rows(items, cls): return ''.join(f'<li class="perks__row {cls}"><i aria-hidden="true"></i><h3>{nb(t)}</h3><p>{nb(d)}</p></li>' for t, d in items)
(SITE / 'club.html').write_text(page('DEEPS CLUB — сообщество владельцев любых автомобилей', 'DEEPS CLUB: открытое бесплатное сообщество владельцев любых автомобилей в Telegram.', f'''<main>
    <section class="meet" aria-labelledby="meet-title">
      <div class="meet__scene" aria-hidden="true">
        <div class="meet__row">
          {car(2, 'meet__you')}
          {car(1, 'meet__car--1')}
          {car(4, 'meet__car--4')}
          {car(3, 'meet__car--3')}
          <span class="meet__slot"><i></i><i></i></span>
        </div>
      </div>
      <div class="meet__text">
        {crumbs(('Главная', './'), ('DEEPS CLUB', ''))}
        <div class="meet__words">
          <div class="meet__first">
            <h1 class="meet__title" id="meet-title">Сообщество единомышленников</h1>
            <p>Автомобили объединяют. DEEPS CLUB: место для&nbsp;тех, кто разделяет нашу любовь к&nbsp;автомобилям.</p>
          </div>
          <div class="meet__second">
            <h2 class="meet__title">Место есть для&nbsp;каждого</h2>
            <p>Любая марка, любой класс, любой год выпуска. Клуб открытый, участие бесплатное.</p>
          </div>
        </div>
        {join}
      </div>
    </section>

    <section class="perks" aria-label="Что даёт клуб">
      <div class="perks__group">
        <h2>С&nbsp;первого дня</h2>
        <ul>{rows(NOW, 'is-now')}</ul>
      </div>
      <div class="perks__group">
        <h2>Скоро</h2>
        <ul>{rows(SOON, 'is-soon')}</ul>
      </div>
    </section>
''', [f'club.css?v={V}'], [f'club-page.js?v={V}'], 'page-club', ('club.html', 'page')))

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
      <div class="base__mark" aria-hidden="true"><img src="assets/deeps-d.webp" width="720" height="320" alt="" loading="lazy"><div class="base__light"><img src="assets/deeps-d.webp" width="720" height="320" alt="" loading="lazy"></div><span class="base__lamp"></span></div>
    </section>
''', [f'store.css?v={V}'], [f'store.js?v={V}'], 'page-store', ('store.html', 'page')))
print('Готово: клуб и магазин')
