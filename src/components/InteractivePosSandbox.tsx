import {
  useState,
  useMemo,
  useCallback,
  useEffect,
  useRef,
  type PointerEvent as ReactPointerEvent,
} from 'react';
import {
  Barcode,
  CheckCircle2,
  ClipboardList,
  LayoutDashboard,
  Maximize2,
  MessageCircle,
  Minimize2,
  Minus,
  Package,
  Plus,
  Printer,
  RotateCcw,
  ShieldAlert,
  ShoppingCart,
  Sparkles,
  Trash2,
  Users,
  Volume2,
  VolumeX,
  X,
} from 'lucide-react';
import type { SiteContact, SiteDemo } from '../types/site';
import { buildWhatsappUrl, formatBrl, parseBrNumber } from '../utils/siteData';
import { acquireBodyScrollLock } from '../utils/scrollLock';
import { useScrollCamera } from '../hooks/useScrollCamera';
import { MovixMark } from './MovixLogo';

interface InteractivePosSandboxProps {
  demo: SiteDemo;
  contact: SiteContact;
  launchNonce?: number;
}

type PaymentMethod = 'PIX' | 'DINHEIRO' | 'CARTAO' | 'FIADO';

interface CartLine {
  name: string;
  price: number;
  wholesalePrice?: number;
  wholesaleMin?: number;
  qty: number;
  isKg: boolean;
}

function suggestedCashNote(total: number): number {
  const notes = [10, 20, 50, 100, 200];
  return notes.find((n) => n >= total) || Math.ceil(total / 50) * 50;
}

function playBeep(kind: 'scan' | 'sale' | 'alert') {
  if (typeof window === 'undefined') return;
  const AudioCtx =
    window.AudioContext ||
    (window as unknown as { webkitAudioContext?: typeof AudioContext }).webkitAudioContext;
  if (!AudioCtx) return;
  try {
    const ctx = new AudioCtx();
    const osc = ctx.createOscillator();
    const gain = ctx.createGain();
    osc.connect(gain);
    gain.connect(ctx.destination);
    const now = ctx.currentTime;

    if (kind === 'scan') {
      osc.type = 'sine';
      osc.frequency.setValueAtTime(1760, now);
      gain.gain.setValueAtTime(0.035, now);
      gain.gain.exponentialRampToValueAtTime(0.0001, now + 0.075);
      osc.start(now);
      osc.stop(now + 0.08);
    } else if (kind === 'sale') {
      osc.type = 'triangle';
      osc.frequency.setValueAtTime(880, now);
      osc.frequency.setValueAtTime(1318.5, now + 0.08);
      gain.gain.setValueAtTime(0.04, now);
      gain.gain.exponentialRampToValueAtTime(0.0001, now + 0.24);
      osc.start(now);
      osc.stop(now + 0.25);
    } else {
      osc.type = 'sawtooth';
      osc.frequency.setValueAtTime(340, now);
      gain.gain.setValueAtTime(0.03, now);
      gain.gain.exponentialRampToValueAtTime(0.0001, now + 0.16);
      osc.start(now);
      osc.stop(now + 0.17);
    }
    window.setTimeout(() => ctx.close().catch(() => {}), 350);
  } catch {
    /* ignore audio errors */
  }
}

