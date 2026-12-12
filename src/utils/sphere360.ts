export type CinemaRoomId = 'balcao' | 'estoque' | 'lanchonete' | 'escritorio';

export interface SpatialHotspot {
  id: string;
  yaw: number;
  pitch: number;
  kbd: string;
  title: string;
  subtitle: string;
  description: string;
  screenImage: string;
  screenAlt: string;
  actionType: 'screen' | 'pos';
}

export interface CinemaRoom {
  id: CinemaRoomId;
  name: string;
  shortName: string;
  tagline: string;
  pano: string;
  panoMobile: string;
  initialYaw: number;
  initialPitch: number;
  hotspots: readonly SpatialHotspot[];
}

export interface Camera360State {
  yaw: number;
  pitch: number;
  fov: number;
}

export interface ProjectedPoint {
  x: number;
  y: number;
  visible: boolean;
  depth: number;
}

const DEG2RAD = Math.PI / 180;

export function normalizeYaw(deg: number): number {
  if (!Number.isFinite(deg)) return 0;
  let y = ((deg + 180) % 360 + 360) % 360 - 180;
  if (y === -180) y = 180;
  return y;
}

export function clampPitch(deg: number): number {
  if (!Number.isFinite(deg)) return 0;
  return Math.max(-38, Math.min(38, deg));
}

export function clampFov(deg: number): number {
  if (!Number.isFinite(deg)) return 75;
  return Math.max(52, Math.min(96, deg));
}

export function shortestAngleDelta(fromDeg: number, toDeg: number): number {
  const diff = normalizeYaw(toDeg - fromDeg);
  return diff === 180 ? 180 : diff;
}

/**
 * Projeta um ponto esférico (yaw, pitch em graus) para coordenadas de tela (px)
 * usando exatamente a mesma base ortonormal (forward, right, up) do shader WebGL.
 */
export function projectSphericalToScreen(
  targetYawDeg: number,
  targetPitchDeg: number,
  cam: Camera360State,
  width: number,
  height: number,
): ProjectedPoint {
  if (!Number.isFinite(width) || !Number.isFinite(height) || width <= 0 || height <= 0) {
    return { x: 0, y: 0, visible: false, depth: -1 };
  }

  const ty = targetYawDeg * DEG2RAD;
  const tp = targetPitchDeg * DEG2RAD;
  const px = Math.cos(tp) * Math.sin(ty);
  const py = Math.sin(tp);
  const pz = Math.cos(tp) * Math.cos(ty);

  const cy = cam.yaw * DEG2RAD;
  const cp = cam.pitch * DEG2RAD;

  // Vetor forward da câmera
  const fx = Math.cos(cp) * Math.sin(cy);
  const fy = Math.sin(cp);
  const fz = Math.cos(cp) * Math.cos(cy);

  // Vetor right = normalize(cross(worldUp, forward)) = (cos(cy), 0, -sin(cy))
  const rx = Math.cos(cy);
  const ry = 0;
  const rz = -Math.sin(cy);

  // Vetor up = cross(forward, right)
  const ux = fy * rz - fz * ry;
  const uy = fz * rx - fx * rz;
  const uz = fx * ry - fy * rx;

  const depth = px * fx + py * fy + pz * fz;
  if (depth <= 0.08) {
    return { x: -9999, y: -9999, visible: false, depth };
  }

  const cx = px * rx + py * ry + pz * rz;
  const cyProj = px * ux + py * uy + pz * uz;

  const tanHalfFov = Math.tan((clampFov(cam.fov) * 0.5) * DEG2RAD);
  const aspect = width / height;

  const ndcX = cx / (depth * tanHalfFov * aspect);
  const ndcY = cyProj / (depth * tanHalfFov);

  const x = (ndcX * 0.5 + 0.5) * width;
  const y = (0.5 - ndcY * 0.5) * height;
  const visible = ndcX >= -1.08 && ndcX <= 1.08 && ndcY >= -1.08 && ndcY <= 1.08;

  return { x, y, visible, depth };
}

