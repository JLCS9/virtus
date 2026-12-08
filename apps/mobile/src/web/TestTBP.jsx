import React, { useEffect, useState, useMemo } from 'react';
import { useNavigate } from 'react-router-dom';
import { useT, useLocalPath, ROUTES } from './i18n';
import { NAVY, NAVY_SOFT, BEIGE, PAPER, INK, MUTED, LINE, GOLD_REF, GOLD_REF_DK } from './temaApp';
import { cargarFuentesPortal } from './app/fuentes';
import { accountsEnabled, supabase } from './account/supabase';
import { useSession } from './account/useSession';
import { AccountError, createAccountAndSignIn, recordFormConsents, saveTemperamentResult, sendPasswordReset } from './account/account';
import { CHALLENGE_VIRTUE } from './account/challengeVirtues';
import { esReferido, ORIGEN_REFERIDO } from './account/invitacion';
// Imagen "tt" (sello del test) localizada por idioma. Cada variante lleva
// el texto traducido en la propia imagen.
import ttEs from './assets/tt.webp';
import ttEn from './assets/tt-en.png';
import ttFr from './assets/tt-fr.png';
import ttRu from './assets/tt-ru.webp';
const TT = { es: ttEs, en: ttEn, fr: ttFr, ru: ttRu };
// Imagenes por idioma para los CTAs del final del test:
import crecerEs  from './assets/crecer-es.jpg';
import crecerEn  from './assets/crecer-en.png';
import crecerFr  from './assets/crecer-fr.png';
import crecerRu  from './assets/crecer-rus.png';
import budleEs   from './assets/budle-es.jpg';
import budleEn   from './assets/budle-en.jpg';
import budleFr   from './assets/budle-fr.jpg';
import budleRu   from './assets/budle-rus.png';
const CRECER = { es: crecerEs, en: crecerEn, fr: crecerFr, ru: crecerRu };
const BUDLE  = { es: budleEs,  en: budleEn,  fr: budleFr,  ru: budleRu };

// Mismo dorado que el portal (el test comparte su estilo desde dic-2026). GOLD_SOFT es su tinte suave,
// para fondos destacados.
const GOLD = GOLD_REF;
const GOLD_SOFT = 'rgba(165,139,38,0.14)';

const TEMP_COLORS = {
  COL: { color: '#9C3A3A', soft: '#E9CFCF', letter: 'C' },
  MEL: { color: '#5A3F8B', soft: '#D7CDE6', letter: 'M' },
  SAN: { color: '#D67A2C', soft: '#F0D8BA', letter: 'S' },
  FLE: { color: '#3F7A56', soft: '#CADDD0', letter: 'P' },
};

// Estructura ID-only — el texto viene de t('test.items.<id>').
const STAGE1_IDS = {
  COL: ['COL1', 'COL2', 'COL3', 'COL4'],
  SAN: ['SAN1', 'SAN2', 'SAN3', 'SAN4'],
  MEL: ['MEL1', 'MEL2', 'MEL3', 'MEL4'],
  FLE: ['FLE1', 'FLE2', 'FLE3', 'FLE4'],
};

const TIE_IDS = {
  COL: ['TCOL1', 'TCOL2'],
  SAN: ['TSAN1', 'TSAN2'],
  MEL: ['TMEL1', 'TMEL2'],
  FLE: ['TFLE1', 'TFLE2'],
};

// Stage 2 — adj 'A' suma +1; adj 'B' resta 1.
const STAGE2 = {
  COL: { A: 'SAN', B: 'MEL', items: [
    { id: 'S2_C1', adj: 'A' }, { id: 'S2_C2', adj: 'A' }, { id: 'S2_C3', adj: 'A' },
    { id: 'S2_C4', adj: 'B' }, { id: 'S2_C5', adj: 'B' }, { id: 'S2_C6', adj: 'B' },
  ] },
  SAN: { A: 'COL', B: 'FLE', items: [
    { id: 'S2_S1', adj: 'A' }, { id: 'S2_S2', adj: 'A' }, { id: 'S2_S3', adj: 'A' },
    { id: 'S2_S4', adj: 'B' }, { id: 'S2_S5', adj: 'B' }, { id: 'S2_S6', adj: 'B' },
  ] },
  MEL: { A: 'COL', B: 'FLE', items: [
    { id: 'S2_M1', adj: 'A' }, { id: 'S2_M2', adj: 'A' }, { id: 'S2_M3', adj: 'A' },
    { id: 'S2_M4', adj: 'B' }, { id: 'S2_M5', adj: 'B' }, { id: 'S2_M6', adj: 'B' },
  ] },
  FLE: { A: 'SAN', B: 'MEL', items: [
    { id: 'S2_F1', adj: 'A' }, { id: 'S2_F2', adj: 'A' }, { id: 'S2_F3', adj: 'A' },
    { id: 'S2_F4', adj: 'B' }, { id: 'S2_F5', adj: 'B' }, { id: 'S2_F6', adj: 'B' },
  ] },
};

const DIAGONAL = { COL: 'FLE', FLE: 'COL', SAN: 'MEL', MEL: 'SAN' };

const TYPE_BY_ID = (() => {
  const m = {};
  for (const t of ['COL', 'SAN', 'MEL', 'FLE']) {
    for (const id of STAGE1_IDS[t]) m[id] = t;
    for (const id of TIE_IDS[t])    m[id] = t;
  }
  return m;
})();

function shuffle(arr) {
  const a = [...arr];
  for (let i = a.length - 1; i > 0; i--) {
    const j = Math.floor(Math.random() * (i + 1));
    [a[i], a[j]] = [a[j], a[i]];
  }
  return a;
}

function buildStage1Order() {
  const types = ['COL', 'SAN', 'MEL', 'FLE'];
  const itemSlots = {};
  for (const t of types) itemSlots[t] = shuffle([0, 1, 2, 3]);
  const out = [];
  for (let r = 0; r < 4; r++) {
    let round = shuffle([...types]);
    if (r > 0 && out.length && round[0] === out[out.length - 1].type) {
      const swap = 1 + Math.floor(Math.random() * 3);
      [round[0], round[swap]] = [round[swap], round[0]];
    }
    for (const t of round) out.push({ id: STAGE1_IDS[t][itemSlots[t][r]], type: t });
  }
  return out;
}

function buildStage2Order(primario) {
  return shuffle(STAGE2[primario].items);
}

function applyAnswers(items, answers) {
  const scores = { COL: 0, SAN: 0, MEL: 0, FLE: 0 };
  for (let i = 0; i < items.length; i++) {
    const ans = answers[i];
    if (!ans) continue;
    const tt = TYPE_BY_ID[items[i].id];
    if (ans === 'SI') scores[tt] += 1;
    else if (ans === 'NO') scores[DIAGONAL[tt]] += 0.5;
  }
  return scores;
}

function mergeScores(a, b) {
  return { COL: a.COL + b.COL, SAN: a.SAN + b.SAN, MEL: a.MEL + b.MEL, FLE: a.FLE + b.FLE };
}

function topAndMargin(scores) {
  const entries = Object.entries(scores).sort((a, b) => b[1] - a[1]);
  const tied = entries.filter(([, v]) => v === entries[0][1]).map(([k]) => k);
  return { top: entries[0][0], topScore: entries[0][1], second: entries[1][0], secondScore: entries[1][1], margin: entries[0][1] - entries[1][1], tiedTypes: tied };
}

function computeStage2Score(items, answers) {
  let s = 0;
  for (let i = 0; i < items.length; i++) {
    if (answers[i] !== 'SI') continue;
    s += items[i].adj === 'A' ? 1 : -1;
  }
  return s;
}

function decideProfile(primario, scores, score_s2) {
  const { margin } = topAndMargin(scores);
  const cfg = STAGE2[primario];
  if (margin >= 2.0 && Math.abs(score_s2) <= 1) return { key: primario, isPure: true, margin, score_s2 };
  let secundario;
  if (score_s2 > 0) secundario = cfg.A;
  else if (score_s2 < 0) secundario = cfg.B;
  else secundario = scores[cfg.A] >= scores[cfg.B] ? cfg.A : cfg.B;
  return { key: `${primario}-${secundario}`, isPure: false, margin, score_s2, secundario };
}

// Estilo del portal (src/app/tokens.js): títulos en Roboto Slab, texto en Roboto, tarjetas blancas
// redondeadas con sombra suave, botones en píldora y campos de 18 px. Los nombres `fontSerif` y `fontSans`
// se conservan para no tocar cada uso: ahora son la fuente de títulos y la de texto.
const fontSerif = "'Roboto Slab', Georgia, serif";
const fontSans  = "'Roboto', system-ui, sans-serif";
const SOMBRA = '0 1px 2px rgba(20,32,60,0.03), 0 6px 24px rgba(20,32,60,0.05)';
const TARJETA = { background: '#fff', border: '1px solid rgba(27,42,74,0.05)', borderRadius: 20, boxShadow: SOMBRA };

