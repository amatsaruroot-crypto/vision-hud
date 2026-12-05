/* VISION 4.0 — GOD MODE · orquestrador: boot, cenas, câmera, gestos com duas mãos, menu, modos e atalhos
   CREATED BY MR. ROBOT */
import { THREE, $, clamp, lerp, rand, esc, emit, on, store, settings, saveSettings, LOW, canvas, renderer, scene, camera, lights,
  state, SCENES, M, setPrimary, cycleTheme, beep, sweep, chime, unlockAudio, dotTex } from './ctx.js';
import { EffectComposer } from 'three/addons/postprocessing/EffectComposer.js';
import { RenderPass } from 'three/addons/postprocessing/RenderPass.js';
import { UnrealBloomPass } from 'three/addons/postprocessing/UnrealBloomPass.js';
import { OutputPass } from 'three/addons/postprocessing/OutputPass.js';
import { OrbitControls } from 'three/addons/controls/OrbitControls.js';
import { CSS2DRenderer } from 'three/addons/renderers/CSS2DRenderer.js';
import { openWindow, closeWindow, closeAll, notify, toggleNotifs, clearNotifs, setPinned, drag, windowFromElement, listWindows, isOpen } from './wm.js';
import { MODULES, setModule } from './core.js';
import { openRobotLab, openRoboticsLab, selectedBot, selectRobot } from './robots.js';
import { focusPlanet } from './space.js';
import './city.js';
import './matrix.js';
import { openStudio, openGarage, openAvatar } from './holo.js';
import { openSims, SIM_CENTER, PHYSICS_LAB, QUANTUM_LAB } from './sims.js';
import { AI, openAI, openVoice, toggleVoice, voice, checkBackend } from './ai.js';
import { openSettings, openMonitor, openSecurity, openCalendar, openWeather, loadWeather, weather, weatherChip, openProjects, openCalibration, calib, openAILab, openDigital } from './apps.js';

/* ================= RENDER ================= */
const composer = new EffectComposer(renderer);
composer.addPass(new RenderPass(scene, camera));
const bloom = new UnrealBloomPass(new THREE.Vector2(innerWidth, innerHeight), 0.55, 0.35, 0.18);
composer.addPass(bloom);
composer.addPass(new OutputPass());
const labelRenderer = new CSS2DRenderer();
labelRenderer.setSize(innerWidth, innerHeight);
labelRenderer.domElement.id = 'labels';
document.body.appendChild(labelRenderer.domElement);
const controls = new OrbitControls(camera, canvas);
controls.enableDamping = true; controls.dampingFactor = 0.08; controls.enabled = false;
controls.maxDistance = 400; controls.minDistance = 0.6;

const tiltGroup = new THREE.Group(); scene.add(tiltGroup);

/* estrelas de fundo e poeira próxima (v3) */
const starsFar = (() => {
  const N = LOW ? 2500 : 6000, pos = new Float32Array(N * 3);
  for (let i = 0; i < N; i++) { const r = rand(300, 900), th = Math.random() * Math.PI * 2, ph = Math.acos(2 * Math.random() - 1); pos.set([r * Math.sin(ph) * Math.cos(th), r * Math.sin(ph) * Math.sin(th), r * Math.cos(ph)], i * 3); }
  const g = new THREE.BufferGeometry(); g.setAttribute('position', new THREE.BufferAttribute(pos, 3));
  return new THREE.Points(g, new THREE.PointsMaterial({ color: 0xcfe6ff, size: 1.6, sizeAttenuation: true, map: dotTex, transparent: true, depthWrite: false, blending: THREE.AdditiveBlending }));
})();
scene.add(starsFar);
const PCOUNT = LOW ? 900 : 1800;
const pPos = new Float32Array(PCOUNT * 3), pVel = new Float32Array(PCOUNT * 3), pHome = new Float32Array(PCOUNT * 3);
for (let i = 0; i < PCOUNT; i++) { const r = 2.8 + Math.pow(Math.random(), 0.7) * 7, th = Math.random() * Math.PI * 2, ph = Math.acos(2 * Math.random() - 1); pHome[i * 3] = pPos[i * 3] = r * Math.sin(ph) * Math.cos(th); pHome[i * 3 + 1] = pPos[i * 3 + 1] = r * Math.sin(ph) * Math.sin(th); pHome[i * 3 + 2] = pPos[i * 3 + 2] = r * Math.cos(ph); }
const pGeo = new THREE.BufferGeometry(); pGeo.setAttribute('position', new THREE.BufferAttribute(pPos, 3));
const dust = new THREE.Points(pGeo, M.pts(0.04, 0.55)); scene.add(dust);

const shockwaves = [];
function spawnShock(power, at = new THREE.Vector3()) {
  const m = M.basic(0.9); const mesh = new THREE.Mesh(new THREE.RingGeometry(0.95, 1.0, 96), m);
  mesh.position.copy(at); mesh.lookAt(camera.position); mesh.userData = { life: 0, max: 1.1 + power * 0.6, power };
  scene.add(mesh); shockwaves.push(mesh);
}

/* ================= CENAS ================= */
let active = null, bloomBase = 1, bootK = 0;
const sceneScale = {};
const SCENE_PANELS = { space: ['spacepanel'], city: ['citypanel'], matrix: ['matrixpanel'], holo: ['studio'], garage: ['garagepanel'], avatar: ['avatarpanel'], robots: ['robotlab', 'roboticslab'] };
export function switchScene(id) {
  const def = SCENES[id]; if (!def) return;
  if (active === def) return;
  if (active) {
    tiltGroup.remove(active.root);
    active.root.traverse(o => { if (o.isCSS2DObject && o.element.parentNode) o.element.parentNode.removeChild(o.element); });
    try { active.exit && active.exit(); } catch (e) { console.error(e); }
    sceneScale[active.id] = state.targetScale;
    (SCENE_PANELS[active.id] || []).concat('info').forEach(w => isOpen(w) && closeWindow(w));
  }
  active = def; state.scene = id; state.sceneTitle = def.title;
  def.root.rotation.set(0, 0, 0);
  state.targetScale = state.scale = 1; def.root.scale.setScalar(1);
  state.rotVel.set(0, 0); state.tilt.set(0, 0); state.targetTilt.set(0, 0); tiltGroup.rotation.set(0, 0, 0);
  tiltGroup.add(def.root);
  scene.fog = def.fog ? new THREE.FogExp2(0x02060d, def.fog) : null;
  scene.background = null;
  camTween = null; follow = null;
  camera.position.set(...def.camera.pos); controls.target.set(...def.camera.target); camera.lookAt(controls.target);
  controls.enabled = def.controls === 'orbit'; controls.update();
  dust.visible = id === 'core'; starsFar.visible = def.stars !== false;
  bloomBase = def.bloom ?? 1;
  $('sceneTitle').innerHTML = `${def.icon || '◈'} ${esc(def.title)}${id === 'core' ? ' · ' + MODULES[state.module].name : ''}`;
  document.body.dataset.scene = id;
  const fl = $('flash'); fl.style.transition = 'none'; fl.style.opacity = '0.5'; requestAnimationFrame(() => { fl.style.transition = 'opacity .8s'; fl.style.opacity = '0'; });
  if (bootK >= 1) sweep(200, 900, 0.35, 'sine', 0.05);
  try { def.enter && def.enter(); } catch (e) { console.error(e); }
  emit('scene', id);
}
on('module', i => {
  document.querySelectorAll('#dock button').forEach(b => b.classList.toggle('on', +b.dataset.m === i));
  const bn = $('modBanner'); bn.innerHTML = `${MODULES[i].name}<small>MÓDULO ${i + 1}</small>`; bn.classList.add('show');
  clearTimeout(bn._t); bn._t = setTimeout(() => bn.classList.remove('show'), 1300);
  spawnShock(0.25); state.spinBoost = 2.5;
  beep(500, 0.06, 'triangle'); setTimeout(() => beep(800, 0.06, 'triangle'), 70); setTimeout(() => beep(1200, 0.1, 'triangle'), 140);
  if (state.scene === 'core') $('sceneTitle').innerHTML = `◉ CORE · ${MODULES[i].name}`;
});

