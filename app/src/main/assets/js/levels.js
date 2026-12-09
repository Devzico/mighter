'use strict';
/* Level builder + the six Mighter levels.
   grid chars: '#' ground  '=' plank  'B' brick  '?' coin block  '!' mushroom block
               'M' strong block  'x' hidden coin block  'X' hidden star block  'u' used block
               'L' ladder  'S' spikes  '~' water  '^' lava  'J' spring            */

class LB {
  constructor(cols, rows, theme, bg, name, num) {
    this.cols = cols; this.rows = rows; this.theme = theme; this.bg = bg;
    this.name = name; this.num = num;
    this.grid = [];
    for (let r = 0; r < rows; r++) this.grid.push(new Array(cols).fill(' '));
    this.objs = []; this.decor = []; this.flag = null;
    this.floorRow = rows - 3;
    this.start = { c: 3, r: this.floorRow - 1 };
    this.dark = 0;
  }
  set(c, r, ch) { if (c >= 0 && c < this.cols && r >= 0 && r < this.rows) this.grid[r][c] = ch; return this; }
  ground(a, b, ch) { ch = ch || '#'; for (let c = a; c <= b; c++) for (let r = this.floorRow; r < this.rows; r++) this.set(c, r, ch); return this; }
  /* ground plus a raised plateau h tiles high */
  seg(a, b, h) {
    this.ground(a, b);
    if (h) for (let c = a; c <= b; c++) for (let r = this.floorRow - h; r < this.floorRow; r++) this.set(c, r, '#');
    return this;
  }
  fill(a, b, r0, r1, ch) { ch = ch || '#'; for (let c = a; c <= b; c++) for (let r = r0; r <= r1; r++) this.set(c, r, ch); return this; }
  plat(a, b, r, ch) { return this.fill(a, b, r, r, ch || '='); }
  bricks(a, b, r) { return this.fill(a, b, r, r, 'B'); }
  q(a, b, r) { return this.fill(a, b, r, r, '?'); }
  excl(a, b, r) { return this.fill(a, b, r, r, '!'); }
  strong(a, b, r) { return this.fill(a, b, r, r, 'M'); }
  hidden(a, b, r) { return this.fill(a, b, r, r, 'x'); }
  hiddenStar(c, r) { return this.set(c, r, 'X'); }
  ladder(c, r0, r1) { for (let r = r0; r <= r1; r++) this.set(c, r, 'L'); return this; }
  spikes(a, b, r) { return this.fill(a, b, r, r, 'S'); }
  water(a, b, r0, r1) { return this.fill(a, b, r0, r1, '~'); }
  lava(a, b, r0, r1) { return this.fill(a, b, r0, r1, '^'); }
  spring(c, r) { return this.set(c, r, 'J'); }
  crumble(a, b, r) { return this.fill(a, b, r, r, 'C'); }
  ice(a, b) { for (let c = a; c <= b; c++) this.set(c, this.floorRow, 'I'); return this; }
  pickup(kind, c, r) { this.objs.push({ t: 'pickup', kind: kind, c: c, r: r }); return this; }
  key(c, r) { this.objs.push({ t: 'key', c: c, r: r }); return this; }
  cannon(c, dir) { this.objs.push({ t: 'cannon', c: c, r: this.floorRow - 1, dir: dir || -1 }); return this; }
  mover(c, r, w, axis, range, speed) {
    this.objs.push({ t: 'mover', c: c, r: r, w: w || 3, axis: axis || 'x', range: range || 3, speed: speed || 0.55 });
    return this;
  }
  /* four tiles tall on purpose: a two-tile door can be jumped over, and then it is not a lock */
  door(c) { for (let r = 1; r <= 4; r++) this.set(c, this.floorRow - r, 'D'); return this; }
  gold(c, r) { this.objs.push({ t: 'gold', c: c, r: r }); return this; }
  coin(c, r) { this.objs.push({ t: 'coin', c: c, r: r }); return this; }
  coinRow(a, b, r) { for (let c = a; c <= b; c++) this.coin(c, r); return this; }
  coinArc(a, b, r, peak) {
    peak = peak || 2;
    const n = b - a;
    for (let i = 0; i <= n; i++) {
      const t = n === 0 ? 0 : i / n;
      this.coin(a + i, r - Math.round(Math.sin(t * Math.PI) * peak));
    }
    return this;
  }
  gem(c, r) { this.objs.push({ t: 'gem', c: c, r: r }); return this; }
  enemy(kind, c, r) { this.objs.push({ t: 'enemy', kind: kind, c: c, r: (r === undefined ? this.floorRow - 1 : r) }); return this; }
  checkpoint(c) { this.objs.push({ t: 'checkpoint', c: c, r: this.floorRow - 1 }); return this; }
  deco(t, c, r) { this.decor.push({ t: t, c: c, r: r }); return this; }
  decoRow(t, a, b, r, step) { step = step || 3; for (let c = a; c <= b; c += step) this.deco(t, c, r); return this; }
  flagAt(c) { this.flag = { c: c, r: this.floorRow - 1 }; return this; }
  startAt(c, r) { this.start = { c: c, r: (r === undefined ? this.floorRow - 1 : r) }; return this; }
}

/* ---------------- the fourth stage of every world ----------------
   Six more stages, one per world, so the story run is twenty-four levels before
   the queen. Same rules as the others: no pit wider than three tiles, no step
   taller than two rows, and the flag on plain walking ground.                  */
