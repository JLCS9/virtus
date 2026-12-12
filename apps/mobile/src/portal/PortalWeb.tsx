'use dom';

// El portal /app de la web, tal cual, dentro de la app.
//
// Es un componente DOM de Expo: en iOS y Android se pinta en una vista web incrustada en la app (con el
// código de src/web/ empaquetado dentro, no se descarga de internet) y en la web de Expo, directamente.
// Así cada bloque, texto, estilo y consulta es el mismo código que virtuousleadership.com/es/app.
// src/web/ es una copia de la web (scripts/sync-web.mjs): no se edita a mano.
//
// Lo que pone la app alrededor (el resto es de la web):
//  - Sesión: la mantiene el lado nativo y llega por props; aquí solo se usa (setSession).
//  - Rutas: las mismas que el bloque «Portal /app» de src/App.jsx de la web, en un router en memoria.
//    Los tests (temperamento, carácter, corazón libre) se hacen dentro de la app, con la sesión iniciada: guardan
//    el resultado en la cuenta y solo piden los datos que le falten al perfil. Lo demás que sale del portal
//    (páginas públicas) se abre en el navegador del móvil.
//  - Llamadas a la API de la web con ruta relativa (`/api/…`: Magna, pagos…) van a virtuousleadership.com. Las
//    que el navegador no deja hacer desde otro origen (PUT y DELETE: guardar la misión, borrar una nota) las hace
//    el lado nativo. Si la API pide el año de nacimiento, se pregunta aquí mismo (DatoQueFalta.tsx) y se repite.
//  - Enlaces externos, WhatsApp, correo, «copiar» y «compartir» van a las funciones nativas.
//  - Avisa al lado nativo de cada cambio de pantalla (para reprogramar las notificaciones) y de
//    cuando se cierra la sesión.
//  - Idioma: el de la cuenta (profiles.locale), que decide el guardia de la web (PortalGuard) con la ruta
//    /<idioma>/app. Si cambia, se recarga una vez para que los datos calculados al cargar (retos, citas…)
//    nazcan en ese idioma, y se avisa al lado nativo (notificaciones y pantallas nativas).
// Este import va primero: deja la ruta lista antes de que se cargue el código de la web.
import { idiomaAlCargar, ponerRuta, recordarRuta, rutaAlCargar, yaRecargadoPara } from './puente';
import { alGuardarAlmacen, cargarAlmacen } from './almacen';
import { useEffect, useRef, useState, type MutableRefObject, type ReactNode } from 'react';
import { MemoryRouter, Navigate, Route, Routes, useLocation, useNavigate } from 'react-router-dom';
import { IS_DOM } from 'expo/dom';
import type { DOMProps } from 'expo/dom';

import { SITIO, type SesionPortal } from './constantes';
import { DatoQueFalta, pedirAnioDeNacimiento } from './DatoQueFalta';
import { imagenDeCita } from './imagenCita';
import { I18nProvider, ROUTES, useT } from '../web/i18n';
import { supabase } from '../web/account/supabase';
import { recordarIdioma } from '../web/app-i18n/idioma.js';
import PortalGuard from '../web/app/PortalGuard';
import { Cargando } from '../web/app/AppShell';
import { CSS_OSCURO, useModoOscuro } from '../web/app/modoOscuro';
import PerfilFormacion from '../web/app/PerfilFormacion';
import Colaboradores from '../web/app/colaboradores/Colaboradores';
import Colaborar from '../web/app/colaborar/Colaborar';
import Organizacion from '../web/app/organizaciones/Organizacion';
import { PagoApp } from '../web/formacion/compraEnApp';
import { ConAccesoAlCurso } from '../web/formacion/cursosBloqueados';
import Bienvenida from '../web/app/Bienvenida';
import HoyNuevo from '../web/app/hoy/HoyNuevo';
import HistorialReflexiones from '../web/app/reflexion/Historial';
import DiaCamino from '../web/app/reflexion/DiaCamino';
import ReflexionDiaria from '../web/app/reflexion/ReflexionDiaria';
import ReflexionVirtud from '../web/app/reflexion/ReflexionVirtud';
import ReflexionMision from '../web/app/reflexion/ReflexionMision';
import ReflexionLibre from '../web/app/reflexion/ReflexionLibre';
import Mision from '../web/app/mision/Mision';
import Citas from '../web/app/citas/Citas';
import Formacion from '../web/formacion/Formacion';
import Modulo from '../web/formacion/Modulo';
import ResultadoCaracter from '../web/app/ResultadoCaracter';
import Personas from '../web/app/Personas';
import Perfil from '../web/app/Perfil';
import Horarios from '../web/app/Horarios';
import TestTemperamento from '../web/pages/TestTemperamento';
import TestTemperamentoGracias from '../web/pages/TestTemperamentoGracias';
import TestCaracter from '../web/pages/TestCaracter';
import TestCorazon from '../web/pages/TestCorazon';

