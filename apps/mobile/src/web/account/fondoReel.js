// El fondo de Citas por virtud, que se cambia deslizando hacia los lados: negro, blanco y fotos.
// Se recuerda en este dispositivo. Sin elección, sigue al aspecto del portal (oscuro → negro, claro → blanco).
import { useCallback, useState } from 'react';
import estrellas from '../assets/fondos/estrellas.jpg';
import agua from '../assets/fondos/agua.jpg';
import estrellasAncha from '../assets/fondos/estrellas-ancha.jpg';
import desfiladero from '../assets/fondos/desfiladero.jpg';
import montana from '../assets/fondos/montana.jpg';

/** `fotoAncha`: la misma foto tumbada, para pantallas apaisadas (si no, se recortaría una franja y se vería muy ampliada).
 * Solo donde girar la foto no se nota: el agua, girada, parece otra cosa, así que en apaisado se recorta.
 * `tema`: con qué colores de la hoja se escribe encima. `velo`: cuánto se oscurece la foto para que se lea. */
const VELO = 0.5; // la misma capa oscura sobre todas las fotos
export const FONDOS = [
  { id: 'negro', tema: 'oscuro' },
  { id: 'blanco', tema: 'claro' },
  { id: 'estrellas', tema: 'oscuro', foto: estrellas, fotoAncha: estrellasAncha, velo: VELO },
  { id: 'agua', tema: 'oscuro', foto: agua, velo: VELO },
  { id: 'desfiladero', tema: 'oscuro', foto: desfiladero, velo: VELO },
  { id: 'montana', tema: 'oscuro', foto: montana, velo: VELO, posicion: '46% center' },
];
const CLAVE = 'vl-reel-fondo';

/** `[indice, elegir(indice)]`; el índice da la vuelta por los dos lados. */
export function useFondoReel(tema) {
  const [id, setId] = useState(() => { try { return localStorage.getItem(CLAVE); } catch { return null; } });
  const porDefecto = tema === 'oscuro' ? 0 : 1;
  const encontrado = FONDOS.findIndex((f) => f.id === id);
  const indice = encontrado >= 0 ? encontrado : porDefecto;
  const elegir = useCallback((n) => {
    const nuevo = FONDOS[((n % FONDOS.length) + FONDOS.length) % FONDOS.length];
    try { localStorage.setItem(CLAVE, nuevo.id); } catch { /* vale para esta visita */ }
    setId(nuevo.id);
  }, []);
  return [indice, elegir];
}
