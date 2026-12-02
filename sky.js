// Gamie world skies (2026-12-03). One pixel sky per world: a dithered gradient, a soft glow, two hill silhouettes, a few
// dim stars, clouds drifting slowly; a world change cross-fades the old sky into the new. Shared by the intro island
// (world.js draws it as the three.js background) and the home hero (a plain 2D canvas, no three.js). No dependencies.

// the sky of each world: gradient top / middle / bottom, the glow behind the island, two hill colours, clouds;
// ink = the headline colour that goes with the world (a lighter, readable take on its glow)
export const SKY = {
  meadow: { top: '#06060c', mid: '#110e22', bot: '#1f1a3c', glow: '#5a4fb4', hill: ['#120f28', '#1a1638'], cloud: '#2a2450', moon: true, ink: '#bdb4ff' },
  racer:  { top: '#080614', mid: '#24102f', bot: '#4e1c3c', glow: '#ff7a45', hill: ['#200c26', '#30122e'], cloud: '#5a2440', ink: '#ffa47a' },
  forest: { top: '#040a0a', mid: '#0b1d1a', bot: '#14322a', glow: '#3fae7a', hill: ['#081814', '#0e261f'], cloud: '#1a362e', moon: true, ink: '#8fe3b4' },
  snow:   { top: '#050914', mid: '#111d3c', bot: '#26395f', glow: '#a6d4ff', hill: ['#14213c', '#1c2d4e'], cloud: '#30496e', moon: true, ink: '#cfe6ff' },
  city:   { top: '#07050d', mid: '#1a0e2a', bot: '#341442', glow: '#ff5fae', hill: ['#170b24', '#221032'], cloud: '#361a48', ink: '#ffa2d2' },
  quest:  { top: '#080614', mid: '#1f1430', bot: '#3c2444', glow: '#ffcf5a', hill: ['#1a1128', '#261a36'], cloud: '#44304c', moon: true, ink: '#ffd77a' },
  blocks: { top: '#040a12', mid: '#0d1f32', bot: '#1a3854', glow: '#56b0ff', hill: ['#0c1a2a', '#122438'], cloud: '#223e58', moon: true, ink: '#9fd0ff' },
  ops:    { top: '#0b0805', mid: '#261a10', bot: '#432e1c', glow: '#e8a55c', hill: ['#1e160c', '#2a2016'], cloud: '#4a3624', ink: '#f2c48e' },
  dj:     { top: '#090311', mid: '#200932', bot: '#3e0e46', glow: '#ff45d4', hill: ['#1a0826', '#260c34'], cloud: '#44184f', ink: '#ffa0ea' },
  beach:  { top: '#050e17', mid: '#102e3e', bot: '#20545e', glow: '#ffd08a', hill: ['#0e2a36', '#143846'], cloud: '#2a5866', moon: true, ink: '#ffdaa6' },
};

const hash = s => [...s].reduce((h, ch) => (Math.imul(h, 31) + ch.charCodeAt(0)) >>> 0, 7);
const rng = seed => { let s = seed >>> 0 || 1; return () => (s = (Math.imul(s, 1664525) + 1013904223) >>> 0) / 4294967296; };
const BAYER = [0, 8, 2, 10, 12, 4, 14, 6, 3, 11, 1, 9, 15, 7, 13, 5];
const hex = h => [parseInt(h.slice(1, 3), 16), parseInt(h.slice(3, 5), 16), parseInt(h.slice(5, 7), 16)];
const mix = (a, b, t) => [a[0] + (b[0] - a[0]) * t, a[1] + (b[1] - a[1]) * t, a[2] + (b[2] - a[2]) * t];
const css = c => `rgb(${c[0] | 0},${c[1] | 0},${c[2] | 0})`;

