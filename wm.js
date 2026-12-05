/* VISION OS · gerenciador de janelas, barra de tarefas e notificações */
import { $, emit, beep, store, clamp, esc } from './ctx.js';

const desktop = $('desktop');
const wins = new Map();
let z = 60;

export const isOpen = id => wins.has(id);
export const getWindow = id => wins.get(id);
export const listWindows = () => [...wins.values()].map(w => ({ id: w.id, min: w.min }));

function focus(w) {
  w.el.style.zIndex = ++z;
  wins.forEach(o => o.el.classList.toggle('focused', o === w));
}

/** Abre (ou traz para frente) uma janela. content(body, win) pode devolver uma função de limpeza. */
export function openWindow(id, opts = {}) {
  if (wins.has(id)) {
    const w = wins.get(id);
    if (w.min) restore(w);
    focus(w);
    if (opts.title) w.el.querySelector('.win-name').textContent = opts.title;
    return w;
  }
  const W = Math.min(opts.w || 420, innerWidth - 20), H = Math.min(opts.h || 320, innerHeight - 110);
  const saved = store.get('win:' + id, null);
  const n = wins.size % 6;
  const x = clamp(saved?.x ?? opts.x ?? innerWidth / 2 - W / 2 + n * 26, 4, Math.max(4, innerWidth - 120));
  const y = clamp(saved?.y ?? opts.y ?? 80 + n * 26, 50, Math.max(50, innerHeight - 120));

  const el = document.createElement('div');
  el.className = 'win';
  el.dataset.id = id;
  el.style.cssText = `left:${x}px;top:${y}px;width:${saved?.w ?? W}px;height:${saved?.h ?? H}px`;
  el.innerHTML = `
    <div class="win-title"><span class="win-ico">${opts.icon || '◈'}</span><span class="win-name">${esc(opts.title || id)}</span>
      <div class="win-btns"><button data-a="min" title="Minimizar">–</button><button data-a="max" title="Maximizar">□</button><button data-a="close" title="Fechar">×</button></div>
    </div>
    <div class="win-body"></div><div class="win-resize" title="Redimensionar"></div>`;
  desktop.appendChild(el);

  const w = { id, el, body: el.querySelector('.win-body'), opts, cleanup: null, min: false, max: false };
  wins.set(id, w);

  const title = el.querySelector('.win-title');
  title.addEventListener('pointerdown', e => {
    if (e.target.closest('button')) return;
    drag.start(w, e.clientX, e.clientY, 'move');
    title.setPointerCapture(e.pointerId);
  });
  title.addEventListener('pointermove', e => drag.move(e.clientX, e.clientY));
  title.addEventListener('pointerup', () => drag.end());
  title.addEventListener('dblclick', e => { if (!e.target.closest('button')) toggleMax(w); });

  const rs = el.querySelector('.win-resize');
  rs.addEventListener('pointerdown', e => { drag.start(w, e.clientX, e.clientY, 'resize'); rs.setPointerCapture(e.pointerId); e.stopPropagation(); });
  rs.addEventListener('pointermove', e => drag.move(e.clientX, e.clientY));
  rs.addEventListener('pointerup', () => drag.end());

  el.addEventListener('pointerdown', () => focus(w));
  el.querySelectorAll('.win-btns button').forEach(b => b.onclick = () => {
    const a = b.dataset.a;
    if (a === 'close') closeWindow(id); else if (a === 'min') minimize(w); else toggleMax(w);
  });

  focus(w);
  requestAnimationFrame(() => el.classList.add('open'));
  try { w.cleanup = opts.content ? (opts.content(w.body, w) || null) : null; }
  catch (err) { console.error(err); w.body.innerHTML = `<div class="err">Erro ao abrir este módulo: ${esc(err.message)}</div>`; }
  renderTaskbar();
  beep(700, 0.05, 'triangle', 0.03);
  emit('winopen', id);
  return w;
}

export function closeWindow(id) {
  const w = wins.get(id); if (!w) return;
  try { w.cleanup && w.cleanup(); } catch (e) { console.error(e); }
  w.el.remove(); wins.delete(id); renderTaskbar();
  beep(420, 0.05, 'triangle', 0.03);
  emit('winclose', id);
}
export function closeAll() { [...wins.keys()].forEach(closeWindow); }

function minimize(w) { w.min = true; w.el.classList.add('min'); renderTaskbar(); }
function restore(w) { w.min = false; w.el.classList.remove('min'); focus(w); renderTaskbar(); }
function toggleMax(w) { w.max = !w.max; w.el.classList.toggle('max', w.max); emit('winresize', w.id); }

