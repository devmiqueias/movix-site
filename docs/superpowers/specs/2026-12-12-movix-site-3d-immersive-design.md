# Design Doc — Movix Site 3D Imersivo (Scrollytelling de Balcão Real)

**Data:** 2026-12-12
**Repositório:** `D:\Projetos\.dev\MOVIX_v1\movix-site`
**Branch planejada:** `site-3d-imersivo` (a partir da `main` `95d49e8`)
**Status:** Aguardando aprovação do autor após revisão independente

---

## 1. Intenção e Porquê

O site oficial atual do Movix 2.18 já é rápido, limpo e organizado, mas ainda apresenta o sistema como **prints planos dentro de molduras**. A proposta desta evolução é transformar a navegação em uma **experiência 3D imersiva conduzida pela rolagem (scrollytelling)**, em que o dono de comércio **se sente dentro da cena em cada etapa** — vendo o Movix 2.18 rodando de verdade em um computador/PDV real sobre o balcão, com leitor de código de barras, impressora de cupom, balança e ambiente de loja brasileira real ao fundo.

**Público-alvo:** donos de mercadinho, distribuidora de bebidas, depósito/adega, conveniência e lanchonete/açaiteria no Brasil — muitos acessando pelo link no WhatsApp pelo celular (4G) ou no computador da loja.

---

## 2. Objetivos, Não-Objetivos e Anti-Objetivos

### Objetivos
1. **Sensação real de estar no balcão em cada etapa do scroll:** a rolagem move uma câmera em profundidade 3D (zoom, perspectiva, paralaxe em camadas e troca de cenários contextuais: balcão de caixa → gôndola/estoque → mesa do dono → tipos de comércio).
2. **Movix 2.18 rodando dentro de um PDV físico real:** o monitor do PDV exibe **telas 100% reais e nítidas do Movix 2.18** (e o simulador interativo de caixa clicável) encaixadas em perspectiva 3D com reflexo de vidro dinâmico, feixe do leitor de código de barras e cupom térmico saindo da impressora ao finalizar venda.
3. **Cenas fotorrealistas geradas com Nano Banana (`image-generator`):** 5 cenas amplas de ambiente (`1600×900`, `16:9`) + 1 retrato vertical exclusivo para Lanchonete e açaiteria (`pessoa-lanchonete.webp`, `896×1120`, `4:5`), todos convertidos em WebP responsivo (`-720.webp` incluso).
4. **Performance e compatibilidade preservadas:** 60fps via transformações de GPU (`transform`/`opacity`), zero biblioteca WebGL pesada, compatibilidade total com `content/site.json`, `/admin`, `build.mjs`, SEO e os 28 testes existentes.

### Não-Objetivos
- Modelagem 3D em WebGL/Three.js com câmera orbital 360° livre por trás do balcão.
- Sons/áudio automático (nunca disparar áudio sem ação explícita do visitante).
- Reescrever o painel `/admin` ou quebrar URLs/âncoras existentes (`#inicio`, `#caixa-demo`, `#percurso`, `#para-quem`, `#seguranca`, `#planos`, `#orcamento`, `#perguntas`, 8 IDs de etapas do percurso).

### Anti-Objetivos (o que seria fracasso mesmo funcionando tecnicamente)
- **Texto distorcido por IA na tela do monitor:** a tela do Movix **nunca** deve ser texto gerado por IA — o Nano Banana gera o cenário/ambiente/balcão/equipamentos e a tela real do Movix 2.18 (imagem WebP real ou DOM interativo do simulador) é encaixada perfeitamente no visor do PDV 3D.
- **Scroll sequestrado ou travado (scroll-jacking):** o usuário nunca pode sentir a página "presa" ou lenta; a rolagem nativa do navegador sempre manda.
- **Sacrificar conversão/legibilidade por efeito:** planos, formulário de orçamento e FAQ continuam limpos, legíveis e com alto contraste (claro e escuro).
- **Travar celular intermediário no 4G:** toda cena abaixo da dobra usa `loading="lazy"` + `srcSet` (`-720.webp`), e `prefers-reduced-motion: reduce` desativa inclinações/movimentos 3D mantendo todas as cenas estáticas e nítidas.
- **Usar a palavra "fiado" em texto visível** ou sugerir emissão de NFC-e.

