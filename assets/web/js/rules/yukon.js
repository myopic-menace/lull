// Yukon: like Klondike without a deck. Any open card can move with everything that lies on it, in order or not.
// Cards as in solitaire.js. Piles: "f0".."f3" foundations, "t0".."t6" columns, last card on top.
(function (root) {
  const suit = c => (c / 13) | 0, rank = c => c % 13, red = c => suit(c) % 2 === 1, COLS = [...Array(7).keys()], top = p => p[p.length - 1];
  function deal(seed, random) {
    const d = [...Array(52).keys()], r = random(seed); for (let i = 51; i > 0; i--) { const j = Math.floor(r() * (i + 1)); [d[i], d[j]] = [d[j], d[i]]; }
    return { seed, f: [[], [], [], []], t: COLS.map(i => d.splice(0, i ? i + 5 : 1)), down: [0, 1, 2, 3, 4, 5, 6], score: 0, moves: 0 };
  }
  const copy = s => ({ ...s, f: s.f.map(p => p.slice()), t: s.t.map(p => p.slice()), down: s.down.slice() }), pile = (s, id) => s[id[0]][+id[1]];
  const canLift = (s, from, n) => { const p = pile(s, from); return n >= 1 && n <= p.length && (from[0] === 't' ? n <= p.length - s.down[+from[1]] : n === 1); };
  function canMove(s, from, n, to) {
    if (from === to || !canLift(s, from, n)) return false; const p = pile(s, from), c = p[p.length - n], d = pile(s, to), t = top(d);
    if (to[0] === 'f') return n === 1 && (d.length ? suit(t) === suit(c) && rank(c) === rank(t) + 1 : rank(c) === 0);
    return d.length ? red(t) !== red(c) && rank(t) === rank(c) + 1 : rank(c) === 12;
  }
  function move(s, from, n, to) {
    if (!canMove(s, from, n, to)) return null; const o = copy(s), p = pile(o, from); pile(o, to).push(...p.splice(p.length - n)); o.moves++;
    if (to[0] === 'f' && from[0] === 't') o.score += 10; if (from[0] === 'f' && to[0] === 't') o.score = Math.max(0, o.score - 15);
    if (from[0] === 't' && p.length && o.down[+from[1]] === p.length) { o.down[+from[1]]--; o.score += 5; } return o;
  }
  // Every move but those that bring a card down again or push a king from one empty column to another.
  function moves(s) {
    const l = [], gap = s.t.findIndex(p => !p.length);
    for (const i of COLS) { const p = s.t[i]; if (!p.length) continue; const f = [0, 1, 2, 3].find(k => canMove(s, 't' + i, 1, 'f' + k)); if (f !== undefined) l.push({ from: 't' + i, n: 1, to: 'f' + f });
      for (const j of COLS) { if (i === j) continue; const d = s.t[j]; if (!d.length && j !== gap) continue;
        for (let k = s.down[i]; k < p.length; k++) { const c = p[k]; if (d.length ? red(top(d)) !== red(c) && rank(top(d)) === rank(c) + 1 : rank(c) === 12 && k > 0) l.push({ from: 't' + i, n: p.length - k, to: 't' + j }); } } }
    return l;
  }
  // How far along a table is. High is good.
  function order(s) {
    const f = [0, 0, 0, 0]; let v = 0; s.f.forEach(p => { if (p.length) { f[suit(p[0])] = p.length; v += p.length * 9; } });
    s.t.forEach((p, i) => {
      if (!p.length) { v += 14; return; } v -= s.down[i] * 13; if (!s.down[i] && rank(p[0]) === 12) v += 8;
      for (let k = Math.max(1, s.down[i] + 1); k < p.length; k++) if (rank(p[k - 1]) === rank(p[k]) + 1 && red(p[k - 1]) !== red(p[k])) v += 4;
      for (let k = s.down[i]; k < p.length; k++) { const need = rank(p[k]) - f[suit(p[k])]; if (need < 3) v -= (p.length - 1 - k) * (need < 1 ? 2 : .8); } // a card wanted soon, under others
    });
    return v;
  }
  const key = s => s.t.map((p, i) => String.fromCharCode(65 + s.down[i], ...p.map(c => c + 80))).sort().join(' ');
  // Looks for a way to win, keeping the most promising tables at every step. Gives the moves, or null.
  function solve(s0, wide = 60, stop = () => false) {
    if (canFinish(s0) || won(s0)) return []; let beam = [{ s: s0, via: null, prev: null }]; const seen = new Set([key(s0)]);
    for (let d = 0; d < 220 && beam.length; d++) {
      const next = []; for (const b of beam) { if (stop()) return null; for (const m of moves(b.s)) { const o = move(b.s, m.from, m.n, m.to), k = key(o); if (seen.has(k)) continue; seen.add(k); const x = { s: o, via: m, prev: b }; if (canFinish(o) || won(o)) { const l = []; for (let y = x; y.prev; y = y.prev) l.push(y.via); return l.reverse(); } x.v = order(o); next.push(x); } }
      beam = next.sort((a, b) => b.v - a.v).slice(0, wide);
    }
    return null;
  }
  function hint(s, wide, stop) {
    if (canFinish(s)) return finishMove(s); const l = solve(s, wide, stop); if (l && l.length) return l[0];
    const v = order(s), m = moves(s).map(m => ({ ...m, v: order(move(s, m.from, m.n, m.to)) - v })).sort((a, b) => b.v - a.v)[0]; return m ? { from: m.from, n: m.n, to: m.to, lost: true } : null;
  }
  function best(s, from, n) {
    const p = pile(s, from); if (from[0] === 't') for (let i = 0; i < 4; i++) if (canMove(s, from, n, 'f' + i)) return 'f' + i;
    const l = COLS.map(i => 't' + i).filter(t => canMove(s, from, n, t)); return l.find(t => pile(s, t).length) || (from[0] === 't' && n === p.length ? null : l[0]) || null;
  }
  const won = s => s.f.every(p => p.length === 13);
  // Nothing is hidden and every column only goes down, so the rest can play itself.
  const canFinish = s => !won(s) && s.down.every(n => !n) && s.t.every(p => p.every((c, i) => !i || rank(p[i - 1]) > rank(c)));
  function finishMove(s) { for (const i of COLS) for (let k = 0; k < 4; k++) if (canMove(s, 't' + i, 1, 'f' + k)) return { from: 't' + i, n: 1, to: 'f' + k }; return null; }
  const api = { suit, rank, red, deal, pile, canLift, canMove, move, moves, order, solve, hint, best, won, canFinish, finishMove };
  if (typeof module !== 'undefined') module.exports = api; else root.Yukon = api;
})(this);
