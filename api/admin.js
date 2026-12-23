/* /api/admin — عملیات گروهی روی داده‌ها (فقط POST)
   body.action:
     reset  → حذف همهٔ سفارش‌ها و بارگذاری دوبارهٔ دادهٔ نمونه
     clear  → حذف همهٔ سفارش‌ها (کاربران، قیمت‌ها و اهداف می‌مانند)
     import → جایگزینی کامل داده‌ها با فایل پشتیبان JSON: body.state = {users, prices, target, threshold, orders}
   خروجی هر سه: {ok, state, rev} */
import { ensureReady, getPool, getState, insertOrders } from './_lib/store.js';
import { parseImport } from './_lib/validate.js';
import { SEED } from './_lib/seed.js';
import { send, fail, methodNotAllowed, readBody, handleError, setNoStore } from './_lib/http.js';

export default async function handler(req, res) {
  setNoStore(res);
  if (req.method !== 'POST') return methodNotAllowed(res, ['POST']);
  try {
    await ensureReady();
    const body = readBody(req);
    const action = String(body.action || '');
    const client = await getPool().connect();
    try {
      await client.query('BEGIN');
      if (action === 'reset') {
        await client.query('delete from robran_orders');
        await insertOrders(client, SEED.orders);
      } else if (action === 'clear') {
        await client.query('delete from robran_orders');
      } else if (action === 'import') {
        const { value, error } = parseImport(body.state);
        if (error) { await client.query('ROLLBACK'); return fail(res, 400, error); }
        await client.query(
          `update robran_settings set users=$1::jsonb, prices=$2::jsonb, target=$3, threshold=$4, updated_at=now() where id=1`,
          [JSON.stringify(value.settings.users), JSON.stringify(value.settings.prices), value.settings.target, value.settings.threshold]
        );
        await client.query('delete from robran_orders');
        const stamp = Date.now().toString(36);
        await insertOrders(client, value.orders.map((o, i) => Object.assign({ id: `imp_${stamp}_${i}` }, o)));
      } else {
        await client.query('ROLLBACK');
        return fail(res, 400, 'عملیات درخواستی مشخص نیست.');
      }
      await client.query('COMMIT');
    } catch (e) {
      try { await client.query('ROLLBACK'); } catch (e2) { /* ignore */ }
      throw e;
    } finally {
      client.release();
    }
    const { state, rev } = await getState();
    send(res, 200, { ok: true, state, rev });
  } catch (e) {
    handleError(res, e);
  }
}
