# Design Doc — Movix Cinema 360° (Imersão Espacial WebGL de Padrão Cinema)

**Data:** 2026-12-12
**Repositório:** `D:\Projetos\.dev\MOVIX_v1\movix-site`
**Branch:** `site-3d-imersivo` (evolução direta sobre `5559ec9`)
**Status:** Aguardando aprovação do autor

---

## 1. Intenção e Padrão de Qualidade

Elevar o site do Movix 2.18 ao nível de excelência visual de grandes experiências espaciais (referência de qualidade Google / cinema interativo): **sem setas artificiais no chão**, mas com **imersão real 360° em WebGL**, animações fisicamente plausíveis (inércia de câmera, voo cinematográfico entre ambientes, reflexo de vidro, impressão térmica em cadência realista) e fotorrealismo absoluto de comércio brasileiro gerado no Nano Banana.

---

## 2. Arquitetura Técnica (Zero `Three.js` — Shader WebGL Esférico Sob Medida)

### 2.1. Motor Esférico WebGL (`src/utils/sphere360.ts` + `src/components/360/CinemaPanorama360.tsx`)
- **Projeção raycast equiretangular em GLSL (~4 KB gzip):** renderiza um quad em tela cheia calculando o raio 3D exato por pixel (`yaw`, `pitch`, `fov`), eliminando qualquer faceta/distorção de malha e mantendo o bundle total do site abaixo de **115 KB gzip** (sem `Three.js`).
- **Transição cinematográfica entre ambientes (Fly-Through):** ao trocar de ambiente (`Balcão` → `Estoque` → `Lanchonete` → `Escritório`), o shader faz **crossfade de duas texturas WebGL em paralelo** (`uMix: 0 → 1`) combinado com **avanço suave de FOV (zoom cinematográfico) e rotação de câmera** — fluidez contínua de filme, sem cortes secos nem setas no chão.
- **Movimento orgânico e controle natural:**
  - **Deriva cinematográfica automática:** mesmo sem tocar no mouse, a câmera respira num movimento lento e suave (`~2.5°/s`), passando sensação de câmera real em trilho/gimbal dentro da loja.
  - **Arraste livre `360°` com inércia física:** arrastar com mouse ou dedo gira a loja inteira em volta (`yaw` contínuo 360° com amortecimento exponencial e `pitch` limitado a `±38°` para nunca distorcer teto/chão).
  - **Zoom suave:** botões `+`/`-` e pinça/wheel (no modo tela cheia, sem sequestrar o scroll normal da página!).
  - **Fallback seguro:** se WebGL estiver indisponível (GPU antiga/headless), degrada automaticamente para um palco panorâmico CSS 2D suave com os mesmos ambientes e hotspots.
  - **`prefers-reduced-motion: reduce`:** congela a deriva automática e desativa o zoom de transição, mantendo arraste manual e troca instantânea limpa.

### 2.2. 4 Panoramas Equiretangulares `360°` (Nano Banana)
Gerados via `image-generator` (Nano Banana), inspecionados visualmente (incluindo verificação de costura `0°/360°` com blend suave de borda em Python/Pillow para giro 360° contínuo sem linha visível) e salvos em `img/` em `2048×1024` WebP (`≤ 220 KB`) + `1280×640` `-1280.webp` (`≤ 110 KB`):

1. `pano-balcao-360.webp` — **Balcão do Mercadinho 360°**: visão interna panorâmica 360° completa do mercadinho brasileiro moderno (balcão de madeira escura e aço, gôndolas abastecidas, geladeiras iluminadas, detalhes sutis em amarelo-sinal `#FFD200`, sem texto legível nem marcas).
2. `pano-estoque-360.webp` — **Estoque & Distribuidora 360°**: corredor panorâmico 360° de bebidas, prateleiras metálicas industriais com frisos amarelos sem texto e câmara fria iluminada.
3. `pano-lanchonete-360.webp` — **Lanchonete & Açaiteria 360°**: interior 360° com balcão em inox, cozinha aberta com lâmpadas Edison quentes e azulejos amarelo-sinal.
4. `pano-escritorio-360.webp` — **Escritório do Dono 360°**: sala nos fundos da loja ao fim do expediente, mesa de madeira quente, luminária de latão e divisória de vidro vendo a loja fechada.

