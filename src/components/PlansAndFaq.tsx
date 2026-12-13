import type { ReactNode } from 'react';
import {
  ArrowRight,
  Check,
  ChevronDown,
  ClipboardList,
  Copy,
  MessageCircle,
  Phone,
  Sparkles,
} from 'lucide-react';
import type { SiteContent } from '../types/site';
import { buildWhatsappUrl } from '../utils/siteData';
import { useToast } from './ui/Toast';
import { MovixMark } from './MovixLogo';

interface PlansAndFaqProps {
  data: SiteContent;
  onChoosePlan?: (planName: string) => void;
  quoteSlot?: ReactNode;
}

const PLAN_FEATURES_BY_NAME: Record<string, readonly string[]> = {
  trimestral: [
    'Implantação remota, configuração e ativação inclusas',
    'Base de 3.600+ produtos e fotos pronta desde o 1º dia',
    'Atualizações incluídas durante os 3 meses',
    'Suporte direto no WhatsApp com a equipe Brantec',
  ],
  semestral: [
    'Implantação remota e treinamento da equipe inclusos',
    'Economia de R$ 100 em relação ao Trimestral',
    'Atualizações sem risco para vendas, estoque e licença',
    'Suporte direto no WhatsApp durante os 6 meses',
  ],
  anual: [
    'Implantação remota e treinamento completo inclusos',
    'Economia de R$ 300 no ano (R$ 75/mês equivalente)',
    'Atualizações incluídas o ano inteiro com backup diário',
    'Suporte prioritário no WhatsApp durante os 12 meses',
  ],
  vitalicia: [
    'Pagamento único para 1 computador, sem mensalidade',
    'Implantação remota completa e ativação assistida',
    'Roda 100% offline com backup automático diário',
    '12 meses de suporte no WhatsApp e atualizações inclusos',
  ],
};

function featuresForPlan(name: string): readonly string[] {
  const key = name
    .normalize('NFD')
    .replace(/[\u0300-\u036f]/g, '')
    .toLowerCase()
    .trim();
  return (
    PLAN_FEATURES_BY_NAME[key] ?? [
      'Implantação remota e ativação feitas por nossa equipe',
      'Funciona 100% offline no computador da loja',
      'Suporte direto no WhatsApp e backup automático diário',
    ]
  );
}

