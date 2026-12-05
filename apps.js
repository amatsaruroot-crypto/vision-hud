/* Aplicativos do VISION OS: Configurações, System Monitor, Security Center (simulado), Calendário, Clima (real),
   Projetos, Calibração das mãos, AI Lab (rede neural real) e Digital Lab (portas lógicas) */
import { $, settings, saveSettings, DEFAULT_SETTINGS, PRESETS, setPrimary, setSecondary, store, esc, emit, on, beep, chime, state, renderer, LOW, clamp } from './ctx.js';
import { openWindow, notify, resetLayouts, listWindows, closeAll } from './wm.js';
import * as PH from './physics.js';

/* ===================== CONFIGURAÇÕES ===================== */
const GESTURE_ACTIONS = [['theme', 'Trocar cor'], ['burst', 'Explosão de energia'], ['menu', 'Abrir menu'], ['ai', 'Abrir VISION AI'], ['home', 'Voltar ao início'], ['charge', 'Carregar energia (soltar = explosão)'], ['none', 'Nada']];
export function openSettings() {
  return openWindow('settings', {
    title: 'CONFIGURAÇÕES', icon: '⚙', w: 440, h: 600,
    content(body) {
      const rng = (k, l, min, max, step, fmt = v => v) => `<label class="sl">${l} <input type="range" data-s="${k}" min="${min}" max="${max}" step="${step}" value="${settings[k]}"><output>${fmt(settings[k])}</output></label>`;
      const gsel = (k, l, opts) => `<label class="sl">${l} <select data-s="${k}">${opts.map(([v, t]) => `<option value="${v}" ${settings[k] === v ? 'selected' : ''}>${t}</option>`).join('')}</select></label>`;
      body.innerHTML = `
        <div class="sub-h">CORES</div>
        <div class="row-ctl"><label>Principal <input type="color" id="sP" value="${settings.primary}"></label><label>Secundária <input type="color" id="sS" value="${settings.secondary}"></label></div>
        <div class="row-ctl">${PRESETS.map(c => `<button class="swatch" data-c="${c}" style="background:${c}" title="${c}"></button>`).join('')}</div>
        <div class="sub-h">EFEITOS E DESEMPENHO</div>
        ${rng('fx', 'Intensidade dos efeitos (brilho)', 0, 2, 0.05)}
        ${rng('speed', 'Velocidade das animações', 0.2, 2.5, 0.05)}
        ${gsel('quality', 'Qualidade gráfica', [['auto', 'Automática'], ['high', 'Alta'], ['low', 'Baixa (aparelhos fracos)']])}
        <div class="small muted">Qualidade atual: ${LOW ? 'baixa' : 'alta'}. Mudar a qualidade vale depois de recarregar a página.</div>
        <label><input type="checkbox" data-s="autoOrbit" ${settings.autoOrbit ? 'checked' : ''}> Câmera em órbita automática no modo cinematográfico</label>
        <div class="sub-h">SOM E VOZ</div>
        <label><input type="checkbox" data-s="sound" ${settings.sound ? 'checked' : ''}> Efeitos sonoros</label>
        ${rng('volume', 'Volume', 0, 1, 0.05)}
        <label><input type="checkbox" data-s="speech" ${settings.speech ? 'checked' : ''}> Respostas em voz do VISION AI</label>
        <div class="sub-h">GESTOS</div>
        ${rng('sens', 'Sensibilidade dos gestos', 0.3, 2.5, 0.05)}
        ${rng('zone', 'Margem da zona de interação', 0, 0.2, 0.01)}
        ${gsel('gThumbs', 'Gesto 👍 joinha', GESTURE_ACTIONS)}
        ${gsel('gFist', 'Gesto ✊ punho', GESTURE_ACTIONS)}
        ${gsel('gTwoOpen', 'Gesto 🖐🖐 duas mãos abertas (segurar)', GESTURE_ACTIONS)}
        <div class="row-ctl"><button class="btn-v" id="sCal">✋ Calibrar mãos</button></div>
        <div class="sub-h">ATALHOS DE TECLADO</div>
        <table class="kv small"><tr><td>M</td><td>Menu</td></tr><tr><td>A</td><td>VISION AI</td></tr><tr><td>V</td><td>Ouvir comandos de voz</td></tr><tr><td>1–5</td><td>Módulos do CORE</td></tr><tr><td>Espaço</td><td>Explosão de energia</td></tr><tr><td>C</td><td>Trocar cor</td></tr><tr><td>R</td><td>Centralizar visão</td></tr><tr><td>H</td><td>Esconder/mostrar painéis</td></tr><tr><td>F</td><td>Tela cheia</td></tr><tr><td>Esc</td><td>Fechar menu</td></tr></table>
        <div class="sub-h">LAYOUT</div>
        <div class="row-ctl"><button class="btn-v" id="sLay">Reorganizar janelas</button><button class="btn-v" id="sDef">Restaurar padrões</button></div>`;
      body.querySelector('#sP').oninput = e => setPrimary(e.target.value);
      body.querySelector('#sS').oninput = e => setSecondary(e.target.value);
      body.querySelectorAll('[data-c]').forEach(b => b.onclick = () => { setPrimary(b.dataset.c); body.querySelector('#sP').value = b.dataset.c; });
      body.querySelectorAll('[data-s]').forEach(el => el.oninput = el.onchange = () => {
        const k = el.dataset.s; settings[k] = el.type === 'checkbox' ? el.checked : el.type === 'range' ? +el.value : el.value;
        if (el.nextElementSibling && el.nextElementSibling.tagName === 'OUTPUT') el.nextElementSibling.textContent = el.value;
        saveSettings(); emit('settings', k);
      });
      body.querySelector('#sCal').onclick = () => openCalibration();
      body.querySelector('#sLay').onclick = () => { resetLayouts(); closeAll(); notify('Layout reorganizado', 'As janelas voltam às posições padrão.', 'ok'); };
      body.querySelector('#sDef').onclick = () => { Object.assign(settings, DEFAULT_SETTINGS); saveSettings(); setPrimary(settings.primary); setSecondary(settings.secondary); emit('settings', '*'); notify('Configurações restauradas', '', 'ok'); };
    },
  });
}

