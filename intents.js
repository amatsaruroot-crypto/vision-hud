/* Interpretador de comandos em português (texto e voz). Puro, sem DOM — testado em tests/intents.test.mjs */

export const norm = s => String(s || '').toLowerCase().normalize('NFD').replace(/[̀-ͯ]/g, '').replace(/[^\w\s-]/g, ' ').replace(/\s+/g, ' ').trim();

/** Destinos que podem ser abertos. A ordem importa: frases mais específicas primeiro. */
export const TARGETS = [
  { id: 'deep', words: ['buraco negro', 'nebulosa', 'galaxy explorer', 'explorador de galaxias', 'espaco profundo'] },
  { id: 'core:4', words: ['galaxia', 'galaxy'] },
  { id: 'core:1', words: ['planeta'] },
  { id: 'core:2', words: ['dna'] },
  { id: 'core:3', words: ['reator'] },
  { id: 'core:0', words: ['nucleo', 'core'] },
  { id: 'roboticslab', words: ['robotics lab', 'programar robo', 'programacao de robo', 'programacao visual', 'laboratorio de robotica'] },
  { id: 'robotlab', words: ['robot lab', 'laboratorio de robos', 'ficha do robo'] },
  { id: 'robots', words: ['robot universe', 'universo dos robos', 'robos', 'robo', 'robots', 'robot'] },
  { id: 'space', words: ['space command', 'sistema solar', 'espaco', 'planetas', 'space'] },
  { id: 'city', words: ['cyber city', 'cidade'] },
  { id: 'matrix', words: ['matrix', 'universo digital'] },
  { id: 'ailab', words: ['ai lab', 'laboratorio de ia', 'rede neural', 'redes neurais'] },
  { id: 'voice', words: ['voice center', 'central de voz', 'comandos de voz'] },
  { id: 'ai', words: ['vision ai', 'assistente', 'inteligencia artificial', 'chat'] },
  { id: 'holo', words: ['hologram studio', 'estudio holografico', 'estudio de hologramas', 'hologramas', 'holograma', 'objetos 3d'] },
  { id: 'garage', words: ['garagem', 'garage', 'carros', 'veiculos', 'veiculo'] },
  { id: 'avatar', words: ['avatar', 'personagem'] },
  { id: 'sims', words: ['simulator center', 'central de simuladores', 'simuladores', 'simulador', 'simulacao'] },
  { id: 'physics', words: ['physics lab', 'laboratorio de fisica', 'fisica'] },
  { id: 'quantum', words: ['quantum lab', 'laboratorio quantico', 'quantico', 'dupla fenda'] },
  { id: 'chem', words: ['chem lab', 'laboratorio de quimica', 'quimica', 'moleculas', 'molecula'] },
  { id: 'bio', words: ['bio lab', 'laboratorio de biologia', 'biologia', 'celula', 'anatomia'] },
  { id: 'eng', words: ['engineering lab', 'laboratorio de engenharia', 'engenharia', 'engrenagens', 'motor'] },
  { id: 'digital', words: ['digital lab', 'laboratorio digital', 'portas logicas', 'circuitos digitais', 'logica'] },
  { id: 'security', words: ['security center', 'central de seguranca', 'seguranca'] },
  { id: 'monitor', words: ['system monitor', 'monitor do sistema', 'monitor'] },
  { id: 'settings', words: ['configuracoes', 'configuracao', 'ajustes', 'settings', 'personalizacao'] },
  { id: 'projects', words: ['projetos', 'projeto', 'arquivos'] },
  { id: 'calibration', words: ['calibracao', 'calibrar'] },
  { id: 'weather', words: ['previsao do tempo', 'clima', 'tempo la fora'] },
  { id: 'calendar', words: ['calendario', 'agenda'] },
  { id: 'labs', words: ['laboratorio', 'laboratorios', 'labs'] },
];
export const MODES = [
  { id: 'holo', words: ['modo holografico', 'holografico', 'holographic'] },
  { id: 'command', words: ['central de comando', 'command center', 'modo comando', 'centro de comando'] },
  { id: 'minimal', words: ['modo minimo', 'minimalista', 'modo minimal', 'minimal'] },
  { id: 'cinematic', words: ['modo cinematografico', 'cinematografico', 'cinematic', 'modo cinema'] },
  { id: 'desktop', words: ['modo desktop', 'modo normal', 'desktop hud'] },
];
export const COLORS = { ciano: '#22d3ff', azul: '#22d3ff', roxo: '#b36bff', violeta: '#b36bff', vermelho: '#ff3b5c', verde: '#39ff88', dourado: '#ffc23d', ouro: '#ffc23d', amarelo: '#ffc23d', rosa: '#ff3bd4', branco: '#e8f4ff', laranja: '#ff8a3d' };

