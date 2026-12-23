import { test } from 'node:test';
import assert from 'node:assert/strict';
import { atDepth, buildSpans, coverScale, frame, locate, mix, SCENE, SCREEN, type View } from '../src/shift/camera.ts';
import { DOOR_LENGTH, LENGTHS, MOMENTS, SHOTS, STOP_FIRST, STOPS } from '../src/shift/script.ts';
import { cartTotal, chargeTotal, orderTotal } from '../src/movix/state.ts';

const VIEWS: View[] = [
  { w: 1366, h: 650, top: 60, right: 24, bottom: 48, left: 340 },
  { w: 1440, h: 790, top: 60, right: 24, bottom: 48, left: 340 },
  { w: 1920, h: 969, top: 60, right: 24, bottom: 48, left: 380 },
  { w: 820, h: 1180, top: 60, right: 24, bottom: 48, left: 24 },
  { w: 390, h: 300, top: 0, right: 0, bottom: 0, left: 0 },
];
const inside = (cam: { x: number; y: number; s: number }, v: View) =>
  cam.x - v.w / 2 / cam.s >= -0.01 && cam.x + v.w / 2 / cam.s <= SCENE.w + 0.01 && cam.y - v.h / 2 / cam.s >= -0.01 && cam.y + v.h / 2 / cam.s <= SCENE.h + 0.01;

test('a câmera nunca mostra além da borda da foto, em nenhuma tomada, tela ou camada', () => {
  for (const v of VIEWS) for (const shot of Object.values(SHOTS)) for (const rect of [shot.rect, shot.phone]) {
    const cam = frame(rect, v);
    assert.ok(cam.s >= coverScale(v) - 1e-9);
    assert.ok(inside(cam, v), JSON.stringify([rect, v, cam]));
    for (const depth of [0.45, 0.75]) assert.ok(inside(atDepth(cam, v, depth), v));
  }
});

test('na tomada da tela, o monitor inteiro cabe ao lado da placa', () => {
  for (const v of VIEWS.slice(0, 3)) {
    const cam = frame(SHOTS.tela.rect, v);
    const left = v.w / 2 + (SCREEN.x - cam.x) * cam.s;
    const bottom = v.h / 2 + (SCREEN.y + SCREEN.h - cam.y) * cam.s;
    assert.ok(left >= v.left, `esquerda ${left}`);
    assert.ok(bottom <= v.h - v.bottom, `baixo ${bottom}`);
  }
});

test('a mistura de câmeras começa e termina nas tomadas', () => {
  const a = { x: 1, y: 2, s: 1 };
  const b = { x: 5, y: 6, s: 4 };
  assert.deepEqual(mix(a, b, 0), a);
  assert.deepEqual(mix(a, b, 1), b);
  assert.equal(mix(a, b, 0.5).s, 2);
});

test('a rolagem encontra o momento certo, começando pela porta fechada', () => {
  const spans = buildSpans(LENGTHS, DOOR_LENGTH);
  assert.equal(locate(0, spans).index, -1);
  assert.equal(locate(DOOR_LENGTH, spans).index, 0);
  spans.forEach((s, i) => assert.equal(locate((s.start + s.end) / 2, spans).index, i));
  assert.deepEqual(locate(9999, spans), { index: MOMENTS.length - 1, t: 1 });
});

const moment = (id: string) => MOMENTS.find((m) => m.id === id)!;

test('os números do roteiro são os que o Movix calcula', () => {
  assert.equal(cartTotal(moment('vender-6').state), 56.27);
  assert.equal(moment('vender-9').state.sales[0].change, 43.73);
  assert.equal(cartTotal(moment('atacado-1').state), 69.35, 'queijo 19,96 + 11 latas 49,39');
  assert.equal(cartTotal(moment('atacado-2').state), 70.24, 'queijo 19,96 + 12 latas 50,28');
  assert.equal(chargeTotal(moment('pedidos-3').state), 158);
  assert.equal(chargeTotal(moment('crediario-1').state), 58.38);
  assert.ok(moment('crediario-2').state.auth);
  assert.equal(moment('crediario-3').state.customers.find((c) => c.id === 'lucia')?.debt, 169.31);
  assert.deepEqual(moment('fechar-3').state.dialog, { kind: 'resultado', counted: 138.16, expected: 138.16 });
  assert.equal(moment('pedidos-1').state.orders.reduce((n, o) => n + orderTotal(o), 0), 429);
});

test('cada parada tem momentos, alvo e textos curtos que cabem na placa', () => {
  assert.deepEqual(STOP_FIRST.map((i) => MOMENTS[i].stop), STOPS.map((_, i) => i));
  for (const m of MOMENTS) {
    assert.ok(m.title.length <= 40, m.title);
    assert.ok(m.text.length <= 125, `${m.id}: ${m.text.length}`);
    assert.ok(m.target && m.action);
    assert.doesNotMatch(`${m.title} ${m.text}`, /fiado|·|—/i);
  }
  assert.equal(new Set(MOMENTS.map((m) => m.id)).size, MOMENTS.length);
});

test('produto esperando nunca aparece também entre os que já passaram', () => {
  for (const m of MOMENTS) assert.equal(m.props.waiting.filter((i) => m.props.passed.includes(i)).length, 0, m.id);
});
