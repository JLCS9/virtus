// La hoja de reflexión: la pantalla común a los tres flujos (reflexión diaria, de virtudes y de misión).
//
// Es un cuaderno, no un chat: arriba la pregunta y su subtexto; debajo, la hoja en blanco para escribir
// como en un diario. Ocupa toda la pantalla (AppShell esconde su cabecera y su barra en /app/reflexion).
// Abajo a la derecha, siempre a la vista y encima del teclado, dos botones y nada más:
//   · «Profundizar» añade a la hoja una nota breve de la IA sobre lo que ya hay escrito (api/magnaReflexion.mjs)
//     y deja debajo sitio para seguir escribiendo. No hay conversación: la nota no espera respuesta, y son
//     tres por hoja como mucho (MAX_PROFUNDIZAR); después el botón desaparece.
//   · La flecha («Siguiente») cierra la hoja: «¡Bien hecho!», con las palabras escritas y el tiempo.
//
// Esta pantalla NO guarda nada: al cerrar entrega el resultado a quien la monta (`onTerminar`), que decide
// dónde va. Lo escrito solo sale del navegador al pulsar «Profundizar».
import { useEffect, useLayoutEffect, useMemo, useRef, useState } from 'react';
import { useNavigate } from 'react-router-dom';
import { LocalLink as Link, useLocalPath, useT } from '../../i18n';
import { useSession } from '../../account/useSession';
import { usePersonas } from '../usePersonas';
import { descartadosLimpios, mencionados } from '../../lib/mencionados.js';
import { profundizar } from '../../account/magna';
import { useTemaReflexion } from '../../account/temaReflexion';
import { claveDeError } from '../../lib/mision.js';
import { registrar } from '../../account/eventos';
import { nuevoIdReflexion } from '../../lib/eventosApp.js';
import { borrarBorrador, claveDeBorrador, guardarBorrador, leerBorrador, limpiarBorradores } from '../../lib/borrador.js';
import { contarPalabras, cierreDe, conNota, hojaVacia, notasDe, puedeProfundizar, quedaProfundizar, textoDe } from '../../lib/reflexion.js';
import { FONT_BODY, FONT_SLAB, RADIO_PILL, botonSobreClaro, parrafo, rotulo, titulo } from '../tokens';
import Etiquetas from './Etiquetas';
import EntornoMencionado from './EntornoMencionado';
// La hoja define sus dos aspectos con colores fijos (no con las variables del portal).
import { BEIGE, INK, LINE, MUTED, NAVY } from '../../theme';

// Los dos aspectos de la hoja. Todo lo que pinta esta pantalla toma el color de aquí (variables --h-*).
const TEMA = {
  claro: { fondo: BEIGE, fondo0: 'rgba(244,241,234,0)', velo: 'radial-gradient(1100px 520px at 50% -8%, #fff 0%, rgba(255,255,255,0) 70%)', titulo: NAVY, tinta: INK, suave: MUTED, linea: LINE,
    boton: 'rgba(255,255,255,0.6)', borde: 'rgba(27,42,74,0.12)', principal: NAVY, sobrePrincipal: '#fff', ayuda: '#FDF3E7', ayudaBorde: '#E0B776' },
  oscuro: { fondo: '#0A0A0A', fondo0: 'rgba(10,10,10,0)', velo: 'none', titulo: '#F2F2F2', tinta: '#EDEDED', suave: '#A6A6A6', linea: '#2E2E2E',
    boton: 'rgba(255,255,255,0.08)', borde: 'rgba(255,255,255,0.14)', principal: '#F2F2F2', sobrePrincipal: '#0A0A0A', ayuda: '#2B2317', ayudaBorde: '#8A6A34' },
};
export const variablesDeTema = (tema) => Object.fromEntries(Object.entries(TEMA[tema] ?? TEMA.claro).map(([k, v]) => [`--h-${k}`, v]));
const V = (k) => `var(--h-${k})`;
// El fondo cubre toda la pantalla (también el del portal, que queda detrás); el contenido va encima.
export function Lienzo({ tema, dentro, claseDentro, children, ...resto }) {
  return (
    <section {...resto} style={variablesDeTema(tema)}>
      <div aria-hidden style={{ position: 'fixed', inset: 0, zIndex: 0, background: `${V('velo')}, ${V('fondo')}` }} />
      <div className={claseDentro} style={{ position: 'relative', zIndex: 1, maxWidth: 680, margin: '0 auto', ...dentro }}>{children}</div>
    </section>
  );
}

