// Vuelve al principio de la página al cambiar de pantalla dentro de un ejercicio (página
// siguiente, pregunta siguiente…).
// - Si ya estás arriba, no se mueve: antes un scroll suave de pocos píxeles daba un tirón raro.
// - Si hay que subir, lo hace al instante: se llama mientras el contenido está fundido, así que
//   no se ve el salto. 'instant' anula el `scroll-behavior: smooth` que AppShell pone en <html>.
const MARGEN = 80;

export function subirArriba() {
  if (typeof window === 'undefined') return;
  if (window.scrollY <= MARGEN) return;
  window.scrollTo({ top: 0, left: 0, behavior: 'instant' });
}
