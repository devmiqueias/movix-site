# Redesign Completo do Site Oficial do Movix PDV (v2.18.0)

**Data:** 12/12/2026  
**Repositório:** `D:\Projetos\.dev\MOVIX_v1\movix-site` (GitHub Pages: `https://devmiqueias.github.io/movix-site/`)  
**Produto refletido:** Movix **2.18.0** (PDV offline para o comércio de bairro — Brantec)

---

## 1. Intenção e Porquê

O site atual foi construído em camadas entre as versões 2.12 e 2.15 sobre `@astryxdesign/core`, acumulando atritos visuais, redundância de conteúdo e peso técnico:

- **Primeira impressão fraca:** o Hero tem foto flutuando sobre espaço vazio, captura do PDV ilegível sobreposta à mão da comerciante, título focado só em "mercadinho" (excluindo distribuidora, depósito, conveniência e lanchonete), e no celular a placa preta consome 100% da primeira dobra sem mostrar o sistema.
- **Longo e repetitivo:** `8.338 px` no desktop (`14.353 px` no mobile) com 10 seções; a mesma tela do Caixa aparece 4 vezes; Galeria repete o Percurso; FAQ empilha 15 itens numa coluna estreita desalinhada.
- **Desatualizado frente ao produto real (2.18.0):** capturas ainda mostram `v2.12.0` e `Videoaulas · Movix 2.14`; **Lanchonete & Açaiteria** (adicionais, entrega, via da cozinha, combos e ficha técnica da 2.15–2.16) não tem card em "Para quem é"; **Cadastro rápido no caixa** (2.17), **Base de 3.600+ produtos + fotos/câmera** (2.18) e **Banco protegido / licença blindada** (2.17) não aparecem no site; as 10 videoaulas HD ficam escondidas num link discreto.
- **Desalinhado e quebrado nas subpáginas:** Home e as 8 páginas internas (`aprenda-a-usar/` e 7 páginas de segmento) parecem dois sites diferentes (header branco vs barra amarela chapada, sem modo escuro nas internas), e os links `#tour` e `#faq` em `template/aprenda.html` e `template/segmento.html` estão quebrados (os IDs reais são `#percurso` e `#perguntas`).
- **Peso excessivo:** > 1,5 MB de JS + CSS na Home (`movix-app.js` 716 KB + `movix-app.css` 373 KB + chunks do Astryx + 8 arquivos da fonte `Figtree` que vazam sem uso) e 869 linhas de CSS com `!important` lutando contra o design system externo.

**Objetivo:** refazer o site com acabamento de estúdio, rápido no 4G, 100% fiel ao Movix **2.18.0**, com narrativa enxuta orientada à conversão no WhatsApp e visual unificado em todas as páginas.

---

## 2. Metas, Não-metas e Anti-metas

### Metas
1. **Primeira dobra impecável (desktop e mobile):** proposta de valor clara para **todo** o comércio de bairro (mercadinho, distribuidora, depósito, conveniência e lanchonete), CTA principal para demonstração/orçamento, e a tela real do Movix 2.18 legível e em destaque.
2. **Produto atualizado para 2.18.0:** novas capturas reais do Movix 2.18.0 (incluindo fotos de produtos no Caixa/Estoque, cadastro rápido no caixa, modo lanchonete e DRE), destacando todos os diferenciais reais das versões 2.15–2.18.
3. **Narrativa enxuta e sem repetições:** reduzir de 10 para **7 seções de alto impacto** (~4.800–5.400 px no desktop), eliminando a Galeria redundante e organizando o FAQ em layout equilibrado (2 colunas / grupos claros).
4. **Videoaulas visíveis na Home:** seção/bloco de destaque trazendo uma prévia real das videoaulas (player leve sob demanda com capa `.webp`, sem pesar o carregamento inicial) apontando para `aprenda-a-usar/`.
5. **Unificação total entre Home e páginas internas:** mesmo cabeçalho, mesma paleta, mesmos botões, mesma tipografia `Overpass`, suporte a tema claro/escuro e **zero links quebrados** (`#percurso`, `#perguntas`, `#orcamento`). Adicionar a 8ª página de segmento: `sistema-para-lanchonete/` (lanchonete, pastelaria e açaiteria).
6. **Performance de landing page profissional:** remover `@astryxdesign/core` e `@stylexjs/stylex`, eliminar fontes `Figtree` não usadas, reduzir o bundle JS + CSS da Home de > 1,5 MB para **< 75 KB gzipped** (~200 KB bruto no máximo), zero `!important` de briga com biblioteca.
7. **Compatibilidade preservada:** continuar publicando no **GitHub Pages** sem servidor, mantendo `content/site.json`, `build.mjs`, `admin/render.js`, painel `/admin`, SEO estático (`index.html`, páginas de segmento, `sitemap.xml`, `robots.txt`, `llms.txt`, JSON-LD) e os testes em `tests/*.test.ts`.

