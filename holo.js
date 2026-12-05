/* HOLOGRAM STUDIO (objetos 3D com camadas, peças e vista explodida) + GARAGE + AVATAR STUDIO */
import { THREE, registerScene, M, ring, holo, glowSprite, state, emit, settings, esc, store, rand, C2 } from './ctx.js';
import { GLTFLoader } from 'three/addons/loaders/GLTFLoader.js';
import { openWindow, showInfo, notify, isOpen, closeWindow } from './wm.js';

/* ---------- construtor de modelos ---------- */
const solidCache = {};
function solidMat(key, color) {
  const k = key + (color || '');
  if (solidCache[k]) return solidCache[k];
  const base = {
    paint: { color: color || 0xc81d25, metalness: 0.6, roughness: 0.25 },
    dark: { color: 0x1a1e24, metalness: 0.5, roughness: 0.6 },
    glass: { color: 0x9fd8ff, metalness: 0.1, roughness: 0.05, transparent: true, opacity: 0.35 },
    chrome: { color: 0xdedede, metalness: 1, roughness: 0.12 },
    rubber: { color: 0x111111, metalness: 0, roughness: 0.95 },
    glow: { color: color || 0x22d3ff, emissive: color || 0x22d3ff, emissiveIntensity: 2 },
    white: { color: 0xeef2f6, metalness: 0.3, roughness: 0.4 },
    color: { color: color || 0x888888, metalness: 0.2, roughness: 0.5 },
  }[key] || { color: color || 0x888888 };
  return (solidCache[k] = new THREE.MeshStandardMaterial(base));
}
class Builder {
  constructor(mode = 'holo', paint) { this.mode = mode; this.group = new THREE.Group(); this.parts = []; this.paint = paint; this.anims = []; }
  part(geo, name, layer, pos = [0, 0, 0], rot = [0, 0, 0], o = {}) {
    let obj;
    if (this.mode === 'holo' && !o.forceSolid) obj = holo(geo, { fill: o.fill ?? 0.08, edge: o.edge ?? 0.85, sec: !!o.sec });
    else obj = new THREE.Mesh(geo, o.mat === 'paint' && this.paint ? this.paint : solidMat(o.mat || 'white', o.color));
    obj.position.set(...pos); obj.rotation.set(...rot);
    if (o.scale) obj.scale.set(...o.scale);
    (o.parent || this.group).add(obj);
    const p = { obj, name, layer, home: obj.position.clone(), dir: o.dir ? new THREE.Vector3(...o.dir) : null, anim: null };
    obj.traverse(x => { x.userData.part = p; });
    this.parts.push(p);
    return obj;
  }
  line(points, name, layer, o = {}) {
    const obj = new THREE.LineSegments(new THREE.BufferGeometry().setFromPoints(points), this.mode === 'holo' ? M.line(0.9, o.sec) : new THREE.LineBasicMaterial({ color: o.color || 0xffd060 }));
    (o.parent || this.group).add(obj);
    const p = { obj, name, layer, home: obj.position.clone(), dir: new THREE.Vector3(0, 1, 0) };
    obj.userData.part = p; this.parts.push(p); return obj;
  }
}
const cyl = (r1, r2, h, s = 24) => new THREE.CylinderGeometry(r1, r2, h, s);
const box = (x, y, z) => new THREE.BoxGeometry(x, y, z);
const sph = (r, a = 24, b = 16) => new THREE.SphereGeometry(r, a, b);

function gearGeo(r, teeth, depth = 0.15) {
  const s = new THREE.Shape(), ri = r * 0.85, n = teeth * 2;
  for (let i = 0; i <= n; i++) {
    const a0 = i / n * Math.PI * 2, a1 = (i + 0.5) / n * Math.PI * 2, rr = i % 2 ? ri : r;
    const f = i === 0 ? 'moveTo' : 'lineTo';
    s[f](Math.cos(a0) * rr, Math.sin(a0) * rr); s.lineTo(Math.cos(a1) * rr, Math.sin(a1) * rr);
  }
  const hole = new THREE.Path(); hole.absarc(0, 0, r * 0.2, 0, Math.PI * 2, true); s.holes.push(hole);
  const g = new THREE.ExtrudeGeometry(s, { depth, bevelEnabled: false }); g.translate(0, 0, -depth / 2); return g;
}

/* ---------- moléculas (cores CPK) ---------- */
const CPK = { H: [0xffffff, 0.25], C: [0x8a8a8a, 0.38], O: [0xff2a2a, 0.36], N: [0x3050f8, 0.36], Na: [0xab5cf2, 0.42], Cl: [0x1ff01f, 0.45] };
const MOLS = {
  h2o: { name: 'Água (H₂O)', atoms: [['O', 0, 0, 0], ['H', 0.76, 0.59, 0], ['H', -0.76, 0.59, 0]], bonds: [[0, 1, 1], [0, 2, 1]], info: 'Molécula angular (104,5°). A polaridade da água explica por que ela dissolve tantas substâncias.' },
  co2: { name: 'Dióxido de carbono (CO₂)', atoms: [['C', 0, 0, 0], ['O', 1.16, 0, 0], ['O', -1.16, 0, 0]], bonds: [[0, 1, 2], [0, 2, 2]], info: 'Molécula linear com duas ligações duplas. Gás do efeito estufa liberado na respiração e na combustão.' },
  ch4: { name: 'Metano (CH₄)', atoms: [['C', 0, 0, 0], ['H', 0.63, 0.63, 0.63], ['H', -0.63, -0.63, 0.63], ['H', -0.63, 0.63, -0.63], ['H', 0.63, -0.63, -0.63]], bonds: [[0, 1, 1], [0, 2, 1], [0, 3, 1], [0, 4, 1]], info: 'Geometria tetraédrica (109,5°). Principal componente do gás natural.' },
  nh3: { name: 'Amônia (NH₃)', atoms: [['N', 0, 0, 0], ['H', 0.94, -0.33, 0], ['H', -0.47, -0.33, 0.81], ['H', -0.47, -0.33, -0.81]], bonds: [[0, 1, 1], [0, 2, 1], [0, 3, 1]], info: 'Geometria piramidal. Muito usada na produção de fertilizantes.' },
  o2: { name: 'Oxigênio (O₂)', atoms: [['O', 0.6, 0, 0], ['O', -0.6, 0, 0]], bonds: [[0, 1, 2]], info: 'Gás essencial para a respiração, com uma ligação dupla entre os átomos.' },
  etanol: { name: 'Etanol (C₂H₅OH)', atoms: [['C', 0, 0, 0], ['C', 1.52, 0, 0], ['O', 2.05, 1.25, 0], ['H', 2.95, 1.2, 0], ['H', -0.36, 1.03, 0], ['H', -0.36, -0.51, 0.89], ['H', -0.36, -0.51, -0.89], ['H', 1.88, -0.51, 0.89], ['H', 1.88, -0.51, -0.89]], bonds: [[0, 1, 1], [1, 2, 1], [2, 3, 1], [0, 4, 1], [0, 5, 1], [0, 6, 1], [1, 7, 1], [1, 8, 1]], info: 'O álcool do combustível e das bebidas. No Brasil é produzido a partir da cana-de-açúcar.' },
  benzeno: { name: 'Benzeno (C₆H₆)', atoms: [...[0, 1, 2, 3, 4, 5].map(k => ['C', Math.cos(k * Math.PI / 3) * 1.39, Math.sin(k * Math.PI / 3) * 1.39, 0]), ...[0, 1, 2, 3, 4, 5].map(k => ['H', Math.cos(k * Math.PI / 3) * 2.48, Math.sin(k * Math.PI / 3) * 2.48, 0])], bonds: [...[0, 1, 2, 3, 4, 5].map(k => [k, (k + 1) % 6, k % 2 ? 1 : 2]), ...[0, 1, 2, 3, 4, 5].map(k => [k, k + 6, 1])], info: 'Anel aromático com elétrons deslocalizados (ressonância). Base de muitos compostos orgânicos.' },
  nacl: { name: 'Cristal de sal (NaCl)', atoms: (() => { const a = []; for (let x = 0; x < 3; x++) for (let y = 0; y < 3; y++) for (let z = 0; z < 3; z++) a.push([(x + y + z) % 2 ? 'Na' : 'Cl', (x - 1) * 1.4, (y - 1) * 1.4, (z - 1) * 1.4]); return a; })(), bonds: (() => { const b = [], idx = (x, y, z) => x * 9 + y * 3 + z; for (let x = 0; x < 3; x++) for (let y = 0; y < 3; y++) for (let z = 0; z < 3; z++) { if (x < 2) b.push([idx(x, y, z), idx(x + 1, y, z), 1]); if (y < 2) b.push([idx(x, y, z), idx(x, y + 1, z), 1]); if (z < 2) b.push([idx(x, y, z), idx(x, y, z + 1), 1]); } return b; })(), info: 'Rede cristalina cúbica de íons de sódio (roxo) e cloreto (verde) ligados por atração iônica.' },
};
function buildMolecule(b, mol) {
  const pos = mol.atoms.map(a => new THREE.Vector3(a[1], a[2], a[3]));
  mol.atoms.forEach((a, i) => { const [c, r] = CPK[a[0]]; b.part(sph(r * 0.8), `Átomo ${a[0]}${i + 1}`, 'Átomos', [a[1], a[2], a[3]], [0, 0, 0], { forceSolid: true, mat: 'color', color: c }); });
  mol.bonds.forEach(([i, j, order]) => {
    const A = pos[i], Bv = pos[j], d = A.distanceTo(Bv), mid = A.clone().add(Bv).multiplyScalar(0.5);
    const q = new THREE.Quaternion().setFromUnitVectors(new THREE.Vector3(0, 1, 0), Bv.clone().sub(A).normalize());
    const side = new THREE.Vector3(0, 0, 1).applyQuaternion(q).multiplyScalar(0.08);
    for (let k = 0; k < order; k++) {
      const off = order === 1 ? new THREE.Vector3() : side.clone().multiplyScalar(k ? 1 : -1);
      const m = b.part(cyl(0.06, 0.06, d, 10), `Ligação ${order === 2 ? 'dupla' : 'simples'}`, 'Ligações', [mid.x + off.x, mid.y + off.y, mid.z + off.z], [0, 0, 0], { forceSolid: true, mat: 'color', color: 0xcfd6de });
      m.quaternion.copy(q);
    }
  });
}

