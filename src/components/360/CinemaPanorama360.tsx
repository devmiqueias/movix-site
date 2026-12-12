import { useEffect, useRef, useState } from 'react';
import {
  CINEMA_ROOMS,
  clampFov,
  clampPitch,
  normalizeYaw,
  projectSphericalToScreen,
  type Camera360State,
  type CinemaRoom,
  type SpatialHotspot,
} from '../../utils/sphere360';

interface CinemaPanorama360Props {
  room: CinemaRoom;
  mode: 'ambient' | 'interactive';
  enableWheelZoom?: boolean;
  fovOverride?: number;
  onFovChange?: (fov: number) => void;
  onYawChange?: (yaw: number) => void;
  activeHotspotId?: string | null;
  onSelectHotspot?: (hotspot: SpatialHotspot) => void;
  onFirstInteract?: () => void;
  className?: string;
}

const VERT_SRC = `
attribute vec2 aPos;
varying vec2 vUv;
void main() {
  vUv = aPos * 0.5 + 0.5;
  gl_Position = vec4(aPos, 0.0, 1.0);
}
`;

const FRAG_SRC = `
#ifdef GL_FRAGMENT_PRECISION_HIGH
precision highp float;
#else
precision mediump float;
#endif
varying vec2 vUv;
uniform sampler2D uTexA;
uniform sampler2D uTexB;
uniform float uMix;
uniform float uYaw;
uniform float uPitch;
uniform float uFov;
uniform float uAspect;

const float PI = 3.14159265359;
const float TWO_PI = 6.28318530718;

vec2 dirToEquirect(vec3 d) {
  float lon = atan(d.x, d.z);
  float lat = asin(clamp(d.y, -1.0, 1.0));
  return vec2(fract(lon / TWO_PI + 0.5), clamp(0.5 - lat / PI, 0.001, 0.999));
}

void main() {
  vec2 ndc = vUv * 2.0 - 1.0;
  float tanHalf = tan(uFov * 0.5);

  vec3 forward = vec3(
    cos(uPitch) * sin(uYaw),
    sin(uPitch),
    cos(uPitch) * cos(uYaw)
  );
  vec3 right = vec3(cos(uYaw), 0.0, -sin(uYaw));
  vec3 up = cross(forward, right);

  vec3 ray = normalize(forward + right * (ndc.x * tanHalf * uAspect) + up * (ndc.y * tanHalf));
  vec2 uv = dirToEquirect(ray);

  vec4 colA = texture2D(uTexA, uv);
  vec4 colB = texture2D(uTexB, uv);
  vec3 color = mix(colA.rgb, colB.rgb, uMix);
  gl_FragColor = vec4(color, 1.0);
}
`;

function compileShader(gl: WebGLRenderingContext, type: number, src: string): WebGLShader | null {
  const sh = gl.createShader(type);
  if (!sh) return null;
  gl.shaderSource(sh, src);
  gl.compileShader(sh);
  if (!gl.getShaderParameter(sh, gl.COMPILE_STATUS)) {
    gl.deleteShader(sh);
    return null;
  }
  return sh;
}

function createProgram(gl: WebGLRenderingContext): WebGLProgram | null {
  const vs = compileShader(gl, gl.VERTEX_SHADER, VERT_SRC);
  const fs = compileShader(gl, gl.FRAGMENT_SHADER, FRAG_SRC);
  if (!vs || !fs) return null;
  const prog = gl.createProgram();
  if (!prog) return null;
  gl.attachShader(prog, vs);
  gl.attachShader(prog, fs);
  gl.linkProgram(prog);
  gl.deleteShader(vs);
  gl.deleteShader(fs);
  if (!gl.getProgramParameter(prog, gl.LINK_STATUS)) {
    gl.deleteProgram(prog);
    return null;
  }
  return prog;
}

