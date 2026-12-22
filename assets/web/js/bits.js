// Shared by the board games: icons, the numbers on top, the bar of buttons, the clock, the box at the end, the sheet for a new game.
const IC = {
  back: 'M15 5l-7 7 7 7', new: 'M12 5v14M5 12h14', undo: 'M9 14L4 9l5-5M4 9h10a6 6 0 0 1 0 12h-3', hint: 'M9 18h6M10 21h4M12 3a6 6 0 0 0-3.500 10.900c.6.500 1 1.200 1 2.100h5c0-.9.400-1.600 1-2.100A6 6 0 0 0 12 3z',
  pen: 'M4 20l1-5L16 4l4 4L9 19zM14 6l4 4', wipe: 'M20 20H9l-5-5 9-10 7 7-7 8M8 10l7 7', left: 'M15 5l-7 7 7 7', right: 'M9 5l7 7-7 7', down: 'M5 9l7 7 7-7', drop: 'M5 6l7 7 7-7M5 13l7 7 7-7', turn: 'M19 12a7 7 0 1 1-2.500-5.400M19 4v4h-4',
  flag: 'M6 21V4l12 5-12 5', fill: 'M5 5h14v14H5z', cross: 'M6 6l12 12M18 6L6 18', grid: 'M4 4h6v6H4zM14 4h6v6h-6zM4 14h6v6H4zM14 14h6v6h-6z', more: 'M4 7h9M19 7h1M4 17h1M11 17h9M16 4.500v5M8 14.500v5'
};
const ico = n => `<svg class="i" viewBox="0 0 24 24" aria-hidden="true"><path d="${IC[n]}"/></svg>`;
const barTop = app => Math.max(app.top, 20) + 6, footGap = app => app.bottom + 18, footTop = app => app.h - footGap(app) - 64;
const topBar = (app, l) => `<div class="solbar" style="top:${barTop(app)}px"><button data-a="home" aria-label="All games">${ico('back')}</button>${l.map(([k, v, t]) => `<div><b id="${k}">${v}</b><span>${t}</span></div>`).join('')}</div>`;
const footBar = (app, l) => `<div class="solfoot" style="bottom:${footGap(app)}px;grid-template-columns:repeat(${l.length},1fr)">${l.map(([a, i, t]) => `<button data-a="${a}">${ico(i)}${t}</button>`).join('')}</div>`;
const mmss = t => Math.floor(t / 60) + ':' + String(t % 60).padStart(2, '0');
// Where a finger is, in the game's own 412-wide units.
const unit = (el, e) => { const r = el.getBoundingClientRect(), k = r.width / el.offsetWidth; return [(e.clientX - r.left) / k, (e.clientY - r.top) / k]; };
function clockFor(el, app, cur, live) {
  const t = setInterval(() => { if (document.hidden || app.sheetOpen() || !live()) return; const c = cur(); c.t++; el.querySelector('#tm').textContent = mmss(c.t); if (c.t % 5 === 0) app.save(); }, 1000);
  return () => clearInterval(t);
}
function endBox(el, title, text, label = 'Play again') {
  el.querySelector('.winbox')?.remove();
  const d = document.createElement('div'); d.className = 'winbox glass'; d.innerHTML = `<p class="h2">${title}</p><p>${text}</p><button class="pill" data-a="again">${label}</button>`; el.append(d);
}
// levels: [[key, name, small print]]. go(level) starts a new game.
function levelSheet(app, { levels, level, nums, go, note = '' }) {
  let on = level;
  const draw = () => app.sheet(`<h2 class="h2">New game</h2>${nums ? `<div class="nums">${nums(on).map(x => `<div><b>${x[0]}</b><span>${x[1]}</span></div>`).join('')}</div>` : ''}<div role="radiogroup">${levels.map(([k, t, d]) => `<button class="line" role="radio" data-l="${k}" aria-checked="${k === on}"><span><b>${t}</b><small>${d}</small></span><i class="dot"></i></button>`).join('')}</div>${note}<button class="pill wide" data-n="1">Start</button>`, e => {
    const l = e.target.closest('[data-l]')?.dataset.l; if (l) { on = l; app.sfx('tap'); draw(); }
    if (e.target.closest('[data-n]')) { app.closeSheet(); go(on); }
  });
  draw();
}
// How often a level was won, and the best time. Used by Sudoku and Minesweeper.
const levelStats = (save, l) => save.stats[l] = save.stats[l] || { played: 0, won: 0, time: 0 };
const levelNums = save => l => { const g = levelStats(save, l); return [[g.won, 'Won'], [g.played ? Math.round(100 * g.won / g.played) + '%' : '0%', 'Win rate'], [g.time ? mmss(g.time) : 'None', 'Best time']]; };
function levelWon(save, l, t) { const g = levelStats(save, l), best = g.time && t < g.time; g.played++; g.won++; if (!g.time || best) g.time = t; return best ? 'Your fastest win' : 'You won'; }
