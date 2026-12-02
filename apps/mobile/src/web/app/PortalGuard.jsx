import { useEffect, useState } from 'react';
import { Navigate, useLocation } from 'react-router-dom';
import { useT, useLocalPath, pathForLang, stripLangFromPath } from '../i18n';
import SEO from '../components/SEO';
import { useSession } from '../account/useSession';
import { useAcceso } from '../account/useAcceso';
import { onboardingEnMemoria, onboardingHecho } from '../account/onboarding';
import { guardarIdiomaCuenta, idiomaDeLaCuenta, idiomaEnMemoria } from '../account/idiomaCuenta';
import { idiomaAlQueIr } from '../lib/idiomaCuenta.js';
import { FONT_BODY, FONT_SLAB, LINE, NAVY, PAPER, BEIGE, RADIO_PILL, eyebrow, parrafo, tarjeta } from './tokens';
import AppShell, { Cargando } from './AppShell';

// ¿Ha terminado el onboarding del portal? undefined mientras se comprueba. Se vuelve a mirar en cada cambio
// de pantalla (de la memoria, sin red): al terminar la bienvenida se marca como hecho y, si no, al navegar
// a /app este guardia seguiría con el «no» del principio y le devolvería a la bienvenida en bucle.
function useOnboardingHecho(userId, pathname) {
  const [hecho, setHecho] = useState(undefined);
  useEffect(() => {
    if (!userId) return undefined;
    let vivo = true;
    onboardingHecho(userId).then((v) => { if (vivo) setHecho(v); });
    return () => { vivo = false; };
  }, [userId, pathname]);
  if (!userId) return undefined;
  // Lo que hay en memoria manda sobre el estado (que se actualiza un render después).
  return onboardingEnMemoria(userId) ?? hecho;
}

// Idioma de la cuenta (profiles.locale; account/idiomaCuenta.js). undefined mientras se comprueba.
function useIdiomaCuenta(userId) {
  const [idioma, setIdioma] = useState(undefined);
  const [vuelta, setVuelta] = useState(0);
  useEffect(() => {
    if (!userId) return undefined;
    let vivo = true;
    idiomaDeLaCuenta(userId).then((v) => { if (vivo) setIdioma(v); });
    return () => { vivo = false; };
  }, [userId, vuelta]);
  if (!userId) return { idioma: undefined, recargar: () => {} };
  const enMemoria = idiomaEnMemoria(userId);
  return { idioma: enMemoria !== undefined ? enMemoria : idioma, recargar: () => setVuelta((n) => n + 1) };
}

// Sin idioma guardado no se entra en el portal: se elige aquí (una vez; luego solo lo cambia el equipo).
// Cada opción en su propio idioma, porque aún no sabemos cuál lee.
const OPCIONES_IDIOMA = [
  { code: 'es', label: 'Español', titulo: 'Elige el idioma de tu cuenta' },
  { code: 'en', label: 'English', titulo: 'Choose the language of your account' },
  { code: 'fr', label: 'Français', titulo: 'Choisissez la langue de votre compte' },
  { code: 'ru', label: 'Русский', titulo: 'Выберите язык вашей учётной записи' },
];
function ElegirIdioma({ userId, alElegir }) {
  const [guardando, setGuardando] = useState(null);
  const [error, setError] = useState(false);
  async function elegir(code) {
    setGuardando(code); setError(false);
    try { await guardarIdiomaCuenta(userId, code); alElegir(code); } catch { setError(true); setGuardando(null); }
  }
  return (
    <div style={{ minHeight: '100vh', background: BEIGE, display: 'grid', placeItems: 'center', padding: 16 }}>
      <section style={{ ...tarjeta, width: '100%', maxWidth: 460 }}>
        <div style={eyebrow}>Virtuous Leadership</div>
        {OPCIONES_IDIOMA.map((o) => (
          <div key={o.code} style={{ fontFamily: FONT_SLAB, fontSize: o.code === 'es' ? 22 : 16, fontWeight: 600, color: NAVY, margin: o.code === 'es' ? '10px 0 4px' : '2px 0' }}>{o.titulo}</div>
        ))}
        <div role="group" style={{ display: 'grid', gridTemplateColumns: 'repeat(2, 1fr)', gap: 10, marginTop: 18 }}>
          {OPCIONES_IDIOMA.map((o) => (
            <button key={o.code} type="button" disabled={Boolean(guardando)} onClick={() => elegir(o.code)} style={{
              fontFamily: FONT_BODY, fontSize: 16, fontWeight: 600, color: guardando === o.code ? PAPER : NAVY,
              background: guardando === o.code ? NAVY : 'none', border: `1.5px solid ${guardando === o.code ? NAVY : LINE}`,
              borderRadius: RADIO_PILL, padding: '12px 16px', cursor: guardando ? 'default' : 'pointer',
            }}>{o.label}</button>
          ))}
        </div>
        {error && <p role="alert" style={{ ...parrafo, color: '#991b1b', margin: '14px 0 0' }}>No se ha podido guardar. / Could not be saved.</p>}
      </section>
    </div>
  );
}

export default function PortalGuard() {
  const session = useSession();
  const { lang } = useT();
  const lp = useLocalPath();
  const { pathname, search, hash } = useLocation();
  const acceso = useAcceso(Boolean(session));
  // Una cuenta, un idioma (profiles.locale): el portal solo se ve en el de la cuenta.
  const { idioma, recargar: recargarIdioma } = useIdiomaCuenta(session?.user?.id ?? null);
  const onboarding = useOnboardingHecho(acceso ? session?.user?.id : null, pathname);

  if (session === undefined) return <Cargando />;
  if (!session) return <Navigate to={lp('/login')} replace />;
  if (acceso === undefined) return <Cargando />;
  if (!acceso) return <Navigate to={lp('/tests/temperamento/gracias')} replace />;
  if (idioma === undefined) return <Cargando />;
  if (idioma === null) return <ElegirIdioma userId={session.user.id} alElegir={recargarIdioma} />;
  // Entra por otro idioma: a la misma pantalla en el de su cuenta.
  const irA = idiomaAlQueIr(lang, idioma);
  if (irA) return <Navigate to={pathForLang(stripLangFromPath(pathname), irA) + search + hash} replace />;
  // Onboarding obligatorio: quien no lo ha terminado va a la bienvenida, entre por donde entre.
  const enBienvenida = pathname === lp('/app/bienvenida');
  if (onboarding === undefined && !enBienvenida) return <Cargando />;
  if (onboarding === false && !enBienvenida) return <Navigate to={lp('/app/bienvenida')} replace />;

  return (
    <>
      <SEO title="App | Virtuous Leadership" description="Tu espacio" path="/app" noindex={true} />
      <AppShell user={session.user} />
    </>
  );
}