### Não-metas
- Não criar backend, banco de dados nem cadastro de leads no servidor (a conversão continua 100% via WhatsApp + formulário local sem envio a terceiros).
- Não exibir preços fixos por padrão nos cartões de planos (mantém a regra atual: preços só aparecem se preenchidos no `/admin`).
- Não regravar as 10 videoaulas neste escopo (usa os vídeos HD já prontos em `videos/`).

### Anti-metas (o que seria falha)
- Nunca usar a palavra `"fiado"` em textos visíveis do site (usar sempre **crediário** / **venda a prazo**, preservando apenas o slug SEO legado `caderneta-de-fiado-digital/` para não perder indexação do Google).
- Nunca prometer emissão de NFC-e (manter a transparência atual: comprovante não fiscal hoje).
- Nunca apresentar fotos ilustrativas como depoimentos reais.
- Nunca quebrar o painel `/admin` nem a geração estática via `node build.mjs`.

---

## 3. Abordagens Avaliadas

1. **Opção 1 (Escolhida) — Arquitetura leve e unificada (React 19 + TypeScript + Vite + CSS próprio "Sinalização Editorial", sem `@astryxdesign/core`)**
   - Remove `@astryxdesign/core`, `@astryxdesign/theme-neutral` e `@stylexjs/stylex`.
   - Mantém React 19 + TS + Vite só para a interatividade da Home (simulador do caixa, percurso interativo, seletor de segmento, formulário de orçamento, lightbox, drawer mobile), com componentes acessíveis próprios (leves, sem dependências extras) e uma folha de tokens compartilhada com `css/segmento.css`.
   - *Trade-off:* deixamos de usar Astryx no site; ganhamos queda de ~85% no tamanho do bundle, controle visual total, zero `!important` e unificação completa com as páginas estáticas.
2. **Opção 2 (Descartada) — Manter `@astryxdesign/core` e apenas ajustar layout/copy**
   - Mantém > 1 MB de bundle, vazamento de `Figtree` e atrito constante de `!important` contra o tema do Astryx.
3. **Opção 3 (Descartada) — Rebranding fora da linguagem "Sinalização"**
   - Perderia a coerência imediata entre o site e o programa instalado no caixa do cliente.

---

## 4. Direção Visual — "Sinalização Editorial"

Evolução madura da identidade oficial do Movix ([Movix/DESIGN.md](../../../MOVIX_v1/Movix/DESIGN.md)):

- **Paleta:** chão branco `#FFFFFF` (escuro `#111111`), superfície secundária `#F5F5F2` (escuro `#191919`), tinta `#111111` (escuro `#F3F3EF`), régua/filetes `#DCDCD6` e `#111111` (escuro `#2E2E2E`), amarelo-sinal `#FFD200` reservado para "você está aqui / ação principal", verde `#0E7A46` só para sucesso/confirmação, vermelho `#C4261D` só para alerta/limite.
- **Tipografia:** `Overpass` variável (self-hosted em `fonts/`, zero `Figtree`), hierarquia editorial forte (`H1` 44–56 px com `line-height: 1.04`, `letter-spacing: -0.025em`; `tabular-nums` em todos os valores e contadores; *sentence case* — sem caixa alta gritada fora de selos curtos de atalho).
- **Geometria consistente:** cantos retos de placa (`4px` em painéis/botões, `3px` em selos/atalhos `kbd` — fim do `borderRadius: 14` perdido no simulador); filetes de `1px` e réguas de `2px` em tinta; zero sombras pesadas, zero vidro/degradê.
- **Ritmo de seções:** alternância clara entre chão branco, superfície `#F5F5F2` e blocos de contraste em placa preta `#111111` com filete amarelo de `6px` no topo, dando cadência editorial sem cansar o olho.
- **Botão desabilitado legível:** no simulador de caixa, botão "Finalizar venda" desabilitado usa superfície neutra escura (`#262626` com texto `#8E8E88`) em vez de amarelo translúcido amarronzado.

---

## 5. Arquitetura de Conteúdo — Home em 7 Seções (zero repetição)

1. **Header fixo unificado (idêntico na Home, `aprenda-a-usar/` e páginas de segmento):**
   - Esquerda: marca **movix** (`by brantec`).
   - Centro (5 itens diretos): `Testar caixa` · `Recursos` · `Para sua loja` · `Planos` · `Videoaulas`.
   - Direita: alternador Claro/Escuro (persistido em `localStorage`) + CTA primário **Pedir orçamento** (`#orcamento`). No celular: menu drawer limpo com CTA de orçamento + WhatsApp.
