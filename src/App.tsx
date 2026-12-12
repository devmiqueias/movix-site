import { useState, useEffect, useMemo, useCallback, lazy, Suspense, Component, type ReactNode } from 'react';
import { buildWhatsappUrl, getSiteContent } from './utils/siteData';
import { ToastProvider } from './components/ui/Toast';
import { Lightbox, type LightboxMedia } from './components/ui/Lightbox';
import { HeaderNav } from './components/HeaderNav';
import { HeroSection } from './components/HeroSection';
import { InteractivePosSandbox } from './components/InteractivePosSandbox';
import { InteractiveTour } from './components/InteractiveTour';
import { AudienceCustomizer } from './components/AudienceCustomizer';
import { SecurityAndVideos } from './components/SecurityAndVideos';
import { PlansAndFaq } from './components/PlansAndFaq';
import {
  CinemaFullscreenModal360,
  CinemaShowroomSection,
} from './components/360/CinemaShowroom360';
import type { CinemaRoomId } from './utils/sphere360';

const QuoteRequest = lazy(() =>
  import('./components/QuoteRequest').then((m) => ({ default: m.QuoteRequest })),
);

class QuoteErrorBoundary extends Component<{ fallback: ReactNode; children: ReactNode }, { failed: boolean }> {
  state = { failed: false };
  static getDerivedStateFromError() {
    return { failed: true };
  }
  componentDidCatch(error: unknown) {
    console.warn('Formulário de orçamento indisponível:', error);
  }
  render() {
    return this.state.failed ? this.props.fallback : this.props.children;
  }
}

const QuoteFallback = () => <section id="orcamento" className="mx-section" aria-busy="true" />;

function readInitialTheme(): 'light' | 'dark' {
  try {
    const saved = localStorage.getItem('movix_site_theme');
    if (saved === 'dark' || saved === 'light') return saved;
  } catch {
    /* ignore */
  }
  return 'light';
}