// skyLayer(opt) -> { canvas, key, size(rw, rh), set(key, now), draw(now) }
// The canvas is drawn at 1 texel = 1 screen pixel block (rw x rh); scale it up with image-rendering: pixelated.
// opt.cy(): where the glow sits, as a fraction of the height (default 0.42); opt.calm: no cross-fade;
// opt.moon(narrow) -> [x, y] fractions: where the moon goes in worlds that have one.
export function skyLayer(opt = {}) {
  const canvas = document.createElement('canvas'), ctx = canvas.getContext('2d');
  let RW = 1, RH = 1, key = opt.key && SKY[opt.key] ? opt.key : 'meadow', now0 = null, prev = null, fadeAt = -9, tick = -1;
  const cyOf = () => { try { return opt.cy ? opt.cy() : 0.42; } catch { return 0.42; } };
  function paint(k) {
    const P = SKY[k] || SKY.meadow, cv = document.createElement('canvas'); cv.width = RW; cv.height = RH;
    const o = cv.getContext('2d'), img = o.createImageData(RW, RH), d = img.data;
    const top = hex(P.top), mid = hex(P.mid), bot = hex(P.bot), glow = hex(P.glow), horizon = Math.round(RH * 0.84);
    const cx = RW / 2, cy = RH * cyOf(), rx = Math.max(60, RW * 0.3), ry = Math.max(40, RH * 0.27), L = 9;
    for (let y = 0; y < RH; y++) for (let x = 0; x < RW; x++) {
      const t = Math.min(1, y / horizon), th = BAYER[(y & 3) * 4 + (x & 3)] / 16;
      const band = Math.floor(t * L + th) / L;                                    // dithered steps, not a smooth CSS gradient
      let c = band < 0.62 ? mix(top, mid, band / 0.62) : mix(mid, bot, (band - 0.62) / 0.38);
      const dx = (x - cx) / rx, dy = (y - cy) / ry, g = Math.max(0, 1 - Math.sqrt(dx * dx + dy * dy));
      if (g > 0) c = mix(c, glow, Math.floor((g * g * 0.3) * 6 + th) / 6);       // the halo, in 6 dithered rings
      const i = (y * RW + x) * 4; d[i] = c[0]; d[i + 1] = c[1]; d[i + 2] = c[2]; d[i + 3] = 255;
    }
    o.putImageData(img, 0, 0);
    // hills: a far layer with a lit rim, a near layer, solid ground under the horizon
    const far = hex(P.hill[1]), near = hex(P.hill[0]), rim = mix(far, glow, 0.35), R = rng(hash(k) + RW);
    const p1 = R() * 6, p2 = R() * 6;
    for (let x = 0; x < RW; x++) {
      const h1 = horizon - Math.round(18 + Math.sin(x * 0.021 + p1) * 9 + Math.sin(x * 0.067 + p2) * 4);
      o.fillStyle = css(far); o.fillRect(x, h1, 1, RH - h1); o.fillStyle = css(rim); o.fillRect(x, h1, 1, 1);
      const h2 = horizon - Math.round(6 + Math.sin(x * 0.034 + p2) * 5 + Math.sin(x * 0.11 + p1) * 2);
      o.fillStyle = css(near); o.fillRect(x, h2, 1, RH - h2);
    }
    if (P.moon) {
      const nar = RW < 300, at = (opt.moon && opt.moon(nar)) || (nar ? [.84, .3] : [.14, .22]);
      const mr = nar ? 5 : 7, mx = Math.round(RW * at[0]), my = Math.round(RH * at[1]);
      for (let y = -mr - 1; y <= mr + 1; y++) for (let x = -mr - 1; x <= mr + 1; x++) { const q = Math.hypot(x, y); if (q <= mr) { o.fillStyle = (x + y) > mr * .5 ? '#d9c995' : '#efe3bd'; o.fillRect(mx + x, my + y, 1, 1); } }
    }
    // stars: few, dim, only high up and away from the glow
    const st = []; for (let i = 0; i < RW * RH / 1500; i++) { const x = R() * RW | 0, y = R() * horizon * 0.55 | 0; const dx = (x - cx) / rx, dy = (y - cy) / ry; if (dx * dx + dy * dy < 0.8) continue; st.push([x, y, R() < .25 ? '#e9dcb4' : '#b9b4d8', R() * 90 | 0]); }
    const cl = []; for (let i = 0; i < 6; i++) cl.push({ x0: R() * RW, y: Math.round(RH * (0.14 + R() * 0.34)), w: 16 + (R() * 26 | 0), v: 0.8 + R() * 2.2, far: i < 3 });
    return { cv, st, cl, cloud: hex(P.cloud), glow };
  }
  function layer(L, now, alpha) {
    ctx.globalAlpha = alpha; ctx.drawImage(L.cv, 0, 0);
    const t = Math.floor(now * 20);
    L.st.forEach(([x, y, c, ph]) => { const k = (t + ph) % 90; if (k < 6) return; ctx.fillStyle = c; ctx.globalAlpha = alpha * (k > 84 ? 1 : 0.55); ctx.fillRect(x, y, 1, 1); });
    L.cl.forEach(c => {
      const span = RW + c.w * 2, x = Math.round(((c.x0 + now * c.v * (c.far ? 0.6 : 1)) % span) - c.w), col = mix(L.cloud, L.glow, c.far ? 0.08 : 0.22);
      ctx.globalAlpha = alpha * (c.far ? 0.45 : 0.7); ctx.fillStyle = css(col);
      ctx.fillRect(x, c.y, c.w, 3); ctx.fillRect(x + 3, c.y - 2, c.w - 8, 2); ctx.fillRect(x + 7, c.y - 4, Math.max(4, c.w - 18), 2);
      ctx.fillStyle = css(mix(col, L.glow, 0.35)); ctx.fillRect(x + 7, c.y - 4, Math.max(4, c.w - 18), 1);
    });
    ctx.globalAlpha = 1;
  }
  const api = {
    canvas,
    get key() { return key; },
    // repaint at a new size (also after the glow position changed); returns true when the canvas element was resized
    size(rw, rh) {
      const grew = canvas.width !== rw || canvas.height !== rh;
      RW = Math.max(1, rw | 0); RH = Math.max(1, rh | 0);
      if (grew) { canvas.width = RW; canvas.height = RH; }
      now0 = paint(key); prev = null; tick = -1;
      return grew;
    },
    set(k, now = 0) {
      if (!SKY[k]) k = 'meadow';
      if (k === key || !now0) { key = k; return; }
      key = k; const old = now0; now0 = paint(k); tick = -1;
      if (opt.calm) { prev = null; return; }
      prev = old; fadeAt = now;
    },
    // draws at 20 fps; returns true when the canvas changed
    draw(now) {
      const t = Math.floor(now * 20); if (t === tick || !now0) return false; tick = t;
      const k = prev ? Math.min(1, (now - fadeAt) / 1.2) : 1;
      if (prev && k < 1) { layer(prev, now, 1); layer(now0, now, k * k * (3 - 2 * k)); } else { prev = null; layer(now0, now, 1); }
      return true;
    },
  };
  return api;
}

