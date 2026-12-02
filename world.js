// Gamie "words to world" hero (2026-12-02). Type a sentence and a voxel island builds itself, two blocks a letter.
// House rule: inside the screen is pixel art. The world is voxels (16 per block, the home stage's palette), rendered small
// and scaled up with hard pixels at the home stage's pixel size; the camera starts flat (it reads as a pixel picture) and
// swings to three-quarter when the world is done. Loaded on demand by app.js for #/intro.
import * as THREE from 'three';
import { EffectComposer } from 'three/addons/postprocessing/EffectComposer.js';
import { RenderPass } from 'three/addons/postprocessing/RenderPass.js';
import { UnrealBloomPass } from 'three/addons/postprocessing/UnrealBloomPass.js';
import { OutputPass } from 'three/addons/postprocessing/OutputPass.js';

// ---------- pixel textures: 16 x 16, one texel = one screen pixel of the stage ----------
const hash = s => [...s].reduce((h, ch) => (Math.imul(h, 31) + ch.charCodeAt(0)) >>> 0, 7);
const rng = seed => { let s = seed >>> 0 || 1; return () => (s = (Math.imul(s, 1664525) + 1013904223) >>> 0) / 4294967296; };
const PAT = {
  grass(put, [b, h, l], R) { put.fill(b); for (let i = 0; i < 30; i++) put(R() * 16 | 0, R() * 16 | 0, h); for (let i = 0; i < 22; i++) put(R() * 16 | 0, R() * 16 | 0, l); },
  dirt(put, [b, h, l], R) { put.fill(b); for (let i = 0; i < 18; i++) put(R() * 16 | 0, R() * 16 | 0, h); for (let i = 0; i < 26; i++) put(R() * 16 | 0, R() * 16 | 0, l); },
  sand(put, [b, h, l], R) { put.fill(b); for (let i = 0; i < 16; i++) put(R() * 16 | 0, R() * 16 | 0, h); for (let i = 0; i < 12; i++) put(R() * 16 | 0, R() * 16 | 0, l); },
  snow(put, [b, h, l], R) { put.fill(b); for (let i = 0; i < 12; i++) put(R() * 16 | 0, R() * 16 | 0, l); for (let i = 0; i < 8; i++) put(R() * 16 | 0, R() * 16 | 0, h); },
  brick(put, [b, h, l]) { for (let y = 0; y < 16; y++) for (let x = 0; x < 16; x++) { const row = y >> 2, iy = y & 3, ix = (x + (row & 1) * 4) & 7; put(x, y, iy === 3 || ix === 7 ? l : iy === 0 || ix === 0 ? h : b); } },
  stone(put, [b, h, l], R) { for (let y = 0; y < 16; y++) for (let x = 0; x < 16; x++) { const ix = x & 7, iy = y & 7; put(x, y, ix === 7 || iy === 7 ? l : ix === 0 || iy === 0 ? h : b); } for (let i = 0; i < 8; i++) put(R() * 16 | 0, R() * 16 | 0, l); },
};
const TEX = {};
function tex(key, draw) {
  if (TEX[key]) return TEX[key];
  const c = document.createElement('canvas'); c.width = c.height = 16; const o = c.getContext('2d');
  const put = (x, y, col) => { o.fillStyle = col; o.fillRect(x, y, 1, 1); }; put.fill = col => { o.fillStyle = col; o.fillRect(0, 0, 16, 16); };
  draw(put, rng(hash(key)));
  const t = new THREE.CanvasTexture(c); t.magFilter = THREE.NearestFilter; t.minFilter = THREE.NearestMipmapNearestFilter; t.colorSpace = THREE.SRGBColorSpace;
  return (TEX[key] = t);
}
// a side face with a lip of the top material over the material underneath (the home stage floor: grass over brick)
const lip = (topPat, top, underPat, under) => (put, R) => {
  PAT[underPat](put, under, R);
  for (let x = 0; x < 16; x++) { put(x, 0, top[1]); put(x, 1, top[0]); put(x, 2, top[0]); put(x, 3, R() < .5 ? top[2] : top[0]); const d = R(); if (d < .35) put(x, 4, top[2]); if (d < .12) put(x, 5, top[2]); }
};

// ---------- the worlds ----------
const C = {
  grass: ['#45d36f', '#7ae68f', '#1f8f4a'], grassD: ['#2fb85c', '#45d36f', '#1a6e3c'], brick: ['#7a3b22', '#a5592f', '#3a1c12'], dirt: ['#7a4526', '#9a5a32', '#4e2814'],
  sand: ['#e3c27a', '#ffe9a8', '#b38a44'], water: ['#2266d6', '#4aa8ff', '#7fe8ff'], leaf: ['#45d36f', '#8af0a0', '#1f8f4a'], trunk: ['#7a4526', '#9a5a32', '#4e2814'],
};
const THEMES = {
  meadow: { name: '1-1', topPat: 'grass', top: C.grass, underPat: 'brick', under: C.brick, edgePat: 'sand', edge: C.sand, water: C.water, leaf: C.leaf, trunk: C.trunk, extra: 'trees' },
  racer:  { name: 'RACE', topPat: 'grass', top: C.grass, underPat: 'brick', under: C.brick, edgePat: 'sand', edge: C.sand, water: C.water, leaf: C.leaf, trunk: C.trunk, extra: 'road' },
  forest: { name: 'WOODS', topPat: 'grass', top: C.grassD, underPat: 'dirt', under: C.dirt, edgePat: 'grass', edge: C.grassD, water: ['#1f5fb8', '#3f8fe0', '#7fe8ff'], leaf: ['#2fa052', '#5fd07a', '#16603a'], trunk: C.trunk, extra: 'forest' },
  snow:   { name: 'FROST', topPat: 'snow', top: ['#e6ecf8', '#ffffff', '#a6b4d4'], underPat: 'stone', under: ['#4d5b7c', '#6a7aa0', '#2f3a55'], edgePat: 'snow', edge: ['#d4def0', '#ffffff', '#9aa8c8'], water: ['#3f8fd8', '#8fd0ff', '#d8f4ff'], leaf: ['#2f7a5a', '#e6ecf8', '#1d4f3c'], trunk: C.trunk, extra: 'pines' },
  city:   { name: 'CITY', topPat: 'stone', top: ['#6e6c80', '#8e8ca2', '#4a4858'], underPat: 'brick', under: ['#3e2c48', '#55405f', '#22182a'], edgePat: 'stone', edge: ['#8e8ca2', '#aeacc0', '#5e5c70'], water: C.water, leaf: C.leaf, trunk: C.trunk, extra: 'city' },
  quest:  { name: 'QUEST', topPat: 'grass', top: C.grass, underPat: 'stone', under: ['#5e5a6a', '#7c7888', '#3a3644'], edgePat: 'sand', edge: C.sand, water: C.water, leaf: ['#2fa052', '#5fd07a', '#16603a'], trunk: C.trunk, extra: 'quest' },
  blocks: { name: 'BLOCKS', topPat: 'grass', top: C.grass, underPat: 'dirt', under: C.dirt, edgePat: 'sand', edge: C.sand, water: C.water, leaf: C.leaf, trunk: C.trunk, extra: 'blocks' },
  ops:    { name: 'OPS', topPat: 'sand', top: ['#c9a46a', '#e6c88e', '#97773f'], underPat: 'dirt', under: ['#8a6a42', '#a5835a', '#5a4428'], edgePat: 'sand', edge: ['#b8925a', '#d6b47c', '#86683a'], water: ['#2a6aa0', '#4a9ad0', '#9fdcff'], leaf: ['#6b8a3a', '#8fae52', '#465e24'], trunk: C.trunk, extra: 'ops' },
  dj:     { name: 'STAGE', topPat: 'stone', top: ['#221e36', '#2f2a4a', '#14111f'], underPat: 'stone', under: ['#16131f', '#221d30', '#0c0a12'], edgePat: 'stone', edge: ['#2a2540', '#3a3456', '#18142a'], water: ['#2a1a4a', '#5a2a8a', '#ff5fae'], leaf: C.leaf, trunk: C.trunk, extra: 'dj' },
  beach:  { name: 'SHORE', topPat: 'grass', top: C.grass, underPat: 'dirt', under: ['#c9a05a', '#e3c27a', '#8a6a32'], edgePat: 'sand', edge: C.sand, water: ['#1aa0c8', '#4fd0f0', '#bff4ff'], leaf: C.leaf, trunk: C.trunk, extra: 'palms' },
};
// the sky of each world: gradient top / middle / bottom, the glow behind the island, two hill colours, clouds
const SKY = {
  meadow: { top: '#06060c', mid: '#110e22', bot: '#1f1a3c', glow: '#5a4fb4', hill: ['#120f28', '#1a1638'], cloud: '#2a2450', moon: true },
  racer:  { top: '#080614', mid: '#24102f', bot: '#4e1c3c', glow: '#ff7a45', hill: ['#200c26', '#30122e'], cloud: '#5a2440' },
  forest: { top: '#040a0a', mid: '#0b1d1a', bot: '#14322a', glow: '#3fae7a', hill: ['#081814', '#0e261f'], cloud: '#1a362e', moon: true },
  snow:   { top: '#050914', mid: '#111d3c', bot: '#26395f', glow: '#a6d4ff', hill: ['#14213c', '#1c2d4e'], cloud: '#30496e', moon: true },
  city:   { top: '#07050d', mid: '#1a0e2a', bot: '#341442', glow: '#ff5fae', hill: ['#170b24', '#221032'], cloud: '#361a48' },
  quest:  { top: '#080614', mid: '#1f1430', bot: '#3c2444', glow: '#ffcf5a', hill: ['#1a1128', '#261a36'], cloud: '#44304c', moon: true },
  blocks: { top: '#040a12', mid: '#0d1f32', bot: '#1a3854', glow: '#56b0ff', hill: ['#0c1a2a', '#122438'], cloud: '#223e58', moon: true },
  ops:    { top: '#0b0805', mid: '#261a10', bot: '#432e1c', glow: '#e8a55c', hill: ['#1e160c', '#2a2016'], cloud: '#4a3624' },
  dj:     { top: '#090311', mid: '#200932', bot: '#3e0e46', glow: '#ff45d4', hill: ['#1a0826', '#260c34'], cloud: '#44184f' },
  beach:  { top: '#050e17', mid: '#102e3e', bot: '#20545e', glow: '#ffd08a', hill: ['#0e2a36', '#143846'], cloud: '#2a5866', moon: true },
};
// whole English words only ("explore" must not read as "ore", "scary" as "car"); Chinese words match anywhere
const W = (en, zh) => new RegExp(`\\b(${en})\\b|${zh}`);
const THEME_RX = [
  ['racer', W('race|racer|racing|cars?|drift|drifting|track|kart|speed', '赛车|漂移')],
  ['dj', W('rhythm|music|dj|beats?|dance', '节奏|音乐')],
  ['ops', W('tactical|squad|soldiers?|shooter|military|watchtower', '战术|射击')],
  ['blocks', W('blocks?|sandbox|mine|mining|minecraft|craft|crafting|ores?', '方块|沙盒')],
  ['quest', W('quest|adventure|fantasy|ruins?|treasure|crystals?', '冒险|奇幻')],
  ['city', W('city|town|taxi|buildings?|downtown|streets?', '城市')],
  ['snow', W('snow|snowy|ice|icy|frozen|winter|frost', '雪|冰')],
  ['beach', W('beach|sea|ocean|palms?|shore|surf', '海|沙滩')],
  ['forest', W('forest|woods?|trees?|cabin', '森林|树')],
];
function themeOf(text) {
  const t = text.toLowerCase();
  for (const [k, rx] of THEME_RX) if (rx.test(t)) return k;
  return 'meadow';
}
const rnd = (x, z) => { const s = Math.sin(x * 127.1 + z * 311.7) * 43758.5453; return s - Math.floor(s); };
function heightAt(x, z) { const d = Math.hypot(x, z); return Math.max(1, Math.round(3.2 - d * 0.55 + rnd(x, z) * 1.2)); }

