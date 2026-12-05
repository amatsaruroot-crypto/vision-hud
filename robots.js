/* ROBOT UNIVERSE · 12 robôs originais procedurais + Robot Lab + Robotics Lab (programação visual) */
import { THREE, registerScene, M, ring, glowSprite, state, lerp, clamp, emit, esc, store, beep, chime, settings } from './ctx.js';
import { CSS2DObject } from 'three/addons/renderers/CSS2DRenderer.js';
import { openWindow, notify, isOpen } from './wm.js';

export const ROBOTS = [
  { id: 'atlas', name: 'ATLAS', role: 'Robô humanoide', type: 'humanoid', color: '#c9d4e0', accent: '#22d3ff', head: 'box', eyes: 'visor', bulk: 1.0, shoulders: 'pads', chest: 'core',
    desc: 'Humanoide de uso geral, equilibrado e ágil. É a referência de locomoção bípede do laboratório.', specs: ['1,90 m', '89 kg', '12 km/h', '10 h', 7] },
  { id: 'nexus', name: 'NEXUS', role: 'Assistente pessoal', type: 'drone', color: '#eef2f7', accent: '#39ff88',
    desc: 'Assistente flutuante que acompanha o usuário, organiza tarefas e projeta informações.', specs: ['0,60 m', '6 kg', '25 km/h', '14 h', 2] },
  { id: 'titan', name: 'TITAN', role: 'Robô gigante', type: 'giant', color: '#5b636e', accent: '#ffb020', head: 'box', eyes: 'mono', bulk: 1.5, shoulders: 'pads', chest: 'grid',
    desc: 'Gigante de construção pesada. Ergue estruturas e move cargas que nenhum outro robô consegue.', specs: ['3,40 m', '1.800 kg', '6 km/h', '6 h', 10] },
  { id: 'orion', name: 'ORION', role: 'Explorador espacial', type: 'rover', color: '#d9d2c3', accent: '#ff7a29',
    desc: 'Rover de exploração planetária com 6 rodas, braço de coleta e painéis solares.', specs: ['1,60 m', '420 kg', '4 km/h', '30 dias', 6] },
  { id: 'ares', name: 'ARES', role: 'Segurança (fictício)', type: 'humanoid', color: '#2a2f3a', accent: '#ff3b5c', head: 'visor', eyes: 'visor', bulk: 1.25, shoulders: 'shields', chest: 'core',
    desc: 'Guardião fictício de instalações. Usa escudos de energia defensivos e sensores de perímetro.', specs: ['2,10 m', '160 kg', '18 km/h', '12 h', 8] },
  { id: 'echo', name: 'ECHO', role: 'Comunicação', type: 'slim', color: '#f2f2f2', accent: '#b36bff', head: 'sphere', eyes: 'dual', antenna: true, bulk: 0.9, chest: 'ring',
    desc: 'Especialista em comunicação: traduz idiomas, retransmite sinais e coordena outros robôs.', specs: ['1,75 m', '55 kg', '10 km/h', '20 h', 3] },
  { id: 'omega', name: 'OMEGA', role: 'Experimental', type: 'humanoid', color: '#1a1a22', accent: '#ff3bd4', head: 'cyl', eyes: 'tri', bulk: 1.1, shoulders: 'pads', chest: 'ring',
    desc: 'Protótipo experimental com núcleo de energia instável e sensores de três olhos.', specs: ['2,00 m', '120 kg', '22 km/h', '4 h', 9] },
  { id: 'nova', name: 'NOVA', role: 'Pesquisa', type: 'slim', color: '#dfe8ff', accent: '#4cc9ff', head: 'dome', eyes: 'dual', bulk: 0.85, chest: 'core',
    desc: 'Pesquisadora de campo: coleta amostras, analisa dados e documenta descobertas.', specs: ['1,70 m', '50 kg', '9 km/h', '16 h', 3] },
  { id: 'cyber', name: 'CYBER', role: 'Tecnológico', type: 'humanoid', color: '#101820', accent: '#00ffd0', head: 'box', eyes: 'dual', bulk: 1.0, shoulders: 'pads', chest: 'grid',
    desc: 'Robô técnico que conecta, repara e programa sistemas digitais em tempo real.', specs: ['1,85 m', '95 kg', '14 km/h', '11 h', 6] },
  { id: 'sentinel', name: 'SENTINEL', role: 'Monitoramento', type: 'spider', color: '#3b4250', accent: '#ffd23d',
    desc: 'Plataforma de 6 pernas com sensor 360° para monitorar áreas extensas em qualquer terreno.', specs: ['1,20 m', '140 kg', '8 km/h', '48 h', 5] },
  { id: 'minerva', name: 'MINERVA', role: 'Cientista', type: 'slim', color: '#f6efe6', accent: '#ff8fb1', head: 'dome', eyes: 'visor', antenna: true, bulk: 0.88, chest: 'ring',
    desc: 'Cientista-chefe do laboratório: simula experimentos e propõe hipóteses.', specs: ['1,72 m', '52 kg', '8 km/h', '18 h', 3] },
  { id: 'visionx', name: 'VISION-X', role: 'Robô principal do sistema', type: 'humanoid', color: '#0d1b2a', accent: '#22d3ff', head: 'visor', eyes: 'visor', bulk: 1.05, shoulders: 'pads', chest: 'ring', antenna: true, crest: true,
    desc: 'O robô principal do VISION OS. Integra todos os módulos e representa o sistema.', specs: ['2,00 m', '110 kg', '20 km/h', '24 h', 8] },
];
const SPEC_LABELS = ['Altura', 'Massa', 'Velocidade', 'Autonomia', 'Força'];

