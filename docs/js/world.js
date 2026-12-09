'use strict';
/* World: level runtime, interactions, camera */

const G = {
  state: 'boot', level: null, levelIndex: 0, player: null,
  score: 0, coins: 0, lives: 3, gems: 0, gemSet: {},
  cam: { x: 0, y: 0 }, shake: 0, t: 0,
  demo: null, flash: 0, msg: '', msgT: 0,
  power: { speed: 0, shield: 0, djump: 0, magnet: 0, glove: 0 },
  idleT: 0, ghost: null, ghostCool: 0, endless: null, bossLevel: false, boss: null
};

const PICKUP_NAMES = {
  speed: 'سرعة',
  shield: 'درع',
  djump: 'نطة مزدوجة',
  magnet: 'مغناطيس',
  glove: 'قفاز'
};

function buildTreasureRoom() {
  const l = new LB(15, 11, 'purple', 'castle', 'غرفة الكنز', 0);
  l.fill(0, 14, 9, 10, '#');
  l.fill(0, 14, 0, 1, '#');
  l.fill(0, 0, 0, 10, '#');
  l.fill(14, 14, 0, 10, '#');
  l.coinRow(2, 12, 8); l.coinRow(2, 12, 7); l.coinRow(3, 11, 6);
  l.coinRow(4, 10, 5);
  l.set(13, 8, 'R'); l.set(13, 7, 'R');
  return buildLevel(l);
}

function enterTreasure() {
  const lv = G.level;
  /* one visit per level load: the room refills on load, so re-entering it would
     be a coin farm */
  if (lv.treasureUsed) return;
  G.treasure = { level: lv, index: G.levelIndex, px: G.player.x, py: G.player.y };
  lv.treasureUsed = true;
  G.level = buildTreasureRoom();
  const p = G.player;
  p.x = 2 * TILE + 11; p.y = (G.level.floorRow - 1) * TILE - p.h;
  p.vx = 0; p.vy = 0;
  G.cam.x = 0;
  G.cam.y = clamp(p.y - VH * 0.5, 0, Math.max(0, G.level.pxH - VH));
  G.msg = 'غرفة الكنز'; G.msgT = 2;
  AudioSys.play('power', 1.1, 0.8);
  G.flash = 0.3;
}

function leaveTreasure() {
  if (!G.treasure) return;
  const t = G.treasure;
  G.level = t.level;
  G.levelIndex = t.index;
  const p = G.player;
  p.x = t.px + 46; p.y = t.py; p.vx = 0; p.vy = 0;
  G.cam.x = clamp(p.cx - VW / 2, 0, Math.max(0, G.level.pxW - VW));
  G.cam.y = clamp(p.y - VH * 0.5, 0, Math.max(0, G.level.pxH - VH));
  G.msg = 'رجعت'; G.msgT = 1.2;
  G.treasure = null;
  AudioSys.play('power', 0.9, 0.6);
  G.flash = 0.25;
}

function buildLevel(def) {
  const lv = {
    cols: def.cols, rows: def.rows, theme: def.theme, bg: def.bg, floorRow: def.floorRow,
    name: def.name, num: def.num, dark: def.dark || 0,
    grid: def.grid.map(r => r.slice()),
    decor: def.decor, flag: def.flag, start: def.start,
    pxW: def.cols * TILE, pxH: def.rows * TILE,
    coins: [], gems: [], enemies: [], items: [],
    gold: [], crumble: {}, goldTotal: 0, pickups: [], keys: [], doors: [], shots: [], movers: [],
    bumps: {}, checkpoint: null, gemsTotal: 0
  };
  for (const o of def.objs) {
    if (o.t === 'coin') lv.coins.push({ x: o.c * TILE + 32, y: o.r * TILE + 32, got: false, t: rnd(0, 6), idx: lv.coins.length });
    else if (o.t === 'gem') lv.gems.push({ x: o.c * TILE + 32, y: o.r * TILE + 32, got: false, t: rnd(0, 6), idx: lv.gems.length });
    else if (o.t === 'gold') lv.gold.push({ x: o.c * TILE + 32, y: o.r * TILE + 32, got: false, t: rnd(0, 6), idx: lv.gold.length });
    else if (o.t === 'pickup') lv.pickups.push({ kind: o.kind, x: o.c * TILE + 32, y: o.r * TILE + 32, got: false, t: rnd(0, 6) });
    else if (o.t === 'key') lv.keys.push({ x: o.c * TILE + 32, y: o.r * TILE + 32, got: false, t: rnd(0, 6) });
    else if (o.t === 'enemy') lv.enemies.push(new Enemy(o.kind, o.c, o.r));
    else if (o.t === 'cannon') { const e = new Enemy('cannon', o.c, o.r); e.dir = o.dir || -1; lv.enemies.push(e); }
    else if (o.t === 'mover') {
      lv.movers.push({
        bx: o.c * TILE, by: o.r * TILE, x: o.c * TILE, y: o.r * TILE,
        w: o.w * TILE, h: TILE, axis: o.axis, range: o.range * TILE, speed: o.speed,
        phase: 0, dx: 0, dy: 0
      });
    }
    else if (o.t === 'checkpoint') lv.checkpoint = { c: o.c, r: o.r, x: o.c * TILE + 32, y: o.r * TILE, on: false };
  }
  lv.gemsTotal = lv.gems.length;
  lv.goldTotal = lv.gold.length;
  for (let r = 0; r < lv.rows; r++) for (let c = 0; c < lv.cols; c++) {
    if (lv.grid[r][c] === 'D') lv.doors.push({ c: c, r: r });
  }
  /* every crumbling plank needs a live state entry, or it never shakes or drops */
  for (let r = 0; r < lv.rows; r++) for (let c = 0; c < lv.cols; c++) {
    if (lv.grid[r][c] === 'C') lv.crumble[c + ',' + r] = { t: 0, gone: false };
  }
  return lv;
}

