// Bloques del panel de colaboradores, en rejilla («bento»): tarjetas del portal (blancas, radio 20, sombra suave)
// colocadas en columnas en vez de apiladas. Tres tonos: clara (la tarjeta normal), acento (con un velo dorado, lo que
// hay que mirar) y oscura (el azul de las tarjetas destacadas del portal, para la cifra principal). Tipografía y
// colores, los del portal (tokens.js): etiquetas `eyebrow`, títulos `titulo()` y cifras en Roboto Slab, texto en
// Roboto. Lo pendiente se dibuja rayado. Solo pintan: los cálculos están en lib/colaboradores.js. Las clases
// .vl-bento* viven en Colaboradores.jsx.
import { useEffect, useRef, useState } from 'react';
import { createPortal } from 'react-dom';
import {
  cuotaAnual, distribucionPorCurso, etapaAlumno, kpisGrupo, materialesDe, objetivoAmigo, progresoAlumno, progresoMedio, validarAlta,
} from '../../lib/colaboradores.js';
import {
  ERROR, FONT_BODY, FONT_SLAB, GOLD_REF, GOLD_REF_DK, INK, LINE, MUTED, NAVY, RADIO_CAMPO, RADIO_TARJETA, SOMBRA_SM,
  SUCCESS_DK, TEMP_COLORS, botonContorno, botonSobreClaro, eyebrow, heroFondo, parrafo, titulo,
} from '../tokens';
import { IconoFlecha } from '../Iconos';
import { desbloqueo, diaISO, fechaLegible, lineaDeTiempo } from '../../lib/calendarioDesbloqueo.js';
import { useLocalPath } from '../../i18n';
import { useNavigate } from 'react-router-dom';
import selloEmbajador from '../../assets/sello-vl-certified.png';

// ── Colores del panel: los del portal ──
export const C = {
  hueco: 'rgba(27,42,74,0.05)',        // pastillas y fondos dentro de una tarjeta (como los chips del portal)
  pista: 'rgba(27,42,74,0.08)',        // fondo de las barras (barraFondo)
  velo: 'rgba(165,139,38,0.12)',       // dorado translúcido del portal (pestaña activa, destacados)
  bordeVelo: 'rgba(165,139,38,0.35)',
};
export const RAYADO = 'repeating-linear-gradient(135deg, rgba(27,42,74,0.12) 0 1.5px, transparent 1.5px 9px)';
const RAYADO_CLARO = 'repeating-linear-gradient(135deg, rgba(255,255,255,0.2) 0 1.5px, transparent 1.5px 9px)';

const euros = (n) => `${n.toLocaleString('es-ES')} €`;
const texto = { ...parrafo };
const flecha = <IconoFlecha width={18} height={18} />;

// ── Piezas comunes ──

/** Enlace de texto con la flecha del portal («Ver licencias →»). */
export function VerMas({ children, onClick, claro = false }) {
  return (
    <button type="button" onClick={onClick} className="vl-bento-vermas"
            style={{ background: 'none', border: 'none', padding: 0, cursor: 'pointer', fontFamily: FONT_BODY, fontSize: 16, fontWeight: 600, color: claro ? '#fff' : NAVY, display: 'inline-flex', alignItems: 'center', gap: 8, alignSelf: 'flex-start' }}>
      {children} {flecha}
    </button>
  );
}

/**
 * Una tarjeta de la rejilla. `ancho`: columnas que ocupa (1, 2 o 4; en pantallas estrechas se ajusta solo).
 * `alto`: filas. `etiqueta`: rótulo dorado en mayúsculas (eyebrow); `titulo`: título en Slab; `sub`: una línea gris.
 * `extra`: algo arriba a la derecha. `onClick`: la tarjeta entera se pulsa (`aria` = su nombre accesible).
 */
export function Tarjeta({ etiqueta, titulo: tituloT, sub, extra, tono = 'clara', ancho = 1, alto = 1, children, onClick, aria }) {
  const oscura = tono === 'oscura';
  const fondo = {
    clara: '#fff',
    acento: `linear-gradient(${C.velo}, ${C.velo}), #fff`,
    oscura: heroFondo,
    rayada: `${RAYADO}, #fff`,
  }[tono];
  const pulsable = onClick ? {
    role: 'button', tabIndex: 0, onClick, 'aria-label': aria,
    onKeyDown: (e) => { if (e.key === 'Enter' || e.key === ' ') { e.preventDefault(); onClick(); } },
  } : {};
  return (
    <section {...pulsable} className={`vl-bento-t vl-bento-a${ancho}${alto > 1 ? ` vl-bento-h${alto}` : ''}${onClick ? ' vl-bento-pulsable' : ''}`}
             style={{
               background: fondo, color: oscura ? '#fff' : INK, borderRadius: RADIO_TARJETA, padding: 24, display: 'flex', flexDirection: 'column', gap: 16, minWidth: 0,
               border: tono === 'acento' ? `1px solid ${C.bordeVelo}` : oscura ? 'none' : '1px solid rgba(27,42,74,0.05)',
               boxShadow: oscura ? '0 8px 24px rgba(15,29,56,0.18)' : SOMBRA_SM,
             }}>
      {(etiqueta || tituloT || extra) && (
        <header style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'flex-start', gap: 12 }}>
          <div style={{ minWidth: 0 }}>
            {etiqueta && <div style={{ ...eyebrow, color: oscura ? 'rgba(255,255,255,0.7)' : eyebrow.color }}>{etiqueta}</div>}
            {tituloT && <h2 style={{ ...titulo(26), color: oscura ? '#fff' : NAVY, margin: etiqueta ? '8px 0 0' : 0 }}>{tituloT}</h2>}
            {sub && <div style={{ ...parrafo, color: oscura ? 'rgba(255,255,255,0.7)' : MUTED, marginTop: 6 }}>{sub}</div>}
          </div>
          {extra && <div style={{ display: 'flex', gap: 8, flexShrink: 0 }}>{extra}</div>}
        </header>
      )}
      {children}
    </section>
  );
}

/** Cifra grande en Roboto Slab (como los porcentajes del Camino), con la unidad pequeña. */
export function Cifra({ valor, unidad, tam = 48, claro = false }) {
  return (
    <div style={{ fontFamily: FONT_SLAB, fontWeight: 700, fontSize: tam, lineHeight: 1, letterSpacing: '-0.015em', color: claro ? '#fff' : NAVY, fontVariantNumeric: 'tabular-nums' }}>
      {valor}{unidad && <span style={{ fontFamily: FONT_BODY, fontWeight: 400, fontSize: 18, letterSpacing: 0, marginLeft: 6, color: claro ? 'rgba(255,255,255,0.7)' : MUTED }}>{unidad}</span>}
    </div>
  );
}

/** Pastilla (cifra + texto), como los chips del portal. */
export function Pastilla({ children, tono = 'clara', fuerte = false }) {
  const fondo = fuerte ? NAVY : tono === 'oscura' ? 'rgba(255,255,255,0.12)' : tono === 'acento' ? '#fff' : C.hueco;
  return (
    <span style={{ display: 'inline-flex', alignItems: 'center', gap: 6, fontFamily: FONT_BODY, fontSize: 16, fontWeight: 500, padding: '6px 14px', borderRadius: 999, background: fondo, color: fuerte || tono === 'oscura' ? '#fff' : NAVY, whiteSpace: 'nowrap' }}>
      {children}
    </span>
  );
}

/** Barra: lo hecho relleno, lo que falta rayado. */
function BarraRayada({ pct, claro = false, alto = 10, color = NAVY }) {
  return (
    <div style={{ height: alto, borderRadius: 999, background: claro ? RAYADO_CLARO : `${RAYADO}, ${C.pista}`, overflow: 'hidden' }} aria-hidden>
      <div style={{ width: `${Math.max(0, Math.min(100, pct))}%`, height: '100%', borderRadius: 999, background: claro ? GOLD_REF : color, transition: 'width 700ms ease' }} />
    </div>
  );
}

