import test from 'node:test';
import assert from 'node:assert/strict';
import { parse, norm, stripWake, hasWake, applyAliases } from '../intents.js';

test('normaliza acentos e pontuação', () => {
  assert.equal(norm('VISION, Abrir Laboratório!'), 'vision abrir laboratorio');
});
test('palavra de ativação', () => {
  assert.equal(hasWake('Visão, abrir cidade'), true);
  assert.equal(hasWake('abrir cidade'), false);
  assert.equal(stripWake('VISION, abrir cidade'), 'abrir cidade');
});
test('exemplos do pedido', () => {
  assert.deepEqual(parse('VISION, abrir laboratório.'), { type: 'open', target: 'labs' });
  assert.deepEqual(parse('VISION, ativar robôs.'), { type: 'open', target: 'robots' });
  assert.deepEqual(parse('VISION, mostrar galáxia.'), { type: 'open', target: 'core:4' });
  assert.deepEqual(parse('VISION, abrir cidade.'), { type: 'open', target: 'city' });
  assert.deepEqual(parse('VISION, voltar ao início.'), { type: 'home' });
  assert.deepEqual(parse('VISION, ativar modo holográfico.'), { type: 'mode', mode: 'holo' });
});
test('destinos específicos vencem os genéricos', () => {
  assert.equal(parse('abrir buraco negro').target, 'deep');
  assert.equal(parse('abrir laboratório de física').target, 'physics');
  assert.equal(parse('abrir robotics lab').target, 'roboticslab');
  assert.equal(parse('mostrar sistema solar').target, 'space');
  assert.equal(parse('abrir simuladores').target, 'sims');
});
test('cores, tarefas, horas, explicação e conversa', () => {
  assert.deepEqual(parse('mudar a cor para verde'), { type: 'theme', color: '#39ff88', name: 'verde' });
  assert.deepEqual(parse('tarefa: estudar física'), { type: 'task', text: 'estudar fisica' });
  assert.equal(parse('que horas são?').type, 'time');
  assert.equal(parse('explique isso').type, 'explain');
  assert.equal(parse('ativar central de comando').mode, 'command');
  assert.equal(parse('qual é a capital da França').type, 'chat');
});
test('atalhos personalizados', () => {
  const aliases = 'modo festa = mostrar galáxia\nhora do código = abrir matrix';
  assert.equal(parse('VISION, modo festa', aliases).target, 'core:4');
  assert.equal(applyAliases('hora do código', aliases), 'abrir matrix');
});
