// Panel de colaboradores (/es/app/colaboradores) — EN CONSTRUCCIÓN, solo local.
// Será la 4.ª pestaña («Colaborador») para la red de colaboradores: amigo, embajador y formador. Los responsables
// de ORGANIZACIONES (directores de colegio o empresa, líderes de sus grupos) tienen otro panel aparte
// (app/organizaciones, /app/organizacion): son otro mundo y funcionan distinto. Estilo «bento»: una rejilla de tarjetas planas (Bloques.jsx) en vez de cajas apiladas, y apartados en
// pestañas:
//   Resumen        cifras sumadas (progreso medio, activos, licencias, cuota, en qué curso va cada uno) y, con un
//                  solo grupo, sus alumnos
//   Grupos         solo con más de un grupo: una tarjeta por grupo (el tuyo, dorado) y, al entrar, su detalle
//   Altas y ventas alta de alumnos, cuota y código
//   Tu cuenta      licencias, cómo funciona, materiales y ficha pública
// El Amigo no tiene pestañas: todo en una página. Cada rol ve solo lo suyo (lib/colaboradores.js: bloquesVisibles).
// El apartado y el grupo abierto van en la URL (?vista=grupos&grupo=…) para que «atrás» funcione.
//
// De momento usa DATOS DE EJEMPLO (datosEjemplo.js): las tablas aún no existen en la BD. Arriba hay un selector
// «Ver como» para revisar cada rol. Las altas y las peticiones de licencias no se guardan.
import { useMemo, useState } from 'react';
import { useOutletContext, useSearchParams } from 'react-router-dom';
import { demoDe } from '../../account/cuentasDemo';
import { darDeAltaAlumno, usePanelColaborador } from '../../account/usePanelColaborador';
import { ETIQUETA_TIPO, alumnosUnicos, bloquesVisibles, estadoLicencias, tipoDePanel } from '../../lib/colaboradores.js';
import { FONT_BODY, GOLD_REF_DK, INK, LINE, MUTED, NAVY, PAPER, SOMBRA_MD, eyebrow, titulo } from '../tokens';
import {
  Acercados, Alta, C, Calendario, Codigo, Cuota, Descargas, Grupos, Intro, Licencias, Perfil, Resumen, TarjetaCalendario, TarjetaCuota,
  TarjetaGrupos, TarjetaLicencias, TarjetaOtroPanel,
} from './Bloques';
import { CURSOS, EMAILS_CON_CUENTA, EMAILS_CON_FORMACION, PERFILES_EJEMPLO } from './datosEjemplo';

const CABECERA = {
  amigo: 'Tu panel de Amigo',
  embajador: 'Tu panel de embajador',
  formador: 'Tu panel de formador',
};

