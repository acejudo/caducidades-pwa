// Pruebas del cliente de la API de Claude (src/js/claude.js) con un fetch falso.
// Spec: claude-client.
import { test, beforeEach } from 'node:test';
import assert from 'node:assert/strict';
import { readFileSync } from 'node:fs';

const { crearClienteClaude, MENSAJES_CLAUDE } = await import('../src/js/claude.js').catch(() => ({}));
const constantes = await import('../src/js/constantes.js');

const CLAVE = `sk-ant-api03-${'k'.repeat(40)}`;
const ESQUEMA = { type: 'object', properties: { ok: { type: 'boolean' } }, required: ['ok'], additionalProperties: false };
let peticiones;
let responder;
let avisos;

const json = (datos, status = 200) => new Response(JSON.stringify(datos), { status, headers: { 'content-type': 'application/json' } });
const mensaje = (texto, extra = {}) => json({ type: 'message', stop_reason: 'end_turn', content: [{ type: 'text', text: texto }], ...extra });
const error = (status, type, message = 'x', extra = {}) => json({ type: 'error', error: { type, message, ...extra } }, status);

function cliente(opciones = {}) {
  return crearClienteClaude({
    clave: () => CLAVE,
    fetch: async (url, init) => { peticiones.push({ url, init }); return responder(url, init); },
    tiempoMs: 200,
    ...opciones,
  });
}
const pedir = (c = cliente()) => c.pedirJson({ sistema: 'Instrucciones', contenido: [{ tipo: 'texto', texto: 'Hola' }], esquema: ESQUEMA, maxTokens: 500 });
async function fallaCon(promesa, texto) {
  await assert.rejects(promesa, (e) => {
    assert.equal(e.name, 'ErrorClaude');
    assert.equal(e.message, texto);
    return true;
  });
}

beforeEach(() => {
  peticiones = [];
  responder = () => mensaje('{"ok":true}');
  avisos = [];
  for (const m of ['error', 'warn', 'log']) {
    const original = console[m];
    console[m] = (...a) => { avisos.push(a.map(String).join(' ')); };
    console[m].original = original;
  }
});
import { afterEach } from 'node:test';
afterEach(() => { for (const m of ['error', 'warn', 'log']) console[m] = console[m].original ?? console[m]; });

test('modelo y conexión permitida', () => {
  assert.equal(constantes.CLAUDE_MODELO, 'claude-haiku-5-5');
  assert.equal(constantes.CLAUDE_URL, 'https://api.anthropic.com/v1/messages');
  const sw = readFileSync(new URL('../src/sw.js', import.meta.url), 'utf8');
  for (const m of ['claude', 'clave-claude', 'pantalla-clave', 'lectura']) assert.ok(sw.includes(`'./js/${m}.js'`), m);
});

test('Destino de la clave', async () => {
  await pedir();
  const [{ url, init }] = peticiones;
  assert.equal(url, 'https://api.anthropic.com/v1/messages');
  assert.equal(init.method, 'POST');
  const h = new Headers(init.headers);
  assert.equal(h.get('x-api-key'), CLAVE);
  assert.equal(h.get('anthropic-version'), '2026-10-21');
  assert.equal(h.get('anthropic-dangerous-direct-browser-access'), 'true');
  assert.equal(h.get('content-type'), 'application/json');
  assert.equal(init.credentials, 'omit');
  assert.equal(init.referrerPolicy, 'no-referrer');
  assert.equal(init.cache, 'no-store');
  assert.equal(init.redirect, 'error');
  assert.ok(!url.includes(CLAVE) && !init.body.includes(CLAVE), 'la clave solo va en la cabecera');
});

test('cuerpo de la petición', async () => {
  const c = cliente();
  await c.pedirJson({
    sistema: 'Instrucciones',
    contenido: [{ tipo: 'imagen', mediaType: 'image/jpeg', datos: 'QUJD' }, { tipo: 'texto', texto: 'Lee el ticket' }],
    esquema: ESQUEMA,
    maxTokens: 500,
  });
  const cuerpo = JSON.parse(peticiones[0].init.body);
  assert.deepEqual(cuerpo, {
    model: 'claude-haiku-5-5',
    max_tokens: 500,
    system: 'Instrucciones',
    thinking: { type: 'disabled' },
    output_config: { format: { type: 'json_schema', schema: ESQUEMA } },
    messages: [{ role: 'user', content: [
      { type: 'image', source: { type: 'base64', media_type: 'image/jpeg', data: 'QUJD' } },
      { type: 'text', text: 'Lee el ticket' },
    ] }],
  });
});

test('Respuesta correcta', async () => {
  responder = () => json({ stop_reason: 'end_turn', content: [{ type: 'thinking', thinking: '' }, { type: 'text', text: '{"ok":' }, { type: 'text', text: 'true}' }] });
  assert.deepEqual(await pedir(), { ok: true });
});

