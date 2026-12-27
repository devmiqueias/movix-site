import { test } from 'node:test';
import assert from 'node:assert/strict';
import { buildCatalog, buildCustomers, DAY, OWNER_PASSWORD, PRODUCTS } from '../src/movix/data.ts';
import {
  cartTotal, changeParts, closingState, creditAfter, customerDisplayView, expectedCash, initialState, kilos, lineTotal, money, netWeight,
  orderTotal, parseMoney, reducer, replay, visibleProducts, type Action,
} from '../src/movix/state.ts';

const open: Action[] = [{ t: 'abrir-valor', value: '150,00' }, { t: 'abrir' }];
const breakfast: Action[] = [
  { t: 'bipar', id: 'pao', qty: 6 }, { t: 'bipar', id: 'leite', qty: 2 }, { t: 'bipar', id: 'cafe' },
  { t: 'bipar', id: 'margarina' }, { t: 'bipar', id: 'ovos' },
];

test('valores em reais usam vírgula e aceitam digitação solta', () => {
  assert.equal(money(1234.5), 'R$ 1.234,50');
  assert.equal(parseMoney('100'), 100);
  assert.equal(parseMoney('R$ 1.500,75'), 1500.75);
  assert.equal(parseMoney('abc'), 0);
});

test('a compra do café da manhã dá R$ 56,27 e o troco de R$ 100 vem separado', () => {
  let s = replay(initialState(), [...open, ...breakfast]);
  assert.equal(cartTotal(s), 56.27);
  assert.equal(s.last, 'ovos');
  s = replay(s, [{ t: 'finalizar' }, { t: 'recebido', value: '100' }, { t: 'confirmar' }]);
  assert.equal(s.dialog?.kind, 'comprovante');
  assert.equal(s.sales[0].change, 43.73);
  assert.deepEqual(changeParts(43.73), [
    { value: 20, count: 2 }, { value: 2, count: 1 }, { value: 1, count: 1 }, { value: 0.5, count: 1 }, { value: 0.1, count: 2 }, { value: 0.01, count: 3 },
  ]);
  assert.equal(expectedCash(s), 206.27);
  assert.equal(s.cart.length, 0);
});

test('dinheiro que não cobre a venda não fecha a venda', () => {
  const s = replay(initialState(), [...open, ...breakfast, { t: 'finalizar' }, { t: 'recebido', value: '50' }, { t: 'confirmar' }]);
  assert.equal(s.dialog?.kind, 'pagamento');
  assert.match(s.notice ?? '', /Faltam R\$ 6,27/);
});

test('com o caixa fechado, bipar ou cobrar pede a abertura', () => {
  assert.equal(reducer(initialState(), { t: 'bipar', id: 'pao' }).dialog?.kind, 'abrir');
  assert.equal(reducer(initialState(), { t: 'finalizar' }).dialog?.kind, 'abrir');
});

test('a balança desconta a bandeja: 0,418 kg viram 0,400 kg e R$ 19,96', () => {
  assert.equal(netWeight(0.418, true), 0.4);
  assert.equal(netWeight(0.01, true), 0);
  const s = replay(initialState(), [...open, { t: 'pesar', id: 'queijo', gross: 0.418 }, { t: 'bandeja', on: true }, { t: 'lancar' }]);
  assert.equal(kilos(s.cart[0].qty), '0,400');
  assert.equal(cartTotal(s), 19.96);
});

test('o atacado entra sozinho na 12ª lata', () => {
  const beer = PRODUCTS.find((x) => x.id === 'cerveja')!;
  assert.equal(lineTotal(beer, 11), 49.39);
  assert.equal(lineTotal(beer, 12), 50.28);
});

test('crediário acima do limite só passa com a senha da dona', () => {
  const sale: Action[] = [...open, { t: 'bipar', id: 'arroz' }, { t: 'bipar', id: 'cafe' }, { t: 'bipar', id: 'leite', qty: 2 }, { t: 'finalizar' }, { t: 'cliente', id: 'lucia' }];
  let s = replay(initialState(), sale);
  assert.deepEqual([creditAfter(s)?.after, creditAfter(s)?.over], [169.31, true]);
  s = reducer(s, { t: 'confirmar' });
  assert.ok(s.auth, 'abre a autorização');
  assert.equal(s.sales.length, 0);
  const wrong = replay(s, [{ t: 'senha', value: '0000' }, { t: 'autorizar' }]);
  assert.equal(wrong.auth?.wrong, true);
  assert.equal(wrong.sales.length, 0);
  const ok = replay(s, [{ t: 'senha', value: OWNER_PASSWORD }, { t: 'autorizar' }]);
  assert.equal(ok.sales[0].customer, 'Dona Lúcia');
  assert.equal(ok.customers.find((c) => c.id === 'lucia')?.debt, 169.31);
});

test('os seis pedidos somam R$ 429,00 e a entrega cobrada sai da lista', () => {
  const s = initialState({ open: true });
  assert.equal(s.orders.reduce((sum, o) => sum + orderTotal(o), 0), 429);
  const paid = replay(s, [{ t: 'cobrar-pedido', number: 4 }, { t: 'confirmar' }]);
  assert.equal(paid.sales[0].total, 158);
  assert.equal(paid.orders.length, 5);
});

