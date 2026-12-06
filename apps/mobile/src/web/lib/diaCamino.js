// El día del Camino con la biblioteca 2.0.0: el ciclo (meta de carácter), la cita por virtud, por dónde
// va el cierre de la noche y qué se guarda al elegir un reto. Lógica pura, sin React ni red.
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
import { metaPara, tipoDe } from './metas.js';
import { opcionesDelDia, retosPorAmbito } from './opcionesReto.js';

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
 * Las tres opciones para `fecha`, con el historial de la persona. El ámbito que va primero es el que
 * dijo la víspera en «¿Cómo es tu día de mañana?». Mismas entradas, mismas opciones: no hace falta
 * guardarlas antes de que elija.
 */
export function opcionesPara({ biblioteca, ciclo, situacion, dias = [], fecha }) {
  if (!ciclo) return [];
  const vispera = dias.find((d) => d.fecha === sumarDias(fecha, -1));
  return opcionesDelDia({
    biblioteca, situacion, fecha,
    meta: { casilla: ciclo.casilla, aspecto: ciclo.aspecto },
    ambito: AMBITOS.includes(vispera?.ambito_manana) ? vispera.ambito_manana : null,
    historial: dias.filter(esRetoNuevo).map((d) => ({ fecha: d.fecha, ofrecidas: Array.isArray(d.ofrecidas) ? d.ofrecidas : [], elegida: d.reto_id })),
  });
}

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

/** Lo que se guarda en la fila del día al elegir una opción (falta `elegido_en`, que pone quien guarda). */
export function camposDeEleccion({ opcion, opciones, ciclo, cita = null, temperamento = null }) {
  return {
    reto_id: opcion.id, opcion: opcion.ambito, texto: opcion.texto,
    ofrecidas: opciones.map((o) => o.id),
    casilla: ciclo.casilla, virtud: ciclo.virtud,
    cita_id: cita?.id ?? null, temperamento,
  };
}

// ───────────── Con quién ─────────────

// El grupo de «Tu entorno» que corresponde al ámbito de un reto. Los retos «para mí» no tienen persona.
const GRUPO_DE_AMBITO = { profesional: 'trabajo', familiar: 'familia', social: 'amigos' };

/** El grupo de «Tu entorno» del reto de un día ('trabajo' | 'familia' | 'amigos'), o null si no aplica. */
export const grupoDelReto = (dia) => (esRetoNuevo(dia) ? GRUPO_DE_AMBITO[dia.opcion] ?? null : null);

const comparable = (s) => String(s ?? '').normalize('NFD').replace(/[\u0300-\u036f]/g, '').replace(/\s+/g, ' ').trim().toLowerCase();

/** El nombre tal como se guarda en la ficha: sin espacios de más y en su máximo de 40 caracteres. */
export const nombreLimpio = (nombre) => String(nombre ?? '').replace(/\s+/g, ' ').trim().slice(0, 40);

/**
 * La ficha que ya existe con ese nombre en ese grupo (sin distinguir mayúsculas ni acentos), o null. Así
 * escribir «ana» no crea una segunda Ana. Fuera del grupo no se busca: puede haber otra Ana en el trabajo.
 */
export function buscarPersona(lista, grupo, nombre) {
  const n = comparable(nombre);
  if (!n) return null;
  return lista.find((p) => p.grupo === grupo && comparable(p.nombre) === n) ?? null;
}

// ───────────── Cita ─────────────

// El tema de las citas (hoja de citas de la biblioteca antigua) que corresponde a cada virtud.
const TEMA_DE_VIRTUD = {
  prudencia: 'Prudencia', fortaleza: 'Fortaleza', dominio: 'Dominio de sí',
  justicia: 'Justicia', magnanimidad: 'Magnanimidad', humildad: 'Humildad',
};

/**
 * La cita de un día: una de la virtud de la meta. Si el día ya tiene cita guardada, es esa. Si no, entre
 * las aprobadas de la mañana con ese tema, la que lleva más tiempo sin enseñarse (o nunca); a igualdad, el
 * orden de la biblioteca. Sin ninguna: null.
 */
