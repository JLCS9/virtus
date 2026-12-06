// Lo que la API sabe de la reflexión diaria para Hoy: los días con reflexión y el reto sellado de hoy.
// Si la API no lo tiene (o falla), no es un error que contar: se sigue con lo que hay en el Camino.
import { estadoDiaria } from '../../account/magna';
import { useDatos } from '../../account/useDatos';

const VACIO = { dias: [], sellado: null };

export function useDiaria(userId, fecha) {
  const { datos, recargar } = useDatos(userId && fecha ? `diaria:${userId}:${fecha}` : null, () => estadoDiaria(fecha).catch(() => VACIO));
  return { ...(datos ?? VACIO), recargar };
}
