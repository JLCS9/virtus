// Panel de ORGANIZACIÓN (/es/app/organizacion) — EN CONSTRUCCIÓN, solo local, con datos de ejemplo.
//
// Para los clientes B2B (colegios, universidades, empresas). Es otro mundo que el de colaboradores (ver
// lib/organizaciones.js): aquí hay jerarquía (organización → centros → grupos → alumnos) y cada capa tiene su
// responsable. Cada uno ve lo suyo:
//   · Director (de la organización o de un centro): todo lo que cuelga de él. Pestañas:
//       Resumen (cifras + una tarjeta con centros, grupos, líderes, progreso y en qué curso está la gente)
//       · Centros (si tiene) · Grupos (al abrir uno, sus personas con nombre y avance) · Informes (temperamento y
//       carácter, SOLO EN MEDIAS) · Estándares · Calendario · Licencias y materiales
//     y «Tu grupo» si además lleva uno (caso Rodrigo). Los resultados de los tests de una persona no los ve nadie.
//   · Líder de grupo: el avance de cada persona de su grupo, materiales para impartir y el calendario.
//   · Alumno: no tiene panel. Aquí solo se enseña, para revisarlo, cómo ve él la formación con el calendario.
// Reutiliza las piezas del panel de colaboradores (Bloques.jsx) para que los dos paneles se vean igual.
import { useMemo, useState } from 'react';
import { useOutletContext, useSearchParams } from 'react-router-dom';
import { demoDe } from '../../account/cuentasDemo';
import { abrirChatVL } from '../ChatVL';
import { guardarCalendarioNodo, useMiOrganizacion } from '../../account/useMiOrganizacion';
import {
  ETIQUETA_ROL_ORG, MIN_ANONIMATO, TEMPERAMENTOS, alumnosDe, buscar, capasCalendario, cifras, filasDeInforme, gruposDe, informeCaracter,
  informeTemperamento, lecturaCaracter, lecturaTemperamento, licenciasOrg, rolesEn, tablaCentros,
} from '../../lib/organizaciones.js';
import { distribucionPorCurso, estadoLicencias } from '../../lib/colaboradores.js';
import { desbloqueo, resolverCalendario, textoBloqueo } from '../../lib/calendarioDesbloqueo.js';
import { FONT_BODY, FONT_SLAB, GOLD_REF, INK, LINE, MUTED, NAVY, RADIO_CAMPO, TEMP_COLORS, botonContorno, botonSobreClaro, eyebrow, parrafo, titulo } from '../tokens';
import {
  Alumnos, Aviso, BarraRayada, C, Calendario, Cifra, Cifras, Descargas, FilaFlecha, Licencias, Pastilla, RAYADO, Tarjeta,
  TarjetaCalendario,
} from '../colaboradores/Bloques';
import { CSS, PanelVacio, Pestanas } from '../colaboradores/Colaboradores';
import { CURSOS, ESTANDARES_EJEMPLO, ORGANIZACIONES, PERFILES_ORG } from './datosEjemplo';

const texto = { ...parrafo };
const iniciales = (nombre) => nombre.split(/\s+/).filter((w) => w.length > 2 || w === w.toUpperCase()).slice(0, 2).map((w) => w[0]).join('').toUpperCase();
const plural = (n, uno, varios) => `${n} ${n === 1 ? uno : varios}`;
/** Los grupos de un nodo; el centro solo se anota si no es el propio nodo (en un colegio suelto sobra). */
const gruposBajo = (nodo) => gruposDe(nodo).map((g) => (g.centro?.id === nodo.id ? { ...g, centro: null } : g));

// ── Panorama: estructura + cómo van los grupos + en qué curso está cada uno, en una sola tarjeta ──

const CSS_ORG = `
  .vl-org-fila { display: grid; grid-template-columns: minmax(0, 1.5fr) minmax(70px, 1fr) 52px minmax(0, 0.9fr); gap: 14px; align-items: center; }
  @media (max-width: 600px) {
    .vl-org-fila { grid-template-columns: minmax(0, 1fr) 52px; row-gap: 6px; }
    .vl-org-fila > :nth-child(2) { grid-column: 1 / -1; order: 3; }
    .vl-org-fila > :nth-child(4) { grid-column: 1 / -1; order: 4; }
  }
`;

/** En qué etapa está la mayoría de un grupo («Mayoría en el curso 1»). */
// Quien está «en» un curso que el calendario aún no ha abierto lo ha hecho todo: va al día.
const cerradoPorCalendario = (calendario, clave) => /^c\d+$/.test(clave) && desbloqueo(calendario, { curso: `curso${clave.slice(1)}` }).bloqueado;

function mayoria(alumnos, calendario) {
  const d = distribucionPorCurso(alumnos, CURSOS).filter((x) => x.n > 0).sort((x, y) => y.n - x.n)[0];
  if (!d) return '';
  const etapa = d.clave === 'sin' ? 'sin empezar' : d.clave === 'fin' ? 'con todo hecho'
    : cerradoPorCalendario(calendario, d.clave) ? 'al día' : `en el curso ${d.clave.slice(1)}`;
  return d.n === alumnos.length ? `Todos ${etapa}` : `Mayoría ${etapa}`;
}

