// Tras «¡Bien hecho!»: si en la reflexión se ha nombrado a alguien que aún no está en «Tu entorno», se
// pregunta si quiere añadirlo. Si dice que sí, se crea su ficha y se le ofrece el test corto de temperamento
// (`CrearFicha`, el mismo de «Añadir persona») con su paso de compartir el test con esa persona.
//
// De uno en uno y siempre se puede decir «Ahora no»: lo descartado se recuerda en el dispositivo
// (`descartar`) para no volver a preguntarlo. Quién se ha nombrado lo calcula `lib/mencionados.js` en el
// navegador; aquí no se envía el texto a ningún sitio.
import { useState } from 'react';
import { useT } from '../../i18n';
import { crearPersona } from '../../account/personas';
import { enDemo } from '../../account/magna';
import { GRUPOS } from '../../lib/personas.js';
// Colores de `tokens` (variables del portal), no de `theme`: así siguen al modo claro u oscuro.
import { BLANCO, FONT_BODY, INK, LINE, MUTED, botonContorno, botonSobreClaro, parrafo, rotulo, titulo } from '../tokens';
import { Opcion, Opciones } from '../camino/ui';
import CrearFicha from '../personas/CrearFicha';

const centro = { display: 'grid', justifyItems: 'center', textAlign: 'center', gap: 16, maxWidth: 520, margin: '0 auto' };
const botones = { display: 'flex', flexWrap: 'wrap', justifyContent: 'center', gap: 12, marginTop: 10 };
const discreto = { background: 'none', border: 'none', cursor: 'pointer', fontFamily: FONT_BODY, fontSize: 16, color: MUTED, minHeight: 44, padding: '0 12px', textDecoration: 'underline', textUnderlineOffset: 4 };

