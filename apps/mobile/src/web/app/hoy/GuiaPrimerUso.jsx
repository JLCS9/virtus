// Recorridos de primer uso (dic-2026): lo que ve quien acaba de terminar el onboarding, para no caer en una
// aplicación que no sabe usar. Son dos visitas separadas (lib/primerUso.js):
//   · Hoy: primero la frase del día, sola y a pantalla completa (`FraseInicial`, la pinta Hoy); después el reto;
//     las virtudes, entrando en una (cambiar el fondo y deslizar, haciéndolo; qué se hace con cada frase) y volviendo a Hoy; y la
//     primera reflexión, que es la de la misión. Dentro de la hoja: escribir, «Profundizar» y cómo se cierra.
//   · Camino, la primera vez que se abre: qué hay en la página, el primer hábito y la primera persona.
// `Recorrido` (montado en el marco del portal, AppShell) pinta la que toca. Lo señalado queda iluminado (el resto
// se oscurece) con un aro que late, y una tarjeta lo explica; un paso sin nada que señalar presenta la página
// con la tarjeta sola. El botón hace por la persona el clic que toca y dice adónde lleva; pulsar lo señalado hace
// lo mismo. Si sale a crear algo, el recorrido se aparta y queda un botón pequeño para seguirlo.
// Los bloques se localizan por `data-guia`. No guarda nada en la base de datos. Textos en `portal.hoy.guia.*`.
import { useCallback, useEffect, useLayoutEffect, useRef, useState } from 'react';
import { useLocation, useNavigate } from 'react-router-dom';
import { useLocalPath, useT } from '../../i18n';
import { EVENTO_GUIA, EVENTO_HECHO, EVENTO_PERSONA, EVENTO_SIGUE, RUTAS_PORTAL, SEGUNDOS_FRASE, cerrarGuia, guiaPendiente, irAPaso, ladoTarjeta, paginaDe, pasoPorId, pasoQueToca, posicionDe, siguientePaso } from '../../lib/primerUso.js';
import { registrar } from '../../account/eventos.js';
import { BEIGE, FONT_BODY, FONT_SLAB, GOLD_REF, INK, LH_COMPACT, LH_CUERPO, LS_TITULO, MUTED, NAVY, RADIO_PILL, RADIO_TARJETA, SOMBRA_XL, botonContorno, botonSobreClaro, rotulo, tarjeta } from '../tokens';

const CAPA = 1000; // por encima de la barra inferior del portal (950)
const MARGEN = 8;  // aire entre lo señalado y el borde iluminado
const ESPERA_OPCIONAL = 1500; // ms que se espera a un bloque opcional antes de saltarse su paso
const sinMovimiento = () => typeof window !== 'undefined' && window.matchMedia?.('(prefers-reduced-motion: reduce)').matches;
const bloque = (ancla) => document.querySelector(`[data-guia="${ancla}"]`);
// Lo que está en una capa fija (la barra inferior, la página de una virtud, los botones de la hoja) no se mueve
// con la página: no hay que desplazarse hasta ello.
const fijo = (el) => { for (let e = el; e && e !== document.body; e = e.parentElement) if (getComputedStyle(e).position === 'fixed') return true; return false; };
// Lo que se pulsa de verdad dentro de lo señalado (el enlace o el botón).
const pulsable = (el) => (el.matches('a, button') ? el : el.closest('a, button') ?? el.querySelector('a, button') ?? el);

const boton = { ...botonSobreClaro, fontSize: 18, padding: '14px 30px' };
const saltar = { fontFamily: FONT_BODY, fontSize: 16, color: MUTED, background: 'none', border: 'none', padding: '10px 12px', cursor: 'pointer', textDecoration: 'underline' };