function configureTexture(gl: WebGLRenderingContext, tex: WebGLTexture, img: HTMLImageElement) {
  gl.bindTexture(gl.TEXTURE_2D, tex);
  gl.pixelStorei(gl.UNPACK_FLIP_Y_WEBGL, 0);
  // WebGL 1 exige CLAMP_TO_EDGE em texturas NPOT (ex.: 1280x640 no mobile); o wrap horizontal é feito via fract() no shader.
  gl.texParameteri(gl.TEXTURE_2D, gl.TEXTURE_WRAP_S, gl.CLAMP_TO_EDGE);
  gl.texParameteri(gl.TEXTURE_2D, gl.TEXTURE_WRAP_T, gl.CLAMP_TO_EDGE);
  gl.texParameteri(gl.TEXTURE_2D, gl.TEXTURE_MIN_FILTER, gl.LINEAR);
  gl.texParameteri(gl.TEXTURE_2D, gl.TEXTURE_MAG_FILTER, gl.LINEAR);
  gl.texImage2D(gl.TEXTURE_2D, 0, gl.RGBA, gl.RGBA, gl.UNSIGNED_BYTE, img);
}

/**
 * Motor Esférico 360° em WebGL puro (~4 KB): projeção equiretangular exata por pixel,
 * voo cinematográfico com crossfade duplo entre ambientes, inércia física ao arrastar,
 * deriva sutil de câmera, projeção de hotspots 3D acessível e fallback panorâmico 2D.
 */