/* ---------- catálogo de modelos ---------- */
export const MODELS = {
  body: { name: 'Corpo humano (esquemático)', cat: 'Anatomia', info: 'Modelo esquemático com pele, esqueleto e órgãos principais. Esconda camadas para ver por dentro.', build(b) {
    const skin = { fill: 0.03, edge: 0.3 };
    b.part(sph(0.22), 'Cabeça', 'Pele', [0, 1.65, 0], [0, 0, 0], skin);
    b.part(new THREE.CapsuleGeometry(0.28, 0.55, 4, 12), 'Tronco', 'Pele', [0, 1.08, 0], [0, 0, 0], skin);
    [-1, 1].forEach(s => { b.part(new THREE.CapsuleGeometry(0.07, 0.62, 4, 8), 'Braço', 'Pele', [s * 0.38, 1.05, 0], [0, 0, s * 0.08], skin); b.part(new THREE.CapsuleGeometry(0.1, 0.75, 4, 8), 'Perna', 'Pele', [s * 0.13, 0.35, 0], [0, 0, 0], skin); });
    b.part(sph(0.16), 'Crânio', 'Esqueleto', [0, 1.66, 0], [0, 0, 0], { sec: true });
    for (let i = 0; i < 16; i++) b.part(cyl(0.025, 0.025, 0.035, 8), 'Vértebra', 'Esqueleto', [0, 0.78 + i * 0.045, -0.12], [0, 0, 0], { sec: true });
    for (let i = 0; i < 6; i++) b.part(new THREE.TorusGeometry(0.17 - Math.abs(i - 2) * 0.008, 0.01, 6, 24, Math.PI * 1.5), 'Costela', 'Esqueleto', [0, 1.05 + i * 0.065, -0.02], [Math.PI / 2, 0, Math.PI * 0.25], { sec: true });
    b.part(new THREE.TorusGeometry(0.14, 0.03, 6, 20), 'Pelve', 'Esqueleto', [0, 0.72, 0], [Math.PI / 2, 0, 0], { sec: true });
    [-1, 1].forEach(s => { b.part(cyl(0.025, 0.025, 0.42, 8), 'Fêmur', 'Esqueleto', [s * 0.13, 0.48, 0], [0, 0, 0], { sec: true }); b.part(cyl(0.02, 0.02, 0.38, 8), 'Tíbia', 'Esqueleto', [s * 0.13, 0.06, 0], [0, 0, 0], { sec: true }); b.part(cyl(0.02, 0.02, 0.3, 8), 'Úmero', 'Esqueleto', [s * 0.38, 1.25, 0], [0, 0, s * 0.08], { sec: true }); });
    b.part(new THREE.SphereGeometry(0.13, 20, 14), 'Cérebro', 'Órgãos', [0, 1.69, 0.01], [0, 0, 0], { scale: [1, 0.8, 1.1] });
    b.part(sph(0.06), 'Coração', 'Órgãos', [0.04, 1.2, 0.06]);
    [-1, 1].forEach(s => b.part(new THREE.CapsuleGeometry(0.075, 0.14, 4, 10), 'Pulmão', 'Órgãos', [s * 0.11, 1.22, 0]));
    b.part(new THREE.SphereGeometry(0.1, 16, 10), 'Fígado', 'Órgãos', [-0.08, 1.02, 0.04], [0, 0, 0], { scale: [1.3, 0.6, 0.8] });
    b.part(sph(0.07), 'Estômago', 'Órgãos', [0.09, 0.99, 0.05]);
    b.part(new THREE.TorusKnotGeometry(0.09, 0.022, 64, 8), 'Intestinos', 'Órgãos', [0, 0.84, 0.03]);
    [-1, 1].forEach(s => b.part(sph(0.035), 'Rim', 'Órgãos', [s * 0.08, 0.95, -0.08]));
  } },
  engine: { name: 'Motor V4', cat: 'Motores', info: 'Motor de combustão de 4 cilindros: os pistões sobem e descem e giram o virabrequim, que transmite a força para o volante.', build(b) {
    b.part(box(1.6, 0.6, 0.8), 'Bloco do motor', 'Bloco', [0, 0.2, 0]);
    [-0.6, -0.2, 0.2, 0.6].forEach((x, i) => {
      b.part(cyl(0.16, 0.16, 0.5), `Cilindro ${i + 1}`, 'Cilindros', [x, 0.75, 0], [0, 0, 0], { fill: 0.04 });
      const pis = b.part(cyl(0.14, 0.14, 0.16), `Pistão ${i + 1}`, 'Pistões', [x, 0.7, 0], [0, 0, 0], { sec: true });
      const rod = b.part(box(0.05, 0.45, 0.05), `Biela ${i + 1}`, 'Pistões', [x, 0.4, 0], [0, 0, 0], { sec: true });
      const ph = i % 2 ? Math.PI : 0;
      b.parts.find(p => p.obj === pis).anim = t => new THREE.Vector3(0, Math.sin(t * 8 + ph) * 0.12, 0);
      b.parts.find(p => p.obj === rod).anim = t => new THREE.Vector3(0, Math.sin(t * 8 + ph) * 0.06, 0);
      b.part(cyl(0.03, 0.03, 0.2, 8), `Vela ${i + 1}`, 'Cabeçote', [x, 1.18, 0.15], [0, 0, 0], { sec: true });
    });
    const crank = b.part(cyl(0.06, 0.06, 1.9, 12), 'Virabrequim', 'Transmissão', [0, -0.05, 0], [0, 0, Math.PI / 2]);
    b.anims.push((t, dt) => { crank.rotation.x += dt * 8; });
    b.part(box(1.65, 0.18, 0.7), 'Tampa do cabeçote', 'Cabeçote', [0, 1.08, 0]);
    const fly = b.part(cyl(0.42, 0.42, 0.08, 32), 'Volante', 'Transmissão', [1.05, -0.05, 0], [0, 0, Math.PI / 2]);
    b.anims.push((t, dt) => { fly.rotation.x += dt * 8; });
    for (let i = 0; i < 4; i++) b.part(new THREE.TorusGeometry(0.16, 0.035, 8, 16, Math.PI / 2), 'Coletor de admissão', 'Admissão', [-0.6 + i * 0.4, 1.2, -0.25], [0, Math.PI / 2, 0]);
  } },
  gears: { name: 'Trem de engrenagens', cat: 'Engenharia', info: 'Três engrenagens acopladas. A menor gira mais rápido: a relação de transmissão é a razão entre os números de dentes.', build(b) {
    const g1 = b.part(gearGeo(0.8, 20), 'Engrenagem 20 dentes', 'Engrenagens', [-0.7, 0, 0]);
    const g2 = b.part(gearGeo(0.5, 12), 'Engrenagem 12 dentes', 'Engrenagens', [0.62, 0.15, 0], [0, 0, 0.12], { sec: true });
    const g3 = b.part(gearGeo(0.35, 8), 'Engrenagem 8 dentes', 'Engrenagens', [1.1, -0.62, 0]);
    b.anims.push((t, dt) => { g1.rotation.z += dt * 0.6; g2.rotation.z -= dt * 0.6 * 20 / 12; g3.rotation.z += dt * 0.6 * 20 / 8; });
    [[-0.7, 0], [0.62, 0.15], [1.1, -0.62]].forEach(([x, y], i) => b.part(cyl(0.06, 0.06, 0.5, 10), 'Eixo ' + (i + 1), 'Eixos', [x, y, -0.1], [Math.PI / 2, 0, 0]));
    b.part(box(3, 2.2, 0.05), 'Chapa de suporte', 'Estrutura', [0.2, -0.1, -0.35], [0, 0, 0], { fill: 0.03 });
  } },
  turbine: { name: 'Turbina eólica', cat: 'Máquinas', info: 'O vento gira as pás, o rotor move o gerador dentro da nacele e a energia mecânica vira eletricidade.', build(b) {
    b.part(cyl(0.06, 0.14, 3, 16), 'Torre', 'Estrutura', [0, 0, 0]);
    b.part(box(0.6, 0.22, 0.25), 'Nacele (gerador)', 'Gerador', [0.15, 1.6, 0]);
    const rotor = new THREE.Group(); rotor.position.set(-0.2, 1.6, 0); b.group.add(rotor);
    b.part(sph(0.12), 'Cubo do rotor', 'Rotor', [0, 0, 0], [0, 0, 0], { parent: rotor, sec: true });
    for (let i = 0; i < 3; i++) { const bl = b.part(box(0.04, 1.4, 0.12), 'Pá ' + (i + 1), 'Pás', [0, 0, 0], [i * Math.PI * 2 / 3, 0, 0], { parent: rotor }); bl.geometry && bl.geometry.translate(0, 0.7, 0); bl.children.forEach(c => c.geometry.translate(0, 0.7, 0)); }
    b.anims.push((t, dt) => { rotor.rotation.x += dt * 1.8; });
    b.part(cyl(0.4, 0.5, 0.15, 24), 'Fundação', 'Estrutura', [0, -1.55, 0]);
    b.group.position.y = -0.2;
  } },
  car: { name: 'Carro esportivo', cat: 'Carros', info: 'Carro esportivo com motor dianteiro, portas, rodas e aerofólio separáveis.', build: b => buildCar(b) },
  plane: { name: 'Avião a jato', cat: 'Aviões', info: 'Jato comercial: a asa gera sustentação, os motores geram empuxo e a cauda dá estabilidade.', build: b => buildPlane(b) },
  ship: { name: 'Nave estelar', cat: 'Naves', info: 'Nave fictícia com casco, cabine, asas e propulsores.', build: b => buildShip(b) },
  tower: { name: 'Torre futurista', cat: 'Arquitetura', info: 'Arranha-céu torcido de 14 andares com núcleo estrutural central e antena.', build(b) {
    for (let i = 0; i < 14; i++) b.part(cyl(0.6 - i * 0.012, 0.6 - i * 0.012, 0.22, 6), `Andar ${i + 1}`, 'Andares', [0, i * 0.28 - 1.8, 0], [0, i * 0.12, 0], { dir: [0, (i - 7) * 0.25, 0] });
    b.part(cyl(0.15, 0.15, 4, 12), 'Núcleo estrutural', 'Núcleo', [0, 0, 0], [0, 0, 0], { sec: true });
    b.part(new THREE.ConeGeometry(0.12, 1, 12), 'Antena', 'Antena', [0, 2.55, 0], [0, 0, 0], { sec: true, dir: [0, 1, 0] });
  } },
  block: { name: 'Quarteirão urbano', cat: 'Cidades', info: 'Quarteirão com prédios de alturas diferentes e ruas. Para a cidade completa, abra o Cyber City.', build(b) {
    for (let i = 0; i < 3; i++) for (let j = 0; j < 3; j++) { const h = rand(0.4, 2.2); b.part(box(0.7, h, 0.7), `Prédio ${i * 3 + j + 1}`, 'Prédios', [(i - 1) * 1.05, h / 2 - 1, (j - 1) * 1.05]); }
    b.part(box(3.6, 0.04, 3.6), 'Pavimento', 'Ruas', [0, -1.02, 0], [0, 0, 0], { fill: 0.03, sec: true });
  } },
  pcb: { name: 'Placa de circuito', cat: 'Eletrônica', info: 'Placa com processador, memórias, capacitores, resistores e trilhas de cobre.', build(b) {
    b.part(box(2.4, 0.05, 1.6), 'Placa (PCB)', 'Placa', [0, 0, 0], [0, 0, 0], { fill: 0.06 });
    b.part(box(0.5, 0.08, 0.5), 'Processador', 'Chips', [-0.3, 0.07, 0], [0, 0, 0], { sec: true });
    [0.45, 0.6, 0.75].forEach((x, i) => b.part(box(0.08, 0.06, 0.9), 'Memória ' + (i + 1), 'Chips', [x, 0.06, 0]));
    for (let i = 0; i < 6; i++) b.part(cyl(0.05, 0.05, 0.18, 12), 'Capacitor ' + (i + 1), 'Componentes', [-1 + i * 0.15, 0.12, 0.6], [0, 0, 0], { sec: true });
    for (let i = 0; i < 5; i++) b.part(new THREE.CapsuleGeometry(0.02, 0.1, 2, 6), 'Resistor ' + (i + 1), 'Componentes', [-1 + i * 0.12, 0.05, -0.6], [0, 0, Math.PI / 2]);
    const pts = []; for (let i = 0; i < 18; i++) { const z = -0.55 + i * 0.06; pts.push(new THREE.Vector3(-1.1, 0.03, z), new THREE.Vector3(-0.55, 0.03, z)); }
    for (let i = 0; i < 10; i++) { const x = -0.5 + i * 0.05; pts.push(new THREE.Vector3(x, 0.03, 0.3), new THREE.Vector3(x, 0.03, 0.75)); }
    b.line(pts, 'Trilhas de cobre', 'Trilhas', { sec: true });
  } },
  arm: { name: 'Braço robótico', cat: 'Robótica', info: 'Braço industrial com 4 articulações e garra. As juntas giram em sequência como num robô de montagem.', build(b) {
    b.part(cyl(0.45, 0.55, 0.2, 24), 'Base', 'Base', [0, -1.2, 0]);
    const j1 = new THREE.Group(); j1.position.y = -1.05; b.group.add(j1);
    b.part(cyl(0.2, 0.25, 0.3, 16), 'Junta 1 (giro)', 'Juntas', [0, 0.1, 0], [0, 0, 0], { parent: j1, sec: true });
    const j2 = new THREE.Group(); j2.position.y = 0.3; j1.add(j2);
    b.part(box(0.18, 1.1, 0.18), 'Segmento 1', 'Segmentos', [0, 0.55, 0], [0, 0, 0], { parent: j2 });
    const j3 = new THREE.Group(); j3.position.y = 1.1; j2.add(j3);
    b.part(sph(0.13), 'Junta 3 (cotovelo)', 'Juntas', [0, 0, 0], [0, 0, 0], { parent: j3, sec: true });
    b.part(box(0.14, 0.9, 0.14), 'Segmento 2', 'Segmentos', [0, 0.45, 0], [0, 0, 0], { parent: j3 });
    const j4 = new THREE.Group(); j4.position.y = 0.9; j3.add(j4);
    b.part(cyl(0.08, 0.08, 0.12, 12), 'Punho', 'Juntas', [0, 0.05, 0], [0, 0, 0], { parent: j4, sec: true });
    const f1 = b.part(box(0.04, 0.22, 0.08), 'Dedo da garra', 'Garra', [-0.06, 0.2, 0], [0, 0, 0], { parent: j4 });
    const f2 = b.part(box(0.04, 0.22, 0.08), 'Dedo da garra', 'Garra', [0.06, 0.2, 0], [0, 0, 0], { parent: j4 });
    b.anims.push(t => { j1.rotation.y = Math.sin(t * 0.6) * 1.2; j2.rotation.z = Math.sin(t * 0.8) * 0.5; j3.rotation.z = 0.6 + Math.sin(t * 1.1) * 0.5; j4.rotation.z = Math.sin(t * 1.4) * 0.6; const g = (Math.sin(t * 2) + 1) * 0.03; f1.position.x = -0.04 - g; f2.position.x = 0.04 + g; });
  } },
  atom: { name: 'Átomo de carbono', cat: 'Ciência', info: 'Modelo de Bohr do carbono: 6 prótons e 6 nêutrons no núcleo; 2 elétrons na 1ª camada e 4 na 2ª.', build(b) {
    for (let i = 0; i < 12; i++) { const v = new THREE.Vector3(rand(-1, 1), rand(-1, 1), rand(-1, 1)).normalize().multiplyScalar(i ? 0.18 : 0); b.part(sph(0.12, 14, 10), i % 2 ? 'Nêutron' : 'Próton', 'Núcleo', [v.x, v.y, v.z], [0, 0, 0], { sec: i % 2 === 0 }); }
    const shells = [[1.0, 2, 0.3], [1.8, 4, -0.5]];
    shells.forEach(([r, n, tilt], si) => {
      const o = ring(r, M.line(0.5)); o.rotation.set(Math.PI / 2 + tilt, tilt, 0); b.group.add(o);
      b.parts.push({ obj: o, name: `Camada ${si + 1} (K${si ? '→L' : ''})`, layer: 'Órbitas', home: o.position.clone(), dir: new THREE.Vector3(0, si ? -1 : 1, 0) }); o.userData.part = b.parts[b.parts.length - 1];
      for (let e = 0; e < n; e++) { const el = b.part(sph(0.07, 12, 8), 'Elétron', 'Elétrons', [0, 0, 0], [0, 0, 0], { sec: true }); const p = b.parts[b.parts.length - 1]; p.anim = t => { const a = t * (2.2 - si) + e * Math.PI * 2 / n; return new THREE.Vector3(Math.cos(a) * r, 0, Math.sin(a) * r).applyEuler(o.rotation); }; }
    });
  } },
  tree: { name: 'Árvore', cat: 'Natureza', info: 'Tronco, galhos e copa. As folhas fazem fotossíntese: transformam luz, água e CO₂ em glicose e oxigênio.', build(b) {
    b.part(cyl(0.1, 0.18, 1.6, 12), 'Tronco', 'Tronco', [0, -0.8, 0]);
    const branch = (pos, dir, len, depth) => {
      const end = pos.clone().add(dir.clone().multiplyScalar(len)), mid = pos.clone().add(end).multiplyScalar(0.5);
      const m = b.part(cyl(0.02 * depth, 0.03 * depth, len, 8), 'Galho', 'Galhos', [mid.x, mid.y, mid.z]);
      m.quaternion.setFromUnitVectors(new THREE.Vector3(0, 1, 0), dir.clone().normalize());
      if (depth > 1) for (let i = 0; i < 3; i++) branch(end, dir.clone().add(new THREE.Vector3(rand(-0.8, 0.8), rand(0.2, 0.6), rand(-0.8, 0.8))).normalize(), len * 0.7, depth - 1);
      else b.part(new THREE.IcosahedronGeometry(0.28, 1), 'Folhagem', 'Folhas', [end.x, end.y, end.z], [0, 0, 0], { sec: true, fill: 0.15 });
    };
    for (let i = 0; i < 4; i++) branch(new THREE.Vector3(0, 0, 0), new THREE.Vector3(Math.cos(i * 1.57), 1.2, Math.sin(i * 1.57)).normalize(), 0.8, 3);
    b.group.position.y = -0.3;
  } },
  earth: { name: 'Terra e Lua', cat: 'Universo', info: 'A Lua orbita a Terra a cerca de 384 mil km, sempre mostrando a mesma face. Distâncias fora de escala.', build(b) {
    b.part(sph(1, 32, 24), 'Terra', 'Terra', [0, 0, 0]);
    b.part(sph(1.08, 32, 24), 'Atmosfera', 'Atmosfera', [0, 0, 0], [0, 0, 0], { fill: 0.04, edge: 0.15, sec: true });
    const o = ring(2.6, M.dash(0.5, 0.1, 0.08)); o.rotation.x = Math.PI / 2; b.group.add(o);
    b.part(sph(0.27, 20, 14), 'Lua', 'Lua', [2.6, 0, 0], [0, 0, 0], { sec: true });
    b.parts[b.parts.length - 1].anim = t => new THREE.Vector3(Math.cos(t * 0.5) * 2.6 - 2.6, 0, Math.sin(t * 0.5) * 2.6);
  } },
  cell: { name: 'Célula animal', cat: 'Biologia', info: 'Membrana, núcleo (com o DNA), mitocôndrias (energia), retículo endoplasmático, complexo de Golgi e ribossomos.', build(b) {
    b.part(sph(1.5, 40, 28), 'Membrana plasmática', 'Membrana', [0, 0, 0], [0, 0, 0], { fill: 0.025, edge: 0.18, scale: [1, 0.85, 1] });
    b.part(sph(0.45, 28, 20), 'Núcleo', 'Núcleo', [0, 0, 0], [0, 0, 0], { sec: true, fill: 0.08 });
    b.part(sph(0.16, 16, 12), 'Nucléolo', 'Núcleo', [0.1, 0.08, 0.05], [0, 0, 0], { sec: true });
    for (let i = 0; i < 6; i++) { const a = i / 6 * Math.PI * 2; b.part(new THREE.CapsuleGeometry(0.1, 0.25, 4, 10), 'Mitocôndria', 'Mitocôndrias', [Math.cos(a) * 0.95, rand(-0.4, 0.4), Math.sin(a) * 0.95], [rand(0, 3), rand(0, 3), 0]); }
    for (let i = 0; i < 4; i++) b.part(new THREE.TorusGeometry(0.58 + i * 0.09, 0.02, 6, 40, Math.PI * 1.2), 'Retículo endoplasmático', 'Retículo', [0, 0, 0], [Math.PI / 2, 0, i * 0.4], { sec: true });
    for (let i = 0; i < 4; i++) b.part(new THREE.TorusGeometry(0.25 - i * 0.03, 0.025, 6, 20, Math.PI), 'Complexo de Golgi', 'Golgi', [-0.95, 0.1 + i * 0.07, 0.3], [0, 0, 0]);
    const rib = []; for (let i = 0; i < 160; i++) { const v = new THREE.Vector3(rand(-1, 1), rand(-1, 1), rand(-1, 1)).normalize().multiplyScalar(rand(0.55, 1.3)); rib.push(v); }
    const pts = new THREE.Points(new THREE.BufferGeometry().setFromPoints(rib), M.pts(0.05, 1, true)); b.group.add(pts);
    b.parts.push({ obj: pts, name: 'Ribossomos', layer: 'Ribossomos', home: new THREE.Vector3(), dir: new THREE.Vector3(0, 0, 0) }); pts.userData.part = b.parts[b.parts.length - 1];
    for (let i = 0; i < 5; i++) b.part(sph(0.06), 'Lisossomo', 'Lisossomos', [rand(-1, 1), rand(-0.6, 0.6), rand(-1, 1)]);
  } },
  dna: { name: 'DNA (pares de bases)', cat: 'Biologia', info: 'Dupla hélice: adenina pareia com timina (A–T) e citosina com guanina (C–G). As fitas são unidas por pontes de hidrogênio.', build(b) {
    const n = 24;
    for (let i = 0; i < n; i++) {
      const y = (i - n / 2) * 0.17, a = i * 0.5, A = new THREE.Vector3(Math.cos(a) * 0.7, y, Math.sin(a) * 0.7), B2 = A.clone().multiply(new THREE.Vector3(-1, 1, -1));
      b.part(sph(0.07, 10, 8), 'Fosfato (fita 1)', 'Fitas', [A.x, A.y, A.z]); b.part(sph(0.07, 10, 8), 'Fosfato (fita 2)', 'Fitas', [B2.x, B2.y, B2.z]);
      const mid = A.clone().add(B2).multiplyScalar(0.5), pair = i % 4 < 2 ? 'Par A–T' : 'Par C–G';
      const m = b.part(cyl(0.03, 0.03, 1.4, 8), pair, 'Pares de bases', [mid.x, mid.y, mid.z], [0, 0, 0], { sec: i % 4 < 2 });
      m.quaternion.setFromUnitVectors(new THREE.Vector3(0, 1, 0), B2.clone().sub(A).normalize());
    }
  } },
};
Object.entries(MOLS).forEach(([id, mol]) => { MODELS[id] = { name: mol.name, cat: 'Química', info: mol.info, solidOnly: true, build: b => buildMolecule(b, mol) }; });