/**
 * Lo que antes eran tres tarjetas (estructura, cómo van los grupos y en qué curso está cada uno): arriba, en qué
 * curso está la gente; debajo, cada centro (si los hay) y cada grupo con su líder, su progreso medio y dónde está la
 * mayoría. Pulsar un grupo lo abre.
 */
function Panorama({ nodo, onIrGrupo, onIrCentro, calendario }) {
  const todos = alumnosDe(nodo);
  const etapas = distribucionPorCurso(todos, CURSOS).filter((e) => e.n > 0);
  const filaGrupo = (g, sangria) => {
    const c = cifras(g.alumnos, CURSOS);
    return (
      <li key={g.id} style={{ borderTop: `1px solid ${LINE}` }}>
        <button type="button" onClick={() => onIrGrupo(g.id)} className="vl-bento-filaflecha vl-org-fila"
                style={{ width: '100%', background: 'none', border: 'none', padding: `11px 0 11px ${sangria}px`, cursor: 'pointer', textAlign: 'left', fontFamily: FONT_BODY, fontSize: 16, color: INK }}>
          <span style={{ minWidth: 0, overflow: 'hidden', textOverflow: 'ellipsis', whiteSpace: 'nowrap' }}>
            <strong style={{ color: NAVY, fontWeight: 600 }}>{g.nombre}</strong>
            <span style={{ color: MUTED }}> · {g.lider ? g.lider.nombre : 'sin líder'}</span>
          </span>
          <BarraRayada pct={c.progresoMedio} />
          <span style={{ color: NAVY, fontWeight: 600, textAlign: 'right', fontVariantNumeric: 'tabular-nums' }}>{c.progresoMedio} %</span>
          <span style={{ color: MUTED, overflow: 'hidden', textOverflow: 'ellipsis', whiteSpace: 'nowrap' }}>{mayoria(g.alumnos, calendario)}</span>
        </button>
      </li>
    );
  };
  return (
    <Tarjeta ancho={4} etiqueta="Grupos" titulo="Cómo van los grupos"
             sub={`Cada grupo con su líder, su progreso medio y en qué curso está la mayoría. Pulsa uno para ver a su gente.`}>
      <div>
        <div style={{ ...eyebrow, marginBottom: 8 }}>En qué curso está cada uno</div>
        <div style={{ display: 'flex', gap: 6, flexWrap: 'wrap' }}>
          {etapas.map((e) => (
            <Pastilla key={e.clave} fuerte={e.clave === 'fin'}>
              {e.clave === 'sin' ? 'Sin empezar' : e.clave === 'fin' ? 'Completado' : cerradoPorCalendario(calendario, e.clave) ? 'Al día' : `Curso ${e.clave.slice(1)}`} · {e.n}
            </Pastilla>
          ))}
        </div>
      </div>
      <ul style={{ listStyle: 'none', margin: 0, padding: 0 }}>
        {(nodo.grupos ?? []).map((g) => filaGrupo(g, 0))}
        {(nodo.centros ?? []).map((ce) => {
          const cc = cifras(alumnosDe(ce), CURSOS);
          return (
            <li key={ce.id} style={{ borderTop: `1px solid ${LINE}`, marginTop: 6 }}>
              <button type="button" onClick={() => onIrCentro(ce.id)} className="vl-bento-filaflecha vl-org-fila"
                      style={{ width: '100%', background: 'none', border: 'none', padding: '14px 0 8px', cursor: 'pointer', textAlign: 'left', fontFamily: FONT_BODY, fontSize: 16, color: INK }}>
                <span style={{ minWidth: 0 }}>
                  <strong style={{ fontFamily: FONT_SLAB, fontSize: 19, color: NAVY }}>{ce.nombre}</strong>
                  <span style={{ color: MUTED }}> · {ce.director ? `dirección: ${ce.director.nombre}` : 'sin director'}</span>
                </span>
                <BarraRayada pct={cc.progresoMedio} color={GOLD_REF} />
                <span style={{ color: NAVY, fontWeight: 700, textAlign: 'right' }}>{cc.progresoMedio} %</span>
                <span style={{ color: MUTED }}>{plural(gruposDe(ce).length, 'grupo', 'grupos')} · {plural(cc.personas, 'persona', 'personas')}</span>
              </button>
              <ul style={{ listStyle: 'none', margin: 0, padding: 0 }}>{(ce.grupos ?? []).map((g) => filaGrupo(g, 22))}</ul>
            </li>
          );
        })}
      </ul>
    </Tarjeta>
  );
}

