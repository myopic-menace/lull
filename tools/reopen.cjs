// Plays every sit-down game at random, closes the app in the middle and opens it again: the same game has to be there. node tools/reopen.cjs [seconds] [seed]
const { chromium } = require('playwright'), http = require('http'), fs = require('fs'), path = require('path'), { random } = require('../assets/web/js/rules/solitaire.js');
const ROOT = path.join(__dirname, '../assets/web'), SEC = +process.argv[2] || 60, SEED = +process.argv[3] || Date.now() % 1e6, MIME = { html: 'text/html', css: 'text/css', js: 'text/javascript', ttf: 'font/ttf' };
const KINDS = ['klondike', 'freecell', 'spider', 'tripeaks', 'pyramid', 'yukon', 'golf'].map(k => ['sol', 'kind', k]).concat([3, 4, 5].map(n => ['twos', 'size', n]), ['classic', 'sprint', 'rush', 'dig', 'calm', 'versus'].map(m => ['blocks', 'mode', m]), [5, 10, 15].map(n => ['nono', 'size', n]), ['classic', 'diagonal', 'sums'].map(k => ['sudoku', 'kind', k]), ['easy', 'medium', 'hard', 'expert', 'giant'].map(l => ['mines', 'level', l]), [true, false].map(t => ['slap', 'two', t]), ['sol', 'nono', 'sudoku', 'mines'].map(g => [g, 'daily', 1]));
// What a player would miss if it were gone. Left out: what is only for drawing, and the clock's last second.
const LOOK = () => { const s = Lull.view.state(), o = {}; for (const [k, v] of Object.entries(s)) if (typeof v !== 'function' && !['near', 'paused', 'time', 't', 'fall', 'rest', 'note', 'nudges', 'tier', 'lastBy', 'last', 'p', 'why'].includes(k) || (k === 't' && Array.isArray(v))) o[k] = v; return JSON.stringify(o) + '|' + [...document.querySelectorAll('.solfoot button, .solbar span')].map(b => b.textContent + !!b.disabled).join(); };
(async () => {
  const sv = http.createServer((q, r) => { try { const f = q.url === '/' ? '/index.html' : q.url.split('?')[0]; const b = fs.readFileSync(path.join(ROOT, f)); r.setHeader('content-type', MIME[f.split('.').pop()] || ''); r.end(b); } catch (e) { r.statusCode = 404; r.end(); } }).listen(0);
  const b = await chromium.launch(), found = new Set(), end = Date.now() + SEC * 1000; let n = 0; console.log('seed', SEED);
  await Promise.all([0, 1, 2].map(async w => {
    const r = random(SEED + w), c = await b.newContext({ viewport: { width: 393, height: 873 }, hasTouch: true, isMobile: true }), p = await c.newPage(); let what = '';
    const bad = t => { const k = what + ': ' + t; if (!found.has(k.slice(0, 60))) { found.add(k.slice(0, 60)); console.log('FOUND', k.slice(0, 900)); } }; p.on('pageerror', e => bad(e.message));
    const load = async () => { await p.goto(`http://localhost:${sv.address().port}/`); await p.evaluate(() => Lull.insets(30, 16)); }, open = ([g, k, v]) => p.evaluate(([g, k, v]) => { if (k === 'daily') return Lull.open(g, dayNumber()); Lull.data[g][k] = v; Lull.open(g); }, [g, k, v]);
    for (let i = w * 11; Date.now() < end; i++) {
      const K = KINDS[i % KINDS.length]; what = K.join(' '); await load(); if (r() < .3) await p.evaluate(() => { localStorage.clear(); }), await p.evaluate(() => { for (const k of ['sol', 'nono', 'sudoku', 'mines', 'twos', 'blocks', 'slap']) Lull.data[k].cur = null; Lull.data.sol.games = {}; Lull.data.daily.games = {}; }); await open(K); if (K[0] === 'blocks') await p.touchscreen.tap(200, 300);
      for (let j = 0; j < 14; j++) {
        const at = await p.evaluate(q => { const l = [...document.querySelectorAll('#game .card.up,#game [data-c],#game [data-k],#game [data-v],#game [data-d],#game .ng i,#game .tb,#game [data-a=undo],#game [data-a=hint],#game .why button,#game [data-t]')].filter(e => { const b = e.getBoundingClientRect(), on = document.elementFromPoint(b.x + Math.min(12, b.width / 2), b.y + Math.min(9, b.height / 2)); return (e.contains(on) || on?.contains(e)) && b.width && !e.disabled && b.top > 0 && b.bottom < innerHeight && b.left >= 0 && b.right <= innerWidth; }), e = l[Math.floor(q * l.length)]; if (!e) return null; const b = e.getBoundingClientRect(); return [b.x + Math.min(12, b.width / 2), b.y + Math.min(9, b.height / 2)]; }, r());
        if (!at) break; if (K[0] === 'twos' || r() < .25) { const a = r() * 6.3; await p.mouse.move(at[0], at[1]); await p.mouse.down(); await p.mouse.move(at[0] + Math.cos(a) * 90, at[1] + Math.sin(a) * 90, { steps: 3 }); await p.mouse.up(); } else await p.touchscreen.tap(at[0], at[1]);
      }
      if (K[0] === 'slap' && K[2] === false) await p.evaluate(() => { Lull.data.slap.level = 'hard'; });
      const [before, over] = await p.evaluate(`(() => { Lull.sleep(); const s = Lull.view.state(); return [(${LOOK})(), !!(s.over || s.winner >= 0 || s.won === true && !Lull.data.daily.games[dayNumber() + '-mines'])]; })()`);
      await load(); await open(K); const after = await p.evaluate(`(${LOOK})()`); n++;
      if (!over && before !== after) { let a = 0; while (before[a] === after[a]) a++; bad(`not the same after opening it again\n   before …${before.slice(Math.max(0, a - 60), a + 120)}\n   after  …${after.slice(Math.max(0, a - 60), a + 120)}`); }
    }
    await c.close();
  }));
  console.log(n + ' games closed and opened again'); console.log(found.size ? found.size + ' found' : 'nothing found'); await b.close(); sv.close(); process.exit(found.size ? 1 : 0);
})();
