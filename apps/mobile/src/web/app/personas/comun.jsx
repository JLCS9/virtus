// Piezas comunes de las fichas de personas: avatar, etiqueta de estado, contenido de la ficha según
// el temperamento y el mapa de mis personas.
import { useEffect, useMemo, useRef, useState } from 'react';
import { useT } from '../../i18n';
import { FICHA, SECTORES_MAPA, TEMPS, claveCombinacion, etiquetasMapa } from '../../lib/personas.js';
import { FONT_BODY, FONT_SLAB, GOLD_REF, INK, LINE, MUTED, NAVY, PAPER, TEMP_COLORS, eyebrow, parrafo } from '../tokens';

export function useNombresTemp() {
  const { t } = useT();
  return Object.fromEntries(TEMPS.map((k) => [k, t(`temperaments.${k}`)?.name ?? k]));
}

export function Avatar({ persona, tam = 44 }) {
  const color = TEMP_COLORS[persona.primario] ?? 'rgba(27,42,74,0.25)';
  const contenido = persona.avatar || persona.nombre.trim().charAt(0).toUpperCase();
  return (
    <span aria-hidden style={{
      width: tam, height: tam, flex: `0 0 ${tam}px`, borderRadius: '50%', display: 'grid', placeItems: 'center',
      background: PAPER, border: `3px solid ${color}`, fontFamily: FONT_BODY, fontWeight: 700, color: NAVY,
      fontSize: persona.avatar ? tam * 0.5 : tam * 0.4,
    }}>{contenido}</span>
  );
}

/** Insignia de ficha verificada: la persona hizo el test con el enlace que se le compartió. */
export function Verificado({ tam = 15 }) {
  const { t } = useT();
  return (
    <svg width={tam} height={tam} viewBox="0 0 24 24" role="img" aria-label={t('portal.miperfil.mapa.hizo_test')} style={{ flex: `0 0 ${tam}px`, verticalAlign: '-2px' }}>
      <path fill={NAVY} d="M12 1.5l2.6 1.9 3.2-.2 1 3 2.7 1.8-1 3 1 3-2.7 1.8-1 3-3.2-.2L12 22.5l-2.6-1.9-3.2.2-1-3-2.7-1.8 1-3-1-3 2.7-1.8 1-3 3.2.2z" />
      <path fill="none" stroke="#fff" strokeWidth="2.2" strokeLinecap="round" strokeLinejoin="round" d="M7.8 12.2l2.8 2.8 5.6-5.8" />
    </svg>
  );
}

export const estaVerificada = (persona) => persona?.estado === 'confirmado';

export function EtiquetaEstado({ persona }) {
  const nombres = useNombresTemp();
  const { t } = useT(); const u = (k, v) => t('portal.entorno.ficha_ui.' + k, v);
  if (!persona.primario) return <span style={{ fontFamily: FONT_BODY, fontSize: 12.5, color: MUTED }}>{u('sin_estimar')}</span>;
  return (
    <span style={{ fontFamily: FONT_BODY, fontSize: 12.5, color: MUTED }}>
      <strong style={{ color: TEMP_COLORS[persona.primario] }}>{nombres[persona.primario]}</strong>
      {persona.secundario && nombres[persona.secundario] && (
        <> {u('y')} <strong style={{ color: TEMP_COLORS[persona.secundario] }}>{nombres[persona.secundario].toLowerCase()}</strong></>
      )}
      {' · '}
      {estaVerificada(persona)
        ? <span style={{ color: INK, fontWeight: 600 }}><Verificado /> {u('verificado_por', { nombre: persona.nombre })}</span>
        : u('pendiente')}
    </span>
  );
}

const fila = (titulo, contenido) => (
  <div style={{ borderTop: `1px solid ${LINE}`, padding: '12px 0' }}>
    <div style={{ ...eyebrow, color: MUTED, marginBottom: 6 }}>{titulo}</div>
    {contenido}
  </div>
);