test('Respuesta no válida', async () => {
  const malas = [
    () => mensaje('no es json'),
    () => mensaje('[1,2]'),
    () => mensaje('{"ok":true}', { stop_reason: 'max_tokens' }),
    () => mensaje('{"ok":true}', { stop_reason: 'refusal' }),
    () => json({ stop_reason: 'end_turn', content: [] }),
    () => new Response('no json'),
    () => new Response(`{"content":[{"type":"text","text":"${'x'.repeat(300 * 1024)}"}]}`),
  ];
  for (const mala of malas) {
    responder = mala;
    await fallaCon(pedir(), 'Claude no ha dado una respuesta válida. Inténtalo de nuevo.');
  }
});

test('Sin clave', async () => {
  await fallaCon(pedir(cliente({ clave: () => null })), 'Falta la clave de Claude. Añádela en Ajustes.');
  assert.equal(peticiones.length, 0);
});

test('Sin conexión con Claude', async () => {
  responder = () => { throw new TypeError('Failed to fetch'); };
  await fallaCon(pedir(), 'No se pudo conectar con Claude. Comprueba la conexión.');
});

test('Clave no válida', async () => {
  for (const s of [401, 403]) {
    responder = () => error(s, s === 401 ? 'authentication_error' : 'permission_error');
    await fallaCon(pedir(), 'Claude no acepta la clave. Revísala en Ajustes.');
  }
});

test('Saldo o límite de gasto', async () => {
  for (const r of [
    () => error(402, 'billing_error'),
    () => error(400, 'invalid_request_error', 'Your credit balance is too low to access the Anthropic API.'),
    () => error(400, 'invalid_request_error', 'You have reached your specified workspace API usage limits.'),
    () => error(429, 'rate_limit_error', 'x', { details: { error_code: 'enforced_spend_limit_reached' } }),
  ]) {
    responder = r;
    await fallaCon(pedir(), 'Se ha acabado el saldo o el límite de gasto de la clave.');
  }
});

test('Demasiadas peticiones o servicio ocupado', async () => {
  for (const r of [() => error(429, 'rate_limit_error'), () => error(529, 'overloaded_error'), () => error(500, 'api_error'), () => new Response('', { status: 503 })]) {
    responder = r;
    await fallaCon(pedir(), 'Claude está ocupado. Inténtalo dentro de un momento.');
  }
  assert.equal(peticiones.length, 4, 'sin reintentos');
});

test('Tiempo agotado', async () => {
  responder = (url, init) => new Promise((_, rechazar) => init.signal.addEventListener('abort', () => rechazar(init.signal.reason)));
  await fallaCon(pedir(), 'Claude ha tardado demasiado. Inténtalo de nuevo.');
  // Ya ha empezado a responder, pero el cuerpo no termina (finito, para que sin el corte falle en vez de colgarse).
  let enviados = 0;
  responder = (url, init) => new Response(new ReadableStream({
    async pull(c) {
      if (enviados >= 50) { c.close(); return; }
      enviados += 1;
      await new Promise((r) => setTimeout(r, 20));
      if (init.signal.aborted) throw init.signal.reason;
      c.enqueue(new TextEncoder().encode(' '));
    },
  }, { highWaterMark: 0 }));
  await fallaCon(pedir(), 'Claude ha tardado demasiado. Inténtalo de nuevo.');
});

test('Otro error de Claude', async () => {
  responder = () => error(404, 'not_found_error');
  await fallaCon(pedir(), 'Claude no pudo atender la petición.');
  responder = () => error(400, 'invalid_request_error', 'messages: field required');
  await fallaCon(pedir(), 'Claude no pudo atender la petición.');
});

test('Error sin clave', async () => {
  responder = () => error(401, 'authentication_error', `invalid x-api-key ${CLAVE}`);
  await assert.rejects(pedir(), (e) => !JSON.stringify({ m: e.message, s: e.stack, c: String(e.causa ?? '') }).includes(CLAVE));
  assert.ok(avisos.every((a) => !a.includes(CLAVE)), 'la consola no la contiene');
});

test('probar hace una petición mínima', async () => {
  responder = () => json({ stop_reason: 'end_turn', content: [{ type: 'text', text: 'OK' }] });
  await cliente().probar();
  const cuerpo = JSON.parse(peticiones[0].init.body);
  assert.equal(cuerpo.model, 'claude-haiku-5-5');
  assert.ok(cuerpo.max_tokens <= 16);
  assert.equal(peticiones.length, 1);
  responder = () => error(402, 'billing_error');
  await fallaCon(cliente().probar(), 'Se ha acabado el saldo o el límite de gasto de la clave.');
});

test('mensajes en español', () => {
  assert.equal(Object.keys(MENSAJES_CLAUDE ?? {}).length >= 8, true);
});