/* ---------- construção dos robôs ---------- */
function mk(geo, mat, parent, x = 0, y = 0, z = 0) { const m = new THREE.Mesh(geo, mat); m.position.set(x, y, z); parent.add(m); return m; }
function grp(parent, x = 0, y = 0, z = 0) { const g = new THREE.Group(); g.position.set(x, y, z); parent.add(g); return g; }

function makeRobot(cfg) {
  const saved = store.get('robot:' + cfg.id, null);
  const mats = {
    body: new THREE.MeshStandardMaterial({ color: saved?.color || cfg.color, metalness: 0.72, roughness: 0.32 }),
    dark: new THREE.MeshStandardMaterial({ color: 0x151a22, metalness: 0.6, roughness: 0.5 }),
    glow: new THREE.MeshStandardMaterial({ color: saved?.accent || cfg.accent, emissive: saved?.accent || cfg.accent, emissiveIntensity: 2.2, roughness: 0.4 }),
  };
  const g = new THREE.Group();
  const R = { cfg, mats, root: g, eyes: [], wheels: [], legs: [], anim: 'idle', prog: {}, cur: {}, phase: Math.random() * 10, blinkT: 2 + Math.random() * 3, baseY: 0 };
  ({ humanoid: buildHumanoid, giant: buildHumanoid, slim: buildHumanoid, drone: buildDrone, rover: buildRover, spider: buildSpider })[cfg.type](g, R, cfg);
  g.traverse(o => { o.userData.robotId = cfg.id; });
  return R;
}

function buildEyes(head, R, cfg, k, faceZ, eyeY = 0) {
  const gm = R.mats.glow;
  if (cfg.eyes === 'visor') { R.eyes.push(mk(new THREE.BoxGeometry(0.26 * k, 0.05 * k, 0.02 * k), gm, head, 0, eyeY, faceZ)); }
  else if (cfg.eyes === 'mono') { R.eyes.push(mk(new THREE.SphereGeometry(0.06 * k, 16, 12), gm, head, 0, eyeY, faceZ)); }
  else if (cfg.eyes === 'tri') { [-0.07, 0, 0.07].forEach((x, i) => R.eyes.push(mk(new THREE.SphereGeometry(0.025 * k, 12, 8), gm, head, x * k, eyeY + (i === 1 ? 0.04 * k : 0), faceZ))); }
  else { [-0.06, 0.06].forEach(x => R.eyes.push(mk(new THREE.SphereGeometry(0.032 * k, 12, 8), gm, head, x * k, eyeY, faceZ))); }
}

