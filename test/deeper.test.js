// The kinds of Solitaire, the modes, the hints that explain themselves, and today's puzzles.
const test = require('node:test'), A = require('node:assert'), J = p => require('../assets/web/js/' + p), { random } = J('rules/solitaire.js');
const Sol = J('rules/solitaire.js'), Free = J('rules/freecell.js'), Spi = J('rules/spider.js'), Sud = J('rules/sudoku.js'), Mines = J('rules/mines.js'), Non = J('rules/nonogram.js'), Rat = J('rules/ratslap.js'), Blocks = J('rules/blocks.js'), Twos = J('rules/twos.js'), Day = J('daily.js');

test('FreeCell: the numbered deals are the well-known ones', () => {
  A.equal(Free.deal(1).t.map(p => 'A23456789TJQK'[Free.rank(p[0])] + 'SHCD'[Free.suit(p[0])]).join(' '), 'JD 2D 9H JC 5D 7H 7C 5H'); A.equal(new Set(Free.deal(1).t.flat()).size, 52);
});
test('FreeCell: hints win, and every card stays on the table', () => {
  let won = 0; for (let n = 1; n <= 40; n++) { let s = Free.deal(n * 71); for (let i = 0; i < 400 && !Free.won(s); i++) { const h = Free.canFinish(s) ? Free.finishMove(s) : Free.hint(s, 20000); if (!h || h.lost) break; const o = Free.move(s, h.from, h.n, h.to); A.ok(o, 'a hint must be allowed'); s = o; A.equal(new Set([...s.t, ...s.c, ...s.f].flat()).size, 52); } if (Free.won(s)) won++; }
  A.ok(won >= 37, won + ' of 40');
});
test('Spider: cards are never lost, and every saved deal has 104', () => {
  for (const suits of [1, 2, 4]) for (let n = 1; n < 12; n++) {
    let s = Spi.deal(n, suits, random); const r = random(n); for (let i = 0; i < 250; i++) { const m = Spi.moves(s), o = m.length && r() < .8 ? m[(r() * m.length) | 0] : 0; const next = o ? Spi.move(s, o.from, o.n, o.to) : Spi.draw(s); if (!next) continue; s = next; A.equal(new Set([...s.t, ...s.f, s.s].flat()).size, 104); s.t.forEach((p, j) => A.ok(s.down[j] <= Math.max(0, p.length - 1) || !p.length)); }
  }
});
test('Klondike: hints follow a line that wins', () => {
  let won = 0; const DEALS = require('vm').runInNewContext(require('fs').readFileSync(require('path').join(__dirname, '../assets/web/js/deals.js'), 'utf8') + ';DEALS');
  let seed = 0; for (let k = 0; k < 15; k++) { seed += parseInt(DEALS[1][k], 36); let s = Sol.deal(seed, 1); for (let i = 0; i < 500 && !Sol.canFinish(s); i++) { const h = Sol.path(s, 150) || Sol.hint(s); if (!h) break; s = h.draw ? Sol.draw(s) : Sol.move(s, h.from, h.n, h.to); A.ok(s); } if (Sol.canFinish(s)) won++; }
  A.ok(won >= 14, won + ' of 15');
});
test('Sudoku: every explained step is right, and expert never needs a guess', () => {
  for (const [level, n] of [['easy', 5], ['hard', 5], ['expert', 15]]) for (let k = 1; k <= n; k++) {
    const p = Sud.make(level, random(k * 7)), g = p.puzzle.slice(); let x; A.equal(Sud.solve(p.puzzle), 1);
    while ((x = Sud.explain(g))) { A.equal(x.v, p.answer[x.i], level); if (level !== 'expert') A.equal(x.why.length, 0); for (const w of x.why) for (const [i, m] of w.out) A.ok(!(m >> p.answer[i] & 1), w.how + ' crossed out the answer'); g[x.i] = x.v; }
    A.ok(g.every(Boolean)); if (level === 'expert') A.ok(p.tier > 1);
  }
});
test('Minesweeper: the numbers a hint points at really show it', () => {
  for (let k = 1; k <= 12; k++) { let s = Mines.open(Mines.blank('medium'), 75, random(k)); for (let i = 0; i < 200 && !s.won; i++) { const f = Mines.reason(s); f.mine.forEach(j => A.ok(s.mines[j])); f.safe.forEach(j => A.ok(!s.mines[j])); [...f.mine, ...f.safe].forEach(j => { A.ok(f.from[j].length); f.from[j].forEach(q => A.ok(s.open[q])); }); const j = f.safe.find(j => !s.open[j]); A.ok(j !== undefined); s = Mines.open(s, j, Math.random); } A.ok(s.won); }
});
test('Nonogram: clues dim only when they are sure', () => {
  A.deepEqual(Non.doneClues([1, 2], [1, 2, 0, 0, 0]), [true, false]); A.deepEqual(Non.doneClues([1, 2], [0, 0, 2, 1, 1]), [false, true]); A.deepEqual(Non.doneClues([2, 1], [1, 0, 0, 0, 0]), [false, false]); A.deepEqual(Non.doneClues([1, 1], [1, 0, 1, 0, 0]), [true, true]);
  for (let k = 0; k < 20; k++) { const p = Non.make(10, random(k)), c = Non.clues(p); A.ok(Non.solve(c).done); A.ok([...c.rows, ...c.cols].every(l => l.length)); }
});
test('Rat Slap: the extra slaps only count when they are switched on', () => {
  const s = (pile, extra) => ({ hands: [[1], [2]], pile, burnt: 0, winner: -1, extra }), why = (p, e) => Rat.slappable(s(p, e));
  A.equal(why([3, 5]), ''); A.equal(why([3, 5], { ten: true }), 'ten'); A.equal(why([0, 8], { ten: true }), 'ten'); A.equal(why([10, 24], { ten: true }), ''); A.equal(why([11, 25]), ''); A.equal(why([11, 25], { marry: true }), 'marriage'); A.equal(why([4, 6, 8, 17], { ends: true }), 'top and bottom'); A.equal(why([4, 6, 8, 17]), '');
});
test('Falling Blocks: forty lines ends, calm never does, and four at once pays more the second time', () => {
  const four = g => { for (let y = 18; y < 22; y++) g.grid[y] = [...Array(9).fill('T'), '']; g.grid[17][0] = 'T'; g.p = { k: 'I', r: 1, x: 7, y: 5 }; const s = g.score; g.drop(); return g.score - s; };
  const g = Blocks.game(random(1), null, { mode: 'sprint' }); let n = 0; while (!g.over) { four(g); n++; } A.equal(n, 10); A.ok(g.won);
  const c = Blocks.game(random(1)); const a = four(c), b = four(c); A.ok(b > a * 1.3, a + ' ' + b);
  const q = Blocks.game(random(3), null, { mode: 'calm' }); for (let i = 0; i < 400; i++) q.drop(); A.ok(!q.over); A.equal(q.level, 1);
  A.equal(Blocks.game(random(1), null, { start: 8 }).level, 8); const old = Blocks.game(random(1)), o = JSON.parse(JSON.stringify(old)); for (const k of ['mode', 'start', 'time', 'combo', 'four', 'note', 'won']) delete o[k]; A.equal(Blocks.game(random(1), o).mode, 'classic'); // a game from before there were modes
});
test('2048: other board sizes play to the end', () => {
  for (const n of [3, 5]) { const r = random(n); let s = Twos.start(r, n); for (let i = 0; i < 20000 && !Twos.stuck(s); i++) { const o = Twos.slide(s, ['left', 'up', 'right', 'down'][(r() * 4) | 0]); if (o) { delete o.gone; s = Twos.add(o, r); } } A.ok(Twos.stuck(s)); A.equal(s.tiles.length, n * n); }
});
test('Days in a row', () => {
  const d = (...l) => Object.fromEntries(l.map(x => [x, { sol: 1 }])); A.deepEqual(Day.dailyRow(d(5, 6, 7), 7), { now: 3, best: 3, days: 3 }); A.equal(Day.dailyRow(d(5, 6), 7).now, 2); A.equal(Day.dailyRow(d(5), 7).now, 0); A.equal(Day.dailyRow(d(1, 2, 3, 9), 9).best, 3); A.deepEqual(Day.dailyRow({ 4: {} }, 4), { now: 0, best: 0, days: 0 });
});
test('Klondike: every winnable deal has a level', () => {
  const js = f => require('fs').readFileSync(require('path').join(__dirname, '../assets/web/js', f), 'utf8'), [D, L] = require('vm').runInNewContext(js('deals.js') + js('deal-levels.js') + ';[DEALS, DEAL_LEVELS]');
  for (const d of [1, 3]) { A.equal(D[d].length, L[d].length); for (const l of '123') A.equal([...L[d]].filter(c => c === l).length, D[d].length / 3); }
});
