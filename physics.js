/* Funções físicas puras (sem DOM) — usadas pelos simuladores e pelos testes automatizados */
export const G0 = 9.81;
export const R_EARTH = 6.371e6;

/** Circuito com dois resistores: série ou paralelo. Retorna resistência equivalente, corrente e potência. */
export function circuit(V, R1, R2, mode = 'serie') {
  const Req = mode === 'serie' ? R1 + R2 : (R1 * R2) / (R1 + R2);
  const I = V / Req;
  const I1 = mode === 'serie' ? I : V / R1, I2 = mode === 'serie' ? I : V / R2;
  const V1 = mode === 'serie' ? I * R1 : V, V2 = mode === 'serie' ? I * R2 : V;
  return { Req, I, P: V * I, I1, I2, V1, V2 };
}

/** Cinemática inversa de braço com 2 segmentos. Retorna ângulos (rad) ou null se fora do alcance. */
export function ik2(L1, L2, x, y) {
  const d2 = x * x + y * y, d = Math.sqrt(d2);
  if (d > L1 + L2 || d < Math.abs(L1 - L2)) return null;
  const c2 = (d2 - L1 * L1 - L2 * L2) / (2 * L1 * L2);
  const t2 = Math.acos(Math.max(-1, Math.min(1, c2)));
  const t1 = Math.atan2(y, x) - Math.atan2(L2 * Math.sin(t2), L1 + L2 * Math.cos(t2));
  return { t1, t2 };
}
export function fk2(L1, L2, t1, t2) {
  return { x: L1 * Math.cos(t1) + L2 * Math.cos(t1 + t2), y: L1 * Math.sin(t1) + L2 * Math.sin(t1 + t2) };
}

/** Ponto de orvalho (fórmula de Magnus), °C */
export function dewPoint(T, RH) {
  const a = 17.62, b = 243.12, g = Math.log(Math.max(RH, 1) / 100) + (a * T) / (b + T);
  return (b * g) / (a - g);
}

/** Lançamento oblíquo sem resistência do ar */
export function projectile(v, angleDeg, g = G0) {
  const a = angleDeg * Math.PI / 180;
  return { range: v * v * Math.sin(2 * a) / g, hmax: Math.pow(v * Math.sin(a), 2) / (2 * g), time: 2 * v * Math.sin(a) / g };
}

/** Gravidade em função da altitude */
export const gravityAt = h => G0 * Math.pow(R_EARTH / (R_EARTH + h), 2);
/** Densidade do ar (modelo exponencial simples), kg/m³ */
export const airDensity = h => 1.225 * Math.exp(-Math.max(0, h) / 8500);

/** Energia mecânica de um pêndulo simples (massa 1 kg) */
export function pendulumEnergy(L, theta, omega, g = G0) {
  const KE = 0.5 * Math.pow(L * omega, 2), PE = g * L * (1 - Math.cos(theta));
  return { KE, PE, E: KE + PE };
}

/** Passo de integração Verlet (velocidade) para um corpo em órbita de uma massa central GM na origem */
export function orbitStep(s, GM, dt) {
  const r = Math.hypot(s.x, s.y), a = -GM / (r * r * r);
  const ax = a * s.x, ay = a * s.y;
  s.vx += ax * dt * 0.5; s.vy += ay * dt * 0.5;
  s.x += s.vx * dt; s.y += s.vy * dt;
  const r2 = Math.hypot(s.x, s.y), a2 = -GM / (r2 * r2 * r2);
  s.vx += a2 * s.x * dt * 0.5; s.vy += a2 * s.y * dt * 0.5;
  return s;
}
export const orbitEnergy = (s, GM) => 0.5 * (s.vx * s.vx + s.vy * s.vy) - GM / Math.hypot(s.x, s.y);

/** Colisão elástica 1D */
export function elastic1D(m1, v1, m2, v2) {
  return { v1: ((m1 - m2) * v1 + 2 * m2 * v2) / (m1 + m2), v2: ((m2 - m1) * v2 + 2 * m1 * v1) / (m1 + m2) };
}

