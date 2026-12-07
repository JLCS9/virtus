// Los «me gusta» de Citas por virtud: lo que la persona guarda y luego ve en Camino («Guardado»).
//
// Se guardan en la base de datos, por la API de Magna (api/magnaGustan.mjs), para que sean los mismos en la
// web y en la app móvil. El navegador conserva una copia (localStorage) para pintarlos al instante y para
// seguir funcionando si el servidor aún no los admite (migración 20261213 sin aplicar) o no responde.
// Los que la persona tenía solo en su navegador se suben la primera vez.
import { useCallback, useEffect, useRef, useState } from 'react';
import { alternarGusta, guardadosLimpios } from '../lib/citas.js';
import { cambiarGusta, misGustan, subirGustan } from './magna';
import { useDatos } from './useDatos';

const clave = (userId) => `vl-gustan:${userId ?? 'anon'}`;
function leer(userId) {
  try { return guardadosLimpios(JSON.parse(localStorage.getItem(clave(userId)) ?? '[]')); } catch { return []; }
}
function escribir(userId, lista) {
  try { localStorage.setItem(clave(userId), JSON.stringify(lista)); } catch { /* sin almacenamiento: vale para esta visita */ }
}

const subidos = new Set(); // cuentas cuyos «me gusta» locales ya se han subido en esta visita

/** Lo del servidor más lo que solo estaba en este navegador (que queda al final, como recién guardado). */
export function unirGustan(servidor = [], locales = []) {
  const claves = new Set(servidor.map((x) => x.k));
  return [...servidor, ...locales.filter((x) => !claves.has(x.k))];
}

/** `[lista, alternar(guardado)]`: `guardado` es lo que da `guardadoDe()` (para quitar basta `{ k }`). */
export function useGustan(userId) {
  const [lista, setLista] = useState(() => leer(userId));
  const [de, setDe] = useState(userId);
  if (de !== userId) { setDe(userId); setLista(leer(userId)); } // la sesión llega después del primer pintado

  // Lo que tiene el servidor (una sola petición aunque varias pantallas lo pidan a la vez).
  const remoto = useDatos(userId ? `gustan:${userId}` : null, () => misGustan().catch(() => ({ disponible: false, gustan: [] })));
  const disponible = Boolean(remoto.datos?.disponible);
  useEffect(() => {
    if (!userId || !remoto.datos?.disponible) return;
    const servidor = guardadosLimpios(remoto.datos.gustan);
    const locales = leer(userId);
    const soloAqui = locales.filter((x) => !servidor.some((s) => s.k === x.k));
    // Lo que solo está aquí se sube una vez; después manda el servidor (lo quitado en otro dispositivo no vuelve).
    const subir = !subidos.has(userId) && soloAqui.length > 0;
    subidos.add(userId);
    const unida = subir ? unirGustan(servidor, soloAqui) : servidor;
    if (subir) subirGustan(soloAqui).catch(() => {});
    setLista(unida);
    escribir(userId, unida);
  }, [userId, remoto.datos]);

  const actual = useRef(lista);
  actual.current = lista;
  const alternar = useCallback((item) => {
    const despues = alternarGusta(actual.current, item);
    actual.current = despues;
    setLista(despues);
    escribir(userId, despues);
    if (disponible && item?.k) {
      const gusta = despues.some((x) => x.k === item.k);
      cambiarGusta(gusta ? item : { k: item.k }, gusta).catch(() => {}); // si falla, queda en el navegador
    }
  }, [userId, disponible]);
  return [lista, alternar];
}