function buildHumanoid(g, R, cfg) {
  const k = cfg.type === 'giant' ? 1.6 : cfg.type === 'slim' ? 0.95 : 1;
  const w = (cfg.bulk || 1) * (cfg.type === 'slim' ? 0.78 : 1);
  const { body, dark, glow } = R.mats;
  const hipY = 0.95 * k;
  R.baseY = 0;
  // pernas
  ['L', 'R'].forEach((side, i) => {
    const sx = (i ? 1 : -1) * 0.15 * w * k;
    const leg = grp(g, sx, hipY, 0);
    mk(new THREE.CapsuleGeometry(0.085 * w * k, 0.3 * k, 4, 10), body, leg, 0, -0.22 * k, 0);
    const knee = grp(leg, 0, -0.46 * k, 0);
    mk(new THREE.SphereGeometry(0.075 * w * k, 12, 10), dark, knee);
    mk(new THREE.CapsuleGeometry(0.075 * w * k, 0.3 * k, 4, 10), body, knee, 0, -0.22 * k, 0);
    mk(new THREE.BoxGeometry(0.14 * w * k, 0.07 * k, 0.26 * k), dark, knee, 0, -0.45 * k, 0.04 * k);
    R['leg' + side] = leg; R['knee' + side] = knee;
  });
  // tronco
  const torso = grp(g, 0, hipY, 0); R.torso = torso;
  mk(new THREE.BoxGeometry(0.36 * w * k, 0.14 * k, 0.22 * k), dark, torso, 0, 0.04 * k, 0);
  mk(new THREE.CylinderGeometry(0.13 * w * k, 0.15 * w * k, 0.22 * k, 14), dark, torso, 0, 0.2 * k, 0);
  const chest = mk(new THREE.BoxGeometry(0.5 * w * k, 0.4 * k, 0.28 * k), body, torso, 0, 0.47 * k, 0);
  chest.geometry.translate(0, 0, 0);
  if (cfg.chest === 'ring') mk(new THREE.TorusGeometry(0.07 * k, 0.018 * k, 8, 24), glow, torso, 0, 0.5 * k, 0.145 * k);
  else if (cfg.chest === 'grid') { for (let i = 0; i < 3; i++) for (let j = 0; j < 2; j++) mk(new THREE.BoxGeometry(0.06 * k, 0.03 * k, 0.01), glow, torso, (i - 1) * 0.08 * k, (0.5 + j * 0.06) * k, 0.145 * k); }
  else mk(new THREE.CylinderGeometry(0.06 * k, 0.06 * k, 0.02, 20), glow, torso, 0, 0.5 * k, 0.145 * k).rotation.x = Math.PI / 2;
  // braços
  ['L', 'R'].forEach((side, i) => {
    const sgn = i ? 1 : -1;
    const arm = grp(torso, sgn * (0.29 * w + 0.03) * k, 0.62 * k, 0);
    mk(new THREE.SphereGeometry(0.085 * w * k, 12, 10), dark, arm);
    if (cfg.shoulders === 'pads') mk(new THREE.BoxGeometry(0.17 * w * k, 0.08 * k, 0.2 * k), body, arm, sgn * 0.02 * k, 0.07 * k, 0);
    if (cfg.shoulders === 'shields') { const sh = mk(new THREE.BoxGeometry(0.03 * k, 0.32 * k, 0.24 * k), glow, arm, sgn * 0.11 * k, -0.1 * k, 0); sh.material = sh.material.clone(); sh.material.emissiveIntensity = 0.8; sh.material.transparent = true; sh.material.opacity = 0.55; R.shields = (R.shields || []).concat(sh); }
    mk(new THREE.CapsuleGeometry(0.065 * w * k, 0.24 * k, 4, 10), body, arm, 0, -0.18 * k, 0);
    const elbow = grp(arm, 0, -0.37 * k, 0);
    mk(new THREE.SphereGeometry(0.06 * w * k, 10, 8), dark, elbow);
    mk(new THREE.CapsuleGeometry(0.055 * w * k, 0.22 * k, 4, 10), body, elbow, 0, -0.16 * k, 0);
    mk(new THREE.SphereGeometry(0.065 * w * k, 12, 10), dark, elbow, 0, -0.34 * k, 0);
    R['arm' + side] = arm; R['elbow' + side] = elbow;
  });
  // cabeça
  mk(new THREE.CylinderGeometry(0.05 * k, 0.06 * k, 0.1 * k, 10), dark, torso, 0, 0.72 * k, 0);
  const head = grp(torso, 0, 0.8 * k, 0); R.head = head;
  let faceZ = 0.155 * k;
  if (cfg.head === 'sphere') { mk(new THREE.SphereGeometry(0.17 * k, 24, 18), body, head, 0, 0.06 * k, 0); faceZ = 0.165 * k; }
  else if (cfg.head === 'dome') { mk(new THREE.SphereGeometry(0.16 * k, 24, 14, 0, Math.PI * 2, 0, Math.PI / 2), body, head, 0, 0.06 * k, 0); mk(new THREE.CylinderGeometry(0.16 * k, 0.15 * k, 0.12 * k, 24), dark, head, 0, 0.0, 0); faceZ = 0.155 * k; }
  else if (cfg.head === 'cyl') { mk(new THREE.CylinderGeometry(0.14 * k, 0.14 * k, 0.28 * k, 24), body, head, 0, 0.06 * k, 0); faceZ = 0.142 * k; }
  else if (cfg.head === 'visor') { mk(new THREE.BoxGeometry(0.28 * k, 0.28 * k, 0.28 * k), body, head, 0, 0.06 * k, 0); mk(new THREE.BoxGeometry(0.3 * k, 0.09 * k, 0.05 * k), dark, head, 0, 0.07 * k, 0.13 * k); faceZ = 0.161 * k; }
  else { mk(new THREE.BoxGeometry(0.28 * k, 0.28 * k, 0.28 * k), body, head, 0, 0.06 * k, 0); faceZ = 0.142 * k; }
  buildEyes(head, R, cfg, k, faceZ, 0.07 * k);
  if (cfg.antenna) { mk(new THREE.CylinderGeometry(0.008 * k, 0.008 * k, 0.22 * k, 6), dark, head, 0.08 * k, 0.3 * k, 0); mk(new THREE.SphereGeometry(0.025 * k, 10, 8), glow, head, 0.08 * k, 0.42 * k, 0); }
  if (cfg.crest) mk(new THREE.BoxGeometry(0.03 * k, 0.1 * k, 0.26 * k), glow, head, 0, 0.24 * k, 0);
  R.height = 2.0 * k;
}

