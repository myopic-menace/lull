// The goals of the five-minute games, and the quick goal of the day.
const test = require('node:test'), assert = require('node:assert'), { GOALS, GOAL_TOP, QUICK, goalAt, goalStep, quickOf } = require('../assets/web/js/goals.js');
test('adding up and only the best', () => {
  assert.equal(goalStep('rows', 7, { rows: 4 }), 11); assert.equal(goalStep('rows', 7, { combo: 4 }), 7);
  assert.equal(goalStep('combo', 3, { combo: 2 }), 3); assert.equal(goalStep('combo', 3, { combo: 5 }), 5);
});
test('goals never run out, and the second round is larger where it can be', () => {
  for (const g of Object.keys(GOALS)) for (let i = 0; i < 60; i++) { const [k, n] = goalAt(g, i), [k2, n2] = goalAt(g, i + GOALS[g].length); assert.ok(n >= 1 && Number.isInteger(n)); assert.equal(k, k2); assert.ok(n2 >= n); }
  for (let i = 0; i < 400; i++) { const [k, n] = goalAt('twos', i); if (k === 'join') assert.ok(n <= 4); }
});
test('a quick goal every day: each game in turn, and every goal gets its day', () => {
  const seen = new Set(); for (let d = 20800; d < 20800 + 5 * 210; d++) { const q = quickOf(d); assert.notEqual(q.game, quickOf(d + 1).game); assert.deepEqual(q, quickOf(d)); seen.add([q.game, q.kind, q.n].join()); }
  assert.equal(seen.size, QUICK.reduce((a, [, l]) => a + l.length, 0)); assert.ok(GOAL_TOP.has('gates'));
});
