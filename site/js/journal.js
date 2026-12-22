// Журнал: замёрзшее стекло. Блок закреплён на экране, прокрутка греет нити, иней тает и открывает машину;
// дальше страница идёт, только когда стекло оттаяло. При прокрутке назад оно снова замерзает.
// Курсором или пальцем можно протопить своё окошко, потом оно снова затягивается.
// Без WebGL или скрипта остаётся обычное фото.
(() => {
  const root = document.querySelector('.journal');
  const canvas = root?.querySelector('canvas');
  const photo = root?.querySelector('.journal__img');
  const calm = matchMedia('(prefers-reduced-motion: reduce)');
  const gl = canvas?.getContext('webgl2', { antialias: false, alpha: false, powerPreference: 'low-power' });
  if (!gl) return;

  const TIME = 4200;                 // сколько тает иней, если GSAP не загрузился
  const DONE = 0.86;                 // доля закреплённой прокрутки, к которой стекло чистое; остаток, чтобы рассмотреть
  const GW = 64, GH = 36;            // сетка тепла от руки
  const heat = new Float32Array(GW * GH), bytes = new Uint8Array(GW * GH);

  const VERT = `#version 300 es
in vec2 p; void main() { gl_Position = vec4(p, 0., 1.); }`;
  const FRAG = `#version 300 es
precision highp float;
uniform sampler2D uPhoto, uIce, uHeat;
uniform vec2 uSize; uniform vec4 uRect; uniform float uMelt, uStep, uLeft, uDpr;
out vec4 o;

vec2 toPhoto(vec2 px) { return (px - uRect.xy) / uRect.zw; }
vec3 photo(vec2 uv, float lod) {
  vec2 e = smoothstep(vec2(0.), vec2(.05, .16), uv) * smoothstep(vec2(0.), vec2(.02, .16), 1. - uv);
  return textureLod(uPhoto, clamp(uv, 0., 1.), lod).rgb * e.x * e.y;
}
// в одном файле сверху иней, снизу капли
vec2 iceUv(vec2 px) {
  float k = max(uSize.x / 1600., uSize.y / 900.);
  return (px - uSize * .5) / (k * vec2(1600., 900.)) + .5;
}
float frost(vec2 uv) { uv = clamp(uv, .002, .998); return texture(uIce, vec2(uv.x, uv.y * .5)).r; }
float drop(vec2 uv) { uv = clamp(uv, .002, .998); return texture(uIce, vec2(uv.x, .5 + uv.y * .5)).r; }

void main() {
  vec2 px = vec2(gl_FragCoord.x, uSize.y * uDpr - gl_FragCoord.y) / uDpr;
  vec2 q = px / uSize, iu = iceUv(px), t = vec2(1. / 1600., 1. / 900.);
  float f = frost(iu);
  float big = textureLod(uIce, vec2(iu.x, clamp(iu.y, .03, .97) * .5), 5.).r;

  // когда тает эта точка: сначала у нитей, слева направо; у рамы лёд остаётся
  float wire = abs(fract(px.y / uStep) - .5) * uStep;       // px до ближайшей нити
  float far = wire / (uStep * .5);
  float side = min((1. - q.x) * uSize.x / uSize.y * 1.15, q.x * uLeft);
  float frame = min(side, min(q.y * .95 - .05, (1. - q.y) * .85));
  float when = .06 + .34 * far * far + .16 * q.x + (f - .35) * .34 + (big - .35) * 1.1 + 1.15 * (1. - smoothstep(.0, .34, frame));
  when -= step(2., uLeft) * .2 * (1. - smoothstep(.28, .52, q.x));   // за текстом лёд сходит раньше
  float warm = texture(uHeat, q).r;
  float m = uMelt * 1.02 + warm * 1.5 - when;
  float ice = 1. - smoothstep(-.02, .07, m);

  // талая вода преломляет кадр, у кромки льда сильнее
  vec2 g = vec2(drop(iu + vec2(t.x, 0.)) - drop(iu - vec2(t.x, 0.)), drop(iu + vec2(0., t.y)) - drop(iu - vec2(0., t.y)));
  float wet = (1. - smoothstep(.25, 1.1, m)) * .75 + .25;
  float d = drop(iu) * step(.35, wet + big);
  vec2 bend = g * 34. * wet;
  float rim = smoothstep(.0, .08, m) * (1. - smoothstep(.08, .24, m));
  vec2 uv = toPhoto(px + bend + rim * (f - .4) * 16.);
  vec3 clear = photo(uv, rim * 2.5);
  clear *= 1. - .25 * d * wet;
  clear += (max(0., -g.y - g.x) * .55 * wet + rim * .05) * (vec3(.25) + photo(toPhoto(px), 4.) * 2.);
  // нити обогрева: видны на стекле, пока греют, чуть светлее
  float line = 1. - smoothstep(.5, 1.3, wire);
  float on = smoothstep(0., .12, uMelt) * (1. - smoothstep(.8, 1., uMelt));
  clear = mix(clear, clear * .45 + .035 + on * .12, line * .8);

  // иней светится тем, что за ним
  vec2 pu = toPhoto(px + (f - .4) * 18.);
  vec3 back = photo(pu, 4.6) * .75 + photo(pu, 6.2) * .9;
  float edge = frost(iu + t * 1.2) - frost(iu - t * 1.2);
  float body = .12 + .88 * f;
  vec3 white = vec3(.86, .93, 1.) * (body * .40 + max(0., -edge) * .30) + back * (.35 + 1.1 * f);
  o = vec4(mix(clear, white, ice), 1.);
  o.rgb += (fract(sin(dot(gl_FragCoord.xy, vec2(12.9898, 78.233))) * 43758.5453) - .5) / 255.;
}`;

  const shader = (type, src) => {
    const s = gl.createShader(type);
    gl.shaderSource(s, src);
    gl.compileShader(s);
    return s;
  };
  let u = null, ready = false;
  function build(frost) {
    const p = gl.createProgram();
    gl.attachShader(p, shader(gl.VERTEX_SHADER, VERT));
    gl.attachShader(p, shader(gl.FRAGMENT_SHADER, FRAG));
    gl.bindAttribLocation(p, 0, 'p');
    gl.linkProgram(p);
    if (!gl.getProgramParameter(p, gl.LINK_STATUS)) { console.error(gl.getProgramInfoLog(p)); return; }
    gl.useProgram(p);
    u = (name) => gl.getUniformLocation(p, name);
    gl.bindBuffer(gl.ARRAY_BUFFER, gl.createBuffer());
    gl.bufferData(gl.ARRAY_BUFFER, new Float32Array([-1, -1, 3, -1, -1, 3]), gl.STATIC_DRAW);
    gl.enableVertexAttribArray(0);
    gl.vertexAttribPointer(0, 2, gl.FLOAT, false, 0, 0);
    [['uPhoto', photo], ['uIce', frost], ['uHeat', null]].forEach(([name, img], i) => {
      gl.activeTexture(gl.TEXTURE0 + i);
      gl.bindTexture(gl.TEXTURE_2D, gl.createTexture());
      for (const k of ['S', 'T']) gl.texParameteri(gl.TEXTURE_2D, gl[`TEXTURE_WRAP_${k}`], gl.CLAMP_TO_EDGE);
      gl.texParameteri(gl.TEXTURE_2D, gl.TEXTURE_MAG_FILTER, gl.LINEAR);
      gl.texParameteri(gl.TEXTURE_2D, gl.TEXTURE_MIN_FILTER, img ? gl.LINEAR_MIPMAP_LINEAR : gl.LINEAR);
      if (img) { gl.texImage2D(gl.TEXTURE_2D, 0, gl.RGBA8, gl.RGBA, gl.UNSIGNED_BYTE, img); gl.generateMipmap(gl.TEXTURE_2D); }
      gl.uniform1i(u(name), i);
    });
    gl.pixelStorei(gl.UNPACK_ALIGNMENT, 1);
    ready = true;
    measure();
    root.classList.add('is-iced');
  }

  let W = 0, H = 0;
  function measure() {
    if (!ready) return;
    const dpr = Math.min(devicePixelRatio || 1, matchMedia('(pointer: coarse)').matches ? 1.5 : 2);
    W = canvas.clientWidth; H = canvas.clientHeight;
    canvas.width = Math.round(W * dpr); canvas.height = Math.round(H * dpr);
    gl.viewport(0, 0, canvas.width, canvas.height);
    gl.uniform2f(u('uSize'), W, H);
    gl.uniform1f(u('uDpr'), dpr);
    // кадр стоит ровно там же, где запасная картинка
    gl.uniform4f(u('uRect'), photo.offsetLeft, photo.offsetTop - photo.offsetHeight / 2, photo.offsetWidth, photo.offsetHeight);
    gl.uniform1f(u('uStep'), H / (H > W ? 13 : 11));
    gl.uniform1f(u('uLeft'), H > W ? 1.6 : 5);
    draw();
  }

  const scrolled = !!(window.gsap && window.ScrollTrigger);
  let goal = 0, least = 0, moving = false;
  let melt = 0, start = 0, frame = 0, last = 0, seen = false, wet = false;
  const ease = (t) => t < 0.5 ? 2 * t * t : 1 - (2 - 2 * t) ** 2 / 2;
  function draw() {
    for (let i = 0; i < heat.length; i++) bytes[i] = heat[i] * 255;
    gl.activeTexture(gl.TEXTURE2);
    gl.texImage2D(gl.TEXTURE_2D, 0, gl.R8, GW, GH, 0, gl.RED, gl.UNSIGNED_BYTE, bytes);
    // при прокрутке во второй половине тает и лёд у рамы; без неё рамка из инея остаётся
    const rest = scrolled && !calm.matches ? Math.max(0, (melt - 0.5) / 0.5) ** 1.6 * 1.5 : 0;
    gl.uniform1f(u('uMelt'), melt + rest);
    gl.drawArrays(gl.TRIANGLES, 0, 3);
  }
  function tick(now) {
    const dt = Math.min(50, now - last);
    last = now;
    if (start) {
      const t = Math.min(1, (now - start) / TIME);
      melt = ease(t);
      if (t === 1) start = 0;
    }
    if (moving) {                     // лёд мягко догоняет прокрутку, но к концу закрепления обязан растаять
      melt += (goal - melt) * (1 - Math.exp(-dt / 130));
      if (Math.abs(goal - melt) < 0.0006) { melt = goal; moving = false; }
      melt = Math.max(melt, least);
    }
    if (wet) {                        // стекло снова затягивает
      let top = 0;
      const k = Math.exp(-dt / 2600);
      for (let i = 0; i < heat.length; i++) { heat[i] = heat[i] * k - dt * 0.00002; if (heat[i] < 0) heat[i] = 0; else if (heat[i] > top) top = heat[i]; }
      wet = top > 0;
    }
    draw();
    frame = seen && (start || wet || moving) ? requestAnimationFrame(tick) : 0;
  }
  const wake = () => { if (!frame && ready) { last = performance.now(); frame = requestAnimationFrame(tick); } };

  let begun = false;
  const begin = () => {
    if (begun || !seen || !ready) return;
    begun = true;
    if (calm.matches) { melt = 1; draw(); } else if (scrolled) wake(); else { start = performance.now(); wake(); }
  };
  if (scrolled) {
    gsap.registerPlugin(ScrollTrigger);
    gsap.matchMedia().add('(prefers-reduced-motion: no-preference)', () => {
      const follow = (st) => {
        goal = Math.min(1, st.progress / DONE);
        least = Math.max(0, (st.progress - 0.7) / (DONE - 0.7));
        least = Math.min(1, least);
        moving = true;
        wake();
      };
      ScrollTrigger.create({
        trigger: root, pin: true, end: () => `+=${innerHeight * 1.6}`, invalidateOnRefresh: true,
        start: () => (root.offsetHeight > innerHeight + 2 ? 'bottom bottom' : 'top top'), // высокий блок сначала показываем целиком
        onUpdate: follow, onRefresh: follow,
        onLeave: () => { melt = goal = 1; moving = false; if (ready) draw(); },
      });
      return () => { melt = goal = 1; moving = false; if (ready) draw(); };
    });
  }

  // иней грузится заранее, за экран до блока
  new IntersectionObserver((list, self) => {
    if (!list[0].isIntersecting) return;
    self.disconnect();
    const frost = new Image();
    frost.src = 'assets/frost.webp';
    photo.loading = 'eager';
    Promise.all([frost.decode(), photo.decode()]).then(() => { build(frost); begin(); }, () => {});
  }, { rootMargin: '150% 0px' }).observe(root);
  new IntersectionObserver(([e]) => {
    seen = e.isIntersecting;
    if (e.intersectionRatio >= 0.4) begin();
    if (seen && (start || wet || moving)) wake();
  }, { threshold: [0, 0.4] }).observe(root);

  // тепло руки
  let from = null;
  root.addEventListener('pointermove', (e) => {
    if (!ready || !begun || calm.matches) return;
    const r = canvas.getBoundingClientRect();
    const x = (e.clientX - r.left) / W * GW, y = (e.clientY - r.top) / H * GH;
    const [x0, y0] = from ?? [x, y], n = Math.max(1, Math.ceil(Math.hypot(x - x0, y - y0)));
    from = [x, y];
    const rx = 62 / W * GW, ry = 62 / H * GH;
    for (let s = 1; s <= n; s++) {
      const cx = x0 + (x - x0) * s / n, cy = y0 + (y - y0) * s / n;
      for (let j = Math.max(0, Math.floor(cy - ry * 2)); j < Math.min(GH, cy + ry * 2); j++) {
        for (let i = Math.max(0, Math.floor(cx - rx * 2)); i < Math.min(GW, cx + rx * 2); i++) {
          const d = ((i + 0.5 - cx) / rx) ** 2 + ((j + 0.5 - cy) / ry) ** 2;
          heat[j * GW + i] = Math.min(1, heat[j * GW + i] + Math.exp(-d * 1.4) * 0.28);
        }
      }
    }
    wet = true;
    wake();
  });
  root.addEventListener('pointerleave', () => { from = null; });
  canvas.addEventListener('webglcontextlost', () => { ready = false; cancelAnimationFrame(frame); root.classList.remove('is-iced'); });
  new ResizeObserver(measure).observe(canvas);
})();
