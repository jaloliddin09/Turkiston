// ════════════════════════════════════════════════════════
// PWA — Manifest, Service Worker, Logo boshqaruv
// ════════════════════════════════════════════════════════

const DEFAULT_LOGO = './icon.png';

// Joriy logoni olish (creator o'zgartirgan bo'lsa localStorage dan)
function getAppLogo() {
  return localStorage.getItem('ff_app_logo') || DEFAULT_LOGO;
}

// Logoni o'rnatish — barcha joylarda yangilash
function applyLogo(src) {
  const els = ['loader-logo-img','login-logo-img','hdr-logo-img'];
  els.forEach(id => { const el = document.getElementById(id); if(el) el.src = src; });
  // Apple touch icon ham yangilash
  const ati = document.getElementById('apple-touch-icon');
  if(ati) ati.href = src;
  // Manifest yangilash
  injectManifest(src);
}

// Saqlash
function setAppLogo(src) {
  localStorage.setItem('ff_app_logo', src);
  applyLogo(src);
}

// PWA Manifest injection
function injectManifest(iconSrc) {
  const manifest = {
    name: localStorage.getItem('ff_brand_name') || 'FastFood CRM',
    short_name: 'FastFood',
    description: 'Savdo va hisob-kitob tizimi',
    start_url: './',
    display: 'standalone',
    background_color: '#0f0f0f',
    theme_color: '#0f0f0f',
    orientation: 'portrait',
    icons: [
      { src: iconSrc, sizes: '192x192', type: 'image/png', purpose: 'any maskable' },
      { src: iconSrc, sizes: '512x512', type: 'image/png', purpose: 'any maskable' }
    ]
  };
  const blob = new Blob([JSON.stringify(manifest)], {type:'application/json'});
  const url = URL.createObjectURL(blob);
  const el = document.getElementById('pwa-manifest');
  if(el) el.href = url;
}

// ── SERVICE WORKER (offline + update detection) ──────────
let _swRegistration = null;
let _swWaiting = null;

if ('serviceWorker' in navigator) {
  // Cache versiyasi APP_VERSION ga bog'liq — yangi deploy = yangi cache
  const getCacheVersion = () => {
    const v = localStorage.getItem('ff_app_version') || '1.0.5';
    return 'ff-crm-v' + v.replace(/\./g,'_');
  };
  const swCode = `
let CACHE_NAME = 'ff-crm-v1_0_5';
const ASSETS = ['./', './style.css', './js/config.js', './js/firebase.js',
  './js/savdo.js', './js/hisob.js', './js/app.js', './js/pwa.js'];
self.addEventListener('message', e => {
  if (e.data && e.data.type === 'SET_CACHE_VERSION') {
    CACHE_NAME = e.data.version;
  }
  if (e.data && e.data.type === 'SKIP_WAITING') {
    self.skipWaiting();
  }
});
self.addEventListener('install', e => {
  e.waitUntil(caches.open(CACHE_NAME).then(c => c.addAll(ASSETS)));
});
self.addEventListener('activate', e => {
  e.waitUntil(caches.keys().then(ks =>
    Promise.all(ks.filter(k => k !== CACHE_NAME).map(k => caches.delete(k)))
  ).then(() => clients.claim()));
});
self.addEventListener('fetch', e => {
  if (e.request.url.includes('firebaseio') || e.request.url.includes('googleapis') ||
      e.request.url.includes('firebaseapp')) return;
  e.respondWith(caches.match(e.request).then(r => r || fetch(e.request).then(res => {
    if (res && res.status === 200 && res.type === 'basic') {
      const clone = res.clone();
      caches.open(CACHE_NAME).then(c => c.put(e.request, clone));
    }
    return res;
  }).catch(() => caches.match('./'))));
});`;

  const blob = new Blob([swCode], {type: 'application/javascript'});
  const swUrl = URL.createObjectURL(blob);

  navigator.serviceWorker.register(swUrl).then(reg => {
    _swRegistration = reg;
    // Versiya xabarini SW ga yuborish
    if (reg.active) reg.active.postMessage({ type:'SET_CACHE_VERSION', version: getCacheVersion() });

    // Update topilganda — banner chiqarish
    reg.addEventListener('updatefound', () => {
      const newWorker = reg.installing;
      newWorker.addEventListener('statechange', () => {
        if (newWorker.state === 'installed' && navigator.serviceWorker.controller) {
          _swWaiting = newWorker;
          showUpdateBanner();
        }
      });
    });

    // Sahifa yuklanganda ham tekshirish
    if (reg.waiting) { _swWaiting = reg.waiting; showUpdateBanner(); }
  }).catch(() => {});

  // SW yangilangandan so'ng sahifani avtomatik reload
  let _refreshing = false;
  navigator.serviceWorker.addEventListener('controllerchange', () => {
    if (!_refreshing) { _refreshing = true; window.location.reload(); }
  });
}