function buildCar(b, o = {}) {
  const P = { mat: 'paint' };
  b.part(box(2.1, 0.32, 0.92), 'Chassi e carroceria', 'Carroceria', [0, 0.38, 0], [0, 0, 0], P);
  b.part(box(0.9, 0.06, 0.88), 'Capô', 'Carroceria', [0.62, 0.56, 0], [0, 0, -0.08], P);
  b.part(box(1.0, 0.3, 0.82), 'Cabine', 'Cabine', [-0.15, 0.68, 0], [0, 0, 0], { mat: 'glass', sec: true });
  b.part(box(0.5, 0.05, 0.9), 'Teto', 'Carroceria', [-0.18, 0.84, 0], [0, 0, 0], P);
  const doors = [];
  [-1, 1].forEach(s => {
    const pivot = new THREE.Group(); pivot.position.set(0.35, 0.45, s * 0.47); b.group.add(pivot);
    b.part(box(0.85, 0.32, 0.04), s < 0 ? 'Porta esquerda' : 'Porta direita', 'Portas', [-0.42, 0, 0], [0, 0, 0], { ...P, parent: pivot, dir: [0, 0, s] });
    doors.push({ pivot, s });
  });
  b.doors = doors;
  [[0.72, 0.47], [-0.72, 0.47], [0.72, -0.47], [-0.72, -0.47]].forEach(([x, z], i) => {
    const w = b.part(new THREE.CylinderGeometry(0.21, 0.21, 0.16, 24), 'Roda ' + (i + 1), 'Rodas', [x, 0.21, z], [Math.PI / 2, 0, 0], { mat: 'rubber', dir: [0, -0.3, Math.sign(z)] });
    b.anims.push((t, dt) => { if (b.spin) w.rotation.y += dt * 8; });
  });
  b.part(box(0.6, 0.25, 0.6), 'Motor', 'Motor', [0.62, 0.38, 0], [0, 0, 0], { mat: 'chrome', sec: true, dir: [0, 1.5, 0] });
  b.part(box(0.1, 0.04, 0.95), 'Aerofólio', 'Aerodinâmica', [-1.05, 0.8, 0], [0, 0, 0], { mat: 'dark' });
  [-0.3, 0.3].forEach(z => b.part(box(0.04, 0.2, 0.04), 'Suporte do aerofólio', 'Aerodinâmica', [-1.05, 0.66, z], [0, 0, 0], { mat: 'dark' }));
  [-0.32, 0.32].forEach(z => b.part(box(0.04, 0.06, 0.2), 'Farol', 'Iluminação', [1.06, 0.45, z], [0, 0, 0], { mat: 'glow', color: 0xfff4d0, sec: true }));
  b.group.position.y = -0.4;
}
function buildPlane(b) {
  b.part(cyl(0.18, 0.18, 2.4, 20), 'Fuselagem', 'Fuselagem', [0, 0, 0], [0, 0, Math.PI / 2], { mat: 'white' });
  b.part(new THREE.ConeGeometry(0.18, 0.4, 20), 'Nariz (cabine)', 'Fuselagem', [1.4, 0, 0], [0, 0, -Math.PI / 2], { mat: 'white', sec: true });
  b.part(new THREE.ConeGeometry(0.18, 0.6, 20), 'Cone de cauda', 'Cauda', [-1.5, 0.05, 0], [0, 0, Math.PI / 2], { mat: 'white' });
  b.part(box(0.55, 0.03, 2.6), 'Asas', 'Asas', [0.1, -0.05, 0], [0, 0.15, 0], { mat: 'white' });
  b.part(box(0.3, 0.45, 0.03), 'Estabilizador vertical', 'Cauda', [-1.55, 0.3, 0], [0, 0, -0.3], { mat: 'paint' });
  b.part(box(0.25, 0.02, 0.9), 'Estabilizador horizontal', 'Cauda', [-1.55, 0.08, 0], [0, 0, 0], { mat: 'white' });
  [-0.65, 0.65].forEach(z => b.part(cyl(0.09, 0.08, 0.4, 16), 'Motor', 'Motores', [0.25, -0.18, z], [0, 0, Math.PI / 2], { mat: 'chrome', sec: true, dir: [0, -1, Math.sign(z)] }));
}
function buildShip(b) {
  b.part(new THREE.ConeGeometry(0.42, 2.2, 6), 'Casco', 'Casco', [0, 0, 0], [0, 0, -Math.PI / 2], { mat: 'paint' });
  b.part(new THREE.SphereGeometry(0.22, 20, 14, 0, Math.PI * 2, 0, Math.PI / 2), 'Cabine', 'Cabine', [0.25, 0.25, 0], [0, 0, 0], { mat: 'glass', sec: true });
  const wing = new THREE.Shape(); wing.moveTo(0, 0); wing.lineTo(-0.9, 1.2); wing.lineTo(-1.1, 1.2); wing.lineTo(-0.7, 0); wing.lineTo(0, 0);
  const wg = new THREE.ExtrudeGeometry(wing, { depth: 0.05, bevelEnabled: false });
  [-1, 1].forEach(s => b.part(wg, s < 0 ? 'Asa esquerda' : 'Asa direita', 'Asas', [0.1, 0, s * 0.05], [s * Math.PI / 2, 0, 0], { mat: 'dark', dir: [0, 0, s] }));
  [-0.25, 0.25].forEach(z => { b.part(cyl(0.12, 0.15, 0.35, 16), 'Propulsor', 'Propulsores', [-1.15, 0, z], [0, 0, Math.PI / 2], { mat: 'chrome', sec: true }); b.part(sph(0.1, 12, 8), 'Chama de plasma', 'Propulsores', [-1.38, 0, z], [0, 0, 0], { mat: 'glow', color: 0x22d3ff, sec: true }); });
  b.part(box(0.4, 0.4, 0.03), 'Aleta', 'Casco', [-0.8, 0.3, 0], [0, 0, 0.5], { mat: 'paint' });
}

