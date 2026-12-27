// Regras do caixa usadas na simulação do site. Funções puras: a mesma sequência de ações dá sempre a mesma tela,
// por isso a rolagem consegue avançar e voltar o dia inteiro.
import { CUSTOMERS, DAY, ORDERS, OWNER_PASSWORD, PRODUCTS, STORE, type Customer, type Order, type Product } from './data.ts';

export type Screen = 'caixa' | 'pedidos' | 'clientes' | 'estoque' | 'painel';
export type Payment = 'pix' | 'dinheiro' | 'debito' | 'credito' | 'crediario';
export type PosMode = 'meio' | 'destaque' | 'classico';

export interface Line {
  key: string;
  id: string;
  qty: number;
}

export interface CustomerDisplayItem {
  key: string;
  name: string;
  qtyLabel: string;
  unitPrice: number;
  total: number;
}

export interface CustomerDisplaySnapshot {
  mode: 'livre' | 'compra' | 'pix' | 'troco';
  storeName: string;
  items: CustomerDisplayItem[];
  lastItem: CustomerDisplayItem | null;
  itemCount: number;
  total: number;
  received: number;
  change: number;
  pixKey: string;
}

export interface SaleLine {
  name: string;
  qty: string;
  unit: number;
  total: number;
}

export interface Sale {
  code: string;
  day: string;
  time: string;
  lines: SaleLine[];
  total: number;
  method: Payment;
  received: number;
  change: number;
  customer: string;
}

export type Dialog =
  | { kind: 'abrir'; value: string }
  | { kind: 'pagamento'; method: Payment; received: string; customer: string; order?: number }
  | { kind: 'pesagem'; product: string; gross: number; tray: boolean }
  | { kind: 'comprovante'; sale: Sale }
  | { kind: 'preco'; query: string }
  | { kind: 'pedido'; number: number }
  | { kind: 'cobranca'; customer: string }
  | { kind: 'fechar'; counted: string }
  | { kind: 'resultado'; counted: number; expected: number }
  | { kind: 'copias'; copied: boolean };

export interface Auth {
  user: string;
  password: string;
  wrong: boolean;
}

export interface State {
  catalog: Product[];
  customers: Customer[];
  orders: Order[];
  open: boolean;
  float: number;
  cash: number;
  screen: Screen;
  category: string;
  query: string;
  cart: Line[];
  last: string | null;
  lastKey: string | null;
  nextLineKey: number;
  posMode: PosMode;
  customerDisplay: boolean;
  dialog: Dialog | null;
  auth: Auth | null;
  sales: Sale[];
  nextCode: number;
  clock: string;
  /** Data das vendas e hora em que o caixa abriu. */
  day: string;
  since: string;
  owner: boolean;
  dark: boolean;
  notice: string | null;
}

export type Action =
  | { t: 'abrir-valor'; value: string }
  | { t: 'abrir' }
  | { t: 'bipar'; id: string; qty?: number }
  | { t: 'passo'; id: string; by: 1 | -1 }
  | { t: 'tirar'; id: string; key?: string }
  | { t: 'limpar' }
  | { t: 'modo-caixa'; mode: PosMode }
  | { t: 'tela-fregues'; on?: boolean }
  | { t: 'finalizar' }
  | { t: 'forma'; method: Payment }
  | { t: 'recebido'; value: string }
  | { t: 'cliente'; id: string }
  | { t: 'confirmar' }
  | { t: 'senha-usuario'; value: string }
  | { t: 'senha'; value: string }
  | { t: 'autorizar' }
  | { t: 'fechar-janela' }
  | { t: 'pesar'; id: string; gross: number }
  | { t: 'bandeja'; on: boolean }
  | { t: 'peso'; gross: number }
  | { t: 'lancar' }
  | { t: 'ir'; screen: Screen }
  | { t: 'pedido'; number: number }
  | { t: 'cobrar-pedido'; number: number }
  | { t: 'cobrar-cliente'; id: string }
  | { t: 'fechar-caixa' }
  | { t: 'contado'; value: string }
  | { t: 'confirmar-fechamento' }
  | { t: 'copias' }
  | { t: 'copiar' }
  | { t: 'preco' }
  | { t: 'preco-busca'; value: string }
  | { t: 'busca'; value: string }
  | { t: 'categoria'; value: string }
  | { t: 'tema'; dark?: boolean }
  | { t: 'dona'; on: boolean }
  | { t: 'hora'; value: string };