// Yangilash banneri
function showUpdateBanner() {
  let banner = document.getElementById('sw-update-banner');
  if (banner) return;
  banner = document.createElement('div');
  banner.id = 'sw-update-banner';
  banner.style.cssText = 'position:fixed;top:0;left:0;right:0;z-index:10000;background:linear-gradient(135deg,#FF6B2B,#FFAA00);padding:12px 16px;display:flex;align-items:center;justify-content:space-between;gap:10px;box-shadow:0 4px 20px rgba(255,107,43,.5)';
  banner.innerHTML = `
    <div style="display:flex;align-items:center;gap:8px">
      <span style="font-size:1.2rem">🔄</span>
      <div>
        <div style="font-size:.88rem;font-weight:800;color:#000">Yangi versiya tayyor!</div>
        <div style="font-size:.72rem;color:rgba(0,0,0,.7)">Yangilash uchun bosing</div>
      </div>
    </div>
    <button onclick="applyUpdate()" style="background:#000;color:#fff;border-radius:10px;padding:8px 16px;font-size:.82rem;font-weight:800;white-space:nowrap">Yangilash ▶</button>
  `;
  document.body.prepend(banner);
}

function applyUpdate() {
  if (_swWaiting) { _swWaiting.postMessage({ type: 'SKIP_WAITING' }); }
  document.getElementById('sw-update-banner')?.remove();
}

// ── PWA INSTALL PROMPT ──────────────────────────────────
let _installPrompt = null;
let _installBannerShown = false;

window.addEventListener('beforeinstallprompt', e => {
  e.preventDefault();
  _installPrompt = e;
  // Faqat bir marta ko'rsatish (dismiss qilingan bo'lsa yana ko'rsatmaslik)
  if (localStorage.getItem('ff_install_dismissed')) return;
  // 3 soniyadan keyin chiqarish — loading bo'lmasin
  setTimeout(() => showInstallBanner(), 3000);
});

function showInstallBanner() {
  if (_installBannerShown) return;
  _installBannerShown = true;
  let banner = document.getElementById('pwa-install-banner');
  if (!banner) {
    banner = document.createElement('div');
    banner.id = 'pwa-install-banner';
    banner.style.cssText = 'position:fixed;bottom:0;left:0;right:0;z-index:10000;background:rgba(21,21,30,.98);border-top:1.5px solid rgba(255,107,43,.4);backdrop-filter:blur(20px);padding:16px 20px;display:none;align-items:center;justify-content:space-between;gap:12px;box-shadow:0 -8px 32px rgba(0,0,0,.5)';
    document.body.appendChild(banner);
  }
  const logo = getAppLogo();
  banner.innerHTML = `
    <div style="display:flex;align-items:center;gap:12px">
      <img src="${logo}" style="width:48px;height:48px;border-radius:12px;border:1.5px solid rgba(255,107,43,.3)">
      <div>
        <div style="font-size:.9rem;font-weight:800;color:var(--text)">📲 Ilovani o'rnatish</div>
        <div style="font-size:.72rem;color:var(--text2)">Tezroq kirish uchun ekranga qo'shing</div>
      </div>
    </div>
    <div style="display:flex;gap:6px;flex-shrink:0">
      <button onclick="dismissInstall()" style="background:var(--bg3);border:1px solid var(--border2);border-radius:10px;padding:9px 12px;color:var(--text2);font-size:.8rem">✕</button>
      <button onclick="installPWA()" style="background:linear-gradient(135deg,var(--orange),var(--amber));border-radius:10px;padding:9px 18px;color:#000;font-weight:800;font-size:.85rem;white-space:nowrap">O'rnatish</button>
    </div>`;
  banner.style.display = 'flex';
  // Pastki nav bilan ustma-ust chiqmaslik uchun
  const nav = document.getElementById('bottom-nav');
  if (nav) nav.style.paddingBottom = '80px';
}

