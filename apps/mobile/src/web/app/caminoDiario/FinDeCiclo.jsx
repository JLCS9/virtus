// Fin de ciclo: cuando la meta ha cumplido su plazo, se ofrece un mini-test de esa virtud (solo su bloque de
// preguntas del test de carácter), se enseña el avance y se propone la siguiente meta. Al aceptarla se cierra
// el ciclo y se abre el siguiente. Reglas en lib/miniTest.js y lib/diaCamino.js (siguienteMeta).
//  · Con test de carácter completo: mini-test, o saltarlo (entonces la siguiente meta es la siguiente virtud
//    más baja, sin contar la que acaba de trabajar).
//  · Sin test: se le invita a hacerlo; si no, repite su virtud-desafío.
import { useState } from 'react';
import { fetchCharacterRows, saveCharacterPartial } from '../../account/account';
import { pasarDeCiclo } from '../../account/caminoDiario';
import { useDatos } from '../../account/useDatos';
import TEST from '../../data/character-test.json';
import { LocalLink as Link, useT } from '../../i18n';
import { sumarDias } from '../../lib/camino.js';
import { DIAS_CICLO, cicloDeMeta, siguienteMeta } from '../../lib/diaCamino.js';
import { preguntasDeVirtud, puntuarMiniTest, resultadoParcial, ultimoCompleto } from '../../lib/miniTest.js';
import { VIRTUDES, resultadoCaracter, virtudConArticulo } from '../../lib/virtudes.js';
import { FONT_BODY, FONT_SLAB, GOLD_REF, GOLD_REF_DK, INK, LINE, MUTED, NAVY, PAPER, botonContorno, botonSobreClaro, eyebrow, parrafo, tarjeta, titulo } from '../tokens';
import { EsqueletoTarjeta } from '../Esqueleto';
import { lineaDe } from './useHoy';

const nombreDe = (virtud) => VIRTUDES.find((v) => v.clave === virtud)?.nombre ?? virtud;
// De «Totalmente de acuerdo» (arriba) a «Totalmente en desacuerdo» (abajo), como en el test completo.
const LIKERT = [['strongly_agree', 1], ['agree', 0.5], ['neutral', 0], ['disagree', -0.5], ['strongly_disagree', -1]];
const opcion = { fontFamily: FONT_BODY, fontSize: 18, color: INK, background: PAPER, border: `1px solid ${LINE}`, borderRadius: 12, padding: '12px 16px', minHeight: 48, textAlign: 'left', cursor: 'pointer' };