function buildExtraLevels() {
  const E = [];

  /* ---------------- 4 - الضفاف ---------------- */
  {
    const l = new LB(168, 15, 'grass', 'trees', 'الضفاف', 4);
    l.startAt(3);
    l.seg(0, 18, 0);
    l.coinRow(6, 10, 10);
    l.enemy('slime', 12);
    l.deco('bush', 5, 11); l.deco('sign', 9, 11);
    l.water(19, 21, 12, 14);
    l.seg(22, 40, 0);
    l.plat(25, 31, 9); l.coinRow(26, 30, 8);
    l.enemy('frog', 35);
    l.deco('fence', 33, 11);
    l.water(41, 43, 12, 14);
    l.seg(44, 58, 1);
    l.enemy('slime', 50, 10);
    l.coinRow(46, 49, 9);
    l.deco('bush', 55, 10);
    l.water(59, 61, 12, 14);
    l.seg(62, 80, 0);
    l.ladder(70, 6, 11);
    l.plat(64, 69, 7); l.coinRow(65, 68, 6); l.gem(69, 5);
    l.enemy('bee', 74, 7);
    l.deco('sign', 66, 11);
    l.water(81, 83, 12, 14);
    l.seg(84, 100, 0);
    l.spring(88, 11);
    l.plat(90, 96, 5); l.coinRow(91, 95, 4); l.gem(96, 3);
    l.enemy('spike', 93);
    l.checkpoint(98);
    l.water(101, 103, 12, 14);
    l.seg(104, 130, 0);
    l.enemy('frog', 110); l.enemy('slime', 118);
    l.plat(112, 116, 9); l.coinRow(113, 115, 8);
    l.bricks(120, 124, 8); l.q(125, 125, 8);
    l.deco('bush', 108, 11); l.deco('sign', 126, 11);
    l.water(131, 133, 12, 14);
    l.seg(134, 167, 0);
    l.enemy('spike', 140); l.enemy('frog', 152);
    l.coinArc(136, 140, 9, 1);
    l.deco('fence', 147, 11);
    l.flagAt(160);
    E.push(l);
  }

  /* ---------------- 8 - الرمال المتحركة ---------------- */
  {
    const l = new LB(176, 15, 'sand', 'desert', 'الرمال المتحركة', 8);
    l.startAt(3);
    l.seg(0, 16, 0);
    l.coinRow(5, 9, 10);
    l.enemy('slime', 12);
    l.deco('cactus', 6, 11);
    l.seg(20, 34, 0);
    l.plat(23, 29, 9); l.coinRow(24, 28, 8);
    l.enemy('spike', 32);
    l.deco('rock', 30, 11);
    l.seg(38, 52, 1);
    l.enemy('ladybug', 44, 10);
    l.coinRow(40, 43, 9);
    l.deco('cactus', 48, 10);
    l.seg(56, 72, 0);
    l.enemy('frog', 62);
    l.coinRow(57, 60, 10);
    l.plat(64, 70, 9); l.coinRow(65, 69, 8);
    l.deco('cactus', 71, 11);
    l.seg(76, 92, 2);
    l.enemy('spike', 82, 9); l.enemy('slime', 88, 9);
    l.bricks(78, 82, 7); l.q(83, 83, 7);
    l.deco('rock', 90, 9);
    l.checkpoint(84);
    l.seg(96, 112, 0);
    l.enemy('ladybug', 104);
    l.plat(98, 104, 9); l.coinRow(99, 103, 8);
    l.coinArc(93, 95, 9, 1);
    l.seg(116, 134, 0);
    l.spring(120, 11);
    l.plat(122, 128, 5); l.coinRow(123, 127, 4); l.gem(128, 3);
    l.enemy('frog', 132);
    l.deco('cactus', 118, 11);
    l.seg(138, 152, 1);
    l.enemy('spike', 144, 10);
    l.deco('rock', 150, 10);
    l.seg(156, 175, 0);
    l.enemy('frog', 162); l.enemy('ladybug', 168);
    l.plat(158, 164, 9); l.coinRow(159, 163, 8);
    l.deco('cactus', 170, 11);
    l.flagAt(170);
    E.push(l);
  }

  /* ---------------- 12 - المستنقع العميق ---------------- */
  {
    const l = new LB(176, 15, 'grass', 'swamp', 'المستنقع العميق', 12);
    l.startAt(3);
    l.seg(0, 14, 0);
    l.coinRow(4, 8, 10);
    l.enemy('slime', 10);
    l.deco('bush', 6, 11);
    l.water(15, 17, 12, 14);
    l.seg(18, 30, 0);
    l.plat(20, 26, 9); l.coinRow(21, 25, 8);
    l.enemy('frog', 28);
    l.deco('rock', 24, 11);
    l.water(31, 33, 12, 14);
    l.seg(34, 46, 1);
    l.ladder(42, 6, 10);
    l.plat(36, 41, 7); l.coinRow(37, 40, 6); l.gem(41, 5);
    l.enemy('bee', 44, 8);
    l.water(47, 49, 12, 14);
    l.seg(50, 66, 0);
    l.enemy('spike', 56); l.enemy('slime', 62);
    l.deco('bush', 54, 11); l.deco('sign', 64, 11);
    l.water(67, 69, 12, 14);
    l.seg(70, 88, 0);
    l.bricks(72, 76, 8); l.excl(77, 77, 8);
    l.plat(80, 86, 9); l.coinRow(81, 85, 8);
    l.enemy('frog', 84);
    l.water(89, 91, 12, 14);
    l.seg(92, 110, 2);
    l.enemy('spike', 98, 9); l.enemy('bee', 104, 6);
    l.checkpoint(108);
    l.deco('rock', 106, 9);
    l.water(111, 113, 12, 14);
    l.seg(114, 132, 0);
    l.spring(118, 11);
    l.plat(120, 126, 5); l.coinRow(121, 125, 4); l.gem(126, 3);
    l.enemy('slime', 130);
    l.water(133, 135, 12, 14);
    l.seg(136, 152, 0);
    l.enemy('frog', 142); l.enemy('slime', 147);
    l.coinArc(137, 141, 9, 1);
    l.deco('bush', 144, 11);
    l.flagAt(150);
    E.push(l);
  }

  /* ---------------- 16 - سطح القلعة ---------------- */
  {
    const l = new LB(180, 15, 'purple', 'castle', 'سطح القلعة', 16);
    l.startAt(3);
    l.seg(0, 16, 0);
    l.coinRow(5, 9, 10);
    l.enemy('slime', 11);
    l.deco('torch', 6, 9);
    l.seg(20, 34, 1);
    l.enemy('spike', 26, 10);
    l.plat(22, 28, 7); l.coinRow(23, 27, 6);
    l.deco('torch', 32, 9);
    l.seg(38, 54, 0);
    l.enemy('saw', 46);
    l.bricks(40, 44, 8); l.q(45, 45, 8);
    l.deco('torch', 52, 9);
    l.seg(58, 74, 2);
    l.ladder(69, 4, 9);
    l.plat(62, 68, 5); l.coinRow(63, 67, 4); l.gem(68, 3);
    l.enemy('bee', 72, 6);
    l.checkpoint(60);
    l.deco('torch', 66, 9);
    l.seg(78, 96, 0);
    l.enemy('saw', 86); l.enemy('slime', 92);
    l.plat(80, 86, 9); l.coinRow(81, 85, 8);
    l.deco('torch', 90, 9);
    l.seg(100, 116, 1);
    l.enemy('frog', 106, 10);
    l.bricks(102, 106, 7); l.excl(107, 107, 7);
    l.deco('torch', 112, 9);
    l.seg(120, 138, 0);
    l.enemy('saw', 128); l.enemy('spike', 134);
    l.coinArc(117, 119, 9, 1);
    l.seg(142, 160, 0);
    l.enemy('ladybug', 148); l.enemy('frog', 156);
    l.plat(144, 150, 9); l.coinRow(145, 149, 8);
    l.deco('torch', 158, 9);
    l.seg(164, 179, 0);
    l.enemy('saw', 170);
    l.flagAt(174);
    E.push(l);
  }

  /* ---------------- 20 - القمة ---------------- */
  {
    const l = new LB(176, 15, 'snow', 'hills', 'القمة', 20);
    l.startAt(3);
    l.seg(0, 14, 0);
    l.coinRow(4, 8, 10);
    l.enemy('slime', 10);
    l.deco('rock', 6, 11);
    l.seg(18, 32, 0);
    l.enemy('bee', 24, 8);
    l.plat(20, 26, 9); l.coinRow(21, 25, 8);
    l.seg(36, 50, 1);
    l.enemy('spike', 42, 10);
    l.deco('rock', 48, 10);
    l.seg(54, 70, 0);
    l.spring(58, 11);
    l.plat(60, 66, 5); l.coinRow(61, 65, 4); l.gem(66, 3);
    l.enemy('bee', 68, 7);
    l.checkpoint(69);
    l.seg(74, 92, 2);
    l.enemy('slime', 80, 9); l.enemy('spike', 88, 9);
    l.bricks(76, 80, 7); l.q(81, 81, 7);
    l.deco('rock', 90, 9);
    l.seg(96, 114, 0);
    l.enemy('frog', 102); l.enemy('bee', 108, 7);
    l.plat(98, 104, 9); l.coinRow(99, 103, 8);
    l.seg(118, 136, 0);
    l.enemy('spike', 124); l.enemy('slime', 132);
    l.coinArc(115, 117, 9, 1);
    l.deco('rock', 128, 11);
    l.seg(140, 158, 1);
    l.enemy('frog', 146, 10);
    l.plat(142, 148, 6); l.coinRow(143, 147, 5);
    l.seg(162, 175, 0);
    l.enemy('bee', 166, 7);
    l.flagAt(170);
    E.push(l);
  }

  /* ---------------- 24 - باب الملكة ---------------- */
  {
    const l = new LB(186, 15, 'purple', 'castle', 'باب الملكة', 24);
    l.startAt(3);
    l.seg(0, 16, 0);
    l.coinRow(5, 9, 10);
    l.enemy('slime', 12);
    l.deco('torch', 7, 9);
    l.seg(20, 36, 1);
    l.enemy('saw', 28, 10);
    l.plat(22, 28, 7); l.coinRow(23, 27, 6);
    l.deco('torch', 34, 9);
    l.seg(40, 58, 0);
    l.enemy('frog', 46); l.enemy('spike', 54);
    l.bricks(42, 46, 8); l.q(47, 47, 8); l.excl(48, 48, 8);
    l.checkpoint(56);
    l.seg(62, 80, 2);
    l.enemy('saw', 70, 9);
    l.ladder(73, 4, 9);
    l.plat(66, 72, 5); l.coinRow(67, 71, 4); l.gem(72, 3);
    l.deco('torch', 78, 9);
    l.seg(84, 102, 0);
    l.enemy('bee', 90, 6); l.enemy('ladybug', 98);
    l.plat(86, 92, 9); l.coinRow(87, 91, 8);
    l.seg(106, 124, 1);
    l.enemy('spike', 112, 10); l.enemy('frog', 120, 10);
    l.coinArc(103, 105, 9, 1);
    l.deco('torch', 122, 9);
    l.seg(128, 146, 0);
    l.enemy('saw', 134); l.enemy('slime', 142);
    l.spring(138, 11);
    l.plat(140, 146, 5); l.coinRow(141, 145, 4); l.gem(146, 3);
    l.checkpoint(130);
    l.seg(150, 168, 0);
    l.enemy('ladybug', 156); l.enemy('spike', 164);
    l.deco('torch', 160, 9);
    l.seg(172, 185, 0);
    l.enemy('frog', 178);
    l.flagAt(182);
    E.push(l);
  }

  return E;
}

