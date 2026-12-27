// Movix de demonstração: a mesma aparência e as mesmas regras do sistema, rodando dentro do site.
// Recebe o estado pronto e só avisa o que a pessoa fez; quem decide é o roteiro (rolagem) ou o modo livre.
import { createContext, useContext, useEffect, useRef, useState, type CSSProperties, type ReactNode } from 'react';
import {
  ArrowRight, Banknote, Building2, ChartColumn, ChartPie, Check, ClipboardList, Clock, CreditCard, Database, LayoutGrid, Lock, MessageCircle, Minus, Moon,
  Package, Plus, Printer, QrCode, Search, ShoppingCart, Sun, Trash2, Users, X, Zap, type LucideIcon,
} from 'lucide-react';
import { DAY, MONTH, STORE, type Product } from './data.ts';
import {
  cartTotal, categories, changeParts, chargeTotal, creditAfter, customerDisplayView, findCustomer, findProduct, isWholesale, kilos, lineTotal, money, netWeight,
  orderTotal, parseMoney, PAYMENT_NAME, plainMoney, round2, visibleProducts,
  type Action, type Dialog, type Payment, type Sale, type Screen, type State,
} from './state.ts';

export type Layout = 'monitor' | 'celular' | 'cheia';

interface MovixProps {
  state: State;
  /** Chamado a cada gesto; `target` identifica o botão para o roteiro. */
  act: (action: Action | null, target: string) => void;
  layout: Layout;
  /** Alvo que pisca. */
  target?: string;
  /** Na cena guiada os campos não recebem foco do teclado (a placa faz esse papel). */
  passive?: boolean;
}

const Context = createContext<{ act: MovixProps['act']; target?: string; passive?: boolean }>({ act: () => {} });

/** No monitor da cena, as áreas com rolagem ficam fora do Tab: a placa ao lado já conduz quem usa o teclado. */
const useStill = () => (useContext(Context).passive ? -1 : undefined);

/** Botão do Movix que também serve de alvo do roteiro. */
function Tap({ id, action, className = '', children, disabled, label, pressed }: {
  id: string; action: Action | null; className?: string; children: ReactNode; disabled?: boolean; label?: string; pressed?: boolean;
}) {
  const { act, target, passive } = useContext(Context);
  return (
    <button
      type="button"
      className={`${className}${target === id ? ' is-target' : ''}`}
      data-alvo={id}
      disabled={disabled}
      aria-label={label}
      aria-pressed={pressed}
      tabIndex={passive ? -1 : undefined}
      onClick={() => act(action, id)}
    >
      {children}
    </button>
  );
}

function Field({ id, label, value, onChange, big, type = 'text', mode, hint, placeholder, autoFocus }: {
  id: string; label: string; value: string; onChange: (v: string) => void; big?: boolean; type?: string; mode?: 'decimal' | 'text'; hint?: string; placeholder?: string; autoFocus?: boolean;
}) {
  const { passive, target } = useContext(Context);
  return (
    <label className={`m-field${big ? ' m-field-big' : ''}`}>
      <span>{label}</span>
      <input
        type={type}
        inputMode={mode}
        value={value}
        placeholder={placeholder}
        autoComplete="off"
        data-alvo={id}
        className={target === id ? 'is-target' : undefined}
        readOnly={passive}
        tabIndex={passive ? -1 : undefined}
        autoFocus={autoFocus && !passive}
        onFocus={(e) => e.currentTarget.select()}
        onChange={(e) => onChange(e.target.value)}
      />
      {hint && <small>{hint}</small>}
    </label>
  );
}

export function Thumb({ index, size = 34 }: { index?: number; size?: number }) {
  if (index === undefined) return <span className="m-thumb m-thumb-none" style={{ width: size, height: size }}><Package size={size * 0.5} strokeWidth={1.8} /></span>;
  return (
    <span
      className="m-thumb"
      style={{ width: size, height: size, backgroundPosition: `${(index % 6) * 20}% ${Math.floor(index / 6) * (100 / 3)}%` }}
    />
  );
}

const NAV: { screen: Screen | null; key: string; name: string; icon: LucideIcon; owner?: boolean }[] = [
  { screen: 'painel', key: 'F1', name: 'Painel', icon: ChartPie, owner: true },
  { screen: 'caixa', key: 'F2', name: 'Caixa', icon: Zap },
  { screen: 'pedidos', key: 'F3', name: 'Pedidos', icon: ClipboardList },
  { screen: 'clientes', key: 'F10', name: 'Clientes', icon: Users },
  { screen: null, key: 'F4', name: 'Movimentações', icon: ChartColumn },
  { screen: null, key: 'F5', name: 'Fornecedores', icon: Building2 },
  { screen: 'estoque', key: 'F6', name: 'Estoque', icon: Package },
];

const HEAD: Record<Screen, string> = { caixa: 'Bipe ou busque o produto', pedidos: 'Pedidos', clientes: 'Clientes e crediário', estoque: 'Estoque', painel: 'Painel' };

