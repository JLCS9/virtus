// COMPRA DENTRO DE LA APP (24-nov-2026). No hay una «tienda» en el menú del portal: se compra navegando.
//   · Un curso no comprado se ve bloqueado en Formación, pero se puede ENTRAR: dentro, la introducción está abierta
//     y lo demás con candado (lib/vistaPreviaCurso.js). En lugar de «Empieza aquí» sale <BloqueCompra>: «Comprar
//     ya», un icono para añadir al carrito y «Adquiere la formación completa».
//   · Si hay algo en el carrito, en la cabecera del portal (junto a «Mi cuenta») sale <CarritoCabecera>: abre la
//     ventana del carrito, la misma de la web (tienda/VentanaCarrito.jsx), con «Finalizar el pedido» → /app/pago.
//   · El pago es dentro de la app: <PagoApp> en /app/pago (?producto=… o ?desde=carrito). El cobro va con Stripe
//     incrustado (tienda/FormularioPago.jsx), igual que en la web.
// Carrito, productos y precios son los de la tienda de la web (tienda/useCarrito, tienda/productos): un solo
// carrito para web y app, con su regla de «formación completa o cursos sueltos» (lib/carrito.js).
import { createContext, useContext, useEffect, useState } from 'react';
import { useOutletContext, useSearchParams } from 'react-router-dom';
import Pildoras from './Pildoras';
import { LocalLink as Link, useT, tx, idiomaActual, perezoso } from '../i18n';
import useCarrito from '../tienda/useCarrito';
import VentanaCarrito, { abrirCarrito } from '../tienda/VentanaCarrito';
import { productoById } from '../tienda/productos';
import { cursoPorSlug } from '../tienda/cursosTienda';
import { useSession } from '../account/useSession';
import { useLlaves } from '../account/useLlaves';
import { precioFormacion } from '../lib/precios.js';
import imagenFormacion from '../assets/formacion/david-hero.webp';
import FormularioPago from '../tienda/FormularioPago';
import DatosCuenta from '../tienda/DatosCuenta';
import {
  BEIGE, FONT_BODY, FONT_SLAB, GOLD_REF, GOLD_REF_DK, GOLD_REF_LT, LINE, MUTED, NAVY, PAPER, RADIO_BLOQUE, RADIO_CAMPO,
  botonCabecera, botonPrimario, eyebrow, heroFondo, parrafo, tarjeta, titulo,
} from '../app/tokens';

// ── Contexto: ¿estamos en la vista previa de un curso no comprado? ──
const VistaPrevia = createContext(null);
export const useVistaPrevia = () => useContext(VistaPrevia);
export function ConVistaPrevia({ cursoNum, children }) {
  return <VistaPrevia.Provider value={{ cursoNum }}>{children}</VistaPrevia.Provider>;
}

// ── Precios y nombres (los de la tienda) ──
const euros = (n) => new Intl.NumberFormat({ en: 'en-IE', fr: 'fr-FR', ru: 'ru-RU' }[idiomaActual()] ?? 'es-ES', { style: 'currency', currency: 'EUR' }).format(n);
// Nombres: los del panel de admin (tienda/catalogo.js); si allí están vacíos, los de siempre.
const NOMBRES_FIJOS = perezoso(() => ({ formacion: tx('portal.formacion.compra.formacion_completa'), completo: tx('portal.formacion.compra.formacion_app') }));
// Fuera del español, el nombre del curso sale de las traducciones (el catálogo de la tienda solo está en español).
const nombreCursoTraducido = (id) => {
  const n = /^curso-(\d)$/.exec(String(id))?.[1];
  return n && idiomaActual() !== 'es' ? tx(`portal.formacion.cursos.${n}`) : null;
};
export const nombreProducto = (id) => (/^app-(mensual|anual)$/.test(String(id)) ? tx(`tienda.pago.suscripcion.${id}`) : id === 'formacion-renovacion' ? tx('tienda.pago.renovacion.nombre') : null) ?? (nombreCursoTraducido(id) ?? cursoPorSlug(id)?.nombre ?? (id in NOMBRES_FIJOS ? productoById(id)?.nombre ?? NOMBRES_FIJOS[id] : productoById(id)?.nombre)) ?? id;
export const detalleProducto = (id) => (/^app-(mensual|anual)$/.test(String(id)) ? tx('tienda.pago.suscripcion.eyebrow') : id === 'formacion-renovacion' ? tx('tienda.pago.renovacion.detalle') : id === 'formacion' ? tx('portal.formacion.compra.siete_cursos') : tx('portal.formacion.curso_n', { n: String(id).replace('curso-', '') }));
// La formación completa sigue el modelo nuevo (lib/precios.js: 299 €, o 199 € con la app); el resto, la tienda.
const precioDe = (id, productos = null) => (id === 'formacion' ? precioFormacion(productos, productoById('formacion')?.precio).precio : productoById(id)?.precio ?? 0);

