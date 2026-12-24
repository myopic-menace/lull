// Sudoku: solver, and puzzles that always have exactly one answer. A grid is 81 numbers, 0 = empty.
// Three kinds: classic, diagonal (both long diagonals hold 1 to 9 too) and sums (cages of squares that add up to a number, no number twice in one).
(function (root) {
  function rules(kind = 'classic', cages = []) { // cages: [{ c: [cells], n: what they add up to }]
  const PEERS = [...Array(81).keys()].map(i => { const r = (i / 9) | 0, c = i % 9, o = []; for (let j = 0; j < 81; j++) { const a = (j / 9) | 0, b = j % 9; if (j !== i && (a === r || b === c || (((a / 3) | 0) === ((r / 3) | 0) && ((b / 3) | 0) === ((c / 3) | 0)))) o.push(j); } return o; });
  const UNITS = []; for (let i = 0; i < 9; i++) { UNITS.push([...Array(9).keys()].map(k => i * 9 + k), [...Array(9).keys()].map(k => k * 9 + i), [...Array(9).keys()].map(k => ((i / 3) | 0) * 27 + (i % 3) * 3 + ((k / 3) | 0) * 9 + k % 3)); }
  const NAMES = UNITS.map((_, k) => ['row', 'column', 'box'][k % 3]), extra = [];
  if (kind === 'diagonal') for (const d of [10, 8]) { const u = [...Array(9).keys()].map(k => (d === 8 ? 8 : 0) + k * d); extra.push(u); NAMES.push('diagonal'); }
  for (const u of [...extra, ...cages.map(k => k.c)]) for (const i of u) { for (const j of u) if (j !== i && !PEERS[i].includes(j)) PEERS[i].push(j); PEERS[i].sort((a, b) => a - b); }
  const LINES = UNITS.filter((_, k) => k % 3 < 2), BOXES = UNITS.filter((_, k) => k % 3 === 2), sees = PEERS.map(p => new Set(p)); UNITS.push(...extra);
  const bits = m => { let n = 0; while (m) { m &= m - 1; n++; } return n; }, low = m => 31 - Math.clz32(m & -m);
  const options = (g, i) => { let m = 1022; for (const p of PEERS[i]) m &= ~(1 << g[p]); return m; }; // bits 1..9
  // Counts answers up to max; the first one found is left in out.
  function solve(grid, max = 2, rnd, out = {}) {
    const g = grid.slice(); let n = 0;
    (function go() {
      let at = -1, m = 0, few = 10;
      for (let i = 0; i < 81; i++) if (!g[i]) { const o = options(g, i), k = bits(o); if (k < few) { few = k; at = i; m = o; if (k < 2) break; } }
      if (at < 0) { if (!n++) out.grid = g.slice(); return n >= max; }
      const v = []; while (m) { v.push(low(m)); m &= m - 1; } if (rnd) for (let i = v.length - 1; i > 0; i--) { const j = (rnd() * (i + 1)) | 0; [v[i], v[j]] = [v[j], v[i]]; }
      for (const x of v) { g[at] = x; if (go()) return true; } g[at] = 0; return false;
    })();
    return n;
  }
  // The next step a person could see: only one number fits a cell, or a number fits only one cell of a row, column or box.
  function step(g) {
    for (let i = 0; i < 81; i++) if (!g[i]) { const m = options(g, i); if (bits(m) === 1) return { i, v: low(m), how: 'cell' }; }
    for (const u of UNITS) for (let v = 1; v < 10; v++) { if (u.some(i => g[i] === v)) continue; const f = u.filter(i => !g[i] && options(g, i) & (1 << v)); if (f.length === 1) return { i: f[0], v, how: 'unit' }; }
    return null;
  }
  const simple = grid => { const g = grid.slice(); let s, unit = 0; while ((s = step(g))) { g[s.i] = s.v; if (s.how === 'unit') unit++; } return g.every(Boolean) ? { unit } : null; };
  // ---- solving as a person does. Every way of thinking takes the numbers still possible in each cell (c, bits 1..9) and gives what
  // it can cross out: { how, v, cells: the cells that show it, out: [[cell, bits]], unit }.
  const digits = m => { const o = []; for (let v = 1; v < 10; v++) if (m >> v & 1) o.push(v); return o; };
  const cut = (c, cells, m) => cells.filter(i => c[i] & m).map(i => [i, c[i] & m]);
  const picks = (l, k) => k ? l.flatMap((x, i) => picks(l.slice(i + 1), k - 1).map(r => [x, ...r])) : [[]];
  function* naked(c, g, k = 2) { // k cells that share the same k numbers
    for (const u of UNITS) { const open = u.filter(i => c[i] && bits(c[i]) <= k); for (const p of picks(open, k)) { const m = p.reduce((a, i) => a | c[i], 0); if (bits(m) !== k) continue; const out = cut(c, u.filter(i => !p.includes(i)), m); if (out.length) yield { how: 'naked', v: digits(m), cells: p, out, unit: u }; } }
  }
  const WAYS = [
    function* locked(c) { // a number that a box keeps in one line, or a line keeps in one box
      const lines = [...LINES, ...extra]; for (const [from, to] of [[BOXES, lines], [lines, BOXES]]) for (const u of from) for (let v = 1; v < 10; v++) {
        const at = u.filter(i => c[i] >> v & 1); if (at.length < 2 || at.length > 3) continue; const w = to.find(w => at.every(i => w.includes(i))); if (!w) continue;
        const out = cut(c, w.filter(i => !u.includes(i)), 1 << v); if (out.length) yield { how: from === BOXES ? 'boxline' : 'linebox', v: [v], cells: at, out, unit: u, other: w };
      }
    },
    naked,
    function* hidden(c) { // two numbers that fit only the same two cells
      for (const u of UNITS) for (const [a, b] of picks([1, 2, 3, 4, 5, 6, 7, 8, 9], 2)) { const m = 1 << a | 1 << b, at = u.filter(i => c[i] & m); if (at.length !== 2 || !at.every(i => (c[i] & m) === m)) continue; const out = cut(c, at, 1022 & ~m); if (out.length) yield { how: 'hidden', v: [a, b], cells: at, out, unit: u }; }
    },
    function* triple(c) { yield* naked(c, 0, 3); },
    function* wing(c) { // a number that lies in the same two places in two lines
      for (const side of [0, 1]) for (let v = 1; v < 10; v++) { const l = LINES.filter((_, k) => k % 2 === side).map(u => u.filter(i => c[i] >> v & 1)).filter(a => a.length === 2), pos = i => side ? (i / 9) | 0 : i % 9;
        for (const [a, b] of picks(l, 2)) if (pos(a[0]) === pos(b[0]) && pos(a[1]) === pos(b[1])) { const cells = [...a, ...b], cross = LINES.filter((_, k) => k % 2 !== side), out = cut(c, [cross[pos(a[0])], cross[pos(a[1])]].flat().filter(i => !cells.includes(i)), 1 << v); if (out.length) yield { how: 'wing', v: [v], cells, out }; } }
    },
    function* bent(c) { // three cells with two numbers each, joined by the middle one
      for (let p = 0; p < 81; p++) if (bits(c[p]) === 2) for (const [a, b] of picks(PEERS[p].filter(i => bits(c[i]) === 2), 2)) { const z = c[a] & c[b]; if (bits(z) !== 1 || c[p] & z || ((c[a] | c[b]) & ~z) !== c[p]) continue; const out = cut(c, PEERS[a].filter(i => sees[b].has(i) && i !== p), z); if (out.length) yield { how: 'bent', v: digits(z), cells: [p, a, b], out }; }
    }
  ];
  // Squares whose sum is known: every cage, and what is left over (or sticks out) when a row, column or box, which adds up to 45, is filled with cages.
  const SUMS = cages.map(k => ({ how: 'cage', c: k.c, n: k.n }));
  if (cages.length) UNITS.forEach(u => {
    const at = new Set(u), full = cages.filter(k => k.c.every(i => at.has(i))), some = cages.filter(k => k.c.some(i => at.has(i))), sum = l => l.reduce((a, k) => a + k.n, 0), inside = new Set(full.flatMap(k => k.c));
    const left = u.filter(i => !inside.has(i)), over = some.flatMap(k => k.c).filter(i => !at.has(i));
    if (left.length && left.length < 4 && full.length) SUMS.push({ how: 'left', c: left, n: 45 - sum(full), unit: u }); if (over.length && over.length < 4) SUMS.push({ how: 'over', c: over, n: sum(some) - 45, unit: u });
  });
  function* sums(c, g, most = 5) { // what can't be part of any way to make the sum
    for (const [id, k] of SUMS.entries()) {
      const open = k.c.filter(i => !g[i]); if (!open.length || open.length > most) continue; const rest = k.n - k.c.reduce((a, i) => a + g[i], 0), can = open.map(() => 0), v = [];
      (function go(j, left) { if (j === open.length) { if (!left) v.forEach((x, a) => { can[a] |= 1 << x; }); return; } const i = open[j], last = open.length - 1 - j; for (let m = c[i]; m; m &= m - 1) { const x = low(m); if (x > left - last || (!last && x !== left)) continue; if (v.some((y, a) => y === x && sees[i].has(open[a]))) continue; v[j] = x; go(j + 1, left - x); v.length = j; } })(0, rest);
      const out = open.map((i, a) => [i, c[i] & ~can[a]]).filter(x => x[1]); if (out.length) yield { how: k.how, id, v: digits(can.reduce((a, b) => a | b, 0)), n: k.n, cells: k.c, out, unit: k.unit };
    }
  }
  if (cages.length) WAYS.unshift(sums);
  const TIER = { cage: 1, left: 2, over: 3, boxline: 2, linebox: 2, naked: 2, hidden: 3, triple: 3, wing: 4, bent: 4 };
  const tier = (k, w) => WAYS[k].name === 'triple' ? 3 : TIER[w.how];
  const start = g => g.map((v, i) => v ? 0 : options(g, i));
  function sure(g, c) { // a cell with one number left, or a number with one place left
    for (const [k, u] of UNITS.entries()) for (let v = 1; v < 10; v++) { if (u.some(i => g[i] === v)) continue; const at = u.filter(i => c[i] >> v & 1); if (at.length === 1 && k % 3 === 2) return { i: at[0], v, how: 'unit', unit: u, name: 'box' }; }
    for (let i = 0; i < 81; i++) if (!g[i] && bits(c[i]) === 1) return { i, v: low(c[i]), how: 'cell' };
    for (const [k, u] of UNITS.entries()) for (let v = 1; v < 10; v++) { if (u.some(i => g[i] === v)) continue; const at = u.filter(i => c[i] >> v & 1); if (at.length === 1) return { i: at[0], v, how: 'unit', unit: u, name: NAMES[k] }; }
    return null;
  }
  const without = (c, w) => { const o = c.slice(); w.out.forEach(([i, m]) => { o[i] &= ~m; }); return o; };
  // Leaves out every step the last one doesn't need, so a hint is as short as it can be.
  function shorter(g, why, n) {
    const again = (c, w) => { for (const way of WAYS) for (const x of way(c, g)) if (x.how === w.how && x.id === w.id && '' + x.cells === '' + w.cells && (w.id !== undefined || '' + x.v === '' + w.v)) return x; return null; };
    for (let k = why.length - 1; k >= 0; k--) { let c = start(g); const l = []; for (const [j, w] of why.entries()) if (j !== k) { const x = again(c, w); if (x) { l.push(x); c = without(c, x); } } const m = sure(g, c); if (m && m.i === n.i && m.v === n.v) { why = l; n = m; } }
    return { ...n, why };
  }
  // The easiest next number, with the thinking that leads to it: { i, v, how, unit, name, why: [steps that cross numbers out] }.
  function explain(g) {
    let c = start(g); const s = sure(g, c); if (s) return { ...s, why: [] };
    for (const way of WAYS) for (const w of way(c, g)) { const n = sure(g, without(c, w)); if (n) return { ...n, why: [w] }; } // one such step is enough
    const why = []; for (;;) { let w; for (const way of WAYS) { w = way(c, g).next().value; if (w) break; } if (!w) return null; why.push(w); c = without(c, w); const n = sure(g, c); if (n) return shorter(g, why, n); }
  }
  // Solves by thinking alone. Gives how hard it was: 1 for only the simple steps, up to 4. 0 means it needs a guess.
  // help(g): asked when stuck, gives a square that has been filled in for you, or -1 to give up. top: the hardest thinking allowed.
  function grade(grid) { return think(grid, 4); }
  function think(grid, top, help) {
    const g = grid.slice(); let c = start(g), hard = 1;
    for (;;) {
      const s = sure(g, c); if (s) { g[s.i] = s.v; c[s.i] = 0; for (const p of PEERS[s.i]) c[p] &= ~(1 << s.v); continue; }
      if (g.every(Boolean)) return hard; let w, k = 0; for (; k < WAYS.length; k++) { w = null; for (const x of WAYS[k](c, g)) if (tier(k, x) <= top) { w = x; break; } if (w) break; }
      if (!w) { const i = help ? help(g) : -1; if (i < 0) return 0; const m = grid[i]; g[i] = m; c[i] = 0; for (const p of PEERS[i]) c[p] &= ~(1 << m); continue; }
      hard = Math.max(hard, tier(k, w)); c = without(c, w);
    }
  }
  const LEVELS = kind === 'diagonal' ? { easy: 36, medium: 28, hard: 23, expert: 19 } : { easy: 40, medium: 32, hard: 27, expert: 24 }; // numbers shown
  // deeper: Hard asks for one step more than the simple ones. The puzzles of the day were made without, and must stay as they are.
  function make(level, rnd, deeper) {
    const more = deeper && level === 'hard';
    for (let go = 0; ; go++) {
      const o = {}; solve(Array(81).fill(0), 1, rnd, o);
      const g = o.grid.slice(), order = [...Array(41).keys()]; for (let i = 40; i > 0; i--) { const j = (rnd() * (i + 1)) | 0; [order[i], order[j]] = [order[j], order[i]]; }
      let left = 81;
      for (const i of order) { // take numbers away in opposite pairs, as printed puzzles do
        const n = i === 40 ? 1 : 2; if (left - n < LEVELS[level]) continue;
        const a = g[i], b = g[80 - i]; g[i] = g[80 - i] = 0;
        if (level === 'expert' ? grade(g) : more ? think(g, 2) : simple(g)) left -= n; else { g[i] = a; g[80 - i] = b; }
      }
      const tier = level === 'expert' || more ? grade(g) : 1; if ((level !== 'expert' && !more) || tier > 1 || go > 30) return { level, ...(kind === 'classic' ? {} : { kind }), puzzle: g, answer: o.grid, tier };
    }
  }
  const wrong = g => new Set(cages.filter(k => k.c.every(i => g[i]) && k.c.reduce((a, i) => a + g[i], 0) !== k.n).flatMap(k => k.c)); // full, but not the right sum
  const clashes = g => { const w = wrong(g); return [...Array(81).keys()].filter(i => g[i] && (w.has(i) || PEERS[i].some(p => g[p] === g[i]))); };
  // What is still possible in every square, as anyone would note it down: the sums of the cages count too.
  const notes = g => { let c = start(g); for (const w of sums(start(g), g)) if (w.how === 'cage') c = without(c, w); return c.map(digits); };
  return { kind, cages, PEERS, UNITS, solve, step, explain, grade, think, digits, make, clashes, options, notes, start, sure, without, ways: WAYS, LEVELS };
  }
  const classic = rules(), diagonal = rules('diagonal');
  // ---- sums
  const beside = i => [i % 9 ? i - 1 : -1, i % 9 < 8 ? i + 1 : -1, i - 9, i + 9].filter(j => j >= 0 && j < 81);
  function fence(a, sizes, rnd) { // cuts the board into cages without the same number twice
    const own = Array(81).fill(-1), cages = [], any = l => l[(rnd() * l.length) | 0], fits = (k, i) => !k.c.some(j => a[j] === a[i]), order = [...Array(81).keys()]; for (let i = 80; i > 0; i--) { const j = (rnd() * (i + 1)) | 0; [order[i], order[j]] = [order[j], order[i]]; }
    for (const i of order) if (own[i] < 0) { const k = { c: [i] }, size = any(sizes); own[i] = cages.push(k) - 1; while (k.c.length < size) { const l = k.c.flatMap(beside).filter(j => own[j] < 0 && fits(k, j)); if (!l.length) break; const j = any(l); own[j] = own[i]; k.c.push(j); } }
    for (const k of cages) if (k.c.length === 1) { const i = k.c[0], to = beside(i).map(j => cages[own[j]]).filter(q => q !== k && q.c.length && q.c.length < 5 && fits(q, i)).sort((x, y) => x.c.length - y.c.length)[0]; if (to) { to.c.push(i); own[i] = cages.indexOf(to); k.c = []; } }
    return cages.filter(k => k.c.length).map(k => ({ c: k.c.sort((x, y) => x - y), n: k.c.reduce((x, i) => x + a[i], 0) }));
  }
  // shown: numbers given at the start. ways: how much thinking it may ask for. more: how many numbers may be added where that gets stuck.
  const SUM_LEVELS = { easy: { shown: 22, sizes: [2, 2, 3], top: 1, more: 14 }, medium: { shown: 10, sizes: [2, 2, 3, 3], top: 2, more: 8 }, hard: { shown: 3, sizes: [2, 3, 3, 4], top: 3, more: 4 }, expert: { shown: 0, sizes: [2, 3, 3, 4], top: 4, more: 2 } };
  function makeSums(level, rnd, deeper) { // deeper: Medium looks for one that asks for more than Easy does
    const L = SUM_LEVELS[level]; let best = null;
    for (let go = 0; ; go++) {
      const o = {}; classic.solve(Array(81).fill(0), 1, rnd, o); const a = o.grid, cages = fence(a, L.sizes, rnd), R = rules('sums', cages), p = Array(81).fill(0), any = l => l[(rnd() * l.length) | 0];
      for (const k of cages) if (k.c.length === 1) p[k.c[0]] = 0; for (let n = 0; n < L.shown;) { const i = (rnd() * 81) | 0; if (!p[i]) { p[i] = a[i]; n++; } }
      const done = R.think(p, L.top, g => { if (best && added(p, L) >= best.more) return -1; const i = any(g.flatMap((v, j) => v ? [] : [j])); return (p[i] = a[i], i); });
      const more = p.filter(Boolean).length - L.shown; if (deeper && level === 'medium' && done === 1 && go < 25) continue; if (done && (!best || more < best.more)) best = { more, v: { level, kind: 'sums', cages, puzzle: p, answer: a, tier: done } };
      if (best && (best.more <= L.more || go > 25)) return best.v;
    }
  }
  const added = (p, L) => p.filter(Boolean).length - L.shown;
  // The rules for a saved game.
  let last = null; const of = p => p.kind === 'sums' ? last && last.cages === p.cages ? last : last = rules('sums', p.cages) : p.kind === 'diagonal' ? diagonal : classic;
  const api = { ...classic, of, make: (level, rnd, kind, deeper) => kind === 'sums' ? makeSums(level, rnd, deeper) : (kind === 'diagonal' ? diagonal : classic).make(level, rnd, deeper) };
  if (typeof module !== 'undefined') module.exports = api; else root.Sudoku = api;
})(this);
