// Estado del Camino diario del usuario: su ciclo (meta de carácter), su situación, sus días y sus hábitos
// con las casillas recientes. Si aún no tiene ciclo, se le abre el primero (lib/diaCamino.js: cicloInicial).
// Los hábitos cambian de estado solos (prueba → activo,
// consolidado, en revisión) con las reglas de lib/habitos.js y los números de la biblioteca.
// Con caché: al volver a una pantalla se ve al instante y se actualiza en segundo plano.
import { useEffect, useRef, useState } from 'react';
import { useSearchParams } from 'react-router-dom';
import { actualizarHabito, crearCiclo, leerCiclos, leerDias, leerHabitos, leerMarcas, leerRetosAjustados, leerSituacion } from '../account/caminoDiario';
import { useDatos } from '../account/useDatos';
import { useSession } from '../account/useSession';
import biblioteca from '../app-i18n/camino-biblioteca.js';
import { sumarDias } from '../lib/camino.js';
import { diaVigente, fechaDelCamino } from '../lib/hoyGuiado.js';
import { cicloInicial } from '../lib/diaCamino.js';
import { cambioDeEstado, fechasDe } from '../lib/habitos.js';
import { rachaDeCompromisos } from '../lib/rachaDias.js';
import { useCaracter } from './useCaracter';
import { useTemperamentoClave } from './useTemperamentoClave';

const CONFIG_HABITOS = biblioteca.habitos;
// Marcas que hacen falta: la ventana de consolidación, las semanas completas de revisión y todos los días
// del ciclo en curso (hasta 120, para pintarlos uno a uno en la pestaña Camino), con margen.
const DIAS_DE_MARCAS = 130;
const SIN_DATOS = { ciclos: [], situacion: null, dias: [], habitos: [], marcas: [], ajustes: [] };

async function leerCamino() {
  // Los ajustes de los retos (de ayer en adelante: «hoy» puede seguir siendo ayer hasta cerrar el examen).
  const [ciclos, situacion, dias, habitos, marcas, ajustes] = await Promise.all([leerCiclos(), leerSituacion(), leerDias(), leerHabitos(), leerMarcas(sumarDias(fechaDelCamino(), -DIAS_DE_MARCAS)), leerRetosAjustados(sumarDias(fechaDelCamino(), -1))]);
  return { ciclos, situacion, dias, habitos, marcas, ajustes };
}

/**
 * La racha (días seguidos con un reto aceptado), para la cabecera del portal. Lee los mismos datos que
 * useCaminoDiario (misma caché, una sola petición) pero sin sus efectos: no abre ciclos ni cambia hábitos.
 * null mientras no se sabe.
 */
export function useRacha() {
  const session = useSession();
  const userId = session?.user?.id;
  const { datos } = useDatos(userId ? `camino:${userId}` : null, leerCamino);
  if (!datos) return null;
  return rachaDeCompromisos(datos.dias, diaVigente(new Date(), datos.dias));
}

export function useCaminoDiario() {
  const session = useSession();
  const userId = session?.user?.id;
  const { datos, cargando, error, recargar } = useDatos(userId ? `camino:${userId}` : null, leerCamino);
  const { ciclos, situacion, dias, habitos, marcas, ajustes = [] } = datos ?? SIN_DATOS;
  const ciclo = ciclos.find((c) => !c.cerrado_en) ?? null;
  const temperamento = useTemperamentoClave();
  const caracter = useCaracter();
  // «Hoy» del Camino: acaba a la 01:00 y, si el examen de ayer está a medias, sigue siendo ayer hasta
  // terminarlo (ver lib/hoyGuiado.js). Se recalcula en cada render (Hoy refresca cada minuto).
  // Solo en desarrollo: `?dia=1` adelanta el día (mañana, pasado…) para ver las opciones de otro día o el fin
  // de ciclo sin esperar. Ojo: lo que se guarde con el día adelantado se guarda en esa fecha.
  const [params] = useSearchParams();
  const adelanto = (process.env.NODE_ENV !== 'production') ? Math.trunc(Number(params.get('dia'))) || 0 : 0;
  const hoy = sumarDias(diaVigente(new Date(), dias), adelanto);

  // Cambios de estado automáticos. Si falla el guardado no se reintenta en bucle: el estado no cambia.
  useEffect(() => {
    if (!datos) return;
    const cambios = habitos
      .map((h) => ({ h, c: cambioDeEstado(h, fechasDe(marcas, h.id), hoy, CONFIG_HABITOS) }))
      .filter((x) => x.c);
    if (!cambios.length) return;
    Promise.all(cambios.map(({ h, c }) => actualizarHabito(h.id, c))).then(recargar).catch(() => {});
  }, [datos, habitos, marcas, hoy, recargar]);

  // El primer ciclo: se abre solo en cuanto se conocen el temperamento y el test de carácter (si lo hay).
  // La virtud queda fijada ahí; un test hecho después se aplica en el ciclo siguiente. Un solo intento por
  // visita: si falla, no se reintenta en bucle.
  const intentado = useRef(false);
  const [sinCiclo, setSinCiclo] = useState(false); // no se pudo abrir
  const falta = Boolean(datos) && !ciclo && Boolean(temperamento.clave) && caracter.fila !== undefined;
  useEffect(() => {
    if (!falta || intentado.current) return;
    const nuevo = cicloInicial({ clave: temperamento.clave, valores: caracter.resultado?.valores ?? null, dias, hoy, hayCiclosCerrados: ciclos.length > 0 });
    if (!nuevo) return;
    intentado.current = true;
    crearCiclo(userId, nuevo).then(recargar).catch(() => setSinCiclo(true));
  }, [falta, temperamento.clave, caracter.resultado, dias, ciclos, hoy, userId, recargar]);

  return {
    // Mientras se abre el primer ciclo sigue «cargando»: sin ciclo no hay retos que enseñar.
    cargando: cargando || (falta && !sinCiclo), error, ciclo, situacion, dias, habitos, marcas, ajustes,
    recargar,
    userId,
    hoy,
    configHabitos: CONFIG_HABITOS,
    diaDeHoy: dias.find((d) => d.fecha === hoy) ?? null,
  };
}