let used = new Set();                                   // cells that already carry a decoration
function makePlan(themeKey) {
  const th = THEMES[themeKey], cells = [], plan = [];
  for (let x = -5; x <= 5; x++) for (let z = -5; z <= 5; z++) { const d = Math.hypot(x, z); if (d <= 5.2) cells.push({ x, z, d }); }
  cells.sort((a, b) => a.d - b.d || rnd(a.x, a.z) - rnd(b.x, b.z));
  for (const c of cells) {
    if (c.d > 4.3) { plan.push({ x: c.x, y: -0.25, z: c.z, kind: 'water' }); continue; }
    const H = c.d > 3.5 ? 1 : heightAt(c.x, c.z);
    for (let y = 0; y < H; y++) plan.push({ x: c.x, y, z: c.z, kind: y === H - 1 ? (c.d > 3.5 ? 'edge' : 'top') : 'side' });
  }
  // decorations stand on the top surface (y = block centre + 0.5)
  const T = {}; plan.forEach(p => { if (p.kind === 'top') { const k = p.x + ',' + p.z; if (!T[k] || T[k].y < p.y) T[k] = p; } });
  used = new Set();
  const S = p => p.y + 0.5;
  const take = p => { used.add(p.x + ',' + p.z); return p; };
  const pick = (cond, n) => Object.values(T).filter(p => !used.has(p.x + ',' + p.z) && cond(p)).sort((a, b) => rnd(a.x + 3, a.z) - rnd(b.x, b.z + 7)).slice(0, n).map(take);
  const ring = (a, b) => Object.values(T).filter(p => { const d = Math.hypot(p.x, p.z); return d > a && d < b; });
  const mid = T['0,0'];
  const deco = (p, kind, o = {}) => plan.push({ x: p.x, y: S(p), z: p.z, kind, ...o });
  if (th.extra === 'road') {
    ring(1.6, 2.9).forEach(p => { take(p); const d = Math.hypot(p.x, p.z); deco(p, 'road', { kerb: d > 2.45, stripe: (p.x + p.z) & 1 }); });
    if (mid) deco(take(mid), 'car', { col: '#ff3b5c' });
    pick(p => Math.hypot(p.x, p.z) > 2.8, 3).forEach(p => deco(p, 'tree'));
  } else if (th.extra === 'city') {
    pick(p => Math.hypot(p.x, p.z) > 1.2, 9).forEach((p, i) => deco(p, 'building', { h: 18 + (i % 3) * 10, col: ['#f2c14e', '#6fb7e8', '#ef7d6a', '#e9e2d0', '#9ad08c'][i % 5] }));
    if (mid) deco(take(mid), 'car', { col: '#ffc21a', taxi: 1 });
  } else if (th.extra === 'quest') {
    pick(p => Math.hypot(p.x, p.z) > 2.2, 5).forEach(p => deco(p, 'tree'));
    pick(p => { const d = Math.hypot(p.x, p.z); return d > 0.9 && d < 2.2; }, 4).forEach(p => deco(p, 'ruin'));
    if (mid) deco(take(mid), 'chest');
  } else if (th.extra === 'blocks') {
    pick(p => Math.hypot(p.x, p.z) > 1.4, 6).forEach((p, i) => deco(p, 'ore', { col: ['#7fe8ff', '#ffd34d', '#ff5a5a'][i % 3] }));
    pick(p => Math.hypot(p.x, p.z) > 2.6, 3).forEach(p => deco(p, 'tree'));
    if (mid) deco(take(mid), 'voxhouse');
  } else if (th.extra === 'ops') {
    pick(p => Math.hypot(p.x, p.z) > 1.2, 6).forEach(p => deco(p, 'crate'));
    pick(p => Math.hypot(p.x, p.z) > 2.6, 5).forEach(p => deco(p, 'sandbag'));
    if (mid) deco(take(mid), 'tower');
  } else if (th.extra === 'dj') {
    ring(1.6, 2.9).forEach(p => { take(p); deco(p, 'neon', { col: ['#ff5fae', '#7fe8ff', '#ffd34d'][(p.x + 2 * p.z + 30) % 3] }); });
    pick(p => Math.hypot(p.x, p.z) > 2.9, 4).forEach(p => deco(p, 'speaker'));
    if (mid) deco(take(mid), 'stage');
  } else {
    if (th.extra === 'forest' && mid) deco(take(mid), 'cabin');
    const n = th.extra === 'forest' ? 9 : th.extra === 'pines' ? 6 : 5;
    pick(p => Math.hypot(p.x, p.z) > 0.9, n).forEach(p => deco(p, th.extra === 'palms' ? 'palm' : th.extra === 'pines' ? 'pine' : 'tree'));
  }
  // where the mascot lands: the front-most free top near the middle (so the flat view sees it)
  const blocked = p => [[1, 0], [0, 1], [1, 1]].some(([dx, dz]) => used.has((p.x + dx) + ',' + (p.z + dz)));
  const spot = Object.values(T).filter(p => !used.has(p.x + ',' + p.z) && p.x >= 0 && p.x <= 2 && p.z >= 1 && !blocked(p)).sort((a, b) => (b.x + b.z * 1.5) - (a.x + a.z * 1.5))[0];
  plan.spot = spot ? { x: spot.x, y: S(spot), z: spot.z } : { x: 0, y: 1.5, z: 2 };
  return plan;
}

