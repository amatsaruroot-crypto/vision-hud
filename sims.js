/* SIMULATOR CENTER · simuladores 2D com física real (voo, foguete, gravidade, robótica, construção,
   circuitos, energia, veículos, órbitas, partículas, clima, projéteis, quântico, magnetismo, colisões) */
import { settings, esc, beep, clamp } from './ctx.js';
import { openWindow } from './wm.js';
import * as PH from './physics.js';

const col = () => settings.primary;
const col2 = () => settings.secondary;
const rnd = (a, b) => a + Math.random() * (b - a);
const fmt = (n, d = 1) => Number(n).toLocaleString('pt-BR', { minimumFractionDigits: d, maximumFractionDigits: d });
function bg(g, W, H, top = '#02060d', bot = '#061624') { const gr = g.createLinearGradient(0, 0, 0, H); gr.addColorStop(0, top); gr.addColorStop(1, bot); g.fillStyle = gr; g.fillRect(0, 0, W, H); }
function grid(g, W, H, step = 40) { g.strokeStyle = 'rgba(255,255,255,0.05)'; g.lineWidth = 1; g.beginPath(); for (let x = 0; x < W; x += step) { g.moveTo(x, 0); g.lineTo(x, H); } for (let y = 0; y < H; y += step) { g.moveTo(0, y); g.lineTo(W, y); } g.stroke(); }
function arrow(g, x, y, dx, dy, c) { const a = Math.atan2(dy, dx), l = Math.hypot(dx, dy); g.strokeStyle = g.fillStyle = c; g.beginPath(); g.moveTo(x, y); g.lineTo(x + dx, y + dy); g.stroke(); g.beginPath(); g.moveTo(x + dx, y + dy); g.lineTo(x + dx - Math.cos(a - 0.4) * Math.min(6, l), y + dy - Math.sin(a - 0.4) * Math.min(6, l)); g.lineTo(x + dx - Math.cos(a + 0.4) * Math.min(6, l), y + dy - Math.sin(a + 0.4) * Math.min(6, l)); g.fill(); }

