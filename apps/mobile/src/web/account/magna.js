// Cliente de la API de Magna (api/magna.mjs): el cuaderno cifrado y las sesiones de descubrimiento.
// El portal no lee esas tablas de Supabase: todo pasa por la API, con la sesión de la persona.
//
// Solo en desarrollo: con `?magna=demo` en la dirección se usa una copia de mentira en memoria
// (magnaDemo.js), para ver las pantallas sin tener la API ni el modelo en marcha. No guarda nada y se
// reinicia al recargar la página.
import { supabase } from './supabase';

export class MagnaError extends Error {
  constructor(codigo, status = 0, extra = {}) { super(codigo); this.codigo = codigo; this.status = status; this.extra = extra; }
}

// Se recuerda durante la pestaña (los enlaces internos no llevan el parámetro); `?magna=no` lo apaga.
export function enDemo() {
  if (!(process.env.NODE_ENV !== 'production') || typeof window === 'undefined') return false;
  try {
    const p = new URLSearchParams(window.__vlBusqueda()).get('magna');
    if (p === 'demo') sessionStorage.setItem('vl-magna-demo', '1');
    if (p === 'no') sessionStorage.removeItem('vl-magna-demo');
    return sessionStorage.getItem('vl-magna-demo') === '1';
  } catch {
    return false;
  }
}
// Se guarda la promesa, no el resultado: dos peticiones a la vez no deben crear dos copias distintas.
let demo = null;
const laDemo = () => (demo ??= import('./magnaDemo.js').then((m) => m.crearDemo()));

const TOPE_MS = 45000;

async function pedir(metodo, ruta, cuerpo) {
  // La condición va aquí, a la vista del empaquetador, para que la copia de mentira no entre en producción.
  if ((process.env.NODE_ENV !== 'production') && enDemo()) return (await laDemo())(metodo, ruta, cuerpo);
  if (!supabase) throw new MagnaError('sin_supabase');
  const { data } = await supabase.auth.getSession();
  const token = data.session?.access_token;
  if (!token) throw new MagnaError('sin_sesion', 401);
  let res;
  try {
    res = await fetch(`/api/magna/${ruta}`, {
      method: metodo,
      headers: { 'Content-Type': 'application/json', Authorization: `Bearer ${token}` },
      body: cuerpo === undefined ? undefined : JSON.stringify(cuerpo),
      // Con tope: una conexión que se queda colgada dejaba la pantalla «preparando» para siempre (beta, dic-2026).
      // El servidor responde siempre antes (Claude tiene 20 s de tope y hay texto de reserva).
      signal: typeof AbortSignal !== 'undefined' && AbortSignal.timeout ? AbortSignal.timeout(TOPE_MS) : undefined,
    });
  } catch {
    throw new MagnaError('sin_conexion');
  }
  const json = await res.json().catch(() => ({}));
  if (!res.ok) throw new MagnaError(json.error || `http_${res.status}`, res.status, json);
  return json;
}

/**
 * El cuaderno: { disponible, entradas: [{ tipo, texto, origen, fecha }], historial_mision }.
 * Si el servidor no lo tiene activado (o no responde), `disponible: false` y el portal no enseña nada
 * de Magna: no es un error que haya que contarle a la persona.
 */
export async function leerCuaderno() {
  try {
    const r = await pedir('GET', 'cuaderno');
    return { disponible: true, entradas: r.entradas ?? [], historial_mision: r.historial_mision ?? [] };
  } catch (e) {
    if (e instanceof MagnaError && e.status !== 401) return { disponible: false, entradas: [], historial_mision: [] };
    throw e;
  }
}

/** La misión pasa un filtro en el servidor: puede fallar con `no_es_mision` o `parece_objetivo` (`aunAsi` guarda esta última). */
export const guardarEntrada = (tipo, texto, { aunAsi = false } = {}) => pedir('PUT', `cuaderno/${tipo}`, { texto, ...(aunAsi ? { aun_asi: true } : {}) });
export const borrarEntrada = (tipo) => pedir('DELETE', `cuaderno/${tipo}`);
/** Borra todo el cuaderno y su clave: no se puede recuperar. */
export const borrarCuaderno = () => pedir('DELETE', 'cuaderno');
export const exportarCuaderno = () => pedir('GET', 'exportar');

