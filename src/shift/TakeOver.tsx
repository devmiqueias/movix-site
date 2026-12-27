// "Assumir o caixa": o Movix de demonstração em tela cheia, livre, com os atalhos de teclado do sistema.
import { useCallback, useEffect, useReducer, useRef } from 'react';
import { Monitor, X } from 'lucide-react';
import type { SiteContent } from '../types/site';
import { buildCatalog, buildCustomers, OWNER_PASSWORD } from '../movix/data.ts';
import { CustomerDisplayPanel, Movix } from '../movix/Movix.tsx';
import { initialState, reducer, visibleProducts, type Action, type PosMode, type Screen, type State } from '../movix/state.ts';
import { play } from './sound.ts';

const SCREENS: Record<string, Screen> = { F1: 'painel', F2: 'caixa', F3: 'pedidos', F6: 'estoque', F10: 'clientes' };
const MODES: { id: PosMode; label: string }[] = [
  { id: 'meio', label: 'Meio a meio' },
  { id: 'destaque', label: 'Destaque' },
  { id: 'classico', label: 'Clássico' },
];
const two = (n: number) => String(n).padStart(2, '0');
const clock = () => `${two(new Date().getHours())}:${two(new Date().getMinutes())}`;

function start(data: SiteContent): State {
  const now = new Date();
  return initialState({
    catalog: buildCatalog(data.demo),
    customers: buildCustomers(data.demo),
    posMode: 'meio',
    customerDisplay: false,
    dialog: { kind: 'abrir', value: '150,00' },
    clock: clock(),
    day: `${two(now.getDate())}/${two(now.getMonth() + 1)}/${now.getFullYear()}`,
  });
}

/** O que o Enter confirma em cada janela. */
function enter(s: State): Action | null {
  if (s.auth) return { t: 'autorizar' };
  switch (s.dialog?.kind) {
    case 'abrir': return { t: 'abrir' };
    case 'pagamento': return { t: 'confirmar' };
    case 'pesagem': return { t: 'lancar' };
    case 'comprovante': return { t: 'fechar-janela' };
    case 'fechar': return { t: 'confirmar-fechamento' };
    default: return null;
  }
}

export function TakeOver({ data, open, onClose }: { data: SiteContent; open: boolean; onClose: () => void }) {
  const dialog = useRef<HTMLDialogElement>(null);
  const [state, dispatch] = useReducer(reducer, data, start);
  const latest = useRef(state);
  latest.current = state;

  const act = useCallback((action: Action | null) => {
    if (!action) return;
    if (action.t === 'bipar' || action.t === 'lancar') play('bip');
    if (action.t === 'confirmar' || action.t === 'autorizar') play('gaveta');
    dispatch(action);
  }, []);

  useEffect(() => {
    const el = dialog.current!;
    if (open && !el.open) {
      dispatch({ t: 'hora', value: clock() });
      el.showModal();
    } else if (!open && el.open) el.close();
    if (!open) return;
    const timer = setInterval(() => dispatch({ t: 'hora', value: clock() }), 15000);
    return () => clearInterval(timer);
  }, [open]);

  // Como no balcão: o campo certo já espera pela digitação (no celular isso abriria o teclado por cima da tela).
  const focusField = useCallback(() => {
    if (!window.matchMedia('(pointer: fine)').matches) return;
    const el = dialog.current!;
    const box = el.querySelector('.m-auth') ?? el.querySelector('.m-window') ?? el.querySelector('.m-search');
    (box?.querySelector<HTMLElement>('input[type=password]') ?? box?.querySelector<HTMLElement>('input:not([type=range])') ?? box?.querySelector<HTMLElement>('footer .is-dark'))?.focus();
  }, []);
  const locked = !!state.auth;
  useEffect(() => {
    if (locked) dispatch({ t: 'senha-usuario', value: 'rosa' });
    if (open) focusField();
  }, [open, focusField, state.screen, state.dialog?.kind, locked]);

  useEffect(() => {
    if (!open) return;
    const onKey = (ev: KeyboardEvent) => {
      const s = latest.current;
      const tag = (ev.target as HTMLElement).tagName;
      const go = (action: Action) => {
        ev.preventDefault();
        act(action);
      };
      if (SCREENS[ev.key]) return go({ t: 'ir', screen: SCREENS[ev.key] });
      if (ev.key === 'F7') return go({ t: 'preco' });
      if (ev.key === 'F8') return go(s.open ? { t: 'fechar-caixa' } : { t: 'abrir-valor', value: '150,00' });
      if (ev.key === 'F9') return go(s.dialog?.kind === 'pagamento' ? { t: 'confirmar' } : { t: 'finalizar' });
      if (ev.key === 'Escape' && (s.dialog || s.auth)) return go({ t: 'fechar-janela' });
      if (ev.key === 'Enter' && tag !== 'BUTTON') {
        const action = enter(s);
        if (action) return go(action);
        const [first] = s.screen === 'caixa' && s.query.trim() ? visibleProducts(s) : [];
        if (first) return go({ t: 'bipar', id: first.id });
      }
    };
    window.addEventListener('keydown', onKey);
    return () => window.removeEventListener('keydown', onKey);
  }, [open, act]);

  return (
    <dialog
      ref={dialog} className="assumir" aria-label="Caixa de demonstração do Movix" onClose={onClose}
      onCancel={(ev) => {
        ev.preventDefault();
        if (!latest.current.dialog && !latest.current.auth) onClose();
      }}
    >
      {open && (
        <>
          <div className="assumir-faixa">
            <span><b>O caixa é seu.</b> <span className="assumir-mais">Senha da Rosa: {OWNER_PASSWORD}. Nada sai deste site.</span></span>
            <div className="assumir-controles">
              <div className="assumir-modos" role="group" aria-label="Aparência do Caixa">
                {MODES.map((m) => (
                  <button key={m.id} type="button" className="assumir-opt" aria-pressed={state.posMode === m.id} onClick={() => act({ t: 'modo-caixa', mode: m.id })}>
                    {m.label}
                  </button>
                ))}
              </div>
              <button type="button" className="assumir-opt assumir-fregues-btn" aria-pressed={state.customerDisplay} onClick={() => act({ t: 'tela-fregues' })}>
                <Monitor size={15} aria-hidden="true" />
                <span>Tela do freguês</span>
              </button>
              <button type="button" className="assumir-sair" onClick={onClose}>Devolver o caixa<X size={17} aria-hidden="true" /></button>
            </div>
          </div>
          {/* Clique de mouse (detail > 0) devolve o foco à busca; quem navega pelo teclado fica onde está. */}
          <div className={`assumir-caixa${state.customerDisplay ? ' tem-fregues' : ''}`} onClick={(ev) => ev.detail > 0 && !(ev.target as HTMLElement).closest('input') && !latest.current.dialog && focusField()}>
            <Movix state={state} act={act} layout="cheia" />
            {state.customerDisplay && <CustomerDisplayPanel state={state} />}
          </div>
        </>
      )}
    </dialog>
  );
}
