'use strict';
/* Rendering: background, tiles, entities, hero, particles, HUD */

function roundRect(c, x, y, w, h, r) {
  c.beginPath();
  c.moveTo(x + r, y);
  c.arcTo(x + w, y, x + w, y + h, r);
  c.arcTo(x + w, y + h, x, y + h, r);
  c.arcTo(x, y + h, x, y, r);
  c.arcTo(x, y, x + w, y, r);
  c.closePath();
}

function drawText(str, x, y, size, color, align, weight) {
  ctx.font = (weight || 900) + ' ' + size + 'px Cairo, Almarai, sans-serif';
  ctx.textAlign = align || 'center';
  ctx.textBaseline = 'middle';
  ctx.fillStyle = 'rgba(6,10,24,0.55)';
  ctx.fillText(str, x + 2, y + 3);
  ctx.fillStyle = color || '#ffffff';
  ctx.fillText(str, x, y);
}

function groundish(ch) { return ch === '#' || ch === '=' || ch === 'I'; }

function sliceName(lv, c, r) {
  const up = groundish(tileAt(lv, c, r - 1)), dn = groundish(tileAt(lv, c, r + 1));
  const lf = groundish(tileAt(lv, c - 1, r)), rt = groundish(tileAt(lv, c + 1, r));
  const row = !up ? 'top' : (!dn ? 'bottom' : 'center');
  const col = !lf ? 'left' : (!rt ? 'right' : 'center');
  if (row === 'center' && col === 'center') return '_center';
  if (row === 'center') return '_' + col;
  /* the pack ships no _top_center / _bottom_center block: fall back to the plain variant */
  if (col === 'center') return '_' + row;
  return '_' + row + '_' + col;
}

const BGTINT = {
  trees: 'rgba(120,190,255,0.14)',
  hills: 'rgba(120,190,255,0.12)',
  desert: 'rgba(255,190,110,0.16)',
  mushrooms: 'rgba(130,185,255,0.14)',
  dirt: 'rgba(34,26,64,0.62)',
  purple: 'rgba(96,70,190,0.34)'
};


/* ---------- procedural backdrops (no new art) ---------- */
function hash01(i) { const x = Math.sin(i * 127.1 + 311.7) * 43758.5453; return x - Math.floor(x); }

function swampTrees(cam, par, base, spacing, col, seed) {
  const off = -((cam.x * par) % spacing);
  const idx0 = Math.floor(cam.x * par / spacing);
  ctx.fillStyle = col;
  for (let i = -1; i < VW / spacing + 2; i++) {
    const idx = i + idx0;
    const r1 = hash01(idx * 3.7 + seed), r2 = hash01(idx * 1.9 + seed * 2.1);
    const x = off + i * spacing + r1 * spacing * 0.5;
    const h = base * (0.7 + r2 * 0.7);
    const by = base > 0 ? (G_SWAMP_WATER_Y) : 0;
    ctx.fillRect(x - 7, by - h, 14, h);
    ctx.beginPath();
    ctx.ellipse(x, by - h, 52 + r1 * 34, 36 + r2 * 24, 0, 0, 6.3);
    ctx.ellipse(x - 46, by - h + 30, 38, 28, 0, 0, 6.3);
    ctx.ellipse(x + 48, by - h + 22, 40, 26, 0, 0, 6.3);
    ctx.fill();
  }
}

let G_SWAMP_WATER_Y = 540;

function drawSwampBG(cam, gy) {
  const wy = Math.min(VH - 40, Math.max(240, gy + 20));
  G_SWAMP_WATER_Y = wy;
  const g = ctx.createLinearGradient(0, 0, 0, VH);
  g.addColorStop(0, '#0b1d19');
  g.addColorStop(0.34, '#193a2f');
  g.addColorStop(0.62, '#2b5443');
  g.addColorStop(1, '#10251d');
  ctx.fillStyle = g; ctx.fillRect(0, 0, VW, VH);
  /* far mist */
  const mg = ctx.createLinearGradient(0, wy - 260, 0, wy - 10);
  mg.addColorStop(0, 'rgba(196,228,208,0)');
  mg.addColorStop(0.55, 'rgba(196,228,208,0.20)');
  mg.addColorStop(1, 'rgba(196,228,208,0)');
  ctx.fillStyle = mg; ctx.fillRect(0, wy - 260, VW, 250);
  /* two depth layers of trees */
  swampTrees(cam, 0.10, 250, 300, 'rgba(19,46,37,0.85)', 1);
  swampTrees(cam, 0.24, 175, 220, 'rgba(11,30,24,0.92)', 2);
  /* murky water */
  const wg = ctx.createLinearGradient(0, wy, 0, VH);
  wg.addColorStop(0, 'rgba(38,86,68,0.95)');
  wg.addColorStop(1, 'rgba(14,38,30,0.98)');
  ctx.fillStyle = wg; ctx.fillRect(0, wy, VW, VH - wy);
  ctx.strokeStyle = 'rgba(170,215,190,0.16)';
  ctx.lineWidth = 3;
  for (let i = 0; i < 8; i++) {
    const y = wy + 14 + i * 18;
    const off = ((cam.x * 0.4 + i * 70) % 260);
    ctx.beginPath();
    for (let x = -off; x < VW + 260; x += 260) { ctx.moveTo(x, y); ctx.lineTo(x + 130, y); }
    ctx.stroke();
  }
  /* reeds in front of the water */
  const sp = 88, off = -((cam.x * 0.5) % sp), idx0 = Math.floor(cam.x * 0.5 / sp);
  ctx.strokeStyle = 'rgba(9,26,20,0.95)'; ctx.lineWidth = 5;
  for (let i = -1; i < VW / sp + 2; i++) {
    const rr = hash01((i + idx0) * 9.1);
    const x = off + i * sp + rr * 44;
    const h = 80 + rr * 120;
    ctx.beginPath();
    ctx.moveTo(x, wy + 26);
    ctx.quadraticCurveTo(x + 8, wy + 26 - h * 0.6, x + 20, wy + 26 - h);
    ctx.stroke();
  }
}

function drawCastleBG(cam, gy) {
  const g = ctx.createLinearGradient(0, 0, 0, VH);
  g.addColorStop(0, '#151726');
  g.addColorStop(0.6, '#232741');
  g.addColorStop(1, '#171a2c');
  ctx.fillStyle = g; ctx.fillRect(0, 0, VW, VH);
  /* stone courses */
  const par = 0.16, sp = 168, off = -((cam.x * par) % sp), idx0 = Math.floor(cam.x * par / sp);
  ctx.strokeStyle = 'rgba(255,255,255,0.05)';
  ctx.lineWidth = 2;
  for (let row = 0; row < 9; row++) {
    const y = row * 82;
    ctx.beginPath(); ctx.moveTo(0, y); ctx.lineTo(VW, y); ctx.stroke();
    for (let i = -1; i < VW / sp + 2; i++) {
      const x = off + i * sp + (row % 2 ? sp / 2 : 0);
      ctx.beginPath(); ctx.moveTo(x, y); ctx.lineTo(x, y + 82); ctx.stroke();
    }
  }
  /* arches with a lit window */
  const ap = 300, aoff = -((cam.x * 0.28) % ap), aidx = Math.floor(cam.x * 0.28 / ap);
  for (let i = -1; i < VW / ap + 2; i++) {
    const x = aoff + i * ap + 60;
    const top = 120, w = 130, h = 300;
    ctx.fillStyle = 'rgba(8,10,18,0.75)';
    ctx.beginPath();
    ctx.moveTo(x, top + h);
    ctx.lineTo(x, top + w / 2);
    ctx.arc(x + w / 2, top + w / 2, w / 2, Math.PI, 0);
    ctx.lineTo(x + w, top + h);
    ctx.closePath(); ctx.fill();
    const lit = hash01((i + aidx) * 4.3) > 0.45;
    if (lit) {
      const cx = x + w / 2, cy = top + h - 90;
      const gr = ctx.createRadialGradient(cx, cy, 4, cx, cy, 110);
      gr.addColorStop(0, 'rgba(255,196,110,0.30)');
      gr.addColorStop(1, 'rgba(255,196,110,0)');
      ctx.fillStyle = gr; ctx.fillRect(cx - 110, cy - 110, 220, 220);
      ctx.fillStyle = 'rgba(255,208,130,0.85)';
      ctx.fillRect(cx - 16, cy - 26, 32, 52);
    }
  }
}