const styles = {
  app: {
    minHeight: 'var(--vl-alto, 100dvh)',
    background: `radial-gradient(1100px 520px at 50% -8%, #fff 0%, rgba(255,255,255,0) 70%), ${BEIGE}`,
    color: INK,
    fontFamily: fontSans,
    WebkitFontSmoothing: 'antialiased',
    padding: '32px 16px',
    boxSizing: 'border-box',
  },
  card: { ...TARJETA, maxWidth: 720, margin: '0 auto', padding: '36px 32px' },
  resultCard: { ...TARJETA, maxWidth: 980, margin: '0 auto', padding: '36px 32px' },
  h1: { fontFamily: fontSerif, fontSize: 32, fontWeight: 700, lineHeight: 1.18, color: NAVY, margin: 0, letterSpacing: '-0.015em' },
  h2: { fontFamily: fontSerif, fontSize: 22, fontWeight: 700, lineHeight: 1.18, color: NAVY, margin: '0 0 8px 0', letterSpacing: '-0.015em' },
  // El rótulo pequeño sobre cada bloque (el «eyebrow» del portal).
  subtitle: { fontFamily: fontSans, fontSize: 12, fontWeight: 600, color: GOLD_REF_DK, margin: '0 0 12px 0', letterSpacing: '0.14em', textTransform: 'uppercase' },
  para: { fontSize: 16, lineHeight: 1.6, color: INK, margin: '14px 0' },
  notice: { fontSize: 16, lineHeight: 1.6, color: MUTED, borderLeft: `3px solid ${GOLD}`, paddingLeft: 14, margin: '20px 0' },
  buttonPrimary: {
    fontFamily: fontSans, fontSize: 16, letterSpacing: '0.01em', fontWeight: 600, color: '#fff', background: NAVY,
    border: `1px solid ${NAVY}`, padding: '12px 26px', borderRadius: 999, boxShadow: '0 4px 12px rgba(27,42,74,0.18)',
    cursor: 'pointer', transition: 'all 160ms ease',
  },
  buttonGhost: { fontFamily: fontSans, fontSize: 16, color: MUTED, background: 'transparent', border: 'none', padding: '8px 12px', cursor: 'pointer' },
  progress: { fontFamily: fontSans, fontSize: 13, color: '#555B66', letterSpacing: '0.08em', textTransform: 'uppercase', fontWeight: 700 },
  questionText: {
    fontFamily: fontSerif, fontSize: 'clamp(20px, 4.4vw, 24px)', fontWeight: 700, lineHeight: 1.4, color: NAVY,
    textAlign: 'center', minHeight: 100, display: 'flex', alignItems: 'center', justifyContent: 'center',
    margin: '32px 0', textWrap: 'pretty',
  },
  yesNoRow: { display: 'flex', gap: 12, justifyContent: 'center', marginTop: 24, flexWrap: 'wrap' },
  yesNoBtn: {
    fontFamily: fontSans, fontSize: 18, fontWeight: 600, minWidth: 150, minHeight: 52, padding: '14px 24px',
    background: PAPER, color: NAVY, border: `1px solid ${LINE}`, borderRadius: 14, cursor: 'pointer',
    transition: 'all 160ms ease',
  },
};

function Welcome({ onStart }) {
  const { t, lang } = useT();
  const ttImg = TT[lang] || TT.es;
  return (
    <div style={styles.card}>
      <div style={styles.subtitle}>{t('test.welcome.eyebrow')}</div>
      {t('test.welcome.title') && <h1 style={styles.h1}>{t('test.welcome.title')}</h1>}
      <p style={{ ...styles.para, fontFamily: fontSerif, fontSize: 18, color: NAVY_SOFT }}>
        {t('test.welcome.byline')}
      </p>

      {/* Imagen destacada del test — misma que se ve en /tests y en el Result. */}
      <div style={{ display: 'flex', justifyContent: 'center', margin: '20px 0 24px' }}>
        <img src={ttImg} alt={t('test.welcome.title') || 'Test de temperamento'}
             style={{ width: '100%', maxWidth: 320, height: 'auto', display: 'block' }} />
      </div>

      <p style={styles.para}>{t('test.welcome.intro')}</p>
      <p style={styles.notice}>{t('test.welcome.notice')}</p>

      <div style={{ display: 'flex', alignItems: 'center', gap: 24, marginTop: 28, marginBottom: 28, flexWrap: 'wrap' }}>
        <div style={{ fontSize: 16, color: MUTED }}>
          <strong style={{ color: NAVY, display: 'block', fontFamily: fontSerif, fontSize: 16, fontWeight: 700 }}>
            {t('test.welcome.duration_label')}
          </strong>
          {t('test.welcome.duration_text')}
        </div>
        <div style={{ flex: 1 }} />
        <button
          data-gtm="comenzar-test-temperamento"
          style={styles.buttonPrimary}
          onMouseOver={e => (e.currentTarget.style.background = NAVY_SOFT)}
          onMouseOut={e => (e.currentTarget.style.background = NAVY)}
          onClick={onStart}
        >
          {t('test.welcome.button')}
        </button>
      </div>
    </div>
  );
}

function Question({ progress, total, item, onAnswer, onBack, canBack, yesLabel, noLabel }) {
  const { t } = useT();
  return (
    <div style={styles.card} className="vl-test-card">
      <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', marginBottom: 8 }}>
        <span style={styles.progress}>{t('test.question.progress', { n: progress, total })}</span>
        <button
          style={{ ...styles.buttonGhost, opacity: canBack ? 1 : 0.3, cursor: canBack ? 'pointer' : 'default' }}
          disabled={!canBack}
          onClick={onBack}
        >
          {t('test.question.back')}
        </button>
      </div>

      <div style={{ height: 6, background: 'rgba(27,42,74,0.08)', borderRadius: 999, overflow: 'hidden', marginBottom: 8 }}>
        <div style={{ height: '100%', width: `${(progress / total) * 100}%`, background: GOLD, transition: 'width 240ms ease' }} />
      </div>

      <div style={styles.questionText}>{t('test.items.' + item.id)}</div>

      <div style={styles.yesNoRow} className="vl-yesno-row">
        <button
          style={styles.yesNoBtn}
          onMouseOver={e => { e.currentTarget.style.background = NAVY; e.currentTarget.style.color = PAPER; }}
          onMouseOut={e => { e.currentTarget.style.background = PAPER; e.currentTarget.style.color = NAVY; }}
          onClick={() => onAnswer('SI')}
        >{yesLabel || t('test.question.yes')}</button>
        <button
          style={styles.yesNoBtn}
          onMouseOver={e => { e.currentTarget.style.background = NAVY; e.currentTarget.style.color = PAPER; }}
          onMouseOut={e => { e.currentTarget.style.background = PAPER; e.currentTarget.style.color = NAVY; }}
          onClick={() => onAnswer('NO')}
        >{noLabel || t('test.question.no')}</button>
      </div>
    </div>
  );
}

function Transition({ primario, onContinue }) {
  const { t } = useT();
  const tempInfo = t(`temperaments.${primario}`);
  const tt = TEMP_COLORS[primario];
  return (
    <div style={styles.card}>
      <div style={styles.subtitle}>{t('test.transition.eyebrow')}</div>
      <h2 style={{ ...styles.h2, fontSize: 28 }}>
        {t('test.transition.title_template')}
        <span style={{ color: tt.color }}>{(tempInfo?.name || primario).toLowerCase()}</span>
        {t('test.transition.title_template_suffix')}
      </h2>
      <p style={styles.para}>{t('test.transition.text')}</p>

      <div style={{ marginTop: 28 }}>
        <button
          data-gtm="fin-etapa-1-test-temperamento"
          data-temperament={primario}
          style={styles.buttonPrimary}
          onMouseOver={e => (e.currentTarget.style.background = NAVY_SOFT)}
          onMouseOut={e => (e.currentTarget.style.background = NAVY)}
          onClick={onContinue}
        >
          {t('test.transition.button')}
        </button>
      </div>
    </div>
  );
}

function VirtuesPanel({ activeTemp }) {
  const { t } = useT();
  const virtues = t('result.virtues');
  return (
    <div style={{ background: BEIGE, border: `1px solid ${LINE}`, padding: '20px 22px', borderRadius: 14 }}>
      <div style={{ ...styles.subtitle, margin: '0 0 14px 0' }}>{t('result.virtues_panel_title')}</div>
      {['COL', 'MEL', 'SAN', 'FLE'].map(tk => {
        const v = virtues[tk];
        const tempInfo = t(`temperaments.${tk}`);
        const active = tk === activeTemp;
        return (
          <div key={tk} style={{
            padding: '12px 14px',
            margin: '6px -14px',
            background: active ? GOLD_SOFT : 'transparent',
            borderLeft: `3px solid ${active ? GOLD : 'transparent'}`,
          }}>
            <div style={{ display: 'flex', alignItems: 'baseline', gap: 8 }}>
              <span style={{ fontFamily: fontSerif, fontSize: 17, fontWeight: 700, color: NAVY }}>{v.name}</span>
              <span style={{ fontSize: 14, color: MUTED }}>· {(tempInfo?.name || tk).toLowerCase()}</span>
            </div>
            <div style={{ fontSize: 16, color: MUTED, marginTop: 2, lineHeight: 1.45 }}>{v.detail}</div>
          </div>
        );
      })}
    </div>
  );
}

