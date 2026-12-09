'use strict';
/* UI screens, state machine, main loop */

let menuCam = 0;
const BTN = {};

function screenButtons() {
  const s = G.state;
  if (s === 'menu') return [
    { x: 470, y: 348, w: 340, h: 88, label: 'ابدأ', act: () => { G.endless = null; G.bossLevel = false; startGame(0); }, primary: 1 },
    { x: 470, y: 448, w: 340, h: 72, label: 'المراحل', act: () => { G.state = 'levels'; } },
    { x: 470, y: 532, w: 340, h: 72, label: 'الشخصيات', act: () => { G.state = 'chars'; } },
    { x: 470, y: 616, w: 340, h: 72, label: 'عن اللعبة', act: () => { G.state = 'credits'; } },
    { x: 40, y: 40, w: 168, h: 64, label: save.muted ? 'الصوت مقفول' : 'الصوت مفتوح', act: toggleMute, small: 1 },
    { x: VW - 208, y: 40, w: 168, h: 64, label: 'لا نهائي', act: startEndless, small: 1 }
  ];
  if (s === 'chars') {
    const out = [];
    for (let i = 0; i < CHARS.length; i++) {
      const col = i % 2, row = Math.floor(i / 2);
      out.push({ x: 148 + col * 500, y: 150 + row * 222, w: 464, h: 210, label: '', char: i, act: () => pickChar(i) });
    }
    out.push({ x: 40, y: 40, w: 156, h: 62, label: 'رجوع', act: () => { G.state = 'menu'; }, small: 1 });
    return out;
  }
  if (s === 'levels') {
    const out = [];
    for (let i = 0; i < LEVELS.length; i++) {
      const n = mapNode(i);
      out.push({
        x: n.x - 32, y: n.y - 32, w: 64, h: 64, label: '',
        act: () => { G.endless = null; G.bossLevel = false; startGame(i); }, locked: i + 1 > save.unlocked, node: i
      });
    }
    out.push({ x: 40, y: 40, w: 156, h: 62, label: 'رجوع', act: () => { G.state = 'menu'; }, small: 1 });
    return out;
  }
  if (s === 'credits') {
    const out = [];
    for (const it of aboutLayout().items) {
      out.push({ x: it.btn.x, y: it.btn.y, w: it.btn.w, h: it.btn.h, label: it.L.text, link: true, act: () => openLink(it.L.url) });
    }
    out.push({ x: 470, y: 632, w: 340, h: 66, label: 'رجوع', act: () => { G.state = 'menu'; } });
    return out;
  }
  if (s === 'pause') return [
    { x: 470, y: 330, w: 340, h: 92, label: 'متابعة', act: resumeGame, primary: 1 },
    { x: 470, y: 438, w: 340, h: 78, label: 'من الأول', act: restartLevel },
    { x: 470, y: 532, w: 340, h: 78, label: 'القائمة', act: () => { G.state = 'menu'; AudioSys.music(false); } }
  ];
  if (s === 'complete') return [
    { x: 470, y: 452, w: 340, h: 92, label: G.bossLevel ? 'رجعت للقائمة' : ((G.endless || G.levelIndex + 1 < LEVELS.length) ? 'المرحلة الجاية' : 'الوحش'), act: nextLevel, primary: 1 },
    { x: 470, y: 560, w: 340, h: 78, label: 'القائمة', act: () => { G.state = 'menu'; AudioSys.music(false); } }
  ];
  if (s === 'gameover') return [
    { x: 470, y: 420, w: 340, h: 92, label: 'حاول تاني', act: retryLevel, primary: 1 },
    { x: 470, y: 528, w: 340, h: 78, label: 'القائمة', act: () => { G.state = 'menu'; AudioSys.music(false); } }
  ];
  return [];
}

function toggleMute() {
  save.muted = !save.muted;
  AudioSys.setMuted(save.muted);
  saveGame();
}

function pickChar(i) {
  const ch = CHARS[i];
  const owned = ch.price === 0 || save.owned[ch.id];
  if (!owned) {
    if ((save.coins || 0) < ch.price) {
      G.msg = 'محتاج ' + ch.price + ' عملة'; G.msgT = 1.8;
      AudioSys.play('tap', 0.75, 0.6);
      return;
    }
    save.coins = (save.coins || 0) - ch.price;
    save.owned[ch.id] = 1;
    AudioSys.play('power', 1.1, 0.85);
  }
  save.char = ch.id;
  setHeroColor(ch.color);
  G.msg = ch.name + ' اتختار'; G.msgT = 1.4;
  AudioSys.play('tap', 1, 0.6);
  saveGame();
}

function drawChars() {
  const bg = ctx.createRadialGradient(VW / 2, VH * 0.4, 80, VW / 2, VH * 0.4, 820);
  bg.addColorStop(0, '#1d2744');
  bg.addColorStop(1, '#070b16');
  ctx.fillStyle = bg; ctx.fillRect(0, 0, VW, VH);
  const hg = ctx.createRadialGradient(VW / 2, 70, 10, VW / 2, 70, 420);
  hg.addColorStop(0, 'rgba(255,211,77,0.16)');
  hg.addColorStop(1, 'rgba(255,211,77,0)');
  ctx.fillStyle = hg; ctx.fillRect(0, 0, VW, 220);

  drawText('الشخصيات', VW / 2, 64, 48, '#ffd34d');
  ctx.fillStyle = 'rgba(8,14,30,0.55)';
  roundRect(ctx, VW - 306, 34, 266, 62, 18); ctx.fill();
  ctx.drawImage(IMG.coin, VW - 296, 40, 50, 50);
  drawText('عملاتك ' + (save.coins || 0), VW - 232, 66, 30, '#ffe9a8', 'left');

  for (const b of screenButtons()) {
    if (b.char === undefined) { drawButton(b); continue; }
    drawCharCard(b);
  }
  drawText('بتكسب خبرة بالعملات والجواهر والوحوش اللي بتدوس عليها وكل مرحلة بتخلصها', VW / 2, 668, 21, 'rgba(200,214,240,0.8)');
  if (G.msgT > 0) {
    ctx.globalAlpha = Math.min(1, G.msgT);
    drawText(G.msg, VW / 2, 702, 28, '#ffffff');
    ctx.globalAlpha = 1;
  }
}

function drawCharCard(b) {
  const ch = CHARS[b.char];
  const owned = ch.price === 0 || save.owned[ch.id];
  const picked = save.char === ch.id;
  const lvl = charLevel(ch.id);
  const xp = charXp(ch.id), nextXp = charXpNext(ch.id), floorXp = charXpFloor(ch.id);

  ctx.fillStyle = picked ? 'rgba(255,211,77,0.16)' : 'rgba(255,255,255,0.06)';
  roundRect(ctx, b.x, b.y, b.w, b.h, 26); ctx.fill();
  ctx.strokeStyle = picked ? '#ffd34d' : (owned ? 'rgba(120,255,190,0.55)' : 'rgba(255,255,255,0.22)');
  ctx.lineWidth = picked ? 5 : 3; ctx.stroke();

  /* portrait, with the aura and crown the character has earned */
  const spr = IMG['hero_' + ch.color + '_front'];
  const px = b.x + 96, py = b.y + 98;
  /* the portrait breathes: each character on its own beat, the chosen one a bit
     more, so the screen is never a row of frozen pictures                     */
  const beat = (G.t || 0) * 2.3 + b.char * 1.1;
  const bob = Math.sin(beat) * (picked ? 7 : 3.5);
  const sc = 1 + Math.sin(beat) * 0.028;
  ctx.fillStyle = 'rgba(0,0,0,0.14)';
  ctx.beginPath(); ctx.ellipse(px, py + 56, 44 + bob * 0.5, 12, 0, 0, Math.PI * 2); ctx.fill();
  if (owned) drawCharAura(px, py - 6 + bob * 0.6, 64, lvl);
  if (spr) {
    ctx.globalAlpha = owned ? 1 : 0.45;
    ctx.save();
    ctx.translate(px, py + bob);
    ctx.rotate(Math.sin(beat * 0.5) * 0.022);
    ctx.scale(sc, 2 - sc);
    ctx.drawImage(spr, -62, -62, 124, 124);
    ctx.restore();
    ctx.globalAlpha = 1;
  }
  if (owned && lvl >= 5) drawCharCrown(px, py + bob - 62 + 30, 42);

  const rx = b.x + b.w - 30;
  drawText(ch.name, rx, b.y + 42, 32, '#ffffff', 'right');
  drawText(ch.perk, rx, b.y + 78, 22, '#c9d6f0', 'right');

  /* level badge */
  ctx.fillStyle = picked ? 'rgba(255,211,77,0.92)' : 'rgba(120,170,255,0.85)';
  roundRect(ctx, rx - 124, b.y + 96, 124, 32, 12); ctx.fill();
  drawText('مستوى ' + lvl, rx - 62, b.y + 113, 22, '#101828');

  /* experience towards the next level, numbers left to right like every HUD number */
  const bw = b.w - 200;
  const bx = rx - bw, by = b.y + 152;
  ctx.fillStyle = 'rgba(255,255,255,0.16)';
  roundRect(ctx, bx, by, bw, 12, 6); ctx.fill();
  const frac = nextXp === null ? 1 : Math.max(0, Math.min(1, (xp - floorXp) / Math.max(1, nextXp - floorXp)));
  ctx.fillStyle = nextXp === null ? '#7fffbe' : '#7fd0ff';
  roundRect(ctx, bx, by, Math.max(6, bw * frac), 12, 6); ctx.fill();
  ctx.direction = 'ltr';
  drawText(nextXp === null ? 'MAX' : (xp - floorXp) + ' / ' + (nextXp - floorXp), rx, by - 14, 18, '#9fb0d0', 'right');
  ctx.direction = 'rtl';

  /* what the next level adds */
  let bonus = 'وصل لأقصى قوة';
  if (nextXp !== null) {
    const parts = [];
    const sp = Math.round(ch.grow.spd * 100), jp = Math.round(ch.grow.jmp * 100);
    if (sp) parts.push('سرعة +' + sp + '%');
    if (jp) parts.push('نطة +' + jp + '%');
    if (ch.grow.shield) parts.push('درع +' + ch.grow.shield.toFixed(1) + 'ث');
    bonus = 'بعد كده: ' + parts.join('  ·  ');
  }
  ctx.font = '900 17px Cairo, Almarai, sans-serif';
  const bwid = Math.min(b.w - 60, ctx.measureText(bonus).width + 4);
  drawText(bonus, rx, b.y + b.h - 16, 17, '#ffe9a8', 'right');

  /* picked / owned / price, as a chip in the corner so it never crowds the numbers */
  let state = '', scol = '#ffffff';
  if (picked) { state = 'مختار'; scol = '#ffd34d'; }
  else if (owned) { state = 'مملوك'; scol = '#7fffbe'; }
  else { state = ch.price + ' عملة'; scol = '#ffb86b'; }
  ctx.fillStyle = 'rgba(6,11,24,0.72)';
  roundRect(ctx, b.x + 16, b.y + 14, 116, 34, 12); ctx.fill();
  ctx.strokeStyle = scol; ctx.lineWidth = 2; ctx.stroke();
  drawText(state, b.x + 74, b.y + 32, 21, scol);
}

function startGame(i) {
  AudioSys.resume();
  AudioSys.music(true);
  G.score = 0; G.coins = 0; G.bankedCoins = 0; G.lives = 3; G.gems = 0; G.gemSet = {};
  G.respawnPoint = null;
  G.state = 'play';
  loadLevel(i || 0);
}

function resumeGame() { G.state = 'play'; }

