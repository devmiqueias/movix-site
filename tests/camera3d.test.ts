// Testes do motor de câmera 3D e mapeamento de cenários do percurso. Rodar: npm test
import { test } from 'node:test';
import assert from 'node:assert/strict';
import { readFileSync } from 'node:fs';
import {
  clampUnit,
  computeScrollProgress,
  computePointerTilt,
  resolveTourScene,
} from '../src/utils/camera3d.ts';

test('clampUnit mantém valores finitos dentro de [0, 1] e neutraliza NaN/Infinity', () => {
  assert.equal(clampUnit(-0.5), 0);
  assert.equal(clampUnit(0), 0);
  assert.equal(clampUnit(0.42), 0.42);
  assert.equal(clampUnit(1.9), 1);
  assert.equal(clampUnit(Number.NaN), 0.5);
  assert.equal(clampUnit(Number.POSITIVE_INFINITY), 0.5);
});

test('computeScrollProgress retorna progresso suave em [0, 1] mesmo em casos extremos', () => {
  assert.equal(computeScrollProgress(900, 700, 900), 0);
  assert.equal(computeScrollProgress(-700, 700, 900), 1);
  const mid = computeScrollProgress(100, 700, 900);
  assert.ok(mid > 0.4 && mid < 0.6, `esperado ~0.5, veio ${mid}`);
  assert.equal(computeScrollProgress(0, 0, 0), 0.5);
  assert.equal(computeScrollProgress(Number.NaN, 500, 900), 0.5);
});

test('computePointerTilt normaliza cursor em [-1, 1] e trata caixa vazia', () => {
  const rect = { left: 100, top: 200, width: 400, height: 200 };
  assert.deepEqual(computePointerTilt(300, 300, rect), { x: 0, y: 0 });
  assert.deepEqual(computePointerTilt(500, 400, rect), { x: 1, y: 1 });
  assert.deepEqual(computePointerTilt(100, 200, rect), { x: -1, y: -1 });
  assert.deepEqual(computePointerTilt(999, -500, rect), { x: 1, y: -1 });
  assert.deepEqual(computePointerTilt(10, 10, { left: 0, top: 0, width: 0, height: 0 }), { x: 0, y: 0 });
});

test('resolveTourScene mapeia todas as 8 etapas do percurso para seus cenários', () => {
  assert.equal(resolveTourScene('caixa').src, 'img/cena-hero-balcao.webp');
  assert.equal(resolveTourScene('pagamento').src, 'img/cena-hero-balcao.webp');
  assert.equal(resolveTourScene('estoque').src, 'img/cena-estoque-gondola.webp');
  assert.equal(resolveTourScene('pedidos').src, 'img/cena-estoque-gondola.webp');
  assert.equal(resolveTourScene('fiado').src, 'img/cena-escritorio-dono.webp');
  assert.equal(resolveTourScene('extrato').src, 'img/cena-escritorio-dono.webp');
  assert.equal(resolveTourScene('painel').src, 'img/cena-escritorio-dono.webp');
  assert.equal(resolveTourScene('fechamento').src, 'img/cena-escritorio-dono.webp');
  assert.equal(resolveTourScene('desconhecido').src, 'img/cena-hero-balcao.webp');
});

test('CSS 3D protege reduced-motion, foco visível interno e abas de pagamento no mobile 390px', () => {
  const css = readFileSync('src/styles/immersive3d.css', 'utf8');
  assert.match(css, /\.mx-pdv3d-screen-btn:focus-visible/);
  assert.match(css, /\.mx-pdv3d-interactive-body\s+\.mx-pay-tabs/);
  const reducedBlock = css.slice(css.indexOf('prefers-reduced-motion: reduce'));
  assert.match(reducedBlock, /\.mx-hero-3d\s+\.mx-pdv3d-unit/);
  assert.match(reducedBlock, /\.mx-pdv3d-scan-beam\s*\{\s*display:\s*none;/);
});

test('resetSale no caixa interativo devolve foco ao teclado após fechar cupom', () => {
  const tsx = readFileSync('src/components/InteractivePosSandbox.tsx', 'utf8');
  assert.match(tsx, /firstProdRef\.current\?\.focus/);
});

