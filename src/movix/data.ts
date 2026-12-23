// Loja de demonstração "Mercadinho Boa Praça": dados fictícios, os mesmos das telas reais do Movix 2.19.
import type { SiteDemo } from '../types/site';

export type Unit = 'un' | 'kg';

export interface Product {
  id: string;
  name: string;
  price: number;
  unit: Unit;
  category: string;
  stock: number;
  /** Estoque mínimo: abaixo dele a etiqueta fica preta. */
  min: number;
  /** Posição na folha de miniaturas (img/cena/miniaturas.webp). */
  thumb?: number;
  wholesale?: { min: number; price: number };
}

export interface Customer {
  id: string;
  name: string;
  phone: string;
  debt: number;
  limit: number;
  last: string;
}

export interface OrderItem {
  qty: number;
  name: string;
  total: number;
  addon?: string;
  note?: string;
}

export interface Order {
  number: number;
  label: string;
  service: 'Mesa' | 'Balcão' | 'Entrega';
  time: string;
  items: OrderItem[];
}

export const STORE = {
  name: 'Mercadinho Boa Praça',
  initials: 'MB',
  city: 'Ilhéus - BA',
  address: 'Rua das Flores, 88 - Centro - Ilhéus - BA',
  document: '12.345.678/0001-95',
  phone: '(73) 3231-5566',
  operator: 'Davi Santos',
  owner: 'Rosa Almeida',
} as const;

const p = (
  id: string,
  name: string,
  price: number,
  category: string,
  stock: number,
  min: number,
  thumb?: number,
  extra: Partial<Product> = {},
): Product => ({ id, name, price, unit: 'un', category, stock, min, thumb, ...extra });

const kg: Partial<Product> = { unit: 'kg' };

export const PRODUCTS: Product[] = [
  p('amendoim', 'Amendoim Torrado 150g', 5.49, 'Mercearia', 24, 10, 2),
  p('arroz', 'Arroz Tipo 1 5kg', 27.9, 'Mercearia', 26, 10, 3),
  p('acucar', 'Açúcar Cristal 1kg', 4.99, 'Mercearia', 41, 12, 0),
  p('agua', 'Água Mineral 500ml', 2.5, 'Bebidas', 96, 48, 1, { wholesale: { min: 12, price: 1.79 } }),
  p('banana', 'Banana Prata', 5.99, 'Hortifruti', 16.5, 5, 4, kg),
  p('batata', 'Batata Inglesa', 6.49, 'Hortifruti', 18.1, 5, undefined, kg),
  p('cafe', 'Café Torrado e Moído 500g', 18.9, 'Mercearia', 9, 12, 5),
  p('carvao', 'Carvão Vegetal 3kg', 17.9, 'Gelo e carvão', 22, 8, 6),
  p('cebola', 'Cebola', 5.49, 'Hortifruti', 13.8, 4, undefined, kg),
  p('cerveja', 'Cerveja Pilsen Lata 350ml', 4.49, 'Bebidas', 214, 96, 7, { wholesale: { min: 12, price: 4.19 } }),
  p('detergente', 'Detergente Limão 500ml', 2.99, 'Limpeza', 36, 12, 9),
  p('energetico', 'Energético Lata 473ml', 9.49, 'Bebidas', 31, 12, 10),
  p('feijao', 'Feijão Carioca 1kg', 8.49, 'Mercearia', 34, 12, 11),
  p('gelo', 'Gelo em Cubos 5kg', 11, 'Gelo e carvão', 6, 10, 12),
  p('leite', 'Leite Integral 1L', 5.79, 'Frios e laticínios', 91, 24, 13, { wholesale: { min: 12, price: 5.29 } }),
  p('macarrao', 'Macarrão Espaguete 500g', 4.29, 'Mercearia', 37, 12, 14),
  p('margarina', 'Margarina 500g', 7.49, 'Frios e laticínios', 17, 8, 15),
  p('oleo', 'Óleo de Soja 900ml', 7.99, 'Mercearia', 29, 12, 16),
  p('ovos', 'Ovos Vermelhos Dúzia', 12.9, 'Frios e laticínios', 15, 8, 17),
  p('papel', 'Papel Higiênico 4 rolos', 7.49, 'Higiene', 24, 10, 19),
  p('pao', 'Pão Francês', 0.9, 'Padaria', 140, 50, 18),
  p('queijo', 'Queijo Coalho', 49.9, 'Frios e laticínios', 7.4, 2, 20, kg),
  p('refri', 'Refrigerante Cola 2L', 10.99, 'Bebidas', 38, 24, 8, { wholesale: { min: 6, price: 9.99 } }),
  p('sabao', 'Sabão em Pó 800g', 12.9, 'Limpeza', 13, 6, 21),
  p('salgadinho', 'Salgadinho de Batata 90g', 7.99, 'Mercearia', 33, 12, 22),
  p('tomate', 'Tomate', 8.99, 'Hortifruti', 11.2, 4, 23, kg),
];

export const CUSTOMERS: Customer[] = [
  { id: 'mare-alta', name: 'Restaurante Maré Alta', phone: '(73) 90000-2222', debt: 278.73, limit: 800, last: '17/12/2026' },
  { id: 'seu-ze', name: 'Seu Zé do Bar', phone: '(73) 90000-1111', debt: 177.76, limit: 300, last: '19/12/2026' },
  { id: 'pousada', name: 'Pousada Brisa do Mar', phone: '(73) 90000-5555', debt: 152.26, limit: 600, last: '18/12/2026' },
  { id: 'tonho', name: 'Bar do Tonho', phone: '(73) 90000-4444', debt: 111.56, limit: 400, last: '15/12/2026' },
  { id: 'lucia', name: 'Dona Lúcia', phone: '(73) 90000-3333', debt: 110.93, limit: 150, last: '20/12/2026' },
  { id: 'neuza', name: 'Barraca da Neuza', phone: '(73) 90000-7777', debt: 62.9, limit: 250, last: '21/12/2026' },
];