/** Arrastar/redimensionar — usado pelo mouse e pela mão */
export const drag = {
  w: null, mode: null, sx: 0, sy: 0, ox: 0, oy: 0, ow: 0, oh: 0,
  start(w, x, y, mode = 'move') {
    if (w.max) return;
    this.w = w; this.mode = mode; this.sx = x; this.sy = y;
    const r = w.el.getBoundingClientRect();
    this.ox = r.left; this.oy = r.top; this.ow = r.width; this.oh = r.height;
    w.el.classList.add('dragging'); focus(w);
  },
  move(x, y) {
    const w = this.w; if (!w) return;
    const dx = x - this.sx, dy = y - this.sy;
    if (this.mode === 'move') {
      w.el.style.left = clamp(this.ox + dx, -this.ow + 80, innerWidth - 80) + 'px';
      w.el.style.top = clamp(this.oy + dy, 46, innerHeight - 40) + 'px';
    } else {
      w.el.style.width = Math.max(260, this.ow + dx) + 'px';
      w.el.style.height = Math.max(160, this.oh + dy) + 'px';
      emit('winresize', w.id);
    }
  },
  end() {
    const w = this.w; if (!w) return;
    w.el.classList.remove('dragging');
    const r = w.el.getBoundingClientRect();
    store.set('win:' + w.id, { x: Math.round(r.left), y: Math.round(r.top), w: Math.round(r.width), h: Math.round(r.height) });
    this.w = null;
  },
};
export const windowFromElement = el => { const d = el?.closest?.('.win'); return d ? wins.get(d.dataset.id) : null; };
export function resetLayouts() { Object.keys(localStorage).filter(k => k.startsWith('vision4:win:')).forEach(k => localStorage.removeItem(k)); }

/* ---------- barra de tarefas ---------- */
let pinned = [];
export function setPinned(items) { pinned = items; renderTaskbar(); }
function renderTaskbar() {
  const tb = $('taskbar'); if (!tb) return;
  tb.innerHTML = '';
  const pins = document.createElement('div'); pins.className = 'tb-pins';
  pinned.forEach(p => {
    const b = document.createElement('button'); b.className = 'tb-pin'; b.title = p.label;
    b.innerHTML = `<i>${p.icon}</i><span>${esc(p.label)}</span>`;
    b.onclick = () => emit('open', p.id);
    pins.appendChild(b);
  });
  tb.appendChild(pins);
  const open = document.createElement('div'); open.className = 'tb-open';
  wins.forEach(w => {
    const b = document.createElement('button'); b.className = 'tb-win' + (w.min ? ' min' : '');
    b.innerHTML = `${w.opts.icon || '◈'} ${esc((w.opts.title || w.id).slice(0, 22))}`;
    b.onclick = () => { if (w.min) restore(w); else focus(w); };
    open.appendChild(b);
  });
  tb.appendChild(open);
}

/* ---------- notificações ---------- */
const notifs = [];
let unread = 0;
export function notify(title, text = '', type = 'info') {
  const n = { title, text, type, t: new Date() };
  notifs.unshift(n); if (notifs.length > 80) notifs.pop();
  unread++;
  const t = document.createElement('div');
  t.className = 'toast ' + type;
  t.innerHTML = `<b>${esc(title)}</b>${text ? `<span>${esc(text)}</span>` : ''}`;
  $('toasts').appendChild(t);
  requestAnimationFrame(() => t.classList.add('show'));
  setTimeout(() => { t.classList.remove('show'); setTimeout(() => t.remove(), 400); }, 4200);
  renderNotifs();
}
function renderNotifs() {
  $('bellCount').textContent = unread > 99 ? '99+' : unread;
  $('bellCount').style.display = unread ? '' : 'none';
  $('notifList').innerHTML = notifs.length ? notifs.map(n =>
    `<div class="nf ${n.type}"><b>${esc(n.title)}</b><span>${esc(n.text)}</span><time>${n.t.toLocaleTimeString('pt-BR')}</time></div>`).join('')
    : '<div class="nf-empty">Nenhuma notificação.</div>';
}
export function toggleNotifs(force) {
  const p = $('notifPanel'), open = force ?? !p.classList.contains('open');
  p.classList.toggle('open', open);
  if (open) { unread = 0; renderNotifs(); }
}
export function clearNotifs() { notifs.length = 0; unread = 0; renderNotifs(); }

/* ---------- janela de informações (objetos 3D) ---------- */
export function showInfo(title, html, icon = 'ⓘ') {
  const w = openWindow('info', { title: 'INFO · ' + title, icon, w: 360, h: 340, x: innerWidth - 390, y: 120 });
  w.el.querySelector('.win-name').textContent = 'INFO · ' + title;
  w.body.innerHTML = html;
  return w;
}

/* ---------- utilitário para montar formulários de janelas ---------- */
export function h(html) { const d = document.createElement('div'); d.innerHTML = html.trim(); return d.firstElementChild; }
