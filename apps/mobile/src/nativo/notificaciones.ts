// Notificaciones push del móvil, programadas según los horarios del usuario.
//
// La fuente es la misma tabla que usa la web, public.preferencias_notificaciones (la configuración
// primaria de avisos, «Tu día a día»: /app/horarios, la bienvenida y Perfil). Aquí solo se lee, nunca
// se guarda una copia: cada vez que pueden haber cambiado (al abrir la app, al volver a ella y al salir
// de esas pantallas del portal) se vuelven a programar.
//
//  · hora_reto       → cada día: el reto del día        (abre Hoy)
//  · hora_cita       → cada día: la cita de mediodía     (abre Citas)
//  · hora_reflexion  → cada día: el examen de la noche   (abre Hoy)
//  · dia_formacion + hora_formacion → cada semana: la formación (abre Formación)
//  · avisos_push = false → ninguna; aviso_reto / aviso_cita / aviso_reflexion = false → ese no (el interruptor de
//    cada momento que se elige en la bienvenida; apagarlo no quita la hora, solo el aviso)
//
// Las horas son hora local del usuario en `zona_horaria`; si el móvil está en otra zona, se convierten.
// Son notificaciones locales (las programa el propio móvil), así que no hace falta servidor de envío.
import AsyncStorage from '@react-native-async-storage/async-storage';
import * as Notifications from 'expo-notifications';
import { useEffect, useState } from 'react';
import { Platform } from 'react-native';

import { supabase } from '@/lib/supabase';
import { normalizar, zonaDelDispositivo } from '@/web/lib/preferencias.js';
import { aHoraDelMovil, diaExpo } from './horas';
import { idiomaActual } from './idioma';

type Preferencias = {
  hora_reto: string;
  hora_cita: string;
  hora_reflexion: string;
  dia_formacion: number;
  hora_formacion: string;
  zona_horaria: string;
  avisos_push: boolean;
  aviso_reto: boolean;
  aviso_cita: boolean;
  aviso_reflexion: boolean;
};

const CANAL = 'avisos';
const CLAVE_FIRMA = 'vl-avisos-programados';

// Textos de los avisos, en el idioma de la cuenta (mismo tono que «Tu día a día» en la web).
type Aviso = { title: string; body: string; ruta: string };
type Momento = 'reto' | 'cita' | 'reflexion' | 'formacion';
const TEXTOS: Record<string, Record<Momento, { title: string; body: string }>> = {
  es: {
    reto: { title: 'Tu reto de hoy', body: 'Descubre tu reto de hoy y acepta tu compromiso.' },
    cita: { title: 'Tu cita de hoy', body: 'Una idea para pensar a mitad del día.' },
    reflexion: { title: 'Tu examen de la noche', body: 'Unos minutos para contemplar tu día y dar gracias.' },
    formacion: { title: 'Tu formación de la semana', body: 'Entre 10 y 20 minutos para avanzar en tu formación.' },
  },
  en: {
    reto: { title: "Today's challenge", body: "Discover today's challenge and make your commitment." },
    cita: { title: "Today's quote", body: 'A thought to carry through the middle of your day.' },
    reflexion: { title: 'Your evening examination', body: 'A few minutes to contemplate your day and give thanks.' },
    formacion: { title: "This week's training", body: '10 to 20 minutes to move forward in your training.' },
  },
  fr: {
    reto: { title: "Ton défi d'aujourd'hui", body: "Découvre ton défi d'aujourd'hui et prends ton engagement." },
    cita: { title: "Ta citation d'aujourd'hui", body: 'Une idée à méditer au milieu de ta journée.' },
    reflexion: { title: 'Ton examen du soir', body: 'Quelques minutes pour contempler ta journée et rendre grâce.' },
    formacion: { title: 'Ta formation de la semaine', body: 'Entre 10 et 20 minutes pour avancer dans ta formation.' },
  },
};
function avisos(idioma: string): Record<Momento, Aviso> {
  const t = TEXTOS[idioma] ?? TEXTOS.es;
  const base = `/${idioma}/app`;
  return {
    reto: { ...t.reto, ruta: base },
    cita: { ...t.cita, ruta: `${base}/citas` },
    reflexion: { ...t.reflexion, ruta: base },
    formacion: { ...t.formacion, ruta: `${base}/formacion` },
  };
}

Notifications.setNotificationHandler({
  handleNotification: async () => ({
    shouldShowBanner: true,
    shouldShowList: true,
    shouldPlaySound: true,
    shouldSetBadge: false,
  }),
});

// ── Programación ─────────────────────────────────────────────────────────────

async function leerPreferencias(): Promise<Preferencias | null> {
  if (!supabase) return null;
  const { data, error } = await supabase.from('preferencias_notificaciones').select('*').maybeSingle();
  if (error) throw error;
  return normalizar(data, zonaDelDispositivo()) as Preferencias;
}

async function permiso(): Promise<boolean> {
  const actual = await Notifications.getPermissionsAsync();
  if (actual.granted) return true;
  if (!actual.canAskAgain) return false;
  return (await Notifications.requestPermissionsAsync()).granted;
}