export const CATS = ['Anatomia', 'Máquinas', 'Motores', 'Carros', 'Aviões', 'Naves', 'Arquitetura', 'Cidades', 'Engenharia', 'Eletrônica', 'Robótica', 'Ciência', 'Natureza', 'Universo', 'Biologia', 'Química', 'Importados'];
const catModels = cat => Object.entries(MODELS).filter(([, m]) => m.cat === cat || (cat === 'Engenharia' && ['engine', 'arm', 'turbine'].includes(m.id)) || (cat === 'Máquinas' && m.cat === 'Motores') || (cat === 'Biologia' && m.cat === 'Anatomia'));
Object.entries(MODELS).forEach(([id, m]) => { m.id = id; });

/* ===================== HOLOGRAM STUDIO (cena) ===================== */
const root = new THREE.Group();
const stage = new THREE.Group(); root.add(stage);
{ const r1 = ring(2.6, M.line(0.5)); r1.rotation.x = -Math.PI / 2; r1.position.y = -1.6; root.add(r1); const r2 = ring(2.8, M.dash(0.4, 0.15, 0.1)); r2.rotation.x = -Math.PI / 2; r2.position.y = -1.6; root.add(r2); var padRing = r2; }
const beam = new THREE.Mesh(new THREE.CylinderGeometry(2.6, 2.6, 0.02, 48, 1, true), M.basic(0.05)); beam.position.y = -1.6; root.add(beam);