function drawCaveWall(cam, gy) {
  const img = IMG.bg_solid_dirt;
  if (img) ctx.drawImage(img, 0, 0, VW, VH);
  /* deep tint so the wall reads as rock, not as daylight dirt */
  ctx.fillStyle = 'rgba(28,22,56,0.74)';
  ctx.fillRect(0, 0, VW, VH);
  /* mid distance rock shelf */
  const mp = 260, moff = -((cam.x * 0.18) % mp), midx = Math.floor(cam.x * 0.18 / mp);
  ctx.fillStyle = 'rgba(24,20,46,0.55)';
  for (let i = -1; i < VW / mp + 2; i++) {
    const rr = hash01((i + midx) * 3.1);
    const x = moff + i * mp + rr * 120;
    const w = 120 + rr * 150, h = 60 + rr * 90;
    ctx.beginPath(); ctx.ellipse(x, gy - 40, w, h, 0, 0, 6.3); ctx.fill();
  }
  /* stalactites from the ceiling */
  const sp = 150, off = -((cam.x * 0.22) % sp), idx0 = Math.floor(cam.x * 0.22 / sp);
  ctx.fillStyle = 'rgba(12,10,26,0.85)';
  for (let i = -1; i < VW / sp + 2; i++) {
    const rr = hash01((i + idx0) * 5.7);
    const x = off + i * sp + rr * 60;
    const h = 60 + rr * 150, w = 26 + rr * 30;
    ctx.beginPath();
    ctx.moveTo(x - w, 0); ctx.lineTo(x + w, 0); ctx.lineTo(x, h); ctx.closePath(); ctx.fill();
  }
  /* boulders sitting on the floor line */
  const bp = 210, boff = -((cam.x * 0.34) % bp), bidx = Math.floor(cam.x * 0.34 / bp);
  ctx.fillStyle = 'rgba(20,18,38,0.9)';
  for (let i = -1; i < VW / bp + 2; i++) {
    const rr = hash01((i + bidx) * 8.3);
    const x = boff + i * bp + rr * 90;
    const w = 70 + rr * 90, h = 34 + rr * 46;
    ctx.beginPath(); ctx.ellipse(x, gy + 8, w, h, 0, Math.PI, 0); ctx.fill();
  }
}

function drawBackground(lv, cam) {
  const gy = (lv.floorRow || 12) * TILE - cam.y;
  const H = clamp(gy + 90, 320, 900);
  if (lv.bg === 'swamp') { drawSwampBG(cam, gy); return; }
  if (lv.bg === 'castle') { drawCastleBG(cam, gy); return; }
  if (lv.bg === 'dirt') { drawCaveWall(cam, gy); return; }
  const img = IMG['bg_' + lv.bg] || IMG.bg_trees;
  ctx.fillStyle = '#ffffff';
  ctx.fillRect(0, 0, VW, VH);
  const yTop = -cam.y * 0.14;
  /* a slower, dimmer copy of the same art behind the main layer: depth without new files */
  if (img) {
    const big = H * 1.45;
    const off2 = -((cam.x * 0.14) % big);
    ctx.globalAlpha = 0.26;
    for (let x = off2 - big; x < VW + big; x += big) ctx.drawImage(img, x, yTop - 40, big, big);
    ctx.globalAlpha = 1;
  }
  if (img) {
    const off = -((cam.x * 0.34) % H);
    for (let x = off - H; x < VW + H; x += H) ctx.drawImage(img, x, yTop, H, H);
  }
  const cl = IMG.bg_clouds;
  if (cl && (lv.dark || 0) < 0.25) {
    const h = 300, w = 300;
    const off = -((cam.x * 0.10) % w);
    ctx.globalAlpha = 0.55;
    for (let x = off - w; x < VW + w; x += w) ctx.drawImage(cl, x, yTop - 40, w, h);
    ctx.globalAlpha = 1;
  }
  /* aerial perspective: push the far scenery back (much less of it in dark caves) */
  const dk = lv.dark || 0;
  const wash = Math.max(0.04, 0.20 - dk * 0.42);
  ctx.fillStyle = 'rgba(255,255,255,' + wash.toFixed(3) + ')';
  ctx.fillRect(0, 0, VW, VH);
  const t = BGTINT[lv.bg];
  if (t) { ctx.fillStyle = t; ctx.fillRect(0, 0, VW, VH); }
  if (dk > 0.25) {
    ctx.fillStyle = 'rgba(16,24,58,' + (0.30 + dk * 0.35).toFixed(3) + ')';
    ctx.fillRect(0, 0, VW, VH);
  }
  const sg = ctx.createLinearGradient(0, 0, 0, VH * 0.55);
  sg.addColorStop(0, 'rgba(255,255,255,0.35)');
  sg.addColorStop(1, 'rgba(255,255,255,0)');
  ctx.fillStyle = sg;
  ctx.fillRect(0, 0, VW, VH * 0.55);
  /* the shared hills backdrop takes the level's own weather: dry for sand, slate for stone, cold for snow */
  if (lv.bg === 'hills') {
    const ht = { sand: 'rgba(214,160,86,0.42)', stone: 'rgba(70,84,108,0.42)', snow: 'rgba(188,218,246,0.44)' }[lv.theme];
    if (ht) { ctx.fillStyle = ht; ctx.fillRect(0, 0, VW, VH); }
  }
}

function drawDecor(lv, cam) {
  for (const d of lv.decor) {
    const x = d.c * TILE - cam.x, y = d.r * TILE - cam.y;
    if (x < -160 || x > VW + 160) continue;
    let key = d.t;
    if (d.t === 'torch') {
      key = (Math.floor(G.t * 6) % 2) ? 'torch_on_b' : 'torch_on_a';
      const gr = ctx.createRadialGradient(x + 32, y + 32, 4, x + 32, y + 32, 150);
      gr.addColorStop(0, 'rgba(255,190,90,0.30)');
      gr.addColorStop(1, 'rgba(255,190,90,0)');
      ctx.fillStyle = gr;
      ctx.fillRect(x - 118, y - 118, 300, 300);
    }
    if (IMG[key]) ctx.drawImage(IMG[key], x, y, TILE, TILE);
  }
}

/* warm stone for castle floors: tint each ground sprite once, source-atop so the
   wavy top edge keeps its transparency */
const WARM_GROUND = {};
function warmGround(img, isTop) {
  if (!img) return img;
  const k = (img.src || '') + (isTop ? '#t' : '#b');
  if (WARM_GROUND[k]) return WARM_GROUND[k];
  const cv = document.createElement('canvas');
  cv.width = img.width; cv.height = img.height;
  const c2 = cv.getContext('2d');
  c2.drawImage(img, 0, 0);
  c2.globalCompositeOperation = 'source-atop';
  c2.fillStyle = 'rgba(152,110,62,0.46)';
  c2.fillRect(0, 0, cv.width, cv.height);
  /* the pack's purple tileset has a magenta cap on the top edge: warm that band too,
     so the floor reads as stone instead of neon trim */
  if (isTop) {
    c2.fillStyle = 'rgba(122,86,50,0.62)';
    c2.fillRect(0, 0, cv.width, 15);
  }
  WARM_GROUND[k] = cv;
  return cv;
}

