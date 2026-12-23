const test = require('node:test'), assert = require('node:assert'), J = f => require('../assets/web/js/' + f);
const { TriPeaks, Pyramid } = J('rules/peaks.js'), { random } = J('rules/solitaire.js'), DEALS = J('peaks-deals.js');
const all = s => [...s.t.flat(), ...s.s, ...s.w, ...s.f].sort((a, b) => a - b).join();
const seeds = l => { let n = 0; return l.map(c => n += parseInt(c, 36)); }, FULL = [...Array(52).keys()].join();
for (const [name, S, list] of [['TriPeaks', TriPeaks, DEALS.tripeaks], ['Pyramid', Pyramid, DEALS.pyramid]]) {
  test(name + ': the listed deals can be won, move by legal move', () => {
    const l = seeds(list); assert.equal(new Set(l).size, 2000);
    for (let i = 0; i < l.length; i += 97) { let s = S.deal(l[i], random); const way = S.solve(s, 20000); assert.ok(way, 'deal ' + l[i]); for (const m of way) { s = m.draw ? S.draw(s) : S.move(s, m.from, m.n, m.to); assert.ok(s); assert.equal(all(s), FULL); } assert.ok(S.won(s)); }
  });
  test(name + ': hints win the game', () => { for (const n of seeds(list).slice(0, 8)) { let s = S.deal(n, random), i = 0; while (!S.won(s) && i++ < 200) { const h = S.hint(s, 60000); assert.ok(h && !h.lost); s = h.draw ? S.draw(s) : S.move(s, h.from, h.n, h.to); } assert.ok(S.won(s)); } });
  test(name + ': random play stays legal and covered cards stay put', () => { const r = random(9); for (let g = 1; g < 60; g++) { let s = S.deal(g, random); for (let i = 0; i < 150; i++) { const l = S.moves(s), d = S.draw(s); if (!l.length && !d) break; const m = l[Math.floor(r() * (l.length + 1))]; const o = m ? S.move(s, m.from, 1, m.to) : d; if (!o) continue; if (m && m.from[0] === 't') assert.ok(S.over[+m.from.slice(1)].every(j => !s.t[j].length)); s = o; assert.equal(all(s), FULL); } } });
}
test('TriPeaks: one apart, and an ace goes with a king', () => { const s = TriPeaks.deal(1, random); s.w = [12]; s.t[27] = [13]; assert.ok(TriPeaks.canMove(s, 't27', 1, 'w')); s.t[27] = [24]; assert.ok(TriPeaks.canMove(s, 't27', 1, 'w')); s.t[27] = [23]; assert.ok(!TriPeaks.canMove(s, 't27', 1, 'w')); });
test('Pyramid: pairs make 13, kings go alone, three times through the deck', () => { let s = Pyramid.deal(1, random); s.t[27] = [0]; s.t[26] = [24]; s.t[25] = [12]; assert.ok(Pyramid.canMove(s, 't27', 1, 't26')); assert.equal(Pyramid.best(s, 't25'), 'f'); assert.ok(!Pyramid.canMove(s, 't27', 1, 't25')); assert.ok(!Pyramid.canLift(s, 't0')); let n = 0; while ((s = Pyramid.draw(s))) n++; assert.equal(n, 24 * 3 + 2); });