export function Movix({ state: s, act, layout, target, passive }: MovixProps) {
  const paying = s.dialog?.kind === 'pagamento';
  const head = s.screen === 'caixa' && paying ? 'Escolha como o cliente paga' : HEAD[s.screen];
  const short = s.screen === 'caixa' ? (paying ? 'Pagamento' : 'Caixa') : head.split(' ')[0];
  const mode = layout === 'cheia' ? s.posMode : 'classico';
  return (
    <Context.Provider value={{ act, target, passive }}>
      <div className="movix" data-layout={layout} data-tema={s.dark ? 'escuro' : 'claro'} data-modo={mode} data-tela={s.screen}>
        <nav className="m-side" aria-label="Telas do Movix">
          <div className="m-store">
            <b>{STORE.initials}</b>
            <span>{STORE.name}<small>{STORE.city}</small></span>
          </div>
          {NAV.filter((n) => !n.owner || s.owner || layout === 'cheia').map(({ screen, key, name, icon: Icon }) => (
            <Tap
              key={key}
              id={`ir:${screen ?? key}`}
              action={screen ? { t: 'ir', screen } : null}
              className={`m-nav${screen === s.screen ? ' is-on' : ''}`}
              disabled={!screen}
              label={`${name} (${key})`}
            >
              <Icon size={17} strokeWidth={2} />
              <span>{name}</span>
              <kbd>{key}</kbd>
            </Tap>
          ))}
          <div className="m-user"><b>{s.owner ? 'RA' : 'DS'}</b><span>{s.owner ? STORE.owner : STORE.operator}</span></div>
        </nav>
        <div className="m-main">
          <header className="m-head">
            {s.screen === 'caixa' && <kbd>{paying ? '2' : '1'}</kbd>}
            <strong><span className="m-long">{head}</span><span className="m-short">{short}</span></strong>
            <span className="m-clock"><Clock size={13} />{s.clock}</span>
            <Tap id="caixa-status" action={s.open ? { t: 'fechar-caixa' } : { t: 'abrir-valor', value: '150,00' }} className="m-chip" label={s.open ? 'Caixa 1 aberto. Fechar o caixa' : 'Caixa fechado. Abrir o caixa'}>
              <i className={s.open ? 'is-open' : ''} />
              <span>{s.open ? 'Caixa 1 aberto' : 'Caixa fechado'}</span>
            </Tap>
            {s.screen === 'painel'
              ? <Tap id="copias" action={{ t: 'copias' }} className="m-chip"><Database size={13} /><span>Cópias</span></Tap>
              : <Tap id="preco" action={{ t: 'preco' }} className="m-chip m-chip-price"><Search size={13} /><span>Preço (F7)</span></Tap>}
            <Tap id="tema" action={{ t: 'tema' }} className="m-chip m-chip-icon" label={s.dark ? 'Tema claro' : 'Tema escuro'}>{s.dark ? <Sun size={14} /> : <Moon size={14} />}</Tap>
          </header>
          <div className="m-body" key={s.screen}>
            {s.screen === 'caixa' && <Register s={s} layout={layout} />}
            {s.screen === 'pedidos' && <Orders s={s} />}
            {s.screen === 'clientes' && <Customers s={s} />}
            {s.screen === 'estoque' && <Stock s={s} />}
            {s.screen === 'painel' && <Dashboard />}
          </div>
        </div>
        {s.notice && !s.dialog && <p className="m-notice" role="status" key={s.notice}>{s.notice}</p>}
        {s.dialog && <Window s={s} dialog={s.dialog} layout={layout} />}
        {s.auth && <Authorization s={s} />}
      </div>
    </Context.Provider>
  );
}

/* ------------------------------------------------------------------ caixa */