function buildLevels() {
  const L = [];

  /* ---------------- 1 - الحقول ---------------- */
  {
    const l = new LB(178, 15, 'grass', 'trees', 'الحقول', 1);
    l.startAt(3);
    l.seg(0, 14, 0);
    l.coinRow(6, 9, 10);
    l.enemy('slime', 12);
    l.deco('bush', 5, 11); l.deco('sign', 10, 11);
    l.seg(15, 21, 1);
    l.coinRow(16, 19, 9);
    l.seg(22, 30, 0);
    l.enemy('slime', 26);
    l.bricks(24, 27, 8); l.q(28, 28, 8);
    /* gap 31-33 */
    l.coinArc(31, 33, 9, 1);
    l.seg(34, 52, 0);
    l.plat(37, 41, 9); l.coinRow(38, 40, 8);
    l.enemy('slime', 45);
    l.seg(46, 52, 1);
    l.deco('fence', 50, 10);
    /* gap 53-55 */
    l.seg(56, 72, 0);
    l.seg(60, 66, 2);
    l.enemy('slime', 63, 9);
    l.coinRow(61, 65, 8);
    l.q(69, 69, 8);
    l.deco('bush', 58, 11);
    /* gap 73-75 */
    l.coinArc(73, 75, 9, 1);
    l.seg(76, 96, 0);
    l.plat(80, 84, 9); l.coinRow(81, 83, 8);
    l.enemy('frog', 88);
    l.spikes(91, 93, 11);
    l.deco('sign', 78, 11);
    l.seg(97, 122, 1);
    l.ladder(112, 5, 10);
    l.plat(104, 111, 6); l.coinRow(105, 107, 5); l.gem(110, 4);
    l.enemy('slime', 115, 10);
    l.enemy('spike', 119, 10);
    /* gap 123-125 */
    l.seg(126, 152, 0);
    l.bricks(129, 133, 9); l.q(134, 134, 9);
    l.enemy('frog', 138); l.enemy('slime', 144);
    l.spring(147, 11);
    l.plat(149, 155, 5); l.coinRow(150, 154, 4); l.gem(155, 3);
    l.seg(156, 177, 0);
    l.fill(158, 161, 11, 11); l.fill(162, 165, 10, 10);
    l.coinRow(162, 165, 9);
    l.deco('bush', 168, 11);
    l.flagAt(170);
    L.push(l);
  }

  /* ---------------- 2 - الغابة ---------------- */
  {
    const l = new LB(188, 15, 'grass', 'mushrooms', 'الغابة', 2);
    l.startAt(3);
    l.seg(0, 12, 0);
    l.excl(7, 7, 8);
    l.coinRow(4, 6, 10);
    l.enemy('slime', 10);
    l.deco('mushroom_brown', 5, 11); l.deco('bush', 9, 11);
    l.seg(13, 20, 1);
    l.enemy('slime', 17, 10);
    l.plat(14, 18, 7); l.coinRow(15, 17, 6);
    l.seg(21, 34, 0);
    l.enemy('frog', 25);
    l.bricks(27, 30, 9); l.bricks(27, 30, 5);
    l.q(31, 31, 9);
    l.hidden(24, 25, 7);
    l.deco('fence', 32, 11);
    l.seg(35, 42, 2);
    l.ladder(42, 4, 9);
    l.plat(35, 41, 5); l.coinRow(36, 40, 4); l.gem(41, 3);
    l.enemy('spike', 40, 9);
    l.seg(43, 58, 0);
    l.enemy('slime', 47); l.enemy('bee', 52, 7);
    l.plat(46, 50, 9); l.coinRow(47, 49, 8);
    l.spikes(55, 57, 11);
    l.hiddenStar(50, 6);
    l.deco('mushroom_brown', 44, 11);
    l.seg(59, 74, 1);
    l.bricks(62, 66, 8); l.q(67, 67, 8);
    l.enemy('frog', 70, 10);
    l.checkpoint(72);
    l.deco('bush', 64, 10);
    /* gap 75-77 */
    l.coinArc(75, 77, 8, 1);
    l.seg(78, 100, 0);
    l.enemy('slime', 82); l.enemy('spike', 88); l.enemy('bee', 94, 8);
    l.plat(84, 88, 9); l.coinRow(85, 87, 8);
    l.spring(92, 11);
    l.plat(96, 102, 4); l.coinRow(97, 101, 3); l.gem(102, 2);
    l.deco('fence', 90, 11);
    l.seg(104, 126, 0);
    l.bricks(107, 110, 9); l.bricks(112, 115, 7); l.q(116, 116, 7);
    l.enemy('frog', 120); l.enemy('slime', 124);
    l.hidden(111, 111, 5);
    l.seg(127, 140, 2);
    l.enemy('spike', 134, 9);
    l.coinRow(129, 133, 8);
    l.deco('bush', 137, 9);
    l.seg(141, 187, 0);
    l.enemy('slime', 146); l.enemy('bee', 152, 7); l.enemy('spike', 158);
    l.plat(148, 152, 9); l.coinRow(149, 151, 8);
    l.fill(163, 166, 11, 11); l.fill(167, 170, 10, 10);
    l.coinRow(167, 170, 9);
    l.deco('fence', 174, 11);
    l.flagAt(180);
    L.push(l);
  }

  /* ---------------- 3 - الكهف ---------------- */
  {
    const l = new LB(192, 15, 'stone', 'dirt', 'الكهف', 3);
    l.dark = 0.38;
    l.startAt(3);
    l.seg(0, 16, 0);
    l.enemy('slime', 10);
    l.deco('torch', 5, 9); l.deco('torch', 14, 9);
    l.water(17, 19, 12, 14);
    l.seg(20, 34, 0);
    l.ladder(31, 5, 11);
    l.plat(24, 30, 6); l.coinRow(25, 29, 5); l.gem(30, 4);
    l.enemy('bee', 32, 8);
    l.deco('torch', 22, 9); l.deco('rock', 24, 11);
    l.water(35, 37, 12, 14);
    l.seg(38, 56, 1);
    l.enemy('spike', 44, 10); l.enemy('slime', 50, 10);
    l.bricks(41, 45, 7); l.q(46, 46, 7);
    l.deco('torch', 40, 8); l.deco('rock', 53, 10);
    l.water(57, 59, 12, 14);
    l.seg(60, 78, 0);
    l.plat(64, 68, 9); l.coinRow(65, 67, 8);
    l.enemy('bee', 70, 7); l.enemy('frog', 74);
    l.ladder(75, 3, 11);
    l.plat(68, 74, 4); l.coinRow(69, 73, 3); l.gem(69, 2);
    l.hiddenStar(76, 6);
    l.deco('torch', 66, 9);
    l.water(79, 81, 12, 14);
    l.seg(82, 104, 2);
    l.enemy('spike', 88, 9); l.enemy('slime', 94, 9);
    l.spikes(98, 100, 9);
    l.coinRow(85, 87, 8);
    l.deco('rock', 92, 9);
    l.seg(105, 122, 0);
    l.enemy('frog', 110); l.enemy('bee', 116, 8);
    l.bricks(107, 111, 8); l.excl(112, 112, 8);
    l.checkpoint(118);
    l.deco('torch', 108, 9); l.deco('torch', 120, 9);
    l.water(123, 125, 12, 14);
    l.seg(126, 150, 0);
    l.enemy('slime', 132); l.enemy('spike', 138);
    l.spring(134, 11);
    l.plat(136, 142, 4); l.coinRow(137, 141, 3); l.gem(142, 2);
    l.spikes(145, 147, 11);
    l.deco('rock', 128, 11);
    l.seg(151, 191, 0);
    l.enemy('frog', 156); l.enemy('bee', 162, 7); l.enemy('slime', 168);
    l.plat(158, 162, 9); l.coinRow(159, 161, 8);
    l.fill(172, 175, 11, 11); l.fill(176, 179, 10, 10);
    l.deco('torch', 180, 9);
    l.flagAt(184);
    L.push(l);
  }

  /* ---------------- 4 - الصحراء ---------------- */
  {
    const l = new LB(196, 15, 'sand', 'desert', 'الصحراء', 4);
    l.startAt(3);
    l.seg(0, 12, 0);
    l.enemy('slime', 9);
    l.deco('cactus', 6, 11); l.deco('cactus', 11, 11);
    l.seg(13, 18, 1);
    l.coinRow(14, 17, 9);
    /* gap 19-21 */
    l.coinArc(19, 21, 9, 1);
    l.seg(22, 38, 0);
    l.enemy('frog', 27); l.enemy('spike', 33);
    l.plat(28, 32, 8); l.coinRow(29, 31, 7);
    l.spikes(35, 37, 11);
    l.deco('cactus', 24, 11); l.deco('rock', 30, 11);
    l.seg(39, 44, 2);
    l.enemy('spike', 42, 9);
    l.hidden(40, 41, 7);
    /* gap 45-48 */
    l.coinArc(45, 47, 8, 2);
    l.seg(48, 66, 0);
    l.enemy('bee', 54, 7); l.enemy('slime', 60);
    l.bricks(56, 59, 9); l.q(60, 60, 9);
    l.deco('cactus', 52, 11);
    l.seg(67, 72, 1);
    l.gem(69, 8);
    l.enemy('frog', 71, 10);
    /* gap 73-76 */
    l.seg(76, 96, 0);
    l.enemy('spike', 83); l.enemy('slime', 89);
    l.plat(80, 84, 9); l.coinRow(81, 83, 8);
    l.fill(92, 95, 11, 11);
    l.coinRow(92, 95, 10);
    l.checkpoint(94);
    l.deco('rock', 86, 11);
    /* gap 97-100 */
    l.coinArc(97, 99, 9, 2);
    l.seg(100, 122, 0);
    l.enemy('frog', 106); l.enemy('bee', 112, 8); l.enemy('spike', 118);
    l.spring(108, 11);
    l.plat(110, 116, 4); l.coinRow(111, 115, 3); l.gem(116, 2);
    l.bricks(120, 122, 8);
    l.deco('cactus', 104, 11);
    l.seg(123, 128, 2);
    l.enemy('slime', 126, 9);
    /* gap 129-132 */
    l.seg(132, 152, 0);
    l.spikes(136, 139, 11);
    l.enemy('frog', 144); l.enemy('slime', 149);
    l.plat(141, 145, 9); l.coinRow(142, 144, 8);
    l.hiddenStar(147, 6);
    l.deco('cactus', 134, 11);
    l.seg(153, 195, 0);
    l.enemy('spike', 158); l.enemy('bee', 164, 7); l.enemy('slime', 172);
    l.plat(160, 164, 9); l.coinRow(161, 163, 8);
    l.fill(178, 181, 11, 11); l.fill(182, 185, 10, 10);
    l.coinRow(182, 185, 9);
    l.deco('cactus', 188, 11);
    l.flagAt(190);
    L.push(l);
  }

  /* ---------------- 5 - الثلج ---------------- */
  {
    const l = new LB(196, 15, 'snow', 'hills', 'الثلج', 5);
    l.startAt(3);
    l.seg(0, 14, 0);
    l.enemy('slime', 8); l.enemy('slime', 13);
    l.deco('rock', 5, 11); l.deco('fence', 11, 11);
    l.seg(15, 20, 1);
    l.enemy('bee', 18, 8);
    l.plat(15, 19, 6); l.coinRow(16, 18, 5);
    l.seg(21, 34, 0);
    l.enemy('spike', 26); l.enemy('frog', 31);
    l.excl(24, 24, 8);
    l.spikes(29, 31, 11);
    l.deco('rock', 22, 11);
    l.seg(35, 42, 2);
    l.ladder(42, 3, 9);
    l.plat(35, 41, 4); l.coinRow(36, 40, 3); l.gem(41, 2);
    l.enemy('spike', 40, 9);
    l.seg(43, 58, 0);
    l.enemy('slime', 47); l.enemy('bee', 53, 7);
    l.bricks(49, 52, 9); l.q(53, 53, 9);
    l.hidden(45, 46, 7);
    l.deco('fence', 56, 11);
    l.seg(59, 66, 1);
    l.enemy('frog', 64, 10);
    l.coinRow(60, 63, 9);
    /* gap 67-69 */
    l.coinArc(67, 69, 8, 1);
    l.seg(70, 88, 0);
    l.enemy('slime', 74); l.enemy('spike', 80); l.enemy('bee', 86, 8);
    l.plat(76, 80, 9); l.coinRow(77, 79, 8);
    l.checkpoint(84);
    l.deco('rock', 72, 11);
    l.seg(89, 96, 2);
    l.enemy('spike', 92, 9);
    l.hiddenStar(94, 6);
    /* gap 97-100 */
    l.coinArc(97, 99, 8, 2);
    l.seg(100, 118, 0);
    l.enemy('frog', 106); l.enemy('slime', 112);
    l.spring(104, 11);
    l.plat(107, 113, 4); l.coinRow(108, 112, 3); l.gem(113, 2);
    l.plat(115, 118, 8); l.coinRow(116, 118, 7);
    l.seg(119, 124, 1);
    l.enemy('slime', 122, 10);
    l.seg(125, 146, 0);
    l.enemy('bee', 130, 7); l.enemy('frog', 136); l.enemy('spike', 142);
    l.spikes(133, 135, 11);
    l.plat(138, 142, 9); l.coinRow(139, 141, 8);
    l.deco('fence', 144, 11);
    l.seg(147, 154, 2);
    l.enemy('spike', 151, 9);
    l.seg(155, 195, 0);
    l.enemy('slime', 160); l.enemy('bee', 166, 8); l.enemy('frog', 174);
    l.plat(162, 166, 9); l.coinRow(163, 165, 8);
    l.fill(180, 183, 11, 11); l.fill(184, 187, 10, 10);
    l.deco('rock', 190, 11);
    l.flagAt(192);
    L.push(l);
  }

  /* ---------------- 6 - السماء ---------------- */
  {
    const l = new LB(204, 15, 'purple', 'mushrooms', 'السماء', 6);
    l.dark = 0.14;
    l.startAt(3);
    l.seg(0, 10, 0);
    l.enemy('slime', 8);
    l.plat(12, 16, 10); l.coinRow(13, 15, 9);
    l.plat(19, 23, 8); l.gem(21, 6);
    l.plat(26, 30, 10); l.enemy('slime', 28, 9);
    l.enemy('bee', 24, 7);
    l.plat(33, 38, 8); l.coinRow(34, 37, 7);
    l.seg(41, 52, 0);
    l.enemy('frog', 45);
    l.bricks(43, 46, 8); l.excl(47, 47, 8);
    l.hidden(49, 50, 6);
    l.checkpoint(51);
    l.plat(55, 59, 10); l.coinRow(56, 58, 9);
    l.enemy('bee', 57, 8);
    l.plat(62, 66, 8); l.enemy('spike', 64, 7);
    l.plat(69, 74, 9); l.coinRow(70, 73, 8); l.gem(72, 7);
    l.plat(77, 81, 7); l.coinRow(78, 80, 6);
    l.seg(84, 100, 0);
    l.enemy('frog', 88); l.enemy('slime', 94); l.enemy('bee', 98, 8);
    l.spring(92, 11);
    l.plat(95, 101, 4); l.coinRow(96, 100, 3); l.gem(101, 2);
    l.hiddenStar(90, 6);
    l.plat(104, 108, 8); l.enemy('spike', 106, 7);
    l.plat(111, 116, 6); l.coinRow(112, 115, 5);
    l.plat(119, 124, 9); l.enemy('bee', 121, 6);
    l.seg(127, 140, 0);
    l.enemy('spike', 132); l.enemy('slime', 137);
    l.bricks(129, 132, 8); l.q(133, 133, 8);
    l.checkpoint(139);
    l.plat(143, 147, 10); l.coinRow(144, 146, 9);
    l.plat(150, 155, 8); l.enemy('bee', 152, 7);
    l.plat(158, 163, 8); l.coinRow(159, 162, 7);
    l.seg(166, 203, 0);
    l.enemy('frog', 170); l.enemy('slime', 176); l.enemy('spike', 183);
    l.spikes(186, 188, 11);
    l.fill(192, 195, 11, 11); l.fill(196, 199, 10, 10);
    l.coinRow(196, 199, 9);
    l.flagAt(201);
    L.push(l);
  }

  /* ---------------- 7 - المستنقع ---------------- */
  {
    const l = new LB(190, 15, 'grass', 'swamp', 'المستنقع', 7);
    l.startAt(3);
    l.seg(0, 14, 0);
    l.enemy('ladybug', 9);
    l.coinRow(5, 7, 10);
    l.water(15, 17, 12, 14);
    l.seg(18, 32, 0);
    l.enemy('ladybug', 24); l.enemy('mouse', 28);
    l.plat(21, 25, 8); l.coinRow(22, 24, 7);
    l.q(30, 30, 8);
    l.seg(33, 44, 1);
    l.enemy('mouse', 38, 10);
    l.coinArc(34, 43, 9, 2);
    l.seg(45, 58, 0);
    l.spikes(46, 48, 11);
    l.bricks(50, 53, 8); l.q(54, 54, 8);
    l.ladder(51, 3, 11);
    l.plat(52, 58, 4); l.coinRow(53, 57, 3); l.gem(58, 2);
    l.water(59, 61, 12, 14);
    l.seg(62, 78, 2);
    l.enemy('spike', 70, 9); l.enemy('ladybug', 75, 9);
    l.coinRow(64, 67, 9);
    l.hiddenStar(72, 6);
    l.seg(79, 92, 0);
    l.enemy('mouse', 84); l.enemy('slime', 89);
    l.spring(80, 11); l.plat(82, 86, 6); l.coinRow(83, 85, 5);
    l.lava(93, 95, 12, 14);
    l.seg(96, 110, 0);
    l.enemy('saw', 103, 11);
    l.coinRow(98, 101, 10);
    l.bricks(105, 108, 8); l.excl(109, 109, 8);
    l.seg(111, 124, 1);
    l.enemy('frog', 116, 10); l.enemy('mouse', 120, 10);
    l.seg(125, 140, 0);
    l.spikes(126, 128, 11);
    l.enemy('ladybug', 132); l.enemy('spike', 136);
    l.plat(129, 133, 7); l.coinRow(130, 132, 6);
    l.water(141, 143, 12, 14);
    l.seg(144, 160, 0);
    l.checkpoint(147);
    l.enemy('mouse', 152); l.enemy('fly', 156, 10);
    l.ladder(151, 4, 11);
    l.plat(144, 150, 5); l.coinRow(145, 149, 4); l.gem(150, 3);
    l.seg(161, 176, 2);
    l.enemy('ladybug', 168, 9); l.enemy('spike', 172, 9);
    l.coinArc(162, 170, 8, 2);
    l.seg(177, 189, 0);
    l.enemy('mouse', 182);
    l.flagAt(185);
    L.push(l);
  }

  /* ---------------- 8 - البركان ---------------- */
  {
    const l = new LB(196, 15, 'stone', 'desert', 'البركان', 8);
    l.dark = 0.16;
    l.startAt(3);
    l.seg(0, 12, 0);
    l.enemy('slime', 8);
    l.lava(13, 15, 12, 14);
    l.seg(16, 30, 0);
    l.enemy('saw', 24, 11);
    l.plat(19, 22, 8); l.coinRow(20, 21, 7);
    l.seg(31, 42, 1);
    l.enemy('fly', 36, 9); l.enemy('spike', 40, 10);
    l.lava(43, 45, 12, 14);
    l.seg(46, 62, 0);
    l.bricks(49, 52, 8); l.q(53, 53, 8);
    l.enemy('mouse', 57); l.enemy('saw', 60, 11);
    l.ladder(59, 3, 11);
    l.plat(52, 58, 4); l.gem(56, 3);
    l.seg(63, 76, 2);
    l.enemy('fly', 68, 8); l.enemy('ladybug', 72, 9);
    l.coinRow(64, 67, 9);
    l.lava(77, 79, 12, 14);
    l.seg(80, 96, 0);
    l.enemy('saw', 88, 11); l.enemy('spike', 92);
    l.spring(84, 11); l.plat(86, 90, 6); l.coinRow(87, 89, 5);
    l.seg(97, 112, 1);
    l.enemy('mouse', 102, 10); l.enemy('fly', 107, 9);
    l.seg(113, 130, 0);
    l.spikes(114, 116, 11);
    l.enemy('saw', 120, 11); l.enemy('ladybug', 126);
    l.bricks(122, 125, 8); l.excl(127, 127, 8);
    l.lava(131, 133, 12, 14);
    l.seg(134, 150, 0);
    l.checkpoint(136);
    l.enemy('fly', 142, 10); l.enemy('spike', 146);
    l.coinArc(138, 145, 10, 2);
    l.seg(151, 168, 2);
    l.enemy('saw', 158, 9); l.enemy('mouse', 164, 9);
    l.plat(153, 157, 5); l.coinRow(154, 156, 4); l.gem(157, 3);
    l.seg(169, 183, 0);
    l.enemy('ladybug', 174); l.enemy('slime', 179);
    l.flagAt(180);
    L.push(l);
  }

  /* ---------------- 9 - الجزيرة ---------------- */
  {
    const l = new LB(184, 15, 'sand', 'mushrooms', 'الجزيرة', 9);
    l.startAt(3);
    l.seg(0, 16, 0);
    l.enemy('ladybug', 11);
    l.water(17, 19, 12, 14);
    l.seg(20, 34, 0);
    l.enemy('mouse', 26);
    l.spring(30, 11); l.plat(29, 33, 6); l.coinRow(30, 32, 5);
    l.water(35, 37, 12, 14);
    l.seg(38, 52, 1);
    l.enemy('frog', 44, 10); l.enemy('ladybug', 49, 10);
    l.coinArc(39, 47, 9, 2);
    l.seg(53, 68, 0);
    l.enemy('saw', 60, 11);
    l.bricks(56, 59, 8); l.q(61, 61, 8);
    l.ladder(66, 3, 11);
    l.plat(59, 65, 4); l.coinRow(60, 64, 3); l.gem(65, 2);
    l.water(69, 71, 12, 14);
    l.seg(72, 88, 2);
    l.enemy('mouse', 78, 9); l.enemy('fly', 84, 8);
    l.coinRow(73, 76, 9);
    l.seg(89, 104, 0);
    l.spikes(90, 92, 11);
    l.enemy('ladybug', 96); l.enemy('spike', 100);
    l.plat(93, 97, 7); l.coinRow(94, 96, 6);
    l.water(105, 107, 12, 14);
    l.seg(108, 124, 0);
    l.checkpoint(109);
    l.enemy('mouse', 114); l.enemy('frog', 119);
    l.hiddenStar(116, 7);
    l.seg(125, 140, 1);
    l.enemy('saw', 131, 10); l.enemy('ladybug', 136, 10);
    l.bricks(127, 130, 6);
    l.seg(141, 156, 0);
    l.enemy('fly', 146, 10); l.enemy('spike', 151);
    l.spring(143, 11); l.plat(145, 149, 5); l.coinRow(146, 148, 4);
    l.seg(157, 172, 0);
    l.enemy('mouse', 162); l.enemy('ladybug', 167);
    l.flagAt(170);
    L.push(l);
  }

  /* ---------------- 10 - القلعة ---------------- */
  {
    const l = new LB(200, 15, 'purple', 'castle', 'القلعة', 10);
    l.startAt(3);
    l.seg(0, 14, 0);
    l.enemy('mouse', 9);
    l.strong(4, 6, 9);
    l.seg(15, 30, 1);
    l.enemy('fly', 20, 9); l.enemy('saw', 26, 10);
    l.coinRow(16, 19, 9);
    l.seg(31, 46, 0);
    l.enemy('ladybug', 36); l.enemy('spike', 41);
    l.bricks(33, 36, 8); l.excl(37, 37, 8);
    l.ladder(39, 2, 11);
    l.plat(40, 46, 3); l.coinRow(41, 45, 2); l.gem(46, 1);
    l.seg(47, 62, 2);
    l.enemy('saw', 54, 9); l.enemy('mouse', 59, 9);
    l.coinArc(48, 56, 8, 2);
    l.seg(63, 78, 0);
    l.checkpoint(70);
    l.enemy('fly', 68, 10); l.enemy('frog', 73);
    l.spikes(76, 78, 11);
    l.seg(79, 94, 1);
    l.enemy('ladybug', 86, 10); l.enemy('saw', 90, 10);
    l.seg(95, 112, 0);
    l.enemy('mouse', 100); l.enemy('fly', 106, 10);
    l.spring(98, 11); l.plat(100, 104, 6); l.coinRow(101, 103, 5);
    l.seg(113, 130, 2);
    l.enemy('saw', 120, 9); l.enemy('spike', 126, 9);
    l.bricks(116, 119, 6);
    l.seg(131, 148, 0);
    l.enemy('mouse', 136); l.enemy('ladybug', 142);
    l.hiddenStar(139, 7);
    l.ladder(147, 3, 11);
    l.plat(140, 146, 4); l.coinRow(141, 145, 3); l.gem(146, 2);
    l.seg(149, 166, 1);
    l.enemy('fly', 155, 9); l.enemy('saw', 161, 10);
    l.coinRow(150, 154, 9);
    l.seg(167, 184, 0);
    l.enemy('mouse', 172); l.enemy('frog', 178);
    l.flagAt(182);
    L.push(l);
  }

  /* ---------------- 11 - الغابة الليلية ---------------- */
  {
    const l = new LB(194, 15, 'grass', 'trees', 'الغابة الليلية', 11);
    l.dark = 0.26;
    l.startAt(3);
    l.seg(0, 14, 0);
    l.enemy('mouse', 9);
    l.coinRow(4, 7, 10);
    l.seg(15, 28, 1);
    l.enemy('ladybug', 20, 10); l.enemy('fly', 24, 9);
    l.plat(17, 21, 7); l.coinRow(18, 20, 6);
    l.water(29, 31, 12, 14);
    l.seg(32, 46, 0);
    l.enemy('saw', 38, 11); l.enemy('spike', 43);
    l.bricks(34, 37, 8); l.q(41, 41, 8);
    l.seg(47, 60, 2);
    l.enemy('mouse', 52, 9); l.enemy('fly', 57, 8);
    l.coinArc(48, 56, 8, 2);
    l.hiddenStar(50, 6);
    l.seg(61, 76, 0);
    l.enemy('ladybug', 66); l.enemy('frog', 71);
    l.spring(63, 11); l.plat(65, 69, 6); l.coinRow(66, 68, 5);
    l.water(77, 79, 12, 14);
    l.seg(80, 94, 1);
    l.enemy('saw', 86, 10); l.enemy('mouse', 91, 10);
    l.seg(95, 110, 0);
    l.checkpoint(96);
    l.enemy('spike', 100); l.enemy('fly', 105, 10);
    l.ladder(104, 3, 11);
    l.plat(97, 103, 4); l.coinRow(98, 102, 3); l.gem(103, 2);
    l.seg(111, 126, 2);
    l.enemy('ladybug', 117, 9); l.enemy('saw', 122, 9);
    l.coinRow(112, 115, 9);
    l.seg(127, 142, 0);
    l.enemy('mouse', 132); l.enemy('frog', 138);
    l.bricks(129, 132, 8); l.excl(134, 134, 8);
    l.seg(143, 158, 1);
    l.enemy('fly', 148, 9); l.enemy('ladybug', 153, 10);
    l.coinArc(144, 152, 9, 2);
    l.seg(159, 174, 0);
    l.enemy('mouse', 164); l.enemy('spike', 169);
    l.spring(161, 11); l.plat(163, 167, 5); l.coinRow(164, 166, 4);
    l.seg(175, 193, 0);
    l.enemy('ladybug', 181);
    l.flagAt(188);
    L.push(l);
  }

  /* ---------------- 12 - المضيق ---------------- */
  {
    const l = new LB(198, 15, 'sand', 'desert', 'المضيق', 12);
    l.startAt(3);
    l.seg(0, 12, 0);
    l.enemy('ladybug', 8);
    l.coinRow(4, 6, 10);
    l.water(13, 15, 12, 14);
    l.seg(16, 30, 0);
    l.enemy('saw', 22, 11); l.enemy('mouse', 27);
    l.plat(18, 21, 8); l.coinRow(19, 20, 7);
    l.seg(31, 44, 1);
    l.enemy('frog', 36, 10); l.enemy('spike', 41, 10);
    l.coinArc(32, 40, 9, 2);
    l.lava(45, 47, 12, 14);
    l.seg(48, 62, 0);
    l.enemy('mouse', 53); l.enemy('fly', 58, 10);
    l.bricks(50, 53, 8); l.q(55, 55, 8);
    l.seg(63, 76, 2);
    l.enemy('saw', 69, 9); l.enemy('ladybug', 74, 9);
    l.coinRow(64, 67, 9);
    l.water(77, 79, 12, 14);
    l.seg(80, 96, 0);
    l.checkpoint(82);
    l.enemy('spike', 87); l.enemy('mouse', 92);
    l.ladder(90, 3, 11);
    l.plat(83, 89, 4); l.coinRow(84, 88, 3); l.gem(89, 2);
    l.seg(97, 112, 1);
    l.enemy('fly', 102, 9); l.enemy('saw', 108, 10);
    l.seg(113, 128, 0);
    l.enemy('ladybug', 118); l.enemy('frog', 123);
    l.spring(115, 11); l.plat(117, 121, 6); l.coinRow(118, 120, 5);
    l.lava(129, 131, 12, 14);
    l.seg(132, 148, 0);
    l.enemy('mouse', 137); l.enemy('spike', 142); l.enemy('saw', 146, 11);
    l.seg(149, 164, 2);
    l.enemy('fly', 154, 8); l.enemy('ladybug', 160, 9);
    l.coinArc(150, 158, 8, 2);
    l.hiddenStar(156, 6);
    l.seg(165, 180, 0);
    l.enemy('mouse', 170); l.enemy('frog', 175);
    l.seg(181, 197, 0);
    l.enemy('ladybug', 186);
    l.flagAt(192);
    L.push(l);
  }

  /* ---------------- 13 - الجبل ---------------- */
  {
    const l = new LB(202, 15, 'stone', 'hills', 'الجبل', 13);
    l.startAt(3);
    l.seg(0, 14, 0);
    l.enemy('mouse', 9);
    l.seg(15, 26, 2);
    l.enemy('ladybug', 20, 9);
    l.plat(17, 21, 6); l.coinRow(18, 20, 5);
    l.seg(27, 40, 1);
    l.enemy('saw', 32, 10); l.enemy('fly', 37, 9);
    l.water(41, 43, 12, 14);
    l.seg(44, 58, 0);
    l.enemy('mouse', 49); l.enemy('spike', 54);
    l.bricks(46, 49, 8); l.q(51, 51, 8);
    l.seg(59, 72, 3);
    l.enemy('ladybug', 65, 8);
    l.coinRow(60, 63, 8);
    l.hiddenStar(68, 6);
    l.seg(73, 88, 0);
    l.checkpoint(74);
    l.enemy('saw', 80, 11); l.enemy('frog', 85);
    l.ladder(82, 3, 11);
    l.plat(75, 81, 4); l.coinRow(76, 80, 3); l.gem(81, 2);
    l.seg(89, 104, 1);
    l.enemy('fly', 94, 9); l.enemy('mouse', 99, 10);
    l.spring(91, 10); l.plat(93, 97, 5); l.coinRow(94, 96, 4);
    l.seg(105, 120, 0);
    l.enemy('ladybug', 110); l.enemy('spike', 115); l.enemy('saw', 118, 11);
    l.lava(121, 123, 12, 14);
    l.seg(124, 140, 0);
    l.enemy('mouse', 129); l.enemy('fly', 134, 10);
    l.seg(141, 156, 2);
    l.enemy('saw', 147, 9); l.enemy('ladybug', 152, 9);
    l.coinRow(142, 145, 9);
    l.seg(157, 172, 1);
    l.enemy('mouse', 162, 10); l.enemy('frog', 168, 10);
    l.plat(159, 163, 6); l.coinArc(158, 166, 8, 2);
    l.seg(173, 186, 0);
    l.enemy('ladybug', 178); l.enemy('spike', 183);
    l.seg(187, 201, 0);
    l.enemy('mouse', 192);
    l.flagAt(197);
    L.push(l);
  }

  /* ---------------- 14 - السماء العالية ---------------- */
  {
    const l = new LB(206, 15, 'purple', 'castle', 'السماء العالية', 14);
    l.startAt(3);
    l.seg(0, 12, 0);
    l.enemy('mouse', 8);
    l.seg(13, 26, 1);
    l.enemy('saw', 18, 10); l.enemy('fly', 23, 9);
    l.coinRow(14, 17, 9);
    l.seg(27, 40, 0);
    l.enemy('ladybug', 32); l.enemy('spike', 37);
    l.bricks(29, 32, 8); l.excl(34, 34, 8);
    l.seg(41, 54, 2);
    l.enemy('saw', 46, 9); l.enemy('mouse', 51, 9);
    l.coinArc(42, 50, 8, 2);
    l.seg(55, 70, 0);
    l.checkpoint(56);
    l.enemy('fly', 61, 10); l.enemy('frog', 66);
    l.ladder(64, 2, 11);
    l.plat(57, 63, 3); l.coinRow(58, 62, 2); l.gem(63, 1);
    l.seg(71, 86, 1);
    l.enemy('saw', 76, 10); l.enemy('ladybug', 82, 10);
    l.spring(73, 10); l.plat(75, 79, 5); l.coinRow(76, 78, 4);
    l.seg(87, 102, 0);
    l.enemy('mouse', 92); l.enemy('fly', 97, 10); l.enemy('spike', 100);
    l.seg(103, 118, 2);
    l.enemy('saw', 108, 9); l.enemy('mouse', 113, 9);
    l.coinRow(104, 107, 9);
    l.hiddenStar(110, 6);
    l.seg(119, 134, 0);
    l.enemy('ladybug', 124); l.enemy('frog', 129);
    l.bricks(121, 124, 8); l.q(126, 126, 8);
    l.seg(135, 150, 1);
    l.enemy('saw', 140, 10); l.enemy('fly', 145, 9);
    l.coinArc(136, 144, 9, 2);
    l.seg(151, 166, 0);
    l.enemy('mouse', 156); l.enemy('spike', 161);
    l.spring(153, 11); l.plat(155, 159, 6); l.coinRow(156, 158, 5);
    l.seg(167, 182, 2);
    l.enemy('saw', 172, 9); l.enemy('ladybug', 178, 9);
    l.coinRow(168, 171, 9);
    l.seg(183, 205, 0);
    l.enemy('mouse', 189); l.enemy('frog', 195);
    l.flagAt(200);
    L.push(l);
  }

  /* ---------------- 15 - الأنفاق ---------------- */
  {
    const l = new LB(196, 15, 'stone', 'dirt', 'الأنفاق', 15);
    l.startAt(3);
    l.seg(0, 14, 0);
    l.enemy('mouse', 9);
    l.coinRow(5, 8, 11);
    l.water(15, 17, 12, 14);
    l.seg(18, 32, 1);
    l.enemy('frog', 25, 10); l.enemy('ladybug', 30, 10);
    l.coinArc(19, 29, 9, 2);
    l.plat(20, 24, 7); l.coinRow(21, 23, 6);
    l.seg(33, 46, 0);
    l.enemy('slime', 38); l.enemy('spike', 43);
    l.bricks(35, 38, 8); l.q(40, 40, 8);
    l.lava(47, 49, 12, 14);
    l.seg(50, 64, 0);
    l.checkpoint(52);
    l.enemy('mouse', 58);
    l.seg(65, 78, 2);
    l.enemy('saw', 70, 9);
    l.coinRow(66, 69, 9);
    l.ladder(74, 3, 9);
    l.plat(67, 73, 4); l.coinRow(68, 72, 3); l.gem(73, 2);
    l.seg(79, 94, 0);
    l.enemy('ladybug', 84); l.enemy('fly', 89, 10);
    l.spring(81, 11); l.plat(83, 88, 6); l.coinRow(84, 87, 5);
    l.water(95, 97, 12, 14);
    l.seg(98, 112, 1);
    l.enemy('mouse', 104, 10); l.enemy('spike', 109, 10);
    l.seg(113, 128, 0);
    l.enemy('frog', 118); l.enemy('saw', 124, 11);
    l.hiddenStar(120, 6);
    l.seg(129, 144, 2);
    l.enemy('saw', 134, 9); l.enemy('ladybug', 140, 9);
    l.coinArc(130, 140, 9, 2);
    l.seg(145, 160, 0);
    l.enemy('slime', 150); l.enemy('bee', 155, 9);
    l.checkpoint(152);
    l.lava(161, 163, 12, 14);
    l.seg(164, 190, 0);
    l.enemy('ladybug', 170); l.enemy('spike', 175);
    l.coinRow(165, 169, 11);
    l.flagAt(186);
    L.push(l);
  }

  /* ---------------- 16 - القمم الثلجية ---------------- */
  {
    const l = new LB(200, 15, 'snow', 'hills', 'القمم الثلجية', 16);
    l.startAt(3);
    l.seg(0, 12, 0);
    l.enemy('ladybug', 8);
    l.coinRow(4, 7, 11);
    l.seg(13, 26, 2);
    l.enemy('saw', 19, 9); l.enemy('mouse', 24, 9);
    l.coinRow(14, 17, 9);
    l.seg(27, 40, 0);
    l.enemy('spike', 32); l.enemy('frog', 37);
    l.bricks(29, 32, 8); l.excl(34, 34, 8);
    l.water(41, 42, 12, 14);
    l.seg(43, 58, 1);
    l.enemy('slime', 50, 10); l.enemy('fly', 55, 9);
    l.coinArc(45, 53, 9, 2);
    l.checkpoint(46);
    l.seg(59, 72, 3);
    l.enemy('ladybug', 65, 8);
    l.coinRow(60, 63, 8);
    l.hiddenStar(68, 5);
    l.seg(73, 88, 1);
    l.enemy('mouse', 78, 10); l.enemy('saw', 84, 10);
    l.plat(75, 80, 7); l.coinRow(76, 79, 6);
    l.seg(89, 104, 3);
    l.enemy('frog', 95, 8); l.enemy('bee', 100, 6);
    l.coinRow(90, 93, 8);
    l.lava(105, 107, 12, 14);
    l.seg(108, 122, 1);
    l.enemy('slime', 114, 10); l.enemy('spike', 119, 10);
    l.checkpoint(110);
    l.seg(123, 138, 0);
    l.enemy('ladybug', 128); l.enemy('saw', 134, 11);
    l.spring(125, 11); l.plat(127, 132, 6); l.coinRow(128, 131, 5); l.gem(133, 4);
    l.seg(139, 154, 2);
    l.enemy('mouse', 145, 9); l.enemy('fly', 150, 8);
    l.coinArc(140, 150, 9, 2);
    l.water(155, 157, 12, 14);
    l.seg(158, 174, 0);
    l.enemy('frog', 163); l.enemy('spike', 168);
    l.seg(175, 186, 1);
    l.enemy('ladybug', 180, 10);
    l.seg(187, 199, 0);
    l.enemy('mouse', 191);
    l.flagAt(194);
    L.push(l);
  }

  /* ---------------- 17 - الواحة ---------------- */
  {
    const l = new LB(198, 15, 'sand', 'desert', 'الواحة', 17);
    l.startAt(3);
    l.seg(0, 12, 0);
    l.enemy('frog', 8);
    l.coinRow(4, 6, 11);
    l.water(13, 15, 12, 14);
    l.seg(16, 30, 0);
    l.enemy('slime', 22); l.enemy('ladybug', 28);
    l.plat(18, 22, 8); l.coinRow(19, 21, 7);
    l.bricks(24, 27, 8); l.q(29, 29, 8);
    l.water(31, 33, 12, 14);
    l.seg(34, 48, 1);
    l.enemy('saw', 40, 10); l.enemy('spike', 45, 10);
    l.coinArc(35, 43, 9, 2);
    l.checkpoint(36);
    l.water(49, 51, 12, 14);
    l.seg(52, 66, 0);
    l.enemy('mouse', 58); l.enemy('fly', 63, 10);
    l.ladder(60, 3, 11);
    l.plat(53, 59, 4); l.coinRow(54, 58, 3); l.gem(59, 2);
    l.seg(67, 82, 2);
    l.enemy('ladybug', 72, 9); l.enemy('saw', 78, 9);
    l.coinRow(68, 71, 9);
    l.hiddenStar(75, 5);
    l.water(83, 85, 12, 14);
    l.seg(86, 100, 0);
    l.enemy('frog', 92); l.enemy('spike', 97);
    l.spring(88, 11); l.plat(90, 95, 6); l.coinRow(91, 94, 5);
    l.seg(101, 116, 1);
    l.enemy('mouse', 107, 10); l.enemy('bee', 112, 8);
    l.checkpoint(103);
    l.seg(117, 132, 0);
    l.enemy('slime', 122); l.enemy('ladybug', 128);
    l.bricks(119, 122, 8); l.excl(124, 124, 8);
    l.water(133, 135, 12, 14);
    l.seg(136, 150, 2);
    l.enemy('saw', 142, 9); l.enemy('frog', 147, 9);
    l.coinArc(137, 145, 9, 2);
    l.water(151, 153, 12, 14);
    l.seg(154, 170, 0);
    l.enemy('mouse', 160); l.enemy('spike', 165);
    l.seg(171, 182, 1);
    l.enemy('ladybug', 176, 10);
    l.seg(183, 197, 0);
    l.enemy('frog', 188);
    l.flagAt(192);
    L.push(l);
  }

  /* ---------------- 18 - القلعة الأخيرة ---------------- */
  {
    const l = new LB(208, 15, 'purple', 'castle', 'القلعة الأخيرة', 18);
    l.startAt(3);
    l.seg(0, 14, 0);
    l.enemy('mouse', 9); l.enemy('ladybug', 12);
    l.coinRow(5, 8, 11);
    l.seg(15, 28, 2);
    l.enemy('saw', 21, 9); l.enemy('spike', 26, 9);
    l.coinRow(16, 19, 9);
    l.lava(29, 31, 12, 14);
    l.seg(32, 46, 0);
    l.enemy('slime', 38); l.enemy('frog', 43);
    l.bricks(34, 37, 8); l.q(39, 39, 8);
    l.checkpoint(45);
    l.seg(47, 60, 1);
    l.enemy('ladybug', 52, 10); l.enemy('fly', 57, 9);
    l.coinArc(48, 56, 9, 2);
    l.seg(61, 76, 3);
    l.enemy('saw', 66, 8); l.enemy('mouse', 72, 8);
    l.coinRow(62, 65, 8);
    l.hiddenStar(69, 4);
    l.lava(77, 79, 12, 14);
    l.seg(80, 94, 1);
    l.enemy('frog', 86, 10); l.enemy('spike', 91, 10);
    l.spring(82, 10); l.plat(84, 89, 5); l.coinRow(85, 88, 4); l.gem(90, 3);
    l.seg(95, 110, 0);
    l.enemy('slime', 100); l.enemy('bee', 105, 8); l.enemy('saw', 108, 11);
    l.checkpoint(102);
    l.ladder(102, 2, 11); l.plat(96, 101, 3); l.coinRow(97, 100, 2);
    l.seg(111, 126, 2);
    l.enemy('ladybug', 116, 9); l.enemy('saw', 122, 9);
    l.coinArc(112, 120, 9, 2);
    l.lava(127, 129, 12, 14);
    l.seg(130, 144, 0);
    l.enemy('mouse', 136); l.enemy('frog', 141);
    l.bricks(132, 135, 8); l.excl(137, 137, 8);
    l.seg(145, 160, 1);
    l.enemy('spike', 150, 10); l.enemy('fly', 155, 9);
    l.seg(161, 176, 0);
    l.enemy('slime', 166); l.enemy('ladybug', 172);
    l.lava(177, 179, 12, 14);
    l.seg(180, 196, 0);
    l.enemy('saw', 186, 11); l.enemy('mouse', 192);
    l.seg(197, 207, 0);
    l.enemy('frog', 201);
    l.flagAt(203);
    L.push(l);
  }

  addCrumble(L);
  /* the six fourth stages go in as the last level of each world, so the world
     map stays six rows and every world gets one more stage */
  const extraStages = buildExtraLevels();
  for (let i = 0; i < extraStages.length; i++) L.splice(4 * i + 3, 0, extraStages[i]);

  addIce(L);
  addDoors(L);
  addCannons(L);
  addMovers(L);
  addTreasure(L);
  placeGold(L);
  placePickups(L);
  return L;
}

