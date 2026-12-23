// Card pictures as SVG strings. 52 by 74 units. A card is 0..51, as in rules/solitaire.js.
const SUIT = [
  'M12 1.500C17 7 21.500 10.500 21.500 14.800c0 2.900-2.200 4.900-4.700 4.900-1.500 0-2.800-.6-3.700-1.700.2 2 .9 3.500 2.400 4.500h-7c1.500-1 2.200-2.500 2.400-4.500-.9 1.100-2.200 1.700-3.700 1.700-2.500 0-4.700-2-4.700-4.900C2.500 10.500 7 7 12 1.500z',
  'M12 22C5 15.500 2 11.800 2 7.900 2 4.700 4.400 2.500 7.200 2.500c2 0 3.800 1 4.800 2.800 1-1.800 2.800-2.800 4.800-2.800C19.600 2.500 22 4.700 22 7.900c0 3.900-3 7.600-10 14.100z',
  'M12 1.800a4.900 4.900 0 0 1 4.200 7.400 4.900 4.900 0 1 1-3 8.300c.1 2 .9 3.900 2.500 5H8.300c1.600-1.100 2.400-3 2.500-5a4.900 4.900 0 1 1-3-8.300A4.900 4.900 0 0 1 12 1.800z',
  'M12 1.200C14 5 17 9 20.500 12 17 15 14 19 12 22.800 10 19 7 15 3.500 12 7 9 10 5 12 1.200z'];
const RANK = ['A', '2', '3', '4', '5', '6', '7', '8', '9', '10', 'J', 'Q', 'K'];
const pip = (s, x, y, w, flip) => `<path d="${SUIT[s]}" transform="translate(${x - w / 2} ${y - w / 2}) scale(${w / 24})${flip ? ' rotate(180 12 12)' : ''}"/>`;
const L = 20, M = 30, R = 40;
const PIPS = [0, [[M, 20], [M, 58]], [[M, 20], [M, 39], [M, 58]], [[L, 20], [R, 20], [L, 58], [R, 58]], [[L, 20], [R, 20], [M, 39], [L, 58], [R, 58]],
  [[L, 20], [R, 20], [L, 39], [R, 39], [L, 58], [R, 58]], [[L, 20], [R, 20], [M, 29.5], [L, 39], [R, 39], [L, 58], [R, 58]],
  [[L, 20], [R, 20], [M, 29.5], [L, 39], [R, 39], [M, 48.500], [L, 58], [R, 58]], [[L, 17], [R, 17], [L, 31], [R, 31], [M, 39], [L, 47], [R, 47], [L, 61], [R, 61]],
  [[L, 17], [R, 17], [M, 24], [L, 31], [R, 31], [L, 47], [R, 47], [M, 54], [L, 61], [R, 61]]];
