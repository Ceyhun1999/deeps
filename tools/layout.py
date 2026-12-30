"""Общая рамка страниц: шапка, подвал и кнопка связи берутся из site/team.html, поэтому везде одинаковые."""
import re
from pathlib import Path

SITE = Path(__file__).resolve().parent.parent / 'site'
ARROW = '<svg class="arrow" viewBox="0 0 20 12" aria-hidden="true"><path d="M0 6h18M13 1l5 5-5 5"/></svg>'

def nb(t):  # короткие слова не остаются в конце строки
    for _ in range(2): t = re.sub(r'(?<![\w-])([А-Яа-яЁё]{1,2}) ', '\\1\u00a0', t)
    return t.replace('\u00a0', '&nbsp;')

src = (SITE / 'team.html').read_text()
head, foot = src[:src.index('<main>')], src[src.index('  </main>'):]
head = head.replace(' aria-current="page">Команда', '>Команда')

def page(title, desc, main, css, js=(), body='', current=None, up='', extra=''):
    """current: (адрес в меню, page или true); up: приставка к путям, '../' для папки или '/' для страницы 404"""
    h = head.replace('<title>Наша команда — DEEPS</title>', f'<title>{title}</title>')
    h = re.sub(r'(<meta name="description" content=")[^"]*', lambda m: m.group(1) + desc, h)
    h = re.sub(r'  <link rel="stylesheet" href="css/team\.css\?v=\d+">', lambda m: '\n'.join(f'  <link rel="stylesheet" href="css/{c}">' for c in css), h)
    h = h.replace('page-inner page-team', f'page-inner {body}'.strip()).replace('</head>', extra + '</head>', 1)
    if current: h = h.replace(f'class="nav__link" href="{current[0]}"', f'class="nav__link" href="{current[0]}" aria-current="{current[1]}"')
    f = re.sub(r'  <script src="js/team\.js\?v=\d+"></script>', lambda m: '\n'.join(f'  <script src="js/{x}"></script>' for x in js), foot)
    out = h + main + f
    return re.sub(r'((?:href|src|data-src|action)=")(\./|(?=(?:assets|css|js|journal|services)/|[\w-]+\.html))', lambda m: m.group(1) + up, out) if up else out

def crumbs(*items):
    li = ''.join(f'<li><a href="{u}">{t}</a></li>' if u else f'<li aria-current="page">{t}</li>' for t, u in items)
    return f'<nav class="crumbs" aria-label="Вы здесь"><ol>{li}</ol></nav>'
