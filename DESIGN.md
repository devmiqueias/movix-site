# DESIGN.md: site do Movix PDV

## Ideia

O visitante não lê sobre o caixa: ele trabalha um dia nele. A página inicial é vista pelos olhos de quem opera, atrás do balcão de um mercadinho. A porta de aço amarela é a capa, a rolagem é o relógio do turno e o Movix no monitor é o próprio sistema de demonstração, funcionando.

## Regras

- **Uma cena só.** Porta, balcão, monitor, clientes e produtos vivem no mesmo lugar. A câmera se move; a cena não troca de cenário.
- **Todo passo tem dois caminhos.** Rolar e clicar no alvo que pisca levam ao mesmo momento. A placa ao lado tem o botão do próximo passo e atende quem usa teclado ou leitor de tela.
- **O número é sempre o que o Movix calcula.** Os totais da cena saem de `src/movix/state.ts`, e os testes conferem o roteiro contra essas regras.
- **Nada inventado.** Sem depoimentos, quantidade de clientes ou comparativos. A loja, as pessoas e os valores são de demonstração, e isso está escrito no rodapé.
- **Texto do balcão.** Frases curtas, no presente, com as palavras de quem trabalha na loja. A venda a prazo se chama Crediário.

## Cores

| Nome | Claro | Escuro |
|---|---|---|
| Amarelo Movix (`--amarelo`) | `#FFD200` | `#FFD200` |
| Tinta (`--tinta`) | `#111111` | `#111111` |
| Fundo, texto e traços | variáveis em `src/styles/tokens.css` | as mesmas, com `data-theme="dark"` |

O amarelo entra em áreas grandes (cabeçalho, porta, "Como começar") ou como alvo do próximo clique. O tema fica em `localStorage.movix_site_theme` e vale em todas as páginas.

## Letra

Overpass, a letra das placas de estrada e do próprio Movix, servida de `fonts/`. Títulos em peso 800, espaço entre letras −0,035em; números com `tabular-nums`. O título da porta é pintado: a letra recorta uma segunda foto do mesmo aço, em preto, para mostrar relevo e desgaste.

## Movimento

- A porta sobe com a rolagem, com o mouse ou com o botão.
- A câmera tem três camadas de profundidade (fundo, clientes, balcão) e responde de leve ao mouse.
- Os produtos passam pelo leitor, o cupom sai da impressora, a noite chega aos poucos e a placa balança na troca de parada.
- Entre a página inicial e as páginas por comércio, a foto da loja continua de uma para a outra (View Transitions).
- Com `prefers-reduced-motion`, a câmera corta de um quadro para o outro e as animações ficam paradas.
- Os sons (leitor, gaveta, papel, porta) são gerados no navegador e começam desligados.

## Celular

Em telas em pé, a cena fica em cima e o Movix embaixo, no tamanho do dedo. O monitor da cena mostra só o total.

## Imagens

- **Cena (`img/cena/`):** fotos geradas para o projeto, com a balança e o roteador modelados em 3D. As medidas da cena usam uma foto de 1376 × 768 como régua (`--u` é o tamanho de uma unidade em pixels).
- **Telas (`img/movix-*`):** capturas do Movix 2.19 numa loja de demonstração, em 1440 e 720 px.
- **Pessoas (`img/pessoa-*`):** ilustrativas, nunca apresentadas como depoimento.

## Limites de peso

Programa até 110 KB (gzip), cena até 1,2 MB com carregamento conforme a necessidade, telas até 180 KB cada. A primeira tela (porta e título) vem pronta no HTML, antes do programa carregar.
