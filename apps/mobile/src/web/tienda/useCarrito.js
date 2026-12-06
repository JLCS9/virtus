import { useCallback, useEffect, useSyncExternalStore } from 'react';
import { useSession } from '../account/useSession';
import { useLlaves } from '../account/useLlaves';
import { repetidosEnCompra } from '../lib/accesos.js';
import { agregarAlCarrito, normalizarCarrito } from '../lib/carrito';
import { supabase } from '../account/supabase';
import { productoById } from './productos';

// Carrito de la tienda (web y app). Un único almacén compartido: lo que se añade desde una tarjeta se ve al
// instante en el icono de la cabecera y en la ventana del carrito.
//
// DÓNDE SE GUARDA (24-nov-2026, Álvaro: «tiene que estar en base de datos»):
//   · CON SESIÓN: en la base de datos, uno por cuenta (supabase-migraciones/20261124_carritos_y_facturacion.sql,
//     funciones mi_carrito / carrito_agregar / carrito_quitar / carrito_vaciar). Así cambiar de cuenta cambia
//     de carrito, y se registra todo: qué se añade, qué se quita y los carritos abandonados (4 h → correo).
//   · SIN SESIÓN: en el navegador (localStorage), como antes. Al iniciar sesión, lo que hubiera se vuelca a la
//     base de datos y se borra del navegador.
//   · Si la base de datos aún no tiene esas funciones (migración sin aplicar), se sigue usando el navegador.
//
// Regla (lib/carrito.js): o la Formación completa o cursos sueltos, nunca las dos cosas; manda lo último que
// se añade. Lo que se quita deja un `aviso` ('formacion' | 'sueltos') que enseña la ventana del carrito; vive
// solo en memoria. La BD aplica la misma regla (y apunta el motivo).
const KEY = 'vl-carrito';
const VACIO = [];
let actual = null;          // [{ productoId, cantidad }]
let aviso = null;
let enBD = false;           // ¿el carrito vivo es el de la base de datos?
let usuarioBD = null;       // id de la cuenta cuyo carrito está cargado
const oyentes = new Set();
const quitando = new Set();
const avisar = () => oyentes.forEach((f) => f());

function leerLocal() {
  try {
    const raw = typeof localStorage !== 'undefined' ? localStorage.getItem(KEY) : null;
    return raw ? normalizarCarrito(JSON.parse(raw)) : VACIO;
  } catch {
    return VACIO;
  }
}
function escribirLocal(items) {
  try { localStorage.setItem(KEY, JSON.stringify(items)); } catch { /* sin almacenamiento */ }
}
function borrarLocal() {
  try { localStorage.removeItem(KEY); } catch { /* sin almacenamiento */ }
}

function leer() {
  if (actual) return actual;
  actual = enBD ? VACIO : leerLocal();
  return actual;
}
function poner(items) { actual = items; avisar(); }

const deBD = (filas) => (Array.isArray(filas) ? filas.map((f) => ({ productoId: f.producto_id, cantidad: 1 })) : VACIO);
const precioDe = (id) => productoById(id)?.precio ?? 0;

/** Carga el carrito de la cuenta (y vuelca en él lo que hubiera en el navegador). */
async function cargarDeBD(userId) {
  if (!supabase) return;
  const locales = leerLocal();
  try {
    let filas = null;
    for (const i of locales) {
      const { data, error } = await supabase.rpc('carrito_agregar', { p_producto: i.productoId, p_precio: precioDe(i.productoId) });
      if (error) throw error;
      filas = data;
    }
    if (!filas) {
      const { data, error } = await supabase.rpc('mi_carrito');
      if (error) throw error;
      filas = data;
    }
    if (locales.length) borrarLocal();
    enBD = true;
    usuarioBD = userId;
    poner(deBD(filas));
  } catch {
    // Sin las funciones en la BD (o sin red): se queda el carrito del navegador.
    enBD = false;
    usuarioBD = null;
    poner(leerLocal());
  }
}

// Seguir la sesión: al entrar (o cambiar de cuenta) se carga su carrito; al salir, el del navegador.
let escuchando = false;
function escucharSesion() {
  if (escuchando || !supabase) return;
  escuchando = true;
  supabase.auth.getSession().then(({ data }) => { if (data.session?.user) cargarDeBD(data.session.user.id); });
  supabase.auth.onAuthStateChange((_evento, sesion) => {
    const id = sesion?.user?.id ?? null;
    if (id && id !== usuarioBD) cargarDeBD(id);
    if (!id && enBD) { enBD = false; usuarioBD = null; poner(leerLocal()); }
  });
}

function suscribir(f) {
  escucharSesion();
  oyentes.add(f);
  const alCambiarFuera = (e) => { if (e.key === KEY && !enBD) { actual = null; f(); } };
  if (typeof window !== 'undefined') window.addEventListener('storage', alCambiarFuera);
  return () => {
    oyentes.delete(f);
    if (typeof window !== 'undefined') window.removeEventListener('storage', alCambiarFuera);
  };
}

// Escritura: se pinta al momento (optimista) y, con sesión, se guarda en la BD y se pinta lo que devuelve.
async function guardar(optimista, llamada) {
  poner(optimista);
  if (!enBD) { escribirLocal(optimista); return; }
  const { data, error } = await llamada();
  if (!error) poner(deBD(data));
}

export default function useCarrito() {
  const items = useSyncExternalStore(suscribir, leer, () => VACIO);

  const agregar = useCallback((productoId) => {
    const r = agregarAlCarrito(leer(), productoId);
    if (r.items === leer()) return;
    aviso = r.aviso;
    guardar(r.items, () => supabase.rpc('carrito_agregar', { p_producto: productoId, p_precio: precioDe(productoId) }));
  }, []);

  const avisoActual = useSyncExternalStore(suscribir, () => aviso, () => null);
  const olvidarAviso = useCallback(() => { if (aviso) { aviso = null; avisar(); } }, []);

  const eliminar = useCallback((productoId) => {
    guardar(leer().filter((i) => i.productoId !== productoId), () => supabase.rpc('carrito_quitar', { p_producto: productoId }));
  }, []);

  const vaciar = useCallback(() => {
    aviso = null;
    guardar(VACIO, () => supabase.rpc('carrito_vaciar'));
  }, []);

  // Lo que ya tiene la cuenta sale solo del carrito (5-dic: comprada la formación completa, el carrito se vacía; comprado
  // un curso, ese curso desaparece). quitando evita que varios componentes lo quiten a la vez.
  const session = useSession();
  const { productos: llaves } = useLlaves(session?.user?.id ?? null);
  useEffect(() => {
    const repetidos = repetidosEnCompra(items.map((i) => i.productoId), llaves).filter((p) => !quitando.has(p));
    repetidos.forEach((p) => { quitando.add(p); eliminar(p); setTimeout(() => quitando.delete(p), 3000); });
  }, [items, llaves, eliminar]);

  const estaEnCarrito = useCallback((productoId) => items.some((i) => i.productoId === productoId), [items]);

  return { items, agregar, eliminar, vaciar, estaEnCarrito, total: items.length, aviso: avisoActual, olvidarAviso };
}