const studio = { modelId: 'engine', mode: 'holo', explode: 0, hidden: new Set(), auto: true, sel: null, imported: {} };
let current = null; // { builder, def }
const selBox = new THREE.BoxHelper(new THREE.Object3D(), 0xffffff); selBox.material = M.line(1, true); selBox.visible = false; root.add(selBox);

function disposeTree(o) { o.traverse(x => { if (x.geometry) x.geometry.dispose(); }); }
export function loadModel(id) {
  const def = MODELS[id] || studio.imported[id]; if (!def) return;
  if (current) { stage.remove(current.builder.group); disposeTree(current.builder.group); }
  studio.modelId = id; studio.explode = 0; studio.hidden.clear(); studio.sel = null; selBox.visible = false;
  const mode = def.solidOnly ? 'solid' : studio.mode;
  const b = new Builder(mode, mode === 'solid' ? new THREE.MeshStandardMaterial({ color: 0x2a7fff, metalness: 0.6, roughness: 0.3 }) : null);
  if (def.imported) def.build(b); else def.build(b);
  // normaliza o tamanho para caber no palco
  const bb = new THREE.Box3().setFromObject(b.group), size = bb.getSize(new THREE.Vector3()), c = bb.getCenter(new THREE.Vector3());
  const s = 3.2 / Math.max(size.x, size.y, size.z, 0.001);
  const wrap = new THREE.Group(); wrap.add(b.group); b.group.position.sub(c); wrap.scale.setScalar(s);
  b.wrap = wrap; b.center = new THREE.Vector3();
  b.parts.forEach(p => { if (!p.dir) { const d = p.home.clone(); const len = d.length(); p.dir = len > 1e-3 ? d.normalize() : new THREE.Vector3(0, 1, 0); } });
  b.size = Math.max(size.x, size.y, size.z);
  stage.add(wrap); current = { builder: b, def }; current.builder.group = wrap;
  emit('studiomodel', id);
}
function applyParts(t) {
  if (!current) return;
  const b = current.builder, ex = studio.explode * b.size * 0.45;
  b.parts.forEach(p => {
    const off = p.dir.clone().multiplyScalar(ex);
    const a = p.anim ? p.anim(t) : null;
    p.obj.position.copy(p.home).add(off); if (a) p.obj.position.add(a);
    p.obj.visible = !studio.hidden.has(p.layer);
  });
}
export const layersOf = () => current ? [...new Set(current.builder.parts.map(p => p.layer))] : [];

registerScene({
  id: 'holo', title: 'HOLOGRAM STUDIO', icon: '✦', controls: 'orbit', root,
  camera: { pos: [0, 1.2, 7], target: [0, 0, 0] }, fog: 0.03, stars: true, bloom: 0.9,
  pickables: () => current ? [current.builder.group] : [],
  onPick(obj) {
    let o = obj; while (o && !o.userData.part) o = o.parent; const p = o?.userData.part; if (!p) return;
    studio.sel = p; selBox.setFromObject(p.obj); selBox.visible = true;
    showInfo(p.name.toUpperCase(), `<table class="kv"><tr><td>Peça</td><td>${esc(p.name)}</td></tr><tr><td>Camada</td><td>${esc(p.layer)}</td></tr><tr><td>Modelo</td><td>${esc(current.def.name)}</td></tr></table><div class="row-ctl"><button class="btn-v" onclick="window.__visionHideLayer && window.__visionHideLayer('${esc(p.layer)}')">Esconder camada</button></div>`, '✦');
  },
  describe: () => current ? `${current.def.name}: ${current.def.info}` : 'Estúdio de hologramas.',
  update(dt, t) {
    if (!current) loadModel(studio.modelId);
    if (studio.auto) stage.rotation.y += dt * 0.25 * settings.speed;
    current.builder.anims.forEach(fn => fn(t, dt));
    applyParts(t);
    if (studio.sel && selBox.visible) selBox.setFromObject(studio.sel.obj);
    padRing.rotation.z += dt * 0.2;
  },
  enter() { openStudio(); },
});
window.__visionHideLayer = layer => { studio.hidden.add(layer); selBox.visible = false; window.dispatchEvent(new Event('vision-studio-refresh')); };

export function openStudio(cat, modelId) {
  if ((cat || modelId) && isOpen('studio')) closeWindow('studio');
  if (modelId) loadModel(modelId);
  else if (cat) { const first = catModels(cat)[0]; if (first) loadModel(first[0]); }
  return openWindow('studio', {
    title: 'HOLOGRAM STUDIO', icon: '✦', w: 360, h: 560, x: innerWidth - 380, y: 70,
    content(body) {
      let activeCat = cat || current?.def.cat || 'Motores';
      const render = () => {
        const list = activeCat === 'Importados' ? Object.entries(studio.imported) : catModels(activeCat);
        const layers = layersOf();
        body.innerHTML = `
          <label class="sl">Categoria <select id="stCat">${CATS.map(c => `<option ${c === activeCat ? 'selected' : ''}>${c}</option>`).join('')}</select></label>
          <div class="planet-list">${list.map(([id, m]) => `<button class="chip ${id === studio.modelId ? 'on' : ''}" data-m="${id}">${esc(m.name)}</button>`).join('') || '<span class="muted small">Nenhum modelo nesta categoria ainda.</span>'}</div>
          <p class="small">${esc(current?.def.info || '')}</p>
          <label class="sl">Vista explodida <input type="range" id="stEx" min="0" max="1" step="0.01" value="${studio.explode}"></label>
          <div class="row-ctl"><button class="btn-v" id="stRestore">↺ Restaurar modelo</button><label><input type="checkbox" id="stAuto" ${studio.auto ? 'checked' : ''}> Girar</label></div>
          <div class="row-ctl"><label><input type="radio" name="stMode" value="holo" ${studio.mode === 'holo' ? 'checked' : ''}> Holograma</label><label><input type="radio" name="stMode" value="solid" ${studio.mode === 'solid' ? 'checked' : ''}> Sólido</label></div>
          <div class="sub-h">CAMADAS</div>
          <div class="layers">${layers.map(l => `<label><input type="checkbox" data-layer="${esc(l)}" ${studio.hidden.has(l) ? '' : 'checked'}> ${esc(l)}</label>`).join('')}</div>
          <div class="sub-h">PEÇAS (${current ? current.builder.parts.length : 0})</div>
          <div class="parts">${current ? [...new Map(current.builder.parts.map(p => [p.name, p])).values()].slice(0, 40).map((p, i) => `<button class="chip" data-part="${i}">${esc(p.name)}</button>`).join('') : ''}</div>
          <div class="sub-h">IMPORTAR MODELO 3D</div>
          <label class="btn-v file">📂 Abrir .glb / .gltf<input type="file" id="stFile" accept=".glb,.gltf" hidden></label>
          <div class="muted small">O arquivo é aberto só no seu navegador; nada é enviado. Use .glb (tudo em um arquivo).</div>`;
        body.querySelector('#stCat').onchange = e => { activeCat = e.target.value; const f = (activeCat === 'Importados' ? Object.entries(studio.imported) : catModels(activeCat))[0]; if (f) loadModel(f[0]); render(); };
        body.querySelectorAll('[data-m]').forEach(b => b.onclick = () => { loadModel(b.dataset.m); render(); });
        body.querySelector('#stEx').oninput = e => { studio.explode = +e.target.value; };
        body.querySelector('#stRestore').onclick = () => { studio.explode = 0; studio.hidden.clear(); stage.rotation.set(0, 0, 0); selBox.visible = false; emit('resetview'); render(); };
        body.querySelector('#stAuto').onchange = e => { studio.auto = e.target.checked; };
        body.querySelectorAll('[name=stMode]').forEach(r => r.onchange = () => { studio.mode = r.value; loadModel(studio.modelId); render(); });
        body.querySelectorAll('[data-layer]').forEach(c => c.onchange = () => { if (c.checked) studio.hidden.delete(c.dataset.layer); else studio.hidden.add(c.dataset.layer); });
        const uniq = current ? [...new Map(current.builder.parts.map(p => [p.name, p])).values()] : [];
        body.querySelectorAll('[data-part]').forEach(b => b.onclick = () => { const p = uniq[+b.dataset.part]; studio.sel = p; selBox.setFromObject(p.obj); selBox.visible = true; });
        body.querySelector('#stFile').onchange = e => { const f = e.target.files[0]; if (f) importModel(f).then(() => { activeCat = 'Importados'; render(); }); };
      };
      render();
      const onModel = () => render();
      window.addEventListener('vision-studio-refresh', onModel);
      return () => window.removeEventListener('vision-studio-refresh', onModel);
    },
  });
}

