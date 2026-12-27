// Rat Slap on the wine red table: against Bolt, or two people at the two ends of one phone.
const BOLT = '<svg viewBox="0 0 100 100" aria-hidden="true"><path d="M50 22V10" stroke="#55608A" stroke-width="4"/><circle cx="50" cy="9" r="6" fill="#FF8FB0"/><rect x="10" y="46" width="10" height="20" rx="4" fill="#55608A"/><rect x="80" y="46" width="10" height="20" rx="4" fill="#55608A"/><rect x="18" y="22" width="64" height="64" rx="16" fill="#DDE4F2"/><rect x="26" y="36" width="48" height="24" rx="10" fill="#1A2450"/><circle cx="39" cy="48" r="5" fill="#7FE8E0"/><circle cx="61" cy="48" r="5" fill="#7FE8E0"/><path d="M38 72h24" stroke="#55608A" stroke-width="4" stroke-linecap="round"/></svg>';
const SLAP_HAND = '<svg viewBox="0 0 100 164"><path d="M27 130h58l8 34H18z" fill="#2B3A78"/><path d="M30 128C20 104 6 92 6 80c4-8 12-4 18 6V26a7.500 7.500 0 0 1 15 0v32V12a7.500 7.500 0 0 1 15 0v44V18a7.500 7.500 0 0 1 15 0v40V32a7.500 7.500 0 0 1 15 0v52c0 20-6 28-10 44z" fill="#F2C29B" stroke="#C98E6B" stroke-width="2"/><rect x="22" y="122" width="68" height="15" rx="5" fill="#F4F6FA"/><path d="M22 137h68" stroke="#AEB6CC" stroke-width="1.500"/></svg>';
// The cats at the table, from the easiest to the hardest, and what they get up to.
const SLAP_CATS = [['chip', 'Sleepy. Rolls over and forgets to slap'], ['ash', 'Wants your attention more than the cards'], ['magnus', 'Chases everything, also when there is nothing'], ['alice', 'Pushes cards off the pile'], ['margot', 'Fast and loud. Don’t let her startle you']];
const catsBeaten = G => SLAP_CATS.filter(([k]) => G.cats[k]?.[0]).length;
function ratSlapView(el, app) {
  const G = app.data.slap, two = G.two, cat = two ? '' : G.foe, HIM = cat ? CATS.LOOK[cat].name : 'Bolt', LEVEL = cat || G.level, novice = !(G.won + G.lost) && !Object.keys(G.cats).length; deal = () => RatSlap.deal(Math.random, G.rules);
  let s = G.cur = G.cur && G.cur.winner < 0 ? G.cur : deal(), timers = new Set(), turnNo = 0, note = null, fits = false, tight = false, since = 0; // since: when the pile became worth a slap
  const later = (f, ms) => { const t = setTimeout(() => { timers.delete(t); f(); }, ms); timers.add(t); };
  // Bolt waits while a sheet is open or the app is away.
  const foe = (f, ms, id = turnNo) => later(() => { if (turnNo !== id) return; if (document.hidden || app.sheetOpen()) foe(f, ms, id); else f(); }, ms);
  const t0 = Math.max(app.top, 20) + 8, b0 = app.bottom + 24;
  // What is left between the two players is for the pile.
  const A = two ? t0 + 184 : t0 + 142, B = app.h - b0 - (two ? 184 : novice ? 332 : 264), mid = (A + B) / 2, k = Math.min(1.1, (B - A) / 250);
  const deck = w => `<button class="deck" data-d="${w}" aria-label="Play a card">${cardBack()}<b id="n${w}"></b></button>`;
  const side = w => `<div class="slapside s${w}" style="${w ? 'top' : 'bottom'}:${w ? t0 : b0}px">${deck(w)}<button class="slapbtn" data-s="${w}">Slap</button></div><p class="call c${w}" id="c${w}" style="top:${w ? A + 4 : B - 30}px"></p>`;
  el.innerHTML = `<div class="felt" style="background:radial-gradient(110% 60% at 50% 48%,#7A2A3E,#2B0F20)"></div>
    <button class="corner" data-a="home" aria-label="All games" style="top:${two ? mid - 23 : t0}px">${ico('back')}</button><button class="corner r" data-a="new" aria-label="New game" style="top:${two ? mid - 23 : t0}px">${ico('more')}</button>
    ${two ? side(1) + side(0) : `<div class="foe" style="top:${t0}px">${cat ? CATS.svg(cat) : BOLT}<p>${HIM}</p></div><div class="foedeck" style="top:${t0 + 38}px">${cardBack()}<b id="n1"></b></div><div class="mine" style="bottom:${b0}px">${deck(0)}<p id="go"></p></div><p class="call" id="c0" style="top:${B + 2}px"></p>`}
    <button class="pile" ${two ? 'disabled' : 'data-s="0"'} aria-label="Slap the pile" style="top:${mid - 125}px;transform:scale(${k})"></button><div class="hand" hidden style="top:${mid - 100}px"></div>`;
  const q = x => el.querySelector(x);
  // The line of words, as player w reads it.
  function words(w) {
    const other = two ? 'They' : HIM;
    if (note) return note(w, other);
    if (s.winner >= 0) return s.winner === w ? 'You win!' : `${other} ${two ? 'win' : 'wins'}`;
    if (s.due >= 0) return s.due === w ? 'You take the pile' : `${other} ${two ? 'take' : 'takes'} the pile`;
    if (s.chances) return s.turn === w ? `${s.chances} ${s.chances > 1 ? 'chances' : 'chance'} to beat it` : two ? 'Their chance to beat it' : `${HIM} tries to beat it`;
    return s.turn === w ? 'Your turn' : two ? 'Their turn' : `${HIM}’s turn`;
  }
  function draw() {
    q('#n0').textContent = s.hands[0].length; q('#n1').textContent = s.hands[1].length;
    const show = s.pile.slice(s.burnt).slice(-6), from = s.pile.length - show.length;
    q('.pile').innerHTML = show.length ? show.map((c, i) => { const r = (from + i) * 47 % 23 - 11; return `<div class="pc ${i === show.length - 1 ? 'top' : ''}" style="--r:${r}deg;--x:${((from + i) * 31 % 17) - 8 + i * 5 - 12}px;--y:${(from + i) * 13 % 11 - 5}px;--from:${s.lastBy === 1 ? -160 : 160}px">${cardFace(c)}</div>`; }).join('') : '<div class="hole"></div>';
    el.querySelectorAll('[data-d]').forEach(d => d.classList.toggle('on', RatSlap.canPlay(s, +d.dataset.d)));
    if (!two) q('#go').innerHTML = (!novice ? app.goalLine('slap') : 'Tap your cards to play one. Slap the pile when two cards match, or match with one card between them.<br>' + newTo('slap')) + (tight ? '' : app.quickLine('slap'));
    if (!two && !fits) fit(); q('#c0').textContent = words(0); if (two) q('#c1').textContent = words(1);
  }
  // Large text makes the words under your cards taller, so the line above them and the pile move up.
  function fit() {
    const over = () => q('.mine').offsetHeight + q('#c0').offsetHeight + 6 - (app.h - b0 - B); fits = true; q('#c0').textContent = words(0);
    if (over() > 0 && novice) { tight = true; draw(); } // the daily goal can wait until you know the game
    const up = over(); if (up <= 0) return;
    const at = (A + B - up) / 2; q('#c0').style.top = B + 2 - up + 'px'; q('.pile').style.top = at - 125 + 'px'; q('.pile').style.transform = `scale(${Math.min(1.1, (B - up - A) / 250)})`; q('.hand').style.top = at - 100 + 'px';
  }
  const say = f => { note = f; draw(); later(() => { if (note === f) { note = null; draw(); } }, 1200); };
  function changed() {
    G.cur = s; const id = ++turnNo; draw(); app.save(); if (s.winner >= 0) return over();
    const can = RatSlap.slappable(s); since = can ? performance.now() : 0;
    if (can && !two) { const t = RatSlap.reaction(LEVEL, Math.random, G.pace); if (t) foe(() => slap(1), t * 1000, id); else if (cat === 'chip') foe(() => antic('Chip rolled over'), 700, id); }
    if (s.due >= 0) foe(() => { if (!two && s.due === 0) tell({ face: 1 }); s = RatSlap.collect(s); app.sfx('flip'); changed(); }, can ? 1900 : 1100, id);
    else if (!two && s.turn === 1) foe(() => { if (RatSlap.canPlay(s, 1)) play(1); }, can ? 1700 : 720, id);
    if (!can && !two && s.pile.length > 1 && s.hands[1].length > 3 && Math.random() < { easy: .05, medium: .025, match: .02, hard: .008, chip: .02, ash: .03, magnus: .13, alice: .02, margot: .015 }[LEVEL]) foe(() => slap(1), 420, id); // now and then Bolt gets carried away, and Magnus often
    else if (cat && !can) habit(id);
  }
  // What the cats do besides playing cards.
  const antic = t => { const d = q('.foe .cat'); d.classList.remove('petted'); void d.getBoundingClientRect(); d.classList.add('petted'); say(() => t); };
  function habit(id) {
    if (cat === 'ash' && s.turn === 0) foe(() => { app.sfx('meow', CATS.SAY.ash); antic('Ash puts a paw on your arm'); }, 5000 + Math.random() * 4000, id);
    if (cat === 'margot' && s.pile.length > 1 && Math.random() < .1) foe(() => { app.sfx('meow', CATS.SAY.margot); antic('Mrrrowww!'); }, 300, id);
    if (cat === 'alice' && RatSlap.nudge(s) && Math.random() < .13) foe(() => { const o = RatSlap.nudge(s); if (!o) return; s = o; app.sfx('slip'); changed(); antic('Alice pushed a card off'); }, 480, id);
  }
  const tell = got => { const t = app.did('slap', got); if (t) app.say(t); };
  function play(w) { s = RatSlap.play(s, w); s.lastBy = w; note = null; app.sfx('card'); changed(); }
  function slap(w) {
    const why = RatSlap.slappable(s), ms = performance.now() - since, o = RatSlap.slap(s, w); if (!o) return;
    const best = o.last === 'won' && !two && w === 0 && (!G.fast || ms < G.fast), took = `${(ms / 1000).toFixed(2)} seconds`; if (best) G.fast = Math.round(ms); if (!two && why) G.pace = RatSlap.learn(G.pace, w === 0, ms);
    if (o.last === 'won' && !two && w === 0) tell({ slaps: 1, [why]: 1, big: s.pile.length, quick: ms < 800 ? 1 : 0 });
    s = o; const h = q('.hand'); h.hidden = false; h.className = 'hand w' + w; h.innerHTML = SLAP_HAND; void h.offsetWidth; h.classList.add('go'); later(() => { h.hidden = true; }, 420);
    app.sfx('slap'); app.buzz(o.last === 'won' ? 'tap' : 'hit'); changed();
    if (s.winner < 0) say((me, other) => o.last === 'won' ? `${me === w ? 'You' : other} got the ${why}!${me === w ? ` ${took}${best && G.won + G.lost ? ', your fastest' : ''}` : ''}` : me === w ? 'Nothing there. You lose a card' : `${other} slapped too soon`);
  }
  function over() {
    const me = s.winner === 0; let cup = false; if (!two && !s.counted) { s.counted = true; if (cat) { const had = catsBeaten(G), c = G.cats[cat] = G.cats[cat] || [0, 0]; c[me ? 0 : 1]++; cup = had < 5 && catsBeaten(G) === 5; } else { G[me ? 'won' : 'lost']++; G.row = me ? G.row + 1 : 0; G.bestRow = Math.max(G.bestRow, G.row); } G.streak = me ? G.streak + 1 : 0; if (me) tell({ beat: 1, row: G.streak }); app.save(); }
    app.sfx(me || two ? 'win' : 'hit'); app.buzz(me || two ? 'win' : 'hit');
    later(() => { const d = endBox(el, cup ? 'The cat cup is yours' : 'Game over', cup ? 'You beat all five cats' : cat ? (me ? `You beat ${HIM}. ${catsBeaten(G) < 5 ? `${catsBeaten(G)} of 5 cats beaten` : 'All five are beaten'}` : `${HIM} wins this one`) : two ? `${me ? 'The bottom' : 'The top'} player wins` : me ? `You beat Bolt${G.row > 1 ? `, ${G.row} in a row` : ''}` : 'Bolt wins this one'); if (me || two) perch(d); }, 700);
  }
  function restart() { timers.forEach(clearTimeout); timers.clear(); G.cur = null; app.save(); app.sfx('flip'); app.redraw(); }
  el.onpointerdown = e => {
    if (s.winner >= 0) return;
    const d = e.target.closest('[data-d]')?.dataset.d, w = e.target.closest('[data-s]')?.dataset.s;
    if (d !== undefined) { if (RatSlap.canPlay(s, +d)) play(+d); } else if (w) slap(+w);
  };
  el.onclick = e => {
    const a = e.target.closest('[data-a]')?.dataset.a; if (a === 'home') app.home(); if (a === 'again') restart();
    if (a === 'new') levelSheet(app, {
      kind: two ? 'two' : cat ? 'cats' : 'bolt', kinds: [['bolt', 'Bolt', 'A robot with quick hands.'], ['cats', 'The cats', 'Five cats with habits of their own, from easy to hard. Beat them all for the cat cup.'], ['two', 'Two players', 'Sit at the two ends of the phone.']],
      level: cat || G.level, levels: kind => kind === 'two' ? [] : kind === 'cats' ? SLAP_CATS.map(([k, t]) => [k, CATS.LOOK[k].name, t + (G.cats[k]?.[0] ? `. Beaten ${G.cats[k][0] > 1 ? G.cats[k][0] + ' times' : 'once'}` : '')]) : [['easy', 'Bolt, relaxed', 'Slow to slap, and misses some'], ['medium', 'Bolt, quick', 'You have to pay attention'], ['hard', 'Bolt, lightning', 'Hardly ever misses'], ['match', 'Bolt, your match', 'Learns how fast you are and keeps up']],
      note: kind => (s.winner < 0 && (s.pile.length || s.hands[0].length !== 26) ? '<p class="rules">This ends the game you’re on.</p>' : '') + (kind !== 'bolt' ? '' : `<p class="rules" ${G.won + G.lost || G.fast ? '' : 'hidden'}>${G.won + G.lost ? `You’ve won ${G.won.toLocaleString()} and lost ${G.lost.toLocaleString()} against Bolt.` : ''}${G.fast ? ` Your fastest slap took ${(G.fast / 1000).toFixed(2)} seconds.` : ''}</p>`),
      more: () => `<h2 class="h2">Slap on these too</h2>${[['ends', 'Top and bottom', 'The new card matches the first one in the pile'], ['ten', 'Tens', 'Two cards that add up to ten'], ['marry', 'Marriage', 'A king and a queen together']].map(([k, t, d]) => switchRow(k, t, d, G.rules[k])).join('')}<p class="rules">These start with the next game.</p>${howRow('slap')}`,
      first: k => k === 'cats' && !cat && (SLAP_CATS.find(([c]) => !G.cats[c]?.[0]) || [])[0], // the first cat you haven't beaten
      tap(k) { G.rules[k] = !G.rules[k]; app.save(); },
      go: (l, kind) => { G.two = kind === 'two'; G.foe = kind === 'cats' ? l : ''; if (kind === 'bolt') G.level = l; restart(); }
    });
  };
  changed();
  return { state: () => s, stop() { timers.forEach(clearTimeout); turnNo++; el.onpointerdown = el.onclick = null; } };
}
