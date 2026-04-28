function renderSavdoMenu() {
  const cats = Object.entries(DB.categories).sort((a,b)=>(a[1].order||0)-(b[1].order||0));
  // "Barchasi" kategoriyasi ham bo'lsin
  const allCats = [['__all__', {name:'Barchasi', emoji:'🍽️'}], ...cats];
  if (!_activeCat) _activeCat = '__all__';
  const prods = _activeCat === '__all__'
    ? Object.entries(DB.products)
    : Object.entries(DB.products).filter(([,p])=>p.category===_activeCat);

  // Bugungi savdo statistikasi
  const { sales: todaySales } = getSalesExpenses('today');
  const todayTotal = todaySales.reduce((s,i)=>s+i.price*i.qty, 0);
  const todayCount = todaySales.reduce((s,i)=>s+i.qty, 0);

  let html = `
    <div style="background:rgba(255,107,43,.1);border:1px solid rgba(255,107,43,.25);border-radius:12px;padding:8px 14px;margin:0 16px 10px;display:flex;justify-content:space-between;align-items:center">
      <div style="font-size:.7rem;color:var(--text2)">📊 Bugungi savdo</div>
      <div style="display:flex;gap:12px">
        <div style="font-size:.82rem;font-weight:800;color:var(--orange)">${fmt(todayTotal)} so'm</div>
        <div style="font-size:.75rem;color:var(--text2)">${todayCount} ta</div>
      </div>
    </div>
    <div class="cat-tabs" style="padding:0 16px">
      ${allCats.map(([id,c])=>`<button class="cat-tab${_activeCat===id?' active':''}" onclick="setCat('${id}')">${c.emoji} ${c.name}</button>`).join('')}
    </div>
    <div class="quick-entry" style="margin:0 16px 10px;padding:10px 12px">
      <div style="display:flex;align-items:center;justify-content:space-between;margin-bottom:8px">
        <div class="qe-label" style="font-size:.68rem;margin-bottom:0">⌨️ Qo'lda narx kiritish</div>
        <button onclick="openQpManager()" style="background:var(--bg3);border:1.5px solid var(--border2);border-radius:8px;padding:5px 10px;font-size:.72rem;color:var(--text2)">⚙️ Narxlar</button>
      </div>
      <div class="qe-row" style="gap:6px">
        <input class="qe-input" style="font-size:1.1rem;padding:10px 12px" type="number" id="qe-price" placeholder="Narx (so'm)">
      </div>
      <div class="quick-prices" id="qp-list" style="gap:6px;margin-top:8px">
        ${getQps().map(p=>`<button class="qp-btn" style="font-size:.84rem;padding:8px 10px" onclick="qpSet(${p})">${fmt(p)}</button>`).join('')}
      </div>
      <button onclick="addCustomPrice()" style="display:block;width:100%;margin-top:10px;padding:13px;background:linear-gradient(135deg,#f5c518,#e6a800);border-radius:12px;font-size:.95rem;font-weight:900;color:#1a1a00;letter-spacing:.3px;text-align:center;box-shadow:0 3px 12px rgba(245,197,24,.35)">✅ Savatga</button>
    </div>
    <div class="products-grid">
      ${prods.length === 0
        ? '<div style="grid-column:span 2;text-align:center;padding:30px;color:var(--text2)">Bu kategoriyada mahsulot yo\'q</div>'
        : prods.map(([id,p])=>`
        <button class="prod-card" onclick="tapProduct('${id}')">
          <div class="prod-emoji">${p.emoji||'🍽️'}</div>
          <div class="prod-name">${p.name}</div>
        </button>`).join('')}
    </div>`;
  document.getElementById('pg-savdo-menu').innerHTML = html;
}

function getQps() {
  return JSON.parse(localStorage.getItem('ff_qps') || '[20000,25000,30000,35000,40000,50000,60000,80000]');
}
function saveQps(arr) { localStorage.setItem('ff_qps', JSON.stringify(arr)); }

function setCat(id) { _activeCat = id; renderSavdoMenu(); }

function qpSet(p) {
  document.getElementById('qe-price').value = p;
}