function importModel(file) {
  return new Promise(resolve => {
    const reader = new FileReader();
    reader.onload = () => {
      const loader = new GLTFLoader();
      loader.parse(reader.result, '', gltf => {
        const id = 'imp_' + Date.now();
        const src = gltf.scene;
        studio.imported[id] = { name: file.name.replace(/\.(glb|gltf)$/i, ''), cat: 'Importados', imported: true, info: `Modelo importado do arquivo ${file.name}.`, build(b) {
          const clone = src.clone(true);
          clone.children.slice().forEach((ch, i) => {
            b.group.add(ch);
            const p = { obj: ch, name: ch.name || `Parte ${i + 1}`, layer: ch.name || `Parte ${i + 1}`, home: ch.position.clone(), dir: null };
            ch.traverse(x => { x.userData.part = p; }); b.parts.push(p);
          });
        } };
        notify('Modelo importado', file.name, 'ok');
        loadModel(id); resolve();
      }, err => { notify('Falha ao importar', err.message || 'Arquivo incompatível', 'err'); resolve(); });
    };
    reader.readAsArrayBuffer(file);
  });
}

/* ===================== GARAGE ===================== */
const garage = new THREE.Group();
{
  const floor = new THREE.Mesh(new THREE.CircleGeometry(9, 64), new THREE.MeshStandardMaterial({ color: 0x0b0f15, metalness: 0.9, roughness: 0.25 }));
  floor.rotation.x = -Math.PI / 2; floor.position.y = -0.62; garage.add(floor);
  const turn = new THREE.Mesh(new THREE.CylinderGeometry(2.6, 2.6, 0.08, 64), new THREE.MeshStandardMaterial({ color: 0x1a222d, metalness: 0.8, roughness: 0.3 })); turn.position.y = -0.6; garage.add(turn);
  const r = ring(2.62, M.line(0.9)); r.rotation.x = -Math.PI / 2; r.position.y = -0.55; garage.add(r);
  for (let i = 0; i < 6; i++) { const strip = new THREE.Mesh(new THREE.BoxGeometry(0.1, 0.05, 4), solidMat('glow', 0xffffff)); const a = i / 6 * Math.PI * 2; strip.position.set(Math.cos(a) * 7, 4, Math.sin(a) * 7); strip.lookAt(0, 4, 0); garage.add(strip); }
  const s1 = new THREE.SpotLight(0xffffff, 120, 30, 0.6, 0.5); s1.position.set(4, 7, 4); garage.add(s1); garage.add(s1.target);
  const s2 = new THREE.SpotLight(0x88ccff, 80, 30, 0.6, 0.5); s2.position.set(-5, 6, -3); garage.add(s2); garage.add(s2.target);
}
const carStage = new THREE.Group(); garage.add(carStage);
const GAR = {
  sport: { name: 'Esportivo', build: b => buildCar(b), info: 'Esportivo de motor dianteiro, 2 portas.' },
  super: { name: 'Supercarro', build: b => buildSuper(b), info: 'Supercarro futurista em cunha com portas tipo tesoura e motor central.' },
  moto: { name: 'Motocicleta', build: b => buildMoto(b), info: 'Moto esportiva com motor visível entre as rodas.' },
  ship: { name: 'Nave', build: b => buildShip(b), info: 'Nave estelar fictícia.' },
  jet: { name: 'Aeronave', build: b => buildPlane(b), info: 'Jato executivo.' },
  rover: { name: 'Explorador', build: b => buildRover(b), info: 'Veículo explorador 6×6 para terrenos extremos.' },
};
function buildSuper(b) {
  const P = { mat: 'paint' };
  const s = new THREE.Shape(); s.moveTo(-1.1, 0); s.lineTo(1.15, 0); s.lineTo(1.15, 0.18); s.lineTo(0.2, 0.48); s.lineTo(-0.6, 0.5); s.lineTo(-1.1, 0.3); s.lineTo(-1.1, 0);
  const g = new THREE.ExtrudeGeometry(s, { depth: 0.9, bevelEnabled: true, bevelSize: 0.04, bevelThickness: 0.04, bevelSegments: 2 }); g.translate(0, 0.1, -0.45);
  b.part(g, 'Carroceria', 'Carroceria', [0, 0, 0], [0, 0, 0], P);
  b.part(box(0.7, 0.18, 0.7), 'Cabine', 'Cabine', [-0.15, 0.55, 0], [0, 0, -0.12], { mat: 'glass', sec: true });
  const doors = [];
  [-1, 1].forEach(sg => { const pv = new THREE.Group(); pv.position.set(0.25, 0.4, sg * 0.5); b.group.add(pv); b.part(box(0.7, 0.25, 0.03), sg < 0 ? 'Porta tesoura esquerda' : 'Porta tesoura direita', 'Portas', [-0.35, 0, 0], [0, 0, 0], { ...P, parent: pv }); doors.push({ pivot: pv, s: sg, scissor: true }); });
  b.doors = doors;
  [[0.75, 0.5], [-0.75, 0.5], [0.75, -0.5], [-0.75, -0.5]].forEach(([x, z], i) => { const w = b.part(new THREE.CylinderGeometry(0.22, 0.22, 0.2, 24), 'Roda ' + (i + 1), 'Rodas', [x, 0.22, z], [Math.PI / 2, 0, 0], { mat: 'rubber' }); b.anims.push((t, dt) => { if (b.spin) w.rotation.y += dt * 10; }); });
  b.part(box(0.6, 0.25, 0.55), 'Motor central V12', 'Motor', [-0.65, 0.35, 0], [0, 0, 0], { mat: 'chrome', sec: true, dir: [0, 1.5, 0] });
  b.part(box(0.04, 0.05, 0.9), 'Faixa de LED', 'Iluminação', [1.17, 0.2, 0], [0, 0, 0], { mat: 'glow', color: 0xffffff });
  b.part(box(0.04, 0.05, 0.9), 'Lanterna traseira', 'Iluminação', [-1.13, 0.3, 0], [0, 0, 0], { mat: 'glow', color: 0xff2030 });
  b.group.position.y = -0.4;
}
function buildMoto(b) {
  const P = { mat: 'paint' };
  [-0.6, 0.6].forEach((x, i) => { const w = b.part(new THREE.TorusGeometry(0.3, 0.07, 12, 32), i ? 'Roda dianteira' : 'Roda traseira', 'Rodas', [x, 0.3, 0], [0, 0, 0], { mat: 'rubber' }); b.anims.push((t, dt) => { if (b.spin) w.rotation.z -= dt * 8; }); b.part(cyl(0.05, 0.05, 0.16, 12), 'Cubo', 'Rodas', [x, 0.3, 0], [Math.PI / 2, 0, 0], { mat: 'chrome' }); });
  b.part(box(0.6, 0.22, 0.26), 'Tanque', 'Carenagem', [0.1, 0.72, 0], [0, 0, -0.1], P);
  b.part(box(0.5, 0.08, 0.24), 'Banco', 'Carenagem', [-0.35, 0.72, 0], [0, 0, 0.05], { mat: 'dark' });
  b.part(box(0.38, 0.3, 0.22), 'Motor', 'Motor', [0, 0.42, 0], [0, 0, 0], { mat: 'chrome', sec: true, dir: [0, -1, 0] });
  b.part(cyl(0.025, 0.025, 0.8, 8), 'Garfo dianteiro', 'Chassi', [0.5, 0.62, 0], [0, 0, 0.45], { mat: 'chrome' });
  b.part(cyl(0.02, 0.02, 0.5, 8), 'Guidão', 'Chassi', [0.38, 1.0, 0], [Math.PI / 2, 0, 0], { mat: 'dark' });
  b.part(box(0.25, 0.2, 0.28), 'Carenagem frontal', 'Carenagem', [0.48, 0.85, 0], [0, 0, -0.5], P);
  b.part(box(0.03, 0.06, 0.1), 'Farol', 'Iluminação', [0.62, 0.86, 0], [0, 0, 0], { mat: 'glow', color: 0xfff4d0 });
  b.group.position.y = -0.55;
}
function buildRover(b) {
  const P = { mat: 'paint' };
  b.part(box(2, 0.45, 1.1), 'Cabine blindada', 'Carroceria', [0, 0.75, 0], [0, 0, 0], P);
  b.part(box(0.6, 0.3, 1.0), 'Para-brisa', 'Cabine', [0.75, 1.05, 0], [0, 0, -0.4], { mat: 'glass', sec: true });
  for (let i = 0; i < 3; i++) for (const z of [-0.65, 0.65]) { const w = b.part(new THREE.CylinderGeometry(0.3, 0.3, 0.25, 20), 'Roda', 'Rodas', [(i - 1) * 0.75, 0.3, z], [Math.PI / 2, 0, 0], { mat: 'rubber', dir: [0, -0.3, Math.sign(z)] }); b.anims.push((t, dt) => { if (b.spin) w.rotation.y += dt * 4; }); }
  b.part(box(0.8, 0.05, 1.3), 'Painel solar', 'Energia', [-0.4, 1.02, 0], [0, 0, 0], { mat: 'glow', color: 0x1b4bff, dir: [0, 1, 0] });
  b.part(cyl(0.03, 0.03, 0.6, 8), 'Antena', 'Comunicação', [-0.8, 1.35, 0.4], [0, 0, 0], { mat: 'chrome' });
  b.part(box(0.5, 0.25, 0.5), 'Motor elétrico', 'Motor', [0, 0.55, 0], [0, 0, 0], { mat: 'chrome', sec: true, dir: [0, 1.6, 0] });
  b.group.position.y = -0.6;
}
const gar = { id: store.get('garage:id', 'super'), color: store.get('garage:color', '#c81d25'), doors: false, engine: false, spin: true, turn: true };
let garModel = null;
const paintMat = new THREE.MeshStandardMaterial({ color: gar.color, metalness: 0.7, roughness: 0.22, transparent: true });
export function loadVehicle(id) {
  if (garModel) { carStage.remove(garModel.group); disposeTree(garModel.group); }
  gar.id = id; store.set('garage:id', id);
  const b = new Builder('solid', paintMat); GAR[id].build(b); b.spin = gar.spin;
  carStage.add(b.group); garModel = b;
  garModel.group.scale.setScalar(id === 'moto' ? 1.6 : id === 'ship' || id === 'jet' ? 1.3 : 1.5);
  applyGarage();
}
function applyGarage() {
  if (!garModel) return;
  paintMat.color.set(gar.color);
  paintMat.opacity = gar.engine ? 0.18 : 1; paintMat.depthWrite = !gar.engine;
  garModel.spin = gar.spin;
}
registerScene({
  id: 'garage', title: 'GARAGE', icon: '🏎', controls: 'orbit', root: garage,
  camera: { pos: [4.5, 2, 5.5], target: [0, 0, 0] }, fog: 0.04, stars: false, bloom: 0.6,
  pickables: () => garModel ? [garModel.group] : [],
  onPick(obj) { let o = obj; while (o && !o.userData.part) o = o.parent; if (o) showInfo(o.userData.part.name.toUpperCase(), `<p>Peça do veículo <b>${GAR[gar.id].name}</b>.</p><table class="kv"><tr><td>Sistema</td><td>${esc(o.userData.part.layer)}</td></tr></table>`, '🏎'); },
  describe: () => `Garagem com o veículo ${GAR[gar.id].name}: ${GAR[gar.id].info}`,
  update(dt, t) {
    if (!garModel) loadVehicle(gar.id);
    if (gar.turn) carStage.rotation.y += dt * 0.3 * settings.speed;
    garModel.anims.forEach(fn => fn(t, dt));
    (garModel.doors || []).forEach(d => {
      const target = gar.doors ? 1 : 0; d.k = (d.k || 0) + (target - (d.k || 0)) * Math.min(1, dt * 4);
      if (d.scissor) d.pivot.rotation.z = d.k * 1.2; else d.pivot.rotation.y = -d.s * d.k * 1.1;
    });
  },
  enter() { openGarage(); },
});
export function openGarage() {
  return openWindow('garagepanel', {
    title: 'GARAGE', icon: '🏎', w: 300, h: 360, x: innerWidth - 320, y: 80,
    content(body) {
      const render = () => {
        body.innerHTML = `
          <div class="planet-list">${Object.entries(GAR).map(([id, v]) => `<button class="chip ${id === gar.id ? 'on' : ''}" data-v="${id}">${v.name}</button>`).join('')}</div>
          <p class="small">${GAR[gar.id].info}</p>
          <label class="sl">Cor da pintura <input type="color" id="gaC" value="${gar.color}"></label>
          <div class="row-ctl"><button class="btn-v" id="gaD" ${garModel?.doors ? '' : 'disabled'}>${gar.doors ? 'Fechar portas' : 'Abrir portas'}</button><button class="btn-v" id="gaE">${gar.engine ? 'Esconder motor' : 'Ver motor'}</button></div>
          <label><input type="checkbox" id="gaT" ${gar.turn ? 'checked' : ''}> Plataforma giratória</label>
          <label><input type="checkbox" id="gaS" ${gar.spin ? 'checked' : ''}> Rodas girando</label>`;
        body.querySelectorAll('[data-v]').forEach(b => b.onclick = () => { loadVehicle(b.dataset.v); render(); });
        body.querySelector('#gaC').oninput = e => { gar.color = e.target.value; store.set('garage:color', gar.color); applyGarage(); };
        body.querySelector('#gaD').onclick = () => { gar.doors = !gar.doors; render(); };
        body.querySelector('#gaE').onclick = () => { gar.engine = !gar.engine; applyGarage(); render(); };
        body.querySelector('#gaT').onchange = e => { gar.turn = e.target.checked; };
        body.querySelector('#gaS').onchange = e => { gar.spin = e.target.checked; applyGarage(); };
      };
      if (!garModel) loadVehicle(gar.id);
      render();
    },
  });
}

