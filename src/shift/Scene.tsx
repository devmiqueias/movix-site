// Balcão da loja: foto em camadas, objetos do balcão e o Movix dentro do monitor. Tudo em unidades da foto (1376 × 768).
import { type CSSProperties, type ReactNode, type RefObject } from 'react';
import { kilos } from '../movix/state.ts';
import { LOGICAL, SCREEN } from './camera.ts';
import type { Item, Person, SceneState } from './script.ts';

const u = (n: number) => `calc(${n} * var(--u))`;
const box = (x: number, y: number, w: number, h: number): CSSProperties => ({ left: u(x), top: u(y), width: u(w), height: u(h) });

interface Placed {
  file: string;
  /** Nome no botão, para leitores de tela. */
  name: string;
  size: [w: number, h: number, base: number];
  wait: [x: number, y: number];
  pass: [x: number, y: number];
}

const K = 0.86;
/** Na fila do balcão, quem passa primeiro fica na frente: cada produto aparece inteiro na sua vez. */
export const ITEMS: Record<Item, Placed> = {
  leite: { file: 'leite', name: 'o leite', size: [110.1, 221.2, 16.2], wait: [1170, 684], pass: [694, 692] },
  leite2: { file: 'leite', name: 'o leite', size: [110.1, 221.2, 16.2], wait: [1252, 688], pass: [770, 696] },
  cafe: { file: 'cafe', name: 'o café', size: [112.9, 186.3, 14.3], wait: [1284, 656], pass: [850, 690] },
  pao: { file: 'pao-frances', name: 'o pão', size: [220.8, 129, 11.4], wait: [1092, 694], pass: [668, 730] },
  margarina: { file: 'margarina', name: 'a margarina', size: [196.1, 104.2, 10.5], wait: [1182, 650], pass: [806, 734] },
  ovos: { file: 'ovos', name: 'os ovos', size: [265.5, 173, 13.8], wait: [1218, 632], pass: [938, 722] },
  arroz: { file: 'arroz-5kg', name: 'o arroz', size: [225.2, 268.1, 18.1], wait: [1180, 706], pass: [646, 728] },
  carvao: { file: 'carvao', name: 'o carvão', size: [193.2, 264.1, 18.1], wait: [1130, 700], pass: [1140, 698] },
  gelo: { file: 'gelo', name: 'o gelo', size: [235.5, 253.6, 17.6], wait: [796, 736], pass: [1286, 716] },
};
const ORDER = Object.keys(ITEMS) as Item[];

const PEOPLE: Record<Person, { size: [number, number]; at: [cx: number, top: number, k: number] }> = {
  mostarda: { size: [377, 1236], at: [1170, 150, 0.92] },
  chapeu: { size: [452, 1311], at: [1192, 140, 0.89] },
  florida: { size: [411, 1195], at: [1184, 178, 0.92] },
  capacete: { size: [576, 1272], at: [1198, 142, 0.9] },
};
const NAMES = Object.keys(PEOPLE) as Person[];

/** Doze latas em quatro colunas; a última entra pelo leitor. */
const CANS = Array.from({ length: 12 }, (_, i) => ({ x: 1158 + (i % 4) * 57 + (Math.floor(i / 4) % 2) * 5, y: 652 + Math.floor(i / 4) * 33 }));
const LOOSE_CAN = { x: 926, y: 722 };

const SEGMENTS: Record<string, string> = {
  a: '1.2,0 8.8,0 7,2 3,2', b: '10,1.2 10,7.9 9,8.7 8,7.6 8,3', c: '10,10.1 10,16.8 8,15 8,10.4 9,9.3', d: '3,16 7,16 8.8,18 1.2,18',
  e: '0,10.1 1,9.3 2,10.4 2,15 0,16.8', f: '0,1.2 2,3 2,7.6 1,8.7 0,7.9', g: '2,9 3,8 7,8 8,9 7,10 3,10',
};
const DIGITS = ['abcdef', 'bc', 'abged', 'abgcd', 'fgbc', 'afgcd', 'afgedc', 'abc', 'abcdefg', 'abcdfg'];