/* ---- Batch A passes: crumbling planks and the three hidden gold coins ---- */
function addCrumble(L) {
  /* optional routes only: every crumbling run sits above solid floor, so falling
     through costs a second, never a life, and no required jump depends on one */
  for (const li of [4, 8, 12, 16]) {
    const lv = L[li];
    const fr = lv.floorRow;
    let bestC = -1, bestLen = 0;
    for (let c = 8; c < lv.cols - 14; c++) {
      let len = 0;
      while (c + len < lv.cols && lv.grid[fr][c + len] === '#') len++;
      let clear = true;
      for (let d = 0; d < 5; d++) for (let rr = fr - 5; rr < fr; rr++) if (lv.grid[rr][c + d] !== ' ') clear = false;
      if (clear && len > bestLen && c > lv.start.c + 16 && (!lv.flag || c + 7 < lv.flag.c - 6)) { bestLen = len; bestC = c; }
      c += Math.max(1, len - 1);
    }
    if (bestC < 0) continue;
    const a = bestC + 2, b = a + 3, r = fr - 3;
    lv.crumble(a, b, r);
    lv.gold(a + 1, r - 2);
  }
}

function addTreasure(L) {
  /* one treasure door per level, set back from the main run, that leads to a
     coin room and back again */
  for (const lv of L) {
    const fr = lv.floorRow;
    let spot = -1;
    for (let c = Math.floor(lv.cols * 0.55); c < lv.cols - 20 && spot < 0; c++) {
      let ok = true;
      for (let d = -1; d <= 1; d++) {
        if (lv.grid[fr][c + d] !== '#') ok = false;
        for (let rr = fr - 3; rr < fr; rr++) if (lv.grid[rr][c + d] !== ' ') ok = false;
      }
      if (ok && (!lv.flag || c < lv.flag.c - 12)) spot = c;
    }
    if (spot < 0) continue;
    lv.set(spot, fr - 1, 'T');
    lv.set(spot, fr - 2, 'T');
  }
}

