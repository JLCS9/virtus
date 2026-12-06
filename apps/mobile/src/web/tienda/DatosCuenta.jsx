import { useState } from 'react';
import { useT } from '../i18n';

// Paso 1 del checkout cuando ya hay sesión: no se piden datos. Se dice con qué cuenta compra (la compra queda
// asociada a ella) y un desplegable «Verificar mis datos» enseña nombre, apellidos y correo con un lápiz para
// editarlos. Lo usan la web (/tienda/pago) y el portal (/app/pago); `estilos` trae la tipografía de cada sitio.
export default function DatosCuenta({ email, nombre, apellidos, onEditar, estilos }) {
  const { t } = useT();
  const [abierto, setAbierto] = useState(false);
  const { texto, fuerte, suave, acento, linea } = estilos;
  const filas = [
    [t('tienda.pago.nombre'), nombre],
    [t('tienda.pago.apellidos'), apellidos],
    [t('tienda.pago.email'), email],
  ];
  return (
    <div>
      <div style={{ marginBottom: 12 }}>
        <span style={{ ...fuerte, display: 'block', fontSize: 18 }}>{`${nombre || ''} ${apellidos || ''}`.trim() || email}</span>
        <span style={{ ...suave, display: 'block', fontSize: 16, marginTop: 2, overflowWrap: 'anywhere' }}>{email}</span>
      </div>
      <p style={{ ...texto, margin: 0, overflowWrap: 'anywhere' }}>{t('tienda.pago.cuenta_resumen', { email })}</p>

      <button
        type="button"
        onClick={() => setAbierto((v) => !v)}
        aria-expanded={abierto}
        aria-controls="vl-pago-mis-datos"
        style={{
          marginTop: 14, padding: 0, border: 'none', background: 'none', cursor: 'pointer',
          display: 'inline-flex', alignItems: 'center', gap: 6, ...fuerte, fontSize: 16, color: acento,
        }}
      >
        {t('tienda.pago.verificar_datos')}
        <svg width="14" height="14" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2.2" strokeLinecap="round" strokeLinejoin="round" aria-hidden="true"
          style={{ transform: abierto ? 'rotate(180deg)' : 'none', transition: 'transform .2s' }}>
          <path d="M6 9l6 6 6-6" />
        </svg>
      </button>

      {abierto && (
        <div id="vl-pago-mis-datos" style={{
          marginTop: 12, padding: '6px 16px', borderRadius: 14, border: `1px solid ${linea}`,
          display: 'flex', alignItems: 'flex-start', gap: 12,
        }}>
          <dl style={{ flex: 1, minWidth: 0, margin: 0 }}>
            {filas.map(([etiqueta, valor], i) => (
              <div key={etiqueta} style={{ padding: '10px 0', borderTop: i ? `1px solid ${linea}` : 'none' }}>
                <dt style={{ ...suave, fontSize: 14 }}>{etiqueta}</dt>
                <dd style={{ ...texto, margin: '2px 0 0', color: fuerte.color, overflowWrap: 'anywhere' }}>{valor || '—'}</dd>
              </div>
            ))}
          </dl>
          <button
            type="button"
            onClick={onEditar}
            aria-label={t('tienda.pago.editar_datos')}
            title={t('tienda.pago.editar_datos')}
            style={{
              flex: '0 0 auto', marginTop: 8, width: 40, height: 40, borderRadius: '50%', border: 'none', background: 'transparent',
              display: 'grid', placeItems: 'center', cursor: 'pointer', color: acento,
            }}
          >
            <svg width="18" height="18" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="1.8" strokeLinecap="round" strokeLinejoin="round" aria-hidden="true">
              <path d="M12 20h9" />
              <path d="M16.5 3.5a2.1 2.1 0 0 1 3 3L7 19l-4 1 1-4Z" />
            </svg>
          </button>
        </div>
      )}
    </div>
  );
}
