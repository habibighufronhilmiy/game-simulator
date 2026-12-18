// Tes browser untuk CI (butuh Playwright, tidak jadi dependency):
//   npm i --no-save playwright
//   npx playwright install chromium
//   npm run build && npx vite preview --port 5173 &
//   node tests/browser.smoke.mjs

import { chromium } from 'playwright';

const errors = [];
const browser = await chromium.launch();
const page = await browser.newPage({ viewport: { width: 1280, height: 800 } });
page.on('console', (m) => {
  if (m.type() === 'error') errors.push('console: ' + m.text());
});
page.on('pageerror', (e) => errors.push('pageerror: ' + e.message));

const clearDialogs = async () => {
  for (let i = 0; i < 12; i++) {
    const open = await page.evaluate(() => document.getElementById('dialog-layer').classList.contains('open'));
    if (!open) return;
    await page.mouse.click(640, 400);
    await page.waitForTimeout(150);
  }
};

await page.goto('http://localhost:5173', { waitUntil: 'networkidle' });
await page.evaluate(() => localStorage.clear());
await page.reload({ waitUntil: 'networkidle' });
await page.waitForTimeout(400);

// layar boot hilang setelah render
console.log('Boot hilang:', !(await page.evaluate(() => !!document.getElementById('boot'))));

// pilih kesulitan lalu mulai
await page.click('#start-diff [data-diff="ganas"]');
await page.click('#start-new');
await page.waitForTimeout(500);
const diff = await page.evaluate(() => JSON.parse(localStorage.getItem('sunda-simulator-v1')).difficulty);
console.log('Kesulitan tersimpan:', diff);
await clearDialogs();

// jalan ke pasar: sedikit selatan, lalu barat
await page.keyboard.down('s');
await page.waitForTimeout(600);
await page.keyboard.up('s');
await page.keyboard.down('a');
await page.waitForTimeout(2400);
await page.keyboard.up('a');
await page.waitForTimeout(250);
console.log('Prompt pasar:', JSON.stringify(await page.textContent('#prompt')));
await page.keyboard.press('e');
await page.waitForTimeout(350);
const menu = (await page.textContent('#dialog-box')).replace(/\s+/g, ' ');
console.log('Menu pasar lengkap:', menu.includes('Jual ikan') && menu.includes('Ngojek'));
const buttons = await page.$$('.choices button');
if (buttons.length) await buttons[buttons.length - 1].click();
await page.waitForTimeout(300);

// jalan ke rumah lewat jalan utama yang bebas pohon
await page.keyboard.down('d');
await page.waitForTimeout(2600);
await page.keyboard.up('d');
await page.keyboard.down('w');
await page.waitForTimeout(2600);
await page.keyboard.up('w');
await page.keyboard.down('a');
await page.waitForTimeout(2200);
await page.keyboard.up('a');
await page.keyboard.down('w');
await page.waitForTimeout(400);
await page.keyboard.up('w');
await page.waitForTimeout(250);
console.log('Prompt rumah:', JSON.stringify(await page.textContent('#prompt')));

// tidur -> rekap harian
await page.keyboard.press('e');
await page.waitForTimeout(350);
await page.click('.choices button'); // Tidur
await page.waitForTimeout(600);
const recap = await page.evaluate(() => !!document.querySelector('.recap-card'));
console.log('Rekap tampil:', recap);
if (recap) {
  await page.click('#recap-next');
  await page.waitForTimeout(400);
}
await clearDialogs();
console.log('HUD setelah tidur:', await page.textContent('#hud-day'));

console.log('ERRORS:', errors.length ? errors : 'tidak ada');
await browser.close();
process.exit(errors.length ? 1 : 0);