/* ===================== AVATAR STUDIO ===================== */
const avRoot = new THREE.Group();
{
  const pad = new THREE.Mesh(new THREE.CylinderGeometry(1.4, 1.5, 0.12, 48), new THREE.MeshStandardMaterial({ color: 0x111822, metalness: 0.8, roughness: 0.3 })); pad.position.y = -0.06; avRoot.add(pad);
  const r = ring(1.45, M.line(0.9)); r.rotation.x = -Math.PI / 2; r.position.y = 0.01; avRoot.add(r);
  const k = new THREE.PointLight(0xffffff, 30, 12); k.position.set(2, 3, 3); avRoot.add(k);
}
const av = Object.assign({ body: 'atletico', suit: 'tatico', helmet: 'visor', armor: 'leve', c1: '#1b2430', c2: '#22d3ff', pose: 'neutra', expr: 'feliz' }, store.get('avatar', {}));
let avatar = null;
function faceTexture(expr, visor) {
  const c = document.createElement('canvas'); c.width = 128; c.height = 128; const g = c.getContext('2d');
  g.fillStyle = visor ? '#05070a' : '#d9b49a'; g.fillRect(0, 0, 128, 128);
  g.fillStyle = visor ? av.c2 : '#1b1b1b'; g.strokeStyle = g.fillStyle; g.lineWidth = 6; g.lineCap = 'round';
  const eyes = (h = 10) => { g.fillRect(36, 52, 14, h); g.fillRect(78, 52, 14, h); };
  if (expr === 'feliz') { eyes(); g.beginPath(); g.arc(64, 78, 18, 0.15 * Math.PI, 0.85 * Math.PI); g.stroke(); }
  else if (expr === 'surpreso') { g.beginPath(); g.arc(43, 56, 8, 0, 7); g.arc(85, 56, 8, 0, 7); g.fill(); g.beginPath(); g.arc(64, 90, 9, 0, 7); g.stroke(); }
  else if (expr === 'determinado') { g.beginPath(); g.moveTo(32, 46); g.lineTo(52, 54); g.moveTo(96, 46); g.lineTo(76, 54); g.stroke(); eyes(6); g.beginPath(); g.moveTo(48, 90); g.lineTo(80, 90); g.stroke(); }
  else { eyes(); g.beginPath(); g.moveTo(50, 88); g.lineTo(78, 88); g.stroke(); }
  const t = new THREE.CanvasTexture(c); t.colorSpace = THREE.SRGBColorSpace; return t;
}
function buildAvatar() {
  if (avatar) { avRoot.remove(avatar.g); disposeTree(avatar.g); }
  const w = { atletico: 1, esguio: 0.82, robusto: 1.22 }[av.body];
  const suit = new THREE.MeshStandardMaterial({ color: av.suit === 'espacial' ? 0xeef2f6 : av.c1, metalness: av.suit === 'espacial' ? 0.1 : 0.4, roughness: 0.5 });
  const acc = new THREE.MeshStandardMaterial({ color: av.c2, emissive: av.c2, emissiveIntensity: av.suit === 'neon' ? 2.2 : 0.6 });
  const arm = new THREE.MeshStandardMaterial({ color: av.c1, metalness: 0.85, roughness: 0.25 });
  const skin = new THREE.MeshStandardMaterial({ color: 0xd9b49a, roughness: 0.7 });
  const g = new THREE.Group(), A = { g };
  const m = (geo, mat, par, x = 0, y = 0, z = 0) => { const o = new THREE.Mesh(geo, mat); o.position.set(x, y, z); par.add(o); return o; };
  const gr = (par, x = 0, y = 0, z = 0) => { const o = new THREE.Group(); o.position.set(x, y, z); par.add(o); return o; };
  const hip = gr(g, 0, 0.95, 0); A.hip = hip;
  ['L', 'R'].forEach((s, i) => {
    const sx = (i ? 1 : -1) * 0.12 * w; const leg = gr(hip, sx, 0, 0);
    m(new THREE.CapsuleGeometry(0.075 * w, 0.32, 4, 10), suit, leg, 0, -0.22, 0);
    const knee = gr(leg, 0, -0.45, 0); m(new THREE.CapsuleGeometry(0.065 * w, 0.32, 4, 10), suit, knee, 0, -0.22, 0);
    m(new THREE.BoxGeometry(0.11 * w, 0.07, 0.24), arm, knee, 0, -0.44, 0.04);
    if (av.armor === 'pesada') m(new THREE.BoxGeometry(0.14 * w, 0.2, 0.08), arm, knee, 0, -0.2, 0.07);
    if (av.suit === 'neon') m(new THREE.BoxGeometry(0.012, 0.6, 0.012), acc, leg, 0.07 * w, -0.45, 0.05);
    A['leg' + s] = leg; A['knee' + s] = knee;
  });
  const torso = gr(hip, 0, 0, 0); A.torso = torso;
  m(new THREE.CapsuleGeometry(0.2 * w, 0.4, 4, 14), suit, torso, 0, 0.32, 0).scale.set(1, 1, 0.75);
  if (av.suit === 'espacial') { m(new THREE.BoxGeometry(0.34 * w, 0.4, 0.16), suit, torso, 0, 0.38, -0.2); m(new THREE.TorusGeometry(0.14, 0.035, 8, 24), arm, torso, 0, 0.66, 0).rotation.x = Math.PI / 2; }
  if (av.suit === 'tatico') { m(new THREE.BoxGeometry(0.4 * w, 0.03, 0.3), acc, torso, 0, 0.18, 0); m(new THREE.BoxGeometry(0.03, 0.35, 0.27), acc, torso, 0.1, 0.38, 0); }
  if (av.suit === 'neon') { m(new THREE.TorusGeometry(0.2 * w, 0.01, 6, 32), acc, torso, 0, 0.3, 0).rotation.x = Math.PI / 2; m(new THREE.BoxGeometry(0.012, 0.4, 0.012), acc, torso, 0, 0.36, 0.15); }
  if (av.armor !== 'nenhuma') { m(new THREE.BoxGeometry(0.36 * w, 0.28, 0.08), arm, torso, 0, 0.42, 0.13); m(new THREE.CylinderGeometry(0.04, 0.04, 0.01, 20), acc, torso, 0, 0.44, 0.175).rotation.x = Math.PI / 2; }
  ['L', 'R'].forEach((s, i) => {
    const sg = i ? 1 : -1; const sh = gr(torso, sg * 0.27 * w, 0.58, 0);
    if (av.armor !== 'nenhuma') m(new THREE.SphereGeometry((av.armor === 'pesada' ? 0.12 : 0.09) * w, 14, 10, 0, Math.PI * 2, 0, Math.PI / 2), arm, sh, 0, 0.02, 0);
    m(new THREE.CapsuleGeometry(0.06 * w, 0.26, 4, 10), suit, sh, 0, -0.17, 0);
    const el = gr(sh, 0, -0.35, 0); m(new THREE.CapsuleGeometry(0.052 * w, 0.24, 4, 10), suit, el, 0, -0.15, 0);
    if (av.armor === 'pesada') m(new THREE.CylinderGeometry(0.07 * w, 0.06 * w, 0.16, 12), arm, el, 0, -0.2, 0);
    m(new THREE.SphereGeometry(0.055, 12, 10), av.helmet === 'fechado' || av.suit === 'espacial' ? arm : skin, el, 0, -0.32, 0);
    A['arm' + s] = sh; A['elbow' + s] = el;
  });
  m(new THREE.CylinderGeometry(0.05, 0.06, 0.08, 12), suit, torso, 0, 0.68, 0);
  const head = gr(torso, 0, 0.82, 0); A.head = head;
  const visorFace = av.helmet === 'fechado';
  const face = m(new THREE.SphereGeometry(0.13, 28, 20), new THREE.MeshStandardMaterial({ map: faceTexture(av.expr, visorFace), roughness: 0.6 }), head);
  face.rotation.y = -Math.PI / 2;
  if (av.helmet === 'visor') { const v = m(new THREE.TorusGeometry(0.135, 0.022, 8, 32, Math.PI), acc, head, 0, 0.03, 0); v.rotation.set(0, 0, 0); m(new THREE.SphereGeometry(0.14, 20, 12, 0, Math.PI * 2, 0, Math.PI / 2.4), arm, head, 0, 0.02, 0); }
  if (av.helmet === 'fechado') { m(new THREE.SphereGeometry(0.16, 28, 20, Math.PI * 0.35, Math.PI * 1.3), arm, head).rotation.y = Math.PI; m(new THREE.BoxGeometry(0.05, 0.02, 0.3), acc, head, 0, 0.15, 0); }
  avatar = A; avRoot.add(g);
  store.set('avatar', av);
}
const POSES = {
  neutra: () => ({ armL: [0, 0, -0.1], armR: [0, 0, 0.1], elL: [0, 0, 0], elR: [0, 0, 0], legL: 0, legR: 0, kneeL: 0, kneeR: 0, hipY: 0.95 }),
  heroi: () => ({ armL: [0, 0, -0.7], armR: [0, 0, 0.7], elL: [0, 0, 1.6], elR: [0, 0, -1.6], legL: 0.12, legR: -0.12, kneeL: 0, kneeR: 0, hipY: 0.95, legSpread: 0.15 }),
  acenar: t => ({ armL: [0, 0, -0.1], armR: [0, 0, 2.6], elL: [0, 0, 0], elR: [0, 0, 0.4 + Math.sin(t * 9) * 0.4], legL: 0, legR: 0, kneeL: 0, kneeR: 0, hipY: 0.95 }),
  tpose: () => ({ armL: [0, 0, -1.57], armR: [0, 0, 1.57], elL: [0, 0, 0], elR: [0, 0, 0], legL: 0, legR: 0, kneeL: 0, kneeR: 0, hipY: 0.95 }),
  meditacao: t => ({ armL: [-0.3, 0, -0.35], armR: [-0.3, 0, 0.35], elL: [-1.2, 0, 0], elR: [-1.2, 0, 0], legL: -1.4, legR: -1.4, kneeL: 2.4, kneeR: 2.4, hipY: 0.42 + Math.sin(t * 1.2) * 0.03, legSpreadY: 0.9 }),
  correr: t => { const s = Math.sin(t * 9); return { armL: [s * 0.9, 0, -0.1], armR: [-s * 0.9, 0, 0.1], elL: [-1.1, 0, 0], elR: [-1.1, 0, 0], legL: -s * 0.8, legR: s * 0.8, kneeL: Math.max(0, s) * 1.2, kneeR: Math.max(0, -s) * 1.2, hipY: 0.95 + Math.abs(Math.cos(t * 9)) * 0.05 }; },
};
registerScene({
  id: 'avatar', title: 'AVATAR STUDIO', icon: '🧑‍🚀', controls: 'orbit', root: avRoot,
  camera: { pos: [0, 1.3, 3.6], target: [0, 1, 0] }, fog: 0.04, stars: true, bloom: 0.6,
  pickables: () => avatar ? [avatar.g] : [],
  onPick() { openAvatar(); },
  describe: () => `Avatar com corpo ${av.body}, traje ${av.suit}, capacete ${av.helmet} e armadura ${av.armor}.`,
  update(dt, t) {
    if (!avatar) buildAvatar();
    const p = POSES[av.pose](t), A = avatar, k = 1 - Math.exp(-10 * dt);
    const setR = (o, r) => { o.rotation.x += (r[0] - o.rotation.x) * k; o.rotation.y += (r[1] - o.rotation.y) * k; o.rotation.z += (r[2] - o.rotation.z) * k; };
    setR(A.armL, p.armL); setR(A.armR, p.armR); setR(A.elbowL, p.elL); setR(A.elbowR, p.elR);
    A.legL.rotation.x += (p.legL - A.legL.rotation.x) * k; A.legR.rotation.x += (p.legR - A.legR.rotation.x) * k;
    A.legL.rotation.y += ((p.legSpreadY || 0) - A.legL.rotation.y) * k; A.legR.rotation.y += (-(p.legSpreadY || 0) - A.legR.rotation.y) * k;
    A.legL.rotation.z += (-(p.legSpread || 0) - A.legL.rotation.z) * k; A.legR.rotation.z += ((p.legSpread || 0) - A.legR.rotation.z) * k;
    A.kneeL.rotation.x += (p.kneeL - A.kneeL.rotation.x) * k; A.kneeR.rotation.x += (p.kneeR - A.kneeR.rotation.x) * k;
    A.hip.position.y += (p.hipY - A.hip.position.y) * k;
    A.head.rotation.y = state.hand && state.hand.active && !state.hand.pinch ? (state.hand.x - 0.5) * 1.6 : Math.sin(t * 0.5) * 0.3;
    if (av.turn !== false) A.g.rotation.y += dt * 0.35 * settings.speed;
  },
  enter() { openAvatar(); },
});
export function openAvatar() {
  return openWindow('avatarpanel', {
    title: 'AVATAR STUDIO', icon: '🧑‍🚀', w: 310, h: 470, x: innerWidth - 330, y: 80,
    content(body) {
      const sel = (k, label, opts) => `<label class="sl">${label} <select data-k="${k}">${opts.map(([v, l]) => `<option value="${v}" ${av[k] === v ? 'selected' : ''}>${l}</option>`).join('')}</select></label>`;
      body.innerHTML = `
        ${sel('body', 'Modelo', [['atletico', 'Atlético'], ['esguio', 'Esguio'], ['robusto', 'Robusto']])}
        ${sel('suit', 'Roupa', [['tatico', 'Traje tático'], ['espacial', 'Traje espacial'], ['neon', 'Jaqueta neon']])}
        ${sel('helmet', 'Capacete', [['nenhum', 'Nenhum'], ['visor', 'Visor'], ['fechado', 'Capacete fechado (LED)']])}
        ${sel('armor', 'Armadura (fictícia)', [['nenhuma', 'Nenhuma'], ['leve', 'Leve'], ['pesada', 'Pesada']])}
        ${sel('pose', 'Pose', [['neutra', 'Neutra'], ['heroi', 'Herói'], ['acenar', 'Acenar'], ['tpose', 'T-Pose'], ['meditacao', 'Meditação'], ['correr', 'Correr']])}
        ${sel('expr', 'Expressão', [['feliz', 'Feliz'], ['neutra', 'Neutra'], ['surpreso', 'Surpreso'], ['determinado', 'Determinado']])}
        <div class="row-ctl"><label>Cor principal <input type="color" data-c="c1" value="${av.c1}"></label><label>Detalhes <input type="color" data-c="c2" value="${av.c2}"></label></div>
        <label><input type="checkbox" id="avTurn" ${av.turn !== false ? 'checked' : ''}> Girar 360°</label>
        <div class="muted small">Com a câmera ligada, mova a mão aberta: o avatar acompanha com a cabeça. Pinça e arraste para girar.</div>`;
      body.querySelectorAll('[data-k]').forEach(s => s.onchange = () => { av[s.dataset.k] = s.value; if (s.dataset.k !== 'pose') buildAvatar(); else store.set('avatar', av); });
      body.querySelectorAll('[data-c]').forEach(c => c.oninput = () => { av[c.dataset.c] = c.value; buildAvatar(); });
      body.querySelector('#avTurn').onchange = e => { av.turn = e.target.checked; store.set('avatar', av); };
    },
  });
}
