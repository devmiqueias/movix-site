// Perguntas com a mesma busca do caixa: digite uma palavra e a lista responde.
import { useMemo, useState } from 'react';
import { ChevronDown, Search } from 'lucide-react';
import type { SiteContent } from '../types/site';
import { useSeen } from '../ui/hooks.ts';
import { buildWhatsappUrl } from '../utils/siteData';

const plain = (s: string) => s.normalize('NFD').replace(/[\u0300-\u036f]/g, '').toLowerCase();

export function Questions({ faq, contact }: Pick<SiteContent, 'faq' | 'contact'>) {
  const [query, setQuery] = useState('');
  const ref = useSeen<HTMLElement>();
  const index = useMemo(() => faq.items.map((i) => plain(`${i.q} ${i.a}`)), [faq]);
  const words = plain(query).split(/\s+/).filter((w) => w.length > 1);
  const found = faq.items.filter((_, i) => words.every((w) => index[i].includes(w)));
  return (
    <section className="perguntas" id="perguntas" data-area="Perguntas" aria-labelledby="t-perguntas" ref={ref}>
      <div className="miolo">
        <div className="perguntas-topo">
          <h2 id="t-perguntas">{faq.title}</h2>
          <label className="busca"><Search size={24} aria-hidden="true" /><input type="search" value={query} onChange={(e) => setQuery(e.target.value)} placeholder="Digite sua dúvida: balança, nota, instalação" aria-label="Buscar nas perguntas" /></label>
          <p role="status">{words.length ? `${found.length} de ${faq.items.length} perguntas` : `${faq.items.length} perguntas respondidas`}</p>
        </div>
        <div className="perguntas-lista">
          {found.map((i, n) => <details key={i.q} name="perguntas" open={words.length > 0 && n === 0}><summary>{i.q}<ChevronDown size={22} aria-hidden="true" /></summary><p>{i.a}</p></details>)}
          {!found.length && <p className="perguntas-nada">Nada com essa palavra. <a href={buildWhatsappUrl(contact.whatsapp, `Tenho uma dúvida sobre o Movix: ${query.trim()}`)} target="_blank" rel="noopener noreferrer">Pergunte no WhatsApp</a>.</p>}
        </div>
      </div>
    </section>
  );
}
