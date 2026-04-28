// ════════════════════════════════════════════════════════
// SANA HOLATLARI
// ════════════════════════════════════════════════════════
let _statPeriod = '7'; // '7','30','custom'
let _statFrom   = '';  // YYYY-MM-DD
let _statTo     = '';  // YYYY-MM-DD

function statDays() {
  // _statPeriod ga qarab kunlar ro'yxatini qaytaradi
  const today = new Date();
  today.setHours(0,0,0,0);
  const days = [];

  if (_statPeriod === 'custom' && _statFrom && _statTo) {
    let cur = new Date(_statFrom);
    const end = new Date(_statTo);
    while (cur <= end) {
      days.push(cur.toISOString().slice(0,10));
      cur.setDate(cur.getDate()+1);
    }
  } else {
    const n = _statPeriod === '30' ? 29 : 6;
    for (let i = n; i >= 0; i--) {
      const d = new Date(today);
      d.setDate(d.getDate()-i);
      days.push(d.toISOString().slice(0,10));
    }
  }
  return days;
}

function statDateLabel() {
  if (_statPeriod === '7')  return "So'nggi 7 kun";
  if (_statPeriod === '30') return "So'nggi 30 kun";
  if (_statFrom && _statTo) return `${_statFrom} → ${_statTo}`;
  return '';
}

function setStatPeriod(p) {
  if (p === 'custom') {
    const f = document.getElementById('stat-from');
    const t = document.getElementById('stat-to');
    if (f && f.value) _statFrom = f.value;
    if (t && t.value) _statTo   = t.value;
  }
  _statPeriod = p;
  renderStatistika();
}

function applyStatCustom() {
  const f = document.getElementById('stat-from')?.value;
  const t = document.getElementById('stat-to')?.value;
  if (!f || !t) { toast('❌ Ikkala sanani tanlang'); return; }
  if (f > t) { toast('❌ "Dan" sanasi "Gacha" dan katta!'); return; }
  _statFrom = f; _statTo = t;
  renderStatistika();
  setTimeout(()=>{
    const fi=document.getElementById('stat-from');
    const ti=document.getElementById('stat-to');
    if(fi)fi.value=f; if(ti)ti.value=t;
  },10);
}