function retryLevel() {
  G.lives = 3;
  G.respawnPoint = null;
  G.state = 'play';
  loadLevel(G.levelIndex);
  AudioSys.resume();
  AudioSys.music(true);
}

function restartLevel() {
  G.state = 'play';
  G.respawnPoint = null;
  loadLevel(G.levelIndex);
}

function startEndless() {
  G.bossLevel = false;
  G.endless = { n: 0, best: 0 };
  startGame(0);
}

function startBoss() {
  G.endless = null;
  G.bossLevel = true;
  G.bossHp = 9;
  startGame(0);
  G.lives = 5;
}

function nextLevel() {
  if (G.bossLevel) {
    G.bossLevel = false;
    G.boss = null;
    G.state = 'menu';
    AudioSys.music(false);
    return;
  }
  if (G.endless) {
    G.state = 'play';
    G.respawnPoint = null;
    G.endless.n++;
    loadLevel(0);
    return;
  }
  if (G.levelIndex + 1 < LEVELS.length) {
    G.state = 'play';
    G.respawnPoint = null;
    loadLevel(G.levelIndex + 1);
  } else {
    startBoss();
  }
}

function togglePause() {
  if (G.state === 'play') { G.state = 'pause'; AudioSys.music(false); }
  else if (G.state === 'pause') { G.state = 'play'; AudioSys.music(true); }
}

function uiTap(p) {
  if (G.state === 'play') {
    if (inRect(p, { x: 20, y: 20, w: 84, h: 84 })) { togglePause(); return; }
    return;
  }
  const list = screenButtons();
  for (const b of list) {
    if (inRect(p, b) && !b.locked) { AudioSys.play('tap', 1, 0.5); b.act(); return; }
  }
}

function drawButton(b) {
  const hov = b.primary;
  if (hov) {
    const gl = ctx.createRadialGradient(b.x + b.w / 2, b.y + b.h / 2, 10, b.x + b.w / 2, b.y + b.h / 2, b.w * 0.75);
    gl.addColorStop(0, 'rgba(255,211,77,0.30)');
    gl.addColorStop(1, 'rgba(255,211,77,0)');
    ctx.fillStyle = gl;
    ctx.fillRect(b.x - 90, b.y - 60, b.w + 180, b.h + 120);
  }
  const g = ctx.createLinearGradient(0, b.y, 0, b.y + b.h);
  if (b.locked) { g.addColorStop(0, '#3a4258'); g.addColorStop(1, '#2a3044'); }
  else if (hov) { g.addColorStop(0, '#ffd34d'); g.addColorStop(1, '#f08c1a'); }
  else { g.addColorStop(0, 'rgba(255,255,255,0.20)'); g.addColorStop(1, 'rgba(255,255,255,0.10)'); }
  ctx.fillStyle = g;
  roundRect(ctx, b.x, b.y, b.w, b.h, b.small ? 18 : 26);
  ctx.fill();
  ctx.strokeStyle = hov && !b.locked ? 'rgba(255,255,255,0.85)' : 'rgba(255,255,255,0.35)';
  ctx.lineWidth = 3; ctx.stroke();
  let size = b.small ? 26 : (b.level ? (b.h < 90 ? 24 : 30) : 40);
  /* long level names must never touch the tile border */
  const maxW = b.w - 26;
  ctx.font = '900 ' + size + 'px Cairo, Almarai, sans-serif';
  while (size > 18 && ctx.measureText(b.label).width > maxW) {
    size -= 1;
    ctx.font = '900 ' + size + 'px Cairo, Almarai, sans-serif';
  }
  drawText(b.label, b.x + b.w / 2, b.y + b.h / 2 + 2, size, b.locked ? '#8b93a8' : (hov ? '#3b2405' : '#ffffff'));
  if (b.locked) drawText('مقفول', b.x + b.w / 2, b.y + b.h - 26, 20, '#8b93a8');
}

function dim(alpha) {
  ctx.fillStyle = 'rgba(4,7,18,' + alpha + ')';
  ctx.fillRect(0, 0, VW, VH);
}

function drawMenuScene(dt) {
  const lv = G.menuLevel;
  if (!lv) return;
  menuCam += dt * 26;
  const cam = { x: 700 + Math.sin(menuCam * 0.004) * 200, y: 170 };
  drawBackground(lv, cam);
  drawDecor(lv, cam);
  drawTiles(lv, cam);
  drawEntities(lv, cam);
  if (!G.menuPlayer) G.menuPlayer = new Player(14, 11);
  drawPlayer(G.menuPlayer, cam);
}

function drawMenu() {
  dim(0.18);
  const g = ctx.createLinearGradient(0, 0, 0, VH);
  g.addColorStop(0, 'rgba(6,10,26,0.55)');
  g.addColorStop(0.55, 'rgba(6,10,26,0.15)');
  g.addColorStop(1, 'rgba(6,10,26,0.75)');
  ctx.fillStyle = g; ctx.fillRect(0, 0, VW, VH);

  ctx.save();
  ctx.textAlign = 'center';
  ctx.font = '900 118px Cairo, Almarai, sans-serif';
  ctx.fillStyle = 'rgba(255,200,60,0.25)';
  ctx.fillText('Mighter', VW / 2 + 4, 250);
  /* a light sweeping across the logo, so the title reads as alive */
  const tg = ctx.createLinearGradient(VW / 2 - 320, 0, VW / 2 + 320, 0);
  const ph = ((G.t || 0) * 0.30) % 1.2 - 0.1;
  tg.addColorStop(0, '#ffd34d');
  tg.addColorStop(Math.max(0, Math.min(0.999, ph - 0.12)), '#ffd34d');
  tg.addColorStop(Math.max(0, Math.min(0.999, ph)), '#fff8d8');
  tg.addColorStop(Math.max(0, Math.min(0.999, ph + 0.12)), '#ffd34d');
  tg.addColorStop(1, '#ffd34d');
  ctx.fillStyle = tg;
  ctx.fillText('Mighter', VW / 2, 244);
  ctx.restore();
  drawText('لعبة منصات', VW / 2, 330, 38, '#eaf2ff');
  screenButtons().forEach(drawButton);
  drawText('الشمال واليمين للحركة  -  السهم لفوق للنط  -  اللي تحت للسلالم', VW / 2, 700, 22, 'rgba(255,255,255,0.75)');
}

const WORLDS = ['الحقول', 'الصحراء', 'المستنقع', 'القلعة', 'الجبل', 'القلعة الأخيرة'];
function mapNode(i) {
  const row = Math.floor(i / 4), col = i % 4;
  const even = row % 2 === 0;
  return { x: even ? 350 + col * 195 : 935 - col * 195, y: 180 + row * 90, row: row };
}

function drawLevelSelect() {
  const bg = ctx.createRadialGradient(VW / 2, VH * 0.42, 80, VW / 2, VH * 0.42, 780);
  bg.addColorStop(0, '#1b2440');
  bg.addColorStop(1, '#080c18');
  ctx.fillStyle = bg; ctx.fillRect(0, 0, VW, VH);

  /* faint map texture so the screen reads as a place, not a grid of tiles */
  ctx.save();
  ctx.globalAlpha = 0.10;
  for (let i = 0; i < 90; i++) {
    const x = (i * 397) % VW, y = (i * 211) % VH;
    ctx.fillStyle = i % 3 === 0 ? '#7fd0ff' : '#ffd34d';
    ctx.beginPath(); ctx.arc(x, y, 1.6 + (i % 3), 0, Math.PI * 2); ctx.fill();
  }
  ctx.restore();

  drawText('خريطة العالم', VW / 2, 92, 52, '#ffd34d');
  drawText('كل مرحلة بتفتح لما تخلص اللي قبلها', VW / 2, 140, 24, '#c9d6f0');

  /* the road, drawn first so it passes behind the stops */
  ctx.lineCap = 'round';
  for (let i = 0; i < LEVELS.length - 1; i++) {
    const a = mapNode(i), b = mapNode(i + 1);
    const open = i + 2 <= save.unlocked;
    ctx.strokeStyle = open ? 'rgba(255,211,77,0.7)' : 'rgba(255,255,255,0.13)';
    ctx.lineWidth = open ? 10 : 7;
    ctx.beginPath();
    ctx.moveTo(a.x, a.y);
    if (a.row !== b.row) ctx.quadraticCurveTo(b.x, a.y, b.x, b.y);
    else ctx.lineTo(b.x, b.y);
    ctx.stroke();
  }

  /* world names sit on the free side of each row */
  for (let w = 0; w < WORLDS.length; w++) {
    const a = mapNode(w * 4);
    /* the row's outer edge: even rows run left to right, odd rows right to left */
    const lx = (w % 2 === 0) ? 168 : VW - 190;
    const ly = a.y + 2;
    ctx.save();
    ctx.fillStyle = 'rgba(255,211,77,0.12)';
    roundRect(ctx, lx - 92, ly - 34, 184, 70, 16); ctx.fill();
    ctx.restore();
    /* the longest world name must fit its plate on the narrow side of the map */
    let wsz = 28;
    ctx.font = '900 ' + wsz + 'px Cairo, Almarai, sans-serif';
    while (wsz > 18 && ctx.measureText(WORLDS[w]).width > 168) { wsz -= 1; ctx.font = '900 ' + wsz + 'px Cairo, Almarai, sans-serif'; }
    drawText(WORLDS[w], lx, ly + 2, wsz, '#ffe9a8');
    drawText('عالم ' + (w + 1), lx, ly + 30, 17, '#9fb0d0');
  }

  for (const b of screenButtons()) {
    if (b.node === undefined) { drawButton(b); continue; }
    const i = b.node, open = i + 1 <= save.unlocked, done = i + 1 < save.unlocked;
    const cx = b.x + b.w / 2, cy = b.y + b.h / 2, R = 26;
    const next = i + 1 === save.unlocked;
    if (next) {
      const gl = ctx.createRadialGradient(cx, cy, 8, cx, cy, R + 26);
      gl.addColorStop(0, 'rgba(255,211,77,0.55)');
      gl.addColorStop(1, 'rgba(255,211,77,0)');
      ctx.fillStyle = gl;
      ctx.beginPath(); ctx.arc(cx, cy, R + 26, 0, Math.PI * 2); ctx.fill();
    }
    const g = ctx.createLinearGradient(cx, cy - R, cx, cy + R);
    if (!open) { g.addColorStop(0, '#39415a'); g.addColorStop(1, '#232941'); }
    else if (next) { g.addColorStop(0, '#ffd34d'); g.addColorStop(1, '#f08c1a'); }
    else if (done) { g.addColorStop(0, '#5ad1b0'); g.addColorStop(1, '#2b8f78'); }
    else { g.addColorStop(0, '#7fb4ff'); g.addColorStop(1, '#3d6fd0'); }
    ctx.fillStyle = g;
    ctx.beginPath(); ctx.arc(cx, cy, R, 0, Math.PI * 2); ctx.fill();
    ctx.strokeStyle = next ? '#fff6d0' : 'rgba(255,255,255,0.4)';
    ctx.lineWidth = next ? 5 : 3; ctx.stroke();
    if (open) drawText(String(i + 1), cx, cy + 9, 26, next ? '#3b2405' : '#ffffff');
    else {
      /* a drawn padlock, no emoji */
      ctx.strokeStyle = '#9fb0d0'; ctx.lineWidth = 5;
      ctx.beginPath(); ctx.arc(cx, cy - 6, 9, Math.PI, 0); ctx.stroke();
      ctx.fillStyle = '#9fb0d0';
      roundRect(ctx, cx - 12, cy - 6, 24, 20, 5); ctx.fill();
    }
    if (save.stars[String(i)]) ctx.drawImage(IMG.star, cx + R - 18, cy - R - 8, 30, 30);
    const bt = save.times[String(i)];
    /* keep the time inside its row, away from the world label on the outer edge */
    const inRow = (b.y > 0 && mapNode(i).row % 2 === 0);
    if (bt !== undefined && open) {
      if (inRow) drawText(fmtTime(bt), cx + R + 14, cy + 6, 19, '#cfe8ff', 'left');
      else drawText(fmtTime(bt), cx - R - 14, cy + 6, 19, '#cfe8ff', 'right');
    }
  }
}