// Solo en desarrollo: el onboarding con datos de ejemplo, sin sesión del portal y sin guardar nada
// (/<idioma>/bienvenida-prueba?perfil=SAN-COL&paso=momento…), para revisarlo en el móvil. En producción no se empaqueta.
// eslint-disable-next-line @typescript-eslint/no-require-imports
const BienvenidaPrueba = process.env.NODE_ENV !== 'production' ? require('../web/app/bienvenida/BienvenidaPrueba').default : null;

type Props = {
  /** Tokens de la sesión nativa (cambian cuando el lado nativo la renueva). */
  sesion: SesionPortal;
  /** Idioma de la cuenta, si el lado nativo ya lo sabe: el portal arranca directamente en él. */
  idioma?: string | null;
  /** Petición de ir a una pantalla (p. ej. al tocar una notificación); `n` distingue peticiones iguales. */
  ir?: { ruta: string; n: number } | null;
  /** La pantalla en la que estaba si la app se cerró hace poco (la lee puente.ts al cargar). */
  rutaInicial?: string | null;
  /** Alto del teclado del móvil en pantalla (0 si está cerrado), que mide el lado nativo. */
  teclado?: number;
  /** Lo que el lado nativo guardó del almacenamiento del portal (JSON), por si el del navegador no funciona. */
  almacen?: string | null;
  guardarAlmacen?: (json: string) => Promise<void>;
  /** Zonas seguras medidas por el lado nativo (Android); sin ellas se usan las del navegador (env(), iOS). */
  margenes?: { arriba: number; abajo: number } | null;
  /** Cada vez que sube, se vuelve a la pantalla anterior (botón «atrás» de Android). */
  atras?: number;
  abrirWeb: (url: string) => Promise<void>;
  /** Una llamada a la API de la web hecha por el lado nativo (sin las restricciones de origen del navegador). */
  api: (peticion: PeticionApi) => Promise<{ status: number; cuerpo: string }>;
  /** La sesión vigente del lado nativo (JSON), renovada si hacía falta; null si no hay. Ver web/account/supabase.js. */
  sesionNativa: () => Promise<string | null>;
  abrirExterno: (url: string) => Promise<void>;
  copiar: (texto: string) => Promise<void>;
  compartir: (texto: string) => Promise<void>;
  /** Comparte un archivo (base64) con el menú del sistema; `texto` es la alternativa si no se puede. */
  compartirArchivo: (archivo: { nombre: string; tipo: string; base64: string; texto?: string }) => Promise<void>;
  /** El portal ha pasado a modo claro u oscuro ('claro' | 'oscuro'). */
  onTema: (tema: string) => Promise<void>;
  onRuta: (ruta: string) => Promise<void>;
  onSesionCerrada: () => Promise<void>;
  onIdioma: (idioma: string) => Promise<void>;
  dom?: DOMProps;
};

export type PeticionApi = { metodo: string; ruta: string; cabeceras: Record<string, string>; cuerpo?: string };

const IDIOMAS = ['es', 'en', 'fr', 'ru'] as const;
type Idioma = (typeof IDIOMAS)[number];

