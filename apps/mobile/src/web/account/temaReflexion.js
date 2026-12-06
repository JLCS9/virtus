// Aspecto del portal: 'claro' u 'oscuro'. Se elige en Mi cuenta → Configuración y vale para todo el portal
// (AppShell lo aplica; ver «Modo oscuro» en su hoja de estilos) y para la hoja de reflexión. De momento se recuerda en este dispositivo (localStorage), no en la cuenta:
// guardarlo en la cuenta pide una columna nueva en la base de datos.
import { useCallback, useSyncExternalStore } from 'react';

const CLAVE = 'vl-reflexion-tema';
export const TEMAS = ['claro', 'oscuro'];
const oyentes = new Set();

function leer() {
  try { return localStorage.getItem(CLAVE) === 'oscuro' ? 'oscuro' : 'claro'; } catch { return 'claro'; }
}
function suscribir(fn) {
  oyentes.add(fn);
  window.addEventListener('storage', fn);
  return () => { oyentes.delete(fn); window.removeEventListener('storage', fn); };
}

/** [tema, elegir] */
export function useTemaReflexion() {
  const tema = useSyncExternalStore(suscribir, leer, () => 'claro');
  const elegir = useCallback((nuevo) => {
    try { localStorage.setItem(CLAVE, nuevo === 'oscuro' ? 'oscuro' : 'claro'); } catch { /* sin almacenamiento: se queda en claro */ }
    oyentes.forEach((fn) => fn());
  }, []);
  return [tema, elegir];
}