---

## 3. Abordagens Consideradas

1. **Opção 1 — Palco 3D Fotorrealista em Camadas + Câmera de Scroll (Nano Banana + Monitor Vivo)** *(ESCOLHIDA)*
   - Cenas fotorrealistas geradas no Nano Banana em múltiplas camadas de profundidade + monitor PDV 3D realista em CSS 3D/GPU contendo as telas reais e o simulador vivo do Movix 2.18 + microinterações físicas (feixe do leitor, cupom térmico animado, reflexo de vidro que acompanha o ponteiro e o scroll).
   - **Por que venceu:** entrega o máximo de realismo visual ("parecer uma loja de verdade"), tela 100% nítida/interativa, 60fps até em celulares simples e zero inchaço no bundle JS (~95 KB gzip).
2. **Opção 2 — Cena 3D WebGL Completa (`Three.js`)** *(descartada)*
   - Equipamentos montados por geometria em código parecem mais sintéticos que foto real, adicionam >200 KB gzip de WebGL e pesam em celulares baratos.
3. **Opção 3 — Híbrida (`Three.js` no Hero + Nano Banana nas etapas)** *(descartada)*
   - Maior complexidade técnica e peso inicial para um ganho visual menor que o fotorrealismo uniforme da Opção 1.

---

## 4. Arquitetura da Experiência 3D Imersiva

### 4.1. Banco de Cenas Fotorrealistas (Nano Banana)

Serão geradas **6 imagens** via `image-generator` (Nano Banana), auditadas visualmente uma a uma, e convertidas para WebP otimizado em `img/` (cenas `16:9` em `1600×900` ≤ 150 KB + `-720.webp` ≤ 65 KB; retrato `4:5` em `896×1120` ≤ 110 KB + `-720.webp` ≤ 55 KB).

> **Decisão de enquadramento (evitar conflito de geometria em telas diferentes):** As cenas `16:9` de fundo (`cena-*.webp`) são compostas como **ambientes amplos atmosféricos de balcão/loja sem monitor nem impressora em primeiro plano fixo** — deixando uma superfície de balcão contínua e limpa na parte inferior e fundo de loja em profundidade de campo. Assim, o componente `PdvTerminal3D` (com seu próprio pedestal, sombra de contato, feixe de leitor e saída de cupom térmico) nunca sobrepõe nem colide com equipamentos "desenhados no fundo" em `1440×900`, `1920×1080` ou `390×844`.

