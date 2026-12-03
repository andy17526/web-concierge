const assert = require('node:assert/strict');
const path = require('node:path');
const { startServer } = require('./preview-server');
const { chromium } = require(process.env.PLAYWRIGHT_PATH || 'playwright');

async function main() {
  // Never connect this test harness to real customer data.
  delete process.env.SUPABASE_URL;
  delete process.env.SUPABASE_SERVICE_ROLE_KEY;
  const server = await startServer();
  let browser;
  try {
    browser = await chromium.launch({ channel: 'msedge', headless: true });
    const page = await browser.newPage({ viewport: { width: 1440, height: 1000 } });
    const errors = [];
    page.on('pageerror', error => errors.push(error.message));
    await page.goto(`http://127.0.0.1:${server.address().port}/`);
    assert.match(await page.locator('.hero-bg').evaluate(element => getComputedStyle(element).backgroundImage),
      /\/assets\/catalog\/can-goi\.jpg/);
    if (process.env.SMOKE_OUTPUT) {
      await page.screenshot({ path: path.join(process.env.SMOKE_OUTPUT, 'vedara-hero-desktop.png'), animations: 'disabled' });
    }
    await page.waitForFunction(() => document.querySelectorAll('#villaCollection article').length === 11);
    assert.equal(await page.locator('#yachtCollection article').count(), 6);
    await page.evaluate(async () => {
      const images = [...document.querySelectorAll('.collection-card img')];
      await Promise.all(images.map(image => {
        image.loading = 'eager';
        return image.decode();
      }));
      if (images.some(image => Math.max(image.naturalWidth, image.naturalHeight) > 1400)) {
        throw new Error('Unoptimized collection image');
      }
    });
    await page.waitForFunction(() => document.querySelectorAll('.result-card').length === 17);
    for (const lang of ['en', 'es', 'ar', 'es']) {
      await page.locator(`.nav-lang [data-lang="${lang}"]`).click();
      const text = await page.locator('body').innerText();
      assert.doesNotMatch(text, /€|\$\d|Starting From|Desde €|Charter from/);
      assert.equal(await page.locator('html').getAttribute('dir'), lang === 'ar' ? 'rtl' : 'ltr');
      assert.equal(await page.locator('#villaCollection article').count(), 11);
    }
    await page.locator('#villaCollection article button').first().click();
    assert.equal(await page.locator('#requestedProduct').inputValue(), 'amazonico');
    await page.locator('#searchActivity').selectOption('yacht');
    await page.locator('.search-submit').click();
    await page.waitForFunction(() => document.querySelectorAll('.result-card').length === 6);
    await page.locator('#searchActivity').selectOption('villa');
    await page.locator('.search-submit').click();
    await page.waitForFunction(() => document.querySelectorAll('.result-card').length === 11);
    const map = await page.evaluate(() => ({
      loaded: typeof L !== 'undefined',
      markers: document.querySelectorAll('#searchMap path.leaflet-interactive').length
    }));
    assert.ok(map.loaded, 'Leaflet must load for the map smoke check');
    assert.equal(map.markers, 10, 'Only the ten villas with known areas receive map markers');
    await page.evaluate(() => {
      window.beforeMapMoveRequest = searchState.requestId;
      searchState.map.panBy([35, 0], { animate: false });
    });
    await page.waitForFunction(() => searchState.requestId > window.beforeMapMoveRequest);
    await page.waitForFunction(() => document.querySelectorAll('.result-card').length === 11);
    const requestsBeforeSelection = await page.evaluate(() => searchState.requestId);
    await page.locator('.result-card .result-meta').first().click();
    assert.equal(await page.evaluate(() => searchState.requestId), requestsBeforeSelection,
      'Selecting a result must not trigger a new spatial search or close its popup');
    await page.locator('#villas').evaluate(section => section.scrollIntoView({ block: 'start', behavior: 'instant' }));
    const screenshotDir = process.env.SMOKE_OUTPUT;
    if (screenshotDir) await page.screenshot({ path: path.join(screenshotDir, 'vedara-villas-desktop.png') });
    await page.setViewportSize({ width: 390, height: 844 });
    await page.locator('#villas').scrollIntoViewIfNeeded();
    assert.equal(await page.evaluate(() => document.documentElement.scrollWidth <= window.innerWidth), true);
    if (screenshotDir) await page.screenshot({ path: path.join(screenshotDir, 'vedara-villas-mobile.png') });
    if (screenshotDir) {
      await page.locator('.hero').evaluate(section => section.scrollIntoView({ block: 'start', behavior: 'instant' }));
      await page.screenshot({ path: path.join(screenshotDir, 'vedara-hero-mobile.png'), animations: 'disabled' });
    }
    assert.deepEqual(errors, []);
    console.log('Browser smoke OK: 17 cards, 3 languages, no visible prices, request selection, repeated map search, desktop/mobile layout.');
  } finally {
    if (browser) await browser.close();
    await new Promise(resolve => server.close(resolve));
  }
}

main().catch(error => {
  console.error(error);
  process.exitCode = 1;
});
