// Lógica pura de las citas por virtud (src/app/citas/Citas.jsx): qué citas tiene cada virtud y en qué orden
// se enseñan, una por pantalla, con una tarjeta de pregunta cada pocas citas.
//
// Las citas salen de src/data/camino-biblioteca.json (hoja «Citas» del Excel): solo las aprobadas y literales.
// De cada una se enseña el texto y el autor; `fuente` es interna y no se muestra.

// Tema de la biblioteca de citas para cada virtud de Hoy (ids de lib/hoyNuevo.js).
export const TEMA_DE_VIRTUD = {
  humildad: 'Humildad', magnanimidad: 'Magnanimidad', prudencia: 'Prudencia',
  fortaleza: 'Fortaleza', dominio_de_si: 'Dominio de sí', justicia: 'Justicia',
};

const vale = (c) => c && c.validacion === 'aprobado' && c.literal && typeof c.texto === 'string' && c.texto.trim();

/** Las citas de una virtud: [{ id, texto, autor }], en el orden de la biblioteca. */
export function citasDeVirtud(biblioteca, virtud) {
  const tema = TEMA_DE_VIRTUD[virtud];
  if (!tema) return [];
  return (biblioteca?.citas ?? []).filter((c) => vale(c) && c.tema === tema).map((c) => ({ id: c.id, texto: c.texto.trim(), autor: String(c.autor ?? '').trim() }));
}

/** Una cita por su id (para la hoja que se abre desde una cita y para el historial), o null. */
export function citaPorId(biblioteca, id) {
  const c = (biblioteca?.citas ?? []).find((x) => x.id === id);
  return vale(c) ? { id: c.id, texto: c.texto.trim(), autor: String(c.autor ?? '').trim() } : null;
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
// En qué orden se mezclan: dos citas por cada reto y cada hueco «para ti». El hueco va el segundo, para que
// lo personal se vea nada más empezar.
const PATRON = ['cita', 'idea', 'reto', 'cita'];

/**
 * Lo que llena los huecos «para ti» (tipo 'idea'), en orden: las citas que la IA ha elegido para la persona, con
 * la pregunta que las une a lo que ha vivido, alternadas con sus preguntas. `elegidas`: [{ id, pregunta }];
 * `citas`: las de la biblioteca entre las que se eligió; `ideas`: [{ pregunta, subtexto }].
 */
export function propiasDe({ elegidas = [], citas = [], ideas = [] } = {}) {
  const deCita = elegidas.flatMap((e) => { const cita = citas.find((c) => c.id === e?.id); return cita && typeof e.pregunta === 'string' && e.pregunta.trim() ? [{ tipo: 'cita', cita, paraTi: e.pregunta.trim() }] : []; });
  const deIdea = ideas.filter((i) => i && typeof i.pregunta === 'string').map((idea) => ({ tipo: 'idea', idea }));
  return intercalar([deCita, deIdea]);
}

/** Por cuál empezar en la visita número `visita` (0, 1, 2…) del día `dia`: cada vez que se entra, una distinta. */
export const inicioDe = (dia, visita) => (Math.trunc(Number(dia) || 0) + Math.max(0, Math.trunc(Number(visita) || 0)));

/**
 * Las tarjetas del recorrido, mezcladas: citas ({ tipo: 'cita', cita }), retos de la biblioteca tal cual
 * ({ tipo: 'reto', reto }) y huecos para las preguntas personales ({ tipo: 'idea', n }: la n-ésima que dé la
 * IA). Citas y retos empiezan cada día por uno distinto (`desde`). No se pierde ninguna cita ni ningún reto.
 */
export function tarjetasDe({ citas = [], retos = [], ideas = 0, desde = 0 } = {}) {
  const cola = { cita: girar(citas, desde).map((cita) => ({ tipo: 'cita', cita })), reto: girar(retos, desde).map((reto) => ({ tipo: 'reto', reto })), idea: Array.from({ length: Math.max(0, ideas) }, (_, n) => ({ tipo: 'idea', n })) };
  const tarjetas = [];
  for (let i = 0; cola.cita.length || cola.reto.length || cola.idea.length; i += 1) {
    const siguiente = cola[PATRON[i % PATRON.length]].shift();
    if (siguiente) tarjetas.push(siguiente);
  }
  return tarjetas;
}

/**
 * Al abrir una virtud: delante de todo, qué es esa virtud ({ tipo: 'definicion', virtud }) y, justo después, lo
 * primero «para ti» (se adelanta; el resto sigue en su orden): una cita elegida para la persona con su pregunta
 * si la hay; si no, el primer hueco personal (que se llena con lo primero que llegue, la cita antes que la pregunta).
 */
export function conDefinicion(tarjetas = [], virtud) {
  if (!virtud) return tarjetas;
  const conCita = tarjetas.findIndex((x) => x.tipo === 'cita' && x.paraTi);
  const i = conCita >= 0 ? conCita : tarjetas.findIndex((x) => x.tipo === 'idea');
  const resto = i < 0 ? tarjetas : [tarjetas[i], ...tarjetas.slice(0, i), ...tarjetas.slice(i + 1)];
  return [{ tipo: 'definicion', virtud }, ...resto];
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
