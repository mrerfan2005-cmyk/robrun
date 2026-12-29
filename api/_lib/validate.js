/* اعتبارسنجی ورودی‌ها در سمت سرور — همان قواعد فرم سمت کاربر، تا دادهٔ خراب وارد دیتابیس نشود */

const DATE_RE = /^\d{4}\/\d{2}\/\d{2}$/;

function str(v, max) {
  if (v === null || v === undefined) return '';
  return String(v).replace(/[\u0000-\u001f\u007f]/g, '').trim().slice(0, max);
}
function num(v) {
  if (v === null || v === undefined || v === '') return null;
  const n = Number(v);
  return Number.isFinite(n) ? n : NaN;
}
const round2 = (n) => Math.round(n * 100) / 100;
const faDigits = (n) => String(n).replace(/[0-9]/g, (d) => '۰۱۲۳۴۵۶۷۸۹'[+d]);

export function parseOrder(input) {
  const b = input && typeof input === 'object' ? input : {};
  const date = str(b.date, 10);
  if (!DATE_RE.test(date)) return { error: 'تاریخ را به شکل 1405/10/02 وارد کنید.' };
  const mm = +date.slice(5, 7), dd = +date.slice(8, 10);
  if (mm < 1 || mm > 12 || dd < 1 || dd > 31) return { error: 'تاریخ واردشده معتبر نیست.' };

  const user = str(b.user, 60);
  if (!user) return { error: 'کاربر (تحویل‌دهنده اصلی) را مشخص کنید.' };

  const p1 = str(b.p1, 60), p2 = str(b.p2, 60);
  if (p1 && p1 === user) return { error: 'همکار ۱ نمی‌تواند همان کاربر اصلی باشد.' };
  if (p2 && p2 === user) return { error: 'همکار ۲ نمی‌تواند همان کاربر اصلی باشد.' };
  if (p1 && p2 && p1 === p2) return { error: 'همکار ۱ و همکار ۲ نباید یکی باشند.' };

  const millions = num(b.millions), price = num(b.price);
  if (millions == null || !(millions > 0)) return { error: 'میلیون (کل سفارش) باید بزرگ‌تر از صفر باشد.' };
  if (millions > 100000) return { error: 'عدد میلیون بیش از حد بزرگ است.' };
  if (price == null || !(price > 0)) return { error: 'قیمت هر میلیون را به تومان وارد کنید.' };
  if (price > 1e9) return { error: 'قیمت هر میلیون بیش از حد بزرگ است.' };

  const s1 = p1 ? num(b.s1) : null;
  const s2 = p2 ? num(b.s2) : null;
  if (Number.isNaN(s1) || Number.isNaN(s2)) return { error: 'سهم همکار باید عدد باشد.' };
  if (s1 != null && s1 < 0) return { error: 'سهم همکار ۱ نمی‌تواند منفی باشد.' };
  if (s2 != null && s2 < 0) return { error: 'سهم همکار ۲ نمی‌تواند منفی باشد.' };
  if ((s1 || 0) + (s2 || 0) > millions + 1e-9) return { error: 'مجموع سهم همکاران از کل سفارش بیشتر است.' };

  /* وضعیت تسویه: تسویه‌شده می‌تواند بدون تاریخ باشد (مثلاً سفارش‌های قدیمی که فقط در یادداشت «تسویه شد» داشته‌اند) */
  const settled = b.settled === true || b.settled === 1 || b.settled === 'true' || b.settled === '1';
  let settledAt = str(b.settledAt, 10);
  if (settled) {
    if (settledAt !== '') {
      if (!DATE_RE.test(settledAt)) return { error: 'تاریخ تسویه را به شکل 1405/10/02 وارد کنید (یا خالی بگذارید).' };
      const sm = +settledAt.slice(5, 7), sd = +settledAt.slice(8, 10);
      if (sm < 1 || sm > 12 || sd < 1 || sd > 31) return { error: 'تاریخ تسویه معتبر نیست.' };
    }
  } else {
    settledAt = '';
  }

  return {
    value: {
      date, user, p1,
      s1: s1 == null ? null : round2(s1),
      p2,
      s2: s2 == null ? null : round2(s2),
      millions: round2(millions),
      price: round2(price),
      note: str(b.note, 300),
      settled,
      settledAt,
    },
  };
}

export function parseSettings(input) {
  const b = input && typeof input === 'object' ? input : {};

  if (!Array.isArray(b.users)) return { error: 'لیست کاربران معتبر نیست.' };
  const users = [];
  for (const u of b.users) {
    const s = str(u, 40);
    if (s && !users.includes(s)) users.push(s);
    if (users.length > 50) return { error: 'تعداد کاربران بیش از حد مجاز است.' };
  }
  if (!users.length) return { error: 'حداقل یک کاربر باید در تیم باشد.' };

  if (!Array.isArray(b.prices)) return { error: 'لیست قیمت‌ها معتبر نیست.' };
  const prices = [];
  for (const p of b.prices) {
    const n = num(p);
    if (n == null || !(n > 0) || n > 1e9) return { error: 'قیمت‌های پیشنهادی باید عدد مثبت باشند.' };
    if (!prices.includes(n)) prices.push(n);
    if (prices.length > 100) return { error: 'تعداد قیمت‌ها بیش از حد مجاز است.' };
  }
  prices.sort((a, c) => a - c);

  const target = num(b.target), threshold = num(b.threshold);
  if (target == null || !(target > 0) || target > 10000) return { error: 'تارگت روزانه باید بزرگ‌تر از صفر باشد.' };
  if (threshold == null || !(threshold > 0) || threshold > 2) return { error: 'حد کم‌کاری باید بین ۱ تا ۲۰۰ درصد باشد.' };

  return { value: { users, prices, target: round2(target), threshold: Math.round(threshold * 1000) / 1000 } };
}

/* ورود فایل پشتیبان JSON: کل state (کاربران، قیمت‌ها، اهداف و سفارش‌ها) */
export function parseImport(input) {
  const st = input && typeof input === 'object' ? input : null;
  if (!st) return { error: 'فایل JSON معتبر نیست.' };
  const settings = parseSettings({
    users: st.users,
    prices: Array.isArray(st.prices) ? st.prices : [],
    target: st.target == null ? 5 : st.target,
    threshold: st.threshold == null ? 0.8 : st.threshold,
  });
  if (settings.error) return { error: settings.error };
  if (!Array.isArray(st.orders)) return { error: 'فایل JSON معتبر نیست (لیست سفارش‌ها پیدا نشد).' };
  if (st.orders.length > 5000) return { error: 'تعداد سفارش‌های فایل بیش از حد مجاز (۵۰۰۰) است.' };
  const orders = [];
  for (let i = 0; i < st.orders.length; i++) {
    const r = parseOrder(st.orders[i]);
    if (r.error) return { error: `سفارش شمارهٔ ${faDigits(i + 1)} در فایل معتبر نیست: ${r.error}` };
    orders.push(r.value);
  }
  return { value: { settings: settings.value, orders } };
}
