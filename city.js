/* CYBER CITY · cidade inteligente com trânsito, trem, drones, aeroporto, energia, dia/noite e clima */
import { THREE, registerScene, M, ring, glowSprite, state, LOW, emit, settings, rand, lights, scene } from './ctx.js';
import { CSS2DObject } from 'three/addons/renderers/CSS2DRenderer.js';
import { openWindow, showInfo } from './wm.js';

const root = new THREE.Group();
const GRID = LOW ? 7 : 9, BLOCK = 6, ROAD = 2, SPAN = GRID * (BLOCK + ROAD);
const half = SPAN / 2;

// textura de janelas
function windowsTex() {
  const c = document.createElement('canvas'); c.width = 64; c.height = 128; const g = c.getContext('2d');
  g.fillStyle = '#05080e'; g.fillRect(0, 0, 64, 128);
  for (let y = 4; y < 128; y += 8) for (let x = 4; x < 64; x += 8) { if (Math.random() < 0.55) { g.fillStyle = Math.random() < 0.8 ? '#ffd9a0' : '#9fe8ff'; g.fillRect(x, y, 4, 4); } }
  const t = new THREE.CanvasTexture(c); t.colorSpace = THREE.SRGBColorSpace; t.wrapS = t.wrapT = THREE.RepeatWrapping; return t;
}
const wTex = windowsTex();
const bMat = new THREE.MeshStandardMaterial({ color: 0x1b2533, metalness: 0.6, roughness: 0.45, emissive: 0xffffff, emissiveMap: wTex, emissiveIntensity: 1 });

