import { useState } from 'react';
import { ArrowRight, Check, Expand, MessageCircle } from 'lucide-react';
import type { SiteContent } from '../types/site';
import { buildWhatsappUrl, getWebpSrcSet } from '../utils/siteData';
import { useScrollCamera } from '../hooks/useScrollCamera';

interface AudienceCustomizerProps {
  data: SiteContent;
  onOpenLightbox: (imageSrc: string) => void;
}

const AUDIENCE_PROFILES = [
  {
    page: 'sistema-para-mercadinho',
    subtitle: 'Balança e 3.600+ produtos',
    keys: ['F2', 'F10', 'F6'],
    image: 'img/studio-pdv-rapido.webp',
    screenImage: 'img/movix-cadastro-rapido.webp',
    highlights: [
      'Cadastro rápido no caixa: bipe um produto novo e o nome já vem pronto da base offline',
      'Leitura direta de etiquetas de balança para frios, padaria e hortifruti',
      'Crediário da vizinhança com limite por cliente, no lugar da caderneta de papel',
    ],
  },
  {
    page: 'sistema-para-distribuidora-de-bebidas',
    subtitle: 'Atacado e entregas',
    keys: ['F3', 'F2', 'F10'],
    image: 'img/movix-pedidos-comandas-entrega.webp',
    screenImage: 'img/movix-pedidos-comandas-entrega.webp',
    highlights: [
      'Preço de atacado dispara sozinho na quantidade de fardo ou caixa fechada',
      'Pedidos de entrega e comandas em aberto com baixa rápida no caixa',
      'Crediário com extrato organizado para bares, lanchonetes e clientes fixos',
    ],
  },
  {
    page: 'sistema-para-deposito-de-bebidas',
    subtitle: 'Fotos e margem real',
    keys: ['F6', 'F1', 'F4'],
    image: 'img/studio-pdv-estoque.webp',
    screenImage: 'img/movix-controle-de-estoque.webp',
    highlights: [
      'Foto dos rótulos no Estoque e no Caixa — subindo arquivo ou tirando pela câmera',
      'Custo, preço de venda e margem real lado a lado em cada produto',
      'Ranking do que mais dá lucro líquido no painel DRE, sem planilha paralela',
    ],
  },
  {
    page: 'pdv-para-conveniencia',
    subtitle: 'Turnos e caixa blindado',
    keys: ['F9', 'F2', 'F4'],
    image: 'img/movix-fechamento-de-caixa.webp',
    screenImage: 'img/movix-fechamento-de-caixa.webp',
    highlights: [
      'Fechamento de turno por operador com sangria, suprimento e conferência de troco',
      'Operador não altera preço nem custo; liberações críticas pedem senha do dono',
      'Tela bloqueia sozinha quando o atendente sai do balcão em movimento 24h',
    ],
  },
  {
    page: 'sistema-para-lanchonete',
    subtitle: 'Combos, cozinha e açaí',
    keys: ['F2', 'F3', 'F6'],
    image: 'img/movix-pedidos-comandas-entrega.webp',
    screenImage: 'img/movix-pedidos-comandas-entrega.webp',
    highlights: [
      'Modo lanchonete com senha diária, mesas/comandas e via para a cozinha sem preços',
      'Combos e ficha técnica que descontam pão, carne, queijo e embalagem automaticamente',
      'Funciona com balança de açaí por quilo, adicional no balcão e entrega com taxa',
    ],
  },
];

function profileFor(page: string | undefined, idx: number) {
  return (
    (page ? AUDIENCE_PROFILES.find((p) => p.page === page) : undefined) ||
    AUDIENCE_PROFILES[idx % AUDIENCE_PROFILES.length]
  );
}

