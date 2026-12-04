// Testes das páginas de busca (template/segmento.html + content/site.json). Rodar: npm test
import { test } from 'node:test';
import assert from 'node:assert/strict';
import { readFileSync } from 'node:fs';
import { buildSite, validate } from '../admin/render.js';

const template = readFileSync('template/index.html', 'utf8');
const segmentTemplate = readFileSync('template/segmento.html', 'utf8');
const content = () => JSON.parse(readFileSync('content/site.json', 'utf8'));
const TODAY = '2026-12-03';

const jsonLdOf = (html: string) =>
  JSON.parse(html.match(/<script type="application\/ld\+json">\s*([\s\S]*?)\s*<\/script>/)![1]);

test('gera uma página por segmento, com canonical, H1 e título próprios', () => {
  const data = content();
  const files = buildSite(template, data, TODAY, segmentTemplate);
  for (const seg of data.segments.items) {
    const html = files[`${seg.slug}/index.html`];
    assert.ok(html, `faltou a página ${seg.slug}`);
    assert.ok(html.includes(`<link rel="canonical" href="${data.site.url}${seg.slug}/">`));
    assert.equal(html.match(/<h1>/g)?.length, 1, 'uma página tem um único H1');
    assert.ok(html.includes(`<title>${seg.title.replace(/&/g, '&amp;')}</title>`));
  }
});

test('páginas de busca usam caminhos a partir da raiz (../) e não sobra marcação do modelo', () => {
  const files = buildSite(template, content(), TODAY, segmentTemplate);
  const html = files['sistema-para-mercadinho/index.html'];
  assert.ok(html.includes('href="../css/segmento.css"'));
  assert.ok(html.includes('src="../img/pessoa-mercadinho.webp"'));
  assert.ok(html.includes('../img/movix-pdv-frente-de-caixa-720.webp 720w'));
  assert.doesNotMatch(html, /\{\{|\}\}/);
});

test('dados estruturados das páginas: WebPage, trilha e perguntas válidos', () => {
  const data = content();
  const files = buildSite(template, data, TODAY, segmentTemplate);
  const seg = data.segments.items[0];
  const types = jsonLdOf(files[`${seg.slug}/index.html`])['@graph'].map((n: { '@type': string }) => n['@type']);
  assert.deepEqual(types, ['WebPage', 'BreadcrumbList', 'FAQPage']);
  const home = jsonLdOf(files['index.html'])['@graph'].map((n: { '@type': string }) => n['@type']);
  assert.ok(home.includes('WebSite'));
});

test('recurso mostra a tela do percurso indicada pela âncora', () => {
  const files = buildSite(template, content(), TODAY, segmentTemplate);
  const html = files['caderneta-de-fiado-digital/index.html'];
  assert.ok(html.includes('src="../img/movix-clientes-fiado.webp"'));
  assert.ok(html.includes('<b>vê quem deve, quanto e desde quando</b>'), 'negrito do texto vira <b>');
});

test('sitemap lista a página inicial e todas as páginas de busca', () => {
  const data = content();
  const { 'sitemap.xml': sitemap } = buildSite(template, data, TODAY, segmentTemplate);
  assert.equal(sitemap.match(/<loc>/g)?.length, 1 + data.segments.items.length);
  assert.ok(sitemap.includes(`<loc>${data.site.url}caderneta-de-fiado-digital/</loc>`));
});

test('sem o modelo de segmento, gera só a página inicial (painel antigo continua funcionando)', () => {
  const files = buildSite(template, content(), TODAY);
  assert.equal(Object.keys(files).filter((f) => f.endsWith('/index.html')).length, 0);
  assert.ok(files['index.html']);
});

test('validação recusa endereço inválido, repetido e tela inexistente', () => {
  const data = content();
  const [a, b] = data.segments.items;
  a.slug = 'Sistema Para Mercadinho';
  b.slug = data.segments.items[2].slug;
  b.features[0].screen = 'nao-existe';
  const errs = validate(data).join('\n');
  assert.match(errs, /Página de busca 1: endereço só com letras minúsculas/);
  assert.match(errs, /Página de busca 3: o endereço sistema-para-deposito-de-bebidas já é usado/);
  assert.match(errs, /a tela "nao-existe" não existe no percurso/);
});

test('o conteúdo publicado passa na validação', () => {
  assert.deepEqual(validate(content()), []);
});
