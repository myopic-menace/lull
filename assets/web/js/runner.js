// Three-lane endless runner over city rooftops, in 3D (three.js), as a fox or a robot. The screen is 412 wide and app.h tall.
const RUNNERS = { fox: 'Fox', robot: 'Robot' };
// One goal at a time. After the last, the same ones come back larger.
const RUN_GOALS = [['gems', 15], ['metres', 200], ['jumps', 10], ['gems', 40], ['slides', 8], ['metres', 500], ['gaps', 3], ['powers', 2], ['gems', 80], ['metres', 1000], ['jumps', 30], ['gaps', 8], ['slides', 25], ['gems', 150], ['metres', 1800], ['powers', 6], ['roofs', 3], ['roofs', 8]];
const runGoal = i => { const [k, n] = RUN_GOALS[i % RUN_GOALS.length]; return [k, Math.round(n * (1 + ((i / RUN_GOALS.length) | 0) * .5))]; };
const goalWords = i => runSay(...runGoal(i));
const runSay = (k, n) => ({ gems: `Pick up ${n} gems in one run`, metres: `Run ${n.toLocaleString()} meters`, jumps: `Jump ${n} times in one run`, slides: `Slide ${n} times in one run`, gaps: `Clear ${n} gaps in one run`, powers: `Pick up ${n} magnets or shields in one run`, roofs: `Run along ${n} raised roofs in one run` })[k];
let runGL; // one WebGL context, kept between visits
function runnerView(el, app) {
  const save = app.data.run, H = app.h, RACE = app.racing, rivals = RACE ? app.rivals('run') : [], NAME = RACE ? 'Race of the day' : 'Rooftop Dash'; // RACE: the day of the race, or 0
  el.innerHTML = `<div class="gtop"><button data-a="home" aria-label="All games"><svg class="i" viewBox="0 0 24 24"><path d="M15 5l-7 7 7 7"/></svg></button><b id="gs">0 m</b><span class="coin" id="gn">0</span></div><div class="pow" id="pw"></div>
    <div class="gcard glass low" id="gc"><p class="h2" id="gt">${NAME}</p><p id="gm"></p><p class="goal" id="go"></p><div class="row2"><div class="race" id="gr"><button class="pill plain" data-race="${RACE ? '' : 1}">${RACE ? 'Run freely' : 'Race of the day'}</button></div><button class="pill plain" data-how="run">How to play</button></div><div class="pick" id="gp">${Object.keys(RUNNERS).map(k => `<button data-h="${k}" aria-label="${RUNNERS[k]}" aria-pressed="${k === save.hero}">${scene('run', { hero: k })}</button>`).join('')}</div></div>`;
  const q = s => el.querySelector(s), T = THREE;
  try { runGL = runGL || new T.WebGLRenderer({ antialias: true, powerPreference: 'high-performance' }); }
  catch (e) { q('#gm').textContent = 'This phone can’t draw 3D right now. Close Lull and open it again.'; el.onclick = e => { if (e.target.closest('[data-a=home]')) app.home(); }; return { stop() {} }; }
  const gl = runGL; gl.domElement.className = 'full'; el.prepend(gl.domElement);
  gl.setPixelRatio(Math.min(2, app.k * (devicePixelRatio || 1))); gl.setSize(412, H, false);
  const L = { sky: ['#0A0D2C', '#2E2468', '#8A3F8F'], fog: 0x3A2870, sun: 0xBFC4FF, amb: 0x7A6FE0, gnd: 0x3B2A66, far: '#231C55' };
  const world = new T.Scene(), cam = new T.PerspectiveCamera(62, 412 / H, .1, 160);
  world.fog = new T.Fog(new T.Color(L.fog).convertSRGBToLinear(), 28, 92);
  world.background = (() => { const c = document.createElement('canvas'); c.width = 412; c.height = 915; const g = c.getContext('2d'), a = g.createLinearGradient(0, 0, 0, 470); L.sky.forEach((s, i) => a.addColorStop(i / 2, s)); g.fillStyle = a; g.fillRect(0, 0, 412, 915);
    const r = Solitaire.random(9); for (let i = 0; i < 110; i++) { g.globalAlpha = r() * .8; g.fillStyle = '#fff'; g.fillRect(r() * 412, r() * 260, 1.600, 1.600); } g.globalAlpha = 1;
    const m = [312, 150, 36, '#F1EDFF']; const h = g.createRadialGradient(m[0], m[1], m[2] * .8, m[0], m[1], m[2] * 3); h.addColorStop(0, 'rgba(255,240,220,.4)'); h.addColorStop(1, 'rgba(255,240,220,0)'); g.fillStyle = h; g.fillRect(0, 0, 412, 600); g.fillStyle = m[3]; g.beginPath(); g.arc(m[0], m[1], m[2], 0, 7); g.fill();
    g.fillStyle = L.far; g.beginPath(); g.moveTo(0, 500); for (let i = 0; i <= 412; i += 6) g.lineTo(i, 400 - (Math.sin(Math.floor(i / 26) * 12.9) * .5 + .5) * 90); g.lineTo(412, 500); g.fill();
    const t = new T.CanvasTexture(c); t.encoding = T.sRGBEncoding; return t; })();
  gl.outputEncoding = T.sRGBEncoding;
  world.add(new T.HemisphereLight(L.amb, L.gnd, 1.250)); const sun = new T.DirectionalLight(L.sun, 1.150); sun.position.set(-6, 10, 5); world.add(sun);
  // the ground curves away: every material gets the same bend
  const bend = m => { m.onBeforeCompile = s => { s.vertexShader = s.vertexShader.replace('#include <project_vertex>', '#include <project_vertex>\nmvPosition.y -= mvPosition.z * mvPosition.z * .0024; gl_Position = projectionMatrix * mvPosition;'); }; return m; };
  const lin = c => new T.Color(c).convertSRGBToLinear(), mats = {}, M = (c, e) => mats[c + (e || '')] = mats[c + (e || '')] || bend(new T.MeshPhongMaterial({ color: lin(c), flatShading: true, specular: 0, emissive: lin(e ? c : 0), emissiveIntensity: e || 0 }));
  const geo = {}, B = (w, h, d) => geo['b' + [w, h, d]] = geo['b' + [w, h, d]] || new T.BoxGeometry(w, h, d), C = (a, b, h, n) => geo['c' + [a, b, h, n]] = geo['c' + [a, b, h, n]] || new T.CylinderGeometry(a, b, h, n || 8);
  const put = (g, ge, m, X, y, z, rx, ry, rz) => { const o = new T.Mesh(ge, m); o.position.set(X, y, z); o.rotation.set(rx || 0, ry || 0, rz || 0); g.add(o); return o; };
  // The still pieces of a thing are joined into one mesh, with each piece's colour and glow kept in its corners: the phone gets a few dozen things to draw a frame, not hundreds.
  const joined = bend(new T.MeshPhongMaterial({ vertexColors: true, flatShading: true, specular: 0 })), bent = joined.onBeforeCompile;
  joined.onBeforeCompile = s => { bent(s); s.vertexShader = s.vertexShader.replace('void main() {', 'attribute float glow; varying float vGlow;\nvoid main() { vGlow = glow;'); s.fragmentShader = s.fragmentShader.replace('void main() {', 'varying float vGlow;\nvoid main() {').replace('#include <emissivemap_fragment>', 'totalEmissiveRadiance += vColor * vGlow;'); };
  let joins = 0;
  const join = (g, name) => { // name: things of the same name look the same and share one shape
    const l = g.children.filter(o => o.isMesh), key = 'j' + (name || joins++); g.remove(...l);
    if (!geo[key]) {
      const at = [], col = [], glow = [], idx = [], v = new T.Vector3();
      for (const o of l) { const p = o.geometry.attributes.position, n = at.length / 3, { color: c, emissiveIntensity: e } = o.material; o.updateMatrix(); for (let i = 0; i < p.count; i++) { v.fromBufferAttribute(p, i).applyMatrix4(o.matrix); at.push(v.x, v.y, v.z); col.push(c.r, c.g, c.b); glow.push(e); } for (const i of o.geometry.index.array) idx.push(n + i); }
      const a = geo[key] = new T.BufferGeometry(); a.setAttribute('position', new T.Float32BufferAttribute(at, 3)); a.setAttribute('color', new T.Float32BufferAttribute(col, 3)); a.setAttribute('glow', new T.Float32BufferAttribute(glow, 1)); a.setIndex(idx);
    }
    g.add(new T.Mesh(geo[key], joined)); return g;
  };
  const LANE = 1.700, LEN = 14, N = 8, r = Solitaire.random(4);
  const TALL = 1.6, FAR = 15, RAMP = 3.4; // a raised roof: how high, how long, and the ramp in front of it
  const HOLE = 3.6; // how wide a gap between two roofs is
  function chunk(i) {
    const g = new T.Group(), full = g.full = new T.Group(), split = g.split = new T.Group(); g.add(full, split); split.visible = false;
    put(full, B(5.800, .6, LEN), M(0x4A4480), 0, -.3, 0); for (let z = -6; z <= 6; z += 3) put(full, B(5.700, .06, .12), M(0x6A63A8), 0, .02, z); for (const k of [-.5, .5]) for (let z = -5; z < 7; z += 3.500) put(full, B(.08, .05, 1.500), M(0xBAF8F0, .7), k * LANE, .03, z);
    for (const s of [-1, 1]) { put(full, B(.35, .5, LEN), M(0x35306A), s * 3.050, .25, 0); put(full, B(.12, .1, LEN), M(s > 0 ? 0xE48BE0 : 0x8FA6FF, .9), s * 3.050, .54, 0); }
    const part = (LEN - HOLE) / 2; for (const e of [-1, 1]) { const at = e * (HOLE + part) / 2; put(split, B(5.800, 5, part), M(0x4A4480), 0, -2.5, at); put(split, B(5.900, .14, .28), M(0xFFD98A, .9), 0, .03, e * (HOLE / 2 + .14)); for (const k of [-.5, .5]) put(split, B(.08, .05, 1.500), M(0xBAF8F0, .7), k * LANE, .03, at); for (const s of [-1, 1]) { put(split, B(.35, .5, part), M(0x35306A), s * 3.050, .25, at); put(split, B(.12, .1, part), M(s > 0 ? 0xE48BE0 : 0x8FA6FF, .9), s * 3.050, .54, at); } }
    put(split, B(9, .2, HOLE + 2), M(0x0B0922), 0, -5, 0);
    for (const s of [-1, 1]) { const h = 5 + r() * 9; put(g, B(4, h, 8), M(0x2C2760), s * 7.200, h / 2 - 3, 0); for (let a = 0; a < h - 3; a += 1.300) for (let b = -3; b <= 3; b += 1.500) if (r() < .5) put(g, B(.06, .7, .7), M([0xFFD98A, 0xFFB08A, 0xA8D8FF][(r() * 3) | 0], .85), s * 5.180, a - 1, b); if ((i + (s > 0)) % 3 === 0) { put(g, B(.14, 2.600, 1.700), M(s > 0 ? 0xFF7FB5 : 0x7FE8E0, .9), s * 4.900, 3.100, 2); } if ((i + (s > 0)) % 3 === 1) { for (const [a, b] of [[-.4, -.4], [.4, -.4], [-.4, .4], [.4, .4]]) put(g, C(.05, .05, 1.200, 5), M(0x1E1A48), s * 4.100 + a, .7, b - 4); put(g, C(.75, .75, 1.300, 10), M(0x7A5A78), s * 4.100, 1.900, -4); put(g, C(0, .85, .6, 10), M(0x513F68), s * 4.100, 2.850, -4); } }
    join(full, 'full'); join(split, 'split'); return join(g);
  }
  const chunks = [...Array(N)].map((_, i) => { const g = chunk(i); g.position.z = 6 - i * LEN; world.add(g); return g; });
  // things on the path: low (jump), high (slide), wall (go round), coin
  const K = [0xFF8A5C, 0x6C7BD9, 0x9FF5EA];
  const make = {
    low() { const g = new T.Group(); put(g, B(1.450, .28, .3), M(K[0]), 0, .66, 0); put(g, B(1.450, .16, .22), M(0xFFF1DC), 0, .4, 0); for (const s of [-1, 1]) put(g, B(.16, .85, .34), M(K[1]), s * .62, .42, 0); return g; },
    high() { const g = new T.Group(); for (const s of [-1, 1]) put(g, B(.2, 2.700, .3), M(K[1]), s * .78, 1.350, 0); put(g, B(1.750, 1.250, .42), M(K[0]), 0, 2.050, 0); put(g, B(1.500, .14, .46), M(0xFFF1DC), 0, 1.600, 0); return g; },
    wall() { const g = new T.Group(); put(g, B(1.450, 2.200, 1.300), M(K[1]), 0, 1.100, 0); put(g, B(1.550, .25, 1.400), M(K[0]), 0, 2.250, 0); put(g, B(1, .8, .06), M(K[0]), 0, 1.200, .66, 0, 0, Math.PI / 4); return g; },
    roof() { const g = new T.Group(); put(g, B(1.560, TALL, FAR), M(0x5A54A6), 0, TALL / 2, -FAR / 2); for (let i = 0; i < 5; i++) put(g, B(1.560, .05, .14), M(0x8A84D0), 0, TALL + .02, -1.500 - i * 3); for (const s of [-1, 1]) { put(g, B(.08, .1, FAR), M(0xFFD98A, .9), s * .76, TALL + .03, -FAR / 2); for (let i = 0; i < 4; i++) put(g, B(.04, .5, .9), M(0xFFB08A, .8), s * .79, .85, -2.400 - i * 3.400); }
      const l = Math.hypot(RAMP, TALL), a = Math.atan2(TALL, RAMP); put(g, B(1.500, .12, l), M(0xFF8A5C), 0, TALL / 2 - .05, RAMP / 2, a); for (let i = 1; i < 4; i++) put(g, B(1.500, .06, .16), M(0xFFF1DC), 0, TALL * i / 4 + .05, RAMP * (1 - i / 4), a); return g; },
    coin() { const g = new T.Group(), c = put(g, geo.coin = geo.coin || new T.OctahedronGeometry(.27), M(K[2], .55), 0, .85, 0); g.spin = c; return g; },
    magnet() { const g = new T.Group(), c = g.spin = new T.Group(); c.position.y = 1; for (const s of [-1, 1]) { put(c, B(.2, .42, .2), M(0xE4475E, .35), s * .24, .06, 0); put(c, B(.2, .18, .2), M(0xF4F6FA, .5), s * .24, .36, 0); } put(c, B(.68, .2, .2), M(0xE4475E, .35), 0, -.22, 0); g.add(c); return g; },
    shield() { const g = new T.Group(), c = g.spin = new T.Group(); c.position.y = 1; put(c, C(.42, .42, .1, 6), M(0x4F8FE0, .4), 0, 0, 0, Math.PI / 2); put(c, C(.27, .27, .14, 6), M(0xBAF8F0, .7), 0, 0, 0, Math.PI / 2); g.add(c); return g; }
  };
  // One of the cats sits on the wall now and then and watches you go by.
  const WHO = CATS.LOOK[CATS.any()], cn = c => parseInt(c.slice(1), 16);
  make.cat = () => { const g = new T.Group(), c = cn(WHO.c), d = cn(WHO.d), E = cn(WHO.e), chest = WHO.w ? cn(WHO.w) : WHO.s ? cn(WHO.s) : c; put(g, B(.34, .44, .4), M(c, .25), 0, .22, 0); put(g, B(.2, .28, .04), M(chest, .25), 0, .22, .21); put(g, B(.44, .34, .32), M(c, .25), 0, .58, .06); put(g, B(.2, .14, .04), M(WHO.name === 'Magnus' ? d : chest, .25), 0, .5, .23);
    for (const s of [-1, 1]) { put(g, C(0, .11, .2, 4), M(WHO.name === 'Magnus' ? d : c, .25), s * .14, .84, .06, 0, Math.PI / 4); put(g, B(.09, .1, .04), M(E, .9), s * .11, .62, .23); put(g, B(.11, .09, .14), M(WHO.w ? chest : d, .25), s * .1, .04, .24); } put(g, B(.09, .09, .4), M(d, .25), .2, .06, -.26, 0, -.5); g.scale.setScalar(1.250); return g; };
  const pool = { low: [], high: [], wall: [], coin: [], magnet: [], shield: [], roof: [], cat: [] }; let things = [];
  const build = k => { const g = make[k](); if (k === 'magnet' || k === 'shield') join(g.spin, k); else if (k !== 'coin') join(g, k); world.add(g); return g; };
  const spawn = (k, lane, z, y) => { const o = pool[k].pop() || build(k); o.visible = true; o.position.set(lane * LANE, y || 0, z); things.push({ k, lane, o }); };
  const drop = a => { a.o.visible = false; pool[a.k].push(a.o); };
  // the runner, facing away
  const me = new T.Group(), body = new T.Group(); me.add(body); world.add(me);
  const leg = [], arm = []; let tail;
  { const F = { fox: [0xF0803C, 0xFFF0DC, 0x5A2E2A], robot: [0xDDE4F2, 0x7FE8E0, 0x55608A] }[save.hero];
    const limb = (X, y, w, h, c) => { const g = new T.Group(); g.position.set(X, y, 0); put(g, B(w, h, w), M(c), 0, -h / 2, 0); put(g, B(w * 1.150, .1, w * 1.500), M(F[2]), 0, -h, -.04); body.add(g); return g; };
    put(body, B(.56, .62, .36), M(F[0]), 0, .92, 0);
    leg.push(limb(-.15, .62, .19, .56, F[0]), limb(.15, .62, .19, .56, F[0])); arm.push(limb(-.36, 1.170, .14, .46, F[0]), limb(.36, 1.170, .14, .46, F[0]));
    if (save.hero === 'fox') { put(body, B(.54, .46, .46), M(F[0]), 0, 1.480, 0); put(body, B(.3, .2, .24), M(F[1]), 0, 1.390, -.3); for (const s of [-1, 1]) { put(body, C(0, .13, .3, 4), M(F[0]), s * .18, 1.840, 0, 0, Math.PI / 4); put(body, C(0, .07, .16, 4), M(F[2]), s * .18, 1.900, .02, 0, Math.PI / 4); } tail = new T.Group(); tail.position.set(0, .8, .18); put(tail, B(.24, .24, .5), M(F[0]), 0, .1, .25, -.4); put(tail, B(.3, .3, .3), M(F[0]), 0, .3, .52, -.6); put(tail, C(0, .19, .34, 5), M(F[1]), 0, .48, .74, .9); body.add(tail); put(body, B(.6, .14, .4), M(0x5FD0C5), 0, 1.200, 0); put(body, B(.16, .36, .06), M(0x5FD0C5), .16, 1.060, .22, .3); }
    if (save.hero === 'robot') { put(body, B(.6, .44, .46), M(F[0]), 0, 1.480, 0); put(body, B(.44, .2, .04), M(F[1], .8), 0, 1.500, .24); put(body, C(.025, .025, .28, 5), M(F[2]), 0, 1.830, 0); put(body, geo.ball = geo.ball || new T.SphereGeometry(.08, 8, 6), M(0xFF8FB0, .8), 0, 2, 0); put(body, C(.14, .14, .06, 12), M(F[1], .8), 0, .95, .2, Math.PI / 2); for (const s of [-1, 1]) put(body, C(.09, .09, .08, 8), M(F[2]), s * .33, 1.480, 0, 0, 0, Math.PI / 2); }
  }
  [body, tail, ...leg, ...arm].forEach(g => g && join(g));
  const blob = new T.Mesh(new T.CircleGeometry(.5, 20), bend(new T.MeshBasicMaterial({ color: 0x0A0820, transparent: true, opacity: .34, depthWrite: false }))); blob.rotation.x = -Math.PI / 2; blob.position.y = .09; world.add(blob);
  const dome = new T.Mesh(new T.IcosahedronGeometry(1.15, 1), new T.MeshBasicMaterial({ color: 0x9FF5EA, transparent: true, opacity: .2, depthWrite: false })); dome.position.y = 1; dome.visible = false; me.add(dome);
  // Where your best run ended: a band of gold across the roofs.
  const line = new T.Group(); put(line, B(5.700, .05, .34), M(0xFFE27A, .9), 0, .05, 0); for (const s of [-1, 1]) { put(line, B(.1, 2.600, .1), M(0xFFE27A, .9), s * 2.950, 1.300, 0); put(line, B(.7, .42, .05), M(0xFFE27A, .9), s * 2.600, 2.350, 0); } join(line).visible = false; world.add(line);
  let mode = 'demo', lane = 0, px = 0, y = 0, vy = 0, slide = 0, sp = 13, dist = 0, coins = 0, next = 0, t = 0, dead = 0, best = RACE ? raceMine(save, RACE).best : save.best || 0, paused = false, hit = 0, pull = 0, guarded = false, safe = 0, gift = 0, rush = 0, climb = 0, purr = 0, floor = 0, came = 0, shown = '', mark = null, fallen = false, lift = 1, ease = 1, early = 0, R; // early: a jump asked for just before landing
  // The best tries of today run a step ahead of you, see-through. path: where you were, every twelve steps, as lane place and height.
  const EACH = 12, LEAD = 1.5; let rand = Math.random, ticks = 0, path = [], late = 0, touch = 0, ghosts = []; const mist = [];
  function haunt() {
    ghosts.forEach(g => world.remove(g.o)); const m = raceMine(save, RACE), l = [...rivals.map((r, i) => ({ path: r.path, c: i + 1 })), ...(m.best ? [{ path: m.path, c: 0 }] : [])].slice(0, 4);
    ghosts = l.map(g => { const mat = mist[g.c] = mist[g.c] || bend(new T.MeshBasicMaterial({ color: lin(RACE_TINT[g.c % 6]), transparent: true, opacity: .3, depthWrite: false })), o = body.clone(); o.traverse(x => { if (x.isMesh) x.material = mat; }); world.add(o); return { ...g, o }; });
  }
  function drift() { // moves the ghosts
    for (const g of ghosts) { const at = (ticks + LEAD / sp / RACE_STEP) / EACH, i = (at | 0) * 2, on = mode === 'play' && i + 3 < g.path.length; g.o.visible = on; if (!on) continue; const f = at % 1, X = (g.path[i] + (g.path[i + 2] - g.path[i]) * f) / 20, Y = (g.path[i + 1] + (g.path[i + 3] - g.path[i + 1]) * f) / 20; g.o.position.set(X, Y + Math.abs(Math.cos(dist * 1.5)) * .08, -LEAD); g.o.rotation.z = (g.path[i] - g.path[i + 2]) * .02; }
  }
  function reset() { if (RACE && mode === 'play') { rand = Solitaire.random(RACE * 16 + 10); ticks = late = 0; path = []; chunks.forEach((c, i) => { c.position.z = 6 - i * LEN; }); haunt(); }
    things.forEach(drop); things = []; lane = 0; px = 0; y = vy = slide = 0; sp = 13; dist = 0; coins = 0; pull = safe = early = 0; ease = 1; fallen = false; guarded = false; gift = 160; rush = 600; climb = 380 + rand() * 160; purr = 70 + rand() * 90; floor = came = 0; R = { jumps: 0, slides: 0, gaps: 0, powers: 0, roofs: 0 }; mark = null; line.visible = line.done = false; q('#gs').classList.remove('best'); if (mode === 'play' && best > 60) mark = best; chunks.forEach(c => hole(c, false)); next = -26; while (next > -90) row(); }
  const hole = (c, on) => { c.full.visible = !on; c.split.visible = on; c.done = false; };
  // A roof that comes round again far ahead can be a broken one, when nothing stands on it yet.
  function recycle(c) {
    c.position.z -= N * LEN; const z = c.position.z, i = chunks.indexOf(c), before = chunks[(i + N - 1) % N];
    const on = dist > 250 && !before.split.visible && rand() < .3 && !things.some(a => a.o.position.z - (a.k === 'roof' ? FAR : 0) < z + 7 + sp * .4 && a.o.position.z + (a.k === 'roof' ? RAMP : 0) > z - 7 - sp * .4); hole(c, on);
    if (on) { const l = ((rand() * 3) | 0) - 1; for (let i = -2; i <= 2; i++) spawn('coin', l, z + i * 1.5, 1.35 - i * i * .22); }
  }
  function row() { // always leaves one lane open or jumpable
    const gapAt = chunks.find(c => c.split.visible && Math.abs(c.position.z - next) < 6 + sp * .55); if (gapAt) { next = gapAt.position.z - 6 - sp * .55 - .1; return; } // room to land
    if (dist - next > purr) { purr = dist - next + 260 + rand() * 300; spawn('cat', (rand() < .5 ? -1 : 1) * 3.050 / LANE, next, .58); }
    if (dist - next > rush) { // a clear stretch full of gems, now and then
      rush = dist - next + 650 + rand() * 300; const n = 14, turn = rand() * 6; for (let i = 0; i < n; i++) { const l = Math.round(Math.sin(turn + i * .55) * 1.2); for (const k of i % 4 === 2 ? [-1, 0, 1] : [Math.max(-1, Math.min(1, l))]) spawn('coin', k, next - i * 1.7); }
      next -= n * 1.7 + 6 + sp * .4; return;
    }
    if (dist - next > climb) { // a raised roof, with gems on top. The lanes beside it can always be jumped or slid through
      const far = 6 + sp * .4; if (!chunks.some(c => c.split.visible && c.position.z < next + far && c.position.z > next - FAR - RAMP - far)) {
        climb = dist - next + 260 + rand() * 260; const l = ((rand() * 3) | 0) - 1, z = next - RAMP, others = [-1, 0, 1].filter(x => x !== l); spawn('roof', l, z);
        for (let i = 0; i < 9; i++) spawn('coin', l, z - 1.500 - i * 1.500, TALL); if (rand() < .3) spawn(rand() < .5 ? 'magnet' : 'shield', others[0], z - FAR / 2 - 4);
        for (let d = 1; d < FAR; d += 5 + sp * .3) for (const x of others) if (rand() < .5) spawn(rand() < .6 ? 'low' : 'high', x, z - d); next = z - FAR - 5 - sp * .55; return;
      }
    }
    const at = dist - next, free = ((rand() * 3) | 0) - 1, hard = Math.min(.75, .35 + dist / 3000);
    for (let l = -1; l <= 1; l++) {
      if (l === free && at > gift) { gift = at + 220 + rand() * 160; spawn(rand() < .5 ? 'magnet' : 'shield', l, next); }
      else if (l === free) { if (rand() < .45) { const k = rand() < .6 ? 'low' : 'high'; spawn(k, l, next); if (k === 'low') for (let i = -1; i <= 1; i++) spawn('coin', l, next + i * 1.400, i ? .75 : 1.150); } else for (let i = 0; i < 5; i++) spawn('coin', l, next - 3 + i * 1.500); }
      else if (rand() < hard) spawn(['wall', 'wall', 'low', 'high'][(rand() * 4) | 0], l, next);
    }
    next -= 4 + sp * .75 + rand() * 5; // further apart as you speed up, so there is always time
  }
  const act = { left() { lane = Math.max(-1, lane - 1); app.sfx('lane'); }, right() { lane = Math.min(1, lane + 1); app.sfx('lane'); }, up() { if (y < floor + .05) { vy = 8.600; slide = early = 0; R.jumps++; app.sfx('jump'); } else early = .13; }, down() { early = 0; if (slide <= 0) R.slides++; slide = .62; app.sfx('slide'); if (y > floor) vy = -13; } };
  function start() { if (RACE && RACE !== dayNumber()) return app.race(1); // midnight has passed
    mode = 'play'; reset(); q('#gc').hidden = true; q('#gp').hidden = q('#gr').hidden = true; }
  function input(a) { run(); if (paused) { paused = false; ease = .35; q('#gc').hidden = true; } if (mode === 'over') { const busy = t - touch < .35 && t - dead < 2.4; touch = t; if (t - dead > .9 && !busy) start(); return; } if (mode === 'demo') start(); if (mode === 'play') act[a](); }
  // Counts the run and keeps a new best, also when you leave in the middle of one.
  function count() { const m = Math.floor(dist), top = m > best; if (RACE) raceKeep(save, RACE, m, path); if (top) { best = m; if (!RACE) save.best = m; } save.runs++; save.metres += m; save.gems += coins; app.save(); return top; }
    // How high the ground is under a place in the lanes, from the raised roofs.
  const under = X => { let h = 0; for (const a of things) if (a.k === 'roof' && Math.abs(a.lane * LANE - X) < .95) { const z = a.o.position.z; if (z >= 0 && z < FAR) h = TALL; else if (z < 0 && z > -RAMP) h = Math.max(h, TALL * (1 + z / RAMP)); } return h; };
  function crash(fell) { // a shield takes the hit for you
    if (safe > 0 && !fell) return; if (!guarded && safe <= 0) return over();
    guarded = false; if (safe <= 0) { app.sfx('clear'); app.buzz('tap'); hit = .2; } safe = Math.max(safe, 1.4); if (fell) { vy = 9.5; y = .06; }
  }
  function goals() {
    const quick = app.did('run', { gems: coins, metres: Math.floor(dist), ...R }); if (quick) app.say(quick);
    const [k, n] = runGoal(save.goal), have = { gems: coins, metres: dist, ...R }[k]; if (have < n) return;
    save.goal++; app.save(); app.sfx('win'); app.buzz('tap'); app.say('Goal done. Next: ' + goalWords(save.goal));
  }
  function over() { mode = 'over'; dead = touch = t; hit = .35; const m = Math.floor(dist), top = count(); goal(); app.sfx('hit'); app.buzz('hit'); q('#gs').textContent = m.toLocaleString() + ' m'; q('#gn').textContent = coins; q('#gt').textContent = top ? RACE ? 'Your best today' : 'New best' : NAME; q('#gm').textContent = top ? `${m.toLocaleString()} m. Tap to go again` : `${m.toLocaleString()} m this time, ${best.toLocaleString()} m best. Tap to go again`; q('#gc').hidden = false; setTimeout(() => { if (mode === 'over') q('#gp').hidden = q('#gr').hidden = false; }, 500); }
  const goal = () => { q('#go').innerHTML = RACE ? raceTable(save, RACE, rivals, ' m') : 'Goal: ' + goalWords(save.goal) + app.quickLine('run'); };
  function brain() { // plays by itself until you do
    if (chunks.some(c => c.split.visible && c.position.z < -HOLE / 2 && c.position.z > -HOLE / 2 - 2 - sp * .08)) return act.up();
    const beside = things.find(a => a.k === 'roof' && a.o.position.z < 2 && a.o.position.z > -9); if (beside && lane !== beside.lane && Math.abs(lane - beside.lane) === 1 && beside.o.position.z < -RAMP - 1) { lane = beside.lane; return; } // up it goes
    if (floor > 1 && lane === Math.round(px / LANE)) return;
    const near = things.filter(a => ['low', 'high', 'wall'].includes(a.k) && a.o.position.z < 0 && a.o.position.z > -9), z = near.length ? Math.max(...near.map(a => a.o.position.z)) : 0;
    if (!near.length) return; const at = l => near.find(a => a.lane === l && a.o.position.z > z - 2), c = at(lane);
    if (!c) return;
    if (c.k === 'wall') { const o = [0, -1, 1].filter(l => Math.abs(l - lane) === 1 || (lane && l === 0)).sort((a, b) => (at(a) ? 1 : 0) - (at(b) ? 1 : 0)); if (o.length) lane += Math.sign(o[0] - lane); }
    else if (z > -3.600) act[c.k === 'low' ? 'up' : 'down']();
  }
  function step(dt) {
    if (RACE) { if (mode === 'play') { if (ticks % EACH === 0 && path.length < 6000) path.push(Math.round(px * 20), Math.round(y * 20)); ticks++; } drift(); }
    t += dt; hit -= dt; safe -= dt; pull -= mode === 'over' ? 0 : dt;
    if (mode !== 'over') {
      sp = Math.min(27, sp + dt * .16); const dz = sp * dt; dist += dz; next += dz;
      if (mode === 'demo') brain();
      chunks.forEach(c => { c.position.z += dz; if (c.position.z > 6 + LEN) recycle(c); });
      for (const c of chunks) if (c.split.visible) { const z = c.position.z; if (Math.abs(z) < HOLE / 2 - .25 && y < .03) { if (mode === 'play') { fallen = !guarded && safe <= 0; crash(true); } } else if (z > HOLE / 2 && !c.done) { c.done = true; R.gaps++; } }
      for (const a of things) { const o = a.o; o.position.z += dz; const z = o.position.z;
        if (o.spin) o.spin.rotation.y = t * 4;
        if (a.k === 'magnet' || a.k === 'shield') { if (Math.abs(z) < .9 && Math.abs(o.position.x - px) < .9 && y < 1.8) { a.gone = true; R.powers++; if (a.k === 'magnet') pull = 9; else guarded = true; if (mode === 'play') { app.sfx('point'); app.buzz('tap'); } } }
        else if (a.k === 'coin') { if (pull > 0 && z > -11 && z < 1) { const f = Math.min(1, dt * 9); o.position.x += (px - o.position.x) * f; o.position.y += (y + .1 - o.position.y) * f; } if (Math.abs(z) < .8 && Math.abs(o.position.x - px) < .8 && Math.abs(o.position.y - y) < 1) { a.gone = true; coins++; if (mode === 'play') app.sfx('gem'); } }
        else if (a.k !== 'roof' && a.k !== 'cat' && mode === 'play' && z > (a.k === 'wall' ? -.95 : -.35) && z < (a.k === 'wall' ? .8 : .35) && Math.abs(o.position.x - px) < 1.050 && !(a.k === 'low' && y > .55) && !(a.k === 'high' && slide > 0)) crash();
        if (a.k === 'roof') { if (!a.up && floor === TALL && a.lane === lane && z > 1 && z < FAR) { a.up = true; R.roofs++; } if (z > FAR + 4) a.gone = true; } else if (z > 3.200) a.gone = true; }
      things = things.filter(a => !a.gone || (drop(a), false)); if (mode === 'play') goals();
      while (next > -90) row();
    }
    vy -= 25 * dt; if (!(mode === 'over' && fallen)) { y += vy * dt; if (y <= floor || (vy <= 0 && y < floor + .3 && floor > 0 && floor < TALL)) { y = floor; vy = Math.max(0, vy); if (early > 0 && mode === 'play') act.up(); } } slide -= dt; early -= dt;
    const to = lane * LANE, ahead = px + (to - px) * Math.min(1, dt * 13); // the side of a raised roof is a wall: you bounce back into your own lane
    if (mode !== 'over' && Math.max(under(to), under(ahead)) - y > .45 && under(px) - y <= .45) { lane = came; hit = Math.max(hit, .12); if (mode === 'play') app.sfx('slip'); } else if (Math.abs(px - to) < .2) came = lane;
    floor = mode === 'over' ? floor : under(px);
    const ox = px; px += (lane * LANE - px) * Math.min(1, dt * 13);
    const s = Math.sin(dist * 1.500), air = y > floor + .05;
    me.position.set(px, y, 0); body.rotation.z = (ox - px) * 2.200; body.rotation.y = (ox - px) * 2;
    const k = slide > 0 && !air ? 1 : 0; body.rotation.x += ((k ? 1.250 : mode === 'over' ? .9 : -.1) - body.rotation.x) * Math.min(1, dt * 18); body.position.y = k ? .12 : Math.abs(Math.cos(dist * 1.500)) * .08; body.position.z = k ? -.3 : 0;
    leg[0].rotation.x = air ? .9 : s * 1.050; leg[1].rotation.x = air ? -.6 : -s * 1.050; arm[0].rotation.x = air ? -2 : -s * 1.100; arm[1].rotation.x = air ? -2 : s * 1.100; if (tail) tail.rotation.set(.2 + s * .1, s * .3, 0);
    if (mode === 'over' && fallen) { me.position.y = y = Math.max(-6, y - dt * 9); }
    dome.visible = guarded || safe > 0; dome.material.opacity = safe > 0 ? .16 + .14 * Math.sin(t * 24) : .2; dome.rotation.y = t; blob.visible = !chunks.some(c => c.split.visible && Math.abs(c.position.z) < HOLE / 2);
    blob.position.x = px; blob.position.y = floor + .09; blob.scale.setScalar(Math.max(.4, 1 - (y - floor) * .3));
    cam.position.set(px * .55 + (hit > 0 ? Math.sin(t * 80) * hit * .3 : 0), 4 + y * .2, 6.100); cam.lookAt(px * .45, 1.150 + y * .2, -6);
    lift += ((mode === 'play' ? 0 : 1) - lift) * Math.min(1, dt * 5); cam.setViewOffset(412, H, 0, lift * H * .13, 412, H); // while the card is up, the runner stands above it
    if (mark !== null) { const z = dist - mark; line.visible = z > -85 && z < 4; line.position.z = z; if (z > 0 && !line.done) { line.done = true; app.sfx('win'); q('#gs').classList.add('best'); } }
    if (mode !== 'over') { q('#gs').textContent = Math.floor(dist).toLocaleString() + ' m'; q('#gn').textContent = coins; const p = (pull > 0 ? `<span>${ico('magnet')}${Math.ceil(pull)}</span>` : '') + (guarded ? `<span>${ico('shield')}1</span>` : ''); if (p !== shown) q('#pw').innerHTML = shown = p; }
  }
  const draw = () => gl.render(world, cam);
  reset(); for (let i = 0; i < 40; i++) step(1 / 60);
  const still = matchMedia('(prefers-reduced-motion:reduce)').matches; let raf, last = 0;
  const loop = now => { raf = 0; app.guard(0, mode === 'play' && !paused ? innerHeight : 0); const dt = Math.min(.033, (now - (last || now)) / 1000); last = now; if (paused || (still && mode === 'demo') || (mode === 'over' && t - dead > 2.500)) return; raf = requestAnimationFrame(loop); if (window.TEST_STILL) return; ease = Math.min(1, ease + dt * .75); if (!RACE) step(dt * ease); else for (late += dt * ease; late >= RACE_STEP; late -= RACE_STEP) step(RACE_STEP); draw(); }; // after a pause it starts slowly. A run that is over holds still, and rests the phone
  const run = () => { if (!raf) { last = 0; raf = requestAnimationFrame(loop); } };
  q('#gm').textContent = 'Swipe to play. Left, right, up to jump, down to slide' + (best && !RACE ? `. Best ${best.toLocaleString()} m` : '');
  goal(); draw(); run();
  let d = null;
  el.onpointerdown = e => { if (e.target.closest('button')) return; d = [e.clientX, e.clientY]; if (mode === 'over') input('up'); else if (paused) { d = null; paused = false; ease = .35; q('#gc').hidden = true; run(); } };
  el.onpointermove = e => { if (!d) return; const a = e.clientX - d[0], b = e.clientY - d[1]; if (Math.hypot(a, b) < 16) return; d = null; input(Math.abs(a) > Math.abs(b) ? (a < 0 ? 'left' : 'right') : b < 0 ? 'up' : 'down'); };
  el.onpointerup = el.onpointercancel = () => { d = null; };
  el.onclick = e => { const r = e.target.closest('[data-race]'); if (r) return app.race(r.dataset.race); const h = e.target.closest('[data-h]')?.dataset.h; if (h && h !== save.hero) { save.hero = h; app.save(); app.sfx('tap'); app.redraw(); } if (e.target.closest('[data-a=home]') && !pause()) app.home(); }; // the arrow stops a run first, like Android's back
  const pause = () => { if (mode !== 'play' || paused) return false; paused = true; if (!RACE && Math.floor(dist) > best) { save.best = Math.floor(dist); app.save(); } goal(); q('#gt').textContent = 'Paused'; q('#gm').textContent = 'Tap to go on'; q('#gc').hidden = false; return true; };
  const key = e => { const a = { ArrowLeft: 'left', ArrowRight: 'right', ArrowUp: 'up', ArrowDown: 'down' }[e.code]; if (a && !e.target.closest('textarea')) { e.preventDefault(); input(a); } }; addEventListener('keydown', key);
  return { pause, think: brain, state: () => ({ mode, paused, lane, dist, y, things, coins, pull, guarded, floor, gaps: chunks.filter(c => c.split.visible).map(c => c.position.z), R, race: RACE, path, ghosts: ghosts.length }), advance(n, unseen) { for (let i = 0; i < n; i++) if (RACE) { step(RACE_STEP); step(RACE_STEP); } else step(1 / 60); if (!unseen) draw(); }, stop() { if (mode === 'play') count(); mode = 'left'; mist.forEach(m => m.dispose()); dome.geometry.dispose(); dome.material.dispose(); cancelAnimationFrame(raf); removeEventListener('keydown', key); el.onpointerdown = el.onpointermove = el.onpointerup = el.onpointercancel = el.onclick = null; Object.values(geo).forEach(g => g.dispose()); Object.values(mats).forEach(m => m.dispose()); joined.dispose(); world.background.dispose(); } };
}
