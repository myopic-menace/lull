// The Solitaire table, for every kind in solitaire-kinds.js. A game is saved as its deal and the list of moves, and replayed when it opens.
const SOL_RULES = {
  freecell: 'Every card is face up. Build down in alternating colors, and park up to four cards in the free cells at the top left. Every deal can be won.',
  tripeaks: 'Clear the three peaks. Tap a free card that is one higher or lower than the open card at the bottom. An ace goes with a king. Longer streaks without the deck score more. Every deal can be won.',
  pyramid: 'Clear the pyramid. Tap two free cards that add up to 13: queen and ace, jack and 2, 10 and 3, and so on. A king goes alone. You can go through the deck three times. Every deal can be won.',
  yukon: 'Like Klondike without a deck. Any open card can move with everything on top of it, even when those aren’t in order. Every deal can be won.',
  golf: 'The hard one. Clear the table. Tap the last card of a column when it is one higher or lower than the open card at the bottom. An ace and a king don’t join. Every deal can be won.'
};
// The long road: a stop opens when you are at most three behind it. Its stars are kept as bits: 1 won, 2 without a hint, 4 in time.
const isOpen = (way, n) => n <= Object.keys(way.stars).length + 3 || n in way.stars;
const nextStop = (way, from = way.at) => { for (let i = 1; i <= ROAD.length; i++) { const n = (from + i - 1) % ROAD.length + 1; if (!way.stars[n] && isOpen(way, n)) return n; } return 0; };
const starsIn = (b = 0) => (b & 1) + (b >> 1 & 1) + (b >> 2 & 1), stars = b => `<i class="stars" aria-hidden="true">${[0, 1, 2].map(i => `<svg viewBox="0 0 24 24" class="${i < starsIn(b) ? 'got' : ''}"><path d="M12 2.500l2.900 6.100 6.700.900-4.900 4.700 1.200 6.700-5.900-3.200-5.900 3.200 1.200-6.700L2.400 9.500l6.700-.900z"/></svg>`).join('')}</i>`;
function solitaireView(el, app) {
  const save = app.data.sol, opts = save.opts, way = save.road, R = !app.daily && ROAD[way.at - 1] || null; // R: this is a stop on the long road
  const kind = app.daily ? 'klondike' : R ? R[0] : save.kind, FINE = matchMedia('(prefers-reduced-motion:reduce)').matches;
  if (R && way.cur && way.cur.stop !== way.at) way.cur = null;
  const box = app.slot(R ? way : kind === 'klondike' ? save : { get cur() { return save.games[kind]; }, set cur(c) { save.games[kind] = c; } });
  const stats = d => save.stats[d] = save.stats[d] || { played: 0, won: 0, row: 0, bestRow: 0, time: 0, moves: 0 };
  const barY = barTop(app), foot = footGap(app), geo = { y: barY + 66, foot: app.h - foot - 64 - 18 };
  let past = [], s, cur, timers = [];
  const later = (f, ms) => timers.push(setTimeout(f, ms));
  const pick = () => app.daily ? dailyDeal(app.daily) : R ? { seed: R[1], stop: way.at, ...(kind === 'klondike' && { draw: R[3] }), ...(kind === 'spider' && { suits: R[3] }) } : SOL_KINDS[kind](app, geo).pick(opts);
  const newGame = () => ({ ...pick(), log: [], t: 0, helped: false, done: false });
  cur = box.cur = box.cur || newGame();
  const K = SOL_KINDS[kind](app, geo, cur), S = K.S, W = K.W, H = K.H;
  const apply = (o, m) => m ? S.move(o, m[0], m[1], m[2]) : K.stock?.(o);
  s = K.deal(cur); for (let i = 0; i < cur.log.length; i++) { const o = apply(s, cur.log[i]); if (!o) { cur.log.length = i; break; } past.push(s); s = o; }

  const second = K.second || ['Score', s => s.score];
  el.innerHTML = `<div class="felt"></div>
    ${topBar(app, [['tm', '', 'Time'], ['solS', '', second[0]], ['solM', '', K.third[0]]])}
    <div class="tbl" id="tbl" style="--cw:${W}px;--ch:${H}px"></div>
    ${footBar(app, [app.daily ? ['over', 'turn', 'Restart'] : R ? ['road', 'star', 'Stop ' + way.at] : ['new', 'new', 'New'], ['hint', 'hint', 'Hint'], ['undo', 'undo', 'Undo']])}
    ${!cur.log.length && !Object.keys(way.stars).length && Object.values(save.stats).every(g => !g.played) ? `<p class="tip" style="bottom:${foot + 80}px">${newTo(kind)}</p>` : ''}<button class="finish pill" data-a="finish" style="bottom:${foot + 80}px" hidden>Finish for me</button>`;
  const tbl = el.querySelector('#tbl'), q = x => el.querySelector(x), slotAt = {}, slotEl = {};
  for (const [id, x, y, m] of K.slots) { const d = document.createElement('div'); d.className = 'slot'; d.style.cssText = `left:${x}px;top:${y}px`; if (m === null) d.hidden = true; d.innerHTML = m === 'turn' ? ico('turn') : m || ''; tbl.append(d); slotAt[id] = [x, y]; slotEl[id] = d; }
  const back = cardBack(), cards = [], at = [];
  for (let c = 0; c < K.n; c++) {
    const d = document.createElement('div');
    d.className = 'card'; d.dataset.c = c;
    d.innerHTML = `<div class="flip"><div class="front">${K.face(c)}</div><div class="back">${back}</div></div>`;
    tbl.append(d); cards.push(d); at.push({});
  }
  const place = id => slotAt[id] || slotAt[id[0]];

  let chosen = null; // Pyramid: the first card of a pair
  function choose(id, c) { if (chosen) cards[chosen.c].classList.remove('pickd'); chosen = id ? { id, c } : null; if (id) cards[c].classList.add('pickd'); }
  function layout() {
    choose(null);
    K.place(s, (id, i, c, x, y, up, z0 = 1) => {
      const d = cards[c], a = at[c], z = z0 + i;
      if (a.x !== x || a.y !== y || !d.style.transform || a.off) d.style.transform = `translate(${x}px,${y}px)`;
      if (a.z !== z || a.off) d.style.zIndex = z; if (a.up !== up) d.classList.toggle('up', up);
      at[c] = { id, i, x, y, z, up };
    });
    if (past.length) q('.tip')?.remove(); q('#solS').textContent = second[1](s); q('#solM').textContent = K.third[1](s); clock();
    q('[data-a=undo]').disabled = !past.length || cur.done; if (app.daily) q('[data-a=over]').disabled = !past.length || cur.done; q('.finish').hidden = cur.done || !ends(); 
  }
  // The moves that end the game by themselves, where that is certain.
  let endsAt, endsBy; const ends = () => { if (endsAt !== s) { endsAt = s; endsBy = K.finish ? K.finish(s) : S.canFinish?.(s) ? [] : null; } return endsBy; };
  const clock = () => { q('#tm').textContent = mmss(cur.t); };
  // With the switch on, a card that nothing on the table can still need goes up by itself. Undo takes those back together with your own move.
  const byItself = new Set(), climbs = ['klondike', 'freecell', 'yukon'].includes(kind);
  function spare() { const low = Math.min(...s.f.map(p => p.length)); for (const k of ['w', 'c', 't']) for (const [i, p] of (k === 'w' ? [s.w || []] : s[k] || []).entries()) { const c = p.at(-1), id = k === 'w' ? k : k + i; if (c === undefined || c % 13 > low + 1) continue; for (let f = 0; f < 4; f++) if (S.canMove(s, id, 1, 'f' + f)) return [[id, 1, 'f' + f], c]; } return null; }
  const climb = () => { if (!opts.up || !climbs) return; const at = s; later(() => { if (s !== at || cur.done || d || app.sheetOpen()) return; const m = spare(); if (m) { byItself.add(past.length); go(m[0], [m[1]]); } }, 190); };
  function go(m, moved = []) { // m: [from, n, to], or 0 for the deck
    const o = apply(s, m);
    if (!o) return false;
    const hidden = k => k.down ? k.down.reduce((a, b) => a + b, 0) : 0, runs = k => kind === 'spider' ? k.f.length : 0, turned = hidden(o) < hidden(s), done = runs(o) > runs(s);
    past.push(s); s = o; cur.log.push(m); lit = null; clearHint();
    layout();
    moved.forEach((c, i) => { cards[c].style.zIndex = 200 + i; later(() => { cards[c].style.zIndex = at[c].z; }, 260); });
    app.sfx(done ? 'clear' : !m || turned ? 'flip' : 'card'); if (done) app.buzz('tap'); else if (m && m[2][0] === 'f') app.buzz('tick'); app.save(); climb();
    if (S.won(o)) win(); else if (K.stuck(o)) stuck();
    return true;
  }
  // Where nothing at all can move, a card stays until you undo or look away. Klondike and Spider can't be so sure, so they only mention it.
  function stuck() { if (!K.sure) return app.say('Nothing obvious left to play'); hintCard(el, app, 'No moves left. Undo and try another way, or tap New for new cards.', 'Undo', () => q('[data-a=undo]').click()); }
  function deck() { if (cur.done) return; if (!go(0)) { app.sfx('no'); if (K.noStock) app.say(K.noStock(s)); } }

  let hintT, lit = null, ask = 0; // lit: the move the last hint showed, until another is played. ask: ask: which hint is being looked for
  function clearHint() { clearTimeout(hintT); ask++; tbl.querySelectorAll('.glow').forEach(e => e.classList.remove('glow')); }
  function hint() {
    clearHint(); cur.helped = true;
    if (!K.look) return point(K.hint(s));
    const look = K.look(s), id = ask, t0 = performance.now(); let told = 0;
    const on = () => {
      if (id !== ask) return; const t = performance.now(); let h; while ((h = look()) === undefined && performance.now() - t < 12);
      if (h !== undefined) { if (told) app.say(''); return point(h); } if (t - t0 > 250 && t - told > 2000) { told = t; app.say('Looking for a way to win'); } later(on, 0);
    }; on();
  }
  function point(h) {
    if (!h) return app.say(past.length ? 'Nothing left to play here. Undo may help' : 'Nothing obvious left to play');
    if (h.unsure) app.say('No sure way to win found. This may help'); if (h.lost) app.say('No way to win found from here. Undo may help');
    lit = h; if (h.draw) (s.s.length ? cards[s.s[s.s.length - 1]] : slotEl.s).classList.add('glow');
    else {
      const b = S.pile(s, h.to);
      S.pile(s, h.from).slice(-h.n).forEach(c => cards[c].classList.add('glow'));
      (b.length ? cards[b[b.length - 1]] : slotEl[h.to]).classList.add('glow');
    }
    hintT = setTimeout(clearHint, 1600);
  }
  let fin;
  function finish() {
    clearInterval(fin); q('.finish').hidden = true;
    const l = K.finish ? ends()?.slice() : null; let mine = s; // l: the whole way there. It stops when you play a card yourself
    fin = setInterval(() => { if (l && s !== mine) return clearInterval(fin); const m = l ? l.shift() : S.finishMove(s); if (!m || S.won(s) || !go(m.draw ? 0 : [m.from, m.n, m.to])) return clearInterval(fin); mine = s; q('.finish').hidden = true; if (S.won(s)) clearInterval(fin); }, l?.length > 60 ? 70 : 95);
  }

  let raf;
  function win() {
    const first = !cur.done; let note = '';
    if (first) {
      cur.done = true;
      if (app.daily) note = app.dailyWon(cur.t); else {
        const g = stats(K.statKey(cur)); g.played++; g.won++; if (cur.helped === false) g.clean = (g.clean || 0) + 1; g.row++; g.bestRow = Math.max(g.bestRow, g.row);
        if (cur.helped !== true && (!g.time || cur.t < g.time)) { if (g.time) note = 'Your fastest win'; g.time = cur.t; }
        if (K.points && s.score > (g.points || 0)) { if (g.points) note = 'Your best score'; g.points = s.score; }
        if (R) { const had = way.stars[way.at] || 0, now = 1 | (cur.helped === false ? 2 : 0) | (cur.t <= R[2] ? 4 : 0); way.stars[way.at] = had | now; cur.stars = now; }
        if (!g.moves || s.moves < g.moves) { if (g.moves && !note) note = 'Your fewest moves'; g.moves = s.moves; }
      }
      app.save(); app.sfx('win'); app.buzz('win');
    }
    q('[data-a=undo]').disabled = true; if (app.daily) q('[data-a=over]').disabled = true; q('.finish').hidden = true;
    const show = () => R ? perch(endBox(el, `Stop ${way.at} done`, `${stars(way.stars[way.at])}<br>${some(s.moves, 'move', 'moves')} in ${mmss(cur.t)}${unaided(cur)}`, nextStop(way) ? 'Next stop' : 'See the road', nextStop(way) ? ['road', 'The road'] : '')) : perch(endBox(el, note || 'You won', `${K.points ? some(s.score, 'point', 'points') : some(s.moves, 'move', 'moves')} in ${mmss(cur.t)}${unaided(cur)}${app.daily ? '' : bestSay(cur.t, stats(K.statKey(cur)).time, cur.helped)}`, app.daily ? 'Back to today' : 'Play again'));
    if (!first) { cards.forEach(d => { d.style.visibility = 'hidden'; }); return show(); }
    if (FINE) return later(show, 400);
    later(() => toss(show), 420);
  }
  // Every card is tossed up from its pile, kings first, and falls off the table.
  function toss(show) {
    const order = K.win(s), gap = 3.640 / order.length; let shown = false;
    tbl.classList.remove('live');
    const reveal = () => { if (!shown) { shown = true; show(); } };
    let live = [], n = 0, t = 0, last = 0;
    const step = now => {
      const dt = Math.min(.033, (now - (last || now)) / 1000); last = now; t += dt;
      while (n < order.length && t > n * gap) { const [c, x, y = geo.y] = order[n++]; cards[c].style.zIndex = 300 + n; live.push({ d: cards[c], x, y, a: 0, vx: (Math.random() < .5 ? -1 : 1) * (50 + Math.random() * 170), vy: -240 - Math.random() * 300, va: (Math.random() - .5) * 200 }); }
      for (const k of live) { k.vy += 460 * dt; k.x += k.vx * dt; k.y += k.vy * dt; k.a += k.va * dt; k.d.style.transform = `translate(${k.x}px,${k.y}px) rotate(${k.a}deg)`; if (k.y > app.h + 60) k.d.style.visibility = 'hidden'; }
      live = live.filter(k => k.y <= app.h + 60);
      if (n < order.length || live.length) raf = requestAnimationFrame(step);
      if (n === order.length && (t > 5 || !live.length)) reveal();
    };
    later(reveal, 8000); // also when the phone is too busy to draw smoothly
    raf = requestAnimationFrame(step);
  }

  const leave = () => { if (cur.log.length && !cur.done) { const g = stats(K.statKey(cur)); g.played++; g.row = 0; } }; // a game you had begun counts as played
  function start(same) {
    leave(); box.cur = same ? { ...cur, log: [], t: 0, done: false } : newGame();
    app.save(); app.sfx('flip'); app.redraw();
  }
  function overSheet() { // today's deal from the top. The time goes on, so it stays fair
    app.sheet('<h2 class="h2">Start again?</h2><p>The cards go back to how they were dealt. Your time keeps going.</p><button class="pill wide" data-n="1">Start again</button><button class="pill plain wide" data-k="1">Keep playing</button>', e => {
      if (e.target.closest('[data-k]')) { app.sfx('tap'); app.closeSheet(); }
      if (e.target.closest('[data-n]')) { app.closeSheet(); box.cur = { ...cur, log: [], done: false }; app.save(); app.sfx('flip'); app.redraw(); }
    });
  }
  const begun = c => c && c.log.length && !c.done;
  function goStop(n) { if (R) { if (n !== way.at || cur.done) leave(); } else if (begun(way.cur) && way.cur.stop !== n) { const c = way.cur, g = stats(SOL_KINDS[ROAD[c.stop - 1][0]](app, geo, c).statKey(c)); g.played++; g.row = 0; } way.at = n; if (way.cur?.stop !== n || way.cur.done) way.cur = null; app.save(); app.sfx('flip'); app.redraw(); }
  function roadSheet() { // every stop, and the stars found there
    const S = way.stars, n = Object.keys(S).length, all = Object.values(S).reduce((a, b) => a + starsIn(b), 0);
    app.sheet(`<h2 class="h2">The long road</h2><div class="nums">${[[n, 'Stops won'], [all, 'Stars'], [ROAD.length - n, 'To go']].map(x => `<div><b>${x[0]}</b><span>${x[1]}</span></div>`).join('')}</div>
      <p class="rules">A hundred deals of seven kinds, from easy to hard. Each can be won, and holds three stars.</p>${n < ROAD.length ? `<button class="pill wide" data-s="${nextStop(way, 0)}">${begun(way.cur) && way.cur.stop === nextStop(way, 0) ? 'Go on with' : 'Play'} stop ${nextStop(way, 0)}</button>` : ''}<button class="pill plain wide" data-n="1">Other Solitaire</button>
      <div class="pics road">${ROAD.map((r, i) => `<button data-s="${i + 1}" ${isOpen(way, i + 1) ? '' : 'disabled'} class="${way.at === i + 1 ? 'on' : ''}" aria-label="Stop ${i + 1}, ${SOL_NAMES[r[0]]}, ${starsIn(S[i + 1])} of 3 stars"><b>${i + 1}</b>${isOpen(way, i + 1) ? stars(S[i + 1]) : ''}</button>`).join('')}</div>`, e => {
      const b = e.target.closest('[data-s]'); if (b) { app.sfx('tap'); stopSheet(+b.dataset.s); } if (e.target.closest('[data-n]')) { app.sfx('tap'); newSheet(); }
    });
  }
  function stopSheet(n) {
    const [k, , par, x] = ROAD[n - 1], had = way.stars[n] || 0, here = begun(way.cur) && way.cur.stop === n, other = begun(way.cur) && !here;
    const goal = (bit, t) => `<div class="line"><i class="tick ${had & bit ? 'on' : ''}">${had & bit ? ico('check') : ''}</i><span><b>${t}</b></span></div>`;
    app.sheet(`<h2 class="h2">Stop ${n}: ${SOL_NAMES[k]}</h2><p class="rules">${k === 'klondike' ? `Turn ${x === 3 ? 'three cards' : 'one card'} at a time.` : k === 'spider' ? { 1: 'One suit.', 2: 'Two suits.', 4: 'Four suits.' }[x] : k === 'golf' ? 'Clear the table.' : ''} A star for each of these, in one game or in several.</p>${goal(1, 'Win it')}${goal(2, 'Win without a hint')}${goal(4, `Win within ${mmss(par)}`)}
      <button class="pill wide" data-g="1">${here ? 'Go on with your game' : had ? 'Play it again' : 'Play'}</button>${here ? '<button class="pill plain wide" data-g="0">Deal it again</button>' : ''}${other ? `<p class="rules">This ends your game at stop ${way.cur.stop}.</p>` : ''}${howRow(k)}`, e => {
      const g = e.target.closest('[data-g]')?.dataset.g; if (!g) return; app.closeSheet(); if (g === '1' && here && R) return app.sfx('tap');
      if (g === '0') { const c = way.cur, s = stats(SOL_KINDS[k](app, geo, c).statKey(c)); s.played++; s.row = 0; way.cur = null; if (R) { way.at = n; app.save(); app.sfx('flip'); return app.redraw(); } } goStop(n);
    }, { up: roadSheet });
  }
  function newSheet() {
    let on = R ? save.kind : kind; const mine = !R;
    const draw = () => {
      const key = on === 'klondike' ? opts.draw : { freecell: 'fc', tripeaks: 'tp', pyramid: 'py', yukon: 'yk', golf: 'gf' }[on] || 's' + opts.suits, g = stats(key), waits = !(mine && on === kind) && begun(curOf(on)), n = Object.keys(way.stars).length;
      const row = (k, t, d, v) => `<button class="line" role="switch" data-o="${k}" aria-checked="${v}"><span><b>${t}</b><small>${d}</small></span><i class="sw"></i></button>`;
      const seg = (name, l, v) => `<div class="seg">${l.map(([k, t]) => `<button data-${name}="${k}" aria-pressed="${k === v}">${t}</button>`).join('')}</div>`;
      app.sheet(`<h2 class="h2">New game</h2><button class="line" data-road="1"><span><b>The long road</b><small>${n || begun(way.cur) ? `${some(n, 'stop', 'stops')} of ${ROAD.length} won` : 'A hundred deals, from easy to hard'}</small></span>${ico('right')}</button>${seg('kind', Object.entries(SOL_NAMES), on).replace('seg', 'seg kinds')}<div class="nums">${[[g.won.toLocaleString(), 'Won'], [winRate(g), 'Win rate'], [g.time ? mmss(g.time) : 'None', 'Best time'], g.points ? [g.points.toLocaleString(), 'Best score'] : [g.bestRow, 'Best streak']].map(x => `<div><b>${x[0]}</b><span>${x[1]}</span></div>`).join('')}</div>
        ${on === 'klondike' ? row('draw', 'Draw three', 'Turn three cards at a time', opts.draw === 3) + row('fair', 'Winnable deals only', 'Every deal has at least one way to win', opts.fair) + (opts.fair ? seg('hard', [['0', 'Any'], ['1', 'Easy'], ['2', 'Medium'], ['3', 'Hard']], String(opts.hard)) : '')
          : SOL_RULES[on] ? `<p class="rules">${SOL_RULES[on]}</p>`
          : seg('suits', [['1', 'One suit'], ['2', 'Two suits'], ['4', 'Four suits']], String(opts.suits)) + '<p class="rules">Build down from king to ace. A finished run of one suit leaves the table, and eight runs win. Tap the deck for a new row. ' + (spiderSure(opts.suits) ? 'Every deal can be won.' : 'Four suits is the hardest of all, and not every deal can be won.') + '</p>'}
        ${['klondike', 'freecell', 'yukon'].includes(on) ? row('up', 'Send cards up for me', 'As soon as nothing on the table can need them', !!opts.up) : ''}
        ${waits ? '<button class="pill wide" data-n="go">Go on with your game</button><button class="pill plain wide" data-n="new">Deal new cards</button>' : '<button class="pill wide" data-n="new">Deal new cards</button>'}${mine && on === kind && cur.log.length ? '<button class="pill plain wide" data-n="same">Start this deal again</button>' : ''}${mine && on === kind && begun(cur) ? '<p class="rules">This ends the game you’re on.</p>' : ''}${howRow(on)}`, e => {
        const hit = n => e.target.closest(`[data-${n}]`)?.dataset[n], o = hit('o'), n = hit('n'), k = hit('kind'), su = hit('suits'), hard = hit('hard'); if (hard) { opts.hard = +hard; app.save(); app.sfx('tap'); draw(); }
        if (k) { on = k; app.sfx('tap'); draw(); } if (su) { opts.suits = +su; app.save(); app.sfx('tap'); draw(); }
        if (o) { if (o === 'up') opts.up = !opts.up; else if (o === 'fair') opts.fair = !opts.fair; else opts.draw = opts.draw === 3 ? 1 : 3; app.save(); app.sfx('tap'); draw(); }
        if (e.target.closest('[data-road]')) { app.sfx('tap'); return roadSheet(); }
        if (!n) return; app.closeSheet();
        if (mine && on === kind) return start(n === 'same');
        if (n === 'new') { const c = curOf(on); if (c?.log.length && !c.done) { const g = stats(SOL_KINDS[on](app, geo, c).statKey(c)); g.played++; g.row = 0; } if (on === 'klondike') save.cur = null; else save.games[on] = null; }
        way.at = 0; save.kind = on; app.save(); app.sfx('flip'); app.redraw();
      });
    };
    draw();
  }
  const curOf = k => k === 'klondike' ? save.cur : save.games[k];

  // Drag, or tap to send a card where it fits.
  let d = null;
  const inside = ([a, b, w, h], x, y) => x > a && x < a + w && y > b && y < b + h, targets = K.targets || [...K.slots.map(k => k[0]).filter(id => id.length > 1 && id !== 's' && id !== 'w')];
  // The card that lies there. One still flying past doesn't catch the tap, so quick play works.
  const cardAt = (x, y) => at.reduce((best, a, c) => inside([a.x, a.y, W, H], x, y) && (best < 0 || a.z >= at[best].z) ? c : best, -1);
  tbl.onpointerdown = e => {
    if (cur.done || d) return;
    const [x, y] = unit(el, e);
    if (K.stockAt && inside(K.stockAt(), x, y)) return void deck();
    const c = cardAt(x, y); if (c < 0) return;
    const { id, i } = at[c], pl = S.pile(s, id), n = pl.length - i;
    if (!S.canLift(s, id, n)) { if (at[c].up && id[0] === 't') { app.sfx('no'); shake([c]); } return; }
    d = { p: e.pointerId, id, n, list: pl.slice(i), x, y, moved: false }; tbl.setPointerCapture(e.pointerId);
  };
  const shake = l => l.forEach(c => { cards[c].classList.add('no'); later(() => cards[c].classList.remove('no'), 320); });
  tbl.onpointermove = e => {
    if (!d || e.pointerId !== d.p) return;
    const [x, y] = unit(el, e); d.dx = x - d.x; d.dy = y - d.y;
    if (!d.moved) { if (Math.hypot(d.dx, d.dy) < 7) return; d.moved = true; d.list.forEach(c => cards[c].classList.add('held')); clearHint(); }
    d.list.forEach((c, i) => { at[c].off = true; cards[c].style.transform = `translate(${at[c].x + d.dx}px,${at[c].y + d.dy}px)`; cards[c].style.zIndex = 300 + i; });
  };
  tbl.onpointerup = tbl.onpointercancel = e => {
    if (!d || e.pointerId !== d.p) return;
    const g = d; d = null; g.list.forEach(c => cards[c].classList.remove('held'));
    if (!g.moved) {
      if (e.type === 'pointercancel') return;
      if (lit && !K.pairs && lit.from === g.id && g.n <= lit.n) { const l = S.pile(s, lit.from).slice(-lit.n); if (go([lit.from, lit.n, lit.to], l)) return; } // a card the hint lit up goes where the hint said
      if (K.pairs && S.best(s, g.id) !== 'f') { // two taps make a pair
        const c = g.list[0]; if (chosen && S.canMove(s, chosen.id, 1, g.id)) return void go([chosen.id, 1, g.id], [chosen.c, c]);
        app.sfx('tap'); return void choose(chosen?.c === c ? null : g.id, c);
      }
      const to = S.best(s, g.id, g.n); if (K.keepTop && g.id[0] === 'f') return; // a finished card comes back only when you drag it
      if (to) go([g.id, g.n, to], g.list); else { app.sfx('no'); shake(g.list); }
      return;
    }
    const a = at[g.list[0]], cx = a.x + g.dx, cy = a.y + g.dy; let to = null, most = 0;
    for (const id of targets) {
      if (!S.canMove(s, g.id, g.n, id)) continue;
      const pl = S.pile(s, id), [px, sy] = place(id), py = pl.length ? at[pl[pl.length - 1]].y : sy;
      const over = Math.max(0, W + 8 - Math.abs(cx - px)) * Math.max(0, H + 34 - Math.abs(cy - py));
      if (over > most) { most = over; to = id; }
    }
    if (e.type === 'pointercancel' || !to || !go([g.id, g.n, to], g.list)) layout();
  };
  el.onclick = e => {
    const a = e.target.closest('[data-a]')?.dataset.a;
    if (a === 'undo' && past.length && !cur.done) { clearInterval(fin); for (let more = true; more && past.length;) { more = byItself.delete(past.length - 1); s = past.pop(); cur.log.pop(); } lit = null; clearHint(); layout(); app.sfx('card'); app.save(); }
    if (a === 'hint' && !cur.done) hint();
    if (a === 'new') newSheet(); if (a === 'over' && past.length && !cur.done) overSheet(); if (a === 'road') roadSheet(); if (a === 'again') { if (app.daily) app.today(); else if (R) { const n = nextStop(way); if (n) goStop(n); else roadSheet(); } else start(false); } if (a === 'finish') finish(); if (a === 'home') app.home();
  };
  const off = clockFor(el, app, () => cur, () => cur.log.length && !cur.done);
  layout();
  if (cur.done) win(); else if (past.length && K.sure && K.stuck(s)) stuck();
  requestAnimationFrame(() => requestAnimationFrame(() => tbl.classList.add('live')));
  return { state: () => s, hinted: () => lit, stop() { off(); app.save(); clearInterval(fin); clearTimeout(hintT); timers.forEach(clearTimeout); cancelAnimationFrame(raf); el.onclick = null; } };
}
