// How hard each winnable deal is: forty plays that lean on the obvious moves with some luck, and how many of them win.
// The easiest third is 1, the middle 2, the hardest 3. node tools/rate-deals.js   writes js/deal-levels.js
const S = require('../assets/web/js/rules/solitaire.js'), fs = require('fs'), path = require('path'), at = f => path.join(__dirname, '../assets/web/js', f);
const DEALS = require('vm').runInNewContext(fs.readFileSync(at('deals.js'), 'utf8') + ';DEALS'), out = {};
function play(s, r) {
  let idle = 0; for (let i = 0; i < 400; i++) {
    if (S.canFinish(s)) return 1; const m = S.useful(s).map(x => ({ ...x, v: x.v + (r() - .5) * 60 })).sort((a, b) => b.v - a.v)[0];
    if (m && r() >= .12) { s = S.move(s, m.from, m.n, m.to); idle = 0; } else { s = S.draw(s); if (!s || ++idle > 50) return 0; }
  } return 0;
}
for (const draw of [1, 3]) {
  let seed = 0; const wins = [...DEALS[draw]].map(c => { seed += parseInt(c, 36); const r = S.random(seed * 13 + draw), s = S.deal(seed, draw); let n = 0; for (let k = 0; k < 40; k++) n += play(s, r); return n; });
  const order = wins.map((n, i) => [n, i]).sort((a, b) => b[0] - a[0] || a[1] - b[1]), l = []; order.forEach(([, i], k) => { l[i] = 1 + Math.floor(k * 3 / order.length); }); out[draw] = l.join('');
  const mean = t => (wins.filter((_, i) => l[i] === t).reduce((a, b) => a + b, 0) / l.filter(x => x === t).length / .4).toFixed(0) + '%'; console.log(`draw ${draw}: simple play wins`, mean(1), mean(2), mean(3));
}
fs.writeFileSync(at('deal-levels.js'), '// How hard each deal in deals.js is, in the same order: 1 easy, 2 medium, 3 hard. Made by tools/rate-deals.js.\nconst DEAL_LEVELS = ' + JSON.stringify(out) + ';\n');
