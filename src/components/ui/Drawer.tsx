import { useEffect, type ReactNode } from 'react';
import { X } from 'lucide-react';

interface DrawerProps {
  isOpen: boolean;
  onClose: () => void;
  title: string;
  subtitle?: string;
  children: ReactNode;
}

export function Drawer({ isOpen, onClose, title, subtitle, children }: DrawerProps) {
  useEffect(() => {
    if (!isOpen) return;
    const prevOverflow = document.body.style.overflow;
    document.body.style.overflow = 'hidden';
    const onKey = (e: KeyboardEvent) => {
      if (e.key === 'Escape') onClose();
    };
    window.addEventListener('keydown', onKey);
    return () => {
      document.body.style.overflow = prevOverflow;
      window.removeEventListener('keydown', onKey);
    };
  }, [isOpen, onClose]);

  if (!isOpen) return null;

  return (
    <div
      className="mx-backdrop mx-drawer-backdrop"
      role="dialog"
      aria-modal="true"
      aria-label={title}
      onClick={(e) => {
        if (e.target === e.currentTarget) onClose();
      }}
    >
      <div className="mx-drawer">
        <div className="mx-drawer-head">
          <div>
            <strong style={{ display: 'block', fontSize: '1.05rem' }}>{title}</strong>
            {subtitle && <span style={{ fontSize: '0.8rem', color: 'var(--ink-3)' }}>{subtitle}</span>}
          </div>
          <button type="button" className="mx-icon-btn" onClick={onClose} aria-label="Fechar menu">
            <X size={18} />
          </button>
        </div>
        {children}
      </div>
    </div>
  );
}
