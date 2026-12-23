// Bugs found in the audit of December 2026.
const test = require('node:test'), A = require('node:assert'), fs = require('fs'), J = p => require('../assets/web/js/' + p);
const Sol = J('rules/solitaire.js'), Spider = J('rules/spider.js'), Rat = J('rules/ratslap.js'), Blocks = J('rules/blocks.js');
const DEALS = new Function(fs.readFileSync(__dirname + '/../assets/web/js/deals.js', 'utf8') + ';return DEALS')();

test('Spider: with fewer than ten cards on the table the deck can still be dealt', () => {
  const all = [...Array(104).keys()], s = { ...Spider.deal(1, 1, Sol.random), t: [[1], [3], [5], [7], [9], [], [], [], [], []], down: Array(10).fill(0), s: all.slice(20, 40) };
  A.ok(Spider.canDraw(s)); const o = Spider.draw(s); A.equal(o.s.length, 10); A.deepEqual(o.t.map(p => p.length), [2, 2, 2, 2, 2, 1, 1, 1, 1, 1]);
  A.ok(!Spider.canDraw({ ...s, t: [[1, 3, 5, 7, 9, 11], [14], [16], [18], [20], [], [], [], [], []] })); // enough to go round: the old rule
});
test('Spider: following the hints never goes round in circles', () => {
  for (const suits of [1, 2, 4]) for (let n = 1; n <= 40; n++) {
    let s = Spider.deal(n, suits, Sol.random); const seen = new Set();
    for (let h; !Spider.won(s) && (h = Spider.hint(s));) { const k = JSON.stringify([s.t, s.down, s.s.length]); A.ok(!seen.has(k), `deal ${n}, ${suits} suits`); seen.add(k); s = h.draw ? Spider.draw(s) : Spider.move(s, h.from, h.n, h.to); A.ok(s); }
  }
});
test('Klondike: a way to win can be followed to its end', () => {
  let seed = 0, found = 0;
  for (let k = 0; k < 12; k++) { seed += parseInt(DEALS[3][k], 36); let s = Sol.deal(seed, 3); const l = Sol.way(s, 60); if (!l) continue; found++; for (const m of l) { s = m.draw ? Sol.draw(s) : Sol.move(s, m.from, m.n, m.to); A.ok(s); } A.ok(Sol.canFinish(s) || Sol.won(s)); }
  A.ok(found > 5);
});
test('Rat Slap: a wrong slap with the very last card ends the game', () => {
  const s = { ...Rat.deal(Math.random), hands: [[1], []], pile: [2, 4, 6, 8], turn: 0 }, o = Rat.slap(s, 0);
  A.equal(o.due, 1); A.equal(Rat.collect(o).winner, 1);
});
test('Falling Blocks: a swap that has no room ends the game', () => {
  const g = Blocks.game(Sol.random(1)); g.p = { k: 'I', r: 1, x: -2, y: 0 }; g.held = 'T'; for (const y of [1, 2, 3]) g.grid[y][5] = 'J';
  A.ok(g.hold()); A.ok(g.over); A.equal(g.tick(1, false), null); // so the screen has to end it: see job "audit" in ui.cjs
});
