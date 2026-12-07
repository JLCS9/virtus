// Perfil → «Pagos y suscripciones» (24-nov-2026; ampliado el 4-dic). Todo lo relacionado con lo que paga la persona:
//   · Tus datos de facturación: si quiere factura, a nombre de quién (particular o empresa), NIF/DNI, correo y
//     dirección (tabla datos_facturacion). Particular y empresa guardan datos DISTINTOS (datos_por_tipo): al cambiar
//     de tipo se ven los de ese tipo, o vacío si nunca se rellenaron. Las columnas sueltas son las del tipo elegido.
//   · Método de pago: las tarjetas viven en Stripe, nunca aquí. Se ven (marca, últimos 4, caducidad), se añaden,
//     se borran y se elige la predeterminada con /api/pago/tarjetas*.
//   · Suscripciones activas: la de la app («Suscripción Virtus»), con próxima renovación, importe y sus pagos.
//   · Historial de pagos (tienda_pagos), con el icono de la factura si la hay; y pedidos (tienda_pedidos).
//   · Facturas: las emite la BD al cobrar, desde el día en que se marca «Quiero factura» (sin IVA: formación).
//     SQL: supabase-migraciones/20261204_facturas_automaticas.sql. Se ven en pantalla (Factura) y se imprimen.
// SQL previo: 20261124_carritos_y_facturacion.sql y 20261123_tienda_backoffice.sql. Si faltan tablas, se enseña vacío.
import { useEffect, useRef, useState } from 'react';
import { useT, LocalLink as Link } from '../../i18n';
import { useLlaves } from '../../account/useLlaves';
import EtiquetaVence, { useVenceFormacion } from '../../formacion/EtiquetaVence';
import { diasHasta, puedeRenovar } from '../../lib/vencimiento';
import { supabase } from '../../account/supabase';
import { useDatos } from '../../account/useDatos';
import { nombreProducto } from '../../formacion/compraEnApp';
import { cargarStripe } from '../../tienda/FormularioPago';
import { EMISOR_FACTURAS } from '../../tienda/emisor';
import { agruparPedidos } from '../../lib/pedidos';
import {
  BEIGE, ERROR_DK, FONT_BODY, FONT_SLAB, GOLD_REF_DK, LINE, MUTED, NAVY, RADIO_CAMPO, SUCCESS_DK,
  botonContorno, botonPrimario, botonSobreClaro, eyebrow, parrafo, tarjeta, titulo,
  LOCALES_FECHA,
} from '../tokens';

const LOCALE = LOCALES_FECHA;
const euros = (n, moneda = 'EUR', lang = 'es') => new Intl.NumberFormat(LOCALE[lang] ?? 'es-ES', { style: 'currency', currency: moneda || 'EUR' }).format(Number(n) || 0);
const fecha = (iso, lang = 'es') => (iso ? new Date(iso).toLocaleDateString(LOCALE[lang] ?? 'es-ES', { day: 'numeric', month: 'short', year: 'numeric' }) : '—');
const fechaCorta = (iso) => (iso ? new Date(iso).toLocaleDateString('es-ES', { day: '2-digit', month: '2-digit', year: 'numeric' }) : '—');

// Estado → color; el texto sale de i18n (portal.cuenta.pagos.estado.*).
const COLOR_ESTADO = { pagado: SUCCESS_DK, pendiente: GOLD_REF_DK, fallido: ERROR_DK, reembolsado: MUTED, cancelado: MUTED };

// Productos que son la suscripción de la app.
const ES_SUSCRIPCION = (producto) => /^app-|^completo$/.test(String(producto || ''));

async function tokenSesion() {
  const { data } = await supabase.auth.getSession();
  return data?.session?.access_token || null;
}

async function api(ruta, body) {
  const token = await tokenSesion();
  if (!token) throw new Error('sin_sesion');
  const r = await fetch(ruta, {
    method: body === undefined ? 'GET' : 'POST',
    headers: { Authorization: `Bearer ${token}`, ...(body === undefined ? {} : { 'Content-Type': 'application/json' }) },
    body: body === undefined ? undefined : JSON.stringify(body),
  });
  const json = await r.json().catch(() => ({}));
  if (!r.ok) throw new Error(json.error || 'servidor');
  return json;
}

async function leerTarjetas() {
  try { return (await api('/api/pago/tarjetas')).tarjetas ?? []; } catch { return []; }
}

async function leerIntentos() {
  try { return (await api('/api/pago/intentos')).intentos ?? []; } catch { return []; }
}

async function leerTodo() {
  if (!supabase) return { datos: null, pagos: [], pedidos: [], facturas: [], tarjetas: [], accesos: [], precios: {}, intentos: [], baja: null };
  const [d, pa, pe, ac, cat, tj, it, bj] = await Promise.all([
    supabase.from('datos_facturacion').select('*').maybeSingle(),
    supabase.from('tienda_pagos').select('id, pedido_id, concepto, importe, moneda, estado, metodo, pasarela_ref, periodo_inicio, periodo_fin, cobrado_en').order('cobrado_en', { ascending: false }),
    supabase.from('tienda_pedidos').select('id, numero, producto_id, periodo, importe, moneda, estado, creado_en, pagado_en').order('creado_en', { ascending: false }),
    supabase.from('accesos').select('id, producto, desde, hasta, origen, revocado_en').eq('producto', 'app').is('revocado_en', null),
    supabase.rpc('catalogo_publico'),
    leerTarjetas(),
    leerIntentos(),
    // Baja pedida (20261205_baja_suscripcion_y_no_repetir_compra.sql). Sin la tabla aún, como si no hubiera.
    supabase.from('suscripcion_bajas').select('creado_en, acceso_hasta, motivo').is('anulada_en', null).maybeSingle(),
  ]);
  // App = un producto ('app') con su periodo (5-dic): aquí se enseña como el plan de siempre (mensual / anual).
  const pedidos = (pe.data ?? []).map((p) => (p.producto_id === 'app' ? { ...p, producto_id: p.periodo === 'anio' ? 'app-anual' : 'app-mensual' } : p));
  const ids = pedidos.map((p) => p.id);
  const fa = ids.length ? await supabase.from('tienda_facturas').select('*').in('pedido_id', ids) : { data: [] };
  const precios = Object.fromEntries((cat.data ?? []).map((p) => [p.id, p]));
  return {
    datos: d.data ?? null, pagos: pa.data ?? [], pedidos, facturas: fa.data ?? [], tarjetas: tj,
    accesos: ac.data ?? [], precios, intentos: it, baja: bj.data ?? null, sinTablas: Boolean(d.error && pa.error),
  };
}

const MARCAS = { visa: 'Visa', mastercard: 'Mastercard', amex: 'American Express', discover: 'Discover', diners: 'Diners', jcb: 'JCB', unionpay: 'UnionPay' };

function Etiqueta({ texto, color }) {
  return <span style={{ fontFamily: FONT_BODY, fontSize: 13, fontWeight: 700, color, background: `${color}14`, padding: '3px 10px', borderRadius: 999, whiteSpace: 'nowrap' }}>{texto}</span>;
}

