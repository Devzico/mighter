'use strict';
/* Image manifest + loader.  Art: Kenney "New Platformer Pack" (CC0). */
const IMG = {};
const MANIFEST = {};
function addImg(key, path) { MANIFEST[key] = path; }

/* terrain 9-slice, 5 themes */
const THEMES = ['grass', 'stone', 'sand', 'snow', 'purple', 'dirt'];
const TSUF = ['', '_top', '_top_left', '_top_right', '_center', '_left', '_right', '_bottom', '_bottom_left', '_bottom_right'];
for (const t of THEMES) {
  for (const s of TSUF) addImg('t_' + t + s, 'img/tiles/terrain_' + t + '_block' + s + '.png');
}

/* single tiles */
const TILE_ART = {
  coin: 'coin_gold', coin_side: 'coin_gold_side',
  gem_blue: 'gem_blue', gem_green: 'gem_green', gem_red: 'gem_red', gem_yellow: 'gem_yellow',
  ladder_top: 'ladder_top', ladder_mid: 'ladder_middle', ladder_bot: 'ladder_bottom',
  flag_green_a: 'flag_green_a', flag_green_b: 'flag_green_b',
  flag_red_a: 'flag_red_a', flag_red_b: 'flag_red_b', flag_off: 'flag_off',
  door_closed: 'door_closed', door_open: 'door_open', door_closed_top: 'door_closed_top', door_open_top: 'door_open_top',
  spikes: 'spikes', spring: 'spring', spring_out: 'spring_out',
  mushroom_red: 'mushroom_red', star: 'star',
  block_coin: 'block_coin', block_coin_active: 'block_coin_active',
  block_empty: 'block_empty', block_empty_warning: 'block_empty_warning',
  block_exclamation: 'block_exclamation', block_exclamation_active: 'block_exclamation_active',
  block_strong_coin: 'block_strong_coin', block_strong_empty: 'block_strong_empty',
  block_strong_exclamation: 'block_strong_exclamation',
  block_blue: 'block_blue', block_red: 'block_red', block_green: 'block_green', block_yellow: 'block_yellow',
  block_plank: 'block_plank', block_planks: 'block_planks', block_spikes: 'block_spikes',
  brick: 'brick_brown', bricks: 'bricks_brown', brick_grey: 'brick_grey', bricks_grey: 'bricks_grey',
  bush: 'bush', cactus: 'cactus', fence: 'fence', fence_broken: 'fence_broken',
  sign: 'sign', sign_right: 'sign_right', sign_exit: 'sign_exit', window: 'window',
  torch_on_a: 'torch_on_a', torch_on_b: 'torch_on_b', torch_off: 'torch_off',
  rock: 'rock', hill: 'hill', hill_top: 'hill_top', hill_top_smile: 'hill_top_smile',
  mushroom_brown: 'mushroom_brown', chain: 'chain', saw_a: 'saw_a', saw_b: 'saw_b',
  water: 'water', water_top: 'water_top', water_top_low: 'water_top_low',
  lava: 'lava', lava_top: 'lava_top', bridge: 'bridge', bridge_logs: 'bridge_logs',
  rope: 'rope', snow_tile: 'snow', grass_tile: 'grass',
  hud_coin: 'hud_coin', hud_heart: 'hud_heart', hud_heart_empty: 'hud_heart_empty', hud_heart_half: 'hud_heart_half',
  key_green: 'key_green', key_red: 'key_red', key_blue: 'key_blue', key_yellow: 'key_yellow',
  lever_left: 'lever_left', lever_right: 'lever_right', weight: 'weight', bomb: 'bomb'
};
for (const k in TILE_ART) addImg(k, 'img/tiles/' + TILE_ART[k] + '.png');

