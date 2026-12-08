// Lógica pura de las citas por virtud (src/app/citas/Citas.jsx): qué citas tiene cada virtud y en qué orden
// se enseñan, una por pantalla, con una tarjeta de pregunta cada pocas citas.
//
// Las citas vienen de la base de datos, por la API (account/citas.js → api/magnaCitas.mjs): ya llegan filtradas por
// el idioma de la cuenta y por la dimensión espiritual. Cada una: { id, virtud, texto, autor }, donde `virtud` es
// el id de la biblioteca de retos ('dominio'…) o null si la cita es genérica (solo sale en la mezcla de «Citas»).

// Id de la biblioteca para cada virtud de Hoy (ids de lib/hoyNuevo.js): solo cambia «dominio de sí».
export const idDeBiblioteca = (virtud) => (virtud === 'dominio_de_si' ? 'dominio' : virtud);

const vale = (c) => c && typeof c.id === 'string' && typeof c.texto === 'string' && c.texto.trim();
const limpia = (c) => ({ id: c.id, texto: c.texto.trim(), autor: String(c.autor ?? '').trim() });

/** Las citas de una virtud (id de Hoy o de la biblioteca): [{ id, texto, autor }], en su orden. */
export function citasDeVirtud(citas, virtud) {
  const id = idDeBiblioteca(virtud);
  if (!id) return [];
  return (Array.isArray(citas) ? citas : []).filter((c) => vale(c) && c.virtud === id).map(limpia);
}

/** Las citas genéricas (sin virtud): solo salen en la mezcla de la pestaña «Citas». */
export function citasGenericas(citas) {
  return (Array.isArray(citas) ? citas : []).filter((c) => vale(c) && !c.virtud).map(limpia);
}

/** Una cita por su id (para la hoja que se abre desde una cita y para el historial), o null. */
export function citaPorId(citas, id) {
  const c = (Array.isArray(citas) ? citas : []).find((x) => x?.id === id);
  return vale(c) ? limpia(c) : null;
}

/** El día del año de una fecha 'AAAA-MM-DD' (1…366); 0 si no es una fecha. */
export function diaDelAnio(fecha) {
  const t = Date.parse(`${fecha}T12:00:00Z`);
  if (Number.isNaN(t)) return 0;
  return Math.round((t - Date.UTC(Number(String(fecha).slice(0, 4)), 0, 1, 12)) / 86400000) + 1;
}

/** Un reto base de la biblioteca de retos por su id: { id, texto } (sin la fuente, que es interna), o null. */
export function retoPorId(biblioteca, id) {
  if (typeof id !== 'string' || !id) return null;
  for (const c of biblioteca?.casillas ?? []) {
    const r = (c.retos ?? []).find((x) => x.id === id);
    if (r) return { id: r.id, texto: String(r.texto_base ?? '').trim() };
  }
  return null;
}

/** Mezcla varias listas tomando un elemento de cada una por turnos (para la página de Citas con todas las virtudes). */
export function intercalar(listas = []) {
  const colas = listas.map((l) => [...(l ?? [])]);
  const salida = [];
  while (colas.some((c) => c.length)) for (const c of colas) if (c.length) salida.push(c.shift());
  return salida;
}

/** La misma lista empezando por otro elemento (da la vuelta). */
export const girar = (lista, desde) => {
  const n = lista.length;
  if (!n) return [];
  const i = ((Math.trunc(desde) % n) + n) % n;
  return [...lista.slice(i), ...lista.slice(0, i)];
};
// En qué orden se mezclan: una cita, una tarjeta «para ti», una cita… Los retos ya no salen aquí (la persona
// recibe un reto al día, en Hoy).
const PATRON = ['cita', 'idea'];

/**
 * Lo que llena los huecos «para ti», en orden: las tarjetas que da la API (api/magnaVirtud.mjs → paraTi), que son
 * una pregunta personal ({ tipo: 'idea' }) o una cita elegida para la persona con la pregunta que la une a lo que
 * ha vivido ({ tipo: 'cita', cita }). `rutaDe`: el id de Hoy de cada virtud de la biblioteca.
 */
export function propiasDe(tarjetas = [], rutaDe = (v) => v) {
  return (Array.isArray(tarjetas) ? tarjetas : []).flatMap((t) => {
    if (!t || typeof t.pregunta !== 'string' || !t.pregunta.trim()) return [];
    const virtud = rutaDe(t.virtud) ?? null;
    if (t.tipo === 'cita') return vale(t.cita) ? [{ tipo: 'cita', cita: { ...limpia(t.cita), virtud }, paraTi: t.pregunta.trim() }] : [];
    return [{ tipo: 'idea', idea: { pregunta: t.pregunta.trim(), subtexto: typeof t.subtexto === 'string' ? t.subtexto : '' }, virtud }];
  });
}

