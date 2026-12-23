// Um dia no caixa, visto por quem opera. A rolagem levanta a porta, move a câmera pelo balcão e avança o Movix;
// tocar no alvo de cada momento faz o mesmo que rolar.
import { useCallback, useEffect, useImperativeHandle, useLayoutEffect, useMemo, useRef, useState, type CSSProperties, type PointerEvent, type Ref } from 'react';
import { ArrowDown, ArrowRight, ArrowUp, Keyboard } from 'lucide-react';
import type { SiteContent } from '../types/site';
import { chargeMessage, KitchenTicket, Movix, Receipt } from '../movix/Movix.tsx';
import { STORE } from '../movix/data.ts';
import { cartTotal, chargeTotal, findCustomer, findProduct, kilos, lineTotal, money, reducer, unitPrice, type Action, type State } from '../movix/state.ts';
import { useMedia } from '../ui/hooks.ts';
import { Phone } from '../ui/Phone.tsx';
import { atDepth, buildSpans, clamp, coverScale, easeInOut, frame, LOGICAL, locate, mix, SCREEN, toTransform, type Cam, type View } from './camera.ts';
import { Scene, type Scan } from './Scene.tsx';
import { DOOR_LENGTH, LENGTHS, MOMENTS, SHOTS, STOP_FIRST, STOPS, type Item, type SceneState } from './script.ts';
import { play, type Sound } from './sound.ts';

const SPANS = buildSpans(LENGTHS, DOOR_LENGTH);
const TOTAL = SPANS[SPANS.length - 1].end + 1;
const HEADER = 60;
const TIMELINE = 50;
/** Celular e tablet em pé: a cena fica em cima e o Movix embaixo, em tamanho de toque. */
export const STACKED = '(max-width: 860px), (max-aspect-ratio: 1/1)';

const SOUNDS: Record<string, Sound> = { 'abrir-2': 'gaveta', 'vender-8': 'gaveta', 'vender-9': 'papel', 'pedidos-2': 'papel', 'internet-2': 'alerta', 'fechar-3': 'gaveta' };
const QTY: Partial<Record<string, number>> = { pao: 6, leite: 2 };

export interface ShiftHandle {
  goTo: (index: number) => void;
}

interface ShiftProps {
  data: SiteContent;
  ref?: Ref<ShiftHandle>;
  /** Momento atual; -1 enquanto a porta está fechada. */
  onMoment: (index: number) => void;
  onTakeOver: () => void;
  onQuote: () => void;
}

/** O que o visitante mudou por conta própria neste momento. */
interface Free {
  index: number;
  state: State;
  props: SceneState;
  moved: Item[];
}

