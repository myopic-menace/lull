// The long road: 100 Solitaire deals of every kind, from easy to hard, each one known to be winnable. node tools/make-road.js   writes js/road.js
// Once released the road must not change: people's stars belong to its stops. test/road.test.js pins it.
const J = p => require('../assets/web/js/' + p), fs = require('fs'), path = require('path'), at = f => path.join(__dirname, '../assets/web/js', f), S = J('rules/solitaire.js'), { random } = S;
const vm = f => require('vm').runInNewContext(fs.readFileSync(at(f), 'utf8').replace(/if \(typeof module.*/, '') + ';' + { 'deals.js': 'DEALS', 'spider-deals.js': 'SPIDER_DEALS' }[f]);
const DEALS = vm('deals.js'), SPIDERS = vm('spider-deals.js'), PEAKS = J('peaks-deals.js'), MORE = J('more-deals.js'), P = J('rules/peaks.js'), Golf = J('rules/golf.js'), Yukon = J('rules/yukon.js'), Free = J('rules/freecell.js'), Spider = J('rules/spider.js');
const steps = (l, n) => { let k = 0; const o = []; for (const c of l) { o.push(k += parseInt(c, 36)); if (o.length === n) break; } return o; };
// How often someone who takes whatever is offered gets there. Lower is harder.
const loose = (G, s0, seed, tries) => { const r = random(seed); let won = 0; for (let k = 0; k < tries; k++) { let s = s0; for (let i = 0; i < 400; i++) { if (G.won(s)) { won++; break; } const m = G.moves(s); s = m.length ? (m => G.move(s, m.from, m.n, m.to))(m[(r() * m.length) | 0]) : G.draw(s); if (!s) break; } } return won / tries; };
const klondike = (s, r) => { let won = 0; for (let k = 0; k < 60; k++) { let o = s, idle = 0; for (let i = 0; i < 400; i++) { if (S.canFinish(o)) { won++; break; } const m = S.useful(o).map(x => ({ ...x, v: x.v + (r() - .5) * 60 })).sort((a, b) => b.v - a.v)[0]; if (m && r() >= .12) { o = S.move(o, m.from, m.n, m.to); idle = 0; } else { o = S.draw(o); if (!o || ++idle > 50) break; } } } return won / 60; };
const spider = (s, r) => { let won = 0; for (let k = 0; k < 25; k++) { let o = s; for (let i = 0; i < 600; i++) { if (Spider.won(o)) { won++; break; } const l = Spider.useful(o), m = l.length ? l[Math.min(l.length - 1, (r() * 1.6) | 0)] : Spider.canDraw(o) ? null : Spider.hint(o); if (m && !m.draw) o = Spider.move(o, m.from, m.n, m.to); else o = Spider.draw(o); if (!o) break; } } return won / 25; };
const least = (l, f) => { for (let i = 0; i < l.length; i++) if (f(l[i])) return 1 - (i + 1) / (l.length + 1); return 0; };
const N = 160, KINDS = { // [how many stops, the deals, how easy each is, seconds for the third star]
  k1: [20, steps(DEALS[1], N).map(seed => ({ seed, draw: 1 })), c => klondike(S.deal(c.seed, 1), random(c.seed)), 420],
  k3: [12, steps(DEALS[3], N).map(seed => ({ seed, draw: 3 })), c => klondike(S.deal(c.seed, 3), random(c.seed)), 480],
  tripeaks: [14, steps(PEAKS.tripeaks, N).map(seed => ({ seed })), c => loose(P.TriPeaks, P.TriPeaks.deal(c.seed, random), c.seed, 400), 180], golf: [12, steps(MORE.golf, N).map(seed => ({ seed })), c => loose(Golf, Golf.deal(c.seed, random), c.seed, 2000), 150],
  pyramid: [12, steps(PEAKS.pyramid, N).map(seed => ({ seed })), c => loose(P.Pyramid, P.Pyramid.deal(c.seed, random), c.seed, 2000), 300],
  freecell: [14, [...Array(N)].map((_, i) => ({ seed: 1 + i * 97 })), c => least([60, 120, 200, 300, 450, 700, 1000, 1500, 2500, 5000, 12000], n => Free.solve(Free.deal(c.seed), n)), 600],
  yukon: [6, steps(MORE.yukon, N).map(seed => ({ seed })), c => least([1, 2, 3, 4, 6, 8, 12, 20, 30, 60], w => Yukon.solve(Yukon.deal(c.seed, random), w)), 600],
  s1: [5, SPIDERS[1].slice(0, 60).map(seed => ({ seed, suits: 1 })), c => spider(Spider.deal(c.seed, 1, random), random(c.seed)), 900], s2: [3, SPIDERS[2].slice(0, 40).map(seed => ({ seed, suits: 2 })), c => spider(Spider.deal(c.seed, 2, random), random(c.seed)), 1500], s4: [2, SPIDERS[4].slice(0, 40).map(seed => ({ seed, suits: 4 })), c => spider(Spider.deal(c.seed, 4, random), random(c.seed)), 2400]
};
// Where on the road each kind comes: from, to. The rest of the order is as even as it can be.
const SPAN = { k1: [0, .8], k3: [.35, 1], tripeaks: [.01, .97], golf: [.02, .95], pyramid: [.08, .98], freecell: [.14, .99], yukon: [.42, .96], s1: [.06, .55], s2: [.6, .85], s4: [.92, 1] }, NAME = { k1: 'klondike', k3: 'klondike', s1: 'spider', s2: 'spider', s4: 'spider' };
const stops = [];
for (const [k, [n, deals, easy, time]] of Object.entries(KINDS)) {
  const l = deals.map(c => ({ ...c, easy: easy(c) })).sort((a, b) => b.easy - a.easy), pick = [...Array(n)].map((_, i) => l[Math.round(i * (l.length - 1) / Math.max(1, n - 1) * .96)]); console.log(k, 'from', pick[0].easy.toFixed(3), 'to', pick.at(-1).easy.toFixed(3), new Set(pick.map(p => p.seed)).size === n ? '' : 'TWICE');
  pick.forEach(({ easy, ...c }, i) => stops.push({ at: SPAN[k][0] + (SPAN[k][1] - SPAN[k][0]) * i / Math.max(1, n - 1), kind: NAME[k] || k, ...c, time }));
}
stops.sort((a, b) => a.at - b.at); const road = stops.map(({ at, kind, time, ...c }) => [kind, c.seed, time, c.draw || c.suits || 0]);
fs.writeFileSync(at('road.js'), `// The long road through Solitaire, made by tools/make-road.js: [kind, deal, seconds for the third star, cards to draw or suits]. Never change it: the stars people have belong to these stops.\nconst ROAD = ${JSON.stringify(road)};\nif (typeof module !== 'undefined') module.exports = ROAD;\n`);
console.log(road.length, road.slice(0, 24).map(r => r[0]).join(' ')); console.log(road.slice(-14).map(r => r[0] + r[3]).join(' '));