/* ---------------- about screen ---------------- */
/* the sparkle the developer wrote at the end of the line; drawn as vector art so it
   looks the same on every device and in the test renderer (no emoji font needed) */
const ABOUT_SPARK = '\u2728';
const ABOUT_TEXT = "Thank you for using the game. I hope you enjoyed it. I'm Zico, the game developer. Thanks, and please note that some services were used.";
const ABOUT_LINKS = [
  { label: 'Follow me on YouTube', text: 'youtube.com/@iam-zico', url: 'https://www.youtube.com/@iam-zico' },
  { label: 'Github', text: 'github.com/Devzico', url: 'https://github.com/Devzico' }
];

function openLink(url) {
  try {
    if (window.Android && window.Android.openUrl) { window.Android.openUrl(url); return; }
  } catch (err) {}
  try { window.open(url, '_blank'); } catch (err2) {}
}

function wrapAbout(str, maxW, size) {
  ctx.direction = 'ltr';
  ctx.font = '700 ' + size + 'px Cairo, Almarai, sans-serif';
  const words = str.split(' ');
  const out = [];
  let cur = '';
  for (const w of words) {
    if (cur && ctx.measureText(cur + ' ' + w).width > maxW) { out.push(cur); cur = w; } else { cur = cur ? cur + ' ' + w : w; }
  }
  if (cur) out.push(cur);
  return out;
}

function drawSparkle(x, y, r, color) {
  const k = r * 0.30;
  ctx.fillStyle = color;
  ctx.beginPath();
  ctx.moveTo(x, y - r);
  ctx.quadraticCurveTo(x + k, y - k, x + r, y);
  ctx.quadraticCurveTo(x + k, y + k, x, y + r);
  ctx.quadraticCurveTo(x - k, y + k, x - r, y);
  ctx.quadraticCurveTo(x - k, y - k, x, y - r);
  ctx.fill();
}

function aboutLayout() {
  const size = 30;
  const lines = wrapAbout(ABOUT_TEXT, 940, size);
  const items = [];
  let y = 132 + (lines.length - 1) * 44 + 64;
  for (const L of ABOUT_LINKS) {
    const btn = { x: VW / 2 - 270, y: y + 30, w: 540, h: 66 };
    items.push({ L: L, labelY: y, btn: btn });
    y = btn.y + btn.h + 44;
  }
  return { lines: lines, items: items, size: size };
}

function drawLinkPill(L, r) {
  ctx.direction = 'ltr';
  ctx.fillStyle = 'rgba(80,140,255,0.26)';
  roundRect(ctx, r.x, r.y, r.w, r.h, 20); ctx.fill();
  ctx.strokeStyle = 'rgba(150,195,255,0.95)';
  ctx.lineWidth = 3; ctx.stroke();
  const size = 28;
  ctx.font = '900 ' + size + 'px Cairo, Almarai, sans-serif';
  const tw = ctx.measureText(L.text).width;
  const arrow = 30;
  const tx = r.x + (r.w - (tw + arrow)) / 2;
  const cy = r.y + r.h / 2;
  drawText(L.text, tx, cy - 3, size, '#eaf3ff', 'left');
  /* underline so it reads as a link */
  ctx.strokeStyle = 'rgba(205,228,255,0.95)';
  ctx.lineWidth = 3;
  ctx.beginPath();
  ctx.moveTo(tx, cy + 24);
  ctx.lineTo(tx + tw, cy + 24);
  ctx.stroke();
  /* out-arrow */
  const ax = tx + tw + 14, ay = cy;
  ctx.strokeStyle = 'rgba(225,240,255,0.98)';
  ctx.lineWidth = 4;
  ctx.lineCap = 'round';
  ctx.beginPath();
  ctx.moveTo(ax, ay + 10); ctx.lineTo(ax + 16, ay - 10);
  ctx.moveTo(ax + 4, ay - 10); ctx.lineTo(ax + 16, ay - 10); ctx.lineTo(ax + 16, ay + 2);
  ctx.stroke();
  ctx.lineCap = 'butt';
}

function drawCredits() {
  dim(0.90);
  const lay = aboutLayout();
  let y = 132;
  const n = lay.lines.length;
  for (let i = 0; i < n; i++) {
    const l = lay.lines[i];
    ctx.direction = 'ltr';
    if (i === n - 1) {
      /* last line: centre the text plus the sparkle the developer wrote after it */
      ctx.font = '700 ' + lay.size + 'px Cairo, Almarai, sans-serif';
      const tw = ctx.measureText(l).width;
      const gap = 18, sr = 15;
      const x0 = (VW - (tw + gap + sr * 2)) / 2;
      drawText(l, x0, y, lay.size, '#e8eefc', 'left', 700);
      drawSparkle(x0 + tw + gap + sr, y - 6, sr, '#ffe07a');
      drawSparkle(x0 + tw + gap + sr * 2 + 6, y + 12, sr * 0.55, '#ffd34d');
    } else {
      drawText(l, VW / 2, y, lay.size, '#e8eefc', 'center', 700);
    }
    y += 44;
  }
  for (const it of lay.items) {
    drawText(it.L.label, VW / 2, it.labelY, 28, '#cfe0ff', 'center', 700);
    drawLinkPill(it.L, it.btn);
  }
  ctx.direction = 'rtl';
  screenButtons().forEach(function (b) { if (!b.link) drawButton(b); });
}

function drawPause() {
  dim(0.6);
  drawText('متوقف', VW / 2, 250, 72, '#ffd34d');
  screenButtons().forEach(drawButton);
}

function drawComplete() {
  dim(0.62);
  drawText('خلصت المرحلة', VW / 2, 170, 60, '#ffd34d');
  drawText(G.level ? G.level.name : '', VW / 2, 226, 32, '#dfe9ff');
  const bt = save.times[String(G.levelIndex)];
  drawText('الوقت ' + fmtTime(G.time || 0) + (bt !== undefined ? '   أفضل ' + fmtTime(bt) : ''), VW / 2, 282, 34, '#ffffff');
  drawText('النقاط ' + G.score, VW / 2, 324, 32, '#ffffff');
  const gt = G.level ? G.level.goldTotal : 3;
  drawText('الذهب ' + (G.gold || 0) + '/' + gt + ((G.gold || 0) >= gt ? '   نجمة' : ''), VW / 2, 364, 32, '#ffe9a8');
  drawText('الجواهر ' + G.gems, VW / 2, 402, 30, '#bcdcff');
  screenButtons().forEach(drawButton);
}

function drawGameOver() {
  dim(0.72);
  drawText('الأرواح خلصت', VW / 2, 220, 68, '#ff8a8a');
  drawText('النقاط: ' + G.score, VW / 2, 310, 40, '#ffffff');
  drawText('العملات: ' + G.coins, VW / 2, 366, 34, '#ffe9a8');
  screenButtons().forEach(drawButton);
}

function drawLoading() {
  ctx.fillStyle = '#0a1020';
  ctx.fillRect(0, 0, VW, VH);
  drawText('Mighter', VW / 2, VH / 2 - 60, 90, '#ffd34d');
  const w = 460, x = (VW - w) / 2, y = VH / 2 + 40;
  ctx.fillStyle = 'rgba(255,255,255,0.15)';
  roundRect(ctx, x, y, w, 20, 10); ctx.fill();
  ctx.fillStyle = '#ffd34d';
  roundRect(ctx, x, y, Math.max(10, w * IMG_PROGRESS), 20, 10); ctx.fill();
  drawText('بيتحمل...', VW / 2, y + 66, 26, '#c9d6f0');
}

/* ---------------- debug: level map, two 60-tile segments per screen ---------------- */
function drawMap(li, segIdx) {
  const lv = buildLevel(LEVELS[li]);
  ctx.fillStyle = '#0a1020'; ctx.fillRect(0, 0, VW, VH);
  const SEGW = 60, s = 0.30;
  for (let k = 0; k < 2; k++) {
    const seg = segIdx * 2 + k;
    const c0 = seg * SEGW;
    if (c0 >= lv.cols) break;
    const ox = 12, oy = 12 + k * 330;
    ctx.save();
    ctx.translate(ox, oy);
    ctx.scale(s, s);
    ctx.fillStyle = '#141b33';
    ctx.fillRect(0, 0, SEGW * TILE, lv.pxH);
    for (let r = 0; r < lv.rows; r++) for (let c = c0; c < Math.min(lv.cols, c0 + SEGW); c++) {
      const ch = lv.grid[r][c];
      if (ch === ' ') continue;
      ctx.fillStyle = ch === '#' ? '#4f8f4f' : (ch === '=' ? '#c98f4e' : (ch === 'B' ? '#b0603a' :
        (ch === 'S' ? '#e0e0e0' : (ch === '~' ? '#3b7dd8' : (ch === 'L' ? '#e0b060' :
          (ch === 'J' ? '#7fd0ff' : '#ffd34d'))))));
      ctx.fillRect((c - c0) * TILE, r * TILE, TILE, TILE);
    }
    ctx.fillStyle = '#ffe066';
    for (const co of lv.coins) if (co.x / TILE >= c0 && co.x / TILE < c0 + SEGW) ctx.fillRect(co.x - c0 * TILE - 7, co.y - 7, 14, 14);
    ctx.fillStyle = '#4dabf7';
    for (const g of lv.gems) if (g.x / TILE >= c0 && g.x / TILE < c0 + SEGW) ctx.fillRect(g.x - c0 * TILE - 14, g.y - 14, 28, 28);
    ctx.fillStyle = '#ff5555';
    for (const e of lv.enemies) if (e.x / TILE >= c0 && e.x / TILE < c0 + SEGW) ctx.fillRect(e.x - c0 * TILE, e.y, e.w, e.h);
    ctx.fillStyle = '#ff00ff';
    ctx.fillRect(lv.start.c * TILE - c0 * TILE, lv.start.r * TILE, TILE, TILE);
    if (lv.checkpoint && lv.checkpoint.c >= c0 && lv.checkpoint.c < c0 + SEGW) {
      ctx.fillStyle = '#00ffaa'; ctx.fillRect(lv.checkpoint.c * TILE - c0 * TILE, lv.checkpoint.y - TILE, 16, TILE * 2);
    }
    if (lv.flag && lv.flag.c >= c0 && lv.flag.c < c0 + SEGW) {
      ctx.fillStyle = '#00ff88'; ctx.fillRect(lv.flag.c * TILE - c0 * TILE, lv.flag.r * TILE - TILE * 2, 20, TILE * 2);
    }
    ctx.restore();
    drawText('cols ' + c0 + '-' + Math.min(lv.cols - 1, c0 + SEGW - 1), 24, oy + 20, 22, '#9fb0d0', 'left');
  }
  drawText('L' + (li + 1) + ' ' + LEVELS[li].name + '  seg ' + segIdx, VW - 24, 24, 24, '#ffd34d', 'right');
}

/* ---------------- loop ---------------- */
let lastT = 0, acc = 0;
const STEP = 1 / 60;