export const SIMS = {
  /* ---------------- 1. VOO ---------------- */
  voo: { name: 'Voo', icon: '✈', desc: 'Avião leve com sustentação, arrasto, empuxo e estol calculados a cada instante. Acelere na pista e puxe o nariz para decolar.',
    controls: [{ k: 'thr', l: 'Acelerador', min: 0, max: 100, v: 80, u: '%' }, { k: 'pitch', l: 'Arfagem (nariz)', min: -10, max: 22, v: 4, u: '°' }],
    buttons: [{ k: 'reset', l: '↺ Reiniciar' }],
    init: s => Object.assign(s, { x: 0, y: 0, vx: 0, vy: 0, crashed: false, trail: [], status: 'Na pista' }),
    step(s, dt, c) {
      if (s.crashed) return;
      const m = 1100, S = 16, th = c.pitch * Math.PI / 180, v = Math.hypot(s.vx, s.vy), gam = v > 0.5 ? Math.atan2(s.vy, s.vx) : 0;
      const aoa = (th - gam) * 180 / Math.PI;
      let CL = 0.25 + 0.09 * aoa; const stall = aoa > 16; if (stall) CL = Math.max(0.2, 1.7 - (aoa - 16) * 0.15); CL = clamp(CL, -0.6, 1.7);
      const rho = PH.airDensity(s.y), q = 0.5 * rho * v * v * S, L = q * CL, D = q * (0.03 + 0.045 * CL * CL), T = c.thr / 100 * 4200;
      let ax = (T * Math.cos(th) - D * Math.cos(gam) - L * Math.sin(gam)) / m;
      let ay = (T * Math.sin(th) - D * Math.sin(gam) + L * Math.cos(gam)) / m - PH.G0;
      if (s.y <= 0 && ay < 0) { ay = 0; ax -= 0.03 * PH.G0 * Math.sign(s.vx); }
      s.vx = Math.max(0, s.vx + ax * dt); s.vy += ay * dt; s.x += s.vx * dt; s.y += s.vy * dt;
      if (s.y < 0) { if (s.vy < -7) { s.crashed = true; s.status = 'Pouso forçado! Reinicie.'; beep(160, 0.4, 'sawtooth'); } s.y = 0; s.vy = 0; }
      s.aoa = aoa; s.L = L; s.v = v;
      s.status = s.crashed ? s.status : s.y < 0.5 ? (v > 1 ? 'Corrida de decolagem' : 'Na pista') : stall ? 'ESTOL! Abaixe o nariz' : 'Em voo';
      if (s.trail.length === 0 || s.x - s.trail[s.trail.length - 1][0] > 5) { s.trail.push([s.x, s.y]); if (s.trail.length > 300) s.trail.shift(); }
    },
    draw(g, s, W, H, c) {
      const camY = Math.max(0, s.y - 250), sc = 0.9, gy = H * 0.85;
      bg(g, W, H, '#0a2a52', '#5aa0d8');
      g.fillStyle = 'rgba(255,255,255,0.7)';
      for (let i = 0; i < 8; i++) { const cx = ((i * 260 - s.x * 0.5) % (W + 300) + W + 300) % (W + 300) - 150, cy = gy - (120 + (i % 3) * 110 - camY * 0.5) * sc; g.beginPath(); g.ellipse(cx, cy, 60, 18, 0, 0, 7); g.fill(); }
      const groundY = gy + camY * sc; g.fillStyle = '#123018'; g.fillRect(0, groundY, W, H - groundY);
      g.strokeStyle = '#fff'; g.setLineDash([20, 20]); g.lineDashOffset = s.x * sc; g.beginPath(); g.moveTo(0, groundY + 6); g.lineTo(W, groundY + 6); g.stroke(); g.setLineDash([]);
      const px = W * 0.3; g.strokeStyle = col(); g.lineWidth = 2; g.beginPath();
      s.trail.forEach(([x, y], i) => { const sx = px - (s.x - x) * sc, sy = gy - (y - camY) * sc; i ? g.lineTo(sx, sy) : g.moveTo(sx, sy); }); g.stroke();
      g.save(); g.translate(px, gy - (s.y - camY) * sc - 6); g.rotate(-c.pitch * Math.PI / 180);
      g.fillStyle = s.crashed ? '#ff3b5c' : '#fff'; g.beginPath(); g.moveTo(26, 0); g.lineTo(-22, -5); g.lineTo(-26, -16); g.lineTo(-18, -5); g.lineTo(-22, 5); g.closePath(); g.fill();
      g.fillStyle = col(); g.fillRect(-6, -2, 18, 4); g.restore();
    },
    info: s => `<b>${s.status}</b><br>Velocidade ${fmt((s.v || 0) * 3.6, 0)} km/h · Altitude ${fmt(s.y, 0)} m<br>Ângulo de ataque ${fmt(s.aoa || 0)}° · Sustentação ${fmt((s.L || 0) / 1000)} kN`,
  },
  /* ---------------- 2. ESPACIAL ---------------- */
  espacial: { name: 'Espacial', icon: '🚀', desc: 'Lançamento vertical de foguete com consumo de combustível (equação do foguete), gravidade que diminui com a altitude e arrasto do ar. Tempo acelerado 10×.',
    controls: [{ k: 'T', l: 'Empuxo', min: 500, max: 9000, v: 3800, u: ' kN' }, { k: 'fuel', l: 'Combustível', min: 20, max: 400, v: 220, u: ' t' }, { k: 'dry', l: 'Massa seca', min: 5, max: 80, v: 22, u: ' t' }, { k: 'isp', l: 'Impulso específico', min: 200, max: 450, v: 320, u: ' s' }],
    buttons: [{ k: 'launch', l: '🚀 Lançar' }, { k: 'reset', l: '↺ Reiniciar' }],
    init: (s, c) => Object.assign(s, { h: 0, v: 0, fuel: c.fuel * 1000, launched: false, t: 0, maxq: 0, a: 0, maxh: 0 }),
    onButton(k, s, c) { if (k === 'launch' && !s.launched) { s.fuel = c.fuel * 1000; s.launched = true; beep(90, 1.2, 'sawtooth', 0.08); } },
    step(s, dt, c) {
      if (!s.launched) return;
      for (let i = 0; i < 10; i++) {
        const burning = s.fuel > 0, T = burning ? c.T * 1000 : 0, mdot = T / (c.isp * PH.G0);
        if (burning) s.fuel = Math.max(0, s.fuel - mdot * dt);
        const m = c.dry * 1000 + s.fuel, rho = PH.airDensity(s.h), D = 0.5 * rho * s.v * Math.abs(s.v) * 0.3 * 10;
        s.a = (T - D) / m - PH.gravityAt(s.h);
        s.v += s.a * dt; s.h += s.v * dt; s.t += dt;
        s.maxq = Math.max(s.maxq, 0.5 * rho * s.v * s.v); s.maxh = Math.max(s.maxh, s.h);
        if (s.h < 0) { s.h = 0; s.v = 0; s.launched = false; }
      }
    },
    draw(g, s, W, H, c) {
      const k = clamp(s.h / 80000, 0, 1);
      bg(g, W, H, `rgb(${2 + 8 * (1 - k)},${6 + 50 * (1 - k)},${13 + 110 * (1 - k)})`, `rgb(${10 + 60 * (1 - k)},${30 + 120 * (1 - k)},${60 + 160 * (1 - k)})`);
      g.fillStyle = '#fff'; for (let i = 0; i < 80 * k; i++) { g.globalAlpha = k * 0.8; g.fillRect((i * 97) % W, (i * 53 + s.h / 400) % H, 1.5, 1.5); } g.globalAlpha = 1;
      const groundY = H * 0.86 + s.h * 0.05; if (groundY < H) { g.fillStyle = '#1b3a1f'; g.fillRect(0, groundY, W, H); g.fillStyle = '#555'; g.fillRect(W / 2 + 18, groundY - 60, 6, 60); }
      const cx = W / 2, cy = Math.min(H * 0.86 - 30, H * 0.55 + Math.max(0, 200 - s.h * 0.05));
      g.fillStyle = '#eee'; g.fillRect(cx - 7, cy - 40, 14, 50); g.fillStyle = '#ff3b3b'; g.beginPath(); g.moveTo(cx - 7, cy - 40); g.lineTo(cx, cy - 58); g.lineTo(cx + 7, cy - 40); g.fill();
      g.fillStyle = '#999'; g.beginPath(); g.moveTo(cx - 7, cy + 10); g.lineTo(cx - 14, cy + 18); g.lineTo(cx - 7, cy); g.fill(); g.beginPath(); g.moveTo(cx + 7, cy + 10); g.lineTo(cx + 14, cy + 18); g.lineTo(cx + 7, cy); g.fill();
      if (s.launched && s.fuel > 0) { const fl = 20 + Math.random() * 25; const gr = g.createLinearGradient(0, cy + 10, 0, cy + 10 + fl); gr.addColorStop(0, '#fff6c0'); gr.addColorStop(0.4, '#ff9a00'); gr.addColorStop(1, 'rgba(255,60,0,0)'); g.fillStyle = gr; g.beginPath(); g.moveTo(cx - 6, cy + 10); g.lineTo(cx, cy + 10 + fl); g.lineTo(cx + 6, cy + 10); g.fill(); }
      g.fillStyle = col(); g.font = '12px monospace';
      for (let i = 0; i < 8; i++) { const alt = Math.floor(s.h / 10000) * 10000 + (i - 3) * 10000; if (alt < 0) continue; const y = cy - (alt - s.h) * 0.01; if (y > 0 && y < H) { g.fillRect(W - 60, y, 12, 1); g.fillText(fmt(alt / 1000, 0) + ' km', W - 120, y + 4); } }
    },
    info: (s, c) => `<b>${s.launched ? (s.fuel > 0 ? 'Motores acesos' : 'Voo balístico') : s.maxh > 0 ? 'Missão encerrada' : 'Pronto para lançar'}</b> · T+${fmt(s.t, 0)} s<br>Altitude ${fmt(s.h / 1000)} km (máx. ${fmt(s.maxh / 1000)} km) · Velocidade ${fmt(s.v, 0)} m/s<br>Combustível ${fmt(s.fuel / (c.fuel * 10), 0)}% · Aceleração ${fmt(s.a / PH.G0)} g · Max-Q ${fmt(s.maxq / 1000)} kPa<br><small class="muted">Voo vertical: para entrar em órbita seriam precisos ~7,8 km/s na horizontal.</small>`,
  },
  /* ---------------- 3. GRAVIDADE ---------------- */
  gravidade: { name: 'Gravidade', icon: '⊛', desc: 'Corpos se atraem pela lei da gravitação de Newton (F = G·m₁·m₂/r²). Clique para adicionar corpos. Quando colidem, se fundem conservando o momento.',
    controls: [{ k: 'G', l: 'Constante G', min: 10, max: 400, v: 120 }, { k: 'mass', l: 'Massa do novo corpo', min: 1, max: 60, v: 10 }],
    buttons: [{ k: 'reset', l: '↺ Reiniciar' }, { k: 'binary', l: 'Sistema binário' }],
    init(s) { s.b = [{ x: 0, y: 0, vx: 0, vy: 0, m: 400, tr: [] }]; for (let i = 0; i < 6; i++) { const r = 80 + i * 35, a = rnd(0, 6.28), v = Math.sqrt(120 * 400 / r); s.b.push({ x: Math.cos(a) * r, y: Math.sin(a) * r, vx: -Math.sin(a) * v, vy: Math.cos(a) * v, m: rnd(2, 8), tr: [] }); } },
    onButton(k, s) { if (k === 'binary') { const v = Math.sqrt(120 * 200 / 120) / 1.4; s.b = [{ x: -60, y: 0, vx: 0, vy: -v, m: 200, tr: [] }, { x: 60, y: 0, vx: 0, vy: v, m: 200, tr: [] }, { x: 220, y: 0, vx: 0, vy: Math.sqrt(120 * 400 / 220), m: 3, tr: [] }]; } },
    pointer(s, x, y, down, W, H, c, start) { if (start) s.b.push({ x: x - W / 2, y: y - H / 2, vx: rnd(-20, 20), vy: rnd(-20, 20), m: c.mass, tr: [] }); },
    step(s, dt, c) {
      const b = s.b;
      for (let sub = 0; sub < 4; sub++) {
        const h = dt / 4;
        for (const p of b) { p.ax = 0; p.ay = 0; }
        for (let i = 0; i < b.length; i++) for (let j = i + 1; j < b.length; j++) {
          const A = b[i], B = b[j], dx = B.x - A.x, dy = B.y - A.y, d2 = dx * dx + dy * dy + 25, d = Math.sqrt(d2), f = c.G / d2;
          A.ax += f * B.m * dx / d; A.ay += f * B.m * dy / d; B.ax -= f * A.m * dx / d; B.ay -= f * A.m * dy / d;
        }
        for (const p of b) { p.vx += p.ax * h; p.vy += p.ay * h; p.x += p.vx * h; p.y += p.vy * h; }
        for (let i = 0; i < b.length; i++) for (let j = i + 1; j < b.length; j++) {
          const A = b[i], B = b[j], rA = Math.cbrt(A.m) * 1.6, rB = Math.cbrt(B.m) * 1.6;
          if (Math.hypot(B.x - A.x, B.y - A.y) < rA + rB) { const m = A.m + B.m; A.vx = (A.vx * A.m + B.vx * B.m) / m; A.vy = (A.vy * A.m + B.vy * B.m) / m; A.x = (A.x * A.m + B.x * B.m) / m; A.y = (A.y * A.m + B.y * B.m) / m; A.m = m; b.splice(j, 1); j--; }
        }
      }
      for (const p of b) { p.tr.push([p.x, p.y]); if (p.tr.length > 120) p.tr.shift(); }
    },
    draw(g, s, W, H) {
      bg(g, W, H); g.save(); g.translate(W / 2, H / 2);
      s.b.forEach((p, i) => { g.strokeStyle = i ? col() : col2(); g.globalAlpha = 0.4; g.beginPath(); p.tr.forEach(([x, y], k) => k ? g.lineTo(x, y) : g.moveTo(x, y)); g.stroke(); g.globalAlpha = 1; g.fillStyle = p.m > 150 ? '#ffd27a' : col(); g.beginPath(); g.arc(p.x, p.y, Math.cbrt(p.m) * 1.6, 0, 7); g.fill(); });
      g.restore();
    },
    info: s => `Corpos: ${s.b.length} · Massa total ${fmt(s.b.reduce((a, p) => a + p.m, 0), 0)}<br><small class="muted">Clique no quadro para adicionar um corpo.</small>`,
  },
  /* ---------------- 4. ROBÓTICA ---------------- */
  robotica: { name: 'Robótica', icon: '🦾', desc: 'Braço robótico de 2 segmentos com cinemática inversa: o robô calcula os ângulos das juntas para alcançar o ponto que você aponta (mouse ou dedo).',
    controls: [{ k: 'L1', l: 'Segmento 1', min: 60, max: 200, v: 140, u: ' px' }, { k: 'L2', l: 'Segmento 2', min: 40, max: 180, v: 110, u: ' px' }],
    init: s => Object.assign(s, { tx: 150, ty: -60, t: 0, user: false }),
    pointer(s, x, y, down, W, H) { s.tx = x - W / 2; s.ty = -(y - H * 0.7); s.user = true; s.lastUser = s.t; },
    step(s, dt) { s.t += dt; if (!s.user || s.t - s.lastUser > 3) { s.user = false; s.tx = Math.cos(s.t) * 140; s.ty = 90 + Math.sin(s.t * 2) * 60; } },
    draw(g, s, W, H, c) {
      bg(g, W, H); grid(g, W, H);
      const ox = W / 2, oy = H * 0.7;
      g.strokeStyle = 'rgba(255,255,255,.15)'; g.beginPath(); g.arc(ox, oy, c.L1 + c.L2, 0, 7); g.stroke();
      let sol = PH.ik2(c.L1, c.L2, s.tx, s.ty);
      if (!sol) { const a = Math.atan2(s.ty, s.tx); sol = { t1: a, t2: 0 }; s.reach = false; } else s.reach = true;
      s.sol = sol;
      const e = { x: c.L1 * Math.cos(sol.t1), y: c.L1 * Math.sin(sol.t1) }, f = PH.fk2(c.L1, c.L2, sol.t1, sol.t2);
      g.lineCap = 'round'; g.strokeStyle = col(); g.lineWidth = 14; g.beginPath(); g.moveTo(ox, oy); g.lineTo(ox + e.x, oy - e.y); g.stroke();
      g.strokeStyle = col2(); g.lineWidth = 10; g.beginPath(); g.moveTo(ox + e.x, oy - e.y); g.lineTo(ox + f.x, oy - f.y); g.stroke();
      g.fillStyle = '#fff'; [[ox, oy], [ox + e.x, oy - e.y], [ox + f.x, oy - f.y]].forEach(([x, y]) => { g.beginPath(); g.arc(x, y, 7, 0, 7); g.fill(); });
      g.fillStyle = '#333'; g.fillRect(ox - 40, oy, 80, 16);
      g.strokeStyle = s.reach ? '#39ff88' : '#ff3b5c'; g.lineWidth = 2; g.beginPath(); g.arc(ox + s.tx, oy - s.ty, 10, 0, 7); g.stroke();
    },
    info: s => s.sol ? `Junta 1: ${fmt(s.sol.t1 * 180 / Math.PI)}° · Junta 2: ${fmt(s.sol.t2 * 180 / Math.PI)}°<br>${s.reach ? 'Alvo alcançado' : '<span class="warn">Fora do alcance</span>'}` : '',
  },
  /* ---------------- 5. CONSTRUÇÃO ---------------- */
  construcao: { name: 'Construção', icon: '🏗', desc: 'Empilhe blocos: clique para soltar um bloco na posição do mouse. Se o centro do bloco não estiver apoiado, ele escorrega e cai.',
    controls: [{ k: 'w', l: 'Largura do bloco', min: 30, max: 160, v: 90, u: ' px' }],
    buttons: [{ k: 'reset', l: 'Limpar' }],
    init: s => Object.assign(s, { blocks: [], cursor: 0.5 }),
    pointer(s, x, y, down, W, H, c, start) { s.cursor = x / W; if (start) s.blocks.push({ x: x - c.w / 2, y: -40, w: c.w, h: 28, vy: 0, vx: 0, rest: false, hue: Math.random() * 360 }); },
    step(s, dt, c) {
      for (const b of s.blocks) {
        if (b.rest) continue;
        b.vy += 900 * dt; b.y += b.vy * dt; b.x += b.vx * dt; b.vx *= 0.98;
        const H = s.H || 400; let floor = H - 20, support = null;
        for (const o of s.blocks) { if (o === b || !o.rest) continue; if (b.x < o.x + o.w && b.x + b.w > o.x && o.y >= b.y + b.h - 2 && o.y < floor) { floor = o.y; support = o; } }
        if (b.y + b.h >= floor) {
          const cx = b.x + b.w / 2;
          if (support && (cx < support.x || cx > support.x + support.w)) { b.vx = cx < support.x ? -120 : 120; b.y = floor - b.h - 0.1; b.x += b.vx * dt * 2; continue; }
          b.y = floor - b.h; b.vy = 0; b.vx = 0; b.rest = true; beep(300 + Math.random() * 200, 0.05, 'square', 0.03);
        }
      }
    },
    draw(g, s, W, H, c) {
      s.H = H; bg(g, W, H, '#0a1a2e', '#16324f'); g.fillStyle = '#2b2b2b'; g.fillRect(0, H - 20, W, 20);
      g.globalAlpha = 0.3; g.fillStyle = col(); g.fillRect(s.cursor * W - c.w / 2, 0, c.w, 6); g.globalAlpha = 1;
      for (const b of s.blocks) { g.fillStyle = `hsl(${b.hue},70%,55%)`; g.fillRect(b.x, b.y, b.w, b.h); g.strokeStyle = 'rgba(0,0,0,.4)'; g.strokeRect(b.x, b.y, b.w, b.h); }
    },
    info: s => { const top = s.blocks.filter(b => b.rest).reduce((m, b) => Math.min(m, b.y), (s.H || 400) - 20); return `Blocos: ${s.blocks.length} · Altura da torre: ${fmt(((s.H || 400) - 20 - top) / 28, 0)} blocos`; },
  },
  /* ---------------- 6. CIRCUITOS ---------------- */
  circuitos: { name: 'Circuitos', icon: '⚡', desc: 'Lei de Ohm (V = R·I) com dois resistores em série ou em paralelo. Os elétrons andam mais rápido quando a corrente é maior.',
    controls: [{ k: 'V', l: 'Tensão da bateria', min: 1, max: 24, v: 12, u: ' V' }, { k: 'R1', l: 'Resistor R1', min: 1, max: 100, v: 20, u: ' Ω' }, { k: 'R2', l: 'Resistor R2', min: 1, max: 100, v: 40, u: ' Ω' }, { k: 'mode', l: 'Ligação', type: 'select', options: [['serie', 'Série'], ['paralelo', 'Paralelo']], v: 'serie' }],
    init: s => Object.assign(s, { ph: 0 }),
    step(s, dt, c) { s.r = PH.circuit(c.V, c.R1, c.R2, c.mode); s.ph += dt * s.r.I * 60; },
    draw(g, s, W, H, c) {
      bg(g, W, H); const x0 = W * 0.15, x1 = W * 0.85, y0 = H * 0.2, y1 = H * 0.8;
      g.strokeStyle = 'rgba(255,255,255,.5)'; g.lineWidth = 3; g.strokeRect(x0, y0, x1 - x0, y1 - y0);
      g.fillStyle = '#02060d'; g.fillRect(x0 - 12, (y0 + y1) / 2 - 22, 24, 44);
      g.strokeStyle = '#fff'; g.beginPath(); g.moveTo(x0 - 16, (y0 + y1) / 2 - 8); g.lineTo(x0 + 16, (y0 + y1) / 2 - 8); g.moveTo(x0 - 8, (y0 + y1) / 2 + 8); g.lineTo(x0 + 8, (y0 + y1) / 2 + 8); g.stroke();
      g.fillStyle = '#fff'; g.font = '13px monospace'; g.fillText(c.V + ' V', x0 + 20, (y0 + y1) / 2 + 4);
      const resistor = (x, y, lbl) => { g.fillStyle = '#02060d'; g.fillRect(x - 40, y - 12, 80, 24); g.strokeStyle = col2(); g.lineWidth = 2; g.beginPath(); for (let i = 0; i <= 8; i++) g.lineTo(x - 40 + i * 10, y + (i % 2 ? -10 : 10) * (i && i < 8 ? 1 : 0)); g.stroke(); g.fillStyle = '#fff'; g.fillText(lbl, x - 18, y - 16); };
      if (c.mode === 'serie') { resistor(W * 0.42, y0, `R1 ${c.R1}Ω`); resistor(W * 0.68, y0, `R2 ${c.R2}Ω`); }
      else { g.strokeStyle = 'rgba(255,255,255,.5)'; g.lineWidth = 3; g.beginPath(); g.moveTo(W * 0.4, y0); g.lineTo(W * 0.4, y1); g.moveTo(W * 0.7, y0); g.lineTo(W * 0.7, y1); g.stroke(); resistor(W * 0.4, (y0 + y1) / 2, `R1 ${c.R1}Ω`); resistor(W * 0.7, (y0 + y1) / 2, `R2 ${c.R2}Ω`); }
      const per = 2 * ((x1 - x0) + (y1 - y0)), n = 28; g.fillStyle = col();
      for (let i = 0; i < n; i++) { let d = ((i / n) * per + s.ph) % per; let x, y; const w = x1 - x0, h = y1 - y0; if (d < w) { x = x0 + d; y = y0; } else if (d < w + h) { x = x1; y = y0 + d - w; } else if (d < 2 * w + h) { x = x1 - (d - w - h); y = y1; } else { x = x0; y = y1 - (d - 2 * w - h); } g.beginPath(); g.arc(x, y, 3.5, 0, 7); g.fill(); }
    },
    info: s => s.r ? `Resistência equivalente ${fmt(s.r.Req, 2)} Ω · Corrente ${fmt(s.r.I, 3)} A · Potência ${fmt(s.r.P, 2)} W<br>R1: ${fmt(s.r.V1, 2)} V / ${fmt(s.r.I1, 3)} A · R2: ${fmt(s.r.V2, 2)} V / ${fmt(s.r.I2, 3)} A` : '',
  },
  /* ---------------- 7. ENERGIA ---------------- */
  energia: { name: 'Energia', icon: '🔋', desc: 'Pêndulo simples: energia potencial vira cinética e volta. Com amortecimento, a energia total diminui (vira calor). Arraste a massa para soltar de outra altura.',
    controls: [{ k: 'L', l: 'Comprimento', min: 0.5, max: 3, step: 0.1, v: 1.6, u: ' m' }, { k: 'damp', l: 'Amortecimento', min: 0, max: 0.6, step: 0.01, v: 0.05 }, { k: 'g', l: 'Gravidade', min: 1, max: 25, step: 0.1, v: 9.8, u: ' m/s²' }],
    buttons: [{ k: 'reset', l: '↺ Soltar de novo' }],
    init: s => Object.assign(s, { th: 1.0, om: 0, drag: false }),
    pointer(s, x, y, down, W, H, c) { if (down) { s.drag = true; s.e0 = 0; s.th = Math.atan2(x - W / 2, y - H * 0.12); s.om = 0; } else s.drag = false; },
    step(s, dt, c) { if (s.drag) return; for (let i = 0; i < 8; i++) { const h = dt / 8; s.om += (-c.g / c.L * Math.sin(s.th) - c.damp * s.om) * h; s.th += s.om * h; } s.e = PH.pendulumEnergy(c.L, s.th, s.om, c.g); s.e0 = Math.max(s.e0 || 0, s.e.E); if (s.drag) s.e0 = s.e.E; },
    draw(g, s, W, H, c) {
      bg(g, W, H); const ox = W / 2, oy = H * 0.12, Lp = c.L / 3 * H * 0.6, bx = ox + Math.sin(s.th) * Lp, by = oy + Math.cos(s.th) * Lp;
      g.strokeStyle = '#ccc'; g.lineWidth = 2; g.beginPath(); g.moveTo(ox, oy); g.lineTo(bx, by); g.stroke();
      g.fillStyle = col(); g.beginPath(); g.arc(bx, by, 16, 0, 7); g.fill(); g.fillStyle = '#888'; g.fillRect(ox - 30, oy - 6, 60, 6);
      if (s.e) { const max = Math.max(s.e0 || 1, 0.001), bw = 26, base = H - 20, hh = H * 0.35;
        [[s.e.KE, 'Cinética', col()], [s.e.PE, 'Potencial', col2()], [s.e.E, 'Total', '#fff']].forEach(([v, l, cc], i) => { const h = v / max * hh; g.fillStyle = cc; g.fillRect(20 + i * (bw + 14), base - h, bw, h); g.fillStyle = '#aaa'; g.font = '10px monospace'; g.fillText(l, 14 + i * (bw + 14), base + 14); }); }
    },
    info: s => s.e ? `Energia cinética ${fmt(s.e.KE, 2)} J · Potencial ${fmt(s.e.PE, 2)} J · Total ${fmt(s.e.E, 2)} J (massa de 1 kg)` : '',
  },
  /* ---------------- 8. VEÍCULOS ---------------- */
  veiculos: { name: 'Veículos', icon: '🏎', desc: 'Dinâmica de um carro: potência do motor, aderência dos pneus, resistência do ar e atrito de rolamento. Mede o 0 a 100 km/h.',
    controls: [{ k: 'P', l: 'Potência', min: 40, max: 900, v: 220, u: ' kW' }, { k: 'm', l: 'Massa', min: 600, max: 3000, v: 1450, u: ' kg' }, { k: 'cd', l: 'Coef. aerodinâmico', min: 0.2, max: 0.7, step: 0.01, v: 0.3 }, { k: 'thr', l: 'Acelerador', min: 0, max: 100, v: 100, u: '%' }, { k: 'brk', l: 'Freio', min: 0, max: 100, v: 0, u: '%' }],
    buttons: [{ k: 'reset', l: '↺ Reiniciar' }],
    init: s => Object.assign(s, { v: 0, x: 0, t: 0, t100: null }),
    step(s, dt, c) {
      const mu = 1.0, Fmax = mu * c.m * PH.G0, Fd = Math.min(c.P * 1000 / Math.max(s.v, 1), Fmax) * c.thr / 100;
      const drag = 0.5 * 1.225 * c.cd * 2.2 * s.v * s.v, roll = s.v > 0.05 ? 0.012 * c.m * PH.G0 : 0, brake = s.v > 0.05 ? c.brk / 100 * Fmax : 0;
      s.v = Math.max(0, s.v + (Fd - drag - roll - brake) / c.m * dt); s.x += s.v * dt; s.t += dt;
      if (s.t100 == null && s.v >= 27.78) s.t100 = s.t;
    },
    draw(g, s, W, H) {
      bg(g, W, H, '#0b1220', '#1c2a3d'); g.fillStyle = '#222'; g.fillRect(0, H * 0.62, W, H * 0.25);
      g.strokeStyle = '#fff'; g.setLineDash([40, 30]); g.lineDashOffset = s.x * 20; g.lineWidth = 4; g.beginPath(); g.moveTo(0, H * 0.745); g.lineTo(W, H * 0.745); g.stroke(); g.setLineDash([]);
      const cx = W * 0.3, cy = H * 0.66; g.fillStyle = col2(); g.fillRect(cx - 60, cy - 20, 120, 26); g.fillRect(cx - 30, cy - 38, 60, 20); g.fillStyle = '#111'; [cx - 38, cx + 38].forEach(x => { g.beginPath(); g.arc(x, cy + 8, 13, 0, 7); g.fill(); });
      const sx = W * 0.75, sy = H * 0.38, r = Math.min(W, H) * 0.2, kmh = s.v * 3.6, a0 = Math.PI * 0.8, a1 = Math.PI * 2.2;
      g.strokeStyle = 'rgba(255,255,255,.2)'; g.lineWidth = 10; g.beginPath(); g.arc(sx, sy, r, a0, a1); g.stroke();
      g.strokeStyle = col(); g.beginPath(); g.arc(sx, sy, r, a0, a0 + (a1 - a0) * Math.min(1, kmh / 360)); g.stroke();
      g.fillStyle = '#fff'; g.font = `700 ${Math.round(r * 0.45)}px Orbitron, sans-serif`; g.textAlign = 'center'; g.fillText(Math.round(kmh), sx, sy + r * 0.15); g.font = '12px monospace'; g.fillText('km/h', sx, sy + r * 0.4); g.textAlign = 'left';
    },
    info: s => `Velocidade ${fmt(s.v * 3.6, 0)} km/h · Distância ${fmt(s.x, 0)} m · Tempo ${fmt(s.t)} s<br>0–100 km/h: ${s.t100 ? fmt(s.t100, 2) + ' s' : '—'}`,
  },
  /* ---------------- 9. ÓRBITAS ---------------- */
  orbitas: { name: 'Órbitas', icon: '🪐', desc: 'Planeta em órbita de uma estrela (gravitação de Newton, integração Verlet). Abaixo de 100% da velocidade circular a órbita fica elíptica; acima de ~141% o planeta escapa.',
    controls: [{ k: 'vf', l: 'Velocidade inicial', min: 40, max: 160, v: 100, u: '% da circular' }, { k: 'r0', l: 'Distância inicial', min: 60, max: 220, v: 140, u: ' u' }],
    buttons: [{ k: 'reset', l: '↺ Reiniciar órbita' }],
    init(s, c) { const GM = 2e5, v = Math.sqrt(GM / c.r0) * c.vf / 100; Object.assign(s, { GM, b: { x: c.r0, y: 0, vx: 0, vy: v }, tr: [], t: 0, lastCross: null, period: null, prevY: 0 }); s.E0 = PH.orbitEnergy(s.b, GM); },
    step(s, dt) {
      for (let i = 0; i < 20; i++) { s.prevY = s.b.y; PH.orbitStep(s.b, s.GM, dt / 20); s.t += dt / 20; if (s.prevY < 0 && s.b.y >= 0 && s.b.x > 0) { if (s.lastCross != null) s.period = s.t - s.lastCross; s.lastCross = s.t; } }
      s.tr.push([s.b.x, s.b.y]); if (s.tr.length > 900) s.tr.shift();
    },
    draw(g, s, W, H) {
      bg(g, W, H); g.save(); g.translate(W / 2, H / 2); const k = Math.min(W, H) / 560;
      g.fillStyle = '#ffd27a'; g.shadowColor = '#ffb547'; g.shadowBlur = 30; g.beginPath(); g.arc(0, 0, 14, 0, 7); g.fill(); g.shadowBlur = 0;
      g.strokeStyle = col(); g.globalAlpha = 0.6; g.beginPath(); s.tr.forEach(([x, y], i) => i ? g.lineTo(x * k, y * k) : g.moveTo(x * k, y * k)); g.stroke(); g.globalAlpha = 1;
      g.fillStyle = col2(); g.beginPath(); g.arc(s.b.x * k, s.b.y * k, 7, 0, 7); g.fill();
      arrow(g, s.b.x * k, s.b.y * k, s.b.vx * 0.8 * k, s.b.vy * 0.8 * k, '#fff');
      g.restore();
    },
    info(s) { const E = PH.orbitEnergy(s.b, s.GM), r = Math.hypot(s.b.x, s.b.y), hmom = s.b.x * s.b.vy - s.b.y * s.b.vx, e = Math.sqrt(Math.max(0, 1 + 2 * E * hmom * hmom / (s.GM * s.GM)));
      return `Distância ${fmt(r, 0)} u · Velocidade ${fmt(Math.hypot(s.b.vx, s.b.vy), 1)} u/s · Excentricidade ${fmt(e, 3)}<br>${E >= 0 ? '<span class="warn">Órbita de escape (energia ≥ 0)</span>' : 'Período medido: ' + (s.period ? fmt(s.period, 2) + ' s' : 'medindo...')} · Energia conservada: ${fmt(Math.abs((E - s.E0) / s.E0) * 100, 3)}% de erro`; },
  },
  /* ---------------- 10. PARTÍCULAS ---------------- */
  particulas: { name: 'Partículas', icon: '✺', desc: 'Emissor de partículas com gravidade, vento e tempo de vida. Segure o mouse ou a pinça para criar um atrator.',
    controls: [{ k: 'rate', l: 'Taxa de emissão', min: 10, max: 600, v: 220, u: '/s' }, { k: 'grav', l: 'Gravidade', min: -300, max: 600, v: 180 }, { k: 'wind', l: 'Vento', min: -300, max: 300, v: 40 }, { k: 'life', l: 'Vida', min: 0.5, max: 6, step: 0.1, v: 3, u: ' s' }],
    init: s => Object.assign(s, { p: [], acc: 0, hue: 0 }),
    pointer(s, x, y, down) { s.att = down ? { x, y } : null; },
    step(s, dt, c) {
      s.acc += c.rate * dt; s.hue = (s.hue + dt * 40) % 360;
      const W = s.W || 600, H = s.H || 400;
      while (s.acc >= 1 && s.p.length < 4000) { s.acc--; const a = -Math.PI / 2 + rnd(-0.4, 0.4), v = rnd(150, 320); s.p.push({ x: W / 2, y: H * 0.85, vx: Math.cos(a) * v, vy: Math.sin(a) * v, life: c.life, h: s.hue + rnd(-20, 20) }); }
      s.p = s.p.filter(p => { p.vy += c.grav * dt; p.vx += c.wind * dt; if (s.att) { const dx = s.att.x - p.x, dy = s.att.y - p.y, d = Math.max(30, Math.hypot(dx, dy)); p.vx += dx / d * 900 * dt; p.vy += dy / d * 900 * dt; } p.x += p.vx * dt; p.y += p.vy * dt; p.life -= dt; return p.life > 0 && p.y < H + 40; });
    },
    draw(g, s, W, H, c) { s.W = W; s.H = H; g.fillStyle = 'rgba(2,6,13,0.35)'; g.fillRect(0, 0, W, H); g.globalCompositeOperation = 'lighter'; for (const p of s.p) { g.fillStyle = `hsla(${p.h},100%,60%,${Math.min(1, p.life / c.life)})`; g.fillRect(p.x - 1.5, p.y - 1.5, 3, 3); } g.globalCompositeOperation = 'source-over'; },
    info: s => `Partículas ativas: ${s.p.length}`,
  },
  /* ---------------- 11. CLIMA ---------------- */
  clima: { name: 'Clima', icon: '🌦', desc: 'Simulação educativa: a umidade e a temperatura definem nuvens e precipitação (chuva ou neve). O ponto de orvalho é calculado pela fórmula de Magnus.',
    controls: [{ k: 'T', l: 'Temperatura', min: -20, max: 45, v: 24, u: ' °C' }, { k: 'RH', l: 'Umidade relativa', min: 5, max: 100, v: 82, u: '%' }, { k: 'wind', l: 'Vento', min: 0, max: 120, v: 20, u: ' km/h' }],
    init: s => Object.assign(s, { drops: [], clouds: Array.from({ length: 8 }, (_, i) => ({ x: i * 120, y: rnd(30, 120), w: rnd(80, 160) })) }),
    step(s, dt, c) {
      const W = s.W || 600, H = s.H || 400, precip = c.RH > 75, snow = c.T <= 1;
      s.clouds.forEach(cl => { cl.x += c.wind * dt * 2; if (cl.x > W + 160) cl.x = -160; });
      if (precip) { const n = (c.RH - 75) * 6 * dt * (snow ? 0.5 : 1); for (let i = 0; i < n; i++) s.drops.push({ x: rnd(-50, W), y: 120, snow }); }
      s.drops = s.drops.filter(d => { d.y += (d.snow ? 60 : 420) * dt; d.x += c.wind * dt * (d.snow ? 3 : 1.5) + (d.snow ? Math.sin(d.y / 20) * 0.5 : 0); return d.y < H - 20 && s.drops.length < 3000; });
      s.cond = precip ? (snow ? 'Neve' : c.RH > 92 ? 'Chuva forte' : 'Chuva') : c.RH > 60 ? 'Nublado' : c.RH > 35 ? 'Parcialmente nublado' : 'Céu limpo, ar seco';
    },
    draw(g, s, W, H, c) {
      s.W = W; s.H = H; const cloudy = clamp((c.RH - 30) / 70, 0, 1), warm = clamp((c.T + 20) / 65, 0, 1);
      bg(g, W, H, `rgb(${40 - cloudy * 20},${90 + warm * 60 - cloudy * 50},${170 - cloudy * 60})`, `rgb(${120 - cloudy * 40},${170 - cloudy * 60},${210 - cloudy * 60})`);
      if (cloudy < 0.4) { g.fillStyle = '#ffe27a'; g.beginPath(); g.arc(W * 0.8, H * 0.2, 30, 0, 7); g.fill(); }
      g.fillStyle = c.T <= 1 ? '#f2f6fa' : '#2c5a2c'; g.fillRect(0, H - 20, W, 20);
      s.clouds.forEach((cl, i) => { if (i / s.clouds.length > cloudy + 0.15) return; g.fillStyle = `rgba(${230 - cloudy * 110},${230 - cloudy * 110},${240 - cloudy * 100},0.9)`; g.beginPath(); g.ellipse(cl.x, cl.y, cl.w / 2, 26, 0, 0, 7); g.ellipse(cl.x + 30, cl.y - 16, cl.w / 3, 24, 0, 0, 7); g.fill(); });
      g.strokeStyle = 'rgba(180,210,255,.8)'; g.fillStyle = '#fff';
      for (const d of s.drops) { if (d.snow) g.fillRect(d.x, d.y, 3, 3); else { g.beginPath(); g.moveTo(d.x, d.y); g.lineTo(d.x - c.wind * 0.05, d.y + 9); g.stroke(); } }
    },
    info: (s, c) => `<b>${s.cond || ''}</b><br>Ponto de orvalho ${fmt(PH.dewPoint(c.T, c.RH))} °C · Temperatura ${c.T} °C · Vento ${c.wind} km/h<br><small class="muted">Modelo simplificado para fins educativos, não é previsão do tempo.</small>`,
  },
  /* ---------------- 12. FÍSICA (PROJÉTEIS) ---------------- */
  fisica: { name: 'Física', icon: '🎯', desc: 'Lançamento oblíquo: compare o alcance teórico (sem ar) com a simulação, com ou sem resistência do ar, em diferentes planetas.',
    controls: [{ k: 'v', l: 'Velocidade inicial', min: 5, max: 60, v: 30, u: ' m/s' }, { k: 'ang', l: 'Ângulo', min: 5, max: 85, v: 45, u: '°' }, { k: 'g', l: 'Gravidade', type: 'select', options: [['9.81', 'Terra (9,81)'], ['1.62', 'Lua (1,62)'], ['3.71', 'Marte (3,71)'], ['24.79', 'Júpiter (24,79)']], v: '9.81' }, { k: 'drag', l: 'Resistência do ar', type: 'check', v: false }],
    buttons: [{ k: 'fire', l: '🎯 Lançar' }, { k: 'reset', l: 'Limpar' }],
    init: s => Object.assign(s, { shots: [], cur: null }),
    onButton(k, s, c) { if (k === 'fire') { const a = c.ang * Math.PI / 180; s.cur = { x: 0, y: 0, vx: c.v * Math.cos(a), vy: c.v * Math.sin(a), path: [[0, 0]], t: 0, g: +c.g, drag: c.drag }; beep(500, 0.08, 'square'); } },
    step(s, dt) {
      const p = s.cur; if (!p) return;
      for (let i = 0; i < 8; i++) { const h = dt / 8, v = Math.hypot(p.vx, p.vy), k = p.drag ? 0.02 : 0; p.vx -= k * v * p.vx * h; p.vy -= (p.g + k * v * p.vy) * h; p.x += p.vx * h; p.y += p.vy * h; p.t += h; if (p.y < 0) { p.y = 0; s.shots.push(p); if (s.shots.length > 6) s.shots.shift(); s.last = p; s.cur = null; return; } }
      p.path.push([p.x, p.y]);
    },
    draw(g, s, W, H, c) {
      bg(g, W, H); grid(g, W, H, 50);
      const th = PH.projectile(c.v, c.ang, +c.g), maxX = Math.max(th.range * 1.15, 20), sc = (W - 40) / maxX, gy = H - 30;
      g.fillStyle = '#1f3b26'; g.fillRect(0, gy, W, 30);
      g.strokeStyle = 'rgba(255,255,255,.3)'; g.setLineDash([4, 6]); g.beginPath();
      for (let x = 0; x <= th.range; x += th.range / 60) { const t = x / (c.v * Math.cos(c.ang * Math.PI / 180)); const y = c.v * Math.sin(c.ang * Math.PI / 180) * t - 0.5 * +c.g * t * t; const X = 20 + x * sc, Y = gy - y * sc; x ? g.lineTo(X, Y) : g.moveTo(X, Y); } g.stroke(); g.setLineDash([]);
      [...s.shots, s.cur].filter(Boolean).forEach((p, i, arr) => { g.strokeStyle = i === arr.length - 1 ? col() : 'rgba(255,255,255,.35)'; g.lineWidth = 2; g.beginPath(); p.path.forEach(([x, y], k) => k ? g.lineTo(20 + x * sc, gy - y * sc) : g.moveTo(20 + x * sc, gy - y * sc)); g.stroke(); });
      if (s.cur) { g.fillStyle = col2(); g.beginPath(); g.arc(20 + s.cur.x * sc, gy - s.cur.y * sc, 6, 0, 7); g.fill(); }
      g.save(); g.translate(20, gy); g.rotate(-c.ang * Math.PI / 180); g.fillStyle = '#ccc'; g.fillRect(0, -5, 30, 10); g.restore();
    },
    info(s, c) { const th = PH.projectile(c.v, c.ang, +c.g); return `Teórico (sem ar): alcance ${fmt(th.range)} m · altura máx. ${fmt(th.hmax)} m · tempo ${fmt(th.time, 2)} s<br>${s.last ? `Último lançamento: alcance ${fmt(s.last.x)} m · tempo ${fmt(s.last.t, 2)} s ${s.last.drag ? '(com ar)' : '(sem ar)'}` : 'Toque em Lançar.'}`; },
  },
  /* ---------------- 13. QUÂNTICO ---------------- */
  quantico: { name: 'Dupla fenda', icon: 'ψ', desc: 'Experimento da dupla fenda: partículas chegam uma a uma e formam um padrão de interferência, como uma onda. Ao "observar" por qual fenda passam, a interferência desaparece.',
    controls: [{ k: 'd', l: 'Separação das fendas', min: 2, max: 12, step: 0.5, v: 6, u: ' µm' }, { k: 'lam', l: 'Comprimento de onda', min: 0.4, max: 0.8, step: 0.01, v: 0.55, u: ' µm' }, { k: 'rate', l: 'Partículas por segundo', min: 10, max: 800, v: 200 }, { k: 'obs', l: 'Observar a fenda (detector)', type: 'check', v: false }],
    buttons: [{ k: 'reset', l: 'Limpar tela' }],
    init: s => Object.assign(s, { hits: [], hist: new Array(200).fill(0), acc: 0, waveT: 0 }),
    step(s, dt, c) {
      s.waveT += dt; s.acc += c.rate * dt; const L = 1e6, a = 1.2, Ymax = 250000;
      const I = y => c.obs ? 0.5 * (PH.doubleSlit(y - c.d * 0.5, 0, a, c.lam, L) + PH.doubleSlit(y + c.d * 0.5, 0, a, c.lam, L)) : PH.doubleSlit(y, c.d, a, c.lam, L);
      while (s.acc >= 1) { s.acc--; for (let tries = 0; tries < 50; tries++) { const y = (Math.random() * 2 - 1) * Ymax; if (Math.random() < I(y)) { const k = Math.floor((y / Ymax * 0.5 + 0.5) * 200); s.hist[k]++; s.hits.push([y / Ymax, Math.random()]); if (s.hits.length > 6000) s.hits.shift(); break; } } }
      s.I = I; s.Ymax = Ymax;
    },
    draw(g, s, W, H, c) {
      bg(g, W, H); const bx = W * 0.32, sx = W * 0.72;
      g.fillStyle = col2(); g.beginPath(); g.arc(W * 0.06, H / 2, 8, 0, 7); g.fill();
      g.strokeStyle = 'rgba(255,255,255,.12)';
      for (let r = (s.waveT * 60) % 18; r < bx - W * 0.06; r += 18) { g.beginPath(); g.arc(W * 0.06, H / 2, r, -0.6, 0.6); g.stroke(); }
      const gap = c.d * 6;
      if (!c.obs) for (let r = (s.waveT * 60) % 18; r < sx - bx; r += 18) [-gap / 2, gap / 2].forEach(o => { g.beginPath(); g.arc(bx, H / 2 + o, r, -1.2, 1.2); g.stroke(); });
      g.fillStyle = '#9aa'; g.fillRect(bx - 3, 0, 6, H / 2 - gap / 2 - 4); g.fillRect(bx - 3, H / 2 - gap / 2 + 4, 6, gap - 8); g.fillRect(bx - 3, H / 2 + gap / 2 + 4, 6, H);
      if (c.obs) { g.fillStyle = '#ff3b5c'; g.beginPath(); g.arc(bx + 14, H / 2 - gap / 2, 5, 0, 7); g.fill(); g.font = '11px monospace'; g.fillText('detector', bx + 22, H / 2 - gap / 2 + 4); }
      g.fillStyle = '#111'; g.fillRect(sx, 0, 26, H);
      g.fillStyle = col(); s.hits.forEach(([y, r]) => g.fillRect(sx + r * 24, H / 2 + y * H / 2, 2, 2));
      const mx = Math.max(1, ...s.hist); g.strokeStyle = col(); g.beginPath(); s.hist.forEach((v, i) => { const y = i / 200 * H, x = sx + 34 + v / mx * (W - sx - 44); i ? g.lineTo(x, y) : g.moveTo(x, y); }); g.stroke();
      if (s.I) { g.strokeStyle = 'rgba(255,255,255,.4)'; g.beginPath(); for (let i = 0; i <= 200; i++) { const y = (i / 200 * 2 - 1) * s.Ymax, x = sx + 34 + s.I(y) * (W - sx - 44); i ? g.lineTo(x, H / 2 + (i / 200 * 2 - 1) * H / 2) : g.moveTo(x, 0); } g.stroke(); }
    },
    info: (s, c) => `Partículas detectadas: ${s.hits.length.toLocaleString('pt-BR')} · ${c.obs ? '<span class="warn">Detector ligado: sem interferência (2 faixas)</span>' : 'Sem detector: padrão de interferência'}<br><small class="muted">Linha branca = intensidade teórica; linha colorida = contagem acumulada.</small>`,
  },
  /* ---------------- 14. MAGNETISMO / CAMPO ---------------- */
  magnetismo: { name: 'Campos', icon: '🧲', desc: 'Campo de duas cargas (ou polos). Setas mostram a direção e a cor mostra a intensidade, que cai com 1/r². Arraste as cargas.',
    controls: [{ k: 'same', l: 'Mesmo sinal (repulsão)', type: 'check', v: false }, { k: 'q', l: 'Intensidade', min: 0.2, max: 3, step: 0.1, v: 1 }],
    init: s => Object.assign(s, { ch: [{ x: 0.35, y: 0.5 }, { x: 0.65, y: 0.5 }], drag: -1 }),
    pointer(s, x, y, down, W, H, c, start) { const px = x / W, py = y / H; if (start) s.drag = s.ch.findIndex(q => Math.hypot(q.x - px, q.y - py) < 0.06); if (!down) s.drag = -1; if (s.drag >= 0) { s.ch[s.drag].x = px; s.ch[s.drag].y = py; } },
    step() {},
    draw(g, s, W, H, c) {
      bg(g, W, H); const qs = [c.q, c.same ? c.q : -c.q], step = 28;
      for (let y = step / 2; y < H; y += step) for (let x = step / 2; x < W; x += step) {
        let ex = 0, ey = 0; s.ch.forEach((q, i) => { const dx = x - q.x * W, dy = y - q.y * H, r2 = dx * dx + dy * dy + 100, r = Math.sqrt(r2); ex += qs[i] * dx / (r2 * r); ey += qs[i] * dy / (r2 * r); });
        const m = Math.hypot(ex, ey), l = 11, k = clamp(Math.log10(m * 1e5 + 1) / 3, 0, 1);
        arrow(g, x - ex / m * l / 2, y - ey / m * l / 2, ex / m * l, ey / m * l, `hsl(${200 - k * 200},100%,${40 + k * 25}%)`);
      }
      s.ch.forEach((q, i) => { g.fillStyle = qs[i] > 0 ? '#ff3b5c' : '#3b8bff'; g.beginPath(); g.arc(q.x * W, q.y * H, 14, 0, 7); g.fill(); g.fillStyle = '#fff'; g.font = '700 16px sans-serif'; g.textAlign = 'center'; g.fillText(qs[i] > 0 ? '+' : '−', q.x * W, q.y * H + 6); g.textAlign = 'left'; });
    },
    info: (s, c) => c.same ? 'Cargas iguais se repelem: as linhas de campo se afastam entre elas.' : 'Cargas opostas se atraem: as linhas saem do + e entram no −.',
  },
  /* ---------------- 15. COLISÕES ---------------- */
  colisoes: { name: 'Colisões', icon: '🎱', desc: 'Bolas com massas diferentes colidindo. Com coeficiente de restituição 1 a colisão é elástica (conserva energia); abaixo de 1 parte da energia se perde. O momento total sempre se conserva.',
    controls: [{ k: 'e', l: 'Restituição', min: 0, max: 1, step: 0.05, v: 1 }, { k: 'n', l: 'Número de bolas', min: 2, max: 30, v: 12 }],
    buttons: [{ k: 'reset', l: '↺ Reiniciar' }],
    init(s, c) { s.b = Array.from({ length: c.n }, () => { const m = rnd(1, 6); return { x: rnd(40, 500), y: rnd(40, 300), vx: rnd(-150, 150), vy: rnd(-150, 150), m, r: 6 + m * 3 }; }); },
    step(s, dt, c) {
      const W = s.W || 600, H = s.H || 400;
      s.b.forEach(p => { p.x += p.vx * dt; p.y += p.vy * dt; if (p.x < p.r) { p.x = p.r; p.vx = Math.abs(p.vx); } if (p.x > W - p.r) { p.x = W - p.r; p.vx = -Math.abs(p.vx); } if (p.y < p.r) { p.y = p.r; p.vy = Math.abs(p.vy); } if (p.y > H - p.r) { p.y = H - p.r; p.vy = -Math.abs(p.vy); } });
      for (let i = 0; i < s.b.length; i++) for (let j = i + 1; j < s.b.length; j++) {
        const A = s.b[i], B = s.b[j], dx = B.x - A.x, dy = B.y - A.y, d = Math.hypot(dx, dy);
        if (d > 0 && d < A.r + B.r) {
          const nx = dx / d, ny = dy / d, rv = (B.vx - A.vx) * nx + (B.vy - A.vy) * ny;
          if (rv < 0) { const jimp = -(1 + c.e) * rv / (1 / A.m + 1 / B.m); A.vx -= jimp * nx / A.m; A.vy -= jimp * ny / A.m; B.vx += jimp * nx / B.m; B.vy += jimp * ny / B.m; }
          const ov = (A.r + B.r - d) / 2; A.x -= nx * ov; A.y -= ny * ov; B.x += nx * ov; B.y += ny * ov;
        }
      }
    },
    draw(g, s, W, H) { s.W = W; s.H = H; bg(g, W, H, '#062a1c', '#0a3d29'); s.b.forEach(p => { g.fillStyle = `hsl(${p.m * 50},80%,60%)`; g.beginPath(); g.arc(p.x, p.y, p.r, 0, 7); g.fill(); }); },
    info(s) { const px = s.b.reduce((a, p) => a + p.m * p.vx, 0), py = s.b.reduce((a, p) => a + p.m * p.vy, 0), ke = s.b.reduce((a, p) => a + 0.5 * p.m * (p.vx * p.vx + p.vy * p.vy), 0); return `Energia cinética total ${fmt(ke / 1000, 2)} kJ · Momento |p| ${fmt(Math.hypot(px, py), 0)} kg·u/s<br><small class="muted">As paredes refletem as bolas e mudam o momento; entre as bolas ele se conserva.</small>`; },
  },
};
export const SIM_CENTER = ['voo', 'espacial', 'gravidade', 'robotica', 'construcao', 'circuitos', 'energia', 'veiculos', 'orbitas', 'particulas', 'clima', 'fisica'];
export const PHYSICS_LAB = ['gravidade', 'magnetismo', 'colisoes', 'energia', 'fisica', 'orbitas'];
export const QUANTUM_LAB = ['quantico'];