const ESTILOS = `
  @keyframes vl-guia-sube { from { opacity: 0; transform: translateY(14px); } to { opacity: 1; transform: none; } }
  @keyframes vl-guia-late { 0% { transform: scale(1); opacity: 1; } 70% { transform: scale(1.035); opacity: 0; } 100% { transform: scale(1.035); opacity: 0; } }
  @keyframes vl-guia-entra { from { opacity: 0; } to { opacity: 1; } }
  .vl-guia-frase { animation: vl-guia-entra 400ms ease backwards; }
  .vl-guia-sube { animation: vl-guia-sube 700ms cubic-bezier(.22,.61,.36,1) backwards; }
  .vl-guia-foco { transition: width 320ms cubic-bezier(.22,.61,.36,1), height 320ms cubic-bezier(.22,.61,.36,1); animation: vl-guia-entra 300ms ease backwards; }
  .vl-guia-aro { animation: vl-guia-late 1.8s ease-out infinite; }
  .vl-guia-foco::after { content: ''; position: absolute; inset: 0; border-radius: inherit; border: 2px solid ${GOLD_REF}; }
  .vl-guia-tarjeta { animation: vl-guia-sube 380ms cubic-bezier(.22,.61,.36,1) 160ms backwards; line-height: ${LH_COMPACT}; }
  .vl-guia-seguir { animation: vl-guia-sube 380ms cubic-bezier(.22,.61,.36,1) backwards; }
  @media (prefers-reduced-motion: reduce) { .vl-guia-frase, .vl-guia-sube, .vl-guia-foco, .vl-guia-aro, .vl-guia-tarjeta, .vl-guia-seguir { animation: none; transition: none; } }
`;

/* ─── La frase, sola ─── */

/** La frase del día, sola y a pantalla completa: lo primero que se ve al acabar el onboarding. La pinta Hoy. */
export function FraseInicial({ cita, onSeguir, onSaltar }) {
  const { t } = useT();
  const [lista, setLista] = useState(sinMovimiento());
  const seguir = useRef(null);
  useEffect(() => {
    const id = setTimeout(() => setLista(true), SEGUNDOS_FRASE * 1000);
    return () => clearTimeout(id);
  }, []);
  useEffect(() => { if (lista) seguir.current?.focus({ preventScroll: true }); }, [lista]);
  return (
    <>
    <style>{ESTILOS}</style>
    <div role="dialog" aria-modal="true" aria-labelledby="vl-guia-frase" className="vl-guia-frase"
         style={{ position: 'fixed', inset: 0, zIndex: CAPA, background: BEIGE, display: 'grid', placeItems: 'center', padding: '32px clamp(22px, 6vw, 64px)', overflowY: 'auto' }}>
      <div style={{ maxWidth: 680, textAlign: 'center' }}>
        <div id="vl-guia-frase" className="vl-guia-sube" style={rotulo}>{t('portal.hoy.guia.cita.rotulo')}</div>
        <figure style={{ margin: '22px 0 0' }}>
          <blockquote className="vl-guia-sube" style={{ margin: 0, fontFamily: FONT_SLAB, fontSize: 'clamp(26px, 5.4vw, 40px)', lineHeight: 1.3, letterSpacing: LS_TITULO, color: NAVY, textWrap: 'balance', animationDelay: '250ms' }}>«{cita.texto}»</blockquote>
          {cita.autor && <figcaption className="vl-guia-sube" style={{ fontFamily: FONT_BODY, fontSize: 18, color: MUTED, marginTop: 18, animationDelay: '700ms' }}>{cita.autor}</figcaption>}
        </figure>
        {/* Unos segundos solo con la frase: el botón llega después y no mueve nada al aparecer. */}
        <div style={{ marginTop: 44, minHeight: 104, opacity: lista ? 1 : 0, transition: 'opacity 600ms ease', pointerEvents: lista ? 'auto' : 'none' }} aria-hidden={!lista}>
          <button ref={seguir} type="button" onClick={onSeguir} tabIndex={lista ? 0 : -1} style={{ ...boton, fontSize: 20, padding: '18px 44px' }}>{t('portal.hoy.guia.cita.boton')}</button>
          <div><button type="button" onClick={onSaltar} tabIndex={lista ? 0 : -1} style={{ ...saltar, marginTop: 10 }}>{t('portal.hoy.guia.saltar')}</button></div>
        </div>
      </div>
    </div>
    </>
  );
}

/* ─── Un paso: lo señalado, a la luz, y la tarjeta que lo explica ─── */

