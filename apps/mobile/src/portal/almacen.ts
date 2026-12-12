// El almacenamiento del navegador (localStorage / sessionStorage) dentro de la app. El código de la web guarda en
// él cosas del dispositivo: el modo claro u oscuro, el recorrido de primer uso pendiente, por dónde va…
// En algunas vistas web (pasa en Android) ese almacenamiento no está disponible: leer devuelve siempre nada y
// guardar falla en silencio, así que el modo no cambiaba y el recorrido no salía nunca. Aquí se comprueba al
// cargar y, si no funciona, se sustituye por uno propio en memoria que el lado nativo guarda en un archivo
// (app/portal.tsx) y devuelve al abrir. Es lo PRIMERO que se carga del portal (ver puente.ts).
//
// Además la página puede recargarse (cambio de idioma, o Android al volver a la app tras cerrar su proceso), y
// con la recarga se pierde lo que hay en memoria. Por eso el almacenamiento propio se copia también en
// `window.name`, que sí sobrevive a una recarga, y al cargar se parte de ahí y de lo que el lado nativo dio al
// abrir (`$$EXPO_INITIAL_PROPS`, disponible antes que el código). Sin esto, la ruta y el idioma se perdían en
// cada recarga: el portal volvía a Hoy y, con una cuenta que no fuera en español, podía recargarse sin fin.

class Memoria implements Storage {
  [nombre: string]: unknown;
  #datos = new Map<string, string>();
  #alCambiar: (() => void) | null;
  constructor(alCambiar: (() => void) | null) {
    this.#alCambiar = alCambiar;
  }
  get length() {
    return this.#datos.size;
  }
  key(i: number) {
    return [...this.#datos.keys()][i] ?? null;
  }
  getItem(clave: string) {
    return this.#datos.get(String(clave)) ?? null;
  }
  setItem(clave: string, valor: string) {
    if (this.#datos.get(String(clave)) === String(valor)) return;
    this.#datos.set(String(clave), String(valor));
    this.#alCambiar?.();
  }
  removeItem(clave: string) {
    if (this.#datos.delete(String(clave))) this.#alCambiar?.();
  }
  clear() {
    if (!this.#datos.size) return;
    this.#datos.clear();
    this.#alCambiar?.();
  }
  volcar() {
    return JSON.stringify(Object.fromEntries(this.#datos));
  }
  cargar(json: string | Record<string, unknown>) {
    try {
      const datos = (typeof json === 'string' ? JSON.parse(json) : json) as Record<string, unknown>;
      for (const [k, v] of Object.entries(datos)) if (typeof v === 'string' && !this.#datos.has(k)) this.#datos.set(k, v);
    } catch {
      /* archivo ilegible: se empieza de cero */
    }
  }
}

// La copia que sobrevive a una recarga de la página: { l: localStorage propio, s: sessionStorage propio }.
const MARCA = 'vl-almacen:';
type Copia = { l?: Record<string, unknown>; s?: Record<string, unknown> };
function copiaDeLaPagina(): Copia {
  try {
    return window.name.startsWith(MARCA) ? (JSON.parse(window.name.slice(MARCA.length)) as Copia) : {};
  } catch {
    return {};
  }
}
function copiarEnLaPagina() {
  try {
    const copia: Copia = {};
    if (propio) copia.l = JSON.parse(propio.volcar());
    if (sesion) copia.s = JSON.parse(sesion.volcar());
    window.name = MARCA + JSON.stringify(copia);
  } catch {
    /* demasiado grande o no se deja: se queda solo en memoria */
  }
}
/** Lo que el lado nativo dio al abrir el portal (antes de que cargue el código): { idioma, almacen, ruta… }. */
export function propsAlCargar(): Record<string, unknown> {
  try {
    const p = (window as unknown as { $$EXPO_INITIAL_PROPS?: { props?: Record<string, unknown> } }).$$EXPO_INITIAL_PROPS?.props;
    return p && typeof p === 'object' ? p : {};
  } catch {
    return {};
  }
}

function funciona(nombre: 'localStorage' | 'sessionStorage') {
  try {
    const a = window[nombre];
    const clave = '__vl_prueba__';
    a.setItem(clave, '1');
    const ok = a.getItem(clave) === '1';
    a.removeItem(clave);
    return ok;
  } catch {
    return false;
  }
}

let guardar: ((json: string) => void) | null = null;
let espera: ReturnType<typeof setTimeout> | null = null;
let propio: Memoria | null = null;
let sesion: Memoria | null = null;
let cargado = false; // ya se cargó al arrancar (lo normal): cargarAlmacen no vuelve a hacerlo

if (typeof window !== 'undefined') {
  if (!funciona('localStorage')) {
    propio = new Memoria(() => {
      copiarEnLaPagina();
      if (espera) clearTimeout(espera);
      espera = setTimeout(() => guardar?.(propio!.volcar()), 250);
    });
    try {
      Object.defineProperty(window, 'localStorage', { configurable: true, value: propio });
    } catch {
      propio = null; // no se deja sustituir: se queda como estaba
    }
  }
  if (!funciona('sessionStorage')) {
    sesion = new Memoria(copiarEnLaPagina);
    try {
      Object.defineProperty(window, 'sessionStorage', { configurable: true, value: sesion });
    } catch {
      sesion = null; // se queda como estaba
    }
  }
  // Se parte de lo que había antes de la recarga (lo más reciente) y, para lo que falte, de lo que guardó el lado nativo.
  const copia = copiaDeLaPagina();
  // (No las dos cosas: tras una recarga, lo del lado nativo es de cuando se abrió la app y devolvería lo que
  // ya se había borrado, como el recorrido de primer uso pendiente.)
  if (propio) {
    const guardado = propsAlCargar().almacen;
    if (copia.l) propio.cargar(copia.l);
    else if (typeof guardado === 'string') propio.cargar(guardado);
    cargado = Boolean(copia.l) || typeof guardado === 'string';
  }
  if (sesion && copia.s) sesion.cargar(copia.s);
}

/** ¿Se está usando el almacenamiento propio (el del navegador no funciona)? */
export const almacenPropio = () => propio !== null;

/** Lo que el lado nativo tenía guardado. Sin almacenamiento propio no hace nada. */
export function cargarAlmacen(guardado: string | null | undefined) {
  if (propio && guardado && !cargado) propio.cargar(guardado);
}

/** A quién avisar con cada cambio (el lado nativo lo guarda). */
export function alGuardarAlmacen(fn: (json: string) => void) {
  guardar = fn;
}
