import { mkdirSync, readFileSync, writeFileSync } from 'node:fs';

// Embed the same files the local server uses. Data URLs preserve ES module
// boundaries and also work when a browser opens the HTML from disk.
const read = path => readFileSync(new URL(path, import.meta.url));
const dataUrl = (mime, data) => `data:${mime};base64,${Buffer.from(data).toString('base64')}`;

function embed(source, path, mime, data = read(path)) {
  if (!source.includes(path)) throw new Error(`Missing lab asset reference: ${path}`);
  return source.replaceAll(path, dataUrl(mime, data));
}

let app = read('./explorer.mjs').toString();
app = embed(app, './routing.mjs', 'text/javascript');
app = embed(app, './evaluation.mjs', 'text/javascript');
app = embed(app, './data/squad-sample.json', 'application/json');

let page = read('./index.html').toString().replace('href="./bench.webp"', 'href="data:,"');
page = embed(page, './bench.webp', 'image/webp');
page = embed(page, './explorer.css', 'text/css');
page = embed(page, './explorer.mjs', 'text/javascript', app);

mkdirSync('dist', { recursive: true });
writeFileSync('dist/Systems-lab.html', page);
console.log('Built dist/Systems-lab.html');
