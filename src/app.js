/* =====================================================================
   داده‌ها و ذخیره‌سازی
   ===================================================================== */
const LS_KEY = 'robran_web_demo_v1';
const THEME_KEY = 'robran_theme';
const IS_HTTP = location.protocol === 'http:' || location.protocol === 'https:';

function s(date, user, m, price, note = '') {
  return { date, user, p1: '', s1: null, p2: '', s2: null, millions: m, price, note };
}
function t(date, user, p1, s1, p2, s2, m, price, note = '') {
  return { date, user, p1, s1, p2, s2, millions: m, price, note };
}

const SEED = {
  users: ['محمد', 'علی', 'رضا'],
  prices: [1000, 1100, 1200, 1300, 1500],
  target: 5,
  threshold: 0.8,
  orders: [
    s('1405/09/20', 'محمد', 2.5, 1200, 'سفارش فوری'), s('1405/09/20', 'محمد', 1.5, 1100),
    s('1405/09/20', 'علی', 3, 1100), s('1405/09/20', 'علی', 2.5, 1000), s('1405/09/20', 'رضا', 3, 1300),
    s('1405/09/21', 'محمد', 4, 1100), s('1405/09/21', 'محمد', 2, 1200),
    s('1405/09/21', 'علی', 5, 1000), s('1405/09/21', 'رضا', 2.5, 1200),
    s('1405/09/22', 'محمد', 3.5, 1200), s('1405/09/22', 'رضا', 3, 1100), s('1405/09/22', 'رضا', 2.5, 1300),
    s('1405/09/23', 'محمد', 4, 1200), s('1405/09/23', 'محمد', 3, 1300),
    s('1405/09/23', 'علی', 6, 1100), s('1405/09/23', 'رضا', 4, 1200),
    t('1405/09/23', 'محمد', 'علی', null, 'رضا', null, 6, 1100, 'سفارش تیمی ۳ نفره'),
    s('1405/09/24', 'محمد', 5, 1100), s('1405/09/24', 'علی', 2, 1000),
    s('1405/09/24', 'رضا', 3.5, 1200, 'پرداخت در دو مرحله'), s('1405/09/24', 'رضا', 3, 1200),
    t('1405/09/25', 'محمد', 'علی', null, '', null, 6, 1200, 'سفارش تیمی'),
    s('1405/09/26', 'محمد', 4.5, 1300), s('1405/09/26', 'محمد', 3.5, 1200),
    s('1405/09/26', 'علی', 5.5, 1100), s('1405/09/26', 'رضا', 5, 1300),
    s('1405/09/27', 'محمد', 2, 1000), s('1405/09/27', 'علی', 4, 1000), s('1405/09/27', 'رضا', 1.5, 1100),
    s('1405/09/28', 'محمد', 6.5, 1200), s('1405/09/28', 'علی', 4, 1100, 'تخفیف ۵٪'),
    s('1405/09/28', 'علی', 3, 1100), s('1405/09/28', 'رضا', 5.5, 1200),
    t('1405/09/28', 'علی', 'رضا', 2.5, '', null, 6, 1200, 'سفارش تیمی (تقسیم نابرابر)'),
    s('1405/09/29', 'محمد', 5, 1100), s('1405/09/29', 'علی', 3.5, 1000),
    s('1405/09/30', 'محمد', 4.5, 1200), s('1405/09/30', 'علی', 5, 1100), s('1405/09/30', 'رضا', 5, 1200),
    s('1405/10/01', 'محمد', 6, 1200), s('1405/10/01', 'علی', 4, 1000), s('1405/10/01', 'رضا', 6, 1300, 'سفارش ویژه — تسویه شد'),
    s('1405/10/02', 'محمد', 6, 1200, 'سفارش امروز'), s('1405/10/02', 'علی', 5, 1100, 'تسویه شد'), s('1405/10/02', 'رضا', 2.5, 1200),
    t('1405/10/02', 'رضا', 'علی', null, '', null, 5, 1100, 'سفارش تیمی'),
  ],
};

/* تشخیص «تسویه شد» از یادداشت سفارش: «تسویه شد» / «تسویه شده» بله، «تسویه نشده» خیر */
const NOTE_SETTLED_RE = /تسویه\s*شد/;
const NOTE_UNSETTLED_RE = /تسویه\s*نشده/;
function isNoteSettled(note) {
  const n = String(note || '');
  return NOTE_SETTLED_RE.test(n) && !NOTE_UNSETTLED_RE.test(n);
}
/* تاریخ تسویهٔ نمونه‌ها: یک روز بعد از تاریخ سفارش (داخل همان ماه شمسی) */
function addDaysFa(date, n) {
  const y = date.slice(0, 4), m = +date.slice(5, 7);
  const len = m <= 6 ? 31 : (m <= 11 ? 30 : 29);
  const d = Math.min(len, Math.max(1, (+date.slice(8, 10)) + n));
  return `${y}/${String(m).padStart(2, '0')}/${String(d).padStart(2, '0')}`;
}
/* وضعیت تسویهٔ دادهٔ نمونه: سفارش‌های آذر همه تسویه‌شده؛ در دی ۵ سفارش تسویه‌شده و ۲ سفارش مانده.
   سفارش‌هایی که یادداشت‌شان «تسویه شد» دارد، تسویه‌شده ولی بدون تاریخ. */
function seedSettle(o, i) {
  if (isNoteSettled(o.note)) return { settled: true, settledAt: '' };
  if (o.date.slice(0, 7) <= '1405/09') return { settled: true, settledAt: addDaysFa(o.date, 1) };
  return i < 43 ? { settled: true, settledAt: addDaysFa(o.date, 1) } : { settled: false, settledAt: '' };
}
function seedState() {
  const st = JSON.parse(JSON.stringify(SEED));
  st.orders = st.orders.map((o, i) => Object.assign({ id: 'o' + (i + 1) }, o, seedSettle(o, i)));
  return st;
}
/* =====================================================================
   لایهٔ داده: سرور (Vercel Functions + Postgres) یا مرورگر (localStorage)
   - روی Vercel همه‌چیز از /api/state خوانده و با /api/orders و ... ذخیره می‌شود.
   - اگر فایل را مستقیم باز کنید (file://) یا میزبان توابع سرور نداشته باشد،
     به‌صورت خودکار همان حالت مرورگر با localStorage فعال می‌شود.
   ===================================================================== */
let mode = 'local';   // 'server' | 'local'
let lastRev = null;   // برای تشخیص تغییر داده توسط بقیه اعضای تیم
let state = { users: [], prices: [], target: 5, threshold: 0.8, orders: [] };
const ui = { page: 'dashboard', month: null, ordersMonth: 'ALL', ordersSettled: 'ALL', ordersSearch: '', dailyMonth: 'ALL', editingId: null, saving: false, profileUser: null, profileSettled: 'ALL', profileMonth: 'ALL' };
let DATA = null;

function normalizeOrder(o, i) {
  const num = (v) => (v === null || v === undefined || v === '' || isNaN(Number(v)) ? null : Number(v));
  const src = o && typeof o === 'object' ? o : {};
  return {
    id: String(src.id || ('o' + i + '_' + Date.now().toString(36))),
    date: String(src.date || ''),
    user: String(src.user || ''),
    p1: String(src.p1 || ''), s1: num(src.s1),
    p2: String(src.p2 || ''), s2: num(src.s2),
    millions: Number(src.millions) || 0,
    price: Number(src.price) || 0,
    note: String(src.note || ''),
    settled: !!src.settled,
    settledAt: src.settled ? String(src.settledAt || '') : '',
  };
}
function normalizeState(st) {
  const src = st && typeof st === 'object' ? st : {};
  return {
    users: Array.isArray(src.users) ? src.users.map(String).filter(Boolean) : [],
    prices: Array.isArray(src.prices) ? src.prices.map(Number).filter((n) => n > 0) : [],
    target: Number(src.target) > 0 ? Number(src.target) : 5,
    threshold: Number(src.threshold) > 0 ? Number(src.threshold) : 0.8,
    orders: Array.isArray(src.orders) ? src.orders.map(normalizeOrder) : [],
  };
}
/* مهاجرت یک‌بارهٔ داده‌های مرورگر: سفارش‌هایی که یادداشت‌شان «تسویه شد» دارد، تسویه‌شده (بدون تاریخ) شوند */
const NOTES_MIGRATED_KEY = 'robran_notes_settled_v1';
function migrateNoteSettled(st) {
  let changed = false;
  st.orders.forEach((o) => { if (!o.settled && isNoteSettled(o.note)) { o.settled = true; o.settledAt = ''; changed = true; } });
  return changed;
}
function loadLocal() {
  try {
    const raw = localStorage.getItem(LS_KEY);
    if (raw) {
      const st = JSON.parse(raw);
      if (st && Array.isArray(st.orders) && Array.isArray(st.users)) {
        const ns = normalizeState(st);
        try {
          if (!localStorage.getItem(NOTES_MIGRATED_KEY)) {
            if (migrateNoteSettled(ns)) localStorage.setItem(LS_KEY, JSON.stringify(ns));
            localStorage.setItem(NOTES_MIGRATED_KEY, '1');
          }
        } catch (e) {}
        return ns;
      }
    }
  } catch (e) {}
  try { localStorage.setItem(NOTES_MIGRATED_KEY, '1'); } catch (e) {}
  return normalizeState(seedState());
}
function saveLocal() { try { localStorage.setItem(LS_KEY, JSON.stringify(state)); } catch (e) {} }

async function api(method, path, body) {
  let res;
  try {
    res = await fetch(path, {
      method,
      headers: body ? { 'Content-Type': 'application/json' } : undefined,
      body: body ? JSON.stringify(body) : undefined,
      cache: 'no-store',
    });
  } catch (e) {
    throw new Error('ارتباط با سرور برقرار نشد. اتصال اینترنت را بررسی کنید.');
  }
  let data = null;
  try { data = await res.json(); } catch (e) {}
  if (!data) {
    // پاسخ JSON نبود (مثلاً میزبان استاتیک به‌جای API صفحهٔ HTML برگردانده)
    const err = new Error('پاسخ سرور معتبر نیست (' + res.status + ')');
    err.status = res.status;
    err.notJson = true;
    throw err;
  }
  if (!res.ok || data.ok === false) {
    const err = new Error((data && data.error) || ('خطای سرور (' + res.status + ')'));
    err.status = res.status;
    throw err;
  }
  return data;
}

const Store = {
  async load() {
    if (IS_HTTP) {
      try {
        const d = await api('GET', '/api/state');
        mode = 'server'; lastRev = d.rev || null;
        return normalizeState(d.state);
      } catch (e) {
        // میزبان استاتیک بدون توابع سرور → حالت مرورگر
        if (e.status === 404 || e.status === 405 || e.status === 501 || e.notJson) { mode = 'local'; return loadLocal(); }
        throw e;
      }
    }
    mode = 'local';
    return loadLocal();
  },
  async createOrder(rec) {
    if (mode === 'server') {
      const d = await api('POST', '/api/orders', rec);
      lastRev = d.rev || lastRev;
      return normalizeOrder(d.order);
    }
    const o = normalizeOrder(Object.assign({ id: 'o' + Date.now().toString(36) + Math.floor(Math.random() * 1000) }, rec));
    state.orders.push(o); saveLocal();
    return o;
  },
  async updateOrder(rec) {
    if (mode === 'server') {
      const d = await api('PUT', '/api/orders', rec);
      lastRev = d.rev || lastRev;
      return normalizeOrder(d.order);
    }
    const i = state.orders.findIndex((x) => x.id === rec.id);
    if (i > -1) state.orders[i] = normalizeOrder(Object.assign({}, state.orders[i], rec));
    saveLocal();
    return state.orders[i];
  },
  async deleteOrder(id) {
    if (mode === 'server') {
      const d = await api('DELETE', '/api/orders?id=' + encodeURIComponent(id));
      lastRev = d.rev || lastRev;
      return;
    }
    state.orders = state.orders.filter((x) => x.id !== id);
    saveLocal();
  },
  async saveSettings(next) {
    const payload = { users: next.users, prices: next.prices, target: next.target, threshold: next.threshold };
    if (mode === 'server') {
      const d = await api('PUT', '/api/settings', payload);
      lastRev = d.rev || lastRev;
      const s = d.settings || {};
      return { users: s.users || [], prices: (s.prices || []).map(Number), target: Number(s.target) || 5, threshold: Number(s.threshold) || 0.8 };
    }
    saveLocal();
    return payload;
  },
  async admin(action, payload) {
    if (mode === 'server') {
      const d = await api('POST', '/api/admin', Object.assign({ action }, payload || {}));
      lastRev = d.rev || lastRev;
      return normalizeState(d.state);
    }
    if (action === 'reset') state = normalizeState(seedState());
    else if (action === 'clear') state.orders = [];
    else if (action === 'import') state = normalizeState(payload && payload.state);
    saveLocal();
    return state;
  },
  /* همگام‌سازی دوره‌ای؛ فقط وقتی چیزی عوض شده باشد state تازه را برمی‌گرداند */
  async pull() {
    if (mode !== 'server') return null;
    const d = await api('GET', '/api/state');
    if ((d.rev || null) === lastRev) return null;
    lastRev = d.rev || null;
    return normalizeState(d.state);
  },
};

/* =====================================================================
   تم روشن / تاریک
   ===================================================================== */
function initTheme() {
  let t = 'light';
  try { t = localStorage.getItem(THEME_KEY) || 'light'; } catch (e) {}
  document.documentElement.dataset.theme = t === 'dark' ? 'dark' : 'light';
}
function toggleTheme() {
  const next = document.documentElement.dataset.theme === 'dark' ? 'light' : 'dark';
  document.documentElement.dataset.theme = next;
  try { localStorage.setItem(THEME_KEY, next); } catch (e) {}
  toast(next === 'dark' ? 'حالت تاریک فعال شد.' : 'حالت روشن فعال شد.');
}

/* =====================================================================
   ابزارها
   ===================================================================== */
const FA_D = '۰۱۲۳۴۵۶۷۸۹';
const faD = (x) => String(x).replace(/[0-9]/g, (d) => FA_D[+d]);
const normDigits = (s) => String(s == null ? '' : s)
  .replace(/[۰-۹]/g, (d) => String('۰۱۲۳۴۵۶۷۸۹'.indexOf(d)))
  .replace(/[٠-٩]/g, (d) => String('٠١٢٣٤٥٦٧٨٩'.indexOf(d)));