/** Por cuál empezar en la visita número `visita` (0, 1, 2…) del día `dia`: cada vez que se entra, una distinta. */
export const inicioDe = (dia, visita) => (Math.trunc(Number(dia) || 0) + Math.max(0, Math.trunc(Number(visita) || 0)));

/**
 * Las tarjetas del recorrido, mezcladas: una cita ({ tipo: 'cita', cita }) y un hueco «para ti»
 * ({ tipo: 'idea', n }: lo n-ésimo que haya para la persona), por turnos. Las citas empiezan cada día por una
 * distinta (`desde`). No se pierde ninguna cita.
 */
export function tarjetasDe({ citas = [], ideas = 0, desde = 0 } = {}) {
  const cola = { cita: girar(citas, desde).map((cita) => ({ tipo: 'cita', cita })), idea: Array.from({ length: Math.max(0, ideas) }, (_, n) => ({ tipo: 'idea', n })) };
  const tarjetas = [];
  for (let i = 0; cola.cita.length || cola.idea.length; i += 1) {
    const siguiente = cola[PATRON[i % PATRON.length]].shift();
    if (siguiente) tarjetas.push(siguiente);
  }
  return tarjetas;
}

/**
 * Al abrir una virtud: delante de todo, qué es esa virtud ({ tipo: 'definicion', virtud }). Después, las tarjetas
 * en su orden: una cita y, a continuación, lo primero «para ti».
 */
export function conDefinicion(tarjetas = [], virtud) {
  if (!virtud) return tarjetas;
  return [{ tipo: 'definicion', virtud }, ...tarjetas];
}

/** ¿Es la primera vez que esta persona entra en esta virtud? Se recuerda en el dispositivo. */
const claveVista = (userId, virtud) => `vl-virtud-vista:${userId || 'anon'}:${virtud}`;
export function virtudSinVer(userId, virtud, almacen = globalThis.localStorage) {
  try { return Boolean(virtud) && almacen?.getItem(claveVista(userId, virtud)) !== '1'; } catch { return false; }
}
export function marcarVirtudVista(userId, virtud, almacen = globalThis.localStorage) {
  try { if (virtud) almacen?.setItem(claveVista(userId, virtud), '1'); } catch { /* sin almacenamiento */ }
}

/** La clave con la que se recuerda un «me gusta» y lo que se comparte de una tarjeta ya resuelta. */
export function claveDeTarjeta(t) {
  if (t.tipo === 'definicion') return null;
  if (t.tipo === 'cita') return `cita:${t.cita.id}`;
  if (t.tipo === 'reto') return `reto:${t.reto.id}`;
  return t.idea ? `idea:${t.idea.pregunta}` : null;
}
export function textoDeTarjeta(t) {
  if (t.tipo === 'cita') return `«${t.cita.texto}»${t.cita.autor ? `\n${t.cita.autor}` : ''}`;
  if (t.tipo === 'reto') return t.reto.texto;
  return t.idea?.pregunta ?? '';
}

/** Lo que se guarda de una tarjeta al darle «me gusta», para enseñarla después en Camino sin volver a buscarla. */
export function guardadoDe(t, virtud, fecha) {
  const k = claveDeTarjeta(t);
  if (!k) return null;
  const base = { k, tipo: t.tipo, virtud: virtud ?? null, fecha: fecha ?? null };
  if (t.tipo === 'cita') return { ...base, texto: t.cita.texto, autor: t.cita.autor ?? null };
  if (t.tipo === 'reto') return { ...base, texto: t.reto.texto };
  return { ...base, texto: t.idea.pregunta };
}

/** Los guardados válidos de lo que haya en el almacén (se ignora lo que no tenga clave y texto). */
export function guardadosLimpios(lista) {
  return Array.isArray(lista) ? lista.filter((x) => x && typeof x.k === 'string' && typeof x.texto === 'string' && ['cita', 'reto', 'idea'].includes(x.tipo)) : [];
}

/** Guarda o quita un «me gusta» (sin repetir, por su clave `k`; como mucho `max`, se van los más antiguos). */
export function alternarGusta(lista = [], item, max = 500) {
  if (!item?.k) return lista;
  return lista.some((x) => x.k === item.k) ? lista.filter((x) => x.k !== item.k) : [...lista, item].slice(-max);
}
