import { useState, useRef, useEffect, useCallback, type CSSProperties } from 'react';
import { ArrowRight, Check, Expand, Play } from 'lucide-react';
import type { SiteContent } from '../types/site';
import { buildWhatsappUrl, getWebpSrcSet } from '../utils/siteData';
import { useScrollCamera } from '../hooks/useScrollCamera';

interface HeroSectionProps {
  data: SiteContent;
  onOpenLightbox: (imageSrc: string) => void;
  onLaunchSimulator?: () => void;
}

const STUDIO_VIEWS = [
  {
    id: 'caixa',
    tab: 'Caixa (F2)',
    badge: 'F2 · Frente de caixa com leitor e atacado',
    studioImage: 'img/studio-pdv-caixa.webp',
    screenImage: 'img/movix-pdv-frente-de-caixa.webp',
    camRx: 0.4,
    camRy: -1.4,
    camTx: -0.6,
    camScale: 1.015,
    alt: 'Terminal PDV moderno sobre balcão de madeira rodando a frente de caixa real do Movix, ao lado do leitor de código de barras e da impressora térmica',
  },
  {
    id: 'rapido',
    tab: 'Cadastro rápido',
    badge: 'Leitor · Produto novo reconhecido na hora',
    studioImage: 'img/studio-pdv-rapido.webp',
    screenImage: 'img/movix-cadastro-rapido.webp',
    camRx: -0.5,
    camRy: 1.2,
    camTx: 0.5,
    camScale: 1.035,
    alt: 'Terminal PDV rodando o cadastro rápido do Movix com nome preenchido automaticamente pela base de 3.600+ produtos',
  },
  {
    id: 'dre',
    tab: 'Lucro DRE',
    badge: 'F1 · Faturamento, custo e lucro líquido real',
    studioImage: 'img/studio-pdv-dre.webp',
    screenImage: 'img/movix-dashboard-lucro-faturamento.webp',
    camRx: 0.7,
    camRy: 1.8,
    camTx: -0.4,
    camScale: 1.028,
    alt: 'Terminal PDV exibindo o painel DRE real do Movix com receita bruta, custo das mercadorias e lucro líquido',
  },
  {
    id: 'estoque',
    tab: 'Estoque',
    badge: 'F6 · Fotos, margem e alertas de reposição',
    studioImage: 'img/studio-pdv-estoque.webp',
    screenImage: 'img/movix-controle-de-estoque.webp',
    camRx: -0.4,
    camRy: -1.6,
    camTx: 0.6,
    camScale: 1.022,
    alt: 'Terminal PDV exibindo o controle de estoque com fotos, margem e ficha técnica do Movix',
  },
] as const;

