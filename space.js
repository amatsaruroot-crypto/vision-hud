/* SPACE COMMAND (sistema solar clicável) + GALAXY EXPLORER (buraco negro, nebulosas, galáxias) */
import { THREE, registerScene, M, ring, glowSprite, glowTex, state, LOW, emit, esc, settings, rand } from './ctx.js';
import { CSS2DObject } from 'three/addons/renderers/CSS2DRenderer.js';
import { openWindow, showInfo } from './wm.js';

/* Dados reais (NASA). Luas conhecidas: contagem de março de 2026 (Júpiter 101, Saturno 285); Urano 29 e Netuno 16 (nov/2025). */
export const PLANETS = [
  { id: 'mercurio', name: 'Mercúrio', km: 2440, au: 0.39, period: 88, moons: 0, day: '58,6 dias', type: 'Rochoso', c: ['#8c8c8c', '#5e5e5e'], desc: 'O menor planeta e o mais próximo do Sol. Quase não tem atmosfera, então a temperatura varia de -180 °C a 430 °C.' },
  { id: 'venus', name: 'Vênus', km: 6052, au: 0.72, period: 225, moons: 0, day: '243 dias (retrógrado)', type: 'Rochoso', c: ['#e8c27a', '#c99a4e'], desc: 'O planeta mais quente (cerca de 465 °C) por causa do efeito estufa extremo da atmosfera de CO₂.' },
  { id: 'terra', name: 'Terra', km: 6371, au: 1.0, period: 365.25, moons: 1, day: '23 h 56 min', type: 'Rochoso', c: ['#1d5fbf', '#3a8f3a'], desc: 'O único planeta conhecido com vida. 71% da superfície é coberta por água.' },
  { id: 'marte', name: 'Marte', km: 3390, au: 1.52, period: 687, moons: 2, day: '24 h 37 min', type: 'Rochoso', c: ['#c1440e', '#8a2f0a'], desc: 'O planeta vermelho, cor que vem do óxido de ferro. Tem o Monte Olimpo, o maior vulcão do Sistema Solar.' },
  { id: 'jupiter', name: 'Júpiter', km: 69911, au: 5.2, period: 4333, moons: 101, day: '9 h 56 min', type: 'Gigante gasoso', c: ['#d8b48a', '#a5714a'], bands: true, desc: 'O maior planeta. A Grande Mancha Vermelha é uma tempestade maior que a Terra.' },
  { id: 'saturno', name: 'Saturno', km: 58232, au: 9.54, period: 10759, moons: 285, day: '10 h 33 min', type: 'Gigante gasoso', c: ['#e8d29c', '#b89a5e'], bands: true, rings: true, desc: 'Famoso pelos anéis de gelo e rocha. É o planeta com mais luas conhecidas.' },
  { id: 'urano', name: 'Urano', km: 25362, au: 19.2, period: 30687, moons: 29, day: '17 h 14 min', type: 'Gigante de gelo', c: ['#9fe3e8', '#6cc4cc'], bands: true, desc: 'Gira "deitado", com o eixo inclinado em cerca de 98°.' },
  { id: 'netuno', name: 'Netuno', km: 24622, au: 30.1, period: 60190, moons: 16, day: '16 h 6 min', type: 'Gigante de gelo', c: ['#3f6fe0', '#2a4fb0'], bands: true, desc: 'O planeta mais distante, com os ventos mais rápidos do Sistema Solar (mais de 2.000 km/h).' },
];