function drawTiles(lv, cam) {
  const c0 = Math.max(0, Math.floor(cam.x / TILE) - 1);
  const c1 = Math.min(lv.cols - 1, Math.floor((cam.x + VW) / TILE) + 1);
  const r0 = Math.max(0, Math.floor(cam.y / TILE) - 1);
  const r1 = Math.min(lv.rows - 1, Math.floor((cam.y + VH) / TILE) + 1);
  for (let pass = 0; pass < 2; pass++) {
  for (let r = r0; r <= r1; r++) {
    for (let c = c0; c <= c1; c++) {
      const ch = lv.grid[r][c];
      if (ch === ' ') continue;
      /* water and lava go in the second pass: the neighbouring ground tile's dark
         outline would otherwise cut a thin dark line across the water */
      const fluid = (ch === '~' || ch === '^');
      if ((pass === 1) !== fluid) continue;
      let x = c * TILE - cam.x, y = r * TILE - cam.y;
      const b = lv.bumps[c + ',' + r];
      if (b) y -= Math.sin(b * Math.PI) * 10;
      let img = null, scale = 1;
      if (ch === '#' || ch === 'I') {
        const variant = sliceName(lv, c, r);
        /* castle floors use the stone masonry tileset, warmed: the purple set's
           magenta cap read as ice, not castle stone */
        const set = (lv.bg === 'castle') ? 'stone' : lv.theme;
        img = IMG['t_' + set + variant];
        if (lv.bg === 'castle') img = warmGround(img, false);
      }
      else if (ch === '=') img = IMG.block_plank;
      else if (ch === 'C') {
        img = IMG.block_plank;
        const stc = lv.crumble[c + ',' + r];
        if (stc && stc.t > 0) x += Math.sin(G.t * 62) * Math.min(4, stc.t * 12);
      }
      else if (ch === 'B') img = IMG.bricks || IMG.brick;
      else if (ch === '?') img = (Math.floor(G.t * 3) % 2) ? IMG.block_coin_active : IMG.block_coin;
      else if (ch === '!') img = (Math.floor(G.t * 3) % 2) ? IMG.block_exclamation_active : IMG.block_exclamation;
      else if (ch === 'u') img = IMG.block_empty;
      else if (ch === 'M') img = [IMG.block_blue, IMG.block_red, IMG.block_green, IMG.block_yellow][(c * 7 + r * 13) % 4];
      else if (ch === 'L') {
        const up = tileAt(lv, c, r - 1) === 'L', dn = tileAt(lv, c, r + 1) === 'L';
        img = !up ? IMG.ladder_top : (!dn ? IMG.ladder_bot : IMG.ladder_mid);
      }
      else if (ch === 'S') img = IMG.spikes;
      else if (ch === 'J') img = IMG.spring;
      else if (ch === 'T' || ch === 'R') {
        /* treasure door: gold frame, a coin on the head, and a warm glow, so it
           can never be confused with the brown key door */
        if (tileAt(lv, c, r + 1) === ch) {
          const gt = ctx.createLinearGradient(x, y, x + TILE, y);
          gt.addColorStop(0, '#7a5c16'); gt.addColorStop(0.45, '#e8c65a'); gt.addColorStop(1, '#6d5114');
          ctx.fillStyle = gt; ctx.fillRect(x, y, TILE, TILE);
          ctx.fillStyle = 'rgba(40,28,4,0.35)';
          ctx.fillRect(x, y, 5, TILE); ctx.fillRect(x + TILE - 5, y, 5, TILE);
          continue;
        }
        const ga = ctx.createRadialGradient(x + 32, y + 30, 4, x + 32, y + 30, 66);
        ga.addColorStop(0, 'rgba(255,214,80,0.6)');
        ga.addColorStop(1, 'rgba(255,214,80,0)');
        ctx.fillStyle = ga; ctx.fillRect(x - 20, y - 20, TILE + 40, TILE + 40);
        ctx.fillStyle = '#3a2c0c';
        roundRect(ctx, x + 5, y + 3, TILE - 10, TILE - 5, 10); ctx.fill();
        ctx.strokeStyle = '#ffd34d'; ctx.lineWidth = 4; ctx.stroke();
        ctx.drawImage(IMG.coin, x + 15, y + 13, 34, 34);
        continue;
      }
      else if (ch === 'D' || ch === 'O') {
        /* one door, not four: the arched piece with the handle goes at the bottom
           and the rest of the gate is a plain panel */
        if (tileAt(lv, c, r + 1) === ch) {
          const gd = ctx.createLinearGradient(x, y, x + TILE, y);
          gd.addColorStop(0, '#7d5230'); gd.addColorStop(0.45, '#a9703f'); gd.addColorStop(1, '#6b4526');
          ctx.fillStyle = gd; ctx.fillRect(x, y, TILE, TILE);
          ctx.fillStyle = 'rgba(20,10,4,0.35)';
          ctx.fillRect(x, y, 6, TILE); ctx.fillRect(x + TILE - 6, y, 6, TILE);
          continue;
        }
        img = (ch === 'O') ? IMG.door_open : IMG.door_closed;
      }
      let srcY = 0;
      if (ch === '~') { const top = tileAt(lv, c, r - 1) !== '~'; img = top ? IMG.water_top : IMG.water; if (top) srcY = 8; }
      else if (ch === '^') { const top = tileAt(lv, c, r - 1) !== '^'; img = top ? IMG.lava_top : IMG.lava; if (top) srcY = 8; }
      if (img) {
        if (srcY) ctx.drawImage(img, 0, srcY, 64, 64 - srcY, x, y, TILE * scale, TILE * scale);
        else ctx.drawImage(img, x, y, TILE * scale, TILE * scale);
        if (ch === 'I') {
          /* frozen floor: a pale blue sheet with a couple of shine marks */
          ctx.fillStyle = 'rgba(150,225,255,0.55)';
          ctx.fillRect(x, y, TILE, TILE);
          ctx.strokeStyle = 'rgba(255,255,255,0.8)'; ctx.lineWidth = 2;
          ctx.beginPath();
          ctx.moveTo(x + 10, y + 14); ctx.lineTo(x + 24, y + 30);
          ctx.moveTo(x + 34, y + 8); ctx.lineTo(x + 50, y + 24);
          ctx.stroke();
        }
        if (ch === 'C') {
          ctx.strokeStyle = 'rgba(48,24,8,0.8)'; ctx.lineWidth = 3;
          ctx.beginPath();
          ctx.moveTo(x + 12, y + 4); ctx.lineTo(x + 26, y + 30); ctx.lineTo(x + 18, y + 60);
          ctx.moveTo(x + 42, y + 6); ctx.lineTo(x + 36, y + 34);
          ctx.stroke();
        }
        if (lv.bg === 'swamp' && (ch === '~' || ch === '#')) {
          ctx.fillStyle = ch === '~' ? 'rgba(26,84,58,0.55)' : 'rgba(22,44,32,0.42)';
          ctx.fillRect(x, y, TILE * scale, TILE * scale);
        }
      }
    }
  }
  }
}

function drawCoinSprite(x, y, size, t, img) {
  const s = Math.abs(Math.cos(t * 3.2));
  ctx.save();
  ctx.translate(x, y);
  ctx.scale(0.25 + s * 0.75, 1);
  ctx.drawImage(img, -size / 2, -size / 2, size, size);
  ctx.restore();
}