function buildDrone(g, R, cfg) {
  const { body, dark, glow } = R.mats;
  const core = grp(g, 0, 1.3, 0); R.torso = core; R.head = core; R.baseY = 1.3;
  mk(new THREE.SphereGeometry(0.42, 32, 24), body, core);
  mk(new THREE.TorusGeometry(0.55, 0.035, 10, 48), glow, core).rotation.x = Math.PI / 2;
  const visor = mk(new THREE.SphereGeometry(0.43, 32, 12, -0.9, 1.8, 1.1, 0.5), dark, core); visor.rotation.y = Math.PI / 2 + Math.PI / 2;
  buildEyes(core, R, { eyes: 'dual' }, 1.6, 0.4, 0.04);
  R.ring = core.children[1];
  ['L', 'R'].forEach((side, i) => {
    const arm = grp(core, (i ? 1 : -1) * 0.48, -0.1, 0);
    mk(new THREE.CapsuleGeometry(0.05, 0.18, 4, 8), body, arm, 0, -0.12, 0);
    R['arm' + side] = arm;
  });
  mk(new THREE.ConeGeometry(0.12, 0.2, 16), glow, core, 0, -0.5, 0).rotation.x = Math.PI;
  R.height = 1.8;
}

function buildRover(g, R, cfg) {
  const { body, dark, glow } = R.mats;
  const chassis = grp(g, 0, 0.5, 0); R.torso = chassis;
  mk(new THREE.BoxGeometry(1.3, 0.3, 0.85), body, chassis);
  for (let i = 0; i < 3; i++) for (let s = -1; s <= 1; s += 2) {
    const wh = mk(new THREE.CylinderGeometry(0.2, 0.2, 0.14, 18), dark, chassis, (i - 1) * 0.5, -0.25, s * 0.5);
    wh.rotation.x = Math.PI / 2; R.wheels.push(wh);
  }
  mk(new THREE.CylinderGeometry(0.04, 0.05, 0.8, 8), dark, chassis, -0.35, 0.55, 0);
  const head = grp(chassis, -0.35, 1.0, 0); R.head = head;
  mk(new THREE.BoxGeometry(0.34, 0.2, 0.26), body, head);
  buildEyes(head, R, { eyes: 'dual' }, 1.3, 0.135, 0);
  [-1, 1].forEach(s => { const p = mk(new THREE.BoxGeometry(0.7, 0.02, 0.45), glow, chassis, 0.15, 0.2, s * 0.68); p.material = p.material.clone(); p.material.emissiveIntensity = 0.6; });
  const arm = grp(chassis, 0.6, 0.1, 0.2); R.armR = arm;
  mk(new THREE.CapsuleGeometry(0.04, 0.4, 4, 8), body, arm, 0, -0.25, 0);
  const el = grp(arm, 0, -0.5, 0); R.elbowR = el;
  mk(new THREE.CapsuleGeometry(0.035, 0.3, 4, 8), body, el, 0, -0.2, 0);
  arm.rotation.z = 1.2;
  R.height = 1.6;
}

function buildSpider(g, R, cfg) {
  const { body, dark, glow } = R.mats;
  const core = grp(g, 0, 0.75, 0); R.torso = core; R.baseY = 0.75;
  mk(new THREE.CylinderGeometry(0.5, 0.42, 0.26, 24), body, core);
  const head = grp(core, 0, 0.2, 0); R.head = head;
  mk(new THREE.SphereGeometry(0.28, 24, 12, 0, Math.PI * 2, 0, Math.PI / 2), dark, head);
  const band = mk(new THREE.TorusGeometry(0.29, 0.03, 8, 40), glow, head, 0, 0.04, 0); band.rotation.x = Math.PI / 2;
  R.eyes.push(mk(new THREE.SphereGeometry(0.06, 12, 8), glow, head, 0, 0.12, 0.24));
  for (let i = 0; i < 6; i++) {
    const a = i / 6 * Math.PI * 2 + Math.PI / 6;
    const hip = grp(core, Math.cos(a) * 0.45, 0, Math.sin(a) * 0.45);
    hip.rotation.y = -a;
    const upper = grp(hip); upper.rotation.z = 0.7;
    mk(new THREE.CapsuleGeometry(0.045, 0.5, 4, 8), body, upper, 0.3, 0, 0).rotation.z = Math.PI / 2;
    const knee = grp(upper, 0.6, 0, 0); knee.rotation.z = -2.0;
    mk(new THREE.SphereGeometry(0.06, 10, 8), dark, knee);
    mk(new THREE.CapsuleGeometry(0.035, 1.05, 4, 8), body, knee, 0.56, 0, 0).rotation.z = Math.PI / 2;
    R.legs.push({ upper, knee, i });
  }
  R.height = 1.3;
}

/* ---------- animação ---------- */
const S = (R, key, target, dt, rate = 10) => { const c = R.cur[key] ?? target; const v = lerp(c, target, 1 - Math.exp(-rate * dt)); R.cur[key] = v; return v; };