export const CSS = `
  .vl-bento { display: grid; gap: 16px; grid-template-columns: repeat(4, minmax(0, 1fr)); grid-auto-flow: row dense; }
  /* Altas y ventas: el alta a la derecha, ocupando dos filas; cuota y código apilados a la izquierda. */
  @media (min-width: 981px) { .vl-bento-altas > :has(.vl-colab-alta) { grid-column: 3 / span 2; grid-row: 1 / span 2; } }
  .vl-bento-a1 { grid-column: span 1; min-height: 230px; }
  .vl-bento-a2 { grid-column: span 2; min-height: 230px; }
  .vl-bento-a4 { grid-column: 1 / -1; }
  .vl-bento-h2 { grid-row: span 2; }
  @media (max-width: 980px) {
    .vl-bento { grid-template-columns: repeat(2, minmax(0, 1fr)); }
    .vl-bento-h2 { grid-row: auto; }
  }
  @media (max-width: 600px) {
    .vl-bento { grid-template-columns: minmax(0, 1fr); gap: 12px; }
    .vl-bento-a1, .vl-bento-a2 { grid-column: auto; min-height: 0; }
    .vl-bento-t { padding: 20px !important; }
    .vl-bento-enlace { flex-wrap: wrap; border-radius: 22px !important; padding: 10px !important; }
    .vl-bento-url { flex-basis: 100% !important; padding: 2px 8px 4px; }
  }
  .vl-bento > * { animation: vlColabEntra 380ms cubic-bezier(.2,.7,.2,1) both; }
  .vl-bento > *:nth-child(2) { animation-delay: 40ms; } .vl-bento > *:nth-child(3) { animation-delay: 80ms; }
  .vl-bento > *:nth-child(4) { animation-delay: 120ms; } .vl-bento > *:nth-child(5) { animation-delay: 160ms; }
  .vl-bento > *:nth-child(n+6) { animation-delay: 200ms; }
  .vl-bento-pulsable { cursor: pointer; transition: transform 200ms ease, box-shadow 200ms ease; }
  .vl-bento-pulsable:hover { transform: translateY(-2px); box-shadow: ${SOMBRA_MD} !important; }
  .vl-bento-vermas svg, .vl-bento-pulsable header svg, .vl-bento-filaflecha svg { transition: transform 200ms ease; }
  .vl-bento-vermas:hover svg, .vl-bento-pulsable:hover header svg, .vl-bento-filaflecha:hover svg { transform: translateX(3px); }
  .vl-bento-filaflecha:hover > span:last-child { color: ${NAVY}; }
  .vl-bento-etapa { display: grid; grid-template-columns: minmax(0, 1.4fr) minmax(60px, 1fr) 92px; gap: 14px; align-items: center; }
  @media (max-width: 600px) { .vl-bento-etapa { grid-template-columns: minmax(0, 1fr) 92px; } .vl-bento-etapa > :nth-child(2) { grid-column: 1 / -1; order: 3; } }
  .vl-bento-personas { display: grid; grid-template-columns: repeat(auto-fill, minmax(260px, 1fr)); gap: 12px; }
  .vl-bento-slider { display: grid; grid-auto-flow: column; grid-auto-columns: minmax(260px, calc((100% - 36px) / 4)); gap: 12px;
    overflow-x: auto; scroll-snap-type: x mandatory; scroll-behavior: smooth; scrollbar-width: none; overscroll-behavior-x: contain; }
  .vl-bento-slider::-webkit-scrollbar { display: none; }
  .vl-bento-slider > li { scroll-snap-align: start; }
  @media (max-width: 600px) { .vl-bento-slider { grid-auto-columns: 82%; } }
  .vl-colab-alta { grid-template-columns: repeat(2, minmax(0, 1fr)); }
  @media (max-width: 600px) { .vl-colab-alta { grid-template-columns: minmax(0, 1fr); } }
  .vl-colab-flotante { position: fixed; right: max(16px, env(safe-area-inset-right, 0px)); bottom: calc(112px + env(safe-area-inset-bottom, 0px)); z-index: 40; }
  .vl-colab-pildora { border: 1px solid rgba(27,42,74,0.08); cursor: pointer; font: 500 16px ${FONT_BODY}; padding: 10px 20px; border-radius: 999px; white-space: nowrap; transition: background-color 200ms ease, color 200ms ease, border-color 200ms ease; background: #fff; color: ${MUTED}; }
  .vl-colab-pildora:hover { color: ${NAVY}; }
  .vl-colab-filtro { padding: 7px 14px; }
  .vl-colab-filtro[aria-pressed="true"] { background: ${C.velo}; border-color: ${C.bordeVelo}; color: ${NAVY}; font-weight: 700; }
  .vl-colab-filtro:disabled { opacity: 0.4; cursor: not-allowed; background: ${C.hueco}; }
  .vl-colab-filtro:disabled:hover { color: ${MUTED}; }
  .vl-colab-pildora[aria-selected="true"] { background: ${C.velo}; border-color: ${C.bordeVelo}; color: ${NAVY}; font-weight: 700; }
  .vl-colab-vista { animation: vlColabFundido 200ms ease; }
  .vl-colab-velo { animation: vlColabFundido 160ms ease; }
  .vl-ficha { display: grid; grid-template-columns: minmax(0, 0.9fr) minmax(0, 1.6fr); min-height: 420px; }
  .vl-ficha-cuerpo { padding: 48px 44px; }
  .vl-ficha-consello { padding-right: 168px; }
  @media (max-width: 720px) {
    .vl-ficha { grid-template-columns: 1fr; min-height: 0; }
    .vl-ficha-foto { aspect-ratio: 4 / 3; }
    .vl-ficha-cuerpo, .vl-ficha-consello { padding: 24px 20px 28px; }
    .vl-ficha-sello { top: 12px !important; right: 12px !important; width: 76px !important; height: 76px !important; }
  }
  .vl-colab-ventana { animation: vlColabEntra 220ms ease; }
  @keyframes vlColabFundido { from { opacity: 0; } to { opacity: 1; } }
  @keyframes vlColabEntra { from { opacity: 0; transform: translateY(10px); } to { opacity: 1; transform: none; } }
  @media (prefers-reduced-motion: reduce) {
    .vl-bento > *, .vl-colab-vista, .vl-colab-velo, .vl-colab-ventana { animation: none; }
    .vl-bento-pulsable:hover, .vl-bento-vermas:hover svg, .vl-bento-pulsable:hover header svg, .vl-bento-filaflecha:hover svg { transform: none; }
  }
`;