/* câmera: foco suave e seguir objeto */
let camTween = null, follow = null;
on('camfocus', ({ target, dist, from }) => {
  const dir = from ? from.clone().normalize() : camera.position.clone().sub(controls.target).normalize();
  camTween = { t: 0, p0: camera.position.clone(), t0: controls.target.clone(), p1: target.clone().add(dir.multiplyScalar(dist)), t1: target.clone() };
  follow = null;
});
on('camfollow', v => { follow = v.clone(); });
on('resetview', () => { if (!active) return; active.root.rotation.set(0, 0, 0); state.targetScale = 1; state.rotVel.set(0, 0); const c = active.camera; emit('camfocus', { target: new THREE.Vector3(...c.target), dist: new THREE.Vector3(...c.pos).distanceTo(new THREE.Vector3(...c.target)), from: new THREE.Vector3(...c.pos).sub(new THREE.Vector3(...c.target)) }); });

/* ================= MENU / NAVEGAÇÃO ================= */
const MENU = [
  ['CORE', [['core:0', 'Núcleo', '◉'], ['core:1', 'Planeta', '🌐'], ['core:2', 'DNA', '🧬'], ['core:3', 'Reator', '⚛'], ['core:4', 'Galáxia', '🌀']]],
  ['INTELLIGENCE', [['ai', 'Vision AI', '◎'], ['ailab', 'AI Lab', '🧠'], ['voice', 'Voice Center', '🎙']]],
  ['ROBOTS', [['robotlab', 'Robot Lab', '🤖'], ['robots', 'Robot Universe', '🦾'], ['roboticslab', 'Robotics Lab', '🧩']]],
  ['UNIVERSE', [['space', 'Space Command', '🪐'], ['deep', 'Galaxy Explorer', '🌌'], ['matrix', 'Matrix', '⌬']]],
  ['SCIENCE', [['bio', 'Bio Lab', '🧫'], ['chem', 'Chem Lab', '⚗'], ['physics', 'Physics Lab', '🧲'], ['quantum', 'Quantum Lab', 'ψ'], ['digital', 'Digital Lab', '💡']]],
  ['HOLOGRAMS', [['holo', 'Hologram Studio', '✦'], ['objects', '3D Objects', '📦'], ['avatar', 'Avatar Studio', '🧑‍🚀'], ['garage', 'Garage', '🏎']]],
  ['SIMULATION', [['sims', 'Simulator Center', '🎛'], ['eng', 'Engineering Lab', '⚙'], ['city', 'Cyber City', '🏙']]],
  ['CONTROL', [['security', 'Security Center', '🛡'], ['monitor', 'System Monitor', '📊'], ['settings', 'Settings', '🔧'], ['projects', 'Projetos', '🗂'], ['calibration', 'Calibração', '✋'], ['calendar', 'Calendário', '📅'], ['weather', 'Clima', '🌦']]],
];
MENU.forEach(([, items]) => items.forEach(([id, l]) => { AI.labels[id] = l; }));
Object.assign(AI.labels, { labs: 'Laboratórios', 'mode:desktop': 'Desktop HUD', 'mode:holo': 'Holográfico', 'mode:command': 'Central de Comando', 'mode:minimal': 'Mínimo', 'mode:cinematic': 'Cinematográfico', studio: 'Hologram Studio' });

const go = (sceneId, after) => () => { switchScene(sceneId); after && after(); };
const OPEN = {
  core: go('core'),
  ...Object.fromEntries([0, 1, 2, 3, 4].map(i => ['core:' + i, () => { switchScene('core'); setModule(i); }])),
  robots: go('robots'), robotlab: go('robots', openRobotLab), roboticslab: go('robots', openRoboticsLab),
  space: go('space'), deep: go('deep'), city: go('city'), matrix: go('matrix'),
  holo: go('holo'), studio: go('holo', () => openStudio()), objects: go('holo', () => openStudio('Importados')),
  garage: go('garage'), garagepanel: go('garage', openGarage), avatar: go('avatar'), avatarpanel: go('avatar', openAvatar),
  chem: go('holo', () => openStudio('Química', 'h2o')), bio: go('holo', () => openStudio('Biologia', 'cell')), eng: go('holo', () => openStudio('Engenharia', 'gears')),
  ai: openAI, ailab: openAILab, voice: openVoice,
  sims: () => openSims('sims', 'SIMULATOR CENTER', SIM_CENTER), physics: () => openSims('physics', 'PHYSICS LAB', PHYSICS_LAB), quantum: () => openSims('quantum', 'QUANTUM LAB', QUANTUM_LAB),
  digital: openDigital, security: openSecurity, monitor: openMonitor, settings: openSettings, calibration: openCalibration,
  projects: () => openProjects(getSnapshot, applySnapshot), weather: openWeather, calendar: openCalendar,
  labs: openLabsHub, menu: () => toggleMenu(true),
};
on('open', id => { const f = OPEN[id]; if (f) { try { f(); } catch (e) { console.error(e); notify('Erro', String(e.message || e), 'err'); } if (window.innerWidth < 900) toggleMenu(false); } });

