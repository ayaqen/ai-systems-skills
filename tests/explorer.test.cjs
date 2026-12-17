const { test } = require('node:test');
const assert = require('node:assert/strict');
const { once } = require('node:events');
const { execFileSync } = require('node:child_process');
const { mkdtempSync, readFileSync, rmSync } = require('node:fs');
const { tmpdir } = require('node:os');
const { join } = require('node:path');

test('portable lab embeds the original artwork, styles, engines and dataset deterministically', t => {
  const cwd = mkdtempSync(join(tmpdir(), 'offline-lab-'));
  t.after(() => rmSync(cwd, { recursive: true, force: true }));
  const lab = join(__dirname, '../labs');
  function build() {
    execFileSync(process.execPath, [join(lab, 'build.mjs')], { cwd });
    return readFileSync(join(cwd, 'dist/Systems-lab.html'), 'utf8');
  }
  const html = build();
  assert.equal(html, build());
  assert.doesNotMatch(html, /(?:src|href)="\.\//);
  assert.match(html, /creativecommons\.org\/licenses\/by-sa\/4\.0/);
  const encoded = file => readFileSync(join(lab, file)).toString('base64');
  assert.ok(html.includes(encoded('bench.webp')));
  assert.ok(html.includes(encoded('explorer.css')));
  const entry = html.match(/<script type="module" src="data:text\/javascript;base64,([^"]+)"/);
  assert.ok(entry);
  const app = Buffer.from(entry[1], 'base64').toString();
  for (const file of ['routing.mjs', 'evaluation.mjs', 'data/squad-sample.json']) {
    assert.ok(app.includes(encoded(file)), file);
  }
});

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
