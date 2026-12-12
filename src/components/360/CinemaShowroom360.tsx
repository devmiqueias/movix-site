import { useEffect, useRef, useState, type RefObject } from 'react';
import {
  Compass,
  Expand,
  Maximize2,
  Move,
  Play,
  X,
  ZoomIn,
  ZoomOut,
} from 'lucide-react';
import {
  CINEMA_ROOMS,
  clampFov,
  type CinemaRoomId,
  type SpatialHotspot,
} from '../../utils/sphere360';
import { getWebpSrcSet } from '../../utils/siteData';
import { acquireBodyScrollLock } from '../../utils/scrollLock';
import { CinemaPanorama360 } from './CinemaPanorama360';

interface CinemaViewerBodyProps {
  roomId: CinemaRoomId;
  onSelectRoom: (id: CinemaRoomId) => void;
  fullscreen: boolean;
  hasChildModal?: boolean;
  closeBtnRef?: RefObject<HTMLButtonElement | null>;
  onRequestFullscreen?: () => void;
  onCloseFullscreen?: () => void;
  onOpenLightbox: (src: string) => void;
  onGoToPos: () => void;
}

function CinemaViewerBody({
  roomId,
  onSelectRoom,
  fullscreen,
  hasChildModal = false,
  closeBtnRef,
  onRequestFullscreen,
  onCloseFullscreen,
  onOpenLightbox,
  onGoToPos,
}: CinemaViewerBodyProps) {
  const room = CINEMA_ROOMS.find((r) => r.id === roomId) || CINEMA_ROOMS[0];
  const [fov, setFov] = useState(74);
  const [yaw, setYaw] = useState(room.initialYaw);
  const [hintHidden, setHintHidden] = useState(false);
  const [selectedHotspot, setSelectedHotspot] = useState<SpatialHotspot | null>(null);
  const cardCloseRef = useRef<HTMLButtonElement | null>(null);

  useEffect(() => {
    setSelectedHotspot(null);
  }, [roomId]);

  useEffect(() => {
    if (selectedHotspot) {
      requestAnimationFrame(() => cardCloseRef.current?.focus({ preventScroll: true }));
    }
  }, [selectedHotspot]);

  // Escape hierárquico: se Lightbox estiver aberto (hasChildModal), não faz nada;
  // senão fecha o cartão do hotspot primeiro, e só depois o modal tela cheia.
  useEffect(() => {
    if (!fullscreen && !selectedHotspot) return;
    const onKeyDown = (e: KeyboardEvent) => {
      if (e.key !== 'Escape' || hasChildModal) return;
      if (selectedHotspot) {
        e.stopPropagation();
        setSelectedHotspot(null);
      } else if (fullscreen && onCloseFullscreen) {
        onCloseFullscreen();
      }
    };
    window.addEventListener('keydown', onKeyDown);
    return () => window.removeEventListener('keydown', onKeyDown);
  }, [fullscreen, hasChildModal, selectedHotspot, onCloseFullscreen]);

  const adjustFov = (delta: number) => {
    setFov((prev) => clampFov(prev + delta));
  };

  const headingDeg = ((Math.round(yaw) % 360) + 360) % 360;

  return (
    <div className={`mx-cinema-viewport ${fullscreen ? 'is-fullscreen' : ''}`}>
      <CinemaPanorama360
        room={room}
        mode="interactive"
        enableWheelZoom={fullscreen}
        fovOverride={fov}
        onFovChange={setFov}
        onYawChange={setYaw}
        activeHotspotId={selectedHotspot?.id}
        onSelectHotspot={(hs) => setSelectedHotspot(hs)}
        onFirstInteract={() => setHintHidden(true)}
      />

      {/* Barra superior minimalista estilo cinema */}
      <div className="mx-cinema-hud-top">
        <div className="mx-cinema-room-badge">
          <span className="mx-cinema-live-dot" aria-hidden="true" />
          <div>
            <strong>{room.name}</strong>
            <span>{room.tagline}</span>
          </div>
        </div>

        <div className="mx-cinema-controls">
          <span className="mx-cinema-compass mx-num" aria-hidden="true" title="Direção da câmera 360°">
            <Compass size={14} />
            <span>{headingDeg}°</span>
          </span>
          <button
            type="button"
            className="mx-cinema-icon-btn"
            onClick={() => adjustFov(-10)}
            aria-label="Aproximar câmera"
            title="Aproximar"
          >
            <ZoomIn size={16} />
          </button>
          <button
            type="button"
            className="mx-cinema-icon-btn"
            onClick={() => adjustFov(10)}
            aria-label="Afastar câmera"
            title="Afastar"
          >
            <ZoomOut size={16} />
          </button>
          {fullscreen ? (
            <button
              ref={closeBtnRef}
              type="button"
              className="mx-btn mx-btn-sm mx-btn-sign"
              onClick={onCloseFullscreen}
              aria-label="Fechar experiência 360° em tela cheia"
            >
              <X size={15} aria-hidden="true" />
              <span>Fechar 360°</span>
            </button>
          ) : (
            onRequestFullscreen && (
              <button
                type="button"
                className="mx-btn mx-btn-sm mx-btn-sign"
                onClick={onRequestFullscreen}
              >
                <Maximize2 size={15} aria-hidden="true" />
                <span>Tela cheia 360°</span>
              </button>
            )
          )}
        </div>
      </div>

      {/* Dica discreta de arraste que desaparece ao interagir */}
      {!hintHidden && !selectedHotspot && (
        <div className="mx-cinema-drag-hint" aria-hidden="true">
          <Move size={14} />
          <span>Arraste para explorar a loja em 360° · clique nos pontos amarelos</span>
        </div>
      )}

      {/* Cartão flutuante estilo cinema ao clicar em um hotspot 3D */}
      {selectedHotspot && (
        <div className="mx-cinema-card" role="region" aria-label={selectedHotspot.title}>
          <div className="mx-cinema-card-head">
            <span style={{ display: 'inline-flex', alignItems: 'center', gap: 8 }}>
              <kbd className="mx-kbd">{selectedHotspot.kbd}</kbd>
              <strong>{selectedHotspot.title}</strong>
            </span>
            <button
              ref={cardCloseRef}
              type="button"
              className="mx-cinema-card-close"
              onClick={() => setSelectedHotspot(null)}
              aria-label="Fechar detalhe"
            >
              <X size={15} />
            </button>
          </div>

          <button
            type="button"
            className="mx-cinema-card-shot"
            onClick={() => onOpenLightbox(selectedHotspot.screenImage)}
            aria-label={`Ampliar tela real: ${selectedHotspot.title}`}
          >
            <img
              src={selectedHotspot.screenImage}
              srcSet={getWebpSrcSet(selectedHotspot.screenImage)}
              sizes="360px"
              width={1440}
              height={900}
              alt={selectedHotspot.screenAlt}
            />
          </button>

          <p className="mx-cinema-card-desc">{selectedHotspot.description}</p>

          <div className="mx-cinema-card-actions">
            {selectedHotspot.actionType === 'pos' ? (
              <button
                type="button"
                className="mx-btn mx-btn-sm mx-btn-sign mx-btn-full"
                onClick={() => {
                  setSelectedHotspot(null);
                  onGoToPos();
                }}
              >
                <Play size={14} aria-hidden="true" />
                <span>Abrir caixa interativo agora</span>
              </button>
            ) : (
              <button
                type="button"
                className="mx-btn mx-btn-sm mx-btn-sign mx-btn-full"
                onClick={() => onOpenLightbox(selectedHotspot.screenImage)}
              >
                <Expand size={14} aria-hidden="true" />
                <span>Ver tela real em alta resolução</span>
              </button>
            )}
          </div>
        </div>
      )}

      {/* Dock inferior minimalista de troca cinematográfica de ambientes (sem setas no chão) */}
      <nav className="mx-cinema-dock" aria-label="Ambientes da loja 360°">
        {CINEMA_ROOMS.map((r) => {
          const active = r.id === room.id;
          return (
            <button
              key={r.id}
              type="button"
              className="mx-cinema-room-pill"
              aria-pressed={active}
              onClick={() => onSelectRoom(r.id)}
            >
              <span>{r.shortName}</span>
            </button>
          );
        })}
      </nav>
    </div>
  );
}

