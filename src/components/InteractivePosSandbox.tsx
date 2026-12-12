import { useState, useMemo, useCallback, useEffect, useRef } from 'react';
import {
  Barcode,
  CheckCircle2,
  MessageCircle,
  Minus,
  Plus,
  RotateCcw,
  ShieldAlert,
  ShoppingCart,
  Trash2,
} from 'lucide-react';
import type { SiteContact, SiteDemo } from '../types/site';
import { buildWhatsappUrl, formatBrl, getWebpSrcSet, parseBrNumber } from '../utils/siteData';
import { useScrollCamera } from '../hooks/useScrollCamera';
import { PdvTerminal3D, type PdvReceiptData } from './3d/PdvTerminal3D';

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
  const cameraRef = useScrollCamera<HTMLElement>();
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
  const [scanNonce, setScanNonce] = useState(0);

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
    setScanNonce((n) => n + 1);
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
    setScanNonce((n) => n + 1);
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

  const methodShort: Record<PaymentMethod, string> = {
    PIX: 'PIX',
    DINHEIRO: 'Dinheiro',
    CARTAO: 'Cartão',
    FIADO: 'Crediário',
  };

  const waDemoUrl = buildWhatsappUrl(
    contact.whatsapp,
    'Testei a demonstração do caixa 3D no site e quero ver o Movix com os produtos da minha loja.',
  );

  const receiptData: PdvReceiptData | null =
    saleState === 'done'
      ? {
          storeName: 'MINHA LOJA · MOVIX 2.18',
          items: cart.map((line) => {
            const unitPrice = effectiveUnitPrice(line);
            return {
              name: line.name,
              qtyLabel: line.isKg
                ? `${line.qty.toLocaleString('pt-BR', { minimumFractionDigits: 3 })}kg`
                : `${line.qty}×`,
              subtotal: formatBrl(unitPrice * line.qty),
            };
          }),
          total: formatBrl(cartTotal),
          methodLabel: methodShort[method],
          note:
            method === 'DINHEIRO'
              ? `Troco ${formatBrl(cashChange)}`
              : method === 'FIADO'
                ? demo.customer
                : undefined,
          waUrl: waDemoUrl,
        }
      : null;

  return (
    <section
      ref={cameraRef}
      id="caixa-demo"
      className="mx-section mx-scene-section mx-pos-3d"
      aria-labelledby="t-demo"
    >
      <div className="mx-scene-bg" aria-hidden="true">
        <img
          src="img/cena-balcao-caixa.webp"
          srcSet={getWebpSrcSet('img/cena-balcao-caixa.webp')}
          sizes="100vw"
          width={1600}
          height={900}
          loading="lazy"
          alt=""
        />
      </div>
      <div className="mx-scene-vignette mx-scene-vignette-center" aria-hidden="true" />

      <div className="mx-wrap">
        <div className="mx-sec-row">
          <div className="mx-sec-head">
            <div className="mx-eyebrow">
              <span className="mx-kbd">F2</span>
              <span>{demo.eyebrow || 'Opere o PDV no balcão'}</span>
            </div>
            <h2 id="t-demo">{demo.title}</h2>
            <p>{demo.intro}</p>
          </div>
          <button
            type="button"
            className="mx-btn mx-btn-sm mx-btn-sign"
            onClick={simulateQuickScan}
          >
            <Barcode size={16} aria-hidden="true" />
            <span>Simular bip de código novo (2.18)</span>
          </button>
        </div>

        <PdvTerminal3D
          mode="interactive"
          kbd="F2"
          title="Caixa 1 aberto · Simulação ao vivo"
          scanNonce={scanNonce}
          receipt={receiptData}
          onResetReceipt={resetSale}
        >
          <div className="mx-pos-grid">
            <div>
              {quickDemoAdded && (
                <div
                  style={{
                    marginBottom: 12,
                    padding: '9px 12px',
                    borderRadius: 4,
                    background: 'var(--warn-bg)',
                    color: 'var(--warn-ink)',
                    fontSize: '0.86rem',
                    fontWeight: 700,
                  }}
                >
                  Código 7894900011517 reconhecido na base escondida: nome preenchido na hora e lançado no carrinho.
                </div>
              )}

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
                      <span className={prod.isKg ? 'mx-badge mx-badge-sign' : 'mx-badge'}>
                        {prod.isKg ? 'Balança · kg' : 'Unidade'}
                      </span>
                      <Plus size={15} aria-hidden="true" />
                    </div>
                    <div className="mx-pos-prod-name">{prod.name}</div>
                    <div>
                      <div className="mx-pos-prod-price">
                        R$ {prod.priceDisplay}
                        <small>/{prod.unitLabel}</small>
                      </div>
                      {prod.wholesalePrice && prod.wholesaleMin && (
                        <div className="mx-pos-prod-wholesale">
                          Atacado {prod.wholesaleMin}+: {formatBrl(prod.wholesalePrice)}
                        </div>
                      )}
                    </div>
                  </button>
                ))}
              </div>
            </div>

            <div className="mx-pos-cart">
              {saleState === 'idle' && (
                <>
                  <div className="mx-pos-cart-head">
                    <h3>
                      <ShoppingCart size={17} aria-hidden="true" />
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
                      <strong>Clique nos produtos ao lado para montar a venda</strong>
                      <span>Itens por kg entram por peso; 6+ latas viram preço de atacado.</span>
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
                              <strong style={{ fontSize: '0.88rem', minWidth: 64, textAlign: 'right' }}>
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
                      <span className="mx-pos-total-val">{formatBrl(cartTotal)}</span>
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
                          <strong style={{ color: 'var(--sign)' }}>Troco {formatBrl(cashChange)}</strong>
                        </div>
                      </div>
                    )}

                    {method === 'FIADO' && (
                      <div className="mx-pay-info">
                        <div className="mx-pay-info-row">
                          <span>
                            {demo.customer} · limite {formatBrl(customerLimit)}
                          </span>
                          <strong>{formatBrl(projectedDebt)}</strong>
                        </div>
                        <div className="mx-bar-track" aria-hidden="true">
                          <div
                            className={fiadoOverLimit ? 'mx-bar-fill is-warn' : 'mx-bar-fill'}
                            style={{ width: `${debtPercent}%` }}
                          />
                        </div>
                        <span style={{ color: fiadoOverLimit ? 'var(--sign)' : 'var(--board-muted)' }}>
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
                      <CheckCircle2 size={18} aria-hidden="true" />
                      <span>Finalizar venda</span>
                      <span className="mx-kbd">F9</span>
                    </button>
                  </div>
                </>
              )}

              {saleState === 'auth' && (
                <div className="mx-pos-result">
                  <ShieldAlert size={40} color="var(--danger)" />
                  <h3>Limite de crédito protegido</h3>
                  <p>
                    {demo.customer} passaria a dever{' '}
                    <strong>{formatBrl(customerDebt + cartTotal)}</strong>, acima do limite de{' '}
                    <strong>{formatBrl(customerLimit)}</strong>. No Movix, só o administrador libera.
                  </p>
                  <div style={{ display: 'flex', gap: 10, flexWrap: 'wrap', justifyContent: 'center' }}>
                    <button
                      type="button"
                      className="mx-btn mx-btn-sign"
                      onClick={() => setSaleState('done')}
                    >
                      Autorizar (simulação)
                    </button>
                    <button
                      type="button"
                      className="mx-btn mx-btn-outline"
                      onClick={() => setSaleState('idle')}
                    >
                      Voltar
                    </button>
                  </div>
                </div>
              )}

              {saleState === 'done' && (
                <div className="mx-pos-result">
                  <CheckCircle2 size={42} color="var(--success)" />
                  <h3>Venda concluída e cupom emitido</h3>
                  <p>
                    <strong>{formatBrl(cartTotal)}</strong> recebidos {methodSummary[method]}. Veja o
                    cupom saindo na impressora ao lado — no Movix real, o estoque baixa na hora.
                  </p>
                  <div style={{ display: 'flex', gap: 10, flexWrap: 'wrap', justifyContent: 'center' }}>
                    <a
                      href={waDemoUrl}
                      target="_blank"
                      rel="noopener noreferrer"
                      className="mx-btn mx-btn-sign"
                    >
                      <MessageCircle size={16} aria-hidden="true" />
                      <span>Agendar demonstração</span>
                    </a>
                    <button type="button" className="mx-btn mx-btn-outline" onClick={resetSale}>
                      <RotateCcw size={15} aria-hidden="true" />
                      <span>Nova venda</span>
                    </button>
                  </div>
                </div>
              )}
            </div>
          </div>
        </PdvTerminal3D>
      </div>
    </section>
  );
}