function stageByName(L, name) {
  for (let i = 0; i < L.length; i++) if (L[i].name === name) return L[i];
  return null;
}

function addMovers(L) {
  /* moving platforms, riding high enough to be a shortcut to the coins above
     and never the only way across a pit */
  const plan = [
    { name: 'الصحراء', axis: 'x', at: 0.35 }, { name: 'المستنقع', axis: 'y', at: 0.5 },
    { name: 'القلعة', axis: 'x', at: 0.42 }, { name: 'السماء العالية', axis: 'y', at: 0.6 },
    { name: 'الواحة', axis: 'x', at: 0.3 },
    { name: 'الرمال المتحركة', axis: 'x', at: 0.4 }, { name: 'سطح القلعة', axis: 'y', at: 0.55 }
  ];
  for (const pl of plan) {
    const lv = stageByName(L, pl.name);
    if (!lv) continue;
    const fr = lv.floorRow;
    let spot = -1;
    const from = Math.floor(lv.cols * pl.at);
    for (let c = from; c < Math.min(lv.cols - 16, from + 60) && spot < 0; c++) {
      let ok = true;
      for (let d = 0; d < 9; d++) {
        if (lv.grid[fr][c + d] !== '#') ok = false;
        for (let rr = fr - 5; rr < fr - 1; rr++) if (lv.grid[rr][c + d] !== ' ') ok = false;
      }
      if (ok) spot = c;
    }
    if (spot < 0) continue;
    /* low enough that a jump from the floor reaches it: a platform nobody can
       board is scenery, not a platform */
    if (pl.axis === 'x') lv.mover(spot + 1, fr - 2, 3, 'x', 3, 0.5);
    else lv.mover(spot + 2, fr - 3, 3, 'y', 2, 0.6);
  }
}

