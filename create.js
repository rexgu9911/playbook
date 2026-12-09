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
function eng(){try{var t=window.__GAMIE_TEST__;if(!t||!t.snapshot)return null;return document.querySelector('.gm-load')?0:t.snapshot().frame}catch(e){return null}}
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
if(d.__pbCmd==='report'){var rp=null,og={};try{var tb=window.__GAMIE_TEST__;if(tb&&tb.report)rp=JSON.parse(JSON.stringify(tb.report()))}catch(x){}try{performance.getEntriesByType('resource').forEach(function(r){try{var u=new URL(r.name);if(/^https?:$/.test(u.protocol))og[u.origin]=1}catch(x){}})}catch(x){}P.postMessage({__pbProbe:d.id,report:rp,origins:Object.keys(og),vw:[innerWidth,innerHeight]},'*');return}
if(d.__pbCmd==='probe'){raf.call(window,function(){var o=snap(d.w||640),out={__pbProbe:d.id,errs:errs,frames:frames,eng:eng(),types:Object.keys(types),canvas:!!big(),text:((document.body&&document.body.innerText)||'').trim().length,nodes:document.body?document.body.getElementsByTagName('*').length:0,look:look(o),rc:(function(){var c=big();if(!c)return null;var r=c.getBoundingClientRect();return[r.left/innerWidth,r.top/innerHeight,r.width/innerWidth,r.height/innerHeight]})()};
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
    check: '<path d="M5 12.5 10 17.5 19 7"/>',
    send: '<path d="M5 12h14M13 6l6 6-6 6"/>',
    image: '<rect x="3" y="4" width="18" height="16" rx="2.5"/><circle cx="9" cy="10" r="1.8"/><path d="m21 16-5-5-9 9"/>',
    x: '<path d="M6 6l12 12M18 6 6 18"/>',
    assets: '<path d="m12 3 9 4.5-9 4.5-9-4.5z"/><path d="m3 12 9 4.5 9-4.5M3 16.5 12 21l9-4.5"/>',
    play: '<path d="M8 5.5v13l11-6.5z"/>',
    upload: '<path d="M21 15v4a2 2 0 0 1-2 2H5a2 2 0 0 1-2-2v-4M17 8l-5-5-5 5M12 3v12"/>',
    history: '<path d="M3 12a9 9 0 1 0 2.6-6.4L3 8"/><path d="M3 3v5h5M12 7.5V12l3 2"/>',
    back: '<path d="m15 18-6-6 6-6"/>',
    target: '<circle cx="12" cy="12" r="7"/><circle cx="12" cy="12" r="1.6"/><path d="M12 2v3M12 19v3M2 12h3M19 12h3"/>',
  };
  const icon = k => `<svg class="ico" viewBox="0 0 24 24" aria-hidden="true">${ICONS[k] || ''}</svg>`;

  function mount(root, host) {
    const { esc } = host, cloud = host.cloud, T = (en, cn) => (host.zh ? cn : en);
    // ids from before the model menu (2026-12-09), as saved in this browser and in old versions
    // ('auto' is the menu's Auto row again since 2026-12-09: the server picks the model, and each result names it)
    const OLD_IDS = { standard: 'gpt-6.2-sol', strong: 'gpt-6.2-astra', 'standard-b': 'kimi-k3.1-pro' };
    // the server's answers that mean "this model can't run, pick another" (worker index.ts payer, gen.ts errorCode)
    const MODEL_CODES = ['model_unavailable', 'model_region', 'unknown_model'];
    // short: a "Pick another model" link follows, so the sentence that says so is left out
    const unavailText = (d, short) => {
      const name = modelName(d?.model) || T('This model', '这个模型');
      const [en, zh] = d?.code === 'model_region' ? [`${name} isn’t offered in your region.`, `你所在的地区用不了 ${name}`]
        : d?.code === 'unknown_model' ? ['That model isn’t on the menu any more.', '这个模型已经不在菜单上了']
        : /busy/i.test(d?.msg || d?.error || '') ? [`${name} is busy right now. Try again in a minute${short ? '.' : ', or pick another model.'}`, `${name} 现在很忙，一分钟后再试${short ? '。' : '，或者换一个模型。'}`]
        : [`${name} is unavailable right now.`, `${name} 现在用不了`];
      return short || /busy/i.test(d?.msg || d?.error || '') ? T(en, zh.replace(/[^。]$/, '$&。')) : T(`${en} Pick another model.`, `${zh}，换一个模型吧。`);
    };
    // a model the server just said can't run is greyed out on the menu until the page is reloaded (a busy one stays pickable)
    const markOut = d => { const m = st.models.find(x => x.id === d?.model); if (m && d?.code !== 'unknown_model' && !/busy/i.test(d?.msg || d?.error || '')) m.available = false; };
    const st = { models: [], real: false, model: 'mock', fixModel: null, project: null, cur: -1, busy: null, err: '', view: 'game', list: [], credit: { usd: 0.01, markup: 2, freeFixes: 2, mock: 0 }, fixStreak: 0, fresh: -1, frameAt: 0, fixCheck: -1, tune: false, sync: Promise.resolve(), syncErr: '' };
    const tool = (act, ic, label, extra = '') => `<button type="button" class="s3-ic" data-act="${act}" aria-label="${label}" data-tip="${label}" ${extra}>${icon(ic)}</button>`;
    // Studio v3 (DESIGN.md v6 §7.2–7.3, prototype p9-studio): say → see → play. One thing owns the stage at a time:
    // the start box, the game card, the waiting room, or the game itself with a dock under it for changes.
    // The chat is the History drawer; Tune is a drawer too. app.dataset.mode says which screen is up (CSS shows it).
    root.innerHTML = `
      <div class="s3" data-mode="start">
        <header class="s3-top">
          <div class="s3-top-l">
            <a class="s3-ic s3-back" href="#/" aria-label="${T('Back', '返回')}">${icon('back')}</a>
            <button class="cr-proj" id="crProjBtn" aria-expanded="false" aria-haspopup="true"><span class="cr-proj-k">${T('Project', '项目')}</span><span class="cr-proj-t" id="crTitle" data-noi18n>${T('New game', '新游戏')}</span>${icon('chev')}</button>
            ${tool('new', 'plus', T('New game', '新游戏'))}
            <span class="cr-sync" id="crSync"></span>
            <div class="cr-projects" id="crProjects" hidden></div>
          </div>
          <div class="s3-top-r">
            ${tool('history', 'history', T('History', '历史'), 'id="crHistBtn" aria-expanded="false" hidden')}
            <div class="cr-acct" id="crAcct"></div>
            <button class="s3-pub" data-act="publish" id="crPub">${T('Publish', '发布')}</button>
          </div>
        </header>
        <section class="s3-stage">
          <div class="s3-view" id="crView"></div>
          <div class="s3-play">
            <div class="s3-frame" id="crFrameWrap">
              <div class="cr-frame" id="crFrame"></div>
              <pre class="cr-code" id="crCode" hidden data-noi18n></pre>
              <div class="s3-tools">
                ${tool('restart', 'restart', T('Restart the game', '重新开始'))}
                ${tool('phone', 'phone', T('Phone view', '手机视图'), 'aria-pressed="false"')}
                ${tool('code', 'code', T('Show the code', '查看代码'), 'aria-pressed="false"')}
                ${tool('download', 'download', T('Download HTML', '下载 HTML'))}
                ${tool('full', 'full', T('Full screen', '全屏'))}
              </div>
              <div class="s3-point" id="crPoint" hidden><span>${T('Click the part of the game you want to change', '点一下游戏里你想改的地方')}</span></div>
              <span class="s3-pin" id="crPin" hidden aria-hidden="true"></span>
              <div class="s3-ready" id="crReady" hidden></div>
              <div class="s3-rate" id="crRate" hidden></div>
              <div class="cr-err s3-err" id="crErr" hidden><span id="crErrText" data-noi18n></span><button class="s3-btn" data-act="fix" id="crFixBtn">${T('Fix it', '修复')}</button><button class="s3-btn ghost" data-act="back" id="crBackBtn" hidden></button><button class="s3-ic sm" data-act="dismiss" aria-label="${T('Dismiss', '关闭')}">${icon('x')}</button></div>
            </div>
          </div>
          <div class="s3-dock" id="crDock">
            <div class="s3-meta"><div class="s3-vers" id="crVer" aria-label="${T('Versions', '版本')}"></div><span class="s3-fine" id="crFine"></span></div>
            <div class="s3-work" id="crBuild" hidden></div>
            <div class="s3-note" id="crNote" hidden></div>
            <div class="s3-chips" id="crChips"></div>
            <form class="s3-box" id="crForm">
              ${tool('point', 'target', T('Point at something to change it', '指一下要改的地方'), 'id="crPointBtn" aria-pressed="false"')}
              <span class="s3-spot" id="crSpot" hidden></span>
              <div class="cr-att" id="crAtt" hidden></div>
              <textarea id="crIn" rows="1" maxlength="4000" placeholder="${T('Make it harder, add a boss…', '难一点、加一个 Boss……')}" aria-label="${T('Describe what to change', '描述要怎么改')}"></textarea>
              <div class="s3-add">
                ${tool('addmenu', 'plus', T('Add an image or a sound', '添加图片或音效'), 'aria-expanded="false" aria-haspopup="true"')}
                <div class="s3-addm" id="crAddMenu" hidden><button type="button" data-attach="chat">${icon('image')}<span>${T('Reference image for this change', '这次修改的参考图')}</span></button><button type="button" data-act="assets">${icon('assets')}<span class="cr-acount">${T('Use my own images and sounds', '用我自己的图片和音效')}</span></button></div>
              </div>
              ${tool('tune', 'tune', T('Tune (free)', '调参（免费）'), 'id="crTuneBtn" aria-pressed="false" hidden')}
              <span class="s3-mslot" id="crMSlot"><span class="s3-model"><button type="button" class="s3-mbtn" id="crModel" aria-haspopup="listbox" aria-expanded="false" aria-controls="crMMenu" title="${T('Choose the AI model', '选择 AI 模型')}">${icon('spark')}<span class="s3-mname" data-noi18n>…</span>${icon('chev')}</button></span></span>
              <button class="s3-send" type="submit" id="crSend" aria-label="${T('Send', '发送')}">${icon('send')}</button>
            </form>
          </div>
          <aside class="s3-drawer left" id="crHist" aria-label="${T('History', '历史')}"><header><b>${T('History', '历史')}</b>${tool('close-d', 'x', T('Close', '关闭'))}</header><div class="cr-msgs s3-in" id="crMsgs" aria-live="polite"></div></aside>
          <aside class="s3-drawer right" id="crTuneD" aria-label="${T('Tune', '调参')}"><header><b>${T('Tune', '调参')} · <span class="s3-free">${T('free', '免费')}</span></b>${tool('close-d', 'x', T('Close', '关闭'))}</header><div class="s3-in" id="crTune"></div></aside>
          <input type="file" id="crFile" accept="image/png,image/jpeg,image/webp,image/gif,image/*" hidden>
          <div class="s3-mback" id="crMBack" hidden></div>
          <div class="s3-mmenu" id="crMMenu" role="dialog" aria-label="${T('AI model', 'AI 模型')}" hidden></div>
          <input type="file" id="crAssetFile" accept="image/png,image/jpeg,image/webp,image/gif,audio/mpeg,audio/ogg,audio/wav,audio/mp4,audio/x-m4a,.mp3,.ogg,.wav,.m4a" multiple hidden>
        </section>
      </div>`;
    // the model menu floats over everything (position: fixed): kept outside the stage, whose overflow is hidden, so focusing
    // a row can't scroll the stage sideways
    root.append($('#crMBack', root), $('#crMMenu', root));
    const msgs = $('#crMsgs', root), input = $('#crIn', root), frameBox = $('#crFrame', root), app = $('.s3', root), view = $('#crView', root);
    const grow = () => { input.style.height = 'auto'; input.style.height = Math.min(input.scrollHeight, 132) + 'px'; };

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
    // which screen owns the stage: start → planning → card (before any project), then wait → play (or fail)
    const modeOf = () => isWiz() ? (st.wiz.step === 'planning' ? 'planning' : st.wiz.plan && st.wiz.step === 'card' ? 'card' : 'start')
      : ver() ? 'play' : st.busy ? 'wait' : 'fail';
    // The genre crew member for this game (DESIGN.md v6 §3): the home's genre choice, else words in the plan or the idea.
    const GENRE_CREW = { racing: 'racer', driving: 'cabby', shooter: 'ops', platformer: 'hopper', puzzle: 'blocks', rhythm: 'beat' };
    const CREW_RX = [['racer', /rac|kart|drift|赛车/i], ['cabby', /driv|taxi|出租|驾驶/i], ['ops', /shoot|shmup|blast|gun|射击/i], ['beat', /rhythm|beat|music|dance|节奏|音乐/i], ['blocks', /puzzl|match|tile|merge|sokoban|解谜|消除|拼图/i], ['hopper', /platform|jump|hop|跳/i]];
    const CREW_COL = { gamie: '#FF5A1F', racer: '#FF3D57', cabby: '#FFC43D', ops: '#8EA4BE', hopper: '#7BD23C', blocks: '#3DA5FF', beat: '#F052C8' };
    const crewOf = () => {
      const w = st.wiz, g = GENRE_CREW[w?.genre]; if (g && isWiz()) return g;
      const txt = [isWiz() ? w?.plan?.genre : '', st.project?.plan?.match(/^Genre: (.*)$/m)?.[1], isWiz() ? w?.idea : st.project?.plan?.match(/^Idea: (.*)$/m)?.[1]].filter(Boolean).join(' ');
      return (CREW_RX.find(([, rx]) => rx.test(txt)) || [g || 'gamie'])[0];
    };
    const crew = (state = '', id = crewOf()) => host.crew ? host.crew(id, 's3-crew', state) : '';
    // type glow (DESIGN.md: .glow + --c): the crew colour of the game's genre, neutral grey when there is none
    const glowOf = () => { const id = crewOf(); return id === 'gamie' ? '#707078' : CREW_COL[id]; };
    // the brand's three pixel blocks (kit.css .px3): the one "working" motif across the site
    const PX3 = '<span class="px3" aria-hidden="true"><i></i><i></i><i></i></span>';
    // where it plays and how a run works, in our own words (the plan's words stay as written)
    const PLAT = () => [['both', T('Phone and computer', '手机和电脑')], ['computer', T('Computer', '电脑')], ['phone-portrait', T('Phone, held upright', '手机竖屏')], ['phone-landscape', T('Phone, sideways', '手机横屏')]];
    const MODES = () => [['arcade', T('Arcade', '街机'), T('one run, one high score', '一局一个最高分')], ['levels', T('Levels', '关卡'), T('1 to 3 stars each, progress saved', '每关 1 到 3 星，进度会保存')]];
    const platKey = w => w.platform === 'phone' ? `phone-${w.orientation === 'landscape' ? 'landscape' : 'portrait'}` : (w.platform || 'both');
    const platName = w => (PLAT().find(x => x[0] === platKey(w)) || [, ''])[1];
    const modeName = w => (MODES().find(x => x[0] === w.mode) || MODES()[0])[1];
    // "Platformer · Painted · Phone and computer" under the game's name (wait room), from the card or the saved plan
    const tagLine = () => {
      const w = st.wiz, pl = st.project?.plan || '', fresh = w?.plan && w.plan.title === st.project?.title;
      const g = (fresh ? w.plan.genre : '') || pl.match(/^Genre: (.*)$/m)?.[1];
      const s = (fresh && w.style > -1 ? w.plan.styles[w.style]?.name : '') || pl.match(/^Art direction: ([^:\n]*)/m)?.[1];
      // a saved setup holds the English labels ("Platform: Phone; Orientation: Landscape"); turn them back into our own words
      const su = st.project?.setup || '', sp = su.match(/Platform: ([^;\n]*)/)?.[1];
      const on = fresh ? platName(w) : sp && platName({ platform: { 'Phone': 'phone', 'Computer': 'computer', 'Phone and computer': 'both' }[sp], orientation: /Orientation: Landscape/.test(su) ? 'landscape' : 'portrait' });
      return [g, s, on].filter(Boolean).map(x => esc(x)).join(' · ');
    };
    // the progress cells (like an XP bar), filled from the real steps and, while code comes in, from how much has been written
    const STEPS = (isNew = !ver()) => isNew
      ? [T('Read the request', '读懂需求'), T('Set up the scene', '搭场景'), T('Write the gameplay', '写玩法'), T('Start the game', '启动游戏')]
      : [T('Read the request', '读懂需求'), T('Change the code', '修改代码'), T('Start the game', '启动游戏')];
    const stageOf = msg => /writ|chang|rewrit|写|改/i.test(msg || '') ? 1 : 0;
    const CELLS = 24;
    const fill = b => {
      const at = b?.stage || 0, last = STEPS().length - 1, k = Math.floor((b?.chars || 0) / (ver() ? 2048 : 5120));
      if (at >= last) return CELLS - 2;
      if (ver()) return at === 0 ? 2 : Math.min(CELLS - 3, 6 + k);
      return at === 0 ? 1 : at === 1 ? Math.min(8, 4 + k) : Math.min(CELLS - 3, 9 + k);
    };
    const cells = (n, cls = '') => `<div class="s3-bar ${cls}" aria-hidden="true">${Array.from({ length: CELLS }, (_, i) => `<i class="${i < n ? 'f' : i === n ? 'n' : ''}"></i>`).join('')}</div>`;
    const notifyBtn = () => `<button type="button" class="s3-notify ${notifyOn() ? 'on' : ''}" data-act="notify" aria-pressed="${notifyOn()}" title="${T('Flash this tab and play a sound when it is done, if you are in another tab', '如果你在别的标签页，做好后让标签闪烁并响一声')}"><i class="s3-tog" aria-hidden="true"></i><span>${T('Tell me when it’s ready', '做好了提醒我')}</span></button>`;
    // an error in the chat: what went wrong and, on the newest one, what to do about it
    const errHTML = (m, isLast) => `<div class="cr-msg bad"><span>${esc(m.text)}</span>${isLast && !st.busy ? [
        m.retry ? `<button class="link" data-act="retry">${T('Try again', '重试')}</button>` : '',
        m.pending ? `<button class="link" data-act="resume">${T('Check again', '再看一下')}</button>` : '',
        m.resume ? `<button class="link" data-act="topup-resume">${T('Top up and continue', '充值后继续')}</button>` : '',
        m.models ? `<button class="link" data-act="models">${T('Pick another model', '换一个模型')}</button>` : ''].join('') : ''}${m.topup ? `<button class="link" data-act="topup">${T('Get credits', '购买 credits')}</button>` : ''}${m.signin ? `<button class="link" data-act="signin">${T('Sign in', '登录')}</button>` : ''}</div>`;
    const costTag = m => m.overtime ? T(`Free small change · ${m.left} left today`, `免费小修改 · 今天还剩 ${m.left} 次`) : m.free ? T('Error fixed', '修好了报错') : m.credits ? `${m.credits} credits` : T('0 credits', '0 credits');
    const msgHTML = (m, p) => m.role === 'user'
      ? `<div class="cr-msg me" data-noi18n>${IMG_RE.test(m.img || '') ? `<img class="cr-msg-img" src="${m.img}" alt="${T('Reference image', '参考图')}">` : ''}${esc(String(m.text || '').replace(/\n\n[(（](?:I pointed|我指的)[\s\S]*$/, ''))}</div>`
      : m.role === 'tip' ? `<p class="s3-hnote">${T('First game ready', '第一款游戏做好了')}${m.rated > 0 ? ` · ${'★'.repeat(m.rated)}` : ''}</p>`
      : m.role === 'error' ? errHTML(m, m === p.messages[p.messages.length - 1])
      : `<div class="cr-msg ai"><div class="cr-v"><button class="cr-vtag ${m.v === st.cur ? 'on' : ''}" data-goto="${+m.v || 0}" title="${m.v === st.cur ? T('Playing this version', '正在玩这个版本') : T('Open this version', '打开这个版本')}">v${m.v + 1}</button><span class="cr-cost ${m.free || m.overtime || !m.credits ? 'free' : ''}">${costTag(m)}</span>${m.fixed ? `<span class="cr-cost">${T('fixed price', '固定价')}</span>` : ''}${modelName(m.model) ? `<span class="cr-cost cr-by" data-noi18n>${esc(modelName(m.model))}</span>` : ''}${m.mode === 'edit' ? `<span class="cr-cost">${T('small edit', '增量修改')}</span>` : ''}</div><p data-noi18n>${esc(m.text || 'Done.')}</p>${m.changed?.length ? `<p class="cr-changed">${T('Changed', '改了')} <span data-noi18n>${m.changed.slice(0, 6).map(f => `<code>${esc(f)}</code>`).join(' ')}${m.changed.length > 6 ? ` +${m.changed.length - 6}` : ''}</span></p>` : ''}</div>`;
    // the History drawer (everything said and what each change cost), the error line in the dock, then the stage
    const drawMsgs = () => {
      const p = st.project, wiz = isWiz();
      msgs.innerHTML = wiz ? `<p class="s3-hnote">${T('What you ask for and what each change cost shows up here.', '你说过的话和每次修改花了多少，会显示在这里。')}</p>`
        : (p.plan ? `<details class="cr-plan"><summary>${T('Game plan', '游戏计划')}</summary><pre data-noi18n>${esc(p.plan)}</pre></details>` : '') + p.messages.map(m => msgHTML(m, p)).join('');
      if (st.busy) msgs.insertAdjacentHTML('beforeend', `<div class="cr-msg ai busy"><span class="cr-spin" aria-hidden="true"></span><span id="crStatus">${esc(st.busy.status)}</span><span class="cr-size" id="crSize"></span><button class="link" data-act="stop">${T('Stop', '停止')}</button></div>`);
      host.apply?.(msgs);
      msgs.scrollTop = msgs.scrollHeight;
      const last = p?.messages[p.messages.length - 1], note = $('#crNote', root);
      note.hidden = !(last?.role === 'error' && !st.busy && ver());
      note.innerHTML = note.hidden ? '' : errHTML(last, true);
      host.apply?.(note);
      $('#crHistBtn', root).hidden = wiz;
      drawView(); drawBuild(); drawChips(); drawReady(); drawRate();
    };
    // ---------- the screens that own the stage before there is a game: start, planning, card, waiting room, didn't work ----------
    const drawView = () => {
      const m = modeOf(), was = app.dataset.mode, w = st.wiz;
      const idea = $('#crIdea', root), had = idea && document.activeElement === idea;
      if (idea && w) w.idea = idea.value;
      app.dataset.mode = m;
      app.style.setProperty('--crew', CREW_COL[crewOf()]); app.style.setProperty('--c', glowOf());
      const ml = $('.s3-model', root); if (ml && view.contains(ml)) $('#crMSlot', root).append(ml);
      if (m === 'play') { view.innerHTML = ''; return; }
      if (m === 'wait' && was === 'wait' && $('.s3-wait', view)) { updBuild(); return; }   // keep the mini game running
      view.innerHTML = m === 'start' ? startHTML() : m === 'planning' ? planningHTML() : m === 'card' ? cardHTML() : m === 'wait' ? waitHTML() : failHTML();
      host.apply?.(view);
      const slot = $('[data-mslot]', view); if (slot && ml) slot.append(ml);
      if (m === 'wait') updBuild();
      const box = $('#crIdea', root);
      if (box && (had || was !== 'start')) setTimeout(() => { box.focus({ preventScroll: true }); box.setSelectionRange(box.value.length, box.value.length); }, 30);
    };
    // a small game from the Toolkit while the real one is made (our own demos, mechanics/*.html)
    const MINI = { hopper: ['double-jump', 'Double jump', '二段跳'], ops: ['muzzle-flash', 'Muzzle flash', '枪口火光'], racer: ['dash-trail', 'Dash trail', '冲刺拖尾'], cabby: ['topdown-movement', 'Top-down movement', '俯视角移动'], blocks: ['pickup-magnet', 'Pickup magnet', '拾取磁吸'], beat: ['button-juice', 'Button juice', '按钮手感'], gamie: ['grapple-hook', 'Grapple hook', '钩爪'] };
    const mmss = s => `${Math.floor(s / 60)}:${String(s % 60).padStart(2, '0')}`;
    // the real time since this run started, on the waiting room and the dock's progress line
    const tick = setInterval(() => {
      if (!root.isConnected) { clearInterval(tick); return; }
      const t0 = st.busy?.t0; if (!t0) return;
      $$('[data-elapsed]', root).forEach(el => { el.textContent = mmss(Math.max(0, Math.floor((Date.now() - t0) / 1000))); });
    }, 1000);
    const waitHTML = () => {
      const p = st.project, b = st.busy, [mf, mn, mz] = MINI[crewOf()] || MINI.gamie;
      return `<div class="s3-wait">
        <div class="s3-wait-l" role="status">
          <div class="s3-mini"><span class="s3-mini-art glow">${crew('work')}</span><div><b data-noi18n>${esc(p?.title || T('Your game', '你的游戏'))}</b><span data-noi18n>${tagLine()}</span></div></div>
          <div class="s3-prog"><div class="s3-prog-h"><span class="s3-now">${PX3}<span id="s3Now">${esc(b?.status || '')}</span></span><span class="s3-time" data-elapsed>${b?.t0 ? mmss(Math.max(0, Math.floor((Date.now() - b.t0) / 1000))) : '0:00'}</span></div>
            ${cells(fill(b))}
            <small class="s3-steps"><b id="s3Step"></b><span id="s3StepName"></span><span id="s3Kb"></span></small></div>
          <div class="s3-acts">${notifyBtn()}<button type="button" class="s3-lnk" data-act="stop">${T('Stop · not charged', '停止 · 不扣钱')}</button></div>
          <p class="s3-leave">${T('You can leave this page. Your game keeps being made and waits for you here.', '可以先离开这个页面。游戏会继续做，回来就在这里。')}</p>
        </div>
        <div class="s3-wait-r"><span class="s3-wl">${T('Play while you wait', '等的时候玩一会儿')} · <b>${T(mn, mz)}</b></span><iframe src="mechanics/${mf}.html" title="${T('A small game while you wait', '等的时候玩一会儿')}" sandbox="allow-scripts" loading="lazy"></iframe></div>
      </div>`;
    };
    const failHTML = () => {
      const p = st.project, last = p.messages[p.messages.length - 1];
      return `<div class="s3-fail"><span class="s3-fail-art">${crew()}</span><b data-noi18n>${esc(p.title || T('Your game', '你的游戏'))}</b>
        ${last?.role === 'error' ? errHTML(last, true) : `<p class="s3-hnote">${T('This game has no version yet.', '这个游戏还没有版本。')}</p>`}
        <div class="s3-acts">${last?.role === 'error' && (last.retry || last.resume || last.pending || last.signin) ? '' : `<button type="button" class="s3-go" data-act="retry">${T('Build it again', '再做一次')}</button>`}<button type="button" class="s3-btn ghost" data-act="new">${T('Start over', '重新开始')}</button></div></div>`;
    };
    // the dock: what a change costs (real numbers only), change ideas, and the progress line while a change is made
    const CHIPS = [['Make it harder', '难一点'], ['Add sound effects', '加上音效'], ['Add a boss', '加一个 Boss'], ['Make hits feel punchier', '打击感更强'], ['Try a different colour palette', '换一套配色']];
    const drawChips = () => {
      const own = (st.project?.ideas || []).slice(0, 3).map(x => [x.t, x.p]);
      const all = [...own, ...CHIPS.map(([en, cn]) => [T(en, cn), T(en, cn)])].slice(0, 6);
      $('#crChips', root).innerHTML = all.map(([t, p], i) => `<button type="button" class="${i < own.length ? 'own' : ''}" data-try="${esc(p)}" data-noi18n>${esc(t)}</button>`).join('');
    };
    const drawBuild = () => {
      const box = $('#crBuild', root), b = st.busy, on = !!b && !!ver();
      box.hidden = !on; $('#crChips', root).hidden = on;
      box.innerHTML = on ? `<div class="s3-work-h">${PX3}<b id="crStatus2">${esc(b.status)}</b><span class="s3-kb" id="crSize2"></span><span class="s3-time" data-elapsed>0:00</span>${notifyBtn()}<button type="button" class="s3-lnk" data-act="stop">${T('Stop · not charged', '停止 · 不扣钱')}</button></div>${cells(fill(b))}` : '';
      if (on) updBuild();
      $('#crSend', root).disabled = !!b;
    };
    // STAGE CLEAR over the first build (DESIGN.md v6 §7.3): the crew member's "done" face and real numbers, then PLAY
    const drawReady = () => {
      const box = $('#crReady', root), r = st.ready;
      box.hidden = !r || modeOf() !== 'play';
      if (box.hidden) { box.innerHTML = ''; return; }
      const cols = [...new Set([CREW_COL.gamie, CREW_COL[crewOf()]])];
      const bits = Array.from({ length: 30 }, (_, i) => { const a = i * 2.39996, d = 110 + (i * 37) % 190; return `<i style="--x:${Math.round(Math.cos(a) * d * 1.5)}px;--y:${Math.round(Math.sin(a) * d - 40)}px;background:${cols[i % cols.length]};animation-delay:${((i % 6) * .06).toFixed(2)}s"></i>`; }).join('');
      box.innerHTML = `<div class="s3-ready-in"><span class="s3-ready-crew glow">${crew('done')}<span class="s3-confetti" aria-hidden="true">${bits}</span></span><span class="s3-clear">STAGE CLEAR</span><h3 data-noi18n>${esc(st.project?.title || T('Your game', '你的游戏'))}</h3><p class="s3-ready-sub">${T('Your game is ready', '你的游戏做好了')}</p>
          <div class="s3-stats">${r.secs ? `<span><small>${T('Built in', '用时')}</small><b>${mmss(r.secs)}</b></span>` : ''}${r.credits ? `<span><small>${T('Cost', '花费')}</small><b>${r.credits}</b></span>` : ''}<span><small>${T('Version', '版本')}</small><b>v${r.v + 1}</b></span></div>
          <button type="button" class="s3-go big" data-act="play-now">${icon('play')}<span>${T('Play', '开玩')}</span></button></div>`;
      host.apply?.(box);
      setTimeout(() => $('[data-act="play-now"]', box)?.focus({ preventScroll: true }), 60);
    };
    // after the first play: one quick question (counts only, asked once per game)
    const rateTip = () => [...(st.project?.messages || [])].reverse().find(m => m.role === 'tip' && !m.rated && !m.skipped);
    const drawRate = () => {
      const box = $('#crRate', root), tip = st.rateOn && !st.ready && modeOf() === 'play' && rateTip();
      if (!tip && st.share && modeOf() === 'play' && !st.ready) {
        box.hidden = false;
        box.innerHTML = st.share === 'pub' ? `<span>${T('Nice. Publish it so friends can play?', '不错！发布出去让朋友也玩玩？')}</span><button type="button" class="s3-btn" data-act="share-pub">${T('Publish', '发布')}</button>${tool('share-x', 'x', T('Not now', '先不'))}`
          : `<span>${T('Tell the AI what to change in the box below.', '在下面的输入框告诉 AI 哪里要改。')}</span>${tool('share-x', 'x', T('Close', '关闭'))}`;
        return;
      }
      box.hidden = !tip;
      box.innerHTML = tip ? `<span>${T('Close to what you wanted?', '和你想要的接近吗？')}</span><span class="s3-stars">${[1, 2, 3, 4, 5].map(n => `<button type="button" data-rate="${n}" aria-label="${n} / 5">★</button>`).join('')}</span>${tool('rate-x', 'x', T('Not now', '先不评'))}` : '';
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
      $$('#crStatus2, #s3Now', root).forEach(el => { el.textContent = b.status; });
      const z2 = $('#crSize2', root); if (z2) z2.textContent = b.chars ? kb(b.chars) : '';
      const steps = STEPS(), at = Math.min(b.stage || 0, steps.length - 1);
      const sx = $('#s3Step', root); if (sx) sx.textContent = `${at + 1}/${steps.length}`;
      const sn = $('#s3StepName', root); if (sn) sn.textContent = steps[at];
      const kw = $('#s3Kb', root); if (kw) kw.textContent = b.chars ? ` · ${kb(b.chars)} ${T('of code written', '代码已写出')}` : '';
      const n = fill(b);
      $$('.s3-bar', root).forEach(bar => [...bar.children].forEach((c, i) => { c.className = i < n ? 'f' : i === n ? 'n' : ''; }));
    };
    // Multi-file versions (engine M2, worker/src/files.ts): fileList = [{ path, size }] from the account, files = { path: text }
    // once loaded. The studio still previews, tests and publishes the bundled page in v.html (the server builds it); a change
    // to such a version sends its files, and the result is saved as files again.
    const fileCount = v => v?.files ? Object.keys(v.files).length : v?.fileList?.length || 0;
    const listOf = files => Object.entries(files).map(([path, t]) => ({ path, size: t.length }));
    async function filesOf(p, i) {
      const v = p?.versions[i]; if (!v || !fileCount(v)) return null;
      if (v.files) return v.files;
      if (!cloud || !p.cloud) return null;
      const j = await cloud.getJSON(`/api/projects/${p.id}/versions/${i}?files=1`);
      if (!j.files) return null;
      v.files = j.files; DB.put(strip(p)).catch(() => {});
      return v.files;
    }
    const drawVersions = () => {
      const vs = st.project?.versions || [], box = $('#crVer', root);
      box.innerHTML = vs.map((v, i) => { const nf = fileCount(v); return `<button type="button" class="s3-v ${i === st.cur ? 'on' : ''} ${v.model === 'tune' ? 'tuned' : ''}" data-goto="${i}" title="${esc((v.prompt || '').slice(0, 80))}${nf ? esc(' · ' + T(`${nf} files`, `${nf} 个文件`)) : ''}" aria-pressed="${i === st.cur}">v${i + 1}${nf ? `<small>${nf}</small>` : ''}</button>`; }).join('')
        + (vs.length > 1 ? `<span class="s3-vx">${T('tap a version to go back', '点版本号回到那一版')}</span>` : '');
      const on = $('.s3-v.on', box); if (on) box.scrollLeft = on.offsetLeft - box.clientWidth / 2;
      $$('.s3-tools .s3-ic', root).forEach(b => { b.disabled = !vs.length; });
      drawPub(); drawDownload();
    };
    const drawPub = () => { const b = $('#crPub', root); if (!b) return; b.hidden = !cloud; b.disabled = !ver(); b.textContent = st.project?.gameStatus === 'hidden' ? T('Taken down', '已下架') : st.project?.gameId ? T('Published', '已发布') : T('Publish', '发布'); b.classList.toggle('done', !!st.project?.gameId); };
    const device = () => { const s = st.project?.setup || ''; return /Platform: Phone(;|$)/.test(s) ? (/Landscape/.test(s) ? 'landscape' : 'portrait') : 'full'; };
    const drawFrame = () => {
      const v = ver(); hideErr(); st.frameAt = Date.now();
      $('iframe', frameBox)?.remove();
      frameBox.dataset.device = st.phoneView ? 'portrait' : device();
      $('[data-act="phone"]', root)?.setAttribute('aria-pressed', !!st.phoneView);
      if (!v) return;
      const f = document.createElement('iframe');
      f.setAttribute('sandbox', 'allow-scripts allow-pointer-lock');
      f.setAttribute('allow', 'autoplay; gamepad; accelerometer');
      f.title = st.project.title || 'Game';
      f.srcdoc = withProbe(withAssets(v.html, st.project));
      frameBox.append(f);
      $('#crCode', root).textContent = v.html;
      if (!st.ready) setTimeout(() => { try { f.focus(); } catch {} }, 300);
    };
    // a rough estimate from list prices, used only to warn early when the balance is clearly too low. It is never shown
    // as a price: what a change really costs can't be known in advance (the bill comes after, from real usage).
    // (new game ≈ 18k output tokens; an edit ≈ 2.5k output plus reading the file)
    // The model menu (like Higgsfield's): the person picks the model and that model plans, builds and changes the game
    // (worker models.ts: the server never swaps in another). Free fixes and screenshot checks run on the server's house
    // model (st.fixModel), and the menu says so.
    const pick = () => st.model;
    const curModel = () => st.models.find(x => x.id === pick());
    const modelName = id => { const m = st.models.find(x => x.id === (OLD_IDS[id] || id)) || (st.fixModel?.id === id ? st.fixModel : null); return m ? (m.id === 'auto' ? T('Auto', '自动') : m.name || m.label || id) : ''; };
    // A new game costs the chosen model's fixed price (server: models.ts PRICES). That one is a real price, so it is shown.
    const fixedPrice = (kind = 'auto') => (kind === 'new' || (kind === 'auto' && !ver())) ? (curModel()?.newGame || st.credit.newGame?.[pick()] || 0) : 0;
    const freePlan = () => !!fixedPrice('new') && pick() !== 'mock';
    const estimate = (kind = 'auto') => {
      const m = curModel(kind); if (!m) return 0;
      if ((m.newGame || st.credit.newGame?.[m.id]) && kind === 'plan') return 0;   // planning is free before a fixed-price game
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
    // made with the standard tier. Only when the balance can't cover the change and some are left today.
    const overtimeNext = () => { const m = curModel(), u = cloud?.user; return !!(ver() && m && m.id !== 'mock' && u && (u.overtimeLeft || 0) > 0 && u.balance < estimate('auto')); };
    // the dock's fine print: only real numbers (what the last change cost, today's free small changes)
    const drawPrice = () => {
      const v = ver(), f = $('#crFine', root);
      const ot = v && overtimeNext() ? cloud.user.overtimeLeft : 0, lc = lastCost();
      f.innerHTML = ot ? T(`Out of credits: <b>${ot}</b> free small changes left today`, `credits 用完了：今天还有 <b>${ot}</b> 次免费小修改`)
        : lc ? T(`last change <b>${lc}</b> credits`, `上次修改 <b>${lc}</b> credits`) : '';
      $('#crSend', root).classList.toggle('ready', !!input.value.trim() && !st.busy);
    };
    const drawTitle = () => { $('#crTitle', root).textContent = st.project?.title || T('New game', '新游戏'); };
    const drawDrawers = () => { $('#crHist', root).classList.toggle('open', !!st.hist); $('#crHistBtn', root).setAttribute('aria-expanded', !!st.hist); drawTune(); };
    const drawAll = () => { drawTitle(); drawAcct(); drawMsgs(); drawVersions(); drawFrame(); drawPrice(); drawDrawers(); drawAssetBtn(); };
    const assetLabel = () => { const n = st.project?.assets?.length || 0; return n ? T(`Your assets (${n})`, `你的素材（${n}）`) : T('Use my own images and sounds', '用我自己的图片和音效'); };
    // the version before the one that broke (and before the fixes made on top of it), to go back to
    const backTo = () => { const vs = st.project?.versions || []; let k = st.cur; while (k > 0 && /^Fix: /.test(vs[k]?.prompt || '')) k--; return k - 1; };
    const showErr = m => {
      st.err = m; $('#crErrText', root).textContent = (st.fixStreak >= st.credit.freeFixes ? T('Automatic fixes did not solve this. ', '自动修复没能解决这个问题。') : '') + m;
      const b = $('#crBackBtn', root), k = backTo(); b.hidden = k < 0; b.dataset.v = k; if (k >= 0) b.textContent = T(`Back to v${k + 1}`, `回到 v${k + 1}`);
      $('#crErr', root).hidden = false;
    };
    // Errors fix themselves: when a version the AI just made crashes while it loads, the studio asks the AI to fix it right
    // away, at most FREE_FIXES times in a row (also counted on the server). Only while the server does it for free
    // (worker index.ts: a daily allowance), so a fix never spends credits without asking first.
    const freeFixOk = () => {
      const v = ver(); if (!v || st.fixStreak >= st.credit.freeFixes) return false;
      const u = cloud?.user; return u ? (u.freeFixesLeft || 0) > 0 : curModel()?.id === 'mock';
    };
    // Did the fix work? A version a fix made that runs 12 s without an error counts as fixed (worker: POST /api/metrics/fix,
    // a daily count only, nothing about the game). Demo-model fixes are not counted.
    const fixResult = ok => { st.fixCheck = -1; apiReq('/api/metrics/fix', { method: 'POST', body: { ok } }).catch(() => {}); };
    const onGameErr = m => {
      if (st.fixCheck >= 0 && st.fixCheck === st.cur) fixResult(false);
      if (st.busy) return;
      if (st.fresh === st.cur && Date.now() - st.frameAt < 12000 && freeFixOk()) {
        st.fresh = -1;
        if (st.ready) { st.readyAfterFix = st.ready; st.ready = null; drawReady(); }   // celebrate once the fixed game runs
        generate('', { error: m, auto: true });
        return;
      }
      if (st.ready) { st.ready = null; drawReady(); }   // no celebration over a game that just broke
      showErr(m);
    };
    const hideErr = () => { st.err = ''; $('#crErr', root).hidden = true; };
    const setView = () => {};   // v2 had Chat / Game tabs on phones; v3 has one stage

    // ---------- tuning: the CONFIG object at the top of the game becomes sliders (0 credits, saved as a version) ----------
    // numbers may drop the leading zero (`.35`): models write that often, and those lines used to vanish from the panel
    const CONF_LINE = /^(\s*)([A-Za-z_$][\w$]*)\s*:\s*(-?(?:\d+(?:\.\d+)?|\.\d+)|"#[0-9a-fA-F]{3,8}"|'#[0-9a-fA-F]{3,8}'|true|false)\s*(,?)\s*(?:\/\/\s*(.*))?$/;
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
      const box = $('#crTune', root), v = ver(), btn = $('#crTuneBtn', root);
      const items = v && !fileCount(v) ? parseConfig(v.html) : [];
      const vs = st.project?.versions || [];
      let bi = st.cur; while (bi > 0 && vs[bi]?.model === 'tune') bi--;
      const base = Object.fromEntries((vs[bi] && !fileCount(vs[bi]) ? parseConfig(vs[bi].html) : []).map(x => [x.key, x.value]));
      const cap = t => t.charAt(0).toUpperCase() + t.slice(1);
      btn.hidden = !items.length; btn.setAttribute('aria-pressed', !!(st.tune && items.length));
      $('#crTuneD', root).classList.toggle('open', !!(st.tune && items.length));
      if (!items.length) { box.innerHTML = ''; return; }
      box.innerHTML = '<p class="s3-hnote">' + T('These come from the game’s own settings. Changes apply right away, cost nothing and are saved as a new version.', '这些来自游戏自己的设置。拖动马上生效，不花 credits，会存成一个新版本。') + '</p>' + items.map(it => {
        const id = 'tn-' + it.key;
        const changed = it.key in base && base[it.key] !== it.value;
        const label = '<span class="cr-th"><span class="cr-tn" data-noi18n>' + esc(cap(it.note || it.key)) + '</span>' + (it.note ? '<code class="cr-tk" data-noi18n>' + esc(it.key) + '</code>' : '') + (changed ? '<button type="button" class="s3-lnk cr-treset" data-tune-reset="' + esc(it.key) + '" data-v="' + esc(String(base[it.key])) + '">' + T('Reset', '恢复') + '</button>' : '') + '</span>';
        if (it.type === 'color') return '<label class="cr-ti" for="' + id + '">' + label + '<input id="' + id + '" type="color" data-tune="' + esc(it.key) + '" value="' + esc(hex6(it.value)) + '"></label>';
        if (it.type === 'bool') return '<label class="cr-ti" for="' + id + '">' + label + '<input id="' + id + '" type="checkbox" data-tune="' + esc(it.key) + '"' + (it.value ? ' checked' : '') + '></label>';
        const v0 = it.value, max = v0 === 0 ? 10 : Math.abs(v0) * 3, min = v0 < 0 ? -max : 0;
        const step = Number.isInteger(v0) && Math.abs(v0) >= 10 ? 1 : +(Math.abs(v0 || 1) / 100).toPrecision(2);
        return '<label class="cr-ti" for="' + id + '">' + label + '<span class="cr-tr"><input id="' + id + '" type="range" data-tune="' + esc(it.key) + '" min="' + min + '" max="' + max + '" step="' + step + '" value="' + v0 + '"><output data-noi18n>' + v0 + '</output></span></label>';
      }).join('');
      host.apply?.(box);
    };
    let tuneT = 0;
    $('#crTune', root).addEventListener('click', e => {
      const b = e.target.closest('[data-tune-reset]'); if (!b) return;
      e.preventDefault();
      const el = $(`[data-tune="${CSS.escape(b.dataset.tuneReset)}"]`, root); if (!el) return;
      if (el.type === 'checkbox') el.checked = b.dataset.v === 'true'; else el.value = el.type === 'color' ? hex6(b.dataset.v) : b.dataset.v;
      el.dispatchEvent(new Event('input', { bubbles: true })); b.remove();
    });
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
            await cloud.req(`/api/projects/${p.id}/versions/${n}`, { method: 'PUT', body: { ...(v.files ? { files: v.files } : { html: v.html }), prompt: v.prompt, summary: v.summary, model: v.model, mode: v.mode, credits: v.credits || 0 } });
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
      dispatchEvent(new CustomEvent('gamie:projects'));
      drawAcct();
      sync(p);
    };
    // An older version of a cloud project loads its HTML when someone opens it (the project only brings the newest few).
    async function ensureHtml(p = st.project, i = st.cur) {
      const v = p?.versions[i]; if (!v?.lazy || !cloud) return;
      try { v.html = (await cloud.getJSON(`/api/projects/${p.id}/versions/${i}`)).html || ''; delete v.lazy; DB.put(strip(p)).catch(() => {}); }
      catch (e) { host.toast(e.message); }
    }
    const open = p => { st.attach = null; st.ready = null; drawAtt?.(); st.project = p; st.cur = p.versions.length - 1; st.fixStreak = 0; st.fresh = -1; st.fixCheck = -1; st.save = null; drawAll(); const j = jobs.get(p.id); if (j && !st.busy) resumeJob(p, j); };
    async function openCloud(pid) {
      const j = await cloud.getJSON(`/api/projects/${pid}?lazy=1`);   // older versions come without their HTML (ensureHtml)
      const p = { id: j.project.id, title: j.project.title, plan: j.project.plan, setup: j.project.setup, messages: j.project.messages || [], gameId: j.project.gameId, gameStatus: j.project.gameStatus || null, remixOf: j.project.remixOf, created: j.project.created, updated: j.project.updated,
        versions: j.versions.map(v => ({ html: v.html ?? '', ...(v.html == null ? { lazy: true } : {}), ...(v.files?.length ? { fileList: v.files } : {}), prompt: v.prompt, summary: v.summary, model: v.model, mode: v.mode, credits: v.credits, at: v.created })), cloud: true };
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
      box.innerHTML = `<button type="button" class="cr-pi-new" data-act="new">${icon('plus')}${T('New game', '新游戏')}</button>` + (st.list.length
        ? st.list.map(p => `<div class="cr-pi ${p.id === st.project?.id ? 'on' : ''}"><button data-open="${esc(p.id)}"><b data-noi18n>${esc(p.title || 'Untitled game')}</b><span>${p.versions} ${T(p.versions === 1 ? 'version' : 'versions', '个版本')} · ${new Date(p.updated).toLocaleDateString()}${p.game_id ? ` · ${T('published', '已发布')}` : ''}${p.local && cloud?.user ? ` · ${T('this browser', '本浏览器')}` : ''}</span></button><button class="cr-x" data-del="${esc(p.id)}" aria-label="Delete ${esc(p.title || 'Untitled game')}">×</button></div>`).join('')
        : `<p class="muted small">${cloud?.user ? T('Your games are saved to your account.', '你的游戏会保存在账号里。') : T('Games you make are kept in this browser. Sign in to keep them in your account.', '游戏保存在这个浏览器里。登录后可以存进账号。')}</p>`);
      host.apply?.(box);
    };

    // ---------- first-run wizard: one choice per screen, then an AI plan (3 questions + art direction) before any code ----------
    const WIZ = {
      platform: { title: 'Where will people play it?', opts: [['phone', 'Phone', 'Touch controls, one or two thumbs.'], ['computer', 'Computer', 'Keyboard and mouse.'], ['both', 'Phone and computer', 'Works with touch and with a keyboard.']] },
      orientation: { title: 'Portrait or landscape?', note: 'Players hold the phone one way for the whole game.', opts: [['portrait', 'Portrait', 'Held upright, one thumb.'], ['landscape', 'Landscape', 'Turned sideways, two thumbs.']] },
      mode: { title: 'Arcade or levels?', opts: [['arcade', 'Arcade', 'One run, one high score. Every run starts fresh.'], ['levels', 'Levels', 'A set of levels worth 1 to 3 stars, with progress saved.']] },
    };
    // v3: one sentence, then the card. Where it plays and arcade / levels start from sensible defaults (or the home's
    // choices) and are changed on the card, so starting a game is one box and one button.
    const newWiz = () => ({ step: 'idea', platform: 'both', orientation: 'landscape', mode: 'arcade', genre: '', idea: '', plan: null, answers: [], style: -1, err: '', t0: 0 });
    st.wiz = newWiz();
    const label = (k, v) => (WIZ[k].opts.find(o => o[0] === v) || [, v])[1];
    const setupText = w => [`Platform: ${label('platform', w.platform)}`, w.platform !== 'computer' && w.orientation ? `Orientation: ${label('orientation', w.orientation)}` : '', `Mode: ${label('mode', w.mode)} (${(WIZ.mode.opts.find(o => o[0] === w.mode) || [, , ''])[2]})`].filter(Boolean).join('; ');
    const planText = w => {
      const p = w.plan; if (!p) return '';
      const score = p.score && p.score.kind !== 'none' ? `Score: ${p.score.kind}, ${p.score.better} is better` : p.score ? 'Score: none' : '';
      return [`Title: ${p.title}`, `Idea: ${w.idea}`, p.genre ? `Genre: ${p.genre}` : '', `Core loop: ${p.summary}`, p.win ? `Win: ${p.win}` : '', p.lose ? `Lose: ${p.lose}` : '', score,
        p.things?.length ? `On screen: ${p.things.join('; ')}` : '', `Setup: ${setupText(w)}`, 'Design decisions:', ...p.questions.map((q, i) => `- ${q.topic || q.question}: ${q.options[w.answers[i] ?? q.recommended]}`),
        w.style > -1 && p.styles[w.style] ? `Art direction: ${p.styles[w.style].name}: ${p.styles[w.style].description}` : '',
        ].filter(Boolean).join('\n') + (w.assetText ? '\n\n' + w.assetText : '');   // a 3D plan's asset slots, verbatim after a blank line (/api/plan assetText)
    };
    // A 3D plan's asset slots (engine M2, worker/src/plan.ts AssetSlot): what the game will load or build, each with a size
    // and a fallback shape. Chips show what each one is; the sizes and sources fold away so the card stays short.
    const SLOT_KIND = { character: ['Character', '角色'], model: ['Model', '模型'], texture: ['Texture', '贴图'], sound: ['Sound', '音效'] };
    const slotCard = slots => {
      if (!slots?.length) return '';
      const col = c => /^#[0-9a-f]{6}$/i.test(c || '') ? c : '#888888';
      const num = n => Number.isFinite(+n) ? String(+(+n).toFixed(2)) : '?';
      return `<div class="cr-card-sec">${T('3D assets', '3D 素材')} · ${slots.length}</div>
        <div class="cr-card-chips cr-slots">${slots.map(a => `<span><i style="background:${col(a.fallback?.color)}"></i><b data-noi18n>${esc(a.purpose || a.id)}</b></span>`).join('')}</div>
        <details class="cr-slot-more"><summary>${T('Sizes and where each comes from', '尺寸和来源')}</summary><ul class="cr-slot-list">${slots.map(a => {
          const k = SLOT_KIND[a.kind] || [a.kind || '', a.kind || ''];
          return `<li><i style="background:${col(a.fallback?.color)}"></i><span><b data-noi18n>${esc(a.purpose || a.id)}</b><small>${T(k[0], k[1])} · ${a.route === 'library' ? T('free model kit', '免费模型库') : T('built in code', '用代码搭')} · <span data-noi18n>${num(a.bounds?.w)} × ${num(a.bounds?.h)} × ${num(a.bounds?.d)} m</span></small></span><code data-noi18n>${esc(a.id)}</code></li>`;
        }).join('')}</ul><p class="cr-slot-note">${T('If a model can’t load, the game uses a simple shape in this colour instead.', '模型加载不了时，游戏会用这个颜色的简单形状代替。')}</p></details>`;
    };
    // ---------- the game card (prototype p9 "See the card"): the plan with every choice already made; tap a row to change it ----------
    const cardRow = (k, label, value, alts) => `<div class="s3-row${alts ? ' pick' : ''}"${alts ? ' role="button" tabindex="0" aria-expanded="false" data-row' : ''}>
        <span class="s3-rl">${label}</span><span class="s3-rv" data-noi18n>${esc(value)}</span>${alts ? `<span class="s3-sw">${T('Change', '换')}${icon('chev')}</span>
        <span class="s3-alts">${alts.map(([v, t, on]) => `<button type="button" class="${on ? 'on' : ''}" aria-pressed="${!!on}" data-pick="${k}:${v}" data-noi18n>${esc(t)}</button>`).join('')}</span>` : ''}</div>`;
    const cardHTML = () => {
      const w = st.wiz, p = w.plan, style = w.style > -1 ? p.styles[w.style] : null, price = +fixedPrice('new') || 0;
      const bal = cloud?.user?.balance, left = price && typeof bal === 'number' && bal >= price ? T(`You’ll have ${bal - price} left.`, `做完还剩 ${bal - price}。`) : '';
      const pk = platKey(w);
      const rows = [
        p.win ? cardRow('', T('Win', '赢'), p.win) : '',
        ...p.questions.map((q, i) => { const cur = w.answers[i] ?? q.recommended; return cardRow(`q${i}`, q.topic || T('Choice', '选择'), q.options[cur], q.options.map((o, j) => [j, o, j === cur])); }),
        cardRow('setup', T('On', '平台'), `${platName(w)} · ${modeName(w)}`, [...PLAT().map(([v, t]) => [v, t, v === pk]), ...MODES().map(([v, t, sub]) => [v, `${t}: ${sub}`, v === w.mode])]),
      ].join('');
      return `<div class="s3-card">
        <div class="s3-art"><span class="s3-art-crew">${crew()}</span>
          <div class="s3-name" data-noi18n>${esc(p.title)}</div>${p.genre || style ? `<div class="s3-tags" data-noi18n>${[p.genre, style?.name].filter(Boolean).map(esc).join(' · ')}</div>` : ''}</div>
        <div class="s3-body">
          <div class="s3-body-h"><p class="s3-sum" data-noi18n>${esc(p.summary)}</p><button type="button" class="s3-lnk" data-wiz-edit>${T('Edit the idea', '改想法')}</button></div>
          ${rows}
          ${p.styles?.length ? `<div class="s3-row s3-lookrow"><span class="s3-rl">${T('Look', '画风')}</span><div class="s3-looks">${p.styles.map((x, k) => `<button type="button" class="s3-look ${k === w.style ? 'on' : ''}" data-style="${k}" aria-pressed="${k === w.style}" data-noi18n>${esc(x.name)}</button>`).join('')}</div></div>
            ${style?.description ? `<p class="s3-lookd" data-noi18n>${esc(style.description)}</p>` : ''}` : ''}
          ${slotCard(p.assets)}
          <div class="s3-own">${refHTML(w.ref, 'wiz')}<button type="button" class="s3-lnk" data-act="assets">${icon('assets')}<span class="cr-acount">${assetLabel()}</span></button></div>
          ${errLine(w)}
          <div class="s3-go-row"><small>${T('Credits are only used if the game gets made.', '做成了才扣 credits。')}${left ? `<br>${left}` : ''}</small><span data-mslot></span>
            <button type="button" class="s3-go big" data-wiz-build><span>${T('Build it', '开始制作')}</span>${price ? `<span class="s3-cost">${price} credits</span>` : ''}</button></div>
        </div>
      </div>`;
    };
    // while the AI plans (10–30 s): the same card, with the crew member at work
    const planningHTML = () => `<div class="s3-card s3-planning" role="status">
        <div class="s3-art"><span class="s3-art-crew">${crew('work')}</span></div>
        <div class="s3-body"><b class="s3-plan-h">${T('Planning your game', '正在规划你的游戏')}</b>
          <p class="s3-quote" data-noi18n>${esc(st.wiz.idea)}</p>${cells(0, 'run')}<p class="s3-hnote">${T('Usually 10 to 30 seconds. Next you get a card with every choice made; change anything, then build.', '通常 10 到 30 秒。接着会出一张选好的游戏卡，想改哪里点哪里，然后开始制作。')}</p></div>
      </div>`;
    // the first screen: one box and one button (a genre, an image or a template are optional)
    // the wizard's error line; when the model can't run, a link that opens the model menu
    const errLine = w => w.err ? `<p class="s3-err-line">${esc(w.err)}${w.errModels ? ` <button type="button" class="s3-lnk" data-act="models">${T('Pick another model', '换一个模型')}</button>` : ''}</p>` : '';
    const startHTML = () => {
      const w = st.wiz, ready = st.models.length > 0, hideAt = 5, gi = (host.genres || []).findIndex(g => g.id === w.genre);
      const ph = [T('A one-button runner where you jump to the beat…', '比如：跟着节拍跳跃的单键跑酷……'), T('A cozy farming game where crops grow while you sleep…', '比如：睡一觉庄稼就长大的悠闲农场……'), T('A top-down shooter where every enemy you beat drops a new gun…', '比如：每打倒一个敌人就掉一把新枪的俯视射击……')][Math.floor(Date.now() / 60000) % 3];
      return `<div class="s3-start">
        <h1 class="s3-h">${T('What do you want to make?', '你想做个什么游戏？')}</h1>
        <div class="s3-idea">
          <textarea id="crIdea" rows="3" maxlength="4000" placeholder="${ph}" aria-label="${T('Your game idea', '你的游戏想法')}">${esc(w.idea)}</textarea>
          <div class="s3-idea-row">${refHTML(w.ref, 'wiz')}
            ${tool('attach-wiz', 'image', w.ref ? T('Change the image', '换一张图') : T('Add a reference image', '添加参考图'), 'data-attach="wiz"')}
            ${tool('assets', 'assets', assetLabel())}
            <span class="s3-sp"></span><span data-mslot></span>
            <button type="button" class="s3-go" data-wiz-start ${ready ? '' : 'disabled'}>${T('Plan it', '开始规划')}${freePlan() ? `<small>${T('free', '免费')}</small>` : ''}</button>
          </div>
        </div>
        ${errLine(w)}
        ${ready ? '' : `<p class="s3-err-line">${T('The studio server is offline.', '工作室服务器没有连上。')}</p>`}
        ${host.genres?.length ? `<div class="s3-genres${gi >= hideAt ? ' all' : ''}" role="group" aria-label="${T('Start from a genre', '从一个类型开始')}">${host.genres.map((g, i) => `<button type="button" class="s3-gen ${w.genre === g.id ? 'on' : ''}${i >= hideAt ? ' s3-gx' : ''}" data-genre="${g.id}" style="--c:${CREW_COL[GENRE_CREW[g.id] || 'gamie']}">${crew('', GENRE_CREW[g.id] || 'gamie')}<span>${esc(T(g.name[0], g.name[1]).replace(/^3D\s*(.)/, (_, c) => c.toUpperCase()))}</span></button>`).join('')}${host.genres.length > hideAt ? `<button type="button" class="s3-gen s3-more" data-act="genres">${T('More', '更多')}${icon('chev')}</button>` : ''}</div>` : ''}
        ${tplGrid()}
      </div>`;
    };
    // first wizard screen: playable Gamie templates with their covers, so a new project is never a blank page
    const tplGrid = () => {
      const list = (host.recipes || []).filter(r => r.cover).slice(0, 4);
      if (!list.length) return '';
      return `<div class="cr-tpl-head s3-tpl-head"><div><b>${T('Or start from a template', '或者从模板开始')}</b><span>${T('A finished game you can play and change right away. Free.', '一款做好的游戏，马上能玩、能改。免费。')}</span></div><a class="s3-lnk" href="#/games">${T('See all templates', '看全部模板')}</a></div>
        <div class="cr-tpl">${list.map(r => `<button class="cr-tpl-card" data-recipe="${esc(r.id)}"><span class="cr-tpl-img"><img src="${esc(r.cover)}" alt="" loading="lazy" decoding="async"></span><b data-noi18n>${esc(r.title)}</b>${r.genre ? `<span>${esc(r.genre)}</span>` : ''}</button>`).join('')}</div>`;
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
        if (cloud.user.balance < n) { await cloud.topUp(fixed ? { need: fixed, title: st.project?.title || '' } : (ver() && st.credit.overtimeDay && m.id !== 'mock' ? T(`You have ${cloud.user.balance} credits and have used today's ${st.credit.overtimeDay} free small changes. Top up to keep going, or come back tomorrow.`, `你还有 ${cloud.user.balance} credits，今天的 ${st.credit.overtimeDay} 次免费小修改也用完了。充值后继续，或者明天再来。`) : T(`You have ${cloud.user.balance} credits, which is likely not enough for this.`, `你还有 ${cloud.user.balance} credits，可能不够这一步。`))); return !!cloud.user && cloud.user.balance >= n; }
        return cloud.confirmSpend(n, what, lastCost(), fixed);
      }
      return true;
    }
    async function startPlanning() {
      const w = st.wiz, idea = ($('#crIdea', root)?.value ?? w.idea ?? '').trim();
      if (!idea) { $('#crIdea', root)?.focus(); return; }
      w.idea = idea;
      // a real model needs an account, so signing in comes here (the plan itself is free); the idea stays in the box
      const m = curModel('plan');
      if (m && m.id !== 'mock' && !cloud?.user && cloud && !(await cloud.signIn(T('Sign in to plan your game', '登录后开始规划你的游戏'), { title: idea.slice(0, 80), note: T('Your idea is kept', '你的想法已保留') }))) return;
      if (!(await canSpend(estimate('plan'), T('Plan the game', '规划游戏')))) return;
      // planning is free, but only worth doing if the game itself can be paid for
      const need = freePlan() ? fixedPrice('new') : 0;
      if (need && cloud?.user && cloud.user.balance < need) { await cloud.topUp({ need }); if (!cloud.user || cloud.user.balance < need) return; }
      w.err = ''; w.errModels = false; w.step = 'planning'; w.t0 = Date.now(); drawMsgs();
      try {
        const j = cloud ? await cloud.getJSON('/api/plan', { method: 'POST', body: { model: pick('plan'), idea, setup: setupText(w), image: w.ref?.data } })
          : await (async () => { const r = await fetch(`${host.api}/api/plan`, { method: 'POST', headers: { 'Content-Type': 'application/json' }, body: JSON.stringify({ model: pick('plan'), idea, setup: setupText(w), image: w.ref?.data }) }); const x = await r.json().catch(() => ({})); if (!r.ok) throw Object.assign(new Error(x.error || `Request failed (${r.status})`), { status: r.status }); return x; })();
        if (!j.plan) throw new Error('The plan came back empty. Try again.');
        cloud?.setBalance(j.balance);
        // every choice starts on the AI's recommendation and the first art direction, so the card is ready to build
        w.plan = j.plan; w.assetText = typeof j.assetText === 'string' ? j.assetText : ''; w.planCredits = j.credits || 0;
        w.answers = (j.plan.questions || []).map(q => q.recommended ?? 0); w.style = j.plan.styles?.length ? 0 : -1; w.step = 'card';
        host.track('create/plan', pick('plan'), true);
      } catch (e) {
        cloud?.setBalance(e.data?.balance);
        w.err = e.status === 402 ? T('Not enough credits for this. Top up to continue.', 'credits 不够了，充值后继续。') : e.status === 0 ? T('Could not reach Gamie Create. Is the local server running?', '连不上 Gamie Create，本地服务器开着吗？') : MODEL_CODES.includes(e.data?.code) ? unavailText(e.data, true) : host.tr(e.message);
        w.step = 'idea';
        w.errModels = MODEL_CODES.includes(e.data?.code);
        if (w.errModels) markOut(e.data);
        if (e.status === 402) cloud?.topUp();
      }
      drawMsgs();
    }
    function buildFromWizard() {
      const w = st.wiz, idea = w.idea;
      if (!idea || !w.plan) return;
      // a fresh project for this card (the start screen may still hold an assets-only project)
      const p = st.project && !st.project.versions.length && !st.project.messages.length ? st.project : (st.project = newProject());
      p.title = w.plan.title || idea.replace(/\s+/g, ' ').slice(0, 48);
      p.plan = planText(w);
      p.setup = setupText(w);
      // the choices not taken become change ideas in the dock ("Difficulty: More orbs at once")
      p.ideas = (w.plan.questions || []).flatMap((q, i) => (q.options || []).filter((_, j) => j !== (w.answers[i] ?? q.recommended)).map(o => ({ t: `${q.topic ? q.topic + T(': ', '：') : ''}${o}`.slice(0, 56), p: `${q.topic ? q.topic + T(': ', '：') : ''}${o}` }))).slice(0, 6);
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
    async function generate(prompt, { error, retry, image, onStart, auto } = {}) {
      if (st.busy) return;
      const freeFix = !!error && freeFixOk();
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
        p.messages.push({ role: 'user', text: error ? `${auto ? T('Found an error while the game loaded. Fixing it: ', '游戏加载时出错了，正在修复：') : T('Fix this error: ', '修复错误：')}${error}` : prompt, ...(image ? { img: image.thumb } : {}) });
        // thumbnails live in the saved chat (200 KB at most): keep only the latest 8
        p.messages.filter(m => m.img).slice(0, -8).forEach(m => { delete m.img; m.hadImg = true; });
      }
      st.busy = { status: T('Connecting to the model', '正在连接模型'), ctl: new AbortController(), chars: 0, stage: 0, t0: Date.now() };
      drawTitle(); drawMsgs(); setView('chat');
      $('#crSend', root).disabled = true;
      save();   // keep the request even if the page is closed before the game comes back
      const history = p.messages.filter(m => m.role === 'user').slice(-8, -1).map(m => m.text);
      st.fixStreak = error ? st.fixStreak + 1 : 0;
      const meta = { prompt, error: error || null, model: pick(error ? 'fix' : base ? 'edit' : 'new') };
      let out = { done: null, failed: '', status: 200, failData: null };
      try {
        if (cloud?.user) { await sync(p); if (!p.cloud) throw Object.assign(new Error(st.syncErr || T('Could not save the project to your account.', '无法把项目存进账号。')), { status: 0 }); }
        const files = base && fileCount(base) ? await filesOf(p, st.cur) : null;
        if (base && fileCount(base) && !files) throw Object.assign(new Error(T('Could not load this version’s files. Try again.', '读不到这个版本的文件，请再试一次。')), { status: 0 });
        const body = { model: meta.model, prompt: error ? 'Fix the error so the game runs.' : prompt, ...(files ? { files } : { html: base?.html }), error, history, plan: p.plan, setup: p.setup, projectId: cloud?.user ? p.id : undefined, image: image?.data, assets: (p.assets || []).map(({ name, kind, w, h, dur }) => ({ name, kind, w, h, dur })) };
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
      set(pid, v) { const a = jobs.all(); if (v) a[pid] = v; else delete a[pid]; try { localStorage.setItem('pb-jobs', JSON.stringify(a)); } catch {} dispatchEvent(new CustomEvent('gamie:projects')); },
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
    // After Stop: the run settles on the server a moment later. Once the model has started writing, a stopped run is still
    // paid for (a new game its fixed price, a change what it used; Worker jobs.ts), so read its final result and say so.
    async function stopCharge(job, p) {
      try {
        const r = await apiReq(`/api/generate/${job}/events`, { signal: AbortSignal.timeout(60_000) });
        if (!r.ok) return;
        let fin = null;
        await readSSE(r, ev => { if (ev.t === 'done' || ev.t === 'error') fin = ev; });
        if (!fin || fin.t !== 'error' || !(fin.credits > 0)) return;
        cloud?.setBalance(fin.balance);
        p.messages.push({ role: 'error', text: `The model had already started, so ${fin.credits} credits were charged for the work it did.` });
        if (st.project === p) drawMsgs();
        save();
      } catch { /* the balance shows the charge the next time it loads */ }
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
      st.busy = { status: T('Picking up where you left off', '正在接着上次的生成'), ctl: new AbortController(), chars: 0, stage: 1, job: j.job, t0: j.at };
      drawMsgs(); setView('chat'); $('#crSend', root).disabled = true;
      const out = await follow(p, null, j);
      if (st.project !== p) { st.busy = null; return; }   // switched to another project meanwhile; the job is remembered
      finishGen(p, out, j);
    }
    function finishGen(p, { done, failed, status, failData, pending }, { prompt, error, model }) {
      const t0 = st.busy?.t0;
      st.busy = null; $('#crSend', root).disabled = false;
      if (failed !== 'Stopped.') notifyDone(done ? T('Your game is ready', '你的游戏做好了') : T('The generation did not work', '这次生成没有成功'), done?.summary || failed || '');
      cloud?.setBalance((done || failData)?.balance);
      if (done) {
        p.versions.push({ html: done.html, ...(done.files ? { files: done.files, fileList: listOf(done.files) } : {}), summary: done.summary, prompt: error ? 'Fix: ' + error.slice(0, 60) : prompt, at: Date.now(), model: done.model, credits: done.credits, costUsd: done.costUsd, usage: done.usage, mode: done.mode });
        st.cur = p.versions.length - 1; st.fresh = st.cur; st.fixCheck = -1;
        { const v = st.cur; setTimeout(() => { if (st.project === p && st.cur === v && st.fresh === v && !st.err && !st.busy) host.funnel?.('playable'); }, 12500); }   // funnel: a game the AI made ran 12 s clean
        if (error && model !== 'mock') { const v = st.fixCheck = st.cur; setTimeout(() => { if (st.fixCheck === v && st.cur === v) fixResult(true); }, 12500); }
        if (done.free && error && cloud?.user) cloud.user.freeFixesLeft = Math.max(0, (cloud.user.freeFixesLeft || 1) - 1);
        if (done.overtime && cloud?.user) cloud.user.overtimeLeft = Math.max(0, (cloud.user.overtimeLeft || 1) - 1);
        p.messages.push({ role: 'ai', text: done.summary, v: st.cur, model: done.model, credits: done.credits, free: !!done.free, fixed: !!done.fixed, mode: done.mode, ...(done.changed?.length ? { changed: done.changed.slice(0, 40) } : {}), ...(done.overtime ? { overtime: true, left: cloud?.user?.overtimeLeft ?? 0 } : {}) });
        // the first game the AI made in this project: STAGE CLEAR with the real time and cost, then a rating after a while
        const first = !error && !p.versions.slice(0, -1).some(v => v.model && v.model !== 'recipe' && v.model !== 'tune');
        if (first) { p.messages.push({ role: 'tip' }); st.ready = { secs: t0 ? Math.max(1, Math.round((Date.now() - t0) / 1000)) : 0, credits: done.credits || 0, v: st.cur }; }
        else if (error && st.readyAfterFix) { const r = st.readyAfterFix; st.ready = { ...r, secs: r.secs + (t0 ? Math.max(1, Math.round((Date.now() - t0) / 1000)) : 0), credits: r.credits + (done.credits || 0), v: st.cur }; }
        else dispatchEvent(new CustomEvent('gamie:hud', { detail: { text: T('GAME READY!', '游戏做好了！'), icon: 'star', burst: true } }));
        st.readyAfterFix = null;
        host.track('create/generate', model, true);
        drawMsgs(); drawVersions(); drawFrame(); drawPrice(); drawTune();
      } else {
        if (error) st.fixStreak--;
        st.readyAfterFix = null;
        const msg = status === 402 ? T('Not enough credits for this. Top up to continue.', 'credits 不够了，充值后继续。') : status === 401 ? T('Sign in to continue.', '请先登录。') : host.tr(failed || 'Something went wrong while generating.');
        const capped = failData?.capped;   // the site-wide daily limit (worker/src/spend.ts): retrying today won't help; a trial account can top up
        // Out of credits (before the run, or the change didn't fit what the account has): nothing is lost, the last version stays
        // as it was, and "Top up and continue" sends the same request again once credits are added (like Lovable's pause/resume).
        const short = status === 402 || /Top up and try again\.$/.test(failed || '');
        const mcode = MODEL_CODES.includes(failData?.code);
        if (mcode) markOut(failData);
        p.messages.push({ role: 'error', models: mcode, text: (mcode ? unavailText(failData, true) : msg) + (failData?.refunded ? ' ' + T('Your credits were refunded.', '已退还 credits。') : '') + (short && p.versions.length ? ' ' + T('Your game is unchanged.', '游戏没有被改动。') : ''), retry: !pending && !capped && !short && failed !== 'Stopped.' && status !== 401, pending: !!pending, resume: short, topup: capped === 'trial', signin: status === 401 });
        if (error && !capped && st.fixStreak >= st.credit.freeFixes) p.messages.push({ role: 'error', text: host.tr('Automatic fixes did not solve it. Describe what you see going wrong, or open an earlier version.') });
        drawMsgs(); drawPrice();
        if (short) topUpAndContinue();
      }
      save();
    }

    // ---------- automatic test: run the game in a visible test frame, play it like a first-time player, take a cover ----------
    const sleep = ms => new Promise(r => setTimeout(r, ms));
    // A game on the Gamie engine (engine M2) first downloads the engine (~2 MB) and its models from engine.gamie.io, so a
    // cold start can take several seconds: after the usual 2.2 s it waits (up to 20 s more) until the engine's test bridge
    // (window.__GAMIE_TEST__, engine/src/host.ts) has drawn a few frames AND its loading bar (.gm-load) is gone, instead of
    // calling a slow load a blank screen (the engine draws frames under the loading bar too: B1 eval 2026-12-08).
    const ENGINE_RX = /https:\/\/engine\.gamie\.io\/v\d/;
    function playtest(html, holder, { onWait } = {}) {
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
        if (ENGINE_RX.test(html)) {
          onWait?.();
          const end = Date.now() + 20000;
          while (Date.now() < end) { const p = await ask({}, 1000); if ((p?.eng || 0) > 10) break; await sleep(400); }
        }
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
        return { checks, pass, cover, errors, shots: a?.shot && b?.shot && !blank(b) ? [a.shot, b.shot] : null, clip: pass && b?.canvas ? record() : Promise.resolve(null) };
      })();
      return { run, shoot: async () => (await ask({ shot: true }))?.shot || null, stop: () => { removeEventListener('message', onM); f.remove(); } };
    }

    // Pre-publish machine check (worker drafts.ts, R0): after the test-play the engine's own report (__GAMIE_TEST__.report(),
    // engine v1.2+) or, for other games, what the probe saw (errors, sites loaded) goes to the server, which checks the
    // saved files plus the report and stores the verdict for that version. Advisory here; PUBLISH_GATE=1 makes it required.
    function testReport(f, result) {
      return new Promise(res => {
        if (!f?.contentWindow) return res(null);
        const id = Math.random().toString(36).slice(2);
        const on = e => { if (e.source === f.contentWindow && e.data?.__pbProbe === id) { clearTimeout(t); removeEventListener('message', on); res(e.data); } };
        const t = setTimeout(() => { removeEventListener('message', on); res(null); }, 2500);
        addEventListener('message', on);
        try { f.contentWindow.postMessage({ __pbCmd: 'report', id }, '*'); } catch { clearTimeout(t); removeEventListener('message', on); res(null); }
      }).then(d => {
        if (!d) return null;
        // on a local preview the kit comes from the dev server (KIT_DEV), standing in for assets.gamie.io
        if (KIT_DEV) for (const r of [d.report, d]) if (Array.isArray(r?.origins)) r.origins = r.origins.filter(o => o !== 'http://127.0.0.1:4393');
        if (d.report && typeof d.report.started === 'boolean') return d.report;
        // the studio's own test decides: started = kept running, a blank screen counts as blank (as in its checks above)
        const ok = id => result?.checks?.find(c => c.id === id)?.ok !== false;
        return { format: 'gamie-probe/1', engine: '', started: ok('runs'), ready: true, loadMs: null, errors: (result?.errors || []).slice(0, 20), drawCalls: 0, triangles: 0, assets: [], origins: d.origins || [], touchTargets: [], viewport: d.vw, ...(ok('screen') ? {} : { blank: 0 }) };
      });
    }
    // what each check finding means, in Chinese (the server's messages are English)
    const CHECK_ZH = {
      'asset-missing': '有个模型没加载出来，游戏里显示成了方块。', errors: '测试时游戏报错了。', 'load-slow': '游戏加载太慢。',
      'draw-calls': '绘制调用太多，手机上可能会卡。', triangles: '画面里的三角面太多，手机上可能会卡。', blank: '游戏画面是一片纯色，什么都没画出来。',
      'engine-mixed': '游戏加载了不止一个引擎版本。', 'engine-unpinned': '游戏要固定加载一个引擎版本。', 'import-origin': '游戏从 Gamie 不允许的网站加载东西。',
      'importmap-broken': 'import map 不是有效的 JSON。', localstorage: '发布后的游戏在沙盒里运行，localStorage 会出错；要改用 game.platform.save / load。',
      'no-runtime': '游戏还没试玩过。', 'not-a-game': '这看起来不是能玩的游戏文件。', 'not-started': '游戏没有启动。',
      'origin-blocked': '试玩时游戏从 Gamie 不允许的网站加载了东西。', 'postmessage-any': '不要用 postMessage 发给 "*"。', redirect: '游戏不能跳转到别的页面。',
      'touch-small': '有个按钮太小，手机上不好点。', 'url-origin': '代码里有允许范围以外的地址，游戏加载它时会被拦下。',
      'asset-source': '有素材不是来自 Gamie 素材库，授权情况不明。', 'asset-unused': '有模型加载了但没放进游戏。', 'asset-not-drawn': '有模型放进了游戏，但测试时没出现在画面上。',
    };
    const checkText = f => host.zh ? (CHECK_ZH[f.code] || f.message) : f.message;

    // A multi-file version downloads as a zip from the account (GET .../versions/:n/zip: its files plus a README with the
    // engine version and licences). Unsaved versions are saved first.
    async function downloadZip() {
      const p = st.project, n = st.cur; if (!p || !cloud) return;
      if (!cloud.user && !(await cloud.signIn(T('Sign in to download this game’s files.', '登录后可以下载这款游戏的文件。')))) return;
      await sync(p);
      if (!p.cloud || n >= (p.synced || 0)) { host.toast(st.syncErr || T('Could not save the project to your account.', '无法把项目存进账号。')); return; }
      try {
        const r = await cloud.req(`/api/projects/${p.id}/versions/${n}/zip`);
        const name = (r.headers.get('Content-Disposition') || '').match(/filename="([^"]+)"/)?.[1] || `${slug(p.title)}-v${n + 1}.zip`;
        const u = URL.createObjectURL(await r.blob()), l = document.createElement('a'); l.href = u; l.download = name; document.body.append(l); l.click(); l.remove(); setTimeout(() => URL.revokeObjectURL(u), 3000);
        host.track('create/download', 'zip', true);
      } catch (e) { host.toast(host.tr(e.message)); }
    }
    // the download button says what it will give: the game as one HTML file, or a zip of a multi-file version
    function drawDownload() { const b = $('[data-act="download"]', root); if (!b) return; const t = fileCount(ver()) ? T('Download .zip', '下载 .zip') : T('Download HTML', '下载 HTML'); b.dataset.tip = t; b.setAttribute('aria-label', t); }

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
        <div class="pbd-grid"><div class="pbd-colA">
        <div class="pbd-test"><div class="pbd-tf" id="pbdTF"></div><div class="pbd-checks-box" id="pbdChecks"><p class="pbd-run">${T('Playing your game like a first-time player…', '正在像新玩家一样试玩你的游戏…')}</p></div></div>
        <div class="pbd-fixbar" id="pbdFixbar" hidden><button class="btn btn-sm btn-accent" data-fixit>${T('Ask AI to fix it', '让 AI 修复')}</button><button class="link" data-retest>${T('Test again', '重新测试')}</button></div>
        </div><div class="pbd-colB">
        <div class="pbd-cover" id="pbdCover" hidden><img alt="${T('Cover', '封面')}"><div><b>${T('Cover', '封面')}</b><span>${T('Taken from your game. Shown on its card in Play.', '从游戏画面截取，显示在“游戏”页的卡片上。')}</span><button class="link" data-retake>${T('Take it again', '重新截取')}</button></div></div>
        <form class="pbd-form" id="pbdPub">
          <label class="pbd-l" for="pbdT">${T('Title', '标题')}</label>
          <input id="pbdT" maxlength="60" required value="${esc(p.title || '')}">
          <label class="pbd-l" for="pbdD">${T('One line about it (optional)', '一句话介绍（可选）')}</label>
          <input id="pbdD" maxlength="300" value="${esc(p.description || '')}">
          <button class="btn btn-accent" type="submit" disabled>${T('Testing…', '测试中…')}</button>
        </form>
        </div></div>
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
          box.querySelector('#pbdChecks').innerHTML = `<p class="pbd-run">${T('Playing your game like a first-time player…', '正在像新玩家一样试玩你的游戏…')}</p>`;
          test = playtest(v.html, box.querySelector('#pbdTF'), { onWait: () => { const li = box.querySelector('#pbdChecks .pbd-run'); if (li) li.textContent = T('Loading the 3D engine and models…', '正在加载 3D 引擎和模型…'); } });
          result = await test.run;
          if (!box.isConnected) return;
          const nBad = result.checks.filter(c => !c.ok).length, nAll = result.checks.length;
          box.querySelector('#pbdChecks').innerHTML = `<details class="pbd-sum ${nBad ? (result.pass ? 'warn' : 'bad') : 'ok'}"${nBad ? ' open' : ''}><summary><span>${nBad ? (result.pass ? '!' : '✕') : '✓'}</span>${nBad ? T(`${nBad} of ${nAll} automatic checks need a look`, `${nAll} 项自动检查里有 ${nBad} 项要看一下`) : T(`Passed all ${nAll} automatic checks`, `${nAll} 项自动检查全部通过`)}</summary><ul class="pbd-checks">${result.checks.map(c => `<li class="${c.ok ? 'ok' : c.blocking ? 'bad' : 'warn'}"><span>${c.ok ? '✓' : c.blocking ? '✕' : '!'}</span><div>${esc(c.label)}${c.detail ? `<small data-noi18n>${esc(c.detail.slice(0, 160))}</small>` : ''}</div></li>`).join('')}</ul></details>`;
          setCover(result.cover);
          result.clip.then(c => {
            const cv = box.querySelector('#pbdCover'); if (!c || !box.isConnected || cv.hidden) return;
            const vd = document.createElement('video'); vd.muted = true; vd.loop = true; vd.playsInline = true; vd.autoplay = true; vd.className = 'pbd-clip'; vd.src = URL.createObjectURL(c);
            cv.querySelector('img').replaceWith(vd); vd.play().catch(() => {});
          });
          box.querySelector('#pbdFixbar').hidden = result.pass;
          if (result.pass && result.shots) screenReview(result.shots);
          machineReview();
          btn.disabled = !result.pass;
          btn.textContent = result.pass ? (p.gameId ? T('Update', '更新') : T('Publish', '发布')) : T('Fix the problems above to publish', '修好上面的问题才能发布');
          host.track('create/playtest', result.pass ? 'pass' : 'fail', true);
        };
        // Screenshot review (worker /api/review, HANDOFF B6): after the checks pass, a model that never sees the code looks at
        // the two shots the test took next to the plan and says whether this is the game that was asked for. Free, advisory
        // (never blocks publishing), and quiet when it can't run (no account, daily cap, network).
        let reviewN = 0;
        const screenReview = async shots => {
          const n = ++reviewN, list = box.querySelector('#pbdChecks');
          const row = document.createElement('p'); row.className = 'pbd-review'; row.textContent = T('AI is looking at the screenshots…', 'AI 正在看截图，核对是不是你要的游戏…');
          list.append(row);
          let j = null;
          try {
            const r = await apiReq('/api/review', { method: 'POST', body: { model: pick('fix'), idea: (p.plan || '').match(/^Idea: (.*)$/m)?.[1] || p.title || '', plan: p.plan || '', setup: p.setup || '', shots, projectId: cloud?.user ? p.id : undefined } });
            j = await r.json().catch(() => null);
            if (!r.ok) j = null;
          } catch { j = null; }
          if (n !== reviewN || !box.isConnected) return;
          const v = j?.review;
          if (!v) { row.remove(); return; }
          if (v.pass) { row.className = 'pbd-review ok'; row.innerHTML = `<span>✓</span>${T('The screenshots match the game you asked for', '截图和你要的游戏对得上')}`; return; }
          row.className = 'pbd-review warn';
          row.innerHTML = `<span>!</span><span>${T('AI looked at the screenshots and thinks something is missing', 'AI 看了截图，觉得还缺点东西')}${v.missing.length ? `${T(': ', '：')}<b data-noi18n>${esc(v.missing.join(T('; ', '；')))}</b>` : ''}<br><button type="button" class="link" data-revfix>${T('Ask AI to add it (free)', '让 AI 补上（免费）')}</button></span>`;
          row.querySelector('[data-revfix]').addEventListener('click', () => {
            close(null);
            generate('', { error: `Automatic screenshot review: the screen doesn't match the request yet.${v.missing.length ? ` Missing or wrong: ${v.missing.join('; ')}.` : ''} ${v.fix}`.trim() });
          });
        };
        // The pre-publish machine check (testReport above): one row under the checks. Problems can go to the AI as a free fix.
        let checkN = 0;
        const machineReview = async () => {
          const n = ++checkN, list = box.querySelector('#pbdChecks'), at = st.cur;
          const row = document.createElement('p'); row.className = 'pbd-review pbd-mcheck'; row.textContent = T('Running the pre-publish check…', '正在做发布前检查…');
          list.append(row);
          let j = null;
          try {
            const report = await testReport(box.querySelector('#pbdTF iframe'), result);
            j = await cloud.getJSON(`/api/projects/${p.id}/versions/${at}/check`, { method: 'POST', body: { report } });
          } catch { j = null; }
          if (n !== checkN || !box.isConnected) return;
          const vd = j?.verdict;
          if (!vd) { row.remove(); return; }
          const notes = vd.warnings || [], probs = vd.problems || [];
          const list2 = fs => { const c = new Map(); for (const f of fs) { const t = checkText(f); c.set(t, (c.get(t) || 0) + 1); } return `<b data-noi18n>${esc([...c].slice(0, 4).map(([t, k]) => (k > 1 ? t + T(` (×${k})`, `（×${k}）`) : t)).join(T(' ', '')))}</b>`; };
          host.track('create/check', vd.pass ? 'pass' : 'fail', true);
          if (vd.pass) {
            row.className = 'pbd-review pbd-mcheck ok';
            row.innerHTML = `<span>✓</span><span>${T('Pre-publish check passed', '发布前检查通过')}${notes.length ? `<br><small>${T(`${notes.length} note${notes.length > 1 ? 's' : ''}: `, `${notes.length} 条提示：`)}${list2(notes)}</small>` : ''}</span>`;
            return;
          }
          row.className = 'pbd-review pbd-mcheck warn';
          row.innerHTML = `<span>!</span><span>${T(`The pre-publish check found ${probs.length} problem${probs.length > 1 ? 's' : ''}`, `发布前检查发现 ${probs.length} 个问题`)}${T(': ', '：')}${list2(probs)}<br><button type="button" class="link" data-chkfix>${T('Ask AI to fix it', '让 AI 修复')}</button></span>`;
          row.querySelector('[data-chkfix]').addEventListener('click', () => {
            close(null);
            generate('', { error: `Pre-publish check: ${probs.map(f => f.message + (f.detail ? ` (${f.detail})` : '')).join(' ')}`.slice(0, 1500) });
          });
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
          // the link to send is the share page (worker /s/<id>: the game's own preview card, then its page); phones share it
          const link = host.shareLink ? host.shareLink(gid) : url;
          d.innerHTML = `<b>${T('Live', '已上线')}</b><div class="cmd"><code data-noi18n>${esc(link)}</code><button class="copy" data-cp>${host.canShare?.() ? T('Share', '分享') : T('Copy', '复制')}</button></div><div class="pbd-acts"><a class="btn" href="#/m/${esc(gid)}">${T('Open the game page', '打开游戏页')}</a><a class="btn" href="${esc(url)}" target="_blank" rel="noopener">${T('Play full screen', '全屏玩')}</a></div>`;
          d.querySelector('[data-cp]').addEventListener('click', () => { if (host.share) host.share({ id: gid, title: p.title }, 'publish'); else { host.copy?.(url); cloud?.req('/api/metrics/share', { method: 'POST' }).catch(() => {}); } });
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
            box.querySelector('.pbd-grid').hidden = true;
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

    // the public name on published games and leaderboards, and the credit history: both dialogs live in cloud.js (stage 4)
    function nameDialog() { cloud?.name().then(ok => { if (ok) drawAcct(); }); }
    function ledgerDialog() { cloud?.ledger(); }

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
    const slotOf = el => el?.closest?.('.s3-idea') ? 'wiz' : el?.closest?.('.s3-box') ? 'chat' : null;
    const imageFile = list => [...(list || [])].find(f => /^image\//.test(f.type));
    root.addEventListener('paste', e => { const slot = slotOf(e.target), f = slot && imageFile(e.clipboardData?.files); if (f) { e.preventDefault(); attach(slot, f); } });
    const isFileDrag = e => [...(e.dataTransfer?.items || [])].some(i => i.kind === 'file');
    root.addEventListener('dragover', e => { if (isFileDrag(e)) e.preventDefault(); });
    root.addEventListener('drop', e => { if (isFileDrag(e) || e.dataTransfer?.files?.length) e.preventDefault(); });
    root.addEventListener('dragover', e => { const slot = slotOf(e.target); if (slot && [...(e.dataTransfer?.items || [])].some(i => i.kind === 'file')) { e.preventDefault(); e.target.closest('.s3-idea,.s3-box').classList.add('drop'); } });
    root.addEventListener('dragleave', e => { e.target.closest?.('.s3-idea,.s3-box')?.classList.remove('drop'); });
    root.addEventListener('drop', e => { const slot = slotOf(e.target); if (!slot) return; e.target.closest('.s3-idea,.s3-box').classList.remove('drop'); const f = imageFile(e.dataTransfer?.files); if (f) { e.preventDefault(); attach(slot, f); } });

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

    // ---------- point at something: click a spot on the game, and the next change gets a screenshot with that spot circled ----------
    const frameShot = () => new Promise(res => {
      const f = $('iframe', frameBox); if (!f) return res(null);
      const id = 'pt' + Math.random().toString(36).slice(2);
      const on = e => { if (e.source === f.contentWindow && e.data?.__pbProbe === id) { clearTimeout(t); removeEventListener('message', on); res(e.data); } };
      const t = setTimeout(() => { removeEventListener('message', on); res(null); }, 1500);
      addEventListener('message', on);
      try { f.contentWindow.postMessage({ __pbCmd: 'probe', id, w: 1280, shot: true }, '*'); } catch { clearTimeout(t); removeEventListener('message', on); res(null); }
    });
    // The probe pictures the game's biggest canvas; rc says where that canvas sits in the frame, so the spot can be drawn on it.
    async function markShot(spot) {
      const d = await frameShot(), rc = d?.rc;
      if (!d?.shot || !rc || !(rc[2] > 0) || !(rc[3] > 0)) return null;
      const cx = (spot.x / 100 - rc[0]) / rc[2], cy = (spot.y / 100 - rc[1]) / rc[3];
      if (cx < 0 || cx > 1 || cy < 0 || cy > 1) return null;
      try {
        const img = await loadImg(d.shot), c = document.createElement('canvas'); c.width = img.naturalWidth; c.height = img.naturalHeight;
        const x = c.getContext('2d'), r = Math.max(14, Math.min(c.width, c.height) * 0.07);
        x.drawImage(img, 0, 0);
        x.lineWidth = Math.max(4, r / 5); x.strokeStyle = 'rgba(0,0,0,.6)'; x.beginPath(); x.arc(cx * c.width, cy * c.height, r + x.lineWidth / 2, 0, Math.PI * 2); x.stroke();
        x.strokeStyle = '#FFD34D'; x.lineWidth = Math.max(3, r / 6); x.beginPath(); x.arc(cx * c.width, cy * c.height, r, 0, Math.PI * 2); x.stroke();
        const t = document.createElement('canvas'), k = 96 / Math.max(c.width, c.height); t.width = Math.max(1, Math.round(c.width * k)); t.height = Math.max(1, Math.round(c.height * k)); t.getContext('2d').drawImage(c, 0, 0, t.width, t.height);
        return { data: c.toDataURL('image/jpeg', 0.85), thumb: t.toDataURL('image/jpeg', 0.6) };
      } catch { return null; }
    }
    const spotNote = (s, shot) => T(`(I pointed at a spot about ${s.x}% from the left and ${s.y}% from the top of the game screen${shot ? '; it is circled in yellow in the attached screenshot' : ''}.)`,
      `（我指的位置在游戏画面从左数约 ${s.x}%、从上数约 ${s.y}% 的地方${shot ? '，截图里用黄圈标出来了' : ''}。）`);
    const setPoint = on => { st.point = !!on && !!ver(); $('#crPoint', root).hidden = !st.point; $('#crPointBtn', root).setAttribute('aria-pressed', st.point); };
    const drawSpot = () => {
      const s = st.spot, chip = $('#crSpot', root), pin = $('#crPin', root);
      chip.hidden = pin.hidden = !s;
      input.placeholder = s ? T('What should change there?', '那里要怎么改？') : T('Make it harder, add a boss…', '难一点、加一个 Boss……');
      if (!s) { chip.innerHTML = ''; return; }
      chip.innerHTML = `<i aria-hidden="true"></i>${T('Spot', '位置')}<button type="button" data-act="spot-x" aria-label="${T('Remove the spot', '去掉这个位置')}">${icon('x')}</button>`;
      const f = $('iframe', frameBox), wr = $('#crFrameWrap', root).getBoundingClientRect(), r = f?.getBoundingClientRect();
      if (r) { pin.style.left = (r.left - wr.left + r.width * s.x / 100) + 'px'; pin.style.top = (r.top - wr.top + r.height * s.y / 100) + 'px'; }
    };
    $('#crPoint', root).addEventListener('click', e => {
      const f = $('iframe', frameBox), r = f?.getBoundingClientRect(); if (!r) return setPoint(false);
      const x = (e.clientX - r.left) / r.width, y = (e.clientY - r.top) / r.height;
      setPoint(false);
      if (x < 0 || x > 1 || y < 0 || y > 1) return;
      st.spot = { x: Math.round(x * 100), y: Math.round(y * 100) }; drawSpot(); input.focus();
    });
    const closeAdd = () => { const m = $('#crAddMenu', root); if (m && !m.hidden) { m.hidden = true; $('[data-act="addmenu"]', root).setAttribute('aria-expanded', 'false'); } };

    // ---------- events ----------
    $('#crForm', root).addEventListener('submit', async e => {
      e.preventDefault(); let t = input.value.trim(); if (!t) return input.focus(); if (st.busy) return;
      let image = st.attach;
      if (st.spot) { const marked = image ? null : await markShot(st.spot); image = image || marked; t += '\n\n' + spotNote(st.spot, !!marked); }
      generate(t, { image, onStart: () => { input.value = ''; grow(); st.spot = null; drawSpot(); drawPrice(); } });
    });
    input.addEventListener('keydown', e => { if (e.key === 'Enter' && !e.shiftKey && !e.isComposing) { e.preventDefault(); $('#crForm', root).requestSubmit(); } });
    input.addEventListener('input', () => { grow(); drawPrice(); });
    // ---------- the model menu ----------
    // what each maker's mark looks like on a row (a letter on its colour; no logos copied)
    const MAKER = { OpenAI: ['O', '#10a37f'], MiniMax: ['M', '#e5484d'], 'Moonshot AI': ['K', '#3e63dd'], Gamie: ['G', '#ff5a1f'] };
    const mark = m => { const [l, c] = MAKER[m.maker] || [(m.maker || m.name || '?').slice(0, 1).toUpperCase(), '#6e6e78']; return `<i class="s3-mk" style="--mk:${c}" aria-hidden="true">${esc(l)}</i>`; };
    const traits = m => (host.zh ? m.traitsZh : '') || m.traits || m.note || '';
    const mName = m => (m.id === 'mock' ? T('Demo', '演示') : m.id === 'auto' ? T('Auto', '自动') : m.name || m.label);
    const drawModel = () => {
      const b = $('#crModel', root); if (!b) return;
      const m = curModel();
      b.querySelector('.s3-mname').textContent = m ? mName(m) : T('Offline', '离线');
      b.disabled = !st.models.length;
    };
    const drawMenu = () => {
      const box = $('#crMMenu', root);
      const rows = st.models.map(m => {
        const on = m.id === st.model, off = m.available === false;
        const price = m.newGame ? `<b>${m.newGame}</b><small>credits</small>` : m.id === 'mock' ? `<b class="free">${T('Free', '免费')}</b>` : '';
        return `<button type="button" class="s3-mrow${on ? ' on' : ''}" role="option" aria-selected="${on}" ${off ? 'aria-disabled="true"' : ''} data-model="${esc(m.id)}">${mark(m)}
          <span class="s3-mt"><span class="s3-mn"><b data-noi18n>${esc(mName(m))}</b>${m.default ? `<em>${T('Recommended', '推荐')}</em>` : ''}</span>
          <span class="s3-md"><span data-noi18n>${esc(m.maker || '')}</span>${m.maker ? ' · ' : ''}<span data-noi18n>${esc(traits(m))}</span></span></span>
          <span class="s3-mp">${off ? `<span class="s3-moff">${T('Unavailable', '暂不可用')}</span>` : price}</span>${on ? icon('check') : ''}</button>`;
      }).join('');
      box.innerHTML = `<div class="s3-mh"><b>${T('AI model', 'AI 模型')}</b><span>${T('Price of a new game. Changes cost what they use.', '价格是做一款新游戏的价钱。修改按实际用量收。')}</span></div>
        <div class="s3-mlist" role="listbox" aria-label="${T('AI model', 'AI 模型')}">${rows}</div>
        ${st.fixModel ? `<p class="s3-mf">${T(`Free fixes and screenshot checks use <span data-noi18n>${esc(st.fixModel.name)}</span>.`, `免费修复和截图检查用 <span data-noi18n>${esc(st.fixModel.name)}</span>。`)}</p>` : ''}`;
    };
    const placeMenu = () => {
      const box = $('#crMMenu', root), b = $('#crModel', root);
      if (box.hidden || !b) return;
      box.style.left = box.style.top = box.style.bottom = '';
      if (innerWidth < 640) return;   // a bottom sheet on phones (kit.css)
      const r = b.getBoundingClientRect(), w = box.offsetWidth, h = box.offsetHeight;
      const left = Math.max(8, Math.min(innerWidth - w - 8, r.right - w));
      const up = r.top - h - 8 >= 8 || r.top > innerHeight - r.bottom;
      box.style.left = left + 'px';
      box.style.top = (up ? Math.max(8, r.top - h - 8) : Math.min(innerHeight - h - 8, r.bottom + 8)) + 'px';
    };
    function openMenu() {
      if (!st.models.length) return;
      drawMenu(); host.apply?.($('#crMMenu', root));
      $('#crMMenu', root).hidden = false; $('#crMBack', root).hidden = false; $('#crModel', root)?.setAttribute('aria-expanded', 'true');
      placeMenu();
      ($('.s3-mrow.on', root) || $('.s3-mrow', root))?.focus({ preventScroll: true });
    }
    function closeMenu(refocus) {
      const box = $('#crMMenu', root); if (box.hidden) return;
      box.hidden = true; $('#crMBack', root).hidden = true; $('#crModel', root)?.setAttribute('aria-expanded', 'false');
      if (refocus) $('#crModel', root)?.focus();
    }
    function chooseModel(id) {
      const m = st.models.find(x => x.id === id);
      if (!m) return;
      if (m.available === false) { host.toast(unavailText({ model: id })); return; }
      st.model = id; try { localStorage.setItem('pb-create-model', id); } catch {}
      closeMenu(true); drawModel(); drawPrice(); if (!ver()) drawMsgs();
    }
    addEventListener('resize', placeMenu);
    $('#crMMenu', root).addEventListener('keydown', e => {
      const rows = [...root.querySelectorAll('.s3-mrow')], i = rows.indexOf(document.activeElement);
      if (e.key === 'ArrowDown' || e.key === 'ArrowUp') { e.preventDefault(); rows[(i + (e.key === 'ArrowDown' ? 1 : rows.length - 1)) % rows.length]?.focus(); }
      if (e.key === 'Escape') { e.stopPropagation(); closeMenu(true); }
      if (e.key === 'Tab') closeMenu();
    });
    root.addEventListener('change', e => { if (e.target.matches('[data-ask]')) cloud?.setAsk(e.target.checked); });
    root.addEventListener('keydown', e => {
      if (e.target.id === 'crIdea' && e.key === 'Enter' && !e.shiftKey && !e.isComposing) { e.preventDefault(); startPlanning(); return; }
      const row = e.target.closest?.('[data-row]'); if (row && (e.key === 'Enter' || e.key === ' ') && e.target === row) { e.preventDefault(); row.click(); return; }
      if (e.key === 'Escape') { if (st.point) setPoint(false); else if (st.hist || st.tune) { st.hist = st.tune = false; drawDrawers(); } closeAdd(); }
    });
    // A Gamie template becomes version 1 of a new project (0 credits): from the start screen's cards or the templates page
    async function fromRecipe(id) {
      const r = (host.recipes || []).find(x => x.id === id); if (!r) return false;
      try { const html = await (await fetch(r.src)).text(); st.project = newProject(); st.project.title = r.title; st.project.versions.push({ html, summary: `Started from the Gamie template ${r.title}.`, prompt: `Template: ${r.title}`, at: Date.now(), model: 'recipe', credits: 0 }); st.project.messages.push({ role: 'ai', text: `${T('Started from the Gamie template ', '从 Gamie 模板开始：')}${r.title}`, v: 0 }); st.cur = 0; st.ready = null; drawAll(); save(); return true; } catch { host.toast(T('Could not load that template', '无法加载这个模板')); return false; }
    }
    root.addEventListener('click', async e => {
      if (e.target.closest('#crModel')) { $('#crMMenu', root).hidden ? openMenu() : closeMenu(); return; }
      const mr = e.target.closest('[data-model]'); if (mr) { chooseModel(mr.dataset.model); return; }
      if (!e.target.closest('#crMMenu')) closeMenu();
      if (!e.target.closest('.s3-add')) closeAdd();
      const at = e.target.closest('[data-attach]'); if (at) { closeAdd(); st.attachSlot = $('#crIdea', root) || isWiz() ? 'wiz' : at.dataset.attach; fileIn.click(); return; }   // before a game exists every image button attaches to the idea
      const rx = e.target.closest('[data-ref-x]'); if (rx) { if (rx.dataset.refX === 'wiz') { st.wiz.ref = null; drawMsgs(); } else { st.attach = null; drawAtt(); } return; }
      // a genre fills in its written prompt and picks its crew member; the person can edit it before planning
      const gn = e.target.closest('[data-genre]');
      if (gn) { const g = host.genres.find(x => x.id === gn.dataset.genre), box = $('#crIdea', root); if (g && box) { st.wiz.genre = g.id; st.wiz.orientation = g.orient || st.wiz.orientation; box.value = T(g.prompt[0], g.prompt[1]); drawView(); host.track('create/genre', g.id, true); } return; }
      // change ideas only fill the chat box; nothing is sent until the person sends it
      const tr = e.target.closest('[data-try]'); if (tr) { input.value = tr.dataset.try; grow(); drawPrice(); input.focus(); return; }
      // first-game rating: counted on the server (counts only), remembered in the chat so it's asked once
      const rb = e.target.closest('[data-rate]');
      if (rb) {
        const tip = rateTip();
        if (tip) { tip.rated = +rb.dataset.rate; save(); }
        cloud?.req('/api/metrics/rate', { method: 'POST', body: { score: +rb.dataset.rate } }).catch(() => {});
        st.share = +rb.dataset.rate >= 4 && cloud && !st.project?.gameId ? 'pub' : 'tell';
        drawMsgs();
        clearTimeout(st.shareT); st.shareT = setTimeout(() => { st.share = null; drawRate(); }, 15000);
        return;
      }
      // the card: open a row to see the other choices, pick one, pick a look, build
      const pk = e.target.closest('[data-pick]');
      if (pk) {
        const w = st.wiz, [k, v] = pk.dataset.pick.split(':');
        if (/^q\d$/.test(k)) w.answers[+k.slice(1)] = +v;
        else if (k === 'setup' && (v === 'arcade' || v === 'levels')) w.mode = v;
        else if (k === 'setup') { const [pl, o] = v.split('-'); w.platform = pl; if (o) w.orientation = o; }
        drawView(); return;
      }
      const row = e.target.closest('[data-row]'); if (row) { const on = !row.classList.contains('open'); $$('[data-row].open', root).forEach(r => { r.classList.remove('open'); r.setAttribute('aria-expanded', 'false'); }); row.classList.toggle('open', on); row.setAttribute('aria-expanded', on); return; }
      const ws = e.target.closest('[data-style]'); if (ws) { st.wiz.style = +ws.dataset.style; drawView(); return; }
      if (e.target.closest('[data-wiz-start]')) { startPlanning(); return; }
      if (e.target.closest('[data-wiz-edit]')) { st.wiz.step = 'idea'; st.wiz.err = ''; drawMsgs(); return; }
      if (e.target.closest('[data-wiz-build]')) { buildFromWizard(); return; }
      const rc = e.target.closest('[data-recipe]'); if (rc) { if (st.busy) { host.toast(T('Wait for the current generation to finish, or stop it first.', '先等这次生成结束，或者先停止它。')); return; } await fromRecipe(rc.dataset.recipe); return; }
      const g = e.target.closest('[data-goto]'); if (g) { st.cur = +g.dataset.goto; st.fixStreak = 0; st.fresh = -1; st.fixCheck = -1; st.ready = null; ensureHtml().then(() => { drawMsgs(); drawVersions(); drawFrame(); drawPrice(); drawTune(); }); return; }
      const op = e.target.closest('[data-open]'); if (op) {
        if (st.busy) { host.toast(T('Wait for the current generation to finish, or stop it first.', '先等这次生成结束，或者先停止它。')); return; }   // the running generation belongs to this project; switching would lose its result
        const item = st.list.find(x => x.id === op.dataset.open);
        $('#crProjects', root).hidden = true; $('#crProjBtn', root).setAttribute('aria-expanded', 'false');
        st.ready = null; st.spot = null; drawSpot();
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
        if (st.project?.id === dl.dataset.del) { st.project = null; st.cur = -1; st.wiz = newWiz(); st.ready = null; drawAll(); }
        drawProjects(); return;
      }
      if (!e.target.closest('.cr-projects') && !e.target.closest('#crProjBtn')) { $('#crProjects', root).hidden = true; $('#crProjBtn', root).setAttribute('aria-expanded', 'false'); }
      if (e.target.closest('#crProjBtn')) { const box = $('#crProjects', root), on = box.hidden; box.hidden = !on; e.target.closest('#crProjBtn').setAttribute('aria-expanded', on); if (on) drawProjects(); return; }
      const a = e.target.closest('[data-act]')?.dataset.act; if (!a) return;
      if (a === 'new') { if (st.busy) return; $('#crProjects', root).hidden = true; st.project = null; st.cur = -1; st.wiz = newWiz(); st.attach = null; st.ready = null; st.spot = null; st.hist = st.tune = false; setPoint(false); drawAtt(); drawSpot(); drawAll(); }
      if (a === 'resume') { const p = st.project, j = p && jobs.get(p.id); if (j && !st.busy) { p.messages = p.messages.filter(m => !m.pending); resumeJob(p, j); } else host.toast(T('That generation is no longer running. Try again.', '那次生成已经不在运行了，请再试一次。')); return; }
      if (a === 'topup-resume') { topUpAndContinue(); return; }
      if (a === 'models') { openMenu(); return; }
      // after a reload there is no request in memory: the first thing asked in this project is sent again
      if (a === 'retry') { const req = st.lastReq || (() => { const m = st.project?.messages.find(x => x.role === 'user'); return m ? { prompt: m.text } : null; })(); if (req && !st.busy) generate(req.prompt, { error: req.error, retry: !!st.lastReq || st.project.messages[st.project.messages.length - 1]?.role === 'error', image: req.image }); return; }
      if (a === 'notify') { toggleNotify(e.target.closest('[data-act]')); return; }
      if (a === 'stop' && st.busy) { const j = st.busy.job, p = st.project; st.busy.ctl.abort(); if (j) apiReq(`/api/generate/${j}/stop`, { method: 'POST' }).then(() => stopCharge(j, p)).catch(() => {}); }
      if (a === 'play-now') { st.ready = null; drawReady(); try { $('iframe', frameBox)?.focus(); } catch {} clearTimeout(st.rateT); st.rateT = setTimeout(() => { st.rateOn = true; drawRate(); }, 25000); return; }
      if (a === 'rate-x') { const tip = rateTip(); if (tip) { tip.skipped = true; save(); } drawRate(); return; }
      if (a === 'history') { st.hist = !st.hist; if (st.hist) st.tune = false; drawDrawers(); return; }
      if (a === 'tune') { st.tune = !st.tune; if (st.tune) st.hist = false; drawDrawers(); return; }
      if (a === 'close-d') { st.hist = st.tune = false; drawDrawers(); return; }
      if (a === 'addmenu') { const m = $('#crAddMenu', root), on = m.hidden; m.hidden = !on; e.target.closest('[data-act]').setAttribute('aria-expanded', on); return; }
      if (a === 'point') { setPoint(!st.point); return; }
      if (a === 'spot-x') { st.spot = null; drawSpot(); input.focus(); return; }
      if (a === 'phone') { st.phoneView = !st.phoneView; drawFrame(); if (st.spot) drawSpot(); return; }
      if (a === 'restart') drawFrame();
      if (a === 'assets') { closeAdd(); openAssets(); return; }
      if (a === 'code') { const c = $('#crCode', root), on = c.hidden; c.hidden = !on; frameBox.hidden = on; e.target.closest('button').setAttribute('aria-pressed', on); }
      if (a === 'full') { const el = $('#crFrameWrap', root); (el.requestFullscreen || el.webkitRequestFullscreen)?.call(el); }
      if (a === 'download' && fileCount(ver())) { downloadZip(); return; }
      if (a === 'download') { const v = ver(); if (!v) return; const b = new Blob([withAssets(v.html, st.project)], { type: 'text/html' }), u = URL.createObjectURL(b), l = document.createElement('a'); l.href = u; l.download = `${slug(st.project.title)}-v${st.cur + 1}.html`; document.body.append(l); l.click(); l.remove(); setTimeout(() => URL.revokeObjectURL(u), 3000); host.track('create/download', '', true); }
      if (a === 'publish') publishDialog();
      if (a === 'share-pub') { st.share = null; drawRate(); publishDialog(); }
      if (a === 'share-x') { st.share = null; drawRate(); }
      if (a === 'genres') { $('.s3-genres', root)?.classList.add('all'); return; }
      if (a === 'fix' && st.err) { const m = st.err; hideErr(); generate('', { error: m }); }
      if (a === 'dismiss') hideErr();
      if (a === 'back') { const k = +e.target.closest('[data-v]').dataset.v; hideErr(); if (k >= 0) { st.cur = k; st.fixStreak = 0; st.fresh = -1; st.ready = null; ensureHtml().then(() => { drawMsgs(); drawVersions(); drawFrame(); drawPrice(); drawTune(); }); } }
      if (a === 'signin') { if (await cloud?.signIn()) { await moveLocal(); drawProjects(); } }
      if (a === 'topup') cloud?.topUp();
      if (a === 'ledger') ledgerDialog();
      if (a === 'tokens') { $('.cr-menu', root)?.removeAttribute('open'); cloud?.tokens(); }
      if (a === 'name') { $('.cr-menu', root)?.removeAttribute('open'); nameDialog(); }
      if (a === 'signout') { await cloud?.signOut(); }
    });
    addEventListener('resize', () => { if (st.spot && root.isConnected) drawSpot(); });
    const onMsg = e => {
      const f = $('iframe', frameBox);
      if (!root.isConnected) return removeEventListener('message', onMsg);
      if (f && e.source === f.contentWindow && e.data && typeof e.data.__pbErr === 'string' && !st.err) onGameErr(e.data.__pbErr);
      // the game saves progress through the Gamie SDK: in the studio, saves last until the page is reloaded
      if (f && e.source === f.contentWindow && e.data && e.data.__pbGame === 'save' && typeof e.data.data === 'string') st.save = e.data.data;
      if (f && e.source === f.contentWindow && e.data && e.data.__pbGame === 'load' && typeof e.data.id === 'string') { try { f.contentWindow.postMessage({ __pbReply: e.data.id, data: st.save ?? null }, '*'); } catch {} }
      // the game reported a score through the Gamie SDK: once published, it goes on the game's leaderboard
      if (f && e.source === f.contentWindow && e.data && (e.data.__pbGame === 'gameOver' || e.data.__pbGame === 'score') && typeof e.data.score === 'number' && Date.now() - (st.scoreAt || 0) > 4000) {
        st.scoreAt = Date.now();
        host.toast(host.zh ? `排行榜已接通：游戏上报了 ${e.data.score} 分。发布后会进入这款游戏的排行榜。` : `Leaderboard works: the game reported a score of ${e.data.score}. Once published, scores go on its leaderboard.`);
      }
      // achievements and share (game.platform, engine v1.2): the studio says they work; the game page answers them for real
      if (f && e.source === f.contentWindow && e.data?.__pbGame === 'achievement' && /^[a-z0-9][a-z0-9-]{0,39}$/.test(e.data.id || '')) host.toast(T(`Achievement unlocked: ${e.data.id.replace(/-/g, ' ')}. Once published, players see this too.`, `解锁成就：${e.data.id.replace(/-/g, ' ')}。发布后玩家也会看到。`));
      if (f && e.source === f.contentWindow && e.data?.__pbGame === 'share' && Date.now() - (st.shareAt || 0) > 4000) { st.shareAt = Date.now(); host.toast(T('Sharing works: once published, this opens the share sheet with the game’s link.', '分享已接通：发布后，这里会打开分享面板，带上游戏链接。')); }
    };
    addEventListener('message', onMsg);

    // ---------- start: models and account from the server, then a project ----------
    (async () => {
      drawAcct();
      let h = null;
      try { h = cloud ? await cloud.ready : await (await fetch(`${host.api}/api/health`)).json(); } catch {}
      st.models = h?.models || []; st.real = !!h?.real; st.fixModel = h?.fixModel || null; if (h?.credit) st.credit = { ...st.credit, ...h.credit };
      if (!st.models.length) {
        $('#crSend', root).disabled = true;
      } else {
        let saved = null; try { saved = localStorage.getItem('pb-create-model'); } catch {}
        saved = OLD_IDS[saved] || saved;   // 'auto', 'standard', 'strong' from before the menu
        const usable = m => m && m.available !== false;
        const want = st.models.find(m => m.id === saved), dflt = st.models.find(m => m.id === h?.default) || st.models.find(m => m.default && usable(m));
        // the model picked last time, else the recommended one, else the first that can run (the demo model locally)
        st.model = (usable(want) ? want : usable(dflt) ? dflt : st.models.find(usable) || st.models[0]).id;
        // the saved pick can't run right now: say so, rather than quietly using another one
        if (want && !usable(want)) host.toast(T(`${want.name} is unavailable right now, so the menu is on ${modelName(st.model)}. You can change it.`, `${want.name} 现在用不了，菜单先选了 ${modelName(st.model)}，可以换。`));
      }
      drawModel();
      drawAcct();
      // a game started from a prompt box (home, #/create): straight to planning when it is free, so the next screen is the card
      let seed = null; try { seed = JSON.parse(sessionStorage.getItem('pb-create-seed') || 'null'); sessionStorage.removeItem('pb-create-seed'); } catch {}
      // "Start with this template" on the templates page (#/game/<id>)
      if (seed?.recipe && await fromRecipe(String(seed.recipe))) { host.apply?.(root); return; }
      if (seed?.idea && st.models.length) {
        st.project = null; st.cur = -1;
        st.wiz = { ...newWiz(), platform: seed.platform || 'both', orientation: seed.platform === 'computer' ? '' : (seed.orientation || 'landscape'), mode: seed.mode || 'arcade', genre: GENRE_CREW[seed.genre] ? seed.genre : '', idea: String(seed.idea).slice(0, 4000), step: 'idea', ...(seed.ref?.data && seed.ref?.thumb ? { ref: { data: String(seed.ref.data), thumb: String(seed.ref.thumb) } } : {}) };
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
