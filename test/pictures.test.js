const test = require('node:test'), A = require('node:assert'), { LIST, PIECES, tint, filled } = require('../assets/web/js/pictures.js'), Non = require('../assets/web/js/rules/nonogram.js');
test('Every nonogram picture is the right shape and can be solved without guessing', () => {
  A.equal(new Set(LIST.map(p => p.name)).size, LIST.length);
  const bad = LIST.filter(p => p.art.length !== p.size || p.art.some(r => r.length !== p.size || [...r].some(c => c !== '.' && !tint(c))) || !Non.solve(Non.clues(p.art.map(r => [...r].map(c => filled(c) ? '#' : '.').join('')))).done).map(p => p.name);
  A.deepEqual(bad, []);
});
test('Every mural piece can be solved without guessing, and stays as it was released', () => {
  A.equal(PIECES.length, 96); A.equal(new Set(PIECES.map(p => p.key)).size, 96);
  for (const p of PIECES) { A.ok(p.art.length === 10 && p.art.every(r => r.length === 10 && [...r].every(c => /^#[0-9A-F]{6}$/.test(tint(c, p.pal)))), p.key); const c = Non.clues(p.art.map(r => [...r].map(c => filled(c) ? '#' : '.').join(''))); A.ok(Non.solve(c).done, p.key); A.ok([...c.rows, ...c.cols].every(l => l.length), p.key + ' has an empty line'); }
  const hash = l => require('node:crypto').createHash('sha1').update(JSON.stringify(l.map(p => [p.key, p.art]))).digest('hex');
  A.equal(hash(PIECES.slice(0, 72)), '93b0d4779d97350a3eabc42d2d9dc6c50eb6f915'); // out since 0.9
  A.equal(hash(PIECES.slice(72)), 'ce69dfcea807be202c6f56bc85f8f39f019fe5c5'); // out since 0.15
});