function addCustomPrice() {
  const price = parseInt(document.getElementById('qe-price').value);
  if (!price || price <= 0) { toast('❌ Narx kiriting!'); return; }

  if (_activeCat === '__all__') {
    // "Barchasi" — barcha mahsulotlarni tanlash panelini ko'rsatish
    showProductPickerForPrice(price);
    return;
  }

  // Muayyan kategoriya tanlangan — to'g'ridan qo'shish
  const catData = DB.categories[_activeCat];
  const name   = catData ? catData.name : (_lastTappedName || 'Boshqa');
  const emoji  = catData ? (catData.emoji || '🍽️') : '🍽️';
  const catKey = _activeCat || 'custom';
  addToCart({ id:'custom_'+genId(), name, emoji, price, category: catKey });
  document.getElementById('qe-price').value = '';
  toast('✅ ' + name + ' — ' + fmt(price) + " so'm savatga qo'shildi");
}

// Barchasi kategoriyasida narx kiritilganda — mahsulot tanlash paneli
function showProductPickerForPrice(price) {
  const prods = Object.entries(DB.products);
  let el = document.getElementById('prod-picker-modal');
  if (!el) {
    el = document.createElement('div');
    el.id = 'prod-picker-modal';
    el.style.cssText = 'position:fixed;inset:0;background:rgba(0,0,0,.75);backdrop-filter:blur(10px);z-index:9000;display:flex;align-items:flex-end';
    el.onclick = e => { if(e.target===el) el.remove(); };
    document.body.appendChild(el);
  }
  el.innerHTML = `
    <div style="background:var(--bg2);border:1px solid var(--border2);border-radius:18px 18px 0 0;width:100%;max-height:75vh;overflow-y:auto;padding:16px 16px 24px">
      <div style="display:flex;align-items:center;justify-content:space-between;margin-bottom:12px">
        <div style="font-size:.9rem;font-weight:900;color:var(--text)">🍽️ Qaysi taomga? — <span style="color:var(--orange)">${fmt(price)} so'm</span></div>
        <button onclick="document.getElementById('prod-picker-modal').remove()" style="background:var(--bg3);border:1px solid var(--border2);border-radius:8px;padding:5px 10px;color:var(--text2)">✕</button>
      </div>
      <div style="display:grid;grid-template-columns:repeat(3,1fr);gap:8px">
        ${prods.map(([id,p])=>`
          <button onclick="pickProductForPrice('${id}',${price})" style="background:var(--bg3);border:1.5px solid var(--border2);border-radius:12px;padding:12px 6px;display:flex;flex-direction:column;align-items:center;gap:4px;cursor:pointer">
            <div style="font-size:2rem;line-height:1">${p.emoji||'🍽️'}</div>
            <div style="font-size:.72rem;font-weight:700;color:var(--text);text-align:center;line-height:1.2">${p.name}</div>
          </button>`).join('')}
      </div>
    </div>`;
}

function pickProductForPrice(id, price) {
  const p = DB.products[id];
  if (!p) return;
  document.getElementById('prod-picker-modal')?.remove();
  addToCart({ id:'custom_'+genId(), name:p.name, emoji:p.emoji||'🍽️', price, category:p.category||'custom' });
  document.getElementById('qe-price').value = '';
  toast('✅ ' + p.name + ' — ' + fmt(price) + " so'm savatga qo'shildi");
}