### 2.3. Como Entra na Experiência da Home
1. **Hero 3D + Cinema 360° Interativo (`#inicio`):**
   - O fundo do Hero deixa de ser uma imagem plana em paralaxe e passa a ser o **próprio ambiente `360°` WebGL vivo** (`pano-balcao-360.webp`) com deriva lenta cinematográfica de câmera + reação suave ao ponteiro — já na chegada, o visitante sente a loja inteira viva em volta do **`PdvTerminal3D`**!
   - Botão em destaque **"Explorar loja em 360°"** abre o **Modo Cinema 360° em Tela Cheia (`CinemaTourModal360`)**:
     - Ocupa `100vw × 100vh` com a loja em `360°` livre para arrastar e girar completamente.
     - **Sem setas no chão:** troca entre os 4 ambientes por uma **barra cinematográfica flutuante minimalista** (*Balcão · Estoque · Lanchonete · Escritório*) com voo de câmera (`fly-through`).
     - **Hotspots espaciais flutuantes projetados em 3D (`projectSphericalToScreen`)** — pontos sutis pulsantes em amarelo-sinal ancorados no espaço 360°; ao clicar num ponto (ex.: *Caixa F2*, *Cadastro Rápido 2.18*, *Estoque com Fotos*, *Pedidos & Cozinha*, *Lucro DRE*), abre um **cartão flutuante estilo cinema** com a tela real do Movix 2.18 (ou leva direto ao simulador interativo de caixa!).
     - Indicador sutil de bússola/ângulo + instrução "Arraste para olhar em 360°" que some automaticamente assim que o usuário interage + botão `Esc` / `Fechar`.
2. **Seção "Entre na Loja 360°" integrada no fluxo da Home:**
   - Logo entre o Caixa Interativo 3D (`#caixa-demo`) e o Percurso (`#percurso`), um **palco panorâmico `360°` interativo embutido** permite arrastar e trocar entre os 4 ambientes direto na rolagem da página (ou expandir para tela cheia em 1 clique), sem sequestrar o scroll vertical.
3. **Animações realistas refinadas no PDV 3D (`PdvTerminal3D`):**
   - Cadência de impressão realista no cupom térmico (efeito de papel sendo tracionado com borda serrilhada de bobina térmica) + reflexo de luz ambiente sincronizado com o movimento da câmera.
   - Mantém 100% intactos: simulador clicável, `/admin`, `content/site.json`, SEO, 9 subpáginas estáticas, 36 testes atuais + novos testes matemáticos da projeção esférica `sphere360.test.ts` e dos panoramas `pano-*.webp`.

---

## 3. Critérios de Verificação

1. `tsc --noEmit` — 0 erros.
2. `npm run build` — bundle total **< 115 KB gzip** (zero Three.js).
3. `node --test tests/*.test.ts` — 100% verde (36 testes existentes + `sphere360.test.ts` + verificação dos 4 panoramas `pano-*.webp` em `scenes.test.ts`).
4. **Inspeção visual Playwright (`msedge`) em Desktop `1440×900` e Mobile `390×844`:**
   - Hero com WebGL `360°` ativo ao fundo + `PdvTerminal3D` nítido;
   - Palco `360°` interativo na Home + troca de ambiente (*Balcão → Estoque → Lanchonete → Escritório*) com hotspots projetados;
   - Modo **Tela Cheia 360°** aberto, arraste 360° funcionando, hotspot clicado abrindo tela real do Movix 2.18 e `Esc` fechando limpo;
   - 0 erros de console/WebGL, 0 imagens quebradas, 0 overflow horizontal, 0 `"fiado"` visível.