function updateRobot(R, dt, t) {
  const a = R.anim, tt = t + R.phase, sp = settings.speed;
  const p = { armLx: 0, armRx: 0, armLz: -0.08, armRz: 0.08, elbowL: -0.15, elbowR: -0.15, elbowLz: 0, elbowRz: 0,
    headY: Math.sin(tt * 0.6) * 0.35, headX: Math.sin(tt * 0.9) * 0.05, legL: 0, legR: 0, kneeL: 0, kneeR: 0,
    lift: Math.sin(tt * 2) * 0.01, torsoY: 0 };
  if (a === 'walk') { const s = Math.sin(tt * 5 * sp); p.legL = s * 0.5; p.legR = -s * 0.5; p.kneeL = Math.max(0, -s) * 0.7; p.kneeR = Math.max(0, s) * 0.7; p.armLx = -s * 0.5; p.armRx = s * 0.5; p.lift = Math.abs(Math.cos(tt * 5 * sp)) * 0.04; }
  if (a === 'wave') { p.armRz = 2.6; p.elbowRz = 0.5 + Math.sin(tt * 9 * sp) * 0.45; p.headY = 0.2; }
  if (a === 'dance') { const s = Math.sin(tt * 4 * sp); p.armLz = -1.3 - s * 0.6; p.armRz = 1.3 - s * 0.6; p.elbowLz = -0.8; p.elbowRz = 0.8; p.torsoY = s * 0.4; p.lift = Math.abs(s) * 0.08; p.headY = -s * 0.4; p.kneeL = p.kneeR = Math.abs(s) * 0.3; }
  if (a === 'scan') { p.headY = Math.sin(tt * 1.5 * sp) * 1.1; p.headX = -0.1; }
  if (a === 'jump') { const ph = (tt * 1.4 * sp) % 1; const air = ph > 0.3 ? Math.sin((ph - 0.3) / 0.7 * Math.PI) : 0; p.lift = air * 0.5; const crouch = ph < 0.3 ? Math.sin(ph / 0.3 * Math.PI) : 0; p.kneeL = p.kneeR = crouch * 0.9; p.legL = p.legR = -crouch * 0.45; p.armLx = p.armRx = -air * 2.4; }
  // comandos do programa ou da mão têm prioridade
  Object.assign(p, R.prog);
  if (R.handLook) { p.headY = R.handLook.y; p.headX = R.handLook.x; }

  if (R.armL) { R.armL.rotation.x = S(R, 'armLx', p.armLx, dt); R.armL.rotation.z = S(R, 'armLz', p.armLz, dt); }
  if (R.armR) { R.armR.rotation.x = S(R, 'armRx', p.armRx, dt); R.armR.rotation.z = S(R, 'armRz', R.cfg.type === 'rover' ? 1.2 + p.armRz * 0.3 : p.armRz, dt); }
  if (R.elbowL) { R.elbowL.rotation.x = S(R, 'elbowL', p.elbowL, dt); R.elbowL.rotation.z = S(R, 'elbowLz', p.elbowLz, dt); }
  if (R.elbowR) { R.elbowR.rotation.x = S(R, 'elbowR', p.elbowR, dt); R.elbowR.rotation.z = S(R, 'elbowRz', p.elbowRz, dt); }
  if (R.legL) { R.legL.rotation.x = S(R, 'legL', p.legL, dt); R.legR.rotation.x = S(R, 'legR', p.legR, dt); R.kneeL.rotation.x = S(R, 'kneeL', p.kneeL, dt); R.kneeR.rotation.x = S(R, 'kneeR', p.kneeR, dt); }
  if (R.head) { R.head.rotation.y = S(R, 'headY', p.headY, dt, 6); R.head.rotation.x = S(R, 'headX', p.headX, dt, 6); }
  if (R.torso && R.cfg.type !== 'drone') R.torso.rotation.y = S(R, 'torsoY', p.torsoY, dt);

  const lift = S(R, 'lift', p.lift, dt, 14);
  if (R.cfg.type === 'drone') { R.torso.position.y = R.baseY + Math.sin(tt * 1.6) * 0.08 + lift * 2; R.ring.rotation.z += dt * 2 * sp; R.torso.rotation.z = Math.sin(tt) * 0.06; if (a === 'walk' || a === 'dance') R.torso.rotation.y += dt * 2; else R.torso.rotation.y = S(R, 'droneY', p.headY, dt, 4); }
  else if (R.cfg.type === 'spider') {
    R.torso.position.y = R.baseY + lift;
    R.legs.forEach(L => { const ph = tt * 6 * sp + (L.i % 2) * Math.PI; const walk = a === 'walk' || a === 'dance'; L.upper.rotation.z = 0.7 + (walk ? Math.max(0, Math.sin(ph)) * 0.35 : Math.sin(tt * 1.5 + L.i) * 0.03); L.upper.rotation.y = walk ? Math.cos(ph) * 0.25 : 0; });
    if (a === 'scan' || a === 'idle') R.head.rotation.y += dt * (a === 'scan' ? 1.6 : 0.3);
  } else if (R.cfg.type === 'rover') {
    if (a === 'walk' || a === 'dance') R.wheels.forEach(w => { w.rotation.y += dt * 6 * sp; });
    R.torso.position.y = 0.5 + lift * 0.6;
  } else { R.root.position.y = lift; }

  // piscar olhos
  R.blinkT -= dt;
  const blink = R.blinkT < 0.12 && R.blinkT > 0;
  if (R.blinkT < 0) R.blinkT = 2.5 + Math.random() * 3;
  R.eyes.forEach(e => { e.scale.y = blink ? 0.15 : 1; });
  R.mats.glow.emissiveIntensity = 1.8 + Math.sin(tt * 3) * 0.4 + (a === 'scan' ? Math.sin(tt * 12) * 0.8 : 0);
}

