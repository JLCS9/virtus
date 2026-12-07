// Lo que la API sabe de la reflexión diaria para Hoy: los días con reflexión y el reto preparado para hoy.
// Si la API no lo tiene (o falla), no es un error que contar: se sigue con lo que hay en el Camino.
import { estadoDiaria, prepararReto } from '../../account/magna';
import { useDatos } from '../../account/useDatos';

const VACIO = { dias: [], sellado: null };

/** { dias, sellado, listo, recargar }. `listo`: ya se sabe si hay reto preparado (o que no se puede saber). */
export function useDiaria(userId, fecha) {
  const { datos, listo, error, recargar } = useDatos(userId && fecha ? `diaria:${userId}:${fecha}` : null, () => estadoDiaria(fecha).catch(() => VACIO));
  return { ...(datos ?? VACIO), listo: listo || Boolean(error), recargar };
}

/**
 * El reto de hoy tal como lo deja el servidor: el que preparó anoche al cerrar la reflexión o, si no hay,
 * uno que se prepara ahora (elige un reto base entre `candidatos` y lo personaliza: api/magnaReto.mjs).
 *   diaria      lo que devuelve useDiaria.
 *   candidatos  los retos base de su casilla, en su idioma (lib/retoBase.js: candidatosBase).
 *   activo      false si el día ya tiene reto por otra vía (el aceptado con el Hoy anterior): no se pide nada.
 * Devuelve { sellado, cargando }. `cargando`: se está preparando; conviene enseñar la animación de carga en
 * el sitio del reto, no un reto que luego cambie.
 */
export function useReto({ userId, fecha, diaria, candidatos = [], activo = true }) {
  const falta = Boolean(activo && userId && fecha && diaria.listo && !diaria.sellado && candidatos.length);
  const { datos, cargando } = useDatos(falta ? `reto:${userId}:${fecha}` : null, () => prepararReto({ fecha, candidatos }).catch(() => ({ sellado: null })));
  if (diaria.sellado || !activo) return { sellado: diaria.sellado ?? null, cargando: false };
  return { sellado: datos?.sellado ?? null, cargando: activo && Boolean(userId) && (!diaria.listo || (falta && cargando)) };
}
