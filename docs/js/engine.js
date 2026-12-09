'use strict';
/* Mighter - core: constants, input, world, physics */

const VW = 1280, VH = 720, TILE = 64;
const GRAV = 2400, MAXFALL = 1500, JUMPV = 1010, MAXSPD = 390;

const canvas = document.getElementById('game');
const ctx = canvas.getContext('2d', { alpha: false });
canvas.width = VW; canvas.height = VH;

const clamp = (v, a, b) => v < a ? a : (v > b ? b : v);
const lerp = (a, b, t) => a + (b - a) * t;
const rnd = (a, b) => a + Math.random() * (b - a);
const sign = v => v < 0 ? -1 : 1;

function fit() {
  const s = Math.min(window.innerWidth / VW, window.innerHeight / VH);
  canvas.style.width = Math.round(VW * s) + 'px';
  canvas.style.height = Math.round(VH * s) + 'px';
}
addEventListener('resize', fit);
addEventListener('orientationchange', () => setTimeout(fit, 150));
fit();

/* ---------------- save ---------------- */
const SAVE_KEY = 'mighter_v1';
const save = { unlocked: 1, muted: false, best: 0, times: {}, stars: {}, gold: {}, coins: 0, owned: {}, char: 'purple', charXp: {} };

/* four playable characters: the purple one is the free starting hero.
   grow is what one level of play adds to that character's own strength.     */
const CHARS = [
  { id: 'purple', color: 'purple', name: 'المغامر', perk: 'متوازن في كل حاجة', perkId: 'none', price: 0,
    grow: { spd: 0.030, jmp: 0.022, shield: 0.0 } },
  { id: 'green', color: 'green', name: 'السريع', perk: 'سرعته أعلى', perkId: 'speed', price: 120,
    grow: { spd: 0.055, jmp: 0.010, shield: 0.0 } },
  { id: 'yellow', color: 'yellow', name: 'النطاط', perk: 'نطته أعلى', perkId: 'jump', price: 200,
    grow: { spd: 0.016, jmp: 0.048, shield: 0.0 } },
  { id: 'pink', color: 'pink', name: 'الدرع', perk: 'بيبدأ بدروع', perkId: 'shield', price: 320,
    grow: { spd: 0.022, jmp: 0.016, shield: 1.6 } }
];
function charById(id) { for (const c of CHARS) if (c.id === id) return c; return CHARS[0]; }

/* ---------------- character progression ----------------
   every coin, gem, stomp and finished stage feeds the character you are playing,
   so the hero you use gets stronger the more you play it.                      */
const XP_STEPS = [0, 90, 240, 470, 800];
const XP_MAX_LVL = XP_STEPS.length;
function charXp(id) { return (save.charXp && save.charXp[id]) || 0; }
function charLevel(id) {
  const xp = charXp(id);
  let lvl = 1;
  for (let i = 1; i < XP_STEPS.length; i++) if (xp >= XP_STEPS[i]) lvl = i + 1;
  return lvl;
}
function charXpNext(id) {
  const l = charLevel(id);
  return l >= XP_MAX_LVL ? null : XP_STEPS[l];
}
function charXpFloor(id) {
  const l = charLevel(id);
  return XP_STEPS[l - 1];
}
/* what the level adds, in the numbers the player actually feels */
function charMul(id) {
  const ch = charById(id), l = charLevel(id) - 1;
  return { spd: 1 + ch.grow.spd * l, jmp: 1 + ch.grow.jmp * l, shield: (ch.grow.shield || 0) * l };
}
function addCharXp(n) {
  if (!save.charXp) save.charXp = {};
  const id = save.char;
  const before = charLevel(id);
  save.charXp[id] = Math.min(4000, charXp(id) + n);
  const after = charLevel(id);
  if (after > before) {
    G.levelUpT = 1.6;
    G.levelUpName = charById(id).name;
    G.levelUpLvl = after;
    G.msg = charById(id).name + ' وصل مستوى ' + after;
    G.msgT = 2.6;
    AudioSys.play('power', 1.22, 0.95);
    sparkle(G.player ? G.player.cx : VW / 2, G.player ? G.player.y : VH / 2, 22, '#ffe066');
    saveGame();
  }
}
function setHeroColor(color) {
  for (const k in HERO_ART) IMG['hero_' + k] = IMG['hero_' + color + '_' + k];
}
try { Object.assign(save, JSON.parse(localStorage.getItem(SAVE_KEY) || '{}')); } catch (e) { }
function saveGame() { try { localStorage.setItem(SAVE_KEY, JSON.stringify(save)); } catch (e) { } }

