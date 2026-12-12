import type { ReactNode } from 'react';
import { Expand, MessageCircle, Printer, RotateCcw } from 'lucide-react';
import { getWebpSrcSet } from '../../utils/siteData';

export interface PdvReceiptData {
  storeName: string;
  items: Array<{ name: string; qtyLabel: string; subtotal: string }>;
  total: string;
  methodLabel: string;
  note?: string;
  waUrl: string;
}

interface PdvTerminal3DProps {
  mode: 'screen' | 'interactive';
  title: string;
  badge?: string;
  kbd?: string;
  image?: string;
  imageAlt?: string;
  imageSizes?: string;
  eagerImage?: boolean;
  onExpand?: () => void;
  scanNonce?: number;
  receipt?: PdvReceiptData | null;
  onResetReceipt?: () => void;
  footerSlot?: ReactNode;
  children?: ReactNode;
  className?: string;
}

/**
 * Hardware PDV físico em perspectiva 3D: moldura metálica fosca, barra de status com LED,
 * reflexo de vidro reativo à câmera, pedestal com sombra no balcão, feixe do leitor e
 * impressora térmica lateral com cupom animado.
 */
export function PdvTerminal3D({
  mode,
  title,
  badge = '100% OFFLINE · MOVIX 2.18',
  kbd,
  image,
  imageAlt = '',
  imageSizes = '(max-width: 960px) 94vw, 660px',
  eagerImage = false,
  onExpand,
  scanNonce = 0,
  receipt = null,
  onResetReceipt,
  footerSlot,
  children,
  className = '',
}: PdvTerminal3DProps) {
  return (
    <div className={`mx-pdv3d-rig ${receipt ? 'has-receipt' : ''} ${className}`.trim()}>
      <div className="mx-pdv3d-unit">
        {/* Carcaça física do monitor PDV */}
        <div className="mx-pdv3d-chassis">
          <div className="mx-pdv3d-topbar">
            <span className="mx-pdv3d-led-group">
              <span className="mx-pdv3d-led" aria-hidden="true" />
              <span className="mx-pdv3d-status">{badge}</span>
            </span>
            <span className="mx-pdv3d-title-pill">
              {kbd && <kbd className="mx-kbd">{kbd}</kbd>}
              <span>{title}</span>
            </span>
            {onExpand ? (
              <button
                type="button"
                className="mx-pdv3d-zoom"
                onClick={onExpand}
                aria-label={`Ampliar tela: ${title}`}
              >
                <Expand size={13} aria-hidden="true" />
                <span>Ampliar</span>
              </button>
            ) : (
              <span className="mx-pdv3d-cam-dot" aria-hidden="true" />
            )}
          </div>

          {/* Vidro do monitor com tela real do Movix */}
          <div className={`mx-pdv3d-bezel mx-pdv3d-bezel-${mode}`}>
            {mode === 'screen' && image ? (
              <button
                type="button"
                className="mx-pdv3d-screen-btn"
                onClick={onExpand}
                aria-label={`Ver em tela cheia: ${title}`}
              >
                <img
                  key={image}
                  src={image}
                  srcSet={getWebpSrcSet(image)}
                  sizes={imageSizes}
                  width={1440}
                  height={900}
                  loading={eagerImage ? 'eager' : 'lazy'}
                  fetchPriority={eagerImage ? 'high' : undefined}
                  alt={imageAlt}
                />
              </button>
            ) : (
              <div className="mx-pdv3d-interactive-body">{children}</div>
            )}

            {/* Reflexo especular do vidro acompanhando a câmera */}
            <div className="mx-pdv3d-glass-sheen" aria-hidden="true" />

            {/* Feixe luminoso do leitor de código de barras */}
            {scanNonce > 0 && (
              <div key={scanNonce} className="mx-pdv3d-scan-beam" aria-hidden="true" />
            )}
          </div>

          {footerSlot && <div className="mx-pdv3d-footer">{footerSlot}</div>}

          <div className="mx-pdv3d-chin" aria-hidden="true">
            <span className="mx-pdv3d-chin-brand">MOVIX · PDV</span>
            <span className="mx-pdv3d-chin-dots">
              <i />
              <i />
              <i />
            </span>
          </div>
        </div>

        {/* Pedestal metálico apoiado no balcão */}
        <div className="mx-pdv3d-stand" aria-hidden="true">
          <div className="mx-pdv3d-neck" />
          <div className="mx-pdv3d-foot" />
          <div className="mx-pdv3d-shadow" />
        </div>
      </div>

      {/* Impressora térmica lateral com cupom não fiscal animado */}
      {receipt && (
        <aside className="mx-printer-dock" aria-live="polite" aria-label="Cupom da venda simulada">
          <div className="mx-receipt-paper">
            <div className="mx-receipt-head">
              <strong>{receipt.storeName}</strong>
              <span>CUPOM NÃO FISCAL · SIMULAÇÃO</span>
            </div>
            <ul className="mx-receipt-items">
              {receipt.items.map((item) => (
                <li key={`${item.name}-${item.qtyLabel}`}>
                  <span>
                    {item.qtyLabel} {item.name}
                  </span>
                  <strong className="mx-num">{item.subtotal}</strong>
                </li>
              ))}
            </ul>
            <div className="mx-receipt-total">
              <span>TOTAL</span>
              <strong className="mx-num">{receipt.total}</strong>
            </div>
            <p className="mx-receipt-meta">
              Pagamento: <strong>{receipt.methodLabel}</strong>
              {receipt.note ? ` · ${receipt.note}` : ''}
            </p>
            <div className="mx-receipt-actions">
              {onResetReceipt && (
                <button
                  type="button"
                  className="mx-btn mx-btn-sm mx-btn-outline mx-btn-full"
                  onClick={onResetReceipt}
                >
                  <RotateCcw size={14} aria-hidden="true" />
                  <span>Nova venda</span>
                </button>
              )}
              <a
                href={receipt.waUrl}
                target="_blank"
                rel="noopener noreferrer"
                className="mx-btn mx-btn-sm mx-btn-sign mx-btn-full"
              >
                <MessageCircle size={14} aria-hidden="true" />
                <span>Ver na minha loja</span>
              </a>
            </div>
          </div>

          <div className="mx-printer-body" aria-hidden="true">
            <span className="mx-printer-slot-line" />
            <span className="mx-printer-label">
              <Printer size={13} />
              <span>IMPRESSORA TÉRMICA 80MM</span>
            </span>
          </div>
        </aside>
      )}
    </div>
  );
}
