// One-tap flyer in three worlds. The screen is 412 wide and app.h tall.
const FLY_WORLDS = { firefly: 'Lantern Night', plane: 'Paper Plane', sub: 'Deep Down' };
const FLY_MEDALS = [[10, '#C98A5B', 'Bronze'], [25, '#C9D3EA', 'Silver'], [50, '#FFD35C', 'Gold'], [100, '#8FF0E4', 'Starlight']];
// One goal at a time, as on the rooftops. After the last, the same ones come back larger.
const FLY_GOALS = [['gates', 5], ['orbs', 5], ['total', 30], ['bubbles', 1], ['near', 2], ['gates', 12], ['orbs', 10], ['total', 80], ['near', 5], ['gates', 20], ['bubbles', 3], ['orbs', 20], ['total', 200], ['gates', 30], ['near', 10]];
const flyGoal = i => { const [k, n] = FLY_GOALS[i % FLY_GOALS.length]; return [k, Math.round(n * (1 + ((i / FLY_GOALS.length) | 0) * .5))]; };
const flyWords = (i, sum, kind) => flySay(...flyGoal(i), kind, sum);
const flySay = (k, n, kind, sum) => { const thing = { firefly: 'sparks', plane: 'stars', sub: 'pearls' }[kind]; return { gates: `Pass ${n} gates in one flight`, orbs: `Catch ${n} ${thing} in one flight`, total: `Pass ${n} gates all together${sum ? `, ${sum} so far` : ''}`, bubbles: n > 1 ? `Get ${n} bubbles in one flight` : 'Get a bubble', near: `Squeeze past the edge of ${n} gates in one flight` }[k]; };
function flyerView(el, app) {
  const save = app.data.fly, RACE = app.racing, rivals = RACE ? app.rivals('fly') : []; // RACE: the day of the race, or 0
  el.innerHTML = `<canvas class="full"></canvas><div class="gtop"><button data-a="home" aria-label="All games"><svg class="i" viewBox="0 0 24 24"><path d="M15 5l-7 7 7 7"/></svg></button><b id="gs">0</b><span class="coin" id="gx">0</span></div>
    <div class="gcard glass" id="gc"><p class="h2" id="gn">${RACE ? 'Race of the day' : FLY_WORLDS[save.world]}</p><p id="gm"></p><div class="medals" id="gd" ${RACE ? 'hidden' : ''}></div><p class="goal" id="go"></p><div class="row2"><div class="race" id="gr"><button class="pill plain" data-race="${RACE ? '' : 1}">${RACE ? 'Fly freely' : 'Race of the day'}</button></div><button class="pill plain" data-how="fly">How to play</button></div><div class="pick" id="gp" ${RACE ? 'hidden' : ''}>${Object.keys(FLY_WORLDS).map(k => `<button data-w="${k}" aria-label="${FLY_WORLDS[k]}" aria-pressed="${k === save.world}">${scene('fly', { fly: k })}</button>`).join('')}</div></div>`;
  const cv = el.querySelector('canvas'), x = cv.getContext('2d'), Q = Math.max(1, Math.min(2.500, app.k * (devicePixelRatio || 1))), W = 412, H = app.h, low = H - 915, GW = 66, TALL = RACE ? 700 : H; // the race keeps to the height every phone has
  cv.width = W * Q; cv.height = H * Q;
  const rnd = Solitaire.random(5), kind = RACE ? raceWorld(RACE) : save.world, TAU = Math.PI * 2;
  const sheet = (w, h, f) => { const c = document.createElement('canvas'); c.width = w * Q; c.height = h * Q; const g = c.getContext('2d'); g.scale(Q, Q); f(g); c.w = w; c.h = h; return c; };
  const lin = (g, y0, y1, ...s) => { const a = g.createLinearGradient(0, y0, 0, y1); s.forEach((c, i) => a.addColorStop(i / (s.length - 1), c)); return a; };
  const rr = (g, a, b, w, h, r) => { g.beginPath(); g.roundRect(a, b, w, h, r); };
  const clear = c => c.replace(/[\d.]+\)$/, '0)'), glow = (r, c) => sheet(r * 2, r * 2, g => { const a = g.createRadialGradient(r, r, 0, r, r, r); a.addColorStop(0, c); a.addColorStop(1, clear(c)); g.fillStyle = a; g.fillRect(0, 0, r * 2, r * 2); });
  // ---- scenery: a still sky, then strips that repeat every 824 units
  const LW = 824;
  let sky, strips = [];
  // Only the part with something on it is drawn, which makes a world open faster. top: where on the screen it begins.
  const part = (from, to, f) => { const a = Math.max(0, Math.floor(from)), c = sheet(LW, Math.min(H, Math.ceil(to)) - a, g => { g.translate(0, -a); f(g); }); c.top = a; return c; };
  const ridge = (col, base, amp, seed, extra) => part(base + low - amp - 230, H, g => {
    base += low;
    const f = X => base + amp * (Math.sin(X / LW * TAU * 2 + seed) * .5 + Math.sin(X / LW * TAU * 5 + seed * 2) * .28 + Math.sin(X / LW * TAU * 11 + seed) * .12);
    g.fillStyle = col; g.beginPath(); g.moveTo(0, H); for (let X = 0; X <= LW; X += 4) g.lineTo(X, f(X)); g.lineTo(LW, H); g.fill();
    if (extra) extra(g, f);
  });
  // One of the cats is out there too: on a hill, on a roof, or in a bubble on the sea floor.
  const WHO = CATS.any(), cat = (g, X, y, w) => CATS.image(WHO, i => { if (kind === 'firefly') g.drawImage(glow(40, 'rgba(236,206,255,.5)'), X - 40, y - 56, 80, 80); if (kind === 'sub') { const r = w * .72; g.fillStyle = 'rgba(190,250,245,.14)'; g.strokeStyle = 'rgba(214,246,242,.75)'; g.lineWidth = 1.600; g.beginPath(); g.arc(X, y - r * .62, r, 0, TAU); g.fill(); g.stroke(); g.lineWidth = 2.600; g.lineCap = 'round'; g.beginPath(); g.arc(X, y - r * .62, r * .82, 3.600, 4.300); g.stroke(); } g.drawImage(i, X - w / 2, y - w * 52 / 74, w, w * 52 / 74); });
  const stars = (g, n, h) => { for (let i = 0; i < n; i++) { g.globalAlpha = .25 + rnd() * .7; g.fillStyle = '#fff'; g.beginPath(); g.arc(rnd() * W, rnd() * h, .5 + rnd() * 1.100, 0, TAU); g.fill(); } g.globalAlpha = 1; };
  if (kind === 'firefly') {
    sky = sheet(W, H, g => { g.fillStyle = lin(g, 0, H, '#0B1238', '#2B2A63', '#7A4A7E', '#E08A72'); g.fillRect(0, 0, W, H); stars(g, 90, 430); g.drawImage(glow(150, 'rgba(255,240,205,.35)'), 160, 60, 300, 300); g.fillStyle = '#FFF1D2'; g.beginPath(); g.arc(310, 210, 44, 0, TAU); g.fill(); g.fillStyle = 'rgba(214,180,150,.35)'; [[296, 200, 9], [322, 222, 12], [316, 190, 5]].forEach(c => { g.beginPath(); g.arc(...c, 0, TAU); g.fill(); }); });
    const pine = (g, f, n, h, col) => { g.fillStyle = col; for (let i = 0; i < n; i++) { const X = (i + rnd() * .7) * LW / n, k = h * (.6 + rnd() * .6), b = f(X) + 6; for (let j = 0; j < 4; j++) { const y = b - k + j * k * .22, w = k * (.1 + j * .075); g.beginPath(); g.moveTo(X, y); g.quadraticCurveTo(X + w * .4, y + k * .24, X + w, y + k * .34); g.lineTo(X - w, y + k * .34); g.quadraticCurveTo(X - w * .4, y + k * .24, X, y); g.fill(); } } };
    strips = [[ridge('#5B3F78', 600, 90, 1), .08], [ridge('#3E2F67', 680, 70, 3, (g, f) => { pine(g, f, 26, 60, '#3E2F67'); cat(g, 560, f(560) + 3, 46); }), .2], [ridge('#231F4C', 770, 50, 5, (g, f) => pine(g, f, 17, 130, '#231F4C')), .45]];
  } else if (kind === 'plane') {
    sky = sheet(W, H, g => { g.fillStyle = lin(g, 0, H, '#3D7FC4', '#86B9E3', '#F7D9C0', '#FBC6A0'); g.fillRect(0, 0, W, H); g.drawImage(glow(210, 'rgba(255,246,214,.9)'), -60, 330, 420, 420); g.fillStyle = '#FFF6DC'; g.beginPath(); g.arc(150, 540, 40, 0, TAU); g.fill(); });
    const cloud = (g, X, y, k, c) => { g.fillStyle = c; g.beginPath(); [[0, 0, 26], [28, -14, 32], [62, -6, 28], [90, 2, 20], [-24, 6, 18]].forEach(([a, b, r]) => { g.moveTo(X + a * k + r * k, y + Math.min(b, 24 - r) * k); g.arc(X + a * k, y + Math.min(b, 24 - r) * k, r * k, 0, TAU); }); g.roundRect(X - 42 * k, y - 8 * k, 152 * k, 32 * k, 16 * k); g.fill(); }; // flat below, round everywhere else
    const town = (g, f, col, win, n, hh) => { const flat = []; for (let i = 0; i < n; i++) { const w = LW / n - 3, X = i * LW / n, h = hh * (.35 + rnd() * .75), y = f(X) - h; g.fillStyle = col; g.fillRect(X, y, w, h + 200); if (rnd() >= .5) flat.push([X + w / 2, y]); else { g.beginPath(); g.moveTo(X - 2, y); g.lineTo(X + w / 2, y - w * .45); g.lineTo(X + w + 2, y); g.fill(); } g.fillStyle = win; for (let a = 8; a < h; a += 15) for (let b = 7; b < w - 7; b += 12) if (rnd() < .5) g.fillRect(X + b, y + a, 5, 8); } return flat; };
    strips = [[part(0, 600, g => { for (let i = 0; i < 7; i++) cloud(g, 50 + i * 110 + rnd() * 20, 130 + rnd() * 380, .55 + rnd() * .55, 'rgba(255,255,255,.72)'); }), .06], [ridge('#9AA9CF', 760, 10, 2, (g, f) => { const l = town(g, f, '#9AA9CF', 'rgba(255,240,210,.5)', 20, 150), p = l.filter(p => p[0] > 60 && p[0] < LW - 60).sort((a, b) => a[1] - b[1])[0]; if (p) cat(g, p[0], p[1] + 1, 42); }), .18], [ridge('#5F6FA6', 850, 10, 4, (g, f) => town(g, f, '#5F6FA6', 'rgba(255,226,170,.8)', 14, 170)), .42]];
  } else {
    sky = sheet(W, H, g => { g.fillStyle = lin(g, 0, H, '#2FA9B8', '#12708F', '#0B3D66', '#071C3B'); g.fillRect(0, 0, W, H); g.globalCompositeOperation = 'screen'; for (let i = 0; i < 6; i++) { const X = 30 + i * 75, a = g.createLinearGradient(0, 0, 0, 620); a.addColorStop(0, 'rgba(190,255,245,.26)'); a.addColorStop(1, 'rgba(190,255,245,0)'); g.fillStyle = a; g.beginPath(); g.moveTo(X, -10); g.lineTo(X + 34, -10); g.lineTo(X - 60 + i * 12, 620); g.lineTo(X - 150 + i * 12, 620); g.fill(); } });
    const weed = (g, f, col, n, h) => { g.strokeStyle = col; g.lineCap = 'round'; for (let i = 0; i < n; i++) { const X = 15 + (i + rnd() * .6) * (LW - 30) / n, k = h * (.5 + rnd() * .7), b = f(X) + 8; g.lineWidth = 5 + rnd() * 5; g.beginPath(); g.moveTo(X, b); g.bezierCurveTo(X - 16, b - k * .35, X + 18, b - k * .65, X - 4, b - k); g.stroke(); } };
    strips = [[ridge('#0F5E80', 640, 110, 1), .08], [ridge('#0B4468', 730, 80, 3, (g, f) => { weed(g, f, '#0B4468', 34, 120); cat(g, 560, f(560) - 12, 46); }), .2], [ridge('#082C4B', 815, 45, 6, (g, f) => weed(g, f, '#082C4B', 28, 170)), .45]];
  }
  // ---- gates: a top and a bottom sprite, drawn once
  const TH = 640;
  const G = {
    firefly: () => { const lamp = (g, y, h, c1, c2, c3) => { g.fillStyle = lin(g, y, y + h, c2, c1, c3); rr(g, 14, y, GW, h, 18); g.fill(); g.strokeStyle = 'rgba(120,30,20,.28)'; g.lineWidth = 1.200; for (let k = 1; k < 6; k++) { g.beginPath(); g.moveTo(14, y + h * k / 6); g.quadraticCurveTo(14 + GW / 2, y + h * k / 6 + 5, 14 + GW, y + h * k / 6); g.stroke(); } const s = g.createRadialGradient(47, y + h / 2, 2, 47, y + h / 2, 34); s.addColorStop(0, 'rgba(255,250,215,.95)'); s.addColorStop(1, 'rgba(255,250,215,0)'); g.fillStyle = s; rr(g, 14, y, GW, h, 18); g.fill(); g.fillStyle = '#3A1D33'; rr(g, 28, y - 4, 38, 8, 3); g.fill(); rr(g, 28, y + h - 4, 38, 8, 3); g.fill(); };
      const C = [['#FFB35C', '#F27C4D', '#D9553F'], ['#FFD98A', '#F6A94E', '#E07F3C'], ['#F9A0A0', '#E3647A', '#B8405F']];
      const col = up => sheet(GW + 28, TH, g => { g.fillStyle = '#3A1D33'; g.fillRect(46, 0, 2, TH); for (let i = 0; i * 72 < TH; i++) { const y = up ? TH - 68 - i * 72 : 4 + i * 72; lamp(g, y, 62, ...C[i % 3]); } });
      return [col(true), col(false)]; },
    plane: () => [sheet(GW + 28, TH, g => { const cl = ['#E4576B', '#FFF4E2']; g.save(); g.beginPath(); g.moveTo(14, 0); g.lineTo(14 + GW, 0); g.lineTo(14 + GW, TH); g.lineTo(47, TH - 26); g.lineTo(14, TH); g.clip(); for (let i = 0; i < 22; i++) { g.fillStyle = cl[i % 2]; g.fillRect(14, TH - i * 34 - 34, GW, 34); } const s = g.createLinearGradient(14, 0, 14 + GW, 0); s.addColorStop(0, 'rgba(255,255,255,.28)'); s.addColorStop(.45, 'rgba(160,140,160,0)'); s.addColorStop(1, 'rgba(60,20,60,.32)'); g.fillStyle = s; g.fillRect(14, 0, GW, TH); g.restore(); }),
      sheet(GW + 28, TH, g => { g.fillStyle = '#37406F'; rr(g, 9, 0, GW + 10, 14, 3); g.fill(); const s = g.createLinearGradient(14, 0, 14 + GW, 0); s.addColorStop(0, '#5E6BA8'); s.addColorStop(.6, '#46518A'); s.addColorStop(1, '#343D6B'); g.fillStyle = s; g.fillRect(14, 12, GW, TH); for (let y = 26; y < TH; y += 24) for (let k = 0; k < 3; k++) { g.fillStyle = rnd() < .68 ? '#FFE2A3' : '#2B335C'; rr(g, 21 + k * 19, y, 12, 14, 2); g.fill(); } })],
    sub: () => { const rock = up => sheet(GW + 28, TH, g => { const y0 = up ? TH : 0, d = up ? -1 : 1; const s = g.createLinearGradient(14, 0, 14 + GW, 0); s.addColorStop(0, '#8C6A9E'); s.addColorStop(.5, '#5F4A83'); s.addColorStop(1, '#3B3162'); g.fillStyle = s; g.beginPath(); g.moveTo(24, y0 + d * 8); g.lineTo(70, y0 + d * 8); let y = 0, k = 0; while (y < TH) { y += 34; g.quadraticCurveTo(k % 2 ? 84 : 76, y0 + d * (y - 17), k % 2 ? 78 : 81, y0 + d * y); k++; } g.lineTo(14, y0 + d * TH); while (y > 0) { y -= 34; g.quadraticCurveTo(k % 2 ? 11 : 18, y0 + d * (y + 17), k % 2 ? 16 : 13, y0 + d * Math.max(4, y)); k++; } g.fill(); for (let i = 0; i < 26; i++) { g.fillStyle = ['rgba(255,170,190,.9)', 'rgba(255,214,150,.9)', 'rgba(160,240,225,.8)', 'rgba(30,20,60,.35)'][i % 4]; g.beginPath(); g.arc(22 + rnd() * 50, y0 + d * (34 + rnd() * (TH - 50)), 2 + rnd() * 5, 0, TAU); g.fill(); } const lip = lin(g, y0, y0 + d * 26, '#A583B4', '#7A5F98'); g.fillStyle = lip; rr(g, 11, up ? y0 - 24 : y0, GW + 6, 24, 12); g.fill(); g.fillStyle = 'rgba(255,255,255,.16)'; rr(g, 18, up ? y0 - 8 : y0 + 4, GW - 12, 4, 2); g.fill(); // a smooth lip, with a row of coral buds along it
      for (let i = 0; i < 5; i++) { g.fillStyle = i % 2 ? '#FF9FB6' : '#FFC98F'; g.beginPath(); g.arc(23 + i * 12, y0 + d * 14, i % 2 ? 4 : 5, 0, TAU); g.fill(); g.fillStyle = 'rgba(255,255,255,.5)'; g.beginPath(); g.arc(21.5 + i * 12, y0 + d * 14 - 1.5, 1.4, 0, TAU); g.fill(); } }); return [rock(true), rock(false)]; }
  }[kind]();
  const halo = glow(60, kind === 'firefly' ? 'rgba(255,236,150,.75)' : kind === 'sub' ? 'rgba(255,240,180,.4)' : 'rgba(255,255,255,0)');
  // What there is to catch: a spark, a gold star or a pearl.
  const orb = sheet(48, 48, g => {
    const c = { firefly: ['#FFF6B8', '#FFD24D', 'rgba(255,220,110,.6)'], plane: ['#FFF3B0', '#FFC23D', 'rgba(255,255,255,.75)'], sub: ['#FFFFFF', '#FFC9DC', 'rgba(255,240,250,.55)'] }[kind];
    g.drawImage(glow(24, c[2]), 0, 0, 48, 48); const s = g.createRadialGradient(20, 19, 1, 24, 24, 12); s.addColorStop(0, c[0]); s.addColorStop(1, c[1]); g.fillStyle = s; g.beginPath();
    if (kind === 'sub') g.arc(24, 24, 10, 0, TAU); else { const p = kind === 'plane' ? 5 : 4, r2 = kind === 'plane' ? 6.2 : 4.4; for (let i = 0; i < p * 2; i++) { const a = i * Math.PI / p - Math.PI / 2, r = i % 2 ? r2 : 13; g.lineTo(24 + Math.cos(a) * r, 24 + Math.sin(a) * r); } g.closePath(); } g.fill();
    if (kind === 'sub') { g.fillStyle = '#fff'; g.beginPath(); g.arc(20.5, 20, 2.6, 0, TAU); g.fill(); }
  });
  function hero(t, y, a, flap) {
    x.save(); x.translate(110, y);
    if (kind === 'firefly') x.drawImage(halo, -72, -58, 120, 120);
    x.rotate(a);
    if (kind === 'firefly') {
      const w = Math.sin(t * 38) * .5 + (flap > 0 ? .5 : 0);
      x.fillStyle = 'rgba(225,240,255,.72)'; [[-.5, 25], [.15, 21]].forEach(([r, l]) => { x.save(); x.rotate(r - w * .7); x.beginPath(); x.ellipse(-2, -l * .8, 8, l * .8, 0, 0, TAU); x.fill(); x.restore(); });
      const s = x.createLinearGradient(-22, 0, 20, 0); s.addColorStop(0, '#FFF6A8'); s.addColorStop(.5, '#FFD24D'); s.addColorStop(.62, '#5A3550'); s.addColorStop(1, '#3A2140'); x.fillStyle = s; x.beginPath(); x.ellipse(-2, 0, 21, 12.500, 0, 0, TAU); x.fill();
      x.fillStyle = '#3A2140'; x.beginPath(); x.arc(17, -3, 10, 0, TAU); x.fill(); x.fillStyle = '#fff'; x.beginPath(); x.arc(20, -5, 4.200, 0, TAU); x.fill(); x.fillStyle = '#1B1028'; x.beginPath(); x.arc(21.500, -5, 2, 0, TAU); x.fill();
      x.strokeStyle = '#3A2140'; x.lineWidth = 1.800; x.lineCap = 'round'; x.beginPath(); x.moveTo(19, -12); x.quadraticCurveTo(22, -21, 29, -20); x.moveTo(15, -12); x.quadraticCurveTo(16, -23, 22, -25); x.stroke();
    } else if (kind === 'plane') {
      [['#C9D4EC', [[28, 2], [-26, 14], [-14, 3]]], ['#FFFFFF', [[28, 2], [-28, -13], [-14, 3]]], ['#AEBBDD', [[28, 2], [-14, 3], [-18, 13], [-10, 7]]], ['#EDF1FB', [[28, 2], [-30, -4], [-14, 3]]]].forEach(([c, q]) => { x.fillStyle = c; x.beginPath(); q.forEach((k, i) => i ? x.lineTo(...k) : x.moveTo(...k)); x.fill(); });
    } else {
      x.fillStyle = '#D9A53B'; x.save(); x.translate(-27, 1); x.scale(1, Math.sin(t * 22)); x.fillRect(-4, -12, 5, 24); x.restore();
      x.fillStyle = '#E8B84B'; rr(x, -7, -22, 16, 14, 4); x.fill(); x.fillRect(3, -29, 3, 9); x.fillRect(3, -30, 9, 3.500);
      x.fillStyle = lin(x, -14, 15, '#FFE08A', '#F2B540', '#C9812B'); rr(x, -25, -14, 51, 28, 14); x.fill();
      x.fillStyle = '#7A4A1C'; x.beginPath(); x.arc(11, -1, 8.500, 0, TAU); x.fill(); x.fillStyle = '#BDF6F2'; x.beginPath(); x.arc(11, -1, 6.300, 0, TAU); x.fill(); x.fillStyle = '#fff'; x.beginPath(); x.arc(9, -3.500, 2, 0, TAU); x.fill();
      x.fillStyle = '#7A4A1C'; [[-8, 0], [-17, 0]].forEach(c => { x.beginPath(); x.arc(...c, 3, 0, TAU); x.fill(); });
    }
    x.restore();
  }
  // ---- play
  let mode = 'demo', y, v, gates, score, best = RACE ? raceMine(save, RACE).best : save.best[kind] || 0, paused = false, dist = 0, bits = [], t = 0, dead = 0, flap = 0, shake = 0, orbs = [], got = 0, bubble = false, safe = 0, made = 0, near = 0, blown = 0, gust = 0, winds = [], pop = null, mark = 0, ease = 1; // orbs: things to catch. Five make a bubble that saves you once.
  let rand = Math.random, ticks = 0, path = [], late = 0, touch = 0, ghosts = []; // rand: what the course is made with. path: your height, eight steps apart
  const EACH = 8, q = s => el.querySelector(s), picks = on => { q('#gr').hidden = !on; q('#gp').hidden = !on || !!RACE; };
  const gap = () => Math.max(178, 232 - score * 1.6) - Math.max(0, Math.min(14, (score - 40) * .14)); // past forty it still gets a little tighter and faster
  // Each world has something of its own once you get going. Deep Down: currents that lift you or pull you down. Paper Plane: a tailwind that hurries you along. Lantern Night: gates that slowly open and close.
  const goalText = () => { q('#go').innerHTML = RACE ? raceTable(save, RACE, rivals) : 'Goal: ' + flyWords(save.goal, save.tally, kind) + app.quickLine('fly'); };
  function goals() { const quick = app.did('fly', { gates: score, orbs: got, bubbles: blown, near }); if (quick) app.say(quick); const [k, n] = flyGoal(save.goal); if ({ gates: score, orbs: got, total: save.tally, bubbles: blown, near }[k] < n) return; save.goal++; save.tally = 0; app.save(); app.sfx('win'); app.buzz('tap'); pop = { s: 'Goal done', t: 1.4 }; }
  const medals = () => { q('#gd').innerHTML = FLY_MEDALS.map(([n, c, name]) => `<span class="${best >= n ? 'on' : ''}" style="--m:${c}" aria-label="${name}, ${n}${best >= n ? ', yours' : ''}"><i></i>${n}</span>`).join(''); };
  function reset() { if (RACE && mode === 'play') { rand = Solitaire.random(RACE * 16 + 9); t = dead = ticks = late = 0; path = []; const m = raceMine(save, RACE); ghosts = [...rivals.map((r, i) => ({ ...r, c: i + 1 })), ...(m.best ? [{ name: '', path: m.path, c: 0 }] : [])]; }
    made = near = blown = gust = 0; winds = []; pop = null; mark = mode === 'play' && best > 4 ? best + 1 : 0; orbs = []; got = 0; bubble = false; safe = 0; q('#gx').textContent = 0; y = 400; v = 0; gates = []; score = 0; for (let i = 0; i < 4; i++) add(430 + i * 236); q('#gs').textContent = 0; }
  function add(X) { const g = gap(), last = gates[gates.length - 1], m = last ? Math.max(210, Math.min(TALL - 225, last.y + (rand() - .5) * 380)) : 420; // Further on, some gates drift up and down.
    const n = score + gates.length, drift = mode === 'play' && n > 14 && n % 3 === 0 ? Math.min(46, 16 + n * .6) : 0;
    if (last && rand() < .62) orbs.push({ X: X - 118 + GW / 2 + (rand() - .5) * 40, y: Math.max(120, Math.min(TALL - 120, (last.y + m) / 2 + (rand() - .5) * 190)) });
    made++;
    if (mode === 'play' && made > 7) {
      if (kind === 'sub' && made % 3 === 0) winds.push({ X: X - 158, w: 146, dir: rand() < .5 ? -1 : 1 });
      if (kind === 'plane' && made % 5 === 0) winds.push({ X: X - 160, w: 400, dir: 1 });
    }
    const wave = kind === 'firefly' && mode === 'play' && made > 7 && made % 2 ? Math.max(0, Math.min(26, g - 156)) : 0;
    gates.push({ X, y: m, y0: m, drift, g, g0: g, wave, no: made, close: 99, done: false }); }
  function jump() {
    run(); if (paused) { paused = false; ease = .35; q('#gc').hidden = true; v = -395; return; }
    if (mode === 'over') { const busy = t - touch < .35; touch = t; if (t - dead < .9 || busy) return; } // a last frantic tap doesn't start the next flight
    if (mode !== 'play' && RACE && RACE !== dayNumber()) return app.race(1); // midnight has passed
    if (mode !== 'play') { mode = 'play'; reset(); q('#gc').hidden = true; picks(false); }
    if (mode === 'play') { v = -395; flap = .16; app.sfx('flap'); for (let i = 0; i < 4; i++) bits.push({ x: 96, y: y + 8, vx: -60 - Math.random() * 60, vy: 20 + Math.random() * 60, l: .5 }); }
  }
  // Counts the flight and keeps a new best, also when you leave in the middle of one.
  function count() { const top = score > best; if (RACE) raceKeep(save, RACE, score, path); if (top) { best = score; if (!RACE) save.best[kind] = score; } save.flights++; save.passed += score; save.extra += got; app.save(); return top; }
  function crash() { // a bubble takes the hit for you
    if (safe > 0) return; if (!bubble) return over();
    bubble = false; safe = 1.3; shake = .15; app.sfx('point'); app.buzz('tap'); for (let i = 0; i < 14; i++) bits.push({ x: 110, y, vx: (Math.random() - .5) * 260, vy: (Math.random() - .5) * 260, l: .6 });
  }
  function over() { mode = 'over'; dead = touch = t; shake = .3; const had = FLY_MEDALS.filter(m => best >= m[0]).length, top = count(), won = FLY_MEDALS[FLY_MEDALS.filter(m => best >= m[0]).length - 1]; medals(); goalText(); app.sfx('hit'); app.buzz('hit'); for (let i = 0; i < 18; i++) bits.push({ x: 110, y, vx: (Math.random() - .5) * 340, vy: (Math.random() - .7) * 340, l: .9 }); q('#gn').textContent = RACE ? (top ? 'Your best today' : 'Race of the day') : top ? (FLY_MEDALS.filter(m => best >= m[0]).length > had ? `${won[2]} medal` : 'New best') : FLY_WORLDS[kind]; q('#gm').textContent = top ? `${score}. Tap to go again` : `${score} this time, ${best} best. Tap to go again`; q('#gc').hidden = false; setTimeout(() => { if (mode === 'over') picks(true); }, 450); }
  const BIT = { firefly: '#FFE98A', plane: '#FFFFFF', sub: '#BDF6F2' }[kind];
  function step(dt) {
    t += dt; flap -= dt; shake -= dt; if (RACE && mode === 'play') { if (ticks % EACH === 0 && path.length < 4000) path.push(Math.round(y)); ticks++; }
    const run = mode !== 'over', wind = winds.find(w => w.X < 110 && w.X + w.w > 110); gust += ((kind === 'plane' && wind ? .3 : 0) - gust) * Math.min(1, dt * 3); const sp = run ? (148 + Math.min(60, score * 1.500) + Math.max(0, Math.min(34, (score - 40) * .3))) * (1 + gust) : 0;
    dist += sp * dt;
    if (mode === 'demo') { const n = gates.find(g => g.X + GW > 88); if (y > n.y + 24 && v > -60) { v = -395; flap = .16; } }
    v = Math.min(620, v + (1350 + (kind === 'sub' && wind && run ? wind.dir * 380 : 0)) * dt); y += v * dt;
    if (mode === 'over') y = Math.min(y, H - 55);
    for (const g of gates) {
      g.X -= sp * dt; if (g.drift) g.y = g.y0 + Math.sin(t * 1.5 + g.y0) * g.drift; if (g.wave) g.g = g.g0 + Math.sin(t * 1.9 + g.y0) * g.wave;
      if (mode === 'play' && g.X < 125 && g.X + GW > 95) g.close = Math.min(g.close, y - 11 - (g.y - g.g / 2), g.y + g.g / 2 - y - 11);
      if (!g.done && g.X + GW < 100) { g.done = true; if (mode === 'play') { score++; save.tally++; app.sfx('point'); q('#gs').textContent = score; if (g.close > 0 && g.close < 15) { near++; pop = { s: 'Close!', t: .8 }; } if (g.no === mark) { pop = { s: 'New best', t: 1.4 }; app.sfx('win'); } goals(); } }
      if (mode === 'play' && 110 + 15 > g.X && 110 - 15 < g.X + GW && (y - 11 < g.y - g.g / 2 || y + 11 > g.y + g.g / 2)) crash();
    }
    if (gates[0].X < -110) { gates.shift(); add(gates[gates.length - 1].X + 236); }
    if (mode === 'play' && (y > H - 30 || y < -40)) { crash(); if (mode === 'play') { v = y < 0 ? 60 : -520; y = Math.max(-38, Math.min(H - 32, y)); } }
    safe -= dt; if (pop && (pop.t -= dt) <= 0) pop = null; for (const w of winds) w.X -= sp * dt; winds = winds.filter(w => w.X + w.w > -60);
    for (const o of orbs) { o.X -= sp * dt; if (mode === 'play' && Math.hypot(o.X - 110, o.y - y) < 31) { o.got = true; got++; q('#gx').textContent = got; app.sfx('gem'); if (got % 5 === 0 && !bubble) { bubble = true; blown++; app.sfx('win'); if (blown === 1) pop = { s: 'A bubble! It saves you once', t: 1.8 }; } goals(); for (let i = 0; i < 7; i++) bits.push({ x: o.X, y: o.y, vx: (Math.random() - .5) * 170, vy: (Math.random() - .5) * 170, l: .45 }); } }
    orbs = orbs.filter(o => !o.got && o.X > -40);
    bits = bits.filter(b => (b.l -= dt) > 0); bits.forEach(b => { b.x += b.vx * dt; b.y += b.vy * dt; });
  }
  function draw() {
    x.setTransform(Q, 0, 0, Q, 0, 0); x.drawImage(sky, 0, 0, W, H);
    if (shake > 0) x.translate(Math.sin(t * 90) * 5 * shake, Math.cos(t * 70) * 5 * shake);
    for (const [s, k] of strips) { const o = -(dist * k % LW); x.drawImage(s, o, s.top, LW, s.h); if (o + LW < W) x.drawImage(s, o + LW, s.top, LW, s.h); }
    if (kind === 'sub') for (const w of winds) if (w.X < W + 20) { // bubbles that rise, or silt that sinks
      const c = w.dir < 0 ? '190,255,245,' : '4,14,40,', a = x.createLinearGradient(w.X, 0, w.X + w.w, 0); [[0, 0], [.25, 1], [.75, 1], [1, 0]].forEach(([p, k]) => a.addColorStop(p, `rgba(${c}${k * (w.dir < 0 ? .13 : .3)})`)); x.fillStyle = a; x.fillRect(w.X, 0, w.w, H);
      for (let i = 0; i < 26; i++) { const f = (i * .618) % 1, s = 90 + (i * 37 % 60), yy = (((w.dir * t * s + i * .414 * (H + 40)) % (H + 40)) + H + 40) % (H + 40) - 20, X = w.X + 14 + f * (w.w - 28) + Math.sin(t * 2 + i) * 4; if (w.dir < 0) { x.strokeStyle = 'rgba(214,255,250,.6)'; x.lineWidth = 1.4; x.beginPath(); x.arc(X, yy, 3 + i % 4, 0, TAU); x.stroke(); } else { x.fillStyle = 'rgba(255,214,150,.42)'; x.fillRect(X, yy - 13, 2, 22); } } }
    if (kind === 'plane' && gust > .02) { x.strokeStyle = '#fff'; x.lineCap = 'round'; for (let i = 0; i < 16; i++) { const s = 620 + i * 53 % 300, X = W + 160 - (t * s + i * 211) % (W + 320), yy = 70 + (i * 173) % (H - 150); x.globalAlpha = gust * 1.7; x.lineWidth = 1.4 + i % 3 * .6; x.beginPath(); x.moveTo(X, yy); x.lineTo(X + 70 + i % 4 * 18, yy); x.stroke(); } x.globalAlpha = 1; }
    for (const g of gates) { if (g.X > W + 20) continue; if (g.no === mark && mode !== 'demo') { x.strokeStyle = '#FFE27A'; x.lineWidth = 3; x.lineCap = 'butt'; x.setLineDash([7, 7]); x.beginPath(); x.moveTo(g.X + GW / 2, g.y - g.g / 2); x.lineTo(g.X + GW / 2, g.y + g.g / 2); x.stroke(); x.setLineDash([]); } if (kind === 'firefly') { x.drawImage(halo, g.X - 45, g.y - g.g / 2 - 100, 156, 130); x.drawImage(halo, g.X - 45, g.y + g.g / 2 - 30, 156, 130); } x.drawImage(G[0], g.X - 14, g.y - g.g / 2 - TH, GW + 28, TH); x.drawImage(G[1], g.X - 14, g.y + g.g / 2, GW + 28, TH); }
    for (const o of orbs) if (o.X < W + 30) { const k = 1 + Math.sin(t * 4 + o.y) * .07; x.drawImage(orb, o.X - 24 * k, o.y - 24 * k, 48 * k, 48 * k); }
    for (const b of bits) { x.globalAlpha = Math.min(1, b.l * 2); x.fillStyle = BIT; x.beginPath(); x.arc(b.x, b.y, 2.600, 0, TAU); x.fill(); } x.globalAlpha = 1;
    const names = []; if (RACE && mode !== 'demo') for (const g of ghosts) { // the best tries of today, flying beside you
      const at = ticks / EACH, i = at | 0, over = at - (g.path.length - 1); if (over > 22 || !g.path.length) continue; const a = g.path[Math.min(i, g.path.length - 1)], b = g.path[Math.min(i + 1, g.path.length - 1)], yy = a + (b - a) * (at - i) + (over > 0 ? over * over * .9 : 0);
      x.globalAlpha = .38 * (over > 0 ? 1 - over / 22 : 1); hero(t, yy, over > 0 ? 1.1 : Math.max(-.45, Math.min(1.1, (b - a) / 40)), 0); names.push({ y: yy + 5, a: x.globalAlpha * 2.2, c: RACE_TINT[g.c % 6], s: g.name || 'Your best' }); x.globalAlpha = 1;
    }
    if (names.length) { // side by side ghosts, but never names on top of each other
      names.sort((a, b) => a.y - b.y); for (let i = 1; i < names.length; i++) names[i].y = Math.max(names[i].y, names[i - 1].y + 16); x.font = '500 13px Jost'; x.textAlign = 'right'; for (const n of names) { x.globalAlpha = n.a; x.fillStyle = n.c; x.fillText(n.s, 74, n.y); } x.textAlign = 'left'; x.globalAlpha = 1;
    }
    if (safe > 0) x.globalAlpha = .45 + .35 * Math.sin(t * 26);
    hero(t, y, Math.max(-.45, Math.min(1.100, v / 620)), flap); x.globalAlpha = 1;
    if (pop) { x.save(); x.globalAlpha = Math.min(1, pop.t * 2.5); x.fillStyle = '#fff'; x.shadowColor = 'rgba(4,9,26,.9)'; x.shadowBlur = 10; x.font = '500 21px Jost'; x.fillText(pop.s, 74, Math.max(150, y - 48)); x.restore(); }
    if (bubble) { x.strokeStyle = 'rgba(214,246,242,.8)'; x.lineWidth = 2; x.fillStyle = 'rgba(190,250,245,.16)'; x.beginPath(); x.arc(110, y, 36, 0, TAU); x.fill(); x.stroke(); x.strokeStyle = 'rgba(255,255,255,.85)'; x.lineWidth = 3; x.lineCap = 'round'; x.beginPath(); x.arc(110, y, 29, 3.6, 4.4); x.stroke(); }
  }
  reset(); for (let i = 0; i < 90; i++) step(1 / 60);
  const still = matchMedia('(prefers-reduced-motion:reduce)').matches;
  let raf, last = 0;
  const loop = now => { raf = 0; const dt = Math.min(.033, (now - (last || now)) / 1000); last = now; if (paused || (still && mode === 'demo')) return; raf = requestAnimationFrame(loop); ease = Math.min(1, ease + dt * .75); if (!RACE) step(dt * ease); else for (late += dt * ease; late >= RACE_STEP; late -= RACE_STEP) step(RACE_STEP); draw(); }; // rests while nothing moves, and after a pause starts slowly, so you can find your place
  const run = () => { if (!raf) { last = 0; raf = requestAnimationFrame(loop); } };
  q('#gm').textContent = RACE ? `${FLY_WORLDS[kind]}. Tap to fly` : best ? `Tap to fly. Best ${best}` : 'Tap to fly';
  medals(); goalText(); draw(); run();
  el.onpointerdown = e => { if (!e.target.closest('button')) { e.preventDefault(); jump(); } };
  el.onclick = e => { const r = e.target.closest('[data-race]'); if (r) return app.race(r.dataset.race); const w = e.target.closest('[data-w]')?.dataset.w; if (w && w !== kind) { save.world = w; app.save(); app.sfx('tap'); app.redraw(); } if (e.target.closest('[data-a=home]') && !pause()) app.home(); }; // the arrow stops a flight first, like Android's back
  const pause = () => { if (mode !== 'play' || paused) return false; paused = true; if (score > best && !RACE) { save.best[kind] = score; app.save(); } goalText(); q('#gn').textContent = 'Paused'; q('#gm').textContent = 'Tap to go on'; q('#gc').hidden = false; return true; };
  const key = e => { if (e.code === 'Space' && !e.target.closest('button,textarea')) { e.preventDefault(); jump(); } }; addEventListener('keydown', key);
  return { pause, state: () => ({ mode, paused, y, score, gates, orbs, got, bubble, near, winds, gust, mark, race: RACE, path, ghosts: ghosts.length }), stop() { if (mode === 'play') count(); mode = 'left'; cancelAnimationFrame(raf); removeEventListener('keydown', key); el.onpointerdown = el.onclick = null; }, advance(n, unseen) { for (let i = 0; i < n; i++) if (RACE) { step(RACE_STEP); step(RACE_STEP); } else step(1 / 60); if (!unseen) draw(); } };
}
