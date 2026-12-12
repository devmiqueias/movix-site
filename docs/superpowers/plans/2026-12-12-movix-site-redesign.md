# Plano de Implementação — Redesign do Site Oficial do Movix PDV (v2.18.0)

**Spec aprovada:** [2026-12-12-movix-site-redesign-design.md](../specs/2026-12-12-movix-site-redesign-design.md)  
**Repositório:** `D:\Projetos\.dev\MOVIX_v1\movix-site`  
**Branch:** `redesign-site-2.18`

## Tarefas
1. **Capturas reais do Movix 2.18.0:** gerar screenshots WebP `1440×900` e `720×450` a partir do Movix 2.18.0 rodando localmente em banco temporário realista (Caixa com fotos de produtos, Cadastro rápido no caixa, Pagamento, Clientes/Crediário, Extrato, Estoque com fotos e alertas, Pedidos/Lanchonete, Fechamento de caixa, Painel DRE).
2. **Conteúdo 2.18.0 + segmento Lanchonete + teste de âncoras:** atualizar `content/site.json`, adicionar `sistema-para-lanchonete` em `segments.items` e 5º perfil em `audiences.items`, e criar `tests/links.test.ts` (TDD RED→GREEN).
3. **Remover `@astryxdesign/core` e criar fundação CSS/UI leve:** limpar `package.json`, remover `src/themes/` e `astryx-themes.*`, criar `src/styles/tokens.css`, `src/styles/site.css` e primitivos acessíveis em `src/components/ui/`.
4. **Refazer os componentes da Home (7 seções):** `HeaderNav`, `HeroSection`, `InteractivePosSandbox`, `InteractiveTour`, `AudienceCustomizer`, `SecurityAndVideos`, `PlansAndFaq`, `QuoteRequest`, `App`, `main`.
5. **Unificar templates e subpáginas:** atualizar `template/index.html`, `template/segmento.html`, `template/aprenda.html`, `css/segmento.css`, `DESIGN.md` e `README.md`; corrigir `#tour` → `#percurso` e `#faq` → `#perguntas`.
6. **Build, testes e inspeção visual final:** rodar `npm run typecheck`, `npm test`, `npm run build`, verificar tamanho do bundle (< 75 KB gzipped) e inspecionar capturas Playwright em desktop, mobile, modo escuro e subpáginas.