/** Peso da bandeja de isopor, em kg. */
export const TRAY = 0.018;

export const round2 = (n: number) => Math.round((n + Number.EPSILON) * 100) / 100;

const decimal = new Intl.NumberFormat('pt-BR', { minimumFractionDigits: 2, maximumFractionDigits: 2 });
const weight = new Intl.NumberFormat('pt-BR', { minimumFractionDigits: 3, maximumFractionDigits: 3 });
export const money = (n: number) => `R$ ${decimal.format(n)}`;
export const plainMoney = (n: number) => decimal.format(n);
export const kilos = (n: number) => weight.format(n);

/** "1.234,50" ou "100" → número. */
export function parseMoney(raw: string): number {
  const n = Number(raw.replace(/[^\d,]/g, '').replace(',', '.'));
  return Number.isFinite(n) ? round2(n) : 0;
}

export const findProduct = (s: State, id: string) => s.catalog.find((item) => item.id === id);
export const findCustomer = (s: State, id: string) => s.customers.find((c) => c.id === id);

export const isWholesale = (item: Product, qty: number) => Boolean(item.wholesale && qty >= item.wholesale.min);
export const unitPrice = (item: Product, qty: number) => (isWholesale(item, qty) ? item.wholesale!.price : item.price);
export const lineTotal = (item: Product, qty: number) => round2(unitPrice(item, qty) * qty);

export function cartTotal(s: State): number {
  return round2(s.cart.reduce((sum, line) => {
    const item = findProduct(s, line.id);
    return item ? sum + lineTotal(item, line.qty) : sum;
  }, 0));
}

export const orderTotal = (o: Order) => round2(o.items.reduce((sum, i) => sum + i.total, 0));

/** Total que está sendo cobrado: o carrinho ou o pedido aberto. */
export function chargeTotal(s: State): number {
  if (s.dialog?.kind === 'pagamento' && s.dialog.order) {
    const order = s.orders.find((o) => o.number === (s.dialog as { order?: number }).order);
    return order ? orderTotal(order) : 0;
  }
  return cartTotal(s);
}

/** Peso líquido da pesagem aberta, sem ficar negativo. */
export const netWeight = (gross: number, tray: boolean) => Math.max(0, Math.round((gross - (tray ? TRAY : 0)) * 1000) / 1000);

const CASH = [100, 50, 20, 10, 5, 2, 1, 0.5, 0.25, 0.1, 0.05, 0.01] as const;

/** Quais notas e moedas separar para o troco. */
export function changeParts(change: number): { value: number; count: number }[] {
  let cents = Math.round(change * 100);
  const parts: { value: number; count: number }[] = [];
  for (const value of CASH) {
    const v = Math.round(value * 100);
    const count = Math.floor(cents / v);
    if (count > 0) parts.push({ value, count });
    cents -= count * v;
  }
  return parts;
}

/** Dinheiro que deveria estar na gaveta. */
export const expectedCash = (s: State) => round2(s.float + s.cash);

export const PAYMENT_NAME: Record<Payment, string> = {
  pix: 'PIX',
  dinheiro: 'Dinheiro',
  debito: 'Débito',
  credito: 'Crédito',
  crediario: 'Crediário',
};

export function initialState(over: Partial<State> = {}): State {
  return {
    catalog: PRODUCTS,
    customers: CUSTOMERS,
    orders: ORDERS,
    open: false,
    float: 0,
    cash: 0,
    screen: 'caixa',
    category: 'Todos',
    query: '',
    cart: [],
    last: null,
    lastKey: null,
    nextLineKey: 1,
    posMode: 'classico',
    customerDisplay: false,
    dialog: null,
    auth: null,
    sales: [],
    nextCode: 956,
    clock: '06:50',
    day: '22/12/2026',
    since: '06:50',
    owner: false,
    dark: false,
    notice: null,
    ...over,
  };
}

/** Quanto o cliente passaria a dever com esta venda. */
export function creditAfter(s: State): { customer: Customer; after: number; over: boolean } | null {
  if (s.dialog?.kind !== 'pagamento' || s.dialog.method !== 'crediario') return null;
  const customer = findCustomer(s, s.dialog.customer);
  if (!customer) return null;
  const after = round2(customer.debt + chargeTotal(s));
  return { customer, after, over: after > customer.limit };
}