function Register({ s, layout }: { s: State; layout: Layout }) {
  const { act } = useContext(Context);
  const still = useStill();
  const [showGrid, setShowGrid] = useState(false);
  const mode = layout === 'cheia' ? s.posMode : 'classico';
  const isDestaque = mode === 'destaque';

  useEffect(() => {
    if (!isDestaque) setShowGrid(false);
  }, [isDestaque]);

  const pickProduct = (action: Action | null, id: string) => {
    act(action, id);
    if (isDestaque && action?.t === 'bipar') setShowGrid(false);
  };

  if (isDestaque) {
    const view = customerDisplayView(s);
    const showCatalog = showGrid || s.query.trim().length > 0;
    return (
      <div className="m-register m-register-destaque">
        <div className="m-dest-left">
          <div className="m-dest-bar">
            <label className="m-search">
              <Search size={16} />
              <SearchInput value={s.query} onChange={(value) => act({ t: 'busca', value }, 'busca')} placeholder="Digite para buscar ou bipe o código de barras" />
            </label>
            <button type="button" className={`m-btn${showCatalog ? ' is-dark' : ''}`} onClick={() => { if (s.query) act({ t: 'busca', value: '' }, 'busca'); setShowGrid((v) => !v); }}>
              <LayoutGrid size={15} />
              {showCatalog ? 'Voltar à venda' : 'Ver produtos'}
            </button>
          </div>
          {showCatalog ? (
            <section className="m-catalog m-dest-catalog" aria-label="Produtos">
              <div className="m-tabs">
                {categories(s).map((c) => (
                  <Tap key={c.name} id={`cat:${c.name}`} action={{ t: 'categoria', value: c.name }} className={`m-tab${!s.query && c.name === s.category ? ' is-on' : ''}`}>
                    {c.name}<small>{c.count}</small>
                  </Tap>
                ))}
              </div>
              <div className="m-grid" tabIndex={still}>
                {visibleProducts(s).map((item) => (
                  <button
                    key={item.id}
                    type="button"
                    className={`m-prod${s.last === item.id ? ' is-on' : ''}`}
                    aria-label={`${item.name}, ${money(item.price)}`}
                    onClick={() => pickProduct({ t: 'bipar', id: item.id }, `prod:${item.id}`)}
                  >
                    <span className="m-prod-top">
                      <Thumb index={item.thumb} />
                      <em className={item.unit === 'kg' ? 'is-kg' : item.stock < item.min ? 'is-low' : ''}>{stockLabel(item)}</em>
                    </span>
                    <span className="m-prod-name">{item.name}</span>
                    <span className="m-prod-price">{money(item.price)}<small>/{item.unit}</small></span>
                  </button>
                ))}
                {!visibleProducts(s).length && <p className="m-empty">Nenhum produto com esse nome.</p>}
              </div>
            </section>
          ) : (
            <CartList s={s} />
          )}
        </div>
        <aside className="m-dest-right" aria-label="Resumo da venda">
          <div className="m-dest-last">
            <small>Último item</small>
            {view.lastItem ? (
              <>
                <strong>{view.lastItem.name}</strong>
                <span>{view.lastItem.qtyLabel} × {money(view.lastItem.unitPrice)}</span>
                <b>{money(view.lastItem.total)}</b>
              </>
            ) : (
              <p>Bipe um produto ou toque em <b>Ver produtos</b>.</p>
            )}
          </div>
          <div className="m-sum">
            <span className="m-total"><span>Total {view.itemCount > 0 ? `(${view.itemCount} ${view.itemCount === 1 ? 'item' : 'itens'})` : ''}</span><strong key={cartTotal(s)}>{money(cartTotal(s))}</strong></span>
            <Tap id="finalizar" action={{ t: 'finalizar' }} className="m-go" disabled={!s.cart.length}>Finalizar venda<kbd>F9</kbd><ArrowRight size={16} /></Tap>
          </div>
        </aside>
      </div>
    );
  }

  return (
    <div className="m-register">
      {layout !== 'celular' && (
        <section className="m-catalog" aria-label="Produtos">
          <label className="m-search">
            <Search size={16} />
            <SearchInput value={s.query} onChange={(value) => act({ t: 'busca', value }, 'busca')} placeholder="Digite para buscar ou bipe o código de barras" />
          </label>
          <div className="m-tabs">
            {categories(s).map((c) => (
              <Tap key={c.name} id={`cat:${c.name}`} action={{ t: 'categoria', value: c.name }} className={`m-tab${!s.query && c.name === s.category ? ' is-on' : ''}`}>
                {c.name}<small>{c.count}</small>
              </Tap>
            ))}
          </div>
          <div className="m-grid" tabIndex={still}>
            {visibleProducts(s).map((item) => <ProductCard key={item.id} item={item} on={s.last === item.id} />)}
            {!visibleProducts(s).length && <p className="m-empty">Nenhum produto com esse nome.</p>}
          </div>
        </section>
      )}
      <Cart s={s} />
    </div>
  );
}

function SearchInput(props: { value: string; onChange: (v: string) => void; placeholder: string; autoFocus?: boolean }) {
  const { passive } = useContext(Context);
  return (
    <input
      type="search"
      aria-label={props.placeholder}
      placeholder={props.placeholder}
      value={props.value}
      readOnly={passive}
      tabIndex={passive ? -1 : undefined}
      autoFocus={props.autoFocus && !passive}
      onChange={(e) => props.onChange(e.target.value)}
    />
  );
}

const stockLabel = (item: Product) => (item.unit === 'kg' ? 'Balança' : `${item.stock} un`);

function ProductCard({ item, on }: { item: Product; on: boolean }) {
  return (
    <Tap id={`prod:${item.id}`} action={{ t: 'bipar', id: item.id }} className={`m-prod${on ? ' is-on' : ''}`} label={`${item.name}, ${money(item.price)}`}>
      <span className="m-prod-top">
        <Thumb index={item.thumb} />
        <em className={item.unit === 'kg' ? 'is-kg' : item.stock < item.min ? 'is-low' : ''}>{stockLabel(item)}</em>
      </span>
      <span className="m-prod-name">{item.name}</span>
      <span className="m-prod-price">{money(item.price)}<small>/{item.unit}</small></span>
    </Tap>
  );
}

function CartList({ s }: { s: State }) {
  const list = useRef<HTMLUListElement>(null);
  const still = useStill();
  const count = s.cart.reduce((sum, l) => {
    const it = findProduct(s, l.id);
    return sum + (it?.unit === 'kg' ? 1 : l.qty);
  }, 0);
  useEffect(() => {
    if (list.current) list.current.scrollTop = list.current.scrollHeight;
  }, [s.cart.length, s.last, s.lastKey]);
  return (
    <>
      <div className="m-cart-head">
        <ShoppingCart size={15} /><strong>Venda atual{count > 0 ? `, ${count} ${count === 1 ? 'item' : 'itens'}` : ''}</strong>
        <Tap id="limpar" action={{ t: 'limpar' }} className="m-link" disabled={!s.cart.length}><Trash2 size={12} />Limpar</Tap>
      </div>
      {s.cart.length ? (
        <ul className="m-lines" ref={list} tabIndex={still}>
          {s.cart.map((line) => {
            const item = findProduct(s, line.id);
            if (!item) return null;
            const big = isWholesale(item, line.qty);
            const active = s.lastKey ? s.lastKey === line.key : s.last === line.id;
            return (
              <li key={line.key} className={active ? 'is-on' : ''}>
                <span className="m-line-name">{item.name}</span>
                {item.unit === 'kg' ? (
                  <span className="m-line-kg">{kilos(line.qty)} kg × {money(item.price)}</span>
                ) : (
                  <span className="m-steps">
                    <Tap id={`menos:${line.id}`} action={{ t: 'passo', id: line.id, by: -1 }} label={`Tirar um: ${item.name}`}><Minus size={11} /></Tap>
                    <b key={line.qty}>{line.qty}</b>
                    <Tap id={`mais:${line.id}`} action={{ t: 'passo', id: line.id, by: 1 }} label={`Mais um: ${item.name}`}><Plus size={11} /></Tap>
                  </span>
                )}
                <span className="m-line-total"><b key={lineTotal(item, line.qty)}>{money(lineTotal(item, line.qty))}</b>
                  {item.wholesale && <small className={big ? 'is-big' : ''}>{big ? `Atacado: ${money(item.wholesale.price)}` : `Atacado a partir de ${item.wholesale.min}: ${money(item.wholesale.price)}`}</small>}
                </span>
                <Tap id={`tirar:${line.key}`} action={{ t: 'tirar', id: line.id, key: line.key }} className="m-line-x" label={`Remover ${item.name}`}><X size={12} /></Tap>
              </li>
            );
          })}
        </ul>
      ) : (
        <p className="m-cart-empty">{s.open ? 'Caixa livre. Bipe um produto ou clique no catálogo.' : 'Abra o caixa para começar a vender.'}</p>
      )}
    </>
  );
}

