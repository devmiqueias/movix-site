// Testes de integridade de âncoras, links e atualização 2.18 do site. Rodar: npm test
import { test } from 'node:test';
import assert from 'node:assert/strict';
import { readFileSync } from 'node:fs';
import { buildSite, validate } from '../admin/render.js';

const template = readFileSync('template/index.html', 'utf8');
const segmentTemplate = readFileSync('template/segmento.html', 'utf8');
const lessonsTemplate = readFileSync('template/aprenda.html', 'utf8');
const content = () => JSON.parse(readFileSync('content/site.json', 'utf8'));
const TODAY = '2026-12-12';

test('nenhuma página interna aponta para âncoras quebradas #tour ou #faq', () => {
  const files = buildSite(template, content(), TODAY, segmentTemplate, lessonsTemplate);
  for (const [name, html] of Object.entries(files)) {
    if (!name.endsWith('.html')) continue;
    assert.doesNotMatch(html, /href="[^"]*#tour"/, `${name} ainda aponta para #tour`);
    assert.doesNotMatch(html, /href="[^"]*#faq"/, `${name} ainda aponta para #faq`);
  }
});

test('inclui Lanchonete e açaiteria em Para quem é e gera sistema-para-lanchonete/index.html', () => {
  const data = content();
  assert.ok(
    data.audiences.items.some((a: { page?: string }) => a.page === 'sistema-para-lanchonete'),
    'audiences.items deve incluir Lanchonete e açaiteria',
  );
  const files = buildSite(template, data, TODAY, segmentTemplate, lessonsTemplate);
  const html = files['sistema-para-lanchonete/index.html'];
  assert.ok(html, 'faltou sistema-para-lanchonete/index.html');
  assert.equal(html.match(/<h1>/g)?.length, 1);
  assert.doesNotMatch(html, /\{\{|\}\}/);
  const visible = html.replace(/<script[\s\S]*?<\/script>/g, '').replace(/<[^>]+>/g, ' ');
  assert.doesNotMatch(visible, /\bfiado\b/i);
});

test('conteúdo 2.18 passa na validação e destaca base de produtos, cadastro rápido e fotos', () => {
  const data = content();
  assert.deepEqual(validate(data), []);
  const blob = JSON.stringify(data);
  assert.match(blob, /3\.600/);
  assert.match(blob, /cadastro rápido/i);
  assert.match(blob, /ficha técnica/i);
});