function planetTexture(p) {
  const c = document.createElement('canvas'); c.width = 256; c.height = 128;
  const g = c.getContext('2d');
  g.fillStyle = p.c[0]; g.fillRect(0, 0, 256, 128);
  if (p.bands) {
    for (let y = 0; y < 128; y += 2) { g.fillStyle = `rgba(${Math.random() < 0.5 ? '255,255,255' : '0,0,0'},${Math.random() * 0.12})`; g.fillRect(0, y, 256, 2 + Math.random() * 6); }
    for (let i = 0; i < 6; i++) { g.fillStyle = p.c[1]; g.globalAlpha = 0.35; g.fillRect(0, rand(10, 118), 256, rand(3, 10)); }
    if (p.id === 'jupiter') { g.globalAlpha = 0.8; g.fillStyle = '#b5523b'; g.beginPath(); g.ellipse(170, 80, 16, 8, 0, 0, Math.PI * 2); g.fill(); }
  } else {
    for (let i = 0; i < 120; i++) { g.globalAlpha = rand(0.1, 0.5); g.fillStyle = p.c[1]; g.beginPath(); g.arc(rand(0, 256), rand(0, 128), rand(2, 14), 0, Math.PI * 2); g.fill(); }
    if (p.id === 'terra') { g.globalAlpha = 0.6; g.fillStyle = '#fff'; for (let i = 0; i < 40; i++) { g.beginPath(); g.ellipse(rand(0, 256), rand(0, 128), rand(6, 20), rand(2, 5), 0, 0, Math.PI * 2); g.fill(); } g.fillRect(0, 0, 256, 6); g.fillRect(0, 122, 256, 6); }
  }
  g.globalAlpha = 1;
  const t = new THREE.CanvasTexture(c); t.colorSpace = THREE.SRGBColorSpace; return t;
}
const label = (text, cls = '') => { const d = document.createElement('div'); d.className = 'label3d ' + cls; d.innerHTML = `<b>${text}</b>`; return new CSS2DObject(d); };

/* ===================== SPACE COMMAND ===================== */
const root = new THREE.Group();
const sunLight = new THREE.PointLight(0xfff2dd, 600, 0, 1.6); root.add(sunLight);
const ambient = new THREE.AmbientLight(0x223344, 0.6); root.add(ambient);
const sunTex = (() => { const p = { c: ['#ffcc33', '#ff8a00'] }; const t = planetTexture(p); return t; })();
const sun = new THREE.Mesh(new THREE.SphereGeometry(3, 48, 32), new THREE.MeshBasicMaterial({ map: sunTex, color: 0xffe3a0 }));
sun.userData.pick = { kind: 'sun' };
root.add(sun);
const sunGlow = new THREE.Sprite(new THREE.SpriteMaterial({ map: glowTex, color: 0xffb547, transparent: true, opacity: 0.9, blending: THREE.AdditiveBlending, depthWrite: false })); sunGlow.scale.set(16, 16, 1); root.add(sunGlow);
root.add((() => { const l = label('SOL', 'sun'); l.position.set(0, 3.8, 0); return l; })());

