// El borrador de una hoja de reflexión, en el dispositivo. La hoja solo se guarda en el servidor al cerrarla;
// si la app se cerraba a medias (en Android pasa al salir un momento a otra aplicación), lo escrito se perdía y
// había que empezar otra vez (beta, dic-2026). Aquí se va guardando mientras se escribe y se borra al cerrar la
// hoja. Vale unos días y es solo de esa persona y de esa pregunta. Módulo sin React, para poder probarlo.
const PREFIJO = 'vl-borrador:';
const DIAS = 3;
const MAX = 60000; // caracteres: una hoja muy larga no se guarda entera en el dispositivo

/** Número corto y estable a partir de un texto (no es para seguridad: solo para no usar la pregunta como clave). */
function huella(texto) {
  let h = 5381;
  for (const c of String(texto)) h = ((h * 33) ^ c.codePointAt(0)) >>> 0;
  return h.toString(36);
}

/** La clave del borrador de una pregunta para una persona; null si falta alguna de las dos. */
export const claveDeBorrador = (userId, pregunta) => (userId && pregunta ? `${PREFIJO}${userId}:${huella(pregunta)}` : null);

const limpios = (bloques) => (Array.isArray(bloques) ? bloques : [])
  .filter((b) => b && (b.tipo === 'texto' || b.tipo === 'nota') && typeof b.valor === 'string' && !b.riesgo)
  .map((b) => (b.tipo === 'nota' ? { tipo: 'nota', valor: b.valor, origen: b.origen ?? null } : { tipo: 'texto', valor: b.valor }));

/** Guarda lo escrito (o lo borra si no hay nada). `almacen`: localStorage o algo con su forma. */
export function guardarBorrador(almacen, clave, bloques, ahora = Date.now()) {
  if (!almacen || !clave) return;
  try {
    const b = limpios(bloques);
    if (!b.some((x) => x.tipo === 'texto' && x.valor.trim())) return void almacen.removeItem(clave);
    const json = JSON.stringify({ cuando: ahora, bloques: b });
    if (json.length <= MAX) almacen.setItem(clave, json);
  } catch { /* sin almacenamiento o lleno: se sigue sin borrador */ }
}

/** Los bloques guardados, o null si no hay, han caducado o no se entienden. */
export function leerBorrador(almacen, clave, ahora = Date.now()) {
  if (!almacen || !clave) return null;
  try {
    const v = JSON.parse(almacen.getItem(clave) ?? 'null');
    if (!v || typeof v.cuando !== 'number' || ahora - v.cuando > DIAS * 86400000) return null;
    const b = limpios(v.bloques);
    return b.some((x) => x.tipo === 'texto' && x.valor.trim()) ? b : null;
  } catch { return null; }
}

export function borrarBorrador(almacen, clave) {
  try { if (almacen && clave) almacen.removeItem(clave); } catch { /* nada que borrar */ }
}

/** Quita los borradores caducados (de cualquier persona): no deben quedarse en el dispositivo. */
export function limpiarBorradores(almacen, ahora = Date.now()) {
  try {
    const claves = [];
    for (let i = 0; i < almacen.length; i += 1) { const k = almacen.key(i); if (k?.startsWith(PREFIJO)) claves.push(k); }
    for (const k of claves) {
      let cuando = 0;
      try { cuando = JSON.parse(almacen.getItem(k))?.cuando ?? 0; } catch { /* ilegible: fuera */ }
      if (ahora - cuando > DIAS * 86400000) almacen.removeItem(k);
    }
  } catch { /* sin almacenamiento */ }
}