/** Empieza la sesión que toca (o la de `etapa`): { sesion, etapa, mensajes, fin, propuestas?, despedida? }. */
export const empezarSesion = (etapa = null) => pedir('POST', 'sesion', etapa ? { etapa } : {});
export const responderSesion = (id, texto) => pedir('POST', `sesion/${id}`, { texto });
/** Guarda en el cuaderno lo que la persona confirma o corrige (`entradas`: [{ tipo, texto }]; puede ir vacío). */
export const confirmarSesion = (id, entradas) => pedir('POST', `sesion/${id}/confirmar`, { entradas });

/**
 * «Profundizar» del cuaderno de reflexión: una nota de la IA sobre lo que la persona lleva escrito.
 * Devuelve { nota, origen: 'ia' | 'reserva' } o { riesgo: true, nota } (texto de ayuda). No guarda nada.
 */
// ── Reflexión diaria (api/magnaDiaria.mjs) ──
/** Para Hoy: { dias: [fechas con reflexión], sellado: { fecha, reto_id, texto, persona_id } | null } (el reto ya preparado para ese día). */
export const estadoDiaria = (fecha) => pedir('GET', `diaria?fecha=${fecha}`);
/** Abre la hoja del día: { fecha, pregunta, subtexto, hecha }. */
export const empezarDiaria = ({ fecha, reto = null, cumplido = null }) => pedir('POST', 'diaria', { fecha, reto, ...(cumplido ? { cumplido } : {}) });
/** Guarda la hoja: { guardada } o { guardada, riesgo, nota }. */
export const cerrarDiaria = ({ fecha, bloques, segundos, candidatos = [] }) => pedir('POST', 'diaria/cerrar', { fecha, bloques, segundos, candidatos });

// ── El reto del día, personalizado (api/magnaReto.mjs) ──
/** El reto de `fecha`: el ya preparado o, si no lo hay, uno que se prepara ahora entre `candidatos` (retos base
 *  [{ id, aspecto, texto }]). Devuelve { sellado: { fecha, reto_id, texto, persona_id } | null }; `texto` null =
 *  sin personalizar (se enseña el de la biblioteca). */
export const prepararReto = ({ fecha, candidatos = [] }) => pedir('POST', 'reto', { fecha, candidatos });

// ── «Me gusta» de Citas (api/magnaGustan.mjs) ──
/** { disponible, gustan: [{ k, tipo, virtud, fecha, texto, autor }] }. `disponible: false` = el servidor aún no los guarda. */
export const misGustan = () => pedir('GET', 'gustan');
/** Guarda (`gusta: true`) o quita (`false`, basta `{ k }`) un «me gusta». */
export const cambiarGusta = (item, gusta) => pedir('POST', 'gustan', { item, gusta });
/** Sube de una vez los que la persona tenía guardados en su navegador. */
export const subirGustan = (items) => pedir('POST', 'gustan', { items });

/** El historial para Camino (`retos`: { fecha: { reto_id, texto, persona_id } }, el reto de cada día): { dias: { fecha: resumen del día (IA) }, reflexiones: [{ flujo, fecha, virtud, aspecto, pregunta, subtexto, bloques, palabras, segundos }] }, de la más reciente a la más antigua. */
export const historialReflexiones = () => pedir('GET', 'reflexiones');

// ── Etiquetas de las reflexiones (api/magnaEtiquetas.mjs) ──
/** Las etiquetas que la persona ha usado: { disponible, etiquetas }. `disponible: false` = el servidor aún no las admite. */
export const etiquetasMias = () => pedir('GET', 'etiquetas');
/** Deja esas etiquetas (y solo esas) en la reflexión `id`: { etiquetas }. */
export const etiquetar = (id, etiquetas) => pedir('POST', 'etiquetas', { id, etiquetas });

// ── Reflexión de virtudes (api/magnaVirtud.mjs) ──
/** Una pregunta nueva sobre una virtud: { id, virtud, aspecto, pregunta, subtexto }. */
export const empezarVirtud = ({ fecha, virtud, material = [], descartadas = [], semilla = null }) => pedir('POST', 'virtud', { fecha, virtud, material, descartadas, semilla });
/** Varias preguntas personales sobre una virtud, para Citas por virtud: { ideas: [{ pregunta, subtexto }], citas: [{ id, pregunta }] }
 * (`citas`: de las ofrecidas, las elegidas para ella con la pregunta que las une a lo que ha vivido). No guarda nada. */
/** La biblioteca de citas en el idioma de la cuenta: { disponible, idioma, citas: [{ id, virtud, texto, autor }] }. */
export const citasBiblioteca = () => pedir('GET', 'citas');
/**
 * Las tarjetas «Para ti» vigentes: { disponible, tarjetas: [{ id, virtud, tipo, pregunta, subtexto, cita? }], cupo }.
 * Con `generar` y `virtud`, el servidor pide antes al modelo las que quepan (2 por virtud y 12 en total cada 7 días).
 */
