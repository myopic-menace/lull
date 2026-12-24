const T = require('node:test'), A = require('node:assert'), path = require('path');
const Blocks = require(path.join(__dirname, '../assets/web/js/rules/blocks.js')), { random } = require(path.join(__dirname, '../assets/web/js/rules/solitaire.js'));
const setup = (g, rows, keep = true) => { g.grid = g.grid.map((r, y) => y >= Blocks.H - rows ? [...Array(9).fill('T'), ''] : r.map(() => '')); if (keep) g.grid[12][0] = 'T'; g.p = { k: 'I', r: 1, x: 7, y: 2 }; };

T('rows cleared together send rubble, and cancel what is coming first', () => {
  for (const [n, send] of [[1, 0], [2, 1], [3, 2], [4, 4]]) { const g = Blocks.versus(random(1), 'easy'); setup(g, n); g.drop(); A.equal(g.out, send); A.equal(g.sent, send); }
  const g = Blocks.versus(random(1), 'easy'); g.incoming = 3; setup(g, 4); g.drop(); A.equal(g.incoming, 0); A.equal(g.out, 1);
  const h = Blocks.versus(random(1), 'easy'); h.incoming = 3; setup(h, 2); h.drop(); A.equal(h.incoming, 2); A.equal(h.out, 0); A.ok(!h.grid.flat().includes('G'), 'clearing holds the rest back');
});
T('rubble comes in from below with one hole, and ends a game with no room', () => {
  const g = Blocks.versus(random(2), 'easy'); g.incoming = 11; g.drop(); const r = g.grid.filter(a => a.includes('G')); A.equal(r.length, 8); A.equal(g.incoming, 3); A.ok(r.every(a => a.filter(Boolean).length === 9)); A.equal(new Set(r.map(a => a.indexOf(''))).size, 1); A.ok(!g.over);
  g.grid[5][3] = 'T'; g.incoming = 8; g.p = { k: 'O', r: 0, x: 8, y: 6 }; g.drop(); A.ok(g.over);
});
T('Bolt goes on where a saved game left him, with every other mode untouched', () => {
  const r = random(4), g = Blocks.versus(r, 'hard'); for (let i = 0; i < 300; i++) Blocks.play(g.foe, .05, r); const s = JSON.parse(JSON.stringify(g)), b = Blocks.game(r, s);
  A.deepEqual(b.foe.grid, g.foe.grid); A.equal(b.foe.bot.level, 'hard'); A.ok(b.foe.grid.flat().some(Boolean)); for (let i = 0; i < 100; i++) Blocks.play(b.foe, .05, r); A.notDeepEqual(b.foe.grid, g.foe.grid);
  const c = Blocks.game(random(1)); A.equal(c.foe, null); c.incoming = 0; c.drop(); A.equal(c.out, 0);
});
T('each Bolt is better than the one before, and a game always ends', () => {
  const names = Object.keys(Blocks.BOLT); let was = 1;
  for (const l of names) { let won = 0; for (let i = 0; i < 12; i++) { const r = random(i * 7 + 1), g = Blocks.versus(r, l); g.bot = { every: 1.6, slip: .12, wait: 0, plan: null }; let t = 0; while (!g.over && !g.foe.over) { t += .1; A.ok(t < 600); Blocks.play(g, .1, r); Blocks.play(g.foe, .1, r); g.foe.incoming += g.out; g.out = 0; g.incoming += g.foe.out; g.foe.out = 0; } if (g.foe.over) won++; } A.ok(won / 12 <= was + .1, l); was = won / 12; }
  A.ok(was < .3);
});
T('keeping up with you settles, and stays within reach', () => {
  let e = 2.4; for (let i = 0; i < 50; i++) e = Blocks.learn(e, true); A.equal(e, .65); for (let i = 0; i < 50; i++) e = Blocks.learn(e, false); A.equal(e, 4.5);
  const g = Blocks.versus(random(1), 'match', 1.5); A.equal(g.foe.bot.every, 1.5); A.ok(g.foe.bot.slip > 0 && g.foe.bot.slip < .35);
});
