// El curso de Formación que corresponde a la virtud de un ciclo y por dónde va la persona en él, para el
// botón de la pestaña Camino («Continuar: Humildad, módulo 2 · 8 min»). Lógica pura, sin React ni red.
import { continuarModulo, moduloDelPaso, pasosDelUsuario } from '../formacion/flujoModulo.js';

// Magnanimidad y humildad tienen curso propio; las cuatro cardinales comparten el Curso 4, cada una con
// sus módulos (campo `modulo` de los pasos de curso4.json).
const CURSO = {
  magnanimidad: { curso: 2 },
  humildad: { curso: 3 },
  prudencia: { curso: 4, modulos: [1, 2] },
  fortaleza: { curso: 4, modulos: [3, 4] },
  dominio: { curso: 4, modulos: [5, 6] },
  justicia: { curso: 4, modulos: [7, 8] },
};

/** El número de curso (2, 3 o 4) de una virtud, o null. Acepta 'dominio_de_si'. */
export const cursoDeVirtud = (virtud) => CURSO[virtud === 'dominio_de_si' ? 'dominio' : virtud]?.curso ?? null;

/**
 * Por dónde seguir en el curso de una virtud.
 *   datos        el JSON del curso ({ pasos }) que corresponde a la virtud.
 *   completados  { [pasoId]: … } (useModuloProgreso).
 *   temperamento { primary, secondary } o null (filtra los tests por temperamento).
 * Devuelve { paso, modulo, introduccion, empezado, completo }:
 *   paso         el primer paso sin hacer de los módulos de esa virtud (null si están todos hechos);
 *   modulo       el número de módulo que se enseña (null si no se sabe); introduccion: es la introducción;
 *   empezado     ya hay algo hecho en esos módulos; completo: están todos hechos.
 */
export function siguienteDeVirtud({ virtud, datos, completados = {}, temperamento = null }) {
  const def = CURSO[virtud === 'dominio_de_si' ? 'dominio' : virtud];
  if (!def || !datos?.pasos) return null;
  const pasos = pasosDelUsuario(datos, temperamento);
  const propios = def.modulos ? pasos.filter((p) => def.modulos.includes(p.modulo)) : pasos;
  const paso = continuarModulo(propios, completados);
  const empezado = propios.some((p) => completados[p.id]);
  if (!paso) return { paso: null, modulo: null, introduccion: false, empezado, completo: propios.length > 0 };

  // El módulo lo marca el vídeo que lo abre: el propio paso si es un vídeo, o el último vídeo anterior.
  const i = pasos.indexOf(paso);
  const video = [...pasos.slice(0, i + 1)].reverse().find((p) => p.tipo === 'video');
  const m = video ? moduloDelPaso(pasos, video.id) : null;
  return { paso, modulo: m?.introduccion ? null : m?.numero ?? null, introduccion: Boolean(m?.introduccion), empezado, completo: false };
}