/** Abre uma janela com um conjunto de simuladores */
export function openSims(winId, title, ids, start) {
  return openWindow(winId, {
    title, icon: '⚙', w: Math.min(760, innerWidth - 20), h: Math.min(560, innerHeight - 110),
    content(body) {
      let cur = start || ids[0], s = {}, c = {}, raf = 0, last = performance.now(), ptr = { down: false };
      body.classList.add('sim-body');
      body.innerHTML = `${ids.length > 1 ? `<div class="sim-tabs">${ids.map(id => `<button data-sim="${id}">${SIMS[id].icon} ${SIMS[id].name}</button>`).join('')}</div>` : ''}
        <div class="sim-main"><canvas class="sim-canvas"></canvas><div class="sim-side"><p class="sim-desc small"></p><div class="sim-ctl"></div><div class="sim-btns row-ctl"></div><div class="sim-info"></div></div></div>`;
      const cv = body.querySelector('canvas'), g = cv.getContext('2d');
      const fit = () => { const r = cv.getBoundingClientRect(), d = Math.min(devicePixelRatio, 2); cv.width = Math.max(10, r.width * d); cv.height = Math.max(10, r.height * d); g.setTransform(d, 0, 0, d, 0, 0); };
      const ro = new ResizeObserver(fit); ro.observe(cv);
      const load = id => {
        cur = id; const S = SIMS[id]; s = {}; c = {};
        S.controls.forEach(k => c[k.k] = k.v);
        body.querySelectorAll('[data-sim]').forEach(b => b.classList.toggle('on', b.dataset.sim === id));
        body.querySelector('.sim-desc').textContent = S.desc;
        body.querySelector('.sim-ctl').innerHTML = S.controls.map(k => k.type === 'select'
          ? `<label class="sl">${k.l} <select data-k="${k.k}">${k.options.map(([v, l]) => `<option value="${v}" ${v === k.v ? 'selected' : ''}>${l}</option>`).join('')}</select></label>`
          : k.type === 'check' ? `<label><input type="checkbox" data-k="${k.k}" ${k.v ? 'checked' : ''}> ${k.l}</label>`
          : `<label class="sl">${k.l} <input type="range" data-k="${k.k}" min="${k.min}" max="${k.max}" step="${k.step || 1}" value="${k.v}"><output>${k.v}${k.u || ''}</output></label>`).join('');
        body.querySelectorAll('.sim-ctl [data-k]').forEach(el => {
          const def = S.controls.find(k => k.k === el.dataset.k);
          el.oninput = el.onchange = () => { c[def.k] = def.type === 'check' ? el.checked : def.type === 'select' ? el.value : +el.value; if (el.nextElementSibling) el.nextElementSibling.textContent = el.value + (def.u || ''); if (['r0', 'vf', 'n'].includes(def.k)) S.init(s, c); };
        });
        body.querySelector('.sim-btns').innerHTML = (S.buttons || []).map(b => `<button class="btn-v" data-b="${b.k}">${b.l}</button>`).join('');
        body.querySelectorAll('[data-b]').forEach(el => el.onclick = () => { if (el.dataset.b === 'reset') S.init(s, c); else S.onButton && S.onButton(el.dataset.b, s, c); });
        S.init(s, c);
      };
      body.querySelectorAll('[data-sim]').forEach(b => b.onclick = () => load(b.dataset.sim));
      const pos = e => { const r = cv.getBoundingClientRect(); return [e.clientX - r.left, e.clientY - r.top, r.width, r.height]; };
      cv.addEventListener('pointerdown', e => { ptr.down = true; cv.setPointerCapture(e.pointerId); const [x, y, W, H] = pos(e); SIMS[cur].pointer && SIMS[cur].pointer(s, x, y, true, W, H, c, true); });
      cv.addEventListener('pointermove', e => { const [x, y, W, H] = pos(e); if (SIMS[cur].pointer && (ptr.down || cur === 'robotica' || cur === 'construcao')) SIMS[cur].pointer(s, x, y, ptr.down, W, H, c, false); });
      cv.addEventListener('pointerup', e => { ptr.down = false; const [x, y, W, H] = pos(e); SIMS[cur].pointer && SIMS[cur].pointer(s, x, y, false, W, H, c, false); });
      let infoT = 0;
      const loop = now => {
        raf = requestAnimationFrame(loop);
        const dt = Math.min(0.05, (now - last) / 1000) * settings.speed; last = now;
        const S = SIMS[cur], r = cv.getBoundingClientRect();
        try { S.step(s, dt, c); S.draw(g, s, r.width, r.height, c); if ((infoT += dt) > 0.15) { infoT = 0; body.querySelector('.sim-info').innerHTML = S.info(s, c); } }
        catch (err) { console.error(err); body.querySelector('.sim-info').innerHTML = `<span class="warn">Erro no simulador: ${esc(err.message)}</span>`; cancelAnimationFrame(raf); }
      };
      load(cur); fit(); raf = requestAnimationFrame(loop);
      return () => { cancelAnimationFrame(raf); ro.disconnect(); };
    },
  });
}
