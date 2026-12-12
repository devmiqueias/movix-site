import { useState } from 'react';
import {
  Barcode,
  Check,
  HardDriveDownload,
  Keyboard,
  MessageCircle,
  Play,
  WifiOff,
} from 'lucide-react';
import type { SiteContent } from '../types/site';
import { buildWhatsappUrl, getWebpSrcSet } from '../utils/siteData';
import { useScrollCamera } from '../hooks/useScrollCamera';
import { PdvTerminal3D } from './3d/PdvTerminal3D';

interface HeroSectionProps {
  data: SiteContent;
  onOpenLightbox: (imageSrc: string) => void;
}

const STRIP_ICONS = [WifiOff, Barcode, Keyboard, HardDriveDownload];

export function HeroSection({ data, onOpenLightbox }: HeroSectionProps) {
  const [stageIdx, setStageIdx] = useState(0);
  const cameraRef = useScrollCamera<HTMLElement>();

  const stageTabs = [
    {
      id: 'caixa',
      kbd: 'F2',
      tab: 'Caixa (F2)',
      label: data.hero.imageLabel || 'Movix 2.18 · Caixa (F2)',
      image: data.hero.image,
      alt: data.hero.imageAlt,
    },
    {
      id: 'rapido',
      kbd: '2.18',
      tab: 'Cadastro rápido',
      label: 'Cadastro rápido · Base 3.600+',
      image: 'img/movix-cadastro-rapido.webp',
      alt: 'Cadastro rápido no caixa do Movix 2.18 com nome preenchido automaticamente pelo código de barras',
    },
    {
      id: 'dre',
      kbd: 'F1',
      tab: 'Lucro DRE',
      label: 'Painel e lucro DRE',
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
    <section ref={cameraRef} id="inicio" className="mx-scene-section mx-hero-3d">
      <div className="mx-scene-bg" aria-hidden="true">
        <img
          src="img/cena-hero-balcao.webp"
          srcSet={getWebpSrcSet('img/cena-hero-balcao.webp')}
          sizes="100vw"
          width={1600}
          height={900}
          fetchPriority="high"
          alt=""
        />
      </div>
      <div className="mx-scene-vignette" aria-hidden="true" />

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
                <MessageCircle size={18} aria-hidden="true" />
                <span>{data.hero.cta}</span>
              </a>
              <a href="#caixa-demo" className="mx-btn mx-btn-lg mx-btn-outline">
                <Play size={16} aria-hidden="true" />
                <span>Entrar no caixa 3D</span>
              </a>
            </div>

            <ul className="mx-hero-facts">
              {data.hero.facts.map((fact) => (
                <li key={fact}>
                  <Check size={16} strokeWidth={3} aria-hidden="true" />
                  <span>{fact}</span>
                </li>
              ))}
            </ul>
          </div>

          <PdvTerminal3D
            mode="screen"
            title={activeStage.label}
            kbd={activeStage.kbd}
            image={activeStage.image}
            imageAlt={activeStage.alt}
            imageSizes="(max-width: 980px) 94vw, 680px"
            eagerImage
            onExpand={() => onOpenLightbox(activeStage.image)}
            footerSlot={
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
            }
          />
        </div>

        <div className="mx-proof-strip mx-proof-strip-3d" aria-label="Destaques do Movix">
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