/** Tarjeta de un grupo o un centro, solo con medias (lo que ve el director). */
function TarjetaUnidad({ etiqueta, nombre, alumnos, onAbrir, pie }) {
  const c = cifras(alumnos, CURSOS);
  return (
    <Tarjeta ancho={2} onClick={onAbrir} aria={`Abrir ${nombre}`} etiqueta={etiqueta} titulo={nombre}
             extra={<span aria-hidden style={{ color: NAVY, display: 'grid', placeItems: 'center', height: 30 }}>→</span>}>
      <div style={{ display: 'flex', alignItems: 'flex-end', justifyContent: 'space-between', gap: 12, flexWrap: 'wrap', marginTop: 'auto' }}>
        <Cifra valor={c.progresoMedio} unidad="% de media" tam={40} />
        <div style={{ display: 'flex', gap: 6, flexWrap: 'wrap' }}>
          <Pastilla>{plural(c.personas, 'persona', 'personas')}</Pastilla>
          <Pastilla>{c.pctActivos} % activos</Pastilla>
          {pie}
        </div>
      </div>
      <BarraRayada pct={c.progresoMedio} />
    </Tarjeta>
  );
}

// ── Informes (solo medias) ──

function AvisoAnonimato() {
  return (
    <p style={{ ...texto, display: 'flex', gap: 8, alignItems: 'baseline', margin: '0 0 16px' }}>
      <span aria-hidden>🔒</span>
      <span>Los informes son <strong style={{ color: NAVY }}>siempre en medias</strong>: nunca se enseña el resultado de una persona. Un grupo con menos de {MIN_ANONIMATO} tests no sale por separado. Se actualizan solos cada vez que alguien hace un test.</span>
    </p>
  );
}

function SinDatos({ etiqueta, conTest }) {
  return (
    <Tarjeta ancho={2} tono="rayada" etiqueta={etiqueta} titulo="Aún no hay datos suficientes"
             sub={`Hacen falta al menos ${MIN_ANONIMATO} personas con el test hecho para enseñar medias sin que se pueda adivinar a nadie${conTest != null ? ` (ahora hay ${conTest})` : ''}.`} />
  );
}

function InformeTemperamento({ alumnos }) {
  const inf = informeTemperamento(alumnos);
  if (!inf.suficiente) return <SinDatos etiqueta="Informe de temperamento" conTest={inf.conTest} />;
  const lectura = lecturaTemperamento(inf, alumnos);
  return (
    <Tarjeta ancho={2} etiqueta="Informe de temperamento" titulo="Temperamentos del grupo"
             sub={`${inf.conTest} de ${inf.total} personas han hecho el test.`}>
      <div style={{ display: 'flex', height: 26, borderRadius: 999, overflow: 'hidden' }} role="img"
           aria-label={inf.dominante.map((d) => `${d.nombre} ${d.pct} %`).join(', ')}>
        {inf.dominante.filter((d) => d.n).map((d) => <span key={d.clave} style={{ width: `${d.pct}%`, background: TEMP_COLORS[d.clave] }} />)}
      </div>
      <ul style={{ listStyle: 'none', margin: 0, padding: 0, display: 'grid', gridTemplateColumns: 'repeat(2, minmax(0, 1fr))', gap: '8px 16px' }}>
        {TEMPERAMENTOS.map((t) => {
          const d = inf.dominante.find((x) => x.clave === t.clave);
          return (
            <li key={t.clave} style={{ display: 'flex', alignItems: 'center', gap: 10, fontFamily: FONT_BODY, fontSize: 16, color: INK }}>
              <span aria-hidden style={{ width: 12, height: 12, borderRadius: '50%', background: TEMP_COLORS[t.clave], flexShrink: 0 }} />
              <span style={{ flex: 1 }}>{t.nombre}</span>
              <strong style={{ color: NAVY, fontVariantNumeric: 'tabular-nums' }}>{d.pct} %</strong>
            </li>
          );
        })}
      </ul>
      <div>
        <div style={{ ...eyebrow, marginBottom: 8 }}>Perfiles más repetidos</div>
        <div style={{ display: 'flex', gap: 6, flexWrap: 'wrap' }}>
          {inf.combinaciones.slice(0, 4).map((c) => <Pastilla key={c.clave}>{c.nombre} · {c.pct} %</Pastilla>)}
        </div>
      </div>
      <div style={{ display: 'grid', gap: 8 }}>{lectura.map((l) => <p key={l} style={{ ...texto, color: INK, margin: 0 }}>{l}</p>)}</div>
    </Tarjeta>
  );
}

