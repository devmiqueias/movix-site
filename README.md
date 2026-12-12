# Site Oficial do Movix PDV

Site institucional, demonstração interativa e central de videoaulas do **Movix 2.18**, sistema PDV de frente de caixa 100% offline para mercadinho, distribuidora de bebidas, lanchonete, depósito, adega e conveniência — desenvolvido pela **Brantec**.

Publicado via GitHub Pages em [https://devmiqueias.github.io/movix-site/](https://devmiqueias.github.io/movix-site/).

> As imagens exibidas são telas reais do Movix 2.18.0 capturadas numa loja de demonstração com dados fictícios.

---

## Arquitetura & Stack

O site combina uma Home interativa ultraleve em **React 19 + TypeScript + Vite** (CSS semântico puro, sem frameworks pesados de UI) com um gerador estático compatível com o painel **`/admin`** e com o **GitHub Pages**:

- **Experiência Cinema `360°` + 3D Imersiva (sem `Three.js`):** motor esférico `360°` em WebGL puro (~4 KB) com 4 panoramas equiretangulares `360°` gerados no Nano Banana (`img/pano-*-360.webp`), voo `fly-through` entre ambientes, Modo Tela Cheia `360°`, hotspots espaciais clicáveis + terminal PDV físico 3D (`src/components/3d/PdvTerminal3D.tsx`) com feixe do leitor e impressora térmica com cupom serrilhado animado.
- **Identidade visual ("Sinalização Editorial"):** tokens próprios claro/escuro (`src/styles/tokens.css`, `src/styles/site.css`, `src/styles/immersive3d.css` e `css/segmento.css`), fonte `Overpass` hospedada localmente em `fonts/`, amarelo-sinal `#FFD200`, tinta `#111111` e ícones `lucide-react`.
- **Home enxuta em 7 seções:**
  1. Hero aberto com vitrine de 3 telas reais do Movix 2.18 (`Caixa`, `Cadastro rápido`, `Lucro DRE`) e faixa de provas.
  2. Caixa interativo (`#caixa-demo`) com atacado automático, balança por kg e simulação do cadastro rápido da versão 2.18.
  3. Percurso guiado pelas 8 telas do sistema (`#percurso`) com ampliação em Lightbox.
  4. Perfis por tipo de comércio (`#para-quem`), incluindo **Lanchonete e açaiteria**.
  5. Segurança do banco de dados + destaque das 10 videoaulas HD (`#seguranca`).
  6. Planos (`#planos`) e pedido de orçamento direto para WhatsApp (`#orcamento`).
  7. FAQ em 2 colunas (`#perguntas`), CTA final e rodapé em 3 colunas.
- **Páginas estáticas unificadas (SEO + Videoaulas):** `aprenda-a-usar/` (10 videoaulas HD com `preload="none"` e schema `VideoObject`) e 8 páginas de segmento (`sistema-para-mercadinho/`, `sistema-para-distribuidora-de-bebidas/`, `sistema-para-deposito-de-bebidas/`, `pdv-para-conveniencia/`, `sistema-de-caixa-sem-internet/`, `caderneta-de-fiado-digital/`, `programa-de-fechamento-de-caixa/`, `sistema-para-lanchonete/`), todas com tema claro/escuro sincronizado com a Home.
- **Ponte CMS `/admin`:** `admin/render.js` gera `index.html`, as páginas estáticas, `sitemap.xml`, `robots.txt` e `llms.txt` direto de `content/site.json`.

---

## Estrutura de pastas

| Caminho | Função |
|---|---|
| `src/App.tsx` e `src/main.tsx` | Entrada React 19, tema claro/escuro, barra de progresso e `Lightbox`. |
| `src/components/` | Componentes da Home (`HeaderNav`, `HeroSection`, `InteractivePosSandbox`, `InteractiveTour`, `AudienceCustomizer`, `SecurityAndVideos`, `PlansAndFaq`, `QuoteRequest`, `MovixLogo`) + primitivos em `src/components/ui/` (`Drawer`, `Lightbox`, `Toast`). |
| `src/styles/` | `tokens.css` (paleta claro/escuro e reset) e `site.css` (estilos da Home, zero `!important`). |
| `src/types/` e `src/utils/` | Schema de `content/site.json`, formatação BRL, WhatsApp e validação do formulário de orçamento (`quote.ts`). |
| `content/site.json` | Todo o conteúdo editável do site (também editável pelo painel `/admin`). |
| `template/` | Moldes HTML (`index.html`, `segmento.html`, `aprenda.html`) usados por `build.mjs` e `/admin`. |
| `css/segmento.css` | CSS unificado (claro/escuro) das páginas de segmento e de videoaulas. |
| `assets/` | Bundle de produção gerado pelo Vite (`movix-app.js`, `movix-app.css`). |
| `admin/` | Painel web sem servidor (`/admin`) + `render.js` compartilhado com `build.mjs`. |
| `img/`, `videos/`, `fonts/` | Capturas reais do Movix 2.18 (WebP 1440px e 720px), 10 videoaulas HD e fonte `Overpass` local. |
| `tests/` | Testes automatizados (`quote.test.ts`, `segmentos.test.ts`, `aulas.test.ts`, `links.test.ts`). |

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
