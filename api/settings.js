/* /api/settings — کاربران تیم، قیمت‌های پیشنهادی و اهداف
   GET → تنظیمات فعلی
   PUT body: {users, prices, target, threshold} → ذخیرهٔ تنظیمات */
import { ensureReady, getPool, getRev, toClientState } from './_lib/store.js';
import { parseSettings } from './_lib/validate.js';
import { send, fail, methodNotAllowed, readBody, handleError, setNoStore } from './_lib/http.js';

export default async function handler(req, res) {
  setNoStore(res);
  try {
    await ensureReady();
    const pool = getPool();

    if (req.method === 'GET') {
      const r = await pool.query('select * from robran_settings where id = 1');
      const st = toClientState(r.rows[0], []);
      delete st.orders;
      return send(res, 200, { ok: true, settings: st, rev: await getRev() });
    }

    if (req.method === 'PUT' || req.method === 'PATCH') {
      const { value, error } = parseSettings(readBody(req));
      if (error) return fail(res, 400, error);
      const r = await pool.query(
        `update robran_settings
            set users=$1::jsonb, prices=$2::jsonb, target=$3, threshold=$4, updated_at=now()
          where id=1
        returning *`,
        [JSON.stringify(value.users), JSON.stringify(value.prices), value.target, value.threshold]
      );
      if (!r.rowCount) return fail(res, 500, 'ردیف تنظیمات پیدا نشد؛ صفحه را رفرش کنید.');
      const st = toClientState(r.rows[0], []);
      delete st.orders;
      return send(res, 200, { ok: true, settings: st, rev: await getRev() });
    }

    return methodNotAllowed(res, ['GET', 'PUT']);
  } catch (e) {
    handleError(res, e);
  }
}
