// Testes de âncoras, links, primeira tela e conteúdo do site. Rodar: npm test
import { test } from 'node:test';
import assert from 'node:assert/strict';
import { existsSync, readFileSync } from 'node:fs';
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

test('conteúdo passa na validação e destaca base de produtos, cadastro rápido, modos do caixa e tela do freguês', () => {
  const data = content();
  assert.deepEqual(validate(data), []);
  const blob = JSON.stringify(data);
  assert.match(blob, /3\.600/);
  assert.match(blob, /cadastro rápido/i);
  assert.match(blob, /ficha técnica/i);
  assert.match(blob, /Meio a meio/i);
  assert.match(blob, /Tela do freguês/i);
  assert.ok(data.tour.steps.some((s: { id: string; image: string }) => s.id === 'fregues' && s.image === 'img/movix-tela-do-fregues.webp'));
});

test('a página inicial chega com a porta desenhada, um só H1 e âncoras que existem', () => {
  const html = buildSite(template, content(), TODAY, segmentTemplate, lessonsTemplate)['index.html'];
  const body = html.slice(html.indexOf('<div id="root">'), html.indexOf('<script id="movix-site-data"'));
  assert.doesNotMatch(body, /\{\{|\}\}/);
  assert.equal(body.match(/<h1>/g)?.length, 1);
  assert.ok(body.indexOf('class="porta"') < body.indexOf('<h1>'), 'o título fica pintado na porta');
  for (const [, id] of body.matchAll(/href="#([\w-]+)"/g)) assert.ok(body.includes(`id="${id}"`), `âncora #${id} sem destino`);
});

test('o texto visível de todas as páginas usa Crediário, nunca a palavra antiga', () => {
  const files = buildSite(template, content(), TODAY, segmentTemplate, lessonsTemplate);
  for (const [name, html] of Object.entries(files)) {
    if (!name.endsWith('.html')) continue;
    const visible = html.replace(/<script[\s\S]*?<\/script>|<head>[\s\S]*?<\/head>/g, '').replace(/<[^>]+>/g, ' ');
    assert.doesNotMatch(visible, /\bfiado\b/i, name);
  }
});

test('a apresentação em PDF e os vídeos das aulas existem', () => {
  const data = content();
  assert.ok(existsSync(data.book.file), `faltou ${data.book.file}`);
  for (const lesson of data.lessons.items) for (const file of [lesson.video, lesson.poster]) assert.ok(existsSync(file), `faltou ${file}`);
});
