// Perfil → «Pagos y facturación» (24-nov-2026). Todo lo relacionado con lo que paga la persona:
//   · Tus datos de facturación: si quiere factura, a nombre de quién (particular o empresa), NIF/DNI, correo y
//     dirección. Los guarda ella misma (tabla datos_facturacion).
//   · Método de pago: la tarjeta la guarda la pasarela, nunca nosotros. Aquí solo se verá cuál es (marca y
//     últimos números) cuando haya pagos; hoy aún no hay pasarela.
//   · Historial de pagos: cada cobro, también cada cuota de la suscripción mensual (tienda_pagos).
//   · Pedidos: cada compra (tienda_pedidos), con su factura si la hay (tienda_facturas).
// SQL: supabase-migraciones/20261124_carritos_y_facturacion.sql (datos_facturacion, tienda_pagos) y
// 20261123_tienda_backoffice.sql (tienda_pedidos, tienda_facturas). Si aún no están, se enseña vacío.
import { useEffect, useState } from 'react';
import { useT } from '../../i18n';
import { supabase } from '../../account/supabase';
import { useDatos } from '../../account/useDatos';
import { nombreProducto } from '../../formacion/compraEnApp';
import {
  BEIGE, ERROR_DK, FONT_BODY, FONT_SLAB, GOLD_REF_DK, LINE, MUTED, NAVY, RADIO_CAMPO, SUCCESS_DK,
  botonSobreClaro, eyebrow, parrafo, tarjeta, titulo,
  LOCALES_FECHA,
} from '../tokens';

const LOCALE = LOCALES_FECHA;
const euros = (n, moneda = 'EUR', lang = 'es') => new Intl.NumberFormat(LOCALE[lang] ?? 'es-ES', { style: 'currency', currency: moneda || 'EUR' }).format(Number(n) || 0);
const fecha = (iso, lang = 'es') => (iso ? new Date(iso).toLocaleDateString(LOCALE[lang] ?? 'es-ES', { day: 'numeric', month: 'short', year: 'numeric' }) : '—');

// Estado → color; el texto sale de i18n (portal.cuenta.pagos.estado.*).
const COLOR_ESTADO = { pagado: SUCCESS_DK, pendiente: GOLD_REF_DK, fallido: ERROR_DK, reembolsado: MUTED, cancelado: MUTED };

async function leerTodo() {
  if (!supabase) return { datos: null, pagos: [], pedidos: [], facturas: [] };
  const [d, pa, pe] = await Promise.all([
    supabase.from('datos_facturacion').select('*').maybeSingle(),
    supabase.from('tienda_pagos').select('id, pedido_id, concepto, importe, moneda, estado, metodo, periodo_inicio, periodo_fin, cobrado_en').order('cobrado_en', { ascending: false }),
    supabase.from('tienda_pedidos').select('id, numero, producto_id, importe, moneda, estado, creado_en, pagado_en').order('creado_en', { ascending: false }),
  ]);
  const pedidos = pe.data ?? [];
  const ids = pedidos.map((p) => p.id);
  const fa = ids.length ? await supabase.from('tienda_facturas').select('pedido_id, numero, pdf_url, emitida_en').in('pedido_id', ids) : { data: [] };
  return { datos: d.data ?? null, pagos: pa.data ?? [], pedidos, facturas: fa.data ?? [], sinTablas: Boolean(d.error && pa.error) };
}

function Etiqueta({ texto, color }) {
  return <span style={{ fontFamily: FONT_BODY, fontSize: 13, fontWeight: 700, color, background: `${color}14`, padding: '3px 10px', borderRadius: 999, whiteSpace: 'nowrap' }}>{texto}</span>;
}

function Vacio({ children }) {
  return <p style={{ ...parrafo, margin: 0, padding: '14px 16px', background: BEIGE, borderRadius: RADIO_CAMPO }}>{children}</p>;
}

function CampoFact({ label, value, onChange, placeholder, ancho = false, tipo = 'text' }) {
  return (
    <label className={ancho ? 'vl-fact-ancho' : undefined} style={{ display: 'flex', flexDirection: 'column', gap: 6, minWidth: 0 }}>
      <span style={{ fontFamily: FONT_BODY, fontSize: 14, color: NAVY, fontWeight: 600 }}>{label}</span>
      <input type={tipo} value={value ?? ''} onChange={(e) => onChange(e.target.value)} placeholder={placeholder}
             style={{ fontFamily: FONT_BODY, fontSize: 16, padding: '11px 14px', border: `1px solid ${LINE}`, borderRadius: RADIO_CAMPO, background: '#fff', width: '100%', boxSizing: 'border-box' }} />
    </label>
  );
}

const VACIOS = { quiere_factura: false, tipo: 'particular', nombre: '', nif: '', email: '', direccion: '', codigo_postal: '', ciudad: '', provincia: '', pais: 'España' };

