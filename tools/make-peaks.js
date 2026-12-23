// Finds TriPeaks and Pyramid deals that can be won and writes them to assets/web/js/peaks-deals.js. Run: node tools/make-peaks.js [how many]
const fs = require('fs'), path = require('path'), js = path.join(__dirname, '../assets/web/js');
const { TriPeaks, Pyramid } = require(js + '/rules/peaks.js'), { random } = require(js + '/rules/solitaire.js'), many = +process.argv[2] || 2000;
const find = S => { const l = []; let last = 0; for (let seed = 1; l.length < many; seed++) if (S.solve(S.deal(seed, random), 20000)) { l.push((seed - last).toString(36)); last = seed; } return l.join(' '); };
fs.writeFileSync(js + '/peaks-deals.js', `// Deals that can be won, made by tools/make-peaks.js. Each number is the step from the one before, in base 36.\nconst PEAKS_DEALS = {\n  tripeaks: '${find(TriPeaks)}'.split(' '),\n  pyramid: '${find(Pyramid)}'.split(' ')\n};\nif (typeof module !== 'undefined') module.exports = PEAKS_DEALS;\n`);
