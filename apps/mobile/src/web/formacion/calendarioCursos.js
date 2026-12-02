// Calendario de desbloqueo de los cursos (clientes B2B: fechas por organización, centro o grupo
// que pone Admin). Aquí solo se decide, para la cuenta, si un curso está cerrado por fecha y qué
// texto enseñar («Se abre el 15 de diciembre»). Un curso cerrado por calendario NO se ofrece para
// comprar: solo dice cuándo se abre.
//
// Datos: el RPC de Admin `mi_calendario()` (sin parámetros) devuelve las entradas de quien llama
// [{ curso: 'curso3', modulo: null | n, fecha: 'AAAA-MM-DD' }] YA resueltas por capas (grupo ›
// centro › organización). Mientras la migración no esté aplicada el RPC falla y se trata como []:
// Formación no se rompe y nadie ve cambios.
//
// PENDIENTE: la lógica de fechas es de D1 (`src/lib/calendarioDesbloqueo.js`: desbloqueo,
// textoBloqueo), que aún no está en esta rama. Cuando llegue a main, `estadoCurso` pasa a ser
// desbloqueo(filas, { curso: `curso${n}` }) + textoBloqueo y se borran `diaISO`/`legible` de aquí.
// Por ahora solo cursos enteros (filas con modulo null); las de módulo, cuando se pinten en
// Modulo.jsx.
//
// Solo en desarrollo: `?calendario=3:2026-12-15,4:2027-01-15` simula que el curso 3 se abre el 15
// de diciembre y el 4 el 15 de enero (se recuerda en la pestaña); `?calendario=` lo quita.

import { tx, idiomaActual } from '../i18n';
import { supabase } from '../account/supabase';
import { useSession } from '../account/useSession';
import { useDatos } from '../account/useDatos';

const CLAVE = 'vl-calendario';
const MESES = ['enero', 'febrero', 'marzo', 'abril', 'mayo', 'junio', 'julio', 'agosto', 'septiembre', 'octubre', 'noviembre', 'diciembre'];

function simuladoEnDesarrollo() {
  if (!(process.env.NODE_ENV !== 'production') || typeof window === 'undefined') return [];
  try {
    const p = new URLSearchParams(window.location.search);
    if (p.has('calendario')) {
      const v = p.get('calendario');
      if (v) sessionStorage.setItem(CLAVE, v);
      else sessionStorage.removeItem(CLAVE);
    }
    return (sessionStorage.getItem(CLAVE) || '').split(',').map((s) => s.trim()).filter(Boolean).map((s) => {
      const [n, fecha] = s.split(':');
      return { curso: `curso${Number(n)}`, modulo: null, fecha };
    }).filter((e) => /^\d{4}-\d{2}-\d{2}$/.test(e.fecha || ''));
  } catch {
    return [];
  }
}

const diaISO = (d = new Date()) => `${d.getFullYear()}-${String(d.getMonth() + 1).padStart(2, '0')}-${String(d.getDate()).padStart(2, '0')}`;
const legible = (iso) => {
  const [a, m, d] = iso.split('-').map(Number);
  const idioma = idiomaActual();
  if (idioma !== 'es') {
    const loc = { en: 'en-GB', fr: 'fr-FR', ru: 'ru-RU' }[idioma] ?? idioma;
    return new Intl.DateTimeFormat(loc, { day: 'numeric', month: 'long', ...(a !== new Date().getFullYear() ? { year: 'numeric' } : {}) }).format(new Date(a, m - 1, d));
  }
  return `${d} de ${MESES[m - 1]}${a !== new Date().getFullYear() ? ` de ${a}` : ''}`;
};

async function pedirCalendario() {
  if (!supabase) return [];
  try {
    const { data, error } = await supabase.rpc('mi_calendario');
    return !error && Array.isArray(data) ? data : [];
  } catch {
    return [];
  }
}

export function useCalendarioCursos() {
  const session = useSession();
  const userId = session?.user?.id;
  const { datos } = useDatos(userId ? `calendario:${userId}` : null, pedirCalendario);
  const simulado = simuladoEnDesarrollo();
  const calendario = simulado.length ? simulado : (datos || []);
  const hoy = diaISO();
  return {
    // → { cerrado: boolean, texto: 'Se abre el …' | '' }. Se abre EL MISMO DÍA de la fecha.
    estadoCurso: (n) => {
      const fechas = calendario
        .filter((e) => e.curso === `curso${n}` && e.modulo == null && e.fecha > hoy)
        .map((e) => e.fecha).sort();
      if (!fechas.length) return { cerrado: false, texto: '' };
      return { cerrado: true, texto: tx('portal.formacion.se_abre', { fecha: legible(fechas.at(-1)) }) };
    },
  };
}
