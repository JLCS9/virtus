// La misión en sesiones. Qué toca lo decide el servidor (api/magnaMisionSesiones.mjs) cada vez que se le pregunta:
//   · sin misión: las preguntas de la sesión, una hoja cada una y seguidas; después el resumen que la persona
//     corrige y confirma; en la cuarta sesión, escribir la frase;
//   · con misión: una hoja que cruza su misión con la virtud del ciclo; una vez al mes, la revisión.
// La misión es solo la frase que escribe en su campo (SesionMision.jsx): nunca lo escrito en una hoja.
// `editar`: abre directamente el campo con la misión actual (`misionActual`).
import { useEffect, useRef, useState } from 'react';
import { useT } from '../../i18n';
import { cerrarMision, empezarMision } from '../../account/magna';
import { claveDeError } from '../../lib/mision.js';
import Aviso from './Aviso';
import Reflexion from './Reflexion';
import { FormularMision, Hecho, ResumenSesion } from './SesionMision';

/** `onGuardado()`: tras guardar algo (para refrescar la misión en Hoy). */
export default function FlujoMision({ fecha, onGuardado = null, salirA = '/app', editar = false, misionActual = null }) {
  const { t } = useT();
  const [paso, setPaso] = useState(editar ? { tipo: 'editar' } : null); // lo que devuelve el servidor | { error } | { tipo: 'hecho', … }
  const pedida = useRef(false); // el modo estricto monta dos veces: se pide una sola

  const pedir = () => empezarMision({ fecha }).then(setPaso).catch((e) => setPaso({ error: e?.codigo ?? 'general' }));
  useEffect(() => {
    if (pedida.current || editar) return;
    pedida.current = true;
    pedir();
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [fecha, editar]);
  const seguir = () => { setPaso(null); window.scrollTo?.({ top: 0 }); return pedir(); };

  if (!paso) return <Aviso texto={t('portal.reflexion.preparando_virtud')} salirA={salirA} ocupado />;
  if (paso.error) return <Aviso texto={t(claveDeError(paso.error))} salirA={salirA} />;

  const titular = t('portal.mision.titulo');
  const etapa = paso.etapa ? t(`portal.mision.etapas.${paso.etapa}`) : '';
  const ficha = paso.fase === 'descubrir' ? t('portal.mision.sesiones.ficha', { n: paso.sesion, total: paso.total, etapa }) : [titular, etapa].filter(Boolean).join(' · ');
  const mision = (frase) => { onGuardado?.(); setPaso({ tipo: 'hecho', cabecera: t('portal.mision.sesiones.mision_hecha.titulo'), cuerpo: frase, nota: t('portal.mision.sesiones.mision_hecha.despues') }); window.scrollTo?.({ top: 0 }); };

  if (paso.tipo === 'hecho') return <Hecho ficha={paso.ficha ?? titular} cabecera={paso.cabecera} rotuloCuerpo={paso.rotuloCuerpo} cuerpo={paso.cuerpo} nota={paso.nota} onSeguir={paso.seguir ? seguir : null} salirA={salirA} />;
  if (paso.tipo === 'editar') return <FormularMision modo="editar" ficha={titular} salirA={salirA} actual={misionActual ?? ''} onHecho={mision} />;
  if (paso.tipo === 'formular') {
    return <FormularMision modo={paso.revision ? 'revisar' : 'formular'} ficha={ficha} salirA={salirA} resumenes={paso.resumenes} formulaciones={paso.formulaciones} actual={paso.mision ?? ''} onHecho={mision} />;
  }
  if (paso.tipo === 'resumen') {
    return (
      <ResumenSesion paso={paso} ficha={ficha} salirA={salirA} onHecho={() => {
        onGuardado?.();
        setPaso({ tipo: 'hecho', ficha, seguir: true, cabecera: t('portal.mision.sesiones.hecho.titulo', { n: paso.sesion, total: paso.total }), rotuloCuerpo: paso.encargo ? t('portal.mision.sesiones.hecho.encargo') : null, cuerpo: paso.encargo });
        window.scrollTo?.({ top: 0 });
      }} />
    );
  }

  // Una hoja. En las sesiones (descubrir y revisión), al guardarla llega lo siguiente sin pasar por «¡Bien hecho!».
  const encadena = paso.fase !== 'vivir';
  return (
    <Reflexion
      key={paso.id}
      ficha={paso.k ? `${ficha} · ${t('portal.mision.sesiones.pregunta_n', { k: paso.k, de: paso.de })}` : ficha}
      contexto={paso.mision ? `«${paso.mision}»` : null}
      pregunta={paso.pregunta} subtexto={paso.subtexto} salirA={salirA}
      siguiente={encadena ? t('portal.mision.sesiones.siguiente_pregunta') : null}
      onTerminar={async (c) => {
        const r = await cerrarMision({ id: paso.id, bloques: c.bloques, segundos: c.segundos });
        onGuardado?.();
        if (!encadena || r?.riesgo) return r;
        await seguir();
        return { seguir: true };
      }}
    />
  );
}