/** `candidatos`: de `mencionados()`. `onDescartar(clave)`: dijo que no. `onAnadida()`: hay ficha nueva. `onFin()`: se acabó. */
/** `nueva`: nadie nombrado; se empieza preguntando quién es (la visita de Camino: «Añadir a la primera persona»). */
const NUEVA = [{ clave: 'nueva', nombre: '', grupo: null, relacion: null }];
export default function EntornoMencionado({ candidatos: nombrados, nueva = false, user, menor, onDescartar, onAnadida, onFin }) {
  const candidatos = nueva ? NUEVA : nombrados;
  const { t } = useT(); const k = (x, v) => t('portal.reflexion.entorno.' + x, v);
  const [i, setI] = useState(0);
  const [paso, setPaso] = useState(nueva ? 'datos' : 'pregunta'); // 'pregunta' → 'datos' → 'temperamento' → 'test'
  const cand = candidatos[i];
  const [datos, setDatos] = useState({ nombre: cand.nombre, grupo: cand.grupo });
  const [ficha, setFicha] = useState(null);
  const [estado, setEstado] = useState(null); // null · 'guardando' · 'error'
  const demo = enDemo(); // en la copia de desarrollo no se escribe nada

  const siguiente = () => {
    const n = candidatos[i + 1];
    if (!n) { onFin(); return; }
    setI(i + 1); setPaso('pregunta'); setDatos({ nombre: n.nombre, grupo: n.grupo }); setFicha(null); setEstado(null);
  };

  async function anadir(d) {
    if (estado === 'guardando') return;
    const nueva = { nombre: d.nombre.trim().slice(0, 40), grupo: d.grupo, relacion: cand.relacion, avatar: null, estrella: false, me_cuesta: false };
    setEstado('guardando');
    try {
      setFicha(demo ? { id: 'demo', ...nueva } : await crearPersona(user.id, nueva, null));
      if (!demo) onAnadida?.();
      setEstado(null);
      setPaso('temperamento');
    } catch {
      setEstado('error');
      setPaso('datos');
    }
  }

  const cuenta = candidatos.length > 1 && <p style={{ ...rotulo, margin: 0 }}>{k('cuenta', { i: i + 1, n: candidatos.length })}</p>;
  const error = estado === 'error' && <p role="alert" style={{ ...parrafo, color: '#9C3A3A' }}>{k('error')}</p>;

  if (paso === 'pregunta') {
    const completo = cand.nombre && cand.grupo;
    return (
      <div className="vl-entra" key={`p${i}`} style={centro}>
        <p style={{ ...rotulo, margin: 0 }}>{k('rotulo')}</p>
        <h1 style={titulo(34)}>{cand.nombre ? k('titulo', { nombre: cand.nombre }) : k('titulo_cita', { cita: cand.cita })}</h1>
        <p style={{ ...parrafo, fontSize: 18 }}>{k('nota')}</p>
        {error}
        <div style={botones}>
          <button type="button" disabled={estado === 'guardando'} style={botonSobreClaro} onClick={() => (completo ? anadir(datos) : setPaso('datos'))}>{estado === 'guardando' ? k('guardando') : k('si')}</button>
          <button type="button" style={botonContorno} onClick={() => { onDescartar?.(cand.clave); siguiente(); }}>{k('no')}</button>
        </div>
        {cuenta}
      </div>
    );
  }

  if (paso === 'datos') {
    const valido = datos.nombre.trim().length > 0 && datos.grupo;
    return (
      <div className="vl-entra" key={`d${i}`} style={{ ...centro, justifyItems: 'stretch' }}>
        <h1 style={titulo(30)}>{nueva ? k('nueva_titulo') : cand.nombre ? k('datos_titulo', { nombre: cand.nombre }) : k('datos_titulo_cita', { cita: cand.cita })}</h1>
        {nueva && <p style={{ ...parrafo, fontSize: 18, margin: 0 }}>{k('nueva_nota')}</p>}
        <div style={{ textAlign: 'left' }}>
          <label htmlFor="vl-mencion-nombre" style={{ display: 'block', fontFamily: FONT_BODY, fontSize: 16, fontWeight: 600, color: INK, margin: '8px 0' }}>{t('portal.entorno.editar.nombre')}</label>
          <input id="vl-mencion-nombre" value={datos.nombre} maxLength={40} autoComplete="off" autoFocus={!cand.nombre} onChange={(e) => setDatos({ ...datos, nombre: e.target.value })}
                 style={{ width: '100%', boxSizing: 'border-box', fontFamily: FONT_BODY, fontSize: 18, padding: '14px 16px', border: `1px solid ${LINE}`, color: INK, background: BLANCO }} />
          <p style={{ ...parrafo, margin: '6px 0 0' }}>{t('portal.entorno.crear.sin_apellidos')}</p>
          <span style={{ display: 'block', fontFamily: FONT_BODY, fontSize: 16, fontWeight: 600, color: INK, margin: '20px 0 8px' }}>{t('portal.entorno.editar.grupo')}</span>
          <Opciones columnas={2}>
            {GRUPOS.map(([g]) => <Opcion key={g} compacta activa={datos.grupo === g} onClick={() => setDatos({ ...datos, grupo: g })}>{t('portal.entorno.grupo.' + g)}</Opcion>)}
          </Opciones>
        </div>
        {error}
        <div style={botones}>
          <button type="button" disabled={!valido || estado === 'guardando'} style={{ ...botonSobreClaro, opacity: valido ? 1 : 0.45 }} onClick={() => anadir(datos)}>{estado === 'guardando' ? k('guardando') : k('anadir')}</button>
          <button type="button" style={botonContorno} onClick={siguiente}>{k('no')}</button>
        </div>
      </div>
    );
  }

  if (paso === 'temperamento') {
    return (
      <div className="vl-entra" key={`t${i}`} style={centro}>
        <p style={{ ...rotulo, margin: 0 }}>{k('anadida', { nombre: ficha.nombre })}</p>
        <h1 style={titulo(34)}>{k('temp_titulo', { nombre: ficha.nombre })}</h1>
        <p style={{ ...parrafo, fontSize: 18 }}>{k('temp_nota', { nombre: ficha.nombre })}</p>
        <div style={botones}>
          <button type="button" style={botonSobreClaro} onClick={() => setPaso('test')}>{k('temp_si')}</button>
          <button type="button" style={botonContorno} onClick={siguiente}>{k('no')}</button>
        </div>
      </div>
    );
  }

  // El test corto de siempre. Con `compartir`, guarda al llegar al resultado y ofrece enviarle el test.
  return (
    <div key={`x${i}`} style={{ maxWidth: 560, margin: '0 auto', width: '100%' }}>
      <CrearFicha user={user} persona={ficha} menor={menor} corto integrado compartir={!demo} local={demo} onHecho={() => { if (!demo) onAnadida?.(); siguiente(); }} />
      <div style={{ textAlign: 'center', marginTop: 18 }}><button type="button" style={discreto} onClick={siguiente}>{k('dejar')}</button></div>
    </div>
  );
}
