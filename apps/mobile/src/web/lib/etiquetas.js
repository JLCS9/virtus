// Lógica pura de las etiquetas de las reflexiones (api/magnaEtiquetas.mjs valida lo mismo en el servidor).
export const MAX_ETIQUETAS = 8; // por reflexión
export const MAX_LARGO = 30;

const igual = (a, b) => a.toLocaleLowerCase() === b.toLocaleLowerCase();

/** El texto de una etiqueta tal como se guarda: sin espacios de más y con el largo máximo; '' si no vale. */
export const etiquetaLimpia = (x) => (typeof x === 'string' ? x.replace(/\s+/g, ' ').trim().slice(0, MAX_LARGO).trim() : '');

/** ¿Está esa etiqueta en la lista? (sin mirar mayúsculas) */
export const tieneEtiqueta = (lista = [], e) => lista.some((x) => igual(x, e));

/** Pone o quita una etiqueta. No pasa del máximo ni repite. */
export function alternarEtiqueta(lista = [], etiqueta) {
  const e = etiquetaLimpia(etiqueta);
  if (!e) return lista;
  if (tieneEtiqueta(lista, e)) return lista.filter((x) => !igual(x, e));
  return lista.length >= MAX_ETIQUETAS ? lista : [...lista, e];
}

/** Las que se ofrecen: las ya usadas por la persona y, detrás, las recién creadas que aún no estén. */
export function etiquetasOfrecidas(usadas = [], puestas = []) {
  return [...usadas, ...puestas.filter((p) => !tieneEtiqueta(usadas, p))];
}

/** Todas las etiquetas que aparecen en unas reflexiones, de la más usada a la menos. */
export function etiquetasDe(reflexiones = []) {
  const veces = new Map();
  for (const r of reflexiones) for (const e of r.etiquetas ?? []) {
    const k = e.toLocaleLowerCase();
    veces.set(k, { texto: veces.get(k)?.texto ?? e, n: (veces.get(k)?.n ?? 0) + 1 });
  }
  return [...veces.values()].sort((a, b) => b.n - a.n || a.texto.localeCompare(b.texto)).map((x) => x.texto);
}
