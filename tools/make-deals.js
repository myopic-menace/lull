// Finds deals that can be won, by winning them with real moves, and writes their numbers to js/deals.js.
// node tools/make-deals.js 1 3000   (cards drawn, how many). Run it again only if deal() or random() changes.
const S = require('../assets/web/js/rules/solitaire.js'), fs = require('fs'), path = require('path');
const [draw, want] = process.argv.slice(2).map(Number), out = path.join(__dirname, `../build/deals-${draw}.json`), found = [];
function play(seed, noise, r) {
  let s = S.deal(seed, draw), idle = 0;
  for (let i = 0; i < 400; i++) {
    if (S.canFinish(s)) return true;
    const m = S.useful(s).map(x => ({ ...x, v: x.v + (noise ? (r() - .5) * noise : 0) })).sort((a, b) => b.v - a.v)[0];
    if (m && !(noise && r() < .12)) { s = S.move(s, m.from, m.n, m.to); idle = 0; } else { s = S.draw(s); if (!s || ++idle > 50) return false; }
  }
  return false;
}
let tried = 0;
for (let seed = 1; found.length < want; seed++) {
  tried++; const r = S.random(seed * 7 + 1); let ok = play(seed, 0, r);
  for (let k = 0; !ok && k < 30; k++) ok = play(seed, 60, r);
  if (ok) found.push(seed);
}
fs.mkdirSync(path.dirname(out), { recursive: true }); fs.writeFileSync(out, JSON.stringify(found)); console.log(`draw ${draw}: ${found.length} of ${tried}`);
// Both lists are ready: pack them, one base-36 letter for the step from each number to the next.
const files = [1, 3].map(d => [d, path.join(__dirname, `../build/deals-${d}.json`)]);
if (files.every(f => fs.existsSync(f[1]))) {
  const o = {}; for (const [d, f] of files) { let p = 0; o[d] = JSON.parse(fs.readFileSync(f)).map(x => { const y = x - p; p = x; if (y > 35) throw Error('gap too wide'); return y.toString(36); }).join(''); }
  fs.writeFileSync(path.join(__dirname, '../assets/web/js/deals.js'), '// Deals that can be won, found by tools/make-deals.js. Each letter is the step (base 36) to the next deal number.\nconst DEALS = ' + JSON.stringify(o) + ';\n');
}