/* ===================== SYSTEM MONITOR (dados reais do navegador) ===================== */
export function openMonitor() {
  return openWindow('monitor', {
    title: 'SYSTEM MONITOR', icon: '📊', w: 380, h: 470,
    content(body) {
      const gl = renderer.getContext(), dbg = gl.getExtension('WEBGL_debug_renderer_info');
      const gpu = dbg ? gl.getParameter(dbg.UNMASKED_RENDERER_WEBGL) : 'não informado pelo navegador';
      body.innerHTML = `<canvas class="mon-graph" height="90"></canvas><table class="kv small" id="monT"></table><div class="small muted">Valores medidos agora no seu navegador.</div>`;
      const cv = body.querySelector('canvas'), g = cv.getContext('2d'), hist = [];
      const tick = () => {
        hist.push(state.fps); if (hist.length > 120) hist.shift();
        const W = cv.width = cv.clientWidth, H = 90; g.clearRect(0, 0, W, H);
        g.strokeStyle = 'rgba(255,255,255,.1)'; [30, 60].forEach(v => { g.beginPath(); g.moveTo(0, H - v / 75 * H); g.lineTo(W, H - v / 75 * H); g.stroke(); });
        g.strokeStyle = settings.primary; g.lineWidth = 2; g.beginPath(); hist.forEach((v, i) => { const x = i / 119 * W, y = H - Math.min(v, 75) / 75 * H; i ? g.lineTo(x, y) : g.moveTo(x, y); }); g.stroke();
        const info = renderer.info, mem = performance.memory;
        body.querySelector('#monT').innerHTML = [
          ['FPS', state.fps], ['Chamadas de desenho', info.render.calls], ['Triângulos', info.render.triangles.toLocaleString('pt-BR')],
          ['Geometrias / texturas', `${info.memory.geometries} / ${info.memory.textures}`],
          ['Memória JS', mem ? `${(mem.usedJSHeapSize / 1048576).toFixed(0)} MB de ${(mem.jsHeapSizeLimit / 1048576).toFixed(0)} MB` : 'não disponível neste navegador'],
          ['Cena', state.sceneTitle || state.scene], ['Janelas abertas', listWindows().length], ['Modo', state.mode],
          ['Câmera', state.camOn ? 'ligada' : 'desligada'], ['Mãos detectadas', state.hands], ['Confiança do rastreamento', state.hands ? Math.round(state.conf * 100) + '%' : '—'],
          ['Qualidade gráfica', LOW ? 'baixa' : 'alta'], ['Resolução', `${innerWidth}×${innerHeight} @${devicePixelRatio}x`], ['Núcleos da CPU', navigator.hardwareConcurrency || '—'], ['GPU', esc(gpu)],
        ].map(([k, v]) => `<tr><td>${k}</td><td>${v}</td></tr>`).join('');
      };
      tick(); const iv = setInterval(tick, 500);
      return () => clearInterval(iv);
    },
  });
}

