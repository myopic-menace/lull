// Plays the real app in Chromium at three phone sizes. node test/ui.cjs [folder for pictures]
const { chromium } = require('playwright'), http = require('http'), fs = require('fs'), path = require('path');
const ROOT = path.join(__dirname, '../assets/web'), OUT = process.argv[2]; if (OUT) fs.mkdirSync(OUT, { recursive: true });
const MIME = { html: 'text/html', css: 'text/css', js: 'text/javascript', ttf: 'font/ttf' };
let bad = 0; const ok = (n, v) => { if (!v) bad++; console.log((v ? 'ok   ' : 'FAIL ') + n); };
const RED = c => ((c / 13) | 0) % 2;
(async () => {
  const sv = http.createServer((q, r) => { try { const f = q.url === '/' ? '/index.html' : q.url.split('?')[0]; const b = fs.readFileSync(path.join(ROOT, f)); r.setHeader('content-type', MIME[f.split('.').pop()] || ''); r.end(b); } catch (e) { r.statusCode = 404; r.end(); } }).listen(0);
  const url = `http://localhost:${sv.address().port}/`, b = await chromium.launch();
  const run = async (name, w, h, body) => {
    const c = await b.newContext({ viewport: { width: w, height: h }, hasTouch: true, isMobile: true, deviceScaleFactor: 2 }), p = await c.newPage(), errs = [];
    p.on('pageerror', e => errs.push(e.stack)); p.on('console', m => m.type() === 'error' && !/favicon|404/.test(m.text()) && errs.push(m.text()));
    await p.addInitScript(() => { window.LullNative = { calls: [], buzz(k) { this.calls.push('buzz ' + k); }, play(v) { this.calls.push('play ' + v); }, version: () => '0.1' }; });
    await p.goto(url); await p.evaluate(() => { Lull.insets(44, 20); return document.fonts.ready; });
    const J = (f, a) => p.evaluate(f, a), shot = n => OUT && p.screenshot({ path: `${OUT}/${name}-${n}.png` }), open = g => p.click(`[data-g=${g}]`), back = () => J(() => Lull.back());
    const swipe = async (x, y) => { await p.mouse.move(w / 2, h / 2); await p.mouse.down(); await p.mouse.move(w / 2 + x, h / 2 + y, { steps: 3 }); await p.mouse.up(); };
    await body({ p, J, shot, open, back, swipe, w, h }); ok(name + ': no errors ' + errs.join(' '), !errs.length); await c.close();
  };
  const at = (p, c) => p.locator(`.card[data-c="${c}"]`).boundingBox();
  const jobs = [
    run('phone', 393, 873, async ({ p, J, shot, open, back }) => {
      await p.waitForTimeout(200); await shot('home'); ok('home fits sideways', await J(() => document.documentElement.scrollWidth <= innerWidth && document.getElementById('home').scrollWidth <= innerWidth));
      await p.click('#gear'); await p.waitForTimeout(400); await shot('settings'); await p.click('[data-o=sound]'); ok('sound switch is saved', await J(() => JSON.parse(localStorage.lull).sound === false)); ok('back closes the sheet', await back() && await p.locator('#sheet').isHidden());
      await open('sol'); await p.waitForTimeout(300); await shot('sol');
      const S = () => J(() => { const s = Lull.view.state(); return { m: s.moves, s: s.s.length, w: s.w, t: s.t, score: s.score }; });
      let a = await S(); const d = await at(p, await J(() => Lull.view.state().s.at(-1))); await p.touchscreen.tap(d.x + 20, d.y + 30); let n = await S(); ok('deck turns a card', n.m === a.m + 1 && n.w.length === 1);
      // follow hints with taps and drags for a while
      let moved = 0; for (let i = 0; i < 25; i++) { const h = await J(() => Solitaire.hint(Lull.view.state())); if (!h) break; if (h.draw) { await p.touchscreen.tap(d.x + 20, d.y + 30); continue; }
        const [from, to] = await J(h => { const s = Lull.view.state(), f = Solitaire.pile(s, h.from), t = Solitaire.pile(s, h.to); return [f[f.length - h.n], t.at(-1) ?? -1]; }, h); await p.waitForTimeout(290);
        const A = await at(p, from), B = to >= 0 ? await at(p, to) : await p.locator('.slot').nth(h.to[0] === 'f' ? +h.to[1] : 5 + +h.to[1]).boundingBox(), m = (await S()).m;
        await p.mouse.move(A.x + 14, A.y + 9); await p.mouse.down(); await p.mouse.move(B.x + 14, B.y + 20, { steps: 4 }); await p.mouse.up(); if ((await S()).m === m + 1) moved++; else ok('drag ' + JSON.stringify(h), false); }
      ok(`${moved} drags all landed`, moved > 4); await p.waitForTimeout(300); await shot('sol-mid');
      n = await S(); await p.click('[data-a=undo]'); ok('undo', (await S()).m === n.m - 1); n = await S(); await back(); ok('home says a game is waiting', /Game waiting/.test(await p.textContent('#home'))); await p.reload(); await J(() => Lull.insets(44, 20)); await open('sol'); ok('the game is back after closing the app', JSON.stringify(await S()) === JSON.stringify(n));
      await p.click('[data-a=new]'); await p.waitForTimeout(400); await shot('sol-new'); await p.click('[data-o=draw]'); await p.click('[data-n=new]'); n = await S(); ok('new deal', n.m === 0 && n.s === 24); ok('the left game counts as played', await J(() => Lull.data.sol.stats[1].played === 1 && Lull.data.sol.stats[1].won === 0));
      const d2 = await at(p, await J(() => Lull.view.state().s.at(-1))); await p.touchscreen.tap(d2.x + 20, d2.y + 30); await p.waitForTimeout(300); ok('draw three', (await S()).w.length === 3); await shot('sol-three');
    }),
    run('win', 412, 915, async ({ p, J, shot, open }) => {
      // solve a known deal in the rules, save all but the ending, and let the app finish it
      await J(() => { const S = Solitaire; for (let seed = 1; ; seed++) { let s = S.deal(seed, 1); const log = []; for (let i = 0; i < 400 && !S.canFinish(s); i++) { const h = S.hint(s); if (!h) break; if (h.draw) { log.push(0); s = S.draw(s); } else { log.push([h.from, h.n, h.to]); s = S.move(s, h.from, h.n, h.to); } } if (S.canFinish(s)) { Lull.data.sol.cur = { seed, draw: 1, log, t: 200, done: false }; break; } } });
      await open('sol'); await p.waitForTimeout(200); await shot('ready'); await p.click('[data-a=finish]'); await p.waitForFunction(() => Lull.data.sol.cur.done, null, { timeout: 15000 }); await p.waitForTimeout(1500); await shot('toss'); await p.waitForSelector('.winbox:not([hidden])', { timeout: 30000 }); await shot('box');
      ok('win is counted once', await J(() => { const g = Lull.data.sol.stats[1]; return g.won === 1 && g.played === 1 && g.time >= 200; })); ok('win buzzes', await J(() => LullNative.calls.includes('buzz win')));
      await J(() => { Lull.back(); Lull.open('sol'); }); ok('coming back does not count it again', await J(() => Lull.data.sol.stats[1].won === 1) && await p.locator('.winbox').isVisible()); await p.click('[data-a=again]'); ok('play again deals', await J(() => Lull.view.state().moves === 0));
    }),
    run('fly', 360, 740, async ({ p, J, shot, open, back, w, h }) => {
      await open('fly'); await p.waitForTimeout(400); await shot('sub'); await p.click('[data-w=firefly]'); await p.waitForTimeout(300); await shot('firefly'); await p.click('[data-w=plane]'); await p.waitForTimeout(300); await shot('plane'); await p.click('[data-w=sub]');
      ok('a world tap does not start the game', await J(() => Lull.view.state().mode) === 'demo'); await p.touchscreen.tap(w / 2, h / 3);
      await J(() => { const go = () => { const s = Lull.view?.state(); if (s?.mode === 'play' && !s.paused) { const g = s.gates.find(g => g.X + 66 > 88); if (s.y > g.y + 26) document.getElementById('game').dispatchEvent(new PointerEvent('pointerdown', { bubbles: true, cancelable: true })); } if (!window.STOP) requestAnimationFrame(go); }; go(); });
      await p.waitForFunction(() => Lull.view.state().score >= 2, null, { timeout: 30000 }); await shot('play'); ok('back pauses first', await back() && await J(() => Lull.view.state().paused)); await shot('paused'); const y = await J(() => Lull.view.state().y); await p.waitForTimeout(300); ok('nothing moves while paused', y === await J(() => Lull.view.state().y));
      await J(() => { window.STOP = 1; }); await p.touchscreen.tap(w / 2, h / 3); ok('a tap goes on', !(await J(() => Lull.view.state().paused))); await p.waitForFunction(() => Lull.view.state().mode === 'over', null, { timeout: 15000 }); await p.waitForTimeout(600); await shot('over');
      ok('best is saved for this world', await J(() => JSON.parse(localStorage.lull).fly.best.sub >= 2)); await back(); await shot('home'); ok('bars hide in the game and come back', await J(() => LullNative.calls.filter(c => c.startsWith('play')).at(-1) === 'play false' && LullNative.calls.includes('play true')));
    }),
    run('run', 393, 873, async ({ p, J, shot, open, back, swipe }) => {
      await open('run'); await p.waitForFunction(() => Lull.view, null, { timeout: 10000 }); await p.waitForTimeout(500); await shot('fox'); await p.click('[data-h=robot]'); await p.waitForTimeout(400); await shot('robot'); ok('hero is saved', await J(() => Lull.data.run.hero === 'robot'));
      await swipe(-70, 0); ok('a swipe starts and moves', await J(() => { const s = Lull.view.state(); return s.mode === 'play' && s.lane === -1; })); await swipe(70, 0); await swipe(0, -70); await J(() => { TEST_STILL = 1; }); ok('back pauses first', await back() && await J(() => Lull.view.state().paused)); await swipe(70, 0); 
      await J(() => { TEST_STILL = 0; }); await p.waitForFunction(() => Lull.view.state().mode === 'over', null, { timeout: 40000 }); await p.waitForTimeout(700); await shot('over'); ok('best is saved', await J(() => JSON.parse(localStorage.lull).run.best > 0));
      await back(); ok('home', await p.locator('#home').isVisible());
    })
  ];
  await Promise.all(jobs); console.log(bad ? bad + ' failed' : 'all good'); await b.close(); sv.close(); process.exit(bad ? 1 : 0);
})().catch(e => { console.error(e); process.exit(1); });