function openLabsHub() {
  const labs = [['bio', 'Bio Lab', '🧫', 'Células, DNA e anatomia em 3D'], ['chem', 'Chem Lab', '⚗', 'Moléculas com cores CPK'], ['physics', 'Physics Lab', '🧲', 'Gravidade, campos, energia, colisões'], ['quantum', 'Quantum Lab', 'ψ', 'Experimento da dupla fenda'], ['eng', 'Engineering Lab', '⚙', 'Engrenagens, motor e turbina'], ['roboticslab', 'Robotics Lab', '🧩', 'Programação visual de robôs'], ['ailab', 'AI Lab', '🧠', 'Rede neural treinando ao vivo'], ['digital', 'Digital Lab', '💡', 'Portas lógicas e binário']];
  openWindow('labs', { title: 'LABORATÓRIOS', icon: '🔬', w: 440, h: 420, content(b) {
    b.innerHTML = `<div class="hub">${labs.map(([id, n, i, d]) => `<button class="hub-i" data-go="${id}"><i>${i}</i><b>${n}</b><span>${d}</span></button>`).join('')}</div>`;
    b.querySelectorAll('[data-go]').forEach(x => x.onclick = () => emit('open', x.dataset.go));
  } });
}

function buildMenu() {
  $('smList').innerHTML = MENU.map(([cat, items]) => `<div class="sm-cat"><h5>${cat}</h5>${items.map(([id, l, i]) => `<button class="sm-item" data-go="${id}"><i>${i}</i>${l}</button>`).join('')}</div>`).join('');
  $('smList').querySelectorAll('[data-go]').forEach(b => b.onclick = () => emit('open', b.dataset.go));
}
function toggleMenu(force) { const open = force ?? !document.body.classList.contains('menu-open'); document.body.classList.toggle('menu-open', open); if (open) beep(600, 0.04, 'triangle', 0.03); }
buildMenu();
setPinned([{ id: 'ai', icon: '◎', label: 'Vision AI' }, { id: 'robots', icon: '🤖', label: 'Robôs' }, { id: 'space', icon: '🪐', label: 'Espaço' }, { id: 'holo', icon: '✦', label: 'Hologramas' }, { id: 'sims', icon: '🎛', label: 'Simuladores' }, { id: 'city', icon: '🏙', label: 'Cidade' }, { id: 'labs', icon: '🔬', label: 'Labs' }, { id: 'settings', icon: '🔧', label: 'Ajustes' }]);

/* ================= MODOS ================= */
const MODE_NAMES = { desktop: 'Desktop HUD', holo: 'Holographic Mode', command: 'Fullscreen Command Center', minimal: 'Minimal Mode', cinematic: 'Cinematic Mode' };
function setMode(m) {
  if (!MODE_NAMES[m]) return;
  state.mode = m; document.body.dataset.mode = m; $('modeSel').value = m; store.set('mode', m);
  controls.autoRotate = m === 'cinematic' && settings.autoOrbit; controls.autoRotateSpeed = 0.7;
  if (m === 'command') {
    if (document.documentElement.requestFullscreen && !document.fullscreenElement) document.documentElement.requestFullscreen().catch(() => {});
    openMonitor(); openSecurity(); openAI();
  }
  if (m === 'cinematic') toggleMenu(false);
  notify('Modo ' + MODE_NAMES[m], m === 'cinematic' ? 'Pressione H ou Esc para sair.' : '');
}
on('mode', setMode);
on('themeset', c => { if (c) setPrimary(c); else cycleTheme(); });
on('settings', k => { if (k === 'autoOrbit' || k === '*') controls.autoRotate = state.mode === 'cinematic' && settings.autoOrbit; });

/* ================= AÇÕES ================= */
function burst(power) {
  const at = new THREE.Vector3(); if (active) active.root.getWorldPosition(at);
  spawnShock(power, at); if (power > 0.6) setTimeout(() => spawnShock(power * 0.6, at), 140);
  state.spinBoost = 3 + power * 6; state.shake = 0.15 + power * 0.25;
  if (dust.visible) for (let i = 0; i < PCOUNT; i++) { const x = pPos[i * 3], y = pPos[i * 3 + 1], z = pPos[i * 3 + 2], d = Math.hypot(x, y, z) || 1, f = (0.05 + power * 0.25) * (1 + Math.random()); pVel[i * 3] += x / d * f; pVel[i * 3 + 1] += y / d * f; pVel[i * 3 + 2] += z / d * f; }
  const fl = $('flash'); fl.style.transition = 'none'; fl.style.opacity = String(0.4 + power * 0.5); requestAnimationFrame(() => { fl.style.transition = 'opacity .7s'; fl.style.opacity = '0'; });
  sweep(220, 40, 0.5, 'sawtooth', 0.08 + power * 0.06);
}
function toggleFullscreen() { if (document.fullscreenElement) document.exitFullscreen(); else document.documentElement.requestFullscreen?.().catch(() => {}); }
on('cmd', it => {
  if (it.type === 'burst') burst(0.8);
  if (it.type === 'fullscreen') toggleFullscreen();
  if (it.type === 'closeall') closeAll();
  if (it.type === 'camera') it.on ? startCamera() : stopCamera();
  if (it.type === 'menu') toggleMenu(true);
});
on('sfx', k => { if (k === 'warp') sweep(80, 1600, 1.2, 'sawtooth', 0.07); });
function runGestureAction(a) {
  if (a === 'theme') { cycleTheme(); beep(700, 0.07, 'triangle'); setTimeout(() => beep(1050, 0.09, 'triangle'), 80); }
  else if (a === 'burst') burst(0.7);
  else if (a === 'menu') toggleMenu();
  else if (a === 'ai') openAI();
  else if (a === 'home') emit('open', 'core:0');
}
AI.describe = () => {
  const base = active?.describe ? active.describe() : '';
  return `Você está em ${active?.title || 'VISION'}. ${base}`.trim();
};

/* ================= SNAPSHOT DE PROJETOS ================= */
function getSnapshot() {
  return { scene: state.scene, sceneTitle: state.sceneTitle, module: state.module, primary: settings.primary, secondary: settings.secondary, mode: state.mode,
    windows: listWindows().map(w => w.id).filter(id => OPEN[id] && !['robots', 'space', 'city', 'matrix', 'holo', 'garage', 'avatar', 'deep'].includes(id)),
    robot: selectedBot()?.cfg.id, camera: { p: camera.position.toArray(), t: controls.target.toArray() } };
}
function applySnapshot(s) {
  if (!s) return;
  if (s.primary) setPrimary(s.primary);
  if (s.scene) switchScene(s.scene);
  if (s.scene === 'core' && s.module != null) setModule(s.module);
  if (s.robot) selectRobot(s.robot, false);
  (s.windows || []).forEach(id => OPEN[id] && OPEN[id]());
  if (s.mode && s.mode !== state.mode) setMode(s.mode);
  if (s.camera && controls.enabled) { camera.position.fromArray(s.camera.p); controls.target.fromArray(s.camera.t); }
}