export function Shift({ data, ref, onMoment, onTakeOver, onQuote }: ShiftProps) {
  const stacked = useMedia(STACKED);
  const reduced = useMedia('(prefers-reduced-motion: reduce)');
  const section = useRef<HTMLElement>(null);
  const box = useRef<HTMLDivElement>(null);
  const back = useRef<HTMLDivElement>(null);
  const people = useRef<HTMLDivElement>(null);
  const front = useRef<HTMLDivElement>(null);
  const door = useRef<HTMLDivElement>(null);
  const dusk = useRef<HTMLDivElement>(null);
  const sign = useRef<HTMLDivElement>(null);
  const engine = useRef({ p: 0, floor: -1, index: -2, goTo: (_: number) => {} });

  const [{ index, ahead }, setAt] = useState({ index: -1, ahead: true });
  const [unit, setUnit] = useState(1);
  const [cut, setCut] = useState(0);
  const [free, setFree] = useState<Free | null>(null);
  const [scan, setScan] = useState<Scan | null>(null);

  const shown = Math.max(0, index);
  const moment = MOMENTS[shown];
  const mine = free?.index === shown ? free : null;
  const live = mine ?? moment;
  const target = mine?.props.waiting.length ? `item:${mine.props.waiting[0]}` : moment.target;
  const side = SHOTS[moment.shot].sign;
  /** Produtos que estão cruzando o leitor agora; os outros já estão parados no lugar. */
  const moving = useMemo(() => {
    if (mine) return mine.moved;
    const last = MOMENTS[shown - 1];
    return ahead && last?.stop === moment.stop ? moment.props.passed.filter((i) => last.props.waiting.includes(i)) : [];
  }, [mine, ahead, shown, moment]);

  /* ---------- câmera e rolagem ---------- */

  useLayoutEffect(() => {
    const root = section.current!;
    const area = box.current!;
    const e = engine.current;
    let view: Pick<View, 'w' | 'h'> = { w: 1, h: 1 };
    let cams: Cam[] = [];
    let scale = 1;
    let step = 1;
    let top = 0;
    let frameId = 0;
    let last = 0;
    let rest = 0;
    let tween: { from: number; to: number; at: number; ms: number } | null = null;
    const hand = { x: 0, y: 0, gx: 0, gy: 0 };

    const scrolled = () => (window.scrollY - top) / step;
    const place = (j: number) => SPANS[j].start + (SPANS[j].end - SPANS[j].start) * 0.62;

    const draw = () => {
      const { index: at, t } = locate(e.p, SPANS);
      if (at >= e.floor) e.floor = -1;
      const now = Math.max(at, e.floor);
      if (now !== e.index) {
        setAt({ index: now, ahead: now === e.index + 1 });
        e.index = now;
      }
      const open = clamp(e.p / (DOOR_LENGTH * 0.88), 0, 1);
      const cam = at < 0
        ? mix({ ...cams[0], s: Math.max(coverScale(view), cams[0].s * 0.97) }, cams[0], easeInOut(open))
        : mix(cams[Math.max(0, at - 1)], cams[at], reduced ? 1 : easeInOut(Math.min(1, t / 0.56)));
      const layer = (depth: number, sway: number) => {
        const c = atDepth(cam, view, depth);
        return toTransform(atDepth({ s: c.s, x: c.x + hand.x * sway, y: c.y + hand.y * sway * 0.6 }, view, 1), view, scale);
      };
      front.current!.style.transform = toTransform(atDepth(cam, view, 1), view, scale);
      people.current!.style.transform = layer(0.76, 7);
      back.current!.style.transform = layer(0.46, 14);
      door.current!.style.transform = `translate3d(0, ${(-open * 103).toFixed(3)}%, 0)`;
      door.current!.style.visibility = open >= 1 ? 'hidden' : '';
      dusk.current!.style.opacity = String((1 - easeInOut(open)) * 0.82);
    };

    const tick = (now: number) => {
      const dt = Math.min(0.05, (now - last) / 1000 || 0.016);
      last = now;
      if (tween) {
        const k = clamp((now - tween.at) / tween.ms, 0, 1);
        window.scrollTo({ top: tween.from + (tween.to - tween.from) * easeInOut(k), behavior: 'instant' });
        e.p = scrolled();
        if (k === 1) tween = null;
      } else {
        const goal = scrolled();
        e.p += (goal - e.p) * (reduced ? 1 : 1 - Math.exp(-dt * 11));
        if (Math.abs(goal - e.p) < 0.0006) e.p = goal;
      }
      hand.x += (hand.gx - hand.x) * (1 - Math.exp(-dt * 5));
      hand.y += (hand.gy - hand.y) * (1 - Math.exp(-dt * 5));
      draw();
      const still = !tween && e.p === scrolled() && Math.abs(hand.gx - hand.x) + Math.abs(hand.gy - hand.y) < 0.004;
      if (still) {
        frameId = 0;
        // Parado, o navegador pode redesenhar as letras na escala final.
        rest = window.setTimeout(() => (front.current!.style.willChange = 'auto'), 140);
      } else {
        frameId = requestAnimationFrame(tick);
      }
    };

    const wake = () => {
      if (frameId) return;
      clearTimeout(rest);
      front.current!.style.willChange = 'transform';
      last = performance.now();
      frameId = requestAnimationFrame(tick);
    };

    const measure = () => {
      const [w, h] = [area.clientWidth, area.clientHeight];
      if (!w || !h) return;
      view = { w, h };
      step = root.offsetHeight / TOTAL;
      top = root.getBoundingClientRect().top + window.scrollY;
      const column = w >= 1700 ? 400 : w >= 1200 ? 344 : 292;
      cams = MOMENTS.map((m) => {
        const shot = SHOTS[m.shot];
        if (stacked) return frame(m.phone ?? shot.phone, { w, h, top: 0, right: 0, bottom: 0, left: 0 });
        const [left, right] = shot.sign === 'esq' ? [column, 28] : [28, column];
        return frame(shot.rect, { w, h, top: HEADER, bottom: TIMELINE, left, right });
      });
      scale = Math.max(...cams.map((c) => c.s));
      area.style.setProperty('--u', `${scale}px`);
      setUnit(scale);
      wake();
    };

    const onScroll = () => wake();
    const onWheel = (ev: WheelEvent) => {
      tween = null;
      if (ev.deltaY < 0) e.floor = -1;
    };
    const onTouch = () => (tween = null);
    const onKey = (ev: KeyboardEvent) => {
      if (/^(Arrow(Up|Down)|Page(Up|Down)|Home|End)$/.test(ev.key)) {
        tween = null;
        e.floor = -1;
      }
    };
    const onPointer = (ev: globalThis.PointerEvent) => {
      if (reduced || ev.pointerType !== 'mouse' || window.scrollY > root.offsetHeight) return;
      hand.gx = (ev.clientX / window.innerWidth) * 2 - 1;
      hand.gy = (ev.clientY / window.innerHeight) * 2 - 1;
      wake();
    };

    e.goTo = (j: number) => {
      const to = top + place(j) * step;
      const near = j === e.index + 1 || (j === 0 && e.index < 0);
      if (near && !reduced) {
        e.floor = j;
        tween = { from: window.scrollY, to, at: performance.now(), ms: j === 0 ? 1900 : 1050 };
        if (j === 0) play('porta');
      } else {
        tween = null;
        e.floor = -1;
        setCut((n) => n + 1);
        window.scrollTo({ top: to, behavior: 'instant' });
        e.p = scrolled();
      }
      wake();
    };

    measure();
    e.p = scrolled();
    let wait = 0;
    const watch = new ResizeObserver(() => {
      clearTimeout(wait);
      wait = window.setTimeout(measure, stacked ? 120 : 0);
    });
    watch.observe(area);
    window.addEventListener('scroll', onScroll, { passive: true });
    window.addEventListener('wheel', onWheel, { passive: true });
    window.addEventListener('touchstart', onTouch, { passive: true });
    window.addEventListener('keydown', onKey);
    window.addEventListener('pointermove', onPointer, { passive: true });
    return () => {
      watch.disconnect();
      cancelAnimationFrame(frameId);
      clearTimeout(rest);
      clearTimeout(wait);
      window.removeEventListener('scroll', onScroll);
      window.removeEventListener('wheel', onWheel);
      window.removeEventListener('touchstart', onTouch);
      window.removeEventListener('keydown', onKey);
      window.removeEventListener('pointermove', onPointer);
    };
  }, [stacked, reduced]);

  const goTo = useCallback((j: number) => engine.current.goTo(j), []);
  useImperativeHandle(ref, () => ({ goTo }), [goTo]);
  useEffect(() => onMoment(index), [index, onMoment]);

  /* ---------- o que o visitante faz ---------- */

  const next = useCallback(() => {
    if (shown + 1 < MOMENTS.length) goTo(shown + 1);
    else onQuote();
  }, [shown, goTo, onQuote]);

  const act = useCallback(
    (action: Action | null, id: string) => {
      const item = id.startsWith('item:') ? (id.slice(5) as Item) : null;
      if (id === moment.target && !(item && mine)) return next();
      if (item) {
        const passing = item === 'leite' ? (['leite', 'leite2'] as Item[]) : [item];
        const waiting = live.props.waiting.filter((i) => !passing.includes(i));
        const done = waiting.length ? -1 : MOMENTS.findIndex((m, i) => i > shown && m.stop === moment.stop && !m.props.waiting.length);
        if (done > 0) return goTo(done);
        const props = { ...live.props, waiting, passed: [...live.props.passed, ...passing] };
        return setFree({ index: shown, props, moved: passing, state: reducer(live.state, { t: 'bipar', id: item, qty: QTY[item] ?? 1 }) });
      }
      if (action) setFree({ index: shown, props: live.props, moved: [], state: reducer(live.state, action) });
    },
    [moment, mine, live, shown, next, goTo],
  );

  // F9 finaliza, como no teclado do caixa, quando esse é o próximo passo.
  useEffect(() => {
    if (index < 0 || !/^(finalizar|confirmar)$/.test(moment.target)) return;
    const onKey = (ev: KeyboardEvent) => {
      if (ev.key !== 'F9' || document.querySelector('dialog[open]')) return;
      ev.preventDefault();
      next();
    };
    window.addEventListener('keydown', onKey);
    return () => window.removeEventListener('keydown', onKey);
  }, [index, moment, next]);

  // Leitura no laser: só quando um produto acaba de passar, não ao voltar a página.
  const before = useRef({ index: -1, passed: 0, cans: 0 });
  useEffect(() => {
    const b = before.current;
    const { passed, cans } = live.props;
    const same = b.index >= 0 && MOMENTS[b.index].stop === moment.stop && shown - b.index <= 1 && shown >= b.index;
    const line = live.state.cart.find((l) => l.id === live.state.last);
    const item = line && findProduct(live.state, line.id);
    if (same && item && (passed.length > b.passed || cans > b.cans)) {
      const qty = item.unit === 'kg' ? `${kilos(line.qty)} kg` : line.qty;
      setScan({ key: performance.now(), name: `${qty} × ${money(unitPrice(item, line.qty))}`, total: money(lineTotal(item, line.qty)) });
      play('bip');
    } else if (index >= 0 && b.index !== shown) {
      setScan(null);
      if (SOUNDS[moment.id] && shown === b.index + 1) play(SOUNDS[moment.id]);
    }
    before.current = { index: index < 0 ? -1 : shown, passed: passed.length, cans };
  }, [live, moment, shown, index]);

  // A placa balança quando chega a próxima parada.
  useEffect(() => {
    if (reduced || index < 0) return;
    sign.current?.animate(
      [{ rotate: '0deg' }, { rotate: '-1.9deg', offset: 0.18 }, { rotate: '1.3deg', offset: 0.42 }, { rotate: '-0.7deg', offset: 0.66 }, { rotate: '0.3deg', offset: 0.84 }, { rotate: '0deg' }],
      { duration: 1300, easing: 'ease-in-out' },
    );
  }, [moment.stop, reduced, index < 0]); // eslint-disable-line

  // Com o mouse, a porta também sobe puxando.
  const pull = useRef<number | null>(null);
  const onPull = {
    onPointerDown: (ev: PointerEvent<HTMLDivElement>) => {
      if (ev.pointerType !== 'mouse' || ev.button !== 0 || (ev.target as Element).closest('a, button')) return;
      pull.current = ev.clientY;
      ev.currentTarget.setPointerCapture(ev.pointerId);
    },
    onPointerMove: (ev: PointerEvent<HTMLDivElement>) => {
      if (pull.current === null) return;
      window.scrollBy({ top: (pull.current - ev.clientY) * 1.15, behavior: 'instant' });
      pull.current = ev.clientY;
    },
    onPointerUp: () => {
      if (pull.current === null) return;
      pull.current = null;
      if (engine.current.p > 0.16) goTo(0);
      else window.scrollTo({ top: 0, behavior: 'smooth' });
    },
  };

  const movix = useMemo(
    () => <Movix state={live.state} act={act} layout={stacked ? 'celular' : 'monitor'} target={target} passive />,
    [live.state, act, stacked, target],
  );
  const sale = live.state.sales.at(-1);
  const debtor = live.state.dialog?.kind === 'cobranca' ? findCustomer(live.state, live.state.dialog.customer) : undefined;
  const closed = index < 0;
  const { hero } = data;

  return (
    <section className="turno" id="inicio" ref={section} style={{ '--total': TOTAL } as CSSProperties} aria-label="Um dia no caixa com o Movix">
      <span className="ancora" id="percurso" style={{ '--p': SPANS[0].start + 0.3 } as CSSProperties} />
      <span className="ancora" id="caixa-demo" style={{ '--p': SPANS[STOP_FIRST[1]].start + 0.4 } as CSSProperties} />
      <div className="palco" data-lado={side} data-tomada={moment.shot} data-fechada={closed || undefined}>
        <div className="cena" ref={box}>
          <Scene
            props={live.props} moving={moving} canMoving={ahead && moment.id === 'atacado-2'} target={closed ? undefined : target} onTarget={(id) => act(null, id)} scan={scan} small={stacked}
            zoom={(SCREEN.w * unit) / LOGICAL.w} back={back} people={people} front={front}
          >
            {stacked ? <MiniScreen state={live.state} /> : movix}
          </Scene>
          <div className="vinheta" />
          {live.props.paper && (
            <div className="mao" key={`${moment.id}-papel`} aria-hidden="true">
              {live.props.paper === 'venda' && sale ? <Receipt sale={sale} /> : <KitchenTicket />}
            </div>
          )}
          {live.props.phone && (
            <Phone className="na-mao" name={debtor?.name ?? 'Seu Zé do Bar'} initials="SZ" time={moment.time} message={chargeMessage(debtor?.name ?? 'Seu Zé do Bar', debtor?.debt ?? 177.76)} />
          )}
          <div className="penumbra" ref={dusk} />
          {cut > 0 && <i className="corte" key={cut} />}
        </div>

        <div className="placa" ref={sign} inert={closed}>
          <i className="placa-corda" />
          <div aria-live="polite">
            <div className="placa-titulo">
              <span>{moment.time}</span>
              <h2>{moment.title}</h2>
            </div>
            <p>{moment.text}</p>
          </div>
          <button type="button" className="placa-acao" onClick={next}>
            <span>{moment.action}</span>
            <ArrowRight size={19} strokeWidth={2.6} aria-hidden="true" />
          </button>
          <small className="placa-dica">{mine ? 'Mexa à vontade. O botão volta para o roteiro.' : /^(seguir|orcamento)$/.test(moment.target) ? 'Clique no botão ou role a página.' : 'Clique no que está piscando ou role a página.'}</small>
        </div>

        {stacked && (
          <div className="movel">
            {live.props.off ? (
              <div className="movel-fim">
                <a className="botao botao-amarelo" href="#orcamento">{moment.action}</a>
                <button type="button" className="botao botao-linha" onClick={onTakeOver}><Keyboard size={19} aria-hidden="true" />Assumir o caixa</button>
              </div>
            ) : movix}
          </div>
        )}

        <nav className="linha" aria-label="Paradas do dia" inert={closed}>
          <ol>
            {STOPS.map((stop, i) => {
              const first = STOP_FIRST[i];
              const size = stop.beats.length;
              const fill = clamp((shown - first + 1) / size, 0, 1);
              return (
                <li key={stop.id} style={{ '--f': closed ? 0 : fill } as CSSProperties}>
                  <button type="button" aria-current={i === moment.stop ? 'step' : undefined} onClick={() => goTo(first)}><small>{stop.time}</small>{stop.label}</button>
                </li>
              );
            })}
          </ol>
          <button type="button" className="linha-livre" onClick={onTakeOver}><Keyboard size={16} aria-hidden="true" />Assumir o caixa</button>
          <a href="#planos">Pular para os planos<ArrowDown size={15} aria-hidden="true" /></a>
        </nav>

        <div className="porta" ref={door} inert={!closed} {...onPull}>
          <div className="porta-letra"><h1>{hero.titleBefore} {hero.titleHighlight} {hero.titleAfter}</h1></div>
          <div className="porta-barra">
            <p>{hero.lead}</p>
            <small aria-hidden="true">Role ou puxe para cima</small>
            <div>
              <button type="button" className="botao botao-preto" onClick={() => goTo(0)}><ArrowUp size={19} strokeWidth={2.6} aria-hidden="true" />Levantar a porta</button>
              <a className="botao botao-linha" href="#orcamento">Pedir orçamento</a>
            </div>
          </div>
        </div>
      </div>
    </section>
  );
}

/** No celular o Movix de verdade fica embaixo da cena; o monitor mostra só o total. */
function MiniScreen({ state }: { state: State }) {
  const total = state.dialog?.kind === 'pagamento' ? chargeTotal(state) : cartTotal(state);
  const text = state.screen === 'painel' ? 'Painel' : state.screen === 'clientes' ? 'Clientes' : money(total);
  return (
    <div className="mini" data-escuro={state.dark || undefined}>
      <b>{STORE.initials}</b>
      <span>{state.open ? 'Caixa 1 aberto' : 'Caixa fechado'}</span>
      <strong>{text}</strong>
    </div>
  );
}
