/* VISION AI · assistente com comandos, tarefas, memória de sessão, voz (entrada e saída) e backend seguro opcional */
import { $, settings, saveSettings, store, esc, emit, on, beep, chime, state } from './ctx.js';
import { openWindow, notify, isOpen, getWindow } from './wm.js';
import { parse, hasWake, HELP } from './intents.js';

export const AI = {
  backend: null,              // null = ainda não verificado, false = modo demonstração, true = IA real conectada
  history: settings.memory ? store.get('ai:history', []) : [],
  tasks: store.get('ai:tasks', []),
  describe: () => 'Estou no VISION OS.',
  labels: {},
  thinking: false, speaking: false,
};

export async function checkBackend() {
  try {
    const r = await fetch('/api/vision-ai', { method: 'GET', headers: { accept: 'application/json' } });
    const j = r.ok ? await r.json() : null;
    AI.backend = !!(j && j.configured);
  } catch (e) { AI.backend = false; }
  emit('aibackend', AI.backend);
  return AI.backend;
}

const saveHist = () => { if (settings.memory) store.set('ai:history', AI.history.slice(-60)); };
const saveTasks = () => store.set('ai:tasks', AI.tasks);
function push(role, content) { AI.history.push({ role, content, t: Date.now() }); saveHist(); emit('aimsg'); }

/* ---------- respostas locais (modo demonstração) ---------- */
function demoReply(t) {
  if (/^(oi|ola|bom dia|boa tarde|boa noite|e ai|hey)\b/.test(t)) return 'Olá! Eu sou o VISION AI. Posso abrir módulos, controlar o sistema, explicar o que está na tela e anotar tarefas. Diga "ajuda" para ver exemplos.';
  if (/(quem (e|eh) voce|o que (e|eh) voce|quem te criou|criador)/.test(t)) return 'Sou o assistente do VISION 4.0 — GOD MODE, criado por Mr. Robot. Neste momento estou no modo demonstração.';
  if (/(codigo|programa|javascript|python|html|css|funcao|bug|erro no)/.test(t)) return 'Assistente de programação (modo demonstração): divida o problema em partes pequenas, teste cada uma e leia a mensagem de erro de cima para baixo. Para gerar e revisar código de verdade, conecte uma IA real no backend (veja o README do projeto).';
  if (/(pesquis|estudar|aprender|resumo|explicar sobre)/.test(t)) return 'Assistente de pesquisa (modo demonstração): posso abrir os laboratórios e simuladores para você estudar na prática, por exemplo "abrir laboratório de física" ou "abrir dupla fenda". Respostas abertas sobre qualquer assunto exigem a IA real conectada.';
  if (/(obrigad|valeu)/.test(t)) return 'Disponha! 🙂';
  return 'Estou no modo demonstração, sem uma IA real conectada, então não consigo responder perguntas abertas. Consigo executar comandos do sistema: diga "ajuda" para ver exemplos. Para respostas completas, o dono do site precisa configurar a chave da API no backend seguro.';
}

async function realReply(text) {
  const messages = AI.history.slice(-12).map(m => ({ role: m.role, content: m.content }));
  const r = await fetch('/api/vision-ai', { method: 'POST', headers: { 'content-type': 'application/json' }, body: JSON.stringify({ messages, context: AI.describe() }) });
  const j = await r.json().catch(() => ({}));
  if (!r.ok) throw new Error(j.error || 'Falha no backend de IA');
  return j.reply || '(resposta vazia)';
}

