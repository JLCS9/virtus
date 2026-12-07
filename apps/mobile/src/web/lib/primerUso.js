// Recorridos de primer uso: lo que ve quien acaba de terminar el onboarding. Lógica pura, sin React.
// Son DOS visitas independientes, cada una cuando la persona llega a su página:
//   · hoy     tras la frase del día (sola; la pinta Hoy): el reto; las virtudes, entrando en una para ver su
//             definición, las frases y qué se hace con ellas, y vuelta a Hoy; y la primera reflexión, que es
//             la de la misión (su primera pantalla: escribirla o empezar a descubrirla). Dentro de la hoja, cómo se escribe, «Profundizar» y cómo se cierra.
//   · camino  la primera vez que abre Camino: qué hay en la página, el primer hábito, la primera persona.
// Cada cambio de página lo anuncia el botón que lo hace («Abrir una virtud», «Volver a Hoy», «Empezar»).
// Se enseñan una vez: el onboarding las deja pendientes en el navegador (no en la base de datos) y por dónde va
// cada una se guarda también ahí.

/** Segundos que se deja la frase sola antes de ofrecer «Continuar». */
export const SEGUNDOS_FRASE = 3;

/**
 * Los pasos de cada visita, en orden. `pagina`: en cuál se enseña (hoy, reflexion, virtud, camino). `ancla`: el
 * bloque que se señala (`data-guia`); sin ancla, la tarjeta sale sola, en el centro (presenta la página).
 * `libre`: no se señala ni se oscurece nada: la página entera queda a la vista y se puede usar (deslizar, cambiar
 * el fondo) con la tarjeta abajo.
 * `lado`: dónde va la tarjeta, si no debe decidirse sola (en la hoja, abajo: arriba taparía la pregunta).
 * `opcional`: si el bloque no está en la página, el paso se salta solo. `espera`: el bloque puede tardar (antes
 * hay otra pantalla): mientras no esté, no se pinta nada. `en_vez_de`: solo se enseña si falta ese otro paso.
 * `pide`: el paso espera a que la persona haga algo en la página (`fondo`: cambiar el fondo; `deslizar`: pasar a
 * otra tarjeta); la página avisa con `avisarHecho`. Con `solo`, al hacerlo pasa solo al siguiente; sin él, el paso
 * queda marcado como hecho y aparece «Siguiente».
 * `accion`: lo que hace el botón principal:
 *   · (nada)    pasa al siguiente.
 *   · clic      pulsa lo señalado, o el bloque `pulsa` que hay dentro (y la página cambia sola).
 *   · volver    vuelve a Hoy.
 *   · hacer     es una invitación (crear un hábito, añadir a una persona): el botón principal abre su ventana
 *               en la misma página y el recorrido se aparta hasta que se cierra; «Ahora no» sigue sin hacerlo. `hacer` dice qué se abre.
 *   · fin       termina la visita y deja a la persona donde está.
 */
export const VISITAS = {
  hoy: [
    { id: 'reto', pagina: 'hoy', ancla: 'reto' },
    { id: 'virtudes', pagina: 'hoy', ancla: 'virtudes', pulsa: 'virtud-actual', accion: 'clic' },
    // En la página de una virtud se aprende haciéndolo: primero cambiar el fondo (al hacerlo, pasa solo al
    // siguiente); después deslizar hacia arriba (queda marcado como hecho y se sigue con «Siguiente»).
    { id: 'fondo', pagina: 'virtud', ancla: null, libre: true, pide: 'fondo', solo: true },
    { id: 'deslizar', pagina: 'virtud', ancla: null, libre: true, pide: 'deslizar' },
    { id: 'acciones', pagina: 'virtud', ancla: 'citas-acciones', accion: 'volver' },
    { id: 'mision', pagina: 'hoy', ancla: 'mision', opcional: true, accion: 'clic', tras: 'frase' },
    { id: 'reflexion', pagina: 'hoy', ancla: 'reflexion', accion: 'clic', en_vez_de: 'mision', tras: 'escribir' },
    // La primera pantalla de la misión (quien no tiene nada escrito): escribirla ya o «Todavía no la sé». Quien ya
    // empezó su cuaderno no la ve: el paso se salta solo cuando aparece la hoja.
    { id: 'frase', pagina: 'reflexion', ancla: 'mision-frase', espera: true, opcional: true },
    { id: 'escribir', pagina: 'reflexion', ancla: 'hoja-escribir', espera: true, lado: 'abajo' },
    { id: 'profundizar', pagina: 'reflexion', ancla: 'hoja-profundizar', espera: true, opcional: true },
    { id: 'cerrar', pagina: 'reflexion', ancla: 'hoja-cerrar', espera: true, accion: 'fin' },
  ],
  camino: [
    { id: 'camino', pagina: 'camino', ancla: null },
    { id: 'habitos', pagina: 'camino', ancla: 'habitos-camino', accion: 'hacer', hacer: 'habito' },
    { id: 'entorno', pagina: 'camino', ancla: 'entorno', accion: 'hacer', hacer: 'persona' },
    { id: 'historial', pagina: 'camino', ancla: 'historial', accion: 'fin' },
  ],
};
export const NOMBRES_VISITA = Object.keys(VISITAS);
/** Todos los pasos (los ids no se repiten entre visitas). */
export const PASOS = NOMBRES_VISITA.flatMap((v) => VISITAS[v].map((p) => ({ ...p, visita: v })));

