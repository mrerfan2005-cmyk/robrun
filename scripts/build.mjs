#!/usr/bin/env node
/* =====================================================================
   ساخت خروجی استاتیک در public/ برای Vercel
   - CSS و JS را مینیفای می‌کند (با esbuild؛ اگر نصب نبود، بدون مینیفای)
   - نام فایل‌ها را با هش محتوا مهر می‌زند تا با کش یک‌سالهٔ immutable سرو شوند
   - فونت‌های src/fonts را در public/assets/fonts کپی می‌کند
   - index.html را با نام فایل‌های هش‌دار می‌نویسد
   اجرا: npm run build
   ===================================================================== */
import { createHash } from 'node:crypto';
import { mkdir, readFile, writeFile, copyFile, readdir, rm } from 'node:fs/promises';
import path from 'node:path';
import { fileURLToPath } from 'node:url';

const root = path.resolve(path.dirname(fileURLToPath(import.meta.url)), '..');
const SRC = path.join(root, 'src');
const OUT = path.join(root, 'public');
const ASSETS = path.join(OUT, 'assets');

const hash = (buf) => createHash('sha256').update(buf).digest('hex').slice(0, 10);
const kb = (s) => (Buffer.byteLength(s) / 1024).toFixed(1) + ' KB';

async function loadEsbuild() {
  try {
    return await import('esbuild');
  } catch (e) {
    console.warn('[build] esbuild در دسترس نیست → بدون مینیفای');
    return null;
  }
}

async function main() {
  const esbuild = await loadEsbuild();
  const [html, css, js] = await Promise.all([
    readFile(path.join(SRC, 'index.html'), 'utf8'),
    readFile(path.join(SRC, 'app.css'), 'utf8'),
    readFile(path.join(SRC, 'app.js'), 'utf8'),
  ]);

  let cssOut = css, jsOut = js;
  if (esbuild) {
    cssOut = (await esbuild.transform(css, {
      loader: 'css', minify: true, target: ['chrome90', 'firefox90', 'safari15', 'edge90'],
    })).code;
    // نام شناسه‌های سراسری (توابعی که در onclick صدا زده می‌شوند) نباید عوض شود
    jsOut = (await esbuild.transform(js, {
      loader: 'js', minifyWhitespace: true, minifySyntax: true, minifyIdentifiers: false,
      target: ['es2020'], charset: 'utf8',
    })).code;
  }

  // پوشه‌های خروجی ساخته شوند (بدون حذف یکجای پوشه)
  await mkdir(path.join(ASSETS, 'fonts'), { recursive: true });

  const cssName = `app.${hash(cssOut)}.css`;
  const jsName = `app.${hash(jsOut)}.js`;
  await writeFile(path.join(ASSETS, cssName), cssOut);
  await writeFile(path.join(ASSETS, jsName), jsOut);

  // فایل‌های هش‌دار قدیمی و فونت‌های حذف‌شده پاک شوند تا public تمیز بماند
  const fonts = (await readdir(path.join(SRC, 'fonts'))).filter((f) => !f.startsWith('.'));
  const keep = new Set([cssName, jsName]);
  for (const f of await readdir(ASSETS)) {
    const full = path.join(ASSETS, f);
    if (keep.has(f)) continue;
    if (f === 'fonts') {
      for (const ff of await readdir(full)) {
        if (!fonts.includes(ff)) await rm(path.join(full, ff), { force: true });
      }
      continue;
    }
    if (/^app\.[0-9a-f]+\.(css|js)$/.test(f)) await rm(full, { force: true });
  }
  for (const f of fonts) {
    await copyFile(path.join(SRC, 'fonts', f), path.join(ASSETS, 'fonts', f));
  }

  // فایل‌های ثابت (manifest، آیکون‌ها) از src/static در ریشهٔ public کپی می‌شوند
  const staticDir = path.join(SRC, 'static');
  let staticFiles = [];
  try { staticFiles = await readdir(staticDir); } catch (e) { staticFiles = []; }
  for (const f of staticFiles) {
    await copyFile(path.join(staticDir, f), path.join(OUT, f));
  }

  const outHtml = html.replace('{{CSS}}', cssName).replace('{{JS}}', jsName);
  if (outHtml.includes('{{')) throw new Error('placeholder در index.html جایگزین نشد');
  await writeFile(path.join(OUT, 'index.html'), outHtml);

  console.log(`[build] public/index.html            ${kb(outHtml)}`);
  console.log(`[build] public/assets/${cssName}  ${kb(cssOut)}  (خام ${kb(css)})`);
  console.log(`[build] public/assets/${jsName}   ${kb(jsOut)}  (خام ${kb(js)})`);
  console.log(`[build] public/assets/fonts/*        ${fonts.length} فایل`);
  console.log(`[build] public/* (manifest/icons)    ${staticFiles.length} فایل`);
}

main().catch((e) => { console.error(e); process.exit(1); });
