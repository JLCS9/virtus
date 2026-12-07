// El día del Camino: el ciclo (meta de carácter) y la cita por virtud. Lógica pura, sin React ni red.
// (Dic-2026: el reto lo decide el servidor, api/magnaReto.mjs. De la biblioteca por entornos queda
// `entornosPara`, que solo usa el worker del modelo propio; lo de abajo sobre camino_dia describe filas antiguas.)
//
// Una fila de camino_dia por día. Con los retos nuevos:
//   reto_id = id de la variante elegida · opcion = su ámbito · texto = lo que vio la persona
//   ofrecidas = las tres que se ofrecieron · casilla, virtud = las de su ciclo ese día
//   vivido · falto, cumplido · ambito_manana, proposito (los pasos del examen de la noche)
// El reto se elige cada mañana entre tres opciones (los textos hablan de «hoy»). La noche anterior solo se
// pregunta cómo será el día siguiente, y con eso se ordena la primera opción. Los días de la biblioteca antigua (opcion 'persona' | 'habito' | 'situacion') se
// conservan tal cual.

import { sumarDias } from './camino.js';
import { puedeAnadir } from './habitos.js';
import { VIRTUDES_META, casillaDe, metaPara, tipoDe } from './metas.js';
import { retosPorAmbito } from './opcionesReto.js';

export const CUMPLIDOS = ['si', 'a_medias', 'no'];
export const AMBITOS = ['profesional', 'familiar', 'social', 'personal'];

/** Duración de un ciclo, en días. Parámetro: está por decidir si será fija o la elegirá la persona. */
export const DIAS_CICLO = 30;

/** ¿El día tiene un reto de la biblioteca nueva? (su `opcion` es un ámbito). */
export const esRetoNuevo = (dia) => AMBITOS.includes(dia?.opcion);

// ───────────── Ciclo ─────────────

/**
 * El primer ciclo de una persona, para guardarlo en camino_ciclos.
 *  · Quien ya tenía retos aceptados (usuarios anteriores a las metas) sigue con lo que veía: su
 *    virtud-desafío, empezada el día de su primer reto. Su ciclo en curso no cambia.
 *  · Quien empieza ahora: la regla de las metas (test de carácter si lo hay; si no, temperamento).
 * `valores` son los porcentajes del último test de carácter, o null. Sin tipo de temperamento: null.
 */
export function cicloInicial({ clave, valores = null, dias = [], hoy, duracion = DIAS_CICLO, hayCiclosCerrados = false }) {
  if (!tipoDe(clave)) return null;
  // Si ya cerró algún ciclo no es un usuario «anterior a las metas»: se le aplica la regla normal.
  const primero = hayCiclosCerrados ? null : dias.filter((d) => d.opcion && d.fecha <= hoy).map((d) => d.fecha).sort()[0] ?? null;
  return cicloDeMeta(metaPara({ clave, valores: primero ? null : valores }), { valores, inicio: primero ?? hoy, duracion });
}

/** Los campos de camino_ciclos para una meta que empieza en `inicio`. */
export function cicloDeMeta(meta, { valores = null, inicio, duracion = DIAS_CICLO }) {
  const pct = Number(valores?.[meta.virtud]);
  return {
    virtud: meta.virtud, casilla: meta.casilla, aspecto: meta.aspecto, motivo: meta.motivo,
    inicio, dias: duracion,
    pct_inicio: Number.isFinite(pct) ? Math.round(pct * 100) / 100 : null,
  };
}

/**
 * La meta que se propone al terminar un ciclo.
 *  · Sin test de carácter: se repite la virtud-desafío (y se le invita a hacer el test).
 *  · Con test y mini-test hecho: la regla de siempre sobre los valores ya actualizados (la más baja; si la
 *    virtud-desafío queda dentro del margen, la virtud-desafío). Puede volver a salir la misma virtud.
 *  · Con test pero saltando el mini-test: la siguiente más baja, sin contar la que acaba de trabajar.
 */
export function siguienteMeta({ clave, valores = null, virtudActual, miniTestHecho = false }) {
  if (!valores) return metaPara({ clave });
  return metaPara({ clave, valores, excluir: miniTestHecho ? [] : [virtudActual] });
}

/**
 * Fin de ciclo: las seis virtudes entre las que la persona elige la siguiente (dic-2026: la elige ella).
 * [{ virtud, pct, sugerida, actual }], en el orden de siempre. `pct`: su porcentaje en el test de carácter, o
 * null sin test. `sugerida`: la que propondría la regla de las metas (siguienteMeta). `actual`: la que acaba
 * de trabajar (puede repetirla). [] si no hay tipo de temperamento.
 */
export function opcionesDeCiclo({ clave, valores = null, virtudActual = null }) {
  if (!tipoDe(clave)) return [];
  const sugerida = siguienteMeta({ clave, valores, virtudActual })?.virtud ?? null;
  return VIRTUDES_META.map((virtud) => {
    const pct = Number(valores?.[virtud]);
    return { virtud, pct: valores && Number.isFinite(pct) ? Math.round(pct) : null, sugerida: virtud === sugerida, actual: virtud === virtudActual };
  });
}