const planetObjs = [];
const orbitMat = M.line(0.18);
PLANETS.forEach((p, i) => {
  const dist = 7 + Math.sqrt(p.au) * 10.5;
  const radius = 0.22 + Math.pow(p.km / 6371, 0.42) * 0.42;
  const pivot = new THREE.Group(); root.add(pivot);
  const holder = new THREE.Group(); holder.position.x = dist; pivot.add(holder);
  const mesh = new THREE.Mesh(new THREE.SphereGeometry(radius, 40, 28), new THREE.MeshStandardMaterial({ map: planetTexture(p), roughness: 0.9, metalness: 0 }));
  mesh.userData.pick = { kind: 'planet', id: p.id };
  holder.add(mesh);
  if (p.rings) {
    const rc = document.createElement('canvas'); rc.width = 256; rc.height = 8; const rg = rc.getContext('2d');
    for (let x = 0; x < 256; x++) { rg.fillStyle = `rgba(230,210,160,${(Math.sin(x * 0.3) * 0.3 + 0.5) * (x > 40 ? 1 : 0) * (x > 120 && x < 132 ? 0.1 : 1)})`; rg.fillRect(x, 0, 1, 8); }
    const rt = new THREE.CanvasTexture(rc);
    const rgeo = new THREE.RingGeometry(radius * 1.3, radius * 2.3, 64);
    const uv = rgeo.attributes.uv, pos = rgeo.attributes.position, v = new THREE.Vector3();
    for (let k = 0; k < uv.count; k++) { v.fromBufferAttribute(pos, k); uv.setXY(k, (v.length() - radius * 1.3) / (radius * 1.0), 0.5); }
    const rm = new THREE.Mesh(rgeo, new THREE.MeshBasicMaterial({ map: rt, transparent: true, side: THREE.DoubleSide, depthWrite: false }));
    rm.rotation.x = Math.PI / 2.4; holder.add(rm);
  }
  if (p.id === 'urano') mesh.rotation.z = 1.7;
  const moons = [];
  const nm = Math.min(p.moons, p.id === 'jupiter' || p.id === 'saturno' ? 4 : 2);
  for (let m = 0; m < nm; m++) {
    const mm = new THREE.Mesh(new THREE.SphereGeometry(radius * (p.id === 'terra' ? 0.27 : 0.12), 16, 12), new THREE.MeshStandardMaterial({ color: 0xbbbbbb, roughness: 1 }));
    mm.userData = { r: radius * (1.8 + m * 0.6), sp: 1.5 / (m + 1), ph: m * 2 };
    holder.add(mm); moons.push(mm);
  }
  const orbit = ring(dist, orbitMat, 200); orbit.rotation.x = Math.PI / 2; root.add(orbit);
  const lbl = label(p.name.toUpperCase()); lbl.position.set(0, radius + 0.5, 0); holder.add(lbl);
  pivot.rotation.y = Math.random() * Math.PI * 2;
  planetObjs.push({ p, pivot, holder, mesh, moons, dist, radius, speed: 365.25 / p.period });
});
const P = id => planetObjs.find(o => o.p.id === id);

// cinturão de asteroides
{
  const N = LOW ? 1500 : 3500, pos = new Float32Array(N * 3), r0 = (P('marte').dist + P('jupiter').dist) / 2;
  for (let i = 0; i < N; i++) { const a = Math.random() * Math.PI * 2, r = r0 + rand(-2, 2); pos[i * 3] = Math.cos(a) * r; pos[i * 3 + 1] = rand(-0.3, 0.3); pos[i * 3 + 2] = Math.sin(a) * r; }
  const g = new THREE.BufferGeometry(); g.setAttribute('position', new THREE.BufferAttribute(pos, 3));
  var belt = new THREE.Points(g, new THREE.PointsMaterial({ color: 0x9a8b78, size: 0.06 })); root.add(belt);
}
// estação espacial orbitando a Terra
const earth = P('terra');
const station = new THREE.Group();
{
  const mat = new THREE.MeshStandardMaterial({ color: 0xdddddd, metalness: 0.6, roughness: 0.4 });
  const panel = new THREE.MeshStandardMaterial({ color: 0x1b3a8a, metalness: 0.3, roughness: 0.6, emissive: 0x0a1840 });
  station.add(new THREE.Mesh(new THREE.BoxGeometry(0.5, 0.03, 0.03), mat));
  [-0.22, 0.22].forEach(x => { const pn = new THREE.Mesh(new THREE.BoxGeometry(0.08, 0.005, 0.22), panel); pn.position.x = x; station.add(pn); });
  station.add(new THREE.Mesh(new THREE.CylinderGeometry(0.03, 0.03, 0.16, 10), mat).rotateX(Math.PI / 2));
  station.scale.setScalar(1.4);
  station.traverse(o => { o.userData.pick = { kind: 'station' }; });
  earth.holder.add(station);
}
// satélites em volta da Terra
const sats = [];
for (let i = 0; i < 5; i++) { const s = glowSprite(0.12, 0.9, true); s.userData = { r: earth.radius * 1.5 + i * 0.08, sp: 2 + i * 0.4, tilt: i * 0.7 }; earth.holder.add(s); sats.push(s); }
// rota interplanetária Terra → Marte com foguete
const routeMat = M.dash(0.7, 0.3, 0.2, true);
const route = new THREE.Line(new THREE.BufferGeometry(), routeMat); root.add(route);
const rocket = new THREE.Group();
{
  const body = new THREE.Mesh(new THREE.CylinderGeometry(0.06, 0.08, 0.4, 12), new THREE.MeshStandardMaterial({ color: 0xffffff, metalness: 0.5, roughness: 0.3 }));
  const nose = new THREE.Mesh(new THREE.ConeGeometry(0.06, 0.16, 12), new THREE.MeshStandardMaterial({ color: 0xff3b3b })); nose.position.y = 0.28;
  const flame = glowSprite(0.35, 0.9); flame.material.color.set(0xff8a00); flame.position.y = -0.28;
  rocket.add(body, nose, flame); rocket.rotation.z = -Math.PI / 2;
  rocket.traverse(o => { o.userData.pick = { kind: 'rocket' }; });
  root.add(rocket);
}
let routeT = 0;
const routeCurve = new THREE.QuadraticBezierCurve3(new THREE.Vector3(), new THREE.Vector3(), new THREE.Vector3());