function frame(ts) {
  requestAnimationFrame(frame);
  if (!lastT) lastT = ts;
  let dt = (ts - lastT) / 1000;
  lastT = ts;
  dt = Math.min(dt, 0.1);
  if (G.state !== G.lastState) { G.fade = 1; G.lastState = G.state; }
  tick(dt);
  /* a short dark fade-in on every screen change, so screens do not snap */
  if (G.fade > 0) {
    G.fade = Math.max(0, G.fade - dt * 3.6);
    ctx.fillStyle = 'rgba(4,7,16,' + (G.fade * 0.55).toFixed(3) + ')';
    ctx.fillRect(0, 0, VW, VH);
  }
}

/* how far the next pit is, and whether the far side is higher than the floor we stand on */
function gapScan(lv, p) {
  const front = p.x + p.w;
  const footRow = Math.floor((p.y + p.h + 4) / TILE);
  for (let d = 0; d <= 40; d++) {
    const c = Math.floor((front + d) / TILE);
    if (isSolidAt(lv, c, footRow) || isSolidAt(lv, c, footRow + 1)) continue;
    let fc = c;
    while (fc < lv.cols && !isSolidAt(lv, fc, footRow) && !isSolidAt(lv, fc, footRow + 1)) fc++;
    let farRow = 99;
    for (let r = 0; r < lv.rows; r++) if (isSolidAt(lv, fc, r)) { farRow = r; break; }
    return { dist: c * TILE - front, up: farRow < footRow };
  }
  return null;
}

function botThink() {
  const p = G.player, lv = G.level;
  if (!p || p.dead || p.win) { G.demo = { l: false, r: false, d: false, j: false }; return; }
  const aheadC = Math.floor((p.cx + 40) / TILE);
  const footR = Math.floor((p.y + p.h + 6) / TILE);
  const midR = Math.floor((p.y + p.h - 22) / TILE);
  const wall = isSolidAt(lv, aheadC, midR);
  const g = gapScan(lv, p);
  /* a step up needs an earlier jump, otherwise the arc clips the landing platform's face */
  const near = g && g.dist <= (g.up ? 46 : 6);
  const hazard = tileAt(lv, aheadC, footR - 1) === 'S' || tileAt(lv, aheadC + 1, footR - 1) === 'S';

  /* a run-up is what a person would do: if we reach the lip too slowly, back off first */
  if (p.onGround && g && g.dist < 74 && Math.abs(p.vx) < 250 && (G.botBackUps || 0) < 40) {
    const bc = Math.floor((p.x - 70) / TILE);
    if (isSolidAt(lv, bc, footR) || isSolidAt(lv, bc, footR + 1)) {
      G.botBack = 0.42; G.botBackUps = (G.botBackUps || 0) + 1;
    }
  }
  if (G.botBack > 0) {
    G.botBack -= 1 / 60;
    G.demo = { l: true, r: false, d: false, j: false };
    return;
  }

  const want = p.onGround && (wall || near);   /* spikes cannot hurt this bot, so it does not hop them */
  p.inv = Math.max(p.inv, 0.4);
  G.botCd = (G.botCd || 0) - 1 / 60;
  let j = false;
  if (want && G.botCd <= 0) { j = true; G.botCd = 0.12; }
  /* keep the button held while rising so the jump is not cut short */
  if (!p.onGround && p.vy < 0) j = true;
  G.demo = { l: false, r: true, d: false, j: j };
}

function tick(dt) {
  G.frames = (G.frames || 0) + 1;
  if (G.bot && G.player && !G.player.dead) {
    const tx = G.player.cx / TILE;
    if (tx > (G.maxX || 0)) G.maxX = tx;
  }
  if (G.bot) botThink();
  readInput();
  if (G.state !== 'play') G.t += dt;
  if (G.state === 'play') {
    acc += dt;
    let guard = 0;
    while (acc >= STEP && guard < 4) { updateWorld(STEP); acc -= STEP; guard++; }
    if (acc > STEP) acc = 0;
    if (G.level.checkpoint && G.level.checkpoint.on && !G.respawnPoint) {
      G.respawnPoint = { level: G.levelIndex, c: G.level.checkpoint.c, r: G.level.checkpoint.r };
    }
    renderWorld();
  } else if (G.state === 'menu') {
    drawMenuScene(dt);
    drawMenu();
  } else if (G.state === 'levels') {
    drawMenuScene(dt);
    drawLevelSelect();
  } else if (G.state === 'chars') {
    drawMenuScene(dt);
    drawChars();
  } else if (G.state === 'credits') {
    drawMenuScene(dt);
    drawCredits();
  } else if (G.state === 'pause') {
    renderWorld();
    drawPause();
  } else if (G.state === 'complete') {
    renderWorld();
    drawComplete();
  } else if (G.state === 'gameover') {
    renderWorld();
    drawGameOver();
  } else {
    drawLoading();
  }
}

/* ---------------- boot ---------------- */
/* ---------- gap probe ----------
   Drives the real Player physics at each pit so a jump is proved, not assumed.
   A gap counts as cleared only if the probe lands on solid ground past it. */
function topSolidRow(lv, c) {
  for (let r = 0; r < lv.rows; r++) if (isSolidAt(lv, c, r)) return r;
  return -1;
}

function columnOpen(lv, c) {
  const st = topSolidRow(lv, c);
  if (st < 0) return true;                       /* nothing to stand on at all */
  for (let r = 0; r < st; r++) if (DEADLY[tileAt(lv, c, r)]) return true;  /* water or lava above the floor */
  return false;
}

function probeGap(lv, a, b, off) {
  const sr = topSolidRow(lv, a - 1);
  if (sr < 0) return { ok: false, why: 'nostart' };
  let s = a - 1;                                  /* take a short run-up when the floor allows it */
  for (let k = 0; k < 4; k++) {
    if (s - 1 > 0 && topSolidRow(lv, s - 1) === sr) s--; else break;
  }
  const p = new Player(s, sr - 1);   /* the constructor stands the body on the row above the floor */
  p.vx = 0; p.vy = 0;
  IN.l = false; IN.r = true; IN.d = false; IN.j = false; IN.jPressed = false;
  const edge = a * TILE;
  const dt = 1 / 60;
  let jumped = false, t = 0;
  while (t < 3.5) {
    IN.jPressed = false;
    if (!jumped && p.x + p.w >= edge - off) { IN.jPressed = true; IN.j = true; jumped = true; }
    if (jumped && p.vy > 0) IN.j = false;
    p.update(dt, lv);
    t += dt;
    if (p.dead) return { ok: false, why: 'died' };
    if (jumped && p.onGround && t > 0.15) {
      const lc = Math.floor(p.cx / TILE);
      const lr = Math.floor((p.y + p.h + 4) / TILE);
      const solid = isSolidAt(lv, lc, lr) || isSolidAt(lv, lc, lr - 1);
      return { ok: solid && lc > b, why: solid ? 'short' : 'nosolid', land: lc, spare: lc - b };
    }
  }
  return { ok: false, why: 'timeout' };
}

function gapCheckLevel(lv) {
  const runs = [];
  let cur = null;
  for (let c = 0; c < lv.cols; c++) {
    if (columnOpen(lv, c)) { if (!cur) { cur = { a: c, b: c }; runs.push(cur); } else cur.b = c; }
    else cur = null;
  }
  const out = [];
  const flagC = lv.flag ? lv.flag.c : lv.cols;
  for (const run of runs) {
    if (run.a === 0) continue;
    if (run.a > flagC) continue;                 /* past the flag: not on the way anywhere */
    let best = null;
    for (const off of [0, 8, 16, 26, 36, 48, 60]) {
      const r = probeGap(lv, run.a, run.b, off);
      if (r.ok) { best = r; break; }
      if (!best) best = r;
    }
    out.push({
      a: run.a, b: run.b, ok: !!(best && best.ok), why: best ? best.why : 'none', spare: best && best.spare,
      hs: topSolidRow(lv, run.a - 1), he: topSolidRow(lv, run.b + 1)
    });
  }
  return out;
}

function gapCheckAll() {
  let n = 0, ok = 0; const fails = [];
  for (let i = 0; i < LEVELS.length; i++) {
    const lv = buildLevel(LEVELS[i]);
    for (const g of gapCheckLevel(lv)) {
      n++;
      if (g.ok) ok++;
      else fails.push('L' + (i + 1) + ':' + g.a + '-' + g.b + ':' + g.why + ':h' + g.hs + '>h' + g.he);
    }
  }
  return 'RESULT gapcheck gaps=' + n + ' ok=' + ok + ' fails=' + (fails.join(',') || 'none');
}

function noteDeath() {
  const p = G.player, lv = G.level;
  if (!p || !p.dead) { G.deathNoted = false; return; }
  if (G.deathNoted) return;
  G.deathNoted = true;
  let cause = 'pit';
  for (let rr = Math.floor(p.y / TILE); rr <= Math.floor((p.y + p.h) / TILE); rr++) {
    for (let cc = Math.floor(p.x / TILE); cc <= Math.floor((p.x + p.w) / TILE); cc++) {
      const ch = tileAt(lv, cc, rr);
      if (ch === '~') cause = 'water';
      else if (ch === '^') cause = 'lava';
      else if (ch === 'S') cause = 'spikes';
    }
  }
  for (const e of lv.enemies) if (!e.dead && overlap(e, p)) cause = 'enemy-' + e.kind;
  G.deaths = G.deaths || [];
  G.deaths.push(Math.round(p.cx / TILE) + ':' + cause);
  if (!window.__deathTrace) window.__deathTrace = (window.__trace || []).slice();
}

/* ---------- ladder probe ----------
   Climbs every ladder with the real physics and reports whether the player
   actually ends up standing on the platform the ladder leads to. */
function ladderProbe(lv, idx) {
  const out = [];
  for (let c = 0; c < lv.cols; c++) {
    let top = -1, bot = -1;
    for (let r = 0; r < lv.rows; r++) if (lv.grid[r][c] === 'L') { if (top < 0) top = r; bot = r; }
    if (top < 0) continue;
    /* the platform this ladder serves: nearest solid at the top rung's row or one above */
    /* the ladder now ends one rung above the platform it serves, so look one row below the top rung */
    let PR = -1;
    for (let d = 0; d <= 5 && PR < 0; d++) {
      const cols = d === 0 ? [c] : [c + d, c - d];
      for (const cc of cols) {
        if (isSolidAt(lv, cc, top + 1)) { PR = top + 1; break; }
        if (isSolidAt(lv, cc, top)) { PR = top; break; }
      }
    }
    if (PR < 0) PR = top + 1;
    let dir = 0;
    for (let d = 1; d <= 4 && !dir; d++) {
      if (isSolidAt(lv, c + d, PR)) dir = 1;
      else if (isSolidAt(lv, c - d, PR)) dir = -1;
    }
    const p = new Player(c, bot);
    p.vx = 0; p.vy = 0;
    const dt = 1 / 60;
    const target = PR * TILE;                 /* feet level when standing on that platform */
    IN.l = false; IN.r = false; IN.d = false; IN.j = true; IN.jPressed = false;
    let climbed = false;
    for (let i = 0; i < 300; i++) {
      IN.jPressed = false;
      p.update(dt, lv);
      if (p.y + p.h <= target + 2) { climbed = true; break; }
    }
    const reached = Math.round((p.y + p.h) / TILE);
    /* step off while still climbing, the way a player does: hold up and press the way you want to go */
    IN.j = true; IN.jPressed = false;
    IN.l = dir < 0; IN.r = dir > 0;
    for (let i = 0; i < 90; i++) {
      IN.jPressed = false; p.update(dt, lv);
      if (i > 3 && p.onGround) break;      /* landed on the platform: stop walking */
    }
    IN.l = IN.r = IN.j = false;
    const feet = Math.round((p.y + p.h) / TILE);
    const ok = !p.dead && p.onGround && feet <= PR;
    out.push({ c: c, top: top, PR: PR, dir: dir, reached: reached, feet: feet, ok: ok });
  }
  return out;
}