function InformeCaracter({ grupos }) {
  const inf = informeCaracter(grupos);
  if (!inf.suficiente) return <SinDatos etiqueta="Informe de carácter" />;
  const lectura = lecturaCaracter(inf);
  const colorEtapa = { 'Muy presente': NAVY, 'En camino': GOLD_REF, 'Por construir': MUTED };
  return (
    <Tarjeta ancho={2} etiqueta="Informe de carácter" titulo="Las 6 virtudes, en media"
             sub={`Media de las medias de ${plural(inf.gruposConDatos, 'grupo', 'grupos')} (${inf.personasConTest} personas con el test).`}>
      <ul style={{ listStyle: 'none', margin: 0, padding: 0, display: 'grid', gap: 10 }}>
        {inf.virtudes.map((v) => (
          <li key={v.clave} className="vl-bento-etapa">
            <span style={{ fontFamily: FONT_BODY, fontSize: 16, color: NAVY, fontWeight: 600 }}>{v.nombre}</span>
            <BarraRayada pct={v.pct} color={colorEtapa[v.etapa]} />
            <span style={{ fontFamily: FONT_BODY, fontSize: 16, textAlign: 'right', whiteSpace: 'nowrap' }}>
              <strong style={{ color: NAVY }}>{v.pct} %</strong>
            </span>
          </li>
        ))}
      </ul>
      <div style={{ display: 'flex', gap: 14, flexWrap: 'wrap', fontFamily: FONT_BODY, fontSize: 16, color: MUTED }}>
        {Object.entries(colorEtapa).map(([t, col]) => (
          <span key={t} style={{ display: 'inline-flex', alignItems: 'center', gap: 6 }}><span aria-hidden style={{ width: 10, height: 10, borderRadius: '50%', background: col }} />{t}</span>
        ))}
      </div>
      {inf.gruposSinDatos > 0 && <p style={{ ...texto, margin: 0 }}>{plural(inf.gruposSinDatos, 'grupo no cuenta', 'grupos no cuentan')}: tienen menos de {MIN_ANONIMATO} tests.</p>}
      <div style={{ display: 'grid', gap: 8 }}>{lectura.map((l) => <p key={l} style={{ ...texto, color: INK, margin: 0 }}>{l}</p>)}</div>
    </Tarjeta>
  );
}

/** Informes: elige de qué parte (todo, un centro o un grupo) y enseña temperamento y carácter. */
function Informes({ nodo }) {
  const [ambito, setAmbito] = useState(nodo.id);
  const opciones = [
    { id: nodo.id, nombre: nodo.tipo === 'organizacion' ? 'Toda la organización' : 'Todo el centro' },
    ...(nodo.centros ?? []).map((c) => ({ id: c.id, nombre: c.nombre })),
    ...gruposBajo(nodo).map((g) => ({ id: g.id, nombre: g.centro ? `${g.nombre} · ${g.centro.nombre}` : g.nombre })),
  ];
  const sel = buscar(nodo, ambito) ?? nodo;
  // Con datos reales los tests llegan anónimos por grupo (filasDeInforme); con los de ejemplo, en cada alumno.
  const grupos = (sel.alumnos ? [sel] : gruposDe(sel)).map((g) => ({ ...g, alumnos: filasDeInforme(g) }));
  const alumnos = grupos.flatMap((g) => g.alumnos);
  return (
    <>
      <AvisoAnonimato />
      <label style={{ display: 'flex', alignItems: 'center', gap: 10, flexWrap: 'wrap', marginBottom: 16, fontFamily: FONT_BODY, fontSize: 16, color: INK }}>
        Ver el informe de
        <select value={ambito} onChange={(e) => setAmbito(e.target.value)}
                style={{ fontFamily: FONT_BODY, fontSize: 18, padding: '8px 12px', borderRadius: RADIO_CAMPO, border: `1px solid ${LINE}`, background: '#fff', color: INK, maxWidth: '100%' }}>
          {opciones.map((o) => <option key={o.id} value={o.id}>{o.nombre}</option>)}
        </select>
      </label>
      <div className="vl-bento" key={ambito}>
        <InformeTemperamento alumnos={alumnos} />
        <InformeCaracter grupos={grupos} />
      </div>
    </>
  );
}

// ── Estándares ──