/* ---------- cena ---------- */
const root = new THREE.Group();
const bots = [];
const platforms = {};
const floor = new THREE.Mesh(new THREE.CircleGeometry(14, 64), new THREE.MeshStandardMaterial({ color: 0x070c14, metalness: 0.85, roughness: 0.35 }));
floor.rotation.x = -Math.PI / 2; root.add(floor);
{ const gr = new THREE.PolarGridHelper(14, 24, 10, 64); gr.material = M.line(0.12); gr.position.y = 0.01; root.add(gr); }
const keyLight = new THREE.PointLight(0xffffff, 40, 30); keyLight.position.set(0, 7, 6); root.add(keyLight);
const rim = new THREE.PointLight(0x66ccff, 25, 30); rim.position.set(0, 4, -8); root.add(rim);

ROBOTS.forEach((cfg, i) => {
  const R = makeRobot(cfg);
  const row = i < 6 ? 0 : 1, col = i % 6;
  const ang = (col - 2.5) * 0.36, rad = row ? 10.5 : 7;
  R.home = new THREE.Vector3(Math.sin(ang) * rad, 0, -Math.cos(ang) * rad + 5);
  R.root.position.copy(R.home); R.homeY = 0;
  R.root.lookAt(0, 0, 12); R.homeRot = R.root.rotation.y;
  root.add(R.root);
  const pg = new THREE.Group(); pg.position.copy(R.home); pg.position.y = 0.02;
  const pr = ring(0.9, M.line(0.6)); pr.rotation.x = -Math.PI / 2; pg.add(pr);
  const disc = new THREE.Mesh(new THREE.CircleGeometry(0.9, 40), M.basic(0.06)); disc.rotation.x = -Math.PI / 2; pg.add(disc);
  root.add(pg); platforms[cfg.id] = { group: pg, ring: pr };
  const div = document.createElement('div'); div.className = 'label3d'; div.innerHTML = `<b>${cfg.name}</b><span>${cfg.role}</span>`;
  const lbl = new CSS2DObject(div); lbl.position.set(0, (R.height || 2) + 0.35, 0); R.root.add(lbl); R.label = lbl;
  R.anim = ['idle', 'scan', 'idle', 'idle', 'scan', 'idle', 'idle', 'scan', 'idle', 'scan', 'idle', 'idle'][i];
  bots.push(R);
});

let selected = bots[11];
let presenting = false, comparing = null;
export const getBot = id => bots.find(b => b.cfg.id === id);
export const selectedBot = () => selected;

export function selectRobot(id, focusCam = true) {
  const R = getBot(id); if (!R) return;
  selected = R;
  Object.entries(platforms).forEach(([k, p]) => { p.ring.material = k === id ? selMat : baseMat(p); });
  if (focusCam) emit('camfocus', { target: R.root.position.clone().add(new THREE.Vector3(0, 1.1, 0)), dist: 5 + (R.height || 2) });
  emit('robotselect', id);
  beep(900, 0.05, 'triangle');
}
const selMat = M.line(1, true);
const baseMat = p => p.base || (p.base = p.ring.material);
Object.values(platforms).forEach(p => baseMat(p));

export function setAnim(anim) { if (selected) { selected.anim = anim; selected.prog = {}; } }
export function setColors(body, accent) {
  if (!selected) return;
  if (body) selected.mats.body.color.set(body);
  if (accent) { selected.mats.glow.color.set(accent); selected.mats.glow.emissive.set(accent); }
  store.set('robot:' + selected.cfg.id, { color: '#' + selected.mats.body.color.getHexString(), accent: '#' + selected.mats.glow.color.getHexString() });
}
export function setPresentation(on) {
  presenting = on; comparing = null;
  bots.forEach(b => { b.root.visible = !on || b === selected; b.root.position.copy(b.home); b.root.rotation.y = b.homeRot; platforms[b.cfg.id].group.visible = b.root.visible; });
  if (on && selected) emit('camfocus', { target: selected.root.position.clone().add(new THREE.Vector3(0, 1.1, 0)), dist: 4.5 + (selected.height || 2) });
}
export function compare(idA, idB) {
  const A = getBot(idA), B = getBot(idB); if (!A || !B || A === B) return false;
  presenting = false; comparing = [A, B];
  bots.forEach(b => { b.root.visible = b === A || b === B; platforms[b.cfg.id].group.visible = false; });
  A.root.position.set(-1.8, 0, 5); B.root.position.set(1.8, 0, 5);
  A.root.rotation.y = B.root.rotation.y = 0;
  emit('camfocus', { target: new THREE.Vector3(0, 1.3, 5), dist: 7 + Math.max(A.height || 2, B.height || 2) });
  return true;
}
export function resetLineup() {
  presenting = false; comparing = null;
  bots.forEach(b => { b.root.visible = true; b.root.position.copy(b.home); b.root.rotation.y = b.homeRot; platforms[b.cfg.id].group.visible = true; });
  emit('camfocus', { target: new THREE.Vector3(0, 1.6, 0), dist: 15 });
}