test('o fechamento do dia bate com o dinheiro contado', () => {
  const s = closingState();
  assert.equal(expectedCash(s), 138.16);
  assert.equal(DAY.methods.reduce((n, m) => n + m.sales, 0), DAY.sales);
  assert.equal(Math.round(DAY.methods.reduce((n, m) => n + m.total, 0) * 100) / 100, DAY.total);
  const blank = replay(s, [{ t: 'fechar-caixa' }, { t: 'confirmar-fechamento' }]);
  assert.equal(blank.dialog?.kind, 'fechar', 'sem contar não fecha');
  const done = replay(s, [{ t: 'fechar-caixa' }, { t: 'contado', value: '138,16' }, { t: 'confirmar-fechamento' }]);
  assert.deepEqual(done.dialog, { kind: 'resultado', counted: 138.16, expected: 138.16 });
  assert.equal(done.open, false);
});

test('repetir as ações dá sempre a mesma tela e não altera o estado inicial', () => {
  const start = initialState();
  const copy = structuredClone(start);
  assert.deepEqual(replay(start, [...open, ...breakfast]), replay(start, [...open, ...breakfast]));
  assert.deepEqual(start, copy);
});

test('a busca ignora acento e o painel do site muda preço, produto e cliente do modo livre', () => {
  assert.deepEqual(visibleProducts(initialState({ query: 'cafe' })).map((x) => x.id), ['cafe']);
  const catalog = buildCatalog({ products: [{ name: 'Pão Francês', price: '1,10', unit: 'UN' }, { name: 'Vassoura', price: '18,00', unit: 'UN' }, { name: '', price: '2', unit: 'UN' }] });
  assert.equal(catalog.find((x) => x.id === 'pao')?.price, 1.1);
  assert.equal(catalog.find((x) => x.id === 'vassoura')?.price, 18);
  assert.equal(catalog.length, PRODUCTS.length + 1);
  const people = buildCustomers({ customer: 'Seu Zé do Bar', customerDebt: '200,00', customerLimit: '350,00' });
  assert.deepEqual([people.find((c) => c.id === 'seu-ze')?.debt, people.find((c) => c.id === 'seu-ze')?.limit], [200, 350]);
});

test('cada pesagem entra numa linha separada e remover uma bandeja mantém a outra', () => {
  let s = replay(initialState(), [
    ...open,
    { t: 'pesar', id: 'queijo', gross: 0.418 }, { t: 'bandeja', on: true }, { t: 'lancar' },
    { t: 'pesar', id: 'queijo', gross: 0.338 }, { t: 'bandeja', on: true }, { t: 'lancar' },
  ]);
  assert.equal(s.cart.length, 2);
  assert.notEqual(s.cart[0].key, s.cart[1].key);
  assert.equal(kilos(s.cart[0].qty), '0,400');
  assert.equal(kilos(s.cart[1].qty), '0,320');
  assert.equal(cartTotal(s), 35.93);
  s = reducer(s, { t: 'tirar', id: 'queijo', key: s.cart[0].key });
  assert.equal(s.cart.length, 1);
  assert.equal(kilos(s.cart[0].qty), '0,320');
});

test('modos do caixa trocam sem perder a venda em andamento', () => {
  let s = replay(initialState({ posMode: 'meio' }), [...open, { t: 'bipar', id: 'cafe' }]);
  s = reducer(s, { t: 'modo-caixa', mode: 'destaque' });
  assert.equal(s.posMode, 'destaque');
  assert.equal(s.cart.length, 1);
  s = reducer(s, { t: 'modo-caixa', mode: 'classico' });
  assert.equal(s.posMode, 'classico');
  assert.equal(cartTotal(s), 18.9);
});

test('tela do freguês é opcional, acompanha compra, PIX e troco e nunca vaza crediário', () => {
  let s = initialState({ open: true });
  assert.equal(s.customerDisplay, false);
  assert.equal(customerDisplayView(s).mode, 'livre');

  s = replay(s, [{ t: 'tela-fregues', on: true }, { t: 'bipar', id: 'cafe' }, { t: 'bipar', id: 'pao', qty: 6 }]);
  assert.equal(s.customerDisplay, true);
  const compra = customerDisplayView(s);
  assert.equal(compra.mode, 'compra');
  assert.equal(compra.items.length, 2);
  assert.equal(compra.total, 24.3);

  const pix = customerDisplayView(replay(s, [{ t: 'finalizar' }, { t: 'forma', method: 'pix' }]));
  assert.equal(pix.mode, 'pix');
  assert.equal(pix.total, 24.3);
  assert.ok(pix.pixKey);

  const troco = customerDisplayView(replay(s, [{ t: 'finalizar' }, { t: 'recebido', value: '50' }]));
  assert.equal(troco.mode, 'troco');
  assert.equal(troco.received, 50);
  assert.equal(troco.change, 25.7);

  const crediario = customerDisplayView(replay(s, [{ t: 'finalizar' }, { t: 'cliente', id: 'lucia' }]));
  assert.equal(crediario.mode, 'compra');
  assert.doesNotMatch(JSON.stringify(crediario), /Lúcia|crediário|limite|dívida/i);
});
