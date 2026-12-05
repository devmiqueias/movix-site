// Gerador do site Movix. O mesmo arquivo roda no navegador (painel admin) e no Node (build.mjs):
// recebe o modelo (template/index.html) e o conteúdo (content/site.json) e devolve os arquivos
// prontos. O HTML final traz todo o texto escrito, então o Google indexa sem executar JavaScript.

const ESC = { '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' };
export const escapeHtml = (v) => String(v ?? '').replace(/[&<>"']/g, (c) => ESC[c]);

/** Texto com **negrito** (único formato aceito): escapa tudo e só então aplica o negrito. */
export const richText = (v) => escapeHtml(v).replace(/\*\*(.+?)\*\*/g, '<b>$1</b>');

const waLink = (number, message) =>
  `https://wa.me/${String(number || '').replace(/\D/g, '')}` + (message ? `?text=${encodeURIComponent(message)}` : '');

const priceNumber = (price) => {
  const n = String(price || '').replace(/[^\d,]/g, '').replace(',', '.');
  return n ? Number(n).toFixed(2) : undefined;
};

const absUrl = (base, path) => {
  try { return new URL(path || '', base).href; } catch { return path || ''; }
};

/** Versão de 720 px (celular) ao lado de cada .webp: o navegador escolhe pelo tamanho da tela.
 *  `prefix` é o caminho até a raiz do site (../ nas páginas de busca). */
const webpSrcset = (img, prefix = '') =>
  (/\.webp$/i.test(img || '') ? `${prefix}${img.replace(/\.webp$/i, '-720.webp')} 720w, ${prefix}${img} 1440w` : '');

/** Acrescenta ao conteúdo os campos calculados (links, numeração, HTML seguro). */
export function buildView(data) {
  const d = structuredClone(data);
  const base = d.site.url.endsWith('/') ? d.site.url : d.site.url + '/';
  d.site.url = base;
  d.site.shareImageAbs = absUrl(base, d.site.shareImage);
  d.contact.link = waLink(d.contact.whatsapp, d.contact.message);
  d.hero.link = waLink(d.contact.whatsapp, d.hero.ctaMessage || d.contact.message);
  d.tour.count = d.tour.steps.length;
  d.tour.steps.forEach((s, i) => {
    s.index = i;
    s.number = i + 1;
    s.first = i === 0;
    s.ticksHtml = (s.ticks || []).map((t) => `<li><span>${richText(t)}</span></li>`).join('');
  });
  d.tour.firstLabel = d.tour.steps[0]?.label || '';
  d.tour.firstImage = d.tour.steps[0]?.image || '';
  d.plans.items.forEach((p) => { p.link = waLink(d.contact.whatsapp, p.message); });
  if (d.quote) d.quote.link = waLink(d.contact.whatsapp, d.quote.messageIntro || d.contact.message);
  const srcset = (img) => webpSrcset(img);
  d.hero.srcset = srcset(d.hero.image);
  d.tour.steps.forEach((s) => { s.srcset = srcset(s.image); });
  d.gallery.items.forEach((g, i) => { g.srcset = srcset(g.image); g.index = i; });
  if (d.demo) {
    d.demo.products.forEach((p, i) => {
      const kg = /^kg$/i.test(p.unit || '');
      p.index = i;
      p.unitLabel = kg ? 'kg' : 'un';
      p.step = kg ? '0.25' : '1';
      p.value = String(p.price || '0').replace(/\./g, '').replace(',', '.');
    });
    d.demo.debtValue = String(d.demo.customerDebt || '0').replace(/\./g, '').replace(',', '.');
    d.demo.limitValue = String(d.demo.customerLimit || '0').replace(/\./g, '').replace(',', '.');
  }
  d.faq.items.forEach((f, i) => { f.open = i === 0; });
  d.root = '';
  d.segmentLinks = (d.segments?.items || []).map((s) => ({ slug: s.slug, nav: s.nav }));
  d.lessonsLink = d.lessons ? { slug: d.lessons.slug, nav: d.lessons.nav } : null;
  d.jsonld = JSON.stringify(jsonLd(d), null, 2).replace(/</g, '\\u003c');
  d.siteJson = JSON.stringify(data).replace(/</g, '\\u003c');
  return d;
}

function jsonLd(d) {
  const base = d.site.url;
  return {
    '@context': 'https://schema.org',
    '@graph': [
      {
        '@type': 'SoftwareApplication',
        '@id': base + '#software',
        name: d.site.name,
        applicationCategory: 'BusinessApplication',
        applicationSubCategory: 'Sistema PDV / Frente de caixa',
        operatingSystem: 'Windows 10, Windows 11',
        inLanguage: 'pt-BR',
        description: d.site.description,
        image: absUrl(base, d.hero.image),
        screenshot: d.tour.steps.map((s) => absUrl(base, s.image)),
        featureList: d.tour.steps.map((s) => s.title).join('; '),
        // Preço só entra nos dados do Google se estiver preenchido no painel (hoje o site não mostra valores)
        ...(d.plans.items.some((p) => priceNumber(p.price)) ? { offers: d.plans.items.filter((p) => priceNumber(p.price)).map((p) => ({ '@type': 'Offer', name: `Plano ${p.name}`, price: priceNumber(p.price), priceCurrency: 'BRL' })) } : {}),
        publisher: { '@id': base + '#empresa' },
      },
      {
        '@type': 'WebSite',
        '@id': base + '#site',
        url: base,
        name: d.site.name,
        description: d.site.description,
        inLanguage: 'pt-BR',
        publisher: { '@id': base + '#empresa' },
      },
      {
        '@type': 'Organization',
        '@id': base + '#empresa',
        name: d.site.company,
        url: base,
        logo: absUrl(base, 'img/movix-icone.svg'),
        contactPoint: { '@type': 'ContactPoint', telephone: '+' + String(d.contact.whatsapp).replace(/\D/g, ''), contactType: 'sales', areaServed: 'BR', availableLanguage: 'Portuguese' },
      },
      {
        '@type': 'FAQPage',
        mainEntity: d.faq.items.map((f) => ({ '@type': 'Question', name: f.q, acceptedAnswer: { '@type': 'Answer', text: f.a } })),
      },
    ],
  };
}

// --------------------------------------------------------------- modelo
// Subconjunto do Mustache: {{campo}} (escapado), {{{campo}}} (HTML pronto),
// {{#lista}}...{{/lista}} (repete / condição), {{^campo}}...{{/campo}} (se vazio) e {{.}}.

function lookup(stack, name) {
  if (name === '.') return stack[stack.length - 1];
  for (let i = stack.length - 1; i >= 0; i--) {
    let v = stack[i];
    let found = true;
    for (const part of name.split('.')) {
      if (v != null && typeof v === 'object' && part in v) v = v[part];
      else { found = false; break; }
    }
    if (found) return v;
  }
  return undefined;
}

function parse(tpl) {
  const re = /\{\{(\{?)([#^/]?)\s*([\w.@]+|\.)\s*\}?\}\}/g;
  const root = { children: [] };
  const stack = [root];
  let last = 0, m;
  while ((m = re.exec(tpl))) {
    const top = stack[stack.length - 1];
    if (m.index > last) top.children.push({ t: 'text', v: tpl.slice(last, m.index) });
    last = re.lastIndex;
    const [, raw, kind, name] = m;
    if (kind === '#' || kind === '^') {
      const node = { t: kind, name, children: [] };
      top.children.push(node);
      stack.push(node);
    } else if (kind === '/') {
      const open = stack.pop();
      if (!open || open.name !== name) throw new Error(`Modelo: {{/${name}}} sem abertura correspondente`);
    } else {
      top.children.push({ t: raw ? 'raw' : 'var', name });
    }
  }
  if (stack.length !== 1) throw new Error(`Modelo: {{#${stack[stack.length - 1].name}}} não foi fechado`);
  if (last < tpl.length) root.children.push({ t: 'text', v: tpl.slice(last) });
  return root.children;
}

function run(nodes, stack) {
  let out = '';
  for (const n of nodes) {
    if (n.t === 'text') out += n.v;
    else if (n.t === 'var') out += escapeHtml(lookup(stack, n.name));
    else if (n.t === 'raw') out += lookup(stack, n.name) ?? '';
    else {
      const v = lookup(stack, n.name);
      const empty = v == null || v === false || v === '' || (Array.isArray(v) && v.length === 0);
      if (n.t === '^') { if (empty) out += run(n.children, stack); continue; }
      if (empty) continue;
      if (Array.isArray(v)) for (const item of v) out += run(n.children, [...stack, item]);
      else out += run(n.children, typeof v === 'object' ? [...stack, v] : stack);
    }
  }
  return out;
}

export const render = (tpl, view) => run(parse(tpl), [view]);

/** Valida o conteúdo antes de publicar (o painel mostra estes erros e não deixa salvar). */
export function validate(data) {
  const errs = [];
  const req = (v, label) => { if (!String(v ?? '').trim()) errs.push(`Preencha: ${label}`); };
  try { new URL(data.site.url); } catch { errs.push('Endereço do site inválido (ex.: https://movix.com.br/)'); }
  req(data.site.title, 'Título da página (SEO)');
  req(data.site.description, 'Descrição da página (SEO)');
  if ((data.site.description || '').length > 300) errs.push('Descrição do SEO muito longa (o Google mostra cerca de 160 caracteres).');
  if (String(data.contact.whatsapp).replace(/\D/g, '').length < 12) errs.push('WhatsApp com DDI e DDD, só números (ex.: 5573974007373).');
  if (!data.tour.steps.length) errs.push('O percurso precisa de ao menos uma tela.');
  data.tour.steps.forEach((s, i) => { req(s.title, `Percurso ${i + 1}: título`); req(s.image, `Percurso ${i + 1}: imagem`); req(s.alt, `Percurso ${i + 1}: descrição da imagem`); });
  if (data.hero.person?.image) req(data.hero.person.alt, 'Topo: descrição da foto de pessoa');
  (data.audiences.items || []).forEach((a, i) => { if (a.image) req(a.alt, `Para quem ${i + 1}: descrição da foto`); });
  if (data.quote) {
    req(data.quote.title, 'Orçamento: título');
    req(data.quote.submit, 'Orçamento: texto do botão de enviar');
    if (data.quote.image) req(data.quote.imageAlt, 'Orçamento: descrição da foto');
    if (!(data.quote.businessTypes || []).filter((t) => String(t).trim()).length) errs.push('Orçamento: informe ao menos um tipo de comércio.');
  }
  const screens = new Set(data.tour.steps.map((s) => s.id));
  const slugs = new Set();
  if (data.lessons) {
    if (!/^[a-z0-9]+(-[a-z0-9]+)*$/.test(data.lessons.slug || '')) errs.push('Aulas: endereço só com letras minúsculas sem acento, números e hífen (ex.: aprenda-a-usar).');
    req(data.lessons.title, 'Aulas: título no Google');
    req(data.lessons.description, 'Aulas: descrição no Google');
    req(data.lessons.h1, 'Aulas: título da página');
    (data.lessons.items || []).forEach((a, i) => {
      req(a.title, `Aula ${i + 1}: título`);
      req(a.video, `Aula ${i + 1}: vídeo`);
      req(a.poster, `Aula ${i + 1}: capa`);
    });
  }
  (data.segments?.items || []).forEach((s, i) => {
    const n = `Página de busca ${i + 1}`;
    if (!/^[a-z0-9]+(-[a-z0-9]+)*$/.test(s.slug || '')) errs.push(`${n}: endereço só com letras minúsculas sem acento, números e hífen (ex.: sistema-para-mercadinho).`);
    else if (slugs.has(s.slug)) errs.push(`${n}: o endereço ${s.slug} já é usado por outra página.`);
    slugs.add(s.slug);
    req(s.nav, `${n}: nome curto`);
    req(s.title, `${n}: título no Google`);
    req(s.description, `${n}: descrição no Google`);
    req(s.h1, `${n}: título da página`);
    req(s.image, `${n}: foto`);
    req(s.imageAlt, `${n}: descrição da foto`);
    (s.features || []).forEach((f, j) => {
      if (!screens.has(f.screen)) errs.push(`${n}, recurso ${j + 1}: a tela "${f.screen}" não existe no percurso (use o campo Âncora de uma parada).`);
    });
  });
  return errs;
}

// --------------------------------------------------------------- páginas de busca
// Uma página por intenção de busca ("sistema para mercadinho", "caderneta de fiado"...),
// gerada de template/segmento.html em <slug>/index.html. As telas vêm do percurso (campo screen).

const SEGMENT_ROOT = '../';

function segmentJsonLd(view, seg) {
  const base = view.site.url;
  const graph = [
    {
      '@type': 'WebPage',
      '@id': seg.url + '#pagina',
      url: seg.url,
      name: seg.title,
      description: seg.description,
      inLanguage: 'pt-BR',
      isPartOf: { '@id': base + '#site' },
      about: { '@id': base + '#software' },
      primaryImageOfPage: absUrl(base, seg.image),
      breadcrumb: { '@id': seg.url + '#trilha' },
    },
    {
      '@type': 'BreadcrumbList',
      '@id': seg.url + '#trilha',
      itemListElement: [
        { '@type': 'ListItem', position: 1, name: 'Início', item: base },
        { '@type': 'ListItem', position: 2, name: seg.nav, item: seg.url },
      ],
    },
  ];
  if (seg.faq.length) {
    graph.push({
      '@type': 'FAQPage',
      mainEntity: seg.faq.map((f) => ({ '@type': 'Question', name: f.q, acceptedAnswer: { '@type': 'Answer', text: f.a } })),
    });
  }
  return JSON.stringify({ '@context': 'https://schema.org', '@graph': graph }, null, 2).replace(/</g, '\\u003c');
}

/** Dados de uma página de busca, prontos para o modelo. */
export function segmentView(view, segment) {
  const screens = Object.fromEntries(view.tour.steps.map((t) => [t.id, t]));
  const seg = structuredClone(segment);
  seg.url = absUrl(view.site.url, `${seg.slug}/`);
  seg.whatsapp = waLink(view.contact.whatsapp, seg.message || view.contact.message);
  seg.srcset = webpSrcset(seg.image, SEGMENT_ROOT);
  seg.pains = seg.pains || [];
  seg.features = (seg.features || []).map((f) => {
    const screen = screens[f.screen];
    return {
      ...f,
      textHtml: richText(f.text),
      image: screen?.image || '',
      alt: screen?.alt || '',
      srcset: screen ? webpSrcset(screen.image, SEGMENT_ROOT) : '',
    };
  });
  seg.faq = (seg.faq || []).map((f, i) => ({ ...f, first: i === 0 }));
  seg.related = view.segmentLinks.filter((l) => l.slug !== seg.slug);
  seg.jsonld = segmentJsonLd(view, seg);
  return { ...view, root: SEGMENT_ROOT, seg };
}

// --------------------------------------------------------------- aulas
// Página "Aprenda a usar" (template/aprenda.html em <lessons.slug>/index.html): as videoaulas do sistema.

const pad2 = (n) => String(n).padStart(2, '0');
const isoDuration = (sec) => `PT${Math.floor(sec / 60)}M${Math.round(sec % 60)}S`;
const clock = (sec) => `${Math.floor(sec / 60)}:${pad2(Math.round(sec % 60))}`;

/** Dados da página de aulas, prontos para o modelo. */
export function lessonsView(view) {
  const base = view.site.url;
  const les = structuredClone(view.lessons);
  les.url = absUrl(base, `${les.slug}/`);
  les.whatsapp = waLink(view.contact.whatsapp, les.message || view.contact.message);
  les.items = les.items.map((a) => ({ ...a, anchor: `aula-${pad2(a.number)}`, clock: clock(a.seconds), topics: a.topics || [] }));
  les.count = les.items.length;
  les.minutes = Math.round(les.items.reduce((t, a) => t + a.seconds, 0) / 60);
  const graph = [
    {
      '@type': 'WebPage',
      '@id': les.url + '#pagina',
      url: les.url,
      name: les.title,
      description: les.description,
      inLanguage: 'pt-BR',
      isPartOf: { '@id': base + '#site' },
      about: { '@id': base + '#software' },
      breadcrumb: { '@id': les.url + '#trilha' },
    },
    {
      '@type': 'BreadcrumbList',
      '@id': les.url + '#trilha',
      itemListElement: [
        { '@type': 'ListItem', position: 1, name: 'Início', item: base },
        { '@type': 'ListItem', position: 2, name: les.nav, item: les.url },
      ],
    },
    ...les.items.map((a) => ({
      '@type': 'VideoObject',
      '@id': `${les.url}#${a.anchor}`,
      name: `Aula ${a.number} · ${a.title}`,
      description: a.summary,
      thumbnailUrl: absUrl(base, a.poster),
      contentUrl: absUrl(base, a.video),
      duration: isoDuration(a.seconds),
      uploadDate: les.uploadDate,
      inLanguage: 'pt-BR',
      publisher: { '@id': base + '#empresa' },
    })),
  ];
  les.jsonld = JSON.stringify({ '@context': 'https://schema.org', '@graph': graph }, null, 2).replace(/</g, '\\u003c');
  return { ...view, root: SEGMENT_ROOT, les };
}

/** Resumo em texto para buscadores de IA (llms.txt): o que é o Movix e onde está cada assunto. */
function llmsTxt(view) {
  const base = view.site.url;
  const lines = [
    `# ${view.site.name}`,
    '',
    `> ${view.site.description}`,
    '',
    `${view.hero.lead} Desenvolvido pela ${view.site.company}. Contato pelo WhatsApp ${view.contact.phoneDisplay}.`,
    '',
    '## Páginas',
    '',
    `- [Página inicial](${base}): ${view.site.title}`,
    ...(view.segments?.items || []).map((s) => `- [${s.nav}](${absUrl(base, s.slug + '/')}): ${s.description}`),
    ...(view.lessons ? [`- [${view.lessons.nav}](${absUrl(base, view.lessons.slug + '/')}): ${view.lessons.description}`] : []),
    '',
    '## Perguntas frequentes',
    '',
    ...view.faq.items.flatMap((f) => [`### ${f.q}`, '', f.a, '']),
  ];
  return lines.join('\n');
}

function sitemapXml(view, today, pages) {
  const url = (loc, priority, images) => `  <url>
    <loc>${escapeHtml(loc)}</loc>
    <lastmod>${today}</lastmod>
    <changefreq>monthly</changefreq>
    <priority>${priority}</priority>
${images.map((img) => `    <image:image><image:loc>${escapeHtml(absUrl(view.site.url, img))}</image:loc></image:image>`).join('\n')}
  </url>`;
  return `<?xml version="1.0" encoding="UTF-8"?>
<urlset xmlns="http://www.sitemaps.org/schemas/sitemap/0.9" xmlns:image="http://www.google.com/schemas/sitemap-image/1.1">
${[url(view.site.url, '1.0', view.tour.steps.map((s) => s.image)), ...pages.map((p) => url(p.url, '0.8', p.image ? [p.image] : []))].join('\n')}
</urlset>
`;
}

/** Gera os arquivos do site. `today` no formato AAAA-MM-DD (data da publicação, para o sitemap).
 *  `segmentTemplate` (template/segmento.html) gera as páginas de busca; sem ele, só a página inicial.
 *  `lessonsTemplate` (template/aprenda.html) gera a página das videoaulas, se houver `lessons` no conteúdo. */
export function buildSite(template, data, today, segmentTemplate, lessonsTemplate) {
  const view = buildView(data);
  const html = render(template, view);
  const files = { 'index.html': html };
  const pages = [];
  if (segmentTemplate) {
    for (const segment of view.segments?.items || []) {
      const segView = segmentView(view, segment);
      files[`${segment.slug}/index.html`] = render(segmentTemplate, segView);
      pages.push(segView.seg);
    }
  }
  if (lessonsTemplate && view.lessons) {
    const lesView = lessonsView(view);
    files[`${view.lessons.slug}/index.html`] = render(lessonsTemplate, lesView);
    pages.push({ url: lesView.les.url, image: lesView.les.items[0]?.poster });
  }
  const sitemap = sitemapXml(view, today, pages);
  const robots = `User-agent: *
Allow: /
Disallow: /admin/

Sitemap: ${new URL('sitemap.xml', view.site.url).href}
`;
  return { ...files, 'sitemap.xml': sitemap, 'robots.txt': robots, 'llms.txt': llmsTxt(view) };
}
