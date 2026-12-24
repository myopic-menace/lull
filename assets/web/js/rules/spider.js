// Spider with one, two or four suits. A card is 0..103: rank = card % 13, and its suit depends on how many suits are in play.
// Piles: "s" stock, "f0".."f7" finished runs, "t0".."t9" columns, last card on top.
(function (root) {
  const COLS = [...Array(10).keys()], rank = c => c % 13;
  const suitOf = (n, c) => ((c / 13) | 0) % n; // 1 suit: spades. 2: spades and hearts. 4: all
  function deal(seed, suits, random) {
    const r = random(seed), d = [...Array(104).keys()]; for (let i = 103; i > 0; i--) { const j = (r() * (i + 1)) | 0; [d[i], d[j]] = [d[j], d[i]]; }
    return { seed, suits, t: COLS.map(i => d.splice(0, i < 4 ? 6 : 5)), down: COLS.map(i => i < 4 ? 5 : 4), s: d, f: [], score: 500, moves: 0 };
  }
  const copy = s => ({ ...s, t: s.t.map(p => p.slice()), down: s.down.slice(), s: s.s.slice(), f: s.f.slice() });
  const pile = (s, id) => id === 's' ? s.s : id[0] === 'f' ? s.f[+id[1]] || [] : s.t[+id[1]];
  function run(s, i) { // the cards on top of a column that move together: one suit, going down
    const p = s.t[i]; let n = p.length ? 1 : 0; while (n < p.length - s.down[i] && rank(p[p.length - n - 1]) === rank(p[p.length - n]) + 1 && suitOf(s.suits, p[p.length - n - 1]) === suitOf(s.suits, p[p.length - n])) n++; return n;
  }
  const canLift = (s, from, n) => from[0] === 't' && n >= 1 && n <= run(s, +from[1]);
  function canMove(s, from, n, to) {
    if (from === to || to[0] !== 't' || !canLift(s, from, n)) return false;
    const p = pile(s, from), d = pile(s, to); return !d.length || rank(d[d.length - 1]) === rank(p[p.length - n]) + 1;
  }
  function settle(o, i) { // a whole run from king to ace leaves the table, and a hidden card turns over
    if (run(o, i) === 13) { o.f.push(o.t[i].splice(-13)); o.score += 100; }
    if (o.t[i].length && o.down[i] === o.t[i].length) o.down[i]--;
  }
  function move(s, from, n, to) {
    if (!canMove(s, from, n, to)) return null;
    const o = copy(s), i = +from[1], j = +to[1]; o.t[j].push(...o.t[i].splice(-n)); o.moves++; o.score = Math.max(0, o.score - 1); settle(o, i); settle(o, j); return o;
  }
  // Every column needs a card before a new row, unless there are too few cards left to go round.
  const canDraw = s => s.s.length > 0 && (s.t.every(p => p.length) || s.t.reduce((n, p) => n + p.length, 0) < COLS.length);
  function draw(s) { if (!canDraw(s)) return null; const o = copy(s); o.moves++; for (const i of COLS) { o.t[i].push(o.s.pop()); settle(o, i); } return o; }
  // How orderly the table is. A move is worth making when it raises this, so hints never go round in circles.
  function order(s) {
    let v = 0;
    s.t.forEach((p, i) => {
      if (!p.length) { v += 26; return; }
      v -= s.down[i] * 14; let same = 1;
      for (let k = s.down[i] + 1; k < p.length; k++) { const join = rank(p[k - 1]) === rank(p[k]) + 1, one = join && suitOf(s.suits, p[k - 1]) === suitOf(s.suits, p[k]); same = one ? same + 1 : 1; v += one ? 6 + same * .5 : join ? 2.500 : -1.500; }
      if (!s.down[i] && rank(p[0]) === 12) v += 5;
    });
    return v + s.f.length * 130;
  }
  function moves(s) {
    const l = [], gap = s.t.findIndex(p => !p.length);
    for (const i of COLS) { const r = run(s, i), p = s.t[i]; if (!r) continue;
      for (const j of COLS) { if (i === j) continue; const d = s.t[j];
        if (d.length) { const n = rank(d[d.length - 1]) - rank(p[p.length - 1]); if (n >= 1 && n <= r) l.push({ from: 't' + i, n, to: 't' + j }); }
        else if (j === gap && r < p.length) l.push({ from: 't' + i, n: r, to: 't' + j }); } }
    return l;
  }
  function useful(s) { const v = order(s); return moves(s).map(m => ({ ...m, v: order(move(s, m.from, m.n, m.to)) - v })).filter(m => m.v > .01).sort((a, b) => b.v - a.v); }
  function fill(s) { // the move that fills a gap, so the next row can be dealt
    const l = moves(s).filter(m => !pile(s, m.to).length).sort((a, b) => pile(s, b.from).length - pile(s, a.from).length)[0]; if (l) return l;
    const i = COLS.filter(i => s.t[i].length > 1).sort((a, b) => run(s, a) - run(s, b))[0]; return i === undefined ? null : { from: 't' + i, n: 1, to: 't' + s.t.findIndex(p => !p.length) };
  }
  const go = (s, m) => move(s, m.from, m.n, m.to);
  // How orderly the table is once it is ready for the next row.
  function ready(s) { while (!canDraw(s)) { const m = fill(s); if (!m) break; s = go(s, m); } return order(s); }
  function hint(s) {
    const [m] = useful(s), step = m && { from: m.from, n: m.n, to: m.to }; if (!s.s.length) return step || null;
    // Filling a gap makes the table worse, and taking that back looks useful. So go on only when it ends in a better table for the next row.
    if (step) { let o = s; for (let k = m; k; [k] = useful(o)) o = go(o, k); if (won(o) || ready(o) > ready(s) + .01) return step; }
    return canDraw(s) ? { draw: true } : fill(s);
  }
  function best(s, from, n) {
    const p = pile(s, from), c = p[p.length - n], ok = COLS.map(j => 't' + j).filter(t => canMove(s, from, n, t)), full = ok.filter(t => pile(s, t).length);
    return full.find(t => { const d = pile(s, t); return suitOf(s.suits, d[d.length - 1]) === suitOf(s.suits, c); }) || full[0] || (n < p.length ? ok[0] : null) || null;
  }
  const won = s => s.f.length === 8;
  const api = { rank, suitOf, deal, pile, run, canLift, canMove, move, canDraw, draw, order, moves, useful, hint, best, won };
  if (typeof module !== 'undefined') module.exports = api; else root.Spider = api;
})(this);
