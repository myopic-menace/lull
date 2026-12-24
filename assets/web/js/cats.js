// The five cats of the house: Ash, Margot, Magnus, Chip and Alice. Small surprises: on top of the box after a win, at the fair on the opening screen, in the worlds you fly through.
const CATS = (() => {
  const LOOK = { // coat, shade, ears inside, eyes
    ash: { c: '#8796B4', d: '#6B7998', i: '#C9A9BC', e: '#A6E08E', name: 'Ash' },
    margot: { c: '#413C5C', d: '#2E2A46', i: '#B98AA6', e: '#E8E27A', w: '#FFF6EA', name: 'Margot' },
    magnus: { c: '#F2E3CB', d: '#6B4B40', i: '#8E675A', e: '#6FB8FF', name: 'Magnus' },
    chip: { c: '#A8937E', d: '#75614F', i: '#D9A9A0', e: '#D8E08A', s: '#E3C6A2', name: 'Chip' },
    alice: { c: '#3D3956', d: '#2A2640', i: '#6E5A7C', e: '#FFD966', name: 'Alice' }
  };
  const P = (d, f, x = '') => `<path d="${d}" fill="${f}" ${x}/>`, E = (x, y, a, b, f, o = '') => `<ellipse cx="${x}" cy="${y}" rx="${a}" ry="${b}" fill="${f}" ${o}/>`;
  const line = (d, s, w, x = '') => `<path d="${d}" fill="none" stroke="${s}" stroke-width="${w}" stroke-linecap="round" stroke-linejoin="round" ${x}/>`;
  // A head, its middle at 0,0. mouth: 'yell' or nothing. shut: eyes closed.
  function head(k, { yell, shut, look = 0 } = {}) {
    const L = LOOK[k], ear = k === 'magnus' ? L.d : L.c, eye = x => shut ? line(`M${x - 2.4} .4q2.400 2 4.800 0`, k === 'magnus' ? '#3A2620' : '#1B1830', 1.300) : E(x, 0, 2.500, 2.900, L.e) + E(x + look, .1, .95, 2.200, '#1B1830') + `<circle cx="${x + look + .7}" cy="-1" r=".6" fill="#fff"/>`;
    return P('M-11-3L-10.500-15.500Q-9.500-16.500-8.500-15.500L-2-9z', ear) + P('M11-3L10.500-15.500Q9.500-16.500 8.500-15.500L2-9z', ear) + P('M-9.200-6.500L-9-12.500L-4.800-8.800z', L.i) + P('M9.200-6.500L9-12.500L4.800-8.800z', L.i)
      + E(0, 0, 11.800, 10, L.c)
      + (k === 'magnus' ? E(0, 3, 7, 6.400, L.d, 'opacity=".85"') : '') + (k === 'margot' ? P('M0-4.500Q1.600 1 6.500 3.500Q6 9.500 0 9.800Q-6 9.500-6.500 3.500Q-1.600 1 0-4.500z', L.w) : '')
      + (k === 'chip' ? line('M0-9.500v3.400M-3.400-9v2.600M3.400-9v2.600M-11.300 1.500h3M-11 4.300l3-.6M11.300 1.500h-3M11 4.300l-3-.6', L.d, 1.300) + E(0, 5, 4.800, 3.600, L.s) : '') + (k === 'ash' ? E(0, 5, 4.500, 3.200, '#A3B0CA') : '')
      + eye(-4.700) + eye(4.700) + P('M-1.300 3.100h2.600L0 4.700z', k === 'magnus' || k === 'alice' ? '#B58A92' : '#E89AA8')
      + (yell ? E(0, 7.300, 2.600, 3, '#7A2A3E') + E(0, 8.700, 1.500, 1.200, '#F28AB8') : line('M0 4.700v1q-1.600 1.700-3 .3M0 5.700q1.600 1.700 3 .3', k === 'magnus' ? '#2E1D18' : k === 'alice' ? '#8A83A8' : '#4B4160', .8));
  }
  // Each one doing what it does, 72 wide and 52 high, sitting on the bottom edge.
  const POSE = {
    ash: () => { const L = LOOK.ash; return `<g class="ct" style="--o:50px 48px">${line('M47 48q15 1 13-10-1-5-5-4', L.d, 5)}</g>` + P('M22 52Q20 30 35 27Q50 30 48 52z', L.c) + E(35, 42, 7, 8, '#A3B0CA') + E(29, 50.500, 5, 2.500, '#A3B0CA') + E(41, 50.500, 5, 2.500, '#A3B0CA') + `<g transform="translate(35 19)">${head('ash')}</g>`; },
    margot: () => { const L = LOOK.margot; return line('M46 49q14 2 15-7', L.d, 5) + P('M22 52Q20 30 35 27Q50 30 48 52z', L.c) + P('M35 28Q44 33 41 44Q35 50 29 44Q26 33 35 28z', L.w) + E(29, 50.500, 5, 2.500, L.w) + E(41, 50.500, 5, 2.500, L.w) + `<g transform="translate(35 19) rotate(-6)">${head('margot', { yell: true })}</g>` + `<g class="cy">${line('M53 13l5-3M54.500 19h6M53 25l5 3', '#F4F6FA', 1.700)}</g>`; },
    magnus: () => { const L = LOOK.magnus; return P('M20 52Q8 52 9 42Q11 28 30 29Q52 29 55 43Q56 52 46 52z', L.c) + `<g class="ct" style="--o:52px 46px">${line('M50 47q16-1 14-15-1-9-9-11', L.d, 4.600)}</g>` + E(20, 50.500, 6, 2.500, L.d) + E(48, 50.500, 6, 2.500, L.d) + line('M44 34L51 25', L.c, 5) + E(52, 24, 3.200, 2.800, L.d) + `<g transform="translate(35 24) rotate(8)">${head('magnus', { look: 1.100 })}</g>`; },
    chip: () => { const L = LOOK.chip; return `<g class="cr">` + line('M59 47q8 2 11-5', L.d, 5) + P('M20 52Q14 40 28 36Q48 30 60 40Q66 52 54 52z', L.c) + E(43, 45, 13, 6, L.s) + line('M34 37l1 4M41 35.500l.5 3.500M49 35.500l-.5 3.500M56 38l-2 3', L.d, 1.700) + line('M34 38L31 28M42 37L42.500 27', L.c, 4.600) + line('M54 39L59 31M60 43L67 37', L.c, 4.800) + E(30.700, 27, 2.700, 2.400, L.s) + E(42.600, 26, 2.700, 2.400, L.s) + E(59.700, 30, 2.800, 2.500, L.s) + E(68, 36.300, 2.800, 2.500, L.s) + `<g transform="translate(16 38.500) rotate(-98)">${head('chip', { shut: true })}</g></g>`; },
    alice: () => { const L = LOOK.alice; return `<g class="ct" style="--o:16px 48px">${line('M17 48Q3 47 6 34q1-6 6-5', L.c, 5)}</g>` + P('M13 52Q12 32 27 28Q42 29 41 52z', L.c) + E(21, 50.500, 5, 2.500, L.d) + E(34, 50.500, 5, 2.500, L.d) + `<g class="cp" style="--o:37px 38px">${line('M37 38L52 41', L.c, 5.400)}${E(53.500, 41, 3.200, 2.800, L.d)}</g><g class="cc2" style="--o:64px 52px">${P('M58 38h10l-1.300 13a1.500 1.500 0 0 1-1.500 1h-4.400a1.500 1.500 0 0 1-1.500-1z', '#BAF8F0')}${line('M68 41q4.500 0 3 4-1 2.500-3.800 2.500', '#BAF8F0', 1.700)}${E(63, 38, 5, 1.300, '#6A4590')}</g>` + `<g transform="translate(29 20) rotate(5)">${head('alice', { look: .9 })}</g>`; }
  };
  const NAMES = Object.keys(LOOK), svg = (k, cls = '') => `<svg class="cat ${cls}" data-cat="${k}" viewBox="0 0 74 52" overflow="visible" aria-hidden="true">${POSE[k]()}</svg>`;
  // What a tap on one gets you: a word or two, and a meow of its own (how high, how long).
  const SAY = { ash: ['Ash would like all of your attention', 1, .5], margot: ['Margot has a lot to say', 1.200, .8], magnus: ['Magnus nearly caught his tail', .85, .55], chip: ['Chip rolls over for you', 1.350, .35], alice: ['Alice didn’t touch that cup', 1.080, .3] };
  // As a picture for a canvas.
  const image = (k, done) => { const i = new Image(); i.onload = () => done(i); i.src = 'data:image/svg+xml,' + encodeURIComponent(`<svg xmlns="http://www.w3.org/2000/svg" width="444" height="312" viewBox="0 0 74 52">${POSE[k]()}</svg>`); };
  return { NAMES, LOOK, SAY, svg, image, any: () => NAMES[(Math.random() * 5) | 0], ofDay: d => NAMES[((d % 5) + 5) % 5] };
})();
if (typeof module !== 'undefined') module.exports = CATS;