/* ===================== SECURITY CENTER (demonstração, dados simulados) ===================== */
export function openSecurity() {
  return openWindow('security', {
    title: 'SECURITY CENTER · DEMONSTRAÇÃO', icon: '🛡', w: 560, h: 520,
    content(body) {
      const sensors = [
        { n: 'Temperatura · Sala de servidores', u: '°C', v: 22, min: 18, max: 30, warn: 27 },
        { n: 'Umidade · Depósito', u: '%', v: 48, min: 30, max: 80, warn: 70 },
        { n: 'Energia · Rede principal', u: 'kW', v: 180, min: 120, max: 260, warn: 240 },
        { n: 'Movimento · Corredor B', u: '', v: 0, bool: true },
        { n: 'Porta · Laboratório', u: '', v: 0, bool: true, door: true },
        { n: 'Qualidade do ar (CO₂)', u: 'ppm', v: 620, min: 400, max: 1400, warn: 1000 },
      ];
      const events = store.get('sec:events', []);
      const addEvent = (txt, lvl = 'info') => { events.unshift({ txt, lvl, t: new Date().toLocaleTimeString('pt-BR') }); if (events.length > 40) events.pop(); store.set('sec:events', events); };
      body.innerHTML = `<div class="demo-banner">DEMONSTRAÇÃO — todos os dados são SIMULADOS. Nenhum dispositivo, câmera ou sistema externo está conectado.</div>
        <div class="sec-grid"><div><canvas class="sec-map" width="260" height="200"></canvas><div class="sub-h">INTEGRIDADE</div><div id="secInt"></div></div><div><div class="sub-h">SENSORES</div><div id="secSens"></div></div></div>
        <div class="sub-h">ALERTAS E HISTÓRICO</div><div id="secLog" class="sec-log"></div>`;
      const map = body.querySelector('.sec-map'), g = map.getContext('2d');
      const blips = Array.from({ length: 6 }, () => ({ x: Math.random(), y: Math.random(), vx: (Math.random() - 0.5) * 0.02, vy: (Math.random() - 0.5) * 0.02 }));
      let ang = 0, raf = 0;
      const draw = () => {
        raf = requestAnimationFrame(draw); ang += 0.02;
        const W = 260, H = 200; g.fillStyle = '#020a10'; g.fillRect(0, 0, W, H);
        g.strokeStyle = 'rgba(255,255,255,.08)'; for (let x = 0; x < W; x += 20) { g.beginPath(); g.moveTo(x, 0); g.lineTo(x, H); g.stroke(); } for (let y = 0; y < H; y += 20) { g.beginPath(); g.moveTo(0, y); g.lineTo(W, y); g.stroke(); }
        g.strokeStyle = settings.primary; g.globalAlpha = 0.6; [[20, 20, 90, 70], [130, 20, 110, 60], [20, 110, 100, 70], [140, 100, 100, 80]].forEach(r => g.strokeRect(...r)); g.globalAlpha = 1;
        const cx = W / 2, cy = H / 2, gr = g.createConicGradient ? g.createConicGradient(ang, cx, cy) : null;
        if (gr) { gr.addColorStop(0, settings.primary + '66'); gr.addColorStop(0.12, 'transparent'); gr.addColorStop(1, 'transparent'); g.fillStyle = gr; g.beginPath(); g.arc(cx, cy, 130, 0, 7); g.fill(); }
        blips.forEach(b => { b.x = (b.x + b.vx * 0.05 + 1) % 1; b.y = (b.y + b.vy * 0.05 + 1) % 1; g.fillStyle = settings.secondary; g.beginPath(); g.arc(b.x * W, b.y * H, 3, 0, 7); g.fill(); });
      };
      raf = requestAnimationFrame(draw);
      const tick = () => {
        sensors.forEach(s => {
          if (s.bool) { const before = s.v; s.v = Math.random() < (s.door ? 0.04 : 0.08) ? 1 - s.v : s.v; if (s.v !== before) addEvent(`${s.n}: ${s.door ? (s.v ? 'aberta' : 'fechada') : (s.v ? 'movimento detectado' : 'sem movimento')}`, s.v ? 'warn' : 'info'); }
          else { s.v = clamp(s.v + (Math.random() - 0.5) * (s.max - s.min) * 0.04, s.min, s.max); if (s.v > s.warn && !s.alert) { s.alert = true; addEvent(`ALERTA: ${s.n} em ${s.v.toFixed(0)} ${s.u}`, 'err'); notify('Security Center (simulação)', `${s.n} acima do limite`, 'warn'); } if (s.v < s.warn * 0.95) s.alert = false; }
        });
        body.querySelector('#secSens').innerHTML = sensors.map(s => `<div class="sens ${s.alert ? 'alert' : ''}"><span>${s.n}</span><b>${s.bool ? (s.v ? (s.door ? 'ABERTA' : 'ATIVO') : (s.door ? 'FECHADA' : 'LIVRE')) : s.v.toFixed(s.u === '°C' ? 1 : 0) + ' ' + s.u}</b>${s.bool ? '' : `<i style="width:${(s.v - s.min) / (s.max - s.min) * 100}%"></i>`}</div>`).join('');
        const integ = [['Rede', 99 - Math.random() * 3], ['Firewall', 100], ['Backups', 96 + Math.random() * 3], ['Sensores', 100 - sensors.filter(s => s.alert).length * 12]];
        body.querySelector('#secInt').innerHTML = integ.map(([n, v]) => `<div class="bar-row"><span>${n}</span><div class="bar"><div style="width:${v}%"></div></div><b>${v.toFixed(0)}%</b></div>`).join('');
        body.querySelector('#secLog').innerHTML = events.length ? events.map(e => `<div class="ev ${e.lvl}"><time>${e.t}</time> ${esc(e.txt)}</div>`).join('') : '<div class="muted small">Sem eventos ainda.</div>';
      };
      addEvent('Central de demonstração iniciada'); tick(); const iv = setInterval(tick, 1500);
      return () => { clearInterval(iv); cancelAnimationFrame(raf); };
    },
  });
}