function CTACard({ image, buttonLabel, href }) {
  return (
    <div style={{
      ...TARJETA,
      overflow: 'hidden',
      display: 'flex', flexDirection: 'column',
    }}>
      <a href={href} target="_blank" rel="noopener noreferrer"
         style={{ display: 'block', overflow: 'hidden', background: BEIGE }}>
        <img src={image} alt=""
             style={{
               width: '100%',
               aspectRatio: '4 / 3',
               objectFit: 'cover',
               display: 'block',
               transition: 'transform 300ms ease',
             }}
             onMouseOver={e => e.currentTarget.style.transform = 'scale(1.03)'}
             onMouseOut={e => e.currentTarget.style.transform = 'scale(1)'} />
      </a>
      <div style={{ padding: '20px 22px', textAlign: 'center' }}>
        <a
          href={href}
          target="_blank"
          rel="noopener noreferrer"
          style={{
            display: 'inline-block',
            fontFamily: fontSans, fontSize: 16, fontWeight: 600,
            letterSpacing: '0.01em',
            color: '#fff',
            background: GOLD,
            border: `1px solid ${GOLD}`,
            padding: '11px 24px',
            borderRadius: 999,
            boxShadow: '0 4px 12px rgba(165,139,38,0.22)',
            textDecoration: 'none',
            transition: 'all 160ms ease',
          }}
          onMouseOver={e => { e.currentTarget.style.background = GOLD_REF_DK; e.currentTarget.style.borderColor = GOLD_REF_DK; }}
          onMouseOut={e => { e.currentTarget.style.background = GOLD; e.currentTarget.style.borderColor = GOLD; }}
        >
          {buttonLabel} →
        </a>
      </div>
    </div>
  );
}

// Tarjeta destacada «Tu virtud-desafío» del panel: nombre + definición,
// tal como en las guías personales del temperamento (PDF).
function ChallengeCard({ profileKey }) {
  const { t } = useT();
  const virtue = t(`result.challenge_defs.${CHALLENGE_VIRTUE[profileKey]}`);
  if (!virtue || typeof virtue !== 'object') return null;
  return (
    <section style={{
      background: NAVY,
      color: PAPER,
      padding: '24px 28px',
      borderRadius: 20,
      margin: '0 0 32px 0',
    }}>
      <div style={{ fontFamily: fontSans, fontSize: 12, letterSpacing: '0.18em', textTransform: 'uppercase', color: GOLD, fontWeight: 600, marginBottom: 8 }}>
        {t('result.challenge_card_eyebrow')}
      </div>
      <div style={{ fontFamily: fontSerif, fontSize: 28, fontWeight: 700, lineHeight: 1.18, marginBottom: 8 }}>
        {virtue.name}
      </div>
      <p style={{ fontFamily: fontSans, fontSize: 16, lineHeight: 1.6, margin: 0, color: PAPER }}>
        {virtue.def}
      </p>
    </section>
  );
}

// `inPanel`: versión del panel del usuario («Mi panel»). Añade la tarjeta de
// la virtud-desafío y quita los CTA de venta del final del test.
export function ResultScreen({ profileKey, primario, secondaryStrength, onRestart, inPanel = false }) {
  const { t, lang } = useT();
  const profile = t(`result.profiles.${profileKey}`);
  const tempInfo = t(`temperaments.${primario}`);
  const isPure = !profileKey.includes('-');
  const crecerImg = CRECER[lang] || CRECER.es;
  const bundleImg = BUDLE[lang]  || BUDLE.es;
  const ttImg     = TT[lang]     || TT.es;

  return (
    <div style={styles.resultCard}>
      <div style={styles.subtitle}>{t('result.subtitle')}</div>
      <h1 style={{ ...styles.h1, fontSize: 36 }}>{profile.name}</h1>
      <p style={{ fontFamily: fontSans, fontSize: 20, color: NAVY_SOFT, margin: '6px 0 4px 0' }}>
        {profile.label}
        {isPure && <span style={{ fontSize: 16, color: MUTED, marginLeft: 10 }}>{t('result.pure_note')}</span>}
      </p>
      <p style={{ fontSize: 16, color: MUTED, margin: '0 0 28px 0' }}>
        {t('result.challenge_label')}: <strong style={{ color: NAVY }}>{profile.challenge}</strong>
        {!isPure && secondaryStrength != null && (
          <span style={{ marginLeft: 14 }}>· {t('result.intensity_label')}: <strong style={{ color: NAVY }}>{secondaryStrength === 3 ? t('result.intensity_marked') : t('result.intensity_light')}</strong></span>
        )}
      </p>

      {inPanel && <ChallengeCard profileKey={profileKey} />}

      <div style={{ display: 'flex', gap: 32, alignItems: 'flex-start', flexWrap: 'wrap' }}>
        <div style={{ flex: '1 1 360px', minWidth: 280, display: 'flex', justifyContent: 'center' }}>
          <img src={ttImg} alt="Liderazgo Virtuoso"
               style={{ width: '100%', maxWidth: 380, height: 'auto', display: 'block' }} />
        </div>

        <div style={{ flex: '1 1 320px', minWidth: 280 }}>
          <VirtuesPanel activeTemp={primario} />
        </div>
      </div>

      <div style={{ marginTop: 36, display: 'grid', gap: 20 }}>
        <section>
          <h3 style={{ fontFamily: fontSans, fontSize: 13, fontWeight: 700, color: TEMP_COLORS[primario].color, textTransform: 'uppercase', letterSpacing: '0.08em', margin: '0 0 6px 0' }}>{t('result.fortaleza')}</h3>
          <p style={styles.para}>{profile.fortaleza}</p>
        </section>

        <section>
          <h3 style={{ fontFamily: fontSans, fontSize: 13, fontWeight: 700, color: NAVY, textTransform: 'uppercase', letterSpacing: '0.08em', margin: '0 0 6px 0' }}>{t('result.debilidad')}</h3>
          <p style={styles.para}>{profile.debilidad}</p>
        </section>

        <section style={{
          background: GOLD_SOFT,
          border: `1px solid ${GOLD}`,
          padding: '20px 24px',
          borderRadius: 14,
        }}>
          <h3 style={{ fontFamily: fontSans, fontSize: 13, fontWeight: 700, color: GOLD_REF_DK, textTransform: 'uppercase', letterSpacing: '0.08em', margin: '0 0 8px 0' }}>{t('result.reto')}</h3>
          <p style={{ ...styles.para, fontFamily: fontSerif, fontSize: 20, fontWeight: 700, lineHeight: 1.4, color: NAVY, margin: 0 }}>
            {profile.reto}
          </p>
        </section>
      </div>

      <blockquote style={{
        margin: '40px 0 24px 0',
        padding: '24px 28px',
        background: BEIGE,
        borderLeft: `3px solid ${NAVY}`,
        fontFamily: fontSans,
        fontSize: 18,
        lineHeight: 1.55,
        color: NAVY,
        fontStyle: 'italic',
      }}>
        {t('result.havard_quote')}
        <footer style={{ fontFamily: fontSans, fontStyle: 'normal', fontSize: 12, color: MUTED, marginTop: 10, letterSpacing: '0.05em', textTransform: 'uppercase' }}>
          {t('result.havard_attribution')}
        </footer>
      </blockquote>

      {/* CTA — empezar el camino */}
      {!inPanel && <section style={{
        marginTop: 48,
        padding: '40px 32px',
        background: BEIGE,
        color: INK,
        border: `1px solid ${LINE}`,
        borderRadius: 20,
      }}>
        <div style={{ textAlign: 'center', maxWidth: 640, margin: '0 auto 32px' }}>
          <div style={{ fontFamily: fontSans, fontSize: 12, letterSpacing: '0.18em', textTransform: 'uppercase', color: GOLD_REF_DK, fontWeight: 600, marginBottom: 12 }}>
            {t('result.cta_eyebrow')}
          </div>
          <h2 style={{ ...styles.h2, fontSize: 26, margin: 0 }}>
            {t('result.cta_title')}
          </h2>
        </div>

        <div style={{ display: 'grid', gridTemplateColumns: '1fr', gap: 20 }} className="test-end-cta">
          <CTACard image={crecerImg} buttonLabel={t('result.cta_ebook_button')}   href={t('result.cta_ebook_url')} />
          <CTACard image={bundleImg} buttonLabel={t('result.cta_courses_button')} href={t('result.cta_courses_url')} />
        </div>
        <style>{`
          @media (min-width: 700px) { .test-end-cta { grid-template-columns: 1fr 1fr !important; gap: 24px !important; } }
        `}</style>
      </section>}

      <div style={{ textAlign: 'center', marginTop: 32 }}>
        <button
          style={{ ...styles.buttonPrimary, background: 'transparent', color: NAVY }}
          onMouseOver={e => { e.currentTarget.style.background = NAVY; e.currentTarget.style.color = PAPER; }}
          onMouseOut={e => { e.currentTarget.style.background = 'transparent'; e.currentTarget.style.color = NAVY; }}
          onClick={onRestart}
        >
          {t('result.repeat_button')}
        </button>
      </div>
    </div>
  );
}

