// Lull: what is saved, moving between screens, sheets, and the link to Android (window.LullNative).
const GAMES = { fly: flyerView, run: runnerView, twos: twosView, blocks: blocksView, slap: ratSlapView, sol: solitaireView, nono: nonogramView, sudoku: sudokuView, mines: minesView };
{
  const $ = i => document.getElementById(i), KEY = 'lull';
  const data = { sound: true, buzz: true, fly: { world: 'sub', best: {} }, run: { hero: 'fox', best: 0 }, sol: { cur: null, stats: {}, opts: { draw: 1, fair: true } },
    twos: { cur: null, past: [], best: 0 }, blocks: { cur: null, best: 0 }, slap: { cur: null, two: false, level: 'medium', won: 0, lost: 0 },
    nono: { cur: null, size: 10, solved: {}, patterns: 0 }, sudoku: { cur: null, level: 'medium', stats: {} }, mines: { cur: null, level: 'medium', stats: {} } };
  try { // take what was saved, keep the shape above
    const o = JSON.parse(localStorage.getItem(KEY)) || {};
    for (const k of ['sound', 'buzz']) if (typeof o[k] === 'boolean') data[k] = o[k];
    if (FLY_WORLDS[o.fly?.world]) data.fly.world = o.fly.world; Object.assign(data.fly.best, o.fly?.best);
    if (RUNNERS[o.run?.hero]) data.run.hero = o.run.hero; data.run.best = o.run?.best || 0;
    data.sol.cur = o.sol?.cur || null; Object.assign(data.sol.stats, o.sol?.stats); Object.assign(data.sol.opts, o.sol?.opts);
    for (const k of ['twos', 'blocks', 'slap', 'nono', 'sudoku', 'mines']) Object.assign(data[k], o[k]);
  } catch (e) { /* start fresh */ }
  let where = 'home', view = null, top = 0, bottom = 0, k = 1, sayT, onSheet = null;
  const save = () => { try { localStorage.setItem(KEY, JSON.stringify(data)); } catch (e) { /* storage is full */ } };
  const sfx = n => { if (data.sound) Sound.play(n); };
  const buzz = n => { if (data.buzz) window.LullNative?.buzz(n); };
  const say = t => { $('say').textContent = t; $('say').classList.add('on'); clearTimeout(sayT); sayT = setTimeout(() => $('say').classList.remove('on'), 2400); };
  const best = o => Math.max(0, ...Object.values(o));

  // ---- the opening screen
  function home() {
    const s = data.sol, wins = Object.values(s.stats).reduce((a, g) => a + g.won, 0), count = g => Object.values(g.stats).reduce((a, l) => a + l.won, 0), pics = Object.keys(data.nono.solved).length, going = s.cur && s.cur.log.length && !s.cur.done;
    const TILES = { 'Five minutes': [['fly', FLY_WORLDS[data.fly.world], best(data.fly.best) ? `Best ${best(data.fly.best)}` : 'Three worlds to fly'], ['run', 'Rooftop Dash', data.run.best ? `Best ${data.run.best.toLocaleString()} m` : 'Run, jump and slide'],
        ['twos', '2048', data.twos.best ? `Best ${data.twos.best.toLocaleString()}` : 'Slide and match'], ['blocks', 'Falling Blocks', data.blocks.cur && data.blocks.cur.score ? 'Game waiting' : data.blocks.best ? `Best ${data.blocks.best.toLocaleString()}` : 'Fill the rows'], ['slap', 'Rat Slap', 'Against Bolt, or two on one phone']],
      'Sit down': [['sol', 'Solitaire', going ? 'Game waiting' : wins ? `${wins} won` : 'Deal a new game'], ['nono', 'Nonogram', pics ? `${pics} of ${Pictures.LIST.length} pictures` : 'Uncover a picture'],
        ['sudoku', 'Sudoku', data.sudoku.cur && !data.sudoku.cur.done && data.sudoku.cur.past.length ? 'Game waiting' : count(data.sudoku) ? `${count(data.sudoku)} solved` : 'Four levels'], ['mines', 'Minesweeper', data.mines.cur?.mines && !data.mines.cur.won && data.mines.cur.hit < 0 ? 'Game waiting' : count(data.mines) ? `${count(data.mines)} cleared` : 'Never a guess']] };
    $('home').innerHTML = `<svg class="bd" viewBox="0 0 412 470" preserveAspectRatio="xMidYMin slice" aria-hidden="true">${nightFair()}</svg><div class="hb" style="padding-top:${Math.max(top, 24) + 18}px;padding-bottom:${bottom + 28}px"><header><h1 class="h1">Lull</h1><button id="gear" aria-label="Settings"><svg class="i" viewBox="0 0 24 24"><path d="M4 7h9M19 7h1M4 17h1M11 17h9M16 4.500v5M8 14.500v5"/></svg></button></header>
      ${Object.entries(TILES).map(([t, l]) => `<h2 class="h2">${t}</h2><div class="g2">${l.map((g, i) => `<button data-g="${g[0]}" class="gt glass"><span class="gp">${scene(g[0], { fly: data.fly.world, hero: data.run.hero }, i === l.length - 1 && i % 2 === 0)}</span><b>${g[1]}</b><small>${g[2]}</small></button>`).join('')}</div>`).join('')}</div>`;
  }
  $('home').onclick = e => { const g = e.target.closest('[data-g]')?.dataset.g; if (g) { sfx('tap'); open(g); } if (e.target.closest('#gear')) settings(); };
  function settings() {
    const row = (n, t, d) => `<button class="line" role="switch" data-o="${n}" aria-checked="${data[n]}"><span><b>${t}</b><small>${d}</small></span><i class="sw"></i></button>`;
    sheet(`<h2 class="h2">Settings</h2>${row('sound', 'Sound', 'Cards, tiles, wings and footsteps')}${row('buzz', 'Vibration', 'When you crash or win')}<p class="ver">Lull ${window.LullNative?.version?.() || ''}</p>`, e => { const o = e.target.closest('[data-o]')?.dataset.o; if (o) { data[o] = !data[o]; save(); sfx('tap'); settings(); } });
  }

  // ---- sheets
  function sheet(html, click) { $('sheet').hidden = false; $('sheet').firstElementChild.innerHTML = html; $('sheet').firstElementChild.style.paddingBottom = bottom + 22 + 'px'; onSheet = click; }
  const closeSheet = () => { $('sheet').hidden = true; onSheet = null; };
  $('sheet').onclick = e => { if (e.target === $('sheet')) closeSheet(); else onSheet?.(e); };

  // The part of the screen where a swipe from the side belongs to the game, not to Android's back gesture. Keep it as small as the game allows.
  let guarded = '0,0';
  function guard(a, b) { const n = [Math.round(a), Math.round(b)]; if (n.join() === guarded) return; guarded = n.join(); window.LullNative?.guard?.(...n); }
  const guardBoard = e => { const r = e.getBoundingClientRect(); guard(r.top, r.bottom); };

  // ---- games: drawn 412 units wide, scaled to the screen
  const app = { data, save, sfx, buzz, say, sheet, closeSheet, sheetOpen: () => !$('sheet').hidden, home: goHome, guard, guardBoard, redraw: () => show(where) };
  function show(g) {
    view?.stop(); view = null; where = g; guard(0, 0);
    const box = $('game'); box.hidden = g === 'home'; $('home').hidden = g !== 'home';
    window.LullNative?.play?.(g === 'fly' || g === 'run');
    if (g === 'home') { box.innerHTML = ''; home(); return; }
    const w = innerWidth, h = innerHeight; k = Math.min(w / 412, h / 700);
    Object.assign(app, { k, h: Math.round(h / k), top: top / k, bottom: bottom / k });
    box.className = 'game g-' + g; box.style.cssText = `height:${app.h}px;left:${(w - 412 * k) / 2}px;transform:scale(${k});--top:${Math.max(app.top, 20)}px;--bottom:${app.bottom}px`;
    view = GAMES[g](box, app);
  }
  let three;
  const need3D = () => three = three || new Promise((ok, no) => { const s = document.createElement('script'); s.src = 'js/three.min.js'; s.onload = ok; s.onerror = no; document.body.append(s); });
  function open(g) { if (g === 'run') need3D().then(() => show('run')); else show(g); }
  function goHome() { closeSheet(); $('home').scrollTop = 0; show('home'); }

  // ---- called from Android, and when the screen changes
  window.Lull = {
    insets(t, b) { if (t === top && b === bottom) return; top = t; bottom = b; if (where === 'home') home(); else if (!view?.pause) show(where); },
    back() { if (!$('sheet').hidden) { closeSheet(); return true; } if (where === 'home') return false; if (view?.pause?.()) return true; goHome(); return true; },
    sleep() { view?.pause?.(); save(); Sound.sleep(); },
    get view() { return view; }, data, open
  };
  document.addEventListener('visibilitychange', () => { if (document.hidden) window.Lull.sleep(); });
  let size = innerWidth + 'x' + innerHeight;
  addEventListener('resize', () => { const n = innerWidth + 'x' + innerHeight; if (n === size) return; size = n; if (where !== 'home') show(where); });
  addEventListener('contextmenu', e => e.preventDefault());
  show('home');
  (window.requestIdleCallback || setTimeout)(() => need3D()); // ready before it is wanted
}
