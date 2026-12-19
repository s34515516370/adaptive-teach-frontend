#!/usr/bin/env node
// Copies the OCR runtime (worker, wasm cores, chi_sim/eng language data) into
// kb-web/public/tesseract so OCR runs fully offline. Assets are generated at
// install/build time and are gitignored; the browser only downloads them when
// a teacher actually uses tc-11.
import { cpSync, existsSync, mkdirSync, readdirSync, statSync } from 'node:fs';
import { fileURLToPath } from 'node:url';
import path from 'node:path';

const webRoot = fileURLToPath(new URL('..', import.meta.url));
const nm = path.join(webRoot, 'node_modules');
const dest = path.join(webRoot, 'kb-web', 'public', 'tesseract');

function requirePath(target, hint) {
  if (!existsSync(target)) {
    console.error(`OCR 资产缺失：${target}\n${hint}`);
    process.exit(1);
  }
}

requirePath(path.join(nm, 'tesseract.js', 'dist', 'worker.min.js'), '请先 npm install');
requirePath(path.join(nm, 'tesseract.js-core'), '请先 npm install');

mkdirSync(path.join(dest, 'core'), { recursive: true });
mkdirSync(path.join(dest, 'lang'), { recursive: true });

cpSync(path.join(nm, 'tesseract.js', 'dist', 'worker.min.js'), path.join(dest, 'worker.min.js'));

// v7 selects simd / relaxedsimd / plain at runtime; ship all LSTM variants.
for (const entry of readdirSync(path.join(nm, 'tesseract.js-core'))) {
  if (!entry.startsWith('tesseract-core')) continue;
  if (!/\.(js|wasm)$/.test(entry)) continue;
  cpSync(path.join(nm, 'tesseract.js-core', entry), path.join(dest, 'core', entry));
}

for (const [lang, version] of [
  ['chi_sim', '4.0.0'],
  ['eng', '4.0.0'],
]) {
  const source = path.join(nm, '@tesseract.js-data', lang, version, `${lang}.traineddata.gz`);
  requirePath(source, `缺少语言数据包 @tesseract.js-data/${lang}（devDependency）`);
  cpSync(source, path.join(dest, 'lang', `${lang}.traineddata.gz`));
}

const bytes = statSync(path.join(dest, 'lang', 'chi_sim.traineddata.gz')).size
  + statSync(path.join(dest, 'lang', 'eng.traineddata.gz')).size;
console.log(`OCR 资产已就绪：${path.relative(webRoot, dest)}（语言数据 ${(bytes / 1048576).toFixed(1)} MiB）`);