export function HeroSection({ data, onOpenLightbox, onLaunchSimulator }: HeroSectionProps) {
  const [viewIdx, setViewIdx] = useState(0);
  const [prevIdx, setPrevIdx] = useState(0);
  const [sweepKey, setSweepKey] = useState(0);
  const [indicator, setIndicator] = useState({ left: 5, width: 0 });
  const dockRef = useRef<HTMLDivElement | null>(null);
  const tabRefs = useRef<Array<HTMLButtonElement | null>>([]);
  const cameraRef = useScrollCamera<HTMLElement>();

  const activeView = STUDIO_VIEWS[viewIdx] || STUDIO_VIEWS[0];
  const direction = viewIdx >= prevIdx ? 1 : -1;

  const measureIndicator = useCallback((idx: number) => {
    const dock = dockRef.current;
    const btn = tabRefs.current[idx];
    if (!dock || !btn) return;
    setIndicator({ left: btn.offsetLeft, width: btn.offsetWidth });
  }, []);

  useEffect(() => {
    measureIndicator(viewIdx);
    const onResize = () => measureIndicator(viewIdx);
    window.addEventListener('resize', onResize);
    return () => window.removeEventListener('resize', onResize);
  }, [viewIdx, measureIndicator]);

  const handleSelectView = (idx: number) => {
    if (idx === viewIdx) return;
    setPrevIdx(viewIdx);
    setViewIdx(idx);
    setSweepKey((k) => k + 1);
  };

  const waHeroUrl = buildWhatsappUrl(
    data.contact.whatsapp,
    data.hero.ctaMessage || data.contact.message,
  );

  const routeLabel = data.hero.route
    .replace(/\s*·\s*Movix\s*\d+(\.\d+)*/gi, '')
    .replace(/\bMovix\s*\d+(\.\d+)*\s*·\s*/gi, '')
    .trim();

  const stageStyle = {
    '--view-rx': `${activeView.camRx}deg`,
    '--view-ry': `${activeView.camRy}deg`,
    '--view-tx': `${activeView.camTx}%`,
    '--view-scale': String(activeView.camScale),
  } as CSSProperties;

  return (
    <section ref={cameraRef} id="inicio" className="mx-hero">
      <div className="mx-wrap">
        <div className="mx-hero-center">
          <span className="mx-pill-tag">
            <span className="mx-kicker-dot" aria-hidden="true" />
            <span>{routeLabel || 'PDV 100% offline para Windows'}</span>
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
            <button
              type="button"
              className="mx-btn mx-btn-lg mx-btn-outline"
              onClick={() => {
                if (onLaunchSimulator) {
                  onLaunchSimulator();
                } else {
                  document.getElementById('caixa-demo')?.scrollIntoView({ behavior: 'smooth' });
                }
              }}
            >
              <Play size={15} aria-hidden="true" />
              <span>Experimentar o caixa em 3D</span>
            </button>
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

        {/* Palco 3D de estúdio: 4 camadas pré-carregadas com transição espacial 3D sem piscar */}
        <div className="mx-studio-stage">
          <div className="mx-studio-card" style={stageStyle} data-dir={direction}>
            <button
              type="button"
              className="mx-studio-viewport"
              onClick={() => onOpenLightbox(activeView.screenImage)}
              aria-label={`Ampliar tela real do Movix: ${activeView.tab}`}
            >
              <span className="mx-studio-camera-rig">
                {STUDIO_VIEWS.map((view, idx) => {
                  const isActive = idx === viewIdx;
                  const isPrev = idx === prevIdx && idx !== viewIdx;
                  return (
                    <img
                      key={view.id}
                      src={view.studioImage}
                      srcSet={getWebpSrcSet(view.studioImage)}
                      sizes="(max-width: 900px) 94vw, 1180px"
                      width={1600}
                      height={900}
                      fetchPriority={idx === 0 ? 'high' : 'auto'}
                      decoding="async"
                      alt={isActive ? view.alt : ''}
                      aria-hidden={!isActive}
                      className={`mx-studio-layer ${isActive ? 'is-active' : ''} ${isPrev ? 'is-exiting' : ''}`}
                    />
                  );
                })}
              </span>
              <span key={sweepKey} className="mx-studio-sheen" aria-hidden="true" />
              <span className="mx-studio-glare" aria-hidden="true" />
            </button>

            <div className="mx-studio-status" aria-live="polite">
              <span className="mx-studio-status-dot" aria-hidden="true" />
              <span key={activeView.id} className="mx-studio-status-text">
                {activeView.badge}
              </span>
            </div>

            <button
              type="button"
              className="mx-studio-zoom"
              onClick={() => onOpenLightbox(activeView.screenImage)}
            >
              <Expand size={13} aria-hidden="true" />
              <span>Ver tela real</span>
            </button>

            <div
              ref={dockRef}
              className="mx-studio-dock"
              role="tablist"
              aria-label="Alternar tela exibida no terminal PDV"
            >
              {indicator.width > 0 && (
                <span
                  className="mx-studio-dock-pill"
                  aria-hidden="true"
                  style={{
                    transform: `translateX(${indicator.left - 5}px)`,
                    width: `${indicator.width}px`,
                  }}
                />
              )}
              {STUDIO_VIEWS.map((v, idx) => (
                <button
                  key={v.id}
                  ref={(el) => {
                    tabRefs.current[idx] = el;
                  }}
                  type="button"
                  role="tab"
                  className="mx-studio-tab"
                  aria-selected={viewIdx === idx}
                  onClick={() => handleSelectView(idx)}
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
