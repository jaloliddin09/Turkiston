function buildNav(mode) {
  const nav = document.getElementById('bottom-nav');
  if (mode === 'savdo') {
    nav.innerHTML = `
      <button class="bnav-btn active" onclick="switchPage('savdo-menu',this)"><span class="bn-icon">🛒</span><span class="bn-label">Menyu</span></button>
      <button class="bnav-btn" onclick="switchPage('savdo-cart',this)">
        <span class="bn-icon">🧾</span><span class="bn-label">Savat</span>
        <span class="bnav-badge" id="cart-badge">0</span>
      </button>`;
  } else if (mode === 'creator') {
    // Creator alohida nav — barcha bo'limlar + creator panel
    nav.innerHTML = `
      <button class="bnav-btn active" onclick="switchPage('daromad',this)"><span class="bn-icon">📈</span><span class="bn-label">Daromad</span></button>
      <button class="bnav-btn" onclick="switchPage('statistika',this)"><span class="bn-icon">📊</span><span class="bn-label">Grafik</span></button>
      <button class="bnav-btn" onclick="switchPage('chiqim',this)"><span class="bn-icon">📉</span><span class="bn-label">Chiqim</span></button>
      <button class="bnav-btn" onclick="switchPage('mahsulot',this)"><span class="bn-icon">📦</span><span class="bn-label">Menyu</span></button>
      <button class="bnav-btn" onclick="switchPage('creator',this)"><span class="bn-icon">🔧</span><span class="bn-label" style="color:var(--amber)">Creator</span></button>`;
  } else {
    nav.innerHTML = `
      <button class="bnav-btn active" onclick="switchPage('daromad',this)"><span class="bn-icon">📈</span><span class="bn-label">Daromad</span></button>
      <button class="bnav-btn" onclick="switchPage('statistika',this)"><span class="bn-icon">📊</span><span class="bn-label">Grafik</span></button>
      <button class="bnav-btn" onclick="switchPage('chiqim',this)"><span class="bn-icon">📉</span><span class="bn-label">Chiqim</span></button>
      <button class="bnav-btn" onclick="switchPage('mahsulot',this)"><span class="bn-icon">📦</span><span class="bn-label">Mahsulot</span></button>
      <button class="bnav-btn" onclick="switchPage('sozlama',this)"><span class="bn-icon">⚙️</span><span class="bn-label">Sozlama</span></button>`;
  }
}

function switchPage(name, btn) {
  if (btn) document.querySelectorAll('.bnav-btn').forEach(b => b.classList.remove('active'));
  if (btn) btn.classList.add('active');
  setPage('pg-' + name);
  // Versiya badge ni ko'rsatish
  let vb = document.getElementById('app-ver-badge');
  if (!vb) {
    vb = document.createElement('div');
    vb.id = 'app-ver-badge';
    vb.style.cssText = 'position:fixed;bottom:62px;right:10px;font-size:.58rem;font-weight:700;color:var(--text3);background:rgba(14,14,20,.7);padding:2px 7px;border-radius:100px;border:1px solid var(--border);z-index:100;pointer-events:none;backdrop-filter:blur(4px)';
    document.getElementById('app').appendChild(vb);
  }
  vb.textContent = 'v' + (typeof APP_VERSION !== 'undefined' ? APP_VERSION : '?');
  if (name === 'savdo-menu')  renderSavdoMenu();
  if (name === 'savdo-cart')  renderCart();
  if (name === 'daromad')     renderDaromad();
  if (name === 'statistika')  renderStatistika();
  if (name === 'chiqim')      renderChiqim();
  if (name === 'mahsulot')    renderMahsulot();
  if (name === 'sozlama')     renderSozlama();
  if (name === 'creator')     renderCreatorPanel();
}

// ════════════════════════════════════════════════════════
// SAVDO — MENU
// ════════════════════════════════════════════════════════
let _activeCat = '';
let _lastTappedName = '';

// Savdo menyusini chizish — kategoriyalar, mahsulotlar, tez narx kiritish