2. **Hero de alto impacto (`#inicio`):**
   - **Esquerda (sem caixa preta sufocante — aberto sobre o chão branco com régua amarela lateral/topo, dando respiro de site SaaS moderno):**
     - Selo discreto: `PDV 100% offline para Windows · Versão 2.18`.
     - **H1 inclusivo:** *"O caixa da sua loja não para — nem quando a internet cai."*
     - Subtítulo direto: *"Mercadinho, distribuidora, depósito, conveniência ou lanchonete. Venda com leitor, balança, PIX e crediário com limite. Nossa equipe instala e ensina tudo."*
     - CTAs: **Agendar demonstração** (primário amarelo/tinta) + **Testar o caixa agora** (secundário `#caixa-demo`).
     - Linha de confiança abaixo dos botões: `Sem internet obrigatória · Base com 3.600+ produtos · Backup automático`.
   - **Direita (moldura de janela limpa em destaque real — grande e legível!):**
     - Captura real do **Movix 2.18.0** (Caixa F2 com fotos de produtos, carrinho e total monumental), em moldura de placa com barra amarela superior (`Movix 2.18 · Caixa F2` + botão `Ampliar`) e 3 abas rápidas embaixo para alternar a vista ainda no Hero (`Caixa`, `Cadastro rápido`, `Lucro DRE`) — sem sobreposição confusa com foto de pessoa!
   - **Mobile:** H1 conciso + CTAs + prévia legível do sistema **já visíveis logo na primeira rolagem**.
   - **Faixa de 4 provas objetivas** logo abaixo do Hero (régua horizontal limpa, sem 4 caixas pesadas): `100% offline` · `3.600+ produtos na base` · `F1 a F10 no teclado` · `Backup automático + nuvem`.
3. **Simulador Interativo do Caixa (`#caixa-demo`) — atualizado para 2.18:**
   - Grid de produtos com visual fiel ao Movix 2.18 (incluindo miniaturas leves/ícones, preço por KG de balança e **selo de atacado** quando atinge quantidade mínima + botão rápido **"Simular código novo"** demonstrando o cadastro rápido da 2.17/2.18!).
   - Coluna do carrinho à direita com régua de `2px`, total monumental em `tabular-nums`, seletor de pagamento (`PIX`, `Dinheiro` com cálculo de troco, `Cartão`, `Crediário` com barra de limite de crédito e trava de senha do administrador), e atalho real `F9`.
   - Botão **Finalizar venda** com estado desabilitado limpo (nunca amarelo lavado).
4. **Um dia de loja no Movix + Novidades da 2.18 (`#percurso`):**
   - Layout 2 colunas (lista de etapas à esquerda + tela real fixa em tamanho grande à direita com zoom em Lightbox), enxugado para **6 paradas essenciais** (sem repetir telas e **eliminando a seção redundante "Galeria"**):
     1. `F2` **Caixa rápido e cadastro na hora** (bipou código novo → base escondida sugere nome e foto, entra no carrinho com senha do supervisor — **2.17/2.18**).
     2. `F9` **PIX, dinheiro, cartão e crediário** (troco com cédulas/moedas, comprovante 80/58mm ou PDF).
     3. `F10` **Crediário com limite e cobrança no WhatsApp** (extrato completo e mensagem pronta com chave PIX).
     4. `F3` **Pedidos, entregas e modo lanchonete** (adicionais com preço, observação, senha, taxa de entrega e via da cozinha — **2.15/2.16**).
     5. `F6` **Estoque com fotos, alertas e ficha técnica** (custo, margem, foto por arquivo/câmera, combos e baixa automática de insumos — **2.16/2.18**).
     6. `F1` **Lucro real (DRE) e fechamento de caixa** (turno sem diferença, sangria/suprimento e histórico).
5. **Feito para o seu tipo de comércio (`#para-quem`):**
   - **5 perfis reais** (incluindo **Lanchonete & Açaiteria**!):
     1. Mercadinho e mercearia (`sistema-para-mercadinho/`)
     2. Distribuidora de bebidas (`sistema-para-distribuidora-de-bebidas/`)
     3. Depósito e adega (`sistema-para-deposito-de-bebidas/`)
     4. Conveniência (`pdv-para-conveniencia/`)
     5. **Lanchonete e açaiteria** (`sistema-para-lanchonete/` — nova página SEO!)
   - Seletor limpo com foto ilustrativa bem enquadrada (`object-fit: cover`, proporção 4:3 uniforme) + painel detalhado com 3 benefícios práticos, tela recomendada clicável e links para demonstração e página do segmento.
