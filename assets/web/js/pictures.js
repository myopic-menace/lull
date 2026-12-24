// The nonogram pictures. One letter is one colour, "." is empty. A row shorter than the picture is wide is its left half, and is mirrored.
// A capital letter is a square that stays empty in the puzzle and only gets its colour when the picture is done.
// Each must be solvable without guessing: test/pictures.test.js checks it. Names are saved as solved, so don't rename them.
(function (root) {
  const COLOR = { r: '#E4475E', w: '#FFF6EA', c: '#F3DDBB', g: '#6CBF7B', o: '#FF9F5A', k: '#4B4675', b: '#4F8FE0', s: '#C9D3EA', p: '#B49BFF', y: '#FFD966', n: '#B07A52', v: '#F28AB8' };
  const RAW = {
    5: {
      Heart: '.r. rrr rrr .rr ..r', House: '..r .rr rrr .cc .ck', Tree: '..g .gg ggg ..n ..n', Boat: '..w.. ..ww. ..www ..n.. nnnnn', Duck: '.yy.. oKyy. .yyyy yyyyy .yyy.',
      Toadstool: '.rr rrr rWr ..c ..c', Note: '.pppp .p..p .p..p pp.pp pp.pp', Kitten: 'oo. ooo oKo ooo .oo', Cup: 'sssss ssss. sssss ssss. .ss..',
      Star: '..y yyy yyy .yy y..', Skeleton: '.ww wKw www .ww .w.',
      Plane: '..s ..s sss ..s .ss', Sweet: 'v.. vvv .vW vvv v..',
      Lamp: '.yy yyy ..n ..n .nn', Beetle: 'k.k .gg kgg .gg k.k',
      Ring: '.bb ..b .yy y.. .yy', Ghostling: '.ww wKw www www w.w',
      Flag: 'nrrr. nrrrr nrrr. n.... n....', Bird: '.bb.. okb.. .bbbb .bbbb ..o..',
      Sprout: 'gg. ggg .gg ..g ..g',
      'Little crown': '..y y.y yyy yyy yyy', 'Candy cane': '.rwr. .w.w. .r... .w... .r...',
      'Little fish': '..bb. b.bbb bbbkb b.bbb ..bb.', Spade: '..k .kk kkk ..k .kk'
    },
    10: {
      Mushroom: '...rrrr... ..rrWrrr.. .rWrrrrWr. rrrrWrrrrr rrWrrrrWrr rrrrrrrrrr ...cccc... ...cccc... ...cccc... gggccccggg',
      Fish: '....oo.... ...oooo..o ..ooooo.oo .ookooooo. ooooooooo. .oooooooo. ..ooooo.oo ...ooo...o ....o..... bbbbbbbbbb',
      Mug: '..s..s.... ...s..s... ..s..s.... pppppppp.. ppppppppp. pppppppp.p pppppppp.p ppppppppp. .pppppp... cccccccccc',
      Cat: 'oo... oo... ooooo ooooo oKooo ooooo oooov .oooo ..ooo ...oo', Cottage: '....r ...rr ..rrr .rrrr rrrrr .cccc .cBcc .cBcN .cccN ggggg',
      Rocket: '....r ...rr ...ww ...bb ...bb ...ww ..rww .rrww .rrww ...oo', Pine: '....y ....g ...gg ..ggg ...gg ..ggg .gggg ggggg ....n ....n',
      Robot: '....r ....s .ssss .sBss .ssss .ssKK ..sss sssss s.sss ..s..', Owl: 'n.... nn.nn nWWnn nWkWn nWWno nnnno nnCCC nnCCC nnnCC ..o..',
      Ladybird: '...kk ..kkk .rrrk .rkrk rrrrk rrkrk rkrrk rrrrk .rkrk ..rrk', Anchor: '....b ...b. ....b ..bbb ....b b...b bb..b b...b .bb.b ..bbb',
      'Ice cream': '...vv ..vvv .vvvv .vvvv .vvvv .cccc ..ccc ...cc ...cc ....c', Crab: 'rr... r.r.. rr..k .r.rr .rrrr rrrrr .rrrr rrrrr r.rrr ..r..',
      Butterfly: 'p.... ppp.k ppWpk pppWk ppppk ..vvk .vvvk vvWvk vvv.k .v...', Penguin: '...kk ..kkk ..kWk ..kko .kkWW .kWWW .kWWW kkWWW ..kWW ..oo.',
      Snowman: '...kk ...kk ..kkk ...ww ...wo ..rrr ..www .wwwk .wwww ..www', Flower: '...vv ..vvv .vvyy .vvyy ..vvv ...vv ....g .gg.g ..ggg ....g',
      Sailboat: '....w..... ....ww.... ....www... ....wwww.. ....wwwww. ....n..... nnnnnnnnnn .nnnnnnnn. ..nnnnnn.. bbbbbbbbbb',
      Whale: '.......b.b ........b. ..bbbb..b. .bbbbbb.bb bkbbbbbbbb bbbbbbbbb. wwwbbbbbb. .wwwbbbb.. ..wwbbb... .....b....',
      Duckling: '...yyy.... ..yykyy... .oyyyyy... oooyyyy... ...yyy...y ..yyyyyyyy .yyyyyyyyy .yyyyyyyy. ..yyyyyy.. bbbbbbbbbb',
      Cactus: '....gg.... ....gg..g. .g..gg..g. .g..gg..g. .g..ggggg. .ggggg.... ....gg.... ....gg.... ..oooooo.. ...oooo...',
      Moon: '...yyyy... ..yyyyy... .yyyy..... .yyy....y. yyy....... yyy....... .yyy...... .yyyy...y. ..yyyyyyy. ...yyyyy..',
      Umbrella: '....p..... ..ppppp... ppppppppp. ppppppppp. p..p.p..p. ....n..... ....n..... ....n.n... ....n.n... .....n....',
      Apple: '.....n.... ....ngg... ..rrngrr.. .rrrrrrrr. rrWrrrrrrr rWrrrrrrrr rrrrrrrrrr .rrrrrrrr. ..rrrrrr.. ...rr.rr..',
      Candle: '....y ....o ...oo ....y ....k ..ccc ..cwc ..ccc ..ccc .nnnn', Car: '...rrrrr.. ..rrBrBr.. ..rBBrBBr. .rrrrrrrrr rrrrrrrrrr yrrrrrrrrr rrrrrrrrrr .kkk..kkk. .kSk..kSk. gggggggggg',
      Rabbit: '.ww.. .wV.. .wV.. .wwww wwwww wwKww wwwwV wwwwK .wwww ..www', Bear: 'nn... nnnn. .nnnn nnnnn nnknn nnnCC nnCCk nnCCC .nCCC ..nnn',
      Frog: '.gg.. ggKg. gggg. .gggg ggggg gKggg ggKKK .gggg ggggg gg.gg', Panda: 'kk... kkww. .wwww wwwww wkkww wkkww wwwwk wwwww .wwww ..www',
      Piglet: 'v.... vvvv. .vvvv vvvvv vvkvv vvvPP vvvPk vvvPP .vvvv ..vvv', Bee: '...k. ....k ...kk ss.yy sssyy .sskk ..syy ...kk ...yy ....k',
      Spider: '..k.. .k..k .k.kk ..kkk kkkrk ..kkk .kkkk k..kk k.k.. ..k..', Ghost: '...ww ..www .wwww .wkkw .wkkw .wwww .wwwk .wwww .wwww .w.ww',
      Pumpkin: '....g ....g .oooo ooooo ooKoo oKKoo ooooo ooKKK .oooo ..ooo', Acorn: '....n ....n ..nnn .nnnn nnnnn .oooo .oooo ..ooo ...oo ....o',
      Crown: '....r o...y y...y yy..y yy.yy yyyyy yyyyy yryyb yyyyy yyyyy', Trophy: 'yyyyy y.yyy y.yyy y.yyy .yyyy ...yy ....y ....y ...nn ..nnn',
      Key: '..yyyy.... .yy..yy... .yy..yy... ..yyyy.... ...yy..... ...yy..... ...yyyy... ...yy..... ...yyyy... ...yy.....', 'Light bulb': '...yy ..yyy .yyyy .yywyyyyy. .yywyyyyy. .yyyy ..yyy ...ss ...ss ....s',
      Bell: '....y ...yy ..yyy ..yyy ..yyy .yyyy .yyyy yyyyy yyyyy ....o', Present: '.rr.. .r.r. ..rrr ppprr ppprr rrrrr ppprr ppprr ppprr ppprr',
      Hourglass: 'nnnnn .s... .syyy ..syy ...sy ...sy ..s.y .s..y .syyy nnnnn', Cherries: '......ggg. .....gggg. ....g.gg.. ...g..g... ...g..g... .rrr..rrr. rrrrrrrrrr rWrrrrWrrr rrrrrrrrrr .rrr..rrr.',
      Strawberry: '....g .gggg ..ggg rrgrr rYrrY rrrrr rYrrY .rrrr ..rrY ....r', Pear: '....n ....g ...gg ...gg ..ggg .gggg .gwgggggg. .gggg .gggg ..ggg',
      Carrot: '..g.g ...gg ....g ..ooo ..ooo ..ooo ...oo ...oo ....o ....o', Pineapple: '..g.g ...gg ..ggg ..yyy .yoyy .yyoy .yoyy .yyoy .yyyy ..yyy',
      Watermelon: 'grrrr grKrr grrrr grrrK gWrrr .grKr .gWrr ..gWr ...gW ....g', Burger: '..ooo .oyoo ooooy ooooo ggggg rrrrr nnnnn yyyyy ooooo .oooo',
      Cupcake: '....r ...vv ..vvv .vvvv .vWvv vvvvv vvvvv .nOnn .nOnn ..nOn', Pizza: 'ooooo ooooo yyyyy .yRRyyyyy. .yRRyyRRy. .yyyyyRRy. ..yyy ..yyRRyy.. ...yy ....y',
      Teapot: '.....p.... ...ppppp.. p.ppppppp. pppppppppp ppVpppVp.p .pVpppVp.p ..ppppppp. ..ppppppp. ...ppppp.. ..ppppppp.', 'Open book': 'www.. wwwww w..ww wwwww w..ww wwwww w..ww wwwww wwwww ..www',
      Camera: '...kk .kkkk kkkkk kYkSk kkSSb kkSbb kkSbb kkSSb kkkkk .kkkk', 'Alarm clock': 'rrr....rrr rr......rr ..rrrrrr.. .rrWWWWrr. .rWWkWWWr. .rWWkWWWr. .rWWkkkWr. .rrWWWWrr. ..rrrrrr.. .rr....rr.',
      Headphones: '..ppp .pppp pp... p.... p.... vv... vvv.. vvv.. vvv.. .v...', Sun: '....y .y..y ..yyy .yyyy yyyyy yyyyy .yyyy ..yyy .y..y ....y',
      Rain: '...sss.... ..sssss... .ssssssss. ssssssssss ssssssssss .ssssssss. ..b..b..b. ..b..b..b. .b..b..b.. .b..b..b..', Snowflake: 'b...b bb..b .bb.b ..bbb bbbbb bbbbb ..bbb .bb.b bb..b b...b',
      'Gold star': '....y ....y ...yy yyyyy .yyyy ..yyy ..yyy .yyyy .yy.. yy...', Planet: '.......yyy ..ooooo.yy .ooooooyy. .oooooyyo. .ooooyyoo. .oooyyooo. .ooyyoooo. .yyoooooo. yy.ooooo.. yyy.......',
      'Flying saucer': '...bb ..bsb ..bbb .ssss sssss sysys .ssss ..y.. .yy.y .y..y', Submarine: '.....yy... .....y.... ....yyy... ....yyy... .yyyyyyyy. yyyyyyyyyy yybyybyyby yyyyyyyyyy .yyyyyyyy. bbbbbbbbbb',
      Truck: 'rrrrrr.... rrrrrr.... rrrrrrbbb. rrrrrrbsbb rrrrrrbsbb rrrrrrbbbb rrrrrrbbbb kkkkkkkkkk .kk...kkk. .kk....kk.', Tent: '....n ....o ...oo ...oo ..ooo ..ooK .oooK .ooKK ooKKK ggggg',
      Lion: '..ooo .oooo ooNyy oNyyy oNKyy oNyyy oNyyK ooNyy .oooo ..ooo', Koala: 'sss.. sVsss sssss .ssss .sKss .ssKK .ssKK .ssss ..sss ...ss',
      Turtle: '....g .g.gg .gggg ..nnn .nnon .nonn ..nnn .gnnn .g.nn ....g', Snail: '..nnnn.... .nOOOOn... nOnnnnOn.y nOnOnnOnyy nOnnOOnOyy nOOOOnnOyy .nnnnnn.yy ..yyyyyyyy yyyyyyyyy. yyyyyyyy..',
      Swan: '..www..... .okwww.... .o..ww.... ....ww..w. ...ww..www ...wwwwwww ..wwwwwwww ..wwwwwwww ...wwwwww. bbbbbbbbbb', Dinosaur: '.....gggg. .....gkggg .....ggggg .....ggg.. g...gggg.. gg.ggggg.. gggggg.g.. .ggggg.... ..gg.gg... ..g...g...',
      Puppy: '..ccc nnccc nnccc nnKcc nnccc nnwwK n.www ..wwr ...wr ....r', Chick: '....y ...yy ..yyy .yyyy .yKyy .yyyo .yyyy yyyyy .yyyy ..oo.',
      Tulip: 'vv..v vv.vv vvvvv vvvvv .vvvv ..vvv gg..g ggg.g .gggg ..ggg', Volcano: '..r.r ...rO ....r ...rr ..nrO ..nnr .nnnr .nnnn nnnnn nnnnn',
      'T-shirt': '.bb.. bbbb. bbbbb bbbbb b.bbb ..bby ..bbb ..bbb ..bbb ..bbb', 'Wizard hat': '....p ....p ...pp ...pp ..pyp ..ppp .pppy .yyyy ppppp ppppp',
      Balloon: '..rrr .rwrrrrrr. .rwrrrrrr. .rrrr .rrrr ..rrr ...rr ....r ....n ....n', Gem: '..bbb .bSbb bSSbb bbbbb .bbbb .bbbb ..bbb ...bb ...bb ....b',
      Padlock: '..sss .ss.. .s... .s... yyyyy yyyyy yyyyK yyyyK yyyyy yyyyy', Magnet: 'sss.. sss.. rrr.. rrr.. rrr.. rrr.. rrrr. rrrrr .rrrr ..rrr',
      Television: 'k.... kk... .kk.. kkkkk kBBBB kBsBB kBBBB kBBBB kkkkk .kk..', 'Little alien': '..ggg .gggg ggggg gKKgg gKKKg ggKKg .gggg .gggg ..gKK ...gg',
      Popcorn: '...ww .wyww wwwyw wywww rrrrr .rwrw .rwrw .rwrw ..wrw ..wrr', Lollipop: '..pppppp.. .pwwwwwwp. .pwppppwp. .pwpwwpwp. .pwpwpppp. .pwpwwwwp. ..pppppp.. ....ss.... ....ss.... ....ss....',
      Kite: '....ry.... ...rryy... ..rrryyy.. .rrrryyyy. .bbbbgggg. ..bbbggg.. ...bbgg... ....bg.... ....n..... .....n....', Banana: '.......nn. .......yy. ......yyy. ......yyy. .....yyyy. ....yyyyy. n.yyyyyy.. yyyyyyyy.. .yyyyyy... ...yyy....',
      'Fried egg': '...wwww... .wwwwwww.. .wwyyyyww. wwyywyywww wwyyyyyyww wwyyyyyyw. .wwyyyyww. .wwwwwwwww ...wwwwww. ....www...', Mitten: '..rrrr.... .rrrrrr... .rwrwrr... .rrrrrr.rr .rwrwrrrrr .rrrrrrrrr .rrrrrrrr. .rrrrrrr.. .wwwwww... .wwwwww...',
      Train: '.s........ ..s...rrrr .kk...rBBr .kk...rBBr .bbbbbbrrr bbbbbbbrrr bbbybbbrrr bbbbbbbrrr .kk.kk.kk. .kk.kk.kk.', Cheese: '........yy ......yyyy ....yyyyyy ..yyyyyyyy yyyyyyyyyy yyOOyyyyyy yyOOyyyOyy yyyyyyyyyy yyyyOyyyyy yyyyyyyyyy',
      'Rain boot': '...bbbbb.. ...bbbbb.. ...ssssb.. ...bbbbb.. ...bbbbb.. ...bbbbb.. .bbbbbbb.. bbbbbbbbb. bbbbbbbbb. kkkkkk.kk.', Avocado: '...gg ..ggc .ggcc .gccc ggcnn gcnnn gcnnn gccnn .gccc ..ggg',
      Guitar: '........kk .......nnk ......nn.. .....nn... .oooon.... ooooooo... ookkooo... ookkooo... oooooo.... .oooo.....', Dice: 'wwwww wKKww wKKww wwwww wwwwK wwwwK wwwww wKKww wKKww wwwww',
      'Paint palette': '...nnnnn.. ..nrrnbbn. .nnrrnbbnn nnnnnnnnnn nyynnnnggn nyynnnnggn nnnnnnnnnn .nnvvn..nn ..nvvn..n. ...nnnnn..'
    },
    15: {
      Fox: 'o....... oo...... owo..... owwo..oo owwooooo oooooooo oooooooo ooKKoooo ooKKoooo wooooooo wwwooooo wwwwwooo ..wwwwoK ...wwwKK .....www',
      'Hot air balloon': '.....rrr ...rrrww ..rrrwww .rrrrwww .rrrrwww .rrrrwww .rrrrwww ..rrrwww ..rrrwww ...rrrww ....rrww .....n.. .....n.. .....nnn .....nnn',
      Castle: '.......r .......r s.s....N sss.s.ss sss.ssss sKs.ssss sss.ssKK ssssssKK ssssssss ssssssss ssKssNNN ssKsNNNN ssssNNNN ssssNNNN gggggggg',
      Octopus: '.....ppp ....pppp ...ppppp ...ppppp ...pwkpp ...pwkpp ...ppppp ....pppp ..pppppp .pp.pppp pp.pp.pp p..p..pp pp.pp..p .p..p... ....pp..',
      Lighthouse: '.......r ......rr ......yy .....kkk ......ww ......rr ......rr ......ww .....www .....rrr .....rrr .....www ....wwww ..nnnnnn bbbbbbbb',
      Cake: '.......o .......y .......w ...wwwww ...vvvww ...vvvvv .wwwwwww .wwvwwvw .vvvvvvv .vvvvvvv wwwwwwww wvwwvwwv vvvvvvvv vvvvvvvv ssssssss',
      Oak: '.....ggg ...ggggg ..gggggg .ggggggg .gggRggg gggggggg ggRggggR gggggggg .ggggRgg .ggggggg ..ggg.nn ......nn ......nn .....nnn gggggggg', Jellyfish: '.....vvv ...vvvvv ..vvvvvv .vvpvvvv .vpvvvvv vvpvvvpv vvvvvvvv vvvvvvvv v.v.v.vv ..p.p.p. ..p..p.p .p..p..p .p...p.p ..p.p... .....p..',
      Farmhouse: '.......r ......rr .....rrr ....rrrr ...rrrrr ..rrrrrr .rrrrrrr rrrrrrrr .ccccccc .cBBcccc .cBBccNN .cccccNN .cccccNN .cccccNy gggggggg', 'Toy robot': '.......r .......s ...sssss ...sssss ...sbbss ...sbbss ...sssss ...sskkk .....sss .sssssss .s.sssrr .s.sssry .k.sssss ....ss.. ...kkk..',
      'Teddy bear': '.nn..... nnnn.nnn nnnnnnnn .nnnnnnn .nnkknnn .nnkknCC .nnnnCCC .nnnnCCk ..nnnCCC ...nnnnn .nnnnCCC nnnnCCCC nnnnCCCC .nnnCCCC .nnnn.nn', 'Frog prince': '.....y.y .....yyy .gg..yyy gggggggg gwwggggg gwKggggg gggggggg gggggggg gKgggggg ggKKKKKK .ggggggg ..gggCCC .ggggCCC ggg.gCCC ggg..ggg',
      Sunflower: '.....y.y ...yyyyy ..yyyyyy .yyyynnn .yyynnnn ..yynnnn .yyynnnn ..yyynnn ...yyyyy .....y.y .......g ..gg...g .ggggg.g ...ggggg .......g', 'Moon rocket': '.......r ......rr ......ww .....www .....wbb .....wbb .....www .....www ....rwww ...rrwww ..rrrwww ..rr.sss .....ooo ......yo .......y',
      Monarch: 'pp....k. pppp...k pppppp.k pVVpppkk pVwVppkk pVVVppkk ppppppkk .ppppppk ..VVVVpk .VVVVVVk .VyVVVVk .VVVVV.k ..VVV..k ...V...k .......k', 'Wise owl': 'nn...... nnnn..nn nnnnnnnn nnWWWnnn nWWWWWnn nWWkkWnn nWWkkWno nnWWWnoo .nnnnnno .nnncccc .nnccncc .nncnccn .nnncccc ..nnnccc ...oo...',
      'Emperor penguin': '.....kkk ....kkkk ...kkkkk ...kwwkk ...kwkwk ...kwwoo ...kwwwo ..kkwwww .kkwwwww kkkwwwww k.kwwwww ..kwwwww ..kkwwww ...kkwww ...ooo..', 'Snow globe': '.....sss ...ssbbb ..sbbWbb .sbbbbbG .sbWbbGG sbbbbGGG sbbbbbGG sbWbbGGG sbbbGGGG .sbbbbbn .sWWWWWW ..sWWWWW ...rrrrr ..rrrrrr ..rrrrrr',
      Elephant: '....ssss ..ssssss ssssssss sVVsssss sVVsksss sVVsssss sVVsssss ssssssss .sssssss ....ssss ....wsss ....w.ss ......ss ......ss .......s', 'Pirate ship': '.......r .......n ....wwwn ...wwwwn ...wwwwn ....wwwn .......n ..wwwwwn .wwwwwwn .wwwwwwn ..wwwwwn n......n nnnnnnnn .nnnnnnn bbbbbbbb',
      'Tabby cat': 'o....... oo...... ooo..... oNooooNo oooooooo oooNooNo oooooooo oGGKoooo oGGKoooo oooooooo SSooooVV oooooooK SSooKKKK .ooooooo ..oooooo', 'Royal crown': '.......y y......y y.....yy yy....yy yy...yyy yyy..yyy yyyy.yyy yyyyyyyy yyyyyyyy yRyybyyR yyyyyyyy yyyyyyyy wKwKwKwK wwwwwwww KwKwKwKw',
      Lantern: '.......k ......kk .....k.. ....rrrr ...rrrrr ..rryrry .rryyryy .rryyryy .rryyryy .rryyryy ..rryrry ...rrrrr ....kkkk ......yy .......y', 'Strawberry patch': '.......g ..gg..gg ...ggggg .rrgggrg rrrrgrrr rrYrrrYr rrrrrrrr rrrrYrrr .rYrrrrY .rrrrrrr ..rrYrrr ..rrrrrY ...rrrrr ....rrYr .....rrr',
      'Jack-o’-lantern': '......gg ......gg ..oooogg .oooNooo oooNooNo ooyKooNo oyKKKoNo oKKKKoNo ooooNooK oooNooKo oyoNoooo oKyKyKyK ooKKKKKK .oooNooo ..oooNoo', Gumball: '....rrrr ...rrrrr ..ssssss .ssrsYsB .sBssssG ssYsPsrs ssssssss .srsGsYs .ssBsrsP ..ssssss ...rrrrr ...rrkkk ...rrkYk ..rrrrrr .rrrrrrr',
      'Sea turtle': '.......g ......gg ......gk gg....gg gggnnngg .ggnggnn ..ngggng ..nnnngg ..ngggng ..ngggnn ..nnnngg ...ngggn ..Ggnnnn .gg...nn .g.....n', Dragonfly: '.......g ......gg ......gk sss...gg sssssspg .sssssgg ......gp .ssssssg ssssssgg sss...pg ......gg .......p .......g .......p .......g',
      'Cactus pot': '.......v ......gg .G...ggw .gg..ggg .gw..gwg .gg..ggg .gggggwg ..gggggg .....gwg .....ggg ..nnnnnn ..nooooo ...nnnnn ...nnnnn ....nnnn', 'Treasure chest': '..nnnnnn .nyynnnn nnyynnnn nnyynnnn nnyynnnn yyyyyyyy KyKpKyKr KrKyKgKy yyyyyyyy nnyynnyy nnyynnyK nnyynnyK nnyynnyy nnyynnnn nnyynnnn',
      'Space helmet': '....ssss ..ssssss .ssssssw .ssbbbbb ssbbwbbb ssbwbbbb rsbwbbbb rsbbbbbb rsbbbbbb ssbbbbbb .ssbbbbb .sssssss ..ssssss .wwwwwww wwwwwrrw', Rose: '.....rrr ....rrvr ...rrvvr ...rvrrv ..rrvrvr ..rrrvrr ...rrrrr ...grrrr ....gggg .......g ..gG...g .ggngg.g ..gggngg ....gg.g .......g',
      Gingerbread: '.....nnn ....nnnn ....nKnn ....nnnn ....nnWK .....nnn .nnnnnnn nnnnnnnR nWnnnnnn .nn.nnnR ....nnnn ...nnnnn ...nnnnn ...nWnn. ....nnn.', 'Stag beetle': '..k..... .kk...k. .k...kk. .kk..kkk ..kkkkkk ....kkkk .k.nnnnn ..knnnnk .kkNnnnk k..nnnnk ..knnnnk .kknnnnk .k.nnnnk ..k.nnnk .....nnn',
      Hedgehog: '.....nnn ...nnKnn ..nKnnnn .nnnnKnK .nKnnnnn nnnnKccc nnKncccc nnnccccc nKncKKcc nnncKKcc .nnccccc .nnccccv ..nncccc ...ccccc ..oo.ccc', Raccoon: 'kk...... ksk..... kssksss. .sssssss .sswwsss .swwwwss sskkkwws skkwkkws skkkkkww sskkkwww .swwwwww ..wwwwkk ...wwwwk ....wwww .....www',
      Astronaut: '.....www ....wwww ....wBBB ....wBsB ....wBBB .....www ..wwwwww .www.www .ww.wrBr ww..wwww kk..wwww ....wwww ....www. ....www. ...kkkk.', Rainbow: '.....rrr ...rrrrr ..rrrOOO .rrrOOOO .rrOOOyy rrrOOyyy rrOOyyGG rrOOyGGb rrOOyGbb rrOOyGb. rrOyyGb. wrwwyGww wwwwwwww wwwwwwww .wwwwww.',
      'Christmas tree': '.......y ......yy .......g ......gg .....grg ....gggg ...ggygg .....ggg ....grgg ...ggggb ..ggyggg .ggggggr gggrgggg ......nn .....rrr', 'Piggy bank': 'vv...vvv vvvvvvvv .vPvvvvv ..vvvvvv .vvvvvvv .vvkvvvv vvvkvvvv vvvvvPPP vvvvPPkP vvvvPPPP .vvvvPPP .vvvvvvv ..vvvvvv ..vvv.vv ..kk....',
      'Hot cocoa': '...w....w...... ....w....w..... ...w....w...... ..nnnwwwnnnn... .bbbbbbbbbbb... .bbbbbbbbbbbbb. .bbwbbbwbbb..bb .bwwwbwwwbb...b .bbwbbbwbbb...b .bbbbbbbbbb..bb .bbbbbbbbbbbbb. .bbbbbbbbbbb... ..bbbbbbbbb.... sssssssssssss.. .sssssssssss...',
      Tiger: '.ooo.... oovvo.oo ovvooook oooooook .oookooo .kkooook ooookkoo ookkykoo kkookkoo oooowwoo .kkwwwvv .oowwwwv ..owwwkk ...wwwww .....www', Campfire: '.......o .......o ......oo ...o..oo ...o.ooo ...ooooy ..oooyyy ..ooyyyy ..ooyyww ..oyyyww ...oyyww ....oyyy nn..nnnn .nnnnnnn nn....nn',
      Toucan: '...kkkkk....... ..kkkkkkk...... .kkwwkkkooooo.. .kwbkwkooooooo. .kwwwwkoooooooo .kkwwwk.oo.oroo .kkwwwk.....orr .kkwwkk......kk kkkkkkk........ kkkkkkkk....... kkkkkkkk....... .kkkkkkk....... nnnnnnnnnnnnnnn ..kk.yy........ ..kk...........', Windmill: 'ww...... www..... .www...r ..www.rr ...wwwrr ....wwrr .....wkk ....wwrr ...wwwcc ..www.cc .www..cc www...cc ww...ccc ggggcckk gggggggg',
      Violin: '.......n ......nn .......k ......kk .......k .......k .....onk ....oook ....oook .....ook ...ooook ..ooKook ..oookkk ..ooKooo ...ooooo', Corgi: 'oo...... ooo..... ovoo.... ovvooooo ovvoooow ooooooww .oooooww .ookkoww .ookkoww ooooowww ooowwwwk .owwwwkk .wwwwwwk ..wwwwvv ....wwwv',
      Peacock: '....gggg ..ggbggg .ggbybgb .gbygggy gggbgggb gbgggbgg bybgbygb gbgggggb gggbggbb .gbygbkb .ggbgbbo ...ggbbb ...gbbbb .....bbb .....o.o', 'Cuckoo clock': '.......g .....gnn ...gnnnn .gnnnnkk gnnnnnky ..nnnnkk ..nnwwww ..nwwwwk ..nwwwwk ..nwwwww ..nnwwww ..gnnnnn ...ggnng ....s..s ....o..o',
      Lobster: '.rr..... rrrr...r rr.rr..r rrrrr.rr .rrr..kr ..rr.rrr ...rrrrr .rr.rrrr ...rrrrr .rrr.rrr ....rrrr ..rr.rrr .....rrr ....rrrr ...rrr.r', 'Viking ship': '.......n .wwwwwww .rrrrrrr .wwwwwww .rrrrrrr .wwwwwww .rrrrrrr .......n nn.....n n......n nn.....n .nrynryn .nnnnnnn ..nnnnnn bbbbbbbb',
      // the cats of the house
      Ash: '.s...... .ss..... .sVs.... .sVVssss .sssssss ssssssss ssGGGsss ssGkGsss ssGGGsss sssssssV .ssswwwk .sswwkkw ..swwwww ...sssss .....sss', Margot: '.k...... .kk..... .kvk.... .kvvkkkk .kkkkkkk kkkkkkkw kkYYYkww kkYkYkww kkYYYwww kkkwwwwv .kkwwwRR .kwwwRRR ..wwwRvv ...wwwRR .....www', Magnus: '.n...... .nn..... .nnn.... .nnncccc .nnccccc .ccccccc ccBBBccn ccBKBnnn ccBBBnnn cccnnnnK .ccnnnnn .cccnnKn ..ccnnnn ...ccccc ..nnnnnn', Chip: '.n...... .nn..... .nVn.... .nVVnnkn .nnnnnkn nnnknnkn kkGGGnnn nnGkGnnn kkGGGccc nnnncccV .kncccck .nncckkc ..nncccc ...nnnnn ....cccc', Alice: '..k..... ..kk.... ..kkkkkk ..kkkkkk .kkYYYkk .kkYkYkk .kkYYYkk .kkkkkkv ..kkkkkk nnnnnnnn cckkkccc cckkkccc cccccccc cccccccc .ccccccc',
      // a picture from each of Everett's other games
      "Norb's fedora": '.....bbb ....bbbb ..ssssss .ssyssys ...sssss .....yyy .....yyy ...kkkk. ...kkkkk ..kkkkkk ..kkkkkk ..rrrrrr ..rrrrrr kkkkkkkk .kkkkkkk', 'Room 11 key': '..yyy.......... .yy.yy......... .y...yyyyyyyyyy .yy.yy....yy.yy ..yyy.....y..yy ....ss......... ......rrr...... .....rrrrr..... ....rrWrWrr.... ...rrrWrWrrr... ...rrrWrWrrr... ....rrWrWrr.... ....rrrrrrr.... .....rrrrr..... ......rrr......', 'The Last Inn': '...........YYY. ..........YYY.. .....p....YYY.. ..K.ppp....YYY. ..Kppppp....... ..ppppppp...... .ppppppppp..... ppppppppppp.... .nnnnnnnnn..... .nYYnnnYYn..ww. .nYYnnnYYn.wwww .nnnnnnnnn.KwwK .nYYKKKYYn.wwww .nYYKKKYYn.wwww .nnnKKKnnn.w.ww', 'Next Exit': '...rr.gg....... ..nrrngggBB.... ..nnnnnnnnnn... .wwwwwwwwwww... wwwwwwwwwwwww.. wwBBwBBwwBBBw.. wwBBwBBwwBBBBw. wwBBwBBwwBBBBw. wwwwwwwwwwwwwww ooooooooooooooo oooooooosoooooy ookkkooooookkko okkskkooookkskk ..kkk......kkk. sssssssssssssss', Envoy: '.......c ......cc ......cy .....cBy .....cBy ....cBBy ....cBBy ...ccBBy ..cccBBy .ccccBBy ccccccyy cccccccc .nnn.ccc .yyy..nn ..y....y', Fleet: '.......bbbbb... ......bb...bb.. .....bb.....bb. .....b...s...b. .....b..sss..b. ..sssssssssssss wwwswswswswssss ..sssssssssssss .....b..kkk..b. .....bb.....bb. ......bb...bb.. .......bbbbb... ...s......s.... .wssss..wssssb. ...s......s....'
    }
  };
  const tint = (c, pal) => pal ? pal.split(' ')[c.toLowerCase().charCodeAt(0) - 97] : COLOR[c.toLowerCase()], filled = c => c >= 'a' && c <= 'z' || c === '#';
  const full = (r, n) => { return r.length === n ? r : r + [...r.slice(0, n - r.length)].reverse().join(''); };
  const LIST = Object.entries(RAW).flatMap(([n, l]) => Object.entries(l).map(([name, t]) => ({ name, size: +n, art: t.split(' ').map(r => full(r, +n)) })));
  // Murals: a big picture cut into twelve 10 by 10 puzzles, three across. A solved piece is saved by its key, so don't rename them either.
  const all = typeof module !== 'undefined' ? require('./murals.js') : MURALS;
  const PIECES = all.flatMap(m => { const rows = m.rows.split(' '); return [...Array(12).keys()].map(i => ({ key: `${m.name}-${i + 1}`, mural: m.name, piece: i, size: 10, pal: m.colors, art: rows.slice((i / 3 | 0) * 10, (i / 3 | 0) * 10 + 10).map(r => r.slice(i % 3 * 10, i % 3 * 10 + 10)) })); });
  const api = { LIST, COLOR, tint, filled, PIECES, MURALS: all.map(m => m.name) };
  if (typeof module !== 'undefined') module.exports = api; else root.Pictures = api;
})(this);