function Vacio({ children }) {
  return <p style={{ ...parrafo, margin: 0, padding: '14px 16px', background: BEIGE, borderRadius: RADIO_CAMPO }}>{children}</p>;
}

const IconoTarjeta = () => (
  <span aria-hidden style={{ flex: '0 0 auto', width: 46, height: 46, borderRadius: 12, background: BEIGE, display: 'grid', placeItems: 'center', color: NAVY }}>
    <svg width="24" height="24" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="1.8" strokeLinecap="round" strokeLinejoin="round"><rect x="2" y="5" width="20" height="14" rx="2.5" /><path d="M2 10h20M6 15h4" /></svg>
  </span>
);

const botonTexto = { fontFamily: FONT_BODY, fontSize: 14, fontWeight: 600, color: NAVY, background: 'none', border: 'none', padding: '6px 4px', cursor: 'pointer', textDecoration: 'underline', textUnderlineOffset: 3 };

// ── Datos de facturación ─────────────────────────────────────────────────────────────────────────────────────

function CampoFact({ label, value, onChange, placeholder, ancho = false, tipo = 'text' }) {
  return (
    <label className={ancho ? 'vl-fact-ancho' : undefined} style={{ display: 'flex', flexDirection: 'column', gap: 6, minWidth: 0 }}>
      <span style={{ fontFamily: FONT_BODY, fontSize: 14, color: NAVY, fontWeight: 600 }}>{label}</span>
      <input type={tipo} value={value ?? ''} onChange={(e) => onChange(e.target.value)} placeholder={placeholder}
             style={{ fontFamily: FONT_BODY, fontSize: 16, padding: '11px 14px', border: `1px solid ${LINE}`, borderRadius: RADIO_CAMPO, background: '#fff', width: '100%', boxSizing: 'border-box' }} />
    </label>
  );
}

const CAMPOS = ['nombre', 'nif', 'email', 'direccion', 'codigo_postal', 'ciudad', 'provincia', 'pais'];
// Con «Quiero factura», la factura no puede salir sin estos datos.
const OBLIGATORIOS = ['nombre', 'nif', 'direccion', 'codigo_postal', 'ciudad', 'pais'];
export const faltanDatosFactura = (f) => OBLIGATORIOS.filter((k) => !String(f?.[k] ?? '').trim());
const CAMPOS_VACIOS = { nombre: '', nif: '', email: '', direccion: '', codigo_postal: '', ciudad: '', provincia: '', pais: 'España' };

// Datos de cada tipo: los de datos_por_tipo; si no hay (antes de la migración), los sueltos cuentan para su tipo.
function borradoresDe(datos) {
  const porTipo = datos?.datos_por_tipo ?? {};
  const sueltos = Object.fromEntries(CAMPOS.map((k) => [k, datos?.[k] ?? '']));
  const de = (tipo) => ({
    ...CAMPOS_VACIOS,
    ...(porTipo[tipo] ?? (datos && (datos.tipo ?? 'particular') === tipo ? sueltos : {})),
  });
  return { particular: de('particular'), empresa: de('empresa') };
}

function DatosFacturacion({ userId, datos, onGuardado }) {
  const { t } = useT(); const c = (k) => t('portal.cuenta.pagos.' + k);
  const [quiere, setQuiere] = useState(Boolean(datos?.quiere_factura));
  const [tipo, setTipo] = useState(datos?.tipo ?? 'particular');
  const [borradores, setBorradores] = useState(() => borradoresDe(datos));
  const [estado, setEstado] = useState(null); // null | 'guardando' | 'ok' | 'error'
  useEffect(() => {
    setQuiere(Boolean(datos?.quiere_factura)); setTipo(datos?.tipo ?? 'particular'); setBorradores(borradoresDe(datos));
  }, [datos]);
  const f = borradores[tipo];
  const poner = (k) => (v) => { setBorradores((b) => ({ ...b, [tipo]: { ...b[tipo], [k]: v } })); setEstado(null); };
  const limpio = (o) => Object.fromEntries(CAMPOS.map((k) => [k, typeof o[k] === 'string' ? o[k].trim() || null : o[k] ?? null]));

  async function guardar(e) {
    e.preventDefault();
    if (quiere && faltanDatosFactura(borradores[tipo]).length) { setEstado('faltan'); return; }
    setEstado('guardando');
    const porTipo = { ...(datos?.datos_por_tipo ?? {}), [tipo]: limpio(borradores[tipo]) };
    const fila = { user_id: userId, quiere_factura: quiere, tipo, ...limpio(borradores[tipo]), datos_por_tipo: porTipo, actualizado_en: new Date().toISOString() };
    let { error } = await supabase.from('datos_facturacion').upsert(fila, { onConflict: 'user_id' });
    if (error && /datos_por_tipo/.test(error.message || '')) {
      // Migración del 4-dic aún sin aplicar: se guarda solo el tipo elegido.
      const { datos_por_tipo: _omit, ...sin } = fila;
      ({ error } = await supabase.from('datos_facturacion').upsert(sin, { onConflict: 'user_id' }));
    }
    setEstado(error ? 'error' : 'ok');
    if (!error) onGuardado();
  }
  const empresa = tipo === 'empresa';
  return (
    <section style={{ ...tarjeta }}>
      <div style={eyebrow}>{c('datos_eyebrow')}</div>
      <h2 style={{ ...titulo(22), margin: '8px 0 4px' }}>{c('datos_titulo')}</h2>
      <p style={{ ...parrafo, margin: '0 0 16px' }}>{c('datos_texto')}</p>
      <form onSubmit={guardar} style={{ display: 'grid', gap: 16 }}>
        <label style={{ display: 'flex', alignItems: 'center', gap: 10, fontFamily: FONT_BODY, fontSize: 16, color: NAVY, cursor: 'pointer' }}>
          <input type="checkbox" checked={quiere} onChange={(e) => { setQuiere(e.target.checked); setEstado(null); }} style={{ width: 20, height: 20 }} />
          {c('quiero_factura')}
        </label>
        {quiere && <p style={{ ...parrafo, margin: '-8px 0 0', fontSize: 15, color: MUTED }}>{c('factura_desde_aviso')}</p>}
        <div role="radiogroup" aria-label={c('tipo')} style={{ display: 'flex', gap: 8 }}>
          {[['particular', c('particular')], ['empresa', c('empresa')]].map(([v, txt]) => (
            <button key={v} type="button" role="radio" aria-checked={tipo === v} onClick={() => { setTipo(v); setEstado(null); }}
                    style={{ fontFamily: FONT_BODY, fontSize: 15, fontWeight: tipo === v ? 700 : 500, color: NAVY, background: tipo === v ? 'rgba(165,139,38,0.14)' : '#fff', border: `1px solid ${tipo === v ? 'rgba(165,139,38,0.45)' : LINE}`, borderRadius: 999, padding: '8px 16px', cursor: 'pointer' }}>{txt}</button>
          ))}
        </div>
        {/* Escritorio: 4 columnas (nombre y dirección ocupan dos). Tableta: 2. Móvil: 1. */}
        <style>{`.vl-fact-campos { display: grid; gap: 14px; grid-template-columns: 1fr; }
          @media (min-width: 640px) { .vl-fact-campos { grid-template-columns: repeat(2, minmax(0, 1fr)); } .vl-fact-ancho { grid-column: 1 / -1; } }
          @media (min-width: 1100px) { .vl-fact-campos { grid-template-columns: repeat(4, minmax(0, 1fr)); } .vl-fact-ancho { grid-column: span 2; } }`}</style>
        <div className="vl-fact-campos" key={tipo}>
          <CampoFact label={empresa ? c('razon_social') : c('nombre')} value={f.nombre} onChange={poner('nombre')} ancho />
          <CampoFact label={empresa ? c('nif_empresa') : c('nif')} value={f.nif} onChange={poner('nif')} />
          <CampoFact label={c('correo')} tipo="email" value={f.email} onChange={poner('email')} placeholder={c('correo_ph')} />
          <CampoFact label={c('direccion')} value={f.direccion} onChange={poner('direccion')} ancho />
          <CampoFact label={c('cp')} value={f.codigo_postal} onChange={poner('codigo_postal')} />
          <CampoFact label={c('ciudad')} value={f.ciudad} onChange={poner('ciudad')} />
          <CampoFact label={c('provincia')} value={f.provincia} onChange={poner('provincia')} />
          <CampoFact label={c('pais')} value={f.pais} onChange={poner('pais')} />
        </div>
        <div style={{ display: 'flex', alignItems: 'center', gap: 14, flexWrap: 'wrap' }}>
          <button type="submit" disabled={estado === 'guardando'} style={{ ...botonSobreClaro }}>{estado === 'guardando' ? t('portal.cuenta.guardando') : c('guardar')}</button>
          {estado === 'ok' && <span style={{ fontFamily: FONT_BODY, fontSize: 15, color: SUCCESS_DK }}>{c('guardado')}</span>}
          {estado === 'faltan' && <span role="alert" style={{ fontFamily: FONT_BODY, fontSize: 15, color: ERROR_DK }}>{c('faltan_datos_factura')}</span>}
          {estado === 'error' && <span style={{ fontFamily: FONT_BODY, fontSize: 15, color: ERROR_DK }}>{t('portal.cuenta.config.error_guardar')}</span>}
        </div>
      </form>
    </section>
  );
}