/* ===================== CALENDÁRIO ===================== */
export function openCalendar() {
  return openWindow('calendar', {
    title: 'CALENDÁRIO', icon: '📅', w: 360, h: 430,
    content(body) {
      const notes = store.get('cal:notes', {}); let view = new Date(); view.setDate(1); let selKey = null;
      const key = d => d.toISOString().slice(0, 10);
      const render = () => {
        const y = view.getFullYear(), m = view.getMonth(), first = new Date(y, m, 1).getDay(), days = new Date(y, m + 1, 0).getDate(), today = key(new Date());
        let cells = ''; for (let i = 0; i < first; i++) cells += '<span></span>';
        for (let d = 1; d <= days; d++) { const k = key(new Date(y, m, d, 12)); cells += `<button class="cal-d ${k === today ? 'today' : ''} ${notes[k] ? 'has' : ''} ${k === selKey ? 'sel' : ''}" data-k="${k}">${d}</button>`; }
        body.innerHTML = `<div class="cal-h"><button class="btn-v" id="cPrev">‹</button><b>${view.toLocaleDateString('pt-BR', { month: 'long', year: 'numeric' })}</b><button class="btn-v" id="cNext">›</button></div>
          <div class="cal-w">${['D', 'S', 'T', 'Q', 'Q', 'S', 'S'].map(d => `<span>${d}</span>`).join('')}</div><div class="cal-g">${cells}</div>
          ${selKey ? `<div class="sub-h">ANOTAÇÃO · ${new Date(selKey + 'T12:00').toLocaleDateString('pt-BR')}</div><textarea id="cNote" rows="3">${esc(notes[selKey] || '')}</textarea><button class="btn-v" id="cSave">Salvar</button>` : '<div class="small muted">Toque num dia para escrever uma anotação (fica salva neste navegador).</div>'}`;
        body.querySelector('#cPrev').onclick = () => { view.setMonth(view.getMonth() - 1); render(); };
        body.querySelector('#cNext').onclick = () => { view.setMonth(view.getMonth() + 1); render(); };
        body.querySelectorAll('[data-k]').forEach(b => b.onclick = () => { selKey = b.dataset.k; render(); });
        const sv = body.querySelector('#cSave'); if (sv) sv.onclick = () => { const v = body.querySelector('#cNote').value.trim(); if (v) notes[selKey] = v; else delete notes[selKey]; store.set('cal:notes', notes); notify('Anotação salva', '', 'ok'); render(); };
      };
      render();
    },
  });
}