/** Intensidade da dupla fenda (Fraunhofer): y na tela, d separação, a largura, lambda, L distância */
export function doubleSlit(y, d, a, lambda, L) {
  const s = y / Math.sqrt(y * y + L * L);
  const beta = Math.PI * a * s / lambda, alpha = Math.PI * d * s / lambda;
  const sinc = beta === 0 ? 1 : Math.sin(beta) / beta;
  return Math.pow(Math.cos(alpha), 2) * sinc * sinc;
}

/** Rede neural MLP mínima (2 → H → H → 1, tanh/sigmoide) treinada com SGD */
export function makeMLP(H = 8, seed = 1) {
  let s = seed; const rnd = () => { s = (s * 16807) % 2147483647; return (s / 2147483647) * 2 - 1; };
  const W = (r, c) => Array.from({ length: r }, () => Array.from({ length: c }, () => rnd() * Math.sqrt(1 / c)));
  return { H, W1: W(H, 2), b1: Array(H).fill(0), W2: W(H, H), b2: Array(H).fill(0), W3: W(1, H)[0], b3: 0 };
}
const sig = x => 1 / (1 + Math.exp(-x));
export function mlpForward(n, x, y) {
  const h1 = n.W1.map((w, i) => Math.tanh(w[0] * x + w[1] * y + n.b1[i]));
  const h2 = n.W2.map((w, i) => Math.tanh(w.reduce((acc, wj, j) => acc + wj * h1[j], n.b2[i])));
  const o = sig(n.W3.reduce((acc, w, j) => acc + w * h2[j], n.b3));
  return { h1, h2, o };
}
export function mlpTrain(n, data, lr = 0.05) {
  let loss = 0;
  for (const [x, y, t] of data) {
    const { h1, h2, o } = mlpForward(n, x, y);
    loss += -(t * Math.log(o + 1e-9) + (1 - t) * Math.log(1 - o + 1e-9));
    const dO = o - t;
    const d2 = h2.map((h, j) => dO * n.W3[j] * (1 - h * h));
    const d1 = h1.map((h, k) => d2.reduce((acc, d, j) => acc + d * n.W2[j][k], 0) * (1 - h * h));
    for (let j = 0; j < n.H; j++) n.W3[j] -= lr * dO * h2[j];
    n.b3 -= lr * dO;
    for (let j = 0; j < n.H; j++) { for (let k = 0; k < n.H; k++) n.W2[j][k] -= lr * d2[j] * h1[k]; n.b2[j] -= lr * d2[j]; }
    for (let k = 0; k < n.H; k++) { n.W1[k][0] -= lr * d1[k] * x; n.W1[k][1] -= lr * d1[k] * y; n.b1[k] -= lr * d1[k]; }
  }
  return loss / data.length;
}
export function dataset(kind, N = 200, seed = 7) {
  let s = seed; const r = () => { s = (s * 16807) % 2147483647; return s / 2147483647; };
  const out = [];
  for (let i = 0; i < N; i++) {
    if (kind === 'xor') { const x = r() * 2 - 1, y = r() * 2 - 1; out.push([x, y, (x * y > 0) ? 1 : 0]); }
    else if (kind === 'circulos') { const t = r() * Math.PI * 2, c = i % 2, rad = c ? 0.25 + r() * 0.2 : 0.65 + r() * 0.25; out.push([Math.cos(t) * rad, Math.sin(t) * rad, c]); }
    else { const c = i % 2, k = r(), t = k * 3.2 * Math.PI + c * Math.PI, rad = 0.1 + k * 0.85; out.push([Math.cos(t) * rad + (r() - 0.5) * 0.08, Math.sin(t) * rad + (r() - 0.5) * 0.08, c]); }
  }
  return out;
}

/** Portas lógicas */
export const GATES = {
  AND: (a, b) => a & b, OR: (a, b) => a | b, XOR: (a, b) => a ^ b,
  NAND: (a, b) => 1 - (a & b), NOR: (a, b) => 1 - (a | b), XNOR: (a, b) => 1 - (a ^ b),
};
export const halfAdder = (a, b) => ({ sum: a ^ b, carry: a & b });
export const fullAdder = (a, b, c) => { const s1 = a ^ b; return { sum: s1 ^ c, carry: (a & b) | (s1 & c) }; };