export const tarjetasParaTi = ({ virtud = null, material = [], generar = false } = {}) => pedir('POST', 'para-ti', { virtud, ...(generar ? { material, generar: true } : {}) });
export const ideasDeVirtud = ({ virtud, material = [], citas = [] }) => pedir('POST', 'virtud/ideas', { virtud, material, citas });
/** Guarda la hoja de esa pregunta: { guardada } o { guardada, riesgo, nota }. */
export const cerrarVirtud = ({ id, bloques, segundos }) => pedir('POST', 'virtud/cerrar', { id, bloques, segundos });

// ── Misión como reflexiones sueltas (api/magnaMisionHojas.mjs) ──
/** La pregunta de misión que toca: { id, etapa, n, total, pregunta, subtexto }. */
/** `saltar`: las sesiones opcionales del cuaderno que la persona ha decidido no hacer. */
export const empezarMision = ({ fecha, saltar = [] }) => pedir('POST', 'mision', { fecha, ...(saltar.length ? { saltar } : {}) });
/** Guarda la hoja: { guardada, mision } (mision: era el borrador y ha pasado al cuaderno) o { guardada, riesgo, nota }. */
/** Reflexión libre: una hoja en blanco (api/magnaLibre.mjs). */
export const empezarLibre = ({ fecha }) => pedir('POST', 'libre', { fecha });
export const cerrarLibre = ({ id, bloques, segundos }) => pedir('POST', 'libre/cerrar', { id, bloques, segundos });
export const cerrarMision = ({ id, bloques, segundos }) => pedir('POST', 'mision/cerrar', { id, bloques, segundos });

/**
 * `alTrozo(texto)`: opcional; recibe la nota según la escribe el modelo. Lo que vale es lo que se devuelve
 * al final: si el servidor la sustituye (nota de reserva o ayuda), no coincide con lo recibido a trozos.
 */
export async function profundizar({ pregunta, texto, notas = [], reto = null, virtud = null }, alTrozo = null) {
  // `reto` (texto del reto de hoy) y `virtud` (id, en una hoja de virtud) son contexto opcional para la nota.
  const cuerpo = { pregunta, texto, notas, ...(reto ? { reto } : {}), ...(virtud ? { virtud } : {}) };
  if (!alTrozo || typeof ReadableStream === 'undefined') return pedir('POST', 'profundizar', cuerpo);
  if ((process.env.NODE_ENV !== 'production') && enDemo()) {
    const r = await (await laDemo())('POST', 'profundizar', cuerpo);
    if (!r.riesgo) for (const palabra of r.nota.split(/(?<=\s)/)) { alTrozo(palabra); await new Promise((ok) => setTimeout(ok, 70)); }
    return r;
  }
  if (!supabase) throw new MagnaError('sin_supabase');
  const { data } = await supabase.auth.getSession();
  const token = data.session?.access_token;
  if (!token) throw new MagnaError('sin_sesion', 401);
  let res;
  try {
    res = await fetch('/api/magna/profundizar', {
      method: 'POST',
      headers: { 'Content-Type': 'application/json', Accept: 'text/event-stream', Authorization: `Bearer ${token}` },
      body: JSON.stringify(cuerpo),
    });
  } catch {
    throw new MagnaError('sin_conexion');
  }
  // Lo que no llega a trozos (errores, nota de reserva, ayuda) viene como siempre, en JSON.
  if (!res.body || !String(res.headers.get('content-type') ?? '').includes('text/event-stream')) {
    const json = await res.json().catch(() => ({}));
    if (!res.ok) throw new MagnaError(json.error || `http_${res.status}`, res.status, json);
    return json;
  }
  const lector = res.body.getReader();
  const deco = new TextDecoder();
  let resto = '';
  let fin = null;
  try {
    for (;;) {
      const { done, value } = await lector.read();
      if (done) break;
      resto += deco.decode(value, { stream: true });
      const mensajes = resto.split('\n\n');
      resto = mensajes.pop();
      for (const m of mensajes) {
        if (!m.startsWith('data: ')) continue;
        let dato;
        try { dato = JSON.parse(m.slice(6)); } catch { continue; }
        if (typeof dato.t === 'string') alTrozo(dato.t);
        if (dato.fin) fin = dato.fin;
      }
    }
  } catch {
    throw new MagnaError('sin_conexion');
  }
  if (!fin || fin.error) throw new MagnaError(fin?.error || 'servicio', 502);
  return fin;
}