const has = (t, words) => words.find(w => new RegExp(`(^|\\s)${w.replace(/\s+/g, '\\s+')}(\\s|$)`).test(t));

/** Aplica atalhos personalizados no formato "frase = comando" (um por linha) */
export function applyAliases(text, aliases = '') {
  const t = norm(text);
  for (const line of String(aliases).split('\n')) {
    const [a, b] = line.split('=').map(x => x && x.trim());
    if (a && b && t.includes(norm(a))) return b;
  }
  return text;
}

/** Remove a palavra de ativação ("vision", "visão") do começo */
export function stripWake(text) { return norm(text).replace(/^(ok |ei |hey |oi )?(vision|visao|visio)\s*,?\s*/, ''); }
export const hasWake = text => /^(ok |ei |hey |oi )?(vision|visao|visio)\b/.test(norm(text));

/** Interpreta um texto e devolve uma intenção */
export function parse(input, aliases = '') {
  let t = stripWake(applyAliases(input, aliases));
  if (!t) return { type: 'none' };
  if (/^(ajuda|help|comandos|o que voce faz|o que voce pode fazer)\b/.test(t)) return { type: 'help' };
  if (/(voltar ao inicio|voltar para o inicio|tela inicial|pagina inicial|^inicio$|^home$)/.test(t)) return { type: 'home' };
  if (/^(tarefa|anotar|anote|lembrar de|lembre de|adicionar tarefa)\s*:?\s*(.+)/.test(t)) return { type: 'task', text: t.replace(/^(tarefa|anotar|anote|lembrar de|lembre de|adicionar tarefa)\s*:?\s*/, '') };
  if (/(minhas tarefas|listar tarefas|ver tarefas|quais tarefas)/.test(t)) return { type: 'tasks' };
  if (/(que horas|hora atual|horas sao)/.test(t)) return { type: 'time' };
  if (/(que dia|data de hoje|dia e hoje|qual a data)/.test(t)) return { type: 'date' };
  if (/(explica|explique|o que e isso|o que estou vendo|descreva|descrever|me fala sobre isso)/.test(t)) return { type: 'explain' };
  if (/(tela cheia|fullscreen)/.test(t)) return { type: 'fullscreen' };
  if (/(explosao|liberar energia|onda de choque|disparar energia)/.test(t)) return { type: 'burst' };
  if (/(resetar|reiniciar visao|centralizar|reset)/.test(t)) return { type: 'reset' };
  if (/(fechar tudo|fechar janelas|fechar todas)/.test(t)) return { type: 'closeall' };
  if (/(ligar|ativar|abrir) (a )?camera|(ligar|ativar) gestos/.test(t)) return { type: 'camera', on: true };
  if (/(desligar|desativar) (a )?camera/.test(t)) return { type: 'camera', on: false };
  if (/(abrir|abre|mostrar) (o )?menu/.test(t)) return { type: 'menu' };
  const color = Object.keys(COLORS).find(c => new RegExp(`(cor|tema|deixar|mudar|trocar).*\\b${c}\\b|\\b${c}\\b.*(cor|tema)`).test(t));
  if (color) return { type: 'theme', color: COLORS[color], name: color };
  if (/(trocar|mudar) (a )?cor|proxima cor/.test(t)) return { type: 'theme', color: null };
  const mode = MODES.find(m => has(t, m.words));
  if (mode) return { type: 'mode', mode: mode.id };
  const verb = /(abrir|abre|abra|mostrar|mostra|mostre|ativar|ativa|ative|ir para|va para|vai para|entrar|iniciar|inicia|carregar|exibir|ver|quero ver)/.test(t);
  const target = TARGETS.find(x => has(t, x.words));
  if (target && (verb || t.split(' ').length <= 3)) return { type: 'open', target: target.id };
  return { type: 'chat', text: t };
}

export const HELP = [
  '"VISION, abrir laboratório"', '"VISION, ativar robôs"', '"VISION, mostrar galáxia"', '"VISION, abrir cidade"',
  '"VISION, voltar ao início"', '"VISION, ativar modo holográfico"', '"VISION, mudar a cor para verde"',
  '"VISION, abrir simuladores"', '"VISION, explique isso"', '"VISION, tarefa: estudar física"', '"VISION, que horas são?"',
];
