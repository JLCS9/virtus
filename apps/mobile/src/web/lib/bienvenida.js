// Lógica pura del onboarding de Magna (app/bienvenida/OnboardingMagna.jsx): qué pantallas tocan y qué
// combinaciones de temperamento existen. Sin React ni textos.

export const TEMPERAMENTOS = ['COL', 'MEL', 'SAN', 'FLE'];

// Los 12 perfiles de las guías: cada principal solo o con uno de sus dos secundarios posibles.
export const SECUNDARIOS = { COL: ['MEL', 'SAN'], MEL: ['COL', 'FLE'], SAN: ['COL', 'FLE'], FLE: ['MEL', 'SAN'] };

/** 'SAN' + 'COL' → 'SAN-COL'; sin secundario, 'SAN'. null si la combinación no es uno de los 12 perfiles. */
export function clavePerfil(primario, secundario = null) {
  if (!TEMPERAMENTOS.includes(primario)) return null;
  if (!secundario) return primario;
  return SECUNDARIOS[primario].includes(secundario) ? `${primario}-${secundario}` : null;
}

/** 'SAN-COL' → { primario: 'SAN', secundario: 'COL' }. */
export function partesDePerfil(clave) {
  const [primario = null, secundario = null] = String(clave ?? '').split('-');
  return clavePerfil(primario, secundario) ? { primario, secundario } : { primario: null, secundario: null };
}

/** Lo que se guarda en test_results cuando la persona elige su temperamento a mano. */
export function resultadoManual(primario, secundario = null, anterior = null) {
  const profileKey = clavePerfil(primario, secundario);
  if (!profileKey) return null;
  return { primario, secundario: secundario ?? null, profileKey, origen: 'manual', ...(anterior ? { segun_test: anterior } : null) };
}

/**
 * Las pantallas, en orden. Sin test de temperamento solo hay una: la que lleva a hacerlo.
 * `eligiendo` intercala la pantalla de elegir temperamento a mano tras la del resultado.
 */
export function pasosDe({ tieneTest, eligiendo = false }) {
  if (!tieneTest) return ['conocerte'];
  return ['temperamento', ...(eligiendo ? ['elegir'] : []), 'virtud', 'magna', 'privado', 'momento'];
}

/** El paso al que se va al avanzar o al volver; null si no hay. */
export function pasoVecino(pasos, actual, sentido) {
  const i = pasos.indexOf(actual);
  if (i < 0) return pasos[0] ?? null;
  return pasos[i + sentido] ?? null;
}
