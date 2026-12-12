# DESIGN.md — Movix PDV Site

## Identidade visual ("Editorial Claro Flagship", inspiração Square POS / Stripe)

- **Conceito:** clareza arquitetural com chão claro aquecido (`#FAFAF8`), cartões brancos elevados com bordas hairline (`1px`), tipografia monumental de alto contraste, respiro generoso e o amarelo-sinal `#FFD200` reservado de forma cirúrgica para destaque editorial, seleção ativa e CTA principal. Um único bloco escuro intencional (`#0C0C0E`, Obsidian Studio) abriga Segurança e Videoaulas em HD.
- **Marca Movix:** placa amarela `#FFD200` com o "M" em tinta `#111111` e o ponto quadrado (`img/movix-icone.svg`, `src/components/MovixLogo.tsx`), acompanhada por `movix / by brantec` na Home, em `aprenda-a-usar/` e nas 8 páginas de segmento.
- **Paleta:**
  - Claro: chão `#FAFAF8`, pedra suave `#F2F1ED`, cartão `#FFFFFF`, tinta `#0D0D0F`, texto secundário `#52525A`, bordas hairline `rgba(13, 13, 15, 0.09)`, amarelo-sinal `#FFD200`.
  - Escuro (`html[data-theme="dark"]`, sincronizado em todas as páginas via `localStorage.movix_site_theme`): chão `#0C0C0E`, superfície `#151518`, cartão `#1A1A1F`, tinta `#F6F6F7`, amarelo-sinal `#FFD200`.
  - Sucesso: `#0E8A50` (claro) / `#4ADE80` (escuro).
- **Geometria:** raios contemporâneos consistentes (`10px`–`32px` em superfícies e `999px` em pílulas/CTAs) com sombras difusas de estúdio.
- **Tipografia:** `Overpass` variável hospedada localmente em `fonts/` (licença OFL), `tabular-nums` em preços/números e `text-wrap: balance` em títulos. Nenhuma fonte externa.
- **Renders de estúdio 3D + telas reais do Movix 2.18:**
  - Hardware PDV real de estúdio (`img/studio-pdv-caixa.webp`, `img/studio-pdv-rapido.webp`, `img/studio-pdv-dre.webp`, `img/studio-pdv-estoque.webp` + variantes `-720.webp`) gerado com Nano Banana em balcão arquitetural iluminado, com telas reais do **Movix 2.18.0** compostas em perspectiva supersampleada 2× diretamente sobre o vidro da tela.
  - Capturas diretas `1440×900` e `720×450` (WebP) abertas em Lightbox com zoom 1:1.
- **Fotos ilustrativas:** comerciantes no balcão (`img/pessoa-*.webp`) usadas nos cards Bento full-bleed de perfis e no bloco de orçamento. Nunca apresentadas como depoimento real.

## Coreografia 3D Leve e Interação Real

- **Motor de scroll 3D sem WebGL (`src/hooks/useScrollCamera.ts` + `src/utils/camera3d.ts`):** escreve `--cam-p`, `--cam-x` e `--cam-y` via `IntersectionObserver` + `requestAnimationFrame` apenas quando a seção está visível, respeitando `prefers-reduced-motion: reduce` e `pointer: coarse`.
- **Palco Hero 16:9 (`mx-studio-stage`):** abre em perspectiva 3D suave ao rolar a página e traz uma barra flutuante translúcida que alterna `Caixa (F2)`, `Cadastro rápido`, `Lucro DRE` e `Estoque` direto no visor físico do terminal PDV.
- **Simulador real do Movix 2.18 (`#caixa-demo`):** estilizado fielmente como a janela desktop do Movix 2.18 (barra lateral escura `F1/F2/F3/F10/F6`, barra superior do leitor com simulação de bip de código novo, atacado automático 6+, itens de balança por kg, carrinho ao vivo e comprovante de venda).

## Arquitetura de UI e CSS (leve, sem framework externo)

- **Stack da Home:** React 19 + TypeScript + Vite + `lucide-react`, sem `Three.js` e sem bibliotecas pesadas de UI.
- **Tokens e estilos:** `src/styles/tokens.css` (tokens claro/escuro e reset) + `src/styles/site.css` (zero `!important`).
- **Primitivos acessíveis próprios (`src/components/ui/`):** `Drawer.tsx`, `Lightbox.tsx` (zoom 1:1, setas, Escape) e `Toast.tsx` (`role="status"` / `aria-live="polite"`), com trava de scroll por contagem de referência (`src/utils/scrollLock.ts`).
- **7 seções na Home:**
  1. Hero editorial centralizado + palco 3D de estúdio em 4 telas + régua silenciosa de 4 provas.
  2. Caixa interativo (`#caixa-demo`) com visual fiel do app Movix 2.18.
  3. Percurso editorial tela a tela (`#percurso`) preservando os 8 IDs (`caixa`, `pagamento`, `fiado`, `extrato`, `estoque`, `painel`, `pedidos`, `fechamento`).
  4. Bento de comércios (`#para-quem`) com 5 perfis full-bleed e painel de detalhe expansível.
  5. Bloco Obsidian (`#seguranca`) reunindo 6 pilares de segurança + vitrine das 10 videoaulas HD (`preload="none"`).
  6. Planos (`#planos`) + Pedido de orçamento (`#orcamento`).
  7. FAQ hairline (`#perguntas`) + CTA final Obsidian + Rodapé editorial em 3 colunas.
- **Subpáginas estáticas (`css/segmento.css`):** `aprenda-a-usar/` e as 8 páginas de segmento mantêm tema claro/escuro sincronizado e compatibilidade integral com `/admin` e `content/site.json`.
