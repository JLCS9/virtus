import { __tx, __txp } from '../app-i18n/frases.js';
import { Suspense, useEffect, useRef, useState } from 'react';
import { Navigate, Outlet, useLocation } from 'react-router-dom';
import Recorrido from './hoy/GuiaPrimerUso';
import { LocalLink as Link, useLocalPath, useT } from '../i18n';
import { supabase } from '../account/supabase';
import { fetchFirstName } from '../account/account';
import { olvidarAcceso } from '../account/useAcceso';
import { olvidarDatos } from '../account/useDatos';
import { olvidarCatalogo } from '../formacion/useFormacion';
import logoUrl from '../assets/logo-1.png';
import { NAVY, BEIGE, MUTED, FONT_SLAB, FONT_BODY, GOLD_REF } from './tokens';
import { eyebrow, fechaLarga } from './tokens';
import { EsqueletoPagina, Carga } from './Esqueleto';
import { cargarFuentesPortal } from './fuentes';
import { IconoHoy, IconoCitas, IconoCamino, IconoFormacion, IconoColaborador, IconoOrganizacion, IconoPerfil } from './Iconos';
import { escenarioDe } from '../lib/escenarios.js';
import { esColaborador, esDeOrganizacion } from './colaboradores/acceso';
import { useLlaves } from '../account/useLlaves';
import { FotoPerfil, useFotoPerfil } from './perfil/FotoPerfil';
import { partesPermitidas, parteDeRuta } from '../lib/accesos.js';
import { CSS_OSCURO, useModoOscuro } from './modoOscuro';
import { demoDe, volverAMiCuenta } from '../account/cuentasDemo';
import { CarritoCabecera } from '../formacion/compraEnApp';
import VentanaChatVL, { BotonAyuda } from './ChatVL';
import { registrar } from '../account/eventos';
import { pantallaDeRuta, segundosDeTramo } from '../lib/eventosApp.js';

// Cada pestaña sale solo con su llave de acceso (lib/accesos.js): Camino y Hoy con 'app', Formación con 'formacion'.
const PESTANAS = [
{ ruta: '/app/camino', clave: 'camino', etiqueta: __tx("Camino"), Icono: IconoCamino, parte: 'app' },
{ ruta: '/app', clave: 'hoy', etiqueta: __tx("Hoy"), Icono: IconoHoy, parte: 'app' },
// Citas, retos y preguntas de las seis virtudes mezcladas (app/citas/Citas.jsx); se abre a pantalla completa.
{ ruta: '/app/citas', clave: 'citas', etiqueta: __tx("Citas"), Icono: IconoCitas, parte: 'app' },
{ ruta: '/app/formacion', clave: 'formacion', etiqueta: __tx("Formación"), Icono: IconoFormacion, parte: 'formacion' }];


// 4.ª pestaña, solo para colaboradores (amigo, embajador, formador, director): su panel.
const PESTANA_COLABORADOR = { ruta: '/app/colaboradores', clave: 'colaborador', etiqueta: __tx("Colaborador"), Icono: IconoColaborador };
// Otra, para quien dirige una organización o un centro, o lleva uno de sus grupos: su panel de organización.
const PESTANA_ORGANIZACION = { ruta: '/app/organizacion', clave: 'organizacion', etiqueta: __tx("Organización"), Icono: IconoOrganizacion };
// Escenario «solo formación» (sin app; lib/escenarios.js): junto a Formación, «Mi perfil» con sus tests y su entorno.
// Con la app no sale (sus tests y su entorno ya están en Camino).
const PESTANA_MI_PERFIL = { ruta: '/app/mi-perfil', clave: 'mi_perfil', etiqueta: __tx("Mi perfil"), Icono: IconoPerfil };
// La barra enseña siempre las tres pestañas principales (Álvaro, 2-dic), según lo comprado:
//   · solo la app → Formación NO sale (Álvaro, 6-dic; lib/escenarios.js) y /app/formacion lleva a Hoy;
//   · solo la formación → Camino y Hoy salen apagados y al tocarlos dicen «Próximamente» (la app Virtus).
const pestanasDe = (productos) => {
  const partes = partesPermitidas(productos);
  const sinFormacion = escenarioDe(productos)?.tieneFormacion === false;
  return [
  ...PESTANAS.filter((p) => !(sinFormacion && p.parte === 'formacion')).map((p) => p.parte === 'app' && !partes.app ? { ...p, bloqueada: true } : p),
  ...(escenarioDe(productos)?.soloFormacion ? [PESTANA_MI_PERFIL] : []),
  ...(esColaborador(productos) ? [PESTANA_COLABORADOR] : []), ...(esDeOrganizacion(productos) ? [PESTANA_ORGANIZACION] : [])];

};

