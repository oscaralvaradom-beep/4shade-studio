// ---------------- sound workspace: tracker, instruments, SFX designer ----------------
S.snd = { mode: 'song', song: 0, pos: 0, row: 0, ch: 0, col: 0, oct: 4, ins: 1, sfx: 0, step: 1, insEd: 1 };
const MUS = () => S.p.music;
const hexs = (v) => (v | 0).toString(16).toUpperCase();
function curSong() { const m = MUS(); if (!m.songs.length) return null; S.snd.song = Math.max(0, Math.min(S.snd.song, m.songs.length - 1)); return m.songs[S.snd.song]; }
function curPatIdx() { const s = curSong(); if (!s || !s.order.length) return -1; S.snd.pos = Math.max(0, Math.min(S.snd.pos, s.order.length - 1)); return s.order[S.snd.pos]; }
function curPat() { const i = curPatIdx(); return i >= 0 ? MUS().patterns[i] : null; }
function insOf(i) { return MUS().instruments[(i | 0) - 1]; }
const KEYNOTE = { KeyZ: 0, KeyS: 1, KeyX: 2, KeyD: 3, KeyC: 4, KeyV: 5, KeyG: 6, KeyB: 7, KeyH: 8, KeyN: 9, KeyJ: 10, KeyM: 11, Comma: 12, KeyL: 13, Period: 14,
  KeyQ: 12, Digit2: 13, KeyW: 14, Digit3: 15, KeyE: 16, KeyR: 17, Digit5: 18, KeyT: 19, Digit6: 20, KeyY: 21, Digit7: 22, KeyU: 23, KeyI: 24, Digit9: 25, KeyO: 26, Digit0: 27, KeyP: 28 };
const SFX_USE = ['Cuando el jugador salta.', 'Al disparar.', 'Cuando un golpe no alcanza a vencer al enemigo.', 'Al perder una vida o vencer a un enemigo.', 'Al tomar una gema o encender una luz.', 'Al tomar una llave.', 'Al obtener energía, vida o habilidad, y al llegar a un punto de control.', 'Al abrir puertas, usar palancas y portales.', 'Al aventar un objeto.', 'Cuando te lastiman.', 'Al terminar un nivel.', 'Al pulsar un botón en el título.', 'Con cada letra de los diálogos.', 'Al golpear un bumper o slingshot.', 'Al mover un flipper.', 'Al golpear un blanco o un girador.', 'Al lanzar la bola.', 'Cuando la bola se pierde.', 'Al completar un grupo de blancos o luces.'];
const SWEEPS = [[0, 'Sin barrido'], [-16, 'Sube rápido'], [-8, 'Sube'], [-3, 'Sube lento'], [18, 'Baja rápido'], [9, 'Baja'], [3, 'Baja lento']];
const LOOPN = (s) => [[255, 'Tocar una vez y parar'], ...s.order.map((_, i) => [i, i ? 'Repetir desde la posición ' + (i + 1) : 'Repetir desde el inicio'])];

