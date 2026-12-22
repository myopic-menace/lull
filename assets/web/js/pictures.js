// The nonogram pictures. One letter is one colour, "." is empty. A row shorter than the picture is wide is its left half, and is mirrored.
// Each must be solvable without guessing: test/pictures.test.js checks it. Names are saved as solved, so don't rename them.
(function (root) {
  const COLOR = { r: '#E4475E', w: '#FFF6EA', c: '#F3DDBB', g: '#6CBF7B', o: '#FF9F5A', k: '#4B4675', b: '#4F8FE0', s: '#C9D3EA', p: '#B49BFF', y: '#FFD966', n: '#B07A52', v: '#F28AB8' };
  const RAW = {
    5: {
      Heart: '.r. rrr rrr .rr ..r', House: '..r .rr rrr .cc .ck', Tree: '..g .gg ggg ..n ..n', Boat: '..w.. ..ww. ..www ..n.. nnnnn', Duck: '.yy.. okyy. .yyyy yyyyy .yyy.',
      Toadstool: '.rr rrr rwr ..c ..c', Note: '.pppp .p..p .p..p pp.pp pp.pp', Kitten: 'oo. ooo oko ooo .oo', Cup: 'sssss ssss. sssss ssss. .ss..'
    },
    10: {
      Mushroom: '...rrrr... ..rrwrrr.. .rwrrrrwr. rrrrwrrrrr rrwrrrrwrr rrrrrrrrrr ...cccc... ...cccc... ...cccc... gggccccggg',
      Fish: '....oo.... ...oooo..o ..ooooo.oo .ookooooo. ooooooooo. .oooooooo. ..ooooo.oo ...ooo...o ....o..... bbbbbbbbbb',
      Mug: '..s..s.... ...s..s... ..s..s.... pppppppp.. ppppppppp. pppppppp.p pppppppp.p ppppppppp. .pppppp... cccccccccc',
      Cat: 'oo... oo... ooooo ooooo okooo ooooo oooov .oooo ..ooo ...oo', Cottage: '....r ...rr ..rrr .rrrr rrrrr .cccc .cbcc .cbcn .cccn ggggg',
      Rocket: '....r ...rr ...ww ...bb ...bb ...ww ..rww .rrww .rrww ...oo', Pine: '....y ....g ...gg ..ggg ...gg ..ggg .gggg ggggg ....n ....n',
      Robot: '....r ....s .ssss .sbss .ssss .sskk ..sss sssss s.sss ..s..', Owl: 'n.... nn.nn nwwnn nwkwn nwwno nnnno nnccc nnccc nnncc ..o..',
      Ladybird: '...kk ..kkk .rrrk .rkrk rrrrk rrkrk rkrrk rrrrk .rkrk ..rrk', Anchor: '....b ...b. ....b ..bbb ....b b...b bb..b b...b .bb.b ..bbb',
      'Ice cream': '...vv ..vvv .vvvv .vvvv .vvvv .cccc ..ccc ...cc ...cc ....c', Crab: 'rr... r.r.. rr..k .r.rr .rrrr rrrrr .rrrr rrrrr r.rrr ..r..',
      Butterfly: 'p.... ppp.k ppwpk pppwk ppppk ..vvk .vvvk vvwvk vvv.k .v...', Penguin: '...kk ..kkk ..kwk ..kko .kkww .kwww .kwww kkwww ..kww ..oo.',
      Snowman: '...kk ...kk ..kkk ...ww ...wo ..rrr ..www .wwwk .wwww ..www', Flower: '...vv ..vvv .vvyy .vvyy ..vvv ...vv ....g .gg.g ..ggg ....g',
      Sailboat: '....w..... ....ww.... ....www... ....wwww.. ....wwwww. ....n..... nnnnnnnnnn .nnnnnnnn. ..nnnnnn.. bbbbbbbbbb',
      Whale: '.......b.b ........b. ..bbbb..b. .bbbbbb.bb bkbbbbbbbb bbbbbbbbb. wwwbbbbbb. .wwwbbbb.. ..wwbbb... .....b....',
      Duckling: '...yyy.... ..yykyy... .oyyyyy... oooyyyy... ...yyy...y ..yyyyyyyy .yyyyyyyyy .yyyyyyyy. ..yyyyyy.. bbbbbbbbbb',
      Cactus: '....gg.... ....gg..g. .g..gg..g. .g..gg..g. .g..ggggg. .ggggg.... ....gg.... ....gg.... ..oooooo.. ...oooo...',
      Moon: '...yyyy... ..yyyyy... .yyyy..... .yyy....y. yyy....... yyy....... .yyy...... .yyyy...y. ..yyyyyyy. ...yyyyy..',
      Umbrella: '....p..... ..ppppp... ppppppppp. ppppppppp. p..p.p..p. ....n..... ....n..... ....n.n... ....n.n... .....n....',
      Apple: '.....n.... ....ngg... ..rrngrr.. .rrrrrrrr. rrwrrrrrrr rwrrrrrrrr rrrrrrrrrr .rrrrrrrr. ..rrrrrr.. ...rr.rr..',
      Candle: '....y ....o ...oo ....y ....k ..ccc ..cwc ..ccc ..ccc .nnnn', Car: '...rrrrr.. ..rrbrbr.. ..rbbrbbr. .rrrrrrrrr rrrrrrrrrr yrrrrrrrrr rrrrrrrrrr .kkk..kkk. .ksk..ksk. gggggggggg'
    },
    15: {
      Fox: 'o....... oo...... owo..... owwo..oo owwooooo oooooooo oooooooo ookkoooo ookkoooo wooooooo wwwooooo wwwwwooo ..wwwwok ...wwwkk .....www',
      'Hot air balloon': '.....rrr ...rrrww ..rrrwww .rrrrwww .rrrrwww .rrrrwww .rrrrwww ..rrrwww ..rrrwww ...rrrww ....rrww .....n.. .....n.. .....nnn .....nnn',
      Castle: '.......r .......r s.s....n sss.s.ss sss.ssss sks.ssss sss.sskk sssssskk ssssssss ssssssss sskssnnn ssksnnnn ssssnnnn ssssnnnn gggggggg',
      Octopus: '.....ppp ....pppp ...ppppp ...ppppp ...pwkpp ...pwkpp ...ppppp ....pppp ..pppppp .pp.pppp pp.pp.pp p..p..pp pp.pp..p .p..p... ....pp..',
      Lighthouse: '.......r ......rr ......yy .....kkk ......ww ......rr ......rr ......ww .....www .....rrr .....rrr .....www ....wwww ..nnnnnn bbbbbbbb',
      Cake: '.......o .......y .......w ...wwwww ...vvvww ...vvvvv .wwwwwww .wwvwwvw .vvvvvvv .vvvvvvv wwwwwwww wvwwvwwv vvvvvvvv vvvvvvvv ssssssss'
    }
  };
  const full = (r, n) => { return r.length === n ? r : r + [...r.slice(0, n - r.length)].reverse().join(''); };
  const LIST = Object.entries(RAW).flatMap(([n, l]) => Object.entries(l).map(([name, t]) => ({ name, size: +n, art: t.split(' ').map(r => full(r, +n)) })));
  const api = { LIST, COLOR };
  if (typeof module !== 'undefined') module.exports = api; else root.Pictures = api;
})(this);