// ⚙️ Tezkor narxlar boshqaruv paneli
function openQpManager() {
  const qps = getQps();
  const modal = document.getElementById('qp-manager-modal');
  if (!modal) {
    // Modal yaratamiz
    const el = document.createElement('div');
    el.id = 'qp-manager-modal';
    el.style.cssText = 'position:fixed;inset:0;background:rgba(0,0,0,.7);z-index:9999;display:flex;align-items:flex-end';
    el.onclick = e => { if(e.target===el) el.remove(); };
    document.body.appendChild(el);
  }
  document.getElementById('qp-manager-modal').innerHTML = `
    <div style="background:var(--bg2);border:1px solid var(--border2);border-radius:18px 18px 0 0;width:100%;max-height:80vh;overflow-y:auto;padding:20px">
      <div style="display:flex;align-items:center;justify-content:space-between;margin-bottom:16px">
        <div style="font-size:.9rem;font-weight:800;color:var(--text)">⚙️ Tezkor narxlarni boshqarish</div>
        <button onclick="document.getElementById('qp-manager-modal').remove()" style="background:var(--bg3);border:1px solid var(--border2);border-radius:8px;padding:5px 10px;color:var(--text2)">✕</button>
      </div>
      <div id="qp-list-edit" style="display:flex;flex-wrap:wrap;gap:8px;margin-bottom:16px">
        ${getQps().map((p,i)=>`
          <div style="display:flex;align-items:center;gap:0;background:var(--bg3);border:1.5px solid var(--border2);border-radius:10px;overflow:hidden">
            <button onclick="qpEdit(${i})" style="padding:10px 12px;font-size:.9rem;font-weight:700;color:var(--orange)">${fmt(p)}</button>
            <button onclick="qpRemove(${i})" style="padding:10px 10px;color:var(--red);font-size:.85rem;border-left:1px solid var(--border2)">✕</button>
          </div>`).join('')}
      </div>
      <div style="margin-bottom:12px;font-size:.75rem;font-weight:700;color:var(--text2);text-transform:uppercase">➕ Yangi narx qo'shish</div>
      <div style="display:flex;gap:8px">
        <input type="number" id="qp-new-inp" placeholder="Masalan: 45000" style="flex:1;background:var(--bg3);border:1.5px solid var(--border2);border-radius:10px;padding:10px 14px;color:var(--text);font-size:1rem">
        <button onclick="qpAdd()" style="background:var(--orange);border-radius:10px;padding:10px 16px;font-weight:800;color:#fff">➕</button>
      </div>
      <div style="margin-top:14px;display:flex;gap:8px">
        <button onclick="qpReset()" style="flex:1;background:var(--bg3);border:1px solid var(--border2);border-radius:10px;padding:10px;font-size:.8rem;color:var(--text2)">🔄 Standartga qaytarish</button>
        <button onclick="document.getElementById('qp-manager-modal').remove();renderSavdoMenu()" style="flex:1;background:var(--orange);border-radius:10px;padding:10px;font-size:.8rem;font-weight:800;color:#fff">✅ Saqlash</button>
      </div>
    </div>`;
}
function qpEdit(i) {
  const qps = getQps();
  const np = parseInt(prompt('Yangi narx (so\'m):', qps[i]));
  if (np > 0) { qps[i] = np; saveQps(qps); openQpManager(); }
}
function qpRemove(i) {
  const qps = getQps(); qps.splice(i,1); saveQps(qps); openQpManager();
}
function qpAdd() {
  const v = parseInt(document.getElementById('qp-new-inp').value);
  if (!v||v<=0) { toast('❌ Narx kiriting'); return; }
  const qps = getQps(); qps.push(v); qps.sort((a,b)=>a-b); saveQps(qps); openQpManager();
}
function qpReset() {
  saveQps([20000,25000,30000,35000,40000,50000,60000,80000]); openQpManager();
}

function tapProduct(id) {
  const p = DB.products[id];
  if (!p) return;
  _lastTappedName = p.name;
  if (!p.variants || p.variants.length === 0) { toast('❌ Narx yo\'q'); return; }
  if (p.variants.length === 1) {
    addToCart({ id, name:p.name, emoji:p.emoji||'🍽️', price:p.variants[0], category:p.category });
    toast(`✅ ${p.name} — ${fmt(p.variants[0])} so'm`);
    return;
  }
  showVariantPicker(id, p);
}

function showVariantPicker(id, p) {
  document.getElementById('vp-title').textContent = p.emoji + ' ' + p.name;
  const grid = document.getElementById('vp-grid');
  // Tayyor narxlar + qo'lda kiritish
  grid.innerHTML = p.variants.map(v=>`
    <button class="vp-btn" onclick="selectVariant('${id}',${v})">
      <div class="vp-price">${fmt(v)}</div>
      <div class="vp-label">so'm</div>
    </button>`).join('')
    + `<div style="grid-column:span 2;margin-top:4px">
        <div style="font-size:.68rem;color:var(--text2);margin-bottom:5px;text-transform:uppercase;letter-spacing:.4px">Boshqa narx</div>
        <div style="display:flex;gap:6px">
          <input type="number" id="vp-custom-price" placeholder="0" style="flex:1;background:var(--bg3);border:1.5px solid var(--border2);border-radius:10px;padding:10px;color:var(--text);font-size:1rem">
          <button style="background:var(--orange);border-radius:10px;padding:10px 16px;font-weight:800;color:#fff;font-size:.9rem" onclick="selectCustomVariant('${id}')">✅</button>
        </div>
       </div>`;
  document.getElementById('variant-picker').classList.add('show');
}
function closeVariantPicker() { document.getElementById('variant-picker').classList.remove('show'); }