function installPWA() {
  if (!_installPrompt) return;
  _installPrompt.prompt();
  _installPrompt.userChoice.then(result => {
    _installPrompt = null;
    document.getElementById('pwa-install-banner')?.remove();
    const nav = document.getElementById('bottom-nav');
    if (nav) nav.style.paddingBottom = '';
    if (result.outcome === 'accepted') { localStorage.setItem('ff_install_dismissed','1'); toast('✅ Ilova o\'rnatildi!'); }
  });
}

function dismissInstall() {
  localStorage.setItem('ff_install_dismissed', '1');
  const banner = document.getElementById('pwa-install-banner');
  if (banner) banner.style.display = 'none';
  const nav = document.getElementById('bottom-nav');
  if (nav) nav.style.paddingBottom = '';
}

window.addEventListener('appinstalled', () => {
  document.getElementById('pwa-install-banner')?.remove();
  const nav = document.getElementById('bottom-nav');
  if (nav) nav.style.paddingBottom = '';
  _installPrompt = null;
  localStorage.setItem('ff_install_dismissed','1');
  toast('✅ Ilova muvaffaqiyatli o\'rnatildi!');
});

// Logo o'zgartirish modali (Creator uchun)
function openLogoChanger() {
  const existing = document.getElementById('logo-changer-modal');
  if (existing) existing.remove();
  const modal = document.createElement('div');
  modal.id = 'logo-changer-modal';
  modal.style.cssText = 'position:fixed;inset:0;background:rgba(0,0,0,.8);z-index:9999;display:flex;align-items:center;justify-content:center;padding:20px';
  modal.onclick = e => { if(e.target===modal) modal.remove(); };
  modal.innerHTML = `
    <div style="background:#1a1a1a;border:1.5px solid #333;border-radius:18px;padding:24px;width:100%;max-width:340px">
      <div style="font-size:1rem;font-weight:800;color:#fff;margin-bottom:16px;text-align:center">🖼️ Ilova ikonkasini o'zgartirish</div>
      <div style="text-align:center;margin-bottom:16px">
        <img id="logo-preview" src="${getAppLogo()}" style="width:96px;height:96px;border-radius:18px;object-fit:contain;border:2px solid #333">
      </div>
      <label style="display:block;background:#111;border:1.5px dashed #444;border-radius:12px;padding:14px;text-align:center;cursor:pointer;margin-bottom:12px;color:#888;font-size:.85rem">
        📁 Rasm faylni tanlang
        <input type="file" accept="image/*" style="display:none" onchange="previewLogoFile(this)">
      </label>
      <div style="display:flex;gap:8px">
        <button onclick="document.getElementById('logo-changer-modal').remove()" 
          style="flex:1;padding:12px;background:#222;border:1px solid #333;border-radius:10px;color:#888;font-size:.85rem">Bekor</button>
        <button onclick="saveNewLogo()" 
          style="flex:1;padding:12px;background:#e05a00;border-radius:10px;color:#fff;font-weight:800;font-size:.85rem">✅ Saqlash</button>
        <button onclick="resetLogo()" 
          style="padding:12px 14px;background:#222;border:1px solid #333;border-radius:10px;color:#888;font-size:.85rem" title="Asliga qaytarish">🔄</button>
      </div>
    </div>`;
  document.body.appendChild(modal);
}

let _pendingLogoSrc = null;

function previewLogoFile(input) {
  const file = input.files[0];
  if (!file) return;
  const reader = new FileReader();
  reader.onload = e => {
    _pendingLogoSrc = e.target.result;
    const prev = document.getElementById('logo-preview');
    if (prev) prev.src = _pendingLogoSrc;
  };
  reader.readAsDataURL(file);
}

function saveNewLogo() {
  if (!_pendingLogoSrc) { toast('❌ Rasm tanlanmagan!'); return; }
  setAppLogo(_pendingLogoSrc);
  _pendingLogoSrc = null;
  document.getElementById('logo-changer-modal')?.remove();
  toast('✅ Ikonka yangilandi!');
}