function indicePestana(pestanas, pathname, lp) {
  return pestanas.findIndex(({ ruta, bloqueada }) => !bloqueada && pathname === lp(ruta));
}

// Lo que la página reserva abajo para la barra de navegación, para que lo último de la página no quede detrás de ella.
// (Hasta el 30-nov la barra iba sobre una franja opaca del color del fondo; se quitó porque tapaba botones.)
export const HUECO_BARRA = 96;

// La racha (días seguidos con reto) ya no se enseña en la cabecera: decisión de producto del 5-12-2026, sin
// rachas ni contadores (su cálculo se retiró del todo en dic-2026).

export default function AppShell({ user }) {
  const lp = useLocalPath();
  const { t, lang } = useT();
  const { pathname } = useLocation();
  // Medición de la beta: una visita al día (la tabla ignora las repetidas del mismo día). `pantalla` = la parte de la
  // ruta tras /app (hoy, camino, formacion…), sin ids.
  useEffect(() => {
    if (!user?.id) return;
    const parte = pathname.split('/app')[1]?.split('/').filter(Boolean)[0] ?? 'hoy';
    registrar('app_visita', { pantalla: /^[a-z-]{1,30}$/.test(parte) ? parte : 'otra' });
  }, [user?.id]); // eslint-disable-line react-hooks/exhaustive-deps
  // Cada pantalla que se abre (app_pantalla), con un nombre fijo y sin ids.
  useEffect(() => {
    if (!user?.id) return;
    const pantalla = pantallaDeRuta(pathname);
    if (pantalla) registrar('app_pantalla', { pantalla });
  }, [user?.id, pathname]);
  // Tiempo en la App (app_sesion): un tramo de 60 s mientras está visible y el resto al ocultarse. La BD los suma.
  useEffect(() => {
    if (!user?.id || typeof document === 'undefined') return undefined;
    let desde = document.visibilityState === 'visible' ? Date.now() : null;
    const tramo = () => {
      if (desde === null) return;
      const ahora = Date.now();
      const segundos = segundosDeTramo(desde, ahora);
      desde = ahora;
      if (segundos) registrar('app_sesion', { segundos });
    };
    const reloj = setInterval(() => {if (document.visibilityState === 'visible') tramo();}, 60000);
    const cambio = () => {
      if (document.visibilityState === 'visible') desde = Date.now();else
      {tramo();desde = null;}
    };
    document.addEventListener('visibilitychange', cambio);
    return () => {clearInterval(reloj);document.removeEventListener('visibilitychange', cambio);tramo();};
  }, [user?.id]);
  const [nombre, setNombre] = useState('');
  // El onboarding va limpio: sin cabecera ni burbuja de navegación.
  const enBienvenida = pathname === lp('/app/bienvenida');
  // Pantallas sin marco (ni cabecera ni barra inferior): la bienvenida y la hoja de reflexión, que ocupa toda la pantalla.
  const sinMarco = enBienvenida || pathname.startsWith(lp('/app/reflexion')) || pathname.startsWith(lp('/app/camino/dia')) || pathname.startsWith(lp('/app/citas'));

  // Modo oscuro (Mi cuenta → Configuración): ver ./modoOscuro.js.
  useModoOscuro();

  // Tipografías del portal (ver ./fuentes.js).
  useEffect(() => {cargarFuentesPortal();}, []);

  // Al cambiar de pantalla se vuelve arriba al instante (el scroll suave es solo para moverse por la página).
  useEffect(() => {window.scrollTo({ top: 0, left: 0, behavior: 'instant' });}, [pathname]);

  // Se precarga el código de las demás pestañas cuando el navegador está libre: así cambiar de una a otra
  // es inmediato, sin esperar a que baje cada trozo.
  useEffect(() => {
    const precargar = () => {import('./hoy/HoyNuevo');import('./reflexion/Historial');import('../formacion/Formacion');import('./Perfil');};
    const id = window.requestIdleCallback ? window.requestIdleCallback(precargar, { timeout: 2500 }) : window.setTimeout(precargar, 1200);
    return () => {if (window.cancelIdleCallback) window.cancelIdleCallback(id);else window.clearTimeout(id);};
  }, []);

  useEffect(() => {
    let vivo = true;
    fetchFirstName(user).then((n) => {if (vivo) setNombre(n);}).catch(() => {});
    return () => {vivo = false;};
  }, [user]);

  // Llaves de acceso: si se entra (o se vuelve) a una parte que la cuenta no tiene, a la primera que sí tenga.
  const { productos, listo: llavesListas } = useLlaves(user?.id ?? null);
  const { datos: fotoPerfil } = useFotoPerfil(user?.id ?? null);
  const parte = parteDeRuta(pathname.replace(/^\/[a-z]{2}(?=\/)/, ''));
  const partes = partesPermitidas(productos);
  // El asistente («?» en la cabecera): de momento, para quien tiene panel de Colaborador u Organización.
  // Formación se puede abrir sin su llave (enseña los cursos cerrados); la app no.
  // Sin ninguna llave de formación, /app/formacion (y sus cursos) no se ve: a Hoy. El pago sigue abierto.
  const sinFormacion = llavesListas && escenarioDe(productos)?.tieneFormacion === false &&
  /^\/app\/formacion(\/|$)/.test(pathname.replace(/^\/[a-z]{2}(?=\/)/, ''));
  const destino = sinFormacion ? partes.app ? '/app' : '/app/perfil' : llavesListas && productos && parte && parte !== 'formacion' && !partes[parte] ?
  partes.app ? '/app' : partes.formacion ? '/app/formacion' : partes.colaborador ? '/app/colaboradores' : partes.organizacion ? '/app/organizacion' : '/app/perfil' :
  null;

  async function salir() {
    olvidarAcceso();
    olvidarCatalogo();
    olvidarDatos();
    await supabase.auth.signOut({ scope: 'local' });
  }

  return (
    <div style={{ minHeight: '100vh', background: `radial-gradient(1100px 520px at 50% -8%, var(--vl-velo, #fff) 0%, rgba(255,255,255,0) 70%), ${BEIGE}`, fontFamily: FONT_BODY, WebkitFontSmoothing: 'antialiased', paddingBottom: sinMarco ? 0 : HUECO_BARRA }}>
      <style>{CSS_OSCURO}</style>
      <style>{`
        .vl-app { --vl-pad: clamp(18px, 4vw, 56px); --vl-max: 1600px; }
        .vl-app * { box-sizing: border-box; }

        /* ───── Estilo del portal: suave, redondeado y minimalista ─────
           Todo el portal se escribió con esquinas rectas y tipografía con serifa. En lugar de tocar cada
           pantalla, esta capa lo afina desde un solo sitio: para cambiar radios, fuentes o sombras, aquí.
           (Lo que lleva su propio borderRadius ≠ 0 en el código no se toca.) */
        .vl-app {
          --vl-r-boton: 999px; --vl-r-tarjeta: 20px; --vl-r-bloque: 14px; --vl-r-campo: 12px;
          --vl-sombra: 0 1px 2px rgba(20,32,60,0.03), 0 6px 24px rgba(20,32,60,0.05);
          --vl-sombra-alta: 0 2px 4px rgba(20,32,60,0.04), 0 10px 30px rgba(20,32,60,0.08);
        }

        /* Esquinas: cualquier cosa con borderRadius 0 se redondea; los botones en píldora y los que son
           bloques de texto (opciones de respuesta, filas) con un radio menor para que no se deformen. */
        .vl-app [style*="border-radius: 0px"] { border-radius: var(--vl-r-bloque) !important; }
        .vl-app section[style*="border-radius: 0px"], .vl-app article[style*="border-radius: 0px"] { border-radius: var(--vl-r-tarjeta) !important; }
        .vl-app button[style*="border-radius: 0px"], .vl-app a[style*="border-radius: 0px"] { border-radius: var(--vl-r-boton) !important; }
        .vl-app button[style*="border-radius: 0px"][style*="text-align: left"], .vl-app button[style*="border-radius: 0px"][style*="width: 100%"],
        .vl-app a[style*="border-radius: 0px"][style*="width: 100%"] { border-radius: var(--vl-r-bloque) !important; }
        .vl-app input[style*="border-radius: 0px"], .vl-app textarea[style*="border-radius: 0px"], .vl-app select[style*="border-radius: 0px"] { border-radius: var(--vl-r-campo) !important; }
        /* Y lo que no declara radio (botones y campos sueltos). */
        .vl-app button { border-radius: var(--vl-r-boton); }
        .vl-app input:not([type=checkbox]):not([type=radio]), .vl-app textarea, .vl-app select { border-radius: var(--vl-r-campo); }

        /* Campos: foco suave en lugar del contorno duro del navegador. */
        .vl-app input:not([type=checkbox]):not([type=radio]):focus, .vl-app textarea:focus, .vl-app select:focus {
          outline: none; border-color: ${GOLD_REF} !important; box-shadow: 0 0 0 4px rgba(165,139,38,0.18);
        }

        /* Movimiento de botones y enlaces: se elevan un poco al pasar y se hunden al pulsar. */
        .vl-app button, .vl-app a { transition: transform 180ms ease, box-shadow 180ms ease, background-color 180ms ease, color 180ms ease, border-color 180ms ease, opacity 180ms ease; }
        .vl-app button:not(:disabled):hover { transform: translateY(-1px); }
        .vl-app button:not(:disabled):active { transform: translateY(0) scale(0.985); }
        .vl-app button:disabled { cursor: default; }
        @media (prefers-reduced-motion: reduce) { .vl-app button:not(:disabled):hover, .vl-app button:not(:disabled):active { transform: none; } }
        .vl-app a:focus-visible, .vl-app button:focus-visible { outline: 3px solid rgba(165,139,38,0.55); outline-offset: 3px; }

        @keyframes vl-puntos { 0%, 80%, 100% { opacity: .25; transform: translateY(0); } 40% { opacity: 1; transform: translateY(-2px); } }

        /* Transiciones: fundidos suaves, sin desenfoque ni zoom. La página entera entra con un fundido; las
           tarjetas que aparecen dentro (paso a paso en los ejercicios) suben un poco al entrar. */
        @keyframes vl-pagina { from { opacity: 0; } to { opacity: 1; } }
        @keyframes vl-entra { from { opacity: 0; transform: translateY(8px); } to { opacity: 1; transform: none; } }
        @keyframes vl-entra-der { from { opacity: 0; transform: translateX(24px); } to { opacity: 1; transform: none; } }
        @keyframes vl-entra-izq { from { opacity: 0; transform: translateX(-24px); } to { opacity: 1; transform: none; } }
        .vl-pagina    { animation: vl-pagina    220ms ease-out backwards; }
        .vl-entra     { animation: vl-entra     280ms cubic-bezier(.22,.61,.36,1) backwards; }
        .vl-entra-der { animation: vl-entra-der 280ms cubic-bezier(.22,.61,.36,1) backwards; }
        .vl-entra-izq { animation: vl-entra-izq 280ms cubic-bezier(.22,.61,.36,1) backwards; }

        /* Marcadores mientras carga */
        @keyframes vl-brillo { 0% { background-position: 100% 50%; } 100% { background-position: 0 50%; } }
        .vl-esqueleto {
          border-radius: 12px; background-size: 400% 100%;
          background-image: linear-gradient(90deg, rgba(27,42,74,0.05) 25%, rgba(27,42,74,0.10) 37%, rgba(27,42,74,0.05) 63%);
          animation: vl-brillo 1.6s ease infinite;
        }

        /* Scroll agradable: suave al moverse por la página (con movimiento reducido, no) y barra discreta. */
        @media (prefers-reduced-motion: no-preference) { html { scroll-behavior: smooth; } }
        html { scroll-padding-top: 24px; scrollbar-width: thin; scrollbar-color: rgba(27,42,74,0.22) transparent; }
        body { overscroll-behavior-y: none; }

        /* Grid responsive */
        .vl-cols { display: flex; flex-direction: column; gap: 14px; }
        @media (min-width: 768px) {
          .vl-cols { display: grid; grid-template-columns: repeat(2, minmax(0, 1fr)); gap: 18px; align-items: stretch; }
          .vl-cols > .vl-ancho { grid-column: 1 / -1; }
        }
        @media (min-width: 1024px) { .vl-cols-3 { grid-template-columns: repeat(3, minmax(0, 1fr)); } }
        @media (min-width: 2000px) { .vl-cols-3 { grid-template-columns: repeat(4, minmax(0, 1fr)); } }

        /* Personas en columnas (CSS columns para orden vertical) */
        .vl-personas-cols { columns: 1; column-gap: 24px; }
        @media (min-width: 768px)  { .vl-personas-cols { columns: 2; } }
        @media (min-width: 1024px) { .vl-personas-cols { columns: 3; } }

        /* Escritorio: cabecera y contenido pegados arriba, para que las pantallas que caben enteras
           (Camino) no pidan scroll. */
        @media (min-width: 960px) {
          .vl-header { padding-top: 30px !important; padding-bottom: 16px !important; }
          .vl-main   { padding-top: 30px !important; }
          /* En ordenador, el logo más grande (34 → 50 px). La cuenta se queda pequeña. */
          .vl-header .vl-logo { width: 50px; height: 50px; }
        }
        @media (min-width: 1920px) {
          .vl-app { --vl-max: 1700px; }
        }

        @media (prefers-reduced-motion: reduce) {
          .vl-pagina, .vl-entra, .vl-entra-der, .vl-entra-izq, .vl-esqueleto { animation: none; }
          .vl-slider-pista, .vl-slider-ventana { transition: none !important; }
        }

        .vl-mi-cuenta:hover { background: rgba(165,139,38,0.12) !important; }
        /* Carrito y ayuda: al pasar el ratón o al pulsar se invierten (azul marino y blanco), como la ayuda abierta. */
        .vl-boton-cabecera:hover, .vl-boton-cabecera:active { background: ${NAVY} !important; color: #fff !important; }
        .vl-boton-cabecera:focus-visible { outline: 3px solid rgba(165,139,38,0.5); outline-offset: 2px; }
        .vl-fila-persona:hover { background: rgba(27,42,74,0.04) !important; }
        /* En pantallas estrechas «Mi cuenta» queda solo en el círculo, para que quepa el nombre. */
        @media (max-width: 520px) {
          .vl-mi-cuenta { padding: 4px !important; }
        }

        /* Tarjeta paginada de Formación. NORMA: sin alto fijo; mide lo que su contenido. Los botones
           van en la tarjeta del módulo de la columna derecha (src/formacion/navPaso.jsx), así que no
           se mueven aunque cada página mida distinto. */
        .vl-pag { display: flex; flex-direction: column; }
        /* La columna derecha arranca a la misma altura que la tarjeta de la izquierda aunque el bloc sea lo primero. */
        .vl-split-notas-col > :first-child, .vl-video-lado > :first-child { margin-top: 0 !important; }
        /* El cuerpo va pegado al título, nunca centrado: si la tarjeta es más alta que su contenido
           (alto mínimo = bloc de notas), el espacio sobrante queda abajo, no repartido. */
        .vl-pag > .vl-pag-cuerpo { flex: 0 0 auto; justify-content: flex-start; }

        /* Tarjeta de pregunta: contenido arriba y, en móvil, los botones debajo */
        .vl-pag-pregunta { display: flex; flex-direction: column; }
        .vl-pag-pregunta > .vl-pag-nav { margin-top: auto !important; padding-top: 16px; }

        /* Una columna (móvil y tablet): «Volver», la caja del módulo (título y botones), el contenido
           (vídeo o ejercicio) y, al final, el bloc de notas. Así los botones están siempre arriba. */
        @media (max-width: 1099px) {
          /* Orden: «Volver», cabecera de progreso (etiqueta, barra, «1 de N»), caja del módulo,
             contenido y bloc de notas. Los contenedores intermedios se «abren» para poder ordenar. */
          .vl-split-notas-col, .vl-video-lado, .vl-split-contenido, .vl-split-contenido > .vl-shell { display: contents !important; }
          .vl-split-notas-col > *, .vl-video-lado > * { order: 4; }
          .vl-split-contenido > *, .vl-split-contenido > .vl-shell > *, .vl-video-col { order: 3; }
          .vl-split-contenido > .vl-shell > .vl-shell-cab { order: 1; }
          .vl-modcard { order: 2 !important; }
          /* Mismo aire entre todas las cajas: el hueco del contenedor (16 px), sin márgenes propios. */
          .vl-ejercicio-split > *, .vl-leccion > *, .vl-notas-editor, .vl-modcard { margin-top: 0 !important; margin-bottom: 0 !important; }
          .vl-shell-cuenta { padding-bottom: 0 !important; }
          .vl-split-back, .vl-back { margin-bottom: -6px !important; }
        }
        /* Ejercicio en dos columnas: el contenido nunca queda más bajo que el bloc de notas */
        @media (min-width: 1100px) {
          /* Como mínimo, tan alto como la columna derecha (tarjeta del módulo + bloc de notas, sin las
             notas pasadas): lo publica ColumnaNotas en --vl-lado-base. Sin máximo. */
          /* Al bajar, solo la caja se queda fija (sticky): la etiqueta, la barra de progreso y el
             «1 de N» de encima se van hacia arriba. Por eso la columna se estira todo el alto de la fila
             y la caja (último hijo) es la que lleva el sticky. Su alto mínimo descuenta la cabecera
             (--vl-cab-shell, lo publica Shell) para seguir acabando a la altura del bloc de notas. */
          .vl-split-contenido { min-height: var(--vl-lado-base, 0px); display: flex; flex-direction: column; align-self: stretch; }
          .vl-split-contenido > * { flex: 1 0 auto; display: flex; flex-direction: column; }
          .vl-split-contenido > * > :last-child { flex: 0 0 auto; position: sticky !important; top: 60px; min-height: calc(var(--vl-lado-base, 0px) - var(--vl-cab-shell, 0px)); }
        }
      `}</style>
      <div className="vl-app">
        {/* Sin franja de demo arriba (Álvaro, 2-dic): la navegación debe ser fiel a la del usuario. Para volver,
             el botón discreto de Mi cuenta (BotonDemo en Perfil.jsx). AvisoDemo queda sin montar. */}
        {!sinMarco && <header className="vl-header" style={{ maxWidth: 'var(--vl-max)', margin: '0 auto', padding: '28px var(--vl-pad) 14px', display: 'flex', alignItems: 'center', gap: 14 }}>
          <Link to="/app" aria-label="Virtuous Leadership" style={{ display: 'flex' }}>
            <img className="vl-logo" src={logoUrl} alt="" width="34" height="34" style={{ display: 'block' }} />
          </Link>
          {/* Cabecera mínima (6-dic-2026): solo el logo y la cuenta. Sin fecha, sin saludo y sin el «?». */}
          <span style={{ flex: 1 }} />
          {/* Carrito: solo si hay algo dentro (compra dentro de la app, ver formacion/compraEnApp.jsx). */}
          <CarritoCabecera />
          {/* El «?» (BotonAyuda: el asistente ChatVL para Colaborador u Organización) queda sin montar; el componente se conserva. */}
          <Link to="/app/perfil" className="vl-mi-cuenta" aria-label={t('portal.marco.mi_cuenta')} title={t('portal.marco.mi_cuenta')} style={{
            display: 'flex', alignItems: 'center', gap: 8, textDecoration: 'none',
            color: pathname.startsWith(lp('/app/perfil')) ? NAVY : MUTED,
            padding: 4, borderRadius: 999,
            background: pathname.startsWith(lp('/app/perfil')) ? 'rgba(165,139,38,0.14)' : 'rgba(27,42,74,0.05)',
            transition: 'background 200ms ease, color 200ms ease'
          }}>
            {/* Foto de perfil (emoji + color elegidos en Configuración); sin elegir, la inicial sobre azul marino. */}
            <FotoPerfil perfil={fotoPerfil} nombre={nombre} tam={34} />
          </Link>
        </header>}
        <VentanaChatVL />
        {/* Recorrido de primer uso: acompaña de una página a otra hasta la primera reflexión (hoy/GuiaPrimerUso.jsx). */}
        <Recorrido userId={user?.id ?? null} />

        <main className="vl-main vl-pagina" key={pathname}
        style={{ maxWidth: 'var(--vl-max)', margin: '0 auto', padding: '28px var(--vl-pad) 0' }}>
          <Suspense fallback={<EsqueletoPagina />}>
            {destino && destino !== pathname.replace(/^\/[a-z]{2}(?=\/)/, '') ? <Navigate to={lp(destino)} replace /> : <Outlet context={{ user }} />}
          </Suspense>
        </main>

        {!sinMarco && <NavBurbuja pathname={pathname} lp={lp} user={user} />}
      </div>
    </div>);

}