// Half a court figure, drawn above the middle line; the card shows it twice, once upside down.
function court(r, s, a, b, skin, hair) {
  const hat = r === 12 ? `<path d="M23 17l-1.500-8 4.500 3.500L30 7l4 5.500 4.500-3.500-1.500 8z" fill="#E9B949"/><circle cx="30" cy="7" r="1.300" fill="#E9B949"/>`
    : r === 11 ? `<path d="M22.500 17.500c-1-5 2-8 7.500-8s8.500 3 7.500 8c-2-3-4-4-7.500-4s-5.500 1-7.500 4z" fill="#E9B949"/><circle cx="30" cy="10" r="1.700" fill="${a}"/>`
    : `<path d="M22 16.500c0-4 3-6.500 8-6.500 4.500 0 8 2 8.500 6.500z" fill="${a}"/><path d="M37 14c3-1 4-4 3-7-3 1-5 4-4.500 7z" fill="#E9B949"/>`;
  const locks = r === 11 ? `<path d="M23 17c-2 5-2 9-3 12h20c-1-3-1-7-3-12z" fill="${hair}"/>` : `<path d="M24 17c-1 3-1 6 0 8h12c1-2 1-5 0-8z" fill="${hair}"/>`;
  const beard = r === 12 ? `<path d="M25.500 22c.5 6 2.500 8 4.500 8s4-2 4.500-8c-2 1.500-7 1.500-9 0z" fill="${hair}"/>` : '';
  return `<path d="M15 39c0-7 5-11 11-12h8c6 1 11 5 11 12z" fill="${a}"/><path d="M26 27l4 12 4-12z" fill="${b}"/><path d="M18 39c0-4 2-7 5-9M42 39c0-4-2-7-5-9" stroke="${b}" stroke-width="1.600" fill="none"/>${locks}<ellipse cx="30" cy="20.500" rx="4.900" ry="5.900" fill="${skin}"/>${beard}<path d="M27.700 20.300h1.200M31.100 20.300h1.200" stroke="#2A2230" stroke-width="1"/>${hat}`;
}
const FACE = { bg: '#FCFBF7', line: '#C9C6BC', ink: ['#1A1D29', '#C81E3A'], a: ['#2B3A78', '#B3243C'], b: ['#8FB4E8', '#F2B8A0'], panel: '#F3EFE3' };
let uid = 0;
function cardFace(c) {
  const f = FACE, s = (c / 13) | 0, r = c % 13, k = s % 2, ink = f.ink[k];
  const box = `<rect x=".4" y=".4" width="51.200" height="73.200" rx="5" fill="${f.bg}" stroke="${f.line}" stroke-width=".8"/>`;
  const word = (x, y, z, a) => `<text x="${x}" y="${y}" font-size="${z}" text-anchor="${a || 'start'}" font-family="Jost,sans-serif" font-weight="600" letter-spacing="${r === 9 ? -z * .09 : 0}">${RANK[r]}</text>`;
  let g;
  g = word(8.200, 15.500, 15.500, 'middle') + pip(s, 8.200, 22.500, 9.500);
  if (r > 9) {
    const id = 'h' + uid++, fig = court(r, s, f.a[k], f.b[k], '#F6D9BF', ['#5B3B28', '#8A4A22', '#2F2A35', '#C08A3A'][s]);
    g += `<rect x="15" y="6" width="33" height="62" rx="2.500" fill="${f.panel}" stroke="${ink}" stroke-opacity=".35" stroke-width=".6"/><clipPath id="${id}"><rect x="15.300" y="6" width="32.400" height="31"/></clipPath><g clip-path="url(#${id})">${fig}</g><g transform="rotate(180 31.500 37)"><g clip-path="url(#${id})">${fig}</g></g>` + pip(s, 20, 12, 7) + pip(s, 43, 62, 7, 1);
  } else if (!r) g += pip(s, 30, 40, 26);
  else g += PIPS[r].map(([x, y]) => pip(s, x + 1, y - 1, 10.500, y > 41)).join('');
  return `<svg viewBox="0 0 52 74" aria-hidden="true">${box}<g fill="${ink}">${g}</g></svg>`;
}
function cardBack() {
  const id = 'b' + uid++;
  return `<svg viewBox="0 0 52 74" aria-hidden="true"><defs><linearGradient id="${id}" x1="0" y1="0" x2="1" y2="1"><stop stop-color="#1B2A57"/><stop offset=".55" stop-color="#2F3F7E"/><stop offset="1" stop-color="#6E5FA6"/></linearGradient><clipPath id="${id}c"><rect x="3.500" y="3.500" width="45" height="67" rx="3"/></clipPath></defs><rect x=".4" y=".4" width="51.200" height="73.200" rx="5" fill="#F3F4F8" stroke="#A9B0C4" stroke-width=".8"/><g clip-path="url(#${id}c)"><rect width="52" height="74" fill="url(#${id})"/><path d="M31 24a12 12 0 1 0 6 19 10 10 0 0 1-6-19z" fill="#F4E9C8"/>${[[12, 14], [40, 18], [15, 58], [38, 60], [27, 11], [42, 34], [10, 36], [26, 65]].map(([x, y], i) => `<path d="M${x} ${y - 2.400}l.6 1.800 1.800.6-1.800.6-.6 1.800-.6-1.800-1.800-.6 1.800-.6z" fill="#fff" opacity="${i % 2 ? .6 : .95}"/>`).join('')}</g></svg>`;
}
// For small cards, where only the top edge shows: a large rank and suit, and one big pip.
function cardFaceSmall(s, r) {
  const f = FACE, ink = f.ink[s % 2];
  return `<svg viewBox="0 0 52 74" aria-hidden="true"><rect x=".4" y=".4" width="51.200" height="73.200" rx="5" fill="${f.bg}" stroke="${f.line}" stroke-width="1"/><g fill="${ink}"><text x="${r === 9 ? 2 : 4}" y="26" font-size="29" font-family="Jost,sans-serif" font-weight="600" letter-spacing="${r === 9 ? -2.600 : 0}">${RANK[r]}</text>${pip(s, 39, 16, 18)}${pip(s, 26, 52, 32)}</g></svg>`;
}