function drawCannon(cx, cy, dir, t) {
  ctx.save();
  ctx.translate(cx, cy);
  ctx.scale(1.3, 1.3);   /* keep the base on the floor and make the turret read at a glance */
  const g0 = ctx.createLinearGradient(0, -26, 0, 0);
  g0.addColorStop(0, '#6b6f7c'); g0.addColorStop(1, '#3a3e49');
  ctx.fillStyle = g0;
  roundRect(ctx, -30, -26, 60, 26, 6); ctx.fill();
  ctx.save();
  ctx.rotate(dir < 0 ? -0.26 : 0.26);
  const g1 = ctx.createLinearGradient(0, -36, 0, 2);
  g1.addColorStop(0, '#8d93a3'); g1.addColorStop(0.45, '#4d5262'); g1.addColorStop(1, '#23262f');
  ctx.fillStyle = g1;
  roundRect(ctx, dir < 0 ? -48 : -4, -36, 52, 22, 10); ctx.fill();
  ctx.strokeStyle = 'rgba(255,255,255,0.25)'; ctx.lineWidth = 2; ctx.stroke();
  ctx.fillStyle = '#15171d';
  ctx.beginPath(); ctx.ellipse(dir < 0 ? -46 : 46, -25, 6, 11, 0, 0, Math.PI * 2); ctx.fill();
  ctx.restore();
  const hot = 0.35 + Math.sin(t * 6) * 0.3;
  ctx.fillStyle = 'rgba(255,150,60,' + hot.toFixed(2) + ')';
  ctx.beginPath(); ctx.arc(dir < 0 ? -44 : 44, -22, 5, 0, Math.PI * 2); ctx.fill();
  ctx.restore();
}

function drawGhost(g, cam) {
  const gx = g.x - cam.x + g.w / 2, gy = g.y - cam.y + Math.sin(g.t * 2.6) * 4;
  ctx.save();
  ctx.globalAlpha = 0.9 - g.fade * 0.8;
  const gl = ctx.createRadialGradient(gx, gy, 6, gx, gy, 70);
  gl.addColorStop(0, 'rgba(200,225,255,0.5)');
  gl.addColorStop(1, 'rgba(200,225,255,0)');
  ctx.fillStyle = gl;
  ctx.beginPath(); ctx.arc(gx, gy, 70, 0, Math.PI * 2); ctx.fill();
  /* body: a hood with a wavy hem */
  ctx.fillStyle = 'rgba(236,245,255,0.92)';
  ctx.beginPath();
  ctx.arc(gx, gy - 6, 26, Math.PI, 0);
  ctx.lineTo(gx + 26, gy + 22);
  for (let i = 0; i < 3; i++) {
    ctx.quadraticCurveTo(gx + 26 - (i * 17) - 8, gy + 34, gx + 26 - (i + 1) * 17, gy + 22);
  }
  ctx.lineTo(gx - 26, gy + 22);
  ctx.closePath();
  ctx.fill();
  /* eyes */
  ctx.fillStyle = 'rgba(30,40,70,0.85)';
  ctx.beginPath(); ctx.ellipse(gx - 9, gy - 8, 4.6, 6.4, 0, 0, Math.PI * 2); ctx.fill();
  ctx.beginPath(); ctx.ellipse(gx + 9, gy - 8, 4.6, 6.4, 0, 0, Math.PI * 2); ctx.fill();
  ctx.restore();
}

function drawEntities(lv, cam) {
  /* moving platforms: a riveted steel deck, so nobody confuses it with the
     wooden crumbling planks */
  for (const m of lv.movers) {
    const mx = m.x - cam.x, my = m.y - cam.y;
    if (mx < -260 || mx > VW + 260) continue;
    const H = 40;
    /* glow underneath: this one is powered */
    const gg = ctx.createLinearGradient(0, my + H, 0, my + H + 26);
    gg.addColorStop(0, 'rgba(110,200,255,0.35)');
    gg.addColorStop(1, 'rgba(110,200,255,0)');
    ctx.fillStyle = gg;
    ctx.fillRect(mx + 6, my + H, m.w - 12, 26);
    /* deck */
    const dg = ctx.createLinearGradient(0, my, 0, my + H);
    dg.addColorStop(0, '#b9c8dd');
    dg.addColorStop(0.35, '#7d8ea8');
    dg.addColorStop(1, '#3b4759');
    ctx.fillStyle = dg;
    roundRect(ctx, mx - 6, my, m.w + 12, H, 8); ctx.fill();
    ctx.strokeStyle = 'rgba(20,26,36,0.85)'; ctx.lineWidth = 3; ctx.stroke();
    /* bright rail on the walking surface */
    ctx.fillStyle = '#e8f4ff';
    roundRect(ctx, mx - 2, my - 3, m.w + 4, 7, 3); ctx.fill();
    /* rivets */
    ctx.fillStyle = '#dfe9f7';
    const n = Math.max(3, Math.round(m.w / 30));
    for (let i = 0; i < n; i++) {
      const rx = mx + 10 + i * ((m.w - 20) / Math.max(1, n - 1));
      ctx.beginPath(); ctx.arc(rx, my + H - 12, 3.2, 0, Math.PI * 2); ctx.fill();
    }
    /* side brackets */
    ctx.fillStyle = '#2a3242';
    roundRect(ctx, mx - 10, my + 4, 10, H - 6, 4); ctx.fill();
    roundRect(ctx, mx + m.w, my + 4, 10, H - 6, 4); ctx.fill();
    /* two status lights */
    const blink = 0.4 + Math.sin(G.t * 5) * 0.35;
    ctx.fillStyle = 'rgba(120,230,255,' + blink.toFixed(2) + ')';
    ctx.beginPath(); ctx.arc(mx + 12, my + 14, 3.6, 0, Math.PI * 2); ctx.fill();
    ctx.beginPath(); ctx.arc(mx + m.w - 12, my + 14, 3.6, 0, Math.PI * 2); ctx.fill();
  }
  if (G.ghost) drawGhost(G.ghost, cam);
  /* cannon balls in the air */
  for (const sh of lv.shots) {
    const sx = sh.x - cam.x, sy = sh.y - cam.y;
    if (sx < -40 || sx > VW + 40) continue;
    const g2 = ctx.createRadialGradient(sx - 2, sy - 2, 1, sx, sy, 12);
    g2.addColorStop(0, '#ffd9a0'); g2.addColorStop(0.5, '#7a5230'); g2.addColorStop(1, '#241a12');
    ctx.fillStyle = g2;
    ctx.beginPath(); ctx.arc(sx, sy, 11, 0, Math.PI * 2); ctx.fill();
  }
  /* coins */
  for (const c of lv.coins) {
    if (c.got) continue;
    const x = c.x - cam.x, y = c.y - cam.y + Math.sin(G.t * 3 + c.t) * 3;
    if (x < -60 || x > VW + 60) continue;
    drawCoinSprite(x, y, 46, G.t + c.t, IMG.coin);
  }
  /* gold coins: three per level, each one lit so it reads as a prize */
  for (const gc of lv.gold) {
    if (gc.got) continue;
    const gx = gc.x - cam.x, gy = gc.y - cam.y + Math.sin(G.t * 2.2 + gc.t) * 5;
    if (gx < -90 || gx > VW + 90) continue;
    const pulse = 0.45 + Math.sin(G.t * 5 + gc.t) * 0.22;
    const gr = ctx.createRadialGradient(gx, gy, 4, gx, gy, 46);
    gr.addColorStop(0, 'rgba(255,214,80,' + pulse.toFixed(2) + ')');
    gr.addColorStop(1, 'rgba(255,214,80,0)');
    ctx.fillStyle = gr;
    ctx.beginPath(); ctx.arc(gx, gy, 46, 0, Math.PI * 2); ctx.fill();
    drawCoinSprite(gx, gy, 78, G.t * 1.7 + gc.t, IMG.coin);
    /* a rotating cross of light so a gold coin never reads as an ordinary one */
    const sp = 0.55 + Math.sin(G.t * 6 + gc.t) * 0.35;
    ctx.save();
    ctx.translate(gx, gy);
    ctx.rotate(G.t * 0.9 + gc.t);
    ctx.strokeStyle = 'rgba(255,246,200,' + sp.toFixed(2) + ')';
    ctx.lineWidth = 3;
    for (let k = 0; k < 4; k++) {
      ctx.beginPath(); ctx.moveTo(0, 22); ctx.lineTo(0, 40); ctx.stroke();
      ctx.rotate(Math.PI / 2);
    }
    ctx.restore();
  }
  /* the key */
  for (const kk of lv.keys) {
    if (kk.got) continue;
    const kx = kk.x - cam.x, ky = kk.y - cam.y + Math.sin(G.t * 2.8 + kk.t) * 5;
    if (kx < -80 || kx > VW + 80) continue;
    const kg = ctx.createRadialGradient(kx, ky, 3, kx, ky, 40);
    kg.addColorStop(0, 'rgba(255,214,80,0.6)');
    kg.addColorStop(1, 'rgba(255,214,80,0)');
    ctx.fillStyle = kg;
    ctx.beginPath(); ctx.arc(kx, ky, 40, 0, Math.PI * 2); ctx.fill();
    ctx.drawImage(IMG.key_green, kx - 26, ky - 26, 52, 52);
  }
  /* power pickups */
  for (const pu of lv.pickups) {
    if (pu.got) continue;
    const ux = pu.x - cam.x, uy = pu.y - cam.y + Math.sin(G.t * 2.6 + pu.t) * 6;
    if (ux < -90 || ux > VW + 90) continue;
    const gl2 = ctx.createRadialGradient(ux, uy, 3, ux, uy, 42);
    gl2.addColorStop(0, PICKUP_GLOW[pu.kind] || 'rgba(255,255,255,0.4)');
    gl2.addColorStop(1, 'rgba(0,0,0,0)');
    ctx.fillStyle = gl2;
    ctx.beginPath(); ctx.arc(ux, uy, 42, 0, Math.PI * 2); ctx.fill();
    const pimg = IMG[PICKUP_IMG[pu.kind]];
    if (pimg) ctx.drawImage(pimg, ux - 26, uy - 26, 52, 52);
  }
  /* gems */
  for (const g of lv.gems) {
    if (g.got) continue;
    const x = g.x - cam.x, y = g.y - cam.y + Math.sin(G.t * 2.4 + g.t) * 6;
    if (x < -60 || x > VW + 60) continue;
    ctx.save();
    ctx.globalAlpha = 0.5 + Math.sin(G.t * 4 + g.t) * 0.2;
    ctx.fillStyle = '#4dabf7';
    ctx.beginPath(); ctx.arc(x, y, 30, 0, 6.3); ctx.fill();
    ctx.restore();
    ctx.drawImage(IMG.gem_blue, x - 24, y - 24, 48, 48);
  }
  /* checkpoint */
  if (lv.checkpoint) {
    const x = lv.checkpoint.x - cam.x, y = lv.checkpoint.y - cam.y;
    const img = lv.checkpoint.on ? IMG.flag_green_a : IMG.flag_red_a;
    if (IMG.flag_off) ctx.drawImage(IMG.flag_off, x - 8, y - TILE * 2, 18, TILE * 2);
    if (img) ctx.drawImage(img, x - 6, y - TILE * 2, TILE, TILE);
  }
  /* goal flag */
  if (lv.flag) {
    const x = lv.flag.c * TILE - cam.x, y = lv.flag.r * TILE - cam.y;
    if (IMG.flag_off) ctx.drawImage(IMG.flag_off, x, y - TILE * 3, 18, TILE * 3);
    const wav = Math.floor(G.t * 6) % 2;
    const fi = wav ? IMG.flag_green_b : IMG.flag_green_a;
    if (fi) ctx.drawImage(fi, x - 6, y - TILE * 3, TILE, TILE);
  }
  /* items */
  for (const it of lv.items) {
    const img = it.kind === 'mushroom' ? IMG.mushroom_red : IMG.star;
    const bob = it.kind === 'star' ? Math.sin(it.t * 6) * 4 : 0;
    if (img) ctx.drawImage(img, it.x - cam.x - 4, it.y - cam.y - 4 + bob, it.w + 8, it.h + 8);
  }
  /* enemies (a carried one is drawn after the player so it stays visible) */
  for (const e of lv.enemies) { if (e.held) continue; drawEnemyOne(e, cam); }
}