// ---------- terrain blocks: plain boxes with pixel textures ----------
const unitGeo = new THREE.BoxGeometry(1, 1, 1), slabGeo = new THREE.BoxGeometry(1, 0.5, 1);
const MATS = {};
const lam = (k, map) => (MATS[k] ||= new THREE.MeshLambertMaterial({ map }));
function terrainMats(th, kind, key) {
  if (kind === 'side') { const m = lam(key + 'u', tex(key + 'u', (put, R) => PAT[th.underPat](put, th.under, R))); return m; }
  const topP = kind === 'edge' ? th.edgePat : th.topPat, topC = kind === 'edge' ? th.edge : th.top;
  const top = lam(key + kind + 't', tex(key + kind + 't', (put, R) => PAT[topP](put, topC, R)));
  const side = lam(key + kind + 's', tex(key + kind + 's', lip(topP, topC, th.underPat, th.under)));
  const under = lam(key + 'u', tex(key + 'u', (put, R) => PAT[th.underPat](put, th.under, R)));
  return [side, side, top, under, side, side];
}
// water: two frames swapped on a beat
const waterTex = {};
function waterMat(th, key) {
  if (MATS[key + 'w']) return MATS[key + 'w'];
  const [b, h, l] = th.water;
  const frames = [0, 1].map(f => tex(key + 'w' + f, (put, R) => { put.fill(b); for (let i = 0; i < 7; i++) { const x = R() * 13 | 0, y = (R() * 16 | 0); const dx = f ? 2 : 0; put((x + dx) % 16, y, h); put((x + 1 + dx) % 16, y, h); put((x + 2 + dx) % 16, y, R() < .4 ? l : h); } }));
  waterTex[key] = frames;
  return (MATS[key + 'w'] = new THREE.MeshLambertMaterial({ map: frames[0], transparent: true, opacity: 0.92 }));
}