/** Lema, lo que le sale fácil, lo que le cuesta, cómo tratarle, su virtud-desafío y «Tú y X». */
export function FichaContenido({ persona, miPrimario }) {
  const nombres = useNombresTemp();
  const { t } = useT(); const u = (k, v) => t('portal.entorno.ficha_ui.' + k, v);
  if (!FICHA[persona.primario]) return null;
  const f = t('portal.entorno.ficha.' + persona.primario);
  const tratar = t('portal.entorno.tratar.' + persona.primario);
  const base = miPrimario?.split('-')[0];
  const claveCombo = claveCombinacion(base, persona.primario);
  const combo = claveCombo ? t('portal.entorno.combo.' + claveCombo) : null;
  return (
    <div>
      {fila(u('lema'), <p style={{ fontFamily: FONT_SLAB, fontSize: 22, color: NAVY, margin: 0 }}>{f.lema.charAt(0).toUpperCase() + f.lema.slice(1)}</p>)}
      {fila(u('facil'), <p style={{ ...parrafo, color: INK }}>{f.facil}</p>)}
      {fila(u('cuesta'), <p style={{ ...parrafo, color: INK }}>{f.cuesta}</p>)}
      {fila(u('tratar'), <ul style={{ ...parrafo, color: INK, paddingLeft: 18, margin: 0 }}>{tratar.map((x) => <li key={x}>{x}</li>)}</ul>)}
      {fila(u('virtud'), <p style={{ fontFamily: FONT_SLAB, fontSize: 20, fontWeight: 700, color: NAVY, margin: 0 }}>{f.virtud}</p>)}
      {combo && fila(u('tu_y', { nombre: persona.nombre }), (
        <>
          <div style={{ fontFamily: FONT_BODY, fontSize: 12.5, color: MUTED, marginBottom: 4 }}>
            {nombres[base]} {u('y')} {nombres[persona.primario].toLowerCase()}
          </div>
          <p style={{ ...parrafo, color: INK, borderLeft: `3px solid ${GOLD_REF}`, paddingLeft: 12 }}>{combo}</p>
        </>
      ))}
    </div>
  );
}


// ─── El mapa ───
// Cuatro sectores FIJOS y siempre visibles (familia arriba a la izquierda, amigos arriba a la derecha,
// trabajo abajo a la derecha y comunidad abajo a la izquierda), con su nombre y cuántos son en la esquina. No
// hay cuadrantes dibujados: un halo suave alrededor de «Tú» y las personas. Un sector vacío (o con una sola
// persona) no se queda en blanco: enseña sitios libres («+») que invitan a añadir a alguien. El color de una
// persona significa SOLO su temperamento; sin temperamento, borde discontinuo; quien ha confirmado el suyo
// haciendo el test lleva la insignia (azul marino, de la paleta). Las únicas líneas son los límites de los sectores.
// Coordenadas con el centro en (0, 0).
const VB = { x: -262, y: -262, w: 524, h: 524 }; // cuadrado: los nombres de los sectores van en sus esquinas
const R_SECTOR = 250;
const R_CENTRO = 34;
// Personas que caben en un sector sin pisarse; el resto va en un «+N». En pantallas estrechas los círculos
// se dibujan más grandes (para que se puedan tocar y leer) y caben menos.
const MAX_SECTOR = 8;
const MAX_SECTOR_ESTRECHO = 6;
const SECTOR = {
  familia: { ini: Math.PI, esquina: [-1, -1] },
  amigos: { ini: 1.5 * Math.PI, esquina: [1, -1] },
  trabajo: { ini: 0, esquina: [1, 1] },
  comunidad: { ini: 0.5 * Math.PI, esquina: [-1, 1] },
};
const BORDE_SIN = '#7C828D'; // borde (discontinuo) de quien aún no tiene temperamento

// Las distancias al centro de las personas de un sector: en zigzag, para que quepan sin pisarse.
function anillos(n, estrecho) {
  if (n <= 2) return [165];
  if (n <= (estrecho ? 3 : 5)) return [178, 112];
  return [214, 160, 104];
}