function resetLogo() {
  setAppLogo(DEFAULT_LOGO);
  _pendingLogoSrc = null;
  document.getElementById('logo-changer-modal')?.remove();
  toast('✅ Asliy logo tiklandi!');
}

// Sahifa yuklanganida logoni qo'llash
document.addEventListener('DOMContentLoaded', () => {
  applyLogo(getAppLogo());
});

// ════════════════════════════════════════════════════════
// BACKGROUND ANIMATIONS — 5 kuchli animatsiya
// ════════════════════════════════════════════════════════
const BG_THEMES = [
  { name:'Neon Yomg\'ir',  key:'neonrain'   },
  { name:'Aurora',         key:'aurora'     },
  { name:'Matrix',         key:'matrix'     },
  { name:'Fireflies',      key:'fireflies'  },
  { name:'Glitch Grid',    key:'glitch'     },
];

let _bgTheme = localStorage.getItem('ff_bg_theme') || 'neonrain';
let _bgAnim  = null;
let _bgCtx   = null;
let _bgObjs  = [];

function initBgCanvas() {
  const canvas = document.getElementById('bg-canvas');
  if (!canvas) return;
  const resize = () => { canvas.width=innerWidth; canvas.height=innerHeight; };
  resize();
  window.addEventListener('resize', resize);
  _bgCtx = canvas.getContext('2d');
  startBgTheme(_bgTheme);
}

function startBgTheme(key) {
  _bgTheme = key;
  localStorage.setItem('ff_bg_theme', key);
  if (_bgAnim) { cancelAnimationFrame(_bgAnim); _bgAnim = null; }
  _bgObjs = [];
  const fn = { neonrain:bgNeonRain, aurora:bgAurora, matrix:bgMatrix, fireflies:bgFireflies, glitch:bgGlitch }[key];
  if (fn) fn();
}

// 1. NEON YOMG'IR — renkli neon chiziqlar tushadi
function bgNeonRain() {
  const ctx = _bgCtx;
  const COLORS = ['rgba(255,107,43,.7)','rgba(255,170,0,.6)','rgba(255,60,120,.5)','rgba(100,200,255,.4)','rgba(180,100,255,.5)'];
  for (let i=0;i<35;i++) {
    const len=30+Math.random()*120;
    _bgObjs.push({
      x:Math.random()*innerWidth, y:Math.random()*innerHeight-200,
      spd:1.5+Math.random()*3.5, len, color:COLORS[Math.floor(Math.random()*COLORS.length)],
      width:.6+Math.random()*1.4, glowSize:3+Math.random()*8
    });
  }
  const tick=()=>{
    const W=ctx.canvas.width,H=ctx.canvas.height;
    ctx.clearRect(0,0,W,H);
    _bgObjs.forEach(r=>{
      r.y+=r.spd;
      if(r.y-r.len>H){ r.y=-r.len; r.x=Math.random()*W; }
      const g=ctx.createLinearGradient(r.x,r.y-r.len,r.x,r.y);
      g.addColorStop(0,'transparent'); g.addColorStop(1,r.color);
      ctx.shadowBlur=r.glowSize; ctx.shadowColor=r.color;
      ctx.beginPath(); ctx.moveTo(r.x,r.y-r.len); ctx.lineTo(r.x,r.y);
      ctx.strokeStyle=g; ctx.lineWidth=r.width; ctx.stroke();
    });
    ctx.shadowBlur=0;
    _bgAnim=requestAnimationFrame(tick);
  };
  tick();
}