registerScene({
  id: 'robots', title: 'ROBOT UNIVERSE', icon: '🤖', controls: 'orbit', root,
  camera: { pos: [0, 4.5, 16], target: [0, 1.6, 0] }, fog: 0.018, stars: true, bloom: 0.7,
  pickables: () => bots.filter(b => b.root.visible).map(b => b.root),
  onPick(obj) { let o = obj; while (o && !o.userData.robotId) o = o.parent; if (o) { selectRobot(o.userData.robotId); openRobotLab(); } },
  describe: () => selected ? `${selected.cfg.name}, ${selected.cfg.role}: ${selected.cfg.desc}` : 'Laboratório com 12 robôs originais.',
  update(dt, t) {
    bots.forEach(b => { if (b.root.visible) updateRobot(b, dt, t); });
    if (presenting && selected) selected.root.rotation.y += dt * 0.6 * settings.speed;
    // mão aberta: o robô selecionado olha para a mão
    if (selected) selected.handLook = state.hand && state.hand.active && !state.hand.pinch ? { y: (state.hand.x - 0.5) * 1.8, x: (state.hand.y - 0.5) * 0.8 } : null;
  },
  enter() { if (!isOpen('robotlab')) notify('Robot Universe', 'Toque em um robô para abrir o Robot Lab.'); },
});

/* ---------- janela: Robot Lab ---------- */
export function openRobotLab() {
  return openWindow('robotlab', {
    title: 'ROBOT LAB', icon: '🤖', w: 430, h: 560,
    content(body) {
      const render = () => {
        const R = selected, c = R.cfg;
        body.innerHTML = `
          <div class="bot-grid">${ROBOTS.map(r => `<button class="chip ${r.id === c.id ? 'on' : ''}" data-id="${r.id}">${r.name}</button>`).join('')}</div>
          <div class="card-lite">
            <h3>${c.name} <small>${c.role}</small></h3>
            <p>${c.desc}</p>
            <table class="kv">${SPEC_LABELS.map((l, i) => `<tr><td>${l}</td><td>${i === 4 ? '▮'.repeat(c.specs[4]) + '▯'.repeat(10 - c.specs[4]) : c.specs[i]}</td></tr>`).join('')}</table>
            <small class="muted">Ficha técnica fictícia, criada para este laboratório.</small>
          </div>
          <div class="row-ctl"><label>Cor do corpo <input type="color" id="rbBody" value="#${R.mats.body.color.getHexString()}"></label>
            <label>Cor das luzes <input type="color" id="rbAcc" value="#${R.mats.glow.color.getHexString()}"></label></div>
          <div class="seg">${[['idle', 'Espera'], ['wave', 'Acenar'], ['walk', 'Andar'], ['dance', 'Dançar'], ['scan', 'Escanear'], ['jump', 'Pular']].map(([k, l]) => `<button data-anim="${k}" class="${R.anim === k ? 'on' : ''}">${l}</button>`).join('')}</div>
          <div class="row-ctl">
            <button class="btn-v" id="rbPres">${presenting ? '■ Sair da apresentação' : '▶ Modo apresentação 360°'}</button>
            <button class="btn-v" id="rbAll">Ver todos</button>
          </div>
          <div class="row-ctl"><select id="rbCmp">${ROBOTS.filter(r => r.id !== c.id).map(r => `<option value="${r.id}">${r.name}</option>`).join('')}</select><button class="btn-v" id="rbCmpGo">Comparar</button></div>
          <div id="rbCmpOut"></div>
          <div class="muted small">Dica: com a câmera ligada, mostre a mão aberta e o robô selecionado segue a sua mão com a cabeça.</div>`;
        body.querySelectorAll('.bot-grid button').forEach(b => b.onclick = () => { selectRobot(b.dataset.id); if (presenting) setPresentation(true); render(); });
        body.querySelectorAll('[data-anim]').forEach(b => b.onclick = () => { setAnim(b.dataset.anim); render(); });
        body.querySelector('#rbBody').oninput = e => setColors(e.target.value, null);
        body.querySelector('#rbAcc').oninput = e => setColors(null, e.target.value);
        body.querySelector('#rbPres').onclick = () => { setPresentation(!presenting); render(); };
        body.querySelector('#rbAll').onclick = () => { resetLineup(); render(); };
        body.querySelector('#rbCmpGo').onclick = () => {
          const B = getBot(body.querySelector('#rbCmp').value);
          if (compare(c.id, B.cfg.id)) {
            body.querySelector('#rbCmpOut').innerHTML = `<table class="kv cmp"><tr><th></th><th>${c.name}</th><th>${B.cfg.name}</th></tr>${SPEC_LABELS.map((l, i) => `<tr><td>${l}</td><td>${i === 4 ? c.specs[4] + '/10' : c.specs[i]}</td><td>${i === 4 ? B.cfg.specs[4] + '/10' : B.cfg.specs[i]}</td></tr>`).join('')}<tr><td>Tipo</td><td>${c.role}</td><td>${B.cfg.role}</td></tr></table>`;
          }
        };
      };
      render();
      const off = () => {};
      return off;
    },
  });
}