function addCannons(L) {
  /* one cannon in each of a few levels, on flat ground with open sky above it */
  for (const nm of ['البركان', 'الجبل', 'الأنفاق', 'الواحة', 'باب الملكة']) {
    const lv = stageByName(L, nm);
    if (!lv) continue;
    const fr = lv.floorRow;
    let spot = -1;
    for (let c = Math.floor(lv.cols * 0.3); c < lv.cols - 20 && spot < 0; c++) {
      let flat = true;
      for (let d = -2; d <= 2; d++) {
        if (lv.grid[fr][c + d] !== '#') flat = false;
        for (let rr = fr - 3; rr < fr; rr++) if (lv.grid[rr][c + d] !== ' ') flat = false;
      }
      if (flat) spot = c;
    }
    if (spot >= 0) lv.cannon(spot, -1);
  }
}

function addDoors(L) {
  /* a locked door on the main path, with its key a short walk back: the door is
     two tiles tall and only opens once the key is in hand */
  for (const nm of ['السماء', 'المضيق', 'القلعة الأخيرة', 'المستنقع العميق']) {
    const lv = stageByName(L, nm);
    if (!lv) continue;
    const fr = lv.floorRow;
    let spot = -1;
    for (let c = Math.floor(lv.cols * 0.45); c < lv.cols - 24 && spot < 0; c++) {
      let flat = true;
      /* the whole approach has to be plain walking ground: a spring or a gap
         before the door can carry the player past the key and lock them out */
      for (let d = -12; d <= 3; d++) {
        if (lv.grid[fr][c + d] !== '#') flat = false;
        for (let rr = fr - 4; rr < fr; rr++) if (lv.grid[rr][c + d] !== ' ') flat = false;
      }
      if (flat && (!lv.flag || c < lv.flag.c - 10)) spot = c;
    }
    if (spot < 0) continue;
    lv.key(spot - 3, fr - 1);
    lv.door(spot);
  }
}