function drawEnemyOne(e, cam) {
    const x = e.x - cam.x, y = e.y - cam.y;
    if (x < -120 || x > VW + 120) return;
    let img = null;
    const f = Math.floor(e.t * 7) % 2;
    if (e.kind === 'slime') img = f ? IMG.slime_a : IMG.slime_b;
    else if (e.kind === 'spike') img = f ? IMG.spike_a : IMG.spike_b;
    else if (e.kind === 'bee') img = f ? IMG.bee_a : IMG.bee_b;
    else if (e.kind === 'frog') img = e.onGround ? IMG.frog_idle : IMG.frog_jump;
    else if (e.kind === 'ladybug') img = f ? IMG.ladybug_a : IMG.ladybug_b;
    else if (e.kind === 'mouse') img = f ? IMG.mouse_a : IMG.mouse_b;
    else if (e.kind === 'fly') img = f ? IMG.fly_a : IMG.fly_b;
    else if (e.kind === 'saw') img = f ? IMG.saw_a : IMG.saw_b;
    if (e.kind === 'cannon') { drawCannon(x + e.w / 2, y + e.h, e.dir, e.t); return; }
    if (!img) return;
    /* contact shadow, so nothing floats above the ground */
    if (!e.dead) {
      ctx.fillStyle = 'rgba(0,0,0,0.22)';
      ctx.beginPath();
      ctx.ellipse(x + e.w / 2, y + e.h + 3, e.w * 0.48, 7, 0, 0, Math.PI * 2);
      ctx.fill();
    }
    const size = e.kind === 'saw' ? 66 : (e.kind === 'mouse' ? 66 : (e.kind === 'fly' ? 68 : 74));
    ctx.save();
    ctx.translate(x + e.w / 2, y + e.h);
    if (e.kind === 'bee') ctx.translate(0, -10);
    if (e.kind === 'fly') ctx.translate(0, -6);
    if (e.kind === 'saw') ctx.rotate(e.t * 7 * (e.dir || 1));
    if (e.dead) {
      const k = Math.min(1, e.deadT * 6);
      ctx.globalAlpha = 1 - k * 0.85;
      ctx.scale(1 + k * 0.5, Math.max(0.12, 1 - k));
    } else if (e.dir > 0) {
      ctx.scale(-1, 1);
    }
    ctx.drawImage(img, -size / 2, -size + 6, size, size);
    ctx.restore();
}

const HERO_SCALE = 2.45;
function heroFrame(p) {
  if (p.dead) return IMG.hero_hit;
  /* the cycle is tied to the ground covered, not to the clock: one step every
     44 pixels, so the feet never skate whatever the speed is                */
  if (p.climb) return (Math.floor(Math.abs(p.y) / 34) % 2) ? IMG.hero_climb_a : IMG.hero_climb_b;
  if (!p.onGround) return IMG.hero_jump;
  if (Math.abs(p.vx) > 25) return (Math.floor(Math.abs(p.x) / 44) % 2) ? IMG.hero_walk_a : IMG.hero_walk_b;
  return IMG.hero_idle;
}

/* the small movements that make a still sprite look alive: breathing while
   standing, a bounce while running, a stretch in the air. All of it is a few
   multiplies per frame, no extra art and no extra images.                    */
