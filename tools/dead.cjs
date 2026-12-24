// Presses every button in every game, in many states, and lists the ones after which nothing at all changes. node tools/dead.cjs [seed]
const { chromium } = require('playwright'), http = require('http'), fs = require('fs'), path = require('path');
const ROOT = path.join(__dirname, '../assets/web'), MIME = { html: 'text/html', css: 'text/css', js: 'text/javascript', ttf: 'font/ttf' };
const STATES = {
  fly: ['', 'tap'], run: ['', 'tap'], twos: ['', 'play'], blocks: ['', 'tap', 'pause'], slap: ['', 'two'], sol: ['klondike', 'freecell', 'spider', 'tripeaks', 'pyramid', 'yukon', 'golf'], nono: ['', 'sketch'], sudoku: ['classic', 'diagonal', 'sums'], mines: ['', 'play'], today: [''], home: [''], settings: ['']
};
(async () => {
  const sv = http.createServer((q, r) => { try { const f = q.url === '/' ? '/index.html' : q.url.split('?')[0]; const b = fs.readFileSync(path.join(ROOT, f)); r.setHeader('content-type', MIME[f.split('.').pop()] || ''); r.end(b); } catch (e) { r.statusCode = 404; r.end(); } }).listen(0);
  const b = await chromium.launch(), dead = new Map(); let n = 0; const jobs = Object.entries(STATES).flatMap(([g, l]) => l.map(s => [g, s]));
  await Promise.all([0, 1, 2].map(async w => {
    const c = await b.newContext({ viewport: { width: 393, height: 873 }, hasTouch: true, isMobile: true, reducedMotion: 'reduce' }), p = await c.newPage(); p.setDefaultTimeout(4000);
    await p.addInitScript(() => { window.LullNative = { n: 0, buzz() { this.n++; }, play() {}, awake() {}, guard() {}, copyOut() { this.n++; }, copyIn() { this.n++; }, version: () => 'test' }; });
    const J = (f, a) => p.evaluate(f, a);
    const start = async (g, s) => {
      await J(() => localStorage.clear()).catch(() => {}); await p.goto(`http://localhost:${sv.address().port}/`); await J(() => { Lull.insets(44, 20); });
      await J(([g, s]) => { const D = Lull.data; if (g === 'sol') D.sol.kind = s; if (g === 'sudoku') D.sudoku.kind = s; if (s === 'two') D.slap.two = true; if (s === 'sketch') D.nono.sketch = { size: 10, art: Array(10).fill('rr........'), past: ['x'], title: '', id: 0 }; }, [g, s]);
      if (g === 'home') return; if (g === 'settings') return p.click('#gear'); await J(g => Lull.start(g), g); await p.waitForTimeout(g === 'run' ? 900 : 250);
      if (s === 'sketch') for (const b of ['[data-a=pics]', '[data-w]', '#sheet [data-s]']) { await p.click(b); await p.waitForTimeout(60); }
      if (s === 'tap' || s === 'pause') { await p.touchscreen.tap(200, 420); await p.waitForTimeout(120); if (s === 'pause') await J(() => Lull.back()); }
    };
    const see = () => J(() => { const v = Lull.view?.state?.(); let st = ''; try { st = JSON.stringify(v, (k, x) => ['time', 't', 'fall', 'rest', 'wait', 'next', 'dist', 'y', 'x'].includes(k) ? 0 : x) || ''; } catch (e) { /* too deep */ } return [document.body.innerHTML.replace(/style="[^"]*"/g, '').replace(/\d+:\d\d/g, ''), document.getElementById('say').className, st.length > 2e5 ? '' : st, LullNative.n].join('|'); });
    const list = () => J(() => { const sheet = !document.getElementById('sheet').hidden, box = sheet ? '#sheet' : document.getElementById('home').hidden ? '#game' : '#home'; return [...document.querySelectorAll(`${box} button`)].map((d, i) => { const r = d.getBoundingClientRect(), cs = getComputedStyle(d); return { i, off: d.disabled || !r.width || cs.visibility === 'hidden' || cs.pointerEvents === 'none', name: (d.getAttribute('aria-label') || d.textContent).trim().slice(0, 40), data: JSON.stringify(d.dataset), box, on: d.getAttribute('aria-checked') === 'true' && d.getAttribute('role') === 'radio' || d.getAttribute('aria-pressed') === 'true' }; }).filter(d => !d.off); });
    for (;;) {
      const job = jobs.shift(); if (!job) break; const [g, s] = job;
      // the screen itself, and one sheet deep behind each of its buttons
      const press = async (trail) => { await start(g, s); for (const t of trail) { await p.locator(`${t.box} button`).nth(t.i).click({ force: true }).catch(() => {}); await p.waitForTimeout(90); } };
      const visit = async (trail, deep) => {
        await press(trail); const all = await list(), seen = new Set(), l = all.filter(d => { const k = d.data.replace(/\d+/g, '#') + d.box; if (seen.has(k) && all.length > 24) return false; seen.add(k); return true; });
        for (const d of l) {
          await press(trail); const a = await see(); if (await p.locator(`${d.box} button`).nth(d.i).click({ timeout: 1500 }).then(() => false, () => true)) { dead.set(`${g} ${s}: covered "${d.name}" ${d.data}`, trail.map(t => t.name).join(' > ')); continue; }
          await p.waitForTimeout(60); n++; if (await see() === a) { await p.waitForTimeout(500); if (await see() === a) dead.set(`${g} ${s}: "${d.name}" ${d.data}${d.on ? ' (already chosen)' : ''}`, trail.map(t => t.name).join(' > ')); }
          else if (deep && await J(() => !document.getElementById('sheet').hidden) && d.box !== '#sheet') await visit([...trail, d], false);
        }
      };
      await visit([], true);
    }
    await c.close();
  }));
  for (const [k, v] of dead) console.log(`DEAD ${k}${v ? '  after ' + v : ''}`); console.log(`${n} presses, ${dead.size} without an answer`); await b.close(); sv.close();
})();
