/* GET /api/state — کل دادهٔ برنامه (تنظیمات + سفارش‌ها) برای بارگذاری اولیه و همگام‌سازی */
import { getState } from './_lib/store.js';
import { send, methodNotAllowed, handleError, setNoStore } from './_lib/http.js';

export default async function handler(req, res) {
  setNoStore(res);
  if (req.method !== 'GET') return methodNotAllowed(res, ['GET']);
  try {
    const { state, rev } = await getState();
    send(res, 200, { ok: true, state, rev });
  } catch (e) {
    handleError(res, e);
  }
}