function Cart({ s }: { s: State }) {
  const total = cartTotal(s);
  return (
    <section className="m-cart" aria-label="Venda atual">
      <CartList s={s} />
      <div className="m-sum">
        <span className="m-sub"><span>Subtotal</span><span>{money(total)}</span></span>
        <span className="m-total"><span>TOTAL</span><strong key={total}>{money(total)}</strong></span>
        <Tap id="finalizar" action={{ t: 'finalizar' }} className="m-go" disabled={!s.cart.length}>Finalizar venda<kbd>F9</kbd><ArrowRight size={16} /></Tap>
      </div>
    </section>
  );
}

/* ------------------------------------------------------------------ janelas */

function Frame({ title, icon: Icon, children, foot, wide, closable = true }: { title: ReactNode; icon?: LucideIcon; children: ReactNode; foot?: ReactNode; wide?: boolean; closable?: boolean }) {
  return (
    <div className="m-veil">
      <section className={`m-window${wide ? ' m-window-wide' : ''}`} role="group" aria-label={typeof title === 'string' ? title : undefined}>
        <header>
          {Icon && <Icon size={16} />}
          <strong>{title}</strong>
          {closable && <Tap id="fechar-janela" action={{ t: 'fechar-janela' }} label="Fechar janela"><X size={14} /></Tap>}
        </header>
        <div className="m-window-body" tabIndex={useStill()}>{children}</div>
        {foot && <footer>{foot}</footer>}
      </section>
    </div>
  );
}