function addIce(L) {
  /* slippery floor on the snow levels: flat ground, open sky above, and never
     right at a pit lip, so sliding is a surprise and not a death sentence */
  for (const nm of ['الثلج', 'القمم الثلجية', 'القمة']) {
    const lv = stageByName(L, nm);
    if (!lv) continue;
    const fr = lv.floorRow;
    const runs = [];
    let c = 8;
    while (c < lv.cols - 12) {
      let len = 0;
      while (c + len < lv.cols && lv.grid[fr][c + len] === '#') len++;
      let clear = true;
      for (let d = 0; d < 4; d++) if (lv.grid[fr - 1][c + d] !== ' ') clear = false;
      if (clear && len >= 9) runs.push(c + 2);
      c += Math.max(1, len);
    }
    const pick = runs.filter((v, i) => i % Math.max(1, Math.floor(runs.length / 3)) === 0).slice(0, 3);
    for (const a of pick) for (let d = 0; d < 6; d++) {
      if (lv.grid[fr][a + d] === '#' && lv.grid[fr - 1][a + d] === ' ') lv.grid[fr][a + d] = 'I';
    }
  }
}

function placePickups(L) {
  /* two power pickups per level, hanging at jump height above the floor */
  const KINDS = ['speed', 'shield', 'djump', 'magnet', 'glove'];
  for (let li = 0; li < L.length; li++) {
    const lv = L[li];
    const third = Math.floor(lv.cols / 3);
    for (let k = 0; k < 2; k++) {
      const kind = KINDS[(li + k) % KINDS.length];
      const c0 = 6 + k * third, c1 = Math.min(lv.cols - 7, c0 + third - 1);
      let pick = null;
      for (let c = c0; c <= c1; c++) {
        for (let r = lv.floorRow - 5; r <= lv.floorRow - 3; r++) {
          if (lv.grid[r][c] !== ' ') continue;
          if (lv.grid[r - 1][c] !== ' ' || lv.grid[r + 1][c] !== ' ') continue;
          if (lv.objs.some(o => o.t === 'pickup' && Math.abs(o.c - c) < 6)) continue;
          if (lv.objs.some(o => o.t === 'gold' && Math.abs(o.c - c) < 4)) continue;
          pick = { c: c, r: r };
          break;
        }
        if (pick) break;
      }
      if (pick) lv.pickup(kind, pick.c, pick.r);
    }
  }
}