/* ---------------- input ---------------- */
const keys = {};
addEventListener('keydown', e => {
  if (e.repeat) { return; }
  keys[e.code] = true;
  if (['ArrowUp', 'ArrowDown', 'ArrowLeft', 'ArrowRight', 'Space'].indexOf(e.code) >= 0) e.preventDefault();
  if (e.code === 'Escape' || e.code === 'KeyP') togglePause();
});
addEventListener('keyup', e => { keys[e.code] = false; });

const ptrs = new Map();
function toLocal(e) {
  const r = canvas.getBoundingClientRect();
  return { x: (e.clientX - r.left) / r.width * VW, y: (e.clientY - r.top) / r.height * VH };
}
canvas.addEventListener('pointerdown', e => {
  e.preventDefault();
  const p = toLocal(e);
  ptrs.set(e.pointerId, p);
  AudioSys.resume();
  uiTap(p);
}, { passive: false });
canvas.addEventListener('pointermove', e => {
  if (ptrs.has(e.pointerId)) ptrs.set(e.pointerId, toLocal(e));
}, { passive: true });
canvas.addEventListener('pointerup', e => { ptrs.delete(e.pointerId); }, { passive: true });
canvas.addEventListener('pointercancel', e => { ptrs.delete(e.pointerId); }, { passive: true });
canvas.addEventListener('contextmenu', e => e.preventDefault());

const PAD = {
  left: { x: 26, y: 548, w: 148, h: 146 },
  right: { x: 190, y: 548, w: 148, h: 146 },
  down: { x: 356, y: 604, w: 112, h: 92 },
  jump: { x: 1058, y: 528, w: 186, h: 168 },
  grab: { x: 838, y: 560, w: 150, h: 136 }
};
function inRect(p, r) { return p.x >= r.x && p.x <= r.x + r.w && p.y >= r.y && p.y <= r.y + r.h; }

const IN = { l: false, r: false, d: false, j: false, jPressed: false, jPrev: false, grab: false, grabPressed: false, gPrev: false };
function readInput() {
  let l = false, r = false, d = false, j = false, g = false;
  ptrs.forEach(p => {
    if (inRect(p, PAD.left)) l = true;
    if (inRect(p, PAD.right)) r = true;
    if (inRect(p, PAD.down)) d = true;
    if (inRect(p, PAD.jump)) j = true;
    if (inRect(p, PAD.grab)) g = true;
  });
  l = l || keys['ArrowLeft'] || keys['KeyA'];
  r = r || keys['ArrowRight'] || keys['KeyD'];
  d = d || keys['ArrowDown'] || keys['KeyS'];
  j = j || keys['ArrowUp'] || keys['KeyW'] || keys['Space'];
  g = g || keys['KeyE'] || keys['ShiftLeft'] || keys['KeyK'];
  if (G.demo) { l = G.demo.l; r = G.demo.r; d = G.demo.d; j = G.demo.j; g = false; }
  IN.l = l; IN.r = r; IN.d = d;
  IN.jPressed = j && !IN.jPrev;
  IN.jPrev = j;
  IN.j = j;
  IN.grab = g;
  IN.grabPressed = g && !IN.gPrev;
  IN.gPrev = g;
}

/* ---------------- tiles ---------------- */
const SOLID = { '#': 1, '=': 1, 'B': 1, '?': 1, '!': 1, 'M': 1, 'u': 1, 'J': 1, 'x': 1, 'X': 1, 'C': 1, 'I': 1, 'D': 1 };
const HAZARD = { 'S': 1 };
const DEADLY = { '~': 1, '^': 1 };