function saleLines(s: State): SaleLine[] {
  if (s.dialog?.kind === 'pagamento' && s.dialog.order) {
    const order = s.orders.find((o) => o.number === (s.dialog as { order?: number }).order);
    return (order?.items ?? []).map((i) => ({ name: i.name, qty: String(i.qty), unit: round2(i.total / i.qty), total: i.total }));
  }
  return s.cart.flatMap((line) => {
    const item = findProduct(s, line.id);
    if (!item) return [];
    return [{ name: item.name, qty: item.unit === 'kg' ? `${kilos(line.qty)} kg` : String(line.qty), unit: unitPrice(item, line.qty), total: lineTotal(item, line.qty) }];
  });
}

function finishSale(s: State): State {
  if (s.dialog?.kind !== 'pagamento') return s;
  const d = s.dialog;
  const total = chargeTotal(s);
  const credit = creditAfter(s);
  const received = d.method === 'dinheiro' ? parseMoney(d.received) || total : total;
  const sale: Sale = {
    code: `VD-${s.nextCode}`,
    day: s.day,
    time: s.clock,
    lines: saleLines(s),
    total,
    method: d.method,
    received,
    change: d.method === 'dinheiro' ? round2(received - total) : 0,
    customer: credit?.customer.name ?? 'Consumidor Final',
  };
  return {
    ...s,
    customers: credit ? s.customers.map((c) => (c.id === credit.customer.id ? { ...c, debt: credit.after, last: s.day } : c)) : s.customers,
    orders: d.order ? s.orders.filter((o) => o.number !== d.order) : s.orders,
    cash: d.method === 'dinheiro' ? round2(s.cash + total) : s.cash,
    sales: [...s.sales, sale],
    nextCode: s.nextCode + 1,
    cart: d.order ? s.cart : [],
    last: null,
    lastKey: null,
    auth: null,
    dialog: { kind: 'comprovante', sale },
    notice: null,
  };
}

function addToCart(s: State, id: string, qty: number): State {
  const item = findProduct(s, id);
  if (!item || !s.open) return s;
  if (item.unit === 'kg') {
    const key = `${id}#${s.nextLineKey}`;
    return {
      ...s,
      cart: [...s.cart, { key, id, qty: Math.round(qty * 1000) / 1000 }],
      last: id,
      lastKey: key,
      nextLineKey: s.nextLineKey + 1,
      screen: 'caixa',
      query: '',
      notice: null,
    };
  }
  const found = s.cart.find((l) => l.id === id);
  const cart = found
    ? s.cart.map((l) => (l.id === id ? { ...l, qty: Math.round((l.qty + qty) * 1000) / 1000 } : l))
    : [...s.cart, { key: id, id, qty }];
  return { ...s, cart, last: id, lastKey: id, screen: 'caixa', query: '', notice: null };
}

