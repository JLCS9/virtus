// El día cerrado: lo que se ve en Hoy cuando el examen de la noche ya está hecho. Es la tarjeta protagonista
// (azul marino) y no se contradice con nada: dice cómo quedó el reto, cuántos hábitos se hicieron, deja
// releer el examen («Ver mi examen») y cuenta lo que viene mañana. Sobre el reto de hoy ya no se puede
// actuar, así que aquí no hay botones para cambiarlo. Si el reto salió (sí o a medias), ofrece hacerlo hábito.
import { useState } from 'react';
import { crearHabito } from '../../account/caminoDiario';
import { useT } from '../../i18n';
import { fechasDe, tieneCasilla } from '../../lib/habitos.js';
import { FONT_BODY, GOLD_REF, NAVY, PAPER, botonPrimario, parrafo, rotulo, tarjeta, titulo } from '../tokens';

const SUAVE = 'rgba(255,255,255,0.72)';
const RAYA = '1px solid rgba(255,255,255,0.16)';
const claro = { ...botonPrimario, color: NAVY, background: PAPER, boxShadow: 'none' };
const contorno = { ...botonPrimario, color: PAPER, background: 'transparent', border: '1px solid rgba(255,255,255,0.45)', boxShadow: 'none' };

function Dato({ etiqueta, valor }) {
  return (
    <div style={{ flex: '1 1 130px', minWidth: 0 }}>
      <div style={{ ...rotulo, color: SUAVE }}>{etiqueta}</div>
      <div style={{ fontFamily: FONT_BODY, fontSize: 20, fontWeight: 700, color: PAPER, marginTop: 4 }}>{valor}</div>
    </div>
  );
}

export default function DiaCerrado({ hoyState, etiquetaCiclo = null }) {
  const { t } = useT();
  const { camino, habito, conQuien } = hoyState;
  const dia = camino.diaDeHoy;
  const [viendo, setViendo] = useState(false);
  const [sinHabito, setSinHabito] = useState(false); // «Ahora no» (solo mientras dura la pantalla)
  const [estado, setEstado] = useState(null); // null · 'guardando' · 'error'
  if (!dia?.examen_en) return null;

  const conCasilla = camino.habitos.filter(tieneCasilla);
  const hechos = conCasilla.filter((h) => fechasDe(camino.marcas, h.id).has(camino.hoy)).length;
  const escrito = [
    [t('app.examen.contemplacion_label'), dia.reflexion],
    [t('app.examen.gratitud_label'), dia.vivido],
    [t('camino.noche.falto'), dia.falto],
  ].filter(([, texto]) => texto);

  async function anadirHabito() {
    setEstado('guardando');
    try {
      await crearHabito(camino.userId, { texto: habito.texto, virtud: habito.virtud, retoId: habito.retoId, hoy: camino.hoy });
    } catch {
      setEstado('error');
      return;
    }
    setEstado(null);
    camino.recargar();
  }

  return (
    <section style={{ ...tarjeta, background: NAVY, border: 'none', boxShadow: 'none', color: PAPER }} aria-labelledby="vl-dia-cerrado">
      <div style={{ ...rotulo, color: SUAVE }}>{t('camino.cerrado.rotulo')}{etiquetaCiclo ? ` · ${etiquetaCiclo}` : ''}</div>
      <h2 id="vl-dia-cerrado" style={{ ...titulo(30), color: PAPER, margin: '8px 0 6px' }}>{t('camino.cerrado.titulo')}</h2>
      <p style={{ ...parrafo, color: PAPER }}>{t(`camino.noche.hecho_mensaje.${dia.cumplido}`)}</p>

      <div style={{ display: 'flex', flexWrap: 'wrap', gap: '14px 24px', borderTop: RAYA, borderBottom: RAYA, margin: '16px 0', padding: '14px 0' }}>
        <Dato etiqueta={t('camino.cerrado.reto')} valor={t(`camino.noche.cumplidos.${dia.cumplido}`)} />
        {conCasilla.length > 0 && <Dato etiqueta={t('camino.cerrado.habitos')} valor={t('camino.cerrado.habitos_n', { n: hechos, total: conCasilla.length })} />}
      </div>

      <div style={{ ...rotulo, color: GOLD_REF }}>{t('camino.cerrado.manana')}</div>
      <p style={{ ...parrafo, color: PAPER, margin: '4px 0 0' }}>
        {dia.ambito_manana ? t('camino.cerrado.manana_ambito', { ambito: t(`camino.noche.dias_manana.${dia.ambito_manana}`).toLowerCase() }) : t('camino.noche.hecho_manana')}
      </p>

      <div style={{ marginTop: 16 }}>
        <button type="button" aria-expanded={viendo} onClick={() => setViendo((v) => !v)} style={contorno}>{t(viendo ? 'camino.cerrado.ocultar_examen' : 'camino.cerrado.ver_examen')}</button>
      </div>
      {viendo && (
        <dl style={{ margin: '14px 0 0', fontFamily: FONT_BODY, fontSize: 16, lineHeight: 1.5 }}>
          <dt style={{ color: SUAVE }}>{t('camino.noche.cumplido')}</dt>
          <dd style={{ margin: '0 0 10px', color: PAPER }}>{t(`camino.noche.cumplidos.${dia.cumplido}`)}{conQuien?.actual ? ` · ${t('camino.con_quien.con', { nombre: conQuien.actual.nombre })}` : ''}</dd>
          {escrito.map(([pregunta, texto]) => (
            <div key={pregunta}>
              <dt style={{ color: SUAVE }}>{pregunta}</dt>
              <dd style={{ margin: '0 0 10px', color: PAPER, whiteSpace: 'pre-wrap' }}>{texto}</dd>
            </div>
          ))}
          {!escrito.length && <dd style={{ margin: 0, color: SUAVE }}>{t('camino.cerrado.sin_notas')}</dd>}
        </dl>
      )}

      {habito && !sinHabito && (
        <div style={{ borderTop: RAYA, marginTop: 18, paddingTop: 16 }}>
          <h3 style={{ ...titulo(22), color: PAPER, marginBottom: 8 }}>{t('camino.habitos.ofrecer.pregunta')}</h3>
          <p style={{ ...parrafo, color: PAPER, marginBottom: 6 }}>«{habito.texto}»</p>
          <p style={{ ...parrafo, color: SUAVE, marginBottom: 14 }}>{t('camino.habitos.ofrecer.ayuda')}</p>
          <div style={{ display: 'flex', flexWrap: 'wrap', gap: 12 }}>
            <button type="button" disabled={estado === 'guardando'} onClick={anadirHabito} style={claro}>{t('camino.habitos.ofrecer.si')}</button>
            <button type="button" onClick={() => setSinHabito(true)} style={contorno}>{t('camino.habitos.ofrecer.no')}</button>
          </div>
          {estado === 'error' && <p role="alert" style={{ ...parrafo, color: '#fca5a5', marginTop: 14 }}>{t('camino.error_guardar')}</p>}
        </div>
      )}
    </section>
  );
}