function Aviso({ tipo = 'info', children }) {
  const color = { error: ERROR, aviso: GOLD_REF, ok: SUCCESS_DK, info: NAVY }[tipo];
  return (
    <div role={tipo === 'error' ? 'alert' : undefined} style={{ display: 'flex', gap: 10, alignItems: 'baseline', fontFamily: FONT_BODY, fontSize: 16, color: INK, lineHeight: 1.5 }}>
      <span aria-hidden style={{ width: 8, height: 8, borderRadius: '50%', background: color, flexShrink: 0, transform: 'translateY(-1px)' }} />
      <span>{children}</span>
    </div>
  );
}

/** Copia un texto; devuelve qué se acaba de copiar (un momento) para cambiar el rótulo del botón. */
function useCopiar() {
  const [copiado, setCopiado] = useState(null);
  const copiar = (clave, valor) => {
    navigator.clipboard?.writeText(valor).then(() => { setCopiado(clave); setTimeout(() => setCopiado(null), 2200); }).catch(() => {});
  };
  return [copiado, copiar];
}

// Colores de los avatares (los de los temperamentos, que ya son de la casa), por la inicial.
const COLORES_AVATAR = Object.values(TEMP_COLORS);
const colorDe = (nombre) => COLORES_AVATAR[[...nombre].reduce((s, c) => s + c.charCodeAt(0), 0) % COLORES_AVATAR.length];

function Avatar({ nombre, tam = 40, borde }) {
  return (
    <span aria-hidden style={{ width: tam, height: tam, borderRadius: '50%', background: colorDe(nombre), color: '#fff', display: 'grid', placeItems: 'center', fontFamily: FONT_SLAB, fontWeight: 700, fontSize: tam * 0.4, flexShrink: 0, boxSizing: 'border-box', border: borde ? `3px solid ${borde}` : 'none' }}>
      {nombre.charAt(0).toUpperCase()}
    </span>
  );
}

/** En qué curso va alguien según su % total (los cursos tienen distinto nº de pasos). */
function cursoActual(pct, cursos) {
  if (pct >= 100) return 'Completado';
  if (pct <= 0) return 'Sin empezar';
  const total = cursos.reduce((t, c) => t + c.pasos, 0);
  let hechos = (pct / 100) * total;
  for (let i = 0; i < cursos.length; i += 1) {
    if (hechos < cursos[i].pasos) return `Curso ${i + 1}`;
    hechos -= cursos[i].pasos;
  }
  return `Curso ${cursos.length}`;
}

const haceDias = (f) => {
  if (!f) return 'Sin actividad';
  const d = Math.round((Date.now() - new Date(f)) / 86400000);
  return d <= 0 ? 'Activo hoy' : d === 1 ? 'Activo ayer' : `Activo hace ${d} días`;
};
const fechaCorta = (f) => new Date(f).toLocaleDateString('es-ES', { day: 'numeric', month: 'short' });

// ── Personas: una tarjeta por persona, con el mismo lenguaje que las de los grupos ──

/**
 * Tarjeta de una persona: inicial y nombre, su % en grande, en qué curso va y su última actividad, y la barra (dorada;
 * azul si ha terminado; rayada si no ha empezado).
 */
function TarjetaPersona({ nombre, detalle, pct, cursos, pie, etapa, alDia = false }) {
  const completo = pct >= 100;
  const sin = pct <= 0;
  return (
    <li style={{
      listStyle: 'none', borderRadius: 16, padding: 18, display: 'grid', gap: 14, minWidth: 0,
      background: sin ? `${RAYADO}, #fff` : completo ? `linear-gradient(${C.hueco}, ${C.hueco}), #fff` : '#fff',
      border: `1px solid ${completo ? 'rgba(27,42,74,0.12)' : LINE}`,
    }}>
      <div style={{ display: 'flex', alignItems: 'center', gap: 12, minWidth: 0 }}>
        <Avatar nombre={nombre} tam={44} />
        <div style={{ minWidth: 0 }}>
          <div style={{ fontFamily: FONT_SLAB, fontWeight: 700, fontSize: 17, color: NAVY, overflow: 'hidden', textOverflow: 'ellipsis', whiteSpace: 'nowrap' }}>{nombre}</div>
          {detalle && <div style={{ fontFamily: FONT_BODY, fontSize: 16, color: MUTED, overflow: 'hidden', textOverflow: 'ellipsis', whiteSpace: 'nowrap' }}>{detalle}</div>}
        </div>
      </div>
      <div style={{ display: 'flex', alignItems: 'flex-end', justifyContent: 'space-between', gap: 10 }}>
        {sin
          ? <div style={{ fontFamily: FONT_SLAB, fontWeight: 700, fontSize: 22, color: MUTED, lineHeight: 1.2 }}>Sin empezar</div>
          : <Cifra valor={pct} unidad="%" tam={34} />}
        {!sin && <Pastilla fuerte={completo}>{completo ? 'Completado' : alDia ? 'Al día' : etapa ? ETIQUETA_ETAPA(etapa) : cursoActual(pct, cursos)}</Pastilla>}
      </div>
      <div style={{ display: 'grid', gap: 8 }}>
        <BarraRayada pct={pct} color={completo ? NAVY : GOLD_REF} alto={8} />
        {pie && <div style={{ fontFamily: FONT_BODY, fontSize: 16, color: MUTED }}>{pie}</div>}
      </div>
    </li>
  );
}

function ListaProgreso({ children }) {
  return <ul className="vl-bento-personas" style={{ margin: 0, padding: 0 }}>{children}</ul>;
}

/** Las mismas tarjetas en fila deslizable (con el dedo, la rueda o las flechas), una «página» por pulsación. */
function SliderProgreso({ children }) {
  const fila = useRef(null);
  const [desborda, setDesborda] = useState(false);
  useEffect(() => {
    const el = fila.current;
    if (!el || typeof ResizeObserver === 'undefined') return undefined;
    const medir = () => setDesborda(el.scrollWidth > el.clientWidth + 2);
    const ro = new ResizeObserver(medir);
    ro.observe(el);
    medir();
    return () => ro.disconnect();
  }, [children]);
  const mover = (dir) => { const el = fila.current; if (el) el.scrollBy({ left: dir * el.clientWidth * 0.9, behavior: 'smooth' }); };
  const flechaBtn = (dir, etiqueta) => (
    <button type="button" onClick={() => mover(dir)} aria-label={etiqueta}
            style={{ ...botonContorno, width: 40, height: 40, padding: 0, borderRadius: 999, display: 'grid', placeItems: 'center' }}>
      <IconoFlecha width={18} height={18} style={dir < 0 ? { transform: 'rotate(180deg)' } : undefined} />
    </button>
  );
  return (
    <div style={{ display: 'grid', gap: 12, minWidth: 0 }}>
      <ul ref={fila} className="vl-bento-slider" style={{ margin: 0, padding: 0 }}>{children}</ul>
      {desborda && (
        <div style={{ display: 'flex', justifyContent: 'flex-end', gap: 8 }}>
          {flechaBtn(-1, 'Anteriores')}
          {flechaBtn(1, 'Siguientes')}
        </div>
      )}
    </div>
  );
}

/** Los alumnos de un grupo, de más a menos avanzados. */
/** ¿La etapa de un alumno es un curso aún cerrado por el calendario? Entonces va «al día». */
const cerrado = (calendario, etapa) => /^c\d+$/.test(etapa ?? '') && desbloqueo(calendario, { curso: `curso${etapa.slice(1)}` }).bloqueado;
const ETIQUETA_ETAPA = (clave) => (clave === 'sin' ? 'Sin empezar' : clave === 'fin' ? 'Completado' : `Curso ${clave.slice(1)}`);

/** Los alumnos de un grupo, de más a menos avanzados, con filtros por la etapa en la que van. Las etapas sin nadie
 *  se ven, pero apagadas y sin poder pulsarse. */
