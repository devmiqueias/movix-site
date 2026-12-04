import { useEffect, useMemo, useRef, useState } from 'react';
import { Card } from '@astryxdesign/core/Card';
import { VStack } from '@astryxdesign/core/VStack';
import { HStack } from '@astryxdesign/core/HStack';
import { Heading } from '@astryxdesign/core/Heading';
import { Text } from '@astryxdesign/core/Text';
import { Button } from '@astryxdesign/core/Button';
import { TextInput } from '@astryxdesign/core/TextInput';
import { TextArea } from '@astryxdesign/core/TextArea';
import { Selector } from '@astryxdesign/core/Selector';
import { SegmentedControl, SegmentedControlItem } from '@astryxdesign/core/SegmentedControl';
import { RadioList, RadioListItem } from '@astryxdesign/core/RadioList';
import { CheckboxList, CheckboxListItem } from '@astryxdesign/core/CheckboxList';
import { useToast } from '@astryxdesign/core/Toast';
import { Copy, Lock, Send } from 'lucide-react';
import type { SiteContact, SiteQuote } from '../types/site';
import { buildWhatsappUrl, getWebpSrcSet } from '../utils/siteData';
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
  /** Nomes dos planos de "Como contratar" (editáveis no painel). */
  planNames: readonly string[];
  /** Plano escolhido num cartão de "Como contratar"; `nonce` muda a cada clique. */
  planRequest?: { plan: string; nonce: number };
}