// 2. AURORA — shimoliy yorug'lik
function bgAurora() {
  const ctx=_bgCtx;
  let t=0;
  const AURORA=[
    {hue:160, sat:80, base:.35, amp:.12, speed:.008, waveF:.003, waveS:.005},
    {hue:200, sat:90, base:.45, amp:.10, speed:.011, waveF:.004, waveS:.006},
    {hue:280, sat:70, base:.30, amp:.08, speed:.006, waveF:.005, waveS:.004},
  ];
  const tick=()=>{
    const W=ctx.canvas.width,H=ctx.canvas.height;
    ctx.clearRect(0,0,W,H);
    AURORA.forEach((a,ai)=>{
      ctx.beginPath();
      ctx.moveTo(0,H);
      for(let x=0;x<=W;x+=6){
        const y=H*(a.base+a.amp*Math.sin(x*a.waveF+t*a.speed+ai)
                           +a.amp*.5*Math.sin(x*a.waveS+t*a.speed*.7+ai*1.3));
        if(x===0) ctx.moveTo(x,H); ctx.lineTo(x,y);
      }
      ctx.lineTo(W,H); ctx.closePath();
      const g=ctx.createLinearGradient(0,0,0,H);
      g.addColorStop(0,`hsla(${a.hue},${a.sat}%,60%,0)`);
      g.addColorStop(.5,`hsla(${a.hue},${a.sat}%,55%,.18)`);
      g.addColorStop(1,`hsla(${a.hue},${a.sat}%,40%,.05)`);
      ctx.fillStyle=g; ctx.fill();
    });
    t+=1;
    _bgAnim=requestAnimationFrame(tick);
  };
  tick();
}

// 3. MATRIX — tushayotgan kod belgilari
function bgMatrix() {
  const ctx=_bgCtx;
  const CHARS='01アイウエオカキクケコサシスセソタチツテトナニヌネノ';
  const FS=11;
  let cols=[];
  const reset=()=>{
    const W=ctx.canvas.width;
    cols=Array.from({length:Math.floor(W/FS)},()=>({y:Math.random()*50-50,spd:.4+Math.random()*.8}));
  };
  reset();
  window.addEventListener('resize',reset);
  const tick=()=>{
    const W=ctx.canvas.width,H=ctx.canvas.height;
    ctx.fillStyle='rgba(14,14,20,.12)';
    ctx.fillRect(0,0,W,H);
    ctx.font=FS+'px monospace';
    cols.forEach((col,i)=>{
      const ch=CHARS[Math.floor(Math.random()*CHARS.length)];
      const x=i*FS, y=col.y*FS;
      // Head — bright
      ctx.fillStyle=`rgba(255,170,0,.9)`;
      ctx.fillText(ch,x,y);
      // Trail
      ctx.fillStyle=`rgba(255,107,43,.35)`;
      ctx.fillText(CHARS[Math.floor(Math.random()*CHARS.length)],x,y-FS);
      ctx.fillStyle=`rgba(255,60,0,.15)`;
      ctx.fillText(CHARS[Math.floor(Math.random()*CHARS.length)],x,y-FS*2);
      col.y+=col.spd;
      if(y>H+50) col.y=Math.random()*-50;
    });
    _bgAnim=requestAnimationFrame(tick);
  };
  ctx.fillStyle='rgba(14,14,20,1)';
  ctx.fillRect(0,0,ctx.canvas.width,ctx.canvas.height);
  tick();
}

// 4. FIREFLIES — uchayotgan chiroyli chiviqlar (fireflies)
function bgFireflies() {
  const ctx=_bgCtx;
  for(let i=0;i<55;i++) {
    const hue=20+Math.random()*60; // warm amber/orange
    _bgObjs.push({
      x:Math.random()*innerWidth, y:Math.random()*innerHeight,
      vx:(Math.random()-.5)*.6, vy:(Math.random()-.5)*.6,
      r:1+Math.random()*3, life:Math.random()*Math.PI*2,
      lifeSpd:.015+Math.random()*.03, hue,
      trail:[], maxTrail:8+Math.floor(Math.random()*10)
    });
  }
  const tick=()=>{
    const W=ctx.canvas.width,H=ctx.canvas.height;
    ctx.clearRect(0,0,W,H);
    _bgObjs.forEach(f=>{
      f.life+=f.lifeSpd;
      const pulse=Math.abs(Math.sin(f.life));
      // wander
      f.vx+=(Math.random()-.5)*.08;
      f.vy+=(Math.random()-.5)*.08;
      f.vx=Math.max(-1,Math.min(1,f.vx));
      f.vy=Math.max(-1,Math.min(1,f.vy));
      f.x+=f.vx; f.y+=f.vy;
      if(f.x<0)f.x=W; if(f.x>W)f.x=0;
      if(f.y<0)f.y=H; if(f.y>H)f.y=0;
      // trail
      f.trail.push({x:f.x,y:f.y,a:pulse});
      if(f.trail.length>f.maxTrail) f.trail.shift();
      // draw trail
      f.trail.forEach((p,i)=>{
        const ta=(i/f.trail.length)*pulse*.25;
        ctx.beginPath(); ctx.arc(p.x,p.y,f.r*.4,0,Math.PI*2);
        ctx.fillStyle=`hsla(${f.hue},100%,65%,${ta})`;
        ctx.fill();
      });
      // draw glow core
      ctx.shadowBlur=15*pulse; ctx.shadowColor=`hsla(${f.hue},100%,65%,1)`;
      ctx.beginPath(); ctx.arc(f.x,f.y,f.r*pulse,0,Math.PI*2);
      ctx.fillStyle=`hsla(${f.hue},100%,80%,${pulse*.9})`;
      ctx.fill();
    });
    ctx.shadowBlur=0;
    _bgAnim=requestAnimationFrame(tick);
  };
  tick();
}

