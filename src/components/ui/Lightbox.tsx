import { useEffect, useState } from 'react';
import { ChevronLeft, ChevronRight, X, ZoomIn, ZoomOut } from 'lucide-react';

export interface LightboxMedia {
  src: string;
  alt: string;
  caption: string;
}

interface LightboxProps {
  isOpen: boolean;
  onClose: () => void;
  media: LightboxMedia[];
  index: number;
  onIndexChange: (next: number) => void;
}

export function Lightbox({ isOpen, onClose, media, index, onIndexChange }: LightboxProps) {
  const [zoomed, setZoomed] = useState(false);

  useEffect(() => {
    setZoomed(false);
  }, [index, isOpen]);

  useEffect(() => {
    if (!isOpen) return;
    const prevOverflow = document.body.style.overflow;
    document.body.style.overflow = 'hidden';
    const onKey = (e: KeyboardEvent) => {
      if (e.key === 'Escape') onClose();
      else if (e.key === 'ArrowRight' && media.length > 1) onIndexChange((index + 1) % media.length);
      else if (e.key === 'ArrowLeft' && media.length > 1) onIndexChange((index - 1 + media.length) % media.length);
    };
    window.addEventListener('keydown', onKey);
    return () => {
      document.body.style.overflow = prevOverflow;
      window.removeEventListener('keydown', onKey);
    };
  }, [isOpen, index, media.length, onClose, onIndexChange]);

  if (!isOpen || !media.length) return null;
  const item = media[index] || media[0];

  return (
    <div
      className="mx-backdrop mx-lightbox-backdrop"
      role="dialog"
      aria-modal="true"
      aria-label={item.caption}
      onClick={(e) => {
        if (e.target === e.currentTarget) onClose();
      }}
    >
      <div className="mx-lightbox">
        <div className="mx-lightbox-head">
          <span>{item.caption}</span>
          <div style={{ display: 'flex', gap: 6 }}>
            <button
              type="button"
              className="mx-stage-zoom-btn"
              onClick={() => setZoomed((z) => !z)}
              aria-label={zoomed ? 'Reduzir zoom' : 'Ampliar zoom'}
            >
              {zoomed ? <ZoomOut size={14} /> : <ZoomIn size={14} />}
              <span>{zoomed ? 'Ajustar' : 'Zoom 100%'}</span>
            </button>
            <button
              type="button"
              className="mx-stage-zoom-btn"
              onClick={onClose}
              aria-label="Fechar visualização"
            >
              <X size={15} />
            </button>
          </div>
        </div>

        <div className="mx-lightbox-body">
          <img src={item.src} alt={item.alt} className={zoomed ? 'is-zoomed' : undefined} />
        </div>

        {media.length > 1 && (
          <div className="mx-lightbox-foot">
            <button
              type="button"
              className="mx-btn mx-btn-sm mx-btn-outline-light"
              onClick={() => onIndexChange((index - 1 + media.length) % media.length)}
            >
              <ChevronLeft size={15} />
              <span>Anterior</span>
            </button>
            <span>
              {index + 1} de {media.length}
            </span>
            <button
              type="button"
              className="mx-btn mx-btn-sm mx-btn-outline-light"
              onClick={() => onIndexChange((index + 1) % media.length)}
            >
              <span>Próxima</span>
              <ChevronRight size={15} />
            </button>
          </div>
        )}
      </div>
    </div>
  );
}