export function IconoCarrito({ tam = 20 }) {
  return (
    <svg width={tam} height={tam} viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="1.8" strokeLinecap="round" strokeLinejoin="round" aria-hidden="true">
      <path d="M3 4h2l2.2 10.2a1.5 1.5 0 0 0 1.5 1.2h8.6a1.5 1.5 0 0 0 1.5-1.1L21 8H6.2" />
      <circle cx="9.5" cy="19.5" r="1.4" /><circle cx="17" cy="19.5" r="1.4" />
    </svg>
  );
}

// ── Dentro de un curso no comprado ──

// Primera frase de la descripción del curso en la tienda (texto literal de su ficha), por si el curso no tiene
// ideas clave en su JSON (cursos 1 y 7).
function primeraFrase(cursoNum) {
  // La primera frase completa (que acabe en punto): un párrafo que termina en «:» introduce una lista y no vale.
  for (const b of cursoPorSlug(`curso-${cursoNum}`)?.descripcion ?? []) {
    if (b.t !== 'p') continue;
    const m = b.x.match(/^.*?[.!?](?=\s|$)/);
    if (m) return m[0].trim();
  }
  return '';
}

/** Arriba, en lugar de «Empieza aquí»: una idea clave del curso, destacada. */
export function IdeaClaveCurso({ modulo, cursoNum }) {
  const texto = modulo?.ideas_clave?.[0]?.texto || primeraFrase(cursoNum);
  if (!texto) return null;
  return (
    <section style={{ background: heroFondo, color: PAPER, borderRadius: 0, padding: '22px 24px', marginBottom: 18, boxShadow: '0 8px 24px rgba(15,29,56,0.22)' }}>
      <div style={{ ...eyebrow, color: GOLD_REF_LT }}>{tx('portal.formacion.compra.idea_clave')}</div>
      <blockquote style={{ margin: '10px 0 0', display: 'flex', gap: 12 }}>
        <span aria-hidden style={{ fontFamily: FONT_SLAB, fontSize: 44, lineHeight: 0.9, color: GOLD_REF_LT }}>“</span>
        <p style={{ fontFamily: FONT_SLAB, fontSize: 21, fontWeight: 600, lineHeight: 1.35, margin: 0 }}>{texto}</p>
      </blockquote>
    </section>
  );
}

// ── En la columna de la izquierda, en el sitio de «Mi perfil»: adquirir el curso ──

