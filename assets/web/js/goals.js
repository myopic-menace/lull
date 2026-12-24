// Goals for the five-minute games: one after another in 2048, Falling Blocks and Rat Slap (the flyer and Rooftop Dash keep their own lists),
// and one quick goal a day, the same for everyone on that date. A game tells app.did(...) what just happened, as { kind: how many }.
const GOALS = {
  twos: [['t64', 1], ['join', 3], ['t128', 1], ['points', 3000], ['t256', 1], ['t128', 3], ['join', 4], ['t512', 1], ['points', 10000], ['t256', 3], ['t1024', 1], ['points', 25000], ['t512', 3], ['t2048', 1]],
  blocks: [['rows', 10], ['combo', 2], ['rows', 25], ['four', 1], ['three', 2], ['rows', 50], ['combo', 3], ['score', 10000], ['four', 2], ['rows', 100], ['combo', 4], ['score', 25000], ['four', 4], ['rows', 200]],
  slap: [['slaps', 3], ['beat', 1], ['sandwich', 2], ['face', 5], ['big', 10], ['double', 5], ['slaps', 15], ['row', 2], ['big', 15], ['sandwich', 5], ['quick', 3], ['beat', 5], ['row', 3], ['slaps', 40]]
};
// These are about one swipe, one flight or one game, so only the best counts. All others add up.
const GOAL_TOP = new Set(['join', 'combo', 'score', 'row', 'big', 'gates', 'orbs', 'bubbles', 'near', 'gems', 'metres', 'jumps', 'slides', 'gaps', 'powers', 'roofs']);
const GOAL_NAMES = { fly: 'Flyer', run: 'Rooftop Dash', twos: '2048', blocks: 'Falling Blocks', slap: 'Rat Slap' };
const goalAt = (game, i) => { const l = GOALS[game], [k, n] = l[i % l.length], round = (i / l.length) | 0; return [k, ['join', 'combo', 'row', 'big'].includes(k) ? n : Math.round(n * (1 + round * .5))]; }; // after the last, the same ones come back larger
const goalStep = (kind, had, got) => !got[kind] ? had : GOAL_TOP.has(kind) ? Math.max(had, got[kind]) : had + got[kind];
function goalSay(game, k, n, world) { // what to do, in words
  const x = n.toLocaleString(), times = t => n > 1 ? `${t} ${n} times` : t;
  if (game === 'fly') return flySay(k, n, world); if (game === 'run') return runSay(k, n);
  if (/^t\d/.test(k)) return n > 1 ? `Make ${n} tiles of ${k.slice(1)}` : `Make a ${k.slice(1)}`;
  return { join: `Join ${x} pairs in one swipe`, points: `Score ${x} points all together`,
    rows: `Clear ${x} rows all together`, combo: `Clear rows with ${n} pieces in a row`, four: times('Clear four rows at once'), three: times('Clear three rows at once'), score: `Score ${x} points in one game`,
    slaps: `Slap ${x} piles first`, beat: n > 1 ? `Beat Bolt or a cat ${n} times` : 'Beat Bolt or a cat', sandwich: n > 1 ? `Slap ${n} sandwiches` : 'Slap a sandwich', double: `Slap ${n} doubles`, face: `Win ${n} piles with face cards or aces`, big: `Slap a pile of ${n} cards or more`, row: `Beat Bolt or a cat ${n} times in a row`, quick: `Slap ${n} piles in under 0.8 seconds` }[k];
}
// Never far from what a short sitting can do.
const QUICK = [
  ['fly', [['gates', 10], ['orbs', 6], ['near', 2], ['gates', 14], ['bubbles', 1], ['orbs', 8]]],
  ['twos', [['t256', 1], ['join', 3], ['t128', 3], ['points', 3000], ['t512', 1]]],
  ['run', [['metres', 300], ['gems', 40], ['jumps', 12], ['metres', 450], ['slides', 8], ['gaps', 2], ['gems', 60]]],
  ['blocks', [['rows', 20], ['combo', 3], ['four', 1], ['rows', 30]]],
  ['slap', [['slaps', 5], ['beat', 1], ['sandwich', 2], ['big', 10]]]
];
const quickOf = day => { const [game, l] = QUICK[day % QUICK.length], [kind, n] = l[((day / QUICK.length) | 0) % l.length]; return { game, kind, n }; };
if (typeof module !== 'undefined') module.exports = { GOALS, GOAL_TOP, QUICK, goalAt, goalStep, quickOf };