const spaceUI = { speed: 1, orbits: true, labels: true, follow: null };
let lastRoute = 0;

registerScene({
  id: 'space', title: 'SPACE COMMAND', icon: '🪐', controls: 'orbit', root,
  camera: { pos: [0, 28, 52], target: [0, 0, 0] }, fog: 0, stars: true, bloom: 0.8,
  pickables: () => [sun, station, rocket, ...planetObjs.map(o => o.mesh)],
  onPick(obj) {
    let o = obj; while (o && !o.userData.pick) o = o.parent;
    const k = o?.userData.pick; if (!k) return;
    if (k.kind === 'planet') focusPlanet(k.id);
    else if (k.kind === 'sun') { spaceUI.follow = null; emit('camfocus', { target: new THREE.Vector3(), dist: 18 }); showInfo('SOL', `<p>Estrela anã amarela que concentra 99,8% da massa do Sistema Solar.</p><table class="kv"><tr><td>Diâmetro</td><td>1,39 milhão de km</td></tr><tr><td>Temperatura da superfície</td><td>≈ 5.500 °C</td></tr><tr><td>Idade</td><td>≈ 4,6 bilhões de anos</td></tr></table>`, '☀'); }
    else if (k.kind === 'station') showInfo('ESTAÇÃO ESPACIAL', '<p>Estação orbital ilustrativa em órbita baixa da Terra, com módulos e painéis solares.</p><small class="muted">Modelo representativo, não é um rastreamento em tempo real.</small>', '🛰');
    else if (k.kind === 'rocket') showInfo('FOGUETE', '<p>Missão ilustrativa Terra → Marte seguindo uma trajetória de transferência (simplificada).</p>', '🚀');
  },
  describe: () => spaceUI.follow ? (() => { const p = P(spaceUI.follow).p; return `${p.name}: ${p.desc}`; })() : 'Sistema Solar com o Sol, 8 planetas, luas, cinturão de asteroides, estação espacial e uma rota Terra-Marte.',
  update(dt, t) {
    const k = spaceUI.speed * settings.speed;
    sun.rotation.y += dt * 0.05;
    planetObjs.forEach(o => {
      o.pivot.rotation.y += dt * 0.08 * o.speed * k;
      o.mesh.rotation.y += dt * 0.6 * k;
      o.moons.forEach(m => { const u = m.userData, a = t * u.sp * k + u.ph; m.position.set(Math.cos(a) * u.r, Math.sin(a * 0.3) * 0.1, Math.sin(a) * u.r); });
    });
    station.position.set(Math.cos(t * 1.2 * k) * earth.radius * 1.7, 0.2, Math.sin(t * 1.2 * k) * earth.radius * 1.7);
    station.rotation.y = -t * 1.2 * k;
    sats.forEach(s => { const u = s.userData, a = t * u.sp * k; s.position.set(Math.cos(a) * u.r, Math.sin(a) * u.r * Math.sin(u.tilt), Math.sin(a) * u.r * Math.cos(u.tilt)); });
    // rota e foguete
    if (t - lastRoute > 0.25) {
      lastRoute = t;
      const a = new THREE.Vector3(), b = new THREE.Vector3();
      earth.holder.getWorldPosition(a); P('marte').holder.getWorldPosition(b); root.worldToLocal(a); root.worldToLocal(b);
      const mid = a.clone().add(b).multiplyScalar(0.5); mid.y += 6;
      routeCurve.v0.copy(a); routeCurve.v1.copy(mid); routeCurve.v2.copy(b);
      route.geometry.setFromPoints(routeCurve.getPoints(60)); route.computeLineDistances();
    }
    routeT = (routeT + dt * 0.06 * k) % 1;
    const rp = routeCurve.getPoint(routeT), rn = routeCurve.getPoint(Math.min(1, routeT + 0.01));
    rocket.position.copy(rp); rocket.lookAt(root.localToWorld(rn.clone())); rocket.rotateX(Math.PI / 2);
    // seguir planeta
    if (spaceUI.follow) { const v = new THREE.Vector3(); P(spaceUI.follow).holder.getWorldPosition(v); emit('camfollow', v); }
  },
  enter() { openSpacePanel(); },
});

