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
window.playbook=window.playbook||(function(){var n=0,w={},L={};function num(v){return typeof v==='number'&&isFinite(v)?Math.floor(v):null}function g(t,v){try{P.postMessage({__pbGame:t,score:num(v)},'*')}catch(e){}}
function ask(m,ms,f){return new Promise(function(r){var id='l'+(++n);var t=setTimeout(function(){delete w[id];r(null)},ms);w[id]=function(d){clearTimeout(t);try{r(f?f(d):d)}catch(e){r(null)}};m.id=id;try{P.postMessage(m,'*')}catch(e){}})}
addEventListener('message',function(e){var d=e.data;if(e.source!==P||!d)return;if(d.__pbReply&&w[d.__pbReply]){var f=w[d.__pbReply];delete w[d.__pbReply];f(d.data==null?null:d.data)}else if(typeof d.__pbEvent==='string'&&L[d.__pbEvent])L[d.__pbEvent].slice().forEach(function(f){try{f(d.data)}catch(x){}})});
return{v:2,ready:function(){g('ready')},start:function(){g('start')},gameOver:function(v){return ask({__pbGame:'gameOver',score:num(v)},10000)},submitScore:function(v){return ask({__pbGame:'score',score:num(v)},10000)},
scores:function(){return ask({__pbGame:'scores'},6000)},signIn:function(){return ask({__pbGame:'signIn'},6000)},on:function(t,f){if(typeof f==='function')(L[t]=L[t]||[]).push(f)},
save:function(v){try{var j=JSON.stringify(v);if(j&&j.length<=16384)P.postMessage({__pbGame:'save',data:j},'*')}catch(e){}},
load:function(){return ask({__pbGame:'load'},1500,function(j){return j==null?null:JSON.parse(j)})}}})();
var s=function(m){errs++;try{P.postMessage({__pbErr:String(m).slice(0,1500)},'*')}catch(e){}};
addEventListener('error',function(e){s((e.message||'Script error')+(e.lineno?' (line '+e.lineno+')':''))});
addEventListener('unhandledrejection',function(e){var r=e.reason;s('Unhandled promise rejection: '+(r&&r.message||r))});
var ce=console.error;console.error=function(){s([].slice.call(arguments).join(' '));return ce.apply(console,arguments)};
var raf=window.requestAnimationFrame;window.requestAnimationFrame=function(cb){return raf.call(window,function(t){frames++;cb(t)})};
var cs='';setInterval(function(){var g=window.__GAMIE_CONFIG__;if(!g||!g.schema)return;try{var j=JSON.stringify([g.schema,g.values]);if(j!==cs&&j.length<20000){var o=JSON.parse(j);P.postMessage({__pbGame:'config',schema:o[0],values:o[1]},'*');cs=j}}catch(e){}},500);
var up=0,ft=setInterval(function(){if(document.readyState!=='complete'||document.querySelector('.gm-load'))return;up++;var c=document.querySelector('canvas');if(frames>2||(!c&&up>1)||up>10){clearInterval(ft);try{P.postMessage({__pbGame:'first'},'*')}catch(e){}}},300);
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
if(d.__pbCmd==='input'){if(!d.quiet)try{window.focus()}catch(x){}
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
    const { esc } = host, cloud = host.cloud;
    // ids from before the model menu (2026-12-09), as saved in this browser and in old versions
    // ('auto' is the menu's Auto row again since 2026-12-09: the server picks the model, and each result names it)
    const OLD_IDS = { standard: 'gpt-6.2-sol', strong: 'gpt-6.2-astra', 'standard-b': 'kimi-k3.1-pro' };
    // the server's answers that mean "this model can't run, pick another" (worker index.ts payer, gen.ts errorCode)
    const MODEL_CODES = ['model_unavailable', 'model_region', 'unknown_model'];
    // short: a "Pick another model" link follows, so the sentence that says so is left out
    const unavailText = (d, short) => {
      const name = modelName(d?.model) || 'This model';
      const [en] = d?.code === 'model_region' ? [`${name} isn’t offered in your region.`]
        : d?.code === 'unknown_model' ? ['That model isn’t on the menu any more.']
        : /busy/i.test(d?.msg || d?.error || '') ? [`${name} is busy right now. Try again in a minute${short ? '.' : ', or pick another model.'}`]
        : [`${name} is unavailable right now.`];
      return short || /busy/i.test(d?.msg || d?.error || '') ? en : `${en} Pick another model.`;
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
            <a class="s3-ic s3-back" href="#/" aria-label="Back">${icon('back')}</a>
            <button class="cr-proj" id="crProjBtn" aria-expanded="false" aria-haspopup="true"><span class="cr-proj-k">Project</span><span class="cr-proj-t" id="crTitle">New game</span>${icon('chev')}</button>
            ${tool('new', 'plus', 'New game')}
            <span class="cr-sync" id="crSync"></span>
            <div class="cr-projects" id="crProjects" hidden></div>
          </div>
          <div class="s3-top-r">
            ${tool('history', 'history', 'History', 'id="crHistBtn" aria-expanded="false" hidden')}
            <div class="cr-acct" id="crAcct"></div>
            <button class="s3-pub" data-act="publish" id="crPub">Publish</button>
          </div>
        </header>
        <section class="s3-stage">
          <div class="s3-view" id="crView"></div>
          <div class="s3-play">
            <div class="s3-frame" id="crFrameWrap">
              <div class="cr-frame" id="crFrame"></div>
              <pre class="cr-code" id="crCode" hidden></pre>
              <div class="s3-tools">
                ${tool('restart', 'restart', 'Restart the game')}
                ${tool('phone', 'phone', 'Phone view', 'aria-pressed="false"')}
                ${tool('code', 'code', 'Show the code', 'aria-pressed="false"')}
                ${tool('download', 'download', 'Download HTML')}
                ${tool('full', 'full', 'Full screen')}
              </div>
              <div class="s3-load" id="crLoad" hidden><span class="s3-load-dots" aria-hidden="true"><i></i><i></i><i></i></span><span>Loading the game…</span></div>
              <div class="s3-point" id="crPoint" hidden><span>Click the part of the game you want to change</span></div>
              <span class="s3-pin" id="crPin" hidden aria-hidden="true"></span>
              <div class="s3-ready" id="crReady" hidden></div>
              <div class="cr-err s3-err" id="crErr" hidden><span id="crErrText"></span><button class="s3-btn" data-act="fix" id="crFixBtn">Fix it</button><button class="s3-btn ghost" data-act="back" id="crBackBtn" hidden></button><button class="s3-ic sm" data-act="dismiss" aria-label="Dismiss">${icon('x')}</button></div>
            </div>
          </div>
          <div class="s3-dock" id="crDock">
            <div class="s3-meta"><div class="s3-vers" id="crVer" aria-label="Versions"></div><div class="s3-rate" id="crRate" hidden></div><span class="s3-fine" id="crFine"></span></div>
            <div class="s3-work" id="crBuild" hidden></div>
            <div class="s3-note" id="crNote" hidden></div>
            <div class="s3-chips" id="crChips"></div>
            <form class="s3-box" id="crForm">
              ${tool('point', 'target', 'Point at something to change it', 'id="crPointBtn" aria-pressed="false"')}
              <span class="s3-spot" id="crSpot" hidden></span>
              <div class="cr-att" id="crAtt" hidden></div>
              <textarea id="crIn" rows="1" maxlength="4000" placeholder="Make it harder, add a boss…" aria-label="Describe what to change"></textarea>
              <div class="s3-add">
                ${tool('addmenu', 'plus', 'Add an image or a sound', 'aria-expanded="false" aria-haspopup="true"')}
                <div class="s3-addm" id="crAddMenu" hidden><button type="button" data-attach="chat">${icon('image')}<span>Reference image for this change</span></button><button type="button" data-act="assets">${icon('assets')}<span class="cr-acount">Use my own images and sounds</span></button></div>
              </div>
              ${tool('tune', 'tune', 'Tune (free)', 'id="crTuneBtn" aria-pressed="false" hidden')}
              <span class="s3-dmode" id="crDMode" hidden></span>
              <span class="s3-mslot" id="crMSlot"><span class="s3-model"><button type="button" class="s3-mbtn" id="crModel" aria-haspopup="listbox" aria-expanded="false" aria-controls="crMMenu" title="Choose the AI model">${icon('spark')}<span class="s3-mname">…</span>${icon('chev')}</button></span></span>
              <button class="s3-send" type="submit" id="crSend" aria-label="Send">${icon('send')}</button>
            </form>
          </div>
          <aside class="s3-drawer left" id="crHist" aria-label="History"><header><b>History</b>${tool('close-d', 'x', 'Close')}</header><div class="cr-msgs s3-in" id="crMsgs" aria-live="polite"></div></aside>
          <aside class="s3-drawer right" id="crTuneD" aria-label="Tune"><header><b>Tune · <span class="s3-free">free</span></b>${tool('close-d', 'x', 'Close')}</header><div class="s3-in" id="crTune"></div></aside>
          <input type="file" id="crFile" accept="image/png,image/jpeg,image/webp,image/gif,image/*" hidden>
          <div class="s3-mback" id="crMBack" hidden></div>
          <div class="s3-mmenu" id="crMMenu" role="dialog" aria-label="AI model" hidden></div>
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
        ? `<button class="cr-bal" data-act="topup" title="Your credits. Click to top up."><b>${u.balance}</b><span>credits</span><i>+</i></button><details class="cr-menu"><summary aria-label="Account"><span class="cr-ava">${esc((u.name || '?').slice(0, 1).toUpperCase())}</span></summary><div><b class="cr-who">${esc(u.name)}</b><button class="link" data-act="ledger">Credit history</button><button class="link" data-act="name">Display name</button>${u.admin ? `<a class="link" href="#/create/admin">Moderation</a>` : ''}<button class="link" data-act="signout">Sign out</button></div></details>`
        : `<button class="btn btn-sm" data-act="signin">Sign in</button>`;
      const sy = $('#crSync', root);
      sy.innerHTML = st.syncErr ? `<span class="bad" title="${esc(st.syncErr)}">Not saved</span>` : st.project?.versions.length ? `<span>${u && st.project.cloud ? 'Saved to your account' : 'Saved in this browser'}</span>` : '';
    };
    cloud?.on(() => {
      // signed out (or the session ended) with an account's project open: close it, its copy here is already gone (cloud.js forgetLocal)
      if (!cloud.user && st.project?.cloud && !st.busy) { st.project = null; st.cur = -1; st.wiz = newWiz(); st.ready = null; drawAll(); }
      drawAcct(); drawPrice(); drawPub();
    });

    // ---------- rendering ----------
    const ver = () => st.project?.versions[st.cur];
    const isWiz = () => { const p = st.project; return !p || (!p.messages.length && !p.versions.length); };
    // which screen owns the stage: start → planning → card (before any project), then wait → play (or fail)
    const modeOf = () => big.show && bigSaved() ? 'big' : isWiz() ? (st.wiz.step === 'planning' ? 'planning' : st.wiz.plan && st.wiz.step === 'card' ? 'card' : 'start')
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
    const PLAT = () => [['both', 'Phone and computer'], ['computer', 'Computer'], ['phone-portrait', 'Phone, held upright'], ['phone-landscape', 'Phone, sideways']];
    const MODES = () => [['arcade', 'Arcade', 'one run, one high score'], ['levels', 'Levels', '1 to 3 stars each, progress saved']];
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
      ? ['Read the request', 'Set up the scene', 'Write the gameplay', 'Start the game']
      : ['Read the request', 'Change the code', 'Start the game'];
    const stageOf = msg => /writ|chang|rewrit|写|改/i.test(msg || '') ? 1 : 0;
    const CELLS = 24;
    const fill = b => {
      const at = b?.stage || 0, last = STEPS().length - 1, k = Math.floor((b?.chars || 0) / (ver() ? 2048 : 5120));
      if (at >= last) return CELLS - 2;
      if (ver()) return at === 0 ? 2 : Math.min(CELLS - 3, 6 + k);
      return at === 0 ? 1 : at === 1 ? Math.min(8, 4 + k) : Math.min(CELLS - 3, 9 + k);
    };
    const cells = (n, cls = '') => `<div class="s3-bar ${cls}" aria-hidden="true">${Array.from({ length: CELLS }, (_, i) => `<i class="${i < n ? 'f' : i === n ? 'n' : ''}"></i>`).join('')}</div>`;
    const notifyBtn = () => `<button type="button" class="s3-notify ${notifyOn() ? 'on' : ''}" data-act="notify" aria-pressed="${notifyOn()}" title="Flash this tab and play a sound when it is done, if you are in another tab"><i class="s3-tog" aria-hidden="true"></i><span>Tell me when it’s ready</span></button>`;
    // an error in the chat: what went wrong and, on the newest one, what to do about it
    const errHTML = (m, isLast) => `<div class="cr-msg bad"><span>${esc(m.text)}</span>${isLast && !st.busy ? [
        m.retry ? `<button class="link" data-act="retry">Try again</button>` : '',
        m.pending ? `<button class="link" data-act="resume">Check again</button>` : '',
        m.resume ? `<button class="link" data-act="topup-resume">Top up and continue</button>` : '',
        m.models ? `<button class="link" data-act="models">Pick another model</button>` : ''].join('') : ''}${m.topup ? `<button class="link" data-act="topup">Get credits</button>` : ''}${m.signin ? `<button class="link" data-act="signin">Sign in</button>` : ''}</div>`;
    const costTag = m => m.overtime ? `Free small change · ${m.left} left today` : m.free ? 'Error fixed' : m.credits ? `${m.credits} credits` : '0 credits';
    const msgHTML = (m, p) => m.role === 'user'
      ? `<div class="cr-msg me">${IMG_RE.test(m.img || '') ? `<img class="cr-msg-img" src="${m.img}" alt="Reference image">` : ''}${esc(String(m.text || '').replace(/\n\n[(（](?:I pointed|我指的)[\s\S]*$/, ''))}</div>`
      : m.role === 'tip' ? `<p class="s3-hnote">First game ready${m.rated > 0 ? ` · ${'★'.repeat(m.rated)}` : ''}</p>`
      : m.role === 'error' ? errHTML(m, m === p.messages[p.messages.length - 1])
      : `<div class="cr-msg ai"><div class="cr-v"><button class="cr-vtag ${m.v === st.cur ? 'on' : ''}" data-goto="${+m.v || 0}" title="${m.v === st.cur ? 'Playing this version' : 'Open this version'}">v${m.v + 1}</button><span class="cr-cost ${m.free || m.overtime || !m.credits ? 'free' : ''}">${costTag(m)}</span>${m.fixed ? `<span class="cr-cost">fixed price</span>` : ''}${modelName(m.model) ? `<span class="cr-cost cr-by">${esc(modelName(m.model))}</span>` : ''}${m.mode === 'edit' ? `<span class="cr-cost">small edit</span>` : ''}</div><p>${esc(m.text || 'Done.')}</p>${m.changed?.length ? `<p class="cr-changed">Changed <span>${m.changed.slice(0, 6).map(f => `<code>${esc(f)}</code>`).join(' ')}${m.changed.length > 6 ? ` +${m.changed.length - 6}` : ''}</span></p>` : ''}</div>`;
    // the History drawer (everything said and what each change cost), the error line in the dock, then the stage
    const drawMsgs = () => {
      const p = st.project, wiz = isWiz();
      msgs.innerHTML = wiz ? `<p class="s3-hnote">What you ask for and what each change cost shows up here.</p>`
        : (p.plan ? `<details class="cr-plan"><summary>Game plan</summary><pre>${esc(p.plan)}</pre></details>` : '') + p.messages.map(m => msgHTML(m, p)).join('');
      if (st.busy) msgs.insertAdjacentHTML('beforeend', `<div class="cr-msg ai busy"><span class="cr-spin" aria-hidden="true"></span><span id="crStatus">${esc(st.busy.status)}</span><span class="cr-size" id="crSize"></span><button class="link" data-act="stop">Stop</button></div>`);
      msgs.scrollTop = msgs.scrollHeight;
      const last = p?.messages[p.messages.length - 1], note = $('#crNote', root);
      note.hidden = !(last?.role === 'error' && !st.busy && ver());
      note.innerHTML = note.hidden ? '' : errHTML(last, true);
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
      if (m === 'big') { drawBig(was !== 'big'); return; }   // big mode (R2) draws itself, and only when what it shows changed
      if (m === 'wait' && was === 'wait' && $('.s3-wait', view)) { updBuild(); return; }   // keep the mini game running
      view.innerHTML = m === 'start' ? startHTML() : m === 'planning' ? planningHTML() : m === 'card' ? cardHTML() : m === 'wait' ? waitHTML() : failHTML();
      const slot = $('[data-mslot]', view); if (slot && ml) slot.append(ml);
      if (m === 'wait') updBuild();
      if (m === 'start') bigEstimate();
      const box = $('#crIdea', root);
      if (box && (had || was !== 'start')) setTimeout(() => { box.focus({ preventScroll: true }); box.setSelectionRange(box.value.length, box.value.length); }, 30);
    };
    // a small game from the Toolkit while the real one is made (our own demos, mechanics/*.html)
    const MINI = { hopper: ['double-jump', 'Double jump'], ops: ['muzzle-flash', 'Muzzle flash'], racer: ['dash-trail', 'Dash trail'], cabby: ['topdown-movement', 'Top-down movement'], blocks: ['pickup-magnet', 'Pickup magnet'], beat: ['button-juice', 'Button juice'], gamie: ['grapple-hook', 'Grapple hook'] };
    const mmss = s => `${Math.floor(s / 60)}:${String(s % 60).padStart(2, '0')}`;
    // the real time since this run started, on the waiting room and the dock's progress line
    const tick = setInterval(() => {
      if (!root.isConnected) { clearInterval(tick); return; }
      $$('[data-since]', root).forEach(el => { el.textContent = mmss(Math.max(0, Math.floor((Date.now() - +el.dataset.since) / 1000))); });   // big mode
      const t0 = st.busy?.t0; if (!t0) return;
      $$('[data-elapsed]', root).forEach(el => { el.textContent = mmss(Math.max(0, Math.floor((Date.now() - t0) / 1000))); });
    }, 1000);
    const waitHTML = () => {
      const p = st.project, b = st.busy, [mf, mn, mz] = MINI[crewOf()] || MINI.gamie;
      return `<div class="s3-wait">
        <div class="s3-wait-l" role="status">
          <div class="s3-mini"><span class="s3-mini-art glow">${crew('work')}</span><div><b>${esc(p?.title || 'Your game')}</b><span>${tagLine()}</span></div></div>
          <div class="s3-prog"><div class="s3-prog-h"><span class="s3-now">${PX3}<span id="s3Now">${esc(b?.status || '')}</span></span><span class="s3-time" data-elapsed>${b?.t0 ? mmss(Math.max(0, Math.floor((Date.now() - b.t0) / 1000))) : '0:00'}</span></div>
            ${cells(fill(b))}
            <small class="s3-steps"><b id="s3Step"></b><span id="s3StepName"></span><span id="s3Kb"></span></small></div>
          <div class="s3-pics" id="s3Art" hidden></div>
          <div class="s3-acts">${notifyBtn()}<button type="button" class="s3-lnk" data-act="stop" title="Free until the model starts writing. After that, a new game costs its price and a change costs what it has used.">Stop</button></div>
          <p class="s3-leave">You can leave this page. Your game keeps being made and waits for you here.</p>
        </div>
        <div class="s3-wait-r"><span class="s3-wl">Play while you wait · <b>${mn}</b></span><iframe src="mechanics/${mf}.html" title="A small game while you wait" sandbox="allow-scripts" loading="lazy"></iframe></div>
      </div>`;
    };
    const failHTML = () => {
      const p = st.project, last = p.messages[p.messages.length - 1];
      return `<div class="s3-fail"><span class="s3-fail-art">${crew()}</span><b>${esc(p.title || 'Your game')}</b>
        ${last?.role === 'error' ? errHTML(last, true) : `<p class="s3-hnote">This game has no version yet.</p>`}
        <div class="s3-acts">${last?.role === 'error' && (last.retry || last.resume || last.pending || last.signin) ? '' : `<button type="button" class="s3-go" data-act="retry">Build it again</button>`}<button type="button" class="s3-btn ghost" data-act="new">Start over</button></div></div>`;
    };
    // the dock: what a change costs (real numbers only), change ideas, and the progress line while a change is made
    const CHIPS = [['Make it harder'], ['Add sound effects'], ['Add a boss'], ['Make hits feel punchier'], ['Try a different colour palette']];
    const drawChips = () => {
      const own = (st.project?.ideas || []).slice(0, 3).map(x => [x.t, x.p]);
      const all = [...own, ...CHIPS.map(([en]) => [en, en])].slice(0, 6);
      $('#crChips', root).innerHTML = all.map(([t, p], i) => `<button type="button" class="${i < own.length ? 'own' : ''}" data-try="${esc(p)}">${esc(t)}</button>`).join('');
    };
    const drawBuild = () => {
      const box = $('#crBuild', root), b = st.busy, on = !!b && !!ver();
      box.hidden = !on; $('#crChips', root).hidden = on;
      box.innerHTML = on ? `<div class="s3-work-h">${PX3}<b id="crStatus2">${esc(b.status)}</b><span class="s3-kb" id="crSize2"></span><span class="s3-time" data-elapsed>0:00</span>${notifyBtn()}<button type="button" class="s3-lnk" data-act="stop" title="Free until the model starts writing. After that, a new game costs its price and a change costs what it has used.">Stop</button></div>${cells(fill(b))}` : '';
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
      box.innerHTML = `<div class="s3-ready-in"><span class="s3-ready-crew glow">${crew('done')}<span class="s3-confetti" aria-hidden="true">${bits}</span></span><span class="s3-clear">STAGE CLEAR</span><h3>${esc(st.project?.title || 'Your game')}</h3><p class="s3-ready-sub">Your game is ready</p>
          <div class="s3-stats">${r.secs ? `<span><small>Built in</small><b>${mmss(r.secs)}</b></span>` : ''}${r.credits ? `<span><small>Cost</small><b>${r.credits}</b></span>` : ''}<span><small>Version</small><b>v${r.v + 1}</b></span></div>
          <button type="button" class="s3-go big" data-act="play-now">${icon('play')}<span>Play</span></button></div>`;
      setTimeout(() => $('[data-act="play-now"]', box)?.focus({ preventScroll: true }), 60);
    };
    // after the first play: one quick question (counts only, asked once per game)
    const rateTip = () => [...(st.project?.messages || [])].reverse().find(m => m.role === 'tip' && !m.rated && !m.skipped);
    const drawRate = () => {
      const box = $('#crRate', root), tip = st.rateOn && !st.ready && modeOf() === 'play' && rateTip();
      if (!tip && st.share && modeOf() === 'play' && !st.ready) {
        box.hidden = false;
        box.innerHTML = st.share === 'pub' ? `<span>Nice. Publish it so friends can play?</span><button type="button" class="s3-btn" data-act="share-pub">Publish</button>${tool('share-x', 'x', 'Not now')}`
          : `<span>Tell the AI what to change in the box below.</span>${tool('share-x', 'x', 'Close')}`;
        return;
      }
      box.hidden = !tip;
      box.innerHTML = tip ? `<span>Close to what you wanted?</span><span class="s3-stars">${[1, 2, 3, 4, 5].map(n => `<button type="button" data-rate="${n}" aria-label="${n} / 5">★</button>`).join('')}</span>${tool('rate-x', 'x', 'Not now')}` : '';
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
    // An Ultra run's end (Playground's "New build is ready!"): while the page is in the background its tab title says so,
    // whatever the switch says; the sound only when switched on; a system notification only where the person has already
    // allowed them (only the switch asks, on its click) and hasn't switched it off. The title comes back on return.
    const agentDone = (ok, name) => {
      if (!document.hidden && document.hasFocus()) return;
      stopFlash(); flash = { title: document.title, timer: 0 };
      document.title = `${ok ? '✓ Ready' : 'Ended'} · ${String(name || 'Your game').slice(0, 60)}`;
      if (notifyOn()) chime();
      let off = false; try { off = localStorage.getItem(NOTIFY_KEY) === '0'; } catch {}
      try { if (!off && 'Notification' in window && Notification.permission === 'granted') { const n = new Notification(ok ? 'Your game is ready' : 'Your Ultra build has ended', { body: String(name || '').slice(0, 120), tag: 'gamie-agent' }); n.onclick = () => { window.focus(); n.close(); }; } } catch {}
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
        host.toast('Notification' in window && Notification.permission === 'granted' ? 'We’ll mark this tab, play a sound and send a notification when it’s done.' : 'We’ll mark this tab and play a sound when it’s done.');
      }
    };

    // The pictures painted for this game (makeArt), shown in the waiting room as soon as they exist: the person sees
    // what their game will look like while the code is still being written.
    const artName = n => n.replace(/_/g, ' ');
    const drawArt = () => {
      const box = $('#s3Art', root); if (!box) return;
      const made = (st.project?.assets || []).filter(a => a.made && a.kind === 'image' && IMG_RE.test(a.data || ''));
      const key = made.map(a => a.name).join(',');
      if (box.dataset.k === key) return;
      box.dataset.k = key; box.hidden = !made.length;
      box.innerHTML = made.length ? `<span class="s3-pics-h">Art painted for your game</span><div class="s3-pics-g">${made.map(a => `<figure><img src="${a.data}" alt="${esc(artName(a.name))}" loading="lazy"><figcaption>${esc(artName(a.name))}</figcaption></figure>`).join('')}</div>` : '';
    };
    const updBuild = () => {
      const b = st.busy; if (!b) return;
      drawArt();
      $$('#crStatus2, #s3Now', root).forEach(el => { el.textContent = b.status; });
      const z2 = $('#crSize2', root); if (z2) z2.textContent = b.chars ? kb(b.chars) : '';
      const steps = STEPS(), at = Math.min(b.stage || 0, steps.length - 1);
      const sx = $('#s3Step', root); if (sx) sx.textContent = `${at + 1}/${steps.length}`;
      const sn = $('#s3StepName', root); if (sn) sn.textContent = steps[at];
      const kw = $('#s3Kb', root); if (kw) kw.textContent = b.chars ? ` · ${kb(b.chars)} of code written` : '';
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
      box.innerHTML = vs.map((v, i) => { const nf = fileCount(v); return `<button type="button" class="s3-v ${i === st.cur ? 'on' : ''} ${v.model === 'tune' ? 'tuned' : ''}" data-goto="${i}" title="${esc((v.prompt || '').slice(0, 80))}${nf ? esc(' · ' + `${nf} files`) : ''}" aria-pressed="${i === st.cur}">v${i + 1}${nf ? `<small>${nf}</small>` : ''}</button>`; }).join('')
        + (vs.length > 1 ? `<span class="s3-vx">tap a version to go back</span>` : '');
      const on = $('.s3-v.on', box); if (on) box.scrollLeft = on.offsetLeft - box.clientWidth / 2;
      $$('.s3-tools .s3-ic', root).forEach(b => { b.disabled = !vs.length; });
      drawPub(); drawDownload();
    };
    const drawPub = () => { const b = $('#crPub', root); if (!b) return; b.hidden = !cloud; b.disabled = !ver(); b.textContent = st.project?.gameStatus === 'hidden' ? 'Taken down' : st.project?.gameId ? 'Published' : 'Publish'; b.classList.toggle('done', !!st.project?.gameId); };
    const device = () => { const s = st.project?.setup || ''; return /Platform: Phone(;|$)/.test(s) ? (/Landscape/.test(s) ? 'landscape' : 'portrait') : 'full'; };
    const drawFrame = () => {
      const v = ver(); hideErr(); st.frameAt = Date.now(); if (st.live) { st.live = null; st.liveSig = ''; drawTune(); }
      $('iframe', frameBox)?.remove();
      frameBox.dataset.device = st.phoneView ? 'portrait' : device();
      $('[data-act="phone"]', root)?.setAttribute('aria-pressed', !!st.phoneView);
      if (!v) { const l0 = $('#crLoad', root); if (l0) l0.hidden = true; clearTimeout(st.loadT); return; }
      const f = document.createElement('iframe');
      f.setAttribute('sandbox', 'allow-scripts allow-pointer-lock');
      f.setAttribute('allow', 'autoplay; gamepad; accelerometer');
      f.title = st.project.title || 'Game';
      f.srcdoc = withProbe(withAssets(v.html, st.project));
      frameBox.append(f);
      // the frame stays empty while the page, the engine and its models load (10-20 s for a 3D game): say so until the
      // probe reports the first drawn frame
      // (the frame's own load event plus 4 s lifts it too, for a game the probe can't judge, and 15 s is the limit;
      // nothing is shown over the code view)
      const ld = $('#crLoad', root); clearTimeout(st.loadT);
      const lift = () => { if (ld) ld.hidden = true; clearTimeout(st.loadT); };
      if (ld) { ld.hidden = frameBox.hidden; st.loadT = setTimeout(lift, 15000); f.addEventListener('load', () => { if ($('iframe', frameBox) === f) { clearTimeout(st.loadT); st.loadT = setTimeout(lift, 4000); } }, { once: true }); }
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
    const modelName = id => { const m = st.models.find(x => x.id === (OLD_IDS[id] || id)) || (st.fixModel?.id === id ? st.fixModel : null); return m ? (m.id === 'auto' ? 'Auto' : m.name || m.label || id) : ''; };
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
      f.innerHTML = ot ? `Out of credits: <b>${ot}</b> free small changes left today`
        : lc ? `last change <b>${lc}</b> credits` : '';
      $('#crSend', root).classList.toggle('ready', !!input.value.trim() && !st.busy);
    };
    const drawTitle = () => { $('#crTitle', root).textContent = st.project?.title || 'New game'; };
    const drawDrawers = () => { $('#crHist', root).classList.toggle('open', !!st.hist); $('#crHistBtn', root).setAttribute('aria-expanded', !!st.hist); drawTune(); };
    const drawAll = () => { drawTitle(); drawAcct(); drawMsgs(); drawVersions(); drawFrame(); drawPrice(); drawDrawers(); drawAssetBtn(); drawDockMode(); };
    const assetLabel = () => { const n = st.project?.assets?.length || 0; return n ? `Your assets (${n})` : 'Use my own images and sounds'; };
    // the version before the one that broke (and before the fixes made on top of it), to go back to
    const backTo = () => { const vs = st.project?.versions || []; let k = st.cur; while (k > 0 && /^Fix: /.test(vs[k]?.prompt || '')) k--; return k - 1; };
    const showErr = m => {
      st.err = m; $('#crErrText', root).textContent = (st.fixStreak >= st.credit.freeFixes ? 'Automatic fixes did not solve this. ' : '') + m;
      const b = $('#crBackBtn', root), k = backTo(); b.hidden = k < 0; b.dataset.v = k; if (k >= 0) b.textContent = `Back to v${k + 1}`;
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
      const live = !items.length && st.live ? Object.entries(st.live.schema) : [];
      btn.hidden = !items.length && !live.length; btn.setAttribute('aria-pressed', !!(st.tune && !btn.hidden));
      $('#crTuneD', root).classList.toggle('open', !!(st.tune && !btn.hidden));
      if (live.length) {   // a game on the 2D runtime: its own settings, changed in the running game (not saved yet)
        const dirty = liveMoved().length > 0 && !st.liveSaving;
        box.innerHTML = '<p class="s3-hnote">These come from the game’s own settings. Changes apply right away and cost nothing. Save them to keep them as a new version.</p>' + live.map(([k, x]) => {
          const id = 'tl-' + k, val = st.live.values[k] ?? x.value;
          return `<label class="cr-ti" for="${id}"><span class="cr-th"><span class="cr-tn">${esc(x.label || k)}</span>${val !== x.value ? `<button type="button" class="s3-lnk cr-treset" data-live-reset="${esc(k)}">Reset</button>` : ''}</span><span class="cr-tr"><input id="${id}" type="range" data-live="${esc(k)}" min="${x.min}" max="${x.max}" step="${x.step}" value="${val}"><output>${val}</output></span></label>`;
        }).join('') + `<div class="cr-tsave"><button type="button" class="s3-btn" data-live-save ${dirty && !st.busy ? '' : 'disabled'}>Save as a new version</button><small>0 credits</small></div>`;
        return;
      }
      if (!items.length) { box.innerHTML = ''; return; }
      box.innerHTML = '<p class="s3-hnote">' + 'These come from the game’s own settings. Changes apply right away, cost nothing and are saved as a new version.' + '</p>' + items.map(it => {
        const id = 'tn-' + it.key;
        const changed = it.key in base && base[it.key] !== it.value;
        const label = '<span class="cr-th"><span class="cr-tn">' + esc(cap(it.note || it.key)) + '</span>' + (it.note ? '<code class="cr-tk">' + esc(it.key) + '</code>' : '') + (changed ? '<button type="button" class="s3-lnk cr-treset" data-tune-reset="' + esc(it.key) + '" data-v="' + esc(String(base[it.key])) + '">' + 'Reset' + '</button>' : '') + '</span>';
        if (it.type === 'color') return '<label class="cr-ti" for="' + id + '">' + label + '<input id="' + id + '" type="color" data-tune="' + esc(it.key) + '" value="' + esc(hex6(it.value)) + '"></label>';
        if (it.type === 'bool') return '<label class="cr-ti" for="' + id + '">' + label + '<input id="' + id + '" type="checkbox" data-tune="' + esc(it.key) + '"' + (it.value ? ' checked' : '') + '></label>';
        const v0 = it.value, max = v0 === 0 ? 10 : Math.abs(v0) * 3, min = v0 < 0 ? -max : 0;
        const step = Number.isInteger(v0) && Math.abs(v0) >= 10 ? 1 : +(Math.abs(v0 || 1) / 100).toPrecision(2);
        return '<label class="cr-ti" for="' + id + '">' + label + '<span class="cr-tr"><input id="' + id + '" type="range" data-tune="' + esc(it.key) + '" min="' + min + '" max="' + max + '" step="' + step + '" value="' + v0 + '"><output>' + v0 + '</output></span></label>';
      }).join('');
    };
    // the running game's settings (2D runtime: window.__GAMIE_CONFIG__, reported by the probe; it takes {__pbHost:'config'})
    const KEY_RE = /^[A-Za-z_$][\w$-]{0,40}$/, fin = x => typeof x === 'number' && Number.isFinite(x);
    const liveClean = (schema, values) => {
      const out = {};
      for (const [k, x] of Object.entries(schema && typeof schema === 'object' ? schema : {}).slice(0, 24)) {
        if (!KEY_RE.test(k) || !x || typeof x !== 'object' || !fin(x.value) || !fin(x.min) || !fin(x.max) || x.min >= x.max) continue;
        out[k] = { value: x.value, min: x.min, max: x.max, step: fin(x.step) && x.step > 0 ? x.step : (x.max - x.min) / 100, label: typeof x.label === 'string' ? x.label.slice(0, 60) : '' };
      }
      const vals = {}; for (const k of Object.keys(out)) vals[k] = fin(values?.[k]) ? values[k] : out[k].value;
      return Object.keys(out).length ? { schema: out, values: vals, touched: new Set() } : null;
    };
    const liveSet = (k, val, typing) => {
      const f = $('iframe', frameBox); if (!f || !st.live?.schema[k]) return;
      st.live.values[k] = val; st.liveAt = { k, t: Date.now() }; st.live.touched.add(k);
      if (typing) {   // Reset appears or goes in place (the drawer isn't redrawn under the pointer)
        const row = $(`[data-live="${CSS.escape(k)}"]`, root)?.closest('.cr-ti'), th = row && $('.cr-th', row), rb = th && $('[data-live-reset]', th);
        if (th && val !== st.live.schema[k].value && !rb) th.insertAdjacentHTML('beforeend', `<button type="button" class="s3-lnk cr-treset" data-live-reset="${esc(k)}">Reset</button>`);
        else if (rb && val === st.live.schema[k].value) rb.remove();
        const sb = $('[data-live-save]', root); if (sb) sb.disabled = !!st.busy || !!st.liveSaving || !liveMoved().length;
      }
      try { f.contentWindow.postMessage({ __pbHost: 'config', set: { [k]: val } }, '*'); } catch {}
      if (!typing) drawTune();
    };
    // Save: each number the person moved is written where the game declares it (`key: { value: N`, N being the declared
    // default the runtime reports), in its own file and in the page the studio plays; the result is a new version like any
    // other (0 credits). It is written only where exactly one such place holds that number; otherwise it is left and named.
    const liveMoved = () => st.live ? [...st.live.touched].filter(k => st.live.schema[k] && st.live.values[k] !== st.live.schema[k].value) : [];
    const numText = x => { const t = String(+(+x).toFixed(6)); return /^-?\d+(\.\d+)?$/.test(t) ? t : null; };
    const patchNum = (text, k, from, to) => {
      const re = new RegExp(`((?:^|[\\s{,])["']?${k.replace(/[$-]/g, '\\$&')}["']?\\s*:\\s*\\{\\s*value\\s*:\\s*)(-?(?:\\d+(?:\\.\\d+)?|\\.\\d+))(?=\\s*(?:[,}\\r\\n]|\\/[\\/*]))`, 'g');
      const hits = [...text.matchAll(re)].filter(m => parseFloat(m[2]) === from);
      if (hits.length !== 1) return { n: hits.length };
      const at = hits[0].index + hits[0][1].length;
      return { n: 1, text: text.slice(0, at) + to + text.slice(at + hits[0][2].length) };
    };
    async function liveSave() {
      const p = st.project, v = ver(), live = st.live; if (!p || !v || !live || st.busy || st.liveSaving) return;
      if (changeLock(p)) return;
      const moved = liveMoved(); if (!moved.length) return;
      st.liveSaving = true; drawTune();
      try {
        const files = fileCount(v) ? await filesOf(p, st.cur) : null;
        if (st.project !== p || st.live !== live) return;   // another game or version opened meanwhile
        if (fileCount(v) && !files) { host.toast('Couldn’t load this version’s files. Try again.'); return; }
        let html = v.html; const nf = files ? { ...files } : null, missed = [];
        for (const k of moved) {
          const from = live.schema[k].value, to = numText(live.values[k]);
          let done = false;
          if (to != null && nf) {
            const js = Object.keys(nf).filter(path => /\.m?js$/.test(path) && !/(^|\/)gamie2d\.js$/.test(path));   // the runtime is never edited
            const res = js.map(path => [path, patchNum(nf[path], k, from, to)]), hit = res.filter(([, r]) => r.n);
            if (hit.length === 1 && hit[0][1].n === 1) {
              nf[hit[0][0]] = hit[0][1].text; done = true;
              const h = html && patchNum(html, k, from, to);   // the played page: the same change, or the account rebuilds it
              html = h?.text || '';
            }
          } else if (to != null) { const h = patchNum(html, k, from, to); if (h.text) { html = h.text; done = true; } }
          if (!done) missed.push(live.schema[k].label || k);
        }
        if (missed.length === moved.length) { host.toast('This game doesn’t keep these settings where they can be saved. Ask for the change in the box instead.'); return; }
        if (!html && !(p.cloud && cloud?.user)) { host.toast(cloud?.user ? 'Save this game to your account first, then save the settings.' : 'Sign in to save these settings.'); return; }   // only the account can rebuild the page
        p.versions.push({ html, ...(nf ? { files: nf, fileList: listOf(nf) } : {}), ...(html ? {} : { lazy: true }), summary: '', prompt: 'Tuned', at: Date.now(), model: 'tune', credits: 0 });
        const idx = p.versions.length - 1;
        p.messages.push({ role: 'ai', text: `Saved the tuned settings (0 credits)${missed.length ? `. Not saved: ${missed.join(', ')}` : ''}.`, v: idx, credits: 0 });
        if (st.project === p) st.cur = idx;
        await save();
        if (!html) {
          await st.sync;
          if (p.agentWait && !((p.synced || 0) > idx)) {   // an Ultra run is on this game: kept, saved (and its page built) after the run
            const nv = p.versions[idx]; if (nv) { nv.html = v.html; nv.lazy = true; }
            await DB.put(strip(p)).catch(() => {});
            if (st.project === p) { drawMsgs(); drawVersions(); drawFrame(); }
            return;
          }
          if (!((p.synced || 0) > idx)) {   // not uploaded, so no page to fetch: take the version back
            p.versions.splice(idx, 1); p.messages = p.messages.filter(m => m.v !== idx);
            if (st.project === p) st.cur = p.versions.length - 1;
            await DB.put(strip(p)).catch(() => {});
            host.toast('Couldn’t save these settings to your account. Try again.');
            if (st.project === p) { drawMsgs(); drawVersions(); drawFrame(); }
            return;
          }
          await ensureHtml(p, idx);
        }
        if (st.project !== p) return;
        drawMsgs(); drawVersions(); drawFrame();
        host.toast(missed.length ? `Saved. Not saved: ${missed.join(', ')}` : 'Saved as a new version.');
      } finally { st.liveSaving = false; if (st.project === p) drawTune(); }
    }
    let tuneT = 0;
    $('#crTune', root).addEventListener('click', e => {
      if (e.target.closest('[data-live-save]')) { e.preventDefault(); liveSave(); return; }
      const lr = e.target.closest('[data-live-reset]');
      if (lr) { e.preventDefault(); const k = lr.dataset.liveReset, x = st.live?.schema[k]; if (x) liveSet(k, x.value); return; }
      const b = e.target.closest('[data-tune-reset]'); if (!b) return;
      e.preventDefault();
      const el = $(`[data-tune="${CSS.escape(b.dataset.tuneReset)}"]`, root); if (!el) return;
      if (el.type === 'checkbox') el.checked = b.dataset.v === 'true'; else el.value = el.type === 'color' ? hex6(b.dataset.v) : b.dataset.v;
      el.dispatchEvent(new Event('input', { bubbles: true })); b.remove();
    });
    $('#crTune', root).addEventListener('input', e => {
      const lv = e.target.closest('[data-live]');
      if (lv) { lv.nextElementSibling.textContent = lv.value; liveSet(lv.dataset.live, +lv.value, true); return; }
      const el = e.target.closest('[data-tune]'); if (!el) return;
      const val = el.type === 'checkbox' ? el.checked : el.type === 'color' ? el.value : +el.value;
      if (el.type === 'range') el.nextElementSibling.textContent = val;
      clearTimeout(tuneT);
      tuneT = setTimeout(() => {
        const p = st.project, v = ver(); if (!p || !v || changeLock(p)) return;
        const html = setConfig(v.html, el.dataset.tune, val);
        if (html === v.html) return;
        if (v.model === 'tune' && st.cur === p.versions.length - 1) { v.html = html; v.dirty = true; }   // keep tweaking the same tuned version
        else {
          p.versions.push({ html, summary: '', prompt: 'Tuned', at: Date.now(), model: 'tune', credits: 0 });
          st.cur = p.versions.length - 1;
          p.messages.push({ role: 'ai', text: 'Tuned values with the panel (0 credits).', v: st.cur, credits: 0 });
          drawMsgs();
        }
        drawVersions(); drawFrame(); save();
      }, 350);
    });

    // ---------- projects: this browser (IndexedDB) always; the account too when signed in ----------
    const newProject = () => ({ id: uid(), title: '', created: Date.now(), updated: Date.now(), versions: [], messages: [] });
    const strip = p => ({ ...p, versions: p.versions.map(({ dirty, ...v }) => v) });

    // Upload whatever the account doesn't have yet: the project itself, new versions, a re-tuned latest version, the chat.
    const waitT = new Map();
    function sync(p) {
      if (!cloud?.user || !p || (!p.versions.length && !p.messages.length && !p.assets?.length)) return st.sync;
      st.sync = st.sync.then(async () => {
        try {
          if (p.agentWait && p.cloud) {
            const j = await cloud.getJSON(`/api/projects/${p.id}?lazy=1`), n0 = p.synced || 0, extra = j.versions.slice(n0).map(fromAccount);
            if (extra.length) {
              const k = extra.length;
              p.versions = [...p.versions.slice(0, n0), ...extra, ...p.versions.slice(n0)];
              p.messages = p.messages.map(m => Number.isInteger(m.v) && m.v >= n0 ? { ...m, v: m.v + k } : m);
              p.synced = n0 + k;
              if (st.project === p && st.cur >= n0) st.cur += k;
              p.moved = true;
            }
            p.agentWait = false;
          }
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
          if (p.moved) { p.moved = false; if (st.project === p) { drawMsgs(); drawVersions(); drawFrame(); } }   // the agent's versions came in first
          if (st.project === p && ver()?.lazy && p.synced > st.cur) ensureHtml().then(() => { if (st.project === p) drawFrame(); });   // a page the account built
        } catch (e) {
          if (e.status === 409 && e.data?.code === 'agent_running') {   // kept here; saved after the run (bigPoll, or the next save)
            if (!p.agentWait) host.toast(e.message || 'An Ultra run is working on this game. It will be saved when the run ends.');
            p.agentWait = true; st.syncErr = e.message; drawAcct(); DB.put(strip(p)).catch(() => {});
            clearTimeout(waitT.get(p.id)); waitT.set(p.id, setTimeout(() => { waitT.delete(p.id); if (p.agentWait && root.isConnected) sync(p); }, 30000));   // asked again until the run has ended
            return;
          }
          if (e.status === 404 || e.status === 409) { p.cloud = false; p.synced = 0; (p.assets || []).forEach(a => { a.up = false; }); }   // gone or out of sync: re-create on the next save
          st.syncErr = e.message; drawAcct();
        }
      });
      return st.sync;
    }
    const save = async () => {
      const p = st.project; if (!p?.versions.length && !p?.messages.length && !p?.assets?.length) return;
      if (p.cloud && !cloud?.user) return;   // signed out: an account's project is never written back to this browser (audit 2026-12-10 L4)
      p.updated = Date.now();
      try { await DB.put(strip(p)); } catch { host.toast('Could not save in this browser'); }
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
    const open = p => { big.mode = 'standard'; st.attach = null; st.ready = null; drawAtt?.(); st.project = p; st.cur = p.versions.length - 1; st.fixStreak = 0; st.fresh = -1; st.fixCheck = -1; st.save = null; drawAll(); const j = jobs.get(p.id); if (j && !st.busy) resumeJob(p, j); };
    const fromAccount = v => ({ html: v.html ?? '', ...(v.html == null ? { lazy: true } : {}), ...(v.files?.length ? { fileList: v.files } : {}), prompt: v.prompt, summary: v.summary, model: v.model, mode: v.mode, credits: v.credits, at: v.created });
    async function openCloud(pid) {
      const j = await cloud.getJSON(`/api/projects/${pid}?lazy=1`);   // older versions come without their HTML (ensureHtml)
      const p = { id: j.project.id, title: j.project.title, plan: j.project.plan, setup: j.project.setup, messages: j.project.messages || [], gameId: j.project.gameId, gameStatus: j.project.gameStatus || null, remixOf: j.project.remixOf, created: j.project.created, updated: j.project.updated,
        versions: j.versions.map(fromAccount), cloud: true };
      p.synced = p.versions.length;
      try { p.assets = (await cloud.getJSON(`/api/projects/${pid}/assets`)).assets.map(a => ({ ...a, up: true })); } catch { p.assets = []; }
      await measureAssets(p);
      await DB.put(p); open(p); findChange(p.id); return p;
    }
    // Put browser projects into the account after signing in (once each).
    async function moveLocal() {
      const local = (await DB.all()).filter(p => !p.cloud && p.versions?.length);
      for (const p of local) await sync(p);
      if (local.length) host.toast(`Saved ${local.length} game${local.length > 1 ? 's' : ''} from this browser to your account`);
    }
    const drawProjects = async () => {
      const box = $('#crProjects', root);
      const local = (await DB.all()).filter(p => !cloud?.user || !p.cloud);
      let remote = [];
      if (cloud?.user) { try { remote = (await cloud.getJSON('/api/projects')).projects; } catch {} }
      st.list = [...remote.map(p => ({ ...p, remote: true })), ...local.map(p => ({ id: p.id, title: p.title, updated: p.updated, versions: p.versions.length, local: true }))].sort((a, b) => b.updated - a.updated);
      box.innerHTML = `<button type="button" class="cr-pi-new" data-act="new">${icon('plus')}New game</button>` + (st.list.length
        ? st.list.map(p => `<div class="cr-pi ${p.id === st.project?.id ? 'on' : ''}"><button data-open="${esc(p.id)}"><b>${esc(p.title || 'Untitled game')}</b><span>${p.versions} ${p.versions === 1 ? 'version' : 'versions'} · ${new Date(p.updated).toLocaleDateString()}${p.game_id ? ` · published` : ''}${p.local && cloud?.user ? ` · this browser` : ''}</span></button><button class="cr-x" data-del="${esc(p.id)}" aria-label="Delete ${esc(p.title || 'Untitled game')}">×</button></div>`).join('')
        : `<p class="muted small">${cloud?.user ? 'Your games are saved to your account.' : 'Games you make are kept in this browser. Sign in to keep them in your account.'}</p>`);
    };

    // ---------- big mode (R2): a larger 3D game built in steps on the server (worker/src/build, reports/2026-12-10-r2) ----------
    // plan → [the person approves the design] → asset list → [approves it] → data → 5 code modules → test play → screenshot
    // review → up to 3 fix rounds → a new version of the project. The entry shows only where the server offers it (the estimate
    // answers 404 while BIG_MODE is off; starting answers 403 for accounts outside the beta). The build is remembered in this
    // browser ('pb-build': id, project, credits held, title) so leaving the page and coming back picks it up again.
    const BIG_KEY = 'pb-build', BIG_END = ['delivered', 'delivered_with_warnings', 'stopped', 'failed', 'expired'];
    const big = { kind: 'build', shots: new Map(), ok: null, est: null, estFor: '', view: null, show: false, busy: false, err: '', t: 0, ans: [], style: 0, gate: '', sig: '', seq: 0, seen: false, mode: 'standard' };
    // 2026-12-14: Ultra runs the agent (worker/src/agent, AGENT-PLAN §0.1 "copy the competitors") wherever the server has agent
    // mode open; the R2 build path stays as it was for servers that only have that. A run's id says which one it is.
    const isAgent = id => /^a_/.test(id || ''), bigApi = id => isAgent(id) ? '/api/agent-runs' : '/api/build';
    const SHOT_RE = /^t\d{1,3}-\d{1,2}-\d$/;
    // how long an agent run takes, not a promise: a new game from our own 2026-12-19 re-test with the 20-minute target
    // (reports/eval/2026-12-19-m3-sol-time: 17.6–28.3 min, all five finished; the worker stops at 35); a change (and Keep
    // improving) aims for about 10, stops at 17 (state.ts CHANGE_MS)
    const AGENT_TIME = 'Usually 15–30 minutes', CHANGE_TIME = 'Usually 5–12 minutes';
    // "Keep improving" (Astrocade's next step): one more agent run on the newest version, with this fixed request
    const KEEP_TEXT = 'Keep improving this game: finish any untested requirements, fix what looks wrong against the concept, then polish.';
    const isKeep = s => s?.idea === KEEP_TEXT;
    const bigSaved = () => { try { const v = JSON.parse(localStorage.getItem(BIG_KEY) || 'null'); return v && /^[ab]_[a-z0-9]{6,40}$/.test(v.id || '') && (!v.user || !cloud?.user || v.user === cloud.user.id) ? v : null; } catch { return null; } };   // another account's build stays hidden (and remembered)
    const bigSave = v => { try { v ? localStorage.setItem(BIG_KEY, JSON.stringify(v)) : localStorage.removeItem(BIG_KEY); } catch {} };
    const bigEnded = v => BIG_END.includes(v?.status);
    const bigModel = () => curModel()?.id;   // 'auto' too: the estimate prices the model Auto uses here now
    const bigNum = n => Number(n || 0).toLocaleString('en-US');
    // the idea as a name until there is a real one (HolyMolly: "A 2D side-scrolling …"): one line, cut at a word
    const shortTitle = t => { const x = String(t || '').replace(/\s+/g, ' ').trim(); if (x.length <= 40) return x; const c = x.slice(0, 40), cut = c.lastIndexOf(' ') > 20 ? c.lastIndexOf(' ') : 40; return c.slice(0, cut).replace(/[\s,.;:–-]+$/, '') + '…'; };
    const BIG_STEPS = [['plan', 'Design'], ['manifest', 'Asset list'], ['data', 'Level data'], ['code', 'Code'], ['test', 'Test play'], ['review', 'Screenshot review'], ['fix', 'Fixes'], ['deliver', 'Save to your project']];
    const BIG_MOD = { world: 'the world', player: 'the player', actors: 'the characters', ui: 'the screens and HUD', polish: 'the finishing touches' };
    const bigStepName = k => (BIG_STEPS.find(x => x[0] === k) || [, k])[1];
    // what it costs on the picked model, before starting (credits only: expect, max, and the hold that is reserved)
    // the same question asked again while it is still out waits for that answer (a game started from the home box asks at once)
    function bigEstimate() {
      const key = `${cloud?.user?.id || ''}:${bigModel() || ''}`;
      if (big.estFor === key && big.estP && !(big.estErr && Date.now() - big.estErr > 10000)) return big.estP;
      if (big.estFor === key && big.estErr) big.estFor = '';   // ask again
      return (big.estP = bigEstimate0());
    }
    async function bigEstimate0() {
      const id = bigModel(), key = `${cloud?.user?.id || ''}:${id || ''}`;
      if (big.estFor === key) return;
      big.estFor = key; big.ok = null; big.est = null;
      if (!cloud?.user || !id) { drawBigEntry(); return; }   // signed out: nothing to show (only beta accounts may build)
      const off = k => { try { return sessionStorage.getItem(k) === '1'; } catch { return false; } }, setOff = k => { try { sessionStorage.setItem(k, '1'); } catch {} };
      if (off('pb-agent-off') && off('pb-big-off')) { big.ok = false; drawBigEntry(); return; }
      try {
        let j;
        big.kind = 'agent';
        try { if (off('pb-agent-off')) throw Object.assign(new Error('off'), { status: 404, known: true }); j = await cloud.getJSON(`/api/agent-runs/estimate?model=${encodeURIComponent(id)}`); }
        catch (e) {
          if (e.status !== 404) throw e;
          if (!e.known) setOff('pb-agent-off');
          big.kind = 'build';
          try { j = await cloud.getJSON(`/api/build/estimate?model=${encodeURIComponent(id)}`); } catch (e2) { if (e2.status === 404) setOff('pb-big-off'); throw e2; }
        }
        if (key !== big.estFor) return;
        // allowed: this account may start one (false outside the beta); available: this server can run builds
        if (big.kind === 'agent' && j.code === 'agent_model' && j.available !== false) { big.ok = true; big.est = { unavail: 'Ultra works with OpenAI’s models for now (GPT-6.2 Sol or Astra). Pick one of them.' }; }   // say why, don't hide Ultra
        else if (j.allowed === false || j.available === false) big.ok = false;
        else { big.ok = true; big.est = j.model === 'mock' ? { free: true } : j.credits; }   // the demo model holds and charges nothing (routes.ts create)
        // once big mode is known to be open: a build this browser doesn't know about (another device) shows here as "still being built"
        if (big.ok && !bigSaved() && big.found !== cloud.user.id) { big.found = cloud.user.id; if (await bigFind()) { drawBigEntry(); bigPoll(); } }
        big.estErr = 0;
      } catch (e) {
        big.estErr = e.status === 404 || e.status === 403 || e.status === 503 ? 0 : Date.now();   // a network or server error: asked again later
        if (e.status === 404 || e.status === 403) big.ok = false;   // big mode is off
        else if (e.status === 503 && MODEL_CODES.includes(e.data?.code)) { big.ok = true; big.est = { unavail: unavailText({ ...e.data, model: e.data.model || id }) }; }
      }
      if (key === big.estFor) drawBigEntry();
    }
    // Standard / Ultra (2026-12-11, after HolyMolly's "Build mode"): Ultra shows only to accounts the server lets build
    const bigOn = () => !!(cloud?.user && big.ok && big.est);
    const ultra = () => big.mode === 'ultra' && bigOn();
    const bigModeHTML = () => bigOn() ? `<span class="s3b-mode" id="bigMode" role="group" aria-label="Build mode">${[['standard', 'Standard'], ['ultra', 'Ultra']].map(([k, n]) => {
        const on = k === 'ultra' ? ultra() : !ultra();
        return `<button type="button" data-bmode="${k}" class="${on ? 'on' : ''}" aria-pressed="${on}">${n}${k === 'ultra' ? '<span class="s3b-beta">Beta</span>' : ''}</button>`;
      }).join('')}</span>` : '<span id="bigMode" hidden></span>';
    // the idea box's button: Standard plans (free when the server says so); Ultra builds, with its usual cost on it
    const goHTML = () => {
      if (!ultra()) return `Plan it${freePlan() ? '<small>free</small>' : ''}`;
      const e = big.est;
      return `Build it${e.free ? '<small>free</small>' : e.unavail ? '' : e.expect ? `<small>≈${bigNum(e.expect)}</small>` : e.hold ? `<small>≤${bigNum(e.hold)}</small>` : ''}`;
    };
    const goOff = () => !st.models.length || (ultra() && (big.busy || !!big.est.unavail));
    // under the box: a build already under way, or what the picked mode does
    const bigEntryHTML = () => {
      const s = bigSaved();
      if (s && cloud?.user) return `<div class="s3b-entry" id="bigEntry"><span class="s3b-entry-t"><b>Ultra</b><span class="s3b-beta">Beta</span></span>
          <span class="s3b-entry-d">${esc(s.title || 'Your game')} ${big.view && bigEnded(big.view) ? 'has ended. See how it went.' : 'is still being built, or waiting for you.'}</span><button type="button" class="s3-btn" data-big="show">Open it</button></div>`;
      if (!bigOn()) return '<div id="bigEntry" hidden></div>';
      const e = big.est;
      return `<div class="s3b-hint" id="bigEntry">${ultra() && big.kind === 'agent'
          ? `<p><b>Ultra</b> · An AI agent writes the game, plays it in a test browser, fixes what it finds and tells you what it tested. ${AGENT_TIME}.${e.free || e.unavail ? '' : ` Holds at most ${bigNum(e.hold)} credits; you pay for what it uses.`}</p>${e.unavail ? `<p class="s3-err-line">${esc(e.unavail)}</p>` : ''}`
          : ultra()
          ? `<p><b>Ultra</b> · A larger, more detailed 3D game, built and tested in stages. You approve the design and the asset list along the way.${e.free ? '' : e.unavail ? '' : ` Usually about ${bigNum(e.expect)} credits, at most ${bigNum(e.max)}.`}</p>${e.unavail ? `<p class="s3-err-line">${esc(e.unavail)}</p>` : ''}`
          : '<p><b>Standard</b> · A complete game in one pass. You review the plan first.</p>'}
        ${big.err ? `<p class="s3-err-line">${esc(big.err)}</p>` : ''}</div>`;
    };
    const dockUltra = () => !!(st.project?.cloud && ver() && cloud?.user);
    // true (and says so) when an Ultra change is working on this game: its result is saved as the next version on the server,
    // so nothing here may add or rewrite versions meanwhile. Once it has delivered, its version opens first.
    function changeLock(p = st.project) {
      const s = bigSaved(); if (!s?.change || !p || s.project !== p.id) return false;
      const v = big.view;
      if (v && bigEnded(v) && v.settled) {
        if (v.delivered) { host.toast('The agent finished your change. Here it is.'); bigOpen(); return true; }
        clearTimeout(big.t); bigSave(null); big.view = null; big.show = false; dropShots(); drawDockMode(); return false;   // nothing was added
      }
      host.toast('The agent is still changing this game. Wait for it to finish, or stop it.');
      if (!big.show) { big.show = true; big.sig = ''; drawMsgs(); bigPoll(); }
      return true;
    }
    const drawDockMode = () => {
      const slot = $('#crDMode', root); if (!slot) return;
      if (dockUltra() && big.estFor !== `${cloud.user.id}:${bigModel() || ''}`) bigEstimate();   // draws this again when it knows
      const on = dockUltra() && bigOn() && big.kind === 'agent';
      slot.innerHTML = on ? bigModeHTML().replace('id="bigMode"', 'id="crDModeIn"') : '';
      slot.hidden = !on;
      if (!st.spot) input.placeholder = on && ultra() ? 'Ask the agent for a change…' : 'Make it harder, add a boss…';
    };
    const drawBigEntry = () => {
      drawDockMode();
      const el = $('#bigEntry', root); if (el) el.outerHTML = bigEntryHTML();
      const m = $('#bigMode', root); if (m) m.outerHTML = bigModeHTML();
      const g = $('[data-wiz-start]', root); if (g) { g.innerHTML = goHTML(); g.disabled = goOff(); }
    };
    // the idea box's button and Enter: plan a Standard game, or start an Ultra build
    const goStart = () => ultra() ? bigStart() : startPlanning();
    // before starting: what it usually costs, the most, and what is held while it runs (DESIGN.md: see the price before spending)
    const bigConfirm = (e, chg) => big.kind === 'agent' ? cloud.dialog(`<span class="pbd-k">BEFORE YOU BUILD</span><h2>${chg?.keep ? 'Keep improving with Ultra' : chg ? 'Change it with Ultra' : 'Build with Ultra'}</h2>
        <p class="pbd-p">${chg?.keep ? 'An AI agent plays your game in a test browser, finishes what wasn’t tested, fixes what looks wrong against your idea, then polishes it. The result is a new version; this one stays as it is.' : chg ? 'An AI agent makes your change, plays the game in a test browser, fixes what it finds and tells you what it tested. The result is a new version.' : 'An AI agent writes the game, plays it in a test browser, fixes what it finds and tells you what it tested.'} ${chg ? CHANGE_TIME : AGENT_TIME}; you can leave this page while it works.</p>
        <div class="pbd-price">
          ${e.expect ? `<div><i>≈</i>Usually<b>about ${bigNum(e.expect)}</b></div>` : ''}
          <div class="on"><i>‖</i>Held while it builds<b>${bigNum(e.hold)}</b></div>
          <div><i>↺</i>If it fails without a game<b class="free">refunded</b></div>
          <div><i>■</i>If you stop it<b>pay for what it used</b></div>
        </div>
        <p class="pbd-fine">You pay for what the agent uses, never more than the credits held. The rest goes back to your balance when it ends. Balance: <b>${bigNum(cloud.user?.balance)}</b></p>
        <div class="pbd-acts"><button class="pbd-go" type="button" data-ok>Start · holds ${bigNum(e.hold)}</button><button class="btn" type="button" data-pbd-close>Cancel</button></div>`,
      (box, close) => box.querySelector('[data-ok]').addEventListener('click', () => close(true))).then(Boolean) : cloud.dialog(`<span class="pbd-k">BEFORE YOU BUILD</span><h2>Build with Ultra</h2>
        <p class="pbd-p">First it writes a design and waits for you to approve it, then the asset list. After that it writes, test-plays and fixes the game on our server.</p>
        <div class="pbd-price">
          <div><i>≈</i>Usually<b>about ${bigNum(e.expect)}</b></div>
          <div><i>↑</i>At most<b>about ${bigNum(e.max)}</b></div>
          <div class="on"><i>‖</i>Held while it builds<b>${bigNum(e.hold)}</b></div>
          <div><i>↺</i>If no version of the game starts<b class="free">refunded</b></div>
        </div>
        <p class="pbd-fine">You pay for what the build uses, never more than the credits held. The rest goes back to your balance when it ends. Balance: <b>${bigNum(cloud.user?.balance)}</b></p>
        <div class="pbd-acts"><button class="pbd-go" type="button" data-ok>Start · holds ${bigNum(e.hold)}</button><button class="btn" type="button" data-pbd-close>Cancel</button></div>`,
      (box, close) => box.querySelector('[data-ok]').addEventListener('click', () => close(true))).then(Boolean);
    // chg: a change to the open game ({ text, project, title }) from the studio's box, instead of a new game from the start box
    async function bigStart(chg) {
      if (big.asking || big.busy) return;
      big.asking = true;
      try { return await bigStart0(chg); } finally { big.asking = false; }
    }
    async function bigStart0(chg) {
      const w = st.wiz, idea = chg ? chg.text : ($('#crIdea', root)?.value ?? w.idea ?? '').trim();
      if (!idea) { (chg ? input : $('#crIdea', root))?.focus(); return; }
      if (!chg) w.idea = idea;
      if (!cloud) return;
      if (cloud.user && bigSaved() && !(chg?.keep && bigSaved().id === chg.keep && big.view?.id === chg.keep && bigEnded(big.view) && big.view.settled)) { host.toast('An Ultra build is still running. Here it is.'); big.show = true; big.sig = ''; drawMsgs(); bigPoll(); return; }   // one at a time
      if (!cloud.user && !(await cloud.signIn('Sign in to build with Ultra', { title: idea.slice(0, 80), note: 'Your idea is kept' }))) return;
      await bigEstimate();
      const e = big.est;
      if (!e) {
        if (chg?.keep) { host.toast(big.ok === false ? 'Ultra isn’t open for your account right now.' : 'Can’t get the price right now. Try again.'); big.sig = ''; drawBig(); }
        else if (big.ok !== false) { big.err = 'Can’t get the price right now. Try again.'; drawBigEntry(); }
        return;
      }
      if (big.busy) return;
      if (chg?.keep && (big.kind !== 'agent' || bigSaved()?.id !== chg.keep)) return;   // only the agent improves a game; and the run on screen is still the one ended
      if (e.unavail) { if (chg) host.toast(e.unavail); return; }
      if (!e.free) {
        if ((cloud.user?.balance ?? 0) < e.hold) { await cloud.topUp({ need: e.hold }); if ((cloud.user?.balance ?? 0) < e.hold) return; }
        if (!(await bigConfirm(e, chg))) return;
      }
      big.busy = true; big.err = ''; drawBigEntry();
      try {
        const j = await cloud.getJSON(big.kind === 'agent' ? '/api/agent-runs' : '/api/build', { method: 'POST', body: { model: pick(), idea, ...(chg ? { project: chg.project } : { setup: setupText(w) }), ...(big.kind === 'agent' && e.hold > 0 ? { maxCredits: e.hold } : {}) } });
        if (chg?.keep) { clearTimeout(big.t); dropShots(); big.seen = false; big.endAt = 0; }   // the ended run gives way to the new one (seen: "New game" would forget it)
        bigSave({ id: j.id, user: cloud.user?.id || '', project: j.project, hold: j.credits?.hold || 0, title: chg ? chg.title : shortTitle(idea), idea: idea.slice(0, 4000), at: Date.now(), ...(chg ? { change: true } : {}) });
        if (chg && !chg.keep) { input.value = ''; grow(); }
        cloud.refresh().catch(() => {});   // the balance after the hold
        host.track(big.kind === 'agent' ? 'create/agent' : 'create/big', pick(), true);
        big.view = null; big.show = true; big.gate = ''; big.sig = '';
      } catch (x) {
        if (x.status === 403) { big.ok = false; big.est = null; }
        big.err = x.status === 402 ? 'Not enough credits to hold for this build. Top up to start it.'
          : x.status === 403 ? 'Ultra isn’t open for your account yet.'
          : x.status === 0 ? 'Can’t reach Gamie. Check your connection.'
          : MODEL_CODES.includes(x.data?.code) ? unavailText(x.data) : x.message;
        if (x.status === 402) cloud.topUp({ need: e.hold });
        if (x.status === 409 && await bigFind()) { big.err = ''; big.show = true; }   // the build already running (maybe from another device): show it
      }
      big.busy = false;
      if (chg && big.err) { host.toast(big.err); big.err = ''; }   // the start box's line isn't on screen
      if (big.show) { drawMsgs(); bigPoll(); } else drawBigEntry();
    }
    // a build this browser doesn't know about (started on another device, or this browser forgot it): the newest one still running
    async function bigFind() {
      if (!cloud?.user) return false;
      try {
        const r = big.kind === 'agent' ? ((await cloud.getJSON('/api/agent-runs')).runs || []).find(b => b.running && /^a_[a-z0-9]{6,40}$/.test(b.id || ''))
          : ((await cloud.getJSON('/api/build')).builds || []).find(b => b.running && /^b_[a-z0-9]{6,40}$/.test(b.id || ''));
        if (!r) return false;
        const idea = String(r.idea || '');
        dropShots(); bigSave({ id: r.id, user: cloud.user.id, project: r.project, hold: 0, title: shortTitle(idea) || 'Your game', idea, at: +r.created || Date.now(), ...(r.change ? { change: true } : {}) });
        big.view = null; big.gate = ''; big.sig = '';
        return true;
      } catch { return false; }
    }
    // An Ultra change started elsewhere (another device, or this browser's storage cleared) still locks its game here
    async function findChange(pid) {
      if (!cloud?.user || bigSaved() || big.kind !== 'agent' || big.ok !== true) return;
      try {
        const r = ((await cloud.getJSON('/api/agent-runs')).runs || []).find(b => b.running && b.change && b.project === pid && /^a_[a-z0-9]{6,40}$/.test(b.id || ''));
        if (!r || bigSaved() || st.project?.id !== pid) return;
        const idea = String(r.idea || '');
        dropShots(); bigSave({ id: r.id, user: cloud.user.id, project: r.project, hold: 0, title: st.project.title || shortTitle(idea) || 'Your game', idea, at: +r.created || Date.now(), change: true });
        big.view = null; big.gate = ''; big.sig = ''; bigPoll(); drawDockMode();
      } catch {}
    }
    // Read the build every few seconds while it runs (every 15 s while it waits for the person), until it has ended and its
    // credits are settled. A build that is gone (cleaned up, or another account's) is forgotten.
    async function bigPoll() {
      clearTimeout(big.t);
      const s = bigSaved(); if (!root.isConnected) { dropShots(); return; } if (!s) return;
      // signed out: the build stays remembered here (it goes on, and comes back on the next sign-in)
      if (!cloud?.user) { if (big.show) { big.show = false; big.view = null; drawMsgs(); } return; }
      const seq = ++big.seq;   // a poll started later (an approval, Stop) wins over one already in flight
      let v = null;
      try { v = await cloud.getJSON(`${bigApi(s.id)}/${s.id}`); v = isAgent(s.id) ? agentClean(v) : bigClean(v); big.net = false; }
      catch (e) {
        if (seq !== big.seq) return;
        if (e.status === 401) { big.show = false; big.view = null; drawMsgs(); return; }
        if (e.status === 404) { bigSave(null); big.view = null; big.show = false; drawMsgs(); return; }
        big.net = true;
      }
      if (seq !== big.seq) return;
      if (v) {
        const was = big.view;
        // a new approval: its choices start on the plan's recommendations and the first art direction
        if (v.waiting && v.waiting !== big.gate) { big.ans = (v.design?.plan?.questions || []).map(q => q.recommended ?? 0); big.style = 0; big.err = ''; }
        big.gate = v.waiting || '';
        if (v.design?.plan?.title && v.design.plan.title !== s.title) bigSave({ ...s, title: v.design.plan.title });
        // an Ultra game names itself when it's delivered (its page title): the run, the open project and the lists follow
        if (v.agent && v.outcome?.name && v.outcome.name !== s.title) { bigSave({ ...s, title: v.outcome.name }); if (st.project?.id === v.project) { st.project.title = v.outcome.name; drawTitle(); } }
        if (was && v.waiting && !was.waiting) notifyDone('Your Ultra build needs you', v.waiting === 'design' ? 'Approve the design to go on.' : 'Approve the asset list to go on.');
        if (was && bigEnded(v) && !bigEnded(was)) { if (v.agent) agentDone(!!v.delivered, bigSaved()?.title); else notifyDone(v.delivered ? 'Your game is ready' : 'Your Ultra build has ended', bigSaved()?.title || ''); }
        if (bigEnded(v) && v.settled && !(was && bigEnded(was) && was.settled)) cloud.refresh().catch(() => {});   // what was charged or given back
        if (bigEnded(v) && v.settled && st.project?.agentWait && st.project.id === v.project) sync(st.project);   // what waited for the run is saved now
        big.view = v;
      }
      try { drawBig(); } catch (e) { console.error(e); }   // a drawing error never stops the polling
      const now = big.view; if (!now || (bigEnded(now) && now.settled)) return;
      if (bigEnded(now)) big.endAt ||= Date.now(); else big.endAt = 0;
      big.t = setTimeout(bigPoll, big.net ? 10000 : now.status === 'waiting_user' ? 15000 : big.endAt && Date.now() - big.endAt > 300000 ? 60000 : 3000);
    }
    // the counts the view prints, as numbers (they come from our API; this keeps the templates from printing anything else)
    const bigClean = v => {
      const n = (x, d = 0) => Number.isFinite(+x) ? +x : d;
      v.modules = { done: n(v.modules?.done), of: n(v.modules?.of, 5) }; v.fixRound = n(v.fixRound); v.fixMax = n(v.fixMax, 3); v.created = n(v.created, Date.now());
      v.timeline = (v.timeline || []).map(t => ({ step: String(t.step), done: !!t.done, runs: n(t.runs), failed: n(t.failed) }));
      v.versions = (v.versions || []).map(x => ({ ...x, n: n(x.n), test: x.test ? { ...x.test, pass: n(x.test.pass), fail: n(x.test.fail), starts: !!x.test.starts } : null }));
      if (v.delivered) v.delivered = { ...v.delivered, projectVersion: n(v.delivered.projectVersion) };
      const c = v.credits;
      v.credits = c ? { held: n(c.held), charged: c.charged == null ? null : n(c.charged), refunded: c.refunded == null ? null : n(c.refunded) } : null;
      return v;
    };
    // redraw only when something the person can see changed, so an open "Change" row isn't closed by a poll
    const drawBig = (force) => {
      if (modeOf() !== 'big') { drawBigEntry(); return; }
      const v = big.view, sig = JSON.stringify([v, big.busy, big.err, big.ans, big.style, big.net]);
      if (!force && sig === big.sig && $('.s3b-root', view)) return;
      const open = new Set($$('.s3a-grp[open], .s3a-doc[open]', view).map(d => d.dataset.k));   // a folded group (or the design doc) the person opened stays open
      const was = $('.s3a-log', view), top = was ? was.scrollTop : 0, atEnd = !was || was.scrollHeight - was.scrollTop - was.clientHeight < 40;
      big.sig = sig; view.innerHTML = bigHTML(); if (v && bigEnded(v) && v.settled) big.seen = true;
      $$('.s3a-grp, .s3a-doc', view).forEach(d => { if (open.has(d.dataset.k)) d.open = true; });
      const log = $('.s3a-log', view); if (log) log.scrollTop = atEnd ? log.scrollHeight : top;   // reading back up: stay there
      $$('img[data-shot]', view).forEach(agentShot);
      $$('img[data-draftimg]', view).forEach(img => fillDraft(img, 3));
    };
    const bigHTML = () => {
      const v = big.view;
      if (!v) return `<div class="s3b-root s3b"><div class="empty is-loading"><b>Loading your Ultra build…</b>${PX3}</div></div>`;
      if (v.agent) return bigEnded(v) ? bigEndHTML(v) : agentRunHTML(v);
      if (v.waiting === 'design' && v.design?.plan) return bigDesignHTML(v);
      if (v.waiting === 'manifest' && v.assets) return bigAssetsHTML(v);
      return bigEnded(v) ? bigEndHTML(v) : bigRunHTML(v);
    };
    const bigHead = (v, state) => `<div class="s3-mini"><span class="s3-mini-art glow">${crew(state)}</span><div><b>${esc(bigSaved()?.title || 'Your game')}</b><span>Ultra · Beta${modelName(v.model) ? ` · ${esc(modelName(v.model))}` : ''}</span></div></div>`;
    const waitLine = v => v.waitUntil ? `<span class="s3b-until">Waits for you until ${esc(new Date(v.waitUntil).toLocaleString('en-US', { weekday: 'short', hour: 'numeric', minute: '2-digit' }))}</span>` : '';
    const bigNow = v => {
      if (v.stopping) return 'Stopping after this step';
      const m = v.modules || { done: 0, of: 5 };
      return { plan: 'Writing the design', manifest: 'Picking a model for each asset', data: 'Writing the level data', code: `Writing ${BIG_MOD[v.module] || 'the code'} (${Math.min(m.done + 1, m.of)} of ${m.of})`,
        test: 'Test-playing it on our server', review: 'Checking screenshots against the design', fix: `Fixing what the test found · round ${Math.min(v.fixRound + 1, v.fixMax)} of ${v.fixMax}`,
        deliver: 'Saving it to your project' }[v.step] || 'Getting the next step ready';
    };
    // one line per step: done, under way (the brand's three blocks), or still to come; real counts only
    const bigSteps = v => `<ol class="s3b-steps">${BIG_STEPS.map(([k, name]) => {
        const t = (v.timeline || []).find(x => x.step === k) || {}, cur = v.step === k;
        if (k === 'fix' && !t.runs && !cur) return `<li class="opt"><i></i><span>${name}</span><small>only if the test finds problems</small></li>`;
        const m = v.modules || { done: 0, of: 5 };
        const note = k === 'code' ? `${m.done} of ${m.of} parts` : k === 'fix' ? `round ${cur ? Math.min(v.fixRound + 1, v.fixMax) : v.fixRound} of ${v.fixMax}`
          : (k === 'test' || k === 'review') && t.runs > 1 ? `${t.runs} runs` : (k === 'plan' || k === 'manifest') && t.done && !cur ? 'approved' : '';
        const state = cur ? 'cur' : t.done ? 'done' : '';
        return `<li class="${state}">${cur ? PX3 : '<i></i>'}<span>${name}</span><small>${[note, t.failed ? 'trying again' : ''].filter(Boolean).join(' · ')}</small></li>`;
      }).join('')}</ol>`;
    // the newest tried version: does it start, how many checks passed (the build's own tries, not the project's versions)
    const bigTry = v => {
      const x = [...(v.versions || [])].reverse().find(y => y.test);
      if (!x) return '';
      const t = x.test, r = x.review;
      return `<p class="s3b-try"><b>Try ${x.n}</b>${t.starts ? 'starts' : 'doesn’t start'} · ${t.pass} ${t.pass === 1 ? 'check' : 'checks'} passed${t.fail ? `, ${t.fail} failed` : ''}${r ? r.pass ? ' · screenshots match the design' : ' · screenshots don’t match the design yet' : ''}</p>`;
    };
    const bigRunHTML = v => `<div class="s3b-root s3b" role="status">
        ${bigHead(v, 'work')}
        <div class="s3b-now">${PX3}<span>${esc(bigNow(v))}</span><span class="s3-time" data-since="${+v.created || Date.now()}">0:00</span></div>
        ${big.net ? `<p class="s3-err-line s3b-l">Can’t reach Gamie right now. The build keeps going; this page tries again.</p>` : ''}
        ${bigSteps(v)}
        ${bigTry(v)}
        <div class="s3-acts">${notifyBtn()}${v.stopping ? '' : `<button type="button" class="s3-lnk" data-big="stop">Stop</button>`}</div>
        <p class="s3-leave">You can leave this page. The build keeps going on our server and waits for you here.</p>
      </div>`;
    // approval 1: the design, on the studio's game card (pick an answer for each question and an art direction)
    const bigDesignHTML = v => {
      const p = v.design.plan, style = p.styles?.[big.style];
      const rows = [p.win ? cardRow('', 'Win', p.win) : '', p.lose ? cardRow('', 'Lose', p.lose) : '',
        ...(p.questions || []).map((q, i) => { const cur = big.ans[i] ?? q.recommended ?? 0; return cardRow(`bq${i}`, esc(q.topic || 'Choice'), q.options[cur], q.options.map((o, j) => [j, o, j === cur])); })].join('');
      return `<div class="s3b-root s3-card s3b-card">
        <div class="s3-art"><span class="s3-art-crew">${crew()}</span>
          <div class="s3-name">${esc(p.title)}</div><div class="s3-tags">${['Ultra', p.genre, style?.name].filter(Boolean).map(esc).join(' · ')}</div></div>
        <div class="s3-body">
          <div class="s3b-gate"><span class="s3b-k">Approve 1 of 2 · the design</span>${waitLine(v)}</div>
          <p class="s3-sum">${esc(p.summary)}</p>
          ${rows}
          ${p.styles?.length ? `<div class="s3-row s3-lookrow"><span class="s3-rl">Look</span><div class="s3-looks">${p.styles.slice(0, 3).map((x, k) => `<button type="button" class="s3-look ${k === big.style ? 'on' : ''}" data-bstyle="${k}" aria-pressed="${k === big.style}">${esc(x.name)}</button>`).join('')}</div></div>
            ${style?.description ? `<p class="s3-lookd">${esc(style.description)}</p>` : ''}` : ''}
          ${slotCard(p.assets)}
          ${big.err ? `<p class="s3-err-line s3b-l">${esc(big.err)}</p>` : ''}
          <div class="s3-go-row"><small>Change any row first. Next it picks a model for each asset and asks you again.</small>
            <button type="button" class="s3-lnk" data-big="stop">Cancel</button>
            <button type="button" class="s3-go big" data-big="design" ${big.busy ? 'disabled' : ''}><span>Approve the design</span></button></div>
        </div>
      </div>`;
    };
    // approval 2: the asset list (every model the game loads and where it comes from)
    const bigAssetsHTML = v => {
      const slots = v.assets.slots || [], num = n => Number.isFinite(+n) ? String(+(+n).toFixed(2)) : '?';
      return `<div class="s3b-root s3b s3b-panel">
        ${bigHead(v)}
        <div class="s3b-gate"><span class="s3b-k">Approve 2 of 2 · the asset list</span>${waitLine(v)}</div>
        <p class="s3b-sub">${slots.length ? `${slots.length} ${slots.length === 1 ? 'asset' : 'assets'}: what each one is, its size, and where it comes from.` : 'This game builds everything in code: no models to load.'}</p>
        ${slots.length ? `<ul class="s3b-slots">${slots.map(a => `<li><span><b>${esc(a.purpose || a.id)}</b><small>${esc((SLOT_KIND[a.kind] || [a.kind || 'Asset'])[0])} · ${(a.size || []).map(num).join(' × ')} m</small></span>
            <span class="s3b-src">${a.route === 'library' && a.file ? `<em>Free model kit</em><code>${esc(a.file)}</code>` : a.route === 'library' ? '<em>Free model kit</em><code>no match: a simple shape</code>' : '<em>Built in code</em>'}</span></li>`).join('')}</ul>
          <p class="cr-slot-note">If a model can’t load, the game uses a simple shape in its place.</p>` : ''}
        ${big.err ? `<p class="s3-err-line s3b-l">${esc(big.err)}</p>` : ''}
        <div class="s3-go-row"><small>Then it writes, test-plays and fixes the game. You can leave this page while it works.</small>
          <button type="button" class="s3-lnk" data-big="stop">Cancel</button>
          <button type="button" class="s3-go big" data-big="manifest" ${big.busy ? 'disabled' : ''}><span>Approve and build</span></button></div>
      </div>`;
    };
    // the ending: a new version to play (maybe with known problems), or why there is none; what happened to the credits held
    const BIG_WHY = { no_playable_version: 'No version of the game would start, even after the fixes.', deliver_failed: 'The game was made, but saving it to your project failed.',
      deliver_blocked_by_owner: 'The game was made and tested, but it couldn’t be saved: the project was deleted or is full.', not_approved: 'It waits 24 hours for each approval, then stops.',
      time: 'It ran out of time before a version would start.', budget: 'It used its budget before a version would start.',
      // agent runs (worker/src/agent/state.ts EndReason)
      max_steps: 'It used all its steps before a game was ready.', max_time: 'It ran out of time before a game was ready.', model_error: 'The AI model kept failing.',
      no_progress: 'The AI stopped working on the game.', no_game: 'No game was written.', no_change: 'The agent didn’t change anything, so there’s no new version.' };
    const bigMoney = v => {
      const s = bigSaved() || {}, c = v.credits, hold = c?.held || +s.hold || 0;
      if (!v.settled) return `<p class="s3b-money">${PX3}Settling the credits…</p>`;
      if (v.model === 'mock') return '<p class="s3b-money">The demo model is free: nothing was charged.</p>';
      const led = '<button type="button" class="s3-lnk" data-act="ledger">Credit history</button>';
      if (c && c.charged != null) {   // the server's own numbers (charged never more than held; the rest refunded)
        const back = c.refunded || 0;
        return `<p class="s3b-money">${c.charged > 0 ? `This build used ${bigNum(c.charged)} of the ${bigNum(c.held)} credits held.${back ? ` The other ${bigNum(back)} went back to your balance.` : ''}`
          : `Nothing was charged${back ? `: the ${bigNum(back)} credits held went back to your balance` : ''}.`} ${led}</p>`;
      }
      const charged = ['delivered', 'delivered_with_warnings', 'stopped'].includes(v.status) || v.outcome?.reason === 'deliver_blocked_by_owner';
      return `<p class="s3b-money">${charged ? `You paid for what the build used${hold ? `, no more than the ${bigNum(hold)} credits held` : ''}. The rest went back to your balance.`
        : `Nothing was charged${hold ? `: the ${bigNum(hold)} credits held went back to your balance` : '. The credits held went back to your balance'}.`}
        <button type="button" class="s3-lnk" data-act="ledger">Credit history</button></p>`;
    };
    const bigEndHTML = v => {
      const o = v.outcome || {}, got = !!v.delivered, warn = (o.warnings || []).filter(Boolean);
      const keep = isKeep(bigSaved());
      const head = v.agent && o.blocked ? (v.change ? 'Your change was made but couldn’t be saved' : 'Your game was made but couldn’t be saved')
        : v.change ? ({ delivered: keep ? 'Your improved version is ready' : 'Your change is ready', delivered_with_warnings: 'Changed, with a few known problems', stopped: got ? 'Stopped. Here’s the change so far' : 'Stopped before the change was ready',
          failed: 'This change didn’t work' }[v.status] || 'This change has ended') : { delivered: 'Your game is ready', delivered_with_warnings: 'Ready, with a few known problems', stopped: got ? 'Stopped. Here’s the best version so far' : 'Stopped before a version was ready',
        failed: 'This build didn’t work', expired: 'This build stopped waiting for you' }[v.status] || 'This build has ended';
      const why = v.agent && o.blocked ? '' : v.status === 'failed' || v.status === 'expired' ? BIG_WHY[o.reason] || (/_failed$/.test(o.reason || '') ? `The ${bigStepName(o.reason.replace(/_failed$/, '')).toLowerCase()} step kept failing.` : '') : '';
      // an agent run's warnings start with its end reason: shown once, as the reason line, when there is one
      if (v.agent && why) { const i = warn.findIndex(x => /^(It used all its steps|It ran out of time|It reached its budget|The model kept failing|The model stopped using its tools|No game was written)/.test(x)); if (i >= 0) warn.splice(i, 1); }
      const n = got ? v.delivered.projectVersion + 1 : 0;
      return `<div class="s3b-root s3b s3b-end ${v.status === 'delivered' ? 'win' : ''}">
        ${v.status === 'delivered' ? `<span class="s3-ready-crew glow">${crew('done')}</span><span class="s3-clear">STAGE CLEAR</span>` : `<span class="s3-fail-art">${crew(got ? 'done' : '')}</span>`}
        <h3>${esc(bigSaved()?.title || 'Your game')}</h3>
        <p class="s3b-headline">${esc(head)}</p>
        ${why ? `<p class="s3b-why">${esc(why)}</p>` : ''}
        ${v.agent && o.summary ? `<p class="s3b-why">${esc(o.summary)}</p>` : ''}
        ${v.agent && (o.tested?.length || o.untested?.length) ? agentCover(o) : ''}
        ${warn.length ? `<div class="s3b-warn"><b>Known problems</b><ul>${warn.map(x => `<li>${esc(x)}</li>`).join('')}</ul><small>Ask for fixes in the studio, like any change.</small></div>` : ''}
        ${bigMoney(v)}
        <div class="s3-acts">${v.change ? (got ? `<button type="button" class="s3-go big" data-big="open">${icon('play')}<span>Play v${n}</span></button>` : `<button type="button" class="s3-go" data-big="back">Back to the game</button>`)
          : got ? `<button type="button" class="s3-go big" data-big="open">${icon('play')}<span>Play v${n}</span></button><button type="button" class="s3-btn ghost" data-big="new">Start a new game</button>`
          : `<button type="button" class="s3-go" data-big="again">Try again</button><button type="button" class="s3-btn ghost" data-big="new">Start a new game</button>`}</div>
        ${keepOK(v) ? `<div class="s3a-keep"><button type="button" class="s3-btn" data-big="keep">Keep improving</button><small>Optional. The agent takes another pass: finishes what wasn’t tested, fixes what looks wrong, then polishes. ${CHANGE_TIME}; you see the credits before it starts.</small></div>` : ''}
        ${v.agent ? agentDocHTML(v.design, true) : ''}
      </div>`;
    };
    // ---------- Ultra on the agent (2026-12-14): the run as HolyMolly shows it (reports/competitor-teardown-2026-12-13,
    // screens holymolly-06 / -08): what the agent says, the tool calls between folded into one line each ("… · 12 steps"),
    // the newest test-play screenshot; at the end, Playground's summary and what was tested / not tested.
    // The server's view (state.ts publicView + credits), kept to the fields shown, as numbers and strings.
    const agentClean = v => {
      const n = (x, d = 0) => Number.isFinite(+x) ? +x : d, list = a => (Array.isArray(a) ? a : []).map(String).slice(0, 30);
      const o = v.outcome && typeof v.outcome === 'object' ? v.outcome : null, c = v.credits;
      return { agent: true, concept: !!v.concept, uiConcept: !!v.uiConcept, design: agentDoc(v.design), change: Number.isInteger(v.change?.from) && v.change.from >= 0 ? { from: v.change.from } : null, id: String(v.id || ''), project: String(v.project || ''), model: v.model, status: String(v.status || ''), stopping: !!v.stopping, settled: !!v.settled,
        used: { steps: n(v.used?.steps), runs: n(v.used?.runs) },
        events: (Array.isArray(v.events) ? v.events : []).map(e => ({ n: n(e.n), kind: String(e.kind || ''), say: String(e.say || ''), ok: e.ok !== false,
          shots: (Array.isArray(e.shots) ? e.shots : []).filter(x => SHOT_RE.test(x)) })),
        outcome: { reason: String(o?.reason || ''), summary: String(o?.summary || ''), tested: list(o?.tested), untested: list(o?.untested), warnings: list(o?.warnings), testedVersion: !!o?.testedVersion, blocked: !!o?.blocked, name: typeof o?.name === 'string' ? o.name.slice(0, 60) : '' },
        delivered: o && Number.isInteger(o.version) && o.version >= 0 ? { projectVersion: o.version } : null,
        credits: c ? { held: n(c.held), charged: c.charged == null ? null : n(c.charged), refunded: c.refunded == null ? null : n(c.refunded) } : null };
    };
    // the design doc the agent writes first (worker src/agent/design.ts; Playground's structured design document): the
    // overview and the 11 sections, each check with its status from the requirements table. Strings only, clipped.
    const DOC_ST = ['pass', 'fail', 'todo', 'untested'];
    const agentDoc = d => {
      if (!d || typeof d !== 'object' || !Array.isArray(d.sections)) return null;
      const s = (x, n) => (typeof x === 'string' ? x : '').slice(0, n);
      return { title: s(d.title, 60), genre: s(d.genre, 50), hook: s(d.hook, 200), win: s(d.win, 220), lose: s(d.lose, 220),
        orientation: ['landscape', 'portrait', 'any'].includes(d.orientation) ? d.orientation : '',
        pillars: (Array.isArray(d.pillars) ? d.pillars : []).slice(0, 3).map(p => s(p, 70)).filter(Boolean),
        sections: d.sections.slice(0, 11).map(x => ({ title: s(x?.title, 40), plan: s(x?.plan, 400),
          checks: (Array.isArray(x?.checks) ? x.checks : []).slice(0, 3).map(c => ({ text: s(c?.text, 180), status: DOC_ST.includes(c?.status) ? c.status : '' })) })) };
    };
    const agentDocHTML = (d, end) => {
      if (!d) return '';
      const checks = d.sections.flatMap(x => x.checks), pass = checks.filter(c => c.status === 'pass').length, marked = checks.some(c => c.status);
      const word = { pass: 'Passed', fail: 'Failed', untested: 'Not tested', todo: end ? 'Not tested' : 'Not checked yet' };
      const ov = [['Genre', d.genre], ['Win', d.win], ['Lose', d.lose], ['Screen', { landscape: 'Landscape', portrait: 'Portrait', any: 'Any shape' }[d.orientation]]].filter(x => x[1]);
      return `<details class="s3a-doc" data-k="doc"><summary><span class="s3a-doc-k">Design doc</span><b>${esc(d.title)}</b><span class="s3a-doc-n">${marked ? `${pass}/${checks.length} checks passed` : `${checks.length} ${checks.length === 1 ? 'check' : 'checks'}`}</span></summary>
        <div class="s3a-doc-b">
          ${d.hook ? `<p class="s3a-doc-hook">${esc(d.hook)}</p>` : ''}
          ${ov.length ? `<dl class="s3a-doc-ov">${ov.map(([k, x]) => `<div><dt>${k}</dt><dd>${esc(x)}</dd></div>`).join('')}</dl>` : ''}
          ${d.pillars.length ? `<ul class="s3a-doc-pil" aria-label="Pillars">${d.pillars.map(p => `<li>${esc(p)}</li>`).join('')}</ul>` : ''}
          ${d.sections.map(x => `<section><h4>${esc(x.title)}</h4>${x.plan ? `<p>${esc(x.plan)}</p>` : ''}${x.checks.length ? `<ul>${x.checks.map(c => `<li class="${c.status || 'none'}">${c.status ? `<span class="vh">${word[c.status]}: </span>` : ''}${esc(c.text)}</li>`).join('')}</ul>` : ''}</section>`).join('')}
        </div></details>`;
    };
    const agentLog = v => {
      const out = []; let grp = [];
      const flush = () => {
        if (!grp.length) return;
        const bad = grp.filter(e => !e.ok).length;
        out.push(`<details class="s3a-grp" data-k="${grp[0].n}"><summary>${esc(grp[grp.length - 1].say)}<span>${grp.length} ${grp.length === 1 ? 'step' : 'steps'}${bad ? ` · ${bad} didn’t work` : ''}</span></summary><ul>${grp.map(e => `<li class="${e.ok ? '' : 'bad'}">${esc(e.say)}</li>`).join('')}</ul></details>`);
        grp = [];
      };
      for (const e of v.events) { if (e.kind === 'tool') grp.push(e); else if (e.kind === 'model' && e.say) { flush(); out.push(`<p class="s3a-say">${esc(e.say)}</p>`); } }
      flush();
      return out.slice(-14).join('');
    };
    const agentRunHTML = v => {
      const shot = [...v.events].reverse().find(e => e.shots.length)?.shots.slice(-1)[0] || '';
      return `<div class="s3b-root s3b s3a" role="status">
        ${bigHead(v, 'work')}
        <div class="s3b-now">${PX3}<span>${v.stopping ? 'Stopping after this step' : isKeep(bigSaved()) ? 'Improving your game and test-playing it' : v.change ? 'Making your change and test-playing it' : 'Building and test-playing your game'}</span><span class="s3-time" data-since="${+bigSaved()?.at || Date.now()}">0:00</span></div>
        <p class="s3a-est">${v.change ? CHANGE_TIME : AGENT_TIME}. You can leave this page: it keeps going on our server and waits for you here.</p>
        ${big.net ? `<p class="s3-err-line s3b-l">Can’t reach Gamie right now. The build keeps going; this page tries again.</p>` : ''}
        ${v.concept || v.uiConcept ? `<div class="s3a-draft"><span>Visual draft</span><div>${[['concept', v.concept, 'How the game will look'], ['concept_ui', v.uiConcept, 'Its menus and on-screen display']].filter(x => x[1]).map(([n, , t]) => `<button type="button" data-draft="${n}" aria-label="${t}: show it larger"><img data-draftimg="${n}" alt=""></button>`).join('')}</div></div>` : ''}
        ${agentDocHTML(v.design, false)}
        <div class="s3a-log">${agentLog(v) || `<p class="s3a-say">Reading your idea…</p>`}</div>
        ${shot ? `<figure class="s3a-shot"><img data-shot="${shot}" alt="The newest test play"><figcaption>Newest test play</figcaption></figure>` : ''}
        <p class="s3b-try">${bigNum(v.used.steps)} ${v.used.steps === 1 ? 'step' : 'steps'} · ${bigNum(v.used.runs)} test ${v.used.runs === 1 ? 'play' : 'plays'}</p>
        <div class="s3-acts">${notifyBtn()}${v.stopping ? '' : `<button type="button" class="s3-lnk" data-big="stop">Stop</button>`}</div>
        <p class="s3-leave s3a-meanwhile">Meanwhile, <a href="#/discover" target="_blank" rel="noopener">play games in Discover</a>. It opens in a new tab; this tab’s title shows ✓ when your game is ready.</p>
      </div>`;
    };
    const agentCover = o => `<div class="s3a-cov">
        ${o.tested.length ? `<div><b>Tested</b><ul>${o.tested.map(x => `<li class="ok">${esc(x)}</li>`).join('')}</ul></div>` : ''}
        ${o.untested.length ? `<div><b>Not tested</b><ul>${o.untested.map(x => `<li>${esc(x)}</li>`).join('')}</ul></div>` : ''}
        <small>${o.testedVersion ? 'This version was played in the test browser.' : 'This version wasn’t run in the test browser.'}</small></div>`;
    // a screenshot is the owner's only (a bearer token), so it is fetched and shown from memory; one request per picture
    function agentShot(img) {
      const s = bigSaved(), name = img.dataset.shot; if (!s || !isAgent(s.id) || !SHOT_RE.test(name)) return;
      const k = `${s.id}/${name}`, got = big.shots.get(k);
      if (typeof got === 'string') { img.src = got; return; }
      if (got) return;
      const p = cloud.req(`/api/agent-runs/${s.id}/shots/${name}`).then(r => r.blob()).then(b => {
        if (big.shots.get(k) !== p || bigSaved()?.id !== s.id) return;   // dropped meanwhile, or another run now
        const url = URL.createObjectURL(b);
        big.shots.forEach((u, kk) => { if (kk !== k && typeof u === 'string') { URL.revokeObjectURL(u); big.shots.delete(kk); } });   // only the newest is shown
        big.shots.set(k, url);
        $$(`img[data-shot="${name}"]`, view).forEach(el => { el.src = url; });
      }).catch(() => { if (big.shots.get(k) === p) big.shots.delete(k); });
      big.shots.set(k, p);
    }
    // the two concept pictures: fetched once per run (with the session), kept until the run is left
    function agentDraft(name) {
      const s = bigSaved(); if (!s || !isAgent(s.id) || !['concept', 'concept_ui'].includes(name)) return Promise.resolve(null);
      big.drafts ||= new Map();
      const k = `${s.id}/${name}`; if (big.drafts.has(k)) return big.drafts.get(k);
      const p = cloud.req(`/api/agent-runs/${s.id}/assets/${name}`).then(r => r.blob()).then(b => {
        if (big.drafts.get(k) !== p) return null;   // dropped meanwhile
        const url = URL.createObjectURL(b); big.drafts.set(k, Promise.resolve(url)); return url;
      }).catch(() => { if (big.drafts.get(k) === p) big.drafts.delete(k); return null; });   // not there yet: asked again on the next redraw
      big.drafts.set(k, p); return p;
    }
    // a picture not there yet (or a failed fetch) is asked again a few times, without waiting for the next redraw
    const fillDraft = (img, tries) => agentDraft(img.dataset.draftimg).then(u => {
      if (!img.isConnected) return;
      if (u) img.src = u; else if (tries > 0) setTimeout(() => fillDraft(img, tries - 1), 5000);
    });
    async function draftOpen(name) {
      if (big.draftOpening) return;
      big.draftOpening = true;
      let u; try { u = await agentDraft(name); } finally { big.draftOpening = false; }
      if (!u) { host.toast('That picture isn’t ready yet. Try again in a moment.'); return; }
      cloud.dialog(`<span class="pbd-k">VISUAL DRAFT</span><h2>${name === 'concept' ? 'How the game will look' : 'Its menus and on-screen display'}</h2>
        <p class="pbd-p">The agent drew this before writing the game, and builds toward it.</p><img class="s3a-big" src="${u}" alt="">`, null, { wide: true });
    }
    const dropShots = () => {
      big.shots.forEach(u => { if (typeof u === 'string') URL.revokeObjectURL(u); }); big.shots.clear();
      const d = big.drafts; big.drafts = new Map(); d?.forEach(p => p.then(u => { if (u) URL.revokeObjectURL(u); }));
    };
    async function bigApprove(gate) {
      const v = big.view; if (!v || big.busy) return;
      const body = gate === 'design' ? { gate, sha: v.plan?.sha, answers: big.ans, style: big.style } : { gate, sha: v.manifest?.sha };
      big.busy = true; big.err = ''; drawBig(true);
      try { await cloud.getJSON(`/api/build/${v.id}/approve`, { method: 'POST', body }); }
      catch (e) { big.err = e.status === 409 ? 'This changed since you opened it. Here’s the latest; look it over again.' : e.message; }
      big.busy = false; bigPoll();
    }
    async function bigStop() {
      const v = big.view; if (!v || bigEnded(v)) return;
      const waiting = v.status === 'waiting_user';
      const ok = await cloud.dialog(`<span class="pbd-k">STOP</span><h2>${waiting ? 'Cancel this build?' : 'Stop this build?'}</h2>
          <p class="pbd-p">${waiting ? 'It ends now, before any code is written.' : v.agent ? 'The step under way finishes first. Then you get the best version saved so far, if there is one.' : 'The step under way finishes first. Then you get the best version made so far, if one starts.'}</p>
          <p class="pbd-fine">${v.model === 'mock' ? 'The demo model is free: nothing is charged.' : 'You pay for what it has used up to then, never more than the credits held. The rest goes back to your balance.'}</p>
          <div class="pbd-acts"><button class="pbd-go" type="button" data-ok>${waiting ? 'Cancel the build' : 'Stop'}</button><button class="btn" type="button" data-pbd-close>Keep going</button></div>`,
        (box, close) => box.querySelector('[data-ok]').addEventListener('click', () => close(true)));
      if (!ok) return;
      try { await cloud.getJSON(`${bigApi(v.id)}/${v.id}/stop`, { method: 'POST' }); } catch (e) { host.toast(e.message); }
      bigPoll();
    }
    // the delivered version opens in the studio like any other (the build wrote it into the project on the server)
    async function bigOpen() {
      const v = big.view; if (!v?.delivered) return;
      clearTimeout(big.t); bigSave(null); big.view = null; big.show = false; big.seen = false; dropShots();
      try { await openCloud(v.project); const k = v.delivered.projectVersion; if (st.project.versions[k]) { st.cur = k; await ensureHtml(); drawAll(); } }
      catch (e) { host.toast(e.message); drawAll(); }
    }
    // "Keep improving" shows on a delivered agent run that saved its version, where Ultra isn't known to be closed
    const keepOK = v => !!(v.agent && v.delivered && !v.outcome?.blocked && v.settled && v.project && cloud?.user && big.ok !== false);
    // another agent run on the same project, through the change path (POST /api/agent-runs { project }: it starts from the
    // account's newest version, which is the one just delivered) and the same price-and-hold dialog as any Ultra run
    async function bigKeep() {
      const v = big.view, s = bigSaved();
      if (!v || !s || s.id !== v.id || !keepOK(v) || big.busy || big.asking || big.sending) return;
      if (st.busy) { host.toast('Wait for the current generation to finish, or stop it first.'); return; }
      await bigStart({ text: KEEP_TEXT, project: v.project, title: s.title || 'Your game', keep: s.id });
    }
    async function bigBack() {
      const v = big.view, s = bigSaved(); if (!v?.project) return;
      clearTimeout(big.t); bigSave(null); big.view = null; big.show = false; big.seen = false; dropShots();
      try { await openCloud(v.project); input.value = s?.idea || ''; grow(); }
      catch (e) { host.toast(e.message); drawAll(); }
    }
    function bigLeave(again) {
      const s = bigSaved();
      clearTimeout(big.t); bigSave(null); big.view = null; big.show = false; big.err = ''; big.estFor = ''; big.seen = false; dropShots();
      st.project = null; st.cur = -1; st.wiz = { ...newWiz(), idea: again ? s?.idea || '' : '' }; st.ready = null;
      drawAll();
    }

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
    const SLOT_KIND = { character: ['Character'], model: ['Model'], texture: ['Texture'], sound: ['Sound'] };
    const slotCard = slots => {
      if (!slots?.length) return '';
      const col = c => /^#[0-9a-f]{6}$/i.test(c || '') ? c : '#888888';
      const num = n => Number.isFinite(+n) ? String(+(+n).toFixed(2)) : '?';
      return `<div class="cr-card-sec">3D assets · ${slots.length}</div>
        <div class="cr-card-chips cr-slots">${slots.map(a => `<span><i style="background:${col(a.fallback?.color)}"></i><b>${esc(a.purpose || a.id)}</b></span>`).join('')}</div>
        <details class="cr-slot-more"><summary>Sizes and where each comes from</summary><ul class="cr-slot-list">${slots.map(a => {
          const k = SLOT_KIND[a.kind] || [a.kind || '', a.kind || ''];
          return `<li><i style="background:${col(a.fallback?.color)}"></i><span><b>${esc(a.purpose || a.id)}</b><small>${k[0]} · ${a.route === 'library' ? 'free model kit' : 'built in code'} · <span>${num(a.bounds?.w)} × ${num(a.bounds?.h)} × ${num(a.bounds?.d)} m</span></small></span><code>${esc(a.id)}</code></li>`;
        }).join('')}</ul><p class="cr-slot-note">If a model can’t load, the game uses a simple shape in this colour instead.</p></details>`;
    };
    // ---------- the game card (prototype p9 "See the card"): the plan with every choice already made; tap a row to change it ----------
    const cardRow = (k, label, value, alts) => `<div class="s3-row${alts ? ' pick' : ''}"${alts ? ' role="button" tabindex="0" aria-expanded="false" data-row' : ''}>
        <span class="s3-rl">${label}</span><span class="s3-rv">${esc(value)}</span>${alts ? `<span class="s3-sw">Change${icon('chev')}</span>
        <span class="s3-alts">${alts.map(([v, t, on]) => `<button type="button" class="${on ? 'on' : ''}" aria-pressed="${!!on}" data-pick="${k}:${v}">${esc(t)}</button>`).join('')}</span>` : ''}</div>`;
    const cardHTML = () => {
      const w = st.wiz, p = w.plan, style = w.style > -1 ? p.styles[w.style] : null, price = +fixedPrice('new') || 0;
      const bal = cloud?.user?.balance, left = price && typeof bal === 'number' && bal >= price ? `You’ll have ${bal - price} left.` : price && typeof bal === 'number' ? `You have ${bal}. A new game costs ${price}.` : '';
      const pk = platKey(w);
      const rows = [
        p.win ? cardRow('', 'How you win', p.win) : '',
        ...p.questions.map((q, i) => { const cur = w.answers[i] ?? q.recommended; return cardRow(`q${i}`, esc(q.topic || 'Choice'), q.options[cur], q.options.map((o, j) => [j, o, j === cur])); }),
        cardRow('setup', 'Plays on', `${platName(w)} · ${modeName(w)}`, [...PLAT().map(([v, t]) => [v, t, v === pk]), ...MODES().map(([v, t, sub]) => [v, `${t}: ${sub}`, v === w.mode])]),
      ].join('');
      const topics = [p.win ? 'How you win' : '', ...p.questions.map(q => q.topic || 'Choice'), 'Plays on'].filter(Boolean).join(' · ');
      return `<div class="s3-card">
        <div class="s3-art"><span class="s3-art-crew">${crew()}</span>
          <div class="s3-name">${esc(p.title)}</div>${p.genre || style ? `<div class="s3-tags">${[p.genre, style?.name].filter(Boolean).map(esc).join(' · ')}</div>` : ''}</div>
        <div class="s3-body">
          <div class="s3-body-h"><p class="s3-sum">${esc(p.summary)}</p><button type="button" class="s3-lnk" data-wiz-edit>Edit the idea</button></div>
          ${p.styles?.length ? `<div class="s3-row s3-lookrow"><span class="s3-rl">Art style</span><div class="s3-looks">${p.styles.map((x, k) => `<button type="button" class="s3-look ${k === w.style ? 'on' : ''}" data-style="${k}" aria-pressed="${k === w.style}">${esc(x.name)}</button>`).join('')}</div></div>
            ${style?.description ? `<p class="s3-lookd">${esc(style.description)}</p>` : ''}` : ''}
          <p class="s3-allset">The rest is already chosen for you. Build it now, or adjust the details first.</p>
          <div class="s3-adj${w.more ? ' open' : ''}"><button type="button" class="s3-adj-t" data-more aria-expanded="${!!w.more}"><b>Adjust details</b><span class="s3-adj-s">${esc(topics)}</span>${icon('chev')}</button>
            <div class="s3-adj-b">${rows}</div></div>
          ${slotCard(p.assets)}
          <div class="s3-own">${refHTML(w.ref, 'wiz')}<button type="button" class="s3-lnk" data-act="assets">${icon('assets')}<span class="cr-acount">${assetLabel()}</span></button></div>
          ${errLine(w)}
          <div class="s3-go-row"><small>Credits are only used if the game gets made.${left ? `<br>${left}` : ''}</small><span data-mslot></span>
            <button type="button" class="s3-go big" data-wiz-build><span>Build it</span>${price ? `<span class="s3-cost">${price} credits</span>` : ''}</button></div>
        </div>
      </div>`;
    };
    // while the AI plans (10–30 s): the same card, with the crew member at work
    const planningHTML = () => `<div class="s3-card s3-planning" role="status">
        <div class="s3-art"><span class="s3-art-crew">${crew('work')}</span></div>
        <div class="s3-body"><b class="s3-plan-h">Planning your game</b>
          <p class="s3-quote">${esc(st.wiz.idea)}</p>${cells(0, 'run')}<p class="s3-hnote">Usually 10 to 30 seconds. Next you get a card with every choice made; change anything, then build.</p></div>
      </div>`;
    // the first screen: one box and one button (a genre, an image or a template are optional)
    // the wizard's error line; when the model can't run, a link that opens the model menu
    const errLine = w => w.err ? `<p class="s3-err-line">${esc(w.err)}${w.errModels ? ` <button type="button" class="s3-lnk" data-act="models">Pick another model</button>` : ''}</p>` : '';
    const startHTML = () => {
      const w = st.wiz, ready = st.models.length > 0, hideAt = 5, gi = (host.genres || []).findIndex(g => g.id === w.genre);
      const ph = ['A one-button runner where you jump to the beat…', 'A cozy farming game where crops grow while you sleep…', 'A top-down shooter where every enemy you beat drops a new gun…'][Math.floor(Date.now() / 60000) % 3];
      return `<div class="s3-start">
        <h1 class="s3-h">What do you want to make?</h1>
        <div class="s3-idea">
          <textarea id="crIdea" rows="3" maxlength="4000" placeholder="${ph}" aria-label="Your game idea">${esc(w.idea)}</textarea>
          <div class="s3-idea-row">${refHTML(w.ref, 'wiz')}
            ${tool('attach-wiz', 'image', w.ref ? 'Change the image' : 'Add a reference image', 'data-attach="wiz"')}
            ${tool('assets', 'assets', assetLabel())}
            ${bigModeHTML()}<span class="s3-sp"></span><span data-mslot></span>
            <button type="button" class="s3-go" data-wiz-start ${goOff() ? 'disabled' : ''}>${goHTML()}</button>
          </div>
        </div>
        ${bigEntryHTML()}
        ${errLine(w)}
        ${ready ? '' : `<p class="s3-err-line">The studio server is offline.</p>`}
        ${host.genres?.length ? `<div class="s3-genres${gi >= hideAt ? ' all' : ''}" role="group" aria-label="Start from a genre">${host.genres.map((g, i) => `<button type="button" class="s3-gen ${w.genre === g.id ? 'on' : ''}${i >= hideAt ? ' s3-gx' : ''}" data-genre="${g.id}" style="--c:${CREW_COL[GENRE_CREW[g.id] || 'gamie']}">${crew('', GENRE_CREW[g.id] || 'gamie')}<span>${esc(g.name[0].replace(/^3D\s*(.)/, (_, c) => c.toUpperCase()))}</span></button>`).join('')}${host.genres.length > hideAt ? `<button type="button" class="s3-gen s3-more" data-act="genres">More${icon('chev')}</button>` : ''}</div>` : ''}
        ${tplGrid()}
      </div>`;
    };
    // first wizard screen: playable Gamie templates with their covers, so a new project is never a blank page
    const tplGrid = () => {
      const list = (host.recipes || []).filter(r => r.cover).slice(0, 4);
      if (!list.length) return '';
      return `<div class="cr-tpl-head s3-tpl-head"><div><b>Or start from a template</b><span>A finished game you can play and change right away. Free.</span></div><a class="s3-lnk" href="#/games">See all templates</a></div>
        <div class="cr-tpl">${list.map(r => `<button class="cr-tpl-card" data-recipe="${esc(r.id)}"><span class="cr-tpl-img"><img src="${esc(r.cover)}" alt="" loading="lazy" decoding="async"></span><b>${esc(r.title)}</b>${r.genre ? `<span>${esc(r.genre)}</span>` : ''}</button>`).join('')}</div>`;
    };

    // the real cost of the latest paid change in this project, shown for reference (it is not a quote)
    const lastCost = () => { const vs = st.project?.versions || []; for (let i = vs.length - 1; i >= 0; i--) if (vs[i].credits > 0) return vs[i].credits; return 0; };
    // Real models need an account and credits; the demo model is free unless the server charges for it.
    async function canSpend(n, what, fixed = 0) {
      const m = curModel();
      if (m && m.id !== 'mock' && !cloud?.user) {
        if (!cloud || !(await cloud.signIn('Sign in to use AI models. New accounts get free credits to try them.'))) return false;
      }
      if (n && cloud?.user) {
        if (cloud.user.balance < n) { await cloud.topUp(fixed ? { need: fixed, title: st.project?.title || '' } : (ver() && st.credit.overtimeDay && m.id !== 'mock' ? `You have ${cloud.user.balance} credits and have used today's ${st.credit.overtimeDay} free small changes. Top up to keep going, or come back tomorrow.` : `You have ${cloud.user.balance} credits, which is likely not enough for this.`)); return !!cloud.user && cloud.user.balance >= n; }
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
      if (m && m.id !== 'mock' && !cloud?.user && cloud && !(await cloud.signIn('Sign in to plan your game', { title: idea.slice(0, 80), note: 'Your idea is kept' }))) return;
      if (!(await canSpend(estimate('plan'), 'Plan the game'))) return;
      // planning is free and never waits for credits (walkthrough 2026-12-11: the top-up dialog used to open here, before
      // the person had seen anything); the card says what is missing and Build asks for the top-up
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
        w.err = e.status === 402 ? 'Not enough credits for this. Top up to continue.' : e.status === 0 ? 'Could not reach Gamie Create. Is the local server running?' : MODEL_CODES.includes(e.data?.code) ? unavailText(e.data, true) : e.message;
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
      p.ideas = (w.plan.questions || []).flatMap((q, i) => (q.options || []).filter((_, j) => j !== (w.answers[i] ?? q.recommended)).map(o => ({ t: `${q.topic ? q.topic + ': ' : ''}${o}`.slice(0, 56), p: `${q.topic ? q.topic + ': ' : ''}${o}` }))).slice(0, 6);
      // a 2D game gets its own pictures first, when the server makes them (a 3D plan has asset slots and uses the kit)
      generate(idea, { image: w.ref, prepare: st.art && !w.plan.assets?.length ? p => makeArt(p, idea) : null });
    }

    // Open the top-up dialog; if credits were added, send the request that ran out again (it asks before spending as usual).
    async function topUpAndContinue() {
      if (!cloud) return;
      const before = cloud.user?.balance ?? 0;
      await cloud.topUp('Top up to continue this step. Your game is kept as it is.');
      if (st.lastReq && !st.busy && (cloud.user?.balance ?? 0) > before) generate(st.lastReq.prompt, { error: st.lastReq.error, retry: true, image: st.lastReq.image });
    }
    // ---------- generation ----------
    // Game art (worker/src/art.ts, POST /api/art): pictures made for a new 2D game right before its first build. They join
    // the project's assets, like uploads (the game reaches them through PB_ASSETS), and the plan text gains a line per
    // picture, so every later change knows them too. Free to the person. If it fails or is unavailable the game is drawn
    // in code, as before: a build never waits on art it can't get.
    async function makeArt(p, idea) {
      if (p.art || (p.assets || []).some(a => a.made)) return;   // once per project
      setStatus('Painting the game’s art');
      try {
        const j = await apiReq('/api/art', { method: 'POST', body: { model: pick('new'), idea, plan: p.plan, setup: p.setup, projectId: cloud?.user ? p.id : undefined }, signal: st.busy.ctl.signal }).then(r => (r.ok ? r.json() : null));
        if (!j?.assets?.length || !st.busy) return;
        p.assets ||= [];
        const kept = [];
        for (const a of j.assets) {
          if (!A_NAME.test(a.name) || a.kind !== 'image' || !/^data:image\/(webp|png);base64,/.test(a.data || '')) continue;
          if (p.assets.some(x => x.name === a.name) || p.assets.length >= A_COUNT || aBytes(a) > A_MAX) continue;
          if (p.assets.reduce((t, x) => t + aBytes(x), 0) + aBytes(a) > A_TOTAL) continue;
          p.assets.push({ name: a.name, kind: 'image', mime: a.mime, size: aBytes(a), w: a.w, h: a.h, data: a.data, made: true });
          kept.push(a.name);
        }
        if (!kept.length) return;
        // the server's lines for the pictures that were kept (one "- name: ..." line each, under its heading)
        const lines = String(j.artText || '').split('\n'), text = [lines[0], ...lines.slice(1).filter(l => kept.some(n => l.startsWith(`- ${n}:`)))].join('\n');
        if (lines.length > 1) p.plan = `${p.plan}\n\n${text}`.slice(0, 5000);
        p.art = true;
        assetsChanged();
        setStatus('Building the game with its new art');
      } catch (e) { if (e?.name === 'AbortError' || e?.abort) throw e; }
    }
    async function generate(prompt, { error, retry, image, onStart, auto, prepare } = {}) {
      if (st.busy || changeLock()) return;
      const freeFix = !!error && freeFixOk();
      const n = freeFix ? 0 : estimate(error ? 'fix' : 'auto');
      if ((error || !overtimeNext()) && !(await canSpend(n, ver() ? 'Change the game' : 'Make the game', error ? 0 : fixedPrice()))) return;
      onStart?.();
      st.lastReq = { prompt, error, image };
      if (image && image === st.attach) { st.attach = null; drawAtt(); }
      const p = st.project || (st.project = newProject());
      if (!p.title) p.title = prompt.replace(/\s+/g, ' ').slice(0, 48);
      const base = ver();
      if (retry) { const last = p.messages[p.messages.length - 1]; if (last?.role === 'error') p.messages.pop(); }
      else {
        p.messages.push({ role: 'user', text: error ? `${auto === 'look' ? 'Checked the new game and found a problem. Fixing it: ' : auto ? 'Found an error while the game loaded. Fixing it: ' : 'Fix this error: '}${error}` : prompt, ...(image ? { img: image.thumb } : {}) });
        // thumbnails live in the saved chat (200 KB at most): keep only the latest 8
        p.messages.filter(m => m.img).slice(0, -8).forEach(m => { delete m.img; m.hadImg = true; });
      }
      st.busy = { status: 'Connecting to the model', ctl: new AbortController(), chars: 0, stage: 0, t0: Date.now() };
      drawTitle(); drawMsgs(); setView('chat');
      $('#crSend', root).disabled = true;
      save();   // keep the request even if the page is closed before the game comes back
      const history = p.messages.filter(m => m.role === 'user').slice(-8, -1).map(m => m.text);
      st.fixStreak = error ? st.fixStreak + 1 : 0;
      const meta = { prompt, error: error || null, model: pick(error ? 'fix' : base ? 'edit' : 'new') };
      let out = { done: null, failed: '', status: 200, failData: null };
      try {
        if (prepare) await prepare(p);
        if (cloud?.user) { await sync(p); if (!p.cloud) throw Object.assign(new Error(st.syncErr || 'Could not save the project to your account.'), { status: 0 }); }
        const files = base && fileCount(base) ? await filesOf(p, st.cur) : null;
        if (base && fileCount(base) && !files) throw Object.assign(new Error('Could not load this version’s files. Try again.'), { status: 0 });
        const body = { model: meta.model, prompt: error ? 'Fix the error so the game runs.' : prompt, ...(files ? { files } : { html: base?.html }), error, history, plan: p.plan, setup: p.setup, projectId: cloud?.user ? p.id : undefined, image: image?.data, assets: (p.assets || []).map(({ name, kind, w, h, dur }) => ({ name, kind, w, h, dur })) };
        const r = await apiReq('/api/generate', { method: 'POST', body, signal: st.busy.ctl.signal });
        if (!r.ok || !r.body) { const j = await r.json().catch(() => ({})); out.status = r.status; out.failData = j; out.failed = j.error || `Request failed (${r.status})`; }
        else out = await follow(p, r, meta);
      } catch (e) { out = { done: null, status: e.status ?? 0, failData: e.data, failed: e.abort || e.name === 'AbortError' ? 'Stopped.' : (e.status ? e.message : 'Could not reach Gamie Create. Is the local server running?') }; }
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
        if (ev.t === 'resume') { b.chars = ev.chars || 0; if (ev.knowledge) { b.know = (ev.knowledge.titles || []).filter((_, k) => ev.knowledge.ids?.[k] !== 'core'); drawBuild(); } if (ev.status && ev.phase !== 'queued') { b.stage = Math.max(b.stage || 0, stageOf(ev.status), ev.part === 'logic' && !ver() ? 2 : 0); setStatus(ev.status); } const z = $('#crSize', root); if (z && b.chars) z.textContent = kb(b.chars); }
        if (ev.t === 'status') { b.stage = Math.max(b.stage || 0, stageOf(ev.msg)); setStatus(ev.msg); }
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
        setStatus(navigator.onLine === false ? 'You’re offline. Your game is still being made; waiting for the connection…' : 'Connection lost. Reconnecting…');
        await sleep(Math.min(1000 * tries, 5000));
        if (b.ctl.signal.aborted) break;
        r = null;
        try { r = await apiReq(`/api/generate/${b.job}/events`, { signal: b.ctl.signal }); if (!r.ok) { if ([401, 403, 404].includes(r.status)) { out.status = r.status; out.failed = ((await r.json().catch(() => ({}))).error || 'That generation has finished and its result is no longer kept. Try again.'); break; } r = null; } else tries = 0; }
        catch (e) { if ([401, 403, 404].includes(e.status)) { out.status = e.status; out.failed = e.message; break; } if (e.abort || e.name === 'AbortError') break; }
      }
      if (b.ctl.signal.aborted && !out.done) { out.failed = 'Stopped.'; out.done = null; }
      // still running on the server: keep the job so "Check again" (or reopening the project) picks it up, never a second paid run
      if (!out.done && !out.failed) { out.pending = true; out.failed = 'Lost the connection. Your game is still being made on the server.'; }
      else jobs.set(p.id, null);
      return out;
    }
    // A job that was still running when this page closed: show it as in progress and pick it up.
    async function resumeJob(p, j) {
      st.busy = { status: 'Picking up where you left off', ctl: new AbortController(), chars: 0, stage: 1, job: j.job, t0: j.at };
      drawMsgs(); setView('chat'); $('#crSend', root).disabled = true;
      const out = await follow(p, null, j);
      if (st.project !== p) { st.busy = null; return; }   // switched to another project meanwhile; the job is remembered
      finishGen(p, out, j);
    }
    function finishGen(p, { done, failed, status, failData, pending }, { prompt, error, model }) {
      const t0 = st.busy?.t0;
      st.busy = null; $('#crSend', root).disabled = false;
      if (failed !== 'Stopped.') notifyDone(done ? 'Your game is ready' : 'The generation did not work', done?.summary || failed || '');
      cloud?.setBalance((done || failData)?.balance);
      if (done) {
        p.versions.push({ html: done.html, ...(done.files ? { files: done.files, fileList: listOf(done.files) } : {}), summary: done.summary, prompt: error ? 'Fix: ' + error.slice(0, 60) : prompt, at: Date.now(), model: done.model, credits: done.credits, costUsd: done.costUsd, usage: done.usage, mode: done.mode });
        st.cur = p.versions.length - 1; st.fresh = st.cur; st.fixCheck = -1;
        { const v = st.cur; setTimeout(() => { if (st.project === p && st.cur === v && st.fresh === v && !st.err && !st.busy) host.funnel?.('playable'); }, 12500); }   // funnel: a game the AI made ran 12 s clean
        if (error && model !== 'mock' && !/^Automatic /.test(error)) { const v = st.fixCheck = st.cur; setTimeout(() => { if (st.fixCheck === v && st.cur === v) fixResult(true); }, 12500); }
        if (done.free && error && cloud?.user) cloud.user.freeFixesLeft = Math.max(0, (cloud.user.freeFixesLeft || 1) - 1);
        if (done.overtime && cloud?.user) cloud.user.overtimeLeft = Math.max(0, (cloud.user.overtimeLeft || 1) - 1);
        p.messages.push({ role: 'ai', text: done.summary, v: st.cur, model: done.model, credits: done.credits, free: !!done.free, fixed: !!done.fixed, mode: done.mode, ...(done.changed?.length ? { changed: done.changed.slice(0, 40) } : {}), ...(done.overtime ? { overtime: true, left: cloud?.user?.overtimeLeft ?? 0 } : {}) });
        // the first game the AI made in this project: STAGE CLEAR with the real time and cost, then a rating after a while
        const first = !error && !p.versions.slice(0, -1).some(v => v.model && v.model !== 'recipe' && v.model !== 'tune');
        if (first) { p.messages.push({ role: 'tip' }); st.ready = { secs: t0 ? Math.max(1, Math.round((Date.now() - t0) / 1000)) : 0, credits: done.credits || 0, v: st.cur }; }
        else if (error && st.readyAfterFix) { const r = st.readyAfterFix; st.ready = { ...r, secs: r.secs + (t0 ? Math.max(1, Math.round((Date.now() - t0) / 1000)) : 0), credits: r.credits + (done.credits || 0), v: st.cur }; }
        else dispatchEvent(new CustomEvent('gamie:hud', { detail: { text: 'GAME READY!', icon: 'star', burst: true } }));
        st.readyAfterFix = null;
        if (first && done.mode !== 'big') lookOver(p, st.cur);
        host.track('create/generate', model, true);
        drawMsgs(); drawVersions(); drawFrame(); drawPrice(); drawTune();
      } else {
        if (error) st.fixStreak--;
        st.readyAfterFix = null;
        const msg = status === 402 ? 'Not enough credits for this. Top up to continue.' : status === 401 ? 'Sign in to continue.' : (failed || 'Something went wrong while generating.');
        const capped = failData?.capped;   // the site-wide daily limit (worker/src/spend.ts): retrying today won't help; a trial account can top up
        // Out of credits (before the run, or the change didn't fit what the account has): nothing is lost, the last version stays
        // as it was, and "Top up and continue" sends the same request again once credits are added (like Lovable's pause/resume).
        const short = status === 402 || /Top up and try again\.$/.test(failed || '');
        const mcode = MODEL_CODES.includes(failData?.code);
        if (mcode) markOut(failData);
        p.messages.push({ role: 'error', models: mcode, text: (mcode ? unavailText(failData, true) : msg) + (failData?.refunded ? ' ' + 'Your credits were refunded.' : '') + (short && p.versions.length ? ' ' + 'Your game is unchanged.' : ''), retry: !pending && !capped && !short && failed !== 'Stopped.' && status !== 401, pending: !!pending, resume: short, topup: capped === 'trial', signin: status === 401 });
        if (error && !capped && st.fixStreak >= st.credit.freeFixes) p.messages.push({ role: 'error', text: 'Automatic fixes did not solve it. Describe what you see going wrong, or open an earlier version.' });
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
    function playtest(html, holder, { onWait, quiet } = {}) {
      const phone = /Platform: Phone/.test(st.project?.setup || '') && !/Landscape/.test(st.project?.setup || '');
      const W = phone ? 390 : 960, H = phone ? 844 : 600;
      const k = Math.min((holder.clientWidth || 380) / W, 230 / H);
      holder.innerHTML = ''; holder.style.height = Math.round(H * k) + 'px';
      const f = document.createElement('iframe');
      f.setAttribute('sandbox', 'allow-scripts allow-pointer-lock');
      if (!quiet) f.setAttribute('allow', 'autoplay');   // the silent look after a new game (lookOver) makes no sound
      f.title = 'Game test';
      f.style.cssText = `width:${W}px;height:${H}px;transform:scale(${k});transform-origin:0 0;border:0;display:block;pointer-events:none;margin-left:${Math.max(0, Math.round(((holder.clientWidth || 380) - W * k) / 2))}px`;
      const errors = [], waiters = {};
      const onM = e => { if (e.source !== f.contentWindow || !e.data) return; if (typeof e.data.__pbErr === 'string') errors.push(e.data.__pbErr); if (e.data.__pbProbe && waiters[e.data.__pbProbe]) waiters[e.data.__pbProbe](e.data); };
      addEventListener('message', onM);
      holder.append(f); f.getBoundingClientRect();   // sized before the game loads (see lookOver)
      f.srcdoc = withProbe(withAssets(html, st.project));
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
        try { f.contentWindow.postMessage({ __pbCmd: 'input', quiet: !!quiet }, '*'); } catch {}   // quiet: the hidden frame must not take the keyboard from the game being played
        await sleep(1700);
        const b = await ask({ shot: true });
        const listens = (b?.types || []).some(t => /^(key|pointer|mouse|touch|click)/.test(t));
        const moved = a?.look?.sig && b?.look?.sig ? a.look.sig.reduce((s, v, i) => s + Math.abs(v - b.look.sig[i]), 0) / a.look.sig.length : 0;
        const checks = [
          { id: 'runs', ok: !!b, blocking: true, label: b ? 'Starts and keeps running' : 'The game stopped responding' },
          { id: 'errors', ok: !errors.length && !(b?.errs), blocking: true, label: errors.length || b?.errs ? 'Errors while running' : 'No errors while running', detail: errors[0] },
          { id: 'screen', ok: !blank(b), blocking: true, label: blank(b) ? 'Blank screen after starting' : 'Something is on screen' },
          { id: 'loop', ok: !b || (b.frames - (a?.frames || 0)) > 15 || !b.canvas, blocking: false, label: !b || (b.frames - (a?.frames || 0)) > 15 || !b.canvas ? 'Animation is running' : 'No animation running (fine for turn-based games)' },
          { id: 'input', ok: listens, blocking: false, label: listens ? (moved > 2 ? 'Reacts to keyboard, mouse or touch' : 'Listens to keyboard, mouse or touch') : 'No keyboard, mouse or touch controls found' },
        ];
        const cover = (!blank(b) && b?.shot) || (!blank(a) && a?.shot) || null;
        const pass = checks.every(c => c.ok || !c.blocking);
        return { checks, pass, cover, errors, shots: b?.shot && !blank(b) ? [a?.shot || b.shot, b.shot] : null, clip: pass && b?.canvas && !quiet ? record() : Promise.resolve(null) };
      })();
      return { run, shoot: async () => (await ask({ shot: true }))?.shot || null, stop: () => { removeEventListener('message', onM); f.remove(); } };
    }

    // One look at every new game (walkthrough 2026-12-11: a first version came out almost black and nothing noticed until
    // publish). The same test-play as the publish dialog, silent and out of sight, then the screenshot review
    // (worker /api/review). A blank screen, or a review that says this is not the game yet, goes back to the AI as a fix,
    // only while fixes are free (freeFixOk), once per new game. Errors are left to onGameErr, which sees them in the real frame.
    // A game with no canvas (cards, text adventures drawn with HTML) has no screenshot to send, so it only gets the blank check.
    async function lookOver(p, v) {
      const html = p.versions[v]?.html; if (!html || document.hidden) return;   // a hidden page draws no frames: every game would look blank
      const live = () => st.project === p && st.cur === v && p.versions.length - 1 === v && !st.busy && !st.err && root.isConnected && !document.querySelector('#pbdChecks');
      // start once the studio has finished drawing the new version: a frame that loads while the page is still busy can start
      // with no size, and a game that sizes its canvas once (from innerWidth) then stays empty
      await sleep(600); if (!live() || document.hidden) return;
      let hid = false; const onVis = () => { if (document.hidden) hid = true; }; document.addEventListener('visibilitychange', onVis);
      const hold = document.createElement('div'); hold.className = 's3-peek'; hold.setAttribute('aria-hidden', 'true'); hold.inert = true; document.body.append(hold);   // on the body: inside the studio a view change can leave it with no size while the game loads
      const t = playtest(html, hold, { quiet: true });
      let r = null; try { r = await t.run; } catch {} finally { t.stop(); hold.remove(); document.removeEventListener('visibilitychange', onVis); }
      if (!r || hid || document.hidden || !live()) return;
      let why = '', looked = false;
      const bad = r.checks.find(c => !c.ok && c.blocking);
      if (bad) { if (bad.id !== 'screen') return; looked = true; why = 'Automatic check: the screen stays blank after the game starts. Make sure the game draws its start screen and the playfield, with the player and the main objects clearly visible against the background.'; }
      else if (r.shots && (cloud?.user || curModel()?.id === 'mock')) {
        let j = null;
        try {
          const res = await apiReq('/api/review', { method: 'POST', signal: AbortSignal.timeout?.(25000), body: { model: pick('fix'), idea: (p.plan || '').match(/^Idea: (.*)$/m)?.[1] || p.title || '', plan: p.plan || '', setup: p.setup || '', shots: r.shots, projectId: cloud?.user ? p.id : undefined } });
          j = res.ok ? await res.json().catch(() => null) : null;
        } catch {}
        const rv = j?.review;
        if (rv) { looked = true; if (p.versions[v]) p.versions[v].review = rv; }   // the publish dialog reuses it for this version
        // only a clear miss (score 1–2) is fixed without asking; a 3 ("recognisable, with a gap") is left for the publish dialog to offer
        if (rv && !rv.pass && rv.score <= 2) why = `Automatic screenshot review: the screen doesn't match the request yet. ${rv.fix || ''}${rv.missing?.length ? ` Missing or wrong: ${rv.missing.join('; ')}.` : ''}`.trim();
      }
      host.track('create/look', !looked ? 'skip' : why ? 'fix' : 'ok', true);
      if (!why || !live() || !freeFixOk()) return;
      if (st.ready) { st.readyAfterFix = st.ready; st.ready = null; drawReady(); }
      st.fresh = -1;
      generate('', { error: why, auto: 'look' });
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
    const checkText = f => f.message;

    // A multi-file version downloads as a zip from the account (GET .../versions/:n/zip: its files plus a README with the
    // engine version and licences). Unsaved versions are saved first.
    async function downloadZip() {
      const p = st.project, n = st.cur; if (!p || !cloud) return;
      if (!cloud.user && !(await cloud.signIn('Sign in to download this game’s files.'))) return;
      await sync(p);
      if (!p.cloud || n >= (p.synced || 0)) { host.toast(st.syncErr || 'Could not save the project to your account.'); return; }
      try {
        const r = await cloud.req(`/api/projects/${p.id}/versions/${n}/zip`);
        const name = (r.headers.get('Content-Disposition') || '').match(/filename="([^"]+)"/)?.[1] || `${slug(p.title)}-v${n + 1}.zip`;
        const u = URL.createObjectURL(await r.blob()), l = document.createElement('a'); l.href = u; l.download = name; document.body.append(l); l.click(); l.remove(); setTimeout(() => URL.revokeObjectURL(u), 3000);
        host.track('create/download', 'zip', true);
      } catch (e) { host.toast(e.message); }
    }
    // the download button says what it will give: the game as one HTML file, or a zip of a multi-file version
    function drawDownload() { const b = $('[data-act="download"]', root); if (!b) return; const t = fileCount(ver()) ? 'Download .zip' : 'Download HTML'; b.dataset.tip = t; b.setAttribute('aria-label', t); }

    // ---------- publishing ----------
    async function publishDialog() {
      const p = st.project, v = ver(); if (!p || !v) return;
      if (!cloud) return;
      if (!cloud.user && !(await cloud.signIn('Sign in to publish your game and get a link to share.'))) return;
      await sync(p);
      if (!p.cloud) { host.toast(st.syncErr || 'Could not save the project to your account.'); return; }
      if (p.gameStatus === 'hidden' || cloud.user?.blocked) {
        cloud.dialog(`<h2>${p.gameStatus === 'hidden' ? 'This game was taken down' : 'Publishing is turned off for your account'}</h2>
          <p class="pbd-p">${p.gameStatus === 'hidden'
            ? 'A Gamie moderator hid this game after reports, so it can’t be published again. You can keep working on it here, or start a new game.'
            : 'A Gamie moderator blocked this account from publishing. Your projects are still here.'}</p>`);
        return;
      }
      let test = null, result = null, cover = null;
      const done = cloud.dialog(`
        <h2>${p.gameId ? 'Update your published game' : 'Publish your game'}</h2>
        <p class="pbd-p">${`Publishes version ${st.cur + 1}. Anyone with the link can play it, and it shows up in Play under Made on Gamie. Your chat stays private.`}</p>
        ${(p.assets || []).some(x => x.bad) ? `<p class="pbd-warn">Some assets couldn’t be saved to your account, so the published game won’t have them: <b>${(p.assets || []).filter(x => x.bad).map(x => esc(x.name)).join(', ')}</b></p>` : ''}
        <div class="pbd-grid"><div class="pbd-colA">
        <div class="pbd-test"><div class="pbd-tf" id="pbdTF"></div><div class="pbd-checks-box" id="pbdChecks"><p class="pbd-run">Playing your game like a first-time player…</p></div></div>
        <div class="pbd-fixbar" id="pbdFixbar" hidden><button class="btn btn-sm btn-accent" data-fixit>Ask AI to fix it</button><button class="link" data-retest>Test again</button></div>
        </div><div class="pbd-colB">
        <div class="pbd-cover" id="pbdCover" hidden><img alt="Cover"><div><b>Cover</b><span>Taken from your game. Shown on its card in Play.</span><button class="link" data-retake>Take it again</button></div></div>
        <form class="pbd-form" id="pbdPub">
          <label class="pbd-l" for="pbdT">Title</label>
          <input id="pbdT" maxlength="60" required value="${esc(p.title || '')}">
          <label class="pbd-l" for="pbdD">One line about it (optional)</label>
          <input id="pbdD" maxlength="300" value="${esc(p.description || '')}">
          <button class="btn btn-accent" type="submit" disabled>Testing…</button>
        </form>
        </div></div>
        <div class="pbd-done" id="pbdDone" hidden></div>
        ${p.gameId ? `<button class="link" data-unpub>Unpublish</button>` : ''}
        <p class="pbd-err" id="pbdErr" role="alert"></p>
        <p class="pbd-fine">Only publish games you made and have the right to share. No copies of other games or characters.</p>`,
      (box, close) => {
        const btn = box.querySelector('#pbdPub button');
        const setCover = c => { cover = c; const cv = box.querySelector('#pbdCover'); cv.hidden = !c; if (!c) return; let im = cv.querySelector('img'); if (!im) { im = document.createElement('img'); cv.querySelector('.pbd-clip')?.replaceWith(im); } im.src = c; };
        const runTest = async () => {
          test?.stop();
          btn.disabled = true; btn.textContent = 'Testing…';
          box.querySelector('#pbdFixbar').hidden = true;
          box.querySelector('#pbdChecks').innerHTML = `<p class="pbd-run">Playing your game like a first-time player…</p>`;
          test = playtest(v.html, box.querySelector('#pbdTF'), { onWait: () => { const li = box.querySelector('#pbdChecks .pbd-run'); if (li) li.textContent = 'Loading the 3D engine and models…'; } });
          result = await test.run;
          if (!box.isConnected) return;
          const nBad = result.checks.filter(c => !c.ok).length, nAll = result.checks.length;
          box.querySelector('#pbdChecks').innerHTML = `<details class="pbd-sum ${nBad ? (result.pass ? 'warn' : 'bad') : 'ok'}"${nBad ? ' open' : ''}><summary><span>${nBad ? (result.pass ? '!' : '✕') : '✓'}</span>${nBad ? `${nBad} of ${nAll} automatic checks need a look` : `Passed all ${nAll} automatic checks`}</summary><ul class="pbd-checks">${result.checks.map(c => `<li class="${c.ok ? 'ok' : c.blocking ? 'bad' : 'warn'}"><span>${c.ok ? '✓' : c.blocking ? '✕' : '!'}</span><div>${esc(c.label)}${c.detail ? `<small>${esc(c.detail.slice(0, 160))}</small>` : ''}</div></li>`).join('')}</ul></details>`;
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
          btn.textContent = result.pass ? (p.gameId ? 'Update' : 'Publish') : 'Fix the problems above to publish';
          host.track('create/playtest', result.pass ? 'pass' : 'fail', true);
        };
        // Screenshot review (worker /api/review, HANDOFF B6): after the checks pass, a model that never sees the code looks at
        // the two shots the test took next to the plan and says whether this is the game that was asked for. Free, advisory
        // (never blocks publishing), and quiet when it can't run (no account, daily cap, network).
        let reviewN = 0;
        const screenReview = async shots => {
          const n = ++reviewN, list = box.querySelector('#pbdChecks');
          const row = document.createElement('p'); row.className = 'pbd-review'; row.textContent = 'AI is looking at the screenshots…';
          list.append(row);
          let j = ver()?.review ? { review: ver().review } : null;   // the look after generation already reviewed this version
          if (!j) try {
            const r = await apiReq('/api/review', { method: 'POST', body: { model: pick('fix'), idea: (p.plan || '').match(/^Idea: (.*)$/m)?.[1] || p.title || '', plan: p.plan || '', setup: p.setup || '', shots, projectId: cloud?.user ? p.id : undefined } });
            j = await r.json().catch(() => null);
            if (!r.ok) j = null;
          } catch { j = null; }
          if (n !== reviewN || !box.isConnected) return;
          const v = j?.review;
          if (!v) { row.remove(); return; }
          if (v.pass) { row.className = 'pbd-review ok'; row.innerHTML = `<span>✓</span>The screenshots match the game you asked for`; return; }
          row.className = 'pbd-review warn';
          row.innerHTML = `<span>!</span><span>AI looked at the screenshots and thinks something is missing${v.missing.length ? `: <b>${esc(v.missing.join('; '))}</b>` : ''}<br><button type="button" class="link" data-revfix>Ask AI to add it (free)</button></span>`;
          row.querySelector('[data-revfix]').addEventListener('click', () => {
            close(null);
            generate('', { error: `Automatic screenshot review: the screen doesn't match the request yet.${v.missing.length ? ` Missing or wrong: ${v.missing.join('; ')}.` : ''} ${v.fix}`.trim() });
          });
        };
        // The pre-publish machine check (testReport above): one row under the checks. Problems can go to the AI as a free fix.
        let checkN = 0;
        const machineReview = async () => {
          const n = ++checkN, list = box.querySelector('#pbdChecks'), at = st.cur;
          const row = document.createElement('p'); row.className = 'pbd-review pbd-mcheck'; row.textContent = 'Running the pre-publish check…';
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
          const list2 = fs => { const c = new Map(); for (const f of fs) { const t = checkText(f); c.set(t, (c.get(t) || 0) + 1); } return `<b>${esc([...c].slice(0, 4).map(([t, k]) => (k > 1 ? t + ` (×${k})` : t)).join(' '))}</b>`; };
          host.track('create/check', vd.pass ? 'pass' : 'fail', true);
          if (vd.pass) {
            row.className = 'pbd-review pbd-mcheck ok';
            row.innerHTML = `<span>✓</span><span>Pre-publish check passed${notes.length ? `<br><small>${`${notes.length} note${notes.length > 1 ? 's' : ''}: `}${list2(notes)}</small>` : ''}</span>`;
            return;
          }
          row.className = 'pbd-review pbd-mcheck warn';
          row.innerHTML = `<span>!</span><span>${`The pre-publish check found ${probs.length} problem${probs.length > 1 ? 's' : ''}`}: ${list2(probs)}<br><button type="button" class="link" data-chkfix>Ask AI to fix it</button></span>`;
          row.querySelector('[data-chkfix]').addEventListener('click', () => {
            close(null);
            generate('', { error: `Pre-publish check: ${probs.map(f => f.message + (f.detail ? ` (${f.detail})` : '')).join(' ')}`.slice(0, 1500) });
          });
        };
        runTest();
        box.querySelector('[data-retest]').addEventListener('click', runTest);
        box.querySelector('[data-retake]').addEventListener('click', async () => { const c = await test?.shoot(); if (c) setCover(c); else host.toast('Could not take a picture of the game'); });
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
          d.innerHTML = `<b>Live</b><div class="cmd"><code>${esc(link)}</code><button class="copy" data-cp>${host.canShare?.() ? 'Share' : 'Copy'}</button></div><div class="pbd-acts"><a class="btn" href="#/m/${esc(gid)}">Open the game page</a><a class="btn" href="${esc(url)}" target="_blank" rel="noopener">Play full screen</a></div>`;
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
          try { await cloud.req(`/api/projects/${p.id}/unpublish`, { method: 'POST' }); p.gameId = null; save(); drawPub(); host.toast('Unpublished'); close(true); }
          catch (x) { box.querySelector('#pbdErr').textContent = x.message; }
        });
      });
      done.then(() => test?.stop());
    }

    // the public name on published games and leaderboards, and the credit history: both dialogs live in cloud.js (stage 4)
    function nameDialog() { cloud?.name().then(ok => { if (ok) drawAcct(); }); }
    function ledgerDialog() { cloud?.ledger(); }

    // ---------- reference images: one per request, shrunk in the browser; the model sees it with that request only ----------
    const refHTML = (r, slot) => r ? `<span class="cr-ref"><img src="${r.thumb}" alt="Reference image"><button type="button" class="cr-ref-x" data-ref-x="${slot}" aria-label="Remove the reference image">${icon('x')}</button></span>` : '';
    const drawAtt = () => { const a = $('#crAtt', root); if (!a) return; a.hidden = !st.attach; a.innerHTML = st.attach ? refHTML(st.attach, 'chat') + `<span class="cr-ref-hint">Sent with your next message</span>` : ''; drawPrice(); };
    async function shrinkImage(file) {
      if (!file || !/^image\//.test(file.type)) throw new Error('Pick an image file (PNG, JPEG, WebP or GIF).');
      if (file.size > 25e6) throw new Error('That image is too big. Pick one under 25 MB.');
      const url = URL.createObjectURL(file);
      try {
        const img = await new Promise((ok, bad) => { const i = new Image(); i.onload = () => ok(i); i.onerror = () => bad(new Error('Could not read that image. Try a PNG or JPEG.')); i.src = url; });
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
    const loadImg = src => new Promise((ok, bad) => { const i = new Image(); i.onload = () => ok(i); i.onerror = () => bad(new Error('Could not read that image.')); i.src = src; });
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
      if (!img && !snd) throw new Error('Upload an image (PNG, JPEG, WebP, GIF) or a sound (MP3, OGG, WAV, M4A).');
      if (snd) {
        if (file.size > A_MAX) throw new Error('Sounds can be at most 1 MB. Try a shorter clip or an MP3.');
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
        if (aBytes({ data }) > A_MAX) throw new Error('That image is too detailed to fit in 1 MB. Try a smaller one.');
      }
      return { name: nameFor(file, p), kind: 'image', mime: data.slice(5, data.indexOf(';')), size: aBytes({ data }), w, h, data };
    }
    async function addAssets(files) {
      const p = st.project || (st.project = newProject());
      p.assets ||= [];
      for (const f of [...files]) {
        if (p.assets.length >= A_COUNT) { host.toast(`A project can have at most ${A_COUNT} assets.`); break; }
        let a; try { a = await makeAsset(f, p); } catch (e) { host.toast(`${f.name}: ${e.message}`); continue; }
        if (p.assets.reduce((t, x) => t + aBytes(x), 0) + a.size > A_TOTAL) { host.toast('This project\'s assets would go over 4 MB. Delete some first.'); break; }
        p.assets.push(a);
      }
      drawAssets(); assetsChanged();
    }
    const assetsChanged = () => { drawFrame(); save(); drawAssetBtn(); root.querySelectorAll('.cr-acount').forEach(el => { el.textContent = assetLabel(); }); };
    const drawAssetBtn = () => { const b = $('[data-act="assets"]', root); if (b) b.dataset.count = st.project?.assets?.length || ''; };
    // A made picture's line in the plan text ("- name: ...", added by makeArt) follows the asset: gone when it is deleted,
    // renamed when it is renamed, so a build is never told about a picture that isn't there.
    function artLine(p, name, to) {
      if (!p?.plan || !p.plan.includes(`\n- ${name}: `)) return;
      p.plan = p.plan.split('\n').map(l => (l.startsWith(`- ${name}: `) ? (to ? `- ${to}: ${l.slice(name.length + 4)}` : null) : l)).filter(l => l !== null).join('\n');
    }
    function removeAsset(name) {
      const p = st.project; if (!p) return;
      const a = p.assets.find(x => x.name === name); if (!a) return;
      p.assets = p.assets.filter(x => x !== a);
      if (a.up) (p.assetsGone ||= []).push(name);
      artLine(p, name, null);
      drawAssets(); assetsChanged();
    }
    function renameAsset(old, to) {
      const p = st.project, a = p?.assets.find(x => x.name === old); if (!a || old === to) return;
      if (!A_NAME.test(to)) { host.toast('Names use a–z, 0–9 and _, start with a letter and are at most 24 characters.'); drawAssets(); return; }
      if (p.assets.some(x => x.name === to)) { host.toast('Another asset already has that name.'); drawAssets(); return; }
      if (a.up) (p.assetsGone ||= []).push(old);
      artLine(p, old, to);
      a.name = to; a.up = false; delete a.bad;
      drawAssets(); assetsChanged();
    }
    function drawAssets() {
      if (aBox.hidden) return;
      const list = st.project?.assets || [], used = list.reduce((t, a) => t + aBytes(a), 0);
      aBox.innerHTML = `<div class="cr-asheet" role="dialog" aria-modal="true" aria-labelledby="crAssetsH">
        <div class="cr-ahead"><div><h2 id="crAssetsH">Assets</h2><p>Your own images and sounds for this game. The AI uses them by name: write @name in a message to ask for one.</p></div><button class="cr-tb" data-a-close aria-label="Close">${icon('x')}</button></div>
        <button class="cr-adrop" data-a-upload>${icon('upload')}<b>Upload images or sounds</b><span>PNG, JPEG, WebP, GIF, MP3, OGG, WAV, M4A · up to 1 MB each · or drop files here</span></button>
        <div class="cr-ameter"><span>${`${list.length} of ${A_COUNT} assets`}</span><span>${kbs(used)} / 4 MB</span><i style="--p:${Math.min(100, used / A_TOTAL * 100).toFixed(1)}%"></i></div>
        ${list.length ? `<div class="cr-agrid">${list.map(a => `<div class="cr-acard${a.bad ? ' bad' : ''}">
          ${a.kind === 'image' ? `<div class="cr-aprev"><img src="${esc(a.data)}" alt=""></div>` : `<button class="cr-aprev snd" data-a-play="${esc(a.name)}" aria-label="Play ${esc(a.name)}">${icon('play')}</button>`}
          <input class="cr-aname" value="${esc(a.name)}" data-a-name="${esc(a.name)}" aria-label="Asset name" maxlength="24" spellcheck="false" autocomplete="off">
          <span class="cr-ameta">${a.kind === 'image' ? `${a.w && a.h ? `${a.w}×${a.h} · ` : ''}${kbs(aBytes(a))}` : `${a.dur ? `${a.dur} s · ` : ''}${kbs(aBytes(a))}`}${a.bad ? ` · <em>not saved to your account</em>` : ''}</span>
          <div class="cr-aacts"><button class="link" data-a-use="${esc(a.name)}">Use in chat</button><button class="cr-ax" data-a-del="${esc(a.name)}" aria-label="Delete ${esc(a.name)}">${icon('x')}</button></div>
        </div>`).join('')}</div>` : `<p class="cr-aempty">No assets yet. Upload a character, a background, a coin or a jump sound, then ask the AI to use it.</p>`}
        <p class="cr-anote">Only upload images and sounds you made or have the right to use. They are included when you download or publish the game. Renaming an asset doesn’t change game code that already uses the old name.</p>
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
      const pl = e.target.closest('[data-a-play]'); if (pl) { const a = st.project?.assets.find(x => x.name === pl.dataset.aPlay); if (a) { aAudio?.pause(); aAudio = new Audio(a.data); aAudio.play().catch(() => host.toast('This browser can\'t play that sound.')); } return; }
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
    const spotNote = (s, shot) => `(I pointed at a spot about ${s.x}% from the left and ${s.y}% from the top of the game screen${shot ? '; it is circled in yellow in the attached screenshot' : ''}.)`;
    const setPoint = on => { st.point = !!on && !!ver(); $('#crPoint', root).hidden = !st.point; $('#crPointBtn', root).setAttribute('aria-pressed', st.point); };
    const drawSpot = () => {
      const s = st.spot, chip = $('#crSpot', root), pin = $('#crPin', root);
      chip.hidden = pin.hidden = !s;
      input.placeholder = s ? 'What should change there?' : 'Make it harder, add a boss…';
      if (!s) { chip.innerHTML = ''; return; }
      chip.innerHTML = `<i aria-hidden="true"></i>Spot<button type="button" data-act="spot-x" aria-label="Remove the spot">${icon('x')}</button>`;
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
      if (ultra() && big.kind === 'agent' && dockUltra()) {   // Ultra: the agent takes the change
        if (big.busy || big.asking || big.sending || changeLock()) return;
        if (bigSaved()) { host.toast('An Ultra build is still running. Here it is.'); big.show = true; big.sig = ''; drawMsgs(); bigPoll(); return; }   // one at a time
        if (big.est?.unavail) { host.toast(big.est.unavail); return; }
        if (st.attach || st.spot) { host.toast('Pictures and pointed spots work with Standard. Remove them, or switch to Standard.'); return; }
        const p = st.project;
        if (st.cur !== p.versions.length - 1) { host.toast(`Ultra changes the newest version. Open v${p.versions.length} first, or use Standard.`); return; }
        big.sending = true;
        try {
          await save(); await st.sync;   // the agent starts from the newest version on the account
          if (st.project !== p) return;
          if ((p.synced || 0) < p.versions.length || p.versions.some(v => v.dirty)) { host.toast('Still saving this game to your account. Try again in a moment.'); return; }
          await bigStart({ text: t, project: p.id, title: p.title || shortTitle(t) });
        } finally { big.sending = false; }
        return;
      }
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
    const traits = m => m.traits || m.note || '';
    const mName = m => (m.id === 'mock' ? 'Demo' : m.id === 'auto' ? 'Auto' : m.name || m.label);
    const drawModel = () => {
      const b = $('#crModel', root); if (!b) return;
      const m = curModel();
      b.querySelector('.s3-mname').textContent = m ? mName(m) : 'Offline';
      b.disabled = !st.models.length;
    };
    const drawMenu = () => {
      const box = $('#crMMenu', root);
      const rows = st.models.map(m => {
        const on = m.id === st.model, off = m.available === false;
        const price = m.newGame ? `<b>${m.newGame}</b><small>credits</small>` : m.id === 'mock' ? `<b class="free">Free</b>` : '';
        return `<button type="button" class="s3-mrow${on ? ' on' : ''}" role="option" aria-selected="${on}" ${off ? 'aria-disabled="true"' : ''} data-model="${esc(m.id)}">${mark(m)}
          <span class="s3-mt"><span class="s3-mn"><b>${esc(mName(m))}</b>${m.default ? `<em>Recommended</em>` : ''}</span>
          <span class="s3-md"><span>${esc(m.maker || '')}</span>${m.maker ? ' · ' : ''}<span>${esc(traits(m))}</span></span></span>
          <span class="s3-mp">${off ? `<span class="s3-moff">Unavailable</span>` : price}</span>${on ? icon('check') : ''}</button>`;
      }).join('');
      box.innerHTML = `<div class="s3-mh"><b>AI model</b><span>Price of a new game. Changes cost what they use.</span></div>
        <div class="s3-mlist" role="listbox" aria-label="AI model">${rows}</div>
        ${st.fixModel ? `<p class="s3-mf">${`Free fixes and screenshot checks use <span>${esc(st.fixModel.name)}</span>.`}</p>` : ''}`;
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
      drawMenu(); 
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
      closeMenu(true); drawModel(); drawPrice(); drawDockMode(); if (!ver()) drawMsgs();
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
      if (e.target.id === 'crIdea' && e.key === 'Enter' && !e.shiftKey && !e.isComposing) { e.preventDefault(); goStart(); return; }
      const row = e.target.closest?.('[data-row]'); if (row && (e.key === 'Enter' || e.key === ' ') && e.target === row) { e.preventDefault(); row.click(); return; }
      if (e.key === 'Escape') { if (st.point) setPoint(false); else if (st.hist || st.tune) { st.hist = st.tune = false; drawDrawers(); } closeAdd(); }
    });
    // A Gamie template becomes version 1 of a new project (0 credits): from the start screen's cards or the templates page
    async function fromRecipe(id) {
      const r = (host.recipes || []).find(x => x.id === id); if (!r) return false;
      try { const html = await (await fetch(r.src)).text(); st.project = newProject(); st.project.title = r.title; st.project.versions.push({ html, summary: `Started from the Gamie template ${r.title}.`, prompt: `Template: ${r.title}`, at: Date.now(), model: 'recipe', credits: 0 }); st.project.messages.push({ role: 'ai', text: `Started from the Gamie template ${r.title}`, v: 0 }); st.cur = 0; st.ready = null; drawAll(); save(); return true; } catch { host.toast('Could not load that template'); return false; }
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
      if (gn) { const g = host.genres.find(x => x.id === gn.dataset.genre), box = $('#crIdea', root); if (g && box) { st.wiz.genre = g.id; st.wiz.orientation = g.orient || st.wiz.orientation; box.value = g.prompt[0]; drawView(); host.track('create/genre', g.id, true); } return; }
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
      // big mode (R2): start, the two approvals (with the design card's picks), stop, and the ending's buttons
      const dr = e.target.closest('[data-draft]'); if (dr) { draftOpen(dr.dataset.draft); return; }
      const bg = e.target.closest('[data-big]')?.dataset.big;
      if (bg) {
        if (bg === 'start') bigStart();
        else if (bg === 'show') { if (st.busy) { host.toast('Wait for the current generation to finish, or stop it first.'); return; } big.show = true; big.sig = ''; drawMsgs(); bigPoll(); }
        else if (bg === 'design' || bg === 'manifest') bigApprove(bg);
        else if (bg === 'stop') bigStop();
        else if (bg === 'open') bigOpen();
        else if (bg === 'new' || bg === 'again') bigLeave(bg === 'again');
        else if (bg === 'back') bigBack();
        else if (bg === 'keep') bigKeep();
        return;
      }
      const bm = e.target.closest('[data-bmode]'); if (bm) { big.mode = bm.dataset.bmode === 'ultra' ? 'ultra' : 'standard'; big.err = ''; drawBigEntry(); return; }
      const bs = e.target.closest('[data-bstyle]'); if (bs) { big.style = +bs.dataset.bstyle; drawBig(true); return; }
      const bp = e.target.closest('[data-pick^="bq"]'); if (bp) { const [k, v] = bp.dataset.pick.split(':'); big.ans[+k.slice(2)] = +v; drawBig(true); return; }
      // the card: open a row to see the other choices, pick one, pick a look, build
      const mo = e.target.closest('[data-more]'); if (mo) { const on = st.wiz.more = !st.wiz.more; mo.parentElement.classList.toggle('open', on); mo.setAttribute('aria-expanded', on); return; }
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
      if (e.target.closest('[data-wiz-start]')) { goStart(); return; }
      if (e.target.closest('[data-wiz-edit]')) { st.wiz.step = 'idea'; st.wiz.err = ''; drawMsgs(); return; }
      if (e.target.closest('[data-wiz-build]')) { buildFromWizard(); return; }
      const rc = e.target.closest('[data-recipe]'); if (rc) { if (st.busy) { host.toast('Wait for the current generation to finish, or stop it first.'); return; } await fromRecipe(rc.dataset.recipe); return; }
      const g = e.target.closest('[data-goto]'); if (g) { st.cur = +g.dataset.goto; st.fixStreak = 0; st.fresh = -1; st.fixCheck = -1; st.ready = null; ensureHtml().then(() => { drawMsgs(); drawVersions(); drawFrame(); drawPrice(); drawTune(); }); return; }
      const op = e.target.closest('[data-open]'); if (op) {
        if (st.busy) { host.toast('Wait for the current generation to finish, or stop it first.'); return; }   // the running generation belongs to this project; switching would lose its result
        const item = st.list.find(x => x.id === op.dataset.open);
        big.show = false;
        $('#crProjects', root).hidden = true; $('#crProjBtn', root).setAttribute('aria-expanded', 'false');
        st.ready = null; st.spot = null; drawSpot();
        if (item?.remote) { try { await openCloud(item.id); } catch (x) { host.toast(x.message); } }
        else { const p = (await DB.all()).find(x => x.id === op.dataset.open); if (p) open(p); }
        return;
      }
      const dl = e.target.closest('[data-del]'); if (dl) {
        if (st.busy) { host.toast('Wait for the current generation to finish, or stop it first.'); return; }
        if (dl.dataset.confirm !== '1') { dl.dataset.confirm = '1'; dl.textContent = 'Delete?'; return; }
        const item = st.list.find(x => x.id === dl.dataset.del);
        if (item?.remote) { try { await cloud.req(`/api/projects/${item.id}`, { method: 'DELETE' }); } catch (x) { host.toast(x.message); return; } }
        await DB.del(dl.dataset.del);
        if (st.project?.id === dl.dataset.del) { st.project = null; st.cur = -1; st.wiz = newWiz(); st.ready = null; drawAll(); }
        drawProjects(); return;
      }
      if (!e.target.closest('.cr-projects') && !e.target.closest('#crProjBtn')) { $('#crProjects', root).hidden = true; $('#crProjBtn', root).setAttribute('aria-expanded', 'false'); }
      if (e.target.closest('#crProjBtn')) { const box = $('#crProjects', root), on = box.hidden; box.hidden = !on; e.target.closest('#crProjBtn').setAttribute('aria-expanded', on); if (on) drawProjects(); return; }
      const a = e.target.closest('[data-act]')?.dataset.act; if (!a) return;
      if (a === 'new') { if (st.busy) return; big.show = false; dropShots(); if (big.seen) { clearTimeout(big.t); bigSave(null); big.view = null; big.seen = false; } $('#crProjects', root).hidden = true; st.project = null; st.cur = -1; st.wiz = newWiz(); st.attach = null; st.ready = null; st.spot = null; st.hist = st.tune = false; setPoint(false); drawAtt(); drawSpot(); drawAll(); }
      if (a === 'resume') { const p = st.project, j = p && jobs.get(p.id); if (j && !st.busy) { p.messages = p.messages.filter(m => !m.pending); resumeJob(p, j); } else host.toast('That generation is no longer running. Try again.'); return; }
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
      if (a === 'code') { const c = $('#crCode', root), on = c.hidden; c.hidden = !on; frameBox.hidden = on; if (on) { const ld = $('#crLoad', root); if (ld) ld.hidden = true; } e.target.closest('button').setAttribute('aria-pressed', on); }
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
      if (f && e.source === f.contentWindow && e.data && e.data.__pbGame === 'config') {
        const l = liveClean(e.data.schema, e.data.values), sig = JSON.stringify(l?.schema || null);
        const fixed = (ver() && !fileCount(ver())) ? parseConfig(ver().html).length : 0;   // a CONFIG block: that panel is in use
        if (sig !== st.liveSig) { st.liveSig = sig; st.live = l; if (!fixed) drawTune(); }
        else if (l && !fixed) {
          const busy = st.liveAt && Date.now() - st.liveAt.t < 800 ? st.liveAt.k : null;   // just moved: the game's echo may be a step behind
          for (const [k, x] of Object.entries(l.values)) if (k !== busy) st.live.values[k] = x;
          $$('[data-live]', root).forEach(el => { const k = el.dataset.live; if (k !== busy && document.activeElement !== el && k in l.values) { el.value = l.values[k]; el.nextElementSibling.textContent = el.value; } });
        }
      }
      if (f && e.source === f.contentWindow && e.data && (e.data.__pbGame === 'first' || typeof e.data.__pbErr === 'string')) { const ld = $('#crLoad', root); if (ld) ld.hidden = true; clearTimeout(st.loadT); }
      if (f && e.source === f.contentWindow && e.data && typeof e.data.__pbErr === 'string' && !st.err) onGameErr(e.data.__pbErr);
      // the game saves progress through the Gamie SDK: in the studio, saves last until the page is reloaded
      if (f && e.source === f.contentWindow && e.data && e.data.__pbGame === 'save' && typeof e.data.data === 'string') st.save = e.data.data;
      if (f && e.source === f.contentWindow && e.data && e.data.__pbGame === 'load' && typeof e.data.id === 'string') { try { f.contentWindow.postMessage({ __pbReply: e.data.id, data: st.save ?? null }, '*'); } catch {} }
      // the game reported a score through the Gamie SDK: once published, it goes on the game's leaderboard
      // (play SDK v2: the game's own leaderboard card asks too; the preview answers "opens once published")
      if (f && e.source === f.contentWindow && e.data && ['gameOver', 'score', 'scores', 'signIn'].includes(e.data.__pbGame) && typeof e.data.id === 'string') { try { f.contentWindow.postMessage({ __pbReply: e.data.id, data: e.data.__pbGame === 'signIn' ? null : { preview: true } }, '*'); } catch {} }
      if (f && e.source === f.contentWindow && e.data && (e.data.__pbGame === 'gameOver' || e.data.__pbGame === 'score') && typeof e.data.score === 'number' && Date.now() - (st.scoreAt || 0) > 4000) {
        st.scoreAt = Date.now();
        host.toast(`Leaderboard works: the game reported a score of ${e.data.score}. Once published, scores go on its leaderboard.`);
      }
      // achievements and share (game.platform, engine v1.2): the studio says they work; the game page answers them for real
      if (f && e.source === f.contentWindow && e.data?.__pbGame === 'achievement' && /^[a-z0-9][a-z0-9-]{0,39}$/.test(e.data.id || '')) host.toast(`Achievement unlocked: ${e.data.id.replace(/-/g, ' ')}. Once published, players see this too.`);
      if (f && e.source === f.contentWindow && e.data?.__pbGame === 'share' && Date.now() - (st.shareAt || 0) > 4000) { st.shareAt = Date.now(); host.toast('Sharing works: once published, this opens the share sheet with the game’s link.'); }
    };
    addEventListener('message', onMsg);

    // ---------- start: models and account from the server, then a project ----------
    (async () => {
      drawAcct();
      let h = null;
      try { h = cloud ? await cloud.ready : await (await fetch(`${host.api}/api/health`)).json(); } catch {}
      st.models = h?.models || []; st.real = !!h?.real; st.fixModel = h?.fixModel || null; st.art = h?.art === true; if (h?.credit) st.credit = { ...st.credit, ...h.credit };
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
        if (want && !usable(want)) host.toast(`${want.name} is unavailable right now, so the menu is on ${modelName(st.model)}. You can change it.`);
      }
      drawModel();
      drawAcct();
      // a game started from a prompt box (home, #/create): straight to planning when it is free, so the next screen is the card
      let seed = null; try { seed = JSON.parse(sessionStorage.getItem('pb-create-seed') || 'null'); sessionStorage.removeItem('pb-create-seed'); } catch {}
      // "Start with this template" on the templates page (#/game/<id>)
      if (seed?.recipe && await fromRecipe(String(seed.recipe))) {  return; }
      if (seed?.idea && st.models.length) {
        st.project = null; st.cur = -1;
        st.wiz = { ...newWiz(), platform: seed.platform || 'both', orientation: seed.platform === 'computer' ? '' : (seed.orientation || 'landscape'), mode: seed.mode || 'arcade', genre: GENRE_CREW[seed.genre] ? seed.genre : '', idea: String(seed.idea).slice(0, 4000), step: 'idea', ...(seed.ref?.data && seed.ref?.thumb ? { ref: { data: String(seed.ref.data), thumb: String(seed.ref.thumb) } } : {}) };
        drawAll(); 
        if (seed.ultra && cloud?.user) {   // Ultra picked on the home box (app.js): the same start as this box's Ultra, price first
          if (seed.ref) host.toast('Ultra starts from your words: the reference picture is used with Standard.');
          big.mode = 'ultra'; await bigEstimate();
          if (ultra()) { drawBigEntry(); bigStart(); } else drawBigEntry();   // closed or unavailable now: the start box says why
          return;
        }
        if (!estimate('plan')) startPlanning();
        return;
      }
      // a big-mode build started in this browser (still running, waiting for the person, or ended unseen) comes back first
      if (!host.open && cloud?.user && bigSaved()) { big.show = true; drawMsgs(); await bigPoll(); if (big.show) return; }
      else if (cloud?.user && bigSaved()) bigPoll();   // in the background: the start screen's entry says whether it has ended
      if (host.open && cloud?.user) { try { await openCloud(host.open);  return; } catch (e) { host.toast(e.message); } }
      let first = null;
      if (cloud?.user) { try { const r = (await cloud.getJSON('/api/projects')).projects; if (r[0]) first = await openCloud(r[0].id).catch(() => null); } catch {} }
      if (!first) { const list = (await DB.all()).filter(p => !cloud?.user || !p.cloud).sort((a, b) => b.updated - a.updated); const want = host.open && list.find(p => p.id === host.open); if (want || list[0]) open(want || list[0]); else drawAll(); }
    })();
  }

  window.PB_CREATE = { mount, _test: { withProbe, DB } };
})();