function Window({ s, dialog, layout }: { s: State; dialog: Dialog; layout: Layout }) {
  const { act } = useContext(Context);
  switch (dialog.kind) {
    case 'abrir':
      return (
        <Frame title="Abrir caixa" foot={<Tap id="abrir" action={{ t: 'abrir' }} className="m-btn is-dark">Abrir caixa</Tap>}>
          <p className="m-help">Informe o dinheiro que fica na gaveta para troco no início do turno.</p>
          <Field id="abrir-valor" label="Fundo de troco (R$)" value={dialog.value} mode="decimal" big autoFocus onChange={(value) => act({ t: 'abrir-valor', value }, 'abrir-valor')} />
        </Frame>
      );
    case 'pagamento':
      return <Payments s={s} dialog={dialog} />;
    case 'pesagem': {
      const item = findProduct(s, dialog.product);
      if (!item) return null;
      const net = netWeight(dialog.gross, dialog.tray);
      return (
        <Frame
          title="Pesagem"
          foot={<><Tap id="fechar-janela" action={{ t: 'fechar-janela' }} className="m-btn">Cancelar (Esc)</Tap><Tap id="lancar" action={{ t: 'lancar' }} className="m-btn is-dark">Lançar (Enter)</Tap></>}
        >
          <div className="m-weigh">
            <span>{item.name}</span>
            <strong key={net}>{kilos(net)} kg</strong>
            <small>Bruto {kilos(dialog.gross)}{dialog.tray ? ` − recipiente 0,018 = líquido ${kilos(net)}` : ', sem recipiente'}</small>
            <b>{money(item.price)}/kg → {money(lineTotal(item, net))}</b>
            <span className="m-two">
              <Tap id="bandeja-0" action={{ t: 'bandeja', on: false }} className={`m-btn${dialog.tray ? '' : ' is-dark'}`} pressed={!dialog.tray}>Sem recipiente</Tap>
              <Tap id="bandeja" action={{ t: 'bandeja', on: true }} className={`m-btn${dialog.tray ? ' is-dark' : ''}`} pressed={dialog.tray}>Bandeja (−18 g)</Tap>
            </span>
            {layout === 'cheia' && (
              <label className="m-range">Peso na balança
                <input type="range" min={0.05} max={2} step={0.002} value={dialog.gross} onChange={(e) => act({ t: 'peso', gross: Number(e.target.value) }, 'peso')} />
              </label>
            )}
            <small>Peso estável. Enter para lançar.</small>
          </div>
        </Frame>
      );
    }
    case 'comprovante':
      return (
        <Frame
          title="Venda concluída" icon={Check}
          foot={<>{layout !== 'cheia' && <Tap id="imprimir" action={null} className="m-btn"><Printer size={13} />Imprimir</Tap>}<Tap id="proximo" action={{ t: 'fechar-janela' }} className="m-btn is-dark">Nova venda (Enter)</Tap></>}
        >
          <Receipt sale={dialog.sale} />
        </Frame>
      );
    case 'preco': {
      const q = dialog.query.trim();
      const found = q ? visibleProducts({ ...s, query: q, category: 'Todos' }).slice(0, 5) : [];
      return (
        <Frame title="Consultar preço (F7)" icon={Search}>
          <label className="m-search"><Search size={16} /><SearchInput autoFocus value={dialog.query} onChange={(value) => act({ t: 'preco-busca', value }, 'preco-busca')} placeholder="Nome do produto" /></label>
          <ul className="m-prices">
            {found.map((item) => <li key={item.id}><Thumb index={item.thumb} size={28} /><span>{item.name}</span><b>{money(item.price)}<small>/{item.unit}</small></b></li>)}
            {!found.length && <li className="m-help">{q ? 'Nada com esse nome.' : 'Tire a dúvida do cliente sem mexer na venda.'}</li>}
          </ul>
        </Frame>
      );
    }
    case 'pedido': {
      const order = s.orders.find((o) => o.number === dialog.number);
      if (!order) return null;
      return (
        <Frame
          title={<>{order.label}<small>Senha {order.number}, aberto às {order.time}</small></>} wide
          foot={<>{layout !== 'cheia' && <Tap id="cozinha" action={null} className="m-btn"><Printer size={13} />Reimprimir cozinha</Tap>}<Tap id={`cobrar-no-caixa:${order.number}`} action={{ t: 'cobrar-pedido', number: order.number }} className="m-btn is-dark"><Check size={13} />Cobrar no caixa</Tap></>}
        >
          <table className="m-table">
            <thead><tr><th>Produto</th><th>Qtd</th><th>Subtotal</th></tr></thead>
            <tbody>
              {order.items.map((i) => (
                <tr key={i.name}><td>{i.name}{i.addon && <small>+ {i.addon}</small>}{i.note && <small><em>Obs.: {i.note}</em></small>}</td><td>{i.qty} un</td><td>{money(i.total)}</td></tr>
              ))}
            </tbody>
            <tfoot><tr><td>Total</td><td /><td>{money(orderTotal(order))}</td></tr></tfoot>
          </table>
        </Frame>
      );
    }
    case 'cobranca': {
      const c = findCustomer(s, dialog.customer);
      if (!c) return null;
      return (
        <Frame title="Cobrar no WhatsApp" icon={MessageCircle} foot={<Tap id="fechar-janela" action={{ t: 'fechar-janela' }} className="m-btn is-dark">Pronto</Tap>}>
          <p className="m-help">Mensagem montada para <b>{c.name}</b>. O WhatsApp abre com o texto pronto para você conferir e enviar.</p>
          <pre className="m-message">{chargeMessage(c.name, c.debt)}</pre>
        </Frame>
      );
    }
    case 'fechar':
      return (
        <Frame
          title="Caixa 1"
          foot={<><Tap id="fechar-janela" action={{ t: 'fechar-janela' }} className="m-btn">Voltar</Tap><Tap id="confirmar-fechamento" action={{ t: 'confirmar-fechamento' }} className="m-btn is-dark">Confirmar fechamento</Tap></>}
        >
          <div className="m-facts"><span><small>Aberto por</small>{STORE.operator}</span><span><small>Desde</small>{s.day.slice(0, 5)}, {s.since}</span><span><small>Fundo de troco</small>{money(s.float)}</span></div>
          <p className="m-help">Conte as cédulas e moedas da gaveta, com o fundo de troco, e informe o total.</p>
          <div className="m-count">
            <Field id="contado" label="Dinheiro contado (R$)" value={dialog.counted} mode="decimal" big autoFocus placeholder="0,00" onChange={(value) => act({ t: 'contado', value }, 'contado')} />
            {!dialog.counted && <Tap id="contar" action={{ t: 'contado', value: plainMoney(round2(s.float + s.cash)) }} className="m-btn">Contar a gaveta</Tap>}
          </div>
          {s.notice && <p className="m-warn" role="alert">{s.notice}</p>}
        </Frame>
      );
    case 'resultado':
      return <Closing counted={dialog.counted} expected={dialog.expected} s={s} />;
    case 'copias':
      return (
        <Frame title="Cópias de segurança" icon={Database} wide foot={<Tap id="fechar-janela" action={{ t: 'fechar-janela' }} className="m-btn">Fechar</Tap>}>
          <div className="m-facts"><span><small>Dados íntegros</small>Sim</span><span><small>Última cópia</small>20:20</span><span><small>Guardadas</small>20 últimas</span></div>
          <p className="m-help"><b>Cópia automática ligada:</b> o Movix copia os dados ao abrir e a cada 6 horas.</p>
          <div className="m-count">
            <Field id="destino" label="Cópia fora deste computador" value="E:\" onChange={() => {}} />
            <Tap id="copiar" action={{ t: 'copiar' }} className={`m-btn ${dialog.copied ? 'is-ok' : 'is-dark'}`}>{dialog.copied ? <><Check size={13} />Copiado agora</> : 'Salvar e copiar agora'}</Tap>
          </div>
        </Frame>
      );
  }
}

const METHODS: { id: Payment; icon: LucideIcon }[] = [
  { id: 'pix', icon: QrCode }, { id: 'dinheiro', icon: Banknote }, { id: 'debito', icon: CreditCard }, { id: 'credito', icon: CreditCard }, { id: 'crediario', icon: Clock },
];

/** Notas que o cliente costuma entregar para este total. */
const suggested = (total: number) => [...new Set([Math.ceil(total / 10) * 10, Math.ceil(total / 50) * 50, 100, 200].filter((n) => n >= total))].slice(0, 3);