// chão e ruas
const ground = new THREE.Mesh(new THREE.PlaneGeometry(SPAN + 40, SPAN + 40), new THREE.MeshStandardMaterial({ color: 0x0a0f16, roughness: 0.9 }));
ground.rotation.x = -Math.PI / 2; root.add(ground);
{
  const pts = [];
  for (let i = 0; i <= GRID; i++) { const p = -half + i * (BLOCK + ROAD) - ROAD / 2; pts.push(-half, 0.02, p, half, 0.02, p, p, 0.02, -half, p, 0.02, half); }
  const g = new THREE.BufferGeometry(); g.setAttribute('position', new THREE.Float32BufferAttribute(pts, 3));
  root.add(new THREE.LineSegments(g, M.line(0.35)));
}
// prédios (instanciados)
const buildings = [];
const count = GRID * GRID * 4;
const bGeo = new THREE.BoxGeometry(1, 1, 1); bGeo.translate(0, 0.5, 0);
const inst = new THREE.InstancedMesh(bGeo, bMat, count);
const dummy = new THREE.Object3D();
const USES = ['Residencial', 'Comercial', 'Escritórios', 'Data center', 'Hospital', 'Laboratório', 'Hotel', 'Centro cultural'];
let n = 0;
for (let i = 0; i < GRID; i++) for (let j = 0; j < GRID; j++) {
  const cx = -half + i * (BLOCK + ROAD) + BLOCK / 2, cz = -half + j * (BLOCK + ROAD) + BLOCK / 2;
  const isPark = (i === Math.floor(GRID / 2) && j === Math.floor(GRID / 2));
  const isAirport = i === GRID - 1 && j === 0;
  if (isPark || isAirport) { n += 4; continue; }
  const center = 1 - Math.hypot(i - GRID / 2, j - GRID / 2) / GRID;
  for (let q = 0; q < 4; q++) {
    const ox = (q % 2 ? 1 : -1) * 1.45, oz = (q > 1 ? 1 : -1) * 1.45;
    const hgt = rand(2, 6) + Math.pow(center, 2) * rand(6, 22);
    dummy.position.set(cx + ox, 0, cz + oz); dummy.scale.set(rand(1.6, 2.5), hgt, rand(1.6, 2.5)); dummy.updateMatrix();
    inst.setMatrixAt(n, dummy.matrix);
    buildings[n] = { id: 'B-' + String(n + 101).padStart(4, '0'), h: hgt, floors: Math.round(hgt * 3.2), use: USES[Math.floor(Math.random() * USES.length)], kw: Math.round(hgt * rand(40, 90)), pos: dummy.position.clone() };
    n++;
  }
}
for (let k = 0; k < count; k++) if (!buildings[k]) { dummy.position.set(0, -100, 0); dummy.scale.set(0.001, 0.001, 0.001); dummy.updateMatrix(); inst.setMatrixAt(k, dummy.matrix); }
inst.instanceMatrix.needsUpdate = true;
root.add(inst);
// parque central
{
  const i = Math.floor(GRID / 2), cx = -half + i * (BLOCK + ROAD) + BLOCK / 2;
  const park = new THREE.Mesh(new THREE.CircleGeometry(2.8, 32), new THREE.MeshStandardMaterial({ color: 0x0f3b22, roughness: 1 })); park.rotation.x = -Math.PI / 2; park.position.set(cx, 0.03, cx); root.add(park);
  const tower = new THREE.Group(); tower.position.set(cx, 0, cx);
  tower.add(new THREE.Mesh(new THREE.CylinderGeometry(0.15, 0.5, 30, 12), new THREE.MeshStandardMaterial({ color: 0x8aa0b8, metalness: 0.9, roughness: 0.2 })).translateY(15));
  const top = glowSprite(2.2, 0.9, true); top.position.y = 30.5; tower.add(top);
  const d = document.createElement('div'); d.className = 'label3d'; d.innerHTML = '<b>TORRE VISION</b><span>Centro de controle</span>';
  const l = new CSS2DObject(d); l.position.y = 32; tower.add(l);
  tower.traverse(o => { o.userData.pick = { kind: 'tower' }; });
  root.add(tower);
  var towerTop = top;
}
// aeroporto
const plane = new THREE.Group();
{
  const ax = -half + (GRID - 1) * (BLOCK + ROAD) + BLOCK / 2, az = -half + BLOCK / 2;
  const runway = new THREE.Mesh(new THREE.PlaneGeometry(1.4, 6), new THREE.MeshStandardMaterial({ color: 0x202833 })); runway.rotation.x = -Math.PI / 2; runway.position.set(ax, 0.03, az); root.add(runway);
  for (let k = -2; k <= 2; k++) { const s = glowSprite(0.25, 0.9); s.position.set(ax, 0.1, az + k * 1.3); root.add(s); }
  const pm = new THREE.MeshStandardMaterial({ color: 0xf0f4f8, metalness: 0.4, roughness: 0.4 });
  plane.add(new THREE.Mesh(new THREE.CylinderGeometry(0.08, 0.08, 0.9, 10), pm).rotateX(Math.PI / 2));
  plane.add(new THREE.Mesh(new THREE.BoxGeometry(0.9, 0.02, 0.18), pm));
  plane.add(new THREE.Mesh(new THREE.BoxGeometry(0.3, 0.02, 0.1), pm).translateZ(-0.4));
  plane.userData = { ax, az }; root.add(plane);
}
// carros
const CARS = LOW ? 60 : 140;
const carGeo = new THREE.BoxGeometry(0.35, 0.18, 0.7);
const carInst = new THREE.InstancedMesh(carGeo, new THREE.MeshStandardMaterial({ color: 0xffffff, metalness: 0.5, roughness: 0.3, emissive: 0x111111 }), CARS);
const cars = [];
const pal = [0xff3b5c, 0x22d3ff, 0xffffff, 0xffc23d, 0x39ff88, 0x8a8fff, 0x222831];
for (let i = 0; i < CARS; i++) {
  const axisX = Math.random() < 0.5, lane = Math.floor(Math.random() * (GRID + 1));
  const p = -half + lane * (BLOCK + ROAD) - ROAD / 2, dir = Math.random() < 0.5 ? 1 : -1;
  cars.push({ axisX, p: p + dir * 0.45, dir, s: rand(-half, half), v: rand(3, 7) });
  carInst.setColorAt(i, new THREE.Color(pal[i % pal.length]));
}
carInst.instanceColor.needsUpdate = true;
root.add(carInst);
const headlights = new THREE.Points(new THREE.BufferGeometry().setAttribute('position', new THREE.BufferAttribute(new Float32Array(CARS * 3), 3)), new THREE.PointsMaterial({ color: 0xfff1c4, size: 0.35, map: glowSprite().material.map, transparent: true, blending: THREE.AdditiveBlending, depthWrite: false }));
root.add(headlights);
// trem elevado
const trainPath = new THREE.CatmullRomCurve3([...Array(16)].map((_, i) => { const a = i / 16 * Math.PI * 2; return new THREE.Vector3(Math.cos(a) * half * 0.62, 3.2, Math.sin(a) * half * 0.48); }), true);
root.add(new THREE.Line(new THREE.BufferGeometry().setFromPoints(trainPath.getPoints(300)), M.line(0.7, true)));
const train = [];
for (let i = 0; i < 6; i++) {
  const car = new THREE.Mesh(new THREE.BoxGeometry(0.5, 0.4, 1.3), new THREE.MeshStandardMaterial({ color: 0xe8eef5, metalness: 0.7, roughness: 0.25, emissive: 0x1b6dff, emissiveIntensity: 0.4 }));
  car.userData.pick = { kind: 'train' }; root.add(car); train.push(car);
}
// drones
const DRONES = LOW ? 14 : 30;
const drones = [];
for (let i = 0; i < DRONES; i++) { const d = glowSprite(0.45, 0.95, i % 3 === 0); d.userData = { r: rand(6, half), h: rand(8, 20), sp: rand(0.1, 0.35) * (Math.random() < 0.5 ? 1 : -1), ph: rand(0, 6.28), w: rand(0.5, 2) }; root.add(d); drones.push(d); }
// energia: fazenda solar + linhas
{
  const solar = new THREE.Group(); solar.position.set(-half - 8, 0, 0);
  const pm = new THREE.MeshStandardMaterial({ color: 0x0d2a6b, metalness: 0.4, roughness: 0.3, emissive: 0x061533 });
  for (let x = 0; x < 4; x++) for (let z = 0; z < 8; z++) { const p = new THREE.Mesh(new THREE.BoxGeometry(1.2, 0.05, 0.8), pm); p.position.set(x * 1.5, 0.4, (z - 4) * 1.1); p.rotation.z = 0.35; solar.add(p); }
  solar.traverse(o => { o.userData.pick = { kind: 'solar' }; });
  root.add(solar);
  const line = new THREE.Line(new THREE.BufferGeometry().setFromPoints([new THREE.Vector3(-half - 3, 2, 0), new THREE.Vector3(-half + 4, 5, 0), new THREE.Vector3(0, 30, 0)]), M.dash(0.8, 0.5, 0.3)); line.computeLineDistances(); root.add(line);
}
// painéis informativos holográficos
const boards = [];
function boardTexture(lines) {
  const c = document.createElement('canvas'); c.width = 256; c.height = 128; const g = c.getContext('2d');
  g.fillStyle = 'rgba(0,30,45,0.6)'; g.fillRect(0, 0, 256, 128); g.strokeStyle = settings.primary; g.lineWidth = 3; g.strokeRect(2, 2, 252, 124);
  g.fillStyle = '#fff'; g.font = '700 18px Orbitron, sans-serif'; g.fillText(lines[0], 12, 30);
  g.font = '16px "Share Tech Mono", monospace'; g.fillStyle = settings.primary; lines.slice(1).forEach((l, i) => g.fillText(l, 12, 60 + i * 24));
  return new THREE.CanvasTexture(c);
}
[[-12, 9, 6], [14, 11, -8], [4, 14, 16]].forEach((p, i) => {
  const m = new THREE.Mesh(new THREE.PlaneGeometry(5, 2.5), new THREE.MeshBasicMaterial({ transparent: true, side: THREE.DoubleSide, depthWrite: false }));
  m.position.set(...p); root.add(m); boards.push(m);
});

