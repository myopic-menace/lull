// Lull: what is saved, moving between screens, sheets, and the link to Android (window.LullNative).
const GAMES = { fly: flyerView, run: runnerView, twos: twosView, blocks: blocksView, slap: ratSlapView, sol: solitaireView, nono: nonogramView, sudoku: sudokuView, mines: minesView };
{
  const $ = i => document.getElementById(i);
  const healed = Copy.heal(localStorage, window.LullNative?.spare?.());
  let who = Players.read(localStorage);
  const player = () => who.list.find(p => p.id === who.now), several = () => who.list.length > 1;
  let lost = false; // a save that couldn't be read
  function load(key) {
    const data = { sound: true, buzz: true, fly: { world: 'sub', best: {}, flights: 0, passed: 0, extra: 0, goal: 0, tally: 0, race: null, raced: 0 }, run: { hero: 'fox', best: 0, runs: 0, metres: 0, gems: 0, goal: 0, race: null, raced: 0 },
      sol: { kind: 'klondike', cur: null, games: {}, stats: {}, opts: { draw: 1, fair: true, suits: 1, hard: 0, up: false }, road: { at: 0, cur: null, stars: {} } }, daily: { day: 0, games: {}, done: {}, late: {}, quick: { day: 0, n: 0, done: {} } },
      twos: { size: 4, boards: {}, cur: null, past: [], best: 0, top: 0, games: 0, goal: 0, tally: 0 }, blocks: { cur: null, best: 0, mode: 'classic', start: 1, sprint: 0, calm: 0, dig: 0, rush: 0, foe: 'match', every: 2.4, versus: {}, games: 0, lines: 0, kept: {}, goal: 0, tally: 0 },
      slap: { cur: null, two: false, level: 'match', won: 0, lost: 0, row: 0, bestRow: 0, streak: 0, fast: 0, pace: 900, rules: {}, foe: '', cats: {}, goal: 0, tally: 0 },
      nono: { cur: null, size: 10, kept: {}, solved: {}, murals: {}, patterns: 0, clean: 0, sketch: null, drawn: [], drew: 0, mine: {}, shelf: false, cross: true }, sudoku: { cur: null, level: 'medium', kind: 'classic', stats: {}, check: false }, mines: { cur: null, level: 'medium', stats: {} } };
    try { // take what was saved, keep the shape above
      const o = JSON.parse(localStorage.getItem(key)) || {};
      for (const k of ['sound', 'buzz']) if (typeof o[k] === 'boolean') data[k] = o[k];
      const same = (a, b) => a === null ? typeof b === 'object' : (typeof a === typeof b && b !== null && Array.isArray(a) === Array.isArray(b)); // a part of the wrong kind is left out
      const take = (to, from) => { for (const k in from) if (!(k in to) || same(to[k], from[k])) to[k] = k === 'opts' ? take(to[k], from[k]) : from[k]; return to; };
      for (const k of [...Object.keys(GAMES), 'daily']) take(data[k], o[k]);
      if (!TWOS_SIZES.some(z => z[0] === data.twos.size)) data.twos.size = 4; if (!BLOCK_MODES.some(m => m[0] === data.blocks.mode)) data.blocks.mode = 'classic'; if (!BOLT_PLAYS.some(b => b[0] === data.blocks.foe)) data.blocks.foe = 'match';
      if (!SUDOKU_KINDS.some(k => k[0] === data.sudoku.kind)) data.sudoku.kind = 'classic';
      if (!SOL_NAMES[data.sol.kind]) data.sol.kind = 'klondike'; { const r = data.sol.road; if (!r.stars || typeof r.stars !== 'object') r.stars = {}; if (!ROAD[r.at - 1]) r.at = 0; }
      if (data.slap.foe && !CATS.LOOK[data.slap.foe]) data.slap.foe = ''; if (!FLY_WORLDS[data.fly.world]) data.fly.world = 'sub'; if (!RUNNERS[data.run.hero]) data.run.hero = 'fox';
    } catch (e) { lost = true; keep(key + '-bad', localStorage.getItem(key), true); /* start fresh, with the old save put aside */ }
    return data;
  }
  const data = load(Players.slot(who.now)); // always this same object: another player's saves are put into it
  let homeAt = 0, where = 'home', view = null, top = 0, bottom = 0, k = 1, sayT, onSheet = null, onUp = null, viaGear = false; // onUp: the sheet that back goes to
  function keep(key, o, raw) { try { localStorage.setItem(key, raw ? o : JSON.stringify(o)); return true; } catch (e) { return false; /* storage is full */ } };
  let full = false; // said once that nothing can be saved
  const save = () => { const ok = keep(Players.slot(who.now), data); if (!ok && !full) say('Your phone is out of space, so your games can’t be saved'); full = !ok; return ok; };
  // A second copy of everything in a file of Android's own, renewed when you leave the app and when the players change.
  let spared = ''; const spare = () => { if (!window.LullNative?.keepSpare) return; const t = Copy.make(localStorage, '', 0); if (t !== spared) window.LullNative.keepSpare(spared = t); };
  // Text as large as the phone is set to. Sheets never get narrower than a small phone, and the boards already fill the screen.
  let larger = window.LullNative?.text?.() || 1; const text = () => { const n = Math.max(1, Math.min(1.6, larger)), s = document.documentElement.style; s.setProperty('--text', Math.min(n, 1.3)); s.setProperty('--sheet', Math.max(1, Math.min(n, innerWidth / 320))); }; text();
  const sfx = (n, x) => { if (data.sound) Sound.play(n, x); };
  const buzz = n => { if (data.buzz) window.LullNative?.buzz(n); };
  const say = t => { if (!t) return $('say').classList.remove('on'); $('say').textContent = t; $('say').classList.toggle('up', ['run', 'fly', 'slap'].includes(where)); $('say').classList.add('on'); clearTimeout(sayT); sayT = setTimeout(() => $('say').classList.remove('on'), 2400); };
  const best = o => Math.max(0, ...Object.values(o));

  // ---- the opening screen
  let homeDay = 0;
  function home() {
    homeDay = dayNumber();
    const s = data.sol, wins = Object.values(s.stats).reduce((a, g) => a + g.won, 0), count = g => Object.values(g.stats).reduce((a, l) => a + l.won, 0), pics = Object.keys(data.nono.solved).length, going = [s.road.at ? s.road.cur : null, s.kind === 'klondike' ? s.cur : s.games[s.kind]].some(c => c && c.log?.length && !c.done), today = data.daily.done[dayNumber()] || {}, did = Object.keys(today).length;
    const twosBest = data.twos.size === 4 ? data.twos.best : data.twos.boards[data.twos.size]?.best; // a tile shows the best of what it opens
    const TILES = { 'Five minutes': [['fly', FLY_WORLDS[data.fly.world], data.fly.best[data.fly.world] ? `Best ${data.fly.best[data.fly.world]}` : 'Three worlds to fly'], ['run', 'Rooftop Dash', data.run.best ? `Best ${data.run.best.toLocaleString()} m` : 'Run, jump and slide'],
        ['twos', '2048', twosBest ? `Best ${twosBest.toLocaleString()}` : 'Slide and match'], ['blocks', 'Falling Blocks', data.blocks.cur && data.blocks.cur.score ? 'Game waiting' : blocksBest(data.blocks)[data.blocks.mode] ? blocksBest(data.blocks)[data.blocks.mode] : 'Fill the rows'], ['slap', 'Rat Slap', 'Bolt, five cats or a friend']],
      'Sit down': [['sol', 'Solitaire', going ? 'Game waiting' : wins ? `${wins.toLocaleString()} won` : 'Deal a new game'], ['nono', 'Nonogram', data.nono.cur && !data.nono.cur.done && data.nono.cur.past?.length ? 'Game waiting' : pics ? `${pics} of ${Pictures.LIST.length} pictures` : 'Uncover a picture'],
        ['sudoku', 'Sudoku', data.sudoku.cur && !data.sudoku.cur.done && data.sudoku.cur.past?.length ? 'Game waiting' : count(data.sudoku) ? `${count(data.sudoku).toLocaleString()} solved` : 'Four levels'], ['mines', 'Minesweeper', data.mines.cur?.mines && !data.mines.cur.won && data.mines.cur.hit < 0 ? 'Game waiting' : count(data.mines) ? `${count(data.mines).toLocaleString()} cleared` : 'Never a guess'],
        ['today', 'Today’s puzzles', did === 4 ? 'All four done' : did ? `${did} of 4 done` : 'One of each, new every day']] };
    $('home').innerHTML = `<svg class="bd" viewBox="0 0 412 470" preserveAspectRatio="xMidYMin slice" aria-hidden="true">${nightFair()}</svg><div class="hb" style="padding-top:${Math.max(top, 24) + 18}px;padding-bottom:${bottom + 28}px"><header><h1 class="h1">Lull</h1>${several() ? `<button id="who" aria-label="${esc(player().name)} is playing. Change player"><span>${esc(player().name)}</span></button>` : ''}<button id="gear" aria-label="Settings"><svg class="i" viewBox="0 0 24 24"><path d="M4 7h9M19 7h1M4 17h1M11 17h9M16 4.500v5M8 14.500v5"/></svg></button></header>
      ${Object.entries(TILES).map(([t, l]) => `<h2 class="h2">${t}</h2><div class="g2">${l.map((g, i) => `<button data-g="${g[0]}" class="gt glass"><span class="gp">${scene(g[0], { fly: data.fly.world, hero: data.run.hero }, i === l.length - 1 && i % 2 === 0)}</span><b>${g[1]}</b><small>${g[2]}</small></button>`).join('')}</div>`).join('')}</div>`;
  }
  // Every cat answers a tap. The one at the fair sits behind the page, so its place is looked up.
  function pet(k, d) { sfx('meow', CATS.SAY[k]); buzz('tap'); say(CATS.SAY[k][0]); d.classList.remove('petted'); void d.getBoundingClientRect(); d.classList.add('petted'); }
  $('home').addEventListener('click', e => { const d = !e.target.closest('button') && $('home').querySelector('.bd [data-cat]'), r = d && d.getBoundingClientRect(); if (r && Math.abs(e.clientX - r.x - r.width / 2) < 30 && Math.abs(e.clientY - r.y - r.height / 2) < 28) pet(d.dataset.cat, d); });
  $('game').addEventListener('click', e => { const d = e.target.closest('[data-cat]'); if (d) { e.stopPropagation(); pet(d.dataset.cat, d); } }, true);
  $('home').onclick = e => { const g = e.target.closest('[data-g]')?.dataset.g; if (g) { sfx('tap'); if (g === 'today') daily(); else open(g); } if (e.target.closest('#gear')) settings(); if (e.target.closest('#who')) { sfx('tap'); viaGear = false; players(); } };
  function settings() {
    const row = (n, t, d) => `<button class="line" role="switch" data-o="${n}" aria-checked="${data[n]}"><span><b>${t}</b><small>${d}</small></span><i class="sw"></i></button>`;
    sheet(`<h2 class="h2">Settings</h2>${row('sound', 'Sound', 'Cards, tiles, wings and footsteps')}${row('buzz', 'Vibration', 'Small taps as you play, more when you crash or win')}<button class="line" data-n="1"><span><b>Your numbers</b><small>Wins, best times and records in every game</small></span>${ico('right')}</button><button class="line" data-p="1"><span><b>Players</b><small>${several() ? `${esc(player().name)} is playing` : 'Separate scores and saved games for someone else'}</small></span>${ico('right')}</button>${window.LullNative?.copyOut ? `<button class="line" data-keep="1"><span><b>Keep a copy</b><small>Scores and saved games${several() ? ' of everyone' : ''}, also for a new phone</small></span>${ico('right')}</button>` : ''}<p class="ver">Lull ${window.LullNative?.version?.() || ''}</p>`, e => { const o = e.target.closest('[data-o]')?.dataset.o; if (o) { data[o] = !data[o]; save(); sfx('tap'); settings(); } if (e.target.closest('[data-n]')) { sfx('tap'); numbers(); } if (e.target.closest('[data-p]')) { sfx('tap'); viaGear = true; players(); } if (e.target.closest('[data-keep]')) { sfx('tap'); copies(); } });
  }
  // Everything in one file. Android asks where it goes, or which one to open.
  function copies() {
    say(''); const before = localStorage.getItem(Copy.BEFORE);
    sheet(`<h2 class="h2">Keep a copy</h2><p>One file with ${several() ? 'every player’s' : 'all your'} scores, settings and saved games. Keep it somewhere safe, or open it in Lull on a new phone.</p><button class="pill wide" data-n="1">Save a copy</button><button class="pill plain wide" data-i="1">Open a copy</button>${before ? `<button class="pill plain wide" data-u="1">${undone(before) ? 'Bring back the copy you undid' : 'Undo the last copy you opened'}</button>` : ''}`, e => {
      const hit = k => e.target.closest(`[data-${k}]`); if (hit('n') || hit('i') || hit('u')) sfx('tap');
      if (hit('n')) { save(); window.LullNative.copyOut(`Lull ${new Date().toLocaleDateString('sv')}.json`); } if (hit('i')) window.LullNative.copyIn(); if (hit('u')) bring(before, true);
    }, { up: settings });
  }
  const undone = t => { try { return JSON.parse(t).undone === 1; } catch (e) { return false; } }; // the last copy was undone, so what is kept now is that copy
  function bring(text, undo) { // asks first, and what was here can be put back
    const o = Copy.read(text); if (!o) return say('That file isn’t a copy from Lull'); const redo = undo && undone(text), names = Copy.names(o), now = Copy.names(Copy.read(Copy.make(localStorage)) || { players: null, saves: {} }), list = l => l.map(esc).join(', ');
    sheet(`<h2 class="h2">${redo ? 'Bring the copy back?' : undo ? 'Put back what was here?' : 'Open this copy?'}</h2><p>${o.when ? `From ${new Date(o.when).toLocaleDateString('en-US', { month: 'long', day: 'numeric', year: 'numeric' })}${names.length > 1 ? ', with ' + list(names) : ''}. ` : ''}It takes the place of ${now.length > 1 ? `everything of ${list(now)}` : 'your scores and saved games'} on this phone.${undo ? '' : ' You can undo it from Settings.'}</p><button class="pill wide" data-n="1">Leave it as it is</button><button class="pill plain wide" data-y="1">${redo ? 'Bring it back' : undo ? 'Put it back' : 'Open the copy'}</button>`, e => {
      if (e.target.closest('[data-n]')) { sfx('tap'); closeSheet(); } if (!e.target.closest('[data-y]')) return; save();
      if (!Copy.put(localStorage, o, Copy.make(localStorage, window.LullNative?.version?.() || '', Date.now(), undo && !redo))) return say('Your phone is out of space, so nothing was changed');
      who = Players.read(localStorage); Object.assign(data, load(Players.slot(who.now))); closeSheet(); spare(); home(); sfx('win'); say(redo ? 'The copy is back' : undo ? 'Everything is back' : 'The copy is open');
    }, { up: copies });
  }
  // Players: each has saves of their own. Only ever opened from the opening screen, so no game is running.
  function become(next, gone) { // the list as it will be, and who leaves it. False if the phone has no room to write it down
    if (gone) localStorage.removeItem(Players.slot(gone));
    if (!gone && !save() || !keep(Players.KEY, next)) { say('Your phone is out of space'); return false; }
    const on = who.now, { sound, buzz } = data, fresh = localStorage.getItem(Players.slot(next.now)) === null; who = next;
    if (who.now !== on) { Object.assign(data, load(Players.slot(who.now))); if (fresh) Object.assign(data, { sound, buzz }); save(); }
    spare(); home(); return true;
  }
  function players() {
    say('');
    sheet(`<h2 class="h2">Players</h2><div role="radiogroup" aria-label="Who is playing">${who.list.map(p => `<div class="line"><button class="line" role="radio" data-w="${p.id}" aria-checked="${p.id === who.now}"><i class="dot"></i><span><b>${esc(p.name)}</b></span></button><button class="edit" data-e="${p.id}" aria-label="Change ${esc(p.name)}">${ico('pen')}</button></div>`).join('')}</div>
      <p class="rules">Each player has their own scores, saved games and settings.</p>${who.list.length < Players.MAX ? '<button class="pill plain wide" data-n="1">Add a player</button>' : ''}`, e => {
      const w = +e.target.closest('[data-w]')?.dataset.w, ed = +e.target.closest('[data-e]')?.dataset.e;
      if (w) { sfx('tap'); if (w === who.now) return closeSheet(); if (become({ ...who, now: w })) { closeSheet(); say(`${player().name} is playing`); } }
      if (ed) { sfx('tap'); naming(who.list.find(p => p.id === ed)); } if (e.target.closest('[data-n]')) { sfx('tap'); naming(); }
    }, viaGear ? { up: settings } : {});
  }
  function naming(p) { // at the top of the screen, clear of the keyboard
    say('');
    sheet(`<h2 class="h2">${p ? 'Change player' : 'New player'}</h2><form><input class="name" aria-label="Name" placeholder="Name" value="${p ? esc(p.name) : ''}" maxlength="${Players.LONG}" autocomplete="off" autocapitalize="words" spellcheck="false" enterkeyhint="done"><button class="pill wide" data-n="1">${p ? 'Save' : 'Start playing'}</button></form>${p && p.id !== 1 ? '<button class="pill plain wide" data-r="1">Remove player</button>' : ''}`, e => {
      if (e.target.closest('[data-n]')) { const t = $('sheet').querySelector('input').value; sfx('tap'); if (p) { if (become(Players.rename(who, p.id, t))) players(); } else if (become(Players.add(who, t))) { closeSheet(); say(`${player().name} is playing`); } }
      if (e.target.closest('[data-r]')) { sfx('tap'); removing(p); }
    }, { high: true, up: players }); if (!p) $('sheet').querySelector('input').focus();
  }
  function removing(p) {
    sheet(`<h2 class="h2">Remove ${esc(p.name)}?</h2><p>Their scores and saved games will be gone for good.</p><button class="pill wide" data-n="1">Keep</button><button class="pill plain wide" data-r="1">Remove</button>`, e => {
      if (e.target.closest('[data-n]')) { sfx('tap'); players(); }
      if (e.target.closest('[data-r]') && become(Players.remove(who, p.id), p.id)) { sfx('tap'); players(); say(`${p.name} is removed`); }
    }, { up: players });
  }
  function numbers() {
    sheet(`<h2 class="h2">Your numbers</h2>${several() ? `<button class="line" data-b="1"><span><b>Side by side</b><small>Who holds each record on this phone</small></span>${ico('right')}</button>` : ''}${allNumbers(data).map(([t, l]) => `<section class="tally"><h3>${t}</h3>${l.map(([k, v]) => `<p><span>${k}</span><b>${v}</b></p>`).join('')}</section>`).join('')}`, e => { if (e.target.closest('[data-b]')) { sfx('tap'); compare(); } }, { up: settings });
  }
  // Every player's best at each thing, the best first. The others' saves are only read.
  function compare() {
    const l = sideBySide(who.list.map(p => [p.name, p.id === who.now ? data : load(Players.slot(p.id))]));
    sheet(`<h2 class="h2">Side by side</h2>${l.map(([t, rows]) => `<section class="tally"><h3>${t}</h3>${rows.map(([name, v]) => `<p><span>${esc(name)}</span><b>${v}</b></p>`).join('')}</section>`).join('') || '<p class="rules">Play a game and it shows up here.</p>'}`, null, { up: numbers });
  }
  // Today's puzzles, and those of the days before. Their games are kept apart from your own. Only a puzzle solved on its own day counts for the row.
  let dailyOn = 0; // the day on which this page was opened, 0 when it is closed
  function daily(day = dayNumber(), month = dayDate(day).toISOString().slice(0, 7)) {
    const now = dayNumber(), D = data.daily; dailyOn = now; const solved = d => ({ ...D.late[d], ...D.done[d] });
    for (const g of Object.keys(DAILY)) if (D.games[g]) { D.games[D.day + '-' + g] = D.games[g]; delete D.games[g]; } // how 0.3 kept them
    if (D.day !== now) { D.day = now; for (const l of [D.done, D.late]) for (const d of Object.keys(l)) if (d < now - 800) delete l[d]; for (const g of Object.keys(D.games).slice(0, -12)) delete D.games[g]; save(); }
    const first = Date.UTC(+month.slice(0, 4), +month.slice(5) - 1, 1) / 864e5, last = Date.UTC(+month.slice(0, 4), +month.slice(5), 0) / 864e5, near = n => dayDate(n).toISOString().slice(0, 7), games = Object.fromEntries(Object.keys(DAILY).map(g => [g, D.games[day + '-' + g]]));
    const cells = [...Array(dayDate(first).getUTCDay()).fill('<i></i>'), ...[...Array(last - first + 1)].map((_, i) => { const d = first + i, n = Object.keys(solved(d)).length; return `<button data-day="${d}" class="${d === day ? 'on' : ''} ${n === 4 ? 'all' : ''}" style="--p:${n * 25}%" ${d > now || d < Math.min(DAILY_FIRST, now) ? 'disabled' : ''} aria-label="${dayDate(d).toLocaleDateString('en-US', { month: 'long', day: 'numeric', timeZone: 'UTC' })}, ${n} of 4 done"><b>${i + 1}</b></button>`; })];
    const quick = quickOf(day), done = solved(day), row = dailyRow(D.done, now), small = { sol: `Draw one, ${dailyDealLevel(day)}, and it can be won`, nono: `A ${dailySize(day)} by ${dailySize(day)} pattern`, sudoku: `${dailyLevel(day)[0].toUpperCase()}${dailyLevel(day).slice(1)}`, mines: 'Medium, and never a guess' };
    sheet(`<h2 class="h2">${dayDate(day).toLocaleDateString('en-US', { weekday: 'long', month: 'long', day: 'numeric', timeZone: 'UTC' })}</h2><div class="nums">${[[row.now, 'Days in a row'], [row.best, 'Longest row'], [row.days, 'Days played']].map(x => `<div><b>${x[0]}</b><span>${x[1]}</span></div>`).join('')}</div>
      ${Object.entries(DAILY).map(([k, t]) => `<button class="line" data-d="${k}"><span><b>${t}</b><small>${k in done ? `Done in ${mmss(done[k])}` : games[k] ? 'Waiting for you' : small[k]}</small></span><i class="tick ${k in done ? 'on' : ''}">${k in done ? ico('check') : ''}</i></button>`).join('')}${day === now || D.quick.done[day] ? `<button class="line" data-q="1" ${day === now ? '' : 'disabled'}><span><b>Quick goal</b><small>${GOAL_NAMES[quick.game]}: ${quickSay(quick)}</small></span><i class="tick ${D.quick.done[day] ? 'on' : ''}">${D.quick.done[day] ? ico('check') : ''}</i></button>` : ''}${day === now ? [['fly', FLY_WORLDS[raceWorld(day)]], ['run', 'Rooftop Dash']].map(([g, t]) => { const r = data[g].race?.day === day ? data[g].race : null; return `<button class="line" data-r="${g}"><span><b>Race: ${t}</b><small>${r ? `Best today ${r.best.toLocaleString()}${g === 'run' ? ' m' : ''}` : 'The same course for everyone today'}</small></span>${ico('right')}</button>`; }).join('') : ''}<button class="line" data-rules="1"><span><b>How to play</b></span>${ico('right')}</button>
      <div class="cal"><div class="calm"><button data-m="${near(first - 1)}" aria-label="The month before" ${first <= Math.min(DAILY_FIRST, now) ? 'disabled' : ''}>${ico('left')}</button><b>${dayDate(first).toLocaleDateString('en-US', { month: 'long', year: 'numeric', timeZone: 'UTC' })}</b><button data-m="${near(last + 1)}" aria-label="The month after" ${last >= now ? 'disabled' : ''}>${ico('right')}</button></div>${[...'SMTWTFS'].map(c => `<span>${c}</span>`).join('')}${cells.join('')}</div>`, e => {
      const hit = k => e.target.closest(`[data-${k}]`)?.dataset[k], at = $('sheet').firstElementChild.scrollTop; if (hit('day') || hit('m')) { sfx('tap'); daily(+hit('day') || day, hit('m') || month); $('sheet').firstElementChild.scrollTop = hit('day') ? 0 : at; }
      const g = hit('d'); if (g) { sfx('tap'); closeSheet(); open(g, day); }
      if (hit('r')) { sfx('tap'); closeSheet(); open(hit('r'), 0, now); }
      if (hit('q')) { sfx('tap'); closeSheet(); open(quick.game); }
      if (hit('rules')) { sfx('tap'); sheet(`<h2 class="h2">How to play</h2>${Object.entries(DAILY).map(([k, t]) => `<button class="line" data-how="${k === 'sol' ? 'klondike' : k}"><span><b>${t}</b></span>${ico('right')}</button>`).join('')}`, null, { up: () => daily(day, month) }); }
    });
  }

  // A double tap: when the first tap brings something new under your finger, the second one isn't meant for it. So it can't answer a question you haven't read, or play on a board you haven't seen.
  let fresh = null, eat = false; const changed = () => { const e = window.event; if (e?.isTrusted && e.clientX !== undefined) fresh = { x: e.clientX, y: e.clientY, at: performance.now() }; };
  const named = e => { const b = e?.closest?.('button'); return b ? Object.keys(b.dataset) + (b.getAttribute('aria-label') || (b.querySelector('b') || b).textContent) : ''; };
  for (const k of ['pointerdown', 'pointerup', 'click']) addEventListener(k, e => {
    if (!e.isTrusted || k === 'click' && !e.detail) return;
    if (k === 'pointerdown') eat = !!fresh && e.timeStamp - fresh.at < 350 && Math.hypot(e.clientX - fresh.x, e.clientY - fresh.y) < 28;
    if (eat) { e.stopImmediatePropagation(); if (k === 'click') { e.preventDefault(); eat = false; } }
  }, true);

  // ---- sheets
  function sheet(html, click, { high, up } = {}) { // another sheet starts at its top. The same one, drawn again, stays where it was
    const d = $('sheet').firstElementChild, was = !$('sheet').hidden && d.querySelector('.h2')?.textContent, by = window.event, on = named(by?.target); $('sheet').hidden = false; $('sheet').classList.toggle('high', !!high); d.style.paddingTop = high ? Math.max(top, 20) + 24 + 'px' : ''; d.innerHTML = html; if (was !== d.querySelector('.h2')?.textContent) { d.scrollTop = 0; changed(); } const same = was === d.querySelector('.h2')?.textContent; d.style.paddingBottom = (high ? 0 : bottom) + 22 + 'px'; onSheet = click; onUp = up || null; if (same && by?.isTrusted && named(document.elementFromPoint(by.clientX, by.clientY)) !== on) changed(); } // the same sheet, but a choice made it taller or shorter and moved another button under your finger
  const closeSheet = () => { if (!$('sheet').hidden) changed(); $('sheet').hidden = true; dailyOn = 0; onSheet = onUp = null; };
  $('sheet').onclick = e => { if (e.target === $('sheet')) closeSheet(); else if (e.target.closest('[data-how]')) how(e.target.closest('[data-how]').dataset.how); else onSheet?.(e); };
  function how(k) { // from a sheet it goes back to that sheet as it was, from a game to the game
    const d = $('sheet').firstElementChild, was = !$('sheet').hidden && [d.innerHTML, onSheet, { up: onUp }], y = d.scrollTop, up = was && (() => { sheet(...was); d.scrollTop = y; });
    sfx('tap'); sheet(howSheet(k), e => { if (e.target.closest('[data-ok]')) { sfx('tap'); if (up) up(); else closeSheet(); } }, { up });
  }
  $('sheet').onsubmit = e => e.preventDefault(); // the keyboard's own button taps the main one

  // The part of the screen where a swipe from the side belongs to the game, not to Android's back gesture. Keep it as small as the game allows.
  let guarded = '0,0';
  function guard(a, b) { const n = [Math.round(a), Math.round(b)]; if (n.join() === guarded) return; guarded = n.join(); window.LullNative?.guard?.(...n); }
  const guardBoard = e => { const r = e.getBoundingClientRect(); guard(r.top, r.bottom); };

  // ---- goals. A game says what just happened, and gets back what to tell you when that finished one.
  const quickSay = t => goalSay(t.game, t.kind, t.n, data.fly.world), soFar = (k, n, had) => had && n > 1 && !GOAL_TOP.has(k) ? `, ${had.toLocaleString()} so far` : '';
  function did(g, got) {
    const day = dayNumber(), Q = data.daily.quick, t = quickOf(day), s = data[g]; let say = '';
    if (GOALS[g]) { const [k, n] = goalAt(g, s.goal); s.tally = goalStep(k, s.tally, got); if (s.tally >= n) { s.goal++; s.tally = 0; const next = goalAt(g, s.goal); say = 'Goal done. Next: ' + goalSay(g, ...next); } }
    if (t.game === g && !Q.done[day]) { if (Q.day !== day) { Q.day = day; Q.n = 0; } Q.n = goalStep(t.kind, Q.n, got); if (Q.n >= t.n) { Q.done[day] = 1; say = 'Today’s quick goal is done'; } }
    if (say) { save(); sfx('win'); buzz('tap'); } return say;
  }
  const goalLine = g => { const [k, n] = goalAt(g, data[g].goal); return `Goal: ${goalSay(g, k, n)}${soFar(k, n, data[g].tally)}`; };
  const quickLine = g => { const day = dayNumber(), Q = data.daily.quick, t = quickOf(day); return t.game !== g || Q.done[day] ? '' : `<br>Today: ${quickSay(t)}${soFar(t.kind, t.n, Q.day === day ? Q.n : 0)}`; };

  // ---- games: drawn 412 units wide, scaled to the screen
  const app = { data, daily: 0, racing: 0, drawing: false, // drawing: a Nonogram of your own is on the table, not a puzzle
    // racing: the day whose race is on, 0 for a game of your own
    race(on) { app.racing = on ? dayNumber() : 0; sfx('tap'); app.redraw(); },
    rivals: g => several() ? who.list.filter(p => p.id !== who.now).flatMap(p => { const r = load(Players.slot(p.id))[g].race; return r?.day === app.racing && r.best && Array.isArray(r.path) ? [{ name: p.name, best: r.best, path: r.path }] : []; }) : [], // the others who ran it today
    drawings: () => who.list.flatMap(p => (p.id === who.now ? data : load(Players.slot(p.id))).nono.drawn.map(d => ({ ...d, who: p.id, by: p.name, mine: p.id === who.now }))),
    today() { const d = app.daily; goHome(); daily(d || undefined); },
    slot: s => app.daily ? { get cur() { return data.daily.games[app.daily + '-' + where] || null; }, set cur(c) { data.daily.games[app.daily + '-' + where] = c; } } : s, // where a game is kept: your own, or today's
    dailyWon(t) { const l = data.daily[app.daily === dayNumber() ? 'done' : 'late'], d = l[app.daily] = l[app.daily] || {}, all = Object.keys(d).length; d[where] = d[where] ? Math.min(d[where], t) : t || 1; return all === 3 && Object.keys(d).length === 4 ? 'All four done' : 'Puzzle solved'; },
    did, goalLine, quickLine, save, sfx, buzz, say, sheet, closeSheet, changed, sheetOpen: () => !$('sheet').hidden, home: goHome, guard, guardBoard, redraw: () => { changed(); show(where); } };
  function show(g) {
    if (where === 'home') homeAt = $('home').scrollTop;
    view?.stop(); view = null; if (where !== g) { say(''); changed(); } where = g; guard(0, 0);
    const box = $('game'); box.hidden = g === 'home'; $('home').hidden = g !== 'home';
    window.LullNative?.play?.(g === 'fly' || g === 'run'); if (g === 'home') dim(); else stir();
    if (g === 'home') { $('around').hidden = true; box.innerHTML = ''; home(); $('home').scrollTop = homeAt; return; } // where you left it
    const w = innerWidth, h = innerHeight; k = Math.min(w / 412, h / 700);
    Object.assign(app, { k, h: Math.round(h / k), top: top / k, bottom: bottom / k });
    const aside = w > 412 * k + 2; $('around').hidden = !aside; $('around').className = g === 'fly' ? data.fly.world : g;
    box.className = `game g-${g}${aside ? ' aside' : ''}`; box.style.cssText = `height:${app.h}px;left:${(w - 412 * k) / 2}px;transform:scale(${k});--top:${Math.max(app.top, 20)}px;--bottom:${app.bottom}px`;
    try { view = GAMES[g](box, app); }
    catch (e) { // a saved game that can't be read must never lock you out: forget it and start a new one
      console.warn('Lull could not open ' + g, e); const s = app.daily ? data.daily.games : data[g];
      if (app.daily) delete s[app.daily + '-' + g]; else { s.cur = null; if (s.games) s.games = {}; if (s.road) { s.road.at = 0; s.road.cur = null; } if (s.boards) s.boards = {}; if (s.past) s.past = []; }
      box.innerHTML = ''; try { view = GAMES[g](box, app); save(); } catch (e2) { console.warn(e2); where = 'home'; box.hidden = true; $('home').hidden = false; home(); say('This game couldn’t open'); }
    }
  }
  let three;
  const need3D = () => three = three || new Promise((ok, no) => { const s = document.createElement('script'); s.src = 'js/three.min.js'; s.onload = ok; s.onerror = e => { three = null; no(e); }; document.body.append(s); });
  let asked = 0;
  function open(g, day = 0, race = 0) { const n = ++asked; app.drawing = false; app.daily = day; app.racing = race; if (g === 'run') need3D().then(() => { if (n === asked && $('sheet').hidden) show('run'); }, () => say('This game couldn’t open')); else show(g); } // unless you went elsewhere while it loaded
  function goHome() { closeSheet(); say(''); app.drawing = false; app.daily = app.racing = 0; show('home'); }

  // The screen stays on while you think: until four minutes after the last touch, and never on the opening screen.
  let lit = false, dimT; const dim = () => { clearTimeout(dimT); if (lit) { lit = false; window.LullNative?.awake?.(false); } };
  function stir() { clearTimeout(dimT); dimT = setTimeout(dim, 24e4); if (!lit) { lit = true; window.LullNative?.awake?.(true); } }
  addEventListener('pointerdown', () => { if (where !== 'home') stir(); }, true);

  // ---- called from Android, and when the screen changes
  window.Lull = {
    insets(t, b) { if (t === top && b === bottom) return; top = t; bottom = b; if (where === 'home') home(); else if (!view?.pause) { closeSheet(); show(where); } },
    text(n) { larger = n; text(); },
    back() { if (!$('sheet').hidden) { if (onUp) { sfx('tap'); onUp(); } else closeSheet(); return true; } if (where === 'home') return false; const why = $('game').querySelector('.why'); if (why) { why.close(); return true; } if (view?.pause?.() || view?.back?.()) return true; goHome(); return true; },
    copy() { save(); return Copy.make(localStorage, window.LullNative?.version?.() || '', Date.now()); }, // Android writes it to the file you chose
    copied(ok) { if (ok) closeSheet(); say(ok ? 'Your copy is saved' : 'The copy couldn’t be saved. Try another place'); },
    opened(t) { if (t === null) return say('That file couldn’t be opened'); if (where !== 'home') goHome(); bring(t); },
    start(g) { if (g !== 'today' && !Object.hasOwn(GAMES, g)) return; closeSheet(); if (where === g && !app.daily) return; if (g === 'today') { goHome(); daily(); } else open(g); }, // from a shortcut on the app icon
    sleep() { view?.pause?.(); if (save()) spare(); Sound.sleep(); },
    get view() { return view; }, data, open, did
  };
  document.addEventListener('visibilitychange', () => { if (document.hidden) return window.Lull.sleep(); if (app.racing && app.racing !== dayNumber() && view?.state?.().mode !== 'play') { app.race(1); say('A new race for today'); } if (where === 'home' && homeDay !== dayNumber()) { const y = $('home').scrollTop; home(); $('home').scrollTop = y; if (dailyOn && dailyOn !== dayNumber()) daily(); } }); // a new day has begun since you last looked
  let size = innerWidth + 'x' + innerHeight;
  addEventListener('resize', () => { const n = innerWidth + 'x' + innerHeight; if (n === size) return; size = n; text(); if (where !== 'home') { closeSheet(); show(where); } });
  addEventListener('contextmenu', e => e.preventDefault());
  $('game').addEventListener('click', e => { const k = e.target.closest('[data-how]')?.dataset.how; if (k) { e.stopPropagation(); how(k); } }, true);
  // Hold Undo to go back through many moves.
  let again, held = false; const letGo = () => { clearTimeout(again); };
  $('game').addEventListener('pointerdown', e => {
    letGo(); held = false; const b = e.target.closest('[data-a=undo]'); if (!b) return;
    const next = () => { if (!b.isConnected || b.disabled || !$('sheet').hidden) return; held = true; b.click(); again = setTimeout(next, 110); }; again = setTimeout(next, 420);
  });
  for (const k of ['pointerup', 'pointercancel', 'blur']) addEventListener(k, letGo);
  $('game').addEventListener('click', e => { if (held && e.isTrusted) { held = false; e.stopPropagation(); } }, true); // letting go is not one more
  show('home'); if (healed) say('Your scores and games were brought back from the spare copy'); else if (lost) say('Your saved games couldn’t be read');
  (window.requestIdleCallback || setTimeout)(() => need3D().catch(() => {})); // ready before it is wanted
}
