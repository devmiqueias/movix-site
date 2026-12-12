import { useEffect, useMemo, useRef, useState } from 'react';
import { Check, Copy, Lock, Send } from 'lucide-react';
import type { SiteContact, SiteQuote } from '../types/site';
import { buildWhatsappUrl, getWebpSrcSet } from '../utils/siteData';
import { useToast } from './ui/Toast';
import {
  EMPTY_QUOTE,
  buildPlanOptions,
  QUOTE_LIMITS,
  REGISTER_OPTIONS,
  buildQuoteMessage,
  toggleNeed,
  validateQuote,
  type QuoteErrors,
  type QuoteForm,
} from '../utils/quote';

interface QuoteRequestProps {
  quote: SiteQuote;
  contact: SiteContact;
  planNames: readonly string[];
  planRequest?: { plan: string; nonce: number };
}

export function QuoteRequest({ quote, contact, planNames, planRequest }: QuoteRequestProps) {
  const showToast = useToast();
  const [form, setForm] = useState<QuoteForm>(EMPTY_QUOTE);
  const [errors, setErrors] = useState<QuoteErrors>({});
  const formRef = useRef<HTMLFormElement>(null);

  const businessTypes = useMemo(
    () => [...new Set(quote.businessTypes.filter((t) => t.trim()))],
    [quote.businessTypes],
  );
  const needs = useMemo(() => [...new Set(quote.needs.filter((n) => n.trim()))], [quote.needs]);
  const planOptions = useMemo(() => buildPlanOptions(planNames), [planNames]);

  useEffect(() => {
    if (!planRequest) return;
    if (planOptions.includes(planRequest.plan)) {
      setForm((prev) => ({ ...prev, plan: planRequest.plan }));
    }
  }, [planRequest, planOptions]);

  const message = useMemo(
    () => buildQuoteMessage(form, quote.messageIntro, planOptions),
    [form, quote.messageIntro, planOptions],
  );

  const update = <K extends keyof QuoteForm>(key: K, value: QuoteForm[K]) => {
    setForm((prev) => ({ ...prev, [key]: value }));
    if (key in errors) setErrors((prev) => ({ ...prev, [key]: undefined }));
  };

  const handleSubmit = (e: React.FormEvent) => {
    e.preventDefault();
    const found = validateQuote(form, businessTypes);
    setErrors(found);
    if (Object.keys(found).length) {
      const first = found.name ? '#quote-name' : '#quote-business-type';
      formRef.current?.querySelector<HTMLElement>(first)?.focus();
      showToast(Object.values(found).join(' '), 'quote-invalid');
      return;
    }
    window.open(buildWhatsappUrl(contact.whatsapp, message), '_blank', 'noopener,noreferrer');
    showToast(
      `Se o WhatsApp não abriu, use "Copiar mensagem" e mande para ${contact.phoneDisplay}.`,
      'quote-sent',
    );
  };

  const handleCopy = async () => {
    try {
      await navigator.clipboard.writeText(message);
      showToast(`Mensagem copiada. Cole no WhatsApp ${contact.phoneDisplay}.`, 'quote-copy');
    } catch {
      showToast(`Não deu para copiar. Chame no WhatsApp ${contact.phoneDisplay}.`, 'quote-copy-fail');
    }
  };

  return (
    <section id="orcamento" className="mx-section" aria-labelledby="t-orcamento">
      <div className="mx-wrap">
        <div className="mx-quote-grid">
          <div className="mx-quote-aside">
            <div className="mx-sec-head" style={{ marginBottom: 0 }}>
              <span className="mx-eyebrow">
                <span className="mx-eyebrow-tag">{quote.eyebrow}</span>
                <span>Resposta rápida no WhatsApp</span>
              </span>
              <h2 id="t-orcamento">{quote.title}</h2>
              <p>{quote.intro}</p>
            </div>

            {quote.image && (
              <figure className="mx-quote-photo">
                <img
                  src={quote.image}
                  srcSet={getWebpSrcSet(quote.image)}
                  sizes="(max-width: 900px) 94vw, 520px"
                  width={1264}
                  height={848}
                  loading="lazy"
                  alt={quote.imageAlt}
                />
              </figure>
            )}

            <ol className="mx-steps">
              {quote.steps.map((step, idx) => (
                <li key={step.title}>
                  <span className="mx-step-num mx-num" aria-hidden="true">
                    {idx + 1}
                  </span>
                  <div>
                    <strong>{step.title}</strong>
                    <span>{step.text}</span>
                  </div>
                </li>
              ))}
            </ol>
          </div>

          <div className="mx-quote-card">
            <form ref={formRef} onSubmit={handleSubmit} noValidate className="mx-form">
              <div className="mx-form-row">
                <div className="mx-field">
                  <label htmlFor="quote-name">
                    Seu nome <span className="mx-field-req" aria-hidden="true">*</span>
                  </label>
                  <input
                    id="quote-name"
                    type="text"
                    className="mx-input"
                    value={form.name}
                    onChange={(e) => update('name', e.target.value.slice(0, QUOTE_LIMITS.name))}
                    required
                    autoComplete="name"
                    autoCapitalize="words"
                    placeholder="Como podemos chamar você"
                    aria-invalid={errors.name ? 'true' : undefined}
                    aria-describedby={errors.name ? 'quote-name-err' : undefined}
                  />
                  {errors.name && (
                    <span id="quote-name-err" className="mx-field-err" role="alert">
                      {errors.name}
                    </span>
                  )}
                </div>

                <div className="mx-field">
                  <label htmlFor="quote-store">
                    Nome da loja <span className="mx-field-opt">(opcional)</span>
                  </label>
                  <input
                    id="quote-store"
                    type="text"
                    className="mx-input"
                    value={form.store}
                    onChange={(e) => update('store', e.target.value.slice(0, QUOTE_LIMITS.store))}
                    autoComplete="organization"
                    placeholder="Ex.: Mercadinho Central"
                  />
                </div>
              </div>

              <div className="mx-form-row">
                <div className="mx-field">
                  <label htmlFor="quote-business-type">
                    Tipo de comércio <span className="mx-field-req" aria-hidden="true">*</span>
                  </label>
                  <select
                    id="quote-business-type"
                    className="mx-select"
                    value={form.businessType}
                    onChange={(e) => update('businessType', e.target.value)}
                    required
                    aria-invalid={errors.businessType ? 'true' : undefined}
                    aria-describedby={errors.businessType ? 'quote-type-err' : undefined}
                  >
                    <option value="">Escolha uma opção</option>
                    {businessTypes.map((type) => (
                      <option key={type} value={type}>
                        {type}
                      </option>
                    ))}
                  </select>
                  {errors.businessType && (
                    <span id="quote-type-err" className="mx-field-err" role="alert">
                      {errors.businessType}
                    </span>
                  )}
                </div>

                <div className="mx-field">
                  <label htmlFor="quote-city">
                    Cidade <span className="mx-field-opt">(opcional)</span>
                  </label>
                  <input
                    id="quote-city"
                    type="text"
                    className="mx-input"
                    value={form.city}
                    onChange={(e) => update('city', e.target.value.slice(0, QUOTE_LIMITS.city))}
                    autoComplete="address-level2"
                    placeholder="Ex.: Itabuna (BA)"
                  />
                </div>
              </div>

              <div className="mx-field">
                <span className="mx-field-label" id="quote-registers-label">
                  Computadores de caixa na loja
                </span>
                <div className="mx-seg" role="group" aria-labelledby="quote-registers-label">
                  {REGISTER_OPTIONS.map((opt) => (
                    <button
                      key={opt}
                      type="button"
                      aria-pressed={form.registers === opt}
                      onClick={() => update('registers', opt)}
                    >
                      {opt}
                    </button>
                  ))}
                </div>
              </div>

              <div className="mx-field">
                <span className="mx-field-label" id="quote-plan-label">
                  Formato de contratação
                </span>
                <div className="mx-chips" role="group" aria-labelledby="quote-plan-label">
                  {planOptions.map((plan) => (
                    <button
                      key={plan}
                      type="button"
                      className="mx-chip"
                      aria-pressed={form.plan === plan}
                      onClick={() => update('plan', plan)}
                    >
                      {form.plan === plan && <Check size={14} strokeWidth={3} aria-hidden="true" />}
                      <span>{plan}</span>
                    </button>
                  ))}
                </div>
              </div>

              <div className="mx-field">
                <span className="mx-field-label" id="quote-needs-label">
                  O que não pode faltar <span className="mx-field-opt">(opcional)</span>
                </span>
                <div className="mx-chips" role="group" aria-labelledby="quote-needs-label">
                  {needs.map((need) => {
                    const selected = form.needs.includes(need);
                    return (
                      <button
                        key={need}
                        type="button"
                        className="mx-chip"
                        aria-pressed={selected}
                        onClick={() => update('needs', toggleNeed(form.needs, need, needs))}
                      >
                        {selected && <Check size={14} strokeWidth={3} aria-hidden="true" />}
                        <span>{need}</span>
                      </button>
                    );
                  })}
                </div>
              </div>

              <div className="mx-field">
                <label htmlFor="quote-notes">
                  Algo mais que devemos saber? <span className="mx-field-opt">(opcional)</span>
                </label>
                <textarea
                  id="quote-notes"
                  className="mx-textarea"
                  rows={3}
                  maxLength={QUOTE_LIMITS.notes}
                  value={form.notes}
                  onChange={(e) => update('notes', e.target.value.slice(0, QUOTE_LIMITS.notes))}
                  placeholder="Ex.: modelo da balança, se já tem impressora, melhor horário para a demonstração"
                />
              </div>

              <details className="mx-quote-preview">
                <summary>Ver a mensagem que será enviada</summary>
                <pre>{message}</pre>
              </details>

              <div className="mx-form-actions">
                <button
                  type="button"
                  className="mx-btn mx-btn-outline mx-btn-lg"
                  onClick={handleCopy}
                >
                  <Copy size={16} aria-hidden="true" />
                  <span>Copiar mensagem</span>
                </button>
                <button type="submit" className="mx-btn mx-btn-sign mx-btn-lg">
                  <Send size={16} aria-hidden="true" />
                  <span>{quote.submit}</span>
                </button>
              </div>

              <p className="mx-privacy">
                <Lock size={14} aria-hidden="true" style={{ flexShrink: 0, marginTop: 2 }} />
                <span>{quote.privacy}</span>
              </p>
            </form>
          </div>
        </div>
      </div>
    </section>
  );
}