export const ESTILOS = `
  .vl-hoja { display: block; width: 100%; box-sizing: border-box; border: none; background: transparent; resize: none; overflow: hidden;
    padding: 0; margin: 0; font-family: ${FONT_BODY}; font-size: 18px; line-height: 1.75; color: var(--h-tinta); caret-color: var(--h-titulo); }
  /* El portal pone a todos los campos un borde y un halo al enfocarlos: aquí no, la hoja no tiene caja. */
  .vl-app textarea.vl-hoja, .vl-app textarea.vl-hoja:focus, .vl-hoja:focus { outline: none !important; border: none !important; border-radius: 0 !important; box-shadow: none !important; background: transparent !important; }
  .vl-hoja::placeholder { color: var(--h-suave); opacity: .75; }
  .vl-hoja-punto { width: 6px; height: 6px; border-radius: 50%; background: currentColor; opacity: .35; animation: vl-hoja-late 1.2s infinite ease-in-out; }
  .vl-hoja-punto:nth-child(2) { animation-delay: .2s; }
  .vl-hoja-punto:nth-child(3) { animation-delay: .4s; }
  @keyframes vl-hoja-late { 0%, 80%, 100% { opacity: .25; } 40% { opacity: .9; } }
  /* Mientras la IA piensa: el texto con un brillo que lo recorre, y un aro que respira en las pantallas de espera. */
  .vl-hoja-brillo { background: linear-gradient(90deg, var(--h-suave) 0%, var(--h-suave) 35%, var(--h-titulo) 50%, var(--h-suave) 65%, var(--h-suave) 100%); background-size: 220% 100%;
    -webkit-background-clip: text; background-clip: text; color: transparent; animation: vl-hoja-brillo 1.8s linear infinite; }
  @keyframes vl-hoja-brillo { from { background-position: 110% 0; } to { background-position: -110% 0; } }
  .vl-hoja-aro { position: relative; width: 56px; height: 56px; }
  .vl-hoja-aro::before, .vl-hoja-aro::after { content: ''; position: absolute; inset: 0; border-radius: 50%; border: 1.5px solid var(--h-titulo); opacity: 0; animation: vl-hoja-aro 2.6s ease-out infinite; }
  .vl-hoja-aro::after { animation-delay: 1.3s; }
  .vl-hoja-aro > span { position: absolute; inset: 22px; border-radius: 50%; background: var(--h-titulo); animation: vl-hoja-respira 2.6s ease-in-out infinite; }
  @keyframes vl-hoja-aro { 0% { transform: scale(.35); opacity: .55; } 100% { transform: scale(1); opacity: 0; } }
  @keyframes vl-hoja-respira { 0%, 100% { transform: scale(.8); opacity: .55; } 50% { transform: scale(1.15); opacity: 1; } }
  .vl-hoja-cursor { display: inline-block; width: 2px; height: 1em; margin-left: 2px; vertical-align: -0.12em; background: var(--h-titulo); animation: vl-hoja-late 1s infinite ease-in-out; }
  @media (prefers-reduced-motion: reduce) {
    .vl-hoja-punto, .vl-hoja-aro::before, .vl-hoja-aro::after, .vl-hoja-aro > span, .vl-hoja-cursor { animation: none; opacity: .6; }
    .vl-hoja-brillo { animation: none; color: var(--h-suave); background: none; }
  }
`;
const oculto = { position: 'absolute', width: 1, height: 1, overflow: 'hidden', clip: 'rect(0 0 0 0)', whiteSpace: 'nowrap' };
const ALTO_BOTON = 52;
const botonSuave = {
  fontFamily: FONT_BODY, fontSize: 17, fontWeight: 600, color: V('titulo'), background: V('boton'),
  border: `1px solid ${V('borde')}`, borderRadius: RADIO_PILL, padding: '0 24px', height: ALTO_BOTON, cursor: 'pointer',
  display: 'inline-flex', alignItems: 'center', justifyContent: 'center', minWidth: 148, backdropFilter: 'blur(8px)', WebkitBackdropFilter: 'blur(8px)',
};
const botonRedondo = {
  width: ALTO_BOTON, height: ALTO_BOTON, borderRadius: '50%', border: 'none', background: V('principal'), color: V('sobrePrincipal'), cursor: 'pointer',
  display: 'grid', placeItems: 'center', flex: 'none', padding: 0,
};
const botonCerrar = {
  width: 44, height: 44, borderRadius: '50%', display: 'grid', placeItems: 'center', color: V('titulo'),
  background: V('boton'), border: `1px solid ${V('borde')}`, flex: 'none',
};