6. **Segurança + Vídeo na prática (`#seguranca`):**
   - Bloco de segurança em grade limpa 3×2 (6 pilares, incluindo **Atualização sem perder dados nem licença** — banco protegido com backup obrigatório e restauração automática da 2.17).
   - **Destaque das Videoaulas (faixa editorial preta/amarela):** apresenta as 10 videoaulas curtas (9 minutos no total) com player sob demanda da Aula 1 (capa `.webp`, vídeo só baixa ao clicar Play) + botão direto para `aprenda-a-usar/` — elevando imediatamente a percepção de produto maduro e bem documentado.
7. **Planos, Pedido de Orçamento (`#planos` + `#orcamento`) e Dúvidas (`#perguntas`) + Rodapé:**
   - **Planos (Mensal, Anual em destaque, Vitalícia):** cartões limpos com diferenciais reais de cada formato (em vez de repetir exatamente a mesma lista de 3 bullets idênticos em todos os cards).
   - **Orçamento (`#orcamento`):** layout 2 colunas mantendo a lógica testada em `src/utils/quote.ts` (formulário acessível nativo sem 150 KB de dependências Astryx), foto de atendimento e passos "Como funciona".
   - **FAQ (`#perguntas`):** **8–10 perguntas mais decisivas** organizadas em **grade de 2 colunas equilibrada** (ou agrupadas com resumo lateral de contato), atualizadas para cobrir base de produtos, fotos, lanchonete/combos e atualização segura — eliminando o bloco estreito com vazio à direita.
   - **CTA final + Rodapé completo em 3 colunas** (Marca/Brantec + links rápidos + páginas por segmento + aviso de imagens ilustrativas e crédito Open Food Facts ODbL).

---

## 6. Subpáginas Unificadas (`aprenda-a-usar/` e 8 páginas de segmento)

- `css/segmento.css` passa a consumir os **mesmos tokens visuais**, o **mesmo cabeçalho** (fundo chão branco, logo `movix by brantec`, alternador claro/escuro opcional via script minúsculo de 15 linhas, CTA `Pedir orçamento`) e o **mesmo rodapé** da Home.
- Correção dos links quebrados em `template/aprenda.html` e `template/segmento.html`:
  - `{{root}}#tour` → `{{root}}#percurso`
  - `{{root}}#faq` → `{{root}}#perguntas`
- Atualização de `Videoaulas · Movix 2.14` → `Videoaulas do Movix` (ou versão vinda de `site.json`).
- Nova página SEO `sistema-para-lanchonete/` gerada automaticamente por `build.mjs` a partir de `content/site.json`, entrando também em `sitemap.xml` e `llms.txt`.

---

## 7. Capturas Reais do Movix 2.18.0

Durante a implementação, um script Playwright dedicado sobe o **Movix 2.18.0** num banco temporário populado com produtos brasileiros realistas (com fotos WebP, atacado, crediário, pedidos de lanchonete e DRE) e gera novas capturas WebP em `1440×900` e `720×450` (substituindo as capturas antigas de `v2.12.0`), além de atualizar `img/movix-og.jpg` (`1200×630`) para compartilhamento no WhatsApp.

---

## 8. Arquitetura Técnica e Compatibilidade

- **Stack:** React 19 + TypeScript + Vite 8 + `lucide-react`. Removidos: `@astryxdesign/core`, `@astryxdesign/theme-neutral`, `@astryxdesign/cli`, `@stylexjs/stylex`, `astryx-themes.*`, `src/themes/movix/`.
- **CSS:** `src/styles/tokens.css` (tokens "Sinalização" claro/escuro compartilhados) + `src/styles/site.css` (Home) + `css/segmento.css` (subpáginas, sincronizado nos tokens e header/footer). Zero `!important` de sobrescrita.
- **Componentes próprios acessíveis (`src/components/ui/`):** `Lightbox` (ESC, setas, zoom, foco), `Drawer` (ESC, backdrop, trava de scroll), `ToastProvider` (aria-live), `Accordion` (`<details>`/`button` com `aria-expanded`).
- **Compatibilidade `/admin`:** `admin/render.js` e `content/site.json` mantêm todas as chaves existentes compatíveis (campos novos são opcionais com fallback limpo), então editar e publicar pelo `/admin` continua funcionando sem quebrar nada.
- **Verificação obrigatória antes da entrega:**
  - `npm run typecheck` (0 erros)
  - `npm test` (`tests/quote.test.ts`, `tests/segmentos.test.ts`, `tests/aulas.test.ts` + novos testes verificando âncoras válidas e ausência de links quebrados `#tour`/`#faq`)
  - `npm run build` (`vite build && node build.mjs`) conferindo tamanho final do bundle (< 75 KB gzipped)
  - Inspeção visual em Playwright (desktop `1440×900`, laptop `1280×800`, mobile `390×844`, modo claro e escuro, Home + `aprenda-a-usar/` + `sistema-para-lanchonete/`), zero erros de console e zero overflow horizontal.