| Arquivo em `img/` | Proporção | Cena e enquadramento | Onde entra |
|---|---|---|---|
| `cena-hero-balcao.webp` | `16:9` (`1600×900`) | Ambiente amplo de mercadinho/comércio brasileiro moderno visto do balcão: superfície limpa de balcão escuro/madeira no terço inferior, iluminação mais fechada à esquerda (para contraste máximo do H1) e luz quente à direita, gôndolas e geladeiras desfocadas ao fundo com detalhe sutil amarelo-sinal. Sem monitor/impressora no fundo e sem texto legível. | **Ato 1 (Hero 3D)**, **Ato 3 (`caixa`, `pagamento`)** e **Ato 4 (Mercadinho)** |
| `cena-balcao-caixa.webp` | `16:9` (`1600×900`) | Ambiente de loja de conveniência/caixa iluminado à noite, visto de trás do balcão: superfície limpa de atendimento, luzes quentes de refrigeradores e prateleiras desfocadas em profundidade de campo. Sem equipamentos competindo no centro. | **Ato 2 (Caixa Interativo 3D `#caixa-demo`)** e **Ato 4 (Conveniência)** |
| `cena-estoque-gondola.webp` | `16:9` (`1600×900`) | Corredor organizado de distribuidora/depósito e estoque de bebidas (engradados, prateleiras abastecidas, freezer ao fundo, etiquetas amarelas sem texto legível, profundidade de corredor quente). | **Ato 3 (`estoque`, `pedidos`)** e **Ato 4 (Distribuidora e Depósito/Adega)** |
| `cena-escritorio-dono.webp` | `16:9` (`1600×900`) | Mesa de escritório nos fundos da loja ao fim do expediente, luz aconchegante, caderno fechado de lado, ambiente limpo e focado para conferência de lucro e fechamento. | **Ato 3 (`painel`, `fechamento`, `fiado`, `extrato`)** |
| `cena-lanchonete.webp` | `16:9` (`1600×900`) | Balcão amplo de lanchonete e açaiteria brasileira (inox escuro/madeira, chapa/passa-pratos desfocado ao fundo, luz quente convidativa, toque sutil amarelo-sinal, sem texto nem monitor no fundo). | **Ato 4 (Lanchonete e açaiteria — cenário do PDV 3D)** |
| `pessoa-lanchonete.webp` | `4:5` (`896×1120`) | Retrato vertical ilustrativo de comerciante brasileiro(a) atrás do balcão de lanchonete/açaiteria (luz natural, avental ou detalhe amarelo-sinal, mesmo estilo e proporção `4:5` dos outros 4 `pessoa-*.webp`). | **Ato 4 (cartão de Lanchonete)** e hero `4:5` de **`sistema-para-lanchonete/index.html`** (sem alterar `template/segmento.html` nem `css/segmento.css`) |

> **Nota legal/editorial:** manter no rodapé a transparência de que as imagens de ambiente e pessoas são ilustrativas e as telas exibidas dentro dos monitores são telas reais do Movix 2.18.

---

### 4.2. Motor de Câmera 3D e Hardware PDV (`src/components/3d/` e `src/hooks/`)

1. **`useScrollCamera(ref)` (`src/hooks/useScrollCamera.ts`):**
   - Calcula o progresso contínuo `0..1` da seção na viewport via `IntersectionObserver` (só roda `scroll` + `rAF` quando a seção está visível!).
   - Escreve apenas CSS Custom Properties no elemento raiz da seção (`--cam-p`: `0..1` progresso da rolagem; `--cam-x`, `--cam-y`: `-1..1` posição suave do cursor em desktop com amortecimento linear).
   - Em dispositivos `pointer: coarse` (celular/tablet), desliga inclinação por mouse e mantém a câmera de profundidade 3D suave conduzida pelo scroll.
   - Em `prefers-reduced-motion: reduce`, congela `--cam-p: 0.5`, `--cam-x: 0`, `--cam-y: 0`.

2. **`PdvTerminal3D` (`src/components/3d/PdvTerminal3D.tsx`):**
   - Componente reutilizável que representa um **terminal PDV físico 3D realista** (moldura preto fosco com chanfro metálico, webcam/sensor discreto no topo, barra de status física com LED verde `100% OFFLINE · MOVIX 2.18`, base/pedestal inclinado em alumínio escuro com sombra de contato no balcão).
   - **Vidro e reflexo 3D:** camada `::after` sutil de reflexo especular diagonal que desliza conforme `--cam-x` / `--cam-p` sem prejudicar a leitura da tela.
   - **Modos suportados:**
     - `screen` (Hero e Percurso): renderiza a captura real `1440×900` WebP do Movix 2.18 com transição suave (crossfade + micro-tilt) e botão discreto de tela cheia (Lightbox).
     - `interactive` (Caixa Demo): renderiza o simulador interativo **vivo** diretamente dentro do vidro do monitor 3D!
   - **Acessórios físicos animados acoplados ao PDV (opcionais por prop):**
     - `scanPulse`: dispara um **feixe luminoso de leitor de código de barras** atravessando a borda do monitor quando o usuário simula o bip (2.18) ou clica num produto.
     - `receiptData`: quando o usuário finaliza a venda (`F9`), uma **impressora térmica lateral em 3D** ejeta uma tira de **cupom não fiscal animado** (deslizando de baixo para cima) com nome da loja demo, itens, total, forma de pagamento e troco.