function Payments({ s, dialog }: { s: State; dialog: Extract<Dialog, { kind: 'pagamento' }> }) {
  const { act } = useContext(Context);
  const total = chargeTotal(s);
  const received = parseMoney(dialog.received);
  const change = Math.max(0, round2(received - total));
  const credit = creditAfter(s);
  return (
    <Frame
      title="Pagamento" icon={Banknote} wide
      foot={<><Tap id="fechar-janela" action={{ t: 'fechar-janela' }} className="m-btn">Cancelar</Tap><Tap id="confirmar" action={{ t: 'confirmar' }} className="m-btn is-dark"><Check size={13} />Finalizar venda</Tap></>}
    >
      <div className="m-pay-total"><span>Total da venda</span><strong>{money(total)}</strong></div>
      <div className="m-methods">
        {METHODS.map(({ id, icon: Icon }) => (
          <Tap key={id} id={`forma:${id}`} action={{ t: 'forma', method: id }} className={dialog.method === id ? 'is-on' : ''} pressed={dialog.method === id}><Icon size={13} />{PAYMENT_NAME[id]}</Tap>
        ))}
      </div>
      {dialog.method === 'dinheiro' && (
        <div className="m-cash">
          <Field id="recebido" label="Valor recebido (R$)" value={dialog.received} mode="decimal" big placeholder="0,00" onChange={(value) => act({ t: 'recebido', value }, 'recebido')} />
          <div className="m-change"><span>Troco a devolver</span><strong key={change}>{money(change)}</strong></div>
          {change > 0 ? (
            <div className="m-parts">
              <small>Separe o troco</small>
              {changeParts(change).map((p) => <span key={p.value} className={p.value >= 2 ? `m-note m-note-${p.value}` : 'm-coin'}><i>{p.value >= 1 ? p.value : Math.round(p.value * 100)}</i><b>{p.count}×</b><small>{p.value >= 1 ? `R$ ${p.value}` : `${Math.round(p.value * 100)} centavo${p.value > 0.01 ? 's' : ''}`}</small></span>)}
            </div>
          ) : (
            <div className="m-quick">
              <small>O cliente entregou</small>
              {suggested(total).map((n) => <Tap key={n} id={`nota:${n}`} action={{ t: 'recebido', value: plainMoney(n) }} className="m-btn">R$ {n}</Tap>)}
            </div>
          )}
        </div>
      )}
      {dialog.method === 'crediario' && credit && (
        <div className="m-credit">
          <label className="m-field"><span>Cliente do crediário</span>
            <CustomerSelect s={s} value={dialog.customer} />
          </label>
          <p>Deve {money(credit.customer.debt)}. Com esta venda: <b className={credit.over ? 'is-over' : ''}>{money(credit.after)}</b>. Limite {money(credit.customer.limit)}.
            {credit.over && <b className="is-over"> Acima do limite: precisa de autorização do administrador.</b>}</p>
        </div>
      )}
      {dialog.method === 'pix' && <p className="m-hintline">Confira o PIX no aplicativo do banco e finalize a venda.</p>}
      {(dialog.method === 'debito' || dialog.method === 'credito') && <p className="m-hintline">Passe o cartão na maquininha e finalize a venda.</p>}
      {s.notice && <p className="m-warn" role="alert">{s.notice}</p>}
    </Frame>
  );
}

function CustomerSelect({ s, value }: { s: State; value: string }) {
  const { act, passive } = useContext(Context);
  return (
    <select value={value} tabIndex={passive ? -1 : undefined} onChange={(e) => act({ t: 'cliente', id: e.target.value }, 'cliente')}>
      {s.customers.map((c) => <option key={c.id} value={c.id}>{c.name}, deve {money(c.debt)}</option>)}
    </select>
  );
}

function Authorization({ s }: { s: State }) {
  const { act, passive } = useContext(Context);
  const credit = creditAfter(s);
  return (
    <div className="m-veil m-veil-2">
      <section className="m-auth" role="group" aria-label="Autorização do supervisor">
        <strong><Lock size={15} />Autorização do supervisor</strong>
        {credit && <p>{credit.customer.name} passaria a dever {money(credit.after)}, acima do limite de {money(credit.customer.limit)}. É necessária a autorização de um administrador.</p>}
        <Field id="senha-usuario" label="Usuário do administrador" value={s.auth!.user} onChange={(value) => act({ t: 'senha-usuario', value }, 'senha-usuario')} />
        <Field id="senha" label="Senha" type="password" value={s.auth!.password} autoFocus onChange={(value) => act({ t: 'senha', value }, 'senha')} hint={passive ? undefined : 'Nesta simulação, a senha é 1234.'} />
        {s.auth!.wrong && <p className="m-warn" role="alert">Senha incorreta. Tente de novo.</p>}
        <Tap id="autorizar" action={{ t: 'autorizar' }} className="m-go">Autorizar</Tap>
        <Tap id="cancelar-senha" action={{ t: 'fechar-janela' }} className="m-link">Cancelar</Tap>
      </section>
    </div>
  );
}