/* ===================== CLIMA (Open-Meteo, dados reais) ===================== */
const WMO = { 0: ['☀', 'Céu limpo'], 1: ['🌤', 'Poucas nuvens'], 2: ['⛅', 'Parcialmente nublado'], 3: ['☁', 'Nublado'], 45: ['🌫', 'Neblina'], 48: ['🌫', 'Neblina com geada'], 51: ['🌦', 'Garoa fraca'], 53: ['🌦', 'Garoa'], 55: ['🌧', 'Garoa forte'], 61: ['🌧', 'Chuva fraca'], 63: ['🌧', 'Chuva'], 65: ['🌧', 'Chuva forte'], 71: ['🌨', 'Neve fraca'], 73: ['🌨', 'Neve'], 75: ['❄', 'Neve forte'], 80: ['🌦', 'Pancadas fracas'], 81: ['🌧', 'Pancadas de chuva'], 82: ['⛈', 'Pancadas fortes'], 95: ['⛈', 'Trovoadas'], 96: ['⛈', 'Trovoadas com granizo'], 99: ['⛈', 'Trovoadas fortes com granizo'] };
const wmo = c => WMO[c] || ['🌡', 'Condição ' + c];
export const weather = { loc: store.get('weather:loc', null), data: null };
export async function loadWeather(loc = weather.loc) {
  if (!loc) return null;
  const u = `https://api.open-meteo.com/v1/forecast?latitude=${loc.lat}&longitude=${loc.lon}&current=temperature_2m,relative_humidity_2m,apparent_temperature,weather_code,wind_speed_10m&daily=weather_code,temperature_2m_max,temperature_2m_min,precipitation_probability_max&timezone=auto&forecast_days=5`;
  const r = await fetch(u); if (!r.ok) throw new Error('Serviço de clima indisponível');
  weather.data = await r.json(); weather.loc = loc; store.set('weather:loc', loc);
  emit('weather', weather);
  return weather.data;
}
export const weatherChip = () => weather.data ? `${wmo(weather.data.current.weather_code)[0]} ${Math.round(weather.data.current.temperature_2m)}°` : '☁ Clima';
export function openWeather() {
  return openWindow('weather', {
    title: 'PREVISÃO DO TEMPO', icon: '🌦', w: 380, h: 440,
    content(body) {
      const render = (msg = '') => {
        const d = weather.data, L = weather.loc;
        body.innerHTML = `
          <form class="row-ctl" id="wF"><input id="wQ" placeholder="Digite uma cidade" value="${esc(L?.name || '')}"><button class="btn-v primary">Buscar</button><button type="button" class="btn-v" id="wGeo" title="Usar minha localização">📍</button></form>
          ${msg ? `<div class="small warn">${esc(msg)}</div>` : ''}
          ${d ? `<div class="w-now"><span class="w-ico">${wmo(d.current.weather_code)[0]}</span><div><b class="w-t">${Math.round(d.current.temperature_2m)}°C</b><div>${wmo(d.current.weather_code)[1]}</div><div class="small muted">${esc(L.name)}</div></div></div>
          <table class="kv small"><tr><td>Sensação térmica</td><td>${Math.round(d.current.apparent_temperature)}°C</td></tr><tr><td>Umidade</td><td>${d.current.relative_humidity_2m}%</td></tr><tr><td>Vento</td><td>${Math.round(d.current.wind_speed_10m)} km/h</td></tr></table>
          <div class="w-days">${d.daily.time.map((t, i) => `<div><span>${new Date(t + 'T12:00').toLocaleDateString('pt-BR', { weekday: 'short' })}</span><i>${wmo(d.daily.weather_code[i])[0]}</i><b>${Math.round(d.daily.temperature_2m_max[i])}°</b><small>${Math.round(d.daily.temperature_2m_min[i])}°</small><small>${d.daily.precipitation_probability_max?.[i] ?? '–'}%💧</small></div>`).join('')}</div>
          <div class="small muted">Fonte: Open-Meteo · atualizado ${new Date().toLocaleTimeString('pt-BR')}</div>` : '<div class="small muted">Busque uma cidade ou use a sua localização (o navegador pede permissão).</div>'}`;
        body.querySelector('#wF').onsubmit = async e => {
          e.preventDefault(); const q = body.querySelector('#wQ').value.trim(); if (!q) return;
          try {
            const r = await fetch(`https://geocoding-api.open-meteo.com/v1/search?name=${encodeURIComponent(q)}&count=1&language=pt&format=json`);
            const j = await r.json(); const g = j.results && j.results[0];
            if (!g) return render('Cidade não encontrada.');
            await loadWeather({ lat: g.latitude, lon: g.longitude, name: `${g.name}${g.admin1 ? ', ' + g.admin1 : ''}${g.country_code ? ' (' + g.country_code + ')' : ''}` }); render();
          } catch (err) { render('Não foi possível buscar o clima: ' + err.message); }
        };
        body.querySelector('#wGeo').onclick = () => {
          if (!navigator.geolocation) return render('Geolocalização indisponível neste navegador.');
          navigator.geolocation.getCurrentPosition(async p => { try { await loadWeather({ lat: +p.coords.latitude.toFixed(3), lon: +p.coords.longitude.toFixed(3), name: 'Minha localização' }); render(); } catch (err) { render(err.message); } }, () => render('Permissão de localização negada.'));
        };
      };
      render();
      if (weather.loc && !weather.data) loadWeather().then(() => render()).catch(e => render(e.message));
    },
  });
}

