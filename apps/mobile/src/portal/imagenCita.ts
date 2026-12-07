// La imagen que se comparte desde Citas (una cita, un reto o una pregunta): el texto sobre el fondo que la persona
// tiene elegido en el reel (negro, blanco o una de las fotos), con la marca «Magna — by Virtuous Leadership» y,
// debajo, en pequeño y con poco contraste, www.virtuousleadership.com. Se dibuja en un <canvas> dentro del portal
// y sale en JPEG (base64).
//
// Formato horizontal 16:9 (1600 × 900): se ve entero en la vista previa de WhatsApp, y vale tal cual para una
// publicación apaisada de Instagram, X, LinkedIn o una presentación.

const ANCHO = 1600;
const ALTO = 900;
const MARGEN = 128;
const NAVY = '#1B2A4A';
const NAVY_DEEP = '#0F1D38';
const DORADO = '#C9AB42';
const SERIF = "'Roboto Slab', Georgia, serif";
const SANS = "'Roboto', system-ui, sans-serif";

type Fondo = { foto: string | null; color: string | null; posicion: number };

/**
 * El fondo elegido en el reel (la capa `.vl-reel-fondo` que se está viendo, ver app/citas/Citas.jsx): su foto,
 * si la tiene, o su color (negro o blanco). Sin reel a la vista, null: el azul marino de la marca.
 */
function fondoDelReel(): Fondo | null {
  const capa = document.querySelector('.vl-reel-fondo[data-visible="true"]');
  if (!capa) return null;
  const estilo = getComputedStyle(capa);
  // Puede haber varias capas (velo + foto): se toma la última url(), que es la foto.
  const urls = [...(estilo.backgroundImage || '').matchAll(/url\(["']?([^"')]+)["']?\)/g)].map((m) => m[1]);
  // La parte horizontal de la foto que se enseña («46% center» → 0,46), para recortar por el mismo sitio.
  const x = parseFloat(estilo.backgroundPositionX);
  const posicion = Number.isFinite(x) && estilo.backgroundPositionX.endsWith('%') ? x / 100 : 0.5;
  return { foto: urls.at(-1) ?? null, color: estilo.backgroundColor || null, posicion };
}

/** ¿Es claro ese color (`rgb(…)`)? Decide si el texto va en azul marino o en blanco. */
function esClaro(color: string | null): boolean {
  const m = color?.match(/rgba?\(\s*(\d+)[,\s]+(\d+)[,\s]+(\d+)(?:[,\s/]+([\d.]+))?/);
  if (!m || (m[4] !== undefined && Number(m[4]) < 0.5)) return false;
  return (0.2126 * Number(m[1]) + 0.7152 * Number(m[2]) + 0.0722 * Number(m[3])) / 255 > 0.6;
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

  // Fondo: el elegido en el reel. La foto (recortada para cubrir) lleva un velo oscuro; el negro y el blanco van
  // lisos; sin reel, el degradado azul marino.
  const fondo = fondoDelReel();
  const foto = fondo?.foto ? await cargar(fondo.foto) : null;
  const claro = !foto && esClaro(fondo?.color ?? null);
  if (foto) {
    const escala = Math.max(ANCHO / foto.width, ALTO / foto.height);
    const w = foto.width * escala;
    const h = foto.height * escala;
    ctx.drawImage(foto, (ANCHO - w) * (fondo?.posicion ?? 0.5), (ALTO - h) / 2, w, h);
    const velo = ctx.createLinearGradient(0, 0, 0, ALTO);
    velo.addColorStop(0, 'rgba(8,12,22,0.50)');
    velo.addColorStop(0.5, 'rgba(8,12,22,0.42)');
    velo.addColorStop(1, 'rgba(8,12,22,0.70)');
    ctx.fillStyle = velo;
    ctx.fillRect(0, 0, ANCHO, ALTO);
  } else if (fondo?.color && !/rgba\([^)]*,\s*0\)$/.test(fondo.color) && fondo.color !== 'transparent') {
    ctx.fillStyle = fondo.color;
    ctx.fillRect(0, 0, ANCHO, ALTO);
  } else {
    const degradado = ctx.createLinearGradient(0, 0, ANCHO, ALTO);
    degradado.addColorStop(0, NAVY);
    degradado.addColorStop(1, NAVY_DEEP);
    ctx.fillStyle = degradado;
    ctx.fillRect(0, 0, ANCHO, ALTO);
  }
  const tinta = claro ? NAVY : '#FFFFFF';
  const tintaSuave = (alfa: number) => (claro ? `rgba(27,42,74,${alfa})` : `rgba(255,255,255,${alfa})`);

  // Texto: el tamaño más grande que cabe en el espacio central (en horizontal hay menos alto y más ancho).
  const anchoTexto = ANCHO - MARGEN * 2;
  const altoDisponible = ALTO - 2 * 150;
  let tam = 76;
  let filas: string[] = [];
  for (; tam >= 28; tam -= 2) {
    ctx.font = `400 ${tam}px ${SERIF}`;
    filas = lineas(ctx, cuerpo, anchoTexto);
    const alto = filas.length * tam * 1.36 + (autor ? tam * 1.6 : 0);
    if (alto <= altoDisponible) break;
  }
  const interlinea = tam * 1.36;
  const altoAutor = autor ? 30 * 1.2 + tam * 0.6 : 0;
  let y = (ALTO - (filas.length * interlinea + altoAutor)) / 2 - 24;

  // Raya dorada encima, como en las tarjetas del portal.
  ctx.fillStyle = DORADO;
  ctx.fillRect(MARGEN, y - 44, 72, 4);

  ctx.fillStyle = tinta;
  ctx.textBaseline = 'top';
  ctx.textAlign = 'left';
  if (!claro) {
    ctx.shadowColor = 'rgba(0,0,0,0.35)';
    ctx.shadowBlur = 18;
  }
  ctx.font = `400 ${tam}px ${SERIF}`;
  for (const fila of filas) {
    ctx.fillText(fila, MARGEN, y);
    y += interlinea;
  }
  if (autor) {
    y += tam * 0.6;
    ctx.font = `500 30px ${SANS}`;
    ctx.fillStyle = tintaSuave(0.82);
    ctx.fillText(`— ${autor}`, MARGEN, y);
  }
  ctx.shadowBlur = 0;

  // Marca: «Magna — by Virtuous Leadership» y, debajo, la web en pequeño y con poco contraste.
  const base = ALTO - 74;
  const magna = 'Magna';
  const resto = ' — by Virtuous Leadership';
  ctx.textBaseline = 'alphabetic';
  ctx.textAlign = 'left';
  ctx.font = `700 32px ${SERIF}`;
  const anchoMagna = ctx.measureText(magna).width;
  ctx.font = `400 25px ${SANS}`;
  const anchoResto = ctx.measureText(resto).width;
  let x = (ANCHO - anchoMagna - anchoResto) / 2;
  ctx.font = `700 32px ${SERIF}`;
  ctx.fillStyle = claro ? '#A58B26' : DORADO;
  ctx.fillText(magna, x, base);
  x += anchoMagna;
  ctx.font = `400 25px ${SANS}`;
  ctx.fillStyle = tintaSuave(0.88);
  ctx.fillText(resto, x, base);

  ctx.textAlign = 'center';
  ctx.font = `400 20px ${SANS}`;
  ctx.fillStyle = tintaSuave(claro ? 0.45 : 0.38);
  ctx.fillText('www.virtuousleadership.com', ANCHO / 2, base + 36);

  return lienzo.toDataURL('image/jpeg', 0.9).split(',')[1] ?? '';
}