function ladderCheckAll() {
  let n = 0, ok = 0; const bad = [];
  for (let i = 0; i < LEVELS.length; i++) {
    const lv = buildLevel(LEVELS[i]);
    for (const r of ladderProbe(lv, i)) {
      n++;
      if (r.ok) ok++;
      else bad.push('L' + (i + 1) + ':c' + r.c + ':plank' + r.PR + ':reached' + r.reached + ':end' + r.feet);
    }
  }
  return 'RESULT laddercheck ladders=' + n + ' usable=' + ok + ' bad=' + (bad.join(',') || 'none');
}

function goldCheckAll() {
  let levels = 0, coins = 0, ok = 0, crumbleLevels = 0, crumbleTiles = 0;
  const bad = [];
  for (let i = 0; i < LEVELS.length; i++) {
    const lv = buildLevel(LEVELS[i]);
    levels++;
    if (lv.goldTotal !== 3) bad.push('L' + (i + 1) + ':count' + lv.goldTotal);
    let cr = 0;
    for (let r = 0; r < lv.rows; r++) for (let c = 0; c < lv.cols; c++) if (lv.grid[r][c] === 'C') cr++;
    if (cr) { crumbleLevels++; crumbleTiles += cr; }
    for (const g of lv.gold) {
      coins++;
      const c = Math.floor(g.x / TILE), r = Math.floor(g.y / TILE);
      const empty = lv.grid[r][c] === ' ';
      const head = r >= 2 && lv.grid[r - 1][c] === ' ' && lv.grid[r - 2][c] === ' ';
      let below = -1;
      for (let rr = r + 1; rr < lv.rows; rr++) if (isSolidAt(lv, c, rr)) { below = rr; break; }
      const reach = below > 0 && below - r <= 3;
      if (empty && head && reach) ok++;
      else bad.push('L' + (i + 1) + ':c' + c + ':r' + r + (empty ? '' : ':solid') + (head ? '' : ':nohead') + (reach ? '' : ':drop' + (below - r)));
    }
  }
  return 'RESULT goldcheck levels=' + levels + ' coins=' + coins + ' ok=' + ok +
    ' crumbleLevels=' + crumbleLevels + ' crumbleTiles=' + crumbleTiles +
    ' bad=' + (bad.join(',') || 'none');
}

/* ---------- feature probe: proves Batch A mechanics with the real update loop ---------- */
function stepWorld(n) { for (let i = 0; i < n; i++) { IN.l = IN.r = IN.d = IN.j = IN.jPressed = false; updateWorld(STEP); } }

function findTile(lv, ch) {
  for (let r = 0; r < lv.rows; r++) for (let c = 0; c < lv.cols; c++) if (lv.grid[r][c] === ch) return { c: c, r: r };
  return null;
}

function featureCheck() {
  const out = [];
  const li = 4;
  const fresh = (idx) => {
    const at = (idx === undefined ? li : idx);
    G.state = 'play';
    G.levelIndex = at;
    G.level = buildLevel(LEVELS[at]);
    G.player = new Player(LEVELS[at].start.c, LEVELS[at].start.r);
    G.player.hitBlock = handleBlock;
    parts.length = 0;
    G.time = 0; G.gold = 0; G.star = false;
    /* a probe wants the mechanic under test, not a slime wandering into it */
    G.level.enemies.length = 0;
    G.player.inv = 9999;
    G.lives = 3;
    return G.level;
  };

  /* 1 timer runs */
  let lv = fresh();
  stepWorld(60);
  out.push('timer=' + (Math.abs(G.time - 1) < 0.1 ? 'ok' : 'BAD(' + G.time.toFixed(2) + ')'));

  /* 2 gold coin pickup and the star on the third */
  lv = fresh();
  const tot = lv.goldTotal;
  for (const g of lv.gold) {
    G.player.x = g.x - G.player.w / 2; G.player.y = g.y - G.player.h / 2;
    G.player.vy = 0;
    stepWorld(2);
  }
  out.push('gold=' + G.gold + '/' + tot + (G.gold === 3 && G.star ? ' ok' : ' BAD'));

  /* 3 crumbling plank drops away and comes back */
  let crumbleIdx = li;
  for (let i = 0; i < LEVELS.length; i++) { if (findTile(buildLevel(LEVELS[i]), 'C')) { crumbleIdx = i; break; } }
  lv = fresh(crumbleIdx);
  const ct = findTile(lv, 'C');
  if (!ct) out.push('crumble=NOTILE');
  else {
    G.player.x = ct.c * TILE + 11; G.player.y = ct.r * TILE - G.player.h; G.player.vy = 0;
    stepWorld(40);
    const gone = lv.grid[ct.r][ct.c] === ' ';
    G.player.x = 100; G.player.y = 100; G.player.vy = 0;
    stepWorld(240);
    const back = lv.grid[ct.r][ct.c] === 'C';
    out.push('crumble=' + (gone && back ? 'ok' : 'BAD(gone=' + gone + ',back=' + back + ')'));
  }

  /* 4 a spring launches harder than a jump */
  lv = fresh();
  const sp = findTile(lv, 'J');
  if (!sp) out.push('spring=NOTILE');
  else {
    G.player.x = sp.c * TILE + 11; G.player.y = (sp.r - 1) * TILE - G.player.h; G.player.vy = 0;
    let best = 0;
    for (let i = 0; i < 30; i++) { stepWorld(1); best = Math.min(best, G.player.vy); }
    out.push('spring=' + Math.round(-best) + (best < -JUMPV * 1.4 ? ' ok' : ' BAD'));
  }

  /* 5 ice keeps you sliding: same run on plain ground stops, on ice it does not */
  const slipRun = (icy) => {
    G.state = 'play';
    G.levelIndex = 0;
    G.level = buildLevel(LEVELS[0]);
    const fr = G.level.floorRow;
    if (icy) for (let c = 20; c <= 44; c++) G.level.grid[fr][c] = 'I';
    G.level.enemies.length = 0;
    G.player = new Player(22, fr - 1);
    G.player.hitBlock = handleBlock;
    G.player.inv = 9999;
    for (let i = 0; i < 6; i++) { IN.l = IN.r = IN.d = IN.j = false; IN.jPressed = false; updateWorld(STEP); }
    for (let i = 0; i < 45; i++) { IN.r = true; IN.l = IN.d = IN.j = false; IN.jPressed = false; updateWorld(STEP); }
    IN.r = false;
    for (let i = 0; i < 12; i++) { IN.l = IN.r = IN.d = IN.j = false; IN.jPressed = false; updateWorld(STEP); }
    return Math.abs(G.player.vx);
  };
  const dry = slipRun(false), icy = slipRun(true);
  out.push('ice=' + Math.round(icy) + 'vs' + Math.round(dry) + (icy > 200 && icy > dry * 3 ? ' ok' : ' BAD'));

  /* 6 speed pickup raises the top speed */
  G.state = 'play';
  G.levelIndex = 0;
  G.level = buildLevel(LEVELS[0]);
  G.level.enemies.length = 0;
  G.player = new Player(35, G.level.floorRow - 1);
  G.player.hitBlock = handleBlock;
  G.player.inv = 9999;
  G.power.speed = 12;
  for (let i = 0; i < 40; i++) { IN.r = true; IN.l = IN.d = IN.j = false; IN.jPressed = false; updateWorld(STEP); }
  IN.r = false;
  const spd = Math.abs(G.player.vx);
  out.push('speed=' + Math.round(spd) + (spd > MAXSPD * 1.15 ? ' ok' : ' BAD'));

  /* 7 double-jump pickup buys a jump in the air */
  lv = fresh();
  G.power.djump = 15;
  G.player.onGround = false; G.player.vy = 200; G.player.airJumped = false; G.player.buf = 0.1;
  IN.j = true; IN.jPressed = true; IN.l = IN.r = IN.d = false;
  updateWorld(STEP);
  IN.j = false; IN.jPressed = false;
  out.push('djump=' + Math.round(G.player.vy) + (G.player.vy < -700 ? ' ok' : ' BAD'));

  /* 8 magnet pulls a coin in */
  lv = fresh();
  const cn = lv.coins[0];
  G.power.magnet = 12;
  G.player.x = 600; G.player.y = 300; G.player.vy = 0;
  cn.got = false; cn.x = G.player.cx + 200; cn.y = G.player.y + 20;
  const d0 = Math.abs(cn.x - G.player.cx);
  stepWorld(30);
  const d1 = Math.abs(cn.x - G.player.cx);
  out.push('magnet=' + Math.round(d0) + '->' + Math.round(d1) + (d1 < d0 - 40 ? ' ok' : ' BAD'));

  /* 9 every level has its power pickups */
  let plv = 0, pmiss = [];
  for (let i = 0; i < LEVELS.length; i++) {
    const l = buildLevel(LEVELS[i]);
    if (l.pickups.length >= 2) plv++; else pmiss.push('L' + (i + 1) + ':' + l.pickups.length);
  }
  out.push('pickups=' + plv + '/' + LEVELS.length + (pmiss.length ? ' BAD(' + pmiss.join(',') + ')' : ' ok'));

  /* ice tiles only on the floor, with open sky above */
  let iceTiles = 0, iceBad = [];
  for (let i = 0; i < LEVELS.length; i++) {
    const l = buildLevel(LEVELS[i]);
    for (let r = 0; r < l.rows; r++) for (let c = 0; c < l.cols; c++) {
      if (l.grid[r][c] !== 'I') continue;
      iceTiles++;
      if (r !== l.floorRow || l.grid[r - 1][c] !== ' ') iceBad.push('L' + (i + 1) + ':' + c + ',' + r);
    }
  }
  out.push('iceTiles=' + iceTiles + (iceBad.length ? ' BAD(' + iceBad.join(',') + ')' : ' ok'));

  /* 10 the door stays shut without the key and opens with it */
  let doors = 0, keysN = 0, doorLv = [];
  for (let i = 0; i < LEVELS.length; i++) {
    const l = buildLevel(LEVELS[i]);
    if (l.doors.length) doorLv.push('L' + (i + 1));
    doors += l.doors.length; keysN += l.keys.length;
  }
  let doorIdx = 0;
  for (let i = 0; i < LEVELS.length; i++) { if (buildLevel(LEVELS[i]).doors.length) { doorIdx = i; break; } }
  G.state = 'play';
  G.levelIndex = doorIdx;
  G.level = buildLevel(LEVELS[doorIdx]);
  G.level.enemies.length = 0;
  G.player = new Player(LEVELS[doorIdx].start.c, LEVELS[doorIdx].start.r);
  G.player.hitBlock = handleBlock;
  G.player.inv = 9999;
  G.hasKey = false;
  const dr0 = G.level.doors[0];
  G.player.x = dr0.c * TILE - 44; G.player.y = (dr0.r + 1) * TILE - G.player.h; G.player.vy = 0;
  stepWorld(6);
  const shut = G.level.grid[dr0.r][dr0.c] === 'D';
  G.hasKey = true;
  stepWorld(6);
  const opened = G.level.grid[dr0.r][dr0.c] === 'O';
  out.push('door=' + (shut && opened ? 'ok' : 'BAD(shut=' + shut + ',open=' + opened + ')'));
  out.push('doors=' + doors + '/' + keysN + 'keys[' + doorLv.join(',') + ']');

  /* 11 cannons fire at the player */
  let cannonN = 0;
  for (let i = 0; i < LEVELS.length; i++) cannonN += buildLevel(LEVELS[i]).enemies.filter(e => e.kind === 'cannon').length;
  let cannonIdx = 0;
  for (let i = 0; i < LEVELS.length; i++) { if (buildLevel(LEVELS[i]).enemies.some(e => e.kind === 'cannon')) { cannonIdx = i; break; } }
  G.state = 'play';
  G.levelIndex = cannonIdx;
  G.level = buildLevel(LEVELS[cannonIdx]);
  G.player = new Player(LEVELS[cannonIdx].start.c, LEVELS[cannonIdx].start.r);
  G.player.hitBlock = handleBlock;
  G.player.inv = 9999;
  const cnn = G.level.enemies.find(e => e.kind === 'cannon');
  let fired = 0;
  if (cnn) {
    G.player.x = cnn.x - 200; G.player.y = cnn.y - 10; G.player.vy = 0;
    for (let i = 0; i < 200; i++) { stepWorld(1); if (G.level.shots.length) { fired = 1; break; } }
  }
  out.push('cannon=' + (cnn && fired ? 'ok' : 'BAD(placed=' + cannonN + ',fired=' + fired + ')'));

  /* 12 moving platforms carry the player */
  let moverN = 0; const mLv = [];
  for (let i = 0; i < LEVELS.length; i++) {
    const l = buildLevel(LEVELS[i]);
    if (l.movers.length) mLv.push('L' + (i + 1));
    moverN += l.movers.length;
  }
  let moverIdx = 0;
  for (let i = 0; i < LEVELS.length; i++) { if (buildLevel(LEVELS[i]).movers.length) { moverIdx = i; break; } }
  G.state = 'play';
  G.levelIndex = moverIdx;
  G.level = buildLevel(LEVELS[moverIdx]);
  G.level.enemies.length = 0;
  G.player = new Player(LEVELS[moverIdx].start.c, LEVELS[moverIdx].start.r);
  G.player.hitBlock = handleBlock;
  G.player.inv = 9999;
  const mv = G.level.movers[0];
  let carried = 0;
  if (mv) {
    G.player.x = mv.x + 24; G.player.y = mv.y - G.player.h; G.player.vy = 0;
    const x0 = G.player.x, px0 = mv.x;
    stepWorld(45);
    carried = (Math.abs(mv.x - px0) > 8 && Math.abs(G.player.x - x0) > 8 &&
      Math.abs((G.player.y + G.player.h) - mv.y) < 8) ? 1 : 0;
  }
  /* every platform must be boardable: its lowest surface within a jump of the floor */
  const mBad = [];
  for (let i = 0; i < LEVELS.length; i++) {
    const l = buildLevel(LEVELS[i]);
    for (const m of l.movers) {
      const lowRow = Math.round((m.by + (m.axis === 'y' ? m.range : 0)) / TILE);
      if (lowRow < l.floorRow - 3) mBad.push('L' + (i + 1) + ':' + lowRow);
    }
  }
  out.push('mover=' + (mv && carried ? 'ok' : 'BAD') + '(' + moverN + ' on ' + mLv.join(',') + ')' +
    ' reach=' + (mBad.length ? 'BAD(' + mBad.join(',') + ')' : 'ok'));

  /* 13 the six worlds use six different music tracks */
  const sigs = TRACKS.map(t => t.leadWave + '|' + t.spb + '|' + t.lead.join(',') + '|' + t.bass.join(','));
  const uniq = new Set(sigs);
  out.push('musicTracks=' + uniq.size + '/6' + (uniq.size === 6 ? ' ok' : ' BAD'));

  /* 6 best time is recorded when a level is finished */
  lv = fresh();
  G.time = 37.4;
  G.player.win = true; G.player.winT = 2;
  stepWorld(2);
  out.push('bestTime=' + (save.times[String(li)] === 37.4 ? 'ok' : 'BAD(' + save.times[String(li)] + ')') + ',state=' + G.state);

  return 'RESULT featurecheck ' + out.join(' ');
}