/* ================= PICKING ================= */
const ray = new THREE.Raycaster(); ray.params.Points.threshold = 0.05;
const visibleChain = o => { while (o) { if (!o.visible) return false; o = o.parent; } return true; };
function pickAt(px, py) {
  if (!active || !active.pickables) return false;
  ray.setFromCamera(new THREE.Vector2(px / innerWidth * 2 - 1, -(py / innerHeight) * 2 + 1), camera);
  const hits = ray.intersectObjects(active.pickables(), true).filter(h => visibleChain(h.object));
  if (!hits.length) return false;
  active.onPick(hits[0].object, hits[0]); return true;
}

/* ================= MOUSE / TOQUE ================= */
let mdrag = null, downAt = 0, downPos = null;
canvas.addEventListener('pointerdown', e => { downAt = performance.now(); downPos = [e.clientX, e.clientY]; if (active?.controls === 'drag') mdrag = { x: e.clientX, y: e.clientY }; unlockAudio(); });
addEventListener('pointerup', e => {
  if (downPos && e.target === canvas) {
    const moved = Math.hypot(e.clientX - downPos[0], e.clientY - downPos[1]);
    if (moved < 6 && performance.now() - downAt < 300) { if (!pickAt(e.clientX, e.clientY) && state.scene === 'core') burst(0.6); }
  }
  mdrag = null; downPos = null;
});
addEventListener('pointermove', e => {
  if (!mdrag || !active) return;
  const dx = (e.clientX - mdrag.x) / innerWidth * 5, dy = (e.clientY - mdrag.y) / innerHeight * 5;
  active.root.rotation.y += dx; active.root.rotation.x += dy; state.rotVel.set(dx * 30, dy * 30);
  mdrag = { x: e.clientX, y: e.clientY };
});
canvas.addEventListener('wheel', e => { if (active?.controls === 'drag') { e.preventDefault(); state.targetScale = clamp(state.targetScale * (e.deltaY < 0 ? 1.08 : 0.92), 0.35, 3.2); } }, { passive: false });
let touch0 = null;
canvas.addEventListener('touchmove', e => { if (active?.controls === 'drag' && e.touches.length === 2) { const d = Math.hypot(e.touches[0].clientX - e.touches[1].clientX, e.touches[0].clientY - e.touches[1].clientY); if (!touch0) touch0 = { d, s: state.targetScale }; state.targetScale = clamp(touch0.s * d / touch0.d, 0.35, 3.2); } }, { passive: true });
canvas.addEventListener('touchend', () => { touch0 = null; });

/* ================= TECLADO ================= */
addEventListener('keydown', e => {
  if (e.target.closest && e.target.closest('input, textarea, select, [contenteditable]')) return;
  const k = e.key.toLowerCase();
  if (k === ' ') { e.preventDefault(); burst(0.8); }
  else if (k === 'c') cycleTheme();
  else if (k === 'r') emit('resetview');
  else if (k === 'm') toggleMenu();
  else if (k === 'a') openAI();
  else if (k === 'v') toggleVoice();
  else if (k === 'f') toggleFullscreen();
  else if (k === 'h') setMode(state.mode === 'minimal' || state.mode === 'cinematic' ? 'desktop' : 'minimal');
  else if (k === 'escape') { toggleMenu(false); toggleNotifs(false); if (state.mode === 'cinematic') setMode('desktop'); }
  else if (k >= '1' && k <= '5' && state.scene === 'core') setModule(+k - 1);
});

/* ================= MÃOS (MediaPipe) ================= */
const MP_VERSION = '0.10.14';
const MP_URL = `https://cdn.jsdelivr.net/npm/@mediapipe/tasks-vision@${MP_VERSION}/vision_bundle.mjs`;
const MP_WASM = `https://cdn.jsdelivr.net/npm/@mediapipe/tasks-vision@${MP_VERSION}/wasm`;
const MP_MODEL = 'https://storage.googleapis.com/mediapipe-models/hand_landmarker/hand_landmarker/float16/1/hand_landmarker.task';
let landmarker = null, video = null, lastVideoTime = -1, lastDetect = 0;

export async function startCamera(fromIntro = false) {
  const msg = fromIntro ? $('introMsg') : null, set = t => { if (msg) { msg.className = 'msg'; msg.textContent = t; } };
  try {
    if (!navigator.mediaDevices?.getUserMedia) throw new Error('Este navegador não permite acesso à câmera (use HTTPS e um navegador atualizado).');
    if (!landmarker) {
      set('Carregando a IA de rastreamento das mãos...');
      const { FilesetResolver, HandLandmarker } = await import(MP_URL);
      const fileset = await FilesetResolver.forVisionTasks(MP_WASM);
      const opts = delegate => ({ baseOptions: { modelAssetPath: MP_MODEL, delegate }, runningMode: 'VIDEO', numHands: 2, minHandDetectionConfidence: 0.6, minHandPresenceConfidence: 0.5, minTrackingConfidence: 0.5 });
      try { landmarker = await HandLandmarker.createFromOptions(fileset, opts('GPU')); } catch (e) { landmarker = await HandLandmarker.createFromOptions(fileset, opts('CPU')); }
    }
    set('Pedindo permissão da câmera...');
    video = document.createElement('video'); video.setAttribute('playsinline', ''); video.muted = true; video.autoplay = true;
    video.srcObject = await navigator.mediaDevices.getUserMedia({ video: { facingMode: 'user', width: { ideal: 640 }, height: { ideal: 480 } }, audio: false });
    await video.play();
    state.camOn = true; document.body.classList.add('cam-on'); $('sSys').textContent = 'ONLINE · GESTOS';
    notify('Câmera ativa', 'Rastreamento das duas mãos ligado. Processado só no seu aparelho.', 'ok'); chime();
    return true;
  } catch (err) {
    console.error(err);
    const t = err && err.name === 'NotAllowedError' ? 'Permissão da câmera negada. Libere nas configurações do navegador ou continue com mouse/toque.' : (err.message || 'Falha ao iniciar a câmera.');
    if (msg) { msg.className = 'msg err'; msg.textContent = t; } else notify('Câmera', t, 'err');
    return false;
  }
}
export function stopCamera() {
  if (video?.srcObject) video.srcObject.getTracks().forEach(t => t.stop());
  state.camOn = false; state.hands = 0; state.hand = null; document.body.classList.remove('cam-on');
  $('sSys').textContent = 'ONLINE · MOUSE';
  ['ret0', 'ret1'].forEach(id => $(id).classList.remove('on'));
}
document.addEventListener('visibilitychange', () => { if (document.hidden && video) video.pause(); else if (video && state.camOn) video.play().catch(() => {}); });

