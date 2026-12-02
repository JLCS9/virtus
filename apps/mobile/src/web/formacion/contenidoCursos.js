// Contenido de los 7 cursos, desde la BASE DE DATOS (25-nov-2026).
//
// Antes los cursos (src/data/cursoN.json) iban dentro del código de la web y cualquiera podía leerlos sin pagar.
// Ahora viven en la tabla formacion_cursos y los entrega el servidor (supabase-migraciones/
// 20261125_formacion_cursos_en_bd.sql):
//   · useIndiceCursos()   → los 7 cursos con SOLO su estructura (títulos, módulos, tipos de paso). Para el listado de
//                           Formación, Perfil, el progreso, la virtud actual… Cada uno trae `bloqueado`.
//   · cargarCurso(n) / useCursoCompleto(n) → el curso entero si la cuenta lo tiene; si no, la estructura más el
//                           primer vídeo (vista previa). Lo decide el servidor, no la pantalla.
// El AVANCE de cada persona no cambia: va aparte (respuestas, progreso_curso), ligado a los ids de los pasos.
// La fuente del contenido está en api/contenido/cursos/ (la API lo sube a la base de datos al arrancar).
import { supabase } from '../account/supabase';
import { useSession } from '../account/useSession';
import { useDatos } from '../account/useDatos';
import { idiomaActual } from '../i18n';

// Idioma del contenido: el de la ruta (PortalGuard obliga a que coincida con el de la cuenta).
const idiomaContenido = () => { const i = idiomaActual(); return ['es', 'en', 'fr', 'ru'].includes(i) ? i : 'es'; };

// Llama a una función de cursos pidiendo el idioma. Mientras la base de datos no acepte `p_idioma`
// (cambio de Infra), repite la llamada sin él y entrega el español, como hasta ahora.
async function rpcConIdioma(nombre, params) {
  const idioma = idiomaContenido();
  if (idioma !== 'es') {
    const r = await supabase.rpc(nombre, { ...params, p_idioma: idioma });
    if (!r.error) return r;
  }
  return supabase.rpc(nombre, params);
}

/** Un curso vacío con su forma, para pintar mientras carga (sin pasos). */
export const cursoVacio = (n) => ({ id: `curso${n}`, titulo: '', curso: n, pasos: [], bloqueado: true, cargando: true });

async function leerIndice() {
  if (!supabase) return [];
  const { data, error } = await rpcConIdioma('formacion_indice', {});
  if (error) throw error;
  return Array.isArray(data) ? data : [];
}

/** Los 7 cursos (estructura). → { cursos: [curso1 … curso7] (vacíos mientras carga), listo } */
export function useIndiceCursos() {
  const session = useSession();
  const uid = session?.user?.id ?? null;
  const { datos, listo } = useDatos(uid ? `formacion-indice:${uid}:${idiomaContenido()}` : null, leerIndice);
  const cursos = [1, 2, 3, 4, 5, 6, 7].map((n) => datos?.find((c) => Number(c.curso) === n) ?? cursoVacio(n));
  return { cursos, listo };
}

// Cursos enteros ya pedidos en esta visita, por cuenta y número.
const cache = new Map();

// SOLO EN DESARROLLO: con VITE_CONTENIDO_LOCAL=1 (en .env.development.local, que no se sube), el
// curso se lee del fichero api/contenido/cursos/cursoN.json en vez de la base de datos, para ver un
// cambio de contenido antes de desplegar la API. En producción `(process.env.NODE_ENV !== 'production')` es falso y
// Vite elimina este código (y los ficheros) del paquete.
const contenidoLocal = () => (process.env.NODE_ENV !== 'production') && process.env.EXPO_PUBLIC_CONTENIDO_LOCAL === '1';

/** El curso n (entero o vista previa, según lo que tenga la cuenta). */
export async function cargarCurso(n) {
  if ((process.env.NODE_ENV !== 'production') && contenidoLocal()) {
    // Idioma de la dirección (/en/app/…): si ese curso está traducido, se lee su fichero; si no, el español.
    // Para revisar una traducción sin cambiar el idioma de la cuenta: localStorage 'vl-dev-idioma' = 'en'.
    let forzado = null;
    try { forzado = window.localStorage.getItem('vl-dev-idioma'); } catch { /* sin almacenamiento */ }
    const idioma = forzado || window.__vlRuta().split('/')[1];
    if (['en', 'fr', 'ru'].includes(idioma)) {
      try {
        const traducido = await Promise.reject(new Error('import dinámico no disponible en la app'));
        return { ...traducido.default, bloqueado: false };
      } catch { /* sin traducir todavía: se muestra en español */ }
    }
    const local = await Promise.reject(new Error('import dinámico no disponible en la app'));
    return { ...local.default, bloqueado: false };
  }
  if (!supabase) return cursoVacio(n);
  const { data: s } = await supabase.auth.getSession();
  const clave = `${s.session?.user?.id ?? 'anon'}:${n}:${idiomaContenido()}`;
  if (!cache.has(clave)) {
    const promesa = rpcConIdioma('formacion_curso', { p_curso: n }).then(({ data, error }) => {
      if (error) throw error;
      return data ?? cursoVacio(n);
    });
    cache.set(clave, promesa);
    promesa.catch(() => cache.delete(clave));
  }
  return cache.get(clave);
}

/** Olvida los cursos pedidos (al cambiar de cuenta o tras una compra). */
export const olvidarCursos = () => cache.clear();

/** El curso n entero (o su vista previa). → { curso (vacío mientras carga), listo } */
export function useCursoCompleto(n) {
  const session = useSession();
  const uid = session?.user?.id ?? null;
  const { datos, listo } = useDatos(uid && n ? `formacion-curso:${uid}:${n}:${idiomaContenido()}` : null, () => cargarCurso(n));
  return { curso: datos ?? cursoVacio(n), listo };
}
