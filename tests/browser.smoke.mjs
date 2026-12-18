// Tes browser opsional (butuh Playwright, tidak ikut jadi dependency):
//   npx playwright install chromium
//   npm i -D playwright && node tests/browser.smoke.mjs
// Jalankan dulu `npm run dev` di terminal lain.

import { chromium } from 'playwright';

const errors = [];
const browser = await chromium.launch();
const page = await browser.newPage({ viewport: { width: 1280, height: 800 } });
page.on('console', (m) => {
  if (m.type() === 'error') errors.push('console: ' + m.text());
});
page.on('pageerror', (e) => errors.push('pageerror: ' + e.message));

await page.goto('http://localhost:5173', { waitUntil: 'networkidle' });
await page.evaluate(() => localStorage.clear());
await page.reload({ waitUntil: 'networkidle' });
await page.waitForTimeout(500);

await page.click('#start-new');
await page.waitForTimeout(500);
console.log('HUD:', (await page.textContent('#hud')).replace(/\s+/g, ' ').trim());

await page.keyboard.press('p');
await page.waitForTimeout(300);
console.log('HP terbuka:', await page.evaluate(() => document.getElementById('phone-layer').classList.contains('open')));
await page.click('#phone-tabs button[data-tab="tutup"]');

await page.keyboard.press('Escape');
await page.waitForTimeout(250);
console.log('Menu jeda:', await page.evaluate(() => document.getElementById('pause-layer').classList.contains('open')));
await page.keyboard.press('Escape');

console.log('ERRORS:', errors.length ? errors : 'tidak ada');
await browser.close();
process.exit(errors.length ? 1 : 0);
