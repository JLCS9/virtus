import { useParams } from 'react-router-dom';
import { LocalLink as Link, useT, idiomaActual } from '../i18n';
import { useAccesoFormacion } from '../tienda/useCursosComprados';
import { cursoPorSlug } from '../tienda/cursosTienda';
import { useCalendarioCursos } from './calendarioCursos';
import { ConVistaPrevia } from './compraEnApp';
import { FONT_BODY, FONT_SLAB, MUTED, NAVY, botonPrimario, eyebrow, parrafo, tarjeta, titulo } from '../app/tokens';

// Cursos del portal que la cuenta no puede abrir, por uno de dos motivos (nunca se mezclan):
//   · 'calendario': su organización aún no lo ha abierto (calendario de desbloqueo, ver
//     calendarioCursos.js). Solo dice «Se abre el …»; NO se ofrece comprar.
//   · 'compra': la cuenta compra cursos sueltos y este no lo tiene. Ofrece «Comprar el curso».
//     Quien tiene la Formación completa (hoy, cualquier suscriptor) no ve nada de esto.
//
// Hoy no hay compras de cursos sueltos registradas ni calendarios, así que no se bloquea nada.
// En desarrollo: `?comprados=1` (solo tiene el curso 1) y `?calendario=3:2026-12-15`.
//
// Compra dentro de la app (compraEnApp.jsx): un curso no comprado se ve bloqueado pero SE PUEDE ENTRAR (vista
// previa: introducción abierta, el resto con candado y la opción de comprarlo). «Comprar» lleva al pago dentro de
// la app (/app/pago), que hoy tiene el botón de pagar desactivado (no hay pasarela).
// Un curso cerrado por el calendario, en cambio, no se abre: solo dice «Se abre el …».
export function useCursosBloqueados() {
  const { completa, comprados } = useAccesoFormacion();
  const { estadoCurso } = useCalendarioCursos();
  const soloSueltos = !completa;
  // → { motivo: null | 'calendario' | 'compra', texto }
  const estado = (n) => {
    const cal = estadoCurso(n);
    if (cal.cerrado) return { motivo: 'calendario', texto: cal.texto };
    if (soloSueltos && !comprados.has(`curso-${n}`)) return { motivo: 'compra', texto: '' };
    return { motivo: null, texto: '' };
  };
  return { soloSueltos, estado, bloqueado: (n) => estado(n).motivo !== null };
}

const euros = (n) => new Intl.NumberFormat({ en: 'en-IE', fr: 'fr-FR', ru: 'ru-RU' }[idiomaActual()] ?? 'es-ES', { style: 'currency', currency: 'EUR' }).format(n);
const precioCurso = (n) => Number(String(cursoPorSlug(`curso-${n}`)?.precio || '49,99').replace(',', '.'));

function IconoCandado({ tam = 18, color = 'currentColor' }) {
  return (
    <svg width={tam} height={tam} viewBox="0 0 24 24" fill="none" aria-hidden="true">
      <rect x="5" y="10.5" width="14" height="10" rx="2.5" stroke={color} strokeWidth="1.8" />
      <path d="M8.5 10.5V7.5a3.5 3.5 0 0 1 7 0v3" stroke={color} strokeWidth="1.8" strokeLinecap="round" />
    </svg>
  );
}

// La portada de un curso no comprado lleva a su vista previa; la de uno cerrado por calendario no.
function ImagenCurso({ enlace, nombre, children }) {
  const { t } = useT();
  if (!enlace) return children;
  return <Link to={enlace} aria-label={t('portal.formacion.bloqueado.ver', { nombre })} style={{ display: 'block', textDecoration: 'none' }}>{children}</Link>;
}