/** El ancho real del mapa en pantalla, para que los textos del dibujo no bajen de 12-13 px al encogerse. */
export function useAncho() {
  const ref = useRef(null);
  const [ancho, setAncho] = useState(null);
  useEffect(() => {
    const el = ref.current;
    if (!el || typeof ResizeObserver === 'undefined') return undefined;
    const ro = new ResizeObserver(([e]) => setAncho(e.contentRect.width));
    ro.observe(el);
    return () => ro.disconnect();
  }, []);
  return [ref, ancho];
}

/**
 * La leyenda del mapa: siempre los cuatro temperamentos, «sin temperamento» y, si hay alguien, «confirmado».
 * Con `onActivo`, pasar el ratón por un temperamento lo resalta en el mapa; sin él, es solo informativa.
 */
export function LeyendaMapa({ personas, activo = null, onActivo, style }) {
  const { t } = useT();
  const NOMBRE_TEMP = useNombresTemp();
  const item = (k) => ({
    ...(onActivo ? { onMouseEnter: () => onActivo(k), onMouseLeave: () => onActivo(null) } : {}),
    style: { display: 'inline-flex', alignItems: 'center', gap: 7, whiteSpace: 'nowrap', fontWeight: activo === k ? 700 : 400 },
  });
  return (
    <ul aria-label={t('portal.miperfil.mapa.leyenda')} style={{ listStyle: 'none', margin: '6px 0 0', padding: 0, display: 'grid', gridTemplateColumns: 'repeat(3, auto)', justifyContent: 'center', gap: '4px 12px', fontFamily: FONT_BODY, fontSize: 13, color: INK, ...style }}>
      {TEMPS.map((k) => (
        <li key={k} {...item(k)}><span aria-hidden style={{ width: 17, height: 17, borderRadius: '50%', background: TEMP_COLORS[k], color: '#fff', fontSize: 11, fontWeight: 700, display: 'grid', placeItems: 'center' }}>{NOMBRE_TEMP[k][0]}</span>{NOMBRE_TEMP[k]}</li>
      ))}
      <li {...item('sin')}><span aria-hidden style={{ width: 17, height: 17, borderRadius: '50%', boxSizing: 'border-box', border: `1.5px dashed ${BORDE_SIN}` }} />{t('portal.miperfil.mapa.sin_temperamento')}</li>
      {personas.some(estaVerificada) && <li style={{ display: 'inline-flex', alignItems: 'center', gap: 6 }}><Verificado tam={15} />{t('portal.miperfil.mapa.hizo_test')}</li>}
    </ul>
  );
}

/**
 * El mapa de tus personas.
 *  · `onElegirPersona(persona)`: si se pasa, cada persona se puede pulsar (ratón, toque o teclado).
 *  · `seleccionId`: la persona elegida (se marca con un aro).
 *  · `onAnadir(grupo)`: si se pasa, los sectores con menos de dos personas enseñan sitios libres «+» (y el mapa
 *    se pinta aunque no haya nadie).
 *  · `onVerTodas()`: adónde lleva el «+N» de un sector con más personas de las que caben.
 *  · `leyenda`: la leyenda de temperamentos (siempre los cuatro) debajo del dibujo.
 */