// Cuenta de demostración: una franja arriba que lo dice y deja volver a la cuenta del equipo.
function AvisoDemo({ user, lp }) {
  const { t } = useT();
  const demo = demoDe(user);
  const [volviendo, setVolviendo] = useState(false);
  if (!demo) return null;
  const volver = async () => {
    setVolviendo(true);
    olvidarAcceso();olvidarCatalogo();olvidarDatos();
    const ok = await volverAMiCuenta();
    window.__vlAbrirWeb(lp(ok ? '/app/perfil' : '/login'));
  };
  return (
    <div role="status" style={{ background: NAVY, color: '#fff', fontFamily: FONT_BODY, fontSize: 14, padding: '8px var(--vl-pad)', display: 'flex', alignItems: 'center', justifyContent: 'center', gap: 12, flexWrap: 'wrap', textAlign: 'center' }}>
      <span>{t('portal.marco.demo')} · <strong>{demo.grupo}: {demo.etiqueta}</strong></span>
      <button type="button" onClick={volver} disabled={volviendo}
      style={{ fontFamily: FONT_BODY, fontSize: 14, fontWeight: 600, color: NAVY, background: GOLD_REF, border: 'none', padding: '6px 14px', cursor: 'pointer' }}>
        {volviendo ? t('portal.marco.volviendo') : t('portal.marco.volver_cuenta')}
      </button>
    </div>);

}

