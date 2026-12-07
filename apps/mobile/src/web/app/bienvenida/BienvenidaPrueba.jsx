// Solo en desarrollo (/es/bienvenida-prueba): el onboarding de Magna con datos de ejemplo, sin sesión y sin
// guardar nada, para revisar las pantallas en los cuatro idiomas y en modo oscuro.
//   ?perfil=SAN-COL (cualquiera de los 12; `ninguno` = sin test) · ?paso=temperamento|elegir|virtud|magna|privado|momento
//   ?caracter=prudencia (la virtud sale del test de carácter) · ?oscuro=1
import { useEffect, useState } from 'react';
import { useSearchParams } from 'react-router-dom';
import { useT } from '../../i18n';
import { CHALLENGE_VIRTUE } from '../../account/challengeVirtues';
import { clavePerfil, partesDePerfil } from '../../lib/bienvenida.js';
import { normalizar, zonaDelDispositivo } from '../../lib/preferencias.js';
import { BEIGE, FONT_BODY } from '../tokens';
import { CSS_OSCURO, useModoOscuro } from '../modoOscuro';
import OnboardingMagna from './OnboardingMagna';

export default function BienvenidaPrueba() {
  const { t } = useT();
  useModoOscuro();
  const [params] = useSearchParams();
  const oscuro = params.get('oscuro') === '1';
  useEffect(() => {
    if (!oscuro) return undefined;
    document.documentElement.classList.add('vl-oscuro');
    return () => document.documentElement.classList.remove('vl-oscuro');
  }, [oscuro]);

  const inicial = params.get('perfil') ?? 'SAN-COL';
  const [clave, setClave] = useState(inicial === 'ninguno' ? null : partesDePerfil(inicial).primario ? inicial : 'SAN-COL');
  const [manual, setManual] = useState(false);
  const [prefs, setPrefs] = useState(() => normalizar(null, zonaDelDispositivo()));
  const [guardado, setGuardado] = useState(null);
  const caracter = params.get('caracter');
  const perfil = clave ? t(`result.profiles.${clave}`) : null;
  const desafio = clave ? t(`result.challenge_defs.${CHALLENGE_VIRTUE[clave]}`) : null;

  return (
    <div className="vl-app" style={{ minHeight: 'var(--vl-alto, 100dvh)', background: BEIGE, fontFamily: FONT_BODY }}>
      <link rel="stylesheet" href="https://fonts.googleapis.com/css2?family=Roboto:wght@400;500;600;700&family=Roboto+Slab:wght@400;700&display=swap" />
      <style>{`${CSS_OSCURO} .vl-app * { box-sizing: border-box; }`}</style>
      <main style={{ padding: '0 clamp(18px, 4vw, 56px)' }}>
        <OnboardingMagna
          d={{
            clave, ...partesDePerfil(clave), manual,
            virtud: { nombre: caracter ? t(`portal.hoy.virtudes.${caracter}`) : desafio?.name ?? '', texto: perfil?.reto ?? '', porCaracter: Boolean(caracter) },
          }}
          prefs={prefs} setPrefs={setPrefs} guardado={guardado}
          pasoInicial={params.get('paso')}
          onElegir={async (p, s) => { setClave(clavePerfil(p, s)); setManual(true); }}
          onTerminar={() => { setGuardado('guardando'); setTimeout(() => setGuardado(null), 900); }}
        />
      </main>
    </div>
  );
}
