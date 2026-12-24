// Draw your own Nonogram, for another player on this phone to uncover. The sketch is kept until it is done or thrown away.
const DRAW_COLORS = [['r', 'Red'], ['o', 'Orange'], ['y', 'Yellow'], ['g', 'Green'], ['b', 'Blue'], ['p', 'Purple'], ['v', 'Pink'], ['n', 'Brown'], ['s', 'Silver'], ['w', 'White']], DRAW_MAX = 60;
const drawingFits = d => !!d && NONO_SIZES.some(z => z[0] === d.size) && Array.isArray(d.art) && d.art.length === d.size && d.art.every(r => typeof r === 'string' && r.length === d.size && /^[a-z.]+$/.test(r));
const drawnFilled = art => art.map(r => r.replace(/[^.]/g, '#'));
// Nothing drawn, or a drawing opened to change and left as it was: not worth keeping.
const drawingIdle = (d, drawn) => !/[^.]/.test(d.art.join('')) || d.art.join() === drawn.find(o => o.id === d.id)?.art.join();
function drawingView(el, app, S) {
  const G = S.sketch, N = G.size, foot = footTop(app), colors = foot - 112, top = barTop(app) + 62, words = 16 + 44 * (+getComputedStyle(document.documentElement).getPropertyValue('--text') || 1); // two lines under the board
  const CELL = Math.min({ 5: 68, 10: 36, 15: 25 }[N], Math.floor((colors - words - top) / N)), L = (412 - CELL * N) / 2, T = top + Math.max(0, (colors - words - top - CELL * N) / 2);
  let ink = G.ink || 'r', paint = null, unsure = [];
  el.innerHTML = `${topBar(app, [['ds', `${N} by ${N}`, 'Your drawing'], ['df', '', 'Filled']])}<div class="ng n${N}" style="left:${L}px;top:${T}px;width:${CELL * N}px;height:${CELL * N}px;grid-template-columns:repeat(${N},1fr)">${G.art.map((_, y) => [...Array(N).keys()].map(x => `<i class="${x % 5 === 4 && x < N - 1 ? 'gx' : ''} ${y % 5 === 4 && y < N - 1 ? 'gy' : ''}"><b></b></i>`).join('')).join('')}</div>
    <p class="tip" style="top:${T + CELL * N + 12}px"></p><div class="inks" style="top:${colors}px" role="radiogroup" aria-label="Color">${DRAW_COLORS.map(([c, t]) => `<button role="radio" data-c="${c}" aria-label="${t}"><i style="background:${Pictures.tint(c)}"></i></button>`).join('')}</div>${footBar(app, [['clear', 'wipe', 'Clear'], ['undo', 'undo', 'Undo'], ['done', 'check', 'Done']])}`;
  const q = s => el.querySelector(s), cells = [...el.querySelectorAll('.ng b')], count = () => [...G.art.join('')].filter(c => c !== '.').length;
  const tip = t => { q('.tip').textContent = t; }, usual = () => tip('Drag to color. Start on the same color to clear.');
  function draw() {
    cells.forEach((d, i) => { const c = G.art[(i / N) | 0][i % N]; d.style.background = c === '.' ? '' : Pictures.tint(c); d.parentElement.classList.toggle('glowc', unsure.includes(i)); });
    el.querySelectorAll('[data-c]').forEach(b => b.setAttribute('aria-checked', b.dataset.c === ink)); q('#df').textContent = count(); q('[data-a=undo]').disabled = !G.past.length; q('[data-a=clear]').disabled = !count();
    if (!unsure.length) usual();
  }
  const keep = () => { G.past.push(G.art.join()); if (G.past.length > 40) G.past.shift(); };
  const changed = () => { unsure = []; draw(); app.save(); };
  const hit = e => { const [x, y] = unit(el, e), a = Math.floor((x - L) / CELL), b = Math.floor((y - T) / CELL); return a >= 0 && a < N && b >= 0 && b < N ? [a, b] : null; };
  const set = ([x, y]) => { if (G.art[y][x] === paint.c) return; G.art[y] = G.art[y].slice(0, x) + paint.c + G.art[y].slice(x + 1); app.sfx(paint.c === '.' ? 'slip' : 'mark'); changed(); };
  el.onpointerdown = e => { const h = !paint && hit(e); if (!h) return; keep(); paint = { id: e.pointerId, c: G.art[h[1]][h[0]] === ink ? '.' : ink, at: h }; set(h); };
  el.onpointermove = e => { // every square between here and the last one, so that a quick finger leaves no gaps
    if (paint?.id !== e.pointerId) return; const h = hit(e); if (!h) return; const [a, b] = paint.at, n = Math.max(Math.abs(h[0] - a), Math.abs(h[1] - b)); for (let i = 1; i <= n; i++) set([Math.round(a + (h[0] - a) * i / n), Math.round(b + (h[1] - b) * i / n)]); paint.at = h;
  };
  el.onpointerup = el.onpointercancel = e => { if (paint?.id === e.pointerId) paint = null; };
  function done() {
    const few = Math.ceil(N * .6) - count(); if (few > 0) return tip(`Color ${some(few, 'more square', 'more squares')} first.`);
    unsure = Nonogram.unsure(drawnFilled(G.art)); draw(); if (!unsure.length) return naming();
    app.sfx('no'); tip(''); hintCard(el, app, 'The bright squares could go either way, so nobody could work them out.', 'Fix it for me', mend, usual);
  }
  function mend() { // the fewest squares it can find, colored like their neighbors
    const l = Nonogram.mend(drawnFilled(G.art)); if (!l) { app.sfx('no'); tip(''); return hintCard(el, app, 'That one is too tricky to fix. Change some of the bright squares.', '', null, usual); }
    keep(); for (const [x, y] of l) { let c = '.'; if (G.art[y][x] === '.') { const near = [[0, -1], [-1, 0], [1, 0], [0, 1]].map(([a, b]) => G.art[y + b]?.[x + a]).filter(v => v && v !== '.'); c = near[0] || ink; } G.art[y] = G.art[y].slice(0, x) + c + G.art[y].slice(x + 1); }
    app.sfx('win'); changed(); unsure = l.map(([x, y]) => y * N + x); draw(); unsure = []; tip(`${some(l.length, 'square', 'squares')} changed. Tap Done if you like it.`);
  }
  function naming() {
    app.sheet(`<h2 class="h2">What is it?</h2><form><input class="name" aria-label="Name" placeholder="Name" value="${esc(G.title || '')}" maxlength="14" autocomplete="off" autocapitalize="sentences" enterkeyhint="done"><button class="pill wide" data-n="1">Save</button></form><p class="rules">The name shows once somebody has uncovered it.</p>`, e => {
      if (!e.target.closest('[data-n]')) return; const title = [...document.querySelector('#sheet input').value.replace(/[\s\p{C}]+/gu, ' ').trim()].slice(0, 14).join('') || 'A drawing';
      S.drew++; S.drawn = [...S.drawn.filter(d => d.id !== G.id), { id: S.drew, size: N, art: G.art, title }]; S.sketch = null; app.drawing = false; S.shelf = true; app.closeSheet(); app.save(); app.sfx('win'); app.redraw();
    }, { high: true });
  }
  const leave = () => { app.drawing = false; S.shelf = true; app.redraw(); return true; }; // back to where it was opened. The drawing waits there
  el.onclick = e => {
    const { a, c } = e.target.closest('button')?.dataset || {}; if (a === 'home') leave(); if (c) { G.ink = ink = c; app.sfx('tap'); draw(); }
    if (a === 'undo' && G.past.length) { G.art = G.past.pop().split(','); app.sfx('slip'); changed(); } if (a === 'clear') { keep(); G.art = G.art.map(() => '.'.repeat(N)); app.sfx('slip'); changed(); }
    if (a === 'done') done();
  };
  draw(); app.guardBoard(q('.ng'));
  return { state: () => G, back: leave, stop() { app.save(); el.onpointerdown = el.onpointermove = el.onpointerup = el.onpointercancel = el.onclick = null; } };
}