function placeGold(L) {
  /* three per level, one per third, each one up in the air above a platform so
     you have to look up for it instead of tripping over it */
  const count = lv => lv.objs.filter(o => o.t === 'gold').length;
  for (const lv of L) {
    const third = Math.floor(lv.cols / 3);
    for (let k = 0; k < 3 && count(lv) < 3; k++) {
      const c0 = 5 + k * third, c1 = Math.min(lv.cols - 6, c0 + third - 1);
      let pick = null, loose = null;
      const want = lv.floorRow - 6;          /* the band a jump can actually reach */
      for (let c = c0; c <= c1; c++) {
        for (let r = 3; r < lv.rows - 1; r++) {
          if (lv.grid[r][c] !== ' ') continue;
          if (lv.grid[r - 1][c] !== ' ' || lv.grid[r + 1][c] !== ' ') continue;
          let below = -1;
          for (let rr = r + 2; rr < lv.rows; rr++) { if (lv.grid[rr][c] !== ' ') { below = rr; break; } }
          if (below < 0 || below - r > 3) continue;
          const bt = lv.grid[below][c];
          if (bt !== '#' && bt !== '=') continue;
          if (Math.abs(c - lv.start.c) < 4) continue;
          if (lv.flag && Math.abs(c - lv.flag.c) < 3) continue;
          if (lv.objs.some(o => o.t === 'gold' && Math.abs(o.c - c) < 5)) continue;
          const cand = { c: c, r: r };
          if (!loose) loose = cand;
          if (r <= lv.floorRow - 4 && (!pick || Math.abs(r - want) < Math.abs(pick.r - want))) pick = cand;
        }
      }
      const got = pick || loose;
      if (got) lv.gold(got.c, got.r);
    }
  }
}

const LEVELS = buildLevels();

/* ---------------- endless mode: generated levels behind a reachability gate ----------------
   Nothing here is hand placed: a level is built from a seed, then every pit in it is
   simulated with the same jump probe the story levels are checked with, and a level that
   cannot be crossed is thrown away and rebuilt from the next seed.                       */
function makeRng(seed) {
  let s = (seed >>> 0) || 0x9e3779b9;
  return function () {
    s ^= s << 13; s >>>= 0;
    s ^= s >> 17;
    s ^= s << 5; s >>>= 0;
    return s / 4294967296;
  };
}

function endlessDef(seed, n) {
  const R = makeRng(seed);
  const pick = a => a[Math.floor(R() * a.length) % a.length];
  const looks = [['grass', 'trees'], ['sand', 'desert'], ['stone', 'dirt'], ['snow', 'hills'], ['purple', 'castle'], ['grass', 'mushrooms']];
  const look = looks[n % looks.length];
  const cols = 110 + Math.min(80, n * 4);
  const l = new LB(cols, 15, look[0], look[1], 'لا نهائي ' + (n + 1), n + 1);
  const diff = Math.min(1, n / 14);
  const maxGap = 1 + Math.min(2, Math.floor(n / 4));
  const flagC = cols - 5;
  l.startAt(3);
  l.seg(0, 9, 0);
  let c = 10, h = 0, capH = 2;
  while (c < flagC - 14) {
    const end = Math.min(flagC - 14, c + 7 + Math.floor(R() * 9));
    h = clamp(h + (R() < 0.45 ? (R() < 0.5 ? 1 : -1) : 0), 0, capH);
    l.seg(c, end, h);
    const top = l.floorRow - h - 1;
    if (end - c >= 4) l.coinRow(c + 1, end - 1, top - 2);
    /* blocks stay well back from the lip: a brick row over the take-off cuts the
       jump arc and drops you into the pit */
    if (end - c >= 12 && R() < 0.7) {
      const bc = c + 2 + Math.floor(R() * (end - c - 10));
      l.bricks(bc, bc + 1, top - 3);
      if (R() < 0.6) l.q(bc + 2, bc + 2, top - 3);
    }
    const kinds = diff < 0.35 ? ['slime', 'mouse']
      : (diff < 0.7 ? ['slime', 'mouse', 'ladybug', 'frog']
      : ['mouse', 'ladybug', 'frog', 'bee', 'fly', 'spike']);
    const nEn = 1 + Math.floor(R() * (1 + Math.round(diff * 2)));
    for (let k = 0; k < nEn; k++) {
      const ec = c + 2 + Math.floor(R() * Math.max(1, end - c - 3));
      l.enemy(pick(kinds), ec, top);
    }
    if (end - c >= 12 && R() < 0.3 + diff * 0.35) {
      const sc = c + 4 + Math.floor(R() * Math.max(1, end - c - 9));
      l.spikes(sc, Math.min(end - 4, sc + 1), top);
    }
    if (R() < 0.3 || (c === 10)) l.gem(c + 1 + Math.floor(R() * Math.max(1, end - c - 2)), top - 3);
    if (R() < 0.22 && end - c >= 12) {
      const lc = c + 3;
      l.ladder(lc, top - 3, top);
      l.plat(lc + 1, lc + 3, top - 4);
    }
    if (R() < 0.16) l.spring(c + 2, top);
    const gap = 1 + Math.floor(R() * maxGap);
    if (end + 1 + gap >= flagC - 14) { c = end + 1; break; }
    l.coinArc(end + 1, end + gap, top - 3, 1);
    /* the far side of a pit never rises above the take-off side unless the pit is a
       single tile: a run-up into a taller wall is what makes a generated level
       unbeatable, and this keeps the generator from throwing away most of its seeds */
    capH = gap === 1 ? Math.min(2, h + 1) : h;
    c = end + 1 + gap;
  }
  l.seg(c, cols - 1, 0);
  l.flagAt(flagC);
  placePickups([l]);
  placeGold([l]);
  return l;
}

/* the floor under the whole gate: one flat run, nothing to fall into */
function endlessSafeDef(n) {
  const l = new LB(130, 15, 'grass', 'trees', 'لا نهائي ' + (n + 1), n + 1);
  l.startAt(3);
  l.seg(0, 129, 0);
  l.coinRow(8, 16, 10);
  l.bricks(30, 33, 9);
  l.enemy('slime', 26);
  l.enemy('mouse', 44);
  l.flagAt(124);
  placePickups([l]);
  placeGold([l]);
  return l;
}

function endlessValid(def) {
  const lv = buildLevel(def);
  if (!lv.flag) return false;
  if (!isSolidAt(lv, def.start.c, def.start.r + 1)) return false;
  for (const g of gapCheckLevel(lv)) if (!g.ok) return false;
  return true;
}

function endlessLevel(n) {
  const base = ((n + 1) * 2654435761) >>> 0;
  for (let k = 0; k < 20; k++) {
    const def = endlessDef((base + k * 104729) >>> 0, n);
    if (endlessValid(def)) { def.gateTries = k + 1; def.gateSafe = false; return def; }
  }
  const safe = endlessSafeDef(n);
  safe.gateTries = 20; safe.gateSafe = true;
  return safe;
}

/* the queen's arena: one flat run, two high ledges to dodge from, no pits */
function buildBossArena() {
  const l = new LB(34, 15, 'purple', 'castle', 'عرين الملكة', 0);
  l.startAt(8);
  l.seg(0, 33, 0);
  l.plat(2, 4, 9);
  l.plat(29, 31, 9);
  l.coinRow(14, 19, 7);
  l.gold(11, 5); l.gold(22, 5);
  l.gem(16, 4);
  l.pickup('shield', 2, 9);
  return l;
}