export function Alumnos({ alumnos, cursos, lider, titulo: tituloA = 'Tus alumnos', calendario }) {
  const [filtro, setFiltro] = useState('todos');
  const filas = alumnos.map((a) => ({ a, pct: progresoAlumno(a, cursos).pct, etapa: etapaAlumno(a, cursos) }))
    .sort((x, y) => y.pct - x.pct || x.a.nombre.localeCompare(y.a.nombre, 'es'));
  const etapas = distribucionPorCurso(alumnos, cursos);
  const actual = filtro !== 'todos' && etapas.find((e) => e.clave === filtro)?.n ? filtro : 'todos';
  const visibles = actual === 'todos' ? filas : filas.filter((f) => f.etapa === actual);
  const chip = (clave, etiqueta, n) => (
    <button key={clave} type="button" className="vl-colab-pildora vl-colab-filtro" aria-pressed={actual === clave} disabled={n === 0}
            onClick={() => setFiltro(clave)}>
      {etiqueta} <span style={{ opacity: 0.7, fontWeight: 500 }}>· {n}</span>
    </button>
  );
  return (
    <Tarjeta ancho={4} etiqueta={`${alumnos.length} ${alumnos.length === 1 ? 'persona' : 'personas'}`} titulo={tituloA} sub="De más a menos avanzado, con su última actividad.">
      {alumnos.length === 0 ? <p style={texto}>Aún no hay alumnos en este grupo.</p> : (
        <>
          <div role="group" aria-label="Filtrar por avance" style={{ display: 'flex', flexWrap: 'wrap', gap: 8 }}>
            {chip('todos', 'Todos', alumnos.length)}
            {etapas.map((e) => chip(e.clave, ETIQUETA_ETAPA(e.clave), e.n))}
          </div>
          <ListaProgreso>
            {visibles.map(({ a, pct, etapa }) => {
              const nombre = `${a.nombre} ${a.apellidos}`;
              // La etapa es la misma que usan los filtros (primer curso sin terminar), no la que sale del % redondeado.
              return <TarjetaPersona key={a.id} nombre={nombre} detalle={lider === nombre ? 'Líder del grupo' : a.email} pct={pct} cursos={cursos} etapa={etapa} alDia={cerrado(calendario, etapa)} pie={haceDias(a.ultimaActividad)} />;
            })}
          </ListaProgreso>
        </>
      )}
    </Tarjeta>
  );
}

// ── En qué curso está cada alumno ──

/**
 * Una fila por etapa (sin empezar, cada curso con su nombre, completado) con cuántos alumnos hay en ella ahora y
 * una barra proporcional. Se lee de arriba abajo, como el recorrido de la formación.
 */
function Distribucion({ alumnos, cursos, calendario }) {
  const datos = distribucionPorCurso(alumnos, cursos);
  const max = Math.max(1, ...datos.map((d) => d.n));
  const fila = (d) => {
    if (d.clave === 'sin') return { nombre: 'Sin empezar', detalle: '', fondo: `${RAYADO}, ${C.pista}` };
    if (d.clave === 'fin') return { nombre: 'Formación completada', detalle: '', fondo: NAVY };
    const i = Number(d.clave.slice(1)) - 1;
    // Curso aún cerrado por el calendario: quien está aquí lo ha hecho todo y espera a que se abra.
    const espera = desbloqueo(calendario, { curso: cursos[i]?.id });
    return { nombre: `Curso ${i + 1}`, detalle: espera.bloqueado ? `se abre el ${fechaLegible(espera.hasta)}` : cursos[i]?.titulo ?? '', fondo: espera.bloqueado ? NAVY : GOLD_REF };
  };
  return (
    <ul style={{ listStyle: 'none', margin: 0, padding: 0, display: 'grid', gap: 10 }}>
      {datos.map((d) => {
        const f = fila(d);
        return (
          <li key={d.clave} className="vl-bento-etapa" style={{ opacity: d.n ? 1 : 0.55 }}>
            <div style={{ minWidth: 0, fontFamily: FONT_BODY, fontSize: 16, color: INK, overflow: 'hidden', textOverflow: 'ellipsis', whiteSpace: 'nowrap' }}>
              <strong style={{ fontWeight: 600, color: NAVY }}>{f.nombre}</strong>{f.detalle && <span style={{ color: MUTED }}> · {f.detalle}</span>}
            </div>
            <div style={{ height: 10, borderRadius: 999, background: C.pista, overflow: 'hidden' }} aria-hidden>
              <div style={{ width: `${(d.n / max) * 100}%`, height: '100%', borderRadius: 999, background: f.fondo, transition: 'width 700ms ease' }} />
            </div>
            <div style={{ fontFamily: FONT_BODY, fontSize: 16, color: d.n ? NAVY : MUTED, fontWeight: d.n ? 600 : 400, textAlign: 'right', whiteSpace: 'nowrap' }}>
              {d.n} {d.n === 1 ? 'alumno' : 'alumnos'}
            </div>
          </li>
        );
      })}
    </ul>
  );
}

// ── Resumen de un grupo (o de varios sumados) ──

/**
 * Las tarjetas de cifras de un grupo: progreso medio (oscura), activos, las `extra` (licencias, cuota, grupos…, ya
 * montadas como <Tarjeta>), en qué curso está cada uno y sin empezar.
 */
export function Cifras({ etiqueta, alumnos, cursos, extra = [], calendario, conCursos = true }) {
  const extras = extra.filter(Boolean);
  // Rejilla de 4 columnas: progreso (2) + activos (1) + extras (1 c/u) + cursos (2) + sin empezar (1). «Sin empezar»
  // solo entra si con ella no queda un hueco de una columna (con un número impar de columnas ocupadas); si no, se
  // omite (el dato sigue en «En qué curso está cada uno») y el hueco de dos lo rellena la siguiente tarjeta ancha.
  // Sin extras, la tarjeta de cursos ocupa la fila entera.
  // Sin la tarjeta de cursos (el panel de organización la junta con los grupos): solo si cierra la fila.
  const conSinEmpezar = conCursos ? (5 + extras.length) % 2 === 1 : (3 + extras.length) % 4 === 3;
  const k = kpisGrupo(alumnos, cursos);
  const medio = progresoMedio(alumnos, cursos);
  const marcas = Math.min(k.total, 24);
  const activas = Math.round((k.activos / Math.max(1, k.total)) * marcas);
  return (
    <>
      <Tarjeta tono="oscura" ancho={2} etiqueta="Progreso medio" sub={etiqueta}>
        <div style={{ display: 'flex', alignItems: 'flex-end', justifyContent: 'space-between', gap: 16, flexWrap: 'wrap', marginTop: 'auto' }}>
          <Cifra valor={medio} unidad="%" tam={64} claro />
          <div style={{ display: 'flex', gap: 8, flexWrap: 'wrap' }}>
            <Pastilla tono="oscura">{k.completados} {k.completados === 1 ? 'completado' : 'completados'}</Pastilla>
            <Pastilla tono="oscura">{k.total - k.completados - k.sinEmpezar} en curso</Pastilla>
          </div>
        </div>
        <BarraRayada pct={medio} claro />
      </Tarjeta>

      <Tarjeta etiqueta="Activos" sub="En los últimos 30 días">
        <div style={{ marginTop: 'auto' }}>
          <Cifra valor={k.activos} unidad={`de ${k.total}`} />
          <div style={{ display: 'flex', gap: 4, marginTop: 16 }} aria-hidden>
            {Array.from({ length: marcas }, (_, i) => (
              <span key={i} style={{ flex: 1, height: 22, borderRadius: 999, background: i < activas ? NAVY : `${RAYADO}, ${C.pista}` }} />
            ))}
          </div>
        </div>
      </Tarjeta>

      {extras}

      {conCursos && (
        <Tarjeta ancho={extras.length ? 2 : 4} etiqueta="Cursos" titulo="En qué curso está cada uno" sub="Cuántos alumnos hay ahora mismo en cada curso.">
          <Distribucion alumnos={alumnos} cursos={cursos} calendario={calendario} />
        </Tarjeta>
      )}

      {conSinEmpezar && (
        <Tarjeta tono={k.sinEmpezar ? 'rayada' : 'clara'} etiqueta="Sin empezar" sub={k.sinEmpezar ? 'Quizá necesitan un empujón.' : 'Todos han empezado.'}>
          <div style={{ marginTop: 'auto' }}><Cifra valor={k.sinEmpezar} unidad={k.sinEmpezar === 1 ? 'alumno' : 'alumnos'} /></div>
        </Tarjeta>
      )}
    </>
  );
}

