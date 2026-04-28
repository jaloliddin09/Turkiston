async function fbGet(path) {
  if (!CFG.dbUrl) return null;
  try {
    const ctrl = new AbortController();
    const timer = setTimeout(() => ctrl.abort(), 8000); // 8s timeout
    const r = await fetch(`${CFG.dbUrl}/${path}.json?auth=${FB_SECRET}`, { signal: ctrl.signal });
    clearTimeout(timer);
    return r.ok ? await r.json() : null;
  } catch(e) { return null; }
}
async function fbSet(path, data) {
  if (!CFG.dbUrl) return;
  try { await fetch(`${CFG.dbUrl}/${path}.json?auth=${FB_SECRET}`, {method:'PUT', body:JSON.stringify(data)}); } catch(e){}
}
async function fbPush(path, data) {
  if (!CFG.dbUrl) return null;
  try {
    const r = await fetch(`${CFG.dbUrl}/${path}.json?auth=${FB_SECRET}`, {method:'POST', body:JSON.stringify(data)});
    return r.ok ? (await r.json()).name : null;
  } catch(e) { return null; }
}
async function fbDel(path) {
  if (!CFG.dbUrl) return;
  try { await fetch(`${CFG.dbUrl}/${path}.json?auth=${FB_SECRET}`, {method:'DELETE'}); } catch(e){}
}
async function syncFromFb() {
  const data = await fbGet('');
  if (!data) return;
  if (data.categories) DB.categories = data.categories;
  if (data.products)   DB.products   = data.products;
  if (data.ingredients)DB.ingredients= data.ingredients;
  if (data.sales)      DB.sales      = data.sales;
  if (data.expenses)   DB.expenses   = data.expenses;
  if (data.settings)   CFG = Object.assign(CFG, data.settings);
  saveDb(); saveCfg();
}

// ════════════════════════════════════════════════════════
// HELPERS
// ════════════════════════════════════════════════════════
function todayKey() { return new Date().toISOString().slice(0,10); }
function genId()    { return Date.now().toString(36) + Math.random().toString(36).slice(2,5); }
function fmt(n)     { return Number(n).toLocaleString('uz-UZ'); }
function toast(msg, dur=2000) {
  const t = document.getElementById('toast');
  t.textContent = msg; t.classList.add('show');
  clearTimeout(t._t); t._t = setTimeout(() => t.classList.remove('show'), dur);
}
function setPage(id) {
  document.querySelectorAll('.page').forEach(p => p.classList.remove('active'));
  document.getElementById(id).classList.add('active');
}
function updateClock() {
  const now = new Date();
  document.getElementById('hdr-time').textContent = now.toLocaleTimeString('uz-UZ',{hour:'2-digit',minute:'2-digit',second:'2-digit'});
}

// Default data
function initDefaults() {
  if (!Object.keys(DB.categories).length) {
    DB.categories = {
      fastfood: { name:'Fast Food', emoji:'🌭', order:1 },
      grill:    { name:'Grill',     emoji:'🔥', order:2 },
      tabaka:   { name:'Tabaka',    emoji:'🍗', order:3 },
    };
    DB.products = {
      [genId()]: { name:'Hotdog',    emoji:'🌭', category:'fastfood', variants:[15000,20000] },
      [genId()]: { name:'Gamburger', emoji:'🍔', category:'fastfood', variants:[20000,25000] },
      [genId()]: { name:'Lavash',    emoji:'🌯', category:'fastfood', variants:[15000,18000] },
      [genId()]: { name:'Tovuq gril',emoji:'🔥', category:'grill',    variants:[30000,40000,50000] },
      [genId()]: { name:'Tabaka',    emoji:'🍗', category:'tabaka',   variants:[35000,40000,50000,60000] },
    };
    DB.ingredients = {
      [genId()]: { name:"Tovuq go'shti", emoji:'🐔', unit:'kg' },
      [genId()]: { name:'Ketchup',       emoji:'🍅', unit:'dona' },
      [genId()]: { name:'Mayonez',       emoji:'🥫', unit:'dona' },
    };
    saveDb();
    fbSet('categories',  DB.categories);
    fbSet('products',    DB.products);
    fbSet('ingredients', DB.ingredients);
  }
}

// ════════════════════════════════════════════════════════
// SETUP
// ════════════════════════════════════════════════════════
function saveSetup() {
  const spin = document.getElementById('setup-sales-pin').value.trim();
  const apin = document.getElementById('setup-admin-pin').value.trim();
  if (!spin || spin.length < 4) { toast('❌ Savdo PIN 4 raqam!'); return; }
  if (!apin || apin.length < 4) { toast('❌ Manager PIN 4 raqam!'); return; }
  // Firebase URL config.js da hardcoded, o'zgartirish shart emas
  CFG.salesPin = spin;
  CFG.adminPin = apin;
  saveCfg();
  fbSet('settings', { salesPin:spin, adminPin:apin, brandName:CFG.brandName });
  document.getElementById('setup').style.display = 'none';
  document.getElementById('login').style.display  = 'flex';
  initDefaults();
  toast('✅ Sozlama saqlandi!');
}