// ───────── Submit (Brevo proxy) ─────────

async function submitContact(payload) {
  const url = '/api/submit';
  if (!url) {
    console.log('[stub submitContact] payload:', payload);
    await new Promise(r => setTimeout(r, 600));
    return { ok: true, mocked: true };
  }
  const res = await fetch(url, {
    method: 'POST',
    headers: { 'Content-Type': 'application/json' },
    body: JSON.stringify(payload),
  });
  if (!res.ok) {
    let detail = '';
    try { detail = (await res.json()).error || ''; } catch {}
    throw new Error(`HTTP ${res.status}${detail ? ' — ' + detail : ''}`);
  }
  return res.json();
}

// ───────── Gate form ─────────

const EMAIL_RE = /^[^\s@]+@[^\s@]+\.[^\s@]+$/;

function GateForm({ profileKey, primario, decision, answers, conoceAlex, qualifySource, onSubmitOk }) {
  const { t, lang } = useT();
  const [name, setName] = useState('');
  const [email, setEmail] = useState('');
  const [password, setPassword] = useState('');
  const [resetSent, setResetSent] = useState(false);
  const [birthYear, setBirthYear] = useState('');
  const [sex, setSex] = useState('');
  const [consent, setConsent] = useState(false);
  // Boletín: casilla aparte y opcional (RGPD). Desmarcada por defecto.
  const [newsletter, setNewsletter] = useState(false);
  // Menores de 14 (LOPDGDD art. 7): necesitan la autorización de un tutor.
  // Con solo el año, quien cumple 14 este año contesta si ya los ha cumplido.
  const [turned14, setTurned14] = useState(null);
  const [guardianEmail, setGuardianEmail] = useState('');
  const [guardianError, setGuardianError] = useState(null);
  const [touched, setTouched] = useState({});
  const [submitting, setSubmitting] = useState(false);
  const [submitError, setSubmitError] = useState(null);
  // Error de cuenta ya existente con otra contraseña: se ofrece recuperarla.
  const [wrongPassword, setWrongPassword] = useState(false);

  const currentYear = new Date().getFullYear();
  const sexOpts = t('gate.sex_options');
  const SEX_OPTIONS = [
    { value: 'mujer',  label: sexOpts.mujer },
    { value: 'hombre', label: sexOpts.hombre },
  ];

  const age = /^\d{4}$/.test(birthYear) ? currentYear - Number(birthYear) : null;
  const askTurned14 = accountsEnabled && age === 14;
  const minor = accountsEnabled && age !== null && (age < 14 || (age === 14 && turned14 === false));

  const errors = {
    name: name.trim().length < 2 ? t('gate.errors.name') : null,
    email: !EMAIL_RE.test(email.trim()) ? t('gate.errors.email') : null,
    birthYear: (() => {
      if (!birthYear) return t('gate.errors.year_required');
      const n = Number(birthYear);
      if (!Number.isInteger(n) || n < 1900 || n > currentYear) return t('gate.errors.year_range', { max: currentYear });
      return null;
    })(),
    sex: !sex ? t('gate.errors.sex') : null,
    password: accountsEnabled && password.length < 8 ? t('gate.errors.password') : null,
    turned14: askTurned14 && turned14 === null ? t('gate.errors.turned14') : null,
    guardianEmail: minor && (!EMAIL_RE.test(guardianEmail.trim()) || guardianEmail.trim().toLowerCase() === email.trim().toLowerCase())
      ? t('gate.errors.guardian_email') : null,
    consent: !consent ? t('gate.errors.consent') : null,
  };

  const isValid = !Object.values(errors).some(Boolean);

  async function handleSubmit(e) {
    e.preventDefault();
    setTouched({ name: 1, email: 1, birthYear: 1, sex: 1, password: 1, turned14: 1, guardianEmail: 1, consent: 1 });
    if (!isValid || submitting) return;
    setSubmitting(true);
    setSubmitError(null);
    setWrongPassword(false);
    setGuardianError(null);
    setResetSent(false);
    const profile = t(`result.profiles.${profileKey}`);
    const tempInfo = t(`temperaments.${primario}`);
    const payload = {
      contact: {
        name: name.trim(),
        email: email.trim().toLowerCase(),
        birthYear: Number(birthYear),
        sex,
        consent: true,
        consentTimestamp: new Date().toISOString(),
        language: lang,
        conoceAlex: conoceAlex === true,
        qualifySource: qualifySource || '',
        // Sin cuentas (formulario antiguo) la casilla única incluye el boletín.
        ...(accountsEnabled ? { newsletter: !minor && newsletter } : {}),
      },
      result: {
        profileKey,
        profileName: profile.name,
        profileLabel: profile.label,
        primario,
        primarioName: tempInfo.name,
        challenge: profile.challenge,
        isPure: decision.isPure,
        margin: decision.margin,
        scoreS2: decision.score_s2,
        secundario: decision.secundario || null,
      },
      meta: {
        version: 'tbp-v1',
        submittedAt: new Date().toISOString(),
      },
    };
    // Push al dataLayer ANTES de la llamada de red. Mide intención de envío
    // del gate del test (todos los campos válidos y submit lanzado), no
    // depende del resultado de Brevo. GTM levanta `fin_test_temperamento`.
    window.dataLayer = window.dataLayer || [];
    // Sin nombre ni email: no mandamos datos personales a GTM.
    window.dataLayer.push({
      event: 'fin_test_temperamento',
      test_anio: payload.contact.birthYear,
      test_sexo: payload.contact.sex,
      test_temperamento: primario,
    });

    if (!accountsEnabled) {
      try {
        await submitContact(payload);
        onSubmitOk();
      } catch (err) {
        setSubmitError(t('gate.errors.submit_failed'));
        console.error('submitContact error:', err);
        setSubmitting(false);
      }
      return;
    }

    const resultToSave = {
      profileKey,
      primario,
      secundario: decision.secundario || null,
      isPure: decision.isPure,
      margin: decision.margin,
      scoreS2: decision.score_s2,
      answers,
      language: lang,
    };

    // Menor de 14: la cuenta queda pendiente del tutor y el servidor guarda el
    // resultado. No va a Brevo ni a Converflow (sin comunicaciones comerciales).
    if (minor) {
      try {
        await createAccountAndSignIn({
          email: payload.contact.email,
          password,
          name: payload.contact.name,
          birthYear: payload.contact.birthYear,
          sex,
          language: lang,
          turned14: turned14 === true,
          guardianEmail: guardianEmail.trim().toLowerCase(),
          result: resultToSave,
        });
        onSubmitOk({ pendingGuardian: true });
      } catch (err) {
        const code = err instanceof AccountError ? err.code : 'failed';
        if (code === 'pending_guardian') setGuardianError(t('gate.errors.pending_guardian'));
        else if (code === 'wrong_password') setWrongPassword(true);
        else setSubmitError(t({
          guardian_required: 'gate.errors.guardian_email',
          guardian_unavailable: 'gate.errors.guardian_unavailable',
          rate_limited: 'gate.errors.rate_limited',
        }[code] || 'gate.errors.account_failed'));
        setSubmitting(false);
      }
      return;
    }

    // Con cuentas: primero la cuenta (si la contraseña no cuadra con una
    // cuenta existente paramos aquí, sin reenviar a Brevo). Después Brevo,
    // que ya no bloquea: el usuario ve sus resultados en el panel igualmente.
    try {
      await createAccountAndSignIn({
        email: payload.contact.email,
        password,
        name: payload.contact.name,
        birthYear: payload.contact.birthYear,
        sex,
        language: lang,
      });
    } catch (err) {
      const code = err instanceof AccountError ? err.code : 'failed';
      if (code === 'wrong_password') setWrongPassword(true);
      else if (code === 'pending_guardian') setGuardianError(t('gate.errors.pending_guardian'));
      else setSubmitError(t(code === 'rate_limited' ? 'gate.errors.rate_limited' : 'gate.errors.account_failed'));
      setSubmitting(false);
      return;
    }

    await recordFormConsents({ newsletter, language: lang });

    try {
      await submitContact(payload);
    } catch (err) {
      console.error('submitContact error:', err);
    }

    try {
      await saveTemperamentResult(resultToSave);
    } catch (err) {
      console.error('saveTemperamentResult error:', err);
    }
    onSubmitOk();
  }

  async function handleForgot() {
    const slug = ROUTES.restablecer[lang];
    try {
      await sendPasswordReset(email.trim().toLowerCase(), `${window.location.origin}/${lang}/${slug}`);
      setResetSent(true);
    } catch {
      setSubmitError(t('gate.errors.account_failed'));
    }
  }

  const showErr = (k) => touched[k] && errors[k];

  const inputBase = {
    width: '100%',
    fontFamily: fontSans,
    fontSize: 18,
    padding: '12px 14px',
    background: '#fff',
    color: INK,
    border: `1px solid ${LINE}`,
    borderRadius: 12,
    outline: 'none',
    transition: 'border-color 160ms ease, box-shadow 160ms ease',
  };

  const labelStyle = {
    display: 'block',
    fontFamily: fontSans,
    fontSize: 16,
    color: NAVY,
    fontWeight: 600,
    marginBottom: 6,
  };

  const errStyle = { fontSize: 14, color: '#A03434', marginTop: 4 };

  function focus(e) {
    e.currentTarget.style.borderColor = GOLD;
    e.currentTarget.style.boxShadow = '0 0 0 3px rgba(165,139,38,0.22)';
  }
  function blur(e, k) {
    e.currentTarget.style.borderColor = showErr(k) ? '#A03434' : LINE;
    e.currentTarget.style.boxShadow = 'none';
    setTouched(tt => ({ ...tt, [k]: 1 }));
  }

  return (
    <div style={styles.card}>
      <div style={styles.subtitle}>{t('gate.eyebrow')}</div>
      <h2 style={{ ...styles.h1, fontSize: 28 }}>{t(accountsEnabled ? 'gate.title_account' : 'gate.title')}</h2>
      <p style={{ ...styles.para, marginTop: 12 }}>{t(accountsEnabled ? 'gate.intro_account' : 'gate.intro')}</p>

      <form onSubmit={handleSubmit} noValidate style={{ marginTop: 24 }}>
        <div style={{ marginBottom: 18 }}>
          <label htmlFor="gate-name" style={labelStyle}>{t('gate.fields.name')}</label>
          <input id="gate-name" type="text" autoComplete="given-name" value={name}
                 onChange={e => setName(e.target.value)} onFocus={focus} onBlur={e => blur(e, 'name')}
                 style={{ ...inputBase, borderColor: showErr('name') ? '#A03434' : LINE }} />
          {showErr('name') && <div style={errStyle}>{errors.name}</div>}
        </div>

        <div style={{ marginBottom: 18 }}>
          <label htmlFor="gate-email" style={labelStyle}>{t('gate.fields.email')}</label>
          <input id="gate-email" type="email" autoComplete="email" value={email}
                 onChange={e => setEmail(e.target.value)} onFocus={focus} onBlur={e => blur(e, 'email')}
                 style={{ ...inputBase, borderColor: showErr('email') ? '#A03434' : LINE }} />
          {showErr('email') && <div style={errStyle}>{errors.email}</div>}
        </div>

        {accountsEnabled && (
          <div style={{ marginBottom: 18 }}>
            <label htmlFor="gate-password" style={labelStyle}>{t('gate.fields.password')}</label>
            <input id="gate-password" type="password" autoComplete="new-password" value={password}
                   onChange={e => { setPassword(e.target.value); setWrongPassword(false); }}
                   onFocus={focus} onBlur={e => blur(e, 'password')}
                   style={{ ...inputBase, borderColor: showErr('password') || wrongPassword ? '#A03434' : LINE }} />
            <div style={{ fontSize: 14, color: MUTED, marginTop: 4 }}>{t('gate.password_hint')}</div>
            {showErr('password') && <div style={errStyle}>{errors.password}</div>}
            {wrongPassword && (
              <div style={errStyle}>
                {t('gate.errors.wrong_password')}{' '}
                {resetSent
                  ? <span style={{ fontStyle: 'normal', color: NAVY }}>{t('gate.reset_sent')}</span>
                  : <button type="button" onClick={handleForgot}
                            style={{ background: 'none', border: 'none', padding: 0, color: NAVY, textDecoration: 'underline', cursor: 'pointer', font: 'inherit', fontStyle: 'normal' }}>
                      {t('gate.forgot')}
                    </button>}
              </div>
            )}
          </div>
        )}

        <div style={{ marginBottom: 18 }}>
          <label htmlFor="gate-year" style={labelStyle}>{t('gate.fields.year')}</label>
          <input id="gate-year" type="number" inputMode="numeric" min={1900} max={currentYear}
                 placeholder="1985" value={birthYear}
                 onChange={e => setBirthYear(e.target.value.replace(/\D/g, '').slice(0, 4))}
                 onFocus={focus} onBlur={e => blur(e, 'birthYear')}
                 style={{ ...inputBase, width: 140, borderColor: showErr('birthYear') ? '#A03434' : LINE }} />
          {showErr('birthYear') && <div style={errStyle}>{errors.birthYear}</div>}
        </div>

        {askTurned14 && (
          <div style={{ marginBottom: 18 }}>
            <span style={labelStyle}>{t('gate.fields.turned14')}</span>
            <div style={{ display: 'flex', gap: 8, flexWrap: 'wrap' }}>
              {[true, false].map(v => {
                const active = turned14 === v;
                return (
                  <button key={String(v)} type="button"
                          onClick={() => { setTurned14(v); setTouched(tt => ({ ...tt, turned14: 1 })); }}
                          style={{
                            fontFamily: fontSans, fontSize: 16, padding: '10px 20px', borderRadius: 999,
                            border: `1px solid ${active ? NAVY : LINE}`, background: active ? NAVY : PAPER,
                            color: active ? PAPER : NAVY, cursor: 'pointer', fontWeight: active ? 600 : 400,
                          }}>
                    {t(v ? 'gate.turned14_yes' : 'gate.turned14_no')}
                  </button>
                );
              })}
            </div>
            {showErr('turned14') && <div style={errStyle}>{errors.turned14}</div>}
          </div>
        )}

        {minor && (
          <div style={{ marginBottom: 18, padding: '14px 16px', background: BEIGE, border: `1px solid ${LINE}`, borderRadius: 14 }}>
            <p style={{ fontSize: 16, lineHeight: 1.5, color: INK, margin: '0 0 12px 0' }}>{t('gate.minor_intro')}</p>
            <label htmlFor="gate-guardian" style={labelStyle}>{t('gate.fields.guardian_email')}</label>
            <input id="gate-guardian" type="email" autoComplete="off" value={guardianEmail}
                   onChange={e => setGuardianEmail(e.target.value)} onFocus={focus} onBlur={e => blur(e, 'guardianEmail')}
                   style={{ ...inputBase, borderColor: showErr('guardianEmail') ? '#A03434' : LINE }} />
            {showErr('guardianEmail') && <div style={errStyle}>{errors.guardianEmail}</div>}
          </div>
        )}

        <div style={{ marginBottom: 18 }}>
          <span style={labelStyle}>{t('gate.fields.sex')}</span>
          <div style={{ display: 'flex', gap: 8, flexWrap: 'wrap' }}>
            {SEX_OPTIONS.map(opt => {
              const active = sex === opt.value;
              return (
                <button
                  key={opt.value}
                  type="button"
                  onClick={() => { setSex(opt.value); setTouched(tt => ({ ...tt, sex: 1 })); }}
                  style={{
                    fontFamily: fontSans,
                    fontSize: 16,
                    padding: '10px 20px',
                    borderRadius: 999,
                    border: `1px solid ${active ? NAVY : LINE}`,
                    background: active ? NAVY : PAPER,
                    color: active ? PAPER : NAVY,
                    cursor: 'pointer',
                    transition: 'all 160ms ease',
                    fontWeight: active ? 600 : 400,
                  }}
                  onMouseOver={e => { if (!active) e.currentTarget.style.borderColor = NAVY; }}
                  onMouseOut={e => { if (!active) e.currentTarget.style.borderColor = LINE; }}
                >
                  {opt.label}
                </button>
              );
            })}
          </div>
          {showErr('sex') && <div style={errStyle}>{errors.sex}</div>}
        </div>

        <label style={{
          display: 'flex',
          gap: 12,
          alignItems: 'flex-start',
          padding: '14px 16px',
          background: BEIGE,
          border: `1px solid ${showErr('consent') ? '#A03434' : LINE}`,
          borderRadius: 14,
          cursor: 'pointer',
          marginTop: 8,
        }}>
          <input type="checkbox" checked={consent}
                 onChange={e => { setConsent(e.target.checked); setTouched(tt => ({ ...tt, consent: 1 })); }}
                 style={{ marginTop: 3, width: 16, height: 16, accentColor: NAVY, cursor: 'pointer', flexShrink: 0 }} />
          <span style={{ fontSize: 16, lineHeight: 1.5, color: INK }}>
            {t(!accountsEnabled ? 'gate.consent' : minor ? 'gate.consent_minor' : 'gate.consent_terms')}
            <span
              style={{ display: 'block', marginTop: 6, fontSize: 14, color: MUTED }}
              dangerouslySetInnerHTML={{ __html: t('gate.privacy') }}
            />
          </span>
        </label>
        {showErr('consent') && <div style={errStyle}>{errors.consent}</div>}

        {accountsEnabled && !minor && (
          <label style={{
            display: 'flex', gap: 12, alignItems: 'flex-start', padding: '14px 16px',
            background: PAPER, border: `1px solid ${LINE}`, borderRadius: 14, cursor: 'pointer', marginTop: 10,
          }}>
            <input type="checkbox" checked={newsletter} onChange={e => setNewsletter(e.target.checked)}
                   style={{ marginTop: 3, width: 16, height: 16, accentColor: NAVY, cursor: 'pointer', flexShrink: 0 }} />
            <span style={{ fontSize: 16, lineHeight: 1.5, color: INK }}>{t('gate.consent_newsletter')}</span>
          </label>
        )}

        {guardianError && <div style={{ ...errStyle, marginTop: 12 }}>{guardianError}</div>}

        {submitError && (
          <div style={{
            marginTop: 18,
            padding: '12px 14px',
            background: '#F8E5E5',
            border: '1px solid #C97A7A',
            color: '#7A1F1F',
            fontSize: 16,
            borderRadius: 14,
          }}>
            {submitError}
          </div>
        )}

        <div style={{ marginTop: 28, display: 'flex', justifyContent: 'flex-end' }}>
          <button
            type="submit"
            disabled={submitting}
            style={{
              ...styles.buttonPrimary,
              background: submitting ? NAVY_SOFT : NAVY,
              cursor: submitting ? 'wait' : 'pointer',
              opacity: submitting ? 0.85 : 1,
            }}
            onMouseOver={e => { if (!submitting) e.currentTarget.style.background = NAVY_SOFT; }}
            onMouseOut={e => { if (!submitting) e.currentTarget.style.background = NAVY; }}
          >
            {submitting ? t('gate.submitting') : t(accountsEnabled ? 'gate.submit_account' : 'gate.submit')}
          </button>
        </div>
      </form>
    </div>
  );
}

