// TriPeaks and Pyramid: 28 cards in a shape, each held down by the two that lie on it, and 24 in the deck.
// Cards as in solitaire.js. Piles: "t0".."t27" the places in the shape, "s" the deck, "w" the open cards, "f" what is cleared away.
(function (root) {
  const rank = c => c % 13, ALL = [...Array(28).keys()];
  const OVER = { // the places that lie on each place
    peaks: ALL.map(i => i < 3 ? [3 + 2 * i, 4 + 2 * i] : i < 9 ? [9 + ((i - 3) >> 1) * 3 + (i - 3) % 2, 10 + ((i - 3) >> 1) * 3 + (i - 3) % 2] : i < 18 ? [i + 9, i + 10] : []),
    pyramid: ALL.map(i => { const r = Math.floor((Math.sqrt(8 * i + 1) - 1) / 2); return r < 6 ? [i + r + 1, i + r + 2] : []; })
  };
  const next = (a, b) => { const d = Math.abs(rank(a) - rank(b)); return d === 1 || d === 12; }; // one apart, and an ace goes with a king
  const pair = (a, b) => rank(a) + rank(b) === 11; // together 13: queen and ace, jack and two, and so on
  const king = c => rank(c) === 12;
  function make(kind) {
    const over = OVER[kind], tri = kind === 'peaks', TRIPS = 3; // Pyramid goes through the deck three times
    function deal(seed, random) {
      const d = [...Array(52).keys()], r = random(seed); for (let i = 51; i > 0; i--) { const j = Math.floor(r() * (i + 1)); [d[i], d[j]] = [d[j], d[i]]; }
      const s = { seed, t: ALL.map(i => [d[i]]), s: d.slice(28), w: [], f: [], trip: 1, chain: 0, score: 0, moves: 0 }; if (tri) s.w.push(s.s.pop()); return s;
    }
    const copy = s => ({ ...s, t: s.t.map(p => p.slice()), s: s.s.slice(), w: s.w.slice(), f: s.f.slice() });
    const pile = (s, id) => id[0] === 't' ? s.t[+id.slice(1)] : s[id];
    const free = (s, i) => s.t[i].length > 0 && over[i].every(j => !s.t[j].length);
    const top = (s, id) => { const p = pile(s, id); return p[p.length - 1]; };
    const canLift = (s, from, n = 1) => n === 1 && (from[0] === 't' ? free(s, +from.slice(1)) : from === 'w' && !tri && s.w.length > 0);
    function canMove(s, from, n, to) {
      if (from === to || !canLift(s, from, n)) return false; const c = top(s, from);
      if (tri) return to === 'w' && next(c, top(s, 'w')); if (king(c)) return to === 'f'; return to !== 'f' && canLift(s, to) && pair(c, top(s, to));
    }
    function move(s, from, n, to) {
      if (!canMove(s, from, n, to)) return null; const o = copy(s), c = pile(o, from).pop(); o.moves++;
      if (tri) { o.w.push(c); o.chain++; o.score += 10 * o.chain; } // a row of cards without the deck is worth more and more
      else { o.f.push(c); if (to !== 'f') o.f.push(pile(o, to).pop()); o.score += to === 'f' ? 10 : 20; }
      return o;
    }
    function draw(s) {
      if (!s.s.length && (tri || s.trip >= TRIPS || !s.w.length)) return null; const o = copy(s); o.moves++; o.chain = 0;
      if (!o.s.length) { o.s = o.w.reverse(); o.w = []; o.trip++; } else o.w.push(o.s.pop()); return o;
    }
    const places = tri ? ['w'] : [...ALL.map(i => 't' + i), 'w', 'f'], best = (s, from, n = 1) => places.find(to => canMove(s, from, n, to)) || null;
    const moves = s => { const l = []; for (const from of [...ALL.map(i => 't' + i), 'w']) if (canLift(s, from)) for (const to of places) if ((to === 'w' || to === 'f' || from === 'w' || +from.slice(1) < +to.slice(1)) && canMove(s, from, 1, to)) l.push({ from, n: 1, to }); return l; };
    const won = s => s.t.every(p => !p.length);
    // Looks for a way to clear the shape. Gives the moves ({ from, n, to } or { draw: true }), false when there is none, or null when it had to stop.
    function solve(s0, limit = 60000, stop = () => false) {
      const card = s0.t.map(p => p[0]), has = s0.t.reduce((m, p, i) => p.length ? m | 1 << i : m, 0), deck = [...s0.w, ...s0.s.slice().reverse()], seen = new Set(), way = []; let left = limit, cut = false;
      const above = over.map(l => l.reduce((m, j) => m | 1 << j, 0)), open = m => ALL.filter(i => m >> i & 1 && !(m & above[i]));
      if (tri) {
        const go = (m, at, w) => { // at: how many of the deck are used, w: the open card
          if (!m) return true; const key = m + ',' + at + ',' + rank(w); if (seen.has(key)) return false; if (left-- < 0 || (left % 512 === 0 && stop())) { cut = true; return false; } seen.add(key);
          const l = open(m).filter(i => next(card[i], w)); for (const i of l) { way.push({ from: 't' + i, n: 1, to: 'w' }); if (go(m & ~(1 << i), at, card[i])) return true; way.pop(); if (cut) return false; }
          if (at < s0.s.length) { way.push({ draw: true }); if (go(m, at + 1, s0.s[s0.s.length - 1 - at])) return true; way.pop(); } return false;
        };
        return go(has, 0, top(s0, 'w')) ? way : cut ? null : false;
      }
      const go = (m, gone, at, trip) => { // gone: cards of the deck already paired, at: how many of the deck lie open
        if (!m) return true; let p = at - 1; while (p >= 0 && gone >> p & 1) p--; const key = m + ',' + gone + ',' + p + ',' + at + ',' + trip;
        if (seen.has(key)) return false; if (left-- < 0 || (left % 512 === 0 && stop())) { cut = true; return false; } seen.add(key);
        const l = open(m), k = l.find(i => king(card[i])); // a free king is always right to clear
        if (k !== undefined) { way.push({ from: 't' + k, n: 1, to: 'f' }); if (go(m & ~(1 << k), gone, at, trip)) return true; way.pop(); return false; }
        if (p >= 0 && king(deck[p])) { way.push({ from: 'w', n: 1, to: 'f' }); if (go(m, gone | 1 << p, at, trip)) return true; way.pop(); return false; }
        for (let a = 0; a < l.length; a++) for (let b = a + 1; b < l.length; b++) if (pair(card[l[a]], card[l[b]])) { way.push({ from: 't' + l[a], n: 1, to: 't' + l[b] }); if (go(m & ~(1 << l[a] | 1 << l[b]), gone, at, trip)) return true; way.pop(); if (cut) return false; }
        if (p >= 0) for (const i of l) if (pair(card[i], deck[p])) { way.push({ from: 't' + i, n: 1, to: 'w' }); if (go(m & ~(1 << i), gone | 1 << p, at, trip)) return true; way.pop(); if (cut) return false; }
        let q = at; while (q < deck.length && gone >> q & 1) q++;
        if (q < deck.length) { way.push({ draw: true }); if (go(m, gone, q + 1, trip)) return true; way.pop(); } else if (trip < TRIPS && p >= 0) { way.push({ draw: true }); if (go(m, gone, 0, trip + 1)) return true; way.pop(); }
        return false;
      };
      return go(has, 0, s0.w.length, s0.trip) ? way : cut ? null : false;
    }
    function hint(s, limit, stop) {
      const l = solve(s, limit, stop); if (l && l.length) return l[0]; const m = moves(s)[0] || (draw(s) ? { draw: true } : null); return m && l === false ? { ...m, lost: true } : m;
    }
    return { kind, over, rank, deal, pile, free, canLift, canMove, move, draw, best, moves, won, solve, hint, TRIPS };
  }
  const api = { TriPeaks: make('peaks'), Pyramid: make('pyramid') };
  if (typeof module !== 'undefined') module.exports = api; else Object.assign(root, api);
})(this);
