import type { PointerEvent as ReactPointerEvent } from 'react';
import {
  Users,
  KeyRound,
  Lock,
  WifiOff,
  RefreshCw,
  ShieldCheck,
  PlayCircle,
  ArrowRight,
  Clock,
} from 'lucide-react';
import type { SiteContent } from '../types/site';

interface SecurityAndVideosProps {
  security: SiteContent['security'];
  lessons?: SiteContent['lessons'];
}

const SECURITY_ICONS = [Users, KeyRound, Lock, WifiOff, RefreshCw, ShieldCheck];

function formatDuration(seconds: number): string {
  const m = Math.floor(seconds / 60);
  const s = seconds % 60;
  return `${m}:${String(s).padStart(2, '0')}`;
}

export function SecurityAndVideos({ security, lessons }: SecurityAndVideosProps) {
  const firstLesson = lessons?.items?.[0];
  const totalMinutes = lessons
    ? Math.max(1, Math.round(lessons.items.reduce((acc, item) => acc + item.seconds, 0) / 60))
    : 0;

  const handleCardPointer = (e: ReactPointerEvent<HTMLElement>) => {
    const rect = e.currentTarget.getBoundingClientRect();
    e.currentTarget.style.setProperty('--mx', `${e.clientX - rect.left}px`);
    e.currentTarget.style.setProperty('--my', `${e.clientY - rect.top}px`);
  };

  return (
    <section id="seguranca" className="mx-section" aria-labelledby="t-seg">
      <div className="mx-wrap">
        <div className="mx-obsidian-shell">
          <div className="mx-sec-head">
            <span className="mx-kicker">
              <span className="mx-kicker-dot" aria-hidden="true" />
              <span>{security.eyebrow} · Controle absoluto</span>
            </span>
            <h2 id="t-seg">{security.title}</h2>
            <p>{security.intro}</p>
          </div>

          <div className="mx-sec-grid">
            {security.items.map((item, idx) => {
              const Icon = SECURITY_ICONS[idx % SECURITY_ICONS.length];
              return (
                <article
                  key={item.title}
                  className="mx-sec-card"
                  onPointerMove={handleCardPointer}
                >
                  <span className="mx-sec-card-icon" aria-hidden="true">
                    <Icon size={18} />
                  </span>
                  <h3>{item.title}</h3>
                  <p>{item.text}</p>
                </article>
              );
            })}
          </div>

          {lessons && firstLesson && (
            <div className="mx-video-band" aria-labelledby="t-aulas-home">
              <div className="mx-video-copy">
                <div style={{ display: 'flex', alignItems: 'center', gap: 12, flexWrap: 'wrap' }}>
                  <span className="mx-kicker" style={{ color: '#FFD200' }}>
                    <PlayCircle size={14} aria-hidden="true" />
                    <span>{lessons.items.length} videoaulas curtas · HD</span>
                  </span>
                  <span
                    style={{
                      display: 'inline-flex',
                      alignItems: 'center',
                      gap: 5,
                      fontSize: '0.8rem',
                      color: 'var(--obsidian-muted)',
                      fontWeight: 600,
                    }}
                  >
                    <Clock size={13} aria-hidden="true" />
                    <span>~{totalMinutes} min no total</span>
                  </span>
                </div>

                <h3 id="t-aulas-home">Aprenda o Movix em poucos minutos, sem manual gigante</h3>
                <p>{lessons.lead}</p>

                <div style={{ display: 'flex', flexWrap: 'wrap', gap: 10, paddingTop: 6 }}>
                  <a href={`${lessons.slug}/`} className="mx-btn mx-btn-sign">
                    <span>Ver todas as {lessons.items.length} aulas</span>
                    <ArrowRight size={15} aria-hidden="true" />
                  </a>
                  <a href="#orcamento" className="mx-btn mx-btn-outline-light">
                    <span>Pedir demonstração guiada</span>
                  </a>
                </div>
              </div>

              <div className="mx-video-player">
                <video
                  controls
                  preload="none"
                  playsInline
                  poster={firstLesson.poster}
                  src={firstLesson.video}
                  aria-label={`Aula ${firstLesson.number}: ${firstLesson.title} (${formatDuration(firstLesson.seconds)})`}
                />
                <div
                  style={{
                    display: 'flex',
                    alignItems: 'center',
                    justifyContent: 'space-between',
                    gap: 10,
                    padding: '10px 14px',
                    fontSize: '0.82rem',
                    color: 'var(--obsidian-muted)',
                    borderTop: '1px solid rgba(255,255,255,0.08)',
                  }}
                >
                  <strong style={{ color: '#FFFFFF' }}>
                    Aula 0{firstLesson.number} · {firstLesson.title}
                  </strong>
                  <span className="mx-num">{formatDuration(firstLesson.seconds)}</span>
                </div>
              </div>
            </div>
          )}
        </div>
      </div>
    </section>
  );
}