// ── Método de pago ───────────────────────────────────────────────────────────────────────────────────────────

// Añadir tarjeta sin pagar: SetupIntent + formulario de Stripe en la misma página.
function NuevaTarjeta({ onHecho, onCancelar }) {
  const { t, lang } = useT(); const c = (k) => t('portal.cuenta.pagos.' + k);
  const caja = useRef(null);
  const ref = useRef({});
  const [estado, setEstado] = useState('preparando'); // preparando | listo | guardando | error
  const [error, setError] = useState('');
  useEffect(() => {
    let vivo = true;
    (async () => {
      try {
        const [{ publishableKey }, { clientSecret }] = await Promise.all([
          fetch('/api/pago/config').then((r) => r.json()),
          api('/api/pago/tarjetas/nueva', {}),
        ]);
        const Stripe = await cargarStripe();
        if (!vivo) return;
        const stripe = Stripe(publishableKey, { locale: lang });
        const elements = stripe.elements({
          clientSecret,
          appearance: { theme: 'stripe', variables: { colorPrimary: NAVY, fontFamily: 'Roboto, system-ui, sans-serif', fontSizeBase: '16px', borderRadius: '12px' } },
        });
        const pe = elements.create('payment', { layout: 'tabs' });
        pe.mount(caja.current);
        pe.on('ready', () => vivo && setEstado('listo'));
        ref.current = { stripe, elements, pe };
      } catch { if (vivo) setEstado('error'); }
    })();
    return () => { vivo = false; ref.current.pe?.destroy(); };
  }, [lang]);

  async function guardar() {
    setEstado('guardando'); setError('');
    const { stripe, elements } = ref.current;
    const { error: fallo } = await stripe.confirmSetup({ elements, redirect: 'if_required', confirmParams: { return_url: window.location.href } });
    if (fallo) { setError(fallo.message || c('tarjeta_error')); setEstado('listo'); return; }
    onHecho();
  }
  return (
    <div style={{ marginTop: 16, padding: 18, border: `1px solid ${LINE}`, borderRadius: RADIO_CAMPO, display: 'grid', gap: 14 }}>
      <strong style={{ fontFamily: FONT_SLAB, fontSize: 17, color: NAVY }}>{c('tarjeta_nueva_titulo')}</strong>
      {estado === 'preparando' && <p style={{ ...parrafo, margin: 0 }}>{t('portal.cuenta.cargando')}</p>}
      {estado === 'error' && <p role="alert" style={{ ...parrafo, margin: 0, color: ERROR_DK }}>{c('tarjeta_error')}</p>}
      <div ref={caja} />
      {error && <p role="alert" style={{ ...parrafo, margin: 0, color: ERROR_DK }}>{error}</p>}
      <div style={{ display: 'flex', gap: 10, flexWrap: 'wrap' }}>
        <button type="button" onClick={guardar} disabled={estado !== 'listo'} style={{ ...botonSobreClaro, opacity: estado === 'listo' ? 1 : 0.5 }}>
          {estado === 'guardando' ? t('portal.cuenta.guardando') : c('tarjeta_guardar')}
        </button>
        <button type="button" onClick={onCancelar} style={{ ...botonContorno }}>{c('cancelar')}</button>
      </div>
    </div>
  );
}