function bump(c, r) { G.level.bumps[c + ',' + r] = 0.001; }

function handleBlock(c, r) {
  const lv = G.level, p = G.player;
  const ch = lv.grid[r][c];
  if (ch === '?' || ch === 'x' || ch === 'X') {
    lv.grid[r][c] = 'u'; bump(c, r);
    if (ch === 'X') {
      lv.items.push({ kind: 'star', x: c * TILE + 12, y: r * TILE - 44, w: 40, h: 40, vx: 90, vy: -320, onGround: false, t: 0 });
      AudioSys.play('power', 1.15, 0.7);
    } else {
      G.coins++; G.score += 50; addCharXp(2);
      popCoins(c * TILE + 32, r * TILE - 10);
      AudioSys.play('coin', 1, 0.7);
    }
  } else if (ch === '!') {
    lv.grid[r][c] = 'u'; bump(c, r);
    lv.items.push({ kind: 'mushroom', x: c * TILE + 10, y: r * TILE - 44, w: 44, h: 44, vx: 85, vy: 0, onGround: false, t: 0 });
    AudioSys.play('power', 1.1, 0.6);
  } else if (ch === 'B') {
    if (p.big) {
      lv.grid[r][c] = ' ';
      G.score += 50;
      for (let i = 0; i < 8; i++) {
        parts.push({ x: c * TILE + rnd(8, 56), y: r * TILE + rnd(8, 56), vx: rnd(-220, 220), vy: rnd(-420, -120), life: rnd(0.4, 0.8), t: 0, col: '#b0603a', size: rnd(5, 11), g: 1400 });
      }
      AudioSys.play('boom', 1.25, 0.6);
      G.shake = 6;
    } else {
      bump(c, r);
      AudioSys.play('tap', 0.9, 0.6);
    }
  } else {
    bump(c, r);
    AudioSys.play('tap', 1.2, 0.4);
  }
}

