import { PRECIOS } from '../lib/precios';
import { CURSOS_TIENDA } from './cursosTienda';

export const PRODUCTOS = [
  {
    id: 'formacion',
    pageId: 'tienda_formacion',
    // El del modelo (lib/precios.js); el catálogo del panel (tienda/catalogo.js) lo pisa al cargar.
    precio: PRECIOS.formacion,
    periodo: null,
    moneda: 'EUR',
    tipo: 'unico',
  },
  {
    id: 'completo',
    pageId: 'tienda_completo',
    precio: 14.99,
    periodo: 'mes',
    moneda: 'EUR',
    tipo: 'recurrente',
  },
  // Los 7 cursos sueltos: mismo precio que en alexhavard.com. `nombre` es el título literal de su ficha.
  ...CURSOS_TIENDA.map((c) => ({
    id: c.slug,
    pageId: 'curso_producto',
    precio: Number(c.precio.replace(',', '.')),
    periodo: null,
    moneda: 'EUR',
    tipo: 'unico',
    nombre: c.titulo,
  })),
];

export function productoById(id) {
  return PRODUCTOS.find(p => p.id === id) || null;
}

export function formatPrecio(producto, t) {
  if (!producto.precio) return t('tienda.precio_consultar');
  const fmt = new Intl.NumberFormat('es-ES', { style: 'currency', currency: producto.moneda });
  const base = fmt.format(producto.precio);
  return producto.periodo ? `${base}/${t('tienda.' + producto.periodo)}` : base;
}