/** El bloque de compra de un curso: precio, «Comprar ya», añadir al carrito y la formación completa. */
export function BloqueCompra({ cursoNum, onVerIntro }) {
  const { agregar, eliminar, estaEnCarrito } = useCarrito();
  const id = `curso-${cursoNum}`;
  const curso = cursoPorSlug(id);
  const enCarrito = estaEnCarrito(id);
  return (
    <section style={{ background: heroFondo, color: PAPER, borderRadius: 0, padding: 22, marginBottom: 18, boxShadow: '0 8px 24px rgba(15,29,56,0.22)', display: 'grid', gap: 16 }}>
      <div>
        <div style={{ ...eyebrow, color: GOLD_REF_LT }}>{tx('portal.formacion.compra.no_es_tuyo')}</div>
        <div style={{ fontFamily: FONT_SLAB, fontSize: 22, fontWeight: 700, lineHeight: 1.25, marginTop: 8 }}>
          {tx('portal.formacion.compra.adquiere', { nombre: nombreCursoTraducido(id) ?? curso?.nombre ?? tx('portal.formacion.curso_n', { n: cursoNum }) })}
        </div>
        <div style={{ fontFamily: FONT_BODY, fontSize: 16, opacity: 0.8, marginTop: 6 }}>
          {tx('portal.formacion.compra.acceso_anio')}
        </div>
      </div>
      <div style={{ display: 'flex', alignItems: 'center', gap: 12, flexWrap: 'wrap' }}>
        <strong style={{ fontFamily: FONT_SLAB, fontSize: 30, lineHeight: 1 }}>{euros(precioDe(id))}</strong>
        <div style={{ display: 'flex', gap: 8, marginLeft: 'auto', flexWrap: 'wrap' }}>
          <Link to={`/app/pago?producto=${id}`} style={{ ...botonPrimario, textDecoration: 'none', display: 'inline-flex', alignItems: 'center', fontSize: 16, padding: '12px 22px' }}>
            {tx('portal.formacion.compra.comprar_ya')}
          </Link>
          <button type="button" onClick={() => (enCarrito ? eliminar(id) : agregar(id))}
                  aria-label={enCarrito ? tx('portal.formacion.compra.quitar_carrito') : tx('portal.formacion.compra.anadir_carrito')} title={enCarrito ? tx('portal.formacion.compra.en_carrito') : tx('portal.formacion.compra.anadir_carrito')}
                  style={{ width: 46, height: 46, borderRadius: '50%', display: 'grid', placeItems: 'center', cursor: 'pointer', color: enCarrito ? NAVY : PAPER, background: enCarrito ? GOLD_REF_LT : 'rgba(255,255,255,0.12)', border: `1px solid ${enCarrito ? GOLD_REF_LT : 'rgba(255,255,255,0.4)'}`, position: 'relative' }}>
            <IconoCarrito />
            {enCarrito && <span aria-hidden style={{ position: 'absolute', top: -3, right: -3, width: 16, height: 16, borderRadius: '50%', background: '#fff', color: NAVY, fontSize: 11, fontWeight: 700, display: 'grid', placeItems: 'center' }}>✓</span>}
          </button>
        </div>
      </div>
      <ApartadoFormacionCompleta />
      <div style={{ display: 'flex', justifyContent: 'flex-end', alignItems: 'center', gap: 12, flexWrap: 'wrap' }}>
        {onVerIntro && (
          <button type="button" onClick={onVerIntro} style={{ background: 'none', border: 'none', padding: 0, cursor: 'pointer', fontFamily: FONT_BODY, fontSize: 16, fontWeight: 600, color: PAPER, textDecoration: 'underline' }}>
            {tx('portal.formacion.compra.ver_primer_video')}
          </button>
        )}
      </div>
    </section>
  );
}

/**
 * «O la formación completa»: lo que de verdad interesa vender. Foto de la formación (la misma de la tienda), su
 * texto y el precio de lib/precios.js: 299 €, o 199 € (con el de 299 tachado) si la cuenta tiene la app.
 */
