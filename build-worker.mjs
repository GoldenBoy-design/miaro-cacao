import { readFileSync, readdirSync, mkdirSync, writeFileSync } from 'node:fs';
import { runInNewContext } from 'node:vm';

const root = new URL('./dist/', import.meta.url);
const asUtf8 = (filename) => readFileSync(new URL(filename, root), 'utf8');
const catalog = runInNewContext(asUtf8('catalog.js') + '\nproducts');
const prices = Object.fromEntries(catalog.flatMap((product) =>
  product.variants.map(([grams, cents]) => [product.id + '-' + grams, { title: product.es[0], grams, cents }])));
const types = {
  js: 'text/javascript; charset=utf-8', css: 'text/css; charset=utf-8', html: 'text/html; charset=utf-8',
  txt: 'text/plain; charset=utf-8', xml: 'application/xml; charset=utf-8',
  webp: 'image/webp', jpg: 'image/jpeg', png: 'image/png', woff2: 'font/woff2'
};
const paths = [
  ...readdirSync(root, { withFileTypes: true }).filter((entry) => entry.isFile()).map((entry) => entry.name),
  ...readdirSync(new URL('assets/', root))
    .filter((file) => /^(?:arbol|secado|taza|mazorcas|grano-seco|tostado-pelado|nibs|pasta|cascarilla)\.webp$|^(?:navidad-hero-)|^(?:miaro-|logo-|favicon-|dm-sans|bricolage|leaflet|arte-|taper-|bolsa-(?!pasta))/.test(file))
    .map((file) => 'assets/' + file)
];
const files = Object.fromEntries(paths.filter((file) => types[file.split('.').at(-1)]).map((file) => [
  '/' + file, [types[file.split('.').at(-1)], readFileSync(new URL(file, root)).toString('base64')]
]));
mkdirSync(new URL('server/', root), { recursive: true });
const worker = readFileSync(new URL('./worker/checkout.mjs', import.meta.url), 'utf8');
writeFileSync(new URL('server/index.js', root), 'const webFiles = ' + JSON.stringify(files)
  + ';\nconst checkoutPrices = ' + JSON.stringify(prices) + ';\n' + asUtf8('delivery.js') + '\n' + worker);