export function focusPlanet(id) {
  const o = P(id); if (!o) return;
  spaceUI.follow = id;
  const v = new THREE.Vector3(); o.holder.getWorldPosition(v);
  emit('camfocus', { target: v, dist: o.radius * 7 + 2 });
  const p = o.p;
  showInfo(p.name.toUpperCase(), `<p>${esc(p.desc)}</p><table class="kv">
    <tr><td>Tipo</td><td>${p.type}</td></tr><tr><td>Diâmetro</td><td>${(p.km * 2).toLocaleString('pt-BR')} km</td></tr>
    <tr><td>Distância do Sol</td><td>${p.au.toLocaleString('pt-BR')} UA</td></tr><tr><td>Ano</td><td>${p.period.toLocaleString('pt-BR')} dias terrestres</td></tr>
    <tr><td>Dia</td><td>${p.day}</td></tr><tr><td>Luas conhecidas</td><td>${p.moons}</td></tr></table>
    <small class="muted">Tamanhos e distâncias na tela fora de escala, para caber na visualização. Dados: NASA.</small>`, '🪐');
}
function openSpacePanel() {
  openWindow('spacepanel', {
    title: 'SPACE COMMAND · CONTROLE', icon: '🪐', w: 300, h: 380, x: 16, y: innerHeight - 470,
    content(body) {
      body.innerHTML = `
        <div class="planet-list">${PLANETS.map(p => `<button class="chip" data-p="${p.id}">${p.name}</button>`).join('')}</div>
        <label class="sl">Velocidade do tempo <input type="range" id="spSpeed" min="0" max="5" step="0.1" value="${spaceUI.speed}"><output>${spaceUI.speed}x</output></label>
        <label><input type="checkbox" id="spOrb" ${spaceUI.orbits ? 'checked' : ''}> Mostrar órbitas</label>
        <label><input type="checkbox" id="spLbl" ${spaceUI.labels ? 'checked' : ''}> Mostrar nomes</label>
        <div class="row-ctl"><button class="btn-v" id="spFree">🔭 Exploração livre</button><button class="btn-v" id="spDeep">🌌 Galaxy Explorer</button></div>
        <div class="muted small">Exploração livre: arraste para girar, role para aproximar e clique com o botão direito para mover a câmera. Toque num planeta para ver os dados.</div>`;
      body.querySelectorAll('[data-p]').forEach(b => b.onclick = () => focusPlanet(b.dataset.p));
      const sp = body.querySelector('#spSpeed'); sp.oninput = () => { spaceUI.speed = +sp.value; sp.nextElementSibling.textContent = sp.value + 'x'; };
      body.querySelector('#spOrb').onchange = e => { spaceUI.orbits = e.target.checked; orbitMat.visible = e.target.checked; routeMat.visible = e.target.checked; };
      body.querySelector('#spLbl').onchange = e => { spaceUI.labels = e.target.checked; document.body.classList.toggle('hide-labels', !e.target.checked); };
      body.querySelector('#spFree').onclick = () => { spaceUI.follow = null; emit('camfocus', { target: new THREE.Vector3(), dist: 60 }); };
      body.querySelector('#spDeep').onclick = () => emit('open', 'deep');
    },
  });
}