function ghostCheck() {
  const out = [];
  G.state = 'play'; G.levelIndex = 0;
  G.level = buildLevel(LEVELS[0]);
  G.player = new Player(LEVELS[0].start.c, LEVELS[0].start.r);
  G.player.hitBlock = handleBlock;
  G.level.enemies.length = 0;
  G.player.inv = 9999;
  G.idleT = 0; G.ghost = null; G.ghostCool = 0;
  for (let i = 0; i < 360; i++) { stepWorld(1); if (G.ghost) break; }
  const appeared = !!G.ghost;
  const gx = G.ghost ? Math.round(G.ghost.x) : -1;
  for (let i = 0; i < 260 && G.ghost; i++) { IN.r = true; IN.l = IN.d = IN.j = false; IN.jPressed = false; updateWorld(STEP); }
  IN.r = false;
  G.player.inv = 0; G.ghost = null; G.idleT = 0; G.ghostCool = 0;
  G.player.x = LEVELS[0].start.c * TILE + 11;
  G.player.y = (LEVELS[0].floorRow - 1) * TILE - G.player.h;
  G.player.vx = 0; G.player.vy = 0;
  let hurt = 0;
  for (let i = 0; i < 1200; i++) { stepWorld(1); if (G.player.dead || G.player.inv > 0) { hurt = 1; break; } }
  out.push('appear=' + (appeared ? 'ok' : 'BAD') + ' fade=' + (!G.ghost || G.ghost === null ? 'ok' : 'BAD') + ' hurt=' + (hurt ? 'ok' : 'BAD'));
  out.push('spawnX=' + gx);
  return 'RESULT ghostcheck ' + out.join(' ');
}

function bossFightSim(maxSec, noWaves) {
  G.state = 'play';
  G.bossLevel = true;
  G.bossHp = 9;
  G.level = buildLevel(buildBossArena());
  spawnBoss(G.level);
  G.player = new Player(4, G.level.floorRow - 1);
  G.player.hitBlock = handleBlock;
  G.lives = 5; G.score = 0;
  let t = 0, wasDead = false, simStuck = 0, simNear = 0, simTouch = 0;
  const deaths = [];
  while (t < maxSec && G.lives > 0) {
    const p = G.player, b = G.boss, lv = G.level;
    if (!p || !b) break;
    if (p.win) break;
    const bxc = b.x + b.w / 2;
    IN.l = false; IN.r = false; IN.d = false; IN.j = false; IN.jPressed = false;
    const incoming = lv.waves.some(w => (w.dir > 0 ? w.x < p.cx : w.x > p.cx) && Math.abs(w.x - p.cx) < 210);
    if (incoming && p.onGround) {
      IN.j = true; IN.jPressed = true;
    } else if (b.state === 'stuck' && b.t < 0.7) {
      if (p.cx < bxc) IN.l = true; else IN.r = true;
    } else if (b.state === 'stuck') {
      if (p.cx < bxc - 10) IN.r = true;
      else if (p.cx > bxc + 10) IN.l = true;
    } else if (b.state === 'dive') {
      if (p.cx < b.diveTo.x + b.w / 2) IN.l = true; else IN.r = true;
      if (p.onGround && Math.abs(p.cx - bxc) < 150) { IN.j = true; IN.jPressed = true; }
    } else {
      const want = lv.pxW / 2;
      if (p.cx > want + 14) IN.l = true;
      else if (p.cx < want - 14) IN.r = true;
    }
    if (b.state === 'stuck') { simStuck++; if (Math.abs(p.cx - bxc) < 200) simNear++; if (overlap(p, b)) simTouch++; }
    updateWorld(STEP);
    if (G.player && G.player.dead && !wasDead) deaths.push((G.lastHurt || '?') + '@' + t.toFixed(1));
    wasDead = !!(G.player && G.player.dead);
    t += STEP;
  }
  return { win: !!(G.player && G.player.win), t: t, hp: G.boss ? G.boss.hp : -1, lives: G.lives, deaths: deaths.join('|'), stuck: simStuck, near: simNear, touch: simTouch };
}

function bossCheck() {
  const out = [];
  G.state = 'play';
  G.bossLevel = true;
  G.level = buildLevel(buildBossArena());
  spawnBoss(G.level);
  G.player = new Player(4, G.level.floorRow - 1);
  G.player.hitBlock = handleBlock;
  G.lives = 3;
  const lv = G.level, p = G.player, b = G.boss;
  out.push('hp=' + b.hp + '/' + b.maxHp + (b.hp === 9 ? ' ok' : ' BAD'));
  const gaps = gapCheckLevel(lv);
  out.push('pits=' + gaps.length + (gaps.length === 0 ? ' ok' : ' BAD'));

  b.state = 'hover'; b.y = lv.floorRow * TILE - 252; b.invT = 0;
  p.x = b.x + 50; p.y = b.y - p.h + 18; p.vy = 500; p.inv = 0;
  const hp0 = b.hp, lives0 = G.lives;
  updateBoss(STEP, lv, p);
  out.push('hoverStomp=' + (b.hp === hp0 ? 'noDamage ok' : 'BAD') + ',hurt=' + (p.dead || p.inv > 0 || G.lives < lives0 ? 'ok' : 'BAD'));
  p.dead = false; p.deadT = 0; p.inv = 0;

  p.dead = false; p.deadT = 0; p.inv = 0;
  b.state = 'stuck'; b.t = 0.05; b.y = lv.floorRow * TILE - b.h; b.invT = 0; b.hp = 9;
  p.x = b.x + 60; p.y = b.y + 40; p.vy = 0; p.inv = 0;
  updateBoss(STEP, lv, p);
  out.push('windowHit=' + (b.hp === 8 ? 'ok' : 'BAD(' + b.hp + ')'));
  const hpW = b.hp;
  p.dead = false; p.inv = 0; p.x = b.x + 60; p.y = b.y + 40;
  updateBoss(STEP, lv, p);
  out.push('oneHitPerWindow=' + (b.hp === hpW ? 'ok' : 'BAD'));

  b.state = 'hover'; b.t = b.hoverDur + 0.01; b.y = lv.floorRow * TILE - 252; lv.waves.length = 0;
  updateBoss(STEP, lv, p);
  const dove = b.state === 'dive';
  for (let i = 0; i < 90; i++) updateBoss(STEP, lv, p);
  out.push('dive=' + (dove ? 'ok' : 'BAD') + ',stuckAfterDive=' + (b.state === 'stuck' ? 'ok' : 'BAD') + ',waves=' + lv.waves.length);

  lv.shots.length = 0;
  b.phase = 2; b.state = 'hover'; b.t = 0.5; b.shotThisHover = false;
  updateBoss(STEP, lv, p);
  out.push('stingers=' + lv.shots.length + (lv.shots.length >= 3 ? ' ok' : ' BAD'));

  G.state = 'play'; G.bossLevel = true; G.bossHp = 9;
  G.level = buildLevel(buildBossArena());
  spawnBoss(G.level);
  G.player = new Player(4, G.level.floorRow - 1);
  G.player.hitBlock = handleBlock;
  G.lives = 5;
  const bb = G.boss, pp = G.player;
  const arc = [];
  for (let i = 0; i < 9; i++) {
    bb.state = 'stuck'; bb.t = 0.05; bb.invT = 0; bb.y = G.level.floorRow * TILE - bb.h;
    pp.dead = false; pp.inv = 0; pp.x = bb.x + 60; pp.y = bb.y + 40;
    updateBoss(STEP, G.level, pp);
    arc.push(bb.phase);
    pp.x = 4 * TILE; pp.y = G.level.floorRow * TILE - pp.h;
  }
  out.push('arc=' + arc.join('') + ',dead=' + (bb.dead ? 'ok' : 'BAD'));
  for (let i = 0; i < 90; i++) updateBoss(STEP, G.level, pp);
  out.push('win=' + (pp.win ? 'ok' : 'BAD'));
  const f1 = bossFightSim(200, false);
  out.push('scripted=' + (f1.win ? 'win' : 'noWin') + ' ' + f1.t.toFixed(0) + 's bossHp=' + f1.hp + ' lives=' + f1.lives + ' deaths=' + (f1.deaths || 'none'));
  return 'RESULT bosscheck ' + out.join(' ');
}