function heroMotion(p) {
  const m = { bob: 0, rot: 0, sx: 1, sy: 1 };
  if (p.dead) return m;
  if (p.climb) {
    m.bob = (Math.floor(Math.abs(p.y) / 34) % 2) ? -2 : 0;
    return m;
  }
  if (!p.onGround) {
    const k = Math.min(1, Math.abs(p.vy) / 900);
    if (p.vy < 0) { m.sy = 1 + 0.09 * k; } else { m.sy = 1 - 0.07 * k; }
    m.sx = 2 - m.sy;
    m.rot = (p.vx / 420) * 0.06;
    return m;
  }
  if (Math.abs(p.vx) > 25) {
    const w = Math.abs(p.x) / 44;
    m.bob = -Math.abs(Math.sin(w * Math.PI)) * 5;
    m.sy = 1 + Math.abs(Math.sin(w * Math.PI * 2)) * 0.04;
    m.sx = 2 - m.sy;
    m.rot = (p.facing < 0 ? -1 : 1) * 0.035 + Math.sin(w * Math.PI * 2) * 0.022;
    return m;
  }
  /* standing still: breathing, a slow sway and a small bob, so the hero is
     never a frozen picture                                                    */
  const br = Math.sin((G.t || 0) * 2.4);
  m.bob = 0;                       /* the feet stay planted: it breathes from the ground up */
  m.sy = 1 + br * 0.045;
  m.sx = 1 - br * 0.030;
  m.rot = Math.sin((G.t || 0) * 1.2) * 0.020;
  return m;
}

/* the aura at level three and the crown at level five: the character's growth,
   visible in the world instead of only in a menu                              */
function drawCharAura(cx, cy, r, lvl) {
  if (!lvl || lvl < 3) return;
  const rr = r * 1.12;
  const g = ctx.createRadialGradient(cx, cy, rr * 0.10, cx, cy, rr);
  g.addColorStop(0, 'rgba(255,226,140,0.40)');
  g.addColorStop(0.62, 'rgba(255,214,110,0.16)');
  g.addColorStop(1, 'rgba(255,214,110,0)');
  ctx.fillStyle = g;
  ctx.beginPath(); ctx.arc(cx, cy, rr, 0, Math.PI * 2); ctx.fill();
  for (let i = 0; i < 3; i++) {
    const a = (G.t || 0) * 1.5 + i * 2.094;
    const x = cx + Math.cos(a) * rr * 0.82, y = cy + Math.sin(a) * rr * 0.42;
    ctx.fillStyle = 'rgba(255,242,178,0.95)';
    ctx.beginPath(); ctx.arc(x, y, 4, 0, Math.PI * 2); ctx.fill();
  }
}

/* a crown that sits on top of the head, drawn in front of the sprite so it reads */
function drawCharCrown(cx, y, w) {
  const h = w * 0.62;
  ctx.beginPath();
  ctx.moveTo(cx - w / 2, y);
  ctx.lineTo(cx - w / 2, y - h * 0.55);
  ctx.lineTo(cx - w / 4, y - h * 0.15);
  ctx.lineTo(cx, y - h);
  ctx.lineTo(cx + w / 4, y - h * 0.15);
  ctx.lineTo(cx + w / 2, y - h * 0.55);
  ctx.lineTo(cx + w / 2, y);
  ctx.closePath();
  ctx.fillStyle = '#ffd34d';
  ctx.fill();
  ctx.strokeStyle = 'rgba(120,74,0,0.85)';
  ctx.lineWidth = 3;
  ctx.stroke();
  ctx.fillStyle = '#fff3c4';
  ctx.beginPath(); ctx.arc(cx, y - h * 0.38, w * 0.07, 0, Math.PI * 2); ctx.fill();
}

function drawPlayer(p, cam) {
  if (p.dead && p.deadT > 1.4) return;
  const img = heroFrame(p);
  if (!img) return;
  if (p.inv > 0 && !p.dead && Math.floor(p.inv * 14) % 2 === 0) return;
  const size = (p.big ? 84 : 60) * HERO_SCALE;
  const cx = p.cx - cam.x;
  const by = p.y + p.h - cam.y + 8;
  /* shadow on the ground under the hero */
  const gy = p.y + p.h - cam.y;
  ctx.fillStyle = 'rgba(0,0,0,0.26)';
  ctx.beginPath();
  ctx.ellipse(cx, gy + 2, (p.big ? 34 : 26), 8, 0, 0, Math.PI * 2);
  ctx.fill();
  const hLvl = charLevel(save.char);
  const mo = heroMotion(p);
  if (!p.dead) drawCharAura(cx, gy - size * 0.42 + mo.bob * 0.6, size * 0.40, hLvl);
  ctx.save();
  ctx.translate(cx, by + mo.bob);
  if (p.dead) ctx.rotate(p.deadT * 3); else ctx.rotate(mo.rot);
  ctx.scale((p.facing < 0 ? -1 : 1) * (2 - p.squash) * mo.sx, p.squash * mo.sy);
  ctx.drawImage(img, -size / 2, -size, size, size);
  ctx.restore();
  if (!p.dead && hLvl >= 5) drawCharCrown(cx, by + mo.bob - size * 0.66, size * 0.34);
}

function drawParts(cam) {
  for (const p of parts) {
    const a = 1 - p.t / p.life;
    ctx.globalAlpha = Math.max(0, a);
    if (p.coin) {
      drawCoinSprite(p.x - cam.x, p.y - cam.y, p.size, p.t * 14, IMG.coin);
    } else {
      ctx.fillStyle = p.col;
      ctx.beginPath();
      ctx.arc(p.x - cam.x, p.y - cam.y, p.size * a, 0, 6.3);
      ctx.fill();
    }
  }
  ctx.globalAlpha = 1;
}

function fmtTime(t) {
  const m = Math.floor(t / 60), s = Math.floor(t % 60);
  return (m < 10 ? '0' : '') + m + ':' + (s < 10 ? '0' : '') + s;
}

const PICKUP_IMG = { speed: 'gem_yellow', shield: 'gem_blue', djump: 'gem_green', magnet: 'gem_red', glove: 'glove' };
const PICKUP_GLOW = {
  speed: 'rgba(255,214,80,0.55)',
  shield: 'rgba(120,200,255,0.55)',
  djump: 'rgba(120,255,170,0.55)',
  magnet: 'rgba(255,120,140,0.55)',
  glove: 'rgba(255,200,90,0.55)'
};

function hudPlate(x, y, w, h, glow) {
  const g = ctx.createLinearGradient(0, y, 0, y + h);
  g.addColorStop(0, 'rgba(16,25,50,0.84)');
  g.addColorStop(1, 'rgba(8,13,28,0.72)');
  ctx.fillStyle = g;
  roundRect(ctx, x, y, w, h, 18); ctx.fill();
  ctx.strokeStyle = glow || 'rgba(255,211,77,0.22)';
  ctx.lineWidth = 2; ctx.stroke();
}