// ---------- decorations: real voxel models, 16 voxels per block (same pixel size as the textures) ----------
const DIRS = [[1, 0, 0], [-1, 0, 0], [0, 1, 0], [0, -1, 0], [0, 0, 1], [0, 0, -1]];
const QUAD = [
  [[1, 0, 1], [1, 0, 0], [1, 1, 0], [1, 1, 1]], [[0, 0, 0], [0, 0, 1], [0, 1, 1], [0, 1, 0]],
  [[0, 1, 1], [1, 1, 1], [1, 1, 0], [0, 1, 0]], [[0, 0, 0], [1, 0, 0], [1, 0, 1], [0, 0, 1]],
  [[0, 0, 1], [1, 0, 1], [1, 1, 1], [0, 1, 1]], [[1, 0, 0], [0, 0, 0], [0, 1, 0], [1, 1, 0]],
];
const litMat = new THREE.MeshLambertMaterial({ vertexColors: true });
const glowMat = new THREE.MeshBasicMaterial({ vertexColors: true, toneMapped: false });
const GLOW = 2.2;                                        // glowing voxels are pushed past 1.0 so the bloom picks them up
const BAKE = [0.78, 0.7, 1, 0.5, 0.95, 0.62];
function voxels(draw, vs = 1 / 16, seed = 1, bake = false) {
  const V = new Map(), K = (x, y, z) => x + ',' + y + ',' + z;
  const R = rng(seed);
  const api = {
    R,
    set(x, y, z, c) { if (c == null || c === false) V.delete(K(x, y, z)); else V.set(K(x, y, z), c); },
    box(x0, y0, z0, x1, y1, z1, c) { for (let x = x0; x < x1; x++) for (let y = y0; y < y1; y++) for (let z = z0; z < z1; z++) api.set(x, y, z, typeof c === 'function' ? c(x, y, z) : c); },
    ball(cx, cy, cz, r, c) { for (let x = Math.floor(cx - r); x <= cx + r; x++) for (let y = Math.floor(cy - r); y <= cy + r; y++) for (let z = Math.floor(cz - r); z <= cz + r; z++) if ((x - cx) ** 2 + (y - cy) ** 2 + (z - cz) ** 2 <= r * r) api.set(x, y, z, typeof c === 'function' ? c(x, y, z) : c); },
    del(x, y, z) { V.delete(K(x, y, z)); },
  };
  draw(api);
  const out = { lit: { p: [], n: [], c: [] }, glow: { p: [], n: [], c: [] } }, col = new THREE.Color();
  for (const [k, v] of V) {
    const [x, y, z] = k.split(',').map(Number);
    const glow = typeof v === 'string' && v[0] === '!'; col.set(glow ? v.slice(1) : v); if (glow) col.multiplyScalar(GLOW);
    const buf = glow ? out.glow : out.lit;
    DIRS.forEach(([dx, dy, dz], f) => {
      if (V.has(K(x + dx, y + dy, z + dz))) return;
      const q = QUAD[f], k = bake ? BAKE[f] : 1;
      [0, 1, 2, 0, 2, 3].forEach(i => { const [a, b, c] = q[i]; buf.p.push((x + a) * vs, (y + b) * vs, (z + c) * vs); buf.n.push(dx, dy, dz); buf.c.push(col.r * k, col.g * k, col.b * k); });
    });
  }
  const mk = b => { if (!b.p.length) return null; const g = new THREE.BufferGeometry(); g.setAttribute('position', new THREE.Float32BufferAttribute(b.p, 3)); g.setAttribute('normal', new THREE.Float32BufferAttribute(b.n, 3)); g.setAttribute('color', new THREE.Float32BufferAttribute(b.c, 3)); return g; };
  return { lit: mk(out.lit), glow: mk(out.glow) };
}
const pickC = (R, [b, h, l], ph = .2, pl = .2) => { const r = R(); return r < ph ? h : r < ph + pl ? l : b; };
const MODELS = {
  tree: (v, th) => { v.box(-1, 0, -1, 1, 7, 1, () => pickC(v.R, th.trunk, .15, .25));
    v.ball(-0.5, 11, -0.5, 5.6, (x, y, z) => { if (v.R() < .06 && Math.hypot(x + .5, y - 11, z + .5) > 4.6) return null; return y >= 12 ? pickC(v.R, [th.leaf[0], th.leaf[1], th.leaf[0]], .3, 0) : y <= 8 ? th.leaf[2] : pickC(v.R, th.leaf, .1, .15); }); },
  pine: (v, th) => { v.box(-1, 0, -1, 1, 4, 1, th.trunk[0]);
    for (let y = 3; y < 20; y++) { const r = Math.max(0, Math.floor((20 - y) * 0.42) - ((y % 4) === 0 ? 1 : 0)); v.box(-r - 1, y, -r - 1, r + 1, y + 1, r + 1, () => (y > 17 || v.R() < .12) ? th.leaf[1] : v.R() < .2 ? th.leaf[2] : th.leaf[0]); } },
  palm: (v, th) => { for (let y = 0; y < 16; y++) { const o = Math.floor(y / 6); v.box(o - 1, y, -1, o + 1, y + 1, 1, y % 3 === 0 ? th.trunk[2] : th.trunk[1]); }
    [[1, 0], [-1, 0], [0, 1], [0, -1], [1, 1], [-1, -1]].forEach(([dx, dz]) => { for (let i = 1; i < 8; i++) { const y = 17 - Math.floor(i * i / 12); v.box(2 + dx * i - 1, y, dz * i - 1, 2 + dx * i + 1, y + 1, dz * i + 1, i > 5 ? th.leaf[2] : th.leaf[0]); } });
    v.box(1, 14, -1, 4, 16, 1, '#7a4526'); v.box(1, 16, -1, 3, 18, 1, th.leaf[1]); },
  cabin: (v) => { v.box(-6, 0, -5, 6, 8, 5, (x, y) => y % 3 === 2 ? '#8a4a24' : '#b8682f');
    for (let i = 0; i < 6; i++) v.box(-7, 8 + i, -6 + i, 7, 9 + i, 6 - i, i % 2 ? '#b23a2e' : '#d24a38');
    v.box(-1, 0, 4, 2, 5, 5, '#3a1c12'); v.box(3, 3, 4, 5, 5, 5, '!#ffd34d'); v.box(-5, 3, 4, -3, 5, 5, '!#ffd34d'); v.box(3, 10, -2, 5, 15, 0, '#5c5a6e'); },
  building: (v, th, p) => { const H = p.h, R2 = rng(hash(p.x + ':' + p.z));
    v.box(-6, 0, -6, 6, H, 6, (x, y, z) => { const shell = x === -6 || x === 5 || z === -6 || z === 5; if (shell && y > 1 && y < H - 2 && (y % 4 === 1 || y % 4 === 2) && ((x + z + 40) % 3 !== 0)) return R2() < .3 ? (R2() < .7 ? '!#ffd34d' : '!#7fe8ff') : R2() < .25 ? '#3a3360' : '#1b1830'; return y < 2 ? '#3a3448' : p.col; });
    v.box(-7, H, -7, 7, H + 1, 7, '#3a3448'); if ((p.x + p.z) & 1) { v.box(0, H + 1, 0, 1, H + 6, 1, '#5c5a6e'); v.set(0, H + 6, 0, '!#ff3b5c'); } },
  ruin: (v) => { const st = () => pickC(v.R, ['#b9b2a2', '#d8d2c2', '#8a8476'], .15, .25);
    v.box(-4, 0, -4, 4, 2, 4, st); v.box(-2, 2, -2, 2, 15, 2, st); v.box(-3, 15, -3, 3, 17, 3, st);
    [[-3, 16, -3], [2, 16, 2], [-3, 16, 2], [1, 14, 1], [-2, 13, -2]].forEach(([x, y, z]) => v.del(x, y, z)); v.box(-1, 6, 2, 1, 9, 3, '#3fae55'); },
  chest: (v) => { v.box(-5, 0, -4, 5, 7, 4, (x, y) => y === 4 ? '#f2c14e' : '#8a5a2a'); v.box(-4, 0, -4, -3, 7, 4, '#f2c14e'); v.box(3, 0, -4, 4, 7, 4, '#f2c14e'); v.box(-1, 2, 4, 1, 5, 5, '!#ffd34d'); },
  ore: (v, th, p) => { v.box(-8, 0, -8, 8, 16, 8, (x, y, z) => { const sh = x === -8 || x === 7 || y === 15 || z === -8 || z === 7; if (sh && rnd(x * 3 + y, z * 5 - y) < .1) return '!' + p.col; return pickC(v.R, ['#7c7a90', '#9a98ae', '#5c5a6e'], .15, .25); }); },
  voxhouse: (v) => { v.box(-7, 0, -7, 7, 10, 7, (x, y) => y % 3 === 2 ? '#8a5a2a' : '#b98a52'); v.box(-8, 10, -8, 8, 12, 8, '#5e3a1e'); v.box(-6, 12, -6, 6, 13, 6, '#4e2814');
    v.box(-2, 0, 6, 2, 7, 7, '#3a1c12'); v.box(3, 4, 6, 6, 7, 7, '!#ffd34d'); v.box(-6, 4, 6, -3, 7, 7, '!#ffd34d'); },
  crate: (v) => { v.box(-5, 0, -5, 5, 10, 5, (x, y, z) => { const e = (x === -5 || x === 4) + (y === 0 || y === 9) + (z === -5 || z === 4); return e >= 2 ? '#3a4224' : (x + y) % 4 === 0 ? '#58653a' : '#6b7a45'; }); },
  sandbag: (v) => { for (let r = 0; r < 3; r++) for (let i = 0; i < 3 - (r === 2 ? 1 : 0); i++) { const x0 = -7 + i * 5 + (r % 2) * 2; v.box(x0, r * 3, -3, x0 + 4, r * 3 + 3, 3, (x, y) => y === r * 3 + 2 ? '#c9aa72' : '#a8894f'); } },
  tower: (v) => { [[-6, -6], [5, -6], [-6, 5], [5, 5]].forEach(([x, z]) => v.box(x, 0, z, x + 1, 22, z + 1, '#6b5a3a'));
    v.box(-7, 14, -7, 7, 16, 7, '#8a7a4a'); v.box(-7, 16, -7, 7, 18, -6, '#6b5a3a'); v.box(-7, 16, 6, 7, 18, 7, '#6b5a3a'); v.box(-7, 22, -7, 7, 24, 7, '#5e6a3a'); v.box(-1, 18, 5, 2, 20, 6, '!#fff3c8'); },
  neon: (v, th, p) => { v.box(-8, 0, -8, 8, 1, 8, (x, y, z) => (x === -8 || x === 7 || z === -8 || z === 7) ? '!' + p.col : (x + z) % 4 === 0 ? '#2f2a4a' : '#221e36'); },
  speaker: (v) => { v.box(-5, 0, -4, 5, 18, 4, '#18161f'); [[12, 3.2], [5, 2.4]].forEach(([cy, r]) => { for (let x = -5; x < 5; x++) for (let y = 0; y < 18; y++) { const d = Math.hypot(x + .5, y + .5 - cy); if (d < r) v.set(x, y, 4, d < r * .45 ? '#5c5a6e' : '#2f2a3a'); } }); v.box(-5, 17, 4, 5, 18, 5, '!#ff5fae'); },
  stage: (v) => { v.box(-12, 0, -12, 12, 3, 12, (x, y, z) => (y === 2 && (x === -12 || x === 11 || z === -12 || z === 11)) ? '!#7fe8ff' : '#1c1a28');
    v.box(-5, 3, -2, 5, 8, 2, '#2a2638'); for (let x = -4; x < 4; x += 2) v.set(x, 8, 0, '!' + ['#ff5fae', '#ffd34d', '#7fe8ff', '#45d36f'][(x + 4) / 2]); },
  road: (v, th, p) => { v.box(-8, 0, -8, 8, 1, 8, (x, y, z) => p.kerb ? (((x >> 2) + (z >> 2)) & 1 ? '#f4f4f6' : '#e8392b') : (p.stripe && Math.abs(x + .5) < 1 && (z & 4)) ? '#f4f4f6' : (rnd(x, z) < .1 ? '#4a4658' : '#3d3a4a')); },
  car: (v, th, p) => { const c = p.col; [[-6, -5], [-6, 3], [3, -5], [3, 3]].forEach(([x, z]) => v.box(x, 0, z, x + 3, 3, z + 2, '#141218'));
    v.box(-7, 2, -4, 7, 6, 4, c); v.box(-3, 6, -3, 4, 9, 3, '#24305e'); v.box(-3, 9, -3, 4, 10, 3, c);
    v.box(7, 3, -3, 8, 5, -1, '!#ffe9a8'); v.box(7, 3, 1, 8, 5, 3, '!#ffe9a8'); v.box(-8, 3, -3, -7, 5, -1, '!#ff3b5c'); v.box(-8, 3, 1, -7, 5, 3, '!#ff3b5c');
    if (p.taxi) v.box(-1, 10, -1, 2, 12, 1, '!#ffd34d'); else { v.box(-7, 6, -1, 7, 7, 1, '#f4f4f6'); } },
};
const MODEL_CACHE = {};
function decoMesh(p, th, tk) {
  const ck = [tk, p.kind, p.col || '', p.h || '', p.kerb ? 1 : 0, p.stripe ? 1 : 0, p.taxi ? 1 : 0, p.kind === 'building' ? p.x + ':' + p.z : ''].join('|');
  const m = (MODEL_CACHE[ck] ||= voxels(v => MODELS[p.kind](v, th, p), 1 / 16, hash(ck)));
  const g = new THREE.Group();
  if (m.lit) { const a = new THREE.Mesh(m.lit, litMat); a.castShadow = a.receiveShadow = true; g.add(a); }
  if (m.glow) g.add(new THREE.Mesh(m.glow, glowMat));
  if (p.kind === 'car') g.rotation.y = Math.PI / 2;      // drive along the line of sight in the flat view
  return g;
}
function meshFor(p, themeKey) {
  const th = THEMES[themeKey];
  if (p.kind === 'water') { return new THREE.Mesh(slabGeo, waterMat(th, themeKey)); }
  if (p.kind === 'top' || p.kind === 'edge' || p.kind === 'side') { const m = new THREE.Mesh(unitGeo, terrainMats(th, p.kind, themeKey)); m.castShadow = m.receiveShadow = true; return m; }
  return decoMesh(p, th, themeKey);
}


