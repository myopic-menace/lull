// Golf: seven columns of five and one open card. Take the last card of a column when it is one higher or lower than the open card.
// An ace and a king don't join. Cards as in solitaire.js. Piles: "t0".."t6" the columns, "s" the deck, "w" the open cards.
(function (root) {
  const rank = c => c % 13, COLS = [...Array(7).keys()], next = (a, b) => Math.abs(rank(a) - rank(b)) === 1;
  function deal(seed, random) {
    const d = [...Array(52).keys()], r = random(seed); for (let i = 51; i > 0; i--) { const j = Math.floor(r() * (i + 1)); [d[i], d[j]] = [d[j], d[i]]; }
    const s = { seed, t: COLS.map(i => d.slice(i * 5, i * 5 + 5)), s: d.slice(35), w: [], f: [], chain: 0, moves: 0 }; s.w.push(s.s.pop()); return s;
  }
  const copy = s => ({ ...s, t: s.t.map(p => p.slice()), s: s.s.slice(), w: s.w.slice() }), pile = (s, id) => id[0] === 't' ? s.t[+id[1]] : s[id], top = p => p[p.length - 1];
  const canLift = (s, from, n = 1) => n === 1 && from[0] === 't' && s.t[+from[1]].length > 0;
  const canMove = (s, from, n, to) => to === 'w' && canLift(s, from, n) && next(top(pile(s, from)), top(s.w));
  function move(s, from, n, to) { if (!canMove(s, from, n, to)) return null; const o = copy(s); o.w.push(pile(o, from).pop()); o.chain++; o.moves++; return o; }
  function draw(s) { if (!s.s.length) return null; const o = copy(s); o.w.push(o.s.pop()); o.chain = 0; o.moves++; return o; }
  const best = (s, from, n = 1) => canMove(s, from, n, 'w') ? 'w' : null, left = s => s.t.reduce((a, p) => a + p.length, 0), won = s => !left(s);
  const moves = s => COLS.map(i => 't' + i).filter(id => canMove(s, id, 1, 'w')).map(from => ({ from, n: 1, to: 'w' }));
  // Looks for a way to clear the table: the moves, false when there is none, or null when it had to stop.
  function solve(s0, limit = 200000, stop = () => false) {
    const seen = new Set(), way = [], h = s0.t.map(p => p.length); let n = limit, cut = false;
    return (function go(at, w) { // at: cards of the deck used, w: the rank of the open card
      if (h.every(x => !x)) return true; const key = h.reduce((a, x) => a * 6 + x, 0) * 17 * 13 + at * 13 + w; if (seen.has(key)) return false; if (n-- < 0 || (n % 512 === 0 && stop())) { cut = true; return false; } seen.add(key);
      for (const i of COLS) if (h[i] && Math.abs(rank(s0.t[i][h[i] - 1]) - w) === 1) { h[i]--; way.push({ from: 't' + i, n: 1, to: 'w' }); const ok = go(at, rank(s0.t[i][h[i]])); h[i]++; if (ok) return true; way.pop(); if (cut) return false; }
      if (at < s0.s.length) { way.push({ draw: true }); if (go(at + 1, rank(s0.s[s0.s.length - 1 - at]))) return true; way.pop(); } return false;
    })(0, rank(top(s0.w))) ? way : cut ? null : false;
  }
  function hint(s, limit, stop) { const l = solve(s, limit, stop); if (l && l.length) return l[0]; const m = moves(s)[0] || (s.s.length ? { draw: true } : null); return m && l === false ? { ...m, lost: true } : m; }
  const api = { rank, deal, pile, left, canLift, canMove, move, draw, best, moves, won, solve, hint };
  if (typeof module !== 'undefined') module.exports = api; else root.Golf = api;
})(this);
