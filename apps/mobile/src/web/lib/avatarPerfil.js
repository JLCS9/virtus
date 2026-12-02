// Foto de perfil del usuario (Álvaro, 27-nov-2026): en vez de una foto, un emoji y un color de fondo que elige él
// en Mi cuenta → Configuración → Datos personales. Se guarda en profiles.avatar_emoji / profiles.avatar_color
// (supabase-migraciones/20261127_avatar_perfil.sql). Sin elegir, la inicial del nombre sobre azul marino.
// Módulo puro: sin React, con pruebas (avatarPerfil.test.js).

export const EMOJIS_AVATAR = [
  '🙂', '😊', '😎', '🤓', '🧐', '😇',
  '🦁', '🦅', '🐺', '🐻', '🦉', '🐬',
  '🌳', '🌻', '🌊', '⛰️', '🔥', '⭐',
  '📚', '⚓', '🧭', '🎯', '🎵', '☕',
];

// Fondos: los colores del portal (azul marino, dorado) y tonos sobrios que contrastan con el emoji.
export const COLORES_AVATAR = [
  { id: 'navy', fondo: '#1B2A4A' },
  { id: 'oro', fondo: '#A58B26' },
  { id: 'arena', fondo: '#E9DFC7' },
  { id: 'salvia', fondo: '#B7C9B0' },
  { id: 'cielo', fondo: '#BCD3E6' },
  { id: 'rosa', fondo: '#EBC6C0' },
  { id: 'lavanda', fondo: '#CFC6E3' },
  { id: 'blanco', fondo: '#FFFFFF' },
];

const OSCUROS = new Set(['navy', 'oro']);
const PORDEFECTO = 'navy';

/** { emoji|null, color, fondo, texto } listo para pintar. Valores desconocidos → por defecto. */
export function avatarDe(perfil) {
  const emoji = EMOJIS_AVATAR.includes(perfil?.avatar_emoji) ? perfil.avatar_emoji : null;
  const c = COLORES_AVATAR.find((x) => x.id === perfil?.avatar_color) ?? COLORES_AVATAR.find((x) => x.id === PORDEFECTO);
  return { emoji, color: c.id, fondo: c.fondo, texto: OSCUROS.has(c.id) ? '#fff' : '#1B2A4A' };
}

/** Lo que se guarda en profiles: solo valores de la lista (o null). */
export function normalizarAvatar({ emoji, color } = {}) {
  return {
    avatar_emoji: EMOJIS_AVATAR.includes(emoji) ? emoji : null,
    avatar_color: COLORES_AVATAR.some((x) => x.id === color) ? color : null,
  };
}
