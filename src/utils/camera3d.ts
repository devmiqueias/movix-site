export interface TourScene {
  id: 'balcao' | 'estoque' | 'escritorio';
  src: string;
  label: string;
}

export const TOUR_SCENES: readonly TourScene[] = [
  { id: 'balcao', src: 'img/cena-hero-balcao.webp', label: 'No balcão do caixa' },
  { id: 'estoque', src: 'img/cena-estoque-gondola.webp', label: 'No estoque e nos pedidos' },
  { id: 'escritorio', src: 'img/cena-escritorio-dono.webp', label: 'Na mesa do dono' },
] as const;

export function clampUnit(value: number, fallback = 0.5): number {
  if (!Number.isFinite(value)) return fallback;
  if (value <= 0) return 0;
  if (value >= 1) return 1;
  return value;
}

/**
 * Calcula progresso contínuo 0..1 de uma seção cruzando a viewport:
 * 0 quando o topo entra pela base da tela; 1 quando a base sai pelo topo.
 */
export function computeScrollProgress(
  rectTop: number,
  rectHeight: number,
  viewportHeight: number,
): number {
  const span = viewportHeight + rectHeight;
  if (!Number.isFinite(rectTop) || !Number.isFinite(span) || span <= 0) {
    return 0.5;
  }
  return clampUnit((viewportHeight - rectTop) / span, 0.5);
}

/**
 * Normaliza a posição do ponteiro dentro de um retângulo para [-1, 1].
 */
export function computePointerTilt(
  clientX: number,
  clientY: number,
  rect: { left: number; top: number; width: number; height: number },
): { x: number; y: number } {
  if (
    !Number.isFinite(clientX) ||
    !Number.isFinite(clientY) ||
    !Number.isFinite(rect.width) ||
    !Number.isFinite(rect.height) ||
    rect.width <= 0 ||
    rect.height <= 0
  ) {
    return { x: 0, y: 0 };
  }
  const nx = ((clientX - rect.left) / rect.width) * 2 - 1;
  const ny = ((clientY - rect.top) / rect.height) * 2 - 1;
  return {
    x: Math.max(-1, Math.min(1, nx)),
    y: Math.max(-1, Math.min(1, ny)),
  };
}

/**
 * Mapeia os 8 IDs de etapas do percurso para seu ambiente fotorrealista correspondente.
 */
export function resolveTourScene(stepId: string): TourScene {
  switch (stepId) {
    case 'estoque':
    case 'pedidos':
      return TOUR_SCENES[1];
    case 'fiado':
    case 'extrato':
    case 'painel':
    case 'fechamento':
      return TOUR_SCENES[2];
    case 'caixa':
    case 'pagamento':
    default:
      return TOUR_SCENES[0];
  }
}
