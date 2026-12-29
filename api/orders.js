/* /api/orders — ثبت، ویرایش و حذف سفارش
   POST   body: {date, user, p1, s1, p2, s2, millions, price, note, settled, settledAt}  → ساخت سفارش جدید
   PUT    body: {id, ...همان فیلدها}                                                  → ویرایش سفارش
   DELETE ?id=o...  (یا body.id)                                           → حذف سفارش */
import { randomBytes } from 'node:crypto';
import { ensureReady, getPool, getRev, rowToOrder } from './_lib/store.js';
import { parseOrder } from './_lib/validate.js';
import { send, fail, methodNotAllowed, readBody, handleError, setNoStore } from './_lib/http.js';

const newId = () => 'o' + Date.now().toString(36) + randomBytes(4).toString('hex');

export default async function handler(req, res) {
  setNoStore(res);
  try {
    await ensureReady();
    const pool = getPool();

    if (req.method === 'POST') {
      const { value, error } = parseOrder(readBody(req));
      if (error) return fail(res, 400, error);
      const r = await pool.query(
        `insert into robran_orders (id, date, host, partner1, share1, partner2, share2, millions, price, note, settled, settled_at)
         values ($1,$2,$3,$4,$5,$6,$7,$8,$9,$10,$11,$12) returning *`,
        [newId(), value.date, value.user, value.p1, value.s1, value.p2, value.s2, value.millions, value.price, value.note, value.settled, value.settledAt]
      );
      return send(res, 201, { ok: true, order: rowToOrder(r.rows[0]), rev: await getRev() });
    }

    if (req.method === 'PUT' || req.method === 'PATCH') {
      const body = readBody(req);
      const id = typeof body.id === 'string' ? body.id.slice(0, 64) : '';
      if (!id) return fail(res, 400, 'شناسهٔ سفارش مشخص نیست.');
      const { value, error } = parseOrder(body);
      if (error) return fail(res, 400, error);
      const r = await pool.query(
        `update robran_orders
            set date=$2, host=$3, partner1=$4, share1=$5, partner2=$6, share2=$7,
                millions=$8, price=$9, note=$10, settled=$11, settled_at=$12, updated_at=now()
          where id=$1 returning *`,
        [id, value.date, value.user, value.p1, value.s1, value.p2, value.s2, value.millions, value.price, value.note, value.settled, value.settledAt]
      );
      if (!r.rowCount) return fail(res, 404, 'این سفارش پیدا نشد؛ ممکن است قبلاً حذف شده باشد.');
      return send(res, 200, { ok: true, order: rowToOrder(r.rows[0]), rev: await getRev() });
    }

    if (req.method === 'DELETE') {
      const id = String((req.query && req.query.id) || readBody(req).id || '').slice(0, 64);
      if (!id) return fail(res, 400, 'شناسهٔ سفارش مشخص نیست.');
      const r = await pool.query('delete from robran_orders where id=$1 returning id', [id]);
      if (!r.rowCount) return fail(res, 404, 'این سفارش پیدا نشد؛ ممکن است قبلاً حذف شده باشد.');
      return send(res, 200, { ok: true, id, rev: await getRev() });
    }

    return methodNotAllowed(res, ['POST', 'PUT', 'DELETE']);
  } catch (e) {
    handleError(res, e);
  }
}
