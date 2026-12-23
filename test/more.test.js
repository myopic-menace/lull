// Yukon and Golf, the kinds of Sudoku, nonogram hints, and what must never change: the puzzles of the days gone by.
const test = require('node:test'), A = require('node:assert'), J = p => require('../assets/web/js/' + p), { random } = J('rules/solitaire.js');
const Golf = J('rules/golf.js'), Yukon = J('rules/yukon.js'), Sud = J('rules/sudoku.js'), Non = J('rules/nonogram.js'), Mines = J('rules/mines.js'), Rat = J('rules/ratslap.js'), Blocks = J('rules/blocks.js'), Day = J('daily.js'), DEALS = J('more-deals.js');
const seeds = l => { let n = 0; return l.map(x => n += parseInt(x, 36)); };

test('Today’s puzzles are the same ones as when they came out', () => {
  const h = require('crypto').createHash('sha1'), r = (d, g) => random(d * 16 + ['sol', 'nono', 'sudoku', 'mines'].indexOf(g));
  for (let d = 20788; d < 20816; d++) { h.update(Non.make(Day.dailySize(d), r(d, 'nono')).join()); const p = Sud.make(Day.dailyLevel(d), r(d, 'sudoku')); h.update(p.puzzle.join('') + p.answer.join('')); h.update(Mines.open(Mines.blank('medium'), 75, r(d, 'mines')).mines.map(Number).join('')); }
  A.equal(h.digest('hex'), '1836a3829f9eac43379d7203f98070c7998e51b2');
});
test('Golf and Yukon: the saved deals can be won, and no card is lost on the way', () => {
  for (const [S, l, cards] of [[Golf, DEALS.golf, s => [...s.t, s.s, s.w]], [Yukon, DEALS.yukon, s => [...s.t, ...s.f]]]) {
    const all = seeds(l); A.equal(all.length, 2000); A.ok(all.every((n, i) => !i || n > all[i - 1]));
    for (let k = 0; k < 2000; k += 100) { let s = S.deal(all[k], random); A.equal(new Set(cards(s).flat()).size, 52); for (const m of S.solve(s, S === Golf ? 12000 : 30)) { s = m.draw ? S.draw(s) : S.move(s, m.from, m.n, m.to); A.ok(s); A.equal(new Set(cards(s).flat()).size, 52); }
      if (S === Yukon) while (!S.won(s)) { const m = S.finishMove(s); s = S.move(s, m.from, m.n, m.to); } A.ok(S.won(s)); }
  }
});
test('Yukon: random play keeps the hidden cards right', () => {
  for (let k = 1; k < 30; k++) { let s = Yukon.deal(k, random); const r = random(k); for (let i = 0; i < 120; i++) { const l = Yukon.moves(s); if (!l.length) break; const m = l[(r() * l.length) | 0]; s = Yukon.move(s, m.from, m.n, m.to); A.ok(s); s.t.forEach((p, j) => A.ok(s.down[j] <= Math.max(0, p.length - 1))); } }
});
test('Golf: neighbours only, and an ace and a king don’t join', () => {
  const s = (a, b) => ({ t: [[a], [], [], [], [], [], []], s: [], w: [b], f: [], chain: 0, moves: 0 }); A.ok(Golf.move(s(3, 17), 't0', 1, 'w')); A.equal(Golf.move(s(0, 12), 't0', 1, 'w'), null); A.equal(Golf.solve(s(0, 12)), false); A.ok(Golf.won(Golf.move(s(3, 17), 't0', 1, 'w')));
});
for (const kind of ['diagonal', 'sums']) for (const [level, n] of [['easy', 4], ['medium', 4], ['hard', 4], ['expert', 2]]) test(`Sudoku ${kind}, ${level}: one answer, reached by thinking, and every hint is right`, () => {
  for (let k = 1; k <= n; k++) {
    const p = Sud.make(level, random(k * 31), kind), R = Sud.of(p), g = p.puzzle.slice(); A.equal(p.kind, kind); A.deepEqual(R.clashes(p.answer), []); if (kind === 'diagonal') A.equal(R.solve(p.puzzle), 1);
    for (const c of p.cages || []) { A.equal(c.c.reduce((a, i) => a + p.answer[i], 0), c.n); A.equal(new Set(c.c.map(i => p.answer[i])).size, c.c.length); } if (p.cages) A.equal(p.cages.flatMap(c => c.c).length, 81);
    R.notes(g).forEach((l, i) => A.ok(g[i] || l.includes(p.answer[i])));
    let x; while ((x = R.explain(g))) { A.equal(x.v, p.answer[x.i]); for (const w of x.why) for (const [i, m] of w.out) A.ok(!(m >> p.answer[i] & 1), w.how); g[x.i] = x.v; } A.ok(g.every(Boolean));
  }
});
test('Sudoku: a saved puzzle finds its own rules again', () => {
  const p = JSON.parse(JSON.stringify(Sud.make('easy', random(5), 'sums'))), R = Sud.of(p); A.equal(R.kind, 'sums'); A.equal(Sud.of(p), R); A.equal(Sud.of({}).kind, 'classic'); const g = p.answer.slice(), c = p.cages[0].c; g[c[0]] = 0; A.deepEqual(R.clashes(g), []);
});
test('Nonogram: every hint is true and names a line that shows it, all the way to the end', () => {
  for (const size of [5, 10, 15]) for (let k = 1; k < 8; k++) {
    const art = Non.make(size, random(k * 5)), c = Non.clues(art), g = art.map(r => [...r].map(() => 0)); let h, n = 0;
    while ((h = Non.reason(c, g))) { A.ok(n++ < 400 && h.cells.length); for (const [x, y] of h.cells) { A.equal(h.kind === 'row' ? y : x, h.at); A.equal(g[y][x], 0); A.equal(h.v, art[y][x] === '#' ? 1 : 2, h.how); g[y][x] = h.v; } } A.ok(Non.solved(c, g));
  }
});
test('Rat Slap: Bolt settles at your own speed', () => {
  for (const mine of [350, 600, 1100]) { const r = random(mine); let pace = 900, won = 0; for (let i = 0; i < 600; i++) { const ms = mine * (.8 + r() * .4), t = Rat.reaction('match', r, pace) * 1000, me = !t || ms < t; if (i > 100 && me) won++; pace = Rat.learn(pace, me, me ? ms : 0); } const share = won / 500; A.ok(share > .3 && share < .75, mine + ' ' + share); }
});
test('Falling Blocks: Dig out ends when the rubble is gone, Two minutes when the time is', () => {
  const g = Blocks.game(random(4), null, { mode: 'dig' }); A.equal(g.rubble(), Blocks.DIG); for (const r of g.grid.slice(-Blocks.DIG)) A.equal(r.filter(c => !c).length, 1); for (let y = 13; y < 22; y++) A.notEqual(g.grid[y].indexOf(''), g.grid[y - 1].indexOf(''));
  const back = Blocks.game(random(4), JSON.parse(JSON.stringify(g))); A.equal(back.mode, 'dig'); A.equal(back.rubble(), 10); g.drop(); A.ok(!g.over); g.grid = g.grid.map(r => r.map(c => c === 'G' ? '' : c)); g.drop(); A.ok(g.over && g.won);
  const q = Blocks.game(random(4), null, { mode: 'rush' }); for (let i = 0; i < 60 * 119; i++) { q.tick(1 / 60); if (q.over) break; if (q.grid[8].some(Boolean)) q.grid = q.grid.map(r => r.map(() => '')); } A.ok(!q.over); for (let i = 0; i < 70; i++) q.tick(1 / 60); A.ok(q.over && q.won); A.equal(q.time, 120);
});
