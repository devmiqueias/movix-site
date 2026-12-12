interface ScrollBodyLike {
  style: { overflow: string };
}

export function createBodyScrollLockManager(body: ScrollBodyLike) {
  let locks = 0;
  let savedOverflow = '';

  return {
    acquire(): () => void {
      if (locks === 0) {
        savedOverflow = body.style.overflow;
        body.style.overflow = 'hidden';
      }
      locks += 1;
      let released = false;
      return () => {
        if (released) return;
        released = true;
        locks = Math.max(0, locks - 1);
        if (locks === 0) {
          body.style.overflow = savedOverflow;
        }
      };
    },
  };
}

let singleton: ReturnType<typeof createBodyScrollLockManager> | null = null;

/**
 * Trava o scroll do body com contagem de referências para suportar modais empilhados
 * (ex.: Lightbox aberto acima do Cinema 360° em tela cheia) sem travar a página ao fechar.
 */
export function acquireBodyScrollLock(): () => void {
  if (typeof document === 'undefined' || !document.body) return () => {};
  if (!singleton) {
    singleton = createBodyScrollLockManager(document.body);
  }
  return singleton.acquire();
}
