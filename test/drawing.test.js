const T = require('node:test'), A = require('node:assert'), Non = require('../assets/web/js/rules/nonogram.js'), { random } = require('../assets/web/js/rules/solitaire.js');
T('a drawing that can be read two ways is found, and nearly always fixed with few squares', () => {
  A.equal(Non.unsure(['#.', '.#']).length, 4); A.deepEqual(Non.unsure(['##', '##']), []); let fixed = 0, all = 0, slow = 0;
  for (const n of [5, 10, 15]) for (let i = 0; i < 25; i++) {
    const r = random(i * 31 + n), g = Array.from({ length: n }, () => Array(n).fill('.')); for (let k = 0; k < n / 2; k++) { let x = r() * n | 0, y = r() * n | 0; for (let j = 0; j < n; j++) { g[y][x] = '#'; if (r() < .5) x = Math.min(n - 1, Math.max(0, x + (r() < .5 ? 1 : -1))); else y = Math.min(n - 1, Math.max(0, y + (r() < .5 ? 1 : -1))); } }
    const pic = g.map(r => r.join('')); if (!Non.unsure(pic).length) continue; all++; const t = Date.now(), l = Non.mend(pic); slow = Math.max(slow, Date.now() - t); if (!l) continue; fixed++; for (const [x, y] of l) g[y][x] = g[y][x] === '#' ? '.' : '#'; A.ok(Non.solve(Non.clues(g.map(r => r.join('')))).done); A.ok(l.length <= n + 1);
  }
  console.log(`${fixed} of ${all} fixed, slowest ${slow} ms`); A.ok(all > 10 && fixed / all > .8 && slow < 4000);
});