function MetodoPago({ pagos, tarjetas: inicial = [] }) {
  const { t, lang } = useT(); const c = (k, v) => t('portal.cuenta.pagos.' + k, v);
  const [tarjetas, setTarjetas] = useState(inicial);
  const [anadiendo, setAnadiendo] = useState(false);
  const [confirmar, setConfirmar] = useState(null); // id de la tarjeta a borrar
  const [ocupado, setOcupado] = useState(null);
  const [error, setError] = useState('');
  useEffect(() => { setTarjetas(inicial); }, [inicial]);
  const ultimo = pagos.find((p) => p.metodo);

  async function cambiar(ruta, id) {
    setOcupado(id); setError('');
    try { setTarjetas((await api(ruta, { id })).tarjetas ?? []); setConfirmar(null); } catch { setError(c('tarjeta_error')); }
    setOcupado(null);
  }

  return (
    <section id="vl-metodo-pago" style={{ ...tarjeta }}>
      <div style={{ display: 'flex', alignItems: 'center', justifyContent: 'space-between', gap: 12, flexWrap: 'wrap' }}>
        <div style={eyebrow}>{c('metodo')}</div>
        {!anadiendo && (
          <button type="button" onClick={() => setAnadiendo(true)} style={{ ...botonContorno, padding: '8px 16px', fontSize: 14 }}>
            + {c('tarjeta_anadir')}
          </button>
        )}
      </div>
      {tarjetas.length ? (
        <ul style={{ listStyle: 'none', margin: '12px 0 0', padding: 0 }}>
          {tarjetas.map((tj, i) => (
            <li key={tj.id} style={{ display: 'flex', alignItems: 'center', gap: 14, padding: '12px 0', borderTop: i ? `1px solid ${LINE}` : 'none', flexWrap: 'wrap' }}>
              <IconoTarjeta />
              <div style={{ flex: 1, minWidth: 180 }}>
                <div style={{ display: 'flex', alignItems: 'center', gap: 10, flexWrap: 'wrap' }}>
                  <strong style={{ fontFamily: FONT_SLAB, fontSize: 18, color: NAVY }}>{c('metodo_tarjeta', { marca: MARCAS[tj.marca] ?? tj.marca, ultimos: tj.ultimos })}</strong>
                  {tj.predeterminada && <Etiqueta texto={c('tarjeta_predeterminada')} color={SUCCESS_DK} />}
                </div>
                <p style={{ ...parrafo, margin: '2px 0 0' }}>{c('metodo_caduca', { fecha: `${String(tj.mes).padStart(2, '0')}/${String(tj.anio).slice(-2)}` })}</p>
              </div>
              {confirmar === tj.id ? (
                <span style={{ display: 'flex', alignItems: 'center', gap: 8, flexWrap: 'wrap' }}>
                  <span style={{ fontFamily: FONT_BODY, fontSize: 14, color: NAVY }}>{c('tarjeta_confirmar')}</span>
                  <button type="button" disabled={ocupado === tj.id} onClick={() => cambiar('/api/pago/tarjetas/borrar', tj.id)} style={{ ...botonTexto, color: ERROR_DK }}>{c('tarjeta_si_eliminar')}</button>
                  <button type="button" onClick={() => setConfirmar(null)} style={botonTexto}>{c('cancelar')}</button>
                </span>
              ) : (
                <span style={{ display: 'flex', gap: 6 }}>
                  {!tj.predeterminada && (
                    <button type="button" disabled={ocupado === tj.id} onClick={() => cambiar('/api/pago/tarjetas/predeterminada', tj.id)} style={botonTexto}>{c('tarjeta_hacer_predeterminada')}</button>
                  )}
                  <button type="button" onClick={() => setConfirmar(tj.id)} style={{ ...botonTexto, color: MUTED }}>{c('tarjeta_eliminar')}</button>
                </span>
              )}
            </li>
          ))}
        </ul>
      ) : !anadiendo && (
        <div style={{ display: 'flex', alignItems: 'center', gap: 14, marginTop: 12 }}>
          <IconoTarjeta />
          {ultimo ? (
            <div>
              <strong style={{ fontFamily: FONT_SLAB, fontSize: 18, color: NAVY }}>{ultimo.metodo}</strong>
              <p style={{ ...parrafo, margin: '2px 0 0' }}>{c('metodo_ultimo', { fecha: fecha(ultimo.cobrado_en, lang) })}</p>
            </div>
          ) : (
            <p style={{ ...parrafo, margin: 0 }}>{c('metodo_vacio')}</p>
          )}
        </div>
      )}
      {error && <p role="alert" style={{ ...parrafo, margin: '10px 0 0', color: ERROR_DK }}>{error}</p>}
      {anadiendo && (
        <NuevaTarjeta
          onCancelar={() => setAnadiendo(false)}
          onHecho={async () => { setAnadiendo(false); setTarjetas(await leerTarjetas()); }}
        />
      )}
    </section>
  );
}

// ── Suscripciones activas ────────────────────────────────────────────────────────────────────────────────────

// Tras darse de baja: aviso muy claro de que NO se renueva (la suscripción sigue activa hasta esa fecha) y la opción
// de reactivarla (Álvaro, 5-dic). Reactivar anula la baja y vuelve a activar la renovación en Stripe.
async function llamarPago(ruta, cuerpo) {
  const { data } = await supabase.auth.getSession();
  return fetch(ruta, {
    method: 'POST',
    headers: { 'Content-Type': 'application/json', Authorization: `Bearer ${data?.session?.access_token || ''}` },
    body: JSON.stringify(cuerpo || {}),
  }).catch(() => null);
}

export function AvisoNoRenueva({ baja, onReactivada, compacto = false }) {
  const { t, lang } = useT(); const c = (k, v) => t('portal.cuenta.pagos.baja.' + k, v);
  const [estado, setEstado] = useState(null); // null | 'enviando' | 'error'
  async function reactivar() {
    setEstado('enviando');
    const r = await llamarPago('/api/pago/suscripcion/reactivar');
    if (!r?.ok) { setEstado('error'); return; }
    setEstado(null); onReactivada?.();
  }
  // Impago (Álvaro, 7-dic): 'impago_gracia' = no se pudo cobrar y tiene una semana para cambiar la tarjeta;
  // 'impago' = pasada la semana, Stripe canceló la suscripción. Ninguna de las dos se «reactiva».
  const tipo = baja.motivo === 'impago_gracia' ? 'gracia' : baja.motivo === 'impago' ? 'impago' : null;
  const vf = { fecha: baja.acceso_hasta ? fecha(baja.acceso_hasta, lang) : '' };
  const titulo = tipo ? c(`${tipo}_titulo`) : c('no_renueva_titulo');
  const texto = tipo ? c(`${tipo}_texto`, vf)
    : baja.acceso_hasta ? c('no_renueva_texto', vf) : c('no_renueva_sin_fecha');
  const accion = tipo === 'gracia'
    ? <a href="#vl-metodo-pago" style={{ ...botonSobreClaro, alignSelf: 'center', textDecoration: 'none' }}>{c('gracia_boton')}</a>
    : tipo === 'impago'
      ? <Link to="/app/pago?producto=app-mensual" style={{ ...botonSobreClaro, alignSelf: 'center', textDecoration: 'none' }}>{c('impago_boton')}</Link>
      : (
        <button type="button" onClick={reactivar} disabled={estado === 'enviando'} style={{ ...botonContorno, alignSelf: 'center' }}>
          {estado === 'enviando' ? c('reactivando') : c('reactivar')}
        </button>
      );
  return (
    <div role="status" style={{ display: 'flex', gap: 14, alignItems: 'flex-start', flexWrap: 'wrap', marginTop: compacto ? 0 : 12, padding: '16px 18px',
                                 borderRadius: RADIO_CAMPO, background: '#fdf6e7', border: `1px solid ${GOLD_REF_DK}` }}>
      <svg width="22" height="22" viewBox="0 0 24 24" fill="none" stroke={GOLD_REF_DK} strokeWidth="2" strokeLinecap="round" aria-hidden style={{ flex: '0 0 auto', marginTop: 2 }}>
        <circle cx="12" cy="12" r="9" /><path d="M12 7.5v5M12 16.2v.01" />
      </svg>
      <div style={{ flex: '1 1 260px', minWidth: 0 }}>
        <strong style={{ display: 'block', fontFamily: FONT_BODY, fontSize: 17, color: NAVY }}>{titulo}</strong>
        <p style={{ ...parrafo, margin: '4px 0 0' }}>{texto}</p>
        {estado === 'error' && <p role="alert" style={{ ...parrafo, margin: '6px 0 0', color: ERROR_DK }}>{c('reactivar_error')}</p>}
      </div>
      {accion}
    </div>
  );
}

const MOTIVOS_BAJA = ['precio', 'no_uso', 'contenido', 'tecnico', 'temporal', 'otro'];

