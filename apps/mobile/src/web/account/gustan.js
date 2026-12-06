// Los «me gusta» de Citas por virtud: lo que la persona guarda y luego ve en Camino («Guardado»).
// De momento se guardan en este dispositivo (localStorage), por persona, con su texto: no hay tabla en la
// base de datos. Para verlos en otro dispositivo hará falta una (ver docs/portal/GUIA-PORTAL.md antes de crearla).
import { useCallback, useState } from 'react';
import { alternarGusta, guardadosLimpios } from '../lib/citas.js';

const clave = (userId) => `vl-gustan:${userId ?? 'anon'}`;
function leer(userId) {
  try { return guardadosLimpios(JSON.parse(localStorage.getItem(clave(userId)) ?? '[]')); } catch { return []; }
}

/** `[lista, alternar(guardado)]`: `guardado` es lo que da `guardadoDe()` (para quitar basta `{ k }`). */
export function useGustan(userId) {
  const [lista, setLista] = useState(() => leer(userId));
  const [de, setDe] = useState(userId);
  if (de !== userId) { setDe(userId); setLista(leer(userId)); } // la sesión llega después del primer pintado
  const alternar = useCallback((item) => {
    setLista((antes) => {
      const despues = alternarGusta(antes, item);
      try { localStorage.setItem(clave(userId), JSON.stringify(despues)); } catch { /* sin almacenamiento: vale para esta visita */ }
      return despues;
    });
  }, [userId]);
  return [lista, alternar];
}
