// The offline download of a published game (E2, 2026-12-10), loaded on demand by app.js on its author's game page.
// One zip that plays without Gamie: the game's own files (GET /api/games/:id/export, worker/src/games.ts), the engine files
// it really imports (followed from engine.gamie.io; 2D runtime games: Gamie's pinned Phaser copy there), the kit models and textures it uses (from its pre-publish check and its
// code, fetched from assets.gamie.io), licences and credits, a README, and a small "Made with Gamie" link to its page.
// Built in the browser so the Worker never carries megabytes; both hosts allow it (Access-Control-Allow-Origin: *).
//   const r = await PB_EXPORT.build(data, { onStep })   ->  { name, bytes (Uint8Array, a zip), missing: [urls] }
(function () {
  'use strict';

  const ENGINE = 'https://engine.gamie.io/';
  const KIT_NEW = 'https://assets.gamie.io/kit/v1/', KIT_OLD = 'https://gamie.io/kit/';   // engine v1.1+ / v1.0 (and plain three.js games)
  const GAME = 'https://game.invalid/';   // where the game's own files pretend to live while imports are followed

  // ---------- module imports ----------
  // `from "x"`, `import "x"`, `import("x")`, `export * from "x"`: each alternative is bounded, so this stays linear on
  // megabytes of minified code. A false hit (the words inside a string) resolves to nothing or to a file that isn't there,
  // and is skipped.
  const SPEC = /\bfrom\s*(["'])([^"'\n]{1,300})\1|\bimport\s*(?:\(\s*)?(["'])([^"'\n]{1,300})\3/g;
  function specifiers(code) {
    const out = new Set(); let m; SPEC.lastIndex = 0;
    while ((m = SPEC.exec(code))) out.add(m[2] || m[4]);
    return [...out];
  }
  // the first <script type="importmap"> of a page, parsed, or {}
  function importMap(html) {
    const at = html.search(/<script[^>]{0,200}type\s*=\s*["']?importmap/i); if (at < 0) return {};
    const s = html.indexOf('>', at), e = html.indexOf('</script', s); if (s < 0 || e < 0) return {};
    try { return JSON.parse(html.slice(s + 1, e)).imports || {}; } catch { return {}; }
  }
  // a specifier as the browser would resolve it from `base` (a file's URL) with the page's import map, or null
  function resolve(spec, base, map) {
    if (/^(\.{1,2})?\//.test(spec)) { try { return new URL(spec, base).href; } catch { return null; } }
    if (/^https:\/\//.test(spec)) return spec;
    if (map[spec]) return abs(map[spec]);
    let best = '';
    for (const k of Object.keys(map)) if (k.endsWith('/') && spec.startsWith(k) && k.length > best.length) best = k;
    return best ? abs(map[best]) + spec.slice(best.length) : null;
  }
  const abs = u => { try { return new URL(u, GAME).href; } catch { return ''; } };

  // ---------- kit files ----------
  const KIT_RX = /["'`]((?:https:\/\/assets\.gamie\.io\/kit\/v\d+\/|https:\/\/gamie\.io\/kit\/)?((?:kaykit|kenney|polyhaven)[a-z0-9-]*\/[^"'`?#\s<>]{1,200}\.(?:glb|gltf|bin|png|jpe?g|webp|ktx2|ogg|mp3|wav)))["'`]/gi;
  // kit path -> the URL it is fetched from: the address written in the code, else the kit that engine version loads by default
  // a path inside the zip never climbs out of its folder ("..", ".", backslashes, empty parts)
  const safePath = p => /^(kaykit|kenney|polyhaven)[a-z0-9-]*\/[^?#]+$/i.test(p) && !p.split('/').some(x => x === '' || x === '.' || x === '..') && !p.includes('\\');
  function kitFiles(texts, credits, kitBase) {
    const out = new Map();
    for (const c of credits || []) for (const f of c.files || []) if (typeof f === 'string' && safePath(f)) out.set(f, kitBase + f);
    for (const t of texts) { let m; KIT_RX.lastIndex = 0; while ((m = KIT_RX.exec(t))) if (safePath(m[2])) out.set(m[2], m[1].startsWith('https://') ? m[1] : (out.get(m[2]) || kitBase + m[2])); }
    return out;
  }

  // a .gltf names its buffers and images by relative paths ("Floor.bin", "texture.png"); data: ones are inside it already
  function gltfParts(bytes) {
    try {
      const j = JSON.parse(new TextDecoder().decode(bytes));
      return [...(j.buffers || []), ...(j.images || [])].map(x => x && x.uri).filter(u => typeof u === 'string' && u && !/^[a-z][a-z0-9+.-]*:/i.test(u) && !u.startsWith('/'));
    } catch { return []; }
  }

  // ---------- the page ----------
  // window.playbook without Gamie: scores go nowhere, saves stay in this browser (the platform SDK in the engine already
  // works this way on its own). Same calls as the SDK the Worker adds when it serves a game (worker/src/games.ts SDK).
  const OFFLINE_SDK = `<script>window.GAMIE_KIT="./kit/";window.playbook=window.playbook||(function(){var K="gamie-save:"+location.pathname;function s(){try{return localStorage}catch(e){return null}}function n(){}return{ready:n,gameOver:n,submitScore:n,save:function(v){try{var j=JSON.stringify(v),t=s();if(j&&j.length<=16384&&t)t.setItem(K,j)}catch(e){}},load:function(){try{var t=s(),j=t&&t.getItem(K);return Promise.resolve(j?JSON.parse(j):null)}catch(e){return Promise.resolve(null)}}}})();</script>`;
  const badge = (url, title) => `<a href="${attr(url)}" target="_blank" rel="noopener" title="${attr(title)} on Gamie" style="position:fixed;right:8px;bottom:8px;z-index:2147483647;padding:5px 9px;border-radius:999px;background:rgba(10,10,12,.62);color:#fff;font:600 11px/1 system-ui,-apple-system,Segoe UI,sans-serif;letter-spacing:.01em;text-decoration:none;-webkit-tap-highlight-color:transparent">Made with Gamie</a>`;
  const attr = s => String(s).replace(/&/g, '&amp;').replace(/"/g, '&quot;').replace(/</g, '&lt;');
  // the offline SDK right after <head ...> (after a <meta charset> that follows closely, so it stays in the first bytes),
  // else before the first script, else at the very start; the link before the last </body> (or at the end); linear scans
  function decorate(html, page, title) {
    const h = html.search(/<head(?=[\s>])/i), he = h < 0 ? -1 : html.indexOf('>', h) + 1;
    let at;
    if (he > 0) {
      const near = html.slice(he, he + 1024), cs = near.search(/<meta[^>]{0,120}charset/i), ce = cs < 0 ? -1 : near.indexOf('>', cs);
      at = ce < 0 ? he : he + ce + 1;
    } else { const sc = html.search(/<script(?=[\s>])/i); at = sc >= 0 ? sc : 0; }
    html = html.slice(0, at) + OFFLINE_SDK + html.slice(at);
    let b = -1; const rx = /<\/body\s*>/gi; let m; while ((m = rx.exec(html))) b = m.index;
    return b < 0 ? html + badge(page, title) : html.slice(0, b) + badge(page, title) + html.slice(b);
  }
  // the online addresses of what the zip carries become paths inside it: engine files relative to the file that names them
  // (modules resolve from their own URL), kit files from the page (loaders fetch relative to the document)
  function localize(path, text) {
    const up = '../'.repeat(path.split('/').length - 1) || './';
    return text.split(ENGINE).join(`${up}engine/`).split(KIT_NEW).join('./kit/').split(KIT_OLD).join('./kit/');
  }

  // ---------- zip (stored: models and the engine are compressed already, and it builds instantly) ----------
  const CRC = (() => { const t = new Uint32Array(256); for (let n = 0; n < 256; n++) { let c = n; for (let k = 0; k < 8; k++) c = c & 1 ? 0xedb88320 ^ (c >>> 1) : c >>> 1; t[n] = c >>> 0; } return t; })();
  const crc32 = b => { let c = 0xffffffff; for (let i = 0; i < b.length; i++) c = CRC[(c ^ b[i]) & 0xff] ^ (c >>> 8); return (c ^ 0xffffffff) >>> 0; };
  function zip(entries, folder) {   // entries: [[path, Uint8Array | string]]
    const enc = new TextEncoder(), parts = [], central = [];
    let offset = 0;
    const d = new Date(), time = (d.getHours() << 11) | (d.getMinutes() << 5) | (d.getSeconds() >> 1), date = ((d.getFullYear() - 1980) << 9) | ((d.getMonth() + 1) << 5) | d.getDate();
    for (const [path, body] of entries) {
      const name = enc.encode(`${folder}/${path}`), data = typeof body === 'string' ? enc.encode(body) : body, crc = crc32(data);
      const l = new DataView(new ArrayBuffer(30));
      l.setUint32(0, 0x04034b50, true); l.setUint16(4, 20, true); l.setUint16(6, 0x0800, true);
      l.setUint16(10, time, true); l.setUint16(12, date, true); l.setUint32(14, crc, true);
      l.setUint32(18, data.length, true); l.setUint32(22, data.length, true); l.setUint16(26, name.length, true);
      parts.push(new Uint8Array(l.buffer), name, data);
      const c = new DataView(new ArrayBuffer(46));
      c.setUint32(0, 0x02014b50, true); c.setUint16(4, 20, true); c.setUint16(6, 20, true); c.setUint16(8, 0x0800, true);
      c.setUint16(12, time, true); c.setUint16(14, date, true); c.setUint32(16, crc, true); c.setUint32(20, data.length, true);
      c.setUint32(24, data.length, true); c.setUint16(28, name.length, true); c.setUint32(42, offset, true);
      central.push(new Uint8Array(c.buffer), name);
      offset += 30 + name.length + data.length;
    }
    const size = central.reduce((s, b) => s + b.length, 0), end = new DataView(new ArrayBuffer(22));
    end.setUint32(0, 0x06054b50, true); end.setUint16(8, entries.length, true); end.setUint16(10, entries.length, true);
    end.setUint32(12, size, true); end.setUint32(16, offset, true);
    const all = [...parts, ...central, new Uint8Array(end.buffer)], out = new Uint8Array(all.reduce((s, b) => s + b.length, 0));
    let at = 0; for (const b of all) { out.set(b, at); at += b.length; }
    return out;
  }

  // ---------- the texts that go with it ----------
  const ENGINE_LICENSE = v => `Gamie engine ${v} (the files in this folder: gamie.js and chunks/)

You may copy, host and distribute these engine files as part of this game, or of any game made with
Gamie, free of charge and for any purpose, commercial ones included. You may change the game's own code.
Please don't distribute or sell the engine files on their own, apart from a game, and keep this notice
with them.

The libraries inside the engine keep their own licences, listed in LICENSES.txt next to this file
(three.js: MIT; Rapier: Apache-2.0); they allow the same and more.

The engine is provided "as is", without warranty of any kind.
https://gamie.io
`;
  function readme(d, o) {
    const L = [`${d.title}`, `by ${d.author || 'its creator'}, made with Gamie`, `Play it online and see more: ${d.pageUrl}`, '',
      'HOW TO PLAY THIS COPY',
      o.modules
        ? 'Browsers don\'t run this game straight from the file (it uses JavaScript modules). Put the folder on any web\nhost, or start a small local server inside it and open the address it prints, for example:\n  npx serve .        (Node.js)\n  python3 -m http.server   (then open http://localhost:8000)'
        : 'Open index.html in a browser. If something doesn\'t load, serve the folder instead (npx serve . or\npython3 -m http.server) and open the address it prints.',
      '', 'PUT IT ONLINE',
      'Upload this folder (or this zip) to itch.io as an HTML game, or to GitHub Pages, Netlify or your own site.',
      'Step by step: https://gamie.io/#/host', '',
      'WHAT THIS COPY DOESN\'T HAVE',
      'It is the game on its own. Leaderboards, cloud saves, plays, likes and remixes only exist on Gamie; here',
      'saves stay in the player\'s browser and scores aren\'t kept.', ''];
    if (o.online.length) L.push('STILL LOADED FROM THE INTERNET', 'This game also loads these, so it needs a connection for them:', ...o.online.map(u => `  ${u}`), '');
    if (o.missing.length) L.push('NOT INCLUDED', 'These couldn\'t be downloaded when this copy was made:', ...o.missing.map(u => `  ${u}`), '');
    L.push(`Credits and licences: ${o.creditsName || 'CREDITS.txt'}.`, '');
    return L.join('\n');
  }
  function creditsText(d, o) {
    const L = [`${d.title}`, `Game by ${d.author || 'its creator'} (${d.pageUrl}). The game belongs to its creator.`, ''];
    if (o.engines.length) L.push('ENGINE', ...o.engines.map(v => `  Gamie engine ${v}: engine/${v}/LICENSE.txt (free to distribute with this game, commercial use included)`),
      '  three.js (MIT) and Rapier (Apache-2.0), inside the engine: engine/<version>/LICENSES.txt', '');
    if (o.phasers.length) L.push('GAME FRAMEWORK', ...o.phasers.map(v => `  Phaser ${v} (MIT, Richard Davey and Phaser Studio Inc.): engine/phaser/${v}/LICENSE.md`), '');
    if (o.packs.length) {
      L.push('MODELS, TEXTURES AND SOUNDS FROM THE GAMIE KIT (CC0: free for any use, no credit required; credited with thanks)');
      for (const p of o.packs) L.push(`  ${p.pack} by ${p.author} (${p.url}), ${p.license}`, ...p.files.map(f => `    kit/${f}`));
      L.push('');
    }
    if (o.uploads) L.push('THE CREATOR\'S OWN FILES', `  Images and sounds uploaded by ${d.author || 'the creator'} are inside index.html. They belong to the creator,`, '  who is responsible for having the rights to them.', '');
    return L.join('\n');
  }
  const PACK_AUTHORS = [[/^kaykit-/, 'Kay Lousberg (KayKit)', 'https://kaylousberg.com'], [/^kenney-/, 'Kenney', 'https://kenney.nl'], [/^polyhaven/, 'Poly Haven', 'https://polyhaven.com']];
  const slug = s => (String(s).toLowerCase().normalize('NFKD').replace(/[^a-z0-9]+/g, '-').replace(/^-+|-+$/g, '').slice(0, 60)) || 'game';

  // ---------- build ----------
  async function build(d, opt = {}) {
    const raw = opt.fetch || (u => fetch(u)), step = opt.onStep || (() => {});
    // one retry after a network error or a server error (a 404 is an answer)
    const get = async u => { try { const r = await raw(u); if (r.status < 500) return r; } catch {} await new Promise(f => setTimeout(f, 800)); return raw(u); };
    const files = d.files || {}, html = files['index.html'] || '';
    const map = importMap(html), texts = Object.values(files);
    const engineFiles = new Map(), missing = [], online = new Set(), queue = [];
    // only the game's own code says what else it loads from the internet (engine files quote example URLs in comments)
    // an engine address becomes one plain file path (no query, no "." or ".." parts) or is left online: a version folder
    // (v1.2/...), or a pinned library on engine.gamie.io (phaser/3.90.0/..., which the 2D runtime imports since 2026-12-20)
    const ENGINE_PATH = /^(?:v\d+\.\d+|phaser\/\d+\.\d+\.\d+)\/[A-Za-z0-9._\/-]+$/;
    const want = (u, own) => {
      try { u = new URL(u).href.replace(/[?#].*$/, ''); } catch { return; }
      if (u.startsWith(ENGINE) && !(ENGINE_PATH.test(u.slice(ENGINE.length)) && !u.slice(ENGINE.length).split('/').some(x => x === '.' || x === '..'))) { if (own) online.add(u); return; }
      if (u.startsWith(ENGINE)) { if (!engineFiles.has(u)) { engineFiles.set(u, null); queue.push(u); } }
      else if (own && /^https:\/\//.test(u) && !u.startsWith(GAME)) online.add(u.replace(/[?#].*$/, ''));
    };
    // the game's own modules (files, inline module scripts, the import map's targets) lead into the engine
    for (const [p, t] of Object.entries(files)) if (/\.(m?js|html?)$/i.test(p)) for (const s of specifiers(t)) { const u = resolve(s, GAME + p, map); if (u) want(u, true); }
    for (const v of Object.values(map)) { const u = abs(v); if (u.startsWith(ENGINE) && !u.endsWith('/')) want(u); }
    // engine modules lead to more of the engine (three.js core, addons, the physics chunk)
    let done = 0;
    while (queue.length) {
      const u = queue.shift();
      step(`Engine ${++done}/${done + queue.length}`);
      let r; try { r = await get(u); } catch { r = null; }
      if (!r || !r.ok) { engineFiles.delete(u); missing.push(u); continue; }
      const buf = new Uint8Array(await r.arrayBuffer()); engineFiles.set(u, buf);
      if (/\.m?js$/i.test(u)) for (const s of specifiers(new TextDecoder().decode(buf))) { const v = resolve(s, u, map); if (v) want(v); }
    }
    // a licence for each engine version it uses
    const engines = [...new Set([...engineFiles.keys()].map(u => u.slice(ENGINE.length).split('/')[0]).filter(v => /^v\d+\.\d+$/.test(v)))].sort();
    for (const v of engines) {
      const u = `${ENGINE}${v}/LICENSES.txt`;
      if (!engineFiles.has(u)) { try { const r = await get(u); if (r.ok) engineFiles.set(u, new Uint8Array(await r.arrayBuffer())); } catch {} }
    }
    // Phaser's own licence (MIT) next to each Phaser copy it carries
    const phasers = [...new Set([...engineFiles.keys()].map(u => /^phaser\/(\d+\.\d+\.\d+)\//.exec(u.slice(ENGINE.length))?.[1]).filter(Boolean))].sort();
    for (const v of phasers) {
      const u = `${ENGINE}phaser/${v}/LICENSE.md`;
      if (!engineFiles.has(u)) { try { const r = await get(u); if (r.ok) engineFiles.set(u, new Uint8Array(await r.arrayBuffer())); else missing.push(u); } catch { missing.push(u); } }
    }
    // kit files
    const kitBase = !engines.length || engines.every(v => v === 'v1.0') ? KIT_OLD : KIT_NEW;   // plain three.js games load the uncompressed kit
    const kit = kitFiles(texts, d.credits, kitBase), kitBytes = new Map();
    let k = 0;
    for (const [path, u] of kit) {   // the map grows while it is walked: a .gltf adds its .bin and textures
      step(`Models ${++k}/${kit.size}`);
      try {
        const r = await get(u); if (!r.ok) { missing.push(u); continue; }
        const b = new Uint8Array(await r.arrayBuffer()); kitBytes.set(path, b);
        if (/\.gltf$/i.test(path)) for (const rel of gltfParts(b)) {
          const p2 = new URL(rel, `${GAME}${path}`).href.slice(GAME.length), u2 = new URL(rel, u).href;
          if (safePath(p2) && !kit.has(p2)) kit.set(p2, u2);
        }
      } catch { missing.push(u); }
      online.delete(u);
    }
    for (const u of [...online]) if (u.startsWith(KIT_NEW) || u.startsWith(KIT_OLD)) online.delete(u);
    // credits: the packs it really uses, with what's in the zip
    const packs = new Map();
    for (const path of kitBytes.keys()) {
      const pack = path.split('/')[0], who = PACK_AUTHORS.find(([rx]) => rx.test(pack));
      if (!packs.has(pack)) packs.set(pack, { pack, author: who?.[1] || 'unknown', url: who?.[2] || 'https://gamie.io/kit/', license: 'CC0-1.0', files: [] });
      packs.get(pack).files.push(path);
    }
    step('Zipping…');
    const o = { engines, phasers, packs: [...packs.values()].sort((a, b) => a.pack.localeCompare(b.pack)), uploads: /window\.PB_ASSETS\s*=/.test(html),
      modules: /type\s*=\s*["']?module/i.test(html) || engineFiles.size > 0, online: [...online].sort(), missing };
    const entries = [];
    for (const [p, t] of Object.entries(files)) entries.push([p, p === 'index.html' ? decorate(localize(p, t), d.pageUrl, d.title) : /\.(m?js|html?|css|json)$/i.test(p) ? localize(p, t) : t]);
    for (const [u, b] of engineFiles) if (b) entries.push([`engine/${u.slice(ENGINE.length)}`, b]);
    for (const v of engines) entries.push([`engine/${v}/LICENSE.txt`, ENGINE_LICENSE(v)]);
    for (const [p, b] of kitBytes) entries.push([`kit/${p}`, b]);
    // the game's own README.txt / CREDITS.txt keep their names; ours step aside (a zip with two entries of one name unpacks
    // only one of them, audit 2026-12-10)
    const taken = new Set(entries.map(e => e[0].toLowerCase()));
    const free = n => { let m = n; for (let i = 1; taken.has(m.toLowerCase()); i++) m = `GAMIE${i > 1 ? i : ''}-${n}`; taken.add(m.toLowerCase()); return m; };
    o.creditsName = free('CREDITS.txt');
    const readmeName = free('README.txt');
    entries.push([readmeName, readme(d, o)], [o.creditsName, creditsText(d, o)]);
    const name = slug(d.title);
    return { name, bytes: zip(entries, name), missing, online: o.online, files: entries.length };
  }

  window.PB_EXPORT = { build, _test: { gltfParts, specifiers, importMap, resolve, kitFiles, decorate, localize, zip, crc32 } };
})();
