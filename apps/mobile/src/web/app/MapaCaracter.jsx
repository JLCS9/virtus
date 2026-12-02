import { useNavigate, useSearchParams } from 'react-router-dom';
import { LocalLink as Link, useLocalPath, useT, tx, perezoso } from '../i18n';
import { fetchLatestCharacter } from '../account/account';
import { useDatos } from '../account/useDatos';
import { useSession } from '../account/useSession';
import { extremos, resultadoCaracter } from '../lib/virtudes.js';
import { INK, MUTED, NAVY, FONT_BODY, botonSobreClaro, eyebrow, parrafo, tarjeta, titulo, LOCALES_FECHA } from './tokens';
import { IconoFlecha } from './Iconos';
import { EsqueletoTarjeta } from './Esqueleto';
import { VirtudesRadar } from './Radar';

const DEMO = { self: { magnanimidad: 72, humildad: 55, prudencia: 63, fortaleza: 48, dominio: 60, justicia: 70 } };

// Textos de cada virtud y notas por temperamento: en src/i18n/*.js → portal.miperfil.caracter.{texto,temp}.
export const TEXTO_VIRTUD = perezoso(() => tx('portal.miperfil.caracter.texto'));

export function notaTemperamento(tempClave, virtudClave, tipo) {
  if (!tempClave) return null;
  const primario = tempClave.split('-')[0];
  const mapa = tx(`portal.miperfil.caracter.temp.${primario}.${tipo}`);
  if (!mapa || typeof mapa !== 'object') return null;
  return mapa[virtudClave] ?? mapa.generico ?? null;
}

export default function MapaCaracter({ tempClave }) {
  const { t, lang } = useT(); const m = (k, v) => t('portal.miperfil.caracter.' + k, v);
  const [params] = useSearchParams();
  const session = useSession();
  const userId = session?.user?.id;
  const { datos, listo, error } = useDatos(userId ? `caracter:${userId}` : null, async () => (await fetchLatestCharacter()) ?? null);
  const fila = listo ? datos : error ? null : undefined; // undefined = cargando por primera vez
  const navigate = useNavigate();
  const lp = useLocalPath();

  const demo = (process.env.NODE_ENV !== 'production') && params.has('demo');
  const resultado = resultadoCaracter(demo ? DEMO : fila?.result);
  if (fila === undefined && !demo) return <EsqueletoTarjeta alto={420} />;

  if (!resultado) {
    return (
      <section style={{ ...tarjeta, flex: 1 }} aria-label={m('virtudes')}>
        <div style={eyebrow}>{m('virtudes')}</div>
        <h2 style={{ ...titulo(26), margin: '10px 0 8px' }}>{m('vacio_titulo')}</h2>
        <p style={{ ...parrafo, marginBottom: 6 }}>{m('vacio_texto')}</p>
        <p style={{ ...parrafo, fontSize: 13.5, marginBottom: 18 }}>{m('vacio_sesion')}</p>
        <Link to="/tests/caracter?desde=portal" style={botonSobreClaro}>{m('hacer')} <IconoFlecha width={18} height={18} /></Link>
      </section>
    );
  }

  const { valores } = resultado;
  const { mayor, menor } = extremos(valores);
  const fecha = fila?.taken_at ? new Date(fila.taken_at).toLocaleDateString(LOCALES_FECHA[lang] ?? 'es-ES', { day: 'numeric', month: 'long' }) : null;
  const textoMayor = TEXTO_VIRTUD[mayor.clave];
  const textoMenor = TEXTO_VIRTUD[menor.clave];
  const notaMayor = notaTemperamento(tempClave, mayor.clave, 'mayor');
  const notaMenor = notaTemperamento(tempClave, menor.clave, 'menor');

  return (
    <section style={{ ...tarjeta, flex: 1, display: 'flex', flexDirection: 'column' }} aria-label={m('virtudes')}>
      <div style={eyebrow}>{m('mapa')}{fecha ? ` · ${fecha}` : ''}</div>

      <div className="vl-caracter-grid" style={{ flex: 1 }}>
        <style>{`
          .vl-caracter-grid { margin-top: 8px; }
          @media (min-width: 860px) {
            .vl-caracter-grid { display: grid; grid-template-columns: 1fr 1fr; gap: 20px; align-items: center; }
          }
        `}</style>

        <div>
          <VirtudesRadar valores={valores} />
        </div>

        <div>
          <p style={{ fontFamily: FONT_BODY, fontSize: 14.5, color: INK, margin: '0 0 4px', lineHeight: 1.5 }}>
            {m('mas_fuerte')} <strong style={{ color: NAVY }}>{t('portal.cuenta.virtud.' + mayor.clave)}</strong> ({Math.round(mayor.valor)}%).
          </p>
          <p style={{ fontFamily: FONT_BODY, fontSize: 13.5, color: MUTED, margin: '0 0 14px', lineHeight: 1.5 }}>
            {notaMayor || textoMayor?.bien}
          </p>

          <p style={{ fontFamily: FONT_BODY, fontSize: 14.5, color: INK, margin: '0 0 4px', lineHeight: 1.5 }}>
            {m('cultivar')} <strong style={{ color: NAVY }}>{t('portal.cuenta.virtud.' + menor.clave)}</strong> ({Math.round(menor.valor)}%).
          </p>
          <p style={{ fontFamily: FONT_BODY, fontSize: 13.5, color: MUTED, margin: '0 0 4px', lineHeight: 1.5 }}>
            {notaMenor || textoMenor?.cultivar}
          </p>

          <button type="button" onClick={() => navigate(lp('/app/caracter'))} style={{
            display: 'flex', alignItems: 'center', gap: 6, marginTop: 16,
            background: 'none', border: 'none', cursor: 'pointer', padding: 0,
            fontFamily: FONT_BODY, fontSize: 14, fontWeight: 600, color: NAVY,
          }}>
            {m('ver_mas')}
          </button>
        </div>
      </div>
    </section>
  );
}