/* ===================== PROJETOS ===================== */
export function openProjects(getSnapshot, applySnapshot) {
  return openWindow('projects', {
    title: 'ARQUIVOS E PROJETOS', icon: '🗂', w: 440, h: 520,
    content(body) {
      const list = () => store.get('projects', []);
      const save = l => store.set('projects', l);
      const render = () => {
        const L = list(), cols = [...new Set(L.map(p => p.collection).filter(Boolean))];
        body.innerHTML = `
          <div class="sub-h">SALVAR CENA ATUAL</div>
          <div class="row-ctl"><input id="pjN" placeholder="Nome do projeto"><input id="pjC" placeholder="Coleção (opcional)" list="pjCols"><datalist id="pjCols">${cols.map(c => `<option>${esc(c)}</option>`).join('')}</datalist><button class="btn-v primary" id="pjSave">Salvar</button></div>
          <div class="small muted">Guarda a cena, o módulo, as cores, o modo, as janelas abertas e as escolhas de robôs, garagem e avatar. Fica salvo neste navegador.</div>
          <div class="sub-h">PROJETOS (${L.length})</div>
          <div class="pj-list">${L.length ? L.map((p, i) => `<div class="pj"><div><b>${esc(p.name)}</b>${p.collection ? `<span class="badge">${esc(p.collection)}</span>` : ''}<div class="small muted">${new Date(p.t).toLocaleString('pt-BR')} · ${esc(p.snap.sceneTitle || p.snap.scene)}</div></div><div class="row-ctl"><button class="btn-v" data-open="${i}">Abrir</button><button class="btn-v" data-exp="${i}">Exportar</button><button class="btn-v" data-del="${i}">×</button></div></div>`).join('') : '<div class="muted small">Nenhum projeto salvo ainda.</div>'}</div>
          <div class="sub-h">IMPORTAR / EXPORTAR</div>
          <div class="row-ctl"><label class="btn-v file">📂 Importar projeto (.json)<input type="file" id="pjImp" accept=".json,application/json" hidden></label>${'showSaveFilePicker' in window ? '<button class="btn-v" id="pjDisk">💾 Salvar todos numa pasta do computador</button>' : ''}</div>
          <div class="small muted">Para abrir modelos 3D (.glb), use o Hologram Studio.</div>`;
        body.querySelector('#pjSave').onclick = () => { const n = body.querySelector('#pjN').value.trim() || 'Projeto ' + (list().length + 1); const L2 = list(); L2.unshift({ name: n, collection: body.querySelector('#pjC').value.trim(), t: Date.now(), snap: getSnapshot() }); save(L2); notify('Projeto salvo', n, 'ok'); render(); };
        body.querySelectorAll('[data-open]').forEach(b => b.onclick = () => { applySnapshot(list()[+b.dataset.open].snap); notify('Projeto aberto', list()[+b.dataset.open].name, 'ok'); });
        body.querySelectorAll('[data-del]').forEach(b => b.onclick = () => { const L2 = list(); L2.splice(+b.dataset.del, 1); save(L2); render(); });
        body.querySelectorAll('[data-exp]').forEach(b => b.onclick = () => download(list()[+b.dataset.exp]));
        body.querySelector('#pjImp').onchange = e => { const f = e.target.files[0]; if (!f) return; f.text().then(t => { const p = JSON.parse(t); const arr = Array.isArray(p) ? p : [p]; const ok = arr.filter(x => x && x.snap && x.name); save([...ok, ...list()]); notify('Importado', `${ok.length} projeto(s)`, 'ok'); render(); }).catch(() => notify('Arquivo inválido', 'Use um .json exportado pelo VISION.', 'err')); };
        const dk = body.querySelector('#pjDisk');
        if (dk) dk.onclick = async () => { try { const h = await window.showSaveFilePicker({ suggestedName: 'vision-projetos.json', types: [{ description: 'JSON', accept: { 'application/json': ['.json'] } }] }); const w = await h.createWritable(); await w.write(JSON.stringify(list(), null, 2)); await w.close(); notify('Salvo no computador', h.name, 'ok'); } catch (e) { if (e.name !== 'AbortError') notify('Não foi possível salvar', e.message, 'err'); } };
      };
      const download = p => { const a = document.createElement('a'); a.href = URL.createObjectURL(new Blob([JSON.stringify(p, null, 2)], { type: 'application/json' })); a.download = (p.name || 'projeto').replace(/[^\w\- ]+/g, '').trim().replace(/\s+/g, '-') + '.vision.json'; a.click(); setTimeout(() => URL.revokeObjectURL(a.href), 1000); };
      render();
    },
  });
}

/* ===================== CALIBRAÇÃO DAS MÃOS ===================== */
export const calib = { active: false, samples: { open: [], pinch: [] }, phase: null };
export function openCalibration() {
  return openWindow('calibration', {
    title: 'CALIBRAÇÃO DAS MÃOS', icon: '✋', w: 380, h: 380,
    content(body) {
      let timer = 0;
      const render = msg => {
        body.innerHTML = `<p class="small">A calibração mede a abertura da sua pinça para ajustar quando o VISION entende "pinça" e "soltar". Ligue a câmera antes.</p>
          <div class="cal-step">${msg || 'Pronto para começar.'}</div><div class="bar"><div id="calBar"></div></div>
          <table class="kv small"><tr><td>Entrar em pinça abaixo de</td><td>${settings.pinchIn.toFixed(2)}</td></tr><tr><td>Sair da pinça acima de</td><td>${settings.pinchOut.toFixed(2)}</td></tr><tr><td>Leitura atual</td><td id="calNow">—</td></tr></table>
          <div class="row-ctl"><button class="btn-v primary" id="calGo" ${state.camOn ? '' : 'disabled'}>Iniciar calibração</button><button class="btn-v" id="calReset">Valores padrão</button></div>
          ${state.camOn ? '' : '<div class="warn small">Ligue a câmera (botão 📷 no topo) para calibrar.</div>'}`;
        body.querySelector('#calReset').onclick = () => { settings.pinchIn = 0.32; settings.pinchOut = 0.45; saveSettings(); render('Valores padrão restaurados.'); };
        body.querySelector('#calGo').onclick = () => run();
      };
      const run = () => {
        calib.samples = { open: [], pinch: [] }; calib.active = true; calib.phase = 'open';
        render('1/2 · Mostre a mão ABERTA, com o polegar e o indicador bem afastados (3 s)...');
        let t = 0; clearInterval(timer);
        timer = setInterval(() => {
          t += 0.1; const bar = body.querySelector('#calBar'); if (bar) bar.style.width = (t % 3) / 3 * 100 + '%';
          if (t >= 3 && calib.phase === 'open') { calib.phase = 'pinch'; render('2/2 · Agora faça a PINÇA, encostando o polegar no indicador (3 s)...'); }
          if (t >= 6) {
            clearInterval(timer); calib.active = false; calib.phase = null;
            const med = a => a.length ? a.slice().sort((x, y) => x - y)[Math.floor(a.length / 2)] : null;
            const o = med(calib.samples.open), p = med(calib.samples.pinch);
            if (o == null || p == null || o <= p) { render('Não detectei a mão nas duas etapas. Tente de novo com boa iluminação.'); return; }
            settings.pinchIn = +(p + (o - p) * 0.3).toFixed(3); settings.pinchOut = +(p + (o - p) * 0.5).toFixed(3); saveSettings();
            chime(); render(`Calibrado! Aberta ≈ ${o.toFixed(2)}, pinça ≈ ${p.toFixed(2)}.`);
          }
        }, 100);
      };
      render();
      const h = e => { const el = body.querySelector('#calNow'); if (el) el.textContent = e.detail.toFixed(3); };
      window.addEventListener('vision:pinchraw', h);
      return () => { clearInterval(timer); calib.active = false; window.removeEventListener('vision:pinchraw', h); };
    },
  });
}

