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
// BACKGROUND ANIMATIONS — 5 xil
// ════════════════════════════════════════════════════════
const BG_THEMES = [
  { name:'Bubbles',   key:'bubbles'   },
  { name:'Stars',     key:'stars'     },
  { name:'Waves',     key:'waves'     },
  { name:'Grid',      key:'grid'      },
  { name:'Particles', key:'particles' },
];

let _bgTheme = localStorage.getItem('ff_bg_theme') || 'bubbles';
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
  const fn = { bubbles:bgBubbles, stars:bgStars, waves:bgWaves, grid:bgGrid, particles:bgParticles }[key];
  if (fn) fn();
}

// 1. BUBBLES
function bgBubbles() {
  const ctx = _bgCtx, W = () => ctx.canvas.width, H = () => ctx.canvas.height;
  for (let i = 0; i < 18; i++) _bgObjs.push({
    x: Math.random()*W(), y: H()+Math.random()*H(),
    r: 4+Math.random()*18, spd: .3+Math.random()*.7,
    hue: Math.random()<.6?20:200, a: .08+Math.random()*.18
  });
  const tick = () => {
    ctx.clearRect(0,0,W(),H());
    _bgObjs.forEach(b => {
      b.y -= b.spd;
      if (b.y+b.r < 0) { b.y=H()+b.r; b.x=Math.random()*W(); }
      ctx.beginPath();
      ctx.arc(b.x,b.y,b.r,0,Math.PI*2);
      ctx.fillStyle=`hsla(${b.hue},80%,60%,${b.a})`;
      ctx.fill();
    });
    _bgAnim = requestAnimationFrame(tick);
  };
  tick();
}

// 2. STARS
function bgStars() {
  const ctx = _bgCtx, W = () => ctx.canvas.width, H = () => ctx.canvas.height;
  for (let i = 0; i < 80; i++) _bgObjs.push({
    x:Math.random()*W(), y:Math.random()*H(),
    r:.5+Math.random()*2, twinkle:Math.random()*Math.PI*2,
    spd:.02+Math.random()*.05
  });
  const tick = () => {
    ctx.clearRect(0,0,W(),H());
    _bgObjs.forEach(s => {
      s.twinkle += s.spd;
      const a = .1+.15*Math.abs(Math.sin(s.twinkle));
      ctx.beginPath();
      ctx.arc(s.x,s.y,s.r,0,Math.PI*2);
      ctx.fillStyle=`rgba(255,200,120,${a})`;
      ctx.fill();
    });
    _bgAnim = requestAnimationFrame(tick);
  };
  tick();
}

// 3. WAVES
function bgWaves() {
  const ctx = _bgCtx;
  let t = 0;
  const tick = () => {
    const W=ctx.canvas.width, H=ctx.canvas.height;
    ctx.clearRect(0,0,W,H);
    [.06,.04,.03].forEach((a,i) => {
      ctx.beginPath();
      ctx.moveTo(0,H);
      for (let x=0;x<=W;x+=4) {
        const y = H*.55 + Math.sin(x*.008+(t+i*.7))*(H*.06)
                       + Math.sin(x*.014+(t*.7+i))*(H*.04);
        ctx.lineTo(x,y);
      }
      ctx.lineTo(W,H); ctx.lineTo(0,H); ctx.closePath();
      ctx.fillStyle=`rgba(255,107,43,${a})`;
      ctx.fill();
    });
    t += .018;
    _bgAnim = requestAnimationFrame(tick);
  };
  tick();
}

// 4. GRID
function bgGrid() {
  const ctx = _bgCtx;
  let t = 0;
  const tick = () => {
    const W=ctx.canvas.width, H=ctx.canvas.height;
    ctx.clearRect(0,0,W,H);
    const sz=38, pulse=.025+.01*Math.sin(t);
    ctx.strokeStyle=`rgba(255,107,43,${pulse})`;
    ctx.lineWidth=.8;
    for(let x=0;x<W;x+=sz){ctx.beginPath();ctx.moveTo(x,0);ctx.lineTo(x,H);ctx.stroke();}
    for(let y=0;y<H;y+=sz){ctx.beginPath();ctx.moveTo(0,y);ctx.lineTo(W,y);ctx.stroke();}
    // Horizon glow
    const gy=ctx.createLinearGradient(0,H*.4,0,H*.8);
    gy.addColorStop(0,`rgba(255,107,43,${pulse*2})`);
    gy.addColorStop(1,'rgba(255,107,43,0)');
    ctx.fillStyle=gy; ctx.fillRect(0,H*.4,W,H*.4);
    t+=.03;
    _bgAnim = requestAnimationFrame(tick);
  };
  tick();
}

// 5. PARTICLES
function bgParticles() {
  const ctx = _bgCtx, W=()=>ctx.canvas.width, H=()=>ctx.canvas.height;
  for(let i=0;i<40;i++) _bgObjs.push({
    x:Math.random()*W(), y:Math.random()*H(),
    vx:(Math.random()-.5)*.4, vy:(Math.random()-.5)*.4,
    r:1+Math.random()*3, a:.05+Math.random()*.15
  });
  const tick=()=>{
    ctx.clearRect(0,0,W(),H());
    _bgObjs.forEach((p,i)=>{
      p.x+=p.vx; p.y+=p.vy;
      if(p.x<0||p.x>W())p.vx*=-1;
      if(p.y<0||p.y>H())p.vy*=-1;
      ctx.beginPath();ctx.arc(p.x,p.y,p.r,0,Math.PI*2);
      ctx.fillStyle=`rgba(255,107,43,${p.a})`; ctx.fill();
      // Connect close particles
      _bgObjs.slice(i+1).forEach(q=>{
        const dx=p.x-q.x,dy=p.y-q.y,d=Math.sqrt(dx*dx+dy*dy);
        if(d<90){ctx.beginPath();ctx.moveTo(p.x,p.y);ctx.lineTo(q.x,q.y);
          ctx.strokeStyle=`rgba(255,107,43,${.06*(1-d/90)})`;ctx.lineWidth=.7;ctx.stroke();}
      });
    });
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