function NavBurbuja({ pathname, lp, user }) {
  const { t: tr } = useT();
  const { productos } = useLlaves(user?.id ?? null);
  const contenedorRef = useRef(null);
  const [pill, setPill] = useState({ left: 0, width: 0 });
  const [toast, setToast] = useState(false);
  const pestanas = pestanasDe(productos);
  const indiceActivo = indicePestana(pestanas, pathname, lp);

  useEffect(() => {
    const nav = contenedorRef.current;
    if (!nav || indiceActivo < 0) return;
    const enlaces = nav.querySelectorAll('[data-tab]');
    const el = enlaces[indiceActivo];
    if (!el) return;
    setPill({ left: el.offsetLeft, width: el.offsetWidth });
  }, [indiceActivo]);

  useEffect(() => {
    if (!toast) return;
    const t = setTimeout(() => setToast(false), 2200);
    return () => clearTimeout(t);
  }, [toast]);

  return (
    <>
    {/* Sin franja opaca bajo la barra (Álvaro, 30-nov): tapaba botones en pantallas bajas. El contenido pasa por
           detrás de la barra, que ya es semitransparente; HUECO_BARRA sigue dejando sitio al final de la página. */}
    <nav aria-label={tr('portal.marco.navegacion')} style={{
        position: 'fixed', left: 0, right: 0, bottom: 'max(16px, env(safe-area-inset-bottom))',
        display: 'flex', flexDirection: 'column', alignItems: 'center', pointerEvents: 'none', zIndex: 950, gap: 10
      }}>
      {toast &&
        <div role="status" style={{
          pointerEvents: 'none', fontFamily: FONT_BODY, fontSize: 14, fontWeight: 600, borderRadius: 999,
          color: NAVY, background: 'var(--vl-cristal, rgba(255,255,255,0.92))', padding: '10px 20px',
          boxShadow: '0 2px 12px rgba(15,29,56,0.15)',
          backdropFilter: 'blur(8px)', animation: 'vl-entra 280ms ease both'
        }}>
          {tr('portal.marco.proximamente')}
        </div>
        }
      <div ref={contenedorRef} style={{
          pointerEvents: 'auto', display: 'flex', gap: 4, padding: 6, borderRadius: 999,
          background: 'var(--vl-cristal, rgba(255,255,255,0.78))', boxShadow: 'var(--vl-cristal-sombra, 0 8px 32px rgba(20,32,60,0.16), 0 1px 0 rgba(255,255,255,0.7) inset)', border: '1px solid var(--vl-borde, rgba(27,42,74,0.06))',
          backdropFilter: 'blur(16px)', WebkitBackdropFilter: 'blur(16px)',
          position: 'relative'
        }}>
        {indiceActivo >= 0 && pill.width > 0 &&
          <span aria-hidden style={{
            position: 'absolute', top: 6, height: 'calc(100% - 12px)',
            left: pill.left, width: pill.width,
            background: 'rgba(165,139,38,0.16)', borderRadius: 999,
            transition: 'left 320ms cubic-bezier(.4,0,.2,1), width 320ms cubic-bezier(.4,0,.2,1)',
            pointerEvents: 'none'
          }} />
          }
        {pestanas.map(({ ruta, clave, etiqueta, Icono, bloqueada }) => {
            const texto = clave ? tr(`portal.marco.pestanas.${clave}`) : etiqueta;
            const activa = !bloqueada && pathname === lp(ruta);
            if (bloqueada) {
              return (
                <button key={ruta} type="button" data-tab onClick={() => setToast(true)} style={{
                  display: 'flex', flexDirection: 'column', alignItems: 'center', gap: 3, minWidth: 84,
                  padding: '9px 14px 8px', border: 'none', cursor: 'pointer',
                  color: MUTED, background: 'transparent', opacity: 0.55,
                  fontFamily: FONT_BODY, fontSize: 11.5, fontWeight: 500, letterSpacing: '0.02em',
                  position: 'relative', zIndex: 1
                }}>
                <Icono />
                {texto}
              </button>);

            }
            return (
              <Link key={ruta} to={ruta} data-tab data-guia={clave === 'camino' ? 'camino' : undefined} aria-current={activa ? 'page' : undefined} style={{
                display: 'flex', flexDirection: 'column', alignItems: 'center', gap: 2, minWidth: 72,
                padding: '7px 12px 6px', textDecoration: 'none', borderRadius: 999,
                fontFamily: FONT_BODY, fontSize: 12, letterSpacing: '0.01em',
                position: 'relative', zIndex: 1,
                color: activa ? NAVY : MUTED, background: 'transparent',
                fontWeight: activa ? 700 : 500,
                transition: 'color 200ms ease'
              }}>
              <Icono />
              {texto}
            </Link>);

          })}
      </div>
    </nav>
    </>);

}

/** Pantalla completa de espera (antes de que haya portal que pintar): la misma animación de carga. */
export function Cargando() {
  return <div style={{ minHeight: '100vh', background: BEIGE }}><Carga alto="100vh" /></div>;
}