// ───────── Datos que faltan (quien ya tiene cuenta) ─────────

/**
 * Qué le falta al perfil de quien hace el test con la sesión iniciada: 'name' | 'birthYear' | 'sex'.
 * Las cuentas que se crean por detrás (sin el formulario del test) nacen sin estos datos, y sin el año de
 * nacimiento el portal no puede preparar el reto ni las preguntas personales.
 */
function datosQueFaltan(d) {
  return ['name', 'birthYear', 'sex'].filter((k) => !d?.[k]);
}

/** Pide solo lo que falta, lo guarda en el perfil y sigue. `datos`: lo que ya se sabe. `onOk(datosCompletos)`. */
function DatosQueFaltan({ userId, datos, onOk }) {
  const { t } = useT();
  const faltan = useMemo(() => datosQueFaltan(datos), [datos]);
  const [name, setName] = useState('');
  const [birthYear, setBirthYear] = useState('');
  const [sex, setSex] = useState('');
  const [touched, setTouched] = useState(false);
  const [saving, setSaving] = useState(false);
  const [error, setError] = useState(null);
  const currentYear = new Date().getFullYear();
  const sexOpts = t('gate.sex_options');
  const pide = (k) => faltan.includes(k);
  const errors = {
    name: pide('name') && name.trim().length < 2 ? t('gate.errors.name') : null,
    birthYear: !pide('birthYear') ? null : (() => {
      if (!birthYear) return t('gate.errors.year_required');
      const n = Number(birthYear);
      if (!Number.isInteger(n) || n < 1900 || n > currentYear) return t('gate.errors.year_range', { max: currentYear });
      // Un menor de 14 necesita la autorización de su tutor, que solo se pide al crear la cuenta.
      if (currentYear - n < 14) return t('gate.faltan.menor');
      return null;
    })(),
    sex: pide('sex') && !sex ? t('gate.errors.sex') : null,
  };
  const showErr = (k) => touched && errors[k];
  const inputBase = { width: '100%', fontFamily: fontSans, fontSize: 18, padding: '12px 14px', background: '#fff', color: INK, border: `1px solid ${LINE}`, borderRadius: 12, outline: 'none', boxSizing: 'border-box' };
  const labelStyle = { display: 'block', fontFamily: fontSans, fontSize: 16, color: NAVY, fontWeight: 600, marginBottom: 6 };
  const errStyle = { fontSize: 16, color: '#A03434', marginTop: 4 };

  async function guardar(e) {
    e.preventDefault();
    setTouched(true);
    if (Object.values(errors).some(Boolean) || saving) return;
    setSaving(true);
    setError(null);
    const completos = {
      name: pide('name') ? name.trim() : datos.name,
      birthYear: pide('birthYear') ? Number(birthYear) : datos.birthYear,
      sex: pide('sex') ? sex : datos.sex,
    };
    const campos = {
      ...(pide('name') ? { first_name: completos.name } : null),
      ...(pide('birthYear') ? { birth_year: completos.birthYear } : null),
      ...(pide('sex') ? { sex: completos.sex } : null),
    };
    const { error: err } = await supabase.from('profiles').update(campos).eq('id', userId);
    if (err) {
      console.error('[test] datos del perfil sin guardar:', err.message);
      setError(t('gate.faltan.error'));
      setSaving(false);
      return;
    }
    onOk(completos);
  }

  return (
    <div style={styles.card}>
      <div style={styles.subtitle}>{t('gate.eyebrow')}</div>
      <h2 style={{ ...styles.h1, fontSize: 28 }}>{t('gate.faltan.title')}</h2>
      <p style={{ ...styles.para, marginTop: 12 }}>{t('gate.faltan.intro')}</p>
      <form onSubmit={guardar} noValidate style={{ marginTop: 24 }}>
        {pide('name') && (
          <div style={{ marginBottom: 18 }}>
            <label htmlFor="faltan-name" style={labelStyle}>{t('gate.fields.name')}</label>
            <input id="faltan-name" type="text" autoComplete="given-name" value={name} onChange={e => setName(e.target.value)}
                   style={{ ...inputBase, borderColor: showErr('name') ? '#A03434' : LINE }} />
            {showErr('name') && <div role="alert" style={errStyle}>{errors.name}</div>}
          </div>
        )}
        {pide('birthYear') && (
          <div style={{ marginBottom: 18 }}>
            <label htmlFor="faltan-year" style={labelStyle}>{t('gate.fields.year')}</label>
            <input id="faltan-year" type="number" inputMode="numeric" min={1900} max={currentYear} placeholder="1985" value={birthYear}
                   onChange={e => setBirthYear(e.target.value.replace(/\D/g, '').slice(0, 4))}
                   style={{ ...inputBase, width: 140, borderColor: showErr('birthYear') ? '#A03434' : LINE }} />
            {showErr('birthYear') && <div role="alert" style={errStyle}>{errors.birthYear}</div>}
          </div>
        )}
        {pide('sex') && (
          <div style={{ marginBottom: 18 }}>
            <span style={labelStyle}>{t('gate.fields.sex')}</span>
            <div style={{ display: 'flex', gap: 8, flexWrap: 'wrap' }}>
              {['mujer', 'hombre'].map((v) => {
                const active = sex === v;
                return (
                  <button key={v} type="button" aria-pressed={active} onClick={() => setSex(v)}
                          style={{ fontFamily: fontSans, fontSize: 18, minHeight: 48, padding: '10px 22px', borderRadius: 999, border: `1px solid ${active ? NAVY : LINE}`,
                            background: active ? NAVY : PAPER, color: active ? PAPER : NAVY, cursor: 'pointer', fontWeight: active ? 600 : 400 }}>
                    {sexOpts[v]}
                  </button>
                );
              })}
            </div>
            {showErr('sex') && <div role="alert" style={errStyle}>{errors.sex}</div>}
          </div>
        )}
        {error && <div role="alert" style={{ marginTop: 8, padding: '12px 16px', background: '#FBEDED', border: '1px solid #E5B5B5', color: '#7A1F1F', fontSize: 16, borderRadius: 14 }}>{error}</div>}
        <div style={{ marginTop: 28, display: 'flex', justifyContent: 'flex-end' }}>
          <button type="submit" disabled={saving} style={{ ...styles.buttonPrimary, background: saving ? NAVY_SOFT : NAVY, cursor: saving ? 'wait' : 'pointer' }}>
            {saving ? t('gate.submitting') : t('gate.faltan.submit')}
          </button>
        </div>
      </form>
    </div>
  );
}