function endlessCheck() {
  const out = [];
  let gaps = 0, bad = 0, noGold = 0, noPick = 0, safe = 0, maxTries = 0, e0 = 0, e12 = 0;
  const t0 = performance.now();
  for (let n = 0; n < 24; n++) {
    const def = endlessLevel(n);
    const lv = buildLevel(def);
    if (def.gateSafe) safe++;
    maxTries = Math.max(maxTries, def.gateTries || 1);
    for (const g of gapCheckLevel(lv)) { gaps++; if (!g.ok) bad++; }
    if (lv.goldTotal < 3) noGold++;
    if (lv.pickups.length < 1) noPick++;
    if (n === 0) e0 = lv.enemies.length;
    if (n === 12) e12 = lv.enemies.length;
  }
  out.push('genMsPerLevel=' + Math.round((performance.now() - t0) / 24));
  out.push('levels=24 gaps=' + gaps + ' unreachable=' + bad + (bad ? ' BAD' : ' ok'));
  out.push('gateFallbacks=' + safe + (safe ? ' BAD' : ' ok') + ' maxTries=' + maxTries);
  out.push('gold=' + (noGold ? 'BAD' + noGold : 'ok') + ' pickups=' + (noPick ? 'BAD' + noPick : 'ok'));
  out.push('enemies n0=' + e0 + ' n12=' + e12);
  const a = buildLevel(endlessLevel(7)), b = buildLevel(endlessLevel(7));
  out.push('sameSeed=' + (a.cols === b.cols && a.enemies.length === b.enemies.length && a.coins.length === b.coins.length ? 'ok' : 'BAD'));
  let done = 0, tried = 0, worst = '';
  for (const n of [0, 3, 8]) {
    const def = endlessLevel(n);
    G.state = 'play';
    G.level = buildLevel(def);
    G.player = new Player(def.start.c, def.start.r);
    G.player.hitBlock = handleBlock;
    G.bot = true; G.maxX = 0; G.lives = 99;
    for (let i = 0; i < 60 * 150; i++) {
      if (!G.player || G.player.win) break;
      botThink(); readInput(); updateWorld(STEP);
      if (G.player && G.player.cx / TILE > (G.maxX || 0)) G.maxX = G.player.cx / TILE;
      if (G.player && G.player.dead) { G.player.dead = false; G.player.deadT = 0; G.player.inv = 2; G.player.vy = 0; G.player.y -= 40; }
    }
    G.bot = false;
    tried++;
    if (G.player && G.player.win) done++;
    else worst += ' n' + n + '@' + Math.round(G.maxX || 0) + '/' + def.cols;
  }
  out.push('botFinished=' + done + '/' + tried + (done === tried ? ' ok' : worst));
  return 'RESULT endlesscheck ' + out.join(' ');
}

function gloveCheck() {
  const out = [];
  G.state = 'play';
  G.levelIndex = 0;
  G.level = buildLevel(LEVELS[0]);
  G.player = new Player(LEVELS[0].start.c, LEVELS[0].start.r);
  G.player.hitBlock = handleBlock;
  G.level.enemies.length = 0;
  G.player.inv = 9999;
  G.power = { speed: 0, shield: 0, djump: 0, magnet: 0, glove: 14 };
  const p = G.player;
  const row = Math.floor((p.y + p.h) / TILE) - 1;
  const e = new Enemy('mouse', Math.floor(p.x / TILE) + 1, row);
  G.level.enemies.push(e);
  IN.grabPressed = true; stepWorld(1); IN.grabPressed = false;
  const held = p.held === e && e.held;
  out.push('grab=' + (held ? 'ok' : 'BAD'));
  out.push('carry=' + (held && Math.abs((e.y + e.h) - p.y) < 70 ? 'ok' : 'BAD'));
  for (let i = 0; i < 20; i++) stepWorld(1);
  out.push('noHurt=' + (!e.dead && !p.dead ? 'ok' : 'BAD'));
  const e2 = new Enemy('mouse', Math.floor(p.x / TILE) + 5, row);
  G.level.enemies.push(e2);
  p.lastDir = 1;
  IN.grabPressed = true; stepWorld(1); IN.grabPressed = false;
  out.push('throw=' + (!p.held && e.thrown > 0 && e.vx > 400 ? 'ok' : 'BAD'));
  for (let i = 0; i < 40; i++) stepWorld(1);
  out.push('thrownDead=' + (e.dead ? 'y' : 'n') + ' targetDead=' + (e2.dead ? 'y' : 'n') + ' score=' + G.score);
  /* the glove expires and drops whatever is held */
  const e3 = new Enemy('mouse', Math.floor(p.x / TILE) + 1, row);
  G.level.enemies.push(e3);
  G.power.glove = 14;
  IN.grabPressed = true; stepWorld(1); IN.grabPressed = false;
  const held3 = p.held === e3;
  G.power.glove = 0; stepWorld(1);
  out.push('expire=' + (held3 && !p.held && !e3.held ? 'ok' : 'BAD'));
  /* saws and cannons must not be liftable */
  G.power.glove = 14;
  const saw = new Enemy('saw', Math.floor(p.x / TILE) + 1, row);
  G.level.enemies.push(saw);
  IN.grabPressed = true; stepWorld(1); IN.grabPressed = false;
  out.push('noSaw=' + (p.held !== saw ? 'ok' : 'BAD'));
  return 'RESULT glovecheck ' + out.join(' ');
}

function treasureCheck() {
  const out = [];
  let lvN = 0, doors = 0;
  for (let i = 0; i < LEVELS.length; i++) {
    const l = buildLevel(LEVELS[i]);
    let t = 0;
    for (let r = 0; r < l.rows; r++) for (let c = 0; c < l.cols; c++) if (l.grid[r][c] === 'T') t++;
    if (t) lvN++;
    doors += t;
  }
  const room = buildTreasureRoom();
  out.push('doors=' + doors + ' in ' + lvN + '/' + LEVELS.length);
  out.push('roomCoins=' + room.coins.length + (room.coins.length >= 12 ? ' ok' : ' BAD'));

  G.state = 'play';
  G.levelIndex = 0;
  G.level = buildLevel(LEVELS[0]);
  G.player = new Player(LEVELS[0].start.c, LEVELS[0].start.r);
  G.player.hitBlock = handleBlock;
  G.level.enemies.length = 0;
  G.player.inv = 9999;
  G.coins = 0; G.treasure = null;
  const home = G.level;
  enterTreasure();
  const inside = G.level !== home && G.level.coins.length >= 12;
  for (const c of G.level.coins) { G.player.x = c.x - G.player.w / 2; G.player.y = c.y - G.player.h / 2; stepWorld(2); }
  const got = G.coins;
  leaveTreasure();
  const back = G.level === home && !G.treasure;
  out.push('trip=' + (inside && back ? 'ok' : 'BAD(in=' + inside + ',back=' + back + ')'));
  out.push('coinsInRoom=' + got + (got >= 12 ? ' ok' : ' BAD'));
  /* a second visit must be refused, or the room is a coin farm */
  enterTreasure();
  const again = G.level === home;
  G.treasure = null;
  out.push('noFarm=' + (again ? 'ok' : 'BAD'));
  return 'RESULT treasurecheck ' + out.join(' ');
}

function charCheck() {
  const out = [];
  const keep = JSON.parse(JSON.stringify({ coins: save.coins || 0, owned: save.owned || {}, char: save.char }));
  save.coins = 1000; save.owned = {}; save.char = 'purple';
  pickChar(1);
  out.push('buy=' + (save.owned.green && save.coins === 880 ? 'ok' : 'BAD(' + save.coins + ')'));
  out.push('pick=' + (save.char === 'green' ? 'ok' : 'BAD'));
  out.push('art=' + (IMG.hero_idle === IMG.hero_green_idle ? 'ok' : 'BAD'));
  G.state = 'play'; G.levelIndex = 0;
  loadLevel(0);
  G.level.enemies.length = 0;
  G.player.inv = 9999;
  for (let i = 0; i < 40; i++) { IN.r = true; IN.l = IN.d = IN.j = false; IN.jPressed = false; updateWorld(STEP); }
  IN.r = false;
  out.push('speedPerk=' + Math.round(Math.abs(G.player.vx)) + (Math.abs(G.player.vx) > MAXSPD * 1.05 ? ' ok' : ' BAD'));
  save.char = 'pink'; save.owned.pink = 1;
  loadLevel(0);
  out.push('shieldPerk=' + (G.player.inv >= 8 ? 'ok' : 'BAD(' + G.player.inv + ')'));
  save.char = 'purple'; loadLevel(0);
  out.push('defaultPerk=' + (G.player.inv < 1 ? 'ok' : 'BAD'));
  save.coins = keep.coins; save.owned = keep.owned; save.char = keep.char;
  setHeroColor(charById(save.char).color);
  return 'RESULT charcheck ' + out.join(' ');
}

function progCheck() {
  const out = [];
  const keep = JSON.parse(JSON.stringify({ xp: save.charXp || {}, char: save.char }));
  save.char = 'purple'; save.charXp = {};
  out.push('lvl1=' + (charLevel('purple') === 1 ? 'ok' : 'BAD'));
  const base = charMul('purple');
  addCharXp(90);
  out.push('lvl2=' + (charLevel('purple') === 2 ? 'ok' : 'BAD(' + charLevel('purple') + ')'));
  const up = charMul('purple');
  out.push('spd=' + (up.spd > base.spd ? 'ok' : 'BAD') + ',jmp=' + (up.jmp > base.jmp ? 'ok' : 'BAD'));
  loadLevel(0);
  out.push('applied=' + (Math.abs(G.charSpd - up.spd) < 1e-9 && Math.abs(G.charJmp - up.jmp) < 1e-9 ? 'ok' : 'BAD'));
  /* a coin in a real run feeds the character */
  save.charXp = {}; loadLevel(0);
  const x0 = charXp('purple');
  const cn = G.level.coins.find(c => !c.got);
  G.player.x = cn.x - G.player.w / 2; G.player.y = cn.y - G.player.h / 2; G.player.vy = 0;
  stepWorld(2);
  out.push('coin=' + (charXp('purple') > x0 ? 'ok' : 'BAD(' + charXp('purple') + ')'));
  /* finishing a stage pays the character */
  const x1 = charXp('purple');
  addCharXp(60);
  out.push('clear=' + (charXp('purple') - x1 === 60 ? 'ok' : 'BAD'));
  /* top level is a cap, not a runaway */
  addCharXp(4000);
  out.push('cap=' + (charLevel('purple') === XP_MAX_LVL ? 'ok' : 'BAD(' + charLevel('purple') + ')'));
  out.push('nextXp=' + (charXpNext('purple') === null ? 'ok' : 'BAD'));
  save.charXp = keep.xp; save.char = keep.char;
  return 'RESULT progcheck ' + out.join(' ');
}

