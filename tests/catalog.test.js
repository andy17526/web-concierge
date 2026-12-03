const test = require('node:test');
const assert = require('node:assert/strict');
const fs = require('node:fs');
const vm = require('node:vm');
const { publicCatalog } = require('../lib/catalog');
const search = require('../api/search');
const catalogHandler = require('../api/catalog');

async function invoke(handler, query = {}, method = 'GET', extra = {}) {
  const result = {};
  const res = {
    status(code) { result.status = code; return this; },
    json(body) { result.body = body; return body; }
  };
  await handler({ method, query, ...extra }, res);
  return result;
}

test('catalog contains 11 villas and 6 boats, with existing optimized images', () => {
  const rows = publicCatalog();
  assert.equal(rows.filter(row => row.category === 'villa').length, 11);
  assert.equal(rows.filter(row => row.category === 'yacht').length, 6);
  assert.equal(new Set(rows.map(row => row.slug)).size, 17);
  rows.forEach(row => {
    assert.ok(fs.existsSync(`.${row.featured_image}`), row.slug);
    assert.ok(fs.statSync(`.${row.featured_image}`).size < 600000, row.slug);
    assert.equal(row.availability_status, 'on_request');
    assert.deepEqual(Object.keys(row.summary).sort(), ['ar', 'en', 'es']);
  });
});

test('confirmed areas, shared area centres and pending positions are explicit', () => {
  const rows = publicCatalog();
  assert.equal(rows.find(row => row.slug === 'villa-alen').zone, 'Sant Rafel');
  assert.equal(rows.find(row => row.slug === 'amazonico').zone, 'Sant Jordi de ses Salines');
  const pending = rows.filter(row => row.location_precision === 'pending');
  assert.ok(pending.length > 0);
  pending.forEach(row => {
    assert.equal(row.latitude, null);
    assert.equal(row.longitude, null);
  });
  const sameArea = rows.filter(row => row.zone === 'Cap Martinet / Talamanca');
  assert.equal(sameArea[0].latitude, sameArea[1].latitude);
  assert.equal(sameArea[0].longitude, sameArea[1].longitude);
});

test('catalog API does not expose prices or source PDFs', async () => {
  const { status, body } = await invoke(catalogHandler);
  assert.equal(status, 200);
  assert.equal(body.count, 17);
  assert.doesNotMatch(JSON.stringify(body), /price|sourceFile|\.pdf|€|supplier/i);
  assert.equal((await invoke(catalogHandler, {}, 'POST')).status, 405);
});

test('villa and yacht searches do not require a database or claim live availability', async () => {
  const villas = await invoke(search, { activity: 'villa', checkIn: '2027-07-01', checkOut: '2027-07-07' });
  assert.equal(villas.status, 200);
  assert.equal(villas.body.count, 11);
  assert.equal(villas.body.availability, 'on_request');
  assert.equal((await invoke(search, { activity: 'yacht' })).body.count, 6);
  assert.equal((await invoke(search, {}, 'POST')).status, 405);
});

test('bounds and capacity filters preserve unknown data without inventing it', async () => {
  const result = await invoke(search, { activity: 'villa', guests: '12', south: '38.95', north: '38.97' });
  assert.ok(result.body.data.some(row => row.slug === 'villa-alen'));
  assert.ok(result.body.data.some(row => row.slug === 'can-goi')); // location is still pending
  assert.ok(!result.body.data.some(row => row.slug === 'villa-boutique'));
});

test('combined search removes legacy villas and prices from database services', async () => {
  const originalFetch = global.fetch;
  const previousUrl = process.env.SUPABASE_URL;
  const previousKey = process.env.SUPABASE_SERVICE_ROLE_KEY;
  process.env.SUPABASE_URL = 'https://database.invalid';
  process.env.SUPABASE_SERVICE_ROLE_KEY = 'test-only';
  global.fetch = async () => ({
    ok: true,
    text: async () => JSON.stringify([
      { id: 1, category: 'villa', slug: 'villa1', price_from: 8500 },
      { id: 2, category: 'car_rental', slug: 'car2', price_from: 260, price_unit: 'day' }
    ])
  });
  try {
    const result = await invoke(search);
    assert.equal(result.body.count, 18);
    assert.ok(!result.body.data.some(row => row.slug === 'villa1'));
    assert.doesNotMatch(JSON.stringify(result.body), /price_from|price_unit|8500/);
  } finally {
    global.fetch = originalFetch;
    if (previousUrl === undefined) delete process.env.SUPABASE_URL;
    else process.env.SUPABASE_URL = previousUrl;
    if (previousKey === undefined) delete process.env.SUPABASE_SERVICE_ROLE_KEY;
    else process.env.SUPABASE_SERVICE_ROLE_KEY = previousKey;
  }
});

