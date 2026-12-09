// Moderation page (#/create/admin), loaded on demand by app.js. Only moderators (the Worker's ADMIN_EMAILS) get data;
// everyone else sees a short notice. Talks to /api/admin/* on the Gamie Create Worker through cloud.js.
(function () {
  'use strict';
  window.PB_ADMIN = { mount };

  function mount(root, host) {
    const { esc, cloud } = host, T = (en, cn) => (host.zh ? cn : en);
    const st = { tab: 'queue', queue: null, log: null, look: null, busy: false, stats: null, days: 30 };
    const when = t => new Date(t).toLocaleString(host.zh ? 'zh-CN' : 'en-US', { month: 'short', day: 'numeric', hour: '2-digit', minute: '2-digit' });
    const hue = s => [...String(s)].reduce((h, c) => (h * 31 + c.charCodeAt(0)) % 360, 7);
    const STATUS = { live: T('Live', '在线'), hidden: T('Hidden', '已下架'), removed: T('Unpublished by owner', '作者已取消发布'), missing: T('Deleted', '已删除') };
    // report kinds (reports.ts) and why a game was hidden (shown on its "removed" notice)
    const KIND = { copyright: T('Copyright', '版权'), trademark: T('Trademark', '商标'), harmful: T('Harmful or illegal', '有害或违法'), broken: T('Broken', '坏了'), other: T('Other', '其他'), appeal: T('Owner’s appeal', '作者申诉') };
    const WHY = { copyright: T('Copyright claim', '版权投诉'), trademark: T('Trademark claim', '商标投诉'), harmful: T('Harmful or illegal', '有害或违法'), rules: T('Breaks the content rules', '违反内容规范') };
    const ACTION = { hide: T('Hid game', '下架游戏'), restore: T('Restored game', '恢复游戏'), dismiss: T('Dismissed reports', '驳回举报'), block: T('Blocked account', '封禁账号'), unblock: T('Unblocked account', '解封账号') };

    root.innerHTML = `<section class="page-head dots"><div class="wrap">
        <div class="crumbs"><a href="#/create">${T('Create', '创作')}</a><span>/</span><span>${T('Moderation', '审核')}</span></div>
        <h1>${T('Moderation', '审核')}</h1>
        <p class="lead">${T('Reports and rights holders’ claims about published games, and owners’ appeals. Claims and appeals come first. Hiding a game takes it down everywhere and shows a “removed” notice; its owner can appeal once. Every action is logged.', '用户对已发布游戏的举报、权利人的投诉，以及作者的申诉。投诉和申诉排在最前。下架后游戏在所有地方都看不到，链接显示“已下架”；作者可以申诉一次。每个操作都会记录下来。')}</p>
      </div></section>
      <section class="wrap adm" id="admBody"><div class="empty"><b>${T('Loading…', '加载中…')}</b></div></section>`;
    const body = root.querySelector('#admBody');

    const call = (path, opt) => cloud.getJSON(path, opt);

    async function start() {
      await cloud.ready;
      if (!body.isConnected) return;
      if (!cloud.user) {
        body.innerHTML = `<div class="empty"><b>${T('Sign in to continue', '请先登录')}</b>${T('This page is for Gamie moderators.', '这个页面只给 Gamie 的审核员使用。')}<div><button class="btn btn-accent" data-a="signin">${T('Sign in', '登录')}</button></div></div>`;
        return;
      }
      if (!cloud.user.admin) {
        body.innerHTML = `<div class="empty"><b>${T('Only moderators can see this page', '只有审核员能看这个页面')}</b>${T('If you think you should have access, ask the site owner.', '如果你需要权限，请联系网站负责人。')}</div>`;
        return;
      }
      await load();
    }

    async function load() {
      try {
        const [q, l] = await Promise.all([call('/api/admin/reports'), call('/api/admin/log')]);
        st.queue = q; st.log = l.entries;
      } catch (e) { body.innerHTML = `<div class="empty"><b>${T('Could not load the reports', '加载举报失败')}</b><span data-noi18n>${esc(e.message)}</span></div>`; return; }
      draw();
    }

    const isUrl = v => /^https?:\/\/\S+$/i.test(v || '');
    // a rights holder's claim: who, how to reach them, the original work, the signed statement (moderators only)
    const claimHTML = c => `<dl class="adm-claim">
        <dt>${T('Claimant', '投诉人')}</dt><dd data-noi18n>${esc(c.name)} · ${c.role === 'agent' ? T('acts for the owner', '代表权利人') : T('owns the rights', '本人是权利人')}</dd>
        <dt>${T('Contact', '联系方式')}</dt><dd data-noi18n><a class="link" href="mailto:${esc(c.contact)}">${esc(c.contact)}</a></dd>
        <dt>${T('Original work', '原作品')}</dt><dd data-noi18n>${isUrl(c.work) ? `<a class="link" href="${esc(c.work)}" target="_blank" rel="noopener noreferrer">${esc(c.work)}</a>` : esc(c.work)}</dd>
        <dt>${T('Signed', '签名')}</dt><dd data-noi18n>${esc(c.signature)}${c.sworn ? ' ✓' : ''}</dd></dl>`;
    // claims and appeals first, then the rest by time (newest first, as the Worker sends them)
    const urgent = r => (r.claim || r.kind === 'appeal' ? 1 : 0);
    const reportList = rs => rs.length ? `<ul class="adm-reps">${[...rs].sort((a, b) => urgent(b) - urgent(a)).map(r => `<li class="${r.status && r.status !== 'open' ? 'done' : ''}">
        <div class="adm-rk"><span class="chip ${r.claim || r.kind === 'appeal' ? 'bad' : ''}">${KIND[r.kind] || KIND.other}</span>${r.claim ? `<span class="chip">${T('Rights holder', '权利人')}</span>` : ''}</div>
        ${r.note ? `<p data-noi18n>${esc(r.note)}</p>` : r.kind && r.kind !== 'other' ? '' : `<p data-noi18n>${esc(r.reason)}</p>`}
        ${r.claim ? claimHTML(r.claim) : ''}
        <span><span data-noi18n>${r.by ? esc(r.by) : ''}</span>${r.by ? '' : T('Signed-out visitor', '未登录访客')} · ${when(r.created)}${r.status && r.status !== 'open' ? ` · ${r.status === 'dismissed' ? T('dismissed', '已驳回') : T('acted on', '已处理')}` : ''}</span></li>`).join('')}</ul>`
      : `<p class="adm-none">${T('No reports for this game.', '这款游戏没有举报。')}</p>`;

    function card(g) {
      const open = (g.reports || []).filter(r => !r.status || r.status === 'open').length;
      const appeal = (g.reports || []).some(r => r.kind === 'appeal' && (!r.status || r.status === 'open'));
      if (!g.title) return `<article class="adm-card" data-g="${esc(g.id)}"><div class="adm-main"><div class="adm-h"><b>${T('Deleted game', '已删除的游戏')}</b><span class="chip">${STATUS.missing}</span></div>
        <p class="adm-sub"><code data-noi18n>${esc(g.id)}</code></p>${reportList(g.reports)}
        <div class="adm-acts"><button class="btn btn-sm" data-a="dismiss">${T('Dismiss reports', '驳回举报')}</button></div></div></article>`;
      const a = g.author;
      return `<article class="adm-card" data-g="${esc(g.id)}" data-u="${esc(a.id)}">
        ${g.playUrl ? `<a class="adm-cover" href="${esc(g.playUrl)}" target="_blank" rel="noopener" style="--h:${hue(g.id)}" aria-label="${T('Play', '试玩')}">` : `<div class="adm-cover off" style="--h:${hue(g.id)}">`}${g.coverUrl ? `<img src="${esc(g.coverUrl)}" alt="" loading="lazy">` : `<b data-noi18n>${esc(g.title)}</b>`}${g.playUrl ? '</a>' : '</div>'}
        <div class="adm-main">
          <div class="adm-h"><b data-noi18n>${esc(g.title)}</b><span class="chip ${esc(g.status)}">${STATUS[g.status] || esc(g.status)}</span>${g.status === 'hidden' ? `<span class="chip">${WHY[g.takedown] || WHY.rules}</span>` : ''}${open ? `<span class="chip bad">${host.zh ? `${open} 条待处理` : `${open} open report${open === 1 ? '' : 's'}`}</span>` : ''}</div>
          <p class="adm-sub">${T('by', '作者')} <b data-noi18n>${esc(a.name)}</b>${a.blocked ? ` <span class="chip bad">${T('Blocked', '已封禁')}</span>` : ''} · ${host.zh ? `${a.liveGames} 款在线游戏` : `${a.liveGames} live game${a.liveGames === 1 ? '' : 's'}`} · ${host.zh ? `${g.plays} 次游玩` : `${g.plays} plays`}${g.playUrl ? ` · <a class="link" href="${esc(g.playUrl)}" target="_blank" rel="noopener">${T('Play', '试玩')}</a>` : ''}</p>
          ${reportList(g.reports)}
          <div class="adm-acts">
            ${g.status === 'hidden' ? `<button class="btn btn-sm" data-a="restore">${appeal ? T('Accept appeal and restore', '接受申诉，恢复游戏') : T('Restore game', '恢复游戏')}</button>` : `<button class="btn btn-sm btn-bad" data-a="hide">${T('Hide game', '下架游戏')}</button>`}
            ${open ? `<button class="btn btn-sm" data-a="dismiss">${g.status === 'hidden' ? T('Keep it down', '维持下架，驳回申诉') : T('Keep it up', '保留，驳回举报')}</button>` : ''}
            ${a.blocked ? `<button class="link" data-a="unblock">${T('Unblock author', '解封作者')}</button>` : `<button class="link" data-a="block">${T('Block author', '封禁作者')}</button>`}
          </div>
        </div></article>`;
    }

    function draw() {
      const q = st.queue, n = q.open, typed = body.querySelector('#admLookIn')?.value || '';
      body.innerHTML = `
        <form class="adm-look" id="admLook"><label for="admLookIn">${T('Look up any game', '查找任意游戏')}</label><div><input id="admLookIn" placeholder="${T('Paste a game link or id (m_…)', '粘贴游戏链接或 id（m_…）')}" autocomplete="off"><button class="btn" type="submit">${T('Look up', '查找')}</button></div></form>
        <div id="admLookOut">${st.look ? card(st.look) : ''}</div>
        <div class="adm-tabs" role="tablist">
          <button role="tab" aria-selected="${st.tab === 'queue'}" class="${st.tab === 'queue' ? 'on' : ''}" data-tab="queue">${T('Open reports', '待处理举报')} <span class="adm-n">${n}</span></button>
          <button role="tab" aria-selected="${st.tab === 'log'}" class="${st.tab === 'log' ? 'on' : ''}" data-tab="log">${T('Recent actions', '最近操作')}</button>
          <button role="tab" aria-selected="${st.tab === 'stats'}" class="${st.tab === 'stats' ? 'on' : ''}" data-tab="stats">${T('Numbers', '数据')}</button>
        </div>
        ${st.tab === 'stats' ? statsHTML() : st.tab === 'queue'
          ? (q.games.length ? `<div class="adm-list">${q.games.map(card).join('')}</div>` : `<div class="empty"><b>${T('No open reports', '没有待处理的举报')}</b>${T('New reports show up here.', '新的举报会出现在这里。')}</div>`)
          : (st.log.length ? `<ul class="adm-log">${st.log.map(e => `<li><span class="adm-when">${when(e.created)}</span><b>${ACTION[e.action] || esc(e.action)}</b><span data-noi18n>${esc(e.targetName || e.target)}</span>${e.note ? `<em data-noi18n>${esc(e.note)}</em>` : ''}<span class="adm-who" data-noi18n>${esc(e.admin || '')}</span></li>`).join('')}</ul>`
            : `<div class="empty"><b>${T('Nothing yet', '还没有操作')}</b>${T('Actions moderators take show up here.', '审核员的操作会显示在这里。')}</div>`)}`;
      host.apply?.(body);
      if (typed) body.querySelector('#admLookIn').value = typed;
    }

    // ---------- beta numbers (HANDOFF B4): counts only, read from /api/admin/stats ----------
    async function loadStats() {
      try { st.stats = await call(`/api/admin/stats?days=${st.days}`); }
      catch (e) { st.stats = { error: e.message }; }
      if (st.tab === 'stats') draw();
    }
    const COLS = [['signup', T('Sign-ups', '注册')], ['gen_start', T('Started', '开始生成')], ['gen_ok', T('Finished', '生成成功')], ['gen_fail', T('Failed', '生成失败')],
      ['publish', T('Published', '发布')], ['share', T('Shared', '分享')], ['pay', T('Paid', '付费')], ['rating', T('First-game rating', '首款评分')]];
    // first-game rating (studio, 1-5): the day's average and how many answered, from the rate_1..rate_5 counts
    const rating = d => { let n = 0, sum = 0; for (let i = 1; i <= 5; i++) { n += d['rate_' + i] || 0; sum += i * (d['rate_' + i] || 0); } return n ? `${(sum / n).toFixed(1)} (${n})` : ''; };
    const fmtDay = d => new Date(d + 'T00:00:00Z').toLocaleDateString(host.zh ? 'zh-CN' : 'en-US', { month: 'short', day: 'numeric', timeZone: 'UTC' });
    function statsHTML() {
      const range = `<div class="adm-range" role="group" aria-label="${T('Time range', '时间范围')}">${[7, 30, 90].map(d => `<button class="${st.days === d ? 'on' : ''}" aria-pressed="${st.days === d}" data-days="${d}">${host.zh ? `${d} 天` : `${d} days`}</button>`).join('')}</div>`;
      const s = st.stats;
      if (!s) return range + `<div class="empty"><b>${T('Loading…', '加载中…')}</b></div>`;
      if (s.error) return range + `<div class="empty"><b>${T('Could not load the numbers', '加载数据失败')}</b><span data-noi18n>${esc(s.error)}</span></div>`;
      const f = s.funnel || {}, steps = [['signup', T('Signed up', '注册')], ['made', T('Finished a first game', '做完第一款游戏')], ['shared', T('Published or shared', '发布或分享')], ['paid', T('Paid', '付费')]];
      const top = Math.max(1, f.signup || 0);
      const funnel = steps.map(([k, label], i) => {
        const n = f[k] || 0, rate = i && f.signup ? Math.round((n / f.signup) * 100) : null;   // of sign-ups: the steps aren't nested (paying needs no publishing)
        const tip = i ? (host.zh ? `${label}：${n} 人，占注册的 ${rate == null ? '—' : rate + '%'}` : `${label}: ${n}, ${rate == null ? '—' : rate + '%'} of sign-ups`) : (host.zh ? `${label}：${n} 人` : `${label}: ${n}`);
        return `<div class="fn-row" title="${esc(tip)}"><span class="fn-l">${label}</span><span class="fn-bar"><i style="width:${n ? Math.max(1.5, (n / top) * 100) : 0}%"></i></span><b class="fn-n">${n}</b><span class="fn-r">${i ? (rate == null ? '—' : `${rate}%`) : ''}</span></div>`;
      }).join('');
      const rows = s.daily || [], total = k => rows.reduce((a, r) => a + (r[k] || 0), 0);
      const table = rows.length
        ? `<div class="adm-tbl"><table><thead><tr><th>${T('Day (UTC)', '日期（UTC）')}</th>${COLS.map(([, l]) => `<th>${l}</th>`).join('')}</tr></thead>
            <tbody>${rows.map(r => `<tr><td>${fmtDay(r.day)}</td>${COLS.map(([k]) => `<td>${k === 'rating' ? rating(r) || '–' : r[k] || 0}</td>`).join('')}</tr>`).join('')}</tbody>
            <tfoot><tr><td>${T('Total', '合计')}</td>${COLS.map(([k]) => `<td>${k === 'rating' ? rating(rows.reduce((a, r) => { for (let i = 1; i <= 5; i++) a['rate_' + i] = (a['rate_' + i] || 0) + (r['rate_' + i] || 0); return a; }, {})) || '–' : total(k)}</td>`).join('')}</tr></tfoot></table></div>`
        : `<div class="empty"><b>${T('No activity in this range yet', '这段时间还没有数据')}</b></div>`;
      return range + `<section class="adm-sec"><h3>${host.zh ? `最近 ${s.days} 天注册的账号走到了哪一步` : `Where accounts made in the last ${s.days} days got to`}</h3>
          <div class="adm-funnel">${funnel}</div><p class="adm-fine">${T('Percentages are of sign-ups. Each step counts an account once, whenever it got there.', '百分比都是占注册人数的比例。每一步每个账号只算一次，不管是哪天做到的。')}</p></section>
        <section class="adm-sec"><h3>${T('Daily counts', '每天的次数')}</h3>${table}</section>
        <p class="adm-fine">${T('Counts only: no names, emails or game content are stored for these numbers.', '只有计数：这些数字不保存名字、邮箱或游戏内容。')}</p>`;
    }

    // hide and block ask first (with an optional note for the log); dismiss and restore act at once
    function confirmAct(kind, name, why) {
      const txt = {
        hide: [T('Hide this game?', '下架这款游戏？'), T('It stops being served, leaves the feed and its page, and its open reports are closed. The owner can’t publish it again. You can restore it later.', '游戏会停止提供，从列表和游戏页消失，待处理举报会关闭。作者不能重新发布。之后可以恢复。'), T('Hide game', '下架游戏')],
        block: [T('Block this account?', '封禁这个账号？'), T('The account can’t publish any more (in the studio or with access tokens), and all of its live games are hidden. Unblocking lets it publish again but doesn’t bring hidden games back.', '这个账号不能再发布游戏（工作室和访问令牌都不行），它所有在线的游戏都会下架。解封后可以重新发布，但已下架的游戏不会自动恢复。'), T('Block account', '封禁账号')],
      }[kind];
      return cloud.dialog(`<h2>${txt[0]}</h2><p class="pbd-p"><b data-noi18n>${esc(name)}</b></p><p class="pbd-p">${txt[1]}</p>
        <form class="pbd-form" id="admCf">${kind === 'hide' ? `<label class="pbd-l" for="admWhy">${T('Reason (shown on the removed notice)', '原因（显示在下架提示上）')}</label><select id="admWhy">${Object.entries(WHY).map(([k, l]) => `<option value="${k}"${k === why ? ' selected' : ''}>${l}</option>`).join('')}</select>` : ''}<label class="pbd-l" for="admNote">${T('Note for the log (optional)', '操作备注（可选）')}</label><input id="admNote" maxlength="300" autocomplete="off">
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
          hide: T('Game hidden', '游戏已下架'), restore: T('Game restored', '游戏已恢复'), dismiss: T('Reports dismissed', '已驳回'),
          block: host.zh ? `账号已封禁，下架了 ${out.hidden} 款游戏` : `Account blocked. ${out.hidden} game${out.hidden === 1 ? '' : 's'} hidden.`, unblock: T('Account unblocked', '账号已解封'),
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
      catch (x) { const out = root.querySelector('#admLookOut'); out.innerHTML = `<p class="pbd-err" data-noi18n>${esc(x.message)}</p>`; host.apply?.(out); }
    });
    start();
  }
})();
