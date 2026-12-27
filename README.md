# Site do Movix PDV

Site público do **Movix 2.23**, sistema de caixa que roda no computador da loja, com ou sem internet. Desenvolvido pela **Brantec**.

Publicado pelo GitHub Pages em [https://devmiqueias.github.io/movix-site/](https://devmiqueias.github.io/movix-site/).

## O que o visitante encontra

A página inicial é um dia de trabalho no caixa do Mercadinho Boa Praça, uma loja fictícia.

1. **A porta.** O site abre com a porta de aço da loja fechada. Rolar a página, puxar com o mouse ou tocar em "Levantar a porta" abre a loja.
2. **O turno, das 06:50 às 20:21.** São 31 momentos em 9 paradas: abrir o caixa, vender, pesar, atacado, pedidos, crediário, sem internet, fechar e conferir o lucro. A rolagem conduz a câmera, e clicar no que está piscando faz o mesmo. O Movix que aparece no monitor funciona: dá para clicar nele e sair do roteiro.
3. **Assumir o caixa.** O Movix de demonstração em tela cheia, com os atalhos de verdade (F1 a F10, Enter, Esc), troca ao vivo entre os três modos do Caixa (Meio a meio, Destaque e Clássico), bandejas pesadas em linhas separadas e prévia opcional da Tela do freguês (2º monitor). Senha da dona na demonstração: `1234`. Nada é gravado nem enviado.
4. **Para quem é, telas, segurança, videoaulas, planos, orçamento e perguntas.** Cada seção responde como o Movix: as teclas F trocam as telas, cinco senhas erradas bloqueiam, o orçamento escreve a mensagem do WhatsApp enquanto a pessoa preenche.

Além dela: 8 páginas por tipo de comércio (`sistema-para-mercadinho/` e as outras) e `aprenda-a-usar/`, com as 10 videoaulas.

## Pastas

| Caminho | O que tem |
|---|---|
| `src/shift/` | O turno: `script.ts` (roteiro, textos e tempos), `camera.ts` (enquadramentos), `Scene.tsx` (balcão, produtos, clientes), `Shift.tsx` (rolagem e cliques), `TakeOver.tsx` (tela cheia), `sound.ts` (sons feitos no navegador). |
| `src/movix/` | O Movix de demonstração: `data.ts` (loja, produtos, clientes), `state.ts` (regras de venda, balança, atacado, crediário e fechamento) e `Movix.tsx` (telas). |
| `src/sections/` e `src/ui/` | Seções depois do turno, cabeçalho e celular. |
| `src/styles/` | `tokens.css` (cores, letra, botões), `header.css`, `shift.css`, `movix.css` e `pages.css`. |
| `content/site.json` | Todo o conteúdo editável. Também pode ser editado pelo painel `/admin`. |
| `template/` e `css/segmento.css` | Moldes da página inicial, das páginas por comércio e das videoaulas. |
| `admin/` | Painel `/admin` e `render.js`, que monta as páginas (usado pelo painel e pelo `build.mjs`). |
| `assets/` | Programa e estilos gerados pelo Vite. Não editar à mão. |
| `img/cena/` | Fotos da cena: porta, loja de dia e de noite, balcão, clientes, produtos. |
| `img/` | Telas do Movix 2.23 (`movix-*`), fotos ilustrativas (`pessoa-*`) e a imagem de compartilhamento (`movix-og.jpg`). |
| `apresentacao/` | Apresentação do Movix em PDF, para baixar. |
| `tests/` | Testes das contas do caixa, do roteiro, da câmera, das páginas e das imagens. |

## Rodar no computador

Precisa de Node.js 22.13 ou mais novo.

```bash
npm install
npm run dev        # abre com atualização automática
npm run typecheck
npm test
npm run build      # gera assets/, as páginas, sitemap.xml, robots.txt e llms.txt
```

O GitHub Pages publica a pasta como ela está no `main`: depois de mudar o código, rode `npm run build` e envie também os arquivos gerados.

## Editar textos sem programar

Abra [`/admin`](https://devmiqueias.github.io/movix-site/admin/) no site publicado.

1. Crie no GitHub um token restrito a este repositório (*Contents: Read and write* e *Pages: Read-only*).
2. Edite textos, WhatsApp, preços do caixa livre, planos, perguntas, páginas por comércio e videoaulas.
3. **Publicar** grava `content/site.json` e refaz as páginas num envio só.

O roteiro do turno (textos da placa e ordem dos momentos) fica no código, em `src/shift/script.ts`.

## Créditos

A loja, as pessoas e os números são de demonstração, e as fotos são ilustrativas. Base de produtos: Open Food Facts (ODbL). Cédulas nas telas de pagamento: Wikimedia Commons, Rawlan1998 e Cerdded41 (CC BY-SA 4.0). Letra: Overpass (OFL).