// ════════════════════════════════════════════════════════
// HISOB — STATISTIKA (Grafik)
// ════════════════════════════════════════════════════════
function renderStatistika() {
  const pg = document.getElementById('pg-statistika');
  const keys = statDays();
  const todayKey2 = new Date().toISOString().slice(0,10);

  const days = keys.map(key => {
    const label = new Date(key).toLocaleDateString('uz-UZ',{day:'2-digit',month:'2-digit'});
    const dayItems = Object.values(DB.sales[key]||{});
    const dayExps  = Object.values(DB.expenses[key]||{});
    const rev  = dayItems.reduce((s,x)=>s+x.price*x.qty, 0);
    const exp  = dayExps.reduce((s,x)=>s+x.price, 0);
    return { key, label, rev, exp, profit:rev-exp, items:dayItems };
  });

  const maxRev    = Math.max(...days.map(d=>d.rev), 1);
  const maxProfit = Math.max(...days.map(d=>Math.abs(d.profit)), 1);
  const BAR_H = 80;
  const showLabel = days.length <= 14; // ko'p bo'lsa label sig'maydi

  // Tanlangan davrdagi mahsulot sotuvi
  const allSales = days.flatMap(d=>d.items);
  const prodCount = {};
  allSales.forEach(s => { prodCount[s.name]=(prodCount[s.name]||0)+s.qty; });
  const sortedProds = Object.entries(prodCount).sort((a,b)=>b[1]-a[1]);

  // Tanlangan davrdagi xom-ashyo chiqimi
  const allExps = days.flatMap(d=>Object.values(DB.expenses[d.key]||{}));
  const ingCount = {};
  allExps.forEach(e => {
    if (!ingCount[e.name]) ingCount[e.name]={emoji:e.emoji,qty:0,total:0,unit:e.unit};
    ingCount[e.name].qty  +=e.qty;
    ingCount[e.name].total+=e.price;
  });

  const totalRev = days.reduce((s,d)=>s+d.rev,0);
  const totalExp = days.reduce((s,d)=>s+d.exp,0);
  const totalPro = totalRev-totalExp;

  pg.innerHTML = `
    <!-- SANA TANLOV -->
    <div style="padding:12px 16px 6px">
      <div style="display:flex;gap:6px;flex-wrap:wrap;margin-bottom:10px">
        ${[['7',"7 kun"],['30',"30 kun"],['custom',"📅 Sana"]]
          .map(([k,l])=>`<button onclick="setStatPeriod('${k}')"
            style="padding:7px 14px;border-radius:100px;border:1.5px solid ${_statPeriod===k?'var(--orange)':'var(--border2)'};
            background:${_statPeriod===k?'rgba(255,107,43,.15)':'transparent'};
            color:${_statPeriod===k?'var(--orange)':'var(--text2)'};font-size:.8rem;font-weight:700">${l}</button>`).join('')}
      </div>
      ${_statPeriod==='custom'?`
        <div style="display:flex;gap:8px;align-items:center;flex-wrap:wrap;background:var(--bg2);border:1px solid var(--border2);border-radius:12px;padding:10px 12px">
          <div style="flex:1;min-width:120px">
            <div style="font-size:.65rem;color:var(--text2);margin-bottom:4px">DAN</div>
            <input type="date" id="stat-from" value="${_statFrom||todayKey2}"
              style="width:100%;background:transparent;border:none;color:var(--text);font-size:.9rem">
          </div>
          <div style="color:var(--border2)">→</div>
          <div style="flex:1;min-width:120px">
            <div style="font-size:.65rem;color:var(--text2);margin-bottom:4px">GACHA</div>
            <input type="date" id="stat-to" value="${_statTo||todayKey2}"
              style="width:100%;background:transparent;border:none;color:var(--text);font-size:.9rem">
          </div>
          <button onclick="applyStatCustom()"
            style="background:var(--orange);border-radius:10px;padding:8px 14px;font-weight:800;color:#fff;font-size:.8rem;white-space:nowrap">✅ Ko'rsatish</button>
        </div>`:
        `<div style="font-size:.7rem;color:var(--text2)">${statDateLabel()} · ${days.length} kun</div>`}
    </div>

    <!-- UMUMIY KARTALAR -->
    <div style="display:grid;grid-template-columns:1fr 1fr 1fr;gap:8px;padding:0 16px 12px">
      <div style="background:var(--bg2);border:1px solid var(--border2);border-radius:12px;padding:10px;text-align:center">
        <div style="font-size:.73rem;color:var(--text2);text-transform:uppercase;margin-bottom:4px">Daromad</div>
        <div style="font-size:.9rem;font-weight:800;color:var(--orange)">${Math.round(totalRev/1000)}K</div>
      </div>
      <div style="background:var(--bg2);border:1px solid var(--border2);border-radius:12px;padding:10px;text-align:center">
        <div style="font-size:.73rem;color:var(--text2);text-transform:uppercase;margin-bottom:4px">Chiqim</div>
        <div style="font-size:.9rem;font-weight:800;color:var(--red)">${Math.round(totalExp/1000)}K</div>
      </div>
      <div style="background:var(--bg2);border:1px solid var(--border2);border-radius:12px;padding:10px;text-align:center">
        <div style="font-size:.73rem;color:var(--text2);text-transform:uppercase;margin-bottom:4px">Foyda</div>
        <div style="font-size:.9rem;font-weight:800;color:${totalPro>=0?'#4ade80':'var(--red)'}">${totalPro>=0?'+':''}${Math.round(totalPro/1000)}K</div>
      </div>
    </div>

    <!-- DAROMAD GRAFIGI -->
    <div style="padding:0 16px 6px;font-size:.75rem;font-weight:800;color:var(--text2);text-transform:uppercase">📊 Daromad grafigi</div>
    <div style="padding:0 16px 16px;overflow-x:auto">
      <div style="background:var(--bg2);border:1px solid var(--border2);border-radius:14px;padding:14px;min-width:${Math.max(days.length*36,280)}px">
        <div style="display:flex;align-items:flex-end;gap:4px;height:${BAR_H+20}px">
          ${days.map(d=>{
            const h=d.rev>0?Math.max(Math.round((d.rev/maxRev)*BAR_H),4):2;
            const isToday=d.key===todayKey2;
            return `<div style="display:flex;flex-direction:column;align-items:center;gap:3px;flex:1;min-width:24px">
              <div style="font-size:.68rem;color:var(--orange);font-weight:800;white-space:nowrap">${d.rev>0?Math.round(d.rev/1000)+'K':''}</div>
              <div onclick="showDayDetail('${d.key}')" style="width:100%;height:${h}px;background:${isToday?'var(--orange)':'rgba(255,107,43,.4)'};border-radius:4px 4px 0 0;cursor:pointer;transition:opacity .15s" title="${d.key}: ${fmt(d.rev)}"></div>
              ${showLabel?`<div style="font-size:.68rem;color:var(--text2);white-space:nowrap">${d.label}</div>`:''}
            </div>`;
          }).join('')}
        </div>
      </div>
    </div>

    <!-- FOYDA GRAFIGI -->
    <div style="padding:0 16px 6px;font-size:.75rem;font-weight:800;color:var(--text2);text-transform:uppercase">💚 Sof foyda grafigi</div>
    <div style="padding:0 16px 16px;overflow-x:auto">
      <div style="background:var(--bg2);border:1px solid var(--border2);border-radius:14px;padding:14px;min-width:${Math.max(days.length*36,280)}px">
        <div style="display:flex;align-items:flex-end;gap:4px;height:${BAR_H+20}px">
          ${days.map(d=>{
            const h=Math.max(Math.round((Math.abs(d.profit)/maxProfit)*BAR_H),2);
            const pos=d.profit>=0;
            return `<div style="display:flex;flex-direction:column;align-items:center;gap:3px;flex:1;min-width:24px">
              <div style="font-size:.68rem;color:${pos?'#4ade80':'var(--red)'};font-weight:800">${d.profit!==0?(pos?'+':'')+Math.round(d.profit/1000)+'K':''}</div>
              <div style="width:100%;height:${h}px;background:${pos?'rgba(34,197,94,.45)':'rgba(239,68,68,.45)'};border-radius:4px 4px 0 0"></div>
              ${showLabel?`<div style="font-size:.68rem;color:var(--text2);white-space:nowrap">${d.label}</div>`:''}
            </div>`;
          }).join('')}
        </div>
      </div>
    </div>

    <!-- MAHSULOTLAR -->
    <div style="padding:0 16px 6px;font-size:.75rem;font-weight:800;color:var(--text2);text-transform:uppercase">🛒 Sotilgan mahsulotlar</div>
    <div style="padding:0 16px 16px">
      ${sortedProds.length===0?'<div class="empty-state"><div class="empty-icon">📭</div><div class="empty-text">Savdo yo\'q</div></div>':
        sortedProds.map(([name,qty])=>{
          const prod=Object.values(DB.products).find(p=>p.name===name);
          const emoji=prod?.emoji||'🍽️';
          const total=allSales.filter(s=>s.name===name).reduce((s,x)=>s+x.price*x.qty,0);
          const pct=Math.round((qty/allSales.reduce((s,x)=>s+x.qty,0))*100)||0;
          return `<div style="display:flex;align-items:center;gap:10px;background:var(--bg2);border:1px solid var(--border2);border-radius:10px;padding:10px 12px;margin-bottom:6px">
            <div style="font-size:1.4rem">${emoji}</div>
            <div style="flex:1">
              <div style="font-size:.85rem;font-weight:700">${name}</div>
              <div style="height:5px;background:var(--border2);border-radius:3px;margin-top:4px">
                <div style="height:100%;width:${pct}%;background:var(--orange);border-radius:3px"></div>
              </div>
            </div>
            <div style="text-align:right;flex-shrink:0">
              <div style="font-size:.9rem;font-weight:800;color:var(--orange)">${qty} ta</div>
              <div style="font-size:.65rem;color:var(--text2)">${fmt(total)}</div>
            </div>
          </div>`;
        }).join('')}
    </div>

    <!-- XOM-ASHYOLAR -->
    <div style="padding:0 16px 6px;font-size:.75rem;font-weight:800;color:var(--text2);text-transform:uppercase">📦 Ketgan xom-ashyolar</div>
    <div style="padding:0 16px 32px">
      ${Object.keys(ingCount).length===0?'<div class="empty-state"><div class="empty-icon">📭</div><div class="empty-text">Chiqim yo\'q</div></div>':
        Object.entries(ingCount).sort((a,b)=>b[1].total-a[1].total).map(([name,v])=>`
          <div style="display:flex;align-items:center;gap:10px;background:var(--bg2);border:1px solid var(--border2);border-radius:10px;padding:10px 12px;margin-bottom:6px">
            <div style="font-size:1.4rem">${v.emoji}</div>
            <div style="flex:1">
              <div style="font-size:.85rem;font-weight:700">${name}</div>
              <div style="font-size:.7rem;color:var(--text2)">${v.qty} ${v.unit}</div>
            </div>
            <div style="font-size:.9rem;font-weight:800;color:var(--red)">−${fmt(v.total)}</div>
          </div>`).join('')}
    </div>`;
}

// Grafikdagi ustunni bosib o'sha kungi batafsil ko'rish
function showDayDetail(dateKey) {
  const sales = Object.values(DB.sales[dateKey]||{});
  const exps  = Object.values(DB.expenses[dateKey]||{});
  const rev   = sales.reduce((s,x)=>s+x.price*x.qty,0);
  const exp   = exps.reduce((s,x)=>s+x.price,0);
  const profit = rev-exp;

  const modal = document.createElement('div');
  modal.style.cssText='position:fixed;inset:0;background:rgba(0,0,0,.8);z-index:9999;display:flex;align-items:flex-end';
  modal.onclick=e=>{if(e.target===modal)modal.remove()};
  modal.innerHTML=`
    <div style="background:#1a1a1a;border:1.5px solid #333;border-radius:18px 18px 0 0;width:100%;max-height:80vh;overflow-y:auto;padding:20px">
      <div style="display:flex;justify-content:space-between;align-items:center;margin-bottom:16px">
        <div style="font-weight:800;font-size:1rem">📅 ${dateKey}</div>
        <button onclick="this.closest('[style]').parentElement.remove()" style="background:#222;border:1px solid #333;border-radius:8px;padding:5px 12px;color:#888">✕</button>
      </div>
      <div style="display:grid;grid-template-columns:1fr 1fr 1fr;gap:8px;margin-bottom:14px">
        <div style="background:#111;border-radius:10px;padding:10px;text-align:center">
          <div style="font-size:.73rem;color:#666;text-transform:uppercase">Daromad</div>
          <div style="font-size:.95rem;font-weight:800;color:var(--orange,#e05a00)">${fmt(rev)}</div>
        </div>
        <div style="background:#111;border-radius:10px;padding:10px;text-align:center">
          <div style="font-size:.73rem;color:#666;text-transform:uppercase">Chiqim</div>
          <div style="font-size:.95rem;font-weight:800;color:#e05050">${fmt(exp)}</div>
        </div>
        <div style="background:#111;border-radius:10px;padding:10px;text-align:center">
          <div style="font-size:.73rem;color:#666;text-transform:uppercase">Foyda</div>
          <div style="font-size:.95rem;font-weight:800;color:${profit>=0?'#4ade80':'#e05050'}">${profit>=0?'+':''}${fmt(profit)}</div>
        </div>
      </div>
      ${sales.length?`<div style="font-size:.75rem;font-weight:800;color:#555;margin-bottom:8px;text-transform:uppercase">Savdolar (${sales.length} ta)</div>
      ${sales.slice().reverse().map(s=>`
        <div style="display:flex;justify-content:space-between;padding:8px 10px;background:#111;border-radius:8px;margin-bottom:4px">
          <span style="font-size:.85rem">${s.emoji||'🍽️'} ${s.name} × ${s.qty}</span>
          <span style="font-size:.85rem;font-weight:700;color:var(--orange,#e05a00)">${fmt(s.price*s.qty)}</span>
        </div>`).join('')}`:'<div style="color:#555;text-align:center;padding:20px">Savdo yo\'q</div>'}
    </div>`;
  document.body.appendChild(modal);
}

// ════════════════════════════════════════════════════════
// Daromad sahifasi uchun alohida holat
let _daromadPeriod = 'today';
let _daromadFrom   = '';
let _daromadTo     = '';

function setPeriod(p) {
  // Custom tanlanganda mavjud input qiymatlarini avval saqlab qo'yamiz
  if (p === 'custom') {
    const f = document.getElementById('dar-from');
    const t = document.getElementById('dar-to');
    if (f && f.value) _daromadFrom = f.value;
    if (t && t.value) _daromadTo   = t.value;
  }
  _daromadPeriod = p;
  renderDaromad();
}

function applyDaromadCustom() {
  const f = document.getElementById('dar-from')?.value;
  const t = document.getElementById('dar-to')?.value;
  if (!f || !t) { toast('❌ Ikkala sanani tanlang'); return; }
  if (f > t)    { toast('❌ "Dan" sanasi "Gacha" dan katta!'); return; }
  _daromadFrom = f; _daromadTo = t;
  renderDaromad();
  setTimeout(()=>{
    const fi=document.getElementById('dar-from');
    const ti=document.getElementById('dar-to');
    if(fi)fi.value=f; if(ti)ti.value=t;
  },10);
}

function renderDaromad() {
  const pg = document.getElementById('pg-daromad');
  const todayStr = todayKey();
  const { sales, expenses } = getSalesExpenses(_daromadPeriod, _daromadFrom, _daromadTo);
  const totalSales = sales.reduce((s,i)=>s+i.price*i.qty, 0);
  const totalExp   = expenses.reduce((s,i)=>s+i.price, 0);
  const profit     = totalSales - totalExp;
  const salesCount = sales.reduce((s,i)=>s+i.qty, 0);

  const periodLabel = {
    today:'Bugun', week:'Hafta', month:'Oy', all:'Barchasi', custom:'Sana tanlandi'
  }[_daromadPeriod]||'';

  pg.innerHTML = `
    <!-- DAVR FILTRI -->
    <div style="padding:12px 16px 8px">
      <div style="display:flex;gap:6px;flex-wrap:wrap;margin-bottom:8px">
        ${[['today','Bugun'],['week','Hafta'],['month','Oy'],['all','Barchasi'],['custom','📅 Sana']]
          .map(([k,l])=>`<button onclick="setPeriod('${k}')"
            style="padding:7px 12px;border-radius:100px;border:1.5px solid ${_daromadPeriod===k?'var(--orange)':'var(--border2)'};
            background:${_daromadPeriod===k?'rgba(255,107,43,.15)':'transparent'};
            color:${_daromadPeriod===k?'var(--orange)':'var(--text2)'};font-size:.78rem;font-weight:700">${l}</button>`).join('')}
      </div>
      ${_daromadPeriod==='custom'?`
        <div style="display:flex;gap:8px;align-items:center;flex-wrap:wrap;background:var(--bg2);border:1px solid var(--border2);border-radius:12px;padding:10px 12px">
          <div style="flex:1;min-width:120px">
            <div style="font-size:.65rem;color:var(--text2);margin-bottom:4px">DAN</div>
            <input type="date" id="dar-from" value="${_daromadFrom||todayStr}"
              style="width:100%;background:transparent;border:none;color:var(--text);font-size:.9rem">
          </div>
          <div style="color:var(--border2)">→</div>
          <div style="flex:1;min-width:120px">
            <div style="font-size:.65rem;color:var(--text2);margin-bottom:4px">GACHA</div>
            <input type="date" id="dar-to" value="${_daromadTo||todayStr}"
              style="width:100%;background:transparent;border:none;color:var(--text);font-size:.9rem">
          </div>
          <button onclick="applyDaromadCustom()"
            style="background:var(--orange);border-radius:10px;padding:8px 14px;font-weight:800;color:#fff;font-size:.8rem;white-space:nowrap">✅ Ko'rsatish</button>
        </div>`:
        _daromadPeriod==='custom'&&_daromadFrom?`<div style="font-size:.7rem;color:var(--text2)">${_daromadFrom} → ${_daromadTo}</div>`:''}
    </div>

    <!-- KARTALAR -->
    <div class="stat-grid">
      <div class="stat-card">
        <div class="sc-icon">💰</div>
        <div class="sc-label">Daromad</div>
        <div class="sc-value sc-orange">${fmt(totalSales)}</div>
        <div class="sc-sub">so'm</div>
      </div>
      <div class="stat-card">
        <div class="sc-icon">📉</div>
        <div class="sc-label">Chiqim</div>
        <div class="sc-value sc-red">${fmt(totalExp)}</div>
        <div class="sc-sub">so'm</div>
      </div>
      <div class="stat-card">
        <div class="sc-icon">📊</div>
        <div class="sc-label">Sof foyda</div>
        <div class="sc-value ${profit>=0?'sc-green':'sc-red'}">${profit>=0?'+':''}${fmt(profit)}</div>
        <div class="sc-sub">so'm</div>
      </div>
      <div class="stat-card">
        <div class="sc-icon">🛒</div>
        <div class="sc-label">Savdolar</div>
        <div class="sc-value sc-blue">${salesCount}</div>
        <div class="sc-sub">ta mahsulot</div>
      </div>
    </div>
    <div class="section-title">So'nggi savdolar</div>
    ${sales.length === 0 ? '<div class="empty-state"><div class="empty-icon">📭</div><div class="empty-text">Savdo yo\'q</div></div>' :
      sales.slice().reverse().slice(0,50).map(s=>`
        <div class="sale-row fade-up">
          <div class="sr-emoji">${s.emoji||'🍽️'}</div>
          <div class="sr-info">
            <div class="sr-name">${s.name}</div>
            <div class="sr-time">${new Date(s.timestamp).toLocaleDateString('uz-UZ',{day:'2-digit',month:'2-digit'})} ${new Date(s.timestamp).toLocaleTimeString('uz-UZ',{hour:'2-digit',minute:'2-digit'})}</div>
          </div>
          <div style="text-align:right;flex-shrink:0">
            <div class="sr-amount">${fmt(s.price*s.qty)}</div>
            <div class="sr-qty">${s.qty} ta × ${fmt(s.price)}</div>
          </div>
        </div>`).join('')}`;
}

// Daromad va chiqimlarni davr bo'yicha hisoblash
function getSalesExpenses(period, fromDate='', toDate='') {
  const today = todayKey();
  const now   = new Date();
  now.setHours(23,59,59,999);
  let sales = [], expenses = [];

  Object.entries(DB.sales).forEach(([dateStr, items]) => {
    const d = new Date(dateStr);
    let ok = false;
    if (period === 'today')   ok = dateStr === today;
    else if (period === 'week')   ok = (now - d) / 86400000 <= 7;
    else if (period === 'month')  ok = d.getMonth()===now.getMonth() && d.getFullYear()===now.getFullYear();
    else if (period === 'custom') ok = fromDate && toDate && dateStr >= fromDate && dateStr <= toDate;
    else ok = true;
    if (ok) sales.push(...Object.values(items));
  });

  Object.entries(DB.expenses).forEach(([dateStr, items]) => {
    const d = new Date(dateStr);
    let ok = false;
    if (period === 'today')   ok = dateStr === today;
    else if (period === 'week')   ok = (now - d) / 86400000 <= 7;
    else if (period === 'month')  ok = d.getMonth()===now.getMonth() && d.getFullYear()===now.getFullYear();
    else if (period === 'custom') ok = fromDate && toDate && dateStr >= fromDate && dateStr <= toDate;
    else ok = true;
    if (ok) expenses.push(...Object.values(items));
  });

  return { sales, expenses };
}

// ════════════════════════════════════════════════════════
// HISOB — CHIQIM
// ════════════════════════════════════════════════════════
// Chiqim sahifasini chizish — xom-ashyolar va bugungi chiqimlar
function renderChiqim() {
  const pg = document.getElementById('pg-chiqim');
  const ings = Object.entries(DB.ingredients);
  const today = todayKey();
  const todayExps = Object.entries(DB.expenses[today]||{});

  pg.innerHTML = `
    <div class="section-title">Mahsulot tanlang</div>
    <div class="ing-grid">
      ${ings.map(([id,ing])=>`
        <button class="ing-card fade-up" onclick="openExpenseModal('${id}')">
          <div class="ing-emoji">${ing.emoji||'📦'}</div>
          <div class="ing-name">${ing.name}</div>
          <div class="ing-unit">${ing.unit||''}</div>
        </button>`).join('')}
    </div>
    <div class="section-title">Bugungi chiqimlar</div>
    ${todayExps.length === 0 ? '<div class="empty-state"><div class="empty-icon">📭</div><div class="empty-text">Chiqim yo\'q</div></div>' :
      todayExps.map(([eid,e])=>`
        <div class="exp-row fade-up">
          <div class="sr-emoji">${e.emoji||'📦'}</div>
          <div class="sr-info" style="flex:1">
            <div class="sr-name">${e.name}</div>
            <div class="sr-time">${e.qty} ${e.unit||''}${e.unit?' ×':' —'} ${fmt(e.pricePerUnit||e.price)} so'm</div>
          </div>
          <div style="text-align:right;flex-shrink:0;margin-right:8px">
            <div class="sr-amount sc-red" style="color:var(--red)">${fmt(e.price)}</div>
          </div>
          <button class="er-del" onclick="deleteExpense('${eid}')">🗑️</button>
        </div>`).join('')}`;
}

function openExpenseModal(ingId) {
  _currentExpIngId = ingId;
  const ing = DB.ingredients[ingId];
  if (!ing) return;
  document.getElementById('em-prod-name').textContent = ing.emoji + ' ' + ing.name + (ing.unit ? ' (' + ing.unit + ')' : '');
  document.getElementById('em-qty').value   = '';
  // Oldingi narxni avtomatik to'ldirish
  document.getElementById('em-price').value = ing.lastPrice || '';
  document.getElementById('expense-modal').classList.add('show');
}
function closeExpenseModal() { document.getElementById('expense-modal').classList.remove('show'); }
function setEMPrice(p) { document.getElementById('em-price').value = p; }

async function saveExpense() {
  const ing   = DB.ingredients[_currentExpIngId];
  if (!ing) return;
  const qty   = parseFloat(document.getElementById('em-qty').value) || 1;
  const price = parseInt(document.getElementById('em-price').value);
  if (!price || price <= 0) { toast('❌ Narx kiriting!'); return; }
  // Narxni keyingi kiritish uchun saqlash
  DB.ingredients[_currentExpIngId].lastPrice = price;
  await fbSet(`ingredients/${_currentExpIngId}/lastPrice`, price);
  const dateKey = todayKey();
  if (!DB.expenses[dateKey]) DB.expenses[dateKey] = {};
  const eid   = genId();
  const entry = { name:ing.name, emoji:ing.emoji||'📦', qty, pricePerUnit:price, price:price*qty, unit:ing.unit||'', timestamp:Date.now() };
  DB.expenses[dateKey][eid] = entry;
  saveDb();
  await fbSet(`expenses/${dateKey}/${eid}`, entry);
  toast('✅ ' + ing.name + ' — ' + fmt(price*qty) + ' so\'m saqlandi!');
  closeExpenseModal();
  renderChiqim();
}

async function deleteExpense(eid) {
  const dateKey = todayKey();
  if (DB.expenses[dateKey]) delete DB.expenses[dateKey][eid];
  saveDb();
  await fbDel(`expenses/${dateKey}/${eid}`);
  toast('🗑️ O\'chirildi');
  renderChiqim();
}

// ════════════════════════════════════════════════════════
// HISOB — MAHSULOTLAR
// ════════════════════════════════════════════════════════
let _newVariants = [];

// Mahsulotlar sahifasi — taomlar va xom-ashyolarni boshqarish
function renderMahsulot() {
  // Creator uchun alohida kuchli Edit paneli
  if (window._isCreator) { renderCreatorEditFull(); return; }

  const pg = document.getElementById('pg-mahsulot');
  const cats = Object.entries(DB.categories);
  const ings  = Object.entries(DB.ingredients);
  const prods = Object.entries(DB.products);

  pg.innerHTML = `
    <!-- ADD PRODUCT -->
    <div class="add-form">
      <div class="add-form-title">➕ Yangi taom qo'shish</div>
      <div class="frow">
        <input class="finp finp-emoji" id="np-emoji" placeholder="🍽️">
        <input class="finp" id="np-name" placeholder="Taom nomi">
      </div>
      <div class="frow">
        <select class="finp" id="np-cat" style="flex:1">
          ${cats.map(([id,c])=>`<option value="${id}">${c.emoji} ${c.name}</option>`).join('')}
        </select>
      </div>
      <div class="qe-label" style="margin-bottom:6px">Narxlar (bir nechta bo'lishi mumkin)</div>
      <div class="price-tags" id="np-price-tags"></div>
      <div class="frow">
        <input class="finp" type="number" id="np-price" placeholder="Narx (so'm)">
        <button class="btn-add" onclick="addVariant()">+ Narx</button>
      </div>
      <button class="btn-add" style="width:100%;margin-top:8px" onclick="saveProduct()">✅ Saqlash</button>
    </div>

    <!-- PRODUCTS LIST -->
    <div class="section-title">Taomlar ro'yxati</div>
    ${prods.length===0?'<div class="empty-state"><div class="empty-icon">📭</div><div class="empty-text">Taom yo\'q</div></div>':
      prods.map(([id,p])=>`
        <div class="prod-list-item fade-up">
          <div class="pli-emoji">${p.emoji||'🍽️'}</div>
          <div class="pli-info">
            <div class="pli-name">${p.name}</div>
            <div class="pli-cat">${DB.categories[p.category]?.emoji||''} ${DB.categories[p.category]?.name||p.category}</div>
            <div class="pli-prices">${(p.variants||[]).map(v=>fmt(v)).join(' / ')} so'm</div>
          </div>
          <div style="display:flex;gap:4px">
            <button class="er-del" style="background:rgba(59,130,246,.1);border-color:rgba(59,130,246,.3);color:var(--blue)" onclick="editProduct('${id}')">✏️</button>
            <button class="pli-del" onclick="deleteProduct('${id}')">🗑️</button>
          </div>
        </div>`).join('')}

    <!-- ADD INGREDIENT -->
    <div class="add-form" style="margin-top:16px">
      <div class="add-form-title">➕ Yangi xom-ashyo (chiqim uchun)</div>
      <div class="frow">
        <input class="finp finp-emoji" id="ni-emoji" placeholder="📦">
        <input class="finp" id="ni-name" placeholder="Nomi">
        <input class="finp" id="ni-unit" placeholder="Birlik (kg, l)" style="flex:.6">
      </div>
      <div class="frow">
        <input class="finp" type="number" id="ni-price" placeholder="Joriy narx (so'm, ixtiyoriy)">
      </div>
      <button class="btn-add" style="width:100%" onclick="saveIngredient()">✅ Saqlash</button>
    </div>

    <!-- INGREDIENT LIST -->
    <div class="section-title">Xom-ashyolar</div>
    ${ings.length===0?'<div class="empty-state"><div class="empty-icon">📭</div><div class="empty-text">Xom-ashyo yo\'q</div></div>':
      ings.map(([id,ing])=>`
        <div class="prod-list-item fade-up">
          <div class="pli-emoji">${ing.emoji||'📦'}</div>
          <div class="pli-info">
            <div class="pli-name">${ing.name}</div>
            <div class="pli-cat">Birlik: ${ing.unit||'—'}</div>
          </div>
          <button class="pli-del" onclick="deleteIngredient('${id}')">🗑️</button>
        </div>`).join('')}`;

  renderVariantTags();
}

function addVariant() {
  const v = parseInt(document.getElementById('np-price').value);
  if (!v || v <= 0) { toast('❌ Narx kiriting!'); return; }
  _newVariants.push(v); _newVariants = [...new Set(_newVariants)].sort((a,b)=>a-b);
  document.getElementById('np-price').value = '';
  renderVariantTags();
}
function removeVariant(v) { _newVariants = _newVariants.filter(x=>x!==v); renderVariantTags(); }
function renderVariantTags() {
  const el = document.getElementById('np-price-tags');
  if (!el) return;
  el.innerHTML = _newVariants.map(v=>`<span class="ptag">${fmt(v)} so'm<button onclick="removeVariant(${v})">✕</button></span>`).join('');
}

async function saveProduct() {
  const emoji = document.getElementById('np-emoji').value.trim() || '🍽️';
  const name  = document.getElementById('np-name').value.trim();
  const cat   = document.getElementById('np-cat').value;
  if (!name) { toast('❌ Nom kiriting!'); return; }
  if (!_newVariants.length) { toast('❌ Kamida 1 ta narx!'); return; }
  const id = genId();
  DB.products[id] = { name, emoji, category:cat, variants:_newVariants };
  saveDb();
  await fbSet(`products/${id}`, DB.products[id]);
  _newVariants = [];
  toast('✅ Saqlandi!');
  renderMahsulot();
  renderSavdoMenu();
}

// Mahsulotni tahrirlash — variant picker uslubida inline sheet
function editProduct(id) {
  const p = DB.products[id];
  if (!p) return;
  // Mavjud edit sheetni tozalash
  const old = document.getElementById('edit-sheet');
  if (old) old.remove();
  const sheet = document.createElement('div');
  sheet.id = 'edit-sheet';
  sheet.style.cssText = 'position:fixed;inset:0;background:rgba(0,0,0,.75);backdrop-filter:blur(6px);z-index:200;display:flex;align-items:flex-end;justify-content:center';
  sheet.innerHTML = `<div style="background:var(--bg1);border-radius:24px 24px 0 0;padding:20px 16px 32px;width:100%;max-width:480px">
    <div style="font-size:.95rem;font-weight:800;margin-bottom:14px">✏️ ${p.emoji} ${p.name} — tahrirlash</div>
    <div style="font-size:.7rem;color:var(--text2);text-transform:uppercase;letter-spacing:.5px;margin-bottom:6px">Nomi</div>
    <div style="display:flex;gap:6px;margin-bottom:12px">
      <input id="ep-emoji" value="${p.emoji||'🍽️'}" style="width:50px;background:var(--bg3);border:1.5px solid var(--border2);border-radius:8px;padding:8px;color:var(--text);font-size:1.2rem;text-align:center">
      <input id="ep-name" value="${p.name}" style="flex:1;background:var(--bg3);border:1.5px solid var(--border2);border-radius:8px;padding:8px;color:var(--text);font-size:.9rem">
    </div>
    <div style="font-size:.7rem;color:var(--text2);text-transform:uppercase;letter-spacing:.5px;margin-bottom:6px">Narxlar</div>
    ${(p.variants||[]).map((v,i)=>`
      <div style="display:flex;gap:6px;margin-bottom:6px">
        <input type="number" id="ep-v${i}" value="${v}" style="flex:1;background:var(--bg3);border:1.5px solid var(--border2);border-radius:8px;padding:8px;color:var(--text);font-size:1rem">
        <button onclick="this.parentElement.remove()" style="background:rgba(239,68,68,.15);border:1px solid rgba(239,68,68,.3);color:var(--red);border-radius:8px;padding:8px 12px;font-size:.85rem">✕</button>
      </div>`).join('')}
    <div id="ep-variants-wrap"></div>
    <button onclick="addEPVariant()" style="width:100%;padding:9px;background:var(--bg3);border:1.5px dashed var(--border2);border-radius:8px;color:var(--text2);font-size:.85rem;margin-bottom:12px">+ Narx qo'shish</button>
    <button onclick="saveEditProduct('${id}', ${p.variants?.length||0})" style="width:100%;padding:13px;background:linear-gradient(135deg,var(--orange),var(--amber));border-radius:12px;font-size:.9rem;font-weight:800;color:#fff;margin-bottom:8px">✅ Saqlash</button>
    <button onclick="document.getElementById('edit-sheet').remove()" style="width:100%;padding:11px;background:var(--bg3);border-radius:10px;font-size:.85rem;font-weight:700;color:var(--text2)">Bekor qilish</button>
  </div>`;
  document.body.appendChild(sheet);
}

let _epExtraVariants = [];
function addEPVariant() {
  _epExtraVariants.push(Date.now());
  const wrap = document.getElementById('ep-variants-wrap');
  if (!wrap) return;
  const div = document.createElement('div');
  div.style.cssText = 'display:flex;gap:6px;margin-bottom:6px';
  div.innerHTML = `<input type="number" placeholder="Yangi narx" style="flex:1;background:var(--bg3);border:1.5px solid var(--border2);border-radius:8px;padding:8px;color:var(--text);font-size:1rem">
    <button onclick="this.parentElement.remove()" style="background:rgba(239,68,68,.15);border:1px solid rgba(239,68,68,.3);color:var(--red);border-radius:8px;padding:8px 12px">✕</button>`;
  wrap.appendChild(div);
}

async function saveEditProduct(id, origCount) {
  const emoji = document.getElementById('ep-emoji')?.value.trim() || '🍽️';
  const name  = document.getElementById('ep-name')?.value.trim();
  if (!name) { toast('❌ Nom kiriting!'); return; }
  const variants = [];
  for (let i=0; i<origCount; i++) {
    const el = document.getElementById('ep-v'+i);
    if (el && el.closest('body') && parseInt(el.value) > 0) variants.push(parseInt(el.value));
  }
  // Qo'shimcha narxlar
  document.querySelectorAll('#ep-variants-wrap input').forEach(el => {
    if (parseInt(el.value) > 0) variants.push(parseInt(el.value));
  });
  const uniqueVariants = [...new Set(variants)].sort((a,b)=>a-b);
  if (!uniqueVariants.length) { toast('❌ Kamida 1 narx!'); return; }
  DB.products[id] = { ...DB.products[id], name, emoji, variants:uniqueVariants };
  saveDb();
  await fbSet('products/' + id, DB.products[id]);
  document.getElementById('edit-sheet')?.remove();
  toast('✅ Mahsulot yangilandi!');
  renderMahsulot(); renderSavdoMenu();
}

async function deleteProduct(id) {
  delete DB.products[id]; saveDb();
  await fbDel(`products/${id}`);
  toast('🗑️ O\'chirildi'); renderMahsulot();
}

async function saveIngredient() {
  const emoji = document.getElementById('ni-emoji').value.trim() || '📦';
  const name  = document.getElementById('ni-name').value.trim();
  const unit  = document.getElementById('ni-unit').value.trim();
  const price = parseInt(document.getElementById('ni-price').value) || 0;
  if (!name) { toast('❌ Nom kiriting!'); return; }
  const id = genId();
  DB.ingredients[id] = { name, emoji, unit, lastPrice: price };
  saveDb();
  await fbSet(`ingredients/${id}`, DB.ingredients[id]);
  toast('✅ Saqlandi!'); renderMahsulot();
}

async function deleteIngredient(id) {
  const ingName = DB.ingredients[id]?.name || '';
  // Tegishli barcha chiqim yozuvlarini o'chirish
  for (const dateKey of Object.keys(DB.expenses)) {
    for (const [eid, exp] of Object.entries(DB.expenses[dateKey] || {})) {
      if (exp.name === ingName) {
        delete DB.expenses[dateKey][eid];
        await fbDel(`expenses/${dateKey}/${eid}`);
      }
    }
  }
  delete DB.ingredients[id];
  saveDb();
  await fbDel(`ingredients/${id}`);
  toast('🗑️ O\'chirildi'); renderMahsulot(); renderChiqim();
}


// ════════════════════════════════════════════════════════
// CREATOR — TO'LIQ EDIT PANELI (✏️ Edit tab)
// ════════════════════════════════════════════════════════
// Stub — sozlama sahifasi creator uchun ishlatilmaydi, lekin xatoliksiz chaqiriladi
function renderCreatorEdit() {}

// Faol bo'lim holati
let _crEditTab = 'products'; // 'categories'|'products'|'ingredients'|'system'

function renderCreatorEditFull() {
  const pg = document.getElementById('pg-mahsulot');
  const cats  = Object.entries(DB.categories).sort((a,b)=>(a[1].order||0)-(b[1].order||0));
  const prods = Object.entries(DB.products);
  const ings  = Object.entries(DB.ingredients);

  const tabs = [
    {key:'products',    icon:'🍽️', label:'Taomlar'},
    {key:'categories',  icon:'📂', label:'Kategoriyalar'},
    {key:'ingredients', icon:'📦', label:'Xom-ashyo'},
    {key:'system',      icon:'⚙️', label:'Tizim'},
  ];

  pg.innerHTML = `
    <!-- TAB BAR -->
    <div style="display:flex;gap:6px;padding:12px 16px 0;overflow-x:auto;scrollbar-width:none">
      ${tabs.map(t=>`
        <button onclick="_crEditTab='${t.key}';renderCreatorEditFull()"
          style="flex-shrink:0;padding:8px 14px;border-radius:100px;
          background:${_crEditTab===t.key?'var(--orange)':'var(--bg2)'};
          border:1.5px solid ${_crEditTab===t.key?'var(--orange)':'var(--border2)'};
          color:${_crEditTab===t.key?'#fff':'var(--text2)'};font-size:.8rem;font-weight:800">
          ${t.icon} ${t.label}
        </button>`).join('')}
    </div>

    ${_crEditTab==='products'    ? _crEditProducts(prods, cats) : ''}
    ${_crEditTab==='categories'  ? _crEditCategories(cats)      : ''}
    ${_crEditTab==='ingredients' ? _crEditIngredients(ings)     : ''}
    ${_crEditTab==='system'      ? _crEditSystem()              : ''}
  `;

  // Yangi mahsulot narx teglarini chizish
  if (_crEditTab==='products') renderVariantTags();
}

// ── TAOMLAR ──────────────────────────────────────────────
function _crEditProducts(prods, cats) {
  return `
    <!-- YANGI TAOM -->
    <div style="margin:12px 16px 0;background:var(--bg2);border:1.5px dashed rgba(255,170,0,.4);border-radius:16px;padding:16px">
      <div style="font-size:.7rem;font-weight:900;color:var(--amber);text-transform:uppercase;letter-spacing:1.5px;margin-bottom:12px">➕ Yangi taom qo'shish</div>
      <div style="display:flex;gap:6px;margin-bottom:8px">
        <input class="finp finp-emoji" id="np-emoji" placeholder="🍽️" style="width:50px">
        <input class="finp" id="np-name" placeholder="Taom nomi" style="flex:1">
      </div>
      <select class="finp" id="np-cat" style="width:100%;margin-bottom:8px">
        ${cats.map(([id,c])=>`<option value="${id}">${c.emoji} ${c.name}</option>`).join('')}
      </select>
      <div style="font-size:.65rem;color:var(--text2);margin-bottom:4px;text-transform:uppercase;font-weight:700">Narxlar</div>
      <div class="price-tags" id="np-price-tags" style="margin-bottom:6px"></div>
      <div style="display:flex;gap:6px;margin-bottom:10px">
        <input class="finp" type="number" id="np-price" placeholder="Narx qo'shing (so'm)" style="flex:1">
        <button onclick="addVariant()" style="background:var(--bg3);border:1.5px solid var(--border2);border-radius:10px;padding:9px 14px;color:var(--text);font-weight:800">+</button>
      </div>
      <button onclick="saveProduct()" style="width:100%;padding:12px;background:linear-gradient(135deg,var(--amber),var(--orange));border-radius:12px;font-weight:900;color:#000;font-size:.9rem">✅ Saqlash</button>
    </div>

    <!-- MAVJUD TAOMLAR -->
    <div style="padding:12px 16px 0;font-size:.65rem;font-weight:900;color:var(--amber);text-transform:uppercase;letter-spacing:1.5px">${prods.length} ta taom — barchasini tahrirlang</div>
    <div style="padding:8px 16px 24px;display:flex;flex-direction:column;gap:10px">
      ${prods.length===0?'<div class="empty-state"><div class="empty-icon">📭</div><div class="empty-text">Taom yo\'q</div></div>':
        prods.map(([id,p])=>`
          <div style="background:var(--bg2);border:1px solid var(--border2);border-radius:14px;padding:14px">
            <!-- Nomi + emoji -->
            <div style="display:flex;gap:6px;margin-bottom:8px;align-items:center">
              <input id="cre-pe-${id}" value="${p.emoji||'🍽️'}"
                style="width:46px;background:var(--bg3);border:1.5px solid var(--border2);border-radius:8px;padding:8px;color:var(--text);text-align:center;font-size:1.2rem">
              <input id="cre-pn-${id}" value="${p.name}"
                style="flex:1;background:var(--bg3);border:1.5px solid var(--border2);border-radius:8px;padding:9px 10px;color:var(--text);font-size:.88rem">
              <button onclick="crDelProd('${id}')" style="background:rgba(239,68,68,.12);border:1px solid rgba(239,68,68,.3);border-radius:8px;padding:8px 10px;color:var(--red)">🗑️</button>
            </div>
            <!-- Kategoriya -->
            <select id="cre-pc-${id}"
              style="width:100%;background:var(--bg3);border:1.5px solid var(--border2);border-radius:8px;padding:8px 10px;color:var(--text);font-size:.82rem;margin-bottom:8px">
              ${cats.map(([cid,c])=>`<option value="${cid}" ${p.category===cid?'selected':''}>${c.emoji} ${c.name}</option>`).join('')}
            </select>
            <!-- Narxlar -->
            <div style="font-size:.72rem;color:var(--text2);margin-bottom:4px;font-weight:700;text-transform:uppercase">Narxlar (vergul bilan ajrating)</div>
            <div style="display:flex;gap:6px">
              <input id="cre-pv-${id}" value="${(p.variants||[]).join(', ')}"
                style="flex:1;background:var(--bg3);border:1.5px solid var(--border2);border-radius:8px;padding:9px 10px;color:var(--amber);font-size:.9rem;font-weight:700"
                placeholder="15000, 20000, 25000">
              <button onclick="crSaveFullProd('${id}')"
                style="background:var(--orange);border-radius:8px;padding:8px 14px;color:#fff;font-weight:900;font-size:.82rem;white-space:nowrap">✅ Saqlash</button>
            </div>
          </div>`).join('')}
    </div>`;
}

// ── KATEGORIYALAR ─────────────────────────────────────────
function _crEditCategories(cats) {
  return `
    <!-- YANGI KATEGORIYA -->
    <div style="margin:12px 16px 0;background:var(--bg2);border:1.5px dashed rgba(255,170,0,.4);border-radius:16px;padding:16px">
      <div style="font-size:.7rem;font-weight:900;color:var(--amber);text-transform:uppercase;letter-spacing:1.5px;margin-bottom:12px">➕ Yangi kategoriya</div>
      <div style="display:flex;gap:6px;margin-bottom:10px">
        <input class="finp finp-emoji" id="nc-emoji" placeholder="🍕" style="width:50px">
        <input class="finp" id="nc-name" placeholder="Kategoriya nomi" style="flex:1">
      </div>
      <button onclick="crAddCategory()" style="width:100%;padding:13px;background:linear-gradient(135deg,var(--amber),var(--orange));border-radius:12px;font-weight:900;color:#000;font-size:.9rem;display:flex;align-items:center;justify-content:center;gap:8px">
        <span>✅</span><span>Saqlash</span>
      </button>
    </div>

    <!-- MAVJUD KATEGORIYALAR -->
    <div style="padding:12px 16px 0;font-size:.65rem;font-weight:900;color:var(--amber);text-transform:uppercase;letter-spacing:1.5px">${cats.length} ta kategoriya</div>
    <div style="padding:8px 16px 24px;display:flex;flex-direction:column;gap:8px">
      ${cats.length===0?'<div class="empty-state"><div class="empty-icon">📭</div><div class="empty-text">Kategoriya yo\'q</div></div>':
        cats.map(([id,c],idx)=>`
          <div style="background:var(--bg2);border:1px solid var(--border2);border-radius:12px;padding:12px;display:flex;gap:6px;align-items:center">
            <input id="cre-ce-${id}" value="${c.emoji||'🍽️'}"
              style="width:46px;background:var(--bg3);border:1.5px solid var(--border2);border-radius:8px;padding:8px;color:var(--text);text-align:center;font-size:1.1rem">
            <input id="cre-cn-${id}" value="${c.name}"
              style="flex:1;background:var(--bg3);border:1.5px solid var(--border2);border-radius:8px;padding:9px 10px;color:var(--text);font-size:.88rem">
            <button onclick="crSaveCategory('${id}')"
              style="background:var(--orange);border-radius:8px;padding:8px 12px;color:#fff;font-weight:900;font-size:.75rem">✅</button>
            <button onclick="crDelCategory('${id}')"
              style="background:rgba(239,68,68,.12);border:1px solid rgba(239,68,68,.3);border-radius:8px;padding:8px 10px;color:var(--red)">🗑️</button>
          </div>`).join('')}
    </div>`;
}

// ── XOM-ASHYOLAR ──────────────────────────────────────────
function _crEditIngredients(ings) {
  return `
    <!-- YANGI XOM-ASHYO -->
    <div style="margin:12px 16px 0;background:var(--bg2);border:1.5px dashed rgba(255,170,0,.4);border-radius:16px;padding:16px">
      <div style="font-size:.7rem;font-weight:900;color:var(--amber);text-transform:uppercase;letter-spacing:1.5px;margin-bottom:12px">➕ Yangi xom-ashyo</div>
      <div style="display:flex;gap:6px;margin-bottom:8px">
        <input class="finp finp-emoji" id="ni-emoji" placeholder="📦" style="width:50px">
        <input class="finp" id="ni-name" placeholder="Nomi" style="flex:1">
        <input class="finp" id="ni-unit" placeholder="Birlik" style="width:70px">
      </div>
      <button onclick="saveIngredient()" style="width:100%;padding:12px;background:linear-gradient(135deg,var(--amber),var(--orange));border-radius:12px;font-weight:900;color:#000;font-size:.9rem">✅ Qo'shish</button>
    </div>

    <!-- MAVJUD XOM-ASHYOLAR -->
    <div style="padding:12px 16px 0;font-size:.65rem;font-weight:900;color:var(--amber);text-transform:uppercase;letter-spacing:1.5px">${ings.length} ta xom-ashyo</div>
    <div style="padding:8px 16px 24px;display:flex;flex-direction:column;gap:8px">
      ${ings.length===0?'<div class="empty-state"><div class="empty-icon">📭</div><div class="empty-text">Xom-ashyo yo\'q</div></div>':
        ings.map(([id,ing])=>`
          <div style="background:var(--bg2);border:1px solid var(--border2);border-radius:12px;padding:12px;display:flex;gap:6px;align-items:center">
            <input id="cre-ie-${id}" value="${ing.emoji||'📦'}"
              style="width:46px;background:var(--bg3);border:1.5px solid var(--border2);border-radius:8px;padding:8px;color:var(--text);text-align:center;font-size:1.1rem">
            <input id="cre-in-${id}" value="${ing.name}"
              style="flex:1;background:var(--bg3);border:1.5px solid var(--border2);border-radius:8px;padding:9px 10px;color:var(--text);font-size:.85rem">
            <input id="cre-iu-${id}" value="${ing.unit||''}"
              style="width:65px;background:var(--bg3);border:1.5px solid var(--border2);border-radius:8px;padding:9px 8px;color:var(--text2);font-size:.8rem;text-align:center"
              placeholder="birlik">
            <button onclick="crSaveIngredient('${id}')"
              style="background:var(--orange);border-radius:8px;padding:8px 12px;color:#fff;font-weight:900;font-size:.75rem">✅</button>
            <button onclick="deleteIngredient('${id}')"
              style="background:rgba(239,68,68,.12);border:1px solid rgba(239,68,68,.3);border-radius:8px;padding:8px 10px;color:var(--red)">🗑️</button>
          </div>`).join('')}
    </div>`;
}

// ── TIZIM ─────────────────────────────────────────────────
function _crEditSystem() {
  const bgTheme = localStorage.getItem('ff_bg_theme')||'neonrain';
  return `
    <div style="padding:12px 16px 24px;display:flex;flex-direction:column;gap:12px">

      <!-- Versiya -->
      <div style="background:var(--bg2);border:1px solid var(--border2);border-radius:14px;padding:14px">
        <div style="font-size:.65rem;font-weight:900;color:var(--amber);text-transform:uppercase;letter-spacing:1.5px;margin-bottom:12px">📦 Ilova versiyasi</div>
        <div style="display:flex;gap:6px;align-items:center">
          <input id="cre-ver" value="${APP_VERSION||'1.0.0'}"
            style="flex:1;background:var(--bg3);border:1.5px solid var(--border2);border-radius:10px;padding:10px;color:var(--amber);font-size:.95rem;font-weight:800">
          <button onclick="crSysVersion()" style="background:var(--orange);border-radius:10px;padding:10px 14px;color:#fff;font-weight:900">✅</button>
        </div>
        <div style="font-size:.65rem;color:var(--text3);margin-top:6px">Versiyani o'zgartirsangiz — foydalanuvchilarga yangilash so'rovi chiqadi</div>
      </div>

      <!-- App nomi -->
      <div style="background:var(--bg2);border:1px solid var(--border2);border-radius:14px;padding:14px">
        <div style="font-size:.65rem;font-weight:900;color:var(--amber);text-transform:uppercase;letter-spacing:1.5px;margin-bottom:12px">🏷️ App nomi va matni</div>
        <div style="margin-bottom:8px">
          <div style="font-size:.74rem;color:var(--text2);margin-bottom:4px;font-weight:700">Brend nomi (header + login)</div>
          <div style="display:flex;gap:6px">
            <input id="cre-brand" value="${CFG.brandName||'FastFood CRM'}"
              style="flex:1;background:var(--bg3);border:1.5px solid var(--border2);border-radius:10px;padding:10px;color:var(--text);font-size:.9rem">
            <button onclick="crSysBrand()" style="background:var(--orange);border-radius:10px;padding:10px 14px;color:#fff;font-weight:900">✅</button>
          </div>
        </div>
        <div style="font-size:.74rem;color:var(--text2);margin-bottom:4px;font-weight:700">Login sahifa tagline matni</div>
        <div style="display:flex;gap:6px">
          <input id="cre-tagline" value="${CFG.loginTagline||'Kirish rejimini tanlang'}"
            style="flex:1;background:var(--bg3);border:1.5px solid var(--border2);border-radius:10px;padding:10px;color:var(--text);font-size:.88rem">
          <button onclick="crSysTagline()" style="background:var(--orange);border-radius:10px;padding:10px 14px;color:#fff;font-weight:900">✅</button>
        </div>
      </div>

      <!-- PINlar -->
      <div style="background:var(--bg2);border:1px solid var(--border2);border-radius:14px;padding:14px">
        <div style="font-size:.65rem;font-weight:900;color:var(--amber);text-transform:uppercase;letter-spacing:1.5px;margin-bottom:12px">🔐 PIN kodlar</div>
        <div style="display:grid;grid-template-columns:1fr 1fr;gap:8px;margin-bottom:8px">
          <div>
            <div style="font-size:.6rem;color:var(--text2);margin-bottom:4px;font-weight:700">🛒 Savdo PIN</div>
            <input id="cre-spin" type="number" maxlength="4" value="${CFG.salesPin}"
              style="width:100%;background:var(--bg3);border:1.5px solid var(--border2);border-radius:10px;padding:10px;color:var(--text);font-size:1rem;text-align:center">
          </div>
          <div>
            <div style="font-size:.6rem;color:var(--text2);margin-bottom:4px;font-weight:700">📊 Manager PIN</div>
            <input id="cre-apin" type="number" maxlength="4" value="${CFG.adminPin}"
              style="width:100%;background:var(--bg3);border:1.5px solid var(--border2);border-radius:10px;padding:10px;color:var(--text);font-size:1rem;text-align:center">
          </div>
        </div>
        <div style="margin-bottom:10px">
          <div style="font-size:.6rem;color:var(--text2);margin-bottom:4px;font-weight:700">🔑 Creator maxfiy kodi</div>
          <input id="cre-ccode" value="${CFG.creatorCode||'sara'}"
            style="width:100%;background:var(--bg3);border:1.5px solid rgba(255,170,0,.4);border-radius:10px;padding:10px;color:var(--amber);font-size:.9rem;font-weight:700">
        </div>
        <button onclick="crSysPins()" style="width:100%;padding:12px;background:var(--orange);border-radius:12px;font-weight:900;color:#fff">💾 PIN larni saqlash</button>
      </div>

      <!-- Firebase -->
      <div style="background:var(--bg2);border:1px solid var(--border2);border-radius:14px;padding:14px">
        <div style="font-size:.65rem;font-weight:900;color:var(--amber);text-transform:uppercase;letter-spacing:1.5px;margin-bottom:10px">🔥 Firebase</div>
        <div style="font-size:.6rem;color:var(--text2);margin-bottom:4px;font-weight:700">Database URL</div>
        <div style="display:flex;gap:6px;margin-bottom:10px">
          <input id="cre-db" value="${CFG.dbUrl}"
            style="flex:1;background:var(--bg3);border:1.5px solid var(--border2);border-radius:10px;padding:10px;color:var(--text);font-size:.78rem">
          <button onclick="crSysDb()" style="background:var(--orange);border-radius:10px;padding:10px 14px;color:#fff;font-weight:900">✅</button>
        </div>
        <button onclick="doSync()" style="width:100%;padding:11px;background:rgba(59,130,246,.15);border:1px solid rgba(59,130,246,.3);border-radius:10px;font-size:.85rem;font-weight:700;color:var(--blue)">☁️ Firebase dan qayta yuklash</button>
        <button onclick="showFirebaseRules()" style="width:100%;padding:11px;background:rgba(251,191,36,.1);border:1px solid rgba(251,191,36,.3);border-radius:10px;font-size:.82rem;font-weight:700;color:var(--amber);margin-top:6px">🔐 Firebase Rules (xavfsizlik kodi)</button>
      </div>

      <!-- Dizayn -->
      <div style="background:var(--bg2);border:1px solid var(--border2);border-radius:14px;padding:14px">
        <div style="font-size:.65rem;font-weight:900;color:var(--amber);text-transform:uppercase;letter-spacing:1.5px;margin-bottom:12px">🎨 Dizayn</div>
        <div style="display:flex;justify-content:space-between;align-items:center;margin-bottom:12px">
          <div style="font-size:.82rem;font-weight:700;color:var(--text)">🖼️ Ilova ikonkasi</div>
          <button onclick="openLogoChanger()" style="background:rgba(255,107,43,.15);border:1px solid rgba(255,107,43,.4);border-radius:10px;padding:8px 14px;font-size:.8rem;font-weight:700;color:var(--orange)">✏️ O'zgartirish</button>
        </div>
        <div style="font-size:.7rem;color:var(--text2);margin-bottom:8px;font-weight:700;text-transform:uppercase">🎬 Fon animatsiyasi</div>
        <div style="display:flex;gap:6px;flex-wrap:wrap;margin-bottom:10px">
          ${[['neonrain','🌧️ Neon'],['aurora','🌌 Aurora'],['matrix','🟩 Matrix'],
             ['fireflies','✨ Chiviq'],['glitch','⚡ Glitch']].map(([k,l])=>`
            <button onclick="startBgTheme('${k}');renderCreatorEditFull()"
              style="padding:9px 10px;border-radius:10px;flex-shrink:0;
              background:${bgTheme===k?'rgba(255,170,0,.2)':'var(--bg3)'};
              border:1.5px solid ${bgTheme===k?'var(--amber)':'var(--border2)'};
              color:${bgTheme===k?'var(--amber)':'var(--text2)'};
              font-size:.72rem;font-weight:700">${l}</button>`).join('')}
        </div>
        <div style="font-size:.7rem;color:var(--text2);margin-bottom:8px;font-weight:700;text-transform:uppercase">🎨 Sayt temasi</div>
        <div style="display:flex;gap:6px;flex-wrap:wrap">
          ${[['dark','🌑 Dark'],['neon','⚡ Neon'],['warm','🔥 Warm']].map(([k,l])=>`
            <button onclick="applyUiTheme('${k}');renderCreatorEditFull()"
              style="flex:1;padding:9px 6px;border-radius:10px;
              background:${_currentUiTheme===k?'rgba(255,255,255,.12)':'var(--bg3)'};
              border:1.5px solid ${_currentUiTheme===k?'var(--amber)':'var(--border2)'};
              color:${_currentUiTheme===k?'var(--amber)':'var(--text2)'};
              font-size:.72rem;font-weight:700">${l}</button>`).join('')}
          <button onclick="resetUiTheme();renderCreatorEditFull()"
            style="flex:1;padding:9px 6px;border-radius:10px;background:rgba(255,255,255,.04);border:1px solid var(--border);color:var(--text3);font-size:.7rem;font-weight:700">🔄 Reset</button>
        </div>
      </div>

      <!-- Tezkor narxlar -->
      <div style="background:var(--bg2);border:1px solid var(--border2);border-radius:14px;padding:14px">
        <div style="font-size:.65rem;font-weight:900;color:var(--amber);text-transform:uppercase;letter-spacing:1.5px;margin-bottom:10px">⚡ Tezkor narxlar (savdoda ko'rinadigan tugmalar)</div>
        <div style="display:flex;flex-wrap:wrap;gap:6px;margin-bottom:10px">
          ${getQps().map((p,i)=>`
            <div style="display:flex;align-items:center;background:var(--bg3);border:1.5px solid var(--border2);border-radius:10px;overflow:hidden">
              <input type="number" id="cre-qp-${i}" value="${p}"
                style="width:80px;background:transparent;border:none;padding:8px 10px;color:var(--orange);font-size:.85rem;font-weight:700">
              <button onclick="qpRemove(${i})" style="padding:8px 10px;color:var(--red);border-left:1px solid var(--border2);font-size:.8rem">✕</button>
            </div>`).join('')}
        </div>
        <div style="display:flex;gap:6px">
          <input type="number" id="cre-qp-new" placeholder="Yangi narx" style="flex:1;background:var(--bg3);border:1.5px solid var(--border2);border-radius:10px;padding:9px 12px;color:var(--text);font-size:.9rem">
          <button onclick="crQpSaveAll()" style="background:var(--orange);border-radius:10px;padding:9px 14px;color:#fff;font-weight:900">✅ Saqlash</button>
        </div>
      </div>

      <!-- Xavfli zona -->
      <div style="background:rgba(239,68,68,.06);border:1.5px solid rgba(239,68,68,.25);border-radius:14px;padding:14px">
        <div style="font-size:.65rem;font-weight:900;color:var(--red);text-transform:uppercase;letter-spacing:1.5px;margin-bottom:10px">⚠️ Xavfli amallar</div>
        <button onclick="clearAllData()" style="width:100%;padding:12px;background:rgba(239,68,68,.1);border:1px solid rgba(239,68,68,.3);border-radius:10px;font-size:.85rem;font-weight:700;color:var(--red)">🗑️ Barcha ma'lumotlarni o'chirish</button>
      </div>
    </div>`;
}

// ── CREATOR EDIT ACTIONS ──────────────────────────────────
async function crSaveFullProd(id) {
  const emoji    = document.getElementById('cre-pe-'+id)?.value.trim() || '🍽️';
  const name     = document.getElementById('cre-pn-'+id)?.value.trim();
  const cat      = document.getElementById('cre-pc-'+id)?.value;
  const pricesRaw= document.getElementById('cre-pv-'+id)?.value || '';
  if (!name) { toast('❌ Nom kiriting!'); return; }
  const variants = pricesRaw.split(',').map(s=>parseInt(s.trim())).filter(n=>n>0);
  if (!variants.length) { toast('❌ Kamida 1 narx!'); return; }
  DB.products[id] = { ...DB.products[id], name, emoji, category:cat, variants };
  saveDb();
  await fbSet('products/'+id, DB.products[id]);
  toast('✅ '+name+' saqlandi!');
  renderSavdoMenu();
}

async function crDelProd(id) {
  const p = DB.products[id];
  if (!p) return;
  delete DB.products[id];
  saveDb();
  await fbDel('products/'+id);
  toast('🗑️ '+p.name+' o\'chirildi');
  renderCreatorEditFull();
}

async function crAddCategory() {
  const emoji = document.getElementById('nc-emoji')?.value.trim() || '🍽️';
  const name  = document.getElementById('nc-name')?.value.trim();
  if (!name) { toast('❌ Nom kiriting!'); return; }
  const id = genId();
  DB.categories[id] = { name, emoji, order: Object.keys(DB.categories).length+1 };
  saveDb();
  await fbSet('categories/'+id, DB.categories[id]);
  toast('✅ Kategoriya qo\'shildi!');
  renderCreatorEditFull();
}

async function crSaveCategory(id) {
  const emoji = document.getElementById('cre-ce-'+id)?.value.trim();
  const name  = document.getElementById('cre-cn-'+id)?.value.trim();
  if (!name) return;
  if (DB.categories[id]) {
    DB.categories[id].name  = name;
    if (emoji) DB.categories[id].emoji = emoji;
    saveDb();
    await fbSet('categories/'+id, DB.categories[id]);
    toast('✅ '+name+' saqlandi');
    renderSavdoMenu();
  }
}

async function crDelCategory(id) {
  const c = DB.categories[id];
  if (!c) return;
  delete DB.categories[id];
  saveDb();
  await fbDel('categories/'+id);
  toast('🗑️ '+c.name+' o\'chirildi');
  renderCreatorEditFull();
  renderSavdoMenu();
}

async function crSaveIngredient(id) {
  const emoji = document.getElementById('cre-ie-'+id)?.value.trim() || '📦';
  const name  = document.getElementById('cre-in-'+id)?.value.trim();
  const unit  = document.getElementById('cre-iu-'+id)?.value.trim();
  if (!name) { toast('❌ Nom kiriting!'); return; }
  DB.ingredients[id] = { ...DB.ingredients[id], name, emoji, unit };
  saveDb();
  await fbSet('ingredients/'+id, DB.ingredients[id]);
  toast('✅ '+name+' saqlandi');
}

function crSysBrand() {
  const v = document.getElementById('cre-brand')?.value.trim();
  if (!v) return;
  CFG.brandName = v;
  saveCfg();
  document.getElementById('hdr-title').textContent = v;
  document.getElementById('brand-name') && (document.getElementById('brand-name').textContent = v);
  fbSet('settings/brandName', v);
  toast('✅ Brend nomi saqlandi');
}

function crSysTagline() {
  const v = document.getElementById('cre-tagline')?.value.trim();
  if (!v) return;
  CFG.loginTagline = v;
  saveCfg();
  const el = document.querySelector('#login .login-brand p');
  if (el) el.textContent = v;
  toast('✅ Tagline saqlandi');
}

function crSysPins() {
  const spin  = document.getElementById('cre-spin')?.value.trim();
  const apin  = document.getElementById('cre-apin')?.value.trim();
  const ccode = document.getElementById('cre-ccode')?.value.trim();
  if (spin  && spin.length===4)  CFG.salesPin    = spin;
  if (apin  && apin.length===4)  CFG.adminPin    = apin;
  if (ccode && ccode.length>=3)  CFG.creatorCode = ccode;
  saveCfg();
  fbSet('settings', { salesPin:CFG.salesPin, adminPin:CFG.adminPin, brandName:CFG.brandName });
  toast('✅ PIN sozlamalari saqlandi!');
}

function crSysDb() {
  const v = document.getElementById('cre-db')?.value.trim().replace(/\/$/, '');
  if (!v) return;
  CFG.dbUrl = v;
  saveCfg();
  toast('✅ Firebase URL saqlandi');
}

function showFirebaseRules() {
  const rules = `{
  "rules": {
    ".read": "auth != null",
    ".write": "auth != null"
  }
}`;
  // Simple overlay
  let el = document.getElementById('fb-rules-modal');
  if (el) { el.remove(); return; }
  el = document.createElement('div');
  el.id = 'fb-rules-modal';
  el.style.cssText = 'position:fixed;inset:0;background:rgba(0,0,0,.8);backdrop-filter:blur(10px);z-index:9999;display:flex;align-items:flex-end';
  el.onclick = e => { if(e.target===el) el.remove(); };
  el.innerHTML = `
    <div style="background:var(--bg2);border:1px solid var(--border2);border-radius:18px 18px 0 0;width:100%;padding:20px 20px 32px">
      <div style="font-size:.9rem;font-weight:900;color:var(--amber);margin-bottom:12px">🔐 Firebase Realtime DB Rules</div>
      <div style="font-size:.75rem;color:var(--text2);margin-bottom:12px;line-height:1.5">
        Firebase Console → Realtime Database → Rules bo'limiga quyidagi kodni qo'ying. Bu faqat sizning secret key bilan so'rovlarni qabul qiladi va ommaviy kirish bloklaydi.
      </div>
      <pre style="background:var(--bg3);border:1.5px solid var(--border2);border-radius:12px;padding:14px;font-size:.82rem;color:var(--green);overflow-x:auto;margin-bottom:14px;white-space:pre-wrap">${rules}</pre>
      <div style="font-size:.72rem;color:var(--text3);margin-bottom:14px;line-height:1.5">
        ⚠️ Eslatma: <b style="color:var(--amber)">auth != null</b> — bu Legacy Secret key (FB_SECRET) bilan ishlaydi. Sizning so'rovlarda <b>?auth=SECRET</b> parametri bor — Firebase bu so'rovlarni admin sifatida qabul qiladi.
      </div>
      <button onclick="navigator.clipboard?.writeText(JSON.stringify({rules:{'.read':'auth != null','.write':'auth != null'}},null,2));toast('✅ Nusxa olindi!')" style="width:100%;padding:12px;background:rgba(251,191,36,.15);border:1px solid rgba(251,191,36,.3);border-radius:10px;font-weight:800;color:var(--amber);font-size:.85rem;margin-bottom:8px">📋 Nusxa olish</button>
      <button onclick="document.getElementById('fb-rules-modal').remove()" style="width:100%;padding:11px;background:var(--bg3);border:1px solid var(--border2);border-radius:10px;color:var(--text2);font-size:.85rem">Yopish</button>
    </div>`;
  document.body.appendChild(el);
}

function crSysVersion() {
  const v = document.getElementById('cre-ver')?.value.trim();
  if (!v) return;
  // APP_VERSION o'zgartirib bo'lmaydi (const) — localStorage ga yozamiz
  localStorage.setItem('ff_app_version', v);
  CFG.appVersion = v;
  saveCfg();
  fbSet('settings/appVersion', v);
  // Badge yangilansin
  const vb = document.getElementById('app-ver-badge');
  if (vb) vb.textContent = 'v' + v;
  toast('✅ Versiya ' + v + ' saqlandi! Foydalanuvchilarga yangilash so\'rovi chiqadi');
}

function crQpSaveAll() {
  // Mavjud narxlarni yangilash
  const qps = getQps();
  qps.forEach((_,i)=>{
    const el = document.getElementById('cre-qp-'+i);
    if (el) { const v=parseInt(el.value); if(v>0) qps[i]=v; }
  });
  // Yangi narx qo'shish
  const newEl = document.getElementById('cre-qp-new');
  if (newEl) { const v=parseInt(newEl.value); if(v>0) qps.push(v); }
  const unique = [...new Set(qps)].filter(n=>n>0).sort((a,b)=>a-b);
  saveQps(unique);
  toast('✅ Tezkor narxlar saqlandi!');
  renderCreatorEditFull();
  renderSavdoMenu();
}

// ════════════════════════════════════════════════════════
// SOZLAMALAR
// ════════════════════════════════════════════════════════
function renderSozlama() {
  const pg = document.getElementById('pg-sozlama');
  const ver = APP_VERSION || '—';
  pg.innerHTML = `
    <!-- VERSION BADGE -->
    <div style="display:flex;align-items:center;justify-content:space-between;padding:10px 16px 4px">
      <div style="font-size:.72rem;color:var(--text3)">📦 Ilova versiyasi</div>
      <div style="font-size:.8rem;font-weight:800;color:var(--orange);background:rgba(255,107,43,.1);border:1px solid rgba(255,107,43,.25);padding:4px 12px;border-radius:100px">v${ver}</div>
    </div>

    <!-- KIRISH JURNALI -->
    <div class="soz-card" style="margin-top:8px">
      <div class="soz-title">🕐 Oxirgi kirishlar</div>
      <div class="soz-row">
        <div><div class="soz-label">🛒 Savdochi</div></div>
        <div style="font-size:.82rem;color:var(--text2)">${getLastLogin('savdo')}</div>
      </div>
      <div class="soz-row">
        <div><div class="soz-label">📊 Manager</div></div>
        <div style="font-size:.82rem;color:var(--text2)">${getLastLogin('hisob')}</div>
      </div>
      ${window._isCreator ? `<div class="soz-row">
        <div><div class="soz-label">⚙️ Creator</div></div>
        <div style="font-size:.82rem;color:var(--orange)">${getLastLogin('creator')}</div>
      </div>` : ''}
    </div>

    <div class="soz-card">
      <div class="soz-title">⚙️ Umumiy sozlamalar</div>
      <div class="soz-row">
        <div><div class="soz-label">Brend nomi</div><div class="soz-sub">Bosh sahifada ko'rinadi</div></div>
        <input class="soz-inp" id="soz-brand" value="${CFG.brandName||'FastFood CRM'}">
      </div>
      <div class="soz-row">
        <div><div class="soz-label">Savdo PIN</div></div>
        <input class="soz-inp" id="soz-spin" type="number" placeholder="${CFG.salesPin}">
      </div>
      <div class="soz-row">
        <div><div class="soz-label">Manager PIN</div></div>
        <input class="soz-inp" id="soz-apin" type="number" placeholder="${CFG.adminPin}">
      </div>
      <button class="btn-soz-save" onclick="saveSozlama()">💾 Saqlash</button>
    </div>

    <div class="soz-card">
      <div class="soz-title">📂 Kategoriyalar</div>
      ${Object.entries(DB.categories).map(([id,c])=>`
        <div class="soz-row">
          <div><div class="soz-label">${c.emoji} ${c.name}</div></div>
          <button class="er-del" onclick="deleteCategory('${id}')">🗑️</button>
        </div>`).join('')}
      <div style="margin-top:10px">
        <div class="frow" style="margin-bottom:8px">
          <input class="finp finp-emoji" id="nc-emoji" placeholder="🍕">
          <input class="finp" id="nc-name" placeholder="Kategoriya nomi">
        </div>
        <button class="btn-add" onclick="addCategory()" style="width:100%;padding:12px;border-radius:12px;font-size:.9rem;font-weight:800;display:flex;align-items:center;justify-content:center;gap:8px">
          <span>✅</span><span>Qo'shish</span>
        </button>
      </div>
    </div>

    ${window._isCreator ? `
    <div class="soz-card" style="border-color:rgba(255,107,43,.4)">
      <div class="soz-title" style="color:var(--orange)">🔥 Creator — Boshqaruv markazi</div>
      <div class="soz-row" style="margin-bottom:10px">
        <div><div class="soz-label">🖼️ Ilova ikonkasi</div><div class="soz-sub">O'rnatilganda ko'rinadigan rasm</div></div>
        <button onclick="openLogoChanger()" style="background:var(--bg3);border:1px solid var(--border2);border-radius:10px;padding:8px 14px;font-size:.8rem;font-weight:700;color:var(--orange)">✏️ O'zgartirish</button>
      </div>
      <div class="soz-row">
        <div><div class="soz-label">Firebase URL</div></div>
        <input class="soz-inp" id="soz-db" value="${CFG.dbUrl}" placeholder="https://...">
      </div>
      <div class="soz-row">
        <div><div class="soz-label">🔑 Creator kodi</div><div class="soz-sub">Yangi maxfiy kodni kiriting</div></div>
        <input class="soz-inp" id="soz-ccode" value="${CFG.creatorCode||'sara'}" placeholder="kod" style="color:var(--orange)">
      </div>
      <button class="btn-soz-save" onclick="saveSozlama()">💾 Hammani saqlash</button>
      <button class="btn-soz-save" style="background:var(--bg3);color:var(--blue);margin-top:6px" onclick="doSync()">☁️ Firebase dan yuklash</button>
      <button style="width:100%;padding:12px;background:var(--bg3);border-radius:10px;margin-top:6px;font-size:.85rem;font-weight:700;color:var(--red)" onclick="clearAllData()">⚠️ Barcha ma'lumotlarni o'chirish</button>
    </div>` : ''}`;
  if (window._isCreator) renderCreatorEdit();
}

async function saveSozlama() {
  CFG.brandName = document.getElementById('soz-brand').value.trim() || CFG.brandName;
  const spin = document.getElementById('soz-spin').value.trim();
  const apin = document.getElementById('soz-apin').value.trim();
  if (spin.length === 4) CFG.salesPin = spin;
  if (apin.length === 4) CFG.adminPin = apin;
  // Firebase URL faqat Creator ko'radi va o'zgartiradi
  const dbEl = document.getElementById('soz-db');
  if (dbEl) { const newUrl = dbEl.value.trim().replace(/\/$/,''); if (newUrl) CFG.dbUrl = newUrl; }
  // Creator kodi yangilash
  const ccEl = document.getElementById('soz-ccode');
  if (ccEl && ccEl.value.trim().length >= 3) CFG.creatorCode = ccEl.value.trim();
  saveCfg();
  await fbSet('settings', { salesPin:CFG.salesPin, adminPin:CFG.adminPin, brandName:CFG.brandName });
  document.getElementById('hdr-title').textContent = CFG.brandName;
  toast('✅ Sozlama saqlandi!');
}

async function addCategory() {
  const emoji = document.getElementById('nc-emoji').value.trim() || '🍽️';
  const name  = document.getElementById('nc-name').value.trim();
  if (!name) { toast('❌ Nom kiriting!'); return; }
  const id = genId();
  DB.categories[id] = { name, emoji, order:Object.keys(DB.categories).length+1 };
  saveDb();
  await fbSet(`categories/${id}`, DB.categories[id]);
  toast('✅ Kategoriya qo\'shildi!'); renderSozlama();
}

async function deleteCategory(id) {
  delete DB.categories[id]; saveDb();
  await fbDel(`categories/${id}`);
  toast('🗑️ O\'chirildi'); renderSozlama();
}

async function doSync() {
  toast('⏳ Yuklanmoqda...');
  await syncFromFb();
  toast('✅ Sinxronlandi!');
  renderSozlama();
}

function clearAllData() {
  if (!confirm('Barcha ma\'lumotlar o\'chiriladi!')) return;
  DB = { categories:{}, products:{}, ingredients:{}, sales:{}, expenses:{} };
  saveDb(); initDefaults();
  toast('✅ Tozalandi va standart qo\'yildi');
  renderSozlama();
}


// ════════════════════════════════════════════════════════
// CREATOR — MUSTAQIL PANEL
// ════════════════════════════════════════════════════════
function renderCreatorPanel() {
  const pg = document.getElementById('pg-creator');
  const cats  = Object.entries(DB.categories  || {});
  const prods = Object.entries(DB.products    || {});
  const today = todayKey();
  const todaySales = Object.values(DB.sales[today]||{});
  const totalRev = todaySales.reduce((s,x)=>s+x.price*x.qty,0);
  const allSalesCount = Object.values(DB.sales).reduce((s,d)=>s+Object.keys(d).length,0);

  pg.innerHTML = `
    <!-- CREATOR SARLAVHA -->
    <div style="background:linear-gradient(135deg,rgba(255,170,0,.12),rgba(255,107,43,.08));
      border:1.5px solid rgba(255,170,0,.3);border-radius:18px;padding:18px;margin:14px 16px 0;position:relative;overflow:hidden">
      <div style="position:absolute;top:0;left:0;right:0;height:2px;background:linear-gradient(90deg,var(--red),var(--amber))"></div>
      <div style="display:flex;align-items:center;gap:12px">
        <div style="font-size:2.2rem;filter:drop-shadow(0 0 12px rgba(255,170,0,.5))">⚡</div>
        <div>
          <div style="font-size:.65rem;font-weight:900;letter-spacing:3px;color:var(--amber);text-transform:uppercase">Creator Panel</div>
          <div style="font-size:1.1rem;font-weight:800;color:var(--text);margin-top:2px">${CFG.brandName||'FastFood CRM'}</div>
          <div style="font-size:.72rem;color:var(--text2);margin-top:2px">To'liq nazorat va boshqaruv</div>
        </div>
      </div>
      <div style="display:grid;grid-template-columns:repeat(3,1fr);gap:8px;margin-top:14px">
        ${[
          ['Bugungi daromad', fmt(totalRev), 'var(--orange)'],
          ["Jami savdolar", allSalesCount+' ta', 'var(--green)'],
          ['Mahsulotlar', prods.length+' ta', 'var(--blue)'],
        ].map(([l,v,col])=>`
          <div style="background:rgba(0,0,0,.25);border-radius:10px;padding:10px;text-align:center">
            <div style="font-size:.68rem;color:var(--text2);text-transform:uppercase;font-weight:700;margin-bottom:4px">${l}</div>
            <div style="font-size:.95rem;font-weight:900;color:${col}">${v}</div>
          </div>`).join('')}
      </div>
      <!-- Oxirgi kirishlar -->
      <div style="margin-top:12px;background:rgba(0,0,0,.2);border-radius:12px;padding:12px">
        <div style="font-size:.6rem;font-weight:900;color:var(--amber);text-transform:uppercase;letter-spacing:1.5px;margin-bottom:8px">🕐 Oxirgi kirishlar</div>
        <div style="display:grid;grid-template-columns:1fr 1fr 1fr;gap:6px">
          ${[['🛒','Savdochi','savdo','var(--orange)'],['📊','Manager','hisob','var(--blue)'],['⚙️','Creator','creator','var(--amber)']].map(([ic,lb,mode,clr])=>`
            <div style="background:rgba(255,255,255,.06);border-radius:8px;padding:8px 6px;text-align:center">
              <div style="font-size:1rem">${ic}</div>
              <div style="font-size:.6rem;color:var(--text2);margin:3px 0;font-weight:700">${lb}</div>
              <div style="font-size:.62rem;color:${clr};font-weight:800;line-height:1.3">${getLastLogin(mode).replace(', ',' ')}</div>
            </div>`).join('')}
        </div>
      </div>
    </div>

    <!-- 1. TIZIM SOZLAMALARI -->
    <div style="margin:14px 16px 0">
      <div style="font-size:.65rem;font-weight:900;color:var(--amber);text-transform:uppercase;letter-spacing:2px;margin-bottom:8px">🔧 Tizim sozlamalari</div>
      <div style="background:var(--bg2);border:1px solid var(--border);border-radius:16px;padding:16px">

        <div style="margin-bottom:10px">
          <div style="font-size:.74rem;color:var(--text2);margin-bottom:4px;font-weight:700;text-transform:uppercase">📛 Brend nomi</div>
          <div style="display:flex;gap:8px">
            <input id="cr-brand" value="${CFG.brandName||''}" placeholder="FastFood CRM"
              style="flex:1;background:var(--bg3);border:1.5px solid var(--border2);border-radius:10px;padding:10px 12px;color:var(--text);font-size:.9rem">
            <button onclick="crSaveBrand()" style="background:var(--orange);border-radius:10px;padding:10px 16px;color:#fff;font-weight:800">✅</button>
          </div>
        </div>

        <div style="display:grid;grid-template-columns:1fr 1fr;gap:8px;margin-bottom:10px">
          <div>
            <div style="font-size:.72rem;color:var(--text2);margin-bottom:4px;font-weight:700;text-transform:uppercase">🛒 Savdo PIN</div>
            <input id="cr-spin" type="number" value="${CFG.salesPin}" maxlength="4"
              style="width:100%;background:var(--bg3);border:1.5px solid var(--border2);border-radius:10px;padding:10px 12px;color:var(--text);font-size:1rem;text-align:center">
          </div>
          <div>
            <div style="font-size:.72rem;color:var(--text2);margin-bottom:4px;font-weight:700;text-transform:uppercase">📊 Manager PIN</div>
            <input id="cr-apin" type="number" value="${CFG.adminPin}" maxlength="4"
              style="width:100%;background:var(--bg3);border:1.5px solid var(--border2);border-radius:10px;padding:10px 12px;color:var(--text);font-size:1rem;text-align:center">
          </div>
        </div>

        <div style="margin-bottom:10px">
          <div style="font-size:.72rem;color:var(--text2);margin-bottom:4px;font-weight:700;text-transform:uppercase">🔑 Creator kodi</div>
          <input id="cr-ccode" value="${CFG.creatorCode||'sara'}"
            style="width:100%;background:var(--bg3);border:1.5px solid rgba(255,170,0,.4);border-radius:10px;padding:10px 12px;color:var(--amber);font-size:.9rem;font-weight:700">
        </div>

        <div style="margin-bottom:12px">
          <div style="font-size:.72rem;color:var(--text2);margin-bottom:4px;font-weight:700;text-transform:uppercase">🔥 Firebase URL</div>
          <input id="cr-db" value="${CFG.dbUrl}"
            style="width:100%;background:var(--bg3);border:1.5px solid var(--border2);border-radius:10px;padding:10px 12px;color:var(--text);font-size:.78rem">
        </div>

        <button onclick="crSaveSystem()"
          style="width:100%;padding:13px;background:linear-gradient(135deg,var(--amber),var(--orange));border-radius:12px;font-size:.9rem;font-weight:800;color:#000;box-shadow:0 6px 20px rgba(255,170,0,.3)">
          💾 Tizim sozlamalarini saqlash
        </button>
      </div>
    </div>

    <!-- 2. DIZAYN -->
    <div style="margin:14px 16px 0">
      <div style="font-size:.65rem;font-weight:900;color:var(--amber);text-transform:uppercase;letter-spacing:2px;margin-bottom:8px">🎨 Dizayn</div>
      <div style="background:var(--bg2);border:1px solid var(--border);border-radius:16px;padding:16px">
        <div style="display:flex;justify-content:space-between;align-items:center;margin-bottom:10px">
          <div style="font-size:.82rem;font-weight:700;color:var(--text)">🖼️ Ilova ikonkasi</div>
          <button onclick="openLogoChanger()" style="background:rgba(255,107,43,.15);border:1px solid rgba(255,107,43,.4);border-radius:10px;padding:8px 14px;font-size:.8rem;font-weight:700;color:var(--orange)">✏️ O'zgartirish</button>
        </div>
        <!-- UI TEMA -->
        <div style="margin-bottom:14px">
          <div style="font-size:.78rem;font-weight:800;color:var(--text);margin-bottom:8px">🎨 Sayt temasi</div>
          <div id="theme-btn-wrap" style="display:flex;gap:6px"></div>
          <button onclick="openThemeChanger()" style="display:block;width:100%;margin-top:8px;padding:9px;background:rgba(255,255,255,.05);border:1px solid var(--border2);border-radius:10px;font-size:.78rem;color:var(--text2);font-weight:700">🔍 Katta preview ko'rish</button>
          <button onclick="resetUiTheme();renderThemeButtons()" style="display:block;width:100%;margin-top:6px;padding:9px;background:rgba(255,255,255,.04);border:1px solid var(--border);border-radius:10px;font-size:.76rem;color:var(--text3)">🔄 O'z holiga qaytarish</button>
        </div>
        <!-- FON ANIMATSIYA -->
        <div style="font-size:.78rem;font-weight:800;color:var(--text);margin-bottom:8px">🎬 Fon animatsiyasi</div>
        <div style="display:grid;grid-template-columns:repeat(3,1fr);gap:6px">
          ${[['neonrain','🌧️ Neon'],['aurora','🌌 Aurora'],['matrix','🟩 Matrix'],
             ['fireflies','✨ Chiviq'],['glitch','⚡ Glitch']].map(([k,l])=>`
            <button onclick="startBgTheme('${k}')"
              style="padding:10px 6px;border-radius:10px;
              background:${(localStorage.getItem('ff_bg_theme')||'neonrain')===k?'rgba(255,170,0,.2)':'var(--bg3)'};
              border:1.5px solid ${(localStorage.getItem('ff_bg_theme')||'neonrain')===k?'var(--amber)':'var(--border2)'};
              color:${(localStorage.getItem('ff_bg_theme')||'neonrain')===k?'var(--amber)':'var(--text2)'};
              font-size:.72rem;font-weight:700;text-align:center;transition:all .15s">${l}</button>`).join('')}
        </div>
      </div>
    </div>


    <!-- 3. KATEGORIYALAR -->
    ${cats.length ? `
    <div style="margin:14px 16px 0">
      <div style="font-size:.65rem;font-weight:900;color:var(--amber);text-transform:uppercase;letter-spacing:2px;margin-bottom:8px">📂 Kategoriyalar</div>
      <div style="background:var(--bg2);border:1px solid var(--border);border-radius:16px;padding:14px;display:flex;flex-direction:column;gap:8px">
        ${cats.map(([id,cat])=>`
          <div style="display:flex;gap:6px;align-items:center">
            <input id="cr-cat-em-${id}" value="${cat.emoji||'🍽️'}"
              style="width:44px;background:var(--bg3);border:1.5px solid var(--border2);border-radius:8px;padding:8px;color:var(--text);text-align:center;font-size:1.1rem">
            <input id="cr-cat-nm-${id}" value="${cat.name}"
              style="flex:1;background:var(--bg3);border:1.5px solid var(--border2);border-radius:8px;padding:8px 10px;color:var(--text);font-size:.88rem">
            <button onclick="crSaveCat('${id}')" style="background:var(--green);border-radius:8px;padding:8px 12px;color:#fff;font-weight:800;font-size:.75rem">✅</button>
          </div>`).join('')}
      </div>
    </div>` : ''}

    <!-- 4. MAHSULOTLAR -->
    ${prods.length ? `
    <div style="margin:14px 16px 0">
      <div style="font-size:.65rem;font-weight:900;color:var(--amber);text-transform:uppercase;letter-spacing:2px;margin-bottom:8px">🍽️ Mahsulotlar</div>
      <div style="display:flex;flex-direction:column;gap:8px">
        ${prods.map(([id,p])=>`
          <div style="background:var(--bg2);border:1px solid var(--border);border-radius:14px;padding:12px 14px">
            <div style="display:flex;gap:6px;margin-bottom:8px;align-items:center">
              <input id="cr-pe-${id}" value="${p.emoji||'🍽️'}"
                style="width:44px;background:var(--bg3);border:1.5px solid var(--border2);border-radius:8px;padding:7px;color:var(--text);text-align:center;font-size:1.1rem">
              <input id="cr-pn-${id}" value="${p.name}"
                style="flex:1;background:var(--bg3);border:1.5px solid var(--border2);border-radius:8px;padding:7px 10px;color:var(--text);font-size:.88rem">
              <button onclick="crSaveProd('${id}')" style="background:var(--orange);border-radius:8px;padding:7px 12px;color:#fff;font-weight:800;font-size:.75rem">✅</button>
            </div>
            <div style="font-size:.72rem;color:var(--text2);margin-bottom:4px;font-weight:700;text-transform:uppercase">Narxlar (vergul bilan)</div>
            <input id="cr-pv-${id}" value="${(p.variants||[]).join(', ')}"
              style="width:100%;background:var(--bg3);border:1.5px solid var(--border2);border-radius:8px;padding:7px 10px;color:var(--orange);font-size:.85rem;font-weight:700"
              placeholder="15000, 20000">
          </div>`).join('')}
      </div>
    </div>` : ''}

    <!-- 5. XAVFLI ZONA -->
    <div style="margin:14px 16px 24px">
      <div style="font-size:.65rem;font-weight:900;color:var(--red);text-transform:uppercase;letter-spacing:2px;margin-bottom:8px">⚠️ Xavfli amallar</div>
      <div style="background:rgba(239,68,68,.06);border:1.5px solid rgba(239,68,68,.25);border-radius:16px;padding:14px;display:flex;flex-direction:column;gap:8px">
        <button onclick="doSync()" style="width:100%;padding:11px;background:rgba(59,130,246,.15);border:1px solid rgba(59,130,246,.35);border-radius:10px;font-size:.85rem;font-weight:700;color:var(--blue)">☁️ Firebase dan qayta yuklash</button>
        <button onclick="clearAllData()" style="width:100%;padding:11px;background:rgba(239,68,68,.1);border:1px solid rgba(239,68,68,.3);border-radius:10px;font-size:.85rem;font-weight:700;color:var(--red)">🗑️ Barcha ma'lumotlarni o'chirish</button>
      </div>
    </div>`;
}

// ════════════════
// CREATOR ACTIONS
// ════════════════
function crSaveBrand() {
  const v = document.getElementById('cr-brand')?.value.trim();
  if (!v) return;
  CFG.brandName = v;
  saveCfg();
  // Hamma joyda yangilash
  document.title = v;
  const hdrTitle = document.getElementById('hdr-title');
  if (hdrTitle) hdrTitle.textContent = v;
  const brandName = document.getElementById('brand-name');
  if (brandName) brandName.textContent = v;
  // Manifest nomi (o'rnatilganda ko'rinadigan ilova nomi)
  localStorage.setItem('ff_brand_name', v);
  if (typeof injectManifest === 'function') injectManifest(getAppLogo());
  fbSet('settings/brandName', v);
  toast('✅ Brend nomi saqlandi: ' + v);
}


function crSaveSystem() {
  const brand = document.getElementById('cr-brand')?.value.trim();
  const spin  = document.getElementById('cr-spin')?.value.trim();
  const apin  = document.getElementById('cr-apin')?.value.trim();
  const ccode = document.getElementById('cr-ccode')?.value.trim();
  const dbUrl = document.getElementById('cr-db')?.value.trim().replace(/\/$/,'');
  if (brand) {
    CFG.brandName = brand;
    document.title = brand;
    const hdrTitle = document.getElementById('hdr-title');
    if (hdrTitle) hdrTitle.textContent = brand;
    const brandName = document.getElementById('brand-name');
    if (brandName) brandName.textContent = brand;
    localStorage.setItem('ff_brand_name', brand);
    if (typeof injectManifest === 'function') injectManifest(getAppLogo());
  }
  if (spin && spin.length === 4)  CFG.salesPin = spin;
  if (apin && apin.length === 4)  CFG.adminPin = apin;
  if (ccode && ccode.length >= 3) CFG.creatorCode = ccode;
  if (dbUrl) CFG.dbUrl = dbUrl;
  saveCfg();
  fbSet('settings', { salesPin:CFG.salesPin, adminPin:CFG.adminPin, brandName:CFG.brandName });
  toast('✅ Barcha tizim sozlamalari saqlandi!');
}

function crSaveCat(id) {
  const emoji = document.getElementById('cr-cat-em-'+id)?.value.trim();
  const name  = document.getElementById('cr-cat-nm-'+id)?.value.trim();
  if (!name) return;
  if (DB.categories[id]) {
    DB.categories[id].name  = name;
    if (emoji) DB.categories[id].emoji = emoji;
    saveDb(); fbSet('categories/'+id, DB.categories[id]);
    toast('✅ '+name+' saqlandi');
    typeof renderSavdoMenu === 'function' && renderSavdoMenu();
  }
}

function crSaveProd(id) {
  const emoji   = document.getElementById('cr-pe-'+id)?.value.trim();
  const name    = document.getElementById('cr-pn-'+id)?.value.trim();
  const pricesR = document.getElementById('cr-pv-'+id)?.value || '';
  if (!name) return;
  const variants = pricesR.split(',').map(s=>parseInt(s.trim())).filter(n=>n>0);
  if (DB.products[id]) {
    DB.products[id].name    = name;
    if (emoji) DB.products[id].emoji = emoji;
    if (variants.length) DB.products[id].variants = variants;
    saveDb(); fbSet('products/'+id, DB.products[id]);
    toast('✅ '+name+' saqlandi');
    typeof renderSavdoMenu === 'function' && renderSavdoMenu();
  }
}

// ════════════════════════════════════════════════════════
// INIT
// ════════════════════════════════════════════════════════
window.addEventListener('load', async () => {
  loadCfg(); loadDb();
  setInterval(updateClock, 1000); updateClock();

  // Firebase sync — max 5 sekund kutamiz, keyin offline rejimda davom etamiz
  const syncTimeout = new Promise(res => setTimeout(res, 5000));
  await Promise.race([syncFromFb().catch(()=>{}), syncTimeout]);

  document.getElementById('loader').classList.add('fade');
  setTimeout(() => {
    document.getElementById('loader').style.display = 'none';
    initDefaults();
    // Setup faqat PIN o'rnatilmagan bo'lsa chiqadi, Firebase URL esa har doim tayyor
    if (!CFG.salesPin || CFG.salesPin === '1234') {
      document.getElementById('setup').style.display = 'flex';
    } else {
      document.getElementById('login').style.display = 'flex';
    }
    document.getElementById('brand-name').textContent = CFG.brandName || 'FastFood CRM';
    document.title = CFG.brandName || 'FastFood CRM';
    applyLogo(getAppLogo());
  }, 400);
});

  // Tema tugmalarini chizish
  setTimeout(() => renderThemeButtons(), 0);