export function reducer(s: State, a: Action): State {
  switch (a.t) {
    case 'abrir-valor':
      return { ...s, dialog: { kind: 'abrir', value: a.value } };
    case 'abrir': {
      const float = s.dialog?.kind === 'abrir' ? parseMoney(s.dialog.value) : 0;
      return { ...s, open: true, since: s.clock, float, cash: 0, dialog: null, notice: `Caixa 1 aberto com ${money(float)}` };
    }
    case 'bipar': {
      const item = findProduct(s, a.id);
      if (!item) return s;
      if (!s.open) return { ...s, dialog: { kind: 'abrir', value: '150,00' } };
      if (item.unit === 'kg') return { ...s, screen: 'caixa', dialog: { kind: 'pesagem', product: a.id, gross: a.qty ?? 0.418, tray: true } };
      return addToCart(s, a.id, a.qty ?? 1);
    }
    case 'passo': {
      const line = s.cart.find((l) => l.id === a.id);
      if (!line) return s;
      const qty = line.qty + a.by;
      if (qty <= 0) return { ...s, cart: s.cart.filter((l) => l.key !== line.key), last: null, lastKey: null };
      return { ...s, cart: s.cart.map((l) => (l.key === line.key ? { ...l, qty } : l)), last: a.id, lastKey: line.key };
    }
    case 'tirar': {
      const cart = a.key ? s.cart.filter((l) => l.key !== a.key) : s.cart.filter((l) => l.id !== a.id);
      const lastLine = cart[cart.length - 1] ?? null;
      return { ...s, cart, last: lastLine?.id ?? null, lastKey: lastLine?.key ?? null };
    }
    case 'limpar':
      return { ...s, cart: [], last: null, lastKey: null, dialog: null, auth: null };
    case 'modo-caixa':
      return { ...s, posMode: a.mode };
    case 'tela-fregues':
      return { ...s, customerDisplay: a.on ?? !s.customerDisplay };
    case 'finalizar':
      if (!s.open) return { ...s, dialog: { kind: 'abrir', value: '150,00' } };
      if (!s.cart.length) return { ...s, notice: 'Passe ao menos um produto antes de cobrar.' };
      return { ...s, screen: 'caixa', dialog: { kind: 'pagamento', method: 'dinheiro', received: '', customer: 'lucia' }, notice: null };
    case 'forma':
      return s.dialog?.kind === 'pagamento' ? { ...s, dialog: { ...s.dialog, method: a.method } } : s;
    case 'recebido':
      return s.dialog?.kind === 'pagamento' ? { ...s, dialog: { ...s.dialog, method: 'dinheiro', received: a.value }, notice: null } : s;
    case 'cliente':
      return s.dialog?.kind === 'pagamento' ? { ...s, dialog: { ...s.dialog, method: 'crediario', customer: a.id } } : s;
    case 'confirmar': {
      if (s.dialog?.kind !== 'pagamento') return s;
      if (s.dialog.method === 'dinheiro' && s.dialog.received && parseMoney(s.dialog.received) < chargeTotal(s)) {
        return { ...s, notice: `Faltam ${money(round2(chargeTotal(s) - parseMoney(s.dialog.received)))} para completar a venda.` };
      }
      if (creditAfter(s)?.over && !s.auth) return { ...s, auth: { user: '', password: '', wrong: false } };
      return finishSale(s);
    }
    case 'senha-usuario':
      return s.auth ? { ...s, auth: { ...s.auth, user: a.value, wrong: false } } : s;
    case 'senha':
      return s.auth ? { ...s, auth: { ...s.auth, password: a.value, wrong: false } } : s;
    case 'autorizar':
      if (!s.auth) return s;
      return s.auth.password === OWNER_PASSWORD ? finishSale(s) : { ...s, auth: { ...s.auth, password: '', wrong: true } };
    case 'fechar-janela':
      return s.auth ? { ...s, auth: null } : { ...s, dialog: null };
    case 'pesar':
      return { ...s, screen: 'caixa', dialog: { kind: 'pesagem', product: a.id, gross: a.gross, tray: false } };
    case 'bandeja':
      return s.dialog?.kind === 'pesagem' ? { ...s, dialog: { ...s.dialog, tray: a.on } } : s;
    case 'peso':
      return s.dialog?.kind === 'pesagem' ? { ...s, dialog: { ...s.dialog, gross: a.gross } } : s;
    case 'lancar': {
      if (s.dialog?.kind !== 'pesagem') return s;
      const net = netWeight(s.dialog.gross, s.dialog.tray);
      const base = { ...s, dialog: null };
      return net > 0 ? addToCart(base, s.dialog.product, net) : base;
    }
    case 'ir':
      return { ...s, screen: a.screen, dialog: null, auth: null, notice: null, owner: a.screen === 'painel' ? true : s.owner };
    case 'pedido':
      return { ...s, screen: 'pedidos', dialog: { kind: 'pedido', number: a.number } };
    case 'cobrar-pedido':
      return s.orders.some((o) => o.number === a.number)
        ? { ...s, dialog: { kind: 'pagamento', method: 'pix', received: '', customer: 'lucia', order: a.number } }
        : s;
    case 'cobrar-cliente':
      return { ...s, screen: 'clientes', dialog: { kind: 'cobranca', customer: a.id } };
    case 'fechar-caixa':
      return s.open ? { ...s, screen: 'caixa', dialog: { kind: 'fechar', counted: '' } } : { ...s, dialog: { kind: 'abrir', value: '150,00' } };
    case 'contado':
      return s.dialog?.kind === 'fechar' ? { ...s, dialog: { ...s.dialog, counted: a.value } } : s;
    case 'confirmar-fechamento': {
      if (s.dialog?.kind !== 'fechar') return s;
      if (!s.dialog.counted.trim()) return { ...s, notice: 'Conte o dinheiro da gaveta e informe o total.' };
      return { ...s, open: false, cart: [], last: null, notice: null, dialog: { kind: 'resultado', counted: parseMoney(s.dialog.counted), expected: expectedCash(s) } };
    }
    case 'copias':
      return { ...s, dialog: { kind: 'copias', copied: false } };
    case 'copiar':
      return s.dialog?.kind === 'copias' ? { ...s, dialog: { kind: 'copias', copied: true } } : s;
    case 'preco':
      return { ...s, dialog: { kind: 'preco', query: '' } };
    case 'preco-busca':
      return s.dialog?.kind === 'preco' ? { ...s, dialog: { kind: 'preco', query: a.value } } : s;
    case 'busca':
      return { ...s, query: a.value };
    case 'categoria':
      return { ...s, category: a.value, query: '' };
    case 'tema':
      return { ...s, dark: a.dark ?? !s.dark };
    case 'dona':
      return { ...s, owner: a.on };
    case 'hora':
      return { ...s, clock: a.value };
  }
}

