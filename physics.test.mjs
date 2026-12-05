import test from 'node:test';
import assert from 'node:assert/strict';
import * as PH from '../physics.js';

const close = (a, b, eps = 1e-6) => assert.ok(Math.abs(a - b) < eps, `${a} ≉ ${b}`);

test('lei de Ohm: série e paralelo', () => {
  const s = PH.circuit(12, 20, 40, 'serie'); close(s.Req, 60); close(s.I, 0.2); close(s.V1 + s.V2, 12);
  const p = PH.circuit(12, 20, 20, 'paralelo'); close(p.Req, 10); close(p.I, 1.2); close(p.I1 + p.I2, p.I);
});
test('cinemática inversa volta ao ponto pedido', () => {
  const sol = PH.ik2(100, 80, 120, 50); const f = PH.fk2(100, 80, sol.t1, sol.t2);
  close(f.x, 120, 1e-6); close(f.y, 50, 1e-6);
  assert.equal(PH.ik2(100, 80, 400, 0), null);
});
test('projétil a 45° tem alcance v²/g', () => { const r = PH.projectile(20, 45, 9.81); close(r.range, 400 / 9.81, 1e-9); });
test('ponto de orvalho com 100% de umidade é a própria temperatura', () => { close(PH.dewPoint(25, 100), 25, 1e-9); assert.ok(PH.dewPoint(25, 50) < 15); });
test('órbita conserva energia (Verlet)', () => {
  const GM = 2e5, s = { x: 140, y: 0, vx: 0, vy: Math.sqrt(GM / 140) * 0.9 }; const E0 = PH.orbitEnergy(s, GM);
  for (let i = 0; i < 20000; i++) PH.orbitStep(s, GM, 0.001);
  assert.ok(Math.abs((PH.orbitEnergy(s, GM) - E0) / E0) < 1e-3);
});
test('colisão elástica conserva momento e energia', () => {
  const r = PH.elastic1D(2, 3, 1, -1);
  close(2 * 3 + 1 * -1, 2 * r.v1 + 1 * r.v2); close(0.5 * 2 * 9 + 0.5 * 1, 0.5 * 2 * r.v1 ** 2 + 0.5 * r.v2 ** 2);
});
test('dupla fenda: máximo central = 1', () => { close(PH.doubleSlit(0, 6, 1.2, 0.55, 1e6), 1); });
test('gravidade diminui com a altitude', () => { assert.ok(PH.gravityAt(400000) < PH.G0); close(PH.gravityAt(0), PH.G0); });
test('portas lógicas e somador', () => {
  assert.equal(PH.GATES.XOR(1, 1), 0); assert.equal(PH.GATES.NAND(1, 1), 0);
  assert.deepEqual(PH.fullAdder(1, 1, 1), { sum: 1, carry: 1 });
});
test('rede neural aprende o XOR (perda cai)', () => {
  const n = PH.makeMLP(8, 3), data = PH.dataset('xor', 200);
  const first = PH.mlpTrain(n, data, 0.05); let last = first;
  for (let e = 0; e < 150; e++) last = PH.mlpTrain(n, data, 0.05);
  assert.ok(last < first * 0.6, `perda ${first} → ${last}`);
});
