// Paints the nonogram murals and packs them into js/murals.js: 30 by 40 squares, cut into twelve 10 by 10 puzzles.
// node tools/make-murals.js        writes js/murals.js
// node tools/make-murals.js look   writes build/murals.svg to look at
// Pieces that are already out must keep solving to themselves, so after a release only add murals, don't repaint them.
const N = require('../assets/web/js/rules/nonogram.js'), { random } = require('../assets/web/js/rules/solitaire.js'), fs = require('fs'), path = require('path');
const W = 30, H = 40;
// ---- a small paint box. Shapes cover the squares whose middle is inside them.
function canvas() {
  const g = Array.from({ length: H }, () => Array(W).fill('#000'));
  const dot = (x, y, c) => { if (x >= 0 && x < W && y >= 0 && y < H) g[y][x] = c; };
  const where = (f, c) => { for (let y = 0; y < H; y++) for (let x = 0; x < W; x++) if (f(x + .5, y + .5)) g[y][x] = typeof c === 'function' ? c(x, y) : c; };
  return {
    g, dot, where,
    rect: (x, y, w, h, c) => where((a, b) => a > x && a < x + w && b > y && b < y + h, c),
    oval: (x, y, rx, ry, c) => where((a, b) => ((a - x) / rx) ** 2 + ((b - y) / ry) ** 2 <= 1, c),
    ring: (x, y, r, t, c) => where((a, b) => Math.abs(Math.hypot(a - x, b - y) - r) <= t / 2, c),
    poly: (p, c) => where((a, b) => { let i = false; for (let k = 0, j = p.length - 1; k < p.length; j = k++) { const [x, y] = p[k], [u, v] = p[j]; if (y > b !== v > b && a < (u - x) * (b - y) / (v - y) + x) i = !i; } return i; }, c),
    line: (x, y, u, v, c) => { const n = Math.max(Math.abs(u - x), Math.abs(v - y)) || 1; for (let i = 0; i <= n; i++) dot(Math.round(x + (u - x) * i / n), Math.round(y + (v - y) * i / n), c); },
    art: (x, y, rows, pal) => rows.split(' ').forEach((r, j) => [...r].forEach((k, i) => { if (k !== '.') dot(x + i, y + j, pal[k]); })),
    // bands of colour from top to bottom with a broken edge between them, so a sky isn't striped
    sky: (y0, y1, cols) => { for (let y = y0; y < y1; y++) for (let x = 0; x < W; x++) { const t = (y - y0 + .5) / (y1 - y0) * cols.length - .5 + Math.sin(x * .55 + y * 1.3) * .28; dot(x, y, cols[Math.max(0, Math.min(cols.length - 1, Math.round(t)))]); } }
  };
}
const PAINT = {
  'Harbor at dusk'(p) {
    p.sky(0, 21, ['#2A2A6B', '#3E3587', '#5F4299', '#8D4F9E', '#C9608F', '#F0836F', '#FFB36B']);
    [[3, 2], [8, 5], [13, 1], [1, 8], [16, 6], [11, 9]].forEach(([x, y]) => p.dot(x, y, '#FFF6EA'));
    p.oval(9, 21, 4.6, 4.6, '#FFE08A'); // the sun, half set
    p.poly([[0, 21], [0, 17], [3, 15.500], [6, 18], [8, 21]], '#5A3B7E');
    p.sky(21, 40, ['#C9608F', '#8D4F9E', '#4C4A9C', '#33438C', '#26346F']);
    [[5, 22, 8], [6, 24, 6], [4, 26, 9], [7, 28, 5], [6, 31, 6], [8, 34, 3]].forEach(([x, y, w]) => p.rect(x, y, w, 1, '#FFB36B'));
    [[0, 29, 4], [14, 26, 4], [1, 33, 3], [13, 31, 3], [0, 37, 5], [16, 36, 4]].forEach(([x, y, w]) => p.rect(x, y, w, 1, '#8C9BE0'));
    p.poly([[15, 40], [17, 34], [20, 30], [24, 28], [30, 27], [30, 40]], '#4B3A5E'); p.poly([[17, 40], [20, 34], [24, 31], [30, 30], [30, 40]], '#372B4A'); // the rock
    p.poly([[20.500, 29.500], [21.700, 11], [27.300, 11], [28.500, 29.500]], '#FFF6EA'); // the lighthouse
    for (const [a, b] of [[14, 17], [20, 23], [26, 29]]) p.where((x, y) => y > a && y < b && x > 21.700 - (y - 11) * .065 && x < 27.300 + (y - 11) * .065, '#E4475E');
    p.where((x, y) => y > 11 && y < 29.500 && x > 26 + (y - 11) * .05 && x < 27.300 + (y - 11) * .065, (x, y) => p.g[y][x] === '#FFF6EA' ? '#C9B8D8' : '#B0305A');
    p.rect(20, 10, 9, 1, '#372B4A'); p.rect(22, 6, 5, 4, '#FFD966'); p.rect(24, 6, 1, 4, '#FFF6EA'); p.poly([[20.500, 6], [24.500, 2], [28.500, 6]], '#E4475E'); p.dot(24, 1, '#372B4A');
    p.rect(24, 18, 1, 2, '#372B4A'); p.rect(24, 24, 1, 2, '#372B4A'); p.rect(23, 27, 3, 3, '#7A4B3A');
    p.poly([[22, 7], [22, 9], [10, 13], [10, 7]], (x, y) => x > 18 ? '#F0B98C' : x > 14 ? '#B98098' : '#8A62A0');
    p.poly([[2, 33.500], [14, 33.500], [12, 37], [4, 37]], '#7A4B3A'); p.rect(2, 33, 12, 1, '#E4475E'); p.rect(8, 23, 1, 10, '#372B4A'); // the boat
    p.poly([[7.500, 24], [7.500, 32.500], [2, 32.500]], '#FFF6EA'); p.poly([[9.500, 25.500], [9.500, 32.500], [13.500, 32.500]], '#F3DDBB');
  },
  'Night fair'(p) {
    p.sky(0, 33, ['#10143F', '#1B1F5C', '#2C2A7A', '#4B2F8E', '#7A3D99']);
    const r = random(8); for (let i = 0; i < 26; i++) p.dot((r() * 30) | 0, (r() * 22) | 0, i % 3 ? '#8C9BE0' : '#FFF6EA');
    p.oval(25.500, 4.500, 3.200, 3.200, '#FFE9A8'); p.oval(27, 3.500, 2.600, 2.600, '#1B1F5C');
    p.line(14, 17, 8, 34, '#C9D3EA'); p.line(15, 17, 21, 34, '#C9D3EA'); // the wheel
    p.ring(15, 17, 11, 1.300, '#B49BFF'); p.ring(15, 17, 7.500, .900, '#6E6BD0');
    for (let i = 0; i < 8; i++) { const a = i * Math.PI / 4 + .39; p.line(15 + Math.cos(a) * 2 - .5, 17 + Math.sin(a) * 2 - .5, 15 + Math.cos(a) * 10 - .5, 17 + Math.sin(a) * 10 - .5, '#8C9BE0'); }
    p.oval(15, 17, 2.200, 2.200, '#FFD966'); p.oval(15, 17, 1, 1, '#E4475E');
    ['#E4475E', '#FFD966', '#6CBF7B', '#FF9F5A', '#F28AB8', '#7FE8E0', '#E4475E', '#6CBF7B'].forEach((c, i) => { const a = i * Math.PI / 4 + .39, x = Math.round(15 + Math.cos(a) * 11 - 1.500), y = Math.round(17 + Math.sin(a) * 11 - 1); p.rect(x, y, 3, 1, '#FFF6EA'); p.rect(x, y + 1, 3, 2, c); });
    p.rect(0, 33, 30, 7, '#2B2350'); p.where((x, y) => y > 37, (x, y) => (x * 3 + y * 5) % 7 < 2 ? '#4A3D7A' : '#2B2350');
    const tent = (x, w, y, a) => { p.poly([[x, y + 4], [x + w / 2, y], [x + w, y + 4]], (i) => (i - x) % 4 < 2 ? a : '#FFF6EA'); p.where((i, j) => i > x && i < x + w && j > y + 4 && j < 38, (i) => (i - x) % 4 < 2 ? a : '#FFF6EA'); for (let i = 0; i < w; i++) if (i % 2) p.dot(x + i, y + 4, '#FFD966'); p.rect(x + w / 2 - 1, y + 6, 2, 38 - y - 6, '#2B2350'); p.dot(x + w / 2 - 1, y - 1, '#FFD966'); };
    tent(0, 10, 28, '#E4475E'); tent(20, 10, 29, '#3FA7A0');
    p.rect(12, 32, 6, 1, '#FFD966'); p.rect(12, 33, 6, 2, '#FF9F5A'); p.rect(13, 35, 4, 3, '#7A4B3A'); p.rect(14, 35, 2, 2, '#FFE9A8');
  },
  'Northern lights'(p) {
    p.sky(0, 26, ['#0B1236', '#101B4A', '#16265C', '#1E3A6E', '#2C5580']);
    const r = random(21); for (let i = 0; i < 24; i++) p.dot((r() * 30) | 0, (r() * 18) | 0, i % 3 ? '#8DA9DC' : '#FFF6EA');
    const curtain = (f, h, cols) => { for (let x = 0; x < W; x++) { const y = f(x); for (let j = 0; j < h; j++) p.dot(x, Math.round(y) + j, cols[Math.min(cols.length - 1, Math.floor(j / h * cols.length + (x % 3 === 0 ? .4 : 0)))]); } };
    curtain(x => 3 + Math.sin(x * .28) * 2.600 + x * .06, 7, ['#8F6BD6', '#4FA79B', '#6FE0A8', '#B8F5C8']);
    curtain(x => 11 + Math.sin(x * .24 + 2.200) * 2.400 - x * .07, 5, ['#3F8F96', '#58C7A0', '#9FF0BC']);
    p.poly([[0, 27], [0, 21], [5, 15], [9, 20], [13, 16.500], [18, 22], [23, 14], [30, 21], [30, 27]], '#5B6FA6'); // mountains
    p.poly([[2.500, 18], [5, 15], [7.500, 18], [6, 19], [5, 18], [4, 19.500]], '#FFF6EA'); p.poly([[21, 16.800], [23, 14], [25.500, 16.500], [24.500, 18.500], [23, 17.500], [22, 19]], '#FFF6EA'); p.poly([[11.500, 18], [13, 16.500], [14.500, 18], [13, 19]], '#FFF6EA');
    p.poly([[0, 27], [0, 24], [7, 21], [15, 25], [22, 21.500], [30, 25], [30, 27]], '#3D4F86');
    p.sky(26, 40, ['#8DA9DC', '#A9C4EC', '#C9DCF5', '#E4EEFB', '#FFF6EA']); p.oval(4, 28, 8, 2, '#C9DCF5');
    const pine = (x, y, h, s) => { for (let j = 0; j < h; j++) { const w = Math.floor(j / 3) + (j % 3 ? 1 : 0); p.rect(x - w, y + j, w * 2 + 1, 1, j % 3 === 0 ? s : '#2F6B5B'); } p.rect(x, y + h, 1, 2, '#5A3B32'); };
    pine(3, 22, 9, '#E4EEFB'); pine(27, 21, 10, '#E4EEFB'); pine(8, 25, 6, '#58C7A0');
    p.poly([[10, 29.500], [13, 25], [23, 25], [26, 29.500]], '#FFF6EA'); p.poly([[10.500, 31], [11.500, 29.500], [25, 29.500], [26, 31]], '#A9C4EC'); p.rect(20, 23, 2, 4, '#7A4B3A'); p.rect(20, 22, 2, 1, '#E4EEFB'); // the cabin
    p.where((x, y) => x > 12 && x < 24 && y > 31 && y < 36, (x, y) => y % 2 ? '#8A5540' : '#6E4133');
    p.rect(13, 32, 3, 2, '#FFD966'); p.rect(20, 32, 3, 2, '#FFD966'); p.dot(14, 32, '#FFF6EA'); p.dot(21, 32, '#FFF6EA'); p.rect(17, 32, 2, 4, '#E4475E');
    p.dot(21, 20, '#C9DCF5'); p.dot(22, 19, '#8DA9DC'); p.dot(21, 18, '#C9DCF5');
    p.poly([[17, 36], [19, 36], [22, 40], [15, 40]], '#FFD966'); p.rect(12, 36, 5, 1, '#A9C4EC'); p.rect(19, 36, 5, 1, '#A9C4EC');
    [[3, 36, 4], [6, 38, 5], [23, 38, 4], [0, 33, 2]].forEach(([x, y, w]) => p.rect(x, y, w, 1, '#A9C4EC'));
  },
  'Coral reef'(p) {
    p.sky(0, 40, ['#8FE8E8', '#5CCBE0', '#37A6D4', '#2682BE', '#1E64A4', '#1A4A86', '#17386E']);
    for (const [a, b] of [[3, 1], [12, 5], [21, 9]]) p.poly([[a, 0], [a + 3, 0], [a + b * .4 - 1, 22], [a + b * .4 - 5, 22]], (x, y) => y < 4 ? '#D6FBF6' : y < 11 ? '#8FE8E8' : y < 16 ? '#5CCBE0' : '#37A6D4');
    p.poly([[0, 40], [0, 35], [6, 33.500], [13, 36], [20, 34], [30, 36], [30, 40]], '#F3DDBB'); p.where((x, y) => y > 37, (x, y) => (x * 5 + y * 3) % 7 < 2 ? '#D9B884' : '#F3DDBB');
    const branch = (x, y, c, s) => { p.rect(x + 2, y, 2, 11, c); p.rect(x, y + 3, 1, 4, c); p.rect(x, y + 6, 3, 1, c); p.rect(x + 5, y + 1, 1, 5, c); p.rect(x + 3, y + 5, 3, 1, c); [[x + 2, y], [x, y + 3], [x + 5, y + 1]].forEach(([a, b]) => p.dot(a, b, s)); };
    branch(1, 25, '#E4475E', '#FFB3B8'); branch(23, 24, '#F28AB8', '#FFD9E8');
    p.oval(12, 35, 4, 3.200, '#B49BFF'); p.where((x, y) => ((x - 12) / 4) ** 2 + ((y - 35) / 3.2) ** 2 <= 1 && (Math.floor(x) + Math.floor(y) * 2) % 4 === 0, '#7E63D0');
    for (const [x, y, h] of [[8, 27, 9], [18, 26, 10], [20, 30, 6]]) for (let j = 0; j < h; j++) { const o = Math.round(Math.sin(j * .9)); p.dot(x + o, y + j, '#6CBF7B'); p.dot(x + o + 1, y + j, j % 3 ? '#3F9670' : '#6CBF7B'); }
    p.art(15, 36, '..o.. ooooo .ooo. .o.o.', { o: '#FF9F5A' });
    p.art(2, 11, '....oo.... ..ooooo..o .ooowoo.oo okoowooooo ooooowoooo .oooowo.oo ..oooo...o ....o.....', { o: '#FF9F5A', w: '#FFF6EA', k: '#2B2350' });
    p.art(18, 17, '.....yy... o..yyyyy.. oo.ybyyyy. ooyybyyyky .oyybyyyyy oo.ybyyyy. o..yyyyy.. .....yy...', { o: '#FFB347', y: '#FFE08A', b: '#2682BE', k: '#2B2350' });
    p.art(13, 4, '....gggg.... ...gGggGgg.. ..ggGGGGgg.. l.gGggggGgll llgggggggglkl .l..gggg.lll ..ll....ll.. .ll......ll.', { g: '#3F9670', G: '#8FD39A', l: '#6CBF7B', k: '#2B2350' });
    [[14, 14], [15, 17], [13, 21], [5, 22], [4, 7], [28, 13], [27, 9], [12, 25]].forEach(([x, y], i) => p.dot(x, y, i % 2 ? '#D6FBF6' : '#FFF6EA'));
  },
  'Balloon morning'(p) {
    p.sky(0, 28, ['#6FA8E8', '#93BEF0', '#B9D4F5', '#E6D3EC', '#FBD3C4', '#FFE3B0']);
    const cloud = (x, y, w) => { p.rect(x, y, w, 1, '#FFF6EA'); p.rect(x + 1, y - 1, w - 3, 1, '#FFF6EA'); }; cloud(1, 3, 7); cloud(20, 13, 8); cloud(0, 19, 6);
    p.oval(25, 26, 3.500, 3.500, '#FFF1A6');
    p.poly([[0, 32], [0, 25], [5, 22], [10, 26], [16, 23], [22, 27], [30, 24], [30, 32]], '#A9A0D8'); p.poly([[0, 34], [0, 28], [8, 27], [16, 30], [24, 28], [30, 29], [30, 34]], '#7FB08A');
    p.poly([[0, 40], [0, 33], [10, 31], [20, 33], [30, 31], [30, 40]], '#6CBF7B'); p.where((x, y) => y > 32 && y < 40 && x > 14 && x < 30 && (Math.floor(x + y * .7) % 4) < 1.500 && y > 33.500 - (x - 20) * .1, '#4F9E68');
    p.poly([[4, 40], [7, 35], [11, 32], [13, 32], [10, 36], [10, 40]], '#8FD0F0'); p.rect(5, 38, 4, 1, '#FFF6EA'); // a stream
    p.rect(18, 34, 5, 3, '#FFF6EA'); p.poly([[17, 34], [20.500, 31], [24, 34]], '#E4475E'); p.rect(20, 35, 1, 2, '#7A4B3A'); // a farm
    const balloon = (x, y, r, cols) => {
      p.where((a, b) => { const v = b - y; return v <= 0 ? Math.hypot(a - x, v) <= r : Math.abs(a - x) <= r * (1 - .72 * (v / (r * 1.3)) ** 1.5) && v < r * 1.3; }, a => cols[Math.min(cols.length - 1, Math.floor(Math.abs(a + .5 - x) / r * cols.length))]);
      const b = Math.round(y + r * 1.3); p.dot(Math.round(x - 1.500), b, '#7A4B3A'); p.dot(Math.round(x + .5), b, '#7A4B3A'); p.rect(Math.round(x - 1.500), b + 1, 3, 2, '#B07A52');
    };
    balloon(10.500, 11, 7, ['#FFD966', '#E4475E', '#FFF6EA', '#E4475E']); balloon(23.500, 6, 4.500, ['#FFF6EA', '#3FA7A0', '#FFD966']); balloon(26.500, 18.500, 2.600, ['#B49BFF', '#F28AB8']);
    p.where((x, y) => y > 12 && y < 14 && Math.abs(x - 10.500) < 6.800, '#B0305A');
  },
  'Autumn fox'(p) {
    p.sky(0, 30, ['#FFE3B0', '#FFD08A', '#FBB878', '#F09A6C']); p.oval(23, 8, 4, 4, '#FFF6EA');
    for (const [x, w] of [[1, 2], [12, 1], [18, 2], [28, 2]]) p.rect(x, 9, w, 21, '#C97A5A'); // trees far away
    p.poly([[0, 40], [0, 29], [8, 28], [18, 30], [30, 28], [30, 40]], '#B5533C'); p.poly([[0, 40], [0, 34], [12, 33], [30, 35], [30, 40]], '#8A3B36');
    p.poly([[3, 34], [4.500, 26], [4, 10], [9, 10], [8.500, 26], [10, 34]], '#5A3B32'); p.rect(4, 11, 1, 20, '#7A4B3A'); p.line(8, 14, 13, 10, '#5A3B32'); p.line(4, 13, 0, 9, '#5A3B32'); // the tree
    for (const [x, y, rx, ry, c] of [[4, 4, 8, 5, '#C9402F'], [12, 5, 6, 4, '#E4633A'], [2, 9, 4, 2.600, '#E4633A'], [14, 9, 3.500, 2, '#C9402F'], [5, 2, 5, 2.500, '#FF9F5A'], [11, 3.500, 3, 1.600, '#FFC15A'], [3, 6, 2.600, 1.400, '#FF9F5A']]) p.oval(x, y, rx, ry, c);
    // the fox, sitting
    p.oval(24.500, 33, 4.600, 3, '#E4633A'); p.oval(27, 31.500, 2.600, 3.200, '#E4633A'); p.oval(27.500, 28.800, 1.700, 1.700, '#FFF6EA');
    p.poly([[14, 37], [15, 29], [17.500, 25], [21.500, 25], [24, 30], [24.500, 37]], '#E4633A'); p.poly([[17.500, 27], [21, 27], [20.500, 34], [18, 34]], '#FFF6EA');
    p.rect(16, 34, 2, 3, '#4B2A2E'); p.rect(20, 34, 2, 3, '#4B2A2E'); p.oval(23.500, 35, 2.200, 2.200, '#C94F2C');
    p.art(13, 15, 'o.........o oo.......oo oko.....oko okkoooookko ooooooooooo ooooooooooo okkoooookko wwkoooookww wwwwoookwww .wwwwkkwww. ..wwwkkww.. ....www....'.replace('okwww', 'owwww'), { o: '#F0763F', k: '#4B2A2E', w: '#FFF6EA' });
    for (const [x, y, c] of [[2, 37, 0], [8, 36, 1], [11, 38, 2], [27, 37, 1], [5, 39, 1], [24, 39, 0], [18, 38, 2], [29, 35, 0], [1, 33, 2], [12, 31, 0], [10, 20, 1], [15, 13, 0], [27, 15, 1], [11, 26, 2], [22, 22, 0]]) { const k = ['#FFC15A', '#FF9F5A', '#C9402F'][c]; p.dot(x, y, k); p.dot(x + 1, y, k); }
  },
  'Moon base'(p) {
    p.sky(0, 27, ['#0B0D2E', '#131443', '#1F1B5C', '#332673', '#4F3489']);
    const r = random(33); for (let i = 0; i < 30; i++) p.dot((r() * 30) | 0, (r() * 24) | 0, i % 3 ? '#8C9BE0' : '#FFF6EA');
    p.oval(7.500, 8, 5.600, 5.600, '#3F86D8'); p.where((x, y) => Math.hypot(x - 7.5, y - 8) < 5.6 && Math.sin(x * 1.1 + 1) + Math.cos(y * 1.3 + x * .3) > .65, '#6CBF7B'); p.where((x, y) => Math.hypot(x - 7.5, y - 8) < 5.6 && Math.hypot(x - 5.8, y - 6.2) > 6.2, '#265A9E'); p.rect(4, 5, 4, 1, '#FFF6EA'); p.rect(6, 10, 4, 1, '#FFF6EA'); // home, far away
    p.poly([[22, 3], [24.500, 0], [27, 3], [27, 12], [22, 12]], '#FFF6EA'); p.poly([[22, 3], [24.500, 0], [27, 3]], '#E4475E'); p.rect(26, 3, 1, 9, '#B9C2DE'); p.rect(23, 5, 3, 3, '#4B4675'); p.rect(24, 5, 1, 2, '#7FE8E0'); p.poly([[20, 14], [22, 9], [22, 13]], '#E4475E'); p.poly([[29, 14], [27, 9], [27, 13]], '#E4475E'); p.rect(23, 12, 3, 2, '#FFD966'); p.rect(23, 14, 3, 2, '#FF9F5A'); p.rect(24, 16, 1, 3, '#E4475E'); // a rocket coming in
    p.poly([[0, 28], [0, 22], [5, 19], [9, 23], [14, 20], [20, 24], [26, 20], [30, 23], [30, 28]], '#5C5A8C');
    p.poly([[0, 40], [0, 27], [9, 25], [20, 27], [30, 25], [30, 40]], '#A9A6CC'); p.poly([[0, 40], [0, 34], [12, 33], [22, 35], [30, 33], [30, 40]], '#C9C6E4');
    for (const [x, y, w] of [[3, 37, 2.800], [26, 37.500, 2.600], [27, 28, 1.800], [14, 38.500, 2]]) { p.oval(x, y, w, w * .45, '#8583B0'); p.oval(x + .4, y + .3, w * .7, w * .25, '#6E6B9C'); }
    p.where((x, y) => y < 32 && ((x - 9) / 7) ** 2 + ((y - 32) / 8) ** 2 <= 1, '#7FC4E8'); p.where((x, y) => y < 32 && ((x - 9) / 7) ** 2 + ((y - 32) / 8) ** 2 <= 1 && (Math.abs(x - 9) < .6 || (y > 27 && y < 28)), '#FFF6EA'); p.where((x, y) => y < 32 && ((x - 9) / 7) ** 2 + ((y - 32) / 8) ** 2 <= 1 && ((x - 9) / 5.6) ** 2 + ((y - 32) / 6.8) ** 2 > 1, '#FFF6EA'); // the garden dome
    p.oval(6, 30.500, 2, 2.200, '#3F9670'); p.oval(12, 30, 1.800, 2.400, '#6CBF7B'); p.rect(2, 32, 14, 2, '#4B4675'); p.rect(4, 32, 2, 1, '#FFD966'); p.rect(12, 32, 2, 1, '#FFD966');
    p.rect(16, 30, 3, 2, '#E4E8F4'); p.rect(19, 28, 6, 5, '#E4E8F4'); p.rect(19, 27, 6, 1, '#E4475E'); p.rect(20, 29, 2, 2, '#FFD966'); p.rect(23, 29, 1, 4, '#4B4675'); p.rect(22, 21, 1, 6, '#B9C2DE'); p.poly([[19, 19], [24, 24], [19.500, 23.500]], '#FFF6EA'); p.dot(22, 20, '#E4475E');
    p.rect(17, 36, 6, 1, '#FFF6EA'); p.rect(18, 35, 3, 1, '#7FE8E0'); p.rect(21, 34, 1, 2, '#4B4675'); for (const x of [17, 19, 22]) p.dot(x, 37, '#4B4675'); // the buggy
    p.rect(8, 35, 2, 2, '#FFF6EA'); p.rect(8, 35, 2, 1, '#FF9F5A'); p.rect(8, 37, 1, 1, '#B9C2DE'); p.rect(12, 34, 1, 5, '#4B4675'); p.rect(13, 34, 3, 2, '#E4475E');
  },
  'Treehouse'(p) {
    p.sky(0, 31, ['#3B4AA0', '#6C5CB8', '#A871BE', '#E288AE', '#FFB39A', '#FFD9A0']);
    p.oval(4.500, 23, 3.600, 3.600, '#FFF1B8'); for (const [x, y] of [[2, 3], [6, 8], [1, 12], [28, 6], [27, 15], [8, 1]]) p.dot(x, y, '#FFF6EA');
    p.poly([[0, 34], [0, 28], [6, 25.500], [12, 29], [20, 26], [30, 29], [30, 34]], '#7A63A8'); p.poly([[0, 36], [0, 31], [10, 30], [22, 32], [30, 30], [30, 36]], '#4F7F74');
    p.poly([[0, 40], [0, 35], [12, 33.500], [30, 35.500], [30, 40]], '#6CBF7B'); p.where((x, y) => y > 37 && (Math.floor(x) * 3 + Math.floor(y) * 5) % 7 < 2, '#4F9E68');
    p.poly([[14, 38], [15.500, 30], [15, 12], [21, 12], [20.500, 30], [23, 38]], '#7A4B3A'); p.where((x, y) => y > 12 && y < 38 && x > 19 && x < 20 + Math.max(0, y - 31) * .35, '#5A3332'); p.line(16, 22, 9, 17, '#7A4B3A'); p.line(20, 24, 26, 20, '#5A3332');
    for (const [x, y, rx, ry, c] of [[17, 6, 11, 5.500, '#2F7A5B'], [9, 9, 5, 3.600, '#2F7A5B'], [26, 9, 4.500, 3.800, '#2F7A5B'], [14, 4, 7, 3.200, '#4FA06B'], [23, 6, 5, 2.600, '#4FA06B'], [8, 8, 3, 1.800, '#4FA06B'], [12, 3, 3.600, 1.400, '#8FD39A'], [22, 5, 2.600, 1.100, '#8FD39A']]) p.oval(x, y, rx, ry, c);
    p.poly([[8, 13], [16, 8.500], [25, 13]], '#E4475E'); p.rect(7, 13, 19, 1, '#B0305A'); // the house
    p.where((x, y) => x > 9 && x < 24 && y > 14 && y < 22, (x) => x % 3 ? '#D79A62' : '#B07A52'); p.rect(11, 16, 4, 3, '#FFF6EA'); p.rect(12, 16, 2, 3, '#FFD966'); p.rect(18, 16, 3, 6, '#5A3332'); p.dot(20, 19, '#FFD966');
    p.rect(6, 22, 21, 1, '#5A3332'); p.rect(6, 23, 21, 1, '#B07A52'); for (const x of [6, 8, 24, 26]) p.rect(x, 20, 1, 2, '#FFF6EA'); p.rect(6, 19, 3, 1, '#FFF6EA'); p.rect(24, 19, 3, 1, '#FFF6EA');
    p.rect(10, 24, 1, 12, '#FFF6EA'); p.rect(13, 24, 1, 12, '#FFF6EA'); for (let y = 25; y < 36; y += 2) p.rect(11, y, 2, 1, '#F3DDBB'); // the ladder
    p.rect(24, 24, 1, 8, '#F3DDBB'); p.oval(24.500, 33, 2.200, 2.200, '#4B4675'); p.oval(24.500, 33, 1.100, 1.100, '#4F7F74'); // a tyre swing
    [[7, 15, 0], [27, 18, 1], [28, 19, 1], [5, 16, 0]].forEach(([x, y, c]) => p.rect(x, y, 1, 2, c ? '#FFD966' : '#FF9F5A'));
    p.art(2, 34, '..n.n ..nnn n.nwn nnnn. .nnn. .n.n.', { n: '#FF9F5A', w: '#FFF6EA' }); p.dot(28, 36, '#F28AB8'); p.dot(18, 38, '#FFD966'); p.dot(8, 38, '#F28AB8');
  }
};
// ---- which squares of a piece are filled in the puzzle: some of its colours, changed square by square until it can be solved without guessing
const light = c => parseInt(c.slice(1, 3), 16) * .3 + parseInt(c.slice(3, 5), 16) * .6 + parseInt(c.slice(5, 7), 16) * .1;
function piece(art, rnd) {
  const cols = [...new Set(art.flat())].sort((a, b) => light(a) - light(b)), rate = f => {
    const c = N.clues(f.map(r => r.map(v => v ? '#' : '.').join(''))), all = [...c.rows, ...c.cols], runs = all.reduce((n, l) => n + l.length, 0), s = N.solve(c), open = s.ok ? s.grid.flat().filter(v => !v).length : 100;
    return { open, runs, bad: open + all.filter(l => !l.length).length * 5 + Math.max(0, 40 - runs) + all.reduce((n, l) => n + Math.max(0, l.length - 4) * 3, 0) + all.filter(l => l[0] === 10).length * 1.5 };
  };
  let best = null;
  for (let m = 1; m < 2 ** Math.min(cols.length, 9) - 1; m++) { // more than nine colours: the darkest share a choice
    const on = new Set(cols.filter((_, i) => m >> Math.max(0, i - (cols.length - Math.min(cols.length, 9))) & 1)), f = art.map(r => r.map(c => on.has(c))), n = f.flat().filter(Boolean).length; if (n < 35 || n > 72) continue;
    const s = rate(f); if (!best || s.bad < best.bad) best = { ...s, f };
  }
  if (!best) { const f = art.map(r => r.map(() => rnd() < .55)); best = { ...rate(f), f }; }
  const from = best.f; let now = best; const off = f => f.flat().filter((v, i) => v !== from[(i / 10) | 0][i % 10]).length;
  for (let t = 0; t < 6000 && best.bad > 0; t++) {
    const f = now.f.map(r => [...r]); for (let k = 0; k < 1 + (rnd() * 2 | 0); k++) { const y = rnd() * 10 | 0, x = rnd() * 10 | 0; f[y][x] = !f[y][x]; }
    const s = { ...rate(f), f }; if (s.bad + off(f) * .02 <= now.bad + off(now.f) * .02 + (rnd() < .05 ? 1 : 0)) now = s; if (s.bad < best.bad) best = s;
  }
  return { ...best, off: off(best.f) };
}
function build() {
  return Object.entries(PAINT).map(([name, f], k) => {
    const p = canvas(), rnd = random(k + 1); f(p); const cols = [...new Set(p.g.flat())]; if (cols.length > 26) throw Error(`${name}: ${cols.length} colours`);
    const abc = p.g.map(r => r.map(c => String.fromCharCode(97 + cols.indexOf(c)))), notes = [];
    for (let i = 0; i < 12; i++) { const X = i % 3 * 10, Y = (i / 3 | 0) * 10, a = piece(p.g.slice(Y, Y + 10).map(r => r.slice(X, X + 10)), rnd); if (a.open) throw Error(`${name} ${i + 1} can't be solved`); notes.push(`${a.runs}/${a.off}`); a.f.forEach((r, y) => r.forEach((v, x) => { if (!v) abc[Y + y][X + x] = abc[Y + y][X + x].toUpperCase(); })); }
    console.log(name, cols.length, 'colours, groups/changed:', notes.join(' ')); return { name, colors: cols.join(' '), rows: abc.map(r => r.join('')) };
  });
}
if (process.argv[2] === 'look') {
  const l = Object.values(PAINT).map(f => { const p = canvas(); f(p); return p.g; });
  fs.mkdirSync(path.join(__dirname, '../build'), { recursive: true });
  fs.writeFileSync(path.join(__dirname, '../build/murals.svg'), `<svg xmlns="http://www.w3.org/2000/svg" width="${l.length * 32 * 12}" height="${H * 12}" viewBox="0 0 ${l.length * 32} ${H}">${l.map((g, i) => g.map((r, y) => r.map((c, x) => `<path d="M${x + i * 32} ${y}h1.03v1.03h-1.03z" fill="${c}"/>`).join('')).join('')).join('')}</svg>`);
} else fs.writeFileSync(path.join(__dirname, '../assets/web/js/murals.js'), `// The nonogram murals, painted by tools/make-murals.js. A small letter is filled in the puzzle; a capital one only gets its colour when the piece is done.\nconst MURALS = [\n${build().map(m => `  { name: ${JSON.stringify(m.name)}, colors: ${JSON.stringify(m.colors)}, rows: ${JSON.stringify(m.rows.join(' '))} }`).join(',\n')}\n];\nif (typeof module !== 'undefined') module.exports = MURALS;\n`);
