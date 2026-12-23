// The three kinds of Solitaire, as the table in solitaire.js needs them: how to deal, where every card lies, and what a tap or a hint does.
const SOL_NAMES = { klondike: 'Klondike', freecell: 'FreeCell', spider: 'Spider' };
const spiderSure = suits => SPIDER_DEALS[suits].length >= 40; // enough deals known to be winnable to deal only those
const SOL_KINDS = {
  klondike(app, g) {
    const S = Solitaire, W = 52, H = 74, x = i => 8 + i * 57.300, top = i => i === 's' ? x(0) : i === 'w' ? x(1) : x(3 + +i[1]), tab = g.y + 96;
    return {
      S, W, H, n: 52, face: cardFace, cols: 7, third: ['Moves', s => s.moves], statKey: c => c.draw,
      deal: c => S.deal(c.seed, c.draw), stock: s => S.draw(s), stuck: s => !S.canFinish(s) && !S.hint(s),
      pick(o) { // a deal known to be winnable, or any deal at all
        if (!o.fair) return { seed: 1 + Math.floor(Math.random() * 1e9), draw: o.draw };
        const d = DEALS[o.draw], l = DEAL_LEVELS[o.draw], fit = o.hard ? [...l].flatMap((c, i) => +c === o.hard ? [i] : []) : null, n = fit ? fit[Math.floor(Math.random() * fit.length)] : Math.floor(Math.random() * d.length); let seed = 0; for (let i = 0; i <= n; i++) seed += parseInt(d[i], 36); return { seed, draw: o.draw };
      },
      slots: [...[0, 1, 2, 3].map(i => ['f' + i, top('f' + i), g.y, 'A']), ['s', x(0), g.y, 'turn'], ...[0, 1, 2, 3, 4, 5, 6].map(i => ['t' + i, x(i), tab, ''])],
      stockAt: () => [x(0) - 6, g.y - 8, W + 9, H + 16],
      place(s, put) {
        s.s.forEach((c, i) => put('s', i, c, x(0), g.y - Math.min(3, i / 8), false));
        const w = s.w.length, show = s.draw === 3 ? Math.min(3, w) : 1; s.w.forEach((c, i) => put('w', i, c, x(1) + Math.max(0, i - (w - show)) * 15, g.y, true, 60));
        s.f.forEach((p, j) => p.forEach((c, i) => put('f' + j, i, c, top('f' + j), g.y, true)));
        s.t.forEach((p, j) => { const dn = s.down[j], step = Math.min(32, (g.foot - tab - H - dn * 13) / Math.max(1, p.length - dn - 1)); p.forEach((c, i) => put('t' + j, i, c, x(j), tab + Math.min(i, dn) * 13 + Math.max(0, i - dn) * step, i >= dn)); });
      },
      hint(s) { const t = performance.now(); return S.path(s, 150, () => performance.now() - t > 350) || S.hint(s); },
      win: s => { const o = []; for (let r = 12; r >= 0; r--) for (let f = 0; f < 4; f++) o.push([s.f[f][r], top('f' + f)]); return o; }
    };
  },
  freecell(app, g) {
    const S = FreeCell, W = 48, H = 68, x = i => 3 + i * 51.200, top = id => x((id[0] === 'f' ? 4 : 0) + +id[1]), tab = g.y + 84, step = p => Math.min(34, (g.foot - tab - H) / Math.max(1, p.length - 1));
    return {
      S, W, H, n: 52, face: cardFace, cols: 8, third: ['Moves', s => s.moves], second: ['Deal', s => s.seed.toLocaleString()], statKey: () => 'fc',
      deal: c => S.deal(c.seed), pick() { let n; do n = 1 + Math.floor(Math.random() * 32000); while (n === S.LOST); return { seed: n }; },
      stuck: s => !['t', 'c'].some(k => s[k].some((p, i) => p.length && S.best(s, k + i, 1))),
      slots: [...[0, 1, 2, 3].map(i => ['c' + i, x(i), g.y, '']), ...[0, 1, 2, 3].map(i => ['f' + i, x(4 + i), g.y, 'A']), ...[0, 1, 2, 3, 4, 5, 6, 7].map(i => ['t' + i, x(i), tab, ''])],
      place(s, put) { for (const k of ['c', 'f']) s[k].forEach((p, j) => p.forEach((c, i) => put(k + j, i, c, top(k + j), g.y, true))); s.t.forEach((p, j) => p.forEach((c, i) => put('t' + j, i, c, x(j), tab + i * step(p), true))); },
      hint: s => S.hint(s, 20000),
      win: s => { const o = []; for (let r = 12; r >= 0; r--) for (let f = 0; f < 4; f++) o.push([s.f[f][r], top('f' + f)]); return o; }
    };
  },
  spider(app, g, cur) {
    const S = Spider, W = 39, H = 55.500, x = i => 3 + i * 40.700, tab = g.y + 72, suits = cur?.suits || 1;
    return {
      S, W, H, n: 104, face: c => cardFaceSmall(S.suitOf(suits, c), c % 13), cols: 10, third: ['Moves', s => s.moves], statKey: c => 's' + c.suits,
      deal: c => S.deal(c.seed, c.suits, Solitaire.random), pick(o) { const l = SPIDER_DEALS[o.suits]; return { seed: spiderSure(o.suits) ? l[Math.floor(Math.random() * l.length)] : 1 + Math.floor(Math.random() * 1e9), suits: o.suits }; },
      stock: s => S.draw(s), noStock: s => s.s.length ? 'Fill the empty columns first' : 'No cards left to deal', stuck: s => !S.hint(s),
      slots: [['f', x(0), g.y, 'A'], ['s', x(9), g.y, ''], ...[...Array(10).keys()].map(i => ['t' + i, x(i), tab, ''])],
      stockAt: () => [x(7) - 6, g.y - 8, 412 - x(7) + 6, H + 14],
      place(s, put) {
        s.s.forEach((c, i) => put('s', i, c, x(9) - Math.floor(i / 10) * 9, g.y, false));
        s.f.forEach((p, j) => p.forEach((c, i) => put('f' + j, i, c, x(0) + j * 21, g.y, true, j * 13)));
        s.t.forEach((p, j) => { const dn = s.down[j], room = g.foot - tab - H, d = Math.min(9, room / 24), step = Math.min(31, (room - dn * d) / Math.max(1, p.length - dn - 1)); p.forEach((c, i) => put('t' + j, i, c, x(j), tab + Math.min(i, dn) * d + Math.max(0, i - dn) * step, i >= dn)); });
      },
      hint: s => S.hint(s),
      win: s => { const o = []; for (let i = 0; i < 13; i++) for (let j = 0; j < 8; j++) o.push([s.f[j][i], x(0) + j * 21]); return o; }
    };
  }
};
