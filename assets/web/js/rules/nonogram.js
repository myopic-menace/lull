// Nonogram. A picture is an array of strings, "#" filled and "." empty. Cells while solving: 0 unknown, 1 filled, 2 empty.
(function (root) {
  const runs = a => { const o = []; let n = 0; for (const f of a) { if (f) n++; else if (n) { o.push(n); n = 0; } } if (n) o.push(n); return o; };
  function clues(pic) { const g = pic.map(r => [...r].map(c => c === '#')); return { rows: g.map(runs), cols: g[0].map((_, x) => runs(g.map(r => r[x]))) }; }
  // What is certain in one line. Returns the new line, or null if the line can't work.
  function line(clue, cells) {
    const n = cells.length, k = clue.length, memo = new Map(), can1 = Array(n).fill(false), can2 = Array(n).fill(false);
    const fits = (i, c) => { // can clues c.. be placed from cell i on?
      const key = i * 64 + c; if (memo.has(key)) return memo.get(key);
      let ok = false;
      if (i >= n) ok = c === k;
      else {
        if (cells[i] !== 1 && fits(i + 1, c)) { can2[i] = true; ok = true; }
        if (c < k && i + clue[c] <= n) { const e = i + clue[c]; let free = e === n || cells[e] !== 1; for (let j = i; free && j < e; j++) if (cells[j] === 2) free = false; if (free && fits(Math.min(n, e + 1), c + 1)) { for (let j = i; j < e; j++) can1[j] = true; if (e < n) can2[e] = true; ok = true; } }
      }
      memo.set(key, ok); return ok;
    };
    return fits(0, 0) ? cells.map((_, i) => can1[i] && can2[i] ? 0 : can1[i] ? 1 : 2) : null;
  }
  // Solves by certainty alone, never a guess. done is true only when the picture is the one and only answer.
  function solve(c) {
    const h = c.rows.length, w = c.cols.length, g = Array.from({ length: h }, () => Array(w).fill(0)); let change = true, rounds = 0;
    while (change) {
      change = false; rounds++;
      for (let y = 0; y < h; y++) { const l = line(c.rows[y], g[y]); if (!l) return { ok: false }; if (l.some((v, x) => v !== g[y][x])) { g[y] = l; change = true; } }
      for (let x = 0; x < w; x++) { const l = line(c.cols[x], g.map(r => r[x])); if (!l) return { ok: false }; l.forEach((v, y) => { if (v !== g[y][x]) { g[y][x] = v; change = true; } }); }
    }
    return { ok: true, done: g.every(r => r.every(Boolean)), grid: g, rounds };
  }
  // Solved means every clue matches, so another valid answer also counts.
  const solved = (c, g) => c.rows.every((r, y) => '' + r === '' + runs(g[y].map(v => v === 1))) && c.cols.every((r, x) => '' + r === '' + runs(g.map(l => l[x] === 1)));
  const lineDone = (clue, cells) => '' + clue === '' + runs(cells.map(v => v === 1));
  // Which of a line's clues are surely done: counted in from both ends, over squares that are already known.
  function doneClues(clue, cells) {
    if (lineDone(clue, cells)) return clue.map(() => true);
    const from = (k, l) => { let i = 0, n = 0; while (i < l.length && l[i]) { if (l[i] === 2) { i++; continue; } let e = i; while (l[e] === 1) e++; if (l[e] === 0 || e - i !== k[n]) break; n++; i = e; } return n; };
    const a = from(clue, cells), b = from([...clue].reverse(), [...cells].reverse()); return clue.map((_, i) => i < a || i >= clue.length - b);
  }
  const hint = (c, g) => { for (let y = 0; y < g.length; y++) { const l = line(c.rows[y], g[y]); if (l) { const x = l.findIndex((v, i) => v && !g[y][i]); if (x >= 0) return { x, y, v: l[x] }; } } for (let x = 0; x < g[0].length; x++) { const l = line(c.cols[x], g.map(r => r[x])); if (l) { const y = l.findIndex((v, i) => v && !g[i][x]); if (y >= 0) return { x, y, v: l[y] }; } } return null; };
  // What can be worked out next, and from which line: { row or col, at, v, cells: [[x, y]], how }. Lines that need the least thought come first.
  // how: 'full' all its squares are found, 'fit' its groups only just fit, 'one' a single group that has to cover the middle, 'reach' too far from any group, 'any' true in every way to fill the line.
  function reason(c, g) {
    const found = []; let at = 0;
    for (const [kind, clues, get] of [['row', c.rows, i => g[i]], ['col', c.cols, i => g.map(r => r[i])]]) clues.forEach((k, i) => {
      const now = get(i), l = line(k, now); if (!l) return; const fresh = l.map((v, j) => v && !now[j] ? v : 0), n = now.length, need = k.reduce((a, b) => a + b, 0) + k.length - 1; at++;
      for (const v of [1, 2]) {
        const cells = fresh.flatMap((x, j) => x === v ? [j] : []); if (!cells.length) continue;
        const how = v === 2 && lineDone(k, now) ? 'full' : v === 1 && need === n ? 'fit' : k.length === 1 ? (v === 1 ? 'one' : 'reach') : 'any';
        found.push({ kind, at: i, v, how, clue: k, cells: cells.map(j => kind === 'row' ? [j, i] : [i, j]), cost: { full: 0, fit: 1, one: 2, reach: 3, any: 4 }[how] * 100 + (how === 'any' ? n - need + k.length * 2 : 0) - cells.length });
      }
    });
    return found.sort((a, b) => a.cost - b.cost)[0] || null;
  }
  // The same without the mirror, so that no half gives the other away. The patterns of the day keep to the mirrored ones below.
  function free(size, rnd) {
    for (;;) {
      const g = Array.from({ length: size }, () => Array.from({ length: size }, () => rnd() < .56));
      const s = g.map((r, y) => r.map((v, x) => { let n = 0, all = 0; for (let a = -1; a < 2; a++) for (let b = -1; b < 2; b++) if (g[y + a] && x + b >= 0 && x + b < size) { all++; if (g[y + a][x + b]) n++; } return n > all * .56 ? true : n < all * .34 ? false : v; }));
      const pic = s.map(r => r.map(v => v ? '#' : '.').join('')), c = clues(pic); if (c.rows.every(r => r.length) && c.cols.every(r => r.length) && [...c.rows, ...c.cols].reduce((n, l) => n + l.length, 0) >= size * (size > 5 ? 4 : 2.8) && solve(c).done) return pic;
    }
  }
  // An endless supply: mirrored random shapes that can be solved without guessing.
  function make(size, rnd) {
    for (;;) {
      const half = Math.ceil(size / 2), g = Array.from({ length: size }, () => Array.from({ length: half }, () => rnd() < .56));
      const s = g.map((r, y) => r.map((v, x) => { let n = 0; for (let a = -1; a < 2; a++) for (let b = -1; b < 2; b++) if (g[y + a]?.[x + b]) n++; return n > 4 ? true : n < 3 ? false : v; }));
      const pic = s.map(r => [...Array(size).keys()].map(x => r[x < half ? x : size - 1 - x] ? '#' : '.').join(''));
      const c = clues(pic); if (c.rows.every(r => r.length) && c.cols.every(r => r.length) && [...c.rows, ...c.cols].reduce((n, l) => n + l.length, 0) >= size * (size > 5 ? 4 : 2.8) && solve(c).done) return pic; // several clues to a line, so it takes some thought
    }
  }
  // The squares of a picture that can't be worked out from its clues, as numbers counted row by row.
  const unsure = pic => solve(clues(pic)).grid.flatMap((r, y) => r.flatMap((v, x) => v ? [] : [y * r.length + x]));
  // Squares to change so that nothing is unsure: always the one that leaves the fewest. Null when that leads nowhere.
  function mend(pic) {
    let now = pic.map(r => [...r]), left = unsure(now.map(r => r.join(''))); const size = pic.length, changed = [];
    while (left.length) {
      let best = null; const l = left.length > 40 ? left.filter((_, i) => i % Math.ceil(left.length / 40) === 0) : left;
      for (const i of l) { const y = (i / size) | 0, x = i % size, was = now[y][x]; now[y][x] = was === '#' ? '.' : '#'; const n = unsure(now.map(r => r.join(''))); now[y][x] = was; if (!best || n.length < best.n.length || n.length === best.n.length && was === '.' && now[best.y][best.x] === '#') best = { x, y, n }; }
      if (best.n.length >= left.length || changed.length > size) return null; now[best.y][best.x] = now[best.y][best.x] === '#' ? '.' : '#'; changed.push([best.x, best.y]); left = best.n;
    }
    return changed;
  }
  const api = { unsure, mend, clues, line, solve, solved, lineDone, doneClues, hint, reason, make, free };
  if (typeof module !== 'undefined') module.exports = api; else root.Nonogram = api;
})(this);
