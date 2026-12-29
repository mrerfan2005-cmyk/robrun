/* لایهٔ دسترسی به داده: ساخت خودکار جدول‌ها، درج دادهٔ نمونه، خواندن/نوشتن سفارش‌ها و تنظیمات */
import { getPool } from './db.js';
import { SEED } from './seed.js';

export { getPool };

const COLS = ['id', 'date', 'host', 'partner1', 'share1', 'partner2', 'share2', 'millions', 'price', 'note', 'settled', 'settled_at'];

let readyPromise = null;

/* جدول‌ها را یک‌بار (در هر نمونهٔ سرورلس) می‌سازد و درخواست‌های هم‌زمان از همان Promise استفاده می‌کنند */
export function ensureReady() {
  if (!readyPromise) {
    readyPromise = initSchema().catch((e) => { readyPromise = null; throw e; });
  }
  return readyPromise;
}

async function initSchema() {
  const client = await getPool().connect();
  try {
    await client.query('BEGIN');
    await client.query(`create table if not exists robran_settings (
      id smallint primary key,
      users jsonb not null default '[]'::jsonb,
      prices jsonb not null default '[]'::jsonb,
      target numeric(10,2) not null default 5,
      threshold numeric(6,3) not null default 0.8,
      seeded boolean not null default false,
      updated_at timestamptz not null default now()
    )`);
    await client.query(`create table if not exists robran_orders (
      id text primary key,
      date text not null,
      host text not null,
      partner1 text not null default '',
      share1 numeric(10,2),
      partner2 text not null default '',
      share2 numeric(10,2),
      millions numeric(10,2) not null check (millions > 0),
      price numeric(12,2) not null check (price > 0),
      note text not null default '',
      settled boolean not null default false,
      settled_at text not null default '',
      created_at timestamptz not null default now(),
      updated_at timestamptz not null default now()
    )`);
    /* مهاجرت دیتابیس‌های قبلی: ستون‌های تسویه + پرچم مهاجرت یادداشت‌ها */
    await client.query(`alter table robran_orders add column if not exists settled boolean not null default false`);
    await client.query(`alter table robran_orders add column if not exists settled_at text not null default ''`);
    await client.query(`alter table robran_settings add column if not exists settled_migrated boolean not null default false`);
    await client.query('create index if not exists robran_orders_date_idx on robran_orders (date)');

    await client.query(
      `insert into robran_settings (id, users, prices, target, threshold) values (1, $1::jsonb, $2::jsonb, $3, $4)
       on conflict (id) do nothing`,
      [JSON.stringify(SEED.users), JSON.stringify(SEED.prices), SEED.target, SEED.threshold]
    );

    /* دادهٔ نمونه فقط یک‌بار، آن هم وقتی جدول تازه ساخته شده، درج می‌شود.
       این UPDATE حکم قفل را دارد: اگر دو نمونه هم‌زمان بالا بیایند فقط یکی true می‌گیرد. */
    const claim = await client.query(`update robran_settings set seeded = true where id = 1 and seeded = false returning id`);
    if (claim.rowCount && process.env.SEED_DEMO !== '0') {
      await insertOrders(client, SEED.orders);
    }

    /* مهاجرت یک‌باره: سفارش‌هایی که در یادداشت‌شان «تسویه شد» / «تسویه شده» نوشته شده،
       «تسویه‌شده» (بدون تاریخ) علامت می‌خورند. عبارت «تسویه نشده» مستثناست. */
    const mig = await client.query(`update robran_settings set settled_migrated = true where id = 1 and settled_migrated = false returning id`);
    if (mig.rowCount) {
      await client.query(
        `update robran_orders set settled = true, settled_at = ''
          where settled = false and note like '%تسویه شد%' and note not like '%تسویه نشده%'`
      );
    }
    await client.query('COMMIT');
  } catch (e) {
    try { await client.query('ROLLBACK'); } catch (e2) { /* ignore */ }
    throw e;
  } finally {
    client.release();
  }
}

/* درج دسته‌ای سفارش‌ها؛ orders = [{id, date, user, p1, s1, p2, s2, millions, price, note, settled, settledAt}] */
export async function insertOrders(client, orders) {
  if (!orders || !orders.length) return;
  const params = [];
  const tuples = [];
  orders.forEach((o, i) => {
    const b = i * COLS.length;
    tuples.push(`($${b + 1},$${b + 2},$${b + 3},$${b + 4},$${b + 5},$${b + 6},$${b + 7},$${b + 8},$${b + 9},$${b + 10},$${b + 11},$${b + 12})`);
    params.push(
      o.id, o.date, o.user, o.p1 || '', o.s1 == null ? null : o.s1,
      o.p2 || '', o.s2 == null ? null : o.s2, o.millions, o.price, o.note || '',
      !!o.settled, o.settled ? (o.settledAt || '') : ''
    );
  });
  await client.query(
    `insert into robran_orders (${COLS.join(', ')}) values ${tuples.join(', ')}`,
    params
  );
}

export function rowToOrder(r) {
  return {
    id: r.id,
    date: r.date,
    user: r.host,
    p1: r.partner1 || '',
    s1: r.share1 == null ? null : Number(r.share1),
    p2: r.partner2 || '',
    s2: r.share2 == null ? null : Number(r.share2),
    millions: Number(r.millions),
    price: Number(r.price),
    note: r.note || '',
    settled: !!r.settled,
    settledAt: r.settled ? (r.settled_at || '') : '',
  };
}

export function toClientState(s, rows) {
  const st = s || {};
  return {
    users: Array.isArray(st.users) ? st.users.map(String) : [],
    prices: Array.isArray(st.prices) ? st.prices.map(Number) : [],
    target: Number(st.target) || 5,
    threshold: Number(st.threshold) || 0.8,
    orders: rows.map(rowToOrder),
  };
}

/* «نسخه»ی داده: با هر تغییر (افزودن/ویرایش/حذف سفارش یا تنظیمات) عوض می‌شود
   تا صفحه‌های باز بفهمند داده‌ی تازه‌ای هست یا نه. */
export async function getRev() {
  const r = await getPool().query(
    `select (select count(*) from robran_orders)::text || ':' ||
            coalesce((select max(updated_at)::text from robran_orders), '') || ':' ||
            coalesce((select updated_at::text from robran_settings where id = 1), '') as rev`
  );
  return r.rows[0].rev;
}

export async function getState() {
  await ensureReady();
  const pool = getPool();
  const [ordersRes, settingsRes, revRes] = await Promise.all([
    pool.query('select * from robran_orders order by date asc, created_at asc, id asc'),
    pool.query('select * from robran_settings where id = 1'),
    getRev(),
  ]);
  return { state: toClientState(settingsRes.rows[0], ordersRes.rows), rev: revRes };
}
