import { useState } from 'react';
import {
  Store,
  Beer,
  UtensilsCrossed,
  Wine,
  Clock,
  MessageCircle,
  Check,
  ArrowRight,
} from 'lucide-react';
import type { SiteContent } from '../types/site';
import { buildWhatsappUrl, getWebpSrcSet } from '../utils/siteData';
import { PdvTerminal3D } from './3d/PdvTerminal3D';

interface AudienceCustomizerProps {
  data: SiteContent;
  onOpenLightbox: (imageSrc: string) => void;
}

const AUDIENCE_PROFILES = [
  {
    page: 'sistema-para-mercadinho',
    icon: Store,
    badge: 'Fila rápida, balança e 3.600+ produtos',
    keys: ['F2', 'F10', 'F6'],
    image: 'img/movix-cadastro-rapido.webp',
    sceneImage: 'img/cena-hero-balcao.webp',
    highlights: [
      'Cadastro rápido no caixa: bipe um produto novo e o nome já vem pronto da base escondida',
      'Leitura direta de etiquetas de balança para frios, padaria e hortifruti',
      'Crediário da vizinhança com limite por cliente, no lugar da caderneta de papel',
    ],
  },
  {
    page: 'sistema-para-distribuidora-de-bebidas',
    icon: Beer,
    badge: 'Atacado automático e entregas',
    keys: ['F3', 'F2', 'F10'],
    image: 'img/movix-pedidos-comandas-entrega.webp',
    sceneImage: 'img/cena-estoque-gondola.webp',
    highlights: [
      'Preço de atacado dispara sozinho na quantidade de fardo ou caixa fechada',
      'Pedidos de entrega e comandas em aberto com baixa rápida no caixa',
      'Crediário com extrato organizado para bares, lanchonetes e clientes fixos',
    ],
  },
  {
    page: 'sistema-para-deposito-de-bebidas',
    icon: Wine,
    badge: 'Fotos, margem real e estoque',
    keys: ['F6', 'F1', 'F4'],
    image: 'img/movix-controle-de-estoque.webp',
    sceneImage: 'img/cena-estoque-gondola.webp',
    highlights: [
      'Foto dos rótulos no Estoque e no Caixa — subindo arquivo ou tirando pela câmera',
      'Custo, preço de venda e margem real lado a lado em cada produto',
      'Ranking do que mais dá lucro líquido no painel DRE, sem planilha paralela',
    ],
  },
  {
    page: 'pdv-para-conveniencia',
    icon: Clock,
    badge: 'Troca de turno e caixa blindado',
    keys: ['F9', 'F2', 'F4'],
    image: 'img/movix-fechamento-de-caixa.webp',
    sceneImage: 'img/cena-balcao-caixa.webp',
    highlights: [
      'Fechamento de turno por operador com sangria, suprimento e conferência de troco',
      'Operador não altera preço nem custo; liberações críticas pedem senha do dono',
      'Tela bloqueia sozinha quando o atendente sai do balcão em movimento 24h',
    ],
  },
  {
    page: 'sistema-para-lanchonete',
    icon: UtensilsCrossed,
    badge: 'Combos, ficha técnica e cozinha',
    keys: ['F2', 'F3', 'F6'],
    image: 'img/movix-pedidos-comandas-entrega.webp',
    sceneImage: 'img/cena-lanchonete.webp',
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
  const selectedItem = data.audiences.items[selectedIdx] || data.audiences.items[0];
  const profile = profileFor(selectedItem?.page, selectedIdx);

  const customWaUrl = buildWhatsappUrl(
    data.contact.whatsapp,
    `Olá! Tenho um(a) ${selectedItem?.title || 'comércio'} e quero ver o Movix funcionando.`,
  );

  return (
    <section id="para-quem" className="mx-section mx-section-surface" aria-labelledby="t-quem">
      <div className="mx-wrap">
        <div className="mx-sec-head">
          <span className="mx-eyebrow">
            <span className="mx-eyebrow-tag">{data.audiences.eyebrow}</span>
            <span>Entre na sua loja</span>
          </span>
          <h2 id="t-quem">{data.audiences.title}</h2>
          <p>
            Escolha o seu tipo de comércio e veja o Movix 2.18 ambientado no balcão que combina com a sua rotina.
          </p>
        </div>

        <div className="mx-aud-tabs" role="group" aria-label="Tipos de comércio atendidos pelo Movix">
          {data.audiences.items.map((item, idx) => {
            const IconComp = profileFor(item.page, idx).icon;
            const isSelected = idx === selectedIdx;
            return (
              <button
                key={item.title}
                type="button"
                className="mx-aud-card mx-tilt-card"
                aria-pressed={isSelected}
                onClick={() => setSelectedIdx(idx)}
              >
                {item.image && (
                  <figure className="mx-aud-photo">
                    <img
                      src={item.image}
                      srcSet={getWebpSrcSet(item.image)}
                      sizes="(max-width: 600px) 210px, 240px"
                      width={896}
                      height={672}
                      loading="lazy"
                      alt=""
                    />
                  </figure>
                )}
                <span className="mx-aud-card-title">
                  <span className="mx-aud-icon" aria-hidden="true">
                    <IconComp size={15} />
                  </span>
                  <span>{item.title}</span>
                </span>
              </button>
            );
          })}
        </div>

        {selectedItem && (
          <div className="mx-aud-detail">
            <div className="mx-aud-detail-copy">
              <div style={{ display: 'flex', alignItems: 'center', gap: 8, flexWrap: 'wrap' }}>
                <span className="mx-badge mx-badge-sign">{profile.badge}</span>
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
                      <Check size={12} strokeWidth={3} />
                    </span>
                    <span>{h}</span>
                  </li>
                ))}
              </ul>

              <div className="mx-aud-actions">
                <a
                  href={customWaUrl}
                  target="_blank"
                  rel="noopener noreferrer"
                  className="mx-btn mx-btn-sign"
                >
                  <MessageCircle size={17} aria-hidden="true" />
                  <span>Ver demo para {selectedItem.title}</span>
                </a>
                {selectedItem.page && (
                  <a href={`${selectedItem.page}/`} className="mx-btn mx-btn-outline">
                    <span>Página de {selectedItem.title}</span>
                    <ArrowRight size={16} aria-hidden="true" />
                  </a>
                )}
              </div>
            </div>

            <div className="mx-aud-stage-wrap">
              <div className="mx-aud-stage-bg" aria-hidden="true">
                <img
                  key={profile.sceneImage}
                  src={profile.sceneImage}
                  srcSet={getWebpSrcSet(profile.sceneImage)}
                  sizes="(max-width: 900px) 94vw, 580px"
                  width={1600}
                  height={900}
                  loading="lazy"
                  alt=""
                />
              </div>
              <div className="mx-aud-stage-scrim" aria-hidden="true" />

              <PdvTerminal3D
                mode="screen"
                title={selectedItem.title}
                kbd={profile.keys[0]}
                image={profile.image}
                imageAlt={`Tela do Movix 2.18 para ${selectedItem.title}`}
                imageSizes="(max-width: 900px) 92vw, 540px"
                onExpand={() => onOpenLightbox(profile.image)}
              />
            </div>
          </div>
        )}
      </div>
    </section>
  );
}
