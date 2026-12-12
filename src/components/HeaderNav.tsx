import { useState } from 'react';
import { ClipboardList, Menu, MessageCircle, Moon, Sun } from 'lucide-react';
import { MovixMark } from './MovixLogo';
import { Drawer } from './ui/Drawer';
import type { SiteContent } from '../types/site';
import { buildWhatsappUrl } from '../utils/siteData';

interface HeaderNavProps {
  data: SiteContent;
  themeMode: 'light' | 'dark';
  onToggleTheme: () => void;
}

const NAV_ITEMS = [
  { href: '#caixa-demo', label: 'Caixa 3D' },
  { href: '#experiencia-360', label: 'Tour 360°' },
  { href: '#percurso', label: 'Recursos' },
  { href: '#para-quem', label: 'Para sua loja' },
  { href: '#planos', label: 'Planos' },
  { href: 'aprenda-a-usar/', label: 'Videoaulas' },
];

export function HeaderNav({ data, themeMode, onToggleTheme }: HeaderNavProps) {
  const [mobileOpen, setMobileOpen] = useState(false);
  const waUrl = buildWhatsappUrl(data.contact.whatsapp, data.contact.message);

  return (
    <>
      <header className="mx-header">
        <div className="mx-wrap mx-header-inner">
          <a href="#inicio" className="mx-brand" aria-label={`${data.site.name}, início`}>
            <MovixMark size={34} />
            <span className="mx-brand-text">
              <span className="mx-brand-name">movix</span>
              <span className="mx-brand-sub">by {data.site.company.toLowerCase()}</span>
            </span>
          </a>

          <nav className="mx-nav" aria-label="Navegação principal">
            {NAV_ITEMS.map((item) => (
              <a key={item.href} href={item.href}>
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
              {themeMode === 'dark' ? <Sun size={17} /> : <Moon size={17} />}
            </button>

            <div className="mx-desktop-only">
              {data.quote ? (
                <a href="#orcamento" className="mx-btn mx-btn-sm mx-btn-ink">
                  <ClipboardList size={15} />
                  <span>Pedir orçamento</span>
                </a>
              ) : (
                <a
                  href={waUrl}
                  target="_blank"
                  rel="noopener noreferrer"
                  className="mx-btn mx-btn-sm mx-btn-ink"
                >
                  <MessageCircle size={15} />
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
            <a key={item.href} href={item.href} onClick={() => setMobileOpen(false)}>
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
            className="mx-btn mx-btn-sign mx-btn-full"
            onClick={() => setMobileOpen(false)}
          >
            <ClipboardList size={16} />
            <span>Pedir orçamento</span>
          </a>
        )}
        <a
          href={waUrl}
          target="_blank"
          rel="noopener noreferrer"
          className="mx-btn mx-btn-outline mx-btn-full"
        >
          <MessageCircle size={16} />
          <span>Falar no WhatsApp</span>
        </a>
      </Drawer>
    </>
  );
}
