/* CORE · os 5 módulos originais (Núcleo, Planeta, DNA, Reator, Galáxia) — preservados da v3 */
import { THREE, M, ring, ticks, glowSprite, registerScene, state, LOW, lerp, clamp, emit } from './ctx.js';

const root = new THREE.Group();

/* ===== 1 · NÚCLEO ===== */
const modNucleo = new THREE.Group();
const coreWire = new THREE.LineSegments(new THREE.WireframeGeometry(new THREE.IcosahedronGeometry(1.0, 2)), M.line(0.3));
const coreWire2 = new THREE.LineSegments(new THREE.WireframeGeometry(new THREE.IcosahedronGeometry(0.62, 1)), M.line(0.4));
const cubeMat = M.basic(0.6); cubeMat.blending = THREE.NormalBlending;
const cube = new THREE.Mesh(new THREE.BoxGeometry(0.28, 0.28, 0.28), cubeMat);
const cubeEdges = new THREE.LineSegments(new THREE.EdgesGeometry(new THREE.BoxGeometry(0.42, 0.42, 0.42)), M.line(1));
const glow = glowSprite(1.2, 0.35);
const globe = new THREE.Group();
{
  const gm = M.line(0.16);
  for (let i = 1; i < 8; i++) {
    const lat = -Math.PI / 2 + i * Math.PI / 8, l = ring(Math.cos(lat) * 1.3, gm, 96);
    l.rotation.x = Math.PI / 2; l.position.y = Math.sin(lat) * 1.3; globe.add(l);
  }
  for (let i = 0; i < 8; i++) { const l = ring(1.3, gm, 96); l.rotation.y = i * Math.PI / 8; globe.add(l); }
}
modNucleo.add(coreWire, coreWire2, cube, cubeEdges, glow, globe);
const rings = [];
function addRing(obj, speed, tx = 0, ty = 0) {
  const g = new THREE.Group(); g.add(obj); g.rotation.set(tx, ty, 0); g.userData.speed = speed; modNucleo.add(g); rings.push(g);
}
addRing(ring(1.62, M.line(0.9)), 0.25);
addRing(ticks(1.66, 120, 0.05, M.line(0.8), 10, 0.14), -0.12);
addRing(ring(1.9, M.dash(0.9, 0.18, 0.1)), 0.4);
{ const g = new THREE.Group(), m = M.line(1); for (let i = 0; i < 3; i++) g.add(ring(2.12, m, 48, Math.PI * 0.45, i * Math.PI * 2 / 3)); addRing(g, -0.55); }
addRing(ticks(2.3, 72, 0.08, M.line(0.55)), 0.18);
addRing(ring(2.45, M.dash(0.5, 0.04, 0.06)), -0.3);
addRing(ring(1.45, M.line(0.6)), 0.9, Math.PI / 2.3, 0.3);
addRing(ring(1.55, M.dash(0.7, 0.1, 0.07)), -0.7, Math.PI / 1.7, -0.5);
addRing(ring(2.0, M.line(0.35)), 0.35, Math.PI / 2, 0);
const orbMat = M.glow(1);
const orbiters = [];
for (let i = 0; i < 6; i++) {
  const s = new THREE.Sprite(orbMat); s.scale.set(0.1, 0.1, 1);
  s.userData = { r: 1.62 + (i % 3) * 0.28, speed: 0.6 + i * 0.17, phase: i * 1.1, tilt: (i - 2.5) * 0.35 };
  modNucleo.add(s); orbiters.push(s);
}

/* ===== 2 · PLANETA ===== */
const modPlaneta = new THREE.Group();
const satellites = [];
{
  const N = LOW ? 1400 : 2400, R = 1.5, ga = Math.PI * (3 - Math.sqrt(5)), pos = new Float32Array(N * 3);
  for (let i = 0; i < N; i++) {
    const y = 1 - (i / (N - 1)) * 2, r = Math.sqrt(1 - y * y), th = ga * i;
    pos[i * 3] = Math.cos(th) * r * R; pos[i * 3 + 1] = y * R; pos[i * 3 + 2] = Math.sin(th) * r * R;
  }
  const g = new THREE.BufferGeometry(); g.setAttribute('position', new THREE.BufferAttribute(pos, 3));
  modPlaneta.add(new THREE.Points(g, M.pts(0.03, 0.75)));
  modPlaneta.add(new THREE.LineSegments(new THREE.WireframeGeometry(new THREE.IcosahedronGeometry(1.46, 3)), M.line(0.07)));
  const arcMat = M.line(0.75), cities = [];
  const rp = () => { const u = Math.random() * 2 - 1, t = Math.random() * Math.PI * 2, k = Math.sqrt(1 - u * u); return new THREE.Vector3(k * Math.cos(t), u, k * Math.sin(t)).multiplyScalar(R); };
  for (let i = 0; i < 16; i++) {
    const a = rp(), b = rp(), mid = a.clone().add(b).multiplyScalar(0.5); mid.setLength(R + a.distanceTo(b) * 0.42);
    modPlaneta.add(new THREE.Line(new THREE.BufferGeometry().setFromPoints(new THREE.QuadraticBezierCurve3(a, mid, b).getPoints(48)), arcMat));
    cities.push(a, b);
  }
  modPlaneta.add(new THREE.Points(new THREE.BufferGeometry().setFromPoints(cities), M.pts(0.11, 1)));
  const atm = ring(1.85, M.dash(0.55, 0.06, 0.05)); atm.rotation.x = Math.PI / 2.2; modPlaneta.add(atm);
  for (let i = 0; i < 3; i++) {
    const orbit = new THREE.Group(); orbit.rotation.set(0.4 + i * 0.9, i * 1.3, 0);
    const r = 2.0 + i * 0.28; orbit.add(ring(r, M.line(0.22)));
    const sat = new THREE.Sprite(orbMat); sat.scale.set(0.15, 0.15, 1); sat.userData = { r, sp: 0.9 - i * 0.22, ph: i * 2 };
    orbit.add(sat); satellites.push(sat); modPlaneta.add(orbit);
  }
}

