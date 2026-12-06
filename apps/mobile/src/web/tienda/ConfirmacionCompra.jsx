import { useEffect, useState } from 'react';
import { useT, LocalLink } from '../i18n';
import { supabase } from '../account/supabase';
import { C, SLAB, SANS, RADIO } from './estilo';

// Ventana de confirmación tras pagar (Álvaro, 5-dic: «clave, absolutamente clave»). Se abre sola al completarse el
// pago, en la web (/tienda/pago) y en el portal (/app/pago):
//   · nº de pedido, importe, nombre y cuenta con la que se ha comprado;
//   · hasta cuándo tiene el acceso (la fecha la pone la BD al entregar las llaves: mis_accesos());
//   · un pequeño onboarding de tres pasos y el botón para empezar (el curso comprado o la formación).
// Debajo se queda el «¡Pago completado!» con «Ir a mi panel».

const llaveDe = (productos) => (productos.includes('formacion') ? 'cursos' : productos.find((p) => /^curso-\d+$/.test(p)));

const euros = (n, lang) => new Intl.NumberFormat({ es: 'es-ES', en: 'en-US', fr: 'fr-FR', ru: 'ru-RU' }[lang] ?? 'es-ES', { style: 'currency', currency: 'EUR' }).format(Number(n) || 0);

