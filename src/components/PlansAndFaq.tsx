import type { ReactNode } from 'react';
import {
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

const PLAN_FEATURES: readonly (readonly string[])[] = [
  [
    'Instalação, configuração e ativação pela nossa equipe',
    'Base de 3.600+ produtos e fotos pronta desde o 1º dia',
    'Atualizações novas incluídas durante toda a assinatura',
    'Suporte direto no WhatsApp e sem multa de cancelamento',
  ],
  [
    'Economia no valor anual com tudo do plano Mensal',
    'Instalação remota e treinamento da equipe no caixa',
    'Atualizações do Movix sem risco para vendas e licença',
    'Suporte prioritário no WhatsApp durante os 12 meses',
  ],
  [
    'Pagamento único: use sem mensalidade fixa obrigatória',
    'Roda 100% offline no computador da sua loja',
    'Backup automático diário com restauração segura',
    'Instalação completa e ativação assistida pela Brantec',
  ],
];

const FALLBACK_FEATURES = [
  'Instalação e ativação feitas por nossa equipe',
  'Funciona sem internet no computador da loja',
  'Suporte direto no WhatsApp e backup automático diário',
];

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
      <section id="planos" className="mx-section mx-section-surface" aria-labelledby="t-planos">
        <div className="mx-wrap">
          <div className="mx-sec-head">
            <span className="mx-eyebrow">
              <span className="mx-eyebrow-tag">{data.plans.eyebrow}</span>
              <span>Instalação e ativação incluídas</span>
            </span>
            <h2 id="t-planos">{data.plans.title}</h2>
            <p>{data.plans.intro}</p>
          </div>

          <div className="mx-plans-grid">
            {data.plans.items.map((plan, idx) => {
              const planWaUrl = buildWhatsappUrl(data.contact.whatsapp, plan.message);
              const bullets = PLAN_FEATURES[idx] ?? FALLBACK_FEATURES;
              return (
                <article
                  key={plan.name}
                  className={plan.featured ? 'mx-plan-card is-featured' : 'mx-plan-card'}
                >
                  <div className="mx-plan-top">
                    <div className="mx-plan-head">
                      <h3>{plan.name}</h3>
                      {plan.tag && (
                        <span className="mx-badge mx-badge-sign">
                          <Sparkles size={12} aria-hidden="true" />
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
                            <Check size={12} strokeWidth={3} />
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
                      <ClipboardList size={17} aria-hidden="true" />
                      <span>{plan.cta}</span>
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
                      <MessageCircle size={17} aria-hidden="true" />
                      <span>{plan.cta}</span>
                    </a>
                  )}
                </article>
              );
            })}
          </div>
        </div>
      </section>

      {quoteSlot}

      {/* PERGUNTAS FREQUENTES (2 COLUNAS) */}
      <section id="perguntas" className="mx-section mx-section-surface" aria-labelledby="t-faq">
        <div className="mx-wrap">
          <div className="mx-sec-head">
            <span className="mx-eyebrow">
              <span className="mx-eyebrow-tag">{data.faq.eyebrow}</span>
              <span>Respostas diretas</span>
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
          <div className="mx-final-plate">
            <div className="mx-final-copy">
              <h2>{data.final.title}</h2>
              <p>{data.final.text}</p>
            </div>

            <div className="mx-final-actions">
              <a
                href={waMainUrl}
                target="_blank"
                rel="noopener noreferrer"
                className="mx-btn mx-btn-sign mx-btn-lg"
              >
                <MessageCircle size={19} aria-hidden="true" />
                <span>{data.final.cta}</span>
              </a>
              {data.quote && (
                <a href="#orcamento" className="mx-btn mx-btn-outline-light">
                  <ClipboardList size={16} aria-hidden="true" />
                  <span>Pedir orçamento</span>
                </a>
              )}
              <button
                type="button"
                onClick={handleCopyPhone}
                className="mx-btn mx-btn-outline-light mx-btn-sm"
              >
                <Phone size={15} aria-hidden="true" />
                <span className="mx-num">{data.contact.phoneDisplay}</span>
                <Copy size={14} aria-hidden="true" />
              </button>
            </div>
          </div>
        </div>
      </section>

      {/* RODAPÉ 3 COLUNAS */}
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
                style={{ fontSize: '0.88rem', fontWeight: 800, textDecoration: 'none' }}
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
                    <a href="#caixa-demo">Testar o caixa</a>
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
                <h3>{data.segments.title || 'O Movix para cada comércio'}</h3>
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
            <span>Versão atual: Movix 2.18</span>
          </div>
        </div>
      </footer>
    </>
  );
}