// Tarjeta de un curso bloqueado en el listado: la misma portada, apagada y con candado, el título
// y, abajo, «Se abre el …» (calendario) o el precio y «Comprar el curso» (no comprado). Sin progreso.
export function CursoBloqueadoCard({ cursoNum, titulo: nombre, img, pos, estado }) {
  const { t } = useT();
  const porCalendario = estado?.motivo === 'calendario';
  return (
    <section style={{ ...tarjeta, padding: 0, overflow: 'hidden', flex: 1, minWidth: 0 }}>
      <ImagenCurso enlace={porCalendario ? null : `/app/formacion/curso-${cursoNum}`} nombre={nombre}>
      <div style={{ position: 'relative', height: 260, overflow: 'hidden' }}>
        <img src={img} alt="" loading="lazy" style={{
          width: '100%', height: '100%', objectFit: 'cover', objectPosition: pos || 'center', display: 'block',
          filter: 'grayscale(1) brightness(0.8)',
        }} />
        <div style={{ position: 'absolute', inset: 0, background: 'rgba(15,29,56,0.42)', display: 'grid', placeItems: 'center' }}>
          <span style={{
            width: 52, height: 52, borderRadius: '50%', display: 'grid', placeItems: 'center',
            background: 'rgba(255,255,255,0.14)', border: '1px solid rgba(255,255,255,0.45)', color: '#fff',
          }}><IconoCandado tam={22} /></span>
        </div>
      </div>
      </ImagenCurso>
      <div style={{ padding: '16px 20px 20px' }}>
        <div style={{ display: 'flex', alignItems: 'center', gap: 14 }}>
          <span style={{
            flex: '0 0 36px', height: 36, borderRadius: '50%', display: 'grid', placeItems: 'center',
            background: 'rgba(27,42,74,0.08)', color: MUTED,
          }}><IconoCandado tam={16} /></span>
          <div style={{ flex: 1, minWidth: 0 }}>
            <div style={{ fontFamily: FONT_SLAB, fontSize: 19, fontWeight: 700, color: NAVY, lineHeight: 1.2 }}>{nombre}</div>
            <div style={{ fontFamily: FONT_BODY, fontSize: 12.5, color: MUTED, marginTop: 3 }}>{t('portal.formacion.curso_n', { n: cursoNum })}</div>
          </div>
          {/* No comprado: sin precio ni «Comprar». «Ver el curso» a la derecha del título, en el hueco donde los demás
              cursos llevan su flecha; dentro del curso se ofrece adquirirlo. */}
          {!porCalendario && (
            <Link to={`/app/formacion/curso-${cursoNum}`} style={{
              ...botonPrimario, textDecoration: 'none', display: 'inline-flex', alignItems: 'center', gap: 8,
              padding: '10px 18px', fontSize: 15, flex: '0 0 auto', whiteSpace: 'nowrap',
            }}>{t('portal.formacion.bloqueado.ver_curso')}</Link>
          )}
        </div>
        {porCalendario && (
          <div style={{ marginTop: 16, fontFamily: FONT_BODY, fontSize: 15, fontWeight: 600, color: NAVY }}>{estado.texto}</div>
        )}
      </div>
    </section>
  );
}

// Si alguien entra por URL a un curso que no puede abrir, en vez del curso ve esto.
export function ConAccesoAlCurso({ children }) {
  const { t } = useT();
  const { cursoId } = useParams();
  const { estado: estadoDe } = useCursosBloqueados();
  const n = Number(String(cursoId || '').replace('curso-', ''));
  const estado = n ? estadoDe(n) : { motivo: null };
  if (!estado.motivo) return children;
  // No comprado: se entra en la vista previa del curso (introducción abierta, comprar en lugar de empezar).
  if (estado.motivo === 'compra') return <ConVistaPrevia cursoNum={n}>{children}</ConVistaPrevia>;
  const curso = cursoPorSlug(`curso-${n}`);
  const porCalendario = estado.motivo === 'calendario';
  return (
    <section style={{ ...tarjeta, maxWidth: 560, margin: '24px auto', textAlign: 'center' }}>
      <span style={{ display: 'inline-grid', placeItems: 'center', width: 52, height: 52, borderRadius: '50%', background: 'rgba(27,42,74,0.08)', color: NAVY }}>
        <IconoCandado tam={22} />
      </span>
      <div style={{ ...eyebrow, marginTop: 14 }}>{t('portal.formacion.curso_n', { n })}</div>
      <h1 style={{ ...titulo(26), margin: '8px 0 10px' }}>{t(`portal.formacion.cursos.${n}`) || curso?.nombre}</h1>
      <p style={{ ...parrafo, color: porCalendario ? NAVY : MUTED, fontWeight: porCalendario ? 600 : undefined, margin: '0 0 20px' }}>
        {porCalendario ? estado.texto : euros(precioCurso(n))}
      </p>
      <div style={{ display: 'flex', gap: 12, justifyContent: 'center', flexWrap: 'wrap' }}>
        {!porCalendario && <Link to={`/app/pago?producto=curso-${n}`} style={{ ...botonPrimario, textDecoration: 'none' }}>{t('portal.formacion.bloqueado.comprar')}</Link>}
        <Link to="/app/formacion" style={{ fontFamily: FONT_BODY, fontWeight: 600, fontSize: 15, color: NAVY, alignSelf: 'center' }}>{t('portal.formacion.bloqueado.volver')}</Link>
      </div>
    </section>
  );
}
