// Falling blocks: 10 wide, 20 tall plus two hidden rows. The game object changes in place, 60 times a second is fine.
(function (root) {
  const W = 10, H = 22;
  const SHAPES = { // cells at each turn: [x, y] in a box
    I: { n: 4, c: [[0, 1], [1, 1], [2, 1], [3, 1]] }, O: { n: 2, c: [[0, 0], [1, 0], [0, 1], [1, 1]] },
    T: { n: 3, c: [[1, 0], [0, 1], [1, 1], [2, 1]] }, S: { n: 3, c: [[1, 0], [2, 0], [0, 1], [1, 1]] }, Z: { n: 3, c: [[0, 0], [1, 0], [1, 1], [2, 1]] },
    J: { n: 3, c: [[0, 0], [0, 1], [1, 1], [2, 1]] }, L: { n: 3, c: [[2, 0], [0, 1], [1, 1], [2, 1]] }
  };
  for (const s of Object.values(SHAPES)) { s.turns = [s.c]; for (let i = 0; i < 3; i++) s.turns.push(s.turns[i].map(([x, y]) => [s.n - 1 - y, x])); }
  // When a turn doesn't fit, try these small shifts [x, y] in order.
  const KICK = { '01': [[-1, 0], [-1, -1], [0, 2], [-1, 2]], '10': [[1, 0], [1, 1], [0, -2], [1, -2]], '12': [[1, 0], [1, 1], [0, -2], [1, -2]], '21': [[-1, 0], [-1, -1], [0, 2], [-1, 2]], '23': [[1, 0], [1, -1], [0, 2], [1, 2]], '32': [[-1, 0], [-1, 1], [0, -2], [-1, -2]], '30': [[-1, 0], [-1, 1], [0, -2], [-1, -2]], '03': [[1, 0], [1, -1], [0, 2], [1, 2]] };
  const KICK_I = { '01': [[-2, 0], [1, 0], [-2, 1], [1, -2]], '10': [[2, 0], [-1, 0], [2, -1], [-1, 2]], '12': [[-1, 0], [2, 0], [-1, -2], [2, 1]], '21': [[1, 0], [-2, 0], [1, 2], [-2, -1]], '23': [[2, 0], [-1, 0], [2, -1], [-1, 2]], '32': [[-2, 0], [1, 0], [-2, 1], [1, -2]], '30': [[1, 0], [-2, 0], [1, 2], [-2, -1]], '03': [[-1, 0], [2, 0], [-1, -2], [2, 1]] };
  const DIG = 10, RUSH = 120; // rows of rubble to clear, seconds to score in
  // mode: classic gets faster; sprint is forty lines against the clock; calm keeps one slow pace and never ends;
  // dig begins with rubble ("G") to clear away; rush is two minutes to score in.
  function game(rnd, saved, { mode = 'classic', start = 1 } = {}) { // saved: a game as JSON kept it, to go on with
    const g = { mode, start, time: 0, combo: 0, four: false, note: '', won: false, grid: Array.from({ length: H }, () => Array(W).fill('')), queue: [], held: '', canHold: true, score: 0, lines: 0, level: mode === 'classic' ? start : mode === 'sprint' || mode === 'rush' ? 3 : mode === 'dig' ? 2 : 1, over: false, fall: 0, rest: 0, nudges: 0, p: null };
    const cells = (p = g.p) => SHAPES[p.k].turns[p.r].map(([x, y]) => [p.x + x, p.y + y]);
    const fits = p => cells(p).every(([x, y]) => x >= 0 && x < W && y < H && (y < 0 || !g.grid[y][x]));
    function refill() { while (g.queue.length < 7) { const b = Object.keys(SHAPES); for (let i = 6; i > 0; i--) { const j = (rnd() * (i + 1)) | 0; [b[i], b[j]] = [b[j], b[i]]; } g.queue.push(...b); } }
    function spawn(k) {
      refill(); if (!k) { k = g.queue.shift(); refill(); }
      g.p = { k, r: 0, x: ((W - SHAPES[k].n) / 2) | 0, y: k === 'I' ? 0 : 1 }; g.fall = g.rest = g.nudges = 0;
      if (!fits(g.p)) { g.p.y--; if (!fits(g.p)) { if (g.mode !== 'calm') g.over = true; else { g.grid = [...Array.from({ length: 10 }, () => Array(W).fill('')), ...g.grid.slice(0, H - 10)]; g.note = 'Room to breathe'; } } }
    }
    const nudge = () => { if (g.nudges++ < 15) g.rest = 0; }; // moving buys a moment, but not for ever
    function shift(dx) { if (g.over) return false; const p = { ...g.p, x: g.p.x + dx }; if (!fits(p)) return false; g.p = p; nudge(); return true; }
    function turn(d) {
      if (g.over) return false;
      const r = (g.p.r + d + 4) % 4, kicks = g.p.k === 'O' ? [] : (g.p.k === 'I' ? KICK_I : KICK)['' + g.p.r + r];
      for (const [x, y] of [[0, 0], ...kicks]) { const p = { ...g.p, r, x: g.p.x + x, y: g.p.y + y }; if (fits(p)) { g.p = p; nudge(); return true; } }
      return false;
    }
    function down(soft) { if (g.over) return false; const p = { ...g.p, y: g.p.y + 1 }; if (!fits(p)) return false; g.p = p; g.rest = 0; if (soft) g.score++; return true; }
    function lock() {
      cells().forEach(([x, y]) => { if (y >= 0) g.grid[y][x] = g.p.k; });
      const full = g.grid.map((r, i) => r.every(Boolean) ? i : -1).filter(i => i >= 0);
      g.grid = [...full.map(() => Array(W).fill('')), ...g.grid.filter((r, i) => !full.includes(i))];
      const n = full.length, four = n === 4, clean = n && g.grid.every(r => !r.some(Boolean)); g.combo = n ? g.combo + 1 : 0;
      g.score += Math.round(([0, 100, 300, 500, 800][n] * (four && g.four ? 1.5 : 1) + (g.combo > 1 ? 50 * (g.combo - 1) : 0) + (clean ? 1000 : 0)) * g.level);
      g.note = clean ? 'All clear' : four ? (g.four ? 'Four again' : 'Four at once') : g.combo > 1 ? `${g.combo} in a row` : ''; if (n) g.four = four;
      g.lines += n; if (g.mode === 'classic') g.level = Math.max(g.start, 1 + Math.floor(g.lines / 10)); g.canHold = true;
      if (g.mode === 'dig' && !rubble()) { g.over = g.won = true; return full; }
      if (g.mode === 'sprint' && g.lines >= 40) { g.over = g.won = true; return full; }
      spawn(); return full;
    }
    const ghost = () => { const p = { ...g.p }; while (fits({ ...p, y: p.y + 1 })) p.y++; return p; };
    function drop() { if (g.over) return []; const y = ghost().y; g.score += 2 * (y - g.p.y); g.p = { ...g.p, y }; return lock(); }
    function hold() { if (g.over || !g.canHold) return false; const k = g.p.k; spawn(g.held); g.held = k; g.canHold = false; return true; }
    const pace = () => Math.pow(.8 - (Math.min(g.level, 20) - 1) * .007, Math.min(g.level, 20) - 1); // seconds a row
    let eased = false; // whether Down was held the last time
    // Call every frame. Returns the rows cleared, or null while the piece is still falling.
    function tick(dt, soft) {
      if (g.over) return null;
      g.time += dt; if (g.mode === 'rush' && g.time >= RUSH) { g.time = RUSH; g.over = g.won = true; return []; } g.fall += dt; const step = soft ? Math.min(.04, pace()) : pace(); if (soft && !eased) g.fall = Math.min(g.fall, step); eased = soft; // a tap on Down is one row, however long the piece has waited
      while (g.fall >= step) { g.fall -= step; if (!down(soft)) { g.fall = 0; break; } }
      if (!fits({ ...g.p, y: g.p.y + 1 })) { g.rest += dt; if (g.rest >= .5) return lock(); }
      return null;
    }
    const rubble = () => g.grid.filter(r => r.includes('G')).length; // rows of it left
    if (!saved && mode === 'dig') { let hole = (rnd() * W) | 0; for (let y = H - DIG; y < H; y++) { hole = (hole + 1 + ((rnd() * (W - 1)) | 0)) % W; for (let x = 0; x < W; x++) if (x !== hole) g.grid[y][x] = 'G'; } }
    if (saved) for (const k of Object.keys(g)) { if (k in saved) g[k] = saved[k]; } else spawn();
    return Object.assign(g, { cells, fits, shift, turn, down, drop, hold, ghost, tick, pace, rubble });
  }
  const api = { DIG, RUSH, W, H, HIDDEN: 2, SHAPES, game };
  if (typeof module !== 'undefined') module.exports = api; else root.Blocks = api;
})(this);
