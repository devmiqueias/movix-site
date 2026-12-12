import { useState } from 'react';
import { ArrowRight, Check, Expand, Play } from 'lucide-react';
import type { SiteContent } from '../types/site';
import { buildWhatsappUrl, getWebpSrcSet } from '../utils/siteData';
import { useScrollCamera } from '../hooks/useScrollCamera';

interface HeroSectionProps {
  data: SiteContent;
  onOpenLightbox: (imageSrc: string) => void;
}

const STUDIO_VIEWS = [
  {
    id: 'caixa',
    tab: 'Caixa (F2)',
    studioImage: 'img/studio-pdv-caixa.webp',
    screenImage: 'img/movix-pdv-frente-de-caixa.webp',
    alt: 'Terminal PDV moderno sobre balcão de madeira rodando a frente de caixa real do Movix 2.18, ao lado do leitor de código de barras e da impressora térmica',
  },
  {
    id: 'rapido',
    tab: 'Cadastro rápido',
    studioImage: 'img/studio-pdv-rapido.webp',
    screenImage: 'img/movix-cadastro-rapido.webp',
    alt: 'Terminal PDV rodando o cadastro rápido do Movix 2.18 com nome preenchido automaticamente pela base de 3.600+ produtos',
  },
  {
    id: 'dre',
    tab: 'Lucro DRE',
    studioImage: 'img/studio-pdv-dre.webp',
    screenImage: 'img/movix-dashboard-lucro-faturamento.webp',
    alt: 'Terminal PDV exibindo o painel DRE real do Movix 2.18 com receita bruta, custo das mercadorias e lucro líquido',
  },
  {
    id: 'estoque',
    tab: 'Estoque',
    studioImage: 'img/studio-pdv-estoque.webp',
    screenImage: 'img/movix-controle-de-estoque.webp',
    alt: 'Terminal PDV exibindo o controle de estoque com fotos, margem e ficha técnica do Movix 2.18',
  },
] as const;

export function HeroSection({ data, onOpenLightbox }: HeroSectionProps) {
  const [viewIdx, setViewIdx] = useState(0);
  const cameraRef = useScrollCamera<HTMLElement>();
  const activeView = STUDIO_VIEWS[viewIdx] || STUDIO_VIEWS[0];

  const waHeroUrl = buildWhatsappUrl(
    data.contact.whatsapp,
    data.hero.ctaMessage || data.contact.message,
  );

  return (
    <section ref={cameraRef} id="inicio" className="mx-hero">
      <div className="mx-wrap">
        <div className="mx-hero-center">
          <span className="mx-pill-tag">
            <span className="mx-kicker-dot" aria-hidden="true" />
            <span>Movix 2.18 · {data.hero.route.replace(/\s*·\s*Movix\s+2\.18/i, '')}</span>
          </span>

          <h1>
            {data.hero.titleBefore}{' '}
            <span className="mx-hero-accent">{data.hero.titleHighlight}</span>{' '}
            {data.hero.titleAfter}
          </h1>

          <p className="mx-hero-lead">{data.hero.lead}</p>

          <div className="mx-hero-ctas">
            <a
              href={waHeroUrl}
              target="_blank"
              rel="noopener noreferrer"
              className="mx-btn mx-btn-lg mx-btn-ink"
            >
              <span>{data.hero.cta}</span>
              <ArrowRight size={17} aria-hidden="true" />
            </a>
            <a href="#caixa-demo" className="mx-btn mx-btn-lg mx-btn-outline">
              <Play size={15} aria-hidden="true" />
              <span>Experimentar o caixa</span>
            </a>
          </div>

          <ul className="mx-hero-facts">
            {data.hero.facts.map((fact) => (
              <li key={fact}>
                <Check size={15} strokeWidth={2.75} aria-hidden="true" />
                <span>{fact}</span>
              </li>
            ))}
          </ul>
        </div>

        {/* Palco 3D de estúdio: equipamento PDV real rodando o Movix 2.18 */}
        <div className="mx-studio-stage">
          <div className="mx-studio-card">
            <button
              type="button"
              className="mx-studio-viewport"
              onClick={() => onOpenLightbox(activeView.screenImage)}
              aria-label={`Ampliar tela real do Movix 2.18: ${activeView.tab}`}
            >
              <img
                key={activeView.studioImage}
                src={activeView.studioImage}
                srcSet={getWebpSrcSet(activeView.studioImage)}
                sizes="(max-width: 900px) 94vw, 1180px"
                width={1600}
                height={900}
                fetchPriority="high"
                alt={activeView.alt}
              />
            </button>

            <button
              type="button"
              className="mx-studio-zoom"
              onClick={() => onOpenLightbox(activeView.screenImage)}
            >
              <Expand size={13} aria-hidden="true" />
              <span>Ver tela real</span>
            </button>

            <div className="mx-studio-dock" role="tablist" aria-label="Alternar tela exibida no terminal PDV">
              {STUDIO_VIEWS.map((v, idx) => (
                <button
                  key={v.id}
                  type="button"
                  role="tab"
                  className="mx-studio-tab"
                  aria-selected={viewIdx === idx}
                  onClick={() => setViewIdx(idx)}
                >
                  {v.tab}
                </button>
              ))}
            </div>
          </div>
        </div>

        <div className="mx-metrics" aria-label="Destaques do Movix">
          {data.strip.map((item) => (
            <div key={item.value} className="mx-metric">
              <strong>{item.value}</strong>
              <span>{item.label}</span>
            </div>
          ))}
        </div>
      </div>
    </section>
  );
}
