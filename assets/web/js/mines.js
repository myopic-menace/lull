// Minesweeper. No board ever needs a guess. A tap opens, a hold puts down a flag.
const MINE_ART = {
  flag: '<path d="M12 27V5l12 6-12 6" fill="#F0465E" stroke="#C9D3EA" stroke-width="1.800"/>',
  mine: '<g stroke="#0E1326" stroke-width="2.500" stroke-linecap="round"><path d="M16 4v24M4 16h24M8 8l16 16M24 8L8 24"/></g><circle cx="16" cy="16" r="8" fill="#0E1326"/><circle cx="13" cy="13" r="2.300" fill="#fff"/>'
};
const MINE_LEVELS = [['easy', 'Easy', '8 by 10, 10 mines'], ['medium', 'Medium', '10 by 16, 26 mines'], ['hard', 'Hard', '12 by 20, 46 mines']];
function minesView(el, app) {
  const S = app.data.mines, box = app.slot(S), blank = l => ({ ...Mines.blank(l), t: 0 });
  const dawn = () => { const r = dailyRandom(app.daily, 'mines'); return { ...Mines.open(Mines.blank('medium'), 75, r), t: 0 }; }; // today's field starts open, so it is the same for everyone
  let s = box.cur && (app.daily ? box.cur.won || box.cur.hit < 0 : !box.cur.won && box.cur.hit < 0) ? { ...box.cur, near: Mines.blank(box.cur.level).near } : app.daily ? dawn() : blank(S.level), flagging = false, left = false, timers = [];
  const top = barTop(app) + 58, room = footTop(app) - top - 46, W = s.w, c = Math.min(390 / W, room / s.h), w = c * W, h = c * s.h, y = top + Math.max(0, (room - h) * .4);
  const pic = m => `<svg viewBox="0 0 32 32">${m}</svg>`, later = (f, ms) => timers.push(setTimeout(f, ms));
  el.innerHTML = `${topBar(app, [['tm', mmss(s.t), 'Time'], ['lf', '', 'Mines left'], ['lv', MINE_LEVELS.find(l => l[0] === s.level)[1], 'Level']])}<div class="mf" style="left:${(412 - w) / 2}px;top:${y}px;width:${w}px;height:${h}px;grid-template-columns:repeat(${W},minmax(0,1fr));font-size:${c * .56}px">${s.open.map((_, i) => `<i data-c="${i}"></i>`).join('')}</div><p class="tip" style="top:${y + h + 10}px"></p>${footBar(app, [...(app.daily ? [] : [['new', 'new', 'New']]), ['mode', 'flag', 'Flag'], ['hint', 'hint', 'Hint']])}`;
  const q = x => el.querySelector(x), cells = [...el.querySelectorAll('[data-c]')], seen = [];
  const store = () => { if (left) return; const { near, ...o } = s; box.cur = o; app.save(); }; // near is worked out again
  // What changed opens outward from your finger.
  const ripple = i => { if (matchMedia('(prefers-reduced-motion:reduce)').matches) return; const bad = s.hit >= 0; cells.forEach((d, j) => { if (was[j] === seen[j]) return; const far = Math.hypot(j % W - i % W, ((j / W) | 0) - ((i / W) | 0)); if (far) d.animate(bad ? [{ transform: 'scale(.3)' }, { transform: 'scale(1.15)', offset: .7 }, { transform: 'none' }] : [{ background: '#7482B4', color: 'transparent' }, { background: '#7482B4', color: 'transparent', offset: .3 }, {}], { duration: bad ? 260 : 220, delay: Math.min(900, far * (bad ? 55 : 24)), fill: 'backwards' }); }); };
  let was = [];
  function draw() {
    was = [...seen]; const end = s.hit >= 0;
    cells.forEach((d, i) => {
      const o = s.open[i], f = s.flag[i], m = s.mines?.[i], k = o ? 'open n' + s.count[i] : i === s.hit ? 'hit m' : end && m && !f ? 'm' : f ? (end && !m ? 'f wrong' : 'f') : ''; if (seen[i] === k) return; seen[i] = k;
      d.className = k; d.innerHTML = o ? s.count[i] || '' : k.endsWith('m') ? pic(MINE_ART.mine) : f ? pic(MINE_ART.flag) : '';
    });
    q('#lf').textContent = s.n - s.flag.filter(Boolean).length; q('[data-a=mode]').classList.toggle('on', flagging); q('.tip').textContent = s.won || end ? '' : flagging ? 'Tap to put down a flag' : 'Tap to open, hold to put down a flag';
  }
  const flag = i => { const o = Mines.mark(s, i); if (o === s) return; s = { ...o, t: s.t }; app.sfx('mark'); app.buzz('tap'); draw(); store(); };
  function tap(i) {
    if (s.won || s.hit >= 0) return; if (flagging && !s.open[i]) return flag(i);
    const o = s.open[i] ? Mines.around(s, i) : Mines.open(s, i, Math.random); if (o === s) return;
    s = o; draw(); ripple(i); store(); app.sfx(s.hit >= 0 ? 'hit' : 'dig');
    if (s.won) { const t = app.daily ? app.dailyWon(s.t) : levelWon(S, s.level, s.t); app.save(); app.sfx('win'); app.buzz('win'); later(() => endBox(el, t, `Cleared in ${mmss(s.t)}`, app.daily ? 'Back to today' : 'Play again'), 700); }
    if (s.hit >= 0) { if (!app.daily) levelStats(S, s.level).played++; app.save(); app.buzz('hit'); later(() => endBox(el, 'That was a mine', 'It happens', 'Try again'), 1500); }
  }
  let p = null;
  el.onpointerdown = e => { const i = e.target.closest('[data-c]')?.dataset.c; clearTimeout(p?.t); p = i === undefined ? null : { i: +i, x: e.clientX, y: e.clientY, t: setTimeout(() => { const k = p?.i; p = null; if (k !== undefined) flag(k); }, 320) }; };
  el.onpointermove = e => { if (p && Math.hypot(e.clientX - p.x, e.clientY - p.y) > 14) { clearTimeout(p.t); p = null; } };
  el.onpointerup = () => { if (!p) return; clearTimeout(p.t); const i = p.i; p = null; tap(i); };
  el.onpointercancel = () => { clearTimeout(p?.t); p = null; };
  function start(l) { if (app.daily) { left = true; const t = s.t; if (s.won) return app.today(); box.cur = { ...dawn(), t }; delete box.cur.near; app.save(); return app.redraw(); } if (s.mines && !s.won && s.hit < 0) levelStats(S, s.level).played++; left = true; S.level = l; S.cur = null; app.save(); app.redraw(); }
  function hint() {
    if (s.won || s.hit >= 0) return; if (!s.mines) return app.say('Tap anywhere to begin');
    let i = s.flag.findIndex((f, j) => f && !s.mines[j]), t = 'There’s no mine under this flag.', by = [], mine = false, label = 'Take it away';
    if (i < 0) {
      const f = Mines.reason(s), l = [...f.safe.filter(x => !s.open[x]), ...f.mine.filter(x => !s.flag[x])].sort((a, b) => (s.mines[a] - s.mines[b]) || f.from[a].length - f.from[b].length); if (!l.length) return;
      i = l[0]; by = f.from[i]; mine = s.mines[i]; label = mine ? 'Put a flag there' : 'Open it'; const n = by.map(j => `<b>${s.count[j]}</b>`);
      t = by.length > 1 ? `Look at the marked ${n[0]} and ${n[1]} together. The mines they share leave this square ${mine ? 'with a mine' : 'safe'}.` : mine ? `The marked ${n[0]} has just enough closed squares left for its mines, so this is one.` : `The marked ${n[0]} already has all its mines, so this square is safe.`;
    }
    cells[i].classList.add('glowc'); by.forEach(j => cells[j].classList.add('show')); app.sfx('point');
    hintCard(el, app, t, label, () => { if (mine || s.flag[i]) flag(i); else { const was = flagging; flagging = false; tap(i); flagging = was; draw(); } }, () => { cells[i].classList.remove('glowc'); by.forEach(j => cells[j].classList.remove('show')); });
  }
  el.onclick = e => {
    const a = e.target.closest('[data-a]')?.dataset.a;
    if (a === 'mode') { flagging = !flagging; app.sfx('tap'); draw(); } if (a === 'hint') hint(); if (a === 'again') start(s.level); if (a === 'home') app.home();
    if (a === 'new') levelSheet(app, { levels: MINE_LEVELS, level: S.level, nums: levelNums(S), go: start, note: '<p class="rules">A number says how many mines touch it, corners too. Open every square without one. Tap a number with all its flags down to open the rest around it.</p>' });
  };
  draw(); if (s.won) endBox(el, 'Puzzle solved', `Cleared in ${mmss(s.t)}`, 'Back to today'); const off = clockFor(el, app, () => s, () => s.mines && s.hit < 0 && !s.won);
  return { state: () => s, stop() { off(); store(); clearTimeout(p?.t); timers.forEach(clearTimeout); el.onpointerdown = el.onpointermove = el.onpointerup = el.onpointercancel = el.onclick = null; } };
}