---

### 4.3. Os 5 Atos da Home (Coreografia de Rolagem)

1. **Ato 1 — Hero "Entre no Balcão" (`#inicio`)**
   - Palco escuro cinematográfico (`#0E0E0D`) em largura total com `cena-hero-balcao.webp` em camada de fundo (profundidade Z + zoom lento de `1.0 → 1.09` na rolagem e paralaxe sutil do mouse).
   - Grid editorial em primeiro plano:
     - Esquerda: badge `Movix 2.18 · PDV 100% offline para Windows`, H1 de alto contraste (`O caixa da sua [loja] não para nem quando a internet cai.`), subtítulo, CTAs (`Agendar demonstração` + `Entrar no caixa 3D`) e 3 fatos diretos.
     - Direita: **`PdvTerminal3D`** em perspectiva (`rotateY(-7deg) rotateX(3deg)` que endireita suavemente para `0deg` conforme você rola!), mostrando o Movix 2.18 ao vivo em 3 abas (`Caixa F2`, `Cadastro rápido`, `Lucro DRE`) + botão `Ampliar`.
   - Base do Hero: faixa translúcida fosca ancorada sobre o balcão com as **4 provas** (`100% offline`, `3.600+ produtos`, `F1 a F10`, `Backup diário`).
   - *Decisão do designer:* o Hero mantém a altura confortável (~1 tela inteira no desktop, sem bloquear o scroll com "trava" longa), garantindo que o CTA e o PDV 3D já apareçam completos acima da dobra!

2. **Ato 2 — Opere o PDV 3D no Balcão (`#caixa-demo`)**
   - Cenário de fundo `cena-balcao-caixa.webp` com vinheta escura elegante e paralaxe vertical suave.
   - No centro, o **`PdvTerminal3D` em modo `interactive`**, apoiado visualmente sobre o balcão: o visitante opera a tela do Movix 2.18 dentro do computador físico.
   - Todas as funções da 2.18 continuam funcionando e ganham resposta física:
     - Clicar em **"Simular bip de código novo (2.18)"** dispara o **feixe do leitor** no PDV, mostra a detecção na base de 3.600+ produtos e adiciona o item.
     - Adicionar 6+ cervejas dispara o **preço de atacado automático**.
     - Finalizar com **F9** (ou botão) faz sair o **cupom não fiscal animado** na lateral direita do PDV (com botão "Nova venda" e CTA WhatsApp).

3. **Ato 3 — Percurso Cinematográfico pelas 8 Telas (`#percurso`)**
   - Mantém os **8 passos e todos os 8 IDs** (`caixa`, `pagamento`, `fiado`, `extrato`, `estoque`, `painel`, `pedidos`, `fechamento`) exigidos pelos testes e links internos.
   - No lado direito (sticky no desktop, topo no mobile), o **`PdvTerminal3D` flutua sobre um fundo contextual dinâmico** que muda suavemente em crossfade conforme a etapa ativa:
     - `caixa`, `pagamento` → `cena-hero-balcao.webp` (balcão do caixa)
     - `estoque`, `pedidos` → `cena-estoque-gondola.webp` (estoque/prateleiras)
     - `fiado`, `extrato`, `painel`, `fechamento` → `cena-escritorio-dono.webp` (gestão e lucro)
   - Cada troca de etapa faz uma micro-rotação 3D (`rotateY`) e varredura de brilho no vidro do monitor, mantendo o ritmo ágil e sem enjoo visual.

4. **Ato 4 — Entre na Sua Loja (`#para-quem`)**
   - Os 5 cartões de comércio ganham **efeito 3D tilt-card** no hover (profundidade entre foto retrato `pessoa-*.webp` e selo do segmento), e a **Lanchonete e açaiteria** recebe seu próprio retrato vertical `pessoa-lanchonete.webp` (`4:5`, também propagado para `content/site.json` → `sistema-para-lanchonete/index.html`, mantendo `template/segmento.html` e `css/segmento.css` 100% intactos).
   - O painel de detalhe abaixo mostra o **`PdvTerminal3D`** ambientado no cenário `16:9` daquele comércio (mapeamento explícito: Mercadinho → `cena-hero-balcao.webp`; Distribuidora e Depósito/Adega → `cena-estoque-gondola.webp`; Conveniência → `cena-balcao-caixa.webp`; Lanchonete e açaiteria → `cena-lanchonete.webp`), com atalhos (`F2`, `F3`, `F6`...) e a tela recomendada do Movix 2.18.