function DatosFacturacion({ userId, datos, onGuardado }) {
  const { t } = useT(); const c = (k) => t('portal.cuenta.pagos.' + k);
  const [f, setF] = useState({ ...VACIOS, ...(datos ?? {}) });
  const [estado, setEstado] = useState(null); // null | 'guardando' | 'ok' | 'error'
  useEffect(() => { setF({ ...VACIOS, ...(datos ?? {}) }); }, [datos]);
  const poner = (k) => (v) => { setF((x) => ({ ...x, [k]: v })); setEstado(null); };
  async function guardar(e) {
    e.preventDefault();
    setEstado('guardando');
    const fila = { user_id: userId, ...Object.fromEntries(Object.keys(VACIOS).map((k) => [k, typeof f[k] === 'string' ? f[k].trim() || null : f[k]])), actualizado_en: new Date().toISOString() };
    const { error } = await supabase.from('datos_facturacion').upsert(fila, { onConflict: 'user_id' });
    setEstado(error ? 'error' : 'ok');
    if (!error) onGuardado();
  }
  const empresa = f.tipo === 'empresa';
  return (
    <section style={{ ...tarjeta }}>
      <div style={eyebrow}>{c('datos_eyebrow')}</div>
      <h2 style={{ ...titulo(22), margin: '8px 0 4px' }}>{c('datos_titulo')}</h2>
      <p style={{ ...parrafo, margin: '0 0 16px' }}>{c('datos_texto')}</p>
      <form onSubmit={guardar} style={{ display: 'grid', gap: 16 }}>
        <label style={{ display: 'flex', alignItems: 'center', gap: 10, fontFamily: FONT_BODY, fontSize: 16, color: NAVY, cursor: 'pointer' }}>
          <input type="checkbox" checked={Boolean(f.quiere_factura)} onChange={(e) => poner('quiere_factura')(e.target.checked)} style={{ width: 20, height: 20 }} />
          {c('quiero_factura')}
        </label>
        <div role="radiogroup" aria-label={c('tipo')} style={{ display: 'flex', gap: 8 }}>
          {[['particular', c('particular')], ['empresa', c('empresa')]].map(([v, txt]) => (
            <button key={v} type="button" role="radio" aria-checked={f.tipo === v} onClick={() => poner('tipo')(v)}
                    style={{ fontFamily: FONT_BODY, fontSize: 15, fontWeight: f.tipo === v ? 700 : 500, color: NAVY, background: f.tipo === v ? 'rgba(165,139,38,0.14)' : '#fff', border: `1px solid ${f.tipo === v ? 'rgba(165,139,38,0.45)' : LINE}`, borderRadius: 999, padding: '8px 16px', cursor: 'pointer' }}>{txt}</button>
          ))}
        </div>
        {/* Escritorio: 4 columnas (nombre y dirección ocupan dos). Tableta: 2. Móvil: 1. */}
        <style>{`.vl-fact-campos { display: grid; gap: 14px; grid-template-columns: 1fr; }
          @media (min-width: 640px) { .vl-fact-campos { grid-template-columns: repeat(2, minmax(0, 1fr)); } .vl-fact-ancho { grid-column: 1 / -1; } }
          @media (min-width: 1100px) { .vl-fact-campos { grid-template-columns: repeat(4, minmax(0, 1fr)); } .vl-fact-ancho { grid-column: span 2; } }`}</style>
        <div className="vl-fact-campos">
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
          {estado === 'error' && <span style={{ fontFamily: FONT_BODY, fontSize: 15, color: ERROR_DK }}>{t('portal.cuenta.config.error_guardar')}</span>}
        </div>
      </form>
    </section>
  );
}

function MetodoPago({ pagos }) {
  const { t, lang } = useT(); const c = (k, v) => t('portal.cuenta.pagos.' + k, v);
  const ultimo = pagos.find((p) => p.metodo);
  return (
    <section style={{ ...tarjeta }}>
      <div style={eyebrow}>{c('metodo')}</div>
      <div style={{ display: 'flex', alignItems: 'center', gap: 14, marginTop: 12 }}>
        <span aria-hidden style={{ width: 46, height: 46, borderRadius: 12, background: BEIGE, display: 'grid', placeItems: 'center', color: NAVY }}>
          <svg width="24" height="24" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="1.8" strokeLinecap="round" strokeLinejoin="round"><rect x="2" y="5" width="20" height="14" rx="2.5" /><path d="M2 10h20M6 15h4" /></svg>
        </span>
        {ultimo ? (
          <div>
            <strong style={{ fontFamily: FONT_SLAB, fontSize: 18, color: NAVY }}>{ultimo.metodo}</strong>
            <p style={{ ...parrafo, margin: '2px 0 0' }}>{c('metodo_ultimo', { fecha: fecha(ultimo.cobrado_en, lang) })}</p>
          </div>
        ) : (
          <p style={{ ...parrafo, margin: 0 }}>{c('metodo_vacio')}</p>
        )}
      </div>
    </section>
  );
}

