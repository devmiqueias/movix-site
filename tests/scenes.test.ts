// Testes dos cenários 3D gerados com Nano Banana e retrato de lanchonete. Rodar: npm test
import { test } from 'node:test';
import assert from 'node:assert/strict';
import { existsSync, readFileSync, statSync } from 'node:fs';
import { buildSite } from '../admin/render.js';

const SCENES_16_9 = [
  'cena-hero-balcao',
  'cena-balcao-caixa',
  'cena-estoque-gondola',
  'cena-escritorio-dono',
  'cena-lanchonete',
];

function isWebp(filePath: string): boolean {
  const buf = readFileSync(filePath);
  return buf.length > 12 && buf.subarray(0, 4).toString('ascii') === 'RIFF' && buf.subarray(8, 12).toString('ascii') === 'WEBP';
}

test('todas as 5 cenas 16:9 e variantes 720w existem em WebP dentro do orçamento de peso', () => {
  for (const name of SCENES_16_9) {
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

const PANOS_360 = [
  'pano-balcao-360',
  'pano-estoque-360',
  'pano-lanchonete-360',
  'pano-escritorio-360',
];

test('todos os 4 panoramas 360° existem em 2048w e 1280w dentro do orçamento WebP', () => {
  for (const name of PANOS_360) {
    const full = `img/${name}.webp`;
    const mob = `img/${name}-1280.webp`;
    assert.ok(existsSync(full), `faltou ${full}`);
    assert.ok(existsSync(mob), `faltou ${mob}`);
    assert.ok(isWebp(full), `${full} não é WebP válido`);
    assert.ok(isWebp(mob), `${mob} não é WebP válido`);
    assert.ok(statSync(full).size <= 240 * 1024, `${full} excedeu 240 KB (${statSync(full).size})`);
    assert.ok(statSync(mob).size <= 130 * 1024, `${mob} excedeu 130 KB (${statSync(mob).size})`);
  }
});