function Foco({ paso, hecho = false, onPrincipal, onAhoraNo, onSaltar, onAusente }) {
  const { t } = useT();
  const [rect, setRect] = useState(null);
  const [lado, setLado] = useState('abajo');
  const tarjetaRef = useRef(null);
  const seguir = useRef(null);
  const { n, total } = posicionDe(paso.id);

  // Busca lo señalado (puede tardar: la página está llegando), lo lleva a la vista una vez y sigue su posición
  // en cada fotograma (la página se desplaza sola, el bloque cambia de tamaño, el móvil gira).
  useLayoutEffect(() => {
    setRect(null);
    let previo = '';
    let llevado = false;
    const inicio = Date.now();
    let avisado = false;
    const medir = () => {
      if (!paso.ancla) return;
      const el = bloque(paso.ancla);
      if (!el || !el.offsetHeight) {
        if (previo) { previo = ''; setRect(null); }
        // Un paso que espera a su pantalla (la hoja) solo se salta si la hoja ya está y el bloque no.
        if (paso.opcional && !avisado && Date.now() - inicio > ESPERA_OPCIONAL && (!paso.espera || bloque('hoja-cerrar'))) { avisado = true; onAusente(); }
        return;
      }
      if (!llevado) {
        llevado = true;
        if (!fijo(el)) {
          const r0 = el.getBoundingClientRect();
          const destino = window.scrollY + r0.top - Math.max(84, (window.innerHeight - r0.height) / 3);
          window.scrollTo({ top: Math.max(0, destino), behavior: sinMovimiento() ? 'auto' : 'smooth' });
        }
      }
      const r = el.getBoundingClientRect();
      const nuevoLado = paso.lado ?? ladoTarjeta({ top: r.top, bottom: r.bottom }, window.innerHeight, tarjetaRef.current?.offsetHeight ?? 220);
      const firma = `${Math.round(r.top)}|${Math.round(r.left)}|${Math.round(r.width)}|${Math.round(r.height)}|${nuevoLado}`;
      if (firma === previo) return;
      previo = firma;
      setRect({ top: r.top - MARGEN, left: r.left - MARGEN, width: r.width + MARGEN * 2, height: r.height + MARGEN * 2 });
      setLado(nuevoLado);
    };
    medir();
    let cuadro = requestAnimationFrame(function bucle() { medir(); cuadro = requestAnimationFrame(bucle); });
    return () => cancelAnimationFrame(cuadro);
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [paso.id]);

  // (Un paso que espera a que la persona haga algo no tiene botón hasta que lo hace: el foco se queda en la página.)
  useEffect(() => { seguir.current?.focus({ preventScroll: true }); }, [paso.id, hecho]);

  // Pulsar lo señalado hace lo mismo que el botón principal (en los pasos que piden un clic).
  const alPulsar = (e) => {
    if (!rect || !['clic', 'hacer'].includes(paso.accion)) return;
    const dentro = e.clientX >= rect.left && e.clientX <= rect.left + rect.width && e.clientY >= rect.top && e.clientY <= rect.top + rect.height;
    if (dentro) onPrincipal();
  };
  const invita = paso.accion === 'hacer';
  const ultimo = paso.accion === 'fin';
  const propio = ['clic', 'fin', 'volver'].includes(paso.accion); // el botón dice lo que va a pasar
  // Lo que se espera (la hoja, tras la lectura de la misión) aún no está: no se tapa nada.
  if (paso.espera && !rect) return null;
  const libre = Boolean(paso.libre); // la página entera a la vista y en uso; la tarjeta, abajo
  const centrada = !paso.ancla && !libre;
  const k = (x) => t(`portal.hoy.guia.${paso.id}.${x}`);

  return (
    <div role="dialog" aria-modal={!libre} aria-labelledby="vl-guia-titulo" aria-describedby="vl-guia-texto" style={{ position: 'fixed', inset: 0, zIndex: CAPA, pointerEvents: libre ? 'none' : 'auto' }} onClick={alPulsar}>
      {/* Lo señalado queda a la luz: un hueco con el resto de la pantalla oscurecido alrededor y un aro que late. */}
      {rect && (
        <div aria-hidden className="vl-guia-foco" style={{ position: 'fixed', top: rect.top, left: rect.left, width: rect.width, height: rect.height, borderRadius: RADIO_TARJETA + 4,
          boxShadow: '0 0 0 9999px rgba(12, 20, 38, 0.72)', pointerEvents: 'none' }}>
          <span className="vl-guia-aro" style={{ position: 'absolute', inset: 0, borderRadius: 'inherit', border: `3px solid ${GOLD_REF}` }} />
        </div>
      )}
      {!rect && !libre && <div aria-hidden style={{ position: 'fixed', inset: 0, background: 'rgba(12, 20, 38, 0.72)' }} />}
      <div ref={tarjetaRef} key={paso.id} className="vl-guia-tarjeta" onClick={(e) => e.stopPropagation()}
           style={{ ...tarjeta, pointerEvents: 'auto', position: 'fixed', left: 16, right: 16, margin: '0 auto', maxWidth: 480, boxShadow: SOMBRA_XL, padding: '22px 24px 18px',
             ...(centrada ? { top: '50%', transform: 'translateY(-50%)' } : lado === 'arriba' ? { top: 16 } : { bottom: 16 }) }}>
        <div style={{ ...rotulo, fontSize: 13 }}>{t('portal.hoy.guia.paso', { n, total })}</div>
        <h2 id="vl-guia-titulo" style={{ fontFamily: FONT_SLAB, fontSize: 26, fontWeight: 700, color: NAVY, lineHeight: 1.2, letterSpacing: LS_TITULO, margin: '6px 0 8px' }}>{k('titulo')}</h2>
        <p id="vl-guia-texto" style={{ fontFamily: FONT_BODY, fontSize: 18, lineHeight: LH_CUERPO, color: INK, margin: 0 }}>{k('texto')}</p>
        {invita ? (
          <>
            {/* Una invitación: hacerlo ahora (el recorrido se aparta) o seguir sin hacerlo. */}
            <button ref={seguir} type="button" onClick={onPrincipal} style={{ ...boton, width: '100%', marginTop: 18 }}>{k('boton')}</button>
            <div style={{ display: 'flex', alignItems: 'center', justifyContent: 'space-between', gap: 12, marginTop: 6 }}>
              <button type="button" onClick={onSaltar} style={{ ...saltar, paddingLeft: 0 }}>{t('portal.hoy.guia.saltar')}</button>
              <button type="button" onClick={onAhoraNo} style={{ ...saltar, paddingRight: 0, color: NAVY, fontWeight: 600 }}>{t('portal.hoy.guia.ahora_no')}</button>
            </div>
          </>
        ) : paso.pide ? (
          // Se aprende haciéndolo: mientras no lo hace, no hay «Siguiente»; hecho, queda marcado y se sigue.
          <div style={{ display: 'flex', alignItems: 'center', justifyContent: 'space-between', gap: 12, marginTop: 18, minHeight: 56 }}>
            {hecho
              ? <span role="status" style={{ display: 'inline-flex', alignItems: 'center', gap: 8, fontFamily: FONT_BODY, fontSize: 18, fontWeight: 600, color: NAVY }}>
                  <span aria-hidden style={{ width: 30, height: 30, borderRadius: '50%', display: 'grid', placeItems: 'center', background: NAVY, color: '#fff' }}>
                    <svg width="16" height="16" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="3" strokeLinecap="round" strokeLinejoin="round"><path d="M5 12.5l4.5 4.5L19 7.5" /></svg>
                  </span>
                  {t('portal.hoy.guia.hecho')}
                </span>
              : <button type="button" onClick={onSaltar} style={{ ...saltar, paddingLeft: 0 }}>{t('portal.hoy.guia.saltar')}</button>}
            {hecho
              ? <button ref={seguir} type="button" onClick={onPrincipal} style={boton}>{t('portal.hoy.guia.siguiente')}</button>
              : <span style={{ fontFamily: FONT_BODY, fontSize: 16, fontWeight: 600, color: GOLD_REF, textAlign: 'right' }}>{t('portal.hoy.guia.pruebalo')}</span>}
          </div>
        ) : (
          <div style={{ display: 'flex', alignItems: 'center', justifyContent: 'space-between', gap: 12, marginTop: 18 }}>
            {ultimo ? <span /> : <button type="button" onClick={onSaltar} style={{ ...saltar, paddingLeft: 0 }}>{t('portal.hoy.guia.saltar')}</button>}
            <button ref={seguir} type="button" onClick={onPrincipal} style={boton}>{propio ? k('boton') : t('portal.hoy.guia.siguiente')}</button>
          </div>
        )}
      </div>
    </div>
  );
}

/* ─── El recorrido entero ─── */

/** Se entera cuando alguien cambia por dónde va una visita (aquí o en otra pestaña). */
function useCambiosGuia() {
  const [, setN] = useState(0);
  useEffect(() => {
    const leer = () => setN((n) => n + 1);
    window.addEventListener(EVENTO_GUIA, leer);
    window.addEventListener('storage', leer);
    return () => { window.removeEventListener(EVENTO_GUIA, leer); window.removeEventListener('storage', leer); };
  }, []);
}

/**
 * `userId`: de quién es. `rutas`: dónde vive cada página (las del portal; las páginas de prueba pasan las suyas).
 * No pinta nada si no toca ninguna visita o si a la de Hoy aún le falta la frase (esa la enseña Hoy).
 */
export default function Recorrido({ userId, rutas = RUTAS_PORTAL }) {
  const { t } = useT();
  const lp = useLocalPath();
  const navegar = useNavigate();
  const { pathname } = useLocation();
  useCambiosGuia();
  const [apartado, setApartado] = useState(false); // la persona ha salido a hacer algo (crear un hábito)
  const [hecho, setHecho] = useState(null); // id del paso cuya acción (`pide`) ya ha hecho la persona
  const [veloVencido, setVeloVencido] = useState(false);
  const pagina = paginaDe(pathname.replace(/^\/[a-z]{2}(?=\/|$)/, ''), rutas);
  const toca = pasoQueToca(userId, pagina);
  const paso = toca?.paso ?? null;
  const visible = Boolean(paso) && !apartado && pagina === paso.pagina;

  // Camino empieza sola la primera vez que se llega a su página.
  useEffect(() => { if (toca?.empieza) irAPaso(userId, paso.id); /* eslint-disable-next-line react-hooks/exhaustive-deps */ }, [toca?.empieza, paso?.id, userId]);
  useEffect(() => { setApartado(false); }, [pathname]);
  useEffect(() => {
    const volver = () => setApartado(false);
    window.addEventListener(EVENTO_SIGUE, volver);
    return () => window.removeEventListener(EVENTO_SIGUE, volver);
  }, []);
  useEffect(() => { if (visible) registrar('primer_uso_paso', { paso: paso.id, visita: paso.visita }); }, [visible, paso?.id, paso?.visita]);

  const saltarlo = useCallback(() => { if (!paso) return; registrar('primer_uso', { resultado: 'saltada', paso: paso.id, visita: paso.visita }); cerrarGuia(userId, paso.visita); }, [paso, userId]);
  // Escape la salta.
  useEffect(() => {
    if (!visible) return undefined;
    const tecla = (e) => { if (e.key === 'Escape') saltarlo(); };
    window.addEventListener('keydown', tecla);
    return () => window.removeEventListener('keydown', tecla);
  }, [visible, saltarlo]);

  // Lo que la página avisa que la persona ha hecho: si es lo que el paso pedía, pasa solo o queda marcado.
  const alHacer = useRef(null);
  alHacer.current = (que) => {
    if (!visible || paso.pide !== que || hecho === paso.id) return;
    if (paso.solo) { const sig = siguientePaso(paso.id); if (sig) irAPaso(userId, sig); } else setHecho(paso.id);
  };
  useEffect(() => {
    const oir = (e) => alHacer.current?.(e.detail);
    window.addEventListener(EVENTO_HECHO, oir);
    return () => window.removeEventListener(EVENTO_HECHO, oir);
  }, []);

  // Recién acabado el onboarding, lo primero que se ve es la frase del día (la pinta Hoy cuando tiene sus datos):
  // mientras Hoy carga, un velo del mismo color, para que no asome la página a medio llegar. Con un tope, por si
  // Hoy no llegara a cargar.
  const esperaFrase = pagina === 'hoy' && guiaPendiente(userId) && !veloVencido;
  useEffect(() => {
    if (!esperaFrase) return undefined;
    const id = setTimeout(() => setVeloVencido(true), 10000);
    return () => clearTimeout(id);
  }, [esperaFrase]);
  if (esperaFrase) return <div aria-hidden style={{ position: 'fixed', inset: 0, zIndex: CAPA - 1, background: BEIGE }} />;

  if (!paso) return null;
  // (`ir_<página>`: en las páginas de prueba, la dirección con sus parámetros de ejemplo.)
  const irA = (p) => navegar(lp(rutas[`ir_${p}`] ?? [].concat(rutas[p])[0]));
  // Pasa al paso siguiente de su visita; con el último, la visita queda vista. Nunca cambia de página.
  const avanzar = (hecho = true) => {
    const sig = siguientePaso(paso.id, { hecho });
    if (!sig) { registrar('primer_uso', { resultado: 'terminada', visita: paso.visita }); cerrarGuia(userId, paso.visita); return; }
    irAPaso(userId, sig);
  };
  const principal = () => {
    if (paso.accion === 'clic') {
      const el = bloque(paso.pulsa ?? paso.ancla);
      if (!el) return; // aún no ha llegado
      avanzar();
      pulsable(el).click(); // el propio clic abre la página que el botón anuncia
    } else if (paso.accion === 'volver') {
      avanzar();
      irA('hoy');
    } else if (paso.accion === 'hacer') {
      registrar('primer_uso_hacer', { que: paso.hacer });
      avanzar();
      // Las dos cosas se hacen en una ventana, sin salir de Camino: al cerrarla, el recorrido sigue.
      setApartado(true);
      if (paso.hacer === 'persona') window.dispatchEvent(new Event(EVENTO_PERSONA));
      else bloque('habito-nuevo')?.click();
    } else {
      avanzar();
    }
  };
  // El botón pequeño para seguir cuando la persona está en otra parte. La hoja se abre desde Hoy: se vuelve
  // al paso que la abre.
  const seguirlo = () => {
    setApartado(false);
    if (pagina === paso.pagina) return;
    if (paso.pagina === 'reflexion') { irAPaso(userId, 'mision'); if (pagina !== 'hoy') irA('hoy'); return; }
    if (paso.pagina === 'virtud') { irAPaso(userId, 'virtudes'); if (pagina !== 'hoy') irA('hoy'); return; }
    irA(paso.pagina);
  };

  return (
    <>
      <style>{ESTILOS}</style>
      {visible && <Foco paso={paso} hecho={hecho === paso.id} onPrincipal={principal} onAhoraNo={() => avanzar()} onSaltar={saltarlo} onAusente={() => avanzar(false)} />}
      {/* En otra página, un botón pequeño para seguir. (Apartado en la misma página hay una ventana abierta: nada.) */}
      {!visible && pagina !== paso.pagina && (
          <div className="vl-guia-seguir" style={{ position: 'fixed', left: 0, right: 0, bottom: 'calc(104px + env(safe-area-inset-bottom, 0px))', zIndex: 960, display: 'flex', justifyContent: 'center', pointerEvents: 'none' }}>
            <div style={{ display: 'flex', alignItems: 'center', gap: 2, background: NAVY, borderRadius: RADIO_PILL, boxShadow: SOMBRA_XL, padding: '4px 6px 4px 4px', pointerEvents: 'auto' }}>
              <button type="button" onClick={seguirlo} style={{ ...botonContorno, border: 'none', background: 'transparent', color: '#fff', fontSize: 16, fontWeight: 600, padding: '10px 16px', minHeight: 44, display: 'inline-flex', alignItems: 'center', gap: 6, cursor: 'pointer' }}>
                {t('portal.hoy.guia.seguir', posicionDe(paso.id))}
                <svg width="18" height="18" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2.2" strokeLinecap="round" strokeLinejoin="round" aria-hidden><path d="M9 5l7 7-7 7" /></svg>
              </button>
              <button type="button" onClick={saltarlo} aria-label={t('portal.hoy.guia.saltar')} title={t('portal.hoy.guia.saltar')} style={{ width: 40, height: 40, borderRadius: '50%', border: 'none', background: 'rgba(255,255,255,0.14)', color: '#fff', display: 'grid', placeItems: 'center', cursor: 'pointer' }}>
                <svg width="16" height="16" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2.2" strokeLinecap="round" aria-hidden><path d="M6 6l12 12M18 6L6 18" /></svg>
              </button>
            </div>
          </div>
      )}
    </>
  );
}