export function citaDeVirtud({ citas, virtud, dias = [], fecha }) {
  const fila = dias.find((d) => d.fecha === fecha && d.cita_id);
  const fijada = fila && citas.find((c) => c.id === fila.cita_id);
  if (fijada) return fijada;
  const candidatas = citas.filter((c) => c.validacion === 'aprobado' && c.momento === 'manana' && c.tema === TEMA_DE_VIRTUD[virtud]);
  if (!candidatas.length) return null;
  const ultima = {};
  for (const d of dias) if (d.cita_id && d.fecha !== fecha && !(ultima[d.cita_id] > d.fecha)) ultima[d.cita_id] = d.fecha;
  return candidatas.reduce((mejor, c) => ((ultima[c.id] ?? '') < (ultima[mejor.id] ?? '') ? c : mejor));
}

// ───────────── Noche ─────────────

/**
 * Por dónde va el examen de la noche según lo guardado del día (fila de camino_dia o null). Los pasos son
 * los del examen de Havard (docs/magna/contenidos-havard.es.md, 4.2):
 *  · null      → hoy no hay reto elegido: no hay examen.
 *  · 'vivido'  → paso 2, «¿Dónde viviste hoy la virtud?» (opcional; '' = saltada).
 *  · 'falto'   → paso 3, «¿Dónde te faltó?» y «¿Hiciste tu reto?» (se guardan juntos).
 *  · 'manana'  → paso 4, «¿Qué harás mañana, en concreto?» y cómo es su día de mañana; al guardar se cierra.
 *  · 'hecho'   → examen terminado.
 * El paso 1 (silencio) no guarda nada: la pantalla lo enseña al abrir el examen, antes de 'vivido'.
 * Entre 'falto' y 'manana' la pantalla pregunta con quién vivió el reto y repasa los hábitos de uno en uno
 * (lib/habitos.js: habitosPorRepasar); no son pasos guardados.
 * Un examen empezado con el orden anterior (reto respondido, sin «lo vivido») sigue por 'vivido' y encuentra
 * su respuesta al reto ya marcada en 'falto'.
 * Un día sin examen no bloquea nada: a la mañana siguiente se ofrece el reto igualmente.
 */
export function pasoDeNoche(dia) {
  if (!dia?.opcion) return null;
  if (dia.examen_en) return 'hecho';
  if (dia.vivido == null) return 'vivido';
  if (!CUMPLIDOS.includes(dia.cumplido)) return 'falto';
  return 'manana';
}

/** Los cuatro pasos del examen, en orden, para «Paso 2 de 4». */
export const PASOS_EXAMEN = ['silencio', 'vivido', 'falto', 'manana'];

/** ¿Ha empezado el examen de ese día sin terminarlo? (ya respondió algo). */
export const examenEmpezado = (dia) => Boolean(dia?.opcion && !dia.examen_en && (dia.vivido != null || dia.cumplido || dia.reflexion));

const nota = (texto, max) => String(texto ?? '').trim().slice(0, max);

/** Lo que se guarda en el paso 2 ('' = saltado). */
export const camposDeVivido = (texto) => ({ vivido: nota(texto, 500) });

/** Lo que se guarda en el paso 3: cómo fue el reto y, si lo escribe, dónde le faltó. */
export const camposDeFalto = (cumplido, texto) => ({ cumplido, falto: nota(texto, 500) });

/**
 * Lo que se guarda en el paso 4 y cierra el examen: cómo es su día de mañana y, si la base de datos admite
 * la columna (`conProposito`) y escribió algo, su propósito en una línea de 280 caracteres como mucho.
 */
export function camposDeCierre(ambito, proposito = '', { conProposito = false, ahora = new Date() } = {}) {
  const limpio = String(proposito ?? '').replace(/\s+/g, ' ').trim().slice(0, 280);
  return { ambito_manana: ambito, ...(conProposito && limpio ? { proposito: limpio } : {}), examen_en: ahora.toISOString() };
}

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
