const test = require('node:test'), A = require('node:assert'), { random } = require('../assets/web/js/rules/solitaire.js');
const Twos = require('../assets/web/js/rules/twos.js'), Blocks = require('../assets/web/js/rules/blocks.js'), Rat = require('../assets/web/js/rules/ratslap.js'), Sud = require('../assets/web/js/rules/sudoku.js'), Non = require('../assets/web/js/rules/nonogram.js'), Mines = require('../assets/web/js/rules/mines.js');

const row = (...v) => ({ tiles: v.map((x, i) => x ? { id: i + 1, at: i, v: x } : 0).filter(Boolean), next: 9, score: 0 });
const vals = s => Twos.grid(s).slice(0, 4).map(t => t ? t.v : 0);
test('2048: each tile merges once a move, nearest the edge first', () => {
  A.deepEqual(vals(Twos.slide(row(2, 2, 2, 2), 'left')), [4, 4, 0, 0]);
  A.deepEqual(vals(Twos.slide(row(2, 2, 2, 0), 'right')), [0, 0, 2, 4]);
  A.deepEqual(vals(Twos.slide(row(4, 0, 2, 2), 'left')), [4, 4, 0, 0]);
  A.equal(Twos.slide(row(2, 4, 2, 4), 'left'), null); A.equal(Twos.slide(row(2, 2, 0, 0), 'left').score, 4);
});
test('2048: random games keep their total and end only when stuck', () => {
  const r = random(1), sum = s => s.tiles.reduce((a, t) => a + t.v, 0);
  for (let g = 0; g < 200; g++) { let s = Twos.start(r); while (!Twos.stuck(s)) { const o = Twos.slide(s, ['left', 'up', 'right', 'down'][(r() * 4) | 0]); if (!o) continue; A.equal(sum(o), sum(s)); s = Twos.add(o, r); A.equal(new Set(s.tiles.map(t => t.at)).size, s.tiles.length); } A.equal(s.tiles.length, 16); }
});
test('Blocks: a full row clears, scores, and hold works once a piece', () => {
  const g = Blocks.game(random(2)); g.grid[21] = Array(10).fill('T'); g.grid[21][0] = ''; g.grid[20][5] = 'S';
  g.p = { k: 'I', r: 1, x: -2, y: 0 }; A.ok(g.fits(g.p)); g.score = 0; const cleared = g.drop();
  A.deepEqual(cleared, [21]); A.equal(g.grid[21][5], 'S'); A.equal(g.grid[21][0], 'I'); A.ok(g.score >= 100);
  const k = g.p.k; A.ok(g.hold()); A.equal(g.held, k); A.ok(!g.hold());
});
test('Blocks: turning four times comes back, and a wall pushes the piece in', () => {
  const g = Blocks.game(random(3)); for (const k of 'IOTSZJL') { g.p = { k, r: 0, x: 3, y: 8 }; for (let i = 0; i < 4; i++) A.ok(g.turn(1)); A.deepEqual(g.p, { k, r: 0, x: 3, y: 8 }); }
  g.p = { k: 'T', r: 1, x: -1, y: 8 }; A.ok(g.turn(1)); A.equal(g.p.x, 0);
});
test('Blocks: random play always ends cleanly, and every 7 pieces hold all shapes', () => {
  for (let n = 0; n < 60; n++) { const r = random(n), g = Blocks.game(r), seen = [g.p.k, ...g.queue.slice(0, 6)]; A.equal(new Set(seen).size, 7);
    for (let i = 0; i < 40000 && !g.over; i++) { const a = r(); if (a < .1) g.shift(-1); else if (a < .2) g.shift(1); else if (a < .25) g.turn(1); else if (a < .27) g.drop(); else if (a < .28) g.hold(); g.tick(1 / 60, a > .9); if (!g.over) A.ok(g.fits(g.p)); }
    A.ok(g.over); A.equal(g.grid.length, 22); A.ok(!g.grid.some(q => q.every(Boolean))); }
});
test('Rat Slap: slaps, face cards and wrong slaps', () => {
  const s = (pile, a, b, x) => ({ hands: [a, b], pile, burnt: 0, turn: 0, chances: 0, owner: -1, due: -1, winner: -1, ...x });
  A.equal(Rat.slappable(s([5, 18], [1], [2])), 'double'); A.equal(Rat.slappable(s([5, 1, 18], [1], [2])), 'sandwich'); A.equal(Rat.slappable(s([5, 1], [1], [2])), '');
  A.equal(Rat.slappable(s([5, 18], [1], [2], { burnt: 1 })), '', 'a burnt card does not count');
  let g = Rat.play(s([], [10, 3], [4, 5]), 0); A.equal(g.chances, 1); A.equal(g.turn, 1); g = Rat.play(g, 1); A.equal(g.due, 0); A.ok(!Rat.canPlay(g, 0)); g = Rat.collect(g); A.deepEqual(g.hands[0], [3, 10, 4]);
  g = Rat.slap(s([5, 1], [7, 8], [2]), 0); A.deepEqual(g.pile, [7, 5, 1]); A.equal(g.last, 'wrong');
  g = Rat.slap(s([5, 18], [], [2, 3], { turn: 1 }), 0); A.deepEqual(g.hands[0], [5, 18], 'slap back in with no cards');
});
test('Rat Slap: computer games never lose a card or get stuck', () => {
  let ended = 0; for (let n = 0; n < 400; n++) { const r = random(n); let s = Rat.deal(r);
    for (let i = 0; i < 20000 && s.winner < 0; i++) {
      if ((Rat.slappable(s) && r() < .8) || r() < .01) s = Rat.slap(s, r() < .5 ? 0 : 1) || s;
      if (s.winner >= 0) break;
      const o = s.due >= 0 ? Rat.collect(s) : Rat.play(s, s.turn); A.ok(o, 'someone can always move'); s = o;
      A.equal(new Set([...s.hands.flat(), ...s.pile]).size, 52); }
    if (s.winner >= 0) ended++; } A.equal(ended, 400);
});
test('Sudoku: one answer, and easy to hard need no guessing', () => {
  for (const level of Object.keys(Sud.LEVELS)) for (let n = 0; n < 12; n++) {
    const t = Date.now(), p = Sud.make(level, random(n + 1)), o = {}; A.equal(Sud.solve(p.puzzle, 2, null, o), 1); A.deepEqual(o.grid, p.answer); A.equal(Sud.clashes(p.answer).length, 0); A.ok(p.puzzle.filter(Boolean).length >= Sud.LEVELS[level]); A.ok(Date.now() - t < 3000);
    if (level !== 'expert') { const g = p.puzzle.slice(); let s; while ((s = Sud.step(g))) { A.equal(s.v, p.answer[s.i]); g[s.i] = s.v; } A.ok(g.every(Boolean)); } }
});
test('Nonogram: clues, certain cells, and made pictures solve to themselves', () => {
  const heart = ['.#.#.', '#####', '#####', '.###.', '..#..'], c = Non.clues(heart); A.deepEqual(c.rows, [[1, 1], [5], [5], [3], [1]]);
  A.deepEqual(Non.line([4], [0, 0, 0, 0, 0]), [0, 1, 1, 1, 0]); A.equal(Non.line([3], [1, 2, 0, 0, 0]), null); A.deepEqual(Non.line([], [0, 0]), [2, 2]);
  for (const size of [5, 10, 15]) for (let n = 0; n < 15; n++) { const pic = Non.make(size, random(n)), k = Non.clues(pic), s = Non.solve(k); A.ok(s.done); A.deepEqual(s.grid.map(r => r.map(v => v === 1 ? '#' : '.').join('')), pic); A.ok(Non.solved(k, s.grid));
    const g = pic.map(r => [...r].map(() => 0)); let h; while ((h = Non.hint(k, g))) g[h.y][h.x] = h.v; A.ok(Non.solved(k, g)); }
});
test('Nonogram: the line solver agrees with trying everything', () => {
  const r = random(5); for (let n = 0; n < 400; n++) { const len = 8, truth = [...Array(len)].map(() => r() < .5), clue = Non.clues([truth.map(v => v ? '#' : '.').join('')]).rows[0], known = truth.map(v => r() < .3 ? (v ? 1 : 2) : 0);
    const all = []; for (let m = 0; m < 256; m++) { const a = [...Array(len).keys()].map(i => m >> i & 1 ? 1 : 2); if (a.every((v, i) => !known[i] || known[i] === v) && Non.lineDone(clue, a)) all.push(a); }
    A.deepEqual(Non.line(clue, known), known.map((_, i) => all.every(a => a[i] === all[0][i]) ? all[0][i] : 0)); }
});
test('Minesweeper: the first tap is open space, and no board needs a guess', () => {
  for (const level of Object.keys(Mines.LEVELS)) for (let n = 0; n < 12; n++) { const r = random(n + 1); let s = Mines.blank(level); const first = (r() * s.w * s.h) | 0, t = Date.now(); s = Mines.open(s, first, r); const took = Date.now() - t; A.equal(s.count[first], 0); A.equal(s.mines.filter(Boolean).length, s.n); A.ok(took < 3000, level + ' took ' + took);
    while (!s.won) { const f = Mines.reason(s).safe; A.ok(f.length, level + ' needs a guess'); for (const i of f) s = Mines.open(s, i); A.equal(s.hit, -1); } }
});
test('Minesweeper: flags block taps, a number opens its neighbours, a mine ends it', () => {
  let s = Mines.open(Mines.blank('easy'), 40, random(3)); const m = s.mines.indexOf(true); s = Mines.mark(s, m); A.equal(Mines.open(s, m), s); A.equal(Mines.open(Mines.mark(s, m), m).hit, m);
  const i = s.open.findIndex((o, j) => o && s.count[j] === 1 && s.near[j].filter(k => !s.open[k]).length > 1); let t = { ...s, flag: s.mines.slice() }; t = Mines.around(t, i); A.ok(s.near[i].every(k => t.open[k] || t.mines[k]));
});
