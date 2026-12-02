// «¿Con quién?»: elegir a la persona con la que se vive el reto. Se ofrecen las fichas de «Tu entorno» del
// grupo del reto (trabajo, familia o amigos) y un campo para escribir un nombre nuevo. Un nombre nuevo se da
// de alta en «Tu entorno», en ese grupo y sin temperamento (el test y la verificación se hacen después desde
// su ficha). Si el nombre ya existe en el grupo, se usa esa ficha. Lo usan la mañana (tras aceptar el reto)
// y el examen de la noche (si por la mañana no se eligió a nadie).
import { useState } from 'react';
import { crearPersona } from '../../account/personas';
import { useT } from '../../i18n';
import { buscarPersona, nombreLimpio } from '../../lib/diaCamino.js';
import { FONT_BODY, INK, LINE, MUTED, NAVY, PAPER, parrafo } from '../tokens';

const MAX_VISIBLES = 8;

/**
 * `conQuien` viene de useHoy: { grupo, lista, userId, guardar(personaId), recargar() }.
 * `alElegir` se llama cuando ya está guardada; `textoNadie` + `onNadie` añaden el botón para saltarlo.
 */
export default function ConQuien({ conQuien, alElegir, textoNadie = null, onNadie, dark = false }) {
  const { t } = useT();
  const [nombre, setNombre] = useState('');
  const [estado, setEstado] = useState(null); // null · 'guardando' · 'error'
  const guardando = estado === 'guardando';
  const delGrupo = conQuien.lista.filter((p) => p.grupo === conQuien.grupo).slice(0, MAX_VISIBLES);

  async function elegir(dame) {
    setEstado('guardando');
    try {
      const persona = await dame();
      await conQuien.guardar(persona.id);
      setEstado(null);
      alElegir?.(persona);
    } catch {
      setEstado('error');
    }
  }
  const elegirNueva = () => {
    const limpio = nombreLimpio(nombre);
    if (!limpio) return;
    elegir(async () => {
      const existente = buscarPersona(conQuien.lista, conQuien.grupo, limpio);
      if (existente) return existente;
      const creada = await crearPersona(conQuien.userId, { nombre: limpio, grupo: conQuien.grupo });
      conQuien.recargar();
      return creada;
    });
  };

  const texto = dark ? PAPER : INK;
  const borde = dark ? 'rgba(255,255,255,0.25)' : LINE;
  const chip = {
    fontFamily: FONT_BODY, fontSize: 18, minHeight: 46, padding: '8px 18px', borderRadius: 999, cursor: 'pointer', touchAction: 'manipulation',
    color: texto, background: dark ? 'rgba(255,255,255,0.08)' : '#fff', border: `1px solid ${borde}`,
  };

  return (
    <div>
      {delGrupo.length > 0 && (
        <div role="group" aria-label={t('camino.con_quien.personas')} style={{ display: 'flex', flexWrap: 'wrap', gap: 8, marginBottom: 12 }}>
          {delGrupo.map((p) => (
            <button key={p.id} type="button" disabled={guardando} onClick={() => elegir(async () => p)} style={chip}>{p.nombre}</button>
          ))}
        </div>
      )}
      <form onSubmit={(e) => { e.preventDefault(); elegirNueva(); }} style={{ display: 'flex', flexWrap: 'wrap', gap: 8 }}>
        <input
          type="text" value={nombre} onChange={(e) => setNombre(e.target.value)} maxLength={40} disabled={guardando}
          aria-label={t('camino.con_quien.nombre')} placeholder={t('camino.con_quien.nombre')}
          style={{ flex: '1 1 180px', minWidth: 0, fontFamily: FONT_BODY, fontSize: 18, minHeight: 46, padding: '8px 14px', borderRadius: 12, boxSizing: 'border-box', color: INK, background: '#fff', border: `1px solid ${LINE}` }}
        />
        <button type="submit" disabled={guardando || !nombreLimpio(nombre)} style={{ ...chip, fontWeight: 600, color: dark ? NAVY : PAPER, background: dark ? PAPER : NAVY, border: 'none', opacity: nombreLimpio(nombre) ? 1 : 0.5 }}>
          {guardando ? t('camino.noche.guardando') : t('camino.con_quien.anadir')}
        </button>
      </form>
      <p style={{ ...parrafo, fontSize: 16, margin: '8px 0 0', color: dark ? 'rgba(255,255,255,0.6)' : MUTED }}>{t(`camino.con_quien.ayuda.${conQuien.grupo}`)}</p>
      {textoNadie && (
        <button type="button" disabled={guardando} onClick={onNadie} style={{ ...chip, marginTop: 14, background: 'none' }}>{textoNadie}</button>
      )}
      {estado === 'error' && <p role="alert" style={{ ...parrafo, fontSize: 16, color: dark ? '#fca5a5' : '#9b1c1c', marginTop: 12 }}>{t('camino.error_guardar')}</p>}
    </div>
  );
}
