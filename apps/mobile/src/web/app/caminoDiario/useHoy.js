// Todo lo que necesita la pantalla Hoy para el reto y el cierre de la noche: el ciclo del usuario, las
// entornos de hoy con su reto, la cita y los pasos que le faltan hoy (ver lib/hoyGuiado.js). Un solo sitio
// para que el flujo guiado y la pantalla principal vean lo mismo.
import { useEffect, useState } from 'react';
import { useSearchParams } from 'react-router-dom';
import { admitePersona, guardarDia } from '../../account/caminoDiario';
import { leerPreferencias } from '../../account/preferencias';
import { useDatos } from '../../account/useDatos';
import retos from '../../app-i18n/biblioteca-retos.js';
import antigua from '../../app-i18n/camino-biblioteca.js';
import { textoDeOpcion } from '../../lib/retoAjustado.js';
import { sumarDias } from '../../lib/camino.js';
import { avanceDelCiclo, camposDeEleccion, citaDeVirtud, entornosPara, grupoDelReto, ofrecerHabito, virtudDeHabito } from '../../lib/diaCamino.js';
import { textoDeHabito } from '../../lib/habitos.js';
import { HORA_EXAMEN_POR_DEFECTO, aMinutos, examenAbierto, examenToca, fechaDelCamino, horaApertura, pasosDeHoy } from '../../lib/hoyGuiado.js';
import { tipoDe } from '../../lib/metas.js';
import { useCaminoDiario } from '../useCaminoDiario';
import { usePersonas } from '../usePersonas';

// Las citas siguen en la biblioteca antigua (se eligen por el tema, que es la virtud).
const CITAS = antigua.citas;
export const CITAS_POR_ID = Object.fromEntries(CITAS.map((c) => [c.id, c]));
const LINEAS = Object.fromEntries(retos.casillas.map((c) => [c.id, c.linea_de_trabajo]));
/** La línea de trabajo de una casilla ('HUM-COL' → «Reconocer dones y errores…»). */
export const lineaDe = (casilla) => LINEAS[casilla] ?? null;

