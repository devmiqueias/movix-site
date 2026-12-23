import type { SiteContent } from '../types/site';

/** O conteúdo vem na própria página: build.mjs grava content/site.json no index.html e o Vite faz o mesmo no app.html. */
export function getSiteContent(): SiteContent {
  return JSON.parse(document.getElementById('movix-site-data')!.textContent!) as SiteContent;
}

export function buildWhatsappUrl(whatsapp: string, message?: string): string {
  const digits = String(whatsapp || '').replace(/\D/g, '');
  const query = message ? `?text=${encodeURIComponent(message)}` : '';
  return `https://wa.me/${digits}${query}`;
}

export function getWebpSrcSet(img?: string): string | undefined {
  if (!img || !/\.webp$/i.test(img)) return undefined;
  return `${img.replace(/\.webp$/i, '-720.webp')} 720w, ${img} 1440w`;
}

export interface RichPart {
  text: string;
  bold: boolean;
}

export function parseRichBold(input: string): RichPart[] {
  const parts: RichPart[] = [];
  const regex = /\*\*(.+?)\*\*/g;
  let lastIndex = 0;
  let match: RegExpExecArray | null;
  while ((match = regex.exec(input)) !== null) {
    if (match.index > lastIndex) {
      parts.push({ text: input.slice(lastIndex, match.index), bold: false });
    }
    parts.push({ text: match[1], bold: true });
    lastIndex = regex.lastIndex;
  }
  if (lastIndex < input.length) {
    parts.push({ text: input.slice(lastIndex), bold: false });
  }
  return parts;
}