const pinchState = [false, false];
const handUI = [{}, {}];
let zoomStart = null, zoomBase = 1, angStart = 0, rotZBase = 0, lastGrab = null, lastActionAt = 0, wasCharging = false;
let holdCount = 0, holdTime = 0, holdLock = 0, holdHand = null, twoOpenT = 0;
const HOLD_SECS = 0.85;
const UI_SEL = '.win, #topbar, #sidemenu, #taskbar, #dock, #intro, #notifPanel, #boot, .btns';
const CLICK_SEL = 'button, a, label, input[type=checkbox], input[type=radio], .chip, .sm-item, [data-go]';

function analyzeHand(lm, idx) {
  const P = i => ({ x: 1 - lm[i].x, y: lm[i].y });
  const d = (a, b) => Math.hypot(a.x - b.x, a.y - b.y);
  const wrist = P(0), size = d(wrist, P(9)) || 1e-4;
  const ext = (tip, pip) => d(P(tip), wrist) > d(P(pip), wrist) * 1.12;
  const index = ext(8, 6), middle = ext(12, 10), ring = ext(16, 14), pinky = ext(20, 18);
  const pinchD = d(P(4), P(8)) / size;
  pinchState[idx] = pinchState[idx] ? pinchD < settings.pinchOut : pinchD < settings.pinchIn;
  const pinch = pinchState[idx];
  const thumb = d(P(4), P(5)) / size > 0.62;
  const thumbsUp = thumb && !index && !middle && !ring && !pinky && !pinch && P(4).y < P(3).y && P(4).y < P(5).y;
  const fist = !index && !middle && !ring && !pinky && !pinch && !thumbsUp;
  let fingers = 0;
  if (!pinch) { if (index && !middle && !ring && !pinky) fingers = 1; else if (index && middle && !ring && !pinky) fingers = 2; else if (index && middle && ring && !pinky) fingers = 3; else if (index && middle && ring && pinky) fingers = thumb ? 5 : 4; }
  const t4 = P(4), t8 = P(8), palm = P(9);
  const m = settings.zone, inZone = palm.x > m && palm.x < 1 - m && palm.y > m && palm.y < 1 - m;
  return { pinch, pinchD, fist, thumbsUp, fingers, pinchPt: { x: (t4.x + t8.x) / 2, y: (t4.y + t8.y) / 2 }, palm, tip: t8, inZone };
}

let hoverEl = [null, null];
function handPointer(i, h) {
  const p = h.pinch ? h.pinchPt : h.tip, px = p.x * innerWidth, py = p.y * innerHeight;
  const r = $('ret' + i); r.style.transform = `translate(${px}px, ${py}px)`; r.classList.add('on'); r.classList.toggle('pinch', h.pinch); r.classList.toggle('out', !h.inZone);
  const el = document.elementFromPoint(px, py);
  const ui = el && el.closest(UI_SEL) && !el.closest('#scene');
  const clickable = ui ? el.closest(CLICK_SEL) : null;
  if (hoverEl[i] !== clickable) { hoverEl[i]?.classList.remove('hand-hover'); clickable?.classList.add('hand-hover'); hoverEl[i] = clickable; }
  const st = handUI[i];
  if (h.pinch && !st.pinching) {
    st.pinching = true; st.t0 = performance.now(); st.p0 = [px, py];
    if (ui) {
      const w = windowFromElement(el);
      if (w && el.closest('.win-resize')) { drag.start(w, px, py, 'resize'); st.mode = 'drag'; }
      else if (w && el.closest('.win-title') && !el.closest('button')) { drag.start(w, px, py, 'move'); st.mode = 'drag'; }
      else if (el.matches('input[type=range]')) { st.mode = 'range'; st.el = el; }
      else { st.mode = 'ui'; if (clickable) { clickable.classList.add('hand-press'); setTimeout(() => clickable.classList.remove('hand-press'), 200); clickable.click(); beep(1300, 0.03, 'square', 0.03); } else if (el.matches('input, textarea')) el.focus(); }
    } else st.mode = 'canvas';
  } else if (h.pinch && st.pinching) {
    if (st.mode === 'drag') drag.move(px, py);
    else if (st.mode === 'range') { const rr = st.el.getBoundingClientRect(), k = clamp((px - rr.left) / rr.width, 0, 1), mn = +st.el.min || 0, mx = +st.el.max || 100; st.el.value = mn + (mx - mn) * k; st.el.dispatchEvent(new Event('input', { bubbles: true })); }
  } else if (!h.pinch && st.pinching) {
    if (st.mode === 'drag') drag.end();
    if (st.mode === 'canvas' && performance.now() - st.t0 < 350 && Math.hypot(px - st.p0[0], py - st.p0[1]) < 30) { if (!pickAt(px, py) && state.scene === 'core') burst(0.4); }
    st.pinching = false; st.mode = null; st.el = null;
  }
  return st.mode;
}

