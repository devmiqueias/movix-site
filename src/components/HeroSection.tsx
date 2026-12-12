import { useState } from 'react';
import {
  Barcode,
  Check,
  Expand,
  HardDriveDownload,
  Keyboard,
  MessageCircle,
  Play,
  WifiOff,
} from 'lucide-react';
import type { SiteContent } from '../types/site';
import { buildWhatsappUrl, getWebpSrcSet } from '../utils/siteData';

interface HeroSectionProps {
  data: SiteContent;
  onOpenLightbox: (imageSrc: string) => void;
}

const STRIP_ICONS = [WifiOff, Barcode, Keyboard, HardDriveDownload];

export function HeroSection({ data, onOpenLightbox }: HeroSectionProps) {
  const [stageIdx, setStageIdx] = useState(0);

  const stageTabs = [
    {
      id: 'caixa',
      tab: 'Caixa (F2)',
      label: data.hero.imageLabel || 'Movix 2.18 · Caixa (F2)',
      image: data.hero.image,
      alt: data.hero.imageAlt,
    },
    {
      id: 'rapido',
      tab: 'Cadastro rápido',
      label: 'Movix 2.18 · Base com 3.600+ produtos',
      image: 'img/movix-cadastro-rapido.webp',
      alt: 'Cadastro rápido no caixa do Movix 2.18 com nome preenchido automaticamente pelo código de barras',
    },
    {
      id: 'dre',
      tab: 'Lucro DRE',
      label: 'Movix 2.18 · Painel e lucro (F1)',
      image: 'img/movix-dashboard-lucro-faturamento.webp',
      alt: 'Painel DRE do Movix 2.18 com faturamento bruto, custo das mercadorias e lucro líquido',
    },
  ];

  const activeStage = stageTabs[stageIdx] || stageTabs[0];
  const waHeroUrl = buildWhatsappUrl(
    data.contact.whatsapp,
    data.hero.ctaMessage || data.contact.message,
  );

  return (
    <section id="inicio" className="mx-hero">
      <div className="mx-wrap">
        <div className="mx-hero-grid">
          <div className="mx-hero-copy">
            <div className="mx-eyebrow">
              <span className="mx-eyebrow-tag">Movix 2.18</span>
              <span>{data.hero.route.replace(/\s*·\s*Movix\s+2\.18/i, '')}</span>
            </div>

            <h1>
              {data.hero.titleBefore}{' '}
              <mark className="mx-hero-mark">{data.hero.titleHighlight}</mark>{' '}
              {data.hero.titleAfter}
            </h1>

            <p className="mx-hero-lead">{data.hero.lead}</p>

            <div className="mx-hero-ctas">
              <a
                href={waHeroUrl}
                target="_blank"
                rel="noopener noreferrer"
                className="mx-btn mx-btn-lg mx-btn-sign"
              >
                <MessageCircle size={18} />
                <span>{data.hero.cta}</span>
              </a>
              <a href="#caixa-demo" className="mx-btn mx-btn-lg mx-btn-outline">
                <Play size={16} />
                <span>Testar o caixa</span>
              </a>
            </div>

            <ul className="mx-hero-facts">
              {data.hero.facts.map((fact) => (
                <li key={fact}>
                  <Check size={16} strokeWidth={3} />
                  <span>{fact}</span>
                </li>
              ))}
            </ul>
          </div>

          <div className="mx-stage">
            <div className="mx-stage-bar">
              <span className="mx-stage-bar-left">{activeStage.label}</span>
              <button
                type="button"
                className="mx-stage-zoom-btn"
                onClick={() => onOpenLightbox(activeStage.image)}
              >
                <Expand size={13} aria-hidden="true" />
                <span>Ampliar</span>
              </button>
            </div>

            <button
              type="button"
              className="mx-stage-viewport"
              aria-label={`Ampliar tela real: ${activeStage.label}`}
              onClick={() => onOpenLightbox(activeStage.image)}
            >
              <img
                key={activeStage.image}
                src={activeStage.image}
                srcSet={getWebpSrcSet(activeStage.image)}
                sizes="(max-width: 980px) 94vw, 680px"
                width={1440}
                height={900}
                fetchPriority="high"
                alt={activeStage.alt}
              />
            </button>

            <div className="mx-stage-tabs" role="tablist" aria-label="Telas em destaque do Movix 2.18">
              {stageTabs.map((t, idx) => (
                <button
                  key={t.id}
                  type="button"
                  role="tab"
                  className="mx-stage-tab"
                  aria-selected={stageIdx === idx}
                  onClick={() => setStageIdx(idx)}
                >
                  {t.tab}
                </button>
              ))}
            </div>
          </div>
        </div>

        <div className="mx-proof-strip" aria-label="Destaques do Movix">
          {data.strip.map((item, idx) => {
            const IconComp = STRIP_ICONS[idx % STRIP_ICONS.length];
            return (
              <div key={item.value} className="mx-proof-item">
                <span className="mx-proof-icon" aria-hidden="true">
                  <IconComp size={18} />
                </span>
                <div>
                  <strong>{item.value}</strong>
                  <span>{item.label}</span>
                </div>
              </div>
            );
          })}
        </div>
      </div>
    </section>
  );
}
