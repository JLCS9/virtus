import { useEffect, useRef, useState } from 'react';
import { useNavigate } from 'react-router-dom';
import { LocalLink as Link, useT, useLocalPath } from '../i18n';
import SEO from '../components/SEO';
import { supabase, accountsEnabled } from '../account/supabase';
import { useSession } from '../account/useSession';
import { fetchLatestTemperament, fetchFirstName } from '../account/account';
import { CHALLENGE_VIRTUE } from '../account/challengeVirtues';
import { claveTemperamento } from '../lib/virtudes.js';
import {
  NAVY, NAVY_SOFT, NAVY_DEEP, GOLD, GOLD_DEEP,
  PAPER, BEIGE, INK, MUTED, LINE,
  FONT_SLAB, FONT_BODY, TEMP_COLORS,
  styles,
} from '../temaApp';
import { Card, Title, PrimaryButton } from '../account/ui';
import RetosCard from '../account/RetosCard';
import logoBlanco from '../assets/logo-blanco.png';
import { olvidarAcceso } from '../account/useAcceso';
import { olvidarDatos } from '../account/useDatos';
import { useLlaves } from '../account/useLlaves';
import { escenarioDe } from '../lib/escenarios.js';
import { useVistaNueva } from '../tienda/vistaNueva';
import { cargarFuentesPortal } from '../app/fuentes';

const PAGE_PATH_FALLBACK = '/tests/temperamento/gracias';

const VIMEO_IDS = {
  es: '1097779558',
  en: '1097779135',
  fr: '1107663493',
};

const CTA_URLS = {
  es: 'https://alexhavard.com/es/landing-sesion-alex-havard-corta/',
  en: 'https://alexhavard.com/landing-session-alex-havard-corta/',
  fr: 'https://alexhavard.com/fr/landing-seance-alex-havard-corta/',
};

export default function TestTemperamentoGracias() {
  // Mismas tipografías que el portal y que los tests (antes cargaba Cormorant e Inter, que no usa).
  useEffect(() => { cargarFuentesPortal(); }, []);
  const { t } = useT();
  const session = useSession();

  if (!accountsEnabled) {
    return <FallbackGracias />;
  }

  return (
    <>
      <SEO
        title={`${t('test_gracias.title')} | Virtuous Leadership`}
        description={t('test_gracias.intro')}
        path={PAGE_PATH_FALLBACK}
        noindex={false}
      />
      {session === undefined ? (
        <Shell><Loading /></Shell>
      ) : session ? (
        <>
          <ResultsLanding user={session.user} />
        </>
      ) : (
        <FallbackGracias />
      )}
    </>
  );
}