const city = { hour: 20, auto: true, rain: false, view: 'orbit' };
// chuva
const RAIN = LOW ? 1500 : 4000;
const rainPos = new Float32Array(RAIN * 3);
for (let i = 0; i < RAIN; i++) { rainPos[i * 3] = rand(-half, half); rainPos[i * 3 + 1] = rand(0, 40); rainPos[i * 3 + 2] = rand(-half, half); }
const rain = new THREE.Points(new THREE.BufferGeometry().setAttribute('position', new THREE.BufferAttribute(rainPos, 3)), new THREE.PointsMaterial({ color: 0x9ccaff, size: 0.08, transparent: true, opacity: 0.6 }));
rain.visible = false; root.add(rain);

const sky = new THREE.Color(), night = new THREE.Color(0x02060d), dawn = new THREE.Color(0xff8a5c), day = new THREE.Color(0x6fb6ff);
let lastBoard = -1;
function applyTime() {
  const h = city.hour, d = Math.max(0, Math.sin((h - 6) / 12 * Math.PI)); // 0 noite .. 1 meio-dia
  const tw = Math.max(0, 1 - Math.abs(h - 6.5) / 1.5) + Math.max(0, 1 - Math.abs(h - 18.5) / 1.5);
  sky.copy(night).lerp(day, d).lerp(dawn, Math.min(1, tw) * 0.6);
  city.light = d;
  return d;
}