function Display({ value }: { value: number }) {
  const text = kilos(value);
  let x = 0;
  return (
    <svg className="visor" viewBox="0 0 74 22" style={box(812, 671, 141, 26)} aria-hidden="true">
      {[...text].map((c, i) => {
        if (c === ',') {
          x += 1;
          const at = x;
          x += 4;
          return <rect key={i} x={at} y={17.5} width={2.4} height={2.6} />;
        }
        const at = x;
        x += 12.6;
        return <g key={i} transform={`translate(${at} 2)`}>{Object.entries(SEGMENTS).map(([s, points]) => <polygon key={s} points={points} opacity={DIGITS[Number(c)].includes(s) ? 1 : 0.07} />)}</g>;
      })}
      <text x={59} y={20}>kg</text>
    </svg>
  );
}

export interface Scan {
  key: number;
  name: string;
  total: string;
}

interface SceneProps {
  props: SceneState;
  /** Produtos (e a 12ª lata) passando pelo leitor neste momento. */
  moving: readonly Item[];
  canMoving: boolean;
  target?: string;
  onTarget: (id: string) => void;
  scan: Scan | null;
  /** O que aparece na tela do monitor. */
  children: ReactNode;
  zoom: number;
  small: boolean;
  back: RefObject<HTMLDivElement | null>;
  people: RefObject<HTMLDivElement | null>;
  front: RefObject<HTMLDivElement | null>;
}

