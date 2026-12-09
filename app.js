(() => {
  const { creators, games, mechanics, byId, mechBySlug } = window.PB;
  // Chinese for recipe and mechanic text (data-zh.js); English everywhere else and in anything copied into an agent
  const PZ = window.PB_ZH || {}, ZH0 = !!window.PB_I18N?.zh;
  const zGame = (g, k) => (ZH0 && (k === 'style' ? PZ.styles?.[g.title] : PZ.games?.[g.parent || g.id]?.[k])) || g[k];
  const zMech = m => ZH0 && PZ.mechanics?.[m.slug] || {};
  // Launch: show no invented numbers or personas. In-house games and mechanics are made by Gamie.
  creators.Gamie = { name: 'Gamie', bio: 'Open recipes for web games, made in-house.', hue: 18 };
  games.forEach(g => { g.by = 'Gamie'; g.plays = 0; g.remixes = 0; });
  mechanics.forEach(m => { m.by = 'Gamie'; m.installs = 0; });
  const REPO = 'https://github.com/rexgu9911/playbook';
  const CONTACT_EMAIL = '';   // set a public address to add an email option next to GitHub Issues
  const LOCAL = /^(localhost|127\.0\.0\.1|\[::1\])$/.test(location.hostname);
  // Visitor stats: GoatCounter (no cookies, no personal data). Empty = off and nothing loads.
  // Set to the site code, e.g. 'playbook-vibe' for https://playbook-vibe.goatcounter.com
  const GOATCOUNTER = '';
  // Visitor stats: Cloudflare Web Analytics (no cookies, no personal data; page views, referrers, countries).
  // The token is public by design (it sits in every page). tools/build_share.py reads it from here for the static pages.
  const CF_BEACON = 'cf06cb0d19e94ccb9f83856659b6b3b9';
  if (CF_BEACON && !LOCAL) {
    const cf = document.createElement('script');
    cf.defer = true; cf.src = 'https://static.cloudflareinsights.com/beacon.min.js';
    cf.setAttribute('data-cf-beacon', JSON.stringify({ token: CF_BEACON }));
    document.head.append(cf);
  }
  if (GOATCOUNTER && !LOCAL) {
    const gc = document.createElement('script');
    gc.async = true; gc.src = 'https://gc.zgo.at/count.js';
    gc.dataset.goatcounter = `https://${GOATCOUNTER}.goatcounter.com/count`;
    gc.dataset.goatcounterSettings = JSON.stringify({ no_onload: true });
    document.head.append(gc);
  }
  const track = (path, title, event = false) => {
    if (!GOATCOUNTER || LOCAL) return;
    const go = (tries = 0) => window.goatcounter?.count ? window.goatcounter.count({ path, title, event }) : tries < 20 && setTimeout(() => go(tries + 1), 250);
    go();
  };
  const issueUrl = (title, body, label) => `${REPO}/issues/new?${new URLSearchParams({ title, body, ...(label ? { labels: label } : {}) })}`;
  const mailUrl = (subject, body) => `mailto:${CONTACT_EMAIL}?${new URLSearchParams({ subject, body }).toString().replace(/\+/g, '%20')}`;
  const app = document.getElementById('app');
  const $ = (s, r = document) => r.querySelector(s);
  const $$ = (s, r = document) => [...r.querySelectorAll(s)];
  const MCP_PKG = 'github:rexgu9911/playbook-mcp';
  const MCP_CMD = `claude mcp add gamie -- npx -y ${MCP_PKG}`;   // the server is named gamie since MCP 0.2.0 (an old playbook entry keeps working)
  const MCP_REPO = 'https://github.com/rexgu9911/playbook-mcp';

  const esc = s => String(s).replace(/[&<>"']/g, c => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' }[c]));
  const ava = (name, cls = '') => `<i class="ava ${cls}" style="--h:${creators[name]?.hue ?? 20}"></i>`;
  const icon = {
    full: '<svg viewBox="0 0 24 24"><path d="M4 9V4h5M20 9V4h-5M4 15v5h5M20 15v5h-5"/></svg>',
    redo: '<svg viewBox="0 0 24 24"><path d="M4 12a8 8 0 1 0 2.6-5.9M4 4v5h5"/></svg>',
    link: '<svg viewBox="0 0 24 24"><path d="M10 14a4 4 0 0 0 5.7 0l3-3a4 4 0 0 0-5.7-5.7l-1 1M14 10a4 4 0 0 0-5.7 0l-3 3a4 4 0 0 0 5.7 5.7l1-1"/></svg>',
    close: '<svg viewBox="0 0 24 24"><path d="M6 6l12 12M18 6L6 18"/></svg>',
  };

  // ---------- live thumbnails: mount iframes only while on screen ----------
  const exists = {};
  const liveIO = new IntersectionObserver(entries => {
    entries.forEach(e => {
      const el = e.target;
      let f = $('iframe', el);
      if (e.isIntersecting && !f) {
        const file = el.dataset.src.split('?')[0];
        if (exists[file] !== true) {
          if (exists[file] === undefined) exists[file] = fetch(file, { method: 'HEAD' }).then(r => r.ok).catch(() => false);
          Promise.resolve(exists[file]).then(ok => { exists[file] = ok; if (ok && el.isConnected) { liveIO.unobserve(el); liveIO.observe(el); } });
          return;
        }
        f = document.createElement('iframe');
        f.loading = 'lazy'; f.tabIndex = -1; f.setAttribute('aria-hidden', 'true');
        f.title = ''; f.src = el.dataset.src;
        f.addEventListener('load', () => f.classList.add('on'));
        el.insertBefore(f, el.querySelector('.scan'));
      } else if (!e.isIntersecting && f) {
        f.remove();
      }
    });
  }, { rootMargin: '120px' });
  // game-feel demo cards (stage 6): a still picture until you point at one; on a phone the card in the middle of the
  // screen plays. Only one demo runs at a time (it used to be every card on screen at once).
  let mxOn = null;
  const mxStop = el => { if (!mxOn || (el && el !== mxOn)) return; $('iframe', mxOn)?.remove(); mxOn.classList.remove('live'); mxOn = null; };
  const mxPlay = el => {
    if (!el || mxOn === el || !el.isConnected) return;
    mxStop();
    const f = document.createElement('iframe');
    f.tabIndex = -1; f.setAttribute('aria-hidden', 'true'); f.title = ''; f.src = el.dataset.demo;
    f.addEventListener('load', () => f.classList.add('on'));
    el.insertBefore(f, el.querySelector('.scan')); el.classList.add('live'); mxOn = el;
  };
  const MX_HOVER = matchMedia('(hover: hover) and (pointer: fine)').matches;
  const mxIO = new IntersectionObserver(es => es.forEach(e => (e.isIntersecting ? mxPlay(e.target) : mxStop(e.target))), { rootMargin: '-38% 0px -38% 0px' });
  if (MX_HOVER) {
    document.addEventListener('mouseover', e => { const c = e.target.closest?.('.mcard'); if (c) mxPlay($('.mx', c)); });
    document.addEventListener('mouseout', e => { const c = e.target.closest?.('.mcard'); if (c && !c.contains(e.relatedTarget)) mxStop($('.mx', c)); });
  }
  document.addEventListener('focusin', e => { const c = e.target.closest?.('.mcard'); if (c) mxPlay($('.mx', c)); });
  document.addEventListener('focusout', e => { const c = e.target.closest?.('.mcard'); if (c && !c.contains(e.relatedTarget)) mxStop($('.mx', c)); });
  const revIO = new IntersectionObserver(es => es.forEach(e => {
    if (e.isIntersecting) { e.target.classList.add('in'); revIO.unobserve(e.target); }
  }), { threshold: 0, rootMargin: '0px 0px 30% 0px' });
  // third-party games with no cover image: play the live page while on screen (max 4 at once, sandboxed)
  const MAX_AUTO = 4;
  const autoIO = new IntersectionObserver(entries => entries.forEach(e => {
    const el = e.target; let f = $('iframe', el);
    if (e.isIntersecting && !f) {
      if ($$('.media[data-auto] iframe').length >= MAX_AUTO) return;
      f = document.createElement('iframe');
      f.tabIndex = -1; f.setAttribute('aria-hidden', 'true'); f.title = '';
      f.setAttribute('sandbox', 'allow-scripts allow-same-origin'); f.referrerPolicy = 'no-referrer';
      f.addEventListener('load', () => { f.classList.add('on'); el.classList.add('live'); });
      f.src = el.dataset.auto; el.insertBefore(f, el.querySelector('.scan'));
    } else if (!e.isIntersecting && f) { f.remove(); el.classList.remove('live'); }
  }), { threshold: 0.6 });
  // ---------- motion details: rolling labels and word-by-word heading reveals (off with reduced motion) ----------
  const CALM = matchMedia('(prefers-reduced-motion: reduce)').matches;
  const I18N = window.PB_I18N, ZH = !!I18N?.zh;
  // Learn is a set of static pages (playbook/learn/, Chinese under learn/zh/), not an app route
  if (ZH) document.querySelectorAll('a[data-learn]').forEach(a => a.setAttribute('href', 'learn/zh/'));
  // the intro is a landing page with its own address (2026-12-03): /ai-game-generator/ and /ai-game-generator/zh/ are static
  // copies of index.html (<base href="/">, their own title, description and text for search); the old #/intro sends people there
  const LANDING = !!I18N?.landing, landingUrl = zh => 'ai-game-generator/' + (zh ? 'zh/' : '');
  if (ZH) document.querySelectorAll('a[data-landing]').forEach(a => a.setAttribute('href', landingUrl(true)));
  // from the landing page into the rest of the site: keep the language the visitor was reading
  const leave = hash => { location.href = '/' + (I18N && I18N.lang !== I18N.rootLang ? '?lang=' + I18N.lang : '') + hash; };
  const rollify = root => {
    if (CALM) return;
    $$('.nav-links a, .btn:not(.copy), .link, .flinks a', root).forEach(el => {
      if (el.dataset.roll || el.children.length || !el.textContent.trim()) return;
      const t = esc(el.textContent.trim());
      el.dataset.roll = '1';
      if (!el.hasAttribute('aria-label')) el.setAttribute('aria-label', el.textContent.trim());
      el.innerHTML =`<span class="roll"><span>${t}</span><span aria-hidden="true">${t}</span></span>`;
    });
  };
  const splitify = root => {
    if (CALM || ZH) return;  // Chinese has no spaces to split on, and whole lines must stay free to wrap
    $$('.sec-head h2, .rail-head h2, .page-head h1, .gd-info h1', root).forEach(h => {
      if (h.dataset.split) return;
      h.dataset.split = '1';
      const box = document.createElement('span'); box.className = 'splitw';
      let i = 0;
      [...h.childNodes].forEach(n => {
        if (n.nodeType === 1 && n.tagName === 'BR') { box.append(' '); return; }  // line breaks are hidden on this layout: keep a space
        if (n.nodeType === 1 && n.classList.contains('chip')) return;  // badges stay put
        if (n.nodeType === 3) {
          n.textContent.split(/(\s+)/).forEach(part => {
            if (!part) return;
            if (/^\s+$/.test(part)) { box.append(' '); return; }
            const w = document.createElement('span'); w.className = 'w';
            w.innerHTML = `<span style="--i:${i++}">${esc(part)}</span>`; box.append(w);
          });
          n.textContent = '';
        } else if (n.nodeType === 1) {
          const w = document.createElement('span'); w.className = 'w';
          const inner = document.createElement('span'); inner.style.setProperty('--i', i++);
          w.append(inner); n.replaceWith(w); inner.append(n); box.append(w);
        }
      });
      h.prepend(box);
      h.classList.add('split');
      revIO.observe(h);
    });
  };
  const hydrate = (root = app) => {
    $$('.media[data-auto]', root).forEach(m => autoIO.observe(m));
    $$('.media[data-src]', root).forEach(m => liveIO.observe(m));
    if (!MX_HOVER) $$('.mx[data-demo]', root).forEach(m => mxIO.observe(m));
    $$('.rv:not(.in)', root).forEach(r => revIO.observe(r));
    I18N?.apply(root);
    rollify(root); splitify(root);
  };
  // stop watching nodes that are about to be replaced, so observers never hold detached elements
  const unhydrate = root => {
    $$('.media', root).forEach(m => { liveIO.unobserve(m); autoIO.unobserve(m); mxIO.unobserve(m); });
    if (mxOn && root.contains(mxOn)) mxStop();
    $$('.rv:not(.in), .split:not(.in)', root).forEach(r => revIO.unobserve(r));
  };
  const swap = (el, html) => { unhydrate(el); el.innerHTML = html; hydrate(el); };

  const ic = {
    code: '<svg viewBox="0 0 24 24"><path d="M8 7l-5 5 5 5M16 7l5 5-5 5M14 4l-4 16"/></svg>',
    remix: '<svg viewBox="0 0 24 24"><path d="M17 2l4 4-4 4M3 11V9a3 3 0 0 1 3-3h15M7 22l-4-4 4-4M21 13v2a3 3 0 0 1-3 3H3"/></svg>',
    up: '<svg viewBox="0 0 24 24"><path d="M12 19V5M5 12l7-7 7 7"/></svg>',
  };
  const media = (g, extra = '', cls = '') =>
    `<div class="media ${cls}" data-src="${g.src}&attract=1" style="--c1:${g.colors[0]};--c2:${g.colors[1]}"><div class="poster${g.cover ? ' has-cover' : ''}"${g.cover ? ` style="background-image:url('${g.cover}')"` : ''}></div><div class="scan"></div>${extra}</div>`;
  const mmedia = m =>
    `<div class="media plain mx" data-demo="mechanics/${m.slug}.html" style="--c1:#17171c;--c2:#0d0d10"><div class="poster"></div><img class="mx-still" src="mechanics/posters/${m.slug}.jpg" alt="" loading="lazy" decoding="async" onerror="this.remove()"><div class="scan"></div><span class="mx-ic" aria-hidden="true">${playIco}</span></div>`;

  const playIco = '<svg viewBox="0 0 24 24"><path d="M7 4.5v15l13-7.5z"/></svg>';
  const card = (g, o = {}) => `
    <a class="card rv ${o.here ? 'here' : ''}" href="#/game/${g.id}" style="--d:${o.delay || 0}ms" aria-label="${esc(g.title)} by ${esc(g.by)}">
      ${media(g, `
        <div class="top">
          <span></span>
          <span>${g.parent ? `<span class="chip">${ic.remix}Remix</span>` : `<span class="chip">${g.is3d ? '3D' : '2D'}</span>`}</span>
        </div>
        <span class="playbtn" aria-hidden="true">${playIco}</span>`)}
      <div class="cmeta">
        <h3>${o.verb ? (g.parent ? 'Remix: ' : 'Remake ') : ''}${esc(g.title)}</h3>
        <div class="row"><span class="who">${ava(g.by)}Gamie ${g.parent ? 'remix' : 'original'} · ${esc(g.genres[0])}</span></div>
      </div>
    </a>`;

  const mcard = (m, i = 0) => `
    <a class="mcard rv" href="#/mechanic/${m.slug}" style="--d:${i * 40}ms">
      ${mmedia(m)}
      <div class="mmeta"><h3>${esc(m.name)}</h3><div class="row"><span>${esc(m.cat)}</span></div></div>
    </a>`;


  // ---------- pages ----------
  const state = { mcat: 'All', client: 'Claude Code' };

  // ---------- home: maker-first. Hero shows a recipe going into your own agent. ----------
  const poster = g => `<div class="media" style="--c1:${g.colors[0]};--c2:${g.colors[1]}"><div class="poster"></div></div>`;
  const slugify = t => t.toLowerCase().replace(/[^a-z0-9]+/g, '-').replace(/^-|-$/g, '');

  // horizontal rail: title row with arrows + a snap-scrolling track
  const chev = d => `<svg viewBox="0 0 24 24"><path d="${d === 'l' ? 'M15 5l-7 7 7 7' : 'M9 5l7 7-7 7'}"/></svg>`;
  const rail = ({ title, sub = '', href = '', more = 'See all', cls = '', badge = '', items }) => `
    <section class="rail ${cls}">
      <div class="rail-head">
        <div><h2>${title}${badge}</h2>${sub ? `<p>${sub}</p>` : ''}</div>
        <div class="rail-ctl">${href ? `<a class="link" href="${href}">${more}</a>` : ''}<button class="rail-btn" data-dir="-1" aria-label="Scroll left">${chev('l')}</button><button class="rail-btn" data-dir="1" aria-label="Scroll right">${chev('r')}</button></div>
      </div>
      <div class="rail-track">${items}</div>
    </section>`;

  // tiny poster for a Discover game (generated colours, no third-party images)

  // order for "best of the web": hand-picked first, then covered games newest first, then live ones

  // ---------- home: this week in vibe gaming. Media first, picked by hand, creators credited. ----------
  // all-time best: jam winners and the vibe-coded games that drew the most attention (see notes for sources)
  // hand-picked lists live in curation.js (shared with tools/build_guides.py)
  const BEST = window.PB_CURATION?.best || [];
  const SHOWCASE = window.PB_CURATION?.showcase || [];
  // ideas typed into the empty box's placeholder, one after another, until the person starts typing
  const IDEAS = [
    ['A pixel-art platformer about a lost robot', '一个迷路小机器人的像素平台跳跃'],
    ['A cozy farming game on a floating island', '在浮空小岛上种田的休闲游戏'],
    ['A neon racer where drifting fills your boost', '漂移攒加速的霓虹赛车'],
    ['A tower defense where cats guard the fridge', '猫咪守护冰箱的塔防游戏'],
    ['A rhythm game you play with one finger', '单指就能玩的节奏游戏'],
  ];
  function typePlaceholder(el) {
    if (CALM) return;
    let i = 0, n = 0, back = false;
    const tick = () => {
      if (!el.isConnected) return;
      if (document.activeElement === el || el.value) { el.placeholder = ZH ? '描述一款你想玩的游戏……' : 'Describe a game you want to play…'; setTimeout(tick, 1200); return; }
      const t = IDEAS[i % IDEAS.length][ZH ? 1 : 0];
      if (!back) { n++; el.placeholder = t.slice(0, n); if (n >= t.length) { back = true; return setTimeout(tick, 1800); } return setTimeout(tick, ZH ? 90 : 38); }
      n -= 3; el.placeholder = t.slice(0, Math.max(0, n)); if (n <= 0) { back = false; n = 0; i++; return setTimeout(tick, 350); } setTimeout(tick, 18);
    };
    setTimeout(tick, 900);
  }
  // "Pick up where you left off": the studio's projects in this browser (IndexedDB 'pb-create'), newest first
  const readProjects = () => new Promise(res => {
    if (!CREATE_API || !window.indexedDB) return res([]);
    try {
      const r = indexedDB.open('pb-create', 1);
      r.onupgradeneeded = () => r.result.createObjectStore('projects', { keyPath: 'id' });
      r.onerror = () => res([]);
      r.onsuccess = () => { try { const q = r.result.transaction('projects').objectStore('projects').getAll(); q.onsuccess = () => res((q.result || []).sort((a, b) => b.updated - a.updated)); q.onerror = () => res([]); } catch { res([]); } };
    } catch { res([]); }
  });
  const ago = t => {
    const m = Math.round((Date.now() - t) / 60000);
    if (m < 60) return ZH ? `${Math.max(1, m)} 分钟前` : `${Math.max(1, m)} min ago`;
    const h = Math.round(m / 60); if (h < 24) return ZH ? `${h} 小时前` : `${h} h ago`;
    const d = Math.round(h / 24); return ZH ? `${d} 天前` : `${d} ${d === 1 ? 'day' : 'days'} ago`;
  };
  // ---------- home v5 (2026-12-02): like a studio app. Sidebar on the left (index.html), the make box on the right:
  // a row of genre characters fused to the box, a game wallpaper behind it, then Explore / My games. ----------
  let heroStages = [];
  // ---------- intro page (#/intro, 2026-12-02): for people who have never heard of Gamie (launch posts, ads, lists).
  // It proves the promise with a game you can play right here, the prompt that made it, and genres to start from. ----------
  const INTRO_DEMO = ['moss-hop', 'neon-lanes', 'prism-garden', 'sunset-coast-gp'];
  // characters are original (made for Gamie); each card nods to a genre, never to a particular game
  const INTRO_CARDS = [
    { id: 'racer', badge: ['Racing', '赛车'], genre: 'racing', k: ['STREET', '街头'], n: ['RACER', '极速赛车'], hud: 'nitro',
      idea: ['A neon street racer: drift through night city corners to charge nitro and beat three rivals over three laps.', '霓虹街头赛车：在夜晚城市的弯道漂移攒氮气，三圈内甩开三个对手。'] },
    { id: 'city', badge: ['Open world', '开放世界'], genre: 'driving', k: ['OPEN', '开放'], n: ['CITY', '城市'], hud: 'map',
      idea: ['A small open city at sunset: drive around, take odd jobs from quirky locals and explore every street.', '日落时分的小型开放城市：开车闲逛，帮古怪的居民跑腿，把每条街都逛一遍。'] },
    { id: 'quest', badge: ['Adventure', '冒险'], genre: '', k: ['FANTASY', '奇幻'], n: ['QUEST', '冒险'], hud: 'hearts',
      idea: ['A small fantasy adventure: explore a forest valley, solve light puzzles in old ruins and find three lost crystals.', '一段奇幻小冒险：探索森林山谷，在古老遗迹里解光线谜题，找回三颗丢失的水晶。'] },
    { id: 'blocks', badge: ['Sandbox', '沙盒'], genre: '', k: ['BLOCK', '方块'], n: ['WORLD', '世界'], hud: 'stack',
      idea: ['A cozy block-building sandbox: mine blocks, craft simple tools and build a home before night falls.', '温馨的方块建造沙盒：挖方块、做简单工具，天黑前给自己盖一座小房子。'] },
    { id: 'ops', badge: ['Shooter', '射击'], genre: 'shooter', k: ['TACTICAL', '战术'], n: ['OPS', '射击'], hud: 'ammo',
      idea: ['A top-down tactical shooter: lead a small squad room by room, use cover and get the hostage out.', '俯视角战术射击：带一支小队逐个房间推进，利用掩体，把人质救出来。'] },
    { id: 'dj', badge: ['Rhythm', '节奏'], genre: 'rhythm', k: ['NEON', '霓虹'], n: ['RHYTHM', '节奏'], hud: 'eq',
      idea: ['A neon rhythm game: tap four lanes in time with the music and keep your combo going.', '霓虹节奏游戏：跟着音乐敲四条轨道，别让连击断掉。'] },
  ];
  const introCart = (c, i) => `<button class="iw-cart ic-${c.id}" data-cart="${c.id}" style="--i:${i};--lift:${[44, 16, 2, 2, 16, 44][i]}px" aria-label="${esc(ZH ? c.k[1] + c.n[1] : c.k[0] + ' ' + c.n[0])}"><span class="iw-shell" aria-hidden="true"><i class="iw-led"></i></span><span class="iw-label" aria-hidden="true"><img src="assets/intro/char-${c.id}.webp" alt="" loading="lazy" onerror="this.remove()"></span><span class="iw-k" aria-hidden="true">${ZH ? c.k[1] : c.k[0]}</span><b class="iw-n" aria-hidden="true">${ZH ? c.n[1] : c.n[0]}</b></button>`;

  // the intro hero: a voxel world that builds itself from what you type (world.js, loaded on demand with three.js).
  // The island is a toy that shows the idea; MAKE IT / PRESS START hands the sentence to the studio (toStudio in introPage).
  function introWorld(T, toStudio) {
    const hero = $('#iw'), input = $('#ihIdea'), carts = $$('.iw-cart', hero), countEl = $('#iwCount'), worldEl = $('#iwWorld');
    let world = null, typingJob = 0, demoOn = false, demoTimer = 0, touched = false, demoIdx = 0, lastCart = null;
    const hand = $('.iw-hand', hero);
    const mark = el => {
      carts.forEach(c => c.classList.toggle('on', c === el)); lastCart = el;
      // on phones the cartridges are a swipeable row: bring the chosen one to the middle (inside the row only, never the page)
      if (el && hand.scrollWidth > hand.clientWidth + 4) hand.scrollTo({ left: el.offsetLeft - (hand.clientWidth - el.offsetWidth) / 2, behavior: CALM ? 'auto' : 'smooth' });
    };
    const cls = (k, v) => hero.classList.toggle(k, v);
    const sync = () => world && world.setText(input.value);
    const typeInto = (text, done, quiet = false) => {
      const job = ++typingJob; input.value = ''; if (!quiet) sync(); let i = 0; const chars = [...text];
      const step = () => { if (job !== typingJob || !hero.isConnected) return; input.value = chars.slice(0, ++i).join(''); if (!quiet) sync(); if (i < chars.length) setTimeout(step, CALM ? 0 : (ZH ? 120 : 45) + Math.random() * (quiet ? 20 : 40)); else if (done) done(); };
      setTimeout(step, quiet ? 120 : 200);
    };
    // a cartridge: the island ripples into that world while its sentence types itself, then the mascot lands
    const WORLD_ZH = { '1-1': '草原', RACE: '赛道', WOODS: '森林', FROST: '雪原', CITY: '城市', QUEST: '冒险', BLOCKS: '方块', OPS: '战术', STAGE: '舞台', SHORE: '海岸' };
    const card = $('#iwCard', hero); let worldNo = 1, cardT = 0;
    const showCard = name => {
      if (!card || CALM) return; worldNo++;
      $('i', card).textContent = `${T('WORLD', '世界')} ${worldNo}`; $('b', card).textContent = ZH ? (WORLD_ZH[name] || name) : name;
      card.classList.remove('show'); void card.offsetWidth; card.classList.add('show'); cls('carding', true);
      clearTimeout(cardT); cardT = setTimeout(() => cls('carding', false), 1700);
    };
    // where the burst of sparks starts: the top middle of the cartridge
    const fromCart = el => { if (!el) return null; const h = hero.getBoundingClientRect(), r = el.getBoundingClientRect(); return { x: r.left + r.width / 2 - h.left, y: Math.max(r.top + 30, h.top + 40) - h.top }; };
    // a cartridge: sparks burst out of it, the island ripples into that world and the sky changes with it, the world's name
    // shows for a moment, the mascot lands on its own; the sentence types itself in the prompt
    const swapTo = (el, done) => { const idea = ideaOf(el); if (!world) return typeInto(idea, done); world.swap(idea, fromCart(el)); showCard(worldEl.textContent); typeInto(idea, () => { if (world) world.finish(); if (done) done(); }, true); };
    const cardOf = el => INTRO_CARDS.find(x => x.id === (el && el.dataset.cart));
    const ideaOf = el => { const c = cardOf(el); return c ? (ZH ? c.idea[1] : c.idea[0]) : ''; };
    const demo = () => {
      if (touched || !hero.isConnected || !world) return; demoOn = true;
      const first = demoIdx === 0, el = carts[demoIdx++ % carts.length]; mark(el);
      const next = () => { demoTimer = setTimeout(() => { if (demoOn) demo(); }, 5600); };
      if (first) typeInto(ideaOf(el), () => { if (!demoOn) return; world.finish(); next(); });
      else swapTo(el, () => { if (demoOn) next(); });
    };
    const stopDemo = () => { demoOn = false; clearTimeout(demoTimer); typingJob++; };
    const take = () => { if (touched) return; touched = true; if (demoOn) { stopDemo(); input.value = ''; sync(); if (world) world.reset(); mark(null); } };
    input.addEventListener('focus', take);
    input.addEventListener('input', () => { take(); stopDemo(); mark(null); sync(); });
    carts.forEach(el => el.addEventListener('click', () => {
      touched = true; stopDemo(); mark(el); el.classList.remove('ins'); void el.offsetWidth; el.classList.add('ins');
      track('intro/cart', el.dataset.cart, true); swapTo(el);
    }));
    const go = () => {
      // pressed while a cartridge is mid-demo or mid-typing: hand over its whole sentence, not the half-typed one
      if (lastCart && ideaOf(lastCart).startsWith(input.value) && input.value.length < ideaOf(lastCart).length) { typingJob++; input.value = ideaOf(lastCart); sync(); }
      const v = input.value.trim(), c = cardOf(lastCart);
      track('intro/pill', v ? (c ? 'cart-' + c.id : 'idea') : 'empty', true);
      if (!v || !world || CALM || !CREATE_API) { toStudio(v); return; }
      stopDemo(); const was = world.built; world.finish(); setTimeout(() => toStudio(v), was ? 0 : 1100);
    };
    $('#ihPill').addEventListener('submit', e => { e.preventDefault(); go(); });
    $('#iwStart').addEventListener('click', go);
    import('./world.js?v=14').then(m => {
      if (!hero.isConnected) return;
      world = m.mount(hero, {
        calm: CALM,
        band: () => { const r = el => el.getBoundingClientRect(), h = r(hero), top = r($('.iw-top', hero)), dock = r($('.iw-dock', hero)), st = r($('#iwStart')); return { flat: [top.bottom - h.top + 8, dock.top - h.top - 8], built: [st.bottom - h.top + 8, dock.top - h.top - 8] }; },
        sparkFrom: () => {
          const h = hero.getBoundingClientRect(), r = input.getBoundingClientRect(), cs = getComputedStyle(input);
          const m = introWorld.meas || (introWorld.meas = document.createElement('canvas').getContext('2d')); m.font = cs.font;
          const x = Math.min(r.right - 16, r.left + parseFloat(cs.paddingLeft) + m.measureText(input.value).width - input.scrollLeft);
          return { x: x - h.left, y: r.top + r.height * 0.3 - h.top };
        },
        onCount: n => { countEl.textContent = String(n).padStart(3, '0'); },
        onTheme: (name, k) => { worldEl.textContent = name; const ink = m.SKY && m.SKY[k] && m.SKY[k].ink; if (ink) hero.style.setProperty('--iw-ink', ink); },
        onBuilt: () => cls('built', true), onLanded: () => cls('landed', true), onReset: () => { cls('built', false); cls('landed', false); },
      });
      heroStages.push(world); cls('live', true);
      if (document.fonts) document.fonts.ready.then(() => world && world.refit());
      if (input.value) sync();
      if (CALM) { mark(carts[0]); input.value = ideaOf(carts[0]); sync(); world.finish(true); }
      else setTimeout(demo, 700);
    }).catch(() => cls('nogl', true));
  }

  // ---------- the game wall (intro, STAGE 03): two rows that scroll on their own. Top row: games made on Gamie.
  // Bottom row: games creators made with other AI tools, each credited and linked to its page (cover hotlinked from the
  // creator's own site). The labels say which is which, so nothing from the community reads as made on Gamie. ----------
  const WALL_PICKS = ['Starry Nightrider', 'Tiny Skies', 'FULL SEND', 'Kanso', 'The Great Taxi Assignment', 'HALDANE-4', 'Vibe Sail', 'Vibeware', 'Shed Racer', 'Hurtle', 'Catcopter', "Fanto's Mega-Mart", 'Dread & District', 'Knight\'s Waltz', 'BeetleJump', 'Hollowlands'];
  const WALL_GENRE_ZH = { Adventure: '冒险', Action: '动作', Racing: '赛车', Sim: '模拟', Arcade: '街机', Shooter: '射击', Platformer: '平台跳跃', RPG: '角色扮演', Sports: '体育', Strategy: '策略', Puzzle: '解谜', Flight: '飞行', Roguelike: '肉鸽', Rhythm: '节奏' };
  function introWall(T) {
    const made = MADE.filter(m => m.id).map(m => ({ href: `#/made/${m.id}`, id: 'made/' + m.id, img: `made/covers/${m.id}-art.webp`, title: m.title, genre: m.genre, by: 'Gamie', ours: true }));
    const comm = WALL_PICKS.map(t => DISC.find(d => d.title === t && d.cover && !WEAK_COVER.has(d.title))).filter(Boolean)
      .map(d => ({ href: gLink(d), id: 'g/' + d.slug, img: d.cover, title: d.title, genre: (ZH && WALL_GENRE_ZH[d.genre]) || d.genre || '', by: d.creator || host(d.url) }));
    if (made.length < 3 || comm.length < 4) return '';
    const card = (g, dup) => `<a class="gw-card${g.ours ? ' gw-ours' : ''}" href="${g.href}" data-wall="${esc(g.id)}"${dup ? ' tabindex="-1" aria-hidden="true"' : ''}>
        <span class="gw-media"><img src="${esc(g.img)}" alt="" loading="lazy" decoding="async" referrerpolicy="no-referrer" onerror="this.closest('.gw-card').classList.add('gw-nocover')"><b class="gw-poster" aria-hidden="true">${esc(g.title)}</b></span>
        ${g.genre ? `<span class="gw-tag">${esc(g.genre)}</span>` : ''}<span class="gw-play" aria-hidden="true">▶ ${T('PLAY', '玩')}</span>
        <span class="gw-info"><b>${esc(g.title)}</b><span>${g.ours ? `<i class="gw-dot"></i>${T('Made on Gamie', '在 Gamie 上做的')}` : `${T('by', '作者')} <span data-noi18n>${esc(g.by)}</span>`}</span></span>
      </a>`;
    // each row repeats its list once so the loop is seamless; the copy is hidden from screen readers and the tab order
    const row = (list, cls, label) => `<div class="gw-row ${cls}"><span class="gw-label">${label}</span><div class="gw-track" style="--n:${list.length}">${list.map(g => card(g)).join('')}${list.map(g => card(g, true)).join('')}</div></div>`;
    const madeRow = made.length < 8 ? [...made, ...made] : made;
    return `
        <section class="in-sec gw" aria-labelledby="gwH">
          <div class="in-head in-head-c"><span class="in-k">STAGE 03 · ${T('GAME WALL', '作品墙')}</span><h2 id="gwH">${T('Get inspired.', '找找灵感。')}</h2><p>${T('The top row was made on Gamie. The bottom row was made by creators with other AI tools, credited to them. Tap one to play.', '上面一排是在 Gamie 上做的；下面一排是创作者用其他 AI 工具做的，署的是他们的名字。点一张就能玩。')}</p></div>
          ${row(madeRow, 'gw-a', T('MADE ON GAMIE', '在 GAMIE 上做的'))}
          ${row(comm, 'gw-b', T('FROM CREATORS · OTHER AI TOOLS', '来自创作者 · 其他 AI 工具'))}
          <div class="gw-more"><a class="in-ghost" href="#/discover">${T('See all games', '看全部游戏')}<span aria-hidden="true">›</span></a></div>
        </section>`;
  }

  // STAGE 05 · questions (2026-12-03): every answer reuses a sentence the page already says; no numbers.
  // The same questions and answers are in the static landing pages' FAQPage schema (ai-game-generator/): keep them in step.
  const INTRO_FAQ = [
    ['Do I need to know how to code?', '需要会写代码吗？',
      'No. Describe the game in plain words, and change it the same way: a smoother road, a beach along one side, faster cars.', '不需要。用大白话描述游戏，改的时候也一样：路面再平整一点、加一片海滩、车再快一点。'],
    ['How much does it cost?', '要花多少钱？',
      'Planning the game with you is free. You see the price before it starts, and small fixes are free a few times a day.', '和你一起规划玩法是免费的。开始做之前你就能看到价格，小修改每天还有几次免费。'],
    ["What if the game doesn't work?", '做出来的游戏有问题怎么办？',
      'Gamie play-tests it and fixes what breaks before you see it. If something still looks wrong, say what you see. Every change is a new version, and the old one is kept.', 'Gamie 会先试玩，把坏掉的地方修好再给你。还有不对的地方，直接说你看到了什么。每次修改都是一个新版本，旧版本也会留着。'],
    ['Can I play on my phone?', '能在手机上玩吗？',
      'Yes. Games come with touch controls as well as the keyboard, so the same link works on a phone, a tablet or a computer.', '能。游戏自带触屏操作和键盘操作，同一个链接在手机、平板和电脑上都能玩。'],
    ['Can I make games from Claude or Cursor?', '能在 Claude 或 Cursor 里做游戏吗？',
      'Yes. Use Gamie MCP to build games from Claude, Cursor or any MCP client. Free and open source.', '能。用 Gamie MCP，在 Claude、Cursor 或任何支持 MCP 的工具里做游戏。免费、开源。'],
  ];
  const introFaq = T => `
        <section class="in-sec in-faq">
          <div class="in-head in-head-c"><span class="in-k">STAGE 05 · ${T('QUESTIONS', '常见问题')}</span><h2>${T('Before you start', '开始之前')}</h2></div>
          <div class="faq">${INTRO_FAQ.map(([q, qz, a, az], i) => `<details${i < 2 ? ' open' : ''}><summary>${T(q, qz)}</summary><p>${T(a, az)}</p></details>`).join('')}</div>
        </section>`;
  function introPage() {
    heroStages.forEach(x => x.destroy()); heroStages = [];
    const demos = INTRO_DEMO.map(id => MADE.find(m => m.id === id)).filter(Boolean);
    const T = (en, zh) => (ZH ? zh : en);
    const step = (n, ic, h, p) => `<li class="in-step"><span class="in-step-n">${n}</span><span class="in-step-ic">${PIX(ic, 3)}</span><b>${h}</b><p>${p}</p></li>`;
    app.innerHTML = `
      <section class="intro" data-noi18n>
        <div class="iw" id="iw">
          <div class="iw-fx" aria-hidden="true"></div>
          <div class="iw-stagecard" id="iwCard" aria-hidden="true"><i></i><b></b></div>
          <div class="iw-hud" aria-hidden="true"><span><i>1UP</i>${T('BLOCKS', '方块')} <b id="iwCount">000</b></span><span>${T('WORLD', '世界')} <b id="iwWorld">1-1</b></span></div>
          <div class="iw-top">
            <span class="in-k">GAMIE · ${T('AI GAME STUDIO', 'AI 游戏工作室')}</span>
            <h1 class="iw-title">${T('<span>Type a sentence.</span><span>Play the game.</span>', '<span>写一句话，</span><span>玩到一个游戏。</span>')}</h1>
            <p class="iw-sub">${T('Gamie turns your idea into a small web game you can play, change and share. No code. Nothing to install.', 'Gamie 把你的点子变成一个能玩、能改、能分享的网页小游戏。不用写代码，也不用安装。')}</p>
          </div>
          <button class="iw-start" id="iwStart" type="button" tabindex="-1"><span>▶ ${T('PRESS START', '按开始')}</span></button>
          <div class="iw-dock">
            <form class="ih-pill" id="ihPill"><input id="ihIdea" maxlength="400" autocomplete="off" placeholder="${T('Start typing… every letter drops a block', '开始打字…每个字都会落下方块')}" aria-label="${T('Describe a game you want to play', '描述一个你想玩的游戏')}"><button class="kh-go" type="submit"><span>${T('MAKE IT', '开做')}</span><svg viewBox="0 0 24 24" aria-hidden="true"><path d="M8 5l11 7-11 7z"/></svg></button></form>
            <p class="ih-hint">${T('Type to build · or pick a cartridge', '打字就会搭起来 · 也可以挑一张卡带')}</p>
          </div>
          <div class="iw-hand">${INTRO_CARDS.map(introCart).join('')}</div>
          <a class="in-ghost iw-play" href="#introPlay" data-introscroll>${T('Play one first', '先玩一个')}<span aria-hidden="true">↓</span></a>
        </div>

        <section class="in-sec" id="introPlay">
          <div class="in-head in-head-c"><span class="in-k">STAGE 01 · ${T('PLAY ONE NOW', '现在就玩')}</span><h2>${T('This came from one sentence.', '这只是一句话做出来的。')}</h2><p>${T('Each game here was made on Gamie from the prompt beside it. Press start and play it in this page.', '这里的每个游戏都是在 Gamie 上，用旁边那句提示词做出来的。按开始，就在这一页里玩。')}</p></div>
          <div class="in-play">
            <div class="in-cab">
              <div class="in-cab-top"><span>${T('NOW PLAYING', '正在播放')}</span><b id="inNow"></b></div>
              <div class="in-screen" id="inScreen"></div>
              <div class="in-picks" role="tablist" aria-label="${T('Games', '游戏')}">${demos.map((m, i) => `<button role="tab" class="in-pick${i ? '' : ' on'}" data-demo="${m.id}" aria-selected="${!i}"><img src="made/covers/${m.id}-art.webp" alt="" loading="lazy"><span>${esc(m.title)}</span></button>`).join('')}</div>
            </div>
            <aside class="in-receipt" id="inReceipt"></aside>
          </div>
        </section>


        <section class="in-sec in-caps">
          <div class="in-head in-head-c"><span class="in-k">STAGE 02 · ${T('WHAT GAMIE CAN DO', 'GAMIE 能做什么')}</span><h2>${T('A game engine you talk to.', '一个能对话的游戏引擎。')}</h2><p>${T('Describe it, change it, play it anywhere. Gamie handles the scene, the camera, the rules and the feel.', '说出来、改一改、在哪都能玩。场景、镜头、规则和手感，Gamie 都帮你搞定。')}</p></div>
          ${(() => {
            const sc = MADE.find(x => x.id === 'sunset-coast-gp'), nl = MADE.find(x => x.id === 'neon-lanes'), mh = MADE.find(x => x.id === 'moss-hop');
            const art = (k, fb) => `<img class="cap-shot" src="assets/intro/cap-${k}.webp" alt="" loading="lazy" onerror="this.onerror=null;this.src='${fb}'">`;
            const edit = T('Make the road smooth asphalt with red and white kerbs, and add a beach along one side.', '把路面换成平整的柏油路，弯道加红白路肩，再在一侧加一片海滩。');
            const TAG = { '3d': T('VIEWPORT · 3D', '视口 · 3D'), edit: T('VERSIONS · V1 → V2', '版本 · V1 → V2'), devices: T('BUILD · PHONE + DESKTOP', '构建 · 手机 + 电脑'), feel: T('FEEL · TUNING', '手感 · 调校') };
            const row = (k, n, kick, h, p, tags, vis) => `<article class="cap cap-${k}"><div class="cap-vis eng" aria-hidden="true"><span class="eng-tag"><i>0${n}</i>${TAG[k]}</span>${vis}</div><div class="cap-copy"><h3>${h}</h3><p>${p}</p></div></article>`;
            return '<div class="caps-grid">' + [
              sc ? row('3d', 1, T('3D WORLDS', '3D 世界'), T('From a sentence to a 3D world', '一句话，做出 3D 世界'),
                T('2D or 3D, racing or puzzles. Describe the world and Gamie builds the scene, the camera and the rules, ready to play in the browser.', '2D 还是 3D、赛车还是解谜都行。把世界描述出来，Gamie 会搭好场景、镜头和规则，直接在浏览器里玩。'),
                [T('Three.js 3D', 'Three.js 3D'), T('2D canvas', '2D 画布'), T('One file', '单文件')],
                `${art('3d', 'made/covers/sunset-coast-gp-art.webp')}<div class="cap-ui cap-prompt"><p class="cap-type" data-type="${esc(T('A tiny racing circuit on a floating island at sunset: three laps, drift to fill your boost', '日落时漂浮小岛上的迷你赛道：跑三圈，漂移攒加速'))}"></p><div class="cap-uirow"><span class="cap-chip">${PIX('racer', 1)}3D<i>×</i></span><span class="cap-go">MAKE IT ▶</span></div></div>`) : '',
              (sc && edit) ? row('edit', 2, T('EDIT IN WORDS', '用话修改'), T('Change it by saying it', '想改哪里，直接说'),
                T('Not happy with something? Say it in plain words: a smoother road, a beach along one side, faster cars. You get a new version to play, and the old one is kept.', '哪里不满意，用大白话说就行：路面再平整一点、加一片海滩、车再快一点。改完就是一个新版本，旧版本也会留着。'),
                [T('Plain words', '大白话'), T('Versions', '版本记录'), T('No code', '不用写代码')],
                `${art('edit', 'made/covers/sunset-coast-gp.jpg')}<div class="cap-ui cap-chat"><span class="cap-who">${T('YOU', '你')}</span><p class="cap-type" data-type="${esc(edit)}"></p><span class="cap-ver">✓ V2</span></div>`) : '',
              nl ? row('devices', 3, T('PHONE + COMPUTER', '手机和电脑'), T('Plays on phones and computers', '手机电脑都能玩'),
                T('Games come with touch controls as well as the keyboard, so the same link works on a phone, a tablet or a computer.', '游戏自带触屏操作和键盘操作，同一个链接在手机、平板和电脑上都能玩。'),
                [T('Touch controls', '触屏操作'), T('Keyboard', '键盘'), T('Portrait or landscape', '横屏竖屏')],
                `${art('devices', 'made/covers/neon-lanes-art.webp')}<div class="cap-ui cap-pill">${PIX('phone', 2)}<span>${T('Touch + keyboard', '触屏 + 键盘')}</span></div>`) : '',
              mh ? row('feel', 4, T('GAME FEEL', '手感'), T('Ask for the feel by name', '想要的手感，点名就有'),
                T('Coyote time, a double jump, hit flashes, layered parallax: name the feel you want and it goes into the game.', '土狼时间、二段跳、命中闪光、多层视差：点名要什么手感，它就做进游戏里。'),
                [T('Coyote time', '土狼时间'), T('Double jump', '二段跳'), T('Parallax', '视差')],
                `${art('feel', 'made/covers/moss-hop-art.webp')}<svg class="cap-arc" viewBox="0 0 200 80" preserveAspectRatio="none"><path d="M6 74 Q 56 -6 100 40 Q 140 4 194 70" fill="none" stroke="#ffd34d" stroke-width="2.5" stroke-dasharray="4 6" stroke-linecap="round"/></svg><span class="cap-px p1">COYOTE TIME</span><span class="cap-px p2">DOUBLE JUMP</span><span class="cap-px p3">PARALLAX</span>`) : '',
            ].join('') + '</div>';
          })()}
        </section>
        ${introWall(T)}
        <section class="in-sec in-how">
          <div class="in-head in-head-c"><span class="in-k">STAGE 04 · ${T('HOW IT WORKS', '怎么用')}</span><h2>${T('One sentence. Three steps.', '一句话，三步出游戏。')}</h2></div>
          <ol class="st3">
            <li class="st3-i st3-say">
              <div class="st3-vis eng" aria-hidden="true">
                <span class="eng-tag"><i>01</i>${T('PROMPT', '提示词')}</span>
                <div class="m-gen">${[['racer', T('Racing', '赛车')], ['ops', T('Shooter', '射击')], ['hopper', T('Platform', '平台跳跃')]].map(([c, n], i) => `<span class="m-ch${i === 1 ? ' on' : ''}">${crewSvg(c)}<i>${n}</i></span>`).join('')}</div>
                <div class="m-box"><p class="m-type" data-type="${esc(T('A 3D shooter in a walled yard: hold it against waves of knights', '一个 3D 射击游戏：守住围墙里的院子，挡住一波波骑士'))}"></p><span class="m-send">↑</span></div>
              </div>
              <b>${T('Say it', '说出来')}</b><p>${T('Pick a genre with one tap, or write your own idea in a sentence. That is the whole setup.', '点一下选个类型，或者用一句话写下你的点子。准备工作就这些。')}</p>
            </li>
            <li class="st3-i st3-build">
              <div class="st3-vis eng" aria-hidden="true">
                <span class="eng-tag"><i>02</i>${T('BUILD', '构建')}</span>
                <div class="m-bar"><img src="brand/gamie-mark.svg?v=5" alt=""><b>${T('Working', '正在做')} · <span class="m-sec">0</span>s</b></div>
                <ul class="m-steps"><li>${T('Plan the game', '规划玩法')}</li><li>${T('Write the code', '写代码')}</li><li>${T('Play-test it', '试玩检查')}</li></ul>
                <div class="m-win"><span class="m-dots"><i></i><i></i><i></i></span><div class="m-px">${Array.from({ length: 60 }, (_, i) => { const r = Math.floor(i / 10), c = i % 10; const col = r < 2 ? '#26305c' : r === 2 ? (c % 3 ? '#26305c' : '#3a4c8c') : r === 3 ? (c % 4 === 1 ? '#7ae68f' : '#2fb85c') : r === 4 ? (c === 4 || c === 5 ? '#ff5a1f' : '#4a4858') : (c % 2 ? '#d8d6e4' : '#3a3848'); return `<i style="--k:${(i * 37) % 60};--c:${col}"></i>`; }).join('')}</div></div>
              </div>
              <b>${T('Gamie builds it', 'Gamie 来做')}</b><p>${T('It plans the game with you first, then writes it, tests it and fixes what breaks. You see the price before it starts.', '先和你把玩法定下来，再写代码、试玩、修问题。开始做之前你就能看到价格。')}</p>
            </li>
            <li class="st3-i st3-share">
              <div class="st3-vis eng" aria-hidden="true">
                <span class="eng-tag"><i>03</i>${T('PLAY', '试玩')}</span>
                <div class="m-game"><img src="made/covers/sunset-coast-gp-art.webp" alt="" loading="lazy">
                  <div class="m-top"><span class="m-rf">↻</span><span class="m-open">${T('Open', '打开')}</span><span class="m-pub">${T('Publish', '发布')}</span></div>
                  <span class="m-cur"></span><span class="m-toast">✓ ${T('Published · link copied', '已发布 · 链接已复制')}</span>
                </div>
              </div>
              <b>${T('Play and share it', '玩，然后分享')}</b><p>${T('Play it right away, change anything by saying so, then publish and send the link.', '马上就能玩，想改哪里直接说，然后发布、把链接发出去。')}</p>
            </li>
          </ol>
        </section>

        <section class="in-sec in-mcp">
          <div><span class="in-k">${T('FOR AGENT USERS', '给用 AI 助手的人')}</span><h3>${T('Already working in an AI agent?', '已经在用 AI 助手写代码？')}</h3><p>${T('Use Gamie MCP to build games from Claude, Cursor or any MCP client. Free and open source.', '用 Gamie MCP，在 Claude、Cursor 或任何支持 MCP 的工具里做游戏。免费、开源。')}</p></div>
          <a class="in-ghost" href="#/mcp">${T('Set up MCP', '设置 MCP')}<span aria-hidden="true">›</span></a>
        </section>

        ${introFaq(T)}

        <section class="h5-end in-end">
          <div class="h5-end-stage" aria-hidden="true"><canvas></canvas></div>
          <div class="h5-end-in"><span class="hud-k">${T('YOUR TURN', '轮到你了')}</span><b>${T('What game would you make?', '你会做一个什么游戏？')}</b><a class="kh-go" href="#/" data-introtop><span>${T('MAKE A GAME', '做一个游戏')}</span><svg viewBox="0 0 24 24" aria-hidden="true"><path d="M8 5l11 7-11 7z"/></svg></a></div>
        </section>
      </section>`;
    if (window.GamieArcade) heroStages.push(GamieArcade.stage($('.in-end .h5-end-stage canvas'), { mode: 'strip', seed: 9 }));
    // MAKE IT goes straight into the studio's first step with the sentence (one press, not two). While the studio is closed
    // it says so plainly and points to what works today; no sign-up, nothing collected.
    const toStudio = idea => {
      if (!idea) { const i = $('#ihIdea'); i?.focus(); return; }
      if (!CREATE_API) return soonModal();
      try { sessionStorage.setItem('pb-create-seed', JSON.stringify({ platform: 'both', orientation: 'landscape', mode: 'arcade', idea })); } catch {}
      track('intro/studio', 'seed', true);
      if (LANDING) leave('#/create/studio'); else location.hash = '#/create/studio';
    };
    const soonModal = () => {
      openModal(`
        <span class="tag"><span class="dot"></span>${T('AI GAME STUDIO', 'AI 游戏工作室')}</span>
        <h2 class="soon-h">${T('The studio opens soon.', '工作室很快开放。')}</h2>
        <p class="lead">${T('Until then, play the games made on Gamie, or make games from Claude or Cursor with Gamie MCP.', '在那之前，可以先玩玩在 Gamie 上做出来的游戏，或者用 Gamie MCP 在 Claude、Cursor 里做游戏。')}</p>
        <div class="soon-go"><button class="btn btn-accent" type="button" data-soon-play>${T('Play games made on Gamie', '玩 Gamie 上做的游戏')}</button><a class="btn" href="#/mcp">${T('Set up MCP', '设置 MCP')}</a></div>`);
      $('[data-soon-play]', modalBody)?.addEventListener('click', () => { closeModal(); $('#introPlay')?.scrollIntoView({ behavior: CALM ? 'auto' : 'smooth', block: 'start' }); });
      track('intro/soon', '', true);
    };
    introWorld(T, toStudio);
    // the wall only drifts while it is on screen
    const gw = $('.gw'); if (gw && 'IntersectionObserver' in window) { gw.classList.add('gw-off'); new IntersectionObserver(es => gw.classList.toggle('gw-off', !es[0].isIntersecting)).observe(gw); }
    const typeIn = el => { const t = el.dataset.type || ''; if (CALM) { el.textContent = t; return; } let i = 0; el.classList.add('typing'); const step = () => { el.textContent = t.slice(0, ++i); if (i < t.length) setTimeout(step, 16); else el.classList.remove('typing'); }; step(); };
    const capIO = new IntersectionObserver(es => es.forEach(e => { if (e.isIntersecting) { capIO.unobserve(e.target); e.target.closest('.cap')?.classList.add('in'); typeIn(e.target); } }), { threshold: .5 });
    $$('.cap [data-type], .st3 [data-type]').forEach(el => capIO.observe(el));
    const st3 = $('.st3');
    if (st3) {
      let t0 = 0, tick = 0;
      const sec = $('.m-sec', st3), run = on => { st3.classList.toggle('on', on); clearInterval(tick); if (on && !CALM) { t0 = performance.now(); tick = setInterval(() => { if (!st3.isConnected) return clearInterval(tick); sec.textContent = Math.floor((performance.now() - t0) / 1000) % 24 + 1; }, 1000); } };
      if (CALM) { st3.classList.add('on', 'calm'); sec.textContent = '23'; } else new IntersectionObserver(es => run(es[0].isIntersecting), { threshold: .3 }).observe(st3);
    }
    $$('.cap-devices .cap-vis, .cap-feel .cap-vis').forEach(el => { const io2 = new IntersectionObserver(es => es.forEach(e => { if (e.isIntersecting) { io2.disconnect(); e.target.closest('.cap')?.classList.add('in'); } }), { threshold: .4 }); io2.observe(el); });
    // the demo cabinet: a poster until you press start, then the real game in an iframe
    const show = (id, play) => {
      const m = demos.find(x => x.id === id) || demos[0]; if (!m) return;
      $('#inNow').textContent = m.title;
      $('#inScreen').innerHTML = play
        ? `<iframe src="made/${m.id}.html?v=${m.v || 1}" title="${esc(m.title)}" allow="fullscreen; autoplay; gamepad" allowfullscreen></iframe>`
        : `<button class="in-start" data-start="${m.id}"><img src="made/covers/${m.id}-art.webp" alt=""><span>${PIX('play', 4)}${T('PRESS START', '按开始')}</span></button>`;
      $('#inReceipt').innerHTML = `
        <span class="in-k">${T('THE PROMPT', '提示词')}</span>
        <p class="in-prompt">${esc(m.prompt)}</p>
        <div class="in-meta"><span>${m.kind}</span><span>${esc(m.genre)}</span>${m.model ? `<span>${esc(m.model)}</span>` : ''}${m.edits && m.edits.length ? `<span>${T(`+${m.edits.length} edit${m.edits.length > 1 ? 's' : ''}`, `另改了 ${m.edits.length} 次`)}</span>` : ''}</div>
        <p class="in-controls"><b>${T('Controls', '操作')}</b>${esc(m.controls)}</p>
        <div class="in-receipt-go"><a class="in-ghost" href="#/made/${m.id}">${T('Open full game', '打开完整页面')}<span aria-hidden="true">›</span></a><button class="in-ghost" data-remix="${m.id}">${T('Remix this prompt', '用这句改一个')}</button></div>`;
      $$('.in-pick').forEach(b => { const on = b.dataset.demo === m.id; b.classList.toggle('on', on); b.setAttribute('aria-selected', on); });
    };
    show(demos[0]?.id, false);
    app.querySelector('.intro').addEventListener('click', e => {
      const st = e.target.closest('[data-start]'); if (st) { show(st.dataset.start, true); track('intro/play', st.dataset.start, true); return; }
      const pk = e.target.closest('[data-demo]'); if (pk) { show(pk.dataset.demo, false); return; }
      const wl = e.target.closest('[data-wall]'); if (wl) { track('intro/wall', wl.dataset.wall, true); return; }
      const rx = e.target.closest('[data-remix]'); if (rx) {
        const m = demos.find(x => x.id === rx.dataset.remix); if (!m) return;
        try { sessionStorage.setItem('pb-create-seed', JSON.stringify({ platform: m.platform || 'both', orientation: m.platform === 'computer' ? '' : (m.portrait ? 'portrait' : 'landscape'), mode: m.mode || 'arcade', idea: m.prompt })); } catch {}
        track('intro/remix', m.id, true); location.hash = CREATE_API ? '#/create/studio' : '#/create'; return;
      }
      // the last call to action: back up to the island, ready to type
      if (e.target.closest('[data-introtop]')) { e.preventDefault(); window.scrollTo({ top: 0, behavior: CALM ? 'auto' : 'smooth' }); setTimeout(() => $('#ihIdea')?.focus({ preventScroll: true }), CALM ? 0 : 450); return; }
      if (e.target.closest('[data-introscroll]')) { e.preventDefault(); $('#introPlay').scrollIntoView({ behavior: CALM ? 'auto' : 'smooth', block: 'start' }); }
    });
  }

  // ---------- home (phase 3, 2026-12-03; prototype research_notes/设计学习/prototypes/p26-play-mark) ----------
  // Home is the tool. Top: the arcade city at dusk behind the logo you can play (playmark.js), then one box with a small
  // toolbar (3D, type, phone first, send) and a tray (template, game feel, surprise). Under it, right away, the games:
  // tabs with pixel marks; Featured = three stages (made on Gamie / templates / community picks). Cards keep the old hover:
  // yellow corner brackets + PRESS START, a pixel kind tag, the prompt under the title. Returning and signed-in visitors
  // also get "continue" + their games above the wall.
  const HB_GENRES = ['racing', 'driving', 'shooter', 'platformer', 'puzzle', 'rhythm'];
  const HB_ICON = { racing: 'racer', driving: 'taxi', shooter: 'blaster', platformer: 'platform', puzzle: 'puzzle', rhythm: 'note' };
  const HB_CREW = { racing: 'racer', driving: 'cabby', shooter: 'ops', platformer: 'hopper', puzzle: 'blocks', rhythm: 'beat' };
  // the genre crew (DESIGN.md, 2026-12-03): every member is the brand kit V3 mark (brand/gamie-mark.svg, paths unchanged),
  // with its own body colour and one prop on its head. The captain is the logo itself, pixel blocks included.
  // Black parts of the props follow the text colour (currentColor), so they read on dark and light.
  const crewSvg = (() => {
    const INK = '#111113', COL = { gamie: '#FF5722', racer: '#FF3D57', cabby: '#FFC43D', ops: '#8EA4BE', hopper: '#7BD23C', blocks: '#3DA5FF', beat: '#F052C8' };
    const BODY = 'M99 33C64 33 40 62 30 102C18.5 148 9.5 195 5 238C.5 282 25 314 67 314C93 314 119 301 150 289C196.5 271 254 260 283 232C306 210 305 176 282 150C264 130 239 115 217 98C186 74 151 49 130 40C119 35 108 33 99 33Z';
    const VISOR = 'M119 134C136 134 147 142 160 141C176 140 187 130 204 130C232 130 254 151 255 180C256.2 208 238 230 212 230C196 230 184 221 171 222C149 223.7 133 244 108 244C79 244 59 222 60 193C61 160 85 134 119 134Z';
    // states (DESIGN.md v6 §3): idle; 'work' looks right with a spark (building); 'done' has ^ ^ eyes and a white tick
    const eyes = (c, state) => state === 'done'
      ? `<g fill="none" stroke="${c}" stroke-width="13" stroke-linecap="round" stroke-linejoin="round"><path d="M125 192l15-17 15 17"/><path d="M191 186l15-17 15 17"/></g>`
      : `<g fill="${c}"${state === 'work' ? ' transform="translate(17 -3)"' : ''}><rect x="128.5" y="161" width="21" height="44" rx="10.5" transform="rotate(-5 139 183)"/><rect x="194.5" y="155" width="21" height="44" rx="10.5" transform="rotate(-5 205 177)"/></g>`;
    const FX = { work: '<path class="crew-fx" d="M296 52l6 15 15 6-15 6-6 15-6-15-15-6 15-6z" fill="#FFD34D"/>', done: '<circle cx="262" cy="270" r="40" fill="#fff"/><path d="M243 270l13 13 25-27" stroke="#111113" stroke-width="12" fill="none" stroke-linecap="round" stroke-linejoin="round"/>' };
    let flag = ''; for (let r = 0; r < 3; r++) for (let c = 0; c < 4; c++) if ((r + c) % 2 === 0) flag += `<rect x="${118 + c * 18}" y="${-52 + r * 16}" width="18" height="16" fill="${INK}"/>`;
    const PROP = {
      gamie: `<g fill="${COL.gamie}"><rect x="255.8" y="7.65" width="43" height="43" rx="8"/><rect x="214.2" y="47.2" width="35" height="35" rx="6.5"/><rect x="256.5" y="78.2" width="30.35" height="30.35" rx="5.6"/></g>`,
      racer: `<rect x="108" y="-56" width="9" height="96" rx="4.5" fill="currentColor"/><rect x="117" y="-52" width="72" height="48" rx="4" fill="#fff"/>${flag}`,
      cabby: `<rect x="62" y="-6" width="84" height="40" rx="10" fill="#FF8A1F"/><rect x="62" y="22" width="84" height="12" rx="4" fill="${INK}" opacity=".18"/><text x="104" y="21" text-anchor="middle" font-family="Archivo, sans-serif" font-weight="900" font-size="22" fill="${INK}">TAXI</text>`,
      ops: `<rect x="95" y="-34" width="8" height="70" rx="4" fill="currentColor"/><circle cx="99" cy="-38" r="13" fill="#FF3D57"/>`,
      hopper: `<path d="M101 36C101 18 102 2 104-10" stroke="#2E7D1F" stroke-width="9" fill="none" stroke-linecap="round"/><path d="M104-8C84-30 52-30 40-16C58-2 88 0 104-8Z" fill="#9BE45C"/><path d="M104-8C118-36 150-44 166-30C152-10 124-2 104-8Z" fill="#9BE45C"/>`,
      blocks: `<g fill="#9FD3FF"><rect x="232" y="-6" width="52" height="52" rx="9" transform="rotate(12 258 20)"/><rect x="176" y="18" width="38" height="38" rx="7" transform="rotate(-10 195 37)"/><rect x="262" y="66" width="34" height="34" rx="6" transform="rotate(8 279 83)"/></g>`,
      beat: `<g fill="currentColor"><ellipse cx="236" cy="62" rx="22" ry="16" transform="rotate(-20 236 62)"/><rect x="250" y="-24" width="9" height="86" rx="4"/><path d="M255-24C278-14 296-4 298 22C288 8 274 4 255 4Z"/></g>`,
    };
    return (id, cls = '', state = '') => { const ops = id === 'ops', prop = PROP[id] || '', back = id === 'gamie' ? '' : prop;
      return `<svg class="crew${cls ? ' ' + cls : ''}${state ? ' is-' + state : ''}" viewBox="-12 -64 330 392" aria-hidden="true" focusable="false">${back}<path d="${BODY}" fill="${COL[id] || COL.gamie}"/>${id === 'gamie' ? prop : ''}<path d="${VISOR}" fill="${ops ? INK : '#fff'}"/>${eyes(ops ? '#FF3D57' : INK, state)}${FX[state] || ''}</svg>`; };
  })();
  const HB_3D = { racing: true, driving: true };
  const hbLabel = g => ZH ? g.name[1].replace(/^3D /, '') : GENRE_CAP[g.id];
  const HB_GKEY = { racing: 'racing', driving: 'driving', shooter: 'shooter', action: 'shooter', survivor: 'shooter', platformer: 'platformer', puzzle: 'puzzle', rhythm: 'rhythm' };
  const hbGenreOf = list => { for (const x of [].concat(list || [])) { const k = HB_GKEY[String(x).toLowerCase()]; if (k) return k; } return ''; };
  // the old home's arcade scene, recoloured to a warm dusk that sits on the page's charcoal
  const HB_SCENE = (() => {
    const O = { sky: ['#0a0820', '#0f0b2b', '#151036', '#1c1444', '#251953', '#321e62', '#45246f', '#5e2a79'], far: ['#4a3596', '#3b2a80', '#261b5e'], city: ['#2a1a58', '#3a2672', '#19133f', '#1f174b', '#281f5c', '#120c30', '#3d1f6e'], grass: ['#5fe68a', '#2fb85c', '#1f8f4a'], brick: ['#a5592f', '#7a3b22', '#3a1c12'] };
    const S = { sky: ['#0c0c0e', '#0d0d0f', '#100f10', '#141211', '#191513', '#201914', '#2a1f17', '#36271b'], far: ['#2a2c33', '#22252c', '#191b21'], city: ['#14181f', '#1d232c', '#10141a', '#12161d', '#181d25', '#0b0e13', '#1c222b'], grass: ['#59654f', '#424c3b', '#303829'], brick: ['#694934', '#4d3527', '#2a1d16'] };
    const m = {}; Object.keys(O).forEach(k => O[k].forEach((h, i) => { m[h] = S[k][i]; }));
    return Object.assign(m, { '#ffd34d': '#ffc86b', '#ff9e5e': '#ff9a52', '#7fe8ff': '#ffc86b', '#ff3b5c': '#ff7a45', '#ff5fae': '#ff7a45', '#6b2a5a': '#2a2020', '#2f5a7a': '#2a2622', '#5a4f9e': '#3c4250', '#c9c1ff': '#a0a8b8', '#2e2370': '#151a22' });
  })();
  const hbCorners = '<i class="hc-cn tl"></i><i class="hc-cn tr"></i><i class="hc-cn bl"></i><i class="hc-cn br"></i>';
  // one card for everything on the wall: c = { href, img, poster, title, tag, label, text, own, go }
  const hbCard = (c, i = 0) => `<a class="hc" href="${c.href}" style="animation-delay:${Math.min(i, 8) * 35}ms"><span class="hc-f"><span class="hc-shot">${c.poster || ''}${c.img ? `<img src="${esc(c.img)}" alt="" loading="lazy" decoding="async" referrerpolicy="no-referrer" onerror="this.remove()">` : ''}${c.tag ? `<span class="hc-tag">${esc(c.tag)}</span>` : ''}<span class="hc-press"><i>▶</i>${c.go || 'PRESS START'}</span></span>${hbCorners}</span><span class="hc-t">${esc(c.title)}</span>${c.text ? `<span class="hc-sub${c.own ? ' own' : ''}"><em>${c.label}</em><span>${esc(c.text)}</span></span>` : ''}</a>`;
  const hbMade = m => { const raw = (window.PB_MADE || []).find(x => x.id === m.id); return { k: 'made', g: hbGenreOf(raw && raw.genre[0]), href: `#/made/${m.id}`, img: `made/covers/${m.id}-art.webp`, title: m.title, tag: m.kind, label: 'PROMPT', text: m.prompt, own: true }; };
  const hbTpl = g => ({ k: 'tpl', g: hbGenreOf(g.genres), href: `#/game/${g.id}`, img: g.cover || `games/covers/${g.id}.jpg`, title: g.title, tag: g.is3d ? '3D' : '2D', label: 'RECIPE', text: g.prompt, go: 'REMIX' });
  const hbPick = d => ({ k: 'comm', g: hbGenreOf(d.genre), href: gLink(d), img: WEAK_COVER.has(d.title) ? '' : d.cover, poster: pixPoster(d), title: d.title, tag: 'WEB', label: 'BY', text: d.creator || host(d.url) });
  const hbProject = p => ({ href: `#/create/studio/${esc(p.id)}`, poster: `<span class="hc-proj glow" style="--c:${glowC(projGenre(p), p.title)}"><b>${esc((p.title || '?')[0].toUpperCase())}</b></span>`, title: p.title || (ZH ? '未命名游戏' : 'Untitled game'), tag: `V${p.versions?.length || 0}`, label: ZH ? '改过' : 'CHANGED', text: ago(p.updated), go: ZH ? '继续' : 'CONTINUE' });
  const hbStage = (k, ic, title, href, more, cards, cls = '') => `<section class="hb-st ${cls}"><span class="hb-k">${k}</span><div class="hb-sh"><h2>${PIX(ic, 2)}${title}</h2>${href ? `<a href="${href}">${more} ›</a>` : ''}</div><div class="hb-grid">${cards.map(hbCard).join('')}</div></section>`;

  // Make it = insert coin (2026-12-03). The button kicks, a square pixel ring flashes out of it, pixel coins spray up and
  // fall with gravity, a few white sparks pop, and one big coin arcs into the logo's joystick ball, which flashes when it
  // lands (the little Gamie on the logo jumps at the same moment). Only yellow and white, short, gone in about a second.
  function hbLaunch(btn, markHost) {
    if (!btn || CALM) return;
    const r = btn.getBoundingClientRect(), cx = r.left + r.width / 2, cy = r.top + r.height / 2;
    const fx = document.createElement('div'); fx.className = 'hb-fx'; fx.setAttribute('aria-hidden', 'true'); document.body.appendChild(fx);
    const COIN = window.GamieArcade ? GamieArcade.url('coin', 3) : '';
    const put = (cls, size, html = '') => { const el = document.createElement(COIN && cls === 'hb-fx-coin' ? 'img' : 'i'); el.className = cls; if (el.tagName === 'IMG') el.src = COIN; el.style.cssText = `left:${cx - size / 2}px;top:${cy - size / 2}px;width:${size}px;height:${size}px`; if (html) el.innerHTML = html; fx.appendChild(el); return el; };
    btn.classList.remove('kick'); void btn.offsetWidth; btn.classList.add('kick');
    // the ring
    put('hb-fx-ring', 34).animate([{ transform: 'scale(.6)', opacity: 1 }, { transform: 'scale(2.6)', opacity: 0 }], { duration: 420, easing: 'steps(5)' });
    // the spray: each coin flies on its own arc and falls
    for (let i = 0; i < 14; i++) {
      const a = (-160 + Math.random() * 140) * Math.PI / 180, v = 190 + Math.random() * 190, vx = Math.cos(a) * v, vy = Math.sin(a) * v, g = 900, T = .75 + Math.random() * .35;
      const frames = []; for (let k = 0; k <= 8; k++) { const t = T * k / 8; frames.push({ transform: `translate(${vx * t}px, ${vy * t + g * t * t / 2}px) rotateY(${k * 90}deg)`, opacity: k > 6 ? 1 - (k - 6) / 2 : 1 }); }
      put('hb-fx-coin', 14 + Math.random() * 6).animate(frames, { duration: T * 1000, easing: 'linear', delay: Math.random() * 60, fill: 'both' });
    }
    for (let i = 0; i < 10; i++) {
      const a = Math.random() * Math.PI * 2, d = 26 + Math.random() * 30;
      put('hb-fx-spark', 4).animate([{ transform: 'translate(0,0)', opacity: 1 }, { transform: `translate(${Math.cos(a) * d}px, ${Math.sin(a) * d}px)`, opacity: 0 }], { duration: 380, easing: 'steps(4)', fill: 'both' });
    }
    // one big coin into the joystick ball
    const ball = markHost && markHost.querySelector('.ball');
    const tr = ball ? ball.getBoundingClientRect() : null;
    if (tr && tr.width) {
      const tx = tr.left + tr.width / 2 - cx, ty = tr.top + tr.height / 2 - cy, hx = tx / 2, hy = Math.min(ty, 0) - 120, frames = [];
      for (let k = 0; k <= 10; k++) { const t = k / 10, x = 2 * (1 - t) * t * hx + t * t * tx, y = 2 * (1 - t) * t * hy + t * t * ty; frames.push({ transform: `translate(${x}px, ${y}px) scale(${1 + Math.sin(t * Math.PI) * .5}) rotateY(${k * 72}deg)` }); }
      const big = put('hb-fx-coin big', 26); big.animate(frames, { duration: 560, easing: 'cubic-bezier(.4,0,.6,1)', delay: 90, fill: 'both' }).onfinish = () => {
        big.remove();
        const fl = document.createElement('i'); fl.className = 'hb-fx-ring hit'; fl.style.cssText = `left:${cx + tx - 20}px;top:${cy + ty - 20}px;width:40px;height:40px`; fx.appendChild(fl);
        fl.animate([{ transform: 'scale(.5)', opacity: 1 }, { transform: 'scale(2)', opacity: 0 }], { duration: 360, easing: 'steps(4)', fill: 'both' });
      };
    }
    hud(ZH ? '开始做游戏！' : "LET'S BUILD!", 'coin');
    setTimeout(() => fx.remove(), 1500);
  }

  function home() {
    heroStages.forEach(x => x.destroy()); heroStages = [];
    const genres = HB_GENRES.map(id => STARTER_GENRES.find(g => g.id === id)).filter(Boolean);
    const issue = WEEKS[0], good = d => d && d.cover && !WEAK_COVER.has(d.title);
    const picks = [...(issue ? issue.games.map(p => p.d) : []).filter(good), ...BEST.map(t => DISC.find(d => d.title === t)).filter(good)].filter((d, i, a) => a.indexOf(d) === i).slice(0, 12).map(hbPick);
    const made = ['sunset-coast-gp', 'neon-fare', 'yard-siege', 'moss-hop', 'prism-garden', 'neon-lanes'].map(id => MADE.find(m => m.id === id)).filter(Boolean).map(hbMade);
    const tpls = ['neon-drift', 'swarm-arena', 'sky-hop', 'tile-forge', 'pulse-lanes', 'bloom-guard'].map(id => byId[id]).filter(Boolean).map(hbTpl)
      .concat(games.filter(g => !g.parent && !['neon-drift', 'swarm-arena', 'sky-hop', 'tile-forge', 'pulse-lanes', 'bloom-guard'].includes(g.id)).map(hbTpl));
    const WALL = [...made, ...tpls, ...picks];
    const T2 = (en, zh) => (ZH ? zh : en);
    const TABS = [['all', T2('Featured', '精选'), 'star'], ['made', T2('Made on Gamie', 'Gamie 出品'), 'mascot'], ['tpl', T2('Templates', '模板'), 'gamepad'], ['comm', T2('Community picks', '社区精选'), 'heart'], ...genres.map(g => ['g:' + g.id, hbLabel(g), HB_ICON[g.id]])];
    app.innerHTML = `
      <section class="hb" data-noi18n>
        <div class="hb-hero">
          <div class="hb-scene" aria-hidden="true"><canvas></canvas></div>
          <h1 class="hb-h1">${T2('Gamie — type an idea, play it in minutes', 'Gamie：写下一个点子，几分钟后就能玩')}</h1>
          <div class="hb-mark" id="hbMark"><img src="brand/gamie-wordmark-on-dark.svg?v=5" alt="Gamie"></div>
          <p class="hb-hint" id="hbHint"></p>
          <a class="kh-cont" id="khCont" hidden></a>
          <div class="hb-compose">
            <form class="hb-box" id="khMake" aria-label="${T2('Make a game', '做一个游戏')}">
              <textarea class="hb-idea kh-idea" rows="2" maxlength="4000" aria-label="${T2('Describe your game', '描述你的游戏')}"></textarea>
              <div class="hb-ref" id="hbRef" hidden></div>
              <div class="hb-tb">
                ${CREATE_API ? `<button type="button" class="hb-tool hb-add" data-attach aria-label="${T2('Add a reference image', '加一张参考图')}" title="${T2('Add a reference image: a sketch, a screenshot, a character', '加一张参考图：草图、截图、角色图都行')}"><svg viewBox="0 0 24 24" aria-hidden="true"><path d="M12 5v14M5 12h14"/></svg></button><input type="file" id="hbFile" accept="image/png,image/jpeg,image/webp,image/gif,image/*" hidden>` : ''}
                <button type="button" class="hb-tool hb-3d" data-3d aria-pressed="false"><svg viewBox="0 0 24 24" aria-hidden="true"><path d="M12 3l8 4.5v9L12 21l-8-4.5v-9z"/><path d="M4 7.5l8 4.5 8-4.5M12 12v9"/></svg><span>3D</span></button>
                <button type="button" class="hb-tool" data-type aria-haspopup="menu" aria-expanded="false"><svg viewBox="0 0 24 24" aria-hidden="true"><rect x="4" y="4" width="6.5" height="6.5" rx="1.5"/><rect x="13.5" y="4" width="6.5" height="6.5" rx="1.5"/><rect x="4" y="13.5" width="6.5" height="6.5" rx="1.5"/><circle cx="16.75" cy="16.75" r="3.25"/></svg><span class="hb-lbl" id="hbType"></span></button>
                <span class="hb-sp"></span>
                <div class="hb-seg" role="radiogroup" aria-label="${T2('Plays on', '在哪玩')}">
                  <button type="button" role="radio" aria-checked="false" data-plat="computer" title="${T2('Made for a computer: keyboard and mouse', '为电脑做：键盘和鼠标')}"><svg viewBox="0 0 24 24" aria-hidden="true"><rect x="3" y="4.5" width="18" height="12" rx="2"/><path d="M8.5 20h7M12 16.5V20"/></svg><span>${T2('Desktop', '电脑')}</span></button>
                  <button type="button" role="radio" aria-checked="false" data-plat="phone" title="${T2('Made for a phone: touch controls', '为手机做：触屏操作')}"><svg viewBox="0 0 24 24" aria-hidden="true"><rect x="7" y="3" width="10" height="18" rx="2.5"/><path d="M11 18h2"/></svg><span>${T2('Phone', '手机')}</span></button>
                  <button type="button" role="radio" aria-checked="true" data-plat="both" title="${T2('Works on both', '两边都能玩')}"><svg viewBox="0 0 24 24" aria-hidden="true"><rect x="2.5" y="5" width="13" height="9" rx="1.5"/><path d="M6 18h5"/><rect x="16" y="9" width="6" height="11" rx="1.5"/></svg><span>${T2('Both', '都要')}</span></button>
                </div>
                <button type="submit" class="hb-send" aria-label="${T2('Make it', '开做')}"><svg viewBox="0 0 24 24" aria-hidden="true"><path d="M12 19V5M6 11l6-6 6 6"/></svg></button>
              </div>
              <div class="hb-menu" id="hbMenu" role="menu">${genres.map(g => `<button type="button" role="menuitemradio" aria-checked="false" data-genre="${g.id}">${crewSvg(HB_CREW[g.id])}${esc(hbLabel(g))}</button>`).join('')}</div>
            </form>
            <div class="hb-tray">
              <a href="#/games"><svg viewBox="0 0 24 24" aria-hidden="true"><path d="M6 3h9l3 3v15H6z"/><path d="M9 8h6v5H9z"/><path d="M9 17h2M13 17h2"/></svg><span>${T2('Start from a template', '从模板开始')}</span></a>
              <a href="#/mechanics"><svg viewBox="0 0 24 24" aria-hidden="true"><path d="M4 15c2-6 4-6 6 0s4 6 6 0 3-4 4-4"/></svg><span>${T2('Add game feel', '加手感')}</span></a>
              <button type="button" data-surprise><svg viewBox="0 0 24 24" aria-hidden="true"><rect x="4" y="4" width="16" height="16" rx="3.5"/><circle cx="9" cy="9" r=".8"/><circle cx="15" cy="15" r=".8"/><circle cx="15" cy="9" r=".8"/><circle cx="9" cy="15" r=".8"/></svg><span>${T2('Surprise me', '随便来一个')}</span></button>
            </div>
          </div>
        </div>
        <div id="khMine"></div>
        <section class="hb-wall">
          <div class="hb-tabs"><div class="hb-tabrow" role="tablist" aria-label="${T2('Games', '游戏')}">${TABS.map(([id, n, ic], i) => `<button type="button" class="hb-tab" role="tab" data-tab="${id}" aria-selected="${!i}">${PIX(ic, 2)}${esc(n)}</button>`).join('')}</div></div>
          <div id="hbWall"></div>
        </section>
      </section>`;

    const form = $('#khMake'), idea = $('.hb-idea', form), send = $('.hb-send', form), menu = $('#hbMenu');
    let orient = 'portrait', platform = 'both', genre = null, d3 = false, ref = null;
    // the arcade scene and the playable logo (both optional: the page works without them)
    if (window.GamieArcade) { const st = GamieArcade.stage($('.hb-scene canvas'), { typing: () => document.activeElement === idea, recolor: HB_SCENE }); heroStages.push(st); home.stage = st; }
    let mark = null;
    import('./playmark.js?v=2').then(m => { const host = $('#hbMark'); if (!host) return; mark = m.mount(host, $('#hbHint'), { zh: ZH, calm: CALM }); if (mark) heroStages.push(mark); }).catch(() => {});
    // the box: grows with the text; the send button wakes up when there is something to send
    const grow = () => { idea.style.height = 'auto'; idea.style.height = Math.min(idea.scrollHeight, 240) + 'px'; send.classList.toggle('on', !!idea.value.trim()); };
    typePlaceholder(idea);
    const set3d = on => { d3 = on; $('[data-3d]', form).setAttribute('aria-pressed', on); };
    const setType = g => {
      genre = g;
      $('#hbType').innerHTML = g ? esc(hbLabel(g)) : `<span class="hb-ph">${T2('Select type', '选择类型')}</span>`;
      $$('button', menu).forEach(b => b.setAttribute('aria-checked', b.dataset.genre === g?.id));
      if (!g) { orient = 'portrait'; return; }
      orient = g.orient || 'portrait'; set3d(!!HB_3D[g.id]);
      const text = ZH ? g.prompt[1] : g.prompt[0];
      if (CALM) { idea.value = text; grow(); } else { const job = (setType.job = (setType.job || 0) + 1); idea.value = ''; let i = 0; const step = () => { if (job !== setType.job) return; idea.value = text.slice(0, i += 2); grow(); if (i < text.length) setTimeout(step, 14); }; step(); }
      idea.focus({ preventScroll: true });
    };
    setType(null);
    // a reference image (sketch, screenshot, character) goes to the studio with the idea; your own sprites and sounds are
    // added later in the studio's Assets panel
    const drawRef = () => { const b = $('#hbRef'); if (!b) return; b.hidden = !ref; b.innerHTML = ref ? `<span class="hb-refc"><img src="${ref.thumb}" alt=""><span>${T2('Reference image', '参考图')}</span><button type="button" data-unref aria-label="${T2('Remove the image', '去掉这张图')}"><svg viewBox="0 0 24 24" aria-hidden="true"><path d="M7 7l10 10M17 7L7 17"/></svg></button></span>` : ''; };
    const shrink = file => new Promise((ok, bad) => {
      if (!file || !/^image\//.test(file.type)) return bad(new Error(T2('Pick an image file (PNG, JPEG, WebP or GIF).', '选一张图片（PNG、JPEG、WebP 或 GIF）。')));
      if (file.size > 25e6) return bad(new Error(T2('That image is too big. Pick one under 25 MB.', '这张图太大了，换一张 25 MB 以内的。')));
      const url = URL.createObjectURL(file), img = new Image();
      img.onload = () => { const draw = (max, q) => { const k = Math.min(1, max / Math.max(img.naturalWidth, img.naturalHeight)), c = document.createElement('canvas'); c.width = Math.max(1, Math.round(img.naturalWidth * k)); c.height = Math.max(1, Math.round(img.naturalHeight * k)); const x = c.getContext('2d'); x.fillStyle = '#16151a'; x.fillRect(0, 0, c.width, c.height); x.drawImage(img, 0, 0, c.width, c.height); return c.toDataURL('image/jpeg', q); }; URL.revokeObjectURL(url); ok({ data: draw(1280, 0.85), thumb: draw(96, 0.6) }); };
      img.onerror = () => { URL.revokeObjectURL(url); bad(new Error(T2('Could not read that image. Try a PNG or JPEG.', '读不了这张图，换成 PNG 或 JPEG 试试。'))); };
      img.src = url;
    });
    $('#hbFile')?.addEventListener('change', async e => { const f = e.target.files?.[0]; e.target.value = ''; if (!f) return; try { ref = await shrink(f); drawRef(); idea.focus({ preventScroll: true }); } catch (err) { toast(err.message); } });
    const openMenu = on => { menu.classList.toggle('open', on); $('[data-type]', form).setAttribute('aria-expanded', on); if (on) menu.style.left = $('[data-type]', form).offsetLeft + 'px'; };
    form.addEventListener('click', e => {
      if (e.target.closest('[data-type]')) { e.stopPropagation(); openMenu(!menu.classList.contains('open')); return; }
      const m = e.target.closest('[data-genre]'); if (m) { setType(genres.find(g => g.id === m.dataset.genre)); openMenu(false); return; }
      if (e.target.closest('[data-3d]')) { set3d(!d3); return; }
      const pl = e.target.closest('[data-plat]'); if (pl) { platform = pl.dataset.plat; $$('[data-plat]', form).forEach(b => b.setAttribute('aria-checked', b === pl)); return; }
      if (e.target.closest('[data-attach]')) { $('#hbFile').click(); return; }
      if (e.target.closest('[data-unref]')) { ref = null; drawRef(); idea.focus({ preventScroll: true }); }
    });
    const closeMenu = e => { if (!$('#hbMenu')) return removeEventListener('click', closeMenu); if (!e.target.closest('#hbMenu, [data-type]')) openMenu(false); };
    addEventListener('click', closeMenu);
    $('[data-surprise]').addEventListener('click', () => { const pool = genres.filter(g => g !== genre); setType(pool[Math.floor(Math.random() * pool.length)]); });
    idea.addEventListener('input', e => { if (e.isTrusted) setType.job = (setType.job || 0) + 1; grow(); home.stage?.hop?.(); });
    idea.addEventListener('keydown', e => { if (e.key === 'Enter' && !e.shiftKey && !e.isComposing) { e.preventDefault(); form.requestSubmit(); } if (e.key === 'Escape') openMenu(false); });
    form.addEventListener('submit', e => {
      e.preventDefault();
      let v = idea.value.trim(); if (!v) { idea.focus(); form.classList.remove('kit-pulse'); void form.offsetWidth; form.classList.add('kit-pulse'); return; }
      if (d3 && !/\b3d\b|3D/i.test(v)) v += ZH ? '（做成 3D）' : ' Make it 3D.';
      const go = () => { if (!CREATE_API) { location.hash = '#/create'; return; } const seed = { platform, orientation: platform === 'computer' ? '' : orient, mode: 'arcade', genre: genre?.id || '', idea: v }; try { sessionStorage.setItem('pb-create-seed', JSON.stringify(ref ? { ...seed, ref } : seed)); } catch { try { sessionStorage.setItem('pb-create-seed', JSON.stringify(seed)); } catch {} } track('create/home-start', platform, true); location.hash = '#/create/studio'; };
      if (CALM) return go();
      hbLaunch(send, $('#hbMark')); home.stage?.jump?.(); setTimeout(() => mark?.cheer?.(), 380);
      setTimeout(go, 1050);
    });
    // a genre or idea handed over from the intro page
    setTimeout(() => { let gid = null, iv = null; try { gid = sessionStorage.getItem('pb-home-genre'); iv = sessionStorage.getItem('pb-home-idea'); sessionStorage.removeItem('pb-home-genre'); sessionStorage.removeItem('pb-home-idea'); } catch {} const g = gid && genres.find(x => x.id === gid); if (g) setType(g); if (iv) { idea.value = iv; grow(); } if (g || iv) idea.focus({ preventScroll: true }); }, 0);

    // the wall
    const drawWall = tab => {
      const box = $('#hbWall'); if (!box) return;
      if (tab === 'all') {
        box.innerHTML = [
          made.length ? hbStage('STAGE 01', 'mascot', T2('Made with Gamie', '用 Gamie 做的'), '#/play', T2('All games', '全部游戏'), made.slice(0, 6)) : '',
          tpls.length ? hbStage('STAGE 02', 'gamepad', T2('Start from a template', '从模板开始'), '#/games', T2('All templates', '全部模板'), tpls.slice(0, 6)) : '',
          picks.length ? hbStage('STAGE 03', 'heart', T2('Community picks', '社区精选'), issue ? `#/week/${issue.id}` : '#/weeks', T2('All picks', '全部精选'), picks.slice(0, 6)) : '',
        ].join('');
        return;
      }
      const list = WALL.filter(c => c.k === tab || tab === 'g:' + c.g);
      box.innerHTML = list.length ? `<div class="hb-grid hb-flat">${list.map(hbCard).join('')}</div>` : `<p class="hb-none">${T2('Nothing here yet.', '这里还没有。')}</p>`;
    };
    drawWall('all');
    $('.hb-tabrow').addEventListener('click', e => { const b = e.target.closest('.hb-tab'); if (!b) return; $$('.hb-tab').forEach(t => t.setAttribute('aria-selected', t === b)); drawWall(b.dataset.tab); });

    // who is visiting: projects and plays in this browser make a returning visitor; an account makes a signed-in one
    const recent = recentGames().slice(0, 3);
    const drawMine = (projects, user) => {
      const mine = $('#khMine'), cont = $('#khCont'); if (!mine) return;
      const last = projects[0], lastPlay = recent[0];
      if (last) {
        cont.href = `#/create/studio/${last.id}`; cont.hidden = false;
        cont.innerHTML = `<span class="kh-ca glow" style="--c:${glowC(projGenre(last), last.title)}"><b>${esc((last.title || '?')[0].toUpperCase())}</b></span><span class="kh-ct"><i>CONTINUE</i><b>${esc(last.title || (ZH ? '未命名游戏' : 'Untitled game'))}</b><span>v${last.versions?.length || 0} · ${ZH ? `${ago(last.updated)}改过` : `changed ${ago(last.updated)}`}</span></span><span class="kh-cbtn">${ZH ? '继续 ▶' : 'Continue ▶'}</span>`;
      } else if (lastPlay) {
        cont.href = gLink(lastPlay); cont.hidden = false;
        cont.innerHTML = `<span class="kh-ca glow" style="--c:${glowC(lastPlay.genre, lastPlay.title)}">${lastPlay.cover && !WEAK_COVER.has(lastPlay.title) ? `<img src="${esc(lastPlay.cover)}" alt="" referrerpolicy="no-referrer" onerror="this.remove()">` : ''}</span><span class="kh-ct"><i>PLAY AGAIN</i><b>${esc(lastPlay.title)}</b><span>${ZH ? '上次玩过' : 'You played this last'}${lastPlay.creator ? ` · ${esc(lastPlay.creator)}` : ''}</span></span><span class="kh-cbtn">${ZH ? '玩 ▶' : 'Play ▶'}</span>`;
      } else cont.hidden = true;
      let html = '';
      if (user && projects.length) html += hbStage('MY GAMES', 'mascot', T2('Your games', '你的游戏'), '#/create/studio', T2('My games', '我的游戏'), projects.slice(0, 3).map(hbProject), 'hb-mine');
      if (recent.length) html += hbStage('CONTINUE PLAYING', 'play', T2('Jump back in', '接着玩'), '#/library', T2('Library', '游戏库'), recent.map(hbPick), 'hb-mine');
      mine.innerHTML = html;
    };
    drawMine([], null);
    readProjects().then(list => {
      const projects = list.filter(p => p.versions?.length || p.title);
      drawMine(projects, null);
      if (!CREATE_API) return;
      loadCloud().then(async cloud => {
        if (!cloud) return; await cloud.ready; const u = cloud.user; if (!u || !$('#khMine')) return;
        drawMine(projects, u);
      });
    });
  }
  // genre short names (also used by the Create page)
  const GENRE_CAP = { racing: 'Racer', driving: 'City drive', shooter: 'Shooter', platformer: 'Platform', puzzle: 'Puzzle', rhythm: 'Rhythm', defense: 'Defense', runner: 'Runner' };
  // ---------- create: one hub for making games (AI studio, asset makers, templates, game feel, MCP) ----------
  // The prompt box hands its choices to the studio through sessionStorage ('pb-create-seed'); create.js picks them up.
  // Genre cards under the studio prompt (HANDOFF B2). Each picture is a real screenshot of a game made with Gamie or one of our
  // templates. A click fills in a written prompt the person can edit; the 3D ones say "3D" so the studio loads the free model kit.
  const STARTER_GENRES = [
    { id: 'racing', name: ['3D racing', '3D 赛车'], img: 'made/covers/sunset-coast-gp.jpg', orient: 'landscape',
      prompt: ['A 3D arcade racer on a seaside circuit at sunset: three laps against five rival cars, drift through the corners, and a clean drift fills a boost meter.', '一款 3D 街机赛车，赛道在日落的海边：和 5 辆对手车跑 3 圈，过弯漂移，漂得干净就攒满加速条。'] },
    { id: 'driving', name: ['3D city driving', '3D 城市驾驶'], img: 'made/covers/neon-fare.jpg', orient: 'landscape',
      prompt: ['A 3D taxi game in a small, colourful city: pick up passengers, follow the arrow to their stop before the meter runs out, and earn tips for fast, clean rides.', '一款 3D 出租车游戏，在一座色彩鲜艳的小城里：接上乘客，跟着箭头在计时结束前送到，开得又快又稳就有小费。'] },
    { id: 'shooter', name: ['Arena shooter', '射击'], img: 'games/covers/swarm-arena.jpg',
      prompt: ['A top-down arena shooter: waves of enemies pour in from every side, you dodge and fire, pick one of three upgrades between waves, and a boss arrives every fifth wave.', '一款俯视角竞技场射击：敌人一波波从四面涌来，你边躲边打，每波之间三选一升级，每 5 波来一个 Boss。'] },
    { id: 'platformer', name: ['Platformer', '平台跳跃'], img: 'made/covers/moss-hop.jpg',
      prompt: ['A platformer about a small moss creature hopping across floating ruins at dusk: collect glowing seeds, avoid thorns, and reach the lantern at the end of each level.', '一款平台跳跃游戏：一只苔藓小生物在黄昏的空中废墟间跳跃，收集发光的种子，躲开荆棘，跑到每关尽头的灯笼。'] },
    { id: 'puzzle', name: ['Puzzle', '解谜'], img: 'games/covers/tile-forge.jpg',
      prompt: ['A calm sliding-tile puzzle: push tiles on a small grid so matching colours meet and merge, with a move limit and a new twist every few levels.', '一款安静的滑块解谜：在小网格里推动方块，让同色的碰在一起合并，有步数限制，每隔几关加一个新规则。'] },
    { id: 'rhythm', name: ['Rhythm', '节奏'], img: 'made/covers/neon-lanes.jpg',
      prompt: ['A four-lane rhythm game: notes fall to the beat of a built-in synth track, tap each lane in time, and long combos light up the stage.', '一款四轨节奏游戏：音符跟着内置的电子乐往下落，按节拍点对应的轨道，连击越长舞台越亮。'] },
    { id: 'defense', name: ['Tower defense', '塔防'], img: 'games/covers/bloom-guard.jpg',
      prompt: ['A cozy garden tower defense: snails crawl along a path, you plant flowers that shoot seeds in the pots beside it, and spend coins to upgrade them between waves.', '一款温馨的花园塔防：蜗牛沿着小路爬过来，你在路边的花盆里种会射种子的花，每波之间用金币升级。'] },
    { id: 'runner', name: ['Runner', '跑酷'], img: 'games/covers/trail-dash.jpg',
      prompt: ['A one-button runner at night: a fox dashes through a forest, tap to jump over logs, hold to jump higher, and the pace rises the longer you last.', '一款单键跑酷：一只狐狸在夜晚的森林里奔跑，点一下跳过木头，按住跳得更高，坚持越久速度越快。'] },
  ];
  function createHub() {
    heroStages.forEach(x => x.destroy()); heroStages = [];
    const originals = games.filter(g => !g.parent);
    const show = SHOWCASE.map(s => mechBySlug[s]).filter(Boolean).slice(0, 4);
    const tools = [
      ['#/studio/sfx', 'Sound effects', 'Coins, jumps, lasers, explosions. Download a WAV or copy the code.', '<path d="M4 9v6h4l5 4V5L8 9z"/><path d="M16.5 8.5a5 5 0 0 1 0 7M19 6a8.5 8.5 0 0 1 0 12"/>'],
      ['#/studio/sprites', 'Pixel sprites', 'Characters, ships and items with an idle animation, as a sprite sheet.', '<path d="M4 4h4v4H4zM16 4h4v4h-4zM8 8h8v4H8zM4 12h16v4H4zM6 16h4v4H6zM14 16h4v4h-4z"/>'],
      ['#/studio/music', 'Music loops', 'Short chiptune loops in the mood you pick, made to loop.', '<path d="M9 18V5l11-2v13"/><circle cx="6" cy="18" r="3"/><circle cx="17" cy="16" r="3"/>'],
    ];
    // the studio has its own start page (Create); the toolkit page is the toolkit for everyone
    const hero = `
      <section class="page-head dots"><div class="wrap">
        <span class="tag"><span class="dot"></span>Toolkit</span>
        <h1>Game-making <em>toolkit</em></h1>
        <p>Everything for making web games in one place. The asset makers are free and run in your browser, and every finished game can be submitted to Gamie.</p>
      </div></section>`;
    app.innerHTML = hero + `
      <div class="wrap">
        ${CREATE_API ? '<section class="section tight" id="madeRail" hidden></section>' : ''}
        <section class="section tight">
          <div class="sec-head"><div><h2>Start from a template</h2><p>Open games with their prompt, mechanics, look and sound. Remake one in your own way.</p></div><a class="link" href="#/games">All ${originals.length}</a></div>
          <div class="wall three">${originals.map(g => card(g, { verb: true })).join('')}</div>
        </section>
        <section class="section tight">
          <div class="sec-head"><div><h2>Make the assets</h2><p>Free, no account, and what you make is yours.</p></div></div>
          <div class="hub-tools">${tools.map(([h, t, p, ic], i) => `<a class="hub-tool rv" style="--d:${i * 50}ms" href="${h}"><span class="hub-ic"><svg viewBox="0 0 24 24" aria-hidden="true">${ic}</svg></span><b>${t}</b><span>${p}</span></a>`).join('')}</div>
        </section>
        <section class="section tight">
          <div class="sec-head"><div><h2>Game feel</h2><p>${mechanics.length} small parts that make a game feel good, each with a live demo and its key numbers.</p></div><a class="link" href="#/mechanics">All ${mechanics.length}</a></div>
          <div class="mgrid" id="hubMech">${show.map(mcard).join('')}</div>
        </section>
        <section class="section tight"><div class="hub-dev rv">
          <div><span class="tag"><span class="dot"></span>For coding agents</span><h2>Use Gamie in your own agent</h2><p>Templates, game feel and search inside Claude Code, Cursor or Codex. Free and open source.</p></div>
          <div class="cmd"><code><b>$</b> ${esc(MCP_CMD)}</code><button class="copy" data-copy="${esc(MCP_CMD)}">Copy</button></div>
          <a class="link" href="#/mcp">Other clients</a>
        </div></section>
      </div>`;
    $$('#hubMech .media').forEach(m => m.style.pointerEvents = 'none');
  }

  // ---------- templates (2026-12-07, stage 7): the 12 open games, opened in the studio for 0 credits ----------
  // Six groups instead of the old 13 genre pills; old links like #/games/Racing still land on the right group.
  const TPL_GROUPS = [['action', 'Action', '动作'], ['puzzle', 'Puzzle', '解谜'], ['strategy', 'Strategy', '策略'], ['jump', 'Platform', '跳跃'], ['racing', 'Racing', '竞速'], ['rhythm', 'Rhythm', '节奏']];
  const TPL_OF_GENRE = { racing: 'racing', platformer: 'jump', puzzle: 'puzzle', physics: 'puzzle', sports: 'puzzle', strategy: 'strategy', cards: 'strategy', rhythm: 'rhythm', action: 'action', shooter: 'action', survivor: 'action', runner: 'action' };
  const tplGroup = g => TPL_OF_GENRE[String(g.genres[0] || '').toLowerCase()] || 'action';
  const tplGroupName = k => { const x = TPL_GROUPS.find(y => y[0] === k) || TPL_GROUPS[0]; return ZH ? x[2] : x[1]; };
  // what each template is, in one line (written for this page; the prompts stay in English for coding agents)
  const TPL_PITCH = {
    'neon-drift': ['Dodge pylons in an endless neon race that keeps speeding up.', '在霓虹赛道上躲障碍，越开越快。'],
    'swarm-arena': ['Survive swarming waves and pick an upgrade every level.', '被怪群包围，自动开火，每升一级选一个强化。'],
    'sky-hop': ['Hop across floating tiles that crumble, move and shrink.', '在会塌、会动、会缩的浮空方块上一路跳。'],
    'grapple-rush': ['Swing on a grappling hook and fling yourself forward.', '用钩索荡起来，松手把自己甩出去。'],
    'core-defender': ['Orbit a glowing core and shoot what falls in from every side.', '绕着发光的核心转，打掉四面八方掉下来的东西。'],
    'tile-forge': ['Tap groups of same-colour tiles; bigger groups make bombs.', '点掉同色方块，一次消得越多越容易出炸弹。'],
    'pulse-lanes': ['Hit notes on four lanes to music made live in the browser.', '四条轨道，跟着现场生成的音乐打节拍。'],
    'bank-shot': ['Nine short mini-golf holes: drag back, aim, let go.', '九个迷你高尔夫小洞：往后拖、瞄准、松手。'],
    'bloom-guard': ['Plant flowers along the path to stop pests reaching the greenhouse.', '在路边种花，挡住往温室爬的害虫。'],
    'ember-deck': ['Build a deck and fight through a short dungeon.', '边打边组牌，闯过一座小地牢。'],
    'gravity-well': ['Drop gravity wells to bend a comet onto the goal.', '放下引力井，把彗星的轨道掰向终点。'],
    'trail-dash': ['A fox courier runs a mountain trail: jump and slide.', '小狐狸信使沿着山路一直跑，跳跃和滑铲。'],
  };
  const tplPitch = g => { const x = TPL_PITCH[g.parent || g.id]; return x ? (ZH ? x[1] : x[0]) : ''; };
  const tplList = () => games.filter(g => !g.parent);
  const tplCard = (g, i = 0) => `<a class="hc tp-card" href="#/game/${g.id}" style="animation-delay:${Math.min(i, 8) * 35}ms"><span class="hc-f"><span class="hc-shot"><img src="${esc(g.cover || `games/covers/${g.id}.jpg`)}" alt="" loading="lazy" decoding="async"><span class="hc-tag">${g.is3d ? '3D' : '2D'}</span><span class="hc-press"><i>▶</i>${ZH ? '打开' : 'OPEN'}</span></span>${hbCorners}</span><span class="hc-t" data-noi18n>${esc(g.title)}</span><span class="tp-sub" data-noi18n>${esc(tplPitch(g))}</span></a>`;
  // "Start with this template": the studio opens the game as version 1 (create.js reads pb-create-seed.recipe)
  const startTemplate = id => {
    if (!CREATE_API) { location.hash = '#/create'; return; }
    try { sessionStorage.setItem('pb-create-seed', JSON.stringify({ recipe: id })); } catch {}
    track('create/template', id, true);
    location.hash = '#/create/studio';
  };

  function gamesPage(arg) {
    const T = (en, zh) => (ZH ? zh : en);
    const k0 = String(arg || '').toLowerCase();
    let grp = TPL_GROUPS.some(x => x[0] === k0) ? k0 : TPL_OF_GENRE[k0] || 'all';
    app.innerHTML = `
      <div class="pl tp">
        <header class="pl-head"><div><h1>${T('Templates', '模板')}</h1>
          <p>${T('Games that already work. Pick one, play it, then change it into yours in the studio.', '已经能玩的游戏。挑一个先玩玩，再在工作室里改成你的。')}</p>
          <span class="tp-note">${T('Opening a template costs <b>0 credits</b>.', '打开模板<b>不花 credits</b>。')}</span></div></header>
        <div class="pl-filters"><div class="hb-tabrow" id="tpGroups" role="tablist" aria-label="${T('Kind of game', '游戏类型')}">
          <button type="button" class="hb-tab" role="tab" data-v="all">${T('All', '全部')}</button>${TPL_GROUPS.map(([k, en, zh]) => `<button type="button" class="hb-tab" role="tab" data-v="${k}">${T(en, zh)}</button>`).join('')}
        </div></div>
        <div class="hb-grid pl-grid tp-grid" id="tpGrid"></div>
        <section class="gx-card tp-own"><div><b>${T('Nothing here fits?', '没有合适的？')}</b><span>${T('Say the game you want in one sentence and start from scratch.', '用一句话说出你想做的游戏，从零开始做。')}</span></div>
          <a class="btn" href="#/" data-newgame>${T('Describe my game', '说说我的游戏')}</a></section>
      </div>`;
    const draw = () => {
      $$('#tpGroups .hb-tab').forEach(b => b.setAttribute('aria-selected', b.dataset.v === grp));
      $('#tpGrid').innerHTML = tplList().filter(g => grp === 'all' || tplGroup(g) === grp).map(tplCard).join('');
    };
    draw();
    $('#tpGroups').addEventListener('click', e => { const b = e.target.closest('[data-v]'); if (!b) return; grp = b.dataset.v; draw(); });
  }

  const CLIENTS = {
    'Claude Code': { how: 'Run this in your terminal, then start claude in your project.', cmd: MCP_CMD },
    'Cursor': { how: 'Add this to ~/.cursor/mcp.json (or .cursor/mcp.json in your project), then reload Cursor.', cmd: `{\n  "mcpServers": {\n    "gamie": { "type": "stdio", "command": "npx", "args": ["-y", "${MCP_PKG}"] }\n  }\n}` },
    'Codex': { how: 'Run this once (it writes ~/.codex/config.toml for you).', cmd: `codex mcp add gamie -- npx -y ${MCP_PKG}` },
    'Claude Desktop': { how: 'In the macOS menu bar: Claude → Settings… → Developer → Edit Config. Add this to claude_desktop_config.json, then quit and reopen Claude.', cmd: `{\n  "mcpServers": {\n    "gamie": { "command": "npx", "args": ["-y", "${MCP_PKG}"] }\n  }\n}` },
    'Other': { how: 'Any MCP client that runs stdio servers. Needs Node 18+.', cmd: `npx -y ${MCP_PKG}` },
  };
  function mcpPage() {
    const T = (en, zh) => (ZH ? zh : en);
    if (!CLIENTS[state.client]) state.client = 'Claude Code';
    const TOOLS = [['search', 'Find recipes, mechanics and AI games from the web'], ['get_recipe', 'Prompt, mechanics, look, sound and source of a game'],
      ['get_mechanic', 'A game-feel part with a working reference implementation'], ['list', 'Every recipe or mechanic, by genre or category'], ['publish_game', 'Publish a game you made to your Gamie account']];
    const ASK = [['Add hit-stop to my game', '给我的游戏加上打击停顿'], ['Remake Neon Drift, but underwater', '重做 Neon Drift，但放到水下'], ['Find AI-made racing games for ideas', '找几款 AI 做的赛车游戏找灵感']];
    const box = () => { const c = CLIENTS[state.client]; return `<p>${esc(c.how)}</p><div class="mcp-code"><pre>${esc(c.cmd)}</pre><button class="copy" data-copy="${esc(c.cmd)}">Copy</button></div>`; };
    app.innerHTML = `
      <div class="pl ct ct-mcp">
        <div class="ct-mcp-top">
          <div><h1>${T('Gamie inside your coding agent', '把 Gamie 装进你的编程 agent')}</h1>
            <p>${T('Remake an open game, add a game-feel part by name, or find AI games for ideas, without leaving your editor.', '重做一款开源游戏、按名字加手感组件、找 AI 游戏当灵感，都不用离开编辑器。')}</p>
            <div class="ct-acts"><a class="btn" href="${MCP_REPO}" target="_blank" rel="noopener">${T('Source on GitHub ↗', 'GitHub 上的源码 ↗')}</a><a class="link" href="#/mechanics">${T('Browse game feel', '看看手感组件')}</a></div></div>
          <div class="ct-inst">
            <div class="hb-tabrow" id="clients" role="tablist" aria-label="${T('Your app', '你用的工具')}">${Object.keys(CLIENTS).map(k => `<button type="button" class="hb-tab" role="tab" data-client="${k}" aria-selected="${k === state.client}">${k}</button>`).join('')}</div>
            <div class="ct-inst-in" id="mcpBox">${box()}</div>
          </div>
        </div>
        <section class="pl-sec"><div class="hb-sh"><h2>${T('Five tools', '五个工具')}</h2><span class="ct-meta">${T('Your agent picks the right one', 'agent 会自己挑')}</span></div>
          <div class="ct-tools">${TOOLS.map(([n, d]) => `<div><code>${n}</code><span>${d}</span></div>`).join('')}</div>
          ${CREATE_API ? `<p class="note mcp-tok">publish_game needs an access token from your account. <button class="link" data-tokens>Make an access token</button></p>` : ''}</section>
        <section class="pl-sec"><div class="hb-sh"><h2>${T('Then just ask', '然后直接说')}</h2><span class="ct-meta">${T('Tap one to copy it', '点一下就复制')}</span></div>
          <div class="ct-ask">${ASK.map(([en, zh]) => `<button type="button" data-copy="${esc(T(en, zh))}"><b>›</b>${esc(T(en, zh))}</button>`).join('')}</div></section>
      </div>`;
    $('#clients').onclick = e => {
      const b = e.target.closest('[data-client]'); if (!b) return; state.client = b.dataset.client;
      $$('#clients .hb-tab').forEach(x => x.setAttribute('aria-selected', x === b));
      const el = $('#mcpBox'); el.innerHTML = box(); I18N?.apply(el);
    };
    const tk = $('[data-tokens]', app); if (tk) tk.onclick = () => loadCloud().then(c => c && c.tokens());
  }

  function gamePage(id) {
    const g = byId[id]; if (!g) return notFound();
    const T = (en, zh) => (ZH ? zh : en);
    const grp = tplGroup(g), all = tplList().filter(x => x.id !== g.id);
    const more = [...all.filter(x => tplGroup(x) === grp), ...all.filter(x => tplGroup(x) !== grp)].slice(0, 8);
    const ctl = zGame(g, 'controls');
    app.innerHTML = `
      <div class="gx tp">
        <div class="gx-crumbs"><a href="#/games">${T('Templates', '模板')}</a><span>/</span><span>${tplGroupName(grp)}</span></div>
        <div class="gx-th" id="gxTh">
          <img class="gx-bg" src="${esc(g.cover || `games/covers/${g.id}.jpg`)}" alt="">
          <div class="gx-cover"><div class="gx-in"><button type="button" class="gx-hud" id="gxStart">▶ ${T('TRY IT', '试玩')}</button><small data-noi18n>${esc(ctl)}</small></div></div>
        </div>
        <div class="gx-under">
          <div><h1 data-noi18n>${esc(g.title)}</h1>
            <div class="gx-tags"><span class="gx-made tp-badge"><img src="brand/gamie-mark.svg?v=5" alt="" width="14" height="14">${T('Gamie template', 'Gamie 模板')}</span><span>${g.is3d ? '3D' : '2D'} · ${tplGroupName(grp)}</span></div>
            <p class="gx-line" data-noi18n>${esc(tplPitch(g))}</p></div>
          <div class="tp-go"><div class="tp-go-row" id="gxActs">${gxIc(`data-copy="${LIVE}#/game/${g.id}"`, shareIco, T('Copy link', '复制链接'))}<button type="button" class="pl-go" id="tpStart">${T('Start with this template', '用这个模板开始')}</button></div>
            <small>${T('Opening it costs <b>0 credits</b>. Each change after that costs credits by size.', '打开<b>不花 credits</b>，之后每次修改按大小扣。')}</small></div>
        </div>
        <span class="tp-lbl">${T('What’s inside', '里面有什么')}</span>
        <div class="tp-in">
          <div><span class="hb-k">${T('HOW TO PLAY', '怎么玩')}</span><p data-noi18n>${esc(ctl)}</p></div>
          <div><span class="hb-k">${T('LOOK', '画面')}</span><div class="tp-sw">${g.colors.map(c => `<i style="background:${esc(c)}"></i>`).join('')}</div><p data-noi18n>${esc(zGame(g, 'style'))}</p></div>
          <div><span class="hb-k">${T('SOUND', '声音')}</span><p data-noi18n>${esc(zGame(g, 'audio'))}</p></div>
        </div>
        <details class="gx-kit tp-dev"><summary>${T('For developers: the prompt and game-feel parts', '给开发者：提示词和手感组件')}</summary>
          <p class="gx-mono" data-noi18n>${esc(g.prompt)}</p>
          <div class="tp-mech">${g.mechanics.map(s => `<a href="#/mechanic/${esc(s)}" data-noi18n>${esc(mechBySlug[s]?.name || s)}</a>`).join('')}</div>
          <div class="tp-row"><button type="button" class="btn" data-copy="${esc(g.prompt)}">${T('Copy prompt', '复制提示词')}</button><button type="button" class="link" data-remake="${g.id}">${T('Remake it in Claude Code or Cursor (MCP)', '在 Claude Code 或 Cursor 里重做（MCP）')}</button><span class="tp-tech">${g.is3d ? 'Three.js' : 'Canvas 2D'} · ${T('1 file', '1 个文件')}</span></div>
        </details>
        <section class="pl-sec tp-more"><div class="hb-sh"><h2>${T('More templates', '更多模板')}</h2><a href="#/games">${T('All templates', '全部模板')} ›</a></div><div class="pl-rail">${more.map(tplCard).join('')}</div></section>
      </div>`;
    $('#gxStart').addEventListener('click', () => {
      track(`template-play/${g.id}`, "", true);
      const th = $('#gxTh');
      th.classList.add('playing');
      th.innerHTML = `<iframe id="game" src="${esc(g.src)}" title="${esc(g.title)}" allow="fullscreen; autoplay; gamepad" allowfullscreen></iframe>`;
      const f = $('#game'); f.focus();
      $('#tpStart').insertAdjacentHTML('beforebegin', gxIc('data-gxredo', icon.redo, T('Restart', '重新开始')) + gxIc('data-gxfull', icon.full, T('Full screen', '全屏')));
      $('[data-gxredo]').onclick = () => { f.src = f.src; f.focus(); };
      $('[data-gxfull]').onclick = () => { (f.requestFullscreen || f.webkitRequestFullscreen)?.call(f); };
    });
    $('#tpStart').addEventListener('click', () => startTemplate(g.id));
  }

  function mechanicsPage() {
    const T = (en, zh) => (ZH ? zh : en);
    const cats = ['All', ...new Set(mechanics.map(m => m.cat))];
    app.innerHTML = `
      <div class="pl ct">
        <header class="pl-head"><div><h1>${T('Game feel', '手感组件')}</h1>
          <p>${MX_HOVER ? T('Small parts that make a game feel good. Point at one to see it move.', '让游戏手感变好的小零件。鼠标移上去就会动。')
            : T('Small parts that make a game feel good. Scroll, and the one in the middle moves.', '让游戏手感变好的小零件。滚到屏幕中间的那个会动。')}</p></div></header>
        <div class="pl-filters"><div class="hb-tabrow" id="mcats" role="tablist" aria-label="${T('Kind of part', '组件类型')}">${cats.map(c => `<button type="button" class="hb-tab" role="tab" data-cat="${c}" aria-selected="${c === state.mcat}">${c}</button>`).join('')}</div></div>
        <div class="mgrid ct-mgrid" id="mgrid"></div>
      </div>`;
    const draw = () => swap($('#mgrid'), mechanics.filter(m => state.mcat === 'All' || m.cat === state.mcat).map(mcard).join(''));
    draw();
    $('#mcats').addEventListener('click', e => { const b = e.target.closest('[data-cat]'); if (!b) return; state.mcat = b.dataset.cat; $$('#mcats .hb-tab').forEach(p => p.setAttribute('aria-selected', p === b)); draw(); });
  }

  function mechanicPage(slug) {
    const m = mechBySlug[slug]; if (!m) return notFound();
    const used = games.filter(g => g.mechanics.includes(slug) && !g.parent);
    const cmd = `Use gamie get_mechanic ${m.slug} and add it to my game`;
    app.innerHTML = `
      <section class="gpage"><div class="wrap">
        <div class="crumbs"><a href="#/mechanics">Mechanics</a><span>/</span><span>${esc(m.cat)}</span></div>
        <div class="ggrid">
          <div class="player bezel rv">
            <div class="core"><div class="screen"><iframe src="mechanics/${m.slug}.html" title="${esc(m.name)} demo"></iframe></div></div>
            <div class="pbar"><div><h1>${esc(m.name)}</h1><div class="by">${ava(m.by)}<span>Gamie · ${esc(m.cat)}</span></div></div></div>
            <div class="hint">Live demo. Click, tap or use the keyboard inside the frame.</div>
          </div>
          <aside class="recipe bezel rv" style="--d:100ms"><div class="core">
            <h2>Install <span class="chip">${esc(m.cat)}</span></h2>
            <p class="lead">${esc(zMech(m).desc || m.desc)}</p>
            <div class="cmd" style="margin-top:0"><code><b>›</b> ${esc(cmd)}</code><button class="copy" data-copy="${esc(cmd)}">Copy</button></div>
            ${m.keys?.length ? `<div class="rsec" style="margin-top:18px"><label>Key numbers</label><div class="keys">${m.keys.map(k => `<div><code>${esc(k.name)}</code><b>${esc(String(k.value))}${k.unit ? ` <span>${esc(k.unit)}</span>` : ''}</b><p>${esc(zMech(m).keys?.[k.name] || k.note)}</p></div>`).join('')}</div></div>` : ''}
            <div class="rsec" style="margin-top:18px"><label>Or paste into your agent</label><div class="prompt">${esc(m.prompt)}</div><div class="prompt-row"><button class="copy" data-copy="${esc(m.prompt)}">Copy prompt</button></div></div>
            <div class="rsec"><label>Works with</label><div class="mchips"><span class="mchip">Canvas 2D</span><span class="mchip">Three.js</span><span class="mchip">Phaser</span></div></div>
            <p class="note">The first line works once <a class="link" href="#/mcp">Gamie MCP</a> is installed; the prompt works in any coding agent as is.</p>
          </div></aside>
        </div>
      </div></section>
      <section class="section tight"><div class="wrap">
        <div class="sec-head"><div><span class="tag rv">In the wild</span><h2 class="rv" style="--d:60ms">Games using it.</h2></div></div>
        <div class="wall">${used.map(g => card(g)).join('')}</div>
      </div></section>`;
  }

  function notFound() {
    // a page that doesn't exist is none of the sidebar's places (route() lit one from the URL's first part)
    $$('[data-nav], [data-tab]').forEach(a => a.classList.remove('on'));
    const T = (en, zh) => (ZH ? zh : en);
    const m = mechBySlug['platformer-controller'] || mechanics[0];
    app.innerHTML = `
      <section class="nf ct-nf"><div class="nf-grid">
        <div>
          <h1 class="ct-over" aria-label="Game over">GAME <em>OVER</em></h1>
          <p class="ct-cont" aria-hidden="true">CONTINUE? <b id="nfN">9</b></p>
          <p>${T('This page doesn’t exist, but this little game does. Jump around while you’re here.', '这个页面不存在，但这个小游戏在。来都来了，跳两下吧。')}</p>
          <div class="acts"><a class="btn btn-accent" href="#/">${T('Respawn at home', '回到首页重生')}</a><a class="btn" href="#/play">${T('Play all games', '玩全部游戏')}</a></div>
        </div>
        <div class="nf-game"><iframe src="mechanics/${m.slug}.html" title="${esc(m.name)}, playable"></iframe><small>${T('Arrows or WASD · Space to jump', '方向键或 WASD · 空格跳')}</small></div>
      </div></section>`;
    // CONTINUE? counts 9 to 0 and starts again; the timer ends when the page is left
    const n = $('#nfN'); let k = 9;
    const tick = setInterval(() => { if (!n.isConnected) return clearInterval(tick); k = k ? k - 1 : 9; n.textContent = k; }, 1000);
  }

  // ---------- discover: games from around the web (link + credit only) ----------
  // note: our one-line description, in Chinese on the Chinese site when we have it (note_en keeps the English for search)
  // only absolute http(s) links reach href / src / iframes (audit 2026-12-09 L19; tools/pbcommon.py web_url checks the same when saving)
  const webUrl = u => typeof u === 'string' && /^https?:\/\/[^\s/?#]+/i.test(u);
  const DISC = (window.PB_DISCOVER || []).filter(d => !d.stale && webUrl(d.url)).map((d, i) => ({ ...d, _i: i, note_en: d.note, note: ZH && d.note_zh ? d.note_zh : d.note,
    source: webUrl(d.source) ? d.source : '', cover: webUrl(d.cover) ? d.cover : '', code: webUrl(d.code) ? d.code : '' }));
  // a page of its own for every listed game: #/g/<slug>
  const G_BY = {};
  // slugs are fixed in discover.js (tools/pbcommon.py assign_slugs); the title rule is only a fallback for entries without one
  DISC.forEach(d => { if (d.slug && !G_BY[d.slug]) { G_BY[d.slug] = d; return; } const base = slugify(d.title) || 'game'; let k = base, n = 2; while (G_BY[k]) k = `${base}-${n++}`; d.slug = k; G_BY[k] = d; });
  const gLink = d => `#/g/${d.slug}`;
  // favorites: kept in this browser only, no account
  const G_URL = new Set(DISC.map(d => d.url));
  const FAV_KEY = 'pb-favs';
  const FAVS = new Set((() => { try { return JSON.parse(localStorage.getItem(FAV_KEY) || '[]'); } catch { return []; } })());
  // recently played: kept in this browser, newest first
  const REC_KEY = 'pb-recent';
  const RECENT = (() => { try { const v = JSON.parse(localStorage.getItem(REC_KEY) || '[]'); return Array.isArray(v) ? v : []; } catch { return []; } })();
  const played = u => {
    const i = RECENT.findIndex(r => r.u === u); if (i > -1) RECENT.splice(i, 1);
    RECENT.unshift({ u, t: Date.now() }); RECENT.length = Math.min(RECENT.length, 40);
    try { localStorage.setItem(REC_KEY, JSON.stringify(RECENT)); } catch {}
  };
  const recentGames = () => RECENT.map(r => DISC.find(d => d.url === r.u)).filter(Boolean);
  const saveFavs = () => { try { localStorage.setItem(FAV_KEY, JSON.stringify([...FAVS])); } catch {} };
  const heart = '<svg viewBox="0 0 24 24" aria-hidden="true"><path d="M12 20s-7-4.4-7-10a4 4 0 0 1 7-2.6A4 4 0 0 1 19 10c0 5.6-7 10-7 10z"/></svg>';
  const favBtn = (d, cls = '') => `<button class="fav ${cls} ${FAVS.has(d.url) ? 'on' : ''}" data-fav="${esc(d.url)}" aria-pressed="${FAVS.has(d.url)}" aria-label="${FAVS.has(d.url) ? 'Saved' : 'Save'}">${heart}</button>`;
  // guides: editorial lists built by tools/build_guides.py
  const GUIDES = (window.PB_GUIDES || []).map(g => ({ ...g, title: ZH && g.title_zh ? g.title_zh : g.title, intro: ZH && g.intro_zh ? g.intro_zh : g.intro,
    games: g.urls.map(u => DISC.find(d => d.url === u)).filter(Boolean) })).filter(g => g.games.length >= 3);
  // weekly issues ("This week in vibe gaming"), newest first; picks point at listed games by URL
  const LIVE = 'https://gamie.io/';
  const WEEKS = (window.PB_WEEKS || []).map(w => ({ ...w, intro: ZH && w.intro_zh ? w.intro_zh : w.intro, games: w.picks.map(p => ({ why: ZH && p.why_zh ? p.why_zh : p.why, d: DISC.find(x => x.url === p.url) })).filter(p => p.d) }))
    .filter(w => w.games.length);
  const pickOf = d => WEEKS.filter(w => w.games.some(p => p.d === d)).sort((a, b) => b.no - a.no).map(w => ({ w, why: w.games.find(p => p.d === d).why }))[0];
  const pickBox = (pk, title) => `<a class="gd-pick" href="#/weeks"><span class="gd-pick-k">Community pick</span>${title ? `<b>${esc(title)}</b>` : ''}<span class="gd-pick-why" data-noi18n>${esc(pk.why)}</span></a>`;
  const PLATFORMS = { x: 'X', youtube: 'YouTube', hn: 'Hacker News', reddit: 'Reddit', itch: 'itch.io', jam: 'Game jam', wavedash: 'Wavedash', other: 'Web' };
  const NARROW = matchMedia('(max-width: 700px)').matches;
  const DPAGE = NARROW ? 24 : 48;   // cards per "Show more" step on Play (full cards are tall on a phone)
  const dstate = { genre: 'All', here: false, touch: false, q: '', n: DPAGE };
  const hashHue = s => { let h = 0; for (const c of String(s)) h = (h * 31 + c.charCodeAt(0)) % 360; return h; };
  // ---------- generated cover art for games that publish no cover image ----------
  // A small SVG drawn from the genre (shapes) and the title (hue and layout), so a card never looks like a placeholder.
  // Nothing comes from the game itself: no screenshots, no copied art.
  const gArt = d => {
    let seed = 0; for (const c of String(d.title + d.url)) seed = (seed * 33 + c.charCodeAt(0)) >>> 0;
    const rnd = () => ((seed = (seed * 1664525 + 1013904223) >>> 0) / 4294967296);
    const h = hashHue(d.title + d.url), A = `hsl(${h} 85% 62%)`, B = `hsl(${(h + 45) % 360} 80% 58%)`, L = 'rgba(255,255,255,.14)', S = 'rgba(255,255,255,.07)';
    const R = (n, f) => Array.from({ length: n }, (_, i) => f(i)).join('');
    const g = (d.genre || '').toLowerCase();
    let s = '';
    if (g === 'shooter') s = R(40, () => `<circle cx="${(rnd() * 160).toFixed(1)}" cy="${(rnd() * 100).toFixed(1)}" r="${(rnd() * .9 + .2).toFixed(2)}" fill="#fff" opacity="${(rnd() * .6 + .2).toFixed(2)}"/>`)
      + `<path d="M108 66l10-22 10 22-10-5z" fill="${A}"/>` + R(4, i => `<rect x="${116 + (i % 2) * 4}" y="${34 - i * 8}" width="1.6" height="5" rx=".8" fill="${B}"/>`)
      + R(3, () => { const x = 20 + rnd() * 70, y = 12 + rnd() * 30; return `<path d="M${x} ${y}l6 4-6 4-6-4z" fill="${B}" opacity=".8"/>`; });
    else if (g === 'racing') s = `<path d="M0 100L70 42h20l70 58z" fill="${S}"/>` + R(6, i => `<rect x="${78.6 - i * .2}" y="${46 + i * 9 + i * i}" width="${2.8 + i * 1.4}" height="${3 + i * 1.6}" fill="#fff" opacity=".35" transform="translate(${-i * .7} 0)"/>`)
      + `<path d="M0 100L70 42M160 100L90 42" stroke="${A}" stroke-width="1.6"/>` + `<circle cx="80" cy="34" r="12" fill="${B}" opacity=".55"/>`;
    else if (g === 'puzzle') s = R(30, i => { const x = 18 + (i % 6) * 21, y = 10 + Math.floor(i / 6) * 17, on = rnd() < .28; return `<rect x="${x}" y="${y}" width="17" height="13" rx="3" fill="${on ? (rnd() < .5 ? A : B) : S}" ${on ? '' : `stroke="${L}" stroke-width=".6"`}/>`; });
    else if (g === 'strategy') s = R(35, i => { const c = i % 7, r = Math.floor(i / 7), x = 12 + c * 22 + (r % 2) * 11, y = 12 + r * 19, on = rnd() < .2; return `<path d="M${x} ${y - 10}l9 5v10l-9 5-9-5v-10z" fill="${on ? A : 'none'}" stroke="${L}" stroke-width=".7" opacity="${on ? .85 : 1}"/>`; });
    else if (g === 'sim') s = R(9, i => { const x = 18 + (i % 3) * 34 + (Math.floor(i / 3) % 2) * 17, y = 70 - Math.floor(i / 3) * 14, ht = 8 + rnd() * 26; return `<path d="M${x} ${y}l14-7 14 7v-${ht.toFixed(0)}l-14-7-14 7z" fill="${S}" stroke="${L}" stroke-width=".6"/><path d="M${x} ${y - ht}l14-7 14 7-14 7z" fill="${i % 4 ? B : A}" opacity=".75"/>`; });
    else if (g === 'adventure' || g === 'flight') s = `<circle cx="${110 + rnd() * 30}" cy="26" r="13" fill="${B}" opacity=".7"/>`
      + `<path d="M0 74L28 46l18 16 26-30 30 34 20-18 38 32v20H0z" fill="${S}"/><path d="M0 86l34-22 24 14 30-20 34 24 38-14v32H0z" fill="${A}" opacity=".35"/>`
      + (g === 'flight' ? `<path d="M40 40l26-5-4 4 12 3-12 1 4 4z" fill="#fff" opacity=".8"/>` : '');
    else if (g === 'platformer') s = R(5, i => `<rect x="${8 + i * 30 + rnd() * 6}" y="${80 - i * 12 - rnd() * 6}" width="${22 + rnd() * 8}" height="5" rx="2.5" fill="${i % 2 ? A : B}" opacity=".8"/>`) + R(6, i => `<circle cx="${20 + i * 24}" cy="${60 - i * 9}" r="2" fill="#fff" opacity=".6"/>`);
    else if (g === 'arcade') s = R(18, i => { const x = 22 + (i % 6) * 20, y = 18 + Math.floor(i / 6) * 16; return `<path d="M${x} ${y}h10v2h2v4h-2v2h-2v-2h-6v2h-2v-2h-2v-4h2z" fill="${i % 3 ? L : A}"/>`; }) + `<rect x="74" y="80" width="12" height="5" fill="${B}"/>`;
    else if (g === 'sports') s = `<rect x="14" y="12" width="132" height="76" rx="4" fill="none" stroke="${L}"/><path d="M80 12v76" stroke="${L}"/><circle cx="80" cy="50" r="14" fill="none" stroke="${L}"/><circle cx="${50 + rnd() * 60}" cy="${30 + rnd() * 40}" r="4" fill="${A}"/>`;
    else if (g === 'rpg' || g === 'roguelike') s = R(24, i => { const x = 14 + (i % 6) * 22, y = 12 + Math.floor(i / 6) * 20, on = rnd() < .5; return on ? `<rect x="${x}" y="${y}" width="18" height="16" rx="1.5" fill="${S}" stroke="${L}" stroke-width=".6"/>` : ''; })
      + `<path d="M80 30l9 16-9 16-9-16z" fill="${A}" opacity=".85"/><path d="M80 30l9 16h-18z" fill="#fff" opacity=".25"/>`;
    else if (g === 'action') { const cx = 100 + rnd() * 30, cy = 40 + rnd() * 20, pts = R(16, i => { const a = i * Math.PI / 8, r = i % 2 ? 9 : 24 + rnd() * 6; return `${(cx + Math.cos(a) * r).toFixed(1)},${(cy + Math.sin(a) * r).toFixed(1)} `; });
      s = R(4, i => `<path d="M${-14 + i * 22} 100L${30 + i * 22} 0" stroke="${L}" stroke-width="1.2"/>`) + `<polygon points="${pts}" fill="${A}" opacity=".85"/><circle cx="${cx}" cy="${cy}" r="6" fill="#fff" opacity=".8"/>`
        + R(10, () => `<circle cx="${(cx + (rnd() - .5) * 80).toFixed(1)}" cy="${(cy + (rnd() - .5) * 60).toFixed(1)}" r="${(rnd() * 1.6 + .6).toFixed(1)}" fill="${B}"/>`); }
    else s = R(5, i => `<path d="M${-10 + i * 18} 100L${40 + i * 18} 0" stroke="${i % 2 ? A : L}" stroke-width="${i % 2 ? 3 : 1.2}" opacity="${i % 2 ? .55 : 1}"/>`)
      + R(3, () => `<circle cx="${(90 + rnd() * 60).toFixed(0)}" cy="${(20 + rnd() * 60).toFixed(0)}" r="${(4 + rnd() * 9).toFixed(1)}" fill="${B}" opacity=".5"/>`);
    return `<svg class="gart" viewBox="0 0 160 100" preserveAspectRatio="xMidYMid slice" aria-hidden="true">${s}</svg>`;
  };
  const posterOf = d => `<div class="poster">${d.cover ? '' : gArt(d)}<b class="ptitle">${esc(d.title)}</b></div>`;
  const host = u => { try { return new URL(u).hostname.replace(/^www\./, ''); } catch { return ''; } };
  const dDate = d => { if (!d) return ''; const [y, m] = d.split('-'); return m ? ['Jan', 'Feb', 'Mar', 'Apr', 'May', 'Jun', 'Jul', 'Aug', 'Sep', 'Oct', 'Nov', 'Dec'][+m - 1] + ' ' + y : y; };
  const dIc = {
    out: '<svg viewBox="0 0 24 24"><path d="M14 4h6v6M20 4l-9 9M18 14v5a1 1 0 0 1-1 1H5a1 1 0 0 1-1-1V7a1 1 0 0 1 1-1h5"/></svg>',
  };
  // external previews: only on hover (desktop), one at a time, sandboxed, removed on leave.
  // Keeps third-party cookie banners, audio and CPU out of the grid; touch devices see the poster.
  const canHover = matchMedia('(hover: hover) and (pointer: fine)').matches;
  // live game thumbnails (no cover image) only on desktop with a mouse, never on phones or with Data Saver on
  const AUTO_OK = canHover && !navigator.connection?.saveData;
  let hoverT = null, liveEl = null;
  const stopPreview = () => {
    clearTimeout(hoverT);
    if (liveEl) { $('iframe', liveEl)?.remove(); liveEl.classList.remove('live', 'loading'); liveEl = null; }
  };
  const startPreview = el => {
    if (liveEl === el) return;
    stopPreview();
    hoverT = setTimeout(() => {
      liveEl = el; el.classList.add('loading');
      const f = document.createElement('iframe');
      f.tabIndex = -1; f.setAttribute('aria-hidden', 'true'); f.title = '';
      f.setAttribute('sandbox', 'allow-scripts allow-same-origin');
      f.referrerPolicy = 'no-referrer';
      f.addEventListener('load', () => { f.classList.add('on'); el.classList.add('live'); el.classList.remove('loading'); });
      f.src = el.dataset.ext;
      el.insertBefore(f, el.querySelector('.scan'));
    }, 380);
  };
  // games made on Gamie: a short gameplay clip recorded at publish plays over the cover on hover
  let clipEl = null;
  const stopClip = () => { if (clipEl) { clipEl.remove(); clipEl = null; } };
  if (canHover) {
    document.addEventListener('pointerover', e => {
      const p = e.target.closest?.('.made-poster[data-clip]'); if (!p || clipEl?.parentNode === p) return;
      stopClip();
      const v = document.createElement('video'); v.muted = true; v.loop = true; v.playsInline = true; v.preload = 'auto'; v.className = 'made-clip'; v.setAttribute('aria-hidden', 'true');
      v.addEventListener('playing', () => v.classList.add('on'), { once: true });
      v.src = p.dataset.clip; p.insertBefore(v, p.querySelector('.chip')); clipEl = v; v.play().catch(() => {});
    });
    document.addEventListener('pointerout', e => { const p = e.target.closest?.('.made-poster[data-clip]'); if (p && !p.contains(e.relatedTarget)) stopClip(); });
  }
  if (canHover) {
    document.addEventListener('pointerover', e => { const m = e.target.closest?.('.media[data-ext]'); if (m) startPreview(m); });
    document.addEventListener('pointerout', e => { const m = e.target.closest?.('.media[data-ext]'); if (m && !m.contains(e.relatedTarget)) stopPreview(); });
  }

  // cover image straight from the creator's site (their own share image); fallback handled in onerror
  const coverImg = d => d.cover ? `<img class="cover" src="${esc(d.cover)}" alt="" loading="lazy" decoding="async" referrerpolicy="no-referrer" onerror="this.parentNode.classList.remove('has-cover');this.remove()">` : '';
  const calm = d => { const h = hashHue(d.title + d.url); return `--c1:hsl(${h} 32% 30%);--c2:hsl(${(h + 40) % 360} 24% 16%)`; };
  // compact card for browsing (home rails, genre grid): picture, title, creator. Full details live on Play.
  // games whose live card preview shows a landing page or fails to start: we keep the link and credit but show our own
  // pixel poster instead of embedding their page in the card. Titles, matched exactly.
  const WEAK_COVER = new Set(['Wildbrush', 'Grand Treasure Island']);
  const GENRE_PIX = { racing: 'racer', shooter: 'blaster', platformer: 'platform', puzzle: 'puzzle', rhythm: 'note', music: 'note', flight: 'star', arcade: 'coin', strategy: 'crown', adventure: 'flag', sim: 'gamepad', action: 'blaster', roguelike: 'heart' };
  const pixPoster = d => `<div class="pxp" aria-hidden="true"><span class="pxp-ic">${window.GamieArcade ? GamieArcade.svg(GENRE_PIX[String(d.genre || '').toLowerCase()] || 'gamepad', 4) : ''}</span><b>${esc(d.title)}</b></div>`;
  const gcard = (d0, i = 0) => {
    const weak = WEAK_COVER.has(d0.title), d = weak ? { ...d0, cover: '' } : d0;
    const auto = !weak && !d.cover && d.embeddable && AUTO_OK, hover = !weak && d.cover && d.embeddable && canHover;
    return `
    <article class="card dcard gcard rv" style="--d:${Math.min(i, 8) * 30}ms">
      <a class="dlink" href="${gLink(d)}" aria-label="${esc(d.title)}: details and play">
        <div class="media ${d.cover ? 'has-cover' : ''}" ${auto ? `data-auto="${esc(d.url)}"` : ''} ${hover ? `data-ext="${esc(d.url)}"` : ''} style="${calm(d)}">
          ${weak ? pixPoster(d) : posterOf(d) + coverImg(d)}<div class="scan"></div>
          <div class="top"><span>${auto ? '<span class="chip"><i class="livedot"></i>Playable</span>' : ''}</span><span><span class="chip host">${dIc.out}${esc(host(d.url))}</span></span></div>
          <span class="playbtn" aria-hidden="true">${playIco}</span>
        </div>
      </a>
      ${favBtn(d, 'card-fav')}
      <div class="gmeta"><h3>${esc(d.title)}</h3><div class="gby">${d.creator ? `<a class="who" href="${crLink(d.creator)}">${crAva(d.creator)}<span data-noi18n>${esc(d.creator)}</span></a>` : ''}<span class="gsub">${[d.genre, d.model].filter(Boolean).map(esc).join(' · ') || 'Web game'}</span></div></div>
    </article>`;
  };
  // ---------- Made with Gamie: games our own AI studio made (made.js); each page shows the prompt behind it ----------
  const MADE = (window.PB_MADE || []).map(m => ({ ...m, title: ZH && m.title_zh ? m.title_zh : m.title, blurb: m.blurb[ZH ? 1 : 0], genre: m.genre[ZH ? 1 : 0], controls: m.controls[ZH ? 1 : 0] }));
  // Made with Gamie game page (stage 3, 2026-12-03; prototype p10-play "Gamie game"). One job: play it, then make your own
  // from its sentence. The game loads only after PLAY (it used to start on arrival, full screen). Saved as "gamie:made/<id>".
  function madeGamePage(id) {
    const m = MADE.find(x => x.id === id); if (!m) return notFound();
    const T = (en, zh) => (ZH ? zh : en);
    const others = MADE.filter(x => x.id !== id);
    const key = `gamie:made/${m.id}`, saved = FAVS.has(key);
    app.innerHTML = `
      <div class="gx">
        <div class="gx-crumbs"><a href="#/play">${T('Play', '游戏')}</a><span>/</span><span>${T('Made with Gamie', 'Gamie 出品')}</span></div>
        <div class="gx-th ${m.portrait ? 'tall' : ''}" id="gxTh">
          <img class="gx-bg" src="made/covers/${m.id}-art.webp" alt="">
          <div class="gx-cover"><div class="gx-in"><button type="button" class="gx-hud" id="gxStart">▶ ${T('PLAY', '开始')}</button><small data-noi18n>${esc(m.controls)}</small></div></div>
        </div>
        <div class="gx-under">
          <div><h1 data-noi18n>${esc(m.title)}</h1>
            <div class="gx-tags"><span class="gx-made"><img src="brand/gamie-mark.svg?v=5" alt="" width="14" height="14">${T('Made with Gamie', 'Gamie 出品')}</span><span data-noi18n>${m.kind} · ${esc(m.genre)}</span><span>${m.platform === 'computer' ? T('Computer', '电脑') : m.platform === 'phone' ? T('Phone', '手机') : T('Phone and computer', '手机和电脑')}</span></div>
            <p class="gx-line" data-noi18n>${esc(m.blurb)}</p></div>
          <div class="gx-acts" id="gxActs">${gxIc(`data-fav="${key}" aria-pressed="${saved}"`, heart, T('Save', '收藏'), saved ? 'on' : '')}${gxIc(`data-copy="${LIVE}s/made/${m.id}/"`, shareIco, T('Copy link', '复制链接'))}</div>
        </div>
        <section class="gx-card gx-recipe">
          <div><span class="hb-k gx-k">${T('THE SENTENCE BEHIND IT', '背后的那句话')}</span><p class="gx-mono" data-noi18n>${esc(m.prompt)}</p>
            ${m.edits?.length ? `<span class="hb-k gx-k">${T('THEN', '之后的修改')}</span>${m.edits.map(e => `<p class="gx-mono gx-edit" data-noi18n>${esc(e)}</p>`).join('')}` : ''}
            <small data-noi18n>${esc(m.model)} · ${m.kind === '3D' ? 'Three.js' : 'Canvas 2D'} · ${T('1 file', '1 个文件')}</small></div>
          <div class="gx-ra">${CREATE_API ? `<button type="button" class="pl-go gx-make" id="madeRemix">${T('Make your own', '做一款自己的')}</button>` : `<a class="pl-go gx-make" href="#/create">${T('Make your own', '做一款自己的')}</a>`}<button type="button" class="btn" data-copy="${esc(m.prompt)}">${T('Copy the sentence', '复制这句话')}</button></div>
        </section>
        <section class="pl-sec"><div class="hb-sh"><h2>${T('More made with Gamie', 'Gamie 的更多游戏')}</h2></div><div class="pl-rail">${others.map(o => hbCard(hbMade(o))).join('')}</div></section>
      </div>`;
    $('#gxStart').addEventListener('click', () => {
      track(`made-play/${m.id}`, '', true); played(key);
      const th = $('#gxTh');
      th.classList.add('playing');
      th.innerHTML = `<iframe id="game" src="made/${m.id}.html?v=${m.v || 1}" title="${esc(m.title)}" allow="fullscreen; autoplay; gamepad" allowfullscreen></iframe>`;
      const f = $('#game'); f.focus();
      $('#gxActs').insertAdjacentHTML('beforeend', gxIc('data-gxredo', icon.redo, T('Restart', '重新开始')) + gxIc('data-gxfull', icon.full, T('Full screen', '全屏')));
      $('[data-gxredo]').onclick = () => { f.src = f.src; f.focus(); };
      $('[data-gxfull]').onclick = () => { (f.requestFullscreen || f.webkitRequestFullscreen)?.call(f); };
    });
    $('#madeRemix')?.addEventListener('click', () => {
      try { sessionStorage.setItem('pb-create-seed', JSON.stringify({ platform: m.platform || 'both', orientation: m.platform === 'computer' ? '' : (m.portrait ? 'portrait' : 'landscape'), mode: m.mode || 'arcade', idea: m.prompt })); } catch {}
      track('create/made-remix', m.id, true);
      location.hash = '#/create/studio';
    });
  }
  const byNew = (a, b) => (b.date || '').localeCompare(a.date || '') || a.title.localeCompare(b.title);

  // ---------- creators: built from the games we list (link + credit only) ----------
  const crSlug = h => String(h).trim().replace(/^@|^u\//, '').toLowerCase().replace(/[^a-z0-9_.-]+/g, '-').replace(/^-|-$/g, '');
  const crLink = h => `#/c/${encodeURIComponent(crSlug(h))}`;
  const crAva = (h, cls = '') => `<i class="cava ${cls}" style="--h:${hashHue(h)}" aria-hidden="true">${esc((String(h).replace(/^@|^u\//, '')[0] || '?').toUpperCase())}</i>`;
  const crProfile = h => /^@[A-Za-z0-9_]{1,30}$/.test(h) ? { url: `https://x.com/${h.slice(1)}`, name: 'X' }
    : /^u\/[A-Za-z0-9_-]{2,30}$/.test(h) ? { url: `https://www.reddit.com/user/${h.slice(2)}`, name: 'Reddit' } : null;
  const CREATORS = (() => {
    const m = new Map();
    DISC.forEach(d => {
      const h = (d.creator || '').trim(); if (!h) return;
      const k = crSlug(h); if (!k) return;
      if (!m.has(k)) m.set(k, { slug: k, handle: h, games: [] });
      m.get(k).games.push(d);
    });
    const covered = c => c.games.some(g => g.cover) ? 1 : 0;
    return [...m.values()]
      .map(c => ({ ...c, games: c.games.sort((a, b) => (a.cover ? 0 : 1) - (b.cover ? 0 : 1) || byNew(a, b)) }))
      .sort((a, b) => b.games.length - a.games.length || covered(b) - covered(a) || byNew(a.games[0], b.games[0]));
  })();
  const crBySlug = Object.fromEntries(CREATORS.map(c => [c.slug, c]));
  // avoid: games already on screen, so a creator card shows something new
  const crTop = (c, avoid = null) => {
    const fresh = avoid instanceof Set ? c.games.filter(g => !avoid.has(g.url)) : c.games;
    return fresh.find(g => g.cover) || fresh.find(g => g.embeddable) || fresh[0] || c.games[0];
  };
  const crcard = (c, i = 0, avoid = null) => {
    const top = crTop(c, avoid);
    return `
    <a class="card crcard rv" href="${crLink(c.handle)}" style="--d:${Math.min(i, 8) * 30}ms">
      <div class="media ${top.cover ? 'has-cover' : ''}" ${!top.cover && top.embeddable && AUTO_OK ? `data-auto="${esc(top.url)}"` : ''} style="${calm(top)}">${posterOf(top)}${coverImg(top)}<div class="scan"></div></div>
      <div class="crmeta">${crAva(c.handle)}<div><b>${esc(c.handle)}</b><span>${c.games.length} game${c.games.length > 1 ? 's' : ''} · ${esc(top.title)}</span></div></div>
    </a>`;
  };

  const CPAGE = 36;   // creator cards per "Show more" step
  function creatorsPage() {
    const T = (en, zh) => (ZH ? zh : en);
    app.innerHTML = `
      <div class="pl ct">
        <header class="pl-head"><div><h1>${T('Creators', '创作者')}</h1>
          <p>${T('The people behind the games we list, linked to their own pages.', '我们收录的游戏背后的人，都链接到他们自己的主页。')}</p></div>
          <label class="pl-search"><svg viewBox="0 0 24 24" aria-hidden="true"><circle cx="11" cy="11" r="7"/><path d="M20 20l-3.5-3.5"/></svg><input id="crQ" type="search" placeholder="${T('Find a creator', '找创作者')}" aria-label="${T('Find a creator', '找创作者')}" autocomplete="off" spellcheck="false" data-noi18n></label>
        </header>
        <div class="crgrid" id="crGrid">${CREATORS.slice(0, CPAGE).map((c, i) => crcard(c, i)).join('')}</div>
        <div class="more-row"${CREATORS.length > CPAGE ? '' : ' hidden'}><button class="btn" id="crMore">${T('Show more', '显示更多')}</button></div>
        <p class="ct-foot">${T('Is one of them you? Open your profile to claim it or take it down.', '里面有你吗？打开你的主页就能认领或下架。')}</p>
      </div>`;
    let shown = CPAGE, list = CREATORS;
    const more = $('.ct .more-row'), grid = $('#crGrid');
    const fill = (from, to) => { const box = document.createElement('div'); box.innerHTML = list.slice(from, to).map((c, k) => crcard(c, k)).join(''); const added = [...box.children]; grid.append(...added); hydrate(grid); return added; };
    $('#crMore').addEventListener('click', () => {
      const added = fill(shown, shown + CPAGE); shown += CPAGE; more.hidden = shown >= list.length;
      added[0]?.focus({ preventScroll: true });
    });
    let tq;
    $('#crQ').addEventListener('input', e => {
      clearTimeout(tq);
      tq = setTimeout(() => {
        const q = e.target.value.trim().toLowerCase().replace(/^@|^u\//, '');
        list = q ? CREATORS.filter(c => c.handle.toLowerCase().includes(q) || c.games.some(g => g.title.toLowerCase().includes(q))) : CREATORS;
        unhydrate(grid); grid.innerHTML = ''; shown = CPAGE; fill(0, shown); more.hidden = shown >= list.length;
        if (!list.length) grid.innerHTML = `<div class="pl-empty ct-none"><b>${T('No creator by that name yet.', '还没有叫这个名字的创作者。')}</b><p>${T('Try part of the name, or a game they made.', '试试名字的一部分，或者他们做的游戏。')}</p></div>`;
      }, 120);
    });
  }

  function creatorProfile(slug) {
    const c = crBySlug[slug]; if (!c) return notFound();
    const T = (en, zh) => (ZH ? zh : en);
    const prof = crProfile(c.handle);
    const plats = [...new Set(c.games.map(g => PLATFORMS[g.platform] || 'Web'))];
    const engines = [...new Set(c.games.map(g => g.engine).filter(e => e && !/unknown/i.test(e)))];
    const tags = [T(`${c.games.length} game${c.games.length > 1 ? 's' : ''}`, `${c.games.length} 款游戏`), ...plats.map(p => T(`On ${p}`, `发布在 ${p}`)), ...engines.slice(0, 3)];
    const picks = c.games.map(g => [g, pickOf(g)]).filter(x => x[1]).map(([g, pk]) => pickBox(pk, g.title));
    app.innerHTML = `
      <div class="pl ct">
        <div class="gx-crumbs"><a href="#/creators">${T('Creators', '创作者')}</a><span>/</span><span data-noi18n>${esc(c.handle)}</span></div>
        <header class="ct-who">${crAva(c.handle, 'ct-ava')}<div>
          <h1 data-noi18n>${esc(c.handle)}</h1>
          <div class="ct-tags" data-noi18n>${tags.map(t => `<span>${esc(t)}</span>`).join('')}</div>
        </div></header>
        <div class="ct-acts">${prof ? `<a class="btn" href="${prof.url}" target="_blank" rel="noopener noreferrer">${T(`${prof.name} profile ↗`, `${prof.name} 主页 ↗`)}</a>` : ''}<button class="btn" data-claim-creator="${esc(c.slug)}">${T('Is this you? Claim it', '是你吗？认领这个主页')}</button></div>
        ${picks.length ? `<div class="cr-picks">${picks.join('')}</div>` : ''}
        <div class="hb-sh"><h2>${T('Games', '游戏')}</h2></div>
        <div class="hb-grid pl-grid">${c.games.map((g, i) => plCard(g).replace('animation-delay:0ms', `animation-delay:${Math.min(i, 8) * 35}ms`)).join('')}</div>
      </div>`;
  }

  function claimCreatorModal(slug) {
    const c = crBySlug[slug]; if (!c) return;
    openModal(`
      <span class="tag">${esc(c.handle)}</span>
      <h2>Claim this profile.</h2>
      <p class="lead">Add your links and a short bio, fix a credit, list another game of yours, or ask us to take the profile down.</p>
      <form id="ccForm">
        <div class="field"><label for="ccWhat">I want to</label><select id="ccWhat"><option>Claim my profile</option><option>Add another game of mine</option><option>Fix a credit or detail</option><option>Remove my profile and games</option></select></div>
        <div class="field"><label for="ccProof">A link that shows this is you</label><input id="ccProof" required maxlength="160" placeholder="https:// (a post or page on the account above)"></div>
        <button class="btn btn-accent btn-block" type="submit">Continue on GitHub</button>
      </form>
      <p class="note">This opens a pre-filled issue on our GitHub repo. Removal requests are acted on as soon as we see them.</p>
      <p class="note">No GitHub account? If we told you about this listing, just reply to that message and we'll take care of it.</p>`);
    $('#ccForm').addEventListener('submit', e => {
      e.preventDefault();
      const w = $('#ccWhat').value;
      const body = `Profile: ${c.handle}\nRequest: ${w}\nProof it is me: ${$('#ccProof').value}\nGames listed: ${c.games.map(g => g.title).join(', ')}\n\nDetails (links, bio, fixes):\n`;
      window.open(issueUrl(`${/Remove/.test(w) ? 'Remove' : 'Claim'} profile: ${c.handle}`, body, /Remove/.test(w) ? 'removal' : 'claim'), '_blank', 'noopener');
      closeModal(); toast('Opened GitHub in a new tab');
    });
  }

  // Play (stage 3, 2026-12-03; prototype research_notes/设计学习/prototypes/p10-play): one search box that filters as you
  // type, a community pick and two of ours on top, Made with Gamie, then every game with genre tabs and two switches.
  // Filters live in the address (#/play/Racing?q=drift&here&touch&n=96) so Back and shared links keep them.
  const plMatch = (d, q) => !q || [d.title, d.creator, d.genre, d.engine, d.model, ZH ? d.note_zh : d.note].some(v => v && String(v).toLowerCase().includes(q));
  const plCard = d => hbCard({ href: gLink(d), img: WEAK_COVER.has(d.title) ? '' : d.cover, poster: pixPoster(d), title: d.title, tag: d.genre ? (I18N ? I18N.tr(d.genre) : d.genre) : 'WEB', label: ZH ? '作者' : 'BY', text: d.creator || host(d.url), go: ZH ? '开始' : 'PLAY' });
  // a community pick: the Play card plus one line on why it was picked
  const pkCard = (p, i = 0) => plCard(p.d).replace(/<\/a>$/, `<span class="tp-sub ct-why" data-noi18n>${esc(p.why)}</span></a>`).replace('animation-delay:0ms', `animation-delay:${Math.min(i, 8) * 35}ms`);
  function drawDiscover(append = false) {
    const grid = $('#discGrid'); if (!grid) return;
    stopPreview();
    const q = dstate.q.trim().toLowerCase();
    const list = DISC.filter(d => (dstate.genre === 'All' || d.genre === dstate.genre) && (!dstate.here || d.embeddable) && (!dstate.touch || d.touch === true) && plMatch(d, q)).sort(byNew);
    // searching or filtering hides the showcase above, so the results come first
    const searching = !!q || dstate.genre !== 'All' || dstate.here || dstate.touch;
    $('.pl')?.classList.toggle('pl-q', searching);   // a class, not hidden: the players' rail unhides itself when it loads
    const shown = list.slice(0, dstate.n);
    if (append) {   // "Show more": add the next cards without rebuilding the ones already on screen
      const have = grid.querySelectorAll('.hc').length, box = document.createElement('div');
      box.innerHTML = shown.slice(have).map(plCard).join('');
      const added = [...box.children]; grid.append(...added);
      added[0]?.focus({ preventScroll: true });
    } else {
      grid.innerHTML = list.length ? shown.map(plCard).join('') : `<div class="pl-empty"><img src="brand/gamie-mark.svg?v=5" alt="" width="56" height="56"><b>${q ? (ZH ? `没有找到“${esc(dstate.q.trim())}”` : `Nothing matches “${esc(dstate.q.trim())}”`) : (ZH ? '没有符合的游戏' : 'Nothing matches these filters')}</b><p>${ZH ? '换个词，或者少选几个筛选。' : 'Try another word or fewer filters.'}</p><div class="pl-empty-go"><button class="btn" type="button" data-plclear>${ZH ? '清除搜索和筛选' : 'Clear search and filters'}</button><button class="btn" type="button" data-submit-game>${ZH ? '提交你发现的游戏' : 'Submit a game you found'}</button></div></div>`;
      grid.classList.toggle('none', !list.length);
    }
    $('#discMore').hidden = shown.length >= list.length;
    $('#discCount').textContent = ZH ? `${list.length} 款` : `${list.length} game${list.length === 1 ? '' : 's'}`;
    const p = new URLSearchParams();
    if (dstate.q.trim()) p.set('q', dstate.q.trim());
    if (dstate.here) p.set('here', ''); if (dstate.touch) p.set('touch', '');
    if (dstate.n > DPAGE) p.set('n', dstate.n);
    const qs = p.toString().replace(/=(?=&|$)/g, '');
    const h = `#/play${dstate.genre !== 'All' ? '/' + encodeURIComponent(dstate.genre) : ''}${qs ? '?' + qs : ''}`;
    if (location.hash !== h) { history.replaceState(null, '', h); curHash = h; }
  }

  // Community game page (stage 3, 2026-12-03; prototype p10-play "Community game"). One job: play it and credit the person
  // who made it. The creator's page loads only after PLAY HERE (games that can't be framed open on the creator's site).
  const shareIco = '<svg viewBox="0 0 24 24" aria-hidden="true"><path d="M4 12v7a1 1 0 0 0 1 1h14a1 1 0 0 0 1-1v-7M12 3v13M7 8l5-5 5 5"/></svg>';
  const gxIc = (attrs, ico, label, cls = '') => `<button type="button" class="gx-ic ${cls}" ${attrs} aria-label="${label}" title="${label}">${ico}</button>`;
  function discGamePage(slug) {
    const d = G_BY[slug]; if (!d) return notFound();
    const T = (en, zh) => (ZH ? zh : en);
    const eng = d.engine && !/unknown/i.test(d.engine) ? d.engine : '';
    const own = d.creator ? (crBySlug[crSlug(d.creator)]?.games || []).filter(x => x !== d && !x.stale) : [];
    const like = DISC.filter(x => x !== d && x.genre && x.genre === d.genre && !own.includes(x))
      .sort((a, b) => (a.cover ? 0 : 1) - (b.cover ? 0 : 1) || byNew(a, b)).slice(0, 8);
    const h = host(d.url), weak = WEAK_COVER.has(d.title), share = `${LIVE}s/g/${d.slug}/`, pk = pickOf(d);
    const gname = g => (I18N ? I18N.tr(g) : g);
    const facts = [[T('Made with', '用什么做的'), d.model], [T('Engine', '引擎'), eng], [T('Genre', '类型'), d.genre && gname(d.genre)], [T('Touch controls', '触屏操作'), d.touch === true ? T('Yes', '有') : d.touch === false ? T('No', '没有') : ''], [T('Found on', '发现于'), PLATFORMS[d.platform] || 'Web'], [T('Shared', '发布于'), dDate(d.date)], [T('Link checked', '链接检查于'), d.verified]].filter(x => x[1]);
    const railOf = (title, href, more, list) => `<section class="pl-sec"><div class="hb-sh"><h2>${title}</h2><a class="gx-more" href="${href}">${more} ›</a></div><div class="pl-rail">${list.map(plCard).join('')}</div></section>`;
    app.innerHTML = `
      <div class="gx">
        <div class="gx-crumbs"><a href="#/play">${T('Play', '游戏')}</a><span>/</span>${d.genre ? `<a href="#/play/${encodeURIComponent(d.genre)}">${esc(gname(d.genre))}</a><span>/</span>` : ''}<span data-noi18n>${esc(d.title)}</span></div>
        <div class="gx-th ${!weak && d.cover ? '' : 'noimg'}" id="gdStage">
          ${!weak && d.cover ? `<img class="gx-bg" src="${esc(d.cover)}" alt="" referrerpolicy="no-referrer" onerror="this.remove()">` : ''}${pixPoster(d)}
          <div class="gx-cover"><div class="gx-in">${d.embeddable
            ? `<button type="button" class="pl-go gx-go" id="gdPlay">▶ ${T('PLAY HERE', '在这里玩')}</button><small>${T('Runs the creator’s own page in a safe frame', '在安全的框里运行作者自己的页面')}</small>`
            : `<a class="pl-go gx-go" href="${esc(d.url)}" target="_blank" rel="noopener noreferrer">▶ ${T('PLAY ON', '去玩：')} <span data-noi18n>${esc(h.toUpperCase())}</span> ↗</a><small>${T('This game opens on the creator’s site', '这款游戏在作者的网站上打开')}</small>`}</div></div>
        </div>
        <div class="gx-under">
          <div><h1 data-noi18n>${esc(d.title)}</h1>${(ZH ? d.note_zh || d.note : d.note) ? `<p class="gx-line" data-noi18n>${esc(ZH ? d.note_zh || d.note : d.note)}</p>` : ''}</div>
          <div class="gx-acts">${gxIc(`data-fav="${esc(d.url)}" aria-pressed="${FAVS.has(d.url)}"`, heart, T('Save', '收藏'), FAVS.has(d.url) ? 'on' : '')}${gxIc(`data-copy="${esc(share)}"`, shareIco, T('Copy share link', '复制分享链接'))}</div>
        </div>
        ${pk ? `<a class="gx-card gx-pick" href="#/weeks"><span class="hb-k">${T('WHY WE PICKED IT', '为什么选它')}</span><p data-noi18n>${esc(pk.why)}</p></a>` : ''}
        ${d.creator ? `<div class="gx-credit"><a class="gx-who" href="${crLink(d.creator)}">${crAva(d.creator, 'gx-ava')}<span><b data-noi18n>${esc(d.creator)}</b><span>${d.model ? T(`Made this game with ${esc(d.model)}`, `用 ${esc(d.model)} 做了这款游戏`) : T('Made this game', '做了这款游戏')}</span></span></a><a class="btn" href="${esc(d.url)}" target="_blank" rel="noopener noreferrer"><span data-noi18n>${esc(h)}</span> ↗</a></div>` : ''}
        <div class="gx-facts">${facts.map(([k, v]) => `<span>${k} <b data-noi18n>${esc(v)}</b></span>`).join('')}${d.source && d.source !== d.url ? `<a href="${esc(d.source)}" target="_blank" rel="noopener noreferrer">${T('Where it was shared', '在哪里发布的')} ↗</a>` : ''}${d.code ? `<a href="${esc(d.code)}" target="_blank" rel="noopener noreferrer">${T('Source code', '源代码')} ↗</a>` : ''}</div>
        <p class="gx-honest">${T('Gamie links to the creator and credits them; nothing is copied or hosted here.', 'Gamie 只放链接并署名作者，不复制也不托管任何内容。')} <button type="button" class="gx-claim" data-claim="${d._i}">${T('Is this yours?', '这是你的游戏？')}</button></p>
        ${d.code ? (() => {
          const rp = `Clone ${d.code} and remix ${d.title}${d.creator ? ` by ${d.creator}` : ''}: [describe your twist]. Keep the original credit and follow the license in the repo.`;
          return `<section class="gx-card gx-recipe"><div><span class="hb-k">${T('OPEN SOURCE · REMIX IT', '开源 · 可以改编')}</span><p class="gx-mono" data-noi18n>${esc(rp)}</p><small>${T('The creator published the source. Start from it in your own agent, keep their credit, and check the license in the repo.', '作者公开了源代码。用你自己的 AI 助手从它开始改，保留作者署名，并遵守仓库里的许可证。')}</small></div><div class="gx-ra"><button type="button" class="btn" data-copy="${esc(rp)}">${T('Copy prompt', '复制提示词')}</button><a class="btn" href="${esc(d.code)}" target="_blank" rel="noopener noreferrer">${T('View the source', '查看源代码')} ↗</a></div></section>`;
        })() : ''}
        ${own.length ? railOf(T(`More from <span data-noi18n>${esc(d.creator)}</span>`, `<span data-noi18n>${esc(d.creator)}</span> 的更多游戏`), crLink(d.creator), T('Profile', '主页'), own.slice(0, 12)) : ''}
        ${like.length ? railOf(T(`More ${esc(d.genre.toLowerCase())} games`, `更多${esc(gname(d.genre))}游戏`), `#/play/${encodeURIComponent(d.genre)}`, T('All', '全部'), like) : ''}
        ${(() => {
          const picked = pk?.w;
          const kinds = [['featured-dark', 'Dark'], ['featured-light', 'Light'], ...(picked ? [['pick-orange', 'Weekly pick'], ['pick-dark', 'Weekly pick, dark']] : [])];
          const post = picked ? `My game ${d.title} is a Community pick on Gamie 🎮 ${share}`
            : `My game ${d.title} is featured on Gamie, the home of vibe gaming 🎮 ${share}`;
          return `<details class="gx-kit"><summary>${T('Made this game? Get the share kit', '这是你做的？领取分享徽章')}</summary><p>${T('Show it’s on Gamie. Badges link back here.', '告诉大家它在 Gamie 上，徽章会链接回这一页。')} <a class="link" href="#/standards">${T('Our standards', '收录标准')}</a></p>
          <div class="kit-grid">${kinds.map(([b, lab]) => {
            const alt = b.startsWith('pick') ? 'Weekly pick on Gamie' : 'Featured on Gamie', img = `${LIVE}badge/${b}.svg`;
            const html = `<a href="${share}" target="_blank" rel="noopener"><img src="${img}" alt="${alt}" width="236" height="54"></a>`, md = `[![${alt}](${img})](${share})`;
            return `<div class="kit-card"><div class="kit-prev ${b.includes('light') ? 'light' : ''}"><img src="badge/${b}.svg" alt="${alt}" width="236" height="54"></div><div class="kit-meta"><span>${lab}</span><span class="kit-btns"><button class="btn btn-sm" data-copy="${esc(html)}">HTML</button><button class="btn btn-sm" data-copy="${esc(md)}">Markdown</button></span></div></div>`;
          }).join('')}<div class="kit-card post"><p data-noi18n>${esc(post)}</p><button class="btn btn-sm" data-copy="${esc(post)}">Copy post</button></div></div></details>`;
        })()}
      </div>`;
    if (window.__vtArt) { window.__vtArt = false; const gs = $('#gdStage'); if (gs) { gs.style.viewTransitionName = 'game-art'; setTimeout(() => { gs.style.viewTransitionName = ''; }, 900); } }
    $('#gdPlay')?.addEventListener('click', () => {
      played(d.url); track(`play-here/${d.slug}`, '', true);
      const st = $('#gdStage');
      st.classList.add('playing');
      st.innerHTML = `<iframe src="${esc(d.url)}" title="${esc(d.title)}" sandbox="allow-scripts allow-same-origin allow-pointer-lock allow-popups allow-forms" allow="fullscreen; autoplay; gamepad" referrerpolicy="no-referrer"></iframe>`;
      $('.gx-acts').insertAdjacentHTML('beforeend', gxIc(`data-gxfull`, icon.full, T('Full screen', '全屏')));
    });
    app.querySelector('.gx').addEventListener('click', e => { if (e.target.closest('[data-gxfull]')) { const f = $('#gdStage iframe'); (f?.requestFullscreen || f?.webkitRequestFullscreen)?.call(f); } });
  }

  // Community picks (2026-12-03: was "This week in vibe gaming", issues and dates; it never kept a weekly rhythm, so it is one
  // list now). Every hand-picked game once, newest batch first, each with why it was picked. Old #/week/<id> links land here.
  function weekPage() { return weeksPage(); }
  function weeksPage() {
    const T = (en, zh) => (ZH ? zh : en);
    const seen = new Set(), picks = [];
    WEEKS.forEach(w => w.games.forEach(p => { if (!seen.has(p.d)) { seen.add(p.d); picks.push(p); } }));
    app.innerHTML = `
      <div class="pl ct">
        <header class="pl-head"><div><h1>${T('Community picks', '社区精选')}</h1>
          <p>${T('AI-made web games worth your time. Picked by a person, credited to their makers.', '值得一玩的 AI 网页游戏。由真人挑选，署名归作者。')}</p></div></header>
        ${picks.length ? `<div class="hb-grid pl-grid ct-picks">${picks.map((p, i) => pkCard(p, i)).join('')}</div>
        <p class="ct-foot">${T('Every pick says why it made the cut.', '每一款都写了入选理由。')} <a class="link" href="#/standards">${T('How we pick', '怎么挑的')}</a></p>`
        : `<div class="pl-empty"><b>${T('The first picks are on their way.', '第一批精选快来了。')}</b></div>`}
      </div>`;
  }

  const STANDARDS = [['Made mostly with AI', 'The creator says in public that AI wrote most of the code, and we link to where they said it.'],
    ['Free to play in a browser', 'No download, no sign-in and no payment to start playing.'],
    ['An original game', "No clones of other people's games, characters or names. Inspired by is fine; copies are not."],
    ['A real game', 'Something you can play and win, lose or score in, not a tech demo, a tool or a screensaver.'],
    ['Not a content farm', "We list a creator's best work, not hundreds of near-identical games."],
    ['Credited and respected', "We link to the creator's own page and show the image they publish. Nothing is copied or hosted here, and creators can claim or remove a listing at any time."]];
  function standardsPage() {
    const T = (en, zh) => (ZH ? zh : en);
    app.innerHTML = `
      <div class="pl ct">
        <header class="pl-head"><div><h1>${T('What makes the cut', '收录标准')}</h1>
          <p>${T('Every game here passes the same bar. Every community pick is chosen by a person.', '这里的每款游戏都过同一道门槛，每款社区精选都由真人挑选。')}</p></div></header>
        <ol class="std">${STANDARDS.map(([t, p], i) => `<li class="std-item rv"><span class="wkp-n">${String(i + 1).padStart(2, '0')}</span><h3>${esc(t)}</h3><p>${esc(p)}</p></li>`).join('')}</ol>
        <section class="std-picks rv"><h2>How community picks are chosen</h2><p>A person picks games that stand out for how they look, how they feel to play, or what they try. Every pick says why.</p>
          <div class="acts"><button class="btn" data-submit-game>Submit a game</button><a class="btn" href="#/weeks">Read the picks</a></div></section>
      </div>`;
  }

  // ---------- open source: what Gamie is built on, with licenses (studio entries only where the studio exists) ----------
  const OSS = [
    ['three.js', 'https://github.com/mrdoob/three.js', 'MIT', 'The 3D templates and game-feel demos.', 'site'],
    ['MCP TypeScript SDK', 'https://github.com/modelcontextprotocol/typescript-sdk', 'MIT', 'The Gamie MCP server for coding agents.', 'site'],
    ['Zod', 'https://github.com/colinhacks/zod', 'MIT', 'Checks the inputs of the Gamie MCP tools.', 'site'],
    ['Geist', 'https://github.com/vercel/geist-font', 'OFL-1.1', 'The typeface of this site.', 'site'],
    ['Silkscreen', 'https://fonts.google.com/specimen/Silkscreen', 'OFL-1.1', 'The pixel display type.', 'site'],
  ];
  // ---------- brand (#/brand, 2026-12-08, from intro prototype B): how Gamie looks, on one page, for press, partners and
  // creators. Every rule and colour here comes from docs/DESIGN.md (brand kit V3, colours, type); the files are the
  // ones in brand/, served as they are. ----------
  // the three pixel squares from the V3 logo, the site's one "working" mark (.px3 in kit.css)
  const PX3 = '<span class="px3" aria-hidden="true"><i></i><i></i><i></i></span>';
  function brandPage() {
    const T = (en, zh) => (ZH ? zh : en);
    const COLORS = [
      ['#FF5722', T('Mascot orange', '吉祥物橙'), T('The logo and the mascot', 'Logo 和吉祥物')],
      ['#FF5A1F', T('Play orange', '开做橙'), T('The main button, one per screen', '主按钮，一屏一个')],
      ['#0C0C0E', 'Night', T('The page', '页面底色')],
      ['#F2F2EE', 'Chalk', T('Text and the wordmark', '文字和字标')],
      ['#FFD34D', T('Reward', '奖励黄'), T('Selected and rewards only', '只表示选中和奖励')],
    ];
    const CREWS = [['racer', '#FF3D57', T('Racer', '赛车')], ['cabby', '#FFC43D', T('City', '城市')], ['ops', '#8EA4BE', T('Shooter', '射击')], ['hopper', '#7BD23C', T('Platform', '平台跳跃')], ['blocks', '#3DA5FF', T('Puzzle', '解谜')], ['beat', '#F052C8', T('Rhythm', '节奏')]];
    const FILES = [
      ['brand/gamie-lockup-on-dark.svg', T('Logo, for dark backgrounds', 'Logo（深色背景）'), 'SVG'],
      ['brand/gamie-lockup-on-light.svg', T('Logo, for light backgrounds', 'Logo（浅色背景）'), 'SVG'],
      ['brand/gamie-wordmark-on-dark.svg', T('Wordmark, for dark backgrounds', '字标（深色背景）'), 'SVG'],
      ['brand/gamie-wordmark-on-light.svg', T('Wordmark, for light backgrounds', '字标（浅色背景）'), 'SVG'],
      ['brand/gamie-mark.svg', T('Mascot', '吉祥物'), 'SVG'],
      ['brand/gamie-mark-white.svg', T('Mascot, white', '吉祥物（白色）'), 'SVG'],
      ['brand/icon-512.png', T('App icon', '应用图标'), 'PNG 512'],
    ];
    app.innerHTML = `
      <div class="pl ct br">
        <header class="pl-head"><div><span class="in-k">${T('BRAND', '品牌')}</span><h1>${T('One mascot. One orange. Three squares.', '一个吉祥物，一种橙色，三个方块。')}</h1>
          <p>${T('How Gamie looks, on one page. Press, partners and creators can download the files below and use them.', 'Gamie 长什么样，都在这一页。媒体、合作方和创作者可以直接下载下面的文件来用。')}</p></div></header>
        <div class="br-grid">
          <section class="br-box br-logo"><span class="br-k">${T('Logo', '标志')}</span>
            <div class="br-pair"><img class="br-mark" src="brand/gamie-mark.svg?v=5" alt="${T('The Gamie mascot', 'Gamie 吉祥物')}"><img class="br-lock" src="brand/gamie-lockup-on-dark.svg?v=6" alt="${T('Gamie logo on dark', 'Gamie Logo（深色背景）')}"><span class="br-light"><img src="brand/gamie-lockup-on-light.svg?v=6" alt="${T('Gamie logo on light', 'Gamie Logo（浅色背景）')}"></span></div>
            <p>${T('The mascot is an orange rounded triangle with a white visor and three pixel squares. In the wordmark, the i is a joystick: a white stick with an orange ball.', '吉祥物是一个橙色圆角三角，戴白色眼罩，右上角三个像素方块。字标里的 i 是一根摇杆：白色的杆，橙色的球。')}</p>
          </section>
          <section class="br-box br-rules"><span class="br-k">${T('Use', '用法')}</span>
            <ul>
              <li><b>${T('Use the files as they are.', '直接用这些文件。')}</b> ${T('Don’t redraw, trace or change the letters.', '不要重画、描摹或改字母。')}</li>
              <li><b>${T('Dark on dark, light on light.', '深色背景用深色版，浅色背景用浅色版。')}</b> ${T('Each logo comes in both.', '每个标志都有两个版本。')}</li>
              <li><b>${T('Keep it clean.', '保持干净。')}</b> ${T('No shadows, glows or outlines, no stretching, no new colours.', '不加阴影、发光或描边，不拉伸，不换颜色。')}</li>
              <li><b>${T('One mascot.', '只有一个吉祥物。')}</b> ${T('The orange triangle is the only Gamie character. The crews are the same mascot in their own colour.', '橙色三角是 Gamie 唯一的角色。小队是同一个吉祥物换上自己的颜色。')}</li>
            </ul>
          </section>
          <section class="br-box br-color"><span class="br-k">${T('Colour', '颜色')}</span>
            <div class="br-sw">${COLORS.map(([hex, n, use]) => `<button type="button" class="br-chip" data-copy="${hex}" style="--s:${hex}" aria-label="${esc(T('Copy ', '复制 ') + n + ' ' + hex)}"><span class="br-dot"></span><b>${esc(n)}</b><code>${hex}</code><small>${esc(use)}</small></button>`).join('')}</div>
            <p>${T('Night and chalk are the brand, orange is the action, and colour belongs to the crews and the games. Click a colour to copy it.', '深色和粉笔白是品牌，橙色是动作，彩色属于小队和游戏。点一下颜色就能复制。')}</p>
          </section>
          <section class="br-box br-crew"><span class="br-k">${T('Six crews', '六个小队')}</span>
            <div class="br-crews">${CREWS.map(([id, hex, n]) => `<button type="button" class="br-cr" data-copy="${hex}" style="--c:${hex}" aria-label="${esc(T('Copy ', '复制 ') + n + ' ' + hex)}">${crewSvg(id)}<b>${esc(n)}</b><code>${hex}</code></button>`).join('')}</div>
            <p>${T('One crew per kind of game. Crew colours appear on genre cards, the glow behind a game and in the games themselves.', '每类游戏一个小队。小队色只出现在类型卡、游戏背后的类型光和游戏本身里。')}</p>
          </section>
          <section class="br-box br-type"><span class="br-k">${T('Type', '字体')}</span>
            <div class="br-spec">
              <div class="br-d">Say it. Play it.<small>${T('Archivo 900 condensed, for headlines. Chinese headlines use PingFang or Source Han Sans, bold.', 'Archivo 900 窄体，用于标题。中文标题用苹方或思源黑体粗体。')}</small></div>
              <div class="br-b">${T('Geist for text and the interface.', 'Geist 用于正文和界面。')}<small>Geist 400–700</small></div>
              <div class="br-m">&gt; a neon rhythm game in four lanes<small>${T('Geist Mono, for prompts and numbers.', 'Geist Mono，用于提示词和数字。')}</small></div>
              <div class="br-p">STAGE CLEAR<small>${T('Silkscreen pixel type, only for game moments.', 'Silkscreen 像素字，只用在游戏时刻。')}</small></div>
            </div>
          </section>
          <section class="br-box br-motion"><span class="br-k">${T('Motion', '动效')}</span>
            <div class="br-demo">${PX3}<div><h3>${T('The three squares are the unit of motion.', '三个方块就是动效的单位。')}</h3><p>${T('Loading, progress and the STAGE CLEAR confetti all use the same square, moving in whole steps.', '加载、进度和 STAGE CLEAR 的彩纸都用同一个方块，按整步移动。')}</p></div></div>
          </section>
          <section class="br-box br-files"><span class="br-k">${T('Download', '下载')}</span>
            <ul>${FILES.map(([f, n, kind]) => `<li><a class="br-file" href="${f}" download><span>${esc(n)}</span><code>${kind}</code><svg viewBox="0 0 24 24" aria-hidden="true"><path d="M12 4v11M7 10l5 5 5-5M5 20h14"/></svg></a></li>`).join('')}</ul>
            <p>${T('Questions about using the brand? Ask on GitHub.', '对品牌用法有疑问？可以在 GitHub 上问。')} <a class="link" href="https://github.com/rexgu9911/playbook/issues" target="_blank" rel="noopener">GitHub ↗</a></p>
          </section>
        </div>
      </div>`;
    app.querySelector('.br').addEventListener('click', e => {
      const b = e.target.closest('[data-copy]'); if (!b) return;
      const hex = b.dataset.copy;
      (navigator.clipboard ? navigator.clipboard.writeText(hex) : Promise.reject()).then(() => toast(T(`Copied ${hex}`, `已复制 ${hex}`)), () => {});
    });
  }

  function openSourcePage() {
    const T = (en, zh) => (ZH ? zh : en);
    const rows = OSS.filter(r => r[4] === 'site' || CREATE_API);
    app.innerHTML = `
      <div class="pl ct">
        <header class="pl-head"><div><h1>${T('Open source', '开源')}</h1>
          <p>${T('What Gamie is built on, what each project does here, and its license. Thank you to everyone who made them.', 'Gamie 用到的开源项目、它们在这里做什么、用什么许可证。谢谢做出它们的每个人。')}</p></div></header>
        <div class="ct-table" role="table">
          <div class="ct-tr ct-th" role="row"><span role="columnheader">${T('Project', '项目')}</span><span role="columnheader">${T('License', '许可证')}</span><span role="columnheader">${T('Used for', '用途')}</span></div>
          ${rows.map(([n, u, l, w]) => `<div class="ct-tr" role="row"><a role="cell" href="${u}" target="_blank" rel="noopener" data-noi18n>${esc(n)} ↗</a><span role="cell"><code>${esc(l)}</code></span><p role="cell">${esc(w)}</p></div>`).join('')}
        </div>
        <p class="ct-foot">Each license is kept with the code or text that uses it. Gamie's own site, templates and MCP are open source on <a class="link" href="https://github.com/rexgu9911/playbook" target="_blank" rel="noopener">GitHub</a>.</p>
      </div>`;
  }

  // ---------- legal: terms (with content rules and refunds) and privacy, in both languages (legal.js, loaded on demand) ----------
  // The same file builds the static pages s/terms/ and s/privacy/ (tools/build_share.py). #/terms/<section> jumps to a section.
  const LEGAL_V = 3;
  const L = (en, cn) => (ZH ? cn : en);
  const legalContact = () => CONTACT_EMAIL ? `<a class="link" href="mailto:${esc(CONTACT_EMAIL)}">${esc(CONTACT_EMAIL)}</a>`
    : L('the Report button on any published game, or {{a contact email for private requests, to be added}}', '任意已发布游戏页上的举报按钮，或 {{处理私人请求的联系邮箱，待补充}}');
  const legalInline = t => esc(t).replace(/\{contact\}/g, legalContact).replace(/\{\{(.+?)\}\}/g, '<span class="lg-ph">$1</span>')
    .replace(/\[([^\]]+)\]\(([^)\s]+)\)/g, (_, x, u) => `<a class="link" href="${u}"${/^https?:/.test(u) ? ' target="_blank" rel="noopener"' : ''}>${x}</a>`);
  function legalPage(kind, jump) {
    app.innerHTML = `<section class="page-head dots"><div class="wrap"><div class="empty is-loading"><b>Loading…</b><span class="px3" aria-hidden="true"><i></i><i></i><i></i></span></div></div></section>`;
    loadLib('legal.js', LEGAL_V, 'PB_LEGAL').then(doc => {
      if (!app.isConnected || !location.hash.startsWith(`#/${kind}`)) return;
      if (!doc) { app.innerHTML = '<section class="wrap"><div class="empty"><b>Could not load this page</b>Check your connection and reload the page.</div></section>'; I18N?.apply(app); return; }
      const d = doc[kind], k = ZH ? 1 : 0;
      const [y, mo, da] = doc.updated.split('-').map(Number);
      const date = ZH ? `${y} 年 ${mo} 月 ${da} 日` : new Date(Date.UTC(y, mo - 1, da)).toLocaleDateString('en-US', { year: 'numeric', month: 'long', day: 'numeric', timeZone: 'UTC' });
      const blocks = b => b.reduce((h, [t, en, cn], i) => {
        const x = legalInline(k ? cn : en);
        if (t !== 'li') return h + `<p>${x}</p>`;
        return h + (b[i - 1]?.[0] === 'li' ? '' : '<ul>') + `<li>${x}</li>` + (b[i + 1]?.[0] === 'li' ? '' : '</ul>');
      }, '');
      app.innerHTML = `
        <section class="page-head ph-sm dots" data-noi18n><div class="wrap">
          <h1>${esc(d.title[k])}</h1>
          <p>${esc(d.lead[k])}</p>
          <div class="lg-meta"><span>${L('Last updated', '最后更新')}: ${date}</span>
            <nav class="lg-tabs" aria-label="${L('Legal pages', '法律页面')}"><a href="#/terms" class="${kind === 'terms' ? 'on' : ''}">${L('Terms', '服务条款')}</a><a href="#/privacy" class="${kind === 'privacy' ? 'on' : ''}">${L('Privacy', '隐私政策')}</a><a href="#/takedown" class="${kind === 'takedown' ? 'on' : ''}">${L('Copyright', '版权与下架')}</a></nav></div>
        </div></section>
        <div class="wrap lg" data-noi18n>
          <nav class="lg-toc" aria-label="${L('On this page', '本页目录')}"><b>${L('On this page', '本页目录')}</b>${d.sections.map(x => `<button type="button" data-jump="${x.id}">${esc(x.h[k])}</button>`).join('')}</nav>
          <article class="lg-body">${d.sections.map(x => `<section id="lg-${x.id}"><h2>${esc(x.h[k])}</h2>${blocks(x.body)}</section>`).join('')}
            <p class="lg-note">${L('This is a plain-language description of how Gamie works. It is not legal advice.', '这是对 Gamie 实际做法的直白说明，不构成法律意见。')}</p></article>
        </div>`;
      $$('[data-jump]', app).forEach(b => b.addEventListener('click', () => $(`#lg-${b.dataset.jump}`)?.scrollIntoView({ behavior: CALM ? 'auto' : 'smooth', block: 'start' })));
      if (jump) requestAnimationFrame(() => $(`#lg-${jump}`)?.scrollIntoView({ block: 'start' }));
      // #/takedown ends with the rights holders' claim form (report.js); without the studio's API it says how to reach us instead
      if (kind === 'takedown') {
        const slot = document.createElement('div'); slot.className = 'rp-slot'; $('#lg-claim')?.append(slot);
        Promise.all([loadReport(), CREATE_API ? loadCloud() : null]).then(([lib, cloud]) => { if (lib && slot.isConnected) lib.claimForm(slot, reportHost(cloud)); });
      }
      document.title = `${d.title[k]} — Gamie`;
    });
  }

  // ---------- create: the AI game studio (create.js + cloud.js, loaded on demand; backend is the Gamie Create Worker) ----------
  // Locally: `npm run dev` in worker/. Live: PROD_CREATE_API, the deployed Worker's URL, set at launch (docs/LAUNCH.md).
  // Before launch, the owner can try a deployed Worker on the live site from their own browser only:
  //   localStorage.setItem('pb-create-api', 'https://playbook-create.<account>.workers.dev')
  const PROD_CREATE_API = '';
  const previewApi = () => { try { const v = localStorage.getItem('pb-create-api') || ''; return /^https:\/\/[a-z0-9.-]+(:\d+)?$/i.test(v) ? v : ''; } catch { return ''; } };
  // locally another session's Worker may hold 8787: localStorage 'pb-local-api' = 'http://127.0.0.1:<port>' points the studio elsewhere
  const localApi = () => { try { const v = localStorage.getItem('pb-local-api') || ''; return /^http:\/\/127\.0\.0\.1:\d{2,5}$/.test(v) ? v : ''; } catch { return ''; } };
  const CREATE_API = LOCAL ? (localApi() || 'http://127.0.0.1:8787') : (PROD_CREATE_API || previewApi());
  const CREATE_V = 59, CLOUD_V = 13;
  // the studio's projects get their own place in the side nav once the studio is reachable
  if (CREATE_API) {
    const nm = document.getElementById('navMine'); if (nm) nm.hidden = false;
    const nl = document.querySelector('#navLinks [data-nav="library"]'); if (nl) nl.hidden = true;
    const pl = document.querySelector('#sidePop .sp-lib'); if (pl) pl.hidden = false;
    // phone tab bar: the fourth tab is My games where the studio is reachable (Library moves into More)
    const t4 = document.getElementById('tabFour');
    if (t4) { t4.href = '#/mine'; t4.dataset.tab = 'mine'; t4.innerHTML = '<svg viewBox="0 0 24 24"><rect x="4" y="5" width="6" height="6" rx="1"/><rect x="14" y="5" width="6" height="6" rx="1"/><rect x="4" y="15" width="6" height="6" rx="1"/><rect x="14" y="15" width="6" height="6" rx="1"/></svg><span>My games</span>'; }
  }
  const libs = {};
  const loadLib = (file, v, name) => libs[file] || (libs[file] = new Promise(res => {
    const sc = document.createElement('script'); sc.src = `${file}?v=${v}`;
    sc.onload = () => res(window[name] || null); sc.onerror = () => { delete libs[file]; res(null); };
    document.head.append(sc);
  }));
  const loadCloud = () => loadLib('cloud.js', CLOUD_V, 'PB_CLOUD').then(c => c && c.init({ api: CREATE_API, esc, toast, zh: ZH, apply: I18N ? r => I18N.apply(r) : null, tr: t => (I18N ? I18N.tr(t) : t) }));
  // ---------- share loop and funnel (worker/src/funnel.ts) ----------
  // First-party counts only, sent to our own API, nothing to third parties: a random id this browser made for itself (pb-vid,
  // only ever in a request body), the random ref of a shared link (/s/<game>?s=<ref>, says nothing about who shared), and a
  // few events: a game page opened, 30 s played, Make / Remix pressed, the first game the AI made that runs.
  const FUN = (() => {
    const ls = (k, v) => { try { if (v === undefined) return localStorage.getItem(k); localStorage.setItem(k, v); } catch {} return null; };
    const rnd = n => Array.from(crypto.getRandomValues(new Uint8Array(n)), b => (b % 36).toString(36)).join('');
    let vid = ls('pb-vid'); if (!/^[a-z0-9]{12,32}$/.test(vid || '')) { vid = rnd(16); ls('pb-vid', vid); }
    // a shared link brought this visitor: remember its ref for a week (sign-ups count within a day of landing, on the server),
    // then take it out of the address so it isn't passed on again
    let ref = null, landed = null;
    const sm = location.search.match(/[?&]s=([a-z0-9]{10})(?:&|$)/);
    if (sm) {
      ref = sm[1]; landed = (location.hash.match(/^#\/m\/(m_[a-z0-9]{4,32})/) || [])[1] || null; ls('pb-ref', `${ref}|${Date.now()}`);
      try { history.replaceState(history.state, '', location.pathname + location.search.replace(/([?&])s=[a-z0-9]{10}(&|$)/, (m, a, b) => (b ? a : '')).replace(/[?&]$/, '') + location.hash); } catch {}
    } else { const [r, at] = (ls('pb-ref') || '').split('|'); if (/^[a-z0-9]{10}$/.test(r || '') && Date.now() - +at < 7 * 86_400_000) ref = r; }
    const post = (path, body) => {
      if (!CREATE_API) return;
      const tok = ls('pb-session');
      try { fetch(CREATE_API + path, { method: 'POST', keepalive: true, headers: { 'Content-Type': 'application/json', ...(tok ? { Authorization: `Bearer ${tok}` } : {}) }, body: JSON.stringify(body) }).catch(() => {}); } catch {}
    };
    const sent = new Set();
    const ev = (e, game = '') => { const k = `${e}|${game}`; if (sent.has(k)) return; sent.add(k); post('/api/funnel', { vid, ev: e, game, ...(ref ? { ref } : {}) }); };
    // a day this visitor came (and, once signed in, this account): for 7-day return, and to link a new account to its share
    const visit = uid => { const day = new Date().toISOString().slice(0, 10), key = uid ? 'pb-visit-u' : 'pb-visit', k = `${day}|${uid || ''}`; if (ls(key) === k) return; ls(key, k); post('/api/funnel', { vid, ev: 'visit', ...(ref ? { ref } : {}) }); };
    if (CREATE_API) {
      visit(null);
      if (landed) ev('open', landed);
      // signing in (or already signed in): count the day for the account too; renderAcct loads cloud.js on every page
      if (ls('pb-session') || ref) loadCloud().then(c => { if (!c) return; const f = u => u && visit(u.id); c.ready.then(() => f(c.user)); c.on(f); });
    }
    // Share a published game: phones get the system share sheet, computers copy the link; X opens a post.
    // The ref is made here so the sheet or the copy happens in the same tap (iPhone Safari needs that); the server registers it.
    const canNative = () => !!navigator.share && matchMedia('(pointer: coarse)').matches;
    const link = gid => `${CREATE_API}/s/${gid}`;
    async function share(g, via = '') {
      const r = rnd(10), url = `${link(g.id)}?s=${r}`;
      const how = via === 'x' ? 'x' : canNative() ? 'native' : via === 'publish' ? 'publish' : 'copy';
      post('/api/funnel/share', { game: g.id, via: how, vid, ref: r });
      const text = ZH ? `来玩《${g.title}》，在 Gamie 上做的` : `Play ${g.title}, made on Gamie`;
      if (how === 'x') { window.open(`https://x.com/intent/post?${new URLSearchParams({ text, url })}`, '_blank', 'noopener'); return; }
      if (how === 'native') { try { await navigator.share({ title: g.title, text, url }); return; } catch (e) { if (e?.name === 'AbortError') return; } }
      copy(url);
    }
    return { ev, share, link, canNative };
  })();
  // ---------- game HUD (v6): a pixel toast and a burst of 3D stickers. Shown only as a reward for something the person did. ----------
  const STK = k => (window.GamieArcade && GamieArcade.has(k)) ? GamieArcade.url(k) : `assets/v6/${k}.webp`;
  const PIX = (k, px = 2) => window.GamieArcade ? GamieArcade.svg(k, px) : '';
  function hud(text, ic = 'star') {
    const el = document.createElement('div'); el.className = 'hud-toast'; el.setAttribute('role', 'status');
    el.innerHTML = `<img src="${STK(ic)}" alt="" width="28" height="28"><span>${esc(text)}</span>`;
    document.body.append(el);
    setTimeout(() => { el.classList.add('out'); setTimeout(() => el.parentNode && el.parentNode.removeChild(el), 400); }, 1700);
  }
  function burst(from, kinds = ['coin', 'coin', 'star'], n = 14) {
    if (CALM || !from) return;
    const r = from.getBoundingClientRect(), cx = r.left + r.width / 2, cy = r.top + r.height / 2;
    for (let k = 0; k < n; k++) {
      const im = document.createElement('img'); im.className = 'hud-pop'; im.src = window.GamieArcade && GamieArcade.has(kinds[k % kinds.length]) ? GamieArcade.url(kinds[k % kinds.length], 3) : STK(kinds[k % kinds.length]); im.alt = '';
      im.style.left = cx - 18 + 'px'; im.style.top = cy - 18 + 'px'; document.body.append(im);
      const a = -Math.PI / 2 + (Math.random() - .5) * 2.4, v = 160 + Math.random() * 200, spin = (Math.random() - .5) * 720;
      im.animate([
        { transform: 'translate(0,0) scale(.3) rotate(0deg)', opacity: 1 },
        { transform: `translate(${Math.cos(a) * v}px,${Math.sin(a) * v}px) scale(1) rotate(${spin * .6}deg)`, opacity: 1, offset: .55 },
        { transform: `translate(${Math.cos(a) * v * 1.15}px,${Math.sin(a) * v + 240}px) scale(.7) rotate(${spin}deg)`, opacity: 0 },
      ], { duration: 1000 + Math.random() * 300, easing: 'cubic-bezier(.2,.7,.3,1)' }).onfinish = () => im.parentNode && im.parentNode.removeChild(im);
    }
  }
  addEventListener('gamie:hud', e => { const d = e.detail || {}; hud(d.text || '', d.icon || 'star'); if (d.burst) burst(document.querySelector('.cr-stage, main'), ['star', 'coin', 'heart'], 18); });

  // ---------- account in the top bar: balance pill + avatar (signed in), log in / sign up (signed out) ----------
  const acctName = u => (u && (u.name || u.handle || String(u.email || '').split('@')[0])) || '';
  const AVA = ['orange', 'violet', 'green', 'blue', 'pink', 'amber', 'teal', 'yellow'];
  const AVA_BG = { orange: '#3b1d10', violet: '#241d4a', green: '#1c3a14', blue: '#132c4f', pink: '#45173a', amber: '#43290d', teal: '#0f3a35', yellow: '#463a12' };
  const avaOf = u => AVA[hueOf(String(u?.id || u?.email || 'gamie')) % AVA.length];
  const fmtN = n => Number(n || 0).toLocaleString(ZH ? 'zh-CN' : 'en-US');
  // the phone top bar has no room for 116,674: it shows 116.7K / 11.7万 there (the full number stays in the label and the menu)
  const fmtS = n => new Intl.NumberFormat(ZH ? 'zh-CN' : 'en-US', { notation: 'compact', maximumSignificantDigits: 3 }).format(Number(n || 0));
  let acctPrev = null;
  function renderAcct() {
    const box = document.getElementById('acct'); if (!box || !CREATE_API) return;
    loadCloud().then(cloud => {
      if (!cloud) return;
      const closeMenu = () => { const m = document.getElementById('acctMenu'); if (m) m.parentNode.removeChild(m); };
      const draw = u => {
        closeMenu();
        if (!u) {
          box.innerHTML = `<button class="btn acct-login" data-in>${ZH ? '登录' : 'Sign in'}</button>`;
          $$('[data-in]', box).forEach(b => { b.onclick = () => cloud.signIn(); }); acctPrev = null; return;
        }
        const a = avaOf(u), bal = u.balance ?? 0;
        box.innerHTML = `<button class="bal" id="balBtn" aria-label="${ZH ? `余额 ${fmtN(bal)} credits，充值` : `${fmtN(bal)} credits. Buy more`}"><img class="coin3d" src="${STK('coin')}" alt="" width="28" height="28"><b><span class="bal-f">${fmtN(bal)}</span>${bal >= 10000 ? `<span class="bal-s" aria-hidden="true">${fmtS(bal)}</span>` : ''}</b><span class="plus" aria-hidden="true">+</span></button>
          <button class="ava-btn" id="avaBtn" style="--ava-bg:${AVA_BG[a]}" aria-label="${ZH ? '账号菜单' : 'Account menu'}" aria-haspopup="menu"><img src="assets/v4/ava/mascot-${a}.webp" alt="" width="32" height="32"><i aria-hidden="true"></i></button>`;
        if (acctPrev !== null && bal > acctPrev) { const g = document.createElement('span'); g.className = 'gain'; g.textContent = `+${fmtN(bal - acctPrev)}`; $('#balBtn').append(g); $('#balBtn').classList.add('spin'); hud(`+${fmtN(bal - acctPrev)} CREDITS`, 'coin'); }
        acctPrev = bal;
        $('#balBtn').onclick = () => cloud.topUp();
        $('#avaBtn').onclick = e => {
          e.stopPropagation(); if (document.getElementById('acctMenu')) { closeMenu(); return; }
          const m = document.createElement('div'); m.className = 'acct-menu'; m.id = 'acctMenu'; m.setAttribute('role', 'menu');
          // p12 "Account menu": who, the wallet with Top up, then the account's places and settings
          const mi = {
            clock: '<svg viewBox="0 0 24 24" aria-hidden="true"><circle cx="12" cy="12" r="8"/><path d="M12 8v4l3 2"/></svg>',
            grid: '<svg viewBox="0 0 24 24" aria-hidden="true"><rect x="4" y="5" width="6" height="6" rx="1"/><rect x="14" y="5" width="6" height="6" rx="1"/><rect x="4" y="15" width="6" height="6" rx="1"/><rect x="14" y="15" width="6" height="6" rx="1"/></svg>',
            lib: '<svg viewBox="0 0 24 24" aria-hidden="true"><path d="M5 4v16M10 4v16M15 5l4 15"/></svg>',
            user: '<svg viewBox="0 0 24 24" aria-hidden="true"><circle cx="12" cy="9" r="3.5"/><path d="M5 20a7 7 0 0 1 14 0"/></svg>',
            globe: '<svg viewBox="0 0 24 24" aria-hidden="true"><circle cx="12" cy="12" r="8"/><path d="M4 12h16M12 4c2.5 2.5 2.5 13.5 0 16M12 4c-2.5 2.5-2.5 13.5 0 16"/></svg>',
            key: '<svg viewBox="0 0 24 24" aria-hidden="true"><circle cx="8" cy="14" r="4"/><path d="M11 11l8-8M16 6l3 3"/></svg>',
            out: '<svg viewBox="0 0 24 24" aria-hidden="true"><path d="M14 4h4a2 2 0 0 1 2 2v12a2 2 0 0 1-2 2h-4M10 16l-4-4 4-4M6 12h10"/></svg>',
          };
          const T2 = (en, zh) => (ZH ? zh : en);
          m.innerHTML = `<div class="who"><span class="ava-btn" style="--ava-bg:${AVA_BG[a]}"><img src="assets/v4/ava/mascot-${a}.webp" alt=""></span><div><b data-noi18n>${esc(acctName(u))}</b><span>${T2('Signed in with email', '已用邮箱登录')}</span></div></div>
            <div class="am-wallet"><div><b>${fmtN(bal)}</b><span>credits</span></div><button class="btn btn-sm" data-buy>${T2('Top up', '充值')}</button></div>
            <button class="am-it" data-led role="menuitem">${mi.clock}${T2('Credit history', 'credits 记录')}</button>
            <a class="am-it" href="#/mine" role="menuitem">${mi.grid}${T2('My games', '我的游戏')}</a>
            <a class="am-it" href="#/library" role="menuitem">${mi.lib}${T2('Library', '游戏库')}</a>
            <button class="am-it" data-name role="menuitem">${mi.user}${T2('Display name', '显示名')}</button>
            <button class="am-it" data-tok role="menuitem">${mi.key}${T2('Access tokens', '访问令牌')}</button>
            <hr><button class="am-it" data-out role="menuitem">${mi.out}${T2('Sign out', '退出登录')}</button>`;
          document.body.append(m);
          m.querySelector('[data-buy]').onclick = () => { closeMenu(); cloud.topUp(); };
          m.querySelector('[data-led]').onclick = () => { closeMenu(); cloud.ledger(); };
          m.querySelector('[data-name]').onclick = () => { closeMenu(); cloud.name(); };
          m.querySelector('[data-out]').onclick = () => { closeMenu(); cloud.signOut(); };
          m.querySelector('[data-tok]').onclick = () => { closeMenu(); cloud.tokens(); };
          m.querySelectorAll('a').forEach(x => { x.onclick = closeMenu; });
          m.querySelector('.am-it')?.focus({ preventScroll: true });
          m.addEventListener('keydown', ev => {   // arrow keys move through the menu
            if (ev.key !== 'ArrowDown' && ev.key !== 'ArrowUp') return;
            ev.preventDefault(); const it = [...m.querySelectorAll('.am-it, [data-buy]')], i = it.indexOf(document.activeElement);
            it[(i + (ev.key === 'ArrowDown' ? 1 : -1) + it.length) % it.length].focus();
          });
        };
      };
      addEventListener('click', e => { if (!e.target.closest('#acctMenu, #avaBtn')) closeMenu(); });
      addEventListener('keydown', e => { if (e.key === 'Escape') closeMenu(); });
      addEventListener('hashchange', closeMenu);
      cloud.ready.then(() => draw(cloud.user)); cloud.on(draw);
    });
  }
  // a project's genre (free text from its plan) to its crew colour (DESIGN.md v6), for the sidebar thumbnail
  const crewHex = g => ([[/city|taxi|driv|出租|城市|驾驶/i, '#ffc43d'], [/rac|kart|drift|赛车/i, '#ff3d57'], [/shoot|blast|arena|射击/i, '#8ea4be'], [/platform|jump|hop|平台|跳/i, '#7bd23c'], [/puzzl|match|block|解谜|消除/i, '#3da5ff'], [/rhythm|music|beat|节奏|音乐/i, '#f052c8']].find(([r]) => r.test(g)) || [])[1] || '';
  // type glow (design review P1): placeholders take their crew colour from the genre (or the title), else a neutral grey
  const projGenre = p => String(p?.plan || '').match(/^Genre: (.*)$/m)?.[1] || p?.genre || '';
  const glowC = (...hints) => hints.map(h => crewHex(String(h || ''))).find(Boolean) || '#707078';
  // sidebar: recent games (the studio's projects, or recently played) and this week's issue
  async function renderSide() {
    const box = document.getElementById('sideRecent'); if (!box) return;
    let items = [], label = '';
    if (CREATE_API) {
      const cloud = await loadCloud().catch(() => null); try { await cloud?.ready; } catch {}
      const local = await readProjects(), seen = new Set(local.map(p => p.id));
      let remote = [];
      if (cloud?.user) { try { remote = ((await cloud.getJSON('/api/projects')).projects || []).filter(p => !seen.has(p.id)); } catch {} }
      let jobs = {}; try { jobs = JSON.parse(localStorage.getItem('pb-jobs') || '{}'); } catch {}
      items = [...local, ...remote].filter(p => p.title || p.versions?.length || p.versions > 0 || jobs[p.id]).sort((a, b) => b.updated - a.updated).slice(0, 8)
        .map(p => ({ href: `#/create/studio/${p.id}`, t: p.title || (ZH ? '未命名游戏' : 'Untitled game'), h: hueOf(p.id), c: glowC(projGenre(p), p.title), at: p.updated, run: !!(jobs[p.id] && Date.now() - jobs[p.id].at < 20 * 60_000) }));
      label = ZH ? '最近的游戏' : 'Recent';
    }
    else { items = recentGames().slice(0, 8).map(d => ({ href: gLink(d), t: d.title, h: hashHue(d.title + d.url), c: glowC([].concat(d.genres || d.genre || []).join(' '), d.title) })); label = ZH ? '最近玩过' : 'Recently played'; }
    // games that share a name get "when" after it, so five "Orb Catcher" rows can be told apart
    const twins = {}; items.forEach(x => { twins[x.t] = (twins[x.t] || 0) + 1; });
    box.innerHTML = `<div class="sr-k"><span>${label}</span></div>` + (items.length
      ? items.map(x => `<a href="${x.href}" style="--h:${x.h}${x.c ? `;--c:${x.c}` : ''}" class="${x.run ? 'run' : ''}" data-noi18n><i aria-hidden="true"${x.c ? ' class="cr"' : ''}></i><span class="sr-n">${esc(x.t)}</span>${x.run ? `<em title="${ZH ? '正在制作' : 'Being made'}">${ZH ? '制作中' : 'making'}</em>` : twins[x.t] > 1 && x.at ? `<small class="sr-t">${ago(x.at).replace(/ ago$/, '')}</small>` : ''}</a>`).join('')
      : `<div class="sr-quiet">${CREATE_API ? (ZH ? '你做的游戏会住在这里。<br>先做第一款 ↑' : 'Your games live here.<br>Make your first one ↑') : (ZH ? '玩过的游戏会出现在这里' : 'Games you play show up here')}</div>`);
    const pr = document.getElementById('sidePromo'), issue = WEEKS[0];
    if (pr && issue) {
      const pics = issue.games.map(g => g.d).filter(d => d.cover).slice(0, 3);
      pr.href = '#/weeks'; pr.hidden = false;
      pr.innerHTML = `<span class="k">${ZH ? '社区精选' : 'Community picks'}</span><b>${ZH ? '值得一玩的 AI 游戏' : 'AI games worth playing'}</b><span class="pics">${pics.map(d => `<img src="${esc(d.cover)}" alt="" loading="lazy" referrerpolicy="no-referrer" onerror="this.remove()">`).join('')}</span><span class="go">${ZH ? '阅读本期' : 'Read the issue'}</span>`;
    }
  }
  renderSide(); addEventListener('hashchange', () => setTimeout(renderSide, 50));
  let sideT = 0; addEventListener('gamie:projects', () => { clearTimeout(sideT); sideT = setTimeout(renderSide, 300); });
  // ---------- footer (2026-12-03): a one-row community strip, link columns, one line of small print ----------
  // Discord shows only once there is a real invite link (leave '' until the owner gives one).
  const DISCORD_URL = '';
  (() => {
    document.querySelectorAll('[data-discord]').forEach(a => { if (DISCORD_URL) { a.href = DISCORD_URL; a.hidden = false; } });
  })();
  // the sidebar's More menu: community picks, guides, developers, submit, language, about
  (() => {
    const btn = document.getElementById('sideMore'), pop = document.getElementById('sidePop'); if (!btn || !pop) return;
    const set = on => { pop.classList.toggle('open', on); btn.setAttribute('aria-expanded', on); };
    btn.addEventListener('click', e => { e.stopPropagation(); set(!pop.classList.contains('open')); });
    document.addEventListener('click', e => { if (!e.target.closest('.side-more')) set(false); });
    document.addEventListener('keydown', e => { if (e.key === 'Escape') set(false); });
    addEventListener('hashchange', () => set(false));
  })();
  // sidebar rail: the toggle in the sidebar header collapses it to icons; the choice is remembered in this browser
  (() => {
    const KEY = 'pb-side-mini', btn = document.getElementById('sideToggle');
    const set = on => { document.body.classList.toggle('side-mini', on); if (btn) { btn.setAttribute('aria-pressed', on); btn.setAttribute('aria-label', on ? (ZH ? '展开侧栏' : 'Expand sidebar') : (ZH ? '收起侧栏' : 'Collapse sidebar')); } };
    try { set(localStorage.getItem(KEY) === '1'); } catch { set(false); }
    btn?.addEventListener('click', () => { const on = !document.body.classList.contains('side-mini'); set(on); try { localStorage.setItem(KEY, on ? '1' : '0'); } catch {} dispatchEvent(new Event('resize')); });
    // a two-line tip for the collapsed rail (name + what it is for), like a game menu
    const TIPS = { learn: ['Tutorials and breakdowns', '教程和拆解'], templates: ['Open recipes to start from', '可以直接拿来改的开源配方'], toolkit: ['Game feel, asset makers, MCP', '手感组件、素材工具、MCP'], more: ['Picks, guides, developers', '精选、指南、开发者'], new: ['Describe it, we build it', '说出点子，我们来做'], home: ['Make a game, see what is new', '做游戏、看新鲜'], play: ['AI games worth playing', '值得玩的 AI 游戏'], mine: ['Games you made', '你做过的游戏'], library: ['Saved and recently played', '收藏和最近玩过'], weeks: ['The best of the week', '这周最好玩的'], creators: ['People making games', '做游戏的人'], search: ['Games, creators, genres', '找游戏、创作者、类型'], lang: ['English / 中文', '中文 / English'], submit: ['Add a game you love', '推荐一款你喜欢的游戏'] };
    document.querySelectorAll('[data-ic]').forEach(a => {
      const d = TIPS[a.dataset.ic]; if (!d || a.querySelector('.side-tip')) return;
      const t = a.querySelector('span')?.textContent.trim() || a.getAttribute('aria-label') || '';
      const tip = document.createElement('em'); tip.className = 'side-tip'; tip.setAttribute('aria-hidden', 'true');
      tip.innerHTML = `<b></b><i></i>`; tip.firstChild.textContent = t; tip.lastChild.textContent = ZH ? d[1] : d[0];
      a.append(tip); a.removeAttribute('title');
    });
  })();

  // the bar turns see-through while it sits over a painted scene
  const navEl = document.getElementById('nav');
  function syncNavOver() {
    const sc = document.getElementById('v4Scene');
    if (navEl) navEl.classList.toggle('over', !!sc && document.body.classList.contains('on-scene') && scrollY < sc.offsetHeight - 90);
  }
  addEventListener('scroll', syncNavOver, { passive: true });
  renderAcct();

  function createPage(open) {
    app.innerHTML = `<section class="cr-wrap"><div id="crRoot"><div class="empty is-loading"><b>Loading the studio…</b>It takes a moment the first time.<span class="px3" aria-hidden="true"><i></i><i></i><i></i></span></div></div></section>`;
    Promise.all([loadLib('create.js', CREATE_V, 'PB_CREATE'), loadCloud()]).then(([lib, cloud]) => {
      const box = $('#crRoot'); if (!box?.isConnected) return;
      if (!lib) { box.innerHTML = '<div class="empty"><b>Could not load the studio</b>Check your connection and reload the page.</div>'; I18N?.apply(box); return; }
      lib.mount(box, { api: CREATE_API, cloud, open: open || null, esc, toast, track, copy: txt => copy(txt), share: FUN.share, shareLink: FUN.link, canShare: FUN.canNative, funnel: e => FUN.ev(e), apply: I18N ? r => I18N.apply(r) : null, tr: t => (I18N ? I18N.tr(t) : t), zh: ZH,
        recipes: games.filter(g => !g.parent).map(g => ({ id: g.id, title: g.title, src: g.src, cover: g.cover || '', genre: g.genres?.[0] || '' })), genres: STARTER_GENRES, crew: crewSvg });
    });
  }

  // ---------- moderation (#/create/admin): the report queue, for moderators only (admin.js, loaded on demand) ----------
  const ADMIN_V = 7;
  // ---------- reports, claims, removed notices, appeals (report.js, loaded on demand; worker/src/reports.ts) ----------
  const REPORT_V = 1;
  const loadReport = () => loadLib('report.js', REPORT_V, 'PB_REPORT');
  const reportHost = cloud => ({ cloud, esc, toast, zh: ZH, apply: I18N ? r => I18N.apply(r) : null });
  function adminPage() {
    app.innerHTML = `<section class="page-head dots"><div class="wrap"><div class="empty is-loading"><b>Loading…</b><span class="px3" aria-hidden="true"><i></i><i></i><i></i></span></div></div></section>`;
    Promise.all([loadLib('admin.js', ADMIN_V, 'PB_ADMIN'), loadCloud()]).then(([lib, cloud]) => {
      if (!app.isConnected) return;
      if (!lib || !cloud) { app.innerHTML = '<section class="wrap"><div class="empty"><b>Could not load this page</b>Check your connection and reload the page.</div></section>'; I18N?.apply(app); return; }
      lib.mount(app, { cloud, esc, toast, zh: ZH, apply: I18N ? r => I18N.apply(r) : null });
    });
  }

  // ---------- made on Gamie: games people published from the studio (served sandboxed by the Worker) ----------
  const hueOf = s => [...String(s)].reduce((h, c) => (h * 31 + c.charCodeAt(0)) % 360, 7);
  const madeCard = g => `<a class="made-card rv" href="#/m/${esc(g.id)}" style="--c:${glowC(g.genre, g.title)}"><div class="made-poster ${g.coverUrl ? 'has-cover' : 'glow'}"${g.clipUrl && canHover ? ` data-clip="${esc(g.clipUrl)}"` : ''}>${g.coverUrl ? `<img src="${esc(g.coverUrl)}" alt="" loading="lazy">` : `<b data-noi18n>${esc(g.title)}</b>`}<span class="chip">Made on Gamie</span><span class="made-plays">${playIco}${g.plays}</span><span class="playbtn" aria-hidden="true">${playIco}</span></div><div class="made-meta"><h3 data-noi18n>${esc(g.title)}</h3><span class="gby">${g.author ? `${crAva(g.author)}<span data-noi18n>${esc(g.author)}</span>` : ''}<span class="gsub">♥ ${g.likes}</span></span></div></a>`;
  async function fillMade(el, path, title, sub, empty) {
    if (!el || !CREATE_API) return;
    try {
      const cloud = await loadCloud(); if (!cloud) return;
      if (path === '/api/me/games') { await cloud.ready; if (!cloud.user) return; }
      const list = (await cloud.getJSON(path)).games || [];
      if (!el.isConnected || (!list.length && !empty)) return;
      el.hidden = false;
      // Play shows them as a row of home cards (stage 3); other pages keep the wall
      if (el.dataset.rail != null) { el.innerHTML = `<div class="hb-sh"><h2>${esc(el.dataset.title || title)}</h2></div><div class="pl-rail">${list.map(g => hbCard({ href: `#/m/${esc(g.id)}`, img: g.coverUrl || '', poster: `<span class="hc-proj glow" style="--c:${glowC(g.genre, g.title)}"><b>${esc((g.title || '?')[0].toUpperCase())}</b></span>`, title: g.title, tag: ZH ? '玩家' : 'PLAYER', label: ZH ? '作者' : 'BY', text: g.author || '', go: ZH ? '开始' : 'PLAY' })).join('')}</div>`; if (I18N) I18N.apply(el); return; }
      el.innerHTML = `<div class="sec-head"><div><h2>${title}</h2>${sub ? `<p>${sub}</p>` : ''}</div><a class="link" href="#/create/studio">Make one</a></div>${list.length ? `<div class="made-wall">${list.map(madeCard).join('')}</div>` : `<div class="empty"><b>Nothing published yet</b>Publish a game from the studio and it shows up here.</div>`}`;
      hydrate(el);
    } catch {}
  }
  async function madePage(gid) {
    app.innerHTML = `<section class="page-head dots"><div class="wrap"><div class="empty is-loading"><b>Loading the game…</b><span class="px3" aria-hidden="true"><i></i><i></i><i></i></span></div></div></section>`;
    const cloud = await loadCloud();
    let g;
    try { g = (await cloud.getJSON(`/api/games/${encodeURIComponent(gid)}`)).game; } catch (e) {
      // 410: a moderator took it down; say why (and let its owner appeal) instead of a plain "not found"
      const lib = e.status === 410 && e.data?.removed ? await loadReport() : null;
      if (!app.isConnected) return;
      if (lib) { lib.removed(app, reportHost(cloud), gid, e.data.removed); I18N?.apply(app); } else notFound();
      return;
    }
    document.title = `${g.title} — Gamie`;
    // big game on the left, everything about it on the right (like the big game platforms); the game never reloads on Like
    const heart = '<svg viewBox="0 0 24 24" aria-hidden="true"><path d="M12 20s-7-4.4-7-10a4 4 0 0 1 7-2.6A4 4 0 0 1 19 10c0 5.6-7 10-7 10z"/></svg>';
    const draw = () => {
      app.innerHTML = `
        <section class="made-page"><div class="wrap">
          <div class="crumbs"><a href="#/play">Play</a><span>/</span><span>Made on Gamie</span></div>
          <div class="mp-grid">
            <div class="mp-stage">
              <div class="made-frame"><iframe src="${esc(g.playUrl)}" title="${esc(g.title)}" sandbox="allow-scripts allow-pointer-lock" allow="autoplay; gamepad; fullscreen; accelerometer" loading="eager"></iframe></div>
            </div>
            <aside class="mp-side">
              <span class="tag"><span class="dot"></span>Made on Gamie</span>
              <h1 data-noi18n>${esc(g.title)}</h1>
              <div class="mp-by">${g.author ? crAva(g.author) : ''}<span data-noi18n>${esc(g.author || '')}</span></div>
              ${g.remixOfGame ? `<p class="mp-remixof">Remix of <a href="#/m/${esc(g.remixOfGame.id)}" data-noi18n>${esc(g.remixOfGame.title)}</a></p>` : ''}
              ${g.description ? `<p class="made-desc" data-noi18n>${esc(g.description)}</p>` : ''}
              <div class="mp-stats"><div><b>${g.plays}</b><span>plays</span></div><div><b id="mdLikes">${g.likes}</b><span>likes</span></div><div><b>${g.remixes}</b><span>remixes</span></div></div>
              <div class="mp-main">
                ${g.mine ? `<a class="btn btn-accent" href="#/create/studio">Edit in the studio</a>` : `<button class="btn btn-accent" id="mdRemix">Remix in the studio</button>`}
                <button class="btn mp-like ${g.liked ? 'on' : ''}" id="mdLike" aria-pressed="${g.liked}">${heart}<span>${g.liked ? 'Liked' : 'Like'}</span></button>
              </div>
              <div class="mp-acts">
                <button class="btn btn-sm mp-share" id="mdShare">${shareIco}<span>${FUN.canNative() ? 'Share' : 'Copy link'}</span></button>
                <button class="btn btn-sm" id="mdX">Post on X</button>
                <a class="btn btn-sm" href="${esc(g.playUrl)}" target="_blank" rel="noopener">Full screen ↗</a>
                ${g.mine ? '' : `<button class="link" id="mdReport">Report</button>`}
              </div>
              <section class="made-board" id="mdBoard" hidden></section>
              <section class="made-board mp-credits" id="mdCredits" hidden></section>
              <a class="mp-cta" href="#/" id="mdMake"><b>Make your own game</b><span>Describe it in a sentence. The AI plans it with you and builds it.</span></a>
              <p class="made-fine">Made with Gamie Create and published by its creator. Games run in a locked-down sandbox and can't see your account.</p>
            </aside>
          </div>
          <section class="section tight" id="madeRail" hidden></section>
        </div></section>`;
      I18N?.apply(app);
      $('#mdLike').addEventListener('click', async () => {
        if (!cloud.user && !(await cloud.signIn(ZH ? '登录后可以点赞。' : 'Sign in to like games.'))) return;
        try {
          const j = await cloud.getJSON(`/api/games/${gid}/like`, { method: 'POST' }); g.liked = j.liked; g.likes = j.likes;
          const b = $('#mdLike'); b.classList.toggle('on', g.liked); b.setAttribute('aria-pressed', g.liked);
          $('span', b).textContent = I18N ? I18N.tr(g.liked ? 'Liked' : 'Like') : (g.liked ? 'Liked' : 'Like');
          $('#mdLikes').textContent = g.likes;
        } catch (e) { toast(e.message); }
      });
      $('#mdRemix')?.addEventListener('click', async () => {
        FUN.ev('remix', gid);
        if (!cloud.user && !(await cloud.signIn(ZH ? '登录后可以改编这款游戏，改编免费。' : 'Sign in to remix this game. Remixing is free.'))) return;
        try { const j = await cloud.getJSON(`/api/games/${gid}/remix`, { method: 'POST' }); location.hash = `#/create/studio/${j.projectId}`; } catch (e) { toast(e.message); }
      });
      // the link people get is the share page (worker /s/<id>): its own preview card, then this page (funnel.ts)
      $('#mdShare').addEventListener('click', () => FUN.share(g));
      $('#mdX').addEventListener('click', () => FUN.share(g, 'x'));
      // Make your own: Home is the one place to start a game (DESIGN.md §1)
      $('#mdMake').addEventListener('click', e => { e.preventDefault(); FUN.ev('make', gid); newGame(); });
      // Report: reasons, an optional note, and a rights holder's claim (report.js, loaded on demand)
      $('#mdReport')?.addEventListener('click', async () => { const lib = await loadReport(); if (lib) lib.open(reportHost(cloud), gid); else toast(ZH ? '加载失败，刷新页面再试。' : 'Could not load. Reload the page and try again.'); });
      fillMade($('#madeRail'), '/api/games?sort=new&limit=12', 'More made on Gamie', 'New games people made with the AI studio and published.');
    };
    draw();
    // this page's own frame and panels: after moving on to another game page, late replies and that game's messages never
    // reach this one (audit 2026-12-09 M1: game B could overwrite game A's save and score)
    const frame = $('.made-frame iframe'), boardEl = $('#mdBoard'), credEl = $('#mdCredits');
    cloud.req(`/api/games/${gid}/play`, { method: 'POST' }).catch(() => {});
    // Credits (worker drafts.ts, R0): the Gamie kit packs this version really used, from the engine's evidence at its check
    cloud.getJSON(`/api/games/${gid}/credits`).then(j => {
      const el = credEl; if (!el?.isConnected || !j?.credits?.length) return;
      el.hidden = false;
      el.innerHTML = `<h2>${ZH ? '素材署名' : 'Credits'}</h2><ul class="mpc-list">${j.credits.map(c => `<li><b data-noi18n>${esc(c.title.replace(/-/g, ' '))}</b><span class="muted small" data-noi18n>${esc(c.author)} · ${esc(c.license)}${/^https:\/\//.test(c.url || '') ? ` · <a href="${esc(c.url)}" target="_blank" rel="noopener">${ZH ? '来源' : 'source'}</a>` : ''}</span></li>`).join('')}</ul><p class="muted small">${ZH ? '来自 Gamie 素材库的免费模型。' : 'Free models from the Gamie kit.'}</p>`;
    }).catch(() => {});
    // pause / resume (game.platform, engine v1.2): the game pauses when it scrolls mostly out of view and resumes when it's back
    { const fr = $('.made-frame'); let out = false;
      if (fr) { const io2 = new IntersectionObserver(es => {
        if (!fr.isConnected) return io2.disconnect();
        const now = !es[es.length - 1].isIntersecting; if (now === out) return; out = now;
        try { $('iframe', fr)?.contentWindow?.postMessage({ __pbHost: out ? 'pause' : 'resume', v: 1 }, '*'); } catch {}
      }, { threshold: 0.25 }); io2.observe(fr); } }
    // funnel: the page was opened, and 30 s of play = 30 s with the page in front and the game at least half on screen
    FUN.ev('view', gid);
    { const fr = $('.made-frame'); let ms = 0, seen = true;
      const io = new IntersectionObserver(es => { seen = es[es.length - 1].isIntersecting; }, { threshold: 0.5 }); if (fr) io.observe(fr);
      const tick = setInterval(() => {
        if (!fr?.isConnected) { clearInterval(tick); io.disconnect(); return; }
        if (seen && document.visibilityState === 'visible') ms += 1000;
        if (ms >= 30000) { FUN.ev('play30', gid); clearInterval(tick); io.disconnect(); }
      }, 1000); }

    // Leaderboard: the game reports scores with window.playbook.gameOver(score) (the SDK is added when it is served).
    // Signed-in players' scores are saved (best per player); others are asked to sign in. Shown once there is a score.
    let board = { scores: [], you: null }, pending = null, lastAt = 0;
    const drawBoard = note => {
      const el = boardEl; if (!el?.isConnected) return;
      if (!board.scores.length && !note) { el.hidden = true; return; }
      el.hidden = false;
      el.innerHTML = `<div class="mb-head"><h2>Leaderboard</h2>${board.you ? `<span class="muted small">${ZH ? `你的最好成绩 <b>${board.you.best}</b> · 第 ${board.you.rank} 名` : `Your best <b>${board.you.best}</b> · #${board.you.rank}`}</span>` : ''}</div>
        ${note || ''}
        ${board.scores.length ? `<ol class="mb-list">${board.scores.map(r => `<li class="${r.you ? 'you' : ''}"><span class="mb-rank">${r.rank}</span><span class="mb-name" data-noi18n>${r.you ? (ZH ? '你' : 'You') : esc(r.name)}</span><span class="mb-score">${r.score}</span></li>`).join('')}</ol>` : ''}`;
      I18N?.apply(el);
      $('#mbSave', el)?.addEventListener('click', async () => { if (await cloud.signIn(ZH ? '登录后，你的分数会进入排行榜。' : 'Sign in to put your score on the leaderboard.')) send(pending); });
    };
    const loadBoard = async () => { try { board = await cloud.getJSON(`/api/games/${gid}/scores`); drawBoard(); } catch {} };
    const send = async score => {
      if (score == null) return;
      if (!cloud.user) { pending = score; return drawBoard(`<div class="mb-note"><span>${ZH ? `你得了 <b>${score}</b> 分。` : `You scored <b>${score}</b>.`}</span><button class="btn btn-accent" id="mbSave">${ZH ? '登录并保存分数' : 'Sign in to save it'}</button></div>`); }
      pending = null;
      try {
        const j = await cloud.getJSON(`/api/games/${gid}/scores`, { method: 'POST', body: { score } });
        board = { scores: j.scores, you: { best: j.best, rank: j.rank } };
        drawBoard(j.improved ? `<div class="mb-note good"><span>${ZH ? `新纪录：<b>${j.best}</b>，第 ${j.rank} 名` : `New best: <b>${j.best}</b>, #${j.rank}`}</span></div>` : '');
      } catch (e) { toast(e.message); }
    };
    // Cloud saves: window.playbook.save(data) / load(). Signed in: kept in the account; signed out: in this browser
    // (a browser save is moved to the account the first time a signed-in player loads with no cloud save yet).
    const LKEY = `pb-save-${gid}`;
    const local = { get: () => { try { return localStorage.getItem(LKEY); } catch { return null; } }, set: v => { try { localStorage.setItem(LKEY, v); } catch {} } };
    const onSave = async (d, f) => {
      if (d.__pbGame === 'save' && typeof d.data === 'string' && d.data.length <= 16384) {
        local.set(d.data);
        if (cloud.user) cloud.req(`/api/games/${gid}/save`, { method: 'PUT', body: { data: d.data } }).catch(() => {});
      } else if (d.__pbGame === 'load' && typeof d.id === 'string') {
        let data = null;
        if (cloud.user) {
          try { data = (await cloud.getJSON(`/api/games/${gid}/save`)).data; } catch {}
          if (data == null && local.get()) { data = local.get(); cloud.req(`/api/games/${gid}/save`, { method: 'PUT', body: { data } }).catch(() => {}); }
        } else data = local.get();
        try { f.contentWindow.postMessage({ __pbReply: d.id, data }, '*'); } catch {}
      }
    };
    // game.platform (engine v1.2, PLATFORM-SDK.md): an achievement is kept per player in this browser for now and shown
    // once as a toast; share opens the share sheet with this game's link, only right after the player clicked or pressed
    // a key (the click inside the game counts) and at most every 3 s (audit 2026-12-09 L18: a game could rewrite the
    // clipboard every 3 s on its own)
    const AKEY = `pb-ach-${gid}`;
    let shareAt = 0;
    const onPlatform = d => {
      if (d.__pbGame === 'achievement') {
        if (typeof d.id !== 'string' || !/^[a-z0-9][a-z0-9-]{0,39}$/.test(d.id)) return;
        let got = []; try { got = JSON.parse(localStorage.getItem(AKEY) || '[]'); } catch {}
        if (!Array.isArray(got) || got.includes(d.id) || got.length >= 100) return;
        got.push(d.id); try { localStorage.setItem(AKEY, JSON.stringify(got)); } catch {}
        toast(ZH ? `解锁成就：${d.id.replace(/-/g, ' ')}` : `Achievement unlocked: ${d.id.replace(/-/g, ' ')}`);
      } else if (Date.now() - shareAt > 3000 && (!navigator.userActivation || navigator.userActivation.isActive)) { shareAt = Date.now(); FUN.share(g); }
    };
    const onScore = e => {
      if (!boardEl?.isConnected || !frame?.isConnected) return removeEventListener('message', onScore);
      const f = frame;
      const d = e.data;
      if (f && e.source === f.contentWindow && d && (d.__pbGame === 'achievement' || d.__pbGame === 'share')) return onPlatform(d);
      if (f && e.source === f.contentWindow && d && (d.__pbGame === 'save' || d.__pbGame === 'load')) return onSave(d, f);
      if (!f || e.source !== f.contentWindow || !d || (d.__pbGame !== 'gameOver' && d.__pbGame !== 'score') || typeof d.score !== 'number') return;
      if (Date.now() - lastAt < 1500) return;   // a game that reports every frame doesn't flood the server
      lastAt = Date.now(); send(d.score);
    };
    addEventListener('message', onScore);
    cloud.ready.then(loadBoard);
  }

  // ---------- studio: free asset makers that run in the browser (studio.js, loaded on demand) ----------
  // AI generation (prepaid credits) comes later; these tools stay free and need no account or server.
  const STUDIO_V = 6;
  let studioLib = null;
  const loadStudio = () => studioLib || (studioLib = new Promise(res => {
    const sc = document.createElement('script'); sc.src = `studio.js?v=${STUDIO_V}`;
    sc.onload = () => res(window.PB_STUDIO || null); sc.onerror = () => { studioLib = null; res(null); };
    document.head.append(sc);
  }));
  const STUDIO_TOOLS = [
    ['sfx', 'Sound effects', 'Coins, jumps, lasers, explosions. Shape one, then download a WAV or copy the code into your game.'],
    ['sprites', 'Pixel sprites', 'Characters, ships and items with an idle animation, as a PNG sprite sheet your engine can load.'],
    ['music', 'Music loops', 'Short chiptune loops in the mood you pick, made to loop under your game.'],
  ];
  function studioPage(tool) {
    const t = STUDIO_TOOLS.find(x => x[0] === tool) || STUDIO_TOOLS[0];
    const steps = [
      ['Make it here', 'Pick a preset or a shape, tweak it until it feels right, and download it.'],
      ['Drop it in your project', 'WAV files and PNG sprite sheets load in Phaser, three.js, Godot or a plain canvas. The copy buttons give you working code.'],
      ['Let your agent wire it up', 'Ask your coding agent to use the files, and add game feel with the Gamie MCP.'],
      ['Share the game', 'Made something good? Submit it. The best ones go into the community picks, credited to you.'],
    ];
    app.innerHTML = `
      <section class="page-head dots st-head"><div class="wrap">
        <span class="tag"><span class="dot"></span>Gamie Studio · free · runs in your browser</span>
        <h1>Make <em>game-ready</em> assets</h1>
        <p>Sound effects, pixel sprites and music loops you can drop straight into your game. Everything is made on your device: no account, no upload, no cost, and what you make is yours to use however you like.</p>
        <div class="st-tabs" role="tablist" aria-label="Studio tools">${STUDIO_TOOLS.map(([k, n, d]) => `<a class="st-tab ${k === t[0] ? 'on' : ''}" href="#/studio/${k}" role="tab" aria-selected="${k === t[0]}"><b>${n}</b><span>${d}</span></a>`).join('')}</div>
      </div></section>
      <div class="wrap">
        <section class="st-tool" id="stTool" aria-live="polite"><div class="empty is-loading"><b>Loading the studio…</b>It takes a moment the first time.<span class="px3" aria-hidden="true"><i></i><i></i><i></i></span></div></section>
        <section class="st-pack" id="stPack"></section>
        <section class="section tight">
          <div class="sec-head"><div><h2>Use it in your game</h2></div><a class="link" href="#/create">All creation tools</a></div>
          <ol class="st-gets">${steps.map(([h, p], i) => `<li class="rv"><span class="wkp-n">${String(i + 1).padStart(2, '0')}</span><h3>${h}</h3><p>${p}</p></li>`).join('')}</ol>
        </section>
        <section class="section tight"><div class="st-next rv">
          <span class="tag"><span class="dot"></span>Coming next</span>
          <h2>One sentence, a whole character</h2>
          <p>We are building AI generation for game characters: describe one, get it drawn, animated and given matching sounds in one style. These free tools will stay free.</p>
          <a class="link" href="${REPO}" target="_blank" rel="noopener">Follow along on GitHub</a>
        </div></section>
      </div>`;
    track('studio/' + t[0], document.title);
    loadStudio().then(lib => {
      const box = $('#stTool'); if (!box?.isConnected) return;
      if (!lib) { box.innerHTML = '<div class="empty"><b>Could not load the studio</b>Check your connection and reload the page.</div>'; I18N?.apply(box); return; }
      box.innerHTML = '<div id="stRoot"></div>';
      const host = { esc, toast, track, copy: txt => copy(txt), apply: I18N ? r => I18N.apply(r) : null };
      lib[{ sfx: 'mountSfx', sprites: 'mountSprites', music: 'mountMusic' }[t[0]]]($('#stRoot'), host);
      lib.mountPack?.($('#stPack'), host);
    });
  }

  // Library and My games (stage 3, 2026-12-03; prototype p11-mine). Library: Saved / Recently played, kept in this browser;
  // removing a game can be undone from the toast. My games: every studio project (account + this browser) with a New game tile.
  function undoToast(msg, undo, ms = 5000) {
    clearTimeout(toastT);
    toastEl.innerHTML = `<span>${esc(I18N ? I18N.tr(msg) : msg)}</span><button type="button" class="toast-undo">${ZH ? '撤销' : 'Undo'}</button>`;
    toastEl.classList.add('on', 'act');
    const hide = () => { toastEl.classList.remove('on', 'act'); };
    toastEl.querySelector('.toast-undo').onclick = () => { hide(); undo(); };
    toastT = setTimeout(hide, ms);
  }
  const MADE_KEY = 'gamie:made/';
  const lbMark = '<img src="brand/gamie-mark.svg?v=5" alt="" width="56" height="56">';
  const lbEmpty = (title, text, acts) => `<div class="pl-empty lb-empty">${lbMark}<b>${title}</b><p>${text}</p><div class="pl-empty-go">${acts}</div></div>`;
  // one entry of the library: a community game (by url) or one of ours ("gamie:made/<id>")
  const lbCard = (k, extra) => {
    if (k.startsWith(MADE_KEY)) { const m = MADE.find(x => x.id === k.slice(MADE_KEY.length)); return m && hbCard({ ...hbMade(m), label: extra?.label || 'GAMIE', text: extra?.text || (ZH ? 'Gamie 出品' : 'Made with Gamie'), go: ZH ? '开始' : 'PLAY' }); }
    const d = G_URL.has(k) && DISC.find(x => x.url === k); if (!d) return '';
    return hbCard({ href: gLink(d), img: WEAK_COVER.has(d.title) ? '' : d.cover, poster: pixPoster(d), title: d.title, tag: d.genre ? (I18N ? I18N.tr(d.genre) : d.genre) : 'WEB', label: extra?.label || (ZH ? '作者' : 'BY'), text: extra?.text || d.creator || host(d.url), go: ZH ? '开始' : 'PLAY' });
  };
  let lbTab = 'saved';
  function savedPage() {
    const T = (en, zh) => (ZH ? zh : en);
    if (/^#\/library\/(saved|recent)$/.test(location.hash)) lbTab = location.hash.split('/')[2];
    const items = () => lbTab === 'saved'
      ? [...FAVS].reverse().map(k => [k, lbCard(k)]).filter(x => x[1])
      : RECENT.map(r => [r.u, lbCard(r.u, { label: T('PLAYED', '玩过'), text: ago(r.t) })]).filter(x => x[1]);
    const count = tab => tab === 'saved' ? [...FAVS].filter(k => lbCard(k)).length : RECENT.filter(r => lbCard(r.u)).length;
    app.innerHTML = `
      <div class="lb">
        <header class="lb-head"><div><h1>${T('Library', '游戏库')}</h1><p>${T('Games you saved and games you played.', '你收藏的游戏和玩过的游戏。')}</p></div></header>
        <div class="lb-bar">
          <div class="hb-tabrow" role="tablist" id="lbTabs">${[['saved', T('Saved', '收藏')], ['recent', T('Recently played', '最近玩过')]].map(([k, l]) => `<button type="button" class="hb-tab" role="tab" data-t="${k}" aria-selected="${lbTab === k}">${l}<b class="lb-n" data-n="${k}">${count(k)}</b></button>`).join('')}</div>
          <span class="lb-note">${T('Kept in this browser. No account needed.', '保存在这个浏览器里，不需要账号。')}${lbTab === 'recent' && RECENT.length ? ` <button type="button" class="gx-claim" id="libClear">${T('Clear history', '清除记录')}</button>` : ''}</span>
        </div>
        <div id="lbBody"></div>
      </div>`;
    const draw = () => {
      const list = items(), body = $('#lbBody');
      body.innerHTML = list.length
        ? `<div class="hb-grid pl-grid lb-grid">${list.map(([k, html]) => `<div class="lb-item">${html}${lbTab === 'saved' ? `<button type="button" class="lb-x" data-unsave="${esc(k)}" aria-label="${T('Remove from Library', '从游戏库移除')}" title="${T('Remove from Library', '从游戏库移除')}">${heart}</button>` : ''}</div>`).join('')}</div>`
        : lbTab === 'saved' ? lbEmpty(T('Nothing saved yet', '还没有收藏'), T('Tap ♡ on any game and it lands here.', '在任何游戏上点 ♡，它就会出现在这里。'), `<a class="btn" href="#/play">${T('Browse games', '去找游戏')}</a>`)
        : lbEmpty(T('Nothing played yet', '还没有玩过'), T('Games you play show up here, newest first.', '你玩过的游戏会出现在这里，最新的在前面。'), `<a class="btn" href="#/play">${T('Browse games', '去找游戏')}</a>`);
      $$('[data-n]').forEach(b => { b.textContent = count(b.dataset.n); });
      I18N?.apply(body);
    };
    draw();
    $('#lbTabs').addEventListener('click', e => {
      const b = e.target.closest('[data-t]'); if (!b || b.dataset.t === lbTab) return;
      lbTab = b.dataset.t; history.replaceState(null, '', `#/library/${lbTab}`); curHash = location.hash; savedPage();
    });
    $('#libClear')?.addEventListener('click', () => {
      const keep = RECENT.slice(); RECENT.length = 0; try { localStorage.removeItem(REC_KEY); } catch {}
      savedPage();
      undoToast('History cleared', () => { RECENT.push(...keep); try { localStorage.setItem(REC_KEY, JSON.stringify(RECENT)); } catch {} savedPage(); });
    });
    $('#lbBody').addEventListener('click', e => {
      const x = e.target.closest('[data-unsave]'); if (!x) return;
      e.preventDefault(); e.stopPropagation();
      const k = x.dataset.unsave, before = [...FAVS];
      FAVS.delete(k); saveFavs(); track(`unsave/${k.replace(/^https?:\/\//, '')}`, '', true);
      x.closest('.lb-item').remove();
      if (!$('#lbBody .lb-item')) draw(); else $$('[data-n]').forEach(b => { b.textContent = count(b.dataset.n); });
      undoToast('Removed from Library', () => { FAVS.clear(); before.forEach(v => FAVS.add(v)); saveFavs(); if ($('.lb')) draw(); });
    });
  }

  // My games (#/mine): the studio's projects, newest first. Cloud projects when signed in, plus the ones only in this browser.
  const delLocalProject = id => new Promise(res => {
    try { const r = indexedDB.open('pb-create', 1); r.onerror = () => res(); r.onsuccess = () => { try { const t = r.result.transaction('projects', 'readwrite'); t.objectStore('projects').delete(id); t.oncomplete = t.onerror = () => res(); } catch { res(); } }; } catch { res(); }
  });
  let mgTab = 'all';
  const mgGone = new Set();   // deleted but still undoable: hidden until the toast runs out
  async function myGamesPage() {
    if (!CREATE_API) return savedPage();
    const T = (en, zh) => (ZH ? zh : en);
    app.innerHTML = `
      <div class="mg">
        <header class="mg-head"><div><h1>${T('My games', '我的游戏')}</h1><p>${T('Everything you’ve made. Pick one up where you left off.', '你做过的所有游戏，从上次停下的地方继续。')}</p></div><button type="button" class="pl-go mg-new" data-newgame>${T('New game', '新游戏')}</button></header>
        <div id="mgBody"><div class="mg-loading"><span class="px3" aria-hidden="true"><i></i><i></i><i></i></span>${T('Loading your games…', '正在读取你的游戏…')}</div></div>
      </div>`;
    const cloud = await loadCloud().catch(() => null);
    try { await cloud?.ready; } catch {}
    const local = (await readProjects()).filter(p => !cloud?.user || !p.cloud);
    let remote = [];
    if (cloud?.user) { try { remote = (await cloud.getJSON('/api/projects')).projects || []; } catch {} }
    if (!$('#mgBody')) return;
    const all = [...remote.map(p => ({ id: p.id, title: p.title, updated: p.updated, n: p.versions || 0, gameId: p.game_id || p.gameId || null, g: projGenre(p), remote: true })),
      ...local.map(p => ({ id: p.id, title: p.title, updated: p.updated, n: p.versions?.length || 0, gameId: p.gameId || null, g: projGenre(p), cover: '' }))].sort((a, b) => b.updated - a.updated);
    const live = () => all.filter(p => !mgGone.has(p.id));
    const of = tab => live().filter(p => tab === 'all' || (tab === 'pub' ? p.gameId : !p.gameId));
    const card = p => `<div class="lb-item mg-item" data-id="${esc(p.id)}">${hbCard({ href: `#/create/studio/${esc(p.id)}`, poster: `<span class="hc-proj glow" style="--c:${glowC(p.g, p.title)}"><b>${esc((p.title || '?')[0].toUpperCase())}</b></span>`, title: p.title || T('Untitled game', '未命名游戏'), tag: p.gameId ? T('PUBLISHED', '已发布') : T('DRAFT', '草稿'), label: `V${p.n}`, text: p.updated ? ago(p.updated) : '', go: T('CONTINUE', '继续') })}<button type="button" class="lb-x mg-dots" data-menu aria-label="${T('More actions', '更多操作')}" aria-haspopup="menu" aria-expanded="false"><svg viewBox="0 0 24 24" aria-hidden="true"><circle cx="5" cy="12" r="1.6"/><circle cx="12" cy="12" r="1.6"/><circle cx="19" cy="12" r="1.6"/></svg></button></div>`;
    const draw = () => {
      const body = $('#mgBody'); if (!body) return;
      $('.mg-new').hidden = !live().length;   // one New game button per screen
      if (!live().length) {
        body.innerHTML = lbEmpty(T('No games yet', '还没有游戏'), T('Write one sentence on Home and your first game shows up here.', '在首页写一句话，你的第一款游戏就会出现在这里。'), `<button type="button" class="pl-go mg-new2" data-newgame>${T('New game', '新游戏')}</button><a class="btn" href="#/play">${T('Play some first', '先去玩几款')}</a>`);
        return;
      }
      const list = of(mgTab);
      body.innerHTML = `<div class="lb-bar"><div class="hb-tabrow" role="tablist" id="mgTabs">${[['all', T('All', '全部')], ['draft', T('Drafts', '草稿')], ['pub', T('Published', '已发布')]].map(([k, l]) => `<button type="button" class="hb-tab" role="tab" data-t="${k}" aria-selected="${mgTab === k}">${l}<b class="lb-n">${of(k).length}</b></button>`).join('')}</div>
        <span class="lb-note">${cloud?.user ? T('Saved to your account', '保存在你的账号里') : T('Kept in this browser. Sign in to keep them everywhere.', '保存在这个浏览器里。登录后在哪都能找到。')}</span></div>
        <div class="hb-grid pl-grid lb-grid">${mgTab === 'all' ? `<button type="button" class="mg-slot" data-newgame><span><i>+</i>${T('New game', '新游戏')}</span></button>` : ''}${list.map(card).join('')}</div>
        ${!list.length ? `<p class="lb-note mg-none">${mgTab === 'pub' ? T('Nothing published yet. Publish a game from the studio and it shows up here.', '还没有发布的游戏。在工作室里发布后会出现在这里。') : T('No drafts.', '没有草稿。')}</p>` : ''}`;
    };
    draw();
    const closeMenus = () => $$('.mg-menu').forEach(m => { m.previousElementSibling?.setAttribute('aria-expanded', 'false'); m.remove(); });
    $('#mgBody').addEventListener('click', e => {
      const t = e.target.closest('[data-t]'); if (t && t.closest('#mgTabs')) { mgTab = t.dataset.t; draw(); return; }
      const mb = e.target.closest('[data-menu]');
      if (mb) {
        e.preventDefault(); e.stopPropagation();
        const open = mb.nextElementSibling?.classList.contains('mg-menu'); closeMenus(); if (open) return;
        const p = all.find(x => x.id === mb.closest('.mg-item').dataset.id);
        mb.insertAdjacentHTML('afterend', `<div class="mg-menu" role="menu"><a role="menuitem" href="#/create/studio/${esc(p.id)}">${T('Open in the studio', '在工作室打开')}</a>${p.gameId ? `<a role="menuitem" href="#/m/${esc(p.gameId)}">${T('Open game page', '打开游戏页')}</a>` : ''}<button type="button" role="menuitem" class="bad" data-del>${T('Delete', '删除')}</button></div>`);
        mb.setAttribute('aria-expanded', 'true'); mb.nextElementSibling.querySelector('[role=menuitem]').focus();
        return;
      }
      const del = e.target.closest('[data-del]');
      if (del) {
        e.preventDefault();
        const p = all.find(x => x.id === del.closest('.mg-item').dataset.id); if (!p) return;
        mgGone.add(p.id); closeMenus(); draw();
        let undone = false;
        undoToast(T(`Deleted “${p.title || 'Untitled game'}”`, `已删除“${p.title || '未命名游戏'}”`), () => { undone = true; mgGone.delete(p.id); draw(); });
        setTimeout(async () => {
          if (undone) return;
          try { if (p.remote) await cloud.req(`/api/projects/${p.id}`, { method: 'DELETE' }); await delLocalProject(p.id); track('project/delete', '', true); }
          catch (x) { mgGone.delete(p.id); draw(); toast(x.message || T('Could not delete the game', '没能删除这款游戏')); }
        }, 5200);
        return;
      }
      if (!e.target.closest('.mg-menu')) closeMenus();
    });
    app.querySelector('.mg').addEventListener('keydown', e => { if (e.key === 'Escape' && $('.mg-menu')) { const b = $('.mg-menu').previousElementSibling; closeMenus(); b?.focus(); } });
    document.addEventListener('click', function off(e) { if (!$('.mg')) return document.removeEventListener('click', off); if (!e.target.closest('.mg-item')) closeMenus(); });
  }

  function guidesPage() {
    const T = (en, zh) => (ZH ? zh : en);
    app.innerHTML = `
      <div class="pl ct">
        <header class="pl-head"><div><h1>${T('Guides', '指南')}</h1>
          <p>${T('Short lists of AI-made games worth your time, picked by theme.', '按主题挑的 AI 游戏短名单，每份都值得一玩。')}</p></div></header>
        <div class="wkx">${GUIDES.map(g => `
        <a class="wkx-card rv" href="#/guide/${g.slug}">
          <div class="wkx-art">${g.games.filter(d => d.cover).slice(0, 3).map(d => `<span class="has-cover" style="${calm(d)}"><img src="${esc(d.cover)}" alt="" loading="lazy" referrerpolicy="no-referrer" onerror="this.remove()"></span>`).join('')}</div>
          <div class="wkx-meta"><span class="wkp-n">${g.games.length} games</span><h3>${esc(g.title)}</h3><p>${esc(g.intro)}</p></div>
        </a>`).join('')}</div>
      </div>`;
  }

  function guidePage(slug) {
    const g = GUIDES.find(x => x.slug === slug); if (!g) return notFound();
    const T = (en, zh) => (ZH ? zh : en);
    const genre = d => d.genre ? (I18N ? I18N.tr(d.genre) : d.genre) : '';
    app.innerHTML = `
      <div class="pl ct">
        <div class="gx-crumbs"><a href="#/guides">${T('Guides', '指南')}</a><span>/</span><span data-noi18n>${esc(g.title)}</span></div>
        <header class="pl-head ct-sm"><div><h1 data-noi18n>${esc(g.title)}</h1>
          <p data-noi18n>${esc(g.intro)}</p>
          <span class="ct-meta">${T(`${g.games.length} games`, `${g.games.length} 款游戏`)}</span></div>
          <button type="button" class="btn" data-copy="${esc(`${LIVE}s/guides/${g.slug}/`)}">${icon.link}${T('Copy link', '复制链接')}</button>
        </header>
        <ol class="ct-list">${g.games.map((d, i) => `
          <li class="ct-row">
            <span class="ct-n">${String(i + 1).padStart(2, '0')}</span>
            <a class="ct-shot" href="${gLink(d)}" tabindex="-1" aria-hidden="true">${!WEAK_COVER.has(d.title) && d.cover ? `<img src="${esc(d.cover)}" alt="" loading="lazy" decoding="async" referrerpolicy="no-referrer" onerror="this.remove()">` : ''}${pixPoster(d)}</a>
            <div class="ct-txt">
              <a class="ct-t" href="${gLink(d)}" data-noi18n>${esc(d.title)}</a>
              <span class="ct-by" data-noi18n>${[d.creator, genre(d)].filter(Boolean).map(esc).join(' · ')}</span>
              ${d.note ? `<p data-noi18n>${esc(d.note)}</p>` : ''}
            </div>
            <div class="ct-go"><a class="btn" href="${esc(d.url)}" target="_blank" rel="noopener noreferrer">${T('Play ↗', '去玩 ↗')}</a><a class="link" href="${gLink(d)}">${T('Details', '详情')}</a>${favBtn(d)}</div>
          </li>`).join('')}</ol>
      </div>`;
  }

  function discoverPage(arg = '') {
    const count = DISC.reduce((m, d) => (d.genre && (m[d.genre] = (m[d.genre] || 0) + 1), m), {});
    const genres = Object.entries(count).sort((a, b) => b[1] - a[1]).map(x => x[0]);
    const g0 = genres.includes(arg) ? arg : 'All';
    const q = new URLSearchParams(location.hash.split('?')[1] || '');
    Object.assign(dstate, { genre: g0, here: q.has('here'), touch: q.has('touch'), q: (q.get('q') || '').slice(0, 80), n: Math.min(Math.max(+q.get('n') || DPAGE, DPAGE), 2000) });
    const T = (en, zh) => (ZH ? zh : en);
    // the top: the newest community pick, and two games made with Gamie
    const pk = WEEKS.flatMap(w => w.games).find(p => p.d.cover && !WEAK_COVER.has(p.d.title)) || WEEKS[0]?.games[0], pd = pk?.d;
    const ours = ['moss-hop', 'neon-lanes'].map(id => MADE.find(m => m.id === id)).filter(Boolean);
    const two = ours.length === 2 ? ours : MADE.slice(0, 2);
    const plGenre = g => (I18N ? I18N.tr(g) : g);
    app.innerHTML = `
      <div class="pl">
        <header class="pl-head">
          <div><h1>Play</h1><p>${T('AI-made games you can play in your browser. Picked by people, credited to their makers.', '能在浏览器里直接玩的 AI 游戏。由人挑选，署名归作者。')}</p></div>
          <label class="pl-search"><svg viewBox="0 0 24 24" aria-hidden="true"><circle cx="11" cy="11" r="7"/><path d="M20 20l-3.5-3.5"/></svg><input id="plQ" type="search" value="${esc(dstate.q)}" placeholder="${T('Search games, creators, genres', '搜索游戏、作者、类型')}" aria-label="${T('Search games', '搜索游戏')}" autocomplete="off" spellcheck="false" data-noi18n></label>
        </header>
        ${pd ? `<section class="pl-top pl-hero">
          <a class="pl-big" href="${gLink(pd)}">
            <span class="pl-bg">${!WEAK_COVER.has(pd.title) && pd.cover ? `<img src="${esc(pd.cover)}" alt="" referrerpolicy="no-referrer" onerror="this.style.display='none'">` : pixPoster(pd)}</span>
            <span class="pl-in"><span class="hb-k">${T('Community pick', '社区精选')}</span><b class="pl-t">${esc(pd.title)}</b><span class="pl-why" data-noi18n>${esc(pk.why)}</span>
            <span class="pl-row"><span class="pl-go">▶ ${T('Play', '开始')}</span>${pd.creator ? `<span class="pl-by">${crAva(pd.creator)}<span data-noi18n>${esc(pd.creator)}</span></span>` : ''}</span></span>
          </a>
          <div class="pl-side">${two.map(m => `<a class="pl-sm" href="#/made/${m.id}"><span class="pl-bg"><img src="made/covers/${m.id}-art.webp" alt="" loading="lazy"></span><span class="pl-in"><span class="hb-k">${T('Made with Gamie', 'Gamie 出品')}</span><b class="pl-t">${esc(m.title)}</b><span class="pl-ghost">▶ ${T('Play', '开始')}</span></span></a>`).join('')}</div>
        </section>` : ''}
        <section class="pl-top pl-sec">
          <div class="hb-sh"><h2>${T('Made with Gamie', 'Gamie 出品')}</h2></div>
          <div class="pl-rail">${MADE.map(m => hbCard(hbMade(m))).join('')}</div>
        </section>
        ${CREATE_API ? `<section class="pl-top pl-sec" id="madeRail" data-rail data-title="${T('New from players', '玩家新作')}" hidden></section>` : ''}
        <section class="pl-sec pl-all">
          <div class="hb-sh"><h2>${T('All games', '全部游戏')}</h2><span class="pl-count" id="discCount"></span></div>
          <div class="pl-filters">
            <div class="hb-tabrow" id="dGenres" role="tablist" aria-label="${T('Genre', '类型')}"><button type="button" class="hb-tab" role="tab" data-v="All" aria-selected="${g0 === 'All'}">${T('All', '全部')}</button>${genres.map(g => `<button type="button" class="hb-tab" role="tab" data-v="${esc(g)}" aria-selected="${g === g0}">${esc(plGenre(g))}</button>`).join('')}</div>
            <div class="pl-sw"><button type="button" class="hb-tab" id="dHere" aria-pressed="${dstate.here}">${T('Plays here', '能在这里玩')}</button><button type="button" class="hb-tab" id="dTouch" aria-pressed="${dstate.touch}">${T('Phone', '手机能玩')}</button></div>
          </div>
          <div class="hb-grid pl-grid" id="discGrid"></div>
          <div class="more-row"><button class="btn" id="discMore" hidden>${T('Show more', '显示更多')}</button></div>
        </section>
        <p class="note dfoot">Listings are links to third-party pages that their creators made public. Titles and credits are shown as given at the source; each link was last checked on the date in our index. Creators can claim or remove a listing from its card at any time.${LOCAL ? ' <a href="#/review" class="dclaim">Review queue</a>' : ''}</p>
      </div>`;
    $('#dGenres').addEventListener('click', e => {
      const b = e.target.closest('[data-v]'); if (!b) return;
      dstate.genre = b.dataset.v; dstate.n = DPAGE; $$('#dGenres [data-v]').forEach(x => x.setAttribute('aria-selected', x === b)); drawDiscover();
    });
    const sw = (id, key) => $(id).addEventListener('click', e => { dstate[key] = !dstate[key]; dstate.n = DPAGE; e.currentTarget.setAttribute('aria-pressed', dstate[key]); drawDiscover(); });
    sw('#dHere', 'here'); sw('#dTouch', 'touch');
    let qT = 0;
    $('#plQ').addEventListener('input', e => { clearTimeout(qT); qT = setTimeout(() => { dstate.q = e.target.value; dstate.n = DPAGE; drawDiscover(); }, 120); });
    $('#plQ').addEventListener('keydown', e => { if (e.key === 'Escape' && e.target.value) { e.stopPropagation(); e.target.value = ''; dstate.q = ''; drawDiscover(); } });
    $('#discMore').addEventListener('click', () => { dstate.n += DPAGE; drawDiscover(true); });
    $('.pl').addEventListener('click', e => {
      if (!e.target.closest('[data-plclear]')) return;
      Object.assign(dstate, { genre: 'All', here: false, touch: false, q: '', n: DPAGE });
      $('#plQ').value = ''; $$('#dGenres [data-v]').forEach(x => x.setAttribute('aria-selected', x.dataset.v === 'All')); $('#dHere').setAttribute('aria-pressed', false); $('#dTouch').setAttribute('aria-pressed', false);
      drawDiscover(); $('#plQ').focus();
    });
    drawDiscover();
    if (dstate.q) requestAnimationFrame(() => $('#plQ')?.focus({ preventScroll: true }));
  }
  function submitGameModal() {
    openModal(`
      <span class="tag"><span class="dot"></span>Discover</span>
      <h2>Submit a game.</h2>
      <p class="lead">Yours or one you found. We check that it loads and that the creator shared it publicly, then list it with a link and credit.</p>
      <form id="sgForm">
        <div class="field"><label for="sgUrl">Playable link</label><input id="sgUrl" type="url" required placeholder="https://"></div>
        <div class="two">
          <div class="field"><label for="sgBy">Creator handle</label><input id="sgBy" maxlength="60" placeholder="@handle"></div>
          <div class="field"><label for="sgSrc">Where it was shared</label><input id="sgSrc" type="url" placeholder="Link to the post"></div>
        </div>
        <button class="btn btn-accent btn-block" type="submit">Continue on GitHub</button>
        ${CONTACT_EMAIL ? '<button class="btn btn-block" type="button" id="sgMail" style="margin-top:8px">Send by email instead</button>' : ''}
      </form>
      <p class="note">This opens a pre-filled public issue on our GitHub repo (a free GitHub account is needed). We check every link by hand before listing it.</p>`);
    const sgBody = () => `Playable link: ${$('#sgUrl').value}\nCreator: ${$('#sgBy').value || '(unknown)'}\nShared at: ${$('#sgSrc').value || '(unknown)'}\n\nWhy it is worth listing:\n`;
    $('#sgForm').addEventListener('submit', e => { e.preventDefault(); window.open(issueUrl(`Submit: ${$('#sgUrl').value}`, sgBody(), 'submission'), '_blank', 'noopener'); closeModal(); toast('Opened GitHub in a new tab'); });
    $('#sgMail')?.addEventListener('click', () => { if (!$('#sgForm').reportValidity()) return; location.href = mailUrl('Gamie: game submission', sgBody()); closeModal(); });
  }
  function claimModal(i) {
    const d = DISC[i]; if (!d) return;
    openModal(`
      <span class="tag">${esc(d.title)}</span>
      <h2>Is this yours?</h2>
      <p class="lead">Claim the listing to edit its details, or ask us to take it down. Removal requests from the creator are honoured without questions.</p>
      <form id="clForm">
        <div class="field"><label for="clWhat">I want to</label><select id="clWhat"><option>Claim this listing</option><option>Remove this listing</option><option>Fix the credit or details</option></select></div>
        <div class="field"><label for="clProof">Your public handle or a link that shows it is yours</label><input id="clProof" required maxlength="120" placeholder="@handle or https://"></div>
        <button class="btn btn-accent btn-block" type="submit">Continue on GitHub</button>
        ${CONTACT_EMAIL ? '<button class="btn btn-block" type="button" id="clMail" style="margin-top:8px">Send by email instead</button>' : ''}
      </form>
      <p class="note">This opens a pre-filled issue on our GitHub repo. Removal requests from the creator are acted on as soon as we see them. Listed link: ${esc(host(d.url))}</p>
      <p class="note">No GitHub account? If we told you about this listing, just reply to that message and we'll take care of it.</p>`);
    const clBody = () => `Listing: ${d.title}\nURL: ${d.url}\nRequest: ${$('#clWhat').value}\nProof it is mine: ${$('#clProof').value}\n\nDetails:\n`;
    $('#clForm').addEventListener('submit', e => { e.preventDefault(); const w = $('#clWhat').value; window.open(issueUrl(`${w.split(' ')[0]}: ${d.title}`, clBody(), /Remove/.test(w) ? 'removal' : 'claim'), '_blank', 'noopener'); closeModal(); toast('Opened GitHub in a new tab'); });
    $('#clMail')?.addEventListener('click', () => { if (!$('#clForm').reportValidity()) return; location.href = mailUrl(`Gamie: ${$('#clWhat').value} — ${d.title}`, clBody()); closeModal(); });
  }


  // ---------- review queue (internal): candidates found by tools/collect.py ----------
  const RQ_KEY = 'pb-review-v1';
  const rqLoad = () => { try { return JSON.parse(localStorage.getItem(RQ_KEY) || '{}'); } catch { return {}; } };
  const rqSave = () => { try { localStorage.setItem(RQ_KEY, JSON.stringify(rq.dec)); } catch {} };
  const RQ_GENRES = ['', 'Action', 'Adventure', 'Arcade', 'Flight', 'Platformer', 'Puzzle', 'Racing', 'RPG', 'Roguelike', 'Shooter', 'Sim', 'Sports', 'Strategy'];
  const RQ_REASONS = ['Not a game', 'Not clearly AI-made', "Someone else's IP", 'Too thin or unfinished', 'Needs login or payment', 'Unsafe or spammy', 'Duplicate'];
  const rq = { tab: 'todo', items: [], dec: {}, generated: '', since: '' };
  const rqLoadQueue = () => new Promise(res => {
    delete window.PB_CANDIDATES;
    const s = document.createElement('script');
    s.src = 'candidates.js?t=' + Date.now();
    s.onload = () => { s.remove(); res(window.PB_CANDIDATES || null); };
    s.onerror = () => { s.remove(); res(null); };
    document.head.appendChild(s);
  });
  const rqStrength = n => n >= 2 ? ['Names a model or tool', 'ok'] : n >= 1 ? ['Says it is AI-made', 'mid'] : ['Feed tag only', 'low'];
  const rqWall = c => [403, 429, 503].includes(c.check.status);
  const rqEntry = c => ({ ...Object.fromEntries(['title', 'url', 'creator', 'source', 'platform', 'engine', 'model', 'genre', 'is3d', 'date'].map(k => [k, c[k]])), note: '', ...(rq.dec[c.id]?.entry || {}) });
  const rqState = c => rq.dec[c.id]?.action || '';

  const rqRow = c => {
    const d = rq.dec[c.id] || {}, e = rqEntry(c), [sl, sc] = rqStrength(c.strength), st = c.check.status;
    return `
    <article class="rq ${d.action ? 'is-' + d.action : ''}" data-id="${esc(c.id)}">
      <div class="rq-score" title="Evidence × 10 + recency + engagement + game signals"><b>${Math.round(c.score)}</b><span>score</span></div>
      <div class="rq-main">
        <div class="rq-head">
          <input class="rq-title" data-f="title" value="${esc(e.title)}" maxlength="80" aria-label="Title">
          <div class="rq-links">
            <a class="btn btn-sm" href="${esc(c.url)}" target="_blank" rel="noopener noreferrer">Open game ↗</a>
            <a class="btn btn-sm" href="${esc(c.source)}" target="_blank" rel="noopener noreferrer">Source ↗</a>
          </div>
        </div>
        <div class="rq-sub">${esc(host(c.url))} · ${esc(c.signal)} · ${c.date ? 'shared ' + esc(c.date) : 'no date'} · found ${esc(c.found)}</div>
        ${c.subtitle && c.subtitle !== c.title ? `<p class="rq-desc">${esc(c.subtitle)}</p>` : ''}
        <blockquote class="rq-ev ${sc}"><span>${sl}</span>${esc(c.evidence || 'No AI statement found in the text.')}</blockquote>
        <div class="rq-checks">
          <span class="chip ${st === 200 ? 'okc' : 'warn'}">HTTP ${st || esc(c.check.error || 'error')}${rqWall(c) ? ' · bot wall?' : ''}</span>
          <span class="chip">${c.check.embeddable ? 'Embeddable' : 'No embed'}</span>
          ${c.check.engine_hint ? `<span class="chip">${ic.code}${esc(c.check.engine_hint)}</span>` : ''}
          ${c.check.has_canvas ? '<span class="chip">canvas</span>' : ''}
          ${c.check.noindex ? '<span class="chip warn" title="The page asks search engines not to index it. Often a hosting default; check the creator shared it publicly.">noindex</span>' : ''}
          ${c.check.page_title ? `<span class="rq-pt">Page title: “${esc(c.check.page_title)}”</span>` : ''}
        </div>
        <div class="rq-fields">
          <div class="field"><label>Creator</label><input data-f="creator" value="${esc(e.creator)}" maxlength="60"></div>
          <div class="field"><label>Genre</label><select data-f="genre">${RQ_GENRES.map(g => `<option value="${g}" ${g === e.genre ? 'selected' : ''}>${g || '—'}</option>`).join('')}</select></div>
          <div class="field"><label>Engine</label><input data-f="engine" value="${esc(e.engine)}" maxlength="30"></div>
          <div class="field"><label>Model (as the source states)</label><input data-f="model" value="${esc(e.model)}" maxlength="60"></div>
          <label class="rq-check"><input type="checkbox" data-f="is3d" ${e.is3d ? 'checked' : ''}> 3D</label>
        </div>
        <div class="field rq-note"><label>One-line note in your own words (required to approve)</label><input data-f="note" value="${esc(e.note)}" maxlength="140" placeholder="Why is it worth a click?"></div>
        ${st !== 200 ? `<label class="rq-check"><input type="checkbox" data-f="browser_ok" ${d.browser_ok ? 'checked' : ''}> I opened it in a browser and it works</label>` : ''}
        <div class="rq-acts">
          ${d.action ? `<span class="rq-state">${d.action === 'approve' ? 'Approved' : 'Rejected · ' + esc(d.reason || '')}</span><button class="btn btn-sm" data-act="undo">Undo</button>`
            : `<button class="btn btn-accent btn-sm" data-act="approve">Approve</button>
               <select class="rq-reason" aria-label="Reason to reject">${RQ_REASONS.map(r => `<option>${esc(r)}</option>`).join('')}</select>
               <button class="btn btn-sm" data-act="reject">Reject</button>`}
        </div>
      </div>
    </article>`;
  };

  function rqDraw() {
    const list = $('#rqList'); if (!list) return;
    const n = { todo: 0, approve: 0, reject: 0 };
    rq.items.forEach(c => n[rqState(c) || 'todo']++);
    $$('#rqTabs [data-v]').forEach(b => { b.classList.toggle('on', b.dataset.v === rq.tab); $('i', b).textContent = n[b.dataset.v]; });
    const shown = rq.items.filter(c => (rqState(c) || 'todo') === rq.tab);
    list.innerHTML = shown.length ? shown.map(rqRow).join('')
      : `<div class="empty">${rq.tab === 'todo' ? (rq.items.length ? 'All caught up. Export your decisions below.' : 'The queue is empty. Run the collector to fill it.') : 'Nothing here yet.'}</div>`;
    const decided = n.approve + n.reject;
    $('#rqExport').disabled = !decided;
    $('#rqExport').textContent = decided ? `Export ${decided} decision${decided > 1 ? 's' : ''}` : 'Export decisions';
  }
  function rqRead(row) {
    const c = rq.items.find(x => x.id === row.dataset.id), d = rq.dec[c.id] || (rq.dec[c.id] = {});
    d.entry = { ...(d.entry || {}) };
    $$('[data-f]', row).forEach(i => {
      if (i.dataset.f === 'browser_ok') d.browser_ok = i.checked;
      else d.entry[i.dataset.f] = i.type === 'checkbox' ? i.checked : i.value.trim();
    });
    return { c, d };
  }
  function rqExport() {
    const decisions = rq.items.filter(rqState).map(c => {
      const d = rq.dec[c.id];
      return { id: c.id, action: d.action, reason: d.reason || '', browser_ok: !!d.browser_ok, entry: rqEntry(c) };
    });
    const now = new Date(), pad = n => String(n).padStart(2, '0');
    const name = `decisions-${now.getFullYear()}-${pad(now.getMonth() + 1)}-${pad(now.getDate())}.json`;
    const blob = new Blob([JSON.stringify({ exported: new Date().toISOString(), queue: rq.generated, decisions }, null, 1)], { type: 'application/json' });
    const a = document.createElement('a'); a.href = URL.createObjectURL(blob); a.download = name;
    document.body.appendChild(a); a.click(); a.remove(); setTimeout(() => URL.revokeObjectURL(a.href), 2000);
    const cmd = `python3 tools/apply.py ~/Downloads/${name}`;
    $('#rqCmd').innerHTML = `<span>Then run</span><code>${esc(cmd)}</code><button class="copy" data-copy="${esc(cmd)}">Copy</button>`;
    toast(`Saved ${name}`);
  }

  async function reviewPage() {
    app.innerHTML = `
      <section class="page-head dots"><div class="wrap">
        <span class="tag"><span class="dot"></span>Internal · Discover</span>
        <h1>Review <em>queue</em></h1>
        <p id="rqMeta">Loading candidates…</p>
      </div></section>
      <div class="wrap rq-wrap">
        <div class="controls">
          <div class="seg" id="rqTabs"><button data-v="todo" class="on">To review <i></i></button><button data-v="approve">Approved <i></i></button><button data-v="reject">Rejected <i></i></button></div>
          <a class="btn btn-sm" href="#/play">Back to Discover</a>
        </div>
        <div id="rqList"></div>
        <div class="rq-bar"><button class="btn btn-accent" id="rqExport" disabled>Export decisions</button><div id="rqCmd" class="rq-cmd"><span>Decisions are kept in this browser until you export them.</span></div></div>
      </div>`;
    const data = await rqLoadQueue();
    if (!$('#rqList')) return; // navigated away while loading
    rq.items = (data?.items || []).slice().sort((a, b) => b.score - a.score);
    rq.generated = data?.generated || ''; rq.tab = 'todo';
    const ids = new Set(rq.items.map(c => c.id));
    rq.dec = Object.fromEntries(Object.entries(rqLoad()).filter(([k]) => ids.has(k)));
    rqSave();
    $('#rqMeta').innerHTML = data
      ? `${rq.items.length} candidates collected ${esc((rq.generated || '').slice(0, 10))} (posts since ${esc(data.since || '?')}). Open each game, check the source says it is AI-made, write a one-line note, then approve or reject.`
      : 'No queue found. Run <code>python3 tools/collect.py</code> first.';
    $('#rqTabs').addEventListener('click', e => { const b = e.target.closest('[data-v]'); if (!b) return; rq.tab = b.dataset.v; rqDraw(); window.scrollTo({ top: $('#rqTabs').offsetTop - 80 }); });
    const list = $('#rqList');
    list.addEventListener('input', e => { const row = e.target.closest('.rq'); if (row && e.target.dataset.f) { rqRead(row); rqSave(); } });
    list.addEventListener('change', e => { const row = e.target.closest('.rq'); if (row && e.target.dataset.f) { rqRead(row); rqSave(); } });
    list.addEventListener('click', e => {
      const b = e.target.closest('[data-act]'); if (!b) return;
      const row = b.closest('.rq'), { c, d } = rqRead(row);
      if (b.dataset.act === 'approve') {
        if (!d.entry.note) { toast('Write a one-line note first'); $('[data-f=note]', row).focus(); return; }
        if (c.check.status !== 200 && !d.browser_ok) { toast('Open it in a browser and tick the check first'); return; }
        d.action = 'approve';
      } else if (b.dataset.act === 'reject') { d.action = 'reject'; d.reason = $('.rq-reason', row).value; }
      else { delete d.action; delete d.reason; }
      rqSave(); rqDraw();
    });
    $('#rqExport').addEventListener('click', rqExport);
    rqDraw();
  }

  // ---------- modals ----------
  const modal = $('#modal'), modalBody = $('#modalBody');
  // dialogs: focus moves in, the page behind is inert while open, focus returns to the opener on close
  const behind = () => [$('#nav'), app, $('.footer'), $('.tabbar')];
  let opener = null;
  const setInert = on => behind().forEach(el => { if (el) el.inert = on; });
  const openModal = html => {
    modalBody.innerHTML = `<button class="icon-btn x" data-close aria-label="Close">${icon.close}</button>` + html; I18N?.apply(modalBody);
    if (!modal.classList.contains('open')) opener = document.activeElement;
    modal.classList.add('open'); modal.setAttribute('aria-hidden', 'false'); setInert(true);
    $('.modal-card', modal).setAttribute('aria-label', $('h2', modalBody)?.textContent.trim() || 'Dialog');
    requestAnimationFrame(() => ($('input, select, textarea', modalBody) || $('[data-close]', modalBody)).focus());
  };
  const closeModal = () => {
    if (!modal.classList.contains('open')) return;
    modal.classList.remove('open'); modal.setAttribute('aria-hidden', 'true'); setInert(false);
    if (opener?.isConnected) opener.focus({ preventScroll: true }); opener = null;
  };


  function remakeModal(id) {
    const g = byId[id];
    openModal(`
      <span class="tag">Remake · ${esc(g.title)}</span>
      <h2>Make it yours.</h2>
      <p class="lead">Keep the mechanics and feel. Change what it looks like and who it is about.</p>
      <div class="field"><label>New theme</label><input id="rTheme" value="underwater reef at night" maxlength="80"></div>
      <div class="two">
        <div class="field"><label>Player is</label><input id="rHero" value="a tiny submarine" maxlength="60"></div>
        <div class="field"><label>Difficulty</label><select id="rDiff"><option>Chill</option><option selected>Same as original</option><option>Brutal</option></select></div>
      </div>
      <div class="tabs" id="rtabs"><button class="on" data-t="prompt">With Gamie MCP</button><button data-t="plain">Without MCP</button></div>
      <div class="prompt" id="rOut"></div>
      <div class="prompt-row"><button class="copy" id="rCopy">Copy</button></div>
      <p class="note">Paste into Claude Code, Cursor or Codex. The MCP version also pulls the source and mechanic code: <a class="link" href="#/mcp">install it</a>.</p>`);
    let tab = 'prompt';
    const draw = () => {
      const th = $('#rTheme').value.trim() || g.style, he = $('#rHero').value.trim() || 'the same hero', d = $('#rDiff').value;
      const out = tab === 'prompt'
        ? `Use the playbook MCP: get_recipe "${g.id}" with include_source.\nRemake it as a single HTML file with this theme: ${th}.\nThe player is ${he}. Difficulty: ${d.toLowerCase()}.\nKeep these mechanics and their timings: ${g.mechanics.join(', ')}.\nCredit it as a remix of ${g.title} from Gamie.`
        : `${g.prompt}\n\nTheme: ${th}. The player is ${he}. Difficulty: ${d.toLowerCase()}.\nInclude: ${g.mechanics.map(s => mechBySlug[s]?.name || s).join(', ')}.\nSound: ${g.audio}`;
      $('#rOut').textContent = out; $('#rCopy').dataset.copy = out;
    };
    draw();
    ['rTheme', 'rHero', 'rDiff'].forEach(i => $('#' + i).addEventListener('input', draw));
    $('#rtabs').onclick = e => { const b = e.target.closest('[data-t]'); if (!b) return; tab = b.dataset.t; $$('#rtabs button').forEach(x => x.classList.toggle('on', x === b)); draw(); };
  }

  // ---------- search palette (⌘K or /) ----------
  const cmdk = $('#cmdk'), cmdkIn = $('#cmdkInput'), cmdkList = $('#cmdkList');
  const PAGES = [['Community picks', '#/weeks'], ['Quality standards', '#/standards'], ['Guides', '#/guides'], ['Learn', 'learn/'], ['Library', '#/library'], ['Play all games', '#/play'], ['Toolkit', '#/create'], ['Game feel (mechanics)', '#/mechanics'], ['Templates', '#/games'], ['Connect Gamie MCP', '#/mcp'], ['Open source', '#/open-source'], ['Terms of Service', '#/terms'], ['Privacy Policy', '#/privacy'], ['Studio: sound effects', '#/studio/sfx'], ['Studio: pixel sprites', '#/studio/sprites'], ['Studio: music loops', '#/studio/music']];
  let cmdkItems = [], cmdkSel = 0;
  const lc = s => String(s || '').toLowerCase();
  function searchAll(q) {
    const words = lc(q).trim().split(/\s+/).filter(Boolean), any = words.length > 0;
    const hit = hay => words.every(w => hay.includes(w));
    const G = games.filter(g => any ? hit(lc([g.title, g.by, g.genres.join(' '), g.is3d ? '3d three.js' : '2d canvas', g.style, g.parent ? 'remix' : 'original'].join(' '))) : !g.parent)
      .slice(0, any ? 6 : 3).map(g => ({ group: 'Templates', title: g.title, sub: `${g.by} · ${g.genres.join(' · ')}`, href: `#/game/${g.id}`, c1: g.colors[0], c2: g.colors[1], go: 'Play' }));
    const D = (any ? DISC.filter(d => hit(lc([d.title, d.creator, d.genre, d.engine, d.model, PLATFORMS[d.platform], d.is3d ? '3d' : '', host(d.url), d.note, d.note_en].join(' ')))) : [...DISC].sort(byNew))
      .slice(0, any ? 8 : 6).map(d => { const h = hashHue(d.title + d.url); return { group: any ? 'From the web' : 'Fresh from the web', title: d.title, sub: [d.creator || host(d.url), d.genre, d.model].filter(Boolean).join(' · '), href: gLink(d), c1: `hsl(${h} 78% 54%)`, c2: `hsl(${(h + 80) % 360} 72% 40%)`, go: 'Open' }; });
    const M = any ? mechanics.filter(m => hit(lc([m.name, m.cat, m.desc].join(' ')))).slice(0, 4).map(m => ({ group: 'Mechanics', title: m.name, sub: m.cat, href: `#/mechanic/${m.slug}`, c1: '#4a4337', c2: '#17150f', go: 'Open' })) : [];
    const C = any ? CREATORS.filter(c => hit(lc(c.handle + ' ' + c.games.map(g => g.title).join(' ')))).slice(0, 4).map(c => { const h = hashHue(c.handle); return { group: 'Creators', title: c.handle, sub: `${c.games.length} game${c.games.length > 1 ? 's' : ''} · ${c.games[0].title}`, href: crLink(c.handle), c1: `hsl(${h} 40% 46%)`, c2: `hsl(${(h + 40) % 360} 30% 24%)`, go: 'Profile' }; }) : [];
    const P = PAGES.filter(p => !any || hit(lc(p[0]))).map(p => ({ group: 'Pages', title: I18N ? I18N.tr(p[0]) : p[0], sub: '', href: p[1], go: 'Go' }));
    if (any) return [...D, ...C, ...G, ...M, ...P];
    // nothing typed yet: what you played last, three new games, and the pages people jump to
    const R = recentGames().slice(0, 3).map(d => { const h = hashHue(d.title + d.url); return { group: 'Recently played', title: d.title, sub: [d.creator || host(d.url), d.genre].filter(Boolean).join(' · '), href: gLink(d), c1: `hsl(${h} 78% 54%)`, c2: `hsl(${(h + 80) % 360} 72% 40%)`, go: 'Open' }; });
    const GO = ['#/weeks', '#/creators', '#/guides', '#/mechanics'].map(h => P.find(p => p.href === h)).filter(Boolean).map(p => ({ ...p, group: 'Go to' }));
    return [...R, ...D.slice(0, R.length ? 3 : 4), ...GO];
  }
  function drawSearch() {
    cmdkItems = searchAll(cmdkIn.value);
    cmdkSel = Math.min(cmdkSel, Math.max(0, cmdkItems.length - 1));
    let last = '';
    const empty = !cmdkIn.value.trim();
    const tries = empty ? `<div class="cmdk-group">Try</div><div class="cmdk-try">${['Racing', 'Puzzle', 'Platformer', 'Cozy', '3D', 'Phone'].map(t => `<button type="button" data-q="${t.toLowerCase()}">${esc(ZH ? ({ Racing: '竞速', Puzzle: '解谜', Platformer: '平台跳跃', Cozy: '治愈', '3D': '3D', Phone: '手机' })[t] : t)}</button>`).join('')}</div>` : '';
    cmdkList.innerHTML = tries + (cmdkItems.length ? cmdkItems.map((it, i) => {
      const head = it.group !== last ? `<div class="cmdk-group">${esc(it.group)}</div>` : ''; last = it.group;
      return head + `<div class="cmdk-item ${i === cmdkSel ? 'sel' : ''}" role="option" aria-selected="${i === cmdkSel}" data-i="${i}">
        ${it.c1 ? `<i class="sw2" style="--c1:${it.c1};--c2:${it.c2}"></i>` : ''}<div><b>${esc(it.title)}</b>${it.sub ? `<span>${esc(it.sub)}</span>` : ''}</div><span class="go">${esc(it.go)}</span></div>`;
    }).join('') : `<div class="cmdk-empty"><b>${ZH ? `没有找到“${esc(cmdkIn.value)}”` : `Nothing for “${esc(cmdkIn.value)}”`}</b><span>${CREATE_API ? (ZH ? '想要这样的游戏？去首页写一句话，我们帮你做。' : 'Want it to exist? Write it as a sentence on Home.') : (ZH ? '换个类型试试，比如竞速或解谜。' : 'Try a genre like racing or puzzle.')}</span></div>`);
    I18N?.apply(cmdkList);
    $('.cmdk-item.sel', cmdkList)?.scrollIntoView({ block: 'nearest' });
  }
  let searchOpener = null;
  function openSearch(q = '') {
    if (modal.classList.contains('open')) return;
    if (!cmdk.classList.contains('open')) searchOpener = document.activeElement;
    cmdk.classList.add('open'); cmdk.setAttribute('aria-hidden', 'false'); setInert(true);
    cmdkIn.value = q; cmdkSel = 0; drawSearch(); setTimeout(() => cmdkIn.focus(), 30);
  }
  const closeSearch = () => {
    if (!cmdk.classList.contains('open')) return;
    cmdk.classList.remove('open'); cmdk.setAttribute('aria-hidden', 'true'); setInert(false);
    if (searchOpener?.isConnected) searchOpener.focus({ preventScroll: true }); searchOpener = null;
  };
  const goItem = it => { if (!it) return; closeSearch(); if (!it.href.startsWith('#')) { location.href = ZH && it.href === 'learn/' ? 'learn/zh/' : it.href; return; } clickNav = Date.now(); location.hash = it.href; };
  cmdkIn.addEventListener('input', () => { cmdkSel = 0; drawSearch(); });
  cmdkIn.addEventListener('keydown', e => {
    if (e.key === 'ArrowDown') { e.preventDefault(); cmdkSel = Math.min(cmdkSel + 1, cmdkItems.length - 1); drawSearch(); }
    else if (e.key === 'ArrowUp') { e.preventDefault(); cmdkSel = Math.max(cmdkSel - 1, 0); drawSearch(); }
    else if (e.key === 'Enter') { e.preventDefault(); goItem(cmdkItems[cmdkSel]); }
  });
  cmdkList.addEventListener('click', e => { const q = e.target.closest('[data-q]'); if (q) { cmdkIn.value = q.dataset.q; cmdkSel = 0; drawSearch(); cmdkIn.focus(); return; } const el = e.target.closest('[data-i]'); if (el) goItem(cmdkItems[+el.dataset.i]); });
  cmdkList.addEventListener('mousemove', e => { const el = e.target.closest('[data-i]'); if (el && +el.dataset.i !== cmdkSel) { cmdkSel = +el.dataset.i; $$('.cmdk-item', cmdkList).forEach(x => x.classList.toggle('sel', x === el)); } });
  $$('[data-cmdk-close]').forEach(b => b.addEventListener('click', closeSearch));

  // ---------- global events ----------
  const toastEl = $('#toast'); let toastT;
  function toast(msg) { toastEl.classList.remove('act'); toastEl.textContent = I18N ? I18N.tr(msg) : msg; toastEl.classList.add('on'); clearTimeout(toastT); toastT = setTimeout(() => toastEl.classList.remove('on'), Math.max(1800, toastEl.textContent.length * 55)); }
  async function copy(text, btn) {
    try { await navigator.clipboard.writeText(text); }
    catch { const t = document.createElement('textarea'); t.value = text; document.body.appendChild(t); t.select(); try { document.execCommand('copy'); } catch {} t.remove(); }
    toast('Copied');
    if (btn?.classList.contains('copy')) { const old = btn.textContent; btn.textContent = I18N ? I18N.tr('Copied') : 'Copied'; btn.classList.add('done'); setTimeout(() => { btn.textContent = old; btn.classList.remove('done'); }, 1400); }
  }
  // phone "More" sheet (the tab bar's fifth tab)
  const more = $('#more'), moreBtn = $('[data-more]');
  const setMore = on => { if (!more) return; more.classList.toggle('open', on); more.setAttribute('aria-hidden', !on); more.inert = !on; moreBtn?.setAttribute('aria-expanded', on); moreBtn?.classList.toggle('on', on); };
  if (more) more.inert = true;
  // New game: Home is the one place to start a game; go there, put the cursor in the box and make it glow once
  let focusMakeNext = false;
  const focusMake = () => {
    const t = $('.hb-idea, .kh-idea, .h5-idea, .hk-idea'); if (!t) return;
    t.scrollIntoView({ block: 'center', behavior: CALM ? 'auto' : 'smooth' }); t.focus({ preventScroll: true });
    const f = t.closest('form') || t.parentElement; f.classList.remove('kit-pulse'); void f.offsetWidth; f.classList.add('kit-pulse');
    setTimeout(() => f.classList.remove('kit-pulse'), 1200);
  };
  const newGame = () => { if (location.hash === '' || location.hash === '#/' || location.hash === '#') focusMake(); else { focusMakeNext = true; location.hash = '#/'; } };
  const burger = $('#burger'), menu = $('#menu');
  const setMenu = on => { menu.classList.toggle('open', on); burger.setAttribute('aria-expanded', on); menu.setAttribute('aria-hidden', !on); menu.inert = !on; };
  menu.inert = true;
  burger.onclick = () => setMenu(!menu.classList.contains('open'));

  document.addEventListener('click', e => {
    if (e.target.closest('.skip')) { e.preventDefault(); app.focus(); return; }
    const fv = e.target.closest('[data-fav]');
    if (fv) {
      e.preventDefault(); e.stopPropagation();
      const u = fv.dataset.fav, on = !FAVS.has(u);
      on ? FAVS.add(u) : FAVS.delete(u); saveFavs();
      $$(`[data-fav="${CSS.escape(u)}"]`).forEach(b => {
        b.classList.toggle('on', on); b.setAttribute('aria-pressed', on);
        if (b.classList.contains('fav')) b.setAttribute('aria-label', I18N ? I18N.tr(on ? 'Saved' : 'Save') : (on ? 'Saved' : 'Save'));
        const t = $('span', b); if (t && b.classList.contains('savebtn')) t.textContent = I18N ? I18N.tr(on ? 'Saved' : 'Save') : (on ? 'Saved' : 'Save');
      });
      toast(on ? 'Saved' : 'Removed from saved');
      track(`${on ? 'save' : 'unsave'}/${u.replace(/^https?:\/\//, '')}`, '', true);
      if (/^#\/(saved|library)$/.test(location.hash) && !on) { unhydrate(app); savedPage(); hydrate(); }
      return;
    }
    const out = e.target.closest('a[href^="http"]');
    if (out && G_URL.has(out.getAttribute('href'))) played(out.getAttribute('href'));
    if (out && out.hostname !== location.hostname) track(`out/${out.hostname}${out.pathname}`.replace(/\/$/, ''), out.textContent.trim().slice(0, 80) || out.hostname, true);
    const c = e.target.closest('[data-copy]'); if (c) { e.preventDefault(); return copy(c.dataset.copy, c); }
    const r = e.target.closest('[data-remake]'); if (r) return remakeModal(r.dataset.remake);
    if (e.target.closest('[data-newgame]')) { e.preventDefault(); setMore(false); return newGame(); }
    if (e.target.closest('[data-more]')) { e.preventDefault(); return setMore(!more?.classList.contains('open')); }
    if (e.target.closest('[data-more-close]')) return setMore(false);
    if (e.target.closest('.more a')) setMore(false);
    if (e.target.closest('[data-submit-game]')) { e.preventDefault(); setMore(false); return submitGameModal(); }
    if (e.target.closest('[data-search]')) { e.preventDefault(); setMenu(false); setMore(false); return openSearch(); }
    const cl = e.target.closest('[data-claim]'); if (cl) return claimModal(+cl.dataset.claim);
    const cc = e.target.closest('[data-claim-creator]'); if (cc) return claimCreatorModal(cc.dataset.claimCreator);
    if (e.target.closest('[data-lang]')) { try { localStorage.setItem('pb-lang', ZH ? 'en' : 'zh'); } catch {} return LANDING ? location.assign('/' + landingUrl(!ZH)) : location.reload(); }
    if (e.target.closest('[data-top]')) return window.scrollTo({ top: 0, behavior: CALM ? 'auto' : 'smooth' });
    if (e.target.closest('[data-close]')) return closeModal();
    if (e.target.closest('.menu a')) setMenu(false);
    
  });
  document.addEventListener('keydown', e => {
    if (e.key === 'Escape') { closeModal(); setMenu(false); setMore(false); closeSearch(); return; }
    const typing = /^(INPUT|TEXTAREA|SELECT)$/.test(document.activeElement?.tagName) || document.activeElement?.isContentEditable;
    if ((e.key === 'k' && (e.metaKey || e.ctrlKey)) || (e.key === '/' && !typing)) { e.preventDefault(); openSearch(); }
  });

  // ---------- router ----------
  // scroll positions per page, so Back returns to where you were; a click on a link starts at the top
  const SCROLL = {}; let curHash = null, clickNav = 0;
  if ('scrollRestoration' in history) history.scrollRestoration = 'manual';
  document.addEventListener('click', e => { if (e.target.closest?.('a[href^="#/"]')) clickNav = Date.now(); }, true);
  function route() {
    // in-page anchors (the skip link, #studioForm) are not routes: leave the current page alone
    if (location.hash && !location.hash.startsWith('#/') && app.childElementCount) return;
    const hash = location.hash.startsWith('#/') ? location.hash : '';
    const path = hash.replace(/^#/, '').split('?')[0];
    const [, page = '', arg = '', sub = ''] = path.split('/');
    // the landing page only shows the intro; every other route lives on the main page. #/intro moved to the landing page.
    if (LANDING && page && page !== 'intro') { leave(hash); return; }
    if (!LANDING && page === 'intro') { location.replace('/' + landingUrl(ZH)); return; }
    // old or retired routes (the Jam and Publish pages return when they are real)
    const moved = { charts: '#/play', creator: '#/creators', jam: '#/play', publish: '#/create', make: '#/create' }[page];
    if (moved) { location.replace(moved); return; }
    if (curHash !== null) SCROLL[curHash] = scrollY;
    const back = Date.now() - clickNav > 700 ? SCROLL[hash] : undefined;
    curHash = hash;
    unhydrate(app);
    stopPreview(); closeSearch();
    closeModal();
    const nav = { '': 'home', play: 'play', discover: 'play', g: 'play', week: 'play', weeks: 'play', guides: 'play', guide: 'play', standards: 'play', creators: 'play', c: 'play', review: 'play', m: 'play', made: 'play',
      create: arg === 'studio' ? 'mine' : 'create', studio: 'create', game: 'games', games: 'games', mechanics: 'create', mechanic: 'create', mcp: 'create', library: 'library', saved: 'library', mine: 'mine' }[page];
    $$('[data-nav]').forEach(a => a.classList.toggle('on', !LANDING && a.dataset.nav === nav));   // the landing page is none of the tabs
    const tab = page === 'create' && arg === 'studio' ? 'mine' : { home: 'home', play: 'play', weeks: 'play', creators: 'play', library: 'library', mine: 'mine' }[nav];
    setMore(false);
    $$('[data-tab]').forEach(a => a.classList.toggle('on', !LANDING && a.dataset.tab === tab));
    const a = (() => { try { return decodeURIComponent(arg); } catch { return arg; } })();   // #/g/%E0 must not blank the page (L21)
    document.body.classList.remove('on-scene'); if (navEl) navEl.classList.toggle('over', false);
    ({ '': LANDING ? introPage : home, intro: introPage, create: () => (a === 'studio' ? (CREATE_API ? createPage(sub) : notFound()) : a === 'admin' ? (CREATE_API ? adminPage() : notFound()) : createHub()), m: () => (CREATE_API ? madePage(a) : notFound()), made: () => madeGamePage(a), studio: () => studioPage(a), library: savedPage, mine: myGamesPage, standards: standardsPage, saved: savedPage, guides: guidesPage, guide: () => guidePage(a), week: () => weekPage(a), weeks: weeksPage, g: () => discGamePage(a), play: () => discoverPage(a), discover: () => discoverPage(a), creators: creatorsPage, c: () => creatorProfile(a), games: () => gamesPage(a), mcp: mcpPage, brand: brandPage, 'open-source': openSourcePage, terms: () => legalPage('terms', a), privacy: () => legalPage('privacy', a), takedown: () => legalPage('takedown', a), copyright: () => location.replace('#/takedown'), dmca: () => location.replace('#/takedown'), game: () => gamePage(a), mechanics: mechanicsPage, mechanic: () => mechanicPage(a), review: LOCAL ? reviewPage : notFound }[page] || notFound)();
    hydrate();
    fillMade($('#madeRail'), '/api/games?sort=new&limit=12', 'Made on Gamie', '');
    window.scrollTo(0, back || 0);
    if (focusMakeNext) { focusMakeNext = false; requestAnimationFrame(() => setTimeout(focusMake, 60)); }
    if (sub === 'kit') requestAnimationFrame(() => $('.kit')?.scrollIntoView({ block: 'start' }));
    if (sub === 'claim') { if (page === 'g' && G_BY[a]) claimModal(G_BY[a]._i); if (page === 'c' && crBySlug[a]) claimCreatorModal(a); }
    const ttl = LANDING ? 'AI Game Generator: make a game from one sentence' : page === 'game' && byId[a] ? byId[a].title : page === 'made' && MADE.find(x => x.id === a) ? MADE.find(x => x.id === a).title : page === 'mechanic' && mechBySlug[a] ? mechBySlug[a].name : page === 'c' && crBySlug[a] ? crBySlug[a].handle : page === 'g' && G_BY[a] ? G_BY[a].title : page === 'week' ? 'Community picks' : page === 'guide' && GUIDES.find(x => x.slug === a) ? GUIDES.find(x => x.slug === a).title
      : { intro: 'Make a game from one sentence', m: CREATE_API ? 'Made on Gamie' : '', create: a === 'studio' ? (CREATE_API ? 'AI game studio' : '') : a === 'admin' ? (CREATE_API ? 'Moderation' : '') : 'Toolkit', studio: 'Studio', library: 'Library', mine: CREATE_API ? 'My games' : 'Library', standards: 'Quality standards', saved: 'Library', guides: 'Guides', weeks: 'Community picks', play: 'Play', discover: 'Play', creators: 'Creators', mechanics: 'Game feel', games: 'Templates', mcp: 'Connect MCP', 'open-source': 'Open source', terms: 'Terms of Service', privacy: 'Privacy Policy' }[page];
    document.title = ttl ? `${ttl} — Gamie` : 'Gamie — the home of vibe gaming';
    track('/' + path.replace(/^\//, ''), document.title);
    if (I18N) document.title = I18N.tr(document.title);
  }
  window.addEventListener('hashchange', route);
  I18N?.apply(document.body);
  $$('[data-lang]').forEach(b => { const t = $('.lang-t', b) || b; t.textContent = ZH ? 'EN' : '中文'; b.setAttribute('aria-label', ZH ? 'Switch to English' : '切换到中文'); });
  rollify(document.querySelector('#nav')); rollify(document.querySelector('.footer'));
  // on the landing page, a plain link to an app route opens the main page in the language the visitor was reading
  // (registered last, so links the handlers above already took care of are left alone)
  if (LANDING) document.addEventListener('click', e => {
    if (e.defaultPrevented || e.button || e.metaKey || e.ctrlKey || e.shiftKey || e.altKey) return;
    const a = e.target.closest?.('a[href^="#/"]'); if (a && !a.target) { e.preventDefault(); leave(a.getAttribute('href')); }
  });
  route();
})();
