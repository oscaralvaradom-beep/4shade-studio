// SFCreator · races and flight: the map seen from above, its road, the cars and the data for the console.
(function (root) {
const N = typeof module !== 'undefined', C = root.SFCore || require('./core.js'), clamp = C.clamp, words = C.words, H = C.hex, R = C.race = {};
const SZ = 1024, G = 64, CELL = 16; R.SZ = SZ; R.G = G;
// ---------- materials: number for the engine, name, and how they behave ----------
R.MATS = [['Campo', 'Frena'], ['Camino', 'Corre bien'], ['Arena', 'Frena mucho'], ['Agua', 'Se hunde y vuelve al camino'], ['Muro', 'Choca'], ['Turbo', 'Acelera al pisarlo'], ['Meta', ''], ['Hielo', 'Resbala'], ['Rampa', 'Salta']];
R.BRUSH = [0, 1, 2, 3, 7, 4]; R.PADS = { turbo: 5, jump: 8 };
R.SPR = { car: 'Auto o nave', riv1: 'Rival 1', riv2: 'Rival 2', riv3: 'Rival 3', ring: 'Aro', shadow: 'Sombra' };
R.KINDS = [[0, 'Solo adorno'], [1, 'Choca'], [2, 'Moneda'], [3, 'Da un turbo'], [4, 'Premio grande (vale 5)'], [5, 'Da 5 segundos']]; R.MOVES = [[0, 'Quieta'], [1, 'De lado a lado'], [2, 'Sube y baja'], [3, 'En círculos']];
R.SIZES = [1, .72, .5, .33, .2];
R.SET = [['vmax', 'Velocidad máxima', 200, 80, 400, 'km/h'], ['accel', 'Aceleración', 5, 1, 12], ['brake', 'Frenos', 6, 1, 12], ['turn', 'Volante', 6, 1, 10], ['grip', 'Agarre en curvas', 3, 1, 4], ['offroad', 'Cuánto frena el campo (%)', 50, 0, 80], ['boost', 'Fuerza del turbo', 6, 1, 12], ['turbos', 'Turbos al empezar', 3, 0, 5], ['lives', 'Intentos', 3, 1, 9], ['climb', 'Vuelo: subir y bajar', 5, 1, 10], ['zmax', 'Vuelo: altura máxima', 90, 30, 160], ['horizon', 'Vista: línea del horizonte', 56, 40, 88]];
C.TEXTS.race = [[0, 'PRESIONA START'], [3, 'FIN DEL JUEGO'], [16, 'VUELTA'], [17, 'OTRA VUELTA'], [18, '¡YA!'], [19, 'META'], [20, 'TIEMPO'], [21, 'AROS'], [22, 'SE ACABO EL TIEMPO'], [23, 'ULTIMA VUELTA'], [24, 'GANASTE'], [25, 'NO ALCANZO'], [28, 'CONTROL'], ...C.RECT];
C.PRSND = { car: 6, coin: 11, ring: 12, turbo: 13, water: 14, lap: 9 };

// ---------- the ground ----------
const mix = (a, b, t) => { const p = C.toRGB(a), q = C.toRGB(b); return C.rgb(...p.map((v, i) => clamp(v + (q[i] - v) * t, 0, 255))); }; R.mix = mix;
const hash = (x, y, s = 0) => { let h = Math.imul(x, 374761393) + Math.imul(y, 668265263) + Math.imul(s, 982451653) | 0; h = Math.imul(h ^ h >>> 13, 1274126177); return ((h ^ h >>> 16) >>> 0) / 4294967296; };
const wn = (x, y, p, s) => { const X = Math.floor(x), Y = Math.floor(y), f = x - X, g = y - Y, e = f * f * (3 - 2 * f), k = g * g * (3 - 2 * g), h = (a, b) => hash((a % p + p) % p, (b % p + p) % p, s); return (h(X, Y) * (1 - e) + h(X + 1, Y) * e) * (1 - k) + (h(X, Y + 1) * (1 - e) + h(X + 1, Y + 1) * e) * k; };
const BAY = [0, 8, 2, 10, 12, 4, 14, 6, 3, 11, 1, 9, 15, 7, 13, 5];
// squares of 32x32 that join on every side. kind: how it is drawn; four colours from dark to light
R.texture = (kind, cs) => {
  const c = cs.map(H), im = C.img(32, 32), at = (v, x, y) => c[clamp(Math.floor(v * c.length + (BAY[(y & 3) * 4 + (x & 3)] / 16 - .47) * .9), 0, c.length - 1)];
  for (let y = 0; y < 32; y++) for (let x = 0; x < 32; x++) {
    const n = wn(x / 8, y / 8, 4, 1) * .6 + wn(x / 4, y / 4, 8, 2) * .4, r = hash(x, y, 3); let v = n;
    if (kind === 'grass') { const b = (x >> 4 ^ y >> 4) & 1; v = .3 + b * .28 + (n - .5) * .35 + (r > .93 ? .3 : 0); }
    if (kind === 'road') v = .42 + (r - .5) * .22 + ((y >> 4) & 1) * .1;
    if (kind === 'sand') v = .5 + Math.sin((y + Math.sin(x / 32 * 6.283) * 2) / 8 * 6.283) * .22 + (r - .5) * .15;
    if (kind === 'water') { const a = Math.sin((x + 3 * Math.sin(y / 16 * 6.283)) / 16 * 6.283) * Math.sin((y + 2 * Math.sin(x / 16 * 6.283)) / 16 * 6.283); v = a > .72 ? .99 : .3 + n * .4; }
    if (kind === 'ice') v = .55 + (n - .5) * .7 + ((x + y) % 32 < 2 ? .3 : 0);
    if (kind === 'wall') { const u = x & 15, w = y & 15; v = u === 0 || w === 0 ? .95 : u === 15 || w === 15 ? .02 : .5 + (r - .5) * .2; }
    if (kind === 'metal') { const u = x & 15, w = y & 15; v = u === 0 || w === 0 ? .8 : u === 15 || w === 15 ? .1 : .4 + ((x >> 4 ^ y >> 4) & 1) * .15; }
    if (kind === 'grid') { const u = x & 15, w = y & 15; v = u === 0 || w === 0 ? .9 : .2 + ((x >> 4 ^ y >> 4) & 1) * .12; }
    im.px[y * 32 + x] = at(clamp(v, 0, .999), x, y);
  } return im;
};
// [name, textures: ground, road, sand, water, wall, ice; edges: two colours; line; sky and mountains of the horizon]
R.THEMES = {
  prado: ['Pradera', ['grass', '#287028 #389038 #48a840 #60c050'], ['road', '#484858 #585868 #686878 #787888'], ['sand', '#b08840 #c8a050 #e0b868 #f0d088'], ['water', '#1848a0 #2060c0 #3080e0 #a0e0ff'], ['wall', '#604838 #907058 #b09070 #d8c0a0'], ['ice', '#a0c8e8 #c0e0f8 #e0f0ff #ffffff'], ['#e03030', '#f8f8f8'], '#e8e8b0', ['#3878e0', '#88c0f8', '#d8f0ff'], ['#5888b8', '#4870a0', '#388050'], 'hills'],
  desierto: ['Desierto', ['sand', '#c07838 #d08848 #e0a058 #f0b870'], ['road', '#584848 #685858 #786868 #887878'], ['sand', '#d8a860 #e8c078 #f0d090 #f8e0a8'], ['water', '#107878 #189898 #30b8b0 #b0fff0'], ['wall', '#782818 #a84828 #c86838 #e89860'], ['ice', '#d0b0a0 #e0c8b8 #f0e0d0 #ffffff'], ['#f0a020', '#382020'], '#f8e8c0', ['#f07848', '#f8b868', '#f8e8a8'], ['#a85048', '#803840', '#c87848'], 'mesas'],
  nieve: ['Nieve', ['ice', '#c0d0e8 #d8e8f8 #e8f0ff #ffffff'], ['road', '#505870 #606880 #707890 #8088a0'], ['sand', '#98a8c8 #a8b8d8 #b8c8e0 #c8d8f0'], ['water', '#103870 #185090 #2870b0 #90d0f0'], ['wall', '#384870 #5068a0 #7090c8 #b0d0f8'], ['ice', '#70c0e8 #90d8f8 #b8e8ff #f0ffff'], ['#2060d0', '#f8f8f8'], '#f8f8f8', ['#5870b0', '#a8b8e0', '#f0e8f0'], ['#8898c8', '#7080b8', '#d8e4f8'], 'peaks'],
  noche: ['Ciudad de noche', ['grid', '#180c38 #281450 #402078 #9040d8'], ['road', '#181828 #242438 #303048 #404060'], ['metal', '#403058 #503c70 #644c88 #806cb0'], ['water', '#100828 #180c38 #301868 #f040c0'], ['wall', '#1c4058 #287090 #40a8c8 #a0f0ff'], ['ice', '#184868 #207090 #38a0c0 #a0ffff'], ['#f030a0', '#30e0f0'], '#f8f060', ['#080418', '#301058', '#c03090'], ['#180c38', '#281450', '#100828'], 'city'],
  costa: ['Islas', ['grass', '#309040 #48a848 #60c058 #80d868'], ['road', '#907850 #a88c60 #c0a070 #d0b480'], ['sand', '#d8b878 #e8d090 #f8e0a8 #fff0c8'], ['water', '#1060b8 #1878d0 #2890e8 #a8f0ff'], ['wall', '#686878 #888898 #a8a8b8 #d8d8e8'], ['ice', '#a0e0f0 #c0f0f8 #e0ffff #ffffff'], ['#f8f8f8', '#40a0e0'], '#fff8d8', ['#2070e0', '#60b0f8', '#d0f4ff'], ['#4890d0', '#3078b8', '#389858'], 'sea']
};
const TI = [0, 1, 2, 3, 4, 7]; // the place of each texture
R.texs = (th) => { const t = R.THEMES[th] || R.THEMES.prado, o = {}; TI.forEach((m, i) => o[m] = R.texture(t[i + 1][0], t[i + 1][1].split(' '))); return o; };
// a horizon of 512x64 that joins at its ends. The last 8 lines are behind the ground
R.horizon = (th) => {
  const t = R.THEMES[th] || R.THEMES.prado, sky = t[9].map(H), M = t[10].map(H), kind = t[11], W = 512, im = C.img(W, 64), L = (x, p, s) => wn(x / W * p, .5, p, s), put = (x, y, c) => { if (y >= 0 && y < 64) im.px[y * W + ((x % W + W) % W)] = c; }, floor = R.texs(th)[kind === 'sea' ? 3 : 0].px, gc = floor[0];
  const ramp = []; for (let i = 0; i < 9; i++) ramp.push(i < 4 ? mix(sky[0], sky[1], i / 4) : mix(sky[1], sky[2], (i - 4) / 4));
  for (let y = 0; y < 64; y++) for (let x = 0; x < W; x++) put(x, y, ramp[clamp(Math.floor(y / 52 * 9 + BAY[(y & 3) * 4 + (x & 3)] / 16 - .5), 0, 8)]);
  if (kind === 'city' || kind === 'peaks') for (let i = 0; i < 70; i++) put(Math.floor(hash(i, 1) * W), Math.floor(hash(i, 2) * 30), hash(i, 3) > .6 ? H('#ffffff') : mix(sky[1], 0xFFFF, .5));
  if (kind !== 'city') for (let i = 0; i < 9; i++) { const cx = Math.floor((i + hash(i, 5) * .7) * W / 9), cy = 8 + Math.floor(hash(i, 6) * 18), w = 14 + Math.floor(hash(i, 7) * 18); for (let y = -5; y <= 3; y++) for (let x = -w; x <= w; x++) { const d = (x / w) ** 2 + (y / (y < 0 ? 5 : 3)) ** 2 + (wn(x / 6 + 40, y / 3 + 20, 64, i) - .5) * .9; if (d < .8) put(cx + x, cy + y, y > 0 ? mix(sky[2], sky[1], .45) : H('#ffffff')); } }
  const line = (hf, a, b) => { for (let x = 0; x < W; x++) { const h = Math.floor(hf(x)), l = hf(x + 2) < hf(x); for (let y = 58 - h; y < 64; y++) put(x, y, l ? a : b); } };
  if (kind === 'hills') { line(x => 10 + L(x, 9, 1) * 18 + L(x, 32, 2) * 4, M[0], M[1]); line(x => 4 + L(x, 14, 3) * 9, mix(M[2], 0xFFFF, .15), M[2]); for (let x = 0; x < W; x += 1) if (hash(x >> 2, 9) > .55) { const h = 2 + (x * 7 % 4); for (let y = 0; y < h; y++) put(x, 56 - y - Math.floor(L(x, 14, 3) * 3), mix(M[2], 0x8000, .35)); } }
  if (kind === 'mesas') { line(x => { const v = L(x, 11, 1); return v > .55 ? 26 + Math.floor(L(x, 40, 2) * 3) : v > .42 ? 14 : 5; }, M[0], M[1]); line(x => 3 + L(x, 20, 3) * 6, mix(M[2], 0xFFFF, .2), M[2]); }
  if (kind === 'peaks') { const f = (x) => { let v = 0; for (let i = 0; i < 12; i++) { const c = (i + hash(i, 11) * .6) * W / 12, h = 16 + hash(i, 12) * 24, d = Math.min(Math.abs(x - c), Math.abs(x - c - W), Math.abs(x - c + W)); v = Math.max(v, h - d * .9); } return Math.max(5, v); }; line(f, M[0], M[1]); for (let x = 0; x < W; x++) { const h = Math.floor(f(x)); if (h > 17) for (let y = 0; y < (h - 15) * .6 - hash(x, 13) * 3; y++) put(x, 58 - h + y, f(x + 2) < f(x) ? H('#ffffff') : M[2]); } line(x => 3 + L(x, 18, 3) * 5, M[2], M[2]); }
  if (kind === 'city') { for (let k = 0; k < 2; k++) for (let i = 0, x = 0; x < W; i++) { const w = 8 + Math.floor(hash(i, 20 + k) * 3) * 4, h = (k ? 8 : 16) + Math.floor(hash(i, 22 + k) * (k ? 14 : 26)); for (let u = 0; u < w && x + u < W; u++) for (let y = 58 - h; y < 64; y++) put(x + u, y, u === w - 1 ? M[2] : k ? M[2] : M[1]); for (let u = 2; u < w - 2 && x + u < W; u += 3) for (let y = 60 - h; y < 55; y += 4) if (hash(x + u, y, 24) > .55) put(x + u, y, H(hash(x + u, y, 25) > .5 ? '#f8f060' : k ? '#30e0f0' : '#f030a0')); x += w; } }
  if (kind === 'sea') { for (let y = 50; y < 64; y++) for (let x = 0; x < W; x++) put(x, y, (y + (hash(x >> 2, y) > .8 ? 1 : 0)) & 1 ? floor[0] : floor[33]); for (let i = 0; i < 5; i++) { const c = (i + hash(i, 30) * .6) * W / 5, w = 18 + hash(i, 31) * 34, h = 6 + hash(i, 32) * 14; for (let x = -w; x < w; x++) { const v = Math.floor(h * (1 - (x / w) ** 2) + wn(x / 5 + 50, i, 64, 3) * 3); for (let y = 0; y < v; y++) put(Math.floor(c + x), 51 - y, y < 2 ? H('#f8e0a8') : x > 0 ? M[2] : mix(M[2], 0xFFFF, .2)); } } }
  void gc; return im;
};
// the road: a closed curve through the points. Returns dots every «step»
R.curve = (P, step = 4) => {
  const n = P.length, o = []; if (n < 2) return P.map(p => ({ ...p })); let left = 0; const L = P.map(p => ({ x: +p.x, y: +p.y, z: p.z === undefined ? 40 : +p.z, w: p.w || 100 }));
  const f = (a, b, c, d, t) => .5 * (2 * b + (c - a) * t + (2 * a - 5 * b + 4 * c - d) * t * t + (3 * b - a - 3 * c + d) * t * t * t);
  let px = L[0].x, py = L[0].y, s = 0; o.push({ x: px, y: py, z: L[0].z, w: L[0].w, s: 0, i: 0 });
  for (let i = 0; i < n; i++) { const a = L[(i + n - 1) % n], b = L[i], c = L[(i + 1) % n], d = L[(i + 2) % n], K = Math.max(8, Math.ceil(Math.hypot(c.x - b.x, c.y - b.y))); for (let k = 1; k <= K; k++) { const t = k / K, x = f(a.x, b.x, c.x, d.x, t), y = f(a.y, b.y, c.y, d.y, t), e = Math.hypot(x - px, y - py); s += e; left += e; px = x; py = y; if (left >= step) { left -= step; o.push({ x, y, z: b.z + (c.z - b.z) * t, w: b.w + (c.w - b.w) * t * t * (3 - 2 * t), s, i }); } } }
  o.len = s; o.forEach((q, i) => { const a = o[(i + o.length - 1) % o.length], b = o[(i + 1) % o.length], l = Math.hypot(b.x - a.x, b.y - a.y) || 1; q.dx = (b.x - a.x) / l; q.dy = (b.y - a.y) / l; }); return o;
};
R.grid = (t) => { if (!(t.g instanceof Uint8Array) || t.g.length !== G * G) t.g = new Uint8Array(G * G); return t.g; };
// how far each dot is from the road, and where along it
const roadMemo = new WeakMap(); R.field = (t) => {
  const key = JSON.stringify([t.path, t.width, t.road, t.wall, t.wallm, t.mode]), m = roadMemo.get(t); if (m && m.key === key) return m; const w = (t.width || 72) / 2, d = new Float32Array(SZ * SZ).fill(999), s = new Uint16Array(SZ * SZ), hw = new Float32Array(SZ * SZ).fill(w), al = new Float32Array(SZ * SZ), cv = t.path.length > 1 ? R.curve(t.path, 3) : [], own = t.mode !== 1, wl = t.wall && t.road !== 0 && own ? t.wallm : -1;
  if (t.road !== 0) cv.forEach(q => { const h = own ? w * q.w / 100 : w, r = h + Math.max(0, wl) + 18, x0 = Math.max(0, Math.floor(q.x - r)), x1 = Math.min(SZ - 1, Math.ceil(q.x + r)), y0 = Math.max(0, Math.floor(q.y - r)), y1 = Math.min(SZ - 1, Math.ceil(q.y + r)); for (let y = y0; y <= y1; y++) for (let x = x0; x <= x1; x++) { const e = Math.hypot(x + .5 - q.x, y + .5 - q.y), i = y * SZ + x; if (e < d[i]) { const ax = x + .5 - q.x, ay = y + .5 - q.y, v = q.s + ax * q.dx + ay * q.dy; d[i] = e; s[i] = q.s; hw[i] = h; al[i] = ax * q.dy - ay * q.dx > 0 ? v : -1 - v; } } });
  const o = { key, d, s, hw, al, w, wl, cv, len: cv.len || 0 }; roadMemo.set(t, o); return o;
};
// what the barrier (8) or the edge (9) start from when they get their own drawing: the stripes they had
R.stripe = (t, m) => { const h = m === 8 ? 16 : 8, o = C.img(32, h), a = m === 8 ? t.wallc : t.edge && t.edge[0] ? t.edge : [H('#e03030'), H('#f8f8f8')]; for (let y = 0; y < h; y++) for (let x = 0; x < 32; x++) { let c = a[x >> 4]; if (m === 8) { if (y > h - 3) c = 0xFFFF; else if (y < 3) c = 0x8000 | c >> 1 & 0x3DEF; } o.px[y * 32 + x] = c; } return o; };
// draws the whole map: px (colours) and mat (materials). With a box, only that part of what there was
R.draw = (t, old, box) => {
  const g = R.grid(t), F = R.field(t), px = old ? old.px : new Uint16Array(SZ * SZ), mat = old ? old.mat : new Uint8Array(SZ * SZ), [X0, Y0, X1, Y1] = box ? box.map((v, i) => clamp(i < 2 ? Math.floor(v) : Math.ceil(v), 0, SZ)) : [0, 0, SZ, SZ], tex = {}; TI.forEach(m => tex[m] = (t.tex && t.tex[m] || t.tex[0]).px);
  const e0 = t.edge ? t.edge[0] : 0, e1 = t.edge ? t.edge[1] : 0, ln = t.line, foam = t.tex[3].px, lite = [...foam].reduce((a, c) => C.toRGB(c).reduce((p, q) => p + q) > C.toRGB(a).reduce((p, q) => p + q) ? c : a, foam[0]), img = t.map ? t.map.px : null, W = new Float32Array(9);
  const pads = (t.pads || []).map(p => { let b = null, bd = 1e9; F.cv.forEach(q => { const d = (q.x - p.x) ** 2 + (q.y - p.y) ** 2; if (d < bd) { bd = d; b = q; } }); return { ...p, m: R.PADS[p.k] || 5, dx: b ? b.dx : 0, dy: b ? b.dy : -1 }; }), fin = F.cv[0], pw = 14;
  const lim = Math.floor(F.len / 32) * 32 || 1, WA = t.tex && t.tex[8], EA = t.tex && t.tex[9], wd = WA ? WA.h : 10, ed = EA ? EA.h : 5;
  // a drawing along the road: its lower side is the one next to it, and it reads well from the road on both sides
  const along = (im, i, u) => { const a = F.al[i], v = a < 0 ? Math.min(-1 - a, lim - 1) : -1 - Math.min(a, lim - 1); return im.px[(im.h - 1 - clamp(Math.floor(u), 0, im.h - 1)) * im.w + ((Math.floor(v) % im.w) + im.w) % im.w]; };
  for (let y = Y0; y < Y1; y++) for (let x = X0; x < X1; x++) {
    const i = y * SZ + x, ti = (y & 31) * 32 + (x & 31), c0 = g[(y >> 4) * G + (x >> 4)]; let m = c0, c;
    if (c0 !== 4) { const fx = (x + .5) / 16 - .5, fy = (y + .5) / 16 - .5, x0 = Math.floor(fx), y0 = Math.floor(fy), u = fx - x0, v = fy - y0, at = (a, b) => g[clamp(b, 0, G - 1) * G + clamp(a, 0, G - 1)], a = at(x0, y0), b = at(x0 + 1, y0), p = at(x0, y0 + 1), q = at(x0 + 1, y0 + 1);
      if (a !== b || a !== p || a !== q) { W.fill(0); const w = (k, n) => { W[k === 4 ? c0 : k] += n; }; w(a, (1 - u) * (1 - v)); w(b, u * (1 - v)); w(p, (1 - u) * v); w(q, u * v); let b1 = 0, b2 = 0; for (let k = 0; k < 9; k++) if (W[k] > b1) { b2 = b1; b1 = W[k]; m = k; } else if (W[k] > b2) b2 = W[k]; if (b1 - b2 < .16 && (W[3] > .2) && !img) c = m === 3 ? lite : undefined; } }
    if (c === undefined) c = img ? img[i] : tex[m][ti];
    const d = F.d[i], hw = F.hw[i], wl = hw + F.wl; if (t.road !== 0) {
      if (d < hw) { m = 1; c = img && t.road === 2 ? c : tex[1][ti]; const s = F.s[i]; if (t.road !== 2 || !img) { if (ln && d < 2 && s % 48 < 24) c = ln; if (EA && d > hw - ed) c = along(EA, i, d - hw + ed); else if (e0 && d > hw - 5) c = Math.floor(Math.min(s, lim) / 16) & 1 ? e0 : e1; } }
    }
    if (F.wl >= 0 && d >= wl) { m = 4; if (d < wl + wd) if (WA) c = along(WA, i, d - wl); else { const k = Math.floor(Math.min(F.s[i], lim) / 16) & 1, u = d - wl; c = t.wallc[k]; if (u < 1.5) c = 0xFFFF; else if (u > 8) c = 0x8000 | c >> 1 & 0x3DEF; } }
    if (fin && t.road !== 0) { const ax = x + .5 - fin.x, ay = y + .5 - fin.y, al = ax * fin.dx + ay * fin.dy, si = ax * fin.dy - ay * fin.dx; if (al >= -8 && al < 8 && Math.abs(si) < F.w * (F.cv[0].w || 100) / 100 - ed) { m = 1; c = (Math.floor(al / 4 + 8) + Math.floor(si / 4 + 64)) & 1 ? 0xFFFF : H('#181820'); } }
    for (const p of pads) { const ax = x + .5 - p.x, ay = y + .5 - p.y; if (ax * ax + ay * ay > 600) continue; const al = ax * p.dx + ay * p.dy, si = ax * p.dy - ay * p.dx; if (Math.abs(al) < 14 && Math.abs(si) < pw) { m = p.m; const v = ((al + Math.abs(si) * .8 + 40) % 9); c = p.m === 5 ? (Math.abs(si) > pw - 2 || v < 4.5 ? H('#f8d020') : H('#e05010')) : (Math.abs(si) > pw - 2 ? H('#ffffff') : al > 9 ? H('#c0f0ff') : v < 4.5 ? H('#3090e0') : H('#205098')); } }
    px[i] = c || 0x8000; mat[i] = m;
  }
  return { px, mat };
};
// 128x128 materials for the engine
R.mats = (mat) => { const o = new Uint8Array(16384); for (let y = 0; y < 128; y++) for (let x = 0; x < 128; x++) { const n = new Uint8Array(9); for (const [u, v] of [[2, 2], [5, 2], [2, 5], [5, 5], [4, 4]]) n[mat[(y * 8 + v) * SZ + x * 8 + u]]++; let b = 0; for (let k = 1; k < 9; k++) if (n[k] > n[b]) b = k; o[y * 128 + x] = b; } return o; };
// no more than 80 colours and 256 squares of 8x8: the ones that look the most alike become one
R.pack = (px, nt = 256, nc = 80) => {
  const cnt = new Map(); for (let i = 0; i < px.length; i++) cnt.set(px[i], (cnt.get(px[i]) || 0) + 1); let pal = [...cnt.keys()], exact = pal.length <= nc; if (!exact) pal = C.kmeans(cnt, nc); const ix = new Map(); for (const c of cnt.keys()) { let b = 0, bd = 1e9; pal.forEach((p, i) => { const d = C.dist(p, c); if (d < bd) { bd = d; b = i; } }); ix.set(c, b); }
  const T = [], seen = new Map(), n = [], map = new Uint16Array(16384); for (let y = 0; y < 128; y++) for (let x = 0; x < 128; x++) { const t = new Uint8Array(64); for (let v = 0; v < 8; v++) for (let u = 0; u < 8; u++) t[v * 8 + u] = ix.get(px[(y * 8 + v) * SZ + x * 8 + u]); const k = String.fromCharCode.apply(null, t); let i = seen.get(k); if (i === undefined) { seen.set(k, i = T.length); T.push(t); n.push(0); } n[i]++; map[y * 128 + x] = i; }
  const total = T.length; if (total <= nt) return { pal, T, map, total, exact };
  // how much one notices each colour in the place of another: a little for being another one, and the more the further they are. Along the sides of a square it is seen more
  const RG = pal.map(C.toRGB), P = pal.length, pd = new Float32Array(P * P), sw = new Float32Array(64); for (let a = 0; a < P; a++) for (let b = 0; b < P; b++) if (a !== b) { const d = ((RG[a][0] - RG[b][0]) ** 2 * .3 + (RG[a][1] - RG[b][1]) ** 2 * .5 + (RG[a][2] - RG[b][2]) ** 2 * .2) / 65025; pd[a * P + b] = Math.sqrt(d) * .6 + Math.min(.12, d * 60); }
  for (let q = 0; q < 64; q++) sw[q] = (q & 7) % 7 && (q >> 3) % 7 ? 1 : 1.7;
  const D = (a, b, lim) => { let s = 0; for (let q = 0; q < 64; q++) { s += pd[a[q] * P + b[q]] * sw[q]; if (s > lim) return s; } return s; };
  const ord = n.map((_, i) => i).sort((a, b) => n[b] - n[a]), near = new Float64Array(total).fill(1e18), own = new Int32Array(total); let keep = [T[ord[0]].slice()]; const add = (k, j) => { for (let i = 0; i < total; i++) { const d = D(T[i], k, near[i]); if (d < near[i]) { near[i] = d; own[i] = j; } } }; add(keep[0], 0);
  const worst = () => { let b = -1, bd = 1e-6; for (let i = 0; i < total; i++) { const v = near[i] * n[i]; if (v > bd) { bd = v; b = i; } } return b; };
  while (keep.length < nt) { const b = worst(); if (b < 0) break; keep.push(T[b].slice()); add(T[b], keep.length - 1); }
  for (let it = 0; it < 7; it++) { // each kept square becomes the best one for those it stands for; one that is hardly used goes where it is missed the most
    const mem = keep.map(() => []); for (let i = 0; i < total; i++) mem[own[i]].push(i); const h = new Float32Array(P);
    keep = keep.map((k, j) => { const M = mem[j]; if (!M.length) return k; if (M.length === 1) return T[M[0]].slice(); const o = new Uint8Array(64); for (let q = 0; q < 64; q++) { const S = []; for (const i of M) { const c = T[i][q]; if (!h[c]) S.push(c); h[c] += n[i]; } let b = S[0], bd = 1e18; if (S.length > 1) for (const c of S) { let s = 0; for (const e of S) s += h[e] * pd[c * P + e]; if (s < bd) { bd = s; b = c; } } for (const c of S) h[c] = 0; o[q] = b; } return o; });
    near.fill(1e18); keep.forEach((k, j) => add(k, j)); if (it > 4) continue;
    const use = keep.map(() => 0); for (let i = 0; i < total; i++) use[own[i]] += n[i]; const low = use.map((_, j) => j).filter(j => !use[j]); for (const j of low) { const b = worst(); if (b < 0) break; keep[j] = T[b].slice(); add(keep[j], j); }
  }
  return { pal, T: keep, map: map.map(v => own[v]), total, exact };
};
R.asConsole = (px) => { const q = R.pack(px), o = new Uint16Array(px.length); for (let i = 0; i < px.length; i++) { const x = i & 1023, y = i >> 10; o[i] = q.pal[q.T[q.map[(y >> 3) * 128 + (x >> 3)]][(y & 7) * 8 + (x & 7)]]; } return { px: o, q }; };

// ---------- drawings ----------
// smaller, keeping the colours: each dot takes the colour closest to the mean of what it covers
R.shrink = (im, k, w = im.w, h = im.h) => {
  if (k === 1) return im; const o = C.img(w, h), nw = Math.max(1, Math.round(im.w * k)), nh = Math.max(1, Math.round(im.h * k)), x0 = (w - nw) >> 1, y0 = h - nh; const P = [...new Set(im.px)].filter(c => c); if (!P.length) return o; const RG = P.map(C.toRGB);
  for (let y = 0; y < nh; y++) for (let x = 0; x < nw; x++) { let r = 0, g = 0, b = 0, n = 0, t = 0; const ya = Math.floor(y * im.h / nh), yb = Math.max(ya + 1, Math.ceil((y + 1) * im.h / nh)), xa = Math.floor(x * im.w / nw), xb = Math.max(xa + 1, Math.ceil((x + 1) * im.w / nw)); for (let v = ya; v < yb && v < im.h; v++) for (let u = xa; u < xb && u < im.w; u++) { t++; const c = im.px[v * im.w + u]; if (c) { const q = C.toRGB(c); r += q[0]; g += q[1]; b += q[2]; n++; } } if (n * 2 < t) continue; let bi = 0, bd = 1e9; RG.forEach((q, i) => { const d = (q[0] - r / n) ** 2 + (q[1] - g / n) ** 2 * 1.4 + (q[2] - b / n) ** 2; if (d < bd) { bd = d; bi = i; } }); o.px[(y0 + y) * w + x0 + x] = P[bi]; } return o;
};
// a tall drawing whose lower part repeats (the floors of a building, a cliff) is cut in pieces that share their squares: im.segs = where each one begins and ends
R.floors = (im) => { if (im.h < 48) return null; const { w, h, px } = im, r = new Int32Array(h), ids = new Map(); for (let y = 0; y < h; y++) { const k = px.subarray(y * w, y * w + w).join(); if (!ids.has(k)) ids.set(k, ids.size); r[y] = ids.get(k); } let best = null; for (let p = 8; p <= h >> 1; p++) for (let y = 0, run = 0; y <= h - p; y++) { if (y < h - p && r[y] === r[y + p]) { run++; continue; } const n = Math.floor(run / p) + 1, sv = (n - 1) * p; if (n > 1 && (!best || sv > best.sv)) best = { sv, p, n, y: y - run }; run = 0; } return best && best.sv >= 16 ? best : null; };
const okm = new WeakMap(), cutY = (im, a, b) => ({ w: im.w, h: b - a, px: im.px.subarray(a * im.w, b * im.w) }), stackUp = (im, f, k) => { const e = f.y + f.p * f.n, w = Math.max(1, Math.round(im.w * k)), part = (a, b) => b <= a ? null : k === 1 ? cutY(im, a, b) : R.shrink(cutY(im, a, b), k, w, Math.max(1, Math.round((b - a) * k))), P = [part(0, f.y), ...Array(f.n).fill(part(f.y, f.y + f.p)), part(e, im.h)].filter(Boolean), o = C.img(im.w, im.h), x = im.w - w >> 1; let y = Math.max(0, im.h - P.reduce((a, q) => a + q.h, 0)); o.segs = []; for (const q of P) { for (let v = 0; v < q.h && y + v < im.h; v++) o.px.set(q.px.subarray(v * w, v * w + w), (y + v) * im.w + x); o.segs.push([y, Math.min(im.h, y + q.h)]); y += q.h; } return o; };
const sizes = (im, SZ = R.SIZES) => { let m = okm.get(im); if (!m) okm.set(im, m = new Map()); let o = m.get(SZ); if (!o) { const f = R.floors(im); m.set(SZ, o = SZ.map((k, i) => { const q = Math.max(k, 5 / Math.max(im.w, im.h)); return f && i < 3 ? stackUp(im, f, i ? q : 1) : i ? R.shrink(im, q) : im; })); } return o; }; R.sized = sizes;
const recolour = (A, B) => { const m = new Map([[0, 0]]), z = new Set([0]); if (A.length !== B.length) return null; for (let i = 0; i < A.length; i++) { const a = A[i], b = B[i]; if (a.w !== b.w || a.h !== b.h) return null; for (let k = 0; k < a.px.length; k++) { const c = m.get(a.px[k]); if (c === undefined) { if (z.has(b.px[k])) return null; m.set(a.px[k], b.px[k]); z.add(b.px[k]); } else if (c !== b.px[k]) return null; } } return m; };
const NOTH = { frames: [C.img(16, 16)] };
R.sprites = (p, t) => { // the drawings of a track, in the order the engine wants
  const S = (k) => p.sprites[k] || NOTH, fl = t.mode === 1, list = [], ids = new Map(), F5 = (s, n) => { const L = []; for (let i = 0; i < n; i++) L.push(...sizes(s.frames[Math.min(i, s.frames.length - 1)])); return L; };
  const car = S(t.car || 'car').frames, sh = S('shadow').frames[0]; list.push({ name: 'el auto', dyn: 1, frames: [0, 1, 2].map(i => car[Math.min(i, car.length - 1)]) }, { frames: fl ? [1, .7, .5].map(k => R.shrink(sh, k)) : [C.img(16, 16)] }, { frames: fl ? F5(S('ring'), 1) : NOTH.frames });
  // far away, some sides look the same: they share their drawing. A rival that is another one in other colours is made smaller like it, so that both use the same squares
  const riv = (s) => { const F = [0, 1, 2, 3, 4].map(i => sizes(s.frames[Math.min(i, s.frames.length - 1)])); return F.flatMap((f, i) => f.map((v, k) => k === 4 ? F[0][4] : k === 3 ? F[[0, 0, 2, 4, 4][i]][3] : v)); }, V1 = S('riv1').frames;
  for (let i = 1; i < 4; i++) { const V = S('riv' + i).frames, m = i > 1 && t.rivals >= i ? recolour(V1, V) : null; list.push(t.rivals < i ? NOTH : m ? { own: 1, frames: list[3].frames.map(f => ({ w: f.w, h: f.h, px: f.px.map(c => m.get(c)) })) } : { frames: riv({ frames: V }), own: 1 }); } const id = (k) => { if (!ids.has(k)) { ids.set(k, list.length); list.push({ frames: F5(S(k), 1), name: S(k).name }); } return ids.get(k); }; return { list, id, objs: t.objs.slice(0, 64).map(o => [o, id(o.spr)]) };
};
// where each one starts: the player first, then the rivals in two rows, all along the road and the first of them just behind the line.
// t.pole: 0 the player in the middle behind the rivals, 1 in the middle in front of them, 2 the last one of the rows. A flight starts further back
R.grid6 = (t) => {
  const c = R.curve(t.path, 4), n = t.mode === 1 ? 0 : t.rivals | 0, P = n ? t.pole | 0 : 1, at = (d, k) => { const q = c[(c.length * 9 - Math.round(d / 4)) % c.length], w = Math.min(16, t.width * (q.w || 100) / 100 * .22) * k; return { x: q.x - q.dy * w, y: q.y + q.dx * w, a: Math.atan2(q.dx, -q.dy) }; };
  if (t.mode === 1) { const b = at(136, 0); b.a = Math.atan2(c[0].x - b.x, -(c[0].y - b.y)); return Array(6).fill(b); }
  const back = (i) => 28 + 20 * (n - i) + (P === 1 && n ? 28 : 0); return [P === 1 ? at(28, 0) : at(back(0), P === 2 ? 1 : 0), ...[1, 2, 3, 4, 5].map(i => at(i > n ? 28 : back(i), i & 1 ? -1 : 1))];
};
R.start = (t) => R.grid6(t)[0];
R.nodes = (t) => { if (t.mode === 1) return t.path.map(q => ({ x: +q.x, y: +q.y, z: q.z === undefined ? 40 : +q.z })); const c = R.curve(t.path, 4), n = clamp(Math.round((c.len || 0) / 44), 3, 127), o = []; for (let i = 0; i < n; i++) { const q = c[Math.floor(i * c.length / n)]; o.push({ x: q.x, y: q.y, z: 0 }); } return o; };
// ---------- the camera: yh = line of the horizon (the lower the line number, the more it looks down), t.zoom = how far it is ----------
const YC = 192; R.camH = (t, yh, z = 0) => clamp(Math.round((t.mode === 1 ? 40 : 60) * (t.zoom || 100) / 100 * (YC - yh) / 136), 20, 250) + (t.mode === 1 ? z : 0);
// the engine is made for the line 56: its lists of lines and the sums of its matrices, for another one
R.tilt = (b, yh) => {
  const u = (v) => 2 * Math.round(256 * Math.log2(v)), rd = (a) => b[a] | b[a + 1] << 8, tab = rd(10) - 0x8000, [modes, layers, ln, ...run] = [0, 1, 2, 3, 4, 5, 6].map(i => rd(tab + i * 2) - 0x8000), top = yh + 8, L = []; for (let l = top, i = 0; i < 112; i++) { const c = i < top ? 1 : 2; L.push([l, c]); l += c; }
  b[modes] = b[layers] = top; L.forEach(([, c], i) => { b[ln + i] = c; });
  run.forEach(a => { let p = a + 1; const sig = [b[p + 3], b[p + 4], b[p + 5]]; if (b[a] !== 0x18) throw new Error('la vista no coincide con el motor'); L.forEach(([l, c], i) => { while (!(b[p] === 0xA9 && b[p + 3] === sig[0] && b[p + 4] === sig[1] && b[p + 5] === sig[2])) if (++p - a > 4000) throw new Error('la vista no coincide con el motor'); const v = 4000 - u(l + c / 2 + .5 - yh); b[p + 1] = v & 255; b[p + 2] = v >> 8; p += 6; }); });
  return [yh, YC - yh, u(YC - yh) + 2400, 55 - yh & 0xFFFF, top];
};
// the 12 KB of video memory from $6800: squares of the horizon, and its map. up = rows over the picture, when the horizon is lower
R.video = (im, up = 0) => {
  if (up) { const o = C.img(im.w, im.h + up * 8); for (let y = 0; y < up * 8; y++) o.px.set(im.px.subarray(0, im.w), y * im.w); o.px.set(im.px, up * 8 * im.w); im = o; }
  const cv = C.convert(im, null, null, 2), W = im.w >> 3, v = new Uint8Array(12288), slot = []; for (let a = 128; a < 512; a++) { const w = a * 16; if ((w >= 0x1000 && w < 0x1400) || (w >= 0x1800 && w < 0x1900) || (w >= 0x1C00 && w < 0x1D00) || (w >= 0x1800 && (w & 0x3FF) >= 0x400 - up * 32)) continue; slot.push(a); } const seen = new Map(), T = []; let lost = 0;
  const cell = (x, y) => { const p = cv.at(0, x, y), d = new Uint8Array(32); C.tile4((a, b) => cv.map(p, im.px[(y * 8 + b) * im.w + x * 8 + a]), d, 0); const k = d.join(); let i = seen.get(k); if (i === undefined) { if (T.length < slot.length) { seen.set(k, i = T.length); T.push(d); v.set(d, (slot[i] - 128) * 32); } else { lost++; let bd = 1e9; i = 0; T.forEach((t, j) => { let n = 0; for (let q = 0; q < 32; q++) { let z = t[q] ^ d[q]; while (z) { n++; z &= z - 1; } } if (n < bd) { bd = n; i = j; } }); } } return slot[i] | (p + 1) << 10; };
  for (let y = 0; y < 8 + up; y++) for (let x = 0; x < 64; x++) { const e = cell(x % W, y), a = 0x2000 + (x >> 5) * 0x800 + (y - up & 31) * 64 + (x & 31) * 2; v[a] = e & 255; v[a + 1] = e >> 8; }
  return { bytes: v, pals: cv.pals, lost, exact: cv.exact };
};
C.build_race = (p, Ro, X) => {
  // the logarithms of 0 to 1023, at the end of the bank of the header, for the engine
  Ro.top = 0x7800; const lg = new Uint8Array(2048); for (let i = 0; i < 1024; i++) { const v = 2 * Math.round(256 * Math.log2(Math.max(1, i))); lg[i * 2] = v & 255; lg[i * 2 + 1] = v >> 8; } Ro.b[Ro.hb].set(lg, 0x7800);
  const yh = clamp(Math.round(p.settings.horizon || 56), 40, 88), cam = R.tilt(Ro.b[Ro.hb - 1], yh), up = Math.max(0, Math.ceil((yh - 56) / 8));
  const st = p.settings, big = (d) => d.length === 0x8000 ? Ro.long(d) : Ro.put(d);
  p.tracks.forEach((t) => {
    if (t.mode === 2) return X.levels.push(Array(11).fill(0)); // a bonus of the other engine
    const M = R.draw(t), q = R.pack(M.px), g = new Uint8Array(q.T.length * 64); q.T.forEach((a, i) => { for (let k = 0; k < 64; k++) g[i * 64 + k] = a[k] + 48; }); X.info.map = Math.max(X.info.map || 0, q.total); const vid = R.video(t.sky, up), pal = new Uint8Array(256), txt = C.txtPal((p.settings.txt || C.TXT)), setc = (i, c) => { pal[i * 2] = c & 255; pal[i * 2 + 1] = c >> 8 & 127; };
    pal.set(txt.subarray(0, 32)); const z = (t.mode === 1 && 0) || 0; void z; setc(0, q.pal[q.T[q.map[0]][0]] || 0x8000); vid.pals.slice(0, 2).forEach((P, i) => P.forEach((c, k) => setc(16 + i * 16 + k + 1, c))); q.pal.forEach((c, i) => setc(48 + i, c));
    const mb = Uint8Array.from(q.map), a = big(g), b = big(mb), c = Ro.put(pal), v = big(vid.bytes), m = big(R.mats(M.mat)), S = R.sprites(p, t), sp = C.putSprites(Ro, S.list), nd = R.nodes(t), s = R.start(t), HD = 108, ang = (a) => Math.round(a / Math.PI / 2 * 65536) & 0xFFFF, fx = (n) => Math.round(clamp(n, 0, 1023) * 64);
    const N0 = nd.flatMap(q => [fx(q.x), fx(q.y), Math.round((q.z || 0) * 64), 0]), O = S.objs.flatMap(([o, id]) => [Math.round(o.x), Math.round(o.y), id, (o.kind | 0) + (o.mv | 0) * 256, Math.round(o.z || 0)]), len = HD + (N0.length + O.length) * 2; let bk = 2; while (bk < Ro.b.length && Ro.u[bk] + len > 0x8000) bk++; const base = 0x8000 + (bk < Ro.b.length ? Ro.u[bk] : 0);
    const B = p.bonus && t.bon, last = B ? [B.rtime, B.coin, B.ring, B.lap, B.win, B.hit, B.maxhit, B.end ? 0 : 1, t.mode === 1 && !B.rings ? 1 : 0, B.auto] : [3, 0, 0, 0, 0, 0, 0, 0, 0, 0];
    const spd = Math.round((t.rspeed || 85) / 100 * st.vmax * 128);
    const d = Ro.put(words([a.p, a.b, g.length, b.p, b.b, c.p, c.b, v.p, v.b, m.p, m.b, base + HD, nd.length, Math.round(s.x), Math.round(s.y), ang(s.a), t.laps, t.mode, base + HD + N0.length * 2, S.objs.length, t.mode === 1 ? 0 : t.rivals, Math.min(60000, spd), B ? B.secs : t.limit | 0, B || t.mode === 1 ? 0 : t.need | 0, Math.min(R.camH(t, yh), t.mode === 1 ? 250 - st.zmax : 250), 12, ...last, ...R.grid6(t).flatMap(q => [fx(q.x), fx(q.y), ang(q.a)]), ...N0, ...O]), false); if (d.p !== base) throw new Error('pista fuera de lugar');
    const fr = X.fx({ fx: t.fx && t.fx.trans !== undefined ? { trans: t.fx.trans, tcol: t.fx.tcol } : {} }), mus = t.music === undefined || t.music < 0 ? 0 : t.music + 1; X.levels.push([fr, mus, sp.gp.p, sp.gp.b, sp.size, sp.tb.p, sp.tb.b, d.p, d.b, sp.cp.p, sp.cp.b]); X.info.cells = Math.max(X.info.cells || 0, sp.cells);
  });
  const sn = (k, d) => C.sndOf(p, k, C.PRSND[d]);
  return [st.accel * 40, st.vmax * 128, st.brake * 120, Math.round(st.turn * 11), st.grip, Math.round(st.offroad * 2.56), st.boost * 200, st.lives, clamp(st.first | 0, 0, p.tracks.length - 1), st.turbos, Math.round(st.climb * 14), st.zmax * 64, 0, sn('car', 'car'), C.PRSND.coin, sn('ring', 'ring'), C.PRSND.turbo, C.PRSND.water, C.PRSND.lap, (st.demolen || 30) * 60, ...cam];
};

// ---------- cars and ships, made in three dimensions once ----------
// parts: [kind, x, y, z, a, b, c, colour]: e = ellipsoid, b = box, k = tapered box (narrower at the top and the front). x to the right, y up, z ahead
R.model = (parts, pal, o = {}) => {
  const rot = (o.turn || 0) * Math.PI / 180, ro = (o.roll || 0) * Math.PI / 180, S = o.size || 32, sc = o.scale || 1, pit = .42, cr = Math.cos(rot), srr = Math.sin(rot), cl = Math.cos(ro), sl = Math.sin(ro), cp = Math.cos(pit), spp = Math.sin(pit), im = C.img(S, S), cols = pal.map(r => r.split(' ').map(H));
  const back = (X, Y, Z) => { const y = Y * cp + Z * -spp, z = Y * spp + Z * cp, x1 = X * cr - z * srr, z1 = X * srr + z * cr; return [x1 * cl + y * sl, -x1 * sl + y * cl, z1]; };
  const sd = (p) => { let b = 1e9, bi = -1; for (let i = 0; i < parts.length; i++) { const q = parts[i]; let x = Math.abs(p[0]) - (q[1] || 0), y = p[1] - q[2], z = p[2] - q[3]; if (!q[1]) x = p[0]; let d; if (q[0] === 'e') { const k = Math.hypot(x / q[4], y / q[5], z / q[6]); d = (k - 1) * Math.min(q[4], q[5], q[6]); } else { let a = q[4]; if (q[0] === 'k') { const u = clamp(z / q[6], -1, 1); a = q[4] * (1 - .32 * Math.max(0, u)) * (1 - .25 * clamp(y / q[5], 0, 1)); } const dx = Math.abs(x) - a, dy = Math.abs(y) - q[5], dz = Math.abs(z) - q[6]; d = Math.hypot(Math.max(dx, 0), Math.max(dy, 0), Math.max(dz, 0)) + Math.min(0, Math.max(dx, dy, dz)) - .4; } if (d < b) { b = d; bi = i; } } return [b, bi]; };
  const g = Array(S * S).fill(null); for (let y = 0; y < S; y++) for (let x = 0; x < S; x++) { const X = (x + .5 - S / 2) / sc, Y = (S - 1 - y - 11.5) / sc; let t = -40; for (let k = 0; k < 40; k++) { const p = back(X, Y, t), [d, i] = sd(p); if (d < .12) { const e = .4, n = [[e, 0, 0], [0, e, 0], [0, 0, e]].map(v => sd([p[0] + v[0], p[1] + v[1], p[2] + v[2]])[0] - d), l = Math.hypot(...n) || 1, c = parts[i][7], L = clamp((n[1] * .75 + n[2] * -.35 + n[0] * -.3) / l * .5 + .5, 0, .999), R0 = cols[c]; g[y * S + x] = R0[clamp(Math.floor(L * R0.length + (BAY[(y & 3) * 4 + (x & 3)] / 16 - .47) * .5), 0, R0.length - 1)]; break; } t += Math.max(.1, d * .8); if (t > 45) break; } }
  const K = H('#101018'); for (let y = 0; y < S; y++) for (let x = 0; x < S; x++) { const c = g[y * S + x]; if (c) { im.px[y * S + x] = c; continue; } const n = (u, v) => x + u >= 0 && x + u < S && y + v >= 0 && y + v < S && g[(y + v) * S + x + u]; if (n(1, 0) || n(-1, 0) || n(0, 1) || n(0, -1)) im.px[y * S + x] = K; } return im;
};
const CAR = [['k', 0, 5.2, 1, 6.4, 1.6, 12, 0], ['e', 0, 6.2, -1.5, 4.4, 3, 5.6, 1], ['b', 7, 3.2, 7, 1.7, 2.6, 2.7, 2], ['b', 7.4, 3.4, -8, 2.1, 3, 3, 2], ['b', 0, 9.8, -11.5, 8, .5, 1.8, 2], ['b', 5.6, 7.6, -11.5, .4, 1.8, 1, 2], ['e', 2.3, 3.4, -12, 1.3, 1.2, 1.6, 3]], SHIP = [['e', 0, 5, 0, 4.2, 3.2, 13, 0], ['e', 0, 7, 2, 2.4, 2, 4.4, 1], ['k', 8, 4, -4, 5.6, .5, 4.6, 0], ['e', 6.4, 4, -9, 2.3, 2.3, 4, 2], ['e', 6.4, 4, -12.8, 1.5, 1.5, 1, 3], ['b', 0, 9, -9.5, .4, 2.6, 2.4, 0]]; R.CAR = CAR; R.SHIP = SHIP;
const REDS = ['#701020 #b01828 #e83838 #ff8070', '#102040 #2858a0 #90d0f8', '#181820 #303040 #585870', '#c03000 #ff9020 #fff080'];
const HUES = { car: REDS, riv1: ['#102870 #1848b0 #3878e8 #80b8ff', ...REDS.slice(1)], riv2: ['#105018 #188830 #38c048 #98f088', ...REDS.slice(1)], riv3: ['#786008 #b89010 #f0c828 #fff090', ...REDS.slice(1)], ship: ['#505870 #8890a8 #c0c8e0 #ffffff', '#a05000 #f09820 #ffe070', '#303850 #505c80 #7884a8', '#1060d0 #40c0ff #e0ffff'] };
R.skins = () => {
  const mk = (n, f, frames) => ({ name: n, frames }), M = (k, P, o) => R.model(P, HUES[k], o), side = (k) => [180, 135, 90, 45, 0].map(a => M(k, CAR, { turn: 180 - a, scale: a > 60 && a < 120 ? .92 : 1 })); const o = { car: mk('Auto', 0, [M('car', CAR, {}), M('car', CAR, { turn: -11, roll: 5 }), M('car', CAR, { turn: -24, roll: 9 })]), nave: mk('Nave', 0, [M('ship', SHIP, {}), M('ship', SHIP, { turn: -8, roll: 18 }), M('ship', SHIP, { turn: -14, roll: 36 })]) };
  for (const k of ['riv1', 'riv2', 'riv3']) o[k] = mk(R.SPR[k], 0, [0, 1, 2, 3, 4].map(i => M(k, CAR, { turn: [0, 45, 90, 135, 180][i], scale: i === 2 ? .95 : 1 }))); void side; return o;
};
// ---------- how a place of the map looks from the car: the same sums as the game ----------
R.view = (px, sky, cam, W = 256, H0 = 224, yh = 56) => {
  const o = C.img(W, H0), F = 192 - yh, h = cam.h || 60, s = Math.sin(cam.a), c = Math.cos(cam.a), sx = Math.round(((cam.a / Math.PI / 2 % 1 + 1) % 1) * 1024);
  for (let y = 0; y < H0; y++) for (let x = 0; x < W; x++) { if (y < yh + 8) { o.px[y * W + x] = sky.px[Math.min(sky.h - 1, Math.max(0, y - yh + 56)) * sky.w + (x + sx + 128 - (W >> 1) + 1024) % sky.w]; continue; } const l = h / (y + .5 - yh), d = l * F - h, r = l * (x - W / 2); const X = Math.floor(cam.x + s * d + c * r) & 1023, Y = Math.floor(cam.y - c * d + s * r) & 1023; o.px[y * W + x] = px[Y * SZ + X]; } return o;
};
// where a thing falls on that picture, and how big: null = it is not seen
R.project = (cam, x, y, z = 0, W = 256, yh = 56) => { const w = v => ((v + 512) % 1024 + 1024) % 1024 - 512, dx = w(x - cam.x), dy = w(y - cam.y), s = Math.sin(cam.a), c = Math.cos(cam.a), d = dx * s - dy * c, r = dx * c + dy * s, h = cam.h || 60, q = (192 - yh) * h / (d + h); if (d + h < 12 || q < 11 || q > 230) return null; return { x: W / 2 + r * q / h, y: yh + q - z * q / h, k: q / 136 * 60 / h, d }; };
R.track = (o = {}) => { const th = o.theme || 'prado', T = R.THEMES[th]; return { name: 'Pista nueva', mode: 0, theme: th, g: new Uint8Array(G * G), path: [], width: 80, road: 1, line: H(T[8]), edge: T[7].map(H), wall: 1, wallm: 20, wallc: [H('#f0c020'), H('#303048')], laps: 3, rivals: 5, rspeed: 85, limit: 0, need: 3, zoom: 100, objs: [], pads: [], tex: R.texs(th), sky: R.horizon(th), map: null, car: 'car', music: 1, ...o }; };
R.setTheme = (t, th) => { const T = R.THEMES[th]; t.theme = th; t.tex = { ...R.texs(th), ...Object.fromEntries([8, 9].filter(k => t.tex && t.tex[k]).map(k => [k, t.tex[k]])) }; t.sky = R.horizon(th); t.line = H(T[8]); t.edge = T[7].map(H); };
R.normalize = (p, u) => {
  const { fix, fin, okImg } = u; R.SET.forEach(([k, , d, a, b]) => { p.settings[k] = fin(p.settings[k], a, b, d); }); fix(p.settings, { first: 0, demowait: 12, demolen: 25 }); const base = p.road ? {} : R.skins(); for (const k in base) if (!p.sprites[k]) p.sprites[k] = base[k]; p.tracks = (Array.isArray(p.tracks) ? p.tracks : []).filter(t => t && typeof t === 'object').slice(0, 32); if (!p.tracks.length) p.tracks = [R.track({ path: R.ROUTES[0][1] })];
  p.tracks.forEach((t, i) => {
    if (p.road) t.mode = 2; else if (p.road === 0 && t.mode === 2) t.mode = 0; const nums = () => { t.zoom = Math.round(fin(t.zoom, 50, 250, t.mode !== 1 && t.cam ? fin(t.cam, 36, 110, 60) / .6 : 100)); /* until 0.10 it was a height, with 60 as the usual one */ t.wall = t.wall ? 1 : 0; t.pole = clamp(t.pole | 0, 0, 2); t.laps = Math.round(fin(t.laps, 1, 9, 3)); t.rivals = Math.round(fin(t.rivals, 0, 5, 5)); t.rspeed = fin(t.rspeed, 40, 120, 85); t.limit = Math.round(fin(t.limit, 0, 999, 0)); t.need = Math.round(fin(t.need, 0, 999, 3)); delete t.cam; }; if (t.mode === 2) { C.road.normalize(t, p, u); return nums(); }
    const th = t.theme = R.THEMES[t.theme] ? t.theme : 'prado', T = R.THEMES[th]; fix(t, { name: 'Pista ' + (i + 1), path: [], objs: [], pads: [], line: H(T[8]), edge: T[7].map(H), tex: {}, car: 'car' }); R.grid(t); const X = {}; let own = null; TI.forEach(m => { X[m] = okImg(t.tex[m], 32, 32) || (own || (own = R.texs(th)))[m]; }); [[8, 16], [9, 8]].forEach(([m, h]) => { if (okImg(t.tex[m], 32, h)) X[m] = t.tex[m]; }); t.tex = X;
    if (!t.sky || !(okImg(t.sky, 512, 64) || okImg(t.sky, 256, 64))) t.sky = R.horizon(th); if (t.map && !okImg(t.map, SZ, SZ)) t.map = null; t.mode = t.mode === 1 ? 1 : 0; t.road = t.road === undefined ? 1 : t.road === 0 ? 0 : t.road === 2 ? 2 : 1; t.width = fin(t.width, 32, 160, 80); nums(); t.wallm = Math.round(fin(t.wallm, 0, 80, 20)); if (!Array.isArray(t.wallc) || t.wallc.length !== 2) t.wallc = [H('#f0c020'), H('#303048')]; 
    const pt = (q) => q && isFinite(q.x) && isFinite(q.y), at = (q) => { q.x = clamp(+q.x, 0, SZ - 1); q.y = clamp(+q.y, 0, SZ - 1); if (q.z !== undefined) q.z = fin(q.z, 0, 200, 0); if (q.w !== undefined) q.w = Math.round(fin(q.w, 40, 250, 100)); }; t.path = t.path.filter(pt).slice(0, 48); if (t.path.length < 3) t.path = R.ROUTES[0][1].map(q => ({ ...q })); t.objs = t.objs.filter(q => pt(q) && p.sprites[q.spr]).slice(0, 64); t.pads = t.pads.filter(q => pt(q) && R.PADS[q.k]).slice(0, 24); [...t.path, ...t.objs, ...t.pads].forEach(at); t.objs.forEach(q => { q.kind = Math.round(fin(q.kind, 0, 5, 0)); q.mv = Math.round(fin(q.mv, 0, 3, 0)); }); if (!p.sprites[t.car]) t.car = 'car';
  }); p.settings.first = clamp(p.settings.first | 0, 0, p.tracks.length - 1);
};
const pts = (s) => s.split(' ').map(q => { const [x, y, z] = q.split(',').map(Number); return z === undefined ? { x, y } : { x, y, z }; }); R.pts = pts;
R.ROUTES = [['Óvalo', pts('200,600 200,420 300,260 512,210 724,260 824,420 824,600 724,760 512,810 300,760')], ['Riñón', pts('190,640 190,420 290,220 520,170 740,220 850,390 800,560 640,600 590,740 680,860 560,920 330,880')], ['Eses', pts('160,700 160,440 240,240 420,200 500,340 600,460 740,400 760,220 890,180 910,380 860,600 740,680 700,840 540,880 440,740 330,800 230,880')], ['Largo', pts('130,560 130,300 230,130 420,130 500,260 620,300 740,150 890,160 920,340 800,470 640,470 600,600 740,680 900,700 900,870 700,910 460,880 400,740 420,560 320,480 260,640 250,800 160,800')]];
if (N) module.exports = C;
})(typeof window !== 'undefined' ? window : globalThis);