export const ORDERS: Order[] = [
  {
    number: 6, label: 'Mesa 4', service: 'Mesa', time: '12:12',
    items: [
      { qty: 1, name: 'X-Burguer', total: 22, addon: 'Bacon', note: 'sem cebola' },
      { qty: 1, name: 'Batata Frita Porção', total: 14 },
      { qty: 2, name: 'Suco de Laranja 400ml', total: 16 },
    ],
  },
  { number: 5, label: 'Mesa 2', service: 'Mesa', time: '12:11', items: [{ qty: 4, name: 'Pastel de Carne', total: 36 }, { qty: 2, name: 'Suco de Laranja 400ml', total: 16 }] },
  { number: 4, label: 'Pousada Brisa do Mar', service: 'Entrega', time: '12:09', items: [{ qty: 4, name: 'X-Burguer', total: 72 }, { qty: 2, name: 'X-Salada', total: 38 }, { qty: 6, name: 'Suco de Laranja 400ml', total: 48 }] },
  { number: 3, label: 'Dona Lúcia', service: 'Entrega', time: '12:07', items: [{ qty: 2, name: 'X-Bacon', total: 46 }, { qty: 1, name: 'Batata Frita Porção', total: 14 }] },
  { number: 2, label: 'Carla', service: 'Balcão', time: '12:04', items: [{ qty: 2, name: 'Pastel de Carne', total: 18 }, { qty: 1, name: 'Suco de Laranja 400ml', total: 8 }] },
  { number: 1, label: 'Mesa 7', service: 'Mesa', time: '12:02', items: [{ qty: 3, name: 'X-Salada', total: 57 }, { qty: 3, name: 'Suco de Laranja 400ml', total: 24 }] },
];

/** Resultado do turno e dos últimos 30 dias, como nas telas reais da loja de demonstração. */
export const DAY = {
  float: 150,
  cashSales: 148.16,
  received: 40,
  withdrawn: 200,
  sales: 27,
  total: 893.61,
  methods: [
    { name: 'PIX', sales: 16, total: 550.92 },
    { name: 'Dinheiro', sales: 4, total: 148.16 },
    { name: 'Cartão de crédito', sales: 4, total: 122.78 },
    { name: 'Cartão de débito', sales: 3, total: 71.75 },
  ],
} as const;

export const MONTH = {
  revenue: 40836.73,
  orders: 981,
  cost: 24389.7,
  gross: 16447.03,
  losses: 16.4,
  net: 16430.63,
  purchases: 5746.3,
  margin: '40,3%',
  top: [
    { name: 'Cerveja Pilsen Lata 350ml', volume: '1.727 un.', total: 7444.63 },
    { name: 'Arroz Tipo 1 5kg', volume: '126 un.', total: 3515.4 },
    { name: 'Leite Integral 1L', volume: '546 un.', total: 3155.34 },
  ],
} as const;

/** Senha da dona da loja só nesta simulação. */
export const OWNER_PASSWORD = '1234';

const plain = (s: string) => s.normalize('NFD').replace(/[\u0300-\u036f]/g, '').toLowerCase().trim();

const toNumber = (raw: string) => {
  const n = Number(String(raw || '').replace(/[^\d,.]/g, '').replace(/\./g, '').replace(',', '.'));
  return Number.isFinite(n) ? n : 0;
};

/** Catálogo do modo livre: a loja da demonstração com os preços e produtos editados no painel do site. */
export function buildCatalog(demo?: Pick<SiteDemo, 'products'>): Product[] {
  const list = PRODUCTS.map((item) => ({ ...item }));
  for (const d of demo?.products ?? []) {
    const price = toNumber(d.price);
    if (!d.name?.trim() || price <= 0) continue;
    const known = list.find((item) => plain(item.name) === plain(d.name));
    if (known) {
      if (known.price !== price) Object.assign(known, { price, wholesale: undefined });
    } else {
      list.push({ id: plain(d.name).replace(/[^a-z0-9]+/g, '-'), name: d.name.trim(), price, unit: /^kg$/i.test(d.unit) ? 'kg' : 'un', category: 'Outros', stock: 24, min: 6 });
    }
  }
  return list.sort((a, b) => a.name.localeCompare(b.name, 'pt-BR'));
}

/** Clientes do modo livre: o cliente de exemplo do painel entra (ou é atualizado) na lista. */
export function buildCustomers(demo?: Pick<SiteDemo, 'customer' | 'customerDebt' | 'customerLimit'>): Customer[] {
  const list = CUSTOMERS.map((c) => ({ ...c }));
  const name = demo?.customer?.trim();
  if (!name) return list;
  const debt = toNumber(demo!.customerDebt);
  const limit = toNumber(demo!.customerLimit);
  const known = list.find((c) => plain(c.name) === plain(name));
  if (known) Object.assign(known, { debt, limit: limit || known.limit });
  else list.unshift({ id: plain(name).replace(/[^a-z0-9]+/g, '-'), name, phone: '(73) 90000-0000', debt, limit, last: '20/12/2026' });
  return list;
}