function VentanaBaja({ hasta, onCerrar, onHecha }) {
  const { t, lang } = useT(); const c = (k, v) => t('portal.cuenta.pagos.baja.' + k, v);
  const [motivo, setMotivo] = useState('');
  const [detalle, setDetalle] = useState('');
  const [estado, setEstado] = useState(null); // null | 'enviando' | 'error'
  useEffect(() => {
    const esc = (e) => e.key === 'Escape' && onCerrar();
    window.addEventListener('keydown', esc);
    return () => window.removeEventListener('keydown', esc);
  }, [onCerrar]);
  async function confirmar() {
    if (!motivo) return;
    setEstado('enviando');
    // El servidor guarda el motivo (Admin › Bajas) y cancela la renovación en Stripe.
    const r = await llamarPago('/api/pago/suscripcion/baja', { motivo, detalle: detalle.trim() || null });
    if (!r?.ok) { setEstado('error'); return; }
    onHecha();
  }
  return (
    <div role="dialog" aria-modal="true" aria-labelledby="vl-baja-titulo" onClick={onCerrar}
         style={{ position: 'fixed', inset: 0, zIndex: 1000, background: 'rgba(15,29,56,0.45)', display: 'grid', placeItems: 'center', padding: 16 }}>
      <div onClick={(e) => e.stopPropagation()} style={{ ...tarjeta, width: 'min(520px, 100%)', maxHeight: '90vh', overflow: 'auto', boxSizing: 'border-box' }}>
        <h2 id="vl-baja-titulo" style={{ ...titulo(22), margin: 0 }}>{c('titulo')}</h2>
        <p style={{ ...parrafo, margin: '8px 0 16px' }}>{hasta ? c('texto_hasta', { fecha: fecha(hasta, lang) }) : c('texto')}</p>
        <fieldset style={{ border: 'none', margin: 0, padding: 0, display: 'grid', gap: 8 }}>
          <legend style={{ fontFamily: FONT_BODY, fontSize: 16, fontWeight: 700, color: NAVY, marginBottom: 8 }}>{c('pregunta')}</legend>
          {MOTIVOS_BAJA.map((m) => (
            <label key={m} style={{ display: 'flex', alignItems: 'center', gap: 12, padding: '12px 14px', borderRadius: RADIO_CAMPO, cursor: 'pointer',
                                     border: `1px solid ${motivo === m ? NAVY : LINE}`, background: motivo === m ? BEIGE : '#fff', fontFamily: FONT_BODY, fontSize: 16, color: NAVY }}>
              <input type="radio" name="motivo-baja" value={m} checked={motivo === m} onChange={() => setMotivo(m)} style={{ width: 18, height: 18, accentColor: NAVY }} />
              {c('motivo.' + m)}
            </label>
          ))}
        </fieldset>
        <label style={{ display: 'grid', gap: 6, marginTop: 14 }}>
          <span style={{ fontFamily: FONT_BODY, fontSize: 15, fontWeight: 600, color: NAVY }}>{c('detalle')}</span>
          <textarea value={detalle} onChange={(e) => setDetalle(e.target.value)} rows={3} maxLength={1000}
                    style={{ fontFamily: FONT_BODY, fontSize: 16, padding: '11px 14px', border: `1px solid ${LINE}`, borderRadius: RADIO_CAMPO, resize: 'vertical' }} />
        </label>
        {estado === 'error' && <p role="alert" style={{ ...parrafo, margin: '12px 0 0', color: ERROR_DK }}>{c('error')}</p>}
        <div style={{ display: 'flex', gap: 10, flexWrap: 'wrap', marginTop: 18 }}>
          <button type="button" onClick={onCerrar} style={{ ...botonSobreClaro }}>{c('mantener')}</button>
          <button type="button" onClick={confirmar} disabled={!motivo || estado === 'enviando'}
                  style={{ ...botonContorno, color: ERROR_DK, opacity: motivo ? 1 : 0.5 }}>
            {estado === 'enviando' ? t('portal.cuenta.guardando') : c('confirmar')}
          </button>
        </div>
      </div>
    </div>
  );
}

function Suscripciones({ accesos, pedidos, pagos, precios, facturas, onFactura, baja, onBaja }) {
  const { t, lang } = useT(); const c = (k, v) => t('portal.cuenta.pagos.' + k, v);
  const [pidiendoBaja, setPidiendoBaja] = useState(false);
  const acceso = accesos[0];
  const idsSus = new Set(pedidos.filter((p) => ES_SUSCRIPCION(p.producto_id)).map((p) => p.id));
  const pagosSus = pagos.filter((p) => idsSus.has(p.pedido_id));
  const ultimoPedido = pedidos.find((p) => ES_SUSCRIPCION(p.producto_id) && p.estado === 'pagado');
  const producto = ultimoPedido ? precios[ultimoPedido.producto_id] : null;
  const importe = pagosSus[0]?.importe ?? producto?.precio ?? null;
  const anual = ultimoPedido?.producto_id === 'app-anual';
  const periodo = anual ? c('sus_por_anio') : c('sus_por_mes');
  // Plan contratado, bien visible (Álvaro, 5-dic): «Suscripción Magna · anual» y, en el anual, su equivalente al mes.
  const nombrePlan = ultimoPedido ? t(`tienda.pago.suscripcion.${ultimoPedido.producto_id}`) : c('sus_virtus');
  const renovacion = pagosSus[0]?.periodo_fin ?? acceso?.hasta ?? null;
  return (
    <section style={{ ...tarjeta }}>
      <div style={eyebrow}>{c('suscripciones')}</div>
      <h2 style={{ ...titulo(22), margin: '8px 0 14px' }}>{c('suscripciones_activas')}</h2>
      {!acceso ? <Vacio>{c('sus_vacio')}</Vacio> : (
        <>
          <div style={{ display: 'flex', alignItems: 'center', gap: 14, flexWrap: 'wrap', padding: '14px 16px', background: BEIGE, borderRadius: RADIO_CAMPO }}>
            <div style={{ flex: 1, minWidth: 200 }}>
              <div style={{ display: 'flex', alignItems: 'center', gap: 10, flexWrap: 'wrap' }}>
                <strong style={{ fontFamily: FONT_SLAB, fontSize: 18, color: NAVY }}>{nombrePlan}</strong>
                <Etiqueta texto={c('sus_activa')} color={SUCCESS_DK} />
              </div>
              <p style={{ ...parrafo, margin: '4px 0 0' }}>
                {baja?.motivo === 'impago_gracia' ? c('baja.gracia_linea', { fecha: fecha(baja.acceso_hasta, lang) })
                  : baja?.motivo === 'impago' ? c('baja.impago_linea')
                  : baja
                  ? (baja.acceso_hasta ? c('baja.acceso_hasta', { fecha: fecha(baja.acceso_hasta, lang) }) : c('baja.sin_fecha'))
                  : renovacion ? c(anual ? 'sus_renovacion_anual' : ultimoPedido ? 'sus_renovacion_mensual' : 'sus_renovacion', { fecha: fecha(renovacion, lang) }) : c('sus_sin_fin')}
              </p>
            </div>
            <div style={{ display: 'grid', justifyItems: 'end', gap: 2 }}>
              <strong style={{ fontFamily: FONT_SLAB, fontSize: 20, color: NAVY, whiteSpace: 'nowrap' }}>
                {importe != null ? <>{euros(importe, 'EUR', lang)}<span style={{ fontFamily: FONT_BODY, fontSize: 14, fontWeight: 500, color: MUTED }}> {periodo}</span></> : c('sus_incluida')}
              </strong>
              {anual && importe != null && (
                <span style={{ fontFamily: FONT_BODY, fontSize: 14, color: MUTED }}>{c('sus_equivale_mes', { importe: euros(Math.round(importe / 12 * 100) / 100, 'EUR', lang) })}</span>
              )}
              {!baja && (
                <button type="button" onClick={() => setPidiendoBaja(true)} style={{ ...botonTexto, color: MUTED, fontWeight: 500, padding: '2px 0' }}>{c('baja.boton')}</button>
              )}
            </div>
          </div>
          {baja && <AvisoNoRenueva baja={baja} onReactivada={onBaja} />}
          {pidiendoBaja && <VentanaBaja hasta={acceso?.hasta} onCerrar={() => setPidiendoBaja(false)} onHecha={() => { setPidiendoBaja(false); onBaja(); }} />}
        </>
      )}
    </section>
  );
}