function ApartadoFormacionCompleta() {
  const { t } = useT();
  const session = useSession();
  const { productos } = useLlaves(session?.user?.id ?? null);
  const { precio, antes } = precioFormacion(productos, productoById('formacion')?.precio);
  return (
    <Link to="/app/pago?producto=formacion" className="vl-formacion-completa"
          style={{ display: 'grid', gridTemplateColumns: '96px minmax(0, 1fr)', gap: 16, alignItems: 'center', textDecoration: 'none', color: PAPER,
                   background: 'rgba(255,255,255,0.07)', border: '1px solid rgba(255,255,255,0.16)', borderRadius: RADIO_BLOQUE, padding: 12 }}>
      <img src={imagenFormacion} alt="" width="96" height="96" loading="lazy"
           style={{ width: 96, height: 96, objectFit: 'cover', borderRadius: RADIO_CAMPO, display: 'block' }} />
      <div style={{ minWidth: 0, display: 'grid', gap: 6 }}>
        <div style={{ ...eyebrow, color: GOLD_REF_LT }}>{tx('portal.formacion.compra.o_mejor')}</div>
        <div style={{ fontFamily: FONT_SLAB, fontSize: 19, fontWeight: 700, lineHeight: 1.2 }}>{t('tienda.formacion.nombre')}</div>
        <div style={{ fontFamily: FONT_BODY, fontSize: 16, lineHeight: 1.45, opacity: 0.85 }}>{t('tienda.hero_formacion.texto')}</div>
        <div style={{ display: 'flex', alignItems: 'baseline', gap: 10, flexWrap: 'wrap', marginTop: 2 }}>
          {antes && <s style={{ fontFamily: FONT_BODY, fontSize: 16, opacity: 0.6 }}>{euros(antes)}</s>}
          <strong style={{ fontFamily: FONT_SLAB, fontSize: 24, lineHeight: 1, color: '#fff' }}>{euros(precio)}</strong>
          <span style={{ marginLeft: 'auto', fontFamily: FONT_BODY, fontSize: 16, fontWeight: 600, color: GOLD_REF_LT }}>{tx('portal.formacion.compra.adquirirla')}</span>
        </div>
      </div>
    </Link>
  );
}

/** Candado pequeño para los módulos cerrados de la vista previa. */
export function IconoCandado({ tam = 14 }) {
  return (
    <svg width={tam} height={tam} viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" aria-hidden="true">
      <rect x="5" y="11" width="14" height="10" rx="2" /><path d="M8 11V7a4 4 0 0 1 8 0v4" />
    </svg>
  );
}

// ── Carrito en la cabecera del portal ──

/**
 * Icono del carrito junto a «Mi cuenta». Solo sale si hay algo dentro. La ventana es la misma de la web
 * (tienda/VentanaCarrito.jsx, de D2), con «Finalizar el pedido» hacia el pago de la app.
 */
export function CarritoCabecera() {
  const { items } = useCarrito();
  return (
    <>
      {items.length > 0 && (
        <button type="button" onClick={abrirCarrito} className="vl-boton-cabecera" aria-label={`Carrito: ${items.length} ${items.length === 1 ? 'producto' : 'productos'}`}
                style={botonCabecera}>
          <IconoCarrito />
          <span aria-hidden style={{ position: 'absolute', top: -2, right: -2, minWidth: 18, height: 18, padding: '0 4px', boxSizing: 'border-box', borderRadius: 999, background: GOLD_REF, color: '#fff', fontFamily: FONT_BODY, fontSize: 11, fontWeight: 700, display: 'grid', placeItems: 'center' }}>{items.length}</span>
        </button>
      )}
      <VentanaCarrito destino="/app/pago?desde=carrito" />
    </>
  );
}

// ── Pago dentro de la app: /app/pago ──
// La misma «Finalizar compra» de la tienda de la web (pages/TiendaPago.jsx, de D2), con sus textos (i18n
// tienda.pago.*), adaptada al portal: tarjetas, tipografías y colores de la app, sin el menú de la web.

// Paso del checkout: hecho (relleno con ✓), activo (relleno con su número) o pendiente (contorno).
function NumeroPaso({ n, activo, hecho }) {
  const lleno = activo || hecho;
  return (
    <span aria-hidden="true" style={{
      flex: '0 0 auto', width: 32, height: 32, borderRadius: '50%', display: 'grid', placeItems: 'center',
      fontFamily: FONT_SLAB, fontWeight: 700, fontSize: 15, boxSizing: 'border-box',
      background: lleno ? NAVY : '#fff', color: lleno ? '#fff' : MUTED, border: lleno ? 'none' : `1px solid ${LINE}`,
    }}>{hecho ? (
      <svg width="15" height="15" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2.6" strokeLinecap="round" strokeLinejoin="round"><path d="M5 12.5l4.5 4.5L19 7.5" /></svg>
    ) : n}</span>
  );
}

