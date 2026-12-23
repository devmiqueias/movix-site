// Câmera da cena do balcão. A foto tem 1376 × 768 unidades; tudo é posicionado nelas e projetado na janela.

export const SCENE = { w: 1376, h: 768 } as const;
/** Área da tela do monitor dentro da foto. */
export const SCREEN = { x: 386.25, y: 157.25, w: 623.5, h: 355.75 } as const;
/** Tamanho lógico do Movix dentro do monitor. */
export const LOGICAL = { w: 800, h: Math.round((800 * SCREEN.h) / SCREEN.w) } as const;

export interface Rect {
  x: number;
  y: number;
  w: number;
  h: number;
}

/** Janela em px, com as margens ocupadas por cabeçalho, placa e linha do tempo. */
export interface View {
  w: number;
  h: number;
  top: number;
  right: number;
  bottom: number;
  left: number;
}

/** Ponto da foto no centro da janela e px por unidade. */
export interface Cam {
  x: number;
  y: number;
  s: number;
}

export const clamp = (v: number, min: number, max: number) => (max < min ? (min + max) / 2 : Math.min(max, Math.max(min, v)));

/** Menor escala em que a foto ainda cobre a janela inteira. */
export const coverScale = (v: Pick<View, 'w' | 'h'>) => Math.max(v.w / SCENE.w, v.h / SCENE.h);

function keepInside(cam: Cam, v: Pick<View, 'w' | 'h'>): Cam {
  const hw = v.w / 2 / cam.s;
  const hh = v.h / 2 / cam.s;
  return { s: cam.s, x: clamp(cam.x, hw, SCENE.w - hw), y: clamp(cam.y, hh, SCENE.h - hh) };
}

/** Folga mínima sobre a borda da foto, para as camadas de trás poderem se mexer com o ponteiro. */
const SLACK = 1.035;

/** Enquadra um pedaço da foto na área livre da janela, sem nunca mostrar além da borda da foto. */
export function frame(rect: Rect, v: View): Cam {
  const aw = Math.max(1, v.w - v.left - v.right);
  const ah = Math.max(1, v.h - v.top - v.bottom);
  const s = Math.max(Math.min(aw / rect.w, ah / rect.h), coverScale(v) * SLACK);
  return keepInside(
    {
      s,
      x: rect.x + rect.w / 2 + (v.w / 2 - (v.left + aw / 2)) / s,
      y: rect.y + rect.h / 2 + (v.h / 2 - (v.top + ah / 2)) / s,
    },
    v,
  );
}

/** Mistura duas câmeras; a escala varia em proporção para o avanço parecer constante. */
export function mix(a: Cam, b: Cam, t: number): Cam {
  return { x: a.x + (b.x - a.x) * t, y: a.y + (b.y - a.y) * t, s: a.s * Math.pow(b.s / a.s, t) };
}

/** A mesma câmera vista por uma camada mais distante (0 = infinito, 1 = balcão): anda e cresce menos. */
export function atDepth(cam: Cam, v: Pick<View, 'w' | 'h'>, depth: number): Cam {
  const base = coverScale(v);
  return keepInside(
    { s: base * Math.pow(cam.s / base, depth), x: SCENE.w / 2 + (cam.x - SCENE.w / 2) * depth, y: SCENE.h / 2 + (cam.y - SCENE.h / 2) * depth },
    v,
  );
}

/** Transformação CSS da camada, que foi montada com `ref` px por unidade. */
export function toTransform(cam: Cam, v: Pick<View, 'w' | 'h'>, ref: number): string {
  const tx = v.w / 2 - cam.x * cam.s;
  const ty = v.h / 2 - cam.y * cam.s;
  return `translate3d(${tx.toFixed(2)}px, ${ty.toFixed(2)}px, 0) scale(${(cam.s / ref).toFixed(5)})`;
}

export const easeInOut = (t: number) => (t < 0.5 ? 4 * t * t * t : 1 - Math.pow(-2 * t + 2, 3) / 2);

export interface Span {
  start: number;
  end: number;
}

/** Trechos da rolagem, em alturas de janela: a porta primeiro, depois cada momento do dia. */
export function buildSpans(lengths: readonly number[], door: number): Span[] {
  let at = door;
  return lengths.map((len) => {
    const span = { start: at, end: at + len };
    at += len;
    return span;
  });
}

/** Em que momento a rolagem está (-1 = ainda na porta) e quanto dele já passou (0 a 1). */
export function locate(p: number, spans: readonly Span[]): { index: number; t: number } {
  if (!spans.length || p < spans[0].start) return { index: -1, t: 0 };
  for (let i = spans.length - 1; i >= 0; i--) {
    if (p >= spans[i].start) return { index: i, t: Math.min(1, (p - spans[i].start) / (spans[i].end - spans[i].start)) };
  }
  return { index: -1, t: 0 };
}
