// Reports, rights holders' claims, the "removed" notice and appeals (2026-12-09), loaded on demand by app.js.
// Gamie doesn't limit what people make; instead anyone can report a game, rights holders file claims, moderators hide
// games (admin.js) and owners appeal. Talks to the Worker's /api/games/:id/report and /appeal (worker/src/reports.ts).
//   PB_REPORT.open(host, gid)               the Report dialog on a game page
//   PB_REPORT.removed(root, host, gid, r)   a hidden game's page: why it was removed, and the owner's appeal
//   PB_REPORT.claimForm(el, host)           the claim form at the bottom of #/takedown
// host = { cloud, esc, toast }
(function () {
  'use strict';
  window.PB_REPORT = { open, removed, claimForm };

  const GID = /m_[a-z0-9]+/i;

  // the rights holder's part of a claim: who, how to reach them, the original work, the statement and the signature
  function claimFields(host, p) {
    return `<div class="rp-claim" id="${p}Claim">
      <label class="rp-l" for="${p}Name">Full name or organisation</label><input id="${p}Name" maxlength="120" autocomplete="name">
      <label class="rp-l" for="${p}Mail">Email for this claim</label><input id="${p}Mail" type="email" maxlength="200" autocomplete="email">
      <div class="rp-roles" role="radiogroup" aria-label="Your role">
        <label><input type="radio" name="${p}Role" value="owner" checked> I own the rights</label>
        <label><input type="radio" name="${p}Role" value="agent"> I act for the owner</label></div>
      <label class="rp-l" for="${p}Work">The original work (a link, or a description we can check)</label><textarea id="${p}Work" maxlength="1000" rows="2"></textarea>
      <label class="rp-check"><input type="checkbox" id="${p}Sworn"> <span>I believe in good faith that this use isn’t authorised by the owner or the law. The information here is accurate, and I own the rights or may act for the owner.</span></label>
      <label class="rp-l" for="${p}Sign">Signature: type your full name</label><input id="${p}Sign" maxlength="120">
      <p class="rp-fine">Only Gamie moderators see these details.</p></div>`;
  }
  const readClaim = (box, p) => ({
    name: box.querySelector(`#${p}Name`).value.trim(), contact: box.querySelector(`#${p}Mail`).value.trim(),
    role: box.querySelector(`input[name="${p}Role"]:checked`)?.value || 'owner', work: box.querySelector(`#${p}Work`).value.trim(),
    sworn: box.querySelector(`#${p}Sworn`).checked, signature: box.querySelector(`#${p}Sign`).value.trim(),
  });

  // ---------- the Report dialog ----------
  function open(host, gid) {
    const why = [['copyright', 'Copyright: it copies someone’s work'], ['trademark', 'Trademark: it misuses a name or logo'],
      ['harmful', 'Harmful or illegal'], ['broken', 'Broken or won’t load'], ['other', 'Something else']];
    return host.cloud.dialog(`<span class="pbd-k">REPORT</span><h2>What’s wrong?</h2><p class="pbd-p">A moderator reads every report.</p>
      <form id="rpForm" class="rp-form" novalidate><div class="pbd-opts" role="radiogroup" aria-label="Reason">${why.map(([k, l]) => `<button type="button" class="pbd-opt" role="radio" aria-checked="false" data-why="${k}">${l}</button>`).join('')}</div>
        <label class="rp-check rp-holder" id="rpHolderRow" hidden><input type="checkbox" id="rpHolder"> <span>I own the rights or act for the owner</span></label>
        ${claimFields(host, 'rp')}
        <label class="rp-l" for="rpNote">More detail <span class="pbd-cnt" id="rpNeed">optional</span></label><textarea id="rpNote" maxlength="1000" rows="3"></textarea>
        <p class="pbd-err" id="rpErr" role="alert"></p>
        <div class="pbd-acts"><button class="pbd-go" type="submit" id="rpGo">Send report</button><button class="btn" type="button" data-pbd-close>Cancel</button></div></form>`, (box, close) => {
      const $ = s => box.querySelector(s);
      $('#rpClaim').hidden = true;
      const sync = () => {
        const k = box.querySelector('[data-why][aria-checked="true"]')?.dataset.why, rights = k === 'copyright' || k === 'trademark';
        $('#rpHolderRow').hidden = !rights; if (!rights) $('#rpHolder').checked = false;
        const claim = rights && $('#rpHolder').checked;
        $('#rpClaim').hidden = !claim;
        $('#rpNeed').textContent = (k === 'other' || (rights && !claim)) ? 'required' : 'optional';
        $('#rpGo').textContent = claim ? 'Send claim' : 'Send report';
      };
      $('.pbd-opts').addEventListener('click', e => { const o = e.target.closest('[data-why]'); if (!o) return; box.querySelectorAll('[data-why]').forEach(x => x.setAttribute('aria-checked', x === o)); $('#rpErr').textContent = ''; sync(); });
      $('#rpHolder').addEventListener('change', sync);
      $('#rpForm').addEventListener('submit', async e => {
        e.preventDefault();
        const k = box.querySelector('[data-why][aria-checked="true"]')?.dataset.why;
        if (!k) { $('#rpErr').textContent = 'Pick what’s wrong.'; return; }
        const body = { kind: k, note: $('#rpNote').value.trim(), ...($('#rpHolder').checked ? { claim: readClaim(box, 'rp') } : {}) };
        const go = $('#rpGo'); go.disabled = true;
        try {
          await host.cloud.req(`/api/games/${encodeURIComponent(gid)}/report`, { method: 'POST', body });
          host.toast(body.claim ? 'Claim sent. A moderator will review it.' : 'Thanks, a moderator will take a look.');
          close(true);
        } catch (x) { $('#rpErr').textContent = x.message; go.disabled = false; }
      });
    });
  }

  // ---------- a hidden game's page ----------
  function removed(root, host, gid, r) {
    const esc = host.esc;
    const why = {
      copyright: 'This game was removed after a copyright complaint.',
      trademark: 'This game was removed after a trademark complaint.',
    }[r.reason] || 'This game was removed because it broke Gamie’s content rules.';
    const owner = !r.mine ? '' : r.appealed
      ? `<div class="rm-own"><b>Appeal sent</b><p>A moderator will review it and either restore your game or keep it down. Check back on this page.</p></div>`
      : `<div class="rm-own"><b>This is your game</b><p>If you think it was removed by mistake, appeal once and a moderator will review it.</p><button class="btn" id="rmAppeal">Appeal</button></div>`;
    root.innerHTML = `<section class="page-head dots"><div class="wrap rm">
        <div class="crumbs"><a href="#/play">Play</a><span>/</span><span>Made on Gamie</span></div>
        <span class="pbd-k">REMOVED</span>
        <h1>Game removed</h1>
        <p class="lead">${why}</p>
        ${owner}
        <p class="rm-links"><a class="link" href="#/takedown">How takedowns work</a><a class="link" href="#/play">Play other games</a></p>
      </div></section>`;
    root.querySelector('#rmAppeal')?.addEventListener('click', () => appeal(root, host, gid, r));
    document.title = `Game removed — Gamie`;
    void esc;
  }

  function appeal(root, host, gid, r) {
    const claim = r.reason === 'copyright' || r.reason === 'trademark';
    host.cloud.dialog(`<span class="pbd-k">APPEAL</span><h2>Ask for your game back</h2>
      <p class="pbd-p">Say why it should come back, for example that you made everything in it or have permission. You can appeal once.</p>
      <form id="apForm" class="rp-form" novalidate><label class="rp-l" for="apNote">Why it should come back</label><textarea id="apNote" maxlength="2000" rows="4"></textarea>
        ${claim ? `<label class="rp-check"><input type="checkbox" id="apSworn"> <span>I believe in good faith that the game was removed by mistake, and the information here is accurate.</span></label>` : ''}
        <p class="pbd-err" id="apErr" role="alert"></p>
        <div class="pbd-acts"><button class="pbd-go" type="submit">Send appeal</button><button class="btn" type="button" data-pbd-close>Cancel</button></div></form>`, (box, close) => {
      box.querySelector('#apForm').addEventListener('submit', async e => {
        e.preventDefault();
        try {
          await host.cloud.req(`/api/games/${encodeURIComponent(gid)}/appeal`, { method: 'POST', body: { note: box.querySelector('#apNote').value.trim(), sworn: !!box.querySelector('#apSworn')?.checked } });
          close(true); host.toast('Appeal sent'); removed(root, host, gid, { ...r, appealed: true }); 
        } catch (x) { box.querySelector('#apErr').textContent = x.message; }
      });
    });
  }

  // ---------- the claim form on #/takedown ----------
  function claimForm(el, host) {
    if (!host.cloud) { el.innerHTML = `<p class="rp-fine">The claim form opens when the studio does. Until then no games are published from Gamie itself; for a listed game, use “Is this yours?” on its page.</p>`; return; }
    el.innerHTML = `<form class="rp-form rp-page" id="tdForm" novalidate>
        <label class="rp-l" for="tdGame">Link to the game on Gamie</label><input id="tdGame" maxlength="300" placeholder="https://gamie.io/#/m/m_…">
        <div class="rp-roles" role="radiogroup" aria-label="Kind of claim">
          <label><input type="radio" name="tdKind" value="copyright" checked> Copyright</label>
          <label><input type="radio" name="tdKind" value="trademark"> Trademark</label></div>
        <label class="rp-l" for="tdNote">What in the game uses your work (optional)</label><textarea id="tdNote" maxlength="1000" rows="2"></textarea>
        ${claimFields(host, 'td')}
        <p class="pbd-err" id="tdErr" role="alert"></p>
        <button class="btn btn-accent" type="submit" id="tdGo">Send claim</button></form>`;
    const $ = s => el.querySelector(s);
    $('#tdForm').addEventListener('submit', async e => {
      e.preventDefault();
      const gid = ($('#tdGame').value.match(GID) || [])[0];
      if (!gid) { $('#tdErr').textContent = 'Paste the link of a game made on Gamie (it has m_ in it).'; return; }
      const go = $('#tdGo'); go.disabled = true;
      try {
        await host.cloud.req(`/api/games/${encodeURIComponent(gid)}/report`, { method: 'POST', body: { kind: el.querySelector('input[name="tdKind"]:checked').value, note: $('#tdNote').value.trim(), claim: readClaim(el, 'td') } });
        el.innerHTML = `<div class="rm-own"><b>Claim sent</b><p>A moderator will review it. If the game uses your work, it will be taken down and its page will say why.</p><button class="btn" type="button" id="tdMore">File another claim</button></div>`;
        el.querySelector('#tdMore').addEventListener('click', () => { claimForm(el, host);  });
      } catch (x) { $('#tdErr').textContent = x.status === 404 ? 'No live game at that link. It may already be down.' : x.message; go.disabled = false; }
    });
  }
})();
