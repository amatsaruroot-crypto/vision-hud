/* MATRIX · universo digital: chuva de código, túnel, grade 3D, portais, avatares e modo imersivo */
import { THREE, registerScene, M, ring, holo, glowSprite, state, LOW, emit, settings, rand, $, camera } from './ctx.js';
import { CSS2DObject } from 'three/addons/renderers/CSS2DRenderer.js';
import { openWindow, showInfo } from './wm.js';

const root = new THREE.Group();
const mx = { immersive: false, speed: 1, distortion: true, rain: true };

// túnel de anéis
const TUN = 60, tunnel = [];
for (let i = 0; i < TUN; i++) {
  const g = new THREE.Group();
  g.add(ring(6, M.line(0.5), 6));
  if (i % 3 === 0) g.add(ring(5.6, M.dash(0.5, 0.3, 0.2), 64));
  g.position.z = -i * 4; g.rotation.z = i * 0.08; root.add(g); tunnel.push(g);
}
// grade infinita (chão e teto)
const grids = [];
[-4.5, 4.5].forEach(y => {
  const gr = new THREE.GridHelper(60, 60); gr.material = M.line(y < 0 ? 0.25 : 0.1); gr.position.set(0, y, -100);
  gr.scale.z = 4; root.add(gr); grids.push(gr);
});
// colunas de código 3D
function codeTexture() {
  const c = document.createElement('canvas'); c.width = 32; c.height = 512; const g = c.getContext('2d');
  g.font = '24px monospace'; g.textAlign = 'center';
  for (let i = 0; i < 21; i++) { g.fillStyle = `rgba(255,255,255,${1 - i / 22})`; g.fillText(String.fromCharCode(0x30A0 + Math.random() * 96), 16, 500 - i * 24); }
  const t = new THREE.CanvasTexture(c); return t;
}
const cols = [];
for (let i = 0; i < (LOW ? 40 : 90); i++) {
  const m = new THREE.Mesh(new THREE.PlaneGeometry(0.35, 5.5), M.basic(0.85));
  m.material.map = codeTexture(); m.material.blending = THREE.AdditiveBlending;
  const a = Math.random() * Math.PI * 2, r = rand(6.5, 18);
  m.position.set(Math.cos(a) * r, rand(-6, 6), -rand(0, 200)); m.userData.v = rand(2, 6);
  root.add(m); cols.push(m);
}
// portais (levam a outras cenas)
const PORTALS = [['space', 'SPACE COMMAND', -3.2], ['city', 'CYBER CITY', 0], ['robots', 'ROBOT UNIVERSE', 3.2]];
const portals = PORTALS.map(([id, name, x]) => {
  const g = new THREE.Group(); g.position.set(x, 0, -14);
  g.add(new THREE.Mesh(new THREE.TorusGeometry(1.2, 0.06, 12, 64), M.basic(1, true)));
  const swirlPos = new Float32Array(600 * 3);
  for (let i = 0; i < 600; i++) { const r = Math.sqrt(Math.random()) * 1.1, a = Math.random() * Math.PI * 2; swirlPos.set([Math.cos(a) * r, Math.sin(a) * r, rand(-0.05, 0.05)], i * 3); }
  const sw = new THREE.Points(new THREE.BufferGeometry().setAttribute('position', new THREE.BufferAttribute(swirlPos, 3)), M.pts(0.05, 0.9, true));
  g.add(sw); g.add(glowSprite(3, 0.35, true));
  const hit = new THREE.Mesh(new THREE.CircleGeometry(1.2, 32), new THREE.MeshBasicMaterial({ visible: false })); hit.userData.portal = id; g.add(hit);
  const d = document.createElement('div'); d.className = 'label3d'; d.innerHTML = `<b>PORTAL</b><span>${name}</span>`;
  const l = new CSS2DObject(d); l.position.y = 1.7; g.add(l);
  root.add(g); return { g, sw, hit, id };
});
// avatares digitais (wireframe)
const avatars = [];
function avatar() {
  const g = new THREE.Group();
  const add = (geo, y, x = 0) => { const h = holo(geo, { fill: 0.05, edge: 0.7 }); h.position.set(x, y, 0); g.add(h); return h; };
  add(new THREE.SphereGeometry(0.18, 10, 8), 1.65);
  add(new THREE.CapsuleGeometry(0.2, 0.5, 2, 8), 1.15);
  [-0.3, 0.3].forEach(x => add(new THREE.CapsuleGeometry(0.06, 0.55, 2, 6), 1.1, x));
  [-0.11, 0.11].forEach(x => add(new THREE.CapsuleGeometry(0.075, 0.7, 2, 6), 0.45, x));
  return g;
}
for (let i = 0; i < 6; i++) { const a = avatar(); a.position.set(i < 3 ? -4.2 : 4.2, -4.5, -8 - (i % 3) * 6); a.rotation.y = i < 3 ? 0.6 : -0.6; root.add(a); avatars.push(a); }
// partículas de dados
const DP = LOW ? 1500 : 4000, dpPos = new Float32Array(DP * 3);
for (let i = 0; i < DP; i++) dpPos.set([rand(-12, 12), rand(-6, 6), -rand(0, 220)], i * 3);
const data = new THREE.Points(new THREE.BufferGeometry().setAttribute('position', new THREE.BufferAttribute(dpPos, 3)), M.pts(0.06, 0.8));
root.add(data);