function processHands(result, dt) {
  const lms = result?.landmarks || [];
  const hands = lms.slice(0, 2).map((lm, i) => analyzeHand(lm, i));
  state.hands = hands.length;
  state.conf = (result?.handedness || []).slice(0, 2).reduce((a, h) => a + (h[0]?.score || 0), 0) / Math.max(1, hands.length);
  for (let i = hands.length; i < 2; i++) { pinchState[i] = false; $('ret' + i).classList.remove('on'); if (handUI[i].pinching) { if (handUI[i].mode === 'drag') drag.end(); handUI[i] = {}; } hoverEl[i]?.classList.remove('hand-hover'); hoverEl[i] = null; }
  if (hands[0]) { window.dispatchEvent(new CustomEvent('vision:pinchraw', { detail: hands[0].pinchD })); if (calib.active && calib.phase) calib.samples[calib.phase].push(hands[0].pinchD); }
  const modes = hands.map((h, i) => handPointer(i, h));
  const canvasHands = hands.filter((h, i) => h.inZone && (modes[i] === 'canvas' || (!h.pinch && !modes[i])));
  state.hand = hands[0] ? { x: hands[0].palm.x, y: hands[0].palm.y, active: hands[0].inZone, pinch: hands[0].pinch } : null;

  let g = hands.length ? (hands.some(h => !h.inZone) && !canvasHands.length ? 'FORA DA ZONA' : 'MÃO DETECTADA') : 'STANDBY';
  let holdActive = false;
  const sens = settings.sens;
  if (modes.some(m => m === 'drag')) g = 'MOVENDO JANELA';
  else if (modes.some(m => m === 'ui' || m === 'range')) g = 'INTERFACE';

  const pinchers = canvasHands.filter(h => h.pinch);
  if (pinchers.length === 2) {
    g = 'ZOOM';
    const [a, b] = pinchers, dd = Math.hypot(a.pinchPt.x - b.pinchPt.x, a.pinchPt.y - b.pinchPt.y), ang = Math.atan2(b.pinchPt.y - a.pinchPt.y, b.pinchPt.x - a.pinchPt.x);
    if (zoomStart === null) { zoomStart = Math.max(dd, 0.02); zoomBase = state.targetScale; angStart = ang; rotZBase = active.root.rotation.z; beep(900, 0.05); }
    state.targetScale = clamp(zoomBase * dd / zoomStart, 0.3, 3.5);
    let da = ang - angStart; if (da > Math.PI) da -= Math.PI * 2; if (da < -Math.PI) da += Math.PI * 2;
    active.root.rotation.z = rotZBase - da * sens;
    lastGrab = null;
  } else {
    zoomStart = null;
    const h = pinchers[0] || canvasHands[0];
    if (h) {
      if (h.pinch) {
        g = 'GRAB';
        if (lastGrab) { const dx = (h.pinchPt.x - lastGrab.x) * 7 * sens, dy = (h.pinchPt.y - lastGrab.y) * 7 * sens; active.root.rotation.y += dx; active.root.rotation.x += dy; state.rotVel.x = lerp(state.rotVel.x, dx / Math.max(dt, 1e-3), 0.5); state.rotVel.y = lerp(state.rotVel.y, dy / Math.max(dt, 1e-3), 0.5); }
        else beep(1200, 0.04, 'square', 0.03);
        lastGrab = { ...h.pinchPt };
      } else {
        lastGrab = null;
        const now = performance.now();
        if (h.thumbsUp) { g = 'THEME'; if (now - lastActionAt > 1300) { lastActionAt = now; runGestureAction(settings.gThumbs); } }
        else if (h.fist) { g = 'CHARGE'; if (settings.gFist !== 'charge' && now - lastActionAt > 1300) { lastActionAt = now; runGestureAction(settings.gFist); } }
        else if (h.fingers) {
          const both5 = canvasHands.length === 2 && canvasHands.every(x => x.fingers === 5);
          if (both5) { twoOpenT += dt; g = 'MENU'; if (twoOpenT > 1 && now - lastActionAt > 1500) { lastActionAt = now; twoOpenT = 0; runGestureAction(settings.gTwoOpen); } }
          else twoOpenT = 0;
          if (state.scene === 'core' && !both5) {
            holdActive = true; holdHand = h;
            if (h.fingers !== holdCount) { holdCount = h.fingers; holdTime = 0; } else holdTime += dt;
            if (holdLock !== h.fingers && (h.fingers - 1) !== state.module) { g = 'MODULE'; if (holdTime >= HOLD_SECS) { setModule(h.fingers - 1); holdLock = h.fingers; } }
            else { g = 'SCAN'; const p = h.fingers === 1 ? h.tip : h.palm; state.targetTilt.set((p.y - 0.5) * 0.9, (p.x - 0.5) * 1.2); }
          } else if (!both5) { g = 'SCAN'; const p = h.fingers === 1 ? h.tip : h.palm; state.targetTilt.set((p.y - 0.5) * 0.5, (p.x - 0.5) * 0.7); }
        }
      }
    } else lastGrab = null;
  }
  if (g !== 'SCAN') state.targetTilt.multiplyScalar(0.96);
  if (!holdActive) { holdCount = 0; holdTime = 0; holdLock = 0; }
  if (canvasHands.length < 2) twoOpenT = 0;
  // energia (punho → soltar = explosão)
  if (g === 'CHARGE' && settings.gFist === 'charge') { state.charge = Math.min(1, state.charge + dt * 0.7); wasCharging = true; }
  else { if (wasCharging && state.charge > 0.12) burst(state.charge); if (wasCharging) state.charge = 0; wasCharging = false; }
  // anel de seleção de módulo
  const hr = $('hold'), hl = $('holdLbl');
  if (g === 'MODULE' && holdHand) {
    const x = holdHand.palm.x * innerWidth, y = holdHand.palm.y * innerHeight;
    hr.style.left = hl.style.left = x + 'px'; hr.style.top = hl.style.top = y + 'px';
    hr.style.setProperty('--p', Math.min(1, holdTime / HOLD_SECS).toFixed(3));
    hl.innerHTML = `<b>${holdCount}</b>${MODULES[holdCount - 1].name}`;
    hr.classList.add('on'); hl.classList.add('on');
  } else { hr.classList.remove('on'); hl.classList.remove('on'); }
  setGesture(g);
}
const GESTURE_LABEL = { MODULE: 'SELECIONANDO MÓDULO', GRAB: 'GIRANDO', ZOOM: 'ZOOM + ROTAÇÃO', SCAN: 'ESCANEANDO', CHARGE: 'CARREGANDO ENERGIA', THEME: 'GESTO 👍', MENU: 'DUAS MÃOS ABERTAS', STANDBY: 'STANDBY', 'MÃO DETECTADA': 'MÃO DETECTADA', 'MOVENDO JANELA': 'MOVENDO JANELA', INTERFACE: 'CONTROLANDO A INTERFACE', 'FORA DA ZONA': 'FORA DA ZONA DE INTERAÇÃO', MOUSE: 'MODO MOUSE' };
function setGesture(g) {
  if (g === state.gesture) return;
  state.gesture = g; $('gestureBig').textContent = GESTURE_LABEL[g] || g;
  document.querySelectorAll('#guide .g').forEach(el => el.classList.toggle('on', el.dataset.g === g || (el.dataset.g === 'UI' && (g === 'INTERFACE' || g === 'MOVENDO JANELA'))));
}
const pctx = $('preview').getContext('2d');
const CONN = [[0, 1], [1, 2], [2, 3], [3, 4], [0, 5], [5, 6], [6, 7], [7, 8], [5, 9], [9, 10], [10, 11], [11, 12], [9, 13], [13, 14], [14, 15], [15, 16], [13, 17], [17, 18], [18, 19], [19, 20], [0, 17]];
function drawPreview(result) {
  const W = 320, H = 240;
  pctx.save(); pctx.translate(W, 0); pctx.scale(-1, 1); pctx.drawImage(video, 0, 0, W, H); pctx.restore();
  pctx.fillStyle = 'rgba(0,10,20,.35)'; pctx.fillRect(0, 0, W, H);
  const m = settings.zone; pctx.strokeStyle = 'rgba(255,255,255,.35)'; pctx.setLineDash([6, 6]); pctx.strokeRect(m * W, m * H, (1 - 2 * m) * W, (1 - 2 * m) * H); pctx.setLineDash([]);
  (result?.landmarks || []).forEach((lm, k) => {
    const col = k ? settings.secondary : settings.primary;
    pctx.strokeStyle = col; pctx.lineWidth = 2; pctx.shadowColor = col; pctx.shadowBlur = 8; pctx.beginPath();
    CONN.forEach(([a, b]) => { pctx.moveTo((1 - lm[a].x) * W, lm[a].y * H); pctx.lineTo((1 - lm[b].x) * W, lm[b].y * H); }); pctx.stroke();
    pctx.fillStyle = '#fff'; lm.forEach(p => { pctx.beginPath(); pctx.arc((1 - p.x) * W, p.y * H, 2.2, 0, Math.PI * 2); pctx.fill(); }); pctx.shadowBlur = 0;
  });
}

