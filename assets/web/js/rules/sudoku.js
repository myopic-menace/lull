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
  const LEVELS = { easy: 40, medium: 32, hard: 27, expert: 24 }; // numbers shown; expert may need more than simple steps
  function make(level, rnd) {
    const o = {}; solve(Array(81).fill(0), 1, rnd, o);
    const g = o.grid.slice(), order = [...Array(41).keys()]; for (let i = 40; i > 0; i--) { const j = (rnd() * (i + 1)) | 0; [order[i], order[j]] = [order[j], order[i]]; }
    let left = 81;
    for (const i of order) { // take numbers away in opposite pairs, as printed puzzles do
      const n = i === 40 ? 1 : 2; if (left - n < LEVELS[level]) continue;
      const a = g[i], b = g[80 - i]; g[i] = g[80 - i] = 0;
      if (level === 'expert' ? solve(g) === 1 : simple(g)) left -= n; else { g[i] = a; g[80 - i] = b; }
    }
    return { level, puzzle: g, answer: o.grid };
  }
  const clashes = g => [...Array(81).keys()].filter(i => g[i] && PEERS[i].some(p => g[p] === g[i]));
  const api = { PEERS, solve, step, make, clashes, options, LEVELS };
  if (typeof module !== 'undefined') module.exports = api; else root.Sudoku = api;
})(this);