// Quien tiene cuenta pero no suscripción acaba siempre aquí (el portal le redirige), y la única forma
// de cerrar sesión estaba dentro del portal. Esta página no lleva la cabecera del sitio, así que tiene
// la suya: logo a la izquierda (lleva a la home) y, a la derecha, un menú de hamburguesa con «Cerrar
// sesión». Al salir se olvida lo guardado en memoria (acceso y datos) y vuelve a la home.
function CabeceraSesion() {
  const { t } = useT();
  const navigate = useNavigate();
  const lp = useLocalPath();
  const [abierto, setAbierto] = useState(false);
  const [saliendo, setSaliendo] = useState(false);
  const caja = useRef(null);

  useEffect(() => {
    if (!abierto) return undefined;
    const fuera = (e) => { if (caja.current && !caja.current.contains(e.target)) setAbierto(false); };
    const tecla = (e) => { if (e.key === 'Escape') setAbierto(false); };
    document.addEventListener('mousedown', fuera);
    document.addEventListener('keydown', tecla);
    return () => { document.removeEventListener('mousedown', fuera); document.removeEventListener('keydown', tecla); };
  }, [abierto]);

  const salir = async () => {
    setSaliendo(true);
    try {
      olvidarAcceso();
      olvidarDatos();
      await supabase.auth.signOut({ scope: 'local' });
    } finally {
      navigate(lp('/'), { replace: true });
    }
  };

  return (
    <header style={{ position: 'sticky', top: 0, zIndex: 50, background: NAVY_DEEP, borderBottom: '1px solid rgba(255,255,255,0.08)' }}>
      <div style={{
        maxWidth: 1296, margin: '0 auto', boxSizing: 'border-box', padding: '18px clamp(20px,4vw,48px)',
        display: 'flex', alignItems: 'center', justifyContent: 'space-between',
      }}>
        <Link to="/" aria-label="Virtuous Leadership" style={{ display: 'flex' }}>
          <img src={logoBlanco} alt="Virtuous Leadership" height="34" style={{ display: 'block', height: 34, width: 'auto' }} />
        </Link>
        <div ref={caja} style={{ position: 'relative' }}>
          <button type="button" onClick={() => setAbierto((a) => !a)} aria-label="Menu" aria-expanded={abierto} aria-haspopup="menu"
            style={{ background: 'transparent', border: 0, padding: 8, cursor: 'pointer', color: PAPER, display: 'grid', placeItems: 'center' }}>
            <svg width="24" height="24" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" aria-hidden="true">
              {abierto
                ? <><line x1="6" y1="6" x2="18" y2="18" /><line x1="6" y1="18" x2="18" y2="6" /></>
                : <><line x1="3" y1="6" x2="21" y2="6" /><line x1="3" y1="12" x2="21" y2="12" /><line x1="3" y1="18" x2="21" y2="18" /></>}
            </svg>
          </button>
          {abierto && (
            <div role="menu" style={{
              position: 'absolute', right: 0, top: 'calc(100% + 8px)', minWidth: 200,
              background: '#fff', borderRadius: 16, padding: 6, boxShadow: '0 18px 40px -16px rgba(15,29,56,.45)',
            }}>
              <button type="button" role="menuitem" onClick={salir} disabled={saliendo} className="vl-salir" style={{
                display: 'flex', alignItems: 'center', gap: 10, width: '100%', boxSizing: 'border-box',
                padding: '12px 14px', border: 0, borderRadius: 10, background: 'transparent', cursor: 'pointer',
                fontFamily: FONT_BODY, fontSize: 16, fontWeight: 500, color: NAVY, textAlign: 'left', opacity: saliendo ? 0.6 : 1,
              }}>
                <svg width="18" height="18" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="1.8" strokeLinecap="round" strokeLinejoin="round" aria-hidden="true">
                  <path d="M15 4h3a2 2 0 0 1 2 2v12a2 2 0 0 1-2 2h-3" /><path d="M10 17l-5-5 5-5" /><path d="M5 12h11" />
                </svg>
                {t('panel.logout')}
              </button>
            </div>
          )}
        </div>
      </div>
      <style>{`.vl-salir:hover:not(:disabled) { background: rgba(27,42,74,0.06) !important; }`}</style>
    </header>
  );
}

function Shell({ children }) {
  return (
    <div style={{
      minHeight: '100vh',
      background: `radial-gradient(1100px 520px at 50% -8%, #fff 0%, rgba(255,255,255,0) 70%), ${BEIGE}`,
      fontFamily: FONT_BODY,
      WebkitFontSmoothing: 'antialiased',
    }}>
      <style>{`
        * { box-sizing: border-box; margin: 0; }
        .vl-vimeo-wrap { position: relative; width: 100%; aspect-ratio: 16/9; background: ${NAVY}; }
        .vl-vimeo-wrap iframe { position: absolute; inset: 0; width: 100%; height: 100%; border: none; }
      `}</style>
      <main style={{ padding: '48px 24px' }}>
        {children}
      </main>
    </div>
  );
}

function Loading() {
  return <p style={{ ...styles.para, textAlign: 'center', color: MUTED }}>...</p>;
}

