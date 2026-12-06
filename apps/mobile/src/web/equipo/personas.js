// Personas de Virtuous Leadership. Fuente: alexhavard.com/es/equipo-internacional (página validada).
// Nombres y cargos, tal cual. El texto del cargo sale de i18n (`equipo.roles.<rol>`).
//
// Fotos: src/assets/equipo/<id>.(webp|jpg|png). Si falta la de alguien se pintan sus iniciales,
// así que añadir o quitar a una persona es tocar esta lista y dejar su foto en esa carpeta.

const fotos = ((c) => Object.fromEntries(c.keys().map((k) => ['../assets/equipo/' + k.replace(/^\.\//, ''), c(k)])))(require.context('../assets/equipo', false, /^\.\/.*\.(webp|jpg|jpeg|png)$/));

const porNombre = Object.fromEntries(
  Object.entries(fotos).map(([ruta, url]) => [ruta.split('/').pop().replace(/\.[a-z]+$/, ''), url]),
);

export const fotoDe = (id) => porNombre[id] || null;
export const selloDe = (rol) => porNombre[`sello-${rol}`] || null;

export const iniciales = (nombre) => nombre.split(' ').filter(Boolean)
  .map((p) => p[0]).slice(0, 2).join('').toUpperCase();

export const SOCIOS = [
  { id: 'jose-luis-castedo', nombre: 'Jose Luis Castedo', rol: 'socio' },
  { id: 'alexandre-havard', nombre: 'Alexandre Havard', rol: 'fundador' },
  { id: 'lee-thomas', nombre: 'Lee Thomas', rol: 'socio' },
];

// `lugar`, `desde` y `contacto` son los de la ficha de cada uno en alexhavard.com/<idioma>/colaborador/<slug>.
// `lugar` es una clave de `equipo.lugares` y `desde` es [año, mes]: el texto lo pone cada idioma.
export const COLABORADORES = [
  { id: 'ana-garcia-sanz', nombre: 'Ana María García Sanz', rol: 'formador', lugar: 'rusia', desde: [2025, 1] },
  { id: 'anthony-tayah', nombre: 'Anthony Tayah', rol: 'formador', lugar: 'libano', desde: [2025, 1] },
  { id: 'francisco-cardona', nombre: 'Francisco Cardona', rol: 'formador', lugar: 'bogota', desde: [2025, 4] },
  { id: 'juan-herminio-duarte', nombre: 'Juan Herminio Duarte', rol: 'formador', lugar: 'espana', desde: [2025, 1] },
  { id: 'marianna-biskina', nombre: 'Marianna Biskina', rol: 'formador', lugar: 'rusia_espana', desde: [2025, 1] },
  { id: 'ryan-hartberg', nombre: 'Ryan Hartberg', rol: 'formador', lugar: 'eeuu', desde: [2026, 9] },
  { id: 'sonsoles-romero', nombre: 'Sonsoles Romero', rol: 'formador', lugar: 'espana', desde: [2025, 1] },
  { id: 'gabrielle-muller', nombre: 'Gabrielle Muller', rol: 'embajador', lugar: 'suiza', desde: [2026, 9], contacto: 'gabrielle.muller@virtuousleadership.com' },
  { id: 'sidney-blunsdon', nombre: 'Sidney Blunsdon', rol: 'embajador', lugar: 'australia', desde: [2026, 5], contacto: 'sidney@virtuousleadership.com' },
  { id: 'wilfried-kouakou', nombre: 'Wilfried Kouakou', rol: 'embajador', lugar: 'costa_marfil', desde: [2025, 7], contacto: 'wilfried.kouakou@virtuousleadership.com' },
];