/** Documentos de acreditación: los que manda VL, los que sube el centro (VL recibe un aviso) y el chat con VL. */
// `real`: cuenta real. Los documentos aún no se leen ni guardan en la base de datos (org_documentos): empieza vacío y
// no enseña los de ejemplo, que son solo para las cuentas de demo. La conversación con VL es el chat en vivo (ChatVL).
function Estandares({ real = false }) {
  const [docs, setDocs] = useState(real ? [] : ESTANDARES_EJEMPLO.documentos);
  const [aviso, setAviso] = useState(null);
  const [borrando, setBorrando] = useState(null); // id del documento que pide confirmación
  const borrar = (d) => { setDocs(docs.filter((x) => x.id !== d.id)); setBorrando(null); setAviso(`«${d.nombre}» borrado.`); };
  const fecha = (iso) => new Date(iso).toLocaleDateString('es-ES', { day: 'numeric', month: 'short' });
  const subir = (e) => {
    const f = e.target.files?.[0];
    if (!f) return;
    setDocs([{ id: `n${Date.now()}`, nombre: f.name, subido: new Date().toISOString().slice(0, 10), por: 'Dirección', estado: 'pendiente' }, ...docs]);
    setAviso(`«${f.name}» subido. Virtuous Leadership ha recibido un aviso para revisarlo.`);
    e.target.value = '';
  };
  const ESTADO = { pendiente: ['Pendiente de revisar', GOLD_REF], revisado: ['Revisado', NAVY] };
  return (
    <div className="vl-bento">
      <Tarjeta ancho={2} etiqueta="Estándares" titulo="Vuestros documentos" sub="Lo que subís para la acreditación. Virtuous Leadership lo revisa y os contesta aquí.">
        {aviso && <Aviso tipo="ok">{aviso}</Aviso>}
        <div>
          {docs.map((d) => (
            <FilaFlecha key={d.id} extra={borrando === d.id ? (
              <span style={{ display: 'inline-flex', gap: 6, alignItems: 'center', flexWrap: 'wrap', justifyContent: 'flex-end' }}>
                <span style={{ color: INK }}>¿Borrarlo?</span>
                <button type="button" onClick={() => borrar(d)} style={{ ...botonSobreClaro, padding: '6px 14px' }}>Sí, borrar</button>
                <button type="button" onClick={() => setBorrando(null)} style={{ ...botonContorno, padding: '6px 14px' }}>No</button>
              </span>
            ) : (
              <span style={{ display: 'inline-flex', gap: 12, alignItems: 'center' }}>
                <span style={{ color: ESTADO[d.estado][1], fontWeight: 600 }}>{ESTADO[d.estado][0]}</span>
                <button type="button" onClick={() => setBorrando(d.id)} aria-label={`Borrar ${d.nombre}`}
                        style={{ background: 'none', border: 'none', padding: 4, cursor: 'pointer', fontFamily: FONT_BODY, fontSize: 16, color: MUTED, textDecoration: 'underline' }}>Borrar</button>
              </span>
            )}>
              {d.nombre}<span style={{ display: 'block', fontWeight: 400, fontSize: 16, color: MUTED }}>{fecha(d.subido)} · {d.por}</span>
            </FilaFlecha>
          ))}
        </div>
        <label style={{ ...botonSobreClaro, alignSelf: 'flex-start', display: 'inline-flex', alignItems: 'center', gap: 8, cursor: 'pointer' }}>
          Subir un documento
          <input type="file" accept="application/pdf,.pdf" onChange={subir} style={{ position: 'absolute', width: 1, height: 1, opacity: 0, overflow: 'hidden' }} />
        </label>
        <p style={{ ...texto, margin: 0 }}>Sobre todo PDF.</p>
      </Tarjeta>

      <Tarjeta ancho={2} etiqueta="De Virtuous Leadership" titulo="Para descargar" sub="Guías y plantillas de los estándares.">
        <div>{ESTANDARES_EJEMPLO.deVL.map((d) => <FilaFlecha key={d.id} extra="PDF · disponible pronto">{d.nombre}</FilaFlecha>)}</div>
      </Tarjeta>

      {/* La conversación con VL va por el chat en vivo (ChatVL, el botón redondo de abajo a la derecha). */}
      <Tarjeta ancho={4} etiqueta="Conversación" titulo="Con Virtuous Leadership" sub="Escríbenos por el chat: os contesta el equipo de Virtuous Leadership.">
        <button type="button" onClick={abrirChatVL} style={{ ...botonSobreClaro, alignSelf: 'flex-start' }}>Abrir el chat</button>
      </Tarjeta>
    </div>
  );
}

// ── Lo que ve un alumno ──

/** Así ve un alumno su formación: los cursos que aún no tocan, cerrados con la fecha. (Lo pinta Formación; D2.) */
function VistaAlumno({ calendario, nombre }) {
  return (
    <div className="vl-bento">
      <Tarjeta ancho={4} tono="acento" etiqueta="Alumno" titulo="El alumno no tiene este panel"
               sub={`${nombre} solo ve la app: Hoy, Camino y Formación. Aquí puedes revisar cómo le aparece la formación con el calendario de su organización.`} />
      <Tarjeta ancho={4} etiqueta="Formación" titulo="Así ve sus cursos">
        <ul style={{ listStyle: 'none', margin: 0, padding: 0, display: 'grid', gridTemplateColumns: 'repeat(auto-fill, minmax(220px, 1fr))', gap: 12 }}>
          {CURSOS.map((c, i) => {
            const e = desbloqueo(calendario, { curso: c.id });
            return (
              <li key={c.id} style={{ borderRadius: 16, padding: 16, display: 'grid', gap: 6, background: e.bloqueado ? `${RAYADO}, #fff` : '#fff', border: `1px solid ${LINE}`, opacity: e.bloqueado ? 0.75 : 1 }}>
                <span style={eyebrow}>Curso {i + 1}</span>
                <strong style={{ fontFamily: FONT_SLAB, fontSize: 19, color: NAVY, lineHeight: 1.2 }}>{c.titulo}</strong>
                <span style={{ fontFamily: FONT_BODY, fontSize: 16, color: e.bloqueado ? MUTED : NAVY, fontWeight: 600 }}>
                  {e.bloqueado ? `🔒 ${textoBloqueo(e)}` : 'Abierto'}
                </span>
              </li>
            );
          })}
        </ul>
      </Tarjeta>
    </div>
  );
}