function ResultsLanding({ user }) {
  const { t, lang } = useT();
  const navigate = useNavigate();
  const lp = useLocalPath();
  const [state, setState] = useState({ loading: true });
  // «Tu siguiente paso»: fuera (web de producción) sigue llevando a alexhavard.com. Dentro (vista nueva, solo el
  // equipo y sus cuentas): lleva a la página de la formación de esta web y, si ya la ha comprado, no sale.
  const vistaNueva = useVistaNueva() === true;
  const { productos } = useLlaves(vistaNueva ? user?.id : null);
  const yaTieneFormacion = escenarioDe(productos)?.alcanceFormacion === 'completa';
  const ocultarSiguientePaso = true;

  useEffect(() => {
    let alive = true;
    Promise.all([fetchLatestTemperament(), fetchFirstName(user)])
      .then(([row, firstName]) => { if (alive) setState({ loading: false, row, firstName }); })
      .catch(() => { if (alive) setState({ loading: false, failed: true }); });
    return () => { alive = false; };
  }, [user]);

  if (state.loading) return <Shell><Loading /></Shell>;

  if (state.failed || !state.row?.result) {
    return (
      <Shell>
        <Card>
          <Title eyebrow={t('panel.eyebrow')}>{state.failed ? t('panel.load_failed') : t('panel.empty_title')}</Title>
          {!state.failed && <p style={{ ...styles.para, marginTop: 12 }}>{t('panel.empty_intro')}</p>}
          <div style={{ marginTop: 20 }}>
            <PrimaryButton onClick={() => navigate(lp('/tests/temperamento'))}>{t('panel.take_test')}</PrimaryButton>
          </div>
        </Card>
      </Shell>
    );
  }

  const r = state.row.result;
  const profileKey = claveTemperamento(r);
  if (!profileKey) {
    return (
      <Shell>
        <Card>
          <Title eyebrow={t('panel.eyebrow')}>{t('panel.empty_title')}</Title>
          <p style={{ ...styles.para, marginTop: 12 }}>{t('panel.empty_intro')}</p>
          <div style={{ marginTop: 20 }}>
            <PrimaryButton onClick={() => navigate(lp('/tests/temperamento'))}>{t('panel.take_test')}</PrimaryButton>
          </div>
        </Card>
      </Shell>
    );
  }

  const parts = profileKey.split('-');
  const primario = parts[0];
  const profile = t(`result.profiles.${profileKey}`);
  const tempPrimario = t(`temperaments.${primario}`);
  const isPure = parts.length === 1;
  const secundario = parts[1] ? t(`temperaments.${parts[1]}`) : null;

  const virtueKey = CHALLENGE_VIRTUE[profileKey];
  const virtue = t(`result.challenge_defs.${virtueKey}`);

  const vimeoId = VIMEO_IDS[lang] || VIMEO_IDS.es;

  const primName = tempPrimario?.name || primario;
  const secName = secundario?.name || parts[1];
  const tempLabel = isPure
    ? primName.toLowerCase()
    : `${primName.toLowerCase()}-${(secName || '').toLowerCase()}`;

  const primColor = TEMP_COLORS[primario] || NAVY;
  const secColor = parts[1] ? (TEMP_COLORS[parts[1]] || NAVY) : null;

  return (
    <div style={{
      minHeight: '100vh',
      background: `radial-gradient(1100px 520px at 50% -8%, #fff 0%, rgba(255,255,255,0) 70%), ${BEIGE}`,
      fontFamily: FONT_BODY,
      WebkitFontSmoothing: 'antialiased',
    }}>
      <style>{`
        * { box-sizing: border-box; margin: 0; }
        .vl-vimeo-wrap { position: relative; width: 100%; aspect-ratio: 16/9; background: ${NAVY}; }
        .vl-vimeo-wrap iframe { position: absolute; inset: 0; width: 100%; height: 100%; border: none; }
      `}</style>

      <main style={{ maxWidth: 760, margin: '0 auto', padding: '0 24px' }}>

        {/* 01 Resultado */}
        <section style={{
          padding: 'clamp(48px, 8vw, 64px) 0 clamp(40px, 6vw, 56px)',
          display: 'flex', flexDirection: 'column', gap: 20,
        }}>
          <div style={{ ...styles.eyebrow, color: GOLD_DEEP, marginBottom: 0 }}>
            {t('result.subtitle')}
          </div>

          <h1 style={{
            fontFamily: FONT_SLAB,
            fontSize: 'clamp(22px, 4vw, 26px)',
            fontWeight: 700,
            lineHeight: 1.3,
            color: NAVY,
            margin: 0,
          }}>
            {((s) => s.charAt(0).toUpperCase() + s.slice(1))(String(t('landing.result_heading', { name: state.firstName || '', temperament: tempLabel })).replace(/^\s*,\s*/, ''))}
          </h1>

          <div style={{
            fontFamily: FONT_SLAB,
            fontSize: 'clamp(32px, 7vw, 44px)',
            fontWeight: 700,
            lineHeight: 1.1,
            color: NAVY,
            letterSpacing: '-0.01em',
            paddingTop: 8,
          }}>
            {profile?.name || profileKey}
          </div>

          <div style={{ display: 'flex', flexDirection: 'column', gap: 12, paddingTop: 12 }}>
            <div style={{ display: 'flex', width: 160, height: 3 }}>
              <div style={{ flex: 1, background: primColor }} />
              {secColor && <div style={{ flex: 1, background: secColor }} />}
            </div>
            <div style={{
              display: 'flex', gap: 10, alignItems: 'center',
              fontFamily: FONT_BODY, fontSize: 16, fontWeight: 500, lineHeight: 1,
              color: INK,
            }}>
              <span>{primName}</span>
              {secName && <><span style={{ color: GOLD_DEEP }}>·</span><span>{secName}</span></>}
            </div>
          </div>
        </section>

        {/* Retos diarios (beta privada): solo se pinta con suscripción activa a Retos y en ES */}

        {/* 02 Tu temperamento */}
        <section style={{
          display: 'flex', flexDirection: 'column', gap: 16,
          paddingBottom: 'clamp(48px, 8vw, 72px)',
        }}>
          <StrengthCard title={t('landing.strengths_title')} text={profile?.fortaleza} />
          <StrengthCard title={t('landing.weakness_title')} text={profile?.debilidad} />
        </section>
      </main>

      {/* 03 Virtud-desafío */}
      {virtue && (
        <section style={{
          background: NAVY,
          color: PAPER,
          padding: 'clamp(48px, 8vw, 72px) 24px',
        }}>
          <div style={{ maxWidth: 712, margin: '0 auto', display: 'flex', flexDirection: 'column', gap: 22 }}>
            <div style={{
              fontFamily: FONT_BODY, fontSize: 12, fontWeight: 600,
              letterSpacing: '0.18em', textTransform: 'uppercase',
              color: GOLD,
            }}>
              {t('result.challenge_card_eyebrow')}
            </div>

            <div style={{
              fontFamily: FONT_SLAB, fontSize: 'clamp(40px, 9vw, 60px)',
              fontWeight: 700, lineHeight: 1, color: PAPER, letterSpacing: '-0.01em',
            }}>
              {virtue?.name}
            </div>

            <div style={{ width: 80, height: 2, background: GOLD }} />

            <p style={{
              fontFamily: FONT_BODY, fontSize: 'clamp(16px, 2.5vw, 18px)',
              lineHeight: 1.6, color: PAPER, margin: 0,
            }}>
              {virtue?.def}
            </p>

            {profile?.reto && (
              <p style={{
                fontFamily: FONT_SLAB,
                fontSize: 'clamp(17px, 2.8vw, 20px)', lineHeight: 1.55,
                color: PAPER, margin: 0, paddingTop: 8,
              }}>
                {profile.reto}
              </p>
            )}
          </div>
        </section>
      )}

      {/* 04 Quote + eyebrow + título + descripción + vídeo */}
      <main style={{ maxWidth: 760, margin: '0 auto', padding: '0 24px' }}>
        <section style={{
          padding: 'clamp(56px, 10vw, 88px) 0',
          display: 'flex', flexDirection: 'column', gap: 28,
        }}>
          <div style={{
            padding: 'clamp(40px, 7vw, 56px) 0 clamp(80px, 11vw, 96px)',
            display: 'flex', flexDirection: 'column', gap: 18,
          }}>
            <div style={{
              fontFamily: FONT_SLAB, fontSize: 72, lineHeight: 0.6,
              color: GOLD_DEEP, height: 32,
            }}>"</div>
            <blockquote style={{
              fontFamily: FONT_SLAB,
              fontSize: 'clamp(26px, 5.5vw, 36px)',
              lineHeight: 1.4,
              color: NAVY,
              margin: 0,
            }}>
              <span dangerouslySetInnerHTML={{ __html: t('landing.quote_text') }} />
            </blockquote>
          </div>

          <div style={{
            fontFamily: FONT_BODY, fontSize: 13, fontWeight: 600,
            letterSpacing: '0.16em', textTransform: 'uppercase',
            color: GOLD_DEEP, paddingTop: 16,
          }}>
            {t('landing.video_eyebrow')}
          </div>
          <h2 style={{
            fontFamily: FONT_SLAB,
            fontSize: 'clamp(24px, 4.5vw, 32px)',
            fontWeight: 700,
            lineHeight: 1.25,
            color: NAVY,
            margin: 0,
          }}>
            {t('landing.video_title')}
          </h2>
          <p style={{
            fontFamily: FONT_BODY,
            fontSize: 'clamp(15px, 2.3vw, 17px)',
            lineHeight: 1.6,
            color: INK,
            margin: 0,
          }}>
            {t('landing.video_description')}
          </p>

          <div className="vl-vimeo-wrap" style={{ marginTop: 8 }}>
            <iframe
              src={`https://player.vimeo.com/video/${vimeoId}?badge=0&autopause=0&player_id=0`}
              allow="autoplay; fullscreen; picture-in-picture"
              title={t('landing.video_caption')}
            />
          </div>
          <div style={{
            fontFamily: FONT_BODY, fontSize: 16, lineHeight: 1.5, color: MUTED,
          }}>
            <span style={{ color: NAVY, fontWeight: 500 }}>Alexandre Havard</span>
            {' · '}
            {t('landing.video_caption')}
          </div>
        </section>
      </main>

      {/* 05 Tu siguiente paso */}
      {!ocultarSiguientePaso && <section style={{
        background: NAVY,
        padding: 'clamp(64px, 10vw, 80px) 24px',
      }}>
        <div style={{
          maxWidth: 760, margin: '0 auto',
          display: 'flex', flexDirection: 'column', gap: 22,
        }}>
          <div style={{
            fontFamily: FONT_BODY, fontSize: 13, fontWeight: 600,
            letterSpacing: '0.16em', textTransform: 'uppercase',
            color: GOLD,
          }}>
            {t('landing.next_step_title')}
          </div>
          <h2 style={{
            fontFamily: FONT_SLAB,
            fontSize: 'clamp(24px, 5vw, 30px)',
            fontWeight: 700,
            lineHeight: 1.25,
            color: PAPER,
            margin: 0,
          }}>
            {t('landing.next_step_heading').split('\n').map((line, i, arr) =>
              i < arr.length - 1 ? <span key={i}>{line}<br /></span> : line
            )}
          </h2>
          <p style={{
            fontFamily: FONT_BODY,
            fontSize: 'clamp(15px, 2.3vw, 17px)',
            lineHeight: 1.6,
            color: PAPER,
            margin: 0,
          }}>
            {t('landing.next_step_description')}
          </p>
          <div style={{ paddingTop: 8, display: 'flex' }}>
            <a
              href={vistaNueva ? lp('/formacion') : (CTA_URLS[lang] || CTA_URLS.es)}
              target={vistaNueva ? undefined : '_blank'}
              rel={vistaNueva ? undefined : 'noopener noreferrer'}
              style={{
                display: 'inline-block',
                fontFamily: FONT_BODY,
                fontSize: 16,
                fontWeight: 600,
                letterSpacing: '0.01em',
                color: '#fff',
                background: GOLD,
                padding: '12px 26px',
                borderRadius: 999,
                boxShadow: '0 4px 12px rgba(165,139,38,0.22)',
                textDecoration: 'none',
                whiteSpace: 'nowrap',
                transition: 'background 0.2s',
              }}
              onMouseOver={e => (e.currentTarget.style.background = GOLD_DEEP)}
              onMouseOut={e => (e.currentTarget.style.background = GOLD)}
            >
              {t('landing.next_step_cta')}
            </a>
          </div>
        </div>
      </section>}
    </div>
  );
}

