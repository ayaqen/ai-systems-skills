import { readFile } from 'node:fs/promises';
import { createServer } from 'node:http';
import { resolve } from 'node:path';
import { fileURLToPath } from 'node:url';

// Only the public lab assets belong on this local origin.
const assets = new Map([
  ['/index.html', 'text/html; charset=utf-8'],
  ['/explorer.css', 'text/css; charset=utf-8'],
  ['/explorer.mjs', 'text/javascript; charset=utf-8'],
  ['/routing.mjs', 'text/javascript; charset=utf-8'],
  ['/evaluation.mjs', 'text/javascript; charset=utf-8'],
  ['/data/squad-sample.json', 'application/json; charset=utf-8'],
  ['/bench.webp', 'image/webp'],
]);

export function labServer() {
  return createServer(async (request, response) => {
    response.setHeader('Content-Security-Policy', "default-src 'self'; object-src 'none'; frame-ancestors 'none'; base-uri 'none'; form-action 'none'");
    response.setHeader('X-Content-Type-Options', 'nosniff');
    response.setHeader('Referrer-Policy', 'no-referrer');
    if (request.method !== 'GET' && request.method !== 'HEAD') {
      return response.writeHead(405, { Allow: 'GET, HEAD' }).end();
    }
    const [path] = request.url.split('?');
    const file = path === '/' ? '/index.html' : path;
    if (!assets.has(file)) return response.writeHead(404).end();
    try {
      const data = await readFile(new URL('.' + file, import.meta.url));
      response.writeHead(200, { 'Content-Type': assets.get(file), 'Content-Length': data.length });
      response.end(request.method === 'HEAD' ? undefined : data);
    } catch {
      response.writeHead(500).end('Lab file unavailable');
    }
  });
}

if (process.argv[1] && resolve(process.argv[1]) === fileURLToPath(import.meta.url)) {
  const port = Number(process.env.PORT ?? 4173);
  if (!Number.isInteger(port) || port < 0 || port > 65535) throw new Error('Invalid PORT');
  const server = labServer();
  server.on('error', error => {
    console.error(error.code === 'EADDRINUSE' ? 'Port in use. Set PORT to a free port.' : error.message);
    process.exitCode = 1;
  });
  server.listen(port, '127.0.0.1', () => console.log(`Systems lab at http://127.0.0.1:${server.address().port}/`));
}
