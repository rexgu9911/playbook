/* Gamie arcade layer (2026-12-02).
   1. Pixel sprites drawn from tiny maps, served as crisp SVG (inline or data: URLs) and as CSS variables (--spr-*).
   2. A living pixel-art stage drawn on a canvas at a whole-number pixel scale: dithered night sky, moon, far
      mountains, a city with lit windows and an arcade sign, a brick-and-grass floor, coins, a flag and the mascot.
   Everything here is original art made in code; no images are loaded. */
(function () {
  'use strict';
  const PAL = {
    K: '#170f38', W: '#ffffff', Y: '#ffd34d', y: '#d99a1e', O: '#ff7a2f', o: '#d4521a', R: '#ff3b5c', r: '#b8173a',
    P: '#ff5fae', p: '#c22f7c', B: '#4aa8ff', b: '#2266d6', C: '#7fe8ff', G: '#45d36f', g: '#1f8f4a', N: '#9a5232',
    n: '#5e2e18', V: '#3b2e8c', v: '#2a2172', u: '#1f1858', L: '#b9a7ff', l: '#7a64e0', S: '#d6d1ee', s: '#8f88b8', D: '#2b2461', E: '#ffe9a8', M: '#FF5722', m: '#cc3f12', X: '#111113',
  };
  const SPR = {
    racer: [
      'KKKK..........',
      'KYYK.....KKK..',
      '.KK...KKKCCK..',
      '.KRRRRRRRRRRK.',
      'KRRWWRRRRRRRRK',
      'KrRRRRRRRRRRrK',
      '.KKSSKKKKSSKK.',
      '..KsSK..KsSK..',
      '...KK....KK...'],
    blaster: [
      '...KKKK.......',
      '..KGGGGK......',
      '.KLLLLLLKKKKK.',
      'KLWLLLLLKOOOYK',
      'KLLLLLLLKooOYK',
      'KlLLLLLlKKKKK.',
      '.KlLKKKK......',
      '.KLlK.........',
      'KLlK..........',
      'KKKK..........'],
    platform: [
      'KKKKKKKKKKKK',
      'KGGGWGGGGGGK',
      'KGGGGGGGgGGK',
      'KgGgNgGgNgGK',
      'KNgNNNgNNNgK',
      'KNNNnNNNNNNK',
      'KNNNNNNnNNNK',
      'KnNNNNNNNnNK',
      'KNNNNnNNNNNK',
      'KKKKKKKKKKKK'],
    puzzle: [
      '.....KKK.....',
      '....KBCBK....',
      'KKKKKBBBKKKK.',
      'KBCBBBBBBBBK.',
      'KCBBBBBBBBBKK',
      'KBBBBBBBBBBBK',
      'KBBBBBBBBBbBK',
      'KBBBBBBBBBbKK',
      'KBBBBBBBBbbK.',
      'KKKKKKKKKKKK.'],
    note: [
      '....KKKKKKKK',
      '....KPPPPPPK',
      '....KPKKKKPK',
      '....KPK..KPK',
      '....KPK..KPK',
      '....KPK..KPK',
      '..KKKPK.KKPK',
      '.KPPPPKKPPPK',
      'KPWPPPKPWPPK',
      'KPPPPpKPPPpK',
      '.KppK..KppK.',
      '..KK....KK..'],
    taxi: [
      '......KKK.....',
      '.....KWWWK....',
      '...KKKKKKKKK..',
      '..KYKCCKCCKYK.',
      '.KYYKCCKCCKYYK',
      'KYYYYYYYYYYYYK',
      'KYKYKYKYKYKYYK',
      'KyYYYYYYYYYYEK',
      '.KKSSKKKKSSKK.',
      '..KsSK..KsSK..',
      '...KK....KK...'],
    dice: [
      '.KKKKKKK.',
      'KWWWWWWWK',
      'KWKWWWWWK',
      'KWWWWWWWK',
      'KWWWKWWWK',
      'KWWWWWWWK',
      'KWWWWWKWK',
      'KSWWWWWSK',
      '.KKKKKKK.'],
    coin: [
      '..KKKK..',
      '.KYYYYK.',
      'KYEYYyYK',
      'KYEYYyYK',
      'KYEYYyYK',
      'KYYYYyYK',
      '.KyyyyK.',
      '..KKKK..'],
    coin2: [
      '..KKK...',
      '.KYYyK..',
      '.KEYyK..',
      '.KEYyK..',
      '.KEYyK..',
      '.KYYyK..',
      '.KyyyK..',
      '..KKK...'],
    coin3: [
      '...KK...',
      '...KyK..',
      '...KyK..',
      '...KyK..',
      '...KyK..',
      '...KyK..',
      '...KyK..',
      '...KK...'],
    heart: [
      '.KK...KK.',
      'KRRK.KRRK',
      'KRWRKRRRK',
      'KRRRRRRrK',
      '.KRRRRrK.',
      '..KRRrK..',
      '...KrK...',
      '....K....'],
    'heart-empty': [
      '.KK...KK.',
      'KDDK.KDDK',
      'KDDDKDDDK',
      'KDDDDDDDK',
      '.KDDDDDK.',
      '..KDDDK..',
      '...KDK...',
      '....K....'],
    star: [
      '....K....',
      '...KYK...',
      '...KYK...',
      'KKKYEYKKK',
      'KYYYEYYyK',
      '.KYYYYyK.',
      '..KYKyK..',
      '.KYK.KyK.',
      '.KK...KK.'],
    crown: [
      'K...K...K',
      'KK.KYK.KK',
      'KYKYEYKYK',
      'KYYYYYYYK',
      'KYRYYYBYK',
      'KYYYYYYyK',
      'KKKKKKKKK'],
    trophy: [
      'KKKKKKKKK',
      'KYEYYYYyK',
      'KYEYYYYyK',
      '.KYYYYyK.',
      '..KYYyK..',
      '...KyK...',
      '..KKKKK..',
      '..KyyyK..',
      '.KKKKKKK.'],
    gamepad: [
      '.KKKKKKKKKK.',
      'KLLLLLLLLLLK',
      'KLKLLLLLRLLK',
      'KKKKLLLGLYLK',
      'KLKLLLLLBLLK',
      'KlLLLKKLLLlK',
      '.KllK..KllK.',
      '..KK....KK..'],
    flag: [
      'KK....',
      'KGGK..',
      'KGGGGK',
      'KGGGK.',
      'KGK...',
      'KK....',
      'K.....',
      'K.....',
      'K.....',
      'K.....'],
    phone: [
      '.KKKKK.',
      'KSSSSSK',
      'KCCCCCK',
      'KCWCCCK',
      'KCCCCCK',
      'KCCCCCK',
      'KCCCCCK',
      'KSSSSSK',
      'KSSKSSK',
      '.KKKKK.'],
    cloudA: [
      '.......vvvv.............',
      '.....vvVVVVvv...vvvv....',
      '...vvVVVVVVVVvvvVVVVvv..',
      '.vvVVVVVVVVVVVVVVVVVVVv.',
      'vvvvvvvvvvvvvvvvvvvvvvvv',
      '.uuuuuuuuuuuuuuuuuuuuuu.'],
    cloudB: [
      '....vvvv........',
      '..vvVVVVvvvv....',
      '.vVVVVVVVVVVvv..',
      'vvvvvvvvvvvvvvv.',
      '.uuuuuuuuuuuuu..'],
    play: [
      'KK....',
      'KYK...',
      'KYYK..',
      'KYYYK.',
      'KYYK..',
      'KYK...',
      'KK....'],
  };

  // ---------- the mascot (2026-12-03): the brand kit V3 mark (brand/gamie-mark.svg) on a 16x16 grid, rasterised from its own
  // paths: body M (#FF5722), shade m, visor W, eyes X, the three pixel blocks top right. Faces: idle, blink, happy, up, look. ----------
  const BLOB = [
    '..............MM',
    '..............MM',
    '...MMMMM...MM...',
    '..MMMMMMM..MM...',
    '..MMMMMMMMM...MM',
    '.MMMMMMMMMMM..MM',
    '.MMMMMMMMMMMM...',
    '.MMMMWWWWWWWMM..',
    '.MMMWWWXWWXWWMM.',
    '.MMWWWWXWWXWWMMM',
    'MMMWWWWXWWXWWMMM',
    'MMMWWWWWWWWWWMM.',
    'MMMMWWWMMMMMMM..',
    'mMMMMMMMMMMMM...',
    'mmMMMMMMMM......',
    '.mmmmmm.........'];
  const EYE = [[7, 8], [7, 9], [7, 10], [10, 8], [10, 9], [10, 10]];
  function cabinet(expr = 'idle', look = 0) {      // (name kept for the stage API) the mascot's sprite for a face
    const m = BLOB.map(r => r.split(''));
    const px = (x, y, c) => { m[y][x] = c; };
    EYE.forEach(([x, y]) => px(x, y, 'W'));
    const L = look < 0 ? -1 : look > 0 ? 1 : 0;
    if (expr === 'happy') [[6, 9], [7, 8], [8, 9], [9, 9], [10, 8], [11, 9]].forEach(([x, y]) => px(x, y, 'X'));
    else if (expr === 'blink') [6, 7, 10, 11].forEach(x => px(x, 9, 'X'));
    else { const y0 = expr === 'up' ? 7 : 8; [0, 1, 2].forEach(k => { px(7 + L, y0 + k, 'X'); px(10 + L, y0 + k, 'X'); }); }
    return m.map(r => r.join(''));
  }
  SPR.mascot = cabinet('idle', 0);
  const svg = (name, px = 1, cls = '') => {
    const m = SPR[name]; if (!m) return '';
    const w = Math.max(...m.map(r => r.length)), h = m.length; let rects = '';
    m.forEach((row, y) => { let x = 0; while (x < row.length) { const c = row[x]; if (c === '.') { x++; continue; } let run = 1; while (row[x + run] === c) run++; rects += `<rect x="${x}" y="${y}" width="${run}" height="1" fill="${PAL[c]}"/>`; x += run; } });
    return `<svg xmlns="http://www.w3.org/2000/svg" ${cls ? `class="${cls}" ` : ''}viewBox="0 0 ${w} ${h}" width="${w * px}" height="${h * px}" shape-rendering="crispEdges" aria-hidden="true">${rects}</svg>`;
  };
  const cache = {};
  const url = (name, px = 2) => SPR[name] ? (cache[name + px] ||= 'data:image/svg+xml;utf8,' + encodeURIComponent(svg(name, px))) : '';
  // CSS hooks: --spr-crown, --spr-coin, … for backgrounds in the stylesheet
  try { const st = document.documentElement.style; ['crown', 'coin', 'heart', 'star', 'play', 'flag', 'mascot', 'trophy'].forEach(n => st.setProperty(`--spr-${n}`, `url("${url(n, 1)}")`)); } catch {}

  // ---------- tiny 3x5 pixel font for signs drawn into the stage ----------
  const FONT = { A: '010101111101101', R: '110101110101101', C: '011100100100011', D: '110101101101110', E: '111100110100111', G: '011100101101011', M: '101111111101101', I: '111010010010111', P: '110101110100100', L: '100100100100111', Y: '101101010010010', S: '011100010001110', T: '111010010010010', O: '010101101101010', N: '110101101101101', '1': '010110010010111', U: '101101101101111', ' ': '000000000000000', '!': '010010010000010' };

  // ---------- the stage ----------
  const BAYER = [0, 8, 2, 10, 12, 4, 14, 6, 3, 11, 1, 9, 15, 7, 13, 5];
  const hex = c => [parseInt(c.slice(1, 3), 16), parseInt(c.slice(3, 5), 16), parseInt(c.slice(5, 7), 16)];
  function rng(seed) { return () => (seed = (seed * 16807) % 2147483647) / 2147483647; }

  function stage(canvas, opt = {}) {
    const RC = opt.recolor || null, C = h => (RC && RC[h.toLowerCase()]) || h;   // palette swap; no option = the original colours
    const CALM = matchMedia('(prefers-reduced-motion: reduce)').matches;
    const host = canvas.parentElement, ctx = canvas.getContext('2d');
    const strip = opt.mode === 'strip';
    const M = strip ? 0 : 14;                       // extra width on far layers for parallax
    let W = 0, H = 0, PX = 3, L = null, A = null, timer = 0, tick = 0, visible = true, raf = 0;
    let jumpAt = -99, hopAt = -99, happyUntil = -1, pointer = { x: -1, y: -1, n: 0 };

    function layer(w, h) {
      const c = document.createElement('canvas'); c.width = w; c.height = h;
      const o = c.getContext('2d'), img = o.createImageData(w, h), buf = new Uint32Array(img.data.buffer);
      const put = (x, y, col) => { if (x < 0 || y < 0 || x >= w || y >= h) return; const [r_, g_, b_] = typeof col === 'string' ? hex(col) : col; buf[y * w + x] = (255 << 24) | (b_ << 16) | (g_ << 8) | r_; };
      const rect = (x, y, ww, hh, col) => { const k = hex(col); for (let j = 0; j < hh; j++) for (let i = 0; i < ww; i++) put(x + i, y + j, k); };
      return { c, put, rect, done() { o.putImageData(img, 0, 0); return c; } };
    }

    function build() {
      const r = host.getBoundingClientRect(); if (!r.width) return;
      PX = r.width < 700 ? 2 : 3;
      W = Math.ceil(r.width / PX); H = Math.ceil(r.height / PX);
      canvas.width = W; canvas.height = H;
      canvas.style.width = W * PX + 'px'; canvas.style.height = H * PX + 'px';
      const R = rng(opt.seed || 11);
      const ground = strip ? H - 12 : H - 16, horizon = ground - (strip ? 2 : 4);

      // sky: flat bands with a short checker seam between them (cleaner than a full dither)
      const sky = layer(W, H);
      const bands = [C('#0a0820'), C('#0f0b2b'), C('#151036'), C('#1c1444'), C('#251953'), C('#321e62'), C('#45246f'), C('#5e2a79')].map(hex);
      for (let y = 0; y < horizon; y++) {
        const t = Math.pow(y / horizon, strip ? 1 : 1.5) * (bands.length - 1), i = Math.floor(t), fr = t - i, a = bands[i], b = bands[Math.min(i + 1, bands.length - 1)];
        for (let x = 0; x < W; x++) sky.put(x, y, fr > .9 ? (((x + y) & 1) ? b : a) : fr > .78 ? ((!(x & 1) && !(y & 1)) ? b : a) : a);
      }
      const twinkle = [];
      for (let i = 0; i < W * H / 900; i++) {
        const x = Math.floor(R() * W), y = Math.floor(R() * horizon * .62);
        if (!strip && x > W * .26 && x < W * .74 && y > H * .1 && y < H * .34) continue;
        if (R() < .16) twinkle.push([x, y, R() < .3 ? C('#ffe9a8') : C('#ffffff')]); else sky.put(x, y, R() < .6 ? C('#5a4f9e') : C('#c9c1ff'));
      }
      sky.done();

      // moon (its own layer so it drifts a little)
      let moon = null;
      if (!strip) {
        const small = W < 260, mr = small ? 7 : Math.max(9, Math.round(H * .062)), ml = layer(mr * 2 + 5, mr * 2 + 5), c0 = mr + 2;
        for (let y = -mr - 2; y <= mr + 2; y++) for (let x = -mr - 2; x <= mr + 2; x++) {
          const d = Math.sqrt(x * x + y * y);
          if (d <= mr) ml.put(c0 + x, c0 + y, (x + y) > mr * .55 ? C('#ecd38f') : C('#fff3c8'));
          else if (d <= mr + 1.3) ml.put(c0 + x, c0 + y, C('#2e2370'));
        }
        [[-3, -2, 2], [2, 3, 3], [4, -4, 2], [-2, 4, 1]].forEach(([cx, cy, sz]) => ml.rect(c0 + Math.round(cx * mr / 8), c0 + Math.round(cy * mr / 8), sz, sz, C('#e3c67d')));
        moon = { c: ml.done(), x: Math.round(W * (small ? .7 : .1)) - c0, y: (small ? mr + 11 : Math.round(H * .3)) - c0 };
      }

      // far mountains with a lit rim
      const far = layer(W + M * 2, H);
      if (!strip) {
        const mtn = x => Math.round(horizon - 20 - 12 * Math.sin(x * .019 + 1) - 7 * Math.sin(x * .051 + 3) - 3 * Math.sin(x * .13));
        for (let x = 0; x < W + M * 2; x++) { const top = mtn(x); for (let y = top; y < horizon; y++) far.put(x, y, y === top ? C('#4a3596') : (y < top + 2 && mtn(x - 1) > top) ? C('#3b2a80') : C('#261b5e')); }
      }
      far.done();

      // city
      const city = layer(W + M * 2, H), wins = [], sign = { x: 0, y: 0, w: 0 };
      let x = -Math.floor(R() * 6);
      const arcadeAt = strip ? -999 : Math.round(W * .1) + M;
      while (x < W + M * 2) {
        const isArcade = !strip && x <= arcadeAt && x + 20 > arcadeAt && !sign.w;
        const w = isArcade ? 30 : 6 + Math.floor(R() * 12), h = isArcade ? 30 : (strip ? 6 + Math.floor(R() * 14) : 8 + Math.floor(R() * (H * .12)) + (R() < .1 ? Math.floor(H * .06) : 0));
        const top = ground - h, col = isArcade ? C('#2a1a58') : (R() < .5 ? C('#19133f') : C('#1f174b'));
        city.rect(x, top, w, h, col); city.rect(x, top, 1, h, isArcade ? C('#3a2672') : C('#281f5c'));
        if (isArcade) {
          sign.x = x + 2; sign.y = top - 9; sign.w = w - 4;
          city.rect(x + 5, ground - 10, 8, 10, C('#120c30')); city.rect(x + 17, ground - 10, 8, 10, C('#120c30'));
          city.rect(x + 6, ground - 9, 6, 8, C('#3d1f6e')); city.rect(x + 18, ground - 9, 6, 8, C('#3d1f6e'));
          for (let i = 0; i < 4; i++) city.rect(x + 4 + i * 6, top + 8, 4, 3, C('#7fe8ff'));
        } else {
          for (let wy = top + 3; wy < ground - 3; wy += 4) for (let wx = x + 2; wx < x + w - 2; wx += 3) if (R() < .2) { const c = R() < .65 ? C('#ffd34d') : R() < .6 ? C('#ff9e5e') : C('#7fe8ff'); city.rect(wx, wy, 1, 2, c); if (R() < .07) wins.push([wx, wy, c]); }
          if (R() < .28 && h > 16) { city.rect(x + Math.floor(w / 2), top - 5, 1, 5, C('#281f5c')); wins.push([x + Math.floor(w / 2), top - 6, C('#ff3b5c'), 1]); }
        }
        x += w + (R() < .45 ? 2 + Math.floor(R() * 5) : 0);
      }
      city.done();

      // floor and the floating platform (the plane the mascot lives on; it does not shift)
      const floor = layer(W, H);
      for (let gx = 0; gx < W; gx++) { floor.put(gx, ground, C('#5fe68a')); floor.put(gx, ground + 1, (gx % 7 === 3) ? C('#5fe68a') : C('#2fb85c')); floor.put(gx, ground + 2, (gx % 5 === 1) ? C('#2fb85c') : C('#1f8f4a')); }
      for (let y = ground + 3; y < H; y++) for (let gx = 0; gx < W; gx++) {
        const row = Math.floor((y - ground - 3) / 4), inX = (gx + (row % 2 ? 4 : 0)) % 8, inY = (y - ground - 3) % 4;
        floor.put(gx, y, inY === 3 || inX === 7 ? C('#3a1c12') : inY === 0 || inX === 0 ? C('#a5592f') : C('#7a3b22'));
      }
      const coins = [];
      let flag = null, mascot;
      if (!strip) {
        const px = Math.round(W * .74), py = ground - 26;
        for (let i = 0; i < 4; i++) { floor.rect(px + i * 8, py, 8, 6, C('#7a3b22')); floor.rect(px + i * 8, py, 8, 1, C('#a5592f')); floor.rect(px + i * 8 + 7, py, 1, 6, C('#3a1c12')); floor.rect(px + i * 8, py + 5, 8, 1, C('#3a1c12')); }
        [[px + 4, py - 12], [px + 13, py - 15], [px + 22, py - 12], [Math.round(W * .32), ground - 20], [Math.round(W * .32) + 10, ground - 25], [Math.round(W * .32) + 20, ground - 20]].forEach(([cx, cy]) => coins.push({ x: cx, y: cy, at: -1 }));
        flag = [W - 16, ground - 10];
        mascot = { x: Math.round(W * .17), y: ground - BLOB.length };
      } else {
        for (let i = 0; i < Math.floor(W / 40); i++) coins.push({ x: 20 + i * 40, y: ground - 14 - (i % 2) * 4, at: -1 });
        mascot = { x: 0, y: ground - BLOB.length, walk: true };
      }
      floor.done();
      L = { sky: sky.c, moon, far: far.c, city: city.c, floor: floor.c };
      A = { twinkle, wins, sign, coins, flag, mascot, ground, fx: [],
        clouds: strip ? [] : [[W * .06, H * .36, 24], [W * .6, H * .46, 16], [W * .88, H * .3, 24]] };
      draw();
    }

    const sprite = (m, x, y) => { if (typeof m === 'string') m = SPR[m]; if (!m) return; m.forEach((row, j) => { for (let i = 0; i < row.length; i++) { const c = row[i]; if (c === '.') continue; ctx.fillStyle = PAL[c]; ctx.fillRect(Math.round(x + i), Math.round(y + j), 1, 1); } }); };
    const text = (s, x, y, c) => { ctx.fillStyle = c; [...s].forEach((ch, k) => { const g = FONT[ch] || FONT[' ']; for (let i = 0; i < 15; i++) if (g[i] === '1') ctx.fillRect(x + k * 4 + (i % 3), y + Math.floor(i / 3), 1, 1); }); };

    function draw() {
      if (!L) return;
      const t = tick, a = A, px = pointer.n;               // px: pointer across the stage, -1 … 1
      const off = k => Math.round(-px * k);
      ctx.clearRect(0, 0, W, H);
      ctx.drawImage(L.sky, 0, 0);
      if (L.moon) ctx.drawImage(L.moon.c, L.moon.x + off(2), L.moon.y);
      a.twinkle.forEach(([x, y, c], i) => { ctx.fillStyle = c; ctx.fillRect(x, y, 1, 1); if (((t + i * 9) % 30) < 6) { ctx.fillStyle = 'rgba(255,255,255,.4)'; ctx.fillRect(x - 1, y, 1, 1); ctx.fillRect(x + 1, y, 1, 1); ctx.fillRect(x, y - 1, 1, 1); ctx.fillRect(x, y + 1, 1, 1); } });
      a.clouds.forEach(cl => sprite(cl[2] > 20 ? 'cloudA' : 'cloudB', Math.round(((cl[0] + t * .1) % (W + 60)) - 30) + off(3), Math.round(cl[1])));
      if (!strip && t % 180 > 172) { const k = t % 180 - 172, sx = Math.round(W * .62 + k * 7), sy = Math.round(H * .06 + k * 2); ctx.fillStyle = '#fff'; ctx.fillRect(sx, sy, 2, 1); ctx.fillStyle = 'rgba(255,255,255,.35)'; ctx.fillRect(sx - 5, sy - 1, 5, 1); }
      ctx.drawImage(L.far, -M + off(3), 0);
      const cx = -M + off(7);
      ctx.drawImage(L.city, cx, 0);
      a.wins.forEach(([x, y, c, blink], i) => { const on = blink ? (t % 20) < 10 : ((t + i * 17) % 80) > 5; ctx.fillStyle = on ? c : C('#19133f'); ctx.fillRect(x + cx, y, 1, blink ? 1 : 2); });
      if (a.sign.w) {
        const s = a.sign, on = (t % 34) < 30, sx = s.x + cx;
        ctx.fillStyle = C('#120c30'); ctx.fillRect(sx, s.y, s.w, 8);
        ctx.fillStyle = on ? C('#ff5fae') : C('#6b2a5a'); ctx.fillRect(sx, s.y, s.w, 1); ctx.fillRect(sx, s.y + 7, s.w, 1); ctx.fillRect(sx, s.y, 1, 8); ctx.fillRect(sx + s.w - 1, s.y, 1, 8);
        text('ARCADE', sx + Math.round((s.w - 23) / 2), s.y + 2, on ? C('#7fe8ff') : C('#2f5a7a'));
      }
      ctx.drawImage(L.floor, 0, 0);
      const frames = ['coin', 'coin2', 'coin3', 'coin2'];
      a.coins.forEach((c, i) => { if (c.at >= 0 && t - c.at < 70) return; c.at = -1; sprite(frames[Math.floor(t / 3 + i) % 4], c.x, c.y + ((Math.floor(t / 6) + i) % 2)); });
      if (a.flag) sprite('flag', a.flag[0], a.flag[1]);
      // the mascot: blinks, looks at the pointer, hops while you type, jumps when asked
      const m = a.mascot;
      let mx = m.x, look = 0;
      if (m.walk) mx = (t * .7) % (W + 40) - 20;
      else if (pointer.x >= 0) look = pointer.x < mx - 4 ? -1 : pointer.x > mx + 20 ? 1 : 0;
      const kj = t - jumpAt, kh = t - hopAt;
      const lift = kj >= 0 && kj < 9 ? Math.round(Math.sin(kj / 9 * Math.PI) * 20) : kh >= 0 && kh < 3 ? [2, 3, 1][kh] : 0;
      const expr = t <= happyUntil || lift > 6 ? 'happy' : (t % 46 < 2 ? 'blink' : (opt.typing && opt.typing() ? 'up' : 'idle'));
      sprite(cabinet(expr, m.walk ? 1 : look), mx, m.y - lift - (lift || m.walk ? 0 : (Math.floor(t / 10) % 2)));
      // pickup sparkles and +1
      a.fx = a.fx.filter(f => t - f.at < 8);
      a.fx.forEach(f => { const k = t - f.at, s = k < 2 ? 1 : k < 4 ? 3 : 5; ctx.fillStyle = k < 4 ? '#fff' : C('#ffd34d'); ctx.fillRect(f.x + 3 - s, f.y + 3, 1, 1); ctx.fillRect(f.x + 3 + s, f.y + 3, 1, 1); ctx.fillRect(f.x + 3, f.y + 3 - s, 1, 1); ctx.fillRect(f.x + 3, f.y + 3 + s, 1, 1); text('+1', f.x - 1, f.y - 6 - k, C('#ffd34d')); });
    }
    FONT['+'] = '000010111010000';

    const paint = () => { if (!raf) raf = requestAnimationFrame(() => { raf = 0; draw(); }); };
    const loop = () => { tick++; draw(); };
    const start = () => { if (CALM || timer || !visible || document.hidden) return; timer = setInterval(loop, 100); };
    const stop = () => { clearInterval(timer); timer = 0; };
    const burstTicks = n => { if (timer) return; let k = 0; const f = setInterval(() => { tick++; draw(); if (++k > n) clearInterval(f); }, 60); };

    // pointer: parallax and the mascot's eyes; click: pick up a coin, or make the mascot jump
    const toStage = e => { const r = canvas.getBoundingClientRect(); return { x: (e.clientX - r.left) / PX, y: (e.clientY - r.top) / PX, r }; };
    const onMove = e => {
      const hr = host.getBoundingClientRect(); if (e.clientY < hr.top - 200 || e.clientY > hr.bottom + 200) return;
      const p = toStage(e); pointer = { x: p.x, y: p.y, n: Math.max(-1, Math.min(1, (e.clientX - hr.left) / hr.width * 2 - 1)) };
      const hit = A && A.coins.some(c => c.at < 0 && Math.abs(p.x - c.x - 4) < 7 && Math.abs(p.y - c.y - 4) < 7);
      canvas.style.cursor = hit ? 'pointer' : '';
      if (!CALM) paint();
    };
    const onDown = e => {
      if (!A) return;
      const p = toStage(e), c = A.coins.find(c => c.at < 0 && Math.abs(p.x - c.x - 4) < 7 && Math.abs(p.y - c.y - 4) < 7);
      if (c) {
        c.at = tick; A.fx.push({ x: c.x, y: c.y, at: tick }); happyUntil = tick + 12;
        let n = 0; try { n = (+localStorage.getItem('pb-coins') || 0) + 1; localStorage.setItem('pb-coins', n); } catch {}
        dispatchEvent(new CustomEvent('gamie:coin', { detail: { total: n } }));
      } else jumpAt = tick;
      burstTicks(12);
    };
    addEventListener('pointermove', onMove, { passive: true });
    canvas.addEventListener('pointerdown', onDown);
    build(); start();
    let rz; const ro = new ResizeObserver(() => { clearTimeout(rz); rz = setTimeout(build, 120); }); ro.observe(host);
    const io = new IntersectionObserver(es => { visible = es[0].isIntersecting; visible ? start() : stop(); }); io.observe(host);
    const vis = () => (document.hidden ? stop() : start()); document.addEventListener('visibilitychange', vis);
    return {
      jump() { jumpAt = tick; happyUntil = tick + 14; burstTicks(12); },
      hop() { if (tick - hopAt > 2) { hopAt = tick; burstTicks(3); } },
      destroy() { stop(); ro.disconnect(); io.disconnect(); document.removeEventListener('visibilitychange', vis); removeEventListener('pointermove', onMove); },
    };
  }

  // ---------- the crew (docs/DESIGN.md v6 §3): one play-button body on a 16×16 grid, a colour and a prop per genre ----------
  // Ported as-is from research_notes/设计学习/prototypes/p14-brand (sprite(), CREW). States: idle, working, blink, done.
  const CREW = { gamie: '#ff5a1f', racer: '#ff3d57', ops: '#8ea4be', hopper: '#7bd23c', blocks: '#3da5ff', beat: '#f052c8', cabby: '#ffc43d' };
  const BODY16 = [[4, 3, 6], [5, 2, 8], [6, 2, 10], [7, 2, 12], [8, 2, 13], [9, 2, 13], [10, 2, 12], [11, 2, 10], [12, 2, 8], [13, 3, 6]];
  function crewMap(id, state) {
    const m = Array.from({ length: 16 }, () => Array(16).fill('.'));
    const put = (x, y, c) => { if (x >= 0 && x < 16 && y >= 0 && y < 16) m[y][x] = c; };
    const rect = (x, y, w, h, c) => { for (let j = 0; j < h; j++) for (let i = 0; i < w; i++) put(x + i, y + j, c); };
    BODY16.forEach(([y, a, b]) => { for (let x = a; x <= b; x++) put(x, y, 'b'); });
    rect(2, 15, 3, 1, 'b'); rect(6, 15, 3, 1, 'b');
    if (id === 'racer') { rect(4, 0, 1, 4, 'w'); [[5, 0, 'w'], [6, 0, 'i'], [7, 0, 'w'], [8, 0, 'i'], [5, 1, 'i'], [6, 1, 'w'], [7, 1, 'i'], [8, 1, 'w']].forEach(([x, y, c]) => put(x, y, c)); }
    if (id === 'ops') { rect(4, 1, 1, 3, 'w'); put(4, 0, 'r'); }
    if (id === 'hopper') { rect(5, 1, 1, 3, 'l'); put(3, 1, 'l'); put(4, 1, 'l'); put(3, 0, 'l'); put(6, 0, 'l'); put(7, 0, 'l'); put(6, 1, 'l'); }
    if (id === 'blocks') { rect(4, 0, 3, 3, 'w'); put(5, 1, 'b'); put(8, 1, 'w'); put(8, 2, 'w'); }
    if (id === 'beat') { rect(8, 2, 2, 2, 'w'); rect(10, 0, 1, 4, 'w'); put(11, 0, 'w'); put(12, 1, 'w'); }
    if (id === 'cabby') { rect(3, 3, 4, 1, 'w'); rect(4, 2, 2, 1, 'o'); }
    if (id === 'ops') {
      rect(4, 6, 7, 3, 'i');
      if (state === 'idle') { put(6, 7, 'r'); put(9, 7, 'r'); }
      if (state === 'working') { put(7, 7, 'r'); put(10, 7, 'r'); put(8, 7, 'r'); }
      if (state === 'blink') { put(6, 8, 'r'); put(9, 8, 'r'); }
      if (state === 'done') [[5, 8], [6, 7], [7, 8], [8, 8], [9, 7], [10, 8]].forEach(([x, y]) => put(x, y, 'r'));
    } else {
      if (state === 'idle') { rect(5, 6, 2, 3, 'i'); rect(8, 6, 2, 3, 'i'); put(6, 6, 'w'); put(9, 6, 'w'); }
      if (state === 'working') { rect(6, 7, 2, 2, 'i'); rect(9, 7, 2, 2, 'i'); put(7, 7, 'w'); put(10, 7, 'w'); }
      if (state === 'blink') { rect(5, 8, 2, 1, 'i'); rect(8, 8, 2, 1, 'i'); }
      if (state === 'done') [[4, 8], [5, 7], [6, 8], [8, 8], [9, 7], [10, 8]].forEach(([x, y]) => put(x, y, 'i'));
    }
    if (state === 'done') [[12, 4], [13, 5], [14, 4], [15, 3]].forEach(([x, y]) => put(x, y, 'k'));
    if (state === 'working' && id !== 'beat') { put(13, 2, 'k'); put(14, 1, 'k'); }
    return m;
  }
  // crew('racer', 'idle', 2) → an SVG string, drawn at a whole-number scale only
  function crew(id, state = 'idle', px = 2) {
    const c = CREW[id] || CREW.gamie, pal = { b: c, i: '#0c0c0e', w: '#f2f2ee', r: '#ff3d57', l: '#d7f7a0', o: '#ff5a1f', k: '#f2f2ee' };
    const m = crewMap(id, state); let r = '';
    m.forEach((row, y) => { let x = 0; while (x < 16) { const ch = row[x]; if (ch === '.') { x++; continue; } let n = 1; while (row[x + n] === ch) n++; r += `<rect x="${x}" y="${y}" width="${n}" height="1" fill="${pal[ch]}"/>`; x += n; } });
    return `<svg xmlns="http://www.w3.org/2000/svg" class="crew" viewBox="0 0 16 16" width="${16 * px}" height="${16 * px}" shape-rendering="crispEdges" aria-hidden="true">${r}</svg>`;
  }

  window.GamieArcade = { svg, url, stage, cabinet, crew, CREW, has: n => !!SPR[n] };
})();
