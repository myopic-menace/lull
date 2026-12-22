const test = require('node:test'), A = require('node:assert'), fs = require('fs'), path = require('path'), S = require('../assets/web/js/rules/solitaire.js');
const DEALS = new Function(fs.readFileSync(path.join(__dirname, '../assets/web/js/deals.js'), 'utf8') + 'return DEALS')();
test('deals promised to be winnable are won with real moves', () => { // a sample of each list
  for (const draw of [1, 3]) {
    let seed = 0; const seeds = [...DEALS[draw]].map(c => seed += parseInt(c, 36)); A.equal(new Set(seeds).size, 3000);
    for (const n of seeds.filter((_, i) => i % 100 === 0)) A.ok(win(n, draw), `deal ${n}, draw ${draw}`);
  }
});
function win(seed, draw) { // try the hints, then the hints with some chance thrown in
  const r = S.random(seed);
  for (let k = 0; k < 600; k++) {
    let s = S.deal(seed, draw), idle = 0;
    for (let i = 0; i < 400 && s && idle < 50; i++) {
      if (S.canFinish(s)) { let m; while ((m = S.finishMove(s))) s = S.move(s, m.from, m.n, m.to); return S.won(s); }
      const m = S.useful(s).map(x => ({ ...x, v: x.v + (k ? (r() - .5) * 60 : 0) })).sort((a, b) => b.v - a.v)[0];
      if (m && !(k && r() < .12)) { s = S.move(s, m.from, m.n, m.to); idle = 0; } else { s = S.draw(s); idle++; }
    }
  }
  return false;
}
