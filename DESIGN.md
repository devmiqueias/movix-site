# DESIGN.md — Movix PDV Site

## Identidade visual ("Sinalização Editorial", alinhada ao Movix 2.18)

- **Conceito:** placas de sinalização de aeroporto em ritmo editorial limpo: chão branco `#FFFFFF` (ou `#111110` no modo escuro), amarelo-sinal `#FFD200` reservado para CTA principal, seleção ativa e filete no topo das placas escuras (`#111111`), sem sombras difusas, sem vidro e sem degradês.
- **Marca Movix:** placa amarela `#FFD200` com o "M" em tinta `#111111` e o ponto quadrado (`img/movix-icone.svg`, `src/components/MovixLogo.tsx`), acompanhada por `movix / by brantec` na Home, em `aprenda-a-usar/` e nas 8 páginas de segmento.
- **Paleta:**
  - Claro: chão `#FFFFFF`, superfície `#F5F5F2`, tinta `#111111`, texto secundário `#4A4A46`, borda `#E2E2DC`, amarelo-sinal `#FFD200`.
  - Escuro (`html[data-theme="dark"]`, sincronizado em todas as páginas via `localStorage.movix_site_theme`): chão `#111110`, superfície `#1B1B19`, cartão `#181816`, tinta `#F6F6F2`, amarelo-sinal `#FFD200`.
  - Sucesso: `#0F7A45` (claro) / `#4ADE80` (escuro).
- **Cantos:** retos e consistentes (`3px` em controles/badges e `4px` em cartões e placas).
- **Tipografia:** `Overpass` variável hospedada localmente em `fonts/` (licença OFL), `tabular-nums` em preços/números e `text-wrap: balance` em títulos. Nenhuma fonte externa nem fallback `Figtree`.
- **Capturas reais:** telas reais do **Movix 2.18.0** em `1440×900` e `720×450` (WebP) mais `img/movix-og.jpg` (`1200×630`), incluindo o cadastro rápido no caixa (`img/movix-cadastro-rapido.webp`).
- **Fotos ilustrativas:** comerciantes no balcão (`img/pessoa-*.webp`) usadas nos perfis de público e no bloco de orçamento. Nunca apresentadas como depoimento real.

## Experiência 3D Imersiva (Scrollytelling de Balcão Real)

- **Motor Cinema `360°` em WebGL Puro (`src/utils/sphere360.ts` + `src/components/360/CinemaPanorama360.tsx` + `CinemaShowroom360.tsx`):** shader raycast equiretangular (~4 KB, sem `Three.js`), 4 panoramas `360°` gerados no Nano Banana (`img/pano-*-360.webp` `2048×1024` + `-1280.webp` com costura cossenoidal `0°/360°`), deriva cinematográfica, arraste livre `360°` com inércia física, voo `fly-through` com crossfade duplo entre ambientes, hotspots 3D projetados e Modo Tela Cheia `360°` (sem setas no chão).
- **Motor leve sem WebGL (`src/hooks/useScrollCamera.ts` + `src/utils/camera3d.ts`):** escreve `--cam-p`, `--cam-x` e `--cam-y` via `IntersectionObserver` + `requestAnimationFrame` apenas quando a seção está visível, respeitando `prefers-reduced-motion: reduce` e `pointer: coarse`.
- **Hardware físico realista (`src/components/3d/PdvTerminal3D.tsx` + `src/styles/immersive3d.css`):** monitor PDV em perspectiva 3D com LED `100% OFFLINE · MOVIX 2.18`, reflexo especular reativo, pedestal de alumínio com sombra de contato, feixe luminoso do leitor de código de barras e impressora térmica lateral com cupom não fiscal animado.
- **6 imagens fotorrealistas geradas com Nano Banana (`img/cena-*.webp` 16:9 + `img/pessoa-lanchonete.webp` 4:5):** cenários de balcão de mercadinho, conveniência, estoque/distribuidora, escritório do dono e lanchonete/açaiteria, sem texto aleatório e com variantes `-720.webp`.
- **Telas reais dentro do monitor 3D:** o visor do PDV exibe sempre as capturas reais `1440×900` do Movix 2.18 ou o DOM clicável do simulador de caixa — nunca texto gerado por IA.

## Arquitetura de UI e CSS (leve, sem framework de design externo)

- **Stack da Home:** React 19 + TypeScript + Vite + `lucide-react`, sem `@astryxdesign/*` nem `@stylexjs/stylex`.
- **Tokens e estilos:** `src/styles/tokens.css` (tokens claro/escuro e reset) + `src/styles/site.css` (zero `!important`).
- **Primitivos acessíveis próprios (`src/components/ui/`):** `Drawer.tsx` (Escape + backdrop), `Lightbox.tsx` (zoom 1:1, setas de teclado, Escape) e `Toast.tsx` (`role="status"` / `aria-live="polite"`).
- **7 seções na Home:**
  1. Hero aberto com vitrine em 3 abas (`Caixa F2`, `Cadastro rápido`, `Lucro DRE`) + faixa de 4 provas.
  2. Caixa interativo (`#caixa-demo`) com atacado automático (6+ un), balança por kg e simulação de bip de código novo (2.18).
  3. Percurso tela a tela (`#percurso`) preservando os 8 IDs (`caixa`, `pagamento`, `fiado`, `extrato`, `estoque`, `painel`, `pedidos`, `fechamento`).
  4. Para quem é (`#para-quem`) com 5 perfis (incluindo **Lanchonete e açaiteria**).
  5. Segurança + vitrine das 10 videoaulas HD (`#seguranca`).
  6. Planos (`#planos`) + Pedido de orçamento (`#orcamento`).
  7. Perguntas frequentes em 2 colunas (`#perguntas`) + CTA final + Rodapé de 3 colunas.
- **Unificação das subpáginas (`css/segmento.css`):** `aprenda-a-usar/` e todas as 8 páginas de segmento compartilham cabeçalho claro/escuro, marca `movix by brantec`, botão de tema, placas escuras com filete amarelo e rodapé alinhado à Home.