/** Pestañas: píldoras sueltas; la activa, con el velo dorado del portal (como la barra de navegación). */
export function Pestanas({ apartados, vista, onIr }) {
  return (
    <nav role="tablist" aria-label="Apartados del panel" style={{ display: 'flex', gap: 8, overflowX: 'auto', scrollbarWidth: 'none', marginBottom: 26, paddingBottom: 2 }}>
      {apartados.map((a) => (
        <button key={a.id} type="button" role="tab" aria-selected={vista === a.id} className="vl-colab-pildora" onClick={() => onIr(a.id)}>
          {a.titulo}
        </button>
      ))}
    </nav>
  );
}

/** Selector «En construcción · ver como»: flotante y plegable, para mirar el panel como lo verá cada rol. */
export function VerComo({ perfiles, perfilId, onCambiar, etiqueta }) {
  const [abierto, setAbierto] = useState(false);
  const actual = perfiles.find((p) => p.id === perfilId);
  const caja = { background: PAPER, border: `1px dashed ${GOLD_REF_DK}`, boxShadow: SOMBRA_MD, fontFamily: FONT_BODY, fontSize: 16, color: INK };
  if (!abierto) {
    return (
      <button type="button" className="vl-colab-flotante" onClick={() => setAbierto(true)} aria-expanded="false"
              style={{ ...caja, borderRadius: 999, padding: '10px 18px', cursor: 'pointer', display: 'flex', alignItems: 'center', gap: 8, maxWidth: 'calc(100vw - 32px)' }}>
        <span style={{ ...eyebrow, color: GOLD_REF_DK }}>En construcción</span>
        <span style={{ overflow: 'hidden', textOverflow: 'ellipsis', whiteSpace: 'nowrap' }}>{actual.nombre}</span>
      </button>
    );
  }
  return (
    <div className="vl-colab-flotante" role="dialog" aria-label="Ver el panel como" style={{ ...caja, borderRadius: 16, padding: 14, width: 'min(380px, calc(100vw - 32px))', boxSizing: 'border-box', display: 'grid', gap: 10 }}>
      <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', gap: 8 }}>
        <span style={{ ...eyebrow, color: GOLD_REF_DK }}>En construcción · ver como</span>
        <button type="button" onClick={() => setAbierto(false)} style={{ border: 'none', background: 'none', cursor: 'pointer', fontFamily: FONT_BODY, fontSize: 16, fontWeight: 600, color: NAVY, padding: 4 }}>Ocultar</button>
      </div>
      <select value={perfilId} onChange={(e) => onCambiar(e.target.value)} aria-label="Rol de ejemplo"
              style={{ fontFamily: FONT_BODY, fontSize: 16, padding: '8px 10px', borderRadius: 10, border: `1px solid ${LINE}`, background: '#fff', width: '100%' }}>
        {perfiles.map((p) => <option key={p.id} value={p.id}>{etiqueta(p)}</option>)}
      </select>
    </div>
  );
}

/** Qué apartados tiene cada rol (según los bloques que ve). */
function apartadosDe(bloques, tipo, nGrupos) {
  const tiene = (...b) => b.some((x) => bloques.includes(x));
  const lista = [{ id: 'resumen', titulo: 'Resumen' }];
  // Con un solo grupo, sus alumnos salen en el Resumen: no hace falta la pestaña.
  if (tiene('alumnos', 'grupos') && nGrupos > 1) lista.push({ id: 'grupos', titulo: `Grupos · ${nGrupos}` });
  if (tiene('alta', 'cuota', 'codigo')) lista.push({ id: 'altas', titulo: tiene('alta') ? 'Altas y ventas' : 'Tu código' });
  lista.push({ id: 'cuenta', titulo: 'Tu cuenta' });
  return tipo === 'amigo' ? lista.filter((a) => a.id !== 'grupos') : lista;
}

/** Cuenta de demostración: su perfil de ejemplo, con el nombre de la cuenta (se entra con «Cambiar de cuenta»). */
function PanelDeEjemplo({ demo }) {
  const ejemplo = PERFILES_EJEMPLO.find((p) => p.id === demo.colaborador);
  const base = useMemo(() => ({ ...ejemplo, nombre: demo.nombre, apellidos: demo.apellidos }), [ejemplo, demo]);
  return <Panel base={base} />;
}

