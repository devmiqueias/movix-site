// Testes da lógica do pedido de orçamento. Rodar: npm test
import { test } from 'node:test';
import assert from 'node:assert/strict';
import {
  EMPTY_QUOTE,
  buildPlanOptions,
  buildQuoteMessage,
  cleanLine,
  cleanNotes,
  toggleNeed,
  validateQuote,
  type QuoteForm,
} from '../src/utils/quote.ts';

const TYPES = ['Mercadinho ou mercearia', 'Distribuidora de bebidas'];
const NEEDS = ['Controle de fiado', 'Balança', 'Nota fiscal (NFC-e)'];
const INTRO = 'Olá, Brantec! Quero um orçamento do Movix PDV.';

const filled = (over: Partial<QuoteForm> = {}): QuoteForm => ({
  ...EMPTY_QUOTE,
  name: 'Maria',
  businessType: TYPES[0],
  ...over,
});

test('exige nome e tipo de comércio', () => {
  const errors = validateQuote(EMPTY_QUOTE, TYPES);
  assert.ok(errors.name);
  assert.ok(errors.businessType);
});

test('aceita o formulário mínimo preenchido', () => {
  assert.deepEqual(validateQuote(filled(), TYPES), {});
});

test('recusa nome só com espaços e tipo de comércio fora da lista', () => {
  const errors = validateQuote(filled({ name: '   ', businessType: 'Banco' }), TYPES);
  assert.ok(errors.name);
  assert.ok(errors.businessType);
});

test('tipo de comércio vazio não vale, mesmo se a lista do painel tiver item em branco', () => {
  const errors = validateQuote(filled({ businessType: '' }), [...TYPES, '']);
  assert.ok(errors.businessType);
});

test('mensagem traz só os campos preenchidos', () => {
  const msg = buildQuoteMessage(filled(), INTRO);
  assert.match(msg, /^Olá, Brantec!/);
  assert.match(msg, /Nome: Maria/);
  assert.match(msg, /Comércio: Mercadinho ou mercearia/);
  assert.match(msg, /Computadores de caixa: 1/);
  assert.match(msg, /Formato: Ainda não sei/);
  assert.doesNotMatch(msg, /Loja:|Cidade:|Preciso de:|Observação:/);
});

test('mensagem completa lista necessidades e observação', () => {
  const msg = buildQuoteMessage(
    filled({
      store: 'Mercadinho Bom Preço',
      city: 'Itabuna (BA)',
      registers: '2',
      plan: 'Anual',
      needs: ['Controle de fiado', 'Balança'],
      notes: 'Tenho balança Toledo.\n\n\n\nQuero ver o fiado.',
    }),
    INTRO,
  );
  assert.match(msg, /Loja: Mercadinho Bom Preço/);
  assert.match(msg, /Cidade: Itabuna \(BA\)/);
  assert.match(msg, /Computadores de caixa: 2/);
  assert.match(msg, /Formato: Anual/);
  assert.match(msg, /Preciso de: Controle de fiado, Balança/);
  assert.match(msg, /Observação: Tenho balança Toledo\.\n\nQuero ver o fiado\./);
});

test('valores fora das opções voltam para o padrão', () => {
  const msg = buildQuoteMessage(filled({ plan: 'Grátis', registers: '99' }), INTRO);
  assert.match(msg, /Formato: Ainda não sei/);
  assert.match(msg, /Computadores de caixa: 1/);
});

test('planos do formulário seguem os nomes do painel', () => {
  const options = buildPlanOptions(['Mensal', ' Anual ', '', 'Mensal', 'Vitalícia Plus']);
  assert.deepEqual(options, ['Ainda não sei', 'Mensal', 'Anual', 'Vitalícia Plus']);
  const msg = buildQuoteMessage(filled({ plan: 'Vitalícia Plus' }), INTRO, options);
  assert.match(msg, /Formato: Vitalícia Plus/);
});

test('campos de uma linha perdem quebras de linha e respeitam o limite', () => {
  assert.equal(cleanLine('  Maria \n da   Silva ', 60), 'Maria da Silva');
  assert.equal(cleanLine('x'.repeat(100), 60).length, 60);
  assert.equal(cleanNotes('a'.repeat(500)).length, 400);
});

test('toggleNeed não altera a lista original e mantém a ordem das opções', () => {
  const original = ['Balança'];
  const next = toggleNeed(original, 'Controle de fiado', NEEDS);
  assert.deepEqual(original, ['Balança']);
  assert.deepEqual(next, ['Controle de fiado', 'Balança']);
  assert.deepEqual(toggleNeed(next, 'Balança', NEEDS), ['Controle de fiado']);
});