// Lo que ocupa el teclado en pantalla (móvil): los botones se quedan justo encima.
function useTeclado() {
  const [alto, setAlto] = useState(0);
  useEffect(() => {
    const vv = window.visualViewport;
    if (!vv) return undefined;
    const medir = () => setAlto(0);
    medir();
    vv.addEventListener('resize', medir);
    vv.addEventListener('scroll', medir);
    return () => { vv.removeEventListener('resize', medir); vv.removeEventListener('scroll', medir); };
  }, []);
  return alto > 80 ? alto : 0;
}

// Lo que la persona ha dicho que no quiere añadir a su entorno: se recuerda en el dispositivo.
const claveNo = (userId) => `vl-entorno-no:${userId}`;
function leerDescartados(userId) {
  try { return descartadosLimpios(JSON.parse(localStorage.getItem(claveNo(userId)) ?? '[]')); } catch { return []; }
}
function descartar(userId, clave) {
  try { localStorage.setItem(claveNo(userId), JSON.stringify(descartadosLimpios([...leerDescartados(userId), clave]))); } catch { /* sin almacenamiento: se volverá a preguntar */ }
}

// Un tramo de la hoja: crece con lo que se escribe y no tiene borde ni caja.
function Tramo({ valor, onCambio, etiqueta, placeholder, enfocar, minimo }) {
  const ref = useRef(null);
  useLayoutEffect(() => {
    const ajustar = () => {
      const el = ref.current;
      if (!el) return;
      el.style.height = 'auto';
      el.style.height = `${Math.max(el.scrollHeight, minimo)}px`;
    };
    ajustar();
    window.addEventListener('resize', ajustar); // al girar el móvil cambia el ancho y, con él, las líneas
    return () => window.removeEventListener('resize', ajustar);
  }, [valor, minimo]);
  useEffect(() => { if (enfocar) ref.current?.focus({ preventScroll: false }); }, [enfocar]);
  return <textarea ref={ref} className="vl-hoja" value={valor} rows={1} maxLength={8000} aria-label={etiqueta} placeholder={placeholder} onChange={(e) => onCambio(e.target.value)} />;
}

// Que las notas las escribe una inteligencia artificial se dice una vez por dispositivo (bajo las notas de la
// primera hoja en que aparecen), no bajo cada nota: se recuerda en localStorage.
const AVISO_IA = 'vl-nota-ia-vista';
const avisoIaVisto = () => { try { return localStorage.getItem(AVISO_IA) === '1'; } catch { return false; } };

function Nota({ nota, avisarIa = false }) {
  const { t } = useT();
  if (nota.riesgo) {
    return (
      <aside role="alert" style={{ fontFamily: FONT_BODY, fontSize: 18, lineHeight: 1.55, color: V('tinta'), whiteSpace: 'pre-wrap', background: V('ayuda'), border: `1px solid ${V('ayudaBorde')}`, borderRadius: 14, padding: '12px 16px' }}>
        <span style={oculto}>{t('portal.reflexion.ayuda')}: </span>{nota.valor}
      </aside>
    );
  }
  return (
    <aside className="vl-entra" aria-busy={Boolean(nota.escribiendo)} style={{ borderLeft: `2px solid ${V('linea')}`, borderRadius: 0, paddingLeft: 16 }}>
      {nota.escribiendo && !nota.valor
        ? <p className="vl-hoja-brillo" style={{ fontFamily: FONT_SLAB, fontSize: 18, lineHeight: 1.6, margin: 0, display: 'inline-block' }}>{t('portal.reflexion.pensando')}</p>
        : <p style={{ fontFamily: FONT_SLAB, fontSize: 18, lineHeight: 1.6, color: V('titulo'), margin: 0, whiteSpace: 'pre-wrap' }}>{nota.valor}{nota.escribiendo && <span aria-hidden className="vl-hoja-cursor" />}</p>}
      {avisarIa && nota.origen === 'ia' && <p style={{ fontFamily: FONT_BODY, fontSize: 13, color: V('suave'), margin: '4px 0 0' }}>{t('portal.reflexion.nota_ia')}</p>}
    </aside>
  );
}