// ════════════════════════════════════════════════════════
// LOGIN / PIN
// ════════════════════════════════════════════════════════
// ════════════════════════════════════════════════
// CREATOR REJIM — logo 5x bosish
// ════════════════════════════════════════════════
let _logoClickCount = 0, _logoClickTimer = null;
function logoClick() {
  _logoClickCount++;
  clearTimeout(_logoClickTimer);
  _logoClickTimer = setTimeout(() => { _logoClickCount = 0; }, 3000);
  if (_logoClickCount >= 5) {
    _logoClickCount = 0;
    // Creator kod kiritish joyini ko'rsatish
    const wrap = document.getElementById('creator-input-wrap');
    if (wrap) { wrap.style.display = 'block'; document.getElementById('creator-code-inp').focus(); }
  }
}
function checkCreatorCode() {
  const code = document.getElementById('creator-code-inp')?.value.trim();
  if (code === CFG.creatorCode || code === 'sara') {
    document.getElementById('creator-input-wrap').style.display = 'none';
    document.getElementById('creator-code-inp').value = '';
    // Login sahifasini yashirish (savdo/hisob kartalar ko'rinmasin)
    document.getElementById('login').style.display = 'none';
    // Creator uchun PIN talab qilinmaydi — to'g'ridan-to'g'ri kiradi
    startApp('creator');
  } else {
    toast("❌ Noto'g'ri kod!");
    document.getElementById('creator-code-inp').value = '';
  }
}

function enterPin(mode) {
  _pinMode = mode; _pinVal = '';
  document.getElementById('pin-mode-label').textContent = mode === 'savdo' ? '🛒 Savdo PIN' : mode === 'creator' ? '⚙️ Creator PIN' : '📊 Manager PIN';
  document.getElementById('login').style.display     = 'none';
  document.getElementById('pin-screen').style.display = 'flex';
  updatePinDots();
}
function pinPress(n) {
  if (_pinVal.length >= 4) return;
  _pinVal += String(n);
  updatePinDots();
  if (_pinVal.length === 4) setTimeout(checkPin, 100);
}
function pinBack() { _pinVal = _pinVal.slice(0,-1); updatePinDots(); }
function pinCancel() {
  _pinVal = ''; _pinMode = '';
  document.getElementById('pin-screen').style.display = 'none';
  document.getElementById('login').style.display      = 'flex';
}
function updatePinDots() {
  for (let i=0;i<4;i++) {
    document.getElementById('pd'+i).classList.toggle('filled', i < _pinVal.length);
  }
}
function checkPin() {
  const correct = _pinMode === 'savdo' ? CFG.salesPin : CFG.adminPin; // creator ham admin PIN
  if (_pinVal === correct) {
    document.getElementById('pin-screen').style.display = 'none';
    startApp(_pinMode);
  } else {
    toast('❌ PIN noto\'g\'ri!');
    _pinVal = ''; updatePinDots();
  }
}
function doLogout() {
  MODE = ''; CART = [];
  document.getElementById('app').style.display   = 'none';
  document.getElementById('login').style.display = 'flex';
}

// ════════════════════════════════════════════════════════
// APP START
// ════════════════════════════════════════════════════════
function startApp(mode) {
  MODE = mode;
  const app = document.getElementById('app');
  app.style.display = 'flex';
  document.getElementById('hdr-title').textContent = CFG.brandName || 'FastFood CRM';
  document.title = CFG.brandName || 'FastFood CRM';
  localStorage.setItem('ff_brand_name', CFG.brandName || 'FastFood CRM');
  // Login tagline ni qo'llash (creator o'zgartirgan bo'lsa)
  const tagEl = document.querySelector('#login .login-brand p');
  if (tagEl && CFG.loginTagline) tagEl.textContent = CFG.loginTagline;
  document.getElementById('hdr-sub').textContent   = mode === 'creator' ? '⚙️ Creator' : mode === 'savdo' ? '🛒 Kassir' : '📊 Manager';
  logLogin(mode);
  buildNav(mode);
  if (mode === 'savdo') {
    switchPage('savdo-menu');
    renderSavdoMenu();
  } else if (mode === 'creator') {
    switchPage('creator');
  } else {
    switchPage('daromad');
    renderDaromad();
  }
  // Creator bo'lsa sozlamada Firebase bo'limini ko'rsatish
  window._isCreator = (mode === 'creator');
}
