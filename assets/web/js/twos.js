// 2048. Undo reaches back twenty moves, also across a new game.
const TWOS_COL = { 2: ['#DCE4F8', '#33406E'], 4: ['#BFEFF0', '#17404A'], 8: ['#BAF8F0', '#17404A'], 16: ['#9FE3E8', '#17404A'], 32: ['#B4C0FF', '#1F2A5C'], 64: ['#C9B6F7', '#33205C'], 128: ['#E4C0F4', '#4A2460'], 256: ['#F5B8DA', '#5A1C44'], 512: ['#FFB9B4', '#5C1F22'], 1024: ['#FFC99B', '#5C301C'], 2048: ['#FFE48F', '#4E3606'], 4096: ['#8FF0C4', '#0F4632'], 8192: ['#7FB6FF', '#12305C'], 16384: ['#FF9FC8', '#5A1536'] };
const TWOS_SIZES = [[3, 'Small', 512], [4, 'Classic', 2048], [5, 'Large', 4096]];
function twosView(el, app) {
  // Each board keeps its own game and best. The classic one lives where it always has, so older saves go on.
  const S = app.data.twos, N = S.size, G = N === 4 ? S : S.boards[N] = S.boards[N] || { cur: null, past: [], best: 0, top: 0 }, GOAL = TWOS_SIZES.find(z => z[0] === N)[2];
  const r = Math.random, GAP = 9, CELL = (389 - GAP * (N + 1)) / N;
  if (!G.cur) { G.cur = Twos.start(r, N); G.past = []; }
  const y = barTop(app) + 54, top = y + Math.max(8, (footTop(app) - y - 389 - 40) * .42);
  el.innerHTML = `${topBar(app, [['sc', '', 'Score'], ['bs', '', 'Best'], ['tp', '', 'Top tile']])}<div class="tb" style="top:${top}px;--c:${CELL}px">${[...Array(N * N)].map((_, i) => `<i style="left:${GAP + (i % N) * (CELL + GAP)}px;top:${GAP + ((i / N) | 0) * (CELL + GAP)}px"></i>`).join('')}<div id="tt"></div><span id="cat"></span></div><p class="tip" style="top:${top + 407}px"></p>${footBar(app, [['new', 'new', 'New'], ['size', 'grid', 'Board'], ['undo', 'undo', 'Undo']])}`;
  const q = x => el.querySelector(x), box = q('#tt'), dom = {};
  const pos = at => `translate(${GAP + (at % N) * (CELL + GAP)}px,${GAP + ((at / N) | 0) * (CELL + GAP)}px)`;
  function tile(t, cls) { const d = document.createElement('div'), [bg, fg] = TWOS_COL[t.v] || TWOS_COL[16384]; d.className = 'tl ' + cls; d.dataset.v = t.v; d.style.transform = pos(t.at); d.innerHTML = `<b style="background:${bg};color:${fg};font-size:${(([40, 40, 36, 30, 25][String(t.v).length - 1] || 22) * CELL / 86).toFixed(1)}px">${t.v}</b>`; box.append(d); return d; }
  function draw(gone = []) {
    const old = { ...dom }; Object.keys(dom).forEach(k => delete dom[k]);
    G.cur.tiles.forEach(t => {
      const d = old[t.id]; delete old[t.id];
      if (d) d.style.transform = pos(t.at);
      if (d && +d.dataset.v === t.v) { dom[t.id] = d; return; }
      if (d) setTimeout(() => d.remove(), 130); // it grew: the old face slides in under the new one
      dom[t.id] = tile(t, d ? 'pop' : t.fresh ? 'born' : '');
    });
    gone.forEach(g => { const d = old[g.id]; if (d) { delete old[g.id]; d.style.transform = pos(g.at); setTimeout(() => d.remove(), 130); } });
    Object.values(old).forEach(d => d.remove());
    G.best = Math.max(G.best, G.cur.score); G.top = Math.max(G.top || 0, Twos.top(G.cur)); S.top = Math.max(S.top, G.top); q('#sc').textContent = G.cur.score.toLocaleString(); q('#bs').textContent = G.best.toLocaleString(); q('#tp').textContent = Twos.top(G.cur); q('[data-a=undo]').disabled = !G.past.length;
    const high = Twos.top(G.cur) >= (N === 3 ? 128 : 512); if (high && top - barTop(app) > 96 && !q('#cat').firstChild) q('#cat').innerHTML = CATS.svg(CATS.ofDay(dayNumber()), 'perch'); else if (!high) q('#cat').innerHTML = ''; // one moves in when you get far
    q('.tip').innerHTML = (S.top < 32 ? 'Swipe to slide the tiles<br>' + newTo('twos') : app.goalLine('twos')) + app.quickLine('twos');
    if (Twos.stuck(G.cur)) endBox(el, 'No moves left', `${some(G.cur.score, 'point', 'points')}${G.beat && G.cur.score > G.beat ? ', your best yet' : ''}. Highest tile ${Twos.top(G.cur)}`); else q('.winbox')?.remove();
  }
  const keep = () => { G.past.push(G.cur); if (G.past.length > 20) G.past.shift(); };
  function go(d) {
    const o = Twos.slide(G.cur, d); if (!o) return;
    const was0 = G.cur.score, was = Twos.top(G.cur), gone = o.gone, old = Object.fromEntries(G.cur.tiles.map(t => [t.id, t.v])), made = Math.max(...o.tiles.map(t => old[t.id] && old[t.id] !== t.v ? t.v : 0)); had = Math.max(GOAL, G.top || 0), got = { join: gone.length, points: o.score - G.cur.score }; delete o.gone; const anew = o.score > (G.cur.seen || 0); o.no = G.cur.no || 0; if (!anew) o.seen = G.cur.seen; else got.points = o.score - Math.max(G.cur.score, G.cur.seen || 0); keep(); G.cur = Twos.add(o, r); // seen: how far this game got before you took moves back. Those count for goals only once
    for (const t of o.tiles) if (old[t.id] && old[t.id] !== t.v) got['t' + t.v] = (got['t' + t.v] || 0) + 1; const goal = anew || !gone.length ? app.did('twos', anew ? got : {}) : ''; draw(gone); app.save(); if (o.score > was0) lift(o.score - was0); if (made >= 64) app.buzz('tick');
    app.sfx(gone.length ? 'merge' : 'slip', made ? Math.min(12, Math.log2(made) - 2) : 0); if (Twos.stuck(G.cur)) { if (!G.counted) { G.counted = true; S.games++; } app.save(); app.sfx('hit'); app.buzz('hit'); }
    else if (was < GOAL && Twos.top(G.cur) >= GOAL) { app.sfx('win'); app.buzz('win'); app.say(`You made ${GOAL}! Keep going`); }
    else if (Twos.top(G.cur) > had) { app.sfx('win'); app.buzz('win'); app.say(`Your first ${Twos.top(G.cur)}!`); }
    else if (goal) app.say(goal);
  }
  // What a swipe was worth floats up from the score.
  const lift = n => { q('.plus')?.remove(); const d = document.createElement('i'); d.className = 'plus'; d.textContent = '+' + n.toLocaleString(); q('#sc').parentElement.append(d); d.onanimationend = () => d.remove(); };
  let s = null;
  el.onpointerdown = e => { if (!e.target.closest('button')) s = [e.clientX, e.clientY]; };
  el.onpointermove = e => { if (!s) return; const a = e.clientX - s[0], b = e.clientY - s[1]; if (Math.hypot(a, b) < 18) return; s = null; go(Math.abs(a) > Math.abs(b) ? (a < 0 ? 'left' : 'right') : b < 0 ? 'up' : 'down'); };
  el.onpointerup = el.onpointercancel = () => { s = null; };
  el.onclick = e => {
    const a = e.target.closest('[data-a]')?.dataset.a;
    if (a === 'new' || a === 'again') { if (a === 'new' && G.cur.score > 200 && !Twos.stuck(G.cur)) app.say('Undo brings the old game back'); G.beat = G.best; G.counted = false; keep(); G.cur = { ...Twos.start(r, N), no: (G.cur.no || 0) + 1 }; draw(); app.sfx('slip'); app.save(); }
    if (a === 'undo' && G.past.length) { const was = G.cur, o = G.past.pop(), seen = Math.max(o.seen || 0, (o.no || 0) === (was.no || 0) ? Math.max(was.seen || 0, was.score) : 0); G.cur = seen ? { ...o, seen } : o; draw(); app.sfx('slip'); app.save(); }
    if (a === 'size') app.sheet(`<h2 class="h2">Board</h2><div role="radiogroup">${TWOS_SIZES.map(([n, t, goal]) => { const best = n === 4 ? S.best : S.boards[n]?.best; return `<button class="line" role="radio" data-z="${n}" aria-checked="${n === N}"><span><b>${t}</b><small>${n} by ${n}, try for ${goal}. ${best ? `Best ${best.toLocaleString()}` : 'Not played yet'}</small></span><i class="dot"></i></button>`; }).join('')}</div><p class="rules">Each board keeps its own game, so you can come back to it.</p>${howRow('twos')}`, v => {
      const z = +v.target.closest('[data-z]')?.dataset.z; if (!z) return; app.sfx('tap'); app.closeSheet(); if (z !== N) { app.save(); S.size = z; app.redraw(); }
    });
    if (a === 'home') app.home();
  };
  draw(); app.guardBoard(q('.tb')); return { state: () => G.cur, stop() { app.save(); el.onpointerdown = el.onpointermove = el.onpointerup = el.onpointercancel = el.onclick = null; } };
}
