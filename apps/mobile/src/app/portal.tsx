// Portal (igual que /es/app en la web): solo con sesión y suscripción activa.
// Sin sesión → /login. Sin suscripción → /sin-acceso. El servidor repite la comprobación en cada llamada.
//
// Dentro va el portal de la web tal cual (src/portal/PortalWeb.tsx). Este lado nativo pone la sesión,
// abre en el navegador lo que sale del portal, comparte y copia con el móvil, y programa las
// notificaciones según los horarios del usuario.
import { useCallback, useEffect, useMemo, useRef, useState } from 'react';
import { AppState, BackHandler, Dimensions, Keyboard, type KeyboardEvent, LayoutAnimation, Linking, Platform, Share, View } from 'react-native';
import AsyncStorage from '@react-native-async-storage/async-storage';
import { Redirect, router } from 'expo-router';
import * as Clipboard from 'expo-clipboard';
import { File, Paths } from 'expo-file-system';
import * as Sharing from 'expo-sharing';
import { useSafeAreaInsets } from 'react-native-safe-area-context';
import { StatusBar } from 'expo-status-bar';
import * as WebBrowser from 'expo-web-browser';

import { supabase } from '@/lib/supabase';
import { olvidarAcceso, salir, useAcceso, useSession } from '@/nativo/cuenta';
import { idiomaDeLaCuenta, olvidarIdioma, recordarIdioma } from '@/nativo/idioma';
import { cancelarAvisos, programarAvisos, useAvisoTocado } from '@/nativo/notificaciones';
import { BEIGE } from '@/nativo/tema';
import { SITIO } from '@/portal/constantes';
import PortalWeb, { type PeticionApi } from '@/portal/PortalWeb';

// Pantallas del portal donde se cambian los horarios: al salir de ellas se reprograman los avisos.
const PANTALLAS_HORARIOS = /^\/(es|en|fr|ru)\/app\/(horarios|bienvenida|perfil)$/;

// Mientras se comprueba la sesión: el fondo del portal, sin nada encima (la animación de carga la pone el
// portal en cuanto se abre; así no se ven dos indicadores distintos seguidos).
function Cargando() {
  return <View style={{ flex: 1, backgroundColor: '#0A0A0A' }} />; // la app abre en oscuro: sin fogonazo claro al arrancar
}

const ARCHIVO_ALMACEN = 'portal-almacen.json';
// Por dónde iba, para volver ahí si el sistema cierra la app o su vista web mientras está en segundo plano (en
// Android pasa a menudo): { ruta, cuando }. Solo vale un rato; pasado ese tiempo se abre por Hoy, como siempre.
const CLAVE_RUTA = 'vl-portal-ruta';
const MINUTOS_RUTA = 30;
function leerAlmacen(): string | null {
  try {
    const f = new File(Paths.document, ARCHIVO_ALMACEN);
    return f.exists ? f.textSync() : null;
  } catch {
    return null;
  }
}
const NEGRO = '#0A0A0A'; // fondo del modo oscuro del portal (CSS_OSCURO en la web)