// Los tests que se hacen dentro de la app, con su dirección en cada idioma (la misma que en la web).
const TESTS = [
  { id: 'test_temperamento', Pagina: TestTemperamento },
  { id: 'test_temperamento_gracias', Pagina: TestTemperamentoGracias }, // «Tu resultado completo»
  { id: 'test_caracter', Pagina: TestCaracter },
  { id: 'test_corazon', Pagina: TestCorazon },
] as const;
const rutaTest = (id: string, idioma: string): string => `/${idioma}/${(ROUTES as Record<string, Record<string, string>>)[id][idioma]}`;
/** El test al que lleva una dirección, venga con el idioma delante o no y con el nombre en el idioma que sea. */
function testDe(pathname: string): string | null {
  const partes = pathname.split('/').filter(Boolean);
  const resto = (IDIOMAS.includes(partes[0] as Idioma) ? partes.slice(1) : partes).join('/');
  const test = TESTS.find(({ id }) => IDIOMAS.some((i) => (ROUTES as Record<string, Record<string, string>>)[id][i] === resto));
  return test?.id ?? null;
}
/** Direcciones que se quedan dentro de la app: el portal y los tests. */
const esDeLaApp = (url: string) => {
  const pathname = url.split(/[?#]/)[0];
  return /^\/(es|en|fr|ru)\/app(\/|$)/.test(pathname) || testDe(pathname) !== null;
};
// La navegación del portal (router en memoria), para lo que el código de la web hace con la dirección del navegador.
let navegarDentro: ((ruta: string) => void) | null = null;

// Métodos que el navegador no deja usar contra la API de la web desde otro origen (su CORS solo admite GET y POST).
const POR_LA_APP = /^(PUT|DELETE|PATCH)$/i;
// Si la persona deja el año de nacimiento «para luego», no se le vuelve a preguntar por las llamadas que el portal
// hace solo al abrir una pantalla (preparar el reto, las preguntas…); sí cuando toca algo que lo necesita (empezar
// la reflexión del día o una sesión de la misión, guardar).
let anioAplazado = false;

const absoluta = (url: string) => (/^https?:/i.test(url) ? url : `${SITIO}${url.startsWith('/') ? '' : '/'}${url}`);
const EXTERNO = /^(https?:|mailto:|tel:|whatsapp:|sms:)/i;

export default function PortalWeb(props: Props) {
  const acciones = useRef(props);
  // El almacenamiento del navegador, si no funciona en esta vista web: se recupera lo guardado antes de pintar
  // nada (el modo claro u oscuro, el recorrido de primer uso…) y cada cambio vuelve al lado nativo (ver almacen.ts).
  useState(() => {
    // La sesión solo la renueva el lado nativo: el cliente del portal se la pide aquí (web/account/supabase.js).
    if (IS_DOM) {
      (window as unknown as { __vlSesionNativa?: () => Promise<unknown> }).__vlSesionNativa = async () => {
        const json = await acciones.current.sesionNativa();
        return json ? JSON.parse(json) : null;
      };
    }
    cargarAlmacen(props.almacen);
    try {
      document.documentElement.classList.toggle('vl-oscuro', localStorage.getItem('vl-reflexion-tema') !== 'claro');
    } catch { /* sin almacenamiento: lo pone el portal al montarse */ }
    return null;
  });
  useEffect(() => {
    acciones.current = props;
  });

  useEffect(() => alGuardarAlmacen((json) => { acciones.current.guardarAlmacen?.(json); }), []);
  const [lista, setLista] = useState(false);

  // La sesión nativa pasa al cliente del portal (sin guardarla ni renovarla aquí: ver account/supabase.js).
  const { access_token, refresh_token } = props.sesion;
  useEffect(() => {
    if (!supabase) return;
    const cliente = supabase;
    let vivo = true;
    let espera: ReturnType<typeof setTimeout> | undefined;
    // Si no se puede poner (un corte de red justo al abrir), se reintenta antes de enseñar el portal: sin sesión,
    // el portal mandaría a la persona a iniciar sesión teniendo la cuenta abierta.
    const poner = (intento: number) => {
      cliente.auth.setSession({ access_token, refresh_token }).then((r) => Boolean(r.error), () => true).then((fallo) => {
        if (!vivo) return;
        if (fallo && intento < 3) espera = setTimeout(() => poner(intento + 1), 1500 * (intento + 1));
        else setLista(true);
      });
    };
    poner(0);
    return () => {
      vivo = false;
      if (espera) clearTimeout(espera);
    };
  }, [access_token, refresh_token]);

  // «Salir» o «Borrar cuenta» dentro del portal cierran también la sesión nativa.
  useEffect(() => {
    if (!supabase) return undefined;
    const supabase_ = supabase;
    // «Salir» o «Borrar cuenta» del portal llaman a signOut: se anota para distinguirlo de una sesión perdida.
    let salidaPedida = false;
    const salirOriginal = supabase.auth.signOut.bind(supabase.auth);
    supabase.auth.signOut = ((...args: Parameters<typeof salirOriginal>) => {
      salidaPedida = true;
      return salirOriginal(...args);
    }) as typeof supabase.auth.signOut;
    const { data } = supabase.auth.onAuthStateChange((evento) => {
      if (evento !== 'SIGNED_OUT') return;
      // Solo es un «Salir» de verdad si el lado nativo tampoco tiene sesión o la persona lo ha pedido desde el
      // portal (que entonces ya no la tiene aquí). Si el cliente del portal perdió la suya por un fallo al
      // ponerla, no se echa a nadie: el lado nativo la sigue teniendo y la vuelve a pasar.
      if (salidaPedida) return void acciones.current.onSesionCerrada();
      acciones.current.sesionNativa().then((json) => { if (!json) acciones.current.onSesionCerrada(); }, () => {});
    });
    return () => {
      supabase_.auth.signOut = salirOriginal;
      data.subscription.unsubscribe();
    };
  }, []);

  // Puente con el móvil: lo que en la web hace el navegador, aquí lo hace la app.
  useEffect(() => {
    window.__vlAbrirWeb = (url) => {
      if (url.startsWith('/') && esDeLaApp(url) && navegarDentro) navegarDentro(url);
      else acciones.current.abrirWeb(absoluta(url));
    };
    const alPulsar = (e: MouseEvent) => {
      const a = (e.target as Element | null)?.closest?.('a[href]');
      if (!a || e.defaultPrevented) return; // los <Link> del router ya se han gestionado
      const href = a.getAttribute('href') ?? '';
      if (EXTERNO.test(href)) {
        e.preventDefault();
        acciones.current.abrirExterno(href);
      } else if (href.startsWith('/')) {
        e.preventDefault();
        if (esDeLaApp(href) && navegarDentro) navegarDentro(href);
        else acciones.current.abrirWeb(absoluta(href));
      }
    };
    document.addEventListener('click', alPulsar);
    // En desarrollo, para ver la imagen de compartir sin móvil: await window.__vlImagenCita('«…»\nAutor').
    if (process.env.NODE_ENV !== 'production') (window as unknown as Record<string, unknown>).__vlImagenCita = imagenDeCita;
    // La web llama a su API con rutas relativas (`/api/magna/…`, `/api/pago/…`); aquí no hay ese servidor.
    // La API admite cualquier origen (CORS *) para GET y POST, y la sesión va en la cabecera Authorization.
    // PUT y DELETE no pasan su CORS: en el móvil los hace el lado nativo, que no tiene esa restricción.
    const fetchOriginal = window.fetch.bind(window);
    const aLaApi = async (ruta: string, init?: RequestInit): Promise<Response> => {
      const metodo = init?.method ?? 'GET';
      const cuerpo = init?.body;
      if (!IS_DOM || !POR_LA_APP.test(metodo) || (cuerpo != null && typeof cuerpo !== 'string')) return fetchOriginal(`${SITIO}${ruta}`, init);
      const cabeceras: Record<string, string> = {};
      new Headers(init?.headers).forEach((valor, nombre) => { cabeceras[nombre] = valor; });
      const r = await acciones.current.api({ metodo: metodo.toUpperCase(), ruta, cabeceras, cuerpo: cuerpo ?? undefined });
      if (!(r.status >= 200 && r.status <= 599)) throw new TypeError('Sin conexión');
      return new Response([204, 205, 304].includes(r.status) ? null : r.cuerpo, { status: r.status, headers: { 'Content-Type': 'application/json' } });
    };
    window.fetch = (async (entrada: RequestInfo | URL, init?: RequestInit) => {
      if (typeof entrada !== 'string' || !entrada.startsWith('/api/')) return fetchOriginal(entrada, init);
      const res = await aLaApi(entrada, init);
      if (res.status !== 403 || !entrada.startsWith('/api/magna/')) return res;
      // Magna necesita el año de nacimiento y la cuenta no lo tiene: se pide y se repite la llamada.
      const motivo = await res.clone().json().then((j) => j?.error, () => null);
      if (motivo !== 'edad_desconocida') return res;
      const pedida = /^\/api\/magna\/(diaria|sesion)(\/|$)/.test(entrada) || POR_LA_APP.test(init?.method ?? '');
      if ((anioAplazado && !pedida) || /\/bienvenida/.test(window.__vlRuta?.() ?? '')) return res;
      const guardado = await pedirAnioDeNacimiento();
      anioAplazado = !guardado;
      return guardado ? aLaApi(entrada, init) : res;
    }) as typeof window.fetch;
    if (IS_DOM) {
      window.open = ((url?: string | URL) => {
        if (url) acciones.current.abrirExterno(String(url));
        return null;
      }) as typeof window.open;
      Object.defineProperty(navigator, 'clipboard', {
        configurable: true,
        value: { writeText: (texto: string) => acciones.current.copiar(String(texto)) },
      });
      Object.defineProperty(navigator, 'share', {
        configurable: true,
        value: (datos: ShareData) => compartirDesdePortal(datos, acciones.current),
      });
      Object.defineProperty(navigator, 'canShare', { configurable: true, value: () => true });
    }
    // Modo claro u oscuro (clase vl-oscuro en <html>, ver app/modoOscuro.js): el lado nativo pone a juego el fondo
    // y la barra de estado.
    let tema = '';
    const avisarTema = () => {
      const ahora = document.documentElement.classList.contains('vl-oscuro') ? 'oscuro' : 'claro';
      if (ahora !== tema) acciones.current.onTema((tema = ahora));
    };
    avisarTema();
    const observador = new MutationObserver(avisarTema);
    observador.observe(document.documentElement, { attributes: true, attributeFilter: ['class'] });
    return () => {
      observador.disconnect();
      document.removeEventListener('click', alPulsar);
      window.fetch = fetchOriginal;
    };
  }, []);

  // El teclado: el lado nativo encoge la vista web hasta su borde (app/portal.tsx), así que aquí no hay que
  // descontar su alto (--vl-teclado y window.__vlTeclado se quedan en 0); solo se marca que está fuera, para
  // esconder el menú (portal/puente.ts).
  const conTeclado = (props.teclado ?? 0) > 0;
  useEffect(() => {
    window.__vlTeclado = () => 0;
    document.documentElement.style.setProperty('--vl-teclado', '0px');
    document.documentElement.classList.toggle('vl-con-teclado', conTeclado);
    window.dispatchEvent(new Event('vl-teclado'));
  }, [conTeclado]);

  // Hoja de reflexión: al escribir al final del último tramo, los botones (que van justo después del texto) se
  // mantienen a la vista por encima del teclado; la página sube con lo escrito.
  useEffect(() => {
    const alEscribir = (e: Event) => {
      const campo = e.target as HTMLTextAreaElement | null;
      if (!campo?.classList?.contains('vl-hoja')) return;
      const tramos = document.querySelectorAll('textarea.vl-hoja');
      if (tramos[tramos.length - 1] !== campo || campo.selectionEnd < campo.value.length) return;
      requestAnimationFrame(() => document.querySelector('[data-guia="hoja-botones"]')?.scrollIntoView({ block: 'nearest' }));
    };
    document.addEventListener('input', alEscribir);
    return () => document.removeEventListener('input', alEscribir);
  }, []);

  const arriba = props.margenes?.arriba;
  const abajo = props.margenes?.abajo;
  useEffect(() => {
    if (arriba === undefined || abajo === undefined) return;
    document.documentElement.style.setProperty('--vl-st', arriba + 'px');
    document.documentElement.style.setProperty('--vl-sb', abajo + 'px');
    document.documentElement.classList.add('vl-android');
  }, [arriba, abajo]);

  if (!lista) return <Cargando />;

  // Primera pantalla: la del aviso tocado, la de antes de recargar o la portada en el idioma de la cuenta.
  const idioma = IDIOMAS.find((i) => i === props.idioma) ?? idiomaAlCargar;
  const inicio = props.ir?.ruta ?? (rutaAlCargar.startsWith(`/${idioma}/`) ? rutaAlCargar : `/${idioma}/app`);
  return (
    <MemoryRouter initialEntries={[inicio]}>
      <I18nProvider>
        <Rutas ir={props.ir ?? null} atras={props.atras ?? 0} acciones={acciones} />
        <DatoQueFalta />
      </I18nProvider>
    </MemoryRouter>
  );
}

function Rutas({ ir, atras, acciones }: { ir: Props['ir']; atras: number; acciones: MutableRefObject<Props> }) {
  const { pathname, search, key } = useLocation();
  const navigate = useNavigate();
  // «Atrás» de Android: a la pantalla anterior; si no la hay (se abrió aquí), a Hoy.
  const dondeEstoy = useRef({ pathname, key });
  useEffect(() => { dondeEstoy.current = { pathname, key }; }, [pathname, key]);
  useEffect(() => {
    if (!atras) return;
    if (dondeEstoy.current.key !== 'default') navigate(-1);
    else navigate('/' + dondeEstoy.current.pathname.split('/')[1] + '/app', { replace: true });
  }, [atras, navigate]);

  ponerRuta(pathname, search); // antes de pintar: el código de la web lee de aquí el idioma
  useEffect(() => {
    navegarDentro = (ruta) => navigate(ruta);
    return () => { navegarDentro = null; };
  }, [navigate]);
  useEffect(() => {
    acciones.current.onRuta(pathname + search);
    recordarRuta(pathname + search);
    const idioma = pathname.split('/')[1];
    if (!IDIOMAS.includes(idioma as (typeof IDIOMAS)[number])) return;
    acciones.current.onIdioma(idioma);
    if (idioma !== idiomaAlCargar) {
      // Otro idioma que el del código cargado (pasa al elegir idioma por primera vez): se recarga UNA vez, ya en
      // ese idioma y en la misma pantalla. Si tras recargar sigue sin coincidir, es que no se conserva: no se insiste.
      recordarIdioma(idioma);
      if (yaRecargadoPara(idioma)) return;
      window.location.reload();
    }
  }, [pathname, search, acciones]);

  useEffect(() => deslizarEntrePestanas(), []);

  const ultima = useRef(ir?.n);
  useEffect(() => {
    if (!ir || ir.n === ultima.current) return;
    ultima.current = ir.n;
    navigate(ir.ruta);
  }, [ir, navigate]);

  return (
    <Routes>
      {/* Igual que el bloque «Portal /app» de src/App.jsx en la web, en los cuatro idiomas. */}
      {IDIOMAS.map((idioma) => (
        <Route key={idioma} path={`/${idioma}/app`} element={<PortalGuard />}>
          <Route path="bienvenida" element={<Bienvenida />} />
          <Route index element={<HoyNuevo />} />
          <Route path="camino" element={<HistorialReflexiones />} />
          {/* «Tu plan» ya no es una página: el ciclo, los hábitos y el entorno van arriba de Camino. */}
          <Route path="camino/plan" element={<Navigate to="../camino" replace />} />
          <Route path="camino/dia/:fecha" element={<DiaCamino />} />
          <Route path="formacion" element={<Formacion />} />
          <Route path="formacion/:cursoId" element={<ConAccesoAlCurso><Modulo /></ConAccesoAlCurso>} />
          <Route path="caracter" element={<ResultadoCaracter />} />
          <Route path="personas" element={<Personas />} />
          <Route path="personas/:personaId" element={<Personas />} />
          <Route path="perfil" element={<Perfil />} />
          <Route path="horarios" element={<Horarios />} />
          <Route path="mision" element={<Mision />} />
          <Route path="mision/sesion" element={<Navigate to="../reflexion/mision" replace />} />
          <Route path="reflexion/diaria" element={<ReflexionDiaria />} />
          <Route path="reflexion/virtud/:virtud" element={<ReflexionVirtud />} />
          <Route path="reflexion/mision" element={<ReflexionMision />} />
          <Route path="reflexion/libre" element={<ReflexionLibre />} />
          <Route path="citas" element={<Citas />} />
          <Route path="citas/:virtud" element={<Citas />} />
          <Route path="mi-perfil" element={<PerfilFormacion />} />
          <Route path="colaboradores" element={<Colaboradores />} />
          <Route path="colaborar" element={<Colaborar />} />
          <Route path="organizacion" element={<Organizacion />} />
          <Route path="pago" element={<PagoApp />} />
        </Route>
      ))}
      {BienvenidaPrueba && IDIOMAS.map((idioma) => (
        <Route key={`prueba-${idioma}`} path={`/${idioma}/bienvenida-prueba`} element={<BienvenidaPrueba />} />
      ))}
      {/* Los tests, dentro de la app, en la dirección de cada idioma. */}
      {IDIOMAS.flatMap((idioma) => TESTS.map(({ id, Pagina }) => (
        <Route key={`${id}-${idioma}`} path={rutaTest(id, idioma)} element={<PaginaTest><Pagina /></PaginaTest>} />
      )))}
      <Route path="*" element={<FueraDelPortal acciones={acciones} />} />
    </Routes>
  );
}

// «Compartir» del portal en el móvil:
//  - con archivos (el certificado): se pasan al lado nativo y se comparten como archivo;
//  - desde Citas (una cita, un reto o una pregunta): se comparte una imagen con el texto y la marca
//    («Magna — by Virtuous Leadership», www.virtuousleadership.com), ver imagenCita.ts;
//  - lo demás (invitaciones, enlaces): texto, como siempre.
async function compartirDesdePortal(datos: ShareData, acciones: Props) {
  const texto = [datos?.text, datos?.url].filter(Boolean).join('\n');
  const archivo = datos?.files?.[0];
  if (archivo) {
    const base64 = await new Promise<string>((resolve, reject) => {
      const lector = new FileReader();
      lector.onload = () => resolve(String(lector.result).split(',')[1] ?? '');
      lector.onerror = () => reject(lector.error);
      lector.readAsDataURL(archivo);
    });
    return acciones.compartirArchivo({ nombre: archivo.name || 'virtuous-leadership', tipo: archivo.type || 'application/octet-stream', base64, texto });
  }
  if (!datos?.url && datos?.text && /^\/[a-z]{2}\/app\/citas(\/|$)/.test(window.__vlRuta?.() ?? '')) {
    try {
      const base64 = await imagenDeCita(datos.text);
      if (base64) return acciones.compartirArchivo({ nombre: 'magna-virtuous-leadership.jpg', tipo: 'image/jpeg', base64, texto });
    } catch {
      /* si la imagen no se puede hacer, se comparte el texto */
    }
  }
  return acciones.compartir(texto);
}

// Enlaces del portal a páginas públicas de la web (tests, resultados…): se abren en el navegador
// del móvil y el portal vuelve a la pantalla de la que se salió.
function FueraDelPortal({ acciones }: { acciones: MutableRefObject<Props> }) {
  const { pathname, search, hash, key } = useLocation();
  const navigate = useNavigate();
  // Un test escrito sin idioma o con el nombre de otro idioma (`/tests/caracter`, `/en/tests/corazon-libre`):
  // a su dirección en el idioma del portal, dentro de la app.
  const test = testDe(pathname);
  useEffect(() => {
    if (test) {
      const idioma = IDIOMAS.find((i) => i === pathname.split('/')[1]) ?? idiomaAlCargar;
      navigate(rutaTest(test, idioma) + search + hash, { replace: true });
      return;
    }
    acciones.current.abrirWeb(absoluta(pathname + search + hash));
    if (key === 'default') navigate(`/${idiomaAlCargar}/app`, { replace: true });
    else navigate(-1);
  }, [pathname, search, hash, key, navigate, acciones, test]);
  return <Cargando />;
}

// Pasar de una pestaña del menú a la de al lado arrastrando la pantalla con el dedo, como en una app nativa: la
// pantalla sigue al dedo desde el primer momento; al soltar, si se ha arrastrado lo bastante (o con un gesto
// rápido) sale por ese lado y la siguiente entra por el otro; si no, vuelve a su sitio. En el borde (no hay más
// pestañas hacia ese lado) cede un poco y vuelve.
// No se mete donde el gesto ya significa otra cosa: una fila que se desliza (pestañas de Mi cuenta, rasgos…), las
// citas (el dedo en horizontal cambia el fondo), un campo de texto, una ventana abierta o con el teclado fuera.
function deslizarEntrePestanas(): () => void {
  type Gesto = { x: number; y: number; t: number; el: HTMLElement; fijado: boolean; dx: number; ux: number; ut: number; v: number };
  let gesto: Gesto | null = null;
  let ocupada = false; // hay un cambio de pestaña en marcha
  const SUAVE = 'cubic-bezier(0.22, 0.8, 0.24, 1)';
  const ocupado = (el: Element | null): boolean => {
    for (let e = el; e && e !== document.body; e = e.parentElement) {
      if (e.matches('input, textarea, select, [contenteditable], .vl-reel, [role="dialog"], [role="slider"], iframe, video')) return true;
      if (e.scrollWidth > e.clientWidth + 4 && /(auto|scroll)/.test(getComputedStyle(e).overflowX)) return true;
    }
    return false;
  };
  const pagina = () => document.querySelector<HTMLElement>('#root .vl-app .vl-main');
  const pestanas = () => Array.from(document.querySelectorAll<HTMLElement>('#root .vl-app nav [data-tab]')).filter((p) => p.getClientRects().length > 0);
  /** La pestaña a la que lleva arrastrar hacia ese lado (dx < 0: la siguiente), o null si no hay. */
  const destino = (dx: number): HTMLElement | null => {
    const todas = pestanas();
    const actual = todas.findIndex((p) => p.getAttribute('aria-current') === 'page');
    if (actual < 0) return null;
    const paso = dx < 0 ? 1 : -1;
    let i = actual + paso;
    while (todas[i] && todas[i].tagName !== 'A') i += paso; // las que aún no están disponibles se saltan
    return todas[i] ?? null;
  };
  const soltar = (el: HTMLElement) => { el.style.transform = ''; el.style.opacity = ''; el.style.willChange = ''; };
  const colocar = (g: Gesto) => {
    const ancho = window.innerWidth;
    const x = destino(g.dx) ? g.dx : g.dx * 0.22; // sin pestaña a ese lado: cede poco
    g.el.style.transform = `translate3d(${x}px, 0, 0)`;
    g.el.style.opacity = String(1 - Math.min(Math.abs(x) / ancho, 1) * 0.55);
  };

  const alTocar = (e: TouchEvent) => {
    gesto = null;
    if (ocupada || e.touches.length !== 1 || window.innerWidth >= 768) return;
    if (document.documentElement.classList.contains('vl-con-teclado') || document.querySelector('[role="dialog"], .vl-dato')) return;
    const el = pagina();
    if (!el || !pestanas().length || ocupado(e.target as Element | null)) return;
    // Un toque en el menú es un toque: si el dedo se mueve un poco de lado al pulsar un icono (pasa a menudo en
    // Android), aquí se tomaba por un arrastre y el icono no respondía (beta, dic-2026).
    if ((e.target as Element | null)?.closest?.('nav')) return;
    const { clientX: x, clientY: y } = e.touches[0];
    gesto = { x, y, t: performance.now(), el, fijado: false, dx: 0, ux: x, ut: performance.now(), v: 0 };
  };
  const alMover = (e: TouchEvent) => {
    const g = gesto;
    if (!g) return;
    const { clientX, clientY } = e.touches[0];
    const dx = clientX - g.x;
    const dy = clientY - g.y;
    if (!g.fijado) {
      if (Math.abs(dx) < 12 && Math.abs(dy) < 12) return;
      // Más vertical que horizontal (o la página ya se está desplazando): es un scroll, no un cambio de pestaña.
      if (Math.abs(dx) < Math.abs(dy) * 1.2 || !e.cancelable) { gesto = null; return; }
      g.fijado = true;
      g.x = clientX; // el arrastre empieza aquí: la pantalla no da un salto al fijarse el gesto
      g.el.style.willChange = 'transform, opacity';
    }
    if (e.cancelable) e.preventDefault(); // la página no se mueve en vertical mientras se arrastra de lado
    const ahora = performance.now();
    if (ahora - g.ut > 0) g.v = 0.7 * ((clientX - g.ux) / (ahora - g.ut)) + 0.3 * g.v; // px/ms, suavizada
    g.ux = clientX;
    g.ut = ahora;
    g.dx = clientX - g.x;
    colocar(g);
  };
  const alSoltar = () => {
    const g = gesto;
    gesto = null;
    if (!g || !g.fijado) return;
    const ancho = window.innerWidth;
    const hacia = destino(g.dx);
    const parado = performance.now() - g.ut > 90; // soltó tras quedarse quieto: no cuenta la velocidad
    const rapido = !parado && Math.abs(g.v) > 0.35 && Math.sign(g.v) === Math.sign(g.dx) && Math.abs(g.dx) > 24;
    if (!hacia || !(Math.abs(g.dx) > ancho * 0.3 || rapido)) {
      // Vuelve a su sitio.
      g.el.animate([{ transform: g.el.style.transform, opacity: g.el.style.opacity }, { transform: 'translate3d(0, 0, 0)', opacity: 1 }], { duration: 260, easing: SUAVE });
      soltar(g.el);
      return;
    }
    // Sale por el lado hacia el que se arrastra; la pestaña nueva entra por el contrario.
    ocupada = true;
    // Por si la animación no avisa de que ha terminado (vistas web antiguas): que no se quede bloqueado.
    setTimeout(() => { if (ocupada) { ocupada = false; soltar(g.el); } }, 1500);
    const lado = g.dx < 0 ? -1 : 1;
    const resto = Math.max(0, ancho * 0.55 - Math.abs(g.dx));
    const salida = g.el.animate(
      [{ transform: g.el.style.transform, opacity: g.el.style.opacity }, { transform: `translate3d(${lado * ancho * 0.55}px, 0, 0)`, opacity: 0 }],
      { duration: Math.max(90, Math.min(200, resto / Math.max(Math.abs(g.v), 0.9))), easing: 'ease-out', fill: 'forwards' },
    );
    const entrar = () => {
      hacia.click();
      let intentos = 0;
      const esperar = () => {
        const nueva = pagina();
        if ((!nueva || nueva === g.el) && intentos++ < 30) { requestAnimationFrame(esperar); return; }
        salida.cancel();
        soltar(g.el);
        ocupada = false;
        if (!nueva) return;
        window.scrollTo(0, 0);
        nueva.animate([{ transform: `translate3d(${-lado * ancho * 0.32}px, 0, 0)`, opacity: 0 }, { transform: 'translate3d(0, 0, 0)', opacity: 1 }], { duration: 300, easing: SUAVE });
      };
      requestAnimationFrame(esperar);
    };
    salida.onfinish = entrar;
    salida.oncancel = () => { ocupada = false; };
  };
  const cancelar = () => {
    const g = gesto;
    gesto = null;
    if (g?.fijado) soltar(g.el);
  };
  // Una fila de pestañas que se desliza (Mi cuenta): la que se toca queda a la vista, centrada.
  const alPulsar = (e: MouseEvent) => {
    const pestana = (e.target as Element | null)?.closest?.('.vl-app [style*="overflow-x: auto"][style*="border-bottom: 2px solid"] > *');
    const fila = pestana?.parentElement;
    if (pestana instanceof HTMLElement && fila) {
      // Solo se mueve la fila (nunca la página) y solo lo justo para dejarla centrada.
      const a = pestana.getBoundingClientRect();
      const b = fila.getBoundingClientRect();
      fila.scrollTo({ left: fila.scrollLeft + a.left - b.left - (b.width - a.width) / 2, behavior: 'smooth' });
    }
    // Tocar la pestaña del menú en la que ya se está sube al principio de la página (como en las apps nativas).
    const enMenu = (e.target as Element | null)?.closest?.('#root .vl-app nav [data-tab][aria-current="page"]');
    if (enMenu && window.scrollY > 0) window.scrollTo({ top: 0, behavior: 'smooth' });
  };
  document.addEventListener('touchstart', alTocar, { passive: true });
  document.addEventListener('touchmove', alMover, { passive: false });
  document.addEventListener('touchend', alSoltar, { passive: true });
  document.addEventListener('touchcancel', cancelar, { passive: true });
  document.addEventListener('click', alPulsar);
  return () => {
    document.removeEventListener('touchstart', alTocar);
    document.removeEventListener('touchmove', alMover);
    document.removeEventListener('touchend', alSoltar);
    document.removeEventListener('touchcancel', cancelar);
    document.removeEventListener('click', alPulsar);
  };
}

// Marco de un test dentro de la app: deja sitio a la barra de estado y a la de inicio, y pone arriba un botón
// para salir (en la web, el test va en una página aparte con la cabecera del sitio).
function PaginaTest({ children }: { children: ReactNode }) {
  const t = useT().t as unknown as (clave: string) => string;
  const { key } = useLocation();
  const navigate = useNavigate();
  useModoOscuro(); // mismo aspecto (claro u oscuro) que el resto de la app
  useEffect(() => { window.scrollTo(0, 0); }, []);
  const salir = () => (key === 'default' ? navigate(`/${idiomaAlCargar}/app`, { replace: true }) : navigate(-1));
  return (
    <div className="vl-app vl-test">
      <style>{CSS_OSCURO}</style>
      <button type="button" className="vl-test-salir" onClick={salir} aria-label={String(t('portal.reflexion.cerrar'))}>
        <svg viewBox="0 0 24 24" width="20" height="20" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" aria-hidden><path d="M6 6l12 12M18 6L6 18" /></svg>
      </button>
      {children}
    </div>
  );
}
