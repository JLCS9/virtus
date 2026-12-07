// Reflexión libre: /app/reflexion/libre. Una hoja en blanco para escribir de lo que la persona quiera, las
// veces que quiera (se llega desde Hoy cuando la reflexión del día ya está hecha). Sin pregunta del modelo:
// el servidor solo abre la fila y guarda lo escrito (api/magnaLibre.mjs).
import { useEffect, useRef, useState } from 'react';
import { useT } from '../../i18n';
import { cerrarLibre, empezarLibre } from '../../account/magna';
import { fechaDelCamino } from '../../lib/hoyGuiado.js';
import { claveDeError } from '../../lib/mision.js';
import Aviso from './Aviso';
import Reflexion from './Reflexion';

export default function ReflexionLibre({ salirA = '/app' }) {
  const { t } = useT();
  const [hoja, setHoja] = useState(null); // { id } | { error: código }
  const pedida = useRef(false); // el modo estricto monta dos veces: se pide una sola

  useEffect(() => {
    if (pedida.current) return;
    pedida.current = true;
    empezarLibre({ fecha: fechaDelCamino(new Date()) }).then(setHoja).catch((e) => setHoja({ error: e?.codigo ?? 'general' }));
  }, []);

  if (!hoja) return <Aviso texto={t('portal.reflexion.preparando_virtud')} salirA={salirA} ocupado />;
  if (hoja.error) return <Aviso texto={t(claveDeError(hoja.error))} salirA={salirA} />;
  return (
    <Reflexion
      medir={{ flujo: 'libre' }}
      ficha={t('portal.reflexion.libre.titulo')} pregunta={t('portal.reflexion.libre.pregunta')} subtexto={null} salirA={salirA}
      onTerminar={(c) => cerrarLibre({ id: hoja.id, bloques: c.bloques, segundos: c.segundos })}
    />
  );
}