// ── Historial de pagos (con icono de factura) ────────────────────────────────────────────────────────────────

function BotonFactura({ factura, onFactura }) {
  const { t } = useT(); const c = (k, v) => t('portal.cuenta.pagos.' + k, v);
  if (!factura) return <span aria-hidden style={{ width: 36 }} />;
  return (
    <button type="button" onClick={() => onFactura(factura)} title={c('factura_ver', { n: factura.numero })} aria-label={c('factura_ver', { n: factura.numero })}
            style={{ width: 36, height: 36, borderRadius: 10, border: `1px solid ${LINE}`, background: '#fff', display: 'grid', placeItems: 'center', cursor: 'pointer', color: NAVY }}>
      <svg width="18" height="18" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="1.8" strokeLinecap="round" strokeLinejoin="round" aria-hidden>
        <path d="M14 3H7a2 2 0 0 0-2 2v14a2 2 0 0 0 2 2h10a2 2 0 0 0 2-2V8z" /><path d="M14 3v5h5" /><path d="M9 13h6M9 17h4" />
      </svg>
    </button>
  );
}

// Referencia del pago legible: «VL-» + los últimos 8 caracteres del id de Stripe, con botón para copiar el id completo
// (es lo que necesitamos si alguien escribe por un cobro).
const refCorta = (id) => 'VL-' + String(id).slice(-8).toUpperCase();
function Referencia({ id }) {
  const { t } = useT(); const c = (k) => t('portal.cuenta.pagos.' + k);
  const [copiado, setCopiado] = useState(false);
  const copiar = async () => {
    try { await navigator.clipboard.writeText(id); setCopiado(true); setTimeout(() => setCopiado(false), 1800); } catch { /* sin portapapeles */ }
  };
  return (
    <span style={{ display: 'flex', alignItems: 'center', gap: 8, fontFamily: FONT_BODY, fontSize: 14, color: MUTED }}>
      {c('referencia')}: <strong style={{ fontWeight: 600, color: NAVY, letterSpacing: '0.04em' }}>{refCorta(id)}</strong>
      {/* Icono de copiar; al copiar, un check (Álvaro, 5-dic). */}
      <button type="button" onClick={copiar} title={copiado ? c('copiado') : c('copiar_ref')} aria-label={copiado ? c('copiado') : c('copiar_ref')}
              style={{ border: 'none', background: 'none', padding: 2, cursor: 'pointer', color: copiado ? SUCCESS_DK : MUTED, display: 'inline-grid', placeItems: 'center' }}>
        <svg width="16" height="16" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round" aria-hidden>
          {copiado ? <path d="M20 6 9 17l-5-5" /> : <><rect x="9" y="9" width="12" height="12" rx="2" /><path d="M5 15H4a1 1 0 0 1-1-1V4a1 1 0 0 1 1-1h10a1 1 0 0 1 1 1v1" /></>}
        </svg>
      </button>
    </span>
  );
}

const COLOR_INTENTO = { pagado: SUCCESS_DK, rechazado: ERROR_DK, sin_completar: MUTED };

// Historial de un pedido: cada intento de pago (de Stripe) o, en pedidos antiguos sin intentos, cada pedido del grupo.
function VentanaHistorial({ grupo, onCerrar }) {
  const { t, lang } = useT(); const c = (k, v) => t('portal.cuenta.pagos.' + k, v);
  useEffect(() => {
    const esc = (e) => e.key === 'Escape' && onCerrar();
    window.addEventListener('keydown', esc);
    return () => window.removeEventListener('keydown', esc);
  }, [onCerrar]);
  const hora = (iso) => new Date(iso).toLocaleString(LOCALE[lang] ?? 'es-ES', { day: 'numeric', month: 'short', hour: '2-digit', minute: '2-digit' });
  const deIntentos = grupo.intentos.map((i) => {
        const clave = MOTIVO_INTENTO[i.motivo] ?? 'generico';
        const tarjeta = i.tarjeta ? `${i.tarjeta.marca.charAt(0).toUpperCase()}${i.tarjeta.marca.slice(1)} ····${i.tarjeta.ultimos}` : null;
        return {
          id: i.id, fecha: i.fecha, estado: i.estado,
          texto: [tarjeta, i.estado === 'rechazado' ? c('intento.motivo.' + clave) : null].filter(Boolean).join(' · ') || null,
          porque: i.estado === 'rechazado' ? c('intento.explica.' + clave) : i.estado === 'sin_completar' ? c('intento.explica.sin_completar') : null,
        };
      });
  // Pedidos del grupo sin ningún intento en Stripe (se abrió el pago y no se llegó a enviar la tarjeta).
  const conIntento = new Set(grupo.intentos.flatMap((i) => i.pedidos || []));
  const sueltos = grupo.pedidos.filter((p) => !conIntento.has(p.id)).map((p) => ({
    id: p.id, fecha: p.creado_en, estado: p.estado === 'pagado' ? 'pagado' : 'sin_completar', texto: null,
    porque: p.estado === 'pagado' ? null : c('intento.explica.sin_completar'),
  }));
  const eventos = [...deIntentos, ...sueltos].sort((x, y) => String(x.fecha).localeCompare(String(y.fecha)));
  return (
    <div role="dialog" aria-modal="true" aria-labelledby="vl-hist-titulo" onClick={onCerrar}
         style={{ position: 'fixed', inset: 0, zIndex: 1000, background: 'rgba(15,29,56,0.45)', display: 'grid', placeItems: 'center', padding: 16 }}>
      <div onClick={(e) => e.stopPropagation()} style={{ ...tarjeta, width: 'min(520px, 100%)', maxHeight: '90vh', overflow: 'auto', boxSizing: 'border-box' }}>
        <div style={eyebrow}>{c('pedido_n', { n: grupo.principal.numero })}</div>
        <h2 id="vl-hist-titulo" style={{ ...titulo(22), margin: '6px 0 4px' }}>{nombreProducto(grupo.principal.producto_id)}</h2>
        <p style={{ ...parrafo, margin: '0 0 18px' }}>{c('historial_intentos', { n: eventos.length })}</p>
        <ol style={{ listStyle: 'none', margin: 0, padding: 0, position: 'relative' }}>
          {eventos.map((e, i) => (
            <li key={e.id} style={{ display: 'grid', gridTemplateColumns: '20px minmax(0,1fr)', gap: 14, paddingBottom: i < eventos.length - 1 ? 18 : 0, position: 'relative' }}>
              {i < eventos.length - 1 && <span aria-hidden style={{ position: 'absolute', left: 9, top: 18, bottom: 0, width: 2, background: LINE }} />}
              <span aria-hidden style={{ width: 20, height: 20, borderRadius: '50%', background: COLOR_INTENTO[e.estado] ?? MUTED, marginTop: 2, boxShadow: '0 0 0 4px #fff' }} />
              <div>
                <strong style={{ display: 'block', fontFamily: FONT_BODY, fontSize: 16, color: NAVY }}>{c('intento.' + e.estado)}</strong>
                <span style={{ fontFamily: FONT_BODY, fontSize: 14, color: MUTED }}>{hora(e.fecha)}{e.texto ? ` · ${e.texto}` : ''}</span>
                {e.porque && <p style={{ margin: '6px 0 0', fontFamily: FONT_BODY, fontSize: 15, lineHeight: 1.5, color: NAVY }}>{e.porque}</p>}
              </div>
            </li>
          ))}
        </ol>
        <div style={{ display: 'flex', justifyContent: 'flex-end', marginTop: 22 }}>
          <button type="button" onClick={onCerrar} style={{ ...botonContorno }}>{c('cerrar')}</button>
        </div>
      </div>
    </div>
  );
}