function updateWorld(dt) {
  const lv = G.level, p = G.player;
  G.t += dt;

  if (G.msgT > 0) G.msgT -= dt;
  if (G.state === 'play' && !p.win) G.time = (G.time || 0) + dt;
  for (const k in G.power) if (G.power[k] > 0) G.power[k] = Math.max(0, G.power[k] - dt);
  if (G.shake > 0) G.shake = Math.max(0, G.shake - dt * 42);
  if (G.flash > 0) G.flash = Math.max(0, G.flash - dt * 2.4);
  if (G.levelUpT > 0) G.levelUpT = Math.max(0, G.levelUpT - dt);

  if (!p.win) p.update(dt, lv);
  updateGhost(dt);
  updateMovers(dt);
  rideMovers(p);
  updateCrumble(dt);

  /* cannon balls */
  for (let i = lv.shots.length - 1; i >= 0; i--) {
    const sh = lv.shots[i];
    sh.t += dt;
    sh.x += sh.vx * dt; sh.y += sh.vy * dt;
    sh.vy = Math.min(sh.vy + 900 * dt, 900);
    const sc = Math.floor(sh.x / TILE), sr = Math.floor(sh.y / TILE);
    const dead = sh.t > 5 || isSolidAt(lv, sc, sr) || sh.x < -80 || sh.x > lv.pxW + 80 || sh.y > lv.pxH + 80;
    if (!p.dead && !p.win && sh.x > p.x - 6 && sh.x < p.x + p.w + 6 && sh.y > p.y - 6 && sh.y < p.y + p.h + 6) {
      p.hurt();
      puff(sh.x, sh.y, 8, '#ffb15e', 150, 0.4);
      lv.shots.splice(i, 1);
      continue;
    }
    if (dead) { puff(sh.x, sh.y, 5, '#ffb15e', 110, 0.3); lv.shots.splice(i, 1); }
  }

  /* glove: pick up an enemy and throw it */
  if (p.vx > 1) p.lastDir = 1; else if (p.vx < -1) p.lastDir = -1;
  if (p.held && (p.dead || p.win || !(G.power.glove > 0))) { p.held.held = false; p.held = null; }
  if (IN.grabPressed && !p.dead && !p.win) {
    if (p.held) {
      const h2 = p.held;
      h2.held = false; h2.thrown = 1.1;
      h2.vx = (p.lastDir || 1) * 720; h2.vy = -300;
      p.held = null;
      AudioSys.play('tap', 0.75, 0.9); G.shake = 3;
      puff(h2.cx, h2.y + h2.h / 2, 6, '#ffe9a8', 120, 0.25);
    } else if (G.power.glove > 0) {
      let best = null, bd = 1e9;
      for (const e of lv.enemies) {
        if (e.dead || e.gone || e.held || e.thrown > 0) continue;
        if (e.kind === 'saw' || e.kind === 'cannon') continue;
        const dx = e.cx - p.cx, dy = (e.y + e.h / 2) - (p.y + p.h / 2);
        if (Math.abs(dx) > 118 || Math.abs(dy) > 96) continue;
        const d = Math.hypot(dx, dy);
        if (d < bd) { bd = d; best = e; }
      }
      if (best) {
        best.held = true; p.held = best;
        G.score += 50; AudioSys.play('power', 1.35, 0.7);
        sparkle(best.cx, best.y + best.h / 2, 8, '#ffe9a8');
      }
    }
  }

  if (G.boss) updateBoss(dt, lv, p);

  /* enemies */
  for (const e of lv.enemies) {
    if (!e.dead) e.update(dt, lv, p);
    if (e.dead) e.deadT += dt;
    if (e.dead && e.deadT > 0.6) e.gone = true;
    if (e.thrown > 0) {
      for (const o of lv.enemies) {
        if (o === e || o.dead || o.gone || o.held || o.thrown > 0) continue;
        if (overlap(e, o)) {
          o.dead = true; o.deadT = 0; e.dead = true; e.deadT = 0;
          G.score += 200; G.shake = 5;
          puff(o.cx, o.y + o.h / 2, 10, '#ffffff', 170, 0.4);
          AudioSys.play('tap', 0.6, 1);
          break;
        }
      }
      continue;
    }
    if (p.dead || p.win) continue;
    if (overlap(p, e) && !e.dead && !e.gone && !e.held) {
      const stomp = p.vy > 40 && (p.y + p.h) - e.y < 34;
      if (stomp && e.kind !== 'spike' && e.kind !== 'saw' && e.kind !== 'cannon') {
        e.dead = true; e.deadT = 0;
        p.vy = IN.j ? -900 : -740;
        p.squash = 0.85;
        G.score += 100; addCharXp(6);
        puff(e.cx, e.y + e.h / 2, 8, '#ffffff', 150, 0.35);
        AudioSys.play('tap', 0.7, 0.9);
        G.shake = 4;
      } else if (e.kind === 'spike') {
        p.hurt();
      } else {
        p.hurt();
      }
    }
  }
  for (let i = lv.enemies.length - 1; i >= 0; i--) if (lv.enemies[i].gone) lv.enemies.splice(i, 1);

  /* items */
  for (const it of lv.items) {
    it.t += dt;
    it.vy = Math.min(it.vy + GRAV * dt, MAXFALL);
    moveBody(it, lv, dt);
    if (it.vx === 0 && it.kind !== 'star') it.vx = 85;
    if (it.x < 0) it.vx = Math.abs(it.vx);
    if (it.y > lv.pxH + 100) it.gone = true;
    if (!p.dead && overlap(p, it)) {
      it.gone = true;
      if (it.kind === 'mushroom') {
        p.setBig(true); G.score += 1000;
        AudioSys.play('power', 1, 0.8);
        G.flash = 0.5;
      } else {
        p.inv = 8; G.score += 1000;
        AudioSys.play('power', 1.3, 0.8);
      }
      sparkle(it.x + it.w / 2, it.y + it.h / 2, 10, '#ffffff');
    }
  }
  for (let i = lv.items.length - 1; i >= 0; i--) if (lv.items[i].gone) lv.items.splice(i, 1);

  /* coins */
  if (!p.dead) {
    for (const c of lv.coins) {
      if (c.got) continue;
      if (G.power.magnet > 0 && !c.got) {
        const dx = p.cx - c.x, dy = (p.y + p.h / 2) - c.y;
        const d = Math.hypot(dx, dy);
        if (d < 260 && d > 1) { c.x += dx / d * 420 * dt; c.y += dy / d * 420 * dt; }
      }
      if (Math.abs(c.x - p.cx) < (G.power.magnet > 0 ? 58 : 40) && Math.abs(c.y - (p.y + p.h / 2)) < p.h / 2 + 26) {
        c.got = true; G.coins++; G.score += 50; addCharXp(2);
        sparkle(c.x, c.y, 5, '#ffd43b');
        AudioSys.play('coin', rnd(0.97, 1.06), 0.55);
      }
    }
    /* gems */    for (const gm of lv.gems) {
      if (gm.got) continue;
      if (Math.abs(gm.x - p.cx) < 44 && Math.abs(gm.y - (p.y + p.h / 2)) < p.h / 2 + 30) {
        gm.got = true;
        const key = G.levelIndex + ':' + gm.idx;
        if (!G.gemSet[key]) { G.gemSet[key] = 1; G.gems++; }
        G.score += 250; addCharXp(10);
        sparkle(gm.x, gm.y, 12, '#4dabf7');
        AudioSys.play('power', 1.35, 0.6);
      }
    }
    /* treasure door, and the way back out of the coin room */
    if (!p.dead) {
      const c0 = Math.floor((p.x + 6) / TILE), c1 = Math.floor((p.x + p.w - 6) / TILE);
      const r0 = Math.floor((p.y + 6) / TILE), r1 = Math.floor((p.y + p.h - 4) / TILE);
      let seen = '';
      for (let r = r0; r <= r1 && !seen; r++) for (let c = c0; c <= c1; c++) {
        const ch = tileAt(lv, c, r);
        if (ch === 'T' || ch === 'R') { seen = ch; break; }
      }
      /* one visit per level: the room refills on load, so re-entering it would
         be a coin farm */
      if (seen === 'T' && !G.treasure && !lv.treasureUsed) enterTreasure();
      else if (seen === 'R' && G.treasure) leaveTreasure();
    }

    /* the key, then the door it opens */
    for (const kk of lv.keys) {
      if (kk.got) continue;
      if (Math.abs(kk.x - p.cx) < 44 && Math.abs(kk.y - (p.y + p.h / 2)) < p.h / 2 + 30) {
        kk.got = true; G.hasKey = true;
        G.msg = 'خدت المفتاح'; G.msgT = 1.6;
        sparkle(kk.x, kk.y, 12, '#ffd43b');
        AudioSys.play('coin', 0.9, 0.8);
      }
    }
    if (G.hasKey && lv.doors.length) {
      for (const dr of lv.doors) {
        if (lv.grid[dr.r][dr.c] !== 'D') continue;
        const near = Math.abs(p.cx - (dr.c * TILE + 32)) < 74 && Math.abs((p.y + p.h) - (dr.r + 1) * TILE) < TILE * 2.6;
        if (near) {
          lv.grid[dr.r][dr.c] = 'O';
          G.msg = 'الباب اتفتح'; G.msgT = 1.4;
          puff(dr.c * TILE + 32, dr.r * TILE + 32, 10, '#ffd43b', 150, 0.5);
          AudioSys.play('power', 0.95, 0.7);
        }
      }
    }

    /* power pickups */
    for (const pu of lv.pickups) {
      if (pu.got) continue;
      if (Math.abs(pu.x - p.cx) < 46 && Math.abs(pu.y - (p.y + p.h / 2)) < p.h / 2 + 30) {
        pu.got = true;
        G.power[pu.kind] = pu.kind === 'shield' ? 10 : (pu.kind === 'djump' ? 15 : (pu.kind === 'glove' ? 14 : 12));
        if (pu.kind === 'shield') p.inv = Math.max(p.inv, 10);
        G.score += 300;
        G.msg = PICKUP_NAMES[pu.kind] || '';
        G.msgT = 1.6;
        sparkle(pu.x, pu.y, 14, '#7fd0ff');
        AudioSys.play('power', 1.2, 0.85);
      }
    }
    /* gold coins: three per level, a star once all three are found */
    for (const gc of lv.gold) {
      if (gc.got) continue;
      if (Math.abs(gc.x - p.cx) < 44 && Math.abs(gc.y - (p.y + p.h / 2)) < p.h / 2 + 30) {
        gc.got = true; G.gold = (G.gold || 0) + 1; G.score += 500; addCharXp(20);
        sparkle(gc.x, gc.y, 14, '#ffd43b');
        AudioSys.play('coin', 0.78, 0.85);
        if (G.gold >= lv.goldTotal) {
          G.star = true;
          if (!G.endless) save.stars[String(G.levelIndex)] = 1;
          saveGame();
          G.flash = 0.4;
          AudioSys.play('power', 1.25, 0.9);
          sparkle(p.cx, p.y + 20, 24, '#ffe066');
        }
      }
    }
    /* checkpoint */
    if (lv.checkpoint && !lv.checkpoint.on && p.cx > lv.checkpoint.x) {
      lv.checkpoint.on = true;
      G.flash = 0.35;
      AudioSys.play('power', 0.9, 0.5);
      sparkle(lv.checkpoint.x, lv.checkpoint.y - 40, 10, '#ffd43b');
    }
    /* flag */
    if (lv.flag && !p.win) {
      const fx = lv.flag.c * TILE + 18, fy = (lv.flag.r) * TILE;
      if (p.cx > fx && p.y + p.h > fy) {
        p.win = true;
        G.score += 500;
        AudioSys.play('power', 0.85, 0.9);
        sparkle(fx, fy + 20, 18, '#ffd43b');
      }
    }
  }

  /* bumps decay */
  for (const k in lv.bumps) {
    lv.bumps[k] += dt * 6;
    if (lv.bumps[k] > 1) delete lv.bumps[k];
  }

  updateParts(dt);

  /* death / level complete are part of the world step so any loop sees them */
  if (G.state === 'play') {
    if (p.dead && p.deadT > 1.3) {
      G.lives--;
      if (G.lives <= 0) { G.state = 'gameover'; AudioSys.music(false); }
      else { loadLevel(G.levelIndex, true); }
      return;
    }
    if (p.win) {
      p.winT = (p.winT || 0) + dt;
      if (p.winT > 1.1) {
        G.state = 'complete';
        AudioSys.music(false);
        save.best = Math.max(save.best, G.score);
        if (G.endless) {
          /* endless runs keep their own record and never touch the story levels' records */
          G.endless.best = Math.max(G.endless.best || 0, G.endless.n + 1);
        } else {
          save.unlocked = Math.max(save.unlocked, Math.min(LEVELS.length, G.levelIndex + 2));
          const tk = String(G.levelIndex);
          const tsec = Math.round((G.time || 0) * 100) / 100;
          if (save.times[tk] === undefined || tsec < save.times[tk]) save.times[tk] = tsec;
          save.gold[tk] = Math.max(save.gold[tk] || 0, G.gold || 0);
        }
        /* coins go into the bank once per level, not again on every replay */
        addCharXp(G.bossLevel ? 250 : (G.endless ? 35 : 60));
        save.coins = (save.coins || 0) + Math.max(0, (G.coins || 0) - (G.bankedCoins || 0));
        G.bankedCoins = G.coins || 0;
        saveGame();
        return;
      }
    }
  }

  /* camera */
  const look = p.facing * 80;
  const tx = clamp(p.cx + look - VW / 2, 0, Math.max(0, lv.pxW - VW));
  const ty = clamp(p.y + p.h / 2 - VH * 0.58, 0, Math.max(0, lv.pxH - VH));
  const k = 1 - Math.pow(0.0015, dt);
  G.cam.x = lerp(G.cam.x, tx, k);
  G.cam.y = lerp(G.cam.y, ty, k * 0.8);
}

