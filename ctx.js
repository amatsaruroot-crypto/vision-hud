/* VISION 4.0 — GOD MODE · núcleo compartilhado (renderer, cores, materiais, áudio, eventos)
   CREATED BY MR. ROBOT */
import * as THREE from 'three';
export { THREE };

export const $ = id => document.getElementById(id);
export const clamp = (v, a, b) => Math.min(b, Math.max(a, v));
export const lerp = (a, b, t) => a + (b - a) * t;
export const rand = (a = 0, b = 1) => a + Math.random() * (b - a);
export const esc = s => String(s).replace(/[&<>"']/g, c => ({ '&':'&amp;', '<':'&lt;', '>':'&gt;', '"':'&quot;', "'":'&#39;' }[c]));

/* ---------- barramento de eventos ---------- */
const bus = new EventTarget();
export const emit = (name, detail) => bus.dispatchEvent(new CustomEvent(name, { detail }));
export const on = (name, fn) => bus.addEventListener(name, e => fn(e.detail));

/* ---------- armazenamento local ---------- */
export const store = {
  get(k, def) { try { const v = localStorage.getItem('vision4:' + k); return v == null ? def : JSON.parse(v); } catch (e) { return def; } },
  set(k, v) { try { localStorage.setItem('vision4:' + k, JSON.stringify(v)); } catch (e) {} },
  del(k) { try { localStorage.removeItem('vision4:' + k); } catch (e) {} },
};

/* ---------- configurações ---------- */
export const DEFAULT_SETTINGS = {
  primary: '#22d3ff', secondary: '#ff3bd4',
  fx: 1, speed: 1, sens: 1, volume: 0.5, sound: true,
  quality: 'auto', autoOrbit: true,
  speech: true, memory: true, wake: true, aliases: '',
  pinchIn: 0.32, pinchOut: 0.45, zone: 0.04,
  gThumbs: 'theme', gFist: 'charge', gTwoOpen: 'menu',
};
export const settings = Object.assign({}, DEFAULT_SETTINGS, store.get('settings', {}));
export const saveSettings = () => store.set('settings', settings);
export const PRESETS = ['#22d3ff', '#b36bff', '#ff3b5c', '#39ff88', '#ffc23d'];

export const LOW = settings.quality === 'low' ||
  (settings.quality === 'auto' && (innerWidth < 760 || (navigator.hardwareConcurrency || 8) <= 4));

/* ---------- renderer / cena / câmera ---------- */
export const canvas = $('scene');
export const renderer = new THREE.WebGLRenderer({ canvas, antialias: !LOW, powerPreference: 'high-performance' });
renderer.setPixelRatio(Math.min(devicePixelRatio, LOW ? 1.25 : 2));
renderer.setSize(innerWidth, innerHeight);
renderer.setClearColor(0x02060d, 1);

export const scene = new THREE.Scene();
export const camera = new THREE.PerspectiveCamera(50, innerWidth / innerHeight, 0.05, 3000);
camera.position.set(0, 0, 7.5);

const hemi = new THREE.HemisphereLight(0xa8e4ff, 0x0b1020, 0.9);
const sun = new THREE.DirectionalLight(0xffffff, 1.6);
sun.position.set(6, 10, 8);
scene.add(hemi, sun);
export const lights = { hemi, sun };

/* ---------- estado global ---------- */
export const state = {
  scene: 'core', module: 0,
  scale: 1, targetScale: 1,
  rotVel: new THREE.Vector2(), tilt: new THREE.Vector2(), targetTilt: new THREE.Vector2(),
  charge: 0, spinBoost: 0, shake: 0,
  gesture: 'STANDBY', hands: 0, conf: 0,
  camOn: false, mode: 'desktop', fps: 60,
};

/* ---------- cores do tema ---------- */
export const C1 = new THREE.Color(settings.primary);
export const C2 = new THREE.Color(settings.secondary);
const themed = [], themed2 = [];
export function track(m, sec = false) { (sec ? themed2 : themed).push(m); m.color.copy(sec ? C2 : C1); return m; }

function hexToRgb(h) { const n = parseInt(h.replace('#', ''), 16); return [(n >> 16) & 255, (n >> 8) & 255, n & 255]; }
export function applyCss() {
  const r = document.documentElement.style, a = hexToRgb(settings.primary), b = hexToRgb(settings.secondary);
  r.setProperty('--c', settings.primary);
  r.setProperty('--c-dim', `rgba(${a},.25)`);
  r.setProperty('--c-glow', `rgba(${a},.55)`);
  r.setProperty('--c-rgb', a.join(','));
  r.setProperty('--c2', settings.secondary);
  r.setProperty('--c2-glow', `rgba(${b},.5)`);
}
export function setPrimary(hex) { settings.primary = hex; C1.set(hex); themed.forEach(m => m.color.copy(C1)); applyCss(); saveSettings(); emit('theme'); }
export function setSecondary(hex) { settings.secondary = hex; C2.set(hex); themed2.forEach(m => m.color.copy(C2)); applyCss(); saveSettings(); emit('theme'); }
export function cycleTheme() { const i = PRESETS.indexOf(settings.primary); setPrimary(PRESETS[(i + 1) % PRESETS.length]); }
applyCss();

/* ---------- texturas ---------- */
function radialTexture(mid = 'rgba(255,255,255,.35)') {
  const c = document.createElement('canvas'); c.width = c.height = 128;
  const g = c.getContext('2d'), grd = g.createRadialGradient(64, 64, 0, 64, 64, 64);
  grd.addColorStop(0, 'rgba(255,255,255,1)'); grd.addColorStop(0.25, mid); grd.addColorStop(1, 'rgba(255,255,255,0)');
  g.fillStyle = grd; g.fillRect(0, 0, 128, 128);
  const t = new THREE.CanvasTexture(c); t.colorSpace = THREE.SRGBColorSpace; return t;
}
export const glowTex = radialTexture();
export const dotTex = radialTexture('rgba(255,255,255,.6)');

export function textTexture(text, { size = 48, color = '#ffffff', font = 'Orbitron', w = 512, h = 96, bg = null } = {}) {
  const c = document.createElement('canvas'); c.width = w; c.height = h;
  const g = c.getContext('2d');
  if (bg) { g.fillStyle = bg; g.fillRect(0, 0, w, h); }
  g.font = `700 ${size}px ${font}, sans-serif`; g.fillStyle = color; g.textAlign = 'center'; g.textBaseline = 'middle';
  g.fillText(text, w / 2, h / 2);
  const t = new THREE.CanvasTexture(c); t.colorSpace = THREE.SRGBColorSpace; return t;
}

/* ---------- materiais ---------- */
const ADD = THREE.AdditiveBlending;
export const M = {
  line: (o = 0.9, sec) => track(new THREE.LineBasicMaterial({ transparent: true, opacity: o, blending: ADD, depthWrite: false }), sec),
  dash: (o = 0.8, d = 0.12, g = 0.08, sec) => track(new THREE.LineDashedMaterial({ transparent: true, opacity: o, dashSize: d, gapSize: g, blending: ADD, depthWrite: false }), sec),
  pts: (size = 0.04, o = 0.9, sec) => track(new THREE.PointsMaterial({ map: dotTex, size, sizeAttenuation: true, transparent: true, opacity: o, blending: ADD, depthWrite: false }), sec),
  basic: (o = 0.9, sec) => track(new THREE.MeshBasicMaterial({ transparent: true, opacity: o, blending: ADD, depthWrite: false, side: THREE.DoubleSide }), sec),
  glow: (o = 0.6, sec) => track(new THREE.SpriteMaterial({ map: glowTex, transparent: true, opacity: o, blending: ADD, depthWrite: false }), sec),
};

export function circlePoints(r, seg = 128, arc = Math.PI * 2, start = 0) {
  const pts = [];
  for (let i = 0; i <= seg; i++) { const a = start + arc * i / seg; pts.push(new THREE.Vector3(Math.cos(a) * r, Math.sin(a) * r, 0)); }
  return pts;
}
export function ring(r, material, seg = 160, arc = Math.PI * 2, start = 0) {
  const l = new THREE.Line(new THREE.BufferGeometry().setFromPoints(circlePoints(r, seg, arc, start)), material);
  if (material.isLineDashedMaterial) l.computeLineDistances();
  return l;
}
export function ticks(r, count, len, material, every = 0, longLen = 0) {
  const pts = [];
  for (let i = 0; i < count; i++) {
    const a = i / count * Math.PI * 2, L = (every && i % every === 0) ? longLen : len;
    pts.push(new THREE.Vector3(Math.cos(a) * r, Math.sin(a) * r, 0), new THREE.Vector3(Math.cos(a) * (r + L), Math.sin(a) * (r + L), 0));
  }
  return new THREE.LineSegments(new THREE.BufferGeometry().setFromPoints(pts), material);
}
export function glowSprite(scale = 1, o = 0.6, sec) { const s = new THREE.Sprite(M.glow(o, sec)); s.scale.set(scale, scale, 1); return s; }

/** Malha holográfica: preenchimento translúcido + arestas brilhantes */
export function holo(geom, { fill = 0.1, edge = 0.85, sec = false, angle = 25 } = {}) {
  const g = new THREE.Group();
  g.add(new THREE.Mesh(geom, M.basic(fill, sec)));
  g.add(new THREE.LineSegments(new THREE.EdgesGeometry(geom, angle), M.line(edge, sec)));
  return g;
}

/* ---------- registro de cenas ---------- */
export const SCENES = {};
export function registerScene(def) { SCENES[def.id] = def; }

/* ---------- áudio sintetizado (sem arquivos) ---------- */
let actx = null;
const ac = () => actx || (actx = new (window.AudioContext || window.webkitAudioContext)());
export function unlockAudio() { try { ac().resume(); } catch (e) {} }
export function beep(freq = 880, dur = 0.08, type = 'sine', vol = 0.05) {
  if (!settings.sound) return;
  try {
    const a = ac(), o = a.createOscillator(), g = a.createGain();
    o.type = type; o.frequency.value = freq;
    g.gain.setValueAtTime(vol * settings.volume * 2, a.currentTime);
    g.gain.exponentialRampToValueAtTime(0.0001, a.currentTime + dur);
    o.connect(g).connect(a.destination); o.start(); o.stop(a.currentTime + dur);
  } catch (e) {}
}
export function sweep(f0, f1, dur = 0.5, type = 'sawtooth', vol = 0.08) {
  if (!settings.sound) return;
  try {
    const a = ac(), o = a.createOscillator(), g = a.createGain();
    o.type = type;
    o.frequency.setValueAtTime(f0, a.currentTime);
    o.frequency.exponentialRampToValueAtTime(Math.max(1, f1), a.currentTime + dur);
    g.gain.setValueAtTime(vol * settings.volume * 2, a.currentTime);
    g.gain.exponentialRampToValueAtTime(0.0001, a.currentTime + dur + 0.05);
    o.connect(g).connect(a.destination); o.start(); o.stop(a.currentTime + dur + 0.05);
  } catch (e) {}
}
export const chime = () => { beep(520, 0.08); setTimeout(() => beep(780, 0.08), 90); setTimeout(() => beep(1040, 0.12), 180); };
