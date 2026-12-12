# Site Oficial do Movix PDV

Site institucional, simulador interativo do caixa e central de videoaulas do **Movix 2.18**, sistema PDV de frente de caixa 100% offline para mercadinho, distribuidora de bebidas, lanchonete, depósito, adega e conveniência — desenvolvido pela **Brantec**.

Publicado via GitHub Pages em [https://devmiqueias.github.io/movix-site/](https://devmiqueias.github.io/movix-site/).

> As telas exibidas no terminal de estúdio e no percurso são capturas reais do Movix 2.18.0 numa loja de demonstração com dados fictícios.

---

## Arquitetura & Stack

O site combina uma Home interativa ultraleve em **React 19 + TypeScript + Vite** (CSS semântico puro, ~99 KB gzip total, zero WebGL/Three.js) com um gerador estático compatível com o painel **`/admin`** e com o **GitHub Pages**:

- **Identidade visual ("Editorial Claro Flagship", inspiração Square POS / Stripe):** chão claro aquecido `#FAFAF8`, cartões brancos elevados, bordas hairline, amarelo-sinal `#FFD200` cirúrgico, bloco escuro Obsidian `#0C0C0E` para Segurança e Videoaulas, tema claro/escuro sincronizado e fonte `Overpass` hospedada localmente em `fonts/`.
- **Hardware 3D de estúdio + coreografia de scroll:** renders de estúdio de um terminal PDV real (`img/studio-pdv-*.webp`) com telas reais do Movix 2.18 compostas em perspectiva diretamente sobre o vidro da tela, somados a um motor leve de scroll/inclinação 3D (`src/hooks/useScrollCamera.ts` + `src/utils/camera3d.ts`).
- **Home em 7 seções:**
  1. Hero editorial centralizado com palco 3D de estúdio (4 telas selecionáveis: `Caixa F2`, `Cadastro rápido`, `Lucro DRE`, `Estoque`) e régua de 4 provas.
  2. Simulador interativo fiel à janela do Movix 2.18 (`#caixa-demo`) com atacado automático (6+ un), balança por kg e simulação de bip de código novo (2.18).
  3. Percurso guiado pelas 8 telas do sistema (`#percurso`) com palco flutuante e ampliação em Lightbox.
  4. Bento de perfis por tipo de comércio (`#para-quem`), incluindo **Lanchonete e açaiteria**.
  5. Bloco Obsidian de segurança do banco de dados + destaque das 10 videoaulas HD (`#seguranca`).
  6. Planos (`#planos`) e pedido de orçamento direto para WhatsApp (`#orcamento`).
  7. FAQ hairline (`#perguntas`), CTA final Obsidian e rodapé em 3 colunas.
- **Páginas estáticas unificadas (SEO + Videoaulas):** `aprenda-a-usar/` (10 videoaulas HD com `preload="none"` e schema `VideoObject`) e 8 páginas de segmento (`sistema-para-mercadinho/`, `sistema-para-distribuidora-de-bebidas/`, `sistema-para-deposito-de-bebidas/`, `pdv-para-conveniencia/`, `sistema-de-caixa-sem-internet/`, `caderneta-de-fiado-digital/`, `programa-de-fechamento-de-caixa/`, `sistema-para-lanchonete/`).
- **Ponte CMS `/admin`:** `admin/render.js` gera `index.html`, as páginas estáticas, `sitemap.xml`, `robots.txt` e `llms.txt` direto de `content/site.json`.

---

## Estrutura de pastas

| Caminho | Função |
|---|---|
| `src/App.tsx` e `src/main.tsx` | Entrada React 19, tema claro/escuro, barra de progresso e `Lightbox`. |
| `src/components/` | Componentes da Home (`HeaderNav`, `HeroSection`, `InteractivePosSandbox`, `InteractiveTour`, `AudienceCustomizer`, `SecurityAndVideos`, `PlansAndFaq`, `QuoteRequest`, `MovixLogo`) + primitivos em `src/components/ui/` (`Drawer`, `Lightbox`, `Toast`). |
| `src/styles/` | `tokens.css` (paleta claro/escuro e reset) e `site.css` (estilos da Home, zero `!important`). |
| `src/hooks/` e `src/utils/` | `useScrollCamera`, `camera3d`, `scrollLock`, formatação BRL, WhatsApp e validação de orçamento (`quote.ts`). |
| `content/site.json` | Todo o conteúdo editável do site (também editável pelo painel `/admin`). |
| `template/` | Moldes HTML (`index.html`, `segmento.html`, `aprenda.html`) usados por `build.mjs` e `/admin`. |
| `css/segmento.css` | CSS unificado (claro/escuro) das páginas de segmento e de videoaulas. |
| `assets/` | Bundle de produção gerado pelo Vite (`movix-app.js`, `movix-app.css`). |
| `admin/` | Painel web sem servidor (`/admin`) + `render.js` compartilhado com `build.mjs`. |
| `img/`, `videos/`, `fonts/` | Renders de estúdio (`studio-pdv-*.webp`), capturas reais do Movix 2.18 (`1440px` e `720px`), 10 videoaulas HD e fonte `Overpass` local. |
| `tests/` | Testes automatizados (`quote.test.ts`, `segmentos.test.ts`, `aulas.test.ts`, `links.test.ts`, `scenes.test.ts`, `camera3d.test.ts`). |

---

## Desenvolvimento local

Requer **Node.js >= 22.13** (testado em Node 24) e npm.

```bash
# Instalar dependências
npm install

# Rodar servidor de desenvolvimento com HMR
npm run dev

# Checar tipagem TypeScript
npm run typecheck

# Rodar testes automatizados
npm test

# Build completo de produção (Vite -> assets/ + node build.mjs -> HTMLs, sitemap.xml, robots.txt, llms.txt)
npm run build
```

---

## Editar conteúdo sem programar (`/admin`)

Abra **`/admin`** no site publicado ([https://devmiqueias.github.io/movix-site/admin/](https://devmiqueias.github.io/movix-site/admin/)):

1. Crie um Fine-Grained Personal Access Token no GitHub restrito a este repositório (*Contents: Read and write* e *Pages: Read-only*).
2. Edite textos, WhatsApp, produtos do caixa de demonstração, etapas do percurso, planos, segmentos, videoaulas e SEO.
3. **Publicar** grava `content/site.json` e regenera os HTMLs, `sitemap.xml`, `robots.txt` e `llms.txt` num único commit.
