// Sudoku on dark glass. The game, its notes and thirty steps of undo are saved.
const SUDOKU_LEVELS = [['easy', 'Easy', 'Plenty of numbers to start'], ['medium', 'Medium', 'A steady puzzle'], ['hard', 'Hard', 'Few numbers, no guessing'], ['expert', 'Expert', 'Needs clever steps, never a guess']];
// Why a number goes where it goes, in plain words.
function sudokuWhy(x) {
  const one = v => `<b>${v}</b>`, list = l => l.map(one).join(l.length > 2 ? ', ' : ' and ').replace(/, (?=[^,]*$)/, ' and '), where = { row: 'row', column: 'column', box: 'box' };
  const step = w => ({
    boxline: () => `In the marked box, ${one(w.v[0])} can only go in one line. So it can’t be anywhere else in that line.`,
    linebox: () => `In the marked line, ${one(w.v[0])} can only go in one box. So it can’t be anywhere else in that box.`,
    naked: () => `The ${w.cells.length > 2 ? 'three' : 'two'} marked squares can only hold ${list(w.v)}. So no other square in their group can.`,
    hidden: () => `${list(w.v)} fit only in the two marked squares. So nothing else can go there.`,
    wing: () => `${one(w.v[0])} has the same two places in both marked lines. So it can’t be anywhere else across them.`,
    bent: () => `Whatever goes in the middle one of the marked squares, one of the other two becomes ${one(w.v[0])}. So a square that sees both can’t be ${one(w.v[0])}.`
  })[w.how]();
  const end = x.how === 'cell' ? (x.why.length ? `That leaves only ${one(x.v)} for the bright square.` : `Only ${one(x.v)} fits here. Its row, column and box already have all the others.`) : `${x.why.length ? 'That leaves' : one(x.v) + ' has'} only one place ${x.why.length ? `for ${one(x.v)} ` : ''}in this ${where[x.name]}.`;
  return x.why.length > 1 ? `This one takes ${x.why.length} steps. The first: ${step(x.why[0])}` : x.why.length ? `${step(x.why[0])} ${end}` : end;
}
function sudokuView(el, app) {
  const S = app.data.sudoku, box = app.slot(S), NINE = [1, 2, 3, 4, 5, 6, 7, 8, 9];
  function fresh(level) { const p = Sudoku.make(level, app.daily ? dailyRandom(app.daily, 'sudoku') : Math.random); if (!app.daily) S.level = level; box.cur = { level, puzzle: p.puzzle, answer: p.answer, g: p.puzzle.slice(), notes: {}, past: [], sel: p.puzzle.indexOf(0), t: 0, done: false }; app.save(); }
  if (!box.cur) fresh(app.daily ? dailyLevel(app.daily) : S.level);
  const G = box.cur, top = barTop(app) + 58, room = footTop(app) - top - 386, tall = Math.min(78, (room - 52) / 3), grid = tall >= 46;
  let pen = false, lock = 0, why = null; // lock: a number held down on the keys, so that every square you tap gets it
  el.innerHTML = `${topBar(app, [['tm', mmss(G.t), 'Time'], ['lv', SUDOKU_LEVELS.find(l => l[0] === G.level)[1], 'Level'], ['lf', '', 'To go']])}<div class="sud" style="top:${top}px">${[...Array(81)].map((_, i) => `<button data-c="${i}"></button>`).join('')}</div>
    <div class="nump ${grid ? 'grid' : 'row'}" style="top:${top + 386 + (grid ? (room - 3 * tall - 20) / 2 : (room - 76) / 2)}px;--k:${grid ? tall : Math.min(76, room - 20)}px">${NINE.map(v => `<button data-v="${v}">${v}<small></small></button>`).join('')}</div>${footBar(app, [...(app.daily ? [] : [['new', 'new', 'New']]), ['pen', 'pen', 'Notes'], ['wipe', 'wipe', 'Erase'], ['hint', 'hint', 'Hint'], ['undo', 'undo', 'Undo']])}`;
  const cells = [...el.querySelectorAll('[data-c]')], q = x => el.querySelector(x);
  function draw() {
    const v = lock || G.g[G.sel], bad = new Set(Sudoku.clashes(G.g)), near = new Set(Sudoku.PEERS[G.sel]);
    cells.forEach((c, i) => {
      const n = G.g[i]; c.className = [G.puzzle[i] ? 'given' : '', i === G.sel ? 'sel' : v && n === v ? 'same' : near.has(i) ? 'near' : '', bad.has(i) || (S.check && n && n !== G.answer[i]) ? 'bad' : '', why?.set.has(i) ? 'show' : '', why?.i === i ? 'glowc' : ''].join(' ');
      c.innerHTML = n || (G.notes[i]?.length ? `<i>${NINE.map(k => `<u>${G.notes[i].includes(k) ? k : ''}</u>`).join('')}</i>` : '');
    });
    q('#lf').textContent = G.g.filter(x => !x).length;
    el.querySelectorAll('[data-v]').forEach(b => { const k = 9 - G.g.filter(x => x === +b.dataset.v).length; b.disabled = k < 1 || G.done; b.classList.toggle('lock', +b.dataset.v === lock); if (k < 1 && lock === +b.dataset.v) lock = 0; b.querySelector('small').textContent = Math.max(0, k); });
    q('.nump').classList.toggle('pen', pen); q('[data-a=pen]').classList.toggle('on', pen); q('[data-a=undo]').disabled = !G.past.length || G.done;
  }
  const keep = () => { G.past.push([G.g.slice(), JSON.stringify(G.notes)]); if (G.past.length > 30) G.past.shift(); };
  function write(i, v) { G.g[i] = v; delete G.notes[i]; if (v) Sudoku.PEERS[i].forEach(j => { if (G.notes[j]) G.notes[j] = G.notes[j].filter(x => x !== v); }); }
  // A finished row, column or box lights up from the number that finished it, and the whole board does at the end.
  function shine(i) {
    const full = Sudoku.UNITS.filter(u => u.includes(i) && u.every(j => G.g[j] === G.answer[j])), all = G.g.every((v, j) => v === G.answer[j]); if (!full.length || G.g[i] !== G.answer[i]) return;
    if (!all) app.sfx('point'); if (matchMedia('(prefers-reduced-motion:reduce)').matches) return;
    for (const j of all ? G.g.keys() : new Set(full.flat())) cells[j].animate([{ background: 'rgba(186,248,240,0)' }, { background: 'rgba(186,248,240,.6)', offset: .3 }, { background: 'rgba(186,248,240,0)' }], { duration: 480, delay: Math.hypot(j % 9 - i % 9, ((j / 9) | 0) - ((i / 9) | 0)) * 45 });
  }
  function after(i) {
    if (i >= 0) shine(i);
    draw(); app.save();
    if (!G.done && G.g.every((v, i) => v === G.answer[i])) { G.done = true; const t = app.daily ? app.dailyWon(G.t) : levelWon(S, G.level, G.t); app.save(); draw(); app.sfx('win'); app.buzz('win'); setTimeout(() => { if (el.contains(cells[0])) won(t); }, 1000); }
  }
  const won = t => endBox(el, t, `Solved in ${mmss(G.t)}`, app.daily ? 'Back to today' : 'New puzzle');
  function put(v) {
    const i = G.sel; if (G.puzzle[i] || G.done || (pen && v && G.g[i])) return app.sfx('no'); if (!v && !G.g[i] && !G.notes[i]?.length) return;
    keep(); if (pen && v) { const l = G.notes[i] || []; G.notes[i] = l.includes(v) ? l.filter(x => x !== v) : [...l, v]; } else write(i, G.g[i] === v ? 0 : v);
    after(pen ? -1 : i); app.sfx(G.g[i] && Sudoku.clashes(G.g).includes(i) ? 'no' : 'mark');
  }
  function hint() {
    if (G.done) return;
    const wrong = G.g.findIndex((x, i) => x && x !== G.answer[i]); if (wrong >= 0) { G.sel = wrong; draw(); app.sfx('no'); return app.say('This number is wrong'); }
    const x = Sudoku.explain(G.g), i = x ? x.i : G.g[G.sel] ? G.g.indexOf(0) : G.sel, v = x ? x.v : G.answer[i];
    G.sel = i; lock = 0; why = { i, set: new Set(x?.why.length ? x.why[0].cells : x?.unit || []) }; draw(); app.sfx('point');
    hintCard(el, app, x ? sudokuWhy(x) : 'This one needs a guess.', `Put in the ${v}`, () => { keep(); write(i, v); app.sfx('mark'); after(i); }, () => { why = null; draw(); });
  }
  function allNotes() { if (G.done) return; keep(); for (let i = 0; i < 81; i++) if (!G.g[i]) G.notes[i] = Sudoku.digits(Sudoku.options(G.g, i)); after(); }
  function start(l) { // a puzzle you had begun and leave counts as played
    if (!G.done && G.past.length) levelStats(S, G.level).played++;
    app.say('Making a puzzle'); setTimeout(() => { if (S.cur === G && !app.daily) { fresh(l); if (el.contains(cells[0])) app.redraw(); } }, 60);
  }
  el.onclick = e => {
    const b = e.target.closest('button'); if (!b) return; const { c, v, a } = b.dataset;
    if (c) { G.sel = +c; if (lock && !G.puzzle[c] && G.g[c] !== lock) put(lock); else if (lock && G.g[c] === lock && !G.puzzle[c]) put(0); else draw(); }
    if (v) { if (held) held = false; else if (lock) { lock = lock === +v ? 0 : +v; app.sfx('tap'); draw(); } else put(+v); }
    if (a === 'pen') { pen = !pen; app.sfx('tap'); draw(); } if (a === 'wipe') put(0); if (a === 'hint') hint();
    if (a === 'undo' && G.past.length && !G.done) { const [g, n] = G.past.pop(); G.g = g; G.notes = JSON.parse(n); app.sfx('mark'); draw(); app.save(); }
    if (a === 'new') levelSheet(app, {
      levels: SUDOKU_LEVELS, level: S.level, nums: levelNums(S), go: start,
      more: () => `<h2 class="h2">This puzzle</h2>${switchRow('check', 'Show mistakes', 'A wrong number turns pink at once', S.check)}${G.done ? '' : `<button class="line" data-o="notes"><span><b>Write every note</b><small>Fills in all that is still possible</small></span>${ico('wand')}</button>`}<p class="rules">Hold a number to keep it, then tap every square it goes in.</p>`,
      tap(o) { if (o === 'check') { S.check = !S.check; app.save(); draw(); } else { app.closeSheet(); allNotes(); return false; } }
    }); if (a === 'again') { if (app.daily) app.today(); else start(G.level); }
    if (a === 'home') app.home();
  };
  let hold, held = false; const keys = q('.nump');
  keys.onpointerdown = e => { const v = e.target.closest('[data-v]')?.dataset.v; held = false; clearTimeout(hold); if (v && !G.done) hold = setTimeout(() => { held = true; lock = +v; app.buzz('tap'); app.sfx('tap'); draw(); }, 380); };
  keys.onpointerup = keys.onpointercancel = keys.onpointerleave = () => clearTimeout(hold);
  draw(); if (G.done) won(app.daily ? 'Puzzle solved' : 'You won'); const off = clockFor(el, app, () => G, () => !G.done && G.past.length);
  return { state: () => G, stop() { off(); clearTimeout(hold); app.save(); el.onclick = null; } };
}