export function CinemaPanorama360({
  room,
  mode,
  enableWheelZoom = false,
  fovOverride,
  onFovChange,
  onYawChange,
  activeHotspotId,
  onSelectHotspot,
  onFirstInteract,
  className = '',
}: CinemaPanorama360Props) {
  const wrapRef = useRef<HTMLDivElement | null>(null);
  const canvasRef = useRef<HTMLCanvasElement | null>(null);
  const fallbackImgRef = useRef<HTMLImageElement | null>(null);
  const hotspotRefs = useRef<Record<string, HTMLButtonElement | null>>({});
  const [webglReady, setWebglReady] = useState(true);
  const [dragging, setDragging] = useState(false);

  const camRef = useRef<Camera360State>({
    yaw: room.initialYaw,
    pitch: room.initialPitch,
    fov: mode === 'ambient' ? 78 : 74,
  });
  const velRef = useRef({ yaw: 0, pitch: 0 });
  const targetFovRef = useRef(mode === 'ambient' ? 78 : 74);
  const dragRef = useRef({ active: false, lastX: 0, lastY: 0, moved: false, pointerId: -1 });
  const ambientPointerRef = useRef({ x: 0, y: 0 });
  const transitionRef = useRef({ active: false, start: 0, duration: 680 });
  const roomRef = useRef<CinemaRoom>(room);
  const activeHotspotRef = useRef<string | null | undefined>(activeHotspotId);
  const onYawChangeRef = useRef(onYawChange);
  const onFovChangeRef = useRef(onFovChange);
  const onFirstInteractRef = useRef(onFirstInteract);
  const interactedRef = useRef(false);

  roomRef.current = room;
  activeHotspotRef.current = activeHotspotId;
  onYawChangeRef.current = onYawChange;
  onFovChangeRef.current = onFovChange;
  onFirstInteractRef.current = onFirstInteract;

  const syncHotspotsDom = (wrap: HTMLDivElement, projCam: Camera360State) => {
    const w = wrap.clientWidth;
    const h = wrap.clientHeight;
    for (const hs of roomRef.current.hotspots) {
      const btn = hotspotRefs.current[hs.id];
      if (!btn) continue;
      const pt = projectSphericalToScreen(hs.yaw, hs.pitch, projCam, w, h);
      if (pt.visible) {
        btn.style.visibility = 'visible';
        btn.style.opacity = '1';
        btn.style.pointerEvents = 'auto';
        btn.tabIndex = 0;
        btn.setAttribute('aria-hidden', 'false');
        btn.style.transform = `translate3d(${pt.x.toFixed(1)}px, ${pt.y.toFixed(1)}px, 0) translate(-50%, -50%)`;
      } else {
        btn.style.visibility = 'hidden';
        btn.style.opacity = '0';
        btn.style.pointerEvents = 'none';
        btn.tabIndex = -1;
        btn.setAttribute('aria-hidden', 'true');
      }
    }
  };

  // Atualiza FOV externo (botões + / -)
  useEffect(() => {
    if (typeof fovOverride === 'number') {
      targetFovRef.current = clampFov(fovOverride);
    }
  }, [fovOverride]);

  // Listener nativo de wheel não-passivo somente quando zoom por roda está ativo (tela cheia)
  useEffect(() => {
    const wrap = wrapRef.current;
    if (!wrap || !enableWheelZoom || mode !== 'interactive') return;
    const onWheel = (e: WheelEvent) => {
      e.preventDefault();
      const next = clampFov(targetFovRef.current + e.deltaY * 0.04);
      targetFovRef.current = next;
      onFovChangeRef.current?.(Math.round(next));
    };
    wrap.addEventListener('wheel', onWheel, { passive: false });
    return () => wrap.removeEventListener('wheel', onWheel);
  }, [enableWheelZoom, mode]);

  // Gerenciador de texturas + ciclo WebGL
  const glStateRef = useRef<{
    gl: WebGLRenderingContext;
    texA: WebGLTexture;
    texB: WebGLTexture;
    loadedSrc: string;
    loadToken: number;
    cache: Map<string, HTMLImageElement>;
    swapTo: (src: string, animate: boolean) => void;
  } | null>(null);

  useEffect(() => {
    const canvas = canvasRef.current;
    const wrap = wrapRef.current;
    if (!canvas || !wrap || typeof window === 'undefined') return;

    const gl =
      (canvas.getContext('webgl', { antialias: true, powerPreference: 'high-performance' }) as WebGLRenderingContext | null) ||
      (canvas.getContext('experimental-webgl') as WebGLRenderingContext | null);

    if (!gl) {
      setWebglReady(false);
      return;
    }

    const prog = createProgram(gl);
    if (!prog) {
      setWebglReady(false);
      return;
    }

    gl.useProgram(prog);
    const buf = gl.createBuffer();
    gl.bindBuffer(gl.ARRAY_BUFFER, buf);
    gl.bufferData(
      gl.ARRAY_BUFFER,
      new Float32Array([-1, -1, 1, -1, -1, 1, -1, 1, 1, -1, 1, 1]),
      gl.STATIC_DRAW,
    );
    const aPos = gl.getAttribLocation(prog, 'aPos');
    gl.enableVertexAttribArray(aPos);
    gl.vertexAttribPointer(aPos, 2, gl.FLOAT, false, 0, 0);

    const uTexA = gl.getUniformLocation(prog, 'uTexA');
    const uTexB = gl.getUniformLocation(prog, 'uTexB');
    const uMix = gl.getUniformLocation(prog, 'uMix');
    const uYaw = gl.getUniformLocation(prog, 'uYaw');
    const uPitch = gl.getUniformLocation(prog, 'uPitch');
    const uFov = gl.getUniformLocation(prog, 'uFov');
    const uAspect = gl.getUniformLocation(prog, 'uAspect');

    const texA = gl.createTexture()!;
    const texB = gl.createTexture()!;
    const initBlank = (tex: WebGLTexture) => {
      gl.bindTexture(gl.TEXTURE_2D, tex);
      gl.texImage2D(
        gl.TEXTURE_2D,
        0,
        gl.RGBA,
        1,
        1,
        0,
        gl.RGBA,
        gl.UNSIGNED_BYTE,
        new Uint8Array([16, 16, 15, 255]),
      );
    };
    initBlank(texA);
    initBlank(texB);

    const cache = new Map<string, HTMLImageElement>();
    const pickSrc = (r: CinemaRoom) => (window.innerWidth < 768 ? r.panoMobile : r.pano);

    const loadImage = (src: string, onDone: (img: HTMLImageElement) => void) => {
      const hit = cache.get(src);
      if (hit && hit.complete && hit.naturalWidth > 0) {
        onDone(hit);
        return;
      }
      const img = new Image();
      img.decoding = 'async';
      img.onload = () => {
        cache.set(src, img);
        onDone(img);
      };
      img.src = src;
    };

    let currentImg: HTMLImageElement | null = null;
    let disposed = false;

    const stateObj = {
      gl,
      texA,
      texB,
      loadedSrc: pickSrc(roomRef.current),
      loadToken: 0,
      cache,
      swapTo(src: string, animate: boolean) {
        stateObj.loadToken += 1;
        const token = stateObj.loadToken;
        loadImage(src, (nextImg) => {
          // Descarta imagem atrasada se o usuário já trocou para outro ambiente
          if (disposed || token !== stateObj.loadToken || src !== stateObj.loadedSrc) return;
          if (!currentImg || !animate) {
            configureTexture(gl, texA, nextImg);
            configureTexture(gl, texB, nextImg);
            currentImg = nextImg;
            transitionRef.current.active = false;
          } else {
            configureTexture(gl, texA, currentImg);
            configureTexture(gl, texB, nextImg);
            currentImg = nextImg;
            transitionRef.current = { active: true, start: performance.now(), duration: 680 };
          }
        });
      },
    };
    glStateRef.current = stateObj;

    stateObj.swapTo(stateObj.loadedSrc, false);
    let preloadTimer = 0;
    if (mode === 'interactive') {
      preloadTimer = window.setTimeout(() => {
        if (disposed) return;
        CINEMA_ROOMS.forEach((r) => {
          const s = pickSrc(r);
          if (!cache.has(s)) {
            const img = new Image();
            img.decoding = 'async';
            img.onload = () => cache.set(s, img);
            img.src = s;
          }
        });
      }, 900);
    }

    const prefersReduced =
      typeof window.matchMedia === 'function' &&
      window.matchMedia('(prefers-reduced-motion: reduce)').matches;

    let visible = true;
    let io: IntersectionObserver | undefined;
    if (typeof IntersectionObserver !== 'undefined') {
      io = new IntersectionObserver(
        (entries) => {
          visible = entries.some((e) => e.isIntersecting);
        },
        { rootMargin: '120px 0px 120px 0px' },
      );
      io.observe(wrap);
    }

    const onContextLost = (e: Event) => {
      e.preventDefault();
      setWebglReady(false);
    };
    canvas.addEventListener('webglcontextlost', onContextLost);

    const resize = () => {
      const dpr = Math.min(window.devicePixelRatio || 1, mode === 'ambient' ? 1.5 : 2);
      const w = Math.max(1, Math.floor(wrap.clientWidth * dpr));
      const h = Math.max(1, Math.floor(wrap.clientHeight * dpr));
      if (canvas.width !== w || canvas.height !== h) {
        canvas.width = w;
        canvas.height = h;
        gl.viewport(0, 0, w, h);
      }
    };
    resize();
    const ro = typeof ResizeObserver !== 'undefined' ? new ResizeObserver(resize) : null;
    ro?.observe(wrap);

    let raf = 0;
    let lastTs = performance.now();
    let lastYawEmit = -999;

    const frame = (now: number) => {
      raf = requestAnimationFrame(frame);
      if (!visible) {
        lastTs = now;
        return;
      }

      const dt = Math.min(0.05, Math.max(0.001, (now - lastTs) / 1000));
      lastTs = now;

      const cam = camRef.current;
      const vel = velRef.current;
      const tr = transitionRef.current;

      let mix = 1.0;
      let flyFovOffset = 0;

      if (tr.active && !prefersReduced) {
        const raw = Math.min(1, (now - tr.start) / tr.duration);
        mix = raw < 0.5 ? 4 * raw * raw * raw : 1 - Math.pow(-2 * raw + 2, 3) / 2;
        flyFovOffset = -Math.sin(raw * Math.PI) * 11;
        if (raw >= 1) tr.active = false;
      }

      if (mode === 'ambient') {
        if (!prefersReduced) {
          cam.yaw = normalizeYaw(cam.yaw + dt * 2.1);
          const targetPitch = roomRef.current.initialPitch - ambientPointerRef.current.y * 4.5;
          cam.pitch += (clampPitch(targetPitch) - cam.pitch) * 0.06;
        }
      } else {
        if (!dragRef.current.active) {
          cam.yaw = normalizeYaw(cam.yaw + vel.yaw);
          cam.pitch = clampPitch(cam.pitch + vel.pitch);
          vel.yaw *= Math.pow(0.08, dt);
          vel.pitch *= Math.pow(0.08, dt);
          if (Math.abs(vel.yaw) < 0.002) vel.yaw = 0;
          if (Math.abs(vel.pitch) < 0.002) vel.pitch = 0;

          if (!prefersReduced && !activeHotspotRef.current && Math.abs(vel.yaw) < 0.02) {
            cam.yaw = normalizeYaw(cam.yaw + dt * 2.4);
          }
        }
        cam.fov += (targetFovRef.current - cam.fov) * Math.min(1, dt * 10);
      }

      const effectiveFov = clampFov(cam.fov + flyFovOffset);
      const degToRad = Math.PI / 180;
      const aspect = canvas.width / Math.max(1, canvas.height);

      gl.activeTexture(gl.TEXTURE0);
      gl.bindTexture(gl.TEXTURE_2D, texA);
      gl.uniform1i(uTexA, 0);

      gl.activeTexture(gl.TEXTURE1);
      gl.bindTexture(gl.TEXTURE_2D, texB);
      gl.uniform1i(uTexB, 1);

      gl.uniform1f(uMix, mix);
      gl.uniform1f(uYaw, cam.yaw * degToRad);
      gl.uniform1f(uPitch, cam.pitch * degToRad);
      gl.uniform1f(uFov, effectiveFov * degToRad);
      gl.uniform1f(uAspect, aspect);
      gl.drawArrays(gl.TRIANGLES, 0, 6);

      if (mode === 'interactive') {
        syncHotspotsDom(wrap, { yaw: cam.yaw, pitch: cam.pitch, fov: effectiveFov });
        const roundedYaw = Math.round(cam.yaw);
        if (Math.abs(roundedYaw - lastYawEmit) >= 2) {
          lastYawEmit = roundedYaw;
          onYawChangeRef.current?.(roundedYaw);
        }
      }
    };

    raf = requestAnimationFrame(frame);

    const onAmbientMove = (e: PointerEvent) => {
      if (mode !== 'ambient' || !visible || e.pointerType === 'touch') return;
      const rect = wrap.getBoundingClientRect();
      if (rect.width <= 0 || rect.height <= 0) return;
      ambientPointerRef.current = {
        x: ((e.clientX - rect.left) / rect.width) * 2 - 1,
        y: ((e.clientY - rect.top) / rect.height) * 2 - 1,
      };
    };

    if (mode === 'ambient') {
      window.addEventListener('pointermove', onAmbientMove, { passive: true });
    }

    return () => {
      disposed = true;
      cancelAnimationFrame(raf);
      if (preloadTimer) clearTimeout(preloadTimer);
      io?.disconnect();
      ro?.disconnect();
      canvas.removeEventListener('webglcontextlost', onContextLost);
      if (mode === 'ambient') window.removeEventListener('pointermove', onAmbientMove);
      gl.deleteTexture(texA);
      gl.deleteTexture(texB);
      gl.deleteBuffer(buf);
      gl.deleteProgram(prog);
      glStateRef.current = null;
    };
  }, [mode]);

  // Fallback panorâmico 2D (quando WebGL está indisponível): mantém hotspots clicáveis e pan horizontal
  useEffect(() => {
    if (webglReady || mode !== 'interactive') return;
    const wrap = wrapRef.current;
    if (!wrap) return;
    let raf = 0;
    const tick = () => {
      raf = requestAnimationFrame(tick);
      const cam = camRef.current;
      syncHotspotsDom(wrap, cam);
      if (fallbackImgRef.current) {
        const pctX = Math.max(0, Math.min(100, 50 + (cam.yaw / 180) * 50));
        fallbackImgRef.current.style.objectPosition = `${pctX.toFixed(1)}% 50%`;
      }
    };
    raf = requestAnimationFrame(tick);
    return () => cancelAnimationFrame(raf);
  }, [webglReady, mode, room]);

  // Troca de ambiente com voo cinematográfico (fly-through)
  useEffect(() => {
    const state = glStateRef.current;
    camRef.current.yaw = room.initialYaw;
    camRef.current.pitch = room.initialPitch;
    velRef.current = { yaw: 0, pitch: 0 };
    if (!state) return;
    const isSmall = typeof window !== 'undefined' && window.innerWidth < 768;
    const nextSrc = isSmall ? room.panoMobile : room.pano;
    if (nextSrc !== state.loadedSrc) {
      state.loadedSrc = nextSrc;
      state.swapTo(nextSrc, true);
    }
  }, [room]);

  const handlePointerDown = (e: React.PointerEvent<HTMLDivElement>) => {
    if (mode !== 'interactive' || (e.pointerType === 'mouse' && e.button !== 0)) return;
    if ((e.target as HTMLElement).closest('button, a')) return;
    dragRef.current = {
      active: true,
      lastX: e.clientX,
      lastY: e.clientY,
      moved: false,
      pointerId: e.pointerId,
    };
    velRef.current = { yaw: 0, pitch: 0 };
    e.currentTarget.setPointerCapture(e.pointerId);
    setDragging(true);
    if (!interactedRef.current) {
      interactedRef.current = true;
      onFirstInteractRef.current?.();
    }
  };

  const handlePointerMove = (e: React.PointerEvent<HTMLDivElement>) => {
    if (!dragRef.current.active || mode !== 'interactive') return;
    const dx = e.clientX - dragRef.current.lastX;
    const dy = e.clientY - dragRef.current.lastY;
    dragRef.current.lastX = e.clientX;
    dragRef.current.lastY = e.clientY;
    if (Math.abs(dx) > 2 || Math.abs(dy) > 2) dragRef.current.moved = true;

    const sensitivity = (camRef.current.fov / 75) * 0.19;
    const dYaw = -dx * sensitivity;
    const dPitch = dy * sensitivity * 0.82;

    camRef.current.yaw = normalizeYaw(camRef.current.yaw + dYaw);
    camRef.current.pitch = clampPitch(camRef.current.pitch + dPitch);
    velRef.current = { yaw: dYaw * 0.85, pitch: dPitch * 0.85 };
  };

  const handlePointerUp = (e: React.PointerEvent<HTMLDivElement>) => {
    if (!dragRef.current.active) return;
    dragRef.current.active = false;
    setDragging(false);
    try {
      e.currentTarget.releasePointerCapture(e.pointerId);
    } catch {
      /* ignore */
    }
  };

  const handleKeyDown = (e: React.KeyboardEvent<HTMLDivElement>) => {
    if (mode !== 'interactive') return;
    const stepYaw = 14;
    const stepPitch = 8;
    if (e.key === 'ArrowLeft') {
      e.preventDefault();
      camRef.current.yaw = normalizeYaw(camRef.current.yaw - stepYaw);
    } else if (e.key === 'ArrowRight') {
      e.preventDefault();
      camRef.current.yaw = normalizeYaw(camRef.current.yaw + stepYaw);
    } else if (e.key === 'ArrowUp') {
      e.preventDefault();
      camRef.current.pitch = clampPitch(camRef.current.pitch + stepPitch);
    } else if (e.key === 'ArrowDown') {
      e.preventDefault();
      camRef.current.pitch = clampPitch(camRef.current.pitch - stepPitch);
    }
  };

  const fallbackSrc =
    typeof window !== 'undefined' && window.innerWidth < 768 ? room.panoMobile : room.pano;

  return (
    <div
      ref={wrapRef}
      tabIndex={mode === 'interactive' ? 0 : undefined}
      className={`mx-pano360-wrap mx-pano360-${mode} ${dragging ? 'is-dragging' : ''} ${className}`.trim()}
      onPointerDown={handlePointerDown}
      onPointerMove={handlePointerMove}
      onPointerUp={handlePointerUp}
      onPointerCancel={handlePointerUp}
      onKeyDown={handleKeyDown}
      role={mode === 'interactive' ? 'region' : undefined}
      aria-label={
        mode === 'interactive'
          ? `Ambiente 360°: ${room.name}. Arraste ou use as setas do teclado para girar a câmera.`
          : undefined
      }
    >
      {webglReady ? (
        <canvas ref={canvasRef} className="mx-pano360-canvas" aria-hidden="true" />
      ) : (
        <img
          ref={fallbackImgRef}
          src={fallbackSrc}
          width={2048}
          height={1024}
          alt=""
          className="mx-pano360-fallback"
        />
      )}

      {mode === 'interactive' && (
        <div className="mx-pano360-hotspots" aria-label="Pontos interativos do Movix neste ambiente">
          {room.hotspots.map((hs) => {
            const isSelected = activeHotspotId === hs.id;
            return (
              <button
                key={hs.id}
                ref={(el) => {
                  hotspotRefs.current[hs.id] = el;
                }}
                type="button"
                tabIndex={-1}
                aria-hidden="true"
                className={`mx-hotspot-pin ${isSelected ? 'is-active' : ''}`}
                onClick={(e) => {
                  e.stopPropagation();
                  if (!interactedRef.current) {
                    interactedRef.current = true;
                    onFirstInteractRef.current?.();
                  }
                  onSelectHotspot?.(hs);
                }}
                aria-label={`${hs.title} (${hs.kbd})`}
              >
                <span className="mx-hotspot-pulse" aria-hidden="true" />
                <span className="mx-hotspot-dot" aria-hidden="true" />
                <span className="mx-hotspot-label">
                  <kbd>{hs.kbd}</kbd>
                  <span>{hs.title}</span>
                </span>
              </button>
            );
          })}
        </div>
      )}
    </div>
  );
}
