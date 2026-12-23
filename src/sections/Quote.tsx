// Pedido de orçamento: o formulário escreve a mensagem no celular ao lado, e o botão abre o WhatsApp com ela pronta.
import { useEffect, useMemo, useRef, useState, type FormEvent } from 'react';
import { Copy, Send } from 'lucide-react';
import type { SiteContact, SiteQuote } from '../types/site';
import { useToast } from '../components/ui/Toast';
import { useSeen } from '../ui/hooks.ts';
import { Phone } from '../ui/Phone.tsx';
import { buildWhatsappUrl, getWebpSrcSet } from '../utils/siteData';
import { buildPlanOptions, buildQuoteMessage, EMPTY_QUOTE, QUOTE_LIMITS, REGISTER_OPTIONS, toggleNeed, validateQuote, type QuoteErrors, type QuoteForm } from '../utils/quote';

interface QuoteProps {
  quote: SiteQuote;
  contact: SiteContact;
  company: string;
  planNames: readonly string[];
  /** Plano escolhido na gôndola; `nonce` muda a cada escolha. */
  planRequest?: { plan: string; nonce: number };
}

export function Quote({ quote, contact, company, planNames, planRequest }: QuoteProps) {
  const toast = useToast();
  const ref = useSeen<HTMLElement>();
  const formRef = useRef<HTMLFormElement>(null);
  const [form, setForm] = useState<QuoteForm>(EMPTY_QUOTE);
  const [errors, setErrors] = useState<QuoteErrors>({});
  const types = useMemo(() => [...new Set(quote.businessTypes.filter((t) => t.trim()))], [quote]);
  const needs = useMemo(() => [...new Set(quote.needs.filter((n) => n.trim()))], [quote]);
  const plans = useMemo(() => buildPlanOptions(planNames), [planNames]);
  const message = useMemo(() => buildQuoteMessage(form, quote.messageIntro, plans), [form, quote, plans]);

  useEffect(() => {
    if (planRequest && plans.includes(planRequest.plan)) setForm((f) => ({ ...f, plan: planRequest.plan }));
  }, [planRequest, plans]);

  const update = <K extends keyof QuoteForm>(key: K, value: QuoteForm[K]) => {
    setForm((f) => ({ ...f, [key]: value }));
    if (key in errors) setErrors((e) => ({ ...e, [key]: undefined }));
  };

  const submit = (ev: FormEvent) => {
    ev.preventDefault();
    const found = validateQuote(form, types);
    setErrors(found);
    if (Object.keys(found).length) {
      formRef.current?.querySelector<HTMLElement>(found.name ? '#quote-name' : '#quote-business-type')?.focus();
      return;
    }
    window.open(buildWhatsappUrl(contact.whatsapp, message), '_blank', 'noopener,noreferrer');
    toast(`Se o WhatsApp não abriu, use "Copiar mensagem" e mande para ${contact.phoneDisplay}.`, 'quote-sent');
  };

  const copy = async () => {
    try {
      await navigator.clipboard.writeText(message);
      toast(`Mensagem copiada. Cole no WhatsApp ${contact.phoneDisplay}.`, 'quote-copy');
    } catch {
      toast(`Não deu para copiar. Chame no WhatsApp ${contact.phoneDisplay}.`, 'quote-copy-fail');
    }
  };

  const text = (key: 'name' | 'store' | 'city', id: string, label: string, max: number, auto: string, required = false) => (
    <div className="campo">
      <label htmlFor={id}>{label}{!required && <small>opcional</small>}</label>
      <input
        id={id} type="text" value={form[key]} required={required} autoComplete={auto} onChange={(e) => update(key, e.target.value.slice(0, max))}
        aria-invalid={key === 'name' && errors.name ? 'true' : undefined} aria-describedby={key === 'name' && errors.name ? 'quote-name-err' : undefined}
      />
      {key === 'name' && errors.name && <p id="quote-name-err" className="campo-erro" role="alert">{errors.name}</p>}
    </div>
  );

  return (
    <section className="orcamento" id="orcamento" data-area="Orçamento" aria-labelledby="t-orcamento" ref={ref}>
      <div className="miolo">
        <div className="orcamento-topo"><h2 id="t-orcamento">{quote.title}</h2><p>{quote.intro}</p></div>
        <form ref={formRef} onSubmit={submit} noValidate>
          <div className="campos">
            {text('name', 'quote-name', 'Seu nome', QUOTE_LIMITS.name, 'name', true)}
            {text('store', 'quote-store', 'Nome da loja', QUOTE_LIMITS.store, 'organization')}
            <div className="campo">
              <label htmlFor="quote-business-type">Tipo de comércio</label>
              <select id="quote-business-type" value={form.businessType} required onChange={(e) => update('businessType', e.target.value)} aria-invalid={errors.businessType ? 'true' : undefined} aria-describedby={errors.businessType ? 'quote-type-err' : undefined}>
                <option value="">Escolha uma opção</option>
                {types.map((t) => <option key={t}>{t}</option>)}
              </select>
              {errors.businessType && <p id="quote-type-err" className="campo-erro" role="alert">{errors.businessType}</p>}
            </div>
            {text('city', 'quote-city', 'Cidade', QUOTE_LIMITS.city, 'address-level2')}
          </div>
          <fieldset>
            <legend>Computadores de caixa na loja</legend>
            {REGISTER_OPTIONS.map((o) => <button key={o} type="button" aria-pressed={form.registers === o} onClick={() => update('registers', o)}>{o}</button>)}
          </fieldset>
          <fieldset>
            <legend>Formato de contratação</legend>
            {plans.map((o) => <button key={o} type="button" aria-pressed={form.plan === o} onClick={() => update('plan', o)}>{o}</button>)}
          </fieldset>
          <fieldset>
            <legend>O que não pode faltar<small>opcional</small></legend>
            {needs.map((o) => <button key={o} type="button" aria-pressed={form.needs.includes(o)} onClick={() => update('needs', toggleNeed(form.needs, o, needs))}>{o}</button>)}
          </fieldset>
          <div className="campo">
            <label htmlFor="quote-notes">Algo mais que devemos saber?<small>opcional</small></label>
            <textarea id="quote-notes" rows={3} maxLength={QUOTE_LIMITS.notes} value={form.notes} onChange={(e) => update('notes', e.target.value.slice(0, QUOTE_LIMITS.notes))} placeholder="Ex.: modelo da balança, impressora que já usa, melhor horário" />
          </div>
          <div className="orcamento-acoes">
            <button type="submit" className="botao botao-preto"><Send size={19} aria-hidden="true" />{quote.submit}</button>
            <button type="button" className="botao botao-linha" onClick={copy}><Copy size={18} aria-hidden="true" />Copiar mensagem</button>
          </div>
          <p className="orcamento-aviso">{quote.privacy}</p>
        </form>
        <div className="orcamento-fone" aria-hidden="true"><Phone name={company} initials={company.slice(0, 1)} time="agora" message={message} /></div>
      </div>
      <div className="miolo orcamento-passos">
        {quote.image && <img src={quote.image} srcSet={getWebpSrcSet(quote.image)} sizes="(max-width: 900px) 94vw, 560px" width={1264} height={848} loading="lazy" decoding="async" alt={quote.imageAlt} />}
        <ol>{quote.steps.map((s) => <li key={s.title}><h3>{s.title}</h3><p>{s.text}</p></li>)}</ol>
      </div>
    </section>
  );
}
