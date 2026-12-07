// «Tus hábitos esta semana»: el reto diario y cada hábito en marcha, con SOLO los siete días de la semana en
// curso (lunes a domingo) y tres estados: hecho, no hecho y hoy. El ciclo de 30 días va aparte, en la barra
// de «Tu virtud actual». El nombre del hábito se lee entero (no se corta). Qué es cada día lo decide
// lib/habitos.js (semanaEnCurso); aquí solo se pinta.
import { LocalLink as Link, useT } from '../../i18n';
import { fechasDe, semanaEnCurso, tieneCasilla } from '../../lib/habitos.js';
import { FONT_BODY, GOLD_REF, INK, MUTED, NAVY, botonContorno, rotulo, tarjeta, titulo } from '../tokens';
import QueEs from './QueEs';

const HABITOS = '/app/camino'; // sin `onAnadir`/`onGestionar` (pantallas aparcadas), los enlaces llevan a Camino, donde se gestionan
const GRIS = '#8A909B';
// Marcas redondas: informan, no se pulsan (las casillas de marcar están en Hoy). Cuatro aspectos que no se
// confunden: hecho (relleno con check), no hecho (aro gris con una raya), hoy sin marcar (aro dorado vacío) y
// lo que aún no ha llegado o no cuenta (un punto).
const caja = { display: 'grid', placeItems: 'center', width: '100%', maxWidth: 26, aspectRatio: '1 / 1', borderRadius: '50%', boxSizing: 'border-box', justifySelf: 'center' };
const ESTILO = {
  hecho: { background: NAVY, border: `1.5px solid ${NAVY}` },
  no: { background: '#fff', border: `1.5px solid ${GRIS}` },
  hoy: { background: '#fff', border: `2.5px solid ${GOLD_REF}` },
  fuera: { background: 'transparent', border: '1.5px solid transparent' },
};

function Check() {
  return <svg width="14" height="14" viewBox="0 0 24 24" aria-hidden><path d="M5 12.5l4.5 4.5L19 7.5" fill="none" stroke="#fff" strokeWidth="3" strokeLinecap="round" strokeLinejoin="round" /></svg>;
}

function Marca({ estado, esHoy }) {
  // Hoy siempre lleva el aro dorado, esté como esté (también en la fila del reto).
  const aro = esHoy && estado !== 'hoy' ? { boxShadow: `0 0 0 2px #fff, 0 0 0 4px ${GOLD_REF}` } : null;
  return (
    <span aria-hidden style={{ ...caja, ...ESTILO[estado], ...aro }}>
      {estado === 'hecho' && <Check />}
      {estado === 'no' && <span style={{ width: 9, height: 2, borderRadius: 2, background: GRIS }} />}
      {estado === 'fuera' && <span style={{ width: 5, height: 5, borderRadius: '50%', background: 'rgba(27,42,74,0.22)' }} />}
    </span>
  );
}

function Fila({ t, nombre, semana, hoy, to = null, onPulsar = null }) {
  const dias = semana.map((d, i) => `${t(`camino.tira.dias.${i + 1}`)} ${t(`camino.pagina.semana.${d.estado}`).toLowerCase()}`).join(', ');
  const Caja = onPulsar ? 'button' : to ? Link : 'div';
  const deBoton = onPulsar ? { type: 'button', onClick: onPulsar, title: t('portal.historial.habitos.editar'), style: { background: 'none', border: 'none', font: 'inherit', textAlign: 'left', cursor: 'pointer' } } : null;
  return (
    <li className="vl-hs-li">
      <Caja className={`vl-hs-fila${to || onPulsar ? ' vl-hs-enlace' : ''}`} {...(deBoton ?? (to ? { to, title: t('camino.pagina.semana.gestionar') } : {}))} aria-label={`${nombre}: ${dias}`}>
        <span className="vl-hs-nombre" style={{ fontFamily: FONT_BODY, fontSize: 16, lineHeight: 1.4, color: INK, minWidth: 0, overflowWrap: 'anywhere' }}>{nombre}</span>
        {semana.map((d) => <Marca key={d.fecha} estado={d.estado} esHoy={d.fecha === hoy} />)}
      </Caja>
    </li>
  );
}

