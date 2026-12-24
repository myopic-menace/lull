// 0.19: the long road, Spider's hints, the end that plays itself, and what the reviewer found.
const T = require('node:test'), A = require('node:assert'), fs = require('node:fs'), path = require('node:path'), J = f => require('../assets/web/js/' + f), test = T.test;
const Sol = J('rules/solitaire.js'), Spider = J('rules/spider.js'), Blocks = J('rules/blocks.js'), Rat = J('rules/ratslap.js'), Sud = J('rules/sudoku.js'), Non = J('rules/nonogram.js'), Pictures = J('pictures.js'), ROAD = J('road.js');
const read = (f, name) => new Function(fs.readFileSync(path.join(__dirname, '../assets/web/js', f), 'utf8') + `;return ${name}`)();
const road = ROAD.ROAD || ROAD, play = (R, s, m) => m.draw ? R.draw(s) : R.move(s, m.from, m.n, m.to);

test('The road never changes: people have stars on it', () => {
  A.equal(road.length, 100); A.equal(require('node:crypto').createHash('sha1').update(JSON.stringify(road)).digest('hex'), '875e27d935de2c7319d52fb176dea09958ac69d5');
});
test('Spider: a search from the start and from the middle ends in a real win', () => {
  const deals = read('spider-deals.js', 'SPIDER_DEALS'); let won = 0;
  for (const [suits, wide] of [[1, 40], [2, 120]]) for (const n of deals[suits].slice(0, 6)) for (const away of [0, 12]) {
    let s = Spider.deal(n, suits, Sol.random); for (let i = 0; i < away; i++) { const h = Spider.hint(s); if (h) s = play(Spider, s, h); }
    const q = Spider.search(s, wide); let l; while ((l = q.step()) === undefined); if (!l) continue; for (const m of l) { s = play(Spider, s, m); A.ok(s); } A.ok(Spider.won(s)); won++;
  }
  A.ok(won >= 20, `${won} of 24`);
});
test('Spider: the lines kept for four suits all win', () => {
  const lines = read('spider-lines.js', 'SPIDER_LINES'), deals = read('spider-deals.js', 'SPIDER_DEALS')[4]; A.ok(Object.keys(lines).length >= 36);
  for (const [seed, l] of Object.entries(lines)) { A.ok(deals.includes(+seed)); let s = Spider.deal(+seed, 4, Sol.random); for (const m of l.match(/-|.../g)) { s = m === '-' ? Spider.draw(s) : Spider.move(s, 't' + m[0], m.charCodeAt(1) - 65, 't' + m[2]); A.ok(s, seed); } A.ok(Spider.won(s), seed); }
});
test('Klondike: with every card face up the rest is certain, and drawing three it is only offered when it is', () => {
  for (const draw of [1, 3]) { let seen = 0, sure = 0; for (let seed = 1; seen < 60; seed++) {
    let s = Sol.deal(seed, draw); for (const m of Sol.way(s, 20) || []) { if (!s.down.some(Boolean)) break; s = play(Sol, s, m); } if (s.down.some(Boolean) || Sol.won(s)) { A.equal(Sol.finishLine(s), null); continue; }
    seen++; const l = Sol.finishLine(s); if (!l) continue; sure++; for (const m of l) { s = play(Sol, s, m); A.ok(s); } A.ok(Sol.won(s));
  } A.ok(draw === 1 ? sure === 60 : sure > 40, `${sure} of 60, draw ${draw}`); }
});
test('Falling Blocks: a tap on Down is one row, however long the piece has waited', () => {
  const g = Blocks.game(Sol.random(3)); for (let i = 0; i < 40; i++) g.tick(1 / 60, false); const y = g.p.y; g.tick(1 / 60, true); A.ok(g.p.y - y <= 1); for (let i = 0; i < 12; i++) g.tick(1 / 60, true); A.ok(g.p.y - y >= 4 && g.p.y - y <= 7); // held, it still hurries
});
test('Rat Slap: Alice pushes the last card under the pile, and only where that can’t upset the rules', () => {
  const s = { hands: [[1], [2]], pile: [40, 5, 18, 9], burnt: 1, turn: 0, chances: 0, owner: -1, due: -1, winner: -1 }, o = Rat.nudge(s);
  A.deepEqual(o.pile, [9, 40, 5, 18]); A.equal(o.burnt, 2); A.equal(Rat.slappable(o), 'double'); A.equal(Rat.nudge({ ...s, chances: 2 }), null); A.equal(Rat.nudge({ ...s, due: 1 }), null); A.equal(Rat.nudge({ ...s, burnt: 2 }), null);
  for (const k of ['chip', 'ash', 'magnus', 'alice', 'margot']) A.equal(Rat.LEVELS[k].length, 3);
});
test('Sudoku: your own Hard asks for one step more, with one answer', () => {
  let deep = 0; for (let k = 0; k < 14; k++) { const p = Sud.make('hard', Sol.random(k * 77 + 1), k % 2 ? 'diagonal' : 'classic', true), R = Sud.of(p); A.equal(R.solve(p.puzzle, 2), 1); const t = R.grade(p.puzzle); A.ok(t === 1 || t === 2); if (t === 2) deep++; } A.ok(deep >= 12, `${deep} of 14`);
});
test('Nonogram: your own patterns aren’t mirrored, and need no guess', () => {
  let same = 0; for (const size of [5, 10, 15]) for (let k = 0; k < 25; k++) { const p = Non.free(size, Sol.random(k * 13 + size)); A.ok(Non.solve(Non.clues(p)).done); A.ok(p.length === size && p.every(r => r.length === size)); if (p.every(r => r === [...r].reverse().join(''))) same++; } A.ok(same < 3);
});
test('Nonogram: the pictures marked hard are the hard ones', () => {
  const hard = read('nonogram.js', '[...NONO_HARD]'), L = Pictures.LIST || Pictures.Pictures.LIST;
  A.deepEqual([...hard].sort(), L.filter(p => p.size > 5 && Non.solve(Non.clues(p.art.map(r => r.replace(/[A-Z]/g, '.').replace(/[^.]/g, '#')))).rounds > 4).map(p => p.name).sort());
});