function contenido(aviso: Aviso): Notifications.NotificationContentInput {
  return { title: aviso.title, body: aviso.body, data: { ruta: aviso.ruta }, sound: 'default' };
}

let enCurso: Promise<void> | null = null;

/** Lee los horarios del usuario y deja programados exactamente esos avisos. Nunca lanza. */
export function programarAvisos(): Promise<void> {
  if (Platform.OS === 'web') return Promise.resolve();
  enCurso ??= programar()
    .catch((e) => console.warn('[avisos] no se han podido programar', e))
    .finally(() => {
      enCurso = null;
    });
  return enCurso;
}

async function programar() {
  const p = await leerPreferencias();
  if (!p) return;

  // Los avisos que tocan: cada momento del día con su interruptor, y la formación de la semana.
  const formacion = aHoraDelMovil(p.hora_formacion, p.zona_horaria, p.dia_formacion);
  const diarios = (
    [
      ['reto', p.hora_reto, p.aviso_reto],
      ['cita', p.hora_cita, p.aviso_cita],
      ['reflexion', p.hora_reflexion, p.aviso_reflexion],
    ] as const
  )
    .filter(([, , activo]) => activo)
    .map(([id, hora]) => ({ id, ...aHoraDelMovil(hora, p.zona_horaria) }));

  // Si nada ha cambiado desde la última vez y los avisos siguen ahí, no se toca nada.
  const idioma = idiomaActual();
  const AVISOS = avisos(idioma);
  const firma = JSON.stringify({ avisos: p.avisos_push, idioma, diarios, formacion });
  const programados = await Notifications.getAllScheduledNotificationsAsync();
  const esperados = p.avisos_push ? diarios.length + 1 : 0;
  if ((await AsyncStorage.getItem(CLAVE_FIRMA)) === firma && programados.length === esperados) return;

  await Notifications.cancelAllScheduledNotificationsAsync();
  await AsyncStorage.removeItem(CLAVE_FIRMA);
  if (!p.avisos_push) {
    await AsyncStorage.setItem(CLAVE_FIRMA, firma);
    return;
  }
  if (!(await permiso())) return;

  if (Platform.OS === 'android') {
    await Notifications.setNotificationChannelAsync(CANAL, {
      name: 'Avisos del día',
      importance: Notifications.AndroidImportance.DEFAULT,
    });
  }
  const canal = Platform.OS === 'android' ? { channelId: CANAL } : {};

  for (const d of diarios) {
    await Notifications.scheduleNotificationAsync({
      identifier: `vl-${d.id}`,
      content: contenido(AVISOS[d.id]),
      trigger: { type: Notifications.SchedulableTriggerInputTypes.DAILY, hour: d.hora, minute: d.minuto, ...canal },
    });
  }
  await Notifications.scheduleNotificationAsync({
    identifier: 'vl-formacion',
    content: contenido(AVISOS.formacion),
    trigger: {
      type: Notifications.SchedulableTriggerInputTypes.WEEKLY,
      weekday: diaExpo(formacion.diaIso),
      hour: formacion.hora,
      minute: formacion.minuto,
      ...canal,
    },
  });
  await AsyncStorage.setItem(CLAVE_FIRMA, firma);
}

/** Al cerrar sesión: fuera los avisos de esa cuenta. */
export async function cancelarAvisos() {
  if (Platform.OS === 'web') return;
  await Notifications.cancelAllScheduledNotificationsAsync().catch(() => {});
  await AsyncStorage.removeItem(CLAVE_FIRMA).catch(() => {});
}

/** Pantalla del portal que abre la notificación tocada (o null). */
function rutaDeAviso(respuesta: Notifications.NotificationResponse | null | undefined): string | null {
  const ruta = respuesta?.notification.request.content.data?.ruta;
  return typeof ruta === 'string' && /^\/(es|en|fr|ru)\/app(\/|$)/.test(ruta) ? ruta : null;
}

/**
 * Cuando se toca un aviso (con la app abierta o al arrancarla desde él), la pantalla del portal a la que
 * hay que ir. `n` cambia con cada toque, aunque la ruta sea la misma.
 */
export function useAvisoTocado(): { ruta: string; n: number } | null {
  const [ir, setIr] = useState<{ ruta: string; n: number } | null>(null);
  useEffect(() => {
    if (Platform.OS === 'web') return undefined;
    const atender = (respuesta: Notifications.NotificationResponse | null) => {
      const ruta = rutaDeAviso(respuesta);
      if (!ruta) return;
      Notifications.clearLastNotificationResponseAsync().catch(() => {}); // que no se repita al volver a entrar
      setIr((anterior) => ({ ruta, n: (anterior?.n ?? 0) + 1 }));
    };
    Notifications.getLastNotificationResponseAsync().then(atender).catch(() => {});
    const sub = Notifications.addNotificationResponseReceivedListener(atender);
    return () => sub.remove();
  }, []);
  return ir;
}