export const replay = (from: State, actions: readonly Action[]): State => actions.reduce(reducer, from);

const plain = (s: string) => s.normalize('NFD').replace(/[\u0300-\u036f]/g, '').toLowerCase();

/** Produtos que aparecem no catálogo com a busca e a categoria atuais. */
export function visibleProducts(s: State): Product[] {
  const q = plain(s.query.trim());
  return s.catalog.filter((item) => (q ? plain(item.name).includes(q) : s.category === 'Todos' || item.category === s.category));
}

export const categories = (s: State): { name: string; count: number }[] => {
  const count = new Map<string, number>();
  for (const item of s.catalog) count.set(item.category, (count.get(item.category) ?? 0) + 1);
  return [{ name: 'Todos', count: s.catalog.length }, ...[...count].sort(([a], [b]) => a.localeCompare(b, 'pt-BR')).map(([name, n]) => ({ name, count: n }))];
};

/** Caixa como estava às 19:55 na loja de demonstração, pronto para fechar. */
export const closingState = (over: Partial<State> = {}): State =>
  initialState({ open: true, float: DAY.float, cash: round2(DAY.cashSales + DAY.received - DAY.withdrawn), clock: '19:55', dark: true, ...over });

/** Foto pública enviada para a Tela do freguês (2º monitor): nunca expõe cliente, dívida ou limite. */
export function customerDisplayView(s: State): CustomerDisplaySnapshot {
  const base: CustomerDisplaySnapshot = {
    mode: 'livre',
    storeName: STORE.name,
    items: [],
    lastItem: null,
    itemCount: 0,
    total: 0,
    received: 0,
    change: 0,
    pixKey: '',
  };

  if (s.dialog?.kind === 'comprovante' && s.dialog.sale.method === 'dinheiro' && s.dialog.sale.change > 0) {
    return {
      ...base,
      mode: 'troco',
      total: s.dialog.sale.total,
      received: s.dialog.sale.received,
      change: s.dialog.sale.change,
    };
  }

  const items: CustomerDisplayItem[] = s.cart.flatMap((line) => {
    const item = findProduct(s, line.id);
    if (!item) return [];
    const uPrice = unitPrice(item, line.qty);
    return [{
      key: line.key,
      name: item.name,
      qtyLabel: item.unit === 'kg' ? `${kilos(line.qty)} kg` : `${line.qty} un`,
      unitPrice: uPrice,
      total: lineTotal(item, line.qty),
    }];
  });
  const total = chargeTotal(s);
  const itemCount = s.cart.reduce((sum, line) => {
    const item = findProduct(s, line.id);
    if (!item) return sum;
    return sum + (item.unit === 'kg' ? 1 : line.qty);
  }, 0);
  const lastItem = (s.lastKey ? items.find((i) => i.key === s.lastKey) : null) ?? items[items.length - 1] ?? null;

  if (s.dialog?.kind === 'pagamento' && total > 0) {
    if (s.dialog.method === 'pix') {
      return { ...base, mode: 'pix', items, lastItem, itemCount, total, pixKey: STORE.document };
    }
    if (s.dialog.method === 'dinheiro') {
      const received = parseMoney(s.dialog.received);
      if (received >= total && received > 0) {
        return { ...base, mode: 'troco', items, lastItem, itemCount, total, received, change: round2(received - total) };
      }
    }
    // Débito, crédito, dinheiro sem valor ou crediário: mostra só a compra, sem expor dados do cliente.
    return { ...base, mode: 'compra', items, lastItem, itemCount, total };
  }

  if (items.length > 0) {
    return { ...base, mode: 'compra', items, lastItem, itemCount, total };
  }

  return base;
}