registerScene({
  id: 'city', title: 'CYBER CITY', icon: '🏙', controls: 'orbit', root,
  camera: { pos: [half * 0.9, half * 0.7, half * 1.1], target: [0, 2, 0] }, fog: 0.012, stars: true, bloom: 0.5,
  pickables: () => [inst, plane, ...train, root.children.find(o => o.userData.pick?.kind === 'tower') || inst],
  onPick(obj, hit) {
    if (obj === inst && hit?.instanceId != null) {
      const b = buildings[hit.instanceId]; if (!b) return;
      showInfo('PRÉDIO ' + b.id, `<table class="kv"><tr><td>Uso</td><td>${b.use}</td></tr><tr><td>Altura</td><td>${Math.round(b.h * 4)} m</td></tr><tr><td>Andares</td><td>${b.floors}</td></tr><tr><td>Consumo de energia</td><td>${b.kw.toLocaleString('pt-BR')} kW</td></tr></table><small class="muted">Dados simulados da cidade fictícia.</small>`, '🏢');
      emit('camfocus', { target: b.pos.clone().setY(b.h * 0.6), dist: 18 });
      return;
    }
    let o = obj; while (o && !o.userData.pick) o = o.parent; const k = o?.userData.pick?.kind;
    if (k === 'tower') showInfo('TORRE VISION', '<p>Centro de controle da cidade: coordena trânsito, energia, drones e clima.</p>', '🗼');
    else if (k === 'train') showInfo('METRÔ ELEVADO', '<p>Trem de levitação magnética (fictício) com 6 vagões, circulando no anel central.</p>', '🚝');
    else if (k === 'solar') showInfo('FAZENDA SOLAR', '<p>32 painéis fotovoltaicos que alimentam a rede da cidade durante o dia.</p>', '☀');
  },
  describe: () => `Cidade inteligente fictícia com ${buildings.filter(Boolean).length} prédios, trânsito, metrô elevado, drones, aeroporto e fazenda solar. Agora são ${Math.floor(city.hour)}h na simulação.`,
  update(dt, t) {
    const k = settings.speed;
    if (city.auto) city.hour = (city.hour + dt * 0.25 * k) % 24;
    const d = applyTime();
    renderer_bg(sky);
    lights.hemi.intensity = 0.25 + d * 1.1; lights.sun.intensity = 0.2 + d * 1.8;
    bMat.emissiveIntensity = 0.75 - d * 0.65;
    // carros
    const hp = headlights.geometry.attributes.position;
    cars.forEach((c, i) => {
      c.s += c.v * c.dir * dt * k; if (c.s > half) c.s = -half; if (c.s < -half) c.s = half;
      if (c.axisX) { dummy.position.set(c.s, 0.12, c.p); dummy.rotation.set(0, Math.PI / 2, 0); } else { dummy.position.set(c.p, 0.12, c.s); dummy.rotation.set(0, 0, 0); }
      dummy.scale.set(1, 1, 1); dummy.updateMatrix(); carInst.setMatrixAt(i, dummy.matrix);
      const fx = c.axisX ? c.dir * 0.4 : 0, fz = c.axisX ? 0 : c.dir * 0.4;
      hp.setXYZ(i, dummy.position.x + fx, 0.2, dummy.position.z + fz);
    });
    carInst.instanceMatrix.needsUpdate = true; hp.needsUpdate = true;
    headlights.material.opacity = 1 - d * 0.8;
    // trem
    train.forEach((c, i) => { const u = ((t * 0.03 * k) + i * 0.012) % 1; c.position.copy(trainPath.getPointAt(u)); c.lookAt(trainPath.getPointAt((u + 0.001) % 1)); });
    // drones
    drones.forEach(dr => { const u = dr.userData, a = t * u.sp * k + u.ph; dr.position.set(Math.cos(a) * u.r, u.h + Math.sin(a * u.w) * 1.5, Math.sin(a * 1.3) * u.r * 0.8); });
    // avião decolando em loop
    const pu = (t * 0.08 * k) % 1, { ax, az } = plane.userData;
    plane.position.set(ax, 0.15 + Math.max(0, pu - 0.3) * 18, az - 3 + pu * 30);
    plane.rotation.x = pu > 0.3 ? -0.25 : 0; plane.visible = pu < 0.95;
    towerTop.material.opacity = 0.5 + Math.abs(Math.sin(t * 2)) * 0.5;
    // chuva
    if (rain.visible) { const rp = rain.geometry.attributes.position; for (let i = 0; i < RAIN; i++) { let y = rp.getY(i) - dt * 30; if (y < 0) y = 40; rp.setY(i, y); } rp.needsUpdate = true; }
    // painéis (atualiza 1x por segundo)
    const sec = Math.floor(t);
    if (sec !== lastBoard) {
      lastBoard = sec;
      const hh = String(Math.floor(city.hour)).padStart(2, '0') + ':' + String(Math.floor((city.hour % 1) * 60)).padStart(2, '0');
      const texts = [['TRÂNSITO', `Veículos: ${CARS}`, `Fluxo: ${Math.round(70 + Math.sin(t / 5) * 20)}%`, `Hora: ${hh}`], ['ENERGIA', `Demanda: ${Math.round(820 + (1 - d) * 400)} MW`, `Solar: ${Math.round(d * 180)} MW`], ['CLIMA', city.rain ? 'Chuva moderada' : 'Tempo estável', `Drones ativos: ${DRONES}`]];
      boards.forEach((b, i) => { if (b.material.map) b.material.map.dispose(); b.material.map = boardTexture(texts[i]); b.material.needsUpdate = true; });
    }
    boards.forEach(b => b.lookAt(state.camPos || new THREE.Vector3(0, 10, 40)));
  },
  enter() { openCityPanel(); },
  exit() { renderer_bg(null); lights.hemi.intensity = 0.9; lights.sun.intensity = 1.6; },
});
function renderer_bg(c) { scene.background = c ? c.clone() : null; if (scene.fog) scene.fog.color.copy(c || night); }

