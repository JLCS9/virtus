// Camino diario: lo que hace el usuario cada día (camino_dia), su ciclo o meta de carácter (camino_ciclos),
// su situación (situacion_personal) y sus hábitos. RLS: cada cuenta solo lee y escribe sus filas. El
// contenido no viene de aquí: los retos están en src/data/biblioteca-retos.json y las citas y las reglas de
// hábitos en src/data/camino-biblioteca.json. SQL: supabase-migraciones/20261118_camino_diario.sql y
// 20261123_metas_retos.sql. camino_variables ya no alimenta los retos (se conserva para el código aparcado).
import { VIRTUDES_HABITO, diasObjetivo } from '../lib/habitos.js';
import { supabase } from './supabase';

export class CaminoDiarioError extends Error {}

const comprobar = ({ data, error }) => {
  if (error) throw new CaminoDiarioError(error.message);
  return data;
};

const VARIABLES = 'variable, valor, persona_id, origen';
const DIA = 'fecha, reto_id, cita_id, temperamento, opcion, texto, elegido_en, cumplido, reflexion, nutrir_variable, nutrir_respuesta, examen_en, ofrecidas, casilla, virtud, vivido, falto, ambito_manana';

/** Todas las variables del usuario: [{ variable, valor, persona_id, origen }]. */
export async function leerVariables() {
  return comprobar(await supabase.from('camino_variables').select(VARIABLES));
}

/**
 * Guarda (crea o cambia) una variable. `valor` null = «saltar»: la pregunta cuenta como respondida y se
 * usa el texto por defecto. `personaId` si se eligió de «Tu entorno».
 */
export async function guardarVariable(userId, { variable, valor = null, personaId = null, origen = 'manual' }) {
  const texto = typeof valor === 'string' ? valor.trim() : '';
  return comprobar(await supabase.from('camino_variables')
    .upsert({ user_id: userId, variable, valor: texto || null, persona_id: personaId, origen }, { onConflict: 'user_id,variable' })
    .select(VARIABLES).single());
}

// `persona_id` (con quién se vive el reto) llega con 20261123_camino_dia_persona.sql. Hasta que Infra la
// aplique la columna no existe: se lee y se escribe sin ella, y la web no pregunta «¿con quién?».
// `proposito` (qué se propone para mañana, último paso del examen) llega con
// 20261207_examen_y_dimension_espiritual.sql. Igual: sin la columna, el examen termina como antes.
const OPCIONALES = ['persona_id', 'proposito'];
const faltan = new Set();

/** Los días con actividad, del más antiguo al más reciente. */
export async function leerDias() {
  // Como mucho un intento por columna opcional: la que la base de datos no conozca se deja de pedir.
  for (let intento = 0; ; intento += 1) {
    const columnas = [DIA, ...OPCIONALES.filter((c) => !faltan.has(c))].join(', ');
    const r = await supabase.from('camino_dia').select(columnas).order('fecha');
    const ausente = r.error && OPCIONALES.find((c) => !faltan.has(c) && (r.error.message ?? '').includes(c));
    if (!ausente || intento >= OPCIONALES.length) return comprobar(r);
    faltan.add(ausente);
  }
}

// Lo único que se puede escribir en un día: nada de user_id, fechas ni marcas internas.
const CAMPOS_DIA = new Set([
  'reto_id', 'cita_id', 'temperamento', 'opcion', 'texto', 'elegido_en', 'cumplido', 'reflexion',
  'nutrir_variable', 'nutrir_respuesta', 'examen_en',
  'ofrecidas', 'casilla', 'virtud', 'vivido', 'falto', 'ambito_manana', 'persona_id', 'proposito',
]);

/**
 * Crea o actualiza el día `fecha` ('YYYY-MM-DD', local). Solo cambia los campos que se pasan: un día
 * a medias conserva lo que ya tenía.
 */
// ── Un clic, una acción (20-nov-2026) ──
// Los botones pueden pulsarse dos veces antes de que llegue la respuesta. En vez de fiarlo a cada pantalla,
// se frena aquí: mientras una acción está en curso, repetirla devuelve la misma promesa y no se guarda dos veces.
const enCurso = new Map();
function unaVez(clave, accion) {
  if (enCurso.has(clave)) return enCurso.get(clave);
  const p = accion().finally(() => enCurso.delete(clave));
  enCurso.set(clave, p);
  return p;
}
// Días cuyo reto ya se ha aceptado en esta sesión: aceptar es definitivo, el reto ya no cambia.
const aceptados = new Set();

