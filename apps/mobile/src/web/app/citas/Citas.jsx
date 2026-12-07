// Citas, retos y preguntas de una virtud (/app/citas/:virtud), a las que se llega desde los iconos de Hoy,
// o de las seis mezcladas (/app/citas, la pestaña «Citas»): ahí cada tarjeta dice arriba de qué virtud es y
// las preguntas de la IA son de una virtud distinta cada día.
//
// Una tarjeta por pantalla; se pasa a la siguiente deslizando (o con las flechas del teclado). Tres tipos,
// cada uno con su icono:
//   · cita (comillas): una cita aprobada de la biblioteca (texto y autor);
//   · reto (sol): un reto de la biblioteca de retos para esa virtud y el temperamento de la persona, tal cual;
//   · idea (bombilla): una pregunta personal que escribe la IA (api/magnaVirtud.mjs → ideas). Se piden una vez
//     al abrir y se recuerdan durante la visita; mientras llegan, la tarjeta dice «Pensando…».
// Abajo: el corazón a la izquierda (lo guardado se ve después en Camino; account/gustan.js), «Escribe» en el
// centro (abre la hoja de reflexión al instante con esa tarjeta arriba) y compartir a la derecha (menú del
// sistema, o copia el texto).
// El fondo se cambia deslizando hacia los lados (o con ← →; no hay ningún indicador a la vista, por decisión de producto): negro, blanco y
// fotos (account/fondoReel.js). Sobre una foto se escribe en claro, con un velo oscuro para que se lea.
//
// Citas y retos solo están en español: en los demás idiomas quedan las preguntas de la IA.
// La lógica (qué tarjetas y en qué orden) está en lib/citas.js.
import { useEffect, useMemo, useRef, useState } from 'react';
import { Navigate, useNavigate, useParams } from 'react-router-dom';
import { LocalLink as Link, useLocalPath, useT } from '../../i18n';
import biblioteca from '../../app-i18n/camino-biblioteca.js';
import retos from '../../app-i18n/biblioteca-retos.js';
import { FONDOS, useFondoReel } from '../../account/fondoReel';
import { useGustan } from '../../account/gustan';
import { registrar } from '../../account/eventos';
import { datosDeTarjeta } from '../../lib/eventosApp.js';
import { ideasDeVirtud } from '../../account/magna';
import { useSession } from '../../account/useSession';
import { useTemaReflexion } from '../../account/temaReflexion';
import { avisarHecho } from '../../lib/primerUso.js';
import { citasDeVirtud, claveDeTarjeta, conDefinicion, diaDelAnio, girar, guardadoDe, inicioDe, intercalar, propiasDe, tarjetasDe, textoDeTarjeta } from '../../lib/citas.js';
import { fechaDelCamino } from '../../lib/hoyGuiado.js';
import { VIRTUDES_HOY, materialDeVirtud, virtudDeBiblioteca } from '../../lib/hoyNuevo.js';
import { tipoDe } from '../../lib/metas.js';
import { EsqueletoPagina } from '../Esqueleto';
import { FONT_BODY, FONT_SLAB } from '../tokens';
import { useTemperamentoClave } from '../useTemperamentoClave';
import { ESTILOS as ESTILOS_HOJA, variablesDeTema } from '../reflexion/Reflexion';