// ───────── Main ─────────

const PHASE = { WELCOME: 'welcome', STAGE1: 'stage1', TIE: 'tie', TRANSITION: 'transition', STAGE2: 'stage2', QUALIFY: 'qualify', QUALIFY2: 'qualify2', GATE: 'gate', FALTAN: 'faltan', RESULT: 'result' };

function QualifySource({ conoceAlex, progress, total, onSubmit, onBack }) {
  const { t } = useT();
  const [selected, setSelected] = useState('');
  const [otherText, setOtherText] = useState('');
  const [institutionText, setInstitutionText] = useState('');

  const options = conoceAlex
    ? t('test.qualify_source.yes_options')
    : t('test.qualify_source.no_options');

  const title = conoceAlex
    ? t('test.qualify_source.yes_title')
    : t('test.qualify_source.no_title');

  const needsDetail = selected === 'other' || selected === 'institution';
  const detailFilled = selected === 'other' ? otherText.trim().length > 0 : selected === 'institution' ? institutionText.trim().length > 0 : true;
  const canSubmit = selected && (!needsDetail || detailFilled);

  function handleSubmit() {
    if (!canSubmit) return;
    let value;
    if (selected === 'other') value = otherText.trim();
    else if (selected === 'institution') value = `${options[selected]} - ${institutionText.trim()}`;
    else value = options[selected];
    onSubmit(value);
  }

  return (
    <div style={styles.card} className="vl-test-card">
      <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', marginBottom: 8 }}>
        <span style={styles.progress}>{t('test.question.progress', { n: progress, total })}</span>
        <button type="button" style={{ ...styles.buttonGhost, cursor: 'pointer' }} onClick={onBack}>
          {t('test.question.back')}
        </button>
      </div>

      <div style={{ height: 6, background: 'rgba(27,42,74,0.08)', borderRadius: 999, overflow: 'hidden', marginBottom: 8 }}>
        <div style={{ height: '100%', width: `${(progress / total) * 100}%`, background: GOLD, transition: 'width 240ms ease' }} />
      </div>

      <div style={styles.questionText}>{title}</div>

      <div style={{ display: 'flex', flexDirection: 'column', gap: 12, maxWidth: 420, margin: '0 auto' }}>
        {Object.entries(options).map(([key, label]) => (
          <React.Fragment key={key}>
          <button
            style={{
              ...styles.yesNoBtn,
              width: '100%',
              minWidth: 0,
              textAlign: 'left',
              fontSize: 16,
              padding: '14px 20px',
              background: selected === key ? NAVY : PAPER,
              color: selected === key ? PAPER : NAVY,
            }}
            onClick={() => { setSelected(key); if (key !== 'other') setOtherText(''); if (key !== 'institution') setInstitutionText(''); }}
          >{label}</button>
          {key === 'institution' && selected === 'institution' && (
            <input
              type="text"
              value={institutionText}
              onChange={e => setInstitutionText(e.target.value)}
              placeholder={t('test.qualify_source.institution_placeholder')}
              style={{
                fontFamily: fontSans,
                fontSize: 18,
                padding: '12px 16px',
                border: `1px solid ${LINE}`,
                borderRadius: 12,
                outline: 'none',
                width: '100%',
                boxSizing: 'border-box',
              }}
              onFocus={e => { e.target.style.borderColor = NAVY; }}
              onBlur={e => { e.target.style.borderColor = LINE; }}
              autoFocus
            />
          )}
          </React.Fragment>
        ))}
        <button
          style={{
            ...styles.yesNoBtn,
            width: '100%',
            minWidth: 0,
            textAlign: 'left',
            fontSize: 16,
            padding: '14px 20px',
            background: selected === 'other' ? NAVY : PAPER,
            color: selected === 'other' ? PAPER : NAVY,
          }}
          onClick={() => { setSelected('other'); setInstitutionText(''); }}
        >{t('test.qualify_source.other')}</button>
        {selected === 'other' && (
          <input
            type="text"
            value={otherText}
            onChange={e => setOtherText(e.target.value)}
            placeholder={t('test.qualify_source.other_placeholder')}
            style={{
              fontFamily: fontSans,
              fontSize: 18,
              padding: '12px 16px',
              border: `1px solid ${LINE}`,
              borderRadius: 12,
              outline: 'none',
              width: '100%',
              boxSizing: 'border-box',
            }}
            onFocus={e => { e.target.style.borderColor = NAVY; }}
            onBlur={e => { e.target.style.borderColor = LINE; }}
          />
        )}
      </div>
      <div style={{ textAlign: 'center', marginTop: 28 }}>
        <button
          style={{
            ...styles.buttonPrimary,
            opacity: canSubmit ? 1 : 0.4,
            pointerEvents: canSubmit ? 'auto' : 'none',
          }}
          onClick={handleSubmit}
        >{t('test.qualify_source.continue')}</button>
      </div>
    </div>
  );
}

