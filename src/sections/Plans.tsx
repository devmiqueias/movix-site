// Planos como etiquetas de preço presas no trilho da gôndola.
import type { SiteContent } from '../types/site';
import { useSeen } from '../ui/hooks.ts';
import { buildWhatsappUrl } from '../utils/siteData';

/** Barras decorativas, sempre iguais para o mesmo nome. */
function bars(name: string): string {
  let seed = [...name].reduce((n, c) => (n * 31 + c.charCodeAt(0)) % 9973, 7);
  let x = 0;
  let path = '';
  while (x < 96) {
    seed = (seed * 137 + 71) % 9973;
    const width = 1 + (seed % 3);
    path += `M${x} 0h${width}v20h-${width}z`;
    x += width + 1 + (seed % 2);
  }
  return path;
}

export function Plans({ data, onChoose }: { data: SiteContent; onChoose?: (plan: string) => void }) {
  const { plans, contact } = data;
  const ref = useSeen<HTMLElement>();
  return (
    <section className="planos" id="planos" data-area="Planos" aria-labelledby="t-planos" ref={ref}>
      <div className="miolo planos-topo"><h2 id="t-planos">{plans.title}</h2><p>{plans.intro}</p></div>
      <div className="gondola">
        <ul className="miolo">
          {plans.items.map((plan) => (
            <li key={plan.name} data-destaque={plan.featured || undefined}>
              <div className="preco-topo"><h3>{plan.name}</h3>{plan.tag && <span>{plan.tag}</span>}</div>
              {plan.price && <p className="preco"><strong>{plan.price.startsWith('R$') ? <><small>R$</small> {plan.price.slice(2).trim()}</> : plan.price}</strong><span>{plan.period}</span></p>}
              <p className="preco-nota">{plan.note}</p>
              <div className="preco-pe">
                <a className="botao botao-preto" href={onChoose ? '#orcamento' : buildWhatsappUrl(contact.whatsapp, plan.message)} onClick={() => onChoose?.(plan.name)}>{plan.cta}</a>
                <svg viewBox="0 0 98 20" preserveAspectRatio="none" aria-hidden="true"><path d={bars(plan.name)} /></svg>
              </div>
            </li>
          ))}
        </ul>
      </div>
    </section>
  );
}
