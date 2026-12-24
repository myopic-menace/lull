// Egyptian Rat Slap for two hands. Cards are 0..51 as in solitaire.js (rank = card % 13, 0 = ace).
// Slap on doubles and sandwiches. A wrong slap puts your top card under the pile. No cards left? You can still slap back in.
(function (root) {
  const rank = c => c % 13, CHANCES = { 0: 4, 10: 1, 11: 2, 12: 3 };
  // extra: more things worth a slap, chosen by the players: { ends, ten, marry }.
  function deal(rnd, extra = {}) {
    const d = [...Array(52).keys()]; for (let i = 51; i > 0; i--) { const j = (rnd() * (i + 1)) | 0; [d[i], d[j]] = [d[j], d[i]]; }
    return { hands: [d.slice(0, 26), d.slice(26)], pile: [], burnt: 0, turn: 0, chances: 0, owner: -1, due: -1, winner: -1, extra: { ...extra } };
  }
  const copy = s => ({ ...s, hands: s.hands.map(h => h.slice()), pile: s.pile.slice() });
  // Burnt cards sit under the pile (at its start) and never count for a slap.
  function slappable(s) {
    const p = s.pile.slice(s.burnt), n = p.length;
    if (n > 1 && rank(p[n - 1]) === rank(p[n - 2])) return 'double';
    if (n > 2 && rank(p[n - 1]) === rank(p[n - 3])) return 'sandwich';
    const x = s.extra || {}, a = n > 1 ? rank(p[n - 1]) : 0, b = n > 1 ? rank(p[n - 2]) : 0;
    if (x.ends && n > 3 && rank(p[0]) === a) return 'top and bottom';
    if (x.ten && n > 1 && a < 9 && b < 9 && a + b === 8) return 'ten'; // an ace is 1
    if (x.marry && n > 1 && a + b === 23) return 'marriage';
    return '';
  }
  const canPlay = (s, who) => s.winner < 0 && s.due < 0 && s.turn === who && s.hands[who].length > 0;
  function pass(o) { // whose turn next, skipping an empty hand
    o.turn = 1 - o.turn; if (!o.hands[o.turn].length) o.turn = 1 - o.turn;
  }
  function play(s, who) {
    if (!canPlay(s, who)) return null;
    const o = copy(s), c = o.hands[who].shift(); o.pile.push(c);
    const n = CHANCES[rank(c)];
    if (n) { o.owner = who; o.chances = n; if (o.hands[1 - who].length) o.turn = 1 - who; else { o.chances = 0; o.due = who; } }
    else if (o.chances) { o.chances--; if (!o.chances || !o.hands[who].length) { o.chances = 0; o.due = o.owner; } }
    else pass(o);
    if (!o.hands[0].length && !o.hands[1].length && o.due < 0) o.due = who; // both empty: the last to play takes it
    return o;
  }
  function win(o, who) {
    o.hands[who].push(...o.pile); o.pile = []; o.burnt = 0; o.chances = 0; o.owner = o.due = -1; o.turn = who;
    if (!o.hands[1 - who].length) o.winner = who; return o;
  }
  // After a face card wins (due >= 0) wait a moment, so the pile can still be slapped, then collect.
  const collect = s => s.due < 0 ? null : win(copy(s), s.due);
  function slap(s, who) {
    if (s.winner >= 0 || !s.pile.length) return null;
    const o = copy(s);
    if (slappable(s)) return Object.assign(win(o, who), { last: 'won' });
    if (!o.hands[who].length) return null;
    o.pile.unshift(o.hands[who].shift()); o.burnt++; o.last = 'wrong';
    if (!o.hands[who].length && o.due < 0 && o.turn === who) { if (o.chances) { o.chances = 0; o.due = o.owner; } else { o.turn = 1 - who; if (!o.hands[1 - who].length) o.due = 1 - who; } } // nobody has a card left: the pile goes to the other player
    return o;
  }
  // Alice pushes the last card off the pile: it goes under, and what lay below it counts again.
  function nudge(s) { if (s.winner >= 0 || s.due >= 0 || s.chances || s.pile.length - s.burnt < 3) return null; const o = copy(s); o.pile.unshift(o.pile.pop()); o.burnt++; return o; }
  // The computer: how long it takes to slap in seconds, or 0 if it misses this one.
  // match: Bolt keeps up with you. pace is about how long your own slaps take, in milliseconds.
  const LEVELS = { easy: [.95, .35, .25], medium: [.68, .22, .1], hard: [.46, .14, .03],
    chip: [1, .35, .3], ash: [.84, .3, .2], magnus: [.66, .24, .1], alice: [.56, .2, .08], margot: [.47, .16, .05] }; // the cats
  function reaction(level, rnd, pace = 800) { const [mid, spread, miss] = level === 'match' ? [pace / 1000, pace / 3500, .05] : LEVELS[level]; return rnd() < miss ? 0 : Math.max(.22, mid + (rnd() + rnd() - 1) * spread); }
  // After every race for a pile: a win teaches Bolt how fast you were, a loss slows it down a little. So it settles where you win about half.
  const learn = (pace, won, ms) => Math.round(Math.max(280, Math.min(1800, won ? pace + (Math.min(ms, 2500) - pace) * .22 : pace * 1.05)));
  const api = { nudge, learn, deal, slappable, canPlay, play, collect, slap, reaction, LEVELS };
  if (typeof module !== 'undefined') module.exports = api; else root.RatSlap = api;
})(this);
