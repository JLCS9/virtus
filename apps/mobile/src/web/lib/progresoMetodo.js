// Qué pasos del método (página pública de Formación) tiene hechos un usuario.
// Pasos: 1 test de temperamento, 2 test de carácter, 3-9 los cursos 1-7, 10 el certificado.
// Un curso cuenta como hecho con el mismo criterio que el portal (modulosCompletados).
import { pasosDelUsuario, modulosCompletados } from '../formacion/flujoModulo.js';

export const PASO_CERTIFICADO = 10;

export function pasosHechos({ kinds = [], respuestas = [], cursos = [] } = {}) {
  const hechos = new Set();
  if (kinds.includes('temperament')) hechos.add(1);
  if (kinds.includes('character')) hechos.add(2);

  cursos.forEach((curso, i) => {
    if (!curso || !Array.isArray(curso.pasos)) return;
    const num = i + 1;
    const completados = {};
    respuestas.forEach((r) => {
      if (Number(r.curso) === num && r.completado !== false) completados[r.contenido_id] = true;
    });
    if (modulosCompletados(pasosDelUsuario(curso, null), completados).completo) hechos.add(num + 2);
  });

  const todos = cursos.length === 7 && cursos.every((_, i) => hechos.has(i + 3));
  if (todos) hechos.add(PASO_CERTIFICADO);
  return hechos;
}
