import { useEffect, useRef, useState } from 'react';
import { VERSION_CONDICIONES } from '../data/legal/conditionsVersion';
import { useT, LocalLink } from '../i18n';
import { C, SLAB, SANS, RADIO } from './estilo';
import { olvidarDatos } from '../account/useDatos';
import ConfirmacionCompra from './ConfirmacionCompra';
import { useYaComprados } from './useCursosComprados';
import { abrirChatVL } from '../app/ChatVL';
import { supabase } from '../account/supabase';

// Pago incrustado con Stripe (Payment Element): la tarjeta se escribe en esta misma página, dentro de un marco seguro
// de Stripe; nunca pasa por nuestro servidor. Flujo:
//   1. POST /api/pago/iniciar (con la sesión) → el servidor crea los pedidos (precio de la BD) y el cobro en Stripe.
//   2. Se pinta el formulario de Stripe con nuestros colores.
//   3. «Pagar» → stripe.confirmPayment sin redirección (solo si el banco o Klarna lo exigen).
//   4. El aviso firmado de Stripe (/api/stripe/webhook) marca el pedido como pagado y la BD entrega las llaves.

let cargaStripe = null;
export function cargarStripe() {
  if (window.Stripe) return Promise.resolve(window.Stripe);
  if (!cargaStripe) {
    cargaStripe = new Promise((ok, mal) => {
      const s = document.createElement('script');
      s.src = 'https://js.stripe.com/v3/';
      s.async = true;
      s.onload = () => ok(window.Stripe);
      s.onerror = () => { cargaStripe = null; mal(new Error('stripe_js')); };
      document.head.appendChild(s);
    });
  }
  return cargaStripe;
}

const boton = (activo) => ({
  width: '100%', marginTop: 20, boxSizing: 'border-box',
  display: 'flex', alignItems: 'center', justifyContent: 'center', gap: 10,
  padding: '18px 24px', borderRadius: RADIO, border: 'none',
  background: C.gold, color: '#fff', opacity: activo ? 1 : 0.45, cursor: activo ? 'pointer' : 'not-allowed',
  fontFamily: SANS, fontWeight: 600, fontSize: 18,
});

const texto = { margin: 0, fontFamily: SANS, fontSize: 16, lineHeight: 1.55, color: C.pizarra };

// Motivo del rechazo de Stripe → clave de texto (tienda.pago.errores.*). Lo que no se reconoce, genérico.
const MOTIVOS = {
  insufficient_funds: 'fondos', card_declined: 'rechazada', generic_decline: 'rechazada', do_not_honor: 'rechazada',
  lost_card: 'rechazada', stolen_card: 'rechazada', pickup_card: 'rechazada', fraudulent: 'rechazada',
  expired_card: 'caducada', incorrect_cvc: 'cvc', invalid_cvc: 'cvc', incorrect_number: 'numero', invalid_number: 'numero',
  invalid_expiry_month: 'fecha', invalid_expiry_year: 'fecha', processing_error: 'proceso',
  authentication_required: 'autenticacion', payment_intent_authentication_failure: 'autenticacion',
  incomplete_number: 'incompleto', incomplete_cvc: 'incompleto', incomplete_expiry: 'incompleto', incomplete_zip: 'incompleto',
  invalid_expiry_year_past: 'fecha', card_velocity_exceeded: 'limite', withdrawal_count_limit_exceeded: 'limite',
};
export const claveError = (e) => MOTIVOS[e?.decline_code] || MOTIVOS[e?.code] || 'generico';

