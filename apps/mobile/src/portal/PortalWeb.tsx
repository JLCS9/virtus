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
//    Lo que sale del portal (tests, páginas públicas) se abre en el navegador del móvil.
//  - Llamadas a la API de la web con ruta relativa (`/api/…`: Magna, pagos…) van a virtuousleadership.com.
//  - Enlaces externos, WhatsApp, correo, «copiar» y «compartir» van a las funciones nativas.
//  - Avisa al lado nativo de cada cambio de pantalla (para reprogramar las notificaciones) y de
//    cuando se cierra la sesión.
//  - Idioma: el de la cuenta (profiles.locale), que decide el guardia de la web (PortalGuard) con la ruta
//    /<idioma>/app. Si cambia, se recarga una vez para que los datos calculados al cargar (retos, citas…)
//    nazcan en ese idioma, y se avisa al lado nativo (notificaciones y pantallas nativas).
// Este import va primero: deja la ruta lista antes de que se cargue el código de la web.
import { idiomaAlCargar, ponerRuta, recordarRuta, rutaAlCargar } from './puente';
import { useEffect, useRef, useState, type MutableRefObject } from 'react';
import { MemoryRouter, Navigate, Route, Routes, useLocation, useNavigate } from 'react-router-dom';
import { IS_DOM } from 'expo/dom';
import type { DOMProps } from 'expo/dom';

import { SITIO, type SesionPortal } from './constantes';
import { imagenDeCita } from './imagenCita';
import { I18nProvider } from '../web/i18n';
import { supabase } from '../web/account/supabase';
import { recordarIdioma } from '../web/app-i18n/idioma.js';
import PortalGuard from '../web/app/PortalGuard';
import { Cargando } from '../web/app/AppShell';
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
  abrirWeb: (url: string) => Promise<void>;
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

const IDIOMAS = ['es', 'en', 'fr', 'ru'] as const;

const absoluta = (url: string) => (/^https?:/i.test(url) ? url : `${SITIO}${url.startsWith('/') ? '' : '/'}${url}`);
const EXTERNO = /^(https?:|mailto:|tel:|whatsapp:|sms:)/i;

export default function PortalWeb(props: Props) {
  const acciones = useRef(props);
  useEffect(() => {
    acciones.current = props;
  });
  const [lista, setLista] = useState(false);

  // La sesión nativa pasa al cliente del portal (sin guardarla ni renovarla aquí: ver account/supabase.js).
  const { access_token, refresh_token } = props.sesion;
  useEffect(() => {
    if (!supabase) return;
    let vivo = true;
    supabase.auth.setSession({ access_token, refresh_token }).finally(() => {
      if (vivo) setLista(true);
    });
    return () => {
      vivo = false;
    };
  }, [access_token, refresh_token]);

  // «Salir» o «Borrar cuenta» dentro del portal cierran también la sesión nativa.
  useEffect(() => {
    if (!supabase) return undefined;
    const { data } = supabase.auth.onAuthStateChange((evento) => {
      if (evento === 'SIGNED_OUT') acciones.current.onSesionCerrada();
    });
    return () => data.subscription.unsubscribe();
  }, []);

  // Puente con el móvil: lo que en la web hace el navegador, aquí lo hace la app.
  useEffect(() => {
    window.__vlAbrirWeb = (url) => {
      acciones.current.abrirWeb(absoluta(url));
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
        acciones.current.abrirWeb(absoluta(href));
      }
    };
    document.addEventListener('click', alPulsar);
    // En desarrollo, para ver la imagen de compartir sin móvil: await window.__vlImagenCita('«…»\nAutor').
    if (process.env.NODE_ENV !== 'production') (window as unknown as Record<string, unknown>).__vlImagenCita = imagenDeCita;
    // La web llama a su API con rutas relativas (`/api/magna/…`, `/api/pago/…`); aquí no hay ese servidor.
    // La API admite cualquier origen (CORS *) y la sesión va en la cabecera Authorization.
    const fetchOriginal = window.fetch.bind(window);
    window.fetch = ((entrada: RequestInfo | URL, init?: RequestInit) =>
      fetchOriginal(typeof entrada === 'string' && entrada.startsWith('/api/') ? `${SITIO}${entrada}` : entrada, init)) as typeof window.fetch;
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

  if (!lista) return <Cargando />;

  // Primera pantalla: la del aviso tocado, la de antes de recargar o la portada en el idioma de la cuenta.
  const idioma = IDIOMAS.find((i) => i === props.idioma) ?? idiomaAlCargar;
  const inicio = props.ir?.ruta ?? (rutaAlCargar.startsWith(`/${idioma}/`) ? rutaAlCargar : `/${idioma}/app`);
  return (
    <MemoryRouter initialEntries={[inicio]}>
      <I18nProvider>
        <Rutas ir={props.ir ?? null} acciones={acciones} />
      </I18nProvider>
    </MemoryRouter>
  );
}

function Rutas({ ir, acciones }: { ir: Props['ir']; acciones: MutableRefObject<Props> }) {
  const { pathname, search } = useLocation();
  const navigate = useNavigate();

  ponerRuta(pathname); // antes de pintar: el código de la web lee de aquí el idioma
  useEffect(() => {
    acciones.current.onRuta(pathname + search);
    recordarRuta(pathname + search);
    const idioma = pathname.split('/')[1];
    if (!IDIOMAS.includes(idioma as (typeof IDIOMAS)[number])) return;
    acciones.current.onIdioma(idioma);
    if (idioma !== idiomaAlCargar) {
      // Otro idioma que el del código cargado: se recarga una vez, ya en ese idioma y en la misma pantalla.
      recordarIdioma(idioma);
      window.location.reload();
    }
  }, [pathname, search, acciones]);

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
  useEffect(() => {
    acciones.current.abrirWeb(absoluta(pathname + search + hash));
    if (key === 'default') navigate(`/${idiomaAlCargar}/app`, { replace: true });
    else navigate(-1);
  }, [pathname, search, hash, key, navigate, acciones]);
  return <Cargando />;
}
