// CVCreator · project model, graphics conversion for the TMS9918A and ROM builder.
(function (root) {
const CFG = root.CVCfg || require('./cfgdef.js'), MU = root.CVMusic || require('./music.js');
const C = {};
C.GENRES = [{ id: 0, k: 'plat', name: 'Plataformas' }, { id: 1, k: 'metro', name: 'Metroidvania' }, { id: 2, k: 'adv', name: 'Aventura point & click' }, { id: 3, k: 'pin', name: 'Pinball' }];
C.engineOf = (g) => g < 2 ? 'plat' : g === 2 ? 'adv' : 'pin';
C.W = 32; C.rowsOf = (g) => g === 2 ? 16 : 22; C.MAXT = 192; C.MAX_FRAMES = 4; C.MAX_ROOMS = 64; C.MAX_TS = 8; C.MAX_ETYPES = 24;
// ---------- behaviours, objects, patterns ----------
C.BEH = ['Aire (se atraviesa)', 'Plataforma (se sube desde abajo)', 'Escalera / enredadera', 'Peligro (picos, lava)', 'Agua (se flota)', 'Sólido', 'Hielo (resbala)', 'Banda transportadora ←', 'Banda transportadora →', 'Rompible (disparo u objeto aventado)', 'Se desmorona al pisar'];
C.BEHP = ['Vacío', 'Compuerta (solo deja subir)', 'Acelerador ↑', 'Acelerador ←', 'Acelerador →', 'Pared', 'Goma (rebota más)', 'Bumper (patea y da puntos)', 'Slingshot (patea fuerte)', 'Pared sin rebote'];
C.BEHC = ['', '#7fd4ff', '#ffd23e', '#ff4040', '#3a7bff', '#ff8a2a', '#a8f0ff', '#d58cff', '#d58cff', '#c98b5a', '#b0b0b0'];
C.behOf = (g) => g === 3 ? C.BEHP : g === 2 ? [] : C.BEH;
const O = (t, name, d, o = {}) => Object.assign({ t, name, d }, o);
C.OBJ = [
  O(1, 'Gema / moneda', 'Da puntos. Se puede pedir juntarlas todas para abrir la salida.'), O(2, 'Llave', 'Abre una puerta con cerradura.'), O(3, 'Corazón', 'Recupera energía.'), O(4, 'Vida extra', 'Suma una vida.'),
  O(5, 'Salida / meta', 'Termina el nivel (o el juego, en metroidvania). Tiene dibujo cerrado y abierto.', { two: 1 }), O(6, 'Puerta con cerradura', 'Sólida hasta que llegas con una llave. Apila varias para una puerta alta: se abren juntas.', { solid: 1 }),
  O(7, 'Punto de control', 'Al morir vuelves aquí. En metroidvania también rellena la energía.', { two: 1 }), O(8, 'Resorte', 'Lanza al jugador hacia arriba.'), O(9, 'Portal', 'Arriba para entrar: lleva a otra pantalla.'), O(10, 'Letrero', 'Arriba para leer un texto.'),
  O(11, 'Palanca', 'Arriba para accionarla: abre las compuertas de la pantalla.', { two: 1 }), O(12, 'Compuerta', 'Sólida hasta que una palanca o un botón la abre.', { solid: 1 }), O(13, 'Botón de piso', 'Abre las compuertas mientras algo lo pisa: tú o una caja.', { two: 1 }),
];
C.ABIL = [['Doble salto', 'Un segundo salto en el aire.'], ['Disparo', 'Botón derecho para disparar.'], ['Salto alto', 'Salta más alto.'], ['Traje', 'Los peligros no te dañan.'], ['Escalar paredes', 'Pégate a un muro y sube o baja; salta para despegarte.'], ['Flotar', 'Mantén salto al caer para planear.'], ['Volar', 'Mantén salto en el aire para subir mientras quede combustible.'], ['Empujar', 'Empuja cajas caminando contra ellas.'], ['Jalar', 'Botón derecho junto a una caja y camina hacia atrás.'], ['Cargar y aventar', 'Botón derecho para levantar un objeto ligero y otra vez para aventarlo. Abajo + botón lo deja en el suelo.']];
C.ABIL.forEach(([n, d], i) => C.OBJ.push(O(16 + i, 'Habilidad: ' + n, d, { abil: i })));
C.POBJ = [O(1, 'Bumper redondo', 'Patea la bola y da puntos.', { two: 1 }), O(2, 'Blanco abatible', 'Se apaga al golpearlo. Todos los de un grupo dan un bono.', { two: 1 }), O(3, 'Luz de carril', 'Se enciende al pasar. Todas las de un grupo suben el multiplicador.', { two: 1 }), O(4, 'Hoyo', 'Atrapa la bola, da puntos y la lanza en la dirección que elijas.', { two: 1 }), O(5, 'Girador', 'Da puntos cada vez que la bola pasa.', { two: 1 })];
C.objsOf = (g) => g === 3 ? C.POBJ : C.OBJ;
C.objDef = (g, t) => C.objsOf(g).find(o => o.t === t) || C.objsOf(g)[0];
C.PAT = [['Patrulla', 'Camina y da la vuelta en bordes y muros.'], ['Camina y cae', 'Camina sin mirar el borde: cae a la plataforma de abajo.'], ['Vuela horizontal', 'Va y viene entre su posición y el final de su recorrido.'], ['Vuela vertical', 'Sube y baja en su recorrido.'], ['Vuela en ondas', 'Horizontal con vaivén.'], ['Perseguidor', 'Vuela hacia el jugador.'], ['Saltarín', 'Salta hacia el jugador.'], ['Torreta', 'No se mueve; útil con disparos.'], ['Rebote diagonal', 'Rebota en paredes, techo y piso.'], ['Cae al acercarte', 'Espera en el techo, cae y vuelve a subir.'], ['Jefe: flota y ataca', 'Va de lado a lado flotando. Muestra barra de vida.'], ['Jefe: embestida', 'Va de lado a lado y se lanza cuando estás debajo.']];
C.SPD = ['Muy lento', 'Lento', 'Normal', 'Rápido', 'Muy rápido', 'Turbo']; C.SPDV = [4, 7, 10, 14, 20, 28];
C.SHOOT = ['Nunca', 'De lado', 'Apuntado al jugador', 'Hacia abajo'];
C.GOALS = ['Llegar a la salida', 'Juntar todas las gemas y salir', 'Vencer a todos y salir', 'Juntar todas las gemas', 'Vencer a todos'];
C.TRANS = ['Corte', 'Cortina', 'Barrido lateral', 'Persiana']; C.SPLASHFX = ['Como las transiciones', 'Fila por fila', 'Mosaico al azar'];
C.DIRS = ['↑', '↗', '→', '↘', '↓', '↙', '←', '↖'];
C.VERBS = ['Mirar', 'Acción (usar, tomar, hablar)', 'Usar un objeto', 'Al entrar a la escena'];
C.CONDS = ['Siempre', 'Tienes', 'No tienes', 'Marca encendida', 'Marca apagada'];
C.ACTS = [null, 'Decir texto', 'Dar objeto', 'Quitar objeto', 'Encender marca', 'Apagar marca', 'Ir a escena', 'Sonido', 'Ganar el juego', 'Perder el juego', 'Mostrar zona', 'Ocultar zona', 'Cambiar música', 'Esperar'];
C.DEF_TEXTS = { start: 'PULSA UN BOTÓN', stage: 'NIVEL', over: 'FIN DEL JUEGO', win: '¡LO LOGRASTE!', pause: 'PAUSA', record: 'RÉCORD', points: 'PUNTOS', cont: '¿CONTINUAR?', nothing: 'NO PASA NADA.', notspecial: 'NO TIENE NADA ESPECIAL.', use: 'USAR', with: 'CON', ball: 'BOLA', tilt: '¡TILT!', saved: '¡BOLA SALVADA!', launch: 'SUELTA PARA LANZAR', extra: '¡BOLA EXTRA!' };
C.TEXT_KEYS = ['title', 'start', 'stage', 'over', 'win', 'pause', 'pause', 'record', 'points', 'win', 'cont', 'stage', 'stage', 'nothing', 'notspecial', 'use', 'with', 'ball', 'tilt', 'saved', 'launch', 'extra'];
// ---------- font: 64 glyphs ----------
C.CHARS = ' ABCDEFGHIJKLMNOPQRSTUVWXYZ0123456789!?.·-:\',/+=♥ÑÁÉÍÓÚ¿¡()"█◷◆⚿'; // 64
const H4 = '00000000000000003C666E7666663C001838181818187E003C66060C30607E003C66061C06663C000C1C3C6C7E0C0C007E607C0606663C001C30607C66663C007E060C18303030003C66663C66663C003C66663E060C3800183C66667E6666007C66667C66667C003C66606060663C00786C6666666C78007E60607C60607E007E60607C606060003C66606E66663E006666667E666666007E18181818187E003E0C0C0C0C6C3800666C7870786C66006060606060607E0063777F6B6363630066767E7E6E6666003C66666666663C007C66667C606060003C6666666A6C36007C66667C6C6666003C66603C06663C007E181818181818006666666666663C0066666666663C18006363636B7F77630066663C183C6666006666663C181818007E060C1830607E0018181818180018003C66060C1800180000000000001818000000007E000000000018180018180000367F7F7F3E1C080000663C183C6600000000000000181830181830000000000002060C183060C0000018187E1818000000007E007E000000';
const OLD = " 0123456789ABCDEFGHIJKLMNOPQRSTUVWXYZ!?.-:*x,'/+=", old = (ch) => H4.substr(OLD.indexOf(ch) * 16, 16);
const EXTRA = { '·': '0000001818000000', '♥': '367F7F7F3E1C0800', 'Ñ': '7C00C6E6FECEC600', 'Á': '0C187CC6FEC6C600', 'É': '0C18FEC0F8C0FE00', 'Í': '0C187E1818187E00', 'Ó': '0C187CC6C6C67C00', 'Ú': '0C18C6C6C6C67C00', '¿': '1800183060663C00', '¡': '1800181818181800', '(': '0C18303030180C00', ')': '30180C0C0C183000', '"': '6666440000000000', '█': '007E7E7E7E7E7E00', '◷': '3C4A8A8E82443800', '◆': '183C7EFFFF7E3C18', '⚿': '3C243C1818181C1C' };
C.defaultFont = () => [...C.CHARS].map(ch => { const h = EXTRA[ch] || (OLD.includes(ch) ? old(ch) : '0000000000000000'), t = []; for (let y = 0; y < 8; y++) { const b = parseInt(h.substr(y * 2, 2), 16); for (let x = 0; x < 8; x++) t.push((b >> (7 - x)) & 1); } return t; });
const DEFF = C.defaultFont();
C.fontOf = (p) => p.font || DEFF;
const FOLD = { 'Ü': 'U', '“': '"', '”': '"', '’': "'", '–': '-', '—': '-', '…': '.', ';': ',', '*': '♥' };
C.chr = (ch) => { ch = ch.toUpperCase(); ch = FOLD[ch] || ch; const i = C.CHARS.indexOf(ch); return i < 0 ? 0 : i; };
C.clean = (s, n) => [...String(s || '').toUpperCase()].map(c => FOLD[c] || c).filter(c => C.CHARS.includes(c)).join('').slice(0, n || 999);
C.enc = (s) => [...String(s || '')].map(c => 192 + C.chr(c));
// ---------- bitmap pictures are kept as run-length text: letter a-p = colour, number = repeats ----------
C.imgEnc = (px) => { let o = ''; for (let i = 0; i < px.length;) { const v = px[i]; let n = 1; while (i + n < px.length && px[i + n] === v) n++; o += String.fromCharCode(97 + v) + (n > 1 ? n : ''); i += n; } return o; };
const imgC = new Map();
C.imgDec = (s, len) => { const k = s; let r = imgC.get(k); if (r && r.length === len) return r; r = new Uint8Array(len); let i = 0; const re = /([a-p])(\d*)/g; let m; while ((m = re.exec(s)) && i < len) { const n = m[2] ? +m[2] : 1; r.fill(m[1].charCodeAt(0) - 97, i, Math.min(len, i + n)); i += n; } if (imgC.size > 40) imgC.delete(imgC.keys().next().value); imgC.set(k, r); return r; };
C.blankImg = (n, c = 1) => String.fromCharCode(97 + c) + n;
// two colours at most in every 8-pixel row of a cell: how many rows break the rule, and an automatic fix
// objects: the background colour stays and the drawing keeps its main colour in each row of 8
C.fixRow8 = (t, bg) => { for (let y = 0; y < 64; y += 8) { const n = z(16); for (let i = 0; i < 8; i++) n[t[y + i]]++; if (!n[bg]) { C.fixRow(t, y); continue; } n[bg] = 0; const b = n.indexOf(Math.max(...n)); for (let i = 0; i < 8; i++) if (t[y + i] !== bg) t[y + i] = b; } };
C.fixRow = (px, o, keep) => { // px[o..o+7]; keep = colour that must survive
  const n = {}; for (let i = 0; i < 8; i++) n[px[o + i]] = (n[px[o + i]] || 0) + 1; const ks = Object.keys(n).map(Number); if (ks.length < 3) return false;
  const others = ks.filter(k => k !== keep).sort((a, b) => n[b] - n[a]), a = keep !== undefined && n[keep] ? keep : others.shift(), b = others[0];
  for (let i = 0; i < 8; i++) { const v = px[o + i]; if (v !== a && v !== b) px[o + i] = keep !== undefined ? a : (C.cdist(v, a) < C.cdist(v, b) ? a : b); } return true;
};
C.PALS = {
  opaca: { name: 'Opaca', c: ['#000000', '#000000', '#3aa241', '#74d07d', '#5955e0', '#8076f1', '#ba5e51', '#64dbef', '#db6559', '#ff897d', '#cac15e', '#ded087', '#3aa241', '#b766b5', '#cccccc', '#ffffff'] },
  brillante: { name: 'Brillante', c: ['#000000', '#000000', '#0ad92a', '#52ff6e', '#2a2aff', '#5c6bff', '#d4321f', '#2df4ff', '#ff3b30', '#ff7a6b', '#f2dc1c', '#fff07a', '#00b01e', '#f04ae0', '#d8d8d8', '#ffffff'] },
};
C.PALS.opaca.c[2] = '#3eb849';
C.CNAMES = ['Transparente', 'Negro', 'Verde', 'Verde claro', 'Azul oscuro', 'Azul claro', 'Rojo oscuro', 'Cian', 'Rojo', 'Rojo claro', 'Amarillo', 'Amarillo claro', 'Verde oscuro', 'Magenta', 'Gris', 'Blanco'];
const RGB = C.PALS.opaca.c.map(h => [1, 3, 5].map(i => parseInt(h.substr(i, 2), 16)));
C.rgbDist = (a, b) => { const r = (a[0] + b[0]) / 2, x = a[0] - b[0], y = a[1] - b[1], z = a[2] - b[2]; return (2 + r / 256) * x * x + 4 * y * y + (2 + (255 - r) / 256) * z * z; };
const CD = RGB.map(a => RGB.map(b => C.rgbDist(a, b))); C.cdist = (a, b) => CD[a][b];
// ---------- compression (decoded by lz() in engine/lib.c) ----------
const lzCache = new Map();
// fast = few, long pieces: a bit bigger, much quicker to unpack (used for full bitmap drawings)
C.lz = (src, fast) => {
  const tk = fast ? 9 : 0, mb = fast ? 1 : 0; let key = fast ? 'f' : ''; for (let i = 0; i < src.length; i += 4096) key += String.fromCharCode.apply(null, src.slice(i, i + 4096)); const hit = lzCache.get(key); if (hit) return hit;
  const N = src.length, head = new Map(), prev = new Int32Array(N).fill(-1), near = new Uint8Array(N), nearO = new Uint16Array(N), farL = new Uint8Array(N), farO = new Uint16Array(N);
  for (let i = 0; i + 1 < N; i++) {
    const h = (src[i] << 8) | src[i + 1]; let j = head.has(h) ? head.get(h) : -1; prev[i] = j; head.set(h, i); let d = 0;
    while (j >= 0 && d++ < 96) { let l = 2; while (l < 66 && i + l < N && src[j + l] === src[i + l]) l++; const o = i - j; if (o <= 256 && l > near[i]) { near[i] = Math.min(65, l); nearO[i] = o; } if (l > farL[i]) { farL[i] = l; farO[i] = o; } if (l === 66) break; j = prev[j]; }
  }
  const run = new Uint8Array(N); for (let i = N - 1; i >= 0; i--) run[i] = i + 1 < N && src[i + 1] === src[i] ? Math.min(65, run[i + 1] + 1) : 1;
  const cost = new Int32Array(N + 1), how = new Uint8Array(N), len = new Uint8Array(N);
  for (let i = N - 1; i >= 0; i--) {
    let b = 1e9, k = 0, L = 1;
    for (let n = 1; n <= 63 && i + n <= N; n++) { const c = tk + 1 + n + cost[i + n]; if (c < b) { b = c; k = 0; L = n; } }
    for (let n = 2; n <= run[i]; n++) { const c = tk + 2 + mb * n + cost[i + n]; if (c < b) { b = c; k = 1; L = n; } }
    for (let n = 2; n <= near[i]; n++) { const c = tk + 2 + 2 * mb * n + cost[i + n]; if (c < b) { b = c; k = 2; L = n; } }
    for (let n = 3; n <= farL[i]; n++) { const c = tk + 3 + 2 * mb * n + cost[i + n]; if (c < b) { b = c; k = 3; L = n; } }
    cost[i] = b; how[i] = k; len[i] = L;
  }
  const out = []; for (let i = 0; i < N;) { const n = len[i]; if (how[i] === 0) { out.push(n); for (let k = 0; k < n; k++) out.push(src[i + k]); } else if (how[i] === 1) out.push(0x40 | (n - 2), src[i]); else if (how[i] === 2) out.push(0x80 | (n - 2), nearO[i] - 1); else out.push(0xC0 | (n - 3), farO[i] & 255, farO[i] >> 8); i += n; }
  out.push(0); if (lzCache.size > 300) lzCache.clear(); lzCache.set(key, out); return out;
};
// ---------- graphics ----------
// one 8x8 cell (64 colours) -> 8 pattern bytes + 8 colour bytes
C.cell = (t) => {
  const P = [], K = []; let pf = 15, pb = 1;
  for (let y = 0; y < 8; y++) {
    let a = t[y * 8], b = -1; for (let x = 1; x < 8; x++) if (t[y * 8 + x] !== a) { b = t[y * 8 + x]; break; }
    let fg, bg; if (b < 0) { if (a === pf) { fg = a; bg = pb; } else { bg = a; fg = pf; } } else if (b === pb || a === pf) { fg = a; bg = b; } else if (a === pb || b === pf) { fg = b; bg = a; } else { fg = Math.max(a, b); bg = Math.min(a, b); }
    let v = 0; for (let x = 0; x < 8; x++) if (t[y * 8 + x] === fg) v |= 128 >> x; P.push(v); K.push((fg << 4) | bg); pf = fg; pb = bg;
  }
  return [P, K];
};
const gfxOf = (tiles) => { const P = [], K = []; tiles.forEach(t => { const [a, b] = C.cell(t); P.push(...a); K.push(...b); }); return [P, K]; };
C.quad = (px, w = 16) => [[0, 0], [8, 0], [0, 8], [8, 8]].map(([ox, oy]) => { const t = []; for (let y = 0; y < 8; y++) for (let x = 0; x < 8; x++) t.push(px[(oy + y) * w + ox + x] | 0); return t; });
// what an object looks like on top of a background: colour 0 takes the colour that is behind it, with 2 colours per row
C.behindAt = (p, r, cx, cy) => { const R = (p.genre === 2 ? 16 : 22) * 8, z = (n) => new Array(n).fill(0); return ((r, cx, cy) => { const n = z(16), im = r.kind === 'px' ? C.imgDec(r.frames[0], 256 * R) : null; for (let y = 0; y < 16; y++) for (let x = 0; x < 16; x++) { const X = cx * 8 + x, Y = cy * 8 + y; if (X > 255 || Y >= R) continue; n[im ? im[Y * 256 + X] : (p.tilesets[r.ts | 0].tiles[r.frames[0][(Y >> 3) * 32 + (X >> 3)]] || z(64))[(Y & 7) * 8 + (X & 7)]]++; } n[0] = 0; const m = Math.max(...n); return m ? n.indexOf(m) : 1; })(r, cx, cy); };
C.placed = (art, bg) => { const o = new Array(256), hole = art.includes(0); C.quad(art.map(v => v || bg)).forEach((q, k) => { if (hole) C.fixRow8(q, bg); else for (let y = 0; y < 64; y += 8) C.fixRow(q, y); for (let i = 0; i < 64; i++) o[((k >> 1) * 8 + (i >> 3)) * 16 + (k & 1) * 8 + (i & 7)] = q[i]; }); return o; };
// 16x16 block of a sprite drawing -> 32 bytes for one colour layer
const sprBlock = (px, w, ox, oy, layer) => { const b = new Array(32).fill(0); for (let y = 0; y < 16; y++) for (let x = 0; x < 16; x++) if (px[(oy + y) * w + ox + x] === layer) b[y + (x > 7 ? 16 : 0)] |= 128 >> (x & 7); return b; };
C.sprBytes = (px, w, h) => { const o = []; for (let y = 0; y < h; y += 16) for (let x = 0; x < w; x += 16) for (const l of [1, 2]) o.push(...sprBlock(px, w, x, y, l)); return o; };
C.cellsOf = (px, cols, rows) => { const W = cols * 8, out = []; for (let cy = 0; cy < rows; cy++) for (let cx = 0; cx < cols; cx++) { const t = new Array(64); for (let y = 0; y < 8; y++) for (let x = 0; x < 8; x++) t[y * 8 + x] = px[(cy * 8 + y) * W + cx * 8 + x]; out.push(t); } return out; };
/* bitmap background -> three pattern banks. Equal cells are stored once; if a bank still needs too many,
   the most alike ones are merged. bg: {frames:[img], beh}, yo = first screen row, room = free patterns per bank */
C.bitmap = (bg, rows, yo, limit, hole, still) => {
  const bgs = Array.isArray(bg) ? bg : [bg], own = [], sts = Array.isArray(bg) ? still : [still];
  const nb = Math.ceil((rows + yo) / 8), fr = bgs.flatMap((q, k) => { const l = q.frames.slice(0, 4).map(s => C.cellsOf(C.imgDec(s, 256 * rows * 8), 32, rows)), at = own.length; l.forEach(() => own.push([k, at])); return l; }), maps = fr.map(() => new Array(32 * rows).fill(0)), banks = [], info = { need: [], merged: 0 };
  for (let b = 0; b < nb; b++) {
    const U = new Map(), list = []; const blank = new Array(64).fill(hole); list.push({ t: blank, beh: 0, n: 1e9, use: [] }); U.set(blank.join() + '|0', list[0]);
    for (let f = 0; f < fr.length; f++) for (let r = Math.max(0, b * 8 - yo); r < Math.min(rows, b * 8 + 8 - yo); r++) for (let c = 0; c < 32; c++) {
      const i = r * 32 + c, [q, f0] = own[f], st = sts[q], t = (st && st[i] ? fr[f0] : fr[f])[i], beh = bgs[q].beh ? bgs[q].beh[i] | 0 : 0, k = t.join() + '|' + beh; let u = U.get(k); if (!u) { u = { t: t.slice(), beh, n: 0, use: [] }; for (let y = 0; y < 8; y++) C.fixRow(u.t, y * 8); U.set(k, u); list.push(u); } u.n++; u.use.push([f, i]);
    }
    let L = list; info.need.push(L.length);
    if (L.length > limit) {
      const pairs = []; const sig = L.map(u => { const s = []; for (let q = 0; q < 16; q++) { let r = 0, g = 0, bl = 0; const ox = (q & 3) * 2, oy = (q >> 2) * 2; for (const [dx, dy] of [[0, 0], [1, 0], [0, 1], [1, 1]]) { const c = RGB[u.t[(oy + dy) * 8 + ox + dx]]; r += c[0]; g += c[1]; bl += c[2]; } s.push(r / 4, g / 4, bl / 4); } return s; });
      for (let i = 1; i < L.length; i++) for (let j = i + 1; j < L.length; j++) if (L[i].beh === L[j].beh) { let d = 0; const a = sig[i], q = sig[j]; for (let k = 0; k < 48; k++) { const e = a[k] - q[k]; d += e * e; } pairs.push([d * Math.min(L[i].n, L[j].n), i, j]); }
      pairs.sort((a, b2) => a[0] - b2[0]); let left = L.length; const to = L.map((_, i) => i), find = (i) => { while (to[i] !== i) i = to[i]; return i; };
      for (const [, i, j] of pairs) { if (left <= limit) break; let a = find(i), q = find(j); if (a === q) continue; if (L[a].n < L[q].n) [a, q] = [q, a]; to[q] = a; L[a].n += L[q].n; L[a].use.push(...L[q].use); left--; info.merged++; }
      L = L.filter((_, i) => to[i] === i);
      if (L.length > limit) L = L.slice(0, limit);
    }
    L.forEach((u, k) => u.use.forEach(([f, i]) => maps[f][i] = k)); banks.push(L);
  }
  return { banks, maps, info, mapsOf: (k) => maps.filter((_, f) => own[f][0] === k) };
};
// animation: for every frame change, runs of [address lo, hi, count, tiles...] ended by FFFF
C.deltas = (maps, yo, still) => {
  const n = maps.length, tb = [], body = []; const at = 2 * n;
  for (let f = 0; f < n; f++) { const a = maps[f], b = maps[(f + 1) % n]; tb.push((at + body.length) & 255, (at + body.length) >> 8); let i = 0; const ch = (k) => a[k] !== b[k] && !(still && still[k]);
    while (i < b.length) { if (!ch(i)) { i++; continue; } let e = i + 1, last = i; while (e < b.length && e - i < 96 && e - last <= 4 && !(still && still[e])) { if (ch(e)) last = e; e++; } const c = last - i + 1, ad = 0x5800 + yo * 32 + i; body.push(ad & 255, ad >> 8, c, ...b.slice(i, i + c)); i = last + 1; } body.push(255, 255); }
  return tb.concat(body);
};
// ---------- model ----------
const z = (n, v = 0) => new Array(n).fill(v); C.z = z;
C.newBg = (kind, rows, extra) => Object.assign({ kind, ts: 0, frames: [kind === 'px' ? C.blankImg(256 * rows * 8) : z(32 * rows)], beh: kind === 'px' ? z(32 * rows) : null, spd: 15 }, extra);
C.newRoom = (p, name) => { const g = p.genre, r = C.newBg('tiles', C.rowsOf(g)); Object.assign(r, { name, music: 1, objs: [], ents: [] }); if (g === 3) r.walls = []; if (g < 2) Object.assign(r, { goal: 0, time: 0, start: { x: 16, y: 144 }, gx: 0, gy: 0 }); if (g === 2) Object.assign(r, { start: { x: 40, y: 112 }, ftop: 96, fbot: 124, spots: [], rules: [] }); return r; };
C.newTileset = (name) => ({ name, tiles: Array.from({ length: C.MAXT }, () => z(64, 1)), beh: z(C.MAXT) });
C.newEnemy = (name, w = 16, h = 16) => ({ name, pat: 0, spd: 2, hp: 1, shoot: 0, cad: 90, pts: 10, stomp: 1, ghost: 0, dmg: 1, cols: [8, 15], w, h, frames: [z(w * h), z(w * h)] });
C.defSettings = () => ({ lives: 3, energy: 4, sound: 1, cont: 2, inv: 80, hazard: 1, speed: 20, accel: 3, jump: 72, jumpHi: 92, grav: 4, fall: 72, glide: 10, fuel: 60, abil: [0, 0, 0, 0, 0, 0, 0, 1, 1, 1], shotV: 56, shotT: 40, shotMax: 2, ebV: 24, push: 1, throwV: 48, boxL: 4, boxR: 11, boxT: 2,
  hudTop: 0, hudBig: 1, hudShow: 15, trans: 1, transSpd: 0, titleRow: 3, startRow: 18, startFix: 0, recRow: 21, scoreRow: 13, splashT: 120, splashFx: 0, txt: [15, 1], hud: [15, 1], back: 1, textV: 1, hero: 1, heroV: 2, curV: 2, pan: [15, 4], startRoom: 0,
  pGrav: 5, pMax: 130, pBounce: 4, pFlip: 36, pFlipT: 0, pBump: 60, pSling: 80, pLaunch: 32, pBalls: 3, pSave: 8, pTilt: 3, pExtra: 5, pFric: 7, pBoost: 24, pHollow: 1, ptBump: 10, ptSling: 5, ptTarget: 20, ptBank: 10, ptLane: 10, ptLanes: 20, ptSpin: 10, ptHole: 10, ballStart: { x: 244, y: 150, room: 0 } });
C.SPR = { // sprite slots of each engine: [id, name, w, h, frames, frame names]
  plat: [['player', 'Jugador', 16, 16, 6, ['Quieto', 'Camina 1', 'Camina 2', 'Salta', 'Escala', 'Ataca / muere']], ['shot', 'Disparo', 16, 16, 1], ['eshot', 'Disparo enemigo', 16, 16, 1], ['mover', 'Plataforma móvil', 16, 16, 1], ['heavy', 'Caja pesada (empujar y jalar)', 16, 16, 1], ['light', 'Objeto ligero (cargar y aventar)', 16, 16, 1], ['blast', 'Explosión', 16, 16, 1]],
  adv: [['hero', 'Protagonista', 16, 32, 3, ['Quieto', 'Camina 1', 'Camina 2']], ['cursor', 'Puntero', 16, 16, 1]],
  pin: [['ball', 'Bola', 16, 16, 1], ['flipper', 'Flipper (el derecho es su espejo)', 32, 16, 3, ['Abajo', 'En medio', 'Arriba']]],
};
C.ONECOL = new Set(['shot', 'eshot', 'mover', 'blast', 'ball', 'flipper']);
C.SCREENS = [['splash', 'Splash (logo inicial)'], ['title', 'Título'], ['pause', 'Pausa'], ['over', 'Fin del juego'], ['win', 'Victoria']];
C.newProject = (genre) => {
  const p = { app: 'cvcreator', v: 1, genre, title: 'MI JUEGO', tilesets: [C.newTileset('General')], rooms: [], sprites: {}, enemies: [], items: [], flags: [], objArt: {}, screens: {}, settings: C.defSettings(), texts: {}, font: null };
  C.SPR[C.engineOf(genre)].forEach(([id, , w, h, n]) => p.sprites[id] = { cols: [15, 8], frames: Array.from({ length: n }, () => z(w * h)) });
  C.SCREENS.forEach(([k]) => p.screens[k] = Object.assign(C.newBg('tiles', 24), { on: k === 'title' ? 1 : 0 })); p.screens.story = [];
  p.heart = { full: z(256, 1), empty: z(256, 1) };
  C.objsOf(genre).forEach(o => p.objArt[o.t] = o.two ? [z(256), z(256)] : [z(256)]);
  MU.migrate(p); p.rooms.push(C.newRoom(p, genre === 3 ? 'Mesa' : genre === 2 ? 'Escena 1' : 'Pantalla 1')); return p;
};
C.normalize = (p) => {
  if (!p || p.app !== 'cvcreator' || !Array.isArray(p.rooms)) throw new Error('formato');
  const d = C.newProject(p.genre | 0); for (const k of Object.keys(d)) if (p[k] === undefined) p[k] = d[k];
  for (const k of ['settings', 'sprites', 'objArt', 'screens', 'heart']) for (const j of Object.keys(d[k])) if (p[k][j] === undefined) p[k][j] = d[k][j];
  p.rooms.forEach(r => { const n = C.newRoom(p, ''); for (const k of Object.keys(n)) if (r[k] === undefined) r[k] = n[k]; }); MU.migrate(p); return p;
};
C.imgsOf = (p) => [...p.rooms, ...C.SCREENS.map(([k]) => p.screens[k]), ...p.screens.story];
// abilities that appear as objects anywhere in the game (they need an icon in the HUD)
C.abilUsed = (p) => { const s = new Set(); if (p.genre < 2) p.rooms.forEach(r => r.objs.forEach(o => { if (o.t >= 16) s.add(o.t); })); return [...s].sort((a, b) => a - b); };
C.neighbours = (p, i) => { const r = p.rooms[i], f = (x, y) => { const k = p.rooms.findIndex(q => q.gx === x && q.gy === y); return k < 0 ? 255 : k; }; return p.genre === 1 ? [f(r.gx - 1, r.gy), f(r.gx + 1, r.gy), f(r.gx, r.gy - 1), f(r.gx, r.gy + 1)] : p.genre === 3 ? [255, 255, i > 0 ? i - 1 : 255, i < p.rooms.length - 1 ? i + 1 : 255] : [255, 255, 255, 255]; };
// enemy types of a room -> pattern slots (32x32 bosses take two)
C.roomSlots = (p, r) => { const s = [255, 255, 255, 255], map = {}; let n = 0; const kind = (r.ents || []).filter(e => e.t === 'enemy' || e.t === 'mover').map(e => e.i).concat((r.spots || []).filter(q => q.look === 2).map(q => q.chr)); [...new Set(kind)].forEach(i => { const e = p.enemies[i]; if (!e) return; const w = e.w === 32 && p.genre < 2 ? 2 : 1; if (n + w > 4) { map[i] = -1; return; } s[n] = i; map[i] = n; n += w; }); return { s, map, n }; };
// ---------- pinball walls: pieces that stay editable (points) and are drawn into the table when it is shown or exported ----------
// {s:'line'|'poly'|'arc'|'disc'|'rect', p:[x0,y0,x1,y1,...], th, c (colour), b (behaviour)}
C.WALLS = [['line', 'Pared recta', 2], ['arc', 'Pared curva', 3], ['poly', 'Bloque con puntas', 3], ['rect', 'Rectángulo', 2], ['disc', 'Poste / isla redonda', 2]];
C.wallPixels = (w) => { // list of y*256+x covered by the piece
  const on = new Set(), p = w.p, put = (x, y) => { x |= 0; y |= 0; if (x >= 0 && y >= 0 && x < 256 && y < 176) on.add(y * 256 + x); }, th = Math.max(1, w.th | 0 || 4), r = th / 2;
  const seg = (x0, y0, x1, y1) => { const n = Math.max(1, Math.ceil(Math.max(Math.abs(x1 - x0), Math.abs(y1 - y0)))); for (let i = 0; i <= n; i++) { const x = x0 + (x1 - x0) * i / n, y = y0 + (y1 - y0) * i / n; for (let yy = Math.floor(y - r); yy <= y + r; yy++) for (let xx = Math.floor(x - r); xx <= x + r; xx++) if ((xx + .5 - x) ** 2 + (yy + .5 - y) ** 2 <= r * r + .3) put(xx, yy); } };
  if (w.s === 'line') seg(p[0], p[1], p[2], p[3]);
  else if (w.s === 'arc') { let a = p[0], b = p[1]; for (let i = 1; i <= 24; i++) { const t = i / 24, u = 1 - t, x = u * u * p[0] + 2 * u * t * p[2] + t * t * p[4], y = u * u * p[1] + 2 * u * t * p[3] + t * t * p[5]; seg(a, b, x, y); a = x; b = y; } }
  else if (w.s === 'disc') { const R = Math.max(1.5, Math.hypot(p[2] - p[0], p[3] - p[1])); for (let y = Math.floor(p[1] - R); y <= p[1] + R; y++) for (let x = Math.floor(p[0] - R); x <= p[0] + R; x++) if ((x + .5 - p[0]) ** 2 + (y + .5 - p[1]) ** 2 <= R * R) put(x, y); }
  else if (w.s === 'rect') { const x0 = Math.min(p[0], p[2]), x1 = Math.max(p[0], p[2]), y0 = Math.min(p[1], p[3]), y1 = Math.max(p[1], p[3]); for (let y = y0; y < Math.max(y1, y0 + 1); y++) for (let x = x0; x < Math.max(x1, x0 + 1); x++) put(x, y); }
  else { const n = p.length / 2; let y0 = 1e9, y1 = -1e9; for (let i = 0; i < n; i++) { y0 = Math.min(y0, p[i * 2 + 1]); y1 = Math.max(y1, p[i * 2 + 1]); } for (let y = Math.floor(y0); y <= y1; y++) { const xs = []; for (let i = 0, j = n - 1; i < n; j = i++) { const ya = p[i * 2 + 1], yb = p[j * 2 + 1]; if ((ya > y + .5) !== (yb > y + .5)) xs.push(p[i * 2] + (y + .5 - ya) / (yb - ya) * (p[j * 2] - p[i * 2])); } xs.sort((a, b) => a - b); for (let i = 0; i + 1 < xs.length; i += 2) for (let x = Math.ceil(xs[i] - .5); x <= xs[i + 1] - .5; x++) put(x, y); } }
  return [...on];
};
// any background as plain colours: Uint8Array of 256 x rows*8 for one frame
C.fontPx = (p, i, fg, bg) => C.fontOf(p)[i].map(v => v ? fg : bg);
C.pixels = (p, r, f = 0) => {
  const s = r.frames[Math.min(f, r.frames.length - 1)]; if (r.kind === 'px') { const n = typeof s === 'string' ? s : ''; let len = 0; const re = /[a-p](\d*)/g; let m; while ((m = re.exec(n))) len += m[1] ? +m[1] : 1; return C.imgDec(n, len); }
  const rows = s.length >> 5, o = new Uint8Array(rows * 2048), T = (p.tilesets[r.ts | 0] || p.tilesets[0]).tiles, st = p.settings, fc = {};
  for (let i = 0; i < s.length; i++) { const v = s[i] | 0, t = v >= 192 ? fc[v] || (fc[v] = C.fontPx(p, v - 192, st.txt[0], st.txt[1])) : T[v] || T[0], b = (i >> 5) * 2048 + (i & 31) * 8; for (let y = 0; y < 8; y++) for (let x = 0; x < 8; x++) o[b + y * 256 + x] = t[y * 8 + x]; }
  return o;
};
const flatC = new WeakMap();
C.flat = (p, r) => {
  if (!r.walls || !r.walls.length) return r; const hol = p.settings.pHollow | 0, key = JSON.stringify([r.walls, r.kind, r.beh, hol]) + r.frames.join('|') + (r.kind === 'px' ? '' : p.tilesets[r.ts | 0].tiles.join() + p.tilesets[r.ts | 0].beh), hit = flatC.get(r); if (hit && hit.key === key) return hit.v;
  const beh = r.kind === 'px' ? r.beh.slice() : r.frames[0].map(t => p.tilesets[r.ts | 0].beh[t] | 0), ws = r.walls.map(w => [w, C.wallPixels(w)]);
  const frames = r.frames.map((_, f) => { const o = Uint8Array.from(C.pixels(p, r, f)); ws.forEach(([w, px]) => { px.forEach(i => o[i] = w.c); const seen = new Set(); px.forEach(i => { const k = i & ~7; if (seen.has(k)) return; seen.add(k);
      const n = z(16); let q = 0; for (let j = 0; j < 8; j++) if (!n[o[k + j]]++) q++; if (q < 3) return; n[w.c] = 0; const keep = n[hol] ? hol : n.indexOf(Math.max(...n)); for (let j = 0; j < 8; j++) if (o[k + j] !== keep) o[k + j] = w.c; }); }); return C.imgEnc(o); });
  ws.forEach(([w, px]) => { const n = z(704); px.forEach(i => n[(i >> 11) * 32 + ((i & 255) >> 3)]++); const need = w.b < 5 ? 20 : 1; n.forEach((v, i) => { if (v >= need) beh[i] = w.b; }); });
  const v = Object.assign({}, r, { kind: 'px', frames, beh, walls: null }); flatC.set(r, { key, v }); return v;
};
C.flatten = (p) => p.genre === 3 && p.rooms.some(r => r.walls && r.walls.length) ? Object.assign({}, p, { rooms: p.rooms.map(r => C.flat(p, r)) }) : p;
// ---------- pinball: the ball is where and as big as it is drawn ----------
// cx, cy: centre of the drawing; r: radius it collides with; want: radius of the drawing. A ball wider than its launch lane collides as wide as the lane.
// eight points around the ball, the same ones the engine asks for
C.ballPts = (k) => { const d = Math.round(k * .7071); return [0, -k, d, -d, k, 0, d, d, 0, k, -d, d, -k, 0, -d, -d]; };
// the table as the ball sees it: walls block, one-way gates do not
C.ballTable = (p) => {
  const hol = p.settings.pHollow | 0, b = p.settings.ballStart, n = p.rooms.length, home = Math.min(n - 1, b.room | 0), W = 256, H = 176;
  const wall = p.rooms.map((q) => { const m = C.flat(p, q), px = C.pixels(p, m, 0), o = new Uint8Array(W * H); for (let i = 0; i < o.length; i++) { const c = (i >> 11) * 32 + ((i & 255) >> 3), v = m.kind === 'px' ? m.beh[c] | 0 : p.tilesets[m.ts | 0].beh[m.frames[0][c]] | 0; o[i] = v >= 5 && px[i] && px[i] !== hol ? 1 : 0; } return o; });
  const free = (k, P, x, y) => { if (x < 4 || x > 251) return false; for (let i = 0; i < 16; i += 2) { const Y = y + P[i + 1], X = x + P[i]; if (X < 0 || X > 255 || Y >= 0 && Y < H && wall[k][Y * W + X]) return false; } return true; };
  const flips = p.rooms.map(q => q.ents.filter(e => e.t === 'flipL' || e.t === 'flipR')), any = flips.some(f => f.length);
  return {
    near: (r) => { const P = C.ballPts(r); let best = null, bd = 1e9; for (let dy = -24; dy <= 24; dy++) for (let dx = -24; dx <= 24; dx++) { const d = dx * dx + dy * dy, y = b.y + dy; if (d < bd && y >= 8 && y < H && free(home, P, b.x + dx, y)) { bd = d; best = [b.x + dx, y]; } } return best; },
    reach: (a, r) => { const P = C.ballPts(r), seen = p.rooms.map(() => new Uint8Array(W * H)), st = [[home, a[0], a[1]]]; seen[home][a[1] * W + a[0]] = 1;
      while (st.length) { const [k, x, y] = st.pop(); if (any ? flips[k].some(e => Math.abs(x - e.x) < 28 && Math.abs(y - e.y) < 14) : k === n - 1 && y >= H - 2) return true;
        for (const [dx, dy] of [[0, 1], [1, 0], [-1, 0], [0, -1]]) { let q = k, X = x + dx, Y = y + dy; if (Y < 0) { if (!q) continue; q--; Y = H - 1; } else if (Y >= H) { if (q === n - 1) continue; q++; Y = 0; } const i = Y * W + X; if (X < 0 || X > 255 || seen[q][i]) continue; seen[q][i] = 1; if (free(q, P, X, Y)) st.push([q, X, Y]); } }
      return false; },
  };
};
C.ballInfo = (p) => {
  const f = p.sprites.ball.frames[0]; let x0 = 16, x1 = -1, y0 = 16, y1 = -1; f.forEach((v, i) => { if (!v) return; const x = i & 15, y = i >> 4; x0 = Math.min(x0, x); x1 = Math.max(x1, x); y0 = Math.min(y0, y); y1 = Math.max(y1, y); });
  const empty = x1 < 0; if (empty) { x0 = y0 = 0; x1 = y1 = 7; }
  const want = Math.max(x1 - x0 + 1, y1 - y0 + 1) / 2, cx = Math.round((x0 + x1 + 1) / 2), cy = Math.round((y0 + y1 + 1) / 2); let r = Math.max(2, Math.min(6, Math.round(want))), lane = 99;
  // the biggest size, up to the one drawn, that gets from the plunger to the paddles through the walls of the table
  const T = C.ballTable(p), full = r; let at = null, out = false;
  for (let k = r; k >= Math.min(3, r) && !out; k--) { const a = T.near(k); if (!a) continue; if (!at) at = a; if (T.reach(a, k)) { r = k; at = a; out = true; } }
  if (!out) r = Math.min(r, 4); if (r < full) lane = r;
  return { cx, cy, r, want, lane, out, empty, x: at ? at[0] : p.settings.ballStart.x, y: at ? at[1] : p.settings.ballStart.y };
};
// ---------- review of a project: things that would break the game or surprise the player ----------
C.check = (p) => {
  p = C.flatten(p);
  const L = [], g = p.genre, R = C.rowsOf(g), say = (level, text, room, at) => L.push({ level, text, room, at }), beh = (r, x, y) => r.kind === 'px' ? r.beh[y * 32 + x] | 0 : p.tilesets[r.ts | 0].beh[r.frames[0][y * 32 + x]] | 0, wall = (v) => v >= 5 && v <= 10, st = p.settings;
  p.rooms.forEach((r, i) => {
    const N = `«${r.name}»`;
    if (g < 2) {
      const cx = r.start.x + 8 >> 3, cy = r.start.y + 8 >> 3; if (wall(beh(r, cx, cy)) && (g === 0 || i === (st.startRoom | 0))) say(2, `${N}: el inicio del jugador está dentro de una pared.`, i, [r.start.x, r.start.y]);
      if (r.objs.length > 24) say(2, `${N}: tiene ${r.objs.length} objetos y caben 24.`, i); if (r.ents.length > 10) say(2, `${N}: tiene ${r.ents.length} enemigos, cajas y plataformas; caben 10.`, i);
      if (g === 0 && r.goal < 3 && !r.objs.some(o => o.t === 5)) say(2, `${N}: no tiene salida, el nivel no se puede terminar.`, i);
      if ((r.goal === 2 || r.goal === 4) && !r.ents.some(e => e.t === 'enemy')) say(1, `${N}: pide eliminar enemigos pero no hay ninguno.`, i); if ((r.goal === 1 || r.goal === 3) && !r.objs.some(o => o.t === 1)) say(1, `${N}: pide juntar gemas pero no hay ninguna.`, i);
      if (r.objs.some(o => o.t === 12) && !r.objs.some(o => o.t === 11 || o.t === 13)) say(1, `${N}: hay una reja sin palanca ni placa que la abra.`, i);
      r.objs.forEach(o => { if (o.t === 9 && !p.rooms[o.to | 0]) say(2, `${N}: un portal lleva a una pantalla que ya no existe.`, i, [o.x * 8, o.y * 8]); });
      if (g === 1) { const nb = C.neighbours(p, i), side = (k, a, b, what, rows) => { const q = p.rooms[k]; let bad = 0; for (let j = 0; j < rows; j++) { const [x1, y1] = a(j), [x2, y2] = b(j); if (wall(beh(r, x1, y1)) !== wall(beh(q, x2, y2))) bad++; } if (bad) say(1, `${N} y «${q.name}»: la orilla ${what} no coincide en ${bad} ${bad === 1 ? 'casilla' : 'casillas'}; el jugador podría aparecer en una pared.`, i); };
        if (nb[1] < 255) side(nb[1], j => [31, j], j => [0, j], 'derecha', R); if (nb[3] < 255) side(nb[3], j => [j, R - 1], j => [j, 0], 'de abajo', 32); if (p.rooms.some((q, k) => k > i && q.gx === r.gx && q.gy === r.gy)) say(2, `${N}: hay otra pantalla en la misma casilla del mundo.`, i); }
    } else if (g === 2) {
      (r.rules || []).forEach((q, k) => { const w = `${N}, regla ${k + 1}`; if (q.verb !== 3 && !r.spots.some(s => s.id === q.spot)) say(2, `${w}: su zona ya no existe.`, i); if (!q.acts.length) say(1, `${w}: no hace nada.`, i); q.acts.forEach(a => { if (a[0] === 6 && !p.rooms[a[1] | 0]) say(2, `${w}: lleva a una escena que ya no existe.`, i); if ((a[0] === 2 || a[0] === 3) && !p.items[a[1] | 0]) say(2, `${w}: usa un objeto que ya no existe.`, i); }); });
      if (i && !p.rooms.some((q, k) => k !== i && (q.rules || []).some(u => u.acts.some(a => a[0] === 6 && (a[1] | 0) === i)))) say(1, `${N}: ninguna regla lleva a esta escena.`, i);
    } else {
      if (r.objs.length > 24) say(2, `${N}: tiene ${r.objs.length} piezas y caben 24.`, i); if (r.ents.filter(e => e.t[0] === 'f').length > 4) say(2, `${N}: caben 4 flippers.`, i);
      if (i === p.rooms.length - 1 && !r.ents.some(e => e.t === 'flipL' || e.t === 'flipR')) say(2, `${N}: no tiene flippers.`, i);
    }
  });
  if (g === 1 && !p.rooms.some(r => r.objs.some(o => o.t === 5) || r.goal > 2)) say(2, 'El mundo no tiene salida ni meta: el juego no se puede terminar.');
  if (g === 2 && !p.rooms.some(r => (r.rules || []).some(q => q.acts.some(a => a[0] === 8)))) say(1, 'Ninguna regla usa «Ganar el juego».');
  if (g === 3) { const b = st.ballStart, r = p.rooms[b.room | 0]; if (!r) say(2, 'El lanzador está en una mesa que ya no existe.'); else { const B = C.ballInfo(p); if (!B.out) say(1, 'La bola no puede llegar del resorte a los flippers: el carril está cerrado o es muy angosto.', b.room | 0, [b.x, b.y]); else if (Math.abs(B.x - b.x) > 5 || Math.abs(B.y - b.y) > 5) say(1, 'La bola empieza dentro de una pared: el juego la mueve al hueco más cercano.', b.room | 0, [b.x, b.y]); } }
  p.enemies.forEach(e => { if (g < 2 && e.shoot && e.cad < 20) say(1, `«${e.name}» dispara demasiado seguido.`); });
  return L;
};
// ---------- ROM ----------
C.build = (TPL, p, opt = {}) => {
  p = C.flatten(p);
  const g = p.genre, eng = C.engineOf(g), tpl = TPL[eng], st = p.settings, warn = [], R = C.rowsOf(g), yo = g < 2 && st.hudTop ? 2 : 0, back = st.back | 0;
  const home = Array.from(tpl), fix = [], blobs = []; const at = () => home.length;
  const u8 = (...v) => v.forEach(x => home.push((x | 0) & 255)), u16 = (v) => home.push(v & 255, (v >> 8) & 255);
  const blob = (data, gen) => { const key = gen ? null : data.join(); const o = blobs.find(b => b.key && b.key === key); if (o) return o; const b = { data, size: data.length, key, gen }; blobs.push(b); return b; };
  const far = (b, off = 0) => { if (!b) { u8(0, 0, 0); return; } fix.push({ at: at(), b, off }); u8(0, 0, 0); };
  const cfg = (k, v) => { const [o, s] = CFG.off[k], a = CFG.CFG_AT - 0x8000 + o; if (v && v.data) { fix.push({ at: a, b: v, off: 0 }); return; } if (Array.isArray(v)) { v.forEach((x, i) => home[a + i] = x & 255); return; } home[a] = v & 255; if (s > 1) home[a + 1] = (v >> 8) & 255; };
  const addr = () => 0x8000 + at();
  // ---- texts ----
  const T = Object.assign({}, C.DEF_TEXTS, Object.fromEntries(Object.entries(p.texts || {}).filter(e => e[1]))), strs = [], uniq = new Map();
  const raw = (s) => { strs.push(s); return strs.length - 1; }, encT = (s, n) => C.enc(C.clean(s, n || 30)).concat(255);
  C.TEXT_KEYS.forEach(k => raw(encT(k === 'title' ? p.title : T[k])));
  if (g === 2) { p.items.forEach(it => raw(encT(it.name, 12))); p.items.forEach(it => raw(wrap(it.desc || it.name, 30, 3))); }
  function wrap(s, w, h) { const o = []; let line = '', rows = 0; const nl = (last) => { o.push(...C.enc(line)); line = ''; if (last) return; rows++; if (rows === h) { rows = 0; o.push(253); } else o.push(254); }; String(s || '').split('\n').forEach((par, i, all) => { par.split(/\s+/).filter(Boolean).forEach(wd => { wd = C.clean(wd, w); if (line && line.length + 1 + wd.length > w) nl(); line += (line ? ' ' : '') + wd; }); if (i < all.length - 1) nl(); }); nl(true); o.push(255); return o; }
  const txt = (enc) => { const k = enc.join(); if (uniq.has(k)) return uniq.get(k); const i = raw(enc); uniq.set(k, i); return i; };
  // ---- tilesets ----
  let rooms = p.rooms, scr = C.SCREENS.map(([k]) => k).filter(k => p.screens[k].on).map(k => [k, p.screens[k]]).concat(p.screens.story.map((s, i) => ['story' + i, s]));
  const abil = C.abilUsed(p), hearts = g < 2 && st.hudBig && st.energy > 1, artOf = (t) => p.objArt[t] || [z(256)], solidObj = (t) => g < 2 && C.objDef(g, t).solid ? 11 : 0;
  // fixed drawings that share the pattern table with a background: hearts, objects, ability icons
  // colour 0 of an object = transparent: every piece is drawn over the colour that is behind it (one version per colour)
  const behindAt = (r, cx, cy) => C.behindAt(p, r, cx, cy);
  const onto = (a, bg) => a.map(v => v || bg), clear = (a) => a.includes(0), hudBg = st.hud[1] || 1;
  const keyOf = (t, art, r, x, y) => t + (art.some(clear) ? '_' + behindAt(r, x, y) : ''), objKey = (r, o) => keyOf('o' + o.t, artOf(o.t), r, o.x, o.y), itemKey = (r, s) => { const i = s.item | 0; return keyOf('i' + i, [(p.items[i] || { art: z(256) }).art], r, s.ax | 0, s.ay | 0); };
  const extras = (list) => { const tiles = [], beh = [], base = {}; if (hearts) { base.heart = 0; [p.heart.full, p.heart.empty].forEach(a => C.quad(a).forEach(t => { tiles.push(t); beh.push(0); })); }
    const add = (k, arts, bg, b) => { if (base[k] !== undefined) return; base[k] = tiles.length; arts.forEach(a => C.quad(onto(a, bg)).forEach(q => { if (clear(a)) C.fixRow8(q, bg); tiles.push(q); beh.push(b); })); };
    list.forEach(r => { if (g === 2) (r.spots || []).filter(s => s.look === 1).forEach(s => { const k = itemKey(r, s); add(k, [(p.items[s.item | 0] || { art: z(256) }).art], +k.split('_')[1] || 1, 0); }); else (r.objs || []).forEach(o => { const k = objKey(r, o); add(k, artOf(o.t), +k.split('_')[1] || 1, solidObj(o.t)); }); });
    abil.forEach(t => add('h' + t, artOf(t), hudBg, 0));
    return { tiles, beh, base }; };
  const hollow = (c) => c === 0 || c === (st.pHollow | 0);
  // pinball: one byte per cell that points to [behaviour, 8x8 mask]; masks follow the drawing
  const shapeOf = (r) => { const map = [], behs = [], ms = [], seen = new Map(), im = r.kind === 'px' ? C.imgDec(r.frames[0], 256 * 176) : null;
    for (let i = 0; i < 704; i++) { const cell = im ? 0 : r.frames[0][i] | 0, beh = im ? r.beh[i] | 0 : p.tilesets[r.ts | 0].beh[cell] | 0; if (!beh) { map.push(0); continue; }
      const px = im ? z(64).map((_, k) => im[((i >> 5) * 8 + (k >> 3)) * 256 + (i & 31) * 8 + (k & 7)]) : p.tilesets[r.ts | 0].tiles[cell] || z(64), m = []; for (let y = 0; y < 8; y++) { let v = 0; for (let x = 0; x < 8; x++) if (!hollow(px[y * 8 + x])) v |= 128 >> x; m.push(v); }
      const k = beh === 1 || (beh > 4 && m.every(v => !v)) ? z(8, 255) : beh < 5 ? z(8) : m, key = beh + ':' + k.join(); if (!seen.has(key)) { if (seen.size === 255) { warn.push(`«${r.name}»: hay demasiadas formas de pared distintas; algunas chocan como bloque entero.`); map.push(seen.get(beh + ':f') || 1); continue; } seen.set(key, seen.size + 1); behs.push(beh); ms.push(...k); } map.push(seen.get(key)); }
    return { nk: behs.length, b: blob([...map, ...behs, ...ms]) }; };
  // objects are drawn next to the tiles, so a tileset shared by many screens can overflow: it is then split between them, unseen by the artist
  { const need = (rs, ss) => { const u = new Set([0]); [...rs, ...ss.map(x => x[1])].forEach(r => r.frames.forEach(f => f.forEach(v => { if (v < C.MAXT) u.add(v | 0); }))); return u.size + extras(rs).tiles.length; }, limOf = (ss) => g === 2 && !ss.length ? 256 : 192, tilesets = p.tilesets.slice(), put = new Map(), base = p;
    p.tilesets.forEach((ts, k) => {
      const mine = (r) => r.kind !== 'px' && (r.ts | 0) === k, rs = rooms.filter(mine), ss = scr.filter(x => mine(x[1])); if (need(rs, ss) <= limOf(ss)) return;
      const groups = ss.length ? [{ rs: [], ss, ts: k }] : [];
      rs.forEach(r => { let q = groups.find(q => need([...q.rs, r], q.ss) <= limOf(q.ss)); if (!q && need([r], []) > limOf([])) { put.set(r, Object.assign({}, r, { kind: 'px', frames: r.frames.map((_, f) => C.imgEnc(C.pixels(base, r, f))), beh: r.frames[0].map(t => ts.beh[t] | 0) })); return; }
        if (!q) { groups.push(q = { rs: [], ss: [], ts: groups.length ? tilesets.length : k }); if (q.ts !== k) tilesets.push(ts); } q.rs.push(r); if (q.ts !== k) put.set(r, Object.assign({}, r, { ts: q.ts })); }); });
    if (put.size) { rooms = rooms.map(r => put.get(r) || r); p = Object.assign({}, p, { tilesets, rooms }); if (tilesets.length > 254) throw new Error('Hay demasiadas pantallas con objetos distintos.'); } }
  const tsInfo = p.tilesets.map((ts, k) => {
    const rs = rooms.filter(r => r.kind !== 'px' && (r.ts | 0) === k), ss = scr.filter(([, s]) => s.kind !== 'px' && (s.ts | 0) === k); if (!rs.length && !ss.length) return null;
    const used = new Set([0]); [...rs, ...ss.map(x => x[1])].forEach(r => r.frames.forEach(f => f.forEach(v => { if (v < C.MAXT) used.add(v | 0); }))); const ids = [...used].sort((a, b) => a - b), ex = extras(rs), map = {}; ids.forEach((v, i) => map[v] = i);
    const tiles = ids.map(i => { const t = ts.tiles[i].slice(); for (let y = 0; y < 8; y++) C.fixRow(t, y * 8); return t; }), n = ids.length, all = tiles.concat(ex.tiles), lim = g === 2 && !ss.length ? 256 : 192;
    if (all.length > lim) throw new Error(`El tileset «${ts.name}» necesita ${all.length} piezas (${n} tiles y ${ex.tiles.length} de objetos) y caben ${lim}. Usa menos tiles distintos o separa pantallas en otro tileset.`);
    const [P, K] = gfxOf(all), b = blob([...C.lz(P), ...C.lz(K)]), beh = ids.map(i => g === 2 ? 0 : ts.beh[i] | 0).concat(ex.beh), info = { map, n, ex, b, count: all.length };
    info.attr = addr(); if (g < 2) u8(...beh);
    return info;
  });
  // ---- backgrounds: writes the 16-byte bg_t and returns what the room needs to know ----
  let pool = null; const stillOf = (r) => { const s = z(32 * R); (r.objs || []).slice(0, 24).forEach(o => [0, 1, 32, 33].forEach(d => s[o.y * 32 + o.x + d] = 1)); return s; };
  const bgPrep = (r, rows, yoff, still, exList) => {
    const o = {}; let maps, limit = 192;
    if (r.kind === 'px') {
      const ex = extras(g === 3 && exList.length ? rooms : exList), nb = Math.ceil((rows + yoff) / 8); if (g === 2 && rows === 16) limit = 256; const free = limit - ex.tiles.length; let bm = null;
      if (g === 3 && exList.length) { if (!pool) { const L = rooms.filter(q => q.kind === 'px'), one = L.map(q => ({ frames: q.frames })), m = C.bitmap(one, rows, yoff, free, back, L.map(stillOf)); pool = m.info.merged ? {} : { L, m }; if (m.info.merged && L.length > 1) warn.push('Las dos pantallas de la mesa no comparten piezas (son demasiadas distintas): el cambio de pantalla tardará un poco.'); } if (pool.m) { bm = pool.m; maps = bm.mapsOf(pool.L.indexOf(r)); } }
      if (!bm) { bm = C.bitmap(g === 3 ? { frames: r.frames } : r, rows, yoff, free, back, still); maps = bm.maps; } o.info = bm.info; o.base = free; o.ex = ex;
      if (bm.info.merged) warn.push(`«${r.name || 'Pantalla'}»: la imagen usa demasiadas piezas distintas; se unieron ${bm.info.merged} casi iguales.`);
      const data = [], small = [], attr = []; for (let b = 0; b < nb; b++) { const L = bm.banks[b], tl = L.map(u => u.t), full = tl.concat(Array.from({ length: free - tl.length }, () => z(64, back)), ex.tiles), [P, K] = gfxOf(full); data.push(...C.lz(P, 1), ...C.lz(K, 1)); small.push(...C.lz(P), ...C.lz(K)); for (let i = 0; i < 192; i++) { const e = i >= free ? ex.beh[i - free] : L[i] ? L[i].beh : 0; attr.push(e | 0); } }
      while (attr.length < 576) attr.push(0);
      o.gfx = blob(data); o.gfx.small = small; if (exList.length && g < 2) o.attr = blob(attr); o.attrn = 192; o.ts = 255;
    } else { const ti = tsInfo[r.ts | 0]; maps = r.frames.slice(0, 4).map(f => f.map(v => v >= 192 ? v : ti.map[v | 0])); o.ti = ti; o.ts = r.ts | 0; o.base = ti.n; o.ex = ti.ex; o.attrn = ti.count & 255; }
    o.maps = maps; o.lzmap = blob(C.lz(maps[0].map(v => v & 255))); if (maps.length > 1) o.anim = blob(C.deltas(maps, yoff, still)); return o;
  };
  const bgOut = (r, o) => { u8(o.ts); far(o.gfx); far(o.lzmap); if (o.attr) far(o.attr); else { u8(0); u16(o.ti ? o.ti.attr : 0); } u8(o.attrn, o.maps.length, Math.max(1, r.spd | 0 || 15)); if (o.anim) far(o.anim); else u8(0, 0, 0); };
  // ---- enemy / character types ----
  const spFar = (px, w, h) => C.sprBytes(px, w, h), etGfx = p.enemies.map(e => blob([...spFar(e.frames[0], e.w, e.h), ...spFar(e.frames[1] || e.frames[0], e.w, e.h)]));
  cfg('etypes', addr());
  p.enemies.forEach((e, i) => { far(etGfx[i]); u8(e.cols[0], e.cols[1]); if (g < 2) u8(e.pat, C.SPDV[e.spd], Math.max(1, e.hp), e.shoot, Math.max(1, Math.min(255, e.cad)), Math.min(99, e.pts), (e.stomp ? 1 : 0) | (e.w === 32 ? 2 : 0) | (e.ghost ? 4 : 0), e.dmg || 1); else if (g === 3) u8(Math.min(99, e.pts)); });
  // ---- rooms ----
  const ptrs = []; let nid = 0; const visInit = z(32); let visN = 0; const visId = rooms.map(r => (r.spots || []).map(s => { const i = visN++; if (!s.hidden && i < 256) visInit[i >> 3] |= 1 << (i & 7); return i; })); if (visN > 255) throw new Error('Hay más de 255 zonas en total.');
  rooms.forEach((r, ri) => {
    if (g !== 1 && g !== 3) nid = 0; const still = z(32 * R), sl = C.roomSlots(p, r); if (Object.values(sl.map).includes(-1)) warn.push(`«${r.name}»: usa más tipos de enemigo de los que caben (4; uno de 32×32 cuenta doble).`);
    const objs = (r.objs || []).slice(0, 24); objs.forEach(o => [0, 1, 32, 33].forEach(d => still[o.y * 32 + o.x + d] = 1)); (r.spots || []).filter(s => s.look === 1).forEach(s => [0, 1, 32, 33].forEach(d => { const k = s.ay * 32 + s.ax + d; if (k < still.length) still[k] = 1; }));
    const beh = (i) => r.kind === 'px' ? r.beh[i] : (p.tilesets[r.ts | 0].beh[r.frames[0][i]] | 0); if (g < 2) for (let i = 0; i < still.length; i++) if (beh(i) === 9 || beh(i) === 10) still[i] = 1;
    const o = bgPrep(r, R, yo, still, [r]), ex = o.ex, tile = (q) => o.base + (ex.base[objKey(r, q)] | 0);
    let rulesAt = 0;
    if (g === 2) { const all = r.rules || [], by = []; all.forEach(q => { const sp = q.verb === 3 ? 255 : r.spots.findIndex(s => s.id === q.spot); if (sp < 0) return; const c = q.conds || [], cv = (k) => c[k] && c[k][0] ? [c[k][0], c[k][0] < 3 ? (c[k][1] | 0) + 1 : c[k][1] | 0] : [0, 0], b = [0, sp, q.verb, q.verb === 2 ? (q.item | 0) + 1 : 0, ...cv(0), ...cv(1)];
        (q.acts || []).forEach(a => { switch (a[0]) { case 1: b.push(1, txt(wrap(a[1], 30, 3))); break; case 2: case 3: b.push(a[0], (a[1] | 0) + 1); break; case 6: { const d = rooms[a[1] | 0]; if (!d) return; b.push(6, a[1] | 0, a[2] || d.start.x, a[3] || d.start.y); break; } case 10: case 11: { const t = String(a[1]).split(':'), q2 = rooms[+t[0]], k = q2 ? q2.spots.findIndex(s => s.id === +t[1]) : -1; if (k >= 0) b.push(a[0], visId[+t[0]][k]); break; } case 8: case 9: b.push(a[0], 0); break; case 12: b.push(12, (a[1] | 0) < 0 ? 255 : a[1] | 0); break; default: b.push(a[0], a[1] | 0); } }); b.push(0);
        if (b.length > 255) throw new Error(`«${r.name}»: una regla tiene demasiadas acciones.`); b[0] = b.length; by.push(b); }); rulesAt = addr(); by.forEach(b => u8(...b)); u8(0); }
    ptrs.push(addr()); bgOut(r, o); const mus = r.music < 0 || !p.music.songs[r.music] ? 255 : r.music, under = (q) => [0, 1, 32, 33].map(d => o.maps[0][q.y * 32 + q.x + d] | 0);
    if (g < 2) {
      const ents = (r.ents || []).filter(e => e.t !== 'enemy' || sl.map[e.i] >= 0).slice(0, 10), nb = C.neighbours(p, ri);
      u8(mus, r.goal | 0, r.time | 0, ...nb, r.start.x, r.start.y, ...sl.s, objs.length, ents.length, (r.gx | 0) & 15, (r.gy | 0) & 15, txt(encT(r.name || '', 28)), hearts ? o.base + ex.base.heart : 0); for (let a = 0; a < 10; a++) u8(ex.base['h' + (16 + a)] !== undefined ? o.base + ex.base['h' + (16 + a)] : 255);
      objs.forEach(q => { let a = 0, b = 0, c = 0; const t = q.t; if (t === 1) a = Math.max(1, q.n || 5); if (t === 3) a = q.n || 1; if (t === 8) a = q.n || 100; if (t === 9) { const d = rooms[q.to | 0]; a = d ? q.to | 0 : ri; b = q.tx === undefined ? (d || r).start.x >> 3 : q.tx; c = q.ty === undefined ? (d || r).start.y >> 3 : q.ty; } if (t === 10 || t >= 16) a = q.txt ? txt(wrap(q.txt, 28, 5)) : t === 10 ? txt(encT('...')) : 0; const id = nid < 255 ? nid++ : 255; if (id === 255) warn.push('Hay más de 255 objetos: los últimos reaparecen al volver a la pantalla.'); u8(t, q.x, q.y, tile(q), a, b, c, id, ...under(q)); });
      ents.forEach(e => { if (e.t === 'enemy') { const ty = p.enemies[e.i], v = ty.pat === 3; const id = ty.pat >= 10 && g === 1 ? (nid < 255 ? nid++ : 255) : 255; u8(sl.map[e.i], e.x, e.y, Math.min(255, (v ? e.y : e.x) + (e.r || 48)), e.d | 0, id); } else if (e.t === 'movh' || e.t === 'movv') { const v = e.t === 'movv'; u8(v ? 33 : 32, e.x, e.y, Math.min(v ? 170 : 240, (v ? e.y : e.x) + (e.r || 48)), e.v || 10, 255); } else u8(e.t === 'heavy' ? 40 : 41, e.x, e.y, e.t === 'light' && e.brk ? 1 : 0, 0, 255); });
    } else if (g === 2) {
      const spots = r.spots || []; u8(mus, r.start.x, r.start.y, r.ftop, r.fbot, spots.length, ...sl.s); u16(rulesAt);
      spots.forEach((s, k) => { const t = s.look === 1 ? o.base + ex.base[itemKey(r, s)] : 0, ch = s.look === 2 ? sl.map[s.chr] : -1; u8(s.x, s.y, s.x + s.w - 1, s.y + s.h - 1, s.wx || 0, s.wy || 0, txt(encT(s.name, 28)), visId[ri][k], t, ch === undefined || ch < 0 ? 255 : ch, s.look === 2 ? s.cx : s.ax | 0, s.look === 2 ? s.cy : s.ay | 0); });
    } else {
      const fl = (r.ents || []).filter(e => e.t === 'flipL' || e.t === 'flipR').slice(0, 4), mv = (r.ents || []).filter(e => e.t === 'mover' && sl.map[e.i] >= 0).slice(0, 4), nb = C.neighbours(p, ri);
      u8(mus, nb[2], nb[3], objs.length, fl.length, mv.length, ...sl.s); const sh = shapeOf(r); u8(sh.nk); far(sh.b);
      objs.forEach(q => u8(q.t, q.x, q.y, tile(q), q.t === 4 ? ((q.n | 0) & 7) * 2 : q.n | 0, 0, 0, nid < 255 ? nid++ : 255, ...under(q))); fl.forEach(e => u8(e.t === 'flipR' ? 1 : 0, e.x, e.y)); mv.forEach(e => u8(sl.map[e.i], e.x, e.y, Math.min(240, e.x + (e.r || 48)), e.v || 1));
    }
  });
  cfg('rooms', addr()); ptrs.forEach(u16); u8(...visInit);
  // ---- full screens ----
  const stillRows = (k) => { const s = z(768), row = (y) => { if (y < 24) for (let i = 0; i < 32; i++) s[y * 32 + i] = 1; }; if (k === 'title') { row(st.titleRow); row(st.startRow); row(st.recRow); } if (k === 'over' || k === 'win') row(st.scoreRow); return s; };
  const story = []; scr.forEach(([k, s]) => { const o = bgPrep(s, 24, 0, stillRows(k), []), a = addr(); bgOut(s, o); if (k.startsWith('story')) story.push(a); else cfg(k, a); });
  cfg('nStory', story.length); cfg('story', story.flatMap(a => [a & 255, a >> 8]));
  cfg('tsDir', addr()); tsInfo.forEach(t => far(t && t.b)); cfg('nTs', tsInfo.length);
  if (strs.length > 255) throw new Error(`Hay ${strs.length} textos distintos y caben 255.`);
  { let o = strs.length * 2; const tb = []; strs.forEach(s => { tb.push(o & 255, o >> 8); o += s.length; }); if (o > 0x3FC0) throw new Error('Los textos ocupan más de 16 KB.'); cfg('texts', blob(tb.concat(...strs))); }
  cfg('font', blob(C.fontOf(p).flatMap(t => { const o = []; for (let y = 0; y < 8; y++) { let v = 0; for (let x = 0; x < 8; x++) if (t[y * 8 + x]) v |= 128 >> x; o.push(v); } return o; })));
  const mus = opt.music || p.music, mdata = MU.serialize(mus, 0); if (mdata.length > 0x3FC0) throw new Error('La música y los efectos ocupan más de 16 KB.'); cfg('music', blob(mdata, (a) => MU.serialize(mus, a)));
  // ---- sprites and settings ----
  const S = (id) => p.sprites[id], sd = (id) => C.SPR[eng].find(s => s[0] === id), bytes = (id) => { const [, , w, h] = sd(id); return S(id).frames.flatMap(f => C.sprBytes(f, w, h)); }, one = (id) => { const [, , w, h] = sd(id); return S(id).frames.flatMap(f => { const b = C.sprBytes(f.map(v => v ? 1 : 0), w, h), o = []; for (let i = 0; i < b.length; i += 64) o.push(...b.slice(i, i + 32)); return o; }); };
  const c1 = (id) => S(id).cols[0], c2 = (id) => S(id).cols[1];
  if (g < 2) { cfg('plGfx', blob(bytes('player'))); cfg('plC1', c1('player')); cfg('plC2', c2('player')); cfg('misc', blob([...one('shot'), ...one('eshot'), ...one('mover'), ...bytes('heavy'), ...bytes('light'), ...one('blast')])); cfg('mc', [c1('shot'), c1('eshot'), c1('heavy'), c2('heavy'), c1('light'), c2('light'), c1('blast'), c1('mover')]); }
  else if (g === 2) { cfg('plGfx', blob(bytes('hero'))); cfg('plC1', c1('hero')); cfg('plC2', c2('hero')); cfg('misc', blob(bytes('cursor'))); cfg('mc', [c1('cursor'), c2('cursor')]); const its = p.items.slice(0, 40).flatMap(i => C.quad(onto(i.art, st.pan[1] || 1))); const [P, K] = gfxOf(its); cfg('itemGfx', blob([...C.lz(P), ...C.lz(K)])); }
  else { cfg('plGfx', blob(one('flipper'))); cfg('misc', blob([...one('ball'), ...one('flipper')])); cfg('mc', [c1('ball'), c1('flipper')]); const B = C.ballInfo(p), k = B.r; cfg('ballX', B.cx); cfg('ballY', B.cy); cfg('ballE', k - 4); cfg('ballPts', C.ballPts(k)); }
  const col = (a) => ((a[0] & 15) << 4) | (a[1] & 15), song = (i) => i === undefined || i < 0 || !mus.songs[i] ? 255 : i, A = p.music.assign;
  const V = { genre: g, boot: opt.boot | 0, bootArg: opt.arg | 0, nRooms: rooms.length, txtCol: col(st.txt), hudCol: col(st.hud), backdrop: back, splashT: st.splashT, splashFx: st.splashFx, titleRow: st.titleRow, startRow: st.startRow, startFix: st.startFix, recRow: g === 2 ? 24 : st.recRow, scoreRow: st.scoreRow, trans: st.trans, transSpd: st.transSpd, musTitle: song(A.title), musOver: song(A.gameover), musWin: song(A.win), musBoss: song(A.boss), sound: st.sound,
    pSpeed: st.speed, pAccel: st.accel, pJump: st.jump, pJumpHi: st.jumpHi, pGrav: st.grav, pFall: st.fall, glide: st.glide, fuel: st.fuel, lives: st.lives, energy: st.energy, invT: st.inv, abil: st.abil.reduce((a, v, i) => a | (v ? 1 << i : 0), 0), shotV: st.shotV, shotT: st.shotT, shotMax: st.shotMax, hazard: st.hazard, hbL: st.boxL, hbR: st.boxR, hbY: st.boxT, hudTop: st.hudTop, hudBig: st.hudBig, hudShow: st.hudShow, start: Math.min(rooms.length - 1, st.startRoom | 0), contN: st.cont, ebV: st.ebV, pushV: st.push, throwV: st.throwV,
    nItems: p.items.length, hero: st.hero ? (g === 2 && S('hero').frames.every(f => f.slice(0, 256).every(v => !v)) ? 2 : 1) : 0, heroV: st.heroV, curV: st.curV, panCol: col(st.pan), typeT: st.textV, startX: 0, startY: 0, pinGrav: st.pGrav, pinMax: st.pMax, pinBounce: st.pBounce, pinFlip: st.pFlip, pinFlipT: st.pFlipT, pinBump: st.pBump, pinSling: st.pSling, pinLaunch: st.pLaunch, pinBalls: st.pBalls, pinSave: st.pSave, pinTilt: st.pTilt, pinExtra: ((st.pExtra / 10 | 0) << 4) | st.pExtra % 10, pinFric: st.pFric, pinBoost: st.pBoost,
    ptBump: st.ptBump, ptSling: st.ptSling, ptTarget: st.ptTarget, ptBank: st.ptBank, ptLane: st.ptLane, ptLanes: st.ptLanes, ptSpin: st.ptSpin, ptHole: st.ptHole };
  if (g === 3) { V.start = Math.min(rooms.length - 1, st.ballStart.room | 0); const B = C.ballInfo(p); V.startX = B.x; V.startY = B.y; }
  Object.entries(V).forEach(([k, v]) => cfg(k, v));
  // ---- layout: everything in 32 KB if it fits, otherwise a MegaCart (last 16 KB fixed, the rest switched) ----
  const TOP = 0x7FC0; if (home.length > TOP) throw new Error('Demasiadas pantallas y objetos: los datos principales pasan de 32 KB. Quita pantallas, objetos o reglas.');
  // big drawings come in two packings: the quick one, or the small one when that keeps the game in 32 KB
  if (home.length + blobs.reduce((a, b) => a + b.size, 0) > TOP && home.length + blobs.reduce((a, b) => a + (b.small ? b.small.length : b.size), 0) <= TOP) blobs.forEach(b => { if (b.small) { b.data = b.small; b.size = b.small.length; } });
  const total = blobs.reduce((a, b) => a + b.size, 0), BK = 0x3FC0; let banks = [], homeEnd = home.length; const mega = home.length + total > TOP;
  if (!mega) blobs.forEach(b => { b.bank = 0; b.at = 0x8000 + homeEnd; homeEnd += b.size; });
  else { let free = TOP - homeEnd; [...blobs].sort((a, b) => b.size - a.size).forEach(b => { let k = banks.findIndex(q => q.free >= b.size); if (k < 0 && b.size <= free) { b.bank = 0; b.at = 0x8000 + homeEnd; homeEnd += b.size; free -= b.size; return; } if (k < 0) { banks.push({ free: BK, list: [] }); k = banks.length - 1; } b.bank = k + 1; b.at = 0xC000 + BK - banks[k].free; banks[k].free -= b.size; banks[k].list.push(b); }); }
  let nb = 2; if (mega) { nb = 8; while (nb < banks.length + 2) nb *= 2; if (nb > 64) throw new Error('El juego pasa de 1 MB.'); }
  home[CFG.CFG_AT - 0x8000 + CFG.off.bankBase[0]] = mega ? 256 - nb : 0xC0;
  fix.forEach(f => { const a = f.b.at + f.off; if (f.near) { home[f.at] = a & 255; home[f.at + 1] = a >> 8; } else { home[f.at] = f.b.bank; home[f.at + 1] = a & 255; home[f.at + 2] = a >> 8; } });
  const H = new Uint8Array(0x8000).fill(0xFF); H.set(home); blobs.forEach(b => { b.out = b.gen ? b.gen(b.at) : b.data; if (!b.bank) H.set(b.out, b.at - 0x8000); });
  let rom = H; if (mega) { rom = new Uint8Array(nb * 0x4000).fill(0xFF); rom.set(H.subarray(0x4000), 0); rom.set(H.subarray(0, 0x4000), (nb - 1) * 0x4000); blobs.forEach(b => { if (b.bank) rom.set(b.out, b.bank * 0x4000 + b.at - 0xC000); }); }
  C.last = { size: rom.length, code: tpl.length, home: home.length, data: total, used: home.length + total, mega, warn: [...new Set(warn)], tiles: tsInfo.map(t => t ? t.count : 0) };
  return rom;
};
root.CVCore = C; if (typeof module !== 'undefined') module.exports = C;
})(typeof window !== 'undefined' ? window : globalThis);
