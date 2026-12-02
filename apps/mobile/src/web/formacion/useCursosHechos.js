// ¿Qué cursos ha completado la cuenta? → { hechos: [true, false, …] (los 7), cuantos, listo }.
// Mismo cálculo que el listado de Formación (modulosCompletados sobre los pasos de cada curso); lo usa la página
// «Colabora con nosotros» (app/colaborar) para saber cuánto le falta para ser Amigo.
import { pasosDelUsuario, modulosCompletados } from './flujoModulo';
import { useModuloProgreso } from './useModulo';
import { useIndiceCursos } from './contenidoCursos';

export function useCursosHechos(userId) {
  const { cursos, listo } = useIndiceCursos();
  // Siempre los 7 hooks, en el mismo orden (reglas de los hooks).
  const progresos = [
    useModuloProgreso(userId, 'curso1', 1),
    useModuloProgreso(userId, 'curso2', 2),
    useModuloProgreso(userId, 'curso3', 3),
    useModuloProgreso(userId, 'curso4', 4),
    useModuloProgreso(userId, 'curso5', 5),
    useModuloProgreso(userId, 'curso6', 6),
    useModuloProgreso(userId, 'curso7', 7),
  ];
  const hechos = cursos.map((c, i) => modulosCompletados(pasosDelUsuario(c, null), progresos[i].completados ?? {}).completo);
  return { hechos, cuantos: hechos.filter(Boolean).length, listo };
}
