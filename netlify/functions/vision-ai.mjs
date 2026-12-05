// VISION AI · backend seguro (Netlify Function). A chave fica só no servidor, nunca no navegador.
// Configure no painel do Netlify: Project configuration → Environment variables → ANTHROPIC_API_KEY
// Opcional: VISION_AI_MODEL (padrão: claude-sonnet-5-5)
const MAX_MSGS = 12, MAX_CHARS = 4000;

export default async (req) => {
  const key = process.env.ANTHROPIC_API_KEY;
  if (req.method === 'GET') return Response.json({ ok: true, configured: Boolean(key) });
  if (req.method !== 'POST') return new Response('Method not allowed', { status: 405 });
  if (!key) return Response.json({ error: 'IA não configurada no servidor' }, { status: 503 });

  let body;
  try { body = await req.json(); } catch { return Response.json({ error: 'JSON inválido' }, { status: 400 }); }
  const messages = (Array.isArray(body.messages) ? body.messages : [])
    .slice(-MAX_MSGS)
    .map(m => ({ role: m.role === 'assistant' ? 'assistant' : 'user', content: String(m.content || '').slice(0, MAX_CHARS) }))
    .filter(m => m.content);
  while (messages.length && messages[0].role !== 'user') messages.shift();
  if (!messages.length) return Response.json({ error: 'Mensagem vazia' }, { status: 400 });

  const system = [
    'Você é o VISION AI, assistente do VISION 4.0 — GOD MODE (sistema futurista criado por Mr. Robot).',
    'Responda em português do Brasil, de forma curta e clara (até 6 frases), salvo pedido de detalhes.',
    'Você ajuda com programação, pesquisa e explicações sobre o que aparece na tela.',
    'Contexto atual da interface: ' + String(body.context || '').slice(0, 800),
  ].join('\n');

  const r = await fetch('https://api.anthropic.com/v1/messages', {
    method: 'POST',
    headers: { 'x-api-key': key, 'anthropic-version': '2023-06-01', 'content-type': 'application/json' },
    body: JSON.stringify({ model: process.env.VISION_AI_MODEL || 'claude-sonnet-5-5', max_tokens: 800, system, messages }),
  });
  const j = await r.json().catch(() => ({}));
  if (!r.ok) return Response.json({ error: j?.error?.message || 'Falha na IA' }, { status: 502 });
  const reply = (j.content || []).filter(c => c.type === 'text').map(c => c.text).join('\n').trim();
  return Response.json({ reply });
};

export const config = { path: '/api/vision-ai' };
