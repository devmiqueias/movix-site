# Movix Site 3D Imersivo — Plano de Implementação

> **For agentic workers:** REQUIRED SUB-SKILL: Use superpowers:subagent-driven-development (recommended) or superpowers:executing-plans to implement this plan task-by-task. Steps use checkbox (`- [ ]`) syntax for tracking.

**Goal:** Evoluir o site oficial do Movix 2.18 ([movix-site](file:///D:/Projetos/.dev/MOVIX_v1/movix-site)) para uma experiência 3D fotorrealista conduzida pela rolagem (scrollytelling), com 6 imagens geradas via Nano Banana, câmera de profundidade em GPU e um terminal PDV físico 3D realista rodando as telas reais e o simulador clicável do Movix 2.18.

**Architecture:** Um hook leve `useScrollCamera` escreve variáveis CSS (`--cam-p`, `--cam-x`, `--cam-y`) via `IntersectionObserver` + `rAF` (desativado fora da tela e em `prefers-reduced-motion: reduce`), movendo camadas fotorrealistas (`cena-*.webp`) e o componente reutilizável `PdvTerminal3D` (moldura de hardware, pedestal, reflexo de vidro, feixe de leitor de código de barras e saída animada de cupom térmico). As telas exibidas dentro do PDV continuam 100% reais (WebPs do Movix 2.18 ou o DOM vivo do simulador de caixa), preservando `/admin`, `content/site.json`, SEO e todas as 9 subpáginas estáticas.

**Tech Stack:** React 19, TypeScript, Vite 8, CSS 3D/GPU custom properties (zero WebGL/Three.js), `lucide-react`, Nano Banana (`image-generator`), Python/Pillow (conversão WebP), Node test runner (`node --test`), Playwright (`msedge`).

**Spec:** `D:\Projetos\.dev\MOVIX_v1\movix-site\docs\superpowers\specs\2026-12-12-movix-site-3d-immersive-design.md`

## Global Constraints

- Sem WebGL/Three.js e sem `@astryxdesign/*`; bundle total (`movix-app.js` + `movix-QuoteRequest.js` + `movix-app.css`) deve ficar abaixo de **115 KB gzip**.
- Telas do Movix dentro do `PdvTerminal3D` são sempre reais (WebP `1440×900` capturado do Movix 2.18 ou DOM interativo do simulador) — nunca texto de interface gerado por IA.
- Cenas `16:9` (`cena-*.webp`) em `1600×900` (≤ 150 KB) + `-720.webp` em `720×405` (≤ 65 KB); retrato `4:5` (`pessoa-lanchonete.webp`) em `896×1120` (≤ 110 KB) + `-720.webp` em `720×900` (≤ 55 KB).
- Compatibilidade total com `content/site.json`, `admin/render.js`, `build.mjs`, `template/segmento.html`, `css/segmento.css` e todos os 8 IDs de etapas do percurso (`caixa`, `pagamento`, `fiado`, `extrato`, `estoque`, `painel`, `pedidos`, `fechamento`).
- Proibido usar a palavra `"fiado"` em qualquer texto visível e proibido sugerir emissão de NFC-e.
- Zero scroll-jacking (rolagem nativa preservada) e suporte completo a `prefers-reduced-motion: reduce` e telas de toque (`pointer: coarse`).
- No PowerShell Windows, executar comandos npm via `cmd /c npm ...` (ou `node ...` diretamente).

## Review Focus

- **Overflow horizontal em 3D (`390×844` mobile e `1440×900` desktop):** elementos com `rotateY` / `scale` / cupom lateral saindo da caixa podem criar barra de rolagem horizontal se o contêiner pai não tiver `overflow-x: clip`. Pinado no teste Playwright (`scrollWidth === innerWidth`).
- **Acessibilidade e redução de movimento (`prefers-reduced-motion: reduce`):** câmera 3D, reflexo e animações de feixe/cupom devem ficar estáveis quando o usuário reduz movimento. Pinado em `tests/camera3d.test.ts` e CSS media query.
- **Limites numéricos no cálculo de progresso da câmera (`useScrollCamera`):** se uma seção tiver altura `0` ou estiver fora da tela (`rect.top` extremo), `computeScrollProgress` nunca pode retornar `NaN`, `Infinity` ou valores fora de `[0, 1]`. Pinado em `tests/camera3d.test.ts`.
- **Proporção `4:5` da página `sistema-para-lanchonete/`:** `pessoa-lanchonete.webp` deve ter dimensões verticais (`896×1120`, altura > largura) para encaixar em `.topo-foto` sem cortar nem esticar. Pinado em `tests/scenes.test.ts`.
- **Re-disparo consecutivo do feixe do leitor e reset do cupom térmico:** clicar repetidamente em produtos ou "Simular bip" deve reiniciar o feixe sem travar, e clicar "Nova venda" no cupom deve limpar o cupom e devolver o foco ao caixa. Pinado na verificação interativa do Playwright.

---

### Task 1: Branch, 6 Imagens no Nano Banana, Otimização WebP, `site.json` e `tests/scenes.test.ts`

**Files:**
- Create: `img/cena-hero-balcao.webp`, `img/cena-hero-balcao-720.webp`
- Create: `img/cena-balcao-caixa.webp`, `img/cena-balcao-caixa-720.webp`
- Create: `img/cena-estoque-gondola.webp`, `img/cena-estoque-gondola-720.webp`
- Create: `img/cena-escritorio-dono.webp`, `img/cena-escritorio-dono-720.webp`
- Create: `img/cena-lanchonete.webp`, `img/cena-lanchonete-720.webp`
- Create: `img/pessoa-lanchonete.webp`, `img/pessoa-lanchonete-720.webp`
- Modify: `content/site.json` (atualizar imagem da Lanchonete para `img/pessoa-lanchonete.webp` e nota ilustrativa de ambientes no rodapé)
- Test: `tests/scenes.test.ts`

**Interfaces:**
- Produces: 12 arquivos WebP em `img/` prontos para `getWebpSrcSet('img/cena-*.webp')` e `getWebpSrcSet('img/pessoa-lanchonete.webp')`.

- [ ] **Step 1: Criar branch `site-3d-imersivo` a partir da `main`**

Run: `cd D:\Projetos\.dev\MOVIX_v1\movix-site; git checkout -b site-3d-imersivo`
Expected: `Switched to a new branch 'site-3d-imersivo'`

- [ ] **Step 2: Escrever o teste que falha primeiro (`tests/scenes.test.ts`)**

Testar em `tests/scenes.test.ts`:
- Todos os 5 pares `16:9` (`cena-hero-balcao`, `cena-balcao-caixa`, `cena-estoque-gondola`, `cena-escritorio-dono`, `cena-lanchonete`) existem em `img/<nome>.webp` (≤ 155 KB) e `img/<nome>-720.webp` (≤ 70 KB).
- `img/pessoa-lanchonete.webp` (≤ 120 KB) e `img/pessoa-lanchonete-720.webp` (≤ 60 KB) existem e têm cabeçalho WebP válido.
- `content/site.json` usa `img/pessoa-lanchonete.webp` em `audiences.items` (Lanchonete) e em `segments.items` (`sistema-para-lanchonete`), e `buildSite(...)['sistema-para-lanchonete/index.html']` referencia `../img/pessoa-lanchonete.webp`.

- [ ] **Step 3: Rodar o teste para confirmar RED**

Run: `cd D:\Projetos\.dev\MOVIX_v1\movix-site; node --test tests/scenes.test.ts`
Expected: FAIL (arquivos WebP ainda não existem).

- [ ] **Step 4: Gerar as 6 imagens via subagente `image-generator` (Nano Banana)**

Invocar `image-generator` com prompts detalhados (iluminação fotorrealista de comércio brasileiro, sem texto legível nem marcas reais, sem monitor/impressora no primeiro plano nas 5 cenas `16:9`, e retrato `4:5` humano natural para `pessoa-lanchonete`). Inspecionar visualmente todas as 6 saídas com `read_file`; regenerar qualquer uma que apresente texto distorcido ou objetos conflitando com o centro.

- [ ] **Step 5: Converter e redimensionar para WebP responsivo em `img/`**

Usar Python/Pillow para gerar `1600×900` + `720×405` (cenas `16:9`) e `896×1120` + `720×900` (`pessoa-lanchonete`) com qualidade calibrada para respeitar os limites de peso da spec.

- [ ] **Step 6: Atualizar `content/site.json` e validar GREEN**

Trocar a imagem de `Lanchonete e açaiteria` em `audiences.items` e `segments.items` para `img/pessoa-lanchonete.webp` e ajustar `footer.right` para mencionar ambientes e fotos de pessoas ilustrativos.
Run: `cd D:\Projetos\.dev\MOVIX_v1\movix-site; node --test tests/*.test.ts`
Expected: PASS (31/31 ou todos os testes passando).

- [ ] **Step 7: Commit da Task 1**

```powershell
git add img/cena-*.webp img/pessoa-lanchonete*.webp content/site.json tests/scenes.test.ts docs/superpowers/
git commit -m "assets(3d): gera 6 cenas fotorrealistas no Nano Banana e testa assets"
```

---

### Task 2: Motor de Câmera 3D (`useScrollCamera`), Hardware `PdvTerminal3D` e Estilos `immersive3d.css`

**Files:**
- Create: `src/utils/camera3d.ts` (funções puras `clampUnit`, `computeScrollProgress`, `computePointerTilt`, `resolveTourScene`)
- Create: `src/hooks/useScrollCamera.ts`
- Create: `src/components/3d/PdvTerminal3D.tsx`
- Create: `src/styles/immersive3d.css`
- Modify: `src/main.tsx` (importar `./styles/immersive3d.css`)
- Test: `tests/camera3d.test.ts`

**Interfaces:**
- Produces:
  - `computeScrollProgress(rectTop: number, rectHeight: number, viewportHeight: number): number` (retorna sempre `[0, 1]`, seguro contra `0`/`NaN`)
  - `computePointerTilt(clientX: number, clientY: number, rect: { left: number; top: number; width: number; height: number }): { x: number; y: number }` (retorna `[-1, 1]`)
  - `resolveTourScene(stepId: string): { src: string; label: string }` (mapeia os 8 step IDs para `cena-hero-balcao.webp`, `cena-estoque-gondola.webp` ou `cena-escritorio-dono.webp`)
  - `useScrollCamera<T extends HTMLElement>(options?: { enablePointer?: boolean }): RefObject<T | null>` (escreve `--cam-p`, `--cam-x`, `--cam-y` via `IntersectionObserver` + `rAF`, respeitando `prefers-reduced-motion` e `pointer: coarse`)
  - `PdvTerminal3D`: props `{ mode: 'screen' | 'interactive'; title: string; badge?: string; kbd?: string; image?: string; imageAlt?: string; onExpand?: () => void; scanNonce?: number; receipt?: PdvReceiptData | null; onResetReceipt?: () => void; footerSlot?: ReactNode; children?: ReactNode; className?: string }`
  - `PdvReceiptData`: `{ storeName: string; items: Array<{ name: string; qtyLabel: string; subtotal: string }>; total: string; methodLabel: string; note?: string; waUrl: string }`

- [ ] **Step 1: Escrever o teste que falha primeiro (`tests/camera3d.test.ts`)**

Testar:
- `computeScrollProgress` para entrada, meio, saída, altura `0`, `viewportHeight = 0` e valores `NaN` → sempre número finito em `[0, 1]`.
- `computePointerTilt` para centro (`0, 0`), bordas (`-1..1`), e `width/height = 0` → `{ x: 0, y: 0 }`.
- `resolveTourScene` mapeia todos os 8 IDs (`caixa`, `pagamento` → `cena-hero-balcao.webp`; `estoque`, `pedidos` → `cena-estoque-gondola.webp`; `fiado`, `extrato`, `painel`, `fechamento` → `cena-escritorio-dono.webp`).

- [ ] **Step 2: Rodar o teste para confirmar RED**

Run: `cd D:\Projetos\.dev\MOVIX_v1\movix-site; node --test tests/camera3d.test.ts`
Expected: FAIL (`ERR_MODULE_NOT_FOUND`).

- [ ] **Step 3: Implementar `src/utils/camera3d.ts` e validar GREEN**

Implementar as funções puras com clamping estrito.
Run: `cd D:\Projetos\.dev\MOVIX_v1\movix-site; node --test tests/camera3d.test.ts`
Expected: PASS.

- [ ] **Step 4: Implementar `src/hooks/useScrollCamera.ts`, `src/components/3d/PdvTerminal3D.tsx` e `src/styles/immersive3d.css`, e registrar CSS em `src/main.tsx`**

- `PdvTerminal3D` monta o chassi realista (moldura preto-fosco com chanfro metálico, barra superior com LED `100% OFFLINE · MOVIX 2.18`, reflexo especular diagonal em CSS que acompanha `--cam-x`/`--cam-p`, pedestal de alumínio com sombra de contato no balcão, feixe de leitor disparado via `scanNonce` e módulo lateral de impressora térmica que ejeta o cupom quando `receipt` está presente).
- `immersive3d.css` define `--cam-p`, `--cam-x`, `--cam-y`, palcos imersivos escuros (`.mx-scene-section`, `.mx-scene-bg`, `.mx-scene-vignette`), chassi `.mx-pdv3d`, impressora/cupom `.mx-printer-slot` + `.mx-receipt-paper`, `.mx-tilt-card`, `.mx-cinema-3d`, `overflow-x: clip` e fallback limpo para `@media (prefers-reduced-motion: reduce)` e `@media (max-width: 960px)`.

- [ ] **Step 5: Verificar `tsc --noEmit` e testes**

Run: `cd D:\Projetos\.dev\MOVIX_v1\movix-site; node .\node_modules\typescript\bin\tsc --noEmit; node --test tests/*.test.ts`
Expected: 0 erros TS, todos os testes passando.

- [ ] **Step 6: Commit da Task 2**

```powershell
git add src/utils/camera3d.ts src/hooks/useScrollCamera.ts src/components/3d/PdvTerminal3D.tsx src/styles/immersive3d.css src/main.tsx tests/camera3d.test.ts
git commit -m "feat(3d): cria motor de camera de scroll, PdvTerminal3D e estilos imersivos"
```

---

### Task 3: Ato 1 (Hero 3D "Entre no Balcão") e Ato 2 (Caixa Interativo dentro do PDV 3D)

**Files:**
- Modify: `src/components/HeroSection.tsx`
- Modify: `src/components/InteractivePosSandbox.tsx`

**Interfaces:**
- Consumes: `useScrollCamera`, `PdvTerminal3D`, `PdvReceiptData`, `img/cena-hero-balcao.webp`, `img/cena-balcao-caixa.webp`.
- Preserves: IDs `#inicio` e `#caixa-demo`, props de `HeroSection` e `InteractivePosSandbox`, atalho `F9`, atacado automático `6+`, simulação de bip 2.18 e trava de limite no crediário.

- [ ] **Step 1: Refatorar `HeroSection.tsx` para o Ato 1 imersivo**

- Envolver `#inicio` em `.mx-scene-section.mx-hero-3d` ligado ao `useScrollCamera`.
- Camada de fundo com `img/cena-hero-balcao.webp` (`srcSet` + `fetchPriority="high"`, zoom suave `1.0 → 1.09` e paralaxe 3D) + vinheta escura garantindo contraste AAA no H1 à esquerda.
- Coluna direita com `PdvTerminal3D` (`mode="screen"`, inclinação 3D que endireita com o scroll, 3 abas no `footerSlot`: `Caixa (F2)`, `Cadastro rápido`, `Lucro DRE`, e botão `Ampliar` conectado ao `Lightbox`).
- Faixa das 4 provas ancorada sobre a base do balcão em acabamento escuro translúcido de alto contraste.

- [ ] **Step 2: Refatorar `InteractivePosSandbox.tsx` para o Ato 2 dentro do `PdvTerminal3D`**

- Envolver `#caixa-demo` em `.mx-scene-section.mx-pos-3d` ligado ao `useScrollCamera` com fundo `img/cena-balcao-caixa.webp` (`loading="lazy"`).
- Montar todo o simulador interativo **dentro** de `<PdvTerminal3D mode="interactive" scanNonce={scanNonce} receipt={receiptData} onResetReceipt={resetSale} ...>`.
- Incrementar `scanNonce` ao clicar em qualquer produto ou no botão **"Simular bip de código novo (2.18)"**, disparando o feixe luminoso do leitor no monitor 3D.
- Ao concluir a venda (`F9` ou botão), preencher `receiptData` para ejetar o **cupom não fiscal animado** na lateral do PDV 3D (mostrando os itens vendidos, total, forma de pagamento, troco/saldo e botão "Nova venda" + WhatsApp).

- [ ] **Step 3: Verificar `tsc --noEmit`**

Run: `cd D:\Projetos\.dev\MOVIX_v1\movix-site; node .\node_modules\typescript\bin\tsc --noEmit`
Expected: 0 erros.

- [ ] **Step 4: Commit da Task 3**

```powershell
git add src/components/HeroSection.tsx src/components/InteractivePosSandbox.tsx
git commit -m "feat(3d): implementa Ato 1 (Hero no balcao) e Ato 2 (Caixa dentro do PDV 3D)"
```

---

### Task 4: Ato 3 (Percurso 3D Contextual), Ato 4 (`#para-quem` com 5 Cenários e Tilt-Cards) e Ato 5 (Cinema de Videoaulas + Header)

**Files:**
- Modify: `src/components/InteractiveTour.tsx`
- Modify: `src/components/AudienceCustomizer.tsx`
- Modify: `src/components/SecurityAndVideos.tsx`
- Modify: `src/components/HeaderNav.tsx`

**Interfaces:**
- Consumes: `useScrollCamera`, `PdvTerminal3D`, `resolveTourScene`, `img/cena-*.webp`, `img/pessoa-lanchonete.webp`.
- Preserves: todos os 8 IDs do percurso (`caixa`, `pagamento`, `fiado`, `extrato`, `estoque`, `painel`, `pedidos`, `fechamento`), todos os 5 perfis de público e `preload="none"` nas videoaulas.

- [ ] **Step 1: Atualizar `InteractiveTour.tsx` (Ato 3)**

- No lado direito sticky (`.mx-tour-sticky`), renderizar um palco contextual escuro `.mx-tour-stage-3d` contendo as 3 cenas de ambiente (`cena-hero-balcao`, `cena-estoque-gondola`, `cena-escritorio-dono`) em crossfade suave conforme `resolveTourScene(activeStep.id)`, com `PdvTerminal3D` flutuando em perspectiva 3D na frente e barra de progresso na base.

- [ ] **Step 2: Atualizar `AudienceCustomizer.tsx` (Ato 4)**

- Adicionar classe `.mx-tilt-card` nos 5 cartões de comércio (hover com profundidade 3D suave).
- Mapear explicitamente o cenário `16:9` de cada perfil (`sistema-para-mercadinho` → `cena-hero-balcao.webp`; `sistema-para-distribuidora-de-bebidas` e `sistema-para-deposito-de-bebidas` → `cena-estoque-gondola.webp`; `pdv-para-conveniencia` → `cena-balcao-caixa.webp`; `sistema-para-lanchonete` → `cena-lanchonete.webp`) como fundo imersivo do painel de detalhe com `PdvTerminal3D` exibindo a tela recomendada.

- [ ] **Step 3: Atualizar `SecurityAndVideos.tsx` e `HeaderNav.tsx` (Ato 5)**

- Envolver o bloco das 10 videoaulas HD em `.mx-cinema-3d` (moldura de monitor/tela com profundidade e brilho ambiental suave atrás do `<video preload="none">`).
- Dar acabamento sutil translúcido ao `HeaderNav` (`.mx-header`) para conversar bem tanto com os palcos escuros 3D quanto com as seções claras.

- [ ] **Step 4: Verificar `tsc --noEmit`**

Run: `cd D:\Projetos\.dev\MOVIX_v1\movix-site; node .\node_modules\typescript\bin\tsc --noEmit`
Expected: 0 erros.

- [ ] **Step 5: Commit da Task 4**

```powershell
git add src/components/InteractiveTour.tsx src/components/AudienceCustomizer.tsx src/components/SecurityAndVideos.tsx src/components/HeaderNav.tsx
git commit -m "feat(3d): aplica cenarios 3D no Percurso, Para quem e e Cinema de Videoaulas"
```

---

### Task 5: Build Completo, Auditoria de Performance, Inspeção Visual Playwright e Documentação

**Files:**
- Modify: `DESIGN.md`, `README.md`
- Regenerate via build: `assets/`, `index.html`, `sistema-para-*/index.html`, `aprenda-a-usar/index.html`, `sitemap.xml`, `robots.txt`, `llms.txt`

- [ ] **Step 1: Atualizar `DESIGN.md` e `README.md`**

Registrar a arquitetura 3D imersiva (palco fotorrealista em camadas + `useScrollCamera` + `PdvTerminal3D` + 6 cenas Nano Banana) e o orçamento de performance.

- [ ] **Step 2: Rodar typecheck, build de produção e todos os testes**

Run:
```powershell
cd D:\Projetos\.dev\MOVIX_v1\movix-site
cmd /c npm run typecheck
cmd /c npm run build
node --test tests/*.test.ts
```
Expected: 0 erros TS, bundle total < 115 KB gzip, zero arquivos `figtree`, todos os testes passando (incluindo `scenes.test.ts` e `camera3d.test.ts`).

- [ ] **Step 3: Inspeção visual real com Playwright (`msedge`)**

Subir servidor HTTP local e capturar + inspecionar com `read_file`:
1. Desktop `1440×900` claro: Hero 3D, Caixa no PDV 3D (após bip 2.18 + 6x atacado + finalizar venda com cupom animado!), Percurso 3D em etapas de cenários diferentes (`caixa`, `estoque`, `painel`), Para quem é (`Lanchonete e açaiteria`), Cinema de Videoaulas, Planos/Orçamento/FAQ/Rodapé.
2. Desktop `1440×900` escuro: Hero 3D + Planos/Orçamento.
3. Mobile `390×844`: Hero 3D + Caixa no PDV 3D (confirmar `scrollWidth === 390` e toque limpo).
4. Subpágina `sistema-para-lanchonete/` exibindo `pessoa-lanchonete.webp` sem distorção.
Confirmar: `0` console/page errors, `0` imagens quebradas, `0` overflow horizontal, `0` `"fiado"` visível. Corrigir qualquer ajuste fino encontrado e re-verificar.

- [ ] **Step 4: Limpar arquivos temporários de scratch e commitar build final**

```powershell
git add -A
git commit -m "build(3d): gera build final do site 3D imersivo do Movix 2.18"
```
Apresentar relatório antes/depois e perguntar ao usuário sobre merge `--no-ff` na `main` e push para o GitHub Pages.
