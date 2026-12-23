// Cabeçalho do site no lugar do cabeçalho do Movix: fachada preta com a porta fechada, faixa amarela depois que o turno começa.
import { useEffect, useRef, useState } from 'react';
import { Keyboard, Menu, MessageCircle, Moon, Sun, Volume2, VolumeX, X } from 'lucide-react';
import type { SiteContent } from '../types/site';
import { MovixMark } from '../components/MovixLogo';
import { MOMENTS, STOP_FIRST, STOPS } from '../shift/script.ts';
import { buildWhatsappUrl } from '../utils/siteData';

interface HeaderProps {
  data: SiteContent;
  moment: number;
  /** Nome da seção depois do turno. */
  area: string | null;
  dark: boolean;
  onTheme: () => void;
  sound: boolean;
  onSound: () => void;
  onGo: (moment: number) => void;
  onTakeOver: () => void;
}

export function Header({ data, moment, area, dark, onTheme, sound, onSound, onGo, onTakeOver }: HeaderProps) {
  const menu = useRef<HTMLDialogElement>(null);
  const [open, setOpen] = useState(false);
  useEffect(() => {
    if (open) menu.current?.showModal();
    else menu.current?.close();
  }, [open]);

  // Barra do navegador no celular acompanha a cor do cabeçalho.
  const atDoor = !area && moment < 0;
  useEffect(() => {
    document.querySelector('meta[name="theme-color"]')?.setAttribute('content', atDoor ? '#111111' : '#FFD200');
  }, [atDoor]);

  const now = area ? null : MOMENTS[moment];
  const links = [
    { href: '#para-quem', text: 'Para quem é' },
    { href: '#planos', text: 'Planos' },
    { href: '#perguntas', text: 'Perguntas' },
    ...(data.lessons ? [{ href: `${data.lessons.slug}/`, text: data.lessons.nav }] : []),
  ];
  const close = () => setOpen(false);
  const themeLabel = dark ? 'Usar tema claro' : 'Usar tema escuro';
  const soundLabel = sound ? 'Desligar os sons do caixa' : 'Ligar os sons do caixa';

  return (
    <header className="topo" data-fase={atDoor ? 'porta' : 'turno'}>
      <a href="#inicio" className="topo-marca" aria-label={`${data.site.name}, início`}><MovixMark size={34} /><span>Movix</span></a>
      <p className="topo-onde" aria-hidden="true">
        {now && <><kbd>{now.key}</kbd><b>{STOPS[now.stop].label}</b><time>{now.time}</time></>}
        {area && <b>{area}</b>}
      </p>
      <nav aria-label="Navegação principal">{links.map((l) => <a key={l.href} href={l.href}>{l.text}</a>)}</nav>
      <button type="button" className="topo-icone topo-som" onClick={onSound} aria-label={soundLabel} title={soundLabel}>{sound ? <Volume2 size={19} /> : <VolumeX size={19} />}</button>
      <button type="button" className="topo-icone topo-tema" onClick={onTheme} aria-label={themeLabel} title={themeLabel}>{dark ? <Sun size={19} /> : <Moon size={19} />}</button>
      <a className="topo-pedir" href={data.quote ? '#orcamento' : buildWhatsappUrl(data.contact.whatsapp, data.contact.message)}><span>Pedir orçamento</span><span>Orçamento</span></a>
      <button type="button" className="topo-icone topo-menu" onClick={() => setOpen(true)} aria-label="Abrir o menu" aria-haspopup="dialog"><Menu size={24} /></button>

      <dialog ref={menu} className="menu" aria-label="Menu" onClose={close} onClick={(ev) => ev.target === ev.currentTarget && close()}>
        <div className="menu-miolo">
          <div className="menu-topo"><strong>Menu</strong><button type="button" onClick={close} aria-label="Fechar o menu"><X size={24} /></button></div>
          <button type="button" className="botao botao-amarelo" onClick={() => { close(); onTakeOver(); }}><Keyboard size={20} aria-hidden="true" />Assumir o caixa</button>
          <h2>Ir para uma parada do dia</h2>
          <ol>
            {STOPS.map((s, i) => <li key={s.id}><button type="button" onClick={() => { close(); onGo(STOP_FIRST[i]); }}><small>{s.time}</small>{s.label}</button></li>)}
          </ol>
          <h2>No site</h2>
          <ul>
            {links.map((l) => <li key={l.href}><a href={l.href} onClick={close}>{l.text}</a></li>)}
            <li><a href="#seguranca" onClick={close}>Segurança</a></li>
          </ul>
          <div className="menu-pe">
            <button type="button" onClick={onSound}>{sound ? <Volume2 size={19} /> : <VolumeX size={19} />}{sound ? 'Som ligado' : 'Som desligado'}</button>
            <button type="button" onClick={onTheme}>{dark ? <Sun size={19} /> : <Moon size={19} />}{dark ? 'Tema claro' : 'Tema escuro'}</button>
          </div>
          <a className="menu-zap" href={buildWhatsappUrl(data.contact.whatsapp, data.contact.message)} target="_blank" rel="noopener noreferrer"><MessageCircle size={19} aria-hidden="true" />{data.contact.phoneDisplay}</a>
        </div>
      </dialog>
    </header>
  );
}
