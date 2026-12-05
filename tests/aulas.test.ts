// Testes da página "Aprenda a usar" (template/aprenda.html + content/site.json, campo lessons). Rodar: npm test
import { test } from 'node:test';
import assert from 'node:assert/strict';
import { readFileSync } from 'node:fs';
import { buildSite, validate } from '../admin/render.js';

const template = readFileSync('template/index.html', 'utf8');
const segmentTemplate = readFileSync('template/segmento.html', 'utf8');
const lessonsTemplate = readFileSync('template/aprenda.html', 'utf8');
const content = () => JSON.parse(readFileSync('content/site.json', 'utf8'));
const TODAY = '2026-12-05';
const build = (data = content()) => buildSite(template, data, TODAY, segmentTemplate, lessonsTemplate);

const jsonLdOf = (html: string) =>
  JSON.parse(html.match(/<script type="application\/ld\+json">\s*([\s\S]*?)\s*<\/script>/)![1]);

test('gera a página de aulas com um vídeo por aula, na ordem', () => {
  const data = content();
  const html = build(data)[`${data.lessons.slug}/index.html`];
  assert.ok(html, 'faltou a página de aulas');
  assert.equal(html.match(/<video /g)?.length, data.lessons.items.length);
  assert.equal(html.match(/<h1>/g)?.length, 1);
  assert.ok(html.indexOf('Aula 1 ·') < html.indexOf('Aula 10 ·'));
  assert.ok(html.includes('src="../videos/aula-01.mp4"'));
  assert.ok(html.includes('poster="../videos/aula-01.webp"'));
  assert.doesNotMatch(html, /\{\{|\}\}/);
});

test('vídeos não baixam antes do clique e cada aula tem endereço próprio', () => {
  const html = build()['aprenda-a-usar/index.html'];
  assert.equal(html.match(/preload="none"/g)?.length, content().lessons.items.length);
  assert.ok(html.includes('id="aula-07"'));
  assert.ok(html.includes('href="#aula-07"'));
});

test('dados estruturados: VideoObject para cada aula, com duração e capa', () => {
  const data = content();
  const graph = jsonLdOf(build(data)['aprenda-a-usar/index.html'])['@graph'];
  const videos = graph.filter((n: { '@type': string }) => n['@type'] === 'VideoObject');
  assert.equal(videos.length, data.lessons.items.length);
  for (const v of videos) {
    assert.match(v.duration, /^PT\d+M\d+S$/);
    assert.ok(v.thumbnailUrl.startsWith(data.site.url));
    assert.ok(v.contentUrl.endsWith('.mp4'));
  }
});

test('sitemap e llms.txt incluem a página de aulas', () => {
  const data = content();
  const files = build(data);
  assert.ok(files['sitemap.xml'].includes(`<loc>${data.site.url}aprenda-a-usar/</loc>`));
  assert.ok(files['llms.txt'].includes(`${data.site.url}aprenda-a-usar/`));
});

test('página inicial e páginas de busca linkam para as aulas', () => {
  const files = build();
  assert.ok(files['index.html'].includes('href="aprenda-a-usar/"'));
  assert.ok(files['sistema-para-mercadinho/index.html'].includes('href="../aprenda-a-usar/"'));
});

test('texto visível não usa "fiado"', () => {
  const html = build()['aprenda-a-usar/index.html'].replace(/<script[\s\S]*?<\/script>/g, '');
  assert.doesNotMatch(html.replace(/<[^>]+>/g, ' '), /\bfiado\b/i);
});

test('validação pede título, vídeo e capa de cada aula', () => {
  const data = content();
  data.lessons.items[0].title = '';
  data.lessons.items[1].video = '';
  const errs = validate(data).join('\n');
  assert.match(errs, /Aula 1: título/);
  assert.match(errs, /Aula 2: vídeo/);
});