// Qo'lda kiritilgan narx bilan variant tanlash
function selectCustomVariant(id) {
  const price = parseInt(document.getElementById('vp-custom-price')?.value);
  const p = DB.products[id];
  if (!p) return;
  if (!price || price <= 0) { toast('❌ Narx kiriting!'); return; }
  closeVariantPicker();
  addToCart({ id, name:p.name, emoji:p.emoji||'🍽️', price, category:p.category });
  toast('✅ ' + p.name + ' — ' + fmt(price) + ' so\'m');
}

function selectVariant(id, price) {
  const p = DB.products[id];
  if (!p) return;
  closeVariantPicker();
  addToCart({ id, name:p.name, emoji:p.emoji||'🍽️', price, category:p.category });
  toast(`✅ ${p.name} — ${fmt(price)} so'm`);
}

// Savatga mahsulot qo'shish (mavjud bo'lsa miqdorini oshirish)
function addToCart(item) {
  const existing = CART.find(c => c.id === item.id && c.price === item.price);
  if (existing) existing.qty++;
  else CART.push({ ...item, qty:1 });
  updateCartBadge();
}

function updateCartBadge() {
  const total = CART.reduce((s,i)=>s+i.qty,0);
  const badge = document.getElementById('cart-badge');
  if (badge) { badge.textContent = total; badge.style.display = total > 0 ? 'block' : 'none'; }
}

// ════════════════════════════════════════════════════════
// SAVDO — CART
// ════════════════════════════════════════════════════════
function renderCart() {
  const pg = document.getElementById('pg-savdo-cart');
  if (!CART.length) {
    pg.innerHTML = `<div class="empty-state"><div class="empty-icon">🧾</div><div class="empty-text">Savat bo'sh</div></div>`;
    return;
  }
  const total = CART.reduce((s,i)=>s+i.price*i.qty, 0);
  pg.innerHTML = `
    <div class="cart-header">
      <div class="cart-h-title">🧾 Savat (${CART.length} xil)</div>
      <button class="cart-h-clear" onclick="clearCart()">Tozalash</button>
    </div>
    ${CART.map((item,idx)=>`
      <div class="cart-item fade-up">
        <div class="ci-emoji">${item.emoji}</div>
        <div class="ci-info">
          <div class="ci-name">${item.name}</div>
          <div class="ci-price">${fmt(item.price)} so'm × ${item.qty} = ${fmt(item.price*item.qty)}</div>
        </div>
        <div class="ci-qty">
          <button class="qty-btn" onclick="changeQty(${idx},-1)">−</button>
          <div class="ci-count">${item.qty}</div>
          <button class="qty-btn" onclick="changeQty(${idx},1)">+</button>
        </div>
      </div>`).join('')}
    <div class="cart-total">
      <div><div class="ct-label">Jami to'lov</div><div style="font-size:.72rem;color:var(--text2)">${CART.reduce((s,i)=>s+i.qty,0)} ta mahsulot</div></div>
      <div class="ct-amount">${fmt(total)} so'm</div>
    </div>
    <button class="btn-confirm" onclick="confirmSale()">✅ Sotuvni tasdiqlash</button>`;
}

function changeQty(idx, delta) {
  CART[idx].qty += delta;
  if (CART[idx].qty <= 0) CART.splice(idx, 1);
  updateCartBadge();
  renderCart();
}
function clearCart() { CART = []; updateCartBadge(); renderCart(); }

// Sotuvni tasdiqlash — savatdagi mahsulotlarni Firebase ga yuborish
async function confirmSale() {
  if (!CART.length) return;
  const dateKey = todayKey();
  if (!DB.sales[dateKey]) DB.sales[dateKey] = {};
  const saleGroup = { items:[], total:0, timestamp:Date.now() };
  CART.forEach(item => {
    const sid = genId();
    const entry = { name:item.name, emoji:item.emoji, price:item.price, qty:item.qty, category:item.category||'custom', timestamp:Date.now() };
    DB.sales[dateKey][sid] = entry;
    saleGroup.items.push(entry);
    saleGroup.total += item.price * item.qty;
  });
  saveDb();
  // Firebase
  Object.entries(DB.sales[dateKey]).forEach(([sid,entry]) => fbSet(`sales/${dateKey}/${sid}`, entry));
  toast(`✅ Sotuv tasdiqlandi! ${fmt(saleGroup.total)} so'm`);
  CART = []; updateCartBadge();
  renderCart();
}

// ════════════════════════════════════════════════════════
// HISOB — STATISTIKA (Grafik)
// ════════════════════════════════════════════════════════