export function PlansAndFaq({ data, onChoosePlan, quoteSlot }: PlansAndFaqProps) {
  const showToast = useToast();
  const waMainUrl = buildWhatsappUrl(data.contact.whatsapp, data.contact.message);

  const handleCopyPhone = async () => {
    try {
      await navigator.clipboard.writeText(data.contact.phoneDisplay);
      showToast(`WhatsApp ${data.contact.phoneDisplay} copiado!`, 'copy-phone');
    } catch {
      showToast(`WhatsApp da ${data.site.company}: ${data.contact.phoneDisplay}`, 'copy-phone-fallback');
    }
  };

  return (
    <>
      {/* PLANOS */}
      <section id="planos" className="mx-section mx-section-stone" aria-labelledby="t-planos">
        <div className="mx-wrap">
          <div className="mx-sec-head mx-sec-head-center">
            <span className="mx-kicker">
              <span className="mx-kicker-dot" aria-hidden="true" />
              <span>{data.plans.eyebrow} · Implantação remota inclusa</span>
            </span>
            <h2 id="t-planos">{data.plans.title}</h2>
            <p>{data.plans.intro}</p>
          </div>

          <div className="mx-plans-grid">
            {data.plans.items.map((plan) => {
              const planWaUrl = buildWhatsappUrl(data.contact.whatsapp, plan.message);
              const bullets = featuresForPlan(plan.name);
              return (
                <article
                  key={plan.name}
                  className={plan.featured ? 'mx-plan-card is-featured' : 'mx-plan-card'}
                >
                  <div className="mx-plan-top">
                    <div className="mx-plan-head">
                      <h3>{plan.name}</h3>
                      {plan.tag && (
                        <span className={plan.featured ? 'mx-plan-tag' : 'mx-plan-tag is-subtle'}>
                          {plan.featured && <Sparkles size={12} aria-hidden="true" />}
                          <span>{plan.tag}</span>
                        </span>
                      )}
                    </div>

                    {plan.price && (
                      <div className="mx-plan-price">
                        <strong className="mx-num">{plan.price}</strong>
                        {plan.period && <span>{plan.period}</span>}
                      </div>
                    )}

                    <p className="mx-plan-note">{plan.note}</p>
                    <hr className="mx-divider" />

                    <ul className="mx-ticks">
                      {bullets.map((feat) => (
                        <li key={feat}>
                          <span className="mx-tick-dot" aria-hidden="true">
                            <Check size={11} strokeWidth={3} />
                          </span>
                          <span>{feat}</span>
                        </li>
                      ))}
                    </ul>
                  </div>

                  {onChoosePlan ? (
                    <a
                      href="#orcamento"
                      onClick={() => onChoosePlan(plan.name)}
                      className={
                        plan.featured
                          ? 'mx-btn mx-btn-sign mx-btn-lg mx-btn-full'
                          : 'mx-btn mx-btn-outline mx-btn-lg mx-btn-full'
                      }
                    >
                      <span>{plan.cta}</span>
                      <ArrowRight size={15} aria-hidden="true" />
                    </a>
                  ) : (
                    <a
                      href={planWaUrl}
                      target="_blank"
                      rel="noopener noreferrer"
                      className={
                        plan.featured
                          ? 'mx-btn mx-btn-sign mx-btn-lg mx-btn-full'
                          : 'mx-btn mx-btn-outline mx-btn-lg mx-btn-full'
                      }
                    >
                      <MessageCircle size={16} aria-hidden="true" />
                      <span>{plan.cta}</span>
                    </a>
                  )}
                </article>
              );
            })}
          </div>

          <p className="mx-plans-footnote">
            Implantação remota assistida inclusa em todos os planos. Instalação presencial na região (DDD 73) combinada à parte pelo WhatsApp.
          </p>
        </div>
      </section>

      {quoteSlot}

      {/* PERGUNTAS FREQUENTES */}
      <section id="perguntas" className="mx-section mx-section-stone" aria-labelledby="t-faq">
        <div className="mx-wrap">
          <div className="mx-sec-head">
            <span className="mx-kicker">
              <span className="mx-kicker-dot" aria-hidden="true" />
              <span>{data.faq.eyebrow}</span>
            </span>
            <h2 id="t-faq">{data.faq.title}</h2>
          </div>

          <div className="mx-faq-grid">
            {data.faq.items.map((item, idx) => (
              <details key={item.q} className="mx-faq-item" open={idx < 2 ? true : undefined}>
                <summary>
                  <span>{item.q}</span>
                  <ChevronDown size={18} className="mx-faq-chevron" aria-hidden="true" />
                </summary>
                <div className="mx-faq-body">{item.a}</div>
              </details>
            ))}
          </div>
        </div>
      </section>

      {/* CTA FINAL */}
      <section className="mx-section">
        <div className="mx-wrap">
          <div className="mx-closing">
            <div className="mx-closing-copy">
              <h2>{data.final.title}</h2>
              <p>{data.final.text}</p>
            </div>

            <div className="mx-closing-actions">
              <a
                href={waMainUrl}
                target="_blank"
                rel="noopener noreferrer"
                className="mx-btn mx-btn-sign mx-btn-lg"
              >
                <MessageCircle size={18} aria-hidden="true" />
                <span>{data.final.cta}</span>
              </a>
              {data.quote && (
                <a href="#orcamento" className="mx-btn mx-btn-outline-light">
                  <ClipboardList size={15} aria-hidden="true" />
                  <span>Pedir orçamento</span>
                </a>
              )}
              <button
                type="button"
                onClick={handleCopyPhone}
                className="mx-btn mx-btn-outline-light mx-btn-sm"
              >
                <Phone size={14} aria-hidden="true" />
                <span className="mx-num">{data.contact.phoneDisplay}</span>
                <Copy size={13} aria-hidden="true" />
              </button>
            </div>
          </div>
        </div>
      </section>

      {/* RODAPÉ */}
      <footer className="mx-footer">
        <div className="mx-wrap">
          <div className="mx-footer-grid">
            <div style={{ display: 'flex', flexDirection: 'column', gap: 12 }}>
              <a href="#inicio" className="mx-brand" aria-label="Movix — voltar ao topo">
                <MovixMark size={30} />
                <span className="mx-brand-text">
                  <span className="mx-brand-name">movix</span>
                  <span className="mx-brand-sub">by {data.site.company.toLowerCase()}</span>
                </span>
              </a>
              <p style={{ fontSize: '0.9rem', color: 'var(--ink-2)', maxWidth: '38ch' }}>
                {data.footer.left}
              </p>
              <a
                href={waMainUrl}
                target="_blank"
                rel="noopener noreferrer"
                style={{ fontSize: '0.88rem', fontWeight: 700, textDecoration: 'none' }}
                className="mx-num"
              >
                WhatsApp: {data.contact.phoneDisplay}
              </a>
            </div>

            <div>
              <h3>Navegação</h3>
              <ul className="mx-footer-links">
                {data.demo && (
                  <li>
                    <a href="#caixa-demo">Testar o sistema</a>
                  </li>
                )}
                <li>
                  <a href="#percurso">Telas do sistema</a>
                </li>
                <li>
                  <a href="#para-quem">Para quem é</a>
                </li>
                {data.lessons && (
                  <li>
                    <a href={`${data.lessons.slug}/`}>{data.lessons.nav} (videoaulas)</a>
                  </li>
                )}
                <li>
                  <a href="#planos">Como contratar</a>
                </li>
                <li>
                  <a href="#perguntas">Dúvidas frequentes</a>
                </li>
              </ul>
            </div>

            {data.segments && data.segments.items.length > 0 && (
              <div>
                <h3>O Movix para cada comércio</h3>
                <ul className="mx-footer-links mx-footer-links-2col">
                  {data.segments.items.map((s) => (
                    <li key={s.slug}>
                      <a href={`${s.slug}/`}>{s.nav}</a>
                    </li>
                  ))}
                </ul>
              </div>
            )}
          </div>

          <div className="mx-footer-bottom">
            <span>{data.footer.right}</span>
            <span>Desenvolvido pela {data.site.company}</span>
          </div>
        </div>
      </footer>
    </>
  );
}