/* ---------- janela: Robotics Lab (programação visual) ---------- */
const BLOCKS = [
  { id: 'armL', label: '↖ Levantar braço esquerdo', run: R => { R.prog.armLz = -2.6; } },
  { id: 'armR', label: '↗ Levantar braço direito', run: R => { R.prog.armRz = 2.6; } },
  { id: 'armsDown', label: '↓ Abaixar braços', run: R => { delete R.prog.armLz; delete R.prog.armRz; delete R.prog.armLx; delete R.prog.armRx; } },
  { id: 'armsFront', label: '→ Braços à frente', run: R => { R.prog.armLx = -1.5; R.prog.armRx = -1.5; } },
  { id: 'headL', label: '⟲ Cabeça à esquerda', run: R => { R.prog.headY = 0.9; } },
  { id: 'headR', label: '⟳ Cabeça à direita', run: R => { R.prog.headY = -0.9; } },
  { id: 'headC', label: '◎ Cabeça ao centro', run: R => { R.prog.headY = 0; } },
  { id: 'wave', label: '👋 Acenar (2 s)', dur: 2000, run: R => { R.anim = 'wave'; }, after: R => { R.anim = 'idle'; } },
  { id: 'walk', label: '🚶 Andar (2 s)', dur: 2000, run: R => { R.anim = 'walk'; }, after: R => { R.anim = 'idle'; } },
  { id: 'jump', label: '⤴ Pular (1,5 s)', dur: 1500, run: R => { R.anim = 'jump'; }, after: R => { R.anim = 'idle'; } },
  { id: 'dance', label: '💃 Dançar (3 s)', dur: 3000, run: R => { R.anim = 'dance'; }, after: R => { R.anim = 'idle'; } },
  { id: 'scan', label: '📡 Escanear (2 s)', dur: 2000, run: R => { R.anim = 'scan'; }, after: R => { R.anim = 'idle'; } },
  { id: 'color', label: '🎨 Trocar cor das luzes', run: R => { const c = new THREE.Color().setHSL(Math.random(), 1, 0.55); R.mats.glow.color.copy(c); R.mats.glow.emissive.copy(c); } },
  { id: 'beep', label: '🔊 Bipe', run: () => beep(880, 0.15, 'square') },
  { id: 'wait', label: '⏱ Esperar 1 s', dur: 1000, run: () => {} },
];
export function openRoboticsLab() {
  return openWindow('roboticslab', {
    title: 'ROBOTICS LAB · PROGRAMAÇÃO VISUAL', icon: '🧩', w: 520, h: 500,
    content(body) {
      let program = store.get('roboprog', ['wave', 'headL', 'headR', 'headC', 'armL', 'armR', 'armsDown', 'dance']);
      let running = false, stopFlag = false;
      const render = (active = -1) => {
        body.innerHTML = `
          <div class="muted small">Robô: <b>${selected.cfg.name}</b> (troque no Robot Lab ou tocando em outro robô). Clique nos blocos para montar o programa.</div>
          <div class="prog-wrap">
            <div class="palette">${BLOCKS.map(b => `<button class="block" data-add="${b.id}">${b.label}</button>`).join('')}</div>
            <div class="program"><div class="prog-h">PROGRAMA (${program.length})</div>${program.map((id, i) => { const b = BLOCKS.find(x => x.id === id); return b ? `<div class="pblock ${i === active ? 'run' : ''}"><span>${i + 1}. ${b.label}</span><button data-del="${i}" title="Remover">×</button></div>` : ''; }).join('') || '<div class="muted small">Vazio. Adicione blocos.</div>'}</div>
          </div>
          <div class="row-ctl"><button class="btn-v primary" id="pgRun" ${running ? 'disabled' : ''}>▶ Executar</button><button class="btn-v" id="pgStop">■ Parar</button><button class="btn-v" id="pgClear">Limpar</button><label><input type="checkbox" id="pgLoop"> Repetir</label></div>`;
        body.querySelectorAll('[data-add]').forEach(b => b.onclick = () => { program.push(b.dataset.add); store.set('roboprog', program); render(); });
        body.querySelectorAll('[data-del]').forEach(b => b.onclick = () => { program.splice(+b.dataset.del, 1); store.set('roboprog', program); render(); });
        body.querySelector('#pgClear').onclick = () => { program = []; store.set('roboprog', program); render(); };
        body.querySelector('#pgStop').onclick = () => { stopFlag = true; };
        body.querySelector('#pgRun').onclick = async () => {
          if (running || !program.length) return;
          const loop = body.querySelector('#pgLoop').checked;
          running = true; stopFlag = false; const R = selected;
          do {
            for (let i = 0; i < program.length && !stopFlag; i++) {
              const b = BLOCKS.find(x => x.id === program[i]); if (!b) continue;
              render(i); body.querySelector('#pgLoop').checked = loop;
              b.run(R); await new Promise(r => setTimeout(r, b.dur || 700)); b.after && b.after(R);
            }
          } while (loop && !stopFlag);
          R.prog = {}; R.anim = 'idle'; running = false; render(); chime();
        };
      };
      render();
      return () => { stopFlag = true; };
    },
  });
}
