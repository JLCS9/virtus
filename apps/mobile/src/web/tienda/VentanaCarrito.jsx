import { useEffect, useRef, useState } from 'react';
import { conR } from '../components/Marca';
import { createPortal } from 'react-dom';
import { Navigate } from 'react-router-dom';
import { useT, LocalLink, useLocalPath } from '../i18n';
import useCarrito from './useCarrito';
import { productoById } from './productos';
import { cursoPorSlug, etiquetaCursoProducto } from './cursosTienda';
import { PORTADA_CURSO } from './portadasCursos';
import { C, SLAB, SANS, RADIO, eyebrow } from './estilo';
import imagenFormacion from '../assets/formacion/david-hero.webp';

// Carrito en ventana (sustituye a la antigua página /tienda/carrito). Se abre desde el icono del
// carrito de la cabecera (o desde cualquier sitio con `abrirCarrito()`): lista lo que hay, el
// total y un botón directo al pago (`/tienda/pago?desde=carrito`). Si el carrito se queda vacío,
// se cierra sola. Misma idea que el carrito de la app (D1): se puede reutilizar tal cual.
const EVENTO = 'vl-abrir-carrito';
export const abrirCarrito = () => window.dispatchEvent(new Event(EVENTO));

// La antigua página /tienda/carrito: lleva a la tienda y abre el carrito encima.
export function IrATienda() {
  const lp = useLocalPath();
  useEffect(() => { const id = setTimeout(abrirCarrito, 300); return () => clearTimeout(id); }, []);
  return <Navigate to={lp('/tienda')} replace />;
}

const euros = (n) => new Intl.NumberFormat('es-ES', { style: 'currency', currency: 'EUR' }).format(n);

