// Cliente de la API de Claude con fetch, sin bibliotecas. Spec: claude-client. Solo hace
// peticiones cuando alguien llama a pedirJson() o probar(). La clave solo viaja en la
// cabecera x-api-key hacia CLAUDE_URL, y nunca aparece en los errores ni en la consola.
// Sin DOM: se prueba en Node con un fetch falso (tests/claude.test.js).

import {
  CLAUDE_URL, CLAUDE_VERSION, CLAUDE_MODELO, CLAUDE_TIEMPO_MS, CLAUDE_RESPUESTA_MAX_BYTES,
} from './constantes.js';
import { leerHasta } from './lectura.js';

export const MENSAJES_CLAUDE = Object.freeze({
  sinClave: 'Falta la clave de Claude. Añádela en Ajustes.',
  red: 'No se pudo conectar con Claude. Comprueba la conexión.',
  clave: 'Claude no acepta la clave. Revísala en Ajustes.',
  saldo: 'Se ha acabado el saldo o el límite de gasto de la clave.',
  ocupado: 'Claude está ocupado. Inténtalo dentro de un momento.',
  tiempo: 'Claude ha tardado demasiado. Inténtalo de nuevo.',
  respuesta: 'Claude no ha dado una respuesta válida. Inténtalo de nuevo.',
  otro: 'Claude no pudo atender la petición.',
});

// Error con un mensaje para el usuario. `motivo` es una clave de MENSAJES_CLAUDE y
// `estado`, el código HTTP si lo hay: ninguno de los dos contiene la clave.
export class ErrorClaude extends Error {
  constructor(motivo, estado = null) {
    super(MENSAJES_CLAUDE[motivo]);
    this.name = 'ErrorClaude';
    this.motivo = motivo;
    this.estado = estado;
  }
}

const SALDO = /credit|balance|billing|spend|usage limit/i;

// Motivo de una respuesta de error, por su estado y el tipo, código y texto del error.
function motivoDeError(estado, error = {}) {
  const tipo = error.type ?? '';
  const texto = typeof error.message === 'string' ? error.message : '';
  const codigo = error.details?.error_code ?? '';
  if (estado === 401 || estado === 403) return 'clave';
  if (estado === 402 || tipo === 'billing_error') return 'saldo';
  if (estado === 400 && (codigo === 'organization_on_hold' || SALDO.test(texto))) return 'saldo';
  if (estado === 429) return codigo === 'enforced_spend_limit_reached' || SALDO.test(texto) ? 'saldo' : 'ocupado';
  if (estado >= 500) return 'ocupado';
  return 'otro';
}

function bloque(parte) {
  if (parte.tipo === 'imagen') {
    return { type: 'image', source: { type: 'base64', media_type: parte.mediaType, data: parte.datos } };
  }
  return { type: 'text', text: parte.texto };
}

// `clave()` devuelve la clave guardada o null. `fetch` y el tiempo se sustituyen en las pruebas.
export function crearClienteClaude({ clave, fetch = globalThis.fetch.bind(globalThis), tiempoMs = CLAUDE_TIEMPO_MS }) {
  // Hace la petición y devuelve la respuesta ya leída como objeto. Corta a los `tiempoMs`,
  // también mientras llega el cuerpo. Sin reintentos.
  async function enviar(cuerpo) {
    const actual = clave();
    if (!actual) throw new ErrorClaude('sinClave');
    const control = new AbortController();
    let agotado = false;
    let alAgotar;
    const limite = new Promise((_, rechazar) => { alAgotar = rechazar; });
    limite.catch(() => {});
    const temporizador = setTimeout(() => {
      agotado = true;
      control.abort();
      alAgotar(new ErrorClaude('tiempo'));
    }, tiempoMs);
    try {
      return await Promise.race([limite, (async () => {
        let respuesta;
        try {
          respuesta = await fetch(CLAUDE_URL, {
            method: 'POST',
            headers: {
              'content-type': 'application/json',
              'x-api-key': actual,
              'anthropic-version': CLAUDE_VERSION,
              'anthropic-dangerous-direct-browser-access': 'true',
            },
            body: JSON.stringify(cuerpo),
            credentials: 'omit',
            referrerPolicy: 'no-referrer',
            cache: 'no-store',
            redirect: 'error',
            signal: control.signal,
          });
        } catch {
          throw new ErrorClaude(agotado ? 'tiempo' : 'red');
        }
        let datos = null;
        try {
          const bytes = await leerHasta(respuesta, CLAUDE_RESPUESTA_MAX_BYTES, () => new ErrorClaude('respuesta', respuesta.status));
          datos = JSON.parse(new TextDecoder().decode(bytes));
        } catch (error) {
          if (agotado) throw new ErrorClaude('tiempo');
          if (respuesta.ok) throw error instanceof ErrorClaude ? error : new ErrorClaude('respuesta', respuesta.status);
        }
        if (!respuesta.ok) {
          const motivo = motivoDeError(respuesta.status, datos?.error);
          console.warn(`Claude respondió ${respuesta.status} (${datos?.error?.type ?? 'sin tipo'})`);
          throw new ErrorClaude(motivo, respuesta.status);
        }
        return datos;
      })()]);
    } finally {
      clearTimeout(temporizador);
    }
  }

  return {
    // Pide una respuesta JSON que siga `esquema` y devuelve el objeto, sin validarlo:
    // eso lo hace quien llama. `contenido`: [{ tipo: 'texto', texto } | { tipo: 'imagen',
    // mediaType, datos (base64) }].
    async pedirJson({ sistema, contenido, esquema, maxTokens }) {
      const datos = await enviar({
        model: CLAUDE_MODELO,
        max_tokens: maxTokens,
        system: sistema,
        thinking: { type: 'disabled' },
        output_config: { format: { type: 'json_schema', schema: esquema } },
        messages: [{ role: 'user', content: contenido.map(bloque) }],
      });
      if (datos?.stop_reason !== 'end_turn' || !Array.isArray(datos.content)) throw new ErrorClaude('respuesta');
      const texto = datos.content.filter((b) => b?.type === 'text' && typeof b.text === 'string').map((b) => b.text).join('');
      let objeto;
      try {
        objeto = JSON.parse(texto);
      } catch {
        throw new ErrorClaude('respuesta');
      }
      if (!objeto || typeof objeto !== 'object' || Array.isArray(objeto)) throw new ErrorClaude('respuesta');
      return objeto;
    },

    // Petición mínima para saber si la clave funciona (claude-client, "Probar la clave").
    async probar() {
      await enviar({
        model: CLAUDE_MODELO,
        max_tokens: 8,
        thinking: { type: 'disabled' },
        messages: [{ role: 'user', content: 'Responde solo: OK' }],
      });
    },
  };
}
