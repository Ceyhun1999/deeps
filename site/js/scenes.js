// Живые сцены первого экрана. Кадр рисует WebGL прямо из фотографии слайда:
// ателье включает фары, мойка поливает кузов, полировальная машинка снимает матовость, в проектах загорается студия.
// Если WebGL недоступен или включено «Меньше движения», остаются обычные картинки.
(() => {
  const hero = document.querySelector('.hero');
  const media = hero.querySelector('.hero__media');
  const slides = [...hero.querySelectorAll('.hero__slide')];
  const FADE = 0.7;       // смена слайда, с
  // Сколько идёт каждая сцена до следующего слайда, с. Движение внутри всех четырёх рассчитано на это время
  const LENGTH = 7.5;
  const DROPS = 340;

  const VERT = `#version 300 es
  out vec2 v;
  void main(){ v = vec2(gl_VertexID & 1, gl_VertexID >> 1) * 2.; gl_Position = vec4(v * 2. - 1., 0, 1); v.y = 1. - v.y; }`;

  const FRAG = `#version 300 es
  precision highp float;
  in vec2 v; out vec4 o;
  uniform sampler2D u0, u1, u2, u3, u4;
  uniform vec4 map;                 // видимая часть кадра: смещение и размер
  uniform ivec2 id; uniform vec2 time; uniform float fade;
  const vec2 A = vec2(1800. / 828., 1);

  float hash(vec2 p){ p = fract(p * vec2(123.34, 456.21)); p += dot(p, p + 45.32); return fract(p.x * p.y); }
  float noise(vec2 p){
    vec2 i = floor(p), f = fract(p); f *= f * (3. - 2. * f);
    return mix(mix(hash(i), hash(i + vec2(1, 0)), f.x), mix(hash(i + vec2(0, 1)), hash(i + 1.), f.x), f.y);
  }
  float lum(vec3 c){ return dot(c, vec3(.3, .59, .11)); }
  float box(vec2 p, vec2 a, vec2 b, float s){
    vec2 m = smoothstep(a - s, a + s, p) * (1. - smoothstep(b - s, b + s, p)); return m.x * m.y;
  }
  float spot(vec2 p, vec2 c, vec2 r){ vec2 d = (p - c) / r; return exp(-dot(d, d)); }
  float line(float x, vec2 k[7]){
    float y = k[0].y;
    for (int i = 0; i < 6; i++) y = mix(y, k[i + 1].y, clamp((x - k[i].x) / (k[i + 1].x - k[i].x), 0., 1.));
    return y;
  }

  // Силуэт машины по верхнему контуру: свет не должен ложиться на стену
  const vec2 FRONT[7] = vec2[7](vec2(.367, .663), vec2(.429, .542), vec2(.496, .496), vec2(.588, .382), vec2(.729, .364), vec2(.834, .448), vec2(.916, .541));
  const vec2 REAR[7] = vec2[7](vec2(.386, .635), vec2(.464, .557), vec2(.558, .414), vec2(.682, .396), vec2(.765, .425), vec2(.843, .519), vec2(.914, .552));
  const vec2 HOOD[7] = vec2[7](vec2(.395, .773), vec2(.465, .636), vec2(.562, .539), vec2(.669, .479), vec2(.793, .454), vec2(.896, .464), vec2(1., .477));
  const vec2 LIP[7] = vec2[7](vec2(.47, .862), vec2(.511, .891), vec2(.574, .93), vec2(.648, .967), vec2(.704, .98), vec2(.815, .99), vec2(1., .996)); // передняя кромка капота

  float body(vec2 p, vec2 k[7]){
    float top = line(p.x, k);
    return smoothstep(top, top + .025, p.y) * (1. - smoothstep(.78, .85, p.y)) * smoothstep(.365, .38, p.x) * (1. - smoothstep(.905, .92, p.x));
  }
  // Световая панель проезжает над кузовом
  vec3 glide(vec3 c, vec2 p, float m, float t, float from, float to, float every, float dur){
    float k = clamp(mod(t, every) / dur, 0., 1.) * step(0., t);
    float b = mix(from, to, k * k * (3. - 2. * k));
    float d = (p.x + .3 * (p.y - .5) - b) / .06;
    float g = exp(-d * d) * m;
    return c + c * g * 2.4 + g * vec3(.030, .032, .035);
  }
  vec2 wet(vec2 p, float t){   // рябь в отражениях на мокром полу
    float f = max(smoothstep(.87, .93, p.y), smoothstep(.7, .78, p.y) * (1. - smoothstep(.35, .38, p.x)));
    return p + f * vec2(.0022, .003) * (noise(vec2(p.x * 26., p.y * 90. - t * 1.5)) - .5) * 2.;
  }

  vec3 atelier(vec2 p, float t){
    vec3 c = texture(u0, wet(p, t)).rgb;
    float a = smoothstep(.55, .6, t) * (1. - smoothstep(.64, .7, t)) * .7 + smoothstep(.95, 1.25, t);
    float run = clamp((t - .95) / .75, 0., 1.);
    float left = box(p, vec2(.376, .59), vec2(.42, .685), .005), right = box(vec2(p.x, p.y + .24 * (p.x - .556)), vec2(.556, .613), vec2(.684, .682), .005); // правая фара наклонена
    float open = left * smoothstep(0., .012, mix(-.01, .06, run) - (.42 - p.x)) + right * smoothstep(0., .02, mix(-.01, .14, run) - (p.x - .556));
    float lit = t < .9 ? a : a * open;
    float lamp = (left + right) * smoothstep(.1, .45, lum(c));
    c *= mix(1., .1 + lit * 1.35, lamp);
    float fog = box(p, vec2(.372, .775), vec2(.388, .81), .003) + box(p, vec2(.603, .79), vec2(.632, .826), .004);   // противотуманки следом
    c *= mix(1., .15 + 1.15 * smoothstep(1.5, 1.8, t), fog * smoothstep(.1, .4, lum(c)));
    float pool = spot(p, vec2(.4, .93), vec2(.03, .06)) + spot(p, vec2(.53, .95), vec2(.04, .05));
    c *= mix(1., .2 + a * 1.3, min(pool * 1.4, 1.));
    c += vec3(.86, .93, 1.) * a * (.26 * spot(p, vec2(.397, .635), vec2(.032, .055)) + .3 * spot(p, vec2(.621, .633), vec2(.055, .06))
       + .07 * spot(p, vec2(.5, .68), vec2(.2, .22)));
    float car = body(p, FRONT) * (1. - .8 * (left + right)) * (1. - smoothstep(.885, .905, p.x) * smoothstep(.6, .68, p.y));
    return glide(c, p, car, t - 2.1, .3, 1.25, 11., 5.);
  }

  // scene-maps.webp: четыре кадра друг под другом
  // 0 капот без машинки, 1 маска машинки с рукой, 2 вода отдельно, 3 та же машина сухой
  vec3 sheet(float n, vec2 p){ return texture(u4, vec2(p.x, (n + clamp(p.y, .002, .998)) / 4.)).rgb; }
  float clouds(vec2 p){ return noise(p) * .55 + noise(p * 2.1 + 7.) * .3 + noise(p * 4.3 + 3.) * .15; }

  const vec2 NOZZLE = vec2(.387, .412), HIT = vec2(.49, .554);
  vec2 rings(vec2 p, float t){            // круги от капель, упавших на мокрый пол
    vec2 q = p * vec2(26., 44.), cell = floor(q), sum = vec2(0);
    for (int y = -1; y < 2; y++) for (int x = -1; x < 2; x++){
      vec2 c = cell + vec2(x, y); float h = hash(c), k = t * (.5 + .4 * h) + h * 9., n = floor(k), f = fract(k);
      vec2 d = q - c - .25 - .5 * vec2(hash(c + n), hash(c - n)); float r = length(d);
      sum += d / max(r, .05) * sin((r - f * 1.1) * 22.) * smoothstep(.22, 0., abs(r - f * 1.1)) * (1. - f) * (1. - f);
    }
    return sum;
  }
  vec3 wash(vec2 p, float t){
    float ground = smoothstep(.84, .9, p.y);
    vec2 g = p + ground * smoothstep(1.5, 3., t) * rings(p, t) * vec2(.0011, .0022);
    vec3 dry = sheet(3., g), c = texture(u1, g).rgb;

    // струя: рука чуть ведёт форсунку, вода внутри идёт тонкими волокнами
    vec2 sway = vec2(.0012 * sin(t * 1.3), .0022 * sin(t * .9 + 1.)) * (1. - smoothstep(.02, .22, length((p - NOZZLE) * A)));
    vec2 q = (p - sway - NOZZLE) * A, n = normalize((HIT - NOZZLE) * A);
    float s = dot(q, n), r = dot(q, vec2(-n.y, n.x)), w = .010 + .2 * max(s, 0.);
    float jet = (1. - smoothstep(w * .7, w * 1.35, abs(r))) * smoothstep(-.004, .004, s) * (1. - smoothstep(.14, .27, s));
    float gun = box(p, vec2(.36, .365), vec2(.388, .42), .004);
    float fibre = noise(vec2(s * 16. - t * 23., r / w * 4.)) * .5 + noise(vec2(s * 34. - t * 41., r / w * 9. + s * 20.)) * .5;
    float press = .95 + .05 * sin(t * 7.) * sin(t * 4.3);

    // мокнет не пятном, а каплями: ближе к струе раньше, ниже по кузову вслед за стоком
    vec2 far = (p - HIT) * A; far.y *= far.y > 0. ? .8 : 1.5;
    float grain = noise(p * A * 150.) * .5 + noise(p * A * 61.) * .3 + noise(p * A * 17.) * .2;
    float d = length(far), start = .75 + d * 4.6 + (grain - .5) * 3.2 * smoothstep(.02, .3, d);
    float m = mix(smoothstep(0., .7, t - start), smoothstep(1.8, 5.6, t - abs(p.x - .55) * 2.5), smoothstep(.82, .88, p.y));

    // вода скользит по наклону: капот и стекло к носу машины, борт вниз
    float front = (1. - smoothstep(.68, .74, p.x)) * (1. - smoothstep(.57, .63, p.y));
    vec2 down = mix(vec2(0., 1.), vec2(-.2, .75), front);
    float k = t * mix(.55, .9, front) + noise(p * A * 9.) * 2., a = fract(k), b = fract(k + .5), reach = mix(.018, .013, front);
    float still = 1. - smoothstep(.83, .87, p.y);
    float fixedWater = sheet(2., p).r;
    float flow = mix(sheet(2., p - down * (a - .5) * reach).r, sheet(2., p - down * (b - .5) * reach).r, abs(a * 2. - 1.));
    c += (flow - fixedWater) * still * (1. - jet) * (1. - gun);
    c = mix(dry, max(c, 0.), m * (1. - jet) * (1. - gun));

    vec3 stream = texture(u1, p - sway).rgb;
    float open = smoothstep(0., .03, (t - .35) * 2.2 - s);
    c = mix(c, mix(c, stream * press * (.78 + .44 * fibre), open), jet);
    c = mix(c, stream, gun * smoothstep(0., .3, t));

    // водяная пыль поднимается от капота и уходит вбок
    vec2 air = p * A * 7. - vec2(t * .55, -t * .32);
    float mist = smoothstep(.35, .85, clouds(air + clouds(air * .7 + t * .2) * 1.4));
    float plume = spot(p, HIT + vec2(.015, -.045), vec2(.07, .075)) + .45 * spot(p, HIT + vec2(.07, -.12), vec2(.11, .11));
    return c + vec3(.78, .85, .9) * mist * plume * .26 * smoothstep(.7, 2.2, t);
  }

  const vec2 PAD = vec2(.69, .795);
  const float TURN = .8976, REACH = .1;          // один проход туда и обратно за 7 с
  vec3 polish(vec2 p, float t){
    float w = max(t - .5, 0.) * TURN;
    vec2 hand = vec2(noise(vec2(t * 2.3, 1.)), noise(vec2(t * 2.1, 8.))) - .5;      // живая рука
    vec2 move = vec2(-REACH * (.5 - .5 * cos(w)), .009 * sin(w) + .006 * (.5 - .5 * cos(w))) + hand * vec2(.0016, .0022) * min(t, 1.);
    float swept = w < 3.1416 ? REACH * (.5 - .5 * cos(w)) : REACH;

    vec3 c = sheet(0., p);
    // налёт пасты и мелкие царапины остаются только там, где круг ещё не прошёл
    vec2 e = (p - vec2(.605, .78)) / vec2(.115, .1);
    float haze = (1. - smoothstep(.35, 1., length(e) + (clouds(p * A * 13.) - .5) * .5))
      * smoothstep(0., .03, p.y - line(p.x, HOOD)) * (1. - smoothstep(-.03, 0., p.y - line(p.x, LIP)));
    vec2 near = vec2(clamp(p.x, PAD.x - swept, PAD.x), PAD.y);
    haze *= smoothstep(.8, 1.15, length((p - near) / vec2(.076, .07)));
    float smear = noise(vec2(p.x * 22., p.y * 210. + p.x * 60.)) * .6 + noise(vec2(p.x * 60., p.y * 420. + p.x * 120.)) * .4;
    vec3 dull = textureLod(u2, p, 5.).rgb * .7 + c * .3 + .085 + smear * .1;
    c = mix(c, dull, haze * .92);

    vec2 q = p - move;
    // плечо остаётся за краем кадра: кисть едет целиком, рукав и провод вытягиваются вслед
    float u0x = p.x - (.87 + move.x), span = .13 - move.x;
    if (u0x > 0.) q.x = .87 + u0x + move.x * pow(clamp(u0x / span, 0., 1.), 1.3);
    float mask = texture(u4, vec2(min(q.x, .999), (1. + clamp(q.y, .002, .998)) / 4.)).r * (1. - smoothstep(-.012, .004, p.y - line(p.x, LIP)));
    vec3 tool = texture(u2, q).rgb;
    float band = box(q, vec2(.612, .73), vec2(.768, .835), .004) * smoothstep(.5, .75, lum(tool));
    float u = asin(clamp((q.x - .69) / .076, -1., 1.));
    tool *= 1. - band * .10 * noise(vec2(u * 2.2 + t * 13., q.y * 9.));              // круг вращается быстро, видна лишь лёгкая игра света
    float shade = spot(p - move, vec2(.69, .835), vec2(.085, .05)) * (1. - mask);
    return mix(c * (1. - .35 * shade), tool, mask);
  }

  vec3 projects(vec2 p, float t){
    vec3 c = texture(u3, wet(p, t)).rgb;
    float x = p.x + .11 * p.y, sum = 0., got = 0., strip = smoothstep(.5, .8, lum(c)) * (1. - smoothstep(.45, .6, p.y));
    for (int i = 0; i < 3; i++){
      float s = t - .5 - .55 * float(i), d = (x - .555 - .188 * float(i)) / .17, k = clamp(s / 1.5, 0., 1.);
      float on = mix(k * k * (3. - 2. * k), smoothstep(0., .35, s), strip);          // лампа ярчает сразу, стены и кузов чуть позже
      float f = exp(-d * d) + .002;
      sum += f; got += f * on;
    }
    float light = got / sum;
    c *= .16 + .84 * light;
    float car = body(p, REAR) * (1. - smoothstep(.84, .87, p.x) * smoothstep(.73, .76, p.y));
    // лёгкая дымка в лучах
    vec2 air = p * A * 3.2 + vec2(t * .10, -t * .05);
    float fog = clouds(air + clouds(air * 1.3 - t * .05));
    c += textureLod(u3, p, 6.).rgb * (fog - .42) * .5 * light * (1. - car) * (1. - smoothstep(.6, .72, p.y));
    c = glide(c, p, car, t - 3.5, .3, 1.25, 10., 3.8);

    // фонари разгораются от центра кузова к краям и остаются гореть
    float run = clamp((t - 2.3) / .9, 0., 1.), soft = smoothstep(2.3, 3.4, t);
    float from = p.x < .84 ? (.806 - p.x) / .10 : (p.x - .88) / .04;
    float tail = smoothstep(0., .25, run * 1.3 - from);
    vec3 raw = texture(u3, p).rgb;
    float red = smoothstep(.04, .2, raw.r - max(raw.g, raw.b)) * box(p, vec2(.7, .545), vec2(.925, .625), .008);
    c = mix(c, raw * mix(vec3(.3), vec3(1.75, 1.15, 1.1), tail), red);
    float glow = .15 * spot(p, vec2(.757, .59), vec2(.05, .05)) + .12 * spot(p, vec2(.9, .58), vec2(.026, .045));
    float pool = spot(p, vec2(.757, .92), vec2(.045, .06)) + .7 * spot(p, vec2(.9, .9), vec2(.022, .06));
    return c + vec3(1., .09, .06) * soft * (glow + pool * (.02 + .5 * lum(c)) * .55);
  }

  vec3 scene(int i, vec2 p, float t){
    p = vec2(.7, .8) + (p - vec2(.7, .8)) / (1. + .06 * pow(1. - min(t / 2.6, 1.), 3.));   // лёгкий наезд камеры
    return i == 0 ? atelier(p, t) : i == 1 ? wash(p, t) : i == 2 ? polish(p, t) : projects(p, t);
  }
  void main(){
    vec2 p = map.xy + v * map.zw;
    vec3 c = scene(id.y, p, time.y);
    if (fade < 1.) c = mix(scene(id.x, p, time.x), c, fade);
    o = vec4(c + (hash(gl_FragCoord.xy) - .5) / 255., 1);
  }`;

  // Брызги и капель: каждая капля — короткий штрих вдоль скорости, как на снимке с выдержкой 1/60.
  // Масштаб реальный: высота кадра около 4,5 м, отсюда скорость и ускорение свободного падения.
  const DROP_VERT = `#version 300 es
  precision highp float;
  uniform vec4 map; uniform vec2 view; uniform float time;
  out float a; out vec2 e;
  const vec2 C[6] = vec2[6](vec2(-1, -1), vec2(1, -1), vec2(1, 1), vec2(-1, -1), vec2(1, 1), vec2(-1, 1));
  float id, turn;
  float h(float n){ return fract(sin(id * 12.9898 + n * 78.233) * 43758.5453); }
  float r(float n){ return fract(sin(id * 12.9898 + n * 78.233 + turn * 37.719) * 43758.5453); }
  void main(){
    id = float(gl_VertexID / 6); e = C[gl_VertexID % 6];
    bool drip = id >= 300.;                                   // последние капают с бампера и порога
    float life = drip ? .24 : mix(.22, .6, h(1.)), pause = drip ? 1.5 + 3. * h(9.) : life * 1.15;
    float k = time / pause + h(2.); turn = floor(k);
    float s = fract(k) * pause;
    vec2 from, v;
    if (drip){
      float x = h(3.); from = vec2(mix(.41, .84, x), x < .6 ? .845 : .80); v = vec2(0);
    } else {
      from = vec2(.49, .548) + vec2((r(3.) - .4) * .075, (r(4.) - .5) * .02);
      float ang = mix(-2.75, -.12, sqrt(r(5.))), sp = mix(.25, 1.05, r(6.) * r(7.));
      v = vec2(cos(ang), sin(ang) * .8) * sp;                  // большая часть летит вперёд по ходу струи
    }
    vec2 g = vec2(0, 2.2), pos = (from * vec2(1800. / 828., 1)) + v * s + .5 * g * s * s, vel = v + g * s;
    float px = 1. / (view.y / map.w), near = drip ? .3 : pow(r(8.), 5.);
    float thick = max(px * .6, mix(.0007, .0024, near)), along = thick + length(vel) * .008;
    vec2 dir = normalize(vel + 1e-5);
    pos += dir * e.x * along + vec2(-dir.y, dir.x) * e.y * thick;
    vec2 q = (pos / vec2(1800. / 828., 1) - map.xy) / map.zw;
    gl_Position = vec4(q.x * 2. - 1., 1. - q.y * 2., 0, 1);
    a = step(s, life) * step(1., turn) * smoothstep(0., .03, s) * (drip ? .5 : (1. - smoothstep(life * .4, life, s)) * mix(.12, .6, r(9.)));
    a *= drip ? smoothstep(2., 4., time) : 1.;
  }`;
  const DROP_FRAG = `#version 300 es
  precision mediump float;
  in float a; in vec2 e; uniform float fade; out vec4 o;
  void main(){ o = vec4(vec3(.86, .92, .96) * a * fade * (1. - smoothstep(.2, 1., abs(e.y))) * (1. - smoothstep(.3, 1., abs(e.x))), 1); }`;

  function program(gl, vert, frag) {
    const p = gl.createProgram();
    for (const [type, source] of [[gl.VERTEX_SHADER, vert], [gl.FRAGMENT_SHADER, frag]]) {
      const s = gl.createShader(type);
      gl.shaderSource(s, source);
      gl.compileShader(s);
      gl.attachShader(p, s);
    }
    gl.linkProgram(p);
    if (!gl.getProgramParameter(p, gl.LINK_STATUS)) return null;
    const uniforms = {};
    for (let i = 0; i < gl.getProgramParameter(p, gl.ACTIVE_UNIFORMS); i++) {
      const { name } = gl.getActiveUniform(p, i);
      uniforms[name] = gl.getUniformLocation(p, name);
    }
    return { p, u: uniforms };
  }

  function start() {
    const canvas = document.createElement('canvas');
    canvas.className = 'hero__scene';
    const gl = canvas.getContext('webgl2', { alpha: false, antialias: false, powerPreference: 'high-performance' });
    if (!gl) return null;

    const off = new AbortController();
    const listen = (el, type, fn) => el.addEventListener(type, fn, { signal: off.signal });
    const index = () => Math.max(0, slides.findIndex((s) => s.classList.contains('is-current')));
    let picture, drops, observer, resizer;
    let now = { i: index(), t: 0 }, before = now, fade = 1;
    let visible = true, held = true, ready = false, frame = 0, last = 0, quality = 1, slow = 0;

    function resize() {
      const w = media.clientWidth, h = media.clientHeight;
      // резче самой фотографии рисовать незачем
      const ratio = Math.min(devicePixelRatio, 2, 1800 / w, 1800 / (h * 1800 / 828)) * quality;
      canvas.width = Math.max(1, Math.round(w * ratio));
      canvas.height = Math.max(1, Math.round(h * ratio));
    }
    function view() {
      const { width: W, height: H } = canvas;
      const s = Math.max(W / 1800, H / 828), fw = W / (1800 * s), fh = H / (828 * s);
      const x = parseFloat(getComputedStyle(slides[0]).objectPosition) / 100;
      return [(1 - fw) * x, 1 - fh, fw, fh];
    }
    let map;
    function draw() {
      gl.viewport(0, 0, canvas.width, canvas.height);
      gl.disable(gl.BLEND);
      gl.useProgram(picture.p);
      gl.uniform4fv(picture.u.map, map);
      gl.uniform2i(picture.u.id, before.i, now.i);
      gl.uniform2f(picture.u.time, before.t, now.t);
      const f = fade * fade * (3 - 2 * fade);
      gl.uniform1f(picture.u.fade, f);
      gl.drawArrays(gl.TRIANGLES, 0, 3);
      for (const [layer, weight] of [[now, f], [before, 1 - f]]) {
        if (layer.i !== 1 || weight <= 0 || layer.t < 0.8) continue;
        gl.enable(gl.BLEND);
        gl.blendFunc(gl.ONE, gl.ONE);
        gl.useProgram(drops.p);
        gl.uniform4fv(drops.u.map, map);
        gl.uniform1f(drops.u.time, layer.t - 0.8);
        gl.uniform2f(drops.u.view, canvas.width, canvas.height);
        gl.uniform1f(drops.u.fade, weight);
        gl.drawArrays(gl.TRIANGLES, 0, DROPS * 6);
      }
    }
    const moving = () => ready && !held && visible && !document.hidden;
    function tick(ms) {
      frame = 0;
      if (!moving()) { last = 0; return; }
      const gap = last ? (ms - last) / 1000 : 0;
      const dt = Math.min(gap, 0.05);
      last = ms;
      // слабая видеокарта: снижаем чёткость, а не частоту кадров
      slow = gap > 0.024 && gap < 0.25 ? slow + 1 : Math.max(0, slow - 1);
      if (slow > 30 && quality > 0.5) { quality *= 0.75; slow = 0; resize(); }
      fade = Math.min(1, fade + dt / FADE);
      const was = now.t;
      now.t += dt;
      if (before !== now) before.t += dt;
      draw();
      wake();
      if (was < LENGTH && now.t >= LENGTH) tell(true);
    }
    const tell = (played) => hero.dispatchEvent(new CustomEvent('deeps:scene', { detail: { played } }));
    function wake() { if (!frame && moving()) frame = requestAnimationFrame(tick); }

    function stop() {
      off.abort();
      observer?.disconnect();
      resizer?.disconnect();
      cancelAnimationFrame(frame);
      ready = false;
      canvas.remove();
      hero.classList.remove('has-scenes');
      tell(false);
    }
    const destroy = () => { stop(); gl.getExtension('WEBGL_lose_context')?.loseContext(); };

    listen(hero, 'deeps:slide', ({ detail }) => {
      if (fade >= 0.5) before = now;                 // при быстрых кликах уходит тот кадр, который виден
      now = { i: slides.indexOf(detail.to), t: 0 };
      fade = 0;
      wake();
    });
    Promise.resolve(window.deepsOpen).then(() => { held = false; wake(); }); // фары включаются, когда прелоадер открывает кадр
    listen(document, 'visibilitychange', wake);
    listen(canvas, 'webglcontextlost', stop);

    slides.forEach((s) => { s.loading = 'eager'; });
    const maps = new Image();
    maps.src = 'assets/scene-maps.webp';
    const sources = [...slides, maps];
    Promise.all(sources.map((s) => s.decode())).then(() => {
      if (off.signal.aborted) return;
      picture = program(gl, VERT, FRAG);
      drops = program(gl, DROP_VERT, DROP_FRAG);
      if (!picture || !drops) return destroy();
      gl.useProgram(picture.p);
      sources.forEach((image, i) => {
        gl.activeTexture(gl.TEXTURE0 + i);
        gl.bindTexture(gl.TEXTURE_2D, gl.createTexture());
        gl.texImage2D(gl.TEXTURE_2D, 0, gl.RGBA, gl.RGBA, gl.UNSIGNED_BYTE, image);
        gl.generateMipmap(gl.TEXTURE_2D);
        gl.texParameteri(gl.TEXTURE_2D, gl.TEXTURE_MIN_FILTER, gl.LINEAR_MIPMAP_LINEAR);
        gl.texParameteri(gl.TEXTURE_2D, gl.TEXTURE_WRAP_S, gl.CLAMP_TO_EDGE);
        gl.texParameteri(gl.TEXTURE_2D, gl.TEXTURE_WRAP_T, gl.CLAMP_TO_EDGE);
        gl.uniform1i(picture.u[`u${i}`], i);
      });
      resize();
      map = view();
      ready = true;
      now.t = 0;
      draw();
      media.append(canvas);
      canvas.animate([{ opacity: 0 }, { opacity: 1 }], { duration: 450, easing: 'ease-out' });
      hero.classList.add('has-scenes');
      tell(false);
      wake();
      observer = new IntersectionObserver(([e]) => { visible = e.isIntersecting; wake(); });
      observer.observe(media);
      resizer = new ResizeObserver(() => { resize(); map = view(); draw(); });
      resizer.observe(media);
    }).catch(destroy);                                // например, страница открыта как файл, а не с сервера
    return destroy;
  }

  const calm = matchMedia('(prefers-reduced-motion: reduce)');
  let destroy = calm.matches ? null : start();
  if (!destroy) hero.dispatchEvent(new CustomEvent('deeps:scene', { detail: { played: false } }));
  calm.addEventListener('change', () => { destroy?.(); destroy = calm.matches ? null : start(); });
})();