function openCityPanel() {
  openWindow('citypanel', {
    title: 'CYBER CITY · CONTROLE', icon: '🏙', w: 300, h: 300, x: 16, y: innerHeight - 390,
    content(body) {
      body.innerHTML = `
        <label class="sl">Hora do dia <input type="range" id="ctH" min="0" max="23.9" step="0.1" value="${city.hour.toFixed(1)}"><output id="ctHo"></output></label>
        <label><input type="checkbox" id="ctAuto" ${city.auto ? 'checked' : ''}> Ciclo dia/noite automático</label>
        <label><input type="checkbox" id="ctRain" ${city.rain ? 'checked' : ''}> Chuva</label>
        <div class="row-ctl"><button class="btn-v" id="ctTop">Vista aérea</button><button class="btn-v" id="ctStreet">Nível da rua</button><button class="btn-v" id="ctTower">Torre</button></div>
        <div class="muted small">Navegue arrastando (girar), rolando (zoom) e com o botão direito (mover). Toque num prédio para ver os dados.</div>`;
      const h = body.querySelector('#ctH'), ho = body.querySelector('#ctHo');
      const sync = () => { ho.textContent = `${String(Math.floor(city.hour)).padStart(2, '0')}h`; };
      h.oninput = () => { city.hour = +h.value; city.auto = false; body.querySelector('#ctAuto').checked = false; sync(); };
      body.querySelector('#ctAuto').onchange = e => { city.auto = e.target.checked; };
      body.querySelector('#ctRain').onchange = e => { city.rain = rain.visible = e.target.checked; if (scene.fog) scene.fog.density = e.target.checked ? 0.025 : 0.012; };
      body.querySelector('#ctTop').onclick = () => emit('camfocus', { target: new THREE.Vector3(0, 0, 0), dist: SPAN * 1.2, from: new THREE.Vector3(0, 1, 0.15) });
      body.querySelector('#ctStreet').onclick = () => emit('camfocus', { target: new THREE.Vector3(-half + BLOCK + 1, 1, 0), dist: 6, from: new THREE.Vector3(1, 0.15, 0) });
      body.querySelector('#ctTower').onclick = () => emit('camfocus', { target: new THREE.Vector3(0, 20, 0), dist: 28 });
      sync(); const iv = setInterval(() => { if (city.auto) { h.value = city.hour.toFixed(1); sync(); } }, 500);
      return () => clearInterval(iv);
    },
  });
}