function drawHUD() {
  const p = G.player;

  /* pause button */
  ctx.fillStyle = 'rgba(8,14,30,0.55)';
  roundRect(ctx, 28, 28, 68, 68, 18); ctx.fill();
  ctx.strokeStyle = 'rgba(255,255,255,0.18)'; ctx.lineWidth = 2; ctx.stroke();
  ctx.fillStyle = '#ffffff';
  roundRect(ctx, 48, 46, 9, 32, 4); ctx.fill();
  roundRect(ctx, 66, 46, 9, 32, 4); ctx.fill();

  /* readable plates behind the hud so level geometry never eats it */
  hudPlate(24, 22, 268, 150);
  hudPlate(VW - 272, 22, 248, 150);

  /* coins */
  ctx.drawImage(IMG.coin, 42, 34, 50, 50);
  drawText(String(G.coins), 104, 60, 40, '#fff8dc', 'left');
  /* score */
  drawText('النقاط ' + G.score, 44, 100, 26, '#ffe9a8', 'left');

  /* the character you are playing, and how far it is from its next level */
  const chId = save.char, chLvl = charLevel(chId);
  const cxp = charXp(chId), cnx = charXpNext(chId), cfl = charXpFloor(chId);
  drawText(charById(chId).name + '  مستوى ' + chLvl, 44, 132, 21, '#cfe0ff', 'left');
  const bx = 44, by = 156, bw = 226;
  ctx.fillStyle = 'rgba(255,255,255,0.16)';
  roundRect(ctx, bx, by, bw, 8, 4); ctx.fill();
  const frac = cnx === null ? 1 : Math.max(0, Math.min(1, (cxp - cfl) / Math.max(1, cnx - cfl)));
  ctx.fillStyle = cnx === null ? '#7fffbe' : '#7fd0ff';
  roundRect(ctx, bx, by, Math.max(4, bw * frac), 8, 4); ctx.fill();

  /* hearts */
  const hb = G.lives <= 1 ? 1 + Math.sin((G.t || 0) * 9) * 0.06 : 1;
  for (let i = 0; i < Math.min(G.lives, 3); i++) {
    const hs = 48 * hb;
    ctx.drawImage(IMG.hud_heart, VW - 74 - i * 56 - (hs - 48) / 2, 30 - (hs - 48) / 2, hs, hs);
  }
  if (G.lives > 3) drawText('x' + G.lives, VW - 74 - 3 * 56 - 6, 56, 34, '#ffffff', 'right');

  /* gems (not in the treasure room: the level's gems do not exist there) */
  if (!G.treasure && (!G.level || G.level.gemsTotal > 0)) {
    ctx.drawImage(IMG.gem_blue, VW - 78, 92, 44, 44);
    drawText(G.gems + '/' + (G.level ? G.level.gemsTotal : 3), VW - 94, 116, 30, '#cfe8ff', 'right');
  }

  /* gold coins found here, and the star that comes with all three.
     inside the treasure room the level's gold does not apply, so the panel goes away */
  if (!G.treasure) {
    hudPlate(24, 182, 268, 64);
    ctx.drawImage(IMG.coin, 34, 190, 48, 48);
    drawText((G.gold || 0) + '/' + (G.level ? G.level.goldTotal : 3), 96, 226, 32, '#ffe9a8', 'left');
    ctx.globalAlpha = G.star ? 1 : 0.3;
    ctx.drawImage(IMG.star, 186, 188, 50, 50);
    ctx.globalAlpha = 1;
    if (G.hasKey) ctx.drawImage(IMG.key_green, 242, 190, 46, 46);
  }

  /* active power pickups, each with the time it has left */
  let prow = 258;
  for (const k of ['speed', 'shield', 'djump', 'magnet', 'glove']) {
    if (!G.power || !(G.power[k] > 0)) continue;
    hudPlate(24, prow, 268, 54, 'rgba(127,208,255,0.35)');
    const pimg = IMG[PICKUP_IMG[k]];
    if (pimg) ctx.drawImage(pimg, 34, prow + 5, 44, 44);
    drawText(PICKUP_NAMES[k], 88, prow + 24, 24, '#ffffff', 'left');
    const full = k === 'shield' ? 10 : (k === 'djump' ? 15 : (k === 'glove' ? 14 : 12));
    const frac2 = Math.max(0, Math.min(1, G.power[k] / full));
    ctx.fillStyle = 'rgba(255,255,255,0.18)';
    roundRect(ctx, 88, prow + 36, 186, 10, 5); ctx.fill();
    ctx.fillStyle = '#7fd0ff';
    roundRect(ctx, 88, prow + 36, Math.max(4, 186 * frac2), 10, 5); ctx.fill();
    prow += 62;
  }

  /* timer, with this level's best time underneath it */
  hudPlate(VW / 2 - 108, 22, 216, 62);
  drawText(fmtTime(G.time || 0), VW / 2, 66, 38, '#ffffff');
  const bt = save.times[String(G.levelIndex)];
  if (bt !== undefined) drawText('أفضل ' + fmtTime(bt), VW / 2, 112, 24, '#c9d6f0');

  /* the moment a character levels up */
  if (G.levelUpT > 0) {
    const k = Math.min(1, G.levelUpT / 1.6);
    const a = G.levelUpT > 1.2 ? (1.6 - G.levelUpT) / 0.4 : k;
    ctx.globalAlpha = Math.max(0, Math.min(1, a));
    const w = 560, h = 86, x = VW / 2 - w / 2, y = 214;
    const g2 = ctx.createLinearGradient(0, y, 0, y + h);
    g2.addColorStop(0, 'rgba(255,211,77,0.96)');
    g2.addColorStop(1, 'rgba(240,140,26,0.96)');
    ctx.fillStyle = g2;
    roundRect(ctx, x, y, w, h, 24); ctx.fill();
    ctx.strokeStyle = 'rgba(255,248,214,0.9)'; ctx.lineWidth = 3; ctx.stroke();
    drawText((G.levelUpName || '') + ' وصل مستوى ' + (G.levelUpLvl || 2), VW / 2, y + h / 2 + 2, 34, '#3b2405');
    ctx.globalAlpha = 1;
  }

  if (G.bot && !G.quiet) {
    drawText('x=' + Math.round(p.cx / TILE) + ' dead=' + (p.dead ? 1 : 0) + ' win=' + (p.win ? 1 : 0) +
      ' coins=' + G.coins + ' lives=' + G.lives + ' r=' + (IN.r ? 1 : 0) + ' vx=' + Math.round(p.vx) +
      ' og=' + (p.onGround ? 1 : 0) + ' st=' + G.state + ' demo=' + (G.demo ? 1 : 0) + ' f=' + p.facing,
      VW / 2, 690, 18, '#00ff88');
    drawText('px=' + Math.round(p.x) + ' py=' + Math.round(p.y) + ' vy=' + Math.round(p.vy) +
      ' t=' + tileAt(G.level, Math.floor(p.cx / TILE), Math.floor((p.y + p.h - 2) / TILE)) +
      ' t2=' + tileAt(G.level, Math.floor(p.cx / TILE), Math.floor(p.y / TILE)) +
      ' rel=' + (G.reloads || 0) + ' cl=' + (p.climb ? 1 : 0) + ' gt=' + G.t.toFixed(1) +
      ' fr=' + (G.frames || 0) + ' max=' + Math.round(G.maxX || 0), VW / 2, 712, 18, '#ffdd00');
  }
  /* level name */
  if (G.msgT > 0) {
    /* below the plates: the level banner must never sit on top of the clock */
    ctx.globalAlpha = Math.min(1, G.msgT);
    hudPlate(VW / 2 - 260, 122, 520, 58, 'rgba(255,255,255,0.25)');
    drawText(G.msg, VW / 2, 162, 34, '#ffffff');
    ctx.globalAlpha = 1;
  }
}