const MOTIVO_INTENTO = {
  insufficient_funds: 'fondos', card_declined: 'rechazada', generic_decline: 'rechazada', do_not_honor: 'rechazada',
  expired_card: 'caducada', incorrect_cvc: 'cvc', processing_error: 'proceso', authentication_required: 'autenticacion',
};

function Pedidos({ pedidos, intentos, facturas, onFactura, pagos = [] }) {
  const { t, lang } = useT(); const c = (k, v) => t('portal.cuenta.pagos.' + k, v);
  const [abierto, setAbierto] = useState(null);
  const facturaDe = (id) => facturas.find((f) => f.pedido_id === id);
  const [soloSus, setSoloSus] = useState(false);
  const todos = agruparPedidos(pedidos, intentos);
  const haySus = todos.some((g) => ES_SUSCRIPCION(g.principal.producto_id));
  const grupos = soloSus ? todos.filter((g) => ES_SUSCRIPCION(g.principal.producto_id)) : todos;
  // Referencia del cobro: la del pedido o la de su pago.
  const refDe = (g) => g.principal.pasarela_ref ?? pagos.find((x) => g.pedidos.some((q) => q.id === x.pedido_id) && x.pasarela_ref)?.pasarela_ref;
  return (
    <section style={{ ...tarjeta }}>
      <div style={eyebrow}>{c('pedidos')}</div>
      <div style={{ display: 'flex', alignItems: 'center', justifyContent: 'space-between', gap: 12, flexWrap: 'wrap', margin: '8px 0 14px' }}>
        <h2 style={{ ...titulo(22), margin: 0 }}>{c('historial_pedidos')}</h2>
        {/* Filtro: solo los cobros de la suscripción (Álvaro, 5-dic). */}
        {haySus && (
          <button type="button" onClick={() => setSoloSus((v) => !v)} aria-pressed={soloSus}
                  style={{ ...botonContorno, fontSize: 14, padding: '6px 14px', ...(soloSus ? { background: BEIGE } : null) }}>
            {soloSus ? c('filtro_todos') : c('filtro_suscripcion')}
          </button>
        )}
      </div>
      {!grupos.length ? <Vacio>{c('pedidos_vacio')}</Vacio> : (
        <ul style={{ listStyle: 'none', margin: 0, padding: 0 }}>
          {grupos.map((g) => {
            const p = g.principal;
            const txt = g.estado === 'incidencia' ? c('estado.incidencia') : COLOR_ESTADO[g.estado] ? c('estado.' + g.estado) : g.estado;
            const color = g.estado === 'incidencia' ? ERROR_DK : COLOR_ESTADO[g.estado] ?? MUTED;
            const n = Math.max(g.intentos.length, g.pedidos.length);
            return (
              <li key={g.id} style={{ display: 'grid', gridTemplateColumns: 'minmax(0,1fr) auto auto auto', gap: 12, alignItems: 'center', padding: '12px 0', borderTop: `1px solid ${LINE}` }}>
                <span style={{ minWidth: 0 }}>
                  <strong style={{ display: 'block', fontFamily: FONT_BODY, fontSize: 16, color: NAVY }}>{nombreProducto(p.producto_id)}</strong>
                  <span style={{ fontFamily: FONT_BODY, fontSize: 14, color: MUTED }}>{c('pedido_n', { n: p.numero })} · {fecha(p.creado_en, lang)}</span>
                  {refDe(g) && <Referencia id={refDe(g)} />}
                  {n > 1 && (
                    <button type="button" onClick={() => setAbierto(g)} style={{ ...botonTexto, display: 'block', fontSize: 13, padding: '2px 0', color: NAVY }}>
                      {c('ver_intentos', { n })}
                    </button>
                  )}
                </span>
                <Etiqueta texto={txt} color={color} />
                <strong style={{ fontFamily: FONT_SLAB, fontSize: 17, color: NAVY, whiteSpace: 'nowrap' }}>{euros(p.importe, p.moneda, lang)}</strong>
                <BotonFactura factura={facturaDe(p.id)} onFactura={onFactura} />
              </li>
            );
          })}
        </ul>
      )}
      {abierto && <VentanaHistorial grupo={abierto} onCerrar={() => setAbierto(null)} />}
    </section>
  );
}

// ── Factura en pantalla (mismo formato que las de CSO Digital) ───────────────────────────────────────────────

