import { useState, type MouseEvent } from 'react';
import { ArrowRight, Menu, MessageCircle, Moon, Sun } from 'lucide-react';
import { MovixMark } from './MovixLogo';
import { Drawer } from './ui/Drawer';
import type { SiteContent } from '../types/site';
import { buildWhatsappUrl } from '../utils/siteData';

interface HeaderNavProps {
  data: SiteContent;
  themeMode: 'light' | 'dark';
  onToggleTheme: () => void;
  onLaunchSimulator?: () => void;
}

const NAV_ITEMS = [
  { href: '#caixa-demo', label: 'Testar o sistema' },
  { href: '#percurso', label: 'Recursos' },
  { href: '#para-quem', label: 'Para sua loja' },
  { href: '#planos', label: 'Planos' },
  { href: 'aprenda-a-usar/', label: 'Videoaulas' },
];

export function HeaderNav({ data, themeMode, onToggleTheme, onLaunchSimulator }: HeaderNavProps) {
  const [mobileOpen, setMobileOpen] = useState(false);
  const waUrl = buildWhatsappUrl(data.contact.whatsapp, data.contact.message);

  const handleNavClick = (href: string, e: MouseEvent<HTMLAnchorElement>) => {
    if (href === '#caixa-demo' && onLaunchSimulator) {
      e.preventDefault();
      setMobileOpen(false);
      onLaunchSimulator();
      return;
    }
    setMobileOpen(false);
  };

  return (
    <>
      <header className="mx-header">
        <div className="mx-wrap mx-header-inner">
          <a href="#inicio" className="mx-brand" aria-label={`${data.site.name}, início`}>
            <MovixMark size={32} />
            <span className="mx-brand-text">
              <span className="mx-brand-name">movix</span>
              <span className="mx-brand-sub">by {data.site.company.toLowerCase()}</span>
            </span>
          </a>

          <nav className="mx-nav" aria-label="Navegação principal">
            {NAV_ITEMS.map((item) => (
              <a key={item.href} href={item.href} onClick={(e) => handleNavClick(item.href, e)}>
                {item.label}
              </a>
            ))}
          </nav>

          <div className="mx-header-actions">
            <button
              type="button"
              className="mx-icon-btn"
              onClick={onToggleTheme}
              title={themeMode === 'dark' ? 'Ativar modo claro' : 'Ativar modo escuro'}
              aria-label={themeMode === 'dark' ? 'Ativar modo claro' : 'Ativar modo escuro'}
            >
              {themeMode === 'dark' ? <Sun size={16} /> : <Moon size={16} />}
            </button>

            <div className="mx-desktop-only">
              {data.quote ? (
                <a href="#orcamento" className="mx-btn mx-btn-sm mx-btn-ink">
                  <span>Pedir orçamento</span>
                  <ArrowRight size={14} aria-hidden="true" />
                </a>
              ) : (
                <a
                  href={waUrl}
                  target="_blank"
                  rel="noopener noreferrer"
                  className="mx-btn mx-btn-sm mx-btn-ink"
                >
                  <MessageCircle size={14} aria-hidden="true" />
                  <span>Falar no WhatsApp</span>
                </a>
              )}
            </div>

            <button
              type="button"
              className="mx-icon-btn mx-mobile-only"
              onClick={() => setMobileOpen(true)}
              aria-label="Abrir menu"
            >
              <Menu size={18} />
            </button>
          </div>
        </div>
      </header>

      <Drawer
        isOpen={mobileOpen}
        onClose={() => setMobileOpen(false)}
        title="Movix PDV"
        subtitle={`Sistema de caixa · ${data.site.company}`}
      >
        <nav className="mx-drawer-nav" aria-label="Menu mobile">
          {NAV_ITEMS.map((item) => (
            <a key={item.href} href={item.href} onClick={(e) => handleNavClick(item.href, e)}>
              {item.label}
            </a>
          ))}
          <a href="#perguntas" onClick={() => setMobileOpen(false)}>
            Dúvidas frequentes
          </a>
        </nav>

        <hr className="mx-divider" />

        {data.quote && (
          <a
            href="#orcamento"
            className="mx-btn mx-btn-ink mx-btn-full"
            onClick={() => setMobileOpen(false)}
          >
            <span>Pedir orçamento</span>
            <ArrowRight size={15} aria-hidden="true" />
          </a>
        )}
        <a
          href={waUrl}
          target="_blank"
          rel="noopener noreferrer"
          className="mx-btn mx-btn-outline mx-btn-full"
        >
          <MessageCircle size={15} aria-hidden="true" />
          <span>Falar no WhatsApp</span>
        </a>
      </Drawer>
    </>
  );
}
