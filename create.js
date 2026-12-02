// Gamie Create: describe a game, get it running here, keep changing it by chatting, publish it.
// Loaded on demand by app.js for #/create/studio. Talks to the Gamie Create Worker (worker/ in the workspace).
// Accounts, credits and cloud saving come from cloud.js (host.cloud). Signed out, projects stay in this browser.
// Games run in a sandboxed iframe (scripts only, no same-origin), so a generated game can't touch this site.
(() => {
  const $ = (s, r = document) => r.querySelector(s);
  const $$ = (s, r = document) => [...r.querySelectorAll(s)];
  const slug = s => (String(s || '').toLowerCase().replace(/[^a-z0-9]+/g, '-').replace(/^-|-$/g, '') || 'my-game').slice(0, 60);
  const uid = () => 'p_' + Date.now().toString(36) + Math.random().toString(36).slice(2, 9);
  const kb = n => `${Math.max(1, Math.round(n / 1024))} KB`;

  // ---------- browser storage: IndexedDB, with an in-memory fallback (private windows) ----------
  const DB = (() => {
    let mem = new Map(), dbp = null;
    const open = () => dbp || (dbp = new Promise(res => {
      try {
        const r = indexedDB.open('pb-create', 1);
        r.onupgradeneeded = () => r.result.createObjectStore('projects', { keyPath: 'id' });
        r.onsuccess = () => res(r.result); r.onerror = () => res(null);
      } catch { res(null); }
    }));
    const tx = async (mode, fn) => { const db = await open(); if (!db) return fn(null); return new Promise((res, rej) => { const t = db.transaction('projects', mode), s = t.objectStore('projects'); const out = fn(s); t.oncomplete = () => res(out?.result ?? out); t.onerror = () => rej(t.error); }); };
    return {
      all: async () => { const db = await open(); if (!db) return [...mem.values()]; return new Promise(res => { const r = db.transaction('projects').objectStore('projects').getAll(); r.onsuccess = () => res(r.result || []); r.onerror = () => res([]); }); },
      put: p => tx('readwrite', s => s ? s.put(p) : mem.set(p.id, p)),
      del: id => tx('readwrite', s => s ? s.delete(id) : mem.delete(id)),
    };
  })();

  // ---------- the game frame: error reporting is injected, and stripped again on download ----------
  // The probe also answers the studio's checks: {__pbCmd:'probe'} returns errors, frames drawn, what is on screen and
  // an optional screenshot of the biggest canvas; {__pbCmd:'input'} presses keys and clicks like a first-time player.
  const PROBE = `<script data-pb-probe>(function(){
var errs=0,frames=0,types={},P=parent;
window.playbook=window.playbook||(function(){var n=0,w={};function g(t,v){try{P.postMessage({__pbGame:t,score:typeof v==='number'&&isFinite(v)?Math.floor(v):null},'*')}catch(e){}}
addEventListener('message',function(e){var d=e.data;if(e.source===P&&d&&d.__pbReply&&w[d.__pbReply]){w[d.__pbReply](d.data==null?null:d.data);delete w[d.__pbReply]}});
return{ready:function(){g('ready')},gameOver:function(v){g('gameOver',v)},submitScore:function(v){g('score',v)},save:function(v){try{var j=JSON.stringify(v);if(j&&j.length<=16384)P.postMessage({__pbGame:'save',data:j},'*')}catch(e){}},
load:function(){return new Promise(function(r){var id='l'+(++n);var t=setTimeout(function(){delete w[id];r(null)},1500);w[id]=function(j){clearTimeout(t);try{r(j==null?null:JSON.parse(j))}catch(e){r(null)}};try{P.postMessage({__pbGame:'load',id:id},'*')}catch(e){}})}}})();
var s=function(m){errs++;try{P.postMessage({__pbErr:String(m).slice(0,1500)},'*')}catch(e){}};
addEventListener('error',function(e){s((e.message||'Script error')+(e.lineno?' (line '+e.lineno+')':''))});
addEventListener('unhandledrejection',function(e){var r=e.reason;s('Unhandled promise rejection: '+(r&&r.message||r))});
var ce=console.error;console.error=function(){s([].slice.call(arguments).join(' '));return ce.apply(console,arguments)};
var raf=window.requestAnimationFrame;window.requestAnimationFrame=function(cb){return raf.call(window,function(t){frames++;cb(t)})};
var ael=EventTarget.prototype.addEventListener;EventTarget.prototype.addEventListener=function(t,f,o){types[t]=1;return ael.call(this,t,f,o)};
function big(){var b=null,a=0;[].forEach.call(document.querySelectorAll('canvas'),function(c){var r=c.getBoundingClientRect(),x=r.width*r.height;if(x>a){a=x;b=c}});return b}
function snap(w){var c=big();if(!c||!c.width||!c.height)return null;var o=document.createElement('canvas'),k=Math.min(1,w/c.width);o.width=Math.max(1,Math.round(c.width*k));o.height=Math.max(1,Math.round(c.height*k));try{o.getContext('2d').drawImage(c,0,0,o.width,o.height)}catch(e){return null}return o}
function look(o){if(!o)return null;try{var g=document.createElement('canvas');g.width=16;g.height=10;var x=g.getContext('2d');x.drawImage(o,0,0,16,10);var d=x.getImageData(0,0,16,10).data,sig=[],n=0,sum=0,sq=0,seen={},cols=0;
for(var i=0;i<d.length;i+=4){var v=Math.round((d[i]*3+d[i+1]*6+d[i+2])/10);sig.push(v);sum+=v;sq+=v*v;n++;var k=(d[i]>>5)+'.'+(d[i+1]>>5)+'.'+(d[i+2]>>5);if(!seen[k]){seen[k]=1;cols++}}
var m=sum/n,full=o.getContext('2d').getImageData(0,0,o.width,o.height).data,fc={},fn=0;for(var j=0;j<full.length;j+=4*97){var q=(full[j]>>4)+'.'+(full[j+1]>>4)+'.'+(full[j+2]>>4);if(!fc[q]){fc[q]=1;fn++}}
return{std:Math.sqrt(Math.max(0,sq/n-m*m)),cols:cols,detail:fn,sig:sig}}catch(e){return{tainted:true}}}
function key(t,c,k,n){var e=new KeyboardEvent(t,{bubbles:true,cancelable:true,code:c,key:k});try{Object.defineProperty(e,'keyCode',{get:function(){return n}});Object.defineProperty(e,'which',{get:function(){return n}})}catch(x){}(document.activeElement||document.body).dispatchEvent(e)}
function tap(el,x,y){['pointerdown','mousedown','touchstart','pointerup','mouseup','touchend','click'].forEach(function(t){var e;try{e=t.indexOf('touch')===0?new TouchEvent(t,{bubbles:true,cancelable:true,touches:t==='touchstart'?[new Touch({identifier:1,target:el,clientX:x,clientY:y})]:[],changedTouches:[new Touch({identifier:1,target:el,clientX:x,clientY:y})]}):t.indexOf('pointer')===0?new PointerEvent(t,{bubbles:true,cancelable:true,clientX:x,clientY:y,pointerId:1,isPrimary:true,pointerType:'mouse'}):new MouseEvent(t,{bubbles:true,cancelable:true,clientX:x,clientY:y})}catch(err){return}el.dispatchEvent(e)})}
addEventListener('message',function(ev){var d=ev.data;if(!d||ev.source!==P||!d.__pbCmd)return;
if(d.__pbCmd==='input'){try{window.focus()}catch(x){}
var b=[].filter.call(document.querySelectorAll('button,[role=button]'),function(x){return /start|play|begin|go|开始|游戏/i.test(x.textContent||'')&&x.offsetParent})[0];if(b)b.click();
var c=big()||document.body,r=c.getBoundingClientRect();tap(c,r.left+r.width/2,r.top+r.height/2);
[['Space',' ',32],['Enter','Enter',13],['ArrowUp','ArrowUp',38],['KeyW','w',87]].forEach(function(k){key('keydown',k[0],k[1],k[2]);key('keyup',k[0],k[1],k[2])});
key('keydown','ArrowRight','ArrowRight',39);key('keydown','KeyD','d',68);setTimeout(function(){key('keyup','ArrowRight','ArrowRight',39);key('keyup','KeyD','d',68);key('keydown','ArrowLeft','ArrowLeft',37);setTimeout(function(){key('keyup','ArrowLeft','ArrowLeft',37)},300)},400);return}
if(d.__pbCmd==='clip'){var cv=big(),co={__pbProbe:d.id};try{var ty=window.MediaRecorder&&cv&&cv.captureStream?['video/webm;codecs=vp9','video/webm;codecs=vp8','video/webm','video/mp4'].filter(function(t){return MediaRecorder.isTypeSupported(t)})[0]:null;if(!ty)throw 0;
var ms=cv.captureStream(24),rec=new MediaRecorder(ms,{mimeType:ty,videoBitsPerSecond:d.bps||900000}),ch=[];rec.ondataavailable=function(e){if(e.data&&e.data.size)ch.push(e.data)};
rec.onstop=function(){ms.getTracks().forEach(function(t){t.stop()});co.clip=new Blob(ch,{type:ty.split(';')[0]});P.postMessage(co,'*')};rec.start(250);setTimeout(function(){try{rec.stop()}catch(x){P.postMessage(co,'*')}},d.ms||3000)}catch(x){P.postMessage(co,'*')}return}
if(d.__pbCmd==='probe'){raf.call(window,function(){var o=snap(d.w||640),out={__pbProbe:d.id,errs:errs,frames:frames,types:Object.keys(types),canvas:!!big(),text:((document.body&&document.body.innerText)||'').trim().length,nodes:document.body?document.body.getElementsByTagName('*').length:0,look:look(o)};
if(d.shot&&o){try{out.shot=o.toDataURL('image/jpeg',0.82)}catch(x){}}P.postMessage(out,'*')})}});
})();<\/script>`;
  // The project's assets, added to the page when it runs (preview, test, download); the server does the same when publishing.
  // Same block as worker/src/assets.ts, so a published game can be turned back into a project with assets.
  // The block (up to ~5 MB of JSON) is rebuilt only when the asset list changes, not on every redraw.
  let aBlock = { key: '', block: '' };
  const HEAD = /<head(\s[^>]*)?>/i;
  const withAssets = (html, p) => {
    const list = (p?.assets || []).filter(a => a.data);
    html = html.replace(/<script id="pb-assets">window\.PB_ASSETS=[\s\S]*?;<\/script>/, '');
    if (!list.length) return html;
    const key = list.map(a => `${a.name}:${a.data.length}:${a.data.slice(-16)}`).join('|');
    if (aBlock.key !== key) aBlock = { key, block: `<script id="pb-assets">window.PB_ASSETS=${JSON.stringify(Object.fromEntries(list.map(a => [a.name, a.data])))};<\/script>` };
    return HEAD.test(html) ? html.replace(HEAD, m => m + aBlock.block) : aBlock.block + html;
  };
  // On a local preview the Gamie kit comes from the dev server with CORS (tools/kit-serve.py); live games use the default address.
  const KIT_DEV = /^(127\.0\.0\.1|localhost)$/.test(location.hostname) ? `<script>window.GAMIE_KIT='http://127.0.0.1:4393/kit/'<\/script>` : '';
  const withProbe = html => HEAD.test(html) ? html.replace(HEAD, m => m + KIT_DEV + PROBE) : KIT_DEV + PROBE + html;

  const IMG_RE = /^data:image\/(jpeg|png|webp);base64,[A-Za-z0-9+/=]+$/;
  const STARTERS = [
    ['A neon snake game where the snake leaves a glowing trail', '一条会留下发光轨迹的霓虹贪吃蛇'],
    ['A cozy 3D marble maze you tilt with the arrow keys', '用方向键倾斜的治愈 3D 弹珠迷宫'],
    ['A one-button rhythm runner with procedural music', '配程序生成音乐的单键节奏跑酷'],
    ['A top-down space shooter with waves and a boss', '有一波波敌人和 Boss 的俯视角太空射击'],
  ];

  // change ideas offered after the first game (they only fill the chat box)
  const TRY = [['Make it a bit harder', '难一点'], ['Add sound effects', '加上音效'], ['Try a different colour palette', '换一套配色']];

  // line icons (24px grid, stroked)
  const ICONS = {
    bell: '<path d="M6 8a6 6 0 0 1 12 0c0 7 3 9 3 9H3s3-2 3-9"/><path d="M10.3 21a1.94 1.94 0 0 0 3.4 0"/>',
    undo: '<path d="M9 14 4 9l5-5"/><path d="M4 9h10.5a5.5 5.5 0 0 1 0 11H11"/>',
    tune: '<path d="M4 21v-7M4 10V3M12 21v-9M12 8V3M20 21v-5M20 12V3M1 14h6M9 8h6M17 16h6"/>',
    restart: '<path d="M3 12a9 9 0 1 0 3-6.7L3 8"/><path d="M3 3v5h5"/>',
    code: '<path d="m16 18 6-6-6-6M8 6l-6 6 6 6"/>',
    full: '<path d="M8 3H5a2 2 0 0 0-2 2v3M21 8V5a2 2 0 0 0-2-2h-3M16 21h3a2 2 0 0 0 2-2v-3M3 16v3a2 2 0 0 0 2 2h3"/>',
    download: '<path d="M21 15v4a2 2 0 0 1-2 2H5a2 2 0 0 1-2-2v-4M7 10l5 5 5-5M12 15V3"/>',
    phone: '<rect x="7" y="2.5" width="10" height="19" rx="2.5"/><path d="M11 18.5h2"/>',
    computer: '<rect x="3.5" y="4" width="17" height="11.5" rx="1.5"/><path d="M1.5 19.5h21"/>',
    both: '<rect x="2" y="5" width="13" height="9" rx="1.2"/><path d="M1 17.5h12"/><rect x="16" y="8" width="6.5" height="12" rx="1.6"/>',
    portrait: '<rect x="7" y="3" width="10" height="18" rx="2.2"/>',
    landscape: '<rect x="3" y="7" width="18" height="10" rx="2.2"/>',
    arcade: '<path d="M8 21h8M12 17v4M7 4h10v5a5 5 0 0 1-10 0z"/><path d="M17 5.5h3V7a3 3 0 0 1-3 3M7 5.5H4V7a3 3 0 0 0 3 3"/>',
    levels: '<path d="M3 20h5v-5h5v-5h5V5h3"/>',
    spark: '<path d="M12 3.5 13.7 9 19 10.5l-5.3 1.6L12 17.5l-1.7-5.4L5 10.5 10.3 9z"/><path d="M19 17.5v3M17.5 19h3"/>',
    plus: '<path d="M12 5v14M5 12h14"/>',
    chev: '<path d="m6 9 6 6 6-6"/>',
    send: '<path d="M5 12h14M13 6l6 6-6 6"/>',
    image: '<rect x="3" y="4" width="18" height="16" rx="2.5"/><circle cx="9" cy="10" r="1.8"/><path d="m21 16-5-5-9 9"/>',
    x: '<path d="M6 6l12 12M18 6 6 18"/>',
    assets: '<path d="m12 3 9 4.5-9 4.5-9-4.5z"/><path d="m3 12 9 4.5 9-4.5M3 16.5 12 21l9-4.5"/>',
    play: '<path d="M8 5.5v13l11-6.5z"/>',
    upload: '<path d="M21 15v4a2 2 0 0 1-2 2H5a2 2 0 0 1-2-2v-4M17 8l-5-5-5 5M12 3v12"/>',
  };
  const icon = k => `<svg class="ico" viewBox="0 0 24 24" aria-hidden="true">${ICONS[k] || ''}</svg>`;

  function mount(root, host) {
    const { esc } = host, cloud = host.cloud, T = (en, cn) => (host.zh ? cn : en);
    const st = { models: [], real: false, model: 'mock', project: null, cur: -1, busy: null, err: '', view: 'game', list: [], credit: { usd: 0.01, markup: 2, freeFixes: 2, mock: 0 }, fixStreak: 0, tune: false, sync: Promise.resolve(), syncErr: '' };
    const tool = (act, ic, label, extra = '') => `<button class="cr-tb" data-act="${act}" aria-label="${label}" data-tip="${label}" ${extra}>${icon(ic)}</button>`;
    root.innerHTML = `
      <div class="cr-app" data-view="chat">
        <header class="cr-head">
          <div class="cr-head-l">
            <button class="cr-proj" id="crProjBtn" aria-expanded="false" aria-haspopup="true"><span class="cr-proj-k">${T('Project', '项目')}</span><span class="cr-proj-t" id="crTitle" data-noi18n>${T('New game', '新游戏')}</span>${icon('chev')}</button>
            <button class="cr-tb cr-new" data-act="new" aria-label="${T('New game', '新游戏')}" data-tip="${T('New game', '新游戏')}">${icon('plus')}</button>
            <span class="cr-sync" id="crSync"></span>
            <div class="cr-projects" id="crProjects" hidden></div>
          </div>
          <div class="cr-head-r"><div class="cr-acct" id="crAcct"></div><button class="btn btn-sm btn-accent cr-pub" data-act="publish" id="crPub">${T('Publish', '发布')}</button></div>
        </header>
        <aside class="cr-side">
          <div class="cr-msgs" id="crMsgs" aria-live="polite"></div>
          <form class="cr-compose" id="crForm">
            <div class="cr-box">
              <div class="cr-att" id="crAtt" hidden></div>
              <textarea id="crIn" rows="2" maxlength="4000" placeholder="${T('Ask for a change: “make it harder”, “add a boss”…', '说说要改什么：“难一点”“加一个 Boss”……')}" aria-label="${T('Describe what to change', '描述要怎么改')}"></textarea>
              <div class="cr-row">
                <button type="button" class="cr-tb cr-attach" data-attach="chat" aria-label="${T('Attach a reference image', '附上参考图')}" data-tip="${T('Attach a reference image', '附上参考图')}">${icon('image')}</button>
                <label class="cr-model" title="${T('Model', '模型')}">${icon('spark')}<select id="crModel" aria-label="${T('Model', '模型')}"></select>${icon('chev')}</label>
                <span class="cr-mode" id="crMode"></span>
                <button class="btn btn-accent cr-send" type="submit" id="crSend">${T('Make it', '生成')}</button>
              </div>
            </div>
          </form>
        </aside>
        <section class="cr-stage">
          <div class="cr-bar">
            <div class="cr-vers" id="crVer" aria-label="${T('Versions', '版本')}"></div>
            <div class="cr-tools">
              ${tool('undo', 'undo', T('Undo this turn (free)', '撤销本轮（免费）'))}
              ${tool('assets', 'assets', T('Assets: your images and sounds', '素材：你的图片和音效'))}
              ${tool('tune', 'tune', T('Tune values (free)', '调参（免费）'), 'aria-pressed="false"')}
              ${tool('restart', 'restart', T('Restart the game', '重新开始'))}
              ${tool('code', 'code', T('Show the code', '查看代码'), 'aria-pressed="false"')}
              ${tool('full', 'full', T('Full screen', '全屏'))}
              ${tool('download', 'download', T('Download HTML', '下载 HTML'))}
            </div>
          </div>
          <div class="cr-err" id="crErr" hidden><span id="crErrText" data-noi18n></span><button class="btn btn-sm btn-accent" data-act="fix" id="crFixBtn">Ask AI to fix</button><button class="cr-x" data-act="dismiss" aria-label="${T('Dismiss', '关闭')}">×</button></div>
          <div class="cr-tune" id="crTune" hidden></div>
          <input type="file" id="crFile" accept="image/png,image/jpeg,image/webp,image/gif,image/*" hidden>
          <input type="file" id="crAssetFile" accept="image/png,image/jpeg,image/webp,image/gif,audio/mpeg,audio/ogg,audio/wav,audio/mp4,audio/x-m4a,.mp3,.ogg,.wav,.m4a" multiple hidden>
          <div class="cr-frame" id="crFrame"></div>
          <div class="cr-build" id="crBuild" hidden></div>
          <div class="cr-wiz" id="crWiz" hidden></div>
          <pre class="cr-code" id="crCode" hidden data-noi18n></pre>
        </section>
        <nav class="cr-tabs" aria-label="${T('Studio views', '工作室视图')}"><button data-tab="chat" class="on">${T('Chat', '对话')}</button><button data-tab="game">${T('Game', '游戏')}</button></nav>
      </div>`;
    const msgs = $('#crMsgs', root), input = $('#crIn', root), frameBox = $('#crFrame', root), app = $('.cr-app', root), wizBox = $('#crWiz', root);

    // ---------- account (top right) ----------
    const drawAcct = () => {
      const box = $('#crAcct', root), u = cloud?.user;
      if (!cloud) { box.hidden = true; return; }
      box.innerHTML = u
        ? `<button class="cr-bal" data-act="topup" title="${T('Your credits. Click to top up.', '你的 credits，点击充值')}"><b>${u.balance}</b><span>credits</span><i>+</i></button><details class="cr-menu"><summary aria-label="${T('Account', '账号')}"><span class="cr-ava" data-noi18n>${esc((u.name || '?').slice(0, 1).toUpperCase())}</span></summary><div><b class="cr-who" data-noi18n>${esc(u.name)}</b><button class="link" data-act="ledger">${T('Credit history', 'credits 记录')}</button><button class="link" data-act="name">${T('Display name', '显示名')}</button>${u.admin ? `<a class="link" href="#/create/admin">${T('Moderation', '审核')}</a>` : ''}<button class="link" data-act="signout">${T('Sign out', '退出登录')}</button></div></details>`
        : `<button class="btn btn-sm" data-act="signin">${T('Sign in', '登录')}</button>`;
      const sy = $('#crSync', root);
      sy.innerHTML = st.syncErr ? `<span class="bad" title="${esc(st.syncErr)}">${T('Not saved', '未保存')}</span>` : st.project?.versions.length ? `<span>${u && st.project.cloud ? T('Saved to your account', '已存进账号') : T('Saved in this browser', '已存在这个浏览器')}</span>` : '';
    };
    cloud?.on(() => { drawAcct(); drawPrice(); drawPub(); });

    // ---------- rendering ----------
    const ver = () => st.project?.versions[st.cur];
    const isWiz = () => { const p = st.project; return !p || (!p.messages.length && !p.versions.length); };
    const INTRO = () => `<div class="cr-intro">
        <span class="tag"><span class="dot"></span>${T('AI game studio', 'AI 游戏工作室')}</span>
        <h2>${T('Describe it. Play it. Keep changing it.', '描述它，玩它，接着改。')}</h2>
        <ol class="cr-how">
          <li><b>${T('Plan', '规划')}</b><span>${T('Answer three questions and pick a look. No code yet.', '回答三个问题、选一种画风，还不写代码。')}</span></li>
          <li><b>${T('Build', '生成')}</b><span>${T('The AI writes the whole game. It runs right here.', 'AI 写出完整的游戏，直接在这里运行。')}</span></li>
          <li><b>${T('Change', '修改')}</b><span>${T('Ask for changes in chat, or drag the Tune sliders for free.', '在对话里提修改，或者免费拖动调参滑块。')}</span></li>
          <li><b>${T('Publish', '发布')}</b><span>${T('An automatic test plays it first. Then you get a link.', '先自动试玩一遍，通过后拿到分享链接。')}</span></li>
        </ol>
      </div>`;
    const drawMsgs = () => {
      const p = st.project, wiz = isWiz();
      app.classList.toggle('wiz', wiz);
      wizBox.hidden = !wiz;
      if (wiz) {
        msgs.innerHTML = INTRO();
        wizBox.innerHTML = `<div class="cr-wz">${wizardHTML()}</div>`;
        host.apply?.(wizBox);
      } else {
        wizBox.innerHTML = '';
        msgs.innerHTML = (p.plan ? `<details class="cr-plan"><summary>${T('Game plan', '游戏计划')}</summary><pre data-noi18n>${esc(p.plan)}</pre></details>` : '') + p.messages.map(m => m.role === 'user'
          ? `<div class="cr-msg me" data-noi18n>${IMG_RE.test(m.img || '') ? `<img class="cr-msg-img" src="${m.img}" alt="${T('Reference image', '参考图')}">` : ''}${esc(m.text)}</div>`
          : m.role === 'tip' ? `<div class="cr-tip"><b>${T('Your first game is ready', '第一款游戏做好了')}</b><p>${T('Play it first. Then ask for a change, or publish it and send the link to a friend.', '先玩一下。然后可以让 AI 改一改，或者发布后把链接发给朋友。')}</p><div class="cr-tip-acts">${TRY.map(([en, cn]) => `<button class="chip" data-try="${esc(T(en, cn))}" data-noi18n>${esc(T(en, cn))}</button>`).join('')}<button class="btn btn-sm" data-act="publish">${T('Publish and share', '发布并分享')}</button></div>${m.rated
            ? `<p class="cr-rate-done">${T('Thanks. That helps us make better games.', '谢谢！这能帮我们把游戏做得更好。')}</p>`
            : `<div class="cr-rate"><span>${T('How close is it to what you asked for?', '和你想要的有多接近？')}</span><div class="cr-rate-bs">${[1, 2, 3, 4, 5].map(n => `<button class="cr-rate-b" data-rate="${n}" aria-label="${n} / 5">${n}</button>`).join('')}</div><small>${T('1 = not at all · 5 = exactly', '1 = 完全不像 · 5 = 正是我要的')}</small></div>`}</div>`
          : m.role === 'error' ? `<div class="cr-msg bad"><span>${esc(m.text)}</span>${m.retry && m === p.messages[p.messages.length - 1] && !st.busy ? `<button class="link" data-act="retry">${T('Try again', '重试')}</button>` : ''}${m.pending && m === p.messages[p.messages.length - 1] && !st.busy ? `<button class="link" data-act="resume">${T('Check again', '再看一下')}</button>` : ''}${m.resume && m === p.messages[p.messages.length - 1] && !st.busy ? `<button class="link" data-act="topup-resume">${T('Top up and continue', '充值后继续')}</button>` : ''}${m.topup ? `<button class="link" data-act="topup">${T('Get credits', '购买 credits')}</button>` : ''}${m.signin ? `<button class="link" data-act="signin">${T('Sign in', '登录')}</button>` : ''}</div>`
          : `<div class="cr-msg ai"><div class="cr-v"><button class="cr-vtag ${m.v === st.cur ? 'on' : ''}" data-goto="${+m.v || 0}" title="${m.v === st.cur ? T('Playing this version', '正在玩这个版本') : T('Open this version', '打开这个版本')}">v${m.v + 1}</button>${m.overtime ? `<span class="cr-cost">${T(`Free small change · ${m.left} left today`, `免费小修改 · 今天还剩 ${m.left} 次`)}</span>` : m.free ? `<span class="cr-cost">${T('Free fix', '免费修复')}</span>` : m.credits ? `<span class="cr-cost">${m.credits} credits</span>` : `<span class="cr-cost">${T('0 credits', '0 credits')}</span>`}${m.fixed ? `<span class="cr-cost">${T('fixed price', '固定价')}</span>` : ''}${m.mode === 'edit' ? `<span class="cr-cost">${T('small edit', '增量修改')}</span>` : ''}</div><p data-noi18n>${esc(m.text || 'Done.')}</p></div>`).join('');
      }
      if (st.busy) msgs.insertAdjacentHTML('beforeend', `<div class="cr-msg ai busy"><span class="cr-spin" aria-hidden="true"></span><span id="crStatus">${esc(st.busy.status)}</span><span class="cr-size" id="crSize"></span><button class="link" data-act="stop">${T('Stop', '停止')}</button></div>`);
      host.apply?.(msgs);
      msgs.scrollTop = msgs.scrollHeight;
      drawBuild();
    };
    // the build card over the stage while the model works: steps, knowledge in use, how much code is written
    // A new game: read → set up the scene (page, canvas, look) → write the gameplay (the server says when the game's <script>
    // starts: a "part" event) → start the game (the card stays on this step until the game has loaded). A change: three steps.
    const STEPS = (isNew = !ver()) => isNew
      ? [T('Read the request', '读懂需求'), T('Set up the scene', '搭场景'), T('Write the gameplay', '写玩法'), T('Start the game', '启动游戏')]
      : [T('Read the request', '读懂需求'), T('Change the code', '修改代码'), T('Start the game', '启动游戏')];
    const stageOf = msg => /writ|chang|rewrit|写|改/i.test(msg || '') ? 1 : 0;
    // the play buddy (Gamie's mascot) acts out the build: looks around while reading, hops while writing, blinks when ready
    const BUDDY_EYES = [[39, 34], [44, 34, 1], [39, 39], [44, 39], [39, 44], [44, 44], [55, 34], [60, 34, 1], [55, 39], [60, 39], [55, 44], [60, 44]]
      .map(([x, y, w]) => `<rect x="${x}" y="${y}" width="5" height="5" fill="${w ? '#FFFFFF' : '#141010'}"/>`).join('');
    const BUDDY_SAY = () => [T('Thinking', '思考中'), T('Building', '搭建中'), T('Almost ready', '马上就好')];
    const buddy = at => `<div class="cr-buddy s${Math.min(at, 2)}" aria-hidden="true">
        <svg viewBox="0 0 100 100"><g transform="translate(-3.5 0)">
          <rect class="bd-shoe" x="22" y="81.5" width="23" height="13.5" rx="6.75" fill="#FF5A1F"/><rect class="bd-shoe r" x="49.5" y="81.5" width="23" height="13.5" rx="6.75" fill="#FF5A1F"/>
          <g class="bd-body"><g transform="translate(4 -3) scale(.9)"><path d="M27 18 Q61 22 84 50 Q61 78 27 82 Q22.5 50 27 18 Z" fill="#FF5A1F" stroke="#FF5A1F" stroke-width="20" stroke-linejoin="round"/>
          <g class="bd-eyes" shape-rendering="crispEdges">${BUDDY_EYES}</g></g></g></g></svg>
        <span class="bd-bits"><i>&lt;/&gt;</i><i>{ }</i><i>( )</i></span>
        <span class="bd-say">${BUDDY_SAY()[Math.min(at, 2)]}</span>
      </div>`;
    // the mascot's three moods: thinking while reading, building while writing, "almost ready" only on the last step
    const buddyAt = at => at >= STEPS().length - 1 ? 2 : at >= 1 ? 1 : 0;
    const drawBuild = () => {
      const box = $('#crBuild', root), b = st.busy;
      box.hidden = !b;
      if (!b) { box.innerHTML = ''; return; }
      box.classList.toggle('edit', !!ver()); box.classList.remove('launch');
      const at = b.stage || 0;
      box.innerHTML = (ver() ? '' : buddy(buddyAt(at))) + `<div class="cr-build-card" role="status">
          <div class="cr-build-h"><span class="cr-spin" aria-hidden="true"></span><b id="crStatus2">${esc(b.status)}</b><button class="cr-notify ${notifyOn() ? 'on' : ''}" data-act="notify" aria-pressed="${notifyOn()}" title="${T('Flash this tab and play a sound when it is done, if you are in another tab', '如果你在别的标签页，做好后让标签闪烁并响一声')}">${icon('bell')}<span>${T('Tell me when done', '做好了提醒我')}</span></button><button class="link" data-act="stop">${T('Stop', '停止')}</button></div>
          <ol class="cr-steps">${STEPS().map((s, i) => `<li class="${i < at ? 'done' : i === at ? 'now' : ''}"><i></i><span>${s}</span></li>`).join('')}</ol>
          ${ver() ? '' : `<a class="cr-wait-play" href="#/play" target="_blank" rel="noopener">${T('Play other games while you wait', '等的时候，先去玩玩别人的游戏')} ↗</a>`}
          <div class="cr-meter"><span><span id="crSize2">${b.chars ? kb(b.chars) : '0 KB'}</span> ${T('of code written', '代码已写出')}</span>${b.know?.length ? `<span class="cr-know" title="${T('Game-making knowledge the AI is using for this game', 'AI 为这款游戏用到的游戏制作知识')}">${T('Using', '使用')} ${b.know.map(k => `<em data-noi18n>${esc(k)}</em>`).join('')}</span>` : ''}</div>
        </div>`;
    };
    // After a run: keep the card on its last step ("Start the game") until the game has loaded in the frame (at most 5 s).
    const showLaunch = isNew => {
      const box = $('#crBuild', root), f = $('iframe', frameBox); if (!box || !f) return;
      const steps = STEPS(isNew), last = steps.length - 1;
      box.hidden = false; box.classList.add('edit', 'launch');
      box.innerHTML = `<div class="cr-build-card" role="status"><div class="cr-build-h"><span class="cr-spin" aria-hidden="true"></span><b>${T('Starting the game', '正在启动游戏')}</b></div>
        <ol class="cr-steps">${steps.map((s, i) => `<li class="${i < last ? 'done' : 'now'}"><i></i><span>${s}</span></li>`).join('')}</ol></div>`;
      const hide = () => { if (!st.busy) { box.hidden = true; box.innerHTML = ''; box.classList.remove('launch'); } };
      f.addEventListener('load', () => setTimeout(hide, 450), { once: true });
      setTimeout(hide, 5000);
    };

    // "Tell me when done": if the person is in another tab when a run ends, flash the tab title, play a short chime and,
    // if they allowed it, show a system notification. The choice is remembered in this browser.
    const NOTIFY_KEY = 'pb-notify';
    const notifyOn = () => { try { return localStorage.getItem(NOTIFY_KEY) === '1'; } catch { return false; } };
    let audio = null, flash = null;
    const chime = () => {
      try {
        audio = audio || new (window.AudioContext || window.webkitAudioContext)(); audio.resume?.();
        [660, 880].forEach((hz, i) => { const o = audio.createOscillator(), g = audio.createGain(), t = audio.currentTime + i * 0.14;
          o.type = 'sine'; o.frequency.value = hz; g.gain.setValueAtTime(0.0001, t); g.gain.exponentialRampToValueAtTime(0.08, t + 0.02); g.gain.exponentialRampToValueAtTime(0.0001, t + 0.22);
          o.connect(g).connect(audio.destination); o.start(t); o.stop(t + 0.25); });
      } catch {}
    };
    const stopFlash = () => { if (flash) { clearInterval(flash.timer); document.title = flash.title; flash = null; } };
    const notifyDone = (title, body) => {
      if (!notifyOn() || (!document.hidden && document.hasFocus())) return;
      chime();
      stopFlash(); flash = { title: document.title, timer: 0 }; let on = false;
      flash.timer = setInterval(() => { on = !on; document.title = on ? `● ${title}` : flash.title; }, 1000);
      try { if ('Notification' in window && Notification.permission === 'granted') { const n = new Notification(title, { body: String(body).slice(0, 120), tag: 'gamie-generate' }); n.onclick = () => { window.focus(); n.close(); }; } } catch {}
    };
    document.addEventListener('visibilitychange', () => { if (!document.hidden) stopFlash(); });
    addEventListener('focus', stopFlash);
    const toggleNotify = async btn => {
      const on = !notifyOn();
      try { localStorage.setItem(NOTIFY_KEY, on ? '1' : '0'); } catch {}
      btn.classList.toggle('on', on); btn.setAttribute('aria-pressed', on);
      if (on) {
        try { audio = audio || new (window.AudioContext || window.webkitAudioContext)(); } catch {}   // created on the click, so it may play later
        if ('Notification' in window && Notification.permission === 'default') { try { await Notification.requestPermission(); } catch {} }
        host.toast(T('We will flash this tab and play a sound when it is done.', '做好后会让这个标签页闪烁并响一声。'));
      }
    };

    const updBuild = () => {
      const b = st.busy; if (!b) return;
      const s2 = $('#crStatus2', root); if (s2) s2.textContent = b.status;
      const z2 = $('#crSize2', root); if (z2) z2.textContent = kb(b.chars || 1);
      $$('.cr-steps li', root).forEach((li, i) => { li.className = i < (b.stage || 0) ? 'done' : i === (b.stage || 0) ? 'now' : ''; });
      const bd = $('.cr-buddy', root), at = buddyAt(b.stage || 0);
      if (bd && !bd.classList.contains(`s${at}`)) { bd.className = `cr-buddy s${at}`; const say = $('.bd-say', bd); if (say) say.textContent = BUDDY_SAY()[at]; }
    };
    const drawVersions = () => {
      const vs = st.project?.versions || [], box = $('#crVer', root);
      box.innerHTML = vs.length
        ? `<span class="cr-vers-k">${T('Versions', '版本')}</span>` + vs.map((v, i) => `<button class="cr-vchip ${i === st.cur ? 'on' : ''} ${v.model === 'tune' ? 'tuned' : ''}" data-goto="${i}" title="${esc((v.prompt || '').slice(0, 80))}" aria-pressed="${i === st.cur}">v${i + 1}</button>`).join('')
        : `<span class="cr-vers-k">${T('No versions yet', '还没有版本')}</span>`;
      const on = $('.cr-vchip.on', box); if (on) box.scrollLeft = on.offsetLeft - box.clientWidth / 2;
      $$('.cr-tools .cr-tb', root).forEach(b => { b.disabled = !vs.length; });
      drawPub();
    };
    const drawPub = () => { const b = $('#crPub', root); if (!b) return; b.hidden = !cloud; b.disabled = !ver(); b.textContent = st.project?.gameStatus === 'hidden' ? T('Taken down', '已下架') : st.project?.gameId ? T('Published', '已发布') : T('Publish', '发布'); };
    const device = () => { const s = st.project?.setup || ''; return /Platform: Phone(;|$)/.test(s) ? (/Landscape/.test(s) ? 'landscape' : 'portrait') : 'full'; };
    const EMPTY = () => `<div class="cr-empty" id="crEmpty"><b>${T('Your game shows up here', '你的游戏会出现在这里')}</b><span>${T('Describe a change in the chat, or start a new game.', '在对话里描述修改，或者开始一个新游戏。')}</span></div>`;
    const drawFrame = () => {
      const v = ver(); hideErr();
      $('#crEmpty', root)?.remove();
      $('iframe', frameBox)?.remove();
      frameBox.dataset.device = device();
      if (!v) { frameBox.innerHTML = isWiz() ? '' : EMPTY(); host.apply?.(frameBox); return; }
      const f = document.createElement('iframe');
      f.setAttribute('sandbox', 'allow-scripts allow-pointer-lock');
      f.setAttribute('allow', 'autoplay; gamepad; accelerometer');
      f.title = st.project.title || 'Game';
      f.srcdoc = withProbe(withAssets(v.html, st.project));
      frameBox.append(f);
      $('#crCode', root).textContent = v.html;
      setTimeout(() => { try { f.focus(); } catch {} }, 300);
    };
    // a rough estimate from list prices, used only to warn early when the balance is clearly too low. It is never shown
    // as a price: what a change really costs can't be known in advance (the bill comes after, from real usage).
    // (new game ≈ 18k output tokens; an edit ≈ 2.5k output plus reading the file)
    // "Auto" (the default when real models are on): Opus 5.5 plans and writes new games, Sonnet 5.5 (half the price) makes changes and fixes.
    const AUTO = { plan: 'claude-opus-5-5', new: 'claude-opus-5-5', edit: 'claude-sonnet-5-5' };
    const hasAuto = () => st.real && Object.values(AUTO).every(id => st.models.some(m => m.id === id));
    const pick = (kind = 'auto') => {
      if (st.model !== 'auto') return st.model;
      const k = kind === 'plan' ? 'plan' : (kind === 'fix' || kind === 'edit' || (kind === 'auto' && ver())) ? 'edit' : 'new';
      return AUTO[k];
    };
    const curModel = kind => st.models.find(x => x.id === pick(kind));
    // A new game on some models costs a fixed price (server: models.ts NEW_GAME_PRICE). That one is a real price, so it is shown.
    const fixedPrice = (kind = 'auto') => (kind === 'new' || (kind === 'auto' && !ver())) ? (st.credit.newGame?.[pick('new')] || 0) : 0;
    const freePlan = () => !!st.credit.newGame?.[pick('plan')] && pick('plan') !== 'mock';
    const fixedTag = (kind = 'auto') => { const n = fixedPrice(kind); return n ? ` · ${n} credits` : ''; };
    const estimate = (kind = 'auto') => {
      const m = curModel(kind); if (!m) return 0;
      if (st.credit.newGame?.[m.id] && kind === 'plan') return 0;   // planning is free before a fixed-price game
      const fixed = fixedPrice(kind); if (fixed) return fixed;
      if (!m.price?.output) return m.id === 'mock' && cloud?.user ? (kind === 'plan' ? Math.ceil(st.credit.mock / 4) : st.credit.mock) : 0;
      const img = (kind === 'plan' || kind === 'new' || (kind === 'auto' && !ver()) ? st.wiz?.ref : kind === 'auto' ? st.attach : null) ? 1600 : 0;   // an image is about 1,600 input tokens
      if (kind === 'plan') return Math.ceil((((800 + img) * m.price.input + 1500 * m.price.output) / 1e6) * st.credit.markup / st.credit.usd);
      const v = ver(), edit = kind === 'fix' || (kind === 'auto' && v);
      const tin = (edit ? (v?.html.length || 0) / 3.5 + 3500 : 3500) + img, tout = edit ? 2500 : 18000;
      const usd = (tin * m.price.input + tout * m.price.output) / 1e6;
      return Math.ceil(usd * st.credit.markup / st.credit.usd);
    };
    // Out of credits: a change to the game is one of the day's free small changes (server: index.ts OVERTIME_EDITS_DAY),
    // made with the cheaper fix model. Only when the balance can't cover the change and some are left today.
    const overtimeNext = () => { const m = curModel(), u = cloud?.user; return !!(ver() && m && m.id !== 'mock' && u && (u.overtimeLeft || 0) > 0 && u.balance < estimate('auto')); };
    const drawPrice = () => {
      const v = ver(), b = $('#crSend', root);
      const ot = v && overtimeNext() ? cloud.user.overtimeLeft : 0;
      b.textContent = v ? (ot ? T(`Free change · ${ot} left`, `免费修改 · 剩 ${ot} 次`) : T('Change it', '修改')) : T('Make it', '生成') + fixedTag();
      b.title = ot ? T(`You're out of credits. Small changes stay free ${st.credit.overtimeDay} times a day, made with a faster model. ${ot} left today.`, `credits 用完了。每天有 ${st.credit.overtimeDay} 次免费小修改，用更快的模型来做。今天还剩 ${ot} 次。`) : '';
      const fb = $('#crFixBtn', root); if (fb) fb.textContent = st.fixStreak < st.credit.freeFixes ? T('Ask AI to fix (free)', '让 AI 修复（免费）') : T('Ask AI to fix', '让 AI 修复');
    };
    const drawTitle = () => { $('#crTitle', root).textContent = st.project?.title || T('New game', '新游戏'); };
    const drawAll = () => { drawTitle(); drawAcct(); drawMsgs(); drawVersions(); drawFrame(); drawPrice(); drawTune(); drawAssetBtn(); };
    const assetLabel = () => { const n = st.project?.assets?.length || 0; return n ? T(`Your assets (${n})`, `你的素材（${n}）`) : T('Use my own images and sounds', '用我自己的图片和音效'); };
    const showErr = m => { st.err = m; $('#crErrText', root).textContent = m; $('#crErr', root).hidden = false; };
    const hideErr = () => { st.err = ''; $('#crErr', root).hidden = true; };
    const setView = v => { st.view = v; app.dataset.view = v; $$('[data-tab]', root).forEach(b => b.classList.toggle('on', b.dataset.tab === v)); };

    // ---------- tuning: the CONFIG object at the top of the game becomes sliders (0 credits, saved as a version) ----------
    const CONF_LINE = /^(\s*)([A-Za-z_$][\w$]*)\s*:\s*(-?\d+(?:\.\d+)?|"#[0-9a-fA-F]{3,8}"|'#[0-9a-fA-F]{3,8}'|true|false)\s*(,?)\s*(?:\/\/\s*(.*))?$/;
    const CONF_BLOCK = /const\s+CONFIG\s*=\s*\{[\s\S]*?\n\s*\};?/;
    const parseConfig = html => {
      const m = html.match(CONF_BLOCK); if (!m) return [];
      return m[0].split('\n').map(l => l.match(CONF_LINE)).filter(Boolean).map(x => {
        const raw = x[3], type = /^["']#/.test(raw) ? 'color' : /^(true|false)$/.test(raw) ? 'bool' : 'num';
        return { key: x[2], type, value: type === 'color' ? raw.slice(1, -1) : type === 'bool' ? raw === 'true' : parseFloat(raw), note: (x[5] || '').trim() };
      });
    };
    const setConfig = (html, key, val) => html.replace(CONF_BLOCK, block => block.split('\n').map(l => {
      const x = l.match(CONF_LINE); if (!x || x[2] !== key) return l;
      const out = typeof val === 'string' ? '"' + val + '"' : String(val);
      return x[1] + x[2] + ': ' + out + x[4] + (x[5] ? ' // ' + x[5] : '');
    }).join('\n'));
    const hex6 = c => c.length === 4 ? '#' + [...c.slice(1)].map(ch => ch + ch).join('') : c.slice(0, 7);
    const drawTune = () => {
      const box = $('#crTune', root), v = ver(), btn = $('[data-act="tune"]', root);
      const items = v ? parseConfig(v.html) : [];
      btn.hidden = !items.length;
      if (!st.tune || !items.length) { box.hidden = true; return; }
      box.hidden = false;
      box.innerHTML = '<div class="cr-tune-h"><b>' + T('Tune', '调参') + '</b><span>' + T('Changes apply instantly and cost 0 credits', '拖动即时生效，不花 credits') + '</span></div>' + items.map(it => {
        const id = 'tn-' + it.key;
        const label = '<span class="cr-tk" data-noi18n>' + esc(it.key) + '</span>' + (it.note ? '<span class="cr-tn" data-noi18n>' + esc(it.note) + '</span>' : '');
        if (it.type === 'color') return '<label class="cr-ti" for="' + id + '">' + label + '<input id="' + id + '" type="color" data-tune="' + esc(it.key) + '" value="' + esc(hex6(it.value)) + '"></label>';
        if (it.type === 'bool') return '<label class="cr-ti" for="' + id + '">' + label + '<input id="' + id + '" type="checkbox" data-tune="' + esc(it.key) + '"' + (it.value ? ' checked' : '') + '></label>';
        const v0 = it.value, max = v0 === 0 ? 10 : Math.abs(v0) * 3, min = v0 < 0 ? -max : 0;
        const step = Number.isInteger(v0) && Math.abs(v0) >= 10 ? 1 : +(Math.abs(v0 || 1) / 100).toPrecision(2);
        return '<label class="cr-ti" for="' + id + '">' + label + '<span class="cr-tr"><input id="' + id + '" type="range" data-tune="' + esc(it.key) + '" min="' + min + '" max="' + max + '" step="' + step + '" value="' + v0 + '"><output data-noi18n>' + v0 + '</output></span></label>';
      }).join('');
      host.apply?.(box);
    };
    let tuneT = 0;
    $('#crTune', root).addEventListener('input', e => {
      const el = e.target.closest('[data-tune]'); if (!el) return;
      const val = el.type === 'checkbox' ? el.checked : el.type === 'color' ? el.value : +el.value;
      if (el.type === 'range') el.nextElementSibling.textContent = val;
      clearTimeout(tuneT);
      tuneT = setTimeout(() => {
        const p = st.project, v = ver(); if (!p || !v) return;
        const html = setConfig(v.html, el.dataset.tune, val);
        if (html === v.html) return;
        if (v.model === 'tune' && st.cur === p.versions.length - 1) { v.html = html; v.dirty = true; }   // keep tweaking the same tuned version
        else {
          p.versions.push({ html, summary: '', prompt: T('Tuned', '调参'), at: Date.now(), model: 'tune', credits: 0 });
          st.cur = p.versions.length - 1;
          p.messages.push({ role: 'ai', text: T('Tuned values with the panel (0 credits).', '用调参面板改了数值（不花 credits）。'), v: st.cur, credits: 0 });
          drawMsgs();
        }
        drawVersions(); drawFrame(); save();
      }, 350);
    });

    // ---------- projects: this browser (IndexedDB) always; the account too when signed in ----------
    const newProject = () => ({ id: uid(), title: '', created: Date.now(), updated: Date.now(), versions: [], messages: [] });
    const strip = p => ({ ...p, versions: p.versions.map(({ dirty, ...v }) => v) });

    // Upload whatever the account doesn't have yet: the project itself, new versions, a re-tuned latest version, the chat.
    function sync(p) {
      if (!cloud?.user || !p || (!p.versions.length && !p.messages.length && !p.assets?.length)) return st.sync;
      st.sync = st.sync.then(async () => {
        try {
          if (!p.cloud) {
            const j = await cloud.getJSON('/api/projects', { method: 'POST', body: { id: p.id, title: p.title, plan: p.plan, setup: p.setup, messages: p.messages } });
            if (j.id !== p.id) { await DB.del(p.id); p.id = j.id; }
            p.cloud = true; p.synced = 0;
          }
          for (let n = p.synced || 0; n < p.versions.length; n++) {
            const v = p.versions[n];
            await cloud.req(`/api/projects/${p.id}/versions/${n}`, { method: 'PUT', body: { html: v.html, prompt: v.prompt, summary: v.summary, model: v.model, mode: v.mode, credits: v.credits || 0 } });
            p.synced = n + 1; v.dirty = false;
          }
          const last = p.versions[p.versions.length - 1];
          if (last?.dirty) { await cloud.req(`/api/projects/${p.id}/versions/${p.versions.length - 1}`, { method: 'PUT', body: { html: last.html, prompt: last.prompt, summary: last.summary, model: last.model, mode: last.mode, credits: 0 } }); last.dirty = false; }
          for (const name of p.assetsGone || []) { await cloud.req(`/api/projects/${p.id}/assets/${name}`, { method: 'DELETE' }); p.assetsGone = p.assetsGone.filter(x => x !== name); }
          for (const a of p.assets || []) if (!a.up && !a.bad) {
            const name = a.name;   // renamed or deleted while uploading: the uploaded name is queued for deletion instead
            try { await cloud.req(`/api/projects/${p.id}/assets/${name}`, { method: 'PUT', body: { data: a.data, w: a.w, h: a.h, dur: a.dur } }); if (a.name === name && p.assets.includes(a)) a.up = true; else (p.assetsGone ||= []).push(name); }
            catch (e) { if (![400, 409, 413].includes(e.status)) throw e; a.bad = e.message; host.toast(`${a.name}: ${e.message}`); drawAssets(); }   // refused by the server: keep it here, don't retry
          }
          await cloud.req(`/api/projects/${p.id}`, { method: 'PUT', body: { title: p.title, plan: p.plan, setup: p.setup, messages: p.messages } });
          await DB.put(strip(p));
          st.syncErr = ''; drawAcct();
        } catch (e) {
          if (e.status === 404 || e.status === 409) { p.cloud = false; p.synced = 0; (p.assets || []).forEach(a => { a.up = false; }); }   // gone or out of sync: re-create on the next save
          st.syncErr = e.message; drawAcct();
        }
      });
      return st.sync;
    }
    const save = async () => {
      const p = st.project; if (!p?.versions.length && !p?.messages.length && !p?.assets?.length) return;
      p.updated = Date.now();
      try { await DB.put(strip(p)); } catch { host.toast(T('Could not save in this browser', '无法保存在这个浏览器里')); }
      drawAcct();
      sync(p);
    };
    // An older version of a cloud project loads its HTML when someone opens it (the project only brings the newest few).
    async function ensureHtml(p = st.project, i = st.cur) {
      const v = p?.versions[i]; if (!v?.lazy || !cloud) return;
      try { v.html = (await cloud.getJSON(`/api/projects/${p.id}/versions/${i}`)).html || ''; delete v.lazy; DB.put(strip(p)).catch(() => {}); }
      catch (e) { host.toast(e.message); }
    }
    const open = p => { st.attach = null; drawAtt?.(); st.project = p; st.cur = p.versions.length - 1; st.fixStreak = 0; st.save = null; drawAll(); const j = jobs.get(p.id); if (j && !st.busy) resumeJob(p, j); };
    async function openCloud(pid) {
      const j = await cloud.getJSON(`/api/projects/${pid}?lazy=1`);   // older versions come without their HTML (ensureHtml)
      const p = { id: j.project.id, title: j.project.title, plan: j.project.plan, setup: j.project.setup, messages: j.project.messages || [], gameId: j.project.gameId, gameStatus: j.project.gameStatus || null, remixOf: j.project.remixOf, created: j.project.created, updated: j.project.updated,
        versions: j.versions.map(v => ({ html: v.html ?? '', ...(v.html == null ? { lazy: true } : {}), prompt: v.prompt, summary: v.summary, model: v.model, mode: v.mode, credits: v.credits, at: v.created })), cloud: true };
      p.synced = p.versions.length;
      try { p.assets = (await cloud.getJSON(`/api/projects/${pid}/assets`)).assets.map(a => ({ ...a, up: true })); } catch { p.assets = []; }
      await measureAssets(p);
      await DB.put(p); open(p); return p;
    }
    // Put browser projects into the account after signing in (once each).
    async function moveLocal() {
      const local = (await DB.all()).filter(p => !p.cloud && p.versions?.length);
      for (const p of local) await sync(p);
      if (local.length) host.toast(T(`Saved ${local.length} game${local.length > 1 ? 's' : ''} from this browser to your account`, `已把这个浏览器里的 ${local.length} 个游戏存进账号`));
    }
    const drawProjects = async () => {
      const box = $('#crProjects', root);
      const local = (await DB.all()).filter(p => !cloud?.user || !p.cloud);
      let remote = [];
      if (cloud?.user) { try { remote = (await cloud.getJSON('/api/projects')).projects; } catch {} }
      st.list = [...remote.map(p => ({ ...p, remote: true })), ...local.map(p => ({ id: p.id, title: p.title, updated: p.updated, versions: p.versions.length, local: true }))].sort((a, b) => b.updated - a.updated);
      box.innerHTML = st.list.length
        ? st.list.map(p => `<div class="cr-pi ${p.id === st.project?.id ? 'on' : ''}"><button data-open="${esc(p.id)}"><b data-noi18n>${esc(p.title || 'Untitled game')}</b><span>${p.versions} ${T(p.versions === 1 ? 'version' : 'versions', '个版本')} · ${new Date(p.updated).toLocaleDateString()}${p.game_id ? ` · ${T('published', '已发布')}` : ''}${p.local && cloud?.user ? ` · ${T('this browser', '本浏览器')}` : ''}</span></button><button class="cr-x" data-del="${esc(p.id)}" aria-label="Delete ${esc(p.title || 'Untitled game')}">×</button></div>`).join('')
        : `<p class="muted small">${cloud?.user ? T('Your games are saved to your account.', '你的游戏会保存在账号里。') : T('Games you make are kept in this browser. Sign in to keep them in your account.', '游戏保存在这个浏览器里。登录后可以存进账号。')}</p>`;
      host.apply?.(box);
    };

    // ---------- first-run wizard: one choice per screen, then an AI plan (3 questions + art direction) before any code ----------
    const WIZ = {
      platform: { title: 'Where will people play it?', opts: [['phone', 'Phone', 'Touch controls, one or two thumbs.'], ['computer', 'Computer', 'Keyboard and mouse.'], ['both', 'Phone and computer', 'Works with touch and with a keyboard.']] },
      orientation: { title: 'Portrait or landscape?', note: 'Players hold the phone one way for the whole game.', opts: [['portrait', 'Portrait', 'Held upright, one thumb.'], ['landscape', 'Landscape', 'Turned sideways, two thumbs.']] },
      mode: { title: 'Arcade or levels?', opts: [['arcade', 'Arcade', 'One run, one high score. Every run starts fresh.'], ['levels', 'Levels', 'A set of levels worth 1 to 3 stars, with progress saved.']] },
    };
    const newWiz = () => ({ step: 'platform', platform: '', orientation: '', mode: '', idea: '', plan: null, answers: [], style: -1, err: '', t0: 0 });
    st.wiz = newWiz();
    const label = (k, v) => (WIZ[k].opts.find(o => o[0] === v) || [, v])[1];
    const setupText = w => [`Platform: ${label('platform', w.platform)}`, w.platform !== 'computer' && w.orientation ? `Orientation: ${label('orientation', w.orientation)}` : '', `Mode: ${label('mode', w.mode)} (${(WIZ.mode.opts.find(o => o[0] === w.mode) || [, , ''])[2]})`].filter(Boolean).join('; ');
    const planText = w => {
      const p = w.plan; if (!p) return '';
      const score = p.score && p.score.kind !== 'none' ? `Score: ${p.score.kind}, ${p.score.better} is better` : p.score ? 'Score: none' : '';
      return [`Title: ${p.title}`, `Idea: ${w.idea}`, p.genre ? `Genre: ${p.genre}` : '', `Core loop: ${p.summary}`, p.win ? `Win: ${p.win}` : '', p.lose ? `Lose: ${p.lose}` : '', score,
        p.things?.length ? `On screen: ${p.things.join('; ')}` : '', `Setup: ${setupText(w)}`, 'Design decisions:', ...p.questions.map((q, i) => `- ${q.topic || q.question}: ${q.options[w.answers[i] ?? q.recommended]}`),
        w.style > -1 && p.styles[w.style] ? `Art direction: ${p.styles[w.style].name}: ${p.styles[w.style].description}` : ''].filter(Boolean).join('\n');
    };
    // The plan as a design card before building (after Google Playground's design card): name, tags, how you win and
    // lose, how a run is scored, the choices made and the things the game will draw. Older plans just skip the new rows.
    const designCard = w => {
      const p = w.plan; if (!p) return '';
      const style = w.style > -1 ? p.styles[w.style] : null;
      // the plan's own words (genre, art direction) stay as written; the setup labels are ours, so they get translated
      const tags = [[p.genre, 1], [style?.name, 1], [label('platform', w.platform), 0], [w.platform !== 'computer' && w.orientation ? label('orientation', w.orientation) : '', 0]].filter(t => t[0]);
      const sc = p.score, scoreText = !sc ? '' : sc.kind === 'none' ? T('No score', '不计分')
        : sc.kind === 'time' ? (sc.better === 'lower' ? T('Faster is better', '用时越短越好') : T('Lasting longer is better', '坚持越久越好'))
        : (sc.better === 'lower' ? T('Fewer points is better', '分数越低越好') : T('More points is better', '分数越高越好'));
      const row = (k, v) => v ? `<div class="cr-card-row"><span class="cr-card-k">${k}</span><span data-noi18n>${esc(v)}</span></div>` : '';
      return `<div class="cr-card">
        <b class="cr-card-title" data-noi18n>${esc(p.title)}</b>
        ${tags.length ? `<div class="cr-card-tags">${tags.map(([t, own]) => `<span${own ? ' data-noi18n' : ''}>${esc(t)}</span>`).join('')}</div>` : ''}
        <p class="cr-card-sum" data-noi18n>${esc(p.summary)}</p>
        ${row(T('Win', '赢'), p.win)}${row(T('Lose', '输'), p.lose)}${scoreText ? `<div class="cr-card-row"><span class="cr-card-k">${T('Score', '计分')}</span><span>${scoreText}</span></div>` : ''}
        ${p.questions.length ? `<div class="cr-card-sec">${T('Your choices', '你的选择')}</div><ul class="cr-card-list">${p.questions.map((q, i) => `<li data-noi18n><em>${esc(q.topic || q.question)}</em> ${esc(q.options[w.answers[i] ?? q.recommended])}</li>`).join('')}</ul>` : ''}
        ${p.things?.length ? `<div class="cr-card-sec">${T('On screen', '画面里会有')}</div><div class="cr-card-chips">${p.things.map(t => `<span data-noi18n>${esc(t)}</span>`).join('')}</div>` : ''}
      </div>`;
    };
    const steps = w => ['platform', ...(w.platform && w.platform !== 'computer' ? ['orientation'] : []), 'mode', 'idea', 'planning', 'q0', 'q1', 'q2', 'style', 'review'];
    const go = (dir) => { const s = steps(st.wiz), i = s.indexOf(st.wiz.step); st.wiz.step = s[Math.max(0, Math.min(s.length - 1, i + dir))]; drawMsgs(); };
    // first wizard screen: playable Gamie templates with their covers, so a new project is never a blank page
    const tplGrid = () => {
      const list = (host.recipes || []).filter(r => r.cover).slice(0, 8);
      if (!list.length) return '';
      return `<div class="cr-tpl-head"><b>${T('Or start from a template', '或者从模板开始')}</b><span>${T('A finished game you can play and change right away. Free.', '一款做好的游戏，马上能玩、能改。免费。')}</span></div>
        <div class="cr-tpl">${list.map(r => `<button class="cr-tpl-card" data-recipe="${esc(r.id)}"><span class="cr-tpl-img"><img src="${esc(r.cover)}" alt="" loading="lazy" decoding="async"></span><b data-noi18n>${esc(r.title)}</b>${r.genre ? `<span>${esc(r.genre)}</span>` : ''}</button>`).join('')}</div>`;
    };
    const wizardHTML = () => {
      const w = st.wiz;
      // progress: Setup · Idea · Plan · Look · Build
      const PH = [T('Setup', '设置'), T('Idea', '想法'), T('Plan', '规划'), T('Look', '画风'), T('Build', '生成')];
      const ph = WIZ[w.step] ? 0 : w.step === 'idea' ? 1 : /^q\d$|planning/.test(w.step) ? 2 : w.step === 'style' ? 3 : 4;
      const head = `<div class="cr-wz-top">${w.step !== 'platform' && w.step !== 'planning' ? `<button class="link" data-wiz-back>← ${T('Back', '返回')}</button>` : '<span></span>'}<ol class="cr-wz-prog" aria-label="${T('Progress', '进度')}">${PH.map((x, i) => `<li class="${i < ph ? 'done' : i === ph ? 'now' : ''}"><span>${x}</span></li>`).join('')}</ol></div>`;
      if (WIZ[w.step]) {
        const d = WIZ[w.step];
        return head + `<h2 class="cr-wz-h">${d.title}</h2>${d.note ? `<p class="cr-wz-p">${d.note}</p>` : ''}<div class="cr-wz-opts cards n${d.opts.length}">${d.opts.map(([v, t, sub]) => `<button class="cr-wz-opt ${w[w.step] === v ? 'on' : ''}" data-wiz="${w.step}:${v}"><span class="cr-wz-ic">${icon(v)}</span><b>${t}</b><span>${sub}</span></button>`).join('')}</div>`
          + (w.step === 'platform' ? tplGrid() : '');
      }
      if (w.step === 'idea') {
        return head + `<h2 class="cr-wz-h">What are we building?</h2><p class="cr-wz-p">Describe it in your own words. The AI asks three questions and suggests art directions before it writes any code.</p>
          <div class="cr-idea"><textarea id="crIdea" rows="4" maxlength="4000" placeholder="e.g. a one-button runner where you jump to the beat" aria-label="Your game idea">${esc(w.idea)}</textarea><div class="cr-idea-tags">${['platform', 'orientation', 'mode'].filter(k => w[k] && (k !== 'orientation' || w.platform !== 'computer')).map(k => `<span class="chip">${icon(w[k])}${label(k, w[k])}</span>`).join('')}</div>
            <div class="cr-idea-ref">${refHTML(w.ref, 'wiz')}<button type="button" class="cr-ref-add" data-attach="wiz">${icon('image')}<span>${w.ref ? T('Change the image', '换一张图') : T('Add a reference image', '添加参考图')}</span></button><button type="button" class="cr-ref-add" data-act="assets">${icon('assets')}<span class="cr-acount">${assetLabel()}</span></button>${w.ref ? '' : `<span class="cr-ref-hint">${T('Optional: a sketch, a screenshot or a mood picture. You can also paste or drop one here.', '可选：草图、截图或想要的氛围图都行，也可以直接粘贴或拖进来。')}</span>`}</div></div>
          ${host.genres?.length
            ? `<div class="cr-genres"><div class="sx-k">${T('Or start from a genre', '或者从一个类型开始')}</div><div class="gs-grid sm">${host.genres.map(g => `<button type="button" class="gs" data-genre="${g.id}" data-noi18n><span class="gs-img"><img src="${g.img}" alt="" loading="lazy" decoding="async"></span><span class="gs-name">${esc(T(g.name[0], g.name[1]))}</span></button>`).join('')}</div></div>`
            : `<div class="cr-starters">${STARTERS.map(([en, cn]) => T(en, cn)).map(x => `<button class="chip" data-starter="${esc(x)}" data-noi18n>${esc(x)}</button>`).join('')}</div>`}
          ${w.err ? `<p class="cr-wz-err">${esc(w.err)}</p>` : ''}
          <div class="cr-wz-acts"><button class="btn btn-accent" data-wiz-start>${T('Start planning', '开始规划')}${freePlan() ? ' · ' + T('free', '免费') : ''}</button><button class="link" data-wiz-skip>${T('Skip planning and build now', '跳过规划，直接生成')}</button></div>
          ${host.recipes?.length ? `<div class="sx-k">Or start from a Gamie template</div><div class="cr-starters">${host.recipes.map(r => `<button class="chip" data-recipe="${esc(r.id)}">${esc(r.title)}</button>`).join('')}</div>` : ''}`;
      }
      if (w.step === 'planning') return head + `<div class="cr-wz-wait"><span class="cr-spin" aria-hidden="true"></span><div><b>${T('Planning your game', '正在规划你的游戏')}</b><span>${T('Usually 10 to 30 seconds', '通常 10 到 30 秒')}</span></div></div><p class="cr-wz-idea" data-noi18n>${esc(w.idea)}</p>`;
      const plan = w.plan, planBox = plan ? `<details class="cr-plan"><summary>Game plan</summary><b data-noi18n>${esc(plan.title)}</b><p data-noi18n>${esc(plan.summary)}</p></details>` : '';
      const qi = /^q(\d)$/.exec(w.step);
      if (qi) {
        const i = +qi[1], q = plan.questions[i];
        if (!q) { go(1); return ''; }
        return head + `<span class="cr-wz-tag">${T(`Question ${i + 1} of ${plan.questions.length}`, `第 ${i + 1} 题，共 ${plan.questions.length} 题`)}${q.topic ? ` · <span data-noi18n>${esc(q.topic)}</span>` : ''}</span><h2 class="cr-wz-h" data-noi18n>${esc(q.question)}</h2>
          <div class="cr-wz-opts">${q.options.map((o, j) => `<button class="cr-wz-opt ${(w.answers[i] ?? -1) === j ? 'on' : ''}" data-wiz-ans="${i}:${j}"><b data-noi18n>${esc(o)}</b>${j === q.recommended ? `<span class="cr-rec">${T('Recommended', '推荐')}</span>` : ''}</button>`).join('')}</div>
          <button class="link" data-wiz-defaults>${T('Use the recommended answers for the rest', '其余都用推荐答案')}</button>${planBox}`;
      }
      if (w.step === 'style') return head + `<h2 class="cr-wz-h">${T('Pick a look', '选一种美术风格')}</h2><div class="cr-wz-opts">${plan.styles.map((x, k) => `<button class="cr-wz-opt ${w.style === k ? 'on' : ''}" data-wiz-style="${k}"><b data-noi18n>${esc(x.name)}</b><span data-noi18n>${esc(x.description)}</span></button>`).join('')}</div>${planBox}`;
      if (w.step === 'review') return head + `<h2 class="cr-wz-h">${T('Your game design', '你的游戏设计')}</h2>${designCard(w)}
          <div class="cr-wz-acts"><button class="btn btn-accent" data-wiz-build>${T('Build it', '开始生成')}${fixedTag('new')}</button></div>`;
      return '';
    };

    // the real cost of the latest paid change in this project, shown for reference (it is not a quote)
    const lastCost = () => { const vs = st.project?.versions || []; for (let i = vs.length - 1; i >= 0; i--) if (vs[i].credits > 0) return vs[i].credits; return 0; };
    // Real models need an account and credits; the demo model is free unless the server charges for it.
    async function canSpend(n, what, fixed = 0) {
      const m = curModel();
      if (m && m.id !== 'mock' && !cloud?.user) {
        if (!cloud || !(await cloud.signIn(T('Sign in to use AI models. New accounts get free credits to try them.', '登录后才能使用 AI 模型。新账号送免费 credits。')))) return false;
      }
      if (n && cloud?.user) {
        if (cloud.user.balance < n) { await cloud.topUp(fixed ? T(`This new game costs ${fixed} credits and you have ${cloud.user.balance}.`, `这款新游戏要 ${fixed} credits，你还有 ${cloud.user.balance}。`) : (ver() && st.credit.overtimeDay && m.id !== 'mock' ? T(`You have ${cloud.user.balance} credits and have used today's ${st.credit.overtimeDay} free small changes. Top up to keep going, or come back tomorrow.`, `你还有 ${cloud.user.balance} credits，今天的 ${st.credit.overtimeDay} 次免费小修改也用完了。充值后继续，或者明天再来。`) : T(`You have ${cloud.user.balance} credits, which is likely not enough for this.`, `你还有 ${cloud.user.balance} credits，可能不够这一步。`))); return !!cloud.user && cloud.user.balance >= n; }
        return cloud.confirmSpend(n, what, lastCost(), fixed);
      }
      return true;
    }
    async function startPlanning() {
      const w = st.wiz, idea = ($('#crIdea', root)?.value || '').trim();
      if (!idea) { $('#crIdea', root)?.focus(); return; }
      w.idea = idea;
      if (!(await canSpend(estimate('plan'), T('Plan the game', '规划游戏')))) return;
      // planning is free, but only worth doing if the game itself can be paid for
      const need = freePlan() ? st.credit.newGame[pick('plan')] : 0;
      if (need && cloud?.user && cloud.user.balance < need) { await cloud.topUp(T(`Planning is free. Building the game costs ${need} credits and you have ${cloud.user.balance}.`, `规划免费。做这款游戏要 ${need} credits，你还有 ${cloud.user.balance}。`)); if (!cloud.user || cloud.user.balance < need) return; }
      w.err = ''; w.step = 'planning'; w.t0 = Date.now(); drawMsgs();
      try {
        const j = cloud ? await cloud.getJSON('/api/plan', { method: 'POST', body: { model: pick('plan'), idea, setup: setupText(w), image: w.ref?.data } })
          : await (async () => { const r = await fetch(`${host.api}/api/plan`, { method: 'POST', headers: { 'Content-Type': 'application/json' }, body: JSON.stringify({ model: pick('plan'), idea, setup: setupText(w), image: w.ref?.data }) }); const x = await r.json().catch(() => ({})); if (!r.ok) throw Object.assign(new Error(x.error || `Request failed (${r.status})`), { status: r.status }); return x; })();
        if (!j.plan) throw new Error('The plan came back empty. Try again.');
        cloud?.setBalance(j.balance);
        w.plan = j.plan; w.planCredits = j.credits || 0; w.answers = []; w.style = -1; w.step = 'q0';
        host.track('create/plan', pick('plan'), true);
      } catch (e) {
        cloud?.setBalance(e.data?.balance);
        w.err = e.status === 402 ? T('Not enough credits for this. Top up to continue.', 'credits 不够了，充值后继续。') : e.status === 0 ? T('Could not reach Gamie Create. Is the local server running?', '连不上 Gamie Create，本地服务器开着吗？') : host.tr(e.message);
        w.step = 'idea';
        if (e.status === 402) cloud?.topUp();
      }
      drawMsgs();
    }
    function buildFromWizard(skip) {
      const w = st.wiz, idea = skip ? ($('#crIdea', root)?.value || '').trim() : w.idea;
      if (!idea) { $('#crIdea', root)?.focus(); return; }
      const p = st.project || (st.project = newProject());
      p.title = (!skip && w.plan?.title) || idea.replace(/\s+/g, ' ').slice(0, 48);
      p.plan = skip ? `Idea: ${idea}\nSetup: ${setupText(w)}` : planText(w);
      p.setup = setupText(w);
      generate(idea, { image: w.ref });
    }

    // Open the top-up dialog; if credits were added, send the request that ran out again (it asks before spending as usual).
    async function topUpAndContinue() {
      if (!cloud) return;
      const before = cloud.user?.balance ?? 0;
      await cloud.topUp(T('Top up to continue this step. Your game is kept as it is.', '充值后继续这一步，游戏会保持原样。'));
      if (st.lastReq && !st.busy && (cloud.user?.balance ?? 0) > before) generate(st.lastReq.prompt, { error: st.lastReq.error, retry: true, image: st.lastReq.image });
    }
    // ---------- generation ----------
    async function generate(prompt, { error, retry, image, onStart } = {}) {
      if (st.busy) return;
      const freeFix = !!error && st.fixStreak < st.credit.freeFixes;
      const n = freeFix ? 0 : estimate(error ? 'fix' : 'auto');
      if ((error || !overtimeNext()) && !(await canSpend(n, ver() ? T('Change the game', '修改游戏') : T('Make the game', '生成游戏'), error ? 0 : fixedPrice()))) return;
      onStart?.();
      st.lastReq = { prompt, error, image };
      if (image && image === st.attach) { st.attach = null; drawAtt(); }
      const p = st.project || (st.project = newProject());
      if (!p.title) p.title = prompt.replace(/\s+/g, ' ').slice(0, 48);
      const base = ver();
      if (retry) { const last = p.messages[p.messages.length - 1]; if (last?.role === 'error') p.messages.pop(); }
      else {
        p.messages.push({ role: 'user', text: error ? `${T('Fix this error: ', '修复错误：')}${error}` : prompt, ...(image ? { img: image.thumb } : {}) });
        // thumbnails live in the saved chat (200 KB at most): keep only the latest 8
        p.messages.filter(m => m.img).slice(0, -8).forEach(m => { delete m.img; m.hadImg = true; });
      }
      st.busy = { status: T('Connecting to the model', '正在连接模型'), ctl: new AbortController(), chars: 0, stage: 0 };
      drawTitle(); drawMsgs(); setView('chat');
      $('#crSend', root).disabled = true;
      save();   // keep the request even if the page is closed before the game comes back
      const history = p.messages.filter(m => m.role === 'user').slice(-8, -1).map(m => m.text);
      st.fixStreak = error ? st.fixStreak + 1 : 0;
      const meta = { prompt, error: error || null, model: pick(error ? 'fix' : base ? 'edit' : 'new') };
      let out = { done: null, failed: '', status: 200, failData: null };
      try {
        if (cloud?.user) { await sync(p); if (!p.cloud) throw Object.assign(new Error(st.syncErr || T('Could not save the project to your account.', '无法把项目存进账号。')), { status: 0 }); }
        const body = { model: meta.model, prompt: error ? 'Fix the error so the game runs.' : prompt, html: base?.html, error, history, plan: p.plan, setup: p.setup, projectId: cloud?.user ? p.id : undefined, image: image?.data, assets: (p.assets || []).map(({ name, kind, w, h, dur }) => ({ name, kind, w, h, dur })) };
        const r = await apiReq('/api/generate', { method: 'POST', body, signal: st.busy.ctl.signal });
        if (!r.ok || !r.body) { const j = await r.json().catch(() => ({})); out.status = r.status; out.failData = j; out.failed = j.error || `Request failed (${r.status})`; }
        else out = await follow(p, r, meta);
      } catch (e) { out = { done: null, status: e.status ?? 0, failData: e.data, failed: e.abort || e.name === 'AbortError' ? 'Stopped.' : (e.status ? e.message : T('Could not reach Gamie Create. Is the local server running?', '连不上 Gamie Create，本地服务器开着吗？')) }; }
      finishGen(p, out, meta);
    }

    // A generation runs on the server in its own job, so it keeps going if this page loses the connection, goes to the
    // background or is reloaded. Running jobs are remembered per project in this browser ('pb-jobs') to pick them up again.
    const jobs = {
      all() { try { return JSON.parse(localStorage.getItem('pb-jobs') || '{}'); } catch { return {}; } },
      get(pid) { const v = jobs.all()[pid]; return v && Date.now() - v.at < 20 * 60_000 ? v : null; },
      set(pid, v) { const a = jobs.all(); if (v) a[pid] = v; else delete a[pid]; try { localStorage.setItem('pb-jobs', JSON.stringify(a)); } catch {} },
    };
    const apiReq = (path, o = {}) => cloud ? cloud.req(path, o)
      : fetch(host.api + path, { method: o.method || 'GET', signal: o.signal, headers: o.body ? { 'Content-Type': 'application/json' } : {}, body: o.body ? JSON.stringify(o.body) : undefined });
    async function readSSE(r, onEv) {
      const rd = r.body.getReader(), dec = new TextDecoder(); let buf = '';
      for (;;) {
        const { value, done: end } = await rd.read(); if (end) break;
        buf += dec.decode(value, { stream: true });
        let i; while ((i = buf.indexOf('\n\n')) > -1) {
          const line = buf.slice(0, i).trim(); buf = buf.slice(i + 2);
          if (!line.startsWith('data:')) continue;
          let ev; try { ev = JSON.parse(line.slice(5)); } catch { continue; }
          onEv(ev);
        }
      }
    }
    const setStatus = msg => { st.busy.status = msg; const s = $('#crStatus', root); if (s) s.textContent = msg; updBuild(); };
    // Reads the generation's events; when the connection drops before the end, reconnects to the job and carries on.
    async function follow(p, first, meta) {
      const b = st.busy, out = { done: null, failed: '', status: 200, failData: null };
      const onEv = ev => {
        if (ev.t === 'job') { b.job = ev.id; jobs.set(p.id, { ...meta, job: ev.id, at: jobs.get(p.id)?.at || Date.now() }); }
        if (ev.t === 'resume') { b.chars = ev.chars || 0; if (ev.knowledge) { b.know = (ev.knowledge.titles || []).filter((_, k) => ev.knowledge.ids?.[k] !== 'core'); drawBuild(); } if (ev.status && ev.phase !== 'queued') { b.stage = Math.max(b.stage || 0, stageOf(ev.status), ev.part === 'logic' && !ver() ? 2 : 0); setStatus(host.tr(ev.status)); } const z = $('#crSize', root); if (z && b.chars) z.textContent = kb(b.chars); }
        if (ev.t === 'status') { b.stage = Math.max(b.stage || 0, stageOf(ev.msg)); setStatus(host.tr(ev.msg)); }
        if (ev.t === 'part' && ev.p === 'logic' && !ver()) { b.stage = Math.max(b.stage || 0, 2); updBuild(); }
        if (ev.t === 'knowledge') { b.know = (ev.titles || []).filter((_, k) => ev.ids?.[k] !== 'core'); drawBuild(); }
        if (ev.t === 'delta') { b.chars += ev.n ?? ev.text?.length ?? 0; const z = $('#crSize', root); if (z) z.textContent = kb(b.chars); updBuild(); }
        if (ev.t === 'done') out.done = ev;
        if (ev.t === 'error') { out.failed = ev.msg; out.failData = ev; }
      };
      let r = first, tries = 0;
      for (;;) {
        if (r) { try { await readSSE(r, onEv); } catch {} }
        if (out.done || out.failed || b.ctl.signal.aborted || !b.job || tries >= 30) break;
        if (Date.now() - (jobs.get(p.id)?.at || Date.now()) > 16 * 60_000) break;   // generations end within 15 minutes
        tries++;
        setStatus(navigator.onLine === false ? T('You’re offline. Your game is still being made; waiting for the connection…', '网络断了。游戏还在服务器上继续做，等网络恢复…') : T('Connection lost. Reconnecting…', '连接断了，正在重新连接…'));
        await sleep(Math.min(1000 * tries, 5000));
        if (b.ctl.signal.aborted) break;
        r = null;
        try { r = await apiReq(`/api/generate/${b.job}/events`, { signal: b.ctl.signal }); if (!r.ok) { if ([401, 403, 404].includes(r.status)) { out.status = r.status; out.failed = host.tr((await r.json().catch(() => ({}))).error || 'That generation has finished and its result is no longer kept. Try again.'); break; } r = null; } else tries = 0; }
        catch (e) { if ([401, 403, 404].includes(e.status)) { out.status = e.status; out.failed = e.message; break; } if (e.abort || e.name === 'AbortError') break; }
      }
      if (b.ctl.signal.aborted && !out.done) { out.failed = 'Stopped.'; out.done = null; }
      // still running on the server: keep the job so "Check again" (or reopening the project) picks it up, never a second paid run
      if (!out.done && !out.failed) { out.pending = true; out.failed = T('Lost the connection. Your game is still being made on the server.', '连接断了。游戏还在服务器上继续做。'); }
      else jobs.set(p.id, null);
      return out;
    }
    // A job that was still running when this page closed: show it as in progress and pick it up.
    async function resumeJob(p, j) {
      st.busy = { status: T('Picking up where you left off', '正在接着上次的生成'), ctl: new AbortController(), chars: 0, stage: 1, job: j.job };
      drawMsgs(); setView('chat'); $('#crSend', root).disabled = true;
      const out = await follow(p, null, j);
      if (st.project !== p) { st.busy = null; return; }   // switched to another project meanwhile; the job is remembered
      finishGen(p, out, j);
    }
    function finishGen(p, { done, failed, status, failData, pending }, { prompt, error, model }) {
      st.busy = null; $('#crSend', root).disabled = false;
      if (failed !== 'Stopped.') notifyDone(done ? T('Your game is ready', '你的游戏做好了') : T('The generation did not work', '这次生成没有成功'), done?.summary || failed || '');
      if (done) dispatchEvent(new CustomEvent('gamie:hud', { detail: { text: T('GAME READY!', '游戏做好了！'), icon: 'star', burst: true } }));
      cloud?.setBalance((done || failData)?.balance);
      if (done) {
        p.versions.push({ html: done.html, summary: done.summary, prompt: error ? 'Fix: ' + error.slice(0, 60) : prompt, at: Date.now(), model: done.model, credits: done.credits, costUsd: done.costUsd, usage: done.usage, mode: done.mode });
        st.cur = p.versions.length - 1;
        if (done.overtime && cloud?.user) cloud.user.overtimeLeft = Math.max(0, (cloud.user.overtimeLeft || 1) - 1);
        p.messages.push({ role: 'ai', text: done.summary, v: st.cur, credits: done.credits, free: !!done.free, fixed: !!done.fixed, mode: done.mode, ...(done.overtime ? { overtime: true, left: cloud?.user?.overtimeLeft ?? 0 } : {}) });
        // the first game the AI made in this project: suggest a change to try and sharing it (HANDOFF B2)
        if (!error && !p.versions.slice(0, -1).some(v => v.model && v.model !== 'recipe' && v.model !== 'tune')) p.messages.push({ role: 'tip' });
        host.track('create/generate', model, true);
        drawMsgs(); drawVersions(); drawFrame(); drawPrice(); drawTune(); setView('game'); showLaunch(p.versions.length === 1);
      } else {
        if (error) st.fixStreak--;
        const msg = status === 402 ? T('Not enough credits for this. Top up to continue.', 'credits 不够了，充值后继续。') : status === 401 ? T('Sign in to continue.', '请先登录。') : host.tr(failed || 'Something went wrong while generating.');
        const capped = failData?.capped;   // the site-wide daily limit (worker/src/spend.ts): retrying today won't help; a trial account can top up
        // Out of credits (before the run, or the change didn't fit what the account has): nothing is lost, the last version stays
        // as it was, and "Top up and continue" sends the same request again once credits are added (like Lovable's pause/resume).
        const short = status === 402 || /Top up and try again\.$/.test(failed || '');
        p.messages.push({ role: 'error', text: msg + (failData?.refunded ? ' ' + T('Your credits were refunded.', '已退还 credits。') : '') + (short && p.versions.length ? ' ' + T('Your game is unchanged.', '游戏没有被改动。') : ''), retry: !pending && !capped && !short && failed !== 'Stopped.' && status !== 401, pending: !!pending, resume: short, topup: capped === 'trial', signin: status === 401 });
        if (error && !capped && st.fixStreak >= st.credit.freeFixes) p.messages.push({ role: 'error', text: host.tr('Automatic fixes did not solve it. Describe what you see going wrong, or open an earlier version.') });
        drawMsgs(); drawPrice();
        if (short) topUpAndContinue();
      }
      save();
    }

    // ---------- automatic test: run the game in a visible test frame, play it like a first-time player, take a cover ----------
    const sleep = ms => new Promise(r => setTimeout(r, ms));
    function playtest(html, holder) {
      const phone = /Platform: Phone/.test(st.project?.setup || '') && !/Landscape/.test(st.project?.setup || '');
      const W = phone ? 390 : 960, H = phone ? 844 : 600;
      const k = Math.min((holder.clientWidth || 380) / W, 230 / H);
      holder.innerHTML = ''; holder.style.height = Math.round(H * k) + 'px';
      const f = document.createElement('iframe');
      f.setAttribute('sandbox', 'allow-scripts allow-pointer-lock');
      f.setAttribute('allow', 'autoplay');
      f.title = T('Game test', '游戏测试');
      f.style.cssText = `width:${W}px;height:${H}px;transform:scale(${k});transform-origin:0 0;border:0;display:block;pointer-events:none;margin-left:${Math.max(0, Math.round(((holder.clientWidth || 380) - W * k) / 2))}px`;
      f.srcdoc = withProbe(withAssets(html, st.project));
      const errors = [], waiters = {};
      const onM = e => { if (e.source !== f.contentWindow || !e.data) return; if (typeof e.data.__pbErr === 'string') errors.push(e.data.__pbErr); if (e.data.__pbProbe && waiters[e.data.__pbProbe]) waiters[e.data.__pbProbe](e.data); };
      addEventListener('message', onM);
      holder.append(f);
      const ask = (extra = {}, ms = 2500) => new Promise(res => {
        const id = Math.random().toString(36).slice(2);
        const t = setTimeout(() => { delete waiters[id]; res(null); }, ms);
        waiters[id] = d => { clearTimeout(t); delete waiters[id]; res(d); };
        try { f.contentWindow.postMessage({ __pbCmd: 'probe', id, w: 640, ...extra }, '*'); } catch { res(null); }
      });
      // a short gameplay clip for the game's card (shown on hover): input first so something moves, then ~3 s of the canvas
      const record = (ms = 3000) => new Promise(res => {
        const id = Math.random().toString(36).slice(2);
        const t = setTimeout(() => { delete waiters[id]; res(null); }, ms + 4000);
        waiters[id] = d => { clearTimeout(t); delete waiters[id]; res(d?.clip instanceof Blob && d.clip.size > 1000 && d.clip.size < 900000 ? d.clip : null); };
        try { f.contentWindow.postMessage({ __pbCmd: 'input' }, '*'); f.contentWindow.postMessage({ __pbCmd: 'clip', id, ms }, '*'); } catch { clearTimeout(t); res(null); }
      });
      const blank = p => {
        if (!p) return true;
        if (p.canvas && p.look && !p.look.tainted) return p.look.std < 3 && p.look.cols <= 2 && p.look.detail <= 3;
        return !p.canvas && p.text < 2 && p.nodes < 4;
      };
      const run = (async () => {
        await sleep(2200);
        const a = await ask({ shot: true });
        try { f.contentWindow.postMessage({ __pbCmd: 'input' }, '*'); } catch {}
        await sleep(1700);
        const b = await ask({ shot: true });
        const listens = (b?.types || []).some(t => /^(key|pointer|mouse|touch|click)/.test(t));
        const moved = a?.look?.sig && b?.look?.sig ? a.look.sig.reduce((s, v, i) => s + Math.abs(v - b.look.sig[i]), 0) / a.look.sig.length : 0;
        const checks = [
          { id: 'runs', ok: !!b, blocking: true, label: b ? T('Starts and keeps running', '能启动并持续运行') : T('The game stopped responding', '游戏没有响应') },
          { id: 'errors', ok: !errors.length && !(b?.errs), blocking: true, label: errors.length || b?.errs ? T('Errors while running', '运行时出错') : T('No errors while running', '运行时没有报错'), detail: errors[0] },
          { id: 'screen', ok: !blank(b), blocking: true, label: blank(b) ? T('Blank screen after starting', '开始后画面是空白的') : T('Something is on screen', '画面正常显示') },
          { id: 'loop', ok: !b || (b.frames - (a?.frames || 0)) > 15 || !b.canvas, blocking: false, label: !b || (b.frames - (a?.frames || 0)) > 15 || !b.canvas ? T('Animation is running', '动画在运行') : T('No animation running (fine for turn-based games)', '没有动画在运行（回合制游戏可以忽略）') },
          { id: 'input', ok: listens, blocking: false, label: listens ? (moved > 2 ? T('Reacts to keyboard, mouse or touch', '会响应键盘、鼠标或触屏') : T('Listens to keyboard, mouse or touch', '监听了键盘、鼠标或触屏')) : T('No keyboard, mouse or touch controls found', '没有找到键盘、鼠标或触屏操作') },
        ];
        const cover = (!blank(b) && b?.shot) || (!blank(a) && a?.shot) || null;
        const pass = checks.every(c => c.ok || !c.blocking);
        return { checks, pass, cover, errors, clip: pass && b?.canvas ? record() : Promise.resolve(null) };
      })();
      return { run, shoot: async () => (await ask({ shot: true }))?.shot || null, stop: () => { removeEventListener('message', onM); f.remove(); } };
    }

    // ---------- publishing ----------
    async function publishDialog() {
      const p = st.project, v = ver(); if (!p || !v) return;
      if (!cloud) return;
      if (!cloud.user && !(await cloud.signIn(T('Sign in to publish your game and get a link to share.', '登录后可以发布游戏，拿到分享链接。')))) return;
      await sync(p);
      if (!p.cloud) { host.toast(st.syncErr || T('Could not save the project to your account.', '无法把项目存进账号。')); return; }
      if (p.gameStatus === 'hidden' || cloud.user?.blocked) {
        cloud.dialog(`<h2>${p.gameStatus === 'hidden' ? T('This game was taken down', '这款游戏已被下架') : T('Publishing is turned off for your account', '你的账号暂时不能发布游戏')}</h2>
          <p class="pbd-p">${p.gameStatus === 'hidden'
            ? T('A Gamie moderator hid this game after reports, so it can’t be published again. You can keep working on it here, or start a new game.', 'Gamie 审核员根据举报下架了这款游戏，它不能再发布。你可以继续在这里修改，或者做一款新游戏。')
            : T('A Gamie moderator blocked this account from publishing. Your projects are still here.', 'Gamie 审核员禁止了这个账号发布游戏。你的项目都还在。')}</p>`);
        return;
      }
      let test = null, result = null, cover = null;
      const done = cloud.dialog(`
        <h2>${p.gameId ? T('Update your published game', '更新已发布的游戏') : T('Publish your game', '发布你的游戏')}</h2>
        <p class="pbd-p">${T(`Publishes version ${st.cur + 1}. Anyone with the link can play it, and it shows up in Play under Made on Gamie. Your chat stays private.`, `发布第 ${st.cur + 1} 版。有链接的人都能玩，也会出现在“游戏”的“在 Gamie 制作”里。对话内容不会公开。`)}</p>
        ${(p.assets || []).some(x => x.bad) ? `<p class="pbd-warn">${T('Some assets couldn’t be saved to your account, so the published game won’t have them: ', '有些素材没能存进账号，发布的游戏里不会有它们：')}<b data-noi18n>${(p.assets || []).filter(x => x.bad).map(x => esc(x.name)).join(', ')}</b></p>` : ''}
        <div class="pbd-test"><div class="pbd-tf" id="pbdTF"></div><div><b class="pbd-th">${T('Automatic test', '自动测试')}</b><ul class="pbd-checks" id="pbdChecks"><li class="run">${T('Playing your game like a first-time player…', '正在像新玩家一样试玩你的游戏…')}</li></ul></div></div>
        <div class="pbd-fixbar" id="pbdFixbar" hidden><button class="btn btn-sm btn-accent" data-fixit>${T('Ask AI to fix it', '让 AI 修复')}</button><button class="link" data-retest>${T('Test again', '重新测试')}</button></div>
        <div class="pbd-cover" id="pbdCover" hidden><img alt="${T('Cover', '封面')}"><div><b>${T('Cover', '封面')}</b><span>${T('Taken from your game. Shown on its card in Play.', '从游戏画面截取，显示在“游戏”页的卡片上。')}</span><button class="link" data-retake>${T('Take it again', '重新截取')}</button></div></div>
        <form class="pbd-form" id="pbdPub">
          <label class="pbd-l" for="pbdT">${T('Title', '标题')}</label>
          <input id="pbdT" maxlength="60" required value="${esc(p.title || '')}">
          <label class="pbd-l" for="pbdD">${T('One line about it (optional)', '一句话介绍（可选）')}</label>
          <input id="pbdD" maxlength="300" value="${esc(p.description || '')}">
          <button class="btn btn-accent" type="submit" disabled>${T('Testing…', '测试中…')}</button>
        </form>
        <div class="pbd-done" id="pbdDone" hidden></div>
        ${p.gameId ? `<button class="link" data-unpub>${T('Unpublish', '取消发布')}</button>` : ''}
        <p class="pbd-err" id="pbdErr" role="alert"></p>
        <p class="pbd-fine">${T('Only publish games you made and have the right to share. No copies of other games or characters.', '只发布你自己做的、有权分享的游戏。不要复制别人的游戏或角色。')}</p>`,
      (box, close) => {
        const btn = box.querySelector('#pbdPub button');
        const setCover = c => { cover = c; const cv = box.querySelector('#pbdCover'); cv.hidden = !c; if (!c) return; let im = cv.querySelector('img'); if (!im) { im = document.createElement('img'); cv.querySelector('.pbd-clip')?.replaceWith(im); } im.src = c; };
        const runTest = async () => {
          test?.stop();
          btn.disabled = true; btn.textContent = T('Testing…', '测试中…');
          box.querySelector('#pbdFixbar').hidden = true;
          box.querySelector('#pbdChecks').innerHTML = `<li class="run">${T('Playing your game like a first-time player…', '正在像新玩家一样试玩你的游戏…')}</li>`;
          test = playtest(v.html, box.querySelector('#pbdTF'));
          result = await test.run;
          if (!box.isConnected) return;
          box.querySelector('#pbdChecks').innerHTML = result.checks.map(c => `<li class="${c.ok ? 'ok' : c.blocking ? 'bad' : 'warn'}"><span>${c.ok ? '✓' : c.blocking ? '✕' : '!'}</span><div>${esc(c.label)}${c.detail ? `<small data-noi18n>${esc(c.detail.slice(0, 160))}</small>` : ''}</div></li>`).join('');
          setCover(result.cover);
          result.clip.then(c => {
            const cv = box.querySelector('#pbdCover'); if (!c || !box.isConnected || cv.hidden) return;
            const vd = document.createElement('video'); vd.muted = true; vd.loop = true; vd.playsInline = true; vd.autoplay = true; vd.className = 'pbd-clip'; vd.src = URL.createObjectURL(c);
            cv.querySelector('img').replaceWith(vd); vd.play().catch(() => {});
          });
          box.querySelector('#pbdFixbar').hidden = result.pass;
          btn.disabled = !result.pass;
          btn.textContent = result.pass ? (p.gameId ? T('Update', '更新') : T('Publish', '发布')) : T('Fix the problems above to publish', '修好上面的问题才能发布');
          host.track('create/playtest', result.pass ? 'pass' : 'fail', true);
        };
        runTest();
        box.querySelector('[data-retest]').addEventListener('click', runTest);
        box.querySelector('[data-retake]').addEventListener('click', async () => { const c = await test?.shoot(); if (c) setCover(c); else host.toast(T('Could not take a picture of the game', '截取不到游戏画面')); });
        box.querySelector('[data-fixit]').addEventListener('click', () => {
          const bad = result?.checks.find(c => !c.ok && c.blocking);
          const msg = bad?.id === 'errors' && result.errors[0] ? result.errors[0]
            : bad?.id === 'screen' ? 'Automatic test: the screen stays blank after the game starts and after the first click or key press. Make sure it draws the title screen right away and the game after the first input.'
            : 'Automatic test: the game stopped responding (it may be stuck in an endless loop). Make sure nothing blocks the main thread.';
          close(null); generate('', { error: msg });
        });
        const showDone = (url, gid) => {
          const d = box.querySelector('#pbdDone'); d.hidden = false;
          d.innerHTML = `<b>${T('Live', '已上线')}</b><div class="cmd"><code data-noi18n>${esc(url)}</code><button class="copy" data-cp>${T('Copy', '复制')}</button></div><div class="pbd-acts"><a class="btn" href="#/m/${esc(gid)}">${T('Open the game page', '打开游戏页')}</a><a class="btn" href="${esc(url)}" target="_blank" rel="noopener">${T('Play full screen', '全屏玩')}</a></div>`;
          d.querySelector('[data-cp]').addEventListener('click', () => { host.copy?.(url); cloud?.req('/api/metrics/share', { method: 'POST' }).catch(() => {}); });
          d.querySelectorAll('a').forEach(a => a.addEventListener('click', () => close(true)));
        };
        box.querySelector('#pbdPub').addEventListener('submit', async e => {
          e.preventDefault(); box.querySelector('#pbdErr').textContent = '';
          if (!result?.pass) return;
          btn.disabled = true;
          try {
            p.title = box.querySelector('#pbdT').value.trim() || p.title; p.description = box.querySelector('#pbdD').value.trim();
            await sync(p);
            const j = await cloud.getJSON(`/api/projects/${p.id}/publish`, { method: 'POST', body: { n: st.cur, title: p.title, description: p.description, cover } });
            p.gameId = j.id; save(); drawTitle(); drawPub();
            const clip = await Promise.race([result.clip, sleep(5000).then(() => null)]);
            if (clip) cloud.req(`/api/games/${j.id}/clip`, { method: 'PUT', raw: clip }).catch(() => {});
            e.target.hidden = true; box.querySelector('.pbd-test').hidden = true; box.querySelector('#pbdCover').hidden = true;
            showDone(j.url, j.id); test?.stop();
            host.track('create/publish', '', true);
          } catch (x) { box.querySelector('#pbdErr').textContent = x.message; btn.disabled = false; }
        });
        box.querySelector('[data-unpub]')?.addEventListener('click', async () => {
          try { await cloud.req(`/api/projects/${p.id}/unpublish`, { method: 'POST' }); p.gameId = null; save(); drawPub(); host.toast(T('Unpublished', '已取消发布')); close(true); }
          catch (x) { box.querySelector('#pbdErr').textContent = x.message; }
        });
      });
      done.then(() => test?.stop());
    }

    // Personal access tokens: let Claude Code, Cursor or Codex publish here through the Playbook MCP (publish_to_playbook).
    // the public name on published games and leaderboards (new accounts start as "Player XXXX", never their email)
    function nameDialog() {
      cloud.dialog(`<h2>${T('Display name', '显示名')}</h2>
        <p class="pbd-p">${T('Shown on games you publish and on leaderboards. Your email is never shown.', '会显示在你发布的游戏和排行榜上。你的邮箱不会公开。')}</p>
        <form class="pbd-form" id="nmForm"><label class="pbd-l" for="nmIn">${T('Name', '名称')}</label><div class="pbd-row"><input id="nmIn" maxlength="30" minlength="2" required value="${esc(cloud.user?.name || '')}" autocomplete="nickname"><button class="btn btn-accent" type="submit">${T('Save', '保存')}</button></div></form>
        <p class="pbd-err" id="nmErr" role="alert"></p>`,
      (box, close) => {
        const inp = box.querySelector('#nmIn'); setTimeout(() => { inp.focus(); inp.select(); }, 50);
        box.querySelector('#nmForm').addEventListener('submit', async e => {
          e.preventDefault(); box.querySelector('#nmErr').textContent = '';
          try { await cloud.getJSON('/api/me', { method: 'PATCH', body: { name: inp.value } }); await cloud.refresh(); drawAcct(); host.toast(T('Name saved', '已保存')); close(true); }
          catch (x) { box.querySelector('#nmErr').textContent = x.message; }
        });
      });
    }
    async function tokensDialog() {
      const when = t => t ? new Date(t).toLocaleDateString() : T('never', '从未');
      const cfg = tk => JSON.stringify({ mcpServers: { playbook: { command: 'npx', args: ['-y', 'github:rexgu9911/playbook-mcp'], env: { PLAYBOOK_TOKEN: tk, PLAYBOOK_CREATE_API: host.api } } } }, null, 2);
      cloud.dialog(`<h2>${T('Access tokens', '访问令牌')}</h2>
        <p class="pbd-p">${T('Let your coding agent publish games here: the Playbook MCP has a publish_to_playbook tool. A token can only publish and list your games. It cannot spend credits or change your account, and you can revoke it anytime.', '让你的编程 agent 把游戏发布到这里：Playbook MCP 有一个 publish_to_playbook 工具。令牌只能发布和列出你的游戏，不能花 credits，也不能改账号，随时可以撤销。')}</p>
        <form class="pbd-form pbd-tk-new" id="tkNew"><label class="pbd-l" for="tkName">${T('Name', '名称')}</label><div class="pbd-row"><input id="tkName" maxlength="40" placeholder="${T('e.g. Claude Code on my laptop', '比如：笔记本上的 Claude Code')}"><button class="btn btn-accent" type="submit">${T('Make a token', '生成令牌')}</button></div></form>
        <div id="tkOnce" hidden></div>
        <div class="pbd-led" id="tkList"></div>
        <p class="pbd-err" id="tkErr" role="alert"></p>`,
      (box) => {
        const err = m => { box.querySelector('#tkErr').textContent = m || ''; };
        const draw = async () => {
          let rows = []; try { rows = (await cloud.getJSON('/api/me/tokens')).tokens; } catch (e) { err(e.message); }
          box.querySelector('#tkList').innerHTML = rows.length ? rows.map(r => `<div><span><b data-noi18n>${esc(r.name)}</b><small><code data-noi18n>${esc(r.prefix)}…</code> · ${T('made', '创建于')} ${when(r.created)} · ${T('last used', '上次使用')} ${when(r.lastUsed)}</small></span><button class="link" data-revoke="${esc(r.id)}">${T('Revoke', '撤销')}</button></div>`).join('') : `<p class="muted small">${T('No tokens yet.', '还没有令牌。')}</p>`;
        };
        box.querySelector('#tkNew').addEventListener('submit', async e => {
          e.preventDefault(); err('');
          try {
            const j = await cloud.getJSON('/api/me/tokens', { method: 'POST', body: { name: box.querySelector('#tkName').value.trim() } });
            const once = box.querySelector('#tkOnce'); once.hidden = false;
            once.innerHTML = `<div class="pbd-once"><b>${T('Copy it now. It is shown only once.', '现在就复制，它只显示这一次。')}</b><div class="cmd"><code data-noi18n>${esc(j.token)}</code><button class="copy" data-cp="tok">${T('Copy', '复制')}</button></div><span>${T('Add it to your MCP client config (never paste it into a chat):', '把它加进 MCP 客户端的配置里（不要贴进对话）：')}</span><pre data-noi18n>${esc(cfg(j.token))}</pre><button class="link" data-cp="cfg">${T('Copy the config', '复制配置')}</button></div>`;
            once.querySelector('[data-cp="tok"]').addEventListener('click', () => host.copy?.(j.token));
            once.querySelector('[data-cp="cfg"]').addEventListener('click', () => host.copy?.(cfg(j.token)));
            box.querySelector('#tkName').value = ''; draw();
          } catch (x) { err(x.message); }
        });
        box.querySelector('#tkList').addEventListener('click', async e => {
          const b = e.target.closest('[data-revoke]'); if (!b) return;
          if (b.dataset.sure !== '1') { b.dataset.sure = '1'; b.textContent = T('Revoke?', '确定撤销?'); return; }
          try { await cloud.req(`/api/me/tokens/${b.dataset.revoke}`, { method: 'DELETE' }); draw(); } catch (x) { err(x.message); }
        });
        draw();
      });
    }

    async function ledgerDialog() {
      let rows = [];
      try { rows = (await cloud.getJSON('/api/me/ledger')).entries; } catch (e) { host.toast(e.message); return; }
      const kind = { trial: T('Welcome credits', '新账号赠送'), topup: T('Top-up', '充值'), charge: T('Generation', '生成'), refund: T('Refund', '退款'), adjust: T('Adjustment', '调整') };
      // "ask before spending" lives here (the spend dialog's "don't ask again" turns it off; this turns it back on).
      // Access tokens for coding agents (tokensDialog) are out of the menu until MCP 0.2.0 ships; they move to the MCP page then.
      cloud.dialog(`<h2>${T('Credit history', 'credits 记录')}</h2><p class="pbd-bal">${T('Balance', '余额')}: <b>${cloud.user.balance}</b> credits</p>
        <label class="pbd-ask"><input type="checkbox" data-ask-dlg ${cloud.askOn() ? 'checked' : ''}> ${T('Ask before spending credits', '花 credits 前先问我')}</label>
        <div class="pbd-led">${rows.length ? rows.map(r => `<div><span>${esc(kind[r.kind] || r.kind)}<small>${new Date(r.created).toLocaleString()}</small></span><b class="${r.delta > 0 ? 'up' : ''}">${r.delta > 0 ? '+' : ''}${r.delta}</b></div>`).join('') : `<p class="muted">${T('Nothing yet.', '还没有记录。')}</p>`}</div>`,
        box => box.querySelector('[data-ask-dlg]')?.addEventListener('change', e => cloud.setAsk(e.target.checked)));
    }

    // ---------- reference images: one per request, shrunk in the browser; the model sees it with that request only ----------
    const refHTML = (r, slot) => r ? `<span class="cr-ref"><img src="${r.thumb}" alt="${T('Reference image', '参考图')}"><button type="button" class="cr-ref-x" data-ref-x="${slot}" aria-label="${T('Remove the reference image', '移除参考图')}">${icon('x')}</button></span>` : '';
    const drawAtt = () => { const a = $('#crAtt', root); if (!a) return; a.hidden = !st.attach; a.innerHTML = st.attach ? refHTML(st.attach, 'chat') + `<span class="cr-ref-hint">${T('Sent with your next message', '会随下一条消息发送')}</span>` : ''; drawPrice(); };
    async function shrinkImage(file) {
      if (!file || !/^image\//.test(file.type)) throw new Error(T('Pick an image file (PNG, JPEG, WebP or GIF).', '请选择图片文件（PNG、JPEG、WebP 或 GIF）。'));
      if (file.size > 25e6) throw new Error(T('That image is too big. Pick one under 25 MB.', '这张图太大了，请选 25 MB 以内的。'));
      const url = URL.createObjectURL(file);
      try {
        const img = await new Promise((ok, bad) => { const i = new Image(); i.onload = () => ok(i); i.onerror = () => bad(new Error(T('Could not read that image. Try a PNG or JPEG.', '读不了这张图，换成 PNG 或 JPEG 试试。'))); i.src = url; });
        const draw = (max, q) => {
          const k = Math.min(1, max / Math.max(img.naturalWidth, img.naturalHeight)), c = document.createElement('canvas');
          c.width = Math.max(1, Math.round(img.naturalWidth * k)); c.height = Math.max(1, Math.round(img.naturalHeight * k));
          const x = c.getContext('2d'); x.fillStyle = '#16151a'; x.fillRect(0, 0, c.width, c.height); x.drawImage(img, 0, 0, c.width, c.height);
          return c.toDataURL('image/jpeg', q);
        };
        return { data: draw(1280, 0.85), thumb: draw(96, 0.6) };
      } finally { URL.revokeObjectURL(url); }
    }
    async function attach(slot, file) {
      let r; try { r = await shrinkImage(file); } catch (e) { host.toast(e.message); return; }
      if (slot === 'wiz') { const box = $('#crIdea', root); if (box) st.wiz.idea = box.value; st.wiz.ref = r; drawMsgs(); }
      else { st.attach = r; drawAtt(); input.focus(); }
    }
    const fileIn = $('#crFile', root);
    fileIn.addEventListener('change', () => { const f = fileIn.files?.[0]; fileIn.value = ''; if (f) attach(st.attachSlot || 'chat', f); });
    const slotOf = el => el?.closest?.('.cr-idea') ? 'wiz' : el?.closest?.('.cr-box') ? 'chat' : null;
    const imageFile = list => [...(list || [])].find(f => /^image\//.test(f.type));
    root.addEventListener('paste', e => { const slot = slotOf(e.target), f = slot && imageFile(e.clipboardData?.files); if (f) { e.preventDefault(); attach(slot, f); } });
    const isFileDrag = e => [...(e.dataTransfer?.items || [])].some(i => i.kind === 'file');
    root.addEventListener('dragover', e => { if (isFileDrag(e)) e.preventDefault(); });
    root.addEventListener('drop', e => { if (isFileDrag(e) || e.dataTransfer?.files?.length) e.preventDefault(); });
    root.addEventListener('dragover', e => { const slot = slotOf(e.target); if (slot && [...(e.dataTransfer?.items || [])].some(i => i.kind === 'file')) { e.preventDefault(); e.target.closest('.cr-idea,.cr-box').classList.add('drop'); } });
    root.addEventListener('dragleave', e => { e.target.closest?.('.cr-idea,.cr-box')?.classList.remove('drop'); });
    root.addEventListener('drop', e => { const slot = slotOf(e.target); if (!slot) return; e.target.closest('.cr-idea,.cr-box').classList.remove('drop'); const f = imageFile(e.dataTransfer?.files); if (f) { e.preventDefault(); attach(slot, f); } });

    // ---------- assets: the person's own images and sounds; games use them by name through PB_ASSETS ----------
    const A_MAX = 1_000_000, A_TOTAL = 4_000_000, A_COUNT = 30, A_NAME = /^[a-z][a-z0-9_]{0,23}$/;
    const aBytes = a => a.size || Math.round((a.data.length - a.data.indexOf(',') - 1) * 3 / 4);
    const kbs = n => n >= 1e6 ? `${(n / 1e6).toFixed(1)} MB` : `${Math.max(1, Math.round(n / 1e3))} KB`;
    root.insertAdjacentHTML('beforeend', '<div class="cr-amodal" id="crAssets" hidden></div>');
    const aBox = $('#crAssets', root), aFile = $('#crAssetFile', root);
    const readURL = blob => new Promise((ok, bad) => { const r = new FileReader(); r.onload = () => ok(r.result); r.onerror = () => bad(r.error); r.readAsDataURL(blob); });
    const loadImg = src => new Promise((ok, bad) => { const i = new Image(); i.onload = () => ok(i); i.onerror = () => bad(new Error(T('Could not read that image.', '读不了这张图。'))); i.src = src; });
    const audioLen = src => new Promise(ok => { const a = new Audio(); const t = setTimeout(() => ok(null), 4000); a.onloadedmetadata = () => { clearTimeout(t); ok(Number.isFinite(a.duration) ? Math.round(a.duration * 10) / 10 : null); }; a.onerror = () => { clearTimeout(t); ok(null); }; a.preload = 'metadata'; a.src = src; });
    // images and sounds without a size or length (e.g. from a remix) are measured here, for the model's asset list
    async function measureAssets(p) {
      await Promise.all((p.assets || []).map(async a => {
        try { if (a.kind === 'image' && !a.w) { const i = await loadImg(a.data); a.w = i.naturalWidth; a.h = i.naturalHeight; } if (a.kind === 'audio' && !a.dur) a.dur = await audioLen(a.data); } catch {}
      }));
    }
    const nameFor = (file, p) => {
      let n = file.name.replace(/\.[^.]+$/, '').toLowerCase().normalize('NFKD').replace(/[^a-z0-9]+/g, '_').replace(/^_+|_+$/g, '');
      if (!/^[a-z]/.test(n)) n = (file.type.startsWith('audio') ? 'sound' : 'image') + (n ? '_' + n : '');
      n = n.slice(0, 20);
      let out = n, k = 2; while ((p.assets || []).some(a => a.name === out)) out = `${n}_${k++}`;
      return out;
    };
    // Images over 1024 px or 1 MB are shrunk (PNG keeps transparency); small files are kept as they are, so GIFs stay animated.
    async function makeAsset(file, p) {
      const img = /^image\/(png|jpeg|webp|gif)$/.test(file.type), snd = /\.(mp3|ogg|wav|m4a)$/i.test(file.name) || /^audio\/(mpeg|mp3|ogg|wav|x-wav|wave|mp4|x-m4a|m4a)$/.test(file.type);
      if (!img && !snd) throw new Error(T('Upload an image (PNG, JPEG, WebP, GIF) or a sound (MP3, OGG, WAV, M4A).', '请上传图片（PNG、JPEG、WebP、GIF）或音效（MP3、OGG、WAV、M4A）。'));
      if (snd) {
        if (file.size > A_MAX) throw new Error(T('Sounds can be at most 1 MB. Try a shorter clip or an MP3.', '音效最大 1 MB，换短一点的或 MP3 试试。'));
        const mime = { mp3: 'audio/mpeg', ogg: 'audio/ogg', wav: 'audio/wav', m4a: 'audio/mp4' }[(file.name.match(/\.(mp3|ogg|wav|m4a)$/i) || [])[1]?.toLowerCase()] || file.type;
        const data = (await readURL(file)).replace(/^data:[^;]*;/, `data:${mime};`);
        return { name: nameFor(file, p), kind: 'audio', mime, size: file.size, dur: await audioLen(data), data };
      }
      let data = await readURL(file);
      const i = await loadImg(data);
      let w = i.naturalWidth, h = i.naturalHeight;
      if (Math.max(w, h) > 1024 || file.size > A_MAX) {
        const alpha = file.type !== 'image/jpeg';
        for (const max of [1024, 768, 512, 384]) {
          const k = Math.min(1, max / Math.max(i.naturalWidth, i.naturalHeight)), c = document.createElement('canvas');
          c.width = w = Math.max(1, Math.round(i.naturalWidth * k)); c.height = h = Math.max(1, Math.round(i.naturalHeight * k));
          const x = c.getContext('2d'); if (!alpha) { x.fillStyle = '#fff'; x.fillRect(0, 0, w, h); }
          x.drawImage(i, 0, 0, w, h);
          data = c.toDataURL(alpha ? 'image/png' : 'image/jpeg', 0.88);
          if (aBytes({ data }) <= A_MAX) break;
        }
        if (aBytes({ data }) > A_MAX) throw new Error(T('That image is too detailed to fit in 1 MB. Try a smaller one.', '这张图压到 1 MB 以内还是太大，换一张小一点的。'));
      }
      return { name: nameFor(file, p), kind: 'image', mime: data.slice(5, data.indexOf(';')), size: aBytes({ data }), w, h, data };
    }
    async function addAssets(files) {
      const p = st.project || (st.project = newProject());
      p.assets ||= [];
      for (const f of [...files]) {
        if (p.assets.length >= A_COUNT) { host.toast(T(`A project can have at most ${A_COUNT} assets.`, `每个项目最多 ${A_COUNT} 个素材。`)); break; }
        let a; try { a = await makeAsset(f, p); } catch (e) { host.toast(`${f.name}: ${e.message}`); continue; }
        if (p.assets.reduce((t, x) => t + aBytes(x), 0) + a.size > A_TOTAL) { host.toast(T('This project\'s assets would go over 4 MB. Delete some first.', '这个项目的素材会超过 4 MB，先删掉一些。')); break; }
        p.assets.push(a);
      }
      drawAssets(); assetsChanged();
    }
    const assetsChanged = () => { drawFrame(); save(); drawAssetBtn(); root.querySelectorAll('.cr-acount').forEach(el => { el.textContent = assetLabel(); }); };
    const drawAssetBtn = () => { const b = $('[data-act="assets"]', root); if (b) b.dataset.count = st.project?.assets?.length || ''; };
    function removeAsset(name) {
      const p = st.project; if (!p) return;
      const a = p.assets.find(x => x.name === name); if (!a) return;
      p.assets = p.assets.filter(x => x !== a);
      if (a.up) (p.assetsGone ||= []).push(name);
      drawAssets(); assetsChanged();
    }
    function renameAsset(old, to) {
      const p = st.project, a = p?.assets.find(x => x.name === old); if (!a || old === to) return;
      if (!A_NAME.test(to)) { host.toast(T('Names use a–z, 0–9 and _, start with a letter and are at most 24 characters.', '名字只能用 a–z、0–9 和 _，以字母开头，最多 24 个字符。')); drawAssets(); return; }
      if (p.assets.some(x => x.name === to)) { host.toast(T('Another asset already has that name.', '已经有素材用了这个名字。')); drawAssets(); return; }
      if (a.up) (p.assetsGone ||= []).push(old);
      a.name = to; a.up = false; delete a.bad;
      drawAssets(); assetsChanged();
    }
    function drawAssets() {
      if (aBox.hidden) return;
      const list = st.project?.assets || [], used = list.reduce((t, a) => t + aBytes(a), 0);
      aBox.innerHTML = `<div class="cr-asheet" role="dialog" aria-modal="true" aria-labelledby="crAssetsH">
        <div class="cr-ahead"><div><h2 id="crAssetsH">${T('Assets', '素材')}</h2><p>${T('Your own images and sounds for this game. The AI uses them by name: write @name in a message to ask for one.', '这个游戏专用的图片和音效。AI 按名字使用它们：在消息里写 @名字 就能点名要用哪个。')}</p></div><button class="cr-tb" data-a-close aria-label="${T('Close', '关闭')}">${icon('x')}</button></div>
        <button class="cr-adrop" data-a-upload>${icon('upload')}<b>${T('Upload images or sounds', '上传图片或音效')}</b><span>${T('PNG, JPEG, WebP, GIF, MP3, OGG, WAV, M4A · up to 1 MB each · or drop files here', 'PNG、JPEG、WebP、GIF、MP3、OGG、WAV、M4A · 每个最大 1 MB · 也可以把文件拖到这里')}</span></button>
        <div class="cr-ameter"><span>${T(`${list.length} of ${A_COUNT} assets`, `${list.length} / ${A_COUNT} 个素材`)}</span><span>${kbs(used)} / 4 MB</span><i style="--p:${Math.min(100, used / A_TOTAL * 100).toFixed(1)}%"></i></div>
        ${list.length ? `<div class="cr-agrid">${list.map(a => `<div class="cr-acard${a.bad ? ' bad' : ''}">
          ${a.kind === 'image' ? `<div class="cr-aprev"><img src="${esc(a.data)}" alt=""></div>` : `<button class="cr-aprev snd" data-a-play="${esc(a.name)}" aria-label="${T('Play', '播放')} ${esc(a.name)}">${icon('play')}</button>`}
          <input class="cr-aname" value="${esc(a.name)}" data-a-name="${esc(a.name)}" aria-label="${T('Asset name', '素材名字')}" maxlength="24" spellcheck="false" autocomplete="off">
          <span class="cr-ameta">${a.kind === 'image' ? `${a.w && a.h ? `${a.w}×${a.h} · ` : ''}${kbs(aBytes(a))}` : `${a.dur ? `${a.dur} s · ` : ''}${kbs(aBytes(a))}`}${a.bad ? ` · <em>${T('not saved to your account', '没有存进账号')}</em>` : ''}</span>
          <div class="cr-aacts"><button class="link" data-a-use="${esc(a.name)}">${T('Use in chat', '在对话里用')}</button><button class="cr-ax" data-a-del="${esc(a.name)}" aria-label="${T('Delete', '删除')} ${esc(a.name)}">${icon('x')}</button></div>
        </div>`).join('')}</div>` : `<p class="cr-aempty">${T('No assets yet. Upload a character, a background, a coin or a jump sound, then ask the AI to use it.', '还没有素材。上传一个角色、背景、金币或跳跃音效，然后让 AI 用上它。')}</p>`}
        <p class="cr-anote">${T('Only upload images and sounds you made or have the right to use. They are included when you download or publish the game. Renaming an asset doesn’t change game code that already uses the old name.', '只上传你自己做的或有权使用的图片和音效。下载和发布游戏时会一起带上。改名不会自动改掉游戏代码里用到的旧名字。')}</p>
      </div>`;
    }
    // while open the panel sits on <body> (like the site's other dialogs), above the phone's bottom bar
    const openAssets = () => { document.body.append(aBox); aBox.hidden = false; drawAssets(); addEventListener('hashchange', closeAssets, { once: true }); setTimeout(() => $('[data-a-upload]', aBox)?.focus(), 50); };
    const closeAssets = () => { aBox.hidden = true; aBox.innerHTML = ''; root.append(aBox); removeEventListener('hashchange', closeAssets); };
    let aAudio = null;
    aBox.addEventListener('click', e => {
      if (e.target === aBox || e.target.closest('[data-a-close]')) return closeAssets();
      if (e.target.closest('[data-a-upload]')) return aFile.click();
      const d = e.target.closest('[data-a-del]'); if (d) return removeAsset(d.dataset.aDel);
      const pl = e.target.closest('[data-a-play]'); if (pl) { const a = st.project?.assets.find(x => x.name === pl.dataset.aPlay); if (a) { aAudio?.pause(); aAudio = new Audio(a.data); aAudio.play().catch(() => host.toast(T('This browser can\'t play that sound.', '这个浏览器播放不了这个音效。'))); } return; }
      const u = e.target.closest('[data-a-use]'); if (u) {
        closeAssets(); if (isWiz()) { const box = $('#crIdea', root); if (box) { box.value = (box.value.trim() + ' @' + u.dataset.aUse + ' ').trimStart(); box.focus(); } return; }
        input.value = (input.value.trim() + ' @' + u.dataset.aUse + ' ').trimStart(); input.focus(); return;
      }
    });
    aBox.addEventListener('change', e => { const n = e.target.closest('[data-a-name]'); if (n) renameAsset(n.dataset.aName, n.value.trim().toLowerCase()); });
    aBox.addEventListener('keydown', e => { if (e.key === 'Escape') closeAssets(); if (e.key === 'Enter' && e.target.matches('[data-a-name]')) e.target.blur(); });
    aBox.addEventListener('dragover', e => { if ([...(e.dataTransfer?.items || [])].some(i => i.kind === 'file')) { e.preventDefault(); $('.cr-adrop', aBox)?.classList.add('drop'); } });
    aBox.addEventListener('dragleave', e => { if (!aBox.contains(e.relatedTarget)) $('.cr-adrop', aBox)?.classList.remove('drop'); });
    aBox.addEventListener('drop', e => { e.preventDefault(); if (e.dataTransfer?.files?.length) addAssets(e.dataTransfer.files); });
    aFile.addEventListener('change', () => { const f = [...(aFile.files || [])]; aFile.value = ''; if (f.length) addAssets(f); });

    // ---------- events ----------
    $('#crForm', root).addEventListener('submit', e => { e.preventDefault(); const t = input.value.trim(); if (!t) return input.focus(); if (st.busy) return; generate(t, { image: st.attach, onStart: () => { input.value = ''; } }); });
    input.addEventListener('keydown', e => { if (e.key === 'Enter' && (e.metaKey || e.ctrlKey)) { e.preventDefault(); $('#crForm', root).requestSubmit(); } });
    $('#crModel', root).addEventListener('change', e => { st.model = e.target.value; try { localStorage.setItem('pb-create-model', st.model); } catch {} drawPrice(); if (app.classList.contains('wiz')) drawMsgs(); });
    root.addEventListener('change', e => { if (e.target.matches('[data-ask]')) cloud?.setAsk(e.target.checked); });
    root.addEventListener('click', async e => {
      const at = e.target.closest('[data-attach]'); if (at) { st.attachSlot = $('#crIdea', root) ? 'wiz' : at.dataset.attach; fileIn.click(); return; }   // during the wizard every image button attaches to the idea
      const rx = e.target.closest('[data-ref-x]'); if (rx) { if (rx.dataset.refX === 'wiz') { const box = $('#crIdea', root); if (box) st.wiz.idea = box.value; st.wiz.ref = null; drawMsgs(); } else { st.attach = null; drawAtt(); } return; }
      const s = e.target.closest('[data-starter]'); if (s) { const box = $('#crIdea', root) || input; box.value = s.dataset.starter; box.focus(); return; }
      // a genre card fills in its written prompt; the person can edit it before planning
      const gn = e.target.closest('[data-genre]');
      if (gn) { const g = host.genres.find(x => x.id === gn.dataset.genre), box = $('#crIdea', root); if (g && box) { box.value = T(g.prompt[0], g.prompt[1]); if (st.wiz) st.wiz.idea = box.value; box.focus(); $$('[data-genre]', root).forEach(x => x.classList.toggle('on', x === gn)); host.track('create/genre', g.id, true); } return; }
      // the first-game tip's change ideas go into the chat box; nothing is sent until the person sends it
      const tr = e.target.closest('[data-try]'); if (tr) { input.value = tr.dataset.try; input.focus(); return; }
      // first-game rating: counted on the server (counts only), remembered in the chat so it's asked once
      const rb = e.target.closest('[data-rate]');
      if (rb) {
        const tip = [...(st.project?.messages || [])].reverse().find(m => m.role === 'tip' && !m.rated);
        if (tip) { tip.rated = +rb.dataset.rate; drawMsgs(); save(); }
        cloud?.req('/api/metrics/rate', { method: 'POST', body: { score: +rb.dataset.rate } }).catch(() => {});
        return;
      }
      const wz = e.target.closest('[data-wiz]'); if (wz) { const [k, v] = wz.dataset.wiz.split(':'); st.wiz[k] = v; go(1); return; }
      if (e.target.closest('[data-wiz-back]')) { if (/^q\d$/.test(st.wiz.step) && st.wiz.step === 'q0') { st.wiz.step = 'idea'; drawMsgs(); } else go(-1); return; }
      if (e.target.closest('[data-wiz-start]')) { startPlanning(); return; }
      if (e.target.closest('[data-wiz-skip]')) { buildFromWizard(true); return; }
      const wa = e.target.closest('[data-wiz-ans]'); if (wa) { const [i, j] = wa.dataset.wizAns.split(':').map(Number); st.wiz.answers[i] = j; go(1); return; }
      if (e.target.closest('[data-wiz-defaults]')) { st.wiz.plan.questions.forEach((q, i) => { if (st.wiz.answers[i] == null) st.wiz.answers[i] = q.recommended; }); st.wiz.step = 'style'; drawMsgs(); return; }
      const ws = e.target.closest('[data-wiz-style]'); if (ws) { st.wiz.style = +ws.dataset.wizStyle; go(1); return; }
      if (e.target.closest('[data-wiz-build]')) { buildFromWizard(false); return; }
      const rc = e.target.closest('[data-recipe]'); if (rc) { if (st.busy) { host.toast(T('Wait for the current generation to finish, or stop it first.', '先等这次生成结束，或者先停止它。')); return; } const r = host.recipes.find(x => x.id === rc.dataset.recipe); try { const html = await (await fetch(r.src)).text(); st.project = newProject(); st.project.title = r.title; st.project.versions.push({ html, summary: `Started from the Gamie template ${r.title}.`, prompt: `Template: ${r.title}`, at: Date.now(), model: 'recipe', credits: 0 }); st.project.messages.push({ role: 'ai', text: `${T('Started from the Gamie template ', '从 Gamie 模板开始：')}${r.title}`, v: 0 }); st.cur = 0; drawAll(); save(); setView('game'); } catch { host.toast(T('Could not load that template', '无法加载这个模板')); } return; }
      const g = e.target.closest('[data-goto]'); if (g) { st.cur = +g.dataset.goto; st.fixStreak = 0; ensureHtml().then(() => { drawMsgs(); drawVersions(); drawFrame(); drawPrice(); drawTune(); setView('game'); }); return; }
      const tb = e.target.closest('[data-tab]'); if (tb) { setView(tb.dataset.tab); return; }
      const op = e.target.closest('[data-open]'); if (op) {
        if (st.busy) { host.toast(T('Wait for the current generation to finish, or stop it first.', '先等这次生成结束，或者先停止它。')); return; }   // the running generation belongs to this project; switching would lose its result
        const item = st.list.find(x => x.id === op.dataset.open);
        $('#crProjects', root).hidden = true; $('#crProjBtn', root).setAttribute('aria-expanded', 'false');
        if (item?.remote) { try { await openCloud(item.id); } catch (x) { host.toast(x.message); } }
        else { const p = (await DB.all()).find(x => x.id === op.dataset.open); if (p) open(p); }
        return;
      }
      const dl = e.target.closest('[data-del]'); if (dl) {
        if (st.busy) { host.toast(T('Wait for the current generation to finish, or stop it first.', '先等这次生成结束，或者先停止它。')); return; }
        if (dl.dataset.confirm !== '1') { dl.dataset.confirm = '1'; dl.textContent = T('Delete?', '删除?'); return; }
        const item = st.list.find(x => x.id === dl.dataset.del);
        if (item?.remote) { try { await cloud.req(`/api/projects/${item.id}`, { method: 'DELETE' }); } catch (x) { host.toast(x.message); return; } }
        await DB.del(dl.dataset.del);
        if (st.project?.id === dl.dataset.del) { st.project = null; st.cur = -1; st.wiz = newWiz(); drawAll(); }
        drawProjects(); return;
      }
      if (!e.target.closest('.cr-projects') && !e.target.closest('#crProjBtn')) { $('#crProjects', root).hidden = true; $('#crProjBtn', root).setAttribute('aria-expanded', 'false'); }
      if (e.target.closest('#crProjBtn')) { const box = $('#crProjects', root), on = box.hidden; box.hidden = !on; e.target.closest('#crProjBtn').setAttribute('aria-expanded', on); if (on) drawProjects(); return; }
      const a = e.target.closest('[data-act]')?.dataset.act; if (!a) return;
      if (a === 'new') { if (st.busy) return; $('#crProjects', root).hidden = true; st.project = null; st.cur = -1; st.wiz = newWiz(); st.attach = null; drawAtt(); drawAll(); }
      if (a === 'resume') { const p = st.project, j = p && jobs.get(p.id); if (j && !st.busy) { p.messages = p.messages.filter(m => !m.pending); resumeJob(p, j); } else host.toast(T('That generation is no longer running. Try again.', '那次生成已经不在运行了，请再试一次。')); return; }
      if (a === 'topup-resume') { topUpAndContinue(); return; }
      if (a === 'retry' && st.lastReq) generate(st.lastReq.prompt, { error: st.lastReq.error, retry: true, image: st.lastReq.image });
      if (a === 'notify') { toggleNotify(e.target.closest('[data-act]')); return; }
      if (a === 'stop' && st.busy) { const j = st.busy.job; st.busy.ctl.abort(); if (j) apiReq(`/api/generate/${j}/stop`, { method: 'POST' }).catch(() => {}); }
      if (a === 'restart') drawFrame();
      if (a === 'undo' && st.cur > 0) { st.cur--; st.fixStreak = 0; ensureHtml().then(() => { drawMsgs(); drawVersions(); drawFrame(); drawPrice(); drawTune(); host.toast(T('Back to v', '已回到 v') + (st.cur + 1)); }); }
      if (a === 'assets') { openAssets(); return; }
      if (a === 'tune') { st.tune = !st.tune; e.target.closest('button').setAttribute('aria-pressed', st.tune); drawTune(); }
      if (a === 'code') { const c = $('#crCode', root), on = c.hidden; c.hidden = !on; frameBox.hidden = on; e.target.closest('button').setAttribute('aria-pressed', on); }
      if (a === 'full') { const el = $('.cr-stage', root); (el.requestFullscreen || el.webkitRequestFullscreen)?.call(el); }
      if (a === 'download') { const v = ver(); if (!v) return; const b = new Blob([withAssets(v.html, st.project)], { type: 'text/html' }), u = URL.createObjectURL(b), l = document.createElement('a'); l.href = u; l.download = `${slug(st.project.title)}-v${st.cur + 1}.html`; document.body.append(l); l.click(); l.remove(); setTimeout(() => URL.revokeObjectURL(u), 3000); host.track('create/download', '', true); }
      if (a === 'publish') publishDialog();
      if (a === 'fix' && st.err) { const m = st.err; hideErr(); generate('', { error: m }); }
      if (a === 'dismiss') hideErr();
      if (a === 'signin') { if (await cloud?.signIn()) { await moveLocal(); drawProjects(); } }
      if (a === 'topup') cloud?.topUp();
      if (a === 'ledger') ledgerDialog();
      if (a === 'tokens') { $('.cr-menu', root)?.removeAttribute('open'); tokensDialog(); }
      if (a === 'name') { $('.cr-menu', root)?.removeAttribute('open'); nameDialog(); }
      if (a === 'signout') { await cloud?.signOut(); }
    });
    const onMsg = e => {
      const f = $('iframe', frameBox);
      if (!root.isConnected) return removeEventListener('message', onMsg);
      if (f && e.source === f.contentWindow && e.data && typeof e.data.__pbErr === 'string' && !st.err) showErr(e.data.__pbErr);
      // the game saves progress through the Gamie SDK: in the studio, saves last until the page is reloaded
      if (f && e.source === f.contentWindow && e.data && e.data.__pbGame === 'save' && typeof e.data.data === 'string') st.save = e.data.data;
      if (f && e.source === f.contentWindow && e.data && e.data.__pbGame === 'load' && typeof e.data.id === 'string') { try { f.contentWindow.postMessage({ __pbReply: e.data.id, data: st.save ?? null }, '*'); } catch {} }
      // the game reported a score through the Gamie SDK: once published, it goes on the game's leaderboard
      if (f && e.source === f.contentWindow && e.data && (e.data.__pbGame === 'gameOver' || e.data.__pbGame === 'score') && typeof e.data.score === 'number' && Date.now() - (st.scoreAt || 0) > 4000) {
        st.scoreAt = Date.now();
        host.toast(host.zh ? `排行榜已接通：游戏上报了 ${e.data.score} 分。发布后会进入这款游戏的排行榜。` : `Leaderboard works: the game reported a score of ${e.data.score}. Once published, scores go on its leaderboard.`);
      }
    };
    addEventListener('message', onMsg);

    // ---------- start: models and account from the server, then a project ----------
    (async () => {
      drawAcct();
      let h = null;
      try { h = cloud ? await cloud.ready : await (await fetch(`${host.api}/api/health`)).json(); } catch {}
      st.models = h?.models || []; st.real = !!h?.real; if (h?.credit) st.credit = { ...st.credit, ...h.credit };
      const sel = $('#crModel', root);
      if (!st.models.length) {
        sel.innerHTML = '<option>Offline</option>'; sel.disabled = true; $('#crSend', root).disabled = true;
        $('#crMode', root).textContent = host.tr('Studio server offline');
      } else {
        let saved = null; try { saved = localStorage.getItem('pb-create-model'); } catch {}
        const auto = hasAuto();
        // short hints in the model menu (Opus is the default through Auto; Fable costs about 2.4× more per game and looks best)
        const TAG = { 'claude-fable-5-2': T('best quality', '效果最好'), 'claude-opus-5-5': T('balanced', '均衡'), 'claude-sonnet-5-5': T('fast, cheap', '快、便宜') };
        st.model = (saved === 'auto' && auto) || st.models.some(m => m.id === saved) ? saved : auto ? 'auto' : (st.models.find(m => m.id === 'claude-opus-5-5') || st.models[0]).id;
        sel.innerHTML = (auto ? `<option value="auto" ${st.model === 'auto' ? 'selected' : ''} title="${T('Opus 5.5 for new games, Sonnet 5.5 for changes', '新游戏用 Opus 5.5，修改用 Sonnet 5.5')}">${T('Auto (recommended)', '自动（推荐）')}</option>` : '')
          + st.models.map(m => `<option value="${esc(m.id)}" ${m.id === st.model ? 'selected' : ''}>${esc(m.label)}${TAG[m.id] ? ' · ' + TAG[m.id] : ''}</option>`).join('');
        $('#crMode', root).textContent = host.tr(st.real ? '' : 'Demo mode');
      }
      drawAcct();
      // a game started from the prompt box on #/create: go straight to planning (when it is free) or to the idea step
      let seed = null; try { seed = JSON.parse(sessionStorage.getItem('pb-create-seed') || 'null'); sessionStorage.removeItem('pb-create-seed'); } catch {}
      if (seed?.idea && st.models.length) {
        st.project = null; st.cur = -1;
        st.wiz = { ...newWiz(), platform: seed.platform || 'both', orientation: seed.platform === 'computer' ? '' : (seed.orientation || 'portrait'), mode: seed.mode || 'arcade', idea: String(seed.idea).slice(0, 4000), step: 'idea', ...(seed.ref?.data && seed.ref?.thumb ? { ref: { data: String(seed.ref.data), thumb: String(seed.ref.thumb) } } : {}) };
        drawAll(); host.apply?.(root);
        if (!estimate('plan')) startPlanning();
        return;
      }
      if (host.open && cloud?.user) { try { await openCloud(host.open); host.apply?.(root); return; } catch (e) { host.toast(e.message); } }
      let first = null;
      if (cloud?.user) { try { const r = (await cloud.getJSON('/api/projects')).projects; if (r[0]) first = await openCloud(r[0].id).catch(() => null); } catch {} }
      if (!first) { const list = (await DB.all()).filter(p => !cloud?.user || !p.cloud).sort((a, b) => b.updated - a.updated); const want = host.open && list.find(p => p.id === host.open); if (want || list[0]) open(want || list[0]); else drawAll(); }
      host.apply?.(root);
    })();
  }

  window.PB_CREATE = { mount, _test: { withProbe, DB } };
})();