const V = (k) => `var(--h-${k})`;
// La foto con su capa oscura encima, para que el texto se lea.
const capa = (f, url) => `linear-gradient(rgba(0,0,0,${f.velo}), rgba(0,0,0,${f.velo})), url(${url})`;
const TODAS = [...VIRTUDES_HOY.corazon, ...VIRTUDES_HOY.cardinales];
const IDEAS = 3; // cuántas preguntas personales se piden (api/magnaVirtud.mjs: IDEAS_POR_TANDA)
const ESTILOS = `
  .vl-reel { position: fixed; inset: 0; z-index: 40; overflow-y: auto; scroll-snap-type: y mandatory; overscroll-behavior: contain; scrollbar-width: none; touch-action: pan-y; overflow-anchor: none; }
  .vl-reel-fondo { position: fixed; inset: 0; z-index: 39; background-size: cover; background-position: center; background-image: var(--f-alta); opacity: 0; transition: opacity 420ms ease; }
  @media (orientation: landscape) { .vl-reel-fondo { background-image: var(--f-ancha, var(--f-alta)); } }
  .vl-reel-fondo[data-visible="true"] { opacity: 1; }
  .vl-reel-sombra { text-shadow: 0 1px 3px rgba(0, 0, 0, .6), 0 2px 18px rgba(0, 0, 0, .65); }
  .vl-reel-sombra svg { filter: drop-shadow(0 1px 3px rgba(0, 0, 0, .6)); }
  .vl-reel::-webkit-scrollbar { display: none; }
  .vl-reel:focus-visible { outline: none; }
  .vl-reel-tarjeta { scroll-snap-align: start; scroll-snap-stop: always; min-height: 100dvh; box-sizing: border-box; display: flex; flex-direction: column; justify-content: center;
    padding: 96px clamp(18px, 4vw, 56px) 128px; }
  .vl-reel-dentro { width: 100%; max-width: 680px; margin: 0 auto; display: grid; gap: 20px; justify-items: start; }
  .vl-reel-flecha { animation: vl-reel-baja 1.8s ease-in-out infinite; }
  @keyframes vl-reel-baja { 0%, 100% { transform: translateY(0); opacity: .45; } 50% { transform: translateY(6px); opacity: .9; } }
  .vl-reel-late { animation: vl-reel-late 320ms ease-out; }
  @keyframes vl-reel-late { 0% { transform: scale(1); } 45% { transform: scale(1.28); } 100% { transform: scale(1); } }
  /* Pantallas bajas (móvil tumbado): menos aire arriba y abajo, y sin la flecha, que pisaría el texto. */
  @media (max-height: 520px) { .vl-reel-tarjeta { padding-top: 76px; padding-bottom: 76px; } .vl-reel-flecha { display: none !important; } }
  @media (prefers-reduced-motion: reduce) { .vl-reel-flecha, .vl-reel-late { animation: none; } .vl-reel-fondo { transition: none; } }
`;
const trazo = { width: 30, height: 30, viewBox: '0 0 24 24', fill: 'none', stroke: 'currentColor', strokeWidth: 1.5, strokeLinecap: 'round', strokeLinejoin: 'round', 'aria-hidden': true };
const ICONO = {
  cita: <svg {...trazo}><path d="M10 7H6.500A1.500 1.500 0 005 8.500V12h4v2.500c0 1.400-1.100 2.500-2.500 2.500" /><path d="M19 7h-3.500A1.500 1.500 0 0014 8.500V12h4v2.500c0 1.400-1.100 2.500-2.500 2.500" /></svg>,
  reto: <svg {...trazo}><circle cx="12" cy="12" r="4" /><path d="M12 2.500v2.500M12 19v2.500M2.500 12H5M19 12h2.500M5.300 5.300l1.800 1.800M16.900 16.900l1.800 1.800M5.300 18.700l1.800-1.800M16.900 7.100l1.800-1.800" /></svg>,
  idea: <svg {...trazo}><path d="M9 18h6M10 21h4" /><path d="M12 3a6 6 0 00-3.600 10.800c.700.600 1.100 1.300 1.100 2.200h5c0-.900.400-1.600 1.100-2.200A6 6 0 0012 3z" /></svg>,
};
const Corazon = ({ lleno }) => <svg width="26" height="26" viewBox="0 0 24 24" fill={lleno ? 'currentColor' : 'none'} stroke="currentColor" strokeWidth="1.7" strokeLinecap="round" strokeLinejoin="round" aria-hidden><path d="M12 20.500s-7.500-4.600-7.500-10.200A4.300 4.300 0 0112 7.600a4.300 4.300 0 017.500 2.700c0 5.600-7.500 10.200-7.500 10.200z" /></svg>;
const Compartir = () => <svg width="26" height="26" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="1.7" strokeLinecap="round" strokeLinejoin="round" aria-hidden><path d="M12 15V3.500M8 7l4-4 4 4" /><path d="M5 12v6.500A1.500 1.500 0 006.500 20h11a1.500 1.500 0 001.500-1.500V12" /></svg>;
const icono = { width: 48, height: 48, display: 'grid', placeItems: 'center', background: 'none', border: 'none', padding: 0, cursor: 'pointer', color: V('titulo') };
const textoGrande = { fontFamily: FONT_SLAB, fontSize: 'clamp(24px, 5.400vw, 34px)', lineHeight: 1.38, fontWeight: 500, color: V('titulo'), margin: 0 };