/* ===================== GALAXY EXPLORER ===================== */
const deep = new THREE.Group();
// buraco negro
const bh = new THREE.Group(); deep.add(bh);
const horizon = new THREE.Mesh(new THREE.SphereGeometry(1, 48, 32), new THREE.MeshBasicMaterial({ color: 0x000000 }));
horizon.userData.pick = { kind: 'blackhole' }; bh.add(horizon);
const photon = new THREE.Sprite(new THREE.SpriteMaterial({ map: glowTex, color: 0xffb070, transparent: true, opacity: 0.55, blending: THREE.AdditiveBlending, depthWrite: false })); photon.scale.set(3.4, 3.4, 1); bh.add(photon);
bh.add(new THREE.Mesh(new THREE.SphereGeometry(1.02, 48, 32), new THREE.MeshBasicMaterial({ color: 0x000000 })));
const diskRings = [];
function diskPoints(n, r0, r1, flat = true) {
  const pos = new Float32Array(n * 3), col = new Float32Array(n * 3), c = new THREE.Color();
  for (let i = 0; i < n; i++) {
    const r = r0 + Math.pow(Math.random(), 1.6) * (r1 - r0), a = Math.random() * Math.PI * 2;
    pos[i * 3] = Math.cos(a) * r; pos[i * 3 + 1] = (Math.random() - 0.5) * 0.06 * r; pos[i * 3 + 2] = Math.sin(a) * r;
    const heat = 1 - (r - r0) / (r1 - r0);
    c.setHSL(0.07 + (1 - heat) * 0.03, 1, 0.45 + heat * 0.45); col.set([c.r, c.g, c.b], i * 3);
  }
  const g = new THREE.BufferGeometry(); g.setAttribute('position', new THREE.BufferAttribute(pos, 3)); g.setAttribute('color', new THREE.BufferAttribute(col, 3));
  return new THREE.Points(g, new THREE.PointsMaterial({ size: 0.05, vertexColors: true, transparent: true, opacity: 0.95, blending: THREE.AdditiveBlending, depthWrite: false, map: glowTex }));
}
for (let i = 0; i < 5; i++) { const d = diskPoints(LOW ? 900 : 2200, 1.35 + i * 0.55, 1.9 + i * 0.55); d.userData.sp = 1.6 / (i + 1); bh.add(d); diskRings.push(d); }
const lens = diskPoints(LOW ? 800 : 1800, 1.15, 1.6); lens.rotation.x = Math.PI / 2; bh.add(lens);
bh.rotation.x = 0.25;
bh.add((() => { const l = label('BURACO NEGRO'); l.position.set(0, 2.2, 0); return l; })());
// nebulosas
const nebulas = [];
[['Nebulosa Rosa', 0xff4fa3, [-26, 8, -40]], ['Nebulosa Azul', 0x3f8cff, [30, -6, -50]], ['Nebulosa Violeta', 0x9b5cff, [-8, -14, -70]]].forEach(([name, col, p]) => {
  const g = new THREE.Group(); g.position.set(...p);
  for (let i = 0; i < 26; i++) {
    const s = new THREE.Sprite(new THREE.SpriteMaterial({ map: glowTex, color: new THREE.Color(col).offsetHSL(rand(-0.05, 0.05), 0, rand(-0.1, 0.1)), transparent: true, opacity: rand(0.08, 0.22), blending: THREE.AdditiveBlending, depthWrite: false }));
    s.position.set(rand(-7, 7), rand(-4, 4), rand(-4, 4)); const sc = rand(5, 13); s.scale.set(sc, sc, 1); g.add(s);
  }
  const hit = new THREE.Mesh(new THREE.SphereGeometry(7, 12, 8), new THREE.MeshBasicMaterial({ visible: false })); hit.userData.pick = { kind: 'nebula', name }; g.add(hit);
  const l = label(name.toUpperCase()); l.position.set(0, 6, 0); g.add(l);
  deep.add(g); nebulas.push(g);
});
// galáxias distantes
const galaxies = [];
[['Galáxia espiral', [40, 14, -90], 0.8], ['Galáxia barrada', [-50, 20, -110], -0.5], ['Galáxia elíptica', [10, 30, -140], 0.2]].forEach(([name, p, tilt], gi) => {
  const N = LOW ? 1500 : 3500, pos = new Float32Array(N * 3);
  for (let i = 0; i < N; i++) {
    const r = Math.pow(Math.random(), 0.6) * 8;
    const a = gi === 2 ? Math.random() * Math.PI * 2 : (i % 2) * Math.PI + r * 0.9 + (Math.random() - 0.5) * 0.6;
    pos[i * 3] = Math.cos(a) * r * (gi === 2 ? 1.4 : 1); pos[i * 3 + 1] = (Math.random() - 0.5) * (gi === 2 ? 3 : 0.6); pos[i * 3 + 2] = Math.sin(a) * r;
  }
  const g = new THREE.BufferGeometry(); g.setAttribute('position', new THREE.BufferAttribute(pos, 3));
  const pts = new THREE.Points(g, M.pts(0.18, 0.8, gi === 1)); pts.position.set(...p); pts.rotation.set(tilt, 0, tilt * 0.5);
  const hit = new THREE.Mesh(new THREE.SphereGeometry(8, 12, 8), new THREE.MeshBasicMaterial({ visible: false })); hit.userData.pick = { kind: 'galaxy', name }; pts.add(hit);
  const l = label(name.toUpperCase()); l.position.set(0, 6, 0); pts.add(l);
  deep.add(pts); galaxies.push(pts);
});

