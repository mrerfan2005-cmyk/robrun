-- =====================================================================
--  پنل رابران — ساختار دیتابیس (PostgreSQL 14+ / Neon / Vercel Postgres)
--  برنامه خودش هم در اولین درخواست این جدول‌ها را می‌سازد (api/_lib/store.js)
--  این فایل برای ساخت دستی در SQL Editor نئون/سوپابیس یا مرجع ساختار است.
-- =====================================================================

-- تنظیمات (فقط یک ردیف با id = 1): کاربران تیم، قیمت‌های پیشنهادی، اهداف
create table if not exists robran_settings (
  id smallint primary key,
  users jsonb not null default '["محمد","علی","رضا"]'::jsonb,
  prices jsonb not null default '[1000,1100,1200,1300,1500]'::jsonb,
  target numeric(10,2) not null default 5,       -- تارگت روزانهٔ هر نفر (میلیون)
  threshold numeric(6,3) not null default 0.8,   -- حد کم‌کاری (درصد تارگت)
  seeded boolean not null default false,         -- دادهٔ نمونه یک‌بار درج شود؟
  updated_at timestamptz not null default now()
);

insert into robran_settings (id) values (1) on conflict (id) do nothing;

-- سفارش‌ها: هر سفارش یک ردیف؛ سفارش تیمی تا ۳ نفر (اصلی + دو همکار)
create table if not exists robran_orders (
  id text primary key,
  date text not null,                      -- تاریخ شمسی مثل 1405/10/02
  host text not null,                      -- کاربر اصلی (تحویل‌دهنده)
  partner1 text not null default '',       -- همکار ۱
  share1 numeric(10,2),                    -- سهم همکار ۱ (null = خودکار و مساوی)
  partner2 text not null default '',       -- همکار ۲
  share2 numeric(10,2),                    -- سهم همکار ۲ (null = خودکار و مساوی)
  millions numeric(10,2) not null check (millions > 0),
  price numeric(12,2) not null check (price > 0),   -- قیمت هر میلیون (تومان)
  note text not null default '',
  created_at timestamptz not null default now(),
  updated_at timestamptz not null default now()
);

create index if not exists robran_orders_date_idx on robran_orders (date);