// Lo personal de la visita (preguntas de la IA y citas elegidas para la persona): se pide una vez por virtud y
// día y se recuerda en la pestaña. Devuelve null mientras llega y { ideas, citas } después.
function useIdeas(virtud, material, citas, fecha, activo) {
  const [propias, setPropias] = useState(null);
  const hayMaterial = material.length > 0;
  useEffect(() => {
    if (!activo) return undefined;
    if (!hayMaterial) { setPropias({ ideas: [], citas: [] }); return undefined; }
    const k = `vl-propias:${virtud}:${fecha}`;
    try { const v = JSON.parse(sessionStorage.getItem(k) ?? 'null'); if (Array.isArray(v?.ideas) && v.ideas.length) { setPropias(v); return undefined; } } catch { /* se piden */ }
    let vivo = true;
    setPropias(null);
    ideasDeVirtud({ virtud, material, citas: citas.map((c) => ({ id: c.id, texto: c.texto })) }).then((r) => {
      const v = { ideas: (r.ideas ?? []).filter((i) => i && typeof i.pregunta === 'string'), citas: (r.citas ?? []).filter((c) => c && typeof c.id === 'string' && typeof c.pregunta === 'string') };
      if (v.ideas.length) { try { sessionStorage.setItem(k, JSON.stringify(v)); } catch { /* solo esta vez */ } }
      if (vivo) setPropias(v);
    }).catch(() => { if (vivo) setPropias({ ideas: [], citas: [] }); });
    return () => { vivo = false; };
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [virtud, fecha, activo, hayMaterial]);
  return propias;
}

// Cuántas veces se ha entrado hoy en este recorrido (se recuerda en el dispositivo): así cada visita empieza
// por una tarjeta distinta y no siempre por la misma.
function useVisita(clave, fecha) {
  const [n] = useState(() => {
    try {
      const k = `vl-citas-visita:${clave}`;
      const v = JSON.parse(localStorage.getItem(k) ?? 'null');
      const visita = v?.fecha === fecha && Number.isFinite(v.n) ? v.n + 1 : 0;
      // El modo estricto de desarrollo monta dos veces: la segunda, en el mismo instante, no cuenta.
      if (v?.fecha === fecha && Date.now() - (v.t ?? 0) < 1000) return v.n;
      localStorage.setItem(k, JSON.stringify({ fecha, n: visita, t: Date.now() }));
      return visita;
    } catch { return Math.floor(Math.random() * 20); }
  });
  return n;
}

export default function Citas() {
  const { t, lang } = useT();
  const lp = useLocalPath();
  const navegar = useNavigate();
  const { virtud } = useParams();
  const [tema] = useTemaReflexion();
  const sesion = useSession();
  const { fila, clave } = useTemperamentoClave();
  const [gustan, alternarGusta] = useGustan(sesion?.user?.id);
  const caja = useRef(null);
  const [actual, setActual] = useState(0);
  const [copiado, setCopiado] = useState(false);
  const [fondo, ponerFondo] = useFondoReel(tema);
  // (El recorrido de primer uso espera a que la persona cambie el fondo y a que deslice: se le avisa.)
  const elegirFondo = (n) => { ponerFondo(n); avisarHecho('fondo'); };
  const [vistos, setVistos] = useState(() => new Set()); // las fotos se cargan al llegar a ellas (o a la de al lado)
  const gesto = useRef(null); // dónde empezó el dedo
  const rueda = useRef({ suma: 0, hasta: 0 });

  const idVirtud = virtudDeBiblioteca(virtud);
  const fecha = fechaDelCamino(new Date());
  const listo = fila !== undefined;
  const mezcla = !virtud; // sin virtud en la ruta: las seis
  // (En la página de prueba, sin sesión, se toma un temperamento de ejemplo para poder ver lo personal.)
  const temperamento = tipoDe(clave)?.dominante ?? ((process.env.NODE_ENV !== 'production') && sesion === null ? 'COL' : undefined);
  const virtudIdeas = mezcla ? TODAS[diaDelAnio(fecha) % TODAS.length] : virtud; // de qué virtud son las preguntas de la IA
  const idIdeas = virtudDeBiblioteca(virtudIdeas);
  const material = useMemo(() => (idIdeas && listo ? materialDeVirtud(retos, idIdeas, temperamento) : []), [idIdeas, listo, temperamento]);
  // Las citas entre las que la IA elige las que más le hablan a la persona (solo hay citas en español).
  const citasIdeas = useMemo(() => (lang === 'es' ? citasDeVirtud(biblioteca, virtudIdeas).map((c) => ({ ...c, virtud: virtudIdeas })) : []), [lang, virtudIdeas]);
  const propias = useIdeas(idIdeas, material, citasIdeas, fecha, Boolean(idIdeas) && listo);
  const visita = useVisita(virtud ?? 'todas', fecha);
  // Al abrir una virtud (siempre, no solo la primera vez): antes de nada, qué es; y después, una cita elegida
  // para la persona con su pregunta (conDefinicion). En la mezcla de las seis no hay definición.

  const tarjetas = useMemo(() => {
    const es = lang === 'es';
    const rutas = mezcla ? TODAS : [virtud];
    // Cada visita empieza por una tarjeta distinta. Mezclando, cada virtud gira por su cuenta y luego se
    // reparten por turnos (girar la mezcla entera caería en la cola, donde solo queda la virtud con más material).
    const desde = inicioDe(diaDelAnio(fecha), visita);
    const deCada = (lista) => girar(lista, desde);
    const huecos = propias ? propiasDe({ elegidas: propias.citas, citas: citasIdeas, ideas: propias.ideas }) : null;
    // Una cita elegida para la persona sale en su hueco «para ti»: no se repite después (la primera se deja donde está).
    const elegidas = new Set((huecos ?? []).filter((h) => h.tipo === 'cita').map((h) => h.cita.id));
    const todasLasCitas = es ? intercalar(rutas.map((r) => deCada(citasDeVirtud(biblioteca, r).map((c) => ({ ...c, virtud: r }))))) : [];
    const base = tarjetasDe({
      citas: todasLasCitas.filter((c, i) => i === 0 || !elegidas.has(c.id)),
      retos: es && listo ? intercalar(rutas.map((r) => deCada(materialDeVirtud(retos, virtudDeBiblioteca(r), temperamento).map((m) => ({ id: m.id, texto: m.texto, virtud: r }))))) : [],
      ideas: huecos === null ? IDEAS : huecos.length,
    });
    // Cada hueco se llena con lo suyo cuando llega; mientras, «Pensando…».
    const todas = base.map((tj) => (tj.tipo === 'idea' ? { tipo: 'idea', idea: null, ...(huecos?.[tj.n] ?? {}), n: tj.n, hueco: true } : tj));
    return mezcla ? todas : conDefinicion(todas, virtud);
  }, [virtud, mezcla, lang, listo, temperamento, propias, citasIdeas, fecha, visita]);

  // Mientras está abierto, la página de detrás no se desplaza.
  useEffect(() => {
    const antes = document.body.style.overflow;
    document.body.style.overflow = 'hidden';
    return () => { document.body.style.overflow = antes; };
  }, []);
  // El teclado (flechas) funciona nada más entrar, sin tener que pulsar antes en la página.
  useEffect(() => { if (listo) caja.current?.focus({ preventScroll: true }); }, [listo]);
  useEffect(() => { if (!copiado) return undefined; const id = setTimeout(() => setCopiado(false), 2200); return () => clearTimeout(id); }, [copiado]);

  useEffect(() => {
    setVistos((antes) => {
      const cerca = [fondo - 1, fondo, fondo + 1].map((n) => ((n % FONDOS.length) + FONDOS.length) % FONDOS.length);
      return cerca.every((n) => antes.has(n)) ? antes : new Set([...antes, ...cerca]);
    });
  }, [fondo]);
  // La rueda horizontal (trackpad) también cambia el fondo: se escucha a mano para poder frenar el gesto de «atrás» del navegador.
  useEffect(() => {
    const el = caja.current;
    if (!el) return undefined;
    const alRodar = (e) => {
      if (Math.abs(e.deltaX) <= Math.abs(e.deltaY)) return;
      e.preventDefault();
      const r = rueda.current;
      const ahora = Date.now();
      if (ahora < r.hasta) return;
      r.suma += e.deltaX;
      if (Math.abs(r.suma) > 70) { elegirFondo(fondo + Math.sign(r.suma)); r.suma = 0; r.hasta = ahora + 650; }
    };
    el.addEventListener('wheel', alRodar, { passive: false });
    return () => el.removeEventListener('wheel', alRodar);
  });

  if (!mezcla && !idVirtud) return <Navigate to={lp('/app')} replace />;
  if (!listo) return <EsqueletoPagina />;

  const tj = tarjetas[Math.min(actual, tarjetas.length - 1)] ?? null;
  const deVirtud = tj?.virtud ?? tj?.cita?.virtud ?? tj?.reto?.virtud ?? virtudIdeas; // la virtud de la tarjeta que se está viendo
  const nombre = t(`portal.hoy.virtudes.${deVirtud}`);
  const definicion = tj?.tipo === 'definicion'; // no se guarda ni se comparte: es la presentación de la virtud
  const resuelta = tj && !definicion && (tj.tipo !== 'idea' || tj.idea);
  const k = resuelta ? claveDeTarjeta(tj) : null;
  const meGusta = Boolean(k) && gustan.some((g) => g.k === k);
  const F = FONDOS[fondo];

  const mover = (pasos) => {
    const el = caja.current;
    if (!el) return;
    const quieto = window.matchMedia?.('(prefers-reduced-motion: reduce)').matches;
    el.scrollTo({ top: (actual + pasos) * el.clientHeight, behavior: quieto ? 'auto' : 'smooth' });
  };
  const alDesplazar = () => {
    const el = caja.current;
    if (!el?.clientHeight) return;
    const n = Math.round(el.scrollTop / el.clientHeight);
    if (n !== actual) { setActual(n); avisarHecho('deslizar'); }
  };
  const alTeclear = (e) => {
    if (e.key === 'ArrowDown' || e.key === 'PageDown') { e.preventDefault(); mover(1); }
    if (e.key === 'ArrowUp' || e.key === 'PageUp') { e.preventDefault(); mover(-1); }
    if (e.key === 'ArrowRight') { e.preventDefault(); elegirFondo(fondo + 1); }
    if (e.key === 'ArrowLeft') { e.preventDefault(); elegirFondo(fondo - 1); }
  };
  // Deslizar hacia los lados cambia el fondo (hacia arriba y abajo sigue pasando de tarjeta).
  const alTocar = (e) => { const d = e.touches[0]; gesto.current = e.touches.length === 1 ? { x: d.clientX, y: d.clientY } : null; };
  const alSoltar = (e) => {
    const g = gesto.current; gesto.current = null;
    const d = e.changedTouches[0];
    if (!g || !d) return;
    const dx = d.clientX - g.x; const dy = d.clientY - g.y;
    if (Math.abs(dx) > 56 && Math.abs(dx) > 1.6 * Math.abs(dy)) elegirFondo(fondo + (dx < 0 ? 1 : -1));
  };
  // «Escribe»: la hoja se abre con la tarjeta arriba. La cita y el reto van por su id; la idea, con su texto.
  const escribir = () => {
    if (!resuelta) return;
    const hoja = lp(`/app/reflexion/virtud/${deVirtud}`);
    if (tj.tipo === 'cita') navegar(`${hoja}?cita=${tj.cita.id}`, tj.paraTi ? { state: { pregunta: tj.paraTi } } : undefined);
    else if (tj.tipo === 'reto') navegar(`${hoja}?reto=${tj.reto.id}`);
    else navegar(hoja, { state: { idea: tj.idea } });
  };
  const compartir = async () => {
    if (!resuelta) return;
    const text = textoDeTarjeta(tj);
    try {
      if (navigator.share) await navigator.share({ text });
      else { await navigator.clipboard.writeText(text); setCopiado(true); }
    } catch { /* la persona cerró el menú, o el navegador no deja: no pasa nada */ }
  };

  return (
    <section style={F.foto ? { ...variablesDeTema(F.tema), '--h-suave': 'rgba(255, 255, 255, .92)', '--h-titulo': '#fff' } : variablesDeTema(F.tema)} className={F.foto ? 'vl-reel-sombra' : undefined} aria-label={mezcla ? t('portal.marco.pestanas.citas') : t('portal.citas.titulo', { virtud: nombre })}>
      <style>{ESTILOS_HOJA}{ESTILOS}</style>
      {FONDOS.map((f, i) => (
        <div key={f.id} aria-hidden className="vl-reel-fondo" data-visible={i === fondo}
             style={f.foto
               ? { ...(vistos.has(i) ? { '--f-alta': capa(f, f.foto), ...(f.fotoAncha ? { '--f-ancha': capa(f, f.fotoAncha) } : {}) } : {}), backgroundPosition: f.posicion, backgroundColor: '#0b0d12' }
               : { ...variablesDeTema(f.tema), background: `${V('velo')}, ${V('fondo')}` }} />
      ))}
      <div ref={caja} className="vl-reel" tabIndex={0} onScroll={alDesplazar} onKeyDown={alTeclear} onTouchStart={alTocar} onTouchEnd={alSoltar}>
        {tarjetas.length === 0 && (
          <article className="vl-reel-tarjeta"><div className="vl-reel-dentro"><p style={{ fontFamily: FONT_BODY, fontSize: 18, lineHeight: 1.6, color: V('suave'), margin: 0 }}>{t('portal.citas.vacio')}</p></div></article>
        )}
        {tarjetas.map((x, i) => (
          <article key={x.tipo === 'definicion' ? 'definicion' : x.hueco ? `hueco-${x.n}` : x.tipo === 'cita' ? x.cita.id : x.reto.id} className="vl-reel-tarjeta" aria-hidden={i !== actual}>
            <div className="vl-reel-dentro" data-guia={x.tipo === 'definicion' ? 'definicion' : i === actual ? 'cita-actual' : undefined}>
              {x.tipo === 'definicion' && (
                <>
                  <span style={{ fontFamily: FONT_BODY, fontSize: 16, fontWeight: 600, letterSpacing: '0.08em', textTransform: 'uppercase', color: V('suave') }}>{t('portal.citas.tipos.definicion')}</span>
                  <h2 style={{ ...textoGrande, fontSize: 'clamp(34px, 8vw, 48px)', fontWeight: 700, lineHeight: 1.15 }}>{t(`portal.hoy.virtudes.${x.virtud}`)}</h2>
                  <p style={{ ...textoGrande, fontSize: 'clamp(22px, 4.8vw, 28px)', lineHeight: 1.5 }}>{t(`portal.citas.definicion.${x.virtud}`)}</p>
                </>
              )}
              {x.tipo !== 'definicion' && <span style={{ display: 'inline-flex', alignItems: 'center', gap: 10, color: V('suave') }}>
                <span role="img" aria-label={t(`portal.citas.tipos.${x.tipo}`)} style={{ display: 'inline-flex' }}>{ICONO[x.tipo]}</span>
                {x.hueco && <span style={{ fontFamily: FONT_BODY, fontSize: 16, fontWeight: 600, letterSpacing: '0.04em' }}>{t('portal.citas.para_ti')}</span>}
              </span>}
              {x.tipo === 'cita' && (
                <blockquote style={{ margin: 0 }}>
                  <p style={textoGrande}>«{x.cita.texto}»</p>
                  {x.cita.autor && <footer style={{ fontFamily: FONT_BODY, fontSize: 18, color: V('suave'), marginTop: 18 }}>{x.cita.autor}</footer>}
                </blockquote>
              )}
              {x.tipo === 'cita' && x.paraTi && <p style={{ fontFamily: FONT_SLAB, fontSize: 20, lineHeight: 1.5, color: V('titulo'), margin: 0, paddingTop: 16, borderTop: `1px solid ${V('borde')}` }}>{x.paraTi}</p>}
              {x.tipo === 'reto' && <p style={textoGrande}>{x.reto.texto}</p>}
              {x.tipo === 'idea' && (x.idea
                ? <><p style={textoGrande}>{x.idea.pregunta}</p>{x.idea.subtexto && <p style={{ fontFamily: FONT_BODY, fontSize: 18, lineHeight: 1.6, color: V('suave'), margin: 0 }}>{x.idea.subtexto}</p>}</>
                : <p className="vl-hoja-brillo" style={{ ...textoGrande, display: 'inline-block' }}>{t('portal.reflexion.pensando')}</p>)}
            </div>
          </article>
        ))}
      </div>

      {/* Encima del recorrido: de qué virtud es y cómo salir. */}
      <div style={{ position: 'fixed', top: 0, left: 0, right: 0, zIndex: 41, pointerEvents: 'none', padding: 'calc(18px + env(safe-area-inset-top, 0px)) clamp(18px, 4vw, 56px) 0' }}>
        <div style={{ maxWidth: 680, margin: '0 auto', display: 'flex', alignItems: 'center', justifyContent: 'space-between', gap: 12 }}>
          <h1 style={{ fontFamily: FONT_BODY, fontSize: 14, fontWeight: 600, letterSpacing: '0.08em', textTransform: 'uppercase', color: V('suave'), margin: 0, flex: 1 }}>{nombre}</h1>
          <span style={{ flex: 1, display: 'flex', justifyContent: 'flex-end' }}>
          <Link to="/app" aria-label={t('portal.reflexion.cerrar')} title={t('portal.reflexion.cerrar')}
                style={{ width: 48, height: 48, borderRadius: '50%', display: 'grid', placeItems: 'center', color: V('titulo'), background: V('boton'), border: `1px solid ${V('borde')}`, pointerEvents: 'auto' }}>
            <svg width="20" height="20" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" aria-hidden><path d="M6 6l12 12M18 6L6 18" /></svg>
          </Link>
          </span>
        </div>
      </div>

      {/* Abajo, para la tarjeta que se está viendo: «Escribe» (texto, sin botón), me gusta y compartir. */}
      <div style={{ position: 'fixed', bottom: 0, left: 0, right: 0, zIndex: 41, pointerEvents: 'none', padding: `0 clamp(18px, 4vw, 56px) calc(18px + env(safe-area-inset-bottom, 0px))` }}>
        <div style={{ maxWidth: 680, margin: '0 auto' }}>
          {actual === 0 && tarjetas.length > 1 && <p aria-hidden className="vl-reel-flecha" style={{ display: 'flex', justifyContent: 'center', color: V('suave'), margin: '0 0 6px' }}><svg width="24" height="24" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="1.8" strokeLinecap="round" strokeLinejoin="round"><path d="M6 9l6 6 6-6" /></svg></p>}
          <p role="status" style={{ fontFamily: FONT_BODY, fontSize: 16, color: V('suave'), textAlign: 'center', margin: '0 0 4px', minHeight: 22 }}>{copiado ? t('portal.citas.copiado') : ''}</p>
          <div data-guia="citas-acciones" style={{ display: 'grid', gridTemplateColumns: '1fr auto 1fr', alignItems: 'center', gap: 12, pointerEvents: 'auto', opacity: resuelta ? 1 : 0.35, visibility: definicion ? 'hidden' : 'visible' }}>
            <button type="button" onClick={() => { const d = datosDeTarjeta(tj); if (d) registrar('cita_me_gusta', { ...d, virtud: deVirtud ?? null, gusta: !meGusta }); alternarGusta(guardadoDe(tj, deVirtud, fecha)); }} disabled={!resuelta} aria-pressed={meGusta} aria-label={t('portal.citas.me_gusta')} title={t('portal.citas.me_gusta')} style={{ ...icono, justifySelf: 'start' }}>
              <span key={String(meGusta)} className={meGusta ? 'vl-reel-late' : undefined} style={{ display: 'inline-flex' }}><Corazon lleno={meGusta} /></span>
            </button>
            <button type="button" onClick={escribir} disabled={!resuelta}
                    style={{ background: 'none', border: 'none', padding: '0 12px', minHeight: 48, cursor: 'pointer', fontFamily: FONT_BODY, fontSize: 18, fontWeight: 600, color: V('titulo'), textShadow: 'inherit' }}>{t('portal.citas.escribe')}</button>
            <button type="button" onClick={compartir} disabled={!resuelta} aria-label={t('portal.citas.compartir')} title={t('portal.citas.compartir')} style={{ ...icono, justifySelf: 'end' }}><Compartir /></button>
          </div>
        </div>
      </div>
    </section>
  );
}