// mountSky(host, opt): a self-running sky filling `host` (used where there is no three.js scene, like the home hero).
// Returns { set(key), destroy() }. Pauses while off screen or when the tab is hidden; a calm sky draws once per change.
export function mountSky(host, opt = {}) {
  const S = skyLayer(opt), c = S.canvas; c.className = 'gsky'; c.setAttribute('aria-hidden', 'true'); host.prepend(c);
  let raf = 0, seen = true, dead = false, PX = 3;
  const t0 = performance.now(), now = () => (performance.now() - t0) / 1000;
  const resize = () => {
    const w = Math.max(1, host.clientWidth), h = Math.max(1, host.clientHeight);
    PX = w < 700 ? 2 : 3; S.size(Math.ceil(w / PX), Math.ceil(h / PX));
    c.style.width = Math.ceil(w / PX) * PX + 'px'; c.style.height = Math.ceil(h / PX) * PX + 'px';
    S.draw(now());
  };
  const loop = () => { raf = 0; if (dead || !seen || document.hidden) return; S.draw(now()); if (!opt.calm) raf = requestAnimationFrame(loop); };
  const kick = () => { if (!raf && !dead) raf = requestAnimationFrame(loop); };
  const ro = new ResizeObserver(resize); ro.observe(host); resize();
  const io = new IntersectionObserver(es => { seen = es[0].isIntersecting; if (seen) kick(); }); io.observe(host);
  const vis = () => kick(); document.addEventListener('visibilitychange', vis);
  kick();
  return {
    set(k) { S.set(k, now()); if (opt.calm) S.draw(now() + 1); kick(); },
    destroy() { dead = true; cancelAnimationFrame(raf); ro.disconnect(); io.disconnect(); document.removeEventListener('visibilitychange', vis); c.remove(); },
  };
}