/* ===== 3 · DNA ===== */
const modDNA = new THREE.Group();
{
  const pairs = 46, A = [], B = [], rungs = [];
  for (let i = 0; i < pairs; i++) {
    const y = (i / (pairs - 1) - 0.5) * 4.2, a = i * 0.42;
    const pa = new THREE.Vector3(Math.cos(a) * 0.85, y, Math.sin(a) * 0.85), pb = new THREE.Vector3(Math.cos(a + Math.PI) * 0.85, y, Math.sin(a + Math.PI) * 0.85);
    A.push(pa); B.push(pb); rungs.push(pa, pb);
  }
  const sm = M.line(0.9);
  modDNA.add(new THREE.Line(new THREE.BufferGeometry().setFromPoints(new THREE.CatmullRomCurve3(A).getPoints(320)), sm));
  modDNA.add(new THREE.Line(new THREE.BufferGeometry().setFromPoints(new THREE.CatmullRomCurve3(B).getPoints(320)), sm));
  modDNA.add(new THREE.LineSegments(new THREE.BufferGeometry().setFromPoints(rungs), M.line(0.3)));
  modDNA.add(new THREE.Points(new THREE.BufferGeometry().setFromPoints([...A, ...B]), M.pts(0.13, 1)));
  [2.25, -2.25].forEach(y => {
    const f = ring(1.3, M.dash(0.5, 0.08, 0.06)); f.rotation.x = Math.PI / 2; f.position.y = y; modDNA.add(f);
    const tk = ticks(1.35, 60, 0.06, M.line(0.4)); tk.rotation.x = Math.PI / 2; tk.position.y = y; modDNA.add(tk);
  });
}
modDNA.rotation.z = 0.35;

/* ===== 4 · REATOR ===== */
const modReator = new THREE.Group();
const reatorLayers = [];
{
  const L = (obj, sp) => { const g = new THREE.Group(); g.add(obj); g.userData.sp = sp; modReator.add(g); reatorLayers.push(g); };
  L(ring(0.35, M.line(1)), 0);
  L(ring(0.52, M.dash(1, 0.05, 0.04)), 1.4);
  L(ring(0.64, M.line(0.9), 3), 0.7);
  const seg = new THREE.Group(), sm = M.line(0.95);
  for (let i = 0; i < 10; i++) {
    const a0 = i / 10 * Math.PI * 2 + 0.06, a1 = (i + 1) / 10 * Math.PI * 2 - 0.06, r0 = 0.75, r1 = 1.25;
    const P = (a, r) => new THREE.Vector3(Math.cos(a) * r, Math.sin(a) * r, 0);
    seg.add(new THREE.Line(new THREE.BufferGeometry().setFromPoints([P(a0, r0), P(a0, r1), P(a1, r1), P(a1, r0), P(a0, r0)]), sm));
  }
  L(seg, -0.3);
  L(ring(1.35, M.line(0.8)), 0);
  L(ticks(1.42, 90, 0.07, M.line(0.7), 9, 0.18), 0.25);
  L(ring(1.75, M.dash(0.7, 0.2, 0.12)), -0.5);
  const arcs = new THREE.Group(), am = M.line(1);
  for (let i = 0; i < 4; i++) arcs.add(ring(2.0, am, 32, Math.PI * 0.3, i * Math.PI / 2));
  L(arcs, 0.8);
  L(ticks(2.15, 180, 0.04, M.line(0.4)), -0.12);
  modReator.userData.glow = glowSprite(1.3, 0.55);
  modReator.add(modReator.userData.glow);
}

