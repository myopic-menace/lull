// Nonogram, rose on night. Pictures to uncover in three sizes, and endless patterns. A solved picture shows its colours.
const NONO_SIZES = [[5, 'Small'], [10, 'Medium'], [15, 'Large']];
const NONO_HARD = new Set(['Anchor', 'Penguin', 'Whale', 'Duckling', 'Moon', 'Umbrella', 'Spider', 'Key', 'Headphones', 'Gold star', 'Dinosaur', 'Banana', 'Guitar', 'Paint palette', 'Jellyfish', 'Lantern', 'Rose', 'Stag beetle', 'Windmill', 'Room 11 key', 'The Last Inn', 'Fleet']); // pictures that take five looks at the whole board or more. test/road.test.js checks the list
const pictureArt = p => `<svg viewBox="0 0 ${p.size} ${p.size}" aria-hidden="true">${p.art.map((r, y) => [...r].map((c, x) => c === '.' ? '' : `<path d="M${x} ${y}h1.030v1.030h-1.030z" fill="${Pictures.tint(c, p.pal)}"/>`).join('')).join('')}</svg>`;
// Why the marked squares are certain, in plain words.
function nonoWhy({ kind, clue, v, how, cells }) {
  const line = kind === 'row' ? 'row' : 'column', nums = `<b>${clue.join(' ')}</b>`, these = cells.length > 1 ? 'these squares' : 'this square', are = cells.length > 1 ? 'are' : 'is';
  return {
    full: `This ${line} already has all its squares, so the rest stay empty.`,
    fit: clue.length < 2 ? `A group of ${nums} fills this whole ${line}.` : `${nums} with one gap between groups fills this whole ${line}. There is only one way.`,
    one: `Slide the group of ${nums} from one end of this ${line} to the other. It covers ${these} every time.`,
    reach: `The group of ${nums} can’t reach ${these} and still fit, so ${cells.length > 1 ? 'they stay' : 'it stays'} empty.`,
    any: v === 1 ? `However you fit ${nums} in this ${line}, ${these} ${are} always filled.` : `However you fit ${nums} in this ${line}, ${these} ${are} never filled.`
  }[how];
}
function nonogramView(el, app) {
  const S = app.data.nono, box = app.slot(S); if (S.sketch && (!drawingFits(S.sketch) || !Array.isArray(S.sketch.past) || !app.drawing && drawingIdle(S.sketch, S.drawn))) S.sketch = null;
  if (S.sketch && app.drawing) return drawingView(el, app, S); app.drawing = false;
  const waiting = () => Object.keys(S.kept).filter(k => /^pattern(-\d+)?$/.test(k)); // patterns put aside, the oldest first
  function begin(p) { // a picture, or nothing for a made-up pattern
    // An unfinished picture is put aside, and goes on when you choose it again.
    const c = box.cur, id = o => o && (o.key || o.name || o.pid || 'pattern'); // unfinished patterns are kept too
    if (!app.daily && id(c) && !c.done && c.past.length) { S.kept[id(c)] = { ...c, past: c.past.slice(-5) }; for (const k of [...Object.keys(S.kept).slice(0, -40), ...waiting().slice(0, -5)]) delete S.kept[k]; }
    if (!app.daily && id(p) && S.kept[id(p)]) { box.cur = S.kept[id(p)]; delete S.kept[id(p)]; S.size = box.cur.size; return app.save(); }
    const n = p?.size || (app.daily ? dailySize(app.daily) : S.size);
    box.cur = { name: p?.name || '', size: n, art: p?.art || (app.daily ? Nonogram.make(n, dailyRandom(app.daily, 'nono')) : Nonogram.free(n, Math.random)), t: 0, helped: false, past: [], done: false, ...(p?.key && { key: p.key, mural: p.mural, piece: p.piece, pal: p.pal }), ...(p?.drawn && { drawn: p.drawn }), ...(!p && !app.daily && { pid: 'pattern-' + Date.now() }) }; if (!app.daily) S.size = n;
    box.cur.g = box.cur.art.map(r => [...r].map(() => 0)); app.save();
  }
  const next = () => Pictures.LIST.find(p => p.size === S.size && !S.solved[p.name] && p.name !== S.cur?.name);
  const pieces = m => Pictures.PIECES.filter(p => p.mural === m), found = m => pieces(m).filter(p => S.murals[p.key]).length;
  // The next piece of this mural, then of the others.
  const nextPiece = () => { const at = Pictures.PIECES.findIndex(p => p.key === G.key), l = [...Pictures.PIECES.slice(at + 1), ...Pictures.PIECES.slice(0, at)].filter(p => !S.murals[p.key]); return l.find(p => p.mural === G.mural) || l[0]; };
  if (!box.cur) { if (!app.daily && !Object.keys(S.solved).length && !S.patterns && !Object.keys(S.murals).length && !Object.keys(S.kept).length) S.size = 5; begin(app.daily ? null : next()); } // the very first one is small
  const G = box.cur, N = G.size, c = Nonogram.clues(G.art.map(r => r.replace(/[A-Z]/g, '.').replace(/[^.]/g, '#'))), font = N === 15 ? 13 : 17, line = font * 1.12;
  const up = Math.max(...c.cols.map(k => k.length)) * line + 6, foot = footTop(app), tools = foot - 82, top0 = barTop(app) + 54;
  const words = 14 + 24 * (+getComputedStyle(document.documentElement).getPropertyValue('--text') || 1), CELL = Math.min({ 5: 54, 10: 30, 15: 21 }[N], Math.floor((tools - words - top0 - up) / N)), L = N === 5 ? 98 : 412 - 12 - CELL * N; // tall clues on a short screen make the squares a little smaller
  const T = top0 + up + Math.max(0, (tools - 46 - top0 - up - CELL * N) / 2); let tool = 1;
  el.innerHTML = `${topBar(app, [['tm', mmss(G.t), 'Time'], ['pn', '', G.drawn ? 'Drawn by' : 'Picture'], ['lf', '', 'To fill']])}<div class="nono" style="font-size:${font}px">${c.cols.map((k, x) => `<div class="cc" id="cc${x}" style="left:${L + x * CELL}px;top:${T - up}px;width:${CELL}px;height:${up - 6}px">${k.map(v => `<span>${v}</span>`).join('')}</div>`).join('')}${c.rows.map((k, y) => `<div class="rc" id="rc${y}" style="left:0;top:${T + y * CELL}px;width:${L - 8}px;height:${CELL}px;gap:${N === 15 ? Math.min(5, k.length > 1 ? (L - 17 - k.reduce((a, v) => a + (v > 9 ? 15.7 : 7.9), 0)) / (k.length - 1) : 5) : 8}px">${k.map(v => `<span>${v}</span>`).join('')}</div>`).join('')}
    <div class="ng n${N}" style="left:${L}px;top:${T}px;width:${CELL * N}px;height:${CELL * N}px;grid-template-columns:repeat(${N},1fr)">${G.g.map((r, y) => r.map((_, x) => `<i class="${x % 5 === 4 && x < N - 1 ? 'gx' : ''} ${y % 5 === 4 && y < N - 1 ? 'gy' : ''}"><b></b></i>`).join('')).join('')}</div></div>
    ${N > 5 ? `<div class="at" hidden style="left:0;width:${L + CELL * N}px;height:${CELL}px"></div><div class="at" hidden style="top:${T - up}px;height:${up + CELL * N}px;width:${CELL}px"></div>` : ''}<p class="tip" style="top:${T + CELL * N + 12}px"></p><div class="tools2" style="top:${tools}px"><button data-t="1">${ico('fill')}Fill</button><button data-t="2">${ico('cross')}Mark empty</button></div><div class="tools2 ${G.mural ? '' : 'one'}" style="top:${tools}px" hidden>${G.mural ? '<button class="pill plain" data-a="mural">See the mural</button>' : ''}<button class="pill" data-a="next">${app.daily ? 'Back to today' : G.mural ? 'Next piece' : G.drawn ? 'More drawings' : G.name ? 'Next picture' : 'Next pattern'}</button></div>${footBar(app, [...(app.daily ? [] : [['pics', 'grid', 'Pictures']]), ['hint', 'hint', 'Hint'], ['undo', 'undo', 'Undo']])}`;
  const q = x => el.querySelector(x), cells = [...el.querySelectorAll('.ng b')], total = [...G.art.join('')].filter(Pictures.filled).length;
  let drawn = false;
  const flash = id => { const n = +id.slice(2), row = id[0] === 'r'; if (!matchMedia('(prefers-reduced-motion:reduce)').matches) for (let i = 0; i < N; i++) cells[row ? n * N + i : i * N + n].animate([{ filter: 'none' }, { filter: 'brightness(1.5)', offset: .35 }, { filter: 'none' }], { duration: 340, delay: i * 18 }); };
  const tell = (d, k, l) => { const o = Nonogram.doneClues(k, l); const ok = Nonogram.lineDone(k, l); if (ok && drawn && !G.done && !d.classList.contains('ok')) flash(d.id); d.classList.toggle('ok', ok); [...d.children].forEach((s, i) => s.classList.toggle('ok', o[i])); };
  function draw() {
    cells.forEach((d, i) => { const y = (i / N) | 0, x = i % N, v = G.g[y][x], k = v === 1 ? 'f' : v === 2 && !G.done ? 'x' : ''; if (d.className !== k) d.className = k; if (G.done) d.style.transitionDelay = (x + y) * 28 + 'ms'; d.style.background = G.done && G.art[y][x] !== '.' ? Pictures.tint(G.art[y][x], G.pal) || '' : ''; });
    c.cols.forEach((k, x) => tell(q('#cc' + x), k, G.g.map(r => r[x]))); c.rows.forEach((k, y) => tell(q('#rc' + y), k, G.g[y]));
    q('#lf').textContent = Math.max(0, total - G.g.flat().filter(v => v === 1).length); q('#pn').textContent = G.mural ? `Piece ${G.piece + 1}` : G.drawn ? G.drawn.by : G.done && G.name ? G.name : G.name ? `${N} by ${N}` : 'Pattern'; q('#pn').classList.toggle('long', q('#pn').textContent.length > 10);
    el.querySelectorAll('[data-t]').forEach(b => b.setAttribute('aria-pressed', +b.dataset.t === tool)); q('[data-a=undo]').disabled = !G.past.length || G.done; q('[data-a=hint]').disabled = G.done;
    const [a, b] = el.querySelectorAll('.tools2'); a.hidden = G.done; b.hidden = !G.done; q('.tip').textContent = G.done ? `${G.drawn ? `${G.drawn.title},` : 'Solved in'} ${mmss(G.t)}${G.drawn ? '' : unaided(G)}${G.was && G.helped !== true ? G.t < G.was ? ', your fastest yet' : bestSay(G.t, G.was) : ''}${G.mural ? (found(G.mural) === 12 ? `. ${G.mural} is finished!` : `, ${found(G.mural)} of 12 pieces found`) : ''}`  : 'Drag to do many at once'; if (!G.done && !Object.keys(S.solved).length && !S.patterns && !Object.keys(S.murals).length) q('.tip').innerHTML = '<button data-how="nono">New to this? How to play</button>'; drawn = true;
  }
  const keep = () => { G.past.push(G.g.map(r => r.join('')).join()); if (G.past.length > 40) G.past.shift(); };
  function crossOut() { // a line with all its squares gets its empty ones marked
    c.rows.forEach((k, y) => { if (Nonogram.lineDone(k, G.g[y])) G.g[y] = G.g[y].map(v => v || 2); });
    c.cols.forEach((k, x) => { if (Nonogram.lineDone(k, G.g.map(r => r[x]))) G.g.forEach(r => { r[x] = r[x] || 2; }); });
  }
  function after(filled) {
    if (S.cross && filled && !G.done) crossOut();
    if (!G.done && Nonogram.solved(c, G.g)) { G.done = true; if (G.helped === false && !app.daily) S.clean++; G.was = G.drawn ? S.mine[G.key] || 0 : S.murals[G.key] || S.solved[G.name] || 0; const slow = G.helped === true && G.was; /* a time with hints doesn't take the place of one you have */ G.g = G.art.map(r => [...r].map(v => Pictures.filled(v) ? 1 : 2)); if (app.daily) app.dailyWon(G.t); else if (slow) { /* it stays as it was */ } else if (G.drawn) S.mine[G.key] = Math.min(G.t, S.mine[G.key] || 1e9) || 1; else if (G.key) S.murals[G.key] = Math.min(G.t, S.murals[G.key] || 1e9) || 1; else if (G.name) S.solved[G.name] = Math.min(G.t, S.solved[G.name] || 1e9) || 1; else S.patterns++; app.sfx('win'); app.buzz('win'); }
    draw(); app.save();
  }
  let paint = null; const at = [...el.querySelectorAll('.at')]; // two bands that show which row and column is under your finger
  const aim = h => { if (!at.length) return; at.forEach(d => { d.hidden = !h; }); if (h) { at[0].style.top = T + h[1] * CELL + 'px'; at[1].style.left = L + h[0] * CELL + 'px'; } };
  const hit = e => { const [x, y] = unit(el, e), a = Math.floor((x - L) / CELL), b = Math.floor((y - T) / CELL); return a >= 0 && a < N && b >= 0 && b < N ? [a, b] : null; };
  const set = ([x, y], v) => { G.g[y][x] = v; app.sfx(v === 1 ? 'mark' : 'slip'); after(v === 1); };
  el.onpointerdown = e => { const h = !G.done && !paint && hit(e); if (!h) return; keep(); const was = G.g[h[1]][h[0]]; paint = { id: e.pointerId, v: was === tool ? 0 : tool, over: was, from: h, axis: '' }; aim(h); set(h, paint.v); };
  el.onpointermove = e => { // a drag keeps to the row or column it began in, and only changes squares like the first one
    if (!paint || e.pointerId !== paint.id || G.done) return; const h = hit(e); if (!h) return; const [a, b] = paint.from;
    if (!paint.axis && (h[0] !== a || h[1] !== b)) paint.axis = Math.abs(h[0] - a) >= Math.abs(h[1] - b) ? 'x' : 'y'; if (!paint.axis) return;
    const to = paint.axis === 'x' ? h[0] : h[1], from = paint.axis === 'x' ? a : b, d = Math.sign(to - from);
    aim(paint.axis === 'x' ? [to, b] : [a, to]);
    for (let i = from; i !== to + d && !G.done; i += d || 1) { const p = paint.axis === 'x' ? [i, b] : [a, i]; if (G.g[p[1]][p[0]] === paint.over && paint.over !== paint.v) set(p, paint.v); if (!d) break; }
  };
  el.onpointerup = el.onpointercancel = e => { if (paint?.id === e.pointerId) { paint = null; aim(); } };
  function hint() {
    const wrong = G.g.flat().findIndex((v, i) => v && (v === 1) !== Pictures.filled(G.art[(i / N) | 0][i % N])); 
    const h = wrong < 0 && Nonogram.reason(c, G.g); if (wrong < 0 && !h) return;
    const show = wrong >= 0 ? [wrong] : h.cells.map(([x, y]) => y * N + x), at = h ? q(`#${h.kind === 'row' ? 'rc' : 'cc'}${h.at}`) : null, glow = on => { show.forEach(i => cells[i].parentElement.classList.toggle('glowc', on)); at?.classList.toggle('lit', on); };
    G.helped = true; glow(true); app.sfx(h ? 'point' : 'no');
    hintCard(el, app, h ? nonoWhy(h) : 'This square is wrong.', h ? (h.v === 1 ? 'Fill' : 'Mark') + (show.length > 1 ? ' them' : ' it') : 'Clear it', () => {
      keep(); show.forEach(i => { G.g[(i / N) | 0][i % N] = h ? h.v : 0; }); app.sfx(h?.v === 1 ? 'mark' : 'slip'); after(h?.v === 1);
    }, () => glow(false), e => { const at = !e.target.closest('button') && hit(e); return !at ? '' : show.includes(at[1] * N + at[0]) ? 'here' : 'off'; });
  }
  const begun = k => !!S.kept[k] || (G.key || G.name) === k && !G.done && G.past.length > 0;
  function murals() { // each solved piece shows its part, and a finished mural its name
    return `<div class="murals">${Pictures.MURALS.map((m, i) => `<section ${found(m) === 12 ? `data-m="${m}"` : ''} class="${found(m) === 12 ? 'all' : ''}"><div>${pieces(m).map(p => `<button data-c="${p.key}" class="${G.key === p.key && !G.done ? 'on' : ''}" aria-label="Mural ${i + 1}, piece ${p.piece + 1}${S.murals[p.key] ? ', found' : begun(p.key) ? ', begun' : ''}">${S.murals[p.key] ? pictureArt(p) : `<b class="${begun(p.key) ? 'begun' : ''}">${p.piece + 1}</b>`}</button>`).join('')}</div><b>${found(m) === 12 ? m : `Mural ${i + 1}`}</b><small>${found(m) === 12 ? 'Tap to see it large' : `${found(m)} of 12 pieces`}</small></section>`).join('')}</div>`;
  }
  function large(m) {
    const l = pieces(m);
    app.sheet(`<h2 class="h2">${m}</h2><div class="murals big"><section class="all"><div>${l.map(p => `<button data-c="${p.key}" aria-label="Piece ${p.piece + 1}">${pictureArt(p)}</button>`).join('')}</div></section></div><p class="rules">All twelve pieces in ${mmss(l.reduce((t, p) => t + S.murals[p.key], 0))}. Tap a piece to play it again.</p><button class="pill wide" data-b="1">Back to the murals</button>`, e => {
      const c = e.target.closest('[data-c]')?.dataset.c; if (c) { app.closeSheet(); begin(Pictures.PIECES.find(o => o.key === c)); app.redraw(); } if (e.target.closest('[data-b]')) { app.sfx('tap'); pictures('mural'); }
    }, { up: () => pictures('mural') });
  }
  function pictures(tab = G.mural ? 'mural' : S.size) {
    const l = Pictures.LIST.filter(p => p.size === S.size);
    app.sheet(`<h2 class="h2">Pictures</h2><div class="seg">${NONO_SIZES.map(([n, t]) => `<button data-z="${n}" aria-pressed="${n === tab}">${t}<small>${n} by ${n}</small></button>`).join('')}<button data-z="mural" aria-pressed="${tab === 'mural'}">Murals<small>12 pieces</small></button></div>${tab === 'mural' ? `<p class="rules">Big pictures in twelve pieces. Each piece is a 10 by 10 puzzle.</p>${murals()}` : `
      <p class="rules">${l.filter(p => S.solved[p.name]).length} of ${l.length} uncovered</p><button class="pill wide" data-n="1">Surprise pattern</button>${waiting().reverse().map(k => { const o = S.kept[k]; return `<button class="pill plain wide" data-k="${k}">Go on with your ${o.size} by ${o.size} pattern</button>`; }).join('')}${switchRow('cross', 'Mark empty squares for me', 'When a row or column has all its squares', S.cross)}${howRow('nono')}<button class="line" data-w="1"><span><b>Drawn on this phone</b><small>Draw a picture for someone else to uncover</small></span>${ico('right')}</button>
      ${S.size > 5 ? '<p class="rules">A star marks the hard ones.</p>' : ''}<div class="pics">${l.map((p, i) => `<button data-p="${p.name}" class="${NONO_HARD.has(p.name) ? 'tough ' : ''}${G.name === p.name && !G.done ? 'on' : ''}" aria-label="${S.solved[p.name] ? p.name : 'Picture ' + (i + 1)}${NONO_HARD.has(p.name) ? ', a hard one' : ''}${begun(p.name) ? ', begun' : ''}">${S.solved[p.name] ? pictureArt(p) : `<b class="${begun(p.name) ? 'begun' : ''}">${i + 1}</b>`}</button>`).join('')}</div>`}`, e => {
      const z = e.target.closest('[data-z]')?.dataset.z, p = e.target.closest('[data-p]')?.dataset.p, go = f => { app.closeSheet(); f(); app.redraw(); };
      if (e.target.closest('[data-o]')) { S.cross = !S.cross; app.sfx('tap'); app.save(); pictures(tab); if (S.cross && !G.done) { crossOut(); draw(); } }
      const m = e.target.closest('[data-m]')?.dataset.m, c = !m && e.target.closest('[data-c]')?.dataset.c; if (m) { app.sfx('tap'); large(m); } if (c) { if (c === G.key && !G.done) app.closeSheet(); else go(() => begin(Pictures.PIECES.find(o => o.key === c))); }
      if (z) { if (z !== 'mural') S.size = +z; app.sfx('tap'); pictures(z === 'mural' ? z : +z); }
      if (e.target.closest('[data-w]')) { app.sfx('tap'); shelf(); }
      if (p) { if (p === G.name && !G.done) app.closeSheet(); else go(() => begin(Pictures.LIST.find(o => o.name === p))); } if (e.target.closest('[data-n]')) go(() => begin()); const k = e.target.closest('[data-k]')?.dataset.k; if (k) go(() => begin({ name: k }));
    });
  }
  // What the players of this phone have drawn. Your own show what they are, the others' only once you have uncovered them.
  function shelf(size = S.size) {
    const l = app.drawings().filter(d => drawingFits(d) && Number.isInteger(d.id)), id = d => `drawn-${d.who}-${d.id}`;
    app.sheet(`<h2 class="h2">Drawn on this phone</h2><p>Draw a picture, and it becomes a puzzle for the other players.</p><div class="seg">${NONO_SIZES.map(([n, t]) => `<button data-z="${n}" aria-pressed="${n === size}">${t}<small>${n} by ${n}</small></button>`).join('')}</div>${S.sketch ? '<button class="pill wide" data-s="1">Go on with your drawing</button><button class="pill plain wide" data-t="1">Throw it away</button>' : `<button class="pill wide" data-n="1" ${S.drawn.length < DRAW_MAX ? '' : 'disabled'}>Draw a picture</button>`}${[...new Set(l.map(d => d.who))].map(w => `<p class="rules">Drawn by ${esc(l.find(d => d.who === w).by)}</p><div class="pics">${l.map((d, i) => d.who !== w ? '' : `<button data-i="${i}" aria-label="${d.mine || S.mine[id(d)] ? esc(d.title) : 'Drawing ' + (i + 1)}, by ${d.mine ? 'you' : esc(d.by)}">${d.mine || S.mine[id(d)] ? pictureArt(d) : `<b class="${begun(id(d)) ? 'begun' : ''}">${i + 1}</b>`}</button>`).join('')}</div>`).join('')}`, e => {
      const hit = k => e.target.closest(`[data-${k}]`)?.dataset[k], play = d => { app.closeSheet(); if (G.key !== id(d) || G.done) begin({ key: id(d), size: d.size, art: d.art, drawn: { title: d.title, by: d.by } }); app.redraw(); }, z = hit('z'), d = l[hit('i')];
      const sketch = s => { S.sketch = s; app.drawing = true; app.closeSheet(); app.sfx('tap'); app.redraw(); }; // onto the drawing table
      const sure = (title, text, no, yes, f) => { app.sfx('tap'); app.sheet(`<h2 class="h2">${title}</h2><p>${text}</p><button class="pill wide" data-b="1">${no}</button><button class="pill plain wide" data-y="1">${yes}</button>`, e => { if (e.target.closest('[data-b]')) { app.sfx('tap'); shelf(size); } if (e.target.closest('[data-y]')) f(); }, { up: () => shelf(size) }); };
      if (z) { app.sfx('tap'); shelf(+z); } if (hit('n')) sketch({ size, art: Array(size).fill('.'.repeat(size)), past: [], title: '', id: 0 }); if (hit('s')) sketch(S.sketch);
      if (hit('t')) sure('Throw it away?', 'The drawing you began will be gone.', 'Keep it', 'Throw it away', () => { S.sketch = null; app.save(); app.sfx('slip'); shelf(size); });
      if (d && !d.mine) { app.sfx('tap'); play(d); }
      if (d?.mine) { app.sfx('tap'); app.sheet(`<h2 class="h2">${esc(d.title)}</h2><div class="shown">${pictureArt(d)}</div><button class="pill wide" data-p="1">Play it</button><button class="pill plain wide" data-e="1">Change it</button><button class="pill plain wide" data-x="1">Remove it</button>`, e => {
        if (e.target.closest('[data-p]')) play(d); if (e.target.closest('[data-e]')) { const change = () => sketch({ size: d.size, art: [...d.art], past: [], title: d.title, id: d.id }); if (!S.sketch) change(); else if (S.sketch.id === d.id) sketch(S.sketch); else sure('Throw away the other one?', 'You have a drawing you haven’t finished. Only one can be on the table.', 'Keep it', 'Throw it away', change); }
        if (e.target.closest('[data-x]')) sure('Remove it?', `${esc(d.title)} will be gone, for the other players too.`, 'Keep it', 'Remove it', () => { S.drawn = S.drawn.filter(o => o.id !== d.id); app.save(); app.sfx('slip'); shelf(size); app.say('The drawing is removed'); });
      }, { up: () => shelf(size) }); }
    }, { up: () => pictures() });
  }
  el.onclick = e => {
    const { a, t } = e.target.closest('button')?.dataset || {};
    if (t) { tool = +t; app.sfx('tap'); draw(); } if (a === 'undo' && G.past.length) { G.g = G.past.pop().split(',').map(r => [...r].map(Number)); app.sfx('slip'); draw(); app.save(); }
    if (a === 'hint' && !G.done) hint(); if (a === 'pics') pictures(); if (a === 'mural') { if (found(G.mural) === 12) large(G.mural); else pictures(); } if (a === 'next' && app.daily) app.today(); else if (a === 'next' && G.drawn) shelf(); else if (a === 'next') { S.size = N; begin(G.mural ? nextPiece() : G.name ? next() : null); app.redraw(); } if (a === 'home') app.home();
  };
  draw(); app.guardBoard(q('.ng')); if (S.shelf) { S.shelf = false; shelf(); } const off = clockFor(el, app, () => G, () => !G.done && G.past.length);
  return { state: () => G, stop() { off(); app.save(); el.onpointerdown = el.onpointermove = el.onpointerup = el.onpointercancel = el.onclick = null; } };
}