export const pasoPorId = (id) => PASOS.find((p) => p.id === id) ?? null;
export const visitaDe = (id) => pasoPorId(id)?.visita ?? null;
export const primerPaso = (visita = 'hoy') => VISITAS[visita][0].id;

/**
 * El id del paso siguiente, o null si era el último. `hecho`: la persona hizo lo que el paso pedía (si el paso
 * dice `tras`, se va a ese); sin hacerlo (el bloque no estaba), al que le sigue en la lista.
 */
export function siguientePaso(id, { hecho = true } = {}) {
  const paso = pasoPorId(id);
  if (!paso) return null;
  if (hecho && paso.tras) return paso.tras;
  const lista = VISITAS[paso.visita];
  let i = lista.findIndex((p) => p.id === id) + 1;
  // Un paso «en vez de» otro solo toca si se llega a él sin haber hecho ese otro (es decir, justo detrás).
  if (hecho && lista[i]?.en_vez_de) i += 1;
  return lista[i]?.id ?? null;
}

/** Posición para «n de total», dentro de su visita (un paso y el que va en su lugar cuentan como uno). */
export function posicionDe(id) {
  const paso = pasoPorId(id);
  if (!paso) return { n: 0, total: 0 };
  const lista = VISITAS[paso.visita].filter((p) => (p.en_vez_de ? p.id === id : p.id !== paso.en_vez_de));
  return { n: lista.findIndex((p) => p.id === id) + 1, total: lista.length };
}

/**
 * Dónde vive cada página dentro del portal (sin idioma). Una página puede ser varias direcciones (en las de
 * prueba, las hojas). En las páginas de prueba se pasan otras.
 */
export const RUTAS_PORTAL = { hoy: '/app', virtud: '/app/citas', camino: '/app/camino', reflexion: '/app/reflexion', persona: '/app/personas/nueva' };

/**
 * En qué página de los recorridos está la persona, o null si está en otra parte. `ruta`: la dirección sin idioma.
 * Hoy y Camino son páginas exactas; la virtud y la reflexión, todo lo que cuelga de su dirección.
 */
export function paginaDe(ruta, rutas = RUTAS_PORTAL) {
  const r = (ruta || '').replace(/\/+$/, '') || '/';
  const cuelga = (base) => [].concat(base).some((b) => r === b || r.startsWith(`${b}/`));
  if (r === rutas.hoy) return 'hoy';
  if (r === rutas.camino) return 'camino';
  if (cuelga(rutas.virtud)) return 'virtud';
  if (cuelga(rutas.reflexion)) return 'reflexion';
  return null;
}

/**
 * Dónde va la tarjeta de explicación: abajo, salvo que tape lo señalado (entonces, arriba).
 * `rect`: { top, bottom } de lo señalado en la ventana; `alto`: alto de la ventana; `tarjeta`: alto de la tarjeta.
 */
export function ladoTarjeta(rect, alto, tarjeta) {
  if (!rect) return 'abajo';
  const libreAbajo = alto - rect.bottom;
  const libreArriba = rect.top;
  if (libreAbajo >= tarjeta + 24) return 'abajo';
  return libreArriba > libreAbajo ? 'arriba' : 'abajo';
}

/* ─── Por dónde va cada visita (en el navegador) ─── */