// 5. GLITCH GRID — neon grid bilan glitch effekti
function bgGlitch() {
  const ctx=_bgCtx;
  let t=0, glitchTimer=0;
  const tick=()=>{
    const W=ctx.canvas.width,H=ctx.canvas.height;
    ctx.clearRect(0,0,W,H);
    // Perspective grid
    const vp={x:W/2,y:H*.35};
    const LINES=10;
    for(let i=0;i<=LINES;i++){
      const prog=i/LINES;
      // horizontal lines
      const ly=vp.y+(H-vp.y)*Math.pow(prog,1.5);
      const spreadX=(W*.6)*prog;
      const a=.04+.12*prog;
      ctx.strokeStyle=`rgba(255,107,43,${a})`;
      ctx.lineWidth=.8;
      ctx.beginPath(); ctx.moveTo(vp.x-spreadX,ly); ctx.lineTo(vp.x+spreadX,ly); ctx.stroke();
    }
    for(let i=-5;i<=5;i++){
      // vertical lines converging to vp
      const bx=W/2+i*(W/10);
      ctx.strokeStyle=`rgba(255,107,43,.07)`;
      ctx.lineWidth=.7;
      ctx.beginPath(); ctx.moveTo(vp.x,vp.y); ctx.lineTo(bx,H); ctx.stroke();
    }
    // Horizon glow
    const gy=ctx.createLinearGradient(0,vp.y-20,0,vp.y+40);
    gy.addColorStop(0,'rgba(255,107,43,0)');
    gy.addColorStop(.5,`rgba(255,107,43,${.06+.04*Math.sin(t*.05)})`);
    gy.addColorStop(1,'rgba(255,107,43,0)');
    ctx.fillStyle=gy; ctx.fillRect(0,vp.y-20,W,60);
    // Glitch slices
    glitchTimer-=1;
    if(glitchTimer<=0){
      glitchTimer=80+Math.random()*120;
      for(let g=0;g<3;g++){
        const gy2=Math.random()*H, gh=2+Math.random()*8;
        const gx=Math.random()*20-10;
        try{ const id=ctx.getImageData(0,gy2,W,gh);
          ctx.putImageData(id,gx,gy2); }catch(e){}
        ctx.fillStyle=`rgba(${Math.random()<.5?'255,60,120':'100,200,255'},.25)`;
        ctx.fillRect(0,gy2,W,gh);
      }
    }
    // Scan line
    const scan=(t*2)%H;
    ctx.fillStyle='rgba(255,107,43,.04)';
    ctx.fillRect(0,scan,W,2);
    t+=1;
    _bgAnim=requestAnimationFrame(tick);
  };
  tick();
}