// ── Página ──

/** Cuenta de demostración: su persona de ejemplo, con el nombre de la cuenta (se entra con «Cambiar de cuenta»). */
function PanelDeEjemplo({ demo }) {
  const ejemploPerfil = PERFILES_ORG.find((p) => p.id === demo.organizacion);
  const perfil = { ...ejemploPerfil, nombre: `${demo.nombre} ${demo.apellidos}` };
  return <Panel arbolBase={ORGANIZACIONES[perfil.org]} perfil={perfil} />;
}

/**
 * El panel. `arbolBase`: el árbol (de ejemplo o leído de la base de datos, misma forma). `perfil`: { id, usuario,
 * nombre } de quien mira. `real`: cuenta real; entonces los cambios de calendario se guardan (y `onRecargar` vuelve
 * a leer) y Estándares no enseña lo de ejemplo.
 */
function Panel({ arbolBase, perfil, real = false, onRecargar }) {
  const [params, setParams] = useSearchParams();
  const perfilId = perfil.id;
  const [calendarios, setCalendarios] = useState({}); // fechas cambiadas por el director en esta visita
  const [errorCalendario, setErrorCalendario] = useState(null);
  // El calendario cambiado por el director sustituye al de su nodo (en memoria y, con cuenta real, también se guarda).
  const arbol = useMemo(() => {
    const aplicar = (n) => ({ ...n, ...(calendarios[n.id] ? { calendario: calendarios[n.id] } : {}), centros: n.centros?.map(aplicar) });
    return aplicar(arbolBase);
  }, [arbolBase, calendarios]);
  const roles = rolesEn(arbol, perfil.usuario);
  const nodo = roles.director;

  const ir = (vista, extra = {}) => setParams({ vista, ...extra });

  // Pestañas según el rol.
  let apartados = [];
  if (nodo) {
    apartados = [
      { id: 'resumen', titulo: 'Resumen' },
      ...(nodo.centros?.length ? [{ id: 'centros', titulo: `Centros · ${nodo.centros.length}` }] : []),
      { id: 'grupos', titulo: `Grupos · ${gruposDe(nodo).length}` },
      { id: 'informes', titulo: 'Informes' },
      { id: 'estandares', titulo: 'Estándares' },
      { id: 'calendario', titulo: 'Calendario' },
      { id: 'cuenta', titulo: 'Licencias y materiales' },
      ...(roles.lidera.length ? [{ id: 'tugrupo', titulo: 'Tu grupo' }] : []),
    ];
  } else if (roles.principal === 'lider') {
    apartados = [{ id: 'tugrupo', titulo: 'Tu grupo' }, { id: 'calendario', titulo: 'Calendario' }];
  }
  const vista = apartados.some((a) => a.id === params.get('vista')) ? params.get('vista') : apartados[0]?.id;

  const grupoPropio = roles.lidera[0] ?? roles.alumnoEn;
  const calendarioGrupo = grupoPropio ? resolverCalendario(capasCalendario(arbol, grupoPropio.id)) : [];
  const calendarioNodo = nodo ? resolverCalendario([nodo.calendario, ...(nodo.tipo === 'centro' && arbol.id !== nodo.id ? [arbol.calendario] : [])]) : [];
  const centrosConFechasPropias = (nodo?.centros ?? []).filter((c) => c.calendario?.length);
  const licNodo = nodo ? estadoLicencias(nodo.licencias ?? 0, licenciasOrg(nodo)) : null;

  let contenido = null;
  if (roles.principal === 'alumno') {
    contenido = <VistaAlumno calendario={calendarioGrupo} nombre={perfil.nombre} />;
  } else if (vista === 'tugrupo') {
    const g = grupoPropio;
    contenido = (
      <>
        <p style={{ ...texto, margin: '0 0 16px' }}>Ves el avance de cada persona de tu grupo. Los resultados de sus tests son suyos: no se comparten.</p>
        <div className="vl-bento">
          <Cifras etiqueta={`${g.nombre} · ${plural(g.alumnos.length, 'persona', 'personas')}`} alumnos={g.alumnos} cursos={CURSOS} calendario={calendarioGrupo}
                  extra={[<TarjetaCalendario key="cal" calendario={calendarioGrupo} cursos={CURSOS} onIr={() => ir('calendario')} />]} />
          <Descargas tipo="lider" titulo="Materiales de formación" sub="Para preparar e impartir las sesiones con tu grupo." />
          <Alumnos alumnos={g.alumnos} cursos={CURSOS} lider={g.lider?.nombre} titulo="Tu grupo" calendario={calendarioGrupo} />
        </div>
      </>
    );
  } else if (vista === 'calendario') {
    contenido = (
      <div className="vl-bento">
        {nodo ? (
          <>
            <Calendario calendario={calendarioNodo} cursos={CURSOS} ancho={centrosConFechasPropias.length ? 2 : 4} editable
                        titulo={nodo.centros?.length ? `${nodo.nombre}` : 'Cuándo se abre cada curso'}
                        nota={errorCalendario ?? (centrosConFechasPropias.length ? `${centrosConFechasPropias.map((c) => c.nombre).join(', ')} ${centrosConFechasPropias.length === 1 ? 'tiene' : 'tienen'} fechas propias, al lado.` : null)}
                        onCambiar={(cal) => {
                          const antes = calendarioNodo;
                          setCalendarios((x) => ({ ...x, [nodo.id]: cal }));
                          if (!real) return;
                          setErrorCalendario(null);
                          guardarCalendarioNodo(nodo.id, antes, cal)
                            .then(() => onRecargar?.())
                            .catch(() => {
                              setCalendarios((x) => ({ ...x, [nodo.id]: antes }));
                              setErrorCalendario('No se ha podido guardar el cambio. Vuelve a probar en un rato.');
                            });
                        }} />
            {centrosConFechasPropias.map((c) => (
              <Calendario key={c.id} titulo={`${c.nombre} · fechas propias`} calendario={resolverCalendario([c.calendario, nodo.calendario])} cursos={CURSOS} quien={`los grupos de ${c.nombre}`} />
            ))}
          </>
        ) : <Calendario calendario={calendarioGrupo} cursos={CURSOS} ancho={4} quien="tu grupo" />}
      </div>
    );
  } else if (vista === 'cuenta') {
    contenido = (
      <div className="vl-bento">
        <Licencias lic={licNodo} tipo="director" etiqueta={nodo.tipo === 'organizacion' ? 'Licencias de la organización' : 'Licencias del centro'} />
        <Descargas tipo="director" />
      </div>
    );
  } else if (vista === 'informes') {
    contenido = <Informes nodo={nodo} />;
  } else if (vista === 'estandares') {
    contenido = <Estandares real={real} />;
  } else if (vista === 'centros') {
    const abierto = nodo.centros.find((c) => c.id === params.get('centro'));
    contenido = abierto ? (
      <>
        <button type="button" onClick={() => ir('centros')} style={{ ...botonContorno, marginBottom: 18 }}>← Todos los centros</button>
        <div style={{ marginBottom: 18 }}>
          <div style={eyebrow}>{abierto.director ? `Dirección: ${abierto.director.nombre}` : 'Sin director'}</div>
          <h2 style={{ ...titulo(30), margin: '6px 0 0' }}>{abierto.nombre}</h2>
        </div>
        <div className="vl-bento">
          <Cifras etiqueta={`${plural(alumnosDe(abierto).length, 'persona', 'personas')} en ${plural(gruposDe(abierto).length, 'grupo', 'grupos')}`} alumnos={alumnosDe(abierto)} cursos={CURSOS} calendario={resolverCalendario([abierto.calendario, arbol.calendario])} />
          {gruposDe(abierto).map((g) => <TarjetaUnidad key={g.id} etiqueta={g.lider ? `Líder: ${g.lider.nombre}` : 'Sin líder'} nombre={g.nombre} alumnos={g.alumnos} onAbrir={() => ir('grupos', { grupo: g.id })} />)}
        </div>
      </>
    ) : (
      <div className="vl-bento">
        {tablaCentros(nodo, CURSOS).map((c) => (
          <TarjetaUnidad key={c.id} etiqueta={c.director ? `Dirección: ${c.director}` : 'Sin director'} nombre={c.nombre} alumnos={alumnosDe(buscar(nodo, c.id))}
                         onAbrir={() => ir('centros', { centro: c.id })} pie={<Pastilla>{plural(c.grupos, 'grupo', 'grupos')}</Pastilla>} />
        ))}
      </div>
    );
  } else if (vista === 'grupos') {
    const grupos = gruposBajo(nodo);
    const abierto = grupos.find((g) => g.id === params.get('grupo'));
    contenido = abierto ? (
      <>
        <button type="button" onClick={() => ir('grupos')} style={{ ...botonContorno, marginBottom: 18 }}>← Todos los grupos</button>
        <div style={{ marginBottom: 18 }}>
          <div style={eyebrow}>{[abierto.centro?.nombre, abierto.lider ? `Líder: ${abierto.lider.nombre}` : 'Sin líder'].filter(Boolean).join(' · ')}</div>
          <h2 style={{ ...titulo(30), margin: '6px 0 0' }}>{abierto.nombre}</h2>
        </div>
        <div className="vl-bento">
          <Cifras etiqueta={plural(abierto.alumnos.length, 'persona', 'personas')} alumnos={abierto.alumnos} cursos={CURSOS} calendario={resolverCalendario(capasCalendario(arbol, abierto.id))} />
          {/* El avance de cada persona sí se ve (nombre y progreso); los resultados de sus tests, nunca: solo en Informes, en medias. */}
          <Alumnos alumnos={abierto.alumnos} cursos={CURSOS} lider={abierto.lider?.nombre} titulo="Personas del grupo" calendario={resolverCalendario(capasCalendario(arbol, abierto.id))} />
        </div>
      </>
    ) : (
      <div className="vl-bento">
        {grupos.map((g) => (
          <TarjetaUnidad key={g.id} etiqueta={[g.centro?.nombre, g.lider ? `Líder: ${g.lider.nombre}` : 'Sin líder'].filter(Boolean).join(' · ')}
                         nombre={g.nombre} alumnos={g.alumnos} onAbrir={() => ir('grupos', { grupo: g.id })} />
        ))}
      </div>
    );
  } else if (nodo) {
    // Resumen del director.
    const todos = alumnosDe(nodo);
    contenido = (
      <div className="vl-bento">
        <Cifras etiqueta={`${plural(todos.length, 'persona', 'personas')} en ${plural(gruposDe(nodo).length, 'grupo', 'grupos')}${nodo.centros?.length ? ` y ${plural(nodo.centros.length, 'centro', 'centros')}` : ''}`}
                alumnos={todos} cursos={CURSOS} calendario={calendarioNodo} conCursos={false}
                extra={[<TarjetaCalendario key="cal" calendario={calendarioNodo} cursos={CURSOS} onIr={() => ir('calendario')} />]} />
        <Panorama nodo={nodo} calendario={calendarioNodo} onIrCentro={(id) => ir('centros', { centro: id })} onIrGrupo={(id) => ir('grupos', { grupo: id })} />
      </div>
    );
  }

  const cabecera = nodo ? nodo : arbol;
  return (
    <div>
      <style>{CSS}{CSS_ORG}</style>

      <header style={{ display: 'flex', alignItems: 'center', gap: 16, marginBottom: 28, paddingTop: 8, minWidth: 0, flexWrap: 'wrap' }}>
        {/* Logo de la organización: lo subirá Admin; mientras, sus iniciales. */}
        <span aria-hidden style={{ width: 64, height: 64, borderRadius: '50%', background: NAVY, color: '#fff', display: 'grid', placeItems: 'center', fontFamily: FONT_SLAB, fontWeight: 700, fontSize: 22, flexShrink: 0 }}>{iniciales(cabecera.nombre)}</span>
        <div style={{ minWidth: 0 }}>
          <div style={eyebrow}>
            {ETIQUETA_ROL_ORG[roles.principal] ?? 'Organización'}
            {nodo && nodo.id !== arbol.id ? ` · ${arbol.nombre}` : ''}
            {!nodo && grupoPropio ? ` · ${grupoPropio.nombre}` : ''}
          </div>
          <h1 style={{ ...titulo(38), margin: '6px 0 0' }}>{nodo ? nodo.nombre : arbol.nombre}</h1>
        </div>
        {licNodo && (
          <button type="button" onClick={() => ir('cuenta')} className="vl-colab-pildora" style={{ marginLeft: 'auto', ...(licNodo.estado === 'ok' ? {} : { background: C.velo, borderColor: C.bordeVelo, color: NAVY }) }}>
            {licNodo.disponibles} {licNodo.disponibles === 1 ? 'licencia libre' : 'licencias libres'}
          </button>
        )}
      </header>

      {apartados.length > 1 && <Pestanas apartados={apartados} vista={vista} onIr={(v) => ir(v)} />}

      <div key={`${perfilId}-${vista}-${params.get('grupo') ?? ''}-${params.get('centro') ?? ''}`} className="vl-colab-vista">{contenido}</div>
    </div>
  );
}