/**
 * El panel. `base`: el perfil (de ejemplo o leído de la base de datos, misma forma). `real`: cuenta real; entonces las
 * altas no se simulan (aún las hace Virtuous Leadership desde su panel).
 */
function Panel({ base, real = false, onRecargar }) {
  const [params, setParams] = useSearchParams();
  const perfilId = base.id;
  const [altas, setAltas] = useState({}); // altas hechas en esta visita, por perfil (solo en memoria, solo demo)

  const perfil = useMemo(() => {
    const nuevos = altas[base.id] ?? [];
    if (!nuevos.length) return base;
    const grupos = base.grupos?.length ? base.grupos : [{ id: `${base.id}-propio`, nombre: `Grupo de ${base.nombre}`, lider: `${base.nombre} ${base.apellidos}`, propio: true, alumnos: [] }];
    const propio = grupos.findIndex((g) => g.propio);
    return { ...base, grupos: grupos.map((g, i) => (i === propio ? { ...g, alumnos: [...g.alumnos, ...nuevos] } : g)) };
  }, [base, altas]);

  const tipo = tipoDePanel(perfil.roles);
  const grupos = perfil.grupos ?? [];
  const todos = alumnosUnicos(grupos);
  const lic = estadoLicencias(perfil.licencias ?? 0, todos.length);
  const bloques = bloquesVisibles(tipo, { ocultos: perfil.ocultos, multigrupo: tipo === 'embajador' && grupos.length > 1 });
  const tiene = (b) => bloques.includes(b);
  const apartados = apartadosDe(bloques, tipo, grupos.length);

  const vista = apartados.some((a) => a.id === params.get('vista')) ? params.get('vista') : 'resumen';
  const grupoAbierto = vista === 'grupos' ? params.get('grupo') : null;
  const ir = (v, extra = {}) => setParams({ vista: v, ...extra });
  const hayVista = (v) => apartados.some((a) => a.id === v);

  // Cuenta real: el alta va al servidor y, si sale bien, se vuelve a leer el panel (sale la persona y gasta licencia).
  const darDeAltaReal = async (datos) => {
    const r = await darDeAltaAlumno(datos);
    await onRecargar?.();
    return r;
  };

  const darDeAlta = (datos) => {
    const n = (altas[base.id]?.length ?? 0) + 1;
    const alumno = { id: `${base.id}-alta-${n}`, ...datos, pasos: CURSOS.map(() => 0), ultimaActividad: null, historial: [] };
    setAltas((x) => ({ ...x, [base.id]: [...(x[base.id] ?? []), alumno] }));
  };

  // Licencias: el amigo no tiene.
  const tieneLicencias = tipo !== 'amigo' && tiene('licencias');

  let contenido;
  if (tipo === 'amigo') {
    // El Amigo tiene poco: todo en una página, sin pestañas.
    contenido = (
      <div className="vl-bento">
        <Acercados perfil={perfil} cursos={CURSOS} junto={perfil.cupon && <Codigo perfil={perfil} tipo={tipo} />} />
        <Descargas tipo={tipo} ancho={4} />
      </div>
    );
  } else if (vista === 'resumen') {
    const extra = [
      tieneLicencias && <TarjetaLicencias key="lic" lic={lic} etiqueta="Licencias" onIr={() => ir('cuenta')} />,
      tiene('cuota') && <TarjetaCuota key="cuota" perfil={perfil} tipo={tipo} onIr={hayVista('altas') ? () => ir('altas') : undefined} />,
      grupos.length > 1 && <TarjetaGrupos key="grupos" n={grupos.length} onIr={() => ir('grupos')} />,
      <TarjetaCalendario key="cal" calendario={perfil.calendario} cursos={CURSOS} onIr={() => ir('cuenta')} />,
      perfil.dirige && <TarjetaOtroPanel key="org" nombre={perfil.dirige.nombre} />,
    ];
    contenido = (
      <Resumen alumnos={todos} cursos={CURSOS} extra={extra} calendario={perfil.calendario} conAlumnos={grupos.length <= 1} lider={grupos[0]?.lider}
               etiqueta={grupos.length > 1 ? `${todos.length} alumnos en ${grupos.length} grupos` : `Tu grupo · ${todos.length} ${todos.length === 1 ? 'alumno' : 'alumnos'}`} />
    );
  } else if (vista === 'grupos') {
    contenido = <Grupos grupos={grupos} cursos={CURSOS} calendario={perfil.calendario} abierto={grupoAbierto} onAbrir={(id) => ir('grupos', id ? { grupo: id } : {})} />;
  } else if (vista === 'altas') {
    contenido = (
      <div className="vl-bento vl-bento-altas">
        {tiene('alta') && (real
          ? <Alta lic={lic} emailsConFormacion={[]} emailsEnTusGrupos={todos.map((a) => a.email)} onAlta={darDeAltaReal} />
          : <Alta lic={lic} emailsConFormacion={EMAILS_CON_FORMACION} emailsConCuenta={EMAILS_CON_CUENTA} emailsEnTusGrupos={todos.map((a) => a.email)} onAlta={darDeAlta} />)}
        {tiene('cuota') && <Cuota perfil={perfil} tipo={tipo} ancho={2} />}
        {tiene('codigo') && perfil.cupon && <Codigo perfil={perfil} tipo={tipo} />}
      </div>
    );
  } else {
    contenido = (
      <div className="vl-bento">
        {tieneLicencias && <Licencias lic={lic} tipo={tipo} />}
        {tiene('intro') && <Intro />}
        <Calendario calendario={perfil.calendario} cursos={CURSOS} />
        <Descargas tipo={tipo} />
        {tiene('perfil') && <Perfil perfil={perfil} />}
      </div>
    );
  }

  return (
    <div>
      <style>{CSS}</style>


      {/* El saludo ya está en la cabecera del portal («Hola, Sara»): aquí solo qué panel es. */}
      <header style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'flex-end', gap: 16, flexWrap: 'wrap', marginBottom: 28, paddingTop: 8 }}>
        <div style={{ minWidth: 0 }}>
          <div style={eyebrow}>Colaboración · Liderazgo Virtuoso®</div>
          <h1 style={{ ...titulo(38), margin: '6px 0 0' }}>{CABECERA[tipo]}</h1>
        </div>
        {tieneLicencias && (
          <button type="button" onClick={() => ir('cuenta')} className="vl-colab-pildora"
                  style={lic.estado === 'ok' ? undefined : { background: C.velo, borderColor: C.bordeVelo, color: NAVY }}>
            {lic.disponibles} {lic.disponibles === 1 ? 'licencia libre' : 'licencias libres'}
          </button>
        )}
      </header>

      {tipo !== 'amigo' && <Pestanas apartados={apartados} vista={vista} onIr={ir} />}

      <div key={`${perfilId}-${vista}-${grupoAbierto ?? ''}`} className="vl-colab-vista">{contenido}</div>
    </div>
  );
}

