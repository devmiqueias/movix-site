// Resumo impresso e as lojas atendidas: cinco balcões lado a lado, o escolhido abre.
import { useState } from 'react';
import { ArrowRight } from 'lucide-react';
import type { SiteContent } from '../types/site';
import { useSeen } from '../ui/hooks.ts';
import { getWebpSrcSet } from '../utils/siteData';

export function Summary({ items }: { items: SiteContent['strip'] }) {
  const ref = useSeen<HTMLDivElement>();
  return (
    <section className="resumo" data-area="Em resumo" aria-label="O Movix em resumo">
      <div className="miolo" ref={ref}>
        <dl>{items.map((i) => <div key={i.value}><dt>{i.value}</dt><dd>{i.label}</dd></div>)}</dl>
      </div>
    </section>
  );
}

export function Stores({ audiences }: { audiences: SiteContent['audiences'] }) {
  const [open, setOpen] = useState(0);
  const ref = useSeen<HTMLElement>();
  return (
    <section className="lojas" id="para-quem" data-area="Para quem é" aria-labelledby="t-lojas" ref={ref}>
      <h2 id="t-lojas" className="miolo">{audiences.title}</h2>
      <ul>
        {audiences.items.map((item, i) => (
          <li key={item.title} data-aberta={i === open || undefined} onPointerEnter={(e) => e.pointerType === 'mouse' && setOpen(i)}>
            {item.image && (
              <img src={item.image} srcSet={getWebpSrcSet(item.image)?.replace('1440w', '1200w')} sizes="(max-width: 860px) 100vw, 46vw" alt={item.alt ?? ''} loading="lazy" decoding="async" width={1200} height={1600} />
            )}
            <button type="button" aria-expanded={i === open} aria-controls={`loja-${i}`} onClick={() => setOpen(i)}><h3>{item.title}</h3></button>
            <div id={`loja-${i}`} inert={i !== open}>
              <p>{item.text}</p>
              {item.page && <a href={`${item.page}/`}>Ver o Movix nesse balcão<ArrowRight size={18} aria-hidden="true" /></a>}
            </div>
          </li>
        ))}
      </ul>
    </section>
  );
}