function Closing({ counted, expected, s }: { counted: number; expected: number; s: State }) {
  const diff = round2(counted - expected);
  const story = !s.sales.length;
  const methods = story
    ? DAY.methods.map((m) => ({ name: m.name as string, sales: m.sales as number, total: m.total as number }))
    : (Object.keys(PAYMENT_NAME) as Payment[]).flatMap((id) => {
      const of = s.sales.filter((x) => x.method === id);
      return of.length ? [{ name: PAYMENT_NAME[id], sales: of.length, total: round2(of.reduce((n, x) => n + x.total, 0)) }] : [];
    });
  return (
    <Frame title="Caixa 1 fechado" foot={<Tap id="fechar-janela" action={{ t: 'fechar-janela' }} className="m-btn is-dark">Pronto</Tap>}>
      <table className="m-table">
        <thead><tr><th>Forma de pagamento</th><th>Vendas</th><th>Total</th></tr></thead>
        <tbody>{methods.map((m) => <tr key={m.name}><td>{m.name}</td><td>{m.sales}</td><td>{money(m.total)}</td></tr>)}</tbody>
        <tfoot><tr><td>Total</td><td>{methods.reduce((n, m) => n + m.sales, 0)}</td><td>{money(round2(methods.reduce((n, m) => n + m.total, 0)))}</td></tr></tfoot>
      </table>
      <div className={`m-result${diff === 0 ? ' is-ok' : ''}`}>
        <span><small>Esperado</small>{money(expected)}</span><span><small>Contado</small>{money(counted)}</span>
        <strong>{diff === 0 ? <><Check size={18} />Sem diferença</> : `${diff > 0 ? 'Sobrou' : 'Faltou'} ${money(Math.abs(diff))}`}</strong>
      </div>
    </Frame>
  );
}

/* ------------------------------------------------------------------ outras telas */

function Orders({ s }: { s: State }) {
  const total = s.orders.reduce((n, o) => n + orderTotal(o), 0);
  return (
    <div className="m-screen" tabIndex={useStill()}>
      <p className="m-strip"><span><i className="is-open" />Abertos <b>{s.orders.length}</b></span><span>Total <b>{money(round2(total))}</b></span></p>
      <div className="m-orders">
        {s.orders.map((o) => (
          <article key={o.number}>
            <Tap id={`pedido:${o.number}`} action={{ t: 'pedido', number: o.number }} className="m-order" label={`Abrir o pedido ${o.label}`}>
              <strong>{o.label}</strong>
              <em>Senha {o.number}</em>
              <small>{o.service}, às {o.time}</small>
              <span>{o.items.map((i) => `${i.qty}x ${i.name}`).join(', ')}</span>
            </Tap>
            <footer><b>{money(orderTotal(o))}</b><Tap id={`cobrar-pedido:${o.number}`} action={{ t: 'cobrar-pedido', number: o.number }} className="m-btn is-green">Cobrar</Tap></footer>
          </article>
        ))}
        {!s.orders.length && <p className="m-empty">Nenhum pedido aberto.</p>}
      </div>
    </div>
  );
}

function Customers({ s }: { s: State }) {
  const debt = round2(s.customers.reduce((n, c) => n + c.debt, 0));
  const over = s.customers.filter((c) => c.debt > c.limit).length;
  return (
    <div className="m-screen" tabIndex={useStill()}>
      <div className="m-kpis m-kpis-3">
        <span><small>Clientes devendo</small><b>{s.customers.filter((c) => c.debt > 0).length}</b></span>
        <span><small>Contas a receber</small><b>{money(debt)}</b></span>
        <span><small>Acima do limite</small><b>{over}</b></span>
      </div>
      <table className="m-table m-customers">
        <thead><tr><th>Cliente</th><th>Limite</th><th>Saldo devedor</th><th>Ações</th></tr></thead>
        <tbody>
          {s.customers.map((c) => (
            <tr key={c.id}>
              <td>{c.name}<small>{c.phone}</small></td>
              <td>{money(c.limit)}</td>
              <td className={c.debt > 0 ? 'is-over' : ''}>{money(c.debt)}</td>
              <td><Tap id={`cobrar-cliente:${c.id}`} action={{ t: 'cobrar-cliente', id: c.id }} className="m-btn m-btn-s">Cobrar</Tap></td>
            </tr>
          ))}
        </tbody>
      </table>
    </div>
  );
}

function Stock({ s }: { s: State }) {
  const low = s.catalog.filter((p) => p.stock < p.min);
  const list = [...low, ...s.catalog.filter((p) => p.stock >= p.min)];
  return (
    <div className="m-screen" tabIndex={useStill()}>
      <div className="m-kpis m-kpis-3">
        <span><small>Produtos</small><b>{s.catalog.length}</b></span>
        <span><small>Abaixo do mínimo</small><b>{low.length}</b></span>
        <span><small>Compra sugerida</small><b>{low.length ? low.map((p) => p.name.split(' ')[0]).join(' e ') : 'Nada hoje'}</b></span>
      </div>
      <table className="m-table">
        <thead><tr><th>Produto</th><th>Preço</th><th>Estoque</th><th>Mínimo</th></tr></thead>
        <tbody>
          {list.map((p) => (
            <tr key={p.id}><td className="m-with-thumb"><Thumb index={p.thumb} size={24} />{p.name}</td><td>{money(p.price)}</td>
              <td className={p.stock < p.min ? 'is-over' : ''}>{p.unit === 'kg' ? `${kilos(p.stock)} kg` : `${p.stock} un`}</td><td>{p.min} {p.unit}</td></tr>
          ))}
        </tbody>
      </table>
    </div>
  );
}