function Factura({ factura, onCerrar }) {
  const { t } = useT(); const c = (k, v) => t('portal.cuenta.pagos.' + k, v);
  useEffect(() => {
    const esc = (e) => e.key === 'Escape' && onCerrar();
    window.addEventListener('keydown', esc);
    return () => window.removeEventListener('keydown', esc);
  }, [onCerrar]);
  if (factura.pdf_url) { window.open(factura.pdf_url, '_blank', 'noopener'); onCerrar(); return null; }
  const fila = { display: 'flex', justifyContent: 'space-between', padding: '10px 4px', fontFamily: FONT_BODY, fontSize: 16, color: NAVY };
  const e = EMISOR_FACTURAS;
  return (
    <div role="dialog" aria-modal="true" aria-label={c('factura_n', { n: factura.numero })} onClick={onCerrar}
         style={{ position: 'fixed', inset: 0, zIndex: 1000, background: 'rgba(15,29,56,0.45)', display: 'grid', placeItems: 'center', padding: 16 }}>
      <style>{`@media print { body * { visibility: hidden !important; } .vl-factura, .vl-factura * { visibility: visible !important; }
        .vl-factura { position: fixed !important; inset: 0 !important; box-shadow: none !important; max-height: none !important; } .vl-factura-acciones { display: none !important; } }`}</style>
      <div className="vl-factura" onClick={(ev) => ev.stopPropagation()}
           style={{ background: '#fff', borderRadius: 16, width: 'min(720px, 100%)', maxHeight: '90vh', overflow: 'auto', padding: '32px 36px', boxSizing: 'border-box', boxShadow: '0 18px 40px rgba(15,29,56,0.28)' }}>
        <p style={{ ...parrafo, margin: 0 }}>{c('factura_fecha')}: {fechaCorta(factura.emitida_en)}</p>
        <div style={{ display: 'grid', gridTemplateColumns: 'repeat(auto-fit, minmax(220px, 1fr))', gap: 24, margin: '28px 0' }}>
          <div style={{ fontFamily: FONT_BODY, fontSize: 15, lineHeight: 1.5, color: NAVY }}>
            <div style={{ marginBottom: 10 }}>{e.marca}</div>
            {e.lineas.map((l) => <div key={l}>{l}</div>)}
          </div>
          <div style={{ fontFamily: FONT_BODY, fontSize: 15, lineHeight: 1.5, color: NAVY }}>
            <div style={{ marginBottom: 10 }}>{c('factura_cliente')}:</div>
            <div>{factura.razon_social || '—'}</div>
            {factura.direccion && <div>{factura.direccion}</div>}
            {factura.nif && <div>{factura.nif}</div>}
          </div>
        </div>
        <p style={{ ...parrafo, margin: 0 }}>{c('factura_numero')}: <i>{factura.numero}</i></p>
        <p style={{ ...parrafo, margin: '4px 0 28px' }}>{c('factura_concepto')}: {factura.concepto || '—'}</p>
        <div style={fila}><span>{c('factura_base')}</span><span>{euros(factura.base)}</span></div>
        <div style={{ ...fila, borderBottom: `1.5px solid ${NAVY}` }}><span>{c('factura_iva')}</span><span>{euros(factura.iva)}</span></div>
        <div style={{ ...fila, fontWeight: 700, borderBottom: `1.5px solid ${NAVY}` }}><span>{c('factura_total')}</span><span>{euros(factura.total)}</span></div>
        <p style={{ ...parrafo, textAlign: 'center', color: MUTED, margin: '28px 0 0' }}>{c('factura_pagada', { fecha: fechaCorta(factura.emitida_en) })}</p>
        <div className="vl-factura-acciones" style={{ display: 'flex', gap: 10, justifyContent: 'flex-end', marginTop: 24, flexWrap: 'wrap' }}>
          <button type="button" onClick={() => window.print()} style={{ ...botonSobreClaro }}>{c('factura_imprimir')}</button>
          <button type="button" onClick={onCerrar} style={{ ...botonContorno }}>{c('cerrar')}</button>
        </div>
      </div>
    </div>
  );
}

// Vencimientos (Álvaro, 5-dic): la formación completa (o los cursos sueltos) y cuándo vence, con el botón de renovar.
function Vencimientos({ userId }) {
  const { t } = useT(); const c = (k, v) => t('portal.cuenta.pagos.vencimientos.' + k, v);
  const { productos, hasta } = useLlaves(userId);
  const venceFormacion = useVenceFormacion(userId);
  if (!productos) return null;
  const filas = productos.includes('cursos')
    ? [{ id: 'cursos', nombre: c('formacion'), hasta: venceFormacion, renovar: puedeRenovar(diasHasta(venceFormacion)) }]
    : [...new Set(productos.filter((p) => /^curso-[1-7]$/.test(p)))].sort()
      .map((p) => ({ id: p, nombre: nombreProducto(p), hasta: hasta?.[p] ?? null, renovar: false }));
  return (
    <section style={{ ...tarjeta }}>
      <div style={eyebrow}>{c('eyebrow')}</div>
      <h2 style={{ ...titulo(22), margin: '8px 0 14px' }}>{c('titulo')}</h2>
      {!filas.length ? <Vacio>{c('vacio')}</Vacio> : (
        <div style={{ display: 'grid', gap: 12 }}>
          {filas.map((f) => (
            <div key={f.id} style={{ display: 'flex', alignItems: 'center', justifyContent: 'space-between', gap: 14, flexWrap: 'wrap', padding: '14px 16px', background: BEIGE, borderRadius: RADIO_CAMPO }}>
              <div style={{ display: 'grid', gap: 6, minWidth: 0 }}>
                <strong style={{ fontFamily: FONT_SLAB, fontSize: 18, color: NAVY }}>{f.nombre}</strong>
                {f.hasta ? <EtiquetaVence hasta={f.hasta} style={{ justifySelf: 'start' }} /> : <span style={{ ...parrafo, margin: 0 }}>{c('sin_fin')}</span>}
              </div>
              {f.renovar && (
                <Link to="/app/pago?producto=formacion-renovacion" style={{ ...botonPrimario, textDecoration: 'none', display: 'inline-flex', alignItems: 'center' }}>
                  {t('portal.formacion.vence.renovar')}
                </Link>
              )}
            </div>
          ))}
        </div>
      )}
    </section>
  );
}

export default function PagosFacturacion({ userId }) {
  const { t } = useT();
  const { datos, cargando, recargar } = useDatos(userId ? `pagos:${userId}` : null, leerTodo);
  const [factura, setFactura] = useState(null);
  if (cargando || !datos) return <section style={tarjeta}><p style={parrafo}>{t('portal.cuenta.cargando')}</p></section>;
  // Orden (Álvaro, 5-dic): datos de facturación; método de pago, suscripción y vencimientos en una fila; historial de pedidos.
  return (
    <div style={{ display: 'grid', gap: 18 }}>
      <style>{`.vl-pagos-fila { display: grid; gap: 18px; align-items: stretch; } @media (min-width: 900px) { .vl-pagos-fila { grid-template-columns: repeat(2, minmax(0, 1fr)); } }`}</style>
      {datos.baja && <AvisoNoRenueva baja={datos.baja} onReactivada={recargar} compacto />}
      <DatosFacturacion userId={userId} datos={datos.datos} onGuardado={recargar} />
      <MetodoPago pagos={datos.pagos} tarjetas={datos.tarjetas} />
      {/* Suscripción y vencimientos, 50/50 y con el mismo estilo (Álvaro, 5-dic); en pantallas estrechas, apiladas. */}
      <div className="vl-pagos-fila">
      <Suscripciones accesos={datos.accesos} pedidos={datos.pedidos} pagos={datos.pagos} precios={datos.precios} facturas={datos.facturas} onFactura={setFactura}
                     baja={datos.baja} onBaja={recargar} />
      <Vencimientos userId={userId} />
      </div>
      {/* Sin «Historial de pagos» (Álvaro, 5-dic): la referencia va en cada pedido. */}
      <Pedidos pedidos={datos.pedidos} intentos={datos.intentos} facturas={datos.facturas} onFactura={setFactura} pagos={datos.pagos} />
      {factura && <Factura factura={factura} onCerrar={() => setFactura(null)} />}
    </div>
  );
}