function tileAt(lv, c, r) {
  if (c < 0 || c >= lv.cols) return '#';
  if (r < 0 || r >= lv.rows) return ' ';
  return lv.grid[r][c];
}
function isSolidAt(lv, c, r) { return !!SOLID[tileAt(lv, c, r)]; }

function collideH(e, lv) {
  const r0 = Math.floor(e.y / TILE), r1 = Math.floor((e.y + e.h - 0.01) / TILE);
  const c0 = Math.floor(e.x / TILE), c1 = Math.floor((e.x + e.w - 0.01) / TILE);
  for (let r = r0; r <= r1; r++) for (let c = c0; c <= c1; c++) {
    if (isSolidAt(lv, c, r)) {
      if (e.vx > 0) e.x = c * TILE - e.w;
      else if (e.vx < 0) e.x = (c + 1) * TILE;
      e.vx = 0;
      return true;
    }
  }
  return false;
}

function collideV(e, lv) {
  const r0 = Math.floor(e.y / TILE), r1 = Math.floor((e.y + e.h - 0.01) / TILE);
  const c0 = Math.floor(e.x / TILE), c1 = Math.floor((e.x + e.w - 0.01) / TILE);
  for (let r = r0; r <= r1; r++) for (let c = c0; c <= c1; c++) {
    if (isSolidAt(lv, c, r)) {
      if (e.vy > 0) { e.y = r * TILE - e.h; e.onGround = true; }
      else if (e.vy < 0) {
        e.y = (r + 1) * TILE;
        if (e.hitBlock) e.hitBlock(c, r);
      }
      e.vy = 0;
      return true;
    }
  }
  return false;
}

function moveBody(e, lv, dt) {
  let steps = Math.max(1, Math.ceil(Math.abs(e.vx * dt) / 14));
  for (let i = 0; i < steps; i++) {
    e.x += e.vx * dt / steps;
    if (collideH(e, lv)) break;
  }
  e.onGround = false;
  steps = Math.max(1, Math.ceil(Math.abs(e.vy * dt) / 14));
  for (let i = 0; i < steps; i++) {
    e.y += e.vy * dt / steps;
    if (collideV(e, lv)) break;
  }
}

/* ---------------- particles ---------------- */
const parts = [];
function puff(x, y, n, col, spd, life) {
  for (let i = 0; i < n; i++) {
    parts.push({
      x: x, y: y,
      vx: rnd(-spd, spd), vy: rnd(-spd, spd * 0.4),
      life: life || rnd(0.25, 0.5), t: 0,
      col: col || '#ffffff', size: rnd(3, 7), g: 900
    });
  }
}
function sparkle(x, y, n, col) {
  for (let i = 0; i < n; i++) {
    const a = rnd(0, Math.PI * 2), s = rnd(40, 190);
    parts.push({ x: x, y: y, vx: Math.cos(a) * s, vy: Math.sin(a) * s - 60, life: rnd(0.3, 0.6), t: 0, col: col || '#ffe066', size: rnd(3, 6), g: 300 });
  }
}
function updateParts(dt) {
  for (let i = parts.length - 1; i >= 0; i--) {
    const p = parts[i];
    p.t += dt;
    if (p.t >= p.life) { parts.splice(i, 1); continue; }
    p.vy += p.g * dt;
    p.x += p.vx * dt; p.y += p.vy * dt;
  }
}
function popCoins(x, y) {
  parts.push({ x: x, y: y, vx: 0, vy: -520, life: 0.55, t: 0, col: '#ffd43b', size: 22, g: 1700, coin: true });
}