/** Tarjeta de licencias (con velo dorado si quedan pocas o ninguna). «Ver licencias» lleva a «Tu cuenta». */
export function TarjetaLicencias({ lic, onIr, etiqueta = 'Licencias' }) {
  const t = lic.estado === 'ok' ? 'clara' : 'acento';
  return (
    <Tarjeta tono={t} etiqueta={etiqueta} sub={`${lic.usadas} de ${lic.total} en uso`}>
      <div style={{ marginTop: 'auto', display: 'grid', gap: 14 }}>
        <Cifra valor={lic.disponibles} unidad={lic.disponibles === 1 ? 'libre' : 'libres'} />
        <BarraRayada pct={lic.total ? (Math.min(lic.usadas, lic.total) / lic.total) * 100 : 100} />
        {onIr && <VerMas onClick={onIr}>Ver licencias</VerMas>}
      </div>
    </Tarjeta>
  );
}

/** Tarjeta de la cuota anual (resumen). «Ver cuota» lleva a «Altas y ventas». */
export function TarjetaCuota({ perfil, tipo, onIr }) {
  const c = cuotaAnual(tipo, perfil);
  if (!c) return null;
  return (
    <Tarjeta etiqueta="Tu cuota" sub={c.tope ? `De ${euros(c.tope)} este año` : 'Este año, sin tope'}>
      <div style={{ marginTop: 'auto', display: 'grid', gap: 14 }}>
        <Cifra valor={c.importe.toLocaleString('es-ES')} unidad="€" />
        {c.tope && <BarraRayada pct={(c.importe / c.tope) * 100} color={GOLD_REF} />}
        {onIr && <VerMas onClick={onIr}>Ver cuota</VerMas>}
      </div>
    </Tarjeta>
  );
}

/** Tarjeta «N grupos». «Ver grupos» lleva a la pestaña Grupos. */
export function TarjetaGrupos({ n, onIr }) {
  return (
    <Tarjeta tono="acento" etiqueta="Grupos" sub="Que gestionas o supervisas">
      <div style={{ marginTop: 'auto', display: 'grid', gap: 14 }}>
        <Cifra valor={n} unidad="grupos" />
        <VerMas onClick={onIr}>Ver grupos</VerMas>
      </div>
    </Tarjeta>
  );
}

/** Resumen: las cifras sumadas y, con un solo grupo, sus alumnos debajo. */
export function Resumen({ alumnos, cursos, etiqueta, extra = [], conAlumnos = false, lider, calendario }) {
  if (!alumnos.length) {
    return (
      <div className="vl-bento">
        <Tarjeta ancho={2} tono="rayada" etiqueta="Tu grupo" titulo="Aún no tienes alumnos" sub="Cuando des de alta a tus primeros alumnos, aquí verás cómo avanzan." />
        {extra.filter(Boolean)}
      </div>
    );
  }
  return (
    <div className="vl-bento">
      <Cifras etiqueta={etiqueta} alumnos={alumnos} cursos={cursos} extra={extra} calendario={calendario} />
      {conAlumnos && <Alumnos alumnos={alumnos} cursos={cursos} lider={lider} calendario={calendario} />}
    </div>
  );
}

// ── Grupos ──

/** Lista de grupos (tarjetas pulsables; el tuyo, con velo dorado y el primero) o el detalle del abierto. */
export function Grupos({ grupos, cursos, abierto, onAbrir, calendario }) {
  const g = grupos.find((x) => x.id === abierto);
  if (g) {
    return (
      <>
        <button type="button" onClick={() => onAbrir(null)} style={{ ...botonContorno, marginBottom: 18 }}>← Todos los grupos</button>
        <div style={{ marginBottom: 18 }}>
          <div style={eyebrow}>{g.propio ? 'Tu grupo' : `Líder: ${g.lider}`}</div>
          <h2 style={{ ...titulo(30), margin: '6px 0 0' }}>{g.nombre}</h2>
        </div>
        <div className="vl-bento">
          <Cifras etiqueta={`${g.alumnos.length} alumnos`} alumnos={g.alumnos} cursos={cursos} calendario={calendario} />
          <Alumnos alumnos={g.alumnos} cursos={cursos} lider={g.lider} titulo="Alumnos" calendario={calendario} />
        </div>
      </>
    );
  }
  const orden = [...grupos].sort((x, y) => Number(Boolean(y.propio)) - Number(Boolean(x.propio)));
  return (
    <div className="vl-bento">
      {orden.map((x) => {
        const k = kpisGrupo(x.alumnos, cursos);
        const medio = progresoMedio(x.alumnos, cursos);
        const t = x.propio ? 'acento' : 'clara';
        return (
          <Tarjeta key={x.id} tono={t} ancho={2} onClick={() => onAbrir(x.id)} aria={`Abrir ${x.nombre}`}
                   etiqueta={x.propio ? 'Tu grupo' : `Líder: ${x.lider}`} titulo={x.nombre}
                   extra={<span aria-hidden style={{ color: NAVY, display: 'grid', placeItems: 'center', height: 30 }}>{flecha}</span>}>
            <div style={{ display: 'flex', alignItems: 'flex-end', justifyContent: 'space-between', gap: 12, flexWrap: 'wrap', marginTop: 'auto' }}>
              <Cifra valor={medio} unidad="% de media" tam={40} />
              <div style={{ display: 'flex', gap: 6, flexWrap: 'wrap' }}>
                <Pastilla tono={t}>{k.total} alumnos</Pastilla>
                {k.sinEmpezar > 0 && <Pastilla tono={t}>{k.sinEmpezar} sin empezar</Pastilla>}
              </div>
            </div>
            <BarraRayada pct={medio} />
          </Tarjeta>
        );
      })}
    </div>
  );
}

// ── Amigo ──

/** Personas que has acercado: el camino hasta 10 (oscura) y cómo va cada una. `junto`: tarjeta que va al lado. */
export function Acercados({ perfil, cursos, junto = null }) {
  const o = objetivoAmigo(perfil.acercados.length);
  const faltan = Math.max(0, o.meta - o.ventas);
  return (
    <>
      <Tarjeta tono="oscura" ancho={2} etiqueta="Tu objetivo" titulo="Personas que has acercado" sub="Con 10 te conviertes en Embajador Certificado.">
        <div style={{ display: 'flex', alignItems: 'flex-end', justifyContent: 'space-between', gap: 16, flexWrap: 'wrap', marginTop: 'auto' }}>
          <Cifra valor={o.ventas} unidad={`de ${o.meta}`} tam={64} claro />
          <Pastilla tono="oscura">{o.alcanzado ? '¡Objetivo cumplido!' : `Te ${faltan === 1 ? 'falta' : 'faltan'} ${faltan}`}</Pastilla>
        </div>
        <div style={{ display: 'flex', gap: 6 }} aria-label={`${o.ventas} de ${o.meta} personas`}>
          {Array.from({ length: o.meta }, (_, i) => {
            const p = perfil.acercados[i];
            return p ? <span key={i} style={{ flex: 1, display: 'grid', placeItems: 'center' }}><Avatar nombre={p.nombre} tam={36} borde="rgba(255,255,255,0.9)" /></span>
              : <span key={i} aria-hidden style={{ flex: 1, height: 36, borderRadius: 999, background: RAYADO_CLARO }} />;
          })}
        </div>
      </Tarjeta>
      {junto}
      <Tarjeta ancho={4} etiqueta="Cómo van" titulo="Las personas que has acercado" sub="Solo ves su nombre de pila y su avance.">
        {perfil.acercados.length === 0 ? <p style={texto}>Todavía nadie ha comprado con tu código. Compártelo con quien creas que le puede ayudar.</p> : (
          <SliderProgreso>
            {[...perfil.acercados].sort((a, b) => b.pct - a.pct).map((p, i) => (
              <TarjetaPersona key={i} nombre={p.nombre} pct={p.pct} cursos={cursos} pie={p.desde && `desde ${fechaCorta(p.desde)}`} />
            ))}
          </SliderProgreso>
        )}
      </Tarjeta>
    </>
  );
}