/** Los campos de camino_ciclos para el ciclo de la virtud que ha elegido la persona, o null si no existe. */
export function cicloElegido({ clave, virtud, valores = null, inicio, duracion = DIAS_CICLO }) {
  const casilla = casillaDe({ clave, virtud });
  if (!casilla) return null;
  return cicloDeMeta({ virtud, casilla: casilla.id, aspecto: casilla.aspecto, motivo: 'elegida' }, { valores, inicio, duracion });
}

/** Cuánto del ciclo ha pasado (0 a 1) y si ya ha terminado su plazo. */
export function avanceDelCiclo(ciclo, hoy) {
  if (!ciclo) return { avance: 0, terminado: false };
  const fin = sumarDias(ciclo.inicio, ciclo.dias);
  if (hoy >= fin) return { avance: 1, terminado: true };
  let pasados = 0;
  for (let f = ciclo.inicio; f < hoy; f = sumarDias(f, 1)) pasados += 1;
  return { avance: pasados / ciclo.dias, terminado: false };
}

// ───────────── Opciones del día ─────────────

/**
 * Los entornos entre los que elige hoy y el reto que le toca en cada uno: { lista: [{ ambito, opcion }],
 * sugerido }. `sugerido` es el entorno que dijo la víspera en «¿Cómo es tu día de mañana?» (si hoy tiene
 * reto para él), o null.
 */
export function entornosPara({ biblioteca, ciclo, situacion, dias = [], fecha }) {
  if (!ciclo) return { lista: [], sugerido: null };
  const lista = retosPorAmbito({
    biblioteca, situacion, fecha,
    meta: { casilla: ciclo.casilla, aspecto: ciclo.aspecto },
    historial: dias.filter(esRetoNuevo).map((d) => ({ fecha: d.fecha, ofrecidas: Array.isArray(d.ofrecidas) ? d.ofrecidas : [], elegida: d.reto_id })),
  });
  const vispera = dias.find((d) => d.fecha === sumarDias(fecha, -1))?.ambito_manana;
  return { lista, sugerido: lista.some((x) => x.ambito === vispera) ? vispera : null };
}

// ───────────── Cita ─────────────

// El tema de las citas (hoja de citas de la biblioteca antigua) que corresponde a cada virtud.
const TEMA_DE_VIRTUD = {
  prudencia: 'Prudencia', fortaleza: 'Fortaleza', dominio: 'Dominio de sí',
  justicia: 'Justicia', magnanimidad: 'Magnanimidad', humildad: 'Humildad',
};

/**
 * La cita de un día: una de la virtud de la meta. Si el día ya tiene cita guardada, es esa. Si no, entre
 * las aprobadas de la mañana con ese tema, la que lleva más tiempo sin enseñarse (o nunca); a igualdad, van
 * rotando con la fecha (una distinta cada día). Sin ninguna: null.
 */
export function citaDeVirtud({ citas, virtud, dias = [], fecha }) {
  const fila = dias.find((d) => d.fecha === fecha && d.cita_id);
  const fijada = fila && citas.find((c) => c.id === fila.cita_id);
  if (fijada) return fijada;
  const candidatas = citas.filter((c) => c.validacion === 'aprobado' && c.momento === 'manana' && c.tema === TEMA_DE_VIRTUD[virtud]);
  if (!candidatas.length) return null;
  const ultima = {};
  for (const d of dias) if (d.cita_id && d.fecha !== fecha && !(ultima[d.cita_id] > d.fecha)) ultima[d.cita_id] = d.fecha;
  // Las que llevan más sin salir (o nunca han salido). Entre ellas, la fecha decide: así cambia cada día aunque
  // no haya nada guardado (el Hoy de ahora no apunta la cita del día en `camino_dia`).
  const masAntigua = candidatas.reduce((min, c) => ((ultima[c.id] ?? '') < min ? ultima[c.id] ?? '' : min), '9');
  const empatadas = candidatas.filter((c) => (ultima[c.id] ?? '') === masAntigua);
  const n = Math.floor(Date.parse(`${fecha}T12:00:00Z`) / 86400000);
  return empatadas[(Number.isFinite(n) ? n : 0) % empatadas.length];
}

// ───────────── Noche ─────────────

/** ¿Ha empezado el examen de ese día sin terminarlo? (ya respondió algo). */
export const examenEmpezado = (dia) => Boolean(dia?.opcion && !dia.examen_en && (dia.vivido != null || dia.cumplido || dia.reflexion));

// ───────────── Hábitos ─────────────

/** La virtud de la meta con el nombre que usa la tabla de hábitos ('dominio' → 'dominio_de_si'). */
export const virtudDeHabito = (virtud) => (virtud === 'dominio' ? 'dominio_de_si' : virtud);

/**
 * ¿Se ofrece convertir en hábito el reto del día? Tras cualquier reto hecho o a medias, cerrado el
 * examen, si aún no hay un hábito nacido de ese mismo reto base y queda sitio en la lista.
 */
export function ofrecerHabito({ dia, habitos = [], config }) {
  if (!esRetoNuevo(dia) || !dia.examen_en || !['si', 'a_medias'].includes(dia.cumplido)) return false;
  const base = baseDe(dia.reto_id);
  if (habitos.some((h) => h.reto_id && baseDe(h.reto_id) === base && h.estado !== 'retirado')) return false;
  return puedeAnadir(habitos, config);
}

const baseDe = (id) => String(id).split('-').slice(0, 3).join('-');