5. **Ato 5 — Segurança, Cinema de Videoaulas, Planos, Orçamento, FAQ e Rodapé**
   - **Segurança (`#seguranca`) + Videoaulas:** os 6 cartões de segurança continuam limpos e rápidos de ler; o bloco das **10 videoaulas HD** ganha moldura de tela 3D com profundidade e luz ambiente sutil atrás do player (`preload="none"`).
   - **Planos (`#planos`), Orçamento (`#orcamento`), FAQ 2 colunas (`#perguntas`), CTA Final e Rodapé 3 colunas:** preservam a clareza máxima da Sinalização Editorial (respeitando alternância de tema claro/escuro), com micro-elevação e transição suave de entrada na rolagem (`.mx-reveal`).
   - **Cabeçalho (`HeaderNav`):** continua limpo e fixo (`position: sticky`), ganhando acabamento translúcido sutil ao rolar sobre cenas escuras e preservando alternância claro/escuro sincronizada com as subpáginas.

---

### 4.4. Modo Claro vs. Modo Escuro

- As **cenas imersivas 3D** (Ato 1 Hero, Ato 2 Caixa PDV 3D, palco direito do Ato 3 Percurso e Cinema de Videoaulas) usam **iluminação de palco escura cinematográfica** nos dois modos — porque monitores reais acesos e cenas fotográficas de balcão brilham com muito mais realismo sobre fundo escuro com vinheta (igual às páginas da Apple).
- As seções editoriais de leitura e formulário (lista do Percurso, cartões de Segurança, Planos, Orçamento, FAQ, Rodapé e todas as 9 subpáginas estáticas) continuam respeitando **100% o botão Claro / Escuro** (`movix_site_theme`).

---

## 5. Decisões Deixadas para a Implementação (Builder)

- Valores exatos de perspectiva CSS (`perspective: 1100px–1400px`), ângulos máximos de tilt (`4deg–8deg`) e curvas `cubic-bezier`, calibrados visualmente via Playwright em desktop `1440×900` e mobile `390×844`.
- Detalhes finos dos prompts do Nano Banana para garantir ausência de texto legível aleatório, enquadramento consistente e iluminação coerente entre as 5 cenas.
- Estrutura exata dos testes automatizados adicionais (`tests/scenes.test.ts` validando existência dos WebPs `1600w` e `-720.webp` e ausência de regressão nos 28 testes atuais).

---

## 6. Critérios de Verificação

1. `npm run typecheck` (`tsc --noEmit`) — 0 erros.
2. `npm run build` (`vite build && node build.mjs`) — bundle JS/CSS leve (< 115 KB gzip total, zero WebGL/Three.js, zero fontes vazadas).
3. `node --test tests/*.test.ts` — 100% verde (todos os 28 testes atuais + validação dos novos assets de cena).
4. **Inspeção visual real com Playwright (`msedge`)**:
   - Desktop `1440×900` (claro e escuro): Hero 3D, Caixa Interativo no PDV 3D (com feixe do leitor + cupom animado após F9), Percurso 3D em 3 cenários diferentes, Lanchonete com cena nova, Videoaulas, Planos, Orçamento, FAQ e Rodapé.
   - Mobile `390×844`: Hero 3D sem overflow horizontal (`scrollWidth === 390`), Caixa Interativo utilizável no toque, menu drawer funcional.
   - Subpágina `sistema-para-lanchonete/` exibindo a nova foto `cena-lanchonete.webp`.
   - Zero console errors, zero imagens quebradas (`naturalWidth === 0`), zero `"fiado"` visível.
