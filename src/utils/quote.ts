// Pedido de orçamento: valida o formulário e monta a mensagem que vai para o WhatsApp.
// O site é estático (GitHub Pages): nada é enviado a servidor; o texto só sai quando a
// pessoa aperta "enviar" no próprio WhatsApp.

export const QUOTE_LIMITS = {
  name: 60,
  store: 80,
  city: 60,
  notes: 400,
} as const;

export const REGISTER_OPTIONS = ['1', '2', '3 ou mais'] as const;
export const PLAN_OPTIONS = ['Ainda não sei', 'Trimestral', 'Semestral', 'Anual', 'Vitalícia'] as const;
export const DEFAULT_PLAN = PLAN_OPTIONS[0];

/** Opções de plano do formulário a partir dos planos do site (editáveis no painel), sem vazios nem repetidos. */
export function buildPlanOptions(planNames: readonly string[]): string[] {
  const names = planNames.map((n) => cleanLine(n, 40)).filter(Boolean);
  return [DEFAULT_PLAN, ...new Set(names.filter((n) => n !== DEFAULT_PLAN))];
}

export interface QuoteForm {
  name: string;
  store: string;
  city: string;
  businessType: string;
  registers: string;
  plan: string;
  needs: readonly string[];
  notes: string;
}

export type QuoteErrors = Partial<Record<'name' | 'businessType', string>>;

export const EMPTY_QUOTE: QuoteForm = {
  name: '',
  store: '',
  city: '',
  businessType: '',
  registers: REGISTER_OPTIONS[0],
  plan: DEFAULT_PLAN,
  needs: [],
  notes: '',
};

/** Tira espaços repetidos e quebras de linha de um campo de uma linha só. */
export function cleanLine(value: string, max: number): string {
  return String(value ?? '')
    .replace(/\s+/g, ' ')
    .trim()
    .slice(0, max);
}

/** Texto livre: mantém quebras de linha simples, sem linhas vazias em sequência. */
export function cleanNotes(value: string, max: number = QUOTE_LIMITS.notes): string {
  return String(value ?? '')
    .replace(/\r\n?/g, '\n')
    .split('\n')
    .map((line) => line.replace(/[ \t]+/g, ' ').trim())
    .join('\n')
    .replace(/\n{3,}/g, '\n\n')
    .trim()
    .slice(0, max);
}

export function validateQuote(form: QuoteForm, businessTypes: readonly string[]): QuoteErrors {
  const errors: QuoteErrors = {};
  if (cleanLine(form.name, QUOTE_LIMITS.name).length < 2) {
    errors.name = 'Diga como podemos chamar você.';
  }
  const type = form.businessType.trim();
  if (!type || !businessTypes.includes(type)) {
    errors.businessType = 'Escolha o tipo do seu comércio.';
  }
  return errors;
}

const isOneOf = <T extends string>(options: readonly T[], value: string): value is T =>
  (options as readonly string[]).includes(value);

/** Monta a mensagem do WhatsApp só com o que a pessoa preencheu (campos vazios ficam de fora). */
export function buildQuoteMessage(
  form: QuoteForm,
  intro: string,
  planOptions: readonly string[] = PLAN_OPTIONS,
): string {
  const name = cleanLine(form.name, QUOTE_LIMITS.name);
  const store = cleanLine(form.store, QUOTE_LIMITS.store);
  const city = cleanLine(form.city, QUOTE_LIMITS.city);
  const notes = cleanNotes(form.notes);
  const plan = planOptions.includes(form.plan) ? form.plan : DEFAULT_PLAN;
  const registers = isOneOf(REGISTER_OPTIONS, form.registers) ? form.registers : REGISTER_OPTIONS[0];

  const lines = [cleanLine(intro, 200), ''];
  if (name) lines.push(`Nome: ${name}`);
  if (store) lines.push(`Loja: ${store}`);
  if (form.businessType) lines.push(`Comércio: ${form.businessType}`);
  if (city) lines.push(`Cidade: ${city}`);
  lines.push(`Computadores de caixa: ${registers}`);
  lines.push(`Formato: ${plan}`);
  if (form.needs.length) lines.push(`Preciso de: ${form.needs.join(', ')}`);
  if (notes) lines.push('', `Observação: ${notes}`);
  return lines.join('\n');
}

/** Liga/desliga um item da lista sem mudar a original, mantendo a ordem das opções. */
export function toggleNeed(current: readonly string[], need: string, options: readonly string[]): string[] {
  const set = new Set(current);
  if (set.has(need)) set.delete(need);
  else set.add(need);
  return options.filter((o) => set.has(o));
}