function MovixSite({
  themeMode,
  onToggleTheme,
}: {
  themeMode: 'light' | 'dark';
  onToggleTheme: () => void;
}) {
  const data = useMemo(() => getSiteContent(), []);
  const [scrollProgress, setScrollProgress] = useState(0);

  const lightboxMedia = useMemo<LightboxMedia[]>(() => {
    const seen = new Set<string>();
    const items: LightboxMedia[] = [];
    const push = (src: string, alt: string, caption: string) => {
      if (!src || seen.has(src)) return;
      seen.add(src);
      items.push({ src, alt, caption });
    };
    push(data.hero.image, data.hero.imageAlt, data.hero.imageLabel);
    push(
      'img/movix-cadastro-rapido.webp',
      'Cadastro rápido no caixa do Movix 2.18 com nome preenchido automaticamente pela base escondida',
      'Movix 2.18 · Cadastro rápido no caixa (base de 3.600+ produtos)',
    );
    data.tour.steps.forEach((s) => push(s.image, s.alt, `${s.label} — ${s.title}`));
    data.gallery?.items?.forEach((g) => push(g.image, g.alt, g.caption));
    return items;
  }, [data]);

  const [planRequest, setPlanRequest] = useState<{ plan: string; nonce: number }>();
  const choosePlan = useCallback((plan: string) => {
    setPlanRequest((prev) => ({ plan, nonce: (prev?.nonce ?? 0) + 1 }));
  }, []);

  const [lightboxOpen, setLightboxOpen] = useState(false);
  const [lightboxIndex, setLightboxIndex] = useState(0);
  const [cinemaRoom, setCinemaRoom] = useState<CinemaRoomId>('balcao');
  const [cinemaOpen, setCinemaOpen] = useState(false);

  const openLightboxBySrc = useCallback(
    (src: string) => {
      const idx = lightboxMedia.findIndex((m) => m.src === src);
      setLightboxIndex(idx >= 0 ? idx : 0);
      setLightboxOpen(true);
    },
    [lightboxMedia],
  );

  const goToPos = useCallback(() => {
    setCinemaOpen(false);
    window.setTimeout(() => {
      document.getElementById('caixa-demo')?.scrollIntoView({ behavior: 'smooth', block: 'start' });
    }, 60);
  }, []);

  useEffect(() => {
    let raf = 0;
    const onScroll = () => {
      if (raf) return;
      raf = requestAnimationFrame(() => {
        const doc = document.documentElement;
        const max = doc.scrollHeight - window.innerHeight;
        setScrollProgress(max > 0 ? Math.min(1, window.scrollY / max) : 0);
        raf = 0;
      });
    };
    window.addEventListener('scroll', onScroll, { passive: true });
    onScroll();
    return () => {
      window.removeEventListener('scroll', onScroll);
      if (raf) cancelAnimationFrame(raf);
    };
  }, []);

  return (
    <>
      <div className="mx-scroll-bar" aria-hidden="true">
        <span style={{ transform: `scaleX(${scrollProgress})` }} />
      </div>

      <HeaderNav data={data} themeMode={themeMode} onToggleTheme={onToggleTheme} />

      <main>
        <HeroSection
          data={data}
          onOpenLightbox={openLightboxBySrc}
          onOpenCinema360={() => setCinemaOpen(true)}
        />

        {data.demo && <InteractivePosSandbox demo={data.demo} contact={data.contact} />}

        <CinemaShowroomSection
          roomId={cinemaRoom}
          onSelectRoom={setCinemaRoom}
          onOpenFullscreen={() => setCinemaOpen(true)}
          onOpenLightbox={openLightboxBySrc}
          onGoToPos={goToPos}
        />

        <InteractiveTour tour={data.tour} onOpenLightbox={openLightboxBySrc} />

        <AudienceCustomizer data={data} onOpenLightbox={openLightboxBySrc} />

        <SecurityAndVideos security={data.security} lessons={data.lessons} />

        <PlansAndFaq
          data={data}
          onChoosePlan={data.quote ? choosePlan : undefined}
          quoteSlot={
            data.quote && (
              <QuoteErrorBoundary
                fallback={
                  <section id="orcamento" className="mx-section">
                    <div className="mx-wrap">
                      <a
                        className="mx-btn mx-btn-sign mx-btn-lg"
                        href={buildWhatsappUrl(data.contact.whatsapp, data.quote.messageIntro)}
                        target="_blank"
                        rel="noopener noreferrer"
                      >
                        Pedir orçamento no WhatsApp {data.contact.phoneDisplay}
                      </a>
                    </div>
                  </section>
                }
              >
                <Suspense fallback={<QuoteFallback />}>
                  <QuoteRequest
                    quote={data.quote}
                    contact={data.contact}
                    planNames={data.plans.items.map((p) => p.name)}
                    planRequest={planRequest}
                  />
                </Suspense>
              </QuoteErrorBoundary>
            )
          }
        />
      </main>

      <CinemaFullscreenModal360
        isOpen={cinemaOpen}
        hasChildModal={lightboxOpen}
        roomId={cinemaRoom}
        onSelectRoom={setCinemaRoom}
        onClose={() => setCinemaOpen(false)}
        onOpenLightbox={openLightboxBySrc}
        onGoToPos={goToPos}
      />

      <Lightbox
        isOpen={lightboxOpen}
        onClose={() => setLightboxOpen(false)}
        media={lightboxMedia}
        index={lightboxIndex}
        onIndexChange={setLightboxIndex}
      />
    </>
  );
}

export default function App() {
  const [themeMode, setThemeMode] = useState<'light' | 'dark'>(readInitialTheme);

  useEffect(() => {
    document.documentElement.setAttribute('data-theme', themeMode);
    try {
      localStorage.setItem('movix_site_theme', themeMode);
    } catch {
      /* ignore */
    }
  }, [themeMode]);

  const toggleTheme = useCallback(() => {
    setThemeMode((prev) => (prev === 'dark' ? 'light' : 'dark'));
  }, []);

  return (
    <ToastProvider>
      <MovixSite themeMode={themeMode} onToggleTheme={toggleTheme} />
    </ToastProvider>
  );
}