/* ================= TOPO, RELÓGIO, CLIMA ================= */
$('btnMenu').onclick = () => toggleMenu();
$('smClose').onclick = () => toggleMenu(false);
$('btnBell').onclick = () => toggleNotifs();
$('notifClear').onclick = () => clearNotifs();
$('btnMic').onclick = () => toggleVoice();
$('btnCamTop').onclick = () => state.camOn ? stopCamera() : startCamera();
$('btnWeather').onclick = () => openWeather();
$('btnAI').onclick = () => openAI();
$('modeSel').onchange = e => setMode(e.target.value);
on('voice', on_ => document.body.classList.toggle('mic-on', !!on_));
on('weather', () => { $('btnWeather').textContent = weatherChip(); });
document.querySelectorAll('#dock button').forEach(b => b.onclick = () => { switchScene('core'); setModule(+b.dataset.m); });
function clock() {
  const d = new Date();
  $('clock').innerHTML = `<b>${d.toLocaleTimeString('pt-BR', { hour: '2-digit', minute: '2-digit' })}</b><span>${d.toLocaleDateString('pt-BR', { weekday: 'short', day: '2-digit', month: 'short' })}</span>`;
}
clock(); setInterval(clock, 1000);
if (weather.loc) loadWeather().catch(() => {});
setInterval(() => { if (weather.loc) loadWeather().catch(() => {}); }, 15 * 60 * 1000);

/* ================= LOOP ================= */
const clockT = new THREE.Clock();
let fpsAcc = 0, fpsFrames = 0, lastResult = null, teleT = 0;
const shakeOff = new THREE.Vector3();
function loop() {
  requestAnimationFrame(loop);
  const dt = Math.min(clockT.getDelta(), 0.05), t = clockT.elapsedTime;
  camera.position.sub(shakeOff); shakeOff.set(0, 0, 0);

  if (state.camOn && landmarker && video && video.readyState >= 2 && video.currentTime !== lastVideoTime && performance.now() - lastDetect > (LOW ? 60 : 33)) {
    lastVideoTime = video.currentTime; lastDetect = performance.now();
    try { lastResult = landmarker.detectForVideo(video, performance.now()); } catch (e) { lastResult = null; }
    if (active) processHands(lastResult, Math.max(dt, 0.033));
    drawPreview(lastResult);
  }
  if (!active) { composer.render(); return; }

  const root = active.root, grabbing = state.gesture === 'GRAB';
  if (!grabbing && !mdrag) {
    const auto = active.autoSpin ? active.autoSpin() : 0;
    root.rotation.y += (state.rotVel.x + auto) * dt; root.rotation.x += state.rotVel.y * dt;
    state.rotVel.multiplyScalar(Math.exp(-2.5 * dt));
    if (active.id === 'core' && !auto) { root.rotation.y *= Math.exp(-0.6 * dt); root.rotation.x *= Math.exp(-0.6 * dt); }
  }
  root.rotation.x = clamp(root.rotation.x, -1.4, 1.4);
  state.tilt.lerp(state.targetTilt, 1 - Math.exp(-5 * dt));
  tiltGroup.rotation.x = state.tilt.x; tiltGroup.rotation.y = state.tilt.y;
  state.scale = lerp(state.scale, state.targetScale, 1 - Math.exp(-8 * dt));
  const pulse = active.id === 'core' ? 1 + Math.sin(t * 2.2) * 0.012 + state.charge * 0.08 * Math.sin(t * 40) : 1;
  const bootScale = 0.2 + 0.8 * bootK;
  root.scale.setScalar(state.scale * pulse * (active.id === 'core' ? bootScale : 1));
  state.spinBoost *= Math.exp(-1.8 * dt);
  const boost = (1 + state.spinBoost + state.charge * 4) * settings.speed;
  try { active.update(dt, t, boost); } catch (e) { console.error(e); }

  if (dust.visible) {
    dust.rotation.y += 0.02 * dt; dust.rotation.x += 0.006 * dt;
    for (let i = 0; i < PCOUNT * 3; i++) { pPos[i] += pVel[i]; pVel[i] *= 0.92; pPos[i] += (pHome[i] - pPos[i]) * 0.015; }
    pGeo.attributes.position.needsUpdate = true;
  }
  starsFar.rotation.y += dt * 0.002;
  for (let i = shockwaves.length - 1; i >= 0; i--) {
    const s = shockwaves[i], u = s.userData; u.life += dt; const k = u.life / u.max;
    s.scale.setScalar(1 + k * (5 + u.power * 5)); s.material.opacity = Math.max(0, 0.9 * (1 - k)); s.lookAt(camera.position);
    if (k >= 1) { scene.remove(s); s.geometry.dispose(); shockwaves.splice(i, 1); }
  }
  // câmera
  if (camTween) {
    camTween.t = Math.min(1, camTween.t + dt / 1.1); const e = camTween.t < 0.5 ? 2 * camTween.t * camTween.t : 1 - Math.pow(-2 * camTween.t + 2, 2) / 2;
    camera.position.lerpVectors(camTween.p0, camTween.p1, e); controls.target.lerpVectors(camTween.t0, camTween.t1, e);
    if (camTween.t >= 1) camTween = null;
  } else if (follow) { const d = follow.clone().sub(controls.target); camera.position.add(d); controls.target.copy(follow); follow = null; }
  if (controls.enabled) controls.update(); else camera.lookAt(controls.target);
  state.shake *= Math.exp(-4 * dt);
  if (state.shake > 0.001) { shakeOff.set((Math.random() - 0.5) * state.shake, (Math.random() - 0.5) * state.shake, 0); camera.position.add(shakeOff); }
  state.camPos = camera.position;

  bloom.strength = (bloomBase * 0.55 + state.charge * 1.0 + Math.min(state.spinBoost * 0.08, 0.5) + (state.mode === 'cinematic' ? 0.25 : 0)) * settings.fx * bootK;
  composer.render();
  labelRenderer.render(scene, camera);

  fpsAcc += dt; fpsFrames++;
  if (fpsAcc >= 0.5) { state.fps = Math.round(fpsFrames / fpsAcc); fpsAcc = 0; fpsFrames = 0; }
  if ((teleT += dt) > 0.25) {
    teleT = 0;
    $('sFps').textContent = state.fps; $('sScene').textContent = active.title; $('sMode').textContent = MODE_NAMES[state.mode].split(' ')[0].toUpperCase();
    $('sHands').textContent = state.hands; $('sConf').textContent = state.hands ? Math.round(state.conf * 100) + '%' : '—';
    $('sScale').textContent = state.scale.toFixed(2) + 'x'; $('sCharge').textContent = Math.round(state.charge * 100) + '%'; $('chargeBar').style.width = state.charge * 100 + '%';
    $('sWin').textContent = listWindows().length;
  }
}
addEventListener('resize', () => {
  camera.aspect = innerWidth / innerHeight; camera.updateProjectionMatrix();
  renderer.setSize(innerWidth, innerHeight); composer.setSize(innerWidth, innerHeight); labelRenderer.setSize(innerWidth, innerHeight);
});