/** Processa um comando ou pergunta (texto digitado ou voz). Devolve a resposta. */
export async function handle(text, { voice = false } = {}) {
  text = String(text || '').trim(); if (!text) return '';
  push('user', text);
  const it = parse(text, settings.aliases);
  let reply = '';
  const label = id => AI.labels[id] || id;
  switch (it.type) {
    case 'open': emit('open', it.target); reply = `Abrindo ${label(it.target)}.`; break;
    case 'mode': emit('mode', it.mode); reply = `Modo ${label('mode:' + it.mode)} ativado.`; break;
    case 'theme': emit('themeset', it.color); reply = it.name ? `Cor do sistema: ${it.name}.` : 'Trocando a cor do sistema.'; break;
    case 'home': emit('open', 'core:0'); emit('resetview'); reply = 'Voltando ao início.'; break;
    case 'burst': emit('cmd', it); reply = 'Liberando energia!'; break;
    case 'reset': emit('resetview'); reply = 'Visão centralizada.'; break;
    case 'fullscreen': emit('cmd', it); reply = 'Alternando tela cheia.'; break;
    case 'closeall': emit('cmd', it); reply = 'Fechando todas as janelas.'; break;
    case 'camera': emit('cmd', it); reply = it.on ? 'Ligando a câmera para os gestos.' : 'Câmera desligada.'; break;
    case 'menu': emit('cmd', it); reply = 'Menu aberto.'; break;
    case 'time': reply = `Agora são ${new Date().toLocaleTimeString('pt-BR', { hour: '2-digit', minute: '2-digit' })}.`; break;
    case 'date': reply = `Hoje é ${new Date().toLocaleDateString('pt-BR', { weekday: 'long', day: 'numeric', month: 'long', year: 'numeric' })}.`; break;
    case 'explain': reply = AI.describe(); break;
    case 'task': AI.tasks.push({ text: it.text, done: false, t: Date.now() }); saveTasks(); emit('tasks'); reply = `Tarefa anotada: "${it.text}".`; break;
    case 'tasks': { const open = AI.tasks.filter(x => !x.done); reply = open.length ? `Você tem ${open.length} tarefa(s): ${open.map(x => x.text).join('; ')}.` : 'Nenhuma tarefa pendente.'; break; }
    case 'help': reply = 'Exemplos de comandos: ' + HELP.join(', ') + '.'; break;
    case 'chat':
      if (AI.backend) {
        AI.thinking = true; emit('aithinking', true);
        try { reply = await realReply(text); } catch (e) { reply = 'Não consegui falar com a IA agora (' + e.message + '). Comandos do sistema continuam funcionando.'; }
        AI.thinking = false; emit('aithinking', false);
      } else reply = demoReply(it.text);
      break;
    default: reply = 'Não entendi. Diga "ajuda" para ver exemplos.';
  }
  push('assistant', reply);
  if (settings.speech && (voice || isOpen('ai'))) speak(reply);
  if (voice && !isOpen('ai')) notify('VISION AI', reply);
  return reply;
}

