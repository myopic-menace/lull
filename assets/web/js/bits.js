// Shared by the board games: icons, the numbers on top, the bar of buttons, the clock, the box at the end, the sheet for a new game.
const IC = {
  zoom: 'M10.500 4a6.500 6.500 0 1 1 0 13 6.500 6.500 0 0 1 0-13zM15.500 15.500L20.500 20.500M7.500 10.500h6M10.500 7.500v6',
  star: 'M12 3l2.800 5.900 6.400.800-4.700 4.500 1.200 6.400L12 17.500l-5.700 3.100 1.200-6.400L2.800 9.700l6.400-.800z', back: 'M15 5l-7 7 7 7', new: 'M12 5v14M5 12h14', undo: 'M9 14L4 9l5-5M4 9h10a6 6 0 0 1 0 12h-3', hint: 'M9 18h6M10 21h4M12 3a6 6 0 0 0-3.500 10.900c.6.500 1 1.200 1 2.100h5c0-.9.400-1.600 1-2.100A6 6 0 0 0 12 3z',
  pen: 'M4 20l1-5L16 4l4 4L9 19zM14 6l4 4', wipe: 'M20 20H9l-5-5 9-10 7 7-7 8M8 10l7 7', left: 'M15 5l-7 7 7 7', right: 'M9 5l7 7-7 7', down: 'M5 9l7 7 7-7', drop: 'M5 6l7 7 7-7M5 13l7 7 7-7', turn: 'M19 12a7 7 0 1 1-2.500-5.400M19 4v4h-4',
  flag: 'M6 21V4l12 5-12 5', check: 'M5 12.500l4.500 4.500L19 7.500', wand: 'M5 19L15 9M14 4v3M19 9h-3M18.500 4.500L16.500 6.500M10 4l.5 1.500M20 14l-1.500-.5', fill: 'M5 5h14v14H5z', cross: 'M6 6l12 12M18 6L6 18', magnet: 'M6 4v8a6 6 0 0 0 12 0V4M6 8h4M14 8h4M10 4v8a2 2 0 0 0 4 0V4M6 4h4M14 4h4', shield: 'M12 3l7 3v5c0 5-3 8-7 10-4-2-7-5-7-10V6z', grid: 'M4 4h6v6H4zM14 4h6v6h-6zM4 14h6v6H4zM14 14h6v6h-6z', more: 'M4 7h9M19 7h1M4 17h1M11 17h9M16 4.500v5M8 14.500v5'
};
const ico = n => `<svg class="i" viewBox="0 0 24 24" aria-hidden="true"><path d="${IC[n]}"/></svg>`;
const barTop = app => Math.max(app.top, 20) + 6, footGap = app => app.bottom + 18, footTop = app => app.h - footGap(app) - 64;
const topBar = (app, l) => `<div class="solbar" style="top:${barTop(app)}px"><button data-a="home" aria-label="All games">${ico('back')}</button>${l.map(([k, v, t]) => `<div><b id="${k}">${v}</b><span>${t}</span></div>`).join('')}</div>`;
const footBar = (app, l) => `<div class="solfoot" style="bottom:${footGap(app)}px;grid-template-columns:repeat(${l.length},1fr)">${l.map(([a, i, t]) => `<button data-a="${a}">${ico(i)}${t}</button>`).join('')}</div>`;
const esc = t => t.replace(/[&<>"']/g, c => `&#${c.charCodeAt()};`); // words someone typed
const winRate = g => !g.played ? '0%' : Math.max(g.won ? 1 : 0, Math.min(g.won < g.played ? 99 : 100, Math.round(100 * g.won / g.played))) + '%'; // 100% only when every game was won
const some = (n, one, more) => `${n.toLocaleString()} ${n === 1 ? one : more}`; // 1 line, 2 lines
const mmss = t => Math.floor(t / 60) + ':' + String(t % 60).padStart(2, '0');
// Where a finger is, in the game's own 412-wide units.
const unit = (el, e) => { const r = el.getBoundingClientRect(), k = r.width / el.offsetWidth; return [(e.clientX - r.left) / k, (e.clientY - r.top) / k]; };
function clockFor(el, app, cur, live) {
  const t = setInterval(() => { if (document.hidden || app.sheetOpen() || !live()) return; const c = cur(); c.t++; el.querySelector('#tm').textContent = mmss(c.t); if (c.t % 5 === 0) app.save(); }, 1000);
  return () => clearInterval(t);
}
// ---- the race of the day, in the flyer and on the rooftops: one course for everyone, and the best try of each player flies along as a ghost.
const RACE_STEP = 1 / 120; // it goes in steps of one length, so that the course is the same on every phone
const raceWorld = day => ['sub', 'plane', 'firefly'][day % 3];
function raceKeep(save, day, score, path) { // a try is over. True when it is your best today
  if (save.race?.day !== day) { save.race = { day, best: 0, tries: 0, path: [] }; save.raced++; } const r = save.race, top = score > r.best; r.tries++; if (top) { r.best = score; r.path = path; } return top;
}
const raceMine = (save, day) => save.race?.day === day ? save.race : { best: 0, tries: 0, path: [] };
const RACE_TINT = ['#BAF8F0', '#FFB3D9', '#FFE27A', '#B9C6FF', '#FFC29A', '#C8F2B0'];
// Who is where today: you first in color, then the others.
function raceTable(save, day, rivals, unit = '') {
  const m = raceMine(save, day), l = [{ name: 'You', best: m.best, c: 0 }, ...rivals.map((r, i) => ({ ...r, c: i + 1 }))].sort((a, b) => b.best - a.best); if (!rivals.length) return m.best ? `Best today ${m.best.toLocaleString()}${unit}, ${some(m.tries, 'try', 'tries')}` : 'The same course for everyone today';
  return `<span class="ranks">${l.map(r => `<span><i style="background:${RACE_TINT[r.c % 6]}"></i>${esc(r.name)}<b>${r.best ? r.best.toLocaleString() + unit : 'Not yet'}</b></span>`).join('')}</span>`;
}
const roadStars = d => Object.values(d.sol.road.stars).reduce((a, b) => a + starsIn(b), 0);
// Everything counted so far, for the page in Settings. A game you haven't played stays off it.
function allNumbers(d) {
  const n = x => x.toLocaleString(), wins = (g, name) => g?.played ? [[name, `${n(g.won)} of ${n(g.played)} won${g.time ? `, best ${mmss(g.time)}` : ''}`]] : [], s = d.sol.stats, out = [];
  const add = (t, l) => { l = l.filter(Boolean); if (l.length) out.push([t, l]); }, some = (v, t, x) => v ? [t, x ?? n(v)] : null, clean = o => Object.values(o).reduce((a, g) => a + (g.clean || 0), 0);
  const row = dailyRow(d.daily.done, dayNumber()); add('Today’s puzzles', [some(row.days, 'Days played'), some(row.now, 'Days in a row'), some(row.best, 'Longest row'), some(Object.keys(d.daily.quick.done).length, 'Quick goals')]);
  add('Solitaire', [...wins(s[1], 'Draw one'), ...wins(s[3], 'Draw three'), ...wins(s.fc, 'FreeCell'), ...wins(s.s1, 'Spider, one suit'), ...wins(s.s2, 'Spider, two suits'), ...wins(s.s4, 'Spider, four suits'), ...wins(s.tp, 'TriPeaks'), ...wins(s.py, 'Pyramid'), ...wins(s.yk, 'Yukon'), ...wins(s.gf, 'Golf'), some(clean(s), 'Won without a hint'), some(Object.keys(d.sol.road.stars).length, 'The long road', `${Object.keys(d.sol.road.stars).length} of ${ROAD.length} stops, ${roadStars(d)} stars`)]);
  add('Nonogram', [some(Object.keys(d.nono.solved).length, 'Pictures', `${Object.keys(d.nono.solved).length} of ${Pictures.LIST.length}`), some(Object.keys(d.nono.murals).length, 'Mural pieces', `${Object.keys(d.nono.murals).length} of ${Pictures.PIECES.length}`), some(d.nono.patterns, 'Patterns'), some(d.nono.clean, 'Solved without a hint')]);
  add('Sudoku', SUDOKU_KINDS.flatMap(([kind, name]) => SUDOKU_LEVELS.flatMap(([k, t]) => wins(d.sudoku.stats[sudokuKey(k, kind)], kind === 'classic' ? t : `${name}, ${t.toLowerCase()}`))).concat([some(clean(d.sudoku.stats), 'Solved without a hint')])); add('Minesweeper', [...MINE_LEVELS.flatMap(([k, t]) => wins(d.mines.stats[k], t)), some(clean(d.mines.stats), 'Cleared without a hint')]);
  add('Flyer', [...Object.entries(FLY_WORLDS).map(([k, t]) => some(d.fly.best[k], `${t}, best`)), some(d.fly.flights, 'Flights'), some(d.fly.passed, 'Gates passed'), some(d.fly.raced, 'Days raced'), some(d.fly.goal, 'Goals done')]);
  add('Rooftop Dash', [some(d.run.best, 'Best', n(d.run.best) + ' m'), some(d.run.runs, 'Runs'), some(d.run.metres, 'All together', n(d.run.metres) + ' m'), some(d.run.gems, 'Gems'), some(d.run.raced, 'Days raced'), some(d.run.goal, 'Goals done')]);
  add('2048', [some(d.twos.best, 'Best'), some(d.twos.top, 'Highest tile', String(d.twos.top)), ...[3, 5].map(k => some(d.twos.boards[k]?.best, `Best, ${k} by ${k}`)), some(d.twos.games, 'Games'), some(d.twos.goal, 'Goals done')]);
  add('Falling Blocks', [some(d.blocks.best, 'Best'), some(d.blocks.sprint, 'Forty lines', mmss(Math.floor(d.blocks.sprint))), some(d.blocks.rush, 'Two minutes'), some(d.blocks.dig, 'Dig out', mmss(Math.floor(d.blocks.dig))), some(d.blocks.calm, 'Calm, most lines'), boltGames(d.blocks).some(Boolean) ? ['Against Bolt', `${n(boltGames(d.blocks)[0])} won, ${n(boltGames(d.blocks)[1])} lost`] : null, some(d.blocks.lines, 'Lines all together'), some(d.blocks.goal, 'Goals done')]);
  add('Rat Slap', [d.slap.won + d.slap.lost ? ['Against Bolt', `${n(d.slap.won)} won, ${n(d.slap.lost)} lost`] : null, some(Object.values(d.slap.cats).filter(c => c[0]).length, 'Cats beaten', `${Object.values(d.slap.cats).filter(c => c[0]).length} of 5`), some(d.slap.bestRow, 'Best streak'), some(d.slap.fast, 'Fastest slap', (d.slap.fast / 1000).toFixed(2) + ' s'), some(d.slap.goal, 'Goals done')]);
  return out.length ? out : [['Nothing yet', [['Play a game and it shows up here', '']]]];
}
// The records worth comparing between players: [what, the number behind it, how it reads]. A time is better when it is lower.
function records(d) {
  const n = x => x.toLocaleString(), sum = o => Object.values(o).reduce((a, g) => a + (g.won || 0), 0), time = t => mmss(Math.floor(t)), b = d.blocks;
  return [
    ['Longest row of daily puzzles', dailyRow(d.daily.done, dayNumber()).best, x => `${x} ${x === 1 ? 'day' : 'days'}`], ...Object.entries(FLY_WORLDS).map(([k, t]) => [t, d.fly.best[k], n]), ['Rooftop Dash', d.run.best, x => n(x) + ' m'],
    ['2048', d.twos.best, n], ['2048, 3 by 3', d.twos.boards[3]?.best, n], ['2048, 5 by 5', d.twos.boards[5]?.best, n],
    ['Falling Blocks', b.best, n], ['Falling Blocks, two minutes', b.rush, n], ['Falling Blocks, forty lines', b.sprint, time, true], ['Falling Blocks, dig out', b.dig, time, true], ['Falling Blocks, wins against Bolt', boltGames(b)[0], n],
    ['Fastest slap', d.slap.fast, x => (x / 1000).toFixed(2) + ' s', true], ['Solitaire games won', sum(d.sol.stats), n], ['Stars on the long road', roadStars(d), n], ['Nonogram pictures', Object.keys(d.nono.solved).length, n], ['Mural pieces', Object.keys(d.nono.murals).length, n], ['Sudokus solved', sum(d.sudoku.stats), n], ['Minefields cleared', sum(d.mines.stats), n], ['Goals done', Object.keys(GOAL_NAMES).reduce((a, g) => a + d[g].goal, 0), n], ['Quick goals of the day', Object.keys(d.daily.quick.done).length, n]
  ];
}
// all: [[name, saved data]]. A record nobody has yet stays off the page.
function sideBySide(all) {
  const lists = all.map(([, d]) => records(d));
  return lists[0].flatMap(([t, , say, low], i) => { const rows = all.map(([name], j) => [name, lists[j][i][1] || 0]).sort((a, b) => !a[1] - !b[1] || (low ? a[1] - b[1] : b[1] - a[1])); return rows[0][1] ? [[t, rows.map(([name, v]) => [name, v ? say(v) : 'Not yet'])]] : []; });
}
function endBox(el, title, text, label = 'Play again', other = '') { // other: [what it does, its words], a second button
  el.querySelector('.winbox')?.remove();
  const d = document.createElement('div'); d.className = 'winbox glass'; d.innerHTML = `<p class="h2">${title}</p><p>${text}</p><button class="pill" data-a="again">${label}</button>${other ? `<button class="pill plain" data-a="${other[0]}">${other[1]}</button>` : ''}`; el.append(d); return d;
}
// Now and then one of the cats sits on top of a card. It takes no room, and only a tap on the cat itself is for the cat.
const perch = (d, odds = .6) => { d.querySelector('.cat')?.remove(); if (Math.random() < odds) d.insertAdjacentHTML('beforeend', CATS.svg(CATS.any(), 'perch')); };
// Says why, over the bottom of the screen. The button does it for you; a tap anywhere else puts the card away.
// board: says of a tap whether it is on the bright squares ('here', which does it too), elsewhere on the board ('off', which only puts the card away) or neither.
function hintCard(el, app, text, label, act, gone, board) {
  el.querySelector('.why')?.close(); const d = document.createElement('div'); d.className = 'why glass'; d.style.bottom = footGap(app) + 76 + 'px'; d.innerHTML = `<p>${text}</p>${label ? `<button class="pill">${label}</button>` : ''}`; el.append(d);
  // Where the card will lie, not where it is now: it is still on its way up.
  const box = el.getBoundingClientRect(), scale = box.width / el.offsetWidth, from = box.top + d.offsetTop * scale, to = from + d.offsetHeight * scale;
  const hide = [...el.querySelectorAll('.glowc,.show')].some(x => { const a = x.getBoundingClientRect(); return a.bottom > from && a.top < to; });
  if (hide) { d.style.bottom = 'auto'; d.style.top = app.top + 84 + 'px'; }
  const away = e => { if (d.contains(e.target)) return; const at = board?.(e); d.close(); if (at) e.stopImmediatePropagation(); if (at === 'here') act(); };
  d.close = () => { if (!d.isConnected) return; d.remove(); el.removeEventListener('pointerdown', away, true); gone?.(); };
  el.addEventListener('pointerdown', away, true); d.onpointerdown = e => e.stopPropagation(); // a board goes by where you touch, so a touch on the card must not reach it
  d.onclick = e => { if (e.target.closest('button')) { e.stopPropagation(); d.close(); act(); app.changed(); } };
}
// How to play each game, with a small picture where one says it best. Opened from a [data-how] button; app.js knows the way back.
const HOW_ART = {
  row: (n, on, sure = []) => `<div class="howrow"><b>${n}</b>${[...on].map((c, i) => `<i class="${c === '#' ? 'on' : c === 'x' ? 'no' : ''} ${sure.includes(i) ? 'sure' : ''}"></i>`).join('')}</div>`,
  tiles: (...l) => `<div class="howrow big">${l.map(v => TWOS_COL[v] ? `<i style="background:${TWOS_COL[v][0]};color:${TWOS_COL[v][1]}">${v}</i>` : `<b>${v}</b>`).join('')}</div>`
};
const HOW_CARDS = ['Tap a card and it goes where it fits, or drag it yourself. Hint lights up a good move.'];
const HOW_POINTS = 'A card that goes up is worth 10 points, and turning one over 5. Taking a card back down costs 15.';
const HOW = {
  fly: () => ['the flyer', ['Tap to rise a little, and stop tapping to sink. Fly through the openings. Touch a gate, the top or the bottom, and the flight is over.', '<b>Pearls, stars and sparks:</b> catch five and you get a bubble. It saves you from one crash.', '<b>Every world has a trick.</b> Deep down, currents push you up or pull you down. In the sky, a tailwind speeds you up. At night, some openings grow and shrink.', '<b>The four rings</b> are medals for your best flight in a world: 10, 25, 50 and 100 gates.', '<b>Race of the day</b> is one course, the same for everyone. Your best try flies along with you.']],
  run: () => ['Rooftop Dash', ['Swipe left or right to change lanes, up to jump and down to slide. You run by yourself, faster and faster.', '<b>Low fences</b> are for jumping over, <b>high signs</b> for sliding under, and walls for going around. Jump over the gaps too.', '<b>The shield</b> saves you from one crash. <b>The magnet</b> pulls in gems for nine seconds.', 'A ramp leads up to a raised roof, with a row of gems on top. Its sides are walls.', '<b>Gems</b> don’t buy anything. They count for your goals and in Your numbers.', '<b>Race of the day</b> is one course, the same for everyone. Your best try runs along with you.']],
  twos: () => ['2048', [HOW_ART.tiles(4, '+', 4, '=', 8), 'Swipe and every tile slides that way. Two alike that meet become one, worth both together.', 'A new tile comes after each swipe. The game ends when the board is full and nothing matches.', 'It helps to keep your highest tile in a corner.']],
  blocks: () => ['Falling Blocks', ['Fill a row from side to side and it clears. The game ends when the blocks reach the top.', '<b>Turn</b> with the round arrow, or tap the board. Its left side turns the other way.', '<b>On the board</b> you can also drag a piece sideways, pull it down, or flick down to drop it.', '<b>Down</b> moves faster while you hold it. <b>Double down</b> drops at once, where the outline shows.', '<b>Hold</b> puts a piece aside for later. Tap it again to swap.', 'Four rows at once are worth the most, and clearing with one piece after another adds up. Points grow with the level.', '<b>In Classic</b>, every ten rows bring the next level, and the blocks fall faster.', '<b>Against Bolt</b>, two rows at once send one row of rubble, three send two and four send four. The red bar shows what is coming. Clear rows to cancel it.']],
  slap: () => ['Rat Slap', ['Take turns playing a card. Take every card to win.', '<b>Slap the pile</b> when two cards match, or match with one card between them (a sandwich). The first to slap takes it. Slap wrong and you lose a card.', '<b>Jack, queen, king, ace:</b> the other player gets 1, 2, 3 or 4 chances to play one too, or you take the pile.']],
  nono: () => ['Nonogram', ['Fill squares to uncover a picture. The numbers say how many are filled in a row or column.', HOW_ART.row('3 1', '###x#'), 'Here that is a group of three, a gap, then one. There is always at least one gap between groups.', HOW_ART.row('4', '.###.', [1, 2, 3]), 'Start with the big numbers. However you place a group of four in five squares, the middle three are filled.', 'Mark a square empty when you’re sure of it. No picture ever needs a guess.']],
  sudoku: () => ['Sudoku', ['Fill every row, column and box of nine with the numbers 1 to 9, each just once. No puzzle needs a guess.', 'Tap a square, then a number. The small number under each key says how many are left.', '<b>Hold a number</b> to keep it, then tap every square it goes in.', '<b>Notes</b> writes small numbers for what is still possible. They tidy themselves up as you go.', '<b>Hint</b> shows the next step and why it is certain.', ...SUDOKU_KINDS.slice(1).map(([, t, d]) => `<b>${t}:</b> ${d[0].toLowerCase()}${d.slice(1)}`)]],
  mines: () => ['Minesweeper', ['Open every square that has no mine under it. The first tap is always safe, and you never have to guess.', 'A number says how many mines touch that square, corners too.', '<b>Hold a square</b> to put down a flag, or tap Flag to put down many.', 'Tap a number with all its flags down to open the rest around it.']],
  klondike: () => ['Klondike', ['Move every card up to the four piles at the top, each in one suit from ace to king.', 'On the table, build down in alternating colors: a red 6 goes on a black 7. An empty column takes a king.', 'Tap the deck for more cards.', ...HOW_CARDS, `${HOW_POINTS} A card from the deck to the table brings 5.`]],
  spider: () => ['Spider', ['Build down from king to ace. A finished run of one suit leaves the table, and eight runs win.', 'Any card can go on one that is one higher, but only a run in one suit moves together. An empty column takes anything.', 'Tap the deck for a new row.', ...HOW_CARDS, 'You begin with 500 points. A move costs one, and a finished run brings 100.']],
  ...Object.fromEntries(['freecell', 'tripeaks', 'pyramid', 'yukon', 'golf'].map(k => [k, () => [SOL_NAMES[k], [SOL_RULES[k], ...(['freecell', 'yukon'].includes(k) ? ['Move every card up to the four piles, each in one suit from ace to king.', ...HOW_CARDS, k === 'yukon' ? HOW_POINTS : 'A card that goes up is worth 10 points.'] : ['Hint lights up a good move.'])]]]))
};
// For whoever has never played this one. It goes once you have.
const newTo = k => `<button data-how="${k}">New to this? How to play</button>`;
const howRow = k => `<button class="line" data-how="${k}"><span><b>How to play</b></span>${ico('right')}</button>`;
const howSheet = k => { const [name, l] = HOW[k](); return `<h2 class="h2">How to play ${name}</h2>${l.map(t => t[0] === '<' && t.startsWith('<div') ? t : `<p class="how">${t}</p>`).join('')}<button class="pill wide" data-ok="1">Got it</button>`; };
const switchRow = (k, t, d, on) => `<button class="line" role="switch" data-o="${k}" aria-checked="${!!on}"><span><b>${t}</b><small>${d}</small></span><i class="sw"></i></button>`;
// levels: [[key, name, small print]]. go(level) starts a new game. more: rows of its own, and what a tap on one does.
// kinds: [[key, name, how it plays]] for a game that comes in several; levels is then a function of the kind, and go gets it too.
function levelSheet(app, { levels: all, level, nums, go, note = '', more, tap, kinds, kind, first }) {
  let on = level;
  const pick = () => kinds ? `<div class="seg">${kinds.map(([k, t]) => `<button data-k="${k}" aria-pressed="${k === kind}">${t}</button>`).join('')}</div><p class="rules">${kinds.find(k => k[0] === kind)[2]}</p>` : '';
  const draw = () => { const levels = kinds ? all(kind) : all; if (levels.length && !levels.some(l => l[0] === on)) on = levels[0][0]; app.sheet(`<h2 class="h2">New game</h2>${pick()}${nums ? `<div class="nums">${nums(on, kind).map(x => `<div><b>${x[0]}</b><span>${x[1]}</span></div>`).join('')}</div>` : ''}<div role="radiogroup">${levels.map(([k, t, d]) => `<button class="line" role="radio" data-l="${k}" aria-checked="${k === on}"><span><b>${t}</b><small>${d}</small></span><i class="dot"></i></button>`).join('')}</div>${note.call ? note(kind) : note}<button class="pill wide" data-n="1">Start</button>${more ? more() : ''}`, e => {
    const k = e.target.closest('[data-k]')?.dataset.k; if (k) { kind = k; if (first?.(k)) on = first(k); app.sfx('tap'); draw(); }
    const o = e.target.closest('[data-o]')?.dataset.o; if (o) { app.sfx('tap'); if (tap(o) !== false) draw(); }
    const l = e.target.closest('[data-l]')?.dataset.l; if (l) { on = l; app.sfx('tap'); draw(); }
    if (e.target.closest('[data-n]')) { app.closeSheet(); go(on, kind); }
  }); };
  draw();
}
// How often a level was won, and the best time. Used by Sudoku and Minesweeper.
const levelStats = (save, l) => save.stats[l] = save.stats[l] || { played: 0, won: 0, time: 0 };
const levelNums = save => l => { const g = levelStats(save, l); return [[g.won.toLocaleString(), 'Won'], [winRate(g), 'Win rate'], [g.time ? mmss(g.time) : 'None', 'Best time']]; };
const unaided = g => g.helped === false && !g.back ? ', no hints' : g.helped === true ? ' with hints' : ''; // for the box at the end. A game begun before 0.18 didn't keep count, and has no mark
const bestSay = (t, best, helped) => helped === true && (!best || t < best) ? '. Only a win without hints sets a best time' : best && best < t ? `. Your best is ${mmss(best)}` : '';
// helped: there were hints, or something was taken back, so it counts as won but the time doesn't.
function levelWon(save, l, t, helped, clean) { const g = levelStats(save, l), best = !helped && g.time && t < g.time; g.played++; g.won++; if (clean) g.clean = (g.clean || 0) + 1; if (!helped && (!g.time || best)) g.time = t; return best ? 'Your fastest win' : 'You won'; }