const DEEP_INFO = {
  blackhole: ['BURACO NEGRO', '<p>Região onde a gravidade é tão forte que nem a luz escapa. O <b>horizonte de eventos</b> é a fronteira sem volta.</p><p>O disco de acreção é gás superaquecido girando a velocidades próximas às da luz. O anel vertical simula a <b>lente gravitacional</b>: a luz de trás do disco é curvada ao redor do buraco.</p><small class="muted">Simulação visual educativa.</small>'],
  nebula: ['NEBULOSA', '<p>Nuvens gigantes de gás e poeira onde novas estrelas nascem. As cores vêm de elementos como hidrogênio (rosa), oxigênio (azul) e enxofre.</p>'],
  galaxy: ['GALÁXIA', '<p>Sistemas com bilhões de estrelas, gás e matéria escura presos pela gravidade. Podem ser espirais, barradas, elípticas ou irregulares.</p>'],
};
registerScene({
  id: 'deep', title: 'GALAXY EXPLORER', icon: '🌌', controls: 'orbit', root: deep,
  camera: { pos: [0, 3, 12], target: [0, 0, 0] }, fog: 0, stars: true, bloom: 1.1,
  pickables: () => [horizon, ...nebulas.map(n => n.children[n.children.length - 2]), ...galaxies.map(g => g.children[0])],
  onPick(obj) {
    const k = obj.userData.pick; if (!k) return;
    const [t, html] = DEEP_INFO[k.kind];
    showInfo(k.name ? k.name.toUpperCase() : t, html, '🌌');
    const v = new THREE.Vector3(); obj.getWorldPosition(v);
    emit('camfocus', { target: v, dist: k.kind === 'blackhole' ? 9 : 26 });
  },
  describe: () => 'Espaço profundo com um buraco negro e disco de acreção, três nebulosas e três galáxias distantes.',
  update(dt, t) {
    diskRings.forEach(d => { d.rotation.y += dt * d.userData.sp * settings.speed; });
    lens.rotation.z += dt * 0.6;
    photon.material.opacity = 0.45 + Math.sin(t * 2) * 0.08;
    nebulas.forEach((n, i) => { n.rotation.y += dt * 0.01 * (i + 1); });
    galaxies.forEach((g, i) => { g.rotation.y += dt * 0.03 * (i % 2 ? -1 : 1); });
  },
});
