// Аудит мобильной версии: вставляется в страницу через agent-browser eval. Возвращает JSON с проблемами.
(async () => {
  const W = innerWidth, out = { url: location.pathname, w: W, scrollW: document.documentElement.scrollWidth, wide: [], small: [], tiny: [], inputs: [] };
  // докрутить страницу, чтобы ленивое подгрузилось
  for (let y = 0; y < document.documentElement.scrollHeight; y += innerHeight) { scrollTo(0, y); await new Promise(r => setTimeout(r, 60)); }
  scrollTo(0, 0);
  const vis = (el) => { const s = getComputedStyle(el); if (s.visibility === 'hidden' || s.display === 'none' || +s.opacity === 0) return false; const r = el.getBoundingClientRect(); return r.width > 0 && r.height > 0; };
  const name = (el) => (el.tagName.toLowerCase() + (el.className && typeof el.className === 'string' ? '.' + el.className.trim().split(/\s+/).slice(0, 2).join('.') : '') + ' "' + (el.textContent || el.getAttribute('aria-label') || '').trim().replace(/\s+/g, ' ').slice(0, 30) + '"');
  // элементы шире экрана (без тех, что внутри overflow:hidden/clip)
  const clipped = (el) => { for (let p = el.parentElement; p && p !== document.body; p = p.parentElement) { const s = getComputedStyle(p); if (/hidden|clip|auto|scroll/.test(s.overflowX)) return true; } return false; };
  document.querySelectorAll('body *').forEach((el) => {
    if (!vis(el)) return;
    const r = el.getBoundingClientRect();
    if ((r.right > W + 1 || r.left < -1) && !clipped(el) && getComputedStyle(el).position !== 'fixed') out.wide.push(name(el) + ' ' + Math.round(r.left) + '..' + Math.round(r.right));
  });
  // маленькие цели нажатия
  document.querySelectorAll('a, button, input, select, textarea, [role=button], summary, label[for]').forEach((el) => {
    if (!vis(el)) return;
    const r = el.getBoundingClientRect();
    if (r.width < 40 || r.height < 40) {
      // внутри текста ссылки допустимы
      if (el.tagName === 'A' && el.closest('p, li') && r.height >= 18 && !el.closest('nav, footer')) return;
      out.small.push(name(el) + ' ' + Math.round(r.width) + 'x' + Math.round(r.height));
    }
  });
  // мелкий текст
  const seen = new Set();
  document.querySelectorAll('body *').forEach((el) => {
    if (!vis(el) || ![...el.childNodes].some(n => n.nodeType === 3 && n.textContent.trim())) return;
    const fs = parseFloat(getComputedStyle(el).fontSize);
    if (fs < 12) { const k = name(el); if (!seen.has(k)) { seen.add(k); out.tiny.push(k + ' ' + fs + 'px'); } }
  });
  // поля с шрифтом меньше 16px (iOS увеличивает страницу при фокусе)
  document.querySelectorAll('input, select, textarea').forEach((el) => { if (vis(el) && parseFloat(getComputedStyle(el).fontSize) < 16) out.inputs.push(name(el) + ' ' + getComputedStyle(el).fontSize); });
  for (const k of ['wide', 'small', 'tiny']) out[k] = out[k].slice(0, 25);
  return JSON.stringify(out);
})()