function spawnGhost() {
  /* it comes in from behind, so turning round to fight it is the wrong move */
  const p = G.player, lv = G.level;
  const behind = p.facing > 0 ? -1 : 1;
  G.ghost = {
    x: clamp(p.x + behind * 420, 0, lv.pxW - 60),
    y: p.y - 30,
    w: 54, h: 64, t: 0, fade: 0, gone: false, calm: 0
  };
  G.msg = 'فيه حاجة وراك'; G.msgT = 1.6;
  AudioSys.play('hurt', 0.6, 0.5);
}

function updateGhost(dt) {
  const p = G.player, lv = G.level;
  const still = Math.abs(p.vx) < 16 && p.onGround && !p.climb && !p.dead && !p.win;
  G.idleT = still ? G.idleT + dt : Math.max(0, G.idleT - dt * 3);
  if (G.ghostCool > 0) G.ghostCool = Math.max(0, G.ghostCool - dt);
  const g = G.ghost;
  if (!g) {
    if (G.idleT > 4.5 && G.ghostCool <= 0 && !p.dead && !p.win) spawnGhost();
    return;
  }
  g.t += dt;
  if (!still) g.calm += dt; else g.calm = 0;
  /* keep moving and it loses interest and fades away */
  if (g.calm > 1.6) {
    g.fade += dt * 1.4;
    if (g.fade >= 1) { G.ghost = null; G.idleT = 0; G.ghostCool = 2; return; }
  } else {
    g.fade = Math.max(0, g.fade - dt * 2);
  }
  const tx = p.cx - (g.x + g.w / 2), ty = (p.y + p.h * 0.5) - (g.y + g.h / 2);
  const d = Math.max(1, Math.hypot(tx, ty));
  const sp = 185;
  g.x += tx / d * sp * dt;
  g.y += ty / d * sp * dt * 0.75 + Math.sin(g.t * 3.4) * 12 * dt;
  g.x = clamp(g.x, -40, lv.pxW - 20);
  if (!p.dead && Math.abs((g.x + g.w / 2) - p.cx) < 42 && Math.abs((g.y + g.h / 2) - (p.y + p.h / 2)) < 52) {
    p.hurt();
    puff(g.x + g.w / 2, g.y + g.h / 2, 12, '#dbe9ff', 160, 0.5);
    G.ghost = null;
    G.idleT = 0;
    G.ghostCool = 6;
  }
}

