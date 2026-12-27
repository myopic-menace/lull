// Sudoku on dark glass. The game, its notes and thirty steps of undo are saved.
const SUDOKU_LEVELS = [['easy', 'Easy', 'Plenty of numbers to start'], ['medium', 'Medium', 'A steady puzzle'], ['hard', 'Hard', 'Fewer numbers, and one step deeper'], ['expert', 'Expert', 'Needs clever steps, never a guess']];
const SUDOKU_KINDS = [['classic', 'Classic', 'Every row, column and box holds 1 to 9 once.'], ['diagonal', 'Diagonal', 'The two long diagonals hold 1 to 9 once as well.'], ['sums', 'Sums', 'The squares in a dashed cage add up to its small number, and no number comes twice in a cage.']];
const SUMS_PRINT = { easy: 'Small cages and a good start', medium: 'A few numbers to start', hard: 'Next to nothing to start', expert: 'Only the cages, never a guess' };
const sudokuKey = (level, kind = 'classic') => kind === 'classic' ? level : kind + '-' + level; // where its wins are kept
// The dashed outline of every cage, 386 wide, with its sum in the first square.
function cageArt(cages) {
  const c = 386 / 9, d = 3.500; let o = '', n = '';
  for (const k of cages) {
    const has = new Set(k.c), at = (x, y) => x >= 0 && y >= 0 && x < 9 && y < 9 && has.has(y * 9 + x);
    for (const i of k.c) { const x = i % 9, y = (i / 9) | 0, X = x * c, Y = y * c;
      for (const [a, b] of [[0, -1], [0, 1], [-1, 0], [1, 0]]) { if (at(x + a, y + b)) continue; // no line inside a cage
        const end = s => { const p = b ? [x + s, y] : [x, y + s], q = [p[0] + a, p[1] + b]; return !at(...p) ? -d : at(...q) ? d : 0; }, far = v => v < 0 ? d : c - d, e0 = -end(-1), e1 = c + end(1);
        o += b ? `M${(X + e0).toFixed(1)} ${(Y + far(b)).toFixed(1)}H${(X + e1).toFixed(1)}` : `M${(X + far(a)).toFixed(1)} ${(Y + e0).toFixed(1)}V${(Y + e1).toFixed(1)}`; } }
    const f = k.c[0]; n += `<text x="${((f % 9) * c + 3).toFixed(1)}" y="${(((f / 9) | 0) * c + 12.500).toFixed(1)}">${k.n}</text>`;
  }
  return `<svg class="cages" viewBox="0 0 386 386" aria-hidden="true"><path d="${o}"/>${n}</svg>`;
}
// Why a number goes where it goes, in plain words.
// One text for each step that crosses numbers out, and the last one says where the number goes.
function sudokuWhy(x) {
  const one = v => `<b>${v}</b>`, list = l => l.map(one).join(l.length > 2 ? ', ' : ' and ').replace(/, (?=[^,]*$)/, ' and '), where = { row: 'row', column: 'column', box: 'box', diagonal: 'diagonal' };
  const group = u => u.every(i => ((i / 9) | 0) === ((u[0] / 9) | 0)) ? 'row' : u.every(i => i % 9 === u[0] % 9) ? 'column' : u[8] - u[0] === 20 ? 'box' : 'diagonal';
  const makes = w => { const gone = [1, 2, 3, 4, 5, 6, 7, 8, 9].filter(v => w.out.some(([, m]) => m >> v & 1)); return w.v.length < 5 ? `Only ${list(w.v)} can make that.` : `That rules out ${list(gone)} for ${w.out.length > 1 ? 'some of its squares' : 'one of its squares'}.`; };
  const step = w => ({
    cage: () => `The marked cage adds up to ${one(w.n)}. ${makes(w)}`,
    left: () => `Every ${group(w.unit)} adds up to 45. Take away the whole cages in this one, and the marked ${w.cells.length > 1 ? 'squares add' : 'square adds'} up to ${one(w.n)}. ${makes(w)}`,
    over: () => `Every ${group(w.unit)} adds up to 45. The cages of this one come to ${one(w.n + 45)}, so the marked ${w.cells.length > 1 ? 'squares that stick out make' : 'square that sticks out makes'} ${one(w.n)}. ${makes(w)}`,
    boxline: () => `In the marked box, ${one(w.v[0])} can only go in one line. So it can’t be anywhere else in that line.`,
    linebox: () => `In the marked line, ${one(w.v[0])} can only go in one box. So it can’t be anywhere else in that box.`,
    naked: () => `The ${w.cells.length > 2 ? 'three' : 'two'} marked squares can only hold ${list(w.v)}. So no other square in their group can.`,
    hidden: () => `${list(w.v)} fit only in the two marked squares. So nothing else can go there.`,
    wing: () => `${one(w.v[0])} has the same two places in both marked lines. So it can’t be anywhere else across them.`,
    bent: () => `Whatever goes in the middle one of the marked squares, one of the other two becomes ${one(w.v[0])}. So a square that sees both can’t be ${one(w.v[0])}.`
  })[w.how]();
  const end = x.how === 'cell' ? (x.why.length ? `That leaves only ${one(x.v)} for the bright square.` : `Only ${one(x.v)} fits here. Its row, column and box already have all the others.`) : `${x.why.length ? 'That leaves' : one(x.v) + ' has'} only one place ${x.why.length ? `for ${one(x.v)} ` : ''}in this ${where[x.name]}.`;
  return x.why.length ? x.why.map((w, i) => step(w) + (i === x.why.length - 1 ? ' ' + end : '')) : [end];
}
function sudokuView(el, app) {
  const S = app.data.sudoku, box = app.slot(S), NINE = [1, 2, 3, 4, 5, 6, 7, 8, 9];
  function fresh(level, kind = 'classic') { const p = Sudoku.make(level, app.daily ? dailyRandom(app.daily, 'sudoku') : Math.random, kind, !app.daily); if (!app.daily) { S.level = level; S.kind = kind; } box.cur = { level, ...(kind === 'classic' ? {} : { kind }), ...(p.cages ? { cages: p.cages } : {}), puzzle: p.puzzle, answer: p.answer, g: p.puzzle.slice(), notes: {}, past: [], sel: p.puzzle.indexOf(0), t: 0, helped: false, done: false }; app.save(); }
  if (!box.cur) app.daily ? fresh(dailyLevel(app.daily)) : fresh(S.level, S.kind);
  const G = box.cur, R = Sudoku.of(G), KIND = SUDOKU_KINDS.find(k => k[0] === (G.kind || 'classic')), first = new Set((G.cages || []).map(k => k.c[0])), top = barTop(app) + 58, novice = !G.past.length && Object.values(S.stats).every(g => !g.played) ? 34 : 0, room = footTop(app) - top - 386 - novice, tall = Math.min(78, (room - 52) / 3), grid = tall >= 46;
  let pen = false, lock = 0, why = null; // lock: a number held down on the keys, so that every square you tap gets it
  el.innerHTML = `${topBar(app, [['tm', mmss(G.t), 'Time'], ['lv', SUDOKU_LEVELS.find(l => l[0] === G.level)[1], KIND[0] === 'classic' ? 'Level' : KIND[1]], ['lf', '', 'To go']])}<div class="sud" style="top:${top}px">${[...Array(81)].map((_, i) => `<button data-c="${i}"></button>`).join('')}</div>${G.cages ? `<div class="cagesat" style="top:${top}px">${cageArt(G.cages)}</div>` : ''}
    ${novice ? `<p class="tip" style="top:${top + 386 + 1}px">${newTo('sudoku')}</p>` : ''}<div class="nump ${grid ? 'grid' : 'row'}" style="top:${top + 386 + novice + (grid ? (room - 3 * tall - 20) / 2 : (room - 76) / 2)}px;--k:${grid ? tall : Math.min(76, room - 20)}px">${NINE.map(v => `<button data-v="${v}">${v}<small></small></button>`).join('')}</div>${footBar(app, [...(app.daily ? [] : [['new', 'new', 'New']]), ['pen', 'pen', 'Notes'], ['wipe', 'wipe', 'Erase'], ['hint', 'hint', 'Hint'], ['undo', 'undo', 'Undo']])}`;
  const cells = [...el.querySelectorAll('[data-c]')], q = x => el.querySelector(x);
  function draw() {
    const v = lock || G.g[G.sel], bad = new Set(R.clashes(G.g)), near = new Set(R.PEERS[G.sel]);
    cells.forEach((c, i) => {
      const n = G.g[i]; c.className = [G.puzzle[i] ? 'given' : '', first.has(i) ? 'first' : '', G.kind === 'diagonal' && (i % 10 === 0 || (i % 8 === 0 && i && i < 80)) ? 'diag' : '', i === G.sel ? 'sel' : v && n === v ? 'same' : near.has(i) ? 'near' : '', bad.has(i) || (S.check && n && n !== G.answer[i]) ? 'bad' : '', why?.set.has(i) ? 'show' : '', why?.i === i ? 'glowc' : ''].join(' ');
      c.innerHTML = n || (G.notes[i]?.length ? `<i>${NINE.map(k => `<u${k === v ? ' class="hot"' : ''}>${G.notes[i].includes(k) ? k : ''}</u>`).join('')}</i>` : '');
    });
    q('#lf').textContent = G.g.filter(x => !x).length;
    el.querySelectorAll('[data-v]').forEach(b => { const k = 9 - G.g.filter(x => x === +b.dataset.v).length; b.disabled = k < 1 || G.done; if (k < 1 && lock === +b.dataset.v) lock = 0; b.classList.toggle('lock', +b.dataset.v === lock); b.querySelector('small').textContent = k > 0 ? k : ''; });
    q('.nump').classList.toggle('pen', pen); q('[data-a=pen]').classList.toggle('on', pen); q('[data-a=undo]').disabled = !G.past.length || G.done;
  }
  const keep = () => { G.past.push([G.g.slice(), JSON.stringify(G.notes)]); if (G.past.length > 30) G.past.shift(); };
  function write(i, v) { G.g[i] = v; delete G.notes[i]; if (v) R.PEERS[i].forEach(j => { if (G.notes[j]) G.notes[j] = G.notes[j].filter(x => x !== v); }); }
  // A finished row, column or box lights up from the number that finished it, and the whole board does at the end.
  function shine(i) {
    const full = [...R.UNITS, ...(G.cages || []).map(k => k.c)].filter(u => u.includes(i) && u.every(j => G.g[j] === G.answer[j])), all = G.g.every((v, j) => v === G.answer[j]); if (!full.length || G.g[i] !== G.answer[i]) return;
    if (!all) app.sfx('point'); if (matchMedia('(prefers-reduced-motion:reduce)').matches) return;
    for (const j of all ? G.g.keys() : new Set(full.flat())) cells[j].animate([{ background: 'rgba(186,248,240,0)' }, { background: 'rgba(186,248,240,.6)', offset: .3 }, { background: 'rgba(186,248,240,0)' }], { duration: 480, delay: Math.hypot(j % 9 - i % 9, ((j / 9) | 0) - ((i / 9) | 0)) * 45 });
  }
  function after(i) {
    if (i >= 0) shine(i);
    draw(); app.save();
    if (!G.done && G.g.every((v, i) => v === G.answer[i])) { G.done = true; const t = app.daily ? app.dailyWon(G.t) : levelWon(S, sudokuKey(G.level, G.kind), G.t, G.helped === true, G.helped === false); app.save(); draw(); app.sfx('win'); app.buzz('win'); setTimeout(() => { if (el.contains(cells[0])) won(t); }, 1000); }
  }
  const won = t => perch(endBox(el, t, `Solved in ${mmss(G.t)}${unaided(G)}${app.daily ? '' : bestSay(G.t, levelStats(S, sudokuKey(G.level, G.kind)).time, G.helped)}`, app.daily ? 'Back to today' : 'New puzzle'));
  function put(v) {
    const i = G.sel; if (G.puzzle[i] || G.done || (pen && v && G.g[i])) return app.sfx('no'); if (!v && !G.g[i] && !G.notes[i]?.length) return;
    keep(); if (pen && v) { const l = G.notes[i] || []; G.notes[i] = l.includes(v) ? l.filter(x => x !== v) : [...l, v]; } else write(i, G.g[i] === v ? 0 : v);
    after(pen ? -1 : i); app.sfx(G.g[i] && R.clashes(G.g).includes(i) ? 'no' : 'mark');
  }
  function hint() {
    if (G.done) return; G.helped = true;
    const wrong = G.g.findIndex((x, i) => x && x !== G.answer[i]); if (wrong >= 0) { G.sel = wrong; lock = 0; why = { i: wrong, set: new Set() }; draw(); app.sfx('no');
      return hintCard(el, app, 'This number is wrong.', 'Clear it', () => { keep(); G.g[wrong] = 0; app.sfx('mark'); after(-1); }, () => { why = null; draw(); }); }
    const x = R.explain(G.g), i = x ? x.i : G.g[G.sel] ? G.g.indexOf(0) : G.sel, v = x ? x.v : G.answer[i];
    const texts = x ? sudokuWhy(x) : ['This one needs a guess.'], n = texts.length; lock = 0;
    (function show(k) { // one card for each step of the thinking
      const end = k === n - 1; if (end) G.sel = i; why = { i: end ? i : -1, set: new Set(x?.why.length ? x.why[k].cells : x?.unit || []) }; draw(); app.sfx(k ? 'tap' : 'point');
      hintCard(el, app, (n > 1 ? `<small>Step ${k + 1} of ${n}</small>` : '') + texts[k], end ? `Put in the ${v}` : 'Next', () => { if (!end) return show(k + 1); keep(); write(i, v); app.sfx('mark'); after(i); }, () => { why = null; draw(); });
    })(0);
  }
  function allNotes() { if (G.done) return; keep(); R.notes(G.g).forEach((l, i) => { if (!G.g[i]) G.notes[i] = l; }); after(-1); }
  function start(l, kind) { // a puzzle you had begun and leave counts as played
    if (!G.done && G.past.length) levelStats(S, sudokuKey(G.level, G.kind)).played++;
    app.say('Making a puzzle'); setTimeout(() => { if (S.cur === G && !app.daily) { fresh(l, kind); app.say(''); if (el.contains(cells[0])) app.redraw(); } }, 60);
  }
  el.onclick = e => {
    const b = e.target.closest('button'); if (!b) return; const { c, v, a } = b.dataset;
    if (c) { G.sel = +c; if (lock && !G.puzzle[c] && G.g[c] !== lock) put(lock); else if (lock && G.g[c] === lock && !G.puzzle[c]) put(0); else draw(); }
    if (v) { if (held) held = false; else if (lock) { lock = lock === +v ? 0 : +v; app.sfx('tap'); draw(); } else put(+v); }
    if (a === 'pen') { pen = !pen; app.sfx('tap'); draw(); } if (a === 'wipe') put(0); if (a === 'hint') hint();
    if (a === 'undo' && G.past.length && !G.done) { const [g, n] = G.past.pop(); G.g = g; G.notes = JSON.parse(n); app.sfx('mark'); draw(); app.save(); }
    if (a === 'new') levelSheet(app, {
      kinds: SUDOKU_KINDS, kind: S.kind, levels: k => k === 'sums' ? SUDOKU_LEVELS.map(([l, t]) => [l, t, SUMS_PRINT[l]]) : SUDOKU_LEVELS, level: S.level, nums: (l, k) => levelNums(S)(sudokuKey(l, k)), go: start, note: G.past.length && !G.done ? '<p class="rules">This ends the puzzle you’re on.</p>' : '',
      more: () => `<h2 class="h2">This puzzle</h2>${switchRow('check', 'Show mistakes', 'A wrong number turns pink at once', S.check)}${G.done ? '' : `<button class="line" data-o="notes"><span><b>Write every note</b><small>Fills in all that is still possible</small></span>${ico('wand')}</button>`}${howRow('sudoku')}`,
      tap(o) { if (o === 'check') { S.check = !S.check; app.save(); draw(); } else { app.closeSheet(); allNotes(); return false; } }
    }); if (a === 'again') { if (app.daily) app.today(); else start(G.level, G.kind); }
    if (a === 'home') app.home();
  };
  let hold, held = false; const keys = q('.nump');
  keys.onpointerdown = e => { const v = e.target.closest('[data-v]')?.dataset.v; held = false; clearTimeout(hold); if (v && !G.done) hold = setTimeout(() => { held = true; lock = +v; app.buzz('tap'); app.sfx('tap'); draw(); }, 380); };
  keys.onpointerup = keys.onpointercancel = keys.onpointerleave = () => clearTimeout(hold);
  draw(); if (G.done) won(app.daily ? 'Puzzle solved' : 'You won'); const off = clockFor(el, app, () => G, () => !G.done && G.past.length);
  return { state: () => G, stop() { off(); clearTimeout(hold); app.save(); el.onclick = null; } };
}