// ── Código y enlace ──

/** Tu código (grande) y tu enlace, en una tarjeta con velo dorado. */
export function Codigo({ perfil, tipo, ancho = 2 }) {
  const [copiado, copiar] = useCopiar();
  const enlace = 'https://virtuousleadership.com/es/landing-bundle-colaboradores/';
  const visible = enlace.replace(/^https:\/\//, '').replace(/\/$/, '');
  const mensaje = `Te recomiendo la formación de Liderazgo Virtuoso. Con mi código ${perfil.cupon} tienes un ${perfil.descuento} % de descuento: ${enlace}`;
  const formador = tipo === 'formador';
  const pequeno = { ...botonContorno, padding: '9px 16px', background: '#fff' };
  return (
    <Tarjeta tono="acento" ancho={ancho} etiqueta="Tu código"
             sub={formador ? 'Cada compra con tu código suma 20 € a tu cuota.' : `${perfil.descuento} % de descuento para quien lo use.`}>
      <div style={{ display: 'flex', alignItems: 'center', justifyContent: 'space-between', gap: 12, flexWrap: 'wrap', marginTop: 'auto' }}>
        <div style={{ fontFamily: FONT_SLAB, fontWeight: 700, fontSize: 22, letterSpacing: '0.04em', color: NAVY, wordBreak: 'break-all', lineHeight: 1.1 }}>{perfil.cupon}</div>
        <button type="button" onClick={() => copiar('c', perfil.cupon)} style={pequeno}>{copiado === 'c' ? 'Copiado ✓' : 'Copiar código'}</button>
      </div>
      <div className="vl-bento-enlace" style={{ background: '#fff', borderRadius: 999, padding: 6, paddingLeft: 18, display: 'flex', alignItems: 'center', gap: 8, border: `1px solid ${C.bordeVelo}` }}>
        <span className="vl-bento-url" style={{ flex: 1, minWidth: 0, fontFamily: FONT_BODY, fontSize: 16, color: MUTED, overflow: 'hidden', textOverflow: 'ellipsis', whiteSpace: 'nowrap' }}>{visible}</span>
        <button type="button" onClick={() => copiar('e', enlace)} style={{ ...botonContorno, padding: '9px 16px' }}>{copiado === 'e' ? 'Copiado ✓' : 'Copiar enlace'}</button>
        <a href={`https://wa.me/?text=${encodeURIComponent(mensaje)}`} target="_blank" rel="noopener noreferrer" style={{ ...botonSobreClaro, padding: '9px 16px', boxShadow: 'none' }}>WhatsApp</a>
      </div>
    </Tarjeta>
  );
}

// ── Altas ──

const vacio = { nombre: '', apellidos: '', email: '', confirmar: '' };

/** Alta de una persona. Gasta una licencia. */
export function Alta({ lic, emailsConFormacion, emailsConCuenta = [], emailsEnTusGrupos = [], onAlta }) {
  const [f, setF] = useState(vacio);
  const [errores, setErrores] = useState({});
  const [hecho, setHecho] = useState(null);
  const sinLicencias = lic.disponibles <= 0;
  const campo = (k, etiquetaCampo, tipo = 'text') => (
    <label style={{ fontFamily: FONT_BODY, fontSize: 16, color: INK, display: 'grid', gap: 6 }}>
      {etiquetaCampo}
      <input type={tipo} value={f[k]} onChange={(e) => setF({ ...f, [k]: e.target.value })} autoComplete="off" disabled={sinLicencias}
             aria-invalid={Boolean(errores[k])}
             style={{ width: '100%', boxSizing: 'border-box', fontFamily: FONT_BODY, fontSize: 18, padding: '12px 14px', border: `1px solid ${errores[k] ? ERROR : LINE}`, borderRadius: RADIO_CAMPO, background: '#fff', color: INK }} />
      {errores[k] && <span style={{ color: ERROR, fontSize: 16 }}>{errores[k]}</span>}
    </label>
  );
  const [enviando, setEnviando] = useState(false);
  const enviar = async (e) => {
    e.preventDefault();
    if (enviando) return;
    const v = validarAlta(f, { disponibles: lic.disponibles, emailsConFormacion, emailsEnTusGrupos });
    setErrores(v.errores);
    if (!v.ok) { setHecho(null); return; }
    const email = f.email.trim().toLowerCase();
    const datos = { nombre: f.nombre.trim(), apellidos: f.apellidos.trim(), email };
    const resultado = onAlta(datos);
    if (resultado && typeof resultado.then === 'function') {
      // Cuenta real: el alta va al servidor, que dice cómo ha ido. → { mensaje } o lanza un Error con el texto.
      setEnviando(true);
      setHecho(null);
      try {
        const r = await resultado;
        setHecho(r.mensaje);
        setF(vacio);
      } catch (err) {
        setErrores({ general: err.message });
      } finally {
        setEnviando(false);
      }
      return;
    }
    // Igual que hoy en WordPress: si ya tenía cuenta, se le abre la formación y entra con su contraseña de siempre.
    const yaTeniaCuenta = emailsConCuenta.map((x) => x.toLowerCase()).includes(email);
    setHecho(yaTeniaCuenta
      ? `${f.nombre.trim()} ya tenía cuenta: le hemos abierto la formación y está en tu grupo. Entra con su contraseña de siempre.`
      : `${f.nombre.trim()} ya está dado de alta y en tu grupo. Le llegará un correo para crear su contraseña.`);
    setF(vacio);
  };
  return (
    <Tarjeta ancho={2} alto={2} etiqueta="Alta de alumnos" titulo="Da de alta a una persona" sub="Tendrá un año de acceso y gastarás una licencia."
             extra={<Pastilla fuerte={!sinLicencias}>{lic.disponibles} {lic.disponibles === 1 ? 'libre' : 'libres'}</Pastilla>}>
      {sinLicencias && <Aviso tipo="error">No te quedan licencias, así que no puedes dar de alta a nadie. Pide más en «Tu cuenta».</Aviso>}
      {hecho && <Aviso tipo="ok">{hecho}</Aviso>}
      {errores.general && !sinLicencias && <Aviso tipo="error">{errores.general}</Aviso>}
      {/* Fila 1: nombre y apellidos. Fila 2: correo y repetición. Debajo, el botón. */}
      <form onSubmit={enviar} className="vl-colab-alta" style={{ display: 'grid', gap: 14 }}>
        {campo('nombre', 'Nombre')}
        {campo('apellidos', 'Apellidos')}
        {campo('email', 'Correo electrónico', 'email')}
        {campo('confirmar', 'Repite el correo', 'email')}
        <div style={{ gridColumn: '1 / -1', display: 'flex', alignItems: 'center', justifyContent: 'space-between', gap: 12, flexWrap: 'wrap', marginTop: 6 }}>
          <span style={texto}>{sinLicencias ? 'Sin licencias libres no se puede dar de alta.' : `Gastará 1 licencia: te ${lic.disponibles - 1 === 1 ? 'quedará 1' : `quedarán ${lic.disponibles - 1}`}.`}</span>
          <button type="submit" disabled={sinLicencias || enviando} style={{ ...botonSobreClaro, opacity: sinLicencias || enviando ? 0.4 : 1, cursor: sinLicencias ? 'not-allowed' : enviando ? 'wait' : 'pointer' }}>{enviando ? 'Dando de alta…' : <>Dar de alta {flecha}</>}</button>
        </div>
      </form>
      <p style={texto}>Revisa el correo con tu alumno antes de enviarlo: le llegará ahí la invitación para crear su contraseña.</p>
    </Tarjeta>
  );
}

/** Tu cuota anual, en detalle. */
export function Cuota({ perfil, tipo, ancho = 1 }) {
  const c = cuotaAnual(tipo, perfil);
  if (!c) return null;
  const renov = perfil.renovacionAcreditacion;
  const faltan = renov ? Math.ceil((new Date(renov) - new Date()) / 86400000) : null;
  return (
    <Tarjeta ancho={ancho} etiqueta="Tu cuota anual" sub={c.tope ? `Tope: ${euros(c.tope)}` : 'Sin tope'}>
      <Cifra valor={c.importe.toLocaleString('es-ES')} unidad="€" />
      {c.tope && <BarraRayada pct={(c.importe / c.tope) * 100} color={GOLD_REF} />}
      <div style={{ display: 'flex', gap: 6, flexWrap: 'wrap' }}>
        {tipo !== 'embajador' && <Pastilla>{perfil.ventasCupon} compras × 20 €</Pastilla>}
        <Pastilla>{perfil.renovaciones} renovaciones × 25 €</Pastilla>
      </div>
      {c.alcanzado && <Aviso tipo="ok">Has llegado al tope del año.</Aviso>}
      {renov && faltan != null && <p style={texto}>Renuevas tu acreditación el {new Date(renov).toLocaleDateString('es-ES', { day: 'numeric', month: 'long', year: 'numeric' })} (faltan {faltan} días).</p>}
    </Tarjeta>
  );
}

// ── Tu cuenta ──

/** Licencias en detalle: una casilla por licencia (hasta 60), avisos y pedir más. */
export function Licencias({ lic, tipo, onPedir, soloLectura = false, etiqueta = 'Tus licencias' }) {
  const [abierto, setAbierto] = useState(false);
  const [cantidad, setCantidad] = useState('');
  const [enviado, setEnviado] = useState(false);
  const formador = tipo === 'formador';
  const casillas = lic.total > 0 && lic.total <= 60;
  return (
    <Tarjeta tono={lic.estado === 'ok' ? 'clara' : 'acento'} ancho={2} etiqueta={etiqueta} sub={`${lic.usadas} en uso. Cada alumno ocupa una durante un año.`}>
      <Cifra valor={lic.disponibles} unidad={`de ${lic.total} libres`} />
      {casillas ? (
        <div style={{ display: 'flex', flexWrap: 'wrap', gap: 5 }} aria-hidden>
          {Array.from({ length: lic.total }, (_, i) => (
            <span key={i} style={{ width: 22, height: 22, borderRadius: 7, background: i < lic.usadas ? NAVY : `${RAYADO}, #fff`, border: i < lic.usadas ? 'none' : `1px solid ${LINE}`, boxSizing: 'border-box' }} />
          ))}
        </div>
      ) : <BarraRayada pct={lic.total ? (Math.min(lic.usadas, lic.total) / lic.total) * 100 : 100} />}
      {lic.sobrepasado && <Aviso tipo="error">Tienes más alumnos ({lic.usadas}) que licencias ({lic.total}).</Aviso>}
      {lic.estado === 'sin' && !lic.sobrepasado && (
        <Aviso tipo="error">{formador && lic.total === 0
          ? 'No tienes licencias. Solo las necesitas si quieres incluir los cursos en línea en tu formación.'
          : 'No tienes licencias disponibles.'}</Aviso>
      )}
      {lic.estado === 'pocas' && <Aviso tipo="aviso">Te vas a quedar sin licencias pronto.</Aviso>}
      {soloLectura ? null : enviado ? (
        <Aviso tipo="ok">Hemos recibido tu petición de {cantidad} licencias. El equipo te escribirá.</Aviso>
      ) : abierto ? (
        <form onSubmit={(e) => { e.preventDefault(); if (Number(cantidad) > 0) { onPedir?.(Number(cantidad)); setEnviado(true); } }}
              style={{ display: 'flex', gap: 8, alignItems: 'center', flexWrap: 'wrap' }}>
          <input type="number" min="1" required value={cantidad} onChange={(e) => setCantidad(e.target.value)} aria-label="Cuántas licencias" placeholder="Cuántas"
                 style={{ width: 130, fontFamily: FONT_BODY, fontSize: 18, padding: '11px 14px', border: `1px solid ${LINE}`, borderRadius: RADIO_CAMPO, background: '#fff', color: INK }} />
          <button type="submit" style={botonSobreClaro}>Enviar petición</button>
          <button type="button" onClick={() => setAbierto(false)} style={botonContorno}>Cancelar</button>
        </form>
      ) : (
        <div><button type="button" onClick={() => setAbierto(true)} style={botonSobreClaro}>{formador ? 'Adquirir licencias' : 'Pedir más licencias'}</button></div>
      )}
    </Tarjeta>
  );
}

/** Cómo funciona: las dos formas de sumar personas. */
export function Intro() {
  const fila = (n, t, d) => (
    <div style={{ display: 'flex', gap: 14, alignItems: 'flex-start' }}>
      <span style={{ width: 34, height: 34, borderRadius: '50%', background: C.velo, color: GOLD_REF_DK, display: 'grid', placeItems: 'center', fontFamily: FONT_SLAB, fontSize: 16, fontWeight: 700, flexShrink: 0 }}>{n}</span>
      <div><div style={{ fontFamily: FONT_BODY, fontSize: 17, fontWeight: 600, color: NAVY }}>{t}</div><p style={texto}>{d}</p></div>
    </div>
  );
  return (
    <Tarjeta ancho={2} etiqueta="Cómo funciona" titulo="Dos formas de sumar personas">
      {fila(1, 'Con tus licencias', 'Das de alta a alumnos directamente: cada alta gasta una licencia y les da un año de acceso.')}
      {fila(2, 'Con tu código', 'Cualquiera puede comprar la formación por su cuenta y queda asociado a ti.')}
    </Tarjeta>
  );
}

/** Tu ficha pública, si está publicada. */
const iniciales = (t) => t.split(/\s+/).filter(Boolean).slice(0, 2).map((w) => w[0].toUpperCase()).join('');
const MESES = ['enero', 'febrero', 'marzo', 'abril', 'mayo', 'junio', 'julio', 'agosto', 'septiembre', 'octubre', 'noviembre', 'diciembre'];
const mesAnio = (iso) => { const d = new Date(iso); return `${MESES[d.getMonth()]} ${d.getFullYear()}`; };
const ROL_FICHA = { formador: 'Formador certificado', embajador: 'Embajador certificado' };
// Sello de la esquina por rol (brief 7.3, «sello de la ficha»). Falta el de formador: hasta tenerlo, sin sello.
const SELLO_FICHA = { embajador: selloEmbajador };

/** Ficha pública del colaborador (brief 7.2): foto a sangre a la izquierda, sello arriba a la derecha, nombre, rol,
 *  país, «certificado desde» (la fecha en que entró como colaborador, `_vlc_colab_desde`), bio y correo de contacto (solo si es @virtuousleadership.com). */
export function FichaPublica({ perfil, onCerrar }) {
  const rol = perfil.roles.includes('formador') ? 'formador' : 'embajador';
  const f = perfil.ficha ?? {};
  const nombre = `${perfil.nombre} ${perfil.apellidos}`;
  const email = f.email && /@virtuousleadership\.com$/i.test(f.email) ? f.email : null;
  const sello = SELLO_FICHA[rol];
  const dato = (etiqueta, valor) => (
    <div style={{ display: 'grid', gap: 6 }}>
      <span style={{ ...eyebrow, color: MUTED }}>{etiqueta}</span>
      <span style={{ fontFamily: FONT_SLAB, fontWeight: 700, fontSize: 24, color: NAVY, lineHeight: 1.15 }}>{valor}</span>
    </div>
  );
  return createPortal(
    <div role="dialog" aria-modal="true" aria-label={`Ficha de ${nombre}`} className="vl-colab-velo"
         onClick={(e) => { if (e.target === e.currentTarget) onCerrar(); }}
         style={{ position: 'fixed', inset: 0, zIndex: 60, background: 'rgba(15,29,56,0.45)', display: 'grid', placeItems: 'center', padding: 16, overflowY: 'auto' }}>
      <div style={{ width: '100%', maxWidth: 980, display: 'grid', gap: 10 }}>
        <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', gap: 12 }}>
          <span style={{ fontFamily: FONT_BODY, fontSize: 16, color: '#fff' }}>{perfil.fichaPublica ? 'Así te ve quien visita el equipo de Virtuous Leadership.' : 'Vista previa: tu ficha aún no está publicada.'}</span>
          <button type="button" onClick={onCerrar} aria-label="Cerrar" style={{ ...botonContorno, background: '#fff', padding: '6px 14px' }}>✕</button>
        </div>
        <article className="vl-colab-ventana vl-ficha" style={{ position: 'relative', background: '#fff', borderRadius: RADIO_TARJETA, border: `1px solid ${LINE}`, overflow: 'hidden', boxShadow: SOMBRA_SM }}>
          <div className="vl-ficha-foto" style={{ background: NAVY, display: 'grid', placeItems: 'center' }}>
            {f.foto
              ? <img src={f.foto} alt={nombre} style={{ width: '100%', height: '100%', objectFit: 'cover', display: 'block' }} />
              : <span aria-hidden style={{ fontFamily: FONT_SLAB, fontWeight: 700, fontSize: 72, color: 'rgba(255,255,255,0.9)' }}>{iniciales(nombre)}</span>}
          </div>
          <div className={`vl-ficha-cuerpo${sello ? ' vl-ficha-consello' : ''}`} style={{ display: 'grid', alignContent: 'center', gap: 22, minWidth: 0 }}>
            {sello && <img className="vl-ficha-sello" src={sello} alt={ROL_FICHA[rol]} style={{ position: 'absolute', top: 24, right: 24, width: 120, height: 120 }} />}
            <div style={{ display: 'grid', gap: 10 }}>
              <div style={{ display: 'flex', flexWrap: 'wrap', alignItems: 'center', gap: '6px 14px' }}>
                <span style={{ ...eyebrow, letterSpacing: '0.12em' }}>Virtuous Leadership®</span>
                <span aria-hidden style={{ width: 1, height: 22, background: LINE }} />
                <span style={{ ...eyebrow, letterSpacing: '0.12em', color: NAVY }}>{ROL_FICHA[rol]}</span>
              </div>
              <h2 style={{ ...titulo(56), margin: 0, lineHeight: 1.05 }}>{nombre}</h2>
              {f.pais && <span style={{ fontFamily: FONT_BODY, fontSize: 18, color: MUTED }}>{f.pais}</span>}
            </div>
            <div style={{ borderTop: `1px solid ${LINE}`, paddingTop: 22, display: 'flex', flexWrap: 'wrap', gap: '18px 48px' }}>
              {f.desde && dato(rol === 'formador' ? 'Formador certificado desde' : 'Embajador certificado desde', mesAnio(f.desde))}
            </div>
            {f.bio && <p style={{ ...texto, margin: 0, maxWidth: '60ch' }}>{f.bio}</p>}
            {email && <span style={{ fontFamily: FONT_BODY, fontSize: 16, color: NAVY }}>Contacto: <strong>{email}</strong></span>}
          </div>
        </article>
      </div>
    </div>,
    document.body,
  );
}

export function Perfil({ perfil }) {
  const [abierta, setAbierta] = useState(false);
  const publicada = Boolean(perfil.fichaPublica);
  return (
    <Tarjeta ancho={2} etiqueta="Tu perfil" titulo="Mi ficha"
             sub={publicada ? 'Así te ve quien visita el equipo de Virtuous Leadership.' : 'Tu ficha aún no está publicada en el equipo de Virtuous Leadership.'}>
      <p style={{ ...texto, marginTop: 'auto' }}>{publicada ? 'Para cambiarla' : 'Para publicarla o cambiarla'}, escribe a admin@virtuousleadership.com.</p>
      <div><button type="button" style={botonContorno} onClick={() => setAbierta(true)}>{publicada ? 'Ver mi ficha' : 'Ver cómo quedaría'}</button></div>
      {abierta && <FichaPublica perfil={perfil} onCerrar={() => setAbierta(false)} />}
    </Tarjeta>
  );
}

// ── Para descargar ──

const APARTADOS = {
  amigo: [{ id: 'materiales', titulo: 'Materiales' }],
  embajador: [{ id: 'materiales', titulo: 'Materiales' }],
  formador: [{ id: 'imparticion', titulo: 'Materiales de impartición' }, { id: 'comercial', titulo: 'Material comercial' }],
  director: [{ id: 'imparticion', titulo: 'Lecturas recomendadas' }, { id: 'comercial', titulo: 'Kit para compartir' }],
  lider: [{ id: 'materiales', titulo: 'Materiales de formación' }],
};

/** Fila de una lista con la flecha del portal a la derecha. */
function FilaFlecha({ children, extra, onClick }) {
  const contenido = (
    <>
      <span style={{ fontFamily: FONT_BODY, fontWeight: 600, fontSize: 17, color: NAVY, minWidth: 0 }}>{children}</span>
      <span style={{ display: 'flex', alignItems: 'center', gap: 12, color: MUTED, fontFamily: FONT_BODY, fontSize: 16, flexShrink: 0 }}>{extra}{onClick && flecha}</span>
    </>
  );
  const estilo = { display: 'flex', justifyContent: 'space-between', alignItems: 'center', gap: 12, padding: '14px 0', width: '100%', background: 'none', border: 'none', borderTop: `1px solid ${LINE}`, cursor: onClick ? 'pointer' : 'default', textAlign: 'left', boxSizing: 'border-box' };
  return onClick ? <button type="button" onClick={onClick} className="vl-bento-filaflecha" style={estilo}>{contenido}</button> : <div style={estilo}>{contenido}</div>;
}

function ListaMateriales({ materiales }) {
  return <div>{materiales.map((m) => <FilaFlecha key={m.id} extra={`${m.formato} · disponible pronto`}>{m.titulo}</FilaFlecha>)}</div>;
}

function Ventana({ titulo: tituloV, onCerrar, children }) {
  // En un portal: dentro de una tarjeta animada, `position: fixed` queda atrapado (mismo caso que la ficha).
  return createPortal(
    <div role="dialog" aria-modal="true" aria-label={tituloV} className="vl-colab-velo"
         onClick={(e) => { if (e.target === e.currentTarget) onCerrar(); }}
         style={{ position: 'fixed', inset: 0, zIndex: 60, background: 'rgba(15,29,56,0.45)', display: 'grid', placeItems: 'center', padding: 16 }}>
      <div className="vl-colab-ventana" style={{ background: '#fff', borderRadius: RADIO_TARJETA, padding: 24, width: '100%', maxWidth: 560, maxHeight: '85vh', overflowY: 'auto', boxSizing: 'border-box', boxShadow: SOMBRA_SM }}>
        <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', gap: 12, marginBottom: 8 }}>
          <h2 style={{ ...titulo(26), margin: 0 }}>{tituloV}</h2>
          <button type="button" onClick={onCerrar} aria-label="Cerrar" style={{ ...botonContorno, padding: '6px 14px' }}>✕</button>
        </div>
        {children}
        <p style={{ ...texto, marginTop: 12 }}>Solo se descargan en tu idioma.</p>
      </div>
    </div>,
    document.body,
  );
}

/** Para descargar: con un solo apartado, la lista; con varios, una fila por apartado que abre su ventana. */
export function Descargas({ tipo, ancho = 2, alto = 1, titulo: tituloD = 'Materiales', sub = 'Para presentar y compartir la formación.' }) {
  const [abierto, setAbierto] = useState(null);
  const apartados = (APARTADOS[tipo] ?? []).filter((a) => materialesDe(tipo, a.id === 'materiales' ? undefined : a.id).length);
  if (!apartados.length) return null;
  const actual = apartados.find((a) => a.id === abierto);
  return (
    <Tarjeta ancho={ancho} alto={alto} etiqueta="Para descargar" titulo={tituloD} sub={sub}>
      {apartados.length === 1 ? <ListaMateriales materiales={materialesDe(tipo)} /> : (
        <div>
          {apartados.map((a) => (
            <FilaFlecha key={a.id} onClick={() => setAbierto(a.id)} extra={materialesDe(tipo, a.id).length === 1 ? '1 archivo' : `${materialesDe(tipo, a.id).length} archivos`}>{a.titulo}</FilaFlecha>
          ))}
        </div>
      )}
      {actual && (
        <Ventana titulo={actual.titulo} onCerrar={() => setAbierto(null)}>
          <ListaMateriales materiales={materialesDe(tipo, actual.id)} />
        </Ventana>
      )}
    </Tarjeta>
  );
}

// ── Calendario de desbloqueo (lo comparten colaboradores y organizaciones) ──

/** Tarjeta corta del Resumen: lo próximo que se abre. Sin calendario, todos los cursos están abiertos. */
export function TarjetaCalendario({ calendario, cursos, onIr }) {
  const filas = lineaDeTiempo(calendario, cursos);
  const sig = filas.find((f) => f.estado === 'siguiente');
  return (
    <Tarjeta etiqueta="Calendario" sub={!filas.length ? 'Sin fechas de apertura' : sig ? 'Lo próximo que se abre' : 'Ya está todo abierto'}>
      <div style={{ marginTop: 'auto', display: 'grid', gap: 10 }}>
        {sig ? (
          <>
            <div style={{ fontFamily: FONT_SLAB, fontWeight: 700, fontSize: 26, lineHeight: 1.15, color: NAVY }}>{sig.fechaTexto}</div>
            <div style={{ ...texto, color: INK }}>{sig.etiqueta} · {sig.titulo}</div>
          </>
        ) : <p style={texto}>{filas.length ? 'Tus alumnos tienen ya todos los cursos del calendario.' : 'Tus alumnos tienen todos los cursos abiertos desde el primer día.'}</p>}
        {onIr && filas.length > 0 && <VerMas onClick={onIr}>Ver calendario</VerMas>}
      </div>
    </Tarjeta>
  );
}

/**
 * El calendario entero: cuándo se abre cada curso o módulo. Lo configura Admin con el cliente al empezar; los demás
 * solo lo ven. `editable` (solo el director de una organización): cambia fechas y avisa de que lo verán todos.
 */
export function Calendario({ calendario, cursos, ancho = 2, editable = false, onCambiar, quien = 'tus alumnos', titulo: tituloC = 'Cuándo se abre cada curso', nota }) {
  const [editando, setEditando] = useState(false);
  const [borrador, setBorrador] = useState(calendario ?? []);
  const [guardado, setGuardado] = useState(false);
  const filas = lineaDeTiempo(calendario, cursos);
  const hoy = diaISO();
  const color = { abierto: SUCCESS_DK, siguiente: GOLD_REF, cerrado: MUTED };
  const rotulo = { abierto: 'Abierto', siguiente: 'Próximo', cerrado: 'Cerrado' };
  return (
    <Tarjeta ancho={ancho} etiqueta="Calendario de la formación" titulo={tituloC}
             sub={editable ? 'Lo acordamos contigo al empezar. Puedes cambiar las fechas: lo verán todos tus grupos.' : `Lo fija Virtuous Leadership al empezar la formación. ${quien[0].toUpperCase()}${quien.slice(1)} ven cerrado lo que aún no toca, con la fecha en que se abre.`}
             extra={editable && filas.length > 0 && !editando ? <button type="button" onClick={() => { setBorrador(calendario); setEditando(true); setGuardado(false); }} style={botonContorno}>Cambiar fechas</button> : null}>
      {nota && <Aviso tipo="info">{nota}</Aviso>}
      {guardado && <Aviso tipo="ok">Fechas guardadas. Virtuous Leadership recibe un aviso del cambio.</Aviso>}
      {!filas.length ? (
        <p style={texto}>No hay fechas: todos los cursos están abiertos desde el primer día.</p>
      ) : editando ? (
        <form onSubmit={(e) => { e.preventDefault(); onCambiar?.(borrador); setEditando(false); setGuardado(true); }} style={{ display: 'grid', gap: 4 }}>
          {borrador.map((e, i) => (
            <label key={`${e.curso}-${e.modulo ?? ''}`} style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', gap: 12, padding: '10px 0', borderTop: `1px solid ${LINE}`, fontFamily: FONT_BODY, fontSize: 16, color: INK, flexWrap: 'wrap' }}>
              <span><strong style={{ color: NAVY }}>{filas[i]?.etiqueta}</strong> · {filas[i]?.titulo}</span>
              <input type="date" value={e.fecha} min={e.fecha < hoy ? undefined : hoy} disabled={e.fecha <= hoy}
                     onChange={(ev) => setBorrador(borrador.map((x, j) => (j === i ? { ...x, fecha: ev.target.value } : x)))}
                     style={{ fontFamily: FONT_BODY, fontSize: 18, padding: '8px 12px', border: `1px solid ${LINE}`, borderRadius: RADIO_CAMPO, background: e.fecha <= hoy ? C.hueco : '#fff', color: INK }} />
            </label>
          ))}
          <p style={texto}>Lo que ya está abierto no se puede volver a cerrar.</p>
          <div style={{ display: 'flex', gap: 8, flexWrap: 'wrap' }}>
            <button type="submit" style={botonSobreClaro}>Guardar fechas</button>
            <button type="button" onClick={() => setEditando(false)} style={botonContorno}>Cancelar</button>
          </div>
        </form>
      ) : (
        <ol style={{ listStyle: 'none', margin: 0, padding: 0 }}>
          {filas.map((f) => (
            <li key={`${f.curso}-${f.modulo ?? ''}`} style={{ display: 'grid', gridTemplateColumns: '14px minmax(0, 1fr) auto', gap: 14, alignItems: 'center', padding: '12px 0', borderTop: `1px solid ${LINE}` }}>
              <span aria-hidden style={{ width: 12, height: 12, borderRadius: '50%', background: f.estado === 'cerrado' ? 'transparent' : color[f.estado], border: `2px solid ${color[f.estado]}`, boxSizing: 'border-box' }} />
              <span style={{ minWidth: 0, fontFamily: FONT_BODY, fontSize: 16, color: INK }}>
                <strong style={{ fontWeight: 600, color: NAVY }}>{f.etiqueta}</strong> · {f.titulo}
              </span>
              <span style={{ textAlign: 'right', fontFamily: FONT_BODY, fontSize: 16, color: f.estado === 'cerrado' ? MUTED : NAVY, fontWeight: f.estado === 'siguiente' ? 700 : 400, whiteSpace: 'nowrap' }}>
                {f.fechaTexto}<span style={{ display: 'block', fontSize: 16, fontWeight: 400, color: color[f.estado] }}>{rotulo[f.estado]}</span>
              </span>
            </li>
          ))}
        </ol>
      )}
    </Tarjeta>
  );
}

/** Acceso al otro panel: un formador que además dirige una organización (Rodrigo). */
export function TarjetaOtroPanel({ nombre }) {
  const navegar = useNavigate();
  const lp = useLocalPath();
  const ir = () => navegar(lp('/app/organizacion'));
  return (
    <Tarjeta tono="acento" etiqueta="Organización" sub="También diriges" onClick={ir} aria={`Ir al panel de ${nombre}`}>
      <div style={{ marginTop: 'auto', display: 'grid', gap: 12 }}>
        <div style={{ fontFamily: FONT_SLAB, fontWeight: 700, fontSize: 22, lineHeight: 1.2, color: NAVY }}>{nombre}</div>
        <span style={{ fontFamily: FONT_BODY, fontSize: 16, fontWeight: 600, color: NAVY, display: 'inline-flex', alignItems: 'center', gap: 8 }}>Ver su panel {flecha}</span>
      </div>
    </Tarjeta>
  );
}

export { Aviso, BarraRayada, Avatar, FilaFlecha };