export default function ConfirmacionCompra({ compra, productos, nombre, email, onCerrar }) {
  const { t, lang } = useT();
  const c = (k, v) => t('tienda.pago.confirmacion.' + k, v);
  const [numeros, setNumeros] = useState(() => (compra.pedidos || []).map((p) => p.numero).filter(Boolean));
  const [hasta, setHasta] = useState(null);

  useEffect(() => {
    const esc = (e) => e.key === 'Escape' && onCerrar();
    window.addEventListener('keydown', esc);
    return () => window.removeEventListener('keydown', esc);
  }, [onCerrar]);

  // Fecha de fin del acceso y, si faltan (vuelta de Klarna), los números de pedido.
  useEffect(() => {
    if (!supabase) return;
    let vivo = true;
    (async () => {
      const llave = llaveDe(productos);
      for (let i = 0; i < 4 && vivo; i += 1) { // las llaves se entregan en el servidor: unos segundos como mucho
        const { data } = await supabase.rpc('mis_accesos');
        const fila = (data || []).filter((f) => f.producto === llave).sort((a, b) => String(b.hasta).localeCompare(String(a.hasta)))[0];
        if (fila) { if (vivo) setHasta(fila.hasta ?? 'sin_fin'); break; }
        await new Promise((r) => setTimeout(r, 1500));
      }
      if (!numeros.length) {
        const { data } = await supabase.from('tienda_pedidos').select('numero').in('producto_id', productos).eq('estado', 'pagado')
          .order('pagado_en', { ascending: false }).limit(productos.length);
        if (vivo && data?.length) setNumeros(data.map((p) => p.numero));
      }
    })();
    return () => { vivo = false; };
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, []);

  const curso = productos.length === 1 && /^curso-\d+$/.test(productos[0]) ? productos[0] : null;
  const destino = curso ? `/app/formacion/${curso}` : '/app/formacion';
  const fechaHasta = hasta && hasta !== 'sin_fin'
    ? new Date(hasta).toLocaleDateString({ es: 'es-ES', en: 'en-US', fr: 'fr-FR', ru: 'ru-RU' }[lang] ?? 'es-ES', { day: 'numeric', month: 'long', year: 'numeric' })
    : null;

  const fila = (etiqueta, valor) => (
    <div style={{ display: 'flex', justifyContent: 'space-between', gap: 16, padding: '10px 0', borderTop: `1px solid ${C.line}` }}>
      <span style={{ fontFamily: SANS, fontSize: 15, color: C.plomo }}>{etiqueta}</span>
      <span style={{ fontFamily: SANS, fontSize: 16, fontWeight: 600, color: C.blueDeep, textAlign: 'right', overflowWrap: 'anywhere' }}>{valor}</span>
    </div>
  );
  const pasos = [c('paso_1'), curso ? c('paso_2_curso') : c('paso_2_formacion'), c('paso_3')];

  return (
    <div role="dialog" aria-modal="true" aria-labelledby="vl-compra-titulo" onClick={onCerrar}
         style={{ position: 'fixed', inset: 0, zIndex: 1100, background: 'rgba(15,29,56,0.5)', display: 'grid', placeItems: 'center', padding: 16 }}>
      <div onClick={(e) => e.stopPropagation()}
           style={{ background: '#fff', borderRadius: 24, width: 'min(560px, 100%)', maxHeight: '92vh', overflow: 'auto', boxSizing: 'border-box', padding: 'clamp(22px, 4vw, 36px)', boxShadow: '0 18px 48px rgba(15,29,56,0.3)' }}>
        <div style={{ display: 'flex', alignItems: 'center', gap: 14 }}>
          <span aria-hidden style={{ width: 48, height: 48, borderRadius: '50%', background: C.blueDeep, display: 'grid', placeItems: 'center', flex: '0 0 auto' }}>
            <svg width="24" height="24" viewBox="0 0 24 24" fill="none" stroke="#fff" strokeWidth="2.6" strokeLinecap="round" strokeLinejoin="round"><path d="M5 12l5 5 9-10" /></svg>
          </span>
          <div>
            <h2 id="vl-compra-titulo" style={{ margin: 0, fontFamily: SLAB, fontWeight: 700, fontSize: 24, color: C.blueDeep }}>{c('titulo')}</h2>
            <p style={{ margin: '2px 0 0', fontFamily: SANS, fontSize: 16, color: C.plomo }}>{c('subtitulo')}</p>
          </div>
        </div>

        <div style={{ marginTop: 22 }}>
          {fila(c('pedido'), numeros.length ? numeros.map((n) => `nº ${n}`).join(' · ') : '…')}
          {fila(c('importe'), euros(compra.total, lang))}
          {nombre && fila(c('nombre'), nombre)}
          {email && fila(c('cuenta'), email)}
          {fila(c('acceso'), hasta === 'sin_fin' ? c('acceso_sin_fin') : fechaHasta ? c('acceso_hasta', { fecha: fechaHasta }) : '…')}
        </div>

        <div style={{ marginTop: 22, padding: '18px 20px', borderRadius: 16, background: C.page }}>
          <strong style={{ display: 'block', fontFamily: SLAB, fontSize: 18, color: C.blueDeep, marginBottom: 12 }}>{c('empezar_titulo')}</strong>
          <ol style={{ margin: 0, padding: 0, listStyle: 'none', display: 'grid', gap: 10 }}>
            {pasos.map((p, i) => (
              <li key={i} style={{ display: 'flex', gap: 12, alignItems: 'flex-start' }}>
                <span aria-hidden style={{ flex: '0 0 auto', width: 26, height: 26, borderRadius: '50%', background: '#fff', border: `1.5px solid ${C.gold}`, color: C.blueDeep, fontFamily: SANS, fontWeight: 700, fontSize: 14, display: 'grid', placeItems: 'center' }}>{i + 1}</span>
                <span style={{ fontFamily: SANS, fontSize: 16, lineHeight: 1.5, color: C.pizarra }}>{p}</span>
              </li>
            ))}
          </ol>
        </div>

        <div style={{ display: 'flex', gap: 10, flexWrap: 'wrap', marginTop: 22 }}>
          <LocalLink to={destino} style={{ flex: '1 1 220px', display: 'inline-flex', justifyContent: 'center', alignItems: 'center', padding: '16px 24px', borderRadius: RADIO, background: C.gold, color: '#fff', fontFamily: SANS, fontWeight: 600, fontSize: 17, textDecoration: 'none' }}>
            {curso ? c('boton_curso') : c('boton_formacion')}
          </LocalLink>
          <LocalLink to="/app" style={{ flex: '1 1 160px', display: 'inline-flex', justifyContent: 'center', alignItems: 'center', padding: '16px 24px', borderRadius: RADIO, border: `1px solid ${C.line}`, color: C.blueDeep, fontFamily: SANS, fontWeight: 600, fontSize: 16, textDecoration: 'none' }}>
            {t('tienda.pago.ir_panel')}
          </LocalLink>
        </div>
      </div>
    </div>
  );
}