function Historial({ pagos }) {
  const { t, lang } = useT(); const c = (k) => t('portal.cuenta.pagos.' + k);
  return (
    <section style={{ ...tarjeta }}>
      <div style={eyebrow}>{c('pagos')}</div>
      <h2 style={{ ...titulo(22), margin: '8px 0 14px' }}>{c('historial_pagos')}</h2>
      {!pagos.length ? <Vacio>{c('pagos_vacio')}</Vacio> : (
        <ul style={{ listStyle: 'none', margin: 0, padding: 0 }}>
          {pagos.map((p) => {
            const txt = COLOR_ESTADO[p.estado] ? c('estado.' + p.estado) : p.estado; const color = COLOR_ESTADO[p.estado] ?? MUTED;
            return (
              <li key={p.id} style={{ display: 'grid', gridTemplateColumns: 'minmax(0,1fr) auto auto', gap: 14, alignItems: 'center', padding: '12px 0', borderTop: `1px solid ${LINE}` }}>
                <span style={{ minWidth: 0 }}>
                  <strong style={{ display: 'block', fontFamily: FONT_BODY, fontSize: 16, color: NAVY }}>{p.concepto}</strong>
                  <span style={{ fontFamily: FONT_BODY, fontSize: 14, color: MUTED }}>{fecha(p.cobrado_en, lang)}{p.metodo ? ` · ${p.metodo}` : ''}</span>
                </span>
                <Etiqueta texto={txt} color={color} />
                <strong style={{ fontFamily: FONT_SLAB, fontSize: 17, color: NAVY, whiteSpace: 'nowrap' }}>{euros(p.importe, p.moneda, lang)}</strong>
              </li>
            );
          })}
        </ul>
      )}
    </section>
  );
}

function Pedidos({ pedidos, facturas }) {
  const { t, lang } = useT(); const c = (k, v) => t('portal.cuenta.pagos.' + k, v);
  const facturaDe = (id) => facturas.find((f) => f.pedido_id === id);
  return (
    <section style={{ ...tarjeta }}>
      <div style={eyebrow}>{c('pedidos')}</div>
      <h2 style={{ ...titulo(22), margin: '8px 0 14px' }}>{c('historial_pedidos')}</h2>
      {!pedidos.length ? <Vacio>{c('pedidos_vacio')}</Vacio> : (
        <ul style={{ listStyle: 'none', margin: 0, padding: 0 }}>
          {pedidos.map((p) => {
            const txt = COLOR_ESTADO[p.estado] ? c('estado.' + p.estado) : p.estado; const color = COLOR_ESTADO[p.estado] ?? MUTED;
            const fac = facturaDe(p.id);
            return (
              <li key={p.id} style={{ display: 'grid', gridTemplateColumns: 'minmax(0,1fr) auto auto', gap: 14, alignItems: 'center', padding: '12px 0', borderTop: `1px solid ${LINE}` }}>
                <span style={{ minWidth: 0 }}>
                  <strong style={{ display: 'block', fontFamily: FONT_BODY, fontSize: 16, color: NAVY }}>{nombreProducto(p.producto_id)}</strong>
                  <span style={{ fontFamily: FONT_BODY, fontSize: 14, color: MUTED }}>
                    {c('pedido_n', { n: p.numero })} · {fecha(p.creado_en, lang)}
                    {fac && (fac.pdf_url ? <> · <a href={fac.pdf_url} target="_blank" rel="noreferrer" style={{ color: NAVY, fontWeight: 600 }}>{c('factura_n', { n: fac.numero })}</a></> : ` · ${c('factura_n', { n: fac.numero })}`)}
                  </span>
                </span>
                <Etiqueta texto={txt} color={color} />
                <strong style={{ fontFamily: FONT_SLAB, fontSize: 17, color: NAVY, whiteSpace: 'nowrap' }}>{euros(p.importe, p.moneda, lang)}</strong>
              </li>
            );
          })}
        </ul>
      )}
    </section>
  );
}

export default function PagosFacturacion({ userId }) {
  const { t } = useT();
  const { datos, cargando, recargar } = useDatos(userId ? `pagos:${userId}` : null, leerTodo);
  if (cargando || !datos) return <section style={tarjeta}><p style={parrafo}>{t('portal.cuenta.cargando')}</p></section>;
  // Orden (Álvaro): datos de facturación a todo el ancho; debajo, el método de pago; y al final, en dos
  // columnas, el historial de pagos y el de pedidos.
  return (
    <div style={{ display: 'grid', gap: 18 }}>
      <style>{`.vl-pagos-historial { display: grid; gap: 18px; align-items: start; } @media (min-width: 900px) { .vl-pagos-historial { grid-template-columns: minmax(0, 1fr) minmax(0, 1fr); } }`}</style>
      <DatosFacturacion userId={userId} datos={datos.datos} onGuardado={recargar} />
      <MetodoPago pagos={datos.pagos} />
      <div className="vl-pagos-historial">
        <Historial pagos={datos.pagos} />
        <Pedidos pedidos={datos.pedidos} facturas={datos.facturas} />
      </div>
    </div>
  );
}