// Creator uchun fon tanlash UI
function openBgChanger() {
  const existing = document.getElementById('bg-changer-modal');
  if (existing) { existing.remove(); return; }
  const el = document.createElement('div');
  el.id = 'bg-changer-modal';
  el.style.cssText='position:fixed;bottom:80px;right:12px;background:rgba(21,21,30,.97);border:1.5px solid rgba(255,107,43,.35);border-radius:16px;padding:14px;z-index:800;min-width:180px;backdrop-filter:blur(16px);box-shadow:0 16px 40px rgba(0,0,0,.6)';
  el.innerHTML=`
    <div style="font-size:.65rem;font-weight:900;color:var(--orange);text-transform:uppercase;letter-spacing:1px;margin-bottom:10px">🎨 Fon animatsiyasi</div>
    ${BG_THEMES.map(t=>`
      <button onclick="startBgTheme('${t.key}');document.getElementById('bg-changer-modal').remove()"
        style="display:block;width:100%;text-align:left;padding:8px 10px;border-radius:9px;margin-bottom:4px;
        background:${_bgTheme===t.key?'rgba(255,107,43,.2)':'rgba(255,255,255,.05)'};
        border:1px solid ${_bgTheme===t.key?'rgba(255,107,43,.5)':'rgba(255,255,255,.08)'};
        color:${_bgTheme===t.key?'var(--orange)':'var(--text)'};font-size:.82rem;font-weight:700">
        ${t.name}${_bgTheme===t.key?' ✓':''}
      </button>`).join('')}
    <button onclick="document.getElementById('bg-changer-modal').remove()"
      style="display:block;width:100%;text-align:center;margin-top:6px;padding:6px;border-radius:8px;
      background:transparent;color:var(--text3);font-size:.75rem">Yopish</button>`;
  document.body.appendChild(el);
}

document.addEventListener('DOMContentLoaded', () => {
  applyLogo(getAppLogo());
  initBgCanvas();
});

// ════════════════════════════════════════════════════════
// DIZAYN TEMALARI — 3 ta to'liq tema
// ════════════════════════════════════════════════════════
const UI_THEMES = {
  dark: {
    name: '🌑 Dark', label: 'Standart',
    vars: {
      '--bg0':'#0E0E14','--bg1':'#15151E','--bg2':'#1C1C2A','--bg3':'#242435',
      '--border':'#2F2F4A','--border2':'#3D3D60',
      '--orange':'#FF6B2B','--orange2':'#FF8C5A','--amber':'#FFAA00',
      '--green':'#22C55E','--red':'#EF4444','--blue':'#3B82F6','--purple':'#8B5CF6',
      '--text':'#F4F4FF','--text2':'#9090B8','--text3':'#55556A',
    }
  },
  neon: {
    name: '⚡ Neon', label: 'Neon',
    vars: {
      '--bg0':'#050510','--bg1':'#08081A','--bg2':'#0D0D25','--bg3':'#121230',
      '--border':'#1E1E50','--border2':'#2A2A6A',
      '--orange':'#FF2D78','--orange2':'#FF6BA8','--amber':'#00F5FF',
      '--green':'#39FF14','--red':'#FF2D2D','--blue':'#7B2FFF','--purple':'#FF2D78',
      '--text':'#E8E8FF','--text2':'#8080CC','--text3':'#404070',
    }
  },
  warm: {
    name: '🔥 Warm', label: 'Issiq',
    vars: {
      '--bg0':'#120A04','--bg1':'#1C1008','--bg2':'#26160C','--bg3':'#301C10',
      '--border':'#4A2E1A','--border2':'#603C22',
      '--orange':'#FF8C00','--orange2':'#FFB347','--amber':'#FFD700',
      '--green':'#7EC850','--red':'#FF4444','--blue':'#60A5FA','--purple':'#C084FC',
      '--text':'#FFF8F0','--text2':'#C8A882','--text3':'#7A5A40',
    }
  }
};

let _currentUiTheme = localStorage.getItem('ff_ui_theme') || 'dark';

function applyUiTheme(key) {
  const theme = UI_THEMES[key];
  if (!theme) return;
  _currentUiTheme = key;
  localStorage.setItem('ff_ui_theme', key);
  const root = document.documentElement;
  Object.entries(theme.vars).forEach(([k,v]) => root.style.setProperty(k,v));
  // Status bar color (meta theme-color)
  const meta = document.querySelector('meta[name="theme-color"]');
  if (meta) meta.content = theme.vars['--bg0'];
}

function resetUiTheme() {
  applyUiTheme('dark');
}

