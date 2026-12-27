// Roteiro do dia no caixa: cada parada tem momentos, e cada momento diz o que o Movix recebe, o que há no balcão,
// para onde a câmera olha e o que o visitante pode fazer para seguir.
import { closingState, initialState, replay, type Action, type State } from '../movix/state.ts';
import type { Rect } from './camera.ts';

export type Person = 'mostarda' | 'chapeu' | 'florida' | 'capacete';
export type Item = 'pao' | 'leite' | 'leite2' | 'cafe' | 'margarina' | 'ovos' | 'arroz' | 'carvao' | 'gelo';

export interface SceneState {
  front: Person | null;
  queue: Person | null;
  /** Produtos no balcão esperando o leitor. */
  waiting: Item[];
  /** Produtos que já passaram. */
  passed: Item[];
  paper: 'venda' | 'cozinha' | null;
  /** Peso no visor da balança; null = sem balança no balcão. */
  scale: number | null;
  cans: number;
  router: 'ligado' | 'sem-cabo' | null;
  phone: boolean;
  night: number;
  off: boolean;
}

export type ShotName = 'geral' | 'tela' | 'impressora' | 'balanca' | 'latas' | 'roteador' | 'fim';

export interface Shot {
  rect: Rect;
  /** Enquadramento da cena no celular, onde o Movix fica embaixo dela. */
  phone: Rect;
  /** Lado da placa em telas largas. */
  sign: 'esq' | 'dir';
}

export const SHOTS: Record<ShotName, Shot> = {
  geral: { rect: { x: 0, y: 70, w: 1376, h: 690 }, phone: { x: 1006, y: 146, w: 370, h: 214 }, sign: 'esq' },
  tela: { rect: { x: 376, y: 147, w: 641, h: 394 }, phone: { x: 1006, y: 146, w: 370, h: 214 }, sign: 'esq' },
  impressora: { rect: { x: 170, y: 250, w: 560, h: 470 }, phone: { x: 170, y: 330, w: 420, h: 370 }, sign: 'dir' },
  balanca: { rect: { x: 540, y: 232, w: 600, h: 494 }, phone: { x: 700, y: 470, w: 420, h: 298 }, sign: 'esq' },
  latas: { rect: { x: 560, y: 210, w: 816, h: 552 }, phone: { x: 872, y: 452, w: 504, h: 316 }, sign: 'esq' },
  roteador: { rect: { x: 372, y: 330, w: 640, h: 432 }, phone: { x: 350, y: 500, w: 360, h: 268 }, sign: 'esq' },
  fim: { rect: { x: 0, y: 40, w: 1376, h: 728 }, phone: { x: 380, y: 120, w: 640, h: 520 }, sign: 'esq' },
};

const MONITOR = SHOTS.fim.phone;

/** No celular, os produtos ficam grandes o bastante para tocar. */
export const PHONE_PRODUCTS: Rect = { x: 1012, y: 424, w: 364, h: 316 };

export interface Beat {
  id: string;
  time: string;
  title: string;
  text: string;
  /** Texto do botão da placa, que faz a mesma coisa que tocar no alvo. */
  action: string;
  /** Alvo que pisca na cena ou no Movix. */
  target: string;
  do: Action[];
  scene?: Partial<SceneState>;
  shot: ShotName;
  /** Enquadramento próprio no celular, quando o da tomada não serve. */
  phone?: Rect;
  /** Altura da rolagem deste momento, em janelas. */
  len?: number;
}

export interface Stop {
  id: string;
  key: string;
  label: string;
  time: string;
  start: () => State;
  scene?: Partial<SceneState>;
  beats: Beat[];
}

const EMPTY: SceneState = {
  front: null, queue: null, waiting: [], passed: [], paper: null, scale: null, cans: 0, router: null, phone: false, night: 0, off: false,
};

const working = (clock: string, nextCode: number, over: Partial<State> = {}) => () =>
  initialState({ open: true, float: 150, clock, nextCode, ...over });

