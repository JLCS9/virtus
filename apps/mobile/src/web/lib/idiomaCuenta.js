// Idioma de la cuenta (puro; lo usan account/idiomaCuenta.js y PortalGuard, y lo prueba idiomaCuenta.test.js).
export const IDIOMAS_PORTAL = ['es', 'en', 'fr', 'ru'];

/** 'es' | 'en' | 'fr' | 'ru' o null si no es un idioma del portal ('EN', ' en ' cuentan). */
export function idiomaValido(valor) {
  const v = typeof valor === 'string' ? valor.trim().toLowerCase().slice(0, 2) : '';
  return IDIOMAS_PORTAL.includes(v) ? v : null;
}

/**
 * ¿A qué idioma hay que llevarle? null si ya está bien.
 * idiomaCuenta: lo de idiomaDeLaCuenta() ('es'…, null sin configurar, 'error' si no se pudo leer).
 * Sin configurar o con error no se redirige (sin configurar, PortalGuard pide elegirlo).
 */
export function idiomaAlQueIr(idiomaUrl, idiomaCuenta) {
  const cuenta = idiomaValido(idiomaCuenta);
  if (!cuenta || cuenta === idiomaUrl) return null;
  return cuenta;
}
