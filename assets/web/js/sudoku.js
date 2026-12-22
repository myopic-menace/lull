// Sudoku on dark glass. The game, its notes and thirty steps of undo are saved.
const SUDOKU_LEVELS = [['easy', 'Easy', 'Plenty of numbers to start'], ['medium', 'Medium', 'A steady puzzle'], ['hard', 'Hard', 'Few numbers, no guessing'], ['expert', 'Expert', 'Needs cleverer steps']];
function sudokuView(el, app) {
  const S = app.data.sudoku, NINE = [1, 2, 3, 4, 5, 6, 7, 8, 9];
  function fresh(level) { const p = Sudoku.make(level, Math.random); S.level = level; S.cur = { level, puzzle: p.puzzle, answer: p.answer, g: p.puzzle.slice(), notes: {}, past: [], sel: p.puzzle.indexOf(0), t: 0, done: false }; app.save(); }
  if (!S.cur) fresh(S.level);
  const G = S.cur, top = barTop(app) + 58, room = footTop(app) - top - 386, tall = Math.min(78, (room - 52) / 3), grid = tall >= 46;
  let pen = false;
  el.innerHTML = `${topBar(app, [['tm', mmss(G.t), 'Time'], ['lv', SUDOKU_LEVELS.find(l => l[0] === G.level)[1], 'Level'], ['lf', '', 'To go']])}<div class="sud" style="top:${top}px">${[...Array(81)].map((_, i) => `<button data-c="${i}"></button>`).join('')}</div>
    <div class="nump ${grid ? 'grid' : 'row'}" style="top:${top + 386 + (grid ? (room - 3 * tall - 20) / 2 : (room - 76) / 2)}px;--k:${grid ? tall : Math.min(76, room - 20)}px">${NINE.map(v => `<button data-v="${v}">${v}<small></small></button>`).join('')}</div>${footBar(app, [['new', 'new', 'New'], ['pen', 'pen', 'Notes'], ['wipe', 'wipe', 'Erase'], ['hint', 'hint', 'Hint'], ['undo', 'undo', 'Undo']])}`;
  const cells = [...el.querySelectorAll('[data-c]')], q = x => el.querySelector(x);
  function draw() {
    const v = G.g[G.sel], bad = new Set(Sudoku.clashes(G.g)), near = new Set(Sudoku.PEERS[G.sel]);
    cells.forEach((c, i) => {
      const n = G.g[i]; c.className = [G.puzzle[i] ? 'given' : '', i === G.sel ? 'sel' : v && n === v ? 'same' : near.has(i) ? 'near' : '', bad.has(i) ? 'bad' : ''].join(' ');
      c.innerHTML = n || (G.notes[i]?.length ? `<i>${NINE.map(k => `<u>${G.notes[i].includes(k) ? k : ''}</u>`).join('')}</i>` : '');
    });
    q('#lf').textContent = G.g.filter(x => !x).length;
    el.querySelectorAll('[data-v]').forEach(b => { const k = 9 - G.g.filter(x => x === +b.dataset.v).length; b.disabled = k < 1 || G.done; b.querySelector('small').textContent = Math.max(0, k); });
    q('.nump').classList.toggle('pen', pen); q('[data-a=pen]').classList.toggle('on', pen); q('[data-a=undo]').disabled = !G.past.length || G.done;
  }
  const keep = () => { G.past.push([G.g.slice(), JSON.stringify(G.notes)]); if (G.past.length > 30) G.past.shift(); };
  function write(i, v) { G.g[i] = v; delete G.notes[i]; if (v) Sudoku.PEERS[i].forEach(j => { if (G.notes[j]) G.notes[j] = G.notes[j].filter(x => x !== v); }); }
  function after() {
    draw(); app.save();
    if (!G.done && G.g.every((v, i) => v === G.answer[i])) { G.done = true; const t = levelWon(S, G.level, G.t); app.save(); draw(); app.sfx('win'); app.buzz('win'); setTimeout(() => { if (S.cur === G && el.contains(cells[0])) won(t); }, 500); }
  }
  const won = t => endBox(el, t, `Solved in ${mmss(G.t)}`, 'New puzzle');
  function put(v) {
    const i = G.sel; if (G.puzzle[i] || G.done || (pen && v && G.g[i])) return app.sfx('no'); if (!v && !G.g[i] && !G.notes[i]?.length) return;
    keep(); if (pen && v) { const l = G.notes[i] || []; G.notes[i] = l.includes(v) ? l.filter(x => x !== v) : [...l, v]; } else write(i, G.g[i] === v ? 0 : v);
    after(); app.sfx(G.g[i] && Sudoku.clashes(G.g).includes(i) ? 'no' : 'mark');
  }
  function hint() {
    if (G.done) return;
    const wrong = G.g.findIndex((x, i) => x && x !== G.answer[i]); if (wrong >= 0) { G.sel = wrong; draw(); app.sfx('no'); return app.say('This number is wrong'); }
    let st = Sudoku.step(G.g), t = st?.how === 'cell' ? 'Only one number fits here' : 'This is the only place for it';
    if (!st) { const i = G.g[G.sel] ? G.g.indexOf(0) : G.sel; st = { i, v: G.answer[i] }; t = 'This one takes a cleverer step'; }
    keep(); G.sel = st.i; write(st.i, st.v); app.sfx('point'); app.say(t); after();
  }
  function start(l) { // a puzzle you had begun and leave counts as played
    if (!G.done && G.past.length) levelStats(S, G.level).played++;
    app.say('Making a puzzle'); setTimeout(() => { if (S.cur === G) { fresh(l); if (el.contains(cells[0])) app.redraw(); } }, 60);
  }
  el.onclick = e => {
    const b = e.target.closest('button'); if (!b) return; const { c, v, a } = b.dataset;
    if (c) { G.sel = +c; draw(); } if (v) put(+v);
    if (a === 'pen') { pen = !pen; app.sfx('tap'); draw(); } if (a === 'wipe') put(0); if (a === 'hint') hint();
    if (a === 'undo' && G.past.length && !G.done) { const [g, n] = G.past.pop(); G.g = g; G.notes = JSON.parse(n); app.sfx('mark'); draw(); app.save(); }
    if (a === 'new') levelSheet(app, { levels: SUDOKU_LEVELS, level: S.level, nums: levelNums(S), go: start }); if (a === 'again') start(G.level);
    if (a === 'home') app.home();
  };
  draw(); if (G.done) won('You won'); const off = clockFor(el, app, () => G, () => !G.done && G.past.length);
  return { state: () => G, stop() { off(); app.save(); el.onclick = null; } };
}
