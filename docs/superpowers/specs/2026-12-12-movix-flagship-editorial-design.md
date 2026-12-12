# Design Doc — Movix Flagship Editorial (Cara Nova — Square / Stripe Craft)

**Data:** 2026-12-12
**Repositório:** `D:\Projetos\.dev\MOVIX_v1\movix-site`
**Branch:** `flagship-redesign`

## Direção Aprovada pelo Autor
- **1. B — Editorial Claro Premium (estilo Square POS / Stripe):** base clara arquitetônica (`#FAFAF8` / `#FFFFFF`), respiro generoso, tipografia monumental (`Overpass` variável), bordas fio-de-cabelo (`rgba(17,17,16,0.08)`), cabeçalho translúcido unificado, amarelo Movix `#FFD200` cirúrgico e apenas um grande bloco escuro obsidiana (`#0C0C0E`) reservado para o destaque de Segurança + Videoaulas.
- **2. 2 — Renders 3D de estúdio (Nano Banana) + coreografia cinematográfica de scroll:** remoção 100% do Tour 360°, Hero 360° e da carcaça de monitor desenhada em CSS (`PdvTerminal3D`). Em vez disso:
  - **Hero Flagship:** tipografia central de grande impacto + palco panorâmico 3D conduzido pela rolagem (`perspective(1600px)` desenrolando de `rotateX(7deg)` para `0deg`) combinando o render de estúdio / balcão real com as telas reais do Movix 2.18 em alta definição.
  - **Experiência ao vivo idêntica ao Movix 2.18 (`#caixa-demo`):** o simulador interativo veste a interface real do Movix (barra lateral escura com atalhos `F1`–`F10`, campo de bip/busca 2.18 com base de 3.600+ produtos, grade real de produtos com atacado automático e balança, painel de total e comprovante realista), fazendo o visitante se sentir operando o sistema de verdade.
  - **Percurso editorial em scroll (`#percurso`):** 8 etapas com todos os IDs preservados, linhas editoriais limpas + palco sticky 3D flutuante com profundidade suave.
  - **Galeria Bento Editorial (`#para-quem`):** grade assimétrica estilo revista com fotos reais/editoriais de cada comércio (Mercadinho, Distribuidora, Depósito/Adega, Conveniência, Lanchonete/Açaiteria) e painel detalhado sob demanda.
  - **Bloco Obsidiana (`#seguranca` + Videoaulas HD):** único contraste escuro intencional no meio da página para Segurança + 10 Videoaulas (`preload="none"`).
  - **Planos arquitetônicos, Orçamento limpo, FAQ fio-de-cabelo e Rodapé moderno** + compatibilidade 100% com `/admin`, `content/site.json`, SEO e todas as 9 subpáginas estáticas.