export function AudienceCustomizer({ data, onOpenLightbox }: AudienceCustomizerProps) {
  const [selectedIdx, setSelectedIdx] = useState(0);
  const [sweepKey, setSweepKey] = useState(0);
  const previewStageRef = useScrollCamera<HTMLDivElement>();

  const selectedItem = data.audiences.items[selectedIdx] || data.audiences.items[0];
  const profile = profileFor(selectedItem?.page, selectedIdx);

  const customWaUrl = buildWhatsappUrl(
    data.contact.whatsapp,
    `Olá! Tenho um(a) ${selectedItem?.title || 'comércio'} e quero ver o Movix funcionando.`,
  );

  const handleSelectAudience = (idx: number) => {
    if (idx === selectedIdx) return;
    setSelectedIdx(idx);
    setSweepKey((k) => k + 1);
  };

  return (
    <section id="para-quem" className="mx-section mx-section-stone" aria-labelledby="t-quem">
      <div className="mx-wrap">
        <div className="mx-sec-head">
          <span className="mx-kicker">
            <span className="mx-kicker-dot" aria-hidden="true" />
            <span>{data.audiences.eyebrow}</span>
          </span>
          <h2 id="t-quem">{data.audiences.title}</h2>
          <p>
            Cada comércio tem o seu ritmo. Selecione o seu segmento e veja como o Movix se adapta ao balcão.
          </p>
        </div>

        <div className="mx-bento-aud" role="group" aria-label="Tipos de comércio atendidos pelo Movix">
          {data.audiences.items.map((item, idx) => {
            const p = profileFor(item.page, idx);
            const isSelected = idx === selectedIdx;
            return (
              <button
                key={item.title}
                type="button"
                className="mx-bento-card"
                aria-pressed={isSelected}
                onClick={() => handleSelectAudience(idx)}
              >
                {item.image && (
                  <img
                    src={item.image}
                    srcSet={getWebpSrcSet(item.image)}
                    sizes="(max-width: 600px) 215px, 240px"
                    width={896}
                    height={1120}
                    loading="lazy"
                    alt=""
                  />
                )}
                <div className="mx-bento-scrim" aria-hidden="true" />
                <span className="mx-bento-caption">
                  <strong>{item.title}</strong>
                  <span>{p.subtitle}</span>
                </span>
              </button>
            );
          })}
        </div>

        {selectedItem && (
          <div className="mx-bento-detail">
            <div className="mx-bento-detail-copy">
              <div style={{ display: 'flex', alignItems: 'center', gap: 8, flexWrap: 'wrap' }}>
                <span className="mx-kicker">
                  <span className="mx-kicker-dot" aria-hidden="true" />
                  <span>{profile.subtitle}</span>
                </span>
                <span style={{ display: 'inline-flex', gap: 4 }}>
                  {profile.keys.map((k) => (
                    <kbd key={k} className="mx-kbd">
                      {k}
                    </kbd>
                  ))}
                </span>
              </div>

              <h3>Movix no dia a dia de {selectedItem.title}</h3>
              <p style={{ color: 'var(--ink-2)', fontSize: '0.96rem' }}>{selectedItem.text}</p>

              <ul className="mx-ticks">
                {profile.highlights.map((h) => (
                  <li key={h}>
                    <span className="mx-tick-dot" aria-hidden="true">
                      <Check size={11} strokeWidth={3} />
                    </span>
                    <span>{h}</span>
                  </li>
                ))}
              </ul>

              <div className="mx-bento-actions">
                <a
                  href={customWaUrl}
                  target="_blank"
                  rel="noopener noreferrer"
                  className="mx-btn mx-btn-ink"
                >
                  <MessageCircle size={16} aria-hidden="true" />
                  <span>Ver demo para {selectedItem.title}</span>
                </a>
                {selectedItem.page && (
                  <a href={`${selectedItem.page}/`} className="mx-btn mx-btn-outline">
                    <span>Página de {selectedItem.title}</span>
                    <ArrowRight size={15} aria-hidden="true" />
                  </a>
                )}
              </div>
            </div>

            <div ref={previewStageRef} className="mx-tour-stage">
              <div className="mx-tour-stage-bar">
                <span>Movix · {selectedItem.title}</span>
                <button
                  type="button"
                  className="mx-btn mx-btn-sm mx-btn-outline"
                  onClick={() => onOpenLightbox(profile.screenImage)}
                >
                  <Expand size={13} aria-hidden="true" />
                  <span>Tela cheia</span>
                </button>
              </div>
              <button
                type="button"
                className="mx-tour-screen"
                aria-label={`Ampliar tela recomendada para ${selectedItem.title}`}
                onClick={() => onOpenLightbox(profile.screenImage)}
              >
                {data.audiences.items.map((item, idx) => {
                  const p = profileFor(item.page, idx);
                  const isCurrent = idx === selectedIdx;
                  return (
                    <img
                      key={item.title}
                      src={p.image}
                      srcSet={getWebpSrcSet(p.image)}
                      sizes="(max-width: 900px) 94vw, 560px"
                      width={1600}
                      height={900}
                      loading="lazy"
                      decoding="async"
                      alt={isCurrent ? `Tela do Movix para ${item.title}` : ''}
                      aria-hidden={!isCurrent}
                      className={`mx-tour-layer ${isCurrent ? 'is-active' : ''}`}
                    />
                  );
                })}
                <span key={sweepKey} className="mx-studio-sheen" aria-hidden="true" />
              </button>
            </div>
          </div>
        )}
      </div>
    </section>
  );
}
