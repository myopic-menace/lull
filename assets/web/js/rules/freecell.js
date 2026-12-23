// FreeCell. The deals carry the same numbers as the old Windows game (1 to 32,000, and all but number 11,982 can be won).
// Cards and piles as in solitaire.js: "c0".."c3" free cells, "f0".."f3" foundations, "t0".."t7" columns, last card on top.
(function (root) {
  const suit = c => (c / 13) | 0, rank = c => c % 13, red = c => suit(c) % 2 === 1, COLS = [...Array(8).keys()];
  const LOST = 11982;
  function deal(n) {
    const d = [...Array(52).keys()].map(i => [2, 3, 1, 0][i % 4] * 13 + (i >> 2)); // clubs, diamonds, hearts, spades
    let r = n; const t = COLS.map(() => []);
    for (let i = 0; i < 52; i++) { r = (r * 214013 + 2531011) % 2147483648; const j = (r >> 16) % (52 - i); t[i % 8].push(d[j]); d[j] = d[51 - i]; }
    return { seed: n, c: [[], [], [], []], f: [[], [], [], []], t, score: 0, moves: 0 };
  }
  const copy = s => ({ ...s, c: s.c.map(p => p.slice()), f: s.f.map(p => p.slice()), t: s.t.map(p => p.slice()) });
  const pile = (s, id) => s[id[0]][+id[1]];
  const linked = (a, b) => red(a) !== red(b) && rank(a) === rank(b) + 1; // b may lie on a
  const run = p => { let n = p.length ? 1 : 0; while (n < p.length && linked(p[p.length - n - 1], p[p.length - n])) n++; return n; };
  // How many cards can go at once: one more than the free cells, doubled for every other empty column.
  const room = (s, to) => (1 + s.c.filter(p => !p.length).length) * 2 ** s.t.filter((p, i) => !p.length && 't' + i !== to).length;
  function canLift(s, from, n) { const p = pile(s, from); return n >= 1 && n <= p.length && (from[0] === 't' ? n <= run(p) : n === 1 && from[0] === 'c'); }
  function canMove(s, from, n, to) {
    if (from === to || !canLift(s, from, n)) return false;
    const src = pile(s, from), c = src[src.length - n], dst = pile(s, to), top = dst[dst.length - 1];
    if (to[0] === 'c') return n === 1 && !dst.length;
    if (to[0] === 'f') return n === 1 && (dst.length ? suit(top) === suit(c) && rank(c) === rank(top) + 1 : rank(c) === 0);
    return n <= room(s, to) && (!dst.length || linked(top, c));
  }
  function move(s, from, n, to) {
    if (!canMove(s, from, n, to)) return null;
    const o = copy(s), src = pile(o, from); pile(o, to).push(...src.splice(src.length - n)); o.moves++; if (to[0] === 'f') o.score += 10; return o;
  }
  function best(s, from, n) { // where a tapped card goes: up, onto a card, a cell, an empty column
    const ids = k => s[k].map((_, i) => k + i), ok = l => l.find(id => canMove(s, from, n, id)), p = pile(s, from);
    return ok(ids('f')) || ok(ids('t').filter(id => pile(s, id).length)) || (n < p.length || from[0] === 'c' ? ok(ids('t')) : null) || (from[0] === 't' ? ok(ids('c')) : null) || null;
  }
  const won = s => s.f.every(p => p.length === 13);
  // Every column only goes down, so the rest can play itself.
  const canFinish = s => !won(s) && s.t.every(p => p.every((c, i) => !i || rank(p[i - 1]) >= rank(c)));
  function finishMove(s) { for (const from of [...COLS.map(i => 't' + i), 'c0', 'c1', 'c2', 'c3']) for (let i = 0; i < 4; i++) if (canMove(s, from, 1, 'f' + i)) return { from, n: 1, to: 'f' + i }; return null; }

  // Looks for a way to win from here. Gives the moves, [] when already won, or null when none was found within the limit.
  // Best first: positions with fewer cards out of order and more cards away are tried first.
  function solve(s0, limit = 12000) {
    const up = s => { const f = [0, 0, 0, 0]; s.f.forEach(p => { if (p.length) f[suit(p[0])] = p.length; }); return f; };
    const start = { c: s0.c.flat(), f: up(s0), t: s0.t.map(p => p.slice()), via: null, prev: null, g: 0 };
    const key = s => s.c.slice().sort((a, b) => a - b).join() + '|' + s.t.map(p => String.fromCharCode(...p.map(c => c + 40))).sort().join(' ');
    const cost = s => { // low is good
      let v = 0; for (const p of s.t) { let low = 99; for (let i = 0; i < p.length; i++) { const r = rank(p[i]); if (i && !linked(p[i - 1], p[i])) v += 2; if (low < r) v += 3; low = Math.min(low, r); } }
      for (let k = 0; k < 4; k++) for (const p of s.t) { const i = p.indexOf(k * 13 + s.f[k]); if (i >= 0) v += 2 * (p.length - 1 - i); }
      return v + 5 * (52 - s.f[0] - s.f[1] - s.f[2] - s.f[3]) / 2 + s.c.length * 3 - s.t.filter(p => !p.length).length * 4 + s.g * .15;
    };
    const safe = (s, c) => { const r = rank(c), o = red(c) ? [0, 2] : [1, 3]; return s.f[suit(c)] === r && (r < 2 || o.every(k => s.f[k] >= r)); };
    const fork = (s, via) => ({ c: s.c.slice(), f: s.f.slice(), t: s.t.slice(), via, prev: s, g: s.g + 1 });
    const heap = [], push = s => { s.v = cost(s); let i = heap.push(s) - 1; while (i) { const p = (i - 1) >> 1; if (heap[p].v <= s.v) break; heap[i] = heap[p]; i = p; } heap[i] = s; };
    const pop = () => { const top = heap[0], x = heap.pop(); if (heap.length) { let i = 0; for (;;) { let j = 2 * i + 1; if (j >= heap.length) break; if (j + 1 < heap.length && heap[j + 1].v < heap[j].v) j++; if (heap[j].v >= x.v) break; heap[i] = heap[j]; i = j; } heap[i] = x; } return top; };
    const seen = new Set([key(start)]); push(start);
    for (let n = 0; heap.length && n < limit; n++) {
      const s = pop(); if (s.f[0] + s.f[1] + s.f[2] + s.f[3] === 52) { const l = []; for (let k = s; k.prev; k = k.prev) l.push(k.via); return l.reverse(); }
      const next = [], add = o => { const k = key(o); if (!seen.has(k)) { seen.add(k); next.push(o); } };
      // via: [card at the bottom of what moves, how many, "f" | "c" | card it goes on | "e" empty column]
      let sure = null; const tops = [...s.c.map((c, i) => [c, i, true]), ...s.t.map((p, i) => [p[p.length - 1], i, false]).filter(a => a[0] !== undefined)];
      for (const [c, i, cell] of tops) if (s.f[suit(c)] === rank(c)) { const o = fork(s, [c, 1, 'f']); o.f[suit(c)]++; if (cell) o.c.splice(i, 1); else o.t[i] = s.t[i].slice(0, -1); if (safe(s, c)) { sure = o; break; } add(o); }
      if (sure) { const k = key(sure); if (!seen.has(k)) { seen.add(k); push(sure); } continue; }
      const cells = 4 - s.c.length, gaps = s.t.filter(p => !p.length).length, gap = s.t.findIndex(p => !p.length);
      s.c.forEach((c, i) => { s.t.forEach((p, j) => { if (p.length ? linked(p[p.length - 1], c) : j === gap) { const o = fork(s, [c, 1, p.length ? p[p.length - 1] : 'e']); o.c.splice(i, 1); o.t[j] = [...p, c]; add(o); } }); });
      s.t.forEach((p, i) => {
        if (!p.length) return; const r = run(p);
        s.t.forEach((d, j) => {
          if (i === j) return;
          if (d.length) { const top = d[d.length - 1], m = rank(top) - rank(p[p.length - 1]); if (m < 1 || m > r || m > (cells + 1) * 2 ** gaps || !linked(top, p[p.length - m])) return; const o = fork(s, [p[p.length - m], m, top]); o.t[i] = p.slice(0, -m); o.t[j] = [...d, ...p.slice(-m)]; add(o); }
          else if (j === gap) { const most = Math.min(r, (cells + 1) * 2 ** (gaps - 1)); for (const m of new Set([most, 1])) if (m < p.length) { const o = fork(s, [p[p.length - m], m, 'e']); o.t[i] = p.slice(0, -m); o.t[j] = p.slice(-m); add(o); } }
        });
        if (cells) { const o = fork(s, [p[p.length - 1], 1, 'c']); o.t[i] = p.slice(0, -1); o.c.push(p[p.length - 1]); add(o); }
      });
      next.forEach(push);
    }
    return null;
  }
  // Turns a solver step into a move on the real table.
  function real(s, [c, n, to]) {
    const all = [...s.t.map((p, i) => ['t' + i, p]), ...s.c.map((p, i) => ['c' + i, p])], from = all.find(([, p]) => p.includes(c))[0];
    const dest = to === 'f' ? ['f0', 'f1', 'f2', 'f3'].find(id => canMove(s, from, n, id)) : to === 'c' ? 'c' + s.c.findIndex(p => !p.length) : to === 'e' ? 't' + s.t.findIndex(p => !p.length) : all.find(([, p]) => p[p.length - 1] === to)[0];
    return { from, n, to: dest };
  }
  // The first step of a way to win. lost: true when none was found; then the move is only a sensible one, if there is any.
  function hint(s, limit) {
    const l = solve(s, limit); if (l && l.length) return real(s, l[0]);
    for (const from of [...COLS.map(i => 't' + i), 'c0', 'c1', 'c2', 'c3']) { const p = pile(s, from); if (!p.length) continue; for (let n = from[0] === 't' ? run(p) : 1; n; n--) { const to = best(s, from, n); if (to) return { from, n, to, lost: true }; } }
    return null;
  }
  const api = { LOST, suit, rank, red, deal, pile, canLift, canMove, move, best, won, canFinish, finishMove, solve, real, hint };
  if (typeof module !== 'undefined') module.exports = api; else root.FreeCell = api;
})(this);