// La de Hoy conserva la clave de siempre.
const clave = (userId, visita) => (visita === 'hoy' ? `vl-primer-uso:${userId}` : `vl-primer-uso-${visita}:${userId}`);
/** Quien guarda avisa, para que el recorrido (montado en el marco del portal) se entere sin recargar. */
export const EVENTO_GUIA = 'vl-guia';
// (Después de lo que se esté pintando: puede guardarse mientras otra pantalla se monta.)
const avisar = () => { try { if (typeof globalThis.dispatchEvent === 'function') setTimeout(() => globalThis.dispatchEvent(new Event(EVENTO_GUIA)), 0); } catch { /* sin ventana */ } };

/** null (no hay visita), 'pendiente' (aún no ha empezado) o el id del paso por el que va. */
export function estadoGuia(userId, visita = 'hoy', almacen = globalThis.localStorage) {
  try {
    if (!userId) return null;
    const v = almacen?.getItem(clave(userId, visita));
    return v === 'pendiente' || visitaDe(v) === visita ? v : null;
  } catch { return null; }
}

/** El onboarding deja pendientes las tres visitas al terminar. */
export function dejarGuiaPendiente(userId, almacen = globalThis.localStorage) {
  try { if (userId) { NOMBRES_VISITA.forEach((v) => almacen?.setItem(clave(userId, v), 'pendiente')); avisar(); } } catch { /* sin almacenamiento */ }
}

/** A Hoy le falta empezar (toca la frase del día). */
export const guiaPendiente = (userId, almacen) => estadoGuia(userId, 'hoy', almacen) === 'pendiente';
export const guiaEnCurso = (userId, visita = 'hoy', almacen) => estadoGuia(userId, visita, almacen) !== null;

/** Apunta el paso por el que va (en la visita de ese paso). */
export function irAPaso(userId, id, almacen = globalThis.localStorage) {
  try { const v = visitaDe(id); if (userId && v) { almacen?.setItem(clave(userId, v), id); avisar(); } } catch { /* sin almacenamiento */ }
}

/** Da por vista una visita; sin decir cuál, las tres. */
export function cerrarGuia(userId, visita = null, almacen = globalThis.localStorage) {
  try { if (userId) { (visita ? [visita] : NOMBRES_VISITA).forEach((v) => almacen?.removeItem(clave(userId, v))); avisar(); } } catch { /* sin almacenamiento */ }
}

/**
 * Qué paso toca ahora, o null. `pagina`: dónde está la persona (de `paginaDe`; null = en otra parte).
 * La de Hoy, una vez empezada, manda; salvo que esté esperando a la hoja (pasos `espera`): entonces no estorba
 * fuera de ella. La de Camino empieza sola al llegar a Camino y, ya empezada, sigue viva en cualquier página
 * (para poder volver a ella tras añadir a una persona).
 * Devuelve { paso, empieza }: `empieza` = estaba pendiente y arranca ahora por su primer paso.
 */
export function pasoQueToca(userId, pagina, almacen = globalThis.localStorage) {
  const hoy = pasoPorId(estadoGuia(userId, 'hoy', almacen));
  if (hoy && (!hoy.espera || pagina === 'reflexion')) return { paso: hoy, empieza: false };
  const e = estadoGuia(userId, 'camino', almacen);
  if (e === 'pendiente') return pagina === 'camino' ? { paso: pasoPorId(primerPaso('camino')), empieza: true } : null;
  return e ? { paso: pasoPorId(e), empieza: false } : null;
}

/** La visita de Camino va por la mitad (ya empezó y no ha acabado): quien sale a añadir a una persona vuelve a ella. */
export const caminoAMedias = (userId, almacen) => Boolean(pasoPorId(estadoGuia(userId, 'camino', almacen)));

/** La página avisa de que la persona ha hecho lo que un paso pedía (`pide`): 'fondo' | 'deslizar'. */
export const EVENTO_HECHO = 'vl-guia-hecho';
export function avisarHecho(que) {
  try { if (typeof globalThis.dispatchEvent === 'function' && typeof globalThis.CustomEvent === 'function') globalThis.dispatchEvent(new CustomEvent(EVENTO_HECHO, { detail: que })); } catch { /* sin ventana */ }
}

/** Camino avisa con este evento cuando se cierra la ventana de crear un hábito: el recorrido vuelve. */
export const EVENTO_SIGUE = 'vl-guia-sigue';

/** El recorrido pide a Camino que abra la ventana de añadir a una persona (sin salir de la página). */
export const EVENTO_PERSONA = 'vl-guia-persona';

/** Quien revisa el recorrido en las páginas de prueba (desarrollo, sin sesión). */
export const USUARIO_PRUEBA = 'prueba';