interface CinemaShowroomSectionProps {
  roomId: CinemaRoomId;
  onSelectRoom: (id: CinemaRoomId) => void;
  onOpenFullscreen: () => void;
  onOpenLightbox: (src: string) => void;
  onGoToPos: () => void;
}

export function CinemaShowroomSection({
  roomId,
  onSelectRoom,
  onOpenFullscreen,
  onOpenLightbox,
  onGoToPos,
}: CinemaShowroomSectionProps) {
  return (
    <section id="experiencia-360" className="mx-section mx-cinema-section" aria-labelledby="t-cinema-360">
      <div className="mx-wrap">
        <div className="mx-sec-row">
          <div className="mx-sec-head">
            <span className="mx-eyebrow">
              <span className="mx-eyebrow-tag">Tour Cinema 360°</span>
              <span>WebGL em tempo real · sem precisar baixar nada</span>
            </span>
            <h2 id="t-cinema-360">Entre na loja e olhe em 360° ao redor do Movix</h2>
            <p>
              Arraste a câmera para girar por dentro do comércio, navegue entre os 4 ambientes reais e clique nos pontos amarelos para ver o Movix 2.18 em ação.
            </p>
          </div>

          <button
            type="button"
            className="mx-btn mx-btn-sign"
            onClick={onOpenFullscreen}
          >
            <Maximize2 size={16} aria-hidden="true" />
            <span>Explorar em tela cheia 360°</span>
          </button>
        </div>

        <CinemaViewerBody
          roomId={roomId}
          onSelectRoom={onSelectRoom}
          fullscreen={false}
          onRequestFullscreen={onOpenFullscreen}
          onOpenLightbox={onOpenLightbox}
          onGoToPos={onGoToPos}
        />
      </div>
    </section>
  );
}

