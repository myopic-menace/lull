// The way to win for every four-suit Spider deal, which is too much to find while someone waits for a hint. Packs them into js/spider-lines.js.
// node tools/make-spider-lines.js [part of parts]   writes build/spider-lines-<part>.json; node tools/make-spider-lines.js pack
const P = require('../assets/web/js/rules/spider.js'), { random } = require('../assets/web/js/rules/solitaire.js'), fs = require('fs'), path = require('path');
const read = (f, name) => new Function(fs.readFileSync(path.join(__dirname, '../assets/web/js', f), 'utf8') + `;return ${name}`)();
const [what = '0', parts = '1'] = process.argv.slice(2), dir = path.join(__dirname, '../build'), seeds = read('spider-deals.js', 'SPIDER_DEALS')[4], out = {}, C = 'ABCDEFGHIJKLM';
if (what === 'pack') {
  for (const f of fs.readdirSync(dir)) if (/^spider-lines-\d+\.json$/.test(f)) Object.assign(out, JSON.parse(fs.readFileSync(path.join(dir, f))));
  fs.writeFileSync(path.join(__dirname, '../assets/web/js/spider-lines.js'), '// How the four-suit Spider deals can be won: from, how many (B is one), to; "-" deals a row. Made by tools/make-spider-lines.js.\nconst SPIDER_LINES = ' + JSON.stringify(out) + ';\n'); console.log(Object.keys(out).length, 'of', seeds.length);
} else {
  fs.mkdirSync(dir, { recursive: true });
  seeds.forEach((seed, i) => {
    if (i % +parts !== +what) return;
    for (let go = 0; go < 24; go++) {
      const q = P.search(P.deal(seed, 4, random), go < 8 ? 200 : go < 16 ? 400 : 900, go); let l; while ((l = q.step()) === undefined);
      if (l) { out[seed] = l.map(m => m.draw ? '-' : m.from[1] + C[m.n] + m.to[1]).join(''); console.log(seed, 'try', go, l.length); break; }
    }
    if (!out[seed]) console.log(seed, 'not found'); fs.writeFileSync(path.join(dir, `spider-lines-${what}.json`), JSON.stringify(out));
  });
}
