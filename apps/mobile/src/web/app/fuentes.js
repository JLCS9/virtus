// Tipografías del portal (Roboto Slab para títulos, Roboto para el texto). Se cargan con un <link> que se
// pone una sola vez (con preconnect), no con un @import dentro de un <style>, que bloquea el pintado y hace
// que el texto cambie de fuente a mitad de carga. Lo usan el portal (AppShell) y los tests que comparten
// su estilo.
export function cargarFuentesPortal() {
  if (typeof document === 'undefined' || document.getElementById('vl-fuentes-portal')) return;
  const pre = (href, extra = {}) => { const l = document.createElement('link'); l.rel = 'preconnect'; l.href = href; Object.assign(l, extra); document.head.appendChild(l); };
  pre('https://fonts.googleapis.com');
  pre('https://fonts.gstatic.com', { crossOrigin: 'anonymous' });
  const hoja = document.createElement('link');
  hoja.id = 'vl-fuentes-portal';
  hoja.rel = 'stylesheet';
  hoja.href = 'https://fonts.googleapis.com/css2?family=Roboto:wght@400;500;600;700&family=Roboto+Slab:wght@400;700&display=swap';
  document.head.appendChild(hoja);
}
