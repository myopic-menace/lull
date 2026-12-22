// Falling Blocks. The board is a canvas; leaving the game keeps it, paused.
const BLOCK_COL = { I: '#7FE8E0', O: '#FFE08A', T: '#D7A8F2', S: '#8FE3A8', Z: '#FF9BA8', J: '#8FA8FF', L: '#FFB37F' };
const nightSky = h => { const r = Solitaire.random(4); return `<svg class="full" viewBox="0 0 412 ${h}" preserveAspectRatio="none" aria-hidden="true"><defs><linearGradient id="ns" x1="0" y1="0" x2="0" y2="1"><stop stop-color="#0A0F2E"/><stop offset=".6" stop-color="#1F2559"/><stop offset="1" stop-color="#4B2F78"/></linearGradient></defs><rect width="412" height="${h}" fill="url(#ns)"/>${[...Array(90)].map(() => `<circle cx="${(r() * 412).toFixed(1)}" cy="${(r() * h).toFixed(1)}" r="${(.5 + r()).toFixed(1)}" fill="#fff" opacity="${(.2 + r() * .6).toFixed(2)}"/>`).join('')}</svg>`; };
function blocksView(el, app) {
  const G = app.data.blocks, y0 = Math.max(app.top, 20) + 2, padH = 84, padB = app.bottom + 18, Y = y0 + 116;
  const C = Math.min(34, Math.floor((app.h - Y - padB - padH - 14) / 20)), X = (412 - C * 10) / 2, Q = 2;
  let g = Blocks.game(Math.random, G.cur && !G.cur.over ? G.cur : null), paused = true, raf, last = 0, soft = false, flash = null;
  el.innerHTML = `${nightSky(app.h)}${topBar(app, [['sc', '', 'Score'], ['ln', '', 'Lines'], ['lv', '', 'Level']])}
    <button class="hold" data-a="hold" style="top:${y0 + 50}px"><span>Hold</span><canvas id="hc" width="120" height="80"></canvas></button><div class="next" style="top:${y0 + 50}px"><span>Next</span><canvas id="nc" width="360" height="80"></canvas></div>
    <canvas id="bc" width="${C * 10 * Q}" height="${C * 20 * Q}" style="position:absolute;left:${X}px;top:${Y}px;width:${C * 10}px;height:${C * 20}px;border-radius:10px"></canvas>
    <div class="pad" style="bottom:${padB}px">${[['left', 'Left'], ['right', 'Right'], ['turn', 'Turn'], ['down', 'Down'], ['drop', 'Drop']].map(a => `<button data-k="${a[0]}" aria-label="${a[1]}">${ico(a[0])}</button>`).join('')}</div>
    <div class="gcard glass" id="gc" style="bottom:auto;top:${Y + C * 7}px"><p class="h2" id="gt"></p><p id="gm"></p><button class="pill plain" data-a="fresh">Start over</button></div>`;
  el.querySelector('.solbar').style.top = y0 + 'px';
  const q = s => el.querySelector(s), x = q('#bc').getContext('2d'); x.scale(Q, Q);
  function cell(c, a, b, s, k, ghost) {
    const i = s * .035; c.beginPath(); c.roundRect(a + i, b + i, s - 2 * i, s - 2 * i, s * .2);
    if (ghost) { c.strokeStyle = BLOCK_COL[k]; c.globalAlpha = .6; c.lineWidth = 1.600; c.stroke(); c.globalAlpha = 1; } else { c.fillStyle = BLOCK_COL[k]; c.fill(); }
  }
  function small(cv, kinds) { const c = cv.getContext('2d'); c.clearRect(0, 0, cv.width, 80); kinds.forEach((k, i) => { const l = Blocks.SHAPES[k].c, w = Math.max(...l.map(a => a[0])) + 1, h = k === 'I' ? 1 : 2, oy = k === 'I' ? 1 : 0; l.forEach(([a, b]) => cell(c, i * 120 + 60 - w * 13 + a * 26, 40 - h * 13 + (b - oy) * 26, 26, k)); }); }
  function draw() {
    x.clearRect(0, 0, C * 10, C * 20); x.fillStyle = 'rgba(6,9,24,.62)'; x.fillRect(0, 0, C * 10, C * 20); x.fillStyle = 'rgba(255,255,255,.045)';
    for (let i = 1; i < 10; i++) x.fillRect(i * C - .5, 0, 1, C * 20); for (let i = 1; i < 20; i++) x.fillRect(0, i * C - .5, C * 10, 1);
    g.grid.forEach((r, j) => r.forEach((k, i) => { if (k && j > 1) cell(x, i * C, (j - 2) * C, C, k); }));
    if (!g.over) for (const [l, ghost] of [[g.cells(g.ghost()), true], [g.cells(), false]]) l.forEach(([a, b]) => { if (b > 1) cell(x, a * C, (b - 2) * C, C, g.p.k, ghost); });
    if (flash) { x.fillStyle = `rgba(255,255,255,${flash.t * 2.500})`; flash.rows.forEach(r => x.fillRect(0, (r - 2) * C, C * 10, C)); }
  }
  let shown = '';
  function hud() {
    const n = [g.score, g.held, g.queue.slice(0, 3), g.lines].join(); if (n === shown) return; shown = n;
    q('#sc').textContent = g.score.toLocaleString(); q('#ln').textContent = g.lines; q('#lv').textContent = g.level; small(q('#hc'), g.held ? [g.held] : []); small(q('#nc'), g.queue.slice(0, 3));
  }
  const store = () => { G.cur = g.over ? null : g; G.best = Math.max(G.best, g.score); app.save(); };
  function card() {
    const begun = g.score || g.lines || g.grid.some(r => r.some(Boolean));
    q('#gt').textContent = g.over ? 'Game over' : begun ? 'Paused' : 'Falling Blocks';
    q('#gm').textContent = g.over ? `${g.score.toLocaleString()} points${g.score && g.score > was ? ', your best yet' : ''}. Tap to go again` : begun ? 'Tap to go on' : 'Tap to play'; q('[data-a=fresh]').hidden = g.over || !begun; q('#gc').hidden = false;
  }
  let was = G.best, late = 0;
  function landed(r) {
    if (!r) return; app.sfx(r.length ? 'clear' : 'place');
    if (r.length) { flash = { rows: r, t: .22 }; app.buzz('tap'); }
    if (g.over) { paused = true; soft = false; late = performance.now(); app.sfx('hit'); app.buzz('hit'); store(); card(); }
  }
  const loop = now => { raf = requestAnimationFrame(loop); const dt = Math.min(.05, (now - (last || now)) / 1000); last = now; if (flash && (flash.t -= dt) <= 0) flash = null; if (!paused) landed(g.tick(dt, soft)); draw(); hud(); };
  const act = { left: () => g.shift(-1) && app.sfx('slip'), right: () => g.shift(1) && app.sfx('slip'), turn: () => g.turn(1) && app.sfx('turn'), drop: () => landed(g.drop()), down: () => { soft = true; } };
  const fresh = () => { was = G.best; g = Blocks.game(Math.random); shown = ''; paused = false; q('#gc').hidden = true; };
  function wake() { if (!paused) return false; if (g.over) { if (performance.now() - late > 500) fresh(); return true; } paused = false; q('#gc').hidden = true; return true; }
  function pause() { if (paused) return false; paused = true; soft = false; letGo(); store(); card(); return true; }
  // Two thumbs can be down at once: remember which button each finger holds.
  const held = {}; let rep, repBy = null; const letGo = () => { clearTimeout(rep); clearInterval(rep); repBy = null; };
  el.onpointerdown = e => {
    if (e.target.closest('[data-a]') || wake()) return;
    const k = e.target.closest('[data-k]')?.dataset.k; if (!k) return;
    held[e.pointerId] = k; act[k]();
    if (k === 'left' || k === 'right') { letGo(); repBy = e.pointerId; rep = setTimeout(() => { rep = setInterval(() => { if (!paused) act[k](); }, 45); }, 190); }
  };
  el.onpointerup = el.onpointercancel = e => { if (held[e.pointerId] === 'down') soft = false; if (repBy === e.pointerId) letGo(); delete held[e.pointerId]; };
  el.onclick = e => { const a = e.target.closest('[data-a]')?.dataset.a; if (a === 'home') app.home(); if (a === 'hold' && !paused && g.hold()) app.sfx('turn'); if (a === 'fresh') { store(); fresh(); } };
  draw(); hud(); card(); raf = requestAnimationFrame(loop);
  return { state: () => Object.assign(g, { paused }), pause, stop() { store(); cancelAnimationFrame(raf); letGo(); el.onpointerdown = el.onpointerup = el.onpointercancel = el.onclick = null; } };
}