/* chuva de código 2D (sobreposição) */
const rc = $('matrixRain'), rctx = rc.getContext('2d');
let drops = [], fontSize = 16;
function resizeRain() { rc.width = innerWidth; rc.height = innerHeight; drops = Array(Math.ceil(innerWidth / fontSize)).fill(0).map(() => Math.random() * -50); }
addEventListener('resize', resizeRain); resizeRain();
function drawRain() {
  rctx.fillStyle = 'rgba(2,6,13,0.12)'; rctx.fillRect(0, 0, rc.width, rc.height);
  rctx.fillStyle = settings.primary; rctx.font = fontSize + 'px monospace';
  for (let i = 0; i < drops.length; i++) {
    const ch = Math.random() < 0.5 ? String.fromCharCode(0x30A0 + Math.random() * 96) : String(Math.floor(Math.random() * 10));
    rctx.globalAlpha = 0.55; rctx.fillText(ch, i * fontSize, drops[i] * fontSize);
    if (drops[i] * fontSize > rc.height && Math.random() > 0.975) drops[i] = 0;
    drops[i] += 0.6 * mx.speed;
  }
  rctx.globalAlpha = 1;
}

let warp = 0, warpTarget = null;
registerScene({
  id: 'matrix', title: 'MATRIX', icon: '⌬', controls: 'orbit', root,
  camera: { pos: [0, 0, 6], target: [0, 0, -10] }, fog: 0.03, stars: false, bloom: 1.0,
  pickables: () => portals.map(p => p.hit).concat(avatars),
  onPick(obj) {
    if (obj.userData.portal) { enterPortal(obj.userData.portal); return; }
    showInfo('AVATAR DIGITAL', '<p>Representação de um usuário dentro do universo digital. Na versão multiplayer (que precisa de servidor), cada pessoa conectada teria um avatar como este.</p>', '⌬');
  },
  describe: () => 'Universo digital com chuva de código, túnel de dados, grades 3D, avatares e três portais que levam a outras áreas do VISION.',
  update(dt, t) {
    const sp = mx.speed * settings.speed * (1 + warp * 12);
    if (mx.rain) drawRain();
    tunnel.forEach((g, i) => { g.rotation.z += dt * 0.1 * (i % 2 ? 1 : -1); if (mx.immersive || warp) { g.position.z += dt * 10 * sp; if (g.position.z > 8) g.position.z -= TUN * 4; } });
    grids.forEach(g => { g.position.z += dt * 4 * sp; if (g.position.z > -80) g.position.z -= 20; });
    cols.forEach(c => { c.position.y -= dt * c.userData.v; if (c.position.y < -8) c.position.y = 8; if (mx.immersive || warp) { c.position.z += dt * 10 * sp; if (c.position.z > 8) c.position.z -= 200; } });
    const dp = data.geometry.attributes.position;
    for (let i = 0; i < DP; i++) { let z = dp.getZ(i) + dt * (mx.immersive || warp ? 12 : 1.5) * sp; if (z > 8) z -= 220; dp.setZ(i, z); }
    dp.needsUpdate = true;
    portals.forEach((p, i) => { p.sw.rotation.z += dt * (1.5 + i * 0.3); p.g.children[0].rotation.z -= dt * 0.5; });
    avatars.forEach((a, i) => { a.position.y = -4.5 + Math.sin(t * 1.2 + i) * 0.1; });
    // distorção / dobra
    if (warp) { warp = Math.min(1, warp + dt * 0.9); camera.fov = 50 + warp * 55; camera.updateProjectionMatrix(); if (warp >= 1) { const to = warpTarget; warp = 0; warpTarget = null; camera.fov = 50; camera.updateProjectionMatrix(); emit('open', to); } }
    else if (mx.distortion) { camera.fov = 50 + Math.sin(t * 0.8) * 2; camera.updateProjectionMatrix(); }
  },
  enter() { rc.style.display = 'block'; openMatrixPanel(); },
  exit() { rc.style.display = 'none'; camera.fov = 50; camera.updateProjectionMatrix(); warp = 0; },
});
export function enterPortal(id) { if (warp) return; warp = 0.001; warpTarget = id; emit('sfx', 'warp'); }

function openMatrixPanel() {
  openWindow('matrixpanel', {
    title: 'MATRIX · CONTROLE', icon: '⌬', w: 290, h: 280, x: 16, y: innerHeight - 370,
    content(body) {
      body.innerHTML = `
        <label><input type="checkbox" id="mxImm" ${mx.immersive ? 'checked' : ''}> Modo imersivo (voar pelo túnel)</label>
        <label><input type="checkbox" id="mxRain" ${mx.rain ? 'checked' : ''}> Chuva de código</label>
        <label><input type="checkbox" id="mxDist" ${mx.distortion ? 'checked' : ''}> Distorção</label>
        <label class="sl">Velocidade <input type="range" id="mxSp" min="0.2" max="3" step="0.1" value="${mx.speed}"></label>
        <div class="row-ctl">${PORTALS.map(([id, n]) => `<button class="btn-v" data-portal="${id}">⭘ ${n.split(' ')[0]}</button>`).join('')}</div>
        <div class="muted small">Toque num portal para fazer a transição cinematográfica até outra área.</div>`;
      body.querySelector('#mxImm').onchange = e => { mx.immersive = e.target.checked; };
      body.querySelector('#mxRain').onchange = e => { mx.rain = e.target.checked; if (!mx.rain) rctx.clearRect(0, 0, rc.width, rc.height); };
      body.querySelector('#mxDist').onchange = e => { mx.distortion = e.target.checked; };
      body.querySelector('#mxSp').oninput = e => { mx.speed = +e.target.value; };
      body.querySelectorAll('[data-portal]').forEach(b => b.onclick = () => enterPortal(b.dataset.portal));
    },
  });
}