// `idGuardada`: el id de la reflexión recién guardada (si quien monta la hoja lo devuelve): con él se puede etiquetar.
// `onSeguir`: si hay algo más que enseñar después (a quién ha nombrado), el botón sigue en vez de salir.
function Cierre({ cierre, salirA, tema, idGuardada = null, onSeguir = null }) {
  const { t } = useT();
  const dato = { ...titulo(34), color: V('titulo'), display: 'block' };
  const pie = { ...parrafo, color: V('suave') };
  return (
    <Lienzo tema={tema} role="status" claseDentro="vl-entra" dentro={{ minHeight: 'calc(var(--vl-alto, 100dvh) - 120px)', display: 'flex', flexDirection: 'column', alignItems: 'center', justifyContent: 'center', textAlign: 'center', gap: 18 }}>
      <span aria-hidden style={{ width: 64, height: 64, borderRadius: '50%', background: V('principal'), color: V('sobrePrincipal'), display: 'grid', placeItems: 'center' }}>
        <svg width="30" height="30" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2.6" strokeLinecap="round" strokeLinejoin="round"><path d="M5 12.5l4.5 4.5L19 7.5" /></svg>
      </span>
      <h1 style={{ ...titulo(40), color: V('titulo') }}>{t('portal.reflexion.bien_hecho')}</h1>
      <dl style={{ display: 'flex', gap: 40, margin: '6px 0 14px' }}>
        <div><dd style={{ margin: 0 }}><span style={dato}>{cierre.palabras}</span></dd><dt style={pie}>{t(cierre.palabras === 1 ? 'portal.reflexion.palabra' : 'portal.reflexion.palabras')}</dt></div>
        <div><dd style={{ margin: 0 }}><span style={dato}>{t('portal.reflexion.minutos', { n: cierre.minutos })}</span></dd><dt style={pie}>{t('portal.reflexion.tiempo')}</dt></div>
      </dl>
      <Etiquetas id={idGuardada} />
      {onSeguir
        ? <button type="button" onClick={onSeguir} style={{ ...botonSobreClaro, background: V('principal'), color: V('sobrePrincipal') }}>{t('portal.reflexion.siguiente')}</button>
        : <Link to={salirA} style={{ ...botonSobreClaro, background: V('principal'), color: V('sobrePrincipal') }}>{t('portal.reflexion.listo')}</Link>}
    </Lienzo>
  );
}

/**
 * `pregunta` y `subtexto`: lo que se pregunta. `ficha`: rótulo opcional encima (virtud · aspecto, o la etapa).
 * `siguiente`: texto del botón de cerrar (cambia según el flujo). `onTerminar(cierre)`: recibe
 * { texto, notas, palabras, segundos, minutos, bloques } al cerrar; si devuelve una promesa, se espera a que
 * guarde. `accion`: { texto, onClick } un enlace discreto bajo el subtexto mientras la hoja está vacía
 * («Otra pregunta»). `contexto`: texto que se lee antes de la pregunta (en la misión, la frase que se está probando).
 * `paraNota`: { reto, virtud } que acompañan a «Profundizar» (el reto de hoy; la virtud de la hoja). No se enseñan.
 * Si `onTerminar` devuelve { seguir: true }, la hoja no se cierra: quien la monta pone la siguiente.
 * `intermedio(seguir)`: algo que enseñar entre la hoja y el «¡Bien hecho!» (el repaso de hábitos). `salirA`: adónde lleva «Listo» y la «×».
 */
