// «Solo falta un detalle»: el año de nacimiento, cuando la cuenta no lo tiene.
//
// La API de Magna (el reto de cada día, la reflexión guiada, la misión) solo responde a quien tiene el año de
// nacimiento en el perfil: sin él contesta 403 `edad_desconocida`. En la web ese dato se pide al acabar el test;
// en la app se pide aquí, una vez, en cuanto hace falta: se guarda en el perfil (profiles.birth_year, el mismo
// campo de Mi cuenta → Configuración) y la llamada que lo necesitaba se repite sola (ver PortalWeb.tsx).
import { useEffect, useRef, useState } from 'react';

import { useT } from '../web/i18n';
import { supabase } from '../web/account/supabase';
import { ERROR_DK, FONT_BODY, FONT_SLAB, INK, LINE, MUTED, NAVY, PAPER, RADIO_CAMPO, RADIO_TARJETA, SOMBRA_XL, botonContorno, botonSobreClaro } from '../web/app/tokens';

let abrir: (() => Promise<boolean>) | null = null;

/** Pide el año de nacimiento. Resuelve `true` si se ha guardado y `false` si la persona lo deja para luego. */
export const pedirAnioDeNacimiento = (): Promise<boolean> => (abrir ? abrir() : Promise.resolve(false));

export function DatoQueFalta() {
  const t = useT().t as unknown as (clave: string, valores?: Record<string, unknown>) => string;
  const [abierta, setAbierta] = useState(false);
  const [anio, setAnio] = useState('');
  const [error, setError] = useState<string | null>(null);
  const [guardando, setGuardando] = useState(false);
  const espera = useRef<{ promesa: Promise<boolean>; resolver: (ok: boolean) => void } | null>(null);

  useEffect(() => {
    abrir = () => {
      // Varias llamadas a la vez (el reto y la reflexión, p. ej.) comparten la misma pregunta.
      if (!espera.current) {
        let resolver: (ok: boolean) => void = () => {};
        const promesa = new Promise<boolean>((r) => { resolver = r; });
        espera.current = { promesa, resolver };
        setAnio(''); setError(null); setAbierta(true);
      }
      return espera.current.promesa;
    };
    return () => { abrir = null; };
  }, []);

  const cerrar = (ok: boolean) => {
    espera.current?.resolver(ok);
    espera.current = null;
    setAbierta(false);
  };

  async function guardar() {
    const ahora = new Date().getFullYear();
    const n = Number(anio);
    if (!anio) return setError(String(t('gate.errors.year_required')));
    if (!/^\d{4}$/.test(anio) || n < 1900 || n > ahora) return setError(String(t('gate.errors.year_range', { max: ahora })));
    // Un menor de 14 necesita la autorización de su tutor, que solo se pide al crear la cuenta (como en la web).
    if (ahora - n < 14) return setError(String(t('gate.faltan.menor')));
    setGuardando(true); setError(null);
    try {
      if (!supabase) throw new Error('sin Supabase');
      const { data } = await supabase.auth.getSession();
      const id = data.session?.user?.id;
      if (!id) throw new Error('sin sesión');
      const { error: fallo } = await supabase.from('profiles').update({ birth_year: n }).eq('id', id);
      if (fallo) throw fallo;
      cerrar(true);
    } catch {
      setError(String(t('gate.faltan.error')));
    } finally {
      setGuardando(false);
    }
  }

  if (!abierta) return null;
  return (
    <div role="dialog" aria-modal="true" aria-labelledby="vl-dato-titulo" className="vl-dato"
         style={{ position: 'fixed', inset: 0, zIndex: 3000, display: 'grid', placeItems: 'center', padding: 'calc(16px + var(--vl-st, 0px)) 16px calc(16px + var(--vl-sb, 0px))', background: 'rgba(15,29,56,0.45)', boxSizing: 'border-box' }}>
      <style>{`@keyframes vl-dato-entra { from { opacity: 0; transform: translateY(12px); } to { opacity: 1; transform: none; } }
        .vl-dato > form { animation: vl-dato-entra 240ms cubic-bezier(.22,.61,.36,1) backwards; }
        @media (prefers-reduced-motion: reduce) { .vl-dato > form { animation: none; } }`}</style>
      <form onSubmit={(e) => { e.preventDefault(); if (!guardando) guardar(); }} noValidate
            style={{ width: '100%', maxWidth: 400, boxSizing: 'border-box', background: PAPER, borderRadius: RADIO_TARJETA, boxShadow: SOMBRA_XL, padding: '24px 20px 20px', textAlign: 'left' }}>
        <h2 id="vl-dato-titulo" style={{ fontFamily: FONT_SLAB, fontSize: 22, fontWeight: 700, color: NAVY, lineHeight: 1.2, margin: 0 }}>{t('gate.faltan.title')}</h2>
        <p style={{ fontFamily: FONT_BODY, fontSize: 15, lineHeight: 1.5, color: MUTED, margin: '10px 0 18px' }}>{t('gate.faltan.intro')}</p>
        <label htmlFor="vl-dato-anio" style={{ display: 'block', fontFamily: FONT_BODY, fontSize: 14, fontWeight: 600, color: INK, marginBottom: 6 }}>{t('gate.fields.year')}</label>
        {/* 16 px o más: con menos, iOS amplía la página al enfocar el campo. */}
        <input id="vl-dato-anio" type="text" inputMode="numeric" pattern="[0-9]*" maxLength={4} autoComplete="bday-year" placeholder="1985"
               value={anio} onChange={(e) => { setAnio(e.target.value.replace(/\D/g, '').slice(0, 4)); setError(null); }}
               aria-invalid={Boolean(error)} aria-describedby={error ? 'vl-dato-error' : undefined}
               style={{ width: '100%', boxSizing: 'border-box', fontFamily: FONT_BODY, fontSize: 20, padding: '12px 14px', borderRadius: RADIO_CAMPO, border: `1px solid ${error ? ERROR_DK : LINE}`, color: INK, background: PAPER, fontVariantNumeric: 'tabular-nums' }} />
        {error && <p id="vl-dato-error" role="alert" style={{ fontFamily: FONT_BODY, fontSize: 14, lineHeight: 1.4, color: ERROR_DK, margin: '8px 0 0' }}>{error}</p>}
        <div style={{ display: 'flex', gap: 10, marginTop: 20 }}>
          <button type="button" onClick={() => cerrar(false)} disabled={guardando} style={{ ...botonContorno, flex: 1, fontSize: 16, padding: '13px 12px' }}>{t('app.dato.ahora_no')}</button>
          <button type="submit" disabled={guardando} style={{ ...botonSobreClaro, flex: 1, fontSize: 16, padding: '13px 12px', opacity: guardando ? 0.6 : 1 }}>{guardando ? t('app.dato.guardando') : t('app.dato.guardar')}</button>
        </div>
      </form>
    </div>
  );
}