export function Scene({ props: s, moving, canMoving, target, onTarget, scan, children, zoom, small, back, people, front }: SceneProps) {
  const counter = small ? '-m' : '';
  return (
    <>
      <div className="camada" ref={back} aria-hidden="true">
        <img className="chapa" src="img/cena/fundo-dia.webp" alt="" width={1376} height={768} />
        <img className="chapa noite" src="img/cena/fundo-noite.webp" alt="" width={1376} height={768} loading="lazy" style={{ opacity: s.night }} />
      </div>
      <div className="camada" ref={people} aria-hidden="true">
        {NAMES.map((name) => {
          const { size: [w, h], at: [cx, top, k] } = PEOPLE[name];
          const [pw, ph] = [(w * k) / 2, (h * k) / 2];
          const q = 0.41;
          return (
            <span key={name}>
              <img
                className="pessoa" data-lugar={s.queue === name ? 'aqui' : 'fora'} src={`img/cena/gente-${name}-fila.webp`} alt="" loading="lazy" decoding="async"
                style={box(1304 - (w * q) / 2 - 18 * q, 178 - 26 * q, (w + 36) * q, (h + 18) * q)}
              />
              <img
                className="pessoa" data-lugar={s.front === name ? 'aqui' : 'fora'} src={`img/cena/gente-${name}.webp`} alt="" loading="lazy" decoding="async"
                style={box(cx - pw / 2, top, pw, ph)}
              />
            </span>
          );
        })}
      </div>
      <div className="camada" ref={front}>
        <img className="chapa balcao" src={`img/cena/balcao-dia${counter}.webp`} alt="" width={1376} height={624} />
        <img className="chapa balcao noite" src={`img/cena/balcao-noite${counter}.webp`} alt="" width={1376} height={624} loading="lazy" style={{ opacity: s.night }} />

        <div className="tela" data-desligada={s.off || undefined} style={box(SCREEN.x, SCREEN.y, SCREEN.w, SCREEN.h)}>
          <div className="tela-movix" style={{ width: LOGICAL.w, height: LOGICAL.h, zoom }}>{children}</div>
        </div>

        <div className="fita" data-papel={s.paper ?? undefined} style={box(273, 380, 74, 182)} aria-hidden="true">{s.paper && <i key={s.paper} />}</div>

        {s.router && (
          <div className="entra">
            <img className="obj" src="img/cena/roteador.webp" alt="" style={box(401, 542.8, 235.6, 203.2)} />
            {[433.41, 446.6, 459.79, 472.98, 486.17].map((x, i) => (
              <i key={x} className="led" data-estado={s.router === 'ligado' || i === 0 ? 'ligado' : 'caiu'} style={{ ...box(x - 3.4, 622.6, 6.8, 3.4), animationDelay: `${i * 0.23}s` }} />
            ))}
            <button
              type="button" tabIndex={-1} className={`cabo${target === 'cabo' ? ' alvo' : ''}`} data-alvo="cabo" data-solto={s.router === 'sem-cabo' || undefined}
              style={box(64, 642.4, 409.2, 103.6)} aria-label="Puxar o cabo da internet" onClick={() => onTarget('cabo')}
            >
              <img src="img/cena/cabo.webp" alt="" />
              {target === 'cabo' && <span className="mira" style={{ left: '94%', top: '18%' }} />}
            </button>
          </div>
        )}

        {s.scale !== null && (
          <div className="entra">
            <img className="obj" src="img/cena/balanca.webp" alt="" style={box(718.8, 592, 382.8, 176)} />
            <img className="obj" src="img/cena/prod-queijo-coalho.webp" alt="" style={box(899.73 - 86, 618 + 10 - 106.4, 172, 106.4)} />
            <Display value={s.scale} />
          </div>
        )}

        {ORDER.map((id) => {
          const { file, name, size: [w, h, base], wait, pass } = ITEMS[id];
          const place = s.waiting.includes(id) ? 'espera' : s.passed.includes(id) ? 'passou' : 'fora';
          if (place === 'fora') return null;
          const [x, y] = place === 'espera' ? wait : pass;
          const twin = id === 'leite2' ? 'leite' : id;
          const on = place === 'espera' && target === `item:${twin}`;
          return (
            <button
              key={id} type="button" tabIndex={-1} className={`prod${on ? ' alvo' : ''}`} data-onde={place === 'passou' && moving.includes(id) ? 'passando' : place} data-alvo={`item:${twin}`} disabled={place !== 'espera'}
              aria-label={`Passar ${name} no leitor`} onClick={() => onTarget(`item:${twin}`)}
              style={{ '--x': x, '--y': y, '--dx': wait[0], '--dy': wait[1], zIndex: Math.round(y), width: u(w * K), height: u(h * K), marginLeft: u((-w * K) / 2), marginTop: u((base - h) * K) } as CSSProperties}
            >
              <img src={`img/cena/prod-${file}.webp`} alt="" />
              {on && <span className="mira" />}
            </button>
          );
        })}

        {s.cans > 0 && CANS.map((spot, i) => {
          const last = i === 11;
          const loose = last && s.cans < 12;
          const { x, y } = loose ? LOOSE_CAN : spot;
          return (
            <button
              key={i} type="button" tabIndex={-1} className={`prod${loose && target === 'lata' ? ' alvo' : ''}`} data-onde={last && !loose && canMoving ? 'passando' : loose ? 'espera' : 'passou'} data-alvo={last ? 'lata' : undefined}
              disabled={!loose} aria-label={last ? 'Pôr a décima segunda lata' : undefined} aria-hidden={last ? undefined : true} onClick={() => onTarget('lata')}
              style={{ '--x': x, '--y': y, '--dx': LOOSE_CAN.x, '--dy': LOOSE_CAN.y, zIndex: Math.round(y), width: u(78.7 * K), height: u(135.9 * K), marginLeft: u(-39.35 * K), marginTop: u(-124 * K) } as CSSProperties}
            >
              <img src="img/cena/prod-cerveja-lata.webp" alt="" />
              {loose && target === 'lata' && <span className="mira" />}
            </button>
          );
        })}

        {scan && (
          <div key={scan.key} className="leitura" aria-hidden="true">
            <i className="laser" />
            <span className="etiqueta"><small>{scan.name}</small><b>{scan.total}</b></span>
          </div>
        )}
      </div>
    </>
  );
}
