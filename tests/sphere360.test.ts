// Testes matemáticos da projeção esférica 360° e configuração dos 4 ambientes Cinema 360°. Rodar: npm test
import { test } from 'node:test';
import assert from 'node:assert/strict';
import { readFileSync } from 'node:fs';
import {
  CINEMA_ROOMS,
  clampFov,
  clampPitch,
  normalizeYaw,
  projectSphericalToScreen,
  shortestAngleDelta,
} from '../src/utils/sphere360.ts';

test('normalizeYaw, clampPitch, clampFov e shortestAngleDelta mantêm invariantes', () => {
  assert.ok(Math.abs(normalizeYaw(370) - 10) < 1e-6);
  assert.ok(Math.abs(normalizeYaw(-190) - 170) < 1e-6);
  assert.equal(normalizeYaw(Number.NaN), 0);

  assert.equal(clampPitch(60), 38);
  assert.equal(clampPitch(-80), -38);
  assert.equal(clampPitch(12), 12);

  assert.equal(clampFov(20), 52);
  assert.equal(clampFov(130), 96);
  assert.equal(clampFov(75), 75);

  assert.ok(Math.abs(shortestAngleDelta(175, -175) - 10) < 1e-6);
  assert.ok(Math.abs(shortestAngleDelta(-175, 175) - -10) < 1e-6);
});

test('projectSphericalToScreen projeta ponto central no centro e oculta ponto atrás da câmera', () => {
  const center = projectSphericalToScreen(0, 0, { yaw: 0, pitch: 0, fov: 75 }, 1000, 500);
  assert.equal(center.visible, true);
  assert.ok(Math.abs(center.x - 500) < 1, `esperado x=500, veio ${center.x}`);
  assert.ok(Math.abs(center.y - 250) < 1, `esperado y=250, veio ${center.y}`);

  const right = projectSphericalToScreen(20, 0, { yaw: 0, pitch: 0, fov: 75 }, 1000, 500);
  assert.equal(right.visible, true);
  assert.ok(right.x > 500, 'ponto à direita deve ter x > 500');

  const behind = projectSphericalToScreen(180, 0, { yaw: 0, pitch: 0, fov: 75 }, 1000, 500);
  assert.equal(behind.visible, false);

  const zeroBox = projectSphericalToScreen(0, 0, { yaw: 0, pitch: 0, fov: 75 }, 0, 0);
  assert.equal(zeroBox.visible, false);
});

test('CINEMA_ROOMS define os 4 ambientes 360° com panoramas e hotspots sem usar "fiado"', () => {
  assert.equal(CINEMA_ROOMS.length, 4);
  const ids = CINEMA_ROOMS.map((r) => r.id);
  assert.deepEqual(ids, ['balcao', 'estoque', 'lanchonete', 'escritorio']);
  for (const room of CINEMA_ROOMS) {
    assert.ok(room.pano.startsWith('img/pano-') && room.pano.endsWith('-360.webp'));
    assert.ok(room.hotspots.length >= 2, `${room.id} precisa de pelo menos 2 hotspots`);
    const visibleText = [
      room.name,
      room.shortName,
      room.tagline,
      ...room.hotspots.flatMap((h) => [h.title, h.subtitle, h.description, h.screenAlt]),
    ].join(' ');
    assert.doesNotMatch(visibleText, /\bfiado\b/i, `${room.id} não pode conter texto visível "fiado"`);
  }
});

test('shader WebGL 360° é compatível com texturas NPOT no mobile (CLAMP_TO_EDGE + fract)', () => {
  const src = readFileSync('src/components/360/CinemaPanorama360.tsx', 'utf8');
  assert.doesNotMatch(src, /TEXTURE_WRAP_S,\s*gl\.REPEAT/, 'gl.REPEAT em WebGL1 quebra texturas NPOT (1280x640)');
  assert.match(src, /TEXTURE_WRAP_S,\s*gl\.CLAMP_TO_EDGE/);
  assert.match(src, /fract\(lon\s*\/\s*TWO_PI/);
});

test('CinemaPanorama360 usa wheel não-passivo, guarda contra corrida de carregamento e acessibilidade de hotspots', () => {
  const src = readFileSync('src/components/360/CinemaPanorama360.tsx', 'utf8');
  assert.doesNotMatch(src, /onWheel=\{/, 'React onWheel é passivo e gera erro no Chrome ao chamar preventDefault');
  assert.match(src, /addEventListener\('wheel',\s*onWheel,\s*\{\s*passive:\s*false\s*\}\)/);
  assert.match(src, /loadToken|loadedSrc/, 'deve descartar imagem antiga se o usuário trocar de ambiente rápido');
  assert.match(src, /btn\.tabIndex\s*=/, 'hotspots fora da tela não devem entrar na ordem do Tab');
  assert.match(src, /ArrowLeft/);
});

test('modais empilhados (Cinema 360° + Lightbox) compartilham trava de scroll e coordenam Escape', async () => {
  const showroom = readFileSync('src/components/360/CinemaShowroom360.tsx', 'utf8');
  const lightbox = readFileSync('src/components/ui/Lightbox.tsx', 'utf8');
  const css = readFileSync('src/styles/immersive3d.css', 'utf8');
  assert.match(showroom, /acquireBodyScrollLock/);
  assert.match(lightbox, /acquireBodyScrollLock/);
  assert.match(showroom, /hasChildModal/);
  assert.match(css, /\.mx-cinema-room-badge\s*>\s*div\s*>\s*span/);
  assert.match(css, /max-height:\s*calc\(100%\s*-\s*86px\)/);

  const { createBodyScrollLockManager } = await import('../src/utils/scrollLock.ts');
  const fakeBody = { style: { overflow: '' } };
  const mgr = createBodyScrollLockManager(fakeBody);
  const rel1 = mgr.acquire();
  assert.equal(fakeBody.style.overflow, 'hidden');
  const rel2 = mgr.acquire();
  assert.equal(fakeBody.style.overflow, 'hidden');
  // Mesmo se o primeiro modal desmontar antes do segundo, o scroll só volta ao normal quando ambos fecham!
  rel1();
  assert.equal(fakeBody.style.overflow, 'hidden');
  rel2();
  assert.equal(fakeBody.style.overflow, '');
  // Chamadas extras são idempotentes
  rel2();
  assert.equal(fakeBody.style.overflow, '');
});