/**
 * Panel de colaborador.
 *   · Cuenta de demostración → sus DATOS DE EJEMPLO (datosEjemplo.js). Solo ellas los ven.
 *   · Cuenta real → sus datos de la base de datos (mi_panel_colaborador: lo que Admin le ha dado en su panel).
 *   · Cuenta real sin ficha de colaborador → aviso de que aún no tiene nada.
 */
export default function Colaboradores() {
  const { user } = useOutletContext() ?? {};
  const demo = demoDe(user);
  const { perfil, listo, recargar } = usePanelColaborador(demo ? null : user?.id);
  if (demo?.colaborador) return <PanelDeEjemplo demo={demo} />;
  if (!listo) return null;
  if (perfil) return <Panel base={perfil} real onRecargar={recargar} />;
  return <PanelVacio etiqueta="Colaboración · Liderazgo Virtuoso®" titulo="Tu panel de colaborador"
                     texto="Aún no tienes grupos, alumnos ni código de colaborador. Cuando Virtuous Leadership te dé de alta como colaborador, aquí verás tu panel." />;
}

/** Aviso de panel vacío (cuenta real sin datos todavía). Lo usa también el panel de organización. */
export function PanelVacio({ etiqueta, titulo: tituloP, texto }) {
  return (
    <div>
      <div style={eyebrow}>{etiqueta}</div>
      <h1 style={{ ...titulo(38), margin: '6px 0 22px' }}>{tituloP}</h1>
      <section style={{ background: '#fff', borderRadius: 20, padding: 24, boxShadow: '0 1px 2px rgba(20,32,60,0.03), 0 6px 24px rgba(20,32,60,0.05)', maxWidth: 640 }}>
        <p style={{ fontFamily: FONT_BODY, fontSize: 17, lineHeight: 1.6, color: INK, margin: 0 }}>{texto}</p>
      </section>
    </div>
  );
}