/* ---------- voz: saída ---------- */
let ptVoice = null;
function pickVoice() { const vs = speechSynthesis.getVoices(); ptVoice = vs.find(v => /pt-BR/i.test(v.lang)) || vs.find(v => /^pt/i.test(v.lang)) || null; }
if ('speechSynthesis' in window) { pickVoice(); speechSynthesis.onvoiceschanged = pickVoice; }
export function speak(text) {
  if (!('speechSynthesis' in window) || !settings.speech) return;
  try {
    speechSynthesis.cancel();
    const u = new SpeechSynthesisUtterance(String(text).replace(/[*_#`]/g, '').slice(0, 400));
    u.lang = 'pt-BR'; if (ptVoice) u.voice = ptVoice; u.rate = 1.05; u.volume = Math.min(1, settings.volume * 2);
    u.onstart = () => { AI.speaking = true; }; u.onend = u.onerror = () => { AI.speaking = false; };
    speechSynthesis.speak(u);
  } catch (e) {}
}

/* ---------- voz: entrada (Web Speech API) ---------- */
const SR = window.SpeechRecognition || window.webkitSpeechRecognition;
export const voice = { supported: !!SR, listening: false, last: '' };
let rec = null;
export function toggleVoice(force) {
  const want = force ?? !voice.listening;
  if (!SR) { notify('Voz indisponível', 'Este navegador não tem reconhecimento de voz. Use o Chrome ou o Edge.', 'warn'); return false; }
  if (!want) { voice.listening = false; try { rec && rec.stop(); } catch (e) {} emit('voice', false); return false; }
  rec = new SR(); rec.lang = 'pt-BR'; rec.continuous = true; rec.interimResults = false; rec.maxAlternatives = 1;
  rec.onresult = e => {
    const t = e.results[e.results.length - 1][0].transcript.trim();
    voice.last = t; emit('heard', t);
    if (settings.wake && !hasWake(t)) return;
    beep(1200, 0.05, 'triangle', 0.04);
    handle(t, { voice: true });
  };
  rec.onerror = e => {
    if (e.error === 'not-allowed' || e.error === 'service-not-allowed') { voice.listening = false; emit('voice', false); notify('Microfone bloqueado', 'Libere o microfone nas configurações do navegador.', 'err'); }
  };
  rec.onend = () => { if (voice.listening) { try { rec.start(); } catch (e) {} } };
  try { rec.start(); voice.listening = true; emit('voice', true); notify('Comandos de voz ativos', settings.wake ? 'Comece com "VISION, ..." (ex.: "VISION, abrir cidade").' : 'Fale um comando.', 'ok'); chime(); }
  catch (e) { voice.listening = false; emit('voice', false); }
  return voice.listening;
}

/* ---------- janela: VISION AI ---------- */
export function openAI() {
  return openWindow('ai', {
    title: 'VISION AI', icon: '◎', w: 440, h: 580, x: innerWidth - 470, y: 70,
    content(body) {
      body.classList.add('ai-body');
      body.innerHTML = `
        <div class="ai-head"><canvas class="ai-orb" width="120" height="120"></canvas>
          <div><div class="ai-mode"></div><div class="small muted">Comandos, explicações, tarefas e voz em português.</div>
          <div class="row-ctl"><label><input type="checkbox" id="aiMem" ${settings.memory ? 'checked' : ''}> Memória da sessão</label><label><input type="checkbox" id="aiSpk" ${settings.speech ? 'checked' : ''}> Responder em voz</label></div></div></div>
        <div class="ai-log"></div>
        <form class="ai-form"><button type="button" class="btn-v" id="aiMic" title="Falar">🎙</button><input id="aiIn" placeholder='Ex.: "abrir robôs", "explique isso", "tarefa: estudar"' autocomplete="off"><button class="btn-v primary">Enviar</button></form>
        <div class="row-ctl"><button class="btn-v" data-q="ajuda">Ajuda</button><button class="btn-v" data-q="explique isso">Explicar tela</button><button class="btn-v" data-q="minhas tarefas">Tarefas</button><button class="btn-v" id="aiClear">Limpar conversa</button></div>
        <div class="sub-h">TAREFAS</div><div class="ai-tasks"></div>`;
      const log = body.querySelector('.ai-log'), inp = body.querySelector('#aiIn');
      const renderMode = () => { body.querySelector('.ai-mode').innerHTML = AI.backend ? '<span class="badge ok">IA REAL CONECTADA</span>' : AI.backend === false ? '<span class="badge warn">MODO DEMONSTRAÇÃO</span> <span class="small muted">sem IA conectada; comandos funcionam</span>' : '<span class="badge">verificando...</span>'; };
      const renderLog = () => {
        log.innerHTML = AI.history.length ? AI.history.slice(-40).map(m => `<div class="msg ${m.role}"><span>${esc(m.content)}</span></div>`).join('') : '<div class="msg assistant"><span>Olá! Sou o VISION AI. Diga "ajuda" para ver o que eu sei fazer.</span></div>';
        if (AI.thinking) log.innerHTML += '<div class="msg assistant"><span class="dots">pensando</span></div>';
        log.scrollTop = log.scrollHeight;
      };
      const renderTasks = () => {
        const tl = body.querySelector('.ai-tasks');
        tl.innerHTML = AI.tasks.length ? AI.tasks.map((t, i) => `<label class="task ${t.done ? 'done' : ''}"><input type="checkbox" data-t="${i}" ${t.done ? 'checked' : ''}> ${esc(t.text)} <button data-del="${i}" title="Apagar">×</button></label>`).join('') : '<span class="muted small">Nenhuma tarefa. Diga "tarefa: ..." para anotar.</span>';
        tl.querySelectorAll('[data-t]').forEach(c => c.onchange = () => { AI.tasks[+c.dataset.t].done = c.checked; saveTasks(); renderTasks(); });
        tl.querySelectorAll('[data-del]').forEach(b => b.onclick = e => { e.preventDefault(); AI.tasks.splice(+b.dataset.del, 1); saveTasks(); renderTasks(); });
      };
      body.querySelector('.ai-form').onsubmit = async e => { e.preventDefault(); const v = inp.value; inp.value = ''; await handle(v); };
      body.querySelectorAll('[data-q]').forEach(b => b.onclick = () => handle(b.dataset.q));
      body.querySelector('#aiClear').onclick = () => { AI.history = []; saveHist(); renderLog(); };
      body.querySelector('#aiMem').onchange = e => { settings.memory = e.target.checked; saveSettings(); if (!settings.memory) store.del('ai:history'); else saveHist(); };
      body.querySelector('#aiSpk').onchange = e => { settings.speech = e.target.checked; saveSettings(); if (!e.target.checked && 'speechSynthesis' in window) speechSynthesis.cancel(); };
      const mic = body.querySelector('#aiMic'); const micUI = () => mic.classList.toggle('on', voice.listening);
      mic.onclick = () => { toggleVoice(); micUI(); };
      // orbe 3D do assistente (esfera de pontos projetada)
      const cv = body.querySelector('.ai-orb'), g = cv.getContext('2d'); let raf = 0;
      const pts = []; for (let i = 0; i < 160; i++) { const y = 1 - (i / 159) * 2, r = Math.sqrt(1 - y * y), th = i * 2.399963; pts.push([Math.cos(th) * r, y, Math.sin(th) * r]); }
      const draw = t => {
        raf = requestAnimationFrame(draw); g.clearRect(0, 0, 120, 120);
        const act = AI.speaking || AI.thinking ? 1 : 0, a = t / 1000 * (0.6 + act), pulse = 1 + (act ? Math.sin(t / 90) * 0.08 : Math.sin(t / 600) * 0.02);
        g.strokeStyle = settings.primary; g.globalAlpha = 0.5; g.beginPath(); g.arc(60, 60, 52, a, a + 4); g.stroke(); g.globalAlpha = 1;
        pts.forEach(([x, y, z]) => { const X = x * Math.cos(a) - z * Math.sin(a), Z = x * Math.sin(a) + z * Math.cos(a), s = 34 * pulse; g.globalAlpha = 0.25 + (Z + 1) * 0.35; g.fillStyle = settings.primary; g.fillRect(60 + X * s - 1, 60 + y * s - 1, 2, 2); });
        g.globalAlpha = 1;
      };
      raf = requestAnimationFrame(draw);
      renderMode(); renderLog(); renderTasks(); micUI();
      if (AI.backend === null) checkBackend();
      const h1 = () => renderLog(), h2 = () => renderMode(), h3 = () => renderTasks(), h4 = () => micUI();
      const offs = [['aimsg', h1], ['aithinking', h1], ['aibackend', h2], ['tasks', h3], ['voice', h4]];
      offs.forEach(([n, f]) => window.addEventListener('vision:' + n, f));
      setTimeout(() => inp.focus(), 50);
      return () => { cancelAnimationFrame(raf); offs.forEach(([n, f]) => window.removeEventListener('vision:' + n, f)); };
    },
  });
}
// repassa eventos internos para window (janelas assinam e removem na limpeza)
['aimsg', 'aithinking', 'aibackend', 'tasks', 'voice', 'heard'].forEach(n => on(n, d => window.dispatchEvent(new CustomEvent('vision:' + n, { detail: d }))));

/* ---------- janela: VOICE CENTER ---------- */
export function openVoice() {
  return openWindow('voice', {
    title: 'VOICE COMMAND CENTER', icon: '🎙', w: 420, h: 520,
    content(body) {
      const render = () => {
        body.innerHTML = `
          <div class="row-ctl"><span class="badge ${voice.supported ? 'ok' : 'warn'}">${voice.supported ? 'Reconhecimento de voz disponível' : 'Navegador sem reconhecimento de voz (use Chrome ou Edge)'}</span></div>
          <div class="voice-big ${voice.listening ? 'on' : ''}"><button class="btn-v primary" id="vcToggle" ${voice.supported ? '' : 'disabled'}>${voice.listening ? '■ Parar de ouvir' : '🎙 Começar a ouvir'}</button></div>
          <div class="small">Última frase ouvida: <b id="vcLast">${esc(voice.last || '—')}</b></div>
          <label><input type="checkbox" id="vcWake" ${settings.wake ? 'checked' : ''}> Exigir a palavra "VISION" no começo (evita comandos acidentais)</label>
          <label><input type="checkbox" id="vcSpeak" ${settings.speech ? 'checked' : ''}> Responder em voz</label>
          <div class="sub-h">EXEMPLOS</div><ul class="small">${HELP.map(h => `<li>${esc(h)}</li>`).join('')}</ul>
          <div class="sub-h">COMANDOS PERSONALIZADOS</div>
          <div class="small muted">Um por linha, no formato <code>frase = comando</code>. Ex.: <code>modo festa = mostrar galáxia</code></div>
          <textarea id="vcAlias" rows="4" placeholder="modo festa = mostrar galáxia">${esc(settings.aliases)}</textarea>
          <div class="row-ctl"><button class="btn-v" id="vcSave">Salvar comandos</button><input id="vcTest" placeholder="Testar uma frase"><button class="btn-v" id="vcRun">Testar</button></div>`;
        body.querySelector('#vcToggle').onclick = () => { toggleVoice(); render(); };
        body.querySelector('#vcWake').onchange = e => { settings.wake = e.target.checked; saveSettings(); };
        body.querySelector('#vcSpeak').onchange = e => { settings.speech = e.target.checked; saveSettings(); };
        body.querySelector('#vcSave').onclick = () => { settings.aliases = body.querySelector('#vcAlias').value; saveSettings(); notify('Comandos salvos', '', 'ok'); };
        body.querySelector('#vcRun').onclick = async () => { const r = await handle(body.querySelector('#vcTest').value); notify('Resultado', r); };
      };
      render();
      const h = e => { const el = body.querySelector('#vcLast'); if (el) el.textContent = e.detail; };
      const hv = () => render();
      window.addEventListener('vision:heard', h); window.addEventListener('vision:voice', hv);
      return () => { window.removeEventListener('vision:heard', h); window.removeEventListener('vision:voice', hv); };
    },
  });
}