function StrengthCard({ title, text }) {
  return (
    <div style={{
      background: PAPER, border: `1px solid ${LINE}`,
      padding: '28px 24px', display: 'flex', flexDirection: 'column', gap: 14,
    }}>
      <div style={{ width: 24, height: 2, background: GOLD_DEEP }} />
      <h2 style={{
        fontFamily: FONT_SLAB, fontSize: 20, fontWeight: 700,
        lineHeight: 1.3, color: NAVY, margin: 0,
      }}>
        {title}
      </h2>
      <p style={{
        fontFamily: FONT_BODY, fontSize: 'clamp(16px, 2.2vw, 17px)',
        lineHeight: 1.6, color: INK, margin: 0,
      }}>
        {text}
      </p>
    </div>
  );
}

function FallbackGracias() {
  const { t } = useT();

  return (
    <>
      <SEO
        title={`${t('test_gracias.title')} | Virtuous Leadership`}
        description={t('test_gracias.intro')}
        path={PAGE_PATH_FALLBACK}
        noindex={true}
      />
      <main style={{
        minHeight: '100vh',
        background: BEIGE,
        display: 'flex',
        alignItems: 'center',
        justifyContent: 'center',
        padding: '48px 24px',
        boxSizing: 'border-box',
      }}>
        <div style={{ maxWidth: 720, width: '100%', textAlign: 'center' }}>
          <div style={{ ...styles.eyebrow, color: GOLD_DEEP, marginBottom: 18 }}>
            {t('test_gracias.eyebrow')}
          </div>
          <h1 style={{
            ...styles.h2,
            fontSize: 'clamp(28px, 4.4vw, 44px)',
            margin: '0 auto',
            maxWidth: 640,
            lineHeight: 1.2,
          }}>
            {t('test_gracias.intro')}
          </h1>
          <div style={{
            marginTop: 36,
            padding: '24px 28px',
            background: PAPER,
            border: `1px solid ${LINE}`,
            borderLeft: `3px solid ${GOLD}`,
            borderRadius: 14,
            textAlign: 'center',
            maxWidth: 580,
            marginLeft: 'auto',
            marginRight: 'auto',
          }}>
            <div style={{ fontSize: 20, lineHeight: 1, marginBottom: 12 }} aria-hidden="true">
              📧
            </div>
            <p style={{ ...styles.para, margin: 0, fontSize: 16, color: INK }}>
              {t('test_gracias.email_note')}
            </p>
          </div>
          <div style={{
            marginTop: 40,
            display: 'flex', gap: 14, justifyContent: 'center', flexWrap: 'wrap',
          }}>
            <Link to="/" style={{ ...styles.buttonPrimary, textDecoration: 'none' }}
                  onMouseOver={e => (e.currentTarget.style.background = NAVY_SOFT)}
                  onMouseOut={e => (e.currentTarget.style.background = NAVY)}>
              {t('test_gracias.cta_home')}
            </Link>
            <Link to="/tests" style={{ ...styles.buttonSecondary, textDecoration: 'none' }}
                  onMouseOver={e => { e.currentTarget.style.background = NAVY; e.currentTarget.style.color = PAPER; }}
                  onMouseOut={e => { e.currentTarget.style.background = 'transparent'; e.currentTarget.style.color = NAVY; }}>
              {t('test_gracias.cta_other_tests')}
            </Link>
          </div>
        </div>
      </main>
    </>
  );
}