export const STOPS: Stop[] = [
  {
    id: 'abrir', key: 'F8', label: 'Abrir', time: '06:50', start: () => initialState({ clock: '06:50' }),
    beats: [
      {
        id: 'abrir-1', time: '06:50', shot: 'geral', target: 'abrir', action: 'Abrir o caixa', len: 0.8, phone: MONITOR,
        title: 'Comece pelo troco da gaveta',
        text: 'Terça-feira, 06:50. Conte o fundo de troco, informe o valor e abra o caixa.',
        do: [{ t: 'abrir-valor', value: '150,00' }],
      },
      {
        id: 'abrir-2', time: '06:51', shot: 'tela', target: 'seguir', action: 'Atender o primeiro cliente', phone: MONITOR,
        title: 'O turno tem dono',
        text: 'O Davi abriu o caixa com a senha dele. O Movix guarda quem abriu, a hora e o valor da gaveta.',
        do: [{ t: 'abrir' }],
      },
    ],
  },
  {
    id: 'vender', key: 'F2', label: 'Vender', time: '07:05', start: working('07:05', 956),
    scene: { front: 'mostarda', queue: 'chapeu', waiting: ['leite', 'leite2', 'cafe', 'pao', 'margarina', 'ovos'] },
    beats: [
      {
        id: 'vender-1', time: '07:05', shot: 'geral', target: 'item:pao', action: 'Passar o pão', phone: PHONE_PRODUCTS,
        title: 'Chegou gente. Passe as compras',
        text: 'Clique no pão em cima do balcão. O leitor faz o resto.',
        do: [],
      },
      {
        id: 'vender-2', time: '07:05', shot: 'geral', target: 'item:leite', action: 'Passar o leite', phone: PHONE_PRODUCTS,
        title: 'Bipou, somou',
        text: 'Seis pães a R$ 0,90. Nome, preço e quantidade entram sozinhos. Agora os dois leites.',
        do: [{ t: 'bipar', id: 'pao', qty: 6 }], scene: { waiting: ['leite', 'leite2', 'cafe', 'margarina', 'ovos'], passed: ['pao'] },
      },
      {
        id: 'vender-3', time: '07:05', shot: 'geral', target: 'item:cafe', action: 'Passar o café', len: 0.45, phone: PHONE_PRODUCTS,
        title: 'Quem opera não decora preço',
        text: 'Nem preço, nem código. Passe o café, a margarina e os ovos.',
        do: [{ t: 'bipar', id: 'leite', qty: 2 }], scene: { waiting: ['cafe', 'margarina', 'ovos'], passed: ['pao', 'leite', 'leite2'] },
      },
      {
        id: 'vender-4', time: '07:05', shot: 'geral', target: 'item:margarina', action: 'Passar a margarina', len: 0.35, phone: PHONE_PRODUCTS,
        title: 'Quem opera não decora preço',
        text: 'Nem preço, nem código. Passe o café, a margarina e os ovos.',
        do: [{ t: 'bipar', id: 'cafe' }], scene: { waiting: ['margarina', 'ovos'], passed: ['pao', 'leite', 'leite2', 'cafe'] },
      },
      {
        id: 'vender-5', time: '07:06', shot: 'geral', target: 'item:ovos', action: 'Passar os ovos', len: 0.35, phone: PHONE_PRODUCTS,
        title: 'Quem opera não decora preço',
        text: 'Nem preço, nem código. Passe o café, a margarina e os ovos.',
        do: [{ t: 'bipar', id: 'margarina' }], scene: { waiting: ['ovos'], passed: ['pao', 'leite', 'leite2', 'cafe', 'margarina'] },
      },
      {
        id: 'vender-6', time: '07:06', shot: 'tela', target: 'finalizar', action: 'Finalizar venda (F9)',
        title: 'R$ 56,27, sem digitar um preço',
        text: 'Cinco produtos, onze itens. Clique em Finalizar venda ou aperte F9.',
        do: [{ t: 'bipar', id: 'ovos' }], scene: { waiting: [], passed: ['pao', 'leite', 'leite2', 'cafe', 'margarina', 'ovos'] },
      },
      {
        id: 'vender-7', time: '07:06', shot: 'tela', target: 'nota:100', action: 'Receber R$ 100',
        title: 'Ela paga em dinheiro',
        text: 'PIX, dinheiro, débito, crédito e crediário ficam na mesma janela. Ela entregou uma nota de cem.',
        do: [{ t: 'finalizar' }],
      },
      {
        id: 'vender-8', time: '07:06', shot: 'tela', target: 'confirmar', action: 'Entregar o troco',
        title: 'O troco já vem separado',
        text: 'R$ 43,73: duas notas de 20, uma de 2 e as moedas certas. Sem conta de cabeça com a fila olhando.',
        do: [{ t: 'recebido', value: '100,00' }],
      },
      {
        id: 'vender-9', time: '07:07', shot: 'impressora', target: 'proximo', action: 'Chamar o próximo', len: 0.8,
        title: 'Comprovante na mão. Próximo!',
        text: 'Sai na impressora de cupom de 58 ou 80 mm, com os dados da loja, os itens e o troco.',
        do: [{ t: 'confirmar' }], scene: { paper: 'venda' },
      },
    ],
  },
  {
    id: 'pesar', key: 'F2', label: 'Pesar', time: '10:15', start: working('10:15', 961),
    scene: { front: 'chapeu', scale: 0.418 },
    beats: [
      {
        id: 'pesar-1', time: '10:15', shot: 'balanca', target: 'bandeja', action: 'Descontar a bandeja', len: 0.8,
        title: 'O peso vem direto da balança',
        text: 'Seu Zé pediu queijo coalho. O Movix lê 0,418 kg e calcula o preço na hora.',
        do: [{ t: 'pesar', id: 'queijo', gross: 0.418 }],
      },
      {
        id: 'pesar-2', time: '10:15', shot: 'balanca', target: 'lancar', action: 'Lançar o queijo',
        title: 'A bandeja não entra na conta',
        text: 'Menos 18 gramas do recipiente: ele paga por 0,400 kg de queijo, R$ 19,96.',
        do: [{ t: 'bandeja', on: true }],
      },
    ],
  },
  {
    id: 'atacado', key: 'F2', label: 'Atacado', time: '10:20', start: working('10:20', 961, { cart: [{ key: 'queijo#0', id: 'queijo', qty: 0.4 }] }),
    scene: { front: 'chapeu' },
    beats: [
      {
        id: 'atacado-1', time: '10:20', shot: 'latas', target: 'lata', action: 'Pôr a 12ª lata',
        title: 'Onze latas: R$ 49,39',
        text: 'Seu Zé tem bar e leva cerveja junto. Falta uma lata para fechar a dúzia.',
        do: [{ t: 'bipar', id: 'cerveja', qty: 11 }], scene: { cans: 11 },
      },
      {
        id: 'atacado-2', time: '10:20', shot: 'latas', target: 'seguir', action: 'Ir para o almoço',
        title: 'Com a dúzia, o preço cai sozinho',
        text: 'Doze latas saem por R$ 50,28. Cada uma foi de R$ 4,49 para R$ 4,19, e a última custou 89 centavos.',
        do: [{ t: 'bipar', id: 'cerveja', qty: 1 }], scene: { cans: 12 },
      },
    ],
  },
  {
    id: 'pedidos', key: 'F3', label: 'Pedidos', time: '12:12', start: working('12:12', 969, { screen: 'pedidos', owner: true }),
    scene: { front: 'capacete' },
    beats: [
      {
        id: 'pedidos-1', time: '12:12', shot: 'tela', target: 'pedido:6', action: 'Abrir o pedido da Mesa 4',
        title: 'Meio-dia e seis pedidos abertos',
        text: 'Mesa, balcão e entrega na mesma tela, cada um com a sua senha e o seu total.',
        do: [{ t: 'ir', screen: 'pedidos' }],
      },
      {
        id: 'pedidos-2', time: '12:12', shot: 'impressora', target: 'seguir', action: 'Cobrar a entrega da pousada', len: 0.8,
        title: 'A cozinha recebe tudo por escrito',
        text: 'Senha 6, Mesa 4: X-Burguer com bacon e sem cebola. Sai na impressora, sem os preços.',
        do: [{ t: 'pedido', number: 6 }], scene: { paper: 'cozinha' },
      },
      {
        id: 'pedidos-3', time: '12:14', shot: 'tela', target: 'confirmar', action: 'Receber no PIX',
        title: 'O motoboy sai com o pedido pago',
        text: 'Cobrou, o pedido vira venda, baixa o estoque e entra no caixa do dia.',
        do: [{ t: 'fechar-janela' }, { t: 'cobrar-pedido', number: 4 }],
      },
    ],
  },
  {
    id: 'crediario', key: 'F10', label: 'Crediário', time: '15:40',
    start: working('15:40', 975, { cart: [{ key: 'arroz', id: 'arroz', qty: 1 }, { key: 'cafe', id: 'cafe', qty: 1 }, { key: 'leite', id: 'leite', qty: 2 }], last: 'leite', lastKey: 'leite' }),
    scene: { front: 'florida', passed: ['arroz', 'cafe', 'leite', 'leite2'] },
    beats: [
      {
        id: 'crediario-1', time: '15:40', shot: 'tela', target: 'confirmar', action: 'Tentar vender',
        title: 'Dona Lúcia quer levar no crediário',
        text: 'Ela deve R$ 110,93. Com esta compra iria a R$ 169,31, e o limite dela é de R$ 150,00.',
        do: [{ t: 'finalizar' }, { t: 'cliente', id: 'lucia' }],
      },
      {
        id: 'crediario-2', time: '15:41', shot: 'tela', target: 'autorizar', action: 'A Rosa autoriza',
        title: 'Acima do limite, só com senha',
        text: 'O Davi não libera sozinho. A Rosa, dona da loja, digita a senha dela e autoriza esta venda.',
        do: [{ t: 'confirmar' }, { t: 'senha-usuario', value: 'rosa' }, { t: 'senha', value: '1234' }],
      },
      {
        id: 'crediario-3', time: '15:43', shot: 'tela', target: 'cobrar-cliente:seu-ze', action: 'Cobrar o Seu Zé', phone: MONITOR,
        title: 'Quem deve, quanto e até onde pode',
        text: 'Cada cliente tem limite, extrato e botão de receber. Para cobrar, clique em Cobrar.',
        do: [{ t: 'autorizar' }, { t: 'fechar-janela' }, { t: 'dona', on: true }, { t: 'ir', screen: 'clientes' }], scene: { passed: [], front: null },
      },
      {
        id: 'crediario-4', time: '15:44', shot: 'geral', target: 'seguir', action: 'Voltar para o caixa', phone: { x: 700, y: 200, w: 480, h: 390 },
        title: 'A cobrança vai pronta no WhatsApp',
        text: 'Saldo, últimas compras e a chave PIX da loja. Você confere o texto e envia.',
        do: [{ t: 'cobrar-cliente', id: 'seu-ze' }], scene: { phone: true },
      },
    ],
  },
  {
    id: 'internet', key: 'F2', label: 'Sem internet', time: '16:40', start: working('16:40', 977, { cart: [{ key: 'carvao', id: 'carvao', qty: 1 }], last: 'carvao', lastKey: 'carvao' }),
    scene: { front: 'mostarda', router: 'ligado', passed: ['carvao'], waiting: ['gelo'], night: 0.18 },
    beats: [
      {
        id: 'internet-1', time: '16:40', shot: 'roteador', target: 'cabo', action: 'Puxar o cabo',
        title: 'Puxe o cabo da internet',
        text: 'Pode puxar. É no meio da tarde, com venda aberta no caixa.',
        do: [],
      },
      {
        id: 'internet-2', time: '16:41', shot: 'roteador', target: 'item:gelo', action: 'Passar o gelo', phone: { x: 446, y: 430, w: 454, h: 338 },
        title: 'Caiu. E o caixa nem percebeu',
        text: 'O Movix e os dados da loja ficam neste computador. Passe o gelo e veja.',
        do: [], scene: { router: 'sem-cabo' },
      },
      {
        id: 'internet-3', time: '16:42', shot: 'geral', target: 'finalizar', action: 'Fechar a loja', phone: PHONE_PRODUCTS,
        title: 'A venda continua sem internet',
        text: 'Vender, receber o crediário, consultar o estoque e fechar o caixa: nada disso depende da rede.',
        do: [{ t: 'bipar', id: 'gelo' }], scene: { router: 'sem-cabo', passed: ['carvao', 'gelo'], waiting: [] },
      },
    ],
  },
  {
    id: 'fechar', key: 'F8', label: 'Fechar', time: '19:55', start: () => closingState(),
    scene: { night: 1 },
    beats: [
      {
        id: 'fechar-1', time: '19:55', shot: 'geral', target: 'contar', action: 'Contar a gaveta', len: 0.9, phone: SHOTS.fim.phone,
        title: 'Conte antes de ver a resposta',
        text: 'Porta baixada. O Movix pede quanto há na gaveta e só depois mostra quanto deveria ter.',
        do: [{ t: 'fechar-caixa' }],
      },
      {
        id: 'fechar-2', time: '19:55', shot: 'tela', target: 'confirmar-fechamento', action: 'Confirmar o fechamento', len: 0.45, phone: SHOTS.fim.phone,
        title: 'R$ 138,16 na gaveta',
        text: 'Notas, moedas e o fundo de troco da manhã. Confirme para o Movix conferir.',
        do: [{ t: 'contado', value: '138,16' }],
      },
      {
        id: 'fechar-3', time: '19:56', shot: 'tela', target: 'seguir', action: 'Ver quanto a loja ganhou', phone: SHOTS.fim.phone,
        title: 'Sem diferença',
        text: '150,00 de troco, mais 148,16 em vendas, mais 40,00 do crediário, menos 200,00 de sangria. Bateu.',
        do: [{ t: 'confirmar-fechamento' }],
      },
    ],
  },
  {
    id: 'lucro', key: 'F1', label: 'Lucro', time: '20:10', start: () => closingState({ open: false, clock: '20:10', owner: true, screen: 'painel' }),
    scene: { night: 1 },
    beats: [
      {
        id: 'lucro-1', time: '20:10', shot: 'tela', target: 'copias', action: 'Fazer a cópia do dia', phone: SHOTS.fim.phone,
        title: 'O que sobrou de verdade',
        text: 'A Rosa vê faturamento, custo e lucro. O operador do caixa não enxerga esses números.',
        do: [{ t: 'ir', screen: 'painel' }],
      },
      {
        id: 'lucro-2', time: '20:20', shot: 'tela', target: 'copiar', action: 'Copiar para o pendrive', phone: SHOTS.fim.phone,
        title: 'Último gesto: a cópia de segurança',
        text: 'O Movix copia os dados ao abrir e a cada 6 horas. E leva outra cópia para o pendrive, o HD ou a nuvem.',
        do: [{ t: 'copias' }],
      },
      {
        id: 'lucro-3', time: '20:21', shot: 'fim', target: 'orcamento', action: 'Quero isso na minha loja', len: 1,
        title: 'Dia encerrado',
        text: 'Vinte e sete vendas, caixa sem diferença e a cópia guardada. Amanhã tem mais.',
        do: [{ t: 'copiar' }], scene: { off: true },
      },
    ],
  },
];

export interface Moment extends Beat {
  index: number;
  stop: number;
  key: string;
  state: State;
  props: SceneState;
}

/** Todos os momentos do dia em ordem, com o estado do Movix e do balcão já calculados. */
export const MOMENTS: Moment[] = STOPS.flatMap((stop, stopIndex) => {
  let state = stop.start();
  let props: SceneState = { ...EMPTY, ...stop.scene };
  return stop.beats.map((beat) => {
    state = replay({ ...state, clock: beat.time }, beat.do);
    props = { ...props, paper: null, phone: false, ...beat.scene };
    return { ...beat, index: 0, stop: stopIndex, key: stop.key, state, props };
  });
}).map((moment, index) => ({ ...moment, index }));

export const DOOR_LENGTH = 1.15;
export const LENGTHS = MOMENTS.map((m) => m.len ?? 0.62);

/** Primeiro momento de cada parada, para a linha do tempo. */
export const STOP_FIRST = STOPS.map((_, i) => MOMENTS.findIndex((m) => m.stop === i));
