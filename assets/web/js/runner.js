// Three-lane endless runner over city rooftops, in 3D (three.js), as a fox or a robot. The screen is 412 wide and app.h tall.
const RUNNERS = { fox: 'Fox', robot: 'Robot' };
let runGL; // one WebGL context, kept between visits
function runnerView(el, app) {
  const save = app.data.run, H = app.h, NAME = 'Rooftop Dash';
  el.innerHTML = `<div class="gtop"><button data-a="home" aria-label="All games"><svg class="i" viewBox="0 0 24 24"><path d="M15 5l-7 7 7 7"/></svg></button><b id="gs">0 m</b><span class="coin" id="gn">0</span></div>
    <div class="gcard glass low" id="gc"><p class="h2" id="gt">${NAME}</p><p id="gm"></p><div class="pick" id="gp">${Object.keys(RUNNERS).map(k => `<button data-h="${k}" aria-label="${RUNNERS[k]}" aria-pressed="${k === save.hero}">${scene('run', { hero: k })}</button>`).join('')}</div></div>`;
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
  const LANE = 1.700, LEN = 14, N = 8, r = Solitaire.random(4);
  function chunk(i) {
    const g = new T.Group();
    put(g, B(5.800, .6, LEN), M(0x4A4480), 0, -.3, 0); for (let z = -6; z <= 6; z += 3) put(g, B(5.700, .06, .12), M(0x6A63A8), 0, .02, z); for (const k of [-.5, .5]) for (let z = -5; z < 7; z += 3.500) put(g, B(.08, .05, 1.500), M(0xBAF8F0, .7), k * LANE, .03, z);
    for (const s of [-1, 1]) { put(g, B(.35, .5, LEN), M(0x35306A), s * 3.050, .25, 0); put(g, B(.12, .1, LEN), M(s > 0 ? 0xE48BE0 : 0x8FA6FF, .9), s * 3.050, .54, 0); const h = 5 + r() * 9; put(g, B(4, h, 8), M(0x2C2760), s * 7.200, h / 2 - 3, 0); for (let a = 0; a < h - 3; a += 1.300) for (let b = -3; b <= 3; b += 1.500) if (r() < .5) put(g, B(.06, .7, .7), M([0xFFD98A, 0xFFB08A, 0xA8D8FF][(r() * 3) | 0], .85), s * 5.180, a - 1, b); if ((i + (s > 0)) % 3 === 0) { put(g, B(.14, 2.600, 1.700), M(s > 0 ? 0xFF7FB5 : 0x7FE8E0, .9), s * 4.900, 3.100, 2); } if ((i + (s > 0)) % 3 === 1) { for (const [a, b] of [[-.4, -.4], [.4, -.4], [-.4, .4], [.4, .4]]) put(g, C(.05, .05, 1.200, 5), M(0x1E1A48), s * 4.100 + a, .7, b - 4); put(g, C(.75, .75, 1.300, 10), M(0x7A5A78), s * 4.100, 1.900, -4); put(g, C(0, .85, .6, 10), M(0x513F68), s * 4.100, 2.850, -4); } }
    return g;
  }
  const chunks = [...Array(N)].map((_, i) => { const g = chunk(i); g.position.z = 6 - i * LEN; world.add(g); return g; });
  // things on the path: low (jump), high (slide), wall (go round), coin
  const K = [0xFF8A5C, 0x6C7BD9, 0x9FF5EA];
  const make = {
    low() { const g = new T.Group(); put(g, B(1.450, .28, .3), M(K[0]), 0, .66, 0); put(g, B(1.450, .16, .22), M(0xFFF1DC), 0, .4, 0); for (const s of [-1, 1]) put(g, B(.16, .85, .34), M(K[1]), s * .62, .42, 0); return g; },
    high() { const g = new T.Group(); for (const s of [-1, 1]) put(g, B(.2, 2.700, .3), M(K[1]), s * .78, 1.350, 0); put(g, B(1.750, 1.250, .42), M(K[0]), 0, 2.050, 0); put(g, B(1.500, .14, .46), M(0xFFF1DC), 0, 1.600, 0); return g; },
    wall() { const g = new T.Group(); put(g, B(1.450, 2.200, 1.300), M(K[1]), 0, 1.100, 0); put(g, B(1.550, .25, 1.400), M(K[0]), 0, 2.250, 0); put(g, B(1, .8, .06), M(K[0]), 0, 1.200, .66, 0, 0, Math.PI / 4); return g; },
    coin() { const g = new T.Group(), c = put(g, geo.coin = geo.coin || new T.OctahedronGeometry(.27), M(K[2], .55), 0, .85, 0); g.spin = c; return g; }
  };
  const pool = { low: [], high: [], wall: [], coin: [] }; let things = [];
  const spawn = (k, lane, z, y) => { const o = pool[k].pop() || (o => (world.add(o), o))(make[k]()); o.visible = true; o.position.set(lane * LANE, y || 0, z); things.push({ k, lane, o }); };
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
  const blob = new T.Mesh(new T.CircleGeometry(.5, 20), bend(new T.MeshBasicMaterial({ color: 0x0A0820, transparent: true, opacity: .34, depthWrite: false }))); blob.rotation.x = -Math.PI / 2; blob.position.y = .09; world.add(blob);
  let mode = 'demo', lane = 0, px = 0, y = 0, vy = 0, slide = 0, sp = 13, dist = 0, coins = 0, next = 0, t = 0, dead = 0, best = save.best || 0, paused = false, hit = 0;
  function reset() { things.forEach(drop); things = []; lane = 0; px = 0; y = vy = slide = 0; sp = 13; dist = 0; coins = 0; next = -26; while (next > -90) row(); }
  function row() { // always leaves one lane open or jumpable
    const free = ((Math.random() * 3) | 0) - 1, hard = Math.min(.75, .35 + dist / 3000);
    for (let l = -1; l <= 1; l++) {
      if (l === free) { if (Math.random() < .45) { const k = Math.random() < .6 ? 'low' : 'high'; spawn(k, l, next); if (k === 'low') for (let i = -1; i <= 1; i++) spawn('coin', l, next + i * 1.400, i ? .75 : 1.150); } else for (let i = 0; i < 5; i++) spawn('coin', l, next - 3 + i * 1.500); }
      else if (Math.random() < hard) spawn(['wall', 'wall', 'low', 'high'][(Math.random() * 4) | 0], l, next);
    }
    next -= 4 + sp * .75 + Math.random() * 5; // further apart as you speed up, so there is always time
  }
  const act = { left() { lane = Math.max(-1, lane - 1); app.sfx('lane'); }, right() { lane = Math.min(1, lane + 1); app.sfx('lane'); }, up() { if (y < .05) { vy = 8.600; slide = 0; app.sfx('jump'); } }, down() { slide = .62; app.sfx('slide'); if (y > 0) vy = -13; } };
  function start() { mode = 'play'; reset(); q('#gc').hidden = true; q('#gp').hidden = true; }
  function input(a) { if (paused) { paused = false; q('#gc').hidden = true; } if (mode === 'over') { if (t - dead > .5) start(); return; } if (mode === 'demo') start(); act[a](); }
  function over() { mode = 'over'; dead = t; hit = .35; const m = Math.floor(dist), top = m > best; if (top) { best = save.best = m; app.save(); } app.sfx('hit'); app.buzz('hit'); q('#gt').textContent = top ? 'New best' : NAME; q('#gm').textContent = top ? `${m.toLocaleString()} m. Tap to go again` : `${m.toLocaleString()} m this time, ${best.toLocaleString()} m best. Tap to go again`; q('#gc').hidden = false; setTimeout(() => { if (mode === 'over') q('#gp').hidden = false; }, 500); }
  function brain() { // plays by itself until you do
    const near = things.filter(a => a.k !== 'coin' && a.o.position.z < 0 && a.o.position.z > -9), z = near.length ? Math.max(...near.map(a => a.o.position.z)) : 0;
    if (!near.length) return; const at = l => near.find(a => a.lane === l && a.o.position.z > z - 2), c = at(lane);
    if (!c) return;
    if (c.k === 'wall') { const o = [0, -1, 1].filter(l => Math.abs(l - lane) === 1 || (lane && l === 0)).sort((a, b) => (at(a) ? 1 : 0) - (at(b) ? 1 : 0)); if (o.length) lane += Math.sign(o[0] - lane); }
    else if (z > -3.600) act[c.k === 'low' ? 'up' : 'down']();
  }
  function step(dt) {
    t += dt; hit -= dt;
    if (mode !== 'over') {
      sp = Math.min(27, sp + dt * .16); const dz = sp * dt; dist += dz; next += dz;
      if (mode === 'demo') brain();
      chunks.forEach(c => { c.position.z += dz; if (c.position.z > 6 + LEN) c.position.z -= N * LEN; });
      for (const a of things) { const o = a.o; o.position.z += dz; const z = o.position.z;
        if (a.k === 'coin') { o.spin.rotation.y = t * 4; if (Math.abs(z) < .8 && Math.abs(o.position.x - px) < .8 && Math.abs(o.position.y - y) < 1) { a.gone = true; coins++; if (mode === 'play') app.sfx('gem'); } }
        else if (mode === 'play' && z > (a.k === 'wall' ? -.95 : -.35) && z < (a.k === 'wall' ? .8 : .35) && Math.abs(o.position.x - px) < 1.050 && !(a.k === 'low' && y > .55) && !(a.k === 'high' && slide > 0)) over();
        if (z > 3.200) a.gone = true; }
      things = things.filter(a => !a.gone || (drop(a), false));
      while (next > -90) row();
    }
    vy -= 25 * dt; y = Math.max(0, y + vy * dt); if (!y) vy = Math.max(0, vy); slide -= dt;
    const ox = px; px += (lane * LANE - px) * Math.min(1, dt * 13);
    const s = Math.sin(dist * 1.500), air = y > .05;
    me.position.set(px, y, 0); body.rotation.z = (ox - px) * 2.200; body.rotation.y = (ox - px) * 2;
    const k = slide > 0 && !air ? 1 : 0; body.rotation.x += ((k ? 1.250 : mode === 'over' ? .9 : -.1) - body.rotation.x) * Math.min(1, dt * 18); body.position.y = k ? .12 : Math.abs(Math.cos(dist * 1.500)) * .08; body.position.z = k ? -.3 : 0;
    leg[0].rotation.x = air ? .9 : s * 1.050; leg[1].rotation.x = air ? -.6 : -s * 1.050; arm[0].rotation.x = air ? -2 : -s * 1.100; arm[1].rotation.x = air ? -2 : s * 1.100; if (tail) tail.rotation.set(.2 + s * .1, s * .3, 0);
    blob.position.x = px; blob.scale.setScalar(Math.max(.4, 1 - y * .3));
    cam.position.set(px * .55 + (hit > 0 ? Math.sin(t * 80) * hit * .3 : 0), 4 + y * .2, 6.100); cam.lookAt(px * .45, 1.150 + y * .2, -6);
    if (mode !== 'over') { q('#gs').textContent = Math.floor(dist) + ' m'; q('#gn').textContent = coins; }
  }
  const draw = () => gl.render(world, cam);
  reset(); for (let i = 0; i < 40; i++) step(1 / 60);
  const still = matchMedia('(prefers-reduced-motion:reduce)').matches; let raf, last = 0;
  const loop = now => { raf = requestAnimationFrame(loop); app.guard(0, mode === 'play' && !paused ? innerHeight : 0); const dt = Math.min(.033, (now - (last || now)) / 1000); last = now; if (paused || (still && mode === 'demo') || window.TEST_STILL) return; step(dt); draw(); };
  q('#gm').textContent = 'Swipe to play. Left, right, up to jump, down to slide' + (best ? `. Best ${best.toLocaleString()} m` : '');
  draw(); raf = requestAnimationFrame(loop);
  let d = null;
  el.onpointerdown = e => { if (e.target.closest('button')) return; d = [e.clientX, e.clientY]; if (mode === 'over') input('up'); else if (paused) { d = null; paused = false; q('#gc').hidden = true; } };
  el.onpointermove = e => { if (!d) return; const a = e.clientX - d[0], b = e.clientY - d[1]; if (Math.hypot(a, b) < 16) return; d = null; input(Math.abs(a) > Math.abs(b) ? (a < 0 ? 'left' : 'right') : b < 0 ? 'up' : 'down'); };
  el.onpointerup = el.onpointercancel = () => { d = null; };
  el.onclick = e => { const h = e.target.closest('[data-h]')?.dataset.h; if (h && h !== save.hero) { save.hero = h; app.save(); app.sfx('tap'); app.redraw(); } if (e.target.closest('[data-a=home]')) app.home(); };
  const pause = () => { if (mode !== 'play' || paused) return false; paused = true; q('#gt').textContent = 'Paused'; q('#gm').textContent = 'Tap to go on'; q('#gc').hidden = false; return true; };
  const key = e => { const a = { ArrowLeft: 'left', ArrowRight: 'right', ArrowUp: 'up', ArrowDown: 'down' }[e.code]; if (a && !e.target.closest('textarea')) { e.preventDefault(); input(a); } }; addEventListener('keydown', key);
  return { pause, state: () => ({ mode, paused, lane, dist, things }), advance(n) { for (let i = 0; i < n; i++) step(1 / 60); draw(); }, stop() { cancelAnimationFrame(raf); removeEventListener('keydown', key); el.onpointerdown = el.onpointermove = el.onpointerup = el.onpointercancel = el.onclick = null; Object.values(geo).forEach(g => g.dispose()); Object.values(mats).forEach(m => m.dispose()); world.background.dispose(); } };
}
