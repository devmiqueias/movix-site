import { useState, useEffect, useRef } from 'react';
import { Check, ChevronLeft, ChevronRight, Expand } from 'lucide-react';
import type { SiteContent } from '../types/site';
import { getWebpSrcSet, parseRichBold } from '../utils/siteData';
import { useScrollCamera } from '../hooks/useScrollCamera';

interface InteractiveTourProps {
  tour: SiteContent['tour'];
  onOpenLightbox: (imageSrc: string) => void;
}

export function InteractiveTour({ tour, onOpenLightbox }: InteractiveTourProps) {
  const [activeIndex, setActiveIndex] = useState(0);
  const [sweepKey, setSweepKey] = useState(0);
  const stepRefs = useRef<Array<HTMLElement | null>>([]);
  const stageRef = useScrollCamera<HTMLDivElement>();

  useEffect(() => {
    if (typeof IntersectionObserver === 'undefined') return;
    const observer = new IntersectionObserver(
      (entries) => {
        entries.forEach((entry) => {
          if (entry.isIntersecting) {
            const idx = Number(entry.target.getAttribute('data-step-idx'));
            if (!Number.isNaN(idx)) {
              setActiveIndex((prev) => {
                if (prev !== idx) setSweepKey((k) => k + 1);
                return idx;
              });
            }
          }
        });
      },
      { rootMargin: '-36% 0px -46% 0px' },
    );

    stepRefs.current.forEach((el) => {
      if (el) observer.observe(el);
    });

    return () => observer.disconnect();
  }, [tour.steps.length]);

  const activeStep = tour.steps[activeIndex] || tour.steps[0];
  const progress = Math.round(((activeIndex + 1) / Math.max(1, tour.steps.length)) * 100);

  const selectStep = (index: number, scrollIntoView = false) => {
    const safeIdx = (index + tour.steps.length) % tour.steps.length;
    if (safeIdx !== activeIndex) {
      setActiveIndex(safeIdx);
      setSweepKey((k) => k + 1);
    }
    if (scrollIntoView) {
      stepRefs.current[safeIdx]?.scrollIntoView({ behavior: 'smooth', block: 'center' });
    }
  };

  return (
    <section id="percurso" className="mx-section" aria-labelledby="t-tour">
      <div className="mx-wrap">
        <div className="mx-sec-row">
          <div className="mx-sec-head">
            <span className="mx-kicker">
              <span className="mx-kicker-dot" aria-hidden="true" />
              <span>{tour.eyebrow}</span>
            </span>
            <h2 id="t-tour">{tour.title}</h2>
            <p>{tour.intro}</p>
          </div>

          <div style={{ display: 'flex', alignItems: 'center', gap: 8 }}>
            <button
              type="button"
              className="mx-btn mx-btn-outline mx-btn-sm"
              onClick={() => selectStep(activeIndex - 1, true)}
              aria-label="Tela anterior"
            >
              <ChevronLeft size={15} aria-hidden="true" />
              <span>Anterior</span>
            </button>
            <span className="mx-pill-tag mx-num" aria-live="polite" style={{ padding: '6px 12px' }}>
              {activeIndex + 1} / {tour.steps.length}
            </span>
            <button
              type="button"
              className="mx-btn mx-btn-outline mx-btn-sm"
              onClick={() => selectStep(activeIndex + 1, true)}
              aria-label="Próxima tela"
            >
              <span>Próxima</span>
              <ChevronRight size={15} aria-hidden="true" />
            </button>
          </div>
        </div>

        <div className="mx-tour-grid">
          <div className="mx-tour-list">
            {tour.steps.map((step, idx) => {
              const isActive = idx === activeIndex;
              return (
                <article
                  key={step.id}
                  id={step.id}
                  data-step-idx={idx}
                  ref={(el) => {
                    stepRefs.current[idx] = el;
                  }}
                  style={{ scrollMarginTop: 94 }}
                >
                  <button
                    type="button"
                    className="mx-tour-item"
                    data-active={isActive ? 'true' : 'false'}
                    onClick={() => selectStep(idx, false)}
                    aria-current={isActive ? 'step' : undefined}
                  >
                    <div className="mx-tour-item-head">
                      <span style={{ display: 'inline-flex', alignItems: 'center', gap: 8 }}>
                        <kbd className="mx-kbd">{step.key}</kbd>
                        <span style={{ fontSize: '0.8rem', fontWeight: 700, color: 'var(--ink-3)' }}>
                          {step.exit}
                        </span>
                      </span>
                      <span className="mx-num" style={{ fontSize: '0.78rem', fontWeight: 700, color: 'var(--ink-3)' }}>
                        0{idx + 1}
                      </span>
                    </div>

                    <h3>{step.title}</h3>

                    {isActive && (
                      <>
                        <p>{step.text}</p>
                        <ul className="mx-ticks">
                          {step.ticks.map((tick, tIdx) => (
                            <li key={tIdx}>
                              <span className="mx-tick-dot" aria-hidden="true">
                                <Check size={11} strokeWidth={3} />
                              </span>
                              <span>
                                {parseRichBold(tick).map((part, pIdx) =>
                                  part.bold ? (
                                    <strong key={pIdx}>{part.text}</strong>
                                  ) : (
                                    <span key={pIdx}>{part.text}</span>
                                  ),
                                )}
                              </span>
                            </li>
                          ))}
                        </ul>
                      </>
                    )}
                  </button>
                </article>
              );
            })}
          </div>

          {activeStep && (
            <div className="mx-tour-sticky">
              <div ref={stageRef} className="mx-tour-stage">
                <div className="mx-tour-stage-bar">
                  <span style={{ display: 'inline-flex', alignItems: 'center', gap: 8 }}>
                    <kbd className="mx-kbd">{activeStep.key}</kbd>
                    <span>{activeStep.label}</span>
                  </span>
                  <button
                    type="button"
                    className="mx-btn mx-btn-sm mx-btn-outline"
                    onClick={() => onOpenLightbox(activeStep.image)}
                  >
                    <Expand size={13} aria-hidden="true" />
                    <span>Ampliar</span>
                  </button>
                </div>

                <button
                  type="button"
                  className="mx-tour-screen"
                  aria-label={`Ampliar tela real: ${activeStep.label}`}
                  onClick={() => onOpenLightbox(activeStep.image)}
                >
                  {tour.steps.map((step, idx) => {
                    const isCurrent = idx === activeIndex;
                    return (
                      <img
                        key={step.id}
                        src={step.image}
                        srcSet={getWebpSrcSet(step.image)}
                        sizes="(max-width: 960px) 94vw, 680px"
                        width={1440}
                        height={900}
                        loading={idx < 2 ? 'eager' : 'lazy'}
                        decoding="async"
                        alt={isCurrent ? step.alt : ''}
                        aria-hidden={!isCurrent}
                        className={`mx-tour-layer ${isCurrent ? 'is-active' : ''}`}
                      />
                    );
                  })}
                  <span key={sweepKey} className="mx-studio-sheen" aria-hidden="true" />
                </button>

                <div
                  className="mx-tour-progress"
                  role="progressbar"
                  aria-label="Progresso no percurso de telas"
                  aria-valuenow={progress}
                  aria-valuemin={0}
                  aria-valuemax={100}
                >
                  <div style={{ width: `${progress}%` }} />
                </div>
              </div>
            </div>
          )}
        </div>
      </div>
    </section>
  );
}