/* ---------------- player ---------------- */
class Player {
  constructor(tx, ty) {
    this.w = 42; this.h = 56;
    this.x = tx * TILE + (TILE - this.w) / 2;
    this.y = (ty + 1) * TILE - this.h;
    this.vx = 0; this.vy = 0;
    this.onGround = false; this.facing = 1;
    this.coyote = 0; this.buf = 0; this.climb = false;
    this.big = false; this.inv = 0; this.dead = false; this.deadT = 0; this.win = false;
    this.animT = 0; this.squash = 1; this.landT = 0; this.springT = 0;
    this.hitBlock = null;
    this.airJumped = false;
  }
  get cx() { return this.x + this.w / 2; }
  setBig(on) {
    if (on === this.big) return;
    if (on) { this.y -= 30; this.h = 88; this.w = 50; }
    else { this.y += 30; this.h = 56; this.w = 42; }
    this.big = on;
  }
  update(dt, lv) {
    if (this.dead) {
      this.deadT += dt;
      this.vy = Math.min(this.vy + GRAV * 0.7 * dt, MAXFALL);
      this.y += this.vy * dt;
      return;
    }
    if (this.inv > 0) this.inv -= dt;
    const wasAir = !this.onGround;

    /* ladder check */
    const cL = Math.floor(this.cx / TILE);
    let onLadder = false;
    for (let r = Math.floor((this.y + 8) / TILE); r <= Math.floor((this.y + this.h - 8) / TILE); r++) {
      if (tileAt(lv, cL, r) === 'L') onLadder = true;
    }
    if (!onLadder) this.climb = false;
    if (onLadder && !this.climb && (IN.j || IN.d) && this.onGround) { this.climb = true; this.vy = 0; }

    if (this.climb) {
      const above = tileAt(lv, cL, Math.floor((this.y - 10) / TILE)) === 'L';
      if (IN.jPressed && !above) {
        this.climb = false; this.vy = -JUMPV * 0.86; this.onGround = false;
        AudioSys.play('jump', 1.05, 0.6);
      } else {
        this.vy = IN.j ? -250 : (IN.d ? 260 : 0);
        this.vx *= 0.55;
        this.x = lerp(this.x, cL * TILE + (TILE - this.w) / 2, 0.3);
        if (IN.l || IN.r) this.climb = false;
      }
    }

    if (!this.climb) {
      /* ice: little grip, so you slide and need a run-up to turn */
      const ice = this.onGround && tileAt(lv, Math.floor(this.cx / TILE), Math.floor((this.y + this.h + 6) / TILE)) === 'I';
      const accel = ice ? 900 : (this.onGround ? 2700 : 1900);
      const top = MAXSPD * (G.power && G.power.speed > 0 ? 1.35 : 1) * (G.charPerk === 'speed' ? 1.12 : 1) * (G.charSpd || 1);
      if (IN.l) { this.vx -= accel * dt; this.facing = -1; }
      if (IN.r) { this.vx += accel * dt; this.facing = 1; }
      if (!IN.l && !IN.r) {
        const fr = (ice ? 260 : (this.onGround ? 3400 : 850)) * dt;
        if (Math.abs(this.vx) <= fr) this.vx = 0; else this.vx -= sign(this.vx) * fr;
      }
      this.vx = clamp(this.vx, -top, top);
      if (this.onGround) this.coyote = 0.1; else this.coyote -= dt;
      if (IN.jPressed) this.buf = 0.12; else this.buf -= dt;
      if (this.buf > 0 && this.coyote > 0) {
        this.vy = -JUMPV * (G.charPerk === 'jump' ? 1.1 : 1) * (G.charJmp || 1); this.buf = 0; this.coyote = 0; this.onGround = false;
        this.airJumped = false;
        this.squash = 0.8;
        AudioSys.play('jump', 1, 0.55);
        puff(this.cx, this.y + this.h, 5, '#ffffff', 90, 0.28);
      } else if (this.buf > 0 && !this.onGround && !this.airJumped && ((G.power && G.power.djump > 0) || G.charPerk === 'djump')) {
        /* the double-jump pickup buys one more jump in the air */
        this.vy = -JUMPV * 0.92; this.buf = 0; this.airJumped = true;
        this.squash = 0.85;
        AudioSys.play('jump', 1.25, 0.5);
        puff(this.cx, this.y + this.h, 8, '#7fd0ff', 130, 0.3);
      }
      if (!IN.j && this.vy < -340) this.vy = -340;
      this.vy = Math.min(this.vy + GRAV * dt, MAXFALL);
    }

    moveBody(this, lv, dt);

    if (this.onGround && wasAir) {
      this.squash = 1.16; this.landT = 0.1;
      /* dust in proportion to how hard the landing was */
      const hard = Math.min(1, Math.abs(this.vy || 0) / 900);
      puff(this.cx, this.y + this.h, 4 + Math.round(hard * 6), '#ffffff', 70 + hard * 90, 0.24 + hard * 0.14);
      if (hard > 0.55) puff(this.cx, this.y + this.h, 3, '#cfe0ff', 60, 0.3);
    }
    this.squash = lerp(this.squash, 1, Math.min(1, dt * 12));

    /* spring */
    if (this.onGround) {
      const below = tileAt(lv, Math.floor(this.cx / TILE), Math.floor((this.y + this.h + 6) / TILE));
      if (below === 'J') {
        this.vy = -1720; this.onGround = false; this.springT = 0.4;
        this.squash = 0.7;
        AudioSys.play('power', 1.5, 0.5);
        puff(this.cx, this.y + this.h, 8, '#ffffff', 140, 0.3);
      }
    }

    /* hazards */
    const hc0 = Math.floor((this.x + 6) / TILE), hc1 = Math.floor((this.x + this.w - 6) / TILE);
    const hr0 = Math.floor((this.y + 6) / TILE), hr1 = Math.floor((this.y + this.h - 4) / TILE);
    for (let r = hr0; r <= hr1; r++) for (let c = hc0; c <= hc1; c++) {
      const ch = tileAt(lv, c, r);
      if (DEADLY[ch]) { this.kill(); return; }
      if (HAZARD[ch] && this.y + this.h > r * TILE + 18) { this.hurt(); }
    }
    if (this.y > lv.pxH + 120) this.kill();

    this.animT += dt * (Math.abs(this.vx) > 20 ? Math.abs(this.vx) / 90 : 4);
  }
  hurt() {
    if (this.inv > 0 || this.dead) return;
    if (this.big) {
      this.setBig(false); this.inv = 1.6;
      AudioSys.play('hurt', 1, 0.8);
      puff(this.cx, this.y + this.h / 2, 8, '#ffffff', 160, 0.35);
      G.shake = 8;
    } else this.kill();
  }
  kill() {
    if (this.dead) return;
    this.dead = true; this.deadT = 0; this.vy = -720; this.vx = 0;
    AudioSys.play('hurt', 0.8, 0.9);
    G.shake = 10;
  }
}