// ---------- one mounted world ----------
const BLOB = ['....KKKKK.....', '..KKOOOOOKK...', '.KOOWOOOOOOK..', 'KOOWOOOOOOOOKK', 'KOOOKWOOKWOOOK', 'KOOOKKOOKKOOOK', 'KOOOOOOOOOOOK.', 'KoOOOOOOOOOK..', '.KoOOOOOOoK...', '..KKooooKK....', '...KOK.KOK....', '...KKK.KKK....'];
const MPAL = { K: '#170f38', O: '#ff7a2f', o: '#d4521a', W: '#ffffff' };
let mascotGeo = null;
function mascotMesh() {
  mascotGeo ||= voxels(v => {
    const at = (x, y) => (BLOB[y] || '')[x] || '.';
    for (let y = 0; y < 12; y++) for (let x = 0; x < 14; x++) {
      const c = at(x, y); if (c === '.') continue;
      const outline = c === 'K' && [[1, 0], [-1, 0], [0, 1], [0, -1]].some(([dx, dy]) => at(x + dx, y + dy) === '.');
      const feet = y >= 10, z0 = feet ? -2 : -3, z1 = feet ? 1 : 3;
      for (let z = z0; z < z1; z++) { const front = z === z1 - 1; v.set(x - 7, 11 - y, z, MPAL[front ? c : outline ? 'K' : c === 'o' ? 'o' : 'O']); }
    }
  }, 1 / 8, 1, true).lit;
  const g = new THREE.Group(); g.add(new THREE.Mesh(mascotGeo, new THREE.MeshBasicMaterial({ vertexColors: true }))); return g;
}
const HOP = [0, 0, 0.1, 0.2, 0.25, 0.2, 0.1, 0, 0, 0, 0, 0];
const ease = t => t < .5 ? 4 * t * t * t : 1 - Math.pow(-2 * t + 2, 3) / 2;
const isTerrain = p => p.kind === 'top' || p.kind === 'edge' || p.kind === 'side' || p.kind === 'water';
// blocks per character: CJK characters carry more meaning, so they drop more blocks
const weight = text => [...text].reduce((n, ch) => n + (/\s/.test(ch) ? 0 : /[　-鿿＀-￯]/.test(ch) ? 5 : 2), 0);
export { themeOf };

