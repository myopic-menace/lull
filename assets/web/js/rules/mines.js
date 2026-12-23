// Minesweeper. The first tap always opens a space, and boards can be made so no guess is ever needed.
(function (root) {
  const LEVELS = { easy: [8, 10, 10], medium: [10, 16, 26], hard: [12, 20, 46], expert: [16, 30, 99], giant: [24, 40, 190] }; // wide, tall, mines. The first three fit a phone held upright
  const BIG = ['expert', 'giant']; // larger than the screen: you move around on them
  const near = (w, h) => [...Array(w * h).keys()].map(i => { const x = i % w, y = (i / w) | 0, o = []; for (let b = -1; b < 2; b++) for (let a = -1; a < 2; a++) if ((a || b) && x + a >= 0 && x + a < w && y + b >= 0 && y + b < h) o.push((y + b) * w + x + a); return o; });
  const blank = level => { const [w, h, n] = LEVELS[level]; return { level, w, h, n, mines: null, count: null, open: Array(w * h).fill(false), flag: Array(w * h).fill(false), hit: -1, won: false, near: near(w, h) }; };
  function lay(s, first, rnd) {
    const keep = new Set([first, ...s.near[first]]), spots = [...Array(s.w * s.h).keys()].filter(i => !keep.has(i)), mines = Array(s.w * s.h).fill(false);
    for (let k = 0; k < s.n; k++) { const j = k + ((rnd() * (spots.length - k)) | 0); [spots[k], spots[j]] = [spots[j], spots[k]]; mines[spots[k]] = true; }
    return { ...s, mines, count: mines.map((_, i) => s.near[i].filter(j => mines[j]).length) };
  }
  function flood(s, i) { const open = s.open.slice(), q = [i]; while (q.length) { const c = q.pop(); if (open[c] || s.flag[c]) continue; open[c] = true; if (!s.count[c]) q.push(...s.near[c]); } return open; }
  const check = s => ({ ...s, won: s.hit < 0 && s.open.every((o, i) => o || s.mines[i]) });
  // Everything that can be worked out from the open numbers: { safe, mine }. from: for each of those, the numbers that show it.
  function reason(s) {
    const sets = [], at = {}, safe = new Set(), mine = new Set(), from = {}, tell = (j, l) => { from[j] = from[j] || l; };
    s.open.forEach((o, i) => { if (o && s.count[i]) { const c = s.near[i].filter(j => !s.open[j]); if (c.length) sets.push(at[i] = { i, c, n: s.count[i] }); } });
    const close = i => { const x = i % s.w, o = []; for (let b = -2; b < 3; b++) for (let a = -2; a < 3; a++) if (x + a >= 0 && x + a < s.w) { const t = at[i + b * s.w + a]; if (t) o.push(t); } return o; }; // only numbers this near can share a square
    let change = true;
    while (change) {
      change = false;
      for (const t of sets) {
        const c = t.c.filter(j => !safe.has(j) && !mine.has(j)), n = t.n - t.c.filter(j => mine.has(j)).length; t.c = c; t.n = n;
        if (!c.length) continue;
        if (n === 0) { c.forEach(j => { safe.add(j); tell(j, [t.i]); }); change = true; } else if (n === c.length) { c.forEach(j => { mine.add(j); tell(j, [t.i]); }); change = true; }
      }
      if (!change) for (const a of sets) if (a.c.length) for (const b of a.by = a.by || close(a.i)) { // one number's cells inside another's
        if (a === b || !a.c.length || a.c.length >= b.c.length || !a.c.every(j => b.c.includes(j))) continue;
        const rest = b.c.filter(j => !a.c.includes(j)), n = b.n - a.n;
        if (n === 0 || n === rest.length) { rest.forEach(j => { (n ? mine : safe).add(j); tell(j, [a.i, b.i]); }); change = true; }
      }
    }
    return { safe: [...safe], mine: [...mine], from };
  }
  function fair(s, first) { let t = { ...s, open: flood(s, first) }; for (;;) { if (check(t).won) return true; const r = reason(t).safe; if (!r.length) return false; for (const i of r) t = { ...t, open: flood(t, i) }; } }
  // A big board made at random nearly always needs a guess somewhere. So play it, and each time that gets stuck, move a mine from the edge to where nothing is open yet.
  function mend(s, first, rnd) {
    const any = l => l[(rnd() * l.length) | 0];
    for (let k = 0; k < 60; k++) {
      let t = lay(s, first, rnd);
      for (let round = 0; round < 6; round++) {
        let g = { ...t, flag: t.flag.map(() => false), open: Array(t.open.length).fill(false) }, moved = false, lost = false; g.open = flood(g, first);
        while (!check(g).won) {
          const r = reason(g); if (r.safe.length) { for (const i of r.safe) g.open = flood(g, i); continue; }
          const sure = new Set(r.mine), edge = [], far = []; g.open.forEach((o, i) => { if (!o && !sure.has(i)) { if (g.near[i].some(j => g.open[j])) { if (g.mines[i]) edge.push(i); } else if (!g.mines[i]) far.push(i); } });
          if (!edge.length || !far.length) { lost = true; break; }
          const a = any(edge), b = any(far), mines = g.mines.slice(), count = g.count.slice(); mines[a] = false; mines[b] = true; g.near[a].forEach(j => count[j]--); g.near[b].forEach(j => count[j]++); moved = true; g = { ...g, mines, count };
          g.open = g.open.slice(); g.open.forEach((o, i) => { if (o && !count[i]) for (const j of g.near[i]) if (!g.open[j]) g.open = flood(g, j); });
        }
        if (lost) break; t = { ...t, mines: g.mines, count: g.count }; if (!moved) return t;
      }
    }
    return null;
  }
  function open(s, i, rnd, noGuess = true) {
    if (s.hit >= 0 || s.won || s.open[i] || s.flag[i]) return s;
    if (!s.mines && noGuess && BIG.includes(s.level)) s = mend(s, i, rnd) || lay(s, i, rnd);
    if (!s.mines) { let t; for (let k = 0; k < 4000; k++) { t = lay(s, i, rnd); if (!noGuess || fair({ ...t, flag: t.flag.map(() => false) }, i)) break; } s = t; }
    if (s.mines[i]) return { ...s, hit: i };
    return check({ ...s, open: flood(s, i) });
  }
  const mark = (s, i) => s.hit >= 0 || s.won || s.open[i] ? s : { ...s, flag: s.flag.map((f, j) => j === i ? !f : f) };
  // Tap a number whose flags are all set: open the cells around it.
  function around(s, i) { if (!s.open[i] || s.near[i].filter(j => s.flag[j]).length !== s.count[i]) return s; for (const j of s.near[i]) if (!s.flag[j]) s = open(s, j); return s; }
  const api = { LEVELS, BIG, blank, fair, open, mark, around, reason };
  if (typeof module !== 'undefined') module.exports = api; else root.Mines = api;
})(this);