export default function Portal() {
  const session = useSession();
  const acceso = useAcceso(Boolean(session));
  // Modo claro u oscuro del portal: el fondo de la vista y los iconos de la barra de estado van a juego.
  const [oscuro, setOscuro] = useState(true); // la app abre en oscuro salvo que se elija «claro»
  const onTema = useCallback(async (tema: string) => setOscuro(tema === 'oscuro'), []);

  // Avisos: al entrar y cada vez que se vuelve a la app (los horarios pueden haberse cambiado en la web).
  const dentro = Boolean(session && acceso);
  useEffect(() => {
    if (!dentro) return undefined;
    programarAvisos();
    const sub = AppState.addEventListener('change', (estado) => {
      if (estado === 'active') programarAvisos();
    });
    return () => sub.remove();
  }, [dentro]);

  // El teclado (iOS): la vista web se encoge hasta su borde, al compás de su animación, como hace Android por su
  // cuenta. Así lo que el portal fija abajo (los botones de la hoja de reflexión) queda justo encima del teclado y
  // iOS no desplaza la página para enseñar el campo (antes lo hacía y los botones acababan a media pantalla).
  const [teclado, setTeclado] = useState(0);
  useEffect(() => {
    if (Platform.OS !== 'ios') return undefined;
    const poner = (alto: number, e?: KeyboardEvent) => {
      setTeclado((antes) => {
        const ahora = Math.max(0, Math.round(alto));
        if (ahora !== antes) LayoutAnimation.configureNext({ duration: e?.duration || 250, update: { type: 'keyboard' } });
        return ahora;
      });
    };
    const sale = Keyboard.addListener('keyboardWillShow', (e) => poner(e.endCoordinates.height, e));
    const cambia = Keyboard.addListener('keyboardWillChangeFrame', (e) => poner(Dimensions.get('screen').height - e.endCoordinates.screenY, e)); // lo que tapa de verdad (cambia con el teclado de emojis, el dictado…)
    const seVa = Keyboard.addListener('keyboardWillHide', (e) => poner(0, e));
    return () => {
      sale.remove();
      cambia.remove();
      seVa.remove();
    };
  }, []);

  // Notificación tocada → su pantalla del portal.
  const ir = useAvisoTocado();

  // Idioma de la cuenta (profiles.locale) antes de abrir el portal, para que arranque ya en él.
  // null: la cuenta no tiene (el portal pide elegirlo); si no se puede leer, se sigue sin esperar.
  const userId = session?.user?.id;
  const [idioma, setIdioma] = useState<string | null | undefined>(undefined);
  useEffect(() => {
    if (!userId || !acceso) return undefined;
    let vivo = true;
    idiomaDeLaCuenta(userId).then((v) => vivo && setIdioma(v ?? null)).catch(() => vivo && setIdioma(null));
    return () => {
      vivo = false;
    };
  }, [userId, acceso]);
  const onIdioma = useCallback(async (nuevo: string) => {
    await recordarIdioma(nuevo);
    programarAvisos();
  }, []);

  const rutaAnterior = useRef<string>('');
  // El almacenamiento del portal (modo claro u oscuro, recorrido de primer uso…) cuando el de la vista web no
  // funciona (pasa en Android: ver portal/almacen.ts): se guarda en un archivo de la app y se devuelve al abrir.
  const [almacen, setAlmacen] = useState(leerAlmacen);
  const guardarAlmacen = useCallback(async (json: string) => {
    try {
      const f = new File(Paths.document, ARCHIVO_ALMACEN);
      if (!f.exists) f.create();
      f.write(json);
    } catch {
      /* sin sitio o sin permiso: valdrá mientras la app siga abierta */
    }
  }, []);

  // La pantalla en la que estaba, si la app se cerró hace poco: undefined mientras se lee, null si no hay.
  const [rutaInicial, setRutaInicial] = useState<string | null | undefined>(undefined);
  useEffect(() => {
    let vivo = true;
    AsyncStorage.getItem(CLAVE_RUTA)
      .then((json) => {
        const v = json ? (JSON.parse(json) as { ruta?: unknown; cuando?: unknown }) : null;
        const reciente = typeof v?.ruta === 'string' && /^\/(es|en|fr|ru)\/app(\/|\?|$)/.test(v.ruta) && typeof v.cuando === 'number' && Date.now() - v.cuando < MINUTOS_RUTA * 60000;
        if (vivo) setRutaInicial(reciente ? (v!.ruta as string) : null);
      })
      .catch(() => vivo && setRutaInicial(null));
    return () => {
      vivo = false;
    };
  }, []);

  // Si el sistema mata la vista web (memoria), se monta otra de cero con lo último guardado y en la pantalla en
  // la que estaba. Dejar que se recargue sola (lo que hace Expo) la devolvía a Hoy con datos de cuando se abrió.
  const [vida, setVida] = useState(0);
  const revivir = useCallback(() => {
    const otra = () => {
      setAlmacen(leerAlmacen());
      setRutaInicial(rutaAnterior.current || null);
      setVida((n) => n + 1);
    };
    if (AppState.currentState === 'active') return otra();
    const sub = AppState.addEventListener('change', (estado) => {
      if (estado !== 'active') return;
      sub.remove();
      otra();
    });
  }, []);

  // Android: su vista web se encoge sola con el teclado; aquí solo se anota que está fuera (el portal esconde el
  // menú). Y las zonas seguras se le dan medidas (su navegador no siempre informa de ellas con env()).
  const [tecladoAndroid, setTecladoAndroid] = useState(false);
  useEffect(() => {
    if (Platform.OS !== 'android') return undefined;
    const sale = Keyboard.addListener('keyboardDidShow', () => setTecladoAndroid(true));
    const seVa = Keyboard.addListener('keyboardDidHide', () => setTecladoAndroid(false));
    return () => {
      sale.remove();
      seVa.remove();
    };
  }, []);
  const insets = useSafeAreaInsets();
  const arriba = Math.round(insets.top);
  const abajo = Math.round(insets.bottom);
  const margenes = useMemo(() => (Platform.OS === 'android' ? { arriba, abajo } : null), [arriba, abajo]);

  // Android: el botón (o gesto) de «atrás» vuelve a la pantalla anterior del portal; en Hoy, sale de la app.
  const [atras, setAtras] = useState(0);
  useEffect(() => {
    if (Platform.OS !== 'android') return undefined;
    const sub = BackHandler.addEventListener('hardwareBackPress', () => {
      if (/^\/(es|en|fr|ru)\/app\/?$/.test(rutaAnterior.current.split('?')[0])) return false;
      setAtras((n) => n + 1);
      return true;
    });
    return () => sub.remove();
  }, []);

  const onRuta = useCallback(async (ruta: string) => {
    const antes = rutaAnterior.current.split('?')[0];
    rutaAnterior.current = ruta;
    AsyncStorage.setItem(CLAVE_RUTA, JSON.stringify({ ruta, cuando: Date.now() })).catch(() => {});
    if (PANTALLAS_HORARIOS.test(antes) && antes !== ruta.split('?')[0]) programarAvisos({ avisar: true });
  }, []);

  const onSesionCerrada = useCallback(async () => {
    olvidarAcceso();
    await cancelarAvisos();
    await olvidarIdioma();
    await AsyncStorage.removeItem(CLAVE_RUTA).catch(() => {});
    await salir().catch(() => {});
    router.replace('/login');
  }, []);

  const abrirWeb = useCallback(async (url: string) => {
    await WebBrowser.openBrowserAsync(url).catch(() => Linking.openURL(url));
  }, []);
  // Llamadas a la API de la web que la vista web no puede hacer (PUT y DELETE: su CORS solo admite GET y POST).
  // Solo a rutas `/api/…` del sitio; la sesión va en la cabecera Authorization que pone el portal.
  const api = useCallback(async ({ metodo, ruta, cabeceras, cuerpo }: PeticionApi) => {
    if (!ruta.startsWith('/api/')) return { status: 0, cuerpo: '' };
    try {
      const res = await fetch(`${SITIO}${ruta}`, { method: metodo, headers: cabeceras, body: cuerpo });
      return { status: res.status, cuerpo: await res.text() };
    } catch {
      return { status: 0, cuerpo: '' };
    }
  }, []);
  // La sesión vigente para el portal, renovada aquí si hacía falta (el portal no la renueva: ver
  // web/account/supabase.js). null si no hay sesión.
  const sesionNativa = useCallback(async () => {
    if (!supabase) return null;
    const { data } = await supabase.auth.getSession();
    return data.session ? JSON.stringify(data.session) : null;
  }, []);
  const abrirExterno = useCallback(async (url: string) => {
    if (/^https?:/i.test(url) && !/wa\.me|whatsapp\.com/i.test(url)) await abrirWeb(url);
    else await Linking.openURL(url).catch(() => {});
  }, [abrirWeb]);
  const copiar = useCallback(async (texto: string) => {
    await Clipboard.setStringAsync(texto);
  }, []);
  const compartir = useCallback(async (texto: string) => {
    await Share.share({ message: texto }).catch(() => {});
  }, []);
  // Un archivo hecho en el portal (la imagen de una cita, el certificado…): se guarda en la caché y se abre el
  // menú de compartir del sistema.
  const compartirArchivo = useCallback(async (archivo: { nombre: string; tipo: string; base64: string; texto?: string }) => {
    try {
      const nombre = archivo.nombre.replace(/[^\w.\-]+/g, '_') || 'virtuous-leadership';
      const f = new File(Paths.cache, nombre);
      if (f.exists) f.delete();
      f.create();
      f.write(archivo.base64, { encoding: 'base64' });
      if (await Sharing.isAvailableAsync()) {
        await Sharing.shareAsync(f.uri, { mimeType: archivo.tipo, UTI: archivo.tipo === 'image/png' ? 'public.png' : archivo.tipo === 'image/jpeg' ? 'public.jpeg' : undefined });
      } else if (archivo.texto) {
        await Share.share({ message: archivo.texto });
      }
    } catch {
      if (archivo.texto) await Share.share({ message: archivo.texto }).catch(() => {});
    }
  }, []);

  const access = session?.access_token;
  const refresh = session?.refresh_token;
  const sesion = useMemo(() => (access && refresh ? { access_token: access, refresh_token: refresh } : null), [access, refresh]);

  if (session === undefined) return <Cargando />;
  if (!session || !sesion) return <Redirect href="/login" />;
  if (acceso === undefined) return <Cargando />;
  if (!acceso) return <Redirect href="/sin-acceso" />;
  if (idioma === undefined || rutaInicial === undefined) return <Cargando />;

  return (
    // De borde a borde: el portal deja sitio a la muesca y a la barra de inicio él mismo (env(safe-area-inset-*),
    // ver portal/puente.ts), como en Safari. Así los fondos (reels, hojas de reflexión) llenan la pantalla.
    <View style={{ flex: 1, backgroundColor: oscuro ? NEGRO : BEIGE, paddingBottom: teclado }}>
      <StatusBar style={oscuro ? 'light' : 'dark'} />
      <PortalWeb
        key={vida}
        rutaInicial={rutaInicial}
        sesion={sesion}
        idioma={idioma}
        onIdioma={onIdioma}
        ir={ir}
        teclado={Platform.OS === 'android' ? (tecladoAndroid ? 1 : 0) : teclado}
        margenes={margenes}
        almacen={almacen}
        guardarAlmacen={guardarAlmacen}
        atras={atras}
        abrirWeb={abrirWeb}
        api={api}
        sesionNativa={sesionNativa}
        abrirExterno={abrirExterno}
        copiar={copiar}
        compartir={compartir}
        compartirArchivo={compartirArchivo}
        onTema={onTema}
        onRuta={onRuta}
        onSesionCerrada={onSesionCerrada}
        dom={{
          onRenderProcessGone: revivir,
          onContentProcessDidTerminate: revivir,
          style: { flex: 1, backgroundColor: oscuro ? NEGRO : BEIGE },
          containerStyle: { flex: 1, backgroundColor: oscuro ? NEGRO : BEIGE },
          contentInsetAdjustmentBehavior: 'never',
          automaticallyAdjustContentInsets: false,
          automaticallyAdjustsScrollIndicatorInsets: false,
          scrollEnabled: true,
          decelerationRate: 'normal',
          textInteractionEnabled: true,
          pullToRefreshEnabled: false,
          bounces: false,
          overScrollMode: 'never',
          allowsInlineMediaPlayback: true,
          mediaPlaybackRequiresUserAction: false,
          allowsFullscreenVideo: true,
          keyboardDisplayRequiresUserAction: false,
          // Sin la barra de «anterior / siguiente / ✓» que iOS pone sobre el teclado: tapaba los botones de la hoja.
          hideKeyboardAccessoryView: true,
        }}
      />
    </View>
  );
}
