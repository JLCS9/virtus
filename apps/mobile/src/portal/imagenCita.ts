// La imagen que se comparte desde Citas (una cita, un reto o una pregunta): el texto sobre el fondo que se está
// viendo en el reel, con la marca «Magna — by Virtuous Leadership» y, debajo, en pequeño y con poco contraste,
// www.virtuousleadership.com. Se dibuja en un <canvas> dentro del portal y sale en JPEG (base64).
//
// Formato 4:5 (1080 × 1350): el que mejor se ve en WhatsApp, Instagram y en la galería del móvil.

const ANCHO = 1080;
const ALTO = 1350;
const MARGEN = 104;
const NAVY = '#1B2A4A';
const NAVY_DEEP = '#0F1D38';
const DORADO = '#C9AB42';
const SERIF = "'Roboto Slab', Georgia, serif";
const SANS = "'Roboto', system-ui, sans-serif";

/** El fondo visible del reel (la foto, si la hay), o null para usar el azul marino de la marca. */
function fondoDelReel(): string | null {
  const capa = document.querySelector('.vl-reel-fondo[data-visible="true"]');
  if (!capa) return null;
  const css = getComputedStyle(capa).backgroundImage || '';
  // Puede haber varias capas (velo + foto): se toma la última url(), que es la foto.
  const urls = [...css.matchAll(/url\(["']?([^"')]+)["']?\)/g)].map((m) => m[1]);
  return urls.at(-1) ?? null;
}

function cargar(src: string): Promise<HTMLImageElement | null> {
  return new Promise((resolve) => {
    const img = new Image();
    img.crossOrigin = 'anonymous';
    img.onload = () => resolve(img);
    img.onerror = () => resolve(null);
    img.src = src;
    setTimeout(() => resolve(null), 4000);
  });
}

/** Parte el texto en líneas que caben en `ancho` con la fuente ya puesta en el contexto. */
function lineas(ctx: CanvasRenderingContext2D, texto: string, ancho: number): string[] {
  const salida: string[] = [];
  for (const parrafo of texto.split(/\n+/)) {
    let linea = '';
    for (const palabra of parrafo.split(/\s+/).filter(Boolean)) {
      const prueba = linea ? `${linea} ${palabra}` : palabra;
      if (ctx.measureText(prueba).width <= ancho || !linea) linea = prueba;
      else {
        salida.push(linea);
        linea = palabra;
      }
    }
    if (linea) salida.push(linea);
  }
  return salida;
}

/**
 * Separa lo que comparte Citas (`«texto»\nAutor`, o solo el texto) en cuerpo y autor.
 * Si no hay comillas, todo es cuerpo.
 */
export function partesDeTexto(texto: string): { cuerpo: string; autor: string | null } {
  const m = texto.match(/^«([\s\S]+)»\s*\n?([\s\S]*)$/);
  if (m) return { cuerpo: `«${m[1].trim()}»`, autor: m[2].trim() || null };
  return { cuerpo: texto.trim(), autor: null };
}

