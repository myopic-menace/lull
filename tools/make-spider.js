// Finds Spider deals that can be won, by winning them with real moves (beam search), and packs them into js/deals.js.
// node tools/make-spider.js find <suits> <from> <to> <beam> <seconds each>   appends to build/spider-<suits>.txt
// node tools/make-spider.js pack
const P = require('../assets/web/js/rules/spider.js'), { random } = require('../assets/web/js/rules/solitaire.js'), fs = require('fs'), path = require('path');
const key = s => s.s.length + '|' + s.t.map((p, i) => s.down[i] + ':' + p.map(c => String.fromCharCode(65 + c % 13 + 13 * P.suitOf(s.suits, c))).join('')).sort().join(' ');
function win(seed, suits, wide, ms) {
  let beam = [P.deal(seed, suits, random)]; const t0 = Date.now(), seen = new Set();
  for (let d = 0; d < 500 && beam.length && Date.now() - t0 < ms; d++) {
    const next = [], add = (o, more) => { const k = key(o); if (seen.has(k)) return; seen.add(k); o.v = P.order(o) - o.moves * .2 + more; next.push(o); };
    for (const s of beam) {
      for (const m of P.moves(s)) { const o = P.move(s, m.from, m.n, m.to); if (P.won(o)) return o.moves; add(o, 0); }
      const o = P.draw(s); if (o) add(o, P.useful(s).length ? 0 : 25);
    }
    const by = {}; next.sort((a, b) => b.v - a.v); beam = next.filter(o => (by[o.s.length] = (by[o.s.length] || 0) + 1) <= wide); // some from every stage of the stock
  }
  return 0;
}
const [cmd, ...a] = process.argv.slice(2), dir = path.join(__dirname, '../build'), file = n => path.join(dir, `spider-${n}.txt`);
if (cmd === 'find') {
  const [suits, from, to, wide, sec] = a.map(Number); fs.mkdirSync(dir, { recursive: true });
  for (let i = from; i <= to; i++) if (win(i, suits, wide, sec * 1000)) fs.appendFileSync(file(suits), i + '\n');
} else if (cmd === 'pack') {
  const o = {}; for (const n of [1, 2, 4]) o[n] = [...new Set(fs.readFileSync(file(n), 'utf8').trim().split('\n').map(Number))].sort((x, y) => x - y);
  fs.writeFileSync(path.join(__dirname, '../assets/web/js/spider-deals.js'), '// Spider deals that can be won, by number of suits. Found by tools/make-spider.js; changing deal() breaks them.\nconst SPIDER_DEALS = ' + JSON.stringify(o) + ';\n'); console.log(Object.values(o).map(l => l.length));
}
if (typeof module !== 'undefined') module.exports = { win };
