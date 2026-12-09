// Gamie accounts and credits on the client: session token, API calls, and the account dialogs (sign-in, top-up, spend,
// credit history, display name, access tokens).
// Loaded on demand (with create.js, and on Made-on-Gamie game pages). Talks to the Gamie Create Worker.
// The session token is kept in localStorage ('pb-session') and sent as a bearer token; no cookies.
(() => {
  let inst = null;
  window.PB_CLOUD = { init(o) { return inst || (inst = make(o)); } };

  function make({ api, esc, toast, zh, apply, tr }) {
    const T = (en, cn) => (zh ? cn : en);
    // links to the legal pages open in a new tab, so a dialog in progress isn't lost
    const legal = (route, text) => `<a class="link" href="${location.pathname}#/${route}" target="_blank" rel="noopener">${text}</a>`;
    let tok = null; try { tok = localStorage.getItem('pb-session'); } catch {}
    const subs = new Set();
    const st = { user: null, health: null, ready: null };
    const emit = () => subs.forEach(f => { try { f(st.user); } catch {} });

    async function req(path, { method = 'GET', body, raw, signal } = {}) {
      let r;
      try {
        r = await fetch(api + path, { method, signal, headers: { ...(body ? { 'Content-Type': 'application/json' } : raw ? { 'Content-Type': raw.type || 'application/octet-stream' } : {}), ...(tok ? { Authorization: `Bearer ${tok}` } : {}) }, body: body ? JSON.stringify(body) : raw || undefined });
      } catch (e) { const err = new Error(e.name === 'AbortError' ? 'Stopped.' : T('Can’t reach Gamie. Check your connection.', '连不上 Gamie，检查一下网络。')); err.status = 0; err.abort = e.name === 'AbortError'; throw err; }
      if (r.status === 401 && tok && path !== '/api/me') { setToken(null); st.user = null; emit(); }
      if (!r.ok) { const j = await r.json().catch(() => ({})); const err = new Error(tr ? tr(j.error || `Request failed (${r.status})`) : (j.error || `Request failed (${r.status})`)); err.status = r.status; err.data = j; throw err; }
      return r;
    }
    const getJSON = async (path, o) => (await req(path, o)).json();
    const setToken = t => { tok = t; try { t ? localStorage.setItem('pb-session', t) : localStorage.removeItem('pb-session'); } catch {} };
    const setBalance = b => { if (st.user && typeof b === 'number') { st.user.balance = b; emit(); } };

    async function refresh() {
      if (!tok) { st.user = null; emit(); return null; }
      try { st.user = (await getJSON('/api/me')).user; } catch (e) { if (e.status) st.user = null; }
      if (!st.user && tok) setToken(null);
      emit(); return st.user;
    }
    st.ready = (async () => {
      try { st.health = await getJSON('/api/health'); } catch { st.health = null; }
      await refresh();
      // back from Stripe Checkout (worker/src/billing.ts success_url adds ?paid=<session> to the page the person paid from:
      // in the hash when that page had one, e.g. #/create/studio?paid=…, otherwise in the query, e.g. /?paid=…). The webhook
      // credits the account a moment later: say the payment arrived right away, then confirm once the balance goes up.
      const PAID = /[?&]paid=[^&#]*/;
      if (PAID.test(location.search) || PAID.test(location.hash)) {
        let id = ((location.search + location.hash).match(/[?&]paid=([^&#]*)/) || [])[1] || '';
        try { id = decodeURIComponent(id); } catch {}   // ?paid=%E0 must not break sign-in (L21)
        const drop = q => q.replace(/([?&])paid=[^&#]*&?/, (m, sep) => (m.endsWith('&') ? sep : '')).replace(/[?&]$/, '');
        try { history.replaceState(history.state, '', location.pathname + drop(location.search) + drop(location.hash)); } catch {}
        if (!st.user) toast?.(T('Payment received. Sign in with the account you paid from to see your credits.', '已收到付款。用付款时的账号登录就能看到 credits。'));
        else (async () => {   // runs on its own so sign-in and the studio don't wait on it
          // Credits come from Stripe's webhook (about 40 s live), not from this redirect: watch the ledger for this checkout's top-up.
          toast?.(T('Payment received. Your credits are on their way…', '已收到付款，credits 正在到账…'));
          let got = null;
          for (const end = Date.now() + 120000; id && !got && Date.now() < end;) {
            await new Promise(r => setTimeout(r, 4000));
            try { got = ((await getJSON('/api/me/ledger')).entries || []).find(e => e.kind === 'topup' && e.ref === id); } catch {}
          }
          if (got) { await refresh(); paid(+got.delta || 0); }
          else toast?.(T('Your credits are still on their way and should arrive within a few minutes. If they don\'t, contact us.', 'credits 还在路上，几分钟内会到账。没到就联系我们。'));
        })();
      }
      return st.health;
    })();

    // ---------- dialogs (stage 4, 2026-12-03; prototype research_notes/设计学习/prototypes/p12-dialogs) ----------
    // One shell for every dialog: a pixel kicker over a big title, one orange button, Esc / × / the scrim close it, Tab stays
    // inside, and closing hands focus back. On a phone (≤640px) it is a bottom sheet. Resolves with what the dialog returns,
    // so the caller carries on with what the person was doing.
    const ic = {
      lock: '<svg viewBox="0 0 24 24" aria-hidden="true"><rect x="5" y="11" width="14" height="9" rx="2"/><path d="M8 11V8a4 4 0 0 1 8 0v3"/></svg>',
    };
    const coin = px => (window.GamieArcade && GamieArcade.has('coin') ? GamieArcade.url('coin', px) : 'assets/v6/coin.webp');
    const num = n => Number(n || 0).toLocaleString(zh ? 'zh-CN' : 'en-US');
    const K = (en, cn) => `<span class="pbd-k">${T(en, cn)}</span>`;
    function dialog(html, onMount, opts = {}) {
      return new Promise(resolve => {
        const box = document.createElement('div');
        box.className = 'pbd'; box.setAttribute('role', 'dialog'); box.setAttribute('aria-modal', 'true');
        box.innerHTML = `<div class="pbd-scrim" data-pbd-close></div><div class="pbd-card${opts.wide ? ' wide' : ''}">${opts.noX ? '' : `<button class="pbd-x" data-pbd-close aria-label="${T('Close', '关闭')}">×</button>`}${html}</div>`;
        const prev = document.activeElement;
        const close = v => { if (!box.isConnected) return; box.remove(); removeEventListener('keydown', onKey); removeEventListener('hashchange', onNav); try { prev?.focus(); } catch {} resolve(v); };
        const onKey = e => {
          if (box !== [...document.querySelectorAll('.pbd')].pop()) return;   // only the dialog on top
          if (e.key === 'Escape') { e.stopPropagation(); close(null); return; }
          if (e.key !== 'Tab') return;
          const f = [...box.querySelectorAll('a[href],button:not([disabled]),input:not([disabled]):not([type=hidden]),textarea,select,[tabindex]:not([tabindex="-1"])')].filter(x => x.offsetParent !== null);
          if (!f.length) return;
          const a = f[0], z = f[f.length - 1];
          if (e.shiftKey && document.activeElement === a) { e.preventDefault(); z.focus(); }
          else if (!e.shiftKey && document.activeElement === z) { e.preventDefault(); a.focus(); }
          else if (!box.contains(document.activeElement)) { e.preventDefault(); a.focus(); }
        };
        const onNav = () => close(null);   // a link inside or outside the dialog changed the page
        addEventListener('hashchange', onNav);
        box.addEventListener('click', e => { if (e.target.closest('[data-pbd-close]')) close(null); });
        addEventListener('keydown', onKey);
        document.body.append(box);
        apply?.(box);
        onMount?.(box, close);
        setTimeout(() => (box.querySelector('[data-autofocus]') || box.querySelector('input:not([type=checkbox]),textarea,.pbd-go,button.btn-accent') || box.querySelector('.pbd-card button'))?.focus(), 40);
      });
    }
    // swap what an open dialog shows (sign-in → code → welcome) without closing it
    const swap = (box, html) => { const c = box.querySelector('.pbd-card'); [...c.children].forEach(n => { if (!n.matches('.pbd-x')) n.remove(); }); c.insertAdjacentHTML('beforeend', html); apply?.(c); };
    const credit = () => st.health?.credit || {};
    const newGamePrice = () => { const g = credit().newGame || {}; return g.standard || Object.values(g)[0] || 0; };

    // Sign in: email → a 6-digit code (paste works, signs in as soon as all six are in) → a welcome screen for new accounts.
    // ctx (optional): { title, img, note } of what the person was making, shown above the email box.
    async function signIn(reason, ctx) {
      await st.ready;
      const a = st.health?.auth || {};
      if (!st.health) { toast?.(T('Can’t reach Gamie. Check your connection.', '连不上 Gamie，检查一下网络。')); return null; }
      const trial = +credit().trial || 0, ng = newGamePrice();
      const free = trial ? (ng && trial >= ng ? T(`New accounts get ${num(trial)} free credits, enough for ${Math.floor(trial / ng)} new game${Math.floor(trial / ng) === 1 ? '' : 's'}.`, `新账号送 ${num(trial)} credits，够做 ${Math.floor(trial / ng)} 款新游戏。`) : T(`New accounts get ${num(trial)} free credits.`, `新账号送 ${num(trial)} credits。`)) : '';
      const legalLine = T(`By continuing you agree to the ${legal('terms', 'Terms')} and ${legal('privacy', 'Privacy Policy')}. 13 or older.`, `继续即表示你同意${legal('terms', '服务条款')}和${legal('privacy', '隐私政策')}。需年满 13 岁。`);
      const emailStep = (val = '') => `${K('SIGN IN', '登录')}<h2>${esc(reason || T('Sign in to Gamie', '登录 Gamie'))}</h2>
        ${ctx?.title ? `<div class="pbd-ctx">${ctx.img ? `<img src="${esc(ctx.img)}" alt="">` : ''}<div><b data-noi18n>${esc(ctx.title)}</b><span class="ok">${esc(ctx.note || T('Your plan is saved', '你的方案已保存'))}</span></div></div>` : ''}
        ${a.email ? `<form class="pbd-form" data-step="email"><label class="pbd-l" for="pbdEmail">${T('Email', '邮箱')}</label>
          <input id="pbdEmail" type="email" autocomplete="email" required placeholder="you@example.com" value="${esc(val)}">
          <button class="pbd-go" type="submit">${T('Email me a code', '发验证码')}</button></form>` : `<p class="pbd-p">${T('Sign-in is not set up on this server yet.', '这个服务器还没有开通登录。')}</p>`}
        ${a.dev ? `<div class="pbd-dev"><span>${T('Local development', '本地开发')}</span><button class="btn btn-sm" type="button" data-dev>${T('Quick dev sign-in', '开发者快速登录')}</button></div>` : ''}
        <p class="pbd-err" id="pbdErr" role="alert"></p>
        <p class="pbd-fine">${free ? free + ' ' : ''}${legalLine}</p>`;
      const codeStep = email => `${K('CHECK YOUR EMAIL', '查收邮件')}<h2>${T('Enter the code', '输入验证码')}</h2>
        <p class="pbd-p">${T(`We sent 6 digits to <b data-noi18n>${esc(email)}</b>.`, `6 位验证码已发到 <b data-noi18n>${esc(email)}</b>。`)}</p>
        <div class="pbd-otp" id="pbdOtp" role="group" aria-label="${T('6-digit code', '6 位验证码')}">${[1, 2, 3, 4, 5, 6].map(i => `<input inputmode="numeric" maxlength="1" autocomplete="${i === 1 ? 'one-time-code' : 'off'}" aria-label="${T(`Digit ${i}`, `第 ${i} 位`)}">`).join('')}</div>
        <p class="pbd-msg" id="pbdMsg" role="status"></p>
        <div class="pbd-row2"><span id="pbdResend"></span><button class="pbd-lnk" type="button" data-again>${T('Use a different email', '换一个邮箱')}</button></div>`;
      const welcome = (u, created) => {
        const got = created ? +u.balance || 0 : 0, go = reason ? T('Continue', '继续') : T("Let's go", '开始吧');
        return got > 0 ? `<div class="pbd-reward"><img class="pbd-coin" src="${coin(8)}" alt="" width="64" height="64">${K('PLAYER 1 JOINED', '玩家 1 加入')}<h2>+${num(got)} credits</h2>
            <p class="pbd-p">${ng && got >= ng ? T(`Enough for ${Math.floor(got / ng)} new game${Math.floor(got / ng) === 1 ? '' : 's'}. Credits never expire.`, `够做 ${Math.floor(got / ng)} 款新游戏。credits 不会过期。`) : T('Credits never expire.', 'credits 不会过期。')}</p></div>
            <button class="pbd-go" type="button" data-ok data-autofocus>${go}</button>`
          : `<div class="pbd-reward">${K('PLAYER 1 JOINED', '玩家 1 加入')}<h2>${T('Welcome!', '欢迎！')}</h2><p class="pbd-p">${T('This inbox or network already got today’s free credits. You can top up any time.', '这个邮箱或网络今天已经领过免费 credits，随时可以充值。')}</p></div>
            <button class="pbd-go" type="button" data-ok data-autofocus>${go}</button>`;
      };
      let user = null;
      const r = await dialog(emailStep(), (box, close) => {
        let email = '', timer = 0;
        const err = m => { const e = box.querySelector('#pbdErr'); if (e) e.textContent = m || ''; };
        const done = j => {
          setToken(j.token); st.user = j.user; user = j.user; emit(); clearInterval(timer);
          if (!j.created) { toast?.(T('Signed in', '已登录')); close(st.user); return; }
          swap(box, welcome(j.user, true)); box.querySelector('[data-ok]').addEventListener('click', () => close(st.user)); box.querySelector('[data-ok]').focus();
        };
        const resend = () => {
          let t = 45; const el = () => box.querySelector('#pbdResend');
          const tick = () => { const r = el(); if (!r) return clearInterval(timer); if (t > 0) r.textContent = T(`Resend in 0:${String(t).padStart(2, '0')}`, `${t} 秒后可重发`); else { clearInterval(timer); r.innerHTML = `<button class="pbd-lnk" type="button" data-resend>${T('Resend code', '重发验证码')}</button>`; } t--; };
          clearInterval(timer); tick(); timer = setInterval(tick, 1000);
        };
        const toCode = devCode => {
          swap(box, codeStep(email)); resend();
          const otp = box.querySelector('#pbdOtp'), ins = [...otp.querySelectorAll('input')], msg = box.querySelector('#pbdMsg');
          const say = (m, bad) => { msg.textContent = m; msg.classList.toggle('bad', !!bad); };
          say(devCode ? T(`Dev mode: your code is ${devCode}`, `开发模式：验证码是 ${devCode}`) : T('Signs you in as soon as all 6 are in.', '6 位填满就自动登录。'));
          const check = async () => {
            const v = ins.map(x => x.value).join(''); if (v.length < 6) return;
            ins.forEach(x => { x.disabled = true; }); say(T('Signing in…', '正在登录…'));
            try { done(await getJSON('/api/auth/email/verify', { method: 'POST', body: { email, code: v } })); }
            catch (x) {
              ins.forEach(i => { i.disabled = false; i.value = ''; }); otp.classList.remove('bad'); void otp.offsetWidth; otp.classList.add('bad');
              say(x.message || T("That code didn't match. Check the newest email.", '验证码不对，看一下最新的那封邮件。'), true); ins[0].focus();
            }
          };
          ins.forEach((el, i) => {
            el.addEventListener('input', () => { el.value = el.value.replace(/\D/g, '').slice(-1); otp.classList.remove('bad'); if (el.value && ins[i + 1]) ins[i + 1].focus(); check(); });
            el.addEventListener('keydown', e => { if (e.key === 'Backspace' && !el.value && ins[i - 1]) { ins[i - 1].focus(); ins[i - 1].value = ''; } if (e.key === 'ArrowLeft' && ins[i - 1]) ins[i - 1].focus(); if (e.key === 'ArrowRight' && ins[i + 1]) ins[i + 1].focus(); });
            el.addEventListener('paste', e => { const v = (e.clipboardData.getData('text') || '').replace(/\D/g, '').slice(0, 6); if (!v) return; e.preventDefault(); v.split('').forEach((c, k) => { if (ins[k]) ins[k].value = c; }); ins[Math.min(v.length, 5)].focus(); check(); });
          });
          setTimeout(() => ins[0].focus(), 30);
        };
        const start = async b => {
          err(''); if (b) b.disabled = true;
          try { const j = await getJSON('/api/auth/email/start', { method: 'POST', body: { email } }); toCode(j.devCode); }
          catch (x) { err(x.message); if (b) b.disabled = false; }
        };
        box.addEventListener('submit', e => { if (!e.target.matches('[data-step="email"]')) return; e.preventDefault(); email = box.querySelector('#pbdEmail').value.trim(); start(e.target.querySelector('button')); });
        box.addEventListener('click', async e => {
          if (e.target.closest('[data-again]')) { clearInterval(timer); swap(box, emailStep(email)); box.querySelector('#pbdEmail')?.focus(); return; }
          if (e.target.closest('[data-resend]')) { const b = e.target.closest('[data-resend]'); b.disabled = true; try { await getJSON('/api/auth/email/start', { method: 'POST', body: { email } }); resend(); toast?.(T('New code sent', '已重新发送')); } catch (x) { b.disabled = false; toast?.(x.message); } return; }
          if (e.target.closest('[data-dev]')) { try { done(await getJSON('/api/auth/dev', { method: 'POST', body: { name: 'Dev' } })); } catch (x) { err(x.message); } }
        });
      });
      return r || user;   // closing the welcome screen still counts as signed in
    }

    // Credit packs: three cards, the middle one picked; the bonus and "about N new games" come from the server's numbers.
    const money = (cents, cur) => new Intl.NumberFormat(zh ? 'zh-CN' : 'en-US', { style: 'currency', currency: String(cur || 'usd').toUpperCase(), maximumFractionDigits: cents % 100 ? 2 : 0 }).format(cents / 100);
    const packsHTML = (packs, on) => {
      const base = packs.length ? packs[0].credits / packs[0].cents : 0, ng = newGamePrice();
      return `<div class="pbd-packs" role="radiogroup" aria-label="${T('Credit packs', 'credits 套餐')}">${packs.map((p, i) => {
        const bonus = base ? Math.round(((p.credits / p.cents) / base - 1) * 100) : 0, games = ng ? Math.floor(p.credits / ng) : 0;
        return `<button type="button" class="pbd-pack${i === on ? ' on' : ''}" role="radio" aria-checked="${i === on}" data-pack="${i}">${bonus > 0 ? `<span class="pbd-bonus">${T(`+${bonus}% bonus`, `多送 ${bonus}%`)}</span>` : ''}<b>${num(p.credits)}</b><span class="u">credits</span><em>${money(p.cents, p.currency)}</em>${games ? `<small>${T(`≈ ${games} new games`, `约 ${games} 款新游戏`)}</small>` : ''}</button>`;
      }).join('')}</div>`;
    };
    // Top up. opts: a reason string (old callers), or { reason, need, title } when a step needs more than the balance.
    async function topUp(opts) {
      await st.ready;
      const o = typeof opts === 'string' ? { reason: opts } : (opts || {});
      if (!st.user && !(await signIn(T('Sign in to buy credits', '登录后购买 credits')))) return null;
      const b = st.health?.billing || { packs: [] }, packs = b.packs || [];
      let on = Math.min(1, packs.length - 1);
      const have = st.user.balance || 0, need = +o.need || 0, short = need > have ? need - have : 0;
      const ot = credit().overtimeDay;
      const head = short
        ? `${K('TOP UP', '充值')}<h2>${T(`${num(short)} more to build this`, `还差 ${num(short)} credits`)}</h2>
          <div class="pbd-need"><div class="bar"><i style="width:${Math.max(4, Math.min(100, Math.round(have / need * 100)))}%"></i></div><div class="lab"><span>${T('You have', '你有')} <b>${num(have)}</b></span><span>${o.title ? `<span data-noi18n>${esc(o.title)}</span> ${T('needs', '需要')}` : T('This needs', '这一步需要')} <b>${num(need)}</b></span></div></div>`
        : `${K('TOP UP', '充值')}<h2>${T('Get credits', '购买 credits')}</h2>${o.reason ? `<p class="pbd-p">${esc(o.reason)}</p>` : ''}<div class="pbd-bal">${T('You have', '你有')} <b>${num(have)}</b> credits</div>`;
      const payable = b.test || b.stripe;
      return dialog(`${head}${packsHTML(packs, on)}
        ${payable ? `<button class="pbd-go" type="button" data-pay>${T(`Pay ${money(packs[on].cents, packs[on].currency)}`, `支付 ${money(packs[on].cents, packs[on].currency)}`)}</button><div class="pbd-secure">${ic.lock}${b.test ? T('Test mode: no payment is taken', '测试模式：不会扣款') : T('Secure checkout by Stripe', '由 Stripe 安全支付')}</div>` : `<p class="pbd-note">${T('Payments are not set up on this server yet.', '这个服务器还没有开通付款。')}</p>`}
        <p class="pbd-err" id="pbdErr" role="alert"></p>
        <p class="pbd-fine">${T('Credits never expire. If a build fails, you don’t pay.', 'credits 不会过期。做不出来不扣钱。')}${short && ot ? ' ' + T(`Small changes to saved games stay free, ${ot} a day, even at 0.`, `余额为 0 时，已保存的游戏每天仍有 ${ot} 次免费小修改。`) : ''} ${T(`Credits have no cash value; see the ${legal('terms', 'Terms')} and ${legal('terms/credits', 'refunds')}.`, `credits 没有现金价值，见${legal('terms', '服务条款')}和${legal('terms/credits', '退款说明')}。`)}</p>`,
      (box, close) => {
        const pay = box.querySelector('[data-pay]');
        box.querySelector('.pbd-packs').addEventListener('click', e => {
          const p = e.target.closest('[data-pack]'); if (!p) return;
          on = +p.dataset.pack;
          box.querySelectorAll('[data-pack]').forEach((x, i) => { x.classList.toggle('on', i === on); x.setAttribute('aria-checked', i === on); });
          if (pay) pay.textContent = T(`Pay ${money(packs[on].cents, packs[on].currency)}`, `支付 ${money(packs[on].cents, packs[on].currency)}`);
        });
        pay?.addEventListener('click', async () => {
          pay.disabled = true; const label = pay.textContent; pay.textContent = b.test ? T('Adding credits…', '正在加 credits…') : T('Opening Stripe…', '正在打开 Stripe…');
          try {
            const j = await getJSON('/api/billing/checkout', { method: 'POST', body: { pack: packs[on].id, returnUrl: location.href } });
            if (j.url) { location.href = j.url; return; }
            const before = st.user.balance; await refresh();
            close(st.user); paid(j.credited || (st.user.balance - before));
          } catch (x) { box.querySelector('#pbdErr').textContent = x.message; pay.disabled = false; pay.textContent = label; }
        });
      }, { wide: true });
    }
    // credits arrived (test mode right away, Stripe once the webhook lands)
    function paid(n) {
      return dialog(`<div class="pbd-reward"><img class="pbd-coin" src="${coin(8)}" alt="" width="64" height="64">${K('CREDITS ADDED', 'credits 到账')}<h2>+${num(n)}</h2>
        <p class="pbd-p">${T(`You now have ${num(st.user?.balance)} credits.`, `你现在有 ${num(st.user?.balance)} credits。`)}</p></div>
        <button class="pbd-go" type="button" data-pbd-close data-autofocus>${T('Back to it', '继续')}</button>`, null, { noX: true });
    }

    // Before spending: how credits work, once (or every time, if the person keeps "ask before spending" on).
    const askKey = 'pb-ask-spend';
    const askOn = () => { try { return localStorage.getItem(askKey) !== '0'; } catch { return true; } };
    async function confirmSpend(n, what, last = 0, fixed = 0) {
      if (!n || !askOn()) return true;
      const c = credit(), ff = c.freeFixes || 0;
      const r = await dialog(`${K(fixed ? 'BEFORE YOU BUILD' : 'BEFORE YOUR CHANGE', fixed ? '开做之前' : '修改之前')}<h2>${T('How credits work', 'credits 怎么算')}</h2>
        ${what ? `<p class="pbd-p" data-noi18n>${esc(what)}</p>` : ''}
        <div class="pbd-price">
          <div class="${fixed ? 'on' : ''}"><i>＋</i>${T('A new game', '一款新游戏')}<b>${fixed ? T(`${num(fixed)}, fixed`, `固定 ${num(fixed)}`) : T('fixed price', '固定价格')}</b></div>
          <div class="${fixed ? '' : 'on'}"><i>✎</i>${T('A change', '一次修改')}<b>${T('what it uses', '按实际用量')}</b></div>
          <div><i>↺</i>${T('A build that fails', '生成失败')}<b class="free">${T('refunded', '退还')}</b></div>
          ${ff ? `<div><i>⚑</i>${T('Fixing an error the game hit', '修复游戏报错')}<b class="free">${T(`free, first ${ff} tries`, `前 ${ff} 次免费`)}</b></div>` : ''}
        </div>
        <p class="pbd-fine">${fixed ? T(`However much work it takes, a new game costs ${num(fixed)}.`, `不管实际用了多少，一款新游戏都是 ${num(fixed)}。`) : T('You see what a change cost right after it’s done.', '改完马上能看到这次实际花了多少。')}${!fixed && last ? ' ' + T(`Your last change here used ${num(last)}.`, `这个项目上一次修改用了 ${num(last)}。`) : ''} ${T('Balance', '余额')}: <b>${num(st.user?.balance)}</b></p>
        <label class="pbd-chk"><input type="checkbox" id="pbdNoAsk"> ${T("Don't show this again", '以后不再提示')}</label>
        <div class="pbd-acts"><button class="pbd-go" type="button" data-ok>${fixed ? T(`Build it · ${num(fixed)}`, `开做 · ${num(fixed)}`) : T('Make the change', '修改')}</button><button class="btn" type="button" data-pbd-close>${T('Cancel', '取消')}</button></div>`,
      (box, close) => box.querySelector('[data-ok]').addEventListener('click', () => {
        if (box.querySelector('#pbdNoAsk').checked) { try { localStorage.setItem(askKey, '0'); } catch {} }
        close(true);
      }));
      return !!r;
    }

    // Credit history: balance, the "ask before spending" switch, and the ledger grouped by day.
    async function ledger() {
      await st.ready;
      if (!st.user && !(await signIn(T('Sign in to see your credits', '登录后查看 credits')))) return;
      let rows = [];
      try { rows = (await getJSON('/api/me/ledger')).entries || []; } catch (e) { toast?.(e.message); return; }
      const KIND = { trial: ['★', T('Welcome credits', '新账号赠送')], topup: ['', T('Top-up', '充值')], charge: ['✎', T('Generation', '生成')], refund: ['↺', T('Refund', '退款')], adjust: ['±', T('Adjustment', '调整')] };
      const day = t => { const d = new Date(t), n = new Date(), y = new Date(n - 864e5); return d.toDateString() === n.toDateString() ? T('Today', '今天') : d.toDateString() === y.toDateString() ? T('Yesterday', '昨天') : d.toLocaleDateString(zh ? 'zh-CN' : 'en-US', { month: 'short', day: 'numeric', year: d.getFullYear() === n.getFullYear() ? undefined : 'numeric' }); };
      let last = '';
      const list = rows.map(r => {
        const [i, name] = KIND[r.kind] || ['·', r.kind], h = day(r.created), head = h !== last ? `<h4>${h}</h4>` : ''; last = h;
        const what = r.title ? `${name} · <span data-noi18n>${esc(r.title)}</span>` : name;
        return `${head}<div class="r"><i>${i || `<img src="${coin(2)}" alt="">`}</i><div><b>${what}</b><span>${new Date(r.created).toLocaleTimeString(zh ? 'zh-CN' : 'en-US', { hour: 'numeric', minute: '2-digit' })}</span></div><em class="${r.delta > 0 ? 'up' : ''}">${r.delta > 0 ? '+' : '−'}${num(Math.abs(r.delta))}</em></div>`;
      }).join('');
      return dialog(`${K('CREDITS', 'CREDITS')}
        <div class="pbd-big"><div><b>${num(st.user.balance)}</b><span>${T('credits · never expire', 'credits · 不会过期')}</span></div><button class="btn btn-sm" type="button" data-topup>${T('Top up', '充值')}</button></div>
        <div class="pbd-sw"><div>${T('Ask before spending', '花之前先问我')}<small>${T('Shows how credits work before each change', '每次修改前先说明怎么扣费')}</small></div><button type="button" class="pbd-tog${askOn() ? ' on' : ''}" role="switch" aria-checked="${askOn()}" data-ask aria-label="${T('Ask before spending', '花之前先问我')}"></button></div>
        <div class="pbd-led">${list || `<p class="pbd-p">${T('Nothing yet.', '还没有记录。')}</p>`}</div>`,
      (box, close) => {
        box.querySelector('[data-ask]').addEventListener('click', e => { const b = e.currentTarget, v = !b.classList.contains('on'); b.classList.toggle('on', v); b.setAttribute('aria-checked', v); try { localStorage.setItem(askKey, v ? '1' : '0'); } catch {} });
        box.querySelector('[data-topup]').addEventListener('click', () => { close(null); topUp(); });
      }, { wide: true });
    }

    // Display name: shown on published games and leaderboards (never the email). Live count and preview.
    async function name() {
      await st.ready;
      if (!st.user && !(await signIn())) return null;
      const cur = st.user.name || '';
      return dialog(`${K('PROFILE', '个人资料')}<h2>${T('Your name', '你的名字')}</h2><p class="pbd-p">${T('Shown on games you publish and on leaderboards. Your email is never shown.', '会显示在你发布的游戏和排行榜上。你的邮箱不会公开。')}</p>
        <form class="pbd-form" id="nmForm"><label class="pbd-l" for="nmIn">${T('Display name', '显示名')} <span class="pbd-cnt" id="nmCnt">${cur.length} / 30</span></label><input id="nmIn" maxlength="30" minlength="2" required value="${esc(cur)}" autocomplete="nickname">
          <div class="pbd-pv"><img src="brand/gamie-mark.svg?v=5" alt="" width="28" height="28"><span><b>${T('Your game', '你的游戏')}</b><br>${T('by', '作者')} <span id="nmPv" data-noi18n>${esc(cur || 'Player')}</span></span></div>
          <p class="pbd-err" id="nmErr" role="alert"></p>
          <div class="pbd-acts"><button class="pbd-go" type="submit">${T('Save', '保存')}</button><button class="btn" type="button" data-pbd-close>${T('Cancel', '取消')}</button></div></form>`,
      (box, close) => {
        const inp = box.querySelector('#nmIn');
        setTimeout(() => { inp.focus(); inp.select(); }, 50);
        inp.addEventListener('input', () => { box.querySelector('#nmCnt').textContent = `${inp.value.length} / 30`; box.querySelector('#nmPv').textContent = inp.value.trim() || 'Player'; });
        box.querySelector('#nmForm').addEventListener('submit', async e => {
          e.preventDefault(); box.querySelector('#nmErr').textContent = '';
          try { await getJSON('/api/me', { method: 'PATCH', body: { name: inp.value } }); await refresh(); toast?.(T('Name saved', '名字已保存')); close(true); }
          catch (x) { box.querySelector('#nmErr').textContent = x.message; }
        });
      });
    }

    // Personal access tokens (worker/src/tokens.ts) for the Gamie MCP's publish_game: a coding agent (Claude Code, Codex,
    // Cursor) publishes games to this account with one. A token can only publish and list games, and is shown once.
    const copyText = t => { try { navigator.clipboard.writeText(t).then(() => toast?.(T('Copied', '已复制')), () => {}); } catch {} };
    async function tokens() {
      await st.ready;
      if (!st.user && !(await signIn(T('Sign in to make an access token for your coding agent.', '登录后可以给你的编程 agent 生成访问令牌。')))) return;
      const when = t => t ? new Date(t).toLocaleDateString(zh ? 'zh-CN' : 'en-US') : T('never', '从未');
      // the live server is the MCP's default; a local or preview server has to be named
      const cfg = tk => JSON.stringify({ mcpServers: { gamie: { command: 'npx', args: ['-y', 'github:rexgu9911/playbook-mcp'], env: { GAMIE_TOKEN: tk, ...(api === 'https://api.gamie.io' ? {} : { GAMIE_CREATE_API: api }) } } } }, null, 2);
      return dialog(`${K('CODING AGENTS', '编程 AGENT')}<h2>${T('Access tokens', '访问令牌')}</h2>
        <p class="pbd-p">${T('Let your coding agent publish games to your Gamie account: the Gamie MCP has a publish_game tool. A token can only publish and list your games. It can’t spend credits or change your account, and you can revoke it anytime.', '让你的编程 agent 把游戏发布到你的 Gamie 账号：Gamie MCP 有一个 publish_game 工具。令牌只能发布和列出你的游戏，不能花 credits，也不能改账号，随时可以撤销。')}</p>
        <form class="pbd-form pbd-tk-new" id="tkNew"><label class="pbd-l" for="tkName">${T('Name', '名称')}</label><div class="pbd-row"><input id="tkName" maxlength="40" placeholder="${T('e.g. Claude Code on my laptop', '比如：笔记本上的 Claude Code')}"><button class="btn btn-accent" type="submit">${T('Make a token', '生成令牌')}</button></div></form>
        <div id="tkOnce" hidden></div>
        <div class="pbd-led" id="tkList"></div>
        <p class="pbd-err" id="tkErr" role="alert"></p>
        <p class="pbd-fine">${T('Setup and examples: ', '安装和示例：')}<a class="link" href="${location.pathname}#/mcp" target="_blank" rel="noopener">${T('Gamie MCP', 'Gamie MCP')}</a></p>`,
      box => {
        const err = m => { box.querySelector('#tkErr').textContent = m || ''; };
        const draw = async () => {
          let rows = []; try { rows = (await getJSON('/api/me/tokens')).tokens || []; } catch (e) { err(e.message); }
          box.querySelector('#tkList').innerHTML = rows.length ? rows.map(r => `<div><span><b data-noi18n>${esc(r.name)}</b><small><code data-noi18n>${esc(r.prefix)}…</code> · ${T('made', '创建于')} ${when(r.created)} · ${T('last used', '上次使用')} ${when(r.lastUsed)}</small></span><button class="link" data-revoke="${esc(r.id)}">${T('Revoke', '撤销')}</button></div>`).join('') : `<p class="muted small">${T('No tokens yet.', '还没有令牌。')}</p>`;
        };
        box.querySelector('#tkNew').addEventListener('submit', async e => {
          e.preventDefault(); err('');
          try {
            const j = await getJSON('/api/me/tokens', { method: 'POST', body: { name: box.querySelector('#tkName').value.trim() } });
            const once = box.querySelector('#tkOnce'); once.hidden = false;
            once.innerHTML = `<div class="pbd-once"><b>${T('Copy it now. It is shown only once.', '现在就复制，它只显示这一次。')}</b><div class="cmd"><code data-noi18n>${esc(j.token)}</code><button class="copy" data-cp="tok">${T('Copy', '复制')}</button></div><span>${T('Add it to your MCP client’s config (never paste it into a chat):', '把它加进 MCP 客户端的配置里（不要贴进对话）：')}</span><pre data-noi18n>${esc(cfg(j.token))}</pre><button class="link" data-cp="cfg">${T('Copy the config', '复制配置')}</button></div>`;
            once.querySelector('[data-cp="tok"]').addEventListener('click', () => copyText(j.token));
            once.querySelector('[data-cp="cfg"]').addEventListener('click', () => copyText(cfg(j.token)));
            box.querySelector('#tkName').value = ''; draw();
          } catch (x) { err(x.message); }
        });
        box.querySelector('#tkList').addEventListener('click', async e => {
          const b = e.target.closest('[data-revoke]'); if (!b) return;
          if (b.dataset.sure !== '1') { b.dataset.sure = '1'; b.textContent = T('Revoke?', '确定撤销？'); return; }
          try { await req(`/api/me/tokens/${b.dataset.revoke}`, { method: 'DELETE' }); draw(); } catch (x) { err(x.message); }
        });
        draw();
      }, { wide: true });
    }

    // Signing out leaves nothing of the account in this browser (audit 2026-12-09 L20): the studio's copies of cloud projects
    // (prompts and game code) would still be listed, and per-game saves would be uploaded as the next account's own.
    // Projects made here and never moved to an account stay.
    function forgetLocal() {
      try { Object.keys(localStorage).filter(k => k.startsWith('pb-save-')).forEach(k => localStorage.removeItem(k)); } catch {}
      return new Promise(res => {
        try {
          const r = indexedDB.open('pb-create', 1);
          r.onupgradeneeded = () => r.transaction.abort();   // the studio was never used here: nothing to forget, and no empty database is made
          r.onerror = () => res();
          r.onsuccess = () => {
            const db = r.result;
            try {
              const t = db.transaction('projects', 'readwrite'), cur = t.objectStore('projects').openCursor();
              cur.onsuccess = () => { const c = cur.result; if (!c) return; if (c.value?.cloud) c.delete(); c.continue(); };
              t.oncomplete = t.onerror = t.onabort = () => { db.close(); res(); };
            } catch { db.close(); res(); }
          };
        } catch { res(); }
      });
    }

    async function signOut() {
      try { await req('/api/auth/signout', { method: 'POST' }); } catch {}
      setToken(null); st.user = null; await forgetLocal(); emit(); toast?.(T('Signed out', '已退出'));
    }

    return {
      get user() { return st.user; }, get health() { return st.health; }, ready: st.ready, signedIn: () => !!st.user,
      req, getJSON, refresh, setBalance, signIn, topUp, confirmSpend, signOut, dialog, tokens, ledger, name, paid,
      askOn, setAsk: v => { try { localStorage.setItem(askKey, v ? '1' : '0'); } catch {} },
      on(f) { subs.add(f); return () => subs.delete(f); },
    };
  }
})();
