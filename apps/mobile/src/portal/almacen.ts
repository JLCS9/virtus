// El almacenamiento del navegador (localStorage / sessionStorage) dentro de la app. El código de la web guarda en
// él cosas del dispositivo: el modo claro u oscuro, el recorrido de primer uso pendiente, por dónde va…
// En algunas vistas web (pasa en Android) ese almacenamiento no está disponible: leer devuelve siempre nada y
// guardar falla en silencio, así que el modo no cambiaba y el recorrido no salía nunca. Aquí se comprueba al
// cargar y, si no funciona, se sustituye por uno propio en memoria que el lado nativo guarda en un archivo
// (app/portal.tsx) y devuelve al abrir. Es lo PRIMERO que se carga del portal (ver puente.ts).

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
  cargar(json: string) {
    try {
      const datos = JSON.parse(json) as Record<string, unknown>;
      for (const [k, v] of Object.entries(datos)) if (typeof v === 'string' && !this.#datos.has(k)) this.#datos.set(k, v);
    } catch {
      /* archivo ilegible: se empieza de cero */
    }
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

if (typeof window !== 'undefined') {
  if (!funciona('localStorage')) {
    propio = new Memoria(() => {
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
    try {
      Object.defineProperty(window, 'sessionStorage', { configurable: true, value: new Memoria(null) });
    } catch {
      /* se queda como estaba */
    }
  }
}

/** ¿Se está usando el almacenamiento propio (el del navegador no funciona)? */
export const almacenPropio = () => propio !== null;

/** Lo que el lado nativo tenía guardado. Sin almacenamiento propio no hace nada. */
export function cargarAlmacen(guardado: string | null | undefined) {
  if (propio && guardado) propio.cargar(guardado);
}

/** A quién avisar con cada cambio (el lado nativo lo guarda). */
export function alGuardarAlmacen(fn: (json: string) => void) {
  guardar = fn;
}