/* ===== 5 · GALÁXIA ===== */
const modGalaxia = new THREE.Group();
{
  const N = LOW ? 3000 : 6500, pos = new Float32Array(N * 3);
  for (let i = 0; i < N; i++) {
    const arm = i % 3, r = Math.pow(Math.random(), 0.6) * 2.7;
    const a = arm * Math.PI * 2 / 3 + r * 1.9 + (Math.random() - 0.5) * 0.45 / (r + 0.3);
    pos[i * 3] = Math.cos(a) * r + (Math.random() - 0.5) * 0.12;
    pos[i * 3 + 1] = (Math.random() - 0.5) * 0.28 * (1.1 - r / 2.7);
    pos[i * 3 + 2] = Math.sin(a) * r + (Math.random() - 0.5) * 0.12;
  }
  const g = new THREE.BufferGeometry(); g.setAttribute('position', new THREE.BufferAttribute(pos, 3));
  modGalaxia.add(new THREE.Points(g, M.pts(0.032, 0.85)));
  modGalaxia.add(glowSprite(1.2, 0.5));
  const rr = ring(3.0, M.dash(0.3, 0.1, 0.1)); rr.rotation.x = Math.PI / 2; modGalaxia.add(rr);
}
modGalaxia.rotation.x = 0.9;

export const MODULES = [
  { name: 'NÚCLEO', obj: modNucleo, info: 'Núcleo geodésico com anéis HUD em várias velocidades. É o coração visual do VISION.' },
  { name: 'PLANETA', obj: modPlaneta, info: 'Globo formado por 2.400 pontos (distribuição de Fibonacci), com rotas entre cidades e 3 satélites em órbita.' },
  { name: 'DNA', obj: modDNA, info: 'Dupla hélice com 46 pares de bases. O DNA guarda as instruções genéticas dos seres vivos.' },
  { name: 'REATOR', obj: modReator, info: 'Núcleo de energia fictício em camadas: triângulo central, 10 segmentos e anéis de controle girando.' },
  { name: 'GALÁXIA', obj: modGalaxia, info: 'Galáxia espiral de 3 braços com milhares de estrelas, girando em torno de um núcleo brilhante.' },
];
MODULES.forEach((m, i) => { m.vis = i === 0 ? 1 : 0; root.add(m.obj); if (i) { m.obj.scale.setScalar(0.0001); m.obj.visible = false; } });

export function setModule(i) {
  i = clamp(i, 0, MODULES.length - 1);
  if (i === state.module) return;
  state.module = i;
  root.rotation.set(0, 0, 0); state.rotVel.set(0, 0);
  emit('module', i);
}

registerScene({
  id: 'core', title: 'CORE', icon: '◉', controls: 'drag', root,
  camera: { pos: [0, 0, 7.5], target: [0, 0, 0] }, fog: 0.045, stars: true, bloom: 1,
  autoSpin: () => (state.module <= 2 ? 0.12 : 0),
  describe: () => `${MODULES[state.module].name}: ${MODULES[state.module].info}`,
  update(dt, t, boost) {
    rings.forEach(r => { r.children[0].rotation.z += r.userData.speed * dt * boost; });
    coreWire.rotation.y += 0.2 * dt * boost; coreWire.rotation.x += 0.07 * dt * boost;
    coreWire2.rotation.y -= 0.35 * dt * boost; coreWire2.rotation.z += 0.15 * dt * boost;
    cube.rotation.x += 0.8 * dt * boost; cube.rotation.y += 1.1 * dt * boost;
    cubeEdges.rotation.x -= 0.5 * dt * boost; cubeEdges.rotation.y -= 0.7 * dt * boost;
    globe.rotation.y += 0.1 * dt * boost;
    orbiters.forEach(o => { const u = o.userData, a = t * u.speed * boost * 0.6 + u.phase; o.position.set(Math.cos(a) * u.r, Math.sin(a) * u.r * Math.cos(u.tilt), Math.sin(a) * u.r * Math.sin(u.tilt)); });
    glow.scale.setScalar(1.15 + Math.sin(t * 3) * 0.06 + state.charge * 1.6);
    glow.material.opacity = 0.3 + state.charge * 0.45;

    MODULES.forEach((m, i) => {
      m.vis = lerp(m.vis, i === state.module ? 1 : 0, 1 - Math.exp(-6 * dt));
      m.obj.visible = m.vis > 0.01; m.obj.scale.setScalar(Math.max(m.vis, 0.0001));
    });
    if (modPlaneta.visible) {
      modPlaneta.rotation.y += 0.18 * dt * boost;
      satellites.forEach(s => { const u = s.userData, a = t * u.sp * boost * 0.7 + u.ph; s.position.set(Math.cos(a) * u.r, Math.sin(a) * u.r, 0); });
    }
    if (modDNA.visible) modDNA.rotation.y += 0.55 * dt * boost;
    if (modReator.visible) {
      reatorLayers.forEach(l => { l.rotation.z += l.userData.sp * dt * boost; });
      modReator.userData.glow.scale.setScalar(1.25 + Math.sin(t * 4) * 0.1 + state.charge * 1.5);
    }
    if (modGalaxia.visible) modGalaxia.rotation.y += 0.1 * dt * boost;
  },
});