/* ===================== AI LAB (rede neural treinando de verdade) ===================== */
export function openAILab() {
  return openWindow('ailab', {
    title: 'AI LAB · REDE NEURAL', icon: '🧠', w: 640, h: 520,
    content(body) {
      let kind = 'espiral', net = PH.makeMLP(10, 5), data = PH.dataset(kind, 240), lr = 0.05, epoch = 0, losses = [], running = true, raf = 0;
      body.innerHTML = `<div class="ailab"><canvas class="nn-field" width="260" height="260"></canvas><canvas class="nn-net" width="320" height="260"></canvas></div>
        <div class="row-ctl"><label class="sl">Conjunto de dados <select id="nnD"><option value="espiral">Espiral</option><option value="circulos">Círculos</option><option value="xor">XOR</option></select></label>
        <label class="sl">Taxa de aprendizado <input type="range" id="nnLr" min="0.005" max="0.2" step="0.005" value="0.05"><output>0.05</output></label></div>
        <div class="row-ctl"><button class="btn-v" id="nnRun">⏸ Pausar</button><button class="btn-v" id="nnReset">↺ Reiniciar pesos</button></div>
        <canvas class="nn-loss" height="70"></canvas><div class="small" id="nnInfo"></div>
        <div class="small muted">Rede 2→10→10→1 (tanh + sigmoide) treinada com gradiente descendente aqui no seu navegador. As cores mostram a região que a rede classifica como cada classe.</div>`;
      const f = body.querySelector('.nn-field').getContext('2d'), n = body.querySelector('.nn-net').getContext('2d'), lc = body.querySelector('.nn-loss'), l = lc.getContext('2d');
      const reset = () => { net = PH.makeMLP(10, Math.floor(Math.random() * 1000) + 1); epoch = 0; losses = []; };
      body.querySelector('#nnD').onchange = e => { kind = e.target.value; data = PH.dataset(kind, 240, Math.floor(Math.random() * 99) + 1); reset(); };
      body.querySelector('#nnLr').oninput = e => { lr = +e.target.value; e.target.nextElementSibling.textContent = lr; };
      body.querySelector('#nnRun').onclick = e => { running = !running; e.target.textContent = running ? '⏸ Pausar' : '▶ Treinar'; };
      body.querySelector('#nnReset').onclick = reset;
      const hex = h => [parseInt(h.slice(1, 3), 16), parseInt(h.slice(3, 5), 16), parseInt(h.slice(5, 7), 16)];
      const img = f.createImageData(52, 52), tmp = document.createElement('canvas'); tmp.width = tmp.height = 52;
      const loop = () => {
        raf = requestAnimationFrame(loop);
        if (running) { for (let k = 0; k < 3; k++) { losses.push(PH.mlpTrain(net, data, lr)); epoch++; } if (losses.length > 300) losses.splice(0, losses.length - 300); }
        const A = hex(settings.primary), B = hex(settings.secondary);
        for (let y = 0; y < 52; y++) for (let x = 0; x < 52; x++) { const o = PH.mlpForward(net, x / 26 - 1, y / 26 - 1).o, i = (y * 52 + x) * 4; img.data[i] = A[0] * o + B[0] * (1 - o); img.data[i + 1] = A[1] * o + B[1] * (1 - o); img.data[i + 2] = A[2] * o + B[2] * (1 - o); img.data[i + 3] = 110; }
        f.clearRect(0, 0, 260, 260); tmp.getContext('2d').putImageData(img, 0, 0); f.imageSmoothingEnabled = true; f.drawImage(tmp, 0, 0, 260, 260);
        let correct = 0;
        data.forEach(([x, y, t]) => { const o = PH.mlpForward(net, x, y).o; if ((o > 0.5) === !!t) correct++; f.fillStyle = t ? settings.primary : settings.secondary; f.strokeStyle = '#000'; f.beginPath(); f.arc((x + 1) * 130, (y + 1) * 130, 3.5, 0, 7); f.fill(); f.stroke(); });
        // diagrama da rede
        n.clearRect(0, 0, 320, 260); const layers = [2, 10, 10, 1], X = i => 30 + i * 86, Y = (j, c) => 130 + (j - (c - 1) / 2) * 23;
        const Ws = [net.W1, net.W2, [net.W3]];
        for (let L = 0; L < 3; L++) for (let j = 0; j < layers[L + 1]; j++) for (let i = 0; i < layers[L]; i++) { const w = Ws[L][j][i]; n.strokeStyle = w > 0 ? settings.primary : settings.secondary; n.globalAlpha = Math.min(1, Math.abs(w) * 0.6); n.lineWidth = Math.min(3, Math.abs(w) * 1.5); n.beginPath(); n.moveTo(X(L), Y(i, layers[L])); n.lineTo(X(L + 1), Y(j, layers[L + 1])); n.stroke(); }
        n.globalAlpha = 1; layers.forEach((c, L) => { for (let j = 0; j < c; j++) { n.fillStyle = '#e8f4ff'; n.beginPath(); n.arc(X(L), Y(j, c), 6, 0, 7); n.fill(); } });
        const W = lc.width = lc.clientWidth; l.clearRect(0, 0, W, 70); const mx = Math.max(...losses, 0.01); l.strokeStyle = settings.primary; l.beginPath(); losses.forEach((v, i) => { const x = i / 299 * W, y = 66 - v / mx * 60; i ? l.lineTo(x, y) : l.moveTo(x, y); }); l.stroke();
        body.querySelector('#nnInfo').textContent = `Época ${epoch} · Perda ${(losses[losses.length - 1] || 0).toFixed(4)} · Acurácia ${(correct / data.length * 100).toFixed(1)}%`;
      };
      raf = requestAnimationFrame(loop);
      return () => cancelAnimationFrame(raf);
    },
  });
}

