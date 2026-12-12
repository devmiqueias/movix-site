import { useEffect, useRef, type RefObject } from 'react';
import { computePointerTilt, computeScrollProgress } from '../utils/camera3d';

interface ScrollCameraOptions {
  enablePointer?: boolean;
}

/**
 * Escreve CSS Custom Properties (--cam-p, --cam-x, --cam-y) no container
 * apenas enquanto ele está na viewport, respeitando prefers-reduced-motion e toque.
 */
export function useScrollCamera<T extends HTMLElement>(
  options: ScrollCameraOptions = {},
): RefObject<T | null> {
  const { enablePointer = true } = options;
  const ref = useRef<T | null>(null);

  useEffect(() => {
    const el = ref.current;
    if (!el || typeof window === 'undefined') return;

    const prefersReduced =
      typeof window.matchMedia === 'function' &&
      window.matchMedia('(prefers-reduced-motion: reduce)').matches;

    if (prefersReduced) {
      el.style.setProperty('--cam-p', '0.5');
      el.style.setProperty('--cam-x', '0');
      el.style.setProperty('--cam-y', '0');
      return;
    }

    const isCoarse =
      typeof window.matchMedia === 'function' &&
      window.matchMedia('(pointer: coarse)').matches;

    let visible = true;
    let rafScroll = 0;

    const syncScroll = () => {
      rafScroll = 0;
      if (!visible) return;
      const rect = el.getBoundingClientRect();
      const p = computeScrollProgress(rect.top, rect.height, window.innerHeight);
      el.style.setProperty('--cam-p', p.toFixed(4));
    };

    const scheduleScroll = () => {
      if (!visible || rafScroll) return;
      rafScroll = requestAnimationFrame(syncScroll);
    };

    let io: IntersectionObserver | undefined;
    if (typeof IntersectionObserver !== 'undefined') {
      io = new IntersectionObserver(
        (entries) => {
          visible = entries.some((entry) => entry.isIntersecting);
          if (visible) scheduleScroll();
        },
        { rootMargin: '160px 0px 160px 0px' },
      );
      io.observe(el);
    }

    window.addEventListener('scroll', scheduleScroll, { passive: true });
    window.addEventListener('resize', scheduleScroll, { passive: true });
    syncScroll();

    let rafPointer = 0;
    let targetX = 0;
    let targetY = 0;
    let curX = 0;
    let curY = 0;

    const tickPointer = () => {
      curX += (targetX - curX) * 0.14;
      curY += (targetY - curY) * 0.14;
      el.style.setProperty('--cam-x', curX.toFixed(4));
      el.style.setProperty('--cam-y', curY.toFixed(4));
      if (Math.abs(targetX - curX) > 0.002 || Math.abs(targetY - curY) > 0.002) {
        rafPointer = requestAnimationFrame(tickPointer);
      } else {
        rafPointer = 0;
      }
    };

    const onPointerMove = (e: PointerEvent) => {
      if (!visible || e.pointerType === 'touch') return;
      const rect = el.getBoundingClientRect();
      const tilt = computePointerTilt(e.clientX, e.clientY, rect);
      targetX = tilt.x;
      targetY = tilt.y;
      if (!rafPointer) rafPointer = requestAnimationFrame(tickPointer);
    };

    const onPointerLeave = () => {
      targetX = 0;
      targetY = 0;
      if (!rafPointer) rafPointer = requestAnimationFrame(tickPointer);
    };

    if (enablePointer && !isCoarse) {
      el.addEventListener('pointermove', onPointerMove, { passive: true });
      el.addEventListener('pointerleave', onPointerLeave, { passive: true });
    }

    return () => {
      io?.disconnect();
      window.removeEventListener('scroll', scheduleScroll);
      window.removeEventListener('resize', scheduleScroll);
      if (enablePointer && !isCoarse) {
        el.removeEventListener('pointermove', onPointerMove);
        el.removeEventListener('pointerleave', onPointerLeave);
      }
      if (rafScroll) cancelAnimationFrame(rafScroll);
      if (rafPointer) cancelAnimationFrame(rafPointer);
    };
  }, [enablePointer]);

  return ref;
}