function updateMovers(dt) {
  const lv = G.level;
  for (const m of lv.movers) {
    m.phase += dt * m.speed * Math.PI * 2;
    const off = Math.sin(m.phase) * m.range;
    const nx = m.axis === 'x' ? m.bx + off : m.bx;
    const ny = m.axis === 'y' ? m.by + off : m.by;
    m.dx = nx - m.x; m.dy = ny - m.y;
    m.x = nx; m.y = ny;
  }
}

function rideMovers(p) {
  /* the platform carries whoever stands on it, up as well as along */
  const lv = G.level;
  for (const m of lv.movers) {
    const feet = p.y + p.h;
    const over = p.x + p.w > m.x + 2 && p.x < m.x + m.w - 2;
    if (!over) continue;
    if (feet >= m.y - 4 && feet <= m.y + 20 && p.vy >= -1) {
      p.y = m.y - p.h;
      p.vy = 0;
      p.onGround = true;
      p.x += m.dx;
      p.y += m.dy;
      return;
    }
  }
}

function updateCrumble(dt) {
  /* stand on a crumbling plank and it shakes, drops away, then comes back */
  const lv = G.level, p = G.player;
  const cs = lv.crumble;
  const footC = Math.floor(p.cx / TILE), footR = Math.floor((p.y + p.h + 6) / TILE);
  for (const k in cs) {
    const st = cs[k];
    const cc = +k.split(',')[0], rr = +k.split(',')[1];
    if (st.gone) {
      st.t -= dt;
      if (st.t <= 0) {
        const over = Math.abs(p.cx - (cc * TILE + 32)) < TILE && Math.abs(p.y + p.h - rr * TILE) < TILE * 0.9;
        if (over) st.t = 0.25;
        else { lv.grid[rr][cc] = 'C'; delete cs[k]; }
      }
    } else {
      const on = p.onGround && footC === cc && footR === rr;
      st.t = on ? st.t + dt : Math.max(0, st.t - dt * 2);
      if (st.t > 0.42) {
        lv.grid[rr][cc] = ' ';
        st.gone = true; st.t = 3.2;
        puff(cc * TILE + 32, rr * TILE + 32, 8, '#c98f4e', 170, 0.5);
        AudioSys.play('tap', 0.55, 0.7);
      }
    }
  }
}

