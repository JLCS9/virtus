import { useMemo } from 'react';
import { supabase } from '../account/supabase';
import { useSession } from '../account/useSession';
import { useDatos } from '../account/useDatos';
import { pasosHechos } from '../lib/progresoMetodo';

const NADA = new Set();

// Los cursos solo se descargan si hay sesión: hacen falta para aplicar el mismo criterio de
// «curso completado» que el portal.
async function cargar(userId) {
  // La estructura de los 7 cursos sale de la base de datos (formacion_indice; el contenido ya no va en la web).
  const [tests, respuestas, indice] = await Promise.all([
    supabase.from('test_results').select('kind').eq('user_id', userId).in('kind', ['temperament', 'character']),
    supabase.from('respuestas').select('contenido_id, curso, completado').eq('user_id', userId),
    supabase.rpc('formacion_indice'),
  ]);
  if (tests.error) throw tests.error;
  if (respuestas.error) throw respuestas.error;
  if (indice.error) throw indice.error;
  const cursos = [1, 2, 3, 4, 5, 6, 7].map((n) => (indice.data ?? []).find((c) => Number(c.curso) === n) ?? { pasos: [] });
  return [...pasosHechos({
    kinds: (tests.data ?? []).map((r) => r.kind),
    respuestas: respuestas.data ?? [],
    cursos,
  })];
}

// Pasos del método que el usuario con sesión ya tiene hechos (Set de números; ver lib/progresoMetodo).
// Sin sesión, vacío. En desarrollo, `?hechos=1,2,3` los simula para ver el diseño.
export function useProgresoMetodo() {
  const session = useSession();
  const userId = session?.user?.id ?? null;
  const { datos } = useDatos(supabase && userId ? `metodo:${userId}` : null, () => cargar(userId));

  return useMemo(() => {
    if ((process.env.NODE_ENV !== 'production') && typeof window !== 'undefined') {
      const simulados = new URLSearchParams(window.location.search).get('hechos');
      if (simulados) return new Set(simulados.split(',').map(Number));
    }
    return datos ? new Set(datos) : NADA;
  }, [datos]);
}
