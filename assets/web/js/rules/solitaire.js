// Klondike rules. Pure functions: every move returns a new state, so undo is a list of old states.
// A card is 0..51. Suit = card / 13 (0 spades, 1 hearts, 2 clubs, 3 diamonds), rank = card % 13 (0 = ace).
// Piles: "s" stock, "w" waste, "f0".."f3" foundations, "t0".."t6" columns. The last card in a pile is on top.
(function (root) {
  const suit = c => (c / 13) | 0, rank = c => c % 13, red = c => suit(c) % 2 === 1;

  function random(seed) { // mulberry32
    let a = seed >>> 0;
    return () => {
      a = (a + 0x6D2B79F5) | 0;
      let t = Math.imul(a ^ (a >>> 15), 1 | a);
      t = (t + Math.imul(t ^ (t >>> 7), 61 | t)) ^ t;
      return ((t ^ (t >>> 14)) >>> 0) / 4294967296;
    };
  }

  function deal(seed, draw) {
    const r = random(seed), d = [...Array(52).keys()];
    for (let i = 51; i > 0; i--) { const j = (r() * (i + 1)) | 0; [d[i], d[j]] = [d[j], d[i]]; }
    const s = { seed, draw: draw === 3 ? 3 : 1, s: [], w: [], f: [[], [], [], []], t: [], down: [], score: 0, moves: 0 };
    for (let i = 0; i < 7; i++) { s.t.push(d.splice(0, i + 1)); s.down.push(i); }
    s.s = d;
    return s;
  }

  const copy = s => ({ ...s, s: s.s.slice(), w: s.w.slice(), f: s.f.map(p => p.slice()), t: s.t.map(p => p.slice()), down: s.down.slice() });
  const pile = (s, id) => id === 's' ? s.s : id === 'w' ? s.w : s[id[0]][+id[1]];

  // Can the top n cards of this pile be picked up?
  function canLift(s, from, n) {
    const p = pile(s, from);
    if (from === 's' || n < 1 || n > p.length) return false;
    if (from[0] !== 't') return n === 1;
    return n <= p.length - s.down[+from[1]];
  }

  function canMove(s, from, n, to) {
    if (from === to || !canLift(s, from, n)) return false;
    const src = pile(s, from), c = src[src.length - n], dst = pile(s, to), top = dst[dst.length - 1];
    if (to[0] === 'f') return n === 1 && (dst.length ? suit(top) === suit(c) && rank(c) === rank(top) + 1 : rank(c) === 0);
    if (to[0] === 't') return dst.length ? red(top) !== red(c) && rank(top) === rank(c) + 1 : rank(c) === 12;
    return false;
  }

  function move(s, from, n, to) {
    if (!canMove(s, from, n, to)) return null;
    const o = copy(s), src = pile(o, from), dst = pile(o, to);
    dst.push(...src.splice(src.length - n));
    o.moves++;
    if (to[0] === 'f' && from[0] !== 'f') o.score += 10;
    if (from === 'w' && to[0] === 't') o.score += 5;
    if (from[0] === 'f' && to[0] === 't') o.score = Math.max(0, o.score - 15);
    if (from[0] === 't') {
      const i = +from[1];
      if (src.length && o.down[i] === src.length) { o.down[i]--; o.score += 5; }
    }
    return o;
  }

  // Tap the stock: turn cards over, or put the waste back when the stock is empty.
  function draw(s) {
    if (!s.s.length && !s.w.length) return null;
    const o = copy(s);
    o.moves++;
    if (o.s.length) for (let i = 0; i < o.draw && o.s.length; i++) o.w.push(o.s.pop());
    else { o.s = o.w.reverse(); o.w = []; }
    return o;
  }

  // Where a tapped card should go by itself: a foundation first, then a column with cards, then an empty column.
  function best(s, from, n) {
    const src = pile(s, from);
    for (let i = 0; i < 4; i++) if (from[0] !== 'f' && canMove(s, from, n, 'f' + i)) return 'f' + i;
    const cols = [0, 1, 2, 3, 4, 5, 6].map(i => 't' + i).filter(t => canMove(s, from, n, t));
    const full = cols.find(t => pile(s, t).length);
    if (full) return full;
    if (from[0] === 't' && n === src.length) return null; // a king already at the bottom of a column
    return cols[0] || null;
  }

  // Every move that could help, each with a value v. Shuffling cards about for nothing is left out.
  function useful(s) {
    const low = Math.min(...s.f.map(p => p.length)), found = [], cols = [...Array(7).keys()];
    const add = (v, m) => found.push({ v, ...m });
    for (const from of ['w', ...cols.map(i => 't' + i)]) {
      const p = pile(s, from);
      if (!p.length) continue;
      const turns = from[0] === 't' && s.down[+from[1]] === p.length - 1 && p.length > 1;
      for (let i = 0; i < 4; i++) if (canMove(s, from, 1, 'f' + i)) {
        add(rank(p[p.length - 1]) <= low + 1 ? 100 : turns ? 90 : 50, { from, n: 1, to: 'f' + i }); break;
      }
      if (from === 'w') {
        const to = cols.map(i => 't' + i).find(t => canMove(s, 'w', 1, t));
        if (to) add(60, { from, n: 1, to });
        continue;
      }
      const i = +from[1], n = p.length - s.down[i];
      for (const j of cols) if (canMove(s, from, n, 't' + j)) {
        if (s.down[i]) add(80 + s.down[i], { from, n, to: 't' + j });
        else if (s.t[j].length && kingWaits(s)) add(55, { from, n, to: 't' + j });
      }
      for (let m = 1; m < n; m++) { // part of a run, when the card under it can go straight up
        const under = p[p.length - m - 1], up = s.f.some(f => f.length ? suit(f[f.length - 1]) === suit(under) && rank(under) === f.length : rank(under) === 0);
        const j = up ? cols.find(j => s.t[j].length && canMove(s, from, m, 't' + j)) : undefined;
        if (j !== undefined) add(45, { from, n: m, to: 't' + j });
      }
    }
    return found.sort((a, b) => b.v - a.v);
  }
  // The most useful move right now: { from, n, to }, { draw: true }, or null when a whole trip through the deck helps nothing.
  function hint(s) {
    const found = useful(s);
    if (found.length) { const { v, ...m } = found[0]; return m; }
    let o = s;
    for (let i = 0; i < 60; i++) { o = draw(o); if (!o) return null; if (useful(o).length) return { draw: true }; }
    return null;
  }
  // Looks for a real way to win by playing on from here many times, a little differently each time. Gives the moves of the
  // first win found, or null. It knows where the hidden cards are, so a hint from here never leads astray.
  function way(s0, tries = 40, stop = () => false) {
    const r = random(s0.moves * 31 + s0.s.length + 7);
    for (let k = 0; k < tries && !stop(); k++) {
      let s = s0, idle = 0; const l = [];
      for (let i = 0; i < 300; i++) {
        if (canFinish(s) || won(s)) return l;
        const m = useful(s).map(x => ({ ...x, v: x.v + (k ? (r() - .5) * 60 : 0) })).sort((a, b) => b.v - a.v)[0];
        if (m && !(k && r() < .12)) { s = move(s, m.from, m.n, m.to); idle = 0; l.push({ from: m.from, n: m.n, to: m.to }); } else { s = draw(s); if (!s || ++idle > 50) break; l.push({ draw: true }); }
      }
    }
    return null;
  }
  const path = (s, tries, stop) => way(s, tries, stop)?.[0] || null; // only the first of them
  const kingWaits = s => (s.w.length && rank(s.w[s.w.length - 1]) === 12) ||
    s.t.some((p, i) => s.down[i] && rank(p[s.down[i]]) === 12);

  const won = s => s.f.every(p => p.length === 13);
  // Nothing hidden is left, so the rest can play itself.
  const canFinish = s => !won(s) && s.down.every(n => !n) && !s.s.length && s.w.length <= 1;
  function finishMove(s) {
    for (const from of ['w', 't0', 't1', 't2', 't3', 't4', 't5', 't6'])
      for (let i = 0; i < 4; i++) if (canMove(s, from, 1, 'f' + i)) return { from, n: 1, to: 'f' + i };
    return null;
  }

  // How the rest plays itself once every card is face up, the deck included: the moves, or null when it isn't certain. (Three cards at a time can still go wrong.)
  function finishLine(s) {
    if (won(s) || s.down.some(n => n)) return null; const l = []; let o = s, idle = 0;
    while (!won(o) && idle < 60) { const m = finishMove(o); if (m) { l.push(m); idle = 0; o = move(o, m.from, m.n, m.to); } else { idle++; o = draw(o); if (!o) break; l.push({ draw: true }); } }
    if (o && won(o)) return l; const w = way(s, 12); if (!w) return null;
    o = s; for (const m of w) o = m.draw ? draw(o) : move(o, m.from, m.n, m.to); for (let m; (m = finishMove(o)); o = move(o, m.from, m.n, m.to)) w.push(m); return won(o) ? w : null;
  }
  const api = { finishLine, suit, rank, red, random, deal, pile, canLift, canMove, move, draw, best, useful, hint, way, path, won, canFinish, finishMove };
  if (typeof module !== 'undefined') module.exports = api; else root.Solitaire = api;
})(this);