/* ---------------- the queen: a fight with windows, not a wall of hit points ----------------
   She hovers, telegraphs, then dives at you. The dive leaves her stuck on the floor for a
   moment, and that moment is the only time she can be hurt. So the fight is: read the
   pattern, dodge the dive and the ground waves, punish the window. Phase two adds stingers
   and shortens the window, phase three shortens it again and calls mice.                  */
function bossHoverTime(phase) { return phase === 1 ? 1.9 : (phase === 2 ? 1.5 : 1.15); }
function bossStuckTime(phase) { return phase === 1 ? 2.6 : (phase === 2 ? 2.1 : 1.6); }

function spawnBoss(lv) {
  G.boss = {
    x: lv.pxW - 9 * TILE, y: lv.floorRow * TILE - 252,
    w: 196, h: 148, hp: (G.bossHp === undefined ? 9 : G.bossHp), maxHp: 9,
    phase: (G.bossHp !== undefined && G.bossHp <= 3) ? 3 : ((G.bossHp !== undefined && G.bossHp <= 6) ? 2 : 1),
    state: 'hover', t: 0, hoverDur: bossHoverTime(1), stuckDur: bossStuckTime(1),
    invT: 0, dead: false, deadT: 0, wing: 0, shotThisHover: false
  };
  lv.waves = [];
  return G.boss;
}

