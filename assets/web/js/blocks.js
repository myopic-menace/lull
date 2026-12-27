// Falling Blocks. The board is a canvas; leaving the game keeps it, paused.
const BLOCK_COL = { I: '#7FE8E0', O: '#FFE08A', T: '#D7A8F2', S: '#8FE3A8', Z: '#FF9BA8', J: '#8FA8FF', L: '#FFB37F', G: '#6A739C' }; // G: rubble
const nightSky = h => { const r = Solitaire.random(4); return `<svg class="full" viewBox="0 0 412 ${h}" preserveAspectRatio="none" aria-hidden="true"><defs><linearGradient id="ns" x1="0" y1="0" x2="0" y2="1"><stop stop-color="#0A0F2E"/><stop offset=".6" stop-color="#1F2559"/><stop offset="1" stop-color="#4B2F78"/></linearGradient></defs><rect width="412" height="${h}" fill="url(#ns)"/>${[...Array(90)].map(() => `<circle cx="${(r() * 412).toFixed(1)}" cy="${(r() * h).toFixed(1)}" r="${(.5 + r()).toFixed(1)}" fill="#fff" opacity="${(.2 + r() * .6).toFixed(2)}"/>`).join('')}</svg>`; };
const BLOCK_MODES = [['classic', 'Classic', 'Every ten lines it gets faster'], ['sprint', 'Forty lines', 'As fast as you can'], ['rush', 'Two minutes', 'As many points as you can'], ['dig', 'Dig out', 'Clear ten rows of rubble, as fast as you can'], ['calm', 'Calm', 'One slow pace, and it never ends'], ['versus', 'Against Bolt', 'Clear rows together to send him rubble']];
const BOLT_PLAYS = [['match', 'Even', 'Learns how good you are and keeps it close'], ['easy', '1', 'Slow and a little careless'], ['medium', '2', 'Steady'], ['hard', '3', 'Quick'], ['fierce', '4', 'Very fast, and never careless']];
const boltGames = G => Object.values(G.versus).reduce((a, v) => [a[0] + v[0], a[1] + v[1]], [0, 0]); // won and lost
const blocksBest = G => ({ classic: G.best && `Best ${G.best.toLocaleString()}`, sprint: G.sprint && `Best ${mmss(Math.floor(G.sprint))}`, calm: G.calm && `Most lines ${G.calm.toLocaleString()}`, dig: G.dig && `Best ${mmss(Math.floor(G.dig))}`, rush: G.rush && `Best ${G.rush.toLocaleString()}`, versus: boltGames(G).some(Boolean) && `Won ${boltGames(G)[0].toLocaleString()}, lost ${boltGames(G)[1].toLocaleString()}` });
function blocksView(el, app) {
  const G = app.data.blocks, y0 = Math.max(app.top, 20) + 2, padH = 84, padB = app.bottom + 18, Y = y0 + 116;
  const VS = ((G.cur && !G.cur.over ? G.cur.mode : G.mode) || 'classic') === 'versus'; // Bolt's board stands to the right of yours
  const C = Math.min(VS ? 28 : 34, Math.floor((app.h - Y - padB - padH - 14) / 20)), X = VS ? 16 : (412 - C * 10) / 2, Q = 2, FX = X + C * 10 + 14, F = Math.min(11, Math.floor((396 - FX) / 10));
  const M = G.mode = (G.cur && !G.cur.over ? G.cur.mode : G.mode) || 'classic'; // the game on the table. Another one begins from the sheet, on a screen of its own
  const begin = () => VS ? Blocks.versus(Math.random, G.foe, G.every) : Blocks.game(Math.random, null, { mode: M, start: G.start }), clock = s => mmss(Math.floor(s));
  let g = G.cur && !G.cur.over ? Blocks.game(Math.random, G.cur) : begin(), paused = true, raf, last = 0, soft = false, flash = null, word = null, seen = [], saw = []; if (VS && !g.foe) g = begin();
  const RACE = M === 'sprint' || M === 'dig', TIMED = RACE || M === 'rush'; // a race is about the best time
  el.innerHTML = `${nightSky(app.h)}${topBar(app, M === 'sprint' ? [['tm', '', 'Time'], ['ln', '', 'Lines to go'], ['bs', '', 'Best']] : M === 'dig' ? [['tm', '', 'Time'], ['dg', '', 'Rubble left'], ['bs', '', 'Best']] : M === 'rush' ? [['tm', '', 'Time left'], ['sc', '', 'Score'], ['bs', '', 'Best']] : VS ? [['tm', '', 'Time'], ['st', '', 'Rows sent'], ['wn', '', 'Won']] : M === 'calm' ? [['sc', '', 'Score'], ['ln', '', 'Lines'], ['bs', '', 'Most lines']] : [['sc', '', 'Score'], ['ln', '', 'Lines'], ['lv', '', 'Level']])}
    <button class="hold" data-a="hold" style="top:${y0 + 50}px"><span>Hold</span><canvas id="hc" width="120" height="80"></canvas></button><div class="next" style="top:${y0 + 50}px"><span>Next</span><canvas id="nc" width="360" height="80"></canvas></div>
    <canvas id="bc" width="${C * 10 * Q}" height="${C * 20 * Q}" style="position:absolute;left:${X}px;top:${Y}px;width:${C * 10}px;height:${C * 20}px;border-radius:10px"></canvas>
    ${VS ? `<div class="rival" style="left:${FX}px;top:${Y}px;width:${F * 10}px">${BOLT}<b>Bolt</b><canvas id="fc" width="${F * 10 * Q}" height="${F * 20 * Q}" style="width:${F * 10}px;height:${F * 20}px"></canvas></div>` : ''}
    <div class="pad" style="bottom:${padB}px">${[['left', 'Left'], ['right', 'Right'], ['turn', 'Turn'], ['down', 'Down'], ['drop', 'Drop']].map(a => `<button data-k="${a[0]}" aria-label="${a[1]}">${ico(a[0])}</button>`).join('')}</div>
    <div class="gcard glass" id="gc" style="bottom:auto;top:${Y + C * 7}px"><p class="h2" id="gt"></p><p id="gm"></p><p class="goal" id="go"></p><div class="row2"><button class="pill plain" data-a="fresh">Start over</button><button class="pill plain" data-a="mode">Change game</button></div><button data-how="blocks">How to play</button></div>`;
  el.querySelector('.solbar').style.top = y0 + 'px';
  const q = s => el.querySelector(s), x = q('#bc').getContext('2d'); x.scale(Q, Q); const fx = VS && q('#fc').getContext('2d'); if (fx) fx.scale(Q, Q);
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
    if (g.incoming) { x.fillStyle = '#FF6F86'; x.beginPath(); x.roundRect(0, Math.max(0, 20 - g.incoming) * C, 6, Math.min(20, g.incoming) * C, 3); x.fill(); } // rubble on its way
    if (flash) { x.fillStyle = `rgba(255,255,255,${flash.t * 2.500})`; flash.rows.forEach(r => x.fillRect(0, (r - 2) * C, C * 10, C)); }
    if (word) { x.save(); x.globalAlpha = Math.min(1, word.t * 2.5); x.fillStyle = '#FFF'; x.shadowColor = '#04091A'; x.shadowBlur = 14; x.font = `500 ${C * .95}px Jost`; x.textAlign = 'center'; x.fillText(word.s, C * 5, C * (word.y - (1.1 - word.t) * 1.4)); x.restore(); }
  }
  function drawFoe() {
    const f = g.foe; fx.clearRect(0, 0, F * 10, F * 20); fx.fillStyle = 'rgba(6,9,24,.62)'; fx.fillRect(0, 0, F * 10, F * 20);
    f.grid.forEach((r, j) => r.forEach((k, i) => { if (k && j > 1) cell(fx, i * F, (j - 2) * F, F, k); })); if (!f.over) f.cells().forEach(([a, b]) => { if (b > 1) cell(fx, a * F, (b - 2) * F, F, f.p.k); });
    if (f.incoming) { fx.fillStyle = '#FF6F86'; fx.fillRect(0, Math.max(0, 20 - f.incoming) * F, 3, Math.min(20, f.incoming) * F); }
  }
  let shown = '';
  function hud() {
    const n = [g.score, g.held, g.canHold, g.queue.slice(0, 3), g.lines, TIMED || VS ? Math.floor(g.time) : 0, g.sent, VS && boltGames(G)[0]].join(); if (n === shown) return; shown = n;
    const put = (k, v) => { const d = q('#' + k); if (d) d.textContent = v; };
    put('sc', g.score.toLocaleString()); put('ln', M === 'sprint' ? Math.max(0, 40 - g.lines) : g.lines.toLocaleString()); put('lv', g.level); put('tm', clock(M === 'rush' ? Math.ceil(Blocks.RUSH - g.time) : g.time)); if (M === 'dig') put('dg', g.rubble()); if (VS) { put('st', g.sent); put('wn', boltGames(G)[0].toLocaleString()); } put('bs', RACE ? (G[M] ? clock(G[M]) : 'None') : M === 'rush' ? Math.max(G.rush, g.score).toLocaleString() : Math.max(G.calm, g.lines).toLocaleString()); small(q('#hc'), g.held ? [g.held] : []); q('#hc').style.opacity = g.canHold ? 1 : .4; small(q('#nc'), g.queue.slice(0, 3));
  }
  let left = false; // the game on the table was put aside for another
  const store = () => { if (left) return; G.cur = g.over ? null : g; if (M === 'classic') G.best = Math.max(G.best, g.score); if (M === 'rush') G.rush = Math.max(G.rush, g.score); if (M === 'calm') G.calm = Math.max(G.calm, g.lines); app.save(); };
  const started = () => !g.over && (g.score || g.lines || g.time > 0);
  function card() {
    const begun = started(); q('#go').innerHTML = app.goalLine('blocks') + app.quickLine('blocks');
    q('#gt').textContent = g.won ? { sprint: 'Forty lines', dig: 'Dug out', rush: 'Time’s up', versus: 'You beat Bolt' }[M] : g.over ? VS ? 'Bolt wins this one' : 'Game over' : begun ? 'Paused' : BLOCK_MODES.find(m => m[0] === M)[1];
    q('#gm').textContent = g.over && VS ? `You’ve won ${boltGames(G)[0].toLocaleString()} and lost ${boltGames(G)[1].toLocaleString()}. Tap to go again` : g.won && RACE ? `Done in ${clock(g.time)}${!wasTime || g.time < wasTime ? ', your best yet' : ''}. Tap to go again` : g.over && RACE ? `${M === 'dig' ? some(g.rubble(), 'row', 'rows') : some(40 - g.lines, 'line', 'lines')} to go. Tap to try again` : g.over ? `${some(g.score, 'point', 'points')}${g.score && M !== 'calm' && g.score > was ? ', your best yet' : ''}. Tap to go again` : begun ? 'Tap to go on' : 'Tap to play'; q('[data-a=fresh]').hidden = g.over || !begun; perch(q('#gc'), begun ? .5 : 0); q('#gc').hidden = false;
  }
  const old = () => [M === 'rush' ? G.rush : G.best, RACE ? G[M] : 0]; let [was, wasTime] = old(), late = 0, touch = 0, lv = g.level;
  function landed(r) {
    if (!r) return; if (VS) { g.foe.incoming += g.out; if (g.out && !g.note) g.note = `${some(g.out, 'row', 'rows')} to Bolt`; g.out = 0; if (g.rose) { g.note = `${some(g.rose, 'row', 'rows')} from Bolt`; g.rose = 0; app.sfx('hit'); app.buzz('tap'); } } G.lines += r.length; if (r.length && M === 'classic' && g.level > lv && !g.note) g.note = `Level ${g.level}`; lv = g.level;
    if (r.length && app.did('blocks', { rows: r.length, [{ 3: 'three', 4: 'four' }[r.length]]: 1, combo: g.combo, score: g.score })) g.note = 'Goal done'; if (g.note) { word = { s: g.note, t: 1.1, y: Math.max(4, Math.min(18, (r[0] ?? 12) - 1)) }; g.note = ''; } app.sfx(r.length ? 'clear' : 'place', r.length); if (!r.length) app.buzz('tick');
    if (r.length) { flash = { rows: r, t: .22 }; app.buzz('tap'); }
    if (g.over) { paused = true; soft = false; late = touch = performance.now(); G.games++; app.sfx(g.won ? 'win' : 'hit'); app.buzz(g.won ? 'win' : 'hit'); if (VS) { const l = g.foe.bot.level, v = G.versus[l] = G.versus[l] || [0, 0]; v[g.won ? 0 : 1]++; if (l === 'match') G.every = Blocks.learn(G.every, g.won); } if (g.won && RACE) G[M] = Math.min(G[M] || 1e9, g.time); store(); card(); }
  }
  // The board is drawn only when it looks different: the rules make a new piece or a new grid for every change. While paused the loop rests.
  const loop = now => {
    raf = 0; const dt = Math.min(.05, (now - (last || now)) / 1000), fading = flash || word; last = now; if (flash && (flash.t -= dt) <= 0) flash = null; if (word && (word.t -= dt) <= 0) word = null;
    if (!paused) landed(g.tick(dt, soft));
    if (VS) {
      const r = !paused && Blocks.play(g.foe, dt, Math.random); if (r) { g.incoming += g.foe.out; g.foe.out = 0; seen = []; if (g.foe.over && !g.over) { g.over = g.won = true; landed([]); } }
      const his = [g.foe.p, g.foe.grid, g.foe.incoming]; if (his.some((v, i) => v !== saw[i])) { saw = his; drawFoe(); }
    }
    const look = [g.p, g.grid, g.over];
    if (fading || flash || word || look.some((v, i) => v !== seen[i])) { seen = look; draw(); } hud();
    if (!paused || flash || word) raf = requestAnimationFrame(loop);
  };
  const run = () => { if (!raf) { last = 0; raf = requestAnimationFrame(loop); } };
  let fast; const act = { left: () => g.shift(-1) && app.sfx('slip'), right: () => g.shift(1) && app.sfx('slip'), turn: () => g.turn(1) && app.sfx('turn'), back: () => g.turn(-1) && app.sfx('turn'), drop: () => { landed(g.drop()); if (!matchMedia('(prefers-reduced-motion:reduce)').matches) q('#bc').animate([{}, { transform: 'translateY(5px)' }, {}], { duration: 130, easing: 'ease-out' }); }, down: () => { if (g.down(true)) g.fall = 0; clearTimeout(fast); fast = setTimeout(() => { soft = !paused; }, 170); } }; // one row for a tap, then it runs while you hold on
  const fresh = () => { [was, wasTime] = old(); g = begin(); lv = g.level; shown = ''; paused = false; q('#gc').hidden = true; run(); };
  function wake() { if (!paused) return false; if (g.over) { const now = performance.now(), busy = now - touch < 350; touch = now; if (now - late > 900 && !busy) fresh(); return true; } // thumbs still busy with the last game don't start the next one
    paused = false; q('#gc').hidden = true; run(); return true; }
  function pause() { if (paused) return false; paused = true; soft = false; letGo(); store(); card(); return true; }
  // Two thumbs can be down at once: remember which button each finger holds.
  const held = {}; let rep, repBy = null; const letGo = () => { clearTimeout(rep); clearTimeout(fast); clearInterval(rep); repBy = null; };
  el.onpointerdown = e => {
    if (e.target.closest('[data-a],[data-how],[data-cat]') || wake()) return;
    if (e.target.id === 'bc') { if (!pull) { const [a, b] = unit(el, e); pull = { id: e.pointerId, x: a, y: b, x0: a, y0: b, t: e.timeStamp, axis: '' }; } return; }
    const k = e.target.closest('[data-k]')?.dataset.k; if (!k) return;
    held[e.pointerId] = k; act[k]();
    if (k === 'left' || k === 'right') { letGo(); repBy = e.pointerId; rep = setTimeout(() => { rep = setInterval(() => { if (!paused) act[k](); }, 45); }, 190); }
  };
  // On the board itself: drag sideways to move the piece along with your finger, drag down to lower it, flick down to drop it, tap to turn it.
  let pull = null;
  el.onpointermove = e => {
    if (!pull || e.pointerId !== pull.id || paused) return; const [a, b] = unit(el, e), way = pull;
    if (!way.axis) { if (Math.hypot(a - way.x0, b - way.y0) < 12) return; way.axis = Math.abs(a - way.x0) >= Math.abs(b - way.y0) ? 'x' : 'y'; }
    const across = Math.abs(a - way.x), under = b - way.y;
    if (way.axis === 'x' && under > C * 1.2 && under > across * 1.5) { way.axis = 'y'; way.bent = true; way.at = g.queue.length; way.y = b - C; } // over, then down, without lifting your finger
    else if (way.axis === 'y' && way.at !== undefined && across > C * 1.2 && across > under * 1.5) { way.axis = 'x'; way.bent = true; way.x = a - Math.sign(a - way.x) * C * .8; }
    if (way.axis === 'x') while (Math.abs(a - way.x) >= C * .8) { const d = Math.sign(a - way.x); way.x += d * C * .8; way.y = b; act[d < 0 ? 'left' : 'right'](); }
    else { if (e.timeStamp - way.t > 200 && way.at === undefined) way.at = g.queue.length; // slower than a flick, so it lowers row by row, counted from where the pull began
      if (way.at === g.queue.length) while (b - way.y >= C) { way.y += C; way.x = a; g.down(true); } }
  };
  const letDown = e => {
    if (pull?.id !== e.pointerId) return; const way = pull, [a, b] = unit(el, e); pull = null; if (paused || e.type === 'pointercancel') return;
    if (!way.axis) act[way.x0 < 206 ? 'back' : 'turn'](); else if (way.axis === 'y' && !way.bent && b - way.y0 > 45 && e.timeStamp - way.t < 260) act.drop();
  };
  el.onpointerup = el.onpointercancel = e => { letDown(e); if (held[e.pointerId] === 'down') { clearTimeout(fast); soft = false; } if (repBy === e.pointerId) letGo(); delete held[e.pointerId]; };
  el.onclick = e => { const a = e.target.closest('[data-a]')?.dataset.a; if (a === 'home') app.home(); if (a === 'hold' && !wake() && g.hold()) { app.sfx('turn'); if (g.over || g.note) landed([]); } if (a === 'fresh') over(); if (a === 'mode') modes(); };
  function over() { // asks first: a long game is worth more than a stray tap
    app.sfx('tap'); app.sheet(`<h2 class="h2">Start over?</h2><p>This ends the game you’re on${VS ? '' : ', at '}${VS ? '' : M === 'calm' || M === 'sprint' ? some(g.lines, 'line', 'lines') : some(g.score, 'point', 'points')}.</p><button class="pill wide" data-k="1">Keep playing</button><button class="pill plain wide" data-n="1">Start over</button>`, e => {
      if (e.target.closest('[data-k]')) { app.closeSheet(); wake(); } if (e.target.closest('[data-n]')) { app.closeSheet(); store(); fresh(); }
    });
  }
  function modes(mode = M, start = G.start, foe = G.foe) { // nothing changes until Start
    const best = blocksBest(G);
    const waits = mode === M ? started() && g : G.kept[mode], later = waits && (mode === 'versus' ? waits.foe?.bot.level !== foe : mode === 'classic' && waits.start !== start); // each way to play keeps its own game. A choice made now counts from the next one
    app.sheet(`<h2 class="h2">Falling Blocks</h2><div role="radiogroup">${BLOCK_MODES.map(([k, t, d]) => `<button class="line" role="radio" data-m="${k}" aria-checked="${k === mode}"><span><b>${t}</b><small>${d}${best[k] ? '. ' + best[k] : ''}</small></span><i class="dot"></i></button>`).join('')}</div>
      ${mode === 'classic' ? `<h2 class="h2">Start at level</h2><div class="seg">${[1, 3, 5, 8, 12].map(n => `<button data-l="${n}" aria-pressed="${n === start}">${n}</button>`).join('')}</div>` : ''}${mode === 'versus' ? `<h2 class="h2">How good is Bolt?</h2><div class="seg">${BOLT_PLAYS.map(([k, t]) => `<button data-f="${k}" aria-pressed="${k === foe}">${t}</button>`).join('')}</div><p class="rules">${BOLT_PLAYS.find(b => b[0] === foe)[2]}${G.versus[foe] ? `. You’ve won ${G.versus[foe][0].toLocaleString()} and lost ${G.versus[foe][1].toLocaleString()}` : ''}</p>` : ''}${later ? `<p class="rules">Your game goes on ${mode === 'versus' ? 'against the Bolt it began with' : 'as it began'}. This is for the next one.</p>` : ''}${waits ? '<button class="pill wide" data-n="go">Go on with your game</button><button class="pill plain wide" data-n="new">Start over</button>' : '<button class="pill wide" data-n="new">Start</button>'}${howRow('blocks')}`, e => {
      const m = e.target.closest('[data-m]')?.dataset.m, l = e.target.closest('[data-l]')?.dataset.l, f = e.target.closest('[data-f]')?.dataset.f; if (m || l || f) { app.sfx('tap'); modes(m || mode, l ? +l : start, f || foe); }
      const n = e.target.closest('[data-n]')?.dataset.n; if (!n) return; app.closeSheet(); G.start = start; G.foe = foe; app.save(); if (n === 'go' && mode === M) return;
      store(); left = true; if (mode !== M && started()) G.kept[M] = G.cur; G.cur = n === 'go' ? G.kept[mode] : null; delete G.kept[mode]; G.mode = mode; app.save(); app.redraw();
    });
  }
  draw(); hud(); card(); run();
  return { state: () => Object.assign(g, { paused }), pause, stop() { store(); cancelAnimationFrame(raf); letGo(); el.onpointerdown = el.onpointermove = el.onpointerup = el.onpointercancel = el.onclick = null; } };
}