test('inline scripts compile and static markup contains no advertised amounts', () => {
  const html = fs.readFileSync('web.html', 'utf8');
  for (const match of html.matchAll(/<script(?![^>]*src=)[^>]*>([\s\S]*?)<\/script>/g)) {
    new vm.Script(match[1]);
  }
  const markup = html.replace(/<script\b[^>]*>[\s\S]*?<\/script>/g, '');
  assert.doesNotMatch(markup, /€|\$\d|class="price-val"|id="budget"/);
  assert.match(fs.readFileSync('.vercelignore', 'utf8'), /^PDFs\/$/m);
});

test('new catalog requests retain their identity in leads and interest notes', async () => {
  const handler = require('../api/lead');
  const originalFetch = global.fetch;
  const keys = ['SUPABASE_URL', 'SUPABASE_SERVICE_ROLE_KEY', 'RESEND_API_KEY'];
  const previous = Object.fromEntries(keys.map(key => [key, process.env[key]]));
  process.env.SUPABASE_URL = 'https://database.invalid';
  process.env.SUPABASE_SERVICE_ROLE_KEY = 'test-only';
  process.env.RESEND_API_KEY = 'test-only';
  const requests = [];
  global.fetch = async (url, options) => {
    requests.push({ url, body: options.body ? JSON.parse(options.body) : null });
    const data = url.endsWith('/rest/v1/leads') ? [{ id: 123 }]
      : url.includes('api.resend.com') ? { id: 'test-email' } : [];
    return {
      ok: true, status: 200,
      text: async () => JSON.stringify(data),
      json: async () => data
    };
  };
  try {
    const result = await invoke(handler, {}, 'POST', {
      body: { fullName: 'Test User', email: 'test@example.com', requestedProduct: 'villa-alen' }
    });
    assert.equal(result.status, 200);
    assert.equal(result.body.productSlug, 'villa-alen');
    assert.equal(result.body.providerId, null);
    const lead = requests.find(request => request.url.endsWith('/rest/v1/leads'));
    assert.equal(lead.body.requested_listing_slug, 'villa-alen');
    const interest = requests.find(request => request.url.endsWith('/rest/v1/lead_interests'));
    assert.match(interest.body[0].notes, /Villa Alén \(villa-alen\)/);
    assert.equal(interest.body[0].provider_id, null);
  } finally {
    global.fetch = originalFetch;
    keys.forEach(key => {
      if (previous[key] === undefined) delete process.env[key];
      else process.env[key] = previous[key];
    });
  }
});

test('internal leads expose requested slugs only after admin authentication', async () => {
  const handler = require('../api/internal/leads');
  const originalFetch = global.fetch;
  const keys = ['SUPABASE_URL', 'SUPABASE_SERVICE_ROLE_KEY', 'ADMIN_API_KEY'];
  const previous = Object.fromEntries(keys.map(key => [key, process.env[key]]));
  process.env.SUPABASE_URL = 'https://database.invalid';
  process.env.SUPABASE_SERVICE_ROLE_KEY = 'test-only';
  process.env.ADMIN_API_KEY = 'test-admin';
  let requestedUrl = null;
  global.fetch = async url => {
    requestedUrl = url;
    return { ok: true, json: async () => [] };
  };
  try {
    assert.equal((await invoke(handler, {}, 'GET', { headers: {} })).status, 401);
    assert.equal(requestedUrl, null);
    const result = await invoke(handler, {}, 'GET', { headers: { 'x-admin-key': 'test-admin' } });
    assert.equal(result.status, 200);
    assert.match(requestedUrl, /requested_product_slug,requested_listing_slug/);
  } finally {
    global.fetch = originalFetch;
    keys.forEach(key => {
      if (previous[key] === undefined) delete process.env[key];
      else process.env[key] = previous[key];
    });
  }
});