export function mount(host, opt = {}) {
  const CALM = !!opt.calm, on = (k, ...a) => { try { opt[k] && opt[k](...a); } catch {} };
  const canvas = document.createElement('canvas'); canvas.className = 'iw-canvas'; canvas.setAttribute('aria-hidden', 'true'); host.prepend(canvas);
  const renderer = new THREE.WebGLRenderer({ canvas, antialias: false, powerPreference: 'low-power' });
  renderer.setPixelRatio(1); renderer.outputColorSpace = THREE.SRGBColorSpace;
  renderer.shadowMap.enabled = true; renderer.shadowMap.type = THREE.BasicShadowMap;
  const scene = new THREE.Scene(), camera = new THREE.OrthographicCamera(-1, 1, 1, -1, 0.1, 200);
  const rig = new THREE.Group(); scene.add(rig);
  const target = new THREE.Vector3(0, 1.4, 0);
  scene.add(new THREE.AmbientLight(0xb4acdf, 0.62 * Math.PI));
  const key = new THREE.DirectionalLight(0xfff0d8, 0.78 * Math.PI); key.position.set(-6, 12, 10); key.castShadow = true;
  key.shadow.mapSize.set(1024, 1024); Object.assign(key.shadow.camera, { left: -10, right: 10, top: 10, bottom: -10, near: 0.5, far: 50 }); key.shadow.bias = -0.002; key.shadow.normalBias = 0.02;
  scene.add(key);
  const rim = new THREE.DirectionalLight(0x7f9cff, 0.3 * Math.PI); rim.position.set(8, 5, -8); scene.add(rim);
  const composer = new EffectComposer(renderer);
  composer.addPass(new RenderPass(scene, camera));
  composer.addPass(new UnrealBloomPass(new THREE.Vector2(256, 256), 0.42, 0.25, 1.05));
  composer.addPass(new OutputPass());

  // sky (2026-12-03): each world has its own palette. Pixel-dithered gradient, a soft glow behind the island, two hill
  // silhouettes, fewer and dimmer stars, a few clouds drifting slowly; a world change cross-fades the old sky into the new.
  const sky = document.createElement('canvas'), sctx = sky.getContext('2d');
  let skyPrev = null, skyFadeAt = -9, skyKey = 'meadow';
  const skyTex = new THREE.CanvasTexture(sky); skyTex.magFilter = skyTex.minFilter = THREE.NearestFilter; skyTex.colorSpace = THREE.SRGBColorSpace; skyTex.generateMipmaps = false;
  scene.background = skyTex;
  let stars = [], clouds = [], PX = 3, RW = 1, RH = 1, skyTick = -1;
  const BAYER = [0, 8, 2, 10, 12, 4, 14, 6, 3, 11, 1, 9, 15, 7, 13, 5];
  const hex = h => [parseInt(h.slice(1, 3), 16), parseInt(h.slice(3, 5), 16), parseInt(h.slice(5, 7), 16)];
  const mix = (a, b, t) => [a[0] + (b[0] - a[0]) * t, a[1] + (b[1] - a[1]) * t, a[2] + (b[2] - a[2]) * t];
  const css = c => `rgb(${c[0] | 0},${c[1] | 0},${c[2] | 0})`;
  function paintSky(key) {
    const P = SKY[key] || SKY.meadow, cv = document.createElement('canvas'); cv.width = RW; cv.height = RH;
    const o = cv.getContext('2d'), img = o.createImageData(RW, RH), d = img.data;
    const top = hex(P.top), mid = hex(P.mid), bot = hex(P.bot), glow = hex(P.glow), horizon = Math.round(RH * 0.84);
    const cx = RW / 2, cy = RH * (frame.c1 || 0.42), rx = Math.max(60, RW * 0.3), ry = Math.max(40, RH * 0.27), L = 9;
    for (let y = 0; y < RH; y++) for (let x = 0; x < RW; x++) {
      const t = Math.min(1, y / horizon), th = BAYER[(y & 3) * 4 + (x & 3)] / 16;
      const band = Math.floor(t * L + th) / L;                                    // dithered steps, not a smooth CSS gradient
      let c = band < 0.62 ? mix(top, mid, band / 0.62) : mix(mid, bot, (band - 0.62) / 0.38);
      const dx = (x - cx) / rx, dy = (y - cy) / ry, g = Math.max(0, 1 - Math.sqrt(dx * dx + dy * dy));
      if (g > 0) c = mix(c, glow, Math.floor((g * g * 0.3) * 6 + th) / 6);       // the halo behind the island, in 6 dithered rings
      const i = (y * RW + x) * 4; d[i] = c[0]; d[i + 1] = c[1]; d[i + 2] = c[2]; d[i + 3] = 255;
    }
    o.putImageData(img, 0, 0);
    // hills: a far layer with a lit rim, a near layer, solid ground under the horizon
    const far = hex(P.hill[1]), near = hex(P.hill[0]), rim = mix(far, glow, 0.35), R = rng(hash(key) + RW);
    const p1 = R() * 6, p2 = R() * 6;
    for (let x = 0; x < RW; x++) {
      const h1 = horizon - Math.round(18 + Math.sin(x * 0.021 + p1) * 9 + Math.sin(x * 0.067 + p2) * 4);
      o.fillStyle = css(far); o.fillRect(x, h1, 1, RH - h1); o.fillStyle = css(rim); o.fillRect(x, h1, 1, 1);
      const h2 = horizon - Math.round(6 + Math.sin(x * 0.034 + p2) * 5 + Math.sin(x * 0.11 + p1) * 2);
      o.fillStyle = css(near); o.fillRect(x, h2, 1, RH - h2);
    }
    if (P.moon) {
      const mr = RW < 300 ? 5 : 7, mx = Math.round(RW * (RW < 300 ? .84 : .14)), my = Math.round(RH * (RW < 300 ? .3 : .22));
      for (let y = -mr - 1; y <= mr + 1; y++) for (let x = -mr - 1; x <= mr + 1; x++) { const q = Math.hypot(x, y); if (q <= mr) { o.fillStyle = (x + y) > mr * .5 ? '#d9c995' : '#efe3bd'; o.fillRect(mx + x, my + y, 1, 1); } }
    }
    // stars: few, dim, only high up and away from the glow
    const st = []; for (let i = 0; i < RW * RH / 1500; i++) { const x = R() * RW | 0, y = R() * horizon * 0.55 | 0; const dx = (x - cx) / rx, dy = (y - cy) / ry; if (dx * dx + dy * dy < 0.8) continue; st.push([x, y, R() < .25 ? '#e9dcb4' : '#b9b4d8', R() * 90 | 0]); }
    const cl = []; for (let i = 0; i < 6; i++) cl.push({ x0: R() * RW, y: Math.round(RH * (0.14 + R() * 0.34)), w: 16 + (R() * 26 | 0), v: 0.8 + R() * 2.2, far: i < 3 });
    return { cv, st, cl, cloud: hex(P.cloud), glow };
  }
  let skyNow = null;
  function drawSkyBase() {
    if (sky.width !== RW || sky.height !== RH) { skyTex.dispose(); sky.width = RW; sky.height = RH; }
    skyNow = paintSky(skyKey); skyPrev = null;
  }
  function setSky(key) {
    if (key === skyKey || !skyNow) { skyKey = key; return; }
    skyKey = key; const old = skyNow; skyNow = paintSky(key);
    if (CALM) { skyPrev = null; return; }
    skyPrev = old; skyFadeAt = clock.elapsedTime; skyTick = -1;
  }
  function paintLayer(L, now, alpha) {
    sctx.globalAlpha = alpha; sctx.drawImage(L.cv, 0, 0);
    const t = Math.floor(now * 20);
    L.st.forEach(([x, y, c, ph]) => { const k = (t + ph) % 90; if (k < 6) return; sctx.fillStyle = c; sctx.globalAlpha = alpha * (k > 84 ? 1 : 0.55); sctx.fillRect(x, y, 1, 1); });
    L.cl.forEach(c => {
      const span = RW + c.w * 2, x = Math.round(((c.x0 + now * c.v * (c.far ? 0.6 : 1)) % span) - c.w), col = mix(L.cloud, L.glow, c.far ? 0.08 : 0.22);
      sctx.globalAlpha = alpha * (c.far ? 0.45 : 0.7); sctx.fillStyle = css(col);
      sctx.fillRect(x, c.y, c.w, 3); sctx.fillRect(x + 3, c.y - 2, c.w - 8, 2); sctx.fillRect(x + 7, c.y - 4, Math.max(4, c.w - 18), 2);
      sctx.fillStyle = css(mix(col, L.glow, 0.35)); sctx.fillRect(x + 7, c.y - 4, Math.max(4, c.w - 18), 1);
    });
    sctx.globalAlpha = 1;
  }
  function drawSky(now) {
    const t = Math.floor(now * 20); if (t === skyTick || !skyNow) return; skyTick = t;
    const k = skyPrev ? Math.min(1, (now - skyFadeAt) / 1.2) : 1;
    if (skyPrev && k < 1) { paintLayer(skyPrev, now, 1); paintLayer(skyNow, now, k * k * (3 - 2 * k)); } else { skyPrev = null; paintLayer(skyNow, now, 1); }
    skyTex.needsUpdate = true;
  }

  let resizeSparks = () => {};   // set once the sparks overlay exists (it is created after the first resize)
  // camera framing
  // framing: the island sits in the free band between the headline and the prompt (opt.band gives both, in px from the
  // host's top: `flat` while typing, `built` once the headline has gone); block size is fitted to that band
  const frame = { hw: 1, hh: 1, lift: -9, c0: 0.45, c1: 0.4 };
  function frameCamera(e) {
    const z = 1 + ((frame.zoom || 1) - 1) * e, hw = frame.hw / z, hh = frame.hh / z;
    const c = frame.c0 + (frame.c1 - frame.c0) * e, lift = (0.5 - c) * 2 * hh;
    if (Math.abs(lift - frame.lift) < 1e-4 && Math.abs(z - (frame.z || 0)) < 1e-4) return; frame.lift = lift; frame.z = z;
    Object.assign(camera, { left: -hw, right: hw, top: hh - lift, bottom: -hh - lift }); camera.updateProjectionMatrix();
  }
  function resize() {
    const w = Math.max(1, host.clientWidth), h = Math.max(1, host.clientHeight);
    const px = w < 700 ? 2 : 3, rw = Math.ceil(w / px), rh = Math.ceil(h / px);
    let b = null; try { b = opt.band && opt.band(); } catch {}
    const f0 = b ? b.flat : [h * 0.25, h * 0.68], f1 = b ? b.built : [h * 0.12, h * 0.68];
    const c0 = (f0[0] + f0[1]) / 2 / h, c1 = (f1[0] + f1[1]) / 2 / h;
    const bp = Math.max(6, Math.min(18, Math.floor(Math.min(rw / 13, (f0[1] - f0[0]) / px / 7.5, (f1[1] - f1[0]) / px / 10.5))));
    if (rw === RW && rh === RH && px === PX && frame.lift !== -9 && frame.bp === bp && Math.abs(frame.c0 - c0) < .005 && Math.abs(frame.c1 - c1) < .005) return;
    PX = px; RW = rw; RH = rh; Object.assign(frame, { c0, c1, bp });
    renderer.setSize(RW, RH, false); composer.setSize(RW, RH);
    canvas.style.width = RW * PX + 'px'; canvas.style.height = RH * PX + 'px';
    resizeSparks();
    host.style.setProperty('--iw-px', PX + 'px');
    frame.hw = RW / 2 / bp; frame.hh = RH / 2 / bp; frame.lift = -9;
    // built view: zoom in as far as the band below the start button allows (about 9.5 blocks tall, 12 wide)
    frame.zoom = Math.max(1, Math.min(1.45, (f1[1] - f1[0]) / px / bp / 9.5, rw / bp / 12));
    drawSkyBase(); skyTick = -1;
  }
  const ro = new ResizeObserver(resize); ro.observe(host); resize();

  // placing
  let themeKey = 'meadow', plan = makePlan(themeKey), built = false;
  const placed = [], fx = [], clock = new THREE.Clock();
  const flashGeo = new THREE.BoxGeometry(1.04, 1.04, 1.04), flashMat = new THREE.MeshBasicMaterial({ color: 0xffffff, transparent: true, opacity: 0.5, toneMapped: false, depthWrite: false });
  const pxGeo = new THREE.BoxGeometry(1 / 8, 1 / 8, 1 / 8);
  const live = () => placed.filter(x => !x.removing).length;
  const count = () => on('onCount', live());
  // motion (2026-12-03): words become world. Each typed letter sends a pixel spark from the caret in the prompt to the
  // island, and the block drops where the spark lands. Blocks fall on a gravity curve, grow in as they fall and squash on
  // landing; world changes ripple out from the middle (old blocks pop away, new ones drop in); the island bulges under the
  // pointer and a click pops a coin. Reduced motion turns all of it off.
  const sparkC = document.createElement('canvas'); sparkC.className = 'iw-sparks'; sparkC.setAttribute('aria-hidden', 'true'); canvas.after(sparkC);
  const sx = sparkC.getContext('2d'), sparks = [], SPARK = 0.46, v3 = new THREE.Vector3();
  resizeSparks = () => { sparkC.width = RW * PX; sparkC.height = RH * PX; sparkC.dirty = true; }; resizeSparks();
  const toScreen = (x, y, z) => { v3.set(x, y, z).project(camera); return [(v3.x + 1) / 2 * RW * PX, (1 - v3.y) / 2 * RH * PX]; };
  const colOf = p => { const th = THEMES[themeKey]; return (p.kind === 'water' ? th.water : p.kind === 'side' ? th.under : p.kind === 'edge' ? th.edge : p.kind === 'top' ? th.top : th.leaf || th.top)[1]; };
  let nextDrop = 0;
  function place(p, fast = false, delay = 0) {
    const g = meshFor(p, themeKey), now = clock.elapsedTime, from = p.y + (fast ? 2.2 : 2.6);
    g.position.set(p.x, from, p.z); g.visible = false; rig.add(g);
    let t0;
    if (fast) t0 = now + delay + Math.hypot(p.x, p.z) * 0.06 + Math.random() * 0.1;
    else {
      t0 = Math.max(now, Math.min(nextDrop, now + 0.9)); nextDrop = t0 + 0.055;
      let from2 = null; if (!CALM) try { from2 = opt.sparkFrom && opt.sparkFrom(); } catch {}
      if (from2) { sparks.push({ p, t0, t1: t0 + SPARK, x0: from2.x, y0: from2.y, arc: 60 + Math.random() * 90, col: colOf(p) }); t0 += SPARK; }
    }
    const b = { p, g, t0, from, dur: fast ? 0.5 : 0.62, landed: false, landT: 0, removing: 0, fast, lift: 0, poke: 0, amp: 0 };
    g.userData.b = b; placed.push(b);
  }
  function drawSparks(now) {
    if (!sparks.length && !sparkC.dirty) return;
    sx.clearRect(0, 0, sparkC.width, sparkC.height); sparkC.dirty = sparks.length > 0;
    const q = PX, ease2 = t => t < .5 ? 2 * t * t : 1 - (-2 * t + 2) ** 2 / 2;
    for (let i = sparks.length - 1; i >= 0; i--) {
      const s = sparks[i], k = (now - s.t0) / (s.t1 - s.t0);
      if (k >= 1) { sparks.splice(i, 1); continue; } if (k < 0) continue;
      const [tx, ty] = toScreen(s.p.x, s.p.y + 0.6, s.p.z), cx = (s.x0 + tx) / 2, cy = Math.min(s.y0, ty) - s.arc;
      for (let j = 0; j < 4; j++) {
        const t = ease2(Math.max(0, k - j * 0.07)), u = 1 - t;
        const x = u * u * s.x0 + 2 * u * t * cx + t * t * tx, y = u * u * s.y0 + 2 * u * t * cy + t * t * ty, sz = j ? q * (j < 2 ? 2 : 1) : q * 3;
        sx.globalAlpha = j ? 0.75 - j * 0.2 : 1; sx.fillStyle = j ? s.col : '#fff8e0';
        sx.fillRect(Math.round(x / q) * q - sz / 2, Math.round(y / q) * q - sz / 2, sz, sz);
        if (!j) { sx.fillStyle = s.col; sx.fillRect(Math.round(x / q) * q - q / 2, Math.round(y / q) * q - q / 2, q, q); }
      }
    }
    sx.globalAlpha = 1;
  }
  function unplace() { const b = [...placed].reverse().find(x => !x.removing); if (b) b.removing = clock.elapsedTime; }
  // world change: old blocks pop away in a ring that spreads from the middle, the new world drops in right behind it
  function retire(now) { placed.forEach(b => { if (b.removing) return; if (CALM) { rig.remove(b.g); b.gone = true; } else b.removing = now + Math.hypot(b.p.x, b.p.z) * 0.05; }); for (let i = placed.length - 1; i >= 0; i--) if (placed[i].gone) placed.splice(i, 1); }
  function rebuild(k, n = live(), delay = 0.2) {
    retire(clock.elapsedTime);
    themeKey = k; plan = makePlan(themeKey); on('onTheme', THEMES[k].name, k); setSky(k); mBase = null; mJump = null;
    for (let i = 0; i < Math.min(n, plan.length); i++) place(plan[i], true, CALM ? 0 : delay);
    if (CALM) placed.forEach(b => { b.t0 = -9; });
  }
  function landFx(b) {
    if (CALM || b.fast) return;
    const { x, y, z } = b.p;
    if (isTerrain(b.p) && b.p.kind !== 'water') { const f = new THREE.Mesh(flashGeo, flashMat); f.position.set(x, y, z); rig.add(f); fx.push({ m: f, t0: clock.elapsedTime, life: 0.06, frames: 2 }); }
    if (fx.length > 80) return;
    const base = isTerrain(b.p) ? y - 0.44 : y + 0.06;
    [[1, 0], [-1, 0], [0, 1], [0, -1]].forEach(([dx, dz]) => { const m = new THREE.Mesh(pxGeo, new THREE.MeshBasicMaterial({ color: 0xffffff, toneMapped: false })); m.position.set(x + dx * 0.5, base, z + dz * 0.5); rig.add(m); fx.push({ m, t0: clock.elapsedTime, life: 0.24, dx, dz, x0: x + dx * 0.5, z0: z + dz * 0.5, y0: base }); });
  }
  function animateBlocks(now) {
    for (let i = placed.length - 1; i >= 0; i--) {
      const b = placed[i], g = b.g;
      if (b.removing && now >= b.removing) { const k = (now - b.removing) / 0.34; if (k >= 1) { rig.remove(g); placed.splice(i, 1); } else { g.scale.setScalar(Math.max(0.01, 1 - k * k)); g.position.y = b.p.y + b.lift + Math.sin(k * Math.PI * 0.6) * 0.7; } continue; }
      const t = now - b.t0; if (t < 0) continue;
      g.visible = true;
      if (!b.landed) {
        const k = Math.min(1, t / b.dur);
        if (k < 1) { g.position.y = b.from - (b.from - b.p.y) * k * k; g.scale.setScalar(0.5 + 0.5 * Math.min(1, k * 1.5)); continue; }
        g.position.y = b.p.y; g.scale.setScalar(1); b.landed = true; landFx(b);
        if (!CALM && b.t0 > -1) b.landT = now;
      }
      if (b.landT) {
        const q = (now - b.landT) / 0.26;
        if (q < 1) { const sq = Math.sin(q * Math.PI) * 0.16 * (1 - q); g.scale.set(1 + sq, 1 - sq * 1.3, 1 + sq); }
        else { g.scale.setScalar(1); b.landT = 0; }
      }
      // the island bulges a little under the pointer (water stays flat) and hops where it is clicked
      const want = hov && b.p.kind !== 'water' ? 0.3 * Math.exp(-((b.p.x - hov.x) ** 2 + (b.p.z - hov.z) ** 2) / 2.4) : 0;
      b.lift += (want - b.lift) * 0.14;
      let hop = 0; if (b.poke && now >= b.poke) { const q = (now - b.poke) / 0.5; if (q < 1) hop = Math.sin(q * Math.PI) * b.amp * (1 - q * 0.35); else b.poke = 0; }
      g.position.y = b.p.y + b.lift + hop;
    }
    for (let i = coins.length - 1; i >= 0; i--) {
      const c = coins[i], q = (now - c.t0) / 0.8;
      if (q >= 1) { rig.remove(c.m); coins.splice(i, 1); continue; }
      c.m.position.y = c.y0 + (1 - (1 - Math.min(1, q * 1.4)) ** 3) * 1.7; c.m.rotation.y = q * Math.PI * 4; c.m.visible = q < 0.75 || Math.floor(q * 24) % 2 === 0;
    }
    for (let i = fx.length - 1; i >= 0; i--) {
      const f = fx[i]; f.t = now - f.t0;
      if (f.dx !== undefined) { const s = Math.floor(f.t / 0.04); f.m.position.set(f.x0 + f.dx * s / 8, f.y0 + (s < 3 ? s : 6 - s) / 16, f.z0 + f.dz * s / 8); f.m.material.color.set(f.t > 0.12 ? 0xffd34d : 0xffffff); }
      if (f.frames !== undefined && --f.frames < 0) f.t = 9;
      if (f.t > f.life) { rig.remove(f.m); if (f.dx !== undefined) f.m.material.dispose(); fx.splice(i, 1); }
    }
  }

  const coins = [], coinGeo = new THREE.BoxGeometry(0.5, 0.5, 0.12), coinMat = new THREE.MeshBasicMaterial({ color: 0xffd34d, toneMapped: false });
  const ray = new THREE.Raycaster(), ndc = new THREE.Vector2(), ground = new THREE.Plane(new THREE.Vector3(0, 1, 0), -1.5), hitP = new THREE.Vector3();
  let hov = null, ptrDirty = false, ptrIn = false, mascotHop = -9, mascotLift = 0, mBase = null, mJump = null;
  const isUi = t => t && t.closest && t.closest('button, input, a, form, .iw-hand, .iw-dock');
  const toNdc = e => { const r = canvas.getBoundingClientRect(); ndc.set((e.clientX - r.left) / r.width * 2 - 1, -((e.clientY - r.top) / r.height) * 2 + 1); };
  const onMove = e => { if (CALM) return; ptrIn = !isUi(e.target); if (!ptrIn) { hov = null; host.style.cursor = ''; return; } toNdc(e); ptrDirty = true; };
  const onLeave = () => { ptrIn = false; hov = null; host.style.cursor = ''; };
  const onPoke = e => {
    if (CALM || isUi(e.target)) return; toNdc(e); ray.setFromCamera(ndc, camera);
    const hits = ray.intersectObjects(placed.filter(b => b.landed && !b.removing).map(b => b.g), true); if (!hits.length) return;
    let o = hits[0].object; while (o && !o.userData.b) o = o.parent; const b0 = o && o.userData.b; if (!b0) return;
    const now = clock.elapsedTime;
    placed.forEach(b => { if (!b.landed || b.removing) return; const d = Math.hypot(b.p.x - b0.p.x, b.p.z - b0.p.z); if (d < 0.1) { b.poke = now; b.amp = 0.9; } else if (d < 3) { b.poke = now + d * 0.07; b.amp = 0.4 * (1 - d / 3); } });
    let top = b0.p.y; placed.forEach(b => { if (b.p.x === b0.p.x && b.p.z === b0.p.z && !b.removing) top = Math.max(top, b.p.y); });
    const m = new THREE.Mesh(coinGeo, coinMat); m.position.set(b0.p.x, top + 0.9, b0.p.z); rig.add(m); coins.push({ m, t0: now, y0: top + 0.9 });
    // the mascot hops over to the clicked column (land only, not into the water), or just hops if it is already there
    let ground2 = -9; placed.forEach(b => { if (b.p.x === b0.p.x && b.p.z === b0.p.z && !b.removing && isTerrain(b.p) && b.p.kind !== 'water') ground2 = Math.max(ground2, b.p.y); });
    const cur = mBase || plan.spot;
    if (mascot.visible && !mJump && ground2 > -9 && (cur.x !== b0.p.x || cur.z !== b0.p.z)) mJump = { t0: now, from: { ...mascot.position }, to: { x: b0.p.x, y: ground2 + 0.5, z: b0.p.z } };
    else mascotHop = now;
    on('onPoke');
  };
  if (!CALM) { host.addEventListener('pointermove', onMove, { passive: true }); host.addEventListener('pointerleave', onLeave); host.addEventListener('click', onPoke); }
  function updateHover() {
    if (!ptrDirty) return; ptrDirty = false; if (!ptrIn) return;
    ray.setFromCamera(ndc, camera); const ok = ray.ray.intersectPlane(ground, hitP) && Math.hypot(hitP.x, hitP.z) < 5.4 && placed.some(b => b.landed);
    hov = ok ? hitP.clone() : null; host.style.cursor = ok ? 'pointer' : '';
  }

  const mascot = mascotMesh(); mascot.visible = false; rig.add(mascot);
  let mascotAt = -1, view = 0, viewTo = 0, landTimer = 0, goTimer = 0;
  const ptr = { x: 0, y: 0, tx: 0, ty: 0 };
  const onPtr = e => { ptr.tx = e.clientX / innerWidth - 0.5; ptr.ty = e.clientY / innerHeight - 0.5; };
  if (!CALM) addEventListener('pointermove', onPtr, { passive: true });
  function placeCamera(now) {
    const e = ease(view); frameCamera(e);
    const az = Math.PI / 4 * e + ptr.x * (0.1 + 0.35 * e) + (CALM ? 0 : Math.sin(now * 0.25) * 0.14 * e);
    const el = 0.15 + 0.45 * e - ptr.y * 0.05, d = 40;
    camera.position.set(target.x + Math.sin(az) * Math.cos(el) * d, target.y + Math.sin(el) * d, target.z + Math.cos(az) * Math.cos(el) * d);
    camera.lookAt(target); return az;
  }

  // loop: only while the hero is on screen and the tab is visible
  let raf = 0, visible = true, dead = false, waterBeat = -1;
  function loop() {
    raf = 0; if (dead) return; if (!host.isConnected) { api.destroy(); return; } if (!visible || document.hidden) return;
    const raw = clock.getDelta(), now = clock.elapsedTime, dtv = Math.min(raw, 0.25);
    ptr.x += (ptr.tx - ptr.x) * 0.06; ptr.y += (ptr.ty - ptr.y) * 0.06;
    view = viewTo > view ? Math.min(viewTo, view + dtv / 1.4) : Math.max(viewTo, view - dtv / 0.6);
    const az = placeCamera(now);
    updateHover(); animateBlocks(now);
    const beat = Math.floor(now / 0.4) & 1;
    if (beat !== waterBeat) { waterBeat = beat; for (const k in waterTex) if (MATS[k + 'w']) MATS[k + 'w'].map = waterTex[k][beat]; }
    if (mascotAt >= 0 && now >= mascotAt) {
      const s = mBase || plan.spot, k = now - mascotAt, fall = s.y + 5 - 5 * Math.min(1, k / 0.55) ** 2; mascot.visible = true;
      const bump = hov ? 0.3 * Math.exp(-((s.x - hov.x) ** 2 + (s.z - hov.z) ** 2) / 2.4) : 0;
      mascotLift += (bump - mascotLift) * 0.14;
      if (mJump) {
        const q = Math.min(1, (now - mJump.t0) / 0.6), e = q * q * (3 - 2 * q), f = mJump.from, t = mJump.to;
        mascot.position.set(f.x + (t.x - f.x) * e, f.y + (t.y - f.y) * e + Math.sin(q * Math.PI) * 1.5 + mascotLift, f.z + (t.z - f.z) * e);
        if (q >= 1) { mBase = t; mJump = null; }
      } else {
        const ph = (now - mascotHop) / 0.55, extra = (ph >= 0 && ph < 1 ? Math.sin(ph * Math.PI) * 1.1 : 0) + mascotLift;
        mascot.position.set(s.x, fall > s.y ? fall : s.y + (CALM ? 0 : HOP[Math.floor(k / 0.07) % HOP.length]) + extra, s.z);
      }
      mascot.rotation.y = az * 0.85;
    }
    drawSky(now); composer.render(); drawSparks(now);
    raf = requestAnimationFrame(loop);
  }
  const kick = () => { if (!raf && !dead) raf = requestAnimationFrame(loop); };
  const io = new IntersectionObserver(es => { visible = es[0].isIntersecting; if (visible) kick(); }, { threshold: 0.02 }); io.observe(host);
  const onVis = () => { if (!document.hidden) kick(); }; document.addEventListener('visibilitychange', onVis);
  kick();

  function unbuild() { if (built) { built = false; on('onReset'); } viewTo = 0; mascot.visible = false; mascotAt = -1; mBase = null; mJump = null; clearTimeout(landTimer); clearTimeout(goTimer); }
  const api = {
    get built() { return built; },
    setText(text) {
      const k = themeOf(text || ''); if (k !== themeKey) rebuild(k);
      const want = Math.min(weight(text || ''), plan.length);
      let have = live();
      while (have < want) { place(plan[have]); have++; }
      while (have > want) { unplace(); have--; }
      if (want < plan.length && (built || viewTo)) unbuild();
      count();
    },
    finish(instant = false) {
      let have = live(); while (have < plan.length) { place(plan[have], true); have++; } count();
      const go = () => {
        built = true; viewTo = 1; on('onBuilt');
        if (mascotAt < 0 || !mascot.visible && mascotAt < clock.elapsedTime - 2) mascotAt = clock.elapsedTime + (instant ? 0 : 1.1);
        clearTimeout(landTimer); landTimer = setTimeout(() => on('onLanded'), instant ? 0 : 1500);
      };
      clearTimeout(goTimer);
      if (instant || CALM) { view = 1; placed.forEach(b => { b.t0 = -9; }); go(); } else goTimer = setTimeout(go, 650);
    },
    reset() { unbuild(); },
    // a cartridge was picked: ripple straight into the new world (whole plan), the camera stays put; finish() lands the mascot
    swap(text, from) {
      const k = themeOf(text || ''), now = clock.elapsedTime; mascot.visible = false; clearTimeout(landTimer); clearTimeout(goTimer);
      rebuild(k, Infinity, CALM || !from ? 0.2 : 0.42); count();
      if (!CALM && from) {
        const fresh = placed.filter(b => !b.removing && b.p.kind !== 'water');
        for (let i = 0; i < 28 && fresh.length; i++) { const b = fresh[Math.random() * fresh.length | 0]; const t0 = now + i * 0.014; sparks.push({ p: b.p, t0, t1: t0 + 0.5, x0: from.x + (Math.random() - .5) * 40, y0: from.y, arc: 90 + Math.random() * 120, col: colOf(b.p) }); }
      }
      mascotAt = now + (CALM ? 0 : 1.25);
    },
    refit() { resize(); },
    destroy() {
      dead = true; cancelAnimationFrame(raf); ro.disconnect(); io.disconnect(); clearTimeout(landTimer); clearTimeout(goTimer);
      removeEventListener('pointermove', onPtr); document.removeEventListener('visibilitychange', onVis);
      host.removeEventListener('pointermove', onMove); host.removeEventListener('pointerleave', onLeave); host.removeEventListener('click', onPoke); host.style.cursor = '';
      sparkC.remove(); coinGeo.dispose(); coinMat.dispose();
      composer.dispose?.(); renderer.dispose(); renderer.forceContextLoss?.(); skyTex.dispose(); flashGeo.dispose(); pxGeo.dispose(); canvas.remove();
    },
  };
  return api;
}
