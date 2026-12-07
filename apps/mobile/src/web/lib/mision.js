// Descubrimiento de la misión (Magna) en el portal: lógica pura de lo que se enseña. Qué pregunta toca,
// qué repregunta el modelo y cuándo se cierra lo decide el servidor (api/magnaGuion.mjs); aquí solo se
// calcula por dónde va la persona a partir de su cuaderno.

/** Las cinco etapas, en orden, y la entrada del cuaderno que da cada una por hecha. */
export const ETAPAS_MISION = [
  { id: 'historia', entrada: 'historia' },
  { id: 'talentos', entrada: 'talentos' },
  { id: 'desafio', entrada: 'desafio' },
  { id: 'borrador', entrada: 'mision' },
  { id: 'prueba', entrada: 'accion' },
];

/** Días que se deja descansar entre una sesión y la siguiente (una o dos por semana). */
export const DIAS_ENTRE_SESIONES = 3;

const tiposDe = (entradas = []) => new Set(entradas.map((e) => e.tipo));

/** La etapa que toca ('historia' … 'prueba'), o null si el descubrimiento está completo. Igual que el servidor. */
export function etapaQueToca(entradas = []) {
  const hay = tiposDe(entradas);
  return ETAPAS_MISION.find((e) => !hay.has(e.entrada))?.id ?? null;
}

/** Cada etapa con su estado: 'hecha', 'actual' (la que toca) o 'pendiente'. */
export function progresoDeMision(entradas = []) {
  const hay = tiposDe(entradas);
  const toca = etapaQueToca(entradas);
  return ETAPAS_MISION.map((e) => ({ id: e.id, estado: hay.has(e.entrada) ? 'hecha' : e.id === toca ? 'actual' : 'pendiente' }));
}

/** Los tres capítulos del cuaderno de misión (api/magnaMisionCuaderno.mjs) y la declaración. */
export const SESIONES_MISION = ['historia', 'talentos', 'desafio', 'mision'];

/**
 * Por dónde va el descubrimiento: { n, total, etapa } (el capítulo que toca), o null si ya tiene misión.
 * Igual que el servidor: toca el primer capítulo sin cerrar; con los tres, escribir la frase.
 */
export function sesionDeMision(entradas = []) {
  const hay = tiposDe(entradas);
  if (hay.has('mision')) return null;
  const i = SESIONES_MISION.findIndex((e) => !hay.has(e));
  return { n: i + 1, total: SESIONES_MISION.length, etapa: SESIONES_MISION[i] };
}

// Las sesiones opcionales del cuaderno que la persona ha saltado se recuerdan en el navegador: en otro
// dispositivo se le vuelven a ofrecer (y puede volver a saltarlas).
const CLAVE_SALTADAS = 'vl-mision-saltadas';
export function sesionesSaltadas(almacen = globalThis.localStorage) {
  try { const v = JSON.parse(almacen?.getItem(CLAVE_SALTADAS) ?? '[]'); return Array.isArray(v) ? v.filter((x) => typeof x === 'string') : []; } catch { return []; }
}
export function saltarSesion(tema, almacen = globalThis.localStorage) {
  const lista = [...new Set([...sesionesSaltadas(almacen), tema])];
  try { almacen?.setItem(CLAVE_SALTADAS, JSON.stringify(lista)); } catch { /* sin almacén, vale para esta visita */ }
  return lista;
}

/** El borrador de misión vigente (texto), o null. */
export const misionDe = (entradas = []) => entradas.find((e) => e.tipo === 'mision')?.texto ?? null;

/**
 * ¿Se invita hoy a una sesión desde Hoy? Sí si queda alguna etapa y han pasado DIAS_ENTRE_SESIONES días
 * desde lo último que guardó en el cuaderno (o no ha guardado nada). `ahora` en milisegundos.
 */
export function tocaInvitar(entradas = [], ahora = Date.now()) {
  if (!etapaQueToca(entradas)) return false;
  const ultima = Math.max(0, ...entradas.map((e) => Date.parse(e.fecha) || 0));
  return !ultima || ahora - ultima >= DIAS_ENTRE_SESIONES * 86400000;
}

// Los motivos por los que el servidor no deja empezar una sesión, y la clave de texto que les corresponde.
const MOTIVOS = ['sin_suscripcion', 'menor_de_18', 'edad_desconocida', 'sin_temperamento', 'demasiadas_sesiones_hoy', 'descubrimiento_completo', 'sesion_caducada', 'sesiones_no_disponibles', 'cuaderno_no_disponible'];
/** La clave de texto (portal.mision.errores.*) para un código de error del servidor. */
export const claveDeError = (codigo) => `portal.mision.errores.${MOTIVOS.includes(codigo) ? codigo : 'general'}`;
