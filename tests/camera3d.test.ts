// Testes do motor de câmera de scroll, trava de modais e acessibilidade. Rodar: npm test
import { test } from 'node:test';
import assert from 'node:assert/strict';
import { readFileSync } from 'node:fs';
import {
  clampUnit,
  computeScrollProgress,
  computePointerTilt,
} from '../src/utils/camera3d.ts';
import { createBodyScrollLockManager } from '../src/utils/scrollLock.ts';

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

test('trava de scroll do body suporta modais empilhados sem travar a página', () => {
  const fakeBody = { style: { overflow: '' } };
  const mgr = createBodyScrollLockManager(fakeBody);
  const rel1 = mgr.acquire();
  const rel2 = mgr.acquire();
  assert.equal(fakeBody.style.overflow, 'hidden');
  rel1();
  assert.equal(fakeBody.style.overflow, 'hidden');
  rel2();
  assert.equal(fakeBody.style.overflow, '');
  rel2();
  assert.equal(fakeBody.style.overflow, '');
});

test('site.css respeita prefers-reduced-motion e resetSale devolve foco ao teclado', () => {
  const css = readFileSync('src/styles/site.css', 'utf8');
  assert.match(css, /prefers-reduced-motion:\s*reduce/);
  const tsx = readFileSync('src/components/InteractivePosSandbox.tsx', 'utf8');
  assert.match(tsx, /firstProdRef\.current\?\.focus/);
});