/**
 * Elegir el reto de un día (lleva `opcion`) es definitivo: de las tres opciones, la primera que se pulsa
 * gana; pulsar otra mientras se guarda devuelve la misma promesa, y una vez elegido el día cualquier cambio
 * de reto se ignora.
 */
export async function guardarDia(userId, fecha, campos) {
  const dia = `${userId}:${fecha}`;
  if ('reto_id' in campos && aceptados.has(dia)) return null; // ya elegido: el reto del día no cambia
  if (campos.opcion) {
    return unaVez(`eleccion:${dia}`, async () => {
      const fila = await escribirDia(userId, fecha, campos);
      aceptados.add(dia);
      return fila;
    });
  }
  return escribirDia(userId, fecha, campos);
}

async function escribirDia(userId, fecha, campos) {
  const limpio = {};
  for (const [k, v] of Object.entries(campos)) {
    if (CAMPOS_DIA.has(k) && !faltan.has(k)) limpio[k] = v;
  }
  return comprobar(await supabase.from('camino_dia')
    .upsert({ user_id: userId, fecha, ...limpio }, { onConflict: 'user_id,fecha' })
    .select(DIA).single());
}

// ───────────── Ciclo (meta de carácter) ─────────────

const CICLO = 'id, virtud, casilla, aspecto, motivo, inicio, dias, pct_inicio, pct_fin, cerrado_en';

/** Todos los ciclos del usuario, del más antiguo al más reciente. El abierto es el que no tiene `cerrado_en`. */
export async function leerCiclos() {
  return comprobar(await supabase.from('camino_ciclos').select(CICLO).order('inicio'));
}

const cicloAbierto = async () => comprobar(await supabase.from('camino_ciclos').select(CICLO).is('cerrado_en', null).maybeSingle());

/**
 * Abre un ciclo (campos de `cicloInicial()` en lib/diaCamino.js). Solo puede haber uno abierto: si ya lo
 * había (otra pestaña llegó antes), se devuelve ese.
 */
export function crearCiclo(userId, campos) {
  return unaVez(`ciclo:${userId}`, async () => {
    const r = await supabase.from('camino_ciclos').insert({ user_id: userId, ...campos }).select(CICLO).single();
    if (r.error?.code === '23505') return cicloAbierto();
    return comprobar(r);
  });
}

/**
 * Pasa de ciclo: cierra el actual (con el porcentaje final de su virtud, si lo hay) y abre el siguiente.
 * Si se cerrara el actual y fallara la apertura, la próxima visita abre uno con la regla de las metas.
 */
export function pasarDeCiclo(userId, actual, nuevo, pctFin = null) {
  return unaVez(`pasar:${userId}`, async () => {
    comprobar(await supabase.from('camino_ciclos')
      .update({ cerrado_en: new Date().toISOString(), pct_fin: pctFin })
      .eq('id', actual.id).is('cerrado_en', null).select('id'));
    const abrir = (campos) => supabase.from('camino_ciclos').insert({ user_id: userId, ...campos }).select(CICLO).single();
    const r = await abrir(nuevo);
    // Hasta que Infra aplique 20261219_ciclo_elegido.sql la base de datos no admite el motivo 'elegida' (la
    // virtud la eligió la persona): se guarda con el motivo más parecido de los que sí admite.
    if (r.error?.code === '23514' && nuevo.motivo === 'elegida') {
      return comprobar(await abrir({ ...nuevo, motivo: nuevo.pct_inicio == null ? 'temperamento' : 'test' }));
    }
    return comprobar(r);
  });
}

// ───────────── Situación ─────────────

const SITUACION = 'ocupacion, dirige_personas, convivencia';

/** Las respuestas de situación del usuario, o null si aún no se le han preguntado. */
export async function leerSituacion() {
  return comprobar(await supabase.from('situacion_personal').select(SITUACION).maybeSingle());
}

