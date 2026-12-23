// Fim do expediente: a porta desce com o convite e o rodapé fica embaixo.
import { MessageCircle } from 'lucide-react';
import type { SiteContent } from '../types/site';
import { buildWhatsappUrl } from '../utils/siteData';

export function Closing({ data }: { data: SiteContent }) {
  const { final, footer, contact, site, segments, lessons, book } = data;
  return (
    <>
      <section className="fim" data-area="Fale com a gente" aria-labelledby="t-fim">
        <div className="fim-loja" aria-hidden="true"><img src="img/cena/fundo-noite.webp" alt="" loading="lazy" width={1376} height={768} /><img src="img/cena/balcao-noite.webp" alt="" loading="lazy" width={2752} height={1248} /></div>
        <div className="fim-porta">
          <div className="fim-letra"><h2 id="t-fim">{final.title}</h2></div>
          <div className="fim-barra">
            <p>{final.text}</p>
            <a className="botao botao-preto" href={buildWhatsappUrl(contact.whatsapp, contact.message)} target="_blank" rel="noopener noreferrer"><MessageCircle size={20} aria-hidden="true" />{final.cta}</a>
          </div>
        </div>
      </section>
      <footer className="rodape" data-area="Fale com a gente">
        <div className="miolo">
          <p className="rodape-sobre">{footer.left}</p>
          {segments && <nav aria-label="O Movix para cada comércio"><h2>{segments.title}</h2><ul>{segments.items.map((s) => <li key={s.slug}><a href={`${s.slug}/`}>{s.nav}</a></li>)}</ul></nav>}
          <nav aria-label="Contato e material">
            <h2>{site.company}</h2>
            <ul>
              <li><a href={buildWhatsappUrl(contact.whatsapp, contact.message)} target="_blank" rel="noopener noreferrer">WhatsApp {contact.phoneDisplay}</a></li>
              {contact.instagram && <li><a href={`https://www.instagram.com/${contact.instagram}/`} target="_blank" rel="noopener noreferrer">Instagram @{contact.instagram}</a></li>}
              {lessons && <li><a href={`${lessons.slug}/`}>{lessons.nav}</a></li>}
              {book && <li><a href={book.file} download>{book.label}</a></li>}
            </ul>
          </nav>
          <p className="rodape-creditos">{footer.right}</p>
        </div>
      </footer>
    </>
  );
}