interface CinemaFullscreenModal360Props {
  isOpen: boolean;
  hasChildModal?: boolean;
  roomId: CinemaRoomId;
  onSelectRoom: (id: CinemaRoomId) => void;
  onClose: () => void;
  onOpenLightbox: (src: string) => void;
  onGoToPos: () => void;
}

export function CinemaFullscreenModal360({
  isOpen,
  hasChildModal = false,
  roomId,
  onSelectRoom,
  onClose,
  onOpenLightbox,
  onGoToPos,
}: CinemaFullscreenModal360Props) {
  const modalRef = useRef<HTMLDivElement | null>(null);
  const closeBtnRef = useRef<HTMLButtonElement | null>(null);

  useEffect(() => {
    if (!isOpen) return;
    const prevFocus = document.activeElement as HTMLElement | null;
    const releaseScroll = acquireBodyScrollLock();
    requestAnimationFrame(() => closeBtnRef.current?.focus({ preventScroll: true }));

    const onKeyDown = (e: KeyboardEvent) => {
      if (e.key !== 'Tab' || hasChildModal) return;
      const root = modalRef.current;
      if (!root) return;
      const focusables = [...root.querySelectorAll<HTMLElement>('button, a, [tabindex="0"]')].filter(
        (el) => el.tabIndex >= 0 && getComputedStyle(el).visibility !== 'hidden',
      );
      if (focusables.length === 0) return;
      const first = focusables[0];
      const last = focusables[focusables.length - 1];
      if (e.shiftKey && document.activeElement === first) {
        e.preventDefault();
        last.focus();
      } else if (!e.shiftKey && document.activeElement === last) {
        e.preventDefault();
        first.focus();
      }
    };

    window.addEventListener('keydown', onKeyDown);
    return () => {
      releaseScroll();
      window.removeEventListener('keydown', onKeyDown);
      prevFocus?.focus?.({ preventScroll: true });
    };
  }, [isOpen, hasChildModal]);

  if (!isOpen) return null;

  return (
    <div
      ref={modalRef}
      className="mx-cinema-modal"
      role="dialog"
      aria-modal="true"
      aria-label="Experiência imersiva 360° da loja Movix"
    >
      <CinemaViewerBody
        roomId={roomId}
        onSelectRoom={onSelectRoom}
        fullscreen
        hasChildModal={hasChildModal}
        closeBtnRef={closeBtnRef}
        onCloseFullscreen={onClose}
        onOpenLightbox={onOpenLightbox}
        onGoToPos={onGoToPos}
      />
    </div>
  );
}