function boot() {
  const q = new URLSearchParams(location.search);
  AudioSys.muted = !!save.muted;
  setHeroColor(charById(save.char).color);
  AudioSys.init();
  AudioSys.setMuted(!!save.muted);

  Promise.all([loadImages(), document.fonts.ready, AudioSys.load()]).then(() => {
    G.menuLevel = buildLevel(LEVELS[0]);
    if (q.get('bosscheck') !== null) {
      const d = document.createElement('div');
      d.id = 'dbg';
      try { d.textContent = bossCheck(); } catch (err) { d.textContent = 'RESULT bosscheck ERROR ' + (err && err.message); }
      document.body.appendChild(d);
      return;
    }
    if (q.get('endlesscheck') !== null) {
      const d = document.createElement('div');
      d.id = 'dbg';
      try { d.textContent = endlessCheck(); } catch (err) { d.textContent = 'RESULT endlesscheck ERROR ' + (err && err.message); }
      document.body.appendChild(d);
      return;
    }
    if (q.get('glovecheck') !== null) {
      const d = document.createElement('div');
      d.id = 'dbg';
      try { d.textContent = gloveCheck(); } catch (err) { d.textContent = 'RESULT glovecheck ERROR ' + (err && err.message); }
      document.body.appendChild(d);
      return;
    }
    if (q.get('ghostcheck') !== null) {
      const d = document.createElement('div');
      d.id = 'dbg';
      d.textContent = ghostCheck();
      document.body.appendChild(d);
      return;
    }
    if (q.get('treasurecheck') !== null) {
      const d = document.createElement('div');
      d.id = 'dbg';
      d.textContent = treasureCheck();
      document.body.appendChild(d);
      return;
    }
    if (q.get('progcheck') !== null) {
      const d = document.createElement('div');
      d.id = 'dbg';
      d.textContent = progCheck();
      document.body.appendChild(d);
      return;
    }
    if (q.get('charcheck') !== null) {
      const d = document.createElement('div');
      d.id = 'dbg';
      d.textContent = charCheck();
      document.body.appendChild(d);
      return;
    }
    if (q.get('featurecheck') !== null) {
      const d = document.createElement('div');
      d.id = 'dbg';
      d.textContent = featureCheck();
      document.body.appendChild(d);
      return;
    }
    if (q.get('goldcheck') !== null) {
      const d = document.createElement('div');
      d.id = 'dbg';
      d.textContent = goldCheckAll();
      document.body.appendChild(d);
      return;
    }
    if (q.get('laddercheck') !== null) {
      const d = document.createElement('div');
      d.id = 'dbg';
      d.textContent = ladderCheckAll();
      document.body.appendChild(d);
      return;
    }
    if (q.get('gapcheck') !== null) {
      const d = document.createElement('div');
      d.id = 'dbg';
      d.textContent = gapCheckAll();
      document.body.appendChild(d);
      return;
    }
    if (q.get('demo') !== null) {
      /* screenshot fixture only: sample stars and best times so the map shows its states */
      save.unlocked = LEVELS.length;
      save.times = { '0': 42.5, '1': 51.2, '2': 63.8, '3': 58.1, '4': 70.4, '5': 66 };
      save.stars = { '0': 1, '1': 1, '3': 1, '6': 1 };
    }
    if (q.get('screen') === 'levels') { save.unlocked = LEVELS.length; setTimeout(function () { G.state = 'levels'; }, 400); }
    if (q.get('screen') === 'chars') { setTimeout(function () { G.state = 'chars'; }, 400); }
    if (q.get('screen') === 'credits') { setTimeout(function () { G.state = 'credits'; }, 400); }
    if (q.get('doors') !== null) {
      /* frame fixture: a treasure door five columns from the level's key door */
      startGame(5);
      const lvx = G.level;
      const drx = lvx.doors[0];
      if (drx) {
        const tc = drx.c - 5;
        lvx.grid[drx.r][tc] = 'T'; lvx.grid[drx.r - 1][tc] = 'T';
        G.player.x = (drx.c - 10) * TILE + 11;
        G.player.y = (drx.r + 1) * TILE - G.player.h;
        G.cam.x = clamp(G.player.cx - VW / 2 + 60, 0, lvx.pxW - VW);
        G.cam.y = clamp(G.player.y - VH * 0.58, 0, lvx.pxH - VH);
        G.msgT = 0; G.time = 12;
      }
      AudioSys.music(false);
    }
    if (q.get('ghost') !== null) {
      /* frame fixture: the ghost out, closing on a still player */
      startGame(0);
      G.level.enemies.length = 0;
      G.player.x = 24 * TILE; G.player.y = (G.level.floorRow - 1) * TILE - G.player.h;
      G.player.vx = 0; G.player.vy = 0;
      G.idleT = 6; G.ghostCool = 0;
      for (let i = 0; i < 60; i++) stepWorld(1);
      G.msgT = 0; G.time = 12;
      G.cam.x = clamp(G.player.cx - VW / 2, 0, G.level.pxW - VW);
      G.cam.y = clamp(G.player.y - VH * 0.55, 0, G.level.pxH - VH);
      AudioSys.music(false);
    }
    if (q.get('room') !== null) {
      /* frame fixture: stand inside the treasure room */
      startGame(0);
      G.level.enemies.length = 0;
      enterTreasure();
      G.msgT = 2;
      AudioSys.music(false);
    }
    if (q.get('cmp') !== null) {
      /* frame fixture: a crumbling run laid beside a moving platform so the two
         surfaces can be compared side by side */
      const li = parseInt(q.get('cmp') || '3', 10);
      startGame(clamp(li, 0, LEVELS.length - 1));
      const lvv = G.level;
      if (lvv.movers.length) {
        const m0 = lvv.movers[0];
        const c0 = Math.round(m0.x / TILE) + 6, rr0 = Math.round(m0.y / TILE);
        for (let d = 0; d < 4; d++) { lvv.grid[rr0][c0 + d] = 'C'; lvv.crumble[(c0 + d) + ',' + rr0] = { t: 0, gone: false }; }
        G.player.x = m0.x + 20; G.player.y = m0.y - G.player.h; G.player.vy = 0;
        G.cam.x = clamp(G.player.cx - VW / 2 + 40, 0, lvv.pxW - VW);
        G.cam.y = clamp(m0.y - VH * 0.58, 0, lvv.pxH - VH);
        G.msgT = 0; G.time = 12;
      }
      AudioSys.music(false);
    }
    if (q.get('screen') === 'complete') {
      /* layout fixture for the finished-level panel */
      startGame(0);
      save.times['0'] = 45.8;
      G.time = 47.2; G.gold = 3; G.star = true; G.gems = 2; G.score = 4300;
      G.player.win = true; G.player.winT = 3;
      G.state = 'complete';
      AudioSys.music(false);
    }
    if (q.get('map') !== null) {
      const li = parseInt(q.get('map') || '0', 10) || 0;
      drawMap(li, parseInt(q.get('seg') || '0', 10) || 0);
      return;
    }
    /* frame fixture: hand every character the same experience, to see the tiers */
    if (q.get('xp') !== null) {
      const x = parseInt(q.get('xp') || '0', 10) || 0;
      save.charXp = {};
      for (const c of CHARS) { save.charXp[c.id] = x; save.owned[c.id] = 1; }
      save.coins = Math.max(save.coins || 0, 999);
    }
    const lv = parseInt(q.get('level') || '0', 10) || 0;
    if (q.get('boss') !== null) {
      G.endless = null;
      G.bossLevel = true;
      startGame(0);
      AudioSys.music(false);
      if (q.get('quiet') !== null) G.quiet = true;
      const ffB = parseFloat(q.get('ff') || '0') || 0;
      for (let i = 0; i < ffB * 60; i++) { readInput(); updateWorld(STEP); }
    } else if (q.get('endless') !== null) {
      G.endless = { n: parseInt(q.get('endless') || '0', 10) || 0, best: 0 };
      startGame(0);
      AudioSys.music(false);
      if (q.get('quiet') !== null) G.quiet = true;
      const ffE = parseFloat(q.get('ff') || '0') || 0;
      for (let i = 0; i < ffE * 60; i++) { readInput(); updateWorld(STEP); }
    } else if (q.get('level') !== null) {
      startGame(clamp(lv - 1, 0, LEVELS.length - 1));
      AudioSys.music(false);
      if (q.get('auto') !== null) G.demo = { l: false, r: true, d: false, j: false };
      if (q.get('bot') !== null) G.bot = true;
      if (q.get('quiet') !== null) G.quiet = true;
      const tset = parseFloat(q.get('time') || '-1');
      if (tset >= 0) G.time = tset;
      const at = parseInt(q.get('at') || '-1', 10);
      if (at >= 0 && G.player) {
        const lv = G.level;
        let rr = lv.rows - 1;
        for (let k = 0; k < lv.rows; k++) { if (isSolidAt(lv, at, k)) { rr = k; break; } }
        G.player.x = at * TILE + 11;
        G.player.y = rr * TILE - G.player.h;
        G.player.vx = 0; G.player.vy = 0; G.player.facing = 1;
        G.cam.x = clamp(G.player.cx - VW / 2, 0, Math.max(0, lv.pxW - VW));
        G.cam.y = clamp(G.player.y + G.player.h / 2 - VH * 0.58, 0, Math.max(0, lv.pxH - VH));
        G.msgT = 0;
      }
      if (q.get('glove') !== null && G.player) {
        G.power.glove = 14;
        const rowG = Math.floor((G.player.y + G.player.h) / TILE) - 1;
        const eG = new Enemy('mouse', Math.floor(G.player.x / TILE) + 1, rowG);
        G.level.enemies.push(eG);
        IN.grabPressed = true; updateWorld(STEP); IN.grabPressed = false;
        const dbg = document.createElement('div'); dbg.id = 'gdbg';
        const hh = G.player.held;
        dbg.textContent = 'GDBG held=' + (hh ? hh.kind : 'none') + ' ex=' + (hh ? Math.round(hh.x) : -1) + ' ey=' + (hh ? Math.round(hh.y) : -1) +
          ' px=' + Math.round(G.player.x) + ' py=' + Math.round(G.player.y) + ' inList=' + (hh ? G.level.enemies.indexOf(hh) : -2) +
          ' dead=' + (hh ? (hh.dead ? 1 : 0) : -1) + ' n=' + G.level.enemies.length;
        document.body.appendChild(dbg);
      }
      const ff = parseFloat(q.get('ff') || '0') || 0;
      const tr = [];
      for (let i = 0; i < ff * 60; i++) {
        if (G.bot && i % 20 === 0 && G.player) {
          const pp = G.player;
          tr.push([Math.round(i / 60 * 10) / 10, Math.round(pp.x), Math.round(pp.y), Math.round(pp.vx), Math.round(pp.vy),
            pp.onGround ? 1 : 0, pp.climb ? 1 : 0, pp.dead ? 1 : 0].join(','));
        }
        if (G.bot) botThink();
        if (G.bot) noteDeath();
        if (G.bot && G.player && !G.player.dead) {
          const tx = G.player.cx / TILE;
          if (tx > (G.maxX || 0)) G.maxX = tx;
        }
        if (G.bot && i % 20 === 0) window.__trace = tr;
        else if (G.demo && !G.bot) G.demo.j = (Math.floor(i / 42) % 2) === 0;   /* bot owns the jump */
        readInput();
        updateWorld(STEP);
      }
    } else if (q.get('screen') !== 'complete' && q.get('screen') !== 'credits' && q.get('cmp') === null && q.get('room') === null && q.get('doors') === null && q.get('ghost') === null) {
      G.state = 'menu';
    }
    if (G.bot) {
      const d = document.createElement('div');
      d.id = 'dbg';
      d.textContent = 'RESULT max=' + Math.round(G.maxX || 0) + ' win=' + (G.player && G.player.win ? 1 : 0) +
        ' lives=' + G.lives + ' coins=' + G.coins + ' gems=' + G.gems + ' state=' + G.state +
        ' levelLen=' + (G.level ? G.level.cols : 0) +
        ' deaths=' + ((G.deaths || []).join('|') || 'none') +
        ' dt=' + ((window.__deathTrace || []).join('|'));
      document.body.appendChild(d);
    }
    requestAnimationFrame(frame);
  });
}

boot();