function updateBoss(dt, lv, p) {
  const b = G.boss;
  if (!b) return;
  const floorY = lv.floorRow * TILE;
  b.wing += dt;
  if (b.dead) {
    b.deadT += dt;
    if (b.deadT > 1.2 && !p.win) {
      p.win = true;
      G.score += 3000;
      G.flash = 0.5;
      AudioSys.play('power', 0.8, 1);
    }
    return;
  }
  b.t += dt;
  if (b.invT > 0) b.invT -= dt;
  const spd = b.phase === 3 ? 1.5 : (b.phase === 2 ? 1.22 : 1);

  if (b.state === 'hover') {
    const tx = clamp(p.cx - b.w / 2, TILE, lv.pxW - b.w - TILE);
    b.x += (tx - b.x) * Math.min(1, dt * 1.5);
    b.y = floorY - 252 + Math.sin(b.t * 2.2) * 18;
    if (b.phase >= 2 && !b.shotThisHover && b.t > 0.4) {
      b.shotThisHover = true;
      for (let k = -1; k <= 1; k++) lv.shots.push({ x: b.x + b.w / 2, y: b.y + b.h * 0.85, vx: k * 175, vy: 330, t: 0 });
      AudioSys.play('boom', 1.35, 0.4);
    }
    if (b.t > b.hoverDur) {
      b.state = 'dive'; b.t = 0; b.diveT = 0;
      b.diveFrom = { x: b.x, y: b.y };
      b.diveTo = { x: clamp(p.cx - b.w / 2, TILE, lv.pxW - b.w - TILE), y: floorY - b.h };
      b.shotThisHover = false;
    }
  } else if (b.state === 'dive') {
    b.diveT += dt * spd;
    const k = Math.min(1, b.diveT / 0.75);
    b.x = b.diveFrom.x + (b.diveTo.x - b.diveFrom.x) * k;
    b.y = b.diveFrom.y + (b.diveTo.y - b.diveFrom.y) * k * k;
    if (k >= 1) {
      b.state = 'stuck'; b.t = 0; b.stuckDur = bossStuckTime(b.phase);
      b.y = floorY - b.h;
      G.shake = 10;
      AudioSys.play('boom', 0.9, 0.8);
      puff(b.x + b.w / 2, floorY, 14, '#e8d9ff', 220, 0.5);
      /* one shockwave, thrown at whichever side you are standing on */
      const toward = p.cx < b.x + b.w / 2 ? -1 : 1;
      lv.waves.push({ x: toward < 0 ? b.x + 10 : b.x + b.w - 10, dir: toward, t: 0 });
    }
  } else if (b.state === 'stuck') {
    b.y = floorY - b.h;
    if (b.t > b.stuckDur) {
      b.state = 'hover'; b.t = 0;
      b.hoverDur = bossHoverTime(b.phase);
      if (b.phase === 3 && Math.random() < 0.5) lv.enemies.push(new Enemy('mouse', Math.floor(b.x / TILE), lv.floorRow - 1));
    }
  }

  /* the ground waves roll out from the landing */
  for (let i = lv.waves.length - 1; i >= 0; i--) {
    const wv = lv.waves[i];
    wv.t += dt;
    wv.x += wv.dir * 380 * dt;
    if (wv.t > 1.05 || wv.x < -40 || wv.x > lv.pxW + 40) { lv.waves.splice(i, 1); continue; }
    if (!p.dead && !p.win && wv.t > 0.42 && Math.abs(wv.x - p.cx) < 30 && p.y + p.h > floorY - 52) { G.lastHurt = 'wave'; p.hurt(); }
  }

  /* contact: only a stomp during the stuck window counts, everything else hurts you */
  if (!p.dead && !p.win && overlap(p, b)) {
    /* while she is down, running into her IS the hit: one per window, and you bounce off */
    if (b.state === 'stuck' && b.invT <= 0) {
      b.hp -= 1; b.invT = 0.6; G.bossHp = b.hp;
      G.shake = 9; G.score += 400;
      AudioSys.play('tap', 0.6, 1);
      puff(p.cx, b.y + 12, 14, '#ffd43b', 190, 0.45);
      p.vy = -760; p.squash = 0.85;
      p.vx = (p.cx < b.x + b.w / 2 ? -300 : 300);
      b.state = 'hover'; b.t = 0;
      b.hoverDur = bossHoverTime(b.phase);
      if (b.hp <= 6 && b.phase === 1) { b.phase = 2; G.flash = 0.45; AudioSys.play('power', 1.1, 0.9); G.msg = 'الملكة اتغضبت'; G.msgT = 1.8; }
      if (b.hp <= 3 && b.phase === 2) { b.phase = 3; G.flash = 0.45; AudioSys.play('power', 1.25, 0.9); G.msg = 'آخر جولة'; G.msgT = 1.8; }
      if (b.hp <= 0) { b.dead = true; b.deadT = 0; G.shake = 14; AudioSys.play('boom', 0.7, 1); }
    } else if (b.state === 'stuck') {
      p.vx = (p.cx < b.x + b.w / 2 ? -260 : 260);
    } else {
      G.lastHurt = 'boss:' + b.state;
      p.hurt();
    }
  }
}

