/* ابزارهای کوچک برای پاسخ‌های JSON در Vercel Functions */

export function setNoStore(res) {
  res.setHeader('Cache-Control', 'no-store, max-age=0');
  res.setHeader('Content-Type', 'application/json; charset=utf-8');
}

export function send(res, status, payload) {
  res.statusCode = status;
  res.setHeader('Content-Type', 'application/json; charset=utf-8');
  res.setHeader('Cache-Control', 'no-store, max-age=0');
  res.end(JSON.stringify(payload));
}

export function fail(res, status, error) {
  send(res, status, { ok: false, error });
}

export function methodNotAllowed(res, allowed) {
  res.setHeader('Allow', allowed.join(', '));
  fail(res, 405, 'این متد درخواست پشتیبانی نمی‌شود.');
}

/* بدنهٔ درخواست: Vercel معمولاً JSON را خودش پارس می‌کند، ولی اگر رشته بود ما پارس می‌کنیم */
export function readBody(req) {
  let b = req.body;
  if (typeof b === 'string') {
    try { b = JSON.parse(b); } catch (e) { b = null; }
  }
  if (Buffer.isBuffer(b)) {
    try { b = JSON.parse(b.toString('utf8')); } catch (e) { b = null; }
  }
  return b && typeof b === 'object' ? b : {};
}

const DB_DOWN_CODES = ['ECONNREFUSED', 'ENOTFOUND', 'ETIMEDOUT', 'EAI_AGAIN', 'ECONNRESET', '28P01', '28000', '3D000', '57P03', '53300'];

export function handleError(res, e) {
  const code = (e && e.code) || '';
  const msg = String((e && e.message) || e || '');
  console.error('[api] error', code, msg);
  if (code === 'NO_DB' || /DATABASE_URL/.test(msg)) {
    return fail(res, 503, 'دیتابیس پیکربندی نشده است: در Vercel یک دیتابیس Postgres (مثلاً Neon) بسازید تا متغیر DATABASE_URL خودکار اضافه شود.');
  }
  if (DB_DOWN_CODES.includes(code) || /timeout|terminat|connect|getaddrinfo/i.test(msg)) {
    return fail(res, 503, 'اتصال به دیتابیس برقرار نشد. چند لحظه بعد دوباره تلاش کنید.');
  }
  if (e && e.status && e.expose) {
    return fail(res, e.status, msg);
  }
  return fail(res, 500, 'خطای داخلی سرور رخ داد.');
}
