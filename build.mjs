// Gera index.html, as páginas de busca (<slug>/index.html), sitemap.xml, robots.txt e llms.txt a partir de template/ + content/site.json.
// Uso: node build.mjs   (o painel /admin faz o mesmo no navegador ao publicar)
import { mkdirSync, readFileSync, writeFileSync } from 'node:fs';
import { dirname } from 'node:path';
import { buildSite, validate } from './admin/render.js';

const data = JSON.parse(readFileSync('content/site.json', 'utf8'));
const errors = validate(data);
if (errors.length) { console.error(errors.join('\n')); process.exit(1); }
const today = new Date().toISOString().slice(0, 10);
const files = buildSite(readFileSync('template/index.html', 'utf8'), data, today, readFileSync('template/segmento.html', 'utf8'), readFileSync('template/aprenda.html', 'utf8'));
for (const [name, body] of Object.entries(files)) {
  mkdirSync(dirname(name), { recursive: true });
  writeFileSync(name, body);
}
console.log('Gerado:', Object.keys(files).join(', '));
