// Testes dos renders de estúdio PDV 3D e do retrato vertical de lanchonete. Rodar: npm test
import { test } from 'node:test';
import assert from 'node:assert/strict';
import { existsSync, readFileSync, statSync } from 'node:fs';
import { buildSite } from '../admin/render.js';

const STUDIO_PDV = [
  'studio-pdv-caixa',
  'studio-pdv-rapido',
  'studio-pdv-dre',
  'studio-pdv-estoque',
];

function isWebp(filePath: string): boolean {
  const buf = readFileSync(filePath);
  return buf.length > 12 && buf.subarray(0, 4).toString('ascii') === 'RIFF' && buf.subarray(8, 12).toString('ascii') === 'WEBP';
}

test('todos os 4 renders 3D de estúdio do PDV com Movix 2.18 existem em 1600w e 720w', () => {
  for (const name of STUDIO_PDV) {
    const full = `img/${name}.webp`;
    const small = `img/${name}-720.webp`;
    assert.ok(existsSync(full), `faltou ${full}`);
    assert.ok(existsSync(small), `faltou ${small}`);
    assert.ok(isWebp(full), `${full} não é WebP válido`);
    assert.ok(isWebp(small), `${small} não é WebP válido`);
    assert.ok(statSync(full).size <= 160 * 1024, `${full} excedeu 160 KB (${statSync(full).size})`);
    assert.ok(statSync(small).size <= 75 * 1024, `${small} excedeu 75 KB (${statSync(small).size})`);
  }
});

test('retrato vertical pessoa-lanchonete existe em WebP e é usado na página de lanchonete', () => {
  const full = 'img/pessoa-lanchonete.webp';
  const small = 'img/pessoa-lanchonete-720.webp';
  assert.ok(existsSync(full), `faltou ${full}`);
  assert.ok(existsSync(small), `faltou ${small}`);
  assert.ok(isWebp(full), `${full} não é WebP válido`);
  assert.ok(isWebp(small), `${small} não é WebP válido`);
  assert.ok(statSync(full).size <= 130 * 1024, `${full} excedeu 130 KB`);
  assert.ok(statSync(small).size <= 65 * 1024, `${small} excedeu 65 KB`);

  const data = JSON.parse(readFileSync('content/site.json', 'utf8'));
  const lanAud = data.audiences.items.find((a: { page?: string }) => a.page === 'sistema-para-lanchonete');
  assert.equal(lanAud?.image, 'img/pessoa-lanchonete.webp');

  const template = readFileSync('template/index.html', 'utf8');
  const segTpl = readFileSync('template/segmento.html', 'utf8');
  const lesTpl = readFileSync('template/aprenda.html', 'utf8');
  const files = buildSite(template, data, '2026-12-12', segTpl, lesTpl);
  const html = files['sistema-para-lanchonete/index.html'];
  assert.ok(html.includes('src="../img/pessoa-lanchonete.webp"'), 'sistema-para-lanchonete deve usar pessoa-lanchonete.webp');
  assert.ok(html.includes('../img/pessoa-lanchonete-720.webp 720w'), 'srcset 720w de pessoa-lanchonete ausente');
});
