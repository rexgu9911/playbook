// Gamie playable wordmark (2026-12-03, prototype p26). Loaded on demand by app.js for the home page.
// mount(host, hint, { zh, calm }) draws the logo into host and the controls hint into hint; returns { destroy, cheer }.
// Needs window.GamieArcade (arcade.js) for the pixel mascot and coin sprites.
// ---------- the logo you can play ----------
// The real wordmark (the i is the joystick). Every letter is drawn N+1 times: grey copies behind it make a 3D block whose
// depth leans away from the cursor (Kimi's pull), the letter under the cursor pulls out further and lifts. The joystick can
// be dragged (or pushed with the arrow keys) to run a tiny Gamie across the tops of the letters; click the ball or press
// space to jump, drop into the i's pit and hop out, grab the coins. Left alone, the little one plays by itself.
export function mount(host, hint, opt = {}) {
  if (!host || !window.GamieArcade) return null;
  const ZH = !!opt.zh, CALM = !!opt.calm, T = (en, zh) => (ZH ? zh : en);
  const $ = s => host.querySelector(s);
  const NS = 'http://www.w3.org/2000/svg';
  const LET = {
    g: '<circle cx="24.5" cy="75" r="18"/><path d="M42.5 50 V103 A18 18 0 0 1 24.5 121 H18.5" stroke-linecap="round"/>',
    a: '<circle cx="80.5" cy="75" r="18"/><line x1="98.5" y1="50" x2="98.5" y2="100"/>',
    m: '<path d="M119.5 100 V50 M119.5 72 A17 17 0 0 1 153.5 72 V100 M153.5 72 A17 17 0 0 1 187.5 72 V100"/>',
    ib: '<rect x="198.5" y="91" width="25" height="10" rx="5" style="fill:var(--ball,#FF5722);stroke-width:var(--fsw,0)"/>',
    is: '<line x1="211" y1="93" x2="211" y2="60" stroke-linecap="round" style="stroke:var(--ball,#FF5722)"/><circle cx="211" cy="37" r="12" style="fill:var(--ball,#FF5722);stroke-width:var(--fsw,0)"/><path d="M204.2 36.5 A7 7 0 0 1 209.5 30.6" style="stroke:var(--gloss,transparent);stroke-width:2.6" stroke-linecap="round"/>',
    e: '<path d="M277.505 80 A25.5 25.5 0 1 0 261.222 98.962 A7.5 7.5 0 0 0 256.091 84.867 A10.5 10.5 0 1 1 261.733 80 Z" fill="currentColor" style="stroke-width:var(--fsw,0)"/><rect x="238" y="72" width="29" height="8" fill="currentColor" style="stroke-width:var(--fsw,0)"/>',
  };
  const KEYS = ['g', 'a', 'm', 'ib', 'is', 'e'];
  const CX = { g: 25, a: 80, m: 153, ib: 211, is: 211, e: 255 }, SPAN = { g: [-4, 52], a: [52, 109], m: [109, 196], ib: [196, 229], is: [196, 229], e: [229, 282] };
  // Kimi's block: a white face, a solid slab the colour of the page behind it, and the back face drawn as a thin outline
  const N = 8, SLAB = '#222221', LINE = 'rgba(255,255,255,.4)';
  const sp = GamieArcade.svg('mascot', 1), mw = +(/width="(\d+)"/.exec(sp) || [0, 14])[1], mh = +(/height="(\d+)"/.exec(sp) || [0, 12])[1];
  const RW = 15, RH = RW * mh / mw;
  let html = `<svg viewBox="-16 4 312 132" role="img" aria-label="Gamie"><defs>${KEYS.map(k => `<g id="pm-${k}" fill="none" stroke="currentColor" style="stroke-width:var(--sw,15)">${LET[k]}</g>`).join('')}</defs>`;
  const layer = (k, style) => `<g class="layer" data-k="${k}" style="${style}">${KEYS.map(key => `<g class="lt" data-l="${key}"><use href="#pm-${key}"/></g>`).join('')}</g>`;
  html += layer(N, `color:${LINE};--ball:${LINE};--sw:17.6;--fsw:2.6`) + layer(N, `color:${SLAB};--ball:${SLAB};--sw:12.4;--fsw:0`);
  for (let k = N - 1; k >= 1; k--) html += layer(k, `color:${SLAB};--ball:${SLAB}`);
  html += layer(0, 'color:#EDEDED;--ball:#FF5722;--gloss:#fff');
  html += `<g id="pm-coins"></g><g id="pm-fx"></g><image id="pm-run" href="${GamieArcade.url('mascot', 1)}" width="${RW}" height="${RH}"/>`;
  html += `<circle class="ball" cx="211" cy="36" r="17" fill="transparent"/></svg>`;
  host.innerHTML = html;
  const svg = $('svg'), run = $('#pm-run'), coinsG = $('#pm-coins'), fxG = $('#pm-fx'), ballHit = $('.ball');
  const nodes = KEYS.map(key => ({ key, els: [...host.querySelectorAll(`.lt[data-l="${key}"]`)].map(el => ({ el, k: +el.parentNode.dataset.k })), dx: -1.1, dy: -1.1, lift: 0, lv: 0, sq: 1, sv: 0 }));
  const byKey = Object.fromEntries(nodes.map(n => [n.key, n]));
  // pointer in svg units
  const toSvg = e => { const p = svg.createSVGPoint(); p.x = e.clientX; p.y = e.clientY; return p.matrixTransform(svg.getScreenCTM().inverse()); };
  let ptr = null, hoverKey = null, lastInput = -1e9, drag = null, angle = 0, av = 0, dir = 0, jumpQ = false, coins = 0, focusMark = false;
  host.addEventListener('pointermove', e => { ptr = toSvg(e); hoverKey = KEYS.find(k => k !== 'is' && k !== 'ib' && ptr.x >= SPAN[k][0] && ptr.x < SPAN[k][1] && ptr.y > 40 && ptr.y < 125) || (Math.hypot(ptr.x - 211, ptr.y - 50) < 34 ? 'is' : null); if (drag) { const a = Math.atan2(ptr.x - 211, 96 - ptr.y) * 180 / Math.PI; angle = Math.max(-34, Math.min(52, a)); drag.moved = drag.moved || Math.abs(a - drag.a0) > 4; lastInput = now(); } });
  host.addEventListener('pointerleave', () => { ptr = null; hoverKey = null; });
  host.addEventListener('pointerenter', () => { focusMark = true; });
  ballHit.addEventListener('pointerdown', e => { e.preventDefault(); ballHit.setPointerCapture(e.pointerId); const p = toSvg(e); drag = { a0: Math.atan2(p.x - 211, 96 - p.y) * 180 / Math.PI, moved: false }; host.classList.add('dragging'); lastInput = now(); });
  ballHit.addEventListener('pointerup', () => { if (drag && !drag.moved) jumpQ = true; drag = null; host.classList.remove('dragging'); });
  host.addEventListener('click', e => { const l = e.target.closest('.lt'); if (!l || e.target === ballHit) return; const n = byKey[l.dataset.l]; n.lv = -3.4; n.sv = -.06; lastInput = now(); if (r.ground && r.on === n.key) r.vy = -4.2; });
  // keys: arrows / A D to run, space / up / W to jump; only while the page is not typing and the logo is the thing in play
  const keys = new Set();
  const onKey = e => {
    if (e.target.closest && e.target.closest('textarea, input, select, [contenteditable]')) return;
    const k = e.key.toLowerCase();
    if (['arrowleft', 'arrowright', 'a', 'd'].includes(k)) { keys.add(k); lastInput = now(); focusMark = true; }
    if ([' ', 'arrowup', 'w'].includes(k) && focusMark && scrollY < 300) { e.preventDefault(); jumpQ = true; lastInput = now(); }
  };
  const onKeyUp = e => keys.delete(e.key.toLowerCase());
  addEventListener('keydown', onKey); addEventListener('keyup', onKeyUp);
  // the runner
  const r = { x: 30, y: 49.5, vx: 0, vy: 0, ground: true, on: 'g', face: 1 };
  const floorAt = x => (x >= 196 && x <= 229) ? 92 : 49.5;
  const letterAt = x => KEYS.find(k => k !== 'is' && x >= SPAN[k][0] && x < SPAN[k][1]);
  // coins over the letters
  const COIN = GamieArcade.url('coin', 1), cspots = [[25, 26], [80, 26], [140, 22], [212, 74], [256, 24]];
  const cs = cspots.map(([x, y]) => { const im = document.createElementNS(NS, 'image'); im.setAttribute('href', COIN); im.setAttribute('width', 8); im.setAttribute('height', 8); coinsG.appendChild(im); return { x, y, im, gone: 0 }; });
  const fx = [];
  const puff = (x, y, col, n) => { for (let i = 0; i < n; i++) { const el = document.createElementNS(NS, 'rect'); el.setAttribute('width', 2); el.setAttribute('height', 2); el.setAttribute('fill', col); fxG.appendChild(el); const a = Math.random() * 6.28, v = .6 + Math.random() * 1.6; fx.push({ el, x, y, vx: Math.cos(a) * v, vy: Math.sin(a) * v - 1, t: 0 }); } };
  const TOUCH = matchMedia('(pointer: coarse)').matches;
  const setHint = () => { hint.innerHTML = coins ? `${T('COINS', '金币')} <b>× ${coins}</b>` : TOUCH ? T('DRAG THE <b>JOYSTICK</b> · TAP THE BALL TO JUMP', '拖动<b>摇杆</b> · 点一下球起跳') : T('DRAG THE <b>JOYSTICK</b> · <span class="k">←</span><span class="k">→</span> · <span class="k">SPACE</span>', '拖动<b>摇杆</b> · <span class="k">←</span><span class="k">→</span> 移动 · <span class="k">空格</span> 跳'); };
  setHint();
  const now = () => performance.now();
  let last = now(), seen = true, t = 0;
  new IntersectionObserver(es => { seen = es[0].isIntersecting; }).observe(host);
  let dead = false;
  function frame() {
    if (dead || !host.isConnected) { dead = true; removeEventListener('keydown', onKey); removeEventListener('keyup', onKeyUp); return; }
    requestAnimationFrame(frame);
    const tn = now(), dt = Math.min(2.5, (tn - last) / 16.67); last = tn; if (!seen || document.hidden) return; t += dt;
    const auto = !CALM && tn - lastInput > 4000;
    // input: keys > joystick > autoplay
    dir = (keys.has('arrowleft') || keys.has('a') ? -1 : 0) + (keys.has('arrowright') || keys.has('d') ? 1 : 0);
    let want = dir;
    if (drag) want = Math.max(-1, Math.min(1, angle / 26));
    else if (!dir && auto) { if (r.x > 266) r.face = -1; if (r.x < 12) r.face = 1; want = r.face * .55; if (r.ground && r.y > 60) jumpQ = true; }
    // the joystick springs back, or leans with the keys / autoplay
    if (!drag) { const target = want * 24; av += (target - angle) * .18 * dt; av *= Math.pow(.78, dt); angle += av * dt; }
    // runner physics
    r.vx += (want * 1.7 - r.vx) * Math.min(1, .2 * dt); if (Math.abs(want) > .05) r.face = Math.sign(want);
    if (jumpQ && r.ground) { r.vy = -6.6; r.ground = false; puff(r.x, r.y, '#9a9a98', 4); }
    jumpQ = false;
    r.vy += .32 * dt; r.x += r.vx * dt; r.y += r.vy * dt;
    if (r.y > 52) r.x = Math.max(196 + 6, Math.min(229 - 6, r.x));          // inside the pit: its walls hold you
    r.x = Math.max(4, Math.min(276, r.x));
    const fl = floorAt(r.x);
    if (r.vy >= 0 && r.y >= fl && r.y - r.vy * dt <= fl + 1) { if (!r.ground) { const lk = fl > 60 ? 'ib' : letterAt(r.x); if (lk) { byKey[lk].sv = -.12; byKey[lk].lv = 1.2; } puff(r.x, fl, '#8a8a88', 3); } r.y = fl; r.vy = 0; r.ground = true; r.on = fl > 60 ? 'ib' : letterAt(r.x); }
    else if (r.y < fl - .5) r.ground = false;
    if (r.y > fl) { r.y = fl; r.vy = 0; r.ground = true; }
    const bob = r.ground && Math.abs(r.vx) > .2 ? Math.abs(Math.sin(t * .35)) * 1.2 : 0;
    run.setAttribute('transform', `translate(${r.x} ${r.y - RH - bob}) scale(${r.face} 1) translate(${-RW / 2} 0)`);
    // coins
    cs.forEach(c => {
      if (c.gone && tn - c.gone > 5000) c.gone = 0;
      const y = c.y + Math.sin(t * .08 + c.x) * 1.5, show = !c.gone;
      c.im.setAttribute('opacity', show ? 1 : 0); c.im.setAttribute('x', c.x - 4); c.im.setAttribute('y', y - 4);
      if (show && Math.abs(r.x - c.x) < 9 && Math.abs(r.y - RH / 2 - y) < 11) { c.gone = tn; coins++; setHint(); puff(c.x, y, '#ffd34d', 10); }
    });
    for (let i = fx.length - 1; i >= 0; i--) { const p = fx[i]; p.t += dt; p.x += p.vx * dt; p.y += p.vy * dt; p.vy += .12 * dt; if (p.t > 28) { p.el.remove(); fx.splice(i, 1); continue; } p.el.setAttribute('x', p.x); p.el.setAttribute('y', p.y); p.el.setAttribute('opacity', 1 - p.t / 28); }
    // letters: 3D pull + springs
    nodes.forEach(n => {
      let tx = -.9, ty = -1;
      if (ptr) { const vx = CX[n.key] - ptr.x, vy = 75 - ptr.y, l = Math.hypot(vx, vy) || 1; tx = vx / l * 1.25; ty = vy / l * 1.25; }
      const hot = hoverKey === n.key || (hoverKey === 'is' && n.key === 'ib');
      if (hot) { tx *= 1.8; ty *= 1.8; }
      n.dx += (tx - n.dx) * Math.min(1, .14 * dt); n.dy += (ty - n.dy) * Math.min(1, .14 * dt);
      const lt = hot ? -3 : 0; n.lv += (lt - n.lift) * .2 * dt; n.lv *= Math.pow(.72, dt); n.lift += n.lv * dt;
      n.sv += (1 - n.sq) * .25 * dt; n.sv *= Math.pow(.7, dt); n.sq += n.sv * dt;
      const cx = CX[n.key], s = n.sq, rot = n.key === 'is' ? ` rotate(${angle} 211 96)` : '';
      n.els.forEach(({ el, k }) => el.setAttribute('transform', `translate(${n.dx * k} ${n.dy * k + n.lift}) translate(${cx} 101) scale(${2 - s} ${s}) translate(${-cx} -101)${rot}`));
    });
    ballHit.setAttribute("transform", `rotate(${angle} 211 96)`);
  }
  requestAnimationFrame(frame);
  return { destroy() { dead = true; }, cheer() { r.vy = -7; r.ground = false; nodes.forEach((n, i) => setTimeout(() => { n.lv = -4; }, i * 60)); } };
}
