// Sudoku: solver, and puzzles that always have exactly one answer. A grid is 81 numbers, 0 = empty.
(function (root) {
  const PEERS = [...Array(81).keys()].map(i => { const r = (i / 9) | 0, c = i % 9, o = []; for (let j = 0; j < 81; j++) { const a = (j / 9) | 0, b = j % 9; if (j !== i && (a === r || b === c || (((a / 3) | 0) === ((r / 3) | 0) && ((b / 3) | 0) === ((c / 3) | 0)))) o.push(j); } return o; });
  const UNITS = []; for (let i = 0; i < 9; i++) { UNITS.push([...Array(9).keys()].map(k => i * 9 + k), [...Array(9).keys()].map(k => k * 9 + i), [...Array(9).keys()].map(k => ((i / 3) | 0) * 27 + (i % 3) * 3 + ((k / 3) | 0) * 9 + k % 3)); }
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
  const LINES = UNITS.filter((_, k) => k % 3 < 2), BOXES = UNITS.filter((_, k) => k % 3 === 2), sees = PEERS.map(p => new Set(p));
  const digits = m => { const o = []; for (let v = 1; v < 10; v++) if (m >> v & 1) o.push(v); return o; };
  const cut = (c, cells, m) => cells.filter(i => c[i] & m).map(i => [i, c[i] & m]);
  const picks = (l, k) => k ? l.flatMap((x, i) => picks(l.slice(i + 1), k - 1).map(r => [x, ...r])) : [[]];
  const WAYS = [
    function* locked(c) { // a number that a box keeps in one line, or a line keeps in one box
      for (const [from, to] of [[BOXES, LINES], [LINES, BOXES]]) for (const u of from) for (let v = 1; v < 10; v++) {
        const at = u.filter(i => c[i] >> v & 1); if (at.length < 2 || at.length > 3) continue; const w = to.find(w => at.every(i => w.includes(i))); if (!w) continue;
        const out = cut(c, w.filter(i => !u.includes(i)), 1 << v); if (out.length) yield { how: from === BOXES ? 'boxline' : 'linebox', v: [v], cells: at, out, unit: u, other: w };
      }
    },
    function* naked(c, k = 2) { // k cells that share the same k numbers
      for (const u of UNITS) { const open = u.filter(i => c[i] && bits(c[i]) <= k); for (const p of picks(open, k)) { const m = p.reduce((a, i) => a | c[i], 0); if (bits(m) !== k) continue; const out = cut(c, u.filter(i => !p.includes(i)), m); if (out.length) yield { how: 'naked', v: digits(m), cells: p, out, unit: u }; } }
    },
    function* hidden(c) { // two numbers that fit only the same two cells
      for (const u of UNITS) for (const [a, b] of picks([1, 2, 3, 4, 5, 6, 7, 8, 9], 2)) { const m = 1 << a | 1 << b, at = u.filter(i => c[i] & m); if (at.length !== 2 || !at.every(i => (c[i] & m) === m)) continue; const out = cut(c, at, 1022 & ~m); if (out.length) yield { how: 'hidden', v: [a, b], cells: at, out, unit: u }; }
    },
    function* triple(c) { yield* WAYS[1](c, 3); },
    function* wing(c) { // a number that lies in the same two places in two lines
      for (const side of [0, 1]) for (let v = 1; v < 10; v++) { const l = LINES.filter((_, k) => k % 2 === side).map(u => u.filter(i => c[i] >> v & 1)).filter(a => a.length === 2), pos = i => side ? (i / 9) | 0 : i % 9;
        for (const [a, b] of picks(l, 2)) if (pos(a[0]) === pos(b[0]) && pos(a[1]) === pos(b[1])) { const cells = [...a, ...b], cross = LINES.filter((_, k) => k % 2 !== side), out = cut(c, [cross[pos(a[0])], cross[pos(a[1])]].flat().filter(i => !cells.includes(i)), 1 << v); if (out.length) yield { how: 'wing', v: [v], cells, out }; } }
    },
    function* bent(c) { // three cells with two numbers each, joined by the middle one
      for (let p = 0; p < 81; p++) if (bits(c[p]) === 2) for (const [a, b] of picks(PEERS[p].filter(i => bits(c[i]) === 2), 2)) { const z = c[a] & c[b]; if (bits(z) !== 1 || c[p] & z || ((c[a] | c[b]) & ~z) !== c[p]) continue; const out = cut(c, PEERS[a].filter(i => sees[b].has(i) && i !== p), z); if (out.length) yield { how: 'bent', v: digits(z), cells: [p, a, b], out }; }
    }
  ];
  const TIER = { boxline: 2, linebox: 2, naked: 2, hidden: 3, triple: 3, wing: 4, bent: 4 };
  const start = g => g.map((v, i) => v ? 0 : options(g, i));
  function sure(g, c) { // a cell with one number left, or a number with one place left
    for (const [k, u] of UNITS.entries()) for (let v = 1; v < 10; v++) { if (u.some(i => g[i] === v)) continue; const at = u.filter(i => c[i] >> v & 1); if (at.length === 1 && k % 3 === 2) return { i: at[0], v, how: 'unit', unit: u, name: 'box' }; }
    for (let i = 0; i < 81; i++) if (!g[i] && bits(c[i]) === 1) return { i, v: low(c[i]), how: 'cell' };
    for (const [k, u] of UNITS.entries()) for (let v = 1; v < 10; v++) { if (u.some(i => g[i] === v)) continue; const at = u.filter(i => c[i] >> v & 1); if (at.length === 1) return { i: at[0], v, how: 'unit', unit: u, name: ['row', 'column', 'box'][k % 3] }; }
    return null;
  }
  const without = (c, w) => { const o = c.slice(); w.out.forEach(([i, m]) => { o[i] &= ~m; }); return o; };
  // The easiest next number, with the thinking that leads to it: { i, v, how, unit, name, why: [steps that cross numbers out] }.
  function explain(g) {
    let c = start(g); const s = sure(g, c); if (s) return { ...s, why: [] };
    for (const way of WAYS) for (const w of way(c)) { const n = sure(g, without(c, w)); if (n) return { ...n, why: [w] }; } // one such step is enough
    const why = []; for (;;) { let w; for (const way of WAYS) { w = way(c).next().value; if (w) break; } if (!w) return null; why.push(w); c = without(c, w); const n = sure(g, c); if (n) return { ...n, why }; }
  }
  // Solves by thinking alone. Gives how hard it was: 1 for only the simple steps, up to 4. 0 means it needs a guess.
  function grade(grid) {
    const g = grid.slice(); let c = start(g), hard = 1;
    for (;;) {
      const s = sure(g, c); if (s) { g[s.i] = s.v; c[s.i] = 0; for (const p of PEERS[s.i]) c[p] &= ~(1 << s.v); continue; }
      if (g.every(Boolean)) return hard; let w, k = 0; for (; k < WAYS.length; k++) { w = WAYS[k](c).next().value; if (w) break; } if (!w) return 0;
      hard = Math.max(hard, k === 3 ? 3 : TIER[w.how]); c = without(c, w);
    }
  }
  const LEVELS = { easy: 40, medium: 32, hard: 27, expert: 24 }; // numbers shown
  function make(level, rnd) {
    for (let go = 0; ; go++) {
      const o = {}; solve(Array(81).fill(0), 1, rnd, o);
      const g = o.grid.slice(), order = [...Array(41).keys()]; for (let i = 40; i > 0; i--) { const j = (rnd() * (i + 1)) | 0; [order[i], order[j]] = [order[j], order[i]]; }
      let left = 81;
      for (const i of order) { // take numbers away in opposite pairs, as printed puzzles do
        const n = i === 40 ? 1 : 2; if (left - n < LEVELS[level]) continue;
        const a = g[i], b = g[80 - i]; g[i] = g[80 - i] = 0;
        if (level === 'expert' ? grade(g) : simple(g)) left -= n; else { g[i] = a; g[80 - i] = b; }
      }
      const tier = level === 'expert' ? grade(g) : 1; if (level !== 'expert' || tier > 1 || go > 30) return { level, puzzle: g, answer: o.grid, tier };
    }
  }
  const clashes = g => [...Array(81).keys()].filter(i => g[i] && PEERS[i].some(p => g[p] === g[i]));
  const api = { PEERS, UNITS, solve, step, explain, grade, digits, make, clashes, options, LEVELS };
  if (typeof module !== 'undefined') module.exports = api; else root.Sudoku = api;
})(this);
