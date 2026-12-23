// 2048. Tiles carry ids so the screen can slide and merge them. Moves return a new state, or null if nothing moves.
(function (root) {
  // n: how many tiles wide the board is. Games saved before there was a choice have none, and are 4.
  const size = s => s.n || 4;
  const grid = s => { const g = Array(size(s) ** 2).fill(null); s.tiles.forEach(t => { g[t.at] = t; }); return g; };
  function add(s, rnd) {
    const g = grid(s), free = g.map((t, i) => t ? -1 : i).filter(i => i >= 0);
    if (!free.length) return s;
    const at = free[(rnd() * free.length) | 0];
    return { ...s, next: s.next + 1, tiles: [...s.tiles, { id: s.next, at, v: rnd() < .9 ? 2 : 4, fresh: true }] };
  }
  const start = (rnd, n = 4) => add(add({ n, tiles: [], next: 1, score: 0 }, rnd), rnd);
  // The cells of each line, starting from the edge that tiles slide towards.
  const line = (dir, i, N) => [...Array(N).keys()].map(k => ({ left: i * N + k, right: i * N + N - 1 - k, up: k * N + i, down: (N - 1 - k) * N + i })[dir]);
  // gone: tiles that slid into another one, kept so they can be drawn on the way.
  function slide(s, dir) {
    const N = size(s), g = grid(s), tiles = [], gone = []; let score = s.score, moved = false;
    for (let i = 0; i < N; i++) {
      const cells = line(dir, i, N); let k = 0, last = null;
      for (const c of cells) {
        const t = g[c]; if (!t) continue;
        if (last && last.v === t.v && !last.merged) { last.v *= 2; last.merged = true; score += last.v; gone.push({ ...t, at: last.at }); moved = true; }
        else { last = { id: t.id, v: t.v, at: cells[k++] }; if (last.at !== t.at) moved = true; tiles.push(last); }
      }
    }
    return moved ? { n: N, tiles, gone, next: s.next, score } : null;
  }
  const stuck = s => !['left', 'right', 'up', 'down'].some(d => slide(s, d));
  const top = s => Math.max(...s.tiles.map(t => t.v));
  const api = { start, add, slide, stuck, top, grid };
  if (typeof module !== 'undefined') module.exports = api; else root.Twos = api;
})(this);
