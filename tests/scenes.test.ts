// Testes das imagens: a cena do balcão, as telas e as fotos citadas no conteúdo. Rodar: npm test
import { test } from 'node:test';
import assert from 'node:assert/strict';
import { existsSync, readdirSync, readFileSync, statSync } from 'node:fs';
import { buildSite } from '../admin/render.js';

const content = () => JSON.parse(readFileSync('content/site.json', 'utf8'));
const KB = 1024;

function isWebp(filePath: string): boolean {
  const buf = readFileSync(filePath);
  return buf.length > 12 && buf.subarray(0, 4).toString('ascii') === 'RIFF' && buf.subarray(8, 12).toString('ascii') === 'WEBP';
}

test('a cena do balcão é WebP e cabe em 1,2 MB no total', () => {
  const files = readdirSync('img/cena').map((f) => `img/cena/${f}`);
  assert.ok(files.length > 20);
  let total = 0;
  for (const file of files) {
    const { size } = statSync(file);
    total += size;
    assert.ok(isWebp(file), `${file} não é WebP válido`);
    assert.ok(size <= 125 * KB, `${file} excedeu 125 KB (${size})`);
  }
  assert.ok(total <= 1200 * KB, `a cena passou do limite: ${Math.round(total / KB)} KB`);
});

test('toda imagem citada no código e nos modelos existe', () => {
  const sources = [
    ...['shift', 'sections', 'movix', 'ui', 'styles'].flatMap((dir) => readdirSync(`src/${dir}`).map((f) => `src/${dir}/${f}`)),
    'template/index.html', 'template/segmento.html', 'template/aprenda.html', 'css/segmento.css',
  ];
  const cited = new Set(sources.flatMap((f) => readFileSync(f, 'utf8').match(/img\/[\w/-]+\.(?:webp|png|svg|jpg)/g) ?? []));
  assert.ok(cited.size > 10);
  for (const image of cited) assert.ok(existsSync(image), `faltou ${image}`);
});

test('toda imagem do conteúdo existe, com a versão de 720 px', () => {
  const images = new Set(JSON.stringify(content()).match(/img\/[\w/-]+\.(?:webp|jpg)/g));
  assert.ok(images.size > 10);
  for (const image of images) {
    assert.ok(existsSync(image), `faltou ${image}`);
    if (!image.endsWith('.webp')) continue;
    assert.ok(isWebp(image), `${image} não é WebP válido`);
    assert.ok(statSync(image).size <= 180 * KB, `${image} excedeu 180 KB (${statSync(image).size})`);
    const small = image.replace('.webp', '-720.webp');
    assert.ok(existsSync(small), `faltou ${small}`);
  }
});

test('retrato vertical pessoa-lanchonete existe em WebP e é usado na página de lanchonete', () => {
  const full = 'img/pessoa-lanchonete.webp';
  const small = 'img/pessoa-lanchonete-720.webp';
  assert.ok(isWebp(full), `${full} não é WebP válido`);
  assert.ok(isWebp(small), `${small} não é WebP válido`);
  assert.ok(statSync(full).size <= 130 * KB, `${full} excedeu 130 KB`);
  assert.ok(statSync(small).size <= 65 * KB, `${small} excedeu 65 KB`);

  const data = content();
  const lanAud = data.audiences.items.find((a: { page?: string }) => a.page === 'sistema-para-lanchonete');
  assert.equal(lanAud?.image, 'img/pessoa-lanchonete.webp');

  const [template, segTpl, lesTpl] = ['index', 'segmento', 'aprenda'].map((f) => readFileSync(`template/${f}.html`, 'utf8'));
  const html = buildSite(template, data, '2026-12-12', segTpl, lesTpl)['sistema-para-lanchonete/index.html'];
  assert.ok(html.includes('src="../img/pessoa-lanchonete.webp"'), 'sistema-para-lanchonete deve usar pessoa-lanchonete.webp');
  assert.ok(html.includes('../img/pessoa-lanchonete-720.webp 720w'), 'srcset 720w de pessoa-lanchonete ausente');
});