// Tema o'zgartirish modal
function openThemeChanger() {
  let el = document.getElementById('theme-changer-modal');
  if (el) { el.remove(); return; }
  el = document.createElement('div');
  el.id = 'theme-changer-modal';
  el.style.cssText = 'position:fixed;inset:0;background:rgba(0,0,0,.8);backdrop-filter:blur(14px);z-index:9500;display:flex;align-items:flex-end';
  el.onclick = e => { if(e.target===el) el.remove(); };

  const previews = {
    dark:  ['#0E0E14','#FF6B2B','#FFAA00'],
    neon:  ['#050510','#FF2D78','#00F5FF'],
    warm:  ['#120A04','#FF8C00','#FFD700'],
  };

  el.innerHTML = `
    <div style="background:var(--bg2);border:1px solid var(--border2);border-radius:22px 22px 0 0;width:100%;padding:20px 20px 32px">
      <div style="display:flex;align-items:center;justify-content:space-between;margin-bottom:16px">
        <div style="font-size:.95rem;font-weight:900;color:var(--text)">🎨 Dizayn temasi</div>
        <button onclick="document.getElementById('theme-changer-modal').remove()" style="background:var(--bg3);border:1px solid var(--border2);border-radius:8px;padding:5px 10px;color:var(--text2)">✕</button>
      </div>
      <div style="display:grid;grid-template-columns:repeat(3,1fr);gap:10px;margin-bottom:16px">
        ${Object.entries(UI_THEMES).map(([key,t])=>{
          const [bg,ac,am]=previews[key];
          const active=_currentUiTheme===key;
          return `<button onclick="applyUiTheme('${key}');renderThemeButtons();document.getElementById('theme-changer-modal').remove()"
            style="background:${bg};border:2.5px solid ${active?ac:'rgba(255,255,255,.1)'};border-radius:16px;padding:16px 8px;display:flex;flex-direction:column;align-items:center;gap:8px;position:relative;overflow:hidden">
            ${active?`<div style="position:absolute;top:6px;right:6px;width:8px;height:8px;background:${ac};border-radius:50%;box-shadow:0 0 6px ${ac}"></div>`:''}
            <!-- Mini preview -->
            <div style="width:100%;height:32px;border-radius:8px;background:${bg};border:1px solid ${ac}22;position:relative;overflow:hidden">
              <div style="position:absolute;bottom:0;left:0;right:0;height:8px;background:${bg}"></div>
              <div style="position:absolute;top:4px;left:6px;width:16px;height:6px;border-radius:3px;background:${ac};opacity:.8"></div>
              <div style="position:absolute;top:4px;right:6px;width:10px;height:6px;border-radius:3px;background:${am};opacity:.7"></div>
            </div>
            <div style="font-size:.8rem;font-weight:900;color:${active?ac:'rgba(255,255,255,.5)'}">${t.name}</div>
          </button>`;
        }).join('')}
      </div>
      <button onclick="resetUiTheme();renderThemeButtons();document.getElementById('theme-changer-modal').remove()" style="width:100%;padding:12px;background:rgba(255,255,255,.06);border:1px solid var(--border2);border-radius:12px;font-size:.85rem;font-weight:700;color:var(--text2)">🔄 Standart holatga qaytarish (Dark)</button>
    </div>`;
  document.body.appendChild(el);
}

// Creator panelidagi tema tugmalarini yangilash
function renderThemeButtons() {
  const wrap = document.getElementById('theme-btn-wrap');
  if (!wrap) return;
  const colors = { dark:'#FF6B2B', neon:'#FF2D78', warm:'#FF8C00' };
  wrap.innerHTML = Object.entries(UI_THEMES).map(([key,t])=>`
    <button onclick="applyUiTheme('${key}');renderThemeButtons()"
      style="flex:1;padding:10px 6px;border-radius:12px;
      background:${_currentUiTheme===key?'rgba(255,255,255,.12)':'var(--bg3)'};
      border:2px solid ${_currentUiTheme===key?colors[key]:'var(--border2)'};
      color:${_currentUiTheme===key?colors[key]:'var(--text2)'};
      font-size:.75rem;font-weight:900;text-align:center;transition:all .2s">
      ${t.name}
    </button>`).join('');
}

// Sahifa yuklanganida temani qo'llash
document.addEventListener('DOMContentLoaded', () => {
  applyLogo(getAppLogo());
  initBgCanvas();
  applyUiTheme(_currentUiTheme);
});