export const CINEMA_ROOMS: readonly CinemaRoom[] = [
  {
    id: 'balcao',
    name: 'Balcão do Caixa',
    shortName: 'Balcão',
    tagline: 'Frente de caixa 100% offline com leitor, balança e base de 3.600+ produtos',
    pano: 'img/pano-balcao-360.webp',
    panoMobile: 'img/pano-balcao-360-1280.webp',
    initialYaw: 0,
    initialPitch: -2,
    hotspots: [
      {
        id: 'hs-caixa',
        yaw: -10,
        pitch: -4,
        kbd: 'F2',
        title: 'Operar o caixa agora',
        subtitle: 'Simulador interativo + cupom térmico',
        description: 'Teste o caixa do Movix 2.18 ao vivo: bipe itens, ative atacado automático a partir de 6 un e emita o cupom.',
        screenImage: 'img/movix-pdv-frente-de-caixa.webp',
        screenAlt: 'Frente de caixa do Movix 2.18 com catálogo e total em destaque',
        actionType: 'pos',
      },
      {
        id: 'hs-rapido',
        yaw: 24,
        pitch: -2,
        kbd: '2.18',
        title: 'Cadastro rápido no balcão',
        subtitle: 'Base escondida com 3.600+ produtos',
        description: 'Bipou um produto novo na fila? O Movix reconhece o código de barras, sugere nome e foto na hora e já lança na venda.',
        screenImage: 'img/movix-cadastro-rapido.webp',
        screenAlt: 'Cadastro rápido no caixa do Movix 2.18 com nome preenchido automaticamente',
        actionType: 'screen',
      },
      {
        id: 'hs-pagamento',
        yaw: -46,
        pitch: -3,
        kbd: 'F9',
        title: 'PIX, dinheiro, cartão e crediário',
        subtitle: 'Troco automático em cédulas',
        description: 'Feche a venda com F9, calcule o troco na hora ou lance no crediário do cliente com trava de limite protegida por senha.',
        screenImage: 'img/movix-pagamento-pix-dinheiro-cartao-fiado.webp',
        screenAlt: 'Tela de pagamento do Movix 2.18 com PIX, dinheiro, cartão e crediário',
        actionType: 'screen',
      },
    ],
  },
  {
    id: 'estoque',
    name: 'Corredor & Estoque',
    shortName: 'Estoque',
    tagline: 'Fotos dos produtos, alertas de reposição, atacado automático e pedidos de entrega',
    pano: 'img/pano-estoque-360.webp',
    panoMobile: 'img/pano-estoque-360-1280.webp',
    initialYaw: 0,
    initialPitch: 0,
    hotspots: [
      {
        id: 'hs-estoque',
        yaw: -14,
        pitch: 0,
        kbd: 'F6',
        title: 'Estoque com fotos e margem real',
        subtitle: 'Arquivo, câmera ou base pronta',
        description: 'Veja custo, preço de venda, margem e estoque mínimo lado a lado — com foto no produto e alerta antes de faltar na prateleira.',
        screenImage: 'img/movix-controle-de-estoque.webp',
        screenAlt: 'Controle de estoque do Movix 2.18 com fotos e margem de lucro',
        actionType: 'screen',
      },
      {
        id: 'hs-pedidos',
        yaw: 26,
        pitch: -3,
        kbd: 'F3',
        title: 'Pedidos de entrega e atacado',
        subtitle: 'Fardos, gelo, carvão e entregas',
        description: 'Controle pedidos em aberto para bares e entregas da vizinhança, com preço de atacado disparando sozinho na quantidade.',
        screenImage: 'img/movix-pedidos-comandas-entrega.webp',
        screenAlt: 'Tela de pedidos, comandas e entregas do Movix 2.18',
        actionType: 'screen',
      },
    ],
  },
  {
    id: 'lanchonete',
    name: 'Lanchonete & Açaiteria',
    shortName: 'Lanchonete',
    tagline: 'Modo lanchonete, via da cozinha sem preços, combos, ficha técnica e açaí na balança',
    pano: 'img/pano-lanchonete-360.webp',
    panoMobile: 'img/pano-lanchonete-360-1280.webp',
    initialYaw: 4,
    initialPitch: -2,
    hotspots: [
      {
        id: 'hs-cozinha',
        yaw: 12,
        pitch: 1,
        kbd: 'F3',
        title: 'Via da cozinha e senha diária',
        subtitle: 'Adicionais e observação por item',
        description: 'Imprima a via da cozinha limpa (sem valores) com senha sequencial do dia, adicionais e observações como "sem cebola".',
        screenImage: 'img/movix-pedidos-comandas-entrega.webp',
        screenAlt: 'Pedidos e comandas no modo lanchonete do Movix 2.18',
        actionType: 'screen',
      },
      {
        id: 'hs-ficha',
        yaw: -24,
        pitch: -4,
        kbd: 'F6',
        title: 'Combos e ficha técnica automática',
        subtitle: 'Baixa pão, carne, queijo e pote',
        description: 'Monte combos e fichas técnicas: cada lanche vendido calcula o custo real e baixa automaticamente os ingredientes do estoque.',
        screenImage: 'img/movix-controle-de-estoque.webp',
        screenAlt: 'Cadastro de estoque, combos e ficha técnica no Movix 2.18',
        actionType: 'screen',
      },
    ],
  },
  {
    id: 'escritorio',
    name: 'Escritório do Dono',
    shortName: 'Escritório',
    tagline: 'Lucro líquido real (DRE), fechamento de turno e crediário organizado no fim do dia',
    pano: 'img/pano-escritorio-360.webp',
    panoMobile: 'img/pano-escritorio-360-1280.webp',
    initialYaw: 0,
    initialPitch: -3,
    hotspots: [
      {
        id: 'hs-dre',
        yaw: -8,
        pitch: -2,
        kbd: 'F1',
        title: 'Lucro líquido real (DRE)',
        subtitle: 'Faturamento, custo e margem do dia',
        description: 'Veja exatamente quanto sobrou no bolso depois do custo das mercadorias — sem precisar montar planilha à noite.',
        screenImage: 'img/movix-dashboard-lucro-faturamento.webp',
        screenAlt: 'Painel DRE de lucro líquido e faturamento do Movix 2.18',
        actionType: 'screen',
      },
      {
        id: 'hs-crediario',
        yaw: 28,
        pitch: -4,
        kbd: 'F10',
        title: 'Crediário sem caderneta de papel',
        subtitle: 'Limite, extrato e cobrança no WhatsApp',
        description: 'Acompanhe quem deve, quanto e desde quando — com extrato de cada venda e mensagem pronta de cobrança com chave PIX.',
        screenImage: 'img/movix-extrato-do-fiado.webp',
        screenAlt: 'Extrato detalhado do crediário de clientes no Movix 2.18',
        actionType: 'screen',
      },
      {
        id: 'hs-fechamento',
        yaw: -42,
        pitch: -3,
        kbd: 'F8',
        title: 'Fechamento de turno conferido',
        subtitle: 'Sangria, suprimento e dinheiro esperado',
        description: 'Cada operador fecha seu turno com conferência clara por forma de pagamento, sem diferença na gaveta.',
        screenImage: 'img/movix-fechamento-de-caixa.webp',
        screenAlt: 'Tela de fechamento de caixa por turno no Movix 2.18',
        actionType: 'screen',
      },
    ],
  },
];