export default function FinDeCiclo({ hoyState, tempClave }) {
  const { t } = useT();
  const { camino, ciclo } = hoyState;
  const filas = useDatos(`caracter-filas:${camino.userId}`, fetchCharacterRows);
  const [fase, setFase] = useState('inicio'); // 'inicio' · 'test' · 'avance' · 'meta'
  const [respuestas, setRespuestas] = useState([]);
  const [nuevo, setNuevo] = useState(null); // { puntuacion, valores, antes } tras el mini-test
  const [estado, setEstado] = useState(null); // null · 'guardando' · 'error'

  if (!filas.listo && !filas.error) return <EsqueletoTarjeta alto={280} />;

  const lista = filas.datos ?? [];
  const tieneCompleto = Boolean(ultimoCompleto(lista));
  const ultimo = resultadoCaracter(lista[0]?.result); // el más reciente, completo o parcial
  const virtud = ciclo.virtud;
  const preguntas = preguntasDeVirtud(TEST, virtud);
  const guardando = estado === 'guardando';
  const error = estado === 'error' && <p role="alert" style={{ ...parrafo, color: '#9b1c1c', marginTop: 14 }}>{t('camino.error_guardar')}</p>;

  // Si ya midió su carácter después de cumplirse el plazo (hizo el mini-test y salió sin pasar de ciclo, o
  // acaba de hacer el test completo), no se le vuelve a preguntar: se va directo a la siguiente meta. Un día
  // de margen, porque la fecha del resultado va en UTC y la del ciclo es local.
  const finDelPlazo = sumarDias(ciclo.inicio, ciclo.dias - 1);
  const medidoYa = Boolean(ultimo) && String(lista[0]?.taken_at ?? '').slice(0, 10) >= finDelPlazo;
  const medido = Boolean(nuevo) || medidoYa;
  const paso = fase === 'inicio' && medidoYa ? 'meta' : fase;

  // Los valores con los que se elige la siguiente meta: los del mini-test si se ha hecho; si no, los últimos.
  const valores = nuevo?.valores ?? ultimo?.valores ?? null;
  const meta = siguienteMeta({ clave: tempClave, valores, virtudActual: virtud, miniTestHecho: medido });

  async function responder(valor) {
    const todas = [...respuestas, valor];
    if (todas.length < preguntas.length) { setRespuestas(todas); return; }
    const puntuacion = puntuarMiniTest(TEST, virtud, todas);
    const result = resultadoParcial(ultimo, virtud, puntuacion);
    setEstado('guardando');
    try {
      await saveCharacterPartial(result);
    } catch {
      setEstado('error');
      return;
    }
    setEstado(null);
    setRespuestas(todas);
    setNuevo({ puntuacion, valores: resultadoCaracter(result).valores, antes: ultimo.valores[virtud] });
    setFase('avance');
    filas.recargar();
  }

  async function empezar() {
    setEstado('guardando');
    try {
      const pctFin = nuevo ? nuevo.puntuacion.global : medidoYa ? valores[virtud] : null;
      await pasarDeCiclo(camino.userId, ciclo, cicloDeMeta(meta, { valores, inicio: camino.hoy, duracion: DIAS_CICLO }), pctFin);
    } catch {
      setEstado('error');
      return;
    }
    setEstado(null);
    camino.recargar();
  }

  const marco = (hijos) => (
    <section style={tarjeta} aria-label={t('camino.fin.eyebrow')}>
      <div style={eyebrow}>{t('camino.fin.eyebrow')}</div>
      {hijos}
    </section>
  );

  if (paso === 'inicio') {
    return marco(
      <>
        <h2 style={{ ...titulo(30), margin: '10px 0 8px' }}>{t('camino.fin.titulo', { virtud: nombreDe(virtud).toLowerCase() })}</h2>
        {tieneCompleto ? (
          <>
            <p style={parrafo}>{t('camino.fin.mini_intro', { n: preguntas.length, virtud: virtudConArticulo(virtud) })}</p>
            <div style={{ display: 'flex', flexWrap: 'wrap', gap: 12, marginTop: 18 }}>
              <button type="button" style={botonSobreClaro} onClick={() => setFase('test')}>{t('camino.fin.mini_hacer')}</button>
              <button type="button" style={botonContorno} onClick={() => setFase('meta')}>{t('camino.fin.mini_saltar')}</button>
            </div>
          </>
        ) : (
          <>
            <p style={parrafo}>{t('camino.fin.sin_test')}</p>
            <div style={{ display: 'flex', flexWrap: 'wrap', gap: 12, marginTop: 18 }}>
              <Link to="/tests/caracter?desde=portal" style={{ ...botonSobreClaro, textDecoration: 'none' }}>{t('camino.fin.hacer_test')}</Link>
              <button type="button" style={botonContorno} onClick={() => setFase('meta')}>{t('camino.fin.seguir_sin_test')}</button>
            </div>
          </>
        )}
      </>,
    );
  }

  if (paso === 'test') {
    const i = Math.min(respuestas.length, preguntas.length - 1);
    const etiquetas = t('tbp_character.question.likert');
    return marco(
      <>
        <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', gap: 12, marginTop: 10 }}>
          <span style={{ fontFamily: FONT_BODY, fontSize: 16, color: MUTED }}>{t('tbp_character.question.progress', { n: i + 1, total: preguntas.length })}</span>
          {i > 0 && (
            <button type="button" disabled={guardando} onClick={() => setRespuestas(respuestas.slice(0, -1))} style={{ background: 'none', border: 'none', fontFamily: FONT_BODY, fontSize: 16, color: MUTED, cursor: 'pointer', padding: 4 }}>
              {t('tbp_character.question.back')}
            </button>
          )}
        </div>
        <div aria-hidden style={{ height: 4, borderRadius: 999, background: 'rgba(27,42,74,0.12)', overflow: 'hidden', margin: '8px 0 0' }}>
          <div style={{ height: '100%', width: `${((i + 1) / preguntas.length) * 100}%`, background: GOLD_REF, transition: 'width 240ms ease' }} />
        </div>
        <h2 style={{ fontFamily: FONT_SLAB, fontSize: 20, lineHeight: 1.45, fontWeight: 500, color: NAVY, margin: '18px 0 16px' }}>{preguntas[i].text.es}</h2>
        <div role="group" aria-label={preguntas[i].text.es} style={{ display: 'grid', gap: 10 }}>
          {LIKERT.map(([clave, valor]) => (
            <button key={clave} type="button" disabled={guardando} onClick={() => responder(valor)} style={opcion}>{etiquetas[clave]}</button>
          ))}
        </div>
        {error}
      </>,
    );
  }

  if (paso === 'avance') {
    const antes = Math.round(nuevo.antes);
    const ahora = Math.round(nuevo.puntuacion.global);
    const cambio = ahora - antes;
    return marco(
      <>
        <h2 style={{ ...titulo(30), margin: '10px 0 14px' }}>{t('camino.fin.avance_titulo', { virtud: nombreDe(virtud).toLowerCase() })}</h2>
        <div style={{ display: 'flex', alignItems: 'baseline', gap: 14, flexWrap: 'wrap', fontFamily: FONT_SLAB, color: NAVY }}>
          <span style={{ fontSize: 26, color: MUTED }}>{antes} %</span>
          <span aria-hidden style={{ fontSize: 24, color: GOLD_REF_DK }}>→</span>
          <span style={{ fontSize: 44, fontWeight: 700 }}>{ahora} %</span>
        </div>
        <p style={{ ...parrafo, marginTop: 10 }}>{t(cambio > 0 ? 'camino.fin.avance_sube' : cambio < 0 ? 'camino.fin.avance_baja' : 'camino.fin.avance_igual', { n: Math.abs(cambio) })}</p>
        <div style={{ marginTop: 18 }}><button type="button" style={botonSobreClaro} onClick={() => setFase('meta')}>{t('camino.fin.ver_meta')}</button></div>
      </>,
    );
  }

  // fase 'meta'
  const repite = meta.virtud === virtud;
  return marco(
    <>
      <p style={{ ...parrafo, margin: '10px 0 2px' }}>{t(repite ? 'camino.fin.meta_repite' : 'camino.fin.meta_siguiente')}</p>
      <h2 style={{ ...titulo(36), margin: '0 0 10px' }}>{nombreDe(meta.virtud)}</h2>
      <p style={parrafo}>
        {t(`camino.ciclo.motivo.${meta.motivo}`)}
        {valores?.[meta.virtud] != null ? ` ${t('camino.fin.meta_pct', { n: Math.round(valores[meta.virtud]) })}` : ''}
      </p>
      {lineaDe(meta.casilla) && <p style={{ ...parrafo, marginTop: 6 }}><strong>{t('camino.ciclo.linea')}</strong> {lineaDe(meta.casilla)}</p>}
      <div style={{ marginTop: 18 }}>
        <button type="button" disabled={guardando} style={botonSobreClaro} onClick={empezar}>{guardando ? t('camino.noche.guardando') : t('camino.fin.empezar')}</button>
      </div>
      {error}
    </>,
  );
}