/** `onAnadir` y `onGestionar`: con ellos, los hábitos se crean y se editan aquí mismo (Camino); `cabe`: si admite otro. */
export default function HabitosSemana({ ciclo, hoy, dias = [], habitos = [], marcas = [], onAnadir = null, onGestionar = null, cabe = true }) {
  const { t } = useT();
  const cumplido = Object.fromEntries(dias.map((d) => [d.fecha, d.cumplido ?? null]));
  const reto = semanaEnCurso({ hoy, desde: ciclo?.inicio ?? null, valor: (f) => ({ si: 'si', a_medias: 'medias', no: 'no' }[cumplido[f]] ?? 'sin') });
  const enMarcha = habitos.filter(tieneCasilla).map((h) => {
    const fechas = fechasDe(marcas, h.id);
    return { h, semana: semanaEnCurso({ hoy, desde: h.alta_en, valor: (f) => (fechas.has(f) ? 'si' : 'sin') }) };
  });
  const leyenda = ['hecho', 'no', 'hoy'];

  return (
    <section data-guia="habitos-camino" style={{ ...tarjeta, padding: '16px 22px 16px', height: '100%', boxSizing: 'border-box' }} aria-labelledby="vl-habitos-semana">
      <style>{`
        /* Móvil: el nombre arriba, entero, y debajo sus siete días. Escritorio: nombre y días en una línea. */
        .vl-hs-fila { display: grid; grid-template-columns: repeat(7, minmax(0, 1fr)); gap: 8px 6px; align-items: center; max-width: 340px; }
        .vl-hs-nombre { grid-column: 1 / -1; }
        .vl-hs-hueco { display: none; }
        @media (min-width: 620px) {
          .vl-hs-fila { grid-template-columns: minmax(0, 1fr) repeat(7, 28px); gap: 6px; max-width: none; }
          .vl-hs-nombre { grid-column: auto; padding-right: 10px; }
          .vl-hs-hueco { display: block; }
        }
        /* Una raya fina entre filas: el ojo sigue el nombre hasta sus marcas. */
        .vl-hs-li + .vl-hs-li { border-top: 1px solid rgba(27,42,74,0.09); padding-top: 5px; }
        /* La fila que se pulsa (un hábito) sobresale 8 px por cada lado para el fondo al pasar el ratón: su ancho
           tiene que crecer esos 16 px, o sus círculos quedan corridos respecto a los de la fila del reto. */
        .vl-hs-enlace { text-decoration: none; border-radius: 10px; margin: -4px -8px; padding: 4px 8px; width: calc(100% + 16px); max-width: 356px; box-sizing: border-box; transition: background 150ms ease; }
        @media (min-width: 620px) { .vl-hs-enlace { max-width: none; } }
        .vl-hs-enlace:hover, .vl-hs-enlace:focus-visible { background: rgba(27,42,74,0.05); }
      `}</style>
      <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', gap: 12, flexWrap: 'wrap' }}>
        <div style={{ display: 'flex', alignItems: 'center', gap: 8 }}>
          <h2 id="vl-habitos-semana" style={titulo(24)}>{t('camino.pagina.semana.titulo')}</h2><QueEs clave="habitos" />
        </div>
        {onGestionar
          ? enMarcha.length > 0 && <button type="button" onClick={onGestionar} style={{ fontFamily: FONT_BODY, fontSize: 16, fontWeight: 600, color: NAVY, background: 'none', border: 'none', padding: '8px 0', minHeight: 44, cursor: 'pointer', textDecoration: 'underline', textUnderlineOffset: 3 }}>{t('portal.historial.habitos.editar')}</button>
          : <Link to={HABITOS} style={{ fontFamily: FONT_BODY, fontSize: 14, fontWeight: 600, color: NAVY }}>{t('camino.pagina.semana.gestionar')}</Link>}
      </div>

      {/* Las letras de los días: la de hoy, en dorado (el dorado es solo «hoy / en curso»). */}
      <div aria-hidden className="vl-hs-fila" style={{ margin: '8px 0 4px' }}>
        <span className="vl-hs-hueco" />
        {reto.map((d, i) => (
          <span key={d.fecha} style={{ ...rotulo, letterSpacing: 0, textAlign: 'center', ...(d.fecha === hoy && { color: '#786622' }) }}>{t(`camino.tira.dias.${i + 1}`)}</span>
        ))}
      </div>
      <ul style={{ listStyle: 'none', margin: 0, padding: 0, display: 'grid', gap: 5 }}>
        <Fila t={t} nombre={t('camino.pagina.semana.reto')} semana={reto} hoy={hoy} />
        {enMarcha.map(({ h, semana }) => <Fila key={h.id} t={t} to={onGestionar ? null : HABITOS} onPulsar={onGestionar} nombre={h.texto} hoy={hoy} semana={semana} />)}
      </ul>
      {onAnadir
        ? cabe && <button type="button" data-guia="habito-nuevo" onClick={onAnadir} style={{ ...botonContorno, fontSize: 16, padding: '10px 18px', minHeight: 44, marginTop: 14 }}>+ {t(enMarcha.length ? 'portal.historial.habitos.anadir' : 'portal.historial.habitos.primero')}</button>
        : !enMarcha.length && <Link to={HABITOS} style={{ display: 'inline-block', fontFamily: FONT_BODY, fontSize: 16, fontWeight: 600, color: NAVY, marginTop: 14 }}>{t('camino.pagina.semana.anadir')}</Link>}

      <div className="vl-camino-extra" style={{ display: 'flex', flexWrap: 'wrap', gap: '6px 18px', fontFamily: FONT_BODY, fontSize: 14, color: MUTED, marginTop: 10 }}>
        {leyenda.map((estado) => (
          <span key={estado} style={{ display: 'inline-flex', alignItems: 'center', gap: 7 }}>
            <span aria-hidden style={{ ...caja, width: 16, ...ESTILO[estado] }}>{estado === 'no' && <span style={{ width: 6, height: 2, borderRadius: 2, background: GRIS }} />}</span>{t(`camino.pagina.semana.${estado}`)}
          </span>
        ))}
      </div>
    </section>
  );
}