/* ================= INICIALIZAÇÃO CINEMATOGRÁFICA ================= */
function bootLines() {
  const c = $('bootLines'), g = c.getContext('2d'); c.width = innerWidth; c.height = innerHeight;
  const lines = Array.from({ length: 40 }, () => { const side = Math.floor(Math.random() * 4), x = side % 2 ? Math.random() * innerWidth : (side ? innerWidth : 0), y = side % 2 ? (side === 1 ? 0 : innerHeight) : Math.random() * innerHeight; return { x, y, k: 0, sp: rand(0.4, 1.2) }; });
  let raf = 0, t0 = performance.now();
  const draw = now => {
    raf = requestAnimationFrame(draw); const t = (now - t0) / 1000;
    g.fillStyle = 'rgba(0,0,0,0.12)'; g.fillRect(0, 0, c.width, c.height);
    g.strokeStyle = settings.primary; g.lineWidth = 1.2; g.shadowColor = settings.primary; g.shadowBlur = 8;
    lines.forEach(l => { l.k = Math.min(1, l.k + 0.012 * l.sp); const cx = innerWidth / 2, cy = innerHeight / 2; g.globalAlpha = 0.7; g.beginPath(); g.moveTo(l.x, l.y); g.lineTo(lerp(l.x, cx, l.k), lerp(l.y, cy, l.k)); g.stroke(); });
    g.globalAlpha = 1; g.shadowBlur = 0;
    if (t > 3.5) { g.strokeStyle = settings.primary; g.beginPath(); g.arc(innerWidth / 2, innerHeight / 2, (t - 3.5) * 600, 0, 7); g.stroke(); }
  };
  raf = requestAnimationFrame(draw);
  return () => cancelAnimationFrame(raf);
}
async function runBoot() {
  unlockAudio();
  const boot = $('boot'), log = $('bootLog'), bar = $('bootBar');
  boot.classList.add('run');
  const stopLines = bootLines();
  sweep(60, 220, 2.5, 'sine', 0.06);
  const line = (txt, ok = true) => { const d = document.createElement('div'); d.innerHTML = `<span>${esc(txt)}</span><b class="${ok === true ? 'ok' : ok === false ? 'no' : 'mid'}">${ok === true ? 'OK' : ok === false ? 'INDISPONÍVEL' : ok}</b>`; log.appendChild(d); beep(900 + log.children.length * 60, 0.03, 'square', 0.02); };
  const wait = ms => new Promise(r => setTimeout(r, ms));
  const gl2 = !!renderer.capabilities.isWebGL2;
  const steps = [
    async () => line('Renderizador WebGL' + (gl2 ? '2' : ''), true),
    async () => line(`Cenas 3D registradas: ${Object.keys(SCENES).length}`, true),
    async () => line('Núcleo de energia', true),
    async () => line('Síntese de áudio (Web Audio)', !!(window.AudioContext || window.webkitAudioContext)),
    async () => line('Reconhecimento de voz pt-BR', voice.supported),
    async () => { let cams = 0; try { cams = (await navigator.mediaDevices.enumerateDevices()).filter(d => d.kind === 'videoinput').length; } catch (e) {} line('Câmera para gestos', cams ? `${cams} encontrada(s)` : 'não detectada'); },
    async () => { let ok = true; try { localStorage.setItem('vision4:t', '1'); localStorage.removeItem('vision4:t'); } catch (e) { ok = false; } line('Armazenamento local', ok); },
    async () => { const b = await Promise.race([checkBackend(), wait(2500).then(() => false)]); line('Backend de IA', b ? 'CONECTADO' : 'MODO DEMONSTRAÇÃO'); },
  ];
  for (let i = 0; i < steps.length; i++) { await steps[i](); bar.style.width = ((i + 1) / steps.length * 100) + '%'; await wait(230); }
  boot.classList.add('core');
  const t0 = performance.now();
  await new Promise(r => { const k = () => { bootK = Math.min(1, (performance.now() - t0) / 1400); if (bootK < 1) requestAnimationFrame(k); else r(); }; k(); });
  chime(); document.body.classList.add('booted');
  await wait(500);
  boot.classList.add('done'); stopLines();
  setTimeout(() => boot.remove(), 900);
  const savedMode = store.get('mode', 'desktop'); if (savedMode !== 'desktop' && savedMode !== 'command') setMode(savedMode);
  $('intro').classList.remove('hide');
}
$('bootStart').onclick = runBoot;
$('bootSkip').onclick = () => { bootK = 1; document.body.classList.add('booted'); $('boot').remove(); $('intro').classList.remove('hide'); unlockAudio(); checkBackend(); };
$('btnStart').onclick = async () => { $('btnStart').disabled = true; const ok = await startCamera(true); $('btnStart').disabled = false; if (ok) $('intro').classList.add('hide'); };
$('btnMouse').onclick = () => { $('intro').classList.add('hide'); setGesture('MOUSE'); notify('VISION OS pronto', 'Abra o menu (☰ ou tecla M) para explorar os módulos.', 'ok'); };

switchScene('core');
loop();
console.log('%cVISION 4.0 — GOD MODE · CREATED BY MR. ROBOT', `color:${settings.primary};font-weight:bold;font-size:14px`);