/* enemies */
const ENEMY_ART = {
  slime_a: 'slime_normal_walk_a', slime_b: 'slime_normal_walk_b', slime_flat: 'slime_normal_flat',
  spike_a: 'slime_spike_walk_a', spike_b: 'slime_spike_walk_b', spike_flat: 'slime_spike_flat',
  fire_a: 'slime_fire_walk_a', fire_b: 'slime_fire_walk_b',
  snail_a: 'snail_walk_a', snail_b: 'snail_walk_b',
  ladybug_a: 'ladybug_walk_a', ladybug_b: 'ladybug_walk_b',
  bee_a: 'bee_a', bee_b: 'bee_b', bee_rest: 'bee_rest',
  frog_idle: 'frog_idle', frog_jump: 'frog_jump',
  mouse_a: 'mouse_walk_a', mouse_b: 'mouse_walk_b',
  worm_a: 'worm_normal_move_a', worm_b: 'worm_normal_move_b',
  fly_a: 'fly_a', fly_b: 'fly_b',
  saw_a: 'saw_a', saw_b: 'saw_b'
};
for (const k in ENEMY_ART) addImg(k, 'img/enemies/' + ENEMY_ART[k] + '.png');

/* hero: one sprite set per playable colour */
const HERO_ART = {
  idle: 'idle', walk_a: 'walk_a', walk_b: 'walk_b', jump: 'jump',
  climb_a: 'climb_a', climb_b: 'climb_b', duck: 'duck', hit: 'hit', front: 'front'
};
const HERO_COLORS = ['purple', 'green', 'yellow', 'pink'];
for (const col of HERO_COLORS) {
  for (const k in HERO_ART) addImg('hero_' + col + '_' + k, 'img/chars/character_' + col + '_' + HERO_ART[k] + '.png');
}
for (const k in HERO_ART) addImg('hero_' + k, 'img/chars/character_purple_' + HERO_ART[k] + '.png');

/* backgrounds */
addImg('bg_trees', 'img/bg/background_color_trees.png');
addImg('bg_hills', 'img/bg/background_color_hills.png');
addImg('bg_desert', 'img/bg/background_color_desert.png');
addImg('bg_mushrooms', 'img/bg/background_color_mushrooms.png');
addImg('bg_clouds', 'img/bg/background_clouds.png');
addImg('bg_solid_sky', 'img/bg/background_solid_sky.png');
addImg('bg_solid_grass', 'img/bg/background_solid_grass.png');
addImg('bg_solid_dirt', 'img/bg/background_solid_dirt.png');

/* the glove icon is drawn here so no extra art file is needed */
(function makeGloveIcon() {
  const c = document.createElement('canvas'); c.width = 64; c.height = 64;
  const x = c.getContext('2d');
  x.lineJoin = 'round'; x.lineWidth = 3; x.strokeStyle = '#5a3a12';
  x.fillStyle = '#f2c14e';
  x.beginPath(); x.arc(31, 26, 16, Math.PI, 0); x.lineTo(47, 46); x.lineTo(15, 46); x.closePath(); x.fill(); x.stroke();
  x.beginPath(); x.ellipse(50, 34, 7, 11, 0.5, 0, Math.PI * 2); x.fill(); x.stroke();
  x.fillStyle = '#c9483f'; x.beginPath(); x.rect(15, 46, 32, 12); x.fill(); x.stroke();
  x.fillStyle = 'rgba(255,255,255,0.55)'; x.beginPath(); x.arc(26, 22, 4, 0, Math.PI * 2); x.fill();
  IMG.glove = c;
})();

let IMG_PROGRESS = 0;
function loadImages() {
  const keys = Object.keys(MANIFEST);
  let done = 0;
  return Promise.all(keys.map(function (k) {
    return new Promise(function (res) {
      const im = new Image();
      im.onload = function () { IMG[k] = im; done++; IMG_PROGRESS = done / keys.length; res(); };
      im.onerror = function () { console.warn('missing image ' + MANIFEST[k]); done++; IMG_PROGRESS = done / keys.length; res(); };
      im.src = MANIFEST[k];
    });
  }));
}