export async function guardarSituacion(userId, { ocupacion, dirige_personas, convivencia }) {
  return comprobar(await supabase.from('situacion_personal')
    .upsert({ user_id: userId, ocupacion, dirige_personas: Boolean(dirige_personas), convivencia }, { onConflict: 'user_id' })
    .select(SITUACION).single());
}

// ───────────── Hábitos ─────────────

const HABITO = 'id, texto, virtud, reto_id, estado, alta_en, estado_desde';

/** Todos los hábitos del usuario, del más antiguo al más reciente. */
export async function leerHabitos() {
  // Hasta que Infra aplique 20261218_habitos_sin_virtud_con_dias.sql la columna `dias_objetivo` no existe.
  const conDias = await supabase.from('habitos').select(`${HABITO}, descartado_en, dias_objetivo`).order('creado_en');
  if (!conDias.error) return conDias.data;
  const r = await supabase.from('habitos').select(`${HABITO}, descartado_en`).order('creado_en');
  // Hasta que Infra aplique 20261120_habitos_descartado.sql la columna no existe: se lee sin ella.
  if (r.error && /descartado_en/.test(r.error.message ?? '')) {
    return comprobar(await supabase.from('habitos').select(HABITO).order('creado_en'));
  }
  return comprobar(r);
}

/** Las casillas marcadas desde `desde` ('YYYY-MM-DD'): [{ habito_id, fecha }]. */
export async function leerMarcas(desde) {
  return comprobar(await supabase.from('habito_marcas').select('habito_id, fecha').gte('fecha', desde));
}

/** Da de alta un hábito, que empieza «en prueba» hoy. `retoId` es null si lo escribió el usuario. */
// Un clic, un hábito: un doble clic en «Añadir» o en «Sí, añadirlo» no lo crea dos veces.
/**
 * `virtud`: solo la traen los hábitos que salen de un reto; los que escribe la persona van sin ella.
 * `dias`: cuántos días quiere trabajarlo (null = sin fin; sin decir nada, no se guarda).
 * Hasta que Infra aplique 20261218_habitos_sin_virtud_con_dias.sql la base de datos exige una virtud y no tiene
 * `dias_objetivo`: si el alta nueva falla, se guarda como antes (con la primera virtud y sin los días).
 */
export function crearHabito(userId, { texto, virtud = null, dias, retoId = null, hoy }) {
  return unaVez(`habito:${userId}:${texto.trim().toLowerCase()}`, async () => {
    const base = { user_id: userId, texto: texto.trim(), reto_id: retoId, estado: 'en_prueba', alta_en: hoy, estado_desde: hoy };
    const nuevo = await supabase.from('habitos').insert({ ...base, virtud, ...(dias === undefined ? {} : { dias_objetivo: diasObjetivo(dias) }) }).select(`${HABITO}, dias_objetivo`).single();
    if (!nuevo.error) return nuevo.data;
    return comprobar(await supabase.from('habitos').insert({ ...base, virtud: virtud ?? VIRTUDES_HABITO[0] }).select(HABITO).single());
  });
}

const CAMPOS_HABITO = new Set(['texto', 'virtud', 'estado', 'alta_en', 'estado_desde', 'descartado_en', 'dias_objetivo']);

/** Cambia el texto o el estado de un hábito (las decisiones salen de `decision()` en lib/habitos.js). */
export async function actualizarHabito(id, campos) {
  const limpio = {};
  for (const [k, v] of Object.entries(campos)) {
    if (CAMPOS_HABITO.has(k)) limpio[k] = v;
  }
  return comprobar(await supabase.from('habitos').update(limpio).eq('id', id).select(HABITO).single());
}

// Marcar y desmarcar comparten freno: un doble toque no deja la casilla al revés de lo que se quería.
export function marcarHabito(userId, habitoId, fecha) {
  return unaVez(`marca:${habitoId}:${fecha}`, async () => comprobar(await supabase.from('habito_marcas')
    .upsert({ habito_id: habitoId, user_id: userId, fecha }, { onConflict: 'habito_id,fecha', ignoreDuplicates: true })));
}

export function desmarcarHabito(habitoId, fecha) {
  return unaVez(`marca:${habitoId}:${fecha}`, async () => comprobar(await supabase.from('habito_marcas').delete().eq('habito_id', habitoId).eq('fecha', fecha)));
}