export function InteractivePosSandbox({
  demo,
  contact,
  launchNonce = 0,
}: InteractivePosSandboxProps) {
  const sectionRef = useRef<HTMLElement | null>(null);
  const firstProdRef = useRef<HTMLButtonElement | null>(null);
  const stageCameraRef = useScrollCamera<HTMLDivElement>();

  const customerDebt = useMemo(() => parseBrNumber(demo.customerDebt), [demo.customerDebt]);
  const customerLimit = useMemo(() => parseBrNumber(demo.customerLimit), [demo.customerLimit]);

  const baseProducts = useMemo(
    () =>
      demo.products.map((p, index) => {
        const isKg = /^kg$/i.test(p.unit || '');
        const price = parseBrNumber(p.price);
        const hasWholesale = index === 0 && !isKg;
        return {
          id: `prod-${index}`,
          name: p.name,
          price,
          priceDisplay: p.price,
          wholesalePrice: hasWholesale ? Math.round(price * 0.88 * 100) / 100 : undefined,
          wholesaleMin: hasWholesale ? 6 : undefined,
          isKg,
          unitLabel: isKg ? 'kg' : 'un',
          step: isKg ? 0.25 : 1,
        };
      }),
    [demo.products],
  );

  const [cart, setCart] = useState<CartLine[]>([]);
  const [method, setMethod] = useState<PaymentMethod>('PIX');
  const [flashedProduct, setFlashedProduct] = useState<string | null>(null);
  const [saleState, setSaleState] = useState<'idle' | 'quick' | 'auth' | 'done'>('idle');
  const [quickDemoAdded, setQuickDemoAdded] = useState(false);
  const [quickPrice, setQuickPrice] = useState('5,50');
  const [scanPulse, setScanPulse] = useState(false);
  const [totalPop, setTotalPop] = useState(false);
  const [isImmersive, setIsImmersive] = useState(false);
  const [soundOn, setSoundOn] = useState(true);

  const triggerScanPulse = useCallback(
    (beepKind: 'scan' | 'sale' | 'alert' = 'scan') => {
      setScanPulse(true);
      setTotalPop(true);
      if (soundOn) playBeep(beepKind);
      window.setTimeout(() => setScanPulse(false), 520);
      window.setTimeout(() => setTotalPop(false), 260);
    },
    [soundOn],
  );

  // Quando o usuário clica em "Experimentar o caixa em 3D" ou "Testar o sistema"
  useEffect(() => {
    if (!launchNonce) return;
    sectionRef.current?.scrollIntoView({ behavior: 'smooth', block: 'center' });
    setIsImmersive(true);
    setScanPulse(true);
    const t1 = window.setTimeout(() => setScanPulse(false), 700);
    const t2 = window.setTimeout(() => {
      firstProdRef.current?.focus({ preventScroll: true });
    }, 320);
    return () => {
      window.clearTimeout(t1);
      window.clearTimeout(t2);
    };
  }, [launchNonce]);

  // Trava scroll e fecha com Escape no Modo Balcão 3D Imersivo
  useEffect(() => {
    if (!isImmersive) return;
    const release = acquireBodyScrollLock();
    const onKey = (e: KeyboardEvent) => {
      if (e.key === 'Escape') {
        if (saleState === 'quick') {
          setSaleState('idle');
        } else {
          setIsImmersive(false);
        }
      }
    };
    window.addEventListener('keydown', onKey);
    return () => {
      release();
      window.removeEventListener('keydown', onKey);
    };
  }, [isImmersive, saleState]);

  const effectiveUnitPrice = (line: CartLine) =>
    line.wholesalePrice && line.wholesaleMin && line.qty >= line.wholesaleMin
      ? line.wholesalePrice
      : line.price;

  const cartTotal = useMemo(
    () =>
      cart.reduce(
        (acc, item) => acc + Math.round(effectiveUnitPrice(item) * item.qty * 100) / 100,
        0,
      ),
    [cart],
  );

  const projectedDebt = customerDebt + (method === 'FIADO' ? cartTotal : 0);
  const fiadoOverLimit = method === 'FIADO' && projectedDebt > customerLimit;
  const debtPercent = Math.min(100, Math.round((projectedDebt / Math.max(1, customerLimit)) * 100));

  const cashNote = suggestedCashNote(cartTotal);
  const cashChange = Math.max(0, cashNote - cartTotal);

  const addProduct = (prod: (typeof baseProducts)[number]) => {
    if (saleState !== 'idle') setSaleState('idle');
    setCart((prev) => {
      const existing = prev.find((l) => l.name === prod.name);
      if (existing) {
        return prev.map((l) =>
          l.name === prod.name
            ? { ...l, qty: Math.round((l.qty + prod.step) * 1000) / 1000 }
            : l,
        );
      }
      return [
        ...prev,
        {
          name: prod.name,
          price: prod.price,
          wholesalePrice: prod.wholesalePrice,
          wholesaleMin: prod.wholesaleMin,
          qty: prod.step,
          isKg: prod.isKg,
        },
      ];
    });
    triggerScanPulse('scan');
    setFlashedProduct(prod.name);
    window.setTimeout(() => setFlashedProduct(null), 260);
  };

  const openQuickScanModal = () => {
    triggerScanPulse('scan');
    setSaleState('quick');
  };

  const confirmQuickRegister = () => {
    const parsedPrice = Math.max(0.5, parseBrNumber(quickPrice) || 5.5);
    const name = 'Coca-Cola Lata 350ml';
    setCart((prev) => {
      const existing = prev.find((l) => l.name === name);
      if (existing) {
        return prev.map((l) => (l.name === name ? { ...l, qty: l.qty + 1, price: parsedPrice } : l));
      }
      return [...prev, { name, price: parsedPrice, qty: 1, isKg: false }];
    });
    setQuickDemoAdded(true);
    setSaleState('idle');
    triggerScanPulse('sale');
  };

  const updateLineQty = (name: string, delta: number) => {
    setCart((prev) =>
      prev
        .map((l) =>
          l.name === name ? { ...l, qty: Math.round((l.qty + delta) * 1000) / 1000 } : l,
        )
        .filter((l) => l.qty > 0.001),
    );
  };

  const resetSale = () => {
    setCart([]);
    setSaleState('idle');
    setQuickDemoAdded(false);
    requestAnimationFrame(() => firstProdRef.current?.focus({ preventScroll: true }));
  };

  const finishSale = useCallback(() => {
    if (cart.length === 0 || saleState !== 'idle') return;
    if (method === 'FIADO' && customerDebt + cartTotal > customerLimit) {
      if (soundOn) playBeep('alert');
      setSaleState('auth');
    } else {
      if (soundOn) playBeep('sale');
      setSaleState('done');
    }
  }, [cart.length, cartTotal, customerDebt, customerLimit, method, saleState, soundOn]);

  useEffect(() => {
    const onKeyDown = (e: KeyboardEvent) => {
      if (e.key === 'F9' && cart.length > 0 && saleState === 'idle') {
        e.preventDefault();
        finishSale();
      }
    };
    window.addEventListener('keydown', onKeyDown);
    return () => window.removeEventListener('keydown', onKeyDown);
  }, [cart.length, saleState, finishSale]);

  const handleStagePointerMove = (e: ReactPointerEvent<HTMLDivElement>) => {
    if (e.pointerType === 'touch') return;
    const el = stageCameraRef.current;
    if (!el) return;
    const rect = el.getBoundingClientRect();
    if (rect.width <= 0 || rect.height <= 0) return;
    const sx = Math.round(((e.clientX - rect.left) / rect.width) * 100);
    const sy = Math.round(((e.clientY - rect.top) / rect.height) * 100);
    el.style.setProperty('--spot-x', `${sx}%`);
    el.style.setProperty('--spot-y', `${sy}%`);
  };

  const handleStagePointerLeave = () => {
    const el = stageCameraRef.current;
    if (!el) return;
    el.style.setProperty('--spot-x', '50%');
    el.style.setProperty('--spot-y', '35%');
  };

  const methodSummary: Record<PaymentMethod, string> = {
    PIX: 'no PIX',
    DINHEIRO: `em dinheiro (troco de ${formatBrl(cashChange)})`,
    CARTAO: 'no cartão',
    FIADO: `no crediário de ${demo.customer}`,
  };

  const waDemoUrl = buildWhatsappUrl(
    contact.whatsapp,
    'Testei a demonstração do caixa no site e quero ver o Movix com os produtos da minha loja.',
  );

  return (
    <section
      ref={sectionRef}
      id="caixa-demo"
      className={`mx-section mx-section-stone ${isImmersive ? 'is-sim-immersive' : ''}`}
      aria-labelledby="t-demo"
    >
      <div className="mx-wrap">
        <div className="mx-sec-head mx-sec-head-center">
          <span className="mx-kicker">
            <span className="mx-kicker-dot" aria-hidden="true" />
            <span>{demo.eyebrow || 'Experimente agora'}</span>
          </span>
          <h2 id="t-demo">{demo.title}</h2>
          <p>{demo.intro}</p>
          <div style={{ marginTop: 14, display: 'flex', justifyContent: 'center', gap: 10, flexWrap: 'wrap' }}>
            <button
              type="button"
              className="mx-btn mx-btn-sm mx-btn-ink"
              onClick={() => {
                setIsImmersive(true);
                triggerScanPulse('scan');
              }}
            >
              <Sparkles size={14} aria-hidden="true" />
              <span>Abrir em Modo Balcão 3D</span>
            </button>
          </div>
        </div>

        {/* Backdrop cinematográfico quando em Modo Balcão 3D Imersivo */}
        {isImmersive && (
          <div
            className="mx-sim-backdrop"
            aria-hidden="true"
            onClick={() => setIsImmersive(false)}
          />
        )}

        {/* Palco 3D do Terminal PDV */}
        <div
          ref={stageCameraRef}
          className={`mx-sim-stage ${isImmersive ? 'is-immersive' : ''}`}
          onPointerMove={handleStagePointerMove}
          onPointerLeave={handleStagePointerLeave}
          role={isImmersive ? 'dialog' : undefined}
          aria-modal={isImmersive ? true : undefined}
          aria-label={isImmersive ? 'Simulador 3D imersivo do caixa Movix' : undefined}
        >
          {isImmersive && (
            <div className="mx-sim-hud">
              <div className="mx-sim-hud-badge">
                <span className="mx-app-live" aria-hidden="true" />
                <span>Modo Balcão 3D · Simulação interativa ao vivo</span>
              </div>
              <button
                type="button"
                className="mx-btn mx-btn-sm mx-btn-outline-light"
                onClick={() => setIsImmersive(false)}
              >
                <X size={14} aria-hidden="true" />
                <span>Sair do modo 3D (Esc)</span>
              </button>
            </div>
          )}

          <div className="mx-sim-chassis">
            <div className="mx-sim-ambient-light" aria-hidden="true" />

            <div className="mx-app-window">
              <div className="mx-app-chrome">
                <span className="mx-app-dots" aria-hidden="true">
                  <i />
                  <i />
                  <i />
                </span>
                <span className="mx-app-chrome-title">Movix PDV · Minha Loja — Caixa 1</span>
                <div className="mx-app-chrome-actions">
                  <span className="mx-app-status">
                    <span className="mx-app-live" aria-hidden="true" />
                    <span>Offline pronto</span>
                  </span>
                  <button
                    type="button"
                    className="mx-chrome-btn"
                    onClick={() => setSoundOn((s) => !s)}
                    title={soundOn ? 'Silenciar bip do leitor' : 'Ativar bip do leitor'}
                    aria-label={soundOn ? 'Silenciar bip do leitor' : 'Ativar bip do leitor'}
                  >
                    {soundOn ? <Volume2 size={14} /> : <VolumeX size={14} />}
                  </button>
                  <button
                    type="button"
                    className="mx-chrome-btn"
                    onClick={() => setIsImmersive((v) => !v)}
                    title={isImmersive ? 'Minimizar modo 3D' : 'Expandir para Modo Balcão 3D'}
                    aria-label={isImmersive ? 'Minimizar modo 3D' : 'Expandir para Modo Balcão 3D'}
                  >
                    {isImmersive ? <Minimize2 size={14} /> : <Maximize2 size={14} />}
                  </button>
                </div>
              </div>

              <div className="mx-app-body">
                <aside className="mx-app-sidebar" aria-hidden="true">
                  <div>
                    <div className="mx-app-side-brand">
                      <MovixMark size={26} />
                      <div>
                        <strong>Minha Loja</strong>
                        <span>Operador: Rosa</span>
                      </div>
                    </div>
                    <ul className="mx-app-side-nav">
                      <li>
                        <span>
                          <LayoutDashboard size={14} /> Painel
                        </span>
                        <kbd className="mx-kbd mx-kbd-dark">F1</kbd>
                      </li>
                      <li className="is-active">
                        <span>
                          <ShoppingCart size={14} /> Caixa
                        </span>
                        <kbd className="mx-kbd">F2</kbd>
                      </li>
                      <li>
                        <span>
                          <ClipboardList size={14} /> Pedidos
                        </span>
                        <kbd className="mx-kbd mx-kbd-dark">F3</kbd>
                      </li>
                      <li>
                        <span>
                          <Users size={14} /> Clientes
                        </span>
                        <kbd className="mx-kbd mx-kbd-dark">F10</kbd>
                      </li>
                      <li>
                        <span>
                          <Package size={14} /> Estoque
                        </span>
                        <kbd className="mx-kbd mx-kbd-dark">F6</kbd>
                      </li>
                    </ul>
                  </div>
                  <div className="mx-app-side-foot">Movix PDV · Brantec</div>
                </aside>

                <div className="mx-app-main">
                  <div className={`mx-scan-bar ${scanPulse ? 'is-pulsing' : ''}`}>
                    <span className="mx-scan-laser" aria-hidden="true" />
                    <span className="mx-scan-bar-left">
                      <Barcode size={18} aria-hidden="true" />
                      <span>
                        {quickDemoAdded
                          ? 'Código 7894900011517 cadastrado na hora pela base de 3.600+ produtos e lançado na venda.'
                          : 'Bipe um código de barras ou clique nos produtos abaixo para montar a venda'}
                      </span>
                    </span>
                    <button
                      type="button"
                      className="mx-btn mx-btn-sm mx-btn-sign"
                      onClick={openQuickScanModal}
                    >
                      <Barcode size={15} aria-hidden="true" />
                      <span>Simular bip de código novo</span>
                    </button>
                  </div>

                  <div className="mx-pos-grid">
                    <div className="mx-pos-products" role="group" aria-label="Produtos da demonstração">
                      {baseProducts.map((prod, idx) => (
                        <button
                          key={prod.id}
                          ref={idx === 0 ? firstProdRef : undefined}
                          type="button"
                          className="mx-pos-prod"
                          data-flash={flashedProduct === prod.name ? 'true' : 'false'}
                          onClick={() => addProduct(prod)}
                        >
                          <div className="mx-pos-prod-head">
                            <span className={prod.isKg ? 'mx-chip-mini mx-chip-mini-sign' : 'mx-chip-mini'}>
                              {prod.isKg ? 'Balança · kg' : 'Unidade'}
                            </span>
                            <Plus size={15} aria-hidden="true" />
                          </div>
                          <div className="mx-pos-prod-name">{prod.name}</div>
                          <div>
                            <div className="mx-pos-prod-price mx-num">
                              R$ {prod.priceDisplay}
                              <small>/{prod.unitLabel}</small>
                            </div>
                            {prod.wholesalePrice && prod.wholesaleMin && (
                              <div className="mx-pos-prod-wholesale mx-num">
                                Atacado {prod.wholesaleMin}+: {formatBrl(prod.wholesalePrice)}
                              </div>
                            )}
                          </div>
                        </button>
                      ))}
                    </div>

                    <div className="mx-pos-cart">
                      {saleState === 'idle' && (
                        <>
                          <div className="mx-pos-cart-head">
                            <h3>
                              <ShoppingCart size={16} aria-hidden="true" />
                              <span>Venda atual</span>
                            </h3>
                            {cart.length > 0 && (
                              <button
                                type="button"
                                className="mx-btn mx-btn-sm mx-btn-ghost"
                                onClick={resetSale}
                              >
                                <Trash2 size={14} aria-hidden="true" />
                                <span>Limpar</span>
                              </button>
                            )}
                          </div>

                          {cart.length === 0 ? (
                            <div className="mx-pos-empty">
                              <strong>Clique nos produtos ao lado para começar</strong>
                              <span>
                                Itens por kg entram por peso; 6+ latas viram preço de atacado automaticamente.
                              </span>
                            </div>
                          ) : (
                            <div className="mx-pos-lines">
                              {cart.map((line) => {
                                const unitPrice = effectiveUnitPrice(line);
                                const isWholesale = unitPrice < line.price;
                                return (
                                  <div key={line.name} className="mx-pos-line">
                                    <div className="mx-pos-line-info">
                                      <strong>{line.name}</strong>
                                      <span>
                                        {line.isKg
                                          ? `${line.qty.toLocaleString('pt-BR', { minimumFractionDigits: 3 })} kg`
                                          : `${line.qty}×`}{' '}
                                        · {formatBrl(unitPrice)}
                                        {isWholesale ? ' (atacado)' : ''}
                                      </span>
                                    </div>
                                    <div className="mx-pos-qty">
                                      <button
                                        type="button"
                                        aria-label={`Diminuir ${line.name}`}
                                        onClick={() => updateLineQty(line.name, line.isKg ? -0.25 : -1)}
                                      >
                                        <Minus size={12} />
                                      </button>
                                      <strong
                                        className="mx-num"
                                        style={{ fontSize: '0.86rem', minWidth: 62, textAlign: 'right' }}
                                      >
                                        {formatBrl(unitPrice * line.qty)}
                                      </strong>
                                      <button
                                        type="button"
                                        aria-label={`Aumentar ${line.name}`}
                                        onClick={() => updateLineQty(line.name, line.isKg ? 0.25 : 1)}
                                      >
                                        <Plus size={12} />
                                      </button>
                                    </div>
                                  </div>
                                );
                              })}
                            </div>
                          )}

                          <div className="mx-pos-total-board">
                            <div className="mx-pos-total-row">
                              <span className="mx-pos-total-label">Total</span>
                              <span
                                className={`mx-pos-total-val mx-num ${totalPop ? 'is-pop' : ''}`}
                              >
                                {formatBrl(cartTotal)}
                              </span>
                            </div>

                            <div className="mx-pay-tabs" role="group" aria-label="Forma de pagamento">
                              {(
                                [
                                  ['PIX', 'PIX'],
                                  ['DINHEIRO', 'Dinheiro'],
                                  ['CARTAO', 'Cartão'],
                                  ['FIADO', 'Crediário'],
                                ] as const
                              ).map(([val, lbl]) => (
                                <button
                                  key={val}
                                  type="button"
                                  className="mx-pay-tab"
                                  aria-pressed={method === val}
                                  onClick={() => setMethod(val)}
                                >
                                  {lbl}
                                </button>
                              ))}
                            </div>

                            {method === 'DINHEIRO' && cartTotal > 0 && (
                              <div className="mx-pay-info">
                                <div className="mx-pay-info-row">
                                  <span>Cliente pagou com {formatBrl(cashNote)}</span>
                                  <strong className="mx-num" style={{ color: 'var(--sign)' }}>
                                    Troco {formatBrl(cashChange)}
                                  </strong>
                                </div>
                              </div>
                            )}

                            {method === 'FIADO' && (
                              <div className="mx-pay-info">
                                <div className="mx-pay-info-row">
                                  <span>
                                    {demo.customer} · limite {formatBrl(customerLimit)}
                                  </span>
                                  <strong className="mx-num">{formatBrl(projectedDebt)}</strong>
                                </div>
                                <div className="mx-bar-track" aria-hidden="true">
                                  <div
                                    className={fiadoOverLimit ? 'mx-bar-fill is-warn' : 'mx-bar-fill'}
                                    style={{ width: `${debtPercent}%` }}
                                  />
                                </div>
                                <span style={{ color: fiadoOverLimit ? 'var(--sign)' : '#A1A1AA' }}>
                                  {fiadoOverLimit
                                    ? 'Ultrapassa o limite: o caixa pede a senha do administrador.'
                                    : `Saldo atual ${formatBrl(customerDebt)} · dentro do limite combinado.`}
                                </span>
                              </div>
                            )}

                            <button
                              type="button"
                              className="mx-pos-finish-btn"
                              disabled={cart.length === 0}
                              onClick={finishSale}
                            >
                              <CheckCircle2 size={17} aria-hidden="true" />
                              <span>Finalizar venda</span>
                              <kbd className="mx-kbd">F9</kbd>
                            </button>
                          </div>
                        </>
                      )}

                      {saleState === 'auth' && (
                        <div className="mx-receipt-slip">
                          <div className="mx-receipt-slip-head">
                            <ShieldAlert size={24} color="var(--danger)" />
                            <div>
                              <strong style={{ display: 'block' }}>Limite de crédito protegido</strong>
                              <span style={{ fontSize: '0.82rem', color: 'var(--ink-2)' }}>
                                Somente a senha do administrador libera acima do combinado.
                              </span>
                            </div>
                          </div>
                          <p style={{ fontSize: '0.88rem', color: 'var(--ink-2)' }}>
                            {demo.customer} passaria a dever{' '}
                            <strong>{formatBrl(customerDebt + cartTotal)}</strong> (limite de{' '}
                            <strong>{formatBrl(customerLimit)}</strong>).
                          </p>
                          <div style={{ display: 'flex', gap: 8, flexWrap: 'wrap' }}>
                            <button
                              type="button"
                              className="mx-btn mx-btn-sm mx-btn-ink"
                              onClick={() => {
                                if (soundOn) playBeep('sale');
                                setSaleState('done');
                              }}
                            >
                              Autorizar (simulação)
                            </button>
                            <button
                              type="button"
                              className="mx-btn mx-btn-sm mx-btn-outline"
                              onClick={() => setSaleState('idle')}
                            >
                              Voltar
                            </button>
                          </div>
                        </div>
                      )}

                      {saleState === 'done' && (
                        <div className="mx-printer-bay" aria-live="polite">
                          <div className="mx-printer-slot" aria-hidden="true">
                            <Printer size={13} />
                            <span>Impressora térmica 80mm · Cupom emitido</span>
                          </div>
                          <div className="mx-thermal-paper">
                            <div className="mx-receipt-slip-head">
                              <CheckCircle2 size={22} color="var(--success)" />
                              <div>
                                <strong style={{ display: 'block', color: '#111110' }}>
                                  Venda concluída
                                </strong>
                                <span style={{ fontSize: '0.78rem', color: '#52525A' }}>
                                  Pago {methodSummary[method]}
                                </span>
                              </div>
                            </div>

                            <ul className="mx-receipt-slip-items">
                              {cart.map((line) => {
                                const unitPrice = effectiveUnitPrice(line);
                                return (
                                  <li key={line.name}>
                                    <span>
                                      {line.isKg
                                        ? `${line.qty.toLocaleString('pt-BR', { minimumFractionDigits: 3 })}kg`
                                        : `${line.qty}×`}{' '}
                                      {line.name}
                                    </span>
                                    <strong className="mx-num">{formatBrl(unitPrice * line.qty)}</strong>
                                  </li>
                                );
                              })}
                            </ul>

                            <div className="mx-pos-total-row">
                              <span style={{ fontWeight: 700, fontSize: '0.86rem', color: '#52525A' }}>
                                Total recebido
                              </span>
                              <strong className="mx-num" style={{ fontSize: '1.22rem', color: '#111110' }}>
                                {formatBrl(cartTotal)}
                              </strong>
                            </div>
                          </div>

                          <div style={{ display: 'flex', gap: 8, flexWrap: 'wrap', paddingTop: 10 }}>
                            <a
                              href={waDemoUrl}
                              target="_blank"
                              rel="noopener noreferrer"
                              className="mx-btn mx-btn-sm mx-btn-ink"
                            >
                              <MessageCircle size={14} aria-hidden="true" />
                              <span>Ver na minha loja</span>
                            </a>
                            <button
                              type="button"
                              className="mx-btn mx-btn-sm mx-btn-outline"
                              onClick={resetSale}
                            >
                              <RotateCcw size={14} aria-hidden="true" />
                              <span>Nova venda</span>
                            </button>
                          </div>
                        </div>
                      )}
                    </div>
                  </div>

                  {/* Modal 3D de Cadastro Rápido sobre o PDV */}
                  {saleState === 'quick' && (
                    <div className="mx-quick-overlay" role="dialog" aria-label="Cadastro rápido no caixa">
                      <div className="mx-quick-card">
                        <div className="mx-quick-head">
                          <span className="mx-chip-mini mx-chip-mini-sign">
                            <Barcode size={12} aria-hidden="true" />
                            <span>Código 7894900011517</span>
                          </span>
                          <button
                            type="button"
                            className="mx-icon-btn"
                            style={{ width: 30, height: 30 }}
                            onClick={() => setSaleState('idle')}
                            aria-label="Fechar cadastro rápido"
                          >
                            <X size={14} />
                          </button>
                        </div>

                        <h3>Produto encontrado na base offline</h3>
                        <p>
                          Nome e categoria vieram preenchidos automaticamente. Informe o preço e lance
                          direto na venda sem sair do caixa.
                        </p>

                        <div className="mx-quick-fields">
                          <div className="mx-quick-field">
                            <label>Produto sugerido (base 3.600+)</label>
                            <input type="text" readOnly value="Coca-Cola Lata 350ml" />
                          </div>
                          <div className="mx-quick-field">
                            <label htmlFor="mx-quick-price">Preço de venda (R$)</label>
                            <input
                              id="mx-quick-price"
                              type="text"
                              inputMode="decimal"
                              value={quickPrice}
                              onChange={(e) => setQuickPrice(e.target.value)}
                            />
                          </div>
                        </div>

                        <div className="mx-quick-actions">
                          <button
                            type="button"
                            className="mx-btn mx-btn-sm mx-btn-sign"
                            onClick={confirmQuickRegister}
                          >
                            <CheckCircle2 size={15} aria-hidden="true" />
                            <span>Cadastrar e lançar na venda</span>
                          </button>
                          <button
                            type="button"
                            className="mx-btn mx-btn-sm mx-btn-outline"
                            onClick={() => setSaleState('idle')}
                          >
                            Cancelar
                          </button>
                        </div>
                      </div>
                    </div>
                  )}
                </div>
              </div>
            </div>

            <div className="mx-sim-desk-stand" aria-hidden="true" />
          </div>
        </div>
      </div>
    </section>
  );
}
