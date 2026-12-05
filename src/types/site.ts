export interface SiteMeta {
  url: string;
  name: string;
  title: string;
  description: string;
  keywords: string;
  shareTitle: string;
  shareDescription: string;
  shareImage: string;
  googleVerification?: string;
  company: string;
}

export interface SiteContact {
  whatsapp: string;
  phoneDisplay: string;
  message: string;
}

export interface SiteHero {
  route: string;
  titleBefore: string;
  titleHighlight: string;
  titleAfter: string;
  lead: string;
  cta: string;
  ctaMessage?: string;
  facts: string[];
  image: string;
  imageAlt: string;
  imageLabel: string;
  person?: PersonPhoto;
}

/** Foto de pessoa (ilustrativa) usada para humanizar o site. */
export interface PersonPhoto {
  image: string;
  alt: string;
  caption?: string;
}

export interface StripItem {
  value: string;
  label: string;
}

export interface DemoProduct {
  name: string;
  price: string;
  unit: string;
}

export interface SiteDemo {
  eyebrow: string;
  title: string;
  intro: string;
  customer: string;
  customerDebt: string;
  customerLimit: string;
  products: DemoProduct[];
}

export interface TourStep {
  id: string;
  key: string;
  exit: string;
  title: string;
  text: string;
  ticks: string[];
  image: string;
  label: string;
  alt: string;
}

export interface GalleryItem {
  image: string;
  caption: string;
  alt: string;
}

export interface SimpleCardItem {
  title: string;
  text: string;
}

export interface AudienceItem extends SimpleCardItem {
  image?: string;
  alt?: string;
  /** Endereço da página de busca deste público (ex.: sistema-para-mercadinho). */
  page?: string;
}

/** Página de busca gerada de template/segmento.html; o React só usa o endereço e o nome. */
export interface SegmentPage {
  slug: string;
  nav: string;
}

export interface QuoteStep {
  title: string;
  text: string;
}

export interface SiteQuote {
  eyebrow: string;
  title: string;
  intro: string;
  image: string;
  imageAlt: string;
  steps: QuoteStep[];
  businessTypes: string[];
  needs: string[];
  submit: string;
  messageIntro: string;
  privacy: string;
}

export interface PlanItem {
  name: string;
  price?: string;
  period?: string;
  note: string;
  cta: string;
  message: string;
  featured: boolean;
  tag?: string;
}

export interface FaqItem {
  q: string;
  a: string;
}

export interface SiteContent {
  site: SiteMeta;
  contact: SiteContact;
  hero: SiteHero;
  strip: StripItem[];
  demo?: SiteDemo;
  tour: {
    eyebrow: string;
    title: string;
    intro: string;
    steps: TourStep[];
  };
  gallery: {
    eyebrow: string;
    title: string;
    intro: string;
    items: GalleryItem[];
  };
  security: {
    eyebrow: string;
    title: string;
    intro: string;
    items: SimpleCardItem[];
  };
  audiences: {
    eyebrow: string;
    title: string;
    items: AudienceItem[];
  };
  quote?: SiteQuote;
  plans: {
    eyebrow: string;
    title: string;
    intro: string;
    items: PlanItem[];
  };
  faq: {
    eyebrow: string;
    title: string;
    items: FaqItem[];
  };
  final: {
    title: string;
    text: string;
    cta: string;
  };
  footer: {
    left: string;
    right: string;
  };
  segments?: {
    title: string;
    items: SegmentPage[];
  };
  /** Página "Aprenda a usar" com as videoaulas (gerada de template/aprenda.html). */
  lessons?: {
    slug: string;
    nav: string;
    title: string;
    description: string;
    h1: string;
    lead: string;
    ctaTitle: string;
    ctaText: string;
    message?: string;
    uploadDate: string;
    items: Lesson[];
  };
}

export interface Lesson {
  number: number;
  title: string;
  summary: string;
  topics: string[];
  seconds: number;
  video: string;
  poster: string;
}