export function QuoteRequest({ quote, contact, planNames, planRequest }: QuoteRequestProps) {
  const showToast = useToast();
  const [form, setForm] = useState<QuoteForm>(EMPTY_QUOTE);
  const [errors, setErrors] = useState<QuoteErrors>({});
  const formRef = useRef<HTMLFormElement>(null);
  // Itens em branco criados no painel não viram opção (nem passam na validação)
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
      // Leva o foco ao primeiro campo com erro (teclado e leitor de tela)
      const first = found.name ? 'input[autocomplete="name"]' : '[role="combobox"]';
      formRef.current?.querySelector<HTMLElement>(first)?.focus();
      showToast({ uniqueID: 'quote-invalid', body: Object.values(found).join(' ') });
      return;
    }
    window.open(buildWhatsappUrl(contact.whatsapp, message), '_blank', 'noopener,noreferrer');
    // Com noopener não dá para saber se o navegador bloqueou a janela: sempre deixa a saída
    showToast({
      uniqueID: 'quote-sent',
      body: `Se o WhatsApp não abriu, use "Copiar mensagem" e mande para ${contact.phoneDisplay}.`,
    });
  };

  const handleCopy = async () => {
    try {
      await navigator.clipboard.writeText(message);
      showToast({ uniqueID: 'quote-copy', body: `Mensagem copiada. Cole no WhatsApp ${contact.phoneDisplay}.` });
    } catch {
      showToast({ uniqueID: 'quote-copy-fail', body: `Não deu para copiar. Chame no WhatsApp ${contact.phoneDisplay}.` });
    }
  };

  return (
    <section id="orcamento" className="movix-section" aria-labelledby="t-orcamento">
      <div className="movix-wrap">
        <div className="movix-quote-grid">
          {/* Esquerda: quem atende e como funciona */}
          <VStack gap={4} className="movix-quote-aside">
            <VStack gap={2}>
              <Heading level={2} id="t-orcamento" textWrap="balance">
                {quote.title}
              </Heading>
              <Text type="body" color="secondary">
                {quote.intro}
              </Text>
            </VStack>

            {quote.image && (
            <figure className="movix-photo movix-photo-wide">
              <img
                src={quote.image}
                srcSet={getWebpSrcSet(quote.image)}
                sizes="(max-width: 980px) 92vw, 520px"
                width={1264}
                height={848}
                loading="lazy"
                alt={quote.imageAlt}
              />
            </figure>
            )}

            <ol className="movix-quote-steps">
              {quote.steps.map((step, idx) => (
                <li key={step.title}>
                  <span className="movix-quote-step-num" aria-hidden="true">
                    {idx + 1}
                  </span>
                  <VStack gap={0.5}>
                    <Text type="body" weight="bold">
                      {step.title}
                    </Text>
                    <Text type="supporting" color="secondary">
                      {step.text}
                    </Text>
                  </VStack>
                </li>
              ))}
            </ol>
          </VStack>

          {/* Direita: formulário */}
          <Card padding={5} elevation="low" className="movix-quote-card">
            <form ref={formRef} onSubmit={handleSubmit} noValidate className="movix-quote-form">
              <VStack gap={4}>
                <div className="movix-quote-row">
                  <TextInput
                    label="Seu nome"
                    value={form.name}
                    onChange={(v) => update('name', v.slice(0, QUOTE_LIMITS.name))}
                    isRequired
                    autoComplete="name"
                    autoCapitalize="words"
                    placeholder="Como podemos chamar você"
                    status={errors.name ? { type: 'error', message: errors.name } : undefined}
                    width="100%"
                  />
                  <TextInput
                    label="Nome da loja"
                    value={form.store}
                    onChange={(v) => update('store', v.slice(0, QUOTE_LIMITS.store))}
                    isOptional
                    autoComplete="organization"
                    width="100%"
                  />
                </div>

                <div className="movix-quote-row">
                  <Selector
                    label="Tipo de comércio"
                    options={businessTypes}
                    value={form.businessType || undefined}
                    onChange={(v) => update('businessType', v ?? '')}
                    placeholder="Escolha uma opção"
                    isRequired
                    presentation="adaptive"
                    status={errors.businessType ? { type: 'error', message: errors.businessType } : undefined}
                    width="100%"
                  />
                  <TextInput
                    label="Cidade"
                    value={form.city}
                    onChange={(v) => update('city', v.slice(0, QUOTE_LIMITS.city))}
                    isOptional
                    autoComplete="address-level2"
                    placeholder="Ex.: Itabuna (BA)"
                    width="100%"
                  />
                </div>

                <VStack gap={1.5}>
                  <Text type="label" weight="semibold">
                    Computadores de caixa na loja
                  </Text>
                  <SegmentedControl
                    label="Computadores de caixa na loja"
                    value={form.registers}
                    onChange={(v) => update('registers', v)}
                  >
                    {REGISTER_OPTIONS.map((o) => (
                      <SegmentedControlItem key={o} value={o} label={o} />
                    ))}
                  </SegmentedControl>
                </VStack>

                <RadioList
                  containerClassName="movix-quote-plans"
                  label="Formato de contratação"
                  value={form.plan}
                  onChange={(v) => update('plan', v)}
                  orientation="horizontal"
                  htmlName="plano"
                >
                  {planOptions.map((p) => (
                    <RadioListItem key={p} value={p} label={p} />
                  ))}
                </RadioList>

                <CheckboxList
                  label="O que não pode faltar"
                  description="Marque o que a sua loja usa ou precisa."
                  value={[...form.needs]}
                  onChange={(values) => update('needs', toggleFromList(form.needs, values, needs))}
                  isOptional
                  density="compact"
                  containerClassName="movix-quote-needs"
                >
                  {needs.map((n) => (
                    <CheckboxListItem key={n} value={n} label={n} />
                  ))}
                </CheckboxList>

                <TextArea
                  label="Algo mais que devemos saber?"
                  value={form.notes}
                  onChange={(v) => update('notes', v.slice(0, QUOTE_LIMITS.notes))}
                  isOptional
                  rows={3}
                  maxLength={QUOTE_LIMITS.notes}
                  htmlMaxLength={QUOTE_LIMITS.notes}
                  placeholder="Ex.: modelo da balança, se já tem impressora, melhor horário para a demonstração"
                  width="100%"
                />

                <details className="movix-quote-preview">
                  <summary>Ver a mensagem que será enviada</summary>
                  <pre>{message}</pre>
                </details>

                <HStack gap={3} justify="end" align="center" wrap="wrap">
                  <Button
                    label="Copiar mensagem"
                    type="button"
                    variant="secondary"
                    size="lg"
                    icon={<Copy size={16} />}
                    onClick={handleCopy}
                  />
                  <Button label={quote.submit} variant="primary" size="lg" type="submit" icon={<Send size={16} />} />
                </HStack>

                <HStack gap={1.5} align="start">
                  <Lock size={14} aria-hidden="true" className="movix-quote-lock" />
                  <Text type="supporting" color="secondary">
                    {quote.privacy}
                  </Text>
                </HStack>
              </VStack>
            </form>
          </Card>
        </div>
      </div>
    </section>
  );
}

/** O CheckboxList devolve a lista nova inteira; normaliza a ordem pelas opções do conteúdo. */
function toggleFromList(current: readonly string[], next: string[], options: readonly string[]): string[] {
  const added = next.find((n) => !current.includes(n));
  const removed = current.find((c) => !next.includes(c));
  const changed = added ?? removed;
  return changed ? toggleNeed(current, changed, options) : [...current];
}