// `destino`: adónde lleva «Pagar ya» (la app pasa '/app/pago?desde=carrito').
export default function VentanaCarrito({ destino = '/tienda/pago?desde=carrito' }) {
  const { t } = useT();
  const { items, eliminar, aviso, olvidarAviso } = useCarrito();
  const [abierta, setAbierta] = useState(false);
  const panel = useRef(null);

  const lineas = items.map((i) => productoById(i.productoId)).filter(Boolean);
  const total = lineas.reduce((s, p) => s + (p.precio || 0), 0);
  const visible = abierta && lineas.length > 0;

  useEffect(() => {
    const abrir = () => setAbierta(true);
    window.addEventListener(EVENTO, abrir);
    return () => window.removeEventListener(EVENTO, abrir);
  }, []);

  // Vacía: se cierra sola. Abierta: Escape cierra, el foco entra en la ventana y la página no se mueve.
  useEffect(() => { if (abierta && lineas.length === 0) setAbierta(false); }, [abierta, lineas.length]);
  useEffect(() => {
    if (!visible) return undefined;
    const alTeclear = (e) => { if (e.key === 'Escape') setAbierta(false); };
    window.addEventListener('keydown', alTeclear);
    const previo = document.body.style.overflow;
    document.body.style.overflow = 'hidden';
    panel.current?.focus();
    return () => { window.removeEventListener('keydown', alTeclear); document.body.style.overflow = previo; };
  }, [visible]);

  if (!visible) return null;
  const cerrar = () => { setAbierta(false); olvidarAviso(); };

  // En un portal al <body>: así el fondo oscuro tapa también la cabecera (donde se monta).
  return createPortal(
    <div className="vl-carrito-fondo" onMouseDown={(e) => { if (e.target === e.currentTarget) cerrar(); }} style={{
      position: 'fixed', inset: 0, zIndex: 200, background: 'rgba(10,18,34,0.45)',
      display: 'flex', justifyContent: 'center', alignItems: 'center',
      padding: 'clamp(12px,2vw,24px)', boxSizing: 'border-box',
    }}>
      <div ref={panel} role="dialog" aria-modal="true" aria-label={t('tienda.carrito.titulo')} tabIndex={-1}
        className="vl-carrito-panel" style={{
          width: 'min(620px, 100%)', maxHeight: '100%', overflowY: 'auto', boxSizing: 'border-box', outline: 'none',
          background: '#fff', borderRadius: RADIO, padding: 'clamp(22px,3vw,40px)',
          boxShadow: '0 30px 70px -30px rgba(10,18,34,0.55)',
        }}>
        <div style={{ display: 'flex', alignItems: 'center', justifyContent: 'space-between', gap: 12 }}>
          <h2 style={{ margin: 0, fontFamily: SLAB, fontWeight: 700, fontSize: 26, color: C.blueDeep }}>{t('tienda.carrito.titulo')}</h2>
          <button type="button" onClick={cerrar} aria-label="Cerrar" className="vl-carrito-x" style={{
            width: 36, height: 36, borderRadius: '50%', border: `1px solid ${C.line}`, background: '#fff',
            color: C.blueDeep, cursor: 'pointer', display: 'grid', placeItems: 'center',
          }}>
            <svg width="14" height="14" viewBox="0 0 20 20" aria-hidden="true"><path d="M5 5l10 10M15 5L5 15" stroke="currentColor" strokeWidth="2" strokeLinecap="round" /></svg>
          </button>
        </div>

        {/* O la Formación completa o cursos sueltos: si al añadir algo se ha quitado lo otro, se avisa */}
        {aviso && (
          <p role="status" style={{
            margin: '16px 0 0', background: 'rgba(201,171,66,0.12)', borderRadius: 18, padding: '12px 16px',
            fontFamily: SANS, fontSize: 16, lineHeight: 1.5, color: C.blueDeep,
          }}>
            {t(aviso === 'formacion' ? 'tienda.carrito.aviso_formacion' : 'tienda.carrito.aviso_sueltos')}
          </p>
        )}

        <ul style={{ listStyle: 'none', margin: '12px 0 0', padding: 0 }}>
          {lineas.map((p, i) => {
            const curso = cursoPorSlug(p.id);
            return (
              <li key={p.id} style={{
                display: 'flex', alignItems: 'center', gap: 18, padding: '16px 0',
                borderTop: i > 0 ? `1px solid ${C.line}` : 'none',
              }}>
                <img src={curso ? PORTADA_CURSO[curso.n] : imagenFormacion} alt="" style={{
                  flex: '0 0 auto', width: 72, height: 72, objectFit: 'cover', borderRadius: 18,
                  ...(curso ? null : { filter: 'grayscale(1)', objectPosition: '55% 25%' }),
                }} />
                <div style={{ flex: 1, minWidth: 0 }}>
                  <span style={{ ...eyebrow(C.goldDark), fontSize: 11, marginBottom: 3 }}>
                    {curso ? etiquetaCursoProducto(t, curso) : t('tienda.formacion_tarjeta_eyebrow')}
                  </span>
                  <span style={{ display: 'block', fontFamily: SLAB, fontWeight: 700, fontSize: 18, lineHeight: 1.25, color: C.blueDeep }}>
                    {curso ? t(`tienda.cursos.${curso.n - 1}.nombre`) : conR(t('tienda.empieza_titulo'))}
                  </span>
                  <strong style={{ display: 'block', marginTop: 4, fontFamily: SANS, fontWeight: 600, fontSize: 16, color: C.blueDeep }}>{euros(p.precio)}</strong>
                </div>
                <button type="button" onClick={() => eliminar(p.id)} aria-label={`${t('tienda.carrito.eliminar')}: ${curso ? t(`tienda.cursos.${curso.n - 1}.nombre`) : conR(t('tienda.empieza_titulo'))}`}
                  className="vl-carrito-x" style={{
                    flex: '0 0 auto', width: 38, height: 38, borderRadius: '50%', border: `1px solid ${C.line}`,
                    background: '#fff', color: C.plomo, cursor: 'pointer', display: 'grid', placeItems: 'center',
                  }}>
                  {/* Papelera: quita el producto del carrito */}
                  <svg width="16" height="16" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="1.8" strokeLinecap="round" strokeLinejoin="round" aria-hidden="true">
                    <path d="M4 7h16M9.5 7V4.8c0-.4.4-.8.8-.8h3.4c.4 0 .8.4.8.8V7M6.5 7l.8 12.2c.1.9.8 1.6 1.7 1.6h6c.9 0 1.6-.7 1.7-1.6L17.5 7M10 11v6M14 11v6" />
                  </svg>
                </button>
              </li>
            );
          })}
        </ul>

        <div style={{
          display: 'flex', alignItems: 'baseline', justifyContent: 'space-between', gap: 12,
          marginTop: 6, paddingTop: 16, borderTop: `1px solid ${C.line}`,
        }}>
          <span style={{ fontFamily: SANS, fontWeight: 600, fontSize: 17, color: C.blueDeep }}>{t('tienda.carrito.total')}</span>
          <span style={{ fontFamily: SLAB, fontWeight: 700, fontSize: 22, lineHeight: 1, color: C.blueDeep }}>{euros(total)}</span>
        </div>
        <LocalLink to={destino} onClick={cerrar} className="vl-carrito-pagar" style={{
          display: 'flex', justifyContent: 'center', marginTop: 20, padding: '16px 24px', borderRadius: RADIO,
          background: C.gold, color: '#fff', textDecoration: 'none', fontFamily: SANS, fontWeight: 600, fontSize: 17,
        }}>{t('tienda.carrito.pagar')}</LocalLink>
      </div>
      <style>{`
        @keyframes vl-carrito-entra { from { opacity: 0; transform: translateY(-8px) scale(.98); } to { opacity: 1; transform: none; } }
        @keyframes vl-carrito-fondo { from { opacity: 0; } to { opacity: 1; } }
        .vl-carrito-fondo { animation: vl-carrito-fondo .2s ease both; }
        .vl-carrito-panel { animation: vl-carrito-entra .25s cubic-bezier(.22,.61,.36,1) both; }
        .vl-carrito-x { transition: background .2s ease, color .2s ease, border-color .2s ease; }
        .vl-carrito-x:hover { background: ${C.blueDeep}; color: #fff; border-color: ${C.blueDeep}; }
        .vl-carrito-pagar { transition: background .2s ease; }
        .vl-carrito-pagar:hover { background: ${C.goldLight}; }
        .vl-carrito-x:focus-visible, .vl-carrito-pagar:focus-visible { outline: 2px solid ${C.gold}; outline-offset: 2px; }
        @media (prefers-reduced-motion: reduce) { .vl-carrito-fondo, .vl-carrito-panel { animation: none; } }
      `}</style>
    </div>,
    document.body,
  );
}