function overlap(a, b) {
  return a.x < b.x + b.w && a.x + a.w > b.x && a.y < b.y + b.h && a.y + a.h > b.y;
}

function loadLevel(i, keepStats) {
  G.reloads = (G.reloads || 0) + 1;
  G.levelIndex = i;
  const def = G.bossLevel ? buildBossArena() : (G.endless ? endlessLevel(G.endless.n) : LEVELS[i]);
  G.level = buildLevel(def);
  const sp = G.respawnPoint && G.respawnPoint.level === i ? G.respawnPoint : null;
  const sc = sp ? sp.c : def.start.c, sr = sp ? sp.r : def.start.r;
  G.player = new Player(sc, sr);
  G.player.hitBlock = handleBlock;
  parts.length = 0;
  G.cam.x = clamp(G.player.cx - VW / 2, 0, Math.max(0, G.level.pxW - VW));
  G.cam.y = clamp(G.player.y - VH * 0.5, 0, Math.max(0, G.level.pxH - VH));
  G.time = 0; G.gold = 0; G.star = (G.endless || G.bossLevel) ? false : !!save.stars[String(i)];
  G.idleT = 0; G.ghost = null; G.ghostCool = 0;
  G.boss = null;
  if (G.bossLevel) spawnBoss(G.level);
  G.power = { speed: 0, shield: 0, djump: 0, magnet: 0, glove: 0 };
  G.hasKey = false;
  const ch = charById(save.char);
  const mul = charMul(save.char);
  G.charPerk = ch.perkId;
  G.charSpd = mul.spd;
  G.charJmp = mul.jmp;
  G.charShield = mul.shield;
  setHeroColor(ch.color);
  if (ch.perkId === 'shield') G.player.inv = 8 + mul.shield;
  AudioSys.setTrack(G.endless ? (G.endless.n % 6) : Math.floor(i / 3));
  G.msg = G.bossLevel ? '' : (G.endless ? ('لا نهائي ' + (G.endless.n + 1)) : ('المرحلة ' + (i + 1) + ': ' + def.name));
  G.msgT = 2.6;
  if (!keepStats) { G.gems = 0; }
}
