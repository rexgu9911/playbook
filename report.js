// Reports, rights holders' claims, the "removed" notice and appeals (2026-12-09), loaded on demand by app.js.
// Gamie doesn't limit what people make; instead anyone can report a game, rights holders file claims, moderators hide
// games (admin.js) and owners appeal. Talks to the Worker's /api/games/:id/report and /appeal (worker/src/reports.ts).
//   PB_REPORT.open(host, gid)               the Report dialog on a game page
//   PB_REPORT.removed(root, host, gid, r)   a hidden game's page: why it was removed, and the owner's appeal
//   PB_REPORT.claimForm(el, host)           the claim form at the bottom of #/takedown
// host = { cloud, esc, toast, zh, apply }
(function () {
  'use strict';
  window.PB_REPORT = { open, removed, claimForm };

  const T = (host, en, zh) => (host.zh ? zh : en);
  const GID = /m_[a-z0-9]+/i;

  // the rights holder's part of a claim: who, how to reach them, the original work, the statement and the signature
  function claimFields(host, p) {
    const t = (en, zh) => T(host, en, zh);
    return `<div class="rp-claim" id="${p}Claim">
      <label class="rp-l" for="${p}Name">${t('Full name or organisation', '全名或机构名称')}</label><input id="${p}Name" maxlength="120" autocomplete="name" data-noi18n>
      <label class="rp-l" for="${p}Mail">${t('Email for this claim', '处理投诉用的邮箱')}</label><input id="${p}Mail" type="email" maxlength="200" autocomplete="email" data-noi18n>
      <div class="rp-roles" role="radiogroup" aria-label="${t('Your role', '你的身份')}">
        <label><input type="radio" name="${p}Role" value="owner" checked> ${t('I own the rights', '我是权利人')}</label>
        <label><input type="radio" name="${p}Role" value="agent"> ${t('I act for the owner', '我代表权利人')}</label></div>
      <label class="rp-l" for="${p}Work">${t('The original work (a link, or a description we can check)', '原作品（链接，或者我们能核实的描述）')}</label><textarea id="${p}Work" maxlength="1000" rows="2" data-noi18n></textarea>
      <label class="rp-check"><input type="checkbox" id="${p}Sworn"> <span>${t('I believe in good faith that this use isn’t authorised by the owner or the law. The information here is accurate, and I own the rights or may act for the owner.', '我真诚地认为这种使用没有得到权利人或法律的许可。这里填写的信息准确，并且我是权利人或有权代表权利人。')}</span></label>
      <label class="rp-l" for="${p}Sign">${t('Signature: type your full name', '签名：输入你的全名')}</label><input id="${p}Sign" maxlength="120" data-noi18n>
      <p class="rp-fine">${t('Only Gamie moderators see these details.', '只有 Gamie 的审核员能看到这些信息。')}</p></div>`;
  }
  const readClaim = (box, p) => ({
    name: box.querySelector(`#${p}Name`).value.trim(), contact: box.querySelector(`#${p}Mail`).value.trim(),
    role: box.querySelector(`input[name="${p}Role"]:checked`)?.value || 'owner', work: box.querySelector(`#${p}Work`).value.trim(),
    sworn: box.querySelector(`#${p}Sworn`).checked, signature: box.querySelector(`#${p}Sign`).value.trim(),
  });

  // ---------- the Report dialog ----------
  function open(host, gid) {
    const t = (en, zh) => T(host, en, zh);
    const why = [['copyright', t('Copyright: it copies someone’s work', '版权：抄了别人的作品')], ['trademark', t('Trademark: it misuses a name or logo', '商标：滥用名字或 logo')],
      ['harmful', t('Harmful or illegal', '有害或违法')], ['broken', t('Broken or won’t load', '坏了或打不开')], ['other', t('Something else', '其他')]];
    return host.cloud.dialog(`<span class="pbd-k">${t('REPORT', '举报')}</span><h2>${t('What’s wrong?', '哪里有问题？')}</h2><p class="pbd-p">${t('A moderator reads every report.', '审核员会看每一条举报。')}</p>
      <form id="rpForm" class="rp-form" novalidate><div class="pbd-opts" role="radiogroup" aria-label="${t('Reason', '原因')}">${why.map(([k, l]) => `<button type="button" class="pbd-opt" role="radio" aria-checked="false" data-why="${k}">${l}</button>`).join('')}</div>
        <label class="rp-check rp-holder" id="rpHolderRow" hidden><input type="checkbox" id="rpHolder"> <span>${t('I own the rights or act for the owner', '我是权利人或代表权利人')}</span></label>
        ${claimFields(host, 'rp')}
        <label class="rp-l" for="rpNote">${t('More detail', '补充说明')} <span class="pbd-cnt" id="rpNeed">${t('optional', '可不填')}</span></label><textarea id="rpNote" maxlength="1000" rows="3"></textarea>
        <p class="pbd-err" id="rpErr" role="alert"></p>
        <div class="pbd-acts"><button class="pbd-go" type="submit" id="rpGo">${t('Send report', '提交举报')}</button><button class="btn" type="button" data-pbd-close>${t('Cancel', '取消')}</button></div></form>`, (box, close) => {
      const $ = s => box.querySelector(s);
      $('#rpClaim').hidden = true;
      const sync = () => {
        const k = box.querySelector('[data-why][aria-checked="true"]')?.dataset.why, rights = k === 'copyright' || k === 'trademark';
        $('#rpHolderRow').hidden = !rights; if (!rights) $('#rpHolder').checked = false;
        const claim = rights && $('#rpHolder').checked;
        $('#rpClaim').hidden = !claim;
        $('#rpNeed').textContent = (k === 'other' || (rights && !claim)) ? t('required', '必填') : t('optional', '可不填');
        $('#rpGo').textContent = claim ? t('Send claim', '提交投诉') : t('Send report', '提交举报');
      };
      $('.pbd-opts').addEventListener('click', e => { const o = e.target.closest('[data-why]'); if (!o) return; box.querySelectorAll('[data-why]').forEach(x => x.setAttribute('aria-checked', x === o)); $('#rpErr').textContent = ''; sync(); });
      $('#rpHolder').addEventListener('change', sync);
      $('#rpForm').addEventListener('submit', async e => {
        e.preventDefault();
        const k = box.querySelector('[data-why][aria-checked="true"]')?.dataset.why;
        if (!k) { $('#rpErr').textContent = t('Pick what’s wrong.', '选一个问题。'); return; }
        const body = { kind: k, note: $('#rpNote').value.trim(), ...($('#rpHolder').checked ? { claim: readClaim(box, 'rp') } : {}) };
        const go = $('#rpGo'); go.disabled = true;
        try {
          await host.cloud.req(`/api/games/${encodeURIComponent(gid)}/report`, { method: 'POST', body });
          host.toast(body.claim ? t('Claim sent. A moderator will review it.', '投诉已提交，审核员会处理。') : t('Thanks, a moderator will take a look.', '谢谢，审核员会看一下。'));
          close(true);
        } catch (x) { $('#rpErr').textContent = x.message; go.disabled = false; }
      });
    });
  }

  // ---------- a hidden game's page ----------
  function removed(root, host, gid, r) {
    const t = (en, zh) => T(host, en, zh), esc = host.esc;
    const why = {
      copyright: t('This game was removed after a copyright complaint.', '这款游戏因版权投诉被下架。'),
      trademark: t('This game was removed after a trademark complaint.', '这款游戏因商标投诉被下架。'),
    }[r.reason] || t('This game was removed because it broke Gamie’s content rules.', '这款游戏因违反 Gamie 的内容规范被下架。');
    const owner = !r.mine ? '' : r.appealed
      ? `<div class="rm-own"><b>${t('Appeal sent', '申诉已提交')}</b><p>${t('A moderator will review it and either restore your game or keep it down. Check back on this page.', '审核员会处理，恢复你的游戏或维持下架。之后回到这个页面查看结果。')}</p></div>`
      : `<div class="rm-own"><b>${t('This is your game', '这是你的游戏')}</b><p>${t('If you think it was removed by mistake, appeal once and a moderator will review it.', '如果你认为它被误下架，可以申诉一次，审核员会重新处理。')}</p><button class="btn" id="rmAppeal">${t('Appeal', '申诉')}</button></div>`;
    root.innerHTML = `<section class="page-head dots"><div class="wrap rm">
        <div class="crumbs"><a href="#/play">${t('Play', '玩')}</a><span>/</span><span>${t('Made on Gamie', '在 Gamie 制作')}</span></div>
        <span class="pbd-k">${t('REMOVED', '已下架')}</span>
        <h1>${t('Game removed', '游戏已下架')}</h1>
        <p class="lead">${why}</p>
        ${owner}
        <p class="rm-links"><a class="link" href="#/takedown">${t('How takedowns work', '下架是怎么处理的')}</a><a class="link" href="#/play">${t('Play other games', '去玩别的游戏')}</a></p>
      </div></section>`;
    root.querySelector('#rmAppeal')?.addEventListener('click', () => appeal(root, host, gid, r));
    document.title = `${t('Game removed', '游戏已下架')} — Gamie`;
    void esc;
  }

  function appeal(root, host, gid, r) {
    const t = (en, zh) => T(host, en, zh), claim = r.reason === 'copyright' || r.reason === 'trademark';
    host.cloud.dialog(`<span class="pbd-k">${t('APPEAL', '申诉')}</span><h2>${t('Ask for your game back', '申请恢复你的游戏')}</h2>
      <p class="pbd-p">${t('Say why it should come back, for example that you made everything in it or have permission. You can appeal once.', '说明为什么应该恢复，比如里面的东西全是你做的，或者你有授权。只能申诉一次。')}</p>
      <form id="apForm" class="rp-form" novalidate><label class="rp-l" for="apNote">${t('Why it should come back', '为什么应该恢复')}</label><textarea id="apNote" maxlength="2000" rows="4"></textarea>
        ${claim ? `<label class="rp-check"><input type="checkbox" id="apSworn"> <span>${t('I believe in good faith that the game was removed by mistake, and the information here is accurate.', '我真诚地认为这款游戏是被误下架的，这里填写的信息准确。')}</span></label>` : ''}
        <p class="pbd-err" id="apErr" role="alert"></p>
        <div class="pbd-acts"><button class="pbd-go" type="submit">${t('Send appeal', '提交申诉')}</button><button class="btn" type="button" data-pbd-close>${t('Cancel', '取消')}</button></div></form>`, (box, close) => {
      box.querySelector('#apForm').addEventListener('submit', async e => {
        e.preventDefault();
        try {
          await host.cloud.req(`/api/games/${encodeURIComponent(gid)}/appeal`, { method: 'POST', body: { note: box.querySelector('#apNote').value.trim(), sworn: !!box.querySelector('#apSworn')?.checked } });
          close(true); host.toast(t('Appeal sent', '申诉已提交')); removed(root, host, gid, { ...r, appealed: true }); host.apply?.(root);
        } catch (x) { box.querySelector('#apErr').textContent = x.message; }
      });
    });
  }

  // ---------- the claim form on #/takedown ----------
  function claimForm(el, host) {
    const t = (en, zh) => T(host, en, zh);
    if (!host.cloud) { el.innerHTML = `<p class="rp-fine">${t('The claim form opens when the studio does. Until then no games are published from Gamie itself; for a listed game, use “Is this yours?” on its page.', '投诉表单会在工作室开放时上线。在那之前 Gamie 上没有自己发布的游戏；收录的游戏请在它的页面上点“是你的吗？”。')}</p>`; return; }
    el.innerHTML = `<form class="rp-form rp-page" id="tdForm" novalidate>
        <label class="rp-l" for="tdGame">${t('Link to the game on Gamie', 'Gamie 上那款游戏的链接')}</label><input id="tdGame" maxlength="300" placeholder="https://gamie.io/#/m/m_…" data-noi18n>
        <div class="rp-roles" role="radiogroup" aria-label="${t('Kind of claim', '投诉类型')}">
          <label><input type="radio" name="tdKind" value="copyright" checked> ${t('Copyright', '版权')}</label>
          <label><input type="radio" name="tdKind" value="trademark"> ${t('Trademark', '商标')}</label></div>
        <label class="rp-l" for="tdNote">${t('What in the game uses your work (optional)', '游戏里哪部分用了你的作品（可不填）')}</label><textarea id="tdNote" maxlength="1000" rows="2"></textarea>
        ${claimFields(host, 'td')}
        <p class="pbd-err" id="tdErr" role="alert"></p>
        <button class="btn btn-accent" type="submit" id="tdGo">${t('Send claim', '提交投诉')}</button></form>`;
    const $ = s => el.querySelector(s);
    $('#tdForm').addEventListener('submit', async e => {
      e.preventDefault();
      const gid = ($('#tdGame').value.match(GID) || [])[0];
      if (!gid) { $('#tdErr').textContent = t('Paste the link of a game made on Gamie (it has m_ in it).', '粘贴一款在 Gamie 上制作的游戏的链接（里面有 m_）。'); return; }
      const go = $('#tdGo'); go.disabled = true;
      try {
        await host.cloud.req(`/api/games/${encodeURIComponent(gid)}/report`, { method: 'POST', body: { kind: el.querySelector('input[name="tdKind"]:checked').value, note: $('#tdNote').value.trim(), claim: readClaim(el, 'td') } });
        el.innerHTML = `<div class="rm-own"><b>${t('Claim sent', '投诉已提交')}</b><p>${t('A moderator will review it. If the game uses your work, it will be taken down and its page will say why.', '审核员会处理。如果游戏确实用了你的作品，它会被下架，游戏页会写明原因。')}</p><button class="btn" type="button" id="tdMore">${t('File another claim', '再提交一条')}</button></div>`;
        el.querySelector('#tdMore').addEventListener('click', () => { claimForm(el, host); host.apply?.(el); });
      } catch (x) { $('#tdErr').textContent = x.status === 404 ? t('No live game at that link. It may already be down.', '这个链接上没有在线的游戏，可能已经下架了。') : x.message; go.disabled = false; }
    });
  }
})();
