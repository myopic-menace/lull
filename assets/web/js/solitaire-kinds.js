// The kinds of Solitaire, as the table in solitaire.js needs them: how to deal, where every card lies, and what a tap or a hint does.
const SOL_NAMES = { klondike: 'Klondike', freecell: 'FreeCell', spider: 'Spider', tripeaks: 'TriPeaks', pyramid: 'Pyramid', yukon: 'Yukon', golf: 'Golf' };
// A hint that has found a way to win keeps to it: the line is remembered, and followed for as long as you do.
function steadyHint(S, look) {
  const line = new Map(), key = s => JSON.stringify([s.t, s.down, s.f, s.s?.length, s.w?.at(-1)]);
  return s => {
    const known = line.get(key(s)); if (known) return known;
    const t = performance.now(), l = look(s, () => performance.now() - t > 350); if (!l || !l.length) { const h = S.hint(s, 1); return h && l === false ? { ...h, lost: true } : h; }
    line.clear(); let o = s; for (const m of l) { line.set(key(o), m); o = m.draw ? S.draw(o) : S.move(o, m.from, m.n, m.to); } return l[0];
  };
}
// Spider takes longer to think through, so it looks a little at a time while the table stays alive. look(s) gives step(): undefined while it
// is still looking, then a move, with `unsure` when no way to win was found in time, or null when there is nothing to play.
const SPIDER_WIDE = { 1: [12, 12, 30, 60, 160], 2: [40, 40, 60, 80, 120, 200], 4: [120, 120, 200] }; // how many tables to keep at each go
function spiderLook(cur) {
  const S = Spider, line = new Map(), key = s => JSON.stringify([s.t, s.down, s.s.length]);
  const learn = (s, l) => { line.clear(); for (const m of l) { line.set(key(s), m); s = m.draw ? S.draw(s) : S.move(s, m.from, m.n, m.to); } };
  const known = cur && cur.suits === 4 && SPIDER_LINES[cur.seed]; // these were worked out beforehand
  if (known) learn(S.deal(cur.seed, 4, Solitaire.random), known.match(/-|.../g).map(m => m === '-' ? { draw: true } : { from: 't' + m[0], n: m.charCodeAt(1) - 65, to: 't' + m[2] }));
  let vain = false; // the last look found nothing, so the next one is shorter
  return s => {
    const wide = SPIDER_WIDE[s.suits], t = performance.now(); let q = null, go = 0;
    return () => {
      const k = line.get(key(s)); if (k) return k;
      q = q || S.search(s, wide[go], go++); const l = q.step(); if (l) { vain = false; learn(s, l); return l[0]; }
      if (l === null) q = null; if (performance.now() - t < (vain ? 2500 : 8000) && (q || go < wide.length)) return undefined; vain = true;
      const h = S.hint(s) || S.moves(s)[0]; return h ? { ...h, unsure: true } : null;
    };
  };
}
const spiderSure = suits => SPIDER_DEALS[suits].length >= 40; // enough deals known to be winnable to deal only those
const s28 = f => [...Array(28).keys()].map(f);
const provenDeal = l => { const n = Math.floor(Math.random() * l.length); let seed = 0; for (let i = 0; i <= n; i++) seed += parseInt(l[i], 36); return seed; }; // the lists hold the steps from one deal to the next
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
      hint: steadyHint(S, (s, stop) => S.way(s, 150, stop)), finish: s => S.finishLine(s), keepTop: true,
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
      look: spiderLook(cur),
      win: s => { const o = []; for (let i = 0; i < 13; i++) for (let j = 0; j < 8; j++) o.push([s.f[j][i], x(0) + j * 21]); return o; }
    };
  },
  tripeaks(app, g) {
    const S = TriPeaks, W = 39, H = 55.500, at = i => 3 + i * 40.700, step = Math.min(46, (g.foot - g.y - 2 * H - 40) / 3), low = Math.max(0, g.foot - g.y - 3 * step - 2 * H - 80) * .35, topY = g.y + 20 + low, deckY = Math.min(g.foot - H - 8, topY + 3 * step + H + 60), mid = 206 - W / 2;
    const x = i => at(i < 3 ? 3 * i + 1.500 : i < 9 ? 3 * ((i - 3) >> 1) + (i - 3) % 2 + 1 : i < 18 ? i - 8.500 : i - 18), y = i => topY + step * (i < 3 ? 0 : i < 9 ? 1 : i < 18 ? 2 : 3);
    return {
      S, W, H, n: 52, face: c => cardFaceSmall(c / 13 | 0, c % 13), cols: 10, third: ['Streak', s => s.chain], statKey: () => 'tp', points: true,
      deal: c => S.deal(c.seed, Solitaire.random), pick: () => ({ seed: provenDeal(PEAKS_DEALS.tripeaks) }),
      stock: s => S.draw(s), noStock: () => 'No cards left in the deck', stuck: s => !S.moves(s).length && !S.draw(s), sure: true,
      slots: [['s', mid - 60, deckY, ''], ['w', mid, deckY, '']], targets: ['w'], stockAt: () => [0, deckY - 12, mid - 8, H + 24],
      place(s, put) {
        s.t.forEach((p, i) => p.forEach(c => put('t' + i, 0, c, x(i), y(i), S.free(s, i), 1 + i)));
        s.s.forEach((c, i) => put('s', i, c, mid - 60 - (s.s.length - 1 - i) * 5, deckY, false)); s.w.forEach((c, i) => put('w', i, c, mid, deckY, true, 60));
      },
      hint(s) { const t = performance.now(); return S.hint(s, 1e6, () => performance.now() - t > 350); },
      win: s => [...s.w.slice().reverse(), ...s.s].map(c => [c, mid, deckY])
    };
  },
  yukon(app, g) {
    const S = Yukon, W = 52, H = 74, x = i => 8 + i * 57.300, tab = g.y + 96, top = i => x(3 + i);
    return {
      S, W, H, n: 52, face: cardFace, cols: 7, third: ['Moves', s => s.moves], statKey: () => 'yk',
      deal: c => S.deal(c.seed, Solitaire.random), pick: () => ({ seed: provenDeal(MORE_DEALS.yukon) }), stuck: s => !S.canFinish(s) && !S.moves(s).length, sure: true,
      slots: [...[0, 1, 2, 3].map(i => ['f' + i, top(i), g.y, 'A']), ...[0, 1, 2, 3, 4, 5, 6].map(i => ['t' + i, x(i), tab, ''])],
      place(s, put) {
        s.f.forEach((p, j) => p.forEach((c, i) => put('f' + j, i, c, top(j), g.y, true)));
        s.t.forEach((p, j) => { const dn = s.down[j], step = Math.min(32, (g.foot - tab - H - dn * 13) / Math.max(1, p.length - dn - 1)); p.forEach((c, i) => put('t' + j, i, c, x(j), tab + Math.min(i, dn) * 13 + Math.max(0, i - dn) * step, i >= dn)); });
      },
      hint: steadyHint(S, (s, stop) => S.canFinish(s) ? [S.finishMove(s)] : S.solve(s, 30, stop)),
      win: s => { const o = []; for (let r = 12; r >= 0; r--) for (let f = 0; f < 4; f++) o.push([s.f[f][r], top(f)]); return o; }
    };
  },
  golf(app, g) {
    const S = Golf, W = 52, H = 74, x = i => 8 + i * 57.300, step = Math.min(44, (g.foot - g.y - 2 * H - 40) / 4), low = Math.max(0, g.foot - g.y - 4 * step - 2 * H - 70) * .35, topY = g.y + low, deckY = Math.min(g.foot - H - 6, topY + 4 * step + H + 60), mid = x(3);
    return {
      S, W, H, n: 52, face: cardFace, cols: 7, second: ['Left', s => S.left(s)], third: ['Streak', s => s.chain], statKey: () => 'gf',
      deal: c => S.deal(c.seed, Solitaire.random), pick: () => ({ seed: provenDeal(MORE_DEALS.golf) }),
      stock: s => S.draw(s), noStock: () => 'No cards left in the deck', stuck: s => !S.moves(s).length && !s.s.length, sure: true,
      slots: [...[0, 1, 2, 3, 4, 5, 6].map(i => ['t' + i, x(i), topY, null]), ['s', mid - 76, deckY, ''], ['w', mid, deckY, '']], targets: ['w'], stockAt: () => [0, deckY - 12, mid - 8, H + 24],
      place(s, put) {
        s.t.forEach((p, j) => p.forEach((c, i) => put('t' + j, i, c, x(j), topY + i * step, true)));
        s.s.forEach((c, i) => put('s', i, c, mid - 76 - (s.s.length - 1 - i) * 5, deckY, false)); s.w.forEach((c, i) => put('w', i, c, mid, deckY, true, 60));
      },
      hint: steadyHint(S, (s, stop) => S.solve(s, 1e6, stop)),
      win: s => [...s.w.slice().reverse(), ...s.s].map(c => [c, mid, deckY])
    };
  },
  pyramid(app, g) {
    const S = Pyramid, W = 52, H = 74, at = i => 8 + i * 57.300, row = i => Math.floor((Math.sqrt(8 * i + 1) - 1) / 2), step = Math.min(46, (g.foot - g.y - 2 * H - 30) / 6), low = Math.max(0, g.foot - g.y - 6 * step - 2 * H - 48) * .35, topY = g.y + low, deckY = Math.min(g.foot - H - 4, topY + 6 * step + H + 44);
    const x = i => { const r = row(i); return at(i - r * (r + 1) / 2 + (6 - r) / 2); }, y = i => topY + row(i) * step;
    return {
      S, W, H, n: 52, face: cardFace, cols: 7, second: ['Left', s => s.t.filter(p => p.length).length], third: ['Deck', s => `${s.trip} of ${S.TRIPS}`], statKey: () => 'py', pairs: true,
      deal: c => S.deal(c.seed, Solitaire.random), pick: () => ({ seed: provenDeal(PEAKS_DEALS.pyramid) }),
      stock: s => S.draw(s), noStock: s => s.s.length || s.w.length ? 'That was the last time through the deck' : 'No cards left in the deck', stuck: s => !S.moves(s).length && !S.draw(s), sure: true,
      slots: [...s28(i => ['t' + i, x(i), y(i), null]), ['s', at(0), deckY, 'turn'], ['w', at(1), deckY, ''], ['f', at(6), deckY, '']], targets: [...s28(i => 't' + i), 'w', 'f'], stockAt: () => [at(0) - 6, deckY - 8, W + 9, H + 16],
      place(s, put) {
        s.t.forEach((p, i) => p.forEach(c => put('t' + i, 0, c, x(i), y(i), true, 1 + i)));
        s.s.forEach((c, i) => put('s', i, c, at(0), deckY - Math.min(3, i / 8), false)); s.w.forEach((c, i) => put('w', i, c, at(1), deckY, true, 60)); s.f.forEach((c, i) => put('f', i, c, at(6), deckY, true));
      },
      hint(s) { const t = performance.now(); return S.hint(s, 1e6, () => performance.now() - t > 350); },
      win: s => [...s.f.slice().reverse(), ...s.w, ...s.s].map(c => [c, at(6), deckY])
    };
  }
};
