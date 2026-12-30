// Слова в заголовках, которые не помещаются в ширину экрана или своего блока
(() => {
  const res = [];
  document.querySelectorAll('h1,h2,h3,[class*=title],[class*=name],.button,a.button').forEach((el) => {
    const r = el.getBoundingClientRect(); if (!r.width) return;
    const w = document.createTreeWalker(el, NodeFilter.SHOW_TEXT); let n;
    while ((n = w.nextNode())) {
      const re = /\S+/g; let m;
      while ((m = re.exec(n.textContent))) {
        const range = document.createRange(); range.setStart(n, m.index); range.setEnd(n, m.index + m[0].length);
        const b = range.getBoundingClientRect();
        if (b.width && (b.right > innerWidth - 8 || b.left < 8)) res.push(`${el.tagName}.${(el.className+'').split(' ')[0]} "${m[0]}" ${Math.round(b.left)}..${Math.round(b.right)}`);
      }
    }
  });
  return JSON.stringify([...new Set(res)]);
})()
