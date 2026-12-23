const test = require('node:test'), A = require('node:assert'), { LIST, tint, filled } = require('../assets/web/js/pictures.js'), Non = require('../assets/web/js/rules/nonogram.js');
test('Every nonogram picture is the right shape and can be solved without guessing', () => {
  A.equal(new Set(LIST.map(p => p.name)).size, LIST.length);
  const bad = LIST.filter(p => p.art.length !== p.size || p.art.some(r => r.length !== p.size || [...r].some(c => c !== '.' && !tint(c))) || !Non.solve(Non.clues(p.art.map(r => [...r].map(c => filled(c) ? '#' : '.').join('')))).done).map(p => p.name);
  A.deepEqual(bad, []);
});
