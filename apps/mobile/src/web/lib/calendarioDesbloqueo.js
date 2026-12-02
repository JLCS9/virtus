// Calendario de desbloqueo de la formación. Lógica pura, sin React ni red.
//
// Las fechas se acuerdan con el cliente al empezar la formación y las configura Admin (p. ej. curso 1 el 15 de
// septiembre, curso 2 el 15 de octubre). Después nadie las cambia salvo el DIRECTOR de la organización. Los demás
// solo las ven:
//   · el alumno ve el curso o módulo bloqueado, con la fecha en que se abre (Formación, lo pinta D2);
//   · el líder, el director y los colaboradores ven el calendario entero en su panel.
//
// Una entrada: { curso: 'curso2', modulo: null | 3, fecha: 'AAAA-MM-DD' }. Con modulo null bloquea el curso entero;
// con número, solo ese módulo. Sin entrada, el curso está abierto (quien no tiene calendario no ve cambios).
//
// Puede haber calendario en varias capas: grupo, centro y organización. Manda la capa MÁS CERCANA que defina ese
// curso o módulo (resolverCalendario), así un centro puede ir con otras fechas que el resto de la organización.

/** 'AAAA-MM-DD' de una fecha, en hora local (no UTC: a las 00:30 en España seguiría siendo «ayer» en UTC). */
export function diaISO(fecha = new Date()) {
  const d = fecha instanceof Date ? fecha : new Date(fecha);
  return `${d.getFullYear()}-${String(d.getMonth() + 1).padStart(2, '0')}-${String(d.getDate()).padStart(2, '0')}`;
}

const clave = (e) => `${e.curso}|${e.modulo ?? ''}`;

/**
 * Junta los calendarios de las capas, de la más cercana a la más lejana: [grupo, centro, organización].
 * Para cada curso/módulo se queda con la primera capa que lo define. Devuelve las entradas ordenadas por fecha,
 * con la capa de la que salen (`origen`: el índice en la lista).
 */
export function resolverCalendario(capas = []) {
  const vistas = new Map();
  capas.forEach((cal, origen) => {
    for (const e of cal ?? []) {
      if (!e?.curso || !/^\d{4}-\d{2}-\d{2}$/.test(e.fecha ?? '')) continue;
      if (!vistas.has(clave(e))) vistas.set(clave(e), { curso: e.curso, modulo: e.modulo ?? null, fecha: e.fecha, origen });
    }
  });
  return [...vistas.values()].sort((a, b) => a.fecha.localeCompare(b.fecha) || a.curso.localeCompare(b.curso) || (a.modulo ?? 0) - (b.modulo ?? 0));
}

/**
 * ¿Está bloqueado este curso (o este módulo de un curso) hoy? → { bloqueado, hasta: 'AAAA-MM-DD' | null }.
 * Un módulo está bloqueado si lo está su curso o si tiene su propia fecha futura. Se abre EL MISMO DÍA de la fecha.
 */
export function desbloqueo(calendario, { curso, modulo = null }, hoy = new Date()) {
  const dia = diaISO(hoy);
  const fechas = (calendario ?? [])
    .filter((e) => e.curso === curso && (e.modulo == null || (modulo != null && e.modulo === modulo)))
    .map((e) => e.fecha)
    .filter((f) => f > dia);
  if (!fechas.length) return { bloqueado: false, hasta: null };
  return { bloqueado: true, hasta: fechas.sort().at(-1) };
}

const MESES = ['enero', 'febrero', 'marzo', 'abril', 'mayo', 'junio', 'julio', 'agosto', 'septiembre', 'octubre', 'noviembre', 'diciembre'];

/** «15 de octubre» (y el año si no es el de hoy). */
export function fechaLegible(iso, hoy = new Date()) {
  if (!iso) return '';
  const [a, m, d] = iso.split('-').map(Number);
  return `${d} de ${MESES[m - 1]}${a !== hoy.getFullYear() ? ` de ${a}` : ''}`;
}

/** Texto para el alumno: «Se abre el 15 de octubre». */
export const textoBloqueo = (estado, hoy = new Date()) => (estado?.bloqueado ? `Se abre el ${fechaLegible(estado.hasta, hoy)}` : '');

/**
 * El calendario para pintarlo en un panel: una fila por entrada, con su título y su estado.
 * cursos: [{ id, titulo }]. estado: 'abierto' (ya pasó), 'siguiente' (la próxima en abrirse) o 'cerrado'.
 */
export function lineaDeTiempo(calendario, cursos = [], hoy = new Date()) {
  const dia = diaISO(hoy);
  const titulo = (id) => cursos.find((c) => c.id === id)?.titulo ?? id;
  const numero = (id) => Number(String(id).replace(/\D/g, '')) || null;
  let siguienteMarcado = false;
  return (calendario ?? []).map((e) => {
    let estado = e.fecha <= dia ? 'abierto' : 'cerrado';
    if (estado === 'cerrado' && !siguienteMarcado) { estado = 'siguiente'; siguienteMarcado = true; }
    const n = numero(e.curso);
    return {
      ...e, estado,
      etiqueta: e.modulo != null ? `Curso ${n} · módulo ${e.modulo}` : `Curso ${n}`,
      titulo: titulo(e.curso),
      fechaTexto: fechaLegible(e.fecha, hoy),
    };
  });
}