const nf = (n, d = 1) => {
  if (n == null || isNaN(n)) return '—';
  const v = Math.round(Number(n) * Math.pow(10, d)) / Math.pow(10, d);
  return faD(new Intl.NumberFormat('en-US', { maximumFractionDigits: d }).format(v));
};
const pct = (x, d = 0) => (x == null || isNaN(x) ? '—' : faD(new Intl.NumberFormat('en-US', { maximumFractionDigits: d, minimumFractionDigits: d }).format(x * 100)) + '٪');
const esc = (s) => String(s == null ? '' : s).replace(/[&<>"']/g, (c) => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' }[c]));
const sum = (arr, fn) => arr.reduce((a, b) => a + (fn ? fn(b) : b), 0);

const MONTH_NAMES = ['فروردین', 'اردیبهشت', 'خرداد', 'تیر', 'مرداد', 'شهریور', 'مهر', 'آبان', 'آذر', 'دی', 'بهمن', 'اسفند'];
const monthName = (mk) => (mk ? MONTH_NAMES[+mk.slice(5, 7) - 1] + ' ' + faD(mk.slice(0, 4)) : '—');
const monthLength = (mk) => { const m = +mk.slice(5, 7); return m <= 6 ? 31 : (m <= 11 ? 30 : 29); };
const dateToLabel = (d) => faD(d);

function todayJalali() {
  try {
    const parts = new Intl.DateTimeFormat('en-u-ca-persian-nu-latn', { year: 'numeric', month: '2-digit', day: '2-digit' }).formatToParts(new Date());
    const get = (t) => (parts.find((p) => p.type === t) || {}).value || '';
    const y = get('year').replace(/\D/g, ''), m = get('month').replace(/\D/g, ''), d = get('day').replace(/\D/g, '');
    if (y && m && d) return `${y}/${m.padStart(2, '0')}/${d.padStart(2, '0')}`;
  } catch (e) {}
  return '1405/10/02';
}

const STATUS = {
  high: { label: 'بالای تارگت', color: 'var(--good)' },
  near: { label: 'نزدیک تارگت', color: 'var(--warn)' },
  low: { label: 'کم‌کاری', color: 'var(--bad)' },
  none: { label: '—', color: 'var(--muted-2)' },
};
const USER_COLORS = ['#E85002', 'var(--chart-dark)', '#D9C3AB', '#A7A7A7', '#C10801', '#FF8A3D', '#8C6A4F', '#646464'];
const AVATAR_COLORS = ['linear-gradient(140deg,#FF9A52,#E85002)', '#2b2b2a', '#B79C7F', '#C10801', '#8f8f8f', '#F16001'];
const userColor = (name) => AVATAR_COLORS[Math.max(0, state.users.indexOf(name)) % AVATAR_COLORS.length];

/* =====================================================================
   منطق تقسیم سهم و محاسبات
   ===================================================================== */
function split(o) {
  const H = Number(o.millions) || 0;
  const has1 = !!(o.p1 && String(o.p1).trim());
  const has2 = !!(o.p2 && String(o.p2).trim());
  const g1 = has1 && o.s1 !== null && o.s1 !== undefined && o.s1 !== '' && !isNaN(Number(o.s1));
  const g2 = has2 && o.s2 !== null && o.s2 !== undefined && o.s2 !== '' && !isNaN(Number(o.s2));
  const known = (g1 ? Number(o.s1) : 0) + (g2 ? Number(o.s2) : 0);
  const blanks = (has1 && !g1 ? 1 : 0) + (has2 && !g2 ? 1 : 0);
  const each = (H - known) / (1 + blanks);
  const sh1 = has1 ? (g1 ? Number(o.s1) : each) : 0;
  const sh2 = has2 ? (g2 ? Number(o.s2) : each) : 0;
  const host = H - sh1 - sh2;
  const shares = {};
  const add = (n, v) => { if (n && v > 1e-9) shares[n] = (shares[n] || 0) + v; };
  add(o.user, host); if (has1) add(o.p1, sh1); if (has2) add(o.p2, sh2);
  return { host, sh1, sh2, shares, team: has1 || has2 };
}

function buildData() {
  const days = new Map(); const monthKeys = new Set();
  for (const o of state.orders) {
    if (!o.date || !/^\d{4}\/\d{2}\/\d{2}$/.test(o.date)) continue;
    const mk = o.date.slice(0, 7); monthKeys.add(mk);
    const sp = split(o);
    const m = Number(o.millions) || 0, pr = Number(o.price) || 0;
    let d = days.get(o.date);
    if (!d) { d = { date: o.date, month: mk, orders: 0, total: 0, income: 0, users: {}, teamOrders: 0 }; days.set(o.date, d); }
    d.orders++; d.total += m; d.income += m * pr; if (sp.team) d.teamOrders++;
    for (const k of Object.keys(sp.shares)) d.users[k] = (d.users[k] || 0) + sp.shares[k];
  }
  const dayArr = [...days.values()].sort((a, b) => a.date.localeCompare(b.date)).map((d) => {
    const activeUsers = Object.keys(d.users).filter((k) => d.users[k] > 1e-9).length;
    const target = activeUsers * state.target;
    const ach = target > 0 ? d.total / target : null;
    let status = 'none';
    if (d.total > 0) status = d.total >= target ? 'high' : (d.total >= target * state.threshold ? 'near' : 'low');
    return Object.assign({}, d, { activeUsers, target, ach, status });
  });
  return { dayArr, dayMap: new Map(dayArr.map((d) => [d.date, d])), months: [...monthKeys].sort() };
}

function monthData(mk) {
  const list = mk ? state.orders.filter((o) => o.date.slice(0, 7) === mk) : [];
  const dayArr = mk ? DATA.dayArr.filter((d) => d.month === mk) : [];
  const total = sum(list, (o) => Number(o.millions) || 0);
  const income = sum(list, (o) => (Number(o.millions) || 0) * (Number(o.price) || 0));
  let teamOrders = 0, teamMillions = 0, teamIncome = 0;
  for (const o of list) {
    if (split(o).team) { teamOrders++; teamMillions += Number(o.millions) || 0; teamIncome += (Number(o.millions) || 0) * (Number(o.price) || 0); }
  }
  const activeDays = dayArr.filter((d) => d.total > 0).length;
  const targetMonth = sum(dayArr, (d) => d.target);
  const ach = targetMonth > 0 ? total / targetMonth : null;

  /* وضعیت تسویهٔ کل سفارش‌ها در این ماه (مبلغ کل سفارش) */
  let settledIncome = 0, unsettledIncome = 0, settledOrders = 0, unsettledOrders = 0;
  for (const o of list) {
    const amt = (Number(o.millions) || 0) * (Number(o.price) || 0);
    if (o.settled) { settledIncome += amt; settledOrders++; } else { unsettledIncome += amt; unsettledOrders++; }
  }
  const settleRate = income > 0 ? settledIncome / income : 0;

  const usersStats = state.users.map((name) => {
    let tot = 0, hostOrders = 0, collabOrders = 0, active = 0, best = 0, bestDate = '', below = 0, above = 0;
    let earned = 0, settledEarned = 0, unsettledEarned = 0, settledOrdersU = 0, unsettledOrdersU = 0;
    for (const o of list) {
      const sp = split(o);
      const sh = sp.shares[name] || 0;
      if (sp.shares[name]) tot += sp.shares[name];
      if (sh > 1e-9) {
        const e = sh * (Number(o.price) || 0);
        earned += e;
        if (o.settled) { settledEarned += e; settledOrdersU++; } else { unsettledEarned += e; unsettledOrdersU++; }
      }
      if (o.user === name) hostOrders++;
      if ((o.p1 && o.p1 === name) || (o.p2 && o.p2 === name)) collabOrders++;
    }
    for (const d of dayArr) {
      const v = d.users[name] || 0;
      if (v > 1e-9) {
        active++;
        if (v > best) { best = v; bestDate = d.date; }
        if (v >= state.target) above++; else below++;
      }
    }
    return {
      name, total: tot, hostOrders, collabOrders, activeDays: active,
      avg: active > 0 ? tot / active : null, best, bestDate, below, above,
      ach: active > 0 ? tot / (active * state.target) : null,
      earned, settledEarned, unsettledEarned, settledOrders: settledOrdersU, unsettledOrders: unsettledOrdersU,
    };
  });

  const pmap = new Map();
  for (const o of list) {
    const pr = Number(o.price) || 0, m = Number(o.millions) || 0;
    const e = pmap.get(pr) || { price: pr, orders: 0, millions: 0, income: 0 };
    e.orders++; e.millions += m; e.income += m * pr; pmap.set(pr, e);
  }
  const priceStats = [...pmap.values()].sort((a, b) => b.millions - a.millions)
    .map((e) => Object.assign({}, e, { avg: e.millions / e.orders, share: income > 0 ? e.income / income : 0 }));

  const dim = mk ? monthLength(mk) : 0;
  const rows = [];
  for (let d = 1; d <= dim; d++) {
    const date = mk + '/' + String(d).padStart(2, '0');
    const dd = DATA.dayMap.get(date) || null;
    const activeUsers = dd ? dd.activeUsers : 0;
    const target = activeUsers * state.target;
    const totalD = dd ? dd.total : 0;
    const incomeD = dd ? dd.income : 0;
    let status = 'none';
    if (totalD > 0) status = totalD >= target ? 'high' : (totalD >= target * state.threshold ? 'near' : 'low');
    rows.push({ day: d, date, users: dd ? dd.users : {}, total: totalD, income: incomeD, orders: dd ? dd.orders : 0, target, ach: target > 0 ? totalD / target : null, status });
  }

  return {
    list, dayArr, total, income, ordersCount: list.length,
    teamOrders, teamMillions, teamIncome,
    soloOrders: list.length - teamOrders, soloMillions: total - teamMillions, soloIncome: income - teamIncome,
    activeDays, targetMonth, avgDaily: activeDays > 0 ? total / activeDays : null, ach,
    settledIncome, unsettledIncome, settledOrders, unsettledOrders, settleRate,
    usersStats, priceStats, rows, dim,
  };
}

/* =====================================================================
   آیکون‌ها
   ===================================================================== */
const ICONS = {
  dash: '<rect x="3" y="3" width="7" height="9" rx="1.5"/><rect x="14" y="3" width="7" height="5" rx="1.5"/><rect x="14" y="12" width="7" height="9" rx="1.5"/><rect x="3" y="16" width="7" height="5" rx="1.5"/>',
  orders: '<path d="M6 2h12a1 1 0 0 1 1 1v18l-3-2-3 2-3-2-3 2V3a1 1 0 0 1 1-1z"/><path d="M9 8h6M9 12h6"/>',
  calendar: '<rect x="3" y="4" width="18" height="17" rx="2"/><path d="M8 2v4M16 2v4M3 10h18"/>',
  chart: '<path d="M4 20V10M10 20V4M16 20v-7M22 20H2"/>',
  settings: '<path d="M4 6h10M18 6h2M4 12h2M10 12h10M4 18h8M16 18h4"/><circle cx="16" cy="6" r="2"/><circle cx="8" cy="12" r="2"/><circle cx="14" cy="18" r="2"/>',
  plus: '<path d="M12 5v14M5 12h14"/>',
  trash: '<path d="M4 7h16M9 7V4h6v3M6 7l1 13h10l1-13M10 11v6M14 11v6"/>',
  edit: '<path d="M4 20h4L19 9l-4-4L4 16v4z"/><path d="M13 7l4 4"/>',
  download: '<path d="M12 3v12M7 11l5 5 5-5M4 21h16"/>',
  upload: '<path d="M12 17V5M7 9l5-5 5 5M4 21h16"/>',
  users: '<circle cx="9" cy="8" r="3.5"/><path d="M2.5 20c.6-3.5 3.2-5.5 6.5-5.5s5.9 2 6.5 5.5"/><path d="M16 4.8a3.5 3.5 0 0 1 0 6.4M18.5 14.8c1.7.8 2.8 2.5 3 5.2"/>',
  coins: '<ellipse cx="12" cy="6" rx="8" ry="3"/><path d="M4 6v6c0 1.7 3.6 3 8 3s8-1.3 8-3V6"/><path d="M4 12v6c0 1.7 3.6 3 8 3s8-1.3 8-3v-6"/>',
  flame: '<path d="M12 3c1 4 5 5.5 5 10a5 5 0 0 1-10 0c0-2 1-3.5 2-4.5 0 2 1 3 2 3 0-3 .5-6 1-8.5z"/>',
  target: '<circle cx="12" cy="12" r="9"/><circle cx="12" cy="12" r="5"/><circle cx="12" cy="12" r="1.5"/>',
  tag: '<path d="M3 12V4a1 1 0 0 1 1-1h8l9 9-9 9-9-9z"/><circle cx="8" cy="8" r="1.5"/>',
  clock: '<circle cx="12" cy="12" r="9"/><path d="M12 7v5l3 2"/>',
  x: '<path d="M6 6l12 12M18 6L6 18"/>',
  check: '<path d="M4 12l5 5L20 6"/>',
  info: '<circle cx="12" cy="12" r="9"/><path d="M12 11v5M12 8h.01"/>',
  refresh: '<path d="M20 11a8 8 0 1 0-2.3 6.3M20 4v7h-7"/>',
  receipt: '<path d="M6 2h12v20l-3-2-3 2-3-2-3 2V2z"/><path d="M9 8h6M9 12h6M9 16h3"/>',
  sun: '<circle cx="12" cy="12" r="4"/><path d="M12 2v2M12 20v2M4.9 4.9l1.4 1.4M17.7 17.7l1.4 1.4M2 12h2M20 12h2M4.9 19.1l1.4-1.4M17.7 6.3l1.4-1.4"/>',
  moon: '<path d="M20 14.5A8.5 8.5 0 0 1 9.5 4 7 7 0 1 0 20 14.5z"/>',
  wallet: '<rect x="3" y="6" width="18" height="13" rx="2.5"/><path d="M3 10.5h18M15.5 15h2.5"/>',
  user: '<circle cx="12" cy="8" r="4"/><path d="M4 21c.8-4 4-6.5 8-6.5s7.2 2.5 8 6.5"/>',
  back: '<path d="M9 6l6 6-6 6"/>',
};
function ic(name, size = 18) {
  return `<svg class="ic" width="${size}" height="${size}" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.8" stroke-linecap="round" stroke-linejoin="round">${ICONS[name] || ''}</svg>`;
}

/* =====================================================================
   نمودارها (SVG با رنگ‌های وابسته به تم)
   ===================================================================== */
function niceMax(v) {
  /* سقف محور را طوری انتخاب می‌کند که ۴ خط افقی همیشه عددهای تمیز و رُند داشته باشند */
  if (!v || v <= 0) return 4;
  const raw = v / 4;
  const exp = Math.floor(Math.log10(raw));
  const base = Math.pow(10, exp);
  const f = raw / base;
  const cands = [1, 1.25, 1.5, 2, 2.5, 3, 4, 5, 6, 7, 8, 10];
  const n = cands.find((c) => f <= c + 1e-9) || 10;
  return Math.round(n * base * 4 * 100) / 100;
}
function axNum(v) {
  const r = Math.round(v * 100) / 100;
  return nf(r, Number.isInteger(r) ? 0 : (Number.isInteger(r * 10) ? 1 : 2));
}
function emptyState(text = 'داده‌ای برای نمایش وجود ندارد') {
  return `<div class="empty"><div class="big">◌</div>${esc(text)}</div>`;
}

/* =====================================================================
   تولتیپ نمودارها (Tooltip)
   هر عنصر نمودار با data-tip به یک رکورد در TIPS وصل می‌شود؛ با هاور ماوس
   (یا لمس روی گوشی) یک باکس شناور کنار نشانگر باز می‌شود و جزئیات را نشان می‌دهد.
   ===================================================================== */
let TIPS = [];
function tipId(data) { TIPS.push(data); return TIPS.length - 1; }
function tipAttr(data) { return ` data-tip="${tipId(data)}"`; }

let _tipEl = null, _tipCur = null, _tipHideT = null;
function tipEl() {
  if (!_tipEl) {
    _tipEl = document.createElement('div');
    _tipEl.className = 'chart-tip';
    _tipEl.setAttribute('role', 'tooltip');
    document.body.appendChild(_tipEl);
  }
  return _tipEl;
}
function placeTip(x, y) {
  const el = _tipEl;
  if (!el) return;
  const w = el.offsetWidth, h = el.offsetHeight, pad = 8, off = 16;
  let left = x + off, top = y + off;
  if (left + w > innerWidth - pad) left = x - w - off;
  if (left < pad) left = pad;
  if (top + h > innerHeight - pad) top = y - h - off;
  if (top < pad) top = pad;
  el.style.left = Math.round(left) + 'px';
  el.style.top = Math.round(top) + 'px';
}
function showTip(target, x, y) {
  const d = TIPS[+target.dataset.tip];
  if (!d) return;
  const el = tipEl();
  el.textContent = '';
  const title = document.createElement('div');
  title.className = 'ct-title';
  title.textContent = d.title || '';
  el.appendChild(title);
  if (d.sub) {
    const sub = document.createElement('div');
    sub.className = 'ct-sub';
    sub.textContent = d.sub;
    el.appendChild(sub);
  }
  if (d.rows && d.rows.length) {
    const box = document.createElement('div');
    box.className = 'ct-rows';
    d.rows.forEach((r) => {
      const row = document.createElement('div');
      row.className = 'ct-row';
      if (r[0]) { const dot = document.createElement('i'); dot.style.background = r[0]; row.appendChild(dot); }
      const lab = document.createElement('span');
      lab.textContent = r[1];
      row.appendChild(lab);
      const val = document.createElement('b');
      val.textContent = r[2];
      row.appendChild(val);
      box.appendChild(row);
    });
    el.appendChild(box);
  }
  if (d.foot) {
    const foot = document.createElement('div');
    foot.className = 'ct-foot';
    foot.textContent = d.foot;
    el.appendChild(foot);
  }
  el.classList.add('show');
  _tipCur = target;
  placeTip(x, y);
}
function hideTip() {
  if (_tipHideT) { clearTimeout(_tipHideT); _tipHideT = null; }
  if (_tipEl) _tipEl.classList.remove('show');
  _tipCur = null;
}
function initTips() {
  const findTip = (e) => (e.target && e.target.closest ? e.target.closest('[data-tip]') : null);
  document.addEventListener('mouseover', (e) => {
    const t = findTip(e);
    if (!t || t === _tipCur) return;
    showTip(t, e.clientX, e.clientY);
  });
  document.addEventListener('mousemove', (e) => {
    if (!_tipCur) return;
    const t = findTip(e);
    if (t !== _tipCur) { hideTip(); return; }
    placeTip(e.clientX, e.clientY);
  });
  document.addEventListener('mouseout', (e) => {
    if (!_tipCur) return;
    if (e.relatedTarget && _tipCur.contains(e.relatedTarget)) return;
    hideTip();
  });
  /* لمس روی گوشی: تولتیپ بالای عنصر باز می‌شود و بعد از چند ثانیه خودش بسته می‌شود */
  document.addEventListener('touchstart', (e) => {
    const t = findTip(e);
    if (!t) { if (_tipCur) hideTip(); return; }
    const r = t.getBoundingClientRect();
    showTip(t, r.left + r.width / 2, Math.max(8, r.top + Math.min(r.height / 2, 60)));
    if (_tipHideT) clearTimeout(_tipHideT);
    _tipHideT = setTimeout(hideTip, 3200);
  }, { passive: true });
  window.addEventListener('scroll', () => { if (_tipCur) hideTip(); }, { passive: true });
}

/* ستون‌های پشته‌ای: بخش تیره = تحقق تا تارگت، بخش نارنجی هاشور = مازاد بر تارگت */
function dailyTrendSVG(M, W = 400) {
  const H = 240, pl = 42, pr = 8, pt = 16, pb = 28;
  const pw = W - pl - pr, ph = H - pt - pb;
  const dim = M.dim || 31;
  const maxV = niceMax(Math.max(...M.rows.map((r) => Math.max(r.total, 0)), 1));
  const step = pw / dim;
  let out = `<svg viewBox="0 0 ${W} ${H}" class="chart-svg" preserveAspectRatio="xMidYMid meet"><defs>
    <pattern id="pOrange" width="6" height="6" patternUnits="userSpaceOnUse" patternTransform="rotate(45)"><rect width="6" height="6" fill="#F16001"/><rect width="2.4" height="6" fill="#FF9A52" opacity=".85"/></pattern>
  </defs>`;
  for (let i = 0; i <= 4; i++) {
    const y = pt + ph * i / 4, val = maxV * (1 - i / 4);
    out += `<line x1="${pl}" y1="${y}" x2="${W - pr}" y2="${y}" style="stroke:var(--grid)" stroke-width="1"/>`;
    out += `<text x="${pl - 8}" y="${y + 4}" text-anchor="end" class="ax">${axNum(val)}</text>`;
  }
  const bw = Math.min(step * 0.6, 22);
  M.rows.forEach((r, i) => {
    const cx = pl + step * (i + 0.5);
    const x = cx - bw / 2;
    const diff = r.total - r.target;
    const rows = r.total > 0 ? [
      ['var(--chart-dark)', 'تحویل‌شده', `${nf(r.total, 1)} میلیون`],
      [null, 'تارگت تیم', `${nf(r.target, 1)} میلیون`],
      [null, 'تحقق تارگت', r.ach == null ? '—' : pct(r.ach, 0)],
      diff >= 0 ? ['#F16001', 'مازاد بر تارگت', `+${nf(diff, 1)} میلیون`] : ['var(--bad)', 'کسری تا تارگت', `${nf(Math.abs(diff), 1)} میلیون`],
      ['var(--accent)', 'درآمد روز', `${nf(r.income, 0)} تومان`],
      [null, 'تعداد سفارش', faD(r.orders)],
    ] : [
      [null, 'تحویل‌شده', '۰ میلیون'],
      [null, 'وضعیت', 'بدون فعالیت'],
    ];
    const tip = {
      title: `روز ${faD(r.day)}`,
      sub: `${monthName(r.date.slice(0, 7))} • ${r.total > 0 ? STATUS[r.status].label : 'بدون فعالیت'}`,
      rows,
      foot: r.total > 0 ? `تارگت روزانه هر نفر: ${nf(state.target, 1)} میلیون` : 'در این روز سفارشی ثبت نشده است',
    };
    out += `<g class="bar"${tipAttr(tip)}>`;
    out += `<rect class="hit" x="${pl + step * i}" y="${pt}" width="${step}" height="${ph + 14}" fill="transparent"/>`;
    if (r.total > 0) {
      const hAll = ph * r.total / maxV;
      const darkVal = Math.min(r.total, r.target);
      const hDark = ph * darkVal / maxV;
      const hOver = Math.max(hAll - hDark, 0);
      const yAll = pt + ph - hAll;
      if (hDark > 0) out += `<rect x="${x}" y="${pt + ph - hDark}" width="${bw}" height="${Math.max(hDark, 1.5)}" rx="5" style="fill:var(--chart-dark)"/>`;
      if (hOver > 0.5) out += `<rect x="${x}" y="${yAll}" width="${bw}" height="${hOver + 1}" rx="5" fill="url(#pOrange)" stroke="#F16001" stroke-width="0.6"/>`;
    } else {
      out += `<rect x="${x}" y="${pt + ph - 2}" width="${bw}" height="2" rx="1" style="fill:var(--card-3)"/>`;
    }
    out += `</g>`;
    if ((i + 1) % 2 === 1) out += `<text x="${cx}" y="${H - 8}" text-anchor="middle" class="ax">${faD(r.day)}</text>`;
  });
  return out + '</svg>';
}

function areaIncomeSVG(M, W = 700) {
  const H = 240, pl = 56, pr = 14, pt = 18, pb = 28;
  const pw = W - pl - pr, ph = H - pt - pb;
  const dim = M.dim || 31;
  const maxV = niceMax(Math.max(...M.rows.map((r) => r.income), 1));
  const step = pw / dim;
  let out = `<svg viewBox="0 0 ${W} ${H}" class="chart-svg"><defs>
    <linearGradient id="gAreaO" x1="0" y1="0" x2="0" y2="1"><stop offset="0" stop-color="#F16001" stop-opacity=".38"/><stop offset="1" stop-color="#F16001" stop-opacity=".02"/></linearGradient>
  </defs>`;
  for (let i = 0; i <= 4; i++) {
    const y = pt + ph * i / 4, val = maxV * (1 - i / 4);
    out += `<line x1="${pl}" y1="${y}" x2="${W - pr}" y2="${y}" style="stroke:var(--grid)"/>`;
    out += `<text x="${pl - 8}" y="${y + 4}" text-anchor="end" class="ax">${axNum(val)}</text>`;
  }
  const pts = M.rows.map((r, i) => [pl + step * (i + 0.5), pt + ph - (r.income > 0 ? ph * r.income / maxV : 0), r]);
  const line = pts.map((p) => `${p[0].toFixed(1)},${p[1].toFixed(1)}`).join(' ');
  const base = pt + ph;
  out += `<polygon points="${pl + step * 0.5},${base} ${line} ${pl + step * (dim - 0.5)},${base}" fill="url(#gAreaO)"/>`;
  out += `<polyline points="${line}" fill="none" stroke="#E85002" stroke-width="2.4" stroke-linejoin="round" stroke-linecap="round"/>`;
  pts.forEach((p, i) => {
    if (p[2].income > 0) out += `<circle cx="${p[0].toFixed(1)}" cy="${p[1].toFixed(1)}" r="3.6" style="fill:var(--card)" stroke="#E85002" stroke-width="2.2"/>`;
    if ((i + 1) % 2 === 1) out += `<text x="${p[0]}" y="${H - 8}" text-anchor="middle" class="ax">${faD(p[2].day)}</text>`;
  });
  /* نواحی نامرئی هر روز برای هاور/لمس و نمایش تولتیپ */
  M.rows.forEach((r, i) => {
    const tip = {
      title: `روز ${faD(r.day)}`,
      sub: `${monthName(r.date.slice(0, 7))} • ${r.total > 0 ? STATUS[r.status].label : 'بدون فعالیت'}`,
      rows: [
        ['var(--accent)', 'درآمد روز', `${nf(r.income, 0)} تومان`],
        ['var(--chart-dark)', 'تحویل‌شده', `${nf(r.total, 1)} میلیون`],
        [null, 'تعداد سفارش', faD(r.orders)],
        [null, 'میانگین قیمت هر میلیون', r.total > 0 ? `${nf(r.income / r.total, 0)} تومان` : '—'],
      ],
      foot: `سهم از درآمد ماه: ${pct(M.income > 0 ? r.income / M.income : 0, 0)}`,
    };
    out += `<rect class="hit" x="${pl + step * i}" y="${pt}" width="${step}" height="${ph + 14}" fill="transparent"${tipAttr(tip)}/>`;
  });
  return out + '</svg>';
}

function vBarSVG(items, W = 500) {
  if (!items.length) return emptyState();
  const H = 236, pl = 44, pr = 12, pt = 24, pb = 30;
  const pw = W - pl - pr, ph = H - pt - pb;
  const maxV = niceMax(Math.max(...items.map((i) => i.value || 0), 1));
  const step = pw / items.length, bw = Math.min(step * 0.36, 46);
  let out = `<svg viewBox="0 0 ${W} ${H}" class="chart-svg"><defs>
    <linearGradient id="gBarO" x1="0" y1="0" x2="0" y2="1"><stop offset="0" stop-color="#FF9A52"/><stop offset="1" stop-color="#E85002"/></linearGradient>
  </defs>`;
  for (let i = 0; i <= 4; i++) {
    const y = pt + ph * i / 4, val = maxV * (1 - i / 4);
    out += `<line x1="${pl}" y1="${y}" x2="${W - pr}" y2="${y}" style="stroke:var(--grid)"/>`;
    out += `<text x="${pl - 8}" y="${y + 4}" text-anchor="end" class="ax">${axNum(val)}</text>`;
  }
  items.forEach((it, i) => {
    const u = it.u || {};
    const cx = pl + step * (i + 0.5);
    const h = it.value > 0 ? ph * it.value / maxV : 0, y = pt + ph - h;
    const tip = {
      title: it.label,
      sub: 'میانگین میلیون روزانه',
      rows: [
        ['#F16001', 'میانگین روزانه', `${nf(it.value, 1)} میلیون`],
        [null, 'جمع تحویلی', `${nf(u.total == null ? it.value : u.total, 1)} میلیون`],
        [null, 'روزهای فعال', faD(u.activeDays || 0)],
        [null, 'بهترین روز', u.best ? `${nf(u.best, 1)} میلیون • ${faD(u.bestDate)}` : '—'],
        [null, 'تحقق تارگت', u.ach == null ? '—' : pct(u.ach, 0)],
      ],
      foot: `تارگت روزانه هر نفر: ${nf(state.target, 1)} میلیون`,
    };
    out += `<g class="bar"${tipAttr(tip)}>`;
    out += `<rect class="hit" x="${pl + step * i}" y="${pt}" width="${step}" height="${ph + 14}" fill="transparent"/>`;
    out += `<rect x="${cx - bw / 2}" y="${y}" width="${bw}" height="${Math.max(h, 0)}" rx="7" fill="url(#gBarO)"/>`;
    if (it.value > 0) out += `<text x="${cx}" y="${y - 7}" text-anchor="middle" class="val">${nf(it.value, 1)}</text>`;
    out += `<text x="${cx}" y="${H - 8}" text-anchor="middle" class="ax">${esc(it.label)}</text>`;
    out += `</g>`;
  });
  return out + '</svg>';
}

function donutSVG(items, centerValue, centerLabel, opts = {}) {
  const size = 190, th = 24, cx = size / 2, r = (size - th) / 2 - 6, C = 2 * Math.PI * r;
  const total = sum(items, (i) => i.value);
  const pos = items.filter((i) => i.value > 0);
  const tipFor = (it) => {
    const frac = total > 0 ? it.value / total : 0;
    const rows = [[it.color, 'تحویل‌شده', `${nf(it.value, 1)} میلیون`]];
    (it.rows || []).forEach((x) => rows.push(x));
    rows.push([null, 'سهم از کل', pct(frac, 1)]);
    return { title: it.label, sub: opts.sub || '', rows, foot: opts.foot || '' };
  };
  let segs = '';
  if (total <= 0) {
    segs = `<circle cx="${cx}" cy="${cx}" r="${r}" fill="none" style="stroke:var(--card-3)" stroke-width="${th}"/>`;
  } else if (pos.length === 1) {
    const it = pos[0];
    segs = `<circle cx="${cx}" cy="${cx}" r="${r}" fill="none" style="stroke:${it.color}" stroke-width="${th}"${tipAttr(tipFor(it))}/>`;
  } else {
    let off = 0;
    for (const it of items) {
      if (it.value <= 0) continue;
      const frac = it.value / total, len = frac * C, dash = Math.max(len - 2.2, 0.8);
      segs += `<circle cx="${cx}" cy="${cx}" r="${r}" fill="none" style="stroke:${it.color}" stroke-width="${th}" stroke-dasharray="${dash.toFixed(2)} ${(C - dash).toFixed(2)}" stroke-dashoffset="${(-off).toFixed(2)}" transform="rotate(-90 ${cx} ${cx})"${tipAttr(tipFor(it))}/>`;
      off += len;
    }
  }
  return `<svg viewBox="0 0 ${size} ${size}" class="donut-svg">${segs}<text x="${cx}" y="${cx + 2}" text-anchor="middle" class="donut-val">${centerValue}</text><text x="${cx}" y="${cx + 19}" text-anchor="middle" class="donut-lab">${centerLabel}</text></svg>`;
}

function userBarsHTML(stats) {
  const active = stats.filter((u) => u.total > 0);
  if (!active.length) return emptyState();
  const max = Math.max(...stats.map((u) => u.total), 0.0001);
  const grand = sum(stats, (u) => u.total);
  return `<div class="hbars">` + stats.map((u, i) => {
    const c = USER_COLORS[i % USER_COLORS.length];
    const bg = i === 0 ? 'linear-gradient(90deg,#FF9A52,#E85002 70%,#C10801)' : c;
    const tip = {
      title: u.name,
      sub: 'سهم از میلیون تحویلی ماه',
      rows: [
        [c, 'جمع تحویلی', `${nf(u.total, 1)} میلیون`],
        [null, 'سهم از کل', pct(grand > 0 ? u.total / grand : 0, 0)],
        ['var(--good)', 'درآمد سهم', `${nf(u.earned || 0, 0)} تومان`],
        [u.unsettledEarned > 0 ? 'var(--warn)' : null, 'مانده (تسویه‌نشده)', `${nf(u.unsettledEarned || 0, 0)} تومان`],
        [null, 'سفارش اصلی', faD(u.hostOrders)],
        [null, 'همکاری در تیمی', faD(u.collabOrders)],
        [null, 'روزهای فعال', faD(u.activeDays)],
        [null, 'میانگین روزانه', u.avg == null ? '—' : `${nf(u.avg, 1)} میلیون`],
      ],
      foot: u.activeDays ? (u.below ? `${faD(u.below)} روز زیر تارگت، ${faD(u.above)} روز بالای تارگت` : `${faD(u.above)} روز بالای تارگت`) : 'بدون فعالیت در این ماه',
    };
    return `<div class="hrow"${tipAttr(tip)}><div class="hname">${uLink(u.name)}</div><div class="htrack"><div class="hfill" style="width:${(u.total / max * 100).toFixed(1)}%;background:${bg}"></div></div><div class="hval">${nf(u.total, 1)}</div></div>`;
  }).join('') + `</div><div class="chart-note">مجموع سهم هر نفر از میلیون تحویلی (اصلی + همکاری)</div>`;
}

function achievementHTML(stats) {
  const active = stats.filter((u) => u.ach != null);
  if (!active.length) return emptyState();
  return `<div class="achlist">` + stats.map((u) => {
    const a = u.ach;
    const col = a == null ? 'var(--muted-2)' : a >= 1 ? 'var(--good)' : a >= state.threshold ? 'var(--warn)' : 'var(--bad)';
    const w = a == null ? 0 : Math.min(a, 1.5) / 1.5 * 100;
    const tip = {
      title: u.name,
      sub: 'تحقق تارگت در روزهای فعال',
      rows: [
        [col, 'درصد تحقق', a == null ? '—' : pct(a, 0)],
        [null, 'جمع تحویلی', `${nf(u.total, 1)} میلیون`],
        ['var(--good)', 'درآمد سهم', `${nf(u.earned || 0, 0)} تومان`],
        [null, 'تارگت روزهای فعال', u.activeDays ? `${nf(u.activeDays * state.target, 1)} میلیون` : '—'],
        [null, 'روزهای بالای تارگت', faD(u.above)],
        [null, 'روزهای زیر تارگت', faD(u.below)],
        [null, 'میانگین روزانه', u.avg == null ? '—' : `${nf(u.avg, 1)} میلیون`],
      ],
      foot: 'خط عمودی روی نوار = تارگت ۱۰۰٪',
    };
    return `<div class="achrow"${tipAttr(tip)}><div class="hname">${uLink(u.name)}</div><div class="achtrack"><div class="achfill" style="width:${w.toFixed(1)}%;background:${col}"></div><div class="achmark" title="تارگت ۱۰۰٪"></div></div><div class="hval" style="color:${col}">${a == null ? '—' : pct(a, 0)}</div></div>`;
  }).join('') + `</div><div class="chart-note">خط عمودی = تارگت ۱۰۰٪ • مقیاس تا ۱۵۰٪</div>`;
}

/* کارت وضعیت تسویه: مبلغ دریافتی (تسویه‌شده) در برابر مانده (تسویه‌نشده) — سطح کل سفارش */
function settleCardHTML(M, cardClass = 'chart-card sp12') {
  const rate = Math.max(0, Math.min(1, M.settleRate || 0));
  const allDone = M.unsettledOrders === 0;
  const none = M.settledOrders === 0;
  return `<div class="${cardClass} settle-card">
    <div class="card-head">
      <div><div class="card-title">${ic('wallet')} وضعیت تسویه با مشتری‌ها</div><div class="card-sub">مبلغ سفارش‌های تسویه‌شده در برابر ماندهٔ دریافتنی — ${monthName(ui.month)}</div></div>
      <span class="pill ${allDone ? 'high' : 'near'}">${allDone ? 'همه تسویه شده' : (none ? 'بدون تسویه' : `${nf(M.unsettledIncome, 0)} تومان مانده`)}</span>
    </div>
    <div class="settle-grid">
      <div class="settle-stat ok">
        <div class="ss-top"><span class="ss-ic">${ic('check', 15)}</span><span class="ss-l">دریافتی (تسویه‌شده)</span></div>
        <div class="ss-v">${nf(M.settledIncome, 0)}<small>تومان</small></div>
        <div class="ss-s">${faD(M.settledOrders)} سفارش از ${faD(M.ordersCount)} سفارش</div>
      </div>
      <div class="settle-stat warn">
        <div class="ss-top"><span class="ss-ic">${ic('clock', 15)}</span><span class="ss-l">مانده (تسویه‌نشده)</span></div>
        <div class="ss-v">${nf(M.unsettledIncome, 0)}<small>تومان</small></div>
        <div class="ss-s">${M.unsettledOrders ? `${faD(M.unsettledOrders)} سفارش در انتظار تسویه` : 'همهٔ سفارش‌ها تسویه شده‌اند'}</div>
      </div>
      <div class="settle-progress">
        <div class="sp-head"><span>درصد تسویهٔ مبلغ ماه</span><b>${pct(rate, 0)}</b></div>
        <div class="settle-bar"><i class="ok" style="width:${(rate * 100).toFixed(1)}%"></i></div>
        <div class="sp-foot"><span>${nf(M.settledIncome, 0)} تومان دریافت شده</span><span>از ${nf(M.income, 0)} تومان</span></div>
      </div>
    </div>
  </div>`;
}

/* =====================================================================
   رندر: داشبورد (بنتو)
   ===================================================================== */
function renderRecentOrders() {
  const list = state.orders.slice().sort((a, b) => (b.date || '').localeCompare(a.date || '') || String(b.id).localeCompare(String(a.id))).slice(0, 6);
  if (!list.length) return emptyState('هنوز سفارشی ثبت نشده است.');
  return `<div style="overflow:auto"><table class="recent-table"><thead><tr>
      <th>سفارش</th><th>تاریخ</th><th>میلیون</th><th>مبلغ کل (تومان)</th><th>نوع</th><th>تسویه</th><th></th>
    </tr></thead><tbody>` + list.map((o) => {
    const sp = split(o);
    const total = (Number(o.millions) || 0) * (Number(o.price) || 0);
    const partners = [o.p1 && `${o.p1} ${nf(sp.sh1, 1)}`, o.p2 && `${o.p2} ${nf(sp.sh2, 1)}`].filter(Boolean).join(' • ');
    return `<tr>
      <td><button type="button" class="ord-user ord-link" data-u="${esc(o.user)}" onclick="openProfile(this.dataset.u)" title="مشاهدهٔ پروفایل ${esc(o.user)}"><span class="ord-av" style="background:${userColor(o.user)}">${esc(String(o.user || '?').slice(0, 1))}</span><span class="ord-txt"><b>${esc(o.user)}</b><small>${sp.team ? 'تیمی • ' + esc(partners) : 'سفارش تکی'}</small></span></button></td>
      <td class="muted">${faD(o.date)}</td>
      <td class="strong">${nf(o.millions, 1)}</td>
      <td>${nf(total, 0)}</td>
      <td>${sp.team ? '<span class="sdot accent"></span><span style="color:var(--accent);font-weight:800">تیمی</span>' : '<span class="sdot gray"></span><span class="muted">تکی</span>'}</td>
      <td>${settlePill(o)}</td>
      <td class="c"><button class="icon-btn" onclick="editOrder('${o.id}')" title="ویرایش">${ic('edit', 14)}</button></td>
    </tr>`;
  }).join('') + `</tbody></table></div>`;
}

function renderDashboard() {
  TIPS = [];
  hideTip();
  const mk = ui.month;
  const M = monthData(mk);
  const el = document.getElementById('page-dashboard');
  if (!mk || !M.ordersCount) {
    _dashCharts = null;
    el.innerHTML = `<div class="card">${emptyState('برای این ماه سفارشی ثبت نشده است. از بخش «سفارش‌ها» اولین سفارش را ثبت کنید.')}</div>`;
    return;
  }
  const st = M.ach == null ? 'none' : (M.ach >= 1 ? 'high' : (M.ach >= state.threshold ? 'near' : 'low'));
  const stLabel = st === 'high' ? 'بالای تارگت' : st === 'near' ? 'نزدیک تارگت' : st === 'low' ? 'کم‌کاری' : '—';
  const avgPrice = M.total > 0 ? M.income / M.total : null;
  const bestDay = M.rows.reduce((a, b) => (b.total > (a ? a.total : 0) ? b : a), null);
  const goalPct = M.ach == null ? 0 : Math.min(M.ach, 1.5) / 1.5 * 100;
  const teamShare = M.total > 0 ? M.teamMillions / M.total : 0;

  const priceItems = M.priceStats.map((p, i) => ({
    label: nf(p.price, 0) + ' تومان', value: p.millions, color: USER_COLORS[i % USER_COLORS.length],
    rows: [
      ['var(--accent)', 'درآمد', `${nf(p.income, 0)} تومان`],
      [null, 'تعداد سفارش', faD(p.orders)],
      [null, 'میانگین هر سفارش', `${nf(p.avg, 1)} میلیون`],
    ],
  }));
  const teamItems = [
    { label: 'تیمی', value: M.teamMillions, color: 'var(--accent)', rows: [
      ['var(--accent)', 'درآمد', `${nf(M.teamIncome, 0)} تومان`],
      [null, 'تعداد سفارش', faD(M.teamOrders)],
    ] },
    { label: 'تکی', value: M.soloMillions, color: 'var(--chart-dark)', rows: [
      ['var(--chart-dark)', 'درآمد', `${nf(M.soloIncome, 0)} تومان`],
      [null, 'تعداد سفارش', faD(M.soloOrders)],
    ] },
  ];
  const avgItems = M.usersStats.filter((u) => u.avg != null).map((u) => ({ label: u.name, value: u.avg, u }));

  el.innerHTML = `
  <div class="bento">
    <!-- ستون خلاصه -->
    <div class="colstack sp4">
      <div class="card summary-card">
        <div class="summary-top">
          <span class="kicker">کل میلیون تحویلی</span>
          <span class="tag-pill">${ic('calendar', 13)} ${monthName(mk)}</span>
        </div>
        <div class="big-num">${nf(M.total, 1)}<small>میلیون</small></div>
        <div class="delta-row">
          <span class="pill ${st}">${M.ach == null ? '—' : pct(M.ach, 0)} ${stLabel}</span>
          <span>${faD(M.ordersCount)} سفارش در این ماه</span>
        </div>
        <div class="btn-row">
          <button class="btn dark" onclick="quickAdd()">${ic('plus', 15)} ثبت سفارش</button>
          <button class="btn ghost" onclick="setPage('monthly')">گزارش ماهانه</button>
        </div>
        <div class="mini-grid">
          <div class="mini"><div class="m-top">${ic('receipt', 12)} تعداد سفارش</div><div class="m-val">${faD(M.ordersCount)}</div><div class="m-sub">${M.teamOrders ? faD(M.teamOrders) + ' تیمی' : 'همه تکی'}</div></div>
          <div class="mini"><div class="m-top">${ic('calendar', 12)} روزهای فعال</div><div class="m-val">${faD(M.activeDays)}</div><div class="m-sub">از ${faD(M.dim)} روز</div></div>
          <div class="mini"><div class="m-top">${ic('tag', 12)} میانگین قیمت</div><div class="m-val">${nf(avgPrice, 0)}</div><div class="m-sub">تومان هر میلیون</div></div>
        </div>
      </div>
      <div class="card goal-card">
        <div class="goal-head">
          <b>تحقق تارگت ماه</b>
          <span class="pill ${st}">${M.ach == null ? '—' : pct(M.ach, 0)}</span>
        </div>
        <div class="progress"><i style="width:${goalPct.toFixed(1)}%"></i></div>
        <div class="goal-labels">
          <span>${nf(M.total, 1)} میلیون از ${nf(M.targetMonth, 1)} میلیون</span>
          <span>تارگت روزانه هر نفر: ${nf(state.target, 1)} میلیون</span>
        </div>
      </div>
    </div>

    <!-- ۲×۲ کارت‌های آماری -->
    <div class="stat-grid sp4">
      <div class="stat-card highlight">
        <div class="s-top"><span class="s-label">درآمد کل ماه</span><span class="stat-ic">${ic('coins', 16)}</span></div>
        <div class="s-val">${nf(M.income, 0)}<small>تومان</small></div>
        <div class="s-sub"><span class="pill">${faD(M.ordersCount)} سفارش</span><span>میانگین هر سفارش ${nf(M.ordersCount ? M.income / M.ordersCount : null, 0)} تومان</span></div>
      </div>
      <div class="stat-card">
        <div class="s-top"><span class="s-label">میانگین روزانه</span><span class="stat-ic">${ic('chart', 16)}</span></div>
        <div class="s-val">${nf(M.avgDaily, 1)}<small>میلیون</small></div>
        <div class="s-sub"><span class="pill high">${faD(M.activeDays)} روز فعال</span></div>
      </div>
      <div class="stat-card">
        <div class="s-top"><span class="s-label">سفارش‌های تیمی</span><span class="stat-ic">${ic('users', 16)}</span></div>
        <div class="s-val">${faD(M.teamOrders)}<small>سفارش</small></div>
        <div class="s-sub"><span class="pill violet">${nf(M.teamMillions, 1)} میلیون • ${pct(teamShare, 0)} فروش</span></div>
      </div>
      <div class="stat-card">
        <div class="s-top"><span class="s-label">بهترین روز ماه</span><span class="stat-ic">${ic('flame', 16)}</span></div>
        <div class="s-val">${bestDay && bestDay.total > 0 ? nf(bestDay.total, 1) : '—'}<small>میلیون</small></div>
        <div class="s-sub">${bestDay && bestDay.total > 0 ? `<span class="pill blue">${faD(bestDay.date)}</span>` : '<span class="muted">بدون فعالیت</span>'}</div>
      </div>
    </div>

    <!-- نمودار روند روزانه -->
    <div class="chart-card sp4 trend-card">
      <div class="card-head">
        <div><div class="card-title">${ic('chart')} روند فروش روزانه</div><div class="card-sub">میلیون تحویلی هر روز نسبت به تارگت تیم</div></div>
      </div>
      <div class="legend" style="margin-bottom:4px">
        <span><i style="background:var(--chart-dark)"></i>تا تارگت</span>
        <span><i style="background:#F16001"></i>مازاد بر تارگت</span>
      </div>
      <div class="chart-host" data-chart="trend"></div>
    </div>

    <!-- وضعیت تسویه (تمام‌عرض، بعد از ردیف اول) -->
    ${settleCardHTML(M)}

    <!-- ردیف ۲ -->
    <div class="chart-card sp7">
      <div class="card-head">
        <div><div class="card-title">${ic('coins')} روند درآمد روزانه</div><div class="card-sub">مجموع مبلغ کل سفارش‌های هر روز (تومان)</div></div>
      </div>
      <div class="chart-host" data-chart="area"></div>
    </div>
    <div class="chart-card sp5">
      <div class="card-head">
        <div><div class="card-title">${ic('target')} درصد تحقق تارگت کاربران</div><div class="card-sub">نسبت میلیون تحویلی به تارگت روزهای فعال هر نفر</div></div>
      </div>
      ${achievementHTML(M.usersStats)}
    </div>

    <!-- ردیف ۳ -->
    <div class="chart-card sp4">
      <div class="card-head"><div><div class="card-title">${ic('users')} میلیون تحویلی هر کاربر</div><div class="card-sub">سهم کاربر اصلی + همکاری در سفارش‌های تیمی</div></div></div>
      ${userBarsHTML(M.usersStats)}
    </div>
    <div class="chart-card sp4">
      <div class="card-head"><div><div class="card-title">${ic('tag')} سهم قیمت‌ها از میلیون تحویلی</div><div class="card-sub">کدام قیمت هر میلیون بیشتر فروش داشته؟</div></div></div>
      <div class="donut-wrap">
        ${donutSVG(priceItems, nf(M.total, 1), 'میلیون', { sub: 'سهم قیمت‌ها از میلیون تحویلی', foot: 'قیمت هر میلیون (تومان)' })}
        <div class="dlegend">${M.priceStats.map((p, i) => `<div class="li"><i style="background:${USER_COLORS[i % USER_COLORS.length]}"></i><span>${nf(p.price, 0)} تومان</span><b>${pct(M.total > 0 ? p.millions / M.total : 0, 0)}</b></div>`).join('')}</div>
      </div>
    </div>
    <div class="chart-card sp4">
      <div class="card-head"><div><div class="card-title">${ic('users')} سهم سفارش‌های تیمی</div><div class="card-sub">از کل میلیون تحویلی ماه</div></div></div>
      <div class="donut-wrap">
        ${donutSVG(teamItems, pct(teamShare, 0), 'سهم تیمی', { sub: 'سفارش‌های تیمی در برابر تکی', foot: 'از کل میلیون تحویلی ماه' })}
        <div class="dlegend">
          <div class="li"><i style="background:var(--accent)"></i><span>تیمی</span><b>${nf(M.teamMillions, 1)}</b></div>
          <div class="li"><i style="background:var(--chart-dark)"></i><span>تکی</span><b>${nf(M.soloMillions, 1)}</b></div>
          <div class="li" style="color:var(--muted);font-size:10.5px"><span>${faD(M.teamOrders)} سفارش تیمی از ${faD(M.ordersCount)} سفارش</span></div>
        </div>
      </div>
    </div>

    <!-- ردیف ۴ -->
    <div class="chart-card sp5">
      <div class="card-head"><div><div class="card-title">${ic('chart')} میانگین میلیون روزانه هر کاربر</div><div class="card-sub">میانگین سهم روزهایی که فرد فعالیت داشته</div></div></div>
      <div class="chart-host" data-chart="avg"></div>
    </div>
    <div class="chart-card sp7">
      <div class="card-head">
        <div><div class="card-title">${ic('orders')} آخرین سفارش‌ها</div><div class="card-sub">۶ سفارش آخر ثبت‌شده</div></div>
        <button class="link-btn" onclick="setPage('orders')">مشاهده همه ←</button>
      </div>
      ${renderRecentOrders()}
    </div>
  </div>`;
  mountDashboardCharts(M, avgItems);
}

/* نمودارهای SVG داشبورد بعد از چیده‌شدن کارت‌ها با عرض واقعی ظرف کشیده می‌شوند
   تا متن محورها و ستون‌ها در هر اندازهٔ صفحه خوانا و بدون کوچک‌شدن باشند. */
let _dashCharts = null;
function mountDashboardCharts(M, avgItems) {
  _dashCharts = { M, avgItems };
  const root = document.getElementById('page-dashboard');
  if (!root) return;
  root.querySelectorAll('.chart-host').forEach((host) => {
    const w = Math.round(host.clientWidth || 0);
    if (w < 120) return;
    const kind = host.dataset.chart;
    if (kind === 'trend') host.innerHTML = dailyTrendSVG(M, w);
    else if (kind === 'area') host.innerHTML = areaIncomeSVG(M, w);
    else if (kind === 'avg') host.innerHTML = vBarSVG(avgItems, w);
  });
}
let _dashRszT = null;
window.addEventListener('resize', () => {
  clearTimeout(_dashRszT);
  _dashRszT = setTimeout(() => {
    const page = document.getElementById('page-dashboard');
    if (_dashCharts && page && page.classList.contains('active')) mountDashboardCharts(_dashCharts.M, _dashCharts.avgItems);
    const pp = document.getElementById('page-profile');
    if (_profCharts && pp && pp.classList.contains('active')) mountProfileCharts(_profCharts.P);
  }, 140);
});

/* =====================================================================
   رندر: سفارش‌ها
   ===================================================================== */
/* نام کاربر کلیک‌پذیر → باز کردن پروفایل او */
function uLink(name, cls = '') {
  const n = String(name || '');
  if (!n) return '';
  return `<button type="button" class="u-link${cls ? ' ' + cls : ''}" data-u="${esc(n)}" onclick="openProfile(this.dataset.u)" title="مشاهدهٔ پروفایل ${esc(n)}">${esc(n)}</button>`;
}
/* برچسب/دکمهٔ وضعیت تسویه در جدول‌ها: کلیک = تغییر سریع وضعیت */
function settleBtn(o) {
  if (o.settled) {
    const d = o.settledAt ? faD(o.settledAt) : 'بدون تاریخ';
    return `<button type="button" class="settle-btn ok" onclick="toggleSettled('${esc(o.id)}')" title="تسویه‌شده (${d}) — کلیک برای برگشت به تسویه‌نشده">${ic('check', 12)}<span>تسویه‌شده</span><small>${d}</small></button>`;
  }
  return `<button type="button" class="settle-btn no" onclick="toggleSettled('${esc(o.id)}')" title="تسویه‌نشده — کلیک برای ثبت تسویه با تاریخ امروز">${ic('clock', 12)}<span>تسویه‌نشده</span></button>`;
}
function settlePill(o) {
  return o.settled
    ? `<span class="pill high">${ic('check', 11)} تسویه‌شده</span>`
    : `<span class="pill near">${ic('clock', 11)} تسویه‌نشده</span>`;
}
function orderTypeBadge(o) {
  const sp = split(o);
  return sp.team ? `<span class="badge team">تیمی</span>` : `<span class="badge solo">تکی</span>`;
}
function partnerChips(o) {
  const sp = split(o);
  if (!sp.team) return `<span class="muted">—</span>`;
  const parts = [];
  if (o.p1) parts.push(`<span class="chip">${uLink(o.p1)} <b>${nf(sp.shares[o.p1], 1)}</b></span>`);
  if (o.p2) parts.push(`<span class="chip">${uLink(o.p2)} <b>${nf(sp.shares[o.p2], 1)}</b></span>`);
  return parts.join('');
}

function renderOrders() {
  const el = document.getElementById('page-orders');
  const months = DATA.months;
  const userOpts = (sel) => state.users.map((u) => `<option value="${esc(u)}" ${u === sel ? 'selected' : ''}>${esc(u)}</option>`).join('');
  const partnerOpts = (sel) => `<option value="">— بدون همکار —</option>` + state.users.map((u) => `<option value="${esc(u)}" ${u === sel ? 'selected' : ''}>${esc(u)}</option>`).join('');

  el.innerHTML = `
  <div class="orders-grid">
    <div class="card form-card">
      <div class="card-head"><div><div class="card-title" id="formTitle">${ic('plus')} ثبت سفارش جدید</div><div class="card-sub">هر سفارش یک ردیف؛ برای سفارش تیمی همکارها را اضافه کنید</div></div></div>
      <form id="orderForm" onsubmit="saveOrderForm(event)">
        <input type="hidden" id="f-id">
        <div class="row2">
          <div class="field"><label>تاریخ شمسی <span class="hint">(مثل 1405/10/02)</span></label><input class="inp" id="f-date" inputmode="numeric" placeholder="1405/10/02" autocomplete="off"></div>
          <div class="field"><label>میلیون (کل سفارش)</label><input class="inp" id="f-millions" inputmode="decimal" placeholder="مثلاً 6" autocomplete="off"></div>
        </div>
        <div class="row2">
          <div class="field"><label>کاربر (تحویل‌دهنده اصلی)</label><select class="inp" id="f-user">${userOpts(state.users[0] || '')}</select></div>
          <div class="field"><label>قیمت هر میلیون (تومان)</label><input class="inp" id="f-price" list="priceList" inputmode="decimal" placeholder="مثلاً 1200" autocomplete="off"><datalist id="priceList">${state.prices.map((p) => `<option value="${p}"></option>`).join('')}</datalist></div>
        </div>
        <div class="partner-box">
          <div class="ptitle">${ic('users', 14)} همکار ۱ (اختیاری)</div>
          <div class="row2">
            <div class="field"><label>نام همکار ۱</label><select class="inp" id="f-p1" onchange="updatePreview()">${partnerOpts('')}</select></div>
            <div class="field"><label>سهم همکار ۱ <span class="hint">(خالی = خودکار)</span></label><input class="inp" id="f-s1" inputmode="decimal" placeholder="خودکار" autocomplete="off"></div>
          </div>
        </div>
        <div class="partner-box">
          <div class="ptitle">${ic('users', 14)} همکار ۲ (اختیاری — برای سفارش ۳ نفره)</div>
          <div class="row2">
            <div class="field"><label>نام همکار ۲</label><select class="inp" id="f-p2" onchange="updatePreview()">${partnerOpts('')}</select></div>
            <div class="field"><label>سهم همکار ۲ <span class="hint">(خالی = خودکار)</span></label><input class="inp" id="f-s2" inputmode="decimal" placeholder="خودکار" autocomplete="off"></div>
          </div>
        </div>
        <div class="preview" id="splitPreview"></div>
        <div class="settle-box" id="settleBox">
          <label class="switch-row" for="f-settled">
            <input type="checkbox" id="f-settled" onchange="onSettleToggle()">
            <span class="switch" aria-hidden="true"></span>
            <span class="switch-txt"><b>تسویه شده</b><small>مبلغ این سفارش از مشتری دریافت شده است</small></span>
          </label>
          <div class="field settle-date" id="settleDateField" style="display:none">
            <label>تاریخ تسویه <span class="hint">(خالی = بدون تاریخ)</span></label>
            <input class="inp" id="f-settledAt" inputmode="numeric" placeholder="1405/10/03" autocomplete="off">
          </div>
        </div>
        <div class="field"><label>یادداشت <span class="hint">(اختیاری)</span></label><input class="inp" id="f-note" placeholder="مثلاً سفارش فوری" autocomplete="off"></div>
        <div class="form-err" id="formError"></div>
        <div class="form-actions">
          <button type="submit" class="btn primary" id="btnSaveOrder">${ic('check', 15)} ثبت سفارش</button>
          <button type="button" class="btn ghost" id="btnCancelEdit" style="display:none" onclick="resetForm()">انصراف از ویرایش</button>
        </div>
      </form>
    </div>

    <div class="card">
      <div class="card-head">
        <div><div class="card-title">${ic('orders')} لیست سفارش‌ها</div><div class="card-sub" id="ordersCount"></div></div>
      </div>
      <div class="list-tools">
        <select class="inp" id="ordersMonthFilter" onchange="ui.ordersMonth=this.value; renderOrders();">
          <option value="ALL">همه ماه‌ها</option>
          ${months.slice().reverse().map((m) => `<option value="${m}" ${ui.ordersMonth === m ? 'selected' : ''}>${monthName(m)}</option>`).join('')}
        </select>
        <div class="seg" id="ordersSettleSeg" role="group" aria-label="فیلتر وضعیت تسویه">
          ${[['ALL', 'همه'], ['yes', 'تسویه‌شده'], ['no', 'تسویه‌نشده']].map(([v, t]) => `<button type="button" data-v="${v}" class="${ui.ordersSettled === v ? 'active' : ''}" onclick="setSettleFilter('${v}')">${t}</button>`).join('')}
        </div>
        <input class="inp search" id="ordersSearch" placeholder="جستجو: نام، تاریخ، یادداشت..." value="${esc(ui.ordersSearch)}" oninput="ui.ordersSearch=this.value; renderOrdersTable();">
      </div>
      <div id="ordersTableWrap"></div>
    </div>
  </div>`;

  const dEl = document.getElementById('f-date');
  if (!dEl.value) dEl.value = todayJalali();
  ['f-millions', 'f-price', 'f-s1', 'f-s2', 'f-date', 'f-user'].forEach((id) => {
    const e = document.getElementById(id);
    e.addEventListener('input', updatePreview);
  });
  updatePreview();
  renderOrdersTable();
}

function renderOrdersTable() {
  const wrap = document.getElementById('ordersTableWrap');
  if (!wrap) return;
  let list = state.orders.slice();
  if (ui.ordersMonth !== 'ALL') list = list.filter((o) => o.date.slice(0, 7) === ui.ordersMonth);
  if (ui.ordersSettled === 'yes') list = list.filter((o) => o.settled);
  else if (ui.ordersSettled === 'no') list = list.filter((o) => !o.settled);
  const q = (ui.ordersSearch || '').trim();
  if (q) {
    const qn = normDigits(q);
    list = list.filter((o) => [o.date, o.user, o.p1, o.p2, o.note, String(o.price), String(o.millions), o.settled ? 'تسویه‌شده' : 'تسویه‌نشده'].join(' ').includes(qn));
  }
  list.sort((a, b) => (b.date || '').localeCompare(a.date || '') || String(b.id).localeCompare(String(a.id)));
  const cnt = document.getElementById('ordersCount');
  if (cnt) {
    const tot = sum(list, (o) => (Number(o.millions) || 0) * (Number(o.price) || 0));
    const got = sum(list.filter((o) => o.settled), (o) => (Number(o.millions) || 0) * (Number(o.price) || 0));
    cnt.textContent = `${faD(list.length)} سفارش • ${nf(sum(list, (o) => Number(o.millions) || 0), 1)} میلیون • ${nf(tot, 0)} تومان • دریافتی ${nf(got, 0)} • مانده ${nf(tot - got, 0)} تومان`;
  }
  if (!list.length) { wrap.innerHTML = emptyState('سفارشی با این فیلتر پیدا نشد.'); return; }
  wrap.innerHTML = `<div class="table-wrap tall"><table class="tbl">
    <thead><tr><th>تاریخ</th><th>کاربر</th><th>همکارها (سهم)</th><th>میلیون</th><th>قیمت هر میلیون</th><th>مبلغ کل</th><th>نوع</th><th>تسویه</th><th>یادداشت</th><th>عملیات</th></tr></thead>
    <tbody>${list.map((o) => {
      const total = (Number(o.millions) || 0) * (Number(o.price) || 0);
      return `<tr>
        <td>${dateToLabel(o.date)}</td>
        <td class="strong">${uLink(o.user)}</td>
        <td>${partnerChips(o)}</td>
        <td class="strong">${nf(o.millions, 1)}</td>
        <td>${nf(o.price, 0)}</td>
        <td>${nf(total, 0)}</td>
        <td>${orderTypeBadge(o)}</td>
        <td>${settleBtn(o)}</td>
        <td class="r muted" style="max-width:170px;white-space:normal">${esc(o.note || '')}</td>
        <td><button class="icon-btn" title="ویرایش" onclick="editOrder('${o.id}')">${ic('edit', 14)}</button> <button class="icon-btn del" title="حذف" onclick="removeOrder('${o.id}')">${ic('trash', 14)}</button></td>
      </tr>`;
    }).join('')}</tbody>
  </table></div>`;
}

function setSettleFilter(v) {
  ui.ordersSettled = v;
  document.querySelectorAll('#ordersSettleSeg button').forEach((b) => b.classList.toggle('active', b.dataset.v === v));
  renderOrdersTable();
}

/* تغییر سریع وضعیت تسویه: تسویه‌نشده → تسویه‌شده با تاریخ امروز؛ تسویه‌شده → تسویه‌نشده */
async function toggleSettled(id) {
  const o = state.orders.find((x) => x.id === id);
  if (!o) return;
  const next = !o.settled;
  const rec = {
    date: o.date, user: o.user, p1: o.p1 || '', s1: o.s1 == null ? null : o.s1, p2: o.p2 || '', s2: o.s2 == null ? null : o.s2,
    millions: o.millions, price: o.price, note: o.note || '', settled: next, settledAt: next ? todayJalali() : '',
  };
  try {
    const saved = await Store.updateOrder(Object.assign({ id: o.id }, rec));
    const i = state.orders.findIndex((x) => x.id === o.id);
    if (i > -1) state.orders[i] = saved;
  } catch (e) { return toast(e.message || 'تغییر وضعیت تسویه انجام نشد.'); }
  refreshData();
  const f = document.getElementById('f-settled');
  if (ui.editingId === o.id && f) {
    f.checked = !!state.orders.find((x) => x.id === id).settled;
    document.getElementById('f-settledAt').value = f.checked ? (state.orders.find((x) => x.id === id).settledAt || '') : '';
    onSettleToggle();
  }
  renderAll();
  toast(next ? 'سفارش به‌عنوان تسویه‌شده ثبت شد.' : 'سفارش به حالت تسویه‌نشده برگشت.');
}

/* سوییچ تسویه در فرم: نمایش/مخفی‌کردن تاریخ تسویه و پرکردن خودکار با امروز */
function onSettleToggle() {
  const cb = document.getElementById('f-settled');
  if (!cb) return;
  const on = cb.checked;
  const box = document.getElementById('settleBox');
  const fld = document.getElementById('settleDateField');
  const inp = document.getElementById('f-settledAt');
  if (box) box.classList.toggle('on', on);
  if (fld) fld.style.display = on ? 'block' : 'none';
  if (on && inp && !inp.value.trim()) inp.value = todayJalali();
  if (document.getElementById('splitPreview')) updatePreview();
}

function readForm() {
  const g = (id) => document.getElementById(id);
  const num = (v) => { const s = normDigits(String(v == null ? '' : v).trim()); if (s === '') return null; const n = Number(s); return isNaN(n) ? null : n; };
  return {
    id: g('f-id').value || null,
    date: normDigits(g('f-date').value.trim()),
    user: g('f-user').value,
    p1: g('f-p1').value, s1: num(g('f-s1').value),
    p2: g('f-p2').value, s2: num(g('f-s2').value),
    millions: num(g('f-millions').value), price: num(g('f-price').value),
    note: g('f-note').value.trim(),
    settled: !!(g('f-settled') && g('f-settled').checked),
    settledAt: g('f-settled') && g('f-settled').checked ? normDigits(g('f-settledAt').value.trim()) : '',
  };
}

function updatePreview() {
  const box = document.getElementById('splitPreview');
  if (!box) return;
  const o = readForm();
  const errEl = document.getElementById('formError');
  if (errEl) errEl.textContent = '';
  if (o.millions == null || o.millions <= 0) {
    box.innerHTML = `<div class="pv-title">پیش‌نمایش تقسیم سهم</div><span class="muted" style="font-size:11.5px">میلیون کل سفارش را وارد کنید تا سهم هر نفر محاسبه شود.</span>`;
    return;
  }
  const sp = split(o);
  const chips = [`<span class="pv-chip">${esc(o.user || 'کاربر')} (اصلی) <b>${nf(sp.host, 1)}</b></span>`];
  if (o.p1) chips.push(`<span class="pv-chip">${esc(o.p1)} <b>${nf(sp.sh1, 1)}</b></span>`);
  if (o.p2) chips.push(`<span class="pv-chip">${esc(o.p2)} <b>${nf(sp.sh2, 1)}</b></span>`);
  const total = o.price != null ? o.millions * o.price : null;
  const warn = sp.host < -1e-9 ? `<div style="color:var(--bad-fg);font-size:11px;margin-top:6px">مجموع سهم همکاران از کل سفارش بیشتر است!</div>` : '';
  const settleTxt = o.settled ? ` • تسویه‌شده${o.settledAt ? ' (' + faD(o.settledAt) + ')' : ' (بدون تاریخ)'}` : ' • تسویه‌نشده';
  box.innerHTML = `<div class="pv-title">پیش‌نمایش تقسیم سهم ${sp.team ? '• سفارش تیمی' : '• سفارش تکی'}${settleTxt}</div>
    <div class="pv-chips">${chips.join('')}</div>
    <div class="pv-total">مبلغ کل: <b>${total == null ? '—' : nf(total, 0) + ' تومان'}</b>${o.price == null ? ' <span class="muted">(قیمت هر میلیون را وارد کنید)</span>' : ''}</div>${warn}`;
}

function showFormError(msg) {
  const e = document.getElementById('formError');
  if (e) e.textContent = msg;
  toast(msg);
}
function setBtnBusy(btn, busy, html) {
  if (!btn) return;
  btn.disabled = !!busy;
  btn.classList.toggle('busy', !!busy);
  if (html != null) btn.innerHTML = html;
}

async function saveOrderForm(ev) {
  ev.preventDefault();
  if (ui.saving) return;
  const o = readForm();
  if (!/^\d{4}\/\d{2}\/\d{2}$/.test(o.date)) return showFormError('تاریخ را به شکل 1405/10/02 وارد کنید.');
  const mm = +o.date.slice(5, 7), dd = +o.date.slice(8, 10);
  if (mm < 1 || mm > 12 || dd < 1 || dd > 31) return showFormError('تاریخ واردشده معتبر نیست.');
  if (!o.user || !state.users.includes(o.user)) return showFormError('کاربر را از لیست انتخاب کنید.');
  if (o.millions == null || o.millions <= 0) return showFormError('میلیون (کل سفارش) باید بزرگ‌تر از صفر باشد.');
  if (o.price == null || o.price <= 0) return showFormError('قیمت هر میلیون را به تومان وارد کنید.');
  if (o.p1 && o.p1 === o.user) return showFormError('همکار ۱ نمی‌تواند همان کاربر اصلی باشد.');
  if (o.p2 && o.p2 === o.user) return showFormError('همکار ۲ نمی‌تواند همان کاربر اصلی باشد.');
  if (o.p1 && o.p2 && o.p1 === o.p2) return showFormError('همکار ۱ و همکار ۲ نباید یکی باشند.');
  if (o.s1 != null && o.s1 < 0) return showFormError('سهم همکار ۱ نمی‌تواند منفی باشد.');
  if (o.s2 != null && o.s2 < 0) return showFormError('سهم همکار ۲ نمی‌تواند منفی باشد.');
  if ((o.s1 || 0) + (o.s2 || 0) > o.millions + 1e-9) return showFormError('مجموع سهم همکاران از کل سفارش بیشتر است.');
  if (o.settled && o.settledAt) {
    if (!/^\d{4}\/\d{2}\/\d{2}$/.test(o.settledAt)) return showFormError('تاریخ تسویه را به شکل 1405/10/03 وارد کنید یا خالی بگذارید.');
    const sm = +o.settledAt.slice(5, 7), sd = +o.settledAt.slice(8, 10);
    if (sm < 1 || sm > 12 || sd < 1 || sd > 31) return showFormError('تاریخ تسویه معتبر نیست.');
  }
  const rec = { date: o.date, user: o.user, p1: o.p1, s1: o.p1 ? o.s1 : null, p2: o.p2, s2: o.p2 ? o.s2 : null, millions: o.millions, price: o.price, note: o.note, settled: o.settled, settledAt: o.settled ? o.settledAt : '' };
  const btn = document.getElementById('btnSaveOrder');
  const prevHtml = btn ? btn.innerHTML : null;
  ui.saving = true;
  setBtnBusy(btn, true, 'در حال ذخیره…');
  try {
    if (o.id) {
      const saved = await Store.updateOrder(Object.assign({ id: o.id }, rec));
      const i = state.orders.findIndex((x) => x.id === o.id);
      if (i > -1) state.orders[i] = saved;
      toast('سفارش ویرایش شد.');
    } else {
      const saved = await Store.createOrder(rec);
      state.orders.push(saved);
      toast('سفارش جدید ثبت شد.');
    }
  } catch (e) {
    ui.saving = false;
    setBtnBusy(btn, false, prevHtml);
    return showFormError(e.message || 'ذخیره سفارش انجام نشد.');
  }
  ui.saving = false;
  setBtnBusy(btn, false, prevHtml);
  refreshData();
  resetForm(true);
  renderAll();
  ui.editingId = null;
}

function resetForm(keepDate = false) {
  const g = (id) => document.getElementById(id);
  if (!g('orderForm')) return;
  const d = g('f-date').value;
  g('f-id').value = '';
  ['f-millions', 'f-s1', 'f-s2', 'f-price', 'f-note'].forEach((id) => { g(id).value = ''; });
  g('f-p1').value = ''; g('f-p2').value = '';
  if (g('f-settled')) { g('f-settled').checked = false; g('f-settledAt').value = ''; onSettleToggle(); }
  g('f-date').value = keepDate ? (d || todayJalali()) : todayJalali();
  g('f-user').selectedIndex = 0;
  ui.editingId = null;
  g('formTitle').innerHTML = `${ic('plus')} ثبت سفارش جدید`;
  g('btnSaveOrder').innerHTML = `${ic('check', 15)} ثبت سفارش`;
  g('btnCancelEdit').style.display = 'none';
  g('formError').textContent = '';
  updatePreview();
}

function editOrder(id) {
  const o = state.orders.find((x) => x.id === id);
  if (!o) return;
  setPage('orders');
  const g = (id2) => document.getElementById(id2);
  if (!g('orderForm')) renderOrders();
  ui.editingId = id;
  g('f-id').value = o.id;
  g('f-date').value = o.date;
  g('f-user').value = o.user;
  g('f-millions').value = o.millions;
  g('f-price').value = o.price;
  g('f-p1').value = o.p1 || '';
  g('f-s1').value = o.s1 != null && o.s1 !== '' ? o.s1 : '';
  g('f-p2').value = o.p2 || '';
  g('f-s2').value = o.s2 != null && o.s2 !== '' ? o.s2 : '';
  g('f-note').value = o.note || '';
  g('f-settled').checked = !!o.settled;
  g('f-settledAt').value = o.settled ? (o.settledAt || '') : '';
  onSettleToggle();
  g('formTitle').innerHTML = `${ic('edit')} ویرایش سفارش`;
  g('btnSaveOrder').innerHTML = `${ic('check', 15)} ذخیره تغییرات`;
  g('btnCancelEdit').style.display = 'inline-flex';
  updatePreview();
  g('orderForm').scrollIntoView({ behavior: 'smooth', block: 'start' });
}

function removeOrder(id) {
  const o = state.orders.find((x) => x.id === id);
  if (!o) return;
  askConfirm('حذف سفارش', `سفارش ${dateToLabel(o.date)} — ${o.user} (${nf(o.millions, 1)} میلیون) حذف شود؟`, 'حذف کن').then(async (ok) => {
    if (!ok) return;
    try { await Store.deleteOrder(id); } catch (e) { return toast(e.message || 'حذف سفارش انجام نشد.'); }
    state.orders = state.orders.filter((x) => x.id !== id);
    if (ui.editingId === id) resetForm(true);
    refreshData(); renderAll(); toast('سفارش حذف شد.');
  });
}

/* =====================================================================
   رندر: گزارش روزانه
   ===================================================================== */
function renderDaily() {
  const el = document.getElementById('page-daily');
  const months = DATA.months.slice().reverse();
  const days = DATA.dayArr.filter((d) => ui.dailyMonth === 'ALL' || d.month === ui.dailyMonth);
  const cnt = { high: 0, near: 0, low: 0 };
  days.forEach((d) => { if (cnt[d.status] != null) cnt[d.status]++; });
  const users = state.users;

  let rowsHtml = '';
  for (const d of days) {
    const userCells = users.map((u) => {
      const v = d.users[u] || 0;
      if (v <= 1e-9) return `<td class="cell-zero">—</td>`;
      return `<td class="${v >= state.target ? 'cell-high' : 'cell-low'}">${nf(v, 1)}</td>`;
    }).join('');
    rowsHtml += `<tr>
      <td class="strong">${dateToLabel(d.date)}</td>
      <td class="muted">${monthName(d.month)}</td>
      <td>${faD(d.orders)}</td>
      <td class="strong">${nf(d.total, 1)}</td>
      <td>${nf(d.income, 0)}</td>
      <td>${faD(d.activeUsers)}</td>
      <td>${nf(d.target, 1)}</td>
      <td>${pct(d.ach, 0)}</td>
      <td><span class="badge ${d.status}">${STATUS[d.status].label}</span></td>
      ${userCells}
    </tr>`;
  }
  const tot = (k) => sum(days, (d) => d[k] || 0);
  const totalRow = days.length ? `<tr class="total"><td>جمع کل</td><td></td><td>${faD(tot('orders'))}</td><td>${nf(tot('total'), 1)}</td><td>${nf(tot('income'), 0)}</td><td></td><td>${nf(tot('target'), 1)}</td><td>${pct(tot('target') > 0 ? tot('total') / tot('target') : null, 0)}</td><td></td>${users.map((u) => `<td>${nf(sum(days, (d) => d.users[u] || 0), 1)}</td>`).join('')}</tr>` : '';

  el.innerHTML = `
    <div class="card">
      <div class="card-head">
        <div><div class="card-title">${ic('calendar')} عملکرد روزانه به تفکیک کاربر</div><div class="card-sub">سلول‌های سبز = بالای تارگت (${nf(state.target, 1)} میلیون) • قرمز = زیر تارگت • خط تیره = بدون فعالیت</div></div>
        <select class="inp" style="width:auto" onchange="ui.dailyMonth=this.value; renderDaily();">
          <option value="ALL" ${ui.dailyMonth === 'ALL' ? 'selected' : ''}>همه ماه‌ها</option>
          ${months.map((m) => `<option value="${m}" ${ui.dailyMonth === m ? 'selected' : ''}>${monthName(m)}</option>`).join('')}
        </select>
      </div>
      <div class="sumchips">
        <span class="pill blue">${faD(days.length)} روز فعال</span>
        <span class="pill high">${faD(cnt.high)} روز بالای تارگت</span>
        <span class="pill near">${faD(cnt.near)} روز نزدیک تارگت</span>
        <span class="pill low">${faD(cnt.low)} روز کم‌کاری</span>
      </div>
      ${days.length ? `<div class="table-wrap"><table class="tbl">
        <thead><tr><th>تاریخ</th><th>ماه</th><th>تعداد سفارش</th><th>مجموع میلیون</th><th>درآمد (تومان)</th><th>کاربران فعال</th><th>تارگت تیم</th><th>تحقق</th><th>وضعیت</th>${users.map((u) => `<th>${esc(u)}</th>`).join('')}</tr></thead>
        <tbody>${rowsHtml}${totalRow}</tbody>
      </table></div>` : emptyState('هنوز سفارشی ثبت نشده است.')}
    </div>`;
}

/* =====================================================================
   رندر: گزارش ماهانه
   ===================================================================== */
function renderMonthly() {
  const el = document.getElementById('page-monthly');
  const mk = ui.month;
  const M = monthData(mk);
  if (!mk || !M.ordersCount) { el.innerHTML = `<div class="card">${emptyState('برای این ماه سفارشی ثبت نشده است.')}</div>`; return; }
  const st = M.ach == null ? 'none' : (M.ach >= 1 ? 'high' : (M.ach >= state.threshold ? 'near' : 'low'));

  const userRows = M.usersStats.map((u) => `<tr>
    <td class="strong">${uLink(u.name)}</td>
    <td class="strong">${nf(u.total, 1)}</td>
    <td>${u.earned ? nf(u.earned, 0) : '<span class="muted">—</span>'}</td>
    <td>${u.settledEarned ? `<span style="color:var(--good-fg);font-weight:800">${nf(u.settledEarned, 0)}</span>` : '<span class="muted">—</span>'}</td>
    <td>${u.unsettledEarned ? `<span style="color:var(--warn-fg);font-weight:800">${nf(u.unsettledEarned, 0)}</span>` : '<span class="muted">—</span>'}</td>
    <td>${u.hostOrders ? faD(u.hostOrders) : '<span class="muted">—</span>'}</td>
    <td>${u.collabOrders ? `<span class="pill violet">${faD(u.collabOrders)}</span>` : '<span class="muted">—</span>'}</td>
    <td>${u.activeDays ? faD(u.activeDays) : '<span class="muted">—</span>'}</td>
    <td>${u.avg == null ? '<span class="muted">—</span>' : nf(u.avg, 1)}</td>
    <td>${u.best ? nf(u.best, 1) : '<span class="muted">—</span>'}</td>
    <td>${u.bestDate ? dateToLabel(u.bestDate) : '<span class="muted">—</span>'}</td>
    <td>${u.activeDays ? (u.below ? `<span style="color:var(--bad-fg);font-weight:800">${faD(u.below)}</span>` : '<span class="muted">۰</span>') : '<span class="muted">—</span>'}</td>
    <td>${u.activeDays ? faD(u.above) : '<span class="muted">—</span>'}</td>
    <td>${u.ach == null ? '<span class="muted">—</span>' : `<span class="pill ${u.ach >= 1 ? 'high' : (u.ach >= state.threshold ? 'near' : 'low')}">${pct(u.ach, 0)}</span>`}</td>
  </tr>`).join('');
  const uTot = {
    total: M.total, host: M.ordersCount, collab: sum(M.usersStats, (u) => u.collabOrders),
    active: M.activeDays, avg: M.avgDaily, below: sum(M.usersStats, (u) => u.below), above: sum(M.usersStats, (u) => u.above),
    earned: M.income, settled: M.settledIncome, unsettled: M.unsettledIncome,
  };

  const priceRows = M.priceStats.map((p, i) => `<tr>
    <td class="strong"><i style="display:inline-block;width:9px;height:9px;border-radius:3px;background:${USER_COLORS[i % USER_COLORS.length]};margin-left:6px"></i>${nf(p.price, 0)} تومان</td>
    <td>${faD(p.orders)}</td>
    <td class="strong">${nf(p.millions, 1)}</td>
    <td>${nf(p.income, 0)}</td>
    <td>${nf(p.avg, 1)}</td>
    <td>${pct(p.share, 1)}</td>
  </tr>`).join('');
  const pTot = { orders: M.ordersCount, millions: M.total, income: M.income };

  const dayRows = M.rows.map((r) => {
    const userCells = state.users.map((u) => {
      const v = r.users[u] || 0;
      if (v <= 1e-9) return `<td class="cell-zero">—</td>`;
      return `<td class="${v >= state.target ? 'cell-high' : 'cell-low'}">${nf(v, 1)}</td>`;
    }).join('');
    return `<tr>
      <td class="muted">${faD(r.day)}</td>
      <td>${dateToLabel(r.date)}</td>
      ${userCells}
      <td class="strong">${r.total > 0 ? nf(r.total, 1) : '<span class="muted">—</span>'}</td>
      <td>${r.target > 0 ? nf(r.target, 1) : '<span class="muted">—</span>'}</td>
      <td>${r.ach == null ? '<span class="muted">—</span>' : pct(r.ach, 0)}</td>
      <td>${r.status === 'none' ? '<span class="muted">—</span>' : `<span class="badge ${r.status}">${STATUS[r.status].label}</span>`}</td>
    </tr>`;
  }).join('');
  const dTot = { total: M.total, target: M.targetMonth, ach: M.ach, users: state.users.map((u) => sum(M.rows, (r) => r.users[u] || 0)) };

  el.innerHTML = `
    <div class="stat-strip">
      <div class="stat"><div class="l">کل میلیون تحویلی</div><div class="v">${nf(M.total, 1)}</div></div>
      <div class="stat"><div class="l">درآمد کل (تومان)</div><div class="v">${nf(M.income, 0)}</div></div>
      <div class="stat"><div class="l">تعداد سفارش</div><div class="v">${faD(M.ordersCount)} <small style="font-size:10.5px;color:var(--muted);font-weight:600">(${faD(M.teamOrders)} تیمی)</small></div></div>
      <div class="stat"><div class="l">روزهای فعال</div><div class="v">${faD(M.activeDays)}</div></div>
      <div class="stat"><div class="l">میانگین روزانه</div><div class="v">${nf(M.avgDaily, 1)}</div></div>
      <div class="stat"><div class="l">تحقق تارگت</div><div class="v"><span class="pill ${st}">${pct(M.ach, 0)}</span></div></div>
    </div>

    ${settleCardHTML(M, 'card settle-inline')}

    <div class="section-title">عملکرد کاربران در ${monthName(mk)}</div>
    <div class="card" style="padding:0;overflow:hidden">
      <div class="table-wrap"><table class="tbl">
        <thead><tr><th>کاربر</th><th>جمع میلیون</th><th>درآمد (تومان)</th><th>دریافتی (تسویه‌شده)</th><th>مانده (تسویه‌نشده)</th><th>تعداد سفارش (اصلی)</th><th>سفارش تیمی (همکار)</th><th>روزهای فعال</th><th>میانگین روزانه</th><th>بهترین روز</th><th>تاریخ بهترین روز</th><th>روزهای زیر تارگت</th><th>روزهای بالای تارگت</th><th>تحقق تارگت</th></tr></thead>
        <tbody>${userRows}
          <tr class="total"><td>جمع کل</td><td>${nf(uTot.total, 1)}</td><td>${nf(uTot.earned, 0)}</td><td>${nf(uTot.settled, 0)}</td><td>${nf(uTot.unsettled, 0)}</td><td>${faD(uTot.host)}</td><td>${faD(uTot.collab)}</td><td>${faD(uTot.active)}</td><td>${nf(uTot.avg, 1)}</td><td></td><td></td><td>${faD(uTot.below)}</td><td>${faD(uTot.above)}</td><td>${pct(M.ach, 0)}</td></tr>
        </tbody>
      </table></div>
    </div>

    <div class="section-title">تحلیل فروش بر اساس قیمت هر میلیون</div>
    <div class="card" style="padding:0;overflow:hidden">
      <div class="table-wrap"><table class="tbl">
        <thead><tr><th>قیمت هر میلیون (تومان)</th><th>تعداد سفارش</th><th>جمع میلیون</th><th>درآمد (تومان)</th><th>میانگین میلیون هر سفارش</th><th>سهم از درآمد</th></tr></thead>
        <tbody>${priceRows}
          <tr class="total"><td>جمع کل</td><td>${faD(pTot.orders)}</td><td>${nf(pTot.millions, 1)}</td><td>${nf(pTot.income, 0)}</td><td>${nf(pTot.millions / pTot.orders, 1)}</td><td>۱۰۰٪</td></tr>
        </tbody>
      </table></div>
    </div>

    <div class="section-title">روند روزانه ${monthName(mk)} (روزهای ۱ تا ${faD(M.dim)})</div>
    <div class="card" style="padding:0;overflow:hidden">
      <div class="table-wrap tall"><table class="tbl">
        <thead><tr><th>روز</th><th>تاریخ</th>${state.users.map((u) => `<th>${esc(u)}</th>`).join('')}<th>مجموع میلیون</th><th>تارگت تیم</th><th>تحقق</th><th>وضعیت</th></tr></thead>
        <tbody>${dayRows}
          <tr class="total"><td>جمع ماه</td><td></td>${dTot.users.map((v) => `<td>${nf(v, 1)}</td>`).join('')}<td>${nf(dTot.total, 1)}</td><td>${nf(dTot.target, 1)}</td><td>${pct(dTot.ach, 0)}</td><td></td></tr>
        </tbody>
      </table></div>
    </div>`;
}

/* =====================================================================
   پروفایل کاربر: درآمد (بر اساس سهم خودش از هر سفارش)، تسویه و سفارش‌ها
   ===================================================================== */
function profileData(name) {
  const all = [];
  for (const o of state.orders) {
    if (!o.date || !/^\d{4}\/\d{2}\/\d{2}$/.test(o.date)) continue;
    const sp = split(o);
    const sh = sp.shares[name] || 0;
    if (sh <= 1e-9) continue;
    const price = Number(o.price) || 0;
    all.push({ o, sp, sh, price, earned: sh * price, settled: !!o.settled, isHost: o.user === name, role: o.user === name ? 'میزبان' : (o.p1 === name ? 'همکار ۱' : 'همکار ۲') });
  }
  all.sort((a, b) => (b.o.date || '').localeCompare(a.o.date || '') || String(b.o.id).localeCompare(String(a.o.id)));
  const sumBy = (arr, f) => arr.reduce((acc, x) => acc + f(x), 0);
  const earned = sumBy(all, (x) => x.earned);
  const settledEarned = sumBy(all.filter((x) => x.settled), (x) => x.earned);
  const unsettledEarned = earned - settledEarned;
  const months = [...new Set(all.map((x) => x.o.date.slice(0, 7)))].sort();
  const byMonth = months.map((m) => {
    const list = all.filter((x) => x.o.date.slice(0, 7) === m);
    const e = sumBy(list, (x) => x.earned);
    const st = sumBy(list.filter((x) => x.settled), (x) => x.earned);
    return { mk: m, label: MONTH_NAMES[+m.slice(5, 7) - 1], earned: e, settled: st, unsettled: e - st, millions: sumBy(list, (x) => x.sh), orders: list.length };
  });
  const mk = (ui.month && months.includes(ui.month)) ? ui.month : (months[months.length - 1] || null);
  const monthList = mk ? all.filter((x) => x.o.date.slice(0, 7) === mk) : [];
  const mEarned = sumBy(monthList, (x) => x.earned);
  const mSettled = sumBy(monthList.filter((x) => x.settled), (x) => x.earned);
  const dim = mk ? monthLength(mk) : 0;
  const days = [];
  for (let d = 1; d <= dim; d++) {
    const date = mk + '/' + String(d).padStart(2, '0');
    const list = monthList.filter((x) => x.o.date === date);
    const e = sumBy(list, (x) => x.earned);
    const st = sumBy(list.filter((x) => x.settled), (x) => x.earned);
    days.push({ day: d, date, earned: e, settled: st, unsettled: e - st, millions: sumBy(list, (x) => x.sh), orders: list.length });
  }
  return {
    name, all, earned, settledEarned, unsettledEarned, settleRate: earned > 0 ? settledEarned / earned : 0,
    totalMillions: sumBy(all, (x) => x.sh), ordersCount: all.length,
    hostCount: all.filter((x) => x.isHost).length, collabCount: all.filter((x) => !x.isHost).length,
    settledCount: all.filter((x) => x.settled).length, unsettledCount: all.filter((x) => !x.settled).length,
    months, byMonth, month: mk, monthList, monthEarned: mEarned, monthSettled: mSettled, monthUnsettled: mEarned - mSettled,
    monthOrders: monthList.length, monthSettledCount: monthList.filter((x) => x.settled).length,
    monthUnsettledCount: monthList.filter((x) => !x.settled).length, days, dim,
  };
}

/* نمودار درآمد ماه‌به‌ماه کاربر: ستون پشته‌ای — سبز = تسویه‌شده، نارنجی هاشور = تسویه‌نشده */
function profileMonthlySVG(P, W = 620) {
  if (!P.byMonth.length) return emptyState('سفارشی برای این کاربر ثبت نشده است.');
  const H = 240, pl = 64, pr = 12, pt = 18, pb = 32;
  const pw = W - pl - pr, ph = H - pt - pb;
  const maxV = niceMax(Math.max(...P.byMonth.map((m) => m.earned), 1));
  const step = pw / P.byMonth.length;
  const bw = Math.min(step * 0.42, 56);
  let out = `<svg viewBox="0 0 ${W} ${H}" class="chart-svg"><defs>
    <pattern id="pHat" width="6" height="6" patternUnits="userSpaceOnUse" patternTransform="rotate(45)"><rect width="6" height="6" fill="#F16001"/><rect width="2.4" height="6" fill="#FF9A52" opacity=".85"/></pattern>
  </defs>`;
  for (let i = 0; i <= 4; i++) {
    const y = pt + ph * i / 4, val = maxV * (1 - i / 4);
    out += `<line x1="${pl}" y1="${y}" x2="${W - pr}" y2="${y}" style="stroke:var(--grid)"/>`;
    out += `<text x="${pl - 8}" y="${y + 4}" text-anchor="end" class="ax">${axNum(val)}</text>`;
  }
  P.byMonth.forEach((m, i) => {
    const cx = pl + step * (i + 0.5);
    const x = cx - bw / 2;
    const hAll = ph * m.earned / maxV;
    const hSet = ph * m.settled / maxV;
    const hUns = Math.max(hAll - hSet, 0);
    const yAll = pt + ph - hAll;
    const tip = {
      title: monthName(m.mk),
      sub: 'درآمد و تسویهٔ این ماه',
      rows: [
        ['var(--accent)', 'درآمد ماه', `${nf(m.earned, 0)} تومان`],
        ['var(--good)', 'دریافتی (تسویه‌شده)', `${nf(m.settled, 0)} تومان`],
        [m.unsettled > 0 ? 'var(--warn)' : null, 'مانده (تسویه‌نشده)', `${nf(m.unsettled, 0)} تومان`],
        [null, 'سهم میلیون', `${nf(m.millions, 1)} میلیون`],
        [null, 'تعداد سفارش', faD(m.orders)],
      ],
      foot: `درصد تسویهٔ ماه: ${pct(m.earned > 0 ? m.settled / m.earned : 0, 0)}`,
    };
    out += `<g class="bar"${tipAttr(tip)}><rect class="hit" x="${pl + step * i}" y="${pt}" width="${step}" height="${ph + 18}" fill="transparent"/>`;
    if (hSet > 0) out += `<rect x="${x}" y="${pt + ph - hSet}" width="${bw}" height="${Math.max(hSet, 1.5)}" rx="6" fill="#1fa463"/>`;
    if (hUns > 0.5) out += `<rect x="${x}" y="${yAll}" width="${bw}" height="${hUns + 1}" rx="6" fill="url(#pHat)" stroke="#F16001" stroke-width="0.6"/>`;
    if (hAll <= 0) out += `<rect x="${x}" y="${pt + ph - 2}" width="${bw}" height="2" rx="1" style="fill:var(--card-3)"/>`;
    out += `</g>`;
    out += `<text x="${cx}" y="${H - 9}" text-anchor="middle" class="ax">${esc(m.label)}</text>`;
  });
  return out + '</svg>';
}

/* نمودار درآمد روزانهٔ کاربر در ماه انتخابی */
function profileDailySVG(P, W = 900) {
  if (!P.month) return emptyState('برای این کاربر سفارشی ثبت نشده است.');
  if (!P.monthOrders) return emptyState(`در ${monthName(P.month)} سفارشی برای ${P.name} ثبت نشده است؛ ماه دیگری را از «ماه انتخابی» بالا انتخاب کنید.`);
  const H = 236, pl = 64, pr = 12, pt = 18, pb = 30;
  const pw = W - pl - pr, ph = H - pt - pb;
  const dim = P.dim || 30;
  const maxV = niceMax(Math.max(...P.days.map((d) => d.earned), 1));
  const step = pw / dim;
  const bw = Math.min(step * 0.6, 22);
  let out = `<svg viewBox="0 0 ${W} ${H}" class="chart-svg"><defs>
    <pattern id="pHatD" width="6" height="6" patternUnits="userSpaceOnUse" patternTransform="rotate(45)"><rect width="6" height="6" fill="#F16001"/><rect width="2.4" height="6" fill="#FF9A52" opacity=".85"/></pattern>
  </defs>`;
  for (let i = 0; i <= 4; i++) {
    const y = pt + ph * i / 4, val = maxV * (1 - i / 4);
    out += `<line x1="${pl}" y1="${y}" x2="${W - pr}" y2="${y}" style="stroke:var(--grid)"/>`;
    out += `<text x="${pl - 8}" y="${y + 4}" text-anchor="end" class="ax">${axNum(val)}</text>`;
  }
  P.days.forEach((d, i) => {
    const cx = pl + step * (i + 0.5);
    const x = cx - bw / 2;
    const hAll = ph * d.earned / maxV;
    const hSet = ph * d.settled / maxV;
    const hUns = Math.max(hAll - hSet, 0);
    const yAll = pt + ph - hAll;
    const tip = {
      title: `روز ${faD(d.day)}`,
      sub: monthName(P.month),
      rows: [
        ['var(--accent)', 'درآمد روز', `${nf(d.earned, 0)} تومان`],
        ['var(--good)', 'دریافتی (تسویه‌شده)', `${nf(d.settled, 0)} تومان`],
        [d.unsettled > 0 ? 'var(--warn)' : null, 'مانده (تسویه‌نشده)', `${nf(d.unsettled, 0)} تومان`],
        [null, 'سهم میلیون', `${nf(d.millions, 1)} میلیون`],
        [null, 'تعداد سفارش', faD(d.orders)],
      ],
      foot: d.earned > 0 ? `سهم از درآمد ماه: ${pct(P.monthEarned > 0 ? d.earned / P.monthEarned : 0, 0)}` : 'در این روز سفارشی برای این کاربر ثبت نشده است',
    };
    out += `<g class="bar"${tipAttr(tip)}><rect class="hit" x="${pl + step * i}" y="${pt}" width="${step}" height="${ph + 14}" fill="transparent"/>`;
    if (hSet > 0) out += `<rect x="${x}" y="${pt + ph - hSet}" width="${bw}" height="${Math.max(hSet, 1.5)}" rx="5" fill="#1fa463"/>`;
    if (hUns > 0.5) out += `<rect x="${x}" y="${yAll}" width="${bw}" height="${hUns + 1}" rx="5" fill="url(#pHatD)" stroke="#F16001" stroke-width="0.6"/>`;
    if (hAll <= 0) out += `<rect x="${x}" y="${pt + ph - 2}" width="${bw}" height="2" rx="1" style="fill:var(--card-3)"/>`;
    out += `</g>`;
    if ((i + 1) % 2 === 1) out += `<text x="${cx}" y="${H - 8}" text-anchor="middle" class="ax">${faD(d.day)}</text>`;
  });
  return out + '</svg>';
}

/* کارت تسویهٔ کاربر در ماه انتخابی */
function profileSettleCard(P) {
  const e = P.monthEarned, s = P.monthSettled, u = P.monthUnsettled;
  const rate = e > 0 ? Math.max(0, Math.min(1, s / e)) : 0;
  return `<div class="chart-card settle-card">
    <div class="card-head">
      <div><div class="card-title">${ic('wallet')} تسویه در ${P.month ? monthName(P.month) : '—'}</div><div class="card-sub">سهم ${esc(P.name)} از سفارش‌های این ماه</div></div>
      <span class="pill ${u > 0 ? 'near' : 'high'}">${e === 0 ? 'بدون سفارش' : (u > 0 ? `${nf(u, 0)} تومان مانده` : 'همه تسویه شده')}</span>
    </div>
    <div class="settle-grid pgrid">
      <div class="settle-stat ok">
        <div class="ss-top"><span class="ss-ic">${ic('check', 15)}</span><span class="ss-l">دریافتی (تسویه‌شده)</span></div>
        <div class="ss-v">${nf(s, 0)}<small>تومان</small></div>
        <div class="ss-s">${faD(P.monthSettledCount)} سفارش از ${faD(P.monthOrders)} سفارش</div>
      </div>
      <div class="settle-stat warn">
        <div class="ss-top"><span class="ss-ic">${ic('clock', 15)}</span><span class="ss-l">مانده (تسویه‌نشده)</span></div>
        <div class="ss-v">${nf(u, 0)}<small>تومان</small></div>
        <div class="ss-s">${P.monthUnsettledCount ? `${faD(P.monthUnsettledCount)} سفارش در انتظار تسویه` : 'همهٔ سفارش‌ها تسویه شده‌اند'}</div>
      </div>
    </div>
    <div class="settle-progress" style="margin-top:10px">
      <div class="sp-head"><span>درصد تسویهٔ درآمد ماه</span><b>${pct(rate, 0)}</b></div>
      <div class="settle-bar"><i class="ok" style="width:${(rate * 100).toFixed(1)}%"></i></div>
      <div class="sp-foot"><span>${nf(s, 0)} تومان دریافت شده</span><span>از ${nf(e, 0)} تومان</span></div>
    </div>
  </div>`;
}

function renderProfileOrders(P) {
  const wrap = document.getElementById('pOrdersWrap');
  if (!wrap) return;
  let list = P.all.slice();
  if (ui.profileMonth !== 'ALL') list = list.filter((x) => x.o.date.slice(0, 7) === ui.profileMonth);
  if (ui.profileSettled === 'yes') list = list.filter((x) => x.settled);
  else if (ui.profileSettled === 'no') list = list.filter((x) => !x.settled);
  const sub = document.getElementById('pOrdersSub');
  const e = sum(list, (x) => x.earned), st = sum(list.filter((x) => x.settled), (x) => x.earned);
  if (sub) sub.textContent = `${faD(list.length)} سفارش • درآمد ${nf(e, 0)} تومان • دریافتی ${nf(st, 0)} • مانده ${nf(e - st, 0)} تومان`;
  if (!list.length) { wrap.innerHTML = emptyState('سفارشی با این فیلتر برای این کاربر پیدا نشد.'); return; }
  wrap.innerHTML = `<div class="table-wrap tall"><table class="tbl">
    <thead><tr><th>تاریخ</th><th>نقش</th><th>نوع</th><th>میلیون سهم</th><th>قیمت هر میلیون</th><th>درآمد کاربر (تومان)</th><th>تسویه</th><th>یادداشت</th><th>عملیات</th></tr></thead>
    <tbody>${list.map((x) => {
      const o = x.o;
      return `<tr>
        <td>${dateToLabel(o.date)}</td>
        <td><span class="badge ${x.isHost ? 'team' : 'solo'}">${x.role}</span></td>
        <td>${orderTypeBadge(o)}</td>
        <td class="strong">${nf(x.sh, 1)}</td>
        <td>${nf(x.price, 0)}</td>
        <td class="strong">${nf(x.earned, 0)}</td>
        <td>${settleBtn(o)}</td>
        <td class="r muted" style="max-width:170px;white-space:normal">${esc(o.note || '')}</td>
        <td><button class="icon-btn" title="ویرایش" onclick="editOrder('${o.id}')">${ic('edit', 14)}</button></td>
      </tr>`;
    }).join('')}</tbody>
  </table></div>`;
}

let _profCharts = null;
function mountProfileCharts(P) {
  _profCharts = { P };
  const root = document.getElementById('page-profile');
  if (!root) return;
  root.querySelectorAll('.chart-host').forEach((host) => {
    const w = Math.round(host.clientWidth || 0);
    if (w < 120) return;
    const kind = host.dataset.pchart;
    if (kind === 'monthly') host.innerHTML = profileMonthlySVG(P, w);
    else if (kind === 'daily') host.innerHTML = profileDailySVG(P, w);
  });
}

function setProfileSettled(v) {
  ui.profileSettled = v;
  document.querySelectorAll('#pSettleSeg button').forEach((b) => b.classList.toggle('active', b.dataset.v === v));
  const P = profileData(ui.profileUser);
  renderProfileOrders(P);
}
function setProfileMonth(v) {
  ui.profileMonth = v;
  const P = profileData(ui.profileUser);
  renderProfileOrders(P);
}

function renderProfile() {
  TIPS = [];
  hideTip();
  const el = document.getElementById('page-profile');
  const name = ui.profileUser;
  const P = profileData(name);
  if (!P.all.length) {
    el.innerHTML = `<div class="card">${emptyState(`برای «${name || 'این کاربر'}» سفارشی ثبت نشده است.`)}<div style="text-align:center"><button class="btn ghost sm" onclick="setPage('dashboard')">بازگشت به داشبورد</button></div></div>`;
    _profCharts = null;
    return;
  }
  const months = DATA.months;
  const ratePct = (Math.max(0, Math.min(1, P.settleRate)) * 100).toFixed(1);
  el.innerHTML = `
  <div class="phero card">
    <div class="phero-main">
      <span class="pavatar" style="background:${userColor(name)}">${esc(String(name || '?').slice(0, 1))}</span>
      <div class="pinfo">
        <h3>${esc(name)}</h3>
        <p>${faD(P.ordersCount)} سفارش (${faD(P.hostCount)} میزبان • ${faD(P.collabCount)} همکار) • ${nf(P.totalMillions, 1)} میلیون سهم از سفارش‌ها</p>
      </div>
    </div>
    <div class="phero-side">
      <div class="phero-chips">
        <span class="pill high">${ic('check', 12)} ${faD(P.settledCount)} سفارش تسویه‌شده</span>
        <span class="pill near">${ic('clock', 12)} ${faD(P.unsettledCount)} سفارش تسویه‌نشده</span>
      </div>
      <button type="button" class="btn ghost sm" onclick="setPage('dashboard')">${ic('back', 15)} بازگشت</button>
    </div>
  </div>

  <div class="pstats">
    <div class="pstat highlight">
      <div class="ps-l">درآمد کل (همهٔ ماه‌ها)</div>
      <div class="ps-v">${nf(P.earned, 0)}<small>تومان</small></div>
      <div class="ps-s">سهم ${esc(name)} از ${faD(P.ordersCount)} سفارش</div>
    </div>
    <div class="pstat ok">
      <div class="ps-l">${ic('check', 14)} دریافتی (تسویه‌شده)</div>
      <div class="ps-v">${nf(P.settledEarned, 0)}<small>تومان</small></div>
      <div class="ps-s">${pct(P.settleRate, 0)} از درآمد کل</div>
    </div>
    <div class="pstat warn">
      <div class="ps-l">${ic('clock', 14)} مانده (تسویه‌نشده)</div>
      <div class="ps-v">${nf(P.unsettledEarned, 0)}<small>تومان</small></div>
      <div class="ps-s">${P.unsettledCount ? `${faD(P.unsettledCount)} سفارش در انتظار تسویه` : 'همه تسویه شده'}</div>
    </div>
    <div class="pstat">
      <div class="ps-l">${ic('target', 14)} درصد تسویه</div>
      <div class="ps-v">${pct(P.settleRate, 0)}</div>
      <div class="settle-bar" style="margin-top:8px"><i class="ok" style="width:${ratePct}%"></i></div>
    </div>
  </div>

  <div class="bento">
    <div class="chart-card sp7">
      <div class="card-head"><div><div class="card-title">${ic('chart')} درآمد ماه‌به‌ماه</div><div class="card-sub">درآمد سهم ${esc(name)} در هر ماه — سبز تسویه‌شده، نارنجی هاشور تسویه‌نشده</div></div></div>
      <div class="chart-host" data-pchart="monthly"></div>
    </div>
    <div class="sp5 pcol">${profileSettleCard(P)}</div>
    <div class="chart-card sp12">
      <div class="card-head"><div><div class="card-title">${ic('calendar')} درآمد روزانه ${P.month ? monthName(P.month) : ''}</div><div class="card-sub">درآمد روزهای ماه انتخابی برای ${esc(name)} — با هاور/لمس روی هر ستون جزئیات را ببینید</div></div></div>
      <div class="chart-host" data-pchart="daily"></div>
    </div>
    <div class="chart-card sp12">
      <div class="card-head">
        <div><div class="card-title">${ic('orders')} سفارش‌های ${esc(name)}</div><div class="card-sub" id="pOrdersSub"></div></div>
        <div class="list-tools" style="margin:0">
          <div class="seg" id="pSettleSeg" role="group" aria-label="فیلتر وضعیت تسویه">
            ${[['ALL', 'همه'], ['yes', 'تسویه‌شده'], ['no', 'تسویه‌نشده']].map(([v, t]) => `<button type="button" data-v="${v}" class="${ui.profileSettled === v ? 'active' : ''}" onclick="setProfileSettled('${v}')">${t}</button>`).join('')}
          </div>
          <select class="inp" onchange="setProfileMonth(this.value)" aria-label="فیلتر ماه">
            <option value="ALL" ${ui.profileMonth === 'ALL' ? 'selected' : ''}>همه ماه‌ها</option>
            ${months.slice().reverse().map((m) => `<option value="${m}" ${ui.profileMonth === m ? 'selected' : ''}>${monthName(m)}</option>`).join('')}
          </select>
        </div>
      </div>
      <div id="pOrdersWrap"></div>
    </div>
  </div>`;
  renderProfileOrders(P);
  mountProfileCharts(P);
}

/* =====================================================================
   رندر: تنظیمات
   ===================================================================== */
function renderSettings() {
  const el = document.getElementById('page-settings');
  el.innerHTML = `
  <div class="settings-grid">
    <div class="card">
      <div class="card-head"><div><div class="card-title">${ic('target')} اهداف و قواعد</div><div class="card-sub">تغییرات بلافاصله روی همه گزارش‌ها اعمال می‌شود</div></div></div>
      <div class="kv"><label>تارگت روزانه هر نفر (میلیون)</label><input class="inp" id="setTarget" inputmode="decimal" value="${state.target}"></div>
      <div class="kv"><label>حد کم‌کاری (درصد تارگت)</label><input class="inp" id="setThreshold" inputmode="decimal" value="${Math.round(state.threshold * 100)}"></div>
      <div class="chart-note" style="margin-top:10px">زیر این درصد از تارگت، روز «کم‌کاری» و بین آن تا ۱۰۰٪ «نزدیک تارگت» و از ۱۰۰٪ به بالا «بالای تارگت» محسوب می‌شود.</div>
      <div style="margin-top:12px"><button class="btn primary sm" onclick="applyGoals()">${ic('check', 15)} ذخیره اهداف</button></div>
    </div>

    <div class="card">
      <div class="card-head"><div><div class="card-title">${ic('users')} کاربران تیم</div><div class="card-sub">کاربر جدید خودکار در همه گزارش‌ها، نمودارها و لیست‌ها اضافه می‌شود</div></div></div>
      <div class="chips">${state.users.map((u) => `<span class="tag">${uLink(u)}<button type="button" class="tag-x" title="حذف" data-u="${esc(u)}" onclick="removeUser(this.dataset.u)">×</button></span>`).join('') || '<span class="muted">کاربری وجود ندارد</span>'}</div>
      <div class="add-row"><input class="inp" id="newUser" placeholder="نام کاربر جدید"><button class="btn primary sm" onclick="addUser()">${ic('plus', 15)} افزودن</button></div>
    </div>

    <div class="card">
      <div class="card-head"><div><div class="card-title">${ic('tag')} قیمت‌های پیشنهادی هر میلیون (تومان)</div><div class="card-sub">در فرم ثبت سفارش به‌صورت لیست پیشنهادی نمایش داده می‌شوند؛ قیمت دلخواه هم مجاز است</div></div></div>
      <div class="chips">${state.prices.map((p) => `<span class="tag">${nf(p, 0)} تومان <button type="button" class="tag-x" title="حذف" onclick="removePrice(${p})">×</button></span>`).join('') || '<span class="muted">قیمتی ثبت نشده</span>'}</div>
      <div class="add-row"><input class="inp" id="newPrice" inputmode="decimal" placeholder="مثلاً 1400"><button class="btn primary sm" onclick="addPrice()">${ic('plus', 15)} افزودن</button></div>
    </div>

    <div class="card">
      <div class="card-head"><div><div class="card-title">${ic('download')} مدیریت داده‌ها</div><div class="card-sub">پشتیبان‌گیری، بازیابی و خروجی اکسل</div></div></div>
      <div style="display:flex;gap:8px;flex-wrap:wrap">
        <button class="btn sm" onclick="exportJSON()">${ic('download', 15)} خروجی JSON</button>
        <button class="btn sm" onclick="document.getElementById('importFile').click()">${ic('upload', 15)} ورود JSON</button>
        <button class="btn sm" onclick="exportCSV()">${ic('orders', 15)} خروجی CSV سفارش‌ها</button>
        <button class="btn sm" onclick="resetDemo()">${ic('refresh', 15)} بازنشانی داده نمونه</button>
        <button class="btn danger sm" onclick="clearOrders()">${ic('trash', 15)} پاک کردن همه سفارش‌ها</button>
      </div>
      <div class="info-box" style="margin-top:14px" id="infoBox">
        ${mode === 'server'
          ? `<b>داده‌ها کجا ذخیره می‌شوند؟</b><br>
             این نسخه روی <b>Vercel</b> اجرا می‌شود و همهٔ سفارش‌ها و تنظیمات در دیتابیس <b>PostgreSQL</b> ذخیره می‌شوند؛ هر چیزی که ثبت کنید برای همهٔ اعضای تیم (روی موبایل و کامپیوتر) قابل مشاهده است و صفحه هر ۲۰ ثانیه یک‌بار به‌طور خودکار به‌روز می‌شود.`
          : `<b>این دمو چطور کار می‌کند؟</b><br>
             داده‌ها فقط در مرورگر خودتان (localStorage) ذخیره می‌شود؛ یعنی با رفرش از بین نمی‌روند ولی بین دستگاه‌ها مشترک نیستند. برای نسخهٔ چندنفره، پوشهٔ <b>robran-app</b> را روی Vercel با دیتابیس Postgres اجرا کنید تا داده‌ها در دیتابیس مشترک ذخیره شوند.`}
      </div>
    </div>
  </div>`;
}

/* ذخیره تنظیمات: ابتدا در سرور (یا localStorage) ثبت می‌شود، بعد state به‌روز می‌شود */
async function persistSettings(patch, okMsg) {
  const next = {
    users: patch.users || state.users.slice(),
    prices: patch.prices || state.prices.slice(),
    target: patch.target != null ? patch.target : state.target,
    threshold: patch.threshold != null ? patch.threshold : state.threshold,
  };
  try {
    const saved = await Store.saveSettings(next);
    state.users = saved.users; state.prices = saved.prices;
    state.target = saved.target; state.threshold = saved.threshold;
  } catch (e) {
    toast(e.message || 'ذخیره تنظیمات انجام نشد.');
    return false;
  }
  refreshData(); renderAll();
  if (okMsg) toast(okMsg);
  return true;
}
async function applyGoals() {
  const t = Number(normDigits(document.getElementById('setTarget').value));
  const th = Number(normDigits(document.getElementById('setThreshold').value));
  if (!(t > 0)) return toast('تارگت روزانه باید بزرگ‌تر از صفر باشد.');
  if (!(th > 0 && th <= 200)) return toast('حد کم‌کاری را بین ۱ تا ۲۰۰ درصد وارد کنید.');
  await persistSettings({ target: t, threshold: th / 100 }, 'اهداف ذخیره شد.');
}
async function addUser() {
  const inp = document.getElementById('newUser');
  const name = inp.value.trim();
  if (!name) return toast('نام کاربر را وارد کنید.');
  if (state.users.includes(name)) return toast('این کاربر از قبل وجود دارد.');
  await persistSettings({ users: state.users.concat(name) }, 'کاربر اضافه شد: ' + name);
}
function removeUser(name) {
  askConfirm('حذف کاربر', `کاربر «${name}» از لیست حذف شود؟ سفارش‌های ثبت‌شده با این نام باقی می‌مانند ولی در ستون‌های گزارش نمایش داده نمی‌شوند.`, 'حذف کن').then(async (ok) => {
    if (!ok) return;
    await persistSettings({ users: state.users.filter((u) => u !== name) }, 'کاربر حذف شد.');
  });
}
async function addPrice() {
  const inp = document.getElementById('newPrice');
  const p = Number(normDigits(inp.value.trim()));
  if (!(p > 0)) return toast('قیمت را به عدد وارد کنید.');
  if (state.prices.includes(p)) return toast('این قیمت از قبل وجود دارد.');
  await persistSettings({ prices: state.prices.concat(p).sort((a, b) => a - b) }, 'قیمت اضافه شد.');
}
async function removePrice(p) {
  await persistSettings({ prices: state.prices.filter((x) => x !== p) }, 'قیمت حذف شد.');
}

function exportJSON() {
  downloadFile('robran-backup.json', JSON.stringify(state, null, 2), 'application/json');
  toast('فایل JSON دانلود شد.');
}
function exportCSV() {
  const head = ['تاریخ', 'کاربر', 'همکار ۱', 'سهم همکار ۱', 'همکار ۲', 'سهم همکار ۲', 'میلیون کل', 'قیمت هر میلیون', 'مبلغ کل', 'وضعیت تسویه', 'تاریخ تسویه', 'یادداشت'];
  const lines = [head.join(',')];
  state.orders.slice().sort((a, b) => (a.date || '').localeCompare(b.date || '')).forEach((o) => {
    const sp = split(o);
    const row = [o.date, o.user, o.p1 || '', o.p1 ? sp.sh1 : '', o.p2 || '', o.p2 ? sp.sh2 : '', o.millions, o.price, (Number(o.millions) || 0) * (Number(o.price) || 0), o.settled ? 'تسویه‌شده' : 'تسویه‌نشده', o.settled ? (o.settledAt || '') : '', o.note || ''];
    lines.push(row.map((c) => `"${String(c).replace(/"/g, '""')}"`).join(','));
  });
  downloadFile('robran-orders.csv', '\uFEFF' + lines.join('\r\n'), 'text/csv;charset=utf-8');
  toast('فایل CSV دانلود شد (قابل باز شدن در اکسل).');
}
function downloadFile(name, content, type) {
  const blob = new Blob([content], { type });
  const a = document.createElement('a');
  a.href = URL.createObjectURL(blob); a.download = name;
  document.body.appendChild(a); a.click();
  setTimeout(() => { URL.revokeObjectURL(a.href); a.remove(); }, 400);
}
function applyReplacedState(st) {
  state = st; refreshData();
  ui.month = pickDefaultMonth(); ui.ordersMonth = 'ALL'; ui.dailyMonth = 'ALL'; ui.ordersSearch = '';
  renderAll();
}
function resetDemo() {
  askConfirm('بازنشانی داده‌ها', 'همهٔ سفارش‌های فعلی حذف و داده‌های نمونه دوباره بارگذاری می‌شوند. مطمئن هستید؟', 'بله، بازنشانی کن').then(async (ok) => {
    if (!ok) return;
    try { applyReplacedState(await Store.admin('reset')); } catch (e) { return toast(e.message || 'بازنشانی انجام نشد.'); }
    toast('داده‌های نمونه بازنشانی شد.');
  });
}
function clearOrders() {
  askConfirm('پاک کردن همهٔ سفارش‌ها', 'همهٔ سفارش‌ها برای همیشه حذف می‌شوند (کاربران، قیمت‌ها و اهداف باقی می‌مانند). مطمئن هستید؟', 'بله، پاک کن').then(async (ok) => {
    if (!ok) return;
    try { applyReplacedState(await Store.admin('clear')); } catch (e) { return toast(e.message || 'پاک کردن انجام نشد.'); }
    toast('همهٔ سفارش‌ها پاک شد.');
  });
}

document.getElementById('importFile').addEventListener('change', (ev) => {
  const f = ev.target.files[0]; if (!f) return;
  const reader = new FileReader();
  reader.onload = async () => {
    try {
      const st = JSON.parse(reader.result);
      if (!st || !Array.isArray(st.orders) || !Array.isArray(st.users)) throw new Error('فایل JSON معتبر نیست.');
      applyReplacedState(await Store.admin('import', { state: st }));
      toast('داده‌ها با موفقیت وارد شد.');
    } catch (e) { toast(e.message || 'فایل JSON معتبر نیست.'); }
    ev.target.value = '';
  };
  reader.readAsText(f);
});

/* =====================================================================
   توست، مودال، ناوبری
   ===================================================================== */
let toastTimer = null;
function toast(msg) {
  const t = document.getElementById('toast');
  t.textContent = msg; t.className = 'show';
  clearTimeout(toastTimer);
  toastTimer = setTimeout(() => { t.className = ''; }, 2600);
}

let modalResolve = null;
function askConfirm(title, text, okLabel) {
  const bg = document.getElementById('modalBg');
  document.getElementById('modalTitle').textContent = title;
  document.getElementById('modalText').textContent = text;
  document.getElementById('modalOk').textContent = okLabel || 'تایید';
  document.getElementById('modalCancel').style.display = 'inline-flex';
  bg.classList.add('show');
  return new Promise((res) => { modalResolve = res; });
}
function closeModal(val) {
  document.getElementById('modalBg').classList.remove('show');
  if (modalResolve) { modalResolve(val); modalResolve = null; }
}
document.getElementById('modalOk').addEventListener('click', () => closeModal(true));
document.getElementById('modalCancel').addEventListener('click', () => closeModal(false));
document.getElementById('modalBg').addEventListener('click', (e) => { if (e.target.id === 'modalBg') closeModal(false); });
document.addEventListener('keydown', (e) => { if (e.key === 'Escape') closeModal(false); });

const PAGES = {
  dashboard: { title: 'داشبورد تحلیل عملکرد', sub: 'شاخص‌های کلیدی و نمودارهای تحلیلی ماه انتخابی', icon: 'dash', label: 'داشبورد', short: 'داشبورد' },
  orders: { title: 'سفارش‌ها', sub: 'ثبت، ویرایش و جستجوی سفارش‌های تکی و تیمی (تا ۳ نفر)', icon: 'orders', label: 'سفارش‌ها', short: 'سفارش‌ها' },
  daily: { title: 'گزارش روزانه', sub: 'عملکرد هر روز به تفکیک کاربر با رنگ‌بندی نسبت به تارگت', icon: 'calendar', label: 'گزارش روزانه', short: 'روزانه' },
  monthly: { title: 'گزارش ماهانه', sub: 'عملکرد کاربران، تحلیل قیمت‌ها و روند روزهای ماه', icon: 'chart', label: 'گزارش ماهانه', short: 'ماهانه' },
  settings: { title: 'تنظیمات', sub: 'کاربران، قیمت‌ها، اهداف و مدیریت داده‌ها', icon: 'settings', label: 'تنظیمات', short: 'تنظیمات' },
};

function openProfile(name) {
  if (!name) return;
  ui.profileUser = String(name);
  ui.profileSettled = 'ALL';
  ui.profileMonth = 'ALL';
  setPage('profile');
}

function setPage(page) {
  let profileUser = null;
  if (typeof page === 'string' && page.indexOf('profile/') === 0) { profileUser = decodeURIComponent(page.slice(8)); page = 'profile'; }
  if (page === 'profile') {
    if (profileUser) ui.profileUser = profileUser;
    if (!ui.profileUser) page = 'dashboard';
  }
  if (page !== 'profile' && !PAGES[page]) page = 'dashboard';
  hideTip();
  ui.page = page;
  const hash = page === 'profile' ? 'profile/' + encodeURIComponent(ui.profileUser || '') : page;
  if (location.hash.slice(1) !== hash) history.replaceState(null, '', '#' + hash);
  document.querySelectorAll('.page').forEach((p) => p.classList.remove('active'));
  document.getElementById('page-' + page).classList.add('active');
  document.querySelectorAll('#pillnav button').forEach((b) => { const on = b.dataset.page === page; b.classList.toggle('active', on); if (on) b.setAttribute('aria-current', 'page'); else b.removeAttribute('aria-current'); });
  if (page === 'profile') {
    document.getElementById('pageTitle').textContent = 'پروفایل ' + (ui.profileUser || '');
    document.getElementById('pageSub').textContent = `درآمد، تسویه و سفارش‌های ${ui.profileUser || ''}`;
  } else {
    document.getElementById('pageTitle').textContent = PAGES[page].title;
    document.getElementById('pageSub').textContent = PAGES[page].sub;
  }
  document.getElementById('btnQuickAdd').style.display = page === 'orders' ? 'none' : 'inline-flex';
  document.getElementById('monthPick').style.display = (page === 'dashboard' || page === 'monthly' || page === 'profile') ? 'flex' : 'none';
  renderAll();
  window.scrollTo({ top: 0, behavior: 'smooth' });
}
function quickAdd() {
  setPage('orders');
  const el = document.getElementById('f-millions');
  if (el) { el.focus(); el.scrollIntoView({ behavior: 'smooth', block: 'center' }); }
}

function pickDefaultMonth() {
  const months = DATA.months;
  if (!months.length) return null;
  let best = months[months.length - 1], bestN = -1;
  for (const m of months) {
    const n = state.orders.filter((o) => (o.date || '').slice(0, 7) === m).length;
    if (n > bestN) { bestN = n; best = m; }
  }
  return best;
}

function refreshData() {
  DATA = buildData();
  const months = DATA.months;
  if (!ui.month || !months.includes(ui.month)) ui.month = pickDefaultMonth();
  if (ui.ordersMonth !== 'ALL' && !months.includes(ui.ordersMonth)) ui.ordersMonth = 'ALL';
  if (ui.dailyMonth !== 'ALL' && !months.includes(ui.dailyMonth)) ui.dailyMonth = 'ALL';
  renderTopbar();
}

function renderTopbar() {
  const sel = document.getElementById('monthSelect');
  const months = DATA.months;
  sel.innerHTML = months.length
    ? months.slice().reverse().map((m) => `<option value="${m}" ${m === ui.month ? 'selected' : ''}>${monthName(m)} (${faD(m)})</option>`).join('')
    : `<option value="">—</option>`;
  const ps = document.getElementById('profileSub');
  if (ps) ps.textContent = `${faD(state.users.length)} کاربر • ${faD(state.orders.length)} سفارش`;
}

function renderAll() {
  renderTopbar();
  if (ui.page === 'dashboard') renderDashboard();
  if (ui.page === 'orders') renderOrders();
  if (ui.page === 'daily') renderDaily();
  if (ui.page === 'monthly') renderMonthly();
  if (ui.page === 'settings') renderSettings();
  if (ui.page === 'profile') renderProfile();
}

/* =====================================================================
   راه‌اندازی
   ===================================================================== */
/* جای نوار ناوبری: در موبایل فرزند مستقیم body (خارج از هر والدی که بتواند fixed را خراب کند)،
   در دسکتاپ داخل نوار بالا و قبل از دکمه‌های سمت چپ. */
const mqMobileNav = window.matchMedia('(max-width: 900px)');
function syncNavHome() {
  const nav = document.getElementById('pillnav');
  if (!nav) return;
  if (mqMobileNav.matches) {
    if (nav.parentElement !== document.body) document.body.appendChild(nav);
  } else {
    const bar = document.querySelector('.topbar');
    const actions = bar && bar.querySelector('.top-actions');
    if (bar && nav.parentElement !== bar) bar.insertBefore(nav, actions || null);
  }
}

function initChrome() {
  initTheme();
  initTips();
  const pn = document.getElementById('pillnav');
  pn.innerHTML = Object.keys(PAGES).map((k) => `<button data-page="${k}" title="${PAGES[k].label}">${ic(PAGES[k].icon, 21)}<span class="lbl-l">${PAGES[k].label}</span><span class="lbl-s">${PAGES[k].short}</span></button>`).join('');
  pn.querySelectorAll('button').forEach((b) => b.addEventListener('click', () => setPage(b.dataset.page)));
  syncNavHome();
  if (mqMobileNav.addEventListener) mqMobileNav.addEventListener('change', syncNavHome); else if (mqMobileNav.addListener) mqMobileNav.addListener(syncNavHome);
  document.getElementById('themeToggle').innerHTML = `<span class="ic-moon">${ic('moon', 17)}</span><span class="ic-sun">${ic('sun', 17)}</span>`;
  document.getElementById('rail').innerHTML = `
    <button class="rail-btn" title="تغییر تم روشن / تاریک" onclick="toggleTheme()"><span class="ic-moon">${ic('moon', 17)}</span><span class="ic-sun">${ic('sun', 17)}</span></button>
    <div class="rail-sep"></div>
    <button class="rail-btn accent" title="ثبت سفارش جدید" onclick="quickAdd()">${ic('plus', 17)}</button>
    <button class="rail-btn" title="خروجی CSV سفارش‌ها" onclick="exportCSV()">${ic('download', 17)}</button>
    <div class="rail-gap"></div>
    <button class="rail-btn" title="تنظیمات" onclick="setPage('settings')">${ic('settings', 17)}</button>
    <button class="rail-btn" title="راهنما" onclick="setPage('settings'); setTimeout(()=>{const el=document.getElementById('infoBox'); if(el) el.scrollIntoView({behavior:'smooth', block:'center'});}, 120);">${ic('info', 17)}</button>`;
  document.getElementById('btnQuickAdd').innerHTML = ic('plus', 15) + '<span>ثبت سفارش</span>';
  document.getElementById('monthSelect').addEventListener('change', (e) => { ui.month = e.target.value; renderAll(); });
  window.addEventListener('hashchange', () => setPage(location.hash.slice(1)));
}

/* وضعیت اتصال (قرص کنار دکمهٔ تم) */
function setSync(status, text) {
  const pill = document.getElementById('syncPill');
  if (!pill) return;
  pill.className = 'sync-pill ' + status;
  const t = document.getElementById('syncText');
  const labels = { online: 'متصل به دیتابیس', local: 'حالت مرورگر', error: 'قطع ارتباط', connecting: 'در حال اتصال…' };
  if (t) t.textContent = text || labels[status] || '';
  const tips = {
    online: 'داده‌ها در دیتابیس ذخیره می‌شوند و بین همهٔ دستگاه‌ها مشترک‌اند',
    local: 'داده‌ها فقط در همین مرورگر ذخیره می‌شوند (localStorage)',
    error: 'ارتباط با سرور یا دیتابیس برقرار نشد؛ به‌طور خودکار دوباره تلاش می‌شود',
    connecting: 'در حال بارگذاری داده‌ها از سرور',
  };
  pill.title = tips[status] || '';
}

function hideBootLoad() {
  const el = document.getElementById('bootLoad');
  if (el) el.style.display = 'none';
}
function showBootError(msg) {
  const el = document.getElementById('bootLoad');
  if (!el) return;
  el.classList.add('error');
  el.innerHTML = `<b>بارگذاری داده‌ها انجام نشد</b><span>${esc(msg)}</span><button class="btn primary sm" onclick="location.reload()">تلاش دوباره</button>`;
}

async function boot() {
  initChrome();
  setSync('connecting');
  try {
    state = await Store.load();
  } catch (e) {
    setSync('error');
    showBootError(e.message || 'خطای نامشخص');
    return;
  }
  setSync(mode === 'server' ? 'online' : 'local');
  hideBootLoad();
  refreshData();
  setPage(location.hash.slice(1) || 'dashboard');
  startSync();
}

/* همگام‌سازی خودکار با بقیهٔ اعضای تیم: هر ۲۰ ثانیه و هنگام برگشتن به تب */
let _syncBusy = false, _lastPull = Date.now();
async function syncNow() {
  if (mode !== 'server' || _syncBusy || ui.saving) return;
  const modal = document.getElementById('modalBg');
  if (modal && modal.classList.contains('show')) return;
  _syncBusy = true; _lastPull = Date.now();
  try {
    const st = await Store.pull();
    setSync('online');
    if (st) {
      state = st;
      refreshData();
      // اگر کاربر وسط تایپ در فرم سفارش است، فقط جدول به‌روز شود تا ورودی‌ها پاک نشوند
      if (ui.page === 'orders') renderOrdersTable(); else renderAll();
      toast('داده‌ها به‌روز شد.');
    }
  } catch (e) {
    setSync('error');
  } finally { _syncBusy = false; }
}
function startSync() {
  if (mode !== 'server') return;
  setInterval(() => { if (document.visibilityState === 'visible') syncNow(); }, 20000);
  document.addEventListener('visibilitychange', () => {
    if (document.visibilityState === 'visible' && Date.now() - _lastPull > 8000) syncNow();
  });
  window.addEventListener('online', () => syncNow());
}

boot();