export default function Reflexion({ pregunta, subtexto, contexto = null, paraNota = null, ficha = null, siguiente = null, onTerminar = null, intermedio = null, accion = null, salirA = '/app', medir = null }) {
  const { t, lang } = useT();
  const navigate = useNavigate();
  const lp = useLocalPath();
  const session = useSession();
  const usuario = session?.user ?? null;
  const entorno = usePersonas();
  const [avisarIa] = useState(() => !avisoIaVisto()); // solo en la primera hoja con notas de este dispositivo
  const huboRiesgo = useRef(false); // si salió la ayuda urgente, al cerrar no se pregunta por nadie
  const [bloques, setBloques] = useState(hojaVacia);
  // En cuanto se ha visto una nota de la IA con su aviso, ya no se repite en las hojas siguientes.
  useEffect(() => {
    if (avisarIa && bloques.some((b) => b.tipo === 'nota' && b.origen === 'ia')) { try { localStorage.setItem(AVISO_IA, '1'); } catch { /* sin almacenamiento: se avisará otra vez */ } }
  }, [avisarIa, bloques]);
  const [pidiendo, setPidiendo] = useState(false);
  const [aviso, setAviso] = useState(null); // clave i18n
  const [cierre, setCierre] = useState(null);
  const [fase, setFase] = useState('hoja'); // 'hoja' → 'intermedio' (si lo hay) → 'cierre'
  const [guardando, setGuardando] = useState(false);
  const [idGuardada, setIdGuardada] = useState(null);
  const guardado = useRef(false);
  const inicio = useRef(null); // cuándo escribió la primera letra
  const enfocar = useRef(0); // índice del bloque que debe recibir el cursor
  const teclado = useTeclado();
  const [tema] = useTemaReflexion();

  // Medición de la beta (eventos_app): `medir` = { flujo, virtud?, capitulo?, sesion?, ref? }. Solo ids y contadores.
  const reflexionId = useRef(null);
  if (reflexionId.current === null) reflexionId.current = nuevoIdReflexion();
  const comun = () => ({ reflexion_id: reflexionId.current, ...(medir ?? {}) });
  const profundizarN = useRef(0);
  const palabrasAlProfundizar = useRef(null); // palabras al pedir la primera nota
  const pasoN = useRef(0);
  useEffect(() => { if (medir) registrar('reflexion_empezar', comun()); }, []); // eslint-disable-line react-hooks/exhaustive-deps

  // El borrador: lo escrito se va guardando en el dispositivo y, si la hoja se cierra a medias (la app se
  // cierra, se sale sin querer), al volver a esta pregunta está ahí. Se borra al guardar la hoja (lib/borrador.js).
  const claveBorrador = claveDeBorrador(usuario?.id, pregunta);
  const recuperado = useRef(false);
  useEffect(() => {
    if (!claveBorrador || recuperado.current) return;
    recuperado.current = true;
    let almacen = null;
    try { almacen = localStorage; } catch { return; }
    limpiarBorradores(almacen);
    const previo = leerBorrador(almacen, claveBorrador);
    // Solo si aún no se ha escrito nada: lo que se está escribiendo ahora manda.
    if (previo) setBloques((bs) => (textoDe(bs) ? bs : previo[previo.length - 1].tipo === 'texto' ? previo : [...previo, { tipo: 'texto', valor: '' }]));
  }, [claveBorrador]);
  useEffect(() => {
    if (!claveBorrador || !recuperado.current || guardado.current || huboRiesgo.current) return undefined;
    const espera = setTimeout(() => {
      try { guardarBorrador(localStorage, claveBorrador, bloques.filter((b) => !b.escribiendo && (b.tipo !== 'nota' || b.valor.trim()))); } catch { /* sin almacenamiento */ }
    }, 500);
    return () => clearTimeout(espera);
  }, [claveBorrador, bloques]);
  const quitarBorrador = () => { try { borrarBorrador(localStorage, claveBorrador); } catch { /* sin almacenamiento */ } };

  // La flecha no cierra a la primera: guardar la hoja no tiene vuelta atrás, y estaba pegada a «Profundizar»
  // sin decir qué hacía (beta, dic-2026: se cerraba por un toque equivocado). El primer toque la convierte en un
  // botón con su nombre y avisa; el segundo guarda. Seguir escribiendo, o esperar unos segundos, la deja como estaba.
  const [armado, setArmado] = useState(false);
  useEffect(() => {
    if (!armado) return undefined;
    const espera = setTimeout(() => setArmado(false), 6000);
    return () => clearTimeout(espera);
  }, [armado]);

  const escribir = (i, valor) => {
    if (inicio.current === null) inicio.current = Date.now();
    setAviso(null);
    setArmado(false);
    setBloques((bs) => bs.map((b, j) => (j === i ? { ...b, valor } : b)));
  };

  // «Profundizar»: la nota aparece en la hoja desde el primer momento («Pensando…») y se va escribiendo
  // según llega. `ritmo` reparte las letras para que no entren a golpes; al acabar queda la nota definitiva.
  async function pedirNota() {
    if (pidiendo || !quedaProfundizar(bloques)) return;
    if (!puedeProfundizar(bloques)) { setAviso('portal.reflexion.poco'); return; }
    setPidiendo(true);
    setAviso(null);
    if (medir) {
      const antes = contarPalabras(textoDe(bloques));
      profundizarN.current += 1;
      if (palabrasAlProfundizar.current === null) palabrasAlProfundizar.current = antes;
      registrar('reflexion_profundizar', { ...comun(), n: profundizarN.current, palabras_antes: antes });
    }
    const i = bloques.length; // donde va la nota
    const ponNota = (cambios) => setBloques((bs) => bs.map((b, j) => (j === i ? { ...b, ...cambios } : b)));
    setBloques((bs) => [...bs, { tipo: 'nota', valor: '', origen: null, escribiendo: true }]);
    const quieto = window.matchMedia?.('(prefers-reduced-motion: reduce)').matches;
    let objetivo = '';
    let mostrado = 0;
    const paso = () => {
      if (mostrado >= objetivo.length) return;
      mostrado = Math.min(objetivo.length, mostrado + Math.max(1, Math.ceil((objetivo.length - mostrado) / 30)));
      ponNota({ valor: objetivo.slice(0, mostrado) });
    };
    const ritmo = setInterval(paso, 28);
    const alDia = () => new Promise((ok) => { const ver = () => (mostrado >= objetivo.length ? ok() : setTimeout(ver, 40)); ver(); });
    try {
      const r = await profundizar({ pregunta, texto: textoDe(bloques), notas: notasDe(bloques), reto: paraNota?.reto ?? null, virtud: paraNota?.virtud ?? null }, quieto ? null : (trozo) => { objetivo += trozo; });
      const final = String(r.nota ?? '');
      // Si el servidor la ha sustituido (reserva o ayuda), se empieza de nuevo con la definitiva.
      if (r.riesgo || quieto) { objetivo = final; mostrado = final.length; } else {
        if (!final.startsWith(objetivo)) mostrado = 0;
        objetivo = final;
        await alDia();
      }
      setBloques((bs) => { const con = [...bs.map((b, j) => (j === i ? { tipo: 'nota', valor: final, origen: r.origen ?? null, riesgo: Boolean(r.riesgo) } : b)), { tipo: 'texto', valor: '' }]; enfocar.current = con.length - 1; return con; });
    } catch (e) {
      setBloques((bs) => bs.filter((_, j) => j !== i));
      setAviso(e?.codigo === 'demasiadas_notas_hoy' ? 'portal.reflexion.demasiadas' : e?.codigo === 'sin_conexion' ? 'portal.reflexion.sin_conexion' : claveDeError(e?.codigo));
    } finally {
      clearInterval(ritmo);
      setPidiendo(false);
    }
  }

  // Cerrar la hoja. Si quien la monta guarda (`onTerminar` devuelve una promesa), se espera: si falla, la
  // hoja sigue abierta con lo escrito; si devuelve { riesgo, nota }, se enseña la ayuda antes de cerrar.
  async function cerrar() {
    if (guardando) return;
    setArmado(false);
    const c = { ...cierreDe(bloques, inicio.current === null ? 0 : (Date.now() - inicio.current) / 1000), bloques };
    if (!c.palabras) return;
    if (onTerminar && !guardado.current) {
      setGuardando(true);
      setAviso(null);
      try {
        const r = await onTerminar(c);
        guardado.current = true;
        quitarBorrador();
        if (typeof r?.id === 'string') setIdGuardada(r.id);
        if (r?.riesgo) {
          huboRiesgo.current = true;
          setBloques((bs) => { const con = conNota(bs, { valor: r.nota, origen: null, riesgo: true }); enfocar.current = -1; return con; });
          return;
        }
        if (r?.seguir) {
          guardado.current = false;
          pasoN.current += 1;
          if (medir) registrar('reflexion_siguiente', { ...comun(), paso: pasoN.current });
          return;
        }
      } catch (e) {
        if (medir) registrar('reflexion_siguiente_fallido', { ...comun(), paso: pasoN.current + 1, error: String(e?.codigo || e?.code || 'no_guardada').slice(0, 60) });
        setAviso('portal.reflexion.no_guardada');
        return;
      } finally {
        setGuardando(false);
      }
    }
    if (medir) {
      registrar('reflexion_cerrar', {
        ...comun(), palabras: c.palabras, segundos: c.segundos, profundizar_n: profundizarN.current,
        palabras_tras_profundizar: palabrasAlProfundizar.current === null ? 0 : Math.max(0, c.palabras - palabrasAlProfundizar.current),
      });
    }
    quitarBorrador();
    setCierre(c);
    setFase(intermedio ? 'intermedio' : 'cierre');
    window.scrollTo?.({ top: 0 });
  }

  // A quién ha nombrado y aún no está en su entorno. Se calcula una vez, al cerrar la hoja (las fichas que
  // se añadan después no cambian la lista a mitad de las preguntas).
  // eslint-disable-next-line react-hooks/exhaustive-deps
  const fijados = useRef(null);
  const nombrados = useMemo(() => {
    if (fijados.current) return fijados.current;
    if (!cierre || !usuario || entorno.cargando || entorno.error || huboRiesgo.current) return [];
    const m = usuario.user_metadata ?? {};
    return fijados.current = mencionados(cierre.texto, { idioma: lang, personas: entorno.lista, propios: [m.nombre, m.first_name, m.name, m.full_name].filter(Boolean), descartados: leerDescartados(usuario.id) });
  }, [cierre, usuario?.id, entorno.cargando]);

  if (cierre && fase === 'intermedio' && intermedio) return <Lienzo tema={tema} dentro={{ minHeight: 'calc(var(--vl-alto, 100dvh) - 120px)', display: 'flex', flexDirection: 'column', justifyContent: 'center' }}>{intermedio(() => setFase('cierre'))}</Lienzo>;
  if (cierre && fase === 'entorno') {
    return (
      <Lienzo tema={tema} dentro={{ minHeight: 'calc(var(--vl-alto, 100dvh) - 120px)', display: 'flex', flexDirection: 'column', justifyContent: 'center' }}>
        <EntornoMencionado candidatos={nombrados} user={usuario} menor={entorno.menor} onDescartar={(c) => descartar(usuario.id, c)} onAnadida={entorno.recargar} onFin={() => navigate(lp(salirA))} />
      </Lienzo>
    );
  }
  if (cierre) return <Cierre cierre={cierre} salirA={salirA} tema={tema} idGuardada={idGuardada} onSeguir={nombrados.length ? () => { setFase('entorno'); window.scrollTo?.({ top: 0 }); } : null} />;

  const hayTexto = Boolean(textoDe(bloques));
  const ultimo = bloques.length - 1;
  return (
    <Lienzo tema={tema} dentro={{ paddingBottom: 28 }} aria-labelledby="vl-reflexion">
      <style>{ESTILOS}</style>
      <div style={{ display: 'flex', alignItems: 'center', justifyContent: 'space-between', gap: 12, minHeight: 44 }}>
        <span style={{ ...rotulo, color: V('suave') }}>{ficha}</span>
        <Link to={salirA} aria-label={t('portal.reflexion.cerrar')} title={t('portal.reflexion.cerrar')} style={botonCerrar}>
          <svg width="20" height="20" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" aria-hidden><path d="M6 6l12 12M18 6L6 18" /></svg>
        </Link>
      </div>

      {contexto && <p style={{ ...parrafo, color: V('suave'), fontSize: 18, marginTop: 18, whiteSpace: 'pre-wrap' }}>{contexto}</p>}
      <h1 id="vl-reflexion" style={{ ...titulo(34), color: V('titulo'), marginTop: 18 }}>{pregunta}</h1>
      {subtexto && <p style={{ ...parrafo, color: V('suave'), fontSize: 18, marginTop: 10 }}>{subtexto}</p>}
      {accion && !hayTexto && (
        <button type="button" onClick={accion.onClick} style={{ alignSelf: 'flex-start', marginTop: 12, minHeight: 44, padding: 0, background: 'none', border: 'none', cursor: 'pointer', fontFamily: FONT_BODY, fontSize: 16, fontWeight: 600, color: V('titulo'), textDecoration: 'underline', textUnderlineOffset: 4 }}>{accion.texto}</button>
      )}

      <div aria-live="polite" data-guia="hoja-escribir" style={{ display: 'grid', gap: 18, marginTop: 22 }}>
        {bloques.map((b, i) => (b.tipo === 'nota'
          ? <Nota key={i} nota={b} avisarIa={avisarIa} />
          : <Tramo key={i} valor={b.valor} onCambio={(v) => escribir(i, v)} etiqueta={pregunta} enfocar={i > 0 && enfocar.current === i}
                   placeholder={t(i === 0 ? 'portal.reflexion.escribe' : 'portal.reflexion.sigue')} minimo={i === ultimo ? 96 : 32} />))}
      </div>

      {/* Los dos botones: fijos abajo a la derecha y, con el teclado abierto, justo encima de él. */}
      <div style={{ position: 'fixed', left: 0, right: 0, bottom: teclado, zIndex: 30, pointerEvents: 'none', padding: `36px clamp(18px, 4vw, 56px) calc(${teclado ? 12 : 22}px + env(safe-area-inset-bottom, 0px))`, background: `linear-gradient(${V('fondo0')}, ${V('fondo')} 34px)` }}>
        <div style={{ maxWidth: 680, margin: '0 auto' }}>
          {aviso && <p role="status" style={{ ...parrafo, color: V('suave'), textAlign: 'right', marginBottom: 10 }}>{t(aviso)}</p>}
          {armado && !aviso && <p role="status" style={{ ...parrafo, color: V('suave'), textAlign: 'right', marginBottom: 10 }}>{t('portal.reflexion.sin_vuelta')}</p>}
          <div data-guia="hoja-botones" style={{ display: 'flex', justifyContent: 'flex-end', alignItems: 'center', gap: 10, pointerEvents: 'auto', width: 'fit-content', marginLeft: 'auto' }}>
{/* Tres notas por hoja como mucho: después el botón desaparece y la hoja sigue siendo suya. */}
            {!armado && (pidiendo || quedaProfundizar(bloques)) && (
                        <button type="button" data-guia="hoja-profundizar" data-medir="profundizar" onClick={pedirNota} disabled={pidiendo} aria-busy={pidiendo} style={{ ...botonSuave, opacity: hayTexto ? 1 : 0.6 }}>
              {pidiendo
                ? <><span style={oculto}>{t('portal.reflexion.pensando')}</span><span aria-hidden style={{ display: 'inline-flex', gap: 5 }}><span className="vl-hoja-punto" /><span className="vl-hoja-punto" /><span className="vl-hoja-punto" /></span></>
                : t('portal.reflexion.profundizar')}
            </button>
            )}
            <button type="button" data-guia="hoja-cerrar" data-medir="cerrar" onClick={armado || guardando ? cerrar : () => setArmado(true)} disabled={!hayTexto || guardando || pidiendo} aria-busy={guardando} aria-label={siguiente ?? t('portal.reflexion.siguiente')} title={siguiente ?? t('portal.reflexion.siguiente')}
                    style={armado && !guardando ? { ...botonRedondo, width: 'auto', borderRadius: RADIO_PILL, padding: '0 20px 0 24px', display: 'inline-flex', alignItems: 'center', gap: 10, fontFamily: FONT_BODY, fontSize: 17, fontWeight: 600 } : { ...botonRedondo, opacity: hayTexto ? 1 : 0.35 }}>
              {armado && !guardando && <span>{siguiente ?? t('portal.reflexion.guardar_cerrar')}</span>}
              {guardando
                ? <span aria-hidden style={{ display: 'inline-flex', gap: 3 }}><span className="vl-hoja-punto" /><span className="vl-hoja-punto" /><span className="vl-hoja-punto" /></span>
                : <svg width="22" height="22" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2.2" strokeLinecap="round" strokeLinejoin="round" aria-hidden><path d="M9 5l7 7-7 7" /></svg>}
            </button>
          </div>
        </div>
      </div>
    </Lienzo>
  );
}
