const assert = require('node:assert/strict');
const path = require('node:path');
const { startServer } = require('./preview-server');
const { chromium } = require(process.env.PLAYWRIGHT_PATH || 'playwright');

async function main() {
  delete process.env.SUPABASE_URL;
  delete process.env.SUPABASE_SERVICE_ROLE_KEY;
  const server = await startServer();
  let browser;
  try {
    browser = await chromium.launch({ channel: 'msedge', headless: true });
    const page = await browser.newPage({ viewport: { width: 1440, height: 1000 } });
    const origin = `http://127.0.0.1:${server.address().port}`;
    const errors = [];
    page.on('pageerror', error => errors.push(error.message));
    await page.goto(`${origin}/?lang=es`);
    await page.waitForFunction(() => document.querySelectorAll('.collection-card').length === 17);
    assert.equal(await page.locator('.collection-card a:has(img)').count(), 17);
    assert.equal(await page.locator('.featured a.feat-images').count(), 4);
    assert.equal(await page.locator('.mag-grid a.mag-item').count(), 4);
    assert.equal(await page.locator('.mag-grid .mag-item:not(a)').count(), 0);
    assert.match(await page.locator('[data-detail-slug="concierge-chef"]').getAttribute('href'), /\/experiencias\/concierge-chef\?lang=es/);
    assert.match(await page.locator('#cars a.feat-images').getAttribute('href'), /\/experiencias\/car2\?lang=es/);
    const firstImage = page.locator('#villaCollection a:has(img)').first();
    await firstImage.focus();
    await page.keyboard.press('Enter');
    await page.waitForURL('**/experiencias/amazonico?lang=es');
    await page.waitForFunction(() => !document.getElementById('product').hidden);
    assert.equal(await page.getByRole('heading', { level: 1 }).innerText(), 'Amazónico');
    assert.match(await page.locator('#productArea').innerText(), /Sant Jordi/);
    assert.equal(await page.locator('article').count(), 1);
    assert.equal(await page.locator('.collection-card').count(), 0);
    assert.doesNotMatch(await page.locator('body').innerText(), /€|\$\d/);
    await page.locator('#productImage').evaluate(image => image.decode());
    if (process.env.SMOKE_OUTPUT) {
      await page.screenshot({ path: path.join(process.env.SMOKE_OUTPUT, 'vedara-product-desktop.png'), fullPage: true });
    }

    await page.goto(`${origin}/experiencias/cnm-43?lang=es`);
    await page.waitForFunction(() => !document.getElementById('product').hidden);
    assert.equal(await page.getByRole('heading', { level: 1 }).innerText(), 'CNM Continental GT 43');
    await page.reload();
    await page.waitForFunction(() => !document.getElementById('product').hidden);
    assert.match(await page.locator('#productFacts').innerText(), /Marina Botafoch/);
    assert.match(await page.locator('#productFacts').innerText(), /11/);
    await page.locator('[data-lang="ar"]').click();
    assert.equal(await page.locator('html').getAttribute('dir'), 'rtl');
    assert.equal(await page.locator('#requestLink').innerText(), 'طلب معلومات');
    assert.match(await page.locator('#productDescription').innerText(), /قارب/);
    await page.locator('#requestLink').click();
    await page.waitForURL('**/?product=cnm-43&lang=ar#booking');
    await page.waitForFunction(() => document.getElementById('requestedProduct').value === 'cnm-43');
    assert.equal(await page.locator('html').getAttribute('dir'), 'rtl');

    await page.goto(`${origin}/?lang=es`);
    await page.waitForFunction(() => document.querySelectorAll('.result-card a.result-image').length === 17);
    await page.locator('.result-card a.result-image').first().click();
    await page.waitForURL('**/experiencias/amazonico?lang=es');
    await page.waitForFunction(() => !document.getElementById('product').hidden);
    await page.goto(`${origin}/experiencias/car2?lang=es`);
    await page.waitForFunction(() => !document.getElementById('product').hidden);
    assert.equal(await page.getByRole('heading', { level: 1 }).innerText(), 'BMW X5');
    assert.doesNotMatch(await page.locator('body').innerText(), /€|\$\d/);

    await page.goto(`${origin}/?lang=es`);
    await page.locator('[data-detail-slug="concierge-chef"]').click();
    await page.waitForURL('**/experiencias/concierge-chef?lang=es');
    await page.waitForFunction(() => !document.getElementById('product').hidden);
    assert.equal(await page.getByRole('heading', { level: 1 }).innerText(), 'Private Chef Service');

    await page.goto(`${origin}/experiencias/not-a-real-product?lang=es`);
    await page.waitForFunction(() => !document.getElementById('errorState').hidden);
    assert.equal(await page.locator('#errorTitle').innerText(), 'No encontramos esta experiencia.');
    assert.equal(await page.locator('#product').isVisible(), false);
    await page.route('**/api/search?listing=villa-alen', route => route.abort());
    await page.goto(`${origin}/experiencias/villa-alen?lang=es`);
    await page.waitForFunction(() => !document.getElementById('errorState').hidden);
    assert.equal(await page.locator('#errorTitle').innerText(), 'No pudimos cargar esta experiencia.');
    await page.unroute('**/api/search?listing=villa-alen');
    await page.locator('#retryButton').click();
    await page.waitForFunction(() => !document.getElementById('product').hidden);
    assert.equal(await page.getByRole('heading', { level: 1 }).innerText(), 'Villa Alén');
    await page.setViewportSize({ width: 390, height: 844 });
    assert.equal(await page.evaluate(() => document.documentElement.scrollWidth <= window.innerWidth), true);
    if (process.env.SMOKE_OUTPUT) {
      await page.screenshot({ path: path.join(process.env.SMOKE_OUTPUT, 'vedara-product-mobile.png'), fullPage: true });
      await page.locator('[data-lang="ar"]').click();
      await page.screenshot({ path: path.join(process.env.SMOKE_OUTPUT, 'vedara-product-arabic.png'), fullPage: true });
    }
    assert.deepEqual(errors, []);
    console.log('Product browser smoke OK: clickable images, keyboard navigation, isolated detail, refresh, request handoff, RTL, missing/network errors and mobile layout.');
  } finally {
    if (browser) await browser.close();
    await new Promise(resolve => server.close(resolve));
  }
}

main().catch(error => {
  console.error(error);
  process.exitCode = 1;
});