/** Dibuja la imagen y devuelve el JPEG en base64 (sin el prefijo data:). */
export async function imagenDeCita(texto: string): Promise<string> {
  const { cuerpo, autor } = partesDeTexto(texto);
  try {
    await (document as Document & { fonts?: FontFaceSet }).fonts?.ready;
  } catch {
    /* sin API de fuentes: se usa la de reserva */
  }

  const lienzo = document.createElement('canvas');
  lienzo.width = ANCHO;
  lienzo.height = ALTO;
  const ctx = lienzo.getContext('2d');
  if (!ctx) throw new Error('sin canvas');

  // Fondo: la foto del reel (recortada para cubrir) con un velo oscuro, o el degradado azul marino.
  const src = fondoDelReel();
  const foto = src ? await cargar(src) : null;
  if (foto) {
    const escala = Math.max(ANCHO / foto.width, ALTO / foto.height);
    const w = foto.width * escala;
    const h = foto.height * escala;
    ctx.drawImage(foto, (ANCHO - w) / 2, (ALTO - h) / 2, w, h);
    const velo = ctx.createLinearGradient(0, 0, 0, ALTO);
    velo.addColorStop(0, 'rgba(8,12,22,0.50)');
    velo.addColorStop(0.5, 'rgba(8,12,22,0.42)');
    velo.addColorStop(1, 'rgba(8,12,22,0.70)');
    ctx.fillStyle = velo;
    ctx.fillRect(0, 0, ANCHO, ALTO);
  } else {
    const fondo = ctx.createLinearGradient(0, 0, ANCHO, ALTO);
    fondo.addColorStop(0, NAVY);
    fondo.addColorStop(1, NAVY_DEEP);
    ctx.fillStyle = fondo;
    ctx.fillRect(0, 0, ANCHO, ALTO);
  }

  // Texto: el tamaño más grande que cabe en el espacio central.
  const anchoTexto = ANCHO - MARGEN * 2;
  const altoDisponible = ALTO - 2 * 190;
  let tam = 68;
  let filas: string[] = [];
  for (; tam >= 34; tam -= 2) {
    ctx.font = `400 ${tam}px ${SERIF}`;
    filas = lineas(ctx, cuerpo, anchoTexto);
    const alto = filas.length * tam * 1.38 + (autor ? tam * 1.6 : 0);
    if (alto <= altoDisponible) break;
  }
  const interlinea = tam * 1.38;
  const altoAutor = autor ? 30 * 1.2 + tam * 0.7 : 0;
  let y = (ALTO - (filas.length * interlinea + altoAutor)) / 2 - 30;

  // Raya dorada encima, como en las tarjetas del portal.
  ctx.fillStyle = DORADO;
  ctx.fillRect(MARGEN, y - 56, 72, 4);

  ctx.fillStyle = '#FFFFFF';
  ctx.textBaseline = 'top';
  ctx.textAlign = 'left';
  ctx.shadowColor = 'rgba(0,0,0,0.35)';
  ctx.shadowBlur = 18;
  ctx.font = `400 ${tam}px ${SERIF}`;
  for (const fila of filas) {
    ctx.fillText(fila, MARGEN, y);
    y += interlinea;
  }
  if (autor) {
    y += tam * 0.7;
    ctx.font = `500 32px ${SANS}`;
    ctx.fillStyle = 'rgba(255,255,255,0.82)';
    ctx.fillText(`— ${autor}`, MARGEN, y);
  }
  ctx.shadowBlur = 0;

  // Marca: «Magna — by Virtuous Leadership» y, debajo, la web en pequeño y con poco contraste.
  const base = ALTO - 92;
  ctx.textAlign = 'center';
  ctx.textBaseline = 'alphabetic';
  ctx.font = `700 34px ${SERIF}`;
  const magna = 'Magna';
  const resto = ' — by Virtuous Leadership';
  ctx.font = `700 34px ${SERIF}`;
  const anchoMagna = ctx.measureText(magna).width;
  ctx.font = `400 26px ${SANS}`;
  const anchoResto = ctx.measureText(resto).width;
  let x = (ANCHO - anchoMagna - anchoResto) / 2;
  ctx.textAlign = 'left';
  ctx.font = `700 34px ${SERIF}`;
  ctx.fillStyle = DORADO;
  ctx.fillText(magna, x, base);
  x += anchoMagna;
  ctx.font = `400 26px ${SANS}`;
  ctx.fillStyle = 'rgba(255,255,255,0.88)';
  ctx.fillText(resto, x, base);

  ctx.textAlign = 'center';
  ctx.font = `400 21px ${SANS}`;
  ctx.fillStyle = 'rgba(255,255,255,0.38)';
  ctx.fillText('www.virtuousleadership.com', ANCHO / 2, base + 40);

  return lienzo.toDataURL('image/jpeg', 0.9).split(',')[1] ?? '';
}
