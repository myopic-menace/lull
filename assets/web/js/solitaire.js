// The Solitaire table. The game is saved as its deal number and the list of moves, and replayed when it opens.
function solitaireView(el, app) {
  const S = Solitaire, W = 52, H = 74, save = app.data.sol, opts = save.opts;
  const FINE = matchMedia('(prefers-reduced-motion:reduce)').matches;
  const stats = d => save.stats[d] = save.stats[d] || { played: 0, won: 0, row: 0, bestRow: 0, time: 0, moves: 0 };
  let past = [], s, cur, timers = [];
  const later = (f, ms) => timers.push(setTimeout(f, ms));
  function pickDeal() { // a deal known to be winnable, or any deal at all
    if (!opts.fair) return 1 + Math.floor(Math.random() * 1e9);
    const d = DEALS[opts.draw], n = Math.floor(Math.random() * d.length); let seed = 0;
    for (let i = 0; i <= n; i++) seed += parseInt(d[i], 36);
    return seed;
  }
  const newGame = () => ({ seed: pickDeal(), draw: opts.draw, log: [], t: 0, done: false });
  const apply = (o, m) => m ? S.move(o, m[0], m[1], m[2]) : S.draw(o);
  function open() {
    cur = save.cur = save.cur || newGame(); past = []; s = S.deal(cur.seed, cur.draw);
    for (let i = 0; i < cur.log.length; i++) { const o = apply(s, cur.log[i]); if (!o) { cur.log.length = i; break; } past.push(s); s = o; }
  }
  open();

  const colX = i => 8 + i * 57.300, barY = Math.max(app.top, 20) + 6, topY = barY + 66, tabY = topY + 96, foot = app.bottom + 18;
  const room = app.h - foot - 64 - 18 - tabY - H; // how far the last card in a column may sit below the first
  const topX = id => id === 's' ? colX(0) : id === 'w' ? colX(1) : colX(3 + +id[1]);
  el.innerHTML = `<div class="felt"></div>
    <div class="solbar" style="top:${barY}px"><button data-a="home" aria-label="All games"><svg class="i" viewBox="0 0 24 24"><path d="M15 5l-7 7 7 7"/></svg></button><div><b id="solT"></b><span>Time</span></div><div><b id="solS"></b><span>Score</span></div><div><b id="solM"></b><span>Moves</span></div></div>
    <div class="tbl" id="tbl"></div>
    <div class="solfoot" style="bottom:${foot}px">${[['new', 'New', 'M12 5v14M5 12h14'], ['hint', 'Hint', 'M9 18h6M10 21h4M12 3a6 6 0 0 0-3.500 10.900c.6.500 1 1.200 1 2.100h5c0-.9.400-1.600 1-2.100A6 6 0 0 0 12 3z'], ['undo', 'Undo', 'M9 14L4 9l5-5M4 9h10a6 6 0 0 1 0 12h-3']].map(b => `<button data-a="${b[0]}"><svg class="i" viewBox="0 0 24 24"><path d="${b[2]}"/></svg>${b[1]}</button>`).join('')}</div>
    <button class="finish pill" data-a="finish" style="bottom:${foot + 80}px" hidden>Finish for me</button>
    <div class="winbox glass" hidden><p class="h2" id="solH">You won</p><p id="solW"></p><button class="pill" data-a="again">Play again</button></div>`;
  const tbl = el.querySelector('#tbl'), q = x => el.querySelector(x);
  const slot = (x, y, m) => `<div class="slot" style="left:${x}px;top:${y}px">${m}</div>`;
  tbl.innerHTML = [0, 1, 2, 3].map(i => slot(topX('f' + i), topY, 'A')).join('') + slot(topX('s'), topY, '<svg class="i" viewBox="0 0 24 24"><path d="M19 12a7 7 0 1 1-2.500-5.400M19 4v4h-4"/></svg>') + [0, 1, 2, 3, 4, 5, 6].map(i => slot(colX(i), tabY, '')).join('');
  const back = cardBack(), cards = [], at = [];
  for (let c = 0; c < 52; c++) {
    const d = document.createElement('div');
    d.className = 'card'; d.dataset.c = c;
    d.innerHTML = `<div class="flip"><div class="front">${cardFace(c)}</div><div class="back">${back}</div></div>`;
    tbl.append(d); cards.push(d); at.push({});
  }

  function layout() {
    const put = (id, i, c, x, y, up) => {
      const d = cards[c], z = (id === 'w' ? 60 : 1) + i;
      at[c] = { id, i, x, y, z };
      d.style.transform = `translate(${x}px,${y}px)`; d.style.zIndex = z; d.classList.toggle('up', up);
    };
    s.s.forEach((c, i) => put('s', i, c, topX('s'), topY - Math.min(3, i / 8), false));
    const w = s.w.length, show = s.draw === 3 ? Math.min(3, w) : 1;
    s.w.forEach((c, i) => put('w', i, c, topX('w') + Math.max(0, i - (w - show)) * 15, topY, true));
    s.f.forEach((pl, j) => pl.forEach((c, i) => put('f' + j, i, c, topX('f' + j), topY, true)));
    s.t.forEach((pl, j) => {
      const dn = s.down[j], step = Math.min(32, (room - dn * 13) / Math.max(1, pl.length - dn - 1));
      pl.forEach((c, i) => put('t' + j, i, c, colX(j), tabY + Math.min(i, dn) * 13 + Math.max(0, i - dn) * step, i >= dn));
    });
    q('#solS').textContent = s.score; q('#solM').textContent = s.moves; clock();
    q('[data-a=undo]').disabled = !past.length || cur.done; q('.finish').hidden = !S.canFinish(s);
  }
  const mmss = t => Math.floor(t / 60) + ':' + String(t % 60).padStart(2, '0');
  const clock = () => { q('#solT').textContent = mmss(cur.t); };
  function go(m, moved = []) { // m: [from, n, to], or 0 for the deck
    const o = apply(s, m);
    if (!o) return false;
    const turned = m && m[0][0] === 't' && o.down[+m[0][1]] < s.down[+m[0][1]];
    past.push(s); s = o; cur.log.push(m); clearHint();
    layout();
    moved.forEach((c, i) => { cards[c].style.zIndex = 200 + i; later(() => { cards[c].style.zIndex = at[c].z; }, 260); });
    app.sfx(!m || turned ? 'flip' : 'card'); app.save();
    if (S.won(o)) win(); else if (!S.canFinish(o) && !S.hint(o)) app.say('Nothing obvious left to play');
    return true;
  }

  let hintT;
  function clearHint() { clearTimeout(hintT); tbl.querySelectorAll('.glow').forEach(e => e.classList.remove('glow')); }
  function hint() {
    clearHint();
    const h = S.hint(s); if (!h) return app.say('Nothing obvious left to play');
    if (h.draw) (s.s.length ? cards[s.s[s.s.length - 1]] : tbl.children[4]).classList.add('glow');
    else {
      const b = S.pile(s, h.to);
      S.pile(s, h.from).slice(-h.n).forEach(c => cards[c].classList.add('glow'));
      (b.length ? cards[b[b.length - 1]] : tbl.children[h.to[0] === 'f' ? +h.to[1] : 5 + +h.to[1]]).classList.add('glow');
    }
    hintT = setTimeout(clearHint, 1600);
  }
  let fin;
  function finish() {
    clearInterval(fin); q('.finish').hidden = true;
    fin = setInterval(() => { const m = S.finishMove(s); if (!m || S.won(s)) return clearInterval(fin); go([m.from, m.n, m.to]); q('.finish').hidden = true; if (S.won(s)) clearInterval(fin); }, 95);
  }

  let raf;
  function win() {
    const g = stats(cur.draw), first = !cur.done; let note = '';
    if (first) {
      cur.done = true; g.played++; g.won++; g.row++; g.bestRow = Math.max(g.bestRow, g.row);
      if (!g.time || cur.t < g.time) { if (g.time) note = 'Your fastest win'; g.time = cur.t; }
      if (!g.moves || s.moves < g.moves) { if (g.moves && !note) note = 'Your fewest moves'; g.moves = s.moves; }
      app.save(); app.sfx('win'); app.buzz('win');
    }
    q('#solH').textContent = note || 'You won'; q('#solW').textContent = `${s.moves} moves in ${mmss(cur.t)}`;
    q('[data-a=undo]').disabled = true;
    const box = () => { q('.winbox').hidden = false; };
    if (!first) { cards.forEach(d => { d.style.visibility = 'hidden'; }); return box(); }
    if (FINE) return later(box, 400);
    later(toss, 420);
  }
  // Every card is tossed up from its pile, kings first, and falls off the table.
  function toss() {
    const order = []; for (let r = 12; r >= 0; r--) for (let f = 0; f < 4; f++) order.push([s.f[f][r], f]);
    tbl.classList.remove('live');
    let live = [], n = 0, t = 0, last = 0;
    const step = now => {
      const dt = Math.min(.033, (now - (last || now)) / 1000); last = now; t += dt;
      while (n < 52 && t > n * .07) { const [c, f] = order[n++]; cards[c].style.zIndex = 300 + n; live.push({ d: cards[c], x: topX('f' + f), y: topY, a: 0, vx: (Math.random() < .5 ? -1 : 1) * (50 + Math.random() * 170), vy: -240 - Math.random() * 300, va: (Math.random() - .5) * 200 }); }
      for (const k of live) { k.vy += 460 * dt; k.x += k.vx * dt; k.y += k.vy * dt; k.a += k.va * dt; k.d.style.transform = `translate(${k.x}px,${k.y}px) rotate(${k.a}deg)`; if (k.y > app.h + 60) k.d.style.visibility = 'hidden'; }
      live = live.filter(k => k.y <= app.h + 60);
      if (n < 52 || live.length) raf = requestAnimationFrame(step); else q('.winbox').hidden = false;
      if (n === 52 && t > 5) q('.winbox').hidden = false;
    };
    raf = requestAnimationFrame(step);
  }

  function start(same) { // counts the game you leave, if you had begun it
    if (cur.log.length && !cur.done) { const g = stats(cur.draw); g.played++; g.row = 0; }
    save.cur = same ? { ...cur, log: [], t: 0, done: false } : newGame();
    app.save(); app.sfx('flip'); app.redraw();
  }
  function newSheet() {
    const draw = () => {
      const g = stats(opts.draw), row = (k, t, d) => `<button class="line" role="switch" data-o="${k}" aria-checked="${k === 'fair' ? opts.fair : opts.draw === 3}"><span><b>${t}</b><small>${d}</small></span><i class="sw"></i></button>`;
      app.sheet(`<h2 class="h2">New game</h2><div class="nums">${[[g.won, 'Won'], [g.played ? Math.round(100 * g.won / g.played) + '%' : '0%', 'Win rate'], [g.time ? mmss(g.time) : 'None', 'Best time'], [g.bestRow, 'Best streak']].map(x => `<div><b>${x[0]}</b><span>${x[1]}</span></div>`).join('')}</div>
        ${row('draw', 'Draw three', 'Turn three cards at a time')}${row('fair', 'Winnable deals only', 'Every deal has at least one way to win')}
        <button class="pill wide" data-n="new">Deal new cards</button>${cur.log.length ? '<button class="pill plain wide" data-n="same">Start this deal again</button>' : ''}`, e => {
        const o = e.target.closest('[data-o]')?.dataset.o, n = e.target.closest('[data-n]')?.dataset.n;
        if (o) { if (o === 'fair') opts.fair = !opts.fair; else opts.draw = opts.draw === 3 ? 1 : 3; app.save(); app.sfx('tap'); draw(); }
        if (n) { app.closeSheet(); start(n === 'same'); }
      });
    };
    draw();
  }

  // Drag, or tap to send a card where it fits.
  let d = null;
  const pt = e => { const r = el.getBoundingClientRect(), k = r.width / 412; return [(e.clientX - r.left) / k, (e.clientY - r.top) / k]; };
  tbl.onpointerdown = e => {
    if (cur.done || d) return;
    const [x, y] = pt(e), sx = topX('s');
    if (x > sx - 6 && x < sx + W + 3 && y > topY - 8 && y < topY + H + 8) return void go(0);
    const t = e.target.closest('.card'); if (!t) return;
    const c = +t.dataset.c, { id, i } = at[c], pl = S.pile(s, id), n = pl.length - i;
    if (!S.canLift(s, id, n)) return;
    d = { p: e.pointerId, id, n, list: pl.slice(i), x, y, moved: false }; tbl.setPointerCapture(e.pointerId);
  };
  tbl.onpointermove = e => {
    if (!d || e.pointerId !== d.p) return;
    const [x, y] = pt(e); d.dx = x - d.x; d.dy = y - d.y;
    if (!d.moved) { if (Math.hypot(d.dx, d.dy) < 7) return; d.moved = true; d.list.forEach(c => cards[c].classList.add('held')); clearHint(); }
    d.list.forEach((c, i) => { cards[c].style.transform = `translate(${at[c].x + d.dx}px,${at[c].y + d.dy}px)`; cards[c].style.zIndex = 300 + i; });
  };
  tbl.onpointerup = tbl.onpointercancel = e => {
    if (!d || e.pointerId !== d.p) return;
    const g = d; d = null; g.list.forEach(c => cards[c].classList.remove('held'));
    if (!g.moved) {
      if (e.type === 'pointercancel') return;
      const to = S.best(s, g.id, g.n);
      if (to) go([g.id, g.n, to], g.list);
      else { app.sfx('no'); g.list.forEach(c => { cards[c].classList.add('no'); later(() => cards[c].classList.remove('no'), 320); }); }
      return;
    }
    const a = at[g.list[0]], cx = a.x + g.dx, cy = a.y + g.dy; let to = null, most = 0;
    for (const id of ['f0', 'f1', 'f2', 'f3', 't0', 't1', 't2', 't3', 't4', 't5', 't6']) {
      if (!S.canMove(s, g.id, g.n, id)) continue;
      const pl = S.pile(s, id), px = id[0] === 'f' ? topX(id) : colX(+id[1]), py = pl.length ? at[pl[pl.length - 1]].y : id[0] === 'f' ? topY : tabY;
      const over = Math.max(0, W + 8 - Math.abs(cx - px)) * Math.max(0, H + 34 - Math.abs(cy - py));
      if (over > most) { most = over; to = id; }
    }
    if (e.type === 'pointercancel' || !to || !go([g.id, g.n, to], g.list)) layout();
  };
  el.onclick = e => {
    const a = e.target.closest('[data-a]')?.dataset.a;
    if (a === 'undo' && past.length && !cur.done) { clearInterval(fin); s = past.pop(); cur.log.pop(); clearHint(); layout(); app.sfx('card'); app.save(); }
    if (a === 'hint' && !cur.done) hint();
    if (a === 'new') newSheet(); if (a === 'again') start(false); if (a === 'finish') finish(); if (a === 'home') app.home();
  };
  const tick = setInterval(() => { if (!document.hidden && cur.log.length && !cur.done && !app.sheetOpen()) { cur.t++; clock(); if (cur.t % 5 === 0) app.save(); } }, 1000);
  layout();
  if (cur.done) win();
  requestAnimationFrame(() => requestAnimationFrame(() => tbl.classList.add('live')));
  return { state: () => s, stop() { app.save(); clearInterval(tick); clearInterval(fin); clearTimeout(hintT); timers.forEach(clearTimeout); cancelAnimationFrame(raf); el.onclick = null; } };
}
