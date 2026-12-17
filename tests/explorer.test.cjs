const { test } = require('node:test');
const assert = require('node:assert/strict');
const { once } = require('node:events');

test('local lab serves the guide, shared engines and data only', async t => {
  const { labServer } = await import('../labs/serve.mjs');
  const server = labServer().listen(0, '127.0.0.1');
  t.after(() => server.close());
  await once(server, 'listening');
  const request = (path, method = 'GET') => fetch(`http://127.0.0.1:${server.address().port}${path}`, { method });
  const page = await request('/');
  assert.equal(page.status, 200);
  assert.match(page.headers.get('content-security-policy'), /default-src 'self'/);
  assert.match(await page.text(), /explorer\.mjs/);
  for (const path of ['/index.html', '/explorer.mjs', '/explorer.css', '/evaluation.mjs', '/routing.mjs', '/bench.webp']) {
    const response = await request(path, 'HEAD');
    assert.equal(response.status, 200, path);
    assert.ok(Number(response.headers.get('content-length')) > 0);
    assert.equal(await response.text(), '');
  }
  assert.equal((await (await request('/data/squad-sample.json')).json()).items.length, 32);
  for (const path of ['/package.json', '/serve.mjs', '/data/', '/.git/config']) {
    assert.equal((await request(path)).status, 404);
  }
  const post = await request('/', 'POST');
  assert.equal(post.status, 405);
  assert.equal(post.headers.get('allow'), 'GET, HEAD');
});