export default function TestTBP() {
  const [phase, setPhase] = useState(PHASE.WELCOME);
  // Para redirigir al "thank-you" localizado tras enviar el gate.
  // useLocalPath traduce la ruta canónica '/tests/temperamento/gracias' al
  // slug del idioma activo (ej. '/en/tests/temperament/thank-you').
  const navigate = useNavigate();
  const lp = useLocalPath();
  const { t, lang } = useT();

  const [s1Order, setS1Order] = useState([]);
  const [s1Answers, setS1Answers] = useState([]);
  const [s1Index, setS1Index] = useState(0);

  const [tieTypes, setTieTypes] = useState([]);
  const [tieOrder, setTieOrder] = useState([]);
  const [tieAnswers, setTieAnswers] = useState([]);
  const [tieIndex, setTieIndex] = useState(0);

  const [primario, setPrimario] = useState(null);
  const [stage1Scores, setStage1Scores] = useState(null);

  const [s2Order, setS2Order] = useState([]);
  const [s2Answers, setS2Answers] = useState([]);
  const [s2Index, setS2Index] = useState(0);

  const [result, setResult] = useState(null);
  const [conoceAlex, setConoceAlex] = useState(null);
  const [qualifySource, setQualifySource] = useState('');
  const [guardianPending, setGuardianPending] = useState(false);
  const session = useSession();
  // Con sesión: lo que se sabe de la persona (perfil) y la respuesta a «¿conoces…?» con la que se envía.
  const [datosCuenta, setDatosCuenta] = useState(null);
  const [conoceEnvio, setConoceEnvio] = useState(null);

  const totalQuestions = useMemo(() => 16 + tieOrder.length + 6 + 1 + 1, [tieOrder]);

  const globalIndex = useMemo(() => {
    if (phase === PHASE.STAGE1) return s1Index + 1;
    if (phase === PHASE.TIE) return 16 + tieIndex + 1;
    if (phase === PHASE.STAGE2) return 16 + tieOrder.length + s2Index + 1;
    if (phase === PHASE.QUALIFY) return 16 + tieOrder.length + 6 + 1;
    if (phase === PHASE.QUALIFY2) return 16 + tieOrder.length + 6 + 1 + 1;
    return 0;
  }, [phase, s1Index, tieIndex, s2Index, tieOrder.length]);

  function start() {
    setS1Order(buildStage1Order());
    setS1Answers([]);
    setS1Index(0);
    setTieTypes([]); setTieOrder([]); setTieAnswers([]); setTieIndex(0);
    setPrimario(null); setStage1Scores(null);
    setS2Order([]); setS2Answers([]); setS2Index(0);
    setResult(null);
    setConoceAlex(null);
    setQualifySource('');
    setPhase(PHASE.STAGE1);
  }

  function answerStage1(value) {
    const next = [...s1Answers]; next[s1Index] = value;
    setS1Answers(next);
    if (s1Index + 1 < s1Order.length) {
      setS1Index(s1Index + 1);
    } else {
      const scores = applyAnswers(s1Order, next);
      const { tiedTypes } = topAndMargin(scores);
      if (tiedTypes.length >= 2) {
        const items = tiedTypes.flatMap(tk => TIE_IDS[tk].map(id => ({ id, type: tk })));
        const ordered = shuffle(items);
        setTieTypes(tiedTypes);
        setTieOrder(ordered);
        setTieAnswers([]);
        setTieIndex(0);
        setPhase(PHASE.TIE);
      } else {
        finalizeStage1(scores, [], []);
      }
    }
  }

  function backStage1() {
    if (s1Index === 0) return;
    setS1Index(s1Index - 1);
  }

  function answerTie(value) {
    const next = [...tieAnswers]; next[tieIndex] = value;
    setTieAnswers(next);
    if (tieIndex + 1 < tieOrder.length) {
      setTieIndex(tieIndex + 1);
    } else {
      const s1Scores = applyAnswers(s1Order, s1Answers);
      const tieScores = applyAnswers(tieOrder, next);
      const merged = mergeScores(s1Scores, tieScores);
      let { top, tiedTypes } = topAndMargin(merged);
      if (tiedTypes.length >= 2) {
        const yesByType = { COL: 0, SAN: 0, MEL: 0, FLE: 0 };
        for (let i = 0; i < s1Order.length; i++) {
          if (s1Answers[i] === 'SI') yesByType[TYPE_BY_ID[s1Order[i].id]] += 1;
        }
        top = tiedTypes.reduce((best, tk) => (yesByType[tk] > yesByType[best] ? tk : best), tiedTypes[0]);
      }
      finalizeStage1(merged, tieOrder, next, top);
    }
  }

  function backTie() {
    if (tieIndex === 0) return;
    setTieIndex(tieIndex - 1);
  }

  function finalizeStage1(scoresMerged, _tieO, _tieA, forcedPrimario) {
    const top = forcedPrimario || topAndMargin(scoresMerged).top;
    setStage1Scores(scoresMerged);
    setPrimario(top);
    setS2Order(buildStage2Order(top));
    setS2Answers([]);
    setS2Index(0);
    setPhase(PHASE.TRANSITION);
  }

  function continueToStage2() {
    setPhase(PHASE.STAGE2);
  }

  function answerStage2(value) {
    const next = [...s2Answers]; next[s2Index] = value;
    setS2Answers(next);
    if (s2Index + 1 < s2Order.length) {
      setS2Index(s2Index + 1);
    } else {
      const score_s2 = computeStage2Score(s2Order, next);
      const decision = decideProfile(primario, stage1Scores, score_s2);
      setResult(decision);
      setPhase(PHASE.QUALIFY);
    }
  }

  function backStage2() {
    if (s2Index === 0) return;
    setS2Index(s2Index - 1);
  }

  function answerQualify(value) {
    setConoceAlex(value === 'SI');
    // Quien llega por invitación de otra persona («Tu entorno») no ve «¿cómo has llegado?»:
    // el origen ya se sabe y se anota como referido (equivale a «Otros: referido»).
    if (esReferido()) { answerQualify2(ORIGEN_REFERIDO, value === 'SI'); return; }
    setPhase(PHASE.QUALIFY2);
  }

  // conoce: solo cuando se llama en el mismo gesto que la pregunta anterior (referidos), porque el
  // estado conoceAlex aún no se ha actualizado.
  function answerQualify2(value, conoce = conoceAlex) {
    setQualifySource(value);
    if (session?.user) {
      seguirConSesion(value, conoce);
    } else {
      setPhase(PHASE.GATE);
    }
  }

  // Con sesión: si al perfil le falta algo de lo que pide el formulario del test (cuentas creadas por detrás),
  // se pide antes de guardar el resultado; si no, se guarda directamente.
  async function seguirConSesion(qSource, conoce) {
    const user = session.user;
    const meta = user.user_metadata || {};
    let perfil = null;
    try {
      const { data } = await supabase.from('profiles').select('first_name, birth_year, sex').eq('id', user.id).maybeSingle();
      perfil = data;
    } catch (err) { console.error('[test] perfil sin leer:', err); }
    const datos = {
      name: perfil?.first_name || meta.first_name || '',
      birthYear: Number(perfil?.birth_year || meta.birth_year) || 0,
      sex: perfil?.sex || meta.sex || '',
    };
    setDatosCuenta(datos);
    setConoceEnvio(conoce);
    if (datosQueFaltan(datos).length) { setPhase(PHASE.FALTAN); window.scrollTo({ top: 0 }); return; }
    autoSubmitLoggedIn(qSource, conoce, datos);
  }

  async function autoSubmitLoggedIn(qSource, conoce = conoceAlex, datos = datosCuenta) {
    const user = session.user;
    const profile = t(`result.profiles.${result.key}`);
    const tempInfo = t(`temperaments.${primario}`);
    const payload = {
      contact: {
        name: datos?.name || '',
        email: user.email,
        birthYear: datos?.birthYear || 0,
        sex: datos?.sex || '',
        consent: true,
        consentTimestamp: new Date().toISOString(),
        language: lang,
        conoceAlex: conoce === true,
        qualifySource: qSource || '',
      },
      result: {
        profileKey: result.key,
        profileName: profile.name,
        profileLabel: profile.label,
        primario,
        primarioName: tempInfo.name,
        challenge: profile.challenge,
        isPure: result.isPure,
        margin: result.margin,
        scoreS2: result.score_s2,
        secundario: result.secundario || null,
      },
      meta: { version: 'tbp-v1', submittedAt: new Date().toISOString() },
    };
    window.dataLayer = window.dataLayer || [];
    window.dataLayer.push({
      event: 'fin_test_temperamento',
      test_anio: payload.contact.birthYear,
      test_sexo: payload.contact.sex,
      test_temperamento: primario,
    });
    submitContact(payload).catch(err => console.error('submitContact error:', err));
    const resultToSave = {
      profileKey: result.key,
      primario,
      secundario: result.secundario || null,
      isPure: result.isPure,
      margin: result.margin,
      scoreS2: result.score_s2,
      answers: {
        stage1: s1Order.map((it, i) => [it.id, s1Answers[i]]),
        tie: tieOrder.map((it, i) => [it.id, tieAnswers[i]]),
        stage2: s2Order.map((it, i) => [it.id, s2Answers[i]]),
      },
      language: lang,
    };
    try {
      await saveTemperamentResult(resultToSave);
    } catch (err) {
      console.error('saveTemperamentResult error:', err);
    }
    navigate(lp('/app') + '?test=ok');
  }

  function onGateOk(opts = {}) {
    // Menor de 14: su cuenta espera al tutor. Ve el resultado aquí mismo.
    if (opts.pendingGuardian) {
      setGuardianPending(true);
      setPhase(PHASE.RESULT);
      window.scrollTo({ top: 0, behavior: 'smooth' });
      return;
    }
    // Con cuentas: el usuario ya tiene sesión y su resultado guardado; su
    // panel es ahora la página de resultados en todos los idiomas.
    if (accountsEnabled) {
      navigate(lp('/tests/temperamento/gracias'));
      return;
    }
    // RU: mostramos el resultado in-page (PHASE.RESULT) tras guardar el
    // contacto en Brevo; los textos de los 12 perfiles vienen del e-book
    // «Задачи твоего темперамента» (sección «12 типов темперамента»).
    // Resto de idiomas: redirigimos a la página de agradecimiento y el
    // usuario recibe los resultados por email (Brevo automation).
    if (lang === 'ru') {
      setPhase(PHASE.RESULT);
      window.scrollTo({ top: 0, behavior: 'smooth' });
      return;
    }
    navigate(lp('/tests/temperamento/gracias'));
  }

  function restart() {
    setPhase(PHASE.WELCOME);
  }

  let body;
  if (phase === PHASE.WELCOME) {
    body = <Welcome onStart={start} />;
  } else if (phase === PHASE.STAGE1) {
    body = <Question progress={globalIndex} total={totalQuestions} item={s1Order[s1Index]} onAnswer={answerStage1} onBack={backStage1} canBack={s1Index > 0} />;
  } else if (phase === PHASE.TIE) {
    body = <Question progress={globalIndex} total={totalQuestions} item={tieOrder[tieIndex]} onAnswer={answerTie} onBack={backTie} canBack={tieIndex > 0} />;
  } else if (phase === PHASE.TRANSITION) {
    body = <Transition primario={primario} onContinue={continueToStage2} />;
  } else if (phase === PHASE.STAGE2) {
    body = <Question progress={globalIndex} total={totalQuestions} item={s2Order[s2Index]} onAnswer={answerStage2} onBack={backStage2} canBack={s2Index > 0} />;
  } else if (phase === PHASE.QUALIFY) {
    body = <Question progress={globalIndex} total={totalQuestions} item={{ id: 'QUALIFY' }} onAnswer={answerQualify} onBack={() => {}} canBack={false} yesLabel={t('test.question.qualify_yes')} noLabel={t('test.question.qualify_no')} />;
  } else if (phase === PHASE.QUALIFY2) {
    body = <QualifySource conoceAlex={conoceAlex} progress={globalIndex} total={totalQuestions} onSubmit={answerQualify2} onBack={() => { setConoceAlex(null); setPhase(PHASE.QUALIFY); }} />;
  } else if (phase === PHASE.GATE) {
    body = <GateForm profileKey={result.key} primario={primario} decision={result}
                     answers={{ stage1: s1Order.map((it, i) => [it.id, s1Answers[i]]), tie: tieOrder.map((it, i) => [it.id, tieAnswers[i]]), stage2: s2Order.map((it, i) => [it.id, s2Answers[i]]) }}
                     conoceAlex={conoceAlex} qualifySource={qualifySource} onSubmitOk={onGateOk} />;
  } else if (phase === PHASE.FALTAN) {
    body = <DatosQueFaltan userId={session.user.id} datos={datosCuenta} onOk={(d) => { setDatosCuenta(d); autoSubmitLoggedIn(qualifySource, conoceEnvio, d); }} />;
  } else if (phase === PHASE.RESULT) {
    body = (
      <>
        {guardianPending && (
          <div role="status" style={{ ...styles.card, maxWidth: 980, marginBottom: 20, background: GOLD_SOFT, border: `1px solid ${GOLD}` }}>
            <div style={styles.subtitle}>{t('gate.pending.eyebrow')}</div>
            <p style={{ ...styles.para, margin: 0 }}>{t('gate.pending.text')}</p>
          </div>
        )}
        <ResultScreen profileKey={result.key} primario={primario} secondaryStrength={result.isPure ? null : Math.abs(result.score_s2)} onRestart={restart} inPanel={guardianPending} />
      </>
    );
  }

  return <TestShell>{body}</TestShell>;
}

// Fondo, tipografías y estilos globales del test. Lo reutiliza «Mi panel».
export function TestShell({ children }) {
  useEffect(() => { cargarFuentesPortal(); }, []);
  return (
    <div style={styles.app}>
      <style>{`
        * { box-sizing: border-box; }
        button:focus-visible { outline: 2px solid ${GOLD}; outline-offset: 2px; }
        @media (max-width: 480px) {
          .vl-test-card { padding: 28px 20px !important; }
          .vl-yesno-row > button { flex: 1 1 100%; min-width: 0 !important; }
        }
      `}</style>
      {children}
    </div>
  );
}
