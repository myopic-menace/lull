// Minesweeper. No board ever needs a guess. A tap opens, a hold puts down a flag.
const MINE_ART = {
  flag: '<path d="M12 27V5l12 6-12 6" fill="#F0465E" stroke="#C9D3EA" stroke-width="1.800"/>',
  mine: '<g stroke="#0E1326" stroke-width="2.500" stroke-linecap="round"><path d="M16 4v24M4 16h24M8 8l16 16M24 8L8 24"/></g><circle cx="16" cy="16" r="8" fill="#0E1326"/><circle cx="13" cy="13" r="2.300" fill="#fff"/>'
};
const MINE_LEVELS = [['easy', 'Easy', '8 by 10, 10 mines'], ['medium', 'Medium', '10 by 16, 26 mines'], ['hard', 'Hard', '12 by 20, 46 mines'], ['expert', 'Expert', '16 by 30, 99 mines. Move around on it'], ['giant', 'Giant', '24 by 40, 190 mines. Bring some tea']];
function minesView(el, app) {
  const S = app.data.mines, box = app.slot(S), blank = l => ({ ...Mines.blank(l), t: 0, helped: false });
  const dawn = () => { const r = dailyRandom(app.daily, 'mines'); return { ...Mines.open(Mines.blank('medium'), 75, r), t: 0, helped: false }; }; // today's field starts open, so it is the same for everyone
  let s = box.cur && (app.daily || !box.cur.won) ? { ...box.cur, near: Mines.blank(box.cur.level).near } : app.daily ? { ...dawn(), t: box.cur?.t || 0 } : blank(S.level), flagging = false, left = false, timers = [], p = null, was = [], glide = 0;
  const top = barTop(app) + 58, room = footTop(app) - top - 46, W = s.w, big = Mines.BIG.includes(s.level), whole = Math.min(390 / W, room / s.h); // whole: a square's size when all of the field fits
  let c = big ? 37 : whole; const w = big ? 412 : c * W, h = big ? room : c * s.h, y = top + Math.max(0, (room - h) * .4);
  const pic = m => `<svg viewBox="0 0 32 32">${m}</svg>`, later = (f, ms) => timers.push(setTimeout(f, ms));
  el.innerHTML = `${topBar(app, [['tm', mmss(s.t), 'Time'], ['lf', '', 'Mines left'], ['lv', MINE_LEVELS.find(l => l[0] === s.level)[1], 'Level']])}${big ? `<div class="mv" style="top:${y}px;height:${h}px">` : ''}<div class="mf" style="${big ? '' : `left:${(412 - w) / 2}px;top:${y}px;`}width:${c * W}px;height:${c * s.h}px;grid-template-columns:repeat(${W},minmax(0,1fr));font-size:${c * .56}px">${s.open.map((_, i) => `<i data-c="${i}"></i>`).join('')}</div>${big ? '</div>' : ''}<p class="tip" style="top:${y + h + 10}px"></p>${footBar(app, [...(app.daily ? [] : [['new', 'new', 'New']]), ['mode', 'flag', 'Flag'], ...(big ? [['zoom', 'zoom', 'Zoom']] : []), ['hint', 'hint', 'Hint']])}`;
  const q = x => el.querySelector(x), cells = [...el.querySelectorAll('[data-c]')], seen = [];
  // A big field: one finger moves it, two change its size, and Zoom goes between close by and all of it.
  const mv = q('.mv'), mf = q('.mf'), CLOSE = 37;
  function size(n, x = 206, y0 = h / 2, bx = (mv.scrollLeft + x - mf.offsetLeft) / c, by = (mv.scrollTop + y0 - mf.offsetTop) / c) { // the square bx, by stays under the point x, y0
    c = Math.max(whole, Math.min(56, n)); mf.style.width = c * W + 'px'; mf.style.height = c * s.h + 'px'; mf.style.fontSize = c * .56 + 'px'; mf.classList.toggle('far', c < 26);
    mv.scrollLeft = bx * c + mf.offsetLeft - x; mv.scrollTop = by * c + mf.offsetTop - y0;
  }
  const bring = i => { if (mv) { const x = (i % W + .5) * c + mf.offsetLeft, yy = (((i / W) | 0) + .5) * c + mf.offsetTop; if (x < mv.scrollLeft + c || x > mv.scrollLeft + 412 - c || yy < mv.scrollTop + c || yy > mv.scrollTop + h - c) mv.scrollTo({ left: x - 206, top: yy - h / 2 }); } };
  // With all of it on screen the squares are too small to hit, so a tap goes there first.
  const closer = i => { if (!mv || c >= 26) return false; size(CLOSE, 206, h / 2, i % W + .5, ((i / W) | 0) + .5); app.sfx('tap'); draw(); return true; };
  if (mv) {
    const at = S.view?.l === s.level && s.mines && S.view.c > 0 ? S.view : null; if (at) size(at.c); mv.scrollLeft = at ? at.x : (mf.offsetWidth - 412) / 2 + 12; mv.scrollTop = at ? at.y : (mf.offsetHeight - h) / 2 + 12;
    let two = null; const mid = t => { const [a, b] = [...t].map(k => unit(mv, k)); return { d: Math.hypot(a[0] - b[0], a[1] - b[1]) || 1, x: (a[0] + b[0]) / 2, y: (a[1] + b[1]) / 2 }; };
    // Done here and not by the browser, which would keep a slanted drag on one axis.
    let one = null; const stopGlide = () => { cancelAnimationFrame(glide); glide = 0; };
    const by = (dx, dy) => { const x = mv.scrollLeft, yy = mv.scrollTop; mv.scrollLeft = one.sx -= dx; mv.scrollTop = one.sy -= dy; one.sx = Math.max(0, Math.min(mv.scrollWidth - 412, one.sx)); one.sy = Math.max(0, Math.min(mv.scrollHeight - h, one.sy)); return mv.scrollLeft !== x || mv.scrollTop !== yy; };
    const grab = (t, on) => { const [x, yy] = unit(mv, t); one = { x, y: yy, x0: x, y0: yy, on, sx: mv.scrollLeft, sy: mv.scrollTop, vx: 0, vy: 0, t: performance.now() }; };
    mv.ontouchstart = e => {
      if (glide) { clearTimeout(p?.t); p = null; } stopGlide(); // a touch that stops the glide is not a tap
      if (e.touches.length === 1) return grab(e.touches[0], false); clearTimeout(p?.t); p = null; one = null; if (e.touches.length > 2) return;
      const m = mid(e.touches); two = { ...m, c, bx: (mv.scrollLeft + m.x - mf.offsetLeft) / c, by: (mv.scrollTop + m.y - mf.offsetTop) / c };
    };
    mv.ontouchmove = e => {
      if (two && e.touches.length === 2) { const m = mid(e.touches); return size(two.c * m.d / two.d, m.x, m.y, two.bx, two.by); }
      if (!one || e.touches.length !== 1) return; const [x, yy] = unit(mv, e.touches[0]);
      if (!one.on) { if (Math.hypot(x - one.x0, yy - one.y0) < 12) return; clearTimeout(p?.t); p = null; Object.assign(one, { on: true, x, y: yy, t: performance.now() }); return; }
      const now = performance.now(), dt = Math.max(1, now - one.t), dx = x - one.x, dy = yy - one.y; by(dx, dy); const f = Math.min(1, dt / 40); one.vx += (dx / dt - one.vx) * f; one.vy += (dy / dt - one.vy) * f; one.x = x; one.y = yy; one.t = now;
    };
    mv.ontouchend = mv.ontouchcancel = e => {
      if (two && e.touches.length < 2) { two = null; draw(); if (e.touches.length) return grab(e.touches[0], true); }
      if (e.touches.length || !one?.on || performance.now() - one.t > 80 || matchMedia('(prefers-reduced-motion:reduce)').matches) return;
      let last = performance.now(); const step = now => { const dt = Math.min(40, Math.max(0, now - last)); last = now; const k = Math.exp(-dt / 260); one.vx *= k; one.vy *= k; glide = by(one.vx * dt, one.vy * dt) || (dt < 1) ? requestAnimationFrame(step) : 0; if (Math.hypot(one.vx, one.vy) < .02) stopGlide(); }; if (Math.hypot(one.vx, one.vy) > .08) glide = requestAnimationFrame(step);
    };
  }
  const store = () => { if (left) return; if (mv) S.view = { l: s.level, c, x: mv.scrollLeft, y: mv.scrollTop }; const { near, ...o } = s; box.cur = o; app.save(); }; // near is worked out again
  // What changed opens outward from your finger.
  const ripple = i => { if (matchMedia('(prefers-reduced-motion:reduce)').matches) return; cells.forEach((d, j) => { if (was[j] === seen[j]) return; const far = Math.hypot(j % W - i % W, ((j / W) | 0) - ((i / W) | 0)); if (far) d.animate([{ background: '#7482B4', color: 'transparent' }, { background: '#7482B4', color: 'transparent', offset: .3 }, {}], { duration: 220, delay: Math.min(900, far * 24), fill: 'backwards' }); }); };
  function draw() {
    was = [...seen]; const end = s.hit >= 0;
    cells.forEach((d, i) => {
      const o = s.open[i], f = s.flag[i], k = o ? 'open n' + s.count[i] : i === s.hit ? 'hit m' : f ? 'f' : ''; if (seen[i] === k) return; seen[i] = k;
      d.className = k; d.innerHTML = o ? s.count[i] || '' : k.endsWith('m') ? pic(MINE_ART.mine) : f ? pic(MINE_ART.flag) : '';
    });
    q('#lf').textContent = s.n - s.flag.filter(Boolean).length; q('[data-a=mode]').classList.toggle('on', flagging); q('.tip').textContent = s.won || end ? '' : mv && c < 26 ? 'Tap a spot to go there' : flagging ? 'Tap to put down a flag' : 'Tap to open, hold to put down a flag'; if (!s.mines && Object.values(S.stats).every(g => !g.played)) q('.tip').innerHTML = newTo('mines');
  }
  const flag = i => { const o = Mines.mark(s, i); if (o === s) return; s = { ...o, t: s.t }; app.sfx('mark'); app.buzz('tap'); draw(); store(); };
  // The other mines stay hidden after a wrong tap, so that taking it back is still a fair game.
  function tap(i) {
    if (s.won || s.hit >= 0) return; if (flagging && !s.open[i]) return flag(i);
    const o = s.open[i] ? Mines.around(s, i) : Mines.open(s, i, Math.random); if (o === s) return;
    s = o; draw(); ripple(i); store(); app.sfx(s.hit >= 0 ? 'hit' : 'dig');
    if (s.won) { const t = app.daily ? app.dailyWon(s.t) : levelWon(S, s.level, s.t, s.back || s.helped === true, s.helped === false && !s.back); app.save(); app.sfx('win'); app.buzz('win'); later(() => perch(endBox(el, t, `Cleared in ${mmss(s.t)}${unaided(s)}${app.daily ? '' : bestSay(s.t, levelStats(S, s.level).time, s.helped)}`, app.daily ? 'Back to today' : 'Play again')), 700); }
    if (s.hit >= 0) { if (!app.daily) levelStats(S, s.level).played++; app.save(); app.buzz('hit'); later(lost, 700); }
  }
  // One slip needn't end a long game: the field goes back to how it was before the tap. It can still be won, but not in a best time.
  const lost = () => endBox(el, 'That was a mine', 'It happens', 'Try again', ['back', 'Take it back']); // still there when you come back
  function takeBack() {
    if (s.hit < 0) return; const i = s.hit; el.querySelector('.winbox')?.remove(); timers.forEach(clearTimeout); s = { ...s, hit: -1, back: (s.back || 0) + 1, flag: s.flag.map((f, j) => f || j === i) };
    if (!app.daily) { const g = levelStats(S, s.level); g.played = Math.max(0, g.played - 1); } app.sfx('mark'); draw(); store(); app.say('The mine has a flag now');
  }
  el.onpointerdown = e => { const i = e.target.closest('[data-c]')?.dataset.c; clearTimeout(p?.t); p = i === undefined ? null : { i: +i, x: e.clientX, y: e.clientY, t: setTimeout(() => { const k = p?.i; p = null; if (k !== undefined && !closer(k)) flag(k); }, 320) }; };
  el.onpointermove = e => { if (p && Math.hypot(e.clientX - p.x, e.clientY - p.y) > 14) { clearTimeout(p.t); p = null; } };
  el.onpointerup = () => { if (!p) return; clearTimeout(p.t); const i = p.i; p = null; if (!closer(i)) tap(i); };
  el.onpointercancel = () => { clearTimeout(p?.t); p = null; };
  function start(l) { if (app.daily) { left = true; const t = s.t; if (s.won) return app.today(); box.cur = { ...dawn(), t }; delete box.cur.near; app.save(); return app.redraw(); } if (s.mines && !s.won && s.hit < 0) levelStats(S, s.level).played++; left = true; S.level = l; S.cur = null; app.save(); app.redraw(); }
  function hint() {
    if (s.won || s.hit >= 0) return; if (!s.mines) return app.say('Tap anywhere to begin'); s = { ...s, helped: true }; store();
    let i = s.flag.findIndex((f, j) => f && !s.mines[j]), t = 'There’s no mine under this flag.', by = [], mine = false, label = 'Take it away';
    if (i < 0) {
      const f = Mines.reason(s), l = [...f.safe.filter(x => !s.open[x]), ...f.mine.filter(x => !s.flag[x])].sort((a, b) => (s.mines[a] - s.mines[b]) || f.from[a].length - f.from[b].length); if (!l.length) return;
      i = l[0]; by = f.from[i]; mine = s.mines[i]; label = mine ? 'Put a flag there' : 'Open it'; const n = by.map(j => `<b>${s.count[j]}</b>`);
      t = by.length > 1 ? `Look at the marked ${n[0]} and ${n[1]} together. The mines they share leave this square ${mine ? 'with a mine' : 'safe'}.` : mine ? `The marked ${n[0]} has just enough closed squares left for its mines, so this is one.` : `The marked ${n[0]} already has all its mines, so this square is safe.`;
    }
    bring(i); cells[i].classList.add('glowc'); by.forEach(j => cells[j].classList.add('show')); app.sfx('point');
    hintCard(el, app, t, label, () => { if (mine || s.flag[i]) flag(i); else { const was = flagging; flagging = false; tap(i); flagging = was; draw(); } }, () => { cells[i].classList.remove('glowc'); by.forEach(j => cells[j].classList.remove('show')); }, e => { const at = e.target.closest('[data-c]')?.dataset.c; return at === undefined ? '' : +at === i ? 'here' : 'off'; });
  }
  el.onclick = e => {
    const a = e.target.closest('[data-a]')?.dataset.a;
    if (a === 'mode') { flagging = !flagging; app.sfx('tap'); draw(); } if (a === 'zoom') { size(c < CLOSE - 6 ? CLOSE : whole); app.sfx('tap'); draw(); } if (a === 'hint') hint(); if (a === 'again') start(s.level); if (a === 'back') takeBack(); if (a === 'home') app.home();
    if (a === 'new') levelSheet(app, { levels: MINE_LEVELS, level: S.level, nums: levelNums(S), go: start, note: s.mines && !s.won && s.hit < 0 ? '<p class="rules">This ends the field you’re on.</p>' : '', more: () => howRow('mines') });
  };
  draw(); if (s.won) endBox(el, 'Puzzle solved', `Cleared in ${mmss(s.t)}`, 'Back to today'); else if (s.hit >= 0) lost(); const off = clockFor(el, app, () => ({ get t() { return s.t; }, set t(v) { s.t = v; if (box.cur) box.cur.t = v; } }), () => s.mines && s.hit < 0 && !s.won);
  return { state: () => s, stop() { off(); cancelAnimationFrame(glide); store(); clearTimeout(p?.t); timers.forEach(clearTimeout); el.onpointerdown = el.onpointermove = el.onpointerup = el.onpointercancel = el.onclick = null; } };
}
