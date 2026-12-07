// La misión en sesiones. Qué toca lo decide el servidor (api/magnaMisionSesiones.mjs) cada vez que se le pregunta:
//   · sin misión, «Mi cuaderno de misión»: tres capítulos con sus sesiones. Una sesión es una hoja (lectura,
//     pregunta y ayudas); al guardarla se enseña su encargo y se puede seguir o dejarlo para otro día. Hechas
//     las de un capítulo, la persona lo cierra respondiendo a su pregunta; con los tres, escribe la frase;
//   · con misión: una hoja que cruza su misión con la virtud del ciclo; una vez al mes, la revisión.
// La misión es solo la frase que escribe en su campo (SesionMision.jsx): nunca lo escrito en una hoja.
// `editar`: abre directamente el campo con la misión actual (`misionActual`).
import { useEffect, useRef, useState } from 'react';
import { useT } from '../../i18n';
import { cerrarMision, empezarMision } from '../../account/magna';
import { claveDeError, saltarSesion, sesionesSaltadas } from '../../lib/mision.js';
import Aviso from './Aviso';
import Reflexion from './Reflexion';
import { Apertura, FormularMision, Hecho, PrimeraMision, ResumenSesion } from './SesionMision';

/** `onGuardado()`: tras guardar algo (para refrescar la misión en Hoy). */
export default function FlujoMision({ fecha, onGuardado = null, salirA = '/app', editar = false, misionActual = null }) {
  const { t } = useT();
  const [paso, setPaso] = useState(editar ? { tipo: 'editar' } : null); // lo que devuelve el servidor | { error } | { tipo: 'hecho', … }
  const [abierto, setAbierto] = useState(null); // el id de la hoja cuya apertura de capítulo ya se ha leído
  const [sinSaber, setSinSaber] = useState(false); // ha dicho «Todavía no la sé»: se pasa al cuaderno
  const pedida = useRef(false); // el modo estricto monta dos veces: se pide una sola

  const pedir = () => empezarMision({ fecha, saltar: sesionesSaltadas() }).then(setPaso).catch((e) => setPaso({ error: e?.codigo ?? 'general' }));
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
  const descubre = paso.fase === 'descubrir';
  const capitulo = descubre ? t(`portal.mision.capitulos.${paso.etapa}`) : '';
  const etapa = !descubre && paso.etapa ? t(`portal.mision.etapas.${paso.etapa}`) : '';
  const ficha = descubre ? [capitulo, paso.titulo].filter(Boolean).join(' · ') : [titular, etapa].filter(Boolean).join(' · ');
  const hecho = (datos) => { setPaso({ tipo: 'hecho', ...datos }); window.scrollTo?.({ top: 0 }); };
  const mision = (frase) => { onGuardado?.(); hecho({ cabecera: t('portal.mision.sesiones.mision_hecha.titulo'), cuerpo: frase, nota: t('portal.mision.sesiones.mision_hecha.despues') }); };

  if (paso.tipo === 'hecho') return <Hecho ficha={paso.ficha ?? titular} cabecera={paso.cabecera} rotuloCuerpo={paso.rotuloCuerpo} cuerpo={paso.cuerpo} nota={paso.nota} onSeguir={paso.seguir ? seguir : null} salirA={salirA} />;
  if (paso.tipo === 'editar') return <FormularMision modo="editar" ficha={titular} salirA={salirA} actual={misionActual ?? ''} onHecho={mision} />;
  if (paso.tipo === 'formular') {
    return <FormularMision modo={paso.revision ? 'revisar' : 'formular'} ficha={descubre ? capitulo : ficha} salirA={salirA} resumenes={paso.resumenes} formulaciones={paso.formulaciones} lectura={paso.lectura} pruebas={paso.pruebas} actual={paso.mision ?? ''} onHecho={mision} />;
  }
  if (paso.tipo === 'resumen') {
    return (
      <ResumenSesion paso={paso} ficha={ficha} salirA={salirA} onHecho={() => {
        onGuardado?.();
        hecho({ ficha: capitulo, seguir: true, cabecera: t('portal.mision.sesiones.capitulo_hecho', { capitulo }), nota: t('portal.mision.sesiones.sesion_hecha.nota') });
      }} />
    );
  }

  // La primera vez, antes del cuaderno: escribir la misión en una frase, o «Todavía no la sé».
  if (descubre && paso.inicio && !sinSaber) return <PrimeraMision salirA={salirA} onHecho={mision} onNoSe={() => { setSinSaber(true); window.scrollTo?.({ top: 0 }); }} />;

  // Al empezar un capítulo, antes de la hoja, su lectura.
  if (descubre && paso.apertura && abierto !== paso.id) {
    return <Apertura ficha={paso.inicio ? t('portal.mision.sesiones.inicio') : t('portal.mision.sesiones.capitulo', { n: paso.sesion, total: paso.total })} capitulo={capitulo} lectura={paso.apertura} salirA={salirA} onEmpezar={() => { setAbierto(paso.id); window.scrollTo?.({ top: 0 }); }} />;
  }

  // Una hoja: la pregunta y una ayuda, nada más (solo la del temperamento lleva lectura, porque se pregunta por ella).
  // En la revisión, al guardarla llega la siguiente pregunta; en el cuaderno, el cierre de la sesión.
  const encadena = paso.fase === 'revision';
  return (
    <Reflexion
      key={paso.id}
      medir={{ flujo: 'mision', capitulo: ['historia', 'talentos', 'desafio'].includes(paso.etapa) ? paso.etapa : null, sesion: paso.tema ?? null, ref: paso.ref ?? null }}
      ficha={paso.k && !descubre ? `${ficha} · ${t('portal.mision.sesiones.pregunta_n', { k: paso.k, de: paso.de })}` : ficha}
      contexto={descubre ? (paso.tema === 'temperamento' ? paso.lectura : null) : paso.mision ? `«${paso.mision}»` : null}
      pregunta={paso.pregunta} subtexto={paso.subtexto} salirA={salirA}
      siguiente={encadena ? t('portal.mision.sesiones.siguiente_pregunta') : null}
      accion={descubre && paso.opcional ? { texto: t('portal.mision.sesiones.saltar'), onClick: () => { saltarSesion(paso.tema); seguir(); } } : null}
      onTerminar={async (c) => {
        const r = await cerrarMision({ id: paso.id, bloques: c.bloques, segundos: c.segundos });
        onGuardado?.();
        if (r?.riesgo || paso.fase === 'vivir') return r;
        if (descubre) {
          hecho({ ficha, seguir: true, cabecera: t('portal.mision.sesiones.sesion_hecha.titulo'), rotuloCuerpo: paso.encargo ? t('portal.mision.sesiones.hecho.encargo') : null, cuerpo: paso.encargo, nota: t('portal.mision.sesiones.sesion_hecha.nota') });
          return { seguir: true };
        }
        await seguir();
        return { seguir: true };
      }}
    />
  );
}