/* ===================== DIGITAL LAB (portas lógicas e contador binário) ===================== */
export function openDigital() {
  return openWindow('digital', {
    title: 'DIGITAL LAB · CIRCUITOS LÓGICOS', icon: '💡', w: 480, h: 520,
    content(body) {
      const st = { A: 0, B: 0, C: 0, count: 0, clock: false };
      const led = v => `<i class="led ${v ? 'on' : ''}"></i>`;
      const render = () => {
        const ha = PH.halfAdder(st.A, st.B), fa = PH.fullAdder(st.A, st.B, st.C);
        body.innerHTML = `
          <div class="row-ctl">${['A', 'B', 'C'].map(k => `<button class="btn-v ${st[k] ? 'primary' : ''}" data-in="${k}">Entrada ${k}: ${st[k]}</button>`).join('')}</div>
          <div class="sub-h">PORTAS LÓGICAS (A, B)</div>
          <div class="gates">${Object.entries(PH.GATES).map(([n, fn]) => `<div class="gate"><b>${n}</b>${led(fn(st.A, st.B))}<small>${fn(st.A, st.B)}</small></div>`).join('')}<div class="gate"><b>NOT A</b>${led(1 - st.A)}<small>${1 - st.A}</small></div></div>
          <div class="sub-h">SOMADORES</div>
          <table class="kv small"><tr><td>Meio somador (A+B)</td><td>soma ${led(ha.sum)} vai-um ${led(ha.carry)}</td></tr><tr><td>Somador completo (A+B+C)</td><td>soma ${led(fa.sum)} vai-um ${led(fa.carry)} = ${fa.carry * 2 + fa.sum} em decimal</td></tr></table>
          <div class="sub-h">CONTADOR BINÁRIO DE 8 BITS</div>
          <div class="bits">${[...Array(8)].map((_, i) => { const b = (st.count >> (7 - i)) & 1; return `<div>${led(b)}<small>${b}</small></div>`; }).join('')}</div>
          <div class="small">Decimal: <b>${st.count}</b> · Hexadecimal: <b>0x${st.count.toString(16).toUpperCase().padStart(2, '0')}</b></div>
          <div class="row-ctl"><button class="btn-v" id="dgStep">+1 pulso</button><button class="btn-v" id="dgClk">${st.clock ? '⏸ Parar clock' : '▶ Clock automático'}</button><button class="btn-v" id="dgClr">Zerar</button></div>
          <div class="sub-h">TABELA-VERDADE</div>
          <table class="kv small tt"><tr><th>A</th><th>B</th><th>AND</th><th>OR</th><th>XOR</th><th>NAND</th></tr>${[[0, 0], [0, 1], [1, 0], [1, 1]].map(([a, b]) => `<tr class="${a === st.A && b === st.B ? 'hl' : ''}"><td>${a}</td><td>${b}</td><td>${a & b}</td><td>${a | b}</td><td>${a ^ b}</td><td>${1 - (a & b)}</td></tr>`).join('')}</table>`;
        body.querySelectorAll('[data-in]').forEach(b => b.onclick = () => { st[b.dataset.in] ^= 1; beep(st[b.dataset.in] ? 900 : 500, 0.04, 'square', 0.03); render(); });
        body.querySelector('#dgStep').onclick = () => { st.count = (st.count + 1) & 255; render(); };
        body.querySelector('#dgClk').onclick = () => { st.clock = !st.clock; render(); };
        body.querySelector('#dgClr').onclick = () => { st.count = 0; render(); };
      };
      render();
      const iv = setInterval(() => { if (st.clock) { st.count = (st.count + 1) & 255; render(); } }, 400);
      return () => clearInterval(iv);
    },
  });
}