function drawPads() {
  const draw = (r, glyph, pressed) => {
    const g = ctx.createLinearGradient(0, r.y, 0, r.y + r.h);
    g.addColorStop(0, pressed ? 'rgba(255,255,255,0.36)' : 'rgba(255,255,255,0.20)');
    g.addColorStop(1, pressed ? 'rgba(255,255,255,0.20)' : 'rgba(255,255,255,0.10)');
    ctx.fillStyle = g;
    roundRect(ctx, r.x, r.y, r.w, r.h, 26); ctx.fill();
    ctx.strokeStyle = pressed ? 'rgba(255,255,255,0.80)' : 'rgba(255,255,255,0.40)';
    ctx.lineWidth = pressed ? 4 : 3; ctx.stroke();
    ctx.fillStyle = pressed ? '#ffffff' : 'rgba(255,255,255,0.88)';
    const cx = r.x + r.w / 2, cy = r.y + r.h / 2, s = Math.min(r.w, r.h) * 0.24;
    ctx.beginPath();
    if (glyph === 'left') { ctx.moveTo(cx - s, cy); ctx.lineTo(cx + s * 0.7, cy - s); ctx.lineTo(cx + s * 0.7, cy + s); }
    else if (glyph === 'right') { ctx.moveTo(cx + s, cy); ctx.lineTo(cx - s * 0.7, cy - s); ctx.lineTo(cx - s * 0.7, cy + s); }
    else if (glyph === 'up') { ctx.moveTo(cx, cy - s * 1.1); ctx.lineTo(cx + s, cy + s * 0.7); ctx.lineTo(cx - s, cy + s * 0.7); }
    else { ctx.moveTo(cx, cy + s * 1.1); ctx.lineTo(cx + s, cy - s * 0.7); ctx.lineTo(cx - s, cy - s * 0.7); }
    ctx.closePath(); ctx.fill();
  };
  draw(PAD.left, 'left', IN.l);
  draw(PAD.right, 'right', IN.r);
  draw(PAD.down, 'down', IN.d);
  draw(PAD.jump, 'up', IN.j);
  /* the grab/throw button only exists while you carry the glove */
  if (G.power && G.power.glove > 0) {
    const r = PAD.grab;
    ctx.fillStyle = 'rgba(255,210,90,0.22)';
    roundRect(ctx, r.x, r.y, r.w, r.h, 26); ctx.fill();
    ctx.strokeStyle = 'rgba(255,225,150,0.75)';
    ctx.lineWidth = 3; ctx.stroke();
    const g = IMG.glove;
    const s = 96, gx = r.x + (r.w - s) / 2, gy = r.y + (r.h - s) / 2;
    if (g) ctx.drawImage(g, gx, gy, s, s);
    if (G.player && G.player.held) {
      ctx.strokeStyle = 'rgba(255,255,255,0.9)'; ctx.lineWidth = 4;
      roundRect(ctx, r.x, r.y, r.w, r.h, 26); ctx.stroke();
    }
  }
}

/* ---------------- the queen, drawn ---------------- */
function drawBoss(b, cam) {
  const x = b.x - cam.x, y = b.y - cam.y;
  const floorY = (G.level.floorRow * TILE) - cam.y;
  const hgt = Math.max(0, floorY - (y + b.h));
  const sh = Math.max(0.35, 1 - hgt / 340);
  ctx.fillStyle = 'rgba(20,10,40,' + (0.20 + 0.28 * sh) + ')';
  ctx.beginPath();
  ctx.ellipse(x + b.w / 2, floorY - 6, b.w * 0.46 * sh, 15 * sh, 0, 0, Math.PI * 2);
  ctx.fill();

  const gx = x + b.w / 2, gy = y + b.h * 0.6;
  const gl = ctx.createRadialGradient(gx, gy, 10, gx, gy, b.w * 0.85);
  gl.addColorStop(0, 'rgba(190,140,255,0.35)');
  gl.addColorStop(1, 'rgba(190,140,255,0)');
  ctx.fillStyle = gl;
  ctx.beginPath(); ctx.arc(gx, gy, b.w * 0.85, 0, Math.PI * 2); ctx.fill();

  const img = (Math.floor(b.wing * 9) % 2) ? IMG.bee_a : IMG.bee_b;
  const size = b.w * 1.02;
  ctx.save();
  ctx.translate(x + b.w / 2, y + b.h);
  if (b.dead) {
    const k = Math.min(1, b.deadT / 1.2);
    ctx.globalAlpha = 1 - k * 0.7;
    ctx.scale(1 + k * 0.3, Math.max(0.2, 1 - k));
  }
  if (img) ctx.drawImage(img, -size / 2, -size, size, size);
  ctx.restore();

  const cx = x + b.w / 2, cy = y + b.h - size + 44;
  ctx.fillStyle = '#ffd43b';
  ctx.strokeStyle = '#8a5b00';
  ctx.lineWidth = 3;
  ctx.beginPath();
  ctx.moveTo(cx - 30, cy);
  ctx.lineTo(cx - 30, cy - 20);
  ctx.lineTo(cx - 15, cy - 8);
  ctx.lineTo(cx, cy - 26);
  ctx.lineTo(cx + 15, cy - 8);
  ctx.lineTo(cx + 30, cy - 20);
  ctx.lineTo(cx + 30, cy);
  ctx.closePath();
  ctx.fill(); ctx.stroke();

  if (b.state === 'stuck' && !b.dead) {
    const k = 0.55 + 0.45 * Math.sin(b.t * 12);
    ctx.strokeStyle = 'rgba(255,214,80,' + (0.45 + 0.45 * k) + ')';
    ctx.lineWidth = 6;
    ctx.beginPath();
    ctx.arc(x + b.w / 2, y + b.h * 0.55, b.w * 0.52, 0, Math.PI * 2);
    ctx.stroke();
  }
}

function drawWaves(lv, cam) {
  for (const wv of lv.waves) {
    const x = wv.x - cam.x, y = (lv.floorRow * TILE) - cam.y;
    const k = Math.min(1, wv.t / 0.25);
    ctx.strokeStyle = 'rgba(230,215,255,' + (0.9 - wv.t * 0.3) + ')';
    ctx.lineWidth = 5;
    ctx.beginPath();
    ctx.arc(x, y, 20 + 10 * k, Math.PI, 0);
    ctx.stroke();
    ctx.fillStyle = 'rgba(200,180,255,0.5)';
    ctx.beginPath();
    ctx.arc(x, y - 6, 7, 0, Math.PI * 2);
    ctx.fill();
  }
}

function drawBossBar(b) {
  const w = 420, h = 24, x = (VW - w) / 2, y = 172;
  ctx.fillStyle = 'rgba(8,14,30,0.62)';
  roundRect(ctx, x - 6, y - 34, w + 12, h + 44, 16); ctx.fill();
  drawText('الملكة', VW / 2, y - 14, 26, '#ffe9a8', 'center');
  const seg = b.maxHp;
  const each = (w - (seg - 1) * 4) / seg;
  for (let i = 0; i < seg; i++) {
    const sx = x + i * (each + 4);
    const on = i < b.hp;
    ctx.fillStyle = on ? (b.phase === 3 ? '#ff6b6b' : (b.phase === 2 ? '#ffb15e' : '#ffd43b')) : 'rgba(255,255,255,0.16)';
    roundRect(ctx, sx, y, each, h, 6); ctx.fill();
  }
}

function renderWorld() {
  const lv = G.level, p = G.player;
  const sx = G.shake ? rnd(-G.shake, G.shake) : 0;
  const sy = G.shake ? rnd(-G.shake, G.shake) : 0;
  ctx.save();
  ctx.translate(sx, sy);
  drawBackground(lv, G.cam);
  drawDecor(lv, G.cam);
  drawTiles(lv, G.cam);
  drawEntities(lv, G.cam);
  if (G.boss) drawBoss(G.boss, G.cam);
  if (lv.waves && lv.waves.length) drawWaves(lv, G.cam);
  drawPlayer(p, G.cam);
  for (const e of G.level.enemies) if (e.held) drawEnemyOne(e, G.cam);
  drawParts(G.cam);
  ctx.restore();

  if (G.boss) drawBossBar(G.boss);
  if (lv.dark > 0) {
    ctx.fillStyle = 'rgba(6,10,26,' + lv.dark + ')';
    ctx.fillRect(0, 0, VW, VH);
  }
  /* soft vignette */
  const vg = ctx.createRadialGradient(VW / 2, VH / 2, VH * 0.45, VW / 2, VH / 2, VH * 0.95);
  vg.addColorStop(0, 'rgba(0,0,0,0)');
  vg.addColorStop(1, 'rgba(0,0,0,0.35)');
  ctx.fillStyle = vg;
  ctx.fillRect(0, 0, VW, VH);

  drawHUD();
  drawPads();
  if (G.flash > 0) {
    ctx.fillStyle = 'rgba(255,255,255,' + (G.flash * 0.5) + ')';
    ctx.fillRect(0, 0, VW, VH);
  }
}
