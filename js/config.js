// ════════════════════════════════════════════════════════
// CONFIG & STATE
// ════════════════════════════════════════════════════════
const APP_VERSION = localStorage.getItem('ff_app_version') || '1.0.5';
let CFG = { dbUrl:'https://savdo-uz-default-rtdb.firebaseio.com', salesPin:'1234', adminPin:'0000', brandName:'FastFood CRM', creatorCode:'sara', appVersion:APP_VERSION };
let DB = { categories:{}, products:{}, ingredients:{}, sales:{}, expenses:{} };
let MODE = ''; // 'savdo' | 'hisob'
let CART = []; // [{id,name,emoji,price,qty,category}]
let _pinMode = '';
let _pinVal = '';
let _currentPeriod = 'today';
let _currentExpIngId = null;
let _pendingVariant = null; // {product, price, timer}

// ════════════════════════════════════════════════════════
// STORAGE
// ════════════════════════════════════════════════════════
function loadCfg() {
  try { CFG = Object.assign(CFG, JSON.parse(localStorage.getItem('ff_cfg')||'{}')); } catch(e){}
}
function saveCfg() { localStorage.setItem('ff_cfg', JSON.stringify(CFG)); }
function loadDb() {
  try { DB = Object.assign({categories:{},products:{},ingredients:{},sales:{},expenses:{}}, JSON.parse(localStorage.getItem('ff_db')||'{}')); } catch(e){}
}
function saveDb() { localStorage.setItem('ff_db', JSON.stringify(DB)); }

// ── KIRISH JURNALI ─────────────────────────────────────
function logLogin(mode) {
  const now = new Date();
  const ts = now.toLocaleString('uz-UZ',{day:'2-digit',month:'2-digit',year:'numeric',hour:'2-digit',minute:'2-digit'});
  const key = mode==='creator' ? 'ff_last_creator' : mode==='savdo' ? 'ff_last_savdo' : 'ff_last_manager';
  localStorage.setItem(key, ts);
}
function getLastLogin(mode) {
  const key = mode==='creator' ? 'ff_last_creator' : mode==='savdo' ? 'ff_last_savdo' : 'ff_last_manager';
  return localStorage.getItem(key) || '—';
}

// ════════════════════════════════════════════════════════
// FIREBASE REST API
// ════════════════════════════════════════════════════════
const FB_SECRET = 'BFSsOsSTCDKLmIKY8aLETfaXdtuzlAByVg9WrMrv0rKgYtkRaPYU1X8yHbLZgplPHyS2whsSICbRUvsshwYT5f8';