export default function FormularioPago({ session, productos, precio, importe, nombre, apellidos, email, onPagado }) {
  const { t, lang } = useT();
  const caja = useRef(null);
  const stripeRef = useRef(null);
  const elementsRef = useRef(null);
  const [estado, setEstado] = useState('preparando'); // preparando | listo | pagando | pagado | error_iniciar
  const [error, setError] = useState('');
  const [metodo, setMetodo] = useState('card'); // pestaña elegida en el formulario de Stripe
  const [guardar, setGuardar] = useState(false); // «Guardar esta tarjeta en mi cuenta» (solo tarjeta)
  // Condiciones de compra y renuncia al desistimiento al empezar (obligatoria; Álvaro, 5-dic). Se guarda con su versión.
  const [acepta, setAcepta] = useState(false);
  const [faltaAceptar, setFaltaAceptar] = useState(false);
  const [compra, setCompra] = useState(null); // { pedidos, total, paymentIntent } → ventana de confirmación
  const pedidosRef = useRef([]);
  const { repetidos } = useYaComprados(productos);
  const clave = productos.join(',');
  // Suscripción Magna (app mensual/anual): cobro recurrente, solo tarjeta, y la tarjeta queda guardada para renovar.
  const esSuscripcion = productos.some((p) => /^app-(mensual|anual)$/.test(p));
  const subRef = useRef(null);
  // Código de descuento de un colaborador (Álvaro, 7-dic). La App no admite cupón. Se comprueba en la BD antes de pagar
  // (comprobar_cupon) y el precio final lo vuelve a calcular la BD al crear el pedido.
  const [cuponTexto, setCuponTexto] = useState('');
  const [cupon, setCupon] = useState(null); // { codigo, descuento, total }
  const [cuponError, setCuponError] = useState('');
  const [comprobando, setComprobando] = useState(false);
  const totalRef = useRef(null);
  const importeFinal = cupon ? Number(cupon.total) : Number(importe || 0);
  const precioFinal = cupon
    ? new Intl.NumberFormat({ es: 'es-ES', en: 'en-US', fr: 'fr-FR', ru: 'ru-RU' }[lang] ?? 'es-ES', { style: 'currency', currency: 'EUR' }).format(importeFinal)
    : precio;
  const token = session?.access_token;

  // Vuelta de Klarna o de la verificación del banco: Stripe redirige con ?payment_intent=…&redirect_status=…
  const vuelta = new URLSearchParams(window.location.search);
  const piVuelta = vuelta.get('payment_intent');
  const okVuelta = vuelta.get('redirect_status') === 'succeeded';

  useEffect(() => {
    if (!token || !piVuelta || !okVuelta) return;
    terminar({ id: piVuelta });
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [token, piVuelta]);

  function verificarCobro(id) {
    // La suscripción se verifica por su id (el cobro de su factura no lleva nuestros datos). Si el banco redirigió
    // (3D Secure), el id viene de sessionStorage.
    let sub = subRef.current;
    try { if (!sub && piVuelta && esSuscripcion) sub = sessionStorage.getItem('vl-pago-suscripcion'); } catch { /* sin almacenamiento */ }
    return fetch('/api/pago/verificar', {
      method: 'POST',
      headers: { 'Content-Type': 'application/json', Authorization: `Bearer ${token}` },
      body: JSON.stringify(sub ? { suscripcion: sub } : { paymentIntent: id }),
    }).catch(() => {});
  }

  // Pago completado: se confirma en el servidor (entrega las llaves), se olvida la caché de llaves para que el
  // portal abra lo comprado al momento y se enseña la ventana de confirmación.
  async function terminar(pi) {
    setEstado('pagado');
    setCompra({ pedidos: pedidosRef.current, total: totalRef.current ?? importeFinal, paymentIntent: pi?.id || null });
    await verificarCobro(pi?.id);
    try { sessionStorage.removeItem('vl-pago-suscripcion'); } catch { /* sin almacenamiento */ }
    olvidarDatos();
    onPagado?.();
  }

  // El formulario se pinta SIN crear nada (modo diferido de Stripe): el pedido y el cobro se crean al pulsar «Pagar».
  // Antes cada visita al checkout dejaba un pedido y un cobro «incompleto».
  useEffect(() => {
    if (!token || !productos.length || (piVuelta && okVuelta) || repetidos.length) return undefined; // ya lo tiene: sin formulario
    let vivo = true;
    setEstado('preparando'); setError('');
    (async () => {
      try {
        const r = await fetch('/api/pago/config');
        const json = await r.json().catch(() => ({}));
        if (!r.ok || !json.publishableKey) throw new Error(json.error || 'config');
        // Pago rápido: las tarjetas guardadas de la cuenta salen en el formulario (si falla, sin ellas).
        const sc = await fetch('/api/pago/sesion-cliente', { method: 'POST', headers: { Authorization: `Bearer ${token}` } })
          .then((x) => x.json()).catch(() => ({}));
        const Stripe = await cargarStripe();
        if (!vivo) return;
        const stripe = Stripe(json.publishableKey, { locale: lang });
        const elements = stripe.elements({
          mode: esSuscripcion ? 'subscription' : 'payment',
          amount: Math.max(50, Math.round(Number(importe || 0) * 100)),
          currency: 'eur',
          ...(sc?.customerSessionClientSecret ? { customerSessionClientSecret: sc.customerSessionClientSecret } : null),
          // Solo tarjeta y Klarna: la configuración de métodos la da el servidor (la misma que usa el cobro).
          ...(esSuscripcion ? { paymentMethodTypes: ['card'] }
            : json.paymentMethodConfiguration ? { paymentMethodConfiguration: json.paymentMethodConfiguration } : null),
          appearance: {
            theme: 'stripe',
            variables: {
              colorPrimary: C.blueDeep, colorText: C.pizarra, colorDanger: '#b3261e',
              fontFamily: 'Inter, system-ui, sans-serif', fontSizeBase: '17px', borderRadius: '12px', spacingUnit: '5px',
            },
            rules: {
              // Un rechazo del banco NO se pinta en rojo sobre la tarjeta: el motivo sale en un aviso junto al botón.
              '.Input--invalid': { color: C.pizarra, borderColor: C.line, boxShadow: 'none' },
              '.Error': { fontSize: '0px', color: 'transparent', marginTop: '0px' },
              '.Input': { border: `1px solid ${C.line}`, boxShadow: 'none', padding: '14px 16px' }, '.Label': { fontWeight: '600', color: C.blueDeep } },
          },
        });
        const pe = elements.create('payment', { layout: 'tabs', fields: { billingDetails: { name: 'never', email: 'never' } } });
        pe.mount(caja.current);
        pe.on('ready', () => vivo && setEstado('listo'));
        pe.on('change', (e) => { if (vivo && e?.value?.type) setMetodo(e.value.type); });
        stripeRef.current = stripe; elementsRef.current = elements;
      } catch (e) {
        console.error('[pago]', e.message);
        if (vivo) setEstado('error_iniciar');
      }
    })();
    return () => { vivo = false; elementsRef.current?.getElement('payment')?.destroy(); };
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [token, clave, repetidos.length]);

  async function aplicarCupon() {
    const codigo = cuponTexto.trim();
    if (!codigo || !supabase || comprobando) return;
    setComprobando(true); setCuponError('');
    const { data, error: e } = await supabase.rpc('comprobar_cupon', { p_cupon: codigo, p_productos: productos });
    setComprobando(false);
    if (e || !data?.valido) { setCupon(null); setCuponError(t('tienda.pago.cupon.no_valido')); return; }
    setCupon(data);
    elementsRef.current?.update({ amount: Math.max(50, Math.round(Number(data.total) * 100)) });
  }
  function quitarCupon() {
    setCupon(null); setCuponTexto(''); setCuponError('');
    elementsRef.current?.update({ amount: Math.max(50, Math.round(Number(importe || 0) * 100)) });
  }

  async function pagar() {
    if (estado !== 'listo' || !stripeRef.current) return;
    if (!acepta) { setFaltaAceptar(true); setError(t('tienda.pago.condiciones.falta')); return; }
    setEstado('pagando'); setError('');
    const guardarTarjeta = !esSuscripcion && guardar && metodo === 'card';
    // El formulario debe saber de antemano si la tarjeta se guarda (tiene que coincidir con el cobro del servidor).
    if (!esSuscripcion) elementsRef.current.update({ paymentMethodOptions: { card: { setupFutureUsage: guardarTarjeta ? 'off_session' : null } } });
    const { error: invalido } = await elementsRef.current.submit(); // valida la tarjeta antes de crear nada
    if (invalido) { setError(t('tienda.pago.errores.' + claveError(invalido))); setEstado('listo'); return; }
    let clientSecret;
    try {
      const r = await fetch('/api/pago/iniciar', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json', Authorization: `Bearer ${token}` },
        body: JSON.stringify({ productos, cupon: cupon?.codigo || null, guardarTarjeta, condiciones: VERSION_CONDICIONES, idioma: lang }),
      });
      const json = await r.json().catch(() => ({}));
      if (r.status === 409 && json.error === 'ya_pagado') { subRef.current = json.suscripcion || null; await terminar({ id: json.paymentIntent }); return; }
      if (r.status === 409 && json.error === 'ya_comprado') { setError(t('tienda.pago.ya_comprado')); setEstado('listo'); return; }
      if (!r.ok || !json.clientSecret) throw new Error(json.error || 'iniciar');
      clientSecret = json.clientSecret;
      subRef.current = json.suscripcion || null;
      try { if (json.suscripcion) sessionStorage.setItem('vl-pago-suscripcion', json.suscripcion); } catch { /* sin almacenamiento */ }
      pedidosRef.current = json.pedidos || [];
      if (json.total != null) totalRef.current = Number(json.total);
    } catch (e) {
      console.error('[pago]', e.message);
      setError(t('tienda.pago.error_iniciar')); setEstado('listo'); return;
    }
    const { error: fallo, paymentIntent } = await stripeRef.current.confirmPayment({
      elements: elementsRef.current,
      clientSecret,
      redirect: 'if_required',
      confirmParams: {
        return_url: window.location.href.split('#')[0], // misma página y mismos productos; Stripe añade payment_intent
        payment_method_data: { billing_details: { name: `${nombre} ${apellidos}`.trim() || undefined, email: email || undefined } },
      },
    });
    // Si Stripe devuelve un error pero el cobro sí se hizo (pasa con algunas verificaciones), cuenta como pagado:
    // así no se vuelve a pulsar «Pagar» y no hay doble cobro.
    const cobrado = paymentIntent ?? fallo?.payment_intent;
    if (cobrado?.status === 'succeeded' || cobrado?.status === 'processing') { await terminar(cobrado); return; }
    if (fallo) { setError(t('tienda.pago.errores.' + claveError(fallo))); setEstado('listo'); return; }
    setError(t('tienda.pago.errores.generico')); setEstado('listo');
  }

  if (!token) return <p style={texto}>{t('tienda.pago.sin_sesion')}</p>;

  // Ya lo tiene: no se puede volver a comprar (ni siquiera se pinta el formulario).
  if (repetidos.length && estado !== 'pagado') {
    return (
      <div role="status" style={{ borderRadius: RADIO, padding: 24, background: C.page }}>
        <span style={{ display: 'block', fontFamily: SLAB, fontWeight: 700, fontSize: 22, color: C.blueDeep }}>{t('tienda.pago.ya_tienes_titulo')}</span>
        <p style={{ ...texto, marginTop: 8 }}>{t('tienda.pago.ya_tienes_texto')}</p>
        <LocalLink to="/app/formacion" style={{ ...boton(true), textDecoration: 'none' }}>{t('tienda.pago.ir_formacion')}</LocalLink>
      </div>
    );
  }

  if (estado === 'pagado') {
    return (
      <div role="status" style={{ borderRadius: RADIO, padding: 24, background: C.page }}>
        {compra && (
          <ConfirmacionCompra compra={compra} productos={productos} nombre={`${nombre || ''} ${apellidos || ''}`.trim()} email={email}
                              onCerrar={() => setCompra(null)} />
        )}
        <span style={{ display: 'block', fontFamily: SLAB, fontWeight: 700, fontSize: 22, color: C.blueDeep }}>{t('tienda.pago.pagado_titulo')}</span>
        <p style={{ ...texto, marginTop: 8 }}>{t('tienda.pago.pagado_texto')}</p>
        <LocalLink to="/app" style={{ ...boton(true), textDecoration: 'none' }}>{t('tienda.pago.ir_panel')}</LocalLink>
      </div>
    );
  }

  return (
    <div>
      {estado === 'preparando' && <p style={texto}>{t('tienda.pago.preparando')}</p>}
      {estado === 'error_iniciar' && <p role="alert" style={{ ...texto, color: '#b3261e' }}>{t('tienda.pago.error_iniciar')}</p>}
      <div ref={caja} />
      {estado !== 'preparando' && estado !== 'error_iniciar' && esSuscripcion && (
        <p style={{ ...texto, marginTop: 18, fontSize: 16, color: C.plomo }}>{t('tienda.pago.suscripcion_tarjeta')}</p>
      )}
      {estado !== 'preparando' && estado !== 'error_iniciar' && metodo === 'card' && !esSuscripcion && (
        <label style={{
          ...texto, position: 'relative', display: 'flex', alignItems: 'center', gap: 14, marginTop: 18, padding: '14px 16px',
          borderRadius: 12, border: `1px solid ${guardar ? C.blueDeep : C.line}`, background: guardar ? C.page : 'transparent',
          cursor: 'pointer', color: C.blueDeep, transition: 'border-color .2s, background .2s',
        }}>
          <input
            type="checkbox"
            checked={guardar}
            onChange={(e) => setGuardar(e.target.checked)}
            style={{ position: 'absolute', opacity: 0, width: 1, height: 1, pointerEvents: 'none' }}
          />
          <span aria-hidden="true" style={{
            flex: '0 0 auto', width: 22, height: 22, borderRadius: 6, display: 'grid', placeItems: 'center',
            border: `1.5px solid ${guardar ? C.blueDeep : C.plomo}`, background: guardar ? C.blueDeep : '#fff',
            transition: 'background .2s, border-color .2s',
          }}>
            {guardar && (
              <svg width="14" height="14" viewBox="0 0 24 24" fill="none" stroke="#fff" strokeWidth="3" strokeLinecap="round" strokeLinejoin="round"><path d="M5 12l5 5 9-10" /></svg>
            )}
          </span>
          <span style={{ flex: 1 }}>{t('tienda.pago.guardar_tarjeta')}</span>
          <svg width="20" height="20" viewBox="0 0 24 24" fill="none" stroke={C.plomo} strokeWidth="1.8" strokeLinecap="round" strokeLinejoin="round" aria-hidden="true" style={{ flex: '0 0 auto' }}>
            <rect x="2" y="5" width="20" height="14" rx="2" /><path d="M2 10h20" />
          </svg>
        </label>
      )}
      {estado !== 'preparando' && estado !== 'error_iniciar' && !esSuscripcion && (
        <div style={{ marginTop: 18 }}>
          {cupon ? (
            <p style={{ ...texto, display: 'flex', flexWrap: 'wrap', gap: 10, alignItems: 'baseline', justifyContent: 'space-between', padding: '14px 16px', borderRadius: 12, border: `1px solid ${C.blueDeep}`, background: C.page, color: C.blueDeep }}>
              <span>{t('tienda.pago.cupon.aplicado', { codigo: cupon.codigo, descuento: Number(cupon.descuento) })}</span>
              <button type="button" onClick={quitarCupon} style={{ background: 'none', border: 'none', padding: 0, fontFamily: SANS, fontSize: 16, color: C.blueDeep, textDecoration: 'underline', textUnderlineOffset: 3, cursor: 'pointer' }}>
                {t('tienda.pago.cupon.quitar')}
              </button>
            </p>
          ) : (
            <>
              <label htmlFor="vl-pago-cupon" style={{ display: 'block', marginBottom: 8, fontFamily: SANS, fontWeight: 600, fontSize: 16, color: C.blueDeep }}>
                {t('tienda.pago.cupon.etiqueta')}
              </label>
              <div style={{ display: 'flex', gap: 10 }}>
                <input id="vl-pago-cupon" className="vl-pago-campo" value={cuponTexto} autoComplete="off"
                       onChange={(e) => { setCuponTexto(e.target.value); setCuponError(''); }}
                       onKeyDown={(e) => { if (e.key === 'Enter') { e.preventDefault(); aplicarCupon(); } }}
                       style={{ flex: 1, minWidth: 0, boxSizing: 'border-box', fontFamily: SANS, fontSize: 18, color: C.pizarra, padding: '14px 16px', borderRadius: 12, border: `1px solid ${cuponError ? '#b3261e' : C.line}`, background: '#fff', textTransform: 'uppercase' }} />
                <button type="button" onClick={aplicarCupon} disabled={!cuponTexto.trim() || comprobando}
                        style={{ flex: '0 0 auto', padding: '0 20px', borderRadius: 12, border: `1px solid ${C.blueDeep}`, background: '#fff', color: C.blueDeep, fontFamily: SANS, fontWeight: 600, fontSize: 16, cursor: cuponTexto.trim() ? 'pointer' : 'default', opacity: cuponTexto.trim() ? 1 : 0.5 }}>
                  {comprobando ? t('tienda.pago.cupon.comprobando') : t('tienda.pago.cupon.aplicar')}
                </button>
              </div>
              {cuponError && <p role="alert" style={{ ...texto, marginTop: 8, color: '#8c1d18' }}>{cuponError}</p>}
            </>
          )}
        </div>
      )}
      {estado !== 'preparando' && estado !== 'error_iniciar' && (
        <label style={{
          ...texto, position: 'relative', display: 'flex', alignItems: 'flex-start', gap: 14, marginTop: 18, padding: '14px 16px',
          borderRadius: 12, border: `1px solid ${acepta ? C.blueDeep : faltaAceptar ? '#b3261e' : C.line}`, background: acepta ? C.page : 'transparent',
          cursor: 'pointer', color: C.blueDeep, transition: 'border-color .2s, background .2s',
        }}>
          <input
            type="checkbox"
            checked={acepta}
            onChange={(e) => { setAcepta(e.target.checked); if (e.target.checked) { setFaltaAceptar(false); setError(''); } }}
            style={{ position: 'absolute', opacity: 0, width: 1, height: 1, pointerEvents: 'none' }}
          />
          <span aria-hidden="true" style={{
            flex: '0 0 auto', width: 22, height: 22, borderRadius: 6, display: 'grid', placeItems: 'center', marginTop: 2,
            border: `1.5px solid ${acepta ? C.blueDeep : C.plomo}`, background: acepta ? C.blueDeep : '#fff',
            transition: 'background .2s, border-color .2s',
          }}>
            {acepta && (
              <svg width="14" height="14" viewBox="0 0 24 24" fill="none" stroke="#fff" strokeWidth="3" strokeLinecap="round" strokeLinejoin="round"><path d="M5 12l5 5 9-10" /></svg>
            )}
          </span>
          <span style={{ flex: 1 }}>
            {t('tienda.pago.condiciones.antes')}{' '}
            <LocalLink to="/condiciones-de-compra" target="_blank" rel="noopener" onClick={(e) => e.stopPropagation()}
                       style={{ color: C.blueDeep, fontWeight: 600, textDecoration: 'underline', textUnderlineOffset: 3 }}>
              {t('tienda.pago.condiciones.enlace')}
            </LocalLink>{' '}
            {t('tienda.pago.condiciones.despues')}
          </span>
        </label>
      )}
      {error && (
        <p role="alert" style={{ ...texto, marginTop: 16, padding: '12px 16px', borderRadius: 12, background: '#fdf1f0', border: '1px solid #f3c9c4', color: '#8c1d18', display: 'flex', gap: 10, alignItems: 'flex-start' }}>
          <svg width="18" height="18" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" aria-hidden="true" style={{ flex: '0 0 auto', marginTop: 3 }}><circle cx="12" cy="12" r="9" /><path d="M12 8v5M12 16.5v.01" /></svg>
          <span>{error}</span>
        </p>
      )}
      {estado !== 'error_iniciar' && (
        <button type="button" onClick={pagar} disabled={estado !== 'listo'} style={boton(estado === 'listo')}>
          <svg width="18" height="18" viewBox="0 0 24 24" fill="none" stroke="#fff" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round" aria-hidden="true">
            <rect x="4" y="11" width="16" height="10" rx="2" />
            <path d="M8 11V7a4 4 0 0 1 8 0v4" />
          </svg>
          {estado === 'pagando' ? t('tienda.pago.procesando') : t('tienda.pago.pagar', { precio: precioFinal })}
        </button>
      )}
      <p style={{ ...texto, marginTop: 14, textAlign: 'center', color: C.plomo }}>{t('tienda.pago.seguro')}</p>
      <p style={{ ...texto, marginTop: 6, textAlign: 'center', color: C.plomo }}>
        {t('tienda.pago.dudas')}{' '}
        <button type="button" onClick={abrirChatVL} style={{ background: 'none', border: 'none', padding: 0, cursor: 'pointer', font: 'inherit', fontWeight: 600, color: C.blueDeep, textDecoration: 'underline', textUnderlineOffset: 3 }}>
          {t('tienda.pago.escribenos')}
        </button>
      </p>
    </div>
  );
}
