import { Card } from '@astryxdesign/core/Card';
import { VStack } from '@astryxdesign/core/VStack';
import { HStack } from '@astryxdesign/core/HStack';
import { Grid } from '@astryxdesign/core/Grid';
import { Badge } from '@astryxdesign/core/Badge';
import { Text } from '@astryxdesign/core/Text';
import {
  Check,
  Expand,
  Keyboard,
  MessageCircle,
  Play,
  WifiOff,
  HardDriveDownload,
  CreditCard,
} from 'lucide-react';
import type { SiteContent } from '../types/site';
import { buildWhatsappUrl, getWebpSrcSet } from '../utils/siteData';

interface HeroSectionProps {
  data: SiteContent;
  onOpenLightbox: (imageSrc: string) => void;
}

const STRIP_ICONS = [WifiOff, Keyboard, CreditCard, HardDriveDownload];

export function HeroSection({ data, onOpenLightbox }: HeroSectionProps) {
  const waHeroUrl = buildWhatsappUrl(
    data.contact.whatsapp,
    data.hero.ctaMessage || data.contact.message,
  );

  // Sem caminho de imagem (ex.: apagado no painel), o topo volta a mostrar só a tela do caixa
  const person = data.hero.person?.image ? data.hero.person : undefined;

  return (
    <section id="inicio" className="movix-hero">
      <div className="movix-wrap">
        <VStack gap={6}>
          <div className="movix-hero-grid">
            {/* Left: Main Value Proposition & Conversion Plate */}
            <div className="movix-plate">
              <VStack gap={4} style={{ position: 'relative', zIndex: 1 }}>
                <HStack align="center" gap={2} wrap="wrap">
                  <Badge variant="warning" label="PDV OFFLINE" />
                  <Text
                    type="label"
                    color="inherit"
                    style={{ opacity: 0.92, letterSpacing: '0.05em', textTransform: 'uppercase' }}
                  >
                    {data.hero.route}
                  </Text>
                </HStack>

                <h1 className="movix-hero-title">
                  {data.hero.titleBefore}{' '}
                  <em>{data.hero.titleHighlight}</em>{' '}
                  {data.hero.titleAfter}
                </h1>

                <p className="movix-hero-lead">{data.hero.lead}</p>

                <HStack gap={3} wrap="wrap" align="center">
                  <a
                    href={waHeroUrl}
                    target="_blank"
                    rel="noopener noreferrer"
                    className="movix-cta-amber"
                  >
                    <MessageCircle size={18} />
                    <span>{data.hero.cta}</span>
                  </a>
                  <a href="#caixa-demo" className="movix-cta-outline-light">
                    <Play size={16} />
                    <span>Testar o caixa</span>
                  </a>
                </HStack>

                <HStack gap={4} wrap="wrap" style={{ paddingTop: 4 }}>
                  {data.hero.facts.map((fact) => (
                    <HStack key={fact} gap={1.5} align="center">
                      <Check size={16} color="#FFD200" strokeWidth={3} />
                      <Text type="label" color="inherit">
                        {fact}
                      </Text>
                    </HStack>
                  ))}
                </HStack>
              </VStack>
            </div>

            {/* Direita: gente de verdade no balcão, com a tela real do caixa ao lado */}
            <div className="movix-hero-people">
              {person && (
                <figure className="movix-photo movix-hero-photo">
                  <img
                    src={person.image}
                    srcSet={getWebpSrcSet(person.image)}
                    sizes="(max-width: 980px) 92vw, 640px"
                    width={1264}
                    height={848}
                    fetchPriority="high"
                    alt={person.alt}
                  />
                  {person.caption && <figcaption>{person.caption}</figcaption>}
                </figure>
              )}

              <button
                type="button"
                className={person ? 'movix-hero-screen' : 'movix-hero-screen movix-hero-screen-solo'}
                aria-label={`Ampliar tela real: ${data.hero.imageLabel}. ${data.hero.imageAlt}`}
                onClick={() => onOpenLightbox(data.hero.image)}
              >
                <span className="movix-hero-screen-band">
                  <span>
                    {(data.hero.imageLabel || '').split(/\s*·\s*/).map((part, i) => (
                      <span key={part + i}>
                        {i > 0 && (
                          <span className="movix-sep" aria-hidden="true">
                            ·
                          </span>
                        )}
                        {part}
                      </span>
                    ))}
                  </span>
                  <Expand size={13} aria-hidden="true" />
                </span>
                <img
                  src={data.hero.image}
                  srcSet={getWebpSrcSet(data.hero.image)}
                  sizes="(max-width: 980px) 70vw, 340px"
                  width={1440}
                  height={900}
                  alt={data.hero.imageAlt}
                />
              </button>
            </div>
          </div>

          {/* 4-Benefit Proof Strip */}
          <Grid columns={{ minWidth: 220, max: 4 }} gap={3}>
            {data.strip.map((item, idx) => {
              const IconComp = STRIP_ICONS[idx % STRIP_ICONS.length];
              return (
                <Card key={item.value} padding={4} elevation="low">
                  <HStack gap={3} align="start">
                    <div
                      style={{
                        width: 36,
                        height: 36,
                        borderRadius: 3,
                        background: '#FFD200',
                        color: '#111111',
                        display: 'grid',
                        placeItems: 'center',
                        flexShrink: 0,
                      }}
                    >
                      <IconComp size={18} />
                    </div>
                    <VStack gap={0.5}>
                      <Text type="body" weight="bold" hasTabularNumbers>
                        {item.value}
                      </Text>
                      <Text type="supporting" color="secondary">
                        {item.label}
                      </Text>
                    </VStack>
                  </HStack>
                </Card>
              );
            })}
          </Grid>
        </VStack>
      </div>
    </section>
  );
}
