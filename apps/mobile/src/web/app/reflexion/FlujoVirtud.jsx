// La reflexión sobre una virtud: pide una pregunta, deja pedir «otra» mientras la hoja está vacía, y guarda
// lo escrito. Se puede hacer las veces que se quiera. Los datos llegan por props (ReflexionVirtud.jsx).
import { useCallback, useEffect, useRef, useState } from 'react';
import { useT } from '../../i18n';
import { cerrarVirtud, empezarVirtud } from '../../account/magna';
import Aviso from './Aviso';
import Reflexion from './Reflexion';

/**
 * `virtud`: id de la biblioteca ('dominio'). `nombre`: como se enseña. `material`: [{ id, aspecto, texto }].
 * `semilla`: la tarjeta de Citas por virtud desde la que se escribe ({ tipo: 'cita' | 'reto', id, texto, autor? }
 * o { tipo: 'idea', pregunta, subtexto }). Con ella la hoja se abre al instante, sin esperar al servidor (la
 * pregunta ya se sabe): la fila se crea por detrás y solo hace falta al guardar.
 */
export default function FlujoVirtud({ fecha, virtud, nombre, material = [], semilla = null, salirA = '/app' }) {
  const { t } = useT();
  const [hoja, setHoja] = useState(null); // { id, aspecto, pregunta, subtexto } | { error }
  const descartadas = useRef([]);
  const pidiendo = useRef(false);
  const abierta = useRef(null); // con semilla: la promesa de la fila que se está creando
  const claveSemilla = semilla ? `${semilla.tipo}:${semilla.id ?? semilla.pregunta}` : '';

  const abrirConSemilla = useCallback(() => {
    const paraServidor = semilla.tipo === 'idea' ? { tipo: 'idea', pregunta: semilla.pregunta, subtexto: semilla.subtexto } : { tipo: semilla.tipo, id: semilla.id, ...(semilla.tipo === 'cita' && semilla.pregunta ? { pregunta: semilla.pregunta } : {}) };
    const p = empezarVirtud({ fecha, virtud, material, semilla: paraServidor });
    p.catch(() => {}); // si falla, se reintenta al guardar
    abierta.current = p;
    return p;
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [fecha, virtud, claveSemilla]);

  const pedir = useCallback(async () => {
    if (pidiendo.current) return;
    pidiendo.current = true;
    setHoja(null);
    try { setHoja(await empezarVirtud({ fecha, virtud, material, descartadas: descartadas.current })); } catch { setHoja({ error: true }); } finally { pidiendo.current = false; }
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [fecha, virtud]);
  useEffect(() => {
    if (claveSemilla) { abrirConSemilla(); return; }
    descartadas.current = [];
    pedir();
  }, [pedir, abrirConSemilla, claveSemilla]);

  if (semilla) {
    const deTarjeta = semilla.tipo !== 'idea';
    return (
      <Reflexion
        key={claveSemilla}
        paraNota={{ virtud }}
        medir={{ flujo: 'virtud', virtud, semilla: ['cita', 'reto'].includes(semilla.tipo) ? semilla.tipo : null, ref: ['cita', 'reto'].includes(semilla.tipo) ? semilla.id ?? null : null }}
        ficha={nombre}
        contexto={deTarjeta ? `${semilla.tipo === 'cita' ? `«${semilla.texto}»` : semilla.texto}${semilla.autor ? `\n${semilla.autor}` : ''}` : null}
        pregunta={deTarjeta ? (semilla.tipo === 'cita' && semilla.pregunta) || t('portal.citas.semilla.pregunta') : semilla.pregunta}
        subtexto={deTarjeta ? null : semilla.subtexto}
        salirA={salirA}
        onTerminar={async (c) => {
          let fila;
          try { fila = await abierta.current; } catch { fila = await abrirConSemilla(); }
          return cerrarVirtud({ id: fila.id, bloques: c.bloques, segundos: c.segundos });
        }}
      />
    );
  }

  if (!hoja) return <Aviso texto={t('portal.reflexion.preparando_virtud')} salirA={salirA} ocupado />;
  if (hoja.error) return <Aviso texto={t('portal.reflexion.no_disponible')} salirA={salirA} />;

  return (
    <Reflexion
      key={hoja.id}
      paraNota={{ virtud }}
      medir={{ flujo: 'virtud', virtud, semilla: null }}
      ficha={hoja.aspecto ? `${nombre} · ${t(`portal.reflexion.aspectos.${hoja.aspecto}`)}` : nombre}
      pregunta={hoja.pregunta} subtexto={hoja.subtexto} salirA={salirA}
      accion={{ texto: t('portal.reflexion.otra'), onClick: () => { descartadas.current = [...descartadas.current, hoja.pregunta]; pedir(); } }}
      onTerminar={(c) => cerrarVirtud({ id: hoja.id, bloques: c.bloques, segundos: c.segundos })}
    />
  );
}
