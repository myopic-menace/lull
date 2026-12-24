// Today's puzzles: one of each sit-down game, the same for everyone on that date. The date picks them, so no internet is needed.
const dayNumber = (d = new Date()) => Math.round(Date.UTC(d.getFullYear(), d.getMonth(), d.getDate()) / 864e5); // the date on the phone's own calendar
const dayDate = n => new Date(n * 864e5);
const DAILY_FIRST = Date.UTC(2026, 11, 1) / 864e5; // the calendar goes back to here
const DAILY = { sol: 'Solitaire', nono: 'Nonogram', sudoku: 'Sudoku', mines: 'Minesweeper' };
const dailyRandom = (day, game) => Solitaire.random(day * 16 + Object.keys(DAILY).indexOf(game));
const dailyDeal = day => { const n = day * 1103 % DEALS[1].length; let seed = 0; for (let i = 0; i <= n; i++) seed += parseInt(DEALS[1][i], 36); return { seed, draw: 1 }; };
const dailyDealLevel = day => ['easy', 'medium', 'hard'][DEAL_LEVELS[1][day * 1103 % DEALS[1].length] - 1];
const dailyLevel = day => ['easy', 'medium', 'medium', 'hard', 'medium', 'hard', 'expert'][(day + 3) % 7]; // Monday is the easiest, Sunday the hardest
const dailySize = day => (day + 3) % 7 > 4 ? 15 : 10; // a large pattern at the weekend
// Days in a row with at least one puzzle finished. Today only counts once it has one, and doesn't break the row before that.
function dailyRow(done, today) {
  const days = Object.keys(done).map(Number).filter(d => d <= today && Object.keys(done[d]).length).sort((a, b) => b - a), set = new Set(days);
  let now = 0; for (let d = set.has(today) ? today : today - 1; set.has(d); d--) now++;
  let best = 0, run = 0, last = 0; for (const d of days.slice().reverse()) { run = d === last + 1 ? run + 1 : 1; last = d; best = Math.max(best, run); }
  return { now, best, days: days.length };
}
if (typeof module !== 'undefined') module.exports = { dayNumber, dailyRow, dailyLevel, dailySize };