function Dashboard() {
  const cards: [string, string, string][] = [
    ['Receita bruta', money(MONTH.revenue), `${MONTH.orders} vendas`],
    ['Custo das mercadorias', money(MONTH.cost), 'O que a loja pagou'],
    ['Lucro bruto', money(MONTH.gross), `Margem: ${MONTH.margin}`],
    ['Perdas', money(MONTH.losses), '2 caixas de ovos'],
    ['Lucro líquido', money(MONTH.net), 'Depois das perdas'],
    ['Compras e entradas', money(MONTH.purchases), '6 entradas'],
  ];
  return (
    <div className="m-screen" tabIndex={useStill()}>
      <p className="m-strip"><span>Período <b>últimos 30 dias</b></span></p>
      <div className="m-kpis">{cards.map(([name, value, note]) => <span key={name}><small>{name}</small><b>{value}</b><em>{note}</em></span>)}</div>
      <div className="m-top">
        <strong>Mais vendidos</strong>
        {MONTH.top.map((p, i) => <span key={p.name}><i>{i + 1}</i><b>{p.name}</b><small>{p.volume}</small><em>{money(p.total)}</em></span>)}
      </div>
    </div>
  );
}

/* ------------------------------------------------------------------ papel */

export const chargeMessage = (name: string, debt: number) =>
  `Olá, ${name}! Aqui é do ${STORE.name}.\nSeu saldo no crediário está em *${money(debt)}*.\n\nÚltimas compras:\n• 19/12, VD-897: R$ 72,26\n• 13/12, VD-683: R$ 72,24\n\nÚltimo pagamento: 17/12, R$ 100,00\n\nChave PIX: ${STORE.document}\n\nQualquer dúvida, é só responder esta mensagem. Obrigado!`;

/** Comprovante de venda como sai na impressora de cupom. */
export function Receipt({ sale, style }: { sale: Sale; style?: CSSProperties }) {
  return (
    <div className="papel" style={style}>
      <strong className="papel-loja">{STORE.name.toUpperCase()}</strong>
      <small>CNPJ: {STORE.document}</small>
      <small>{STORE.address}</small>
      <p className="papel-tipo">Comprovante de venda, não fiscal</p>
      <div className="papel-2"><span><small>Nº</small><b>{sale.code}</b></span><span><small>Data</small><b>{sale.day} {sale.time}</b></span><span><small>Operador</small>{STORE.operator}</span><span><small>Cliente</small>{sale.customer}</span></div>
      <ul>{sale.lines.map((l, i) => <li key={`${l.name}-${i}`}><b>{i + 1}. {l.name}</b><small>{l.qty} × {money(l.unit)}</small><em>{money(l.total)}</em></li>)}</ul>
      <p className="papel-total"><span>Total</span><strong>{money(sale.total)}</strong></p>
      <p className="papel-linha"><b>Pago em</b><b>{PAYMENT_NAME[sale.method]}</b></p>
      {sale.method === 'dinheiro' && <><p className="papel-linha"><span>Recebido</span><span>{money(sale.received)}</span></p><p className="papel-linha"><b>Troco</b><b>{money(sale.change)}</b></p></>}
      <small className="papel-fim">Obrigado pela preferência!</small>
    </div>
  );
}

/** Via da cozinha, sem preços. */
export function KitchenTicket() {
  return (
    <div className="papel papel-cozinha">
      <strong className="papel-titulo">COZINHA</strong>
      <span className="papel-senha">SENHA<b>6</b></span>
      <strong className="papel-mesa">Mesa 4<small>12:12</small></strong>
      <ul>
        <li>1x X-Burguer<small>+ Bacon</small><em>OBS: SEM CEBOLA</em></li>
        <li>1x Batata Frita Porção</li>
        <li>2x Suco de Laranja 400ml</li>
      </ul>
    </div>
  );
}

/** Tela do freguês (2º monitor opcional) em tempo real para o modo "Assumir o caixa". */
export function CustomerDisplayPanel({ state }: { state: State }) {
  const view = customerDisplayView(state);
  const title = view.mode === 'pix' ? 'Pagamento no PIX' : view.mode === 'troco' ? 'Confira seu troco' : 'Confira sua compra';
  return (
    <aside className="m-fregues" data-tema={state.dark ? 'escuro' : 'claro'} data-estado={view.mode} aria-label="Prévia da Tela do freguês">
      <p className="m-fregues-tag">2º monitor / Tela do freguês (opcional)</p>
      {view.mode === 'livre' ? (
        <div className="m-fregues-livre">
          <strong>Caixa livre</strong>
          <span>Pode passar suas compras</span>
          <small>{view.storeName}</small>
        </div>
      ) : (
        <>
          <header className="m-fregues-head">
            <strong>{title}</strong>
            <span>{view.storeName}</span>
          </header>
          {view.mode === 'pix' ? (
            <div className="m-fregues-centro">
              <small>Valor a pagar no PIX</small>
              <strong>{money(view.total)}</strong>
              <p className="m-fregues-pix"><span>Chave PIX da loja</span><b>{view.pixKey}</b></p>
            </div>
          ) : view.mode === 'troco' ? (
            <div className="m-fregues-centro">
              <small>Seu troco</small>
              <strong>{money(view.change)}</strong>
              <div className="m-fregues-resumo">
                <span><small>Total</small><b>{money(view.total)}</b></span>
                <span><small>Recebido</small><b>{money(view.received)}</b></span>
              </div>
            </div>
          ) : (
            <div className="m-fregues-compra">
              <ul>
                {view.items.map((item) => (
                  <li key={item.key} className={view.lastItem?.key === item.key ? 'is-last' : ''}>
                    <span>{item.name}</span>
                    <small>{item.qtyLabel}</small>
                    <b>{plainMoney(item.total)}</b>
                  </li>
                ))}
              </ul>
              <footer className="m-fregues-total">
                <span>Total <small>{view.itemCount} {view.itemCount === 1 ? 'item' : 'itens'}</small></span>
                <strong>{money(view.total)}</strong>
              </footer>
            </div>
          )}
        </>
      )}
    </aside>
  );
}
