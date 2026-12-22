const test = require('node:test'), assert = require('node:assert'), S = require('../assets/web/js/rules/solitaire.js');
const all = s => [...s.s, ...s.w, ...s.f.flat(), ...s.t.flat()].sort((a, b) => a - b);
const DECK = [...Array(52).keys()];
const empty = () => ({ seed: 0, draw: 1, s: [], w: [], f: [[], [], [], []], t: [[], [], [], [], [], [], []], down: [0, 0, 0, 0, 0, 0, 0], score: 0, moves: 0 });

test('deal has every card once and the right shape', () => {
  const s = S.deal(7, 1);
  assert.deepEqual(all(s), DECK);
  assert.deepEqual(s.t.map(p => p.length), [1, 2, 3, 4, 5, 6, 7]);
  assert.deepEqual(s.down, [0, 1, 2, 3, 4, 5, 6]);
  assert.equal(s.s.length, 24);
  assert.deepEqual(S.deal(7, 1), s);
  assert.notDeepEqual(S.deal(8, 1).t, s.t);
});
test('draw three, and the waste goes back in the same order', () => {
  let s = S.deal(3, 3); const before = s.s.slice();
  s = S.draw(s); assert.equal(s.w.length, 3);
  for (let i = 0; i < 7; i++) s = S.draw(s);
  assert.equal(s.s.length, 0);
  s = S.draw(s); assert.deepEqual(s.s, before); assert.equal(s.w.length, 0);
});
test('columns build down in alternating colours, only a king fills a gap', () => {
  const s = empty(); s.t[0] = [12]; s.t[1] = [13 + 11]; s.t[2] = [26 + 11]; s.t[3] = [13 + 12, 11];
  assert.ok(S.canMove(s, 't1', 1, 't0'));      // red queen on black king
  assert.ok(!S.canMove(s, 't2', 1, 't0'));     // black queen on black king
  assert.ok(!S.canMove(s, 't1', 1, 't5'));     // queen to a gap
  assert.ok(S.canMove(s, 't3', 2, 't5'));      // king and queen together to a gap
});
test('foundations start with an ace and follow suit', () => {
  const s = empty(); s.w = [0]; s.t[0] = [1]; s.t[1] = [14];
  assert.ok(!S.canMove(s, 't0', 1, 'f0'));
  const o = S.move(s, 'w', 1, 'f0');
  assert.ok(S.canMove(o, 't0', 1, 'f0')); assert.ok(!S.canMove(o, 't1', 1, 'f0'));
  assert.equal(o.score, 10); assert.equal(s.w.length, 1, 'old state is untouched');
});
test('hidden cards cannot be lifted, and one turns over when uncovered', () => {
  const s = empty(); s.t[0] = [5, 24]; s.down[0] = 1; s.t[1] = [12];
  assert.ok(!S.canLift(s, 't0', 2));
  const o = S.move(s, 't0', 1, 't1'); assert.equal(o.down[0], 0); assert.equal(o.score, 5);
});
test('thousands of hint-led games never lose a card or make an illegal move', () => {
  let wins = 0;
  for (let seed = 1; seed <= 1500; seed++) {
    let s = S.deal(seed, 1);
    for (let i = 0; i < 400 && !S.won(s); i++) {
      const h = S.canFinish(s) ? null : S.hint(s);
      const o = h ? (h.draw ? S.draw(s) : S.move(s, h.from, h.n, h.to)) : (m => m && S.move(s, m.from, m.n, m.to))(S.finishMove(s));
      if (!o) break;
      s = o;
    }
    assert.deepEqual(all(s), DECK);
    s.t.forEach((p, i) => assert.ok(s.down[i] < p.length || !p.length));
    if (S.won(s)) wins++;
  }
  assert.ok(wins > 100, 'wins ' + wins); console.log('hint-only wins', wins, 'of 1500');
});
