import { useState, useMemo, useCallback, useEffect, useRef } from 'react';
import {
  Barcode,
  CheckCircle2,
  ClipboardList,
  LayoutDashboard,
  MessageCircle,
  Minus,
  Package,
  Plus,
  RotateCcw,
  ShieldAlert,
  ShoppingCart,
  Trash2,
  Users,
} from 'lucide-react';
import type { SiteContact, SiteDemo } from '../types/site';
import { buildWhatsappUrl, formatBrl, parseBrNumber } from '../utils/siteData';
import { MovixMark } from './MovixLogo';

interface InteractivePosSandboxProps {
  demo: SiteDemo;
  contact: SiteContact;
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

export function InteractivePosSandbox({ demo, contact }: InteractivePosSandboxProps) {
  const firstProdRef = useRef<HTMLButtonElement | null>(null);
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
  const [saleState, setSaleState] = useState<'idle' | 'auth' | 'done'>('idle');
  const [quickDemoAdded, setQuickDemoAdded] = useState(false);
  const [scanPulse, setScanPulse] = useState(false);

  const triggerScanPulse = () => {
    setScanPulse(true);
    window.setTimeout(() => setScanPulse(false), 380);
  };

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
    triggerScanPulse();
    setFlashedProduct(prod.name);
    window.setTimeout(() => setFlashedProduct(null), 240);
  };

  const simulateQuickScan = () => {
    if (saleState !== 'idle') setSaleState('idle');
    const name = 'Coca-Cola Lata 350ml (base 3.600+)';
    setCart((prev) => {
      const existing = prev.find((l) => l.name === name);
      if (existing) {
        return prev.map((l) => (l.name === name ? { ...l, qty: l.qty + 1 } : l));
      }
      return [...prev, { name, price: 5.5, qty: 1, isKg: false }];
    });
    triggerScanPulse();
    setQuickDemoAdded(true);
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
      setSaleState('auth');
    } else {
      setSaleState('done');
    }
  }, [cart.length, cartTotal, customerDebt, customerLimit, method, saleState]);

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
    <section id="caixa-demo" className="mx-section mx-section-stone" aria-labelledby="t-demo">
      <div className="mx-wrap">
        <div className="mx-sec-head mx-sec-head-center">
          <span className="mx-kicker">
            <span className="mx-kicker-dot" aria-hidden="true" />
            <span>{demo.eyebrow || 'Experimente agora'}</span>
          </span>
          <h2 id="t-demo">{demo.title}</h2>
          <p>{demo.intro}</p>
        </div>

        {/* Janela autêntica do Movix 2.18 */}
        <div className="mx-app-window">
          <div className="mx-app-chrome">
            <span className="mx-app-dots" aria-hidden="true">
              <i />
              <i />
              <i />
            </span>
            <span>Movix 2.18 · Minha Loja — Caixa 1 aberto</span>
            <span className="mx-app-status">
              <span className="mx-app-live" aria-hidden="true" />
              <span>Offline pronto</span>
            </span>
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
                    <span><LayoutDashboard size={14} /> Painel</span>
                    <kbd className="mx-kbd mx-kbd-dark">F1</kbd>
                  </li>
                  <li className="is-active">
                    <span><ShoppingCart size={14} /> Caixa</span>
                    <kbd className="mx-kbd">F2</kbd>
                  </li>
                  <li>
                    <span><ClipboardList size={14} /> Pedidos</span>
                    <kbd className="mx-kbd mx-kbd-dark">F3</kbd>
                  </li>
                  <li>
                    <span><Users size={14} /> Clientes</span>
                    <kbd className="mx-kbd mx-kbd-dark">F10</kbd>
                  </li>
                  <li>
                    <span><Package size={14} /> Estoque</span>
                    <kbd className="mx-kbd mx-kbd-dark">F6</kbd>
                  </li>
                </ul>
              </div>
              <div className="mx-app-side-foot">Movix v2.18.0 · Brantec</div>
            </aside>

            <div className="mx-app-main">
              <div className={`mx-scan-bar ${scanPulse ? 'is-pulsing' : ''}`}>
                <span className="mx-scan-bar-left">
                  <Barcode size={18} aria-hidden="true" />
                  <span>
                    {quickDemoAdded
                      ? 'Código 7894900011517 encontrado na base de 3.600+ produtos e lançado na venda.'
                      : 'Bipe um código de barras ou clique nos produtos abaixo para montar a venda'}
                  </span>
                </span>
                <button
                  type="button"
                  className="mx-btn mx-btn-sm mx-btn-sign"
                  onClick={simulateQuickScan}
                >
                  <Barcode size={15} aria-hidden="true" />
                  <span>Simular bip de código novo (2.18)</span>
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
                          <span>Itens por kg entram por peso; 6+ latas viram preço de atacado automaticamente.</span>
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
                                  <strong className="mx-num" style={{ fontSize: '0.86rem', minWidth: 62, textAlign: 'right' }}>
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
                          <span className="mx-pos-total-val mx-num">{formatBrl(cartTotal)}</span>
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
                          onClick={() => setSaleState('done')}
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
                    <div className="mx-receipt-slip" aria-live="polite">
                      <div className="mx-receipt-slip-head">
                        <CheckCircle2 size={24} color="var(--success)" />
                        <div>
                          <strong style={{ display: 'block' }}>Venda concluída</strong>
                          <span style={{ fontSize: '0.8rem', color: 'var(--ink-2)' }}>
                            Comprovante pronto · {methodSummary[method]}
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
                        <span style={{ fontWeight: 700, fontSize: '0.9rem' }}>Total recebido</span>
                        <strong className="mx-num" style={{ fontSize: '1.25rem' }}>
                          {formatBrl(cartTotal)}
                        </strong>
                      </div>

                      <div style={{ display: 'flex', gap: 8, flexWrap: 'wrap', paddingTop: 4 }}>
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
            </div>
          </div>
        </div>
      </div>
    </section>
  );
}