export function MapaPersonas({ personas, nombreTu: nombreTuProp, miPrimario, hoverId: extHoverId, onHoverPersona, onElegirPersona, seleccionId = null, onAnadir, onVerTodas, leyenda = true }) {
  const { t } = useT();
  const NOMBRE_TEMP = useNombresTemp();
  const nombreTu = nombreTuProp ?? t('portal.miperfil.mapa.tu');
  const [hoverTemp, setHoverTemp] = useState(null);
  const [localHoverId, setLocalHoverId] = useState(null);
  const [ref, ancho] = useAncho();
  const hoverId = extHoverId !== undefined ? extHoverId : localHoverId;
  const setHoverId = onHoverPersona || setLocalHoverId;
  const etiquetas = useMemo(() => etiquetasMapa(personas), [personas]);
  if (!personas.length && !onAnadir) return null;

  // Unidades del dibujo por píxel: al encogerse el mapa (móvil), los textos crecen en el dibujo lo justo
  // para seguir midiendo lo mismo en pantalla.
  const u = Math.max(1, VB.w / (ancho || VB.w));
  const px = (n) => n * u;
  const estrecho = u > 1.95;

  const sectores = SECTORES_MAPA.map(([g]) => { const texto = t('portal.cuenta.grupo.' + g);
    const todas = personas.filter((p) => p.grupo === g);
    const max = estrecho ? MAX_SECTOR_ESTRECHO : MAX_SECTOR;
    const caben = todas.length > max ? todas.slice(0, max - 1) : todas;
    return { g, texto, ...SECTOR[g], todas, caben, resto: todas.length - caben.length };
  });
  const RNodo = estrecho ? 30 : sectores.some((s) => s.caben.length + (s.resto ? 1 : 0) > 5) ? 22 : 27;
  const letra = estrecho ? 1.3 : 1; // lo que va dentro de los círculos crece con ellos

  const puntos = [];
  const extras = []; // «+N» y «+ Añadir»
  sectores.forEach((s) => {
    // Sitios libres: un sector no se queda vacío ni con una sola persona, siempre invita a completar.
    const libres = onAnadir ? Math.max(0, 2 - s.todas.length) : 0;
    const n = s.caben.length + (s.resto ? 1 : 0) + libres;
    const util = (Math.PI / 2) * 0.86;
    const margen = (Math.PI / 2 - util) / 2;
    const radios = anillos(n, estrecho);
    const sitio = (i) => {
      const ang = s.ini + margen + ((i + 0.5) / Math.max(n, 1)) * util;
      const r = radios[i % radios.length];
      return { x: r * Math.cos(ang), y: r * Math.sin(ang) };
    };
    // En pantallas estrechas, un sector con mucha gente no enseña los nombres (se pisarían): quedan las
    // iniciales, y al pulsar se ve quién es.
    s.caben.forEach((p, i) => puntos.push({ p, conNombre: !estrecho || n <= 4, ...sitio(i) }));
    if (s.resto) extras.push({ tipo: 'mas', g: s.g, n: s.resto, ...sitio(n - 1) });
    for (let k = 0; k < libres; k += 1) extras.push({ tipo: 'anadir', k, g: s.g, texto: s.texto, ...sitio(s.caben.length + k) });
  });

  const miBase = miPrimario?.split('-')[0];
  const hayHover = hoverId || hoverTemp;
  const esDestacado = (p) => {
    if (hoverId) return p.id === hoverId;
    if (hoverTemp) return hoverTemp === 'sin' ? !TEMP_COLORS[p.primario] : p.primario === hoverTemp;
    return true;
  };
  const centroOpacity = hoverId ? 0.5 : (!hoverTemp || hoverTemp === miBase ? 1 : 0.2);
  const trans = 'opacity 200ms ease, filter 200ms ease';

  const pulsable = (accion, etiqueta) => ({
    role: 'button', tabIndex: 0, 'aria-label': etiqueta, className: 'vl-nodo-persona',
    onClick: accion,
    onKeyDown: (e) => { if (e.key === 'Enter' || e.key === ' ') { e.preventDefault(); accion(); } },
  });
  const recorta = (texto) => { const max = estrecho ? 10 : 16; return texto.length > max ? `${texto.slice(0, max - 1)}…` : texto; };

  return (
    <div ref={ref} style={{ width: '100%', maxWidth: 560, margin: '0 auto' }}>
      <style>{`
        .vl-mapa-libre circle { transition: stroke-opacity 150ms ease, fill 150ms ease; }
        .vl-mapa-libre:hover circle, .vl-mapa-libre:focus-visible circle { stroke-opacity: 1; fill: #F4F1EA; }
      `}</style>
      <svg className="vl-mapa" viewBox={`${VB.x} ${VB.y} ${VB.w} ${VB.h}`} width="100%" style={{ display: 'block' }} role="group"
           aria-label={`${t('portal.miperfil.mapa.aria')}${personas.length ? `: ${personas.map((p) => p.nombre).join(', ')}` : ''}`}>
        <defs>
          <filter id="nodo-glow">
            <feGaussianBlur stdDeviation="3" result="b" />
            <feMerge><feMergeNode in="b" /><feMergeNode in="SourceGraphic" /></feMerge>
          </filter>
          <filter id="nodo-sombra" x="-40%" y="-40%" width="180%" height="180%">
            <feDropShadow dx="0" dy="2" stdDeviation="3" floodColor="#14203C" floodOpacity="0.18" />
          </filter>
          <radialGradient id="mapa-halo">
            <stop offset="0%" stopColor="#1B2A4A" stopOpacity="0.10" />
            <stop offset="55%" stopColor="#1B2A4A" stopOpacity="0.045" />
            <stop offset="100%" stopColor="#1B2A4A" stopOpacity="0" />
          </radialGradient>
        </defs>

        {/* Un halo suave alrededor de «Tú». */}
        <circle r={R_SECTOR} fill="url(#mapa-halo)" />
        {sectores.map((s) => (
          <text key={s.g} x={s.esquina[0] * (VB.w / 2 - 4)} y={s.esquina[1] < 0 ? VB.y + px(12.5) : VB.y + VB.h - 6}
                textAnchor={s.esquina[0] < 0 ? 'start' : 'end'} fontFamily={FONT_BODY} fontSize={px(12.5)} fontWeight="700" letterSpacing="0.08em" fill="#555B66">
            {s.texto.toUpperCase()}{s.todas.length > 0 && <tspan fontWeight="500" letterSpacing="0"> · {s.todas.length}</tspan>}
          </text>
        ))}

        {/* Los límites de los cuatro sectores: dos rayas finas. No hay líneas del centro a cada persona. */}
        {[[1, 0], [0, 1], [-1, 0], [0, -1]].map(([dx, dy]) => (
          <line key={`${dx}${dy}`} x1={dx * (R_CENTRO + 14)} y1={dy * (R_CENTRO + 14)} x2={dx * (VB.w / 2 - 6)} y2={dy * (VB.h / 2 - 6)}
                stroke="#1B2A4A" strokeOpacity="0.14" strokeWidth="1.2" strokeLinecap="round" />
        ))}

        <g style={{ opacity: centroOpacity, transition: trans }}>
          {miBase && TEMP_COLORS[miBase] && (
            <circle r={R_CENTRO + 5} fill="none" stroke={TEMP_COLORS[miBase]} strokeWidth="3" strokeOpacity={centroOpacity > 0.5 ? 0.6 : 0.1} />
          )}
          <circle r={R_CENTRO} fill={NAVY} />
          <text textAnchor="middle" dominantBaseline="central" fontFamily={FONT_BODY} fontSize={Math.min(px(13), 24)} fontWeight="700" fill={PAPER}>{nombreTu}</text>
        </g>

        {puntos.map(({ p, x, y }) => {
          const color = TEMP_COLORS[p.primario];
          const e = etiquetas[p.id];
          const esEmoji = !!p.avatar;
          const destacado = esDestacado(p);
          return (
            <g key={p.id}
              onMouseEnter={() => { setHoverId(p.id); setHoverTemp(null); }}
              onMouseLeave={() => setHoverId(null)}
              {...(onElegirPersona ? {
                ...pulsable(() => onElegirPersona(p), `${p.nombre}: ${color ? NOMBRE_TEMP[p.primario] : t('portal.miperfil.mapa.sin_temperamento').toLowerCase()}`),
                'aria-pressed': seleccionId === p.id,
                onFocus: () => setHoverId(p.id), onBlur: () => setHoverId(null),
              } : {})}
              style={{ cursor: onElegirPersona ? 'pointer' : 'default', opacity: destacado ? 1 : 0.15, transition: trans, outline: 'none' }}
              filter={destacado && hayHover ? 'url(#nodo-glow)' : undefined}>
              {seleccionId === p.id && <circle cx={x} cy={y} r={RNodo + 6} fill="none" stroke={NAVY} strokeWidth="2.5" />}
              <circle cx={x} cy={y} r={RNodo} fill={color ?? '#fff'} stroke={color ? '#fff' : BORDE_SIN} strokeWidth={color ? 3 : 2} strokeDasharray={color ? undefined : '5 4'} filter={color ? 'url(#nodo-sombra)' : undefined} />
              <text x={x} y={y + (esEmoji ? 1 : 0)} textAnchor="middle" dominantBaseline="central"
                fontFamily={esEmoji ? undefined : FONT_BODY} fontSize={(esEmoji ? 19 : e.inicial.length > 1 ? 13 : 15) * letra} fontWeight="700" fill={color ? PAPER : INK}>
                {p.avatar || e.inicial}
              </text>
              {/* La inicial del temperamento: el color no es la única pista (daltonismo). */}
              {color && (
                <g transform={`translate(${x + RNodo * 0.72}, ${y + RNodo * 0.72}) scale(${RNodo / 26})`} aria-hidden>
                  <circle r="9" fill="#fff" stroke={color} strokeWidth="2" />
                  <text textAnchor="middle" dominantBaseline="central" fontFamily={FONT_BODY} fontSize="11.5" fontWeight="800" fill={INK}>{NOMBRE_TEMP[p.primario][0]}</text>
                </g>
              )}
              {/* Ha confirmado su temperamento haciendo el test con tu enlace. */}
              {estaVerificada(p) && (
                <g transform={`translate(${x + RNodo * 0.72}, ${y - RNodo * 0.72}) scale(${RNodo / 26})`}>
                  <circle r="9.5" fill={NAVY} stroke="#fff" strokeWidth="2" />
                  <path d="M-4 0.3l2.7 2.7 5.3-5.6" fill="none" stroke="#fff" strokeWidth="2.2" strokeLinecap="round" strokeLinejoin="round" />
                </g>
              )}
            </g>
          );
        })}

        {/* Los nombres, encima de todo y con un halo claro: si dos personas quedan cerca, se siguen leyendo. */}
        {puntos.filter((x) => x.conNombre).map(({ p, x, y }) => (
          <text key={`n${p.id}`} aria-hidden x={x} y={y + RNodo + px(12.5) + 2} textAnchor="middle" fontFamily={FONT_BODY} fontSize={px(12.5)} fontWeight="500" fill={INK}
            stroke="#F8F8FA" strokeWidth={px(3.5)} strokeLinejoin="round" paintOrder="stroke"
            style={{ pointerEvents: 'none', opacity: esDestacado(p) ? 1 : 0.25, transition: 'opacity 200ms ease' }}>
            {recorta(etiquetas[p.id].nombre)}
          </text>
        ))}

        {extras.map((x) => {
          const mas = x.tipo === 'mas';
          const accion = mas ? onVerTodas : () => onAnadir(x.g);
          return (
            <g key={`${x.tipo}-${x.g}-${x.k ?? 0}`} className={mas ? undefined : 'vl-mapa-libre'} {...(accion ? pulsable(accion, mas ? t('portal.entorno.ficha_ui.ver_mas', { n: x.n }) : t('portal.entorno.ficha_ui.anadir_a', { grupo: x.texto })) : {})}
               style={{ cursor: accion ? 'pointer' : 'default', outline: 'none' }}>
              <circle cx={x.x} cy={x.y} r={RNodo} fill="#fff" stroke={NAVY} strokeOpacity="0.5" strokeWidth="1.6" strokeDasharray="2 5" strokeLinecap="round" />
              <text x={x.x} y={x.y} textAnchor="middle" dominantBaseline="central" fontFamily={FONT_BODY} fontSize={(mas ? 14 : 24) * letra} fontWeight={mas ? 700 : 400} fill={NAVY}>
                {mas ? `+${x.n}` : '+'}
              </text>
              <text x={x.x} y={x.y + RNodo + px(12.5) + 2} textAnchor="middle" fontFamily={FONT_BODY} fontSize={px(12.5)} fontWeight="600" fill={NAVY}>
                {mas ? t('portal.miperfil.mapa.mas') : x.k ? '' : t('portal.miperfil.mapa.anadir')}
              </text>
            </g>
          );
        })}
      </svg>

      {leyenda && <LeyendaMapa personas={personas} activo={hoverTemp} onActivo={(k) => { setHoverTemp(k); if (k) setHoverId(null); }} />}
    </div>
  );
}