export function useHoy(tempClave) {
  const camino = useCaminoDiario();
  const personas = usePersonas(); // para «¿con quién?»; si aún no han cargado, se pregunta cuando lleguen
  const [params] = useSearchParams();

  // La hora a la que toca el examen es la de reflexión que eligió en sus horarios.
  const horario = useDatos(camino.userId ? `horario:${camino.userId}` : null, async () => (await leerPreferencias()).preferencias.hora_reflexion);
  const horaExamen = horario.listo ? horario.datos : HORA_EXAMEN_POR_DEFECTO;

  // Reloj: se comprueba cada minuto por si llega la hora del examen con la pantalla abierta. En desarrollo,
  // `?hora=22:00` simula la hora para ver el flujo de la noche.
  const [reloj, setReloj] = useState(() => new Date());
  useEffect(() => {
    const id = setInterval(() => setReloj(new Date()), 60000);
    return () => clearInterval(id);
  }, []);
  const simulada = (process.env.NODE_ENV !== 'production') ? aMinutos(params.get('hora')) : null;
  const ahora = simulada === null ? reloj : new Date(2000, 0, 1, Math.floor(simulada / 60), simulada % 60);

  const cargando = camino.cargando || (!horario.listo && !horario.error);
  const tipo = tipoDe(tempClave);
  const { ciclo } = camino;
  const sinContenido = !tipo || !ciclo;
  const base = { camino, cargando, error: camino.error, sinContenido, horaExamen };
  if (cargando || camino.error || sinContenido) {
    return { ...base, pasos: [], hayReto: false, entornos: [], sugerido: null, conQuien: null, cita: null, propositoDeAyer: null, linea: null, habito: null, aceptado: false, examenHecho: false, toca: false, abierto: false, abre: horaApertura(horaExamen) };
  }

  const situacion = camino.situacion ?? {};
  const hoy = camino.hoy;
  const dia = camino.diaDeHoy;
  const aceptado = Boolean(dia?.opcion);
  const examenHecho = Boolean(dia?.examen_en);

  // Primero elige el entorno; entonces ve el reto que le toca en ese entorno.
  const { lista: deLaBiblioteca, sugerido } = aceptado ? { lista: [], sugerido: null } : entornosPara({ biblioteca: retos, ciclo, situacion, dias: camino.dias, fecha: hoy });
  // Cada reto, con el texto ajustado por el modelo propio si lo hay y sigue valiendo (lib/retoAjustado.js);
  // si no, el de la biblioteca. Lo que la persona acepte es lo que se guarda en el día.
  const entornos = deLaBiblioteca.map((e) => ({ ...e, opcion: { ...e.opcion, texto: textoDeOpcion(e.opcion, { ajustes: camino.ajustes, fecha: hoy, situacion }) } }));
  const cita = citaDeVirtud({ citas: CITAS, virtud: ciclo.virtud, dias: camino.dias, fecha: hoy });
  /** Acepta `opcion` como reto de hoy. Definitivo: el texto se guarda tal cual. `vistas` son los retos que
   *  llegó a ver antes de aceptar (para no repetírselos pronto). */
  const elegir = (opcion, vistas = [opcion]) => guardarDia(camino.userId, hoy, {
    ...camposDeEleccion({ opcion, opciones: vistas, ciclo, cita, temperamento: tipo.dominante }),
    elegido_en: new Date().toISOString(),
  });

  // «¿Con quién?»: solo en retos con otras personas (trabajo, familia, amigos) y si la base de datos lo admite.
  // `actual` es la ficha elegida (null si aún no hay). Un nombre nuevo se da de alta en ese grupo de Tu entorno.
  const grupo = grupoDelReto(dia);
  const conQuien = grupo && admitePersona() && !personas.cargando ? {
    grupo, lista: personas.lista, userId: camino.userId, recargar: personas.recargar,
    actual: dia.persona_id ? personas.porId[dia.persona_id] ?? null : null,
    guardar: async (personaId) => { await guardarDia(camino.userId, hoy, { persona_id: personaId }); camino.recargar(); },
  } : null;

  // Si el día vigente no es el del reloj, es que el examen de ayer está a medias: se deja terminar.
  const prorroga = simulada === null && hoy !== fechaDelCamino(ahora);
  const toca = prorroga || examenToca(ahora, horaExamen);
  const abierto = prorroga || examenAbierto(ahora, horaExamen); // antes, el examen está cerrado
  const abre = horaApertura(horaExamen);

  // Tras cualquier reto hecho o a medias se ofrece convertirlo en hábito.
  const habito = ofrecerHabito({ dia, habitos: camino.habitos, config: camino.configHabitos })
    ? { texto: textoDeHabito(dia.texto), virtud: virtudDeHabito(dia.virtud ?? ciclo.virtud), retoId: dia.reto_id }
    : null;

  const hayReto = aceptado || entornos.length > 0;
  return {
    ...base,
    ciclo, linea: lineaDe(ciclo.casilla), hayReto, entornos, sugerido, conQuien, cita, elegir,
    habito, aceptado, examenHecho, toca, abierto, abre,
    // Lo que se propuso anoche en el examen: se le recuerda por la mañana, al contemplar la frase.
    propositoDeAyer: camino.dias.find((d) => d.fecha === sumarDias(hoy, -1))?.proposito ?? null,
    pasos: pasosDeHoy({ hayContenido: hayReto, cicloTerminado: avanceDelCiclo(ciclo, hoy).terminado, situacionPendiente: !camino.situacion,
      // La mañana empieza por la contemplación de la frase del día (paso 'frase'), si hay frase.
      hayCita: Boolean(cita), retoAceptado: aceptado, examenHecho, examenToca: toca }),
  };
}