/**
 * Panel de organización.
 *   · Cuenta de demostración → sus DATOS DE EJEMPLO (datosEjemplo.js). Solo ellas los ven.
 *   · Cuenta real → su organización de la base de datos (mi_organizacion: lo que Admin ha dado de alta), recortada a
 *     lo que le toca ver: director, líder o alumno.
 *   · Cuenta real que no está en ninguna organización → aviso de que aún no hay nada.
 */
export default function Organizacion() {
  const { user } = useOutletContext() ?? {};
  const demo = demoDe(user);
  const { org, listo, recargar } = useMiOrganizacion(demo ? null : user?.id);
  if (demo?.organizacion) return <PanelDeEjemplo demo={demo} />;
  if (!listo) return null;
  if (org) {
    const nombre = [user?.user_metadata?.first_name, user?.user_metadata?.last_name].filter(Boolean).join(' ') || 'Tú';
    return <Panel arbolBase={org.arbol} perfil={{ id: `real-${org.usuario}`, usuario: org.usuario, nombre }} real onRecargar={recargar} />;
  }
  return <PanelVacio etiqueta="Organización" titulo="Tu organización"
                     texto="Aún no tienes grupos ni personas en tu organización. Cuando Virtuous Leadership dé de alta tu centro y sus grupos, aquí verás cómo avanzan." />;
}
