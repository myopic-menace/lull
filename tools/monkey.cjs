// Random taps, swipes, holds and back presses in every game, looking for errors and dead ends. node tools/monkey.cjs [seconds] [seed]
const { chromium } = require('playwright'), http = require('http'), fs = require('fs'), path = require('path'), { random } = require('../assets/web/js/rules/solitaire.js');
const ROOT = path.join(__dirname, '../assets/web'), SEC = +process.argv[2] || 60, SEED = +process.argv[3] || Date.now() % 1e6, MIME = { html: 'text/html', css: 'text/css', js: 'text/javascript', ttf: 'font/ttf' };
const GAMES = ['fly', 'run', 'twos', 'blocks', 'slap', 'sol', 'nono', 'sudoku', 'mines', 'today'];
(async () => {
  const sv = http.createServer((q, r) => { try { const f = q.url === '/' ? '/index.html' : q.url.split('?')[0]; const b = fs.readFileSync(path.join(ROOT, f)); r.setHeader('content-type', MIME[f.split('.').pop()] || ''); r.end(b); } catch (e) { r.statusCode = 404; r.end(); } }).listen(0);
  const b = await chromium.launch(), found = new Set(), counts = {}; console.log('seed', SEED);
  await Promise.all([0, 1, 2].map(async n => {
    const r = random(SEED + n), [w, h] = [[393, 873], [360, 640], [430, 932]][n], c = await b.newContext({ viewport: { width: w, height: h }, hasTouch: true, isMobile: true }), p = await c.newPage(); let last = [];
    const bad = t => { const k = t.split('\n').slice(0, 3).join(' | ').replace(/localhost:\d+/g, ''); if (!found.has(k)) { found.add(k); console.log('FOUND', t.slice(0, 700), '\n   after', last.slice(-6).join(' > ')); } };
    p.on('pageerror', e => bad(e.stack)); p.on('console', m => (m.type() === 'error' && !/404/.test(m.text()) || /could not open/.test(m.text())) && bad(m.text()));
    await p.goto(`http://localhost:${sv.address().port}/`); await p.evaluate(() => Lull.insets(30, 16)); const end = Date.now() + SEC * 1000; let g = '';
    for (let i = 0; Date.now() < end; i++) {
      if (await p.evaluate(() => !document.getElementById('home').hidden && document.getElementById('sheet').hidden)) { g = GAMES[(r() * GAMES.length) | 0]; last.push('OPEN ' + g); await p.evaluate(g => document.querySelector(`[data-g=${g}]`).click(), g); await p.waitForTimeout(60); }
      counts[g] = (counts[g] || 0) + 1; const x = 4 + r() * (w - 8), y = 4 + r() * (h - 8), k = r();
      if (k < .34) { const l = await p.evaluate(q => { const s = document.getElementById('sheet'), root = s.hidden ? document.getElementById('game') : s, l = [...root.querySelectorAll('button:not([disabled]),.card.up,[data-c]')].filter(e => { const b = e.getBoundingClientRect(); return b.width && b.top >= 0 && b.bottom <= innerHeight && e.dataset.a !== 'home'; }); const e = l[Math.floor(q * l.length)]; if (!e) return null; const b = e.getBoundingClientRect(); return [b.x + Math.min(12, b.width / 2), b.y + Math.min(9, b.height / 2), JSON.stringify(e.dataset)]; }, r()); if (l) { last.push('tap ' + l[2]); await p.touchscreen.tap(l[0], l[1]); } }
      else if (k < .5) { last.push(`tap ${x | 0},${y | 0}`); await p.touchscreen.tap(x, y); }
      else if (k < .92) { const a = r() * 6.3, d = 30 + r() * 180; last.push(`drag ${x | 0},${y | 0}`); await p.mouse.move(x, y); await p.mouse.down(); if (r() < .1) await p.waitForTimeout(420); await p.mouse.move(x + Math.cos(a) * d, y + Math.sin(a) * d, { steps: 3 }); await p.mouse.up(); }
      else if (k < .935) { last.push('reload'); await p.reload(); await p.evaluate(() => Lull.insets(30, 16)); }
      else if (k < .95) { last.push('back'); await p.evaluate(() => Lull.back()); }
      else await p.waitForTimeout(r() * 500);
      // things that must always hold
      const wrong = await p.evaluate(() => { const g = document.getElementById('game'), o = []; if (document.documentElement.scrollWidth > innerWidth + 1) o.push('wider than the screen'); if (!g.hidden && !g.children.length) o.push('an empty game'); if (/NaN|undefined|Infinity|\[object/.test(document.body.innerText)) o.push('odd words: ' + document.body.innerText.match(/.{0,30}(NaN|undefined|Infinity|\[object).{0,20}/)[0]); if (!g.hidden && g.className.includes('g-sol') && Lull.view) { const s = Lull.view.state(), n = [...s.t, ...s.f, ...(s.c || []), s.s || [], s.w || []].flat(); if (new Set(n).size !== document.querySelectorAll('.card').length) o.push('cards missing ' + n.length); } return o.join(); });
      if (wrong) bad(wrong + ' in ' + g);
    }
    let i = 0; while (i++ < 5 && await p.evaluate(() => document.getElementById('home').hidden)) await p.evaluate(() => Lull.back()); if (i > 5) bad('could not leave ' + g); await c.close();
  }));
  console.log(JSON.stringify(counts)); console.log(found.size ? found.size + ' found' : 'nothing found'); await b.close(); sv.close(); process.exit(found.size ? 1 : 0);
})();