function sndNewPattern() { const m = MUS(); if (m.patterns.length >= MU.MAX_PATS) { toast('Máximo 64 patrones'); return -1; } m.patterns.push({ rows: MU.blankPat() }); return m.patterns.length - 1; }
function sndAct(a, el) {
  const m = MUS(), s = curSong();
  switch (a) {
    case 'addSong': { if (m.songs.length >= MU.MAX_SONGS) return toast('Máximo 16 canciones'); commit(); const pi = sndNewPattern(); if (pi < 0) return; m.songs.push({ name: 'Canción ' + (m.songs.length + 1), tempo: 6, order: [pi], loop: 0 }); S.snd.song = m.songs.length - 1; S.snd.pos = 0; S.snd.mode = 'song'; break; }
    case 'delSong': { if (!s) return; commit(); const k = S.snd.song; m.songs.splice(k, 1);
      const fix = (v) => v === k ? -1 : v > k ? v - 1 : v; Object.keys(m.assign).forEach(q => m.assign[q] = fix(m.assign[q])); S.p.rooms.forEach(st => { st.music = fix(st.music === undefined ? -1 : st.music); (st.rules || []).forEach(q => q.acts.forEach(a => { if (a[0] === 12) a[1] = fix(a[1] | 0); })); }); S.snd.song = Math.max(0, k - 1); break; }
    case 'dupSong': { if (!s || m.songs.length >= MU.MAX_SONGS) return; commit(); m.songs.push(JSON.parse(JSON.stringify(Object.assign({}, s, { name: (s.name + ' copia').slice(0, 20) })))); S.snd.song = m.songs.length - 1; break; }
    case 'ordNew': { if (!s) return; commit(); const pi = sndNewPattern(); if (pi < 0) return; s.order.splice(S.snd.pos + 1, 0, pi); S.snd.pos++; break; }
    case 'ordDup': { if (!s) return; const P = curPat(); if (!P) return; commit(); const pi = sndNewPattern(); if (pi < 0) return; m.patterns[pi] = JSON.parse(JSON.stringify(P)); s.order.splice(S.snd.pos + 1, 0, pi); S.snd.pos++; break; }
    case 'ordRep': { if (!s || s.order.length >= 64) return; commit(); s.order.splice(S.snd.pos + 1, 0, s.order[S.snd.pos]); S.snd.pos++; break; }
    case 'ordDel': { if (!s || s.order.length <= 1) return toast('Una canción necesita al menos un patrón'); commit(); s.order.splice(S.snd.pos, 1); if (s.loop !== 255 && s.loop >= s.order.length) s.loop = 0; S.snd.pos = Math.max(0, S.snd.pos - 1); break; }
    case 'ordL': case 'ordR': { if (!s) return; const i = S.snd.pos, j = i + (a === 'ordL' ? -1 : 1); if (j < 0 || j >= s.order.length) return; commit(); [s.order[i], s.order[j]] = [s.order[j], s.order[i]]; S.snd.pos = j; break; }
    case 'patClear': { const P = curPat(); if (!P) return; commit(); P.rows = MU.blankPat(); break; }
    case 'chClear': { const P = curPat(); if (!P) return; commit(); for (let r = 0; r < 32; r++) P.rows[r * 4 + S.snd.ch] = [0, 0, 0, 0]; break; }
    case 'patUp': case 'patDown': { const P = curPat(); if (!P) return; commit(); const d = a === 'patUp' ? 1 : -1; P.rows.forEach((c, i) => { if ((i & 3) === S.snd.ch && c[0] && c[0] !== 0x7F) { const lim = (i & 3) === 3 ? 6 : 72; c[0] = Math.max(1, Math.min(lim, c[0] + ((i & 3) === 3 ? -d : d))); } }); break; }
    case 'playSong': sndPlay('song'); return;
    case 'playFrom': sndPlay('from'); return;
    case 'playPat': sndPlay('pat'); return;
    case 'stop': sndStop(); return;
    case 'noteOff': sndEnter(0x7F); return;
    case 'clearCell': sndClear(); return;
    case 'octDn': S.snd.oct = Math.max(2, S.snd.oct - 1); renderShelf(); renderHeader(); return;
    case 'octUp': S.snd.oct = Math.min(6, S.snd.oct + 1); renderShelf(); renderHeader(); return;
    case 'playSfx': sndPlay('sfx'); return;
    case 'insTry': { const I = insOf(S.snd.insEd); const ch = I.type === 2 ? 3 : 0; sndPreviewNote(ch, ch === 3 ? 2 : MU.note('C' + S.snd.oct), S.snd.insEd); return; }
    case 'insAdd': { if (m.instruments.length >= MU.MAX_INS) return; commit(); m.instruments.push(Object.assign(JSON.parse(JSON.stringify(insOf(S.snd.insEd) || m.instruments[0])), { name: 'Instrumento ' + (m.instruments.length + 1) })); S.snd.insEd = S.snd.ins = m.instruments.length; break; }
    case 'insReset': { commit(); const d = MU.defaultInstruments()[S.snd.insEd - 1]; if (d) Object.assign(insOf(S.snd.insEd), d); break; }
    case 'sfxTpl': { commit(); m.sfx[S.snd.sfx] = sfxTemplate(el.dataset.tpl); sndPlay('sfx'); break; }
    case 'sfxReset': { commit(); m.sfx[S.snd.sfx] = MU.defaultSfx()[S.snd.sfx]; break; }
    default: return;
  }
  dirty(); renderAll();
}
function sfxTemplate(t) {
  const Rn = Math.random, ri = (a, b) => a + Math.floor(Rn() * (b - a + 1)), P = (len, note, vol, step, sweep = 0) => ({ len, note, vol, step, dir: 0, sweep }), N = (len, note, vol, step) => ({ len, note, vol, step, dir: 0, sweep: 0 });
  switch (t) {
    case 'laser': { const n = ri(56, 66); return { ch: 1, steps: [P(2, n, 12, 1, 9), P(2, n - 5, 9, 1, 9), P(3, n - 10, 6, 1, 9)] }; }
    case 'boom': return { ch: 3, steps: [N(3, 1, 15, 3), N(8, 2, 13, 4), N(ri(10, 18), 3, 10, 5)] };
    case 'coin': { const n = ri(54, 62); return { ch: 1, steps: [P(4, n, 11, 0), P(10, n + 5, 11, 2)] }; }
    case 'hit': return { ch: 3, steps: [N(2, ri(1, 2), 14, 1), N(4, 3, 9, 2)] };
    case 'jump': { const n = ri(32, 42); return { ch: 1, steps: [P(3, n, 11, 0, -14), P(3, n + 5, 10, 0, -10), P(5, n + 9, 9, 2, -8)] }; }
    case 'power': { const n = ri(42, 50); return { ch: 1, steps: [0, 4, 7, 12, 16].map((d, i) => P(i < 4 ? 3 : 10, n + d, 12, i < 4 ? 0 : 3)) }; }
    case 'alarm': { const n = ri(38, 46); return { ch: 1, steps: [P(6, n, 12, 0), P(6, n + 5, 12, 0), P(6, n, 12, 0), P(6, n + 5, 12, 0), P(12, n, 12, 4)] }; }
    default: { const noise = Rn() < .35, n = ri(2, 6); return { ch: noise ? 3 : 1, steps: Array.from({ length: n }, () => noise ? N(ri(1, 8), ri(1, 6), ri(6, 15), ri(0, 5)) : P(ri(1, 6), ri(24, 68), ri(6, 15), ri(0, 5), SWEEPS[ri(0, 6)][0])) }; }
  }
}
// ---- note entry ----
function sndMove(dr, dc) {
  const q = S.snd;
  if (dr) { q.row = (q.row + dr + 32) % 32; }
  if (dc) { let idx = q.ch * 4 + q.col + dc; idx = (idx + 16) % 16; q.ch = idx >> 2; q.col = idx & 3; }
  sndPaintCursor();
}
function sndEnter(n) {
  const P = curPat(); if (!P) return; const q = S.snd; commit();
  const c = P.rows[q.row * 4 + q.ch];
  if (n === 0x7F) { c[0] = 0x7F; c[1] = 0; }
  else {
    let note = n, ins = q.ins;
    if (q.ch === 3) { note = MU.noiseFromNote(n); if (!insOf(ins) || insOf(ins).type !== 2) { const k = MUS().instruments.findIndex(I => I.type === 2); ins = k >= 0 ? k + 1 : ins; } }
    else if (insOf(ins) && insOf(ins).type !== 0) { const k = MUS().instruments.findIndex(I => I.type === 0); ins = k >= 0 ? k + 1 : ins; }
    c[0] = note; c[1] = ins;
    if (!sndPlaying()) sndPreviewNote(q.ch, note, ins);
  }
  q.row = (q.row + q.step) % 32; dirty(); sndRenderView();
}
function sndClear() {
  const P = curPat(); if (!P) return; const q = S.snd; commit();
  const c = P.rows[q.row * 4 + q.ch];
  if (q.col === 0) { c[0] = 0; c[1] = 0; } else if (q.col === 1) c[1] = 0; else { c[2] = 0; c[3] = 0; }
  q.row = (q.row + q.step) % 32; dirty(); sndRenderView();
}
function sndHex(d) {
  const P = curPat(); if (!P) return; const q = S.snd; commit();
  const c = P.rows[q.row * 4 + q.ch];
  if (q.col === 1) { c[1] = d; if (d && insOf(d)) q.ins = d; }
  else if (q.col === 2) c[2] = d;
  else if (q.col === 3) c[3] = ((c[3] << 4) | d) & 0xFF;
  if (q.col !== 3) q.row = (q.row + q.step) % 32;
  dirty(); sndRenderView();
}
function sndKey(e) {
  const q = S.snd;
  if (e.code === 'Space') { e.preventDefault(); if (sndPlaying()) sndStop(); else sndPlay(q.mode === 'sfx' ? 'sfx' : 'pat'); return true; }
  if (q.mode !== 'song') return false;
  const mv = { ArrowUp: [-1, 0], ArrowDown: [1, 0], ArrowLeft: [0, -1], ArrowRight: [0, 1] }[e.key];
  if (mv) { e.preventDefault(); sndMove(mv[0], mv[1]); return true; }
  if (e.key === 'Tab') { e.preventDefault(); q.ch = (q.ch + (e.shiftKey ? 3 : 1)) % 4; q.col = 0; sndPaintCursor(); return true; }
  if (e.key === 'PageUp' || e.key === 'PageDown') { e.preventDefault(); const s = curSong(); if (s) { q.pos = Math.max(0, Math.min(s.order.length - 1, q.pos + (e.key === 'PageUp' ? -1 : 1))); renderAll(); } return true; }
  if (e.key === 'Delete' || e.key === 'Backspace') { e.preventDefault(); sndClear(); return true; }
  if (e.key === '+' || e.code === 'NumpadAdd') { sndAct('octUp'); return true; }
  if (e.key === '-' || e.code === 'NumpadSubtract') { sndAct('octDn'); return true; }
  if (q.col === 0) {
    if (e.code === 'Digit1' || e.code === 'Backquote') { e.preventDefault(); sndEnter(0x7F); return true; }
    const k = KEYNOTE[e.code]; if (k !== undefined) { e.preventDefault(); const n = (q.oct - 2) * 12 + k + 1; if (n >= 1 && n <= 72) sndEnter(n); return true; }
  } else if (/^[0-9a-fA-F]$/.test(e.key)) { e.preventDefault(); sndHex(parseInt(e.key, 16)); return true; }
  return false;
}
// ---- views ----
function sndTrackerHTML() {
  const s = curSong(), P = curPat();
  if (!s || !P) return `<div class="hint" style="padding:20px">No hay canciones. Crea una con «+ Nueva canción» en la lista de la izquierda.</div>`;
  const q = S.snd;
  let h = `<div class="trk"><div class="trow th"><span class="rn">#</span>${MU.CH_NAMES.map((n, c) => `<span class="tc${q.ch === c ? ' chon' : ''}" data-tch="${c}">${n}</span>`).join('')}</div>`;
  for (let r = 0; r < 32; r++) {
    h += `<div class="trow${r % 8 === 0 ? ' bar' : r % 4 === 0 ? ' beat' : ''}" data-tr="${r}"><span class="rn">${String(r).padStart(2, '0')}</span>`;
    for (let c = 0; c < 4; c++) {
      const x = P.rows[r * 4 + c];
      h += `<span class="tc"><i data-tq="${r},${c},0" class="tn${x[0] === 0x7F ? ' off' : x[0] ? ' on' : ''}">${MU.noteName(x[0], c)}</i><i data-tq="${r},${c},1" class="ti">${x[1] ? hexs(x[1]) : '·'}</i><i data-tq="${r},${c},2" class="tf">${x[2] ? hexs(x[2]) : '·'}</i><i data-tq="${r},${c},3" class="tp">${x[2] || x[3] ? hexs(x[3]).padStart(2, '0') : '··'}</i></span>`;
    }
    h += '</div>';
  }
  return h + '</div>';
}
function sndSfxHTML() {
  const x = MUS().sfx[S.snd.sfx];
  return `<div class="sfxv"><div class="sfxh"><b>${MU.SFX_NAMES[S.snd.sfx]}</b><span>${SFX_USE[S.snd.sfx]}</span></div>
    <div class="gl">Tono ${x.ch === 3 ? '(ruido: 1 agudo, 2 medio, 3 grave, 4 a 6 zumbidos)' : ''}</div><canvas class="sg" data-g="note" width="512" height="150"></canvas>
    <div class="gl">Volumen</div><canvas class="sg" data-g="vol" width="512" height="90"></canvas>
    <div class="gl">Duración de cada paso</div><canvas class="sg" data-g="len" width="512" height="70"></canvas>
    <div class="hint">Cada columna es un paso del efecto (hasta 16). Arrastra el dedo o el ratón sobre las barras para dibujarlas. Las columnas grises están apagadas: sube «Pasos» a la derecha para usarlas. Un cuadro = 1/60 de segundo.</div></div>`;
}
const SG = { note: [1, 72], vol: [0, 15], len: [1, 20] };
function sndDrawGraphs() {
  const x = MUS().sfx[S.snd.sfx]; if (!x) return;
  $$('#sndview canvas.sg').forEach(cn => {
    const g = cn.dataset.g, c2 = cn.getContext('2d'), W = cn.width, H = cn.height, cw = W / 16, [lo, hi0] = SG[g], hi = g === 'note' && x.ch === 3 ? 6 : hi0;
    c2.fillStyle = TC('#1b1b1b'); c2.fillRect(0, 0, W, H);
    for (let i = 0; i < 16; i++) {
      const st = x.steps[i]; c2.fillStyle = i % 2 ? '#222' : '#262626'; c2.fillRect(i * cw, 0, cw, H);
      if (!st) { c2.fillStyle = TC('#2e2e2e'); c2.fillRect(i * cw + 2, H - 4, cw - 4, 2); continue; }
      let v = g === 'note' ? st.note : st[g]; if (g === 'note' && x.ch === 3) v = 7 - v;
      const f = Math.max(0, Math.min(1, (v - lo) / (hi - lo))), bh = Math.max(3, f * (H - 6));
      c2.fillStyle = g === 'note' ? '#f08a24' : g === 'vol' ? '#6cc3ff' : '#9ad07a'; c2.fillRect(i * cw + 3, H - bh, cw - 6, bh);
      c2.fillStyle = '#ddd'; c2.font = '11px sans-serif'; c2.textAlign = 'center';
      c2.fillText(g === 'note' ? (x.ch === 3 ? st.note : MU.noteName(st.note, 0)) : String(st[g]), i * cw + cw / 2, 12);
    }
  });
}
let sgDrag = null;
function sgPoint(e) {
  const cn = sgDrag; if (!cn) return; const x = MUS().sfx[S.snd.sfx]; const r = cn.getBoundingClientRect();
  const i = Math.floor((e.clientX - r.left) / r.width * 16), fy = 1 - (e.clientY - r.top) / r.height; if (i < 0 || i >= 16) return;
  const st = x.steps[i]; if (!st) return; const g = cn.dataset.g, [lo, hi0] = SG[g], hi = g === 'note' && x.ch === 3 ? 6 : hi0;
  let v = Math.round(lo + Math.max(0, Math.min(1, fy)) * (hi - lo));
  if (g === 'note') st.note = x.ch === 3 ? Math.max(1, Math.min(6, 7 - v)) : v; else st[g] = v;
  sndDrawGraphs();
}
function sndRenderView() {
  let el = $('#sndview');
  if (S.ws !== 'sound') { if (el) el.style.display = 'none'; return; }
  if (!el) { el = document.createElement('div'); el.id = 'sndview'; $('#vpwrap').appendChild(el); sndWire(el); }
  el.style.display = '';
  const st = el.scrollTop;
  el.innerHTML = S.snd.mode === 'sfx' ? sndSfxHTML() : sndTrackerHTML();
  el.scrollTop = st;
  if (S.snd.mode === 'sfx') sndDrawGraphs(); else sndPaintCursor();
}
function sndPaintCursor() {
  const el = $('#sndview'); if (!el) return; const q = S.snd;
  $$('.cur, .crow', el).forEach(n => n.classList.remove('cur', 'crow'));
  const r = el.querySelector(`[data-tr="${q.row}"]`); if (r) r.classList.add('crow');
  const c = el.querySelector(`[data-tq="${q.row},${q.ch},${q.col}"]`); if (c) { c.classList.add('cur'); const rr = c.getBoundingClientRect(), er = el.getBoundingClientRect(); if (rr.top < er.top + 24 || rr.bottom > er.bottom) c.scrollIntoView({ block: 'nearest' }); }
  $$('[data-tch]', el).forEach(n => n.classList.toggle('chon', +n.dataset.tch === q.ch));
}
function sndWire(el) {
  el.addEventListener('pointerdown', e => {
    const t = e.target.closest('[data-tq]'); if (t) { const [r, c, k] = t.dataset.tq.split(',').map(Number); Object.assign(S.snd, { row: r, ch: c, col: k }); sndPaintCursor(); return; }
    const h = e.target.closest('[data-tch]'); if (h) { S.snd.ch = +h.dataset.tch; S.snd.col = 0; sndPaintCursor(); return; }
    const g = e.target.closest('canvas.sg'); if (g) { commit(); sgDrag = g; g.setPointerCapture(e.pointerId); sgPoint(e); e.preventDefault(); }
  });
  el.addEventListener('pointermove', e => { if (sgDrag) sgPoint(e); });
  el.addEventListener('pointerup', () => { if (sgDrag) { sgDrag = null; dirty(); renderProps(); } });
}
// ---- header / shelf / outliner / props ----
function sndHeader() {
  const s = curSong(), q = S.snd, pl = sndPlaying();
  if (q.mode === 'sfx') return `<span class="t">Efecto: ${esc(MU.SFX_NAMES[q.sfx])}</span><span class="m">${MUS().sfx[q.sfx].steps.length} pasos · ${MUS().sfx[q.sfx].ch === 3 ? 'canal de ruido' : 'canal de tono'}</span><span class="sp"></span><button class="btn pri" data-sa="playSfx">▶ Escuchar</button><button class="btn" data-sa="stop">■ Parar</button>`;
  if (!s) return `<span class="t">Sonido</span><span class="m">sin canciones</span><span class="sp"></span>`;
  return `<span class="t">${esc(s.name)}</span><span class="m">posición ${q.pos + 1} de ${s.order.length} · patrón ${String(curPatIdx()).padStart(2, '0')} · fila ${String(q.row).padStart(2, '0')}</span><span class="sp"></span>`
    + `<button class="btn ${pl === 'song' ? 'ac' : 'pri'}" data-sa="playSong" title="Toca la canción desde el principio">▶ Canción</button><button class="btn" data-sa="playFrom" title="Toca desde la posición actual">▶ Desde aquí</button><button class="btn" data-sa="playPat" title="Repite solo este patrón (barra espaciadora)">⟳ Patrón</button><button class="btn" data-sa="stop">■ Parar</button>`
    + `<select class="btn" data-sk="step" title="Cuántas filas baja el cursor después de escribir">${[0, 1, 2, 4].map(v => `<option value="${v}" ${q.step === v ? 'selected' : ''}>Avance ${v}</option>`).join('')}</select>`;
}
function sndShelf(hd, b) {
  const q = S.snd;
  if (q.mode === 'sfx') {
    hd.innerHTML = '<span class="t">Plantillas</span><span class="m">Empieza con una y ajústala dibujando las barras · cada clic genera una variación</span>';
    b.innerHTML = `<div style="display:flex;flex-wrap:wrap;gap:6px;max-width:900px">${[['laser', 'Láser'], ['boom', 'Explosión'], ['coin', 'Moneda'], ['hit', 'Golpe'], ['jump', 'Salto'], ['power', 'Power-up'], ['alarm', 'Alarma'], ['rand', '🎲 Aleatorio']].map(([k, n]) => `<button class="btn" data-sa="sfxTpl" data-tpl="${k}">${n}</button>`).join('')}<button class="btn" data-sa="sfxReset">Restaurar original</button></div>`;
    return;
  }
  const ins = MUS().instruments;
  hd.innerHTML = `<span class="t">Teclado</span><span class="m">Toca para escribir la nota en el cursor · en el teclado físico: Z S X D C V… (octava baja) y Q 2 W 3 E… (alta) · 1 = nota off · Espacio = tocar/parar</span>`;
  const keys = []; for (let k = 0; k < 25; k++) { const n = (q.oct - 2) * 12 + k + 1; if (n > 72) break; keys.push({ k, n, black: [1, 3, 6, 8, 10].includes(k % 12) }); }
  let wx = 0; const kw = 34, white = keys.filter(x => !x.black);
  const piano = `<div class="piano" style="width:${white.length * kw}px">` + keys.map(x => { let h; if (x.black) h = `<button class="pk bk" data-pn="${x.n}" style="left:${wx * kw - 11}px"></button>`; else { h = `<button class="pk wk" data-pn="${x.n}" style="left:${wx * kw}px"><span>${x.k % 12 === 0 ? MU.noteName(x.n, 0).replace('-', '') : ''}</span></button>`; wx++; } return h; }).join('') + '</div>';
  b.innerHTML = `<div style="display:flex;gap:10px;align-items:flex-start"><div style="display:flex;flex-direction:column;gap:4px"><button class="btn" data-sa="octUp">Octava +</button><div style="text-align:center;font-weight:700">Oct ${q.oct}</div><button class="btn" data-sa="octDn">Octava −</button></div>${piano}
    <div style="display:flex;flex-direction:column;gap:4px"><button class="btn" data-sa="noteOff">Nota off ===</button><button class="btn" data-sa="clearCell">Borrar</button></div>
    <div class="inschips">${ins.map((I, i) => `<button class="btn ${q.ins === i + 1 ? 'ac' : ''}" data-sins="${i + 1}" title="${I.type === 2 ? 'Ruido' : 'Tono'}">${hexs(i + 1)} · ${esc(I.name)}</button>`).join('')}</div></div>`;
}
function sndOutliner(it, on) {
  const m = MUS();
  it.push(`<div class="ol g">Canciones · ${m.songs.length}/16</div>`);
  m.songs.forEach((s, i) => it.push(`<div class="ol ${on(S.snd.mode === 'song' && S.snd.song === i)}" data-osong="${i}"><span class="ic">♪</span>${esc(s.name)}${sndUses(i)}</div>`));
  if (m.songs.length < 16) it.push(`<div class="ol" data-sa="addSong"><span class="ic">+</span>Nueva canción</div>`);
  it.push(`<div class="ol g">Efectos de sonido</div>`);
  MU.SFX_NAMES.forEach((n, i) => it.push(`<div class="ol ${on(S.snd.mode === 'sfx' && S.snd.sfx === i)}" data-osfx="${i}"><span class="ic">✶</span>${n}</div>`));
}
function sndUses(i) { const A = MUS().assign, u = [], n = S.p.rooms.filter(r => r.music === i).length; if (A.title === i) u.push('título'); if (n) u.push(n + ' ' + (n > 1 ? NM().rs : NM().r.toLowerCase())); if (isPlat() && A.boss === i) u.push('jefe'); if (A.gameover === i) u.push('fin'); if (A.win === i) u.push('victoria'); return u.length ? `<small style="color:var(--tx2);margin-left:4px">· ${u.join(', ')}</small>` : ''; }
function sndSel(label, key, opts, val) { return `<div class="row"><label>${label}</label><select data-sk="${key}">${opts.map(([v, t]) => `<option value="${v}" ${+val === +v ? 'selected' : ''}>${t}</option>`).join('')}</select></div>`; }
function sndRange(label, key, min, max, val, txt) { return `<div class="row"><label>${label}</label><div class="rv"><input type="range" data-sk="${key}" min="${min}" max="${max}" value="${val}"><span>${txt}</span></div></div>`; }
function sndProps() {
  const m = MUS(), q = S.snd; let h = '';
  const useBytes = { bytes: MU.serialize(m, 0).length, max: 0x3FC0 };
  if (q.mode === 'sfx') {
    const x = m.sfx[q.sfx], p0 = x.steps[0] || {};
    h += sec('Efecto de sonido', sndSel('Canal', 'xch', [[1, 'Tono (saltos, láser, monedas)'], [3, 'Ruido (explosiones, golpes)']], x.ch === 3 ? 3 : 1)
      + sndRange('Pasos', 'xn', 1, 16, x.steps.length, x.steps.length)
      + (x.ch === 3 ? '' : sndSel('Barrido de tono', 'xsweep', SWEEPS.some(q2 => q2[0] === (p0.sweep | 0)) ? SWEEPS : SWEEPS.concat([[p0.sweep | 0, 'A la medida (' + (p0.sweep | 0) + ')']]), p0.sweep | 0))
      + sndRange('Se apaga en', 'xstep', 0, 7, p0.step | 0, (p0.step | 0) ? String(p0.step | 0) : 'Sostenido')
      + `<div class="bgrid"><button class="btn pri" data-sa="playSfx">▶ Escuchar</button></div><div class="hint">${SFX_USE[q.sfx]} Los efectos usan el canal Tono 2 o el de Ruido; mientras suenan, la música de ese canal se calla un instante y luego vuelve sola.</div>`);
    h += sec('Memoria de sonido', `<div class="hint">${useBytes.bytes} de ${useBytes.max} bytes usados (música y efectos comparten 16 KB del cartucho).</div>`);
  } else {
    const s = curSong();
    if (s) {
      const bpm = Math.round(3600 / (s.tempo * 4));
      h += sec('Canción', `<div class="row"><label>Nombre</label><input type="text" data-sk="sname" maxlength="20" value="${esc(s.name)}"></div>`
        + sndRange('Velocidad', 'stempo', 2, 15, 17 - s.tempo, `${bpm} BPM`)
        + sndSel('Al terminar', 'sloop', LOOPN(s), s.loop === 255 ? 255 : s.loop | 0)
        + `<div class="bgrid"><button class="btn" data-sa="dupSong">Duplicar canción</button><button class="btn" data-sa="delSong">Borrar canción</button></div><div class="hint">Cada fila dura ${s.tempo} cuadros (1/60 s). Un compás son 8 filas. Las canciones de fin y victoria suelen tocarse una vez; las del juego, repetirse.</div>`);
      h += sec('Orden de patrones', `<div class="ordl">${s.order.map((pi, i) => `<button class="btn ${q.pos === i ? 'ac' : ''}" data-spos="${i}">${i + 1}<small>P${String(pi).padStart(2, '0')}</small></button>`).join('')}</div>`
        + sndSel('Patrón en esta posición', 'opat', m.patterns.map((_, i) => [i, 'Patrón ' + String(i).padStart(2, '0') + (m.songs.some((ss, k) => k !== q.song && ss.order.includes(i)) ? ' (lo usa otra canción)' : '')]), curPatIdx())
        + `<div class="bgrid"><button class="btn" data-sa="ordNew">+ Patrón vacío</button><button class="btn" data-sa="ordDup">Duplicar patrón</button><button class="btn" data-sa="ordRep">Repetir este</button><button class="btn" data-sa="ordDel">Quitar</button><button class="btn" data-sa="ordL">◀ Mover</button><button class="btn" data-sa="ordR">Mover ▶</button></div>`
        + `<div class="bgrid"><button class="btn" data-sa="patUp">Subir semitono (canal)</button><button class="btn" data-sa="patDown">Bajar semitono (canal)</button><button class="btn" data-sa="chClear">Vaciar canal</button><button class="btn" data-sa="patClear">Vaciar patrón</button></div>`
        + `<div class="hint">Un patrón son 32 filas. La canción los toca en este orden. «Repetir este» reutiliza el mismo patrón sin gastar memoria; «Duplicar» crea una copia para variarla. Si cambias un patrón que se repite, cambia en todas sus posiciones.</div>`);
    }
    h += insSec();
    const so = [[-1, 'Silencio'], ...m.songs.map((s2, i) => [i, s2.name])];
    h += sec('Dónde suena cada canción', sndSel('Título', 'aTitle', so, m.assign.title) + S.p.rooms.map((r, k) => sndSel(`${k + 1}. ${esc(r.name)}`, 'aSt' + k, so, r.music === undefined ? -1 : r.music)).join('') + (isPlat() ? sndSel('Jefe', 'aBoss', so, m.assign.boss) : '') + sndSel('Fin del juego', 'aOver', so, m.assign.gameover) + sndSel('Victoria', 'aWin', so, m.assign.win) + `<div class="hint">Si dos pantallas seguidas usan la misma canción, sigue sonando sin cortarse.</div>`);
    h += sec('Efectos por celda', `<div class="hint">Columnas de cada canal: <b>nota · instrumento · efecto · valor</b>. Pon el cursor en la columna del efecto y escribe un dígito hexadecimal (0–F); el valor se escribe con dos dígitos.<br>${MU.FX.slice(1).map(([k, t]) => `<b>${k}</b> ${t}`).join('<br>')}<br>Ejemplo: <b>1 37</b> = arpegio de acorde menor; <b>4 46</b> = vibrato; <b>C 08</b> = volumen a la mitad.</div>`, 'Efectos por celda');
    h += sec('Memoria de sonido', `<div class="hint">${useBytes.bytes} de ${useBytes.max} bytes usados (música y efectos comparten 16 KB del cartucho). ${m.patterns.length} de 64 patrones.</div>`);
  }
  return h;
}
function insSec() {
  const m = MUS(), q = S.snd, I = insOf(q.insEd) || m.instruments[0];
  let h = sndSel('Editar', 'insEd', m.instruments.map((x, i) => [i + 1, hexs(i + 1) + ' · ' + x.name]), q.insEd) + `<div class="row"><label>Nombre</label><input type="text" data-sk="iname" maxlength="14" value="${esc(I.name)}"></div>` + sndSel('Tipo', 'itype', [[0, 'Tono (canales 1 a 3)'], [2, 'Ruido (canal 4)']], I.type)
    + sndRange('Volumen inicial', 'ivol', 0, 15, I.vol | 0, I.vol | 0) + sndSel('Envolvente', 'idir', [[0, 'Se apaga'], [1, 'Crece']], I.dir ? 1 : 0) + sndRange('Velocidad', 'istep', 0, 7, I.step | 0, (I.step | 0) ? String(I.step) + (I.dir ? '' : ' (más alto = dura más)') : 'Sostenido');
  if (I.type === 0) h += sndSel('Carácter', 'ifx', [[0, 'Limpio'], [1, 'Arpegio mayor'], [2, 'Arpegio menor'], [3, 'Vibrato suave'], [4, 'Vibrato fuerte'], [5, 'Cae'], [6, 'Sube']], INSFX.findIndex(([a, b]) => a === (I.fx | 0) && b === (I.prm | 0)));
  return sec('Instrumentos', h + `<div class="bgrid"><button class="btn pri" data-sa="insTry">▶ Escuchar</button><button class="btn" data-sa="insReset">Restaurar</button><button class="btn" data-sa="insAdd" ${m.instruments.length >= MU.MAX_INS ? 'disabled' : ''}>+ Nuevo</button></div>`);
}
const INSFX = [[0, 0], [1, 0x47], [1, 0x37], [4, 0x42], [4, 0x46], [3, 2], [2, 2]];
function sndSetProp(k, v, el) {
  const m = MUS(), q = S.snd, s = curSong(), n = +v, I = insOf(q.insEd), x = m.sfx[q.sfx];
  const allSteps = (f) => x.steps.forEach(f);
  switch (k) {
    case 'step': q.step = n; return;
    case 'sname': s.name = v.slice(0, 20); break;
    case 'stempo': s.tempo = 17 - n; break;
    case 'sloop': s.loop = n; break;
    case 'opat': s.order[q.pos] = n; break;
    case 'insEd': q.insEd = n; break;
    case 'iname': I.name = v.slice(0, 14); break;
    case 'itype': I.type = n; break;
    case 'ifx': [I.fx, I.prm] = INSFX[Math.max(0, n)]; break;
    case 'ivol': I.vol = n; break; case 'idir': I.dir = n; break; case 'istep': I.step = n; break;
    case 'aTitle': m.assign.title = n; break; case 'aBoss': m.assign.boss = n; break; case 'aOver': m.assign.gameover = n; break; case 'aWin': m.assign.win = n; break;
    case 'xch': if ((x.ch === 3) !== (n === 3)) allSteps(st => { st.note = n === 3 ? 2 : 44; st.sweep = 0; }); x.ch = n; break;
    case 'xn': while (x.steps.length < n) x.steps.push(Object.assign({}, x.steps[x.steps.length - 1] || { len: 4, note: x.ch === 3 ? 2 : 40, vol: 10, step: 1, dir: 0, sweep: 0 })); x.steps.length = n; break;
    case 'xsweep': allSteps(st => st.sweep = n); break;
    case 'xstep': allSteps(st => st.step = n); break;
    default: if (/^aSt\d+$/.test(k)) { S.p.rooms[+k.slice(3)].music = n; break; } return;
  }
  dirty();
}
// ---- preview: builds a sound-test ROM and runs it in a hidden emulator ----
let sndEmu = null, sndMode = null, sndPosMap = 0, sndAcc = 0, sndLast = 0;
function sndPlaying() { return sndEmu ? sndMode : null; }
let sndP = null; // a tiny game that only plays music, so listening starts at once
function sndStart(music, test, mode) {
  ensureAudio(); if (!actx) { toast('El navegador no permite sonido'); return; }
  if (muted) toast('El sonido está desactivado en Probar → «Sonido: no»');
  if (!sndP) { sndP = C.newProject(0); sndP.rooms[0].objs = []; }
  try { sndEmu = new CV(C.build(TPL, sndP, { boot: 1, arg: test & 0x80 ? test : test - 1, music })); sndEmu.apu = new CV.APU(actx.sampleRate); } catch (err) { toast('No se pudo preparar el sonido: ' + err.message, 4000); sndEmu = null; return; }
  sndMode = mode; sndAcc = 0; sndLast = performance.now(); renderHeader();
}
function sndPlay(kind) {
  const m = MUS(), s = curSong();
  if (kind === 'sfx') return sndStart(m, 0x80 | S.snd.sfx, 'sfx');
  if (!s) return;
  if (kind === 'song') { sndPosMap = 0; return sndStart(m, S.snd.song + 1, 'song'); }
  if (kind === 'from') { sndPosMap = S.snd.pos; return sndStart(Object.assign({}, m, { songs: [Object.assign({}, s, { order: s.order.slice(S.snd.pos), loop: s.loop === 255 ? 255 : Math.max(0, s.loop - S.snd.pos) })] }), 1, 'song'); }
  if (kind === 'pat') { sndPosMap = S.snd.pos; return sndStart(Object.assign({}, m, { songs: [{ tempo: s.tempo, order: [curPatIdx()], loop: 0 }] }), 1, 'pat'); }
}
function sndPreviewNote(ch, note, ins) {
  const m = MUS(), P = MU.blankPat(); P[ch] = [note, ins, 0, 0]; P[8 * 4 + ch] = [0x7F, 0, 0, 0];
  const pats = m.patterns.slice(0, 63).concat([{ rows: P }]);
  sndStart(Object.assign({}, m, { patterns: pats, songs: [{ tempo: 6, order: [pats.length - 1], loop: 255 }] }), 1, 'note');
}
function sndStop() { sndEmu = null; sndMode = null; $$('#sndview .play').forEach(n => n.classList.remove('play')); if (S.ws === 'sound') renderHeader(); }
function sndStep(now) {
  if (!sndEmu) return;
  sndAcc += Math.min(100, now - sndLast); sndLast = now;
  let n = 0; while (sndAcc >= 16.688 && n < 5) { sndEmu.runFrame(); sndAcc -= 16.688; n++; }
  if (!n) return;
  const Y = window.CV_SYMS.plat;
  const cur = sndEmu.rb(Y.m_cur), ord = sndEmu.rb(Y.m_ord), row = sndEmu.rb(Y.m_row);
  if ((sndMode === 'song' || sndMode === 'pat' || sndMode === 'note') && cur === 0xFF && sndEmu._started) { sndStop(); return; }
  sndEmu._f = (sndEmu._f || 0) + n; if (sndEmu._f < 20) return;
  if (cur !== 0xFF) sndEmu._started = true;
  if (S.snd.mode !== 'song' || (sndMode !== 'song' && sndMode !== 'pat')) return;
  const el = $('#sndview'); if (!el) return;
  const pos = sndMode === 'pat' ? S.snd.pos : sndPosMap + ord;
  $$('.play', el).forEach(x => x.classList.remove('play'));
  if (sndMode === 'song' && S.snd.follow !== false && pos !== S.snd.pos && cur !== 0xFF) { const s = curSong(); if (s && pos < s.order.length) { S.snd.pos = pos; sndRenderView(); renderHeader(); renderProps(); } }
  if (pos === S.snd.pos && cur !== 0xFF) { const r = el.querySelector(`[data-tr="${row}"]`); if (r) { r.classList.add('play'); if (sndMode === 'song') { const rr = r.getBoundingClientRect(), er = el.getBoundingClientRect(); if (rr.bottom > er.bottom || rr.top < er.top + 20) r.scrollIntoView({ block: 'center' }); } } }
}
// wiring (props / shelf / header / outliner use data-sa, data-sk and friends)
document.addEventListener('click', e => {
  if (S.ws !== 'sound') return;
  const a = e.target.closest('[data-sa]'); if (a) { sndAct(a.dataset.sa, a); return; }
  const so = e.target.closest('[data-osong]'); if (so) { S.snd.mode = 'song'; if (S.snd.song !== +so.dataset.osong) { S.snd.song = +so.dataset.osong; S.snd.pos = 0; } renderAll(); return; }
  const sx = e.target.closest('[data-osfx]'); if (sx) { S.snd.mode = 'sfx'; S.snd.sfx = +sx.dataset.osfx; renderAll(); return; }
  const sp = e.target.closest('[data-spos]'); if (sp) { S.snd.pos = +sp.dataset.spos; renderAll(); return; }
  const si = e.target.closest('[data-sins]'); if (si) { S.snd.ins = +si.dataset.sins; S.snd.insEd = S.snd.ins; renderShelf(); renderProps(); return; }
}, true);
document.addEventListener('pointerdown', e => {
  if (S.ws !== 'sound') return;
  const k = e.target.closest('[data-pn]'); if (k) { e.preventDefault(); const n = +k.dataset.pn; if (S.snd.col !== 0) S.snd.col = 0; sndEnter(n); return; }
});
['props', 'vphdr'].forEach(id => {
  $('#' + id).addEventListener('input', e => { const k = e.target.dataset.sk; if (!k || S.ws !== 'sound') return; if (e.target.type === 'range') { sndSetProp(k, e.target.value, e.target); const sp = e.target.nextElementSibling; const tmp = document.createElement('div'); tmp.innerHTML = sndProps(); const twin = tmp.querySelector(`[data-sk="${k}"]`); if (sp && twin) sp.textContent = twin.nextElementSibling.textContent; if (S.snd.mode === 'sfx') sndDrawGraphs(); } });
  $('#' + id).addEventListener('change', e => { const k = e.target.dataset.sk; if (!k || S.ws !== 'sound') return; if (e.target.type !== 'range') commit(); sndSetProp(k, e.target.value, e.target); renderProps(); renderOutliner(); renderHeader(); renderShelf(); sndRenderView(); });
  $('#' + id).addEventListener('pointerdown', e => { if (S.ws === 'sound' && e.target.type === 'range' && e.target.dataset.sk) commit(); });
});