/* ---------------- enemies ---------------- */
class Enemy {
  constructor(kind, c, r) {
    this.kind = kind;
    const SZ = { bee: [46, 38], fly: [40, 32], frog: [50, 44], mouse: [42, 34], ladybug: [46, 38], saw: [58, 58], cannon: [56, 52] };
    const sz = SZ[kind] || [50, 40];
    this.w = sz[0];
    this.h = sz[1];
    this.x = c * TILE + (TILE - this.w) / 2;
    this.y = (r + 1) * TILE - this.h;
    this.vx = (kind === 'bee' || kind === 'fly' || kind === 'saw') ? 0 : -72;
    this.vy = 0; this.dir = -1; this.onGround = false;
    this.t = rnd(0, 6); this.anim = 0;
    this.dead = false; this.deadT = 0;
    this.homeX = this.x; this.homeY = this.y;
    this.hopT = rnd(0.6, 1.8);
  }
  get cx() { return this.x + this.w / 2; }
  update(dt, lv, p) {
    this.t += dt;
    /* carried above the player's head, harmless until thrown */
    if (this.held) {
      this.x = p.x + p.w / 2 - this.w / 2;
      this.y = p.y - this.h - 40;
      this.dir = (p.lastDir || 1);
      this.vx = 0; this.vy = 0;
      return;
    }
    /* thrown: flies in an arc, dies on the first wall or floor it meets */
    if (this.thrown > 0 && !this.dead) {
      this.thrown -= dt;
      this.vy = Math.min(this.vy + GRAV * dt, MAXFALL);
      const bx = this.x;
      moveBody(this, lv, dt);
      if (this.thrown <= 0 || this.y > lv.pxH + 200 || (this.x === bx && Math.abs(this.vx) < 1)) {
        this.dead = true; this.deadT = 0;
        puff(this.cx, this.y + this.h / 2, 8, '#ffffff', 140, 0.3);
      }
      return;
    }
    if (this.dead) { this.deadT += dt; return; }
    if (this.kind === 'bee' || this.kind === 'fly') {
      const sp = this.kind === 'fly' ? 118 : 95, amp = this.kind === 'fly' ? 56 : 38;
      this.x += this.dir * sp * dt;
      if (Math.abs(this.x - this.homeX) > 165) { this.dir *= -1; this.x = clamp(this.x, this.homeX - 165, this.homeX + 165); }
      this.y = this.homeY + Math.sin(this.t * 2.4) * amp;
      return;
    }
    if (this.kind === 'cannon') {
      /* a fixed turret: it aims at the player and fires on a slow beat */
      this.cool = (this.cool === undefined ? 1.2 : this.cool) - dt;
      const dx = p.cx - this.cx;
      if (Math.abs(dx) < 760 && Math.abs((p.y + p.h) - (this.y + this.h)) < 260) {
        this.dir = dx < 0 ? -1 : 1;
        if (this.cool <= 0) {
          this.cool = 2.1;
          const sx = this.cx + this.dir * 30, sy = this.y + this.h * 0.42;
          const tx = p.cx - sx, ty = (p.y + p.h / 2) - sy;
          const len = Math.max(1, Math.hypot(tx, ty));
          lv.shots.push({ x: sx, y: sy, vx: tx / len * 430, vy: ty / len * 430 - 60, t: 0 });
          AudioSys.play('boom', 1.35, 0.45);
          puff(sx, sy, 5, '#ffd9a0', 120, 0.25);
        }
      }
      return;
    }
    if (this.kind === 'saw') {
      /* rolling blade on a fixed line: never stomped, always dangerous */
      this.x += this.dir * 132 * dt;
      if (Math.abs(this.x - this.homeX) > 210) { this.dir *= -1; this.x = clamp(this.x, this.homeX - 210, this.homeX + 210); }
      return;
    }
    if (this.kind === 'frog') {
      this.vy = Math.min(this.vy + GRAV * dt, MAXFALL);
      if (this.onGround) {
        this.vx *= 0.82;
        this.hopT -= dt;
        if (this.hopT <= 0 && Math.abs(p.cx - this.cx) < 430 && Math.abs(p.y - this.y) < 260) {
          this.dir = p.cx < this.cx ? -1 : 1;
          this.vx = this.dir * 190; this.vy = -690; this.hopT = rnd(1.1, 2.0);
          this.onGround = false;
        }
      }
      moveBody(this, lv, dt);
      if (this.y > lv.pxH + 200) this.dead = true;
      return;
    }
    /* walkers */
    this.vx = this.dir * (this.kind === 'spike' ? 56 : (this.kind === 'mouse' ? 118 : (this.kind === 'ladybug' ? 96 : 74)));
    this.vy = Math.min(this.vy + GRAV * dt, MAXFALL);
    const px = this.x;
    moveBody(this, lv, dt);
    if (Math.abs(this.vx) < 1 && this.x === px) this.dir *= -1;
    if (this.onGround) {
      const aheadC = Math.floor((this.dir > 0 ? this.x + this.w + 4 : this.x - 4) / TILE);
      const belowR = Math.floor((this.y + this.h + 6) / TILE);
      if (!isSolidAt(lv, aheadC, belowR)) this.dir *= -1;
    }
    if (this.y > lv.pxH + 200) this.dead = true;
  }
}
