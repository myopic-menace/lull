// Finds Golf and Yukon deals that can be won and writes them to assets/web/js/more-deals.js.
// node tools/make-more.js find <golf|yukon> [how many]   writes build/<kind>.txt (run both at once)
// node tools/make-more.js pack
const fs = require('fs'), path = require('path'), js = path.join(__dirname, '../assets/web/js'), dir = path.join(__dirname, '../build');
const Golf = require(js + '/rules/golf.js'), Yukon = require(js + '/rules/yukon.js'), { random } = require(js + '/rules/solitaire.js'), [cmd, kind, many = 2000] = process.argv.slice(2);
const wins = { golf: n => Golf.solve(Golf.deal(n, random), 12000), yukon: n => Yukon.solve(Yukon.deal(n, random), 30) };
fs.mkdirSync(dir, { recursive: true });
if (cmd === 'find') { const l = []; let last = 0; for (let n = 1; l.length < +many; n++) if (wins[kind](n)) { l.push((n - last).toString(36)); last = n; } fs.writeFileSync(`${dir}/${kind}.txt`, l.join(' ')); }
if (cmd === 'pack') fs.writeFileSync(js + '/more-deals.js', `// Deals that can be won, made by tools/make-more.js. Each number is the step from the one before, in base 36.\nconst MORE_DEALS = {\n  golf: '${fs.readFileSync(dir + '/golf.txt', 'utf8')}'.split(' '),\n  yukon: '${fs.readFileSync(dir + '/yukon.txt', 'utf8')}'.split(' ')\n};\nif (typeof module !== 'undefined') module.exports = MORE_DEALS;\n`);
