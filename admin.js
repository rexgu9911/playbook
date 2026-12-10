// Moderation page (#/create/admin), loaded on demand by app.js. Only moderators (the Worker's ADMIN_EMAILS) get data;
// everyone else sees a short notice. Talks to /api/admin/* on the Gamie Create Worker through cloud.js.
(function () {
  'use strict';
  window.PB_ADMIN = { mount };

  function mount(root, host) {
    const { esc, cloud } = host;
    const st = { tab: 'queue', queue: null, log: null, look: null, busy: false, stats: null, days: 30 };
    const when = t => new Date(t).toLocaleString('en-US', { month: 'short', day: 'numeric', hour: '2-digit', minute: '2-digit' });
    const hue = s => [...String(s)].reduce((h, c) => (h * 31 + c.charCodeAt(0)) % 360, 7);
    const STATUS = { live: 'Live', hidden: 'Hidden', removed: 'Unpublished by owner', missing: 'Deleted' };
    // report kinds (reports.ts) and why a game was hidden (shown on its "removed" notice)
    const KIND = { copyright: 'Copyright', trademark: 'Trademark', harmful: 'Harmful or illegal', broken: 'Broken', other: 'Other', appeal: 'Owner’s appeal' };
    const WHY = { copyright: 'Copyright claim', trademark: 'Trademark claim', harmful: 'Harmful or illegal', rules: 'Breaks the content rules' };
    const ACTION = { hide: 'Hid game', restore: 'Restored game', dismiss: 'Dismissed reports', block: 'Blocked account', unblock: 'Unblocked account' };

    root.innerHTML = `<section class="page-head dots"><div class="wrap">
        <div class="crumbs"><a href="#/create">Create</a><span>/</span><span>Moderation</span></div>
        <h1>Moderation</h1>
        <p class="lead">Reports and rights holders’ claims about published games, and owners’ appeals. Claims and appeals come first. Hiding a game takes it down everywhere and shows a “removed” notice; its owner can appeal once. Every action is logged.</p>
      </div></section>
      <section class="wrap adm" id="admBody"><div class="empty"><b>Loading…</b></div></section>`;
    const body = root.querySelector('#admBody');

    const call = (path, opt) => cloud.getJSON(path, opt);

    async function start() {
      await cloud.ready;
      if (!body.isConnected) return;
      if (!cloud.user) {
        body.innerHTML = `<div class="empty"><b>Sign in to continue</b>This page is for Gamie moderators.<div><button class="btn btn-accent" data-a="signin">Sign in</button></div></div>`;
        return;
      }
      if (!cloud.user.admin) {
        body.innerHTML = `<div class="empty"><b>Only moderators can see this page</b>If you think you should have access, ask the site owner.</div>`;
        return;
      }
      await load();
    }

    async function load() {
      try {
        const [q, l] = await Promise.all([call('/api/admin/reports'), call('/api/admin/log')]);
        st.queue = q; st.log = l.entries;
      } catch (e) { body.innerHTML = `<div class="empty"><b>Could not load the reports</b><span>${esc(e.message)}</span></div>`; return; }
      draw();
    }

    const isUrl = v => /^https?:\/\/\S+$/i.test(v || '');
    // a rights holder's claim: who, how to reach them, the original work, the signed statement (moderators only)
    const claimHTML = c => `<dl class="adm-claim">
        <dt>Claimant</dt><dd>${esc(c.name)} · ${c.role === 'agent' ? 'acts for the owner' : 'owns the rights'}</dd>
        <dt>Contact</dt><dd><a class="link" href="mailto:${esc(c.contact)}">${esc(c.contact)}</a></dd>
        <dt>Original work</dt><dd>${isUrl(c.work) ? `<a class="link" href="${esc(c.work)}" target="_blank" rel="noopener noreferrer">${esc(c.work)}</a>` : esc(c.work)}</dd>
        <dt>Signed</dt><dd>${esc(c.signature)}${c.sworn ? ' ✓' : ''}</dd></dl>`;
    // claims and appeals first, then the rest by time (newest first, as the Worker sends them)
    const urgent = r => (r.claim || r.kind === 'appeal' ? 1 : 0);
    const reportList = rs => rs.length ? `<ul class="adm-reps">${[...rs].sort((a, b) => urgent(b) - urgent(a)).map(r => `<li class="${r.status && r.status !== 'open' ? 'done' : ''}">
        <div class="adm-rk"><span class="chip ${r.claim || r.kind === 'appeal' ? 'bad' : ''}">${KIND[r.kind] || KIND.other}</span>${r.claim ? `<span class="chip">Rights holder</span>` : ''}</div>
        ${r.note ? `<p>${esc(r.note)}</p>` : r.kind && r.kind !== 'other' ? '' : `<p>${esc(r.reason)}</p>`}
        ${r.claim ? claimHTML(r.claim) : ''}
        <span><span>${r.by ? esc(r.by) : ''}</span>${r.by ? '' : 'Signed-out visitor'} · ${when(r.created)}${r.status && r.status !== 'open' ? ` · ${r.status === 'dismissed' ? 'dismissed' : 'acted on'}` : ''}</span></li>`).join('')}</ul>`
      : `<p class="adm-none">No reports for this game.</p>`;

    function card(g) {
      const open = (g.reports || []).filter(r => !r.status || r.status === 'open').length;
      const appeal = (g.reports || []).some(r => r.kind === 'appeal' && (!r.status || r.status === 'open'));
      if (!g.title) return `<article class="adm-card" data-g="${esc(g.id)}"><div class="adm-main"><div class="adm-h"><b>Deleted game</b><span class="chip">${STATUS.missing}</span></div>
        <p class="adm-sub"><code>${esc(g.id)}</code></p>${reportList(g.reports)}
        <div class="adm-acts"><button class="btn btn-sm" data-a="dismiss">Dismiss reports</button></div></div></article>`;
      const a = g.author;
      return `<article class="adm-card" data-g="${esc(g.id)}" data-u="${esc(a.id)}">
        ${g.playUrl ? `<a class="adm-cover" href="${esc(g.playUrl)}" target="_blank" rel="noopener" style="--h:${hue(g.id)}" aria-label="Play">` : `<div class="adm-cover off" style="--h:${hue(g.id)}">`}${g.coverUrl ? `<img src="${esc(g.coverUrl)}" alt="" loading="lazy">` : `<b>${esc(g.title)}</b>`}${g.playUrl ? '</a>' : '</div>'}
        <div class="adm-main">
          <div class="adm-h"><b>${esc(g.title)}</b><span class="chip ${esc(g.status)}">${STATUS[g.status] || esc(g.status)}</span>${g.status === 'hidden' ? `<span class="chip">${WHY[g.takedown] || WHY.rules}</span>` : ''}${open ? `<span class="chip bad">${`${open} open report${open === 1 ? '' : 's'}`}</span>` : ''}</div>
          <p class="adm-sub">by <b>${esc(a.name)}</b>${a.blocked ? ` <span class="chip bad">Blocked</span>` : ''} · ${`${a.liveGames} live game${a.liveGames === 1 ? '' : 's'}`} · ${`${g.plays} plays`}${g.playUrl ? ` · <a class="link" href="${esc(g.playUrl)}" target="_blank" rel="noopener">Play</a>` : ''}</p>
          ${reportList(g.reports)}
          <div class="adm-acts">
            ${g.status === 'hidden' ? `<button class="btn btn-sm" data-a="restore">${appeal ? 'Accept appeal and restore' : 'Restore game'}</button>` : `<button class="btn btn-sm btn-bad" data-a="hide">Hide game</button>`}
            ${open ? `<button class="btn btn-sm" data-a="dismiss">${g.status === 'hidden' ? 'Keep it down' : 'Keep it up'}</button>` : ''}
            ${a.blocked ? `<button class="link" data-a="unblock">Unblock author</button>` : `<button class="link" data-a="block">Block author</button>`}
          </div>
        </div></article>`;
    }

    function draw() {
      const q = st.queue, n = q.open, typed = body.querySelector('#admLookIn')?.value || '';
      body.innerHTML = `
        <form class="adm-look" id="admLook"><label for="admLookIn">Look up any game</label><div><input id="admLookIn" placeholder="Paste a game link or id (m_…)" autocomplete="off"><button class="btn" type="submit">Look up</button></div></form>
        <div id="admLookOut">${st.look ? card(st.look) : ''}</div>
        <div class="adm-tabs" role="tablist">
          <button role="tab" aria-selected="${st.tab === 'queue'}" class="${st.tab === 'queue' ? 'on' : ''}" data-tab="queue">Open reports <span class="adm-n">${n}</span></button>
          <button role="tab" aria-selected="${st.tab === 'log'}" class="${st.tab === 'log' ? 'on' : ''}" data-tab="log">Recent actions</button>
          <button role="tab" aria-selected="${st.tab === 'stats'}" class="${st.tab === 'stats' ? 'on' : ''}" data-tab="stats">Numbers</button>
        </div>
        ${st.tab === 'stats' ? statsHTML() : st.tab === 'queue'
          ? (q.games.length ? `<div class="adm-list">${q.games.map(card).join('')}</div>` : `<div class="empty"><b>No open reports</b>New reports show up here.</div>`)
          : (st.log.length ? `<ul class="adm-log">${st.log.map(e => `<li><span class="adm-when">${when(e.created)}</span><b>${ACTION[e.action] || esc(e.action)}</b><span class="adm-tgt">${esc(e.targetName || e.target)}</span>${e.note ? `<em>${esc(e.note)}</em>` : ''}<span class="adm-who">${esc(e.admin || '')}</span></li>`).join('')}</ul>`
            : `<div class="empty"><b>Nothing yet</b>Actions moderators take show up here.</div>`)}`;
      if (typed) body.querySelector('#admLookIn').value = typed;
    }

    // ---------- beta numbers (HANDOFF B4): counts only, read from /api/admin/stats ----------
    async function loadStats() {
      try { st.stats = await call(`/api/admin/stats?days=${st.days}`); }
      catch (e) { st.stats = { error: e.message }; }
      if (st.tab === 'stats') draw();
    }
    const COLS = [['signup', 'Sign-ups'], ['gen_start', 'Started'], ['gen_ok', 'Finished'], ['gen_fail', 'Failed'],
      ['publish', 'Published'], ['share', 'Shared'], ['pay', 'Paid'], ['rating', 'First-game rating']];
    // first-game rating (studio, 1-5): the day's average and how many answered, from the rate_1..rate_5 counts
    const rating = d => { let n = 0, sum = 0; for (let i = 1; i <= 5; i++) { n += d['rate_' + i] || 0; sum += i * (d['rate_' + i] || 0); } return n ? `${(sum / n).toFixed(1)} (${n})` : ''; };
    const fmtDay = d => new Date(d + 'T00:00:00Z').toLocaleDateString('en-US', { month: 'short', day: 'numeric', timeZone: 'UTC' });
    function statsHTML() {
      const range = `<div class="adm-range" role="group" aria-label="Time range">${[7, 30, 90].map(d => `<button class="${st.days === d ? 'on' : ''}" aria-pressed="${st.days === d}" data-days="${d}">${`${d} days`}</button>`).join('')}</div>`;
      const s = st.stats;
      if (!s) return range + `<div class="empty"><b>Loading…</b></div>`;
      if (s.error) return range + `<div class="empty"><b>Could not load the numbers</b><span>${esc(s.error)}</span></div>`;
      const f = s.funnel || {}, steps = [['signup', 'Signed up'], ['made', 'Finished a first game'], ['shared', 'Published or shared'], ['paid', 'Paid']];
      const top = Math.max(1, f.signup || 0);
      const funnel = steps.map(([k, label], i) => {
        const n = f[k] || 0, rate = i && f.signup ? Math.round((n / f.signup) * 100) : null;   // of sign-ups: the steps aren't nested (paying needs no publishing)
        const tip = i ? (`${label}: ${n}, ${rate == null ? '—' : rate + '%'} of sign-ups`) : (`${label}: ${n}`);
        return `<div class="fn-row" title="${esc(tip)}"><span class="fn-l">${label}</span><span class="fn-bar"><i style="width:${n ? Math.max(1.5, (n / top) * 100) : 0}%"></i></span><b class="fn-n">${n}</b><span class="fn-r">${i ? (rate == null ? '—' : `${rate}%`) : ''}</span></div>`;
      }).join('');
      const rows = s.daily || [], total = k => rows.reduce((a, r) => a + (r[k] || 0), 0);
      const table = rows.length
        ? `<div class="adm-tbl"><table><thead><tr><th>Day (UTC)</th>${COLS.map(([, l]) => `<th>${l}</th>`).join('')}</tr></thead>
            <tbody>${rows.map(r => `<tr><td>${fmtDay(r.day)}</td>${COLS.map(([k]) => `<td>${k === 'rating' ? rating(r) || '–' : r[k] || 0}</td>`).join('')}</tr>`).join('')}</tbody>
            <tfoot><tr><td>Total</td>${COLS.map(([k]) => `<td>${k === 'rating' ? rating(rows.reduce((a, r) => { for (let i = 1; i <= 5; i++) a['rate_' + i] = (a['rate_' + i] || 0) + (r['rate_' + i] || 0); return a; }, {})) || '–' : total(k)}</td>`).join('')}</tr></tfoot></table></div>`
        : `<div class="empty"><b>No activity in this range yet</b></div>`;
      return range + `<section class="adm-sec"><h3>${`Where accounts made in the last ${s.days} days got to`}</h3>
          <div class="adm-funnel">${funnel}</div><p class="adm-fine">Percentages are of sign-ups. Each step counts an account once, whenever it got there.</p></section>
        <section class="adm-sec"><h3>Daily counts</h3>${table}</section>
        <p class="adm-fine">Counts only: no names, emails or game content are stored for these numbers.</p>`;
    }

    // hide and block ask first (with an optional note for the log); dismiss and restore act at once
    function confirmAct(kind, name, why) {
      const txt = {
        hide: ['Hide this game?', 'It stops being served, leaves the feed and its page, and its open reports are closed. The owner can’t publish it again. You can restore it later.', 'Hide game'],
        block: ['Block this account?', 'The account can’t publish any more (in the studio or with access tokens), and all of its live games are hidden. Unblocking lets it publish again but doesn’t bring hidden games back.', 'Block account'],
      }[kind];
      return cloud.dialog(`<h2>${txt[0]}</h2><p class="pbd-p"><b>${esc(name)}</b></p><p class="pbd-p">${txt[1]}</p>
        <form class="pbd-form" id="admCf">${kind === 'hide' ? `<label class="pbd-l" for="admWhy">Reason (shown on the removed notice)</label><select id="admWhy">${Object.entries(WHY).map(([k, l]) => `<option value="${k}"${k === why ? ' selected' : ''}>${l}</option>`).join('')}</select>` : ''}<label class="pbd-l" for="admNote">Note for the log (optional)</label><input id="admNote" maxlength="300" autocomplete="off">
        <button class="btn btn-accent btn-bad" type="submit">${txt[2]}</button></form>`,
      (box, close) => box.querySelector('#admCf').addEventListener('submit', e => { e.preventDefault(); close({ note: box.querySelector('#admNote').value, reason: box.querySelector('#admWhy')?.value }); }));
    }

    async function act(a, el) {
      const c = el.closest('.adm-card'); if (!c || st.busy) return;
      const gid = c.dataset.g, uid = c.dataset.u, name = c.querySelector('.adm-h b')?.textContent || gid;
      let note = '', reason;
      if (a === 'hide' || a === 'block') {
        // the reason starts from the reports: a rights holder's claim, else a harmful report, else the content rules
        const g = [st.look, ...(st.queue?.games || [])].find(x => x && x.id === gid), open = (g?.reports || []).filter(r => !r.status || r.status === 'open');
        const why = open.find(r => r.claim)?.kind || (open.some(r => r.kind === 'harmful') ? 'harmful' : 'rules');
        const r = await confirmAct(a, a === 'block' ? (c.querySelector('.adm-sub b')?.textContent || '') : name, why);
        if (!r) return; note = r.note; reason = r.reason;
      }
      st.busy = true; c.classList.add('busy');
      try {
        const out = a === 'block' || a === 'unblock'
          ? await call(`/api/admin/users/${encodeURIComponent(uid)}`, { method: 'POST', body: { action: a, note } })
          : await call(`/api/admin/games/${encodeURIComponent(gid)}`, { method: 'POST', body: { action: a, note, ...(reason ? { reason } : {}) } });
        host.toast({
          hide: 'Game hidden', restore: 'Game restored', dismiss: 'Reports dismissed',
          block: `Account blocked. ${out.hidden} game${out.hidden === 1 ? '' : 's'} hidden.`, unblock: 'Account unblocked',
        }[a]);
        if (st.look) { try { st.look = (await call(`/api/admin/games/${encodeURIComponent(st.look.id)}`)).game; } catch { st.look = null; } }
      } catch (e) { host.toast(e.message); }
      st.busy = false;
      await load();
    }

    root.addEventListener('click', e => {
      const b = e.target.closest('[data-a],[data-tab]'); if (!b) return;
      if (b.dataset.tab) { st.tab = b.dataset.tab; draw(); if (st.tab === 'stats' && !st.stats) loadStats(); return; }
      if (b.dataset.days) { st.days = +b.dataset.days; st.stats = null; draw(); loadStats(); return; }
      if (b.dataset.a === 'signin') { cloud.signIn().then(() => { if (root.isConnected) start(); }); return; }
      act(b.dataset.a, b);
    });
    root.addEventListener('submit', async e => {
      if (e.target.id !== 'admLook') return;
      e.preventDefault();
      const v = root.querySelector('#admLookIn').value.trim(); if (!v) return;
      const id = (v.match(/m_[a-z0-9]+/i) || [v])[0];
      try { st.look = (await call(`/api/admin/games/${encodeURIComponent(id)}`)).game; draw(); }
      catch (x) { const out = root.querySelector('#admLookOut'); out.innerHTML = `<p class="pbd-err">${esc(x.message)}</p>`;  }
    });
    start();
  }
})();
