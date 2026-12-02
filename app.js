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
  const MCP_CMD = `claude mcp add playbook -- npx -y ${MCP_PKG}`;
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
    $$('.rv:not(.in)', root).forEach(r => revIO.observe(r));
    I18N?.apply(root);
    rollify(root); splitify(root);
  };
  // stop watching nodes that are about to be replaced, so observers never hold detached elements
  const unhydrate = root => {
    $$('.media', root).forEach(m => { liveIO.unobserve(m); autoIO.unobserve(m); });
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
    `<div class="media plain" data-src="mechanics/${m.slug}.html" style="--c1:#17171c;--c2:#0d0d10"><div class="poster"></div><div class="scan"></div></div>`;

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
      <div class="mmeta"><h3>${esc(m.name)}</h3><div class="row"><span>${esc(m.cat)}</span><span>Live demo</span></div></div>
    </a>`;

  const GENRES = ['All', '3D', 'Racing', 'Survivor', 'Platformer', 'Runner', 'Shooter', 'Puzzle', 'Physics', 'Action', 'Rhythm', 'Sports', 'Strategy', 'Cards'];

  // ---------- pages ----------
  const state = { genre: 'All', mcat: 'All', client: 'Claude Code' };

  const wallControls = () => `
    <div class="controls">
      <div class="pills" id="genres">${GENRES.map(x => `<button class="pill ${x === state.genre ? 'on' : ''}" data-genre="${x}">${x === 'All' ? 'All' : x}</button>`).join('')}</div>
    </div>
    <div class="wall" id="wallGrid"></div>`;
  function bindWall() {
    drawWall();
    $('#genres').addEventListener('click', e => { const b = e.target.closest('[data-genre]'); if (!b) return; state.genre = b.dataset.genre; $$('#genres .pill').forEach(p => p.classList.toggle('on', p === b)); drawWall(); });
  }
  function drawWall() {
    const grid = $('#wallGrid'); if (!grid) return;
    const list = games.filter(g => state.genre === 'All' || g.genres.includes(state.genre)).sort((a, b) => (a.parent ? 1 : 0) - (b.parent ? 1 : 0));
    swap(grid, list.length
      ? list.map((g, i) => card(g, { delay: Math.min(i, 8) * 30 })).join('')
      : '<div class="empty">Nothing here yet.</div>');
  }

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
  const bindRails = root => $$('.rail', root).forEach(r => {
    const t = $('.rail-track', r), [prev, next] = $$('.rail-btn', r);
    const sync = () => { prev.disabled = t.scrollLeft < 4; next.disabled = t.scrollLeft + t.clientWidth >= t.scrollWidth - 4; };
    $$('.rail-btn', r).forEach(b => b.addEventListener('click', () => t.scrollBy({ left: +b.dataset.dir * t.clientWidth * 0.92, behavior: 'smooth' })));
    t.addEventListener('scroll', sync, { passive: true }); sync();
    t.tabIndex = 0; t.setAttribute('aria-label', `${$('h2', r)?.textContent.trim() || 'Games'}: use the arrow keys to scroll`);
    t.addEventListener('keydown', e => {
      if (e.key !== 'ArrowRight' && e.key !== 'ArrowLeft') return;
      e.preventDefault(); t.scrollBy({ left: (e.key === 'ArrowRight' ? 1 : -1) * t.clientWidth * 0.92, behavior: CALM ? 'auto' : 'smooth' });
    });
  });
  const tabIc = {
    recipes: '<svg viewBox="0 0 24 24"><path d="M6 12h4M8 10v4M15 11h.01M18 13h.01M7 6h10a5 5 0 0 1 5 5v2a5 5 0 0 1-9 3h-2a5 5 0 0 1-9-3v-2a5 5 0 0 1 5-5z"/></svg>',
    mech: '<svg viewBox="0 0 24 24"><path d="M12 3v4M12 17v4M3 12h4M17 12h4M5.6 5.6l2.8 2.8M15.6 15.6l2.8 2.8M5.6 18.4l2.8-2.8M15.6 8.4l2.8-2.8"/></svg>',
  };

  // tiny poster for a Discover game (generated colours, no third-party images)

  // order for "best of the web": hand-picked first, then covered games newest first, then live ones

  // ---------- home: this week in vibe gaming. Media first, picked by hand, creators credited. ----------
  // all-time best: jam winners and the vibe-coded games that drew the most attention (see notes for sources)
  // hand-picked lists live in curation.js (shared with tools/build_guides.py)
  const BEST = window.PB_CURATION?.best || [];
  const SHOWCASE = window.PB_CURATION?.showcase || [];
  // Games first (like the big game platforms): a slim "describe a game" bar, then the hero, then the rails.
  // Hero = a big stage that cycles through this week's picks + an "up next" list of the others. Title and credits sit
  // under the picture, never on it (covers often carry their own title). A card grows into the stage,
  // and the stage grows into the game page (View Transitions where the browser has them; a plain swap elsewhere).
  const HERO_SKIP = new Set(window.PB_CURATION?.heroSkip || []);
  const vt = fn => (document.startViewTransition && !CALM ? document.startViewTransition(fn) : (fn(), null));
  function bindHero3(list, picks, whyOf) {
    const stage = $('#hxStage'), hand = $('#hxHand'); if (!stage || !hand) return;
    let c = 0;
    const kick = d => picks.includes(d) ? 'This week’s pick' : 'All-time best';
    const drawStage = () => {
      const d = list[c], pi = picks.indexOf(d);
      stage.href = gLink(d); stage.setAttribute('aria-label', d.title); stage.style.cssText = calm(d);
      stage.innerHTML = `<span class="hx3-media"><img class="hx3-art" src="${esc(d.cover)}" alt="" decoding="async" referrerpolicy="no-referrer" onerror="this.remove()">
          <span class="hx3-play" aria-hidden="true">${playIco}</span>
          <i class="hx3-bar" aria-hidden="true"><i></i></i></span>
        <span class="hx3-meta">
          <span class="hx3-line"><b data-noi18n>${esc(d.title)}</b><span class="chip ${pi > -1 ? 'hot' : ''}">${kick(d)}</span></span>
          <span class="ft-by">${d.creator ? crAva(d.creator) : ''}<span data-noi18n>${esc(d.creator || host(d.url))}</span>${d.genre ? `<span class="dim">${esc(d.genre)}</span>` : ''}</span>
          <span class="hx3-why" data-noi18n>${esc((pi > -1 && whyOf(d)) || d.note || '')}</span>
        </span>`;
      if (I18N) I18N.apply(stage);
      $('.hx3-bar i', stage).addEventListener('animationend', () => { if (stage.isConnected) go(c + 1); });
    };
    const drawHand = () => {
      const rest = list.map((d, i) => ({ d, i })).filter(x => x.i !== c);
      const order = [...rest.filter(x => x.i > c), ...rest.filter(x => x.i < c)].slice(0, 4);
      hand.innerHTML = `<span class="hx3-next">Up next</span>` + order.map(({ d, i }, k) => `<button class="hx3-card" data-i="${i}" style="--k:${k};${calm(d)}" aria-label="${esc(d.title)}"><span class="hx3-thumb"><img src="${esc(d.cover)}" alt="" decoding="async" referrerpolicy="no-referrer" onerror="this.remove()"></span><span class="hx3-card-t"><b data-noi18n>${esc(d.title)}</b><span class="hx3-card-by" data-noi18n>${esc(d.creator || host(d.url))}</span><span class="hx3-card-k">${kick(d)}</span></span></button>`).join('');
      if (I18N) I18N.apply(hand);
    };
    // a card flies into the stage: the card's picture and the new stage picture share one view-transition name
    const go = (i, fromCard) => {
      i = (i + list.length) % list.length; if (i === c) return;
      const card = fromCard || $(`.hx3-card[data-i="${i}"]`, hand), img = card && $('img', card);
      if (img) img.style.viewTransitionName = 'hx-art';
      const t = vt(() => { c = i; drawStage(); drawHand(); const a = $('.hx3-art', stage); if (a && img) a.style.viewTransitionName = 'hx-art'; });
      const clear = () => { const a = $('.hx3-art', stage); if (a) a.style.viewTransitionName = ''; };
      if (t) t.finished.then(clear, clear); else clear();
    };
    hand.addEventListener('click', e => { const b = e.target.closest('.hx3-card'); if (b) go(+b.dataset.i, b); });
    // the stage grows into the game page
    stage.addEventListener('click', e => {
      if (e.metaKey || e.ctrlKey || e.shiftKey || !document.startViewTransition || CALM) return;
      e.preventDefault();
      const a = $('.hx3-art', stage), href = stage.getAttribute('href');
      if (a) a.style.viewTransitionName = 'game-art';
      window.__vtArt = true;
      vt(() => new Promise(res => { addEventListener('hashchange', () => setTimeout(res, 20), { once: true }); location.hash = href; setTimeout(res, 800); }));
    });
    drawStage(); drawHand();
  }
  // ---------- home layout trial (2026-12-02): A = make-first (like Higgsfield's game page), B = big playable card + make strip (like Remix).
  // Picked with ?home=a|b|now (remembered in this browser). The live default stays the current home until one is chosen.
  // A local-only switch in the corner flips between them for review.
  const HOME_KEY = 'pb-home';
  const homeVariant = () => {
    const q = (location.search.match(/[?&]home=(a|b|now|v4|v5)\b/) || [])[1];
    if (q) try { localStorage.setItem(HOME_KEY, q); } catch {}
    const v = q || (() => { try { return localStorage.getItem(HOME_KEY); } catch { return null; } })();
    return v === 'a' || v === 'b' || v === 'now' || v === 'v4' ? v : 'v5';
  };
  const homeSwitch = v => !LOCAL ? '' : `<div class="hv-switch" role="group" aria-label="Home layout (local preview)" data-noi18n><span>Home</span>${[['v5', 'V5'], ['v4', 'V4'], ['now', 'Old']].map(([k, t]) => `<button data-hv="${k}" class="${k === v ? 'on' : ''}">${t}</button>`).join('')}</div>`;
  const bindHomeSwitch = () => { $$('[data-hv]').forEach(b => b.addEventListener('click', () => { try { localStorage.setItem(HOME_KEY, b.dataset.hv); } catch {} history.replaceState(null, '', location.pathname + location.hash); scrollTo(0, 0); home(); })); };

  // the make box shared by A and B: genre picks fill in a written prompt; the idea goes to the studio like the Create page
  const homeMake = ({ id, tiles = 'tall', rows = 2 }) => `
    <form class="hk hk-${tiles}" id="${id}" aria-label="Make a game">
      <div class="hk-genres" role="list">${STARTER_GENRES.map(g => `<button type="button" role="listitem" class="hk-g" data-genre="${g.id}" data-noi18n><span class="hk-gi" style="--gc:${GENRE_COLOR[g.id] || '#333'}"><img src="${tiles === 'glass' ? `assets/v4/genre/${g.id}-sm.webp` : g.img}" alt="" loading="lazy" decoding="async"></span><span class="hk-gn">${esc(ZH ? g.name[1] : g.name[0])}</span></button>`).join('')}</div>
      <div class="hk-box">
        <textarea class="hk-idea" rows="${rows}" maxlength="4000" placeholder="Describe a game you want to play…" aria-label="Describe a game you want to play"></textarea>
        <div class="hk-row">
          <span class="hk-pick" hidden data-noi18n></span>
          <button type="button" class="btn hk-surprise" data-surprise><svg viewBox="0 0 24 24" aria-hidden="true"><path d="M16 3h5v5M4 20L21 3M21 16v5h-5M15 15l6 6M4 4l5 5"/></svg><span>Surprise me</span></button>
          <button class="btn btn-accent hk-go" type="submit"><span>${tiles === 'glass' ? 'Create game' : 'Make it'}</span><svg viewBox="0 0 24 24" aria-hidden="true"><path d="M5 12h14M13 6l6 6-6 6"/></svg></button>
        </div>
      </div>
      <p class="hk-note">${CREATE_API ? 'Planning is free. You see the price before anything is made.' : 'Free asset makers, open templates and game feel.'}</p>
    </form>`;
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
  function bindHomeMake(form, typing) {
    if (!form) return;
    const idea = $('.hk-idea', form), pick = $('.hk-pick', form);
    if (typing) typePlaceholder(idea);
    let orient = 'portrait';
    const choose = g => {
      $$('.hk-g', form).forEach(b => b.classList.toggle('on', b.dataset.genre === g?.id));
      if (!g) { pick.hidden = true; orient = 'portrait'; return; }
      idea.value = ZH ? g.prompt[1] : g.prompt[0];
      orient = g.orient || 'portrait';
      pick.hidden = false;
      pick.innerHTML = `${esc(ZH ? g.name[1] : g.name[0])}<button type="button" aria-label="${ZH ? '清除' : 'Clear'}">×</button>`;
      idea.focus(); idea.setSelectionRange(idea.value.length, idea.value.length);
    };
    form.addEventListener('click', e => {
      const g = e.target.closest('.hk-g'); if (g) { choose(STARTER_GENRES.find(x => x.id === g.dataset.genre)); return; }
      if (e.target.closest('.hk-pick button')) { idea.value = ''; choose(null); idea.focus(); return; }
      if (e.target.closest('[data-surprise]')) choose(STARTER_GENRES[Math.floor(Math.random() * STARTER_GENRES.length)]);
    });
    idea.addEventListener('keydown', e => { if (e.key === 'Enter' && (e.metaKey || e.ctrlKey)) form.requestSubmit(); });
    form.addEventListener('submit', e => {
      e.preventDefault();
      const v = idea.value.trim(); if (!v) { idea.focus(); form.classList.remove('nudge'); void form.offsetWidth; form.classList.add('nudge'); return; }
      if (!CREATE_API) { location.hash = '#/create'; return; }
      try { sessionStorage.setItem('pb-create-seed', JSON.stringify({ platform: 'both', orientation: orient, mode: 'arcade', idea: v })); } catch {}
      track('create/home-start', 'both', true);
      location.hash = '#/create/studio';
    });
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
  async function fillProjects(el) {
    if (!el) return;
    const list = (await readProjects()).filter(p => p.versions?.length || p.title).slice(0, 3);
    if (!el.isConnected || !list.length) return;
    el.hidden = false;
    el.innerHTML = `<div class="hp-head"><h2>${ZH ? '接着做' : 'Pick up where you left off'}</h2><a class="link" href="#/create/studio">${ZH ? '我的游戏' : 'My games'}</a></div>
      <div class="hp-row">${list.map(p => `<a class="hp-card" href="#/create/studio/${esc(p.id)}" style="--h:${hueOf(p.id)}" data-noi18n><span class="hp-art"><b>${esc((p.title || '?')[0].toUpperCase())}</b></span><span class="hp-t"><b>${esc(p.title || (ZH ? '未命名游戏' : 'Untitled game'))}</b><span>${ZH ? `${p.versions?.length || 0} 个版本` : `${p.versions?.length || 0} ${p.versions?.length === 1 ? 'version' : 'versions'}`} · ${ago(p.updated)}</span></span></a>`).join('')}
      <a class="hp-card hp-new" href="#/create/studio"><span class="hp-art"><svg viewBox="0 0 24 24" aria-hidden="true"><path d="M12 5v14M5 12h14"/></svg></span><span class="hp-t"><b>New game</b><span>${ZH ? '从一句话开始' : 'Start from one sentence'}</span></span></a></div>`;
    if (I18N) I18N.apply(el);
  }

  // the rails under both layouts (real data only; nothing invented)
  const homeRails = ({ made = true } = {}) => {
    const issue = WEEKS[0];
    const picks = issue ? issue.games.map(p => p.d) : [];
    const best = BEST.map(t => DISC.find(d => d.title === t)).filter(d => d && !picks.includes(d));
    const rec = recentGames().slice(0, 12);
    const newest = [...DISC].sort(byNew).filter(d => !picks.includes(d) && !best.includes(d)).slice(0, 18);
    const fresh = [...newest.filter(d => d.cover), ...newest.filter(d => !d.cover)].slice(0, 12);
    const seen = new Set([...picks, ...best, ...fresh].map(d => d.url));
    const newCover = c => c.games.some(g => !seen.has(g.url) && g.cover) ? 1 : 0;
    const follow = CREATORS.filter(c => c.games.some(g => !seen.has(g.url) && (g.cover || g.embeddable))).sort((x, y) => newCover(y) - newCover(x) || y.games.length - x.games.length).slice(0, 10);
    return `
      ${made && MADE.length ? rail({ title: 'Made with Gamie', sub: 'Each one started as a single sentence. Open it to play and read the prompt.', cls: 'made', items: MADE.map(madePromptCard).join('') }) : ''}
      ${rec.length ? rail({ title: 'Continue playing', href: '#/library', more: 'Your library', items: rec.map(gcard).join('') }) : ''}
      ${picks.length ? rail({ title: 'This week’s picks', badge: issue ? ` <span class="chip">#${issue.no}</span>` : '', href: issue ? `#/week/${issue.id}` : '#/weeks', more: 'Read the issue', items: picks.map(gcard).join('') }) : ''}
      ${best.length ? rail({ title: 'All-time best', href: '#/play', more: `All ${DISC.length}`, items: best.map(gcard).join('') }) : ''}
      ${rail({ title: 'New this week', href: '#/play', more: `All ${DISC.length}`, items: fresh.map(gcard).join('') })}
      ${rail({ title: 'Creators to follow', href: '#/creators', more: `All ${CREATORS.length}`, cls: 'cr', items: follow.map((c, i) => crcard(c, i, seen)).join('') })}
      <section class="section">
        <div class="sec-head"><div><h2>Browse by genre</h2></div><a class="link" href="#/play">All ${DISC.length} games</a></div>
        <div class="gtiles">${genreTiles(8)}</div>
      </section>`;
  };
  // a Gamie game card that also shows the sentence it was made from
  const madePromptCard = (m, i = 0) => `
    <article class="card dcard gcard mpc rv" style="--d:${Math.min(i, 8) * 30}ms" data-noi18n>
      <a class="dlink" href="#/made/${m.id}" aria-label="${esc(m.title)}: ${ZH ? '玩' : 'play'}">
        <div class="media has-cover"><img class="cover" src="made/covers/${m.id}-art.webp" alt="" loading="lazy" decoding="async"><div class="scan"></div>
          <div class="top"><span><span class="chip">${m.kind}</span></span><span></span></div>
          <span class="playbtn" aria-hidden="true">${playIco}</span>
        </div>
      </a>
      <div class="gmeta"><h3>${esc(m.title)}</h3><p class="mpc-p"><span>${ZH ? '提示词' : 'Prompt'}</span>${esc(m.prompt)}</p></div>
    </article>`;

  // ---------- home v5 (2026-12-02): like a studio app. Sidebar on the left (index.html), the make box on the right:
  // a row of genre characters fused to the box, a game wallpaper behind it, then Explore / My games. ----------
  // genre pictures: art from our own games for now (distinct characters per genre are queued as generated art)
  const GENRE_ART = { racing: 'sunset-coast-gp', driving: 'neon-fare', shooter: 'yard-siege', platformer: 'moss-hop', puzzle: 'prism-garden', rhythm: 'neon-lanes' };
  // each genre is a 3D toy sticker from the same Blender set as the coin and the mascot
  const GENRE_STK = { racing: 'racer', shooter: 'blaster', platformer: 'platform', puzzle: 'puzzle', rhythm: 'note', driving: 'taxi' };
  const charImg = id => STK(GENRE_STK[id] || 'racer');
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
  const cardHud = h => ({
    nitro: '<span class="ic-hud ic-nitro"><i></i><i></i><i></i><b>NITRO</b></span>',
    map: '<span class="ic-hud ic-map"><i></i></span>',
    hearts: `<span class="ic-hud ic-hearts">${PIX('heart', 2)}${PIX('heart', 2)}${PIX('heart-empty', 2)}</span>`,
    stack: '<span class="ic-hud ic-stack"><i></i><b>×64</b></span>',
    ammo: '<span class="ic-hud ic-ammo"><i></i><b>30</b></span>',
    eq: '<span class="ic-hud ic-eq"><i></i><i></i><i></i><i></i><i></i></span>',
  })[h] || '';
  const introCart = (c, i) => `<button class="iw-cart ic-${c.id}" data-cart="${c.id}" style="--i:${i};--lift:${[44, 16, 2, 2, 16, 44][i]}px" aria-label="${esc(ZH ? c.k[1] + c.n[1] : c.k[0] + ' ' + c.n[0])}"><span class="iw-shell" aria-hidden="true"><i class="iw-led"></i></span><span class="iw-label" aria-hidden="true"><img src="assets/intro/char-${c.id}.webp" alt="" loading="lazy" onerror="this.remove()"></span><span class="iw-k" aria-hidden="true">${ZH ? c.k[1] : c.k[0]}</span><b class="iw-n" aria-hidden="true">${ZH ? c.n[1] : c.n[0]}</b></button>`;
  const introCard = (c, i) => `<button class="ic ic-${c.id}" data-card="${c.id}" style="--i:${i};--lift:${Math.round((i - 2.5) ** 2 * 9)}px" aria-label="${esc(ZH ? c.k[1] + c.n[1] : c.k[0] + ' ' + c.n[0])}">
      <span class="ic-bg" aria-hidden="true"><span class="ic-pat"></span><img class="ic-char" src="assets/intro/char-${c.id}.webp" alt="" loading="lazy" onerror="this.classList.add('missing')"></span>
      <span class="ic-k">${ZH ? c.k[1] : c.k[0]}</span><b class="ic-n">${ZH ? c.n[1] : c.n[0]}</b><span class="ic-badge">${ZH ? c.badge[1] : c.badge[0]}</span>
      <span class="ic-go">${ZH ? '用它开做 ▶' : 'START ▶'}</span>
    </button>`;
  // the 3D room shared by the home and the intro: 3D draws the world, pixel art only draws the HUD on top
  function bindRoom(room) {
    if (!room) return;
    const tilt = e => { const r = room.getBoundingClientRect(); if (e.clientY > r.bottom + 40 || e.clientY < r.top - 40) return; room.style.setProperty('--px', ((e.clientX - r.left) / r.width - .5).toFixed(3)); room.style.setProperty('--py', ((e.clientY - r.top) / r.height - .5).toFixed(3)); };
    if (!CALM) { addEventListener('pointermove', tilt, { passive: true }); const off = () => { removeEventListener('pointermove', tilt); removeEventListener('hashchange', off); }; addEventListener('hashchange', off); }
    room.querySelectorAll('.ig-coin').forEach(c => c.addEventListener('click', () => {
      if (c.classList.contains('got')) return;
      c.classList.add('got'); burst(c, ['coin', 'star'], 8);
      let n = 0; try { n = (+localStorage.getItem('pb-coins') || 0) + 1; localStorage.setItem('pb-coins', n); } catch {}
      dispatchEvent(new CustomEvent('gamie:coin', { detail: { total: n } }));
      setTimeout(() => c.classList.remove('got'), 6000);
    }));
  }

  // the intro hero: a voxel world that builds itself from what you type (world.js, loaded on demand with three.js).
  // The island is a toy that shows the idea; MAKE IT / PRESS START hands the sentence to the real maker on the home page.
  function introWorld(T, toHome) {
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
    const typeInto = (text, done) => {
      const job = ++typingJob; input.value = ''; sync(); let i = 0; const chars = [...text];
      const step = () => { if (job !== typingJob || !hero.isConnected) return; input.value = chars.slice(0, ++i).join(''); sync(); if (i < chars.length) setTimeout(step, CALM ? 0 : (ZH ? 120 : 45) + Math.random() * 40); else if (done) done(); };
      setTimeout(step, 200);
    };
    const cardOf = el => INTRO_CARDS.find(x => x.id === (el && el.dataset.cart));
    const ideaOf = el => { const c = cardOf(el); return c ? (ZH ? c.idea[1] : c.idea[0]) : ''; };
    const demo = () => {
      if (touched || !hero.isConnected || !world) return; demoOn = true;
      const el = carts[demoIdx++ % carts.length]; mark(el);
      typeInto(ideaOf(el), () => { if (!demoOn) return; world.finish(); demoTimer = setTimeout(() => { if (!demoOn) return; world.reset(); demo(); }, 5600); });
    };
    const stopDemo = () => { demoOn = false; clearTimeout(demoTimer); typingJob++; };
    const take = () => { if (touched) return; touched = true; if (demoOn) { stopDemo(); input.value = ''; sync(); if (world) world.reset(); mark(null); } };
    input.addEventListener('focus', take);
    input.addEventListener('input', () => { take(); stopDemo(); mark(null); sync(); });
    carts.forEach(el => el.addEventListener('click', () => {
      touched = true; stopDemo(); mark(el); el.classList.remove('ins'); void el.offsetWidth; el.classList.add('ins');
      track('intro/cart', el.dataset.cart, true); if (world) world.reset(); typeInto(ideaOf(el), () => { if (world) world.finish(); });
    }));
    const go = () => {
      // pressed while a cartridge is mid-demo or mid-typing: hand over its whole sentence, not the half-typed one
      if (lastCart && ideaOf(lastCart).startsWith(input.value) && input.value.length < ideaOf(lastCart).length) { typingJob++; input.value = ideaOf(lastCart); sync(); }
      const v = input.value.trim(), c = cardOf(lastCart), genre = c && v === (ZH ? c.idea[1] : c.idea[0]) ? c.genre : '';
      track('intro/pill', v ? (c ? 'cart-' + c.id : 'idea') : 'empty', true);
      if (!v || !world || CALM) { toHome(v, genre); return; }
      stopDemo(); const was = world.built; world.finish(); setTimeout(() => toHome(v, genre), was ? 0 : 1100);
    };
    $('#ihPill').addEventListener('submit', e => { e.preventDefault(); go(); });
    $('#iwStart').addEventListener('click', go);
    import('./world.js?v=4').then(m => {
      if (!hero.isConnected) return;
      world = m.mount(hero, {
        calm: CALM,
        band: () => { const r = el => el.getBoundingClientRect(), h = r(hero), top = r($('.iw-top', hero)), dock = r($('.iw-dock', hero)), st = r($('#iwStart')); return { flat: [top.bottom - h.top + 8, dock.top - h.top - 8], built: [st.bottom - h.top + 8, dock.top - h.top - 8] }; },
        onCount: n => { countEl.textContent = String(n).padStart(3, '0'); },
        onTheme: name => { worldEl.textContent = name; },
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
          <div class="in-head"><span class="in-k">STAGE 03 · ${T('GAME WALL', '作品墙')}</span><h2 id="gwH">${T('Get inspired.', '找找灵感。')}</h2><p>${T('The top row was made on Gamie. The bottom row was made by creators with other AI tools, credited to them. Tap one to play.', '上面一排是在 Gamie 上做的；下面一排是创作者用其他 AI 工具做的，署的是他们的名字。点一张就能玩。')}</p></div>
          ${row(madeRow, 'gw-a', T('MADE ON GAMIE', '在 GAMIE 上做的'))}
          ${row(comm, 'gw-b', T('FROM CREATORS · OTHER AI TOOLS', '来自创作者 · 其他 AI 工具'))}
          <div class="gw-more"><a class="in-ghost" href="#/discover">${T('See all games', '看全部游戏')}<span aria-hidden="true">›</span></a></div>
        </section>`;
  }

  function introPage() {
    heroStages.forEach(x => x.destroy()); heroStages = [];
    const demos = INTRO_DEMO.map(id => MADE.find(m => m.id === id)).filter(Boolean);
    const T = (en, zh) => (ZH ? zh : en);
    const step = (n, ic, h, p) => `<li class="in-step"><span class="in-step-n">${n}</span><span class="in-step-ic">${PIX(ic, 3)}</span><b>${h}</b><p>${p}</p></li>`;
    app.innerHTML = `
      <section class="intro" data-noi18n>
        <div class="iw" id="iw">
          <div class="iw-fx" aria-hidden="true"></div>
          <div class="iw-hud" aria-hidden="true"><span><i>1UP</i>${T('BLOCKS', '方块')} <b id="iwCount">000</b></span><span>${T('WORLD', '世界')} <b id="iwWorld">1-1</b></span></div>
          <div class="iw-top">
            <span class="in-k">GAMIE · ${T('AI GAME STUDIO', 'AI 游戏工作室')}</span>
            <h1 class="iw-title">${T('<span>Type a sentence.</span><span>Play the game.</span>', '<span>写一句话，</span><span>玩到一个游戏。</span>')}</h1>
            <p class="iw-sub">${T('Gamie turns your idea into a small web game you can play, change and share. No code. Nothing to install.', 'Gamie 把你的点子变成一个能玩、能改、能分享的网页小游戏。不用写代码，也不用安装。')}</p>
          </div>
          <button class="iw-start" id="iwStart" type="button" tabindex="-1"><span>▶ ${T('PRESS START', '按开始')}</span></button>
          <div class="iw-dock">
            <form class="ih-pill" id="ihPill"><input id="ihIdea" maxlength="400" autocomplete="off" placeholder="${T('Start typing… every letter drops a block', '开始打字…每个字都会落下方块')}" aria-label="${T('Describe a game you want to play', '描述一个你想玩的游戏')}"><button class="h5-send" type="submit"><span>${T('MAKE IT', '开做')}</span><svg viewBox="0 0 24 24" aria-hidden="true"><path d="M8 5l11 7-11 7z"/></svg></button></form>
            <p class="ih-hint">${T('Type to build · or pick a cartridge', '打字就会搭起来 · 也可以挑一张卡带')}</p>
          </div>
          <div class="iw-hand">${INTRO_CARDS.map(introCart).join('')}</div>
          <a class="in-ghost iw-play" href="#introPlay" data-introscroll>${T('Play one first', '先玩一个')}<span aria-hidden="true">↓</span></a>
        </div>

        <section class="in-sec" id="introPlay">
          <div class="in-head"><span class="in-k">STAGE 01 · ${T('PLAY ONE NOW', '现在就玩')}</span><h2>${T('This came from one sentence.', '这只是一句话做出来的。')}</h2><p>${T('Each game here was made on Gamie from the prompt beside it. Press start and play it in this page.', '这里的每个游戏都是在 Gamie 上，用旁边那句提示词做出来的。按开始，就在这一页里玩。')}</p></div>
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
          <div class="in-head"><span class="in-k">STAGE 02 · ${T('WHAT YOU CAN MAKE', '能做出什么')}</span><h2>${T('What you can make.', '能做出什么。')}</h2></div>
          ${(() => {
            const sc = MADE.find(x => x.id === 'sunset-coast-gp'), nl = MADE.find(x => x.id === 'neon-lanes'), mh = MADE.find(x => x.id === 'moss-hop');
            const art = (k, fb) => `<img class="cap-shot" src="assets/intro/cap-${k}.webp" alt="" loading="lazy" onerror="this.onerror=null;this.src='${fb}'">`;
            const edit = T('Make the road smooth asphalt with red and white kerbs, and add a beach along one side.', '把路面换成平整的柏油路，弯道加红白路肩，再在一侧加一片海滩。');
            const row = (k, n, kick, h, p, tags, vis) => `<article class="cap cap-${k}"><div class="cap-copy"><span class="in-k">0${n} · ${kick}</span><h3>${h}</h3><p>${p}</p><div class="cap-tags">${tags.map(t => `<span>${t}</span>`).join('')}</div></div><div class="cap-vis" aria-hidden="true">${vis}</div></article>`;
            return [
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
            ].join('');
          })()}
        </section>
        ${introWall(T)}
        <section class="in-sec">
          <div class="in-head"><span class="in-k">STAGE 04 · ${T('HOW IT WORKS', '怎么用')}</span><h2>${T('Three steps. No code.', '三步，不用写代码。')}</h2></div>
          <ol class="in-steps">
            ${step(1, 'dice', T('Describe it', '说出你的点子'), T('Pick a genre or write your own idea in a sentence or two.', '选一个类型，或者用一两句话写下你自己的点子。'))}
            ${step(2, 'puzzle', T('Check the plan', '先看方案'), T('Gamie plans the game first. Planning is free, and you see the price before anything is made.', 'Gamie 会先出一个方案。出方案不花钱，做之前你就能看到价格。'))}
            ${step(3, 'gamepad', T('Play, change, share', '玩、改、分享'), T('Play it in your browser, ask for changes in plain words, then share the link.', '直接在浏览器里玩，用大白话提修改，再把链接发给朋友。'))}
          </ol>
        </section>

        <section class="in-sec in-mcp">
          <div><span class="in-k">${T('FOR AGENT USERS', '给用 AI 助手的人')}</span><h3>${T('Already working in an AI agent?', '已经在用 AI 助手写代码？')}</h3><p>${T('Use Gamie MCP to build games from Claude, Cursor or any MCP client. Free and open source.', '用 Gamie MCP，在 Claude、Cursor 或任何支持 MCP 的工具里做游戏。免费、开源。')}</p></div>
          <a class="in-ghost" href="#/mcp">${T('Set up MCP', '设置 MCP')}<span aria-hidden="true">›</span></a>
        </section>

        <section class="h5-end in-end">
          <div class="h5-end-stage" aria-hidden="true"><canvas></canvas></div>
          <div class="h5-end-in"><span class="hud-k">${T('YOUR TURN', '轮到你了')}</span><b>${T('What game would you make?', '你会做一个什么游戏？')}</b><a class="h5-send" href="#/"><span>${T('MAKE A GAME', '开做')}</span><svg viewBox="0 0 24 24" aria-hidden="true"><path d="M8 5l11 7-11 7z"/></svg></a></div>
        </section>
      </section>`;
    if (window.GamieArcade) heroStages.push(GamieArcade.stage($('.in-end .h5-end-stage canvas'), { mode: 'strip', seed: 9 }));
    const toHome = (idea, genre) => { try { if (idea) sessionStorage.setItem('pb-home-idea', idea); if (genre) sessionStorage.setItem('pb-home-genre', genre); } catch {} location.hash = '#/'; };
    introWorld(T, toHome);
    // the wall only drifts while it is on screen
    const gw = $('.gw'); if (gw && 'IntersectionObserver' in window) { gw.classList.add('gw-off'); new IntersectionObserver(es => gw.classList.toggle('gw-off', !es[0].isIntersecting)).observe(gw); }
    const typeIn = el => { const t = el.dataset.type || ''; if (CALM) { el.textContent = t; return; } let i = 0; el.classList.add('typing'); const step = () => { el.textContent = t.slice(0, ++i); if (i < t.length) setTimeout(step, 16); else el.classList.remove('typing'); }; step(); };
    const capIO = new IntersectionObserver(es => es.forEach(e => { if (e.isIntersecting) { capIO.unobserve(e.target); e.target.closest('.cap')?.classList.add('in'); typeIn(e.target); } }), { threshold: .5 });
    $$('.cap [data-type]').forEach(el => capIO.observe(el));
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
      if (e.target.closest('[data-introscroll]')) { e.preventDefault(); $('#introPlay').scrollIntoView({ behavior: CALM ? 'auto' : 'smooth', block: 'start' }); }
    });
  }

  function homeV5() {
    const order = ['racing', 'shooter', 'platformer', 'puzzle', 'rhythm', 'driving'];
    const tabs = order.map(id => STARTER_GENRES.find(g => g.id === id)).filter(Boolean);
    app.innerHTML = `
      <section class="h5">
        <div class="h5-hero">
          <div class="h5-scene" aria-hidden="true"><canvas class="h5-stage"></canvas></div>
          <div class="ah-hud" data-noi18n><span class="ah-1up"><i>1UP</i><b id="ahName">${ZH ? '玩家' : 'PLAYER'}</b><span class="ah-coins" id="ahCoins" title="${ZH ? '点画面里的金币收集' : 'Click the coins in the scene to collect them'}"><img src="${STK('coin')}" alt="">×<b>${String((() => { try { return +localStorage.getItem('pb-coins') || 0; } catch { return 0; } })()).padStart(3, '0')}</b></span></span><span class="ah-cr" id="ahCredit"><span class="ah-blink">${ZH ? '投币开始' : 'INSERT COIN'}</span></span></div>
          <div class="h5-in">
            <h1 class="h5-title"><span>Type an idea. Play it in minutes.</span></h1>
            <form class="h5-make" id="h5Make" aria-label="Make a game">
              <div class="h5-gs" role="tablist" aria-label="${ZH ? '游戏类型' : 'Genre'}">${tabs.map(g => `<button type="button" role="tab" class="h5-tab" data-genre="${g.id}" aria-selected="false" data-noi18n style="--c:${GENRE_COLOR[g.id]}"><span class="h5-gi">${PIX(GENRE_STK[g.id], 2)}</span><span class="h5-tn">${esc(ZH ? g.name[1].replace(/^3D /, '') : GENRE_CAP[g.id])}</span></button>`).join('')}</div>
              <div class="h5-box">
                <img class="h5-buddy" id="h5Buddy" src="${STK('mascot')}" alt="" width="96" height="88">
                <textarea class="h5-idea" rows="2" maxlength="4000" placeholder="Describe a game you want to play…" aria-label="Describe a game you want to play"></textarea>
                <div class="h5-row">
                  <span class="h5-pick" hidden data-noi18n></span>
                  <button type="button" class="h5-chip h5-dice" data-surprise><img src="${STK('dice')}" alt=""><span>Surprise me</span></button>
                  <button type="button" class="h5-chip" data-plat aria-pressed="false"><img src="${STK('phone')}" alt=""><span>Phone first</span></button>
                  <button class="h5-send" type="submit"><span>${ZH ? '开做' : 'MAKE IT'}</span><svg viewBox="0 0 24 24" aria-hidden="true"><path d="M8 5l11 7-11 7z"/></svg></button>
                </div>
              </div>
            </form>
            <ol class="h5-steps" aria-label="${ZH ? '怎么开始' : 'How to start'}"><li data-step="1"><i>1</i>${ZH ? '选一个类型' : 'Pick a genre'}</li><li data-step="2"><i>2</i>${ZH ? '写下你的点子' : 'Describe your game'}</li><li data-step="3"><i>3</i>${ZH ? '按「开做」' : 'Press MAKE IT'}</li></ol>
            <a class="h5-mcp" href="#/mcp"><span>Or build it in your own agent with</span><b><img src="brand/favicon.svg" alt="" width="16" height="16">Gamie MCP</b><svg viewBox="0 0 24 24" aria-hidden="true"><path d="M9 6l6 6-6 6"/></svg></a>
          </div>
        </div>
        <section class="hp h5-proj" id="hmProjects" hidden></section>
        <div class="h5-ex">
          <div class="h5-extabs" role="tablist"><button class="on" role="tab" aria-selected="true" data-ex="explore">Explore</button><button role="tab" aria-selected="false" data-ex="mine">My games</button></div>
          <div class="h5-exbar">
            <button class="h5-search" data-search><svg viewBox="0 0 24 24" aria-hidden="true"><circle cx="11" cy="11" r="7"/><path d="M20 20l-3.5-3.5"/></svg><span>Search</span></button>
            <span class="sp"></span>
            <a class="h5-sel" href="#/play"><svg viewBox="0 0 24 24" aria-hidden="true"><path d="M4 5h6v6H4zM14 5h6v6h-6zM4 15h6v4H4zM14 15h6v4h-6z"/></svg><span>All categories</span></a>
          </div>
          <div id="h5Body">${homeShelves()}</div>
          <section class="h5-end">
            <div class="h5-end-stage" aria-hidden="true"><canvas></canvas></div>
            <div class="h5-end-in"><span class="hud-k">${ZH ? '轮到你了' : 'YOUR TURN'}</span><b>${ZH ? '有个点子？把它做成游戏。' : 'Got an idea? Make it a game.'}</b><button type="button" class="h5-send" data-totop><span>${ZH ? '开做' : 'MAKE A GAME'}</span><svg viewBox="0 0 24 24" aria-hidden="true"><path d="M8 5l11 7-11 7z"/></svg></button></div>
          </section>
        </div>
      </section>${homeSwitch('v5')}`;
    heroStages.forEach(x => x.destroy()); heroStages = [];
    if (window.GamieArcade) { heroStages.push(GamieArcade.stage($('.h5-stage'), { typing: () => !!document.activeElement?.classList.contains('h5-idea') })); heroStages.push(GamieArcade.stage($('.h5-end-stage canvas'), { mode: 'strip', seed: 5 })); }
    $('[data-totop]')?.addEventListener('click', () => { scrollTo({ top: 0, behavior: CALM ? 'auto' : 'smooth' }); setTimeout(() => $('.h5-idea')?.focus({ preventScroll: true }), CALM ? 0 : 450); });
    if (CREATE_API) loadCloud().then(async cloud => { if (!cloud) return; await cloud.ready; const u = cloud.user; if (!u) return; const n = acctName(u); if (n && $('#ahName')) $('#ahName').textContent = n.toUpperCase(); if ($('#ahCredit')) $('#ahCredit').innerHTML = `<i>${ZH ? '余额' : 'CREDIT'}</i><b>${fmtN(u.balance ?? 0)}</b>`; });
    const form = $('#h5Make'), idea = $('.h5-idea', form), pick = $('.h5-pick', form);
    let orient = 'portrait', platform = 'both';
    typePlaceholder(idea);
    const syncText = () => form.classList.toggle('has-text', idea.value.trim().length > 3);
    idea.addEventListener('input', () => { heroStages[0]?.hop(); syncText(); });
    const onCoin = e => { const b = $('#ahCoins b'), c = $('#ahCoins'); if (!b) return removeEventListener('gamie:coin', onCoin); b.textContent = String(e.detail.total).padStart(3, '0'); c.classList.remove('bump'); void c.offsetWidth; c.classList.add('bump'); };
    addEventListener('gamie:coin', onCoin);
    setTimeout(() => { let gid = null, iv = null; try { gid = sessionStorage.getItem('pb-home-genre'); iv = sessionStorage.getItem('pb-home-idea'); sessionStorage.removeItem('pb-home-genre'); sessionStorage.removeItem('pb-home-idea'); } catch {} const g = gid && STARTER_GENRES.find(x => x.id === gid); if (g) choose(g); if (iv) idea.value = iv; if (g || iv) { syncText(); idea.focus({ preventScroll: true }); } }, 0);
    const choose = g => {
      $$('.h5-tab', form).forEach(b => { const on = b.dataset.genre === g?.id; b.classList.toggle('on', on); b.setAttribute('aria-selected', on); if (on) { b.classList.remove('pop'); void b.offsetWidth; b.classList.add('pop'); } });
      form.classList.toggle('has-pick', !!g);
      if (!g) { pick.hidden = true; orient = 'portrait'; return; }
      idea.value = ZH ? g.prompt[1] : g.prompt[0]; orient = g.orient || 'portrait';
      pick.hidden = false;
      pick.innerHTML = `<img src="${charImg(g.id)}" alt="">${esc(ZH ? g.name[1] : g.name[0])}<button type="button" aria-label="${ZH ? '清除' : 'Clear'}">×</button>`;
      idea.focus(); idea.setSelectionRange(idea.value.length, idea.value.length);
    };
    form.addEventListener('click', e => {
      const t = e.target.closest('.h5-tab'); if (t) { const g = STARTER_GENRES.find(x => x.id === t.dataset.genre); choose(t.classList.contains('on') ? null : g); if (t.classList.contains('on') === false && !g) idea.value = ''; return; }
      if (e.target.closest('.h5-pick button')) { idea.value = ''; choose(null); idea.focus(); return; }
      const dz = e.target.closest('[data-surprise]'); if (dz) { dz.classList.remove('roll'); void dz.offsetWidth; dz.classList.add('roll'); const pool = STARTER_GENRES.filter(g => GENRE_ART[g.id]); choose(pool[Math.floor(Math.random() * pool.length)]); return; }
      const pl = e.target.closest('[data-plat]'); if (pl) { const on = pl.getAttribute('aria-pressed') !== 'true'; pl.setAttribute('aria-pressed', on); platform = on ? 'phone' : 'both'; }
    });
    idea.addEventListener('keydown', e => { if (e.key === 'Enter' && !e.shiftKey && !e.isComposing) { e.preventDefault(); form.requestSubmit(); } });
    form.addEventListener('submit', e => {
      e.preventDefault();
      const v = idea.value.trim(); if (!v) { idea.focus(); form.classList.remove('nudge'); void form.offsetWidth; form.classList.add('nudge'); return; }
      const go = () => { if (!CREATE_API) { location.hash = '#/create'; return; } try { sessionStorage.setItem('pb-create-seed', JSON.stringify({ platform, orientation: platform === 'computer' ? '' : orient, mode: 'arcade', idea: v })); } catch {} track('create/home-start', platform, true); location.hash = '#/create/studio'; };
      if (CALM) return go();
      burst($('.h5-send', form)); $('#h5Buddy')?.classList.add('jump'); heroStages[0]?.jump(); hud(ZH ? '开始做游戏！' : "LET'S BUILD!", 'star');
      setTimeout(go, 750);
    });
    fillProjects($('#hmProjects')); bindHomeSwitch();
    // Explore / My games
    $$('.h5-extabs button').forEach(b => b.addEventListener('click', async () => {
      $$('.h5-extabs button').forEach(x => { x.classList.toggle('on', x === b); x.setAttribute('aria-selected', x === b); });
      const body = $('#h5Body');
      if (b.dataset.ex === 'explore') { body.innerHTML = homeShelves(); hydrate(body); return; }
      const list = await readProjects();
      body.innerHTML = list.length
        ? `<div class="hp-row h5-mine">${list.map(p => `<a class="hp-card" href="#/create/studio/${esc(p.id)}" style="--h:${hueOf(p.id)}" data-noi18n><span class="hp-art"><b>${esc((p.title || '?')[0].toUpperCase())}</b></span><span class="hp-t"><b>${esc(p.title || (ZH ? '未命名游戏' : 'Untitled game'))}</b><span>${ZH ? `${p.versions?.length || 0} 个版本` : `${p.versions?.length || 0} versions`} · ${ago(p.updated)}</span></span></a>`).join('')}</div>`
        : `<div class="h5-empty"><img src="assets/v4/mascot.webp" alt="" width="120"><b>${ZH ? '还没有游戏' : 'No games yet'}</b><span>${ZH ? '在上面写一句话，做出你的第一款。' : 'Write one sentence above to make your first.'}</span></div>`;
    }));
    if (CREATE_API) loadCloud().then(async cloud => { if (!cloud) return; await cloud.ready; const u = cloud.user, h = $('.h5-title span'); if (!u || !h) return; const n = acctName(u); if (n) h.textContent = ZH ? `${n}，今天做什么游戏？` : `What are we making today, ${n}?`; });
  }

  // ---------- home v4 (docs/DESIGN.md): a painted meadow, one question, a glass make box; genre cards; shelves ----------
  const GENRE_COLOR = { racing: 'var(--g-racer)', driving: 'var(--g-city)', shooter: 'var(--g-shooter)', platformer: 'var(--g-platform)', puzzle: 'var(--g-puzzle)', rhythm: 'var(--g-rhythm)', defense: 'var(--g-defense)', runner: 'var(--g-runner)' };
  const GENRE_CAP = { racing: 'Racer', driving: 'City drive', shooter: 'Shooter', platformer: 'Platform', puzzle: 'Puzzle', rhythm: 'Rhythm', defense: 'Defense', runner: 'Runner' };
  const fanCards = () => {
    const order = ['defense', 'shooter', 'platformer', 'racing', 'puzzle', 'rhythm', 'runner', 'driving'];
    const mid = (order.length - 1) / 2;
    return order.map((id, i) => {
      const g = STARTER_GENRES.find(x => x.id === id); if (!g) return '';
      const d = i - mid, r = (d * 2.6).toFixed(1), y = Math.round(Math.abs(d) ** 1.5 * 5);
      return `<button type="button" class="gnc" data-pick="${id}" style="--c:${GENRE_COLOR[id]};--r:${r}deg;--y:${y}px;z-index:${i + 1}" data-noi18n aria-label="${esc(ZH ? g.name[1] : g.name[0])}">
        <span class="kk">${ZH ? '类型' : 'GENRE'}</span><span class="nn">${esc(ZH ? g.name[1] : GENRE_CAP[id])}</span>
        <img src="assets/v4/genre/${id}.webp" alt="" loading="lazy" decoding="async">
        <span class="go" aria-hidden="true"><svg viewBox="0 0 24 24"><path d="M5 12h14M13 6l6 6-6 6"/></svg></span></button>`;
    }).join('');
  };
  function homeV4() {
    document.body.classList.add('on-scene');
    app.innerHTML = `
      <section class="v4-scene" id="v4Scene">
        <picture class="v4-bg" aria-hidden="true"><source media="(max-width: 700px)" srcset="assets/v4/meadow-portrait.webp"><img src="assets/v4/meadow-1600.webp" srcset="assets/v4/meadow-1600.webp 1600w, assets/v4/meadow-2560.webp 2560w" sizes="100vw" alt="" decoding="async" fetchpriority="high"></picture>
        <img class="v4-buddy" src="assets/v4/mascot-sm.webp" alt="" width="84" height="76" decoding="async">
        <div class="v4-ask">
          <h1 id="v4Hello">What game should we make?</h1>
          ${homeMake({ id: 'v4Make', tiles: 'glass', rows: 2 })}
        </div>
        <section class="hp" id="hmProjects" hidden></section>
      </section>
      <div class="wrap idx v4-idx">
        <section class="v4-genres">
          <div class="v4-head"><div><span class="v4-k">Start from a genre</span><h2>Pick a genre</h2></div><p>Each card fills in a written idea you can change before you start.</p></div>
          <div class="v4-fan" id="v4Fan">${fanCards()}</div>
        </section>
        ${homeShelves()}
      </div>${homeSwitch('v4')}`;
    const form = $('#v4Make');
    bindHomeMake(form, true); fillProjects($('#hmProjects')); bindHomeSwitch(); syncNavOver();
    $('#v4Fan').addEventListener('click', e => {
      const c = e.target.closest('[data-pick]'); if (!c) return;
      const chip = $(`.hk-g[data-genre="${c.dataset.pick}"]`, form);
      scrollTo({ top: 0, behavior: CALM ? 'auto' : 'smooth' });
      setTimeout(() => chip?.click(), CALM ? 0 : 380);
    });
    // say hello by name once the account is known
    if (CREATE_API) loadCloud().then(async cloud => { if (!cloud) return; await cloud.ready; const u = cloud.user, h = $('#v4Hello'); if (!u || !h) return; const n = acctName(u); if (n) h.textContent = ZH ? `想做一款什么游戏，${n}？` : `What game should we make, ${n}?`; });
  }

  // A: make-first. A game scene behind one question, the make box with its genre tabs, your projects; then shelves of games.
  const shelfIc = {
    spark: '<svg viewBox="0 0 24 24" aria-hidden="true"><path d="M12 3l2.4 5.6L20 11l-5.6 2.4L12 19l-2.4-5.6L4 11l5.6-2.4z"/></svg>',
    star: '<svg viewBox="0 0 24 24" aria-hidden="true"><path d="M12 3l2.7 5.6 6.1.9-4.4 4.3 1 6.1L12 17l-5.4 2.9 1-6.1L3.2 9.5l6.1-.9z"/></svg>',
    trophy: '<svg viewBox="0 0 24 24" aria-hidden="true"><path d="M8 4h8v5a4 4 0 0 1-8 0zM8 6H5a3 3 0 0 0 3 4M16 6h3a3 3 0 0 1-3 4M12 13v4M8 20h8"/></svg>',
    fresh: '<svg viewBox="0 0 24 24" aria-hidden="true"><path d="M12 3v4M12 17v4M3 12h4M17 12h4M6 6l2.5 2.5M15.5 15.5L18 18M6 18l2.5-2.5M15.5 8.5L18 6"/></svg>',
    clock: '<svg viewBox="0 0 24 24" aria-hidden="true"><circle cx="12" cy="12" r="8"/><path d="M12 8v4l3 2"/></svg>',
    grid: '<svg viewBox="0 0 24 24" aria-hidden="true"><path d="M4 4h7v7H4zM13 4h7v7h-7zM4 13h7v7H4zM13 13h7v7h-7z"/></svg>',
  };
  const SHELF_STK = { spark: 'mascot', star: 'trophy', trophy: 'star', fresh: 'coin', clock: 'heart', grid: 'gamepad' };
  const shelf = ({ title, ic, href = '', more = 'See all', items, cls = '' }) => items ? `
    <section class="hg ${cls}"><div class="hg-head"><h2><img class="hg-stk" src="${STK(SHELF_STK[ic] || 'star')}" alt="" width="26" height="26"><span>${title}</span></h2>${href ? `<a class="link" href="${href}">${more}<span aria-hidden="true"> ›</span></a>` : ''}</div><div class="hg-grid">${items}</div></section>` : '';
  const homeShelves = () => {
    const issue = WEEKS[0];
    const picks = issue ? issue.games.map(p => p.d) : [];
    const best = BEST.map(t => DISC.find(d => d.title === t)).filter(d => d && !picks.includes(d));
    const rec = recentGames().slice(0, 4);
    const newest = [...DISC].sort(byNew).filter(d => !picks.includes(d) && !best.includes(d) && d.cover).slice(0, 8);
    const made = ['sunset-coast-gp', 'yard-siege', 'neon-fare', 'prism-garden'].map(id => MADE.find(m => m.id === id)).filter(Boolean);
    return `
      ${shelf({ title: 'Made with Gamie', ic: 'spark', items: made.map(madePromptCard).join('') })}
      ${rec.length ? shelf({ title: 'Continue playing', ic: 'clock', href: '#/library', more: 'Your library', items: rec.map(gcard).join('') }) : ''}
      ${picks.length ? shelf({ title: 'This week’s picks', ic: 'star', cls: 'hg-picks', href: issue ? `#/week/${issue.id}` : '#/weeks', more: 'Read the issue', items: picks.slice(0, 4).map(gcard).join('') }) : ''}
      ${best.length ? shelf({ title: 'All-time best', ic: 'trophy', href: '#/play', more: `All ${DISC.length}`, items: best.slice(0, 8).map(gcard).join('') }) : ''}
      ${shelf({ title: 'New this week', ic: 'fresh', href: '#/play', more: `All ${DISC.length}`, items: newest.map(gcard).join('') })}
      <section class="hg"><div class="hg-head"><h2><img class="hg-stk" src="${STK('gamepad')}" alt=""><span>Browse by genre</span></h2><a class="link" href="#/play">All ${DISC.length} games<span aria-hidden="true"> ›</span></a></div><div class="gtiles">${genreTiles(8)}</div></section>`;
  };
  function homeA() {
    app.innerHTML = `
      <section class="ha"><div class="ha-panel">
        <div class="ha-bg" aria-hidden="true"><img src="made/covers/sunset-coast-gp.jpg?v=1" alt="" decoding="async" fetchpriority="high"></div>
        <div class="ha-in">
          <h1>Make a game from one sentence</h1>
          <p class="ha-sub">Pick a genre or describe your own. The first playable version takes about 3 minutes.</p>
          ${homeMake({ id: 'haMake', tiles: 'tall' })}
          <section class="hp" id="hmProjects" hidden></section>
        </div>
      </div></section>
      <div class="wrap idx">${homeShelves()}</div>${homeSwitch('a')}`;
    bindHomeMake($('#haMake'), true); fillProjects($('#hmProjects')); bindHomeSwitch();
  }

  // B: a big card that plays our own games (we control the picture), two up next, a strip of all; the make strip right under.
  function homeB() {
    const list = MADE.length >= 3 ? MADE : [];
    app.innerHTML = `
      <section class="wrap hb">
        ${list.length ? `<div class="hb-top">
          <a class="hb-stage" id="hbStage" href="#"></a>
          <div class="hb-side" id="hbSide"></div>
        </div>
        <div class="hb-strip" id="hbStrip">${list.map((m, i) => `<button class="hb-th" data-i="${i}" aria-label="${esc(m.title)}" data-noi18n><img src="made/covers/${m.id}-art.webp" alt="" loading="lazy" decoding="async"><span>${esc(m.title)}</span><i></i></button>`).join('')}</div>` : ''}
        <div class="hb-make">
          <div class="hb-make-t"><h2>Make your own</h2><p>One sentence is enough. About 3 minutes to the first version.</p></div>
          ${homeMake({ id: 'hbMake', tiles: 'chips', rows: 1 })}
        </div>
        <section class="hp" id="hmProjects" hidden></section>
      </section>
      <div class="wrap idx">${homeRails({ made: false })}</div>${homeSwitch('b')}`;
    bindRails(app); bindHomeMake($('#hbMake')); fillProjects($('#hmProjects')); bindHomeSwitch();
    if (!list.length) return;
    const stage = $('#hbStage'), side = $('#hbSide'), strip = $('#hbStrip');
    let c = 0;
    // warm every cover up front so a slide never flashes empty while its picture loads
    list.forEach(m => { const im = new Image(); im.decoding = 'async'; im.src = `made/covers/${m.id}-art.webp`; });
    const draw = () => {
      const m = list[c];
      stage.href = `#/made/${m.id}`; stage.setAttribute('aria-label', `${m.title}: ${ZH ? '玩' : 'play'}`);
      stage.innerHTML = `<span class="hb-media"><img src="made/covers/${m.id}-art.webp" alt="" decoding="async" fetchpriority="high"></span>
        <span class="hb-shade"></span>
        <span class="hb-meta" data-noi18n>
          <span class="hb-k"><span class="chip hot">${ZH ? 'Gamie 制作' : 'Made with Gamie'}</span><span class="chip">${m.kind}</span><span class="hb-genre">${esc(m.genre)}</span></span>
          <b class="hb-title">${esc(m.title)}</b>
          <span class="hb-prompt"><span>${ZH ? '一句话做出来的' : 'Made from one sentence'}</span>“${esc(m.prompt)}”</span>
          <span class="hb-acts"><span class="btn btn-accent">${playIco}<span>${ZH ? '玩' : 'Play'}</span></span>${CREATE_API ? `<span class="btn hb-remix" data-remix="${m.id}">${ZH ? '改编' : 'Remix'}</span>` : ''}</span>
        </span>
        <i class="hb-bar" aria-hidden="true"><i></i></i>`;
      const nx = [1, 2].map(k => list[(c + k) % list.length]);
      side.innerHTML = nx.map(n => `<a class="hb-card" href="#/made/${n.id}" data-noi18n><span class="hb-cm"><img src="made/covers/${n.id}-art.webp" alt="" decoding="async"></span><span class="hb-ct"><b>${esc(n.title)}</b><span>${esc(n.genre)} · ${n.kind}</span></span></a>`).join('');
      $$('.hb-th', strip).forEach((t, i) => t.classList.toggle('on', i === c));
      const bar = $('.hb-bar i', stage);
      if (!CALM) bar.addEventListener('animationend', () => { if (stage.isConnected) go(c + 1); }, { once: true });
    };
    const go = i => { c = (i + list.length) % list.length; draw(); };
    strip.addEventListener('click', e => { const t = e.target.closest('.hb-th'); if (t) go(+t.dataset.i); });
    stage.addEventListener('click', e => {
      const r = e.target.closest('[data-remix]'); if (!r) return;
      e.preventDefault(); location.hash = `#/made/${r.dataset.remix}`;
    });
    draw();
  }

  function home() {
    const HV = homeVariant();
    if (HV === 'v5') return homeV5();
    if (HV === 'v4') return homeV4();
    if (HV === 'a') return homeA();
    if (HV === 'b') return homeB();
    const issue = WEEKS[0];
    const picks = issue ? issue.games.map(p => p.d) : [];
    const whyOf = d => issue?.games.find(p => p.d === d)?.why;
    const strong = d => d && d.cover && !HERO_SKIP.has(d.title);
    const feat = [...picks.filter(strong), ...BEST.map(t => DISC.find(d => d.title === t)).filter(d => strong(d) && !picks.includes(d))].slice(0, 6);
    const best = BEST.map(t => DISC.find(d => d.title === t)).filter(d => d && !feat.includes(d));
    const rec = recentGames().slice(0, 12);
    const morePicks = picks.filter(d => !feat.includes(d));
    const newest = [...DISC].sort(byNew).filter(d => !picks.includes(d) && !best.includes(d) && !feat.includes(d)).slice(0, 18);
    const fresh = [...newest.filter(d => d.cover), ...newest.filter(d => !d.cover)].slice(0, 12);
    const seen = new Set([...picks, ...feat, ...best, ...fresh].map(d => d.url));
    const newCover = c => c.games.some(g => !seen.has(g.url) && g.cover) ? 1 : 0;
    const follow = CREATORS.filter(c => c.games.some(g => !seen.has(g.url) && (g.cover || g.embeddable)))
      .sort((x, y) => newCover(y) - newCover(x) || y.games.length - x.games.length).slice(0, 10);
    const followCards = follow.map((c, i) => crcard(c, i, seen)).join('');
    const wk = issue ? weekName(issue.id).replace(/, \d{4}$/, '') : '';
    const spark = '<svg viewBox="0 0 24 24" aria-hidden="true"><path d="M12 3l2.4 5.6L20 11l-5.6 2.4L12 19l-2.4-5.6L4 11l5.6-2.4z"/></svg>';
    app.innerHTML = `
      <section class="wrap hm">
        <div class="hm-top">
          <div class="hm-title">
            <h1>AI games worth playing this week</h1>
            <p>New picks every Monday. All free, open and play.</p>
          </div>
          <form class="hbar" id="hbar" role="search" aria-label="Make a game">
            <span class="hbar-ic">${spark}</span>
            <input id="hbarIdea" maxlength="4000" autocomplete="off" placeholder="Describe a game you want to play…" aria-label="Describe a game you want to play">
            <button class="btn btn-accent" type="submit">Make it</button>
          </form>
        </div>
        ${feat.length >= 3 ? `<div class="hx3"><a class="hx3-stage" id="hxStage" href="#"></a><div class="hx3-hand" id="hxHand" aria-label="Up next"></div></div>` : ''}
        <div class="wk-head">
          <span class="wk-date">${issue ? `Issue #${issue.no}` : ''}${issue && wk ? ' · ' : ''}${wk ? `Week of ${esc(wk)}` : ''}</span>
          ${issue ? `<a class="link" href="#/week/${issue.id}">Read the issue</a><a class="link wk-past" href="#/weeks">Past issues</a>` : `<a class="link" href="#/play">Play all ${DISC.length}</a>`}
        </div>
      </section>

      <div class="wrap idx">
        ${MADE.length ? rail({ title: 'Made with Gamie', sub: 'Games our AI studio made. Open one to play it and see the prompt behind it.', cls: 'made', items: MADE.map(showCard).join('') }) : ''}
        ${rec.length ? rail({ title: 'Continue playing', href: '#/library', more: 'Your library', items: rec.map(gcard).join('') }) : ''}
        ${morePicks.length ? rail({ title: 'This week’s picks', href: issue ? `#/week/${issue.id}` : '#/weeks', more: 'Read the issue', items: morePicks.map(gcard).join('') }) : ''}
        ${CREATE_API ? '<section class="section tight" id="madeRail" hidden></section>' : ''}
        ${best.length ? rail({ title: 'All-time best', href: '#/play', more: `All ${DISC.length}`, items: best.map(gcard).join('') }) : ''}
        ${rail({ title: 'New this week', href: '#/play', more: `All ${DISC.length}`, items: fresh.map(gcard).join('') })}
        ${rail({ title: 'Creators to follow', href: '#/creators', more: `All ${CREATORS.length}`, cls: 'cr', items: followCards })}

        <section class="section">
          <div class="sec-head"><div><h2>Browse by genre</h2></div><a class="link" href="#/play">All ${DISC.length} games</a></div>
          <div class="gtiles">${genreTiles(8)}</div>
        </section>

        ${CREATE_API
          ? `<a class="hub-cta rv" href="#/create"><div><span class="tag"><span class="dot"></span>Gamie Create</span><h2>Describe a game. Play it right away.</h2><p>The AI plans it with you, writes it and tests it. Keep changing it by chatting, then publish it here.</p></div><span class="btn btn-accent">Start creating</span></a>`
          : `<a class="hub-cta rv" href="#/create"><div><span class="tag"><span class="dot"></span>Create</span><h2>Make your own game</h2><p>Free sound effects, pixel sprites and music loops, open templates and game feel, all in one place.</p></div><span class="btn btn-accent">Start creating</span></a>`}
      </div>${homeSwitch('now')}`;
    bindRails(app); bindHomeSwitch();
    if (feat.length >= 3) bindHero3(feat, picks, whyOf);
    // the bar hands the idea to the studio the same way the Create page does; without the studio it opens Create
    $('#hbar').addEventListener('submit', e => {
      e.preventDefault();
      const idea = $('#hbarIdea').value.trim(); if (!idea) { $('#hbarIdea').focus(); return; }
      if (!CREATE_API) { location.hash = '#/create'; return; }
      try { sessionStorage.setItem('pb-create-seed', JSON.stringify({ platform: 'both', orientation: 'portrait', mode: 'arcade', idea })); } catch {}
      track('create/home-start', 'both', true);
      location.hash = '#/create/studio';
    });
  }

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
  const GS_PIX = { ...GENRE_STK, defense: 'flag', runner: 'coin' };
  const gsCard = g => `<button type="button" class="gs gs-px" data-genre="${g.id}" data-noi18n style="--c:${GENRE_COLOR[g.id] || '#333'}"><span class="gs-ic" aria-hidden="true">${PIX(GS_PIX[g.id] || 'gamepad', 3)}</span><span class="gs-name">${esc(ZH ? g.name[1] : g.name[0])}</span><span class="gs-go" aria-hidden="true">▶</span></button>`;
  const SEG = {
    platform: [['phone', 'Phone'], ['computer', 'Computer'], ['both', 'Both']],
    orientation: [['portrait', 'Portrait'], ['landscape', 'Landscape']],
    mode: [['arcade', 'Arcade'], ['levels', 'Levels']],
  };
  // a slanted wall of Gamie recipe covers behind the Create hero (our own games, nothing third-party)
  const coverWall = () => {
    const cv = games.filter(g => !g.parent && g.cover).map(g => g.cover);
    if (cv.length < 4) return '';
    const row = k => { const r = [...cv.slice(k % cv.length), ...cv.slice(0, k % cv.length)]; return `<div class="ch-wall-row">${[...r, ...r].map(c => `<img src="${esc(c)}" alt="" loading="lazy" decoding="async">`).join('')}</div>`; };
    return `<div class="ch-wall" aria-hidden="true">${row(0)}${row(3)}${row(6)}</div>`;
  };
  const originalsCover = i => { const g = games.filter(x => !x.parent && x.cover)[i]; return g ? `<img src="${esc(g.cover)}" alt="" loading="lazy" decoding="async">` : ''; };
  function createHub() {
    heroStages.forEach(x => x.destroy()); heroStages = [];
    // the stage starts once the page is in place (this runs right after the markup below is set)
    queueMicrotask(() => { const c = document.querySelector('.ch-stage canvas'); if (c && window.GamieArcade) heroStages.push(GamieArcade.stage(c, { seed: 3, typing: () => document.activeElement?.id === 'chIdea' })); });
    const originals = games.filter(g => !g.parent);
    const show = SHOWCASE.map(s => mechBySlug[s]).filter(Boolean).slice(0, 4);
    const tools = [
      ['#/studio/sfx', 'Sound effects', 'Coins, jumps, lasers, explosions. Download a WAV or copy the code.', '<path d="M4 9v6h4l5 4V5L8 9z"/><path d="M16.5 8.5a5 5 0 0 1 0 7M19 6a8.5 8.5 0 0 1 0 12"/>'],
      ['#/studio/sprites', 'Pixel sprites', 'Characters, ships and items with an idle animation, as a sprite sheet.', '<path d="M4 4h4v4H4zM16 4h4v4h-4zM8 8h8v4H8zM4 12h16v4H4zM6 16h4v4H6zM14 16h4v4h-4z"/>'],
      ['#/studio/music', 'Music loops', 'Short chiptune loops in the mood you pick, made to loop.', '<path d="M9 18V5l11-2v13"/><circle cx="6" cy="18" r="3"/><circle cx="17" cy="16" r="3"/>'],
    ];
    const seed = { platform: 'both', orientation: 'portrait', mode: 'arcade' };
    const seg = k => `<div class="seg ch-seg" role="group" aria-label="${{ platform: 'Platform', orientation: 'Orientation', mode: 'Mode' }[k]}" data-seg="${k}">${SEG[k].map(([v, t]) => `<button type="button" data-v="${v}" class="${seed[k] === v ? 'on' : ''}" aria-pressed="${seed[k] === v}">${t}</button>`).join('')}</div>`;
    const hero = CREATE_API ? `
      <section class="ch-hero ch-arcade"><div class="ch-stage" aria-hidden="true"><canvas></canvas></div><div class="wrap">
        <span class="tag"><span class="dot"></span>Gamie Create</span>
        <h1>Say it. <em>Play it.</em></h1>
        <p>The AI asks you three questions, then builds a first version you can play. Keep changing it by chatting.</p>
        <form class="ch-prompt" id="chPrompt">
          <textarea id="chIdea" rows="3" maxlength="4000" placeholder="Describe your game: what you do, how you win, how it looks…" aria-label="Your game idea"></textarea>
          <div class="ch-row">
            <div class="ch-segs">${seg('platform')}${seg('orientation')}${seg('mode')}</div>
            <div class="ch-acts"><button class="btn ch-surprise" type="button" data-surprise><svg viewBox="0 0 24 24" aria-hidden="true"><path d="M16 3h5v5M4 20L21 3M21 16v5h-5M15 15l6 6M4 4l5 5"/></svg>Surprise me</button><button class="btn btn-accent ch-go" type="submit">Start planning<svg viewBox="0 0 24 24" aria-hidden="true"><path d="M5 12h14M13 6l6 6-6 6"/></svg></button></div>
          </div>
        </form>
        <div class="ch-genres"><p class="ch-genres-k">Or start from a genre</p><div class="gs-grid">${STARTER_GENRES.map(gsCard).join('')}</div></div>
        <p class="ch-expect">Planning is free. You see the price of a new game before you start.</p>
      </div></section>
      <section class="wrap ch-how" aria-label="How it works">
        <div class="ch-step"><div class="ch-viz v1"><span class="ch-fake-in" data-noi18n>${esc(ZH ? '跟着节拍跳的单键跑酷' : 'A one-button runner where you jump to the beat')}</span><span class="ch-fake-go"></span></div><b><i>1</i>Describe it</b><p>One sentence is enough. Add a sketch or a screenshot if you have one.</p></div>
        <div class="ch-step"><div class="ch-viz v2"><span class="ch-q">How does the beat change your jump?</span><span class="ch-opt on">Jump lands on the beat <em>Recommended</em></span><span class="ch-opt">Hold to jump higher</span></div><b><i>2</i>Plan it together</b><p>Answer three quick questions and pick a look. No code is written yet.</p></div>
        <div class="ch-step"><div class="ch-viz v3">${originalsCover(0)}<span class="ch-v">v2</span><span class="ch-bubble">make it harder</span></div><b><i>3</i>Play and change it</b><p>Every version is playable right away. Ask for changes in the chat.</p></div>
        <div class="ch-step"><div class="ch-viz v4">${originalsCover(1)}<span class="ch-pub"><svg viewBox="0 0 24 24" aria-hidden="true"><path d="M5 12l5 5L20 7"/></svg>Published</span></div><b><i>4</i>Publish it</b><p>Your game gets its own page and link, and shows up in Play.</p></div>
      </section>` : `
      <section class="page-head dots"><div class="wrap">
        <span class="tag"><span class="dot"></span>Create</span>
        <h1>Make a <em>game</em></h1>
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
    const form = $('#chPrompt'); if (!form) return;
    const sync = () => { $('[data-seg="orientation"]', form).hidden = seed.platform === 'computer'; };
    form.addEventListener('click', e => {
      const b = e.target.closest('[data-seg] button'); if (!b) return;
      const k = b.parentElement.dataset.seg; seed[k] = b.dataset.v;
      $$('button', b.parentElement).forEach(x => { x.classList.toggle('on', x === b); x.setAttribute('aria-pressed', x === b); });
      sync();
    });
    // a genre card fills in its prompt (and landscape for the driving games); "Surprise me" picks one at random
    const useGenre = g => {
      const t = $('#chIdea'); t.value = ZH ? g.prompt[1] : g.prompt[0]; t.focus();
      if (g.orient && seed.platform !== 'computer') { seed.orientation = g.orient; $$('[data-seg="orientation"] button', form).forEach(x => { x.classList.toggle('on', x.dataset.v === g.orient); x.setAttribute('aria-pressed', x.dataset.v === g.orient); }); }
      $$('.ch-genres [data-genre]').forEach(x => x.classList.toggle('on', x.dataset.genre === g.id));
    };
    $('[data-surprise]', form).addEventListener('click', () => { const cur = $('.ch-genres .gs.on')?.dataset.genre; let g; do { g = STARTER_GENRES[Math.floor(Math.random() * STARTER_GENRES.length)]; } while (g.id === cur); useGenre(g); });
    $('.ch-genres').addEventListener('click', e => { const c = e.target.closest('[data-genre]'); if (!c) return; useGenre(STARTER_GENRES.find(g => g.id === c.dataset.genre)); track('create/hub-genre', c.dataset.genre, true); });
    $('#chIdea').addEventListener('keydown', e => { if (e.key === 'Enter' && (e.metaKey || e.ctrlKey)) { e.preventDefault(); form.requestSubmit(); } });
    form.addEventListener('submit', e => {
      e.preventDefault();
      const idea = $('#chIdea').value.trim(); if (!idea) { $('#chIdea').focus(); return; }
      try { sessionStorage.setItem('pb-create-seed', JSON.stringify({ ...seed, orientation: seed.platform === 'computer' ? '' : seed.orientation, idea })); } catch {}
      track('create/hub-start', seed.platform, true);
      location.hash = '#/create/studio';
    });
    sync();
  }

  function gamesPage(genre) {
    state.genre = GENRES.includes(genre) ? genre : 'All';
    app.innerHTML = `
      <section class="page-head dots"><div class="wrap">
        <h1>${state.genre === 'All' ? 'Every game is a <em>recipe</em>' : `<em>${esc(state.genre)}</em> recipes`}</h1>
        <p>${games.length} open games you can play right now, each a single HTML file with its prompt, mechanics and art direction. Pick one and remake it your way.</p>
      </div></section>
      <div class="wrap">${wallControls()}</div>`;
    bindWall();
  }

  const CLIENTS = {
    'Claude Code': { how: 'Run this in your terminal, then start claude in your project.', cmd: MCP_CMD },
    'Cursor': { how: 'Add this to ~/.cursor/mcp.json (or .cursor/mcp.json in your project), then reload Cursor.', cmd: `{\n  "mcpServers": {\n    "playbook": { "type": "stdio", "command": "npx", "args": ["-y", "${MCP_PKG}"] }\n  }\n}` },
    'Codex': { how: 'Run this once (it writes ~/.codex/config.toml for you).', cmd: `codex mcp add playbook -- npx -y ${MCP_PKG}` },
    'Claude Desktop': { how: 'In the macOS menu bar: Claude → Settings… → Developer → Edit Config. Add this to claude_desktop_config.json, then quit and reopen Claude.', cmd: `{\n  "mcpServers": {\n    "playbook": { "command": "npx", "args": ["-y", "${MCP_PKG}"] }\n  }\n}` },
    'Other': { how: 'Any MCP client that runs stdio servers. Needs Node 18+.', cmd: `npx -y ${MCP_PKG}` },
  };
  function mcpPage() {
    if (!CLIENTS[state.client]) state.client = 'Claude Code';
    const c = CLIENTS[state.client];
    const originals = games.filter(g => !g.parent);
    app.innerHTML = `
      <div class="subbar" id="clients">${Object.keys(CLIENTS).map(k => `<button class="${k === state.client ? 'on' : ''}" data-client="${k}"><i></i>${k}</button>`).join('')}</div>
      <section class="page-head dots" style="padding:96px 0 72px"><div class="wrap">
        <h1>Remake <em>web games</em> <br>in ${esc(state.client)} with Gamie</h1>
        <p>${esc(c.how)}</p>
        <div class="mcp-code"><pre>${esc(c.cmd)}</pre><button class="copy" data-copy="${esc(c.cmd)}">Copy</button></div>
        <div class="acts"><a class="btn btn-lg" href="${MCP_REPO}" target="_blank" rel="noopener">Source on GitHub</a><a class="btn btn-lg" href="#/mechanics">Browse mechanics</a></div>
        <div class="mcp-tools">
          <div><code>search</code><span>Find recipes, mechanics and AI games from the web</span></div>
          <div><code>get_recipe</code><span>Prompt, mechanics, look, sound and source of a game</span></div>
          <div><code>get_mechanic</code><span>A game-feel part with a working reference implementation</span></div>
          <div><code>list</code><span>Every recipe or mechanic, by genre or category</span></div>
        </div>
        <p class="note">Then just ask: “Add hit-stop to my game” · “Remake Neon Drift, but underwater” · “Find AI-made racing games for inspiration”.</p>
      </div></section>
      <div class="wrap">
        <div class="sec-head plain"><div><h2>Open recipes to start from</h2><p>Ask your agent to remake one with get_recipe.</p></div><a class="link" href="#/games">All recipes</a></div>
        <div class="wall three">${originals.map(g => card(g, { verb: true })).join('')}</div>
        <section class="section"><div class="sec-head plain"><div><h2>Game feel to add by name</h2><p>Ask your agent to add one with get_mechanic.</p></div><a class="link" href="#/mechanics">All mechanics</a></div>
          <div class="mgrid">${SHOWCASE.map(x => mechBySlug[x]).filter(Boolean).slice(0, 5).map(mcard).join('')}</div></section>
      </div>`;
    $('#clients').onclick = e => { const b = e.target.closest('[data-client]'); if (!b) return; state.client = b.dataset.client; unhydrate(app); mcpPage(); hydrate(); };
  }

  function gamePage(id) {
    const g = byId[id]; if (!g) return notFound();
    const root = g.parent ? byId[g.parent] : g;
    const c = creators[g.by];
    app.innerHTML = `
      <section class="gpage"><div class="wrap">
        <div class="crumbs"><a href="#/games">Games</a><span>/</span><span>${esc(g.genres.join(' · '))}</span></div>
        <div class="ggrid">
          <div class="player bezel rv">
            <div class="core"><div class="screen"><iframe id="game" src="${g.src}" title="${esc(g.title)}" allow="fullscreen; autoplay" allowfullscreen></iframe></div></div>
            <div class="pbar">
              <div><h1>${esc(g.title)}</h1>
                <div class="by">${ava(g.by)}<a href="#/games">Gamie ${g.parent ? 'remix' : 'original'}</a>${g.parent ? `<span>· remix of <a href="#/game/${root.id}" style="color:var(--ink)">${esc(root.title)}</a></span>` : ''}</div></div>
              <div class="pact">
                <button class="icon-btn" id="redo" aria-label="Restart">${icon.redo}</button>
                <button class="icon-btn" data-copy="${LIVE}#/game/${g.id}" aria-label="Copy link">${icon.link}</button>
                <button class="icon-btn" id="full" aria-label="Fullscreen">${icon.full}</button>
              </div>
            </div>
            <div class="hint">${esc(zGame(g, 'controls'))}</div>
          </div>

          <aside class="recipe bezel rv" style="--d:100ms"><div class="core">
            <h2>Recipe <span class="chip">${g.is3d ? 'Three.js' : 'Canvas 2D'} · 1 file</span></h2>
            <p class="lead">What this game is made of. Take all of it, or just the parts you want.</p>
            <button class="btn btn-accent btn-lg btn-block" data-remake="${g.id}"><span>Remake this game</span><span class="btn-ico">↗</span></button>
            <div class="rsec"><label>Mechanics</label><div class="mchips">${g.mechanics.map(s => `<a class="mchip" href="#/mechanic/${esc(s)}">${esc(mechBySlug[s]?.name || s)}</a>`).join('')}</div></div>
            <div class="rsec"><label>Art direction</label><div class="sw"><i style="background:${g.colors[0]}"></i><i style="background:${g.colors[1]}"></i><span>${esc(zGame(g, 'style'))}</span></div></div>
            <div class="rsec"><label>Sound</label><div style="font-size:14px">${esc(zGame(g, 'audio'))}</div></div>
            <div class="rsec"><label>Prompt</label><div class="prompt">${esc(g.prompt)}</div><div class="prompt-row"><button class="copy" data-copy="${esc(g.prompt)}">Copy prompt</button></div></div>
          </div></aside>
        </div>
      </div></section>

      <section class="section tight"><div class="wrap">
        <div class="sec-head"><div><span class="tag rv">More recipes</span></div></div>
        <div class="wall">${games.filter(x => x.by === g.by && x.id !== g.id).slice(0, 3).map(x => card(x)).join('') || `<div class="empty">This is ${esc(c.name)}'s only game so far.</div>`}</div>
      </div></section>`;
    const f = $('#game');
    $('#redo').onclick = () => { f.src = g.src; };
    $('#full').onclick = () => { (f.requestFullscreen || f.webkitRequestFullscreen)?.call(f); };
  }

  function mechanicsPage() {
    const cats = ['All', ...new Set(mechanics.map(m => m.cat))];
    app.innerHTML = `
      <section class="page-head"><div class="wrap">
        <span class="tag rv">Mechanics</span>
        <h1 class="rv" style="--d:60ms">Small parts that make <br>a game feel good.</h1>
        <p class="rv" style="--d:120ms">Each one is a live demo, a prompt and an install command. Poke them. They react.</p>
      </div></section>
      <section class="section tight" style="padding-top:20px"><div class="wrap">
        <div class="controls rv"><div class="pills" id="mcats">${cats.map(c => `<button class="pill ${c === state.mcat ? 'on' : ''}" data-cat="${c}">${c}</button>`).join('')}</div>
        <span class="mono small muted">${mechanics.length} components · each one is a live demo</span></div>
        <div class="mgrid" id="mgrid"></div>
      </div></section>`;
    const draw = () => {
      const grid = $('#mgrid');
      swap(grid, mechanics.filter(m => state.mcat === 'All' || m.cat === state.mcat).map(mcard).join(''));
      $$('.media', grid).forEach(m => m.style.pointerEvents = 'none');
    };
    draw();
    $('#mcats').addEventListener('click', e => { const b = e.target.closest('[data-cat]'); if (!b) return; state.mcat = b.dataset.cat; $$('#mcats .pill').forEach(p => p.classList.toggle('on', p === b)); draw(); });
  }

  function mechanicPage(slug) {
    const m = mechBySlug[slug]; if (!m) return notFound();
    const used = games.filter(g => g.mechanics.includes(slug) && !g.parent);
    const cmd = `Use playbook get_mechanic ${m.slug} and add it to my game`;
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
            <p class="note">The first line works once <a class="link" href="#/mcp">Playbook MCP</a> is installed; the prompt works in any coding agent as is.</p>
          </div></aside>
        </div>
      </div></section>
      <section class="section tight"><div class="wrap">
        <div class="sec-head"><div><span class="tag rv">In the wild</span><h2 class="rv" style="--d:60ms">Games using it.</h2></div></div>
        <div class="wall">${used.map(g => card(g)).join('')}</div>
      </div></section>`;
  }

  function notFound() {
    const m = mechBySlug['platformer-controller'] || mechanics[0];
    app.innerHTML = `
      <section class="nf wrap"><div class="nf-grid">
        <div>
          <span class="tag"><span class="dot"></span>404</span>
          <h1>Game over.</h1>
          <p>This page doesn't exist, but this one does. Jump around while you're here: it's ${esc(m.name)}, one of our ${mechanics.length} game-feel parts.</p>
          <div class="acts"><a class="btn btn-accent" href="#/">Respawn at home</a><a class="btn" href="#/play">Play all games</a></div>
        </div>
        <div class="nf-game"><iframe src="mechanics/${m.slug}.html" title="${esc(m.name)}, playable"></iframe></div>
      </div></section>`;
  }


  // ---------- discover: games from around the web (link + credit only) ----------
  // note: our one-line description, in Chinese on the Chinese site when we have it (note_en keeps the English for search)
  const DISC = (window.PB_DISCOVER || []).filter(d => !d.stale).map((d, i) => ({ ...d, _i: i, note_en: d.note, note: ZH && d.note_zh ? d.note_zh : d.note }));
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
  const pickBox = (pk, title) => `<a class="gd-pick" href="#/week/${pk.w.id}"><span class="gd-pick-k">This week in vibe gaming · Issue #${pk.w.no}</span>${title ? `<b>${esc(title)}</b>` : ''}<span class="gd-pick-why" data-noi18n>${esc(pk.why)}</span></a>`;
  const weekName = id => { const d = new Date(id + 'T00:00:00'); return d.toLocaleDateString('en-US', { month: 'short', day: 'numeric', year: 'numeric' }); };
  const xPost = w => [`This week in vibe gaming · ${weekName(w.id)}`, '', ...w.games.map((p, i) => `${i + 1}. ${p.d.title}${p.d.creator ? ` by ${p.d.creator}` : ''}`), '', `Play them all: ${LIVE}s/week/${w.id}/`].join('\n');
  const PLATFORMS = { x: 'X', youtube: 'YouTube', hn: 'Hacker News', reddit: 'Reddit', itch: 'itch.io', jam: 'Game jam', wavedash: 'Wavedash', other: 'Web' };
  const NARROW = matchMedia('(max-width: 700px)').matches;
  const DPAGE = NARROW ? 24 : 48;   // cards per "Show more" step on Play (full cards are tall on a phone)
  const dstate = { genre: 'All', platform: 'All', d3: false, touch: false, sort: 'new', n: DPAGE };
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
  const dcard = (d, i = 0) => {
    const eng = d.engine && d.engine.toLowerCase() !== 'unknown' ? d.engine : '';
    const auto = !d.cover && d.embeddable && AUTO_OK;
    const hover = d.cover && d.embeddable && canHover;
    return `
    <article class="card dcard rv" style="--d:${Math.min(i, 8) * 30}ms">
      <a class="dlink" href="${gLink(d)}" aria-label="${esc(d.title)}: details and play">
        <div class="media ${d.cover ? 'has-cover' : ''}" ${auto ? `data-auto="${esc(d.url)}"` : ''} ${hover ? `data-ext="${esc(d.url)}"` : ''} style="${calm(d)}">
          ${posterOf(d)}${coverImg(d)}<div class="scan"></div>
          <div class="top">
            <span>${auto ? '<span class="chip"><i class="livedot"></i>Playable</span>' : ''}</span>
            <span><span class="chip">${dIc.out}${esc(host(d.url))}</span></span>
          </div>
          <span class="playbtn" aria-hidden="true">${playIco}</span>
        </div>
      </a>
      ${favBtn(d, 'card-fav')}
      <div class="dmeta">
        <h3>${esc(d.title)}</h3>
        <div class="dtags">${d.genre ? `<span class="chip">${esc(d.genre)}</span>` : ''}${eng ? `<span class="chip">${esc(eng)}</span>` : ''}${d.is3d ? '<span class="chip">3D</span>' : ''}${d.touch === true ? '<span class="chip">Touch</span>' : ''}${d.date ? `<span class="chip">${esc(dDate(d.date))}</span>` : ''}</div>
        <p class="dnote">${esc(d.note || '')}</p>
        <div class="dby">
          ${d.creator ? `<a class="who" href="${crLink(d.creator)}">${crAva(d.creator)}${esc(d.creator)}${d.model ? `<span class="dim"> · ${esc(d.model)}</span>` : ''}</a>` : `<span class="who"><i class="ava" style="--h:${hashHue(d.title + d.url)}"></i>Unknown creator</span>`}
          ${d.source ? `<a href="${esc(d.source)}" target="_blank" rel="noopener noreferrer">Source · ${esc(PLATFORMS[d.platform] || 'Web')} ↗</a>` : ''}
        </div>
        <button class="dclaim" data-claim="${d._i}">Is this yours? Claim or remove</button>
      </div>
    </article>`;
  };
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
  const showCard = (m, i = 0) => `
    <article class="card dcard gcard rv" style="--d:${Math.min(i, 8) * 30}ms" data-noi18n>
      <a class="dlink" href="#/made/${m.id}" aria-label="${esc(m.title)}: ${ZH ? '玩' : 'play'}">
        <div class="media has-cover"><img class="cover" src="made/covers/${m.id}-art.webp" alt="" loading="lazy" decoding="async"><div class="scan"></div>
          <div class="top"><span><span class="chip">${m.kind}</span></span><span></span></div>
          <span class="playbtn" aria-hidden="true">${playIco}</span>
        </div>
      </a>
      <div class="gmeta"><h3>${esc(m.title)}</h3><div class="gby"><span class="gsub">${esc(m.genre)} · ${ZH ? 'Gamie 制作' : 'Made with Gamie'}</span></div></div>
    </article>`;
  function madeGamePage(id) {
    const m = MADE.find(x => x.id === id); if (!m) return notFound();
    const others = MADE.filter(x => x.id !== id);
    const LIKE_KEY = 'pb-made-likes';
    const likes = (() => { try { return new Set(JSON.parse(localStorage.getItem(LIKE_KEY) || '[]')); } catch { return new Set(); } })();
    const ic = {
      remix: '<svg viewBox="0 0 24 24" aria-hidden="true"><path d="M12 5v14M5 12h14"/></svg>',
      like: '<svg viewBox="0 0 24 24" aria-hidden="true"><path d="M7 10v10H4V10zM7 10l4-7a2 2 0 0 1 3 2l-1 5h6a2 2 0 0 1 2 2.3l-1.3 6A2 2 0 0 1 17.7 20H7"/></svg>',
      chev: '<svg viewBox="0 0 24 24" aria-hidden="true"><path d="M9 6l6 6-6 6"/></svg>',
    };
    app.innerHTML = `
      <section class="gp5" data-noi18n>
        <div class="gp5-stage ${m.portrait ? 'tall' : ''}">
          <iframe id="game" src="made/${m.id}.html?v=${m.v || 1}" title="${esc(m.title)}" allow="fullscreen; autoplay; gamepad" allowfullscreen></iframe>
          <div class="gp5-bar" id="gpBar" role="toolbar" aria-label="${ZH ? '游戏操作' : 'Game actions'}">
            ${CREATE_API ? `<button class="gp5-remix" id="madeRemix">${ic.remix}<span>${ZH ? '改编' : 'Remix'}</span></button>` : `<a class="gp5-remix" href="#/create">${ic.remix}<span>${ZH ? '做一款' : 'Make one'}</span></a>`}
            <button class="gp5-ic ${likes.has(m.id) ? 'on' : ''}" id="likeBtn" aria-pressed="${likes.has(m.id)}" aria-label="${ZH ? '喜欢' : 'Like'}" title="${ZH ? '喜欢' : 'Like'}">${ic.like}</button>
            <button class="gp5-ic" id="redo" aria-label="${ZH ? '重新开始' : 'Restart'}" title="${ZH ? '重新开始' : 'Restart'}">${icon.redo}</button>
            <button class="gp5-ic" data-copy="${LIVE}#/made/${m.id}" aria-label="${ZH ? '复制链接' : 'Copy link'}" title="${ZH ? '复制链接' : 'Copy link'}">${icon.link}</button>
            <button class="gp5-ic" id="full" aria-label="${ZH ? '全屏' : 'Fullscreen'}" title="${ZH ? '全屏' : 'Fullscreen'}">${icon.full}</button>
            <button class="gp5-ic gp5-hide" id="hideBar" aria-label="${ZH ? '收起' : 'Hide actions'}" title="${ZH ? '收起' : 'Hide actions'}">${ic.chev}</button>
          </div>
        </div>
        <div class="gp5-info">
          <div class="gp5-head">
            <img class="gp5-icon" src="made/covers/${m.id}-art.webp" alt="" width="64" height="64">
            <div class="gp5-t"><h1>${esc(m.title)}</h1><span>@gamie · ${esc(m.genre)} · ${m.kind}</span></div>
            <button class="btn gp5-top" id="toGame">${ZH ? '回到游戏' : 'Back to game'}</button>
          </div>
          <div class="gp5-pills">
            <span class="gp5-pill"><svg viewBox="0 0 24 24" aria-hidden="true"><rect x="2" y="7" width="20" height="10" rx="5"/><path d="M7 10v4M5 12h4M16 11h.01M18 13h.01"/></svg>${esc(m.controls)}</span>
            <span class="gp5-pill">${esc(m.model)}</span>
            <span class="gp5-pill">${m.kind === '3D' ? 'Three.js' : 'Canvas 2D'} · ${ZH ? '1 个文件' : '1 file'}</span>
          </div>
          <p class="gp5-desc">${esc(m.blurb)}</p>
          <div class="gp5-receipt">
            <div class="gp5-rhead"><b>PROMPT</b><button class="copy" data-copy="${esc(m.prompt)}">${ZH ? '复制' : 'Copy'}</button></div>
            <p>${esc(m.prompt)}</p>
            ${m.edits?.length ? `<div class="gp5-rhead"><b>${ZH ? '之后的修改' : 'THEN'}</b></div>${m.edits.map(e => `<p>${esc(e)}</p>`).join('')}` : ''}
          </div>
        </div>
        <section class="gp5-more">
          <div class="hg-head"><h2><img src="assets/v4/mascot-sm.webp" alt="" width="22" height="20"><span>${ZH ? 'Gamie 的更多游戏' : 'More games by @gamie'}</span></h2></div>
          <div class="gp5-tiles">${others.map(o => `<a class="gp5-tile" href="#/made/${o.id}"><span class="gp5-ti"><img src="made/covers/${o.id}-art.webp" alt="" loading="lazy" decoding="async"></span><b>${esc(o.title)}</b><span>@gamie</span></a>`).join('')}</div>
        </section>
      </section>`;
    const f = $('#game');
    $('#redo').onclick = () => { f.src = f.src; };
    $('#full').onclick = () => { (f.requestFullscreen || f.webkitRequestFullscreen)?.call(f); };
    $('#hideBar').onclick = () => $('#gpBar').classList.toggle('min');
    $('#toGame').onclick = () => scrollTo({ top: 0, behavior: CALM ? 'auto' : 'smooth' });
    $('#likeBtn').onclick = e => {
      const b = e.currentTarget, on = !likes.has(m.id);
      on ? likes.add(m.id) : likes.delete(m.id);
      try { localStorage.setItem(LIKE_KEY, JSON.stringify([...likes])); } catch {}
      b.classList.toggle('on', on); b.setAttribute('aria-pressed', on);
      if (on) { burst(b, ['heart', 'heart', 'star'], 10); hud(ZH ? '已喜欢！' : 'LIKED!', 'heart'); }
    };
    $('#madeRemix')?.addEventListener('click', e => {
      try { sessionStorage.setItem('pb-create-seed', JSON.stringify({ platform: m.platform || 'both', orientation: m.platform === 'computer' ? '' : (m.portrait ? 'portrait' : 'landscape'), mode: m.mode || 'arcade', idea: m.prompt })); } catch {}
      track('create/made-remix', m.id, true);
      burst(e.currentTarget); hud(ZH ? '开始改编！' : 'REMIX TIME!', 'star');
      setTimeout(() => { location.hash = '#/create/studio'; }, CALM ? 0 : 650);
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
    app.innerHTML = `
      <section class="page-head dots"><div class="wrap">
        <span class="tag"><span class="dot"></span>${CREATORS.length} creators so far</span>
        <h1>The people making <em>vibe games</em></h1>
        <p>Everyone behind a game we list, linked to their own pages. Is one of them you? Open your profile to claim it, fix the details or take it down.</p>
      </div></section>
      <div class="wrap">
        <div class="crgrid" id="crGrid">${CREATORS.slice(0, CPAGE).map((c, i) => crcard(c, i)).join('')}</div>
        ${CREATORS.length > CPAGE ? '<div class="more-row"><button class="btn" id="crMore">Show more</button></div>' : ''}
        <p class="note dfoot">Profiles are built from the public posts where creators shared their games. Nothing is copied or hosted here.</p>
      </div>`;
    let shown = CPAGE;
    $('#crMore')?.addEventListener('click', e => {
      const grid = $('#crGrid'), box = document.createElement('div');
      box.innerHTML = CREATORS.slice(shown, shown + CPAGE).map((c, k) => crcard(c, k)).join('');
      const added = [...box.children]; grid.append(...added); hydrate(grid);
      shown += CPAGE; if (shown >= CREATORS.length) e.currentTarget.parentElement.remove();
      added[0]?.focus({ preventScroll: true });
    });
  }

  function creatorProfile(slug) {
    const c = crBySlug[slug]; if (!c) return notFound();
    const prof = crProfile(c.handle);
    const plats = [...new Set(c.games.map(g => PLATFORMS[g.platform] || 'Web'))];
    const engines = [...new Set(c.games.map(g => g.engine).filter(e => e && !/unknown/i.test(e)))];
    app.innerHTML = `
      <section class="page-head"><div class="wrap">
        <div class="crumbs"><a href="#/creators">Creators</a><span>/</span><span>${esc(c.handle)}</span></div>
        <div class="chead2 rv">${crAva(c.handle, 'lg')}<div>
          <h1>${esc(c.handle)}</h1>
          <p>${c.games.length} game${c.games.length > 1 ? 's' : ''} on Gamie · found on ${esc(plats.join(', '))}${engines.length ? ` · made with ${esc(engines.slice(0, 3).join(', '))}` : ''}</p>
        </div></div>
        <div class="acts">${prof ? `<a class="btn" href="${prof.url}" target="_blank" rel="noopener noreferrer">${prof.name} profile ↗</a>` : ''}<button class="btn btn-accent" data-claim-creator="${esc(c.slug)}">Is this you? Claim this profile</button></div>
      </div></section>
      <div class="wrap">${(picks => picks.length ? `<div class="cr-picks">${picks.join('')}</div>` : '')(c.games.map(g => [g, pickOf(g)]).filter(x => x[1]).map(([g, pk]) => pickBox(pk, g.title)))}<div class="wall">${c.games.map(dcard).join('')}</div></div>`;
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

  function drawDiscover(append = false) {
    const grid = $('#discGrid'); if (!grid) return;
    stopPreview();
    const list = DISC.filter(d => (dstate.genre === 'All' || d.genre === dstate.genre)
      && (dstate.platform === 'All' || d.platform === dstate.platform)
      && (!dstate.d3 || d.is3d) && (!dstate.touch || d.touch === true))
      .sort(dstate.sort === 'new' ? byNew : (a, b) => a.title.localeCompare(b.title));
    const shown = list.slice(0, dstate.n);
    if (append) {   // "Show more": add the next cards without rebuilding the ones already on screen
      const have = grid.querySelectorAll('.dcard').length, box = document.createElement('div');
      box.innerHTML = shown.slice(have).map((d, i) => dcard(d, i)).join('');
      const added = [...box.children]; grid.append(...added); hydrate(grid);
      added[0]?.querySelector('a')?.focus({ preventScroll: true });
    } else {
      swap(grid, list.length ? shown.map(dcard).join('') : '<div class="empty"><b>Nothing matches yet</b>Try fewer filters, or <button class="link" data-submit-game>submit a game you found</button>.</div>');
    }
    $('#discMore').hidden = shown.length >= list.length;
    $('#discCount').textContent = I18N ? I18N.tr(`${list.length} of ${DISC.length} games`) : `${list.length} of ${DISC.length} games`;
    const p = new URLSearchParams();
    if (dstate.platform !== 'All') p.set('p', dstate.platform);
    if (dstate.d3) p.set('3d', ''); if (dstate.touch) p.set('touch', '');
    if (dstate.sort === 'az') p.set('sort', 'az');
    if (dstate.n > DPAGE) p.set('n', dstate.n);
    const qs = p.toString().replace(/=(?=&|$)/g, '');
    const h = `#/play${dstate.genre !== 'All' ? '/' + encodeURIComponent(dstate.genre) : ''}${qs ? '?' + qs : ''}`;
    if (location.hash !== h) { history.replaceState(null, '', h); curHash = h; }
  }
  // genre tiles: a muted single-colour halftone over one of the genre's own covers; full colour on hover
  const TINTS = ['#d98a70', '#a3b878', '#9890cf', '#cfae7f', '#6fa9a6', '#c27a8f', '#c4ad5c', '#7f9cc9'];
  const genreTiles = (max = 12) => {
    const counts = {};
    DISC.forEach(d => { if (d.genre) counts[d.genre] = (counts[d.genre] || 0) + 1; });
    const used = new Set();
    return Object.entries(counts).sort((a, b) => b[1] - a[1]).slice(0, max).map(([g, n], i) => {
      const pool = DISC.filter(d => d.genre === g && d.cover && !used.has(d.url)).sort(byNew);
      const pic = pool.find(d => BEST.includes(d.title)) || pool[0];
      if (pic) used.add(pic.url);
      return `<a class="gtile rv" href="#/play/${encodeURIComponent(g)}" style="--tint:${TINTS[i % TINTS.length]};--d:${Math.min(i, 8) * 30}ms">${pic ? `<img src="${esc(pic.cover)}" alt="" loading="lazy" decoding="async" referrerpolicy="no-referrer" onerror="this.remove()">` : ''}<i class="ht" aria-hidden="true"></i><b>${esc(g)}</b><span>${n} games</span></a>`;
    }).join('');
  };

  function discGamePage(slug) {
    const d = G_BY[slug]; if (!d) return notFound();
    const eng = d.engine && !/unknown/i.test(d.engine) ? d.engine : '';
    const own = d.creator ? (crBySlug[crSlug(d.creator)]?.games || []).filter(x => x !== d && !x.stale) : [];
    const like = DISC.filter(x => x !== d && x.genre && x.genre === d.genre && !own.includes(x))
      .sort((a, b) => (a.cover ? 0 : 1) - (b.cover ? 0 : 1) || byNew(a, b)).slice(0, 8);
    const h = host(d.url);
    const facts = [['Made with', d.model], ['Engine', eng], ['Found on', PLATFORMS[d.platform] || 'Web'], ['Shared', dDate(d.date)], ['Link checked', d.verified]].filter(x => x[1]);
    app.innerHTML = `
      <section class="gd wrap">
        <div class="crumbs"><a href="#/play">Play</a><span>/</span>${d.genre ? `<a href="#/play/${encodeURIComponent(d.genre)}">${esc(d.genre)}</a><span>/</span>` : ''}<span>${esc(d.title)}</span></div>
        <div class="gd-grid">
          <div class="gd-stage">
            <div class="media gd-media ${d.cover ? 'has-cover' : ''}" id="gdStage" style="${calm(d)}">
              ${posterOf(d)}${coverImg(d)}
              <div class="gd-over">${d.embeddable ? `<button class="btn btn-accent btn-lg" id="gdPlay">${playIco}Play here</button>` : ''}<a class="btn btn-lg ${d.embeddable ? '' : 'btn-accent'}" href="${esc(d.url)}" target="_blank" rel="noopener noreferrer">Play on ${esc(h)} ↗</a></div>
            </div>
            <p class="gd-hint">${d.embeddable ? 'Play here runs the creator’s own page in a sandboxed frame. ' : ''}Gamie links to the creator’s site and credits them; nothing is copied or hosted here.</p>
          </div>
          <aside class="gd-info">
            <h1>${esc(d.title)}</h1>
            ${d.creator ? `<a class="gd-by" href="${crLink(d.creator)}">${crAva(d.creator)}<span>${esc(d.creator)}</span></a>` : ''}
            <p class="gd-note">${esc(d.note || '')}</p>
            ${(pk => pk ? pickBox(pk) : '')(pickOf(d))}
            <div class="dtags">${d.genre ? `<span class="chip">${esc(d.genre)}</span>` : ''}${d.is3d ? '<span class="chip">3D</span>' : '<span class="chip">2D</span>'}${eng ? `<span class="chip">${esc(eng)}</span>` : ''}${d.touch === true ? '<span class="chip">Touch</span>' : ''}${d.code ? '<span class="chip">Open source</span>' : ''}</div>
            <dl class="gd-facts">${facts.map(([k, v]) => `<dt>${k}</dt><dd>${esc(v)}</dd>`).join('')}</dl>
            <div class="gd-acts">
              <a class="btn btn-accent btn-block" href="${esc(d.url)}" target="_blank" rel="noopener noreferrer">Play on ${esc(h)} ↗</a>
              ${d.source && d.source !== d.url ? `<a class="btn btn-block" href="${esc(d.source)}" target="_blank" rel="noopener noreferrer">Where it was shared ↗</a>` : ''}
              <button class="btn btn-block" data-copy="${esc(`${LIVE}s/g/${d.slug}/`)}">Copy share link</button>
              <button class="btn btn-block savebtn ${FAVS.has(d.url) ? 'on' : ''}" data-fav="${esc(d.url)}" aria-pressed="${FAVS.has(d.url)}">${heart}<span>${FAVS.has(d.url) ? 'Saved' : 'Save'}</span></button>
            </div>
            <button class="dclaim" data-claim="${d._i}">Is this yours? Claim or remove</button>
          </aside>
        </div>
        ${d.code ? (() => {
          const rp = `Clone ${d.code} and remix ${d.title}${d.creator ? ` by ${d.creator}` : ''}: [describe your twist]. Keep the original credit and follow the license in the repo.`;
          return `<section class="section tight"><div class="remix rv"><div class="remix-l"><span class="tag"><span class="dot"></span>Open source</span><h2>Remix this game</h2><p>The creator published the source. Start from it in your own agent, keep their credit, and check the license in the repo.</p><a class="btn" href="${esc(d.code)}" target="_blank" rel="noopener noreferrer">View the source ↗</a></div><div class="remix-r"><div class="prompt" data-noi18n>${esc(rp)}</div><div class="prompt-row"><button class="copy" data-copy="${esc(rp)}">Copy prompt</button></div></div></div></section>`;
        })() : ''}
        ${(() => {
          const share = `${LIVE}s/g/${d.slug}/`, picked = pickOf(d)?.w;
          const kinds = [['featured-dark', 'Dark'], ['featured-light', 'Light'], ...(picked ? [['pick-orange', 'Weekly pick'], ['pick-dark', 'Weekly pick, dark']] : [])];
          const post = picked ? `My game ${d.title} was picked in This week in vibe gaming #${picked.no} on Gamie 🎮 ${share}`
            : `My game ${d.title} is featured on Gamie, the home of vibe gaming 🎮 ${share}`;
          return `<section class="section tight kit"><div class="sec-head"><div><h2>Share kit</h2><p>Made this game? Show it's on Gamie. Badges link back here.</p></div><a class="link" href="#/standards">Our standards</a></div>
          <div class="kit-grid">${kinds.map(([b, lab]) => {
            const alt = b.startsWith('pick') ? 'Weekly pick on Gamie' : 'Featured on Gamie', img = `${LIVE}badge/${b}.svg`;
            const html = `<a href="${share}" target="_blank" rel="noopener"><img src="${img}" alt="${alt}" width="236" height="54"></a>`, md = `[![${alt}](${img})](${share})`;
            return `<div class="kit-card"><div class="kit-prev ${b.includes('light') ? 'light' : ''}"><img src="badge/${b}.svg" alt="${alt}" width="236" height="54"></div><div class="kit-meta"><span>${lab}</span><span class="kit-btns"><button class="btn btn-sm" data-copy="${esc(html)}">HTML</button><button class="btn btn-sm" data-copy="${esc(md)}">Markdown</button></span></div></div>`;
          }).join('')}<div class="kit-card post"><p data-noi18n>${esc(post)}</p><button class="btn btn-sm" data-copy="${esc(post)}">Copy post</button></div></div></section>`;
        })()}
        ${own.length ? rail({ title: `More from ${esc(d.creator)}`, href: crLink(d.creator), more: 'Profile', items: own.slice(0, 12).map(gcard).join('') }) : ''}
        ${like.length ? rail({ title: `More ${esc(d.genre.toLowerCase())} games`, href: `#/play/${encodeURIComponent(d.genre)}`, more: `All ${esc(d.genre.toLowerCase())}`, items: like.map(gcard).join('') }) : ''}
      </section>`;
    if (window.__vtArt) { window.__vtArt = false; const gs = $('#gdStage'); if (gs) { gs.style.viewTransitionName = 'game-art'; setTimeout(() => { gs.style.viewTransitionName = ''; }, 900); } }
    $('#gdPlay')?.addEventListener('click', () => {
      played(d.url);
      const st = $('#gdStage');
      st.classList.add('playing');
      st.innerHTML = `<iframe src="${esc(d.url)}" title="${esc(d.title)}" sandbox="allow-scripts allow-same-origin allow-pointer-lock allow-popups allow-forms" allow="fullscreen; autoplay; gamepad" referrerpolicy="no-referrer"></iframe>`;
    });
    bindRails(app);
  }

  function weekPage(id) {
    const k = WEEKS.findIndex(w => w.id === id); if (k < 0) return notFound();
    const w = WEEKS[k], newer = WEEKS[k - 1], older = WEEKS[k + 1];
    const link = `${LIVE}s/week/${w.id}/`;
    app.innerHTML = `
      <section class="wkp wrap">
        <div class="crumbs"><a href="#/weeks">Weekly picks</a><span>/</span><span>Issue #${w.no}</span></div>
        <div class="wkp-head">
          <span class="tag"><span class="dot"></span>This week in vibe gaming · Issue #${w.no}</span>
          <h1>Week of ${esc(weekName(w.id))}</h1>
          <p>${esc(w.intro)}</p>
          <div class="acts"><button class="btn btn-accent" data-copy="${esc(link)}">Copy link</button><button class="btn" data-copy="${esc(xPost(w))}">Copy post for X</button></div>
        </div>
        <ol class="wkp-list">${w.games.map((p, i) => { const d = p.d; return `
          <li class="wkp-item rv">
            <a class="wkp-media" href="${gLink(d)}" aria-label="${esc(d.title)}: details and play">
              <div class="media ${d.cover ? 'has-cover' : ''}" ${d.cover && d.embeddable && canHover ? `data-ext="${esc(d.url)}"` : ''} style="${calm(d)}">${posterOf(d)}${coverImg(d)}<div class="scan"></div></div>
            </a>
            <div class="wkp-text">
              <span class="wkp-n">${String(i + 1).padStart(2, '0')}${i === 0 ? ' · Pick of the week' : ''}</span>
              <h2><a href="${gLink(d)}">${esc(d.title)}</a></h2>
              ${d.creator ? `<a class="wkp-by" href="${crLink(d.creator)}">${crAva(d.creator)}<span>${esc(d.creator)}</span></a>` : ''}
              <p>${esc(p.why)}</p>
              <div class="wkp-acts"><a class="btn btn-accent" href="${esc(d.url)}" target="_blank" rel="noopener noreferrer">Play on ${esc(host(d.url))} ↗</a><a class="link" href="${gLink(d)}">Details</a></div>
            </div>
          </li>`; }).join('')}</ol>
        <nav class="wkp-nav">${older ? `<a class="btn" href="#/week/${older.id}">← Issue #${older.no}</a>` : '<span></span>'}<a class="link" href="#/weeks">All issues</a>${newer ? `<a class="btn" href="#/week/${newer.id}">Issue #${newer.no} →</a>` : '<span></span>'}</nav>
      </section>`;
  }

  function weeksPage() {
    app.innerHTML = `
      <section class="page-head dots"><div class="wrap">
        <span class="tag"><span class="dot"></span>Every Monday</span>
        <h1>This week in <em>vibe gaming</em></h1>
        <p>Five AI-made web games we think are worth your time, picked by hand each week and credited to the people who made them. ${WEEKS.length} issue${WEEKS.length === 1 ? '' : 's'} so far.</p>
      </div></section>
      <div class="wrap"><div class="wkx">${WEEKS.map(w => `
        <a class="wkx-card rv" href="#/week/${w.id}">
          <div class="wkx-art">${w.games.slice(0, 3).map(p => `<span class="${p.d.cover ? 'has-cover' : ''}" style="${calm(p.d)}">${p.d.cover ? `<img src="${esc(p.d.cover)}" alt="" loading="lazy" referrerpolicy="no-referrer" onerror="this.remove()">` : ''}</span>`).join('')}</div>
          <div class="wkx-meta"><span class="wkp-n">Issue #${w.no}</span><h3>Week of ${esc(weekName(w.id))}</h3><p>${esc(w.intro)}</p></div>
        </a>`).join('') || '<div class="empty">The first issue is on its way.</div>'}</div></div>`;
  }

  const STANDARDS = [['Made mostly with AI', 'The creator says in public that AI wrote most of the code, and we link to where they said it.'],
    ['Free to play in a browser', 'No download, no sign-in and no payment to start playing.'],
    ['An original game', "No clones of other people's games, characters or names. Inspired by is fine; copies are not."],
    ['A real game', 'Something you can play and win, lose or score in, not a tech demo, a tool or a screensaver.'],
    ['Not a content farm', "We list a creator's best work, not hundreds of near-identical games."],
    ['Credited and respected', "We link to the creator's own page and show the image they publish. Nothing is copied or hosted here, and creators can claim or remove a listing at any time."]];
  function standardsPage() {
    app.innerHTML = `
      <section class="page-head dots"><div class="wrap">
        <span class="tag"><span class="dot"></span>Quality standards</span>
        <h1>What makes the cut</h1>
        <p>Gamie is picky on purpose. Every game here passes the same bar, and every weekly pick is chosen by a person.</p>
      </div></section>
      <div class="wrap">
        <ol class="std">${STANDARDS.map(([t, p], i) => `<li class="std-item rv"><span class="wkp-n">${String(i + 1).padStart(2, '0')}</span><h3>${esc(t)}</h3><p>${esc(p)}</p></li>`).join('')}</ol>
        <section class="std-picks rv"><h2>How weekly picks are chosen</h2><p>Each week a person picks five games that stand out for how they look, how they feel to play, or what they try. Every pick says why.</p>
          <div class="acts"><button class="btn btn-accent" data-submit-game>Submit a game</button><a class="btn" href="#/weeks">Read the picks</a></div></section>
      </div>`;
  }

  // ---------- open source: what Gamie is built on, with licenses (studio entries only where the studio exists) ----------
  const OSS = [
    ['nexu-io/opengame', 'https://github.com/nexu-io/opengame', 'Apache-2.0', 'Game-making handbooks (genres, controls, game feel, audio, quality checks). Condensed and rewritten as the knowledge the AI studio uses when it writes a game.', 'studio'],
    ['higgsfield-ai/skills', 'https://github.com/higgsfield-ai/skills', 'MIT', 'Part of those handbooks was ported from here by OpenGame. Its license and copyright travel with them.', 'studio'],
    ['three.js', 'https://github.com/mrdoob/three.js', 'MIT', 'The 3D templates and game-feel demos.', 'site'],
    ['MCP TypeScript SDK', 'https://github.com/modelcontextprotocol/typescript-sdk', 'MIT', 'The Playbook MCP server for coding agents.', 'site'],
    ['Zod', 'https://github.com/colinhacks/zod', 'MIT', 'Checks the inputs of the Playbook MCP tools.', 'site'],
    ['Geist', 'https://github.com/vercel/geist-font', 'OFL-1.1', 'The typeface of this site.', 'site'],
    ['Silkscreen', 'https://fonts.google.com/specimen/Silkscreen', 'OFL-1.1', 'The pixel display type.', 'site'],
  ];
  function openSourcePage() {
    const rows = OSS.filter(r => r[4] === 'site' || CREATE_API);
    app.innerHTML = `
      <section class="page-head dots"><div class="wrap">
        <span class="tag"><span class="dot"></span>Open source</span>
        <h1>Built on <em>open source</em></h1>
        <p>The projects Gamie uses, what each one does here, and its license. Thank you to everyone who made them.</p>
      </div></section>
      <div class="wrap">
        <ul class="oss">${rows.map(([n, u, l, w]) => `<li class="oss-item rv"><div class="oss-h"><a href="${u}" target="_blank" rel="noopener" data-noi18n>${esc(n)} ↗</a><span class="chip" data-noi18n>${esc(l)}</span></div><p>${esc(w)}</p></li>`).join('')}</ul>
        <p class="muted small oss-note">Each license is kept with the code or text that uses it. Gamie's own site, templates and MCP are open source on <a class="link" href="https://github.com/rexgu9911/playbook" target="_blank" rel="noopener">GitHub</a>.</p>
      </div>`;
  }

  // ---------- legal: terms (with content rules and refunds) and privacy, in both languages (legal.js, loaded on demand) ----------
  // The same file builds the static pages s/terms/ and s/privacy/ (tools/build_share.py). #/terms/<section> jumps to a section.
  const LEGAL_V = 1;
  const L = (en, cn) => (ZH ? cn : en);
  const legalContact = () => CONTACT_EMAIL ? `<a class="link" href="mailto:${esc(CONTACT_EMAIL)}">${esc(CONTACT_EMAIL)}</a>`
    : L('the Report button on any published game, or {{a contact email for private requests, to be added}}', '任意已发布游戏页上的举报按钮，或 {{处理私人请求的联系邮箱，待补充}}');
  const legalInline = t => esc(t).replace(/\{contact\}/g, legalContact).replace(/\{\{(.+?)\}\}/g, '<span class="lg-ph">$1</span>')
    .replace(/\[([^\]]+)\]\(([^)\s]+)\)/g, (_, x, u) => `<a class="link" href="${u}"${/^https?:/.test(u) ? ' target="_blank" rel="noopener"' : ''}>${x}</a>`);
  function legalPage(kind, jump) {
    app.innerHTML = `<section class="page-head dots"><div class="wrap"><div class="empty"><b>Loading…</b></div></div></section>`;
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
        <section class="page-head dots" data-noi18n><div class="wrap">
          <span class="tag"><span class="dot"></span>${L('Legal', '法律信息')}</span>
          <h1>${esc(d.title[k])}</h1>
          <p>${esc(d.lead[k])}</p>
          <div class="lg-meta"><span>${L('Last updated', '最后更新')}: ${date}</span>
            <nav class="lg-tabs" aria-label="${L('Legal pages', '法律页面')}"><a href="#/terms" class="${kind === 'terms' ? 'on' : ''}">${L('Terms', '服务条款')}</a><a href="#/privacy" class="${kind === 'privacy' ? 'on' : ''}">${L('Privacy', '隐私政策')}</a></nav></div>
        </div></section>
        <div class="wrap lg" data-noi18n>
          <nav class="lg-toc" aria-label="${L('On this page', '本页目录')}"><b>${L('On this page', '本页目录')}</b>${d.sections.map(x => `<button type="button" data-jump="${x.id}">${esc(x.h[k])}</button>`).join('')}</nav>
          <article class="lg-body">${d.sections.map(x => `<section id="lg-${x.id}"><h2>${esc(x.h[k])}</h2>${blocks(x.body)}</section>`).join('')}
            <p class="lg-note">${L('This is a plain-language description of how Gamie works. It is not legal advice.', '这是对 Gamie 实际做法的直白说明，不构成法律意见。')}</p></article>
        </div>`;
      $$('[data-jump]', app).forEach(b => b.addEventListener('click', () => $(`#lg-${b.dataset.jump}`)?.scrollIntoView({ behavior: CALM ? 'auto' : 'smooth', block: 'start' })));
      if (jump) requestAnimationFrame(() => $(`#lg-${jump}`)?.scrollIntoView({ block: 'start' }));
      document.title = `${d.title[k]} — Gamie`;
    });
  }

  // ---------- create: the AI game studio (create.js + cloud.js, loaded on demand; backend is the Gamie Create Worker) ----------
  // Locally: `npm run dev` in worker/. Live: PROD_CREATE_API, the deployed Worker's URL, set at launch (docs/LAUNCH.md).
  // Before launch, the owner can try a deployed Worker on the live site from their own browser only:
  //   localStorage.setItem('pb-create-api', 'https://playbook-create.<account>.workers.dev')
  const PROD_CREATE_API = '';
  const previewApi = () => { try { const v = localStorage.getItem('pb-create-api') || ''; return /^https:\/\/[a-z0-9.-]+(:\d+)?$/i.test(v) ? v : ''; } catch { return ''; } };
  const CREATE_API = LOCAL ? 'http://127.0.0.1:8787' : (PROD_CREATE_API || previewApi());
  const CREATE_V = 36, CLOUD_V = 8;
  // the studio's projects get their own place in the side nav once the studio is reachable
  if (CREATE_API) {
    const nm = document.getElementById('navMine'); if (nm) nm.hidden = false;
    // phone tab bar: the fourth tab is My games where the studio is reachable (Library moves into More)
    const t4 = document.getElementById('tabFour');
    if (t4) { t4.href = '#/create/studio'; t4.dataset.tab = 'mine'; t4.innerHTML = '<svg viewBox="0 0 24 24"><rect x="4" y="5" width="6" height="6" rx="1"/><rect x="14" y="5" width="6" height="6" rx="1"/><rect x="4" y="15" width="6" height="6" rx="1"/><rect x="14" y="15" width="6" height="6" rx="1"/></svg><span>My games</span>'; }
  }
  const libs = {};
  const loadLib = (file, v, name) => libs[file] || (libs[file] = new Promise(res => {
    const sc = document.createElement('script'); sc.src = `${file}?v=${v}`;
    sc.onload = () => res(window[name] || null); sc.onerror = () => { delete libs[file]; res(null); };
    document.head.append(sc);
  }));
  const loadCloud = () => loadLib('cloud.js', CLOUD_V, 'PB_CLOUD').then(c => c && c.init({ api: CREATE_API, esc, toast, zh: ZH, apply: I18N ? r => I18N.apply(r) : null, tr: t => (I18N ? I18N.tr(t) : t) }));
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
        const fl = u.freeFixesLeft, fd = u.freeFixesDay, hearts = fd ? Math.round((fl / fd) * 4) : 0;
        box.innerHTML = `${fd ? `<div class="hud-hp" title="${ZH ? `今天还剩 ${fl} 次免费修复` : `${fl} free fixes left today`}"><span class="hud-k">${ZH ? '免费修复' : 'FREE FIXES'}</span><span class="hud-hearts" aria-hidden="true">${[0, 1, 2, 3].map(i => `<img src="${STK(i < hearts ? 'heart' : 'heart-empty')}" alt="" width="20" height="20">`).join('')}</span><b>${fl}/${fd}</b></div>` : ''}<button class="bal" id="balBtn" aria-label="${ZH ? `余额 ${fmtN(bal)} credits，充值` : `${fmtN(bal)} credits. Buy more`}"><img class="coin3d" src="${STK('coin')}" alt="" width="28" height="28"><b>${fmtN(bal)}</b><span class="plus" aria-hidden="true">+</span></button>
          <button class="ava-btn" id="avaBtn" style="--ava-bg:${AVA_BG[a]}" aria-label="${ZH ? '账号菜单' : 'Account menu'}" aria-haspopup="menu"><img src="assets/v4/ava/mascot-${a}.webp" alt="" width="32" height="32"><i aria-hidden="true"></i></button>`;
        if (acctPrev !== null && bal > acctPrev) { const g = document.createElement('span'); g.className = 'gain'; g.textContent = `+${fmtN(bal - acctPrev)}`; $('#balBtn').append(g); $('#balBtn').classList.add('spin'); hud(`+${fmtN(bal - acctPrev)} CREDITS`, 'coin'); }
        acctPrev = bal;
        $('#balBtn').onclick = () => cloud.topUp();
        $('#avaBtn').onclick = e => {
          e.stopPropagation(); if (document.getElementById('acctMenu')) { closeMenu(); return; }
          const m = document.createElement('div'); m.className = 'acct-menu'; m.id = 'acctMenu'; m.setAttribute('role', 'menu');
          m.innerHTML = `<div class="who"><span class="ava-btn" style="--ava-bg:${AVA_BG[a]}"><img src="assets/v4/ava/mascot-${a}.webp" alt=""></span><div><b data-noi18n>${esc(acctName(u))}</b><span>${fmtN(bal)} credits</span></div></div>
            <a href="#/create/studio" role="menuitem">${ZH ? '我的游戏' : 'My games'}</a>
            <button data-buy role="menuitem">${ZH ? '买 credits' : 'Buy credits'}<span class="n">${fmtN(bal)}</span></button>
            <a href="#/library" role="menuitem">${ZH ? '游戏库' : 'Library'}</a>
            <button data-out role="menuitem">${ZH ? '退出登录' : 'Sign out'}</button>`;
          document.body.append(m);
          m.querySelector('[data-buy]').onclick = () => { closeMenu(); cloud.topUp(); };
          m.querySelector('[data-out]').onclick = () => { closeMenu(); cloud.signOut(); };
          m.querySelectorAll('a').forEach(x => { x.onclick = closeMenu; });
        };
      };
      addEventListener('click', e => { if (!e.target.closest('#acctMenu, #avaBtn')) closeMenu(); });
      addEventListener('keydown', e => { if (e.key === 'Escape') closeMenu(); });
      addEventListener('hashchange', closeMenu);
      cloud.ready.then(() => draw(cloud.user)); cloud.on(draw);
    });
  }
  // sidebar: recent games (the studio's projects, or recently played) and this week's issue
  async function renderSide() {
    const box = document.getElementById('sideRecent'); if (!box) return;
    let items = [], label = '';
    if (CREATE_API) { items = (await readProjects()).slice(0, 8).map(p => ({ href: `#/create/studio/${p.id}`, t: p.title || (ZH ? '未命名游戏' : 'Untitled game'), h: hueOf(p.id) })); label = ZH ? '最近的游戏' : 'Recent'; }
    else { items = recentGames().slice(0, 8).map(d => ({ href: gLink(d), t: d.title, h: hashHue(d.title + d.url) })); label = ZH ? '最近玩过' : 'Recently played'; }
    box.innerHTML = `<div class="sr-k"><span>${label}</span></div>` + (items.length
      ? items.map(x => `<a href="${x.href}" style="--h:${x.h}" data-noi18n><i aria-hidden="true"></i>${esc(x.t)}</a>`).join('')
      : `<div class="sr-empty"><img src="${STK('mascot')}" alt=""><b>${ZH ? '还没有游戏' : 'No games yet'}</b><span>${CREATE_API ? (ZH ? '做一款，它就会出现在这里' : 'Make one and it shows up here') : (ZH ? '玩过的游戏会出现在这里' : 'Games you play show up here')}</span></div>`);
    const pr = document.getElementById('sidePromo'), issue = WEEKS[0];
    if (pr && issue) {
      const pics = issue.games.map(g => g.d).filter(d => d.cover).slice(0, 3);
      pr.href = `#/week/${issue.id}`; pr.hidden = false;
      pr.innerHTML = `<span class="k">${ZH ? `每周精选 · 第 ${issue.no} 期` : `Weekly picks · Issue ${issue.no}`}</span><b>${ZH ? '这周值得玩的 AI 游戏' : 'AI games worth playing this week'}</b><span class="pics">${pics.map(d => `<img src="${esc(d.cover)}" alt="" loading="lazy" referrerpolicy="no-referrer" onerror="this.remove()">`).join('')}</span><span class="go">${ZH ? '阅读本期' : 'Read the issue'}</span>`;
    }
  }
  renderSide(); addEventListener('hashchange', () => setTimeout(renderSide, 50));
  // sidebar rail: the toggle in the sidebar header collapses it to icons; the choice is remembered in this browser
  (() => {
    const KEY = 'pb-side-mini', btn = document.getElementById('sideToggle');
    const set = on => { document.body.classList.toggle('side-mini', on); if (btn) { btn.setAttribute('aria-pressed', on); btn.setAttribute('aria-label', on ? (ZH ? '展开侧栏' : 'Expand sidebar') : (ZH ? '收起侧栏' : 'Collapse sidebar')); } };
    try { set(localStorage.getItem(KEY) === '1'); } catch { set(false); }
    btn?.addEventListener('click', () => { const on = !document.body.classList.contains('side-mini'); set(on); try { localStorage.setItem(KEY, on ? '1' : '0'); } catch {} dispatchEvent(new Event('resize')); });
    // a two-line tip for the collapsed rail (name + what it is for), like a game menu
    const TIPS = { new: ['Describe it, we build it', '说出点子，我们来做'], home: ['Make a game, see what is new', '做游戏、看新鲜'], play: ['AI games worth playing', '值得玩的 AI 游戏'], mine: ['Games you made', '你做过的游戏'], library: ['Saved and recently played', '收藏和最近玩过'], weeks: ['The best of the week', '这周最好玩的'], creators: ['People making games', '做游戏的人'], search: ['Games, creators, genres', '找游戏、创作者、类型'], lang: ['English / 中文', '中文 / English'], submit: ['Add a game you love', '推荐一款你喜欢的游戏'] };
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
    app.innerHTML = `<section class="cr-wrap"><div id="crRoot"><div class="empty"><b>Loading the studio…</b>It takes a moment the first time.</div></div></section>`;
    Promise.all([loadLib('create.js', CREATE_V, 'PB_CREATE'), loadCloud()]).then(([lib, cloud]) => {
      const box = $('#crRoot'); if (!box?.isConnected) return;
      if (!lib) { box.innerHTML = '<div class="empty"><b>Could not load the studio</b>Check your connection and reload the page.</div>'; I18N?.apply(box); return; }
      lib.mount(box, { api: CREATE_API, cloud, open: open || null, esc, toast, track, copy: txt => copy(txt), apply: I18N ? r => I18N.apply(r) : null, tr: t => (I18N ? I18N.tr(t) : t), zh: ZH,
        recipes: games.filter(g => !g.parent).map(g => ({ id: g.id, title: g.title, src: g.src, cover: g.cover || '', genre: g.genres?.[0] || '' })), genres: STARTER_GENRES });
    });
  }

  // ---------- moderation (#/create/admin): the report queue, for moderators only (admin.js, loaded on demand) ----------
  const ADMIN_V = 6;
  function adminPage() {
    app.innerHTML = `<section class="page-head dots"><div class="wrap"><div class="empty"><b>Loading…</b></div></div></section>`;
    Promise.all([loadLib('admin.js', ADMIN_V, 'PB_ADMIN'), loadCloud()]).then(([lib, cloud]) => {
      if (!app.isConnected) return;
      if (!lib || !cloud) { app.innerHTML = '<section class="wrap"><div class="empty"><b>Could not load this page</b>Check your connection and reload the page.</div></section>'; I18N?.apply(app); return; }
      lib.mount(app, { cloud, esc, toast, zh: ZH, apply: I18N ? r => I18N.apply(r) : null });
    });
  }

  // ---------- made on Gamie: games people published from the studio (served sandboxed by the Worker) ----------
  const hueOf = s => [...String(s)].reduce((h, c) => (h * 31 + c.charCodeAt(0)) % 360, 7);
  const madeCard = g => `<a class="made-card rv" href="#/m/${esc(g.id)}" style="--h:${hueOf(g.id)}"><div class="made-poster ${g.coverUrl ? 'has-cover' : ''}"${g.clipUrl && canHover ? ` data-clip="${esc(g.clipUrl)}"` : ''}>${g.coverUrl ? `<img src="${esc(g.coverUrl)}" alt="" loading="lazy">` : `<b data-noi18n>${esc(g.title)}</b>`}<span class="chip">Made on Gamie</span><span class="made-plays">${playIco}${g.plays}</span><span class="playbtn" aria-hidden="true">${playIco}</span></div><div class="made-meta"><h3 data-noi18n>${esc(g.title)}</h3><span class="gby">${g.author ? `${crAva(g.author)}<span data-noi18n>${esc(g.author)}</span>` : ''}<span class="gsub">♥ ${g.likes}</span></span></div></a>`;
  async function fillMade(el, path, title, sub, empty) {
    if (!el || !CREATE_API) return;
    try {
      const cloud = await loadCloud(); if (!cloud) return;
      if (path === '/api/me/games') { await cloud.ready; if (!cloud.user) return; }
      const list = (await cloud.getJSON(path)).games || [];
      if (!el.isConnected || (!list.length && !empty)) return;
      el.hidden = false;
      el.innerHTML = `<div class="sec-head"><div><h2>${title}</h2>${sub ? `<p>${sub}</p>` : ''}</div><a class="link" href="#/create/studio">Make one</a></div>${list.length ? `<div class="made-wall">${list.map(madeCard).join('')}</div>` : `<div class="empty"><b>Nothing published yet</b>Publish a game from the studio and it shows up here.</div>`}`;
      hydrate(el);
    } catch {}
  }
  async function madePage(gid) {
    app.innerHTML = `<section class="page-head dots"><div class="wrap"><div class="empty"><b>Loading the game…</b></div></div></section>`;
    const cloud = await loadCloud();
    let g;
    try { g = (await cloud.getJSON(`/api/games/${encodeURIComponent(gid)}`)).game; } catch { if (app.isConnected) notFound(); return; }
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
                <button class="btn btn-sm" id="mdShare">Copy link</button>
                <a class="btn btn-sm" href="${esc(g.playUrl)}" target="_blank" rel="noopener">Full screen ↗</a>
                ${g.mine ? '' : `<button class="link" id="mdReport">Report</button>`}
              </div>
              <section class="made-board" id="mdBoard" hidden></section>
              <a class="mp-cta" href="#/create"><b>Make your own game</b><span>Describe it in a sentence. The AI plans it with you and builds it.</span></a>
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
        if (!cloud.user && !(await cloud.signIn(ZH ? '登录后可以改编这款游戏，改编免费。' : 'Sign in to remix this game. Remixing is free.'))) return;
        try { const j = await cloud.getJSON(`/api/games/${gid}/remix`, { method: 'POST' }); location.hash = `#/create/studio/${j.projectId}`; } catch (e) { toast(e.message); }
      });
      $('#mdShare').addEventListener('click', () => { copy(location.href.split('?')[0]); cloud.req('/api/metrics/share', { method: 'POST' }).catch(() => {}); });
      $('#mdReport')?.addEventListener('click', () => cloud.dialog(`<h2>${ZH ? '举报这款游戏' : 'Report this game'}</h2><form class="pbd-form" id="pbdRep"><label class="pbd-l" for="pbdR">${ZH ? '哪里有问题？' : "What's wrong with it?"}</label><input id="pbdR" maxlength="500" required><button class="btn btn-accent" type="submit">${ZH ? '提交' : 'Send report'}</button></form><p class="pbd-err" id="pbdErr"></p>`, (box, close) => {
        box.querySelector('#pbdRep').addEventListener('submit', async e => { e.preventDefault(); try { await cloud.req(`/api/games/${gid}/report`, { method: 'POST', body: { reason: box.querySelector('#pbdR').value } }); toast(ZH ? '谢谢，我们会看一下。' : 'Thanks, we will take a look.'); close(true); } catch (x) { box.querySelector('#pbdErr').textContent = x.message; } });
      }));
      fillMade($('#madeRail'), '/api/games?sort=new&limit=12', 'More made on Gamie', 'New games people made with the AI studio and published.');
    };
    draw();
    cloud.req(`/api/games/${gid}/play`, { method: 'POST' }).catch(() => {});

    // Leaderboard: the game reports scores with window.playbook.gameOver(score) (the SDK is added when it is served).
    // Signed-in players' scores are saved (best per player); others are asked to sign in. Shown once there is a score.
    let board = { scores: [], you: null }, pending = null, lastAt = 0;
    const drawBoard = note => {
      const el = $('#mdBoard'); if (!el) return;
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
    const onScore = e => {
      if (!document.body.contains($('#mdBoard'))) return removeEventListener('message', onScore);
      const f = $('.made-frame iframe');
      const d = e.data;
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
      ['Let your agent wire it up', 'Ask your coding agent to use the files, and add game feel with the Playbook MCP.'],
      ['Share the game', 'Made something good? Submit it. The best ones go into the weekly picks, credited to you.'],
    ];
    app.innerHTML = `
      <section class="page-head dots st-head"><div class="wrap">
        <span class="tag"><span class="dot"></span>Gamie Studio · free · runs in your browser</span>
        <h1>Make <em>game-ready</em> assets</h1>
        <p>Sound effects, pixel sprites and music loops you can drop straight into your game. Everything is made on your device: no account, no upload, no cost, and what you make is yours to use however you like.</p>
        <div class="st-tabs" role="tablist" aria-label="Studio tools">${STUDIO_TOOLS.map(([k, n, d]) => `<a class="st-tab ${k === t[0] ? 'on' : ''}" href="#/studio/${k}" role="tab" aria-selected="${k === t[0]}"><b>${n}</b><span>${d}</span></a>`).join('')}</div>
      </div></section>
      <div class="wrap">
        <section class="st-tool" id="stTool" aria-live="polite"><div class="empty"><b>Loading the studio…</b>It takes a moment the first time.</div></section>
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

  function savedPage() {
    const saved = DISC.filter(d => FAVS.has(d.url)), rec = recentGames();
    const picks = (WEEKS[0]?.games || []).map(p => p.d);
    app.innerHTML = `
      <section class="page-head dots"><div class="wrap">
        <span class="tag"><span class="dot"></span>Library</span>
        <h1>Your library</h1>
        <p>Games you played and saved, kept in this browser. No account needed.</p>
        <div class="lib-stats"><span><b>${rec.length}</b> played</span><span><b>${saved.length}</b> saved</span></div>
      </div></section>
      <div class="wrap">
        ${CREATE_API ? '<section class="section tight" id="myGames" hidden></section>' : ''}
        ${rec.length ? `<section class="section tight"><div class="sec-head"><div><h2>Recently played</h2></div><button class="link" id="libClear">Clear history</button></div><div class="wall">${rec.map(gcard).join('')}</div></section>` : ''}
        <section class="section tight"><div class="sec-head"><div><h2>Saved</h2></div></div>
          ${saved.length ? `<div class="wall">${saved.map(gcard).join('')}</div>` : `<div class="empty"><b>Nothing saved yet</b>Tap ♡ on any game to save it here.</div>`}</section>
        ${!rec.length && !saved.length && picks.length ? `<section class="section tight"><div class="sec-head"><div><h2>Start with this week's picks</h2></div><a class="link" href="#/play">Play all games</a></div><div class="wall">${picks.map(gcard).join('')}</div></section>` : ''}
      </div>`;
    $('#libClear')?.addEventListener('click', () => { RECENT.length = 0; try { localStorage.removeItem(REC_KEY); } catch {} unhydrate(app); savedPage(); hydrate(); });
  }

  function guidesPage() {
    app.innerHTML = `
      <section class="page-head dots"><div class="wrap">
        <span class="tag"><span class="dot"></span>Guides</span>
        <h1>Where to start</h1>
        <p>Short lists of the vibe-coded games worth your time, picked by theme and kept up to date as new games arrive.</p>
      </div></section>
      <div class="wrap"><div class="wkx">${GUIDES.map(g => `
        <a class="wkx-card rv" href="#/guide/${g.slug}">
          <div class="wkx-art">${g.games.filter(d => d.cover).slice(0, 3).map(d => `<span class="has-cover" style="${calm(d)}"><img src="${esc(d.cover)}" alt="" loading="lazy" referrerpolicy="no-referrer" onerror="this.remove()"></span>`).join('')}</div>
          <div class="wkx-meta"><span class="wkp-n">${g.games.length} games</span><h3>${esc(g.title)}</h3><p>${esc(g.intro)}</p></div>
        </a>`).join('')}</div></div>`;
  }

  function guidePage(slug) {
    const g = GUIDES.find(x => x.slug === slug); if (!g) return notFound();
    app.innerHTML = `
      <section class="wkp wrap">
        <div class="crumbs"><a href="#/guides">Guides</a><span>/</span><span>${esc(g.title)}</span></div>
        <div class="wkp-head">
          <span class="tag"><span class="dot"></span>Guide · ${g.games.length} games</span>
          <h1>${esc(g.title)}</h1>
          <p>${esc(g.intro)}</p>
          <div class="acts"><button class="btn btn-accent" data-copy="${esc(`${LIVE}s/guides/${g.slug}/`)}">Copy link</button><a class="btn" href="#/guides">All guides</a></div>
        </div>
        <ol class="wkp-list">${g.games.map((d, i) => `
          <li class="wkp-item rv">
            <a class="wkp-media" href="${gLink(d)}" aria-label="${esc(d.title)}: details and play">
              <div class="media ${d.cover ? 'has-cover' : ''}" ${d.cover && d.embeddable && canHover ? `data-ext="${esc(d.url)}"` : ''} style="${calm(d)}">${posterOf(d)}${coverImg(d)}<div class="scan"></div></div>
            </a>
            <div class="wkp-text">
              <span class="wkp-n">${String(i + 1).padStart(2, '0')}</span>
              <h2><a href="${gLink(d)}">${esc(d.title)}</a></h2>
              ${d.creator ? `<a class="wkp-by" href="${crLink(d.creator)}">${crAva(d.creator)}<span>${esc(d.creator)}</span></a>` : ''}
              <p>${esc(d.note || '')}</p>
              <div class="wkp-acts"><a class="btn btn-accent" href="${esc(d.url)}" target="_blank" rel="noopener noreferrer">Play on ${esc(host(d.url))} ↗</a><a class="link" href="${gLink(d)}">Details</a>${favBtn(d)}</div>
            </div>
          </li>`).join('')}</ol>
      </section>`;
  }

  function discoverPage(arg = '') {
    const count = k => DISC.reduce((m, d) => (d[k] && (m[d[k]] = (m[d[k]] || 0) + 1), m), {});
    const genres = Object.entries(count('genre')).sort((a, b) => b[1] - a[1]).map(x => x[0]);
    const plats = Object.keys(PLATFORMS).filter(p => count('platform')[p]);
    const live = DISC.filter(d => d.embeddable).length;
    const g0 = genres.includes(arg) ? arg : 'All';
    // filters live in the address (#/play/Racing?p=itch&3d&touch&sort=az&n=96) so Back and shared links keep them
    const q = new URLSearchParams(location.hash.split('?')[1] || '');
    Object.assign(dstate, { genre: g0, platform: plats.includes(q.get('p')) ? q.get('p') : 'All', d3: q.has('3d'), touch: q.has('touch'),
      sort: q.get('sort') === 'az' ? 'az' : 'new', n: Math.min(Math.max(+q.get('n') || DPAGE, DPAGE), 2000) });
    app.innerHTML = `
      <section class="v4-phead"><div class="v4-gridbg" aria-hidden="true" style="position:absolute;inset:0;z-index:-1"></div><div class="wrap">
        <span class="v4-k">${ZH ? `${DISC.length} 款游戏 · 每周更新` : `${DISC.length} games · updated every week`}</span>
        <h1>Play</h1>
        <button class="v4-search" data-search><svg viewBox="0 0 24 24" aria-hidden="true"><circle cx="11" cy="11" r="7"/><path d="M20 20l-3.5-3.5"/></svg><span>Search games, creators…</span><kbd>/</kbd></button>
        <div class="v4-plinks"><a href="#/weeks">Weekly picks</a><a href="#/creators">Meet the creators</a><a href="#/saved">Saved (${FAVS.size})</a><a href="#/guides">Guides</a><button data-submit-game>Submit a game</button></div>
      </div></section>
      <div class="wrap">
        ${CREATE_API && g0 === 'All' ? '<section class="section tight" id="madeRail" hidden></section>' : ''}
        ${g0 === 'All' ? `<section class="rand"><div class="sec-head"><div><h2>Three at random</h2><p>Not sure what to play? Let the arcade pick.</p></div><button class="btn" id="randBtn">Shuffle ↻</button></div><div class="wall three" id="rand3"></div></section>
        <div class="gtiles small">${genreTiles(12)}</div>` : ''}
        <div class="controls">
          <div class="pills" id="dGenres"><button class="pill ${g0 === 'All' ? 'on' : ''}" data-v="All">All</button><button class="pill ${dstate.d3 ? 'on' : ''}" id="d3d" aria-pressed="${dstate.d3}">3D only</button><button class="pill ${dstate.touch ? 'on' : ''}" id="dtouch" aria-pressed="${dstate.touch}">Touch-friendly</button>${genres.map(g => `<button class="pill ${g === g0 ? 'on' : ''}" data-v="${esc(g)}">${esc(g)}</button>`).join('')}</div>
          <div class="seg" id="dSort"><button data-v="new" class="${dstate.sort === 'new' ? 'on' : ''}">Newest</button><button data-v="az" class="${dstate.sort === 'az' ? 'on' : ''}">A–Z</button></div>
        </div>
        <div class="controls">
          <div class="pills" id="dPlats"><span class="plabel">Found on</span><button class="pill ${dstate.platform === 'All' ? 'on' : ''}" data-v="All">Anywhere</button>${plats.map(p => `<button class="pill ${dstate.platform === p ? 'on' : ''}" data-v="${p}">${PLATFORMS[p]}</button>`).join('')}</div>
          <span class="dcount"><span id="discCount"></span>${canHover ? ` · ${live} preview on hover` : ''}</span>
        </div>
        <div class="wall" id="discGrid"></div>
        <div class="more-row"><button class="btn" id="discMore" hidden>Show more</button></div>
        <p class="note dfoot">Listings are links to third-party pages that their creators made public. Titles and credits are shown as given at the source; each link was last checked on the date in our index. Creators can claim or remove a listing from its card at any time.${LOCAL ? ' <a href="#/review" class="dclaim">Review queue</a>' : ''}</p>
      </div>`;
    const pick = (id, key) => $(id).addEventListener('click', e => {
      const b = e.target.closest('[data-v]'); if (!b) return;
      dstate[key] = b.dataset.v; dstate.n = DPAGE; $$(id + ' [data-v]').forEach(x => x.classList.toggle('on', x === b)); drawDiscover();
    });
    pick('#dGenres', 'genre'); pick('#dPlats', 'platform'); pick('#dSort', 'sort');
    $('#d3d').addEventListener('click', e => { dstate.d3 = !dstate.d3; dstate.n = DPAGE; e.currentTarget.classList.toggle('on', dstate.d3); e.currentTarget.setAttribute('aria-pressed', dstate.d3); drawDiscover(); });
    $('#dtouch').addEventListener('click', e => { dstate.touch = !dstate.touch; dstate.n = DPAGE; e.currentTarget.classList.toggle('on', dstate.touch); e.currentTarget.setAttribute('aria-pressed', dstate.touch); drawDiscover(); });
    $('#discMore').addEventListener('click', () => { dstate.n += DPAGE; drawDiscover(true); });
    const rand = () => {
      const pool = DISC.filter(d => d.cover), pickN = [];
      while (pickN.length < 3 && pool.length) pickN.push(pool.splice(Math.floor(Math.random() * pool.length), 1)[0]);
      const box = $('#rand3'); if (!box) return;
      swap(box, pickN.map(gcard).join(''));
    };
    if ($('#randBtn')) { $('#randBtn').addEventListener('click', rand); rand(); }
    drawDiscover();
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
      <div class="tabs" id="rtabs"><button class="on" data-t="prompt">With Playbook MCP</button><button data-t="plain">Without MCP</button></div>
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
  const PAGES = [['Weekly picks', '#/weeks'], ['Quality standards', '#/standards'], ['Guides', '#/guides'], ['Library', '#/library'], ['Play all games', '#/play'], ['Creators', '#/creators'], ['Create', '#/create'], ['Game feel (mechanics)', '#/mechanics'], ['Open recipes', '#/games'], ['Connect Playbook MCP', '#/mcp'], ['Open source', '#/open-source'], ['Terms of Service', '#/terms'], ['Privacy Policy', '#/privacy'], ['Studio: sound effects', '#/studio/sfx'], ['Studio: pixel sprites', '#/studio/sprites'], ['Studio: music loops', '#/studio/music']];
  let cmdkItems = [], cmdkSel = 0;
  const lc = s => String(s || '').toLowerCase();
  function searchAll(q) {
    const words = lc(q).trim().split(/\s+/).filter(Boolean), any = words.length > 0;
    const hit = hay => words.every(w => hay.includes(w));
    const G = games.filter(g => any ? hit(lc([g.title, g.by, g.genres.join(' '), g.is3d ? '3d three.js' : '2d canvas', g.style, g.parent ? 'remix' : 'original'].join(' '))) : !g.parent)
      .slice(0, any ? 6 : 3).map(g => ({ group: 'Gamie recipes', title: g.title, sub: `${g.by} · ${g.genres.join(' · ')}`, href: `#/game/${g.id}`, c1: g.colors[0], c2: g.colors[1], go: 'Play' }));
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
  const goItem = it => { if (!it) return; closeSearch(); clickNav = Date.now(); location.hash = it.href; };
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
  function toast(msg) { toastEl.textContent = I18N ? I18N.tr(msg) : msg; toastEl.classList.add('on'); clearTimeout(toastT); toastT = setTimeout(() => toastEl.classList.remove('on'), Math.max(1800, toastEl.textContent.length * 55)); }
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
    const t = $('.h5-idea, .hk-idea'); if (!t) return;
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
    if (e.target.closest('[data-lang]')) { try { localStorage.setItem('pb-lang', ZH ? 'en' : 'zh'); } catch {} return location.reload(); }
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
    // old or retired routes (the Jam and Publish pages return when they are real)
    const moved = { charts: '#/play', creator: '#/creators', jam: '#/play', publish: '#/create', make: '#/create' }[page];
    if (moved) { location.replace(moved); return; }
    if (curHash !== null) SCROLL[curHash] = scrollY;
    const back = Date.now() - clickNav > 700 ? SCROLL[hash] : undefined;
    curHash = hash;
    unhydrate(app);
    stopPreview(); closeSearch();
    closeModal();
    const nav = { '': 'home', play: 'play', discover: 'play', g: 'play', week: 'weeks', weeks: 'weeks', guides: 'play', guide: 'play', standards: 'play', creators: 'creators', c: 'creators', review: 'play', m: 'play', made: 'play',
      create: 'create', studio: 'create', game: 'create', games: 'create', mechanics: 'create', mechanic: 'create', mcp: 'create', library: 'library', saved: 'library' }[page];
    $$('[data-nav]').forEach(a => a.classList.toggle('on', a.dataset.nav === nav));
    const tab = page === 'create' && arg === 'studio' ? 'mine' : { home: 'home', play: 'play', weeks: 'play', creators: 'play', library: 'library' }[nav];
    setMore(false);
    $$('[data-tab]').forEach(a => a.classList.toggle('on', a.dataset.tab === tab));
    const a = decodeURIComponent(arg);
    document.body.classList.remove('on-scene'); if (navEl) navEl.classList.toggle('over', false);
    ({ '': home, intro: introPage, create: () => (a === 'studio' ? (CREATE_API ? createPage(sub) : notFound()) : a === 'admin' ? (CREATE_API ? adminPage() : notFound()) : createHub()), m: () => (CREATE_API ? madePage(a) : notFound()), made: () => madeGamePage(a), studio: () => studioPage(a), library: savedPage, standards: standardsPage, saved: savedPage, guides: guidesPage, guide: () => guidePage(a), week: () => weekPage(a), weeks: weeksPage, g: () => discGamePage(a), play: () => discoverPage(a), discover: () => discoverPage(a), creators: creatorsPage, c: () => creatorProfile(a), games: () => gamesPage(a), mcp: mcpPage, 'open-source': openSourcePage, terms: () => legalPage('terms', a), privacy: () => legalPage('privacy', a), game: () => gamePage(a), mechanics: mechanicsPage, mechanic: () => mechanicPage(a), review: LOCAL ? reviewPage : notFound }[page] || notFound)();
    hydrate();
    fillMade($('#madeRail'), '/api/games?sort=new&limit=12', 'Made on Gamie', '');
    fillMade($('#myGames'), '/api/me/games', 'Your published games', 'Games you made in the studio and published.', true);
    window.scrollTo(0, back || 0);
    if (focusMakeNext) { focusMakeNext = false; requestAnimationFrame(() => setTimeout(focusMake, 60)); }
    if (sub === 'kit') requestAnimationFrame(() => $('.kit')?.scrollIntoView({ block: 'start' }));
    if (sub === 'claim') { if (page === 'g' && G_BY[a]) claimModal(G_BY[a]._i); if (page === 'c' && crBySlug[a]) claimCreatorModal(a); }
    const ttl = page === 'game' && byId[a] ? byId[a].title : page === 'made' && MADE.find(x => x.id === a) ? MADE.find(x => x.id === a).title : page === 'mechanic' && mechBySlug[a] ? mechBySlug[a].name : page === 'c' && crBySlug[a] ? crBySlug[a].handle : page === 'g' && G_BY[a] ? G_BY[a].title : page === 'week' && WEEKS.find(w => w.id === a) ? `Week of ${weekName(a)}` : page === 'guide' && GUIDES.find(x => x.slug === a) ? GUIDES.find(x => x.slug === a).title
      : { intro: 'Make a game from one sentence', m: CREATE_API ? 'Made on Gamie' : '', create: a === 'studio' ? (CREATE_API ? 'AI game studio' : '') : a === 'admin' ? (CREATE_API ? 'Moderation' : '') : 'Create', studio: 'Studio', library: 'Library', standards: 'Quality standards', saved: 'Library', guides: 'Guides', weeks: 'Weekly picks', play: 'Play', discover: 'Play', creators: 'Creators', mechanics: 'Game feel', games: 'Templates', mcp: 'Connect MCP', 'open-source': 'Open source', terms: 'Terms of Service', privacy: 'Privacy Policy' }[page];
    document.title = ttl ? `${ttl} — Gamie` : 'Gamie — the home of vibe gaming';
    track('/' + path.replace(/^\//, ''), document.title);
    if (I18N) document.title = I18N.tr(document.title);
  }
  window.addEventListener('hashchange', route);
  I18N?.apply(document.body);
  $$('[data-lang]').forEach(b => { const t = $('.lang-t', b) || b; t.textContent = ZH ? 'EN' : '中文'; b.setAttribute('aria-label', ZH ? 'Switch to English' : '切换到中文'); });
  rollify(document.querySelector('#nav')); rollify(document.querySelector('.footer'));
  route();
})();