function CampoPago({ id, etiqueta, valor, onChange, tipo = 'text', autoComplete, nota }) {
  return (
    <div style={{ minWidth: 0 }}>
      <label htmlFor={id} style={{ display: 'block', marginBottom: 8, fontFamily: FONT_BODY, fontWeight: 600, fontSize: 16, color: NAVY }}>{etiqueta}</label>
      <input id={id} type={tipo} value={valor} autoComplete={autoComplete} onChange={(e) => onChange(e.target.value)}
             style={{ width: '100%', boxSizing: 'border-box', fontFamily: FONT_BODY, fontSize: 18, color: NAVY, padding: '13px 16px', borderRadius: RADIO_CAMPO, border: `1px solid ${LINE}`, background: '#fff' }} />
      {nota && <p style={{ ...parrafo, margin: '8px 0 0' }}>{nota}</p>}
    </div>
  );
}

const lista = (v) => (Array.isArray(v) ? v : []);

export function PagoApp() {
  const { t } = useT();
  const [params, setParams] = useSearchParams();
  const { user } = useOutletContext() ?? {};
  const { items, vaciar } = useCarrito();
  const desdeCarrito = params.get('desde') === 'carrito' && items.length > 0;
  const [comprado, setComprado] = useState(null); // tras pagar se congela lo comprado (el carrito se vacía)
  const ids = comprado || (desdeCarrito ? items.map((i) => i.productoId) : [productoById(params.get('producto')) ? params.get('producto') : 'formacion']);
  const session = useSession();
  const { productos } = useLlaves(session?.user?.id ?? null);
  const total = ids.reduce((s, id) => s + precioDe(id, productos), 0);
  const unico = ids.length === 1 ? ids[0] : null;

  // Datos de la cuenta con la que ha entrado (se pueden corregir).
  const [nombre, setNombre] = useState('');
  const [apellidos, setApellidos] = useState('');
  const [email, setEmail] = useState('');
  useEffect(() => {
    if (!user) return;
    setEmail((v) => v || user.email || '');
    setNombre((v) => v || user.user_metadata?.first_name || '');
    setApellidos((v) => v || user.user_metadata?.last_name || '');
  }, [user]);

  // Con sesión (en el portal, siempre) los datos ya están: resumen + lápiz. Paso activo: 0 datos → 1 pago → 2 acceso.
  const [editando, setEditando] = useState(false);
  const pasoActual = comprado ? 2 : (user?.email && !editando ? 1 : 0);

  const sus = ids.find((id) => /^app-(mensual|anual)$/.test(id)); // Suscripción Magna: renovación y paso final propios
  const pasos = lista(t('tienda.pago.pasos'));
  if (sus && pasos.length === 3) pasos[2] = t('tienda.pago.suscripcion.paso_acceso');
  const incluye = lista(t('tienda.empieza_lista'));
  const volver = () => { if (window.history.length > 1) window.history.back(); };

  return (
    <div style={{ width: '100%' }}>
      <style>{`
        .vl-pago-app { display: grid; gap: 20px; align-items: start; }
        @media (min-width: 960px) { .vl-pago-app { grid-template-columns: minmax(0, 7fr) minmax(0, 5fr); gap: 28px; } .vl-pago-resumen { position: sticky; top: 24px; } }
        @media (max-width: 959px) { .vl-pago-resumen { order: -1; } }  /* en móvil, primero qué compras (como en la web) */
        .vl-pago-datos { display: grid; gap: 16px; grid-template-columns: 1fr 1fr; }
        @media (max-width: 640px) { .vl-pago-datos { grid-template-columns: 1fr; } .vl-pago-paso-texto:not(.activo) { display: none; } }
      `}</style>

      <button type="button" onClick={volver} style={{ background: 'none', border: 'none', padding: 0, cursor: 'pointer', fontFamily: FONT_BODY, fontSize: 16, fontWeight: 600, color: GOLD_REF_DK, display: 'inline-flex', alignItems: 'center', gap: 6 }}>
        {tx('portal.formacion.compra.volver')}
      </button>

      <div style={{ display: 'flex', alignItems: 'flex-end', justifyContent: 'space-between', gap: 20, flexWrap: 'wrap', margin: '18px 0 26px' }}>
        <h1 style={{ ...titulo(34), margin: 0 }}>{t('tienda.pago.titulo')}</h1>
        <ol style={{ listStyle: 'none', margin: 0, padding: 0, display: 'flex', alignItems: 'center', gap: 10, flexWrap: 'wrap' }}>
          {pasos.map((p, i) => (
            <li key={p} style={{ display: 'flex', alignItems: 'center', gap: 10 }}>
              {i > 0 && <span aria-hidden="true" style={{ width: 22, height: 1, background: LINE }} />}
              <NumeroPaso n={i + 1} activo={i === pasoActual} hecho={i < pasoActual || (i === 2 && pasoActual === 2)} />
              <span className={`vl-pago-paso-texto${i === pasoActual ? ' activo' : ''}`} style={{ fontFamily: FONT_BODY, fontSize: 16, fontWeight: i === pasoActual ? 600 : 400, color: i <= pasoActual ? NAVY : MUTED }}>{p}</span>
            </li>
          ))}
        </ol>
      </div>

      <div className="vl-pago-app">
        <div style={{ display: 'grid', gap: 20 }}>
          {/* 1 · Tus datos */}
          <section style={{ ...tarjeta }}>
            <div style={{ display: 'flex', alignItems: 'center', gap: 12, marginBottom: 20 }}>
              <NumeroPaso n={1} activo={pasoActual === 0} hecho={pasoActual > 0} />
              <h2 style={{ ...titulo(24), margin: 0 }}>{t('tienda.pago.datos_titulo')}</h2>
            </div>
            {user?.email && !editando ? (
              <DatosCuenta
                email={user.email} nombre={nombre} apellidos={apellidos}
                onEditar={() => setEditando(true)}
                estilos={{
                  fuerte: { fontFamily: FONT_BODY, fontWeight: 600, fontSize: 18, color: NAVY },
                  texto: { ...parrafo, margin: 0 },
                  suave: { ...parrafo, margin: 0, color: MUTED },
                  acento: GOLD_REF_DK, linea: LINE,
                }}
              />
            ) : (<>
            <div className="vl-pago-datos">
              <CampoPago id="pago-nombre" etiqueta={t('tienda.pago.nombre')} valor={nombre} onChange={setNombre} autoComplete="given-name" />
              <CampoPago id="pago-apellidos" etiqueta={t('tienda.pago.apellidos')} valor={apellidos} onChange={setApellidos} autoComplete="family-name" />
              <div style={{ gridColumn: '1 / -1' }}>
                <CampoPago id="pago-email" tipo="email" etiqueta={t('tienda.pago.email')} valor={email} onChange={setEmail} autoComplete="email" nota={t('tienda.pago.email_nota')} />
              </div>
            </div>
            {user?.email && (
              <p style={{ ...parrafo, margin: '18px 0 0', paddingTop: 16, borderTop: `1px solid ${LINE}`, color: NAVY }}>{t('tienda.pago.sesion', { email: user.email })}</p>
            )}
            </>)}
          </section>

          {/* 2 · Pago (pasarela pendiente) */}
          <section style={{ ...tarjeta }}>
            <div style={{ display: 'flex', alignItems: 'center', gap: 12, marginBottom: 20 }}>
              <NumeroPaso n={2} activo={pasoActual === 1} hecho={pasoActual === 2} />
              <h2 style={{ ...titulo(24), margin: 0 }}>{t('tienda.pago.pago_titulo')}</h2>
            </div>
            {/* App: un producto con dos planes (5-dic). Se elige aquí, mensual o anual. */}
            {sus && !comprado && (
              <div style={{ marginBottom: 18 }}>
                <Pildoras etiqueta={t('tienda.pago.suscripcion.eyebrow')} activa={sus} llenar
                  onCambiar={(id) => { const p = new URLSearchParams(params); p.set('producto', id); p.delete('desde'); setParams(p, { replace: true }); }}
                  opciones={['app-mensual', 'app-anual'].map((id) => ({ id, titulo: t(`tienda.pago.suscripcion.plan_${id}`, { precio: euros(precioDe(id, productos)) }) }))} />
              </div>
            )}
            <FormularioPago
              key={ids.join(',')}
              session={session}
              productos={ids}
              precio={euros(total)}
              importe={total}
              nombre={nombre}
              apellidos={apellidos}
              email={email}
              onPagado={() => { setComprado(ids); if (desdeCarrito) vaciar(); }}
            />
            {/* «Pago único, sin suscripción…» no vale para la App (es una suscripción). */}
            {!sus && <p style={{ ...parrafo, margin: '14px 0 0', textAlign: 'center' }}>{t('tienda.pago.garantia')}</p>}
          </section>
        </div>

        {/* Resumen del pedido */}
        <aside className="vl-pago-resumen" style={{ background: heroFondo, color: PAPER, borderRadius: 20, padding: 'clamp(22px,3vw,32px)', boxShadow: '0 8px 24px rgba(15,29,56,0.22)' }}>
          <div style={{ ...eyebrow, color: GOLD_REF_LT }}>{t('tienda.pago.resumen')}</div>
          {unico ? (
            <>
              <div style={{ fontFamily: FONT_SLAB, fontWeight: 700, fontSize: 24, lineHeight: 1.2, margin: '12px 0 4px' }}>{nombreProducto(unico)}</div>
              <div style={{ fontFamily: FONT_BODY, fontSize: 16, opacity: 0.75 }}>{detalleProducto(unico)}</div>
              {/* Renovación: qué pasa si no renuevas (Álvaro, 5-dic). El Plan de crecimiento personal no se pierde. */}
              {unico === 'formacion-renovacion' && (
                <div style={{ marginTop: 18, paddingTop: 16, borderTop: '1px solid rgba(255,255,255,0.16)' }}>
                  <div style={{ fontFamily: FONT_BODY, fontSize: 16, fontWeight: 600, color: GOLD_REF_LT }}>{t('tienda.pago.renovacion.aviso_titulo')}</div>
                  <p style={{ fontFamily: FONT_BODY, fontSize: 16, lineHeight: 1.45, margin: '6px 0 0' }}>{t('tienda.pago.renovacion.aviso')}</p>
                </div>
              )}
              {unico === 'formacion' && (
                <ul style={{ listStyle: 'none', margin: '18px 0 0', padding: 0, display: 'grid', gap: 10 }}>
                  {incluye.map((texto) => (
                    <li key={texto} style={{ display: 'flex', alignItems: 'flex-start', gap: 10, fontFamily: FONT_BODY, fontSize: 16, lineHeight: 1.45 }}>
                      <span aria-hidden style={{ flex: '0 0 auto', width: 22, height: 22, borderRadius: '50%', background: GOLD_REF_LT, color: NAVY, display: 'grid', placeItems: 'center', fontSize: 13, fontWeight: 700 }}>✓</span>
                      <span>{texto}</span>
                    </li>
                  ))}
                </ul>
              )}
            </>
          ) : (
            <ul style={{ listStyle: 'none', margin: '14px 0 0', padding: 0, display: 'grid', gap: 10 }}>
              {ids.map((id) => (
                <li key={id} style={{ display: 'flex', justifyContent: 'space-between', gap: 14, fontFamily: FONT_BODY, fontSize: 16 }}>
                  <span>{nombreProducto(id)}</span>
                  <strong style={{ whiteSpace: 'nowrap' }}>{euros(precioDe(id, productos))}</strong>
                </li>
              ))}
            </ul>
          )}
          <div style={{ display: 'flex', alignItems: 'baseline', justifyContent: 'space-between', gap: 14, marginTop: 22, paddingTop: 18, borderTop: '1px solid rgba(255,255,255,0.16)' }}>
            <span style={{ fontFamily: FONT_BODY, fontSize: 17 }}>{t('tienda.pago.total')}</span>
            <strong style={{ fontFamily: FONT_SLAB, fontSize: 'clamp(36px,4vw,48px)', lineHeight: 1 }}>{euros(total)}</strong>
          </div>
          <div style={{ marginTop: 8, textAlign: 'right', fontFamily: FONT_BODY, fontSize: 16, opacity: 0.8 }}>{sus ? t(`tienda.pago.suscripcion.renueva_${sus}`) : unico === 'formacion-renovacion' ? t('tienda.pago.renovacion.renueva') : t('tienda.empieza_pago')}</div>
        </aside>
      </div>
    </div>
  );
